import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  Film,
  Plus,
  X,
  Trash2,
  Repeat,
  CheckCircle2,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { formatCurrency, getLocaleSeparators } from '../lib/formatters';
import { NumericFormat } from 'react-number-format';
import UpcomingBillItem, {
  serviceIconMap,
  serviceColorMap,
  UpcomingBillData,
} from '../components/UpcomingBillItem';
import { usePrivacy } from '../context/PrivacyContext';
import { useLanguage } from '../context/LanguageContext';
import { BillCardSkeleton, UpcomingBillRowSkeleton, Skeleton } from '../components/Skeleton';

export default function Bills() {
  usePrivacy();
  const { t } = useLanguage();

  const [bills, setBills] = useState<any[]>([]);
  const [recurringServices, setRecurringServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [billStatusFilter, setBillStatusFilter] = useState<'all' | 'pending' | 'overdue' | 'paid'>(
    'all'
  );

  // Bills form state (Add & Edit)
  const [showBillForm, setShowBillForm] = useState(false);
  const [billToEdit, setBillToEdit] = useState<any | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newCategory, setNewCategory] = useState('Bills');
  const [newNotes, setNewNotes] = useState('');
  const [billDeleteConfirmId, setBillDeleteConfirmId] = useState<string | null>(null);

  // Recurring Services state (Add & Edit)
  const [showAddServiceForm, setShowAddServiceForm] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<any>(null);
  const [newServiceTitle, setNewServiceTitle] = useState('');
  const [newServiceAmount, setNewServiceAmount] = useState('');
  const [newServiceDate, setNewServiceDate] = useState('');
  const [newServiceTag, setNewServiceTag] = useState('Monthly');
  const [newServiceIcon, setNewServiceIcon] = useState('Film');
  const [showServiceDeleteConfirm, setShowServiceDeleteConfirm] = useState(false);

  const { thousandSeparator, decimalSeparator } = getLocaleSeparators();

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
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      const { data, error } = await supabase
        .from('bills')
        .select('*')
        .eq('user_id', user.id)
        .order('due_date', { ascending: true });
      if (error) throw error;
      setBills(data || []);
    } catch (error: any) {
      toast.error('Failed to load bills');
    }
  };

  const fetchRecurringServices = async () => {
    if (!supabase) return;
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      const { data, error } = await supabase
        .from('recurring_services')
        .select('*')
        .eq('user_id', user.id)
        .order('next_payment_date', { ascending: true });
      if (error) throw error;
      setRecurringServices(data || []);
    } catch (error: any) {
      toast.error('Failed to load recurring services');
    }
  };

  const resetBillForm = () => {
    setShowBillForm(false);
    setBillToEdit(null);
    setNewTitle('');
    setNewAmount('');
    setNewDate('');
    setNewCategory('Bills');
    setNewNotes('');
  };

  const openEditBill = (billItem: UpcomingBillData) => {
    const rawBill = bills.find((b) => b.id === billItem.id);
    if (!rawBill) return;
    setBillToEdit(rawBill);
    setNewTitle(rawBill.title);
    setNewAmount(String(rawBill.amount));
    setNewDate(rawBill.due_date);
    setNewCategory(rawBill.category || 'Bills');
    setNewNotes(rawBill.notes || '');
    setShowBillForm(true);
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    if (!newTitle || !newAmount || !newDate || isNaN(Number(newAmount))) {
      toast.error('Please enter valid details');
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fullPayload = {
        user_id: user.id,
        title: newTitle.trim(),
        amount: Number(newAmount),
        due_date: newDate,
        category: newCategory || 'Bills',
        notes: newNotes.trim() || null,
      };

      const basePayload = {
        user_id: user.id,
        title: newTitle.trim(),
        amount: Number(newAmount),
        due_date: newDate,
      };

      if (billToEdit) {
        let { error } = await supabase
          .from('bills')
          .update(fullPayload)
          .eq('id', billToEdit.id)
          .eq('user_id', user.id);

        if (error && error.message?.includes('column')) {
          const retry = await supabase
            .from('bills')
            .update(basePayload)
            .eq('id', billToEdit.id)
            .eq('user_id', user.id);
          error = retry.error;
        }
        if (error) throw error;
        toast.success('Bill updated successfully!');
      } else {
        let { error } = await supabase
          .from('bills')
          .insert({ ...fullPayload, is_paid: false });

        if (error && error.message?.includes('column')) {
          const retry = await supabase
            .from('bills')
            .insert({ ...basePayload, is_paid: false });
          error = retry.error;
        }
        if (error) throw error;
        toast.success('Bill added successfully!');
      }

      resetBillForm();
      fetchBills();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save bill');
    }
  };

  const handleMarkAsPaid = async (bill: any) => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: txData, error: txError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          title: bill.title,
          subtitle: 'Bills',
          amount: bill.amount,
          type: 'expense',
          category: bill.category || 'Bills',
          status: 'completed',
        })
        .select()
        .single();

      if (txError) throw txError;

      const { error } = await supabase
        .from('bills')
        .update({
          is_paid: true,
          transaction_id: txData.id,
        })
        .eq('id', bill.id)
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('Bill marked as paid!');
      fetchBills();
    } catch (error: any) {
      toast.error('Failed to update bill');
    }
  };

  const handlePayRecurringService = async (service: {
    id: string;
    title: string;
    amount: number;
    due_date: string;
    _tag?: string;
  }) => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const originalId = service.id.replace('svc-', '');
      const original = recurringServices.find((s) => String(s.id) === originalId);
      const tag = original?.tag || 'Monthly';

      const { error: txError } = await supabase.from('transactions').insert({
        user_id: user.id,
        title: service.title,
        subtitle: `Recurring (${tag})`,
        amount: service.amount,
        type: 'expense',
        category: original?.category || 'Bills',
        status: 'completed',
      });
      if (txError) throw txError;

      const current = new Date(
        service.due_date.includes('T') ? service.due_date : `${service.due_date}T00:00:00`
      );
      let next: Date;
      if (tag === 'Weekly') {
        next = new Date(current);
        next.setDate(current.getDate() + 7);
      } else if (tag === 'Annual') {
        next = new Date(current);
        next.setFullYear(current.getFullYear() + 1);
      } else {
        next = new Date(current);
        next.setMonth(current.getMonth() + 1);
      }
      const nextStr = next.toISOString().split('T')[0];

      const { error: updateError } = await supabase
        .from('recurring_services')
        .update({ next_payment_date: nextStr })
        .eq('id', originalId)
        .eq('user_id', user.id);
      if (updateError) throw updateError;

      toast.success(`${service.title} paid! Next payment: ${next.toLocaleDateString()}`);
      fetchRecurringServices();
    } catch (error: any) {
      toast.error(error.message || 'Failed to pay service');
    }
  };

  const handleDeleteBill = async (billItem: any) => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const rawBill = bills.find((b) => b.id === billItem.id) || billItem;

      if (rawBill.transaction_id) {
        const { error: txError } = await supabase
          .from('transactions')
          .delete()
          .eq('id', rawBill.transaction_id)
          .eq('user_id', user.id);
        if (txError) throw txError;
      }
      const { error } = await supabase
        .from('bills')
        .delete()
        .eq('id', rawBill.id)
        .eq('user_id', user.id);
      if (error) throw error;
      toast.success('Bill deleted');
      setBillDeleteConfirmId(null);
      if (billToEdit?.id === rawBill.id) resetBillForm();
      fetchBills();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete bill');
    }
  };

  const handleRevertPaid = async (billItem: any) => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const rawBill = bills.find((b) => b.id === billItem.id) || billItem;

      if (rawBill.transaction_id) {
        const { error: txError } = await supabase
          .from('transactions')
          .delete()
          .eq('id', rawBill.transaction_id)
          .eq('user_id', user.id);
        if (txError) throw txError;
      }

      const { error } = await supabase
        .from('bills')
        .update({
          is_paid: false,
          transaction_id: null,
        })
        .eq('id', rawBill.id)
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('Bill reverted to unpaid');
      fetchBills();
    } catch (error: any) {
      toast.error('Failed to revert bill');
    }
  };

  const handleRemindMe = () => {
    toast.success('Reminder active! You can check upcoming alerts in the top-right bell.', {
      icon: '🔔',
      style: {
        borderRadius: '10px',
        background: '#192540',
        color: '#fff',
      },
    });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    if (
      !newServiceTitle ||
      !newServiceAmount ||
      !newServiceDate ||
      isNaN(Number(newServiceAmount))
    ) {
      toast.error('Please enter valid details');
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const serviceData = {
        user_id: user.id,
        title: newServiceTitle.trim(),
        amount: Number(newServiceAmount),
        next_payment_date: newServiceDate,
        tag: newServiceTag,
        icon: newServiceIcon,
      };

      if (serviceToEdit) {
        const { error } = await supabase
          .from('recurring_services')
          .update(serviceData)
          .eq('id', serviceToEdit.id)
          .eq('user_id', user.id);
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
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('recurring_services')
        .delete()
        .eq('id', serviceToEdit.id)
        .eq('user_id', user.id);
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
    if (!service) return;
    setServiceToEdit(service);
    setNewServiceTitle(service.title);
    setNewServiceAmount(service.amount.toString());
    setNewServiceDate(service.next_payment_date);
    setNewServiceTag(service.tag || 'Monthly');
    setNewServiceIcon(service.icon || 'Film');
    setShowAddServiceForm(true);
    setShowServiceDeleteConfirm(false);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingFromServices: UpcomingBillData[] = recurringServices
    .filter((s) => s.is_active !== false)
    .map((s) => ({
      id: `svc-${s.id}`,
      title: s.title,
      amount: Number(s.amount),
      due_date: s.next_payment_date,
      is_paid: false,
      _type: 'recurring' as const,
      _icon: s.icon,
      _tag: s.tag,
    }));

  const upcomingFromBills: UpcomingBillData[] = bills.map((b) => ({
    ...b,
    amount: Number(b.amount),
    _type: 'bill' as const,
  }));

  const allUpcoming = useMemo(() => {
    return [...upcomingFromBills, ...upcomingFromServices].sort(
      (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
    );
  }, [upcomingFromBills, upcomingFromServices]);

  const filteredUpcoming = useMemo(() => {
    return allUpcoming.filter((item) => {
      const dueDateObj = new Date(
        item.due_date.includes('T') ? item.due_date : `${item.due_date}T00:00:00`
      );
      dueDateObj.setHours(0, 0, 0, 0);
      const isOverdue = dueDateObj < today && !item.is_paid;

      if (billStatusFilter === 'paid') return Boolean(item.is_paid);
      if (billStatusFilter === 'overdue') return isOverdue;
      if (billStatusFilter === 'pending') return !item.is_paid && !isOverdue;
      return true;
    });
  }, [allUpcoming, billStatusFilter]);

  const totalUnpaidBills = bills
    .filter((b) => !b.is_paid)
    .reduce((acc, b) => acc + Number(b.amount), 0);

  const totalPaidBills = bills
    .filter((b) => b.is_paid)
    .reduce((acc, b) => acc + Number(b.amount), 0);

  const monthlySubRunRate = recurringServices
    .filter((s) => s.is_active !== false)
    .reduce((acc, s) => {
      const amt = Number(s.amount);
      if (s.tag === 'Weekly') return acc + amt * 4.33;
      if (s.tag === 'Annual') return acc + amt / 12;
      return acc + amt;
    }, 0);

  const overdueCount = allUpcoming.filter((item) => {
    const d = new Date(item.due_date.includes('T') ? item.due_date : `${item.due_date}T00:00:00`);
    d.setHours(0, 0, 0, 0);
    return d < today && !item.is_paid;
  }).length;

  return (
    <div className="space-y-10">
      {/* Header & KPI Cards */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-label text-xs uppercase tracking-[0.2em] text-primary font-bold">
              {t('bills.controlSubtitle')}
            </p>
            <h1 className="font-headline font-extrabold text-4xl sm:text-5xl md:text-6xl text-white tracking-tighter leading-tight">
              {t('bills.manageYour')} <span className="text-primary italic">{t('bills.financialFlow')}</span>
            </h1>
          </div>
          {overdueCount > 0 && !loading && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-error/15 border border-error/30 text-error text-xs font-bold uppercase tracking-wider">
              <AlertTriangle size={15} />
              {overdueCount} {t('bills.overduePayments')}
            </div>
          )}
        </div>

        {/* 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="font-label text-xs font-bold text-secondary uppercase tracking-widest">
                {t('bills.pendingBillsDue')}
              </span>
              <Wallet className="text-primary" size={22} />
            </div>
            {loading ? (
              <Skeleton className="h-10 w-40" />
            ) : (
              <>
                <span className="font-headline text-3xl sm:text-4xl font-bold text-white tracking-tight block">
                  {formatCurrency(totalUnpaidBills)}
                </span>
                <span className="text-on-surface-variant text-xs mt-1.5 block">
                  {bills.filter((b) => !b.is_paid).length} {t('bills.unpaidOneTime')}
                </span>
              </>
            )}
          </div>

          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="font-label text-xs font-bold text-primary uppercase tracking-widest">
                {t('bills.monthlySubscriptions')}
              </span>
              <Repeat className="text-primary" size={22} />
            </div>
            {loading ? (
              <Skeleton className="h-10 w-40" />
            ) : (
              <>
                <span className="font-headline text-3xl sm:text-4xl font-bold text-white tracking-tight block">
                  {formatCurrency(monthlySubRunRate)}
                  <span className="text-sm font-normal text-on-surface-variant"> {t('bills.perMo')}</span>
                </span>
                <span className="text-on-surface-variant text-xs mt-1.5 block">
                  {t('bills.acrossRecurring')} {recurringServices.length} {t('bills.recurringServicesCount')} ({formatCurrency(monthlySubRunRate * 12)} {t('bills.perYr')})
                </span>
              </>
            )}
          </div>

          <div className="glass-card p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="font-label text-xs font-bold text-tertiary uppercase tracking-widest">
                {t('bills.settledPaidBills')}
              </span>
              <CheckCircle2 className="text-secondary" size={22} />
            </div>
            {loading ? (
              <Skeleton className="h-10 w-40" />
            ) : (
              <>
                <span className="font-headline text-3xl sm:text-4xl font-bold text-secondary tracking-tight block">
                  {formatCurrency(totalPaidBills)}
                </span>
                <span className="text-on-surface-variant text-xs mt-1.5 block">
                  {bills.filter((b) => b.is_paid).length} {t('bills.markedAsPaid')}
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Columns: Recurring Services */}
        <section className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-2xl font-bold text-white">
                {t('bills.recurringServices')}
              </h2>
              <p className="text-on-surface-variant text-xs mt-0.5">
                {t('bills.recurringDesc')}
              </p>
            </div>
            <button
              onClick={() => {
                if (showAddServiceForm && !serviceToEdit) {
                  resetServiceForm();
                } else {
                  resetServiceForm();
                  setShowAddServiceForm(true);
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/20 text-primary font-bold text-xs hover:bg-primary/30 transition-colors cursor-pointer"
            >
              {showAddServiceForm && !serviceToEdit ? <X size={15} /> : <Plus size={15} />}
              {showAddServiceForm && !serviceToEdit ? t('budgets.close') : t('bills.addService')}
            </button>
          </div>

          {showAddServiceForm && (
            <div className="glass-card rounded-2xl border border-white/10 p-5 mb-4 relative">
              {serviceToEdit && (
                <div className="absolute top-5 right-5">
                  {showServiceDeleteConfirm ? (
                    <div className="flex items-center gap-2 bg-error-container/20 px-2 py-1 rounded-lg border border-error/20">
                      <span className="text-[10px] font-bold text-error-dim uppercase">
                        {t('add.deleteConfirm')}
                      </span>
                      <button
                        type="button"
                        onClick={handleDeleteService}
                        className="text-[10px] bg-error text-white px-2 py-1 rounded font-bold cursor-pointer"
                      >
                        {t('add.yes')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowServiceDeleteConfirm(false)}
                        className="text-[10px] bg-surface-variant text-white px-2 py-1 rounded font-bold cursor-pointer"
                      >
                        {t('add.no')}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowServiceDeleteConfirm(true)}
                      className="text-error hover:text-error-dim transition-colors p-1 cursor-pointer"
                      title="Delete Service"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              )}
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-headline font-bold text-lg text-white">
                  {serviceToEdit ? t('bills.editService') : t('bills.addNewService')}
                </h3>
                {serviceToEdit && (
                  <button
                    onClick={resetServiceForm}
                    className="text-on-surface-variant hover:text-white mr-12 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              <form onSubmit={handleSaveService} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.title')}
                    </label>
                    <input
                      type="text"
                      value={newServiceTitle}
                      onChange={(e) => setNewServiceTitle(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                      placeholder="e.g. Netflix, Spotify, Gym"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.amount')}
                    </label>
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
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.nextPaymentDate')}
                    </label>
                    <input
                      type="date"
                      value={newServiceDate}
                      onChange={(e) => setNewServiceDate(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.frequencyPlan')}
                    </label>
                    <select
                      value={newServiceTag}
                      onChange={(e) => setNewServiceTag(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                    >
                      <option value="Monthly">{t('budgets.monthly')}</option>
                      <option value="Annual">{t('budgets.yearly')}</option>
                      <option value="Weekly">{t('budgets.weekly')}</option>
                      <option value="Family Plan">Family Plan</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.icon')}
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {Object.keys(serviceIconMap).map((iconName) => {
                        const Icon = serviceIconMap[iconName];
                        const isSelected = newServiceIcon === iconName;
                        return (
                          <button
                            key={iconName}
                            type="button"
                            onClick={() => setNewServiceIcon(iconName)}
                            className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                              isSelected
                                ? 'border-primary bg-primary/20 text-primary'
                                : 'border-outline-variant/30 bg-surface-container-high text-on-surface-variant hover:text-white'
                            }`}
                          >
                            <Icon size={20} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  {serviceToEdit ? t('bills.updateService') : t('bills.addService')}
                </button>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {loading ? (
              <>
                <BillCardSkeleton />
                <BillCardSkeleton />
                <BillCardSkeleton />
                <BillCardSkeleton />
              </>
            ) : recurringServices.length === 0 ? (
              <div className="col-span-full p-8 text-center text-on-surface-variant glass-card rounded-2xl border border-white/5">
                {t('bills.noRecurringFound')}
              </div>
            ) : (
              recurringServices.map((sub) => {
                const Icon = serviceIconMap[sub.icon] || Film;
                const style = serviceColorMap[sub.icon] || {
                  color: 'text-primary',
                  bg: 'bg-primary-container/20',
                };
                const payDateObj = new Date(`${sub.next_payment_date}T00:00:00`);
                const isSubOverdue = payDateObj < today;

                return (
                  <div
                    key={sub.id}
                    className={`glass-card p-6 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${
                      isSubOverdue
                        ? 'border-error/40 bg-error/5'
                        : 'border-white/5 hover:bg-slate-900/40'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div
                          className={`w-12 h-12 rounded-2xl ${style.bg} flex items-center justify-center ${style.color}`}
                        >
                          <Icon size={24} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isSubOverdue && (
                            <span className="font-label text-[9px] bg-error/20 text-error font-bold px-2 py-0.5 rounded-full uppercase">
                              {t('bills.due')}
                            </span>
                          )}
                          <span className="font-label text-[10px] bg-white/5 px-2.5 py-1 rounded-full text-on-surface-variant">
                            {sub.tag}
                          </span>
                        </div>
                      </div>
                      <h3 className="font-headline font-bold text-lg text-white">{sub.title}</h3>
                      <p className="text-on-surface-variant text-xs font-body mt-0.5 flex items-center gap-1.5">
                        <Calendar size={12} />
                        {t('bills.nextBilling')} {payDateObj.toLocaleDateString()}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center">
                      <span className="font-headline font-bold text-xl text-white">
                        {formatCurrency(sub.amount)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            handlePayRecurringService({
                              id: `svc-${sub.id}`,
                              title: sub.title,
                              amount: Number(sub.amount),
                              due_date: sub.next_payment_date,
                              _tag: sub.tag,
                            })
                          }
                          className="bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          {t('bills.logPayment')}
                        </button>
                        <button
                          onClick={() => openEditService(sub)}
                          className="text-on-surface-variant hover:text-white text-xs font-bold uppercase tracking-tighter hover:underline cursor-pointer"
                        >
                          {t('bills.edit')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right 5 Columns: Upcoming & One-Time Bills */}
        <section className="lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-2xl font-bold text-white">
                {t('bills.billsSchedule')}
              </h2>
              <p className="text-on-surface-variant text-xs mt-0.5">
                {t('bills.unifiedTimeline')}
              </p>
            </div>
            <button
              onClick={() => {
                if (showBillForm && !billToEdit) {
                  resetBillForm();
                } else {
                  resetBillForm();
                  setShowBillForm(true);
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/20 text-primary font-bold text-xs hover:bg-primary/30 transition-colors cursor-pointer"
            >
              {showBillForm && !billToEdit ? <X size={15} /> : <Plus size={15} />}
              {showBillForm && !billToEdit ? t('budgets.close') : t('bills.addBill')}
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex bg-surface-container-low/60 crystal-blur p-1 rounded-xl ghost-border">
            {(['all', 'pending', 'overdue', 'paid'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setBillStatusFilter(tab)}
                className={`flex-1 py-1.5 rounded-lg font-label text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  billStatusFilter === tab
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-white'
                }`}
              >
                {t(`status.${tab}`)}
              </button>
            ))}
          </div>

          {showBillForm && (
            <div className="glass-card rounded-2xl border border-white/10 p-5 mb-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-headline font-bold text-base text-white">
                  {billToEdit ? `${t('bills.editBill')} ${billToEdit.title}` : t('bills.addNewBill')}
                </h3>
                <button
                  type="button"
                  onClick={resetBillForm}
                  className="text-on-surface-variant hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleSaveBill} className="space-y-4">
                <div>
                  <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                    {t('bills.title')}
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                    placeholder="e.g. Electric Bill, Water, Internet"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.amount')}
                    </label>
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
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.dueDate')}
                    </label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('add.category')}
                    </label>
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                      placeholder="Bills"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">
                      {t('bills.noteOptional')}
                    </label>
                    <input
                      type="text"
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50"
                      placeholder="Account # or note"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  {billToEdit ? t('add.saveChanges') : t('bills.addBill')}
                </button>
              </form>
            </div>
          )}

          <div className="glass-card rounded-2xl border border-white/5 overflow-hidden p-4">
            <div className="flex flex-col gap-3">
              {loading ? (
                <>
                  <UpcomingBillRowSkeleton />
                  <UpcomingBillRowSkeleton />
                  <UpcomingBillRowSkeleton />
                </>
              ) : filteredUpcoming.length === 0 ? (
                <div className="p-6 text-center text-on-surface-variant text-sm">
                  {t('bills.noBillsFilter')}
                </div>
              ) : (
                filteredUpcoming.map((item) => (
                  <UpcomingBillItem
                    key={item.id}
                    item={item}
                    onPay={(i) => handleMarkAsPaid(i as any)}
                    onPayRecurring={(i) => handlePayRecurringService(i as any)}
                    onDelete={(i) => handleDeleteBill(i as any)}
                    onRemind={handleRemindMe}
                    onRevertPaid={(i) => handleRevertPaid(i as any)}
                    onEdit={(i) =>
                      openEditService(recurringServices.find((s) => `svc-${s.id}` === i.id))
                    }
                    onEditBill={(i) => openEditBill(i)}
                    deleteConfirmId={billDeleteConfirmId}
                    onDeleteConfirm={setBillDeleteConfirmId}
                  />
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
