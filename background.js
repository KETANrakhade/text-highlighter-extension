// Background service worker to handle storage operations

console.log('Background service worker loaded');

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  if (request.action === 'saveHighlight') {
    // Get existing highlights
    chrome.storage.local.get(['highlights'], (result) => {
      const highlights = result.highlights || [];
      highlights.push(request.highlight);
      
      // Save updated highlights
      chrome.storage.local.set({ highlights: highlights }, () => {
        if (chrome.runtime.lastError) {
          console.error('Storage error:', chrome.runtime.lastError);
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          console.log('Highlight saved successfully. Total:', highlights.length);
          sendResponse({ success: true, total: highlights.length });
        }
      });
    });
    
    // Return true to indicate we'll send response asynchronously
    return true;
  }
  
  if (request.action === 'getHighlights') {
    chrome.storage.local.get(['highlights'], (result) => {
      sendResponse({ highlights: result.highlights || [] });
    });
    return true;
  }
});
