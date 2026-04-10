import React, { useState, useEffect } from 'react';
import { User, Bell, LayoutDashboard, PlusCircle, PieChart, Repeat } from 'lucide-react';
import { Logo } from './Logo';

export default function Layout({ children, currentTab, setCurrentTab }: any) {
  const hideBottomNav = currentTab === 'profile';
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    // Initial load
    setAvatar(localStorage.getItem('user_avatar'));

    // Listen for updates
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

      {/* Top Bar */}
      <header className="fixed top-0 w-full z-50 bg-slate-950/40 crystal-blur flex justify-between items-center px-6 py-4 shadow-[0_8px_32px_0_rgba(99,102,241,0.08)]">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentTab('profile')}
            className="w-10 h-10 rounded-full bg-surface-bright flex items-center justify-center overflow-hidden ghost-border hover:ring-2 hover:ring-primary/50 transition-all cursor-pointer shrink-0"
          >
            {avatar ? (
              <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="text-primary" size={24} />
            )}
          </button>
          <Logo className="text-white border-white" textClassName="text-lg md:text-xl" />
        </div>
        <button className="hover:opacity-80 transition-opacity active:scale-95 duration-200">
          <Bell className="text-slate-400" size={24} />
        </button>
      </header>

      <main className="relative z-10 pt-28 px-6 max-w-7xl mx-auto">
        {children}
      </main>

      {/* Bottom Nav */}
      {!hideBottomNav && (
        <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-6 pt-3 bg-slate-950/40 crystal-blur z-50 rounded-t-[2.5rem] border-t border-white/5 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
          {[
            { id: 'home', icon: LayoutDashboard, label: 'Home' },
            { id: 'add', icon: PlusCircle, label: 'Add' },
            { id: 'budgets', icon: PieChart, label: 'Budgets' },
            { id: 'bills', icon: Repeat, label: 'Bills' },
          ].map((item) => {
            const isActive = currentTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`flex flex-col items-center justify-center px-4 py-2 transition-colors active:scale-90 duration-300 ease-out ${
                  isActive ? 'text-indigo-300 bg-indigo-500/10 rounded-2xl ring-1 ring-white/10' : 'text-slate-500 hover:text-indigo-200'
                }`}
              >
                <Icon size={24} />
                <span className="font-body text-[10px] font-semibold uppercase tracking-widest mt-1">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
