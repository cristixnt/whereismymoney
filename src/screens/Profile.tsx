import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, User, Bell, Shield, LogOut, ChevronRight, CreditCard, Save, X, Camera } from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';

export default function Profile({ onBack, onLogout }: { onBack: () => void, onLogout: () => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [avatar, setAvatar] = useState<string | null>(null);
  
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCurrency, setEditCurrency] = useState('USD');
  const [editAvatar, setEditAvatar] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currencies = [
    { code: 'USD', label: 'US Dollar ($)' },
    { code: 'EUR', label: 'Euro (€)' },
    { code: 'GBP', label: 'British Pound (£)' },
    { code: 'JPY', label: 'Japanese Yen (¥)' },
    { code: 'CAD', label: 'Canadian Dollar (C$)' },
    { code: 'AUD', label: 'Australian Dollar (A$)' },
    { code: 'INR', label: 'Indian Rupee (₹)' },
    { code: 'CNY', label: 'Chinese Yuan (¥)' },
    { code: 'BRL', label: 'Brazilian Real (R$)' },
    { code: 'MXN', label: 'Mexican Peso ($)' },
    { code: 'COP', label: 'Colombian Peso (COP)' },
  ];

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    if (!supabase) return;
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      
      if (user) {
        const userName = user.user_metadata?.full_name || 'User';
        const userEmail = user.email || '';
        const userCurrency = user.user_metadata?.currency || 'USD';
        const userAvatar = localStorage.getItem('user_avatar');
        
        setName(userName);
        setEmail(userEmail);
        setCurrency(userCurrency);
        setAvatar(userAvatar);
        
        setEditName(userName);
        setEditEmail(userEmail);
        setEditCurrency(userCurrency);
        setEditAvatar(userAvatar);
      }
    } catch (error: any) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 200;
        const MAX_HEIGHT = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setEditAvatar(dataUrl);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!supabase) return;
    setSaving(true);
    try {
      const updates: any = { data: { full_name: editName, currency: editCurrency } };
      
      if (editEmail !== email) {
        updates.email = editEmail;
      }

      const { error } = await supabase.auth.updateUser(updates);
      
      if (error) throw error;

      setName(editName);
      setEmail(editEmail);
      setCurrency(editCurrency);
      setAvatar(editAvatar);
      
      localStorage.setItem('user_currency', editCurrency);
      if (editAvatar) {
        localStorage.setItem('user_avatar', editAvatar);
        window.dispatchEvent(new Event('avatarUpdated'));
      } else {
        localStorage.removeItem('user_avatar');
        window.dispatchEvent(new Event('avatarUpdated'));
      }
      
      setIsEditing(false);
      
      if (editEmail !== email) {
        toast.success('Profile updated! Check your new email to confirm.');
      } else {
        toast.success('Profile updated successfully!');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditName(name);
    setEditEmail(email);
    setEditCurrency(currency);
    setEditAvatar(avatar);
    setIsEditing(false);
  };

  return (
    <div className="max-w-2xl mx-auto pb-10">
      <div className="flex items-center justify-between mb-8">
        <button onClick={onBack} className="flex items-center gap-2 text-on-surface-variant hover:text-white transition-colors">
          <ArrowLeft size={20} />
          <span className="font-label text-sm font-semibold tracking-wider uppercase">Back</span>
        </button>
        <h1 className="font-headline font-bold text-2xl tracking-tight">Profile</h1>
      </div>

      <div className="space-y-8">
        {/* User Info Card / Edit Form */}
        {loading ? (
          <div className="bg-surface-variant/40 crystal-blur ghost-border rounded-2xl p-6 flex justify-center items-center h-32">
            <span className="text-on-surface-variant">Loading profile...</span>
          </div>
        ) : isEditing ? (
          <section className="bg-surface-variant/40 crystal-blur ghost-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-headline font-bold text-xl text-white">Edit Profile</h2>
              <button onClick={handleCancel} className="text-on-surface-variant hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="flex flex-col items-center mb-6">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-full bg-surface-bright flex items-center justify-center overflow-hidden ghost-border shrink-0">
                    {editAvatar ? (
                      <img src={editAvatar} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User className="text-primary" size={40} />
                    )}
                  </div>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Camera className="text-white" size={24} />
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </div>
                <span className="text-xs text-on-surface-variant mt-2">Click to change photo</span>
              </div>

              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-surface-container-low/50 border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Email</label>
                <input 
                  type="email" 
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-surface-container-low/50 border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Preferred Currency</label>
                <select 
                  value={editCurrency}
                  onChange={(e) => setEditCurrency(e.target.value)}
                  className="w-full bg-surface-container-low/50 border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors appearance-none"
                >
                  {currencies.map(c => (
                    <option key={c.code} value={c.code} className="bg-surface-container-high text-white">
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="pt-4 flex justify-end gap-3">
                <button 
                  onClick={handleCancel}
                  disabled={saving}
                  className="px-6 py-3 rounded-xl bg-surface-container-high text-white font-headline font-bold hover:bg-surface-bright transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-on-primary font-headline font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  <Save size={18} />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="bg-surface-variant/40 crystal-blur ghost-border rounded-2xl p-6 flex items-center gap-6">
            <div className="w-20 h-20 rounded-full bg-surface-bright flex items-center justify-center overflow-hidden ghost-border shrink-0">
              {avatar ? (
                <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="text-primary" size={40} />
              )}
            </div>
            <div className="flex-1">
              <h2 className="font-headline font-extrabold text-2xl text-white">{name}</h2>
              <p className="text-on-surface-variant text-sm mt-1">{email}</p>
              <div className="flex items-center gap-2 mt-3">
                <div className="inline-flex items-center gap-1 bg-secondary/10 text-secondary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                  Pro Member
                </div>
                <div className="inline-flex items-center gap-1 bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                  {currency}
                </div>
              </div>
            </div>
            <button 
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 rounded-lg bg-surface-container-high text-white font-semibold text-sm hover:bg-surface-bright transition-colors ghost-border"
            >
              Edit
            </button>
          </section>
        )}

        {/* Settings List */}
        <section className="space-y-4">
          <h3 className="font-label text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-2">Account Settings</h3>
          <div className="bg-surface-container-low/60 crystal-blur rounded-2xl overflow-hidden ghost-border">
            <div className="divide-y divide-outline-variant/20">
              
              <button 
                onClick={() => setIsEditing(true)}
                className="w-full flex items-center justify-between p-5 hover:bg-surface-container-high transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary/20 transition-colors">
                    <User size={20} />
                  </div>
                  <span className="font-body font-semibold text-white">Personal Information</span>
                </div>
                <ChevronRight className="text-on-surface-variant" size={20} />
              </button>

              <button className="w-full flex items-center justify-between p-5 hover:bg-surface-container-high transition-colors group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary group-hover:bg-secondary/20 transition-colors">
                    <CreditCard size={20} />
                  </div>
                  <span className="font-body font-semibold text-white">Billing & Subscriptions</span>
                </div>
                <ChevronRight className="text-on-surface-variant" size={20} />
              </button>

              <button className="w-full flex items-center justify-between p-5 hover:bg-surface-container-high transition-colors group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-tertiary/10 flex items-center justify-center text-tertiary group-hover:bg-tertiary/20 transition-colors">
                    <Bell size={20} />
                  </div>
                  <span className="font-body font-semibold text-white">Notifications</span>
                </div>
                <ChevronRight className="text-on-surface-variant" size={20} />
              </button>

              <button className="w-full flex items-center justify-between p-5 hover:bg-surface-container-high transition-colors group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-400/10 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-400/20 transition-colors">
                    <Shield size={20} />
                  </div>
                  <span className="font-body font-semibold text-white">Security & Privacy</span>
                </div>
                <ChevronRight className="text-on-surface-variant" size={20} />
              </button>

            </div>
          </div>
        </section>

        {/* Logout */}
        <section className="pt-4">
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-error-dim/10 text-error-dim font-headline font-bold text-lg hover:bg-error-dim/20 active:scale-95 transition-all duration-300 ghost-border"
          >
            <LogOut size={20} />
            Sign Out
          </button>
        </section>
      </div>
    </div>
  );
}
