import { useState } from 'react';
import { X, User, Phone, Mail, MapPin, Calendar, UserCircle, Heart, Shield, CreditCard, Home, Briefcase, Building, DollarSign, Clock, FileText, Award, Users } from 'lucide-react';

interface ViewEmployeeModalProps {
  employee: any;
  onClose: () => void;
  onEdit?: () => void;
}

function ViewEmployeeModal({ employee, onClose, onEdit }: ViewEmployeeModalProps) {
  const [activeTab, setActiveTab] = useState<'personal' | 'employment' | 'payroll' | 'government' | 'leave'>('personal');

  // ✅ COMPLETE Employee data mapping - ALL FIELDS from EditEmployeeModal
  const employeeData = {
    // Basic Information
    employeeId: employee.id || '',
    fullName: employee.fullName || employee.name || '',
    firstName: employee.firstName || '',
    middleName: employee.middleName || '',
    lastName: employee.lastName || '',
    suffix: employee.suffix || '',
    email: employee.personalEmail || employee.email || '',
    phone: employee.phone || 'N/A',
    birthDate: employee.birthDate || '',
    age: employee.age || '',
    gender: employee.gender || 'Male',
    civilStatus: employee.civilStatus || 'Single',
    nationality: employee.nationality || 'Filipino',
    placeOfBirth: employee.placeOfBirth || '',
    bloodType: employee.bloodType || '',
    
    // Address
    currentAddress: employee.currentAddress || '',
    currentAddressStreet: employee.currentAddressStreet || '',
    currentAddressBarangay: employee.currentAddressBarangay || '',
    currentAddressCity: employee.currentAddressCity || '',
    currentAddressProvince: employee.currentAddressProvince || '',
    currentAddressZipCode: employee.currentAddressZipCode || '',
    
    permanentAddress: employee.permanentAddress || '',
    permanentAddressStreet: employee.permanentAddressStreet || '',
    permanentAddressBarangay: employee.permanentAddressBarangay || '',
    permanentAddressCity: employee.permanentAddressCity || '',
    permanentAddressProvince: employee.permanentAddressProvince || '',
    permanentAddressZipCode: employee.permanentAddressZipCode || '',
    
    // Emergency Contact
    emergencyContactName: employee.emergencyContactName || '',
    emergencyContactRelationship: employee.emergencyContactRelationship || '',
    emergencyContactPhone: employee.emergencyContactPhone || '',
    emergencyContactAddress: employee.emergencyContactAddress || '',
    
    // Employment
    position: employee.jobTitle || employee.position || '',
    department: employee.department || '',
    branch: employee.branch || '',
    employmentStatus: employee.employmentStatus || 'Regular',
    employeeType: employee.employeeType || '',
    hireDate: employee.hireDate || '',
    regularizationDate: employee.regularizationDate || '',
    supervisor: employee.supervisor || '',
    workSchedule: employee.workSchedule || '',
    shiftAssignment: employee.shiftAssignment || '',
    
    // Payroll
    basicSalary: employee.basicSalary || '',
    paymentMethod: employee.paymentMethod || '',
    bankName: employee.bankName || '',
    bankAccount: employee.bankAccount || '',
    
    // Government IDs
    tin: employee.tin || '',
    sss: employee.sss || '',
    pagibig: employee.pagibig || '',
    philhealth: employee.philhealth || '',
    taxStatus: employee.taxStatus || '',
    
    // Leave Management
    vacationLeaveCredits: employee.vacationLeaveCredits ?? 5,
    sickLeaveCredits: employee.sickLeaveCredits ?? 5,
    emergencyLeaveCredits: employee.emergencyLeaveCredits ?? 5,
    leaveCreditsStartDate: employee.leaveCreditsStartDate || '',
    
    // Solo Parent
    soloParent: employee.soloParent || false,
  };

  const renderDisplayField = (label: string, value: string | number, icon: any, iconColor: string) => {
    const Icon = icon;
    return (
      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <p className="text-gray-400 text-sm">{label}</p>
        </div>
        <p className="text-white">{value || 'N/A'}</p>
      </div>
    );
  };

  // Format current address from parts
  const formatCurrentAddress = () => {
    if (employeeData.currentAddress) return employeeData.currentAddress;
    const parts = [
      employeeData.currentAddressStreet,
      employeeData.currentAddressBarangay,
      employeeData.currentAddressCity,
      employeeData.currentAddressProvince,
      employeeData.currentAddressRegion,
      employeeData.currentAddressZipCode
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  // Format permanent address from parts
  const formatPermanentAddress = () => {
    if (employeeData.permanentAddress) return employeeData.permanentAddress;
    const parts = [
      employeeData.permanentAddressStreet,
      employeeData.permanentAddressBarangay,
      employeeData.permanentAddressCity,
      employeeData.permanentAddressProvince,
      employeeData.permanentAddressRegion,
      employeeData.permanentAddressZipCode
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a2332] border border-gray-700 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="text-white mb-1">Employee Profile - View Only</h3>
            <p className="text-gray-400 text-sm">
              {employeeData.fullName} - {employeeData.employeeId}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Profile Header Section */}
        <div className="p-6 border-b border-gray-700 bg-gradient-to-r from-blue-500/10 to-purple-500/10">
          <div className="flex items-start gap-6">
            {/* Profile Picture */}
            <div className="flex-shrink-0">
              <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-blue-500/30 bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-12 h-12 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Quick Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-white text-xl mb-1">{employeeData.fullName}</h4>
                  <p className="text-blue-400 mb-1">{employeeData.position}</p>
                  <p className="text-gray-400 text-sm">{employeeData.department} Department</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm border ${
                  employeeData.employmentStatus === 'Regular' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                  employeeData.employmentStatus === 'Probationary' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                  'bg-blue-500/20 text-blue-400 border-blue-500/30'
                }`}>
                  {employeeData.employmentStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-gray-300">
                  <Mail className="w-4 h-4 text-blue-400" />
                  <span className="text-sm">{employeeData.email}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <Phone className="w-4 h-4 text-blue-400" />
                  <span className="text-sm">{employeeData.phone}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-700 bg-[#0f1729]">
          <button
            onClick={() => setActiveTab('personal')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'personal'
                ? 'bg-blue-500/10 text-blue-400 border-b-2 border-blue-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <User className="w-4 h-4" />
              Personal Info
            </div>
          </button>
          <button
            onClick={() => setActiveTab('employment')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'employment'
                ? 'bg-purple-500/10 text-purple-400 border-b-2 border-purple-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Briefcase className="w-4 h-4" />
              Employment
            </div>
          </button>
          <button
            onClick={() => setActiveTab('payroll')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'payroll'
                ? 'bg-green-500/10 text-green-400 border-b-2 border-green-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <DollarSign className="w-4 h-4" />
              Payroll
            </div>
          </button>
          <button
            onClick={() => setActiveTab('government')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'government'
                ? 'bg-orange-500/10 text-orange-400 border-b-2 border-orange-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Shield className="w-4 h-4" />
              Government IDs
            </div>
          </button>
          <button
            onClick={() => setActiveTab('leave')}
            className={`flex-1 px-6 py-3 text-sm transition-colors ${
              activeTab === 'leave'
                ? 'bg-pink-500/10 text-pink-400 border-b-2 border-pink-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Calendar className="w-4 h-4" />
              Leave Credits
            </div>
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {activeTab === 'personal' && (
              <>
                {/* Basic Information */}
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-400" />
                    Basic Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {renderDisplayField('Employee ID', employeeData.employeeId, User, 'text-blue-400')}
                    {renderDisplayField('First Name', employeeData.firstName, User, 'text-purple-400')}
                    {renderDisplayField('Middle Name', employeeData.middleName || 'N/A', User, 'text-purple-400')}
                    {renderDisplayField('Last Name', employeeData.lastName, User, 'text-purple-400')}
                    {renderDisplayField('Suffix', employeeData.suffix || 'N/A', User, 'text-purple-400')}
                    {renderDisplayField('Full Name', employeeData.fullName, User, 'text-indigo-400')}
                    {renderDisplayField('Date of Birth', employeeData.birthDate, Calendar, 'text-pink-400')}
                    {renderDisplayField('Age', employeeData.age, Calendar, 'text-blue-400')}
                    {renderDisplayField('Gender', employeeData.gender, UserCircle, 'text-indigo-400')}
                    {renderDisplayField('Civil Status', employeeData.civilStatus, Heart, 'text-red-400')}
                    {renderDisplayField('Nationality', employeeData.nationality, MapPin, 'text-cyan-400')}
                    {renderDisplayField('Place of Birth', employeeData.placeOfBirth || 'N/A', MapPin, 'text-teal-400')}
                    {renderDisplayField('Blood Type', employeeData.bloodType || 'N/A', Heart, 'text-red-400')}
                    
                    {/* Solo Parent - Only show if female */}
                    {employeeData.gender.toLowerCase() === 'female' && (
                      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600 md:col-span-2">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="w-4 h-4 text-pink-400" />
                          <p className="text-gray-400 text-sm">Solo Parent Status</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="text-white">{employeeData.soloParent ? 'Yes' : 'No'}</p>
                          {employeeData.soloParent && (
                            <span className="px-2 py-0.5 bg-pink-500/10 border border-pink-500/30 text-pink-400 text-xs rounded">
                              ✓ Qualified for 120-day Maternity Leave
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact Information */}
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-green-400" />
                    Contact Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderDisplayField('Email Address', employeeData.email, Mail, 'text-green-400')}
                    {renderDisplayField('Phone Number', employeeData.phone, Phone, 'text-emerald-400')}
                  </div>
                </div>

                {/* Current Address */}
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-cyan-400" />
                    Current Address
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {renderDisplayField('Region', employeeData.currentAddressRegion || 'N/A', MapPin, 'text-cyan-400')}
                    {renderDisplayField('Province', employeeData.currentAddressProvince || 'N/A', MapPin, 'text-cyan-400')}
                    {renderDisplayField('City/Municipality', employeeData.currentAddressCity || 'N/A', Building, 'text-cyan-400')}
                    {renderDisplayField('Barangay', employeeData.currentAddressBarangay || 'N/A', MapPin, 'text-cyan-400')}
                    {renderDisplayField('Zip Code', employeeData.currentAddressZipCode || 'N/A', MapPin, 'text-cyan-400')}
                    {renderDisplayField('Street Address', employeeData.currentAddressStreet || 'N/A', MapPin, 'text-cyan-400')}
                    <div className="md:col-span-3">
                      {renderDisplayField('Complete Address', formatCurrentAddress(), MapPin, 'text-cyan-400')}
                    </div>
                  </div>
                </div>

                {/* Permanent Address */}
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <Home className="w-5 h-5 text-orange-400" />
                    Permanent Address
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {renderDisplayField('Region', employeeData.permanentAddressRegion || 'N/A', Home, 'text-orange-400')}
                    {renderDisplayField('Province', employeeData.permanentAddressProvince || 'N/A', Home, 'text-orange-400')}
                    {renderDisplayField('City/Municipality', employeeData.permanentAddressCity || 'N/A', Building, 'text-orange-400')}
                    {renderDisplayField('Barangay', employeeData.permanentAddressBarangay || 'N/A', Home, 'text-orange-400')}
                    {renderDisplayField('Zip Code', employeeData.permanentAddressZipCode || 'N/A', Home, 'text-orange-400')}
                    {renderDisplayField('Street Address', employeeData.permanentAddressStreet || 'N/A', Home, 'text-orange-400')}
                    <div className="md:col-span-3">
                      {renderDisplayField('Complete Address', formatPermanentAddress(), Home, 'text-orange-400')}
                    </div>
                  </div>
                </div>

                {/* Emergency Contact */}
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <Users className="w-5 h-5 text-red-400" />
                    Emergency Contact Person
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderDisplayField('Contact Name', employeeData.emergencyContactName || 'N/A', User, 'text-red-400')}
                    {renderDisplayField('Relationship', employeeData.emergencyContactRelationship || 'N/A', Heart, 'text-red-400')}
                    {renderDisplayField('Contact Phone', employeeData.emergencyContactPhone || 'N/A', Phone, 'text-red-400')}
                    {renderDisplayField('Contact Address', employeeData.emergencyContactAddress || 'N/A', MapPin, 'text-red-400')}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'employment' && (
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-purple-400" />
                  Employment Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {renderDisplayField('Position/Job Title', employeeData.position, Briefcase, 'text-orange-400')}
                  {renderDisplayField('Department', employeeData.department, Building, 'text-yellow-400')}
                  {renderDisplayField('Branch', employeeData.branch || 'N/A', Building, 'text-blue-400')}
                  {renderDisplayField('Employment Status', employeeData.employmentStatus, Award, 'text-green-400')}
                  {renderDisplayField('Date Hired', employeeData.hireDate || 'N/A', Calendar, 'text-green-400')}
                  
                  {/* Regularization Date with badge */}
                  <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-blue-400" />
                      <p className="text-gray-400 text-sm">Regularization Date</p>
                      <span className="ml-auto text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/30">
                        Auto (Date Hired + 6 months)
                      </span>
                    </div>
                    <p className="text-white">{employeeData.regularizationDate || 'N/A'}</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'payroll' && (
              <>
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-green-400" />
                    Salary & Compensation
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderDisplayField('Basic Salary (Monthly)', employeeData.basicSalary || 'N/A', DollarSign, 'text-green-400')}
                    {renderDisplayField('Payment Method', employeeData.paymentMethod || 'N/A', CreditCard, 'text-blue-400')}
                    {renderDisplayField('Bank Name', employeeData.bankName || 'N/A', Building, 'text-indigo-400')}
                    {renderDisplayField('Bank Account Number', employeeData.bankAccount || 'N/A', CreditCard, 'text-purple-400')}
                  </div>
                </div>


              </>
            )}

            {activeTab === 'government' && (
              <>
                <div>
                  <h4 className="text-white mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-400" />
                    Government IDs & Contributions
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderDisplayField('TIN (Tax Identification Number)', employeeData.tin || 'N/A', CreditCard, 'text-green-400')}
                    {renderDisplayField('SSS (Social Security System)', employeeData.sss || 'N/A', Shield, 'text-blue-400')}
                    {renderDisplayField('Pag-IBIG (HDMF)', employeeData.pagibig || 'N/A', Home, 'text-orange-400')}
                    {renderDisplayField('PhilHealth', employeeData.philhealth || 'N/A', Heart, 'text-red-400')}
                  </div>
                </div>

              </>
            )}

            {activeTab === 'leave' && (
              <div>
                <h4 className="text-white mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-pink-400" />
                  Leave Credits Management
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {renderDisplayField('Vacation Leave (Days)', employeeData.vacationLeaveCredits.toString(), Calendar, 'text-blue-400')}
                  {renderDisplayField('Sick Leave (Days)', employeeData.sickLeaveCredits.toString(), Calendar, 'text-red-400')}
                  {renderDisplayField('Emergency Leave (Days)', employeeData.emergencyLeaveCredits.toString(), Calendar, 'text-orange-400')}
                </div>
                
                <div className="mt-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                  {renderDisplayField('Leave Credits Start Date', employeeData.leaveCreditsStartDate || 'N/A', Calendar, 'text-green-400')}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 p-6 border-t border-gray-700">
          {onEdit && (
            <button
              onClick={() => {
                onClose();
                onEdit();
              }}
              className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white py-3 rounded-lg transition-all duration-300 shadow-lg hover:shadow-purple-500/50"
            >
              Edit Employee Record
            </button>
          )}
          <button
            onClick={onClose}
            className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ViewEmployeeModal;
