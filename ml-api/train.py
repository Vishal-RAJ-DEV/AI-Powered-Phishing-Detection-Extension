
import pandas as pd
import numpy as np
import re, math, pickle, warnings
from urllib.parse import urlparse
warnings.filterwarnings('ignore')

from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score

# ── 1. LOAD ───────────────────────────────────────────────
df = pd.read_csv('phishing_site_urls.csv')
df.drop_duplicates(inplace=True)
df.dropna(subset=['URL', 'Label'], inplace=True)

le = LabelEncoder()
df['Label'] = le.fit_transform(df['Label'])
print("Classes:", le.classes_, "| Rows:", len(df))

# ── 2. WHITELIST (hard override — never wrong on these) ────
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

# ── 3. FEATURES ───────────────────────────────────────────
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

print("Extracting features...")
X = np.array(df['URL'].apply(features).tolist(), dtype=np.float32)
y = df['Label'].values
print("Features shape:", X.shape)


# ── 4. SPLIT & TRAIN ──────────────────────────────────────
X_tr, X_te, y_tr, y_te = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y)

print("Training... (~30 sec on Colab)")
model = RandomForestClassifier(
    n_estimators=100,
    max_depth=15,
    min_samples_leaf=3,
    n_jobs=-1,
    random_state=42
)
model.fit(X_tr, y_tr)


# ── 5. EVALUATE ───────────────────────────────────────────
y_pred = model.predict(X_te)
print(f"\nAccuracy : {accuracy_score(y_te, y_pred):.4f}")
print(f"Precision: {precision_score(y_te, y_pred):.4f}")
print(f"Recall   : {recall_score(y_te, y_pred):.4f}")
print(f"F1 Score : {f1_score(y_te, y_pred):.4f}")



def predict_url(url):
    url = url.strip()
    u = url.lower()

    suspicious_score = sum(k in u for k in KEYWORDS)

    # ML prediction
    x = np.array([features(url)], dtype=np.float32)
    prob = model.predict_proba(x)[0]

    # Dynamic class index resolution (never assume index 0 or 1)
    phish_idx = 0
    for i, cls in enumerate(le.classes_):
        c = str(cls).lower().strip()
        if c in ['bad', 'phishing', 'malicious', 'fraud', '1']:
            phish_idx = i
            break
    safe_idx = 1 - phish_idx

    safe_prob = prob[safe_idx]
    phishing_prob = prob[phish_idx]

    # whitelist
    if is_trusted(url):
        return f"Safe ✅ ({safe_prob*100:.2f}%)"

    # keyword rule
    if any(word in u for word in ["verify","verification","update","secure","login"]) and not is_trusted(url):
        return f"Phishing 🚨 ({phishing_prob*100:.2f}%)"

    # suspicious score rule
    if suspicious_score >= 2 and not is_trusted(url):
        return f"Phishing 🚨 ({phishing_prob*100:.2f}%)"

    # http rule
    if url.startswith("http://") and not is_trusted(url):
        return f"Suspicious ⚠️ ({phishing_prob*100:.2f}%)"

    # normal ML decision
    if safe_prob >= 0.6:
        return f"Safe ✅ ({safe_prob*100:.2f}%)"
    else:
        return f"Phishing 🚨 ({phishing_prob*100:.2f}%)"


# ── 8. SAVE ───────────────────────────────────────────────
artifacts = {
    'model': model,
    'encoder': le,
    'trusted': TRUSTED,
}

pickle.dump(artifacts, open('phishing_model.pkl', 'wb'))