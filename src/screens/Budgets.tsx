import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Utensils,
  Plane,
  Film,
  ShoppingBag,
  Pill,
  Edit2,
  AlertTriangle,
  Plus,
  X,
  Trash2,
  Car,
  Home as HomeIcon,
  Repeat,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, getLocaleSeparators } from '../lib/formatters';
import { NumericFormat } from 'react-number-format';
import { getIconComponent } from './Categories';
import { usePrivacy } from '../context/PrivacyContext';
import { useLanguage } from '../context/LanguageContext';
import { BudgetCardSkeleton, Skeleton } from '../components/Skeleton';

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface-container-highest/95 crystal-blur ghost-border p-3 rounded-lg shadow-xl">
        <p className="text-white font-headline font-bold text-sm">{payload[0].name}</p>
        <p className="text-primary font-bold">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

const DEFAULT_CATEGORIES = [
  'Other',
  'Food & Dining',
  'Housing',
  'Transport',
  'Shopping',
  'Entertainment',
  'Travel',
  'Health',
  'Bills',
];

export default function Budgets() {
  usePrivacy();
  const { t, tCat } = useLanguage();

  const [budgets, setBudgets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [dbCategories, setDbCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state (Add & Edit)
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<any | null>(null);
  const [formCategory, setFormCategory] = useState('');
  const [formLimit, setFormLimit] = useState('');
  const [formPeriod, setFormPeriod] = useState<'monthly' | 'weekly' | 'yearly'>('monthly');
  const [formThreshold, setFormThreshold] = useState<number>(80);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { thousandSeparator, decimalSeparator } = getLocaleSeparators();

  const iconMap: Record<string, any> = {
    Other: Sparkles,
    Otro: Sparkles,
    'Food & Dining': Utensils,
    Travel: Plane,
    Entertainment: Film,
    Shopping: ShoppingBag,
    Health: Pill,
    Transport: Car,
    Housing: HomeIcon,
    Bills: Repeat,
  };

  const colorMap: Record<string, any> = {
    Other: {
      color: 'text-primary',
      bg: 'bg-primary/10',
      hexColor: '#9fa7ff',
    },
    Otro: {
      color: 'text-primary',
      bg: 'bg-primary/10',
      hexColor: '#9fa7ff',
    },
    'Food & Dining': {
      color: 'text-tertiary',
      bg: 'bg-tertiary/10',
      hexColor: '#ff86c3',
    },
    Travel: {
      color: 'text-secondary',
      bg: 'bg-secondary/10',
      hexColor: '#62fae3',
    },
    Entertainment: {
      color: 'text-primary',
      bg: 'bg-primary/10',
      hexColor: '#9fa7ff',
    },
    Shopping: {
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10',
      hexColor: '#818cf8',
    },
    Health: {
      color: 'text-error-dim',
      bg: 'bg-error-dim/10',
      hexColor: '#d73357',
    },
    Transport: {
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      hexColor: '#f59e0b',
    },
    Housing: {
      color: 'text-sky-400',
      bg: 'bg-sky-500/10',
      hexColor: '#38bdf8',
    },
    Bills: {
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
      hexColor: '#f43f5e',
    },
  };

  useEffect(() => {
    fetchAllBudgetData();
  }, []);

  const fetchAllBudgetData = async () => {
    if (!supabase) return;
    try {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) {
        setLoading(false);
        return;
      }

      const startOfYear = new Date(new Date().getFullYear(), 0, 1, 0, 0, 0, 0);

      const [budgetsRes, categoriesRes, txRes] = await Promise.all([
        supabase
          .from('budgets')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('categories')
          .select('*')
          .eq('user_id', user.id)
          .eq('type', 'expense')
          .order('name', { ascending: true }),
        supabase
          .from('transactions')
          .select('amount, category, type, status, created_at')
          .eq('user_id', user.id)
          .eq('type', 'expense')
          .neq('status', 'failed')
          .gte('created_at', startOfYear.toISOString()),
      ]);

      if (budgetsRes.error) throw budgetsRes.error;

      setBudgets(budgetsRes.data || []);
      setDbCategories(categoriesRes.data || []);
      setTransactions(txRes.data || []);
    } catch (error: any) {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  const getSpentForBudget = (budget: any): number => {
    const now = new Date();
    const period = budget.period || 'monthly';
    let periodStart: Date;

    if (period === 'weekly') {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      periodStart = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0, 0);
    } else if (period === 'yearly') {
      periodStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    } else {
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    }

    const reactiveSum = transactions
      .filter(
        (txItem) =>
          txItem.category === budget.category && new Date(txItem.created_at) >= periodStart
      )
      .reduce((acc, txItem) => acc + Number(txItem.amount), 0);

    return reactiveSum;
  };

  const categoryOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    dbCategories.forEach((c) => set.add(c.name));
    return Array.from(set);
  }, [dbCategories]);

  const resetForm = () => {
    setShowForm(false);
    setEditingBudget(null);
    setFormCategory('');
    setFormLimit('');
    setFormPeriod('monthly');
    setFormThreshold(80);
  };

  const openEditForm = (budget: any) => {
    setEditingBudget(budget);
    setFormCategory(budget.category);
    setFormLimit(String(budget.limit_amount));
    setFormPeriod(budget.period || 'monthly');
    setFormThreshold(Number(budget.alert_threshold || 80));
    setShowForm(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    if (!formCategory || !formLimit || isNaN(Number(formLimit)) || Number(formLimit) <= 0) {
      toast.error('Please enter a valid category and limit amount');
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const computedSpent = getSpentForBudget({
        category: formCategory,
        period: formPeriod,
      });

      const existingSameCat = !editingBudget
        ? budgets.find((b) => b.category.toLowerCase() === formCategory.toLowerCase())
        : null;

      const targetId = editingBudget?.id || existingSameCat?.id;

      const fullPayload = {
        user_id: user.id,
        category: formCategory,
        limit_amount: Number(formLimit),
        spent_amount: computedSpent,
        period: formPeriod,
        alert_threshold: formThreshold,
      };

      const fallbackPayload = {
        user_id: user.id,
        category: formCategory,
        limit_amount: Number(formLimit),
        spent_amount: computedSpent,
      };

      if (targetId) {
        let { error } = await supabase
          .from('budgets')
          .update(fullPayload)
          .eq('id', targetId)
          .eq('user_id', user.id);

        if (error && error.message?.includes('column')) {
          const retry = await supabase
            .from('budgets')
            .update(fallbackPayload)
            .eq('id', targetId)
            .eq('user_id', user.id);
          error = retry.error;
        }
        if (error) throw error;
        toast.success('Budget updated successfully!');
      } else {
        let { error } = await supabase.from('budgets').insert(fullPayload);
        if (error && error.message?.includes('column')) {
          const retry = await supabase.from('budgets').insert(fallbackPayload);
          error = retry.error;
        }
        if (error) throw error;
        toast.success('Budget created successfully!');
      }

      resetForm();
      fetchAllBudgetData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = async (id: string) => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('budgets')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw error;

      toast.success('Budget deleted');
      setDeleteConfirmId(null);
      if (editingBudget?.id === id) resetForm();
      fetchAllBudgetData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete budget');
    }
  };

  const enrichedBudgets = useMemo(() => {
    return budgets.map((b) => {
      const realSpent = getSpentForBudget(b);
      return {
        ...b,
        computed_spent: realSpent,
      };
    });
  }, [budgets, transactions]);

  const totalBudget = enrichedBudgets.reduce((acc, b) => acc + Number(b.limit_amount), 0);
  const totalSpent = enrichedBudgets.reduce((acc, b) => acc + Number(b.computed_spent), 0);
  const underBudget = totalBudget - totalSpent;
  const overallPercent = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(daysInMonth - now.getDate() + 1, 1);
  const safePerDay = Math.max(underBudget, 0) / daysRemaining;

  return (
    <div className="space-y-8">
      {/* Hero Summary Section */}
      <section className="relative overflow-hidden p-1 rounded-2xl bg-gradient-to-br from-primary/10 to-surface-variant/40 ghost-border shadow-2xl">
        <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full -top-24 -left-24 pointer-events-none"></div>
        <div className="relative p-6 sm:p-8 md:p-10 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-label text-xs uppercase tracking-widest text-primary font-bold">
                  {t('budgets.totalActive')}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] bg-primary/15 text-primary px-2.5 py-0.5 rounded-full font-bold">
                  <Sparkles size={11} /> {t('budgets.hybridSync')}
                </span>
              </div>
              {loading ? (
                <Skeleton className="h-14 w-64 rounded-xl" />
              ) : (
                <h1 className="font-headline font-extrabold text-4xl sm:text-5xl md:text-6xl text-white tracking-tight leading-none">
                  {formatCurrency(totalBudget)}
                </h1>
              )}
            </div>

            {!loading && (
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className={`flex items-center gap-2.5 px-4 py-2 rounded-full crystal-blur border ${
                    underBudget >= 0
                      ? 'bg-secondary/10 border-secondary/20 text-secondary'
                      : 'bg-error/15 border-error/30 text-error'
                  }`}
                >
                  {underBudget >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  <span className="font-label text-xs font-bold uppercase tracking-wider">
                    {underBudget >= 0
                      ? `${formatCurrency(underBudget)} ${t('budgets.remaining')}`
                      : `${t('budgets.overBudgetBy')} ${formatCurrency(Math.abs(underBudget))}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Global Progress Bar */}
          {!loading && totalBudget > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-label">
                <span className="text-on-surface-variant">
                  {t('budgets.totalSpent')} <strong className="text-white">{formatCurrency(totalSpent)}</strong>
                </span>
                <span className="text-white font-bold">
                  {overallPercent.toFixed(0)}% {t('budgets.ofTotalLimit')}
                </span>
              </div>
              <div className="w-full h-2.5 bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    overallPercent >= 100
                      ? 'bg-error'
                      : overallPercent >= 80
                      ? 'bg-tertiary'
                      : 'bg-gradient-to-r from-primary to-secondary'
                  }`}
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* 3 Sub-KPIs for Budget Intelligence */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border">
              <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest block mb-1">
                {t('budgets.spentThisPeriod')}
              </span>
              {loading ? (
                <Skeleton className="h-6 w-28" />
              ) : (
                <span className="font-headline font-bold text-xl text-white">
                  {formatCurrency(totalSpent)}
                </span>
              )}
            </div>

            <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-secondary text-[10px] font-bold uppercase tracking-widest">
                  {t('budgets.dailySafeToSpend')}
                </span>
                <Calendar size={13} className="text-secondary" />
              </div>
              {loading ? (
                <Skeleton className="h-6 w-28" />
              ) : (
                <span className="font-headline font-bold text-xl text-secondary">
                  {formatCurrency(safePerDay)}
                  <span className="text-xs font-normal text-on-surface-variant">
                    {' '}
                    {t('home.perDay')} ({daysRemaining}{t('budgets.daysLeft')})
                  </span>
                </span>
              )}
            </div>

            <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border">
              <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest block mb-1">
                {t('budgets.categoriesInAlert')}
              </span>
              {loading ? (
                <Skeleton className="h-6 w-20" />
              ) : (
                <span className="font-headline font-bold text-xl text-white">
                  {
                    enrichedBudgets.filter(
                      (b) =>
                        Number(b.limit_amount) > 0 &&
                        (b.computed_spent / Number(b.limit_amount)) * 100 >=
                          Number(b.alert_threshold || 80)
                    ).length
                  }{' '}
                  <span className="text-xs font-normal text-on-surface-variant">
                    {t('budgets.of')} {enrichedBudgets.length} {t('budgets.active')}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div className="space-y-1">
          <h2 className="font-headline text-2xl font-bold text-white">
            {t('budgets.activeCategoryBudgets')}
          </h2>
          <p className="text-on-surface-variant text-sm font-medium">
            {t('budgets.autoSyncedDesc')} {enrichedBudgets.length} {t('budgets.categories')}
          </p>
        </div>
        <button
          onClick={() => {
            if (showForm && !editingBudget) {
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary font-headline font-bold text-sm hover:bg-primary/90 active:scale-95 transition-all cursor-pointer shadow-lg shadow-primary/20"
        >
          {showForm && !editingBudget ? <X size={16} /> : <Plus size={16} />}
          {showForm && !editingBudget ? t('budgets.close') : t('budgets.newBudget')}
        </button>
      </div>

      {/* Add / Edit Budget Form */}
      {showForm && (
        <div className="bg-surface-container-low/70 crystal-blur ghost-border rounded-2xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-headline font-bold text-xl text-white">
              {editingBudget
                ? `${t('budgets.editBudget')} ${tCat(editingBudget.category)}`
                : t('budgets.createBudget')}
            </h3>
            <button
              onClick={resetForm}
              className="text-on-surface-variant hover:text-white cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSaveBudget} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  {t('add.category')}
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                  required
                >
                  <option value="" className="bg-surface-container-high">
                    {t('budgets.selectCategory')}
                  </option>
                  {categoryOptions.map((catName) => (
                    <option key={catName} value={catName} className="bg-surface-container-high">
                      {tCat(catName)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  {t('budgets.limitAmount')}
                </label>
                <NumericFormat
                  value={formLimit}
                  onValueChange={(values) => setFormLimit(values.value)}
                  thousandSeparator={thousandSeparator}
                  decimalSeparator={decimalSeparator}
                  decimalScale={2}
                  placeholder="0.00"
                  className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                  required
                />
              </div>

              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  {t('budgets.periodCycle')}
                </label>
                <select
                  value={formPeriod}
                  onChange={(e) => setFormPeriod(e.target.value as any)}
                  className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                >
                  <option value="monthly" className="bg-surface-container-high">
                    {t('budgets.monthly')}
                  </option>
                  <option value="weekly" className="bg-surface-container-high">
                    {t('budgets.weekly')}
                  </option>
                  <option value="yearly" className="bg-surface-container-high">
                    {t('budgets.yearly')}
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  {t('budgets.alertThreshold')} ({formThreshold}%)
                </label>
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={formThreshold}
                  onChange={(e) => setFormThreshold(Number(e.target.value))}
                  className="w-full accent-primary mt-3 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-on-surface-variant mt-1">
                  <span>50%</span>
                  <span>80%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 rounded-xl bg-surface-variant text-on-surface-variant font-bold hover:text-white transition-colors cursor-pointer"
              >
                {t('add.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-headline font-bold hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? t('add.saving')
                  : editingBudget
                  ? t('budgets.updateBudget')
                  : t('budgets.saveBudget')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Budgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <>
            <BudgetCardSkeleton />
            <BudgetCardSkeleton />
            <BudgetCardSkeleton />
          </>
        ) : (
          enrichedBudgets.map((b) => {
            const dbCat = dbCategories.find((c) => c.name === b.category);
            const Icon = dbCat
              ? getIconComponent(dbCat.icon)
              : iconMap[b.category] || ShoppingBag;
            const style = colorMap[b.category] || colorMap['Shopping'];
            const hexColor = dbCat?.color || style.hexColor;

            const spent = Number(b.computed_spent);
            const limit = Number(b.limit_amount);
            const rawPercent = limit > 0 ? (spent / limit) * 100 : 0;
            const threshold = Number(b.alert_threshold || 80);
            const isExceeded = rawPercent >= 100;
            const isWarning = rawPercent >= threshold && !isExceeded;
            const remaining = Math.max(limit - spent, 0);

            const chartData = [
              { name: t('budgets.spent'), value: spent > limit ? limit : spent },
              { name: t('budgets.remaining'), value: remaining > 0 ? remaining : limit === 0 ? 1 : 0 },
            ];

            const periodLabel =
              b.period === 'weekly'
                ? t('budgets.weekly')
                : b.period === 'yearly'
                ? t('budgets.yearly')
                : t('budgets.monthly');

            return (
              <div
                key={b.id}
                className={`group rounded-2xl p-6 ghost-border hover:bg-surface-container-high transition-all duration-300 flex flex-col justify-between min-h-[300px] bg-surface-container-low/70 ${
                  isExceeded
                    ? 'border-error/40 shadow-[0_0_20px_rgba(255,110,132,0.15)]'
                    : isWarning
                    ? 'border-tertiary/40 shadow-[0_0_15px_rgba(255,134,195,0.12)]'
                    : ''
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-headline font-bold text-lg text-white flex items-center gap-2">
                      {tCat(b.category)}
                      {(isExceeded || isWarning) && (
                        <AlertTriangle
                          className={isExceeded ? 'text-error' : 'text-tertiary'}
                          size={16}
                        />
                      )}
                    </h3>
                    <span className="text-[10px] font-label font-bold uppercase tracking-widest text-on-surface-variant">
                      {periodLabel} {t('budgets.limitSuffix')}
                    </span>
                  </div>

                  {/* Edit & Delete controls */}
                  <div className="flex items-center gap-1.5">
                    {deleteConfirmId === b.id ? (
                      <div className="flex items-center gap-1 bg-error-container/20 px-2 py-1 rounded-lg border border-error/20">
                        <button
                          type="button"
                          onClick={() => handleDeleteBudget(b.id)}
                          className="text-[10px] bg-error text-white px-2 py-0.5 rounded font-bold cursor-pointer"
                        >
                          {t('add.yes')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="text-[10px] bg-surface-variant text-white px-2 py-0.5 rounded font-bold cursor-pointer"
                        >
                          {t('add.no')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(b)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-white hover:bg-surface-variant transition-colors cursor-pointer"
                          title="Edit Budget"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(b.id)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                          title="Delete Budget"
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Donut Chart */}
                <div className="flex-1 flex items-center justify-center py-2">
                  <div className="relative w-36 h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={64}
                          stroke="none"
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                          cornerRadius={isExceeded ? 0 : 4}
                        >
                          <Cell
                            key="cell-0"
                            fill={isExceeded ? '#ff6e84' : isWarning ? '#ff86c3' : hexColor}
                          />
                          <Cell key="cell-1" fill="rgba(255,255,255,0.06)" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <div
                        className="p-3 rounded-full"
                        style={{
                          backgroundColor: isExceeded
                            ? 'rgba(255,110,132,0.15)'
                            : `${hexColor}20`,
                          color: isExceeded ? '#ff6e84' : hexColor,
                        }}
                      >
                        <Icon size={24} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Metrics */}
                <div className="mt-2 text-center space-y-1">
                  <div className="flex justify-center items-baseline gap-1">
                    <span
                      className={`font-headline text-2xl font-bold ${
                        isExceeded ? 'text-error' : isWarning ? 'text-tertiary' : 'text-white'
                      }`}
                    >
                      {formatCurrency(spent)}
                    </span>
                    <span className="font-body text-sm text-on-surface-variant">
                      / {formatCurrency(limit)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/5">
                    <span
                      className={`font-label font-bold uppercase tracking-wider ${
                        isExceeded
                          ? 'text-error'
                          : isWarning
                          ? 'text-tertiary'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {rawPercent.toFixed(0)}% {t('budgets.spent')}
                    </span>
                    <span className="text-on-surface-variant">
                      {isExceeded
                        ? `${t('budgets.overBy')} ${formatCurrency(spent - limit)}`
                        : `${formatCurrency(remaining)} ${t('budgets.left')}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {!showForm && !loading && (
          <div
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="group border-2 border-dashed border-outline-variant/30 rounded-2xl p-6 hover:border-primary/50 transition-all duration-300 flex flex-col items-center justify-center min-h-[280px] cursor-pointer"
          >
            <div className="p-4 bg-surface-container-high rounded-full text-on-surface-variant group-hover:text-primary group-hover:bg-primary/10 transition-colors">
              <Plus size={32} />
            </div>
            <span className="mt-4 font-headline font-bold text-on-surface-variant group-hover:text-white transition-colors">
              {t('budgets.addCategoryLimit')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
