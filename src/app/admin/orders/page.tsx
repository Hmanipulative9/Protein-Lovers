'use client';

import React, { useState, useEffect } from 'react';
import { supabase, isMockMode } from '@/lib/supabase';
import { LogOut, CheckCircle, ChevronDown, ChevronUp, Phone, Clock, MapPin, User, ShoppingBag, Trash, Copy } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toBanglaDigits } from '@/lib/utils';

interface OrderItem {
  id: string;
  order_id: string;
  fish_id: string | null;
  fish_name: string;
  quantity: number;
  price_at_order: number;
}

interface Order {
  id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  status: string; // 'New', 'Preparing', 'Delivered'
  total_price: number;
  created_at: string;
  order_items?: OrderItem[];
}

const LOCAL_FALLBACK_ORDERS: Order[] = [
  {
    id: 'order-mock-1',
    customer_name: 'সাকিব আল হাসান',
    customer_phone: '01712345678',
    address: 'ঢাকা জেলা, মিরপুর এলাকা, হাউজিং রোড-৩, বাসা-১২',
    status: 'New',
    total_price: 1580,
    created_at: new Date(Date.now() - 30 * 60000).toISOString(), // 30 mins ago
    order_items: [
      {
        id: 'item-1',
        order_id: 'order-mock-1',
        fish_id: 'mock-1',
        fish_name: 'পদ্মার তাজা ইলিশ',
        quantity: 1,
        price_at_order: 1200
      },
      {
        id: 'item-2',
        order_id: 'order-mock-1',
        fish_id: 'mock-2',
        fish_name: 'নদীর বড় রুই',
        quantity: 1,
        price_at_order: 380
      }
    ]
  },
  {
    id: 'order-mock-2',
    customer_name: 'মাশরাফি বিন মর্তুজা',
    customer_phone: '01811223344',
    address: 'চট্টগ্রাম জেলা, সদর (Sadar) এলাকা, জিইসি মোড়, বাসা-৪৮',
    status: 'Preparing',
    total_price: 1830,
    created_at: new Date(Date.now() - 120 * 60000).toISOString(), // 2 hours ago
    order_items: [
      {
        id: 'item-3',
        order_id: 'order-mock-2',
        fish_id: 'mock-3',
        fish_name: 'বড় সাইজের গলদা চিংড়ি',
        quantity: 2,
        price_at_order: 850
      }
    ]
  }
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Auth route check
    const session = localStorage.getItem('protin_lovers_admin_session');
    if (!session) {
      router.push('/admin/login');
      return;
    }

    fetchOrders();
  }, []);

  async function fetchOrders() {
    try {
      if (isMockMode) {
        const stored = localStorage.getItem('protin_lovers_local_orders');
        if (stored) {
          setOrders(JSON.parse(stored));
        } else {
          // Seed initial fallback list for live demo
          localStorage.setItem('protin_lovers_local_orders', JSON.stringify(LOCAL_FALLBACK_ORDERS));
          setOrders(LOCAL_FALLBACK_ORDERS);
        }
        setLoading(false);
        return;
      }

      // Live Supabase Mode: Select orders along with their order_items
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.warn('Failed to fetch orders from database, using local storage/fallback.', err);
      const stored = localStorage.getItem('protin_lovers_local_orders');
      setOrders(stored ? JSON.parse(stored) : LOCAL_FALLBACK_ORDERS);
    } finally {
      setLoading(false);
    }
  }

  const toggleExpand = (orderId: string) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    // Update local state immediately for fast visual feedback
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status: newStatus } : order))
    );

    const statusTranslations: Record<string, string> = {
      New: 'নতুন (New)',
      Preparing: 'অনুমোদিত (Approved)',
      Delivered: 'ডেলিভারি সম্পন্ন (Delivered)'
    };
    showToast(`অর্ডারের স্টেটাস আপডেট হয়েছে: ${statusTranslations[newStatus]}`);

    const isMock = orderId.startsWith('order-mock-') || isMockMode;

    if (isMock) {
      try {
        const stored = localStorage.getItem('protin_lovers_local_orders');
        let list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_ORDERS;
        list = list.map((order: any) => order.id === orderId ? { ...order, status: newStatus } : order);
        localStorage.setItem('protin_lovers_local_orders', JSON.stringify(list));
      } catch (e) {
        console.error('Failed to update mock order status:', e);
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) throw error;
    } catch (err) {
      console.error('Failed to update order status in database:', err);
      showToast('ডাটাবেজ আপডেট করতে সমস্যা হয়েছে, কানেকশন চেক করুন।');
      fetchOrders();
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm('আপনি কি নিশ্চিতভাবে এই অর্ডারটি ডিলিট করতে চান?')) {
      return;
    }

    const originalList = [...orders];
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    showToast('অর্ডারটি ডিলিট করা হয়েছে।');

    const isMock = orderId.startsWith('order-mock-') || isMockMode;

    if (isMock) {
      try {
        const stored = localStorage.getItem('protin_lovers_local_orders');
        let list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_ORDERS;
        list = list.filter((order: any) => order.id !== orderId);
        localStorage.setItem('protin_lovers_local_orders', JSON.stringify(list));
      } catch (e) {
        console.error('Failed to delete mock order:', e);
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId);

      if (error) throw error;
    } catch (err) {
      console.error('Failed to delete order from database:', err);
      showToast('ডাটাবেজ থেকে ডিলিট করা যায়নি, কানেকশন চেক করুন।');
      setOrders(originalList);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('protin_lovers_admin_session');
    router.push('/admin/login');
  };

  const handleCopyText = (text: string, label: string) => {
    try {
      navigator.clipboard.writeText(text);
      showToast(`"${label}" কপি করা হয়েছে!`);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('bn-BD', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
        year: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'New': return 'status-new';
      case 'Preparing': return 'status-preparing';
      case 'Delivered': return 'status-delivered';
      default: return '';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'New': return 'নতুন অর্ডার';
      case 'Preparing': return 'অনুমোদিত';
      case 'Delivered': return 'ডেলিভারি সম্পন্ন';
      default: return status;
    }
  };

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
            <Link href="/admin/orders" className="btn btn-secondary btn-sm" style={{ borderColor: 'var(--primary-color)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>অর্ডারসমূহ</span>
              {orders.filter((o) => o.status === 'New').length > 0 && (
                <span style={{ backgroundColor: '#ef4444', color: 'white', borderRadius: '50%', width: '18px', height: '18px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                  {toBanglaDigits(orders.filter((o) => o.status === 'New').length)}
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
            <h1 style={{ fontSize: '26px' }}>গ্রাহকদের অর্ডার তালিকা</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>গ্রাহকদের পাঠানো নতুন অর্ডার চেক করুন এবং প্রসেসিং ও ডেলিভারি আপডেট করুন।</p>
          </div>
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
            <p>অর্ডার লোড হচ্ছে...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex-center" style={{ minHeight: '220px', flexDirection: 'column', gap: '16px', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', padding: '30px' }}>
            <ShoppingBag size={42} color="var(--text-muted)" />
            <h3>কোনো অর্ডার পাওয়া যায়নি!</h3>
            <p>গ্রাহকরা অর্ডার করা শুরু করলে এখানে দেখতে পাবেন।</p>
          </div>
        ) : (
          <div className="admin-orders-list">
            {orders.map((order) => {
              const isExpanded = !!expandedOrders[order.id];
              return (
                <div 
                  key={order.id} 
                  className={`order-item-card ${isExpanded ? 'expanded' : ''}`}
                >
                  {/* Summary row */}
                  <div 
                    className="order-item-summary"
                    onClick={() => toggleExpand(order.id)}
                  >
                    <div>
                      <div className="flex-center" style={{ gap: '8px', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-white)' }}>
                          {order.customer_name}
                        </span>
                        <span className={`status-badge ${getStatusClass(order.status)}`}>
                          {getStatusText(order.status)}
                        </span>
                      </div>
                      <div className="flex-center" style={{ gap: '12px', color: 'var(--text-muted)', fontSize: '12px', marginTop: '6px', justifyContent: 'flex-start' }}>
                        <span className="flex-center" style={{ gap: '4px' }}>
                          <Clock size={12} />
                          {formatDate(order.created_at)}
                        </span>
                        <span className="flex-center" style={{ gap: '4px' }}>
                          <Phone size={12} />
                          {order.customer_phone}
                        </span>
                      </div>
                    </div>

                    <div className="flex-center" style={{ gap: '16px' }}>
                      <div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginRight: '4px' }}>বিল:</span>
                        <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-color)' }}>
                          ৳{toBanglaDigits(order.total_price)}
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-muted)' }}>
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded detail section */}
                  {isExpanded && (
                    <div className="order-item-details">
                      
                      <div className="grid-cols-1 grid-cols-2" style={{ gap: '20px', marginBottom: '24px', alignItems: 'start' }}>
                        
                        {/* Customer & delivery info */}
                        <div>
                          <h4 style={{ fontSize: '14px', color: 'var(--text-white)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <User size={14} color="var(--primary-color)" />
                            <span>ডেলিভারি বিবরণ</span>
                          </h4>
                          <p style={{ fontSize: '14px', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <strong>নাম:</strong> {order.customer_name}
                            <button
                              onClick={() => handleCopyText(order.customer_name, 'নাম')}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', display: 'inline-flex', alignItems: 'center' }}
                              title="নাম কপি করুন"
                            >
                              <Copy size={12} />
                            </button>
                          </p>
                          <p style={{ fontSize: '14px', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <strong>মোবাইল:</strong> 
                            <a href={`tel:${order.customer_phone}`} style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>{order.customer_phone}</a>
                            <button
                              onClick={() => handleCopyText(order.customer_phone, 'মোবাইল নম্বর')}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', display: 'inline-flex', alignItems: 'center' }}
                              title="মোবাইল কপি করুন"
                            >
                              <Copy size={12} />
                            </button>
                          </p>
                          <p style={{ fontSize: '14px', color: 'var(--text-white)', marginTop: '4px', display: 'flex', alignItems: 'start', gap: '8px' }}>
                            <MapPin size={14} style={{ marginTop: '3px', flexShrink: 0 }} />
                            <span>
                              <strong>ঠিকানা:</strong> {order.address}
                              <button
                                onClick={() => handleCopyText(order.address, 'ঠিকানা')}
                                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', display: 'inline-flex', alignItems: 'center', marginLeft: '6px' }}
                                title="ঠিকানা কপি করুন"
                              >
                                <Copy size={12} />
                              </button>
                            </span>
                          </p>
                        </div>

                        {/* Order Items */}
                        <div>
                          <h4 style={{ fontSize: '14px', color: 'var(--text-white)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <ShoppingBag size={14} color="var(--primary-color)" />
                            <span>মাছের তালিকা</span>
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {order.order_items?.map((item) => (
                              <div key={item.id} className="flex-between" style={{ fontSize: '14px', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '6px' }}>
                                <span style={{ color: 'var(--text-white)' }}>
                                  {item.fish_name} <span style={{ color: 'var(--text-muted)' }}>x {toBanglaDigits(item.quantity)}</span>
                                </span>
                                <span style={{ fontWeight: 600 }}>৳{toBanglaDigits(item.price_at_order * item.quantity)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                      </div>

                      {/* State Modifier Actions for Owner UX */}
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '10px', fontWeight: 600 }}>
                          অর্ডারের স্টেটাস পরিবর্তন করুন:
                        </div>
                        <div className="flex" style={{ gap: '12px', flexWrap: 'wrap' }}>
                          <button
                            className={`btn btn-sm ${order.status === 'New' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => handleUpdateStatus(order.id, 'New')}
                            style={{ flexGrow: 1 }}
                          >
                            নতুন (New)
                          </button>
                          <button
                            className={`btn btn-sm ${order.status === 'Preparing' ? 'btn-accent' : 'btn-secondary'}`}
                            onClick={() => handleUpdateStatus(order.id, 'Preparing')}
                            style={{ flexGrow: 1 }}
                          >
                            অনুমোদন করুন (Approve)
                          </button>
                          <button
                            className={`btn btn-sm ${order.status === 'Delivered' ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ flexGrow: 1, ...(order.status === 'Delivered' ? { backgroundColor: '#10b981' } : {}) }}
                            onClick={() => handleUpdateStatus(order.id, 'Delivered')}
                          >
                            ডেলিভারি সম্পন্ন (Delivered)
                          </button>
                          
                          <button
                            className="btn btn-sm"
                            style={{ flexGrow: 1, backgroundColor: '#ef4444', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                            onClick={() => handleDeleteOrder(order.id)}
                          >
                            <Trash size={14} />
                            <span>ডিলিট করুন (Delete)</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              );
            })}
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
