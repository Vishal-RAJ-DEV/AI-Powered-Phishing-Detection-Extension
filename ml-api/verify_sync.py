"""
End-to-end verification script:
Compares train.py and app.py feature extraction, model loading, and class mapping.
"""
import pickle, numpy as np, re, math
from urllib.parse import urlparse

# ── Load the saved artifact ──
with open('phishing_model.pkl', 'rb') as f:
    art = pickle.load(f)

model = art['model']
le = art['encoder']

print('=== MODEL ARTIFACT VERIFICATION ===')
print(f'Artifact keys: {list(art.keys())}')
print(f'LabelEncoder classes_: {list(le.classes_)}')
print(f'model.classes_: {list(model.classes_)}')
print(f'Number of features model expects: {model.n_features_in_}')
print()

# ── Replicate the exact features() function from both files ──
KEYWORDS = ['login','verify','account','secure','bank','update',
            'free','bonus','gift','click','confirm','password','signin','paypal']

def extract_domain(url):
    try:
        url_lower = url.lower()
        if not url_lower.startswith(('http://', 'https://')):
            url_lower = 'http://' + url_lower
        parsed = urlparse(url_lower)
        domain = parsed.netloc
        domain = domain.split(':')[0]
        if domain.startswith('www.'):
            domain = domain[4:]
        return domain
    except:
        return ''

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

# ── Determine phish_idx dynamically (same as app.py) ──
classes = list(le.classes_)
phish_idx = 0
for i, cls in enumerate(classes):
    c = str(cls).lower().strip()
    if c in ['bad', 'phishing', 'malicious', 'fraud', '1']:
        phish_idx = i
        break

safe_idx = 1 - phish_idx

print(f'Determined phish_idx = {phish_idx} (class = "{classes[phish_idx]}")')
print(f'Determined safe_idx  = {safe_idx} (class = "{classes[safe_idx]}")')
print()

# ── Verify feature vector length ──
test_fv = features('https://google.com')
print(f'Feature vector length: {len(test_fv)}')
print(f'Model expects:         {model.n_features_in_} features')
assert len(test_fv) == model.n_features_in_, "MISMATCH! Feature count doesn't match model!"
print('✅ Feature count matches model expectation.\n')

# ── Test URLs ──
test_urls = [
    'https://www.google.com',
    'https://github.com/user/repo',
    'http://192.168.1.1/login.php',
    'http://secure-login-verify-bank.com/update',
    'https://totally-legit-paypal-login.xyz/verify',
    'https://stackoverflow.com/questions/12345',
    'http://bit.ly/abc123',
    'https://example.com',
    'google.com',
    'https://amazon.in/product/12345',
]

print('=== PREDICTION COMPARISON ===')
header = f'{"URL":<55} {"phish_prob":>10} {"safe_prob":>10} {"verdict":>12}'
print(header)
print('-' * len(header))

for url in test_urls:
    fv = np.array([features(url.lower())], dtype=np.float32)
    prob = model.predict_proba(fv)[0]
    pp = float(prob[phish_idx])
    sp = float(prob[safe_idx])

    if pp > 0.85:
        verdict = 'PHISHING'
    elif pp >= 0.50:
        verdict = 'SUSPICIOUS'
    else:
        verdict = 'SAFE'

    print(f'{url:<55} {pp:>10.4f} {sp:>10.4f} {verdict:>12}')

print('\n=== CROSS-CHECK: train.py predict_url vs app.py logic ===')
print('(Verifying that both files reach the same conclusion)\n')

# train.py predict_url logic
TRUSTED = art.get('trusted', [])
def is_trusted(url):
    domain = extract_domain(url)
    return any(domain == t or domain.endswith("." + t) for t in TRUSTED)

for url in test_urls:
    u = url.strip().lower()
    fv = np.array([features(url)], dtype=np.float32)
    prob = model.predict_proba(fv)[0]
    pp = float(prob[phish_idx])
    sp = float(prob[safe_idx])
    suspicious_score = sum(k in u for k in KEYWORDS)

    # --- train.py logic ---
    if is_trusted(url):
        train_verdict = f'Safe (whitelist, {sp*100:.1f}%)'
    elif any(w in u for w in ["verify","verification","update","secure","login"]):
        train_verdict = f'Phishing (keyword, {pp*100:.1f}%)'
    elif suspicious_score >= 2:
        train_verdict = f'Phishing (susp_score, {pp*100:.1f}%)'
    elif u.startswith("http://"):
        train_verdict = f'Suspicious (http, {pp*100:.1f}%)'
    elif sp >= 0.6:
        train_verdict = f'Safe (ML, {sp*100:.1f}%)'
    else:
        train_verdict = f'Phishing (ML, {pp*100:.1f}%)'

    # --- app.py logic ---
    if is_trusted(u):
        app_verdict = 'Safe (whitelist, 100.0%)'
    else:
        force_phishing = False
        force_suspicious = False
        if any(w in u for w in ["verify","verification","update","secure","login"]):
            force_phishing = True
        elif suspicious_score >= 2:
            force_phishing = True
        elif u.startswith("http://"):
            force_suspicious = True

        if force_phishing:
            app_verdict = f'Phishing (force, {max(pp, 0.95)*100:.1f}%)'
        elif force_suspicious:
            app_verdict = f'Suspicious (http, {max(pp, 0.65)*100:.1f}%)'
        elif pp > 0.85:
            app_verdict = f'Phishing (ML, {pp*100:.1f}%)'
        elif pp >= 0.50:
            app_verdict = f'Suspicious (ML, {pp*100:.1f}%)'
        else:
            app_verdict = f'Safe (ML, {(1-pp)*100:.1f}%)'

    match = '✅' if train_verdict.split('(')[0].strip().lower() == app_verdict.split('(')[0].strip().lower() else '⚠️'
    print(f'{match} {url}')
    print(f'   train.py: {train_verdict}')
    print(f'   app.py:   {app_verdict}')
    print()

print('=== VERIFICATION COMPLETE ===')
