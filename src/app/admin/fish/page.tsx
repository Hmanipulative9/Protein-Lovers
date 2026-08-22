'use client';

import React, { useState, useEffect } from 'react';
import { supabase, isMockMode } from '@/lib/supabase';
import { Plus, Edit, LogOut, CheckCircle, ShoppingBag, Eye, EyeOff, Trash } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toBanglaDigits } from '@/lib/utils';

interface FishItem {
  id: string;
  name: string;
  photo_url: string;
  price: number;
  weight: string;
  note: string | null;
  in_stock: boolean;
}

const LOCAL_FALLBACK_PRODUCTS: FishItem[] = [
  {
    id: 'mock-1',
    name: 'পদ্মার তাজা ইলিশ',
    photo_url: '/images/hilsha.jpg',
    price: 1200,
    weight: '১ কেজি (আনুমানিক)',
    note: 'পদ্মা নদীর আসল রূপালি ইলিশ, অত্যন্ত সুস্বাদু!',
    in_stock: true
  },
  {
    id: 'mock-2',
    name: 'নদীর বড় রুই',
    photo_url: '/images/rui.jpg',
    price: 380,
    weight: '১ কেজি (কাটা ছাড়া)',
    note: 'লোকাল নদী থেকে সরাসরি আনা, তাজা ও ফরমালিন মুক্ত।',
    in_stock: true
  },
  {
    id: 'mock-3',
    name: 'বড় সাইজের গলদা চিংড়ি',
    photo_url: '/images/shrimp.jpg',
    price: 850,
    weight: '৫০০ গ্রাম',
    note: 'মিঠা পানির বড় গলদা চিংড়ি, রান্নার জন্য প্রস্তুত।',
    in_stock: false
  }
];

function AdminFishCardImage({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src || '/images/rui.jpg');

  useEffect(() => {
    setImgSrc(src || '/images/rui.jpg');
  }, [src]);

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
      className="fish-img"
      style={{ objectFit: 'cover' }}
      onError={() => setImgSrc('/images/rui.jpg')}
    />
  );
}

