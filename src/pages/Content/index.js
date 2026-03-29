import { BANNER_CSS } from './bannerStyles';

console.log('Phishing Detection Content Script Loaded.');

// Keep a reference to the shadow root so we can update the AI section later
let activeShadowRoot = null;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    // Phase 1: Detection result — show banner immediately
    if (request.type === 'SCAN_RESULT') {
        const { result } = request;
        console.log('[Content Script] Received SCAN_RESULT:', JSON.stringify(result));

        if (result && result.safe === false) {
            showWarningBanner({
                reason: result.reason,
                severity: result.severity,
                confidence: result.confidence,
                source: result.source
            });
        }
    }

    // Phase 2: AI explanation arrives — inject into existing banner
    if (request.type === 'AI_EXPLANATION') {
        console.log('[Content Script] Received AI_EXPLANATION:', request.explanation);
        updateAIExplanation(request.explanation);
    }
});

/**
 * Inject the AI explanation text into the banner's AI section.
 * Handles the transition from "Analyzing..." to actual content.
 */
function updateAIExplanation(text) {
    if (!activeShadowRoot) return;

    const aiText = activeShadowRoot.getElementById('ai-text');
    const aiDot = activeShadowRoot.getElementById('ai-dot');

    if (aiText) {
        // Smooth fade transition
        aiText.style.opacity = '0';
        setTimeout(() => {
            aiText.textContent = text || 'This site may be unsafe based on detected patterns.';
            aiText.style.opacity = '1';
        }, 200);
    }

    // Stop the pulsing dot animation
    if (aiDot) {
        aiDot.style.animation = 'none';
        aiDot.style.background = 'rgba(255,255,255,0.5)';
    }
}

