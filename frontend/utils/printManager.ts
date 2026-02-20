/**
 * 🖨️ CENTRALIZED PRINT MANAGER
 * 
 * Fixes print dialog looping issues by:
 * - Using hidden iframe instead of window.open() (no popup blocker)
 * - Single event listener with automatic cleanup
 * - Global lock to prevent multiple simultaneous prints
 * - Emergency cleanup mechanism
 * - Guaranteed cleanup with timeout fallback
 */

// Global lock to prevent multiple prints at once
let isPrinting = false;
let currentIframe: HTMLIFrameElement | null = null;
let cleanupTimeout: NodeJS.Timeout | null = null;

/**
 * Emergency cleanup function
 * Removes any stuck iframes and resets state
 */
export const emergencyCleanup = () => {
  console.log('🚨 Emergency cleanup triggered');
  
  // Clear any pending timeouts
  if (cleanupTimeout) {
    clearTimeout(cleanupTimeout);
    cleanupTimeout = null;
  }
  
  // Remove current iframe
  if (currentIframe) {
    try {
      currentIframe.remove();
    } catch (e) {
      console.error('Error removing iframe:', e);
    }
    currentIframe = null;
  }
  
  // Remove all print iframes (failsafe)
  const allPrintIframes = document.querySelectorAll('iframe[data-print-frame="true"]');
  allPrintIframes.forEach(iframe => {
    try {
      iframe.remove();
    } catch (e) {
      console.error('Error removing iframe:', e);
    }
  });
  
  // Reset lock
  isPrinting = false;
  
  console.log('✅ Emergency cleanup complete');
};

/**
 * Internal cleanup function - IMMEDIATE cleanup to prevent loops
 */
const cleanup = () => {
  console.log('🧹 Starting cleanup...');
  
  // Clear timeout immediately
  if (cleanupTimeout) {
    clearTimeout(cleanupTimeout);
    cleanupTimeout = null;
  }
  
  // Remove iframe IMMEDIATELY (no delay)
  if (currentIframe) {
    try {
      console.log('🗑️ Removing iframe immediately');
      currentIframe.remove();
      currentIframe = null;
    } catch (e) {
      console.error('Error removing iframe:', e);
    }
  }
  
  // Reset lock LAST
  isPrinting = false;
  console.log('✅ Cleanup complete, isPrinting = false');
};

/**
 * Main print function using hidden iframe
 * 
 * @param htmlContent - Complete HTML document to print
 * @param options - Optional configuration
 */
