import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Plus,
  X,
  Edit2,
  Trash2,
  Utensils,
  Plane,
  Film,
  ShoppingBag,
  Pill,
  Car,
  Banknote,
  Briefcase,
  Home as HomeIcon,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  Music,
  Palette,
  Shirt,
  Wifi,
  Zap,
  Coffee,
  Dumbbell,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { Skeleton } from '../components/Skeleton';
import { useLanguage } from '../context/LanguageContext';

const AVAILABLE_ICONS: { name: string; icon: any }[] = [
  { name: 'Sparkles', icon: Sparkles },
  { name: 'Utensils', icon: Utensils },
  { name: 'Car', icon: Car },
  { name: 'ShoppingBag', icon: ShoppingBag },
  { name: 'HomeIcon', icon: HomeIcon },
  { name: 'Banknote', icon: Banknote },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Plane', icon: Plane },
  { name: 'Film', icon: Film },
  { name: 'Pill', icon: Pill },
  { name: 'Gamepad2', icon: Gamepad2 },
  { name: 'Gift', icon: Gift },
  { name: 'GraduationCap', icon: GraduationCap },
  { name: 'Heart', icon: Heart },
  { name: 'Music', icon: Music },
  { name: 'Palette', icon: Palette },
  { name: 'Shirt', icon: Shirt },
  { name: 'Wifi', icon: Wifi },
  { name: 'Zap', icon: Zap },
  { name: 'Coffee', icon: Coffee },
  { name: 'Dumbbell', icon: Dumbbell },
  { name: 'BookOpen', icon: BookOpen },
];

const PRESET_COLORS = [
  '#9fa7ff',
  '#62fae3',
  '#ff86c3',
  '#818cf8',
  '#d73357',
  '#f59e0b',
  '#10b981',
  '#6366f1',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f43f5e',
  '#06b6d4',
  '#84cc16',
  '#e879f9',
];

export function getIconComponent(iconName: string) {
  return AVAILABLE_ICONS.find((i) => i.name === iconName)?.icon || ShoppingBag;
}

interface CategoriesProps {
  onBack?: () => void;
}