function showWarningBanner({ reason, severity, confidence, source }) {
    if (document.getElementById('shield-guard-host')) return;

    // Create shadow host
    const host = document.createElement('div');
    host.id = 'shield-guard-host';
    Object.assign(host.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        zIndex: '2147483647',
        pointerEvents: 'none'
    });

    // Attach Shadow DOM
    const shadow = host.attachShadow({ mode: 'open' });
    activeShadowRoot = shadow;

    // Format display texts
    const confidenceText = confidence != null ? `${(confidence * 100).toFixed(1)}%` : 'N/A';
    const sourceLabel = source || 'ML Model';
    const severityLabel = severity || 'HIGH';

    shadow.innerHTML = `
        <style>
          ${BANNER_CSS}

          .glass-panel-banner {
              backdrop-filter: blur(16px);
              background: linear-gradient(135deg, rgba(164, 2, 23, 0.95) 0%, rgba(147, 0, 10, 0.98) 100%);
          }
          #banner-container { pointer-events: auto; }

          /* ─── AI Explanation Section ─── */
          .ai-box {
              margin-top: 6px;
              padding: 8px 12px;
              border-radius: 8px;
              background: rgba(255, 255, 255, 0.08);
              border: 1px solid rgba(255, 255, 255, 0.12);
              display: flex;
              align-items: flex-start;
              gap: 8px;
              max-width: 600px;
              backdrop-filter: blur(8px);
          }
          .ai-label {
              display: inline-flex;
              align-items: center;
              gap: 5px;
              font-size: 10px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              color: #ffd6cc;
              white-space: nowrap;
              flex-shrink: 0;
              padding-top: 1px;
          }
          #ai-dot {
              width: 6px;
              height: 6px;
              border-radius: 50%;
              background: #4ade80;
              animation: pulse-dot 1.5s ease-in-out infinite;
          }
          #ai-text {
              font-size: 12px;
              font-weight: 400;
              color: rgba(255, 255, 255, 0.92);
              line-height: 1.45;
              margin: 0;
              transition: opacity 0.2s ease;
          }

          @keyframes pulse-dot {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.3; }
          }

          /* ─── Slide-in animation for entire banner ─── */
          @keyframes slideDown {
              from { transform: translateY(-100%); opacity: 0; }
              to   { transform: translateY(0);     opacity: 1; }
          }
          header.glass-panel-banner {
              animation: slideDown 0.35s ease-out;
          }
        </style>

        <div id="banner-container" class="bg-transparent text-on-surface font-body selection:bg-primary selection:text-on-primary" style="font-family: Inter, sans-serif;">
            <!-- TOP WARNING BANNER -->
            <header class="w-full glass-panel-banner border-b border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)] flex items-center px-6 md:px-12 overflow-hidden relative" style="font-family: Inter, sans-serif; padding: 14px 24px;">
                <!-- Subtle Animated Grain Overlay -->
                <div class="absolute inset-0 opacity-5 pointer-events-none mix-blend-overlay" style="background-image: url('https://lh3.googleusercontent.com/aida-public/AB6AXuDKFROqmK-yxfcwoX82_sD_2JTkW29q--23C7agBEW0WJeuQ4EDHsbk4MMOX3_k04a_uQIbGs5lzwCWu1tiCiazJsfBwtHZN_PF813cveW-X_D5ZIdCClNvVoif_qpIegnsWXSupFtQqrjWUvjphESbDGYSu7laB-7uDT3SQPlf3uzCit8fYURWYGjqZrt2TauPrJ-M5P2f3SB8FPanrUXu1Rho5Bc272IbfosehrGZyKXM3aYNfNwWC4bf42N3YTzy4DHd3A0Xl97e')"></div>
                
                <div class="w-full flex justify-between items-center gap-4 relative z-10" style="max-width: 1280px; margin: 0 auto; display: flex; flex-direction: row; justify-content: space-between; align-items: flex-start;">
                    
                    <!-- LEFT SIDE: ALERT INFO -->
                    <div class="flex items-center gap-5" style="display: flex; flex-direction: row; gap: 1rem; align-items: flex-start; flex: 1; min-width: 0;">
                        <div class="flex-shrink-0 w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner" style="width: 48px; height: 48px; min-width: 48px; border-radius: 12px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); box-shadow: inset 0 2px 4px rgba(0,0,0,0.1); display: flex; justify-content: center; align-items: center; margin-top: 2px;">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28" fill="#ffffff" style="opacity:1;"><path d="M12 16q.425 0 .713-.288T13 15t-.288-.712T12 14t-.712.288T11 15t.288.713T12 16m-1-4h2V7h-2zm1 10q-3.475-.875-5.738-3.988T4 11.1V5l8-3l8 3v6.1q0 3.8-2.262 6.913T12 22"/></svg>
                        </div>
                        <div style="display: flex; flex-direction: column; text-align: left; flex: 1; min-width: 0;">
                            <h1 style="font-family: Manrope, sans-serif; font-size: 18px; font-weight: 800; color: white; line-height: 1; margin: 0 0 4px 0; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">
                                Warning: This site has been flagged as suspicious!
                            </h1>
                            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 8px;">
                                <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #ffb4ab; background: rgba(147,0,10,0.5); padding: 2px 8px; border-radius: 4px; border: 1px solid rgba(255,180,171,0.3);">Confidence: ${confidenceText}</span>
                                <span style="font-size: 11px; font-weight: 500; color: rgba(255,255,255,0.8);">Engine: ${sourceLabel} | Severity: ${severityLabel}</span>
                                <span style="width: 4px; height: 4px; border-radius: 50%; background: rgba(255,255,255,0.3);"></span>
                                <p style="font-size: 12px; font-weight: 500; color: rgba(255,255,255,0.9); margin: 0; max-width: 500px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">
                                    ${reason || 'Suspicious domain and potentially harmful content detected.'}
                                </p>
                            </div>

                            <!-- ✨ AI EXPLANATION SECTION (async loaded) -->
                            <div class="ai-box">
                                <span class="ai-label">
                                    <span id="ai-dot"></span>
                                    AI Analysis
                                </span>
                                <p id="ai-text">Analyzing URL with AI...</p>
                            </div>
                        </div>
                    </div>
                    
                    <!-- RIGHT SIDE: ACTIONS -->
                    <div class="flex items-center gap-3 shrink-0" style="display: flex; gap: 12px; margin-top: 2px;">
                        <button id="btn-dismiss" style="padding: 10px 20px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.3); background: transparent; color: white; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.2s;">
                            Dismiss
                        </button>
                        <button id="btn-leave" style="padding: 10px 24px; border-radius: 8px; background: white; color: #a40217; font-weight: 700; font-size: 14px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: none; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.2s;">
                            Leave Site
                        </button>
                    </div>
                </div>
            </header>
        </div>
    `;

    document.documentElement.prepend(host);

    // Attach events with basic hover effects for Shadow DOM isolated buttons
    const btnDismiss = shadow.getElementById('btn-dismiss');
    const btnLeave = shadow.getElementById('btn-leave');

    btnDismiss.addEventListener('click', () => {
        activeShadowRoot = null;
        host.remove();
    });
    btnDismiss.addEventListener('mouseover', () => btnDismiss.style.background = 'rgba(255,255,255,0.1)');
    btnDismiss.addEventListener('mouseout', () => btnDismiss.style.background = 'transparent');

    btnLeave.addEventListener('click', () => { window.location.href = 'about:blank'; });
    btnLeave.addEventListener('mouseover', () => btnLeave.style.background = '#f3f4f6');
    btnLeave.addEventListener('mouseout', () => btnLeave.style.background = 'white');
}
