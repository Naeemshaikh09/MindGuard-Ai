/**
 * Client-side chunk loading error handler
 * Automatically retries failed chunk loads and reloads page if necessary
 */

let retryCount = 0;
const MAX_RETRIES = 2;

export function setupChunkErrorHandler() {
  if (typeof window === 'undefined') return;

  // Handle chunk loading errors globally
  window.addEventListener('error', (event) => {
    const error = event.error;
    
    // Check if it's a chunk loading error
    if (
      error?.name === 'ChunkLoadError' ||
      error?.message?.includes('Loading chunk') ||
      error?.message?.includes('Failed to import') ||
      event.filename?.includes('_next/static/chunks/')
    ) {
      console.warn('Chunk loading error detected:', error?.message || event.message);
      
      if (retryCount < MAX_RETRIES) {
        retryCount++;
        console.log(`Auto-reloading due to chunk error (attempt ${retryCount}/${MAX_RETRIES})`);
        
        // Show toast notification
        import('./toast').then(({ toast }) => {
          toast.chunkError();
        });
        
        // Wait a bit then reload
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        console.error('Max chunk loading retries exceeded');
        showChunkErrorMessage();
      }
      
      // Prevent the error from propagating
      event.preventDefault();
      return false;
    }
  });

  // Handle unhandled promise rejections (async chunk loading)
  window.addEventListener('unhandledrejection', (event) => {
    const error = event.reason;
    
    if (
      error?.name === 'ChunkLoadError' ||
      error?.message?.includes('Loading chunk') ||
      error?.message?.includes('Failed to import')
    ) {
      console.warn('Async chunk loading error:', error.message);
      
      if (retryCount < MAX_RETRIES) {
        retryCount++;
        
        import('./toast').then(({ toast }) => {
          toast.chunkError();
        });
        
        setTimeout(() => window.location.reload(), 1500);
        event.preventDefault();
      }
    }
  });
}

function showChunkErrorMessage() {
  // Create a simple overlay message
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  `;
  
  overlay.innerHTML = `
    <div style="
      background: white;
      padding: 2rem;
      border-radius: 12px;
      max-width: 400px;
      text-align: center;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
    ">
      <div style="
        width: 48px;
        height: 48px;
        background: #dbeafe;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 1rem;
      ">
        <svg width="24" height="24" fill="#3b82f6" viewBox="0 0 24 24">
          <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
        </svg>
      </div>
      <h3 style="margin: 0 0 0.5rem; font-size: 1.125rem; font-weight: 600; color: #111827;">
        App Updated
      </h3>
      <p style="margin: 0 0 1.5rem; color: #6b7280; font-size: 0.875rem;">
        MindGuard AI has been updated with new features. Please refresh to continue.
      </p>
      <button onclick="window.location.reload()" style="
        background: #6366f1;
        color: white;
        border: none;
        padding: 0.75rem 1.5rem;
        border-radius: 8px;
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 0.2s;
      " onmouseover="this.style.background='#5b5bd6'" onmouseout="this.style.background='#6366f1'">
        Refresh Now
      </button>
    </div>
  `;
  
  document.body.appendChild(overlay);
}

// Reset retry count on successful navigation
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    retryCount = 0;
  });
}