export default function Categories({ onBack }: CategoriesProps) {
  const { t, tCat } = useLanguage();

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  // Form state
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<'expense' | 'income'>('expense');
  const [formIcon, setFormIcon] = useState('ShoppingBag');
  const [formColor, setFormColor] = useState('#9fa7ff');

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    if (!supabase) return;
    try {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });
      if (error) throw error;
      setCategories(data || []);
    } catch (error: any) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormName('');
    setFormType('expense');
    setFormIcon('ShoppingBag');
    setFormColor('#9fa7ff');
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (cat: any) => {
    setFormName(cat.name);
    setFormType(cat.type);
    setFormIcon(cat.icon || 'ShoppingBag');
    setFormColor(cat.color || '#9fa7ff');
    setEditingId(cat.id);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!formName.trim()) {
      toast.error('Category name is required');
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const payload = {
        user_id: user.id,
        name: formName.trim(),
        type: formType,
        icon: formIcon,
        color: formColor,
      };

      if (editingId) {
        const { error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', editingId)
          .eq('user_id', user.id);
        if (error) throw error;
        toast.success('Category updated');
      } else {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
        toast.success('Category created');
      }

      resetForm();
      fetchCategories();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save category');
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw error;
      toast.success('Category deleted');
      setDeleteConfirmId(null);
      fetchCategories();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete category');
    }
  };

  const filtered = categories.filter((c) => typeFilter === 'all' || c.type === typeFilter);

  return (
    <div className="space-y-8 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="text-on-surface-variant hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <div>
            <h1 className="font-headline font-extrabold text-3xl text-white tracking-tight">
              {t('categories.title')}
            </h1>
            <p className="text-on-surface-variant text-sm mt-0.5">
              {t('categories.subtitle')}
            </p>
          </div>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-lg font-bold text-sm hover:bg-primary/90 active:scale-95 transition-all shadow-lg shadow-primary/20 cursor-pointer"
        >
          <Plus size={16} />
          {t('categories.addCategory')}
        </button>
      </div>

      {/* Type filter tabs */}
      <div className="flex bg-surface-container-low/60 crystal-blur p-1 rounded-lg ghost-border w-fit">
        {(['all', 'expense', 'income'] as const).map((tf) => (
          <button
            key={tf}
            onClick={() => setTypeFilter(tf)}
            className={`px-4 py-1.5 rounded-md font-label text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              typeFilter === tf
                ? 'bg-primary text-on-primary shadow-md'
                : 'text-on-surface-variant hover:text-white'
            }`}
          >
            {t(`filter.${tf}`)}
          </button>
        ))}
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <div className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-headline font-bold text-xl text-white">
              {editingId ? t('categories.editCategory') : t('categories.newCategory')}
            </h3>
            <button
              onClick={resetForm}
              className="text-on-surface-variant hover:text-white cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  {t('categories.name')}
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Groceries"
                  className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  {t('categories.type')}
                </label>
                <div className="flex bg-surface-container-high p-1 rounded-xl border border-outline-variant/30">
                  <button
                    type="button"
                    onClick={() => setFormType('expense')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                      formType === 'expense'
                        ? 'bg-error-dim text-white'
                        : 'text-on-surface-variant hover:text-white'
                    }`}
                  >
                    {t('add.expense')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType('income')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                      formType === 'income'
                        ? 'bg-secondary text-on-secondary'
                        : 'text-on-surface-variant hover:text-white'
                    }`}
                  >
                    {t('add.income')}
                  </button>
                </div>
              </div>
            </div>

            {/* Icon Picker */}
            <div>
              <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-3">
                {t('bills.icon')}
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_ICONS.map(({ name, icon: IconComp }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setFormIcon(name)}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                      formIcon === name
                        ? 'ring-2 ring-primary bg-primary/20 text-white'
                        : 'bg-surface-container-high/40 text-on-surface-variant hover:text-white ghost-border'
                    }`}
                  >
                    <IconComp size={18} />
                  </button>
                ))}
              </div>
            </div>

            {/* Color Picker */}
            <div>
              <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-3">
                {t('categories.color')}
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormColor(color)}
                    className={`w-8 h-8 rounded-full transition-all cursor-pointer ${
                      formColor === color
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-background scale-110'
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 rounded-xl bg-surface-variant text-on-surface-variant font-bold hover:bg-surface-container-highest transition-colors cursor-pointer"
              >
                {t('add.cancel')}
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-headline font-bold hover:bg-primary/90 transition-colors cursor-pointer"
              >
                {editingId ? t('add.saveChanges') : t('categories.createCategory')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Categories Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-5 space-y-4"
            >
              <Skeleton className="w-12 h-12 rounded-xl" />
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-surface-container-low/30 rounded-xl ghost-border">
          <p className="text-on-surface-variant text-lg mb-2">{t('categories.emptyTitle')}</p>
          <p className="text-on-surface-variant/60 text-sm">
            {t('categories.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((cat) => {
            const IconComp = getIconComponent(cat.icon);
            const isDeleting = deleteConfirmId === cat.id;

            return (
              <div
                key={cat.id}
                className="bg-surface-container-low/60 crystal-blur ghost-border rounded-xl p-5 group hover:bg-surface-container-high transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                  >
                    <IconComp size={24} />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => startEdit(cat)}
                      className="p-1.5 rounded-lg text-on-surface-variant hover:text-white hover:bg-surface-variant transition-colors cursor-pointer"
                    >
                      <Edit2 size={14} />
                    </button>
                    {isDeleting ? (
                      <div className="flex items-center gap-1 bg-error-container/20 px-2 py-1 rounded-lg border border-error/20">
                        <button
                          onClick={() => handleDelete(cat.id)}
                          className="text-[10px] bg-error text-white px-2 py-0.5 rounded font-bold hover:bg-error/90 cursor-pointer"
                        >
                          {t('add.yes')}
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          className="text-[10px] bg-surface-variant text-white px-2 py-0.5 rounded font-bold cursor-pointer"
                        >
                          {t('add.no')}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirmId(cat.id)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-error-dim hover:bg-error-dim/10 transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="font-headline font-bold text-white text-lg">{tCat(cat.name)}</h3>
                <span
                  className={`inline-block mt-2 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm ${
                    cat.type === 'income'
                      ? 'bg-secondary/20 text-secondary'
                      : 'bg-error-dim/20 text-error-dim'
                  }`}
                >
                  {t(`filter.${cat.type}`)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
