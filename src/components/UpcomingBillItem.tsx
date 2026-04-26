import React from 'react';
import { Film, Music, Dumbbell, PenTool, CheckCircle2, Bell, Trash2, ShoppingCart, Home as HomeIcon, Car, Utensils, Plane, Pill, Briefcase } from 'lucide-react';
import { formatCurrency } from '../lib/formatters';

// ─── Shared icon / color maps for recurring services ───
export const serviceIconMap: Record<string, any> = {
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

export const serviceColorMap: Record<string, { color: string; bg: string }> = {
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

// ─── Types ───
export interface UpcomingBillData {
  id: string;
  title: string;
  amount: number;
  due_date: string;
  is_paid?: boolean;
  _type: 'bill' | 'recurring';
  _icon?: string;
  _tag?: string;
}

export interface UpcomingBillItemProps {
  key?: React.Key;
  item: UpcomingBillData;
  /** Compact mode hides action buttons (used in Home sidebar) */
  compact?: boolean;
  /** Action handlers — only needed when compact is false */
  onPay?: (item: UpcomingBillData) => void;
  onPayRecurring?: (item: UpcomingBillData) => void;
  onDelete?: (item: UpcomingBillData) => void;
  onRemind?: () => void;
  onRevertPaid?: (item: UpcomingBillData) => void;
  onEdit?: (item: UpcomingBillData) => void;
  deleteConfirmId?: string | null;
  onDeleteConfirm?: (id: string | null) => void;
}

export default function UpcomingBillItem({
  item,
  compact = false,
  onPay,
  onPayRecurring,
  onDelete,
  onRemind,
  onRevertPaid,
  onEdit,
  deleteConfirmId,
  onDeleteConfirm,
}: UpcomingBillItemProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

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

  const RecurringIcon = isRecurring ? (serviceIconMap[item._icon || ''] || Film) : null;
  const recurringStyle = isRecurring ? (serviceColorMap[item._icon || ''] || { color: 'text-primary', bg: 'bg-primary-container/20' }) : null;

  return (
    <div className={`${compact ? 'p-3' : 'p-5'} rounded-lg tonal-shift hover:bg-surface-container-high transition-colors ${containerBg}`}>
      <div className="flex justify-between items-center mb-1.5">
        <div className="flex items-center gap-2">
          {isRecurring && RecurringIcon && (
            <div className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} rounded-lg ${recurringStyle!.bg} flex items-center justify-center ${recurringStyle!.color}`}>
              <RecurringIcon size={compact ? 12 : 14} />
            </div>
          )}
          {!isRecurring && <div className={`w-2 h-2 rounded-full ${dotColor}`}></div>}
          <span className={`font-label text-[10px] font-bold uppercase tracking-widest ${statusColor}`}>{status}</span>
          {isRecurring && item._tag && (
            <span className="font-label text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full uppercase tracking-wide">
              {item._tag}
            </span>
          )}
        </div>
        <span className={`font-headline font-bold ${compact ? 'text-sm' : ''} ${isOverdue ? 'text-error' : 'text-white'}`}>
          {formatCurrency(item.amount)}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <div>
          <p className={`font-body font-semibold text-on-surface ${compact ? 'text-xs' : 'text-sm'}`}>{item.title}</p>
          <p className="text-on-surface-variant text-[10px]">
            {isRecurring ? 'Next payment' : 'Due'}: {new Date(item.due_date).toLocaleDateString()}
          </p>
        </div>

        {/* Action buttons — only in full mode */}
        {!compact && (
          <div className="flex gap-2 items-center">
            {!isRecurring && (
              deleteConfirmId === item.id ? (
                <div className="flex items-center gap-1.5 bg-error-container/20 px-2 py-1 rounded-lg border border-error/20">
                  <span className="text-[9px] font-bold text-error uppercase">Delete?</span>
                  <button type="button" onClick={() => onDelete?.(item)} className="text-[9px] bg-error text-white px-2 py-0.5 rounded font-bold">Yes</button>
                  <button type="button" onClick={() => onDeleteConfirm?.(null)} className="text-[9px] bg-surface-variant text-white px-2 py-0.5 rounded font-bold">No</button>
                </div>
              ) : (
                <button
                  onClick={() => onDeleteConfirm?.(item.id)}
                  className="w-8 h-8 rounded-lg bg-surface-variant flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-colors"
                  title="Delete Bill"
                >
                  <Trash2 size={14} />
                </button>
              )
            )}
            {!item.is_paid && !isRecurring && (
              <>
                <button onClick={() => onRemind?.()} className="w-8 h-8 rounded-lg bg-surface-variant flex items-center justify-center text-on-surface-variant hover:text-white hover:bg-surface-container-highest transition-colors" title="Remind Me">
                  <Bell size={14} />
                </button>
                <button onClick={() => onPay?.(item)} className="bg-primary text-on-primary font-bold text-xs px-3 py-1.5 rounded-lg hover:opacity-90 active:scale-95 transition-all">
                  Pay
                </button>
              </>
            )}
            {isRecurring && (
              <button
                onClick={() => onPayRecurring?.(item)}
                className="bg-primary text-on-primary font-bold text-xs px-3 py-1.5 rounded-lg hover:opacity-90 active:scale-95 transition-all"
              >
                Pay
              </button>
            )}
            {item.is_paid && !isRecurring && (
              <div className="flex items-center gap-2">
                <button onClick={() => onRevertPaid?.(item)} className="text-on-surface-variant hover:text-white text-xs underline decoration-1 underline-offset-2 transition-colors">
                  Revert
                </button>
                <CheckCircle2 className={statusColor} size={20} />
              </div>
            )}
            {isRecurring && (
              <button
                onClick={() => onEdit?.(item)}
                className="text-primary text-xs font-bold uppercase tracking-tighter hover:underline"
              >
                Edit
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
