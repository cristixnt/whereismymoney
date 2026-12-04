import { useState, useEffect, useMemo } from 'react';
import {
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  ShoppingCart,
  Home as HomeIcon,
  Car,
  Utensils,
  Plane,
  Film,
  ShoppingBag,
  Pill,
  Briefcase,
  Filter,
  Calendar,
  Activity,
  Search,
  Repeat,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Flame,
  PiggyBank,
  Sparkles,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, formatCurrencyWithSign } from '../lib/formatters';
import UpcomingBillItem from '../components/UpcomingBillItem';
import { getIconComponent } from './Categories';
import { usePrivacy } from '../context/PrivacyContext';
import { useLanguage } from '../context/LanguageContext';
import {
  BalanceHeroSkeleton,
  KpiCardSkeleton,
  ChartSkeleton,
  TransactionRowSkeleton,
  UpcomingBillRowSkeleton,
} from '../components/Skeleton';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface-container-highest/95 crystal-blur ghost-border p-3 rounded-xl shadow-xl space-y-1">
        {label && <p className="text-on-surface-variant text-[10px] font-bold uppercase">{label}</p>}
        {payload.map((entry: any, idx: number) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-white font-headline font-bold text-xs">{entry.name}:</span>
            <span className="text-primary font-bold text-xs">{formatCurrency(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

interface HomeProps {
  onEditTransaction?: (transaction: any) => void;
  setCurrentTab?: (tab: string) => void;
}

const DEFAULT_HEX_COLORS: Record<string, string> = {
  Other: '#9fa7ff',
  Otro: '#9fa7ff',
  'Food & Dining': '#ff86c3',
  Travel: '#62fae3',
  Entertainment: '#9fa7ff',
  Shopping: '#818cf8',
  Health: '#d73357',
  Housing: '#38bdf8',
  Transport: '#fb923c',
  Bills: '#f43f5e',
  Subscriptions: '#a855f7',
  Salary: '#10b981',
  Business: '#14b8a6',
};

const PALETTE = ['#9fa7ff', '#62fae3', '#ff86c3', '#818cf8', '#f59e0b', '#38bdf8', '#f43f5e', '#10b981'];

export default function Home({ onEditTransaction, setCurrentTab }: HomeProps) {
  usePrivacy();
  const { t, tCat } = useLanguage();

  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [incomeCount, setIncomeCount] = useState(0);
  const [expenseCount, setExpenseCount] = useState(0);

  // Previous Month breakdown
  const [prevMonthIncome, setPrevMonthIncome] = useState(0);
  const [prevMonthExpenses, setPrevMonthExpenses] = useState(0);

  // Persisted Filters in localStorage
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>(() => {
    const saved = localStorage.getItem('dashboard_type_filter');
    return saved === 'income' || saved === 'expense' ? saved : 'all';
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>(() => {
    const saved = localStorage.getItem('dashboard_status_filter');
    return saved === 'completed' || saved === 'pending' || saved === 'failed' ? saved : 'all';
  });
  const [timeFilter, setTimeFilter] = useState<'month' | 'custom'>(() => {
    const saved = localStorage.getItem('dashboard_time_filter');
    return saved === 'custom' ? 'custom' : 'month';
  });
  const [customStartDate, setCustomStartDate] = useState(() => {
    return localStorage.getItem('dashboard_custom_start') || '';
  });
  const [customEndDate, setCustomEndDate] = useState(() => {
    return localStorage.getItem('dashboard_custom_end') || '';
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Save filter states to localStorage
  useEffect(() => {
    localStorage.setItem('dashboard_time_filter', timeFilter);
  }, [timeFilter]);

  useEffect(() => {
    localStorage.setItem('dashboard_custom_start', customStartDate);
  }, [customStartDate]);

  useEffect(() => {
    localStorage.setItem('dashboard_custom_end', customEndDate);
  }, [customEndDate]);

  useEffect(() => {
    localStorage.setItem('dashboard_type_filter', filter);
  }, [filter]);

  useEffect(() => {
    localStorage.setItem('dashboard_status_filter', statusFilter);
  }, [statusFilter]);

  // Related Entities
  const [userName, setUserName] = useState('');
  const [upcomingBills, setUpcomingBills] = useState<any[]>([]);
  const [allUnpaidBillsAmount, setAllUnpaidBillsAmount] = useState(0);
  const [monthlySubscriptionsCost, setMonthlySubscriptionsCost] = useState(0);
  const [activeSubscriptionsCount, setActiveSubscriptionsCount] = useState(0);
  const [dueNext7DaysAmount, setDueNext7DaysAmount] = useState(0);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [dbCategories, setDbCategories] = useState<any[]>([]);
  const [periodExpensesByCategory, setPeriodExpensesByCategory] = useState<Record<string, number>>({});

  const iconMap: Record<string, any> = {
    Other: Sparkles,
    Otro: Sparkles,
    'Food & Dining': Utensils,
    Travel: Plane,
    Entertainment: Film,
    Shopping: ShoppingBag,
    Health: Pill,
    Housing: HomeIcon,
    Transport: Car,
    Salary: Banknote,
    Business: Briefcase,
    Bills: Repeat,
  };

  const colorMap: Record<string, any> = {
    Other: { color: 'text-primary', bg: 'bg-primary/10' },
    Otro: { color: 'text-primary', bg: 'bg-primary/10' },
    'Food & Dining': { color: 'text-tertiary', bg: 'bg-tertiary/10' },
    Travel: { color: 'text-secondary', bg: 'bg-secondary/10' },
    Entertainment: { color: 'text-primary', bg: 'bg-primary/10' },
    Shopping: { color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    Health: { color: 'text-error-dim', bg: 'bg-error-dim/10' },
    Housing: { color: 'text-primary', bg: 'bg-primary/10' },
    Transport: { color: 'text-error-dim', bg: 'bg-error-dim/10' },
    Salary: { color: 'text-secondary', bg: 'bg-secondary/10' },
    Business: { color: 'text-secondary', bg: 'bg-secondary/10' },
    Bills: { color: 'text-error', bg: 'bg-error/10' },
  };

  useEffect(() => {
    fetchDashboardData();
  }, [timeFilter, customStartDate, customEndDate]);

  const fetchDashboardData = async () => {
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

      setUserName(user.user_metadata?.full_name?.split(' ')[0] || 'User');

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

      let periodQuery = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (timeFilter === 'month') {
        periodQuery = periodQuery.gte('created_at', startOfMonth.toISOString());
      } else if (timeFilter === 'custom') {
        if (customStartDate) {
          periodQuery = periodQuery.gte('created_at', new Date(customStartDate).toISOString());
        }
        if (customEndDate) {
          const end = new Date(customEndDate);
          end.setHours(23, 59, 59, 999);
          periodQuery = periodQuery.lte('created_at', end.toISOString());
        }
      }

      const [periodTxRes, prevTxRes, billsRes, servicesRes, budgetsRes, categoriesRes] =
        await Promise.all([
          periodQuery,
          supabase
            .from('transactions')
            .select('amount, type, status')
            .eq('user_id', user.id)
            .gte('created_at', prevMonthStart.toISOString())
            .lte('created_at', prevMonthEnd.toISOString()),
          supabase
            .from('bills')
            .select('*')
            .eq('user_id', user.id)
            .eq('is_paid', false)
            .order('due_date', { ascending: true }),
          supabase
            .from('recurring_services')
            .select('*')
            .eq('user_id', user.id)
            .order('next_payment_date', { ascending: true }),
          supabase
            .from('budgets')
            .select('*')
            .eq('user_id', user.id)
            .order('limit_amount', { ascending: false }),
          supabase.from('categories').select('*').eq('user_id', user.id),
        ]);

      if (periodTxRes.error) throw periodTxRes.error;

      const allPeriodTx = periodTxRes.data || [];
      setTransactions(allPeriodTx);
      setDbCategories(categoriesRes.data || []);

      let totalInc = 0;
      let totalExp = 0;
      let incCnt = 0;
      let expCnt = 0;
      const catExpenses: Record<string, number> = {};

      allPeriodTx.forEach((txItem: any) => {
        if (txItem.status !== 'failed') {
          const amt = Number(txItem.amount);
          if (txItem.type === 'income') {
            totalInc += amt;
            incCnt++;
          } else {
            totalExp += amt;
            expCnt++;
            catExpenses[txItem.category] = (catExpenses[txItem.category] || 0) + amt;
          }
        }
      });

      setIncome(totalInc);
      setExpenses(totalExp);
      setIncomeCount(incCnt);
      setExpenseCount(expCnt);
      setPeriodExpensesByCategory(catExpenses);

      let prevInc = 0;
      let prevExp = 0;
      (prevTxRes.data || []).forEach((txItem: any) => {
        if (txItem.status !== 'failed') {
          if (txItem.type === 'income') prevInc += Number(txItem.amount);
          else prevExp += Number(txItem.amount);
        }
      });
      setPrevMonthIncome(prevInc);
      setPrevMonthExpenses(prevExp);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const in7Days = new Date(today);
      in7Days.setDate(today.getDate() + 7);
      const in30Days = new Date(today);
      in30Days.setDate(today.getDate() + 30);

      const unpaidBills = billsRes.data || [];
      const activeServices = (servicesRes.data || []).filter((s: any) => s.is_active !== false);

      let monthlySubTotal = 0;
      activeServices.forEach((s: any) => {
        const amt = Number(s.amount);
        if (s.tag === 'Weekly') monthlySubTotal += amt * 4.33;
        else if (s.tag === 'Annual') monthlySubTotal += amt / 12;
        else monthlySubTotal += amt;
      });
      setMonthlySubscriptionsCost(monthlySubTotal);
      setActiveSubscriptionsCount(activeServices.length);

      const fromBills = unpaidBills.map((b: any) => ({
        id: b.id,
        title: b.title,
        amount: Number(b.amount),
        due_date: b.due_date,
        category: b.category,
        _type: 'bill' as const,
      }));

      const fromServices = activeServices.map((s: any) => ({
        id: `svc-${s.id}`,
        title: s.title,
        amount: Number(s.amount),
        due_date: s.next_payment_date,
        _type: 'recurring' as const,
        _tag: s.tag,
        _icon: s.icon,
      }));

      const allUpcomingSorted = [...fromBills, ...fromServices].sort(
        (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
      );

      let due30Total = 0;
      let due7Total = 0;
      allUpcomingSorted.forEach((item) => {
        const d = new Date(
          item.due_date.includes('T') ? item.due_date : `${item.due_date}T00:00:00`
        );
        if (d <= in30Days) {
          due30Total += Number(item.amount);
        }
        if (d <= in7Days) {
          due7Total += Number(item.amount);
        }
      });

      setAllUnpaidBillsAmount(due30Total);
      setDueNext7DaysAmount(due7Total);
      setUpcomingBills(allUpcomingSorted.slice(0, 6));
      setBudgets(budgetsRes.data || []);
    } catch (error: any) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const currentBalance = income - expenses;
  const prevMonthBalance = prevMonthIncome - prevMonthExpenses;
  const totalBalance = prevMonthBalance + currentBalance;
  const freeBalanceAfterBills = currentBalance - allUnpaidBillsAmount;
  const savingsRate = income > 0 ? Math.max(((income - expenses) / income) * 100, -100) : 0;

  const daysElapsed = useMemo(() => {
    const now = new Date();
    if (timeFilter === 'month') {
      return Math.max(now.getDate(), 1);
    }
    if (customStartDate && customEndDate) {
      const diff =
        (new Date(customEndDate).getTime() - new Date(customStartDate).getTime()) /
        (1000 * 60 * 60 * 24);
      return Math.max(Math.ceil(diff), 1);
    }
    return Math.max(now.getDate(), 1);
  }, [timeFilter, customStartDate, customEndDate]);

  const dailyBurnRate = expenses / daysElapsed;

  const balanceChangePercent =
    prevMonthBalance !== 0
      ? ((currentBalance - prevMonthBalance) / Math.abs(prevMonthBalance)) * 100
      : currentBalance > 0
      ? 100
      : 0;

  const expenseChangePercent =
    prevMonthExpenses > 0
      ? ((expenses - prevMonthExpenses) / prevMonthExpenses) * 100
      : expenses > 0
      ? 100
      : 0;

  const categoryBreakdownData = useMemo(() => {
    const entries = Object.entries(periodExpensesByCategory) as [string, number][];
    entries.sort((a, b) => b[1] - a[1]);
    return entries.map(([catName, value], idx) => {
      const dbCat = dbCategories.find((c) => c.name === catName);
      const color = dbCat?.color || DEFAULT_HEX_COLORS[catName] || PALETTE[idx % PALETTE.length];
      return {
        rawName: catName,
        name: tCat(catName),
        value,
        color,
        percent: expenses > 0 ? (value / expenses) * 100 : 0,
      };
    });
  }, [periodExpensesByCategory, dbCategories, expenses, tCat]);

  const topExpenseCategory = categoryBreakdownData[0] || null;

  const cashflowTrendData = useMemo(() => {
    const groupedByDay: Record<string, { label: string; sortKey: number; Gastos: number; Ingresos: number }> = {};
    transactions.forEach((txItem) => {
      if (txItem.status === 'failed') return;
      const d = new Date(txItem.created_at);
      const dayKey = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (!groupedByDay[dayKey]) {
        groupedByDay[dayKey] = { label, sortKey: d.getTime(), Gastos: 0, Ingresos: 0 };
      }
      if (txItem.type === 'expense') {
        groupedByDay[dayKey].Gastos += Number(txItem.amount);
      } else {
        groupedByDay[dayKey].Ingresos += Number(txItem.amount);
      }
    });

    const sorted = Object.values(groupedByDay).sort((a, b) => a.sortKey - b.sortKey);
    return sorted.slice(-14);
  }, [transactions]);

  const getFilterLabel = () => {
    if (timeFilter === 'month') return t('home.thisMonth');
    if (timeFilter === 'custom' && customStartDate && customEndDate) {
      return `${new Date(customStartDate).toLocaleDateString()} – ${new Date(
        customEndDate
      ).toLocaleDateString()}`;
    }
    return t('home.customRange');
  };

  const filteredTransactions = transactions.filter((txItem) => {
    const typeMatch = filter === 'all' || txItem.type === filter;
    const statusMatch = statusFilter === 'all' || txItem.status === statusFilter;

    let searchMatch = true;
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      const titleMatch = (txItem.title || '').toLowerCase().includes(query);
      const subtitleMatch = (txItem.subtitle || '').toLowerCase().includes(query);
      const categoryMatch = (txItem.category || '').toLowerCase().includes(query);
      const translatedCatMatch = tCat(txItem.category || '').toLowerCase().includes(query);
      searchMatch = titleMatch || subtitleMatch || categoryMatch || translatedCatMatch;
    }

    return typeMatch && statusMatch && searchMatch;
  });

  return (
    <div className="space-y-8">
      {/* Welcome & Time Filter */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-headline font-extrabold text-3xl text-white tracking-tight">
            {t('home.welcome')}{userName ? `, ${userName}` : ''} 👋
          </h1>
          <p className="text-on-surface-variant mt-1">
            {t('home.summaryPrefix')} {getFilterLabel()}.
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          <div className="flex bg-surface-container-low/60 crystal-blur p-1 rounded-lg ghost-border">
            {(['month', 'custom'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeFilter(tf)}
                className={`px-4 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  timeFilter === tf
                    ? 'bg-primary text-on-primary shadow-md'
                    : 'text-on-surface-variant hover:text-white'
                }`}
              >
                {tf === 'month' ? t('home.month') : t('home.custom')}
              </button>
            ))}
          </div>

          {timeFilter === 'custom' && (
            <div className="flex items-center gap-2 bg-surface-container-low/60 crystal-blur p-2 rounded-lg ghost-border">
              <Calendar size={14} className="text-on-surface-variant shrink-0" />
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-transparent text-white text-xs font-label outline-none"
              />
              <span className="text-on-surface-variant text-xs">→</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-transparent text-white text-xs font-label outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Hero Section: Total Balance + Executive Sub-KPIs */}
      <section className="relative">
        {loading ? (
          <BalanceHeroSkeleton />
        ) : (
          <div className="bg-surface-variant/40 crystal-blur ghost-border rounded-2xl p-6 sm:p-8 overflow-hidden relative">
            <div className="absolute -right-16 -top-16 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="w-full relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-on-surface-variant font-bold tracking-widest text-xs uppercase">
                  {t('home.totalCumulativeBalance')}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-label font-semibold text-secondary bg-secondary/10 px-3 py-1 rounded-full">
                  <ShieldCheck size={14} /> {t('home.protectedLedger')}
                </span>
              </div>

              <div className="flex items-center gap-4 mt-2">
                <h2
                  className={`font-headline font-extrabold text-4xl sm:text-5xl md:text-6xl tracking-tight ${
                    totalBalance < 0 ? 'text-error-dim' : 'text-white'
                  }`}
                >
                  {formatCurrency(totalBalance)}
                </h2>
                {totalBalance < 0 && (
                  <div
                    className="bg-error-dim/20 text-error-dim p-2 rounded-full"
                    title="Negative Balance"
                  >
                    <TrendingDown size={28} />
                  </div>
                )}
              </div>

              {/* 4 Executive Breakdown Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border ring-1 ring-primary/20">
                  <span className="text-primary text-[10px] font-bold uppercase tracking-widest block mb-1">
                    {timeFilter === 'month' ? t('home.netFlowMonth') : t('home.netFlowPeriod')}
                  </span>
                  <span
                    className={`font-headline font-bold text-xl block ${
                      currentBalance < 0 ? 'text-error-dim' : 'text-white'
                    }`}
                  >
                    {formatCurrency(currentBalance)}
                  </span>
                  <span className="text-on-surface-variant text-[11px] mt-1 block">
                    {t('home.lastMonth')} {formatCurrency(prevMonthBalance)}
                  </span>
                </div>

                <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border">
                  <span className="text-secondary text-[10px] font-bold uppercase tracking-widest block mb-1">
                    {t('home.availableAfterBills')}
                  </span>
                  <span
                    className={`font-headline font-bold text-xl block ${
                      freeBalanceAfterBills < 0 ? 'text-error' : 'text-secondary'
                    }`}
                  >
                    {formatCurrency(freeBalanceAfterBills)}
                  </span>
                  <span className="text-on-surface-variant text-[11px] mt-1 block">
                    {t('home.deducting')} {formatCurrency(allUnpaidBillsAmount)} {t('home.inUpcomingBills')}
                  </span>
                </div>

                <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-tertiary text-[10px] font-bold uppercase tracking-widest">
                      {t('home.dailyBurnRate')}
                    </span>
                    <Flame size={13} className="text-tertiary" />
                  </div>
                  <span className="font-headline font-bold text-xl text-white block">
                    {formatCurrency(dailyBurnRate)}
                    <span className="text-xs font-normal text-on-surface-variant"> {t('home.perDay')}</span>
                  </span>
                  <span className="text-on-surface-variant text-[11px] mt-1 block">
                    {t('home.across')} {daysElapsed} {daysElapsed === 1 ? t('alerts.day') : t('alerts.days')} {t('home.inPeriod')}
                  </span>
                </div>

                <div className="bg-surface-container-low/50 rounded-xl p-4 ghost-border">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">
                      {t('home.savingsRateTrend')}
                    </span>
                    <PiggyBank size={14} className="text-primary" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-headline font-bold text-xl ${
                        savingsRate >= 20
                          ? 'text-secondary'
                          : savingsRate >= 0
                          ? 'text-white'
                          : 'text-error-dim'
                      }`}
                    >
                      {savingsRate.toFixed(1)}%
                    </span>
                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                        balanceChangePercent >= 0
                          ? 'bg-secondary/15 text-secondary'
                          : 'bg-error-dim/15 text-error-dim'
                      }`}
                    >
                      {balanceChangePercent >= 0 ? '+' : ''}
                      {balanceChangePercent.toFixed(0)}% {t('home.vsPrev')}
                    </span>
                  </div>
                  <span className="text-on-surface-variant text-[11px] mt-1 block">
                    {savingsRate >= 20
                      ? t('home.healthySavings')
                      : savingsRate > 0
                      ? t('home.moderateMargin')
                      : t('home.spendingExceeds')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4 Focused KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading ? (
          <>
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
          </>
        ) : (
          <>
            {/* 1. Income */}
            <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-5 flex items-center justify-between group hover:bg-surface-container-high transition-all duration-300">
              <div>
                <span className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                  {t('home.incomeReceived')}
                </span>
                <p className="text-2xl font-headline font-bold text-white mt-1">
                  {formatCurrency(income)}
                </p>
                <p className="text-[11px] text-secondary mt-1 font-medium">
                  {incomeCount} {t('home.completedDeposits')}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary shrink-0">
                <ArrowDownLeft size={24} />
              </div>
            </div>

            {/* 2. Expenses Performed */}
            <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-5 flex items-center justify-between group hover:bg-surface-container-high transition-all duration-300">
              <div className="min-w-0 pr-2">
                <span className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                  {t('home.expensesPerformed')}
                </span>
                <p className="text-2xl font-headline font-bold text-white mt-1">
                  {formatCurrency(expenses)}
                </p>
                <p className="text-[11px] text-on-surface-variant mt-1 truncate">
                  {topExpenseCategory ? (
                    <>
                      Top: <span className="text-error-dim font-semibold">{topExpenseCategory.name}</span> (
                      {topExpenseCategory.percent.toFixed(0)}%)
                    </>
                  ) : (
                    `${expenseCount} ${t('home.expensesLogged')}`
                  )}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-error-dim/10 flex items-center justify-center text-error-dim shrink-0">
                <ArrowUpRight size={24} />
              </div>
            </div>

            {/* 3. Upcoming Payments (Next 30 Days) */}
            <div
              onClick={() => setCurrentTab && setCurrentTab('bills')}
              className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-5 flex items-center justify-between group hover:bg-surface-container-high transition-all duration-300 cursor-pointer"
            >
              <div>
                <span className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                  {t('home.upcomingPayments30d')}
                </span>
                <p className="text-2xl font-headline font-bold text-white mt-1">
                  {formatCurrency(allUnpaidBillsAmount)}
                </p>
                <p className="text-[11px] text-tertiary mt-1 font-medium">
                  {dueNext7DaysAmount > 0
                    ? `${formatCurrency(dueNext7DaysAmount)} ${t('home.dueWithin7d')}`
                    : t('home.noUrgent7d')}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-tertiary/10 flex items-center justify-center text-tertiary shrink-0">
                <Clock size={24} />
              </div>
            </div>

            {/* 4. Recurring Subscriptions Cost */}
            <div
              onClick={() => setCurrentTab && setCurrentTab('bills')}
              className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-5 flex items-center justify-between group hover:bg-surface-container-high transition-all duration-300 cursor-pointer"
            >
              <div>
                <span className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                  {t('home.fixedSubscriptionsMo')}
                </span>
                <p className="text-2xl font-headline font-bold text-white mt-1">
                  {formatCurrency(monthlySubscriptionsCost)}
                </p>
                <p className="text-[11px] text-primary mt-1 font-medium">
                  {activeSubscriptionsCount} {t('home.activeRecurring')}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Repeat size={24} />
              </div>
            </div>
          </>
        )}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-1 space-y-6">
          {loading ? (
            <ChartSkeleton height="h-72" />
          ) : (
            <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-headline font-bold text-xl text-white">
                    {t('home.spendingOrbit')}
                  </h3>
                  <p className="text-on-surface-variant text-xs">
                    {t('home.whereMoneyWent')} ({expenseChangePercent >= 0 ? '+' : ''}
                    {expenseChangePercent.toFixed(0)}% {t('home.vsLastMo')})
                  </p>
                </div>
                {setCurrentTab && (
                  <button
                    onClick={() => setCurrentTab('budgets')}
                    className="text-primary text-xs font-bold hover:underline cursor-pointer"
                  >
                    {t('nav.budgets')}
                  </button>
                )}
              </div>

              <div className="relative flex items-center justify-center py-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                    <Pie
                      data={
                        categoryBreakdownData.length > 0
                          ? categoryBreakdownData
                          : [{ name: t('home.noExpensesPeriod'), value: 1, color: 'rgba(255,255,255,0.06)' }]
                      }
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={82}
                      paddingAngle={categoryBreakdownData.length > 1 ? 3 : 0}
                      stroke="none"
                      dataKey="value"
                      startAngle={90}
                      endAngle={-270}
                      cornerRadius={4}
                    >
                      {(categoryBreakdownData.length > 0
                        ? categoryBreakdownData
                        : [{ color: 'rgba(255,255,255,0.06)' }]
                      ).map((entry: any, idx: number) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">
                    {t('home.incomeSpent')}
                  </span>
                  <span className="text-2xl font-headline font-extrabold text-white">
                    {income > 0 ? Math.round((expenses / income) * 100) : expenses > 0 ? 100 : 0}%
                  </span>
                  <span className="text-[10px] text-on-surface-variant mt-0.5">
                    {formatCurrency(expenses)}
                  </span>
                </div>
              </div>

              {/* Top Spending Categories */}
              <div className="mt-4 space-y-3">
                <div className="flex justify-between items-center text-[10px] font-label font-bold uppercase tracking-widest text-on-surface-variant">
                  <span>{t('home.topCategoriesSpent')}</span>
                  <span>{t('home.share')}</span>
                </div>
                {categoryBreakdownData.length > 0 ? (
                  categoryBreakdownData.slice(0, 4).map((cat) => {
                    const matchedBudget = budgets.find((b) => b.category === cat.rawName);
                    const budgetLimit = matchedBudget ? Number(matchedBudget.limit_amount) : 0;
                    const budgetPercent =
                      budgetLimit > 0 ? Math.min((cat.value / budgetLimit) * 100, 100) : cat.percent;

                    return (
                      <div key={cat.rawName} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="text-white font-medium">{cat.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-white font-bold">{formatCurrency(cat.value)}</span>
                            <span className="text-on-surface-variant text-[10px] ml-1.5">
                              ({cat.percent.toFixed(0)}%)
                            </span>
                          </div>
                        </div>
                        <div className="w-full bg-surface-variant rounded-full h-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(budgetPercent, 4)}%`,
                              backgroundColor:
                                budgetLimit > 0 && cat.value >= budgetLimit
                                  ? '#ff6e84'
                                  : cat.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center text-on-surface-variant text-xs py-3">
                    {t('home.noExpensesPeriod')}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Upcoming Bills & Subscriptions Radar */}
          <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-headline font-bold text-lg text-white">
                  {t('home.upcomingBillsSubs')}
                </h3>
                <p className="text-on-surface-variant text-xs">
                  {t('home.nextScheduled')}
                </p>
              </div>
              {setCurrentTab && (
                <button
                  onClick={() => setCurrentTab('bills')}
                  className="text-primary text-xs font-bold hover:underline cursor-pointer"
                >
                  {t('home.manage')}
                </button>
              )}
            </div>

            {dueNext7DaysAmount > 0 && !loading && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-tertiary/10 border border-tertiary/20 flex items-center justify-between">
                <div className="flex items-center gap-2 text-tertiary text-xs font-semibold">
                  <AlertTriangle size={15} />
                  <span>{t('home.dueNext7Days')}</span>
                </div>
                <span className="font-headline font-bold text-white text-xs">
                  {formatCurrency(dueNext7DaysAmount)}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {loading ? (
                <>
                  <UpcomingBillRowSkeleton />
                  <UpcomingBillRowSkeleton />
                  <UpcomingBillRowSkeleton />
                </>
              ) : upcomingBills.length > 0 ? (
                upcomingBills.map((bill) => (
                  <div
                    key={bill.id}
                    onClick={() => setCurrentTab && setCurrentTab('bills')}
                    className="cursor-pointer"
                  >
                    <UpcomingBillItem item={bill} compact />
                  </div>
                ))
              ) : (
                <p className="text-on-surface-variant text-sm text-center py-4">
                  {t('home.noUpcomingBills')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Spending Cashflow Chart + Transactions List */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <ChartSkeleton height="h-52" />
          ) : (
            <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-headline font-bold text-xl text-white">
                    {t('home.spendingCashflowActivity')}
                  </h3>
                  <p className="text-on-surface-variant text-xs">
                    {t('home.dailyComparison')}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-error-dim font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-error-dim inline-block" /> {t('home.expenses')}
                  </span>
                  <span className="flex items-center gap-1.5 text-secondary font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block" /> {t('home.income')}
                  </span>
                </div>
              </div>

              {cashflowTrendData.length > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={cashflowTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#d73357" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#d73357" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#62fae3" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#62fae3" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis
                        dataKey="label"
                        stroke="#a3aac4"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#a3aac4"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="Ingresos"
                        name={t('home.income')}
                        stroke="#62fae3"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorIncome)"
                      />
                      <Area
                        type="monotone"
                        dataKey="Gastos"
                        name={t('home.expenses')}
                        stroke="#ff6e84"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorExpenses)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-40 flex items-center justify-center text-on-surface-variant text-sm">
                  {t('home.addTxToVisualize')}
                </div>
              )}
            </div>
          )}

          {/* Transactions Section */}
          <div className="flex items-center justify-between">
            <h3 className="font-headline font-bold text-2xl text-white">
              {t('home.recentTransactions')}
            </h3>
            <button
              onClick={() => setCurrentTab && setCurrentTab('transactions')}
              className="text-primary font-bold text-sm hover:underline decoration-2 underline-offset-4 transition-all cursor-pointer"
            >
              {t('home.viewAll')}
            </button>
          </div>

          {/* Enhanced Filters */}
          <div className="flex flex-col xl:flex-row gap-3 mb-4 justify-between items-start xl:items-center">
            <div className="flex flex-wrap gap-3">
              {/* Type Filter */}
              <div className="flex items-center gap-1 bg-surface-container-low/40 p-1 rounded-lg ghost-border w-full sm:w-auto overflow-x-auto scrollbar-hide">
                <div className="px-2 text-on-surface-variant shrink-0">
                  <Filter size={14} />
                </div>
                {(['all', 'income', 'expense'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all shrink-0 cursor-pointer ${
                      filter === f
                        ? f === 'income'
                          ? 'bg-secondary text-on-secondary shadow-sm'
                          : f === 'expense'
                          ? 'bg-error-dim text-white shadow-sm'
                          : 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-white'
                    }`}
                  >
                    {t(`filter.${f}`)}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-surface-container-low/40 p-1 rounded-lg ghost-border w-full sm:w-auto overflow-x-auto scrollbar-hide">
                <div className="px-2 text-on-surface-variant shrink-0">
                  <Activity size={14} />
                </div>
                {(['all', 'completed', 'pending', 'failed'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-3 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all shrink-0 cursor-pointer ${
                      statusFilter === s
                        ? 'bg-surface-container-highest text-white shadow-sm'
                        : 'text-on-surface-variant hover:text-white'
                    }`}
                  >
                    {t(`status.${s}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative flex items-center bg-surface-container-low/40 rounded-lg ghost-border overflow-hidden">
              <div className="pl-4 pr-2 text-on-surface-variant">
                <Search size={16} />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('home.searchPlaceholder')}
                className="w-full bg-transparent text-white text-sm py-3 pr-4 outline-none placeholder:text-on-surface-variant"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="pr-4 text-on-surface-variant hover:text-white cursor-pointer"
                >
                  <span className="text-xs font-bold uppercase tracking-wider">{t('home.clear')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl">
            {loading ? (
              <>
                <TransactionRowSkeleton />
                <TransactionRowSkeleton />
                <TransactionRowSkeleton />
                <TransactionRowSkeleton />
                <TransactionRowSkeleton />
              </>
            ) : filteredTransactions.length === 0 ? (
              <div className="p-8 text-center text-on-surface-variant bg-surface-container-low/30 rounded-xl ghost-border">
                {t('home.noTransactionsFilter')}
              </div>
            ) : (
              filteredTransactions.slice(0, 25).map((txItem) => {
                const dbCat = dbCategories.find((c) => c.name === txItem.category);
                const Icon = dbCat
                  ? getIconComponent(dbCat.icon)
                  : iconMap[txItem.category] || ShoppingCart;
                const style = colorMap[txItem.category] || {
                  color: 'text-primary',
                  bg: 'bg-primary/10',
                };
                const isIncome = txItem.type === 'income';
                const displayTitle =
                  txItem.title === txItem.category ? tCat(txItem.category) : txItem.title || tCat(txItem.category);

                return (
                  <div
                    key={txItem.id}
                    onClick={() => onEditTransaction && onEditTransaction(txItem)}
                    className="flex items-center justify-between p-4 bg-surface-container-low/40 rounded-lg ghost-border hover:bg-surface-container-high transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-full ${style.bg} flex items-center justify-center ${style.color}`}
                        style={
                          dbCat?.color
                            ? { backgroundColor: `${dbCat.color}20`, color: dbCat.color }
                            : undefined
                        }
                      >
                        <Icon size={24} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-white font-bold">{displayTitle}</h4>
                          {txItem.status === 'pending' && (
                            <span className="text-[8px] bg-tertiary/20 text-tertiary px-1.5 py-0.5 rounded-sm uppercase tracking-widest font-bold">
                              {t('status.pending')}
                            </span>
                          )}
                          {txItem.status === 'failed' && (
                            <span className="text-[8px] bg-error/20 text-error px-1.5 py-0.5 rounded-sm uppercase tracking-widest font-bold">
                              {t('status.failed')}
                            </span>
                          )}
                        </div>
                        <p className="text-on-surface-variant text-xs">
                          {new Date(txItem.created_at).toLocaleDateString()}{' '}
                          {txItem.subtitle ? `• ${tCat(txItem.subtitle)}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`${
                          isIncome ? 'text-secondary' : 'text-white'
                        } font-bold text-lg`}
                      >
                        {formatCurrencyWithSign(txItem.amount, isIncome)}
                      </p>
                      <div className="flex items-center justify-end gap-2 mt-0.5">
                        <span
                          className={`text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-sm ${
                            isIncome
                              ? 'bg-secondary/20 text-secondary'
                              : 'bg-error-dim/20 text-error-dim'
                          }`}
                        >
                          {t(`filter.${txItem.type}`)}
                        </span>
                        <p className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">
                          {tCat(txItem.category)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
