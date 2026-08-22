'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      if (pathname === '/admin/login') {
        setLoading(false);
        return;
      }

      // Check current session
      const { data: { session } } = await supabase.auth.getSession();
      const mockSession = localStorage.getItem('protin_lovers_admin_session') === 'true';
      if (!session && !mockSession) {
        setIsAuthenticated(false);
        router.push('/admin/login');
      } else {
        setIsAuthenticated(true);
      }
      setLoading(false);
    }
    
    checkAuth();

    // Listen for state changes (e.g. sign out)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const mockSession = localStorage.getItem('protin_lovers_admin_session') === 'true';
      if (pathname !== '/admin/login' && !session && !mockSession) {
        setIsAuthenticated(false);
        router.push('/admin/login');
      } else if (session || mockSession) {
        setIsAuthenticated(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  // Loading spinner during authorization check
  if (loading && pathname !== '/admin/login') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#060913',
        color: '#f8fafc',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary-color)" />
        <p style={{ fontSize: '15px' }}>অনুমতি যাচাই করা হচ্ছে...</p>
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

  // Block rendering secured child screens if unauthorized
  if (!isAuthenticated && pathname !== '/admin/login') {
    return null;
  }

  return <>{children}</>;
}
