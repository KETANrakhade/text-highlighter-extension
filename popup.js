// Popup script to display and manage saved highlights

document.addEventListener('DOMContentLoaded', () => {
  loadHighlights();
  
  // Add refresh button listener
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      loadHighlights();
    });
  }
});

async function loadHighlights() {
  try {
    const result = await chrome.storage.local.get(['highlights']);
    const highlights = result.highlights || [];
    console.log('Loaded highlights:', highlights.length);
    displayHighlights(highlights);
  } catch (error) {
    console.error('Error loading highlights:', error);
    const listContainer = document.getElementById('highlights-list');
    listContainer.innerHTML = '<div class="empty-state">Error loading highlights. Please try again.</div>';
  }
}

function displayHighlights(highlights) {
  const listContainer = document.getElementById('highlights-list');
  
  if (highlights.length === 0) {
    listContainer.innerHTML = '<div class="empty-state">No highlights saved yet. Select text on any page to save highlights!</div>';
    return;
  }
  
  // Sort by timestamp (newest first)
  highlights.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
  listContainer.innerHTML = highlights.map(highlight => {
    const date = new Date(highlight.timestamp);
    const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    return `
      <div class="highlight-item" data-id="${highlight.id}">
        <div class="highlight-header">
          <div style="flex: 1; min-width: 0;">
            <div class="highlight-title" title="${highlight.title}">${escapeHtml(highlight.title)}</div>
            <div class="highlight-url" title="${highlight.url}">${escapeHtml(highlight.url)}</div>
          </div>
          <button class="delete-btn" data-id="${highlight.id}">Delete</button>
        </div>
        <div class="highlight-text">${escapeHtml(highlight.text)}</div>
        <div class="highlight-meta">
          <span class="highlight-date">${formattedDate}</span>
        </div>
      </div>
    `;
  }).join('');
  
  // Add delete button event listeners
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      deleteHighlight(id);
    });
  });
}

async function deleteHighlight(id) {
  try {
    const result = await chrome.storage.local.get(['highlights']);
    const highlights = result.highlights || [];
    const filtered = highlights.filter(h => h.id !== id);
    await chrome.storage.local.set({ highlights: filtered });
    loadHighlights(); // Reload the list
  } catch (error) {
    console.error('Error deleting highlight:', error);
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Listen for storage changes to update the list in real-time
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.highlights) {
    loadHighlights();
  }
});

