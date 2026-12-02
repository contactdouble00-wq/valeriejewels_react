import { apiService } from '../services/api';

let sdkPromise;
export const checkoutItems = (items) => items.map(item => ({
  productId: item.productId || item.id,
  variantId: item.variantId || null,
  bundleId: item.bundleId || null,
  isBundle: Boolean(item.isBundle),
  quantity: item.quantity,
}));

function loadSdk() {
  if (!document.getElementById('fastrr-styles')) {
    const styles = document.createElement('link');
    styles.id = 'fastrr-styles'; styles.rel = 'stylesheet';
    styles.href = 'https://checkout-ui.shiprocket.com/assets/styles/shopify.css';
    document.head.appendChild(styles);
  }
  if (typeof window.HeadlessCheckout?.addToCart === 'function') return Promise.resolve();
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    // Shiprocket's checkout SDK still serves custom checkout sessions from this host.
    window.checkoutBuyer = 'https://fastrr-boost-ui.pickrr.com/';
    let domain = document.getElementById('sellerDomain');
    if (!domain) {
      domain = document.createElement('input');
      domain.type = 'hidden'; domain.id = 'sellerDomain';
      document.body.appendChild(domain);
    }
    domain.value = import.meta.env.VITE_FASTRR_SELLER_DOMAIN || 'valeriejewels.in';
    const script = document.createElement('script');
    script.src = import.meta.env.VITE_FASTRR_SDK_URL || 'https://checkout-ui.shiprocket.com/assets/js/channels/shopify.js';
    script.async = true;
    const fail = () => {
      clearTimeout(timer); script.remove(); sdkPromise = null;
      reject(new Error('Secure checkout could not load. Please retry or contact support.'));
    };
    const timer = setTimeout(fail, 15000);
    script.onload = () => {
      if (typeof window.HeadlessCheckout?.addToCart !== 'function') { fail(); return; }
      clearTimeout(timer); resolve();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return sdkPromise;
}

export async function startFastrrCheckout(items, couponCode = '', event = null) {
  const normalizedItems = checkoutItems(items);
  const [, session] = await Promise.all([
    loadSdk(),
    apiService.createFastrrSession({ items: normalizedItems, couponCode }),
  ]);
  if (!session?.token) throw new Error('Checkout did not return a session. Please retry.');
  try { localStorage.setItem(`fastrr_cart_${session.session_id}`, JSON.stringify(normalizedItems)); } catch (_) {}
  window.HeadlessCheckout.addToCart(event, session.token, { fallbackUrl: window.location.href }, () => {});
}
