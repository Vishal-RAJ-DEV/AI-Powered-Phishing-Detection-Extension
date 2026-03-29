import React, { useState, useEffect } from 'react';
import './Popup.css';
import shieldPerson from '../../assets/shield-person-rounded.svg';
import gppMaybe from '../../assets/gpp-maybe.svg';

const Popup = () => {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Get the active tab URL from Chrome API
    if (chrome && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          setUrl(tabs[0].url);
        }
      });
    } else {
      setUrl("http://example.com/mock-tab"); // Fallback for testing purely in browser
    }
  }, []);

  const checkUrl = async () => {
    if (!url) return;
    setLoading(true);
    setResult(null);

    try {
      // Calls your newly created local Node API
      const res = await fetch('http://localhost:3001/check-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      console.log('[Popup] Full API response:', JSON.stringify(data));
      setResult(data);
    } catch (err) {
      console.error(err);
      setResult({ error: 'Backend unreachable. Make sure port 3001 is running.' });
    } finally {
      setLoading(false);
    }
  };

  const confidenceValue = result?.confidence != null ? `${(result.confidence * 100).toFixed(1)}%` : 'N/A';
  const confidenceDashoffset = result?.confidence != null ? 176 - (176 * result.confidence) : 176;

  return (
    <div className="bg-surface text-on-surface font-body w-full h-full overflow-hidden">
      {/* Extension Popup Container */}
      <main className="w-full h-full min-h-screen bg-surface-container-lowest overflow-hidden relative border border-outline-variant/10 flex flex-col">
        {/* Subtle background decorative glow */}
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-secondary-container/20 rounded-full blur-[80px]"></div>
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-primary/10 rounded-full blur-[80px]"></div>

        {/* 1️⃣ HEADER */}
        <header className="pt-6 pb-4 flex flex-col items-center z-10">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${result?.safe === false ? 'bg-secondary-container phishing-glow' : 'bg-primary/20 border border-primary/30'}`}>
            <span className={`flex items-center justify-center ${result?.safe === false ? 'text-secondary' : 'text-primary'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
              {result?.safe === false ? <img src={gppMaybe} alt="Shield" className="w-[48px] h-[48px]" /> : <img src={shieldPerson} alt="Shield" className="w-[48px] h-[48px]" />}
            </span>
          </div>
          <h1 className="font-headline font-extrabold text-xl tracking-tighter uppercase text-primary text-glow">Shield Guard</h1>
          <p className="text-on-surface-variant text-xs font-medium tracking-wide">Phishing Detection System</p>
        </header>

        <div className="px-5 space-y-4 flex-1 overflow-y-auto pb-8 z-10">
          {/* 2️⃣ URL DISPLAY BAR */}
          <div className="w-full bg-surface-container-high/50 rounded-xl px-4 py-2.5 flex items-center gap-3 border border-outline-variant/10 glass-panel">
            <span className="material-symbols-outlined text-on-surface-variant text-sm">link</span>
            <span className="text-on-surface-variant text-[11px] truncate font-mono flex-1">{url || 'Loading...'}</span>
          </div>

          {/* 3️⃣ RESULT CARD */}
          {result && !result.error && (
            <div className={`glass-panel border-l-4 rounded-xl p-4 ${result.safe ? 'border-primary bg-primary/10' : 'border-secondary bg-secondary-container/10 phishing-glow'}`}>
              <div className="flex items-center gap-2 mb-3">
                <span className={`material-symbols-outlined ${result.safe ? 'text-primary' : 'text-secondary'}`}>
                  {result.safe ? 'verified_user' : 'warning'}
                </span>
                <h2 className={`font-extrabold text-sm tracking-tight ${result.safe ? 'text-primary' : 'text-secondary'}`}>
                  Status: {result.safe ? 'SAFE' : 'PHISHING'}
                </h2>
              </div>

              <div className="flex items-center gap-6">
                {/* 4️⃣ CONFIDENCE GAUGE */}
                <div className="relative w-16 h-16 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle className="text-outline-variant/20" cx="32" cy="32" fill="transparent" r="28" stroke="currentColor" strokeWidth="5"></circle>
                    <circle className={result.safe ? 'text-primary' : 'text-secondary'} cx="32" cy="32" fill="transparent" r="28" stroke="currentColor" strokeDasharray="176" strokeDashoffset={confidenceDashoffset} strokeWidth="5"></circle>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-[10px] font-bold ${result.safe ? 'text-primary' : 'text-secondary'}`}>{confidenceValue}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant tracking-widest">Risk Score</span>
                  {/* 5️⃣ BADGES ROW */}
                  <div className="flex gap-2">
                    <span className="bg-primary-container/20 text-primary text-[9px] font-bold px-2 py-0.5 rounded-full border border-primary/20">
                      {result.source || 'ML Model'}
                    </span>
                    {result.severity && (
                      <span className={`${result.safe ? 'bg-primary/20 text-primary border-primary/30' : 'bg-secondary-container/40 text-secondary border-secondary/30'} text-[9px] font-bold px-2 py-0.5 rounded-full border`}>
                        {result.severity}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6️⃣ AI EXPLANATION SECTION */}
          {result && (result.aiExplanation || result.reason) && (
            <div className="bg-surface-container/40 rounded-xl p-4 border border-outline-variant/5">
              <p className="text-[10px] font-bold uppercase text-primary tracking-widest mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">psychology</span> Analysis Reasoning:
              </p>
              <p className="text-on-surface-variant text-xs leading-relaxed">
                {result.aiExplanation || result.reason}
              </p>
            </div>
          )}

          {/* 6.5️⃣ REPORT PHISHING SECTION */}
          {result && result.safe === false && (
            <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-center">
              <p className="text-on-surface-variant text-[11px] mb-3 leading-relaxed">
                You will be redirected to the official cybercrime portal to report this phishing website.
                <br />
                <span className="font-mono text-red-500 text-[10px] opacity-80 mt-1 block truncate">
                  Auto-copying: {url}
                </span>
              </p>
              <button
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(url).finally(() => {
                      window.open('https://cybercrime.gov.in/Webform/cyber_suspect.aspx', '_blank');
                    });
                  } else {
                    window.open('https://cybercrime.gov.in/Webform/cyber_suspect.aspx', '_blank');
                  }
                }}
                style={{ backgroundColor: '#dc2626', color: 'white' }}
                className="w-full py-2.5 px-4 rounded-lg text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(220,38,38,0.4)]"
              >
                <span className="material-symbols-outlined text-sm">security</span>
                Report Phishing 🚨
              </button>
            </div>
          )}

          {/* Error Section */}
          {result && result.error && (
            <div className="bg-secondary-container/20 border border-secondary/30 rounded-xl p-4 text-xs text-secondary mt-2 border-l-4 phishing-glow">
              <p><strong>Error:</strong> {result.error}</p>
            </div>
          )}
        </div>

        {/* 7️⃣ ACTION BUTTONS */}
        <footer className="p-5 bg-surface-container-low flex items-center gap-3 border-t border-outline-variant/10 mt-auto shadow-[0_-4px_12px_rgba(0,0,0,0.2)] z-20">
          <button
            onClick={checkUrl}
            disabled={loading}
            className="flex-1 py-3 px-4 rounded-lg bg-primary/10 border border-primary/30 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="material-symbols-outlined text-sm animate-pulse">sync</span>
            ) : (
              <span className="material-symbols-outlined text-sm">search</span>
            )}
            {loading ? 'Scanning...' : 'Scan URL Now'}
          </button>
        </footer>
      </main>
    </div>
  );
};

export default Popup;
