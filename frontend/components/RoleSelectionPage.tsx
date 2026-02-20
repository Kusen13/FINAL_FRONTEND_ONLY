import { User, Users, Calculator, Settings, ArrowLeft, ChevronRight } from 'lucide-react';

interface RoleSelectionPageProps {
  onSelectRole: (role: string) => void;
  onBackToBiometric: () => void;
}

function RoleSelectionPage({ onSelectRole, onBackToBiometric }: RoleSelectionPageProps) {
  const roles = [
    {
      id: 'employee',
      name: 'Employee',
      icon: User,
      description: 'Access your personal dashboard, timekeeping, and payroll information',
      iconBg: 'bg-[#3b82f6]',
      iconColor: 'text-white',
    },
    {
      id: 'hr',
      name: 'HR',
      icon: Users,
      description: 'Handle employee records, leave requests, and workforce management',
      iconBg: 'bg-[#8b5cf6]',
      iconColor: 'text-white',
    },
    {
      id: 'accounting',
      name: 'Accounting',
      icon: Calculator,
      description: 'Process payroll, manage deductions, and generate financial reports',
      iconBg: 'bg-[#f97316]',
      iconColor: 'text-white',
    },
    {
      id: 'admin',
      name: 'Admin',
      icon: Settings,
      description: 'Full system access, user management, and system configuration',
      iconBg: 'bg-[#ef4444]',
      iconColor: 'text-white',
    },
  ];

  return (
    <div className="h-screen relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1691161372406-4c65ac71ccb0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb3Jwb3JhdGUlMjBvZmZpY2UlMjBidWlsZGluZ3xlbnwxfHx8fDE3NjQ5Mzg1NzN8MA&ixlib=rb-4.1.0&q=80&w=1080')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f1729]/95 via-[#0f1729]/90 to-[#1a2332]/95"></div>
      </div>

      {/* Animated Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-20 left-20 w-72 h-72 bg-yellow-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* ✅ BACK TO BIOMETRIC BUTTON - TOP LEFT - NO BORDER, LARGER */}
      <button
        onClick={onBackToBiometric}
        className="absolute top-8 left-8 z-20 flex items-center gap-2 hover:opacity-80 transition-opacity group text-[24px]"
      >
        <ArrowLeft className="w-4 h-4 text-[#99a1af] group-hover:-translate-x-1 transition-transform" />
        <span className="text-[#99a1af] text-base font-['Arimo',sans-serif]">Back to Biometric</span>
      </button>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full px-4 py-12">
        {/* Company Logo & Title */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center mb-4">  
            <img 
              src="https://i.imgur.com/GWkCSPH.png"
              alt="Fast Services Corporation Logo"
              className="w-16 h-16 object-contain"
            />
          </div>
          <h1 className="text-4xl mb-2 bg-gradient-to-r from-white via-yellow-200 to-yellow-500 bg-clip-text text-transparent">
            Fast Services Corporation
          </h1>
          <p className="text-lg text-gray-300 mb-3">
            Meycauayan Branch
          </p>
          <div className="inline-block px-4 py-1.5 bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border border-yellow-500/30 rounded-full">
            <p className="text-yellow-400 text-sm">
              LAN-Based Automated Payroll & Workforce Scheduling System
            </p>
          </div>
        </div>

        {/* Page Title */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-white mb-2">Select Your Role</h2>
          <p className="text-gray-400 text-base">Choose your role to access the system</p>
        </div>

        {/* Role Cards Grid - 2x2 Layout */}
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-6 px-4 mb-8">
          {roles.map((role) => {
            const IconComponent = role.icon;
            return (
              <button
                key={role.id}
                onClick={() => onSelectRole(role.id)}
                className="bg-[#1e293b] border border-[#334155] rounded-xl p-6 transition-all hover:border-[#475569] hover:bg-[#243044] group text-left"
              >
                {/* Icon in colored box */}
                <div className={`w-12 h-12 ${role.iconBg} rounded-lg flex items-center justify-center mb-4`}>
                  <IconComponent className={`w-6 h-6 ${role.iconColor}`} />
                </div>

                {/* Role Name */}
                <h3 className="text-xl font-semibold text-white mb-2">{role.name}</h3>

                {/* Description */}
                <p className="text-gray-400 text-sm leading-relaxed mb-4">
                  {role.description}
                </p>

                {/* Select Link */}
                <div className="flex items-center gap-1 text-[#64748b] group-hover:text-white transition-colors">
                  <span className="text-sm">Select</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Instructions */}
        <div className="text-center">
          <p className="text-gray-500 text-sm">
            Select your role to proceed to the login page
          </p>
        </div>
      </div>
    </div>
  );
}

export default RoleSelectionPage;
