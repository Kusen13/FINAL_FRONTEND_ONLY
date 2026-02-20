import { ReactNode, useState, useEffect } from 'react';
import { LogOut, Bell, ChevronLeft, ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { User } from '../App';
import ThemeSwitcher from './ThemeSwitcher';

interface DashboardLayoutProps {
  user: User;
  onLogout: () => void;
  navigation: Array<{
    id: string;
    label: string;
    icon: ReactNode;
    badge?: number;
    isHeader?: boolean;
    isCollapsible?: boolean; // ✅ NEW: Mark collapsible sections
    children?: string[]; // ✅ NEW: Child item IDs for collapsible sections
  }>;
  activeNav: string;
  onNavClick: (id: string) => void;
  children: ReactNode;
}

function DashboardLayout({
  user,
  onLogout,
  navigation,
  activeNav,
  onNavClick,
  children,
}: DashboardLayoutProps) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    'my-profile-header': true, // ✅ Collapsed by default
    'hr-dashboard-header': true, // ✅ HR Dashboard collapsed by default
    'accounting-dashboard-header': true, // ✅ Accounting Dashboard collapsed by default
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // ✅ NEW: Sidebar collapse state
  const [currentUser, setCurrentUser] = useState(user); // ✅ Local state for real-time updates

  // ✅ UPDATE LOCAL USER STATE WHEN PROP CHANGES
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  // ✅ LISTEN FOR EMPLOYEE DATA UPDATES (Real-time refresh of user info)
  useEffect(() => {
    const handleEmployeeDataUpdate = (e: any) => {
      console.log('🔄 Employee data updated in DashboardLayout - refreshing user info...', e.detail);
      
      // Reload user from localStorage
      const storedUser = localStorage.getItem('currentUser');
      if (storedUser) {
        const updatedUser = JSON.parse(storedUser);
        setCurrentUser(updatedUser);
        console.log('✅ User info refreshed in sidebar:', updatedUser.fullName || updatedUser.name);
      }
    };

    window.addEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
    return () => window.removeEventListener('employeeDataUpdated', handleEmployeeDataUpdate);
  }, []);

  const handleLogout = () => {
    onLogout();
  };

  const toggleSection = (sectionId: string) => {
    setCollapsedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(prev => !prev);
  };

  return (
    <div className="min-h-screen bg-background flex relative">
      {/* ✅ SIDEBAR with Icon-Only Collapse Mode */}
      <aside 
        className={`bg-sidebar flex-shrink-0 h-screen sticky top-0 border-r border-sidebar-border transition-all duration-500 ease-in-out ${
          isSidebarOpen ? 'w-[280px]' : 'w-[70px]'
        }`}
      >
        <div className="h-full flex flex-col">
          {/* Company Header - Clickable Logo to Toggle */}
          <div className={`p-6 pb-4 border-b border-sidebar-border transition-all duration-500 ${
            isSidebarOpen ? 'px-6' : 'px-3'
          }`}>
            <div className="flex items-start justify-between mb-3">
              <button
                onClick={toggleSidebar}
                className={`flex items-center gap-3 hover:opacity-80 transition-all duration-300 ${
                  isSidebarOpen ? '' : 'justify-center w-full'
                }`}
                aria-label={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <img 
                    src="https://i.imgur.com/GWkCSPH.png"
                    alt="Fast Services Corporation Logo"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                {isSidebarOpen && (
                  <div className="transition-all duration-500 overflow-hidden">
                    <h2 className="text-sidebar-foreground tracking-wide uppercase leading-tight whitespace-nowrap text-[12px]">FAST SERVICES</h2>
                    <p className="text-primary text-[10px] uppercase tracking-wide whitespace-nowrap">CORPORATION</p>
                  </div>
                )}
              </button>
            </div>
            {isSidebarOpen && (
              <p className="text-muted-foreground text-[13px] transition-all duration-300 overflow-hidden">
                Payroll & Workforce System
              </p>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-5 overflow-y-auto overflow-x-hidden">
            <div className="space-y-1">
              {navigation.map((item, index) => {
                // ✅ RENDER DIVIDER
                if (item.id === 'divider') {
                  return (
                    <div key={item.id} className="h-px bg-sidebar-border my-4 mx-2" />
                  );
                }
                
                // ✅ RENDER COLLAPSIBLE SECTION HEADER
                if (item.isHeader) {
                  if (!isSidebarOpen) return null; // Hide headers when collapsed
                  
                  const isCollapsed = collapsedSections[item.id];
                  
                  return (
                    <button
                      key={item.id}
                      onClick={() => toggleSection(item.id)}
                      className="w-full flex items-center justify-between px-3 py-2.5 mt-2 rounded-lg hover:bg-sidebar-accent/30 transition-colors group"
                    >
                      <div className="flex items-center gap-2">
                        {/* ✅ REMOVED: White icon (emoji is in label) */}
                        <p className="text-sm text-muted-foreground uppercase tracking-wider font-semibold group-hover:text-sidebar-foreground transition-colors text-[14px]">
                          {item.label}
                        </p>
                      </div>
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-sidebar-foreground transition-colors" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:text-sidebar-foreground transition-colors" />
                      )}
                    </button>
                  );
                }
                
                // ✅ CHECK IF THIS ITEM BELONGS TO A COLLAPSED SECTION
                const isChildOfEmployeeProfile = item.id.startsWith('my-');
                const isEmployeeProfileCollapsed = collapsedSections['my-profile-header'];
                
                const isChildOfHRDashboard = item.id.startsWith('hr-');
                const isHRDashboardCollapsed = collapsedSections['hr-dashboard-header'];
                
                const isChildOfAccountingDashboard = item.id.startsWith('acc-');
                const isAccountingDashboardCollapsed = collapsedSections['accounting-dashboard-header'];
                
                // Hide items that belong to collapsed sections (only when sidebar is open)
                if (isSidebarOpen) {
                  if (isChildOfEmployeeProfile && isEmployeeProfileCollapsed) {
                    return null;
                  }
                  
                  if (isChildOfHRDashboard && isHRDashboardCollapsed) {
                    return null;
                  }
                  
                  if (isChildOfAccountingDashboard && isAccountingDashboardCollapsed) {
                    return null;
                  }
                }
                
                // ✅ RENDER NORMAL MENU ITEM (Icon or Full)
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (!isSidebarOpen) {
                        setIsSidebarOpen(true); // Expand sidebar when clicking icon
                      }
                      onNavClick(item.id);
                    }}
                    className={`w-full flex items-center rounded-lg transition-all duration-200 group relative ${
                      isSidebarOpen ? 'gap-3 px-3 py-2.5' : 'justify-center p-3'
                    } ${
                      activeNav === item.id
                        ? 'bg-sidebar-accent text-sidebar-foreground'
                        : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                    }`}
                    title={!isSidebarOpen ? item.label : undefined}
                  >
                    {activeNav === item.id && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full" />
                    )}
                    {/* ✅ CONDITIONALLY HIDE white icon for "Deductions Calculator" */}
                    {item.id !== 'acc-deductions-calculator' && item.id !== 'deductions-calculator' && (
                      <span className={`flex-shrink-0 w-5 h-5 flex items-center justify-center relative ${
                        activeNav === item.id ? 'text-primary' : 'text-muted-foreground group-hover:text-sidebar-foreground'
                      }`}>
                        {item.icon}
                        {/* Badge indicator for collapsed sidebar */}
                        {!isSidebarOpen && item.badge !== undefined && item.badge > 0 && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center text-[9px] font-bold text-primary-foreground">
                            {item.badge}
                          </span>
                        )}
                      </span>
                    )}
                    {isSidebarOpen && (
                      <>
                        <span className="text-base flex-1 text-left whitespace-nowrap overflow-hidden transition-all duration-500 text-[16px]">
                          {item.label}
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="px-2 py-0.5 bg-primary text-primary-foreground text-xs rounded-full min-w-[20px] text-center">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* User Info & Logout */}
          <div className={`p-4 border-t border-sidebar-border space-y-2 transition-all duration-500 ${
            isSidebarOpen ? '' : 'px-3'
          }`}>
            {isSidebarOpen ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent">
                  <div className="w-9 h-9 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center text-primary-foreground text-sm flex-shrink-0">
                    {currentUser?.fullName?.charAt(0) || currentUser?.name?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sidebar-foreground text-sm truncate">{currentUser?.fullName || currentUser?.name || 'User'}</p>
                    <p className="text-muted-foreground text-xs uppercase tracking-wide">{currentUser?.role || 'Employee'}</p>
                  </div>
                </div>
                
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-lg transition-colors text-base"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                {/* Icon-only user avatar */}
                <div className="flex justify-center p-2">
                  <div className="w-9 h-9 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center text-primary-foreground text-sm">
                    {currentUser?.fullName?.charAt(0) || currentUser?.name?.charAt(0) || 'U'}
                  </div>
                </div>
                
                {/* Icon-only logout */}
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="w-full flex justify-center p-3 text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* ✅ MAIN CONTENT - Smooth Full Width Transition */}
      <main className="flex-1 min-w-0 transition-all duration-500 ease-in-out">
        {/* Top Bar */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <h1 className="text-foreground uppercase tracking-wide text-sm">{currentUser?.role || 'Employee'} Dashboard</h1>
          </div>
          
          <div className="flex items-center gap-4">
            
            <div className="text-right">
              <p className="text-foreground text-xs text-[15px]">{currentUser?.employeeId || currentUser?.id || 'U000'}</p>
              
            </div>
            <ThemeSwitcher />
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6 lg:p-8 overflow-x-hidden min-h-screen bg-background">
          <div className="max-w-[1600px] mx-auto px-4">
            {children}
          </div>
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full">
            <h3 className="text-foreground text-lg mb-3">Confirm Logout</h3>
            <p className="text-muted-foreground text-sm mb-6">
              Are you sure you want to logout from the system?
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleLogout}
                className="flex-1 bg-destructive hover:bg-destructive/90 text-destructive-foreground py-2.5 px-4 rounded-lg transition-colors text-sm"
              >
                Yes, Logout
              </button>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 bg-muted hover:bg-muted/80 text-foreground py-2.5 px-4 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;