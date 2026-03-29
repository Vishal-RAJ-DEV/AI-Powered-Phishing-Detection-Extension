import logging
import re
import math
import numpy as np
import pickle
from urllib.parse import urlparse
from fastapi import FastAPI
from pydantic import BaseModel
from functools import lru_cache

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("ml_api")

app = FastAPI(title="ML Phishing and Fraud API")

# ============================================================
# TRUSTED DOMAINS WHITELIST
# ============================================================
TRUSTED = [
    # Search & productivity
    "google.com", "google.co.in", "bing.com", "yahoo.com", "duckduckgo.com",
    # Dev & tech
    "github.com", "gitlab.com", "stackoverflow.com", "npmjs.com",
    "pypi.org", "replit.com", "colab.research.google.com", "kaggle.com",
    "huggingface.co", "openai.com", "anthropic.com",
    # Video & social
    "youtube.com", "youtu.be", "twitter.com", "x.com", "instagram.com",
    "facebook.com", "linkedin.com", "reddit.com", "discord.com",
    # Shopping & payments
    "amazon.com", "amazon.in", "flipkart.com", "paytm.com",
    "razorpay.com", "stripe.com", "paypal.com",
    # Knowledge & news
    "wikipedia.org", "medium.com", "notion.so", "docs.google.com",
    "drive.google.com", "bbc.com", "cnn.com", "ndtv.com", "timesofindia.com",
    # Cloud & infra
    "aws.amazon.com", "cloud.google.com", "azure.microsoft.com",
    "vercel.app", "netlify.app", "heroku.com", "render.com",
    # Education
    "coursera.org", "udemy.com", "khanacademy.org", "edx.org", "nptel.ac.in",
    "chatgpt.com"
]

URL_SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "buff.ly", "ow.ly"
]

# ============================================================
# DOMAIN EXTRACTION
# ============================================================
def extract_domain(url):
    """Extract exact domain — strips www. prefix safely."""
    try:
        url_lower = url.lower()
        if not url_lower.startswith(('http://', 'https://')):
            url_lower = 'http://' + url_lower
        
        parsed = urlparse(url_lower)
        domain = parsed.netloc
        domain = domain.split(':')[0]  # strip port if any
        
        if domain.startswith('www.'):
            domain = domain[4:]
        return domain
    except:
        return ""

def is_trusted(url):
    domain = extract_domain(url)
    return any(domain == t or domain.endswith("." + t) for t in TRUSTED)

# ============================================================
# FEATURE EXTRACTION (Aligned with train.py)
# ============================================================
KEYWORDS = ['login','verify','account','secure','bank','update',
            'free','bonus','gift','click','confirm','password','signin','paypal']

