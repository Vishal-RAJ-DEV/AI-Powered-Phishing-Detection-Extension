import React, { useState } from 'react';
import './Options.css';
import './index.css';

interface Props {
  title?: string;
}

const Options: React.FC<Props> = ({ title }: Props) => {
  // Mock Data binding so backend endpoint can dynamically inject metrics later
  const [metrics, setMetrics] = useState({
    intercepted: "12,482",
    activeBlocks: 148,
    secureScore: 75,
    cpuImpact: "0%",
    latency: "4ms",
    status: "ACTIVE MONITORING",
    isWarningBannerVisible: true,
  });

  return (
    <div className="bg-surface text-on-surface font-body selection:bg-primary selection:text-on-primary min-h-screen">
      {/* TOP WARNING BANNER */}
      {metrics.isWarningBannerVisible && (
        <header className="fixed top-0 left-0 w-full h-[100px] z-[100] glass-panel border-b border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)] flex items-center px-6 md:px-12 overflow-hidden">
          {/* Subtle Animated Grain Overlay */}
          <div
            className="absolute inset-0 opacity-5 pointer-events-none mix-blend-overlay"
            style={{
              backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDKFROqmK-yxfcwoX82_sD_2JTkW29q--23C7agBEW0WJeuQ4EDHsbk4MMOX3_k04a_uQIbGs5lzwCWu1tiCiazJsfBwtHZN_PF813cveW-X_D5ZIdCClNvVoif_qpIegnsWXSupFtQqrjWUvjphESbDGYSu7laB-7uDT3SQPlf3uzCit8fYURWYGjqZrt2TauPrJ-M5P2f3SB8FPanrUXu1Rho5Bc272IbfosehrGZyKXM3aYNfNwWC4bf42N3YTzy4DHd3A0Xl97e')"
            }}
          ></div>

          <div className="max-w-7xl mx-auto w-full flex flex-col md:flex-row justify-between items-center gap-4 relative z-10">
            {/* LEFT SIDE: ALERT INFO */}
            <div className="flex items-center gap-5">
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
                <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
              </div>
              <div className="flex flex-col">
                <h1 className="font-headline font-extrabold text-white text-lg md:text-xl tracking-tight leading-none mb-1">
                  Warning: This site has been flagged as suspicious!
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-white/70 bg-white/10 px-2 py-0.5 rounded">Confidence: 94.8%</span>
                  <span className="text-[10px] md:text-xs font-medium text-white/60">Engine: ML Model | Severity: HIGH</span>
                  <span className="hidden md:inline-block w-1 h-1 rounded-full bg-white/30"></span>
                  <p className="text-[11px] md:text-xs text-white/90 font-medium">
                    Suspicious domain and unauthorized login form detected.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE: ACTIONS */}
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setMetrics({...metrics, isWarningBannerVisible: false})}
                className="px-5 py-2.5 rounded-lg border border-white/30 text-white font-semibold text-sm hover:bg-white/10 transition-all active:scale-95"
              >
                Dismiss
              </button>
              <button className="px-6 py-2.5 rounded-lg bg-white text-[#a40217] font-bold text-sm shadow-lg hover:bg-white/90 transition-all active:scale-95 flex items-center gap-2">
                Leave Site
                <span className="material-symbols-outlined text-sm">open_in_new</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* MAIN CONTENT */}
      {/* Dynamic padding if banner is visible */}
      <main className={`${metrics.isWarningBannerVisible ? 'pt-[100px]' : 'pt-0'} min-h-screen flex flex-col transition-all duration-300`}>
        {/* Dashboard Header */}
        <div className="px-6 md:px-12 py-10 bg-surface-container-low border-b border-outline-variant/10">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 sm:gap-0">
            <div>
              <h2 className="text-on-surface-variant font-medium text-sm uppercase tracking-widest mb-2">Shield Guard Protection</h2>
              <h3 className="font-headline text-4xl font-black tracking-tighter text-primary">DASHBOARD</h3>
            </div>
            <div className="flex gap-4">
              <div className="text-right">
                <div className="text-[10px] text-on-surface-variant uppercase font-bold tracking-tighter">Status</div>
                <div className="text-primary font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                  {metrics.status}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bento Grid Layout for Security Insights */}
        <section className="p-6 md:p-12 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Threat Map Card */}
          <div className="lg:col-span-2 bg-surface-container rounded-xl overflow-hidden border border-outline-variant/10 shadow-2xl relative group">
            <div className="absolute top-4 left-4 z-10 bg-surface/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-outline-variant/20">
              <span className="text-xs font-bold text-primary tracking-widest uppercase">Global Threat Vectors</span>
            </div>
            <div className="h-[400px] w-full bg-surface-container-high relative overflow-hidden">
              <img 
                className="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700" 
                alt="digital threat map" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCozOF6jr-fAErRRFfK_zAraAZywtf_tcu1MK_AzhZnQy5Ea11kgFgdDN0wCRjWedjxQrlLFrGDXZ2ETDF4TrzasLWjTiHXPN28q0TtgBFszRZEspgetxkqgm1PnYNvJJnCO6kgSkgC5SH9QKLbctwEXYdg6Q74azq7ZOes-VUgyldqth9HRpO9-KngRaLi7cDzr3SnuC_FZ4ZNdujbJ58EGD5oOlxwPdIsVfsyUxVC1sD0X9PNSLqTWcjYNXJN3OnncWUxSyR5hvS-" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-transparent to-transparent"></div>
            </div>
            <div className="p-6">
              <div className="flex justify-between items-center">
                <div className="flex gap-8">
                  <div>
                    <div className="text-[10px] text-on-surface-variant uppercase font-bold mb-1">Intercepted</div>
                    <div className="text-2xl font-black text-on-surface">{metrics.intercepted}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-on-surface-variant uppercase font-bold mb-1">Active Blocks</div>
                    <div className="text-2xl font-black text-on-surface">{metrics.activeBlocks}</div>
                  </div>
                </div>
                <button className="p-3 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-on-primary transition-all">
                  <span className="material-symbols-outlined">expand_content</span>
                </button>
              </div>
            </div>
          </div>

          {/* Risk Profile Card */}
          <div className="bg-surface-container-high rounded-xl p-8 border border-outline-variant/10 flex flex-col justify-between">
            <div>
              <h4 className="text-on-surface-variant font-bold text-xs uppercase tracking-widest mb-6">Risk Profile</h4>
              <div className="flex justify-center mb-8 relative">
                <svg className="w-40 h-40 transform -rotate-90">
                  <circle className="text-surface-container-highest" cx="80" cy="80" fill="transparent" r="70" stroke="currentColor" strokeWidth="8"></circle>
                  <circle 
                    className="text-primary drop-shadow-[0_0_8px_rgba(173,198,255,0.4)]" 
                    cx="80" cy="80" fill="transparent" r="70" stroke="currentColor" 
                    strokeDasharray="440" strokeDashoffset={440 - (440 * metrics.secureScore) / 100} strokeWidth="12"
                  ></circle>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-black text-on-surface tracking-tighter">{metrics.secureScore}</span>
                  <span className="text-[10px] font-bold text-primary uppercase">Secure Score</span>
                </div>
              </div>
              <ul className="space-y-4">
                <li className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low border border-outline-variant/5">
                  <span className="text-sm font-medium">Network Health</span>
                  <span className="text-primary text-xs font-bold uppercase">Optimal</span>
                </li>
                <li className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low border border-outline-variant/5">
                  <span className="text-sm font-medium">Encryption</span>
                  <span className="text-primary text-xs font-bold uppercase">AES-256</span>
                </li>
              </ul>
            </div>
            
            <button className="w-full py-4 mt-6 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-bold shadow-lg hover:shadow-primary/20 transition-all flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-sm">security_update_good</span>
              RUN FULL AUDIT
            </button>
          </div>

          {/* Intelligence Feed */}
          <div className="bg-surface-container rounded-xl p-6 border border-outline-variant/10">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-on-surface-variant font-bold text-xs uppercase tracking-widest">Live Threat Feed</h4>
              <span className="text-[10px] font-medium text-on-surface-variant opacity-50">SYNCED 2M AGO</span>
            </div>
            <div className="space-y-4">
              {/* Feed Item 1 */}
              <div className="p-4 rounded-xl bg-surface-container-low border-l-4 border-error hover:bg-surface-container-high transition-colors cursor-pointer group">
                <div className="flex items-start gap-4">
                  <span className="material-symbols-outlined text-error mt-1">phishing</span>
                  <div>
                    <h5 className="text-sm font-bold text-on-surface group-hover:text-error transition-colors">Phishing Attempt Deflected</h5>
                    <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">Origin: IP 192.168.1.12 | Target: Vault Access</p>
                  </div>
                </div>
              </div>
              {/* Feed Item 2 */}
              <div className="p-4 rounded-xl bg-surface-container-low border-l-4 border-primary hover:bg-surface-container-high transition-colors cursor-pointer group">
                <div className="flex items-start gap-4">
                  <span className="material-symbols-outlined text-primary mt-1">dns</span>
                  <div>
                    <h5 className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">DNS Tunneling Blocked</h5>
                    <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">External request to dark-web.onion redirected.</p>
                  </div>
                </div>
              </div>
              {/* Feed Item 3 */}
              <div className="p-4 rounded-xl bg-surface-container-low border-l-4 border-on-surface-variant/30 hover:bg-surface-container-high transition-colors cursor-pointer group">
                <div className="flex items-start gap-4">
                  <span className="material-symbols-outlined text-on-surface-variant mt-1">settings_backup_restore</span>
                  <div>
                    <h5 className="text-sm font-bold text-on-surface">Auto-Backup Completed</h5>
                    <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">System state v2.4 archived to secure vault.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Vulnerability Scanner */}
          <div className="lg:col-span-2 bg-surface-container rounded-xl border border-outline-variant/10 flex flex-col md:flex-row overflow-hidden group">
            <div className="md:w-1/2 p-8 flex flex-col justify-between">
              <div>
                <h4 className="text-on-surface-variant font-bold text-xs uppercase tracking-widest mb-2">Deep Scanner</h4>
                <h3 className="font-headline text-2xl font-extrabold text-on-surface mb-4">ML-Powered Pattern Recognition</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Our proprietary neural engine analyzes network behavior in real-time to detect zero-day exploits before they reach your local storage.
                </p>
              </div>
              <div className="mt-8 flex gap-4">
                <div className="flex-1 p-4 rounded-lg bg-surface-container-high border border-outline-variant/5">
                  <div className="text-xs font-bold text-primary mb-1">{metrics.cpuImpact}</div>
                  <div className="text-[10px] text-on-surface-variant uppercase">CPU Impact</div>
                </div>
                <div className="flex-1 p-4 rounded-lg bg-surface-container-high border border-outline-variant/5">
                  <div className="text-xs font-bold text-primary mb-1">{metrics.latency}</div>
                  <div className="text-[10px] text-on-surface-variant uppercase">Latency</div>
                </div>
              </div>
            </div>
            <div className="md:w-1/2 h-[300px] md:h-full relative overflow-hidden">
              <img 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" 
                alt="Scanner AI visualization" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBR1KkeHFG8KGL9gxvT-FwEG6cRGCiAFoz2sP5Y635Q5NgBDesDJyXjjm8bweioDbGg8hhi7n4TNwD0GZHLIA_9Zt1MhbUxf8X-U32mHRjBJN729rXJ4m9DAAB8jcfLaLRInJOFooLCtna3s-HNOwtRgXmziFQR6G0cIkvueqbqFCt4SFEEXrvzEud7E7JXAZJ7xf0r2Ny_N4BbjHoQSilqDQ-NXoeSwBdWR-R4LGEcU0Vd98ExPrRQlD9wq5TppkSx_EIcoZutset9"
              />
              <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-surface-container to-transparent"></div>
            </div>
          </div>

        </section>
      </main>

      {/* Floating Action Button */}
      <button className="fixed bottom-8 right-8 w-16 h-16 rounded-2xl bg-primary text-on-primary shadow-[0_8px_32px_rgba(173,198,255,0.3)] flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40 hidden md:flex cursor-pointer">
        <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
      </button>

    </div>
  );
};

export default Options;
