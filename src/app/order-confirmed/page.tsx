'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, Home } from 'lucide-react';
import Link from 'next/link';

function OrderConfirmedContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams?.get('orderId') || 'N/A';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '42px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '20px', fontWeight: 800 }}>প্রোটিন লাভার্স</span>
          </Link>
        </div>
      </header>

      {/* Confirmation Panel */}
      <main className="container flex-center" style={{ padding: '60px 20px', flexGrow: 1, flexDirection: 'column' }}>
        <div className="admin-card" style={{ maxWidth: '550px', width: '100%', textAlign: 'center', padding: '40px 30px' }}>
          
          <div className="flex-center" style={{ marginBottom: '24px' }}>
            <div style={{
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              padding: '16px',
              borderRadius: '50%',
              display: 'flex',
              boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)'
            }}>
              <CheckCircle size={56} color="#10b981" />
            </div>
          </div>

          <h1 style={{ fontSize: '26px', marginBottom: '12px', color: '#10b981' }}>অর্ডারটি সফলভাবে সম্পন্ন হয়েছে!</h1>
          
          <p style={{ color: 'var(--text-white)', marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>
            আমাদের দোকানে অর্ডার করার জন্য আপনাকে অনেক ধন্যবাদ।
          </p>
          
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '14px', lineHeight: '1.6' }}>
            অর্ডারটি নিশ্চিত করতে আমাদের প্রতিনিধি অতি শীঘ্রই আপনার মোবাইল নম্বরে কল করবেন। অনুগ্রহ করে কলটি রিসিভ করুন।
          </p>

          <div style={{
            backgroundColor: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            marginBottom: '28px',
            fontSize: '14px'
          }}>
            <div style={{ color: 'var(--text-muted)' }}>অর্ডার আইডি নম্বর</div>
            <code style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-white)' }}>{orderId}</code>
          </div>

          <div className="flex-center" style={{ gap: '16px', flexWrap: 'wrap' }}>
            <Link href="/" className="btn btn-primary btn-full" style={{ padding: '14px', fontSize: '15px' }}>
              <Home size={18} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }} />
              <span>হোমপেজে ফিরে যান</span>
            </Link>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} প্রোটিন লাভার্স - সকল স্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>
    </div>
  );
}

export default function OrderConfirmedPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#060913', color: '#f8fafc' }}>
        <div>অর্ডার নিশ্চিতকরণ লোড হচ্ছে...</div>
      </div>
    }>
      <OrderConfirmedContent />
    </Suspense>
  );
}
