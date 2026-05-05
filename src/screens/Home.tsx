import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, ArrowDownLeft, ArrowUpRight, Sparkles, ChevronRight, Banknote, ShoppingCart, Home as HomeIcon, Car, Utensils, Plane, Film, ShoppingBag, Pill, Briefcase, Filter, Calendar, Activity, Search } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, formatCurrencyWithSign } from '../lib/formatters';
import UpcomingBillItem from '../components/UpcomingBillItem';

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface-container-highest/90 crystal-blur ghost-border p-3 rounded-lg shadow-xl">
        <p className="text-white font-headline font-bold text-sm">{payload[0].name}</p>
        <p className="text-primary font-bold">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

interface HomeProps {
  onEditTransaction?: (transaction: any) => void;
  setCurrentTab?: (tab: string) => void;
}

export default function Home({ onEditTransaction, setCurrentTab }: HomeProps) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);
  
  // Balance breakdown
  const [prevMonthIncome, setPrevMonthIncome] = useState(0);
  const [prevMonthExpenses, setPrevMonthExpenses] = useState(0);
  
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>('all');
  const [timeFilter, setTimeFilter] = useState<'month' | 'custom'>('month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [userName, setUserName] = useState('');
  const [upcomingBills, setUpcomingBills] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);

  const iconMap: Record<string, any> = {
    'Food & Dining': Utensils,
    'Travel': Plane,
    'Entertainment': Film,
    'Shopping': ShoppingBag,
    'Health': Pill,
    'Housing': HomeIcon,
    'Transport': Car,
    'Salary': Banknote,
    'Business': Briefcase,
  };

  const colorMap: Record<string, any> = {
    'Food & Dining': { color: 'text-tertiary', bg: 'bg-tertiary/10' },
    'Travel': { color: 'text-secondary', bg: 'bg-secondary/10' },
    'Entertainment': { color: 'text-primary', bg: 'bg-primary/10' },
    'Shopping': { color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    'Health': { color: 'text-error-dim', bg: 'bg-error-dim/10' },
    'Housing': { color: 'text-primary', bg: 'bg-primary/10' },
    'Transport': { color: 'text-error-dim', bg: 'bg-error-dim/10' },
    'Salary': { color: 'text-secondary', bg: 'bg-secondary/10' },
    'Business': { color: 'text-secondary', bg: 'bg-secondary/10' },
  };

  useEffect(() => {
    fetchDashboardData();
  }, [timeFilter, customStartDate, customEndDate]);

  const fetchDashboardData = async () => {
    if (!supabase) return;
    try {
      setLoading(true);
      
      // Get User
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserName(user.user_metadata?.full_name?.split(' ')[0] || 'User');
      }

      // Get Transactions
      let query = supabase.from('transactions').select('*').order('created_at', { ascending: false });
      
      if (timeFilter === 'month') {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0,0,0,0);
        query = query.gte('created_at', startOfMonth.toISOString());
      } else if (timeFilter === 'custom') {
        if (customStartDate) {
          query = query.gte('created_at', new Date(customStartDate).toISOString());
        }
        if (customEndDate) {
          const end = new Date(customEndDate);
          end.setHours(23, 59, 59, 999);
          query = query.lte('created_at', end.toISOString());
        }
      }
      
      const { data: txData, error: txError } = await query.limit(50);
      if (txError) throw txError;
      setTransactions(txData || []);

      // Get current period totals (without limit, for accurate balance)
      let totalsQuery = supabase.from('transactions').select('amount, type, status');
      if (timeFilter === 'month') {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0,0,0,0);
        totalsQuery = totalsQuery.gte('created_at', startOfMonth.toISOString());
      } else if (timeFilter === 'custom') {
        if (customStartDate) {
          totalsQuery = totalsQuery.gte('created_at', new Date(customStartDate).toISOString());
        }
        if (customEndDate) {
          const end = new Date(customEndDate);
          end.setHours(23, 59, 59, 999);
          totalsQuery = totalsQuery.lte('created_at', end.toISOString());
        }
      }
      const { data: totalsData } = await totalsQuery;

      let totalInc = 0;
      let totalExp = 0;
      totalsData?.forEach(t => {
        if (t.status !== 'failed') {
          if (t.type === 'income') totalInc += Number(t.amount);
          else totalExp += Number(t.amount);
        }
      });
      setIncome(totalInc);
      setExpenses(totalExp);

      // Get Previous Month transactions
      const prevMonthStart = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
      prevMonthStart.setHours(0, 0, 0, 0);
      const prevMonthEnd = new Date(new Date().getFullYear(), new Date().getMonth(), 0);
      prevMonthEnd.setHours(23, 59, 59, 999);

      const { data: prevData } = await supabase.from('transactions')
        .select('amount, type, status')
        .gte('created_at', prevMonthStart.toISOString())
        .lte('created_at', prevMonthEnd.toISOString());

      let prevInc = 0;
      let prevExp = 0;
      prevData?.forEach(t => {
        if (t.status !== 'failed') {
          if (t.type === 'income') prevInc += Number(t.amount);
          else prevExp += Number(t.amount);
        }
      });
      setPrevMonthIncome(prevInc);
      setPrevMonthExpenses(prevExp);

      // Get Upcoming Bills (from bills table + recurring_services)
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      const { data: billsData } = await supabase.from('bills')
        .select('*')
        .eq('is_paid', false)
        .order('due_date', { ascending: true });

      const { data: servicesData } = await supabase.from('recurring_services')
        .select('*')
        .order('next_payment_date', { ascending: true });

      const fromBills = (billsData || []).map((b: any) => ({
        id: b.id,
        title: b.title,
        amount: b.amount,
        due_date: b.due_date,
        _type: 'bill' as const,
      }));

      const fromServices = (servicesData || [])
        .filter((s: any) => {
          const payDate = new Date(s.next_payment_date);
          payDate.setHours(0, 0, 0, 0);
          return payDate >= now;
        })
        .map((s: any) => ({
          id: `svc-${s.id}`,
          title: s.title,
          amount: s.amount,
          due_date: s.next_payment_date,
          _type: 'recurring' as const,
          _tag: s.tag,
        }));

      const allUpcoming = [...fromBills, ...fromServices]
        .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
        .slice(0, 5);

      setUpcomingBills(allUpcoming);

      // Get Budgets
      const { data: budgetsData } = await supabase.from('budgets')
        .select('*')
        .order('spent_amount', { ascending: false });
      setBudgets(budgetsData || []);

    } catch (error: any) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const currentBalance = income - expenses;
  const prevMonthBalance = prevMonthIncome - prevMonthExpenses;
  const totalBalance = prevMonthBalance + currentBalance;

  // Real percentage change vs last month
  const balanceChangePercent = prevMonthBalance !== 0
    ? ((currentBalance - prevMonthBalance) / Math.abs(prevMonthBalance)) * 100
    : currentBalance > 0 ? 100 : 0;

  const getFilterLabel = () => {
    if (timeFilter === 'month') return 'this month';
    if (timeFilter === 'custom' && customStartDate && customEndDate) {
      return `${new Date(customStartDate).toLocaleDateString()} – ${new Date(customEndDate).toLocaleDateString()}`;
    }
    return 'custom range';
  };

  const filteredTransactions = transactions.filter(t => {
    const typeMatch = filter === 'all' || t.type === filter;
    const statusMatch = statusFilter === 'all' || t.status === statusFilter;
    
    let searchMatch = true;
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      const titleMatch = (t.title || '').toLowerCase().includes(query);
      const noteMatch = (t.note || '').toLowerCase().includes(query);
      const categoryMatch = (t.category || '').toLowerCase().includes(query);
      searchMatch = titleMatch || noteMatch || categoryMatch;
    }
    
    return typeMatch && statusMatch && searchMatch;
  });

  return (
    <div className="space-y-8">
      {/* Welcome & Time Filter */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-headline font-extrabold text-3xl text-white tracking-tight">
            Welcome back{userName ? `, ${userName}` : ''} 👋
          </h1>
          <p className="text-on-surface-variant mt-1">
            Here is your financial summary for {getFilterLabel()}.
          </p>
        </div>
        
        <div className="flex flex-col items-end gap-3">
          <div className="flex bg-surface-container-low/60 crystal-blur p-1 rounded-lg ghost-border">
            {['month', 'custom'].map(t => (
              <button 
                key={t}
                onClick={() => setTimeFilter(t as any)}
                className={`px-4 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all ${timeFilter === t ? 'bg-primary text-on-primary shadow-md' : 'text-on-surface-variant hover:text-white'}`}
              >
                {t}
              </button>
            ))}
          </div>
          
          {/* Custom date range picker */}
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

      {/* Enhanced Total Balance */}
      <section className="relative">
        <div className="bg-surface-variant/40 crystal-blur ghost-border rounded-xl p-8 overflow-hidden">
          <div className="w-full">
            <span className="text-on-surface-variant font-medium tracking-wide text-sm uppercase">Total Balance</span>
            <div className="flex items-center gap-4 mt-2">
              <h2 className={`font-headline font-extrabold text-5xl md:text-6xl tracking-tight ${totalBalance < 0 ? 'text-error-dim' : 'text-white'}`}>
                {formatCurrency(totalBalance)}
              </h2>
              {totalBalance < 0 && (
                <div className="bg-error-dim/20 text-error-dim p-2 rounded-full" title="Negative Balance">
                  <TrendingDown size={32} />
                </div>
              )}
            </div>

            {/* Balance breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div className="bg-surface-container-low/40 rounded-lg p-3 ghost-border">
                <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest block mb-1">Last Month</span>
                <span className={`font-headline font-bold text-lg ${prevMonthBalance < 0 ? 'text-error-dim' : 'text-white'}`}>
                  {formatCurrency(prevMonthBalance)}
                </span>
              </div>
              <div className="bg-surface-container-low/40 rounded-lg p-3 ghost-border ring-1 ring-primary/20">
                <span className="text-primary text-[10px] font-bold uppercase tracking-widest block mb-1">This Month</span>
                <span className={`font-headline font-bold text-lg ${currentBalance < 0 ? 'text-error-dim' : 'text-white'}`}>
                  {formatCurrency(currentBalance)}
                </span>
              </div>
              <div className="bg-surface-container-low/40 rounded-lg p-3 ghost-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">vs Last Month</span>
                </div>
                <div className="flex items-center gap-2">
                  {balanceChangePercent >= 0 ? (
                    <TrendingUp size={16} className="text-secondary" />
                  ) : (
                    <TrendingDown size={16} className="text-error-dim" />
                  )}
                  <span className={`font-headline font-bold text-lg ${balanceChangePercent >= 0 ? 'text-secondary' : 'text-error-dim'}`}>
                    {balanceChangePercent >= 0 ? '+' : ''}{balanceChangePercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-lg p-6 flex items-center justify-between group hover:bg-surface-container-high transition-all duration-300">
          <div>
            <span className="text-on-surface-variant text-sm font-medium">Income</span>
            <p className="text-3xl font-headline font-bold text-white mt-1">{formatCurrency(income)}</p>
          </div>
          <div className="w-14 h-14 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
            <ArrowDownLeft size={28} />
          </div>
        </div>
        <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-lg p-6 flex items-center justify-between group hover:bg-surface-container-high transition-all duration-300">
          <div>
            <span className="text-on-surface-variant text-sm font-medium">Expenses</span>
            <p className="text-3xl font-headline font-bold text-white mt-1">{formatCurrency(expenses)}</p>
          </div>
          <div className="w-14 h-14 rounded-full bg-error-dim/10 flex items-center justify-center text-error-dim">
            <ArrowUpRight size={28} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6">
            <h3 className="font-headline font-bold text-xl text-white mb-6">Wealth Orbit</h3>
            <div className="relative flex items-center justify-center py-6 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                  <Pie
                    data={[
                      { name: 'Expenses', value: expenses },
                      { name: 'Remaining', value: Math.max(income - expenses, 0) }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    stroke="none"
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                    cornerRadius={4}
                  >
                    <Cell key="cell-0" fill="#62fae3" />
                    <Cell key="cell-1" fill="rgba(255,255,255,0.05)" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">Spent</span>
                <span className="text-2xl font-headline font-extrabold text-white">
                  {income > 0 ? Math.round((expenses / income) * 100) : 0}%
                </span>
              </div>
            </div>
            <div className="mt-6 space-y-4">
              {budgets.length > 0 ? budgets.slice(0, 3).map((b, i) => {
                const percent = Math.min((Number(b.spent_amount) / Number(b.limit_amount)) * 100, 100);
                const colorClass = i === 0 ? 'bg-primary' : i === 1 ? 'bg-tertiary' : 'bg-secondary';
                return (
                  <div key={b.id}>
                    <div className="flex justify-between items-center text-sm mb-1">
                      <span className="text-on-surface-variant">{b.category}</span>
                      <span className="text-white font-medium">{percent.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-surface-variant rounded-full h-1.5 overflow-hidden">
                      <div className={`${colorClass} h-full rounded-full`} style={{ width: `${percent}%` }}></div>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-center text-on-surface-variant text-sm py-4">No budgets set up yet.</div>
              )}
            </div>
          </div>

          <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline font-bold text-lg text-white">Upcoming Bills</h3>
              <Calendar className="text-secondary" size={20} />
            </div>
            <div className="divide-y divide-white/5 flex flex-col gap-4">
              {upcomingBills.length > 0 ? upcomingBills.map(bill => (
                <UpcomingBillItem key={bill.id} item={bill} compact />
              )) : (
                <p className="text-on-surface-variant text-sm text-center py-2">No upcoming bills!</p>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-headline font-bold text-2xl text-white">Transactions</h3>
            <button 
              onClick={() => setCurrentTab && setCurrentTab('transactions')}
              className="text-primary font-bold text-sm hover:underline decoration-2 underline-offset-4 transition-all"
            >
              View All
            </button>
          </div>
          
          {/* Enhanced Filters */}
          <div className="flex flex-col xl:flex-row gap-3 mb-4 justify-between items-start xl:items-center">
            <div className="flex flex-wrap gap-3">
              {/* Type Filter */}
              <div className="flex items-center gap-1 bg-surface-container-low/40 p-1 rounded-lg ghost-border w-full sm:w-auto overflow-x-auto scrollbar-hide">
                <div className="px-2 text-on-surface-variant shrink-0"><Filter size={14} /></div>
                {['all', 'income', 'expense'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setFilter(f as any)}
                    className={`px-3 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all shrink-0 ${filter === f ? (f === 'income' ? 'bg-secondary text-on-secondary shadow-sm' : f === 'expense' ? 'bg-error-dim text-white shadow-sm' : 'bg-primary text-on-primary shadow-sm') : 'text-on-surface-variant hover:text-white'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-surface-container-low/40 p-1 rounded-lg ghost-border w-full sm:w-auto overflow-x-auto scrollbar-hide">
                <div className="px-2 text-on-surface-variant shrink-0"><Activity size={14} /></div>
                {['all', 'completed', 'pending', 'failed'].map(s => (
                  <button 
                    key={s}
                    onClick={() => setStatusFilter(s as any)}
                    className={`px-3 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all shrink-0 ${statusFilter === s ? 'bg-surface-container-highest text-white shadow-sm' : 'text-on-surface-variant hover:text-white'}`}
                  >
                    {s}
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
                placeholder="Search transactions by title, note, or category..."
                className="w-full bg-transparent text-white text-sm py-3 pr-4 outline-none placeholder:text-on-surface-variant"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="pr-4 text-on-surface-variant hover:text-white"
                >
                  <span className="text-xs font-bold uppercase tracking-wider">Clear</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-xl">
            {loading ? (
              <div className="p-8 text-center text-on-surface-variant">Loading transactions...</div>
            ) : filteredTransactions.length === 0 ? (
              <div className="p-8 text-center text-on-surface-variant">No transactions found for this filter.</div>
            ) : (
              filteredTransactions.map((t) => {
                const Icon = iconMap[t.category] || ShoppingCart;
                const style = colorMap[t.category] || { color: 'text-primary', bg: 'bg-primary/10' };
                const isIncome = t.type === 'income';
                
                return (
                  <div 
                    key={t.id} 
                    onClick={() => onEditTransaction && onEditTransaction(t)}
                    className="flex items-center justify-between p-4 bg-surface-container-low/40 rounded-lg ghost-border hover:bg-surface-container-high transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full ${style.bg} flex items-center justify-center ${style.color}`}>
                        <Icon size={24} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-white font-bold">{t.title || t.category}</h4>
                          {t.status === 'pending' && (
                            <span className="text-[8px] bg-tertiary/20 text-tertiary px-1.5 py-0.5 rounded-sm uppercase tracking-widest font-bold">Pending</span>
                          )}
                          {t.status === 'failed' && (
                            <span className="text-[8px] bg-error/20 text-error px-1.5 py-0.5 rounded-sm uppercase tracking-widest font-bold">Failed</span>
                          )}
                        </div>
                        <p className="text-on-surface-variant text-xs">{new Date(t.created_at).toLocaleDateString()} {t.subtitle ? `• ${t.subtitle}` : ''}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`${isIncome ? 'text-secondary' : 'text-white'} font-bold text-lg`}>
                        {formatCurrencyWithSign(t.amount, isIncome)}
                      </p>
                      <div className="flex items-center justify-end gap-2 mt-0.5">
                        <span className={`text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-sm ${isIncome ? 'bg-secondary/20 text-secondary' : 'bg-error-dim/20 text-error-dim'}`}>
                          {t.type}
                        </span>
                        <p className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">{t.category}</p>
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
