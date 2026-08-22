'use client';

import React, { useState, useEffect } from 'react';
import { useCart } from '@/context/cart-context';
import { supabase, isMockMode } from '@/lib/supabase';
import { ShoppingCart, Search, Sparkles, ShoppingBag, Plus, Minus, Trash2, CreditCard, Phone, Mail } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toBanglaDigits, getSiteSettings, SiteSettings, DEFAULT_SETTINGS } from '@/lib/utils';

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
    in_stock: true
  }
];

// Optimized image components with custom fallback triggers
function FishCardImage({ src, alt }: { src: string; alt: string }) {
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
      priority={true}
      style={{ objectFit: 'cover' }}
      onError={() => setImgSrc('/images/rui.jpg')}
    />
  );
}

function CartItemImage({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src || '/images/rui.jpg');

  useEffect(() => {
    setImgSrc(src || '/images/rui.jpg');
  }, [src]);

  return (
    <div style={{ position: 'relative', width: '70px', height: '70px', flexShrink: 0 }}>
      <Image
        src={imgSrc}
        alt={alt}
        fill
        sizes="70px"
        style={{ objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
        onError={() => setImgSrc('/images/rui.jpg')}
      />
    </div>
  );
}

export default function HomePage() {
  const [fishList, setFishList] = useState<FishItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const router = useRouter();

  // Load client settings to avoid Next.js hydration issues
  useEffect(() => {
    setSettings(getSiteSettings());
  }, []);

  const { cart, cartTotal, addToCart, removeFromCart, updateQuantity, cartCount } = useCart();

  useEffect(() => {
    async function fetchFish() {
      try {
        const isMock = isMockMode;

        if (isMock) {
          const stored = localStorage.getItem('protin_lovers_local_fish');
          const list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
          // Storefront homepage should only show available stock items
          setFishList(list.filter((f: any) => f.in_stock));
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from('fish')
          .select('*')
          .eq('in_stock', true)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setFishList(data || []);
      } catch (err) {
        console.warn('Supabase not fully configured or error, falling back to mock products.', err);
        const stored = localStorage.getItem('protin_lovers_local_fish');
        const list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
        setFishList(list.filter((f: any) => f.in_stock));
      } finally {
        setLoading(false);
      }
    }
    fetchFish();
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const q = searchParams.get('search');
      if (q) {
        setSearchQuery(q);
      }
    }
  }, []);

  const handleAddToCart = (fish: FishItem) => {
    addToCart({
      id: fish.id,
      name: fish.name,
      price: fish.price,
      weight: fish.weight,
      photo_url: fish.photo_url
    });
    showToast(`${fish.name} ঝুড়িতে যোগ করা হয়েছে!`);
  };

  const handleBuyNow = (fish: FishItem) => {
    addToCart({
      id: fish.id,
      name: fish.name,
      price: fish.price,
      weight: fish.weight,
      photo_url: fish.photo_url
    });
    router.push('/checkout');
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const filteredFish = fishList.filter((fish) =>
    fish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (fish.note && fish.note.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '42px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '20px', fontWeight: 800 }}>প্রোটিন লাভার্স</span>
          </Link>

          <div className="flex-center" style={{ gap: '12px' }}>
            <div className="cart-badge-container" onClick={() => setIsCartOpen(!isCartOpen)}>
              <div className="btn btn-primary" style={{ padding: '10px 14px' }}>
                <ShoppingCart size={20} />
                <span style={{ marginLeft: '4px', fontWeight: 600 }} className="desktop-only">ঝুড়ি</span>
                {cartCount > 0 && <span className="cart-badge">{toBanglaDigits(cartCount)}</span>}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <h1 style={{ fontWeight: 800 }}>তাজা নদীর মাছের নিরাপদ বাজার</h1>
          <p style={{ margin: '12px auto 24px', fontSize: '16px', maxWidth: '600px', color: 'var(--text-muted)' }}>
            শতভাগ তাza ও ফরমালিন মুক্ত দেশি মাছ সরাসরি নদী ও হাওর থেকে সংগৃহীত। ক্যাশ অন ডেলিভারিতে দ্রুত পৌছে যাবে আপনার ঠিকানায়!
          </p>

          {/* Search bar */}
          <div className="flex-center" style={{ maxWidth: '500px', margin: '0 auto', position: 'relative', width: '100%' }}>
            <input
              type="text"
              placeholder="পছন্দের মাছ খুঁজুন..."
              className="form-control"
              style={{ paddingLeft: '44px', borderRadius: 'var(--radius-full)' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '16px' }} />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="container" style={{ padding: '30px 20px 80px', flexGrow: 1 }}>
        {/* Maintenance mode conditional check */}
        {settings.maintenanceMode ? (
          <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#060913', color: '#f8fafc', flexDirection: 'column', padding: '20px', textAlign: 'center' }}>
            <div style={{ maxWidth: '500px', padding: '40px 20px', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-lg)' }}>
              <div style={{ fontSize: '64px', marginBottom: '20px' }}>🚧</div>
              <h1 style={{ fontSize: '28px', color: 'var(--accent-color)', marginBottom: '16px' }}>রক্ষণাবেক্ষণ চলছে (Under Maintenance)</h1>
              <p style={{ color: 'var(--text-white)', fontSize: '16px', marginBottom: '16px', fontWeight: 600 }}>
                আমাদের ওয়েবসাইটটি আপগ্রেড করার কাজ চলছে। আমরা সাময়িকভাবে বন্ধ আছি।
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
                অতি শীঘ্রই আমরা আরও নতুন ফিচার নিয়ে ফিরে আসছি। যেকোনো প্রয়োজনে কল করুন: <strong>+৮৮০১8৮১৩০৫৩৬১</strong>
              </p>
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                ধৈর্য রাখার জন্য আপনাকে অসংখ্য ধন্যবাদ। - <strong>প্রোটিন লাভার্স টিম</strong>
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="flex-center" style={{ minHeight: '200px', flexDirection: 'column', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(13, 148, 136, 0.2)',
              borderTopColor: 'var(--primary-color)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <p>মাছ লোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...</p>
            <style jsx global>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        ) : filteredFish.length === 0 ? (
          <div className="flex-center" style={{ minHeight: '250px', flexDirection: 'column', gap: '16px', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', padding: '40px' }}>
            <ShoppingBag size={48} color="var(--text-muted)" />
            <h3 style={{ margin: 0 }}>দুঃখিত! এই নামে কোনো মাছ পাওয়া যায়নি</h3>
            <p>অন্য কোনো নাম লিখে অনুসন্ধান করে দেখুন।</p>
          </div>
        ) : (
          <div>
            <h2 style={{ marginBottom: '24px', fontSize: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '4px', height: '24px', backgroundColor: 'var(--primary-color)', borderRadius: '2px', display: 'inline-block' }}></span>
              আজকের তাজা মাছের তালিকা
            </h2>
            <div className="grid-cols-1 grid-cols-2 grid-cols-3">
              {filteredFish.map((fish) => (
                <div 
                  key={fish.id} 
                  className="fish-card" 
                  style={{ cursor: 'pointer' }}
                  onClick={() => router.push(`/fish/${fish.id}`)}
                >
                  <div className="fish-img-container">
                    <FishCardImage src={fish.photo_url} alt={fish.name} />
                  </div>
                  <div className="fish-card-info">
                    <h3 className="fish-card-title">{fish.name}</h3>
                    <div className="fish-card-weight">
                      <span style={{ fontSize: '14px' }}>ওজন: {fish.weight}</span>
                    </div>
                    {fish.note && (
                      <div className="fish-card-note">
                        <span style={{ fontSize: '13px' }}>💡 {fish.note}</span>
                      </div>
                    )}
                    
                    <div className="fish-card-footer" style={{ gap: '12px', width: '100%', marginTop: '12px', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
                      <span className="fish-card-price" style={{ alignSelf: 'flex-start' }}>৳{toBanglaDigits(fish.price)}</span>
                      
                      <div className="flex" style={{ gap: '8px', width: '100%' }}>
                        <button 
                          className="btn btn-secondary btn-sm" 
                          style={{ flexGrow: 1, padding: '10px 8px', gap: '4px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(fish);
                          }}
                        >
                          <ShoppingCart size={15} />
                          <span style={{ fontSize: '13px' }}>ঝুড়িতে রাখুন</span>
                        </button>
                        <button 
                          className="btn btn-accent btn-sm" 
                          style={{ flexGrow: 1, padding: '10px 8px', gap: '4px' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBuyNow(fish);
                          }}
                        >
                          <CreditCard size={15} />
                          <span style={{ fontSize: '13px' }}>অর্ডার করুন</span>
                        </button>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center', marginTop: '6px' }}>
                        <span>📞</span>
                        <span>অর্ডার করতে সমস্যা হলে কল করুন: <a href="tel:+8801881305361" style={{ color: 'var(--primary-color)', fontWeight: 600, textDecoration: 'underline' }} onClick={(e) => e.stopPropagation()}>+8801881305361</a></span>
                      </div>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Cart Bar */}
      {cartCount > 0 && !isCartOpen && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'var(--bg-card)',
          border: '2px solid var(--primary-color)',
          borderRadius: 'var(--radius-full)',
          padding: '12px 24px',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          zIndex: 90,
          cursor: 'pointer',
          animation: 'slideInUp 0.3s ease-out forwards',
          maxWidth: '90%',
          width: '400px',
          justifyContent: 'space-between'
        }} onClick={() => setIsCartOpen(true)}>
          <div className="flex-center" style={{ gap: '10px' }}>
            <div style={{ backgroundColor: 'var(--primary-glow)', padding: '6px', borderRadius: '50%', display: 'flex' }}>
              <ShoppingCart size={20} color="var(--primary-color)" />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-white)' }}>{toBanglaDigits(cartCount)} টি মাছ ঝুড়িতে</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>মোট মূল্য: ৳{toBanglaDigits(cartTotal)}</div>
            </div>
          </div>
          <Link href="/checkout" className="btn btn-accent btn-sm" style={{ borderRadius: 'var(--radius-full)', pointerEvents: 'auto' }} onClick={(e) => e.stopPropagation()}>
            অর্ডারে যান
          </Link>
        </div>
      )}

      {/* Slide-out Cart Drawer */}
      {isCartOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 200,
          display: 'flex',
          justifyContent: 'flex-end',
          backdropFilter: 'blur(4px)'
        }} onClick={() => setIsCartOpen(false)}>
          <div style={{
            width: '100%',
            maxWidth: '450px',
            backgroundColor: 'var(--bg-card)',
            height: '100%',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
          }} onClick={(e) => e.stopPropagation()}>
            <div className="flex-between" style={{ padding: '24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ margin: 0, fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingCart color="var(--primary-color)" />
                <span>আমার ঝুড়ি</span>
              </h3>
              <button onClick={() => setIsCartOpen(false)} style={{ fontSize: '24px', color: 'var(--text-muted)', cursor: 'pointer' }}>&times;</button>
            </div>

            <div style={{ flexGrow: 1, overflowY: 'auto', padding: '24px' }}>
              {cart.length === 0 ? (
                <div className="flex-center" style={{ height: '70%', flexDirection: 'column', gap: '16px' }}>
                  <ShoppingBag size={48} color="var(--text-muted)" />
                  <p style={{ color: 'var(--text-muted)' }}>আপনার ঝুড়িটি খালি আছে।</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {cart.map((item) => (
                    <div key={item.id} className="flex" style={{ gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                      <CartItemImage src={item.photo_url} alt={item.name} />
                      <div style={{ flexGrow: 1 }}>
                        <h4 style={{ fontSize: '15px', color: 'var(--text-white)' }}>{item.name}</h4>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>ওজন: {item.weight}</div>
                        <div className="flex-between">
                          <span style={{ color: 'var(--accent-color)', fontWeight: 700 }}>৳{toBanglaDigits(item.price * item.quantity)}</span>
                          <div className="flex-center" style={{ gap: '8px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '2px' }}>
                            <button
                              style={{ padding: '4px', cursor: 'pointer' }}
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            >
                              <Minus size={14} />
                            </button>
                            <span style={{ fontSize: '14px', fontWeight: 600, width: '20px', textAlign: 'center' }}>{toBanglaDigits(item.quantity)}</span>
                            <button
                              style={{ padding: '4px', cursor: 'pointer' }}
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <button
                        style={{ color: '#ef4444', alignSelf: 'flex-start', padding: '4px', cursor: 'pointer' }}
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div style={{ padding: '24px', borderTop: '1px solid var(--border-color)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                <div className="flex-between" style={{ marginBottom: '16px' }}>
                  <span style={{ fontWeight: 600 }}>মোট বিল:</span>
                  <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-color)' }}>৳{toBanglaDigits(cartTotal)}</span>
                </div>
                <Link href="/checkout" className="btn btn-accent btn-full" onClick={() => setIsCartOpen(false)}>
                  চেকআউট করতে এগিয়ে যান
                </Link>
              </div>
            )}
          </div>
          <style jsx global>{`
            @keyframes slideInRight {
              from { transform: translateX(100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </div>
      )}

      {/* Success Toast */}
      {toastMessage && (
        <div className="toast">
          <span style={{ fontSize: '16px' }}>✔️</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="footer" style={{ borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)', padding: '40px 20px', marginTop: '60px' }}>
        <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', textAlign: 'center' }}>
          
          {/* Logo in footer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '40px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-white)' }}>প্রোটিন লাভার্স</span>
          </div>

          <p style={{ maxWidth: '500px', fontSize: '14px', color: 'var(--text-muted)', margin: '0 auto' }}>
            শতভাগ তাজা ও ভেজালমুক্ত মাছ সরাসরি নদী থেকে আপনার ঘরে পৌঁছে দিতে আমরা প্রতিশ্রুতিবদ্ধ।
          </p>

          {/* Social Acc Links & Contact Details */}
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '10px' }}>
            <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-white)', fontSize: '14px' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#1877F2" stroke="none" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              <span style={{ textDecoration: 'underline' }}>ফেসবুক পেজ</span>
            </a>
            <a href={settings.whatsappUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-white)', fontSize: '14px' }}>
              <Phone size={18} color="#25D366" />
              <span style={{ textDecoration: 'underline' }}>হোয়াটসঅ্যাপ</span>
            </a>
            <a href={`mailto:${settings.emailAddress}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-white)', fontSize: '14px' }}>
              <Mail size={18} color="var(--primary-color)" />
              <span style={{ textDecoration: 'underline' }}>ইমেইল নোটিফিকেশন</span>
            </a>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '20px', width: '100%' }}>
            © {new Date().getFullYear()} প্রোটিন লাভার্স - সকল স্বত্ব সংরক্ষিত।
          </p>
        </div>
      </footer>
    </div>
  );
}
