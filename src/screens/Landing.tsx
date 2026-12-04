import { ArrowRight, PieChart, Shield, Zap, Globe } from 'lucide-react';
import { Logo } from '../components/Logo';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

export default function Landing({ onLogin, onGetStarted }: { onLogin: () => void, onGetStarted: () => void }) {
  const { language, toggleLanguage, t } = useLanguage();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1,
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface font-body relative overflow-hidden selection:bg-primary/30">
      {/* Ambient Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-secondary/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Navbar */}
      <motion.nav 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 flex items-center justify-between px-6 py-6 max-w-7xl mx-auto"
      >
        <Logo className="text-white border-white" textClassName="text-xl md:text-2xl" />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleLanguage}
            className="h-9 px-3 rounded-full bg-surface-container-low/60 crystal-blur ghost-border flex items-center gap-1.5 text-slate-300 hover:text-white transition-all cursor-pointer font-label text-xs font-bold uppercase tracking-wider"
          >
            <Globe size={14} className="text-primary" />
            <span>{language.toUpperCase()}</span>
          </button>
          <button 
            onClick={onLogin}
            className="text-white font-bold text-sm hover:text-primary transition-colors px-4 py-2 cursor-pointer"
          >
            {t('landing.signIn')}
          </button>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-16 md:pt-24 pb-32 flex flex-col items-center text-center">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center w-full"
        >
          <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-variant/50 ghost-border mb-8">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
            <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">{t('landing.badge')}</span>
          </motion.div>
          
          <motion.h1 variants={itemVariants} className="font-headline font-extrabold text-5xl md:text-7xl lg:text-8xl text-white tracking-tighter leading-[1.1] mb-6 max-w-4xl">
            {t('landing.hero1')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary italic pr-2">{t('landing.heroHighlight')}</span>.
          </motion.h1>
          
          <motion.p variants={itemVariants} className="text-on-surface-variant text-lg md:text-xl max-w-2xl mb-12 leading-relaxed">
            {t('landing.heroDesc')}
          </motion.p>
          
          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <button 
              onClick={onGetStarted}
              className="px-8 py-4 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-headline font-extrabold text-lg tracking-tight shadow-[0_8px_24px_-8px_rgba(159,167,255,0.5)] hover:scale-[1.02] active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              {t('landing.startJourney')} <ArrowRight size={20} />
            </button>
            <button className="px-8 py-4 rounded-xl bg-surface-container-low/50 crystal-blur ghost-border text-white font-headline font-bold text-lg hover:bg-surface-container-high transition-all duration-300 cursor-pointer">
              {t('landing.viewDemo')}
            </button>
          </motion.div>

          {/* Features Grid */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 md:mt-32 w-full text-left">
            {[
              { icon: PieChart, title: 'Smart Budgets', desc: 'Set limits and watch your progress with beautiful, intuitive visualizers.', color: 'text-primary', bg: 'bg-primary/10' },
              { icon: Zap, title: 'Lightning Fast', desc: 'Log transactions in seconds with our streamlined, distraction-free interface.', color: 'text-secondary', bg: 'bg-secondary/10' },
              { icon: Shield, title: 'Bank-grade Security', desc: 'Your financial data is encrypted and stored securely. You own your data.', color: 'text-tertiary', bg: 'bg-tertiary/10' },
            ].map((f, i) => (
              <div key={i} className="bg-surface-variant/30 crystal-blur ghost-border p-8 rounded-2xl hover:bg-surface-variant/50 transition-colors">
                <div className={`w-12 h-12 rounded-xl ${f.bg} flex items-center justify-center mb-6`}>
                  <f.icon className={f.color} size={24} />
                </div>
                <h3 className="font-headline font-bold text-xl text-white mb-3">{f.title}</h3>
                <p className="text-on-surface-variant leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