export default function AdminFishPage() {
  const [fishList, setFishList] = useState<FishItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchFish();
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

  async function fetchFish() {
    try {
      const isMock = isMockMode;

      if (isMock) {
        const stored = localStorage.getItem('protin_lovers_local_fish');
        if (stored) {
          setFishList(JSON.parse(stored));
        } else {
          localStorage.setItem('protin_lovers_local_fish', JSON.stringify(LOCAL_FALLBACK_PRODUCTS));
          setFishList(LOCAL_FALLBACK_PRODUCTS);
        }
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('fish')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFishList(data || []);
    } catch (err) {
      console.warn('Failed to fetch fish from database, using test fallback.', err);
      const stored = localStorage.getItem('protin_lovers_local_fish');
      setFishList(stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS);
    } finally {
      setLoading(false);
    }
  }

  const handleToggleStock = async (fishId: string, currentStockStatus: boolean) => {
    const newStatus = !currentStockStatus;
    
    // Update local state immediately for fast feedback
    setFishList((prev) =>
      prev.map((fish) => (fish.id === fishId ? { ...fish, in_stock: newStatus } : fish))
    );

    const fishName = fishList.find((f) => f.id === fishId)?.name || 'মাছ';
    showToast(`"${fishName}" এর স্টক আপডেট হয়েছে: ${newStatus ? 'স্টকে আছে' : 'স্টক শেষ'}`);

    const isMock = fishId.startsWith('mock-') || isMockMode;

    if (isMock) {
      try {
        const stored = localStorage.getItem('protin_lovers_local_fish');
        let list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
        list = list.map((f: any) => f.id === fishId ? { ...f, in_stock: newStatus } : f);
        localStorage.setItem('protin_lovers_local_fish', JSON.stringify(list));
      } catch (e) {
        console.error('Failed to update mock stock locally:', e);
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('fish')
        .update({ in_stock: newStatus })
        .eq('id', fishId);

      if (error) throw error;
    } catch (err) {
      console.error('Failed to update stock status in database:', err);
      // Revert if error
      setFishList((prev) =>
        prev.map((fish) => (fish.id === fishId ? { ...fish, in_stock: currentStockStatus } : fish))
      );
      showToast('ডাটাবেজ আপডেট করা যায়নি, দয়া করে কানেকশন চেক করুন।');
    }
  };

  const handleDeleteFish = async (fishId: string) => {
    const fishName = fishList.find((f) => f.id === fishId)?.name || 'মাছ';
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${fishName}" তালিকা থেকে ডিলিট করতে চান?`)) {
      return;
    }

    const originalList = [...fishList];
    setFishList((prev) => prev.filter((f) => f.id !== fishId));
    showToast(`"${fishName}" ডিলিট করা হয়েছে।`);

    const isMock = fishId.startsWith('mock-') || isMockMode;

    if (isMock) {
      try {
        const stored = localStorage.getItem('protin_lovers_local_fish');
        let list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
        list = list.filter((f: any) => f.id !== fishId);
        localStorage.setItem('protin_lovers_local_fish', JSON.stringify(list));
      } catch (e) {
        console.error('Failed to delete mock fish locally:', e);
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('fish')
        .delete()
        .eq('id', fishId);

      if (error) throw error;
    } catch (err) {
      console.error('Failed to delete fish from database:', err);
      setFishList(originalList);
      showToast('ডাটাবেজ থেকে ডিলিট করা যায়নি, কানেকশন চেক করুন।');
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

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#060913' }}>
      {/* Admin Navigation */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '42px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '20px', fontWeight: 800 }}>প্রোটিন লাভার্স</span>
            <span style={{ fontSize: '12px', verticalAlign: 'middle', backgroundColor: 'var(--primary-glow)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '4px', marginLeft: '6px' }}>অ্যাডমিন</span>
          </Link>
          
          <nav className="flex-center" style={{ gap: '20px' }}>
            <Link href="/admin/fish" className="btn btn-secondary btn-sm" style={{ borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }}>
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
            <Link href="/admin/settings" className="btn btn-secondary btn-sm">
              সেটিংস
            </Link>
            <button onClick={handleSignOut} className="btn btn-danger btn-sm" style={{ padding: '6px 10px' }} title="লগআউট">
              <LogOut size={16} />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="container" style={{ padding: '40px 20px 80px', flexGrow: 1 }}>
        
        <div className="admin-header">
          <div>
            <h1 style={{ fontSize: '26px' }}>মাছের তালিকা ব্যবস্থাপনা</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>এখানে আপনার সব মাছের মজুদ ও বিবরণ পরিবর্তন করতে পারেন।</p>
          </div>
          <Link href="/admin/fish/new" className="btn btn-accent" style={{ gap: '6px' }}>
            <Plus size={18} />
            <span>নতুন মাছ যোগ করুন</span>
          </Link>
        </div>

        {loading ? (
          <div className="flex-center" style={{ minHeight: '200px', flexDirection: 'column', gap: '12px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              border: '3px solid rgba(13, 148, 136, 0.2)',
              borderTopColor: 'var(--primary-color)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <p>লোড হচ্ছে...</p>
          </div>
        ) : fishList.length === 0 ? (
          <div className="flex-center" style={{ minHeight: '220px', flexDirection: 'column', gap: '16px', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', padding: '30px' }}>
            <ShoppingBag size={42} color="var(--text-muted)" />
            <h3>তালিকা সম্পূর্ণ খালি!</h3>
            <p>উপরে ডানদিকের বাটনে ক্লিক করে প্রথম মাছের তথ্য যোগ করুন।</p>
          </div>
        ) : (
          <div className="grid-cols-1 grid-cols-2 grid-cols-3">
            {fishList.map((fish) => (
              <div key={fish.id} className="fish-card" style={{ opacity: fish.in_stock ? 1 : 0.65 }}>
                <div className="fish-img-container">
                  <AdminFishCardImage src={fish.photo_url} alt={fish.name} />
                  {!fish.in_stock && (
                    <span className="fish-card-badge sold-out">স্টক শেষ (Sold Out)</span>
                  )}
                  {fish.in_stock && (
                    <span className="fish-card-badge" style={{ backgroundColor: 'var(--primary-color)' }}>স্টকে আছে</span>
                  )}
                </div>

                <div className="fish-card-info">
                  <h3 className="fish-card-title">{fish.name}</h3>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                    ওজন: {fish.weight} | মূল্য: <span style={{ color: 'var(--accent-color)', fontWeight: 700 }}>৳{toBanglaDigits(fish.price)}</span>
                  </div>

                  {fish.note && (
                    <div style={{ fontSize: '13px', color: '#2dd4bf', backgroundColor: 'rgba(45, 212, 191, 0.05)', padding: '6px 10px', borderRadius: '6px', marginBottom: '20px' }}>
                      💡 {fish.note}
                    </div>
                  )}

                  {/* Single Action Toggle for Simple Non-Tech UX */}
                  <div className="flex-between" style={{ marginTop: 'auto', gap: '12px' }}>
                    <button
                      className={`btn ${fish.in_stock ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                      style={{ flexGrow: 1, gap: '6px' }}
                      onClick={() => handleToggleStock(fish.id, fish.in_stock)}
                    >
                      {fish.in_stock ? (
                        <>
                          <EyeOff size={15} />
                          <span>স্টক শেষ করুন</span>
                        </>
                      ) : (
                        <>
                          <Eye size={15} />
                          <span>স্টক চালু করুন</span>
                        </>
                      )}
                    </button>
                    
                    <Link href={`/admin/fish/${fish.id}/edit`} className="btn btn-accent btn-sm" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '4px' }} title="সম্পাদনা">
                      <Edit size={14} />
                      <span>সম্পাদনা</span>
                    </Link>
                    <button 
                      onClick={() => handleDeleteFish(fish.id)} 
                      className="btn btn-sm" 
                      style={{ padding: '8px 12px', backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }} 
                      title="ডিলিট করুন"
                    >
                      <Trash size={14} />
                      <span>মুছুন</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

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
