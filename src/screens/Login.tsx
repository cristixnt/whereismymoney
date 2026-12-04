import React, { useState, useEffect } from 'react';
import { Mail, Lock, ArrowRight, ArrowLeft, User, Check, Globe } from 'lucide-react';
import { Logo } from '../components/Logo';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { useLanguage } from '../context/LanguageContext';

export default function Login({ onLogin, onBack }: { onLogin: () => void, onBack: () => void }) {
  const { language, toggleLanguage, t } = useLanguage();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!supabase) {
      toast.error('Supabase is not configured. Using demo mode.');
      onLogin();
      return;
    }

    setLoading(true);

    try {
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }

      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
            }
          }
        });
        
        if (error) throw error;
        toast.success('Account created successfully!');
        onLogin();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        toast.success(t('login.welcomeBack'));
        onLogin();
      }
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface font-body flex flex-col justify-center items-center p-6 relative overflow-hidden">
      {/* Ambient Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-secondary/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        <div className="absolute -top-16 left-0 right-0 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors cursor-pointer">
            <ArrowLeft size={20} />
            <span className="font-label text-sm font-semibold tracking-wider uppercase">{t('profile.back')}</span>
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            className="h-9 px-3 rounded-full bg-surface-container-low/60 crystal-blur ghost-border flex items-center gap-1.5 text-slate-300 hover:text-white transition-all cursor-pointer font-label text-xs font-bold uppercase tracking-wider"
          >
            <Globe size={14} className="text-primary" />
            <span>{language.toUpperCase()}</span>
          </button>
        </div>

        <div className="flex justify-center mb-12">
          <Logo className="text-white border-white" textClassName="text-3xl md:text-4xl" />
        </div>

        <div className="bg-surface-variant/40 crystal-blur ghost-border rounded-2xl p-8 shadow-2xl">
          <h1 className="font-headline font-extrabold text-3xl text-white mb-2">
            {isSignUp ? t('login.createAccount') : t('login.welcomeBack')}
          </h1>
          <p className="text-on-surface-variant text-sm mb-8">
            {isSignUp ? t('login.signUpDesc') : t('login.signInDesc')}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isSignUp && (
              <div className="space-y-2">
                <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('profile.name')}</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className="text-on-surface-variant" size={18} />
                  </div>
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-surface-container-low text-white placeholder:text-on-surface-variant/50 rounded-lg py-3 pl-11 pr-4 outline-none focus:bg-surface-container-high focus:ring-1 focus:ring-primary transition-all duration-300"
                    placeholder="Alex Ledger"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('profile.email')}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="text-on-surface-variant" size={18} />
                </div>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-container-low text-white placeholder:text-on-surface-variant/50 rounded-lg py-3 pl-11 pr-4 outline-none focus:bg-surface-container-high focus:ring-1 focus:ring-primary transition-all duration-300"
                  placeholder="hello@example.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('login.password')}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="text-on-surface-variant" size={18} />
                </div>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-container-low text-white placeholder:text-on-surface-variant/50 rounded-lg py-3 pl-11 pr-4 outline-none focus:bg-surface-container-high focus:ring-1 focus:ring-primary transition-all duration-300"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer group">
                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all duration-300 ${rememberMe ? 'bg-primary border-primary' : 'border-outline-variant/50 group-hover:border-primary/50'}`}>
                  {rememberMe && <Check size={14} className="text-on-primary" />}
                </div>
                <input 
                  type="checkbox" 
                  className="hidden" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="text-sm text-on-surface-variant group-hover:text-white transition-colors">{t('login.rememberMe')}</span>
              </label>
              
              {!isSignUp && (
                <button type="button" className="text-sm text-primary font-bold hover:underline cursor-pointer">
                  {t('login.forgotPassword')}
                </button>
              )}
            </div>

            <div className="pt-4">
              <button 
                type="submit" 
                disabled={loading}
                className="w-full py-4 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-headline font-extrabold text-lg tracking-tight shadow-[0_8px_24px_-8px_rgba(159,167,255,0.5)] hover:scale-[1.02] active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:scale-100 cursor-pointer"
              >
                {loading ? t('login.processing') : (isSignUp ? t('login.createAccount') : t('login.signInBtn'))} {!loading && <ArrowRight size={20} />}
              </button>
            </div>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-on-surface-variant">
              {isSignUp ? t('login.alreadyHaveAccount') : t('login.dontHaveAccount')}{' '}
              <button 
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-primary font-bold hover:underline cursor-pointer"
              >
                {isSignUp ? t('login.signInBtn') : t('login.createOne')}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
