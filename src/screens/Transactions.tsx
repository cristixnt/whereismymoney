import { useState, useEffect } from 'react';
import { ArrowLeft, Filter, Activity, Search, Calendar, ShoppingCart, Banknote, Utensils, Plane, Film, ShoppingBag, Pill, Car, Briefcase, Home as HomeIcon, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, formatCurrencyWithSign } from '../lib/formatters';

interface TransactionsProps {
  onEditTransaction?: (transaction: any) => void;
  onBack?: () => void;
}

export default function Transactions({ onEditTransaction, onBack }: TransactionsProps) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 30;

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
    setPage(0);
    setTransactions([]);
    fetchTransactions(0, true);
  }, [filter, statusFilter, searchQuery, startDate, endDate]);

  const fetchTransactions = async (pageNum: number, reset = false) => {
    if (!supabase) return;
    try {
      setLoading(true);
      let query = supabase.from('transactions').select('*').order('created_at', { ascending: false });

      if (startDate) {
        query = query.gte('created_at', new Date(startDate).toISOString());
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query = query.lte('created_at', end.toISOString());
      }

      const { data, error } = await query.range(pageNum * PAGE_SIZE, (pageNum + 1) * PAGE_SIZE - 1);
      if (error) throw error;

      setHasMore((data?.length || 0) === PAGE_SIZE);

      if (reset) {
        setTransactions(data || []);
      } else {
        setTransactions(prev => [...prev, ...(data || [])]);
      }
    } catch (error: any) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchTransactions(nextPage);
  };

  const filteredTransactions = transactions.filter(t => {
    const typeMatch = filter === 'all' || t.type === filter;
    const statusMatch = statusFilter === 'all' || t.status === statusFilter;

    let searchMatch = true;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const titleMatch = (t.title || '').toLowerCase().includes(q);
      const noteMatch = (t.note || '').toLowerCase().includes(q);
      const categoryMatch = (t.category || '').toLowerCase().includes(q);
      searchMatch = titleMatch || noteMatch || categoryMatch;
    }

    return typeMatch && statusMatch && searchMatch;
  });

  // Group transactions by date
  const grouped = filteredTransactions.reduce<Record<string, any[]>>((acc, t) => {
    const dateKey = new Date(t.created_at).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="font-headline font-extrabold text-3xl text-white tracking-tight">Transactions</h1>
            <p className="text-on-surface-variant text-sm mt-0.5">
              {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''} found
            </p>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          {/* Type Filter */}
          <div className="flex items-center gap-1 bg-surface-container-low/40 p-1 rounded-lg ghost-border overflow-x-auto scrollbar-hide">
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
          <div className="flex items-center gap-1 bg-surface-container-low/40 p-1 rounded-lg ghost-border overflow-x-auto scrollbar-hide">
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

          {/* Date Range */}
          <div className="flex items-center gap-2 bg-surface-container-low/40 p-1 rounded-lg ghost-border">
            <div className="px-2 text-on-surface-variant shrink-0"><Calendar size={14} /></div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-white text-xs font-label outline-none"
            />
            <span className="text-on-surface-variant text-xs">→</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-white text-xs font-label outline-none"
            />
          </div>
        </div>

        {/* Search */}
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
            <button onClick={() => setSearchQuery('')} className="pr-4 text-on-surface-variant hover:text-white">
              <span className="text-xs font-bold uppercase tracking-wider">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Transaction List grouped by date */}
      {loading && transactions.length === 0 ? (
        <div className="p-12 text-center text-on-surface-variant">Loading transactions...</div>
      ) : filteredTransactions.length === 0 ? (
        <div className="p-12 text-center text-on-surface-variant">No transactions found.</div>
      ) : (
        <div className="space-y-6">
          {(Object.entries(grouped) as [string, any[]][]).map(([dateLabel, txs]) => (
            <div key={dateLabel}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-on-surface-variant text-xs font-bold uppercase tracking-widest">{dateLabel}</span>
                <div className="flex-1 h-px bg-outline-variant/20"></div>
              </div>
              <div className="space-y-3">
                {txs.map((t: any) => {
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
                          <p className="text-on-surface-variant text-xs">
                            {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {t.subtitle ? ` • ${t.subtitle}` : ''}
                          </p>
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
                })}
              </div>
            </div>
          ))}

          {/* Load More */}
          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                onClick={loadMore}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-surface-container-low/60 crystal-blur ghost-border rounded-lg text-primary font-bold text-sm hover:bg-surface-container-high transition-all disabled:opacity-50"
              >
                <ChevronDown size={16} />
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
