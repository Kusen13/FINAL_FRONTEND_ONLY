import { useState, useEffect, useRef } from "react";
import {
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  User,
  Calendar,
  Printer,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import {
  getAttendanceByDate,
  getAttendanceByDateRange,
  AttendanceRecord,
} from "../../utils/attendanceStorage";
import { getAllUsers } from "../../utils/userStorage";
import { printElement } from "../../utils/printManager";

// Enhanced AttendanceRecord with employee details
interface EnhancedAttendanceRecord extends AttendanceRecord {
  role?: string;
  department?: string;
  position?: string;
}

function TeamAttendancePage() {
  // ✅ CHANGED: Month and Year selection instead of per-day
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState((currentDate.getMonth() + 1).toString().padStart(2, '0'));
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear().toString());
  
  const [statusFilter, setStatusFilter] = useState<
    "all" | "present" | "late" | "absent" | "issues"
  >("all");
  
  // ✅ NEW FILTERS
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [positionFilter, setPositionFilter] = useState<string>("all");
  const [employeeFilter, setEmployeeFilter] = useState<string>("all");
  
  const [attendanceRecords, setAttendanceRecords] = useState<
    EnhancedAttendanceRecord[]
  >([]);
  const printRef = useRef<HTMLDivElement>(null);

  // Load attendance data
  useEffect(() => {
    loadAttendance();
  }, [selectedMonth, selectedYear]);

  const loadAttendance = () => {
    // ✅ GET ALL USERS (NOT JUST DEPARTMENT)
    const allUsers = getAllUsers();
    const activeUsers = allUsers.filter((u) => u.status === "active");
    const userMap = new Map(activeUsers.map((u) => [u.id, u]));

    // ✅ GET DATE RANGE FOR SELECTED MONTH
    const year = parseInt(selectedYear);
    const month = parseInt(selectedMonth);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    
    const startDate = firstDay.toISOString().split("T")[0];
    const endDate = lastDay.toISOString().split("T")[0];

    // ✅ GET ONLY EXISTING ATTENDANCE RECORDS FOR THE MONTH
    const records = getAttendanceByDateRange(startDate, endDate);

    // ✅ ENHANCE RECORDS WITH EMPLOYEE DETAILS
    const enhancedRecords: EnhancedAttendanceRecord[] = records.map((r) => {
      const user = userMap.get(r.employeeId);
      return {
        ...r,
        role: user?.role || "Unknown",
        department: user?.department || "Unknown",
        position: user?.position || "Unknown",
      };
    });

    setAttendanceRecords(enhancedRecords);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "present":
        return "bg-green-500/10 text-green-400 border-green-500/30";
      case "late":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";
      case "absent":
        return "bg-red-500/10 text-red-400 border-red-500/30";
      case "incomplete":
        return "bg-orange-500/10 text-orange-400 border-orange-500/30";
      default:
        return "bg-gray-500/10 text-gray-400 border-gray-500/30";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present":
        return (
          <CheckCircle className="w-5 h-5 text-green-400" />
        );
      case "late":
        return <Clock className="w-5 h-5 text-yellow-400" />;
      case "absent":
        return <XCircle className="w-5 h-5 text-red-400" />;
      case "incomplete":
        return (
          <AlertCircle className="w-5 h-5 text-orange-400" />
        );
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  // ✅ GET UNIQUE VALUES FROM ALL USERS (WITH CASCADING FILTERS)
  const getUniqueDepartments = () => {
    // ✅ GET DEPARTMENTS FROM ALL USERS
    const allUsers = getAllUsers().filter((u) => u.status === "active");
    let filtered = allUsers;
    
    // Filter by position if selected
    if (positionFilter !== "all") {
      filtered = filtered.filter((u) => u.position === positionFilter);
    }
    
    const depts = new Set(filtered.map((u) => u.department || "Unknown"));
    return Array.from(depts).sort();
  };

  const getUniquePositions = () => {
    // ✅ GET POSITIONS FROM ALL USERS, FILTERED BY SELECTED DEPARTMENT
    const allUsers = getAllUsers().filter((u) => u.status === "active");
    let filtered = allUsers;
    
    // Filter by department if selected
    if (departmentFilter !== "all") {
      filtered = filtered.filter((u) => u.department === departmentFilter);
    }
    
    const positions = new Set(filtered.map((u) => u.position || "Unknown"));
    return Array.from(positions).sort();
  };

  const getUniqueEmployees = () => {
    // ✅ GET EMPLOYEES FROM ALL USERS, FILTERED BY SELECTED DEPARTMENT AND POSITION
    const allUsers = getAllUsers().filter((u) => u.status === "active");
    let filtered = allUsers;
    
    if (departmentFilter !== "all") {
      filtered = filtered.filter((u) => u.department === departmentFilter);
    }
    if (positionFilter !== "all") {
      filtered = filtered.filter((u) => u.position === positionFilter);
    }
    
    const employees = filtered.map((u) => ({
      id: u.id,
      name: u.fullName,
      department: u.department,
      role: u.role,
      position: u.position,
    }));
    
    return employees.sort((a, b) => a.name.localeCompare(b.name));
  };

  // ✅ APPLY ALL FILTERS
  const filteredRecords = attendanceRecords.filter((record) => {
    // Status filter
    if (statusFilter !== "all") {
      if (statusFilter === "present" && record.status !== "present") return false;
      if (statusFilter === "late" && record.status !== "late") return false;
      if (statusFilter === "absent" && record.status !== "absent") return false;
      if (statusFilter === "issues" && (!record.issues || record.issues.length === 0)) return false;
    }

    // Department filter
    if (departmentFilter !== "all" && record.department !== departmentFilter) return false;

    // Position filter
    if (positionFilter !== "all" && record.position !== positionFilter) return false;

    // Employee filter
    if (employeeFilter !== "all" && record.employeeId !== employeeFilter) return false;

    return true;
  });

  // Calculate statistics from FILTERED records
  const totalEmployees = filteredRecords.length;
  const presentCount = filteredRecords.filter(
    (r) => r.status === "present",
  ).length;
  const lateCount = filteredRecords.filter(
    (r) => r.status === "late",
  ).length;
  const absentCount = filteredRecords.filter(
    (r) => r.status === "absent",
  ).length;
  const issuesCount = filteredRecords.filter(
    (r) => r.issues && r.issues.length > 0,
  ).length;

  // ✅ RESET ALL FILTERS
  const handleResetFilters = () => {
    setStatusFilter("all");
    setDepartmentFilter("all");
    setPositionFilter("all");
    setEmployeeFilter("all");
    toast.success("Filters Reset", {
      description: "All filters have been cleared",
    });
  };

  // ✅ HELPER FUNCTION FOR MONTH NAME
  const getMonthName = (month: number) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[month - 1];
  };

  // ✅ PRINT FUNCTIONALITY (Using centralized print manager)
  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) {
      toast.error("No content available to print");
      return;
    }

    // Show immediate feedback
    toast.info('Preparing print...', {
      description: 'Opening print dialog',
      duration: 2000
    });

    const css = `
      <style>
        @media print {
          body { font-family: Arial, sans-serif; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .header { text-align: center; margin-bottom: 20px; }
          .status-present { color: green; font-weight: bold; }
          .status-late { color: orange; font-weight: bold; }
          .status-absent { color: red; font-weight: bold; }
          .status-incomplete { color: gray; font-weight: bold; }
          .additional-shift-badge {
            background-color: #f0e7ff;
            color: #7c3aed;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: bold;
            display: inline-block;
            margin-bottom: 4px;
          }
        }
      </style>
    `;

    printElement(
      printContent,
      `Employee Attendance - ${getMonthName(parseInt(selectedMonth))} ${selectedYear}`,
      css,
      {
        onSuccess: () => {
          toast.success("Print Completed", {
            description: "Document printed successfully",
          });
        },
        onError: (error) => {
          toast.error("Print Failed", {
            description: error,
          });
        },
        onCancel: () => {
          toast.info("Print Cancelled", {
            description: "Print operation was cancelled",
          });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-white mb-2">Employee Attendance</h2>
        <p className="text-gray-400">
          Monitor employee attendance and identify issues
        </p>
      </div>

      {/* ✅ PRINTABLE SECTION (Hidden on screen, visible on print) */}
      <div ref={printRef} style={{ display: "none" }}>
        <div className="header">
          <h1>FAST SERVICES CORPORATION</h1>
          <h2>Employee Attendance Report</h2>
          <p>Period: {getMonthName(parseInt(selectedMonth))} {selectedYear}</p>
          <p>Generated: {new Date().toLocaleString()}</p>
        </div>

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Position</th>
              <th>Time In</th>
              <th>Time Out</th>
              <th>Hours</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((record) => (
              <tr key={record.employeeId + record.date}>
                <td>{record.date}</td>
                <td>{record.employeeId}</td>
                <td>
                  {record.isAdditionalShift && (
                    <div className="additional-shift-badge">Additional Shift</div>
                  )}
                  {record.employeeName}
                </td>
                <td>{record.department}</td>
                <td>{record.position}</td>
                <td>{record.timeIn || "-"}</td>
                <td>{record.timeOut || "-"}</td>
                <td>
                  {record.hoursWorked
                    ? `${record.hoursWorked.toFixed(2)} hrs`
                    : "-"}
                </td>
                <td className={`status-${record.status || "incomplete"}`}>
                  {record.status
                    ? record.status.charAt(0).toUpperCase() +
                      record.status.slice(1)
                    : "Incomplete"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Print Button */}
      <div className="flex justify-end">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/30"
        >
          <Printer className="w-4 h-4" />
          Print Attendance List
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <button
          onClick={() => setStatusFilter("all")}
          className={`dashboard-card text-left hover:scale-105 transition-all duration-200 ${
            statusFilter === "all"
              ? "ring-2 ring-primary shadow-lg shadow-primary/20"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-foreground text-sm">Total Team</h4>
            <User className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-3xl text-foreground">
            {totalEmployees}
          </p>
          <p className="text-muted-foreground text-xs mt-1">Members</p>
        </button>

        <button
          onClick={() => setStatusFilter("present")}
          className={`dashboard-card text-left hover:scale-105 transition-all duration-200 ${
            statusFilter === "present"
              ? "ring-2 ring-primary shadow-lg shadow-primary/20"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-foreground text-sm">Present</h4>
            <CheckCircle className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-3xl text-foreground">
            {presentCount}
          </p>
          <p className="text-muted-foreground text-xs mt-1">On time</p>
        </button>

        <button
          onClick={() => setStatusFilter("late")}
          className={`dashboard-card text-left hover:scale-105 transition-all duration-200 ${
            statusFilter === "late"
              ? "ring-2 ring-primary shadow-lg shadow-primary/20"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-foreground text-sm">Late</h4>
            <Clock className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-3xl text-foreground">
            {lateCount}
          </p>
          <p className="text-muted-foreground text-xs mt-1">Delayed</p>
        </button>

        <button
          onClick={() => setStatusFilter("absent")}
          className={`dashboard-card text-left hover:scale-105 transition-all duration-200 ${
            statusFilter === "absent"
              ? "ring-2 ring-primary shadow-lg shadow-primary/20"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-foreground text-sm">Absent</h4>
            <XCircle className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-3xl text-foreground">{absentCount}</p>
          <p className="text-muted-foreground text-xs mt-1">Missing</p>
        </button>

        <button
          onClick={() => setStatusFilter("issues")}
          className={`dashboard-card text-left hover:scale-105 transition-all duration-200 ${
            statusFilter === "issues"
              ? "ring-2 ring-primary shadow-lg shadow-primary/20"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-foreground text-sm">Issues</h4>
            <AlertCircle className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-3xl text-foreground">
            {issuesCount}
          </p>
          <p className="text-muted-foreground text-xs mt-1">
            Need attention
          </p>
        </button>
      </div>

      {/* ✅ ENHANCED FILTERS */}
      <div className="dashboard-card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <h3 className="text-white">Filters</h3>
          </div>
          <button
            onClick={handleResetFilters}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg transition-colors"
          >
            Reset All Filters
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* ✅ MONTH SELECTION */}
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Select Month
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="01">January</option>
              <option value="02">February</option>
              <option value="03">March</option>
              <option value="04">April</option>
              <option value="05">May</option>
              <option value="06">June</option>
              <option value="07">July</option>
              <option value="08">August</option>
              <option value="09">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
          </div>

          {/* ✅ YEAR SELECTION */}
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Select Year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:border-primary focus:outline-none"
            >
              {Array.from({ length: 10 }, (_, i) => {
                const year = new Date().getFullYear() - 5 + i;
                return (
                  <option key={year} value={year.toString()}>
                    {year}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as
                    | "all"
                    | "present"
                    | "late"
                    | "absent"
                    | "issues",
                )
              }
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="present">Present Only</option>
              <option value="late">Late Only</option>
              <option value="absent">Absent Only</option>
              <option value="issues">With Issues Only</option>
            </select>
          </div>

          {/* ✅ Department Filter */}
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Department Filter
            </label>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="all">All Departments</option>
              {getUniqueDepartments().map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* ✅ Position Filter */}
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Position Filter
            </label>
            <select
              value={positionFilter}
              onChange={(e) => setPositionFilter(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="all">All Positions</option>
              {getUniquePositions().map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
          </div>

          {/* ✅ Employee Filter */}
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Employee Filter
            </label>
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="all">All Employees</option>
              {getUniqueEmployees().map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Summary */}
        {(departmentFilter !== "all" ||
          positionFilter !== "all" ||
          employeeFilter !== "all" ||
          statusFilter !== "all") && (
          <div className="mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
            <p className="text-blue-400 text-sm">
              <Filter className="w-4 h-4 inline mr-1" />
              Active Filters:{" "}
              {statusFilter !== "all" && `Status: ${statusFilter} | `}
              {departmentFilter !== "all" &&
                `Department: ${departmentFilter} | `}
              {positionFilter !== "all" && `Position: ${positionFilter} | `}
              {employeeFilter !== "all" &&
                `Employee: ${getUniqueEmployees().find((e) => e.id === employeeFilter)?.name}`}
            </p>
          </div>
        )}
      </div>

      {/* Attendance Issues Alert */}
      {issuesCount > 0 && (
        <div className="dashboard-card border-destructive/30">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-destructive mt-1" />
            <div>
              <h4 className="text-foreground mb-2">
                Attendance Issues Detected
              </h4>
              <p className="text-muted-foreground text-sm">
                {issuesCount} employee(s) have attendance issues
                that require attention. Review the records below
                and take appropriate action.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Records */}
      <div className="dashboard-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white">
            Employee Attendance - {getMonthName(parseInt(selectedMonth))} {selectedYear}
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">
              Showing{" "}
              <span className="text-white">
                {filteredRecords.length}
              </span>{" "}
              of {attendanceRecords.length} records
            </span>
          </div>
        </div>

        {filteredRecords.length > 0 ? (
          <div className="space-y-3">
            {filteredRecords.map((record) => (
              <div
                key={record.employeeId + record.date}
                className={`p-4 rounded-lg border transition-colors ${
                  record.issues && record.issues.length > 0
                    ? "bg-orange-500/5 border-orange-500/30"
                    : "bg-gray-800/50 border-gray-700 hover:bg-gray-800/70"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(record.status)}
                    <div>
                      <h4 className="text-white mb-1">
                        {record.employeeName}
                      </h4>
                      <div className="flex items-center gap-3 text-gray-400 text-sm">
                        <span>{record.employeeId}</span>
                        <span>•</span>
                        <span>{record.department}</span>
                        <span>•</span>
                        <span>{record.position}</span>
                        <span>•</span>
                        <span className="capitalize">{record.role}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {record.isAdditionalShift && (
                      <span className="px-3 py-1 rounded-full text-xs border bg-purple-500/10 border-purple-500/30 text-purple-400">
                        Additional Shift
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full text-xs border ${getStatusBadge(record.status || "incomplete")}`}
                    >
                      {record.status
                        ? record.status.charAt(0).toUpperCase() +
                          record.status.slice(1)
                        : "Incomplete"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-3 bg-gray-900/50 rounded">
                  <div>
                    <p className="text-gray-400 text-xs mb-1">
                      Time In
                    </p>
                    <p className="text-white text-sm">
                      {record.timeIn || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">
                      Time Out
                    </p>
                    <p className="text-white text-sm">
                      {record.timeOut || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">
                      Hours Worked
                    </p>
                    <p className="text-white text-sm">
                      {record.hoursWorked
                        ? `${record.hoursWorked.toFixed(2)} hrs`
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">
                      Date
                    </p>
                    <p className="text-white text-sm">
                      {record.date}
                    </p>
                  </div>
                </div>

                {record.issues && record.issues.length > 0 && (
                  <div className="mt-3 p-3 bg-orange-500/10 rounded-lg border border-orange-500/30">
                    <p className="text-orange-400 text-sm mb-1">
                      ⚠️ Issues:
                    </p>
                    <ul className="space-y-1">
                      {record.issues.map((issue, index) => (
                        <li
                          key={index}
                          className="text-orange-300 text-sm"
                        >
                          • {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-gray-500" />
            </div>
            <p className="text-gray-400 mb-1">No Attendance Records</p>
            <p className="text-gray-500 text-sm">
              No records match your current filters
            </p>
          </div>
        )}
      </div>

      {/* Attendance Summary */}
      {filteredRecords.length > 0 && (
        <div className="dashboard-card">
          <h4 className="text-foreground mb-4">Attendance Summary</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3 bg-muted rounded-lg border border-border">
              <p className="text-muted-foreground text-sm mb-1">
                Attendance Rate
              </p>
              <p className="text-foreground text-2xl">
                {totalEmployees > 0
                  ? (
                      ((presentCount + lateCount) / totalEmployees) *
                      100
                    ).toFixed(1)
                  : 0}
                %
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg border border-border">
              <p className="text-muted-foreground text-sm mb-1">
                On-Time Rate
              </p>
              <p className="text-foreground text-2xl">
                {totalEmployees > 0
                  ? ((presentCount / totalEmployees) * 100).toFixed(1)
                  : 0}
                %
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg border border-border">
              <p className="text-muted-foreground text-sm mb-1">
                Late Rate
              </p>
              <p className="text-foreground text-2xl">
                {totalEmployees > 0
                  ? ((lateCount / totalEmployees) * 100).toFixed(1)
                  : 0}
                %
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg border border-border">
              <p className="text-muted-foreground text-sm mb-1">
                Absence Rate
              </p>
              <p className="text-foreground text-2xl">
                {totalEmployees > 0
                  ? ((absentCount / totalEmployees) * 100).toFixed(1)
                  : 0}
                %
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamAttendancePage;
