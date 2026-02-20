import { useState, useEffect } from 'react';
import { X, Fingerprint, CheckCircle, Loader } from 'lucide-react';
import { toast } from 'sonner';

interface BiometricScanModalProps {
  employeeName: string;
  employeeId: string;
  currentFingerprint?: string;
  onClose: () => void;
  onSuccess: (fingerData: { finger: string; enrolled: boolean }) => void;
}

function BiometricScanModal({ 
  employeeName, 
  employeeId, 
  currentFingerprint,
  onClose, 
  onSuccess 
}: BiometricScanModalProps) {
  const [enrollmentStep, setEnrollmentStep] = useState<'idle' | 'scanning' | 'success'>('idle');
  const [scansCompleted, setScansCompleted] = useState(0);
  const [selectedFinger, setSelectedFinger] = useState<string>(currentFingerprint || 'right-index');
  const totalScansRequired = 3;

  const fingerOptions = [
    { value: 'right-thumb', label: 'Right Thumb' },
    { value: 'right-index', label: 'Right Index' },
    { value: 'right-middle', label: 'Right Middle' },
    { value: 'right-ring', label: 'Right Ring' },
    { value: 'right-pinky', label: 'Right Pinky' },
    { value: 'left-thumb', label: 'Left Thumb' },
    { value: 'left-index', label: 'Left Index' },
    { value: 'left-middle', label: 'Left Middle' },
    { value: 'left-ring', label: 'Left Ring' },
    { value: 'left-pinky', label: 'Left Pinky' },
  ];

  // ✅ SIMULATE FINGERPRINT ENROLLMENT
  const startBiometricEnrollment = () => {
    setEnrollmentStep('scanning');
    setScansCompleted(0);

    let currentScan = 0;
    const scanInterval = setInterval(() => {
      currentScan++;
      setScansCompleted(currentScan);

      if (currentScan >= totalScansRequired) {
        clearInterval(scanInterval);
        setEnrollmentStep('success');
        
        setTimeout(() => {
          onSuccess({
            finger: selectedFinger,
            enrolled: true
          });
          
          toast.success('Biometric Enrolled!', {
            description: `${employeeName}'s ${fingerOptions.find(f => f.value === selectedFinger)?.label} fingerprint has been registered.`
          });
          
          onClose();
        }, 1500);
      }
    }, 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
      <div className="bg-[#1a2332] border border-gray-700 rounded-2xl w-full max-w-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="text-white mb-1">Biometric Enrollment</h3>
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
          {/* Current Fingerprint Display */}
          {currentFingerprint && (
            <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <h5 className="text-blue-400 text-sm mb-2 flex items-center gap-2">
                <Fingerprint className="w-4 h-4" />
                Currently Registered Fingerprint
              </h5>
              <p className="text-white">
                {fingerOptions.find(f => f.value === currentFingerprint)?.label || 'Unknown'}
              </p>
            </div>
          )}

          {/* Finger Selection */}
          {enrollmentStep === 'idle' && (
            <div>
              <label className="text-gray-400 text-sm mb-2 block">
                Select Finger to Register/Update
              </label>
              <select
                value={selectedFinger}
                onChange={(e) => setSelectedFinger(e.target.value)}
                className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white"
              >
                {fingerOptions.map((finger) => (
                  <option key={finger.value} value={finger.value}>
                    {finger.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Biometric Scanner */}
          <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-2 border-blue-500/30 rounded-xl p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              {/* Fingerprint Icon with Animation */}
              <div className="relative">
                <div className={`w-32 h-32 bg-blue-500/20 rounded-full flex items-center justify-center ${
                  enrollmentStep === 'scanning' ? 'animate-pulse' : ''
                }`}>
                  {enrollmentStep === 'success' ? (
                    <CheckCircle className="w-16 h-16 text-green-400" />
                  ) : enrollmentStep === 'scanning' ? (
                    <Loader className="w-16 h-16 text-blue-400 animate-spin" />
                  ) : (
                    <Fingerprint className="w-16 h-16 text-blue-400" />
                  )}
                </div>
                
                {/* Scanning Ring Animation */}
                {enrollmentStep === 'scanning' && (
                  <div className="absolute inset-0 border-4 border-blue-500 rounded-full animate-ping opacity-75"></div>
                )}
              </div>

              {/* Status Text */}
              <div>
                <h4 className="text-white text-lg mb-2">
                  {enrollmentStep === 'idle' && 'Ready to Scan'}
                  {enrollmentStep === 'scanning' && 'Scanning...'}
                  {enrollmentStep === 'success' && 'Enrollment Complete!'}
                </h4>
                <p className="text-gray-400 text-sm">
                  {enrollmentStep === 'idle' && 'Click "Start Scanning" to begin fingerprint enrollment'}
                  {enrollmentStep === 'scanning' && `Scan ${scansCompleted} of ${totalScansRequired} completed`}
                  {enrollmentStep === 'success' && 'Fingerprint successfully registered'}
                </p>
              </div>

              {/* Progress Bar */}
              {enrollmentStep === 'scanning' && (
                <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-full transition-all duration-500"
                    style={{ width: `${(scansCompleted / totalScansRequired) * 100}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Instructions */}
          {enrollmentStep === 'idle' && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <h5 className="text-yellow-400 text-sm mb-2">📋 Instructions</h5>
              <ul className="text-gray-300 text-xs space-y-1 list-disc list-inside">
                <li>Ensure the fingerprint scanner device is connected</li>
                <li>Place your finger flat on the scanner surface</li>
                <li>Keep your finger still during scanning</li>
                <li>The system will scan {totalScansRequired} times for accuracy</li>
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-700">
          {enrollmentStep === 'idle' ? (
            <>
              <button
                onClick={startBiometricEnrollment}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white py-3 rounded-lg transition-all duration-300"
              >
                <Fingerprint className="w-5 h-5" />
                Start Scanning
              </button>
              <button
                onClick={onClose}
                className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </>
          ) : enrollmentStep === 'scanning' ? (
            <button
              disabled
              className="flex-1 py-3 bg-gray-700 text-gray-400 rounded-lg cursor-not-allowed"
            >
              Scanning in progress...
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default BiometricScanModal;
