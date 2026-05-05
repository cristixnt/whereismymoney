import { useState, useEffect } from 'react';
import { ArrowLeft, Utensils, Car, ShoppingBag, Banknote, Calendar, Clock, Paperclip, Home as HomeIcon, Trash2, Activity } from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { getCurrencySymbol, getLocaleSeparators } from '../lib/formatters';
import { NumericFormat } from 'react-number-format';
import { getIconComponent } from './Categories';

export default function AddTransaction({ onCancel, transactionToEdit, setCurrentTab }: { onCancel: () => void, transactionToEdit?: any, setCurrentTab?: (tab: string) => void }) {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food & Dining');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().split(' ')[0].substring(0, 5));
  const [status, setStatus] = useState<'completed' | 'pending' | 'failed'>('completed');
  const [loading, setLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [dbCategories, setDbCategories] = useState<any[]>([]);

  const { thousandSeparator, decimalSeparator } = getLocaleSeparators();

  useEffect(() => {
    fetchDbCategories();
  }, []);

  useEffect(() => {
    if (transactionToEdit) {
      setType(transactionToEdit.type);
      setAmount(transactionToEdit.amount.toString());
      setCategory(transactionToEdit.category);
      setNote(transactionToEdit.title !== transactionToEdit.category && transactionToEdit.title !== 'Income' && transactionToEdit.title !== 'Expense' ? transactionToEdit.title : '');
      setStatus(transactionToEdit.status || 'completed');
      
      if (transactionToEdit.created_at) {
        const d = new Date(transactionToEdit.created_at);
        setDate(d.toISOString().split('T')[0]);
        setTime(d.toTimeString().split(' ')[0].substring(0, 5));
      }
    }
  }, [transactionToEdit]);

  const fetchDbCategories = async () => {
    if (!supabase) return;
    try {
      const { data } = await supabase.from('categories').select('*').order('name', { ascending: true });
      if (data && data.length > 0) {
        setDbCategories(data);
      }
    } catch { /* fallback to hardcoded */ }
  };

  const defaultExpenseCategories = [
    { id: 'Food & Dining', label: 'Food', icon: Utensils, color: 'text-tertiary', hoverBg: 'group-hover:bg-tertiary/20', hoverBorder: 'group-hover:border-tertiary/40' },
    { id: 'Transport', label: 'Transport', icon: Car, color: 'text-error-dim', hoverBg: 'group-hover:bg-error-dim/20', hoverBorder: 'group-hover:border-error-dim/40' },
    { id: 'Shopping', label: 'Shopping', icon: ShoppingBag, color: 'text-indigo-400', hoverBg: 'group-hover:bg-indigo-500/20', hoverBorder: 'group-hover:border-indigo-500/40' },
    { id: 'Housing', label: 'Housing', icon: HomeIcon, color: 'text-primary', hoverBg: 'group-hover:bg-primary/20', hoverBorder: 'group-hover:border-primary/40' },
  ];

  const defaultIncomeCategories = [
    { id: 'Salary', label: 'Salary', icon: Banknote, color: 'text-secondary', hoverBg: 'group-hover:bg-secondary/20', hoverBorder: 'group-hover:border-secondary/40' },
    { id: 'Business', label: 'Business', icon: Banknote, color: 'text-primary', hoverBg: 'group-hover:bg-primary/20', hoverBorder: 'group-hover:border-primary/40' },
  ];

  // Merge defaults with DB categories (DB categories added after defaults, deduped)
  const dbExpense = dbCategories.filter(c => c.type === 'expense');
  const dbIncome = dbCategories.filter(c => c.type === 'income');

  const defaultExpenseIds = new Set(defaultExpenseCategories.map(c => c.id));
  const defaultIncomeIds = new Set(defaultIncomeCategories.map(c => c.id));

  const extraExpense = dbExpense
    .filter(c => !defaultExpenseIds.has(c.name))
    .map(c => ({ id: c.name, label: c.name, icon: getIconComponent(c.icon), color: '', hexColor: c.color }));
  const extraIncome = dbIncome
    .filter(c => !defaultIncomeIds.has(c.name))
    .map(c => ({ id: c.name, label: c.name, icon: getIconComponent(c.icon), color: '', hexColor: c.color }));

  const categories = type === 'expense'
    ? [...defaultExpenseCategories, ...extraExpense]
    : [...defaultIncomeCategories, ...extraIncome];

  const handleTypeChange = (newType: 'expense' | 'income') => {
    setType(newType);
    setCategory(newType === 'expense' ? defaultExpenseCategories[0].id : defaultIncomeCategories[0].id);
  };

  const handleAddTransaction = async () => {
    if (!amount || isNaN(Number(amount))) {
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
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('You must be logged in to save a transaction');
        return;
      }

      // Combine date and time
      const datetime = new Date(`${date}T${time}`).toISOString();

      const transactionData = {
        user_id: user.id,
        title: note || (type === 'income' ? 'Income' : 'Expense'),
        subtitle: category,
        amount: Number(amount),
        type,
        category,
        status,
        created_at: datetime
      };

      if (transactionToEdit) {
        const { error } = await supabase.from('transactions').update(transactionData).eq('id', transactionToEdit.id);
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
      const { error } = await supabase.from('transactions').delete().eq('id', transactionToEdit.id);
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
    <div className="max-w-2xl mx-auto pb-10">
      <div className="flex items-center justify-between mb-8">
        <button onClick={onCancel} className="flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors">
          <ArrowLeft size={20} />
          <span className="font-label text-sm font-semibold tracking-wider uppercase">Cancel</span>
        </button>
        <h1 className="font-headline font-bold text-2xl tracking-tight">
          {transactionToEdit ? 'Edit Entry' : 'New Entry'}
        </h1>
        {transactionToEdit ? (
          showDeleteConfirm ? (
            <div className="flex items-center gap-3 bg-error-container/20 px-3 py-1.5 rounded-lg border border-error/20">
              <span className="text-xs font-bold text-error-dim uppercase tracking-wider">Delete?</span>
              <button onClick={handleDeleteTransaction} className="text-xs bg-error text-white px-3 py-1 rounded-md font-bold hover:bg-error/90 transition-colors">Yes</button>
              <button onClick={() => setShowDeleteConfirm(false)} className="text-xs bg-surface-variant text-white px-3 py-1 rounded-md font-bold hover:bg-surface-container-highest transition-colors">No</button>
            </div>
          ) : (
            <button onClick={() => setShowDeleteConfirm(true)} className="text-error-dim hover:text-error transition-colors p-2 rounded-full hover:bg-error/10">
              <Trash2 size={20} />
            </button>
          )
        ) : (
          <div className="w-5"></div>
        )}
      </div>

      <div className="bg-surface-container-low/50 crystal-blur p-1.5 rounded-2xl flex mb-10 ghost-border shadow-lg">
        <button 
          onClick={() => handleTypeChange('expense')}
          className={`flex-1 py-3 rounded-xl font-headline font-bold text-sm tracking-wide transition-all duration-300 ${type === 'expense' ? 'bg-surface-container-highest text-white ghost-border' : 'text-on-surface-variant hover:text-on-surface'}`}
        >
          Expense
        </button>
        <button 
          onClick={() => handleTypeChange('income')}
          className={`flex-1 py-3 rounded-xl font-headline font-bold text-sm tracking-wide transition-all duration-300 ${type === 'income' ? 'bg-surface-container-highest text-white ghost-border' : 'text-on-surface-variant hover:text-on-surface'}`}
        >
          Income
        </button>
      </div>

      <div className="mb-12 text-center">
        <label className="font-label text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant mb-2 block">Transaction Amount</label>
        <div className="relative inline-flex items-baseline">
          <span className="text-4xl font-headline font-bold text-primary mr-2">{getCurrencySymbol()}</span>
          <NumericFormat 
            value={amount}
            onValueChange={(values) => setAmount(values.value)}
            thousandSeparator={thousandSeparator}
            decimalSeparator={decimalSeparator}
            decimalScale={2}
            placeholder="0.00" 
            className="bg-transparent border-none focus:ring-0 text-7xl font-headline font-extrabold tracking-tighter text-white placeholder-white/20 w-full text-center outline-none"
          />
        </div>
      </div>

      <div className="space-y-8">
        <section>
          <div className="flex justify-between items-end mb-5">
            <h2 className="font-headline font-bold text-lg text-white">Category</h2>
            <span 
              onClick={() => setCurrentTab && setCurrentTab('categories')}
              className="font-label text-xs font-semibold text-primary cursor-pointer hover:underline decoration-2 underline-offset-4 transition-all"
            >
              View All
            </span>
          </div>
          <div className="grid grid-cols-4 gap-4">
            {categories.map((cat: any) => {
              const Icon = cat.icon;
              const isSelected = category === cat.id;
              return (
                <button 
                  key={cat.id} 
                  onClick={() => setCategory(cat.id)}
                  className={`group flex flex-col items-center gap-3`}
                >
                  <div 
                    className={`w-full aspect-square bg-surface-container-high/40 crystal-blur rounded-2xl flex items-center justify-center transition-all duration-300 ${isSelected ? 'ring-2 ring-primary bg-primary/20' : 'ghost-border'} ${cat.hoverBg ? `${cat.hoverBg} ${cat.hoverBorder || ''}` : 'group-hover:bg-surface-container-highest'}`}
                    style={cat.hexColor ? { color: cat.hexColor } : undefined}
                  >
                    <Icon className={cat.color || ''} size={32} />
                  </div>
                  <span className={`font-label text-xs font-medium transition-colors ${isSelected ? 'text-white' : 'text-on-surface-variant group-hover:text-white'}`}>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-surface-container-low/40 crystal-blur rounded-3xl ghost-border p-6 shadow-xl">
          <div className="grid grid-cols-2 gap-6 divide-x divide-outline-variant/20">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Calendar className="text-primary" size={20} />
              </div>
              <div className="w-full">
                <p className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant mb-0.5">Date</p>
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
                <p className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant mb-0.5">Time</p>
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
                <p className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant mb-0.5">Status</p>
                <select 
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="font-headline font-bold text-white bg-transparent border-none p-0 focus:ring-0 outline-none cursor-pointer w-full"
                >
                  <option value="completed" className="bg-surface-container-high text-white">Completed</option>
                  <option value="pending" className="bg-surface-container-high text-white">Pending</option>
                  <option value="failed" className="bg-surface-container-high text-white">Failed</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-headline font-bold text-lg text-white ml-2">Note</h2>
          <div className="relative">
            <textarea 
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-surface-container-low/50 crystal-blur ghost-border rounded-2xl p-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-1 focus:ring-primary/50 focus:border-primary/50 outline-none transition-all resize-none" 
              placeholder="Add a description or receipt details..." 
              rows={3}
            ></textarea>
            <div className="absolute right-4 bottom-4">
              <button className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center text-on-surface-variant hover:text-white transition-colors">
                <Paperclip size={18} />
              </button>
            </div>
          </div>
        </section>

        <div className="pt-6">
          <button 
            onClick={handleAddTransaction}
            disabled={loading}
            className="w-full py-5 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-headline font-extrabold text-lg tracking-tight shadow-[0_12px_24px_-8px_rgba(159,167,255,0.4)] hover:scale-[1.02] active:scale-95 transition-all duration-300 relative overflow-hidden group disabled:opacity-70 disabled:hover:scale-100"
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            {loading ? 'Saving...' : (transactionToEdit ? 'Save Changes' : 'Add Transaction')}
          </button>
        </div>
      </div>
    </div>
  );
}
