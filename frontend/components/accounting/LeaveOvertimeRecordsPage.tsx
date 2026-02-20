import { useState, useEffect } from 'react';
import { FileText, Clock, Filter, Search, Download, Calendar, User, Briefcase, MapPin } from 'lucide-react';
import { getAllLeaveRequests, getAllOvertimeRequests, LeaveRequest, OvertimeRequest } from '../../utils/requestStorage';
import { getAllUsers } from '../../utils/userStorage';

// ✅ COLOR CODING FUNCTION based on Leave Type
const getLeaveTypeColor = (leaveType: string) => {
  const type = leaveType.toLowerCase();
  
  if (type.includes('maternity')) {
    return {
      bg: 'bg-pink-500/10',
      text: 'text-pink-400',
      border: 'border-pink-500/30',
      label: '👩 Maternity Leave'
    };
  } else if (type.includes('paternity')) {
    return {
      bg: 'bg-purple-500/10',
      text: 'text-purple-400',
      border: 'border-purple-500/30',
      label: '👨 Paternity Leave'
    };
  } else if (type.includes('sick')) {
    return {
      bg: 'bg-orange-500/10',
      text: 'text-orange-400',
      border: 'border-orange-500/30',
      label: '🏥 Sick Leave'
    };
  } else if (type.includes('vacation')) {
    return {
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/30',
      label: '🏖️ Vacation Leave'
    };
  } else if (type.includes('emergency')) {
    return {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/30',
      label: '🚨 Emergency Leave'
    };
  } else {
    return {
      bg: 'bg-green-500/10',
      text: 'text-green-400',
      border: 'border-green-500/30',
      label: leaveType
    };
  }
};

