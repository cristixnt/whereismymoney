import { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  Utensils,
  Car,
  ShoppingBag,
  Banknote,
  Calendar,
  Clock,
  Home as HomeIcon,
  Trash2,
  Activity,
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  Sparkles,
  FileText,
  Settings2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { getCurrencySymbol, getLocaleSeparators } from '../lib/formatters';
import { NumericFormat } from 'react-number-format';
import { getIconComponent } from './Categories';
import { useLanguage } from '../context/LanguageContext';

export default function AddTransaction({
  onCancel,
  transactionToEdit,
  setCurrentTab,
}: {
  onCancel: () => void;
  transactionToEdit?: any;
  setCurrentTab?: (tab: string) => void;
}) {
  const { t, tCat } = useLanguage();

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().split(' ')[0].substring(0, 5));
  const [status, setStatus] = useState<'completed' | 'pending' | 'failed'>('completed');
  const [loading, setLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [dbCategories, setDbCategories] = useState<any[]>([]);

  // Category UI state (compact vs expanded + search)
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  // Viewport observer for the bottom submit button
  const submitBtnRef = useRef<HTMLDivElement>(null);
  const [isSubmitInViewport, setIsSubmitInViewport] = useState(true);

  const { thousandSeparator, decimalSeparator } = getLocaleSeparators();

  useEffect(() => {
    ensureAndFetchCategories();
  }, []);

  useEffect(() => {
    const el = submitBtnRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSubmitInViewport(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (transactionToEdit) {
      setType(transactionToEdit.type);
      setAmount(transactionToEdit.amount.toString());
      setCategory(transactionToEdit.category || 'Other');
      const isGenericTitle =
        transactionToEdit.title === transactionToEdit.category ||
        transactionToEdit.title === 'Income' ||
        transactionToEdit.title === 'Expense' ||
        transactionToEdit.title === 'Ingreso' ||
        transactionToEdit.title === 'Gasto' ||
        transactionToEdit.title === tCat(transactionToEdit.category);
      setNote(!isGenericTitle ? transactionToEdit.title : '');
      setStatus(transactionToEdit.status || 'completed');

      if (transactionToEdit.created_at) {
        const d = new Date(transactionToEdit.created_at);
        setDate(d.toISOString().split('T')[0]);
        setTime(d.toTimeString().split(' ')[0].substring(0, 5));
      }
    }
  }, [transactionToEdit]);

  /**
   * Loads user categories from Supabase and ensures the default 'Other'
   * category exists in the database for both 'expense' and 'income'.
   */
  const ensureAndFetchCategories = async () => {
    if (!supabase) return;
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });

      if (error) throw error;
      let existing = data || [];

      const hasExpenseOther = existing.some(
        (c) =>
          c.type === 'expense' &&
          (c.name.toLowerCase() === 'other' || c.name.toLowerCase() === 'otro')
      );
      const hasIncomeOther = existing.some(
        (c) =>
          c.type === 'income' &&
          (c.name.toLowerCase() === 'other' || c.name.toLowerCase() === 'otro')
      );

      const toInsert: any[] = [];
      if (!hasExpenseOther) {
        toInsert.push({
          user_id: user.id,
          name: 'Other',
          type: 'expense',
          icon: 'ShoppingBag',
          color: '#9fa7ff',
        });
      }
      if (!hasIncomeOther) {
        toInsert.push({
          user_id: user.id,
          name: 'Other',
          type: 'income',
          icon: 'Banknote',
          color: '#62fae3',
        });
      }

      if (toInsert.length > 0) {
        const { data: inserted } = await supabase
          .from('categories')
          .insert(toInsert)
          .select('*');
        if (inserted && inserted.length > 0) {
          existing = [...existing, ...inserted];
        }
      }

      setDbCategories(existing);
    } catch {
      /* fallback to defaults */
    }
  };

  const defaultExpenseCategories = [
    {
      id: 'Other',
      label: tCat('Other'),
      icon: Sparkles,
      color: 'text-primary',
      hoverBg: 'group-hover:bg-primary/20',
      hoverBorder: 'group-hover:border-primary/40',
    },
    {
      id: 'Food & Dining',
      label: tCat('Food & Dining'),
      icon: Utensils,
      color: 'text-tertiary',
      hoverBg: 'group-hover:bg-tertiary/20',
      hoverBorder: 'group-hover:border-tertiary/40',
    },
    {
      id: 'Transport',
      label: tCat('Transport'),
      icon: Car,
      color: 'text-error-dim',
      hoverBg: 'group-hover:bg-error-dim/20',
      hoverBorder: 'group-hover:border-error-dim/40',
    },
    {
      id: 'Shopping',
      label: tCat('Shopping'),
      icon: ShoppingBag,
      color: 'text-indigo-400',
      hoverBg: 'group-hover:bg-indigo-500/20',
      hoverBorder: 'group-hover:border-indigo-500/40',
    },
    {
      id: 'Housing',
      label: tCat('Housing'),
      icon: HomeIcon,
      color: 'text-primary',
      hoverBg: 'group-hover:bg-primary/20',
      hoverBorder: 'group-hover:border-primary/40',
    },
  ];

  const defaultIncomeCategories = [
    {
      id: 'Other',
      label: tCat('Other'),
      icon: Sparkles,
      color: 'text-secondary',
      hoverBg: 'group-hover:bg-secondary/20',
      hoverBorder: 'group-hover:border-secondary/40',
    },
    {
      id: 'Salary',
      label: tCat('Salary'),
      icon: Banknote,
      color: 'text-secondary',
      hoverBg: 'group-hover:bg-secondary/20',
      hoverBorder: 'group-hover:border-secondary/40',
    },
    {
      id: 'Business',
      label: tCat('Business'),
      icon: Banknote,
      color: 'text-primary',
      hoverBg: 'group-hover:bg-primary/20',
      hoverBorder: 'group-hover:border-primary/40',
    },
  ];

  // Merge defaults with DB categories (deduped, 'Other' always first)
  const allCategoriesForType = useMemo(() => {
    const defaults = type === 'expense' ? defaultExpenseCategories : defaultIncomeCategories;
    const defaultIds = new Set(defaults.map((c) => c.id.toLowerCase()));

    const extraFromDb = dbCategories
      .filter(
        (c) =>
          c.type === type &&
          !defaultIds.has(c.name.toLowerCase()) &&
          c.name.toLowerCase() !== 'otro'
      )
      .map((c) => ({
        id: c.name,
        label: tCat(c.name),
        icon: getIconComponent(c.icon),
        color: '',
        hexColor: c.color,
      }));

    return [...defaults, ...extraFromDb];
  }, [type, dbCategories, tCat]);

  // Visible categories: compact mode shows max 4 (always including 'Other' and currently selected category)
  const displayedCategories = useMemo(() => {
    if (showAllCategories) {
      if (!categorySearch.trim()) return allCategoriesForType;
      const q = categorySearch.toLowerCase();
      return allCategoriesForType.filter(
        (c) => c.label.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
      );
    }

    const topFour = allCategoriesForType.slice(0, 4);
    const isSelectedInTopFour = topFour.some((c) => c.id === category);
    if (isSelectedInTopFour) return topFour;

    const selectedObj = allCategoriesForType.find((c) => c.id === category);
    if (selectedObj) {
      return [topFour[0], selectedObj, ...topFour.slice(1, 3)];
    }
    return topFour;
  }, [allCategoriesForType, showAllCategories, categorySearch, category]);

  const hiddenCount = Math.max(allCategoriesForType.length - 4, 0);

  const handleTypeChange = (newType: 'expense' | 'income') => {
    setType(newType);
    setCategory('Other');
    setShowAllCategories(false);
    setCategorySearch('');
  };

  const handleAddTransaction = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!supabase) {
      toast.error('Supabase not configured. Demo mode only.');
      onCancel();
      return;
    }

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error('You must be logged in to save a transaction');
        return;
      }

      const activeCategory = category || 'Other';
      const datetime = new Date(`${date}T${time}`).toISOString();

      const transactionData = {
        user_id: user.id,
        title: note.trim() || activeCategory,
        subtitle: activeCategory,
        amount: Number(amount),
        type,
        category: activeCategory,
        status,
        created_at: datetime,
      };

      if (transactionToEdit) {
        const { error } = await supabase
          .from('transactions')
          .update(transactionData)
          .eq('id', transactionToEdit.id)
          .eq('user_id', user.id);
        if (error) throw error;
        toast.success('Transaction updated successfully!');
      } else {
        const { error } = await supabase.from('transactions').insert(transactionData);
        if (error) throw error;
        toast.success('Transaction added successfully!');
      }

      onCancel();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save transaction');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTransaction = async () => {
    if (!transactionToEdit || !supabase) return;

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transactionToEdit.id)
        .eq('user_id', user.id);
      if (error) throw error;
      toast.success('Transaction deleted');
      onCancel();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete transaction');
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-16 relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onCancel}
          className="flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
          <span className="font-label text-sm font-semibold tracking-wider uppercase">
            {t('add.cancel')}
          </span>
        </button>
        <h1 className="font-headline font-bold text-2xl tracking-tight">
          {transactionToEdit ? t('add.editEntry') : t('add.newEntry')}
        </h1>
        {transactionToEdit ? (
          showDeleteConfirm ? (
            <div className="flex items-center gap-2 bg-error-container/20 px-3 py-1.5 rounded-lg border border-error/20">
              <span className="text-xs font-bold text-error-dim uppercase tracking-wider">
                {t('add.deleteConfirm')}
              </span>
              <button
                onClick={handleDeleteTransaction}
                className="text-xs bg-error text-white px-2.5 py-1 rounded-md font-bold hover:bg-error/90 transition-colors cursor-pointer"
              >
                {t('add.yes')}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="text-xs bg-surface-variant text-white px-2.5 py-1 rounded-md font-bold hover:bg-surface-container-highest transition-colors cursor-pointer"
              >
                {t('add.no')}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-error-dim hover:text-error transition-colors p-2 rounded-full hover:bg-error/10 cursor-pointer"
            >
              <Trash2 size={20} />
            </button>
          )
        ) : (
          <div className="w-5"></div>
        )}
      </div>

      {/* Expense / Income Toggle */}
      <div className="bg-surface-container-low/50 crystal-blur p-1.5 rounded-2xl flex mb-6 ghost-border shadow-lg">
        <button
          type="button"
          onClick={() => handleTypeChange('expense')}
          className={`flex-1 py-3 rounded-xl font-headline font-bold text-sm tracking-wide transition-all duration-300 cursor-pointer ${
            type === 'expense'
              ? 'bg-surface-container-highest text-white ghost-border shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {t('add.expense')}
        </button>
        <button
          type="button"
          onClick={() => handleTypeChange('income')}
          className={`flex-1 py-3 rounded-xl font-headline font-bold text-sm tracking-wide transition-all duration-300 cursor-pointer ${
            type === 'income'
              ? 'bg-surface-container-highest text-white ghost-border shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {t('add.income')}
        </button>
      </div>

      {/* Note Section (Moved ABOVE Transaction Amount) */}
      <section className="mb-6">
        <label className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2 flex items-center gap-2 ml-1">
          <FileText size={14} className="text-primary" />
          {t('add.note')}
        </label>
        <div className="relative">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full bg-surface-container-low/60 crystal-blur ghost-border rounded-2xl px-4 py-3.5 text-white text-base placeholder:text-on-surface-variant/45 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 outline-none transition-all"
            placeholder={t('add.notePlaceholder')}
          />
        </div>
      </section>

      {/* Transaction Amount */}
      <div className="mb-8 text-center bg-surface-container-low/30 crystal-blur ghost-border rounded-3xl py-6 px-4">
        <label className="font-label text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant mb-2 block">
          {t('add.transactionAmount')}
        </label>
        <div className="relative inline-flex items-baseline justify-center w-full">
          <span className="text-3xl sm:text-4xl font-headline font-bold text-primary mr-2">
            {getCurrencySymbol()}
          </span>
          <NumericFormat
            value={amount}
            onValueChange={(values) => setAmount(values.value)}
            thousandSeparator={thousandSeparator}
            decimalSeparator={decimalSeparator}
            decimalScale={2}
            placeholder="0.00"
            className="bg-transparent border-none focus:ring-0 text-5xl sm:text-6xl font-headline font-extrabold tracking-tighter text-white placeholder-white/20 w-full max-w-xs text-center outline-none"
          />
        </div>
      </div>

      <div className="space-y-6">
        {/* Improved Category Selector (Default: 'Other', compact view + expandable) */}
        <section className="bg-surface-container-low/40 crystal-blur rounded-3xl ghost-border p-5 shadow-xl">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
            <div className="flex items-center gap-2">
              <h2 className="font-headline font-bold text-base text-white">
                {t('add.category')}
              </h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary/20 text-primary">
                {tCat(category)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCurrentTab && setCurrentTab('categories')}
              className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-primary hover:underline decoration-2 underline-offset-4 transition-all cursor-pointer"
            >
              <Settings2 size={14} />
              {t('add.manageCategories')}
            </button>
          </div>

          {/* Search bar when expanded */}
          {showAllCategories && allCategoriesForType.length > 5 && (
            <div className="relative flex items-center bg-surface-container-high/60 rounded-xl ghost-border mb-4 overflow-hidden">
              <div className="pl-3 pr-2 text-on-surface-variant">
                <Search size={14} />
              </div>
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder={t('add.searchCategory')}
                className="w-full bg-transparent text-white text-xs py-2.5 pr-3 outline-none placeholder:text-on-surface-variant"
              />
            </div>
          )}

          {/* Category Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {displayedCategories.map((cat: any) => {
              const Icon = cat.icon;
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`group flex items-center gap-3 p-3 rounded-2xl transition-all duration-200 cursor-pointer text-left ${
                    isSelected
                      ? 'ring-2 ring-primary bg-primary/20 text-white shadow-[0_0_16px_rgba(159,167,255,0.2)]'
                      : 'bg-surface-container-high/40 ghost-border text-on-surface-variant hover:text-white hover:bg-surface-container-highest'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-primary/30' : 'bg-surface-container-low/60'
                    }`}
                    style={cat.hexColor ? { color: cat.hexColor } : undefined}
                  >
                    <Icon className={cat.color || ''} size={20} />
                  </div>
                  <span className="font-label text-xs font-bold truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Show More / Less Toggle if more than 4 categories exist */}
          {allCategoriesForType.length > 4 && (
            <div className="mt-3 pt-3 border-t border-outline-variant/20 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setShowAllCategories(!showAllCategories);
                  setCategorySearch('');
                }}
                className="flex items-center gap-1.5 text-xs font-label font-bold text-on-surface-variant hover:text-white transition-colors cursor-pointer"
              >
                {showAllCategories ? (
                  <>
                    <ChevronUp size={15} />
                    {t('add.showLessCategories')}
                  </>
                ) : (
                  <>
                    <ChevronDown size={15} />
                    {t('add.showMoreCategories')} (+{hiddenCount})
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* Date, Time & Status */}
        <section className="bg-surface-container-low/40 crystal-blur rounded-3xl ghost-border p-6 shadow-xl">
          <div className="grid grid-cols-2 gap-6 divide-x divide-outline-variant/20">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Calendar className="text-primary" size={20} />
              </div>
              <div className="w-full">
                <p className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant mb-0.5">
                  {t('add.date')}
                </p>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="font-headline font-bold text-white bg-transparent border-none p-0 focus:ring-0 w-full outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-4 pl-6">
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                <Clock className="text-secondary" size={20} />
              </div>
              <div className="w-full">
                <p className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant mb-0.5">
                  {t('add.time')}
                </p>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="font-headline font-bold text-white bg-transparent border-none p-0 focus:ring-0 w-full outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-outline-variant/20">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-tertiary/10 flex items-center justify-center shrink-0">
                <Activity className="text-tertiary" size={20} />
              </div>
              <div className="w-full">
                <p className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant mb-0.5">
                  {t('add.status')}
                </p>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="font-headline font-bold text-white bg-transparent border-none p-0 focus:ring-0 outline-none cursor-pointer w-full"
                >
                  <option value="completed" className="bg-surface-container-high text-white">
                    {t('status.completed')}
                  </option>
                  <option value="pending" className="bg-surface-container-high text-white">
                    {t('status.pending')}
                  </option>
                  <option value="failed" className="bg-surface-container-high text-white">
                    {t('status.failed')}
                  </option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Submit Button */}
        <div ref={submitBtnRef} className="pt-4">
          <button
            type="button"
            onClick={handleAddTransaction}
            disabled={loading}
            className="w-full py-5 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-headline font-extrabold text-lg tracking-tight shadow-[0_12px_24px_-8px_rgba(159,167,255,0.4)] hover:scale-[1.02] active:scale-95 transition-all duration-300 relative overflow-hidden group disabled:opacity-70 disabled:hover:scale-100 cursor-pointer"
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            {loading
              ? t('add.saving')
              : transactionToEdit
              ? t('add.saveChanges')
              : t('add.addTransaction')}
          </button>
        </div>
      </div>

      {/* Floating Right-Side Submit Button when main button is NOT in viewport */}
      <AnimatePresence>
        {!isSubmitInViewport && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: 40, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            onClick={handleAddTransaction}
            disabled={loading}
            className="fixed right-6 bottom-24 z-40 flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-headline font-extrabold text-sm tracking-tight shadow-[0_12px_32px_rgba(159,167,255,0.5)] hover:scale-105 active:scale-95 transition-transform cursor-pointer border border-white/20 disabled:opacity-70"
          >
            <Check size={18} strokeWidth={2.5} />
            <span>
              {loading
                ? t('add.saving')
                : transactionToEdit
                ? t('add.saveChanges')
                : t('add.addTransaction')}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
