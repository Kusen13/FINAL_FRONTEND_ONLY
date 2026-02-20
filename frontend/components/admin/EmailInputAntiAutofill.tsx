import { useState, useEffect } from 'react';

interface EmailInputAntiAutofillProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  label?: string;
  className?: string;
}

/**
 * 🔒 ULTRA ANTI-AUTOFILL EMAIL INPUT COMPONENT
 * 
 * This component uses MULTIPLE advanced techniques to prevent browser autofill:
 * 1. Fake honeypot field (hidden, catches autofill)
 * 2. Readonly attribute removed on focus
 * 3. Random name attribute that changes on mount
 * 4. autocomplete="new-password" trick
 * 5. type="text" with inputMode="email" (provides email keyboard on mobile)
 * 6. data-form-type="other" hint
 */
export function EmailInputAntiAutofill({
  value,
  onChange,
  error,
  placeholder = 'user@fastservices.com',
  label = 'Email *',
  className = 'w-full bg-[#0f1729] border rounded-lg px-4 py-2 text-white focus:outline-none border-gray-700 focus:border-green-500'
}: EmailInputAntiAutofillProps) {
  const [fieldName, setFieldName] = useState('email');
  const [isReadOnly, setIsReadOnly] = useState(true);

  // Generate random field name on mount to prevent autofill
  useEffect(() => {
    setFieldName(`email-${Date.now()}-${Math.random().toString(36).substring(7)}`);
    
    // Remove readonly after a short delay (prevents autofill on page load)
    const timer = setTimeout(() => {
      setIsReadOnly(false);
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div>
      {/* HONEYPOT: Hidden fake email field to catch autofill */}
      <input
        type="email"
        name="email"
        autoComplete="email"
        tabIndex={-1}
        style={{
          position: 'absolute',
          opacity: 0,
          pointerEvents: 'none',
          width: 0,
          height: 0
        }}
        aria-hidden="true"
      />
      
      {label && (
        <label className="block text-sm text-gray-400 mb-2">{label}</label>
      )}
      
      <input
        type="text" // Use text instead of email to avoid autofill
        inputMode="email" // But show email keyboard on mobile
        value={value}
        onChange={(e) => onChange(e.target.value)}
        name={fieldName} // Random name prevents autofill
        autoComplete="new-password" // Trick browsers
        data-form-type="other" // Extra hint
        data-lpignore="true" // LastPass ignore
        data-1p-ignore="true" // 1Password ignore
        readOnly={isReadOnly} // Readonly on mount
        onFocus={() => setIsReadOnly(false)} // Remove readonly on focus
        className={error 
          ? className.replace('border-gray-700', 'border-red-500').replace('focus:border-green-500', 'focus:border-red-500')
          : className
        }
        placeholder={placeholder}
      />
      
      {error && (
        <p className="text-red-400 text-xs mt-1">⚠️ {error}</p>
      )}
    </div>
  );
}
