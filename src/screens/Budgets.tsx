import React, { useState, useEffect } from 'react';
import { TrendingUp, Utensils, Plane, Film, ShoppingBag, Pill, Edit2, AlertTriangle, Plus, X } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, getLocaleSeparators } from '../lib/formatters';
import { NumericFormat } from 'react-number-format';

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

export default function Budgets() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newLimit, setNewLimit] = useState('');
  const [dbCategories, setDbCategories] = useState<any[]>([]);

  const { thousandSeparator, decimalSeparator } = getLocaleSeparators();

  const iconMap: Record<string, any> = {
    'Food & Dining': Utensils,
    'Travel': Plane,
    'Entertainment': Film,
    'Shopping': ShoppingBag,
    'Health': Pill,
  };

  const colorMap: Record<string, any> = {
    'Food & Dining': { color: 'text-tertiary', bg: 'bg-tertiary/10', hexColor: '#ff86c3', progressBg: 'from-tertiary to-tertiary-container', shadow: 'shadow-[0_0_12px_rgba(255,134,195,0.4)]' },
    'Travel': { color: 'text-secondary', bg: 'bg-secondary/10', hexColor: '#62fae3', progressBg: 'from-secondary to-secondary-container', shadow: 'shadow-[0_0_12px_rgba(98,250,227,0.4)]' },
    'Entertainment': { color: 'text-primary', bg: 'bg-primary/10', hexColor: '#9fa7ff', progressBg: 'from-primary to-primary-container', shadow: 'shadow-[0_0_12px_rgba(159,167,255,0.4)]' },
    'Shopping': { color: 'text-indigo-400', bg: 'bg-indigo-500/10', hexColor: '#818cf8', progressBg: 'bg-indigo-400', shadow: '' },
    'Health': { color: 'text-error-dim', bg: 'bg-error-dim/10', hexColor: '#d73357', progressBg: 'bg-error-dim', shadow: 'shadow-[0_0_12px_rgba(215,51,87,0.4)]' },
  };

  useEffect(() => {
    fetchBudgets();
    fetchCategories();
  }, []);

  const fetchBudgets = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from('budgets').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setBudgets(data || []);
    } catch (error: any) {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    if (!supabase) return;
    try {
      const { data } = await supabase.from('categories').select('*').eq('type', 'expense').order('name', { ascending: true });
      setDbCategories(data || []);
    } catch { /* ignore */ }
  };

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    
    if (!newCategory || !newLimit || isNaN(Number(newLimit))) {
      toast.error('Please enter valid details');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('budgets').insert({
        user_id: user.id,
        category: newCategory,
        limit_amount: Number(newLimit),
        spent_amount: 0,
      });

      if (error) throw error;

      toast.success('Budget added successfully!');
      setShowAddForm(false);
      setNewCategory('');
      setNewLimit('');
      fetchBudgets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add budget');
    }
  };

  const totalBudget = budgets.reduce((acc, b) => acc + Number(b.limit_amount), 0);
  const totalSpent = budgets.reduce((acc, b) => acc + Number(b.spent_amount), 0);
  const underBudget = totalBudget - totalSpent;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden p-1 rounded-xl bg-gradient-to-br from-primary/10 to-surface-variant/40 ghost-border shadow-2xl">
        <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full -top-24 -left-24"></div>
        <div className="relative p-8 md:p-12 flex flex-col items-start gap-4">
          <span className="font-label text-sm uppercase tracking-widest text-primary font-bold">Total Monthly Budget</span>
          <h1 className="font-headline font-extrabold text-5xl md:text-7xl text-white tracking-tight leading-none">{formatCurrency(totalBudget)}</h1>
          <div className="mt-4 flex items-center gap-3 bg-surface-container-highest/60 px-4 py-2 rounded-full crystal-blur">
            <TrendingUp className="text-secondary" size={16} />
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              {underBudget >= 0 ? `UNDER BUDGET BY ${formatCurrency(underBudget)}` : `OVER BUDGET BY ${formatCurrency(Math.abs(underBudget))}`}
            </span>
          </div>
        </div>
      </section>

      <div className="flex justify-between items-end mb-8">
        <div className="space-y-1">
          <h2 className="font-headline text-2xl font-bold text-white">Active Budgets</h2>
          <p className="text-on-surface-variant text-sm font-medium">Tracking your spending across {budgets.length} categories</p>
        </div>
        <button className="text-primary font-bold text-sm hover:underline decoration-2 underline-offset-4">View History</button>
      </div>

      {showAddForm && (
        <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-headline font-bold text-xl text-white">Add New Budget</h3>
            <button onClick={() => setShowAddForm(false)} className="text-on-surface-variant hover:text-white">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleAddBudget} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Category</label>
                {dbCategories.length > 0 ? (
                  <select 
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                  >
                    <option value="" className="bg-surface-container-high">Select a category</option>
                    {dbCategories.map((cat: any) => (
                      <option key={cat.id} value={cat.name} className="bg-surface-container-high">{cat.name}</option>
                    ))}
                  </select>
                ) : (
                  <input 
                    type="text" 
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="e.g. Groceries"
                    className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                  />
                )}
              </div>
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Limit Amount</label>
                <NumericFormat 
                  value={newLimit}
                  onValueChange={(values) => setNewLimit(values.value)}
                  thousandSeparator={thousandSeparator}
                  decimalSeparator={decimalSeparator}
                  decimalScale={2}
                  placeholder="0.00"
                  className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" className="px-6 py-3 rounded-xl bg-primary text-on-primary font-headline font-bold hover:bg-primary/90 transition-colors">
                Save Budget
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-10 text-on-surface-variant">Loading budgets...</div>
        ) : (
          budgets.map((b) => {
            const Icon = iconMap[b.category] || ShoppingBag;
            const style = colorMap[b.category] || colorMap['Shopping'];
            const spent = Number(b.spent_amount);
            const limit = Number(b.limit_amount);
            const percent = Math.min((spent / limit) * 100, 100);
            const warning = percent >= 90;
            const remaining = Math.max(limit - spent, 0);
            
            const chartData = [
              { name: 'Spent', value: spent > limit ? limit : spent },
              { name: 'Remaining', value: remaining }
            ];
            
            return (
              <div key={b.id} className={`group rounded-xl p-6 ghost-border hover:bg-surface-container-high transition-all duration-300 flex flex-col justify-between min-h-[280px] bg-surface-container-low ${warning ? 'border-error-dim/30 shadow-[0_0_15px_rgba(215,51,87,0.15)]' : ''}`}>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-headline font-bold text-lg text-white flex items-center gap-2">
                    {b.category}
                    {warning && <AlertTriangle className="text-error-dim" size={16} />}
                  </h3>
                  <button className="text-on-surface-variant hover:text-white transition-colors">
                    <Edit2 size={16} />
                  </button>
                </div>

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
                          cornerRadius={warning ? 0 : 4}
                        >
                          <Cell key="cell-0" fill={warning ? '#d73357' : style.hexColor} />
                          <Cell key="cell-1" fill="rgba(255,255,255,0.05)" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <div className={`p-3 rounded-full ${style.bg} ${warning ? 'text-error-dim bg-error-dim/10' : style.color}`}>
                        <Icon size={24} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-center">
                  <div className="flex justify-center items-baseline gap-1 mb-1">
                    <span className={`font-headline text-2xl font-bold ${warning ? 'text-error-dim' : 'text-white'}`}>
                      {formatCurrency(spent)}
                    </span>
                    <span className="font-body text-sm text-on-surface-variant">
                      / {formatCurrency(limit)}
                    </span>
                  </div>
                  <span className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant">
                    {percent.toFixed(0)}% Spent
                  </span>
                </div>
              </div>
            );
          })
        )}
        
        {!showAddForm && (
          <div 
            onClick={() => setShowAddForm(true)}
            className="group border-2 border-dashed border-outline-variant/30 rounded-xl p-6 hover:border-primary/50 transition-all duration-300 flex flex-col items-center justify-center min-h-[220px] cursor-pointer"
          >
            <div className="p-4 bg-surface-container-high rounded-full text-on-surface-variant group-hover:text-primary group-hover:bg-primary/10 transition-colors">
              <Plus size={32} />
            </div>
            <span className="mt-4 font-headline font-bold text-on-surface-variant group-hover:text-white transition-colors">Add Limit</span>
          </div>
        )}
      </div>
    </div>
  );
}
