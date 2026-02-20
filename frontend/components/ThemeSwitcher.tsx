import { useState, useEffect } from 'react';
import { Palette } from 'lucide-react';
import { toast } from 'sonner';

function ThemeSwitcher() {
  const [currentTheme, setCurrentTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMonochrome, setIsMonochrome] = useState(false);

  useEffect(() => {
    // Check if current theme is monochrome
    const theme = localStorage.getItem('theme') || 'dark';
    setIsMonochrome(theme === 'monochrome');
    setCurrentTheme(theme);
  }, []);

  useEffect(() => {
    // Update monochrome state when currentTheme changes
    setIsMonochrome(currentTheme === 'monochrome');
  }, [currentTheme]);

  const themes = [
    {
      id: 'dark',
      name: 'Dark Navy',
      description: 'Professional navy blue',
      gradient: 'from-[#1a1d2e] to-[#252837]',
    },
    {
      id: 'semi-lighter',
      name: 'Semi-Lighter',
      description: 'Lighter navy variation',
      gradient: 'from-[#252837] to-[#353948]',
    },
    {
      id: 'monochrome',
      name: 'Monochrome',
      description: 'Pure grayscale',
      gradient: 'from-[#0a0a0a] to-[#2e2e2e]',
    }
  ];

  const switchTheme = (themeId: string) => {
    setCurrentTheme(themeId);
    setIsMonochrome(themeId === 'monochrome');
    localStorage.setItem('theme', themeId);
    
    // Remove all theme classes
    document.documentElement.classList.remove('dark', 'semi-lighter', 'monochrome');
    
    // Add selected theme class
    document.documentElement.classList.add(themeId);
    
    const themeName = themes.find(t => t.id === themeId)?.name || themeId;
    toast.success('Theme Changed!', { 
      description: `${themeName} theme applied` 
    });
    
    setShowDropdown(false);
    
    // NO RELOAD - Just apply the theme class!
    // Theme will change instantly via CSS variables
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors border ${
          isMonochrome
            ? 'bg-[#2e2e2e] border-[#404040] hover:border-[#606060]'
            : 'bg-card border-border hover:border-primary'
        }`}
        title="Change Theme"
      >
        <Palette className={`w-5 h-5 ${isMonochrome ? 'text-gray-400' : 'text-muted-foreground'}`} />
        <span className={`text-sm hidden md:inline ${isMonochrome ? 'text-gray-400' : 'text-muted-foreground'}`}>
          Theme
        </span>
      </button>

      {showDropdown && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowDropdown(false)}
          />
          
          {/* Dropdown */}
          <div className={`absolute right-0 mt-2 w-72 rounded-xl shadow-2xl z-50 p-3 space-y-2 border ${
            isMonochrome
              ? 'bg-[#333333] border-[#404040]'
              : 'bg-card border-border'
          }`}>
            <div className={`px-2 py-1 border-b mb-2 ${
              isMonochrome ? 'border-[#404040]' : 'border-border'
            }`}>
              <p className={`text-sm font-medium ${isMonochrome ? 'text-white' : 'text-foreground'}`}>
                Select Theme
              </p>
              <p className={`text-xs ${isMonochrome ? 'text-gray-400' : 'text-muted-foreground'}`}>
                Choose your preferred theme
              </p>
            </div>

            {themes.map((theme) => (
              <button
                key={theme.id}
                onClick={() => switchTheme(theme.id)}
                className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                  currentTheme === theme.id
                    ? isMonochrome || theme.id === 'monochrome'
                      ? 'border-white bg-white/10'
                      : 'border-[#4fc3a1] bg-[#4fc3a1]/10'
                    : isMonochrome
                      ? 'border-transparent hover:border-[#404040] hover:bg-[#2a2a2a]'
                      : 'border-transparent hover:border-[#3a3f51] hover:bg-[#2c3345]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Theme Preview */}
                  <div 
                    className={`w-12 h-12 rounded-lg bg-gradient-to-br ${theme.gradient} border flex-shrink-0 ${
                      theme.id === 'dark' ? 'border-[#3a3f51]' :
                      theme.id === 'semi-lighter' ? 'border-[#404556]' :
                      'border-[#404040]'
                    }`}
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className={`text-sm font-medium ${
                        isMonochrome ? 'text-white' : 'text-white'
                      }`}>
                        {theme.name}
                      </h4>
                      
                      {currentTheme === theme.id && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          isMonochrome || theme.id === 'monochrome'
                            ? 'bg-white/20 text-white' 
                            : 'bg-[#4fc3a1]/20 text-[#4fc3a1]'
                        }`}>
                          Active
                        </span>
                      )}
                    </div>
                    <p className={`text-xs ${isMonochrome ? 'text-gray-400' : 'text-gray-400'}`}>
                      {theme.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}

            <div className={`mt-3 pt-2 border-t ${isMonochrome ? 'border-[#404040]' : 'border-border'}`}>
              <p className={`text-xs px-2 ${isMonochrome ? 'text-gray-500' : 'text-muted-foreground'}`}>
                💡 Theme changes apply immediately
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ThemeSwitcher;