export const printDocument = (
  htmlContent: string,
  options?: {
    onSuccess?: () => void;
    onError?: (error: string) => void;
    onCancel?: () => void;
  }
): void => {
  // Prevent multiple simultaneous prints
  if (isPrinting) {
    console.warn('⚠️ Print already in progress - BLOCKING new print request');
    console.warn('⚠️ If stuck, press Ctrl+Shift+P to force cleanup');
    options?.onError?.('Print operation already in progress. Please wait or press Ctrl+Shift+P to force cleanup.');
    return;
  }
  
  // Clean up any leftover iframes from previous operations (safety)
  const existingFrames = document.querySelectorAll('iframe[data-print-frame="true"]');
  if (existingFrames.length > 0) {
    console.warn(`⚠️ Found ${existingFrames.length} leftover print frames, cleaning up...`);
    existingFrames.forEach(frame => frame.remove());
  }
  
  isPrinting = true;
  console.log('🖨️ Starting NEW print operation, isPrinting = true');
  
  try {
    // Create hidden iframe with better compatibility
    const iframe = document.createElement('iframe');
    iframe.setAttribute('data-print-frame', 'true');
    iframe.setAttribute('name', 'print-frame-' + Date.now());
    
    // Make it truly invisible
    iframe.style.cssText = `
      position: absolute;
      width: 0px;
      height: 0px;
      left: -9999px;
      top: -9999px;
      border: none;
      visibility: hidden;
      opacity: 0;
    `;
    
    // Store reference
    currentIframe = iframe;
    
    // Append to body
    document.body.appendChild(iframe);
    
    // Get iframe's content window and document
    const iframeWindow = iframe.contentWindow;
    const iframeDoc = iframe.contentDocument || iframeWindow?.document;
    
    if (!iframeWindow || !iframeDoc) {
      throw new Error('Failed to access iframe window or document');
    }
    
    // Write content to iframe
    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();
    
    // Wait for content to load, then print
    iframe.onload = function() {
      // Remove the onload handler immediately to prevent re-execution
      iframe.onload = null;
      
      try {
        console.log('📄 Content loaded, triggering print');
        
        let hasCompleted = false; // CRITICAL: Ensure callbacks only fire once
        let printStarted = false;
        let printDialogOpen = false;
        
        // Track when print dialog opens
        const beforePrintHandler = () => {
          console.log('🖨️ Print dialog opened');
          printDialogOpen = true;
          printStarted = true;
        };
        
        // Track when print dialog closes (both print and cancel trigger this)
        const afterPrintHandler = () => {
          // CRITICAL: Prevent multiple executions
          if (hasCompleted) {
            console.warn('⚠️ afterPrintHandler already executed, ignoring');
            return;
          }
          hasCompleted = true;
          
          console.log('✅ Print dialog closed');
          printDialogOpen = false;
          
          // Cleanup FIRST before calling callback
          cleanup();
          
          // Then call success callback
          try {
            options?.onSuccess?.();
          } catch (callbackError) {
            console.error('Error in onSuccess callback:', callbackError);
          }
        };
        
        // Add event listeners with { once: true } for extra safety
        iframeWindow.addEventListener('beforeprint', beforePrintHandler, { once: true });
        iframeWindow.addEventListener('afterprint', afterPrintHandler, { once: true });
        
        // Emergency timeout - 30 seconds
        cleanupTimeout = setTimeout(() => {
          // CRITICAL: Check if already completed
          if (hasCompleted) {
            console.log('✅ Already completed, ignoring timeout');
            return;
          }
          hasCompleted = true;
          
          console.warn('⚠️ Print timeout - cleaning up');
          
          // If dialog never opened, it's an error
          if (!printStarted) {
            cleanup();
            options?.onError?.('Print dialog failed to open');
            return;
          }
          
          // If dialog is still open after 30s, force cleanup
          if (printDialogOpen) {
            cleanup();
            options?.onCancel?.();
          }
        }, 30000);
        
        // Focus and trigger print with better error handling
        try {
          iframeWindow.focus();
        } catch (focusError) {
          console.warn('Could not focus iframe window:', focusError);
        }
        
        // Small delay to ensure content is rendered
        setTimeout(() => {
          try {
            iframeWindow.print();
            console.log('🖨️ Print method called');
          } catch (printCallError) {
            console.error('Failed to call print():', printCallError);
            if (!hasCompleted) {
              hasCompleted = true;
              cleanup();
              options?.onError?.('Failed to open print dialog. Please try again.');
            }
          }
        }, 100);
        
      } catch (printError) {
        console.error('Print error:', printError);
        cleanup();
        options?.onError?.('Failed to open print dialog');
      }
    };
    
    // Error handler
    iframe.onerror = function() {
      iframe.onerror = null;
      console.error('❌ Iframe loading error');
      cleanup();
      options?.onError?.('Failed to load print content');
    };
    
  } catch (error) {
    console.error('❌ Print setup error:', error);
    cleanup();
    options?.onError?.('Failed to initialize print');
  }
};

/**
 * Print from a DOM element reference
 * 
 * @param element - HTML element to print
 * @param title - Document title
 * @param additionalCSS - Optional additional CSS styles
 */
export const printElement = (
  element: HTMLElement,
  title: string,
  additionalCSS?: string,
  options?: {
    onSuccess?: () => void;
    onError?: (error: string) => void;
    onCancel?: () => void;
  }
): void => {
  const defaultCSS = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { 
        font-family: Arial, sans-serif; 
        padding: 20px;
        background: white;
      }
      @media print {
        body { background: white; }
        .no-print { display: none !important; }
      }
    </style>
  `;
  
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        ${defaultCSS}
        ${additionalCSS || ''}
      </head>
      <body>
        ${element.innerHTML}
      </body>
    </html>
  `;
  
  printDocument(htmlContent, options);
};

// ✅ KEYBOARD SHORTCUT: Ctrl+Shift+P for emergency cleanup
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'P') {
      e.preventDefault();
      emergencyCleanup();
    }
  });
}
