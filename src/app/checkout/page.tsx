'use client';

import React, { useState, useEffect } from 'react';
import { useCart } from '@/context/cart-context';
import { ShoppingBag, ChevronLeft, User, Phone, MapPin, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toBanglaDigits, getSiteSettings } from '@/lib/utils';

const DISTRICTS = [
  'ঢাকা',
  'চট্টগ্রাম',
  'সিলেট',
  'রাজশাহী',
  'খুলনা',
  'বরিশাল',
  'রংপুর',
  'ময়মনসিংহ',
  'গাজীপুর',
  'নারায়ণগঞ্জ',
  'কুমিল্লা',
  'অন্যান্য জেলা'
];

const DHAKA_AREAS = [
  'মিরপুর',
  'উত্তরা',
  'গুলশান',
  'বনানী',
  'ধানমন্ডি',
  'মোহাম্মদপুর',
  'বাড্ডা',
  'খিলগাঁও',
  'মতিঝিল',
  'পুরান ঢাকা',
  'যাত্রাবাড়ী',
  'অন্যান্য এলাকা'
];

const OTHER_AREAS = [
  'সদর (Sadar)',
  'অন্যান্য থানা/উপজেলা'
];

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('ঢাকা');
  const [selectedArea, setSelectedArea] = useState('মিরপুর');
  const [address, setAddress] = useState('');
  const [headerSearch, setHeaderSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    setSettings(getSiteSettings());
  }, []);

  const deliveryCharge = settings 
    ? (selectedDistrict === 'ঢাকা' ? settings.deliveryInside : settings.deliveryOutside)
    : (selectedDistrict === 'ঢাকা' ? 80 : 130);
  const grandTotal = cartTotal + deliveryCharge;

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedDistrict(val);
    if (val === 'ঢাকা') {
      setSelectedArea('মিরপুর');
    } else {
      setSelectedArea('সদর (Sadar)');
    }
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearch.trim()) return;
    router.push(`/?search=${encodeURIComponent(headerSearch.trim())}`);
  };

  // Redirect to home if cart is empty on page load (unless submitting)
  useEffect(() => {
    if (cart.length === 0 && !isSubmitting) {
      router.push('/');
    }
  }, [cart, router, isSubmitting]);

  if (cart.length === 0 && !isSubmitting) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName || !customerPhone || !address) {
      alert('অনুগ্রহ করে সব তথ্য প্রদান করুন।');
      return;
    }

    setIsSubmitting(true);

    try {
      // Format address with selected District and Area
      const formattedAddress = `${selectedDistrict} জেলা, ${selectedArea} এলাকা, ${address}`;

      // Call Next.js API to create order in database
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          address: formattedAddress,
          items: cart,
          totalPrice: grandTotal
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'অর্ডার করতে কোনো সমস্যা হয়েছে।');
      }

      // Save order to localStorage fallback for mock demo
      try {
        const storedOrders = localStorage.getItem('protin_lovers_local_orders');
        const list = storedOrders ? JSON.parse(storedOrders) : [];
        const newLocalOrder = {
          id: result.orderId,
          customer_name: customerName,
          customer_phone: customerPhone,
          address: formattedAddress,
          status: 'New',
          total_price: grandTotal,
          created_at: new Date().toISOString(),
          order_items: cart.map(item => ({
            id: `item-${Date.now()}-${Math.random()}`,
            fish_name: item.name,
            quantity: item.quantity,
            price_at_order: item.price
          }))
        };
        localStorage.setItem('protin_lovers_local_orders', JSON.stringify([newLocalOrder, ...list]));
      } catch (e) {
        console.error('Failed to save order to localStorage:', e);
      }

      // Clear the local cart context
      clearCart();

      // Redirect to confirmation page with order status details
      router.push(`/order-confirmed?orderId=${result.orderId}`);
    } catch (err: any) {
      alert(err.message || 'অর্ডার সাবমিট করতে ব্যর্থ হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন।');
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/logo.png" alt="Protin Lovers Logo" style={{ height: '42px', width: 'auto', borderRadius: '4px', backgroundColor: 'white', padding: '2px' }} />
            <span style={{ fontSize: '20px', fontWeight: 800 }}>প্রোটিন লাভার্স</span>
          </Link>

          <Link href="/" className="btn btn-secondary btn-sm" style={{ gap: '4px' }}>
            <ChevronLeft size={16} />
            <span>হোমে ফিরুন</span>
          </Link>
        </div>
      </header>

      {/* Main Form & Cart Summary */}
      <main className="container" style={{ padding: '40px 20px 80px', flexGrow: 1 }}>
        <h1 style={{ marginBottom: '30px', fontSize: '28px', textAlign: 'center' }}>চেকআউট ও অর্ডার সম্পন্ন করুন</h1>

        <div className="grid-cols-1 grid-cols-2" style={{ alignItems: 'start', gap: '30px' }}>
          
          {/* Checkout Form */}
          <div className="admin-card" style={{ padding: '30px' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              ডেলিভারি ঠিকানা ও তথ্য
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="customer_name">আপনার নাম</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="customer_name"
                    className="form-control"
                    placeholder="উদা: হাসান আলী"
                    style={{ paddingLeft: '40px' }}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />
                  <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '15px' }} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="customer_phone">মোবাইল নম্বর</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="tel"
                    id="customer_phone"
                    className="form-control"
                    placeholder="উদা: 01881305361"
                    style={{ paddingLeft: '40px' }}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                  />
                  <Phone size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '15px' }} />
                </div>
              </div>

              {/* District and Area Dropdowns */}
              <div className="form-group" style={{ display: 'flex', gap: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label className="form-label" htmlFor="district_select">জেলা (District)</label>
                  <select
                    id="district_select"
                    className="form-control"
                    style={{ padding: '8px 12px', height: '42px', appearance: 'auto', backgroundColor: '#0f172a', border: '1px solid var(--border-color)', color: 'var(--text-white)' }}
                    value={selectedDistrict}
                    onChange={handleDistrictChange}
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <label className="form-label" htmlFor="area_select">থানা/এলাকা (Area)</label>
                  <select
                    id="area_select"
                    className="form-control"
                    style={{ padding: '8px 12px', height: '42px', appearance: 'auto', backgroundColor: '#0f172a', border: '1px solid var(--border-color)', color: 'var(--text-white)' }}
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                  >
                    {selectedDistrict === 'ঢাকা' ? (
                      DHAKA_AREAS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))
                    ) : (
                      OTHER_AREAS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="customer_address">ডেলিভারির সম্পূর্ণ ঠিকানা (রোড, বাসা নং ইত্যাদি)</label>
                <div style={{ position: 'relative' }}>
                  <textarea
                    id="customer_address"
                    className="form-control"
                    placeholder="উদা: বাসা নং ৪, রোড নং ১০, সেক্টর-৪"
                    style={{ paddingLeft: '40px', minHeight: '80px' }}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  ></textarea>
                  <MapPin size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '15px' }} />
                </div>
              </div>

              <button 
                type="submit" 
                className="btn btn-accent btn-full" 
                style={{ padding: '14px', fontSize: '16px', marginTop: '10px' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    <span>অর্ডার প্রসেস হচ্ছে...</span>
                  </>
                ) : (
                  <span>অর্ডার নিশ্চিত করুন (৳{toBanglaDigits(grandTotal)})</span>
                )}
              </button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="admin-card" style={{ padding: '30px', backgroundColor: 'rgba(255,255,255,0.01)' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingBag color="var(--primary-color)" />
              <span>অর্ডারের তালিকা</span>
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              {cart.map((item) => (
                <div key={item.id} className="flex-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-white)' }}>{item.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      ওজন: {item.weight} | পরিমাণ: {item.quantity} টি
                    </div>
                  </div>
                  <span style={{ fontWeight: 700, color: 'var(--text-white)' }}>৳{toBanglaDigits(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '2px solid var(--border-color)', paddingTop: '16px' }}>
              <div className="flex-between" style={{ marginBottom: '10px' }}>
                <span style={{ color: 'var(--text-muted)' }}>উপমোট (Subtotal):</span>
                <span>৳{toBanglaDigits(cartTotal)}</span>
              </div>
              <div className="flex-between" style={{ marginBottom: '16px' }}>
                <span style={{ color: 'var(--text-muted)' }}>ডেলিভারি চার্জ:</span>
                <span>৳{toBanglaDigits(deliveryCharge)} ({selectedDistrict === 'ঢাকা' ? 'ঢাকার ভিতরে' : 'ঢাকার বাইরে'})</span>
              </div>
              <div className="flex-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <span style={{ fontWeight: 700, fontSize: '18px' }}>সর্বমোট বিল:</span>
                <span style={{ fontSize: '26px', fontWeight: 800, color: 'var(--accent-color)' }}>৳{toBanglaDigits(grandTotal)}</span>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} প্রোটিন লাভার্স - সকল স্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>

      {/* Spinner animation keyframe style injected globally */}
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
