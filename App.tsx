import React, { useEffect, useState } from 'react';
import { getUserProfile, saveUserProfile, getAppSettings, clearShiftData, wipeAllData } from './services/storage';
import { UserProfile } from './types';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeScreen } from './components/HomeScreen';
import { NotificationManager } from './components/NotificationManager';
import { Loader2 } from 'lucide-react';
import { useDraggableScroll } from './hooks/useDraggableScroll';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // We use this state just to force re-render when theme changes
  const [themeTick, setThemeTick] = useState(0);

  // Hook for drag scrolling
  const { ref, events } = useDraggableScroll();

  // Function to apply theme to HTML element
  const applyTheme = () => {
    const settings = getAppSettings();
    const theme = settings.theme;
    
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      // System preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const checkData = () => {
    const storedUser = getUserProfile();
    if (storedUser) setUser(storedUser);
    setLoading(false);
  };

  useEffect(() => {
    // Apply Theme initially
    applyTheme();

    // Listen for Settings Changes (Custom Event from storage.ts)
    const handleSettingsChange = () => {
        applyTheme();
        setThemeTick(prev => prev + 1);
    };

    window.addEventListener('storage-settings-changed', handleSettingsChange);
    
    // Listen for system theme changes if mode is 'system'
    const systemThemeListener = (e: MediaQueryListEvent) => {
        const settings = getAppSettings();
        if (settings.theme === 'system') {
            if (e.matches) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        }
    };
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', systemThemeListener);

    // Initial load
    const timer = setTimeout(checkData, 500);
    
    return () => {
        clearTimeout(timer);
        window.removeEventListener('storage-settings-changed', handleSettingsChange);
        mediaQuery.removeEventListener('change', systemThemeListener);
    };
  }, []);

  const handleOnboardingComplete = (profile: UserProfile) => {
    saveUserProfile(profile);
    setUser(profile);
  };

  const handleResetShift = () => {
    clearShiftData();
    window.location.reload(); 
  };

  const handleFullReset = () => {
    wipeAllData();
    // Force reload to ensure a completely clean state for Onboarding
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div 
        key={themeTick} 
        className="bg-slate-900 text-white h-screen font-sans transition-colors duration-300 overflow-y-auto hide-scrollbar"
        ref={ref}
        {...events}
    >
      <NotificationManager />
      
      {!user ? (
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      ) : (
        <HomeScreen 
          user={user} 
          onResetShift={handleResetShift}
          onFullReset={handleFullReset}
        />
      )}
    </div>
  );
};

export default App;