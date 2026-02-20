import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Fingerprint, User } from "lucide-react";
import svgPaths from "../imports/svg-hqgr636woz";

interface LoginPageProps {
  selectedRole: string;
  onBackToRoleSelection: () => void;
  onLoginSuccess: (username: string, password: string) => void;
}

function LoginPage({
  selectedRole,
  onBackToRoleSelection,
  onLoginSuccess,
}: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username && password) {
      onLoginSuccess(username, password);
    }
  };

  const handleDemoLogin = () => {
    // Auto-fill demo credentials based on selected role
    const demoCredentials = {
      employee: { username: "u004", password: "password123" },
      supervisor: { username: "u004", password: "password123" },
      hr: { username: "hr", password: "hr123" },
      accounting: { username: "accounting", password: "accounting123" },
      admin: { username: "admin", password: "admin123" },
    };

    const demo =
      demoCredentials[selectedRole as keyof typeof demoCredentials] ||
      demoCredentials.employee;
    setUsername(demo.username);
    setPassword(demo.password);
  };

  // Get role display info
  const getRoleInfo = () => {
    const roleMap: Record<
      string,
      { emoji: string; label: string; color: string }
    > = {
      employee: { emoji: "👤", label: "Employee Login", color: "#51a2ff" },
      supervisor: { emoji: "🛡️", label: "Supervisor Login", color: "#10b981" },
      hr: { emoji: "👥", label: "HR Login", color: "#8b5cf6" },
      accounting: { emoji: "🧮", label: "Accounting Login", color: "#f59e0b" },
      admin: { emoji: "⚙️", label: "Admin Login", color: "#ef4444" },
    };
    return roleMap[selectedRole] || roleMap.employee;
  };

  const roleInfo = getRoleInfo();

  return (
    <div className="bg-gradient-to-b from-[#0f1729] via-[#1a2332] via-50% to-[#0f1729] min-h-screen overflow-hidden relative w-full flex items-center justify-center">
      {/* Background Blur Elements */}
      <div className="absolute h-full left-0 overflow-hidden top-0 w-full pointer-events-none">
        <div className="absolute bg-[rgba(240,177,0,0.05)] blur-[64px] left-0 rounded-full size-[336px] top-0" />
        <div className="absolute bg-[rgba(43,127,255,0.05)] blur-[64px] right-0 rounded-full size-[336px] bottom-0" />
      </div>

      {/* Back to Role Selection Button */}
      <button
        onClick={onBackToRoleSelection}
        className="absolute flex gap-2 h-[21px] items-center left-[21px] top-[21px] z-10 hover:opacity-80 transition-opacity group"
      >
        <ArrowLeft
          className="w-[17.5px] h-[17.5px] text-[#99a1af] group-hover:-translate-x-1 transition-transform"
          strokeWidth={1.5}
        />
        <p className="font-['Arimo',sans-serif] font-normal leading-[21px] text-[#99a1af] text-[14px] text-center">
          Back to Role Selection
        </p>
      </button>

      {/* Main Content Container - Centered */}
      <div className="relative z-10 flex flex-col items-center gap-[28px] w-[392px] py-8">
        {/* Company Header */}
        <div className="flex flex-col items-center gap-[14px] w-full">
          {/* Logo */}
          <div className="size-[70px]">
            <img
              alt="Fast Services Corporation Logo"
              className="w-full h-full object-contain"
              src="/images/logo_fast.png"
            />
          </div>

          {/* Company Name */}
          <p className="font-['Arimo',sans-serif] font-normal leading-[21px] text-[#d1d5dc] text-[14px] text-center">
            Fast Services Corporation
          </p>

          {/* Branch */}
          <p className="font-['Arimo',sans-serif] font-normal leading-[17.5px] text-[#6a7282] text-[12.25px] text-center">
            Meycauayan Branch
          </p>
        </div>

        {/* Login Form Container */}
        <div className="bg-[#1a2332] relative rounded-[14px] w-full border border-[#364153] shadow-[0px_25px_50px_0px_rgba(0,0,0,0.25)] p-[28.89px]">
          {/* Role Badge */}
          <div className="flex items-center justify-center mb-[35px]">
            <div className="bg-[rgba(43,127,255,0.1)] flex gap-2 items-center px-[14.889px] py-[7.889px] rounded-full border border-[rgba(43,127,255,0.3)]">
              <p className="font-['Arimo',sans-serif] font-normal leading-[28px] text-[#f8f9fa] text-[21px]">
                {roleInfo.emoji}
              </p>
              <p
                className="font-['Arimo',sans-serif] font-normal leading-[21px] text-[14px]"
                style={{ color: roleInfo.color }}
              >
                {roleInfo.label}
              </p>
            </div>
          </div>

          {/* Fingerprint Icon */}
          <div className="flex justify-center mb-[21px]">
            <div className="relative w-[80px] h-[80px] flex items-center justify-center">
              {/* Outer Glow */}
              <div className="absolute inset-0 bg-[#F0B100]/20 rounded-full blur-2xl" />

              {/* Inner Glow Circle */}
              <div className="absolute inset-[12px] bg-[#F0B100]/15 rounded-full" />

              {/* Fingerprint Icon */}
              <Fingerprint
                className="w-[56px] h-[56px] text-[#F0B100] relative z-10"
                strokeWidth={2}
              />
            </div>
          </div>

          {/* Biometric Note */}
          <p className="font-['Arimo',sans-serif] font-normal leading-[17.5px] text-[#99a1af] text-[12.25px] text-center mb-[21px]">
            Fingerprint biometric authentication available on LAN
          </p>

          {/* Login Form */}
          <form
            onSubmit={handleLogin}
            className="flex flex-col gap-[14px] mb-[21px]"
          >
            {/* Username Field */}
            <div className="flex flex-col gap-2 w-full">
              <label className="font-['Arimo',sans-serif] font-normal leading-[17.5px] text-[#99a1af] text-[12.25px]">
                Username or Email
              </label>
              <div className="relative w-full h-[43.778px]">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username or email"
                  autoComplete="off"
                  name="username-field"
                  data-form-type="other"
                  className="w-full h-full bg-[#0f1729] border border-[#364153] rounded-[8.75px] pl-[35px] pr-[14px] py-[10.5px] text-[#f8f9fa] text-[14px] font-['Arimo',sans-serif] placeholder:text-[#6a7282] focus:outline-none focus:border-[#f0b100] transition-colors"
                />
                {/* User Icon */}
                <div className="absolute left-[10.5px] size-[17.5px] top-[13.14px] pointer-events-none">
                  <User
                    className="w-full h-full text-[#6A7282]"
                    strokeWidth={1.5}
                  />
                </div>
              </div>
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-2 w-full">
              <label className="font-['Arimo',sans-serif] font-normal leading-[17.5px] text-[#99a1af] text-[12.25px]">
                Password
              </label>
              <div className="relative w-full h-[43.778px]">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  name="password-field"
                  data-form-type="other"
                  className="w-full h-full bg-[#0f1729] border border-[#364153] rounded-[8.75px] pl-[35px] pr-[42px] py-[10.5px] text-[#f8f9fa] text-[14px] font-['Arimo',sans-serif] placeholder:text-[#6a7282] focus:outline-none focus:border-[#f0b100] transition-colors"
                />
                {/* Lock Icon */}
                <div className="absolute left-[10.5px] size-[17.5px] top-[13.14px] pointer-events-none">
                  <svg
                    className="block size-full"
                    fill="none"
                    preserveAspectRatio="none"
                    viewBox="0 0 17.5 17.5"
                  >
                    <g>
                      <path
                        d={svgPaths.p239ff450}
                        stroke="#6A7282"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.45833"
                      />
                      <path
                        d={svgPaths.p32d93100}
                        stroke="#6A7282"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.45833"
                      />
                    </g>
                  </svg>
                </div>
                {/* Toggle Password Visibility */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-[14px] top-[13.14px] size-[17.5px] flex items-center justify-center hover:opacity-70 transition-opacity"
                >
                  {showPassword ? (
                    <EyeOff
                      className="w-[17.5px] h-[17.5px] text-[#6a7282]"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <Eye
                      className="w-[17.5px] h-[17.5px] text-[#6a7282]"
                      strokeWidth={1.5}
                    />
                  )}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              className="bg-gradient-to-r from-[#f0b100] to-[#d08700] h-[42px] w-full rounded-[8.75px] hover:from-[#d08700] hover:to-[#b87000] transition-all mt-[7px]"
            >
              <p className="font-['Arimo',sans-serif] font-normal leading-[21px] text-[14px] text-center text-white">
                Login
              </p>
            </button>
          </form>

          {/* Demo Account Section */}
          <div className="bg-[rgba(43,127,255,0.1)] flex flex-col gap-2 px-[14.889px] pt-[14.889px] pb-[14.889px] rounded-[8.75px] border border-[rgba(43,127,255,0.3)]">
            <p className="font-['Arimo',sans-serif] font-normal leading-[17.5px] text-[#51a2ff] text-[12.25px]">
              Quick Demo Login:
            </p>
            <p className="font-['Arimo',sans-serif] font-normal leading-[14px] text-[#99a1af] text-[10.5px]">
              Click below to auto-fill demo credentials for{" "}
              {roleInfo.label.replace(" Login", "")}
            </p>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="bg-[rgba(43,127,255,0.2)] hover:bg-[rgba(43,127,255,0.3)] flex h-[31.5px] items-center justify-center py-2 rounded-[8.75px] w-full transition-colors"
            >
              <p className="font-['Arimo',sans-serif] font-normal leading-[17.5px] text-[#51a2ff] text-[12.25px] text-center">
                Use Demo Account
              </p>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="w-full">
          <p className="font-['Arimo',sans-serif] font-normal leading-[14px] text-[#6a7282] text-[10.5px] text-center">
            Secure LAN-Based Authentication System
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