def features(url):
    u = url.lower()
    n = len(u)
    digits  = sum(c.isdigit() for c in u)
    letters = sum(c.isalpha() for c in u)
    try:
        domain = extract_domain(u)
        if not domain:
            domain = u
    except:
        domain = u

    freq = {}
    for c in u: freq[c] = freq.get(c, 0) + 1
    ent = -sum((f/n)*math.log2(f/n) for f in freq.values()) if n else 0

    return [
        n,
        u.count('.'),
        u.count('-'),
        u.count('@'),
        u.count('/'),
        u.count('?'),
        u.count('='),
        u.count('%'),
        u.count('_'),
        digits,
        digits / (n+1),
        (n - digits - letters) / (n+1),
        len(domain),
        domain.count('.'),
        1 if 'http://' in u else 0,
        1 if re.search(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', u) else 0,
        1 if '@' in u else 0,
        1 if n > 75 else 0,
        1 if n > 100 else 0,
        1 if '//' in u[8:] else 0,
        1 if any(s in u for s in ['bit.ly','tinyurl','t.co']) else 0,
        ent,
        sum(k in u for k in KEYWORDS),
        *[1 if k in u else 0 for k in KEYWORDS],
    ]

# ============================================================
# DETAILED REASONING GENERATOR
# ============================================================
def generate_reasons(url: str, prediction: str, phishing_prob: float, root_domain: str) -> list:
    """Generate human-readable reasons for the prediction."""
    url_lower = url.lower()
    reasons = []

    if prediction == "phishing":
        reasons.append("Very high phishing probability detected by ML model")
    elif prediction == "suspicious":
        if root_domain in URL_SHORTENERS:
            reasons.append("Uses a known URL shortener service (can hide true destination)")
        else:
            reasons.append("Moderate suspicious indicators detected")

    if prediction in ["phishing", "suspicious"]:
        if 'http://' in url_lower and 'https://' not in url_lower:
            reasons.append("Uses insecure HTTP connection (no encryption)")
        if re.search(r'^(?:\d{1,3}\.){3}\d{1,3}$', root_domain):
            reasons.append("Uses IP address instead of domain name")
        if '@' in url_lower:
            reasons.append("Contains @ symbol (potential URL obfuscation)")

        # Check for suspicious keywords in domain
        found_kw = [kw for kw in KEYWORDS if kw in root_domain]
        if found_kw:
            reasons.append(f"Domain contains suspicious keywords: {', '.join(found_kw)}")

        if not reasons:
            reasons.append("Suspicious URL patterns detected.")
    else:
        reasons.append("URL appears safe based on analysis")
        if url_lower.startswith('https://'):
            reasons.append("Uses secure HTTPS connection")

    return reasons

# ============================================================
# MODEL LOADING — Explicit error handling
# ============================================================
try:
    logger.info("Initializing... Loading phishing_model.pkl")
    with open("phishing_model.pkl", "rb") as f:
        phish_model_artifact = pickle.load(f)
        
    if isinstance(phish_model_artifact, dict) and 'model' in phish_model_artifact:
        phish_model = phish_model_artifact['model']
        label_encoder = phish_model_artifact.get('encoder')
        if 'trusted' in phish_model_artifact:
            TRUSTED.extend([t for t in phish_model_artifact['trusted'] if t not in TRUSTED])
    else:
        phish_model = phish_model_artifact
        label_encoder = None
    logger.info("✅ Phishing model loaded successfully.")
except Exception as e:
    logger.error(f"❌ Failed to load phishing_model.pkl: {e}")
    phish_model = None
    label_encoder = None

try:
    logger.info("Initializing... Loading transaction_model.pkl")
    with open("transaction_model.pkl", "rb") as f:
        txn_model = pickle.load(f)
    logger.info("✅ Transaction model loaded successfully.")
except Exception as e:
    logger.error(f"❌ Failed to load transaction_model.pkl: {e}")
    txn_model = None


# ============================================================
# ENDPOINTS
# ============================================================
class URLData(BaseModel):
    url: str

@app.get("/health")
def health_check():
    """Endpoint for monitoring service and model availability."""
    return {
        "status": "up",
        "phishing_model": "loaded" if phish_model is not None else "failed - using fallback",
        "transaction_model": "loaded" if txn_model is not None else "failed - using fallback",
        "whitelist_size": len(TRUSTED)
    }

def fallback_phish_rules(url: str):
    """Rule-based fallback when ML model is unavailable."""
    logger.warning("Executing fallback rules for phishing prediction (ML Model Unavailable)")
    url_lower = url.lower()
    score = 0
    reasons = []

    if len(url) > 100:
        score += 30
        reasons.append("Unusually long URL")
    if 'http://' in url_lower and 'https://' not in url_lower:
        score += 30
        reasons.append("Uses insecure HTTP")
    if '@' in url_lower:
        score += 40
        reasons.append("Contains @ symbol")
    
    root_domain = extract_domain(url_lower)
    if re.search(r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$', root_domain):
        score += 30
        reasons.append("Uses IP address as domain")

    kw_in_domain = [kw for kw in KEYWORDS if kw in root_domain]
    if len(kw_in_domain) >= 2:
        score += 30
        reasons.append(f"Domain contains phishing keywords: {', '.join(kw_in_domain)}")

    if root_domain in URL_SHORTENERS:
        score += 60
        reasons.append("Uses a known URL shortener service")

    phishing_prob = min(score / 100.0, 1.0)
    
    # 3-Tier Classification
    if phishing_prob > 0.85:
        prediction = "phishing"
        confidence = phishing_prob
    elif phishing_prob >= 0.50:
        prediction = "suspicious"
        confidence = phishing_prob
    else:
        prediction = "safe"
        confidence = 1.0 - phishing_prob
        
    return prediction, confidence, reasons


@lru_cache(maxsize=1000)
def analyze_url_cached(url: str):
    url_lower = url.lower()

    # ─── LAYER 1: DOMAIN EXTRACTION ───
    root_domain = extract_domain(url_lower)
    logger.info(f"🔍 Analyzing URL: {url}")
    logger.info(f"   Root domain: {root_domain}")

    # ─── LAYER 2: WHITELIST CHECK ───
    if is_trusted(url_lower):
        logger.info(f"✅ WHITELISTED domain: {root_domain} → returning SAFE")
        return {
            "prediction": "safe",
            "confidence": 1.0,
            "reasons": [f"Trusted domain: {root_domain}"],
            "engine": "Whitelist"
        }

    # ─── LAYER 3: ML PREDICTION WITH 3-TIER CLASSIFICATION ───
    feature_vector = np.array([features(url_lower)], dtype=np.float32)

    if phish_model is not None:
        try:
            prob = phish_model.predict_proba(feature_vector)[0]
            
            # Map index correctly based on label encoder dynamically without assuming index 0
            phish_idx = 0
            if 'label_encoder' in globals() and label_encoder is not None:
                classes = list(label_encoder.classes_)
                logger.info(f"   Model Classes Found: {classes}")
                for i, cls in enumerate(classes):
                    c = str(cls).lower().strip()
                    if c in ['bad', 'phishing', 'malicious', 'fraud', '1']:
                        phish_idx = i
                        break
                        
            phishing_prob = float(prob[phish_idx])

            # Rules override logic specific from train.py:
            suspicious_score = sum(k in url_lower for k in KEYWORDS)
            force_phishing = False
            force_suspicious = False

            if any(w in url_lower for w in ["verify","verification","update","secure","login"]):
                force_phishing = True
            elif suspicious_score >= 2:
                force_phishing = True
            elif url_lower.startswith("http://"):
                force_suspicious = True # Refined logic to not hard-force older http sites to phishing.

            # 3-Tier Classification mapping
            if force_phishing:
                prediction = "phishing"
                confidence = max(float(phishing_prob), 0.95)
            elif force_suspicious:
                prediction = "suspicious"
                confidence = max(float(phishing_prob), 0.65)
            elif phishing_prob > 0.85:
                prediction = "phishing"
                confidence = float(phishing_prob)
            elif phishing_prob >= 0.50:
                prediction = "suspicious"
                confidence = float(phishing_prob)
            else:
                prediction = "safe"
                confidence = float(1.0 - phishing_prob)

            # Rule-based safety layer (Overrides SAFE to SUSPICIOUS)
            if prediction == "safe" and root_domain in URL_SHORTENERS:
                prediction = "suspicious"
                confidence = 0.60  # Default moderate confidence for shorteners
                logger.info(f"   URL Shortener detected: Bumping SAFE to SUSPICIOUS")

            # Generate detailed reasons
            reasons = generate_reasons(url, prediction, phishing_prob, root_domain)

            logger.info(
                f"   ML Result: phishing_prob={phishing_prob:.4f}, "
                f"verdict={prediction.upper()} (conf: {confidence:.2f})"
            )

            return {
                "prediction": prediction,
                "confidence": round(confidence, 4),
                "reasons": reasons,
                "engine": "ML",
                "debug": {
                    "phishing_prob": round(phishing_prob, 4),
                    "feature_vector": feature_vector[0].tolist(),
                    "feature_extractor": "features"
                }
            }
        except Exception as e:
            logger.error(f"❌ ML inference error (Phishing): {e}")
            prediction, confidence, reasons = fallback_phish_rules(url_lower)
    else:
        prediction, confidence, reasons = fallback_phish_rules(url_lower)

    return {
        "prediction": prediction,
        "confidence": round(confidence, 4),
        "reasons": reasons if reasons else ["Fallback: rule-based detection"],
        "engine": "Rule-based Fallback"
    }

@app.post("/predict")
def predict(data: URLData):
    return analyze_url_cached(data.url)


# ============================================================
# TRANSACTION ENDPOINT
# ============================================================
class TxnData(BaseModel):
    amount: float
    is_foreign: int
    time_diff: float  # time since last transaction in minutes


def fallback_txn_rules(data):
    logger.warning("Executing fallback rules for transaction prediction (ML Model Unavailable)")
    is_fraud = data.amount > 1000 and data.is_foreign == 1
    return is_fraud, 0.85


@app.post("/predict-transaction")
def predict_transaction(data: TxnData):
    features_list = [[data.amount, data.is_foreign, data.time_diff]]

    if txn_model is not None:
        try:
            pred_label = txn_model.predict(features_list)[0]
            confidence = float(txn_model.predict_proba(features_list)[0][pred_label])
            is_fraud = bool(pred_label == 1)
            logger.info(f"ML Transaction Prediction: fraud={is_fraud} | Confidence: {confidence:.2f}")
        except Exception as e:
            logger.error(f"ML inference error (Transaction): {e}")
            is_fraud, confidence = fallback_txn_rules(data)
    else:
        is_fraud, confidence = fallback_txn_rules(data)

    reasons = []
    if data.amount > 1000:
        reasons.append("Unusually high transaction amount.")
    if data.is_foreign == 1:
        reasons.append("Transaction from foreign location.")
    if data.time_diff < 10:
        reasons.append("Multiple transactions within short time frame.")

    return {
        "prediction": "fraudulent" if is_fraud else "safe",
        "confidence": confidence,
        "reasons": reasons if is_fraud else ["Transaction pattern looks normal"],
        "engine": "ML" if txn_model is not None else "Rule-based Fallback"
    }


# Run with: uvicorn app:app --reload --port 8000