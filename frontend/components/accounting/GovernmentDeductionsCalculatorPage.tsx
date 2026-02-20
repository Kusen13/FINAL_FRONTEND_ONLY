import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Button } from '../ui/button';
import { 
  Calculator, 
  Shield, 
  Heart, 
  Home, 
  Receipt,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Info,
  Check,
  AlertCircle
} from 'lucide-react';
import { calculateAllGovernmentDeductions } from '../../utils/governmentDeductionsCalculator';

export default function GovernmentDeductionsCalculatorPage() {
  const [monthlySalary, setMonthlySalary] = useState<string>('');
  const [result, setResult] = useState<any>(null);

  const handleCalculate = () => {
    const salary = parseFloat(monthlySalary);
    if (isNaN(salary) || salary <= 0) {
      alert('Please enter a valid monthly salary.');
      return;
    }

    const calculations = calculateAllGovernmentDeductions(salary);
    setResult(calculations);
  };

  const handleClear = () => {
    setMonthlySalary('');
    setResult(null);
  };

  const formatCurrency = (amount: number): string => {
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl mb-2">🧮 Government Deductions Calculator</h1>
        <p className="text-gray-400">
          Calculate SSS, PhilHealth, Pag-IBIG, and Withholding Tax based on 2025 official rates
        </p>
      </div>

      {/* Info Banner */}
      <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/30">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm space-y-1">
              <p className="text-white">
                <strong>Using 2025 Official Government Rates (SSS Law RA 11199 - Final Implementation):</strong>
              </p>
              <ul className="text-gray-300 space-y-1 ml-4">
                <li>• SSS: 5% (EE) / 10% (ER) - Max MSC: ₱35,000 (15% total by 2025)</li>
                <li>• PhilHealth: 2.5% (EE) / 2.5% (ER) - 5% premium rate, capped at ₱100,000</li>
                <li>• Pag-IBIG: 2% (EE) / 2% (ER) - Capped at ₱200 each (Circular No. 460)</li>
                <li>• Withholding Tax: TRAIN Law graduated tax brackets</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Salary Input
          </CardTitle>
          <CardDescription>Enter the monthly basic salary to calculate deductions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="salary">Monthly Basic Salary</Label>
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₱</span>
                  <Input
                    id="salary"
                    type="number"
                    placeholder="0.00"
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(e.target.value)}
                    autoComplete="off"
                    className="pl-8 text-lg"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleCalculate();
                      }
                    }}
                  />
                </div>
                <Button onClick={handleCalculate} className="px-8">
                  <Calculator className="w-4 h-4 mr-2" />
                  Calculate
                </Button>
                {result && (
                  <Button onClick={handleClear} variant="outline">
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {/* Quick Salary Buttons */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-gray-400 mr-2">Quick select:</span>
              {[15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000].map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMonthlySalary(amount.toString());
                    setTimeout(() => {
                      const calculations = calculateAllGovernmentDeductions(amount);
                      setResult(calculations);
                    }, 100);
                  }}
                >
                  ₱{amount.toLocaleString()}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Section */}
      {result && (
        <div className="space-y-4">
          {/* Summary Cards Row */}
          <div className="grid grid-cols-3 gap-4">
            {/* Gross Salary */}
            <Card className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 border-blue-500/30">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Gross Salary</p>
                    <p className="text-2xl text-white">{formatCurrency(parseFloat(monthlySalary))}</p>
                  </div>
                  <DollarSign className="w-8 h-8 text-blue-400 opacity-50" />
                </div>
              </CardContent>
            </Card>

            {/* Total Deductions */}
            <Card className="bg-gradient-to-br from-red-500/20 to-red-600/20 border-red-500/30">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Total Deductions</p>
                    <p className="text-2xl text-white">{formatCurrency(result.totalEmployeeDeductions)}</p>
                  </div>
                  <TrendingDown className="w-8 h-8 text-red-400 opacity-50" />
                </div>
              </CardContent>
            </Card>

            {/* Net Pay */}
            <Card className="bg-gradient-to-br from-green-500/20 to-green-600/20 border-green-500/30">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Net Pay</p>
                    <p className="text-2xl text-white">{formatCurrency(result.netPay)}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-green-400 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Breakdown */}
          <div className="grid grid-cols-2 gap-4">
            {/* SSS */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="w-5 h-5 text-blue-400" />
                  SSS (Social Security System)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-gray-800/50 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Monthly Salary Credit (MSC):</span>
                    <span className="text-white">{formatCurrency(result.sss.msc)}</span>
                  </div>
                  {result.sss.msc < parseFloat(monthlySalary) && (
                    <div className="flex items-start gap-2 text-xs text-yellow-400 bg-yellow-500/10 p-2 rounded">
                      <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      <span>MSC capped at ₱35,000 (maximum contribution limit)</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center p-2 bg-blue-500/10 rounded">
                    <span className="text-sm text-gray-300">Employee Share (5%)</span>
                    <span className="text-white">{formatCurrency(result.sss.employeeShare)}</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-gray-800/30 rounded">
                    <span className="text-sm text-gray-300">Employer Share (10%)</span>
                    <span className="text-gray-400">{formatCurrency(result.sss.employerShare)}</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-blue-500/20 rounded border border-blue-500/30">
                    <span className="text-sm text-white">Total SSS</span>
                    <span className="text-white">{formatCurrency(result.sss.total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PhilHealth */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Heart className="w-5 h-5 text-red-400" />
                  PhilHealth
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-gray-800/50 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Premium Rate:</span>
                    <span className="text-white">5% of basic salary</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Sharing:</span>
                    <span className="text-white">50% Employee / 50% Employer</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center p-2 bg-red-500/10 rounded">
                    <span className="text-sm text-gray-300">Employee Share (2.5%)</span>
                    <span className="text-white">{formatCurrency(result.philhealth.employeeShare)}</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-gray-800/30 rounded">
                    <span className="text-sm text-gray-300">Employer Share (2.5%)</span>
                    <span className="text-gray-400">{formatCurrency(result.philhealth.employerShare)}</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-red-500/20 rounded border border-red-500/30">
                    <span className="text-sm text-white">Total PhilHealth</span>
                    <span className="text-white">{formatCurrency(result.philhealth.total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pag-IBIG */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Home className="w-5 h-5 text-green-400" />
                  Pag-IBIG Fund
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-gray-800/50 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Contribution Rate:</span>
                    <span className="text-white">2% each (EE & ER)</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Monthly Cap:</span>
                    <span className="text-white">₱200 per person (Circular No. 460)</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center p-2 bg-green-500/10 rounded">
                    <span className="text-sm text-gray-300">Employee Contribution</span>
                    <span className="text-white">{formatCurrency(result.pagibig.employeeContribution)}</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-gray-800/30 rounded">
                    <span className="text-sm text-gray-300">Employer Contribution</span>
                    <span className="text-gray-400">{formatCurrency(result.pagibig.employerContribution)}</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-green-500/20 rounded border border-green-500/30">
                    <span className="text-sm text-white">Total Pag-IBIG</span>
                    <span className="text-white">{formatCurrency(result.pagibig.total)}</span>
                  </div>
                </div>

                {result.pagibig.employeeContribution === 200 && (
                  <div className="flex items-start gap-2 text-xs text-green-400 bg-green-500/10 p-2 rounded">
                    <Check className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>Maximum contribution reached (₱200 cap - Circular No. 460)</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Withholding Tax */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Receipt className="w-5 h-5 text-purple-400" />
                  Withholding Tax (TRAIN Law 2025)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Step-by-step breakdown */}
                <div className="bg-gray-800/50 rounded-lg p-4 space-y-2">
                  <h4 className="text-sm text-gray-400 mb-3">Step 1: Calculate Taxable Income</h4>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-300">Gross Salary:</span>
                    <span className="text-white">{formatCurrency(parseFloat(monthlySalary))}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Less: SSS</span>
                    <span className="text-red-400">-{formatCurrency(result.sss.employeeShare)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Less: PhilHealth</span>
                    <span className="text-red-400">-{formatCurrency(result.philhealth.employeeShare)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Less: Pag-IBIG</span>
                    <span className="text-red-400">-{formatCurrency(result.pagibig.employeeContribution)}</span>
                  </div>
                  <div className="border-t border-gray-700 pt-2 mt-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white font-semibold">Taxable Income:</span>
                      <span className="text-white font-bold">
                        {formatCurrency(
                          parseFloat(monthlySalary) - 
                          result.sss.employeeShare - 
                          result.philhealth.employeeShare - 
                          result.pagibig.employeeContribution
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tax Bracket Applied */}
                <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/30">
                  <h4 className="text-sm text-purple-400 mb-2">Step 2: Apply Tax Bracket</h4>
                  {(() => {
                    const taxableIncome = parseFloat(monthlySalary) - 
                      result.sss.employeeShare - 
                      result.philhealth.employeeShare - 
                      result.pagibig.employeeContribution;
                    
                    let bracketInfo = { range: '', rate: '', formula: '', bracket: 0 };
                    
                    if (taxableIncome <= 20833) {
                      bracketInfo = {
                        range: '₱0 - ₱20,833',
                        rate: '0%',
                        formula: 'No tax',
                        bracket: 1
                      };
                    } else if (taxableIncome <= 33332) {
                      bracketInfo = {
                        range: '₱20,834 - ₱33,332',
                        rate: '15%',
                        formula: `(₱${taxableIncome.toLocaleString()} - ₱20,833) × 15%`,
                        bracket: 2
                      };
                    } else if (taxableIncome <= 66666) {
                      bracketInfo = {
                        range: '₱33,333 - ₱66,666',
                        rate: '20%',
                        formula: `₱1,874.85 + (₱${taxableIncome.toLocaleString()} - ₱33,333) × 20%`,
                        bracket: 3
                      };
                    } else if (taxableIncome <= 166666) {
                      bracketInfo = {
                        range: '₱66,667 - ₱166,666',
                        rate: '25%',
                        formula: `₱8,541.51 + (₱${taxableIncome.toLocaleString()} - ₱66,667) × 25%`,
                        bracket: 4
                      };
                    } else if (taxableIncome <= 666666) {
                      bracketInfo = {
                        range: '₱166,667 - ₱666,666',
                        rate: '30%',
                        formula: `₱33,541.51 + (₱${taxableIncome.toLocaleString()} - ₱166,667) × 30%`,
                        bracket: 5
                      };
                    } else {
                      bracketInfo = {
                        range: '₱666,667+',
                        rate: '35%',
                        formula: `₱183,541.51 + (₱${taxableIncome.toLocaleString()} - ₱666,667) × 35%`,
                        bracket: 6
                      };
                    }
                    
                    return (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Tax Bracket:</span>
                          <span className="text-purple-300">{bracketInfo.range}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Tax Rate:</span>
                          <span className="text-purple-300">{bracketInfo.rate}</span>
                        </div>
                        <div className="mt-2 p-2 bg-gray-900/50 rounded text-xs text-gray-300">
                          <span className="text-gray-500">Formula:</span> {bracketInfo.formula}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Final Tax Amount */}
                <div className="flex justify-between items-center p-3 bg-purple-500/20 rounded-lg border border-purple-500/30">
                  <span className="text-white font-semibold">Monthly Withholding Tax</span>
                  <span className="text-purple-400 font-bold text-lg">{formatCurrency(result.tax)}</span>
                </div>

                {result.tax === 0 && (
                  <div className="flex items-start gap-2 text-xs text-green-400 bg-green-500/10 p-2 rounded">
                    <Check className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>No withholding tax (taxable income below ₱20,834)</span>
                  </div>
                )}

                {/* 2025 TRAIN Law Tax Brackets Reference */}
                <div className="mt-4 p-3 bg-purple-500/5 rounded-lg border border-purple-500/20">
                  <p className="text-xs text-purple-400/70 leading-relaxed mb-2">
                    ℹ️ 2025 TRAIN Law Monthly Tax Brackets (RA 10963):
                  </p>
                  <div className="text-[10px] text-gray-400 space-y-1 ml-3">
                    <p>• ₱0 - ₱20,833: <span className="text-white">0%</span> (Tax-free)</p>
                    <p>• ₱20,834 - ₱33,332: <span className="text-white">15%</span> of excess over ₱20,833</p>
                    <p>• ₱33,333 - ₱66,666: <span className="text-white">₱1,874.85 + 20%</span> of excess over ₱33,333</p>
                    <p>• ₱66,667 - ₱166,666: <span className="text-white">₱8,541.51 + 25%</span> of excess over ₱66,667</p>
                    <p>• ₱166,667 - ₱666,666: <span className="text-white">₱33,541.51 + 30%</span> of excess over ₱166,667</p>
                    <p>• ₱666,667+: <span className="text-white">₱183,541.51 + 35%</span> of excess over ₱666,667</p>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-2 ml-3">
                    Annual tax-free: ₱250,000 (₱20,833/month)
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Total Summary */}
          <Card className="border-2 border-primary/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="w-5 h-5" />
                Deduction Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                {/* Employee Deductions */}
                <div className="space-y-3">
                  <h4 className="text-sm text-gray-400 mb-3">EMPLOYEE DEDUCTIONS</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">SSS Contribution</span>
                      <span className="text-white">{formatCurrency(result.sss.employeeShare)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">PhilHealth Contribution</span>
                      <span className="text-white">{formatCurrency(result.philhealth.employeeShare)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Pag-IBIG Contribution</span>
                      <span className="text-white">{formatCurrency(result.pagibig.employeeContribution)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Withholding Tax</span>
                      <span className="text-white">{formatCurrency(result.tax)}</span>
                    </div>
                    <div className="border-t border-gray-700 pt-2 mt-2">
                      <div className="flex justify-between">
                        <span className="text-white">Total Deductions</span>
                        <span className="text-red-400 text-lg">{formatCurrency(result.totalEmployeeDeductions)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Employer Contributions */}
                <div className="space-y-3">
                  <h4 className="text-sm text-gray-400 mb-3">EMPLOYER CONTRIBUTIONS</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">SSS Contribution</span>
                      <span className="text-gray-400">{formatCurrency(result.sss.employerShare)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">PhilHealth Contribution</span>
                      <span className="text-gray-400">{formatCurrency(result.philhealth.employerShare)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Pag-IBIG Contribution</span>
                      <span className="text-gray-400">{formatCurrency(result.pagibig.employerContribution)}</span>
                    </div>
                    <div className="border-t border-gray-700 pt-2 mt-2">
                      <div className="flex justify-between">
                        <span className="text-white">Total Contributions</span>
                        <span className="text-blue-400 text-lg">{formatCurrency(result.totalEmployerContributions)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Final Net Pay */}
              <div className="mt-6 p-4 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-lg">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">NET PAY (Take Home)</p>
                    <p className="text-gray-400 text-xs">
                      Gross: {formatCurrency(parseFloat(monthlySalary))} - Deductions: {formatCurrency(result.totalEmployeeDeductions)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl text-green-400">{formatCurrency(result.netPay)}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}