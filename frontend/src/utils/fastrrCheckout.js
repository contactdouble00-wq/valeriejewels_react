import { apiService } from '../services/api';

let sdkPromise;
let contactListener;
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
  if (contactListener) window.removeEventListener('message', contactListener);
  const contact = { phone: '', firstName: '', lastName: '', name: '' };
  contactListener = (message) => {
    const frame = document.getElementById('headless-iframe');
    if (!frame || message.source !== frame.contentWindow || message.origin !== new URL(frame.src).origin) return;
    const events = [message.data];
    if (Array.isArray(message.data?.actions)) {
      events.push(...message.data.actions.map(({ action, trigger, data, eventName }) => ({ trigger: trigger || action, data, eventName })));
    }
    let changed = false;
    for (const entry of events) {
      if (!entry || typeof entry !== 'object') continue;
      const data = entry.data;
      if (entry.trigger === 'Moengage' && data && typeof data === 'object') {
        if (data.phoneNo) { contact.phone = String(data.phoneNo); changed = true; }
        if (data.phone) { contact.phone = String(data.phone); changed = true; }
        if (data.firstName) { contact.firstName = String(data.firstName); changed = true; }
        if (data.lastName) { contact.lastName = String(data.lastName); changed = true; }
        if (data.name) { contact.name = String(data.name); changed = true; }
      } else if (entry.trigger === 'Webengage' && typeof data === 'string') {
        if (entry.eventName === 'we_phone') { contact.phone = data; changed = true; }
        if (entry.eventName === 'we_first_name') { contact.firstName = data; changed = true; }
        if (entry.eventName === 'we_last_name') { contact.lastName = data; changed = true; }
      } else if (['ucNotifyHandler', 'tripleWhaleHandler'].includes(entry.trigger) && data?.phone) {
        contact.phone = String(data.phone); changed = true;
      }
    }
    if (changed) {
      contact.name = `${contact.firstName} ${contact.lastName}`.trim() || contact.name;
      apiService.syncFastrrContact(session.session_id, session.contact_token, { phone: contact.phone, name: contact.name }).catch(() => {});
    }
  };
  window.addEventListener('message', contactListener);
  window.HeadlessCheckout.addToCart(event, session.token, { fallbackUrl: window.location.href }, () => {});
}
