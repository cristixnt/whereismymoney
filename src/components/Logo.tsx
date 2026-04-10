import React from 'react';

export function Logo({ className = "", textClassName = "text-2xl" }: { className?: string, textClassName?: string }) {
  return (
    <div className={`inline-flex items-center justify-center border-[4px] px-2 py-1 ${className}`}>
      <span className={`font-headline font-black italic tracking-tighter uppercase leading-none ${textClassName}`}>
        WhereIsMyMoney
      </span>
    </div>
  );
}
