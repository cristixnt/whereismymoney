import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, Globe } from 'lucide-react';
import { Logo } from './Logo';
import FloatingDock from './FloatingDock';
import NotificationsPopover from './NotificationsPopover';
import { usePrivacy } from '../context/PrivacyContext';
import { useLanguage } from '../context/LanguageContext';

export default function Layout({ children, currentTab, setCurrentTab }: any) {
  const [avatar, setAvatar] = useState<string | null>(null);
  const { isPrivacyMode, togglePrivacyMode } = usePrivacy();
  const { language, toggleLanguage, t } = useLanguage();

  useEffect(() => {
    setAvatar(localStorage.getItem('user_avatar'));

    const handleAvatarUpdate = () => {
      setAvatar(localStorage.getItem('user_avatar'));
    };

    window.addEventListener('avatarUpdated', handleAvatarUpdate);
    return () => window.removeEventListener('avatarUpdated', handleAvatarUpdate);
  }, []);

  return (
    <div className="min-h-screen bg-background text-on-surface font-body selection:bg-primary/30 pb-32">
      {/* Ambient Glows */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-5%] right-[-5%] w-[40%] h-[40%] bg-secondary/10 rounded-full blur-[100px]"></div>
      </div>

      {/* Top Bar - Transparent background to blend with app background */}
      <header className="fixed top-0 w-full z-40 bg-transparent flex justify-between items-center px-6 py-4 pointer-events-none">
        <button
          type="button"
          onClick={() => setCurrentTab('home')}
          title={t('header.goHome')}
          className="pointer-events-auto hover:scale-[1.02] active:scale-95 transition-transform duration-200 cursor-pointer focus:outline-none"
        >
          <Logo className="text-white border-white bg-slate-950/30 crystal-blur" textClassName="text-lg md:text-xl" />
        </button>

        {/* Right Controls: Language, Privacy, Alert Center & Profile */}
        <div className="flex items-center gap-2.5 pointer-events-auto">
          {/* Language Toggle (ES / EN) */}
          <button
            type="button"
            onClick={toggleLanguage}
            title={t('header.langToggle')}
            className="h-10 px-3 rounded-full bg-surface-container-low/60 crystal-blur ghost-border flex items-center gap-1.5 text-slate-300 hover:bg-surface-container-high hover:text-white transition-all active:scale-95 duration-200 cursor-pointer font-label text-xs font-bold uppercase tracking-wider"
          >
            <Globe size={15} className="text-primary" />
            <span>{language.toUpperCase()}</span>
          </button>

          {/* Privacy Mode Toggle */}
          <button
            type="button"
            onClick={togglePrivacyMode}
            title={isPrivacyMode ? t('header.privacyShow') : t('header.privacyHide')}
            className={`w-10 h-10 rounded-full crystal-blur ghost-border flex items-center justify-center transition-all active:scale-95 duration-200 cursor-pointer ${
              isPrivacyMode
                ? 'bg-primary/20 text-primary ring-1 ring-primary/40'
                : 'bg-surface-container-low/60 text-slate-300 hover:bg-surface-container-high hover:text-white'
            }`}
          >
            {isPrivacyMode ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>

          {/* Alert Center */}
          <NotificationsPopover currentTab={currentTab} setCurrentTab={setCurrentTab} />

          {/* Profile Button */}
          <button
            type="button"
            onClick={() => setCurrentTab('profile')}
            title={t('header.profile')}
            className={`w-10 h-10 rounded-full bg-surface-bright flex items-center justify-center overflow-hidden ghost-border transition-all active:scale-95 duration-200 cursor-pointer shrink-0 ${
              currentTab === 'profile'
                ? 'ring-2 ring-primary shadow-[0_0_16px_rgba(159,167,255,0.4)]'
                : 'hover:ring-2 hover:ring-primary/50'
            }`}
          >
            {avatar ? (
              <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="text-primary" size={20} />
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 pt-24 px-6 max-w-7xl mx-auto">
        {children}
      </main>

      {/* Movable & Semi-Hidable Floating Dock Navigation */}
      <FloatingDock
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
      />
    </div>
  );
}
