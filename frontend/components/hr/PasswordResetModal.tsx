import { useState } from 'react';
import { X, Key, Eye, EyeOff, Check } from 'lucide-react';
import { toast } from 'sonner';

interface PasswordResetModalProps {
  employeeName: string;
  employeeId: string;
  onClose: () => void;
  onSuccess: (newPassword: string) => void;
}

function PasswordResetModal({ 
  employeeName, 
  employeeId, 
  onClose, 
  onSuccess 
}: PasswordResetModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password validation
  const passwordRequirements = {
    minLength: newPassword.length >= 8,
    hasLowerCase: /[a-z]/.test(newPassword),
  };

  const isPasswordValid = Object.values(passwordRequirements).every(req => req);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;

  const handleReset = () => {
    if (!isPasswordValid) {
      toast.error('Invalid Password', {
        description: 'Password does not meet all requirements.'
      });
      return;
    }

    if (!passwordsMatch) {
      toast.error('Password Mismatch', {
        description: 'Passwords do not match.'
      });
      return;
    }

    onSuccess(newPassword);
    toast.success('Password Reset!', {
      description: `Password for ${employeeName} has been updated successfully.`
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
      <div className="bg-[#1a2332] border border-gray-700 rounded-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="text-white mb-1">Reset Password</h3>
            <p className="text-gray-400 text-sm">
              {employeeName} - {employeeId}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* New Password Input */}
          <div>
            <label className="text-gray-400 text-sm mb-2 block">
              Enter New Password
              <span className="text-red-400 ml-1">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white pr-12"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input */}
          <div>
            <label className="text-gray-400 text-sm mb-2 block">
              Confirm New Password
              <span className="text-red-400 ml-1">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white pr-12"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Password Requirements */}
          <div className="p-4 bg-gray-800/50 border border-gray-600 rounded-lg">
            <h5 className="text-gray-400 text-sm mb-3">Password Requirements:</h5>
            <div className="space-y-2">
              <div className={`flex items-center gap-2 text-xs ${
                passwordRequirements.minLength ? 'text-green-400' : 'text-gray-400'
              }`}>
                <Check className={`w-4 h-4 ${
                  passwordRequirements.minLength ? 'opacity-100' : 'opacity-30'
                }`} />
                At least 8 characters
              </div>
              <div className={`flex items-center gap-2 text-xs ${
                passwordRequirements.hasLowerCase ? 'text-green-400' : 'text-gray-400'
              }`}>
                <Check className={`w-4 h-4 ${
                  passwordRequirements.hasLowerCase ? 'opacity-100' : 'opacity-30'
                }`} />
                At least one lowercase letter
              </div>
            </div>
          </div>

          {/* Password Match Indicator */}
          {confirmPassword.length > 0 && (
            <div className={`p-3 rounded-lg border ${
              passwordsMatch 
                ? 'bg-green-500/10 border-green-500/30 text-green-400' 
                : 'bg-red-500/10 border-red-500/30 text-red-400'
            }`}>
              <p className="text-xs">
                {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-700">
          <button
            onClick={handleReset}
            disabled={!isPasswordValid || !passwordsMatch}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all duration-300 ${
              isPasswordValid && passwordsMatch
                ? 'bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white'
                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Key className="w-5 h-5" />
            Reset Password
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

export default PasswordResetModal;
