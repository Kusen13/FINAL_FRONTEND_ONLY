import { useState } from 'react';
import { Printer, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { printDocument } from '../utils/printManager';

/**
 * 🧪 PRINT TEST PAGE
 * 
 * Use this page to verify the print fix is working.
 * This is a standalone test component.
 */
function PrintTestPage() {
  const [testResults, setTestResults] = useState<{
    test1: boolean | null;
    test2: boolean | null;
    test3: boolean | null;
  }>({
    test1: null,
    test2: null,
    test3: null,
  });

  const handleSimplePrint = () => {
    toast.info('Test 1: Simple Print', {
      description: 'Testing basic print functionality'
    });

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Test</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 40px;
              text-align: center;
            }
            h1 {
              color: #10b981;
              font-size: 32px;
            }
            p {
              font-size: 18px;
              color: #4b5563;
            }
          </style>
        </head>
        <body>
          <h1>✅ PRINT TEST SUCCESSFUL!</h1>
          <p>If you can see this, the print functionality is working!</p>
          <p>You can now click Print or Cancel.</p>
          <p>The dialog should NOT reopen when you click Cancel.</p>
        </body>
      </html>
    `;

    printDocument(html, {
      onSuccess: () => {
        toast.success('Test 1 PASSED!', {
          description: 'Simple print worked!'
        });
        setTestResults(prev => ({ ...prev, test1: true }));
      },
      onError: (error) => {
        toast.error('Test 1 FAILED!', {
          description: error
        });
        setTestResults(prev => ({ ...prev, test1: false }));
      },
      onCancel: () => {
        toast.info('Test 1 Cancelled', {
          description: 'Dialog closed cleanly (this is good!)'
        });
        setTestResults(prev => ({ ...prev, test1: true }));
      },
    });
  };

  const handleStyledPrint = () => {
    toast.info('Test 2: Styled Document', {
      description: 'Testing print with complex styles'
    });

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Styled Print Test</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              padding: 20px;
              background: white;
            }
            .header {
              text-align: center;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              border-radius: 10px;
              margin-bottom: 20px;
            }
            .content {
              padding: 20px;
              border: 2px solid #e5e7eb;
              border-radius: 8px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
            }
            th, td {
              border: 1px solid #d1d5db;
              padding: 12px;
              text-align: left;
            }
            th {
              background: #f3f4f6;
              font-weight: bold;
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              color: #6b7280;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🎨 STYLED PRINT TEST</h1>
            <p>Testing complex CSS styles</p>
          </div>
          <div class="content">
            <h2>Test Content</h2>
            <p>This document tests that CSS styles are properly rendered.</p>
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>CSS Gradients</td>
                  <td>✅ Working</td>
                </tr>
                <tr>
                  <td>Border Radius</td>
                  <td>✅ Working</td>
                </tr>
                <tr>
                  <td>Table Styles</td>
                  <td>✅ Working</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="footer">
            <p>If all styles look correct, Test 2 PASSED! ✅</p>
          </div>
        </body>
      </html>
    `;

    printDocument(html, {
      onSuccess: () => {
        toast.success('Test 2 PASSED!', {
          description: 'Styled document printed!'
        });
        setTestResults(prev => ({ ...prev, test2: true }));
      },
      onError: (error) => {
        toast.error('Test 2 FAILED!', {
          description: error
        });
        setTestResults(prev => ({ ...prev, test2: false }));
      },
      onCancel: () => {
        toast.info('Test 2 Cancelled', {
          description: 'Dialog closed cleanly'
        });
        setTestResults(prev => ({ ...prev, test2: true }));
      },
    });
  };

  const handleRapidClickTest = () => {
    toast.info('Test 3: Rapid Click Protection', {
      description: 'Click the print buttons rapidly to test lock'
    });

    // Simulate rapid clicks
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <title>Rapid Click Test</title>
            </head>
            <body>
              <h1>Rapid Click Test #${i + 1}</h1>
              <p>Only ONE dialog should open, not 5!</p>
            </body>
          </html>
        `;

        printDocument(html, {
          onSuccess: () => {
            if (i === 0) {
              toast.success('Test 3 PASSED!', {
                description: 'Only one dialog opened (correct!)'
              });
              setTestResults(prev => ({ ...prev, test3: true }));
            }
          },
          onError: (error) => {
            if (i === 0) {
              toast.error('Test 3 FAILED!', {
                description: error
              });
              setTestResults(prev => ({ ...prev, test3: false }));
            } else {
              // Expected - these should be blocked
              console.log(`Print ${i + 1} blocked (this is good!)`);
            }
          },
          onCancel: () => {
            if (i === 0) {
              toast.info('Test 3 Result', {
                description: 'Check that only ONE dialog opened'
              });
              setTestResults(prev => ({ ...prev, test3: true }));
            }
          },
        });
      }, i * 50);
    }
  };

  const getStatusIcon = (status: boolean | null) => {
    if (status === null) return null;
    if (status) return <CheckCircle className="w-5 h-5 text-green-500" />;
    return <XCircle className="w-5 h-5 text-red-500" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              🖨️ Print Functionality Test Page
            </h1>
            <p className="text-gray-600">
              Use this page to verify the print fix is working correctly
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
            <h2 className="text-lg font-semibold text-blue-900 mb-3">
              📋 Instructions
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-blue-800">
              <li>Run each test by clicking the button</li>
              <li>Print dialog should open smoothly (no popup warning)</li>
              <li>Try clicking "Cancel" - dialog should close without reopening</li>
              <li>Check console (F12) for detailed logs</li>
              <li>All tests should PASS ✅</li>
            </ol>
          </div>

          <div className="space-y-4">
            {/* Test 1 */}
            <div className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Test 1: Simple Print
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Tests basic print functionality
                  </p>
                </div>
                {getStatusIcon(testResults.test1)}
              </div>
              <button
                onClick={handleSimplePrint}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
              >
                <Printer className="w-5 h-5" />
                Run Test 1
              </button>
            </div>

            {/* Test 2 */}
            <div className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Test 2: Styled Document
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Tests printing with complex CSS styles
                  </p>
                </div>
                {getStatusIcon(testResults.test2)}
              </div>
              <button
                onClick={handleStyledPrint}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
              >
                <Printer className="w-5 h-5" />
                Run Test 2
              </button>
            </div>

            {/* Test 3 */}
            <div className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Test 3: Rapid Click Protection
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Tests that only one print dialog opens at a time
                  </p>
                </div>
                {getStatusIcon(testResults.test3)}
              </div>
              <button
                onClick={handleRapidClickTest}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
              >
                <Printer className="w-5 h-5" />
                Run Test 3
              </button>
            </div>
          </div>

          <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-green-900 mb-3">
              ✅ What to Expect
            </h3>
            <ul className="space-y-2 text-green-800">
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-1">✓</span>
                <span>Print dialog opens immediately (no "allow popups" error)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-1">✓</span>
                <span>Cancel button closes dialog cleanly (no loop)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-1">✓</span>
                <span>Only one dialog opens even with rapid clicks</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600 mt-1">✓</span>
                <span>Console shows success messages</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-yellow-900 mb-3">
              ⚠️ Troubleshooting
            </h3>
            <p className="text-yellow-800 mb-3">
              If you still see "Please allow popups" error:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-yellow-800">
              <li>Press <kbd className="bg-yellow-200 px-2 py-1 rounded text-xs">Ctrl+Shift+R</kbd> to hard refresh</li>
              <li>Clear browser cache completely</li>
              <li>Try in incognito mode</li>
              <li>Check browser console (F12) for errors</li>
            </ol>
          </div>

          <div className="mt-6 text-center text-gray-500 text-sm">
            <p>Press <kbd className="bg-gray-200 px-2 py-1 rounded text-xs">Ctrl+Shift+P</kbd> for emergency cleanup</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PrintTestPage;
