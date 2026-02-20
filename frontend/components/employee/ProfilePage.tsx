import { useState, useEffect } from 'react';
import { User, Mail, Phone, MapPin, Briefcase, Calendar, UserCircle, Building, Shield, CreditCard, Home, Heart, FileEdit, Send, DollarSign, Award, Users, X, CheckCircle, Clock, Info } from 'lucide-react';
import { getUserById, updateEmploymentStatus } from '../../utils/userStorage';
import { toast } from 'sonner';
import { getSystemDate } from '../../utils/systemDateStorage';
import { addAuditLog, AUDIT_ACTIONS, AUDIT_MODULES } from '../../utils/auditLogger';
import { addProfileUpdateRequest, getProfileUpdateRequestsByEmployee } from '../../utils/requestStorage';
import { AddressSelector } from '../common/AddressSelector';

function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'personal' | 'employment' | 'payroll' | 'government' | 'leave'>('personal');
  
  useEffect(() => {
    // ✅ AUTO-UPDATE EMPLOYMENT STATUS FIRST (before loading profile)
    const statusResult = updateEmploymentStatus();
    if (statusResult.updated > 0) {
      console.log(`✅ AUTO-UPDATED ${statusResult.updated} employment status(es):`, statusResult.employees);
      
      // ✅ Show toast if the current user was promoted
      const currentUserData = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const wasPromoted = statusResult.employees.some(emp => 
        emp.includes(currentUserData.id) && emp.includes('PROMOTED')
      );
      
      if (wasPromoted) {
        toast.success('🎉 Congratulations!', {
          description: 'You have been promoted to REGULAR status!',
          duration: 5000
        });
      }
    }
    
    // ✅ THEN LOAD PROFILE DATA (with updated status)
    loadProfileData();

    // Add event listener to reload when window gains focus
    const handleFocus = () => {
      // ✅ Also check status on focus
      const focusResult = updateEmploymentStatus();
      if (focusResult.updated > 0) {
        console.log(`✅ AUTO-UPDATED on focus:`, focusResult.employees);
      }
      loadProfileData();
    };

    window.addEventListener('focus', handleFocus);

    // Reload when localStorage changes (from HR edits)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payroll_users') {
        loadProfileData();
      }
    };

    // ✅ Reload when profile update is approved (real-time update)
    const handleNotificationUpdate = () => {
      console.log('📡 ProfilePage: Received notificationUpdate event');
      loadProfileData();
    };

    // ✅ FIX: Also listen to userSessionUpdated event
    const handleUserSessionUpdated = () => {
      console.log('📡 ProfilePage: Received userSessionUpdated event');
      loadProfileData();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('notificationUpdate', handleNotificationUpdate);
    window.addEventListener('userSessionUpdated', handleUserSessionUpdated);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('notificationUpdate', handleNotificationUpdate);
      window.removeEventListener('userSessionUpdated', handleUserSessionUpdated);
    };
  }, []);

  const loadProfileData = () => {
    console.log('🔄 ProfilePage: Loading profile data...');
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
      const userBasic = JSON.parse(currentUser);
      console.log('👤 Current user from localStorage:', userBasic.id, userBasic.fullName);
      
      // Get full user data from users storage
      const fullUser = getUserById(userBasic.id);
      console.log('📥 Full user data retrieved:', fullUser);
      
      if (!fullUser) {
        console.error('User not found in storage');
        return;
      }

      const user = fullUser;
      
      // ✅ MAP ALL FIELDS FROM EMPLOYEE INFORMATION MANAGEMENT
      setProfile({
        // Basic Information
        employeeId: user.id,
        fullName: user.fullName || '',
        firstName: user.firstName || '',
        middleName: user.middleName || '',
        lastName: user.lastName || '',
        suffix: user.suffix || '',
        email: user.personalEmail || user.email,
        phone: user.phone || 'N/A',
        birthDate: user.birthDate || '',
        age: user.age || '',
        gender: user.gender || 'Male',
        civilStatus: user.civilStatus || 'Single',
        nationality: user.nationality || 'Filipino',
        placeOfBirth: user.placeOfBirth || '',
        bloodType: user.bloodType || '',
        
        // Address
        currentAddress: user.currentAddress || '',
        currentAddressRegion: user.currentAddressRegion || '',
        currentAddressProvince: user.currentAddressProvince || '',
        currentAddressCity: user.currentAddressCity || '',
        currentAddressBarangay: user.currentAddressBarangay || '',
        currentAddressStreet: user.currentAddressStreet || '',
        currentAddressZipCode: user.currentAddressZipCode || '',
        
        permanentAddress: user.permanentAddress || '',
        permanentAddressRegion: user.permanentAddressRegion || '',
        permanentAddressProvince: user.permanentAddressProvince || '',
        permanentAddressCity: user.permanentAddressCity || '',
        permanentAddressBarangay: user.permanentAddressBarangay || '',
        permanentAddressStreet: user.permanentAddressStreet || '',
        permanentAddressZipCode: user.permanentAddressZipCode || '',
        
        // Emergency Contact
        emergencyContactName: user.emergencyContactName || '',
        emergencyContactRelationship: user.emergencyContactRelationship || '',
        emergencyContactPhone: user.emergencyContactPhone || '',
        emergencyContactAddress: user.emergencyContactAddress || '',
        
        // Employment
        position: user.jobTitle || user.position || 'Staff',
        department: user.department || 'Operations',
        branch: user.branch || '',
        employmentStatus: user.employmentStatus || 'Regular',
        employeeType: user.employeeType || '',
        hireDate: user.hireDate || '',
        regularizationDate: user.regularizationDate || '',
        supervisor: user.supervisor || '',
        workSchedule: user.workSchedule || '',
        shiftAssignment: user.shiftAssignment || '',
        
        // Payroll
        basicSalary: user.basicSalary || '',
        paymentMethod: user.paymentMethod || '',
        bankName: user.bankName || '',
        bankAccount: user.bankAccount || '',
        
        // Government IDs
        tin: user.tin || '',
        sss: user.sss || '',
        pagibig: user.pagibig || '',
        philhealth: user.philhealth || '',
        taxStatus: user.taxStatus || '',
        
        // Leave Management (5 days each = 15 days total per year)
        vacationLeaveBalance: user.vacationLeaveBalance ?? user.vacationLeaveCredits ?? 5,
        sickLeaveBalance: user.sickLeaveBalance ?? user.sickLeaveCredits ?? 5,
        emergencyLeaveBalance: user.emergencyLeaveBalance ?? user.emergencyLeaveCredits ?? 5,
        leaveCreditsStartDate: user.leaveCreditsStartDate || '',
        
        // Solo Parent (for female employees)
        soloParent: user.soloParent || false,
      });
    }
  };

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400">Loading profile...</p>
      </div>
    );
  }

  const renderField = (
    label: string,
    value: string | number,
    icon: any,
    iconColor: string,
    tag?: string
  ) => {
    const Icon = icon;

    return (
      <div className="p-4 rounded-lg bg-gray-800/50 border border-gray-600">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-4 h-4 ${iconColor}`} />
          <p className="text-gray-400 text-sm">{label}</p>
          {tag && <span className="text-xs text-gray-500">({tag})</span>}
        </div>
        <p className="text-white">{value || 'N/A'}</p>
      </div>
    );
  };

  // Format current address from parts
  const formatCurrentAddress = () => {
    if (profile.currentAddress) return profile.currentAddress;
    const parts = [
      profile.currentAddressStreet,
      profile.currentAddressBarangay,
      profile.currentAddressCity,
      profile.currentAddressProvince,
      profile.currentAddressRegion,
      profile.currentAddressZipCode
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  // Format permanent address from parts
  const formatPermanentAddress = () => {
    if (profile.permanentAddress) return profile.permanentAddress;
    const parts = [
      profile.permanentAddressStreet,
      profile.permanentAddressBarangay,
      profile.permanentAddressCity,
      profile.permanentAddressProvince,
      profile.permanentAddressRegion,
      profile.permanentAddressZipCode
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white mb-2">My Profile</h2>
          <p className="text-gray-400">View and manage your basic information</p>
        </div>
        
        {/* ✅ REMOVED: Request Information Update Button - Already working separately */}
        <button
          onClick={() => setShowRequestModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 rounded"
        >
          <FileEdit className="w-4 h-4" />
          Request Information Update
        </button>
      </div>

      {/* ✅ REGULARIZATION NOTIFICATION - CONGRATULATIONS ON DAY 0 ONLY */}
      {/* Note: HR gets advance warning (30 days before) in Employee Records, but employee only sees congratulations message on regularization day */}
      {profile.regularizationDate && (() => {
        const systemDate = getSystemDate();
        const regularizationDate = new Date(profile.regularizationDate);
        const daysUntilRegularization = Math.ceil((regularizationDate.getTime() - systemDate.getTime()) / (1000 * 60 * 60 * 24));
        
        console.log('🔔 REGULARIZATION NOTIFICATION CHECK:');
        console.log('   - Employment Status:', profile.employmentStatus);
        console.log('   - System Date:', systemDate.toISOString().split('T')[0]);
        console.log('   - Regularization Date:', profile.regularizationDate);
        console.log('   - Days Until Regularization:', daysUntilRegularization);
        
        // ✅ ONLY CASE: REGULAR + DAY 0 - Show "CONGRATULATIONS!" (stays until next day)
        if (profile.employmentStatus === 'Regular' && daysUntilRegularization === 0) {
          console.log('   ✅ Showing CONGRATULATIONS (Regular) notification');
          return (
            <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-2 border-green-500/50 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-400" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-green-400 mb-2">
                    🎊 CONGRATULATIONS!
                  </h3>
                  <p className="text-white text-lg mb-3">
                    You're now a <span className="font-bold text-green-400">REGULAR EMPLOYEE</span>! Your employment status has been successfully updated.
                  </p>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="bg-gray-900/50 rounded-lg p-3 border border-green-500/30">
                      <p className="text-gray-400 text-sm mb-1">New Status</p>
                      <p className="text-green-400 font-semibold">✅ Regular</p>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-3 border border-green-500/30">
                      <p className="text-gray-400 text-sm mb-1">Effective Date</p>
                      <p className="text-green-400 font-semibold">{new Date(profile.regularizationDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        }
        
        // ❌ All other cases - No notification
        // - Probationary employees (no advance warning)
        // - Day 1+ after regularization (already congratulated yesterday)
        console.log('   ❌ No notification (only show congratulations on regularization day)');
        return null;
      })()}

      {/* ✅ PROFILE UPDATE REQUEST NOTIFICATIONS */}
      {(() => {
        const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
        const profileRequests = getProfileUpdateRequestsByEmployee(currentUserData.id || profile.employeeId);
        
        // Get pending requests
        const pendingRequests = profileRequests.filter(req => req.status === 'pending');
        
        // Get recently approved requests (within last 2 days / 48 hours)
        const recentlyApproved = profileRequests.filter(req => {
          if (req.status !== 'approved' || !req.reviewedDate) return false;
          // ✅ Use system date for testing purposes
          const currentDate = getSystemDate();
          const hoursSinceReview = (currentDate.getTime() - new Date(req.reviewedDate).getTime()) / (1000 * 60 * 60);
          return hoursSinceReview <= 48; // 2 days = 48 hours
        });

        return (
          <>
            {/* Show pending request notification (Blue) */}
            {pendingRequests.length > 0 && pendingRequests.map(request => (
              <div key={request.id} className="bg-blue-500/10 border-2 border-blue-500/50 rounded-xl p-5">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-blue-400" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-blue-400 mb-2">
                      ⏳ Profile Update Request Pending
                    </h3>
                    <p className="text-gray-300 mb-3">
                      Your profile update request is currently under review by the HR Department.
                    </p>
                    <div className="bg-gray-900/50 rounded-lg p-3 border border-blue-500/30">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-gray-400">Field</p>
                          <p className="text-white font-medium">{request.field}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Submitted</p>
                          <p className="text-white font-medium">
                            {new Date(request.submittedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Show approved request notification (Green) */}
            {recentlyApproved.length > 0 && recentlyApproved.map(request => (
              <div key={request.id} className="bg-green-500/10 border-2 border-green-500/50 rounded-xl p-5">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-green-400 mb-2">
                      ✅ Profile Update Approved!
                    </h3>
                    <p className="text-gray-300 mb-3">
                      Your profile update request has been approved and your information has been updated.
                    </p>
                    <div className="bg-gray-900/50 rounded-lg p-3 border border-green-500/30">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-gray-400">Field Updated</p>
                          <p className="text-white font-medium">{request.field}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Reviewed By</p>
                          <p className="text-white font-medium">{request.reviewedBy || 'HR'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </>
        );
      })()}

      {/* Tabs */}
      <div className="flex border-b border-gray-700 bg-[#0f1729] rounded-t-lg">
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

      {/* Content Sections */}
      <div className="dashboard-card">
        {activeTab === 'personal' && (
          <div className="space-y-6">
            {/* Basic Information */}
            <div>
              <h4 className="text-white mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-400" />
                Basic Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {renderField('Employee ID', profile.employeeId, User, 'text-blue-400', 'HR Only')}
                {renderField('First Name', profile.firstName, User, 'text-purple-400', 'HR Only')}
                {renderField('Middle Name', profile.middleName || 'N/A', User, 'text-purple-400', 'HR Only')}
                {renderField('Last Name', profile.lastName, User, 'text-purple-400', 'HR Only')}
                {renderField('Suffix', profile.suffix || 'N/A', User, 'text-purple-400', 'HR Only')}
                {renderField('Full Name', profile.fullName, User, 'text-indigo-400', 'HR Only')}
                {renderField('Date of Birth', profile.birthDate, Calendar, 'text-pink-400', 'HR Only')}
                {renderField('Age', profile.age, Calendar, 'text-blue-400', 'HR Only')}
                {renderField('Gender', profile.gender, UserCircle, 'text-indigo-400', 'HR Only')}
                {renderField('Civil Status', profile.civilStatus, Heart, 'text-red-400', 'HR Only')}
                {renderField('Nationality', profile.nationality, MapPin, 'text-cyan-400', 'HR Only')}
                {renderField('Place of Birth', profile.placeOfBirth || 'N/A', MapPin, 'text-teal-400', 'HR Only')}
                {renderField('Blood Type', profile.bloodType || 'N/A', Heart, 'text-red-400', 'HR Only')}
                
                {/* Solo Parent - Only show if female */}
                {profile.gender.toLowerCase() === 'female' && (
                  <div className="p-4 rounded-lg bg-gray-800/50 border border-gray-600 md:col-span-2">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="w-4 h-4 text-pink-400" />
                      <p className="text-gray-400 text-sm">Solo Parent Status</p>
                      <span className="text-xs text-gray-500">(HR Only)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-white">{profile.soloParent ? 'Yes' : 'No'}</p>
                      {profile.soloParent && (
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
                {renderField('Email Address', profile.email, Mail, 'text-green-400', 'HR Only')}
                {renderField('Phone Number', profile.phone, Phone, 'text-emerald-400', 'HR Only')}
              </div>
            </div>

            {/* Current Address */}
            <div>
              <h4 className="text-white mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-cyan-400" />
                Current Address
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {renderField('Street Address', profile.currentAddressStreet || 'N/A', MapPin, 'text-cyan-400', 'HR Only')}
                {renderField('Barangay', profile.currentAddressBarangay || 'N/A', MapPin, 'text-cyan-400', 'HR Only')}
                {renderField('City/Municipality', profile.currentAddressCity || 'N/A', Building, 'text-cyan-400', 'HR Only')}
                {renderField('Province', profile.currentAddressProvince || 'N/A', MapPin, 'text-cyan-400', 'HR Only')}
                {renderField('Zip Code', profile.currentAddressZipCode || 'N/A', MapPin, 'text-cyan-400', 'HR Only')}
                <div className="md:col-span-3">
                  {renderField('Complete Address', formatCurrentAddress(), MapPin, 'text-cyan-400', 'HR Only')}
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
                {renderField('Street Address', profile.permanentAddressStreet || 'N/A', Home, 'text-orange-400', 'HR Only')}
                {renderField('Barangay', profile.permanentAddressBarangay || 'N/A', Home, 'text-orange-400', 'HR Only')}
                {renderField('City/Municipality', profile.permanentAddressCity || 'N/A', Building, 'text-orange-400', 'HR Only')}
                {renderField('Province', profile.permanentAddressProvince || 'N/A', Home, 'text-orange-400', 'HR Only')}
                {renderField('Zip Code', profile.permanentAddressZipCode || 'N/A', Home, 'text-orange-400', 'HR Only')}
                <div className="md:col-span-3">
                  {renderField('Complete Address', formatPermanentAddress(), Home, 'text-orange-400', 'HR Only')}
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
                {renderField('Contact Name', profile.emergencyContactName || 'N/A', User, 'text-red-400', 'HR Only')}
                {renderField('Relationship', profile.emergencyContactRelationship || 'N/A', Heart, 'text-red-400', 'HR Only')}
                {renderField('Contact Phone', profile.emergencyContactPhone || 'N/A', Phone, 'text-red-400', 'HR Only')}
                {renderField('Contact Address', profile.emergencyContactAddress || 'N/A', MapPin, 'text-red-400', 'HR Only')}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'employment' && (
          <div>
            <h4 className="text-white mb-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-purple-400" />
              Employment Details
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {renderField('Position/Job Title', profile.position, Briefcase, 'text-orange-400', 'HR Only')}
              {renderField('Department', profile.department, Building, 'text-yellow-400', 'HR Only')}
              {renderField('Branch', profile.branch || 'N/A', Building, 'text-blue-400', 'HR Only')}
              {renderField('Employment Status', profile.employmentStatus, Award, 'text-green-400', 'HR Only')}
              {renderField('Date Hired', profile.hireDate || 'N/A', Calendar, 'text-green-400', 'HR Only')}
              
              {/* Regularization Date with badge */}
              <div className="p-4 rounded-lg bg-gray-800/50 border border-gray-600">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  <p className="text-gray-400 text-sm">Regularization Date</p>
                  <span className="ml-auto text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/30">
                    Auto (Date Hired + 6 months)
                  </span>
                </div>
                <p className="text-white">{profile.regularizationDate || 'N/A'}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'payroll' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-white mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-400" />
                Salary & Compensation
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {renderField('Basic Salary (Monthly)', profile.basicSalary || 'N/A', DollarSign, 'text-green-400', 'HR Only')}
                {renderField('Payment Method', profile.paymentMethod || 'N/A', CreditCard, 'text-blue-400', 'HR Only')}
                {renderField('Bank Name', profile.bankName || 'N/A', Building, 'text-indigo-400', 'HR Only')}
                {renderField('Bank Account Number', profile.bankAccount || 'N/A', CreditCard, 'text-purple-400', 'HR Only')}
              </div>
            </div>


          </div>
        )}

        {activeTab === 'government' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-white mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400" />
                Government IDs & Contributions
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {renderField('TIN (Tax Identification Number)', profile.tin || 'N/A', CreditCard, 'text-green-400', 'HR Only')}
                {renderField('SSS (Social Security System)', profile.sss || 'N/A', Shield, 'text-blue-400', 'HR Only')}
                {renderField('Pag-IBIG (HDMF)', profile.pagibig || 'N/A', Home, 'text-orange-400', 'HR Only')}
                {renderField('PhilHealth', profile.philhealth || 'N/A', Heart, 'text-red-400', 'HR Only')}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'leave' && (
          <div>
            <h4 className="text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-pink-400" />
              Leave Credits Management
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {renderField('Vacation Leave Credits', profile.vacationLeaveBalance.toString(), Calendar, 'text-blue-400', 'HR Only')}
              {renderField('Sick Leave Credits', profile.sickLeaveBalance.toString(), Calendar, 'text-red-400', 'HR Only')}
              {renderField('Emergency Leave Credits', profile.emergencyLeaveBalance.toString(), Calendar, 'text-orange-400', 'HR Only')}
              {renderField('Leave Credits Start Date', profile.leaveCreditsStartDate || 'N/A', Calendar, 'text-green-400', 'HR Only')}
            </div>
          </div>
        )}
      </div>

      {/* ✅ Request Update Modal */}
      {showRequestModal && (
        <RequestUpdateModal profile={profile} onClose={() => setShowRequestModal(false)} />
      )}
    </div>
  );
}

export default ProfilePage;

// ✅ Request Update Modal Component
function RequestUpdateModal({ profile, onClose }: { profile: any; onClose: () => void }) {
  const [selectedField, setSelectedField] = useState('');
  const [newValue, setNewValue] = useState('');
  // const [newMiddleName, setNewMiddleName] = useState(''); // ✅ Not used - middle name is auto-computed from lastName
  const [newLastName, setNewLastName] = useState('');
  const [emergencyRelationship, setEmergencyRelationship] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState('');
  
  // Current Address detailed fields
  const [newCompleteAddress, setNewCompleteAddress] = useState('');
  const [newAddressRegion, setNewAddressRegion] = useState('');
  const [newAddressProvince, setNewAddressProvince] = useState('');
  const [newAddressCity, setNewAddressCity] = useState('');
  const [newAddressBarangay, setNewAddressBarangay] = useState('');
  const [newAddressStreet, setNewAddressStreet] = useState('');
  const [newAddressZipCode, setNewAddressZipCode] = useState('');

  // Auto-combine address fields into Complete Address
  useEffect(() => {
    if (selectedField === 'currentAddress') {
      const addressParts = [
        newAddressStreet,
        newAddressBarangay,
        newAddressCity,
        newAddressProvince,
        newAddressRegion,
        newAddressZipCode
      ].filter(part => part.trim());
      
      setNewCompleteAddress(addressParts.join(', '));
    }
  }, [selectedField, newAddressStreet, newAddressBarangay, newAddressCity, newAddressProvince, newAddressRegion, newAddressZipCode]);

  // Get current value based on selected field
  const getCurrentValue = () => {
    switch (selectedField) {
      case 'email':
        return profile.email;
      case 'phone':
        return profile.phone;
      case 'currentAddress':
        return formatCurrentAddress();
      case 'civilStatus':
        return profile.civilStatus;
      case 'emergencyContact':
        return `${profile.emergencyContactName || 'N/A'} (${profile.emergencyContactRelationship || 'N/A'}) - ${profile.emergencyContactPhone || 'N/A'}`;
      default:
        return '';
    }
  };

  // Format current address from parts
  const formatCurrentAddress = () => {
    if (profile.currentAddress) return profile.currentAddress;
    const parts = [
      profile.currentAddressStreet,
      profile.currentAddressBarangay,
      profile.currentAddressCity,
      profile.currentAddressProvince,
      profile.currentAddressZipCode
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  // Validate email format
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validate phone number (exactly 11 digits)
  const validatePhone = (phone: string): boolean => {
    const phoneRegex = /^[0-9]{11}$/;
    return phoneRegex.test(phone);
  };

  // Handle phone input - only allow numbers, max 11 digits
  const handlePhoneInput = (value: string) => {
    const numbersOnly = value.replace(/\D/g, '');
    const limited = numbersOnly.slice(0, 11);
    setNewValue(limited);
    
    if (limited.length > 0 && limited.length !== 11) {
      setValidationError('Phone number must be exactly 11 digits');
    } else {
      setValidationError('');
    }
  };

  // Handle new value change with validation
  const handleNewValueChange = (value: string) => {
    if (selectedField === 'phone') {
      handlePhoneInput(value);
      return;
    }

    setNewValue(value);
    setValidationError('');

    // Validate email on change
    if (selectedField === 'email' && value) {
      if (!validateEmail(value)) {
        setValidationError('Please enter a valid email address');
      }
    }
  };

  // ✅ Helper: Check if a field has a pending request
  const hasFieldPendingRequest = (field: string): boolean => {
    const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    const existingRequests = getProfileUpdateRequestsByEmployee(currentUserData.id || profile.employeeId);
    return existingRequests.some(req => req.field === field && req.status === 'pending');
  };

  // Handle field selection change
  const handleFieldChange = (field: string) => {
    // ✅ CHECK: If this field already has a pending request, warn the user
    if (hasFieldPendingRequest(field)) {
      toast.warning('⚠️ Pending Request Exists', {
        description: `You already have a PENDING request for this field. Submitting a new request will be blocked until HR reviews your current request.`,
        duration: 5000
      });
    }
    
    setSelectedField(field);
    setNewValue('');
    // setNewMiddleName(''); // ✅ Not needed - middle name is auto-computed
    setNewLastName('');
    setEmergencyRelationship('');
    setEmergencyPhone('');
    setNewCompleteAddress('');
    setNewAddressRegion('');
    setNewAddressProvince('');
    setNewAddressCity('');
    setNewAddressBarangay('');
    setNewAddressStreet('');
    setNewAddressZipCode('');
    setValidationError('');
  };

  // Check if married is selected for Civil Status
  const showNameChangeSection = selectedField === 'civilStatus' && newValue === 'Married';

  const handleSubmit = () => {
    // ✅ VALIDATION 1: Check for existing pending request for the same field
    const currentUserData = JSON.parse(localStorage.getItem('fast_services_current_user') || '{}');
    const existingRequests = getProfileUpdateRequestsByEmployee(currentUserData.id || profile.employeeId);
    const pendingRequestForSameField = existingRequests.find(
      req => req.field === selectedField && req.status === 'pending'
    );
    
    if (pendingRequestForSameField) {
      toast.error('❌ Duplicate Request Not Allowed', {
        description: `You already have a PENDING request for "${selectedField}". Please wait for HR to approve or deny your current request before submitting a new one.`,
        duration: 6000
      });
      return;
    }
    
    // Validation
    if (!selectedField) {
      toast.error('Please select a field to update');
      return;
    }

    // Skip newValue check for currentAddress (it uses detailed fields)
    if (selectedField !== 'currentAddress' && selectedField !== 'emergencyContact' && !newValue) {
      toast.error('Please enter a new value');
      return;
    }
    
    // Current Address validation
    if (selectedField === 'currentAddress') {
      if (!newCompleteAddress.trim() && !newAddressRegion.trim() && !newAddressProvince.trim() && !newAddressCity.trim() && !newAddressBarangay.trim() && !newAddressStreet.trim() && !newAddressZipCode.trim()) {
        toast.error('Please fill in at least one address field');
        return;
      }
    }

    // Field-specific validation
    if (selectedField === 'email' && !validateEmail(newValue)) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (selectedField === 'phone' && !validatePhone(newValue)) {
      toast.error('Phone number must be exactly 11 digits');
      return;
    }

    // Emergency contact validation
    if (selectedField === 'emergencyContact') {
      if (!emergencyRelationship) {
        toast.error('Please select a relationship');
        return;
      }
      if (!emergencyPhone) {
        toast.error('Please enter emergency contact phone number');
        return;
      }
      if (!validatePhone(emergencyPhone)) {
        toast.error('Emergency contact phone must be exactly 11 digits');
        return;
      }
    }

    // Name change validation (required for FEMALES ONLY)
    // ✅ FIXED: Only married FEMALES need to change their last name (maiden surname becomes married surname)
    // Males do NOT change their middle name when they get married - this is NOT required by Philippine law
    if (showNameChangeSection && profile.gender === 'Female') {
      if (!newLastName.trim()) {
        toast.error('New Last Name is required for married female employees');
        return;
      }
    }

    if (!reason.trim()) {
      toast.error('Please provide a reason for this update');
      return;
    }

    // Get old value for audit log
    const oldValue = getCurrentValue();
    
    // Build newValue for currentAddress from detailed fields
    let finalNewValue = newValue;
    if (selectedField === 'currentAddress') {
      // Use complete address if provided, otherwise build from parts
      if (newCompleteAddress.trim()) {
        finalNewValue = newCompleteAddress;
      } else {
        const addressParts = [
          newAddressStreet,
          newAddressBarangay,
          newAddressCity,
          newAddressProvince,
          newAddressRegion,
          newAddressZipCode
        ].filter(part => part.trim()).join(', ');
        finalNewValue = addressParts;
      }
    }
    
    // ✅ SAVE REQUEST TO LOCALSTORAGE
    const savedRequest = addProfileUpdateRequest({
      employeeId: profile.employeeId,
      employeeName: profile.fullName,
      field: selectedField,
      oldValue: oldValue,
      currentValue: oldValue,
      newValue: finalNewValue,
      reason: reason,
      status: 'pending',
      submittedDate: new Date().toISOString(),
      // ✅ PHILIPPINE LAW: For married females, maiden surname → new middle name (automatic)
      // User only inputs husband's surname → new last name
      ...(showNameChangeSection && profile.gender === 'Female' && {
        newMiddleName: profile.lastName, // ✅ AUTOMATIC: Current last name becomes new middle name
        newLastName: newLastName,        // ✅ USER INPUT: Husband's surname becomes new last name
      }),
      ...(selectedField === 'emergencyContact' && {
        emergencyRelationship: emergencyRelationship,
        emergencyPhone: emergencyPhone,
      }),
      ...(selectedField === 'currentAddress' && {
        newCompleteAddress: newCompleteAddress,
        newAddressRegion: newAddressRegion,
        newAddressProvince: newAddressProvince,
        newAddressCity: newAddressCity,
        newAddressBarangay: newAddressBarangay,
        newAddressStreet: newAddressStreet,
        newAddressZipCode: newAddressZipCode,
      }),
    });

    console.log('📤 Profile update request saved:', savedRequest);

    toast.success('Update Request Sent!', {
      description: 'HR will review your request and update your information.',
    });
    
    // ✅ AUDIT LOG - Profile Update Requested
    // (currentUserData already declared at the start of handleSubmit)
    addAuditLog(
      currentUserData.username || profile.employeeId,
      currentUserData.role || 'Employee',
      AUDIT_ACTIONS.PROFILE_UPDATE_REQUESTED,
      AUDIT_MODULES.PROFILE,
      `Requested profile update - Field: ${selectedField}, Old: ${oldValue}, New: ${finalNewValue}`,
      { employeeId: profile.employeeId, employeeName: profile.fullName, field: selectedField, oldValue, newValue: finalNewValue }
    );
    
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a2332] border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="text-white mb-1 text-xl font-semibold">Request Information Update</h3>
            <p className="text-gray-400 text-sm">Submit a request to update your profile information</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Field to Update */}
          <div>
            <label className="text-gray-400 text-sm mb-2 block">
              Field to Update <span className="text-red-400">*</span>
            </label>
            <select
              value={selectedField}
              onChange={(e) => handleFieldChange(e.target.value)}
              className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select a field...</option>
              <option value="email" className={hasFieldPendingRequest('email') ? 'text-yellow-400' : ''}>
                {hasFieldPendingRequest('email') ? '⏳ Email Address (Pending Request)' : 'Email Address'}
              </option>
              <option value="phone" className={hasFieldPendingRequest('phone') ? 'text-yellow-400' : ''}>
                {hasFieldPendingRequest('phone') ? '⏳ Phone Number (Pending Request)' : 'Phone Number'}
              </option>
              <option value="currentAddress" className={hasFieldPendingRequest('currentAddress') ? 'text-yellow-400' : ''}>
                {hasFieldPendingRequest('currentAddress') ? '⏳ Current Address (Pending Request)' : 'Current Address'}
              </option>
              <option value="civilStatus" className={hasFieldPendingRequest('civilStatus') ? 'text-yellow-400' : ''}>
                {hasFieldPendingRequest('civilStatus') ? '⏳ Civil Status (Pending Request)' : 'Civil Status'}
              </option>
              <option value="emergencyContact" className={hasFieldPendingRequest('emergencyContact') ? 'text-yellow-400' : ''}>
                {hasFieldPendingRequest('emergencyContact') ? '⏳ Emergency Contact Person (Pending Request)' : 'Emergency Contact Person'}
              </option>
            </select>
            
            {/* ✅ WARNING: Show if selected field has pending request */}
            {selectedField && hasFieldPendingRequest(selectedField) && (
              <div className="mt-2 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <p className="text-yellow-400 text-sm flex items-center gap-2">
                  <span className="text-lg">⚠️</span>
                  <span>
                    <strong>Pending Request:</strong> You already have a pending request for this field. 
                    You cannot submit a new request until HR approves or denies your current request.
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Current Value - Show only when field is selected */}
          {selectedField && (
            <div>
              <label className="text-gray-400 text-sm mb-2 block">Current Value</label>
              <div className="w-full bg-gray-800/50 border border-gray-700 rounded px-4 py-3 text-gray-300">
                {getCurrentValue()}
              </div>
            </div>
          )}

          {/* New Value - Dynamic based on field type */}
          {selectedField && (
            <div>
              <label className="text-gray-400 text-sm mb-2 block">
                New Value <span className="text-red-400">*</span>
              </label>
              
              {/* Email Input */}
              {selectedField === 'email' && (
                <input
                  type="email"
                  value={newValue}
                  onChange={(e) => handleNewValueChange(e.target.value)}
                  placeholder="Enter new email address..."
                  autoComplete="off"
                  className={`w-full bg-[#0f1729] border ${validationError ? 'border-red-500' : 'border-gray-700'} rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600`}
                />
              )}

              {/* Phone Input */}
              {selectedField === 'phone' && (
                <div>
                  <input
                    type="tel"
                    value={newValue}
                    onChange={(e) => handleNewValueChange(e.target.value)}
                    placeholder="Enter 11-digit phone number..."
                    maxLength={11}
                    className={`w-full bg-[#0f1729] border ${validationError ? 'border-red-500' : 'border-gray-700'} rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600`}
                  />
                  <p className="text-xs text-gray-500 mt-1">{newValue.length}/11 digits</p>
                </div>
              )}

              {/* Address Input - Detailed Fields */}
              {selectedField === 'currentAddress' && (
                <div className="space-y-4 p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-lg">
                  {/* AddressSelector Component */}
                  <AddressSelector
                    initialRegion={newAddressRegion}
                    initialProvince={newAddressProvince}
                    initialCity={newAddressCity}
                    initialBarangay={newAddressBarangay}
                    initialZipCode={newAddressZipCode}
                    onAddressChange={(address) => {
                      setNewAddressRegion(address.region);
                      setNewAddressProvince(address.province);
                      setNewAddressCity(address.city);
                      setNewAddressBarangay(address.barangay);
                      setNewAddressZipCode(address.zipCode);
                    }}
                    iconColor="text-cyan-400"
                  />

                  {/* Street Address */}
                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">
                      Street Address / House No. / Building Name
                    </label>
                    <input
                      type="text"
                      value={newAddressStreet}
                      onChange={(e) => setNewAddressStreet(e.target.value)}
                      placeholder="e.g., 123 Main Street, Unit 4B, Acacia Building"
                      autoComplete="off"
                      className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
                    />
                  </div>

                  {/* Complete Address - Auto-Combined (Read-Only) */}
                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">
                      Complete Address
                    </label>
                    <textarea
                      value={newCompleteAddress}
                      readOnly
                      placeholder="Auto-generated from fields above..."
                      rows={2}
                      className="w-full bg-[#0a0f1a] border border-gray-700 rounded px-4 py-3 text-gray-400 cursor-not-allowed resize-none"
                    />
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-cyan-500/10 border border-cyan-500/30 rounded">
                    <Info className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <p className="text-cyan-400 text-xs">
                      Fill in the address fields. The Complete Address will be automatically generated from the fields above.
                    </p>
                  </div>
                </div>
              )}

              {/* Civil Status Dropdown */}
              {selectedField === 'civilStatus' && (
                <select
                  value={newValue}
                  onChange={(e) => handleNewValueChange(e.target.value)}
                  className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select new civil status...</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Widowed">Widowed</option>
                  <option value="Separated">Separated</option>
                </select>
              )}

              {/* Emergency Contact Person - Multiple Fields */}
              {selectedField === 'emergencyContact' && (
                <div className="space-y-4 p-4 bg-red-500/5 border border-red-500/20 rounded-lg">
                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">
                      Contact Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={newValue}
                      onChange={(e) => handleNewValueChange(e.target.value)}
                      placeholder="Enter emergency contact name..."
                      autoComplete="off"
                      className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
                    />
                  </div>

                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">
                      Relationship <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={emergencyRelationship}
                      onChange={(e) => setEmergencyRelationship(e.target.value)}
                      className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">Select relationship...</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Parent">Parent</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Child">Child</option>
                      <option value="Relative">Relative</option>
                      <option value="Friend">Friend</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">
                      Contact Phone <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="tel"
                      value={emergencyPhone}
                      onChange={(e) => {
                        const numbersOnly = e.target.value.replace(/\D/g, '');
                        const limited = numbersOnly.slice(0, 11);
                        setEmergencyPhone(limited);
                        
                        if (limited.length > 0 && limited.length !== 11) {
                          setValidationError('Phone number must be exactly 11 digits');
                        } else {
                          setValidationError('');
                        }
                      }}
                      placeholder="Enter 11-digit phone number..."
                      maxLength={11}
                      className={`w-full bg-[#0f1729] border ${validationError && emergencyPhone ? 'border-red-500' : 'border-gray-700'} rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600`}
                    />
                    <p className="text-xs text-gray-500 mt-1">{emergencyPhone.length}/11 digits</p>
                  </div>
                </div>
              )}

              {/* Validation Error */}
              {validationError && (
                <p className="text-red-400 text-xs mt-1">{validationError}</p>
              )}
            </div>
          )}

          {/* Name Change Section - Only for Married FEMALE Civil Status */}
          {/* ✅ PHILIPPINE LAW: When a woman gets married, her maiden surname becomes her new middle name */}
          {/* Example: Maria Santos Cruz → Maria Cruz Reyes (if husband's surname is Reyes) */}
          {showNameChangeSection && profile.gender === 'Female' && (
            <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg space-y-4">
              <div className="flex items-start gap-2">
                <FileEdit className="w-4 h-4 text-blue-400 mt-1 flex-shrink-0" />
                <div>
                  <h5 className="text-blue-400 font-medium mb-1">Name Change (Required)</h5>
                  <p className="text-gray-400 text-sm">
                    As per Philippine law, your maiden surname will become your new middle name.
                  </p>
                </div>
              </div>

              {/* Automatic Middle Name Change - Preview */}
              <div className="p-3 bg-green-500/10 border border-green-500/30 rounded">
                <p className="text-gray-400 text-xs mb-1">New Middle Name (Automatic)</p>
                <p className="text-green-400 font-semibold text-lg">
                  {profile.lastName || 'N/A'}
                </p>
                <p className="text-gray-500 text-xs mt-1">
                  Your current last name will automatically become your middle name.
                </p>
              </div>

              {/* New Last Name Input - Husband's Surname */}
              <div>
                <label className="text-gray-400 text-sm mb-2 block">
                  New Last Name (Husband's Surname) <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={newLastName}
                  onChange={(e) => setNewLastName(e.target.value)}
                  placeholder="Enter husband's last name..."
                  autoComplete="off"
                  className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600"
                />
              </div>

              {/* Name Preview */}
              {newLastName && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded">
                  <p className="text-gray-400 text-xs mb-2">Name Preview After Marriage:</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-gray-500 text-xs">First Name</p>
                      <p className="text-white font-medium">{profile.firstName}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Middle Name</p>
                      <p className="text-green-400 font-medium">{profile.lastName}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Last Name</p>
                      <p className="text-blue-400 font-medium">{newLastName}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
                <span className="text-yellow-400 text-lg">⚠</span>
                <p className="text-yellow-400 text-xs">
                  <strong>Name changes require supporting documents</strong> (e.g., Marriage Certificate). HR will contact you for verification.
                </p>
              </div>
            </div>
          )}

          {/* Reason for Update */}
          {selectedField && (
            <div>
              <label className="text-gray-400 text-sm mb-2 block">
                Reason for Update <span className="text-red-400">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Please explain why you need to update this information..."
                rows={4}
                className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600 resize-none"
              />
            </div>
          )}

          {/* Note */}
          {selectedField && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <p className="text-yellow-400 text-sm">
                <strong>Note:</strong> Your request will be reviewed by the HR Department. You will be notified once your information has been updated.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-700">
          <button
            onClick={handleSubmit}
            disabled={
              !selectedField || 
              // ✅ FIXED: For currentAddress, check detailed fields instead of newValue
              (selectedField !== 'currentAddress' && selectedField !== 'emergencyContact' && !newValue) ||
              // ✅ For currentAddress, check if at least one detailed field is filled
              (selectedField === 'currentAddress' && !newCompleteAddress.trim() && !newAddressRegion.trim() && !newAddressProvince.trim() && !newAddressCity.trim() && !newAddressBarangay.trim() && !newAddressStreet.trim() && !newAddressZipCode.trim()) ||
              !!validationError ||
              (selectedField === 'emergencyContact' && (!emergencyRelationship || !emergencyPhone || emergencyPhone.length !== 11))
            }
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white py-3 rounded-lg transition-all duration-300 shadow-lg hover:shadow-blue-500/50"
          >
            <Send className="w-5 h-5" />
            Submit Request
          </button>
          <button
            onClick={onClose}
            className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}