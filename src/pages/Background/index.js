console.log('Phishing Detection Background Service Worker Started.');
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url && tab.url.startsWith('http')) {
        try {
            // Phase 1: Get detection result (fast — no AI wait)
            const response = await fetch('http://localhost:3001/check-url', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: tab.url })
            });
            const result = await response.json();
            
            console.log('[Background] Detection result for', tab.url, ':', JSON.stringify(result));
            
            // Send result to content script immediately — banner shows right away
            chrome.tabs.sendMessage(tabId, { type: 'SCAN_RESULT', result });

            // Phase 2: If unsafe, fetch AI explanation asynchronously
            if (result.safe === false) {
                try {
                    const explainRes = await fetch('http://localhost:3001/explain', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            url: tab.url,
                            severity: result.severity,
                            confidence: result.confidence,
                            reason: result.reason
                        })
                    });
                    const { explanation } = await explainRes.json();

                    console.log('[Background] AI explanation for', tab.url, ':', explanation);

                    // Send AI explanation update to content script
                    chrome.tabs.sendMessage(tabId, {
                        type: 'AI_EXPLANATION',
                        explanation
                    });
                } catch (aiError) {
                    console.error('[Background] AI explanation failed:', aiError);
                    // Send fallback so UI doesn't stay on "Analyzing..."
                    chrome.tabs.sendMessage(tabId, {
                        type: 'AI_EXPLANATION',
                        explanation: 'This site appears suspicious based on detected patterns. Exercise caution and avoid entering personal information.'
                    });
                }
            }
        } catch (error) {
            console.error('[Background] Failed to scan URL:', error);
        }
    }
});