function LeaveOvertimeRecordsPage() {
  const [activeTab, setActiveTab] = useState<'leave' | 'overtime'>('leave');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedPosition, setSelectedPosition] = useState('All');
  const [selectedEmployee, setSelectedEmployee] = useState('All');
  const [selectedLeaveType, setSelectedLeaveType] = useState('All');
  const [selectedOTType, setSelectedOTType] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Data states
  const [leaveRecords, setLeaveRecords] = useState<LeaveRequest[]>([]);
  const [overtimeRecords, setOvertimeRecords] = useState<OvertimeRequest[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  // Filter options
  const [departments, setDepartments] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);
  const [employees, setEmployees] = useState<string[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<string[]>([]);
  const [otTypes, setOTTypes] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    // Load approved leave and overtime requests
    const allLeave = getAllLeaveRequests().filter(r => r.status === 'approved');
    const allOT = getAllOvertimeRequests().filter(r => r.status === 'approved');
    const users = getAllUsers();

    setLeaveRecords(allLeave);
    setOvertimeRecords(allOT);
    setAllUsers(users);

    // Extract unique departments, positions, employees
    const uniqueDepartments = [...new Set(users.map(u => u.department).filter(Boolean))];
    const uniquePositions = [...new Set(users.map(u => u.position).filter(Boolean))];
    const uniqueEmployees = [...new Set([...allLeave.map(l => l.employeeName), ...allOT.map(o => o.employeeName)])];
    const uniqueLeaveTypes = [...new Set(allLeave.map(l => l.type))];
    const uniqueOTTypes = [...new Set(allOT.map(o => o.type))];

    setDepartments(uniqueDepartments as string[]);
    setPositions(uniquePositions as string[]);
    setEmployees(uniqueEmployees);
    setLeaveTypes(uniqueLeaveTypes);
    setOTTypes(uniqueOTTypes);
  };

  // Filter logic
  const filteredLeaveRecords = leaveRecords.filter(leave => {
    // Search filter
    if (searchQuery && !leave.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !leave.employeeId.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Department filter
    if (selectedDepartment !== 'All') {
      const user = allUsers.find(u => u.employeeId === leave.employeeId || u.fullName === leave.employeeName);
      if (!user || user.department !== selectedDepartment) return false;
    }

    // Position filter
    if (selectedPosition !== 'All') {
      const user = allUsers.find(u => u.employeeId === leave.employeeId || u.fullName === leave.employeeName);
      if (!user || user.position !== selectedPosition) return false;
    }

    // Employee filter
    if (selectedEmployee !== 'All' && leave.employeeName !== selectedEmployee) {
      return false;
    }

    // Leave type filter
    if (selectedLeaveType !== 'All' && leave.type !== selectedLeaveType) {
      return false;
    }

    // Date range filter
    if (dateFrom && leave.startDate < dateFrom) return false;
    if (dateTo && leave.endDate > dateTo) return false;

    return true;
  });

  const filteredOvertimeRecords = overtimeRecords.filter(ot => {
    // Search filter
    if (searchQuery && !ot.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !ot.employeeId.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Department filter
    if (selectedDepartment !== 'All') {
      const user = allUsers.find(u => u.employeeId === ot.employeeId || u.fullName === ot.employeeName);
      if (!user || user.department !== selectedDepartment) return false;
    }

    // Position filter
    if (selectedPosition !== 'All') {
      const user = allUsers.find(u => u.employeeId === ot.employeeId || u.fullName === ot.employeeName);
      if (!user || user.position !== selectedPosition) return false;
    }

    // Employee filter
    if (selectedEmployee !== 'All' && ot.employeeName !== selectedEmployee) {
      return false;
    }

    // OT type filter
    if (selectedOTType !== 'All' && ot.type !== selectedOTType) {
      return false;
    }

    // Date range filter
    if (dateFrom && ot.date < dateFrom) return false;
    if (dateTo && ot.date > dateTo) return false;

    return true;
  });

  // ✅ Simple page print - safe to use window.print() directly
  const handlePrintLeave = () => {
    window.print();
  };

  const handlePrintOT = () => {
    window.print();
  };

  // ✅ Get current date and time for print header
  const getCurrentDate = () => {
    return new Date().toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('All');
    setSelectedPosition('All');
    setSelectedEmployee('All');
    setSelectedLeaveType('All');
    setSelectedOTType('All');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-6">
      {/* ✅ PRINT-ONLY HEADER */}
      <div className="print-only">
        <div className="print-header">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-1">FAST SERVICES CORPORATION</h1>
            <p className="text-sm">Meycauayan Branch</p>
            <p className="text-sm mb-4">LAN-Based Automated Payroll & Workforce Scheduling System</p>
            <div className="border-t-2 border-b-2 border-gray-800 py-2 my-4">
              <h2 className="text-xl font-bold">
                {activeTab === 'leave' ? 'LEAVE RECORDS REPORT' : 'OVERTIME RECORDS REPORT'}
              </h2>
            </div>
          </div>

          {/* Report Details */}
          <div className="mb-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p><strong>Report Generated:</strong> {getCurrentDate()} at {getCurrentTime()}</p>
                <p><strong>Total Records:</strong> {activeTab === 'leave' ? filteredLeaveRecords.length : filteredOvertimeRecords.length}</p>
              </div>
              <div className="text-right">
                <p><strong>Report Type:</strong> {activeTab === 'leave' ? 'Approved Leave Requests' : 'Approved Overtime Requests'}</p>
                <p><strong>Status:</strong> HR Approved</p>
              </div>
            </div>
          </div>

          {/* Active Filters */}
          {(searchQuery || selectedDepartment !== 'All' || selectedPosition !== 'All' || 
            selectedEmployee !== 'All' || selectedLeaveType !== 'All' || selectedOTType !== 'All' ||
            dateFrom || dateTo) && (
            <div className="mb-4 p-3 bg-gray-100 border border-gray-300 rounded">
              <p className="font-bold mb-2">Applied Filters:</p>
              <div className="text-sm grid grid-cols-2 gap-2">
                {searchQuery && <p>• Search: {searchQuery}</p>}
                {selectedDepartment !== 'All' && <p>• Department: {selectedDepartment}</p>}
                {selectedPosition !== 'All' && <p>• Position: {selectedPosition}</p>}
                {selectedEmployee !== 'All' && <p>• Employee: {selectedEmployee}</p>}
                {selectedLeaveType !== 'All' && <p>• Leave Type: {selectedLeaveType}</p>}
                {selectedOTType !== 'All' && <p>• OT Type: {selectedOTType}</p>}
                {dateFrom && <p>• Date From: {dateFrom}</p>}
                {dateTo && <p>• Date To: {dateTo}</p>}
              </div>
            </div>
          )}

          {/* Summary Statistics */}
          <div className="mb-6 p-4 bg-gray-100 border border-gray-300 rounded">
            <h3 className="font-bold mb-3">Summary Statistics</h3>
            <div className="grid grid-cols-4 gap-4 text-sm">
              {activeTab === 'leave' ? (
                <>
                  <div>
                    <p className="text-gray-600">Total Leave Requests</p>
                    <p className="text-xl font-bold">{filteredLeaveRecords.length}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total Days</p>
                    <p className="text-xl font-bold">{filteredLeaveRecords.reduce((sum, l) => sum + l.days, 0)}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Unique Employees</p>
                    <p className="text-xl font-bold">{new Set(filteredLeaveRecords.map(l => l.employeeId)).size}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Leave Types</p>
                    <p className="text-xl font-bold">{new Set(filteredLeaveRecords.map(l => l.type)).size}</p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-gray-600">Total OT Requests</p>
                    <p className="text-xl font-bold">{filteredOvertimeRecords.length}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total Hours</p>
                    <p className="text-xl font-bold">{filteredOvertimeRecords.reduce((sum, ot) => sum + ot.hours, 0)}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total Estimated Pay</p>
                    <p className="text-xl font-bold">₱{filteredOvertimeRecords.reduce((sum, ot) => sum + ot.estimatedPay, 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Unique Employees</p>
                    <p className="text-xl font-bold">{new Set(filteredOvertimeRecords.map(ot => ot.employeeId)).size}</p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Print Table - Leave Records */}
          {activeTab === 'leave' && filteredLeaveRecords.length > 0 && (
            <table className="print-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Employee ID</th>
                  <th>Employee Name</th>
                  <th>Department</th>
                  <th>Position</th>
                  <th>Leave Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Approved By</th>
                  <th>Date Approved</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaveRecords.map((leave, index) => {
                  const user = allUsers.find(u => u.employeeId === leave.employeeId || u.fullName === leave.employeeName);
                  return (
                    <tr key={leave.id}>
                      <td>{index + 1}</td>
                      <td>{leave.employeeId}</td>
                      <td>{leave.employeeName}</td>
                      <td>{user?.department || 'N/A'}</td>
                      <td>{user?.position || 'N/A'}</td>
                      <td>{leave.type}</td>
                      <td>{leave.startDate}</td>
                      <td>{leave.endDate}</td>
                      <td>{leave.days}</td>
                      <td>{leave.reason}</td>
                      <td>{leave.reviewedBy || 'HR'}</td>
                      <td>{leave.reviewDate || leave.submittedDate}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={8} className="text-right"><strong>Total Leave Days:</strong></td>
                  <td><strong>{filteredLeaveRecords.reduce((sum, l) => sum + l.days, 0)}</strong></td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          )}

          {/* Print Table - Overtime Records */}
          {activeTab === 'overtime' && filteredOvertimeRecords.length > 0 && (
            <table className="print-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Employee ID</th>
                  <th>Employee Name</th>
                  <th>Department</th>
                  <th>Position</th>
                  <th>OT Type</th>
                  <th>Date</th>
                  <th>Hours</th>
                  <th>Rate (₱/hr)</th>
                  <th>Estimated Pay</th>
                  <th>Reason</th>
                  <th>Approved By</th>
                  <th>Date Submitted</th>
                </tr>
              </thead>
              <tbody>
                {filteredOvertimeRecords.map((ot, index) => {
                  const user = allUsers.find(u => u.employeeId === ot.employeeId || u.fullName === ot.employeeName);
                  return (
                    <tr key={ot.id}>
                      <td>{index + 1}</td>
                      <td>{ot.employeeId}</td>
                      <td>{ot.employeeName}</td>
                      <td>{user?.department || 'N/A'}</td>
                      <td>{user?.position || 'N/A'}</td>
                      <td>{ot.type}</td>
                      <td>{ot.date}</td>
                      <td>{ot.hours}</td>
                      <td>₱{ot.rate.toFixed(2)}</td>
                      <td>₱{ot.estimatedPay.toFixed(2)}</td>
                      <td>{ot.reason}</td>
                      <td>{ot.reviewedBy || 'HR'}</td>
                      <td>{ot.submittedDate}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={7} className="text-right"><strong>Totals:</strong></td>
                  <td><strong>{filteredOvertimeRecords.reduce((sum, ot) => sum + ot.hours, 0)} hrs</strong></td>
                  <td></td>
                  <td><strong>₱{filteredOvertimeRecords.reduce((sum, ot) => sum + ot.estimatedPay, 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</strong></td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          )}

          {/* Print Footer */}
          <div className="print-footer">
            <div className="border-t-2 border-gray-800 pt-4 mt-8">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="mb-2"><strong>Prepared by:</strong></p>
                  <div className="border-b border-gray-800 mb-1" style={{minHeight: '40px'}}></div>
                  <p className="text-xs text-center">Accounting Staff</p>
                  <p className="text-xs text-center">Date: {getCurrentDate()}</p>
                </div>
                <div>
                  <p className="mb-2"><strong>Verified by:</strong></p>
                  <div className="border-b border-gray-800 mb-1" style={{minHeight: '40px'}}></div>
                  <p className="text-xs text-center">HR Manager</p>
                  <p className="text-xs text-center">Date: _______________</p>
                </div>
                <div>
                  <p className="mb-2"><strong>Approved by:</strong></p>
                  <div className="border-b border-gray-800 mb-1" style={{minHeight: '40px'}}></div>
                  <p className="text-xs text-center">General Manager</p>
                  <p className="text-xs text-center">Date: _______________</p>
                </div>
              </div>
              <div className="text-center mt-6 text-xs text-gray-600">
                <p>This is a system-generated report from Fast Services Corporation - LAN-Based Automated Payroll & Workforce Scheduling System</p>
                <p>Printed on: {getCurrentDate()} at {getCurrentTime()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <div className="print-hide">
        <h2 className="text-white mb-2">Leave & Overtime Records</h2>
        <p className="text-gray-400">View all approved leave and overtime requests (HR approved)</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print-hide">
        <div className="dashboard-card bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/30">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Total Leave</h4>
            <FileText className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl text-green-400">{filteredLeaveRecords.length}</p>
          <p className="text-gray-400 text-sm mt-1">Approved requests</p>
        </div>

        <div className="dashboard-card bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/30">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Total Overtime</h4>
            <Clock className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-3xl text-yellow-400">{filteredOvertimeRecords.length}</p>
          <p className="text-gray-400 text-sm mt-1">Approved requests</p>
        </div>

        <div className="dashboard-card bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/30">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Total OT Hours</h4>
            <Clock className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl text-blue-400">
            {filteredOvertimeRecords.reduce((sum, ot) => sum + ot.hours, 0)}
          </p>
          <p className="text-gray-400 text-sm mt-1">Hours rendered</p>
        </div>

        <div className="dashboard-card bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/30">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm">Total OT Pay</h4>
            <Calendar className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl text-purple-400">
            ₱{filteredOvertimeRecords.reduce((sum, ot) => sum + ot.estimatedPay, 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-gray-400 text-sm mt-1">Estimated payment</p>
        </div>
      </div>

      {/* Filters Section */}
      <div className="dashboard-card print-hide">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-blue-400" />
          <h3 className="text-white">Filters</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-4">
            <label className="block text-gray-400 text-sm mb-2">Search Employee</label>
            <div className="relative">
              <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or employee ID..."
                autoComplete="off"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Department */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">
              <MapPin className="w-4 h-4 inline mr-1" />
              Department
            </label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Departments</option>
              {departments.map((dept, index) => (
                <option key={`dept-${dept}-${index}`} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          {/* Position */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">
              <Briefcase className="w-4 h-4 inline mr-1" />
              Position
            </label>
            <select
              value={selectedPosition}
              onChange={(e) => setSelectedPosition(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Positions</option>
              {positions.map((pos, index) => (
                <option key={`pos-${pos}-${index}`} value={pos}>{pos}</option>
              ))}
            </select>
          </div>

          {/* Employee */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">
              <User className="w-4 h-4 inline mr-1" />
              Employee
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Employees</option>
              {employees.map((emp, index) => (
                <option key={`emp-${emp}-${index}`} value={emp}>{emp}</option>
              ))}
            </select>
          </div>

          {/* Leave/OT Type */}
          {activeTab === 'leave' ? (
            <div>
              <label className="block text-gray-400 text-sm mb-2">
                <FileText className="w-4 h-4 inline mr-1" />
                Leave Type
              </label>
              <select
                value={selectedLeaveType}
                onChange={(e) => setSelectedLeaveType(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Types</option>
                {leaveTypes.map((type, index) => (
                  <option key={`leave-type-${type}-${index}`} value={type}>{type}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-gray-400 text-sm mb-2">
                <Clock className="w-4 h-4 inline mr-1" />
                OT Type
              </label>
              <select
                value={selectedOTType}
                onChange={(e) => setSelectedOTType(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Types</option>
                {otTypes.map((type, index) => (
                  <option key={`ot-type-${type}-${index}`} value={type}>{type}</option>
                ))}
              </select>
            </div>
          )}

          {/* Date From */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              autoComplete="off"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              autoComplete="off"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Reset Button */}
          <div className="flex items-end">
            <button
              onClick={handleResetFilters}
              className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Reset Filters
            </button>
          </div>

          {/* Print Button */}
          <div className="flex items-end">
            <button
              onClick={activeTab === 'leave' ? handlePrintLeave : handlePrintOT}
              className="w-full px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Print Report
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="dashboard-card print-hide">
        <div className="flex gap-2 mb-6 border-b border-gray-700">
          <button
            onClick={() => setActiveTab('leave')}
            className={`px-4 py-3 transition-colors relative ${
              activeTab === 'leave' ? 'text-green-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Leave Records
            <span className="ml-2 px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-xs">
              {filteredLeaveRecords.length}
            </span>
            {activeTab === 'leave' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-400"></div>
            )}
          </button>

          <button
            onClick={() => setActiveTab('overtime')}
            className={`px-4 py-3 transition-colors relative ${
              activeTab === 'overtime' ? 'text-yellow-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4 inline mr-2" />
            Overtime Records
            <span className="ml-2 px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded-full text-xs">
              {filteredOvertimeRecords.length}
            </span>
            {activeTab === 'overtime' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-400"></div>
            )}
          </button>
        </div>

        {/* Leave Records Tab */}
        {activeTab === 'leave' && (
          <div className="space-y-4">
            {filteredLeaveRecords.length > 0 ? (
              filteredLeaveRecords.map((leave) => {
                const colors = getLeaveTypeColor(leave.type);
                const user = allUsers.find(u => u.employeeId === leave.employeeId || u.fullName === leave.employeeName);
                
                return (
                  <div
                    key={leave.id}
                    className={`p-4 bg-gray-800/50 rounded-lg border ${colors.border}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1">
                        <FileText className={`w-5 h-5 ${colors.text} mt-1`} />
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="text-white">{leave.employeeName}</h4>
                            <span className={`px-3 py-1 ${colors.bg} ${colors.text} border ${colors.border} rounded-full text-xs`}>
                              {colors.label}
                            </span>
                          </div>
                          <p className="text-gray-400 text-sm mb-2">{leave.employeeId}</p>
                          {user && (
                            <div className="flex gap-4 text-sm text-gray-400">
                              <span>📍 {user.department || 'N/A'}</span>
                              <span>💼 {user.position || 'N/A'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-4 p-3 bg-gray-900/50 rounded mb-3">
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Start Date</p>
                        <p className="text-white text-sm">{leave.startDate}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">End Date</p>
                        <p className="text-white text-sm">{leave.endDate}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Duration</p>
                        <p className={`text-sm ${colors.text} font-medium`}>{leave.days} day(s)</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Reason</p>
                        <p className="text-white text-sm">{leave.reason}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-green-500/10 rounded border border-green-500/30">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        <span className="text-green-400 text-sm">
                          ✓ Approved by {leave.reviewedBy || 'HR'} {leave.reviewedBy !== 'HR' && leave.reviewedBy ? ': HR' : ''}
                        </span>
                      </div>
                      <span className="text-gray-400 text-sm">{leave.reviewDate || leave.submittedDate}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No leave records found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            )}
          </div>
        )}

        {/* Overtime Records Tab */}
        {activeTab === 'overtime' && (
          <div className="space-y-4">
            {filteredOvertimeRecords.length > 0 ? (
              filteredOvertimeRecords.map((ot) => {
                const user = allUsers.find(u => u.employeeId === ot.employeeId || u.fullName === ot.employeeName);
                
                return (
                  <div
                    key={ot.id}
                    className="p-4 bg-gray-800/50 rounded-lg border border-yellow-500/30"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1">
                        <Clock className="w-5 h-5 text-yellow-400 mt-1" />
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="text-white">{ot.employeeName}</h4>
                            <span className="px-3 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 rounded-full text-xs">
                              {ot.type}
                            </span>
                          </div>
                          <p className="text-gray-400 text-sm mb-2">{ot.employeeId}</p>
                          {user && (
                            <div className="flex gap-4 text-sm text-gray-400">
                              <span>📍 {user.department || 'N/A'}</span>
                              <span>💼 {user.position || 'N/A'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-4 p-3 bg-gray-900/50 rounded mb-3">
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Date</p>
                        <p className="text-white text-sm">{ot.date}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Hours</p>
                        <p className="text-yellow-400 text-sm font-medium">{ot.hours} hrs</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Rate</p>
                        <p className="text-white text-sm">₱{ot.rate.toFixed(2)}/hr</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Estimated Pay</p>
                        <p className="text-green-400 text-sm font-medium">₱{ot.estimatedPay.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs mb-1">Reason</p>
                        <p className="text-white text-sm">{ot.reason}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-green-500/10 rounded border border-green-500/30">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        <span className="text-green-400 text-sm">
                          ✓ Approved by {ot.reviewedBy || 'HR'} {ot.reviewedBy !== 'HR' && ot.reviewedBy ? ': HR' : ''}
                        </span>
                      </div>
                      <span className="text-gray-400 text-sm">{ot.submittedDate}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No overtime records found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default LeaveOvertimeRecordsPage;