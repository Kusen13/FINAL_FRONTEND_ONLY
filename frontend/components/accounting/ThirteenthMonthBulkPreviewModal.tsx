import { X, Printer, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ThirteenthMonthRecord } from '../../utils/thirteenthMonthStorage';
import { generate13thMonthSlipPDF } from '../../utils/thirteenthMonthPrintUtils';
import { export13thMonthToExcel, export13thMonthToCSV, export13thMonthSummary } from '../../utils/thirteenthMonthExport';
import { getCurrentUser } from '../../utils/userStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';

interface ThirteenthMonthBulkPreviewModalProps {
  records: ThirteenthMonthRecord[];
  year: number;
  onClose: () => void;
}

export function ThirteenthMonthBulkPreviewModal({ records, year, onClose }: ThirteenthMonthBulkPreviewModalProps) {
  const [isPrinting, setIsPrinting] = useState(false);
  const user = getCurrentUser();

  /**
   * ✅ BULK PRINT ALL 13TH MONTH SLIPS (Multi-page print)
   */
  const handleBulkPrint = async () => {
    if (records.length === 0) {
      toast.warning('No records to print');
      return;
    }

    setIsPrinting(true);

    try {
      toast.info('🖨️ Preparing All 13th Month Slips...', {
        description: `Generating ${records.length} slips`,
        duration: 2000
      });

      // Generate ALL slips in one print dialog
      const allSlipsHTML: string[] = [];
      
      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        
        // Generate individual slip HTML (but don't trigger print yet)
        const slipHTML = await generateSlipHTML(record);
        allSlipsHTML.push(slipHTML);
      }

      // Combine all slips into ONE document with page breaks
      const combinedHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>13th Month Pay Slips - ${year} (${records.length} Employees)</title>
          <style>
            @page {
              size: Letter;
              margin: 0.4in 0.5in;
            }
            
            .page-break {
              page-break-after: always;
            }
          </style>
        </head>
        <body>
          ${allSlipsHTML.map((html, index) => {
            // Extract body content only
            const bodyMatch = html.match(/<body>([\s\S]*)<\/body>/);
            const content = bodyMatch ? bodyMatch[1] : html;
            
            // Add page break after each slip except the last one
            return index < allSlipsHTML.length - 1 
              ? `<div class="page-break">${content}</div>` 
              : content;
          }).join('\n')}
        </body>
        </html>
      `;

      // Open print dialog with ALL slips
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(combinedHTML);
        printWindow.document.close();
        
        // Wait for content to load, then print
        printWindow.onload = () => {
          printWindow.focus();
          printWindow.print();
        };

        toast.success('✅ Print Dialog Opened!', {
          description: `${records.length} slips ready to print`
        });

        // Audit log
        if (user) {
          addAuditLog(
            user.fullName,
            user.role,
            AUDIT_ACTIONS.THIRTEENTH_MONTH_DOWNLOADED,
            AUDIT_MODULES.PAYROLL,
            `Bulk printed ${records.length} 13th month pay slips for ${year}`,
            { year, count: records.length }
          );
        }

        onClose();
      } else {
        toast.error('Failed to open print window', {
          description: 'Please allow popups for this site'
        });
      }
    } catch (error) {
      console.error('❌ Bulk print failed:', error);
      toast.error('Print Failed', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setIsPrinting(false);
    }
  };

  /**
   * Helper: Generate individual slip HTML (returns HTML string)
   */
  const generateSlipHTML = async (record: ThirteenthMonthRecord): Promise<string> => {
    // Reuse the same HTML generation logic from thirteenthMonthPrintUtils.ts
    return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 7.5in; margin: 0 auto;">
        <div style="text-align: center; border-bottom: 3px solid #1a1f37; padding-bottom: 10px; margin-bottom: 15px;">
          <div style="font-size: 22px; font-weight: bold; color: #1a1f37; margin-bottom: 3px;">🏢 FAST SERVICES</div>
          <div style="font-size: 16px; font-weight: bold; color: #1a1f37; margin-bottom: 2px;">FAST SERVICES CORPORATION</div>
          <div style="font-size: 9px; color: #666;">Meycauayan, Bulacan<br>Tel: (044) 123-4567 | Email: hr@fastservices.com</div>
        </div>
        
        <div style="font-size: 18px; font-weight: bold; text-align: center; color: #1a1f37; text-transform: uppercase; margin: 12px 0 5px 0;">13th Month Pay Slip</div>
        <div style="text-align: center; font-size: 13px; color: #28a745; font-weight: bold; margin-bottom: 15px;">Year ${record.year}</div>
        
        <div style="background: #f8f9fa; border: 2px solid #dee2e6; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
          <div style="font-size: 10px; font-weight: bold; color: #666; text-transform: uppercase; margin-bottom: 8px; border-bottom: 2px solid #dee2e6; padding-bottom: 3px;">Employee Information</div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
            <div><div style="font-size: 8px; color: #666; margin-bottom: 2px;">Employee ID</div><div style="font-size: 11px; font-weight: 600;">${record.employeeId}</div></div>
            <div><div style="font-size: 8px; color: #666; margin-bottom: 2px;">Full Name</div><div style="font-size: 11px; font-weight: 600;">${record.employeeName}</div></div>
            <div><div style="font-size: 8px; color: #666; margin-bottom: 2px;">Type</div><div style="font-size: 11px; font-weight: 600;">Regular</div></div>
            <div><div style="font-size: 8px; color: #666; margin-bottom: 2px;">Position</div><div style="font-size: 11px; font-weight: 600;">${record.position}</div></div>
            <div><div style="font-size: 8px; color: #666; margin-bottom: 2px;">Department</div><div style="font-size: 11px; font-weight: 600;">${record.department}</div></div>
            <div><div style="font-size: 8px; color: #666; margin-bottom: 2px;">Year</div><div style="font-size: 11px; font-weight: 600;">${record.year}</div></div>
          </div>
        </div>
        
        <div style="background: #f8f9fa; border: 2px solid #dee2e6; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
          <div style="font-size: 10px; font-weight: bold; color: #666; text-transform: uppercase; margin-bottom: 8px; border-bottom: 2px solid #dee2e6; padding-bottom: 3px;">Attendance Summary</div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
            <div style="background: #f8f9fa; border: 2px solid #007bff; border-radius: 6px; padding: 10px; text-align: center;">
              <div style="font-size: 8px; color: #666; text-transform: uppercase; margin-bottom: 4px;">Total Hours Worked</div>
              <div style="font-size: 22px; font-weight: bold; color: #007bff; margin-bottom: 2px;">${record.hoursWorked || 0}</div>
              <div style="font-size: 8px; color: #999;">hrs</div>
            </div>
            <div style="background: #f8f9fa; border: 2px solid #28a745; border-radius: 6px; padding: 10px; text-align: center;">
              <div style="font-size: 8px; color: #666; text-transform: uppercase; margin-bottom: 4px;">Days Worked</div>
              <div style="font-size: 22px; font-weight: bold; color: #28a745; margin-bottom: 2px;">${record.daysWorked}</div>
              <div style="font-size: 8px; color: #999;">days</div>
            </div>
            <div style="background: #f8f9fa; border: 2px solid #6f42c1; border-radius: 6px; padding: 10px; text-align: center;">
              <div style="font-size: 8px; color: #666; text-transform: uppercase; margin-bottom: 4px;">Months Worked</div>
              <div style="font-size: 22px; font-weight: bold; color: #6f42c1; margin-bottom: 2px;">${record.monthsWorked.toFixed(2)}</div>
              <div style="font-size: 8px; color: #999;">months</div>
            </div>
          </div>
        </div>
        
        <div style="background: #f8f9fa; border: 2px solid #dee2e6; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
          <div style="font-size: 10px; font-weight: bold; color: #666; text-transform: uppercase; margin-bottom: 8px; border-bottom: 2px solid #dee2e6; padding-bottom: 3px;">Earnings</div>
          <div style="padding: 6px 0; border-bottom: 1px solid #dee2e6; display: flex; justify-content: space-between;">
            <span style="font-size: 10px; color: #666;">Total Basic Salary (${record.year})</span>
            <span style="font-size: 10px; font-weight: 600;">₱${record.totalBasicSalary.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          </div>
          <div style="padding: 6px 0; border-bottom: 1px solid #dee2e6; display: flex; justify-content: space-between;">
            <span style="font-size: 10px; color: #666;">Number of Payroll Periods</span>
            <span style="font-size: 10px; font-weight: 600;">${record.basicPayBreakdown.length} periods</span>
          </div>
          <div style="background: #e9ecef; padding: 8px; margin: 6px -10px -10px -10px; border-radius: 0 0 4px 4px; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 10px; color: #666;">Computation Formula (PD 851)</div>
              <div style="font-size: 9px; color: #666; font-family: 'Courier New', monospace; margin-top: 2px;">13th Month Pay = Total Basic Salary ÷ 12</div>
            </div>
            <div style="font-size: 12px; font-weight: bold; color: #28a745;">₱${record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>
        
        <div style="background: #cfe2ff; border: 2px solid #0d6efd; border-radius: 6px; padding: 10px 15px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 11px; color: #084298; font-weight: bold; text-transform: uppercase;">Gross Pay</span>
          <span style="font-size: 18px; font-weight: bold; color: #0d6efd;">₱${record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
        </div>
        
        <div style="background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%); border: 3px solid #28a745; border-radius: 8px; padding: 15px 20px; text-align: center; margin-bottom: 10px;">
          <div style="font-size: 10px; color: #155724; font-weight: 600; margin-bottom: 3px; text-transform: uppercase;">13th Month Pay</div>
          <div style="font-size: 11px; color: #155724; font-weight: bold; margin-bottom: 5px; text-transform: uppercase;">NET PAY</div>
          <div style="font-size: 32px; font-weight: bold; color: #28a745;">₱${record.thirteenthMonthAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
        </div>
        
        <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid #dee2e6; text-align: center; font-size: 8px; color: #999;">
          Computer-generated document. No signature required. | Generated on ${new Date().toLocaleDateString('en-PH', {
            month: 'long',
            day: 'numeric',
            year: 'numeric'
          })}
        </div>
      </div>
    `;
  };

  const handleExportExcel = () => {
    try {
      export13thMonthToExcel(records, year);
      toast.success('Excel file downloaded!', {
        description: `${records.length} records exported`
      });
    } catch (error) {
      toast.error('Export Failed');
    }
  };

  const handleExportCSV = () => {
    try {
      export13thMonthToCSV(records, year);
      toast.success('CSV file downloaded!', {
        description: `${records.length} records exported`
      });
    } catch (error) {
      toast.error('Export Failed');
    }
  };

  const handleExportSummary = () => {
    try {
      export13thMonthSummary(records, year);
      toast.success('Summary report downloaded!', {
        description: `Multi-sheet Excel report for ${year}`
      });
    } catch (error) {
      toast.error('Export Failed');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a2332] rounded-lg border-2 border-gray-700 max-w-2xl w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1a2332] to-[#243447] border-b-2 border-gray-700 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
              <Printer className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl text-white font-bold">Bulk Export & Print</h2>
              <p className="text-gray-400 text-sm">{records.length} Employees | Year {year}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400 hover:text-white" />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-8 space-y-6">
          {/* Info Box */}
          <div className="bg-blue-500/10 border-2 border-blue-500/30 rounded-lg p-4">
            <div className="text-blue-300 text-sm font-semibold mb-2">
              📋 What You Can Do
            </div>
            <ul className="text-gray-300 text-xs leading-relaxed space-y-1 ml-4">
              <li>• <strong className="text-white">Bulk Print:</strong> Print all {records.length} 13th month slips in one print dialog</li>
              <li>• <strong className="text-white">Export Excel:</strong> Download detailed employee data with computations</li>
              <li>• <strong className="text-white">Export CSV:</strong> Download simple CSV format for external tools</li>
              <li>• <strong className="text-white">Export Summary:</strong> Multi-sheet Excel with summary and details</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {/* Bulk Print Button - PRIMARY */}
            <button
              onClick={handleBulkPrint}
              disabled={isPrinting}
              className="w-full flex items-center justify-between gap-3 p-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg transition-all border-2 border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-3">
                {isPrinting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Printer className="w-5 h-5" />
                )}
                <div className="text-left">
                  <div className="font-bold">Print All 13th Month Slips</div>
                  <div className="text-xs opacity-90">
                    {isPrinting ? 'Generating documents...' : `${records.length} slips • Multi-page print`}
                  </div>
                </div>
              </div>
              <div className="text-xs bg-white/20 px-3 py-1 rounded-full font-semibold">
                RECOMMENDED
              </div>
            </button>

            {/* Export Options */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={handleExportExcel}
                className="flex flex-col items-center gap-2 p-4 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors border border-green-500"
              >
                <FileSpreadsheet className="w-5 h-5" />
                <div className="text-xs font-semibold">Export Excel</div>
              </button>
              
              <button
                onClick={handleExportCSV}
                className="flex flex-col items-center gap-2 p-4 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors border border-gray-500"
              >
                <FileSpreadsheet className="w-5 h-5" />
                <div className="text-xs font-semibold">Export CSV</div>
              </button>
              
              <button
                onClick={handleExportSummary}
                className="flex flex-col items-center gap-2 p-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors border border-purple-500"
              >
                <FileSpreadsheet className="w-5 h-5" />
                <div className="text-xs font-semibold">Multi-Sheet</div>
              </button>
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <div className="bg-gradient-to-r from-[#1a2332] to-[#243447] border-t-2 border-gray-700 p-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-semibold"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
