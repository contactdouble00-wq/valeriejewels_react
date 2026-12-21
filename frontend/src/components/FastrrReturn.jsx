import React, { useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { useCart } from '../context/CartContext';
import { checkoutItems } from '../utils/fastrrCheckout';

export default function FastrrReturn({ onOrderConfirmed }) {
  const [sessionId, setSessionId] = useState(() => {
    const raw = new URLSearchParams(window.location.search).get('fastrr_return') || '';
    return raw.match(/^([a-f0-9]{64})/)?.[1] || null;
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { cartItems, clearCart } = useCart();
  useEffect(() => {
    if (!sessionId || !/^[a-f0-9]{64}$/.test(sessionId)) return;
    let stopped = false, timer, attempts = 0;
    setError('');
    const poll = async () => {
      try {
        const data = await apiService.getFastrrStatus(sessionId);
        if (stopped) return;
        if (data.confirmed || data.payment_received) { setResult(data); return; }
      } catch (_) { if (stopped) return; }
      if (++attempts < 20) timer = setTimeout(poll, 3000);
      else setError('Your order confirmation is still pending. Check again or contact support before paying again.');
    };
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [sessionId, retry]);
  useEffect(() => {
    if (!result?.confirmed) return;
    try {
      const key = `fastrr_cart_${sessionId}`;
      if (localStorage.getItem(key) === JSON.stringify(checkoutItems(cartItems))) clearCart();
      localStorage.removeItem(key);
    } catch (_) {}
    if (result.order_number && typeof onOrderConfirmed === 'function') {
      const url = new URL(window.location.href);
      ['fastrr_return', 'oid', 'ost'].forEach(p => url.searchParams.delete(p));
      window.history.replaceState(null, '', url);
      setSessionId(null);
      onOrderConfirmed(result.order_number);
    }
  }, [result, sessionId, cartItems, clearCart, onOrderConfirmed]);
  if (!sessionId || !/^[a-f0-9]{64}$/.test(sessionId)) return null;
  const close = () => {
    const url = new URL(window.location.href);
    ['fastrr_return', 'oid', 'ost'].forEach(p => url.searchParams.delete(p));
    window.history.replaceState(null, '', url); setSessionId(null);
  };
  return <div role="dialog" aria-modal="true" aria-label="Order confirmation" className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-5">
    <div className="bg-white rounded-2xl p-6 max-w-sm space-y-4">
      <h2 className="type-section ">{result?.confirmed ? 'Order confirmed' : result?.payment_received ? 'Payment received' : 'Confirming your order'}</h2>
      <p role="status">{result?.confirmed ? `Your order number is ${result.order_number}.` : result?.payment_received ? `We received your payment for ${result.order_number}. Your order is being reviewed before dispatch. Please do not pay again.` : error || 'Waiting for secure confirmation. Please do not pay again.'}</p>
      {error && <button onClick={() => setRetry(n => n + 1)} className="p-3 bg-purple-800 text-white rounded-xl">Check again</button>}
      <button onClick={close} className="p-3">Close</button>
    </div>
  </div>;
}
