import { useState, useEffect, useCallback } from 'react';
import {
  getLoanApplicationsByEmployee,
  getActiveLoansByEmployee,
  calculateLoanProgress,
  LoanApplication,
  LOAN_TYPE_COLORS,
  updateLoansBasedOnSystemDate,
} from '../../utils/loanStorage';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import {
  CreditCard,
  CheckCircle,
  DollarSign,
  Calendar,
  TrendingUp,
  AlertCircle,
  Info,
} from 'lucide-react';

function LoanPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [myLoans, setMyLoans] = useState<LoanApplication[]>([]);
  const [activeLoans, setActiveLoans] = useState<LoanApplication[]>([]);
  const [completedLoans, setCompletedLoans] = useState<LoanApplication[]>([]);

  useEffect(() => {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }
  }, []);

  // ✅ DEFINE CALLBACK FIRST (BEFORE useEffect)
  const loadMyLoans = useCallback(() => {
    if (currentUser) {
      const loans = getLoanApplicationsByEmployee(currentUser.id);
      setMyLoans(loans);
      setActiveLoans(loans.filter(l => l.status === 'active'));
      setCompletedLoans(loans.filter(l => l.status === 'completed'));
    }
  }, [currentUser]);

  // ✅ useEffect HOOKS (AFTER CALLBACK IS DEFINED)
  useEffect(() => {
    if (currentUser) {
      loadMyLoans();
    }
  }, [currentUser, loadMyLoans]);

  // ✅ LISTEN FOR SYSTEM DATE CHANGES & AUTO-UPDATE LOANS
  useEffect(() => {
    const handleSystemDateChange = () => {
      console.log('📅 System date changed, updating loans...');
      updateLoansBasedOnSystemDate();
      loadMyLoans(); // Reload to show updated data
    };

    // Listen for system date changes
    window.addEventListener('systemDateChanged', handleSystemDateChange);

    // Also update on mount (in case date was already set)
    updateLoansBasedOnSystemDate();

    return () => {
      window.removeEventListener('systemDateChanged', handleSystemDateChange);
    };
  }, [loadMyLoans]);

  const getLoanTypeColor = (loanTypeId: string) => {
    return LOAN_TYPE_COLORS[loanTypeId] || LOAN_TYPE_COLORS.sss;
  };

  const getStatusBadge = (status: string) => {
    if (status === 'active') {
      return (
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
          <CheckCircle className="w-3 h-3 mr-1" />
          Active
        </Badge>
      );
    }
    return (
      <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">
        <CheckCircle className="w-3 h-3 mr-1" />
        Completed
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">My Loans</h1>
          <p className="text-gray-400 text-sm">View your SSS and PAG-IBIG loan status</p>
        </div>
      </div>

      {/* Info Banner */}
      <Card className="dashboard-card bg-blue-500/5 border-blue-500/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-blue-400 font-semibold mb-1">How to Apply for SSS/PAG-IBIG Loans</p>
              <p className="text-gray-300 text-sm">
                To apply for SSS or PAG-IBIG loans, please visit the respective government offices or their online portals directly. 
                Once approved, HR will encode your loan details into the system for automatic monthly deduction.
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <a 
                  href="https://www.sss.gov.ph" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 underline"
                >
                  🏛️ SSS Website
                </a>
                <a 
                  href="https://www.pagibigfund.gov.ph" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-green-400 hover:text-green-300 underline"
                >
                  🏠 PAG-IBIG Website
                </a>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Loans Section */}
      {activeLoans.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            Active Loans
          </h2>

          {activeLoans.map((loan) => {
            const progress = calculateLoanProgress(loan.paymentsMade, loan.term);
            const color = getLoanTypeColor(loan.loanTypeId);

            return (
              <Card key={loan.id} className={`dashboard-card ${color.border} ${color.bg}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <CreditCard className={`w-6 h-6 ${color.text}`} />
                      <div>
                        <CardTitle className="text-white">{loan.loanTypeName}</CardTitle>
                        <p className="text-gray-400 text-sm">Loan ID: {loan.id}</p>
                      </div>
                    </div>
                    {getStatusBadge(loan.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Loan Amount and Monthly Deduction */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Total Loan Amount</p>
                      <p className="text-white text-xl font-bold">
                        ₱{(loan.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <p className="text-gray-400 text-sm mb-1">Monthly Deduction</p>
                      <p className={`text-xl font-bold ${color.text}`}>
                        ₱{(loan.monthlyAmortization || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {/* Payment Progress */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-gray-400 text-sm">Payment Progress</p>
                      <p className="text-white font-mono text-sm">
                        {loan.paymentsMade || 0} of {loan.term || 0} payments
                      </p>
                    </div>
                    <div className="relative">
                      <div className="w-full bg-gray-700 rounded-full h-4">
                        <div
                          className={`h-4 rounded-full ${loan.loanTypeId === 'sss' ? 'bg-blue-500' : 'bg-green-500'}`}
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{progress}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Remaining Balance */}
                  <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-yellow-400 text-sm mb-1">Remaining Balance</p>
                        <p className="text-yellow-400 text-2xl font-bold">
                          ₱{loan.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <DollarSign className="w-10 h-10 text-yellow-400 opacity-30" />
                    </div>
                  </div>

                  {/* Additional Info */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-400">Start Date</p>
                      <p className="text-white flex items-center gap-1 mt-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(loan.startDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400">Payments Made</p>
                      <p className="text-white font-mono mt-1">{loan.paymentsMade} times</p>
                    </div>
                  </div>

                  {/* Next Payment Info */}
                  {(loan.paymentsMade || 0) < (loan.term || 0) && (
                    <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
                      <p className="text-blue-400 text-xs mb-1">Next Deduction</p>
                      <p className="text-white text-sm">
                        ₱{(loan.monthlyAmortization || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} will be deducted in the next payroll period
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* No Active Loans Message */}
      {activeLoans.length === 0 && (
        <Card className="dashboard-card">
          <CardContent className="py-12 text-center">
            <CreditCard className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-white text-lg font-semibold mb-2">No Active Loans</h3>
            <p className="text-gray-400 text-sm mb-4">
              You don't have any active SSS or PAG-IBIG loans at the moment.
            </p>
            <p className="text-gray-500 text-xs">
              To apply for loans, please visit SSS or PAG-IBIG offices or their online portals.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Completed Loans Section */}
      {completedLoans.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-gray-400" />
            Completed Loans
          </h2>

          <div className="space-y-3">
            {completedLoans.map((loan) => {
              const color = getLoanTypeColor(loan.loanTypeId);

              return (
                <Card key={loan.id} className="dashboard-card bg-gray-800/30">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <CheckCircle className="w-5 h-5 text-gray-400" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={color.badge}>{loan.loanTypeName}</Badge>
                            <span className="text-gray-400 text-xs">• {loan.id}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div>
                              <span className="text-gray-400">Amount: </span>
                              <span className="text-white font-semibold">
                                ₱{(loan.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400">Completed: </span>
                              <span className="text-green-400">
                                {loan.completedDate ? new Date(loan.completedDate).toLocaleDateString() : 'N/A'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">
                        ✓ Paid
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary Statistics */}
      {myLoans.length > 0 && (
        <Card className="dashboard-card">
          <CardHeader>
            <CardTitle className="text-white">Loan Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-800/50 rounded-lg">
                <p className="text-gray-400 text-sm mb-1">Total Active Loans</p>
                <p className="text-white text-2xl font-bold">{activeLoans.length}</p>
              </div>
              <div className="p-4 bg-gray-800/50 rounded-lg">
                <p className="text-gray-400 text-sm mb-1">Total Completed Loans</p>
                <p className="text-white text-2xl font-bold">{completedLoans.length}</p>
              </div>
              <div className="p-4 bg-gray-800/50 rounded-lg">
                <p className="text-gray-400 text-sm mb-1">Total Remaining Balance</p>
                <p className="text-yellow-400 text-2xl font-bold">
                  ₱{activeLoans.reduce((sum, l) => sum + l.remainingBalance, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default LoanPage;
