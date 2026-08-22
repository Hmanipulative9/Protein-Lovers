'use client';

import React, { useState, useEffect } from 'react';
import { useCart } from '@/context/cart-context';
import { supabase, isMockMode } from '@/lib/supabase';
import { ShoppingCart, ChevronLeft, Check, ShoppingBag, Plus, Minus, CreditCard, Search } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toBanglaDigits } from '@/lib/utils';

interface FishItem {
  id: string;
  name: string;
  photo_url: string;
  additional_photos?: string[];
  video_url?: string | null;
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
    note: 'পদ্মা নদীর আসল রূপালি ইলিশ, অত্যন্ত সুস্বাদু ও পুষ্টিকর!',
    in_stock: true
  },
  {
    id: 'mock-2',
    name: 'নদীর বড় রুই',
    photo_url: '/images/rui.jpg',
    price: 380,
    weight: '১ কেজি (কাটা ছাড়া)',
    note: 'লোকাল নদী থেকে সরাসরি আনা, সম্পূর্ণ তাজা ও ফরমালিন মুক্ত।',
    in_stock: true
  },
  {
    id: 'mock-3',
    name: 'বড় সাইজের গলদা চিংড়ি',
    photo_url: '/images/shrimp.jpg',
    price: 850,
    weight: '৫০০ গ্রাম',
    note: 'মিঠা পানির বড় গলদা চিংড়ি, রান্নার জন্য একদম উপযুক্ত।',
    in_stock: true
  }
];

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function FishDetailsPage({ params }: PageProps) {
  const resolvedParams = React.use(params);
  const id = resolvedParams.id;

  const { cart, addToCart, cartCount, updateQuantity, removeFromCart } = useCart();
  const [fish, setFish] = useState<FishItem | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [suggestions, setSuggestions] = useState<FishItem[]>([]);
  const [headerSearch, setHeaderSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const router = useRouter();

  const cartItem = cart.find(item => item.id === id);

  useEffect(() => {
    async function fetchFishDetails() {
      try {
        const isMock = id.startsWith('mock-') || isMockMode;
        let selectedFish: FishItem | null = null;
        let allFish: FishItem[] = [];

        if (isMock) {
          const stored = localStorage.getItem('protin_lovers_local_fish');
          allFish = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
          const mockItem = allFish.find((f: any) => f.id === id);
          if (mockItem) {
            selectedFish = mockItem;
          }
        } else {
          const { data, error } = await supabase
            .from('fish')
            .select('*')
            .eq('id', id)
            .single();

          if (error) throw error;
          if (data) selectedFish = data;

          const { data: listData } = await supabase.from('fish').select('*').eq('in_stock', true);
          allFish = listData || [];
        }

        if (selectedFish) {
          setFish(selectedFish);
          setActiveImage(selectedFish.photo_url || '/images/rui.jpg');
        } else {
          const fallback = allFish.find((f: any) => f.id === id) || allFish[0];
          setFish(fallback);
          if (fallback) setActiveImage(fallback.photo_url || '/images/rui.jpg');
        }

        // Suggestions filtering
        if (allFish.length > 0) {
          const filtered = allFish
            .filter((f) => f.id !== id && f.in_stock)
            .slice(0, 3);
          setSuggestions(filtered);
        }

      } catch (err) {
        console.warn('Failed to load details, using mock fallback.', err);
        const stored = localStorage.getItem('protin_lovers_local_fish');
        const list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
        const fallback = list.find((f: any) => f.id === id) || list[0];
        setFish(fallback);
        if (fallback) {
          setActiveImage(fallback.photo_url || '/images/rui.jpg');
          const filtered = list.filter((f: any) => f.id !== id && f.in_stock).slice(0, 3);
          setSuggestions(filtered);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchFishDetails();
  }, [id]);

  const handleAddToCart = () => {
    if (!fish) return;
    addToCart({
      id: fish.id,
      name: fish.name,
      price: fish.price,
      weight: fish.weight,
      photo_url: fish.photo_url
    });
    showToast(`"${fish.name}" ঝুড়িতে যোগ করা হয়েছে!`);
  };

  const handleBuyNow = () => {
    if (!fish) return;
    if (!cartItem) {
      addToCart({
        id: fish.id,
        name: fish.name,
        price: fish.price,
        weight: fish.weight,
        photo_url: fish.photo_url
      });
    }
    router.push('/checkout');
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearch.trim()) return;
    router.push(`/?search=${encodeURIComponent(headerSearch.trim())}`);
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#060913', color: '#f8fafc', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(13, 148, 136, 0.2)', borderTopColor: 'var(--primary-color)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <p>মাছের বিস্তারিত লোড হচ্ছে...</p>
        <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!fish) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#060913', color: '#f8fafc', flexDirection: 'column', gap: '16px' }}>
        <p>দুঃখিত! এই মাছটির কোনো বিবরণ পাওয়া যায়নি।</p>
        <Link href="/" className="btn btn-primary">হোমপেজে ফিরে যান</Link>
      </div>
    );
  }

  // Combine primary photo with additional photos for gallery navigation
  const mediaGallery = [fish.photo_url, ...(fish.additional_photos || [])].filter(Boolean);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#060913' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '42px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '20px', fontWeight: 800 }}>প্রোটিন লাভার্স</span>
          </Link>

          <div className="flex-center" style={{ gap: '16px' }}>
            <Link href="/" className="btn btn-secondary btn-sm" style={{ gap: '4px' }}>
              <ChevronLeft size={16} />
              <span>হোমে ফিরুন</span>
            </Link>
            <Link href="/checkout" className="btn btn-primary btn-sm" style={{ padding: '10px 14px' }}>
              <ShoppingCart size={18} />
              {cartCount > 0 && <span style={{ marginLeft: '6px', backgroundColor: 'var(--accent-color)', color: 'white', padding: '1px 6px', borderRadius: '50%', fontSize: '12px', fontWeight: 'bold' }}>{toBanglaDigits(cartCount)}</span>}
            </Link>
          </div>
        </div>
      </header>

      {/* Product Details Section */}
      <main className="container" style={{ padding: '40px 20px 80px', flexGrow: 1 }}>
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '30px', padding: '30px', backgroundColor: 'var(--bg-card)' }}>

          <div className="grid-cols-1 grid-cols-2" style={{ gap: '40px', alignItems: 'start' }}>

            {/* Media Gallery (Image and thumbnails) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
              <div style={{ position: 'relative', width: '100%', height: '350px', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
                <Image
                  src={activeImage || '/images/rui.jpg'}
                  alt={fish.name}
                  fill
                  priority={true}
                  style={{ objectFit: 'cover' }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = '/images/rui.jpg';
                  }}
                />
                {!fish.in_stock && (
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold', color: '#ef4444' }}>
                    স্টক শেষ (Sold Out)
                  </div>
                )}
              </div>

              {/* Thumbnails grid */}
              {mediaGallery.length > 1 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
                  {mediaGallery.map((mediaUrl, idx) => (
                    <div
                      key={idx}
                      onClick={() => setActiveImage(mediaUrl)}
                      style={{
                        position: 'relative',
                        height: '60px',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        border: activeImage === mediaUrl ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                        cursor: 'pointer',
                        opacity: activeImage === mediaUrl ? 1 : 0.7
                      }}
                    >
                      <img src={mediaUrl} alt={`Thumbnail ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px', color: 'var(--text-white)' }}>
                  {fish.name}
                </h1>
                <span style={{ backgroundColor: 'var(--primary-glow)', color: '#2dd4bf', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: '14px', fontWeight: 500 }}>
                  শতভাগ ফ্রেশ
                </span>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', padding: '16px 0', display: 'flex', gap: '40px' }}>
                <div>
                  <span style={{ fontSize: '14px', color: 'var(--text-muted)', display: 'block' }}>ওজন বিবরণ</span>
                  <strong style={{ fontSize: '20px', color: 'var(--text-white)' }}>{fish.weight}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '14px', color: 'var(--text-muted)', display: 'block' }}>মূল্য (টাকায়)</span>
                  <strong style={{ fontSize: '24px', color: 'var(--accent-color)' }}>৳{toBanglaDigits(fish.price)}</strong>
                </div>
              </div>

              {fish.note && (
                <div>
                  <span style={{ fontSize: '14px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>বিশেষ দ্রষ্টব্য:</span>
                  <p style={{ color: '#2dd4bf', fontSize: '15px', backgroundColor: 'rgba(45, 212, 191, 0.04)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(45, 212, 191, 0.1)' }}>
                    💡 {fish.note}
                  </p>
                </div>
              )}

              {/* Cart Modifier controls if already in cart */}
              {cartItem && (
                <div className="flex-center" style={{ gap: '14px', justifyContent: 'flex-start', backgroundColor: 'rgba(255,255,255,0.02)', padding: '12px 18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', width: 'fit-content' }}>
                  <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>ঝুড়িতে আছে:</span>
                  <div className="flex-center" style={{ gap: '8px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '2px' }}>
                    <button
                      style={{ padding: '6px', cursor: 'pointer' }}
                      onClick={() => updateQuantity(fish.id, cartItem.quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ fontSize: '16px', fontWeight: 600, width: '24px', textAlign: 'center' }}>{toBanglaDigits(cartItem.quantity)}</span>
                    <button
                      style={{ padding: '6px', cursor: 'pointer' }}
                      onClick={() => updateQuantity(fish.id, cartItem.quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* Purchase Action Buttons */}
              {fish.in_stock ? (
                <>
                  <div className="flex" style={{ gap: '16px', marginTop: '10px', flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary flex-center"
                      style={{ padding: '14px 28px', gap: '8px', flexGrow: 1 }}
                      onClick={handleAddToCart}
                    >
                      <ShoppingCart size={20} />
                      <span>ঝুড়িতে রাখুন</span>
                    </button>
                    <button
                      className="btn btn-accent flex-center"
                      style={{ padding: '14px 28px', gap: '8px', flexGrow: 1 }}
                      onClick={handleBuyNow}
                    >
                      <CreditCard size={20} />
                      <span>অর্ডার করুন (এখনই কিনুন)</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center', marginTop: '10px' }}>
                    <span>📞</span>
                    <span>অর্ডার করতে সমস্যা হলে কল করুন: <a href="tel:+8801881305361" style={{ color: 'var(--primary-color)', fontWeight: 600, textDecoration: 'underline' }}>+8801881305361</a></span>
                  </div>
                </>
              ) : (
                <button
                  className="btn btn-secondary flex-center"
                  style={{ padding: '14px 28px', width: '100%', cursor: 'not-allowed', opacity: 0.6 }}
                  disabled
                >
                  <span>স্টক শেষ (Sold Out)</span>
                </button>
              )}
            </div>

          </div>

          {/* Product Live Video Player */}
          {fish.video_url && (
            <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '30px' }}>
              <h3 style={{ fontSize: '18px', color: 'var(--text-white)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🎥</span>
                <span>মাছের তাজা ভিডিও দেখুন</span>
              </h3>
              <div style={{ position: 'relative', width: '100%', maxWidth: '640px', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)', backgroundColor: '#000' }}>
                <video
                  src={fish.video_url}
                  controls
                  preload="metadata"
                  style={{ width: '100%', display: 'block', maxHeight: '360px' }}
                />
              </div>
            </div>
          )}

        </div>

        {/* Suggestion Section */}
        {suggestions.length > 0 && (
          <div style={{ marginTop: '60px' }}>
            <h2 style={{ marginBottom: '24px', fontSize: '22px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '4px', height: '22px', backgroundColor: 'var(--primary-color)', borderRadius: '2px', display: 'inline-block' }}></span>
              অন্যান্য মাছ
            </h2>
            <div className="grid-cols-1 grid-cols-2 grid-cols-3" style={{ gap: '20px' }}>
              {suggestions.map((item) => (
                <Link href={`/fish/${item.id}`} key={item.id} className="fish-card">
                  <div className="fish-img-container">
                    <img src={item.photo_url || '/images/rui.jpg'} alt={item.name} className="fish-img" style={{ height: '200px', objectFit: 'cover', width: '100%' }} />
                  </div>
                  <div className="fish-card-info">
                    <h3 className="fish-card-title">{item.name}</h3>
                    <div className="fish-card-weight">
                      <span style={{ fontSize: '13px' }}>ওজন: {item.weight}</span>
                    </div>
                    <div className="fish-card-footer" style={{ gap: '8px', width: '100%', marginTop: '12px', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
                      <span className="fish-card-price" style={{ alignSelf: 'flex-start' }}>৳{toBanglaDigits(item.price)}</span>
                      <div className="flex" style={{ gap: '8px', width: '100%' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ flexGrow: 1, padding: '8px', fontSize: '12px' }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            addToCart({
                              id: item.id,
                              name: item.name,
                              price: item.price,
                              weight: item.weight,
                              photo_url: item.photo_url
                            });
                            showToast(`"${item.name}" ঝুড়িতে যোগ করা হয়েছে!`);
                          }}
                        >
                          ঝুড়িতে রাখুন
                        </button>
                        <button
                          className="btn btn-accent btn-sm"
                          style={{ flexGrow: 1, padding: '8px', fontSize: '12px' }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            addToCart({
                              id: item.id,
                              name: item.name,
                              price: item.price,
                              weight: item.weight,
                              photo_url: item.photo_url
                            });
                            router.push('/checkout');
                          }}
                        >
                          অর্ডার করুন
                        </button>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Success Toast */}
      {toastMessage && (
        <div className="toast">
          <span style={{ fontSize: '16px' }}>✔️</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} প্রোটিন লাভার্স - সকল স্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>
    </div>
  );
}
