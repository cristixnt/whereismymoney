import React, { useState, useEffect, useRef } from 'react';
import { Bell, AlertTriangle, Calendar, Repeat, PieChart, CheckCircle2, X, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../lib/formatters';
import { usePrivacy } from '../context/PrivacyContext';
import { useLanguage } from '../context/LanguageContext';

interface AlertItem {
  id: string;
  type: 'overdue_bill' | 'upcoming_bill' | 'subscription' | 'budget_warning' | 'budget_exceeded';
  title: string;
  subtitle: string;
  amount: number;
  targetTab: 'bills' | 'budgets';
  severity: 'high' | 'medium' | 'low';
}

export default function NotificationsPopover({
  currentTab,
  setCurrentTab,
}: {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { isPrivacyMode } = usePrivacy();
  const { language, t, tCat } = useLanguage();

  useEffect(() => {
    fetchAlerts();
  }, [currentTab, language]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchAlerts = async () => {
    if (!supabase) return;
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const inSevenDays = new Date(today);
      inSevenDays.setDate(today.getDate() + 7);
      const sevenDaysStr = inSevenDays.toISOString().split('T')[0];

      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      startOfMonth.setHours(0, 0, 0, 0);

      const [billsRes, servicesRes, budgetsRes, txRes] = await Promise.all([
        supabase
          .from('bills')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_paid', false)
          .lte('due_date', sevenDaysStr)
          .order('due_date', { ascending: true }),
        supabase
          .from('recurring_services')
          .select('*')
          .eq('user_id', user.id)
          .lte('next_payment_date', sevenDaysStr)
          .order('next_payment_date', { ascending: true }),
        supabase.from('budgets').select('*').eq('user_id', user.id),
        supabase
          .from('transactions')
          .select('amount, category, type, status, created_at')
          .eq('user_id', user.id)
          .eq('type', 'expense')
          .neq('status', 'failed')
          .gte('created_at', startOfMonth.toISOString()),
      ]);

      const newAlerts: AlertItem[] = [];

      // 1. Bills alerts
      (billsRes.data || []).forEach((b: any) => {
        const dueDate = new Date(`${b.due_date}T00:00:00`);
        const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        const dayWord = Math.abs(diffDays) === 1 ? t('alerts.day') : t('alerts.days');
        if (diffDays < 0) {
          newAlerts.push({
            id: `bill-${b.id}`,
            type: 'overdue_bill',
            title: `${b.title} ${t('alerts.isOverdue')}`,
            subtitle: `${t('alerts.overdueDaysAgo')} ${Math.abs(diffDays)} ${dayWord}`,
            amount: Number(b.amount),
            targetTab: 'bills',
            severity: 'high',
          });
        } else if (diffDays === 0) {
          newAlerts.push({
            id: `bill-${b.id}`,
            type: 'overdue_bill',
            title: `${b.title} ${t('alerts.dueToday')}`,
            subtitle: t('alerts.pendingToday'),
            amount: Number(b.amount),
            targetTab: 'bills',
            severity: 'high',
          });
        } else {
          newAlerts.push({
            id: `bill-${b.id}`,
            type: 'upcoming_bill',
            title: `${t('alerts.upcomingBill')} ${b.title}`,
            subtitle: `${t('alerts.dueIn')} ${diffDays} ${dayWord}`,
            amount: Number(b.amount),
            targetTab: 'bills',
            severity: 'medium',
          });
        }
      });

      // 2. Recurring services alerts
      (servicesRes.data || []).forEach((s: any) => {
        if (s.is_active === false) return;
        const payDate = new Date(`${s.next_payment_date}T00:00:00`);
        const diffDays = Math.ceil((payDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        const dayWord = Math.abs(diffDays) === 1 ? t('alerts.day') : t('alerts.days');
        if (diffDays <= 0) {
          newAlerts.push({
            id: `svc-${s.id}`,
            type: 'subscription',
            title: `${t('alerts.subscription')} ${s.title}`,
            subtitle: diffDays === 0 ? t('alerts.chargedToday') : `${t('alerts.pendingCharge')} (${Math.abs(diffDays)}d)`,
            amount: Number(s.amount),
            targetTab: 'bills',
            severity: 'high',
          });
        } else {
          newAlerts.push({
            id: `svc-${s.id}`,
            type: 'subscription',
            title: `${t('alerts.renewal')} ${s.title}`,
            subtitle: `${t('alerts.in')} ${diffDays} ${dayWord} (${s.tag || 'Monthly'})`,
            amount: Number(s.amount),
            targetTab: 'bills',
            severity: 'medium',
          });
        }
      });

      // 3. Budget alerts
      const spentByCategory: Record<string, number> = {};
      (txRes.data || []).forEach((tItem: any) => {
        spentByCategory[tItem.category] = (spentByCategory[tItem.category] || 0) + Number(tItem.amount);
      });

      (budgetsRes.data || []).forEach((b: any) => {
        const limit = Number(b.limit_amount);
        if (limit <= 0) return;
        const computedSpent = spentByCategory[b.category] ?? Number(b.spent_amount || 0);
        const spent = Math.max(computedSpent, Number(b.spent_amount || 0));
        const percent = (spent / limit) * 100;
        const threshold = Number(b.alert_threshold || 80);

        if (percent >= 100) {
          newAlerts.push({
            id: `budget-${b.id}`,
            type: 'budget_exceeded',
            title: `${t('alerts.budgetExceeded')} ${tCat(b.category)}`,
            subtitle: `${t('alerts.budgetUsed')} ${percent.toFixed(0)}% ${t('alerts.ofLimit')}`,
            amount: spent,
            targetTab: 'budgets',
            severity: 'high',
          });
        } else if (percent >= threshold) {
          newAlerts.push({
            id: `budget-${b.id}`,
            type: 'budget_warning',
            title: `${t('alerts.budgetWarning')} ${tCat(b.category)}`,
            subtitle: `${percent.toFixed(0)}% ${t('alerts.ofMonthlyLimit')}`,
            amount: spent,
            targetTab: 'budgets',
            severity: 'medium',
          });
        }
      });

      newAlerts.sort((a, b) => (a.severity === 'high' && b.severity !== 'high' ? -1 : 1));
      setAlerts(newAlerts);
    } catch {
      // Ignore silent background check errors
    } finally {
      setLoading(false);
    }
  };

  const highSeverityCount = alerts.filter((a) => a.severity === 'high').length;

  return (
    <div ref={popoverRef} className="relative" data-privacy={isPrivacyMode}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchAlerts();
        }}
        className="relative w-10 h-10 rounded-full bg-surface-container-low/60 crystal-blur ghost-border flex items-center justify-center hover:bg-surface-container-high hover:text-white text-slate-300 transition-all active:scale-95 duration-200 cursor-pointer"
        title={t('header.alerts')}
      >
        <Bell size={20} />
        {alerts.length > 0 && (
          <span
            className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white shadow-lg ${
              highSeverityCount > 0 ? 'bg-error animate-pulse' : 'bg-primary text-on-primary'
            }`}
          >
            {alerts.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-slate-950/90 crystal-blur border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] z-50 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <div className="flex items-center gap-2">
              <h3 className="font-headline font-bold text-white text-base">{t('alerts.title')}</h3>
              {alerts.length > 0 && (
                <span className="text-[10px] font-label font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                  {alerts.length} {alerts.length === 1 ? t('alerts.active') : t('alerts.actives')}
                </span>
              )}
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-on-surface-variant hover:text-white transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-white/5">
            {loading && alerts.length === 0 ? (
              <div className="p-6 text-center text-on-surface-variant text-sm">
                {t('alerts.checking')}
              </div>
            ) : alerts.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-full bg-secondary/10 text-secondary flex items-center justify-center mb-1">
                  <CheckCircle2 size={24} />
                </div>
                <p className="text-white font-headline font-bold text-sm">{t('alerts.allGoodTitle')}</p>
                <p className="text-on-surface-variant text-xs">
                  {t('alerts.allGoodDesc')}
                </p>
              </div>
            ) : (
              alerts.map((alert) => {
                const isHigh = alert.severity === 'high';
                const Icon =
                  alert.type === 'subscription'
                    ? Repeat
                    : alert.type.startsWith('budget')
                    ? PieChart
                    : isHigh
                    ? AlertTriangle
                    : Calendar;

                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => {
                      setCurrentTab(alert.targetTab);
                      setIsOpen(false);
                    }}
                    className="w-full text-left p-4 hover:bg-white/5 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isHigh
                            ? 'bg-error/15 text-error'
                            : 'bg-primary/15 text-primary'
                        }`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-white font-semibold text-xs sm:text-sm truncate group-hover:text-primary transition-colors">
                          {alert.title}
                        </p>
                        <p className="text-on-surface-variant text-[11px] truncate">
                          {alert.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-headline font-bold text-xs sm:text-sm ${
                          isHigh ? 'text-error' : 'text-white'
                        }`}
                      >
                        {formatCurrency(alert.amount)}
                      </span>
                      <ChevronRight
                        size={14}
                        className="text-on-surface-variant group-hover:translate-x-0.5 transition-transform"
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
