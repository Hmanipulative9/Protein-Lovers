'use client';

import React, { useState, useEffect } from 'react';
import { supabase, isMockMode } from '@/lib/supabase';
import { LogOut, CheckCircle, Save, Settings, Shield, Truck, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSiteSettings, saveSiteSettings, SiteSettings, toBanglaDigits } from '@/lib/utils';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [facebookUrl, setFacebookUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [deliveryInside, setDeliveryInside] = useState(80);
  const [deliveryOutside, setDeliveryOutside] = useState(130);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Auth route check
    const session = localStorage.getItem('protin_lovers_admin_session');
    if (!session) {
      router.push('/admin/login');
      return;
    }

    const loaded = getSiteSettings();
    setSettings(loaded);
    setFacebookUrl(loaded.facebookUrl);
    setWhatsappUrl(loaded.whatsappUrl);
    setEmailAddress(loaded.emailAddress);
    setDeliveryInside(loaded.deliveryInside);
    setDeliveryOutside(loaded.deliveryOutside);
    setMaintenanceMode(loaded.maintenanceMode);
    setAdminEmail(loaded.adminEmail);
    setAdminPassword(loaded.adminPassword);

    fetchNewOrdersCount();
  }, []);

  async function fetchNewOrdersCount() {
    try {
      if (isMockMode) {
        const stored = localStorage.getItem('protin_lovers_local_orders');
        if (stored) {
          const list = JSON.parse(stored);
          setNewOrdersCount(list.filter((o: any) => o.status === 'New').length);
        }
        return;
      }

      const { data, error } = await supabase
        .from('orders')
        .select('status')
        .eq('status', 'New');
      if (!error && data) {
        setNewOrdersCount(data.length);
      }
    } catch (err) {
      console.error('Failed to fetch new orders count:', err);
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      saveSiteSettings({
        facebookUrl,
        whatsappUrl,
        emailAddress,
        deliveryInside: Number(deliveryInside),
        deliveryOutside: Number(deliveryOutside),
        maintenanceMode,
        adminEmail,
        adminPassword
      });

      showToast('সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে!');
    } catch (err) {
      console.error('Failed to save settings:', err);
      showToast('সেটিংস সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('protin_lovers_admin_session');
    router.push('/admin/login');
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  if (!settings) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#060913', color: '#f8fafc' }}>
        <div>সেটিংস লোড হচ্ছে...</div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#060913', color: '#f8fafc' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '42px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '20px', fontWeight: 800 }}>প্রোটিন লাভার্স</span>
            <span style={{ fontSize: '12px', verticalAlign: 'middle', backgroundColor: 'var(--primary-glow)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '4px', marginLeft: '6px' }}>অ্যাডমিন</span>
          </Link>
          
          <nav className="flex-center" style={{ gap: '20px' }}>
            <Link href="/admin/fish" className="btn btn-secondary btn-sm">
              মাছের তালিকা
            </Link>
            <Link href="/admin/orders" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>অর্ডারসমূহ</span>
              {newOrdersCount > 0 && (
                <span style={{ backgroundColor: '#ef4444', color: 'white', borderRadius: '50%', width: '18px', height: '18px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                  {toBanglaDigits(newOrdersCount)}
                </span>
              )}
            </Link>
            <Link href="/admin/settings" className="btn btn-secondary btn-sm" style={{ borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }}>
              সেটিংস
            </Link>
            <button onClick={handleSignOut} className="btn btn-danger btn-sm" style={{ padding: '6px 10px' }} title="লগআউট">
              <LogOut size={16} />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Settings Content */}
      <main className="container" style={{ padding: '40px 20px 80px', flexGrow: 1 }}>
        <div className="admin-header" style={{ marginBottom: '30px' }}>
          <div>
            <h1 style={{ fontSize: '26px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Settings color="var(--primary-color)" />
              <span>ওয়েবসাইট সেটিংস কনফিগারেশন</span>
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>এখানে হোমপেজের সোশ্যাল লিঙ্ক, ডেলিভারি চার্জ, রক্ষণাবেক্ষণ মোড এবং অ্যাডমিন পাসওয়ার্ড পরিবর্তন করতে পারেন।</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="grid-cols-1 grid-cols-2" style={{ gap: '30px', alignItems: 'start' }}>
          
          {/* Left Column: General & Delivery Charge Settings */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            {/* Contact & Social Links */}
            <div className="admin-card" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <Settings size={18} color="var(--primary-color)" />
                <span>যোগাযোগ ও সোশ্যাল মিডিয়া লিঙ্ক</span>
              </h2>

              <div className="form-group">
                <label className="form-label">ফেসবুক পেজ লিঙ্ক (Facebook Page URL)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="https://facebook.com/yourpage"
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">হোয়াটসঅ্যাপ চ্যাট লিঙ্ক (WhatsApp API URL)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="https://wa.me/+8801881305361"
                  value={whatsappUrl}
                  onChange={(e) => setWhatsappUrl(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">অর্ডার নোটিফিকেশন ইমেইল (Notification Email Address)</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="hhasnayen@gmail.com"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Delivery Charge configuration */}
            <div className="admin-card" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <Truck size={18} color="var(--primary-color)" />
                <span>ডেলিভারি চার্জ নির্ধারণ (টাকায়)</span>
              </h2>

              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ flex: 1 }} className="form-group">
                  <label className="form-label">ঢাকার ভিতরে ডেলিভারি ফি</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="৳৮০"
                    value={deliveryInside}
                    onChange={(e) => setDeliveryInside(Number(e.target.value))}
                    required
                    min="0"
                  />
                </div>
                <div style={{ flex: 1 }} className="form-group">
                  <label className="form-label">ঢাকার বাইরে ডেলিভারি ফি</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="৳১৩০"
                    value={deliveryOutside}
                    onChange={(e) => setDeliveryOutside(Number(e.target.value))}
                    required
                    min="0"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Maintenance & Security Credentials */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            {/* Maintenance mode status */}
            <div className="admin-card" style={{ padding: '24px', border: maintenanceMode ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <AlertTriangle size={18} color={maintenanceMode ? '#ef4444' : 'var(--primary-color)'} />
                <span>রক্ষণাবেক্ষণ মোড (Maintenance Mode)</span>
              </h2>
              
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                এই মোডটি অন করা হলে সম্পূর্ণ ওয়েবসাইট লক হয়ে যাবে এবং সাধারণ ক্রেতারা মাছ কিনতে পারবেন না। শুধু রক্ষণাবেক্ষণের নোটিশ দেখতে পাবেন।
              </p>

              <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(255,255,255,0.02)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  style={{ width: '22px', height: '22px', accentColor: '#ef4444', cursor: 'pointer' }}
                />
                <span style={{ fontSize: '15px', fontWeight: 700, color: maintenanceMode ? '#ef4444' : 'var(--text-white)' }}>
                  {maintenanceMode ? '🚨 রক্ষণাবেক্ষণ মোড চালু আছে (Site OFF)' : '🟢 ওয়েবসাইট স্বাভাবিক আছে (Site LIVE)'}
                </span>
              </label>
            </div>

            {/* Admin Authentication Info Settings */}
            <div className="admin-card" style={{ padding: '24px' }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <Shield size={18} color="var(--primary-color)" />
                <span>মালিক প্যানেল পাসওয়ার্ড পরিবর্তন</span>
              </h2>

              <div className="form-group">
                <label className="form-label">অ্যাডমিন লগইন আইডি/ইমেইল (Admin Login ID)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="admin@protinlovers.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">নতুন পাসওয়ার্ড (New Admin Password)</label>
                <input
                  type="text" // Kept text so owner can easily double-check what password they typed
                  className="form-control"
                  placeholder="পাসওয়ার্ড লিখুন"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-accent btn-full flex-center"
              style={{ padding: '14px', fontSize: '16px', gap: '8px' }}
              disabled={isSaving}
            >
              <Save size={18} />
              <span>{isSaving ? 'সংরক্ষণ করা হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন (Save Settings)'}</span>
            </button>

          </div>
        </form>
      </main>

      {/* Success Toast */}
      {toastMessage && (
        <div className="toast" style={{ backgroundColor: 'var(--primary-color)' }}>
          <CheckCircle size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} প্রোটিন লাভার্স - সকল স্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
