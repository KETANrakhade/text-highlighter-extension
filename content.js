// Content script to handle text selection and show save popup
console.log('Text Highlighter content script loaded');

let popup = null;
let selectedText = '';
let selectionRange = null;

// Listen for text selection
document.addEventListener('mouseup', handleTextSelection);
document.addEventListener('keyup', handleTextSelection);

function handleTextSelection() {
  const selection = window.getSelection();
  const text = selection.toString().trim();
  
  console.log('Text selected:', text.length > 0 ? `"${text.substring(0, 50)}..."` : 'none');
  
  // Remove existing popup if any
  if (popup) {
    popup.remove();
    popup = null;
  }
  
  // Only show popup if there's selected text
  if (text.length > 0 && selection.rangeCount > 0) {
    try {
      selectedText = text;
      selectionRange = selection.getRangeAt(0);
      console.log('Showing save popup');
      showSavePopup(selectionRange);
    } catch (e) {
      console.error('Error showing popup:', e);
    }
  }
}

function showSavePopup(range) {
  // Get the bounding rectangle of the selection
  const rect = range.getBoundingClientRect();
  
  // Create popup element
  popup = document.createElement('div');
  popup.className = 'highlight-popup';
  popup.innerHTML = `
    <span>Save Highlight?</span>
    <button id="save-highlight-btn">Save</button>
  `;
  
  // Position popup above the selection, or below if near top of page
  const popupHeight = 40;
  const spaceAbove = rect.top;
  const spaceBelow = window.innerHeight - rect.bottom;
  
  let topPosition;
  if (spaceAbove > popupHeight + 10) {
    // Position above
    topPosition = rect.top + window.scrollY - popupHeight - 5;
  } else {
    // Position below
    topPosition = rect.bottom + window.scrollY + 5;
  }
  
  popup.style.left = `${Math.max(5, rect.left + window.scrollX)}px`;
  popup.style.top = `${topPosition}px`;
  
  // Handle save button click BEFORE appending to prevent event conflicts
  const saveBtn = popup.querySelector('#save-highlight-btn');
  if (saveBtn) {
    // Use mousedown instead of click to fire before any other handlers
    saveBtn.addEventListener('mousedown', (e) => {
      console.log('Save button clicked (mousedown)');
      e.stopPropagation();
      e.preventDefault();
      saveHighlight(selectedText, range);
    }, true);
    
    // Also add click handler as backup
    saveBtn.addEventListener('click', (e) => {
      console.log('Save button clicked (click)');
      e.stopPropagation();
      e.preventDefault();
    }, true);
  } else {
    console.error('Save button not found in popup');
  }
  
  // Append to body
  document.body.appendChild(popup);
  console.log('Popup appended to body');
  
  // Remove popup when clicking outside - but not on the popup itself
  setTimeout(() => {
    document.addEventListener('mousedown', removePopupOnOutsideClick, true);
  }, 100);
}

function removePopupOnOutsideClick(event) {
  // Don't remove if clicking on the save button or anywhere in the popup
  if (event.target && (event.target.id === 'save-highlight-btn' || popup.contains(event.target))) {
    console.log('Clicked inside popup, not removing');
    return;
  }
  
  if (popup && !popup.contains(event.target)) {
    console.log('Removing popup - clicked outside');
    popup.remove();
    popup = null;
    document.removeEventListener('mousedown', removePopupOnOutsideClick, true);
  }
}

function saveHighlight(text, range) {
  try {
    // Remove click listener first to prevent conflicts
    document.removeEventListener('mousedown', removePopupOnOutsideClick, true);
    
    // Get page information
    const pageTitle = document.title;
    const pageUrl = window.location.href;
    
    // Get surrounding context (optional - first 100 chars before and after)
    const container = range.commonAncestorContainer;
    let context = '';
    if (container.nodeType === Node.TEXT_NODE) {
      const parent = container.parentElement;
      if (parent) {
        const textContent = parent.textContent || '';
        const index = textContent.indexOf(text);
        if (index !== -1) {
          const start = Math.max(0, index - 50);
          const end = Math.min(textContent.length, index + text.length + 50);
          context = textContent.substring(start, end);
        }
      }
    }
    
    // Create highlight object
    const highlight = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      text: text,
      url: pageUrl,
      title: pageTitle,
      context: context,
      timestamp: new Date().toISOString()
    };
    
    console.log('Saving highlight:', highlight);
    
    // Send message to background script to save
    chrome.runtime.sendMessage(
      { action: 'saveHighlight', highlight: highlight },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('Runtime error:', chrome.runtime.lastError);
          if (popup) {
            popup.innerHTML = '<span style="color: #f44336;">Error saving</span>';
            setTimeout(() => {
              if (popup) {
                popup.remove();
                popup = null;
              }
            }, 2000);
          }
          return;
        }
        
        if (response && response.success) {
          console.log('Highlight saved successfully. Total highlights:', response.total);
          
          // Show feedback
          if (popup) {
            popup.innerHTML = '<span style="color: #4CAF50;">✓ Saved!</span>';
            setTimeout(() => {
              if (popup) {
                popup.remove();
                popup = null;
              }
            }, 1000);
          }
          
          // Clear selection
          const selection = window.getSelection();
          if (selection.rangeCount > 0) {
            selection.removeAllRanges();
          }
        } else {
          console.error('Save failed:', response);
          if (popup) {
            popup.innerHTML = '<span style="color: #f44336;">Error saving</span>';
            setTimeout(() => {
              if (popup) {
                popup.remove();
                popup = null;
              }
            }, 2000);
          }
        }
      }
    );
  } catch (error) {
    console.error('Error in saveHighlight:', error);
    if (popup) {
      popup.innerHTML = '<span style="color: #f44336;">Error saving</span>';
      setTimeout(() => {
        if (popup) {
          popup.remove();
          popup = null;
        }
      }, 2000);
    }
  }
}

