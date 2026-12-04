import React, { createContext, useContext, useState, useEffect } from 'react';

interface PrivacyContextType {
  isPrivacyMode: boolean;
  togglePrivacyMode: () => void;
}

const PrivacyContext = createContext<PrivacyContextType>({
  isPrivacyMode: false,
  togglePrivacyMode: () => {},
});

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(() => {
    return localStorage.getItem('privacy_mode') === 'true';
  });

  useEffect(() => {
    const handleStorage = () => {
      setIsPrivacyMode(localStorage.getItem('privacy_mode') === 'true');
    };
    window.addEventListener('privacyModeChanged', handleStorage);
    return () => window.removeEventListener('privacyModeChanged', handleStorage);
  }, []);

  const togglePrivacyMode = () => {
    const next = !isPrivacyMode;
    localStorage.setItem('privacy_mode', String(next));
    setIsPrivacyMode(next);
    window.dispatchEvent(new Event('privacyModeChanged'));
  };

  return (
    <PrivacyContext.Provider value={{ isPrivacyMode, togglePrivacyMode }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
