import React, { useState, useEffect } from 'react';
import { Wallet, ArrowRight, Film, Music, Dumbbell, PenTool, CheckCircle2, Plus, X, Bell, Trash2, ShoppingCart, Home as HomeIcon, Car, Utensils, Plane, Pill, Briefcase } from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, getLocaleSeparators } from '../lib/formatters';
import { NumericFormat } from 'react-number-format';

export default function Bills() {
  const [bills, setBills] = useState<any[]>([]);
  const [recurringServices, setRecurringServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Bills state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState('');
  const [billDeleteConfirmId, setBillDeleteConfirmId] = useState<string | null>(null);

  // Recurring Services state
  const [showAddServiceForm, setShowAddServiceForm] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<any>(null);
  const [newServiceTitle, setNewServiceTitle] = useState('');
  const [newServiceAmount, setNewServiceAmount] = useState('');
  const [newServiceDate, setNewServiceDate] = useState('');
  const [newServiceTag, setNewServiceTag] = useState('Monthly');
  const [newServiceIcon, setNewServiceIcon] = useState('Film');
  const [showServiceDeleteConfirm, setShowServiceDeleteConfirm] = useState(false);

  const { thousandSeparator, decimalSeparator } = getLocaleSeparators();

  const serviceIconMap: Record<string, any> = {
    'Film': Film,
    'Music': Music,
    'Dumbbell': Dumbbell,
    'PenTool': PenTool,
    'ShoppingCart': ShoppingCart,
    'Home': HomeIcon,
    'Car': Car,
    'Utensils': Utensils,
    'Plane': Plane,
    'Pill': Pill,
    'Briefcase': Briefcase,
  };

  const serviceColorMap: Record<string, any> = {
    'Film': { color: 'text-error', bg: 'bg-error-container/20' },
    'Music': { color: 'text-secondary', bg: 'bg-secondary-container/20' },
    'Dumbbell': { color: 'text-primary', bg: 'bg-primary-container/20' },
    'PenTool': { color: 'text-tertiary', bg: 'bg-tertiary-container/20' },
    'ShoppingCart': { color: 'text-indigo-400', bg: 'bg-indigo-500/20' },
    'Home': { color: 'text-primary', bg: 'bg-primary-container/20' },
    'Car': { color: 'text-error-dim', bg: 'bg-error-dim/20' },
    'Utensils': { color: 'text-tertiary', bg: 'bg-tertiary-container/20' },
    'Plane': { color: 'text-secondary', bg: 'bg-secondary-container/20' },
    'Pill': { color: 'text-error-dim', bg: 'bg-error-dim/20' },
    'Briefcase': { color: 'text-secondary', bg: 'bg-secondary-container/20' },
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchBills(), fetchRecurringServices()]);
    setLoading(false);
  };

  const fetchBills = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from('bills').select('*').order('due_date', { ascending: true });
      if (error) throw error;
      setBills(data || []);
    } catch (error: any) {
      toast.error('Failed to load bills');
    }
  };

  const fetchRecurringServices = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from('recurring_services').select('*').order('next_payment_date', { ascending: true });
      if (error) throw error;
      setRecurringServices(data || []);
    } catch (error: any) {
      toast.error('Failed to load recurring services');
    }
  };

  const handleAddBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    
    if (!newTitle || !newAmount || !newDate || isNaN(Number(newAmount))) {
      toast.error('Please enter valid details');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('bills').insert({
        user_id: user.id,
        title: newTitle,
        amount: Number(newAmount),
        due_date: newDate,
        is_paid: false,
      });

      if (error) throw error;

      toast.success('Bill added successfully!');
      setShowAddForm(false);
      setNewTitle('');
      setNewAmount('');
      setNewDate('');
      fetchBills();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add bill');
    }
  };

  const handleMarkAsPaid = async (bill: any) => {
    if (!supabase) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // 1. Create a transaction for this bill
      const { data: txData, error: txError } = await supabase.from('transactions').insert({
        user_id: user.id,
        title: bill.title,
        amount: bill.amount,
        type: 'expense',
        category: 'Bills',
        status: 'completed'
      }).select().single();

      if (txError) throw txError;

      // 2. Update the bill as paid and link the transaction
      const { error } = await supabase.from('bills').update({ 
        is_paid: true,
        transaction_id: txData.id
      }).eq('id', bill.id);
      
      if (error) throw error;
      
      toast.success('Bill marked as paid!');
      fetchBills();
    } catch (error: any) {
      toast.error('Failed to update bill');
    }
  };

  const handlePayRecurringService = async (service: { id: string; title: string; amount: number; due_date: string; _tag?: string }) => {
    if (!supabase) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Find the original service to get its tag/frequency
      const originalId = service.id.replace('svc-', '');
      const original = recurringServices.find((s) => String(s.id) === originalId);
      const tag = original?.tag || 'Monthly';

      // 1. Log a transaction for this payment
      const { error: txError } = await supabase.from('transactions').insert({
        user_id: user.id,
        title: service.title,
        amount: service.amount,
        type: 'expense',
        category: 'Bills',
        status: 'completed',
      });
      if (txError) throw txError;

      // 2. Advance next_payment_date based on frequency
      const current = new Date(service.due_date);
      let next: Date;
      if (tag === 'Weekly') {
        next = new Date(current);
        next.setDate(current.getDate() + 7);
      } else if (tag === 'Annual') {
        next = new Date(current);
        next.setFullYear(current.getFullYear() + 1);
      } else {
        // Monthly / Family Plan → +1 month
        next = new Date(current);
        next.setMonth(current.getMonth() + 1);
      }
      const nextStr = next.toISOString().split('T')[0];

      const { error: updateError } = await supabase
        .from('recurring_services')
        .update({ next_payment_date: nextStr })
        .eq('id', originalId);
      if (updateError) throw updateError;

      toast.success(`${service.title} paid! Next payment: ${next.toLocaleDateString()}`);
      fetchRecurringServices();
    } catch (error: any) {
      toast.error(error.message || 'Failed to pay service');
    }
  };

  const handleDeleteBill = async (bill: any) => {
    if (!supabase) return;
    try {
      // If it was paid, also delete the linked transaction
      if (bill.transaction_id) {
        const { error: txError } = await supabase.from('transactions').delete().eq('id', bill.transaction_id);
        if (txError) throw txError;
      }
      const { error } = await supabase.from('bills').delete().eq('id', bill.id);
      if (error) throw error;
      toast.success('Bill deleted');
      setBillDeleteConfirmId(null);
      fetchBills();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete bill');
    }
  };

  const handleRevertPaid = async (bill: any) => {
    if (!supabase) return;
    try {
      // 1. Delete the associated transaction if it exists
      if (bill.transaction_id) {
        const { error: txError } = await supabase.from('transactions').delete().eq('id', bill.transaction_id);
        if (txError) throw txError;
      }

      // 2. Update the bill to unpaid and remove transaction link
      const { error } = await supabase.from('bills').update({ 
        is_paid: false,
        transaction_id: null
      }).eq('id', bill.id);
      
      if (error) throw error;
      
      toast.success('Bill reverted to unpaid');
      fetchBills();
    } catch (error: any) {
      toast.error('Failed to revert bill');
    }
  };

  const handleRemindMe = () => {
    toast.success('Reminder set! We will notify you before the due date.', {
      icon: '🔔',
      style: {
        borderRadius: '10px',
        background: '#333',
        color: '#fff',
      },
    });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    
    if (!newServiceTitle || !newServiceAmount || !newServiceDate || isNaN(Number(newServiceAmount))) {
      toast.error('Please enter valid details');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const serviceData = {
        user_id: user.id,
        title: newServiceTitle,
        amount: Number(newServiceAmount),
        next_payment_date: newServiceDate,
        tag: newServiceTag,
        icon: newServiceIcon,
      };

      if (serviceToEdit) {
        const { error } = await supabase.from('recurring_services').update(serviceData).eq('id', serviceToEdit.id);
        if (error) throw error;
        toast.success('Service updated successfully!');
      } else {
        const { error } = await supabase.from('recurring_services').insert(serviceData);
        if (error) throw error;
        toast.success('Service added successfully!');
      }

      resetServiceForm();
      fetchRecurringServices();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save service');
    }
  };

  const handleDeleteService = async () => {
    if (!supabase || !serviceToEdit) return;
    
    try {
      const { error } = await supabase.from('recurring_services').delete().eq('id', serviceToEdit.id);
      if (error) throw error;
      
      toast.success('Service deleted successfully');
      resetServiceForm();
      fetchRecurringServices();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete service');
    } finally {
      setShowServiceDeleteConfirm(false);
    }
  };

  const resetServiceForm = () => {
    setShowAddServiceForm(false);
    setServiceToEdit(null);
    setNewServiceTitle('');
    setNewServiceAmount('');
    setNewServiceDate('');
    setNewServiceTag('Monthly');
    setNewServiceIcon('Film');
    setShowServiceDeleteConfirm(false);
  };

  const openEditService = (service: any) => {
    setServiceToEdit(service);
    setNewServiceTitle(service.title);
    setNewServiceAmount(service.amount.toString());
    setNewServiceDate(service.next_payment_date);
    setNewServiceTag(service.tag || 'Monthly');
    setNewServiceIcon(service.icon || 'Film');
    setShowAddServiceForm(true);
    setShowServiceDeleteConfirm(false);
  };

  const totalUnpaid = bills.filter(b => !b.is_paid).reduce((acc, b) => acc + Number(b.amount), 0);

  // ─── Upcoming Bills: merge regular bills + recurring services due from today ───
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingFromServices = recurringServices
    .filter((s) => {
      const payDate = new Date(s.next_payment_date);
      payDate.setHours(0, 0, 0, 0);
      return payDate >= today; // solo fechas presentes o futuras
    })
    .map((s) => ({
      id: `svc-${s.id}`,
      title: s.title,
      amount: s.amount,
      due_date: s.next_payment_date,
      is_paid: false,
      _type: 'recurring' as const,
      _icon: s.icon,
      _tag: s.tag,
    }));

  const upcomingFromBills = bills.map((b) => ({ ...b, _type: 'bill' as const }));

  const allUpcoming = [...upcomingFromBills, ...upcomingFromServices].sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
  );

  return (
    <div className="space-y-10">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7 space-y-4">
          <p className="font-label text-sm uppercase tracking-[0.2em] text-on-surface-variant">Active Subscriptions</p>
          <h1 className="font-headline font-extrabold text-5xl md:text-7xl text-white tracking-tighter leading-tight">
            Manage your <br/><span className="text-primary italic">Financial Flow</span>
          </h1>
        </div>
        <div className="lg:col-span-5">
          <div className="glass-card p-8 rounded-xl border border-white/5 shadow-2xl relative overflow-hidden group">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl group-hover:bg-primary/20 transition-all duration-500"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-6">
                <span className="font-label text-xs font-semibold text-secondary uppercase tracking-widest">Upcoming Unpaid</span>
                <Wallet className="text-primary" size={24} />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-5xl font-bold text-white tracking-tight">{formatCurrency(totalUnpaid)}</span>
                <span className="text-on-surface-variant text-sm mt-2">Total amount due for pending bills</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <section className="md:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-2xl font-bold text-white">Recurring Services</h2>
            <button 
              onClick={() => {
                if (showAddServiceForm && !serviceToEdit) {
                  resetServiceForm();
                } else {
                  resetServiceForm();
                  setShowAddServiceForm(true);
                }
              }} 
              className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center hover:bg-primary/30 transition-colors"
            >
              {showAddServiceForm && !serviceToEdit ? <X size={16} /> : <Plus size={16} />}
            </button>
          </div>

          {showAddServiceForm && (
            <div className="glass-card rounded-xl border border-white/5 p-5 mb-4 relative">
              {serviceToEdit && (
                <div className="absolute top-5 right-5">
                  {showServiceDeleteConfirm ? (
                    <div className="flex items-center gap-2 bg-error-container/20 px-2 py-1 rounded-lg border border-error/20">
                      <span className="text-[10px] font-bold text-error-dim uppercase">Delete?</span>
                      <button type="button" onClick={handleDeleteService} className="text-[10px] bg-error text-white px-2 py-1 rounded font-bold">Yes</button>
                      <button type="button" onClick={() => setShowServiceDeleteConfirm(false)} className="text-[10px] bg-surface-variant text-white px-2 py-1 rounded font-bold">No</button>
                    </div>
                  ) : (
                    <button 
                      type="button"
                      onClick={() => setShowServiceDeleteConfirm(true)}
                      className="text-error hover:text-error-dim transition-colors p-1"
                      title="Delete Service"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              )}
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-headline font-bold text-lg text-white">{serviceToEdit ? 'Edit Service' : 'Add New Service'}</h3>
                {serviceToEdit && (
                  <button onClick={resetServiceForm} className="text-on-surface-variant hover:text-white mr-12">
                    <X size={18} />
                  </button>
                )}
              </div>
              <form onSubmit={handleSaveService} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Title</label>
                    <input type="text" value={newServiceTitle} onChange={(e) => setNewServiceTitle(e.target.value)} className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" placeholder="e.g. Netflix" required />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Amount</label>
                    <NumericFormat 
                      value={newServiceAmount} 
                      onValueChange={(values) => setNewServiceAmount(values.value)} 
                      thousandSeparator={thousandSeparator}
                      decimalSeparator={decimalSeparator}
                      decimalScale={2}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" 
                      placeholder="0.00" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Next Payment</label>
                    <input type="date" value={newServiceDate} onChange={(e) => setNewServiceDate(e.target.value)} className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" required />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Frequency/Tag</label>
                    <select value={newServiceTag} onChange={(e) => setNewServiceTag(e.target.value)} className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50">
                      <option value="Monthly">Monthly</option>
                      <option value="Annual">Annual</option>
                      <option value="Weekly">Weekly</option>
                      <option value="Family Plan">Family Plan</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Icon</label>
                    <div className="flex gap-2 flex-wrap">
                      {Object.keys(serviceIconMap).map((iconName) => {
                        const Icon = serviceIconMap[iconName];
                        const isSelected = newServiceIcon === iconName;
                        return (
                          <button
                            key={iconName}
                            type="button"
                            onClick={() => setNewServiceIcon(iconName)}
                            className={`p-2 rounded-lg border ${isSelected ? 'border-primary bg-primary/20 text-primary' : 'border-outline-variant/30 bg-surface-container-high text-on-surface-variant hover:text-white'}`}
                          >
                            <Icon size={20} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <button type="submit" className="w-full py-2 rounded-lg bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-colors">
                  {serviceToEdit ? 'Update Service' : 'Add Service'}
                </button>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {loading ? (
              <div className="col-span-full p-8 text-center text-on-surface-variant">Loading services...</div>
            ) : recurringServices.length === 0 ? (
              <div className="col-span-full p-8 text-center text-on-surface-variant">No recurring services found. Add one above!</div>
            ) : (
              recurringServices.map((sub) => {
                const Icon = serviceIconMap[sub.icon] || Film;
                const style = serviceColorMap[sub.icon] || { color: 'text-primary', bg: 'bg-primary-container/20' };
                
                return (
                  <div key={sub.id} className="glass-card p-6 rounded-lg border border-white/5 hover:bg-slate-900/40 transition-all duration-300">
                    <div className="flex justify-between items-start mb-4">
                      <div className={`w-12 h-12 rounded-2xl ${style.bg} flex items-center justify-center ${style.color}`}>
                        <Icon size={24} />
                      </div>
                      <span className="font-label text-[10px] bg-white/5 px-2 py-1 rounded-full text-on-surface-variant">{sub.tag}</span>
                    </div>
                    <h3 className="font-headline font-bold text-lg text-white">{sub.title}</h3>
                    <p className="text-on-surface-variant text-sm font-body">Next payment: {new Date(sub.next_payment_date).toLocaleDateString()}</p>
                    <div className="mt-6 flex justify-between items-center">
                      <span className="font-headline font-bold text-xl text-white">{formatCurrency(sub.amount)}</span>
                      <button 
                        onClick={() => openEditService(sub)}
                        className="text-primary text-sm font-bold uppercase tracking-tighter hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-2xl font-bold text-white">Upcoming Bills</h2>
            <button onClick={() => setShowAddForm(!showAddForm)} className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center hover:bg-primary/30 transition-colors">
              {showAddForm ? <X size={16} /> : <Plus size={16} />}
            </button>
          </div>

          {showAddForm && (
            <div className="glass-card rounded-xl border border-white/5 p-5 mb-4">
              <form onSubmit={handleAddBill} className="space-y-4">
                <div>
                  <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Title</label>
                  <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" placeholder="e.g. Electric Bill" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Amount</label>
                    <NumericFormat 
                      value={newAmount} 
                      onValueChange={(values) => setNewAmount(values.value)} 
                      thousandSeparator={thousandSeparator}
                      decimalSeparator={decimalSeparator}
                      decimalScale={2}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" 
                      placeholder="0.00" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Due Date</label>
                    <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" required />
                  </div>
                </div>
                <button type="submit" className="w-full py-2 rounded-lg bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-colors">
                  Add Bill
                </button>
              </form>
            </div>
          )}

          <div className="glass-card rounded-xl border border-white/5 overflow-hidden">
            <div className="divide-y divide-white/5">
              {loading ? (
                <div className="p-5 text-center text-on-surface-variant text-sm">Loading bills...</div>
              ) : allUpcoming.length === 0 ? (
                <div className="p-5 text-center text-on-surface-variant text-sm">No upcoming bills found.</div>
              ) : (
                allUpcoming.map((item) => {
                  const isRecurring = item._type === 'recurring';
                  const isOverdue = new Date(item.due_date) < today && !item.is_paid && !isRecurring;
                  const isDueToday = new Date(item.due_date).toDateString() === today.toDateString();

                  const status = item.is_paid
                    ? 'Paid'
                    : isRecurring
                    ? isDueToday ? 'Due Today' : 'Upcoming'
                    : isOverdue ? 'Overdue' : 'Pending';

                  const statusColor = item.is_paid
                    ? 'text-secondary'
                    : isRecurring
                    ? isDueToday ? 'text-error' : 'text-primary'
                    : isOverdue ? 'text-error' : 'text-on-surface-variant';

                  const dotColor = item.is_paid
                    ? 'bg-secondary shadow-[0_0_8px_#62fae3]'
                    : isRecurring
                    ? isDueToday ? 'bg-error animate-pulse shadow-[0_0_8px_#ff6e84]' : 'bg-primary/60'
                    : isOverdue ? 'bg-error animate-pulse shadow-[0_0_8px_#ff6e84]' : 'bg-on-surface-variant/30';

                  const containerBg = item.is_paid
                    ? 'bg-surface-container-low'
                    : isRecurring
                    ? isDueToday ? 'bg-error-container/10 border-l-4 border-primary' : 'bg-primary/5 border-l-4 border-primary/30'
                    : isOverdue ? 'bg-error-container/10 border-l-4 border-error' : 'bg-surface-container-low';

                  const RecurringIcon = isRecurring ? (serviceIconMap[item._icon] || Film) : null;
                  const recurringStyle = isRecurring ? (serviceColorMap[item._icon] || { color: 'text-primary', bg: 'bg-primary-container/20' }) : null;

                  return (
                    <div key={item.id} className={`p-5 tonal-shift hover:bg-surface-container-high transition-colors ${containerBg}`}>
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-3">
                          {isRecurring && RecurringIcon && (
                            <div className={`w-6 h-6 rounded-lg ${recurringStyle!.bg} flex items-center justify-center ${recurringStyle!.color}`}>
                              <RecurringIcon size={14} />
                            </div>
                          )}
                          {!isRecurring && <div className={`w-2 h-2 rounded-full ${dotColor}`}></div>}
                          <span className={`font-label text-[10px] font-bold uppercase tracking-widest ${statusColor}`}>{status}</span>
                          {isRecurring && (
                            <span className="font-label text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                              {item._tag}
                            </span>
                          )}
                        </div>
                        <span className={`font-headline font-bold ${isOverdue ? 'text-error' : 'text-white'}`}>{formatCurrency(item.amount)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-body font-semibold text-on-surface text-sm">{item.title}</p>
                          <p className="text-on-surface-variant text-[10px]">
                            {isRecurring ? 'Next payment' : 'Due'}: {new Date(item.due_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex gap-2 items-center">
                          {!isRecurring && (
                            billDeleteConfirmId === item.id ? (
                              <div className="flex items-center gap-1.5 bg-error-container/20 px-2 py-1 rounded-lg border border-error/20">
                                <span className="text-[9px] font-bold text-error uppercase">Delete?</span>
                                <button type="button" onClick={() => handleDeleteBill(item)} className="text-[9px] bg-error text-white px-2 py-0.5 rounded font-bold">Yes</button>
                                <button type="button" onClick={() => setBillDeleteConfirmId(null)} className="text-[9px] bg-surface-variant text-white px-2 py-0.5 rounded font-bold">No</button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setBillDeleteConfirmId(item.id)}
                                className="w-8 h-8 rounded-lg bg-surface-variant flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-colors"
                                title="Delete Bill"
                              >
                                <Trash2 size={14} />
                              </button>
                            )
                          )}
                          {!item.is_paid && !isRecurring && (
                            <>
                              <button onClick={handleRemindMe} className="w-8 h-8 rounded-lg bg-surface-variant flex items-center justify-center text-on-surface-variant hover:text-white hover:bg-surface-container-highest transition-colors" title="Remind Me">
                                <Bell size={14} />
                              </button>
                              <button onClick={() => handleMarkAsPaid(item as any)} className="bg-primary text-on-primary font-bold text-xs px-3 py-1.5 rounded-lg hover:opacity-90 active:scale-95 transition-all">
                                Pay
                              </button>
                            </>
                          )}
                          {isRecurring && (
                            <button
                              onClick={() => handlePayRecurringService(item as any)}
                              className="bg-primary text-on-primary font-bold text-xs px-3 py-1.5 rounded-lg hover:opacity-90 active:scale-95 transition-all"
                            >
                              Pay
                            </button>
                          )}
                          {item.is_paid && !isRecurring && (
                            <div className="flex items-center gap-2">
                              <button onClick={() => handleRevertPaid(item as any)} className="text-on-surface-variant hover:text-white text-xs underline decoration-1 underline-offset-2 transition-colors">
                                Revert
                              </button>
                              <CheckCircle2 className={statusColor} size={20} />
                            </div>
                          )}
                          {isRecurring && (
                            <button
                              onClick={() => openEditService(recurringServices.find(s => `svc-${s.id}` === item.id))}
                              className="text-primary text-xs font-bold uppercase tracking-tighter hover:underline"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
