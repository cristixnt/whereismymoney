import React from 'react';

export function Skeleton({ className = '' }: { className?: string; key?: React.Key }) {
  return (
    <div
      className={`animate-pulse bg-surface-container-highest/60 rounded-lg ${className}`}
    />
  );
}

export function BalanceHeroSkeleton() {
  return (
    <div className="bg-surface-variant/40 crystal-blur ghost-border rounded-xl p-8 overflow-hidden space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-14 w-64 md:w-80 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-surface-container-low/40 rounded-lg p-4 ghost-border space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6 flex items-center justify-between">
      <div className="space-y-2.5 flex-1">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="w-12 h-12 rounded-2xl shrink-0" />
    </div>
  );
}

export function ChartSkeleton({ height = 'h-64' }: { height?: string }) {
  return (
    <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6 space-y-4">
      <div className="flex justify-between items-center">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className={`w-full ${height} flex items-center justify-center`}>
        <Skeleton className="w-full h-full rounded-xl" />
      </div>
    </div>
  );
}

export function TransactionRowSkeleton() {
  return (
    <div className="flex items-center justify-between p-4 bg-surface-container-low/40 rounded-lg ghost-border">
      <div className="flex items-center gap-4">
        <Skeleton className="w-12 h-12 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="space-y-2 flex flex-col items-end">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

export function BudgetCardSkeleton() {
  return (
    <div className="rounded-xl p-6 ghost-border flex flex-col justify-between min-h-[290px] bg-surface-container-low/60">
      <div className="flex justify-between items-start">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-12" />
      </div>
      <div className="flex items-center justify-center py-4">
        <Skeleton className="w-36 h-36 rounded-full" />
      </div>
      <div className="space-y-2 flex flex-col items-center">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}

export function BillCardSkeleton() {
  return (
    <div className="glass-card p-6 rounded-xl border border-white/5 space-y-4">
      <div className="flex justify-between items-start">
        <Skeleton className="w-12 h-12 rounded-2xl" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3.5 w-40" />
      </div>
      <div className="flex justify-between items-center pt-2">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-4 w-12" />
      </div>
    </div>
  );
}

export function UpcomingBillRowSkeleton() {
  return (
    <div className="p-4 rounded-lg bg-surface-container-low/60 space-y-2">
      <div className="flex justify-between items-center">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="flex justify-between items-center">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-7 w-14 rounded-lg" />
      </div>
    </div>
  );
}
