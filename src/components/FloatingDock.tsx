import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  PlusCircle,
  PieChart,
  Repeat,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  GripHorizontal,
  GripVertical,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export type DockPosition = 'bottom' | 'left' | 'right';

interface FloatingDockProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export default function FloatingDock({
  currentTab,
  setCurrentTab,
}: FloatingDockProps) {
  const { t } = useLanguage();

  const [position, setPosition] = useState<DockPosition>(() => {
    const saved = localStorage.getItem('dock_position');
    if (saved === 'left' || saved === 'right' || saved === 'bottom') return saved;
    return 'bottom';
  });

  const [isMinimized, setIsMinimized] = useState<boolean>(() => {
    return localStorage.getItem('dock_minimized') === 'true';
  });

  const [isDragging, setIsDragging] = useState(false);
  const [dragHint, setDragHint] = useState<DockPosition | null>(null);
  const constraintsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('dock_position', position);
  }, [position]);

  useEffect(() => {
    localStorage.setItem('dock_minimized', String(isMinimized));
  }, [isMinimized]);

  const navItems = [
    { id: 'home', icon: LayoutDashboard, label: t('nav.home') },
    { id: 'add', icon: PlusCircle, label: t('nav.add'), isPrimary: true },
    { id: 'budgets', icon: PieChart, label: t('nav.budgets') },
    { id: 'bills', icon: Repeat, label: t('nav.bills') },
  ];

  const isVertical = position === 'left' || position === 'right';

  const cyclePosition = () => {
    const order: DockPosition[] = ['bottom', 'left', 'right'];
    const nextIdx = (order.indexOf(position) + 1) % order.length;
    setPosition(order[nextIdx]);
  };

  const handleDrag = (_event: any, info: any) => {
    const { x, y } = info.point;
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (x < w * 0.25 && y < h * 0.85) {
      setDragHint('left');
    } else if (x > w * 0.75 && y < h * 0.85) {
      setDragHint('right');
    } else {
      setDragHint('bottom');
    }
  };

  const handleDragEnd = (_event: any, info: any) => {
    setIsDragging(false);
    setDragHint(null);
    const { x, y } = info.point;
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (x < w * 0.25 && y < h * 0.85) {
      setPosition('left');
    } else if (x > w * 0.75 && y < h * 0.85) {
      setPosition('right');
    } else {
      setPosition('bottom');
    }
  };

  const getContainerPositionClass = () => {
    if (position === 'left') {
      return 'fixed left-0 top-1/2 -translate-y-1/2 z-50 flex items-center';
    }
    if (position === 'right') {
      return 'fixed right-0 top-1/2 -translate-y-1/2 z-50 flex items-center justify-end';
    }
    return 'fixed bottom-0 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center';
  };

  return (
    <>
      {/* Drag drop-zone visual indicators when dragging */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none z-40"
          >
            {/* Left drop zone */}
            <div
              className={`absolute left-3 top-1/2 -translate-y-1/2 w-14 h-64 rounded-3xl border-2 border-dashed transition-all duration-200 flex items-center justify-center ${
                dragHint === 'left'
                  ? 'border-primary bg-primary/15 scale-105 shadow-[0_0_30px_rgba(159,167,255,0.3)]'
                  : 'border-white/15 bg-white/5'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary -rotate-90 whitespace-nowrap">
                {t('nav.leftEdge')}
              </span>
            </div>

            {/* Right drop zone */}
            <div
              className={`absolute right-3 top-1/2 -translate-y-1/2 w-14 h-64 rounded-3xl border-2 border-dashed transition-all duration-200 flex items-center justify-center ${
                dragHint === 'right'
                  ? 'border-primary bg-primary/15 scale-105 shadow-[0_0_30px_rgba(159,167,255,0.3)]'
                  : 'border-white/15 bg-white/5'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary rotate-90 whitespace-nowrap">
                {t('nav.rightEdge')}
              </span>
            </div>

            {/* Bottom drop zone */}
            <div
              className={`absolute bottom-4 left-1/2 -translate-x-1/2 w-80 h-16 rounded-3xl border-2 border-dashed transition-all duration-200 flex items-center justify-center ${
                dragHint === 'bottom'
                  ? 'border-primary bg-primary/15 scale-105 shadow-[0_0_30px_rgba(159,167,255,0.3)]'
                  : 'border-white/15 bg-white/5'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                {t('nav.bottomEdge')}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={constraintsRef} className={getContainerPositionClass()}>
        <AnimatePresence mode="wait">
          {isMinimized ? (
            /* Semi-Hidden Tab at the Edge */
            <motion.button
              key="minimized-tab"
              initial={{
                opacity: 0,
                x: position === 'left' ? -20 : position === 'right' ? 20 : 0,
                y: position === 'bottom' ? 20 : 0,
              }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMinimized(false)}
              title={t('nav.showMenu')}
              className={`group bg-slate-950/75 crystal-blur border border-white/15 shadow-[0_8px_32px_rgba(0,0,0,0.6)] hover:border-primary/50 hover:bg-surface-container-highest/90 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-primary ${
                position === 'left'
                  ? 'rounded-r-2xl py-6 px-2.5 border-l-0 hover:pl-4'
                  : position === 'right'
                  ? 'rounded-l-2xl py-6 px-2.5 border-r-0 hover:pr-4'
                  : 'rounded-t-2xl px-8 py-2.5 border-b-0 hover:pb-4'
              }`}
            >
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_#9fa7ff]" />
              {position === 'left' && <ChevronRight size={18} className="group-hover:translate-x-0.5 transition-transform" />}
              {position === 'right' && <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />}
              {position === 'bottom' && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-label font-bold uppercase tracking-widest text-on-surface">
                    {t('nav.menu')}
                  </span>
                  <ChevronUp size={16} className="group-hover:-translate-y-0.5 transition-transform" />
                </div>
              )}
            </motion.button>
          ) : (
            /* Expanded Draggable Floating Dock */
            <motion.nav
              key={`dock-${position}`}
              drag
              dragMomentum={false}
              dragElastic={0.15}
              onDragStart={() => setIsDragging(true)}
              onDrag={handleDrag}
              onDragEnd={handleDragEnd}
              whileDrag={{ scale: 1.05, cursor: 'grabbing' }}
              initial={{
                opacity: 0,
                scale: 0.92,
                x: position === 'left' ? -30 : position === 'right' ? 30 : 0,
                y: position === 'bottom' ? 30 : 0,
              }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className={`bg-slate-950/75 crystal-blur border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.65)] flex items-center ${
                isVertical
                  ? `flex-col py-3 px-2 gap-1.5 rounded-3xl ${
                      position === 'left' ? 'ml-3' : 'mr-3'
                    }`
                  : 'flex-row px-3 py-2 gap-1 sm:gap-2 rounded-full mb-4'
              }`}
            >
              {/* Drag & Position Switch Handle */}
              <div
                className={`flex items-center justify-center text-on-surface-variant/60 hover:text-white cursor-grab active:cursor-grabbing select-none ${
                  isVertical
                    ? 'w-full pb-1.5 mb-0.5 border-b border-white/10 flex-col gap-1'
                    : 'pr-1.5 mr-0.5 border-r border-white/10 gap-1'
                }`}
                title={t('nav.dragHint')}
                onClick={cyclePosition}
              >
                {isVertical ? <GripHorizontal size={15} /> : <GripVertical size={15} />}
              </div>

              {/* Navigation Buttons */}
              {navItems.map((item) => {
                const isActive = currentTab === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentTab(item.id)}
                    title={item.label}
                    className={`relative group flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer ${
                      isVertical
                        ? 'w-14 h-12 rounded-2xl flex-col'
                        : 'px-3.5 py-2 rounded-full flex-col sm:flex-row sm:gap-2'
                    } ${
                      item.isPrimary && !isActive
                        ? 'text-primary hover:bg-primary/15'
                        : isActive
                        ? 'text-white bg-primary/20 ring-1 ring-primary/40 shadow-[0_0_16px_rgba(159,167,255,0.25)]'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon
                      size={20}
                      className={item.isPrimary ? 'text-primary' : ''}
                    />
                    <span
                      className={`font-body font-semibold uppercase tracking-wider ${
                        isVertical
                          ? 'text-[8px] mt-1 leading-none truncate max-w-full px-0.5'
                          : 'text-[9px] sm:text-[11px] mt-0.5 sm:mt-0'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}

              {/* Semi-Hide / Minimize Button */}
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                title={t('nav.minimizeHint')}
                className={`text-on-surface-variant/70 hover:text-white hover:bg-white/10 rounded-full p-2 transition-colors cursor-pointer ${
                  isVertical
                    ? 'mt-0.5 pt-2 border-t border-white/10 w-full flex justify-center'
                    : 'ml-0.5 pl-2 border-l border-white/10'
                }`}
              >
                {position === 'left' && <ChevronLeft size={15} />}
                {position === 'right' && <ChevronRight size={15} />}
                {position === 'bottom' && <ChevronDown size={15} />}
              </button>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
