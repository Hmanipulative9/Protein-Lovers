'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Lock, Mail, Loader2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { getSiteSettings } from '@/lib/utils';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    async function checkCurrentSession() {
      const { data: { session } } = await supabase.auth.getSession();
      const mockSession = localStorage.getItem('protin_lovers_admin_session') === 'true';
      if (session || mockSession) {
        router.push('/admin/fish');
      }
    }
    checkCurrentSession();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    // Mock Login support for easy demoing/testing
    const settings = getSiteSettings();
    if (settings.adminEmail && settings.adminPassword && email === settings.adminEmail && password === settings.adminPassword) {
      localStorage.setItem('protin_lovers_admin_session', 'true');
      router.push('/admin/fish');
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Human-friendly translations for common errors
        if (error.message.includes('Invalid login credentials') || error.message.includes('placeholder')) {
          throw new Error('ভুল ইমেইল অথবা পাসওয়ার্ড! দয়া করে সঠিক তথ্য দিন।');
        }
        throw new Error(error.message);
      }

      if (data.session) {
        router.push('/admin/fish');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'লগইন করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#060913' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo">
            <span>প্রোটিন লাভার্স</span>
          </Link>
          <Link href="/" className="btn btn-secondary btn-sm">
            হোমপেজে যান
          </Link>
        </div>
      </header>

      {/* Login Card */}
      <main className="container flex-center" style={{ flexGrow: 1, padding: '40px 20px' }}>
        <div className="admin-card" style={{ maxWidth: '420px', width: '100%', padding: '35px 30px' }}>
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div className="flex-center" style={{ gap: '8px', color: '#2dd4bf', fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>
              <Sparkles size={22} />
              <span>মালিক প্যানেল</span>
            </div>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>লগইন করে আপনার মাছের তালিকা ও অর্ডার ম্যানেজ করুন</p>
          </div>

          {errorMsg && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: '#ef4444',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              fontSize: '14px',
              marginBottom: '20px',
              textAlign: 'center'
            }}>
              ⚠️ {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">ইমেইল অ্যাড্রেস</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  id="email"
                  className="form-control"
                  placeholder="owner@protinlovers.com"
                  style={{ paddingLeft: '40px' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '15px' }} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '28px' }}>
              <label className="form-label" htmlFor="password">পাসওয়ার্ড</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  id="password"
                  className="form-control"
                  placeholder="••••••••"
                  style={{ paddingLeft: '40px' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '15px' }} />
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary btn-full"
              style={{ padding: '12px' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>প্রবেশ করা হচ্ছে...</span>
                </>
              ) : (
                <span>লগইন করুন</span>
              )}
            </button>
          </form>
        </div>
      </main>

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
