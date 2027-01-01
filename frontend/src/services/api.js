import { cleanStorefrontCopy } from '../utils/storefrontCopy';
/**
 * VALERIE JEWELS — API Client Service
 */

function getApiBaseUrl() {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLocal) {
      const envUrl = import.meta.env.VITE_API_BASE_URL;
      if (envUrl && envUrl.startsWith('https://')) {
        return envUrl.replace(/\/+$/, '');
      }
      return '/api';
    }
  }
  const rawUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
  return rawUrl.replace(/\/+$/, '');
}

const API_BASE_URL = getApiBaseUrl();

/**
 * Helper to handle fetch responses safely
 */
async function handleResponse(response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API error with status ${response.status}`);
  }
  const result = await response.json();
  return result.data;
}

import { SEED_CATEGORIES } from '../data/seedCatalog';
import { DEFAULT_POLICIES } from '../data/defaultPolicies';
import { DEFAULT_FAQS_DATA, withJhumkhaFaqs } from '../data/defaultFaqs';
import { normalizeProductMedia } from '../utils/mediaUtils';

export const apiService = {
  /**
   * Generic GET request helper
   */
  async get(endpoint) {
    const sep = endpoint.includes('?') ? '&' : '?';
    const target = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    const url = `${target}${sep}_t=${Date.now()}`;
    const response = await fetch(url, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
      },
    });
    if (!response.ok) {
      throw new Error(`GET ${endpoint} failed with status ${response.status}`);
    }
    return await response.json();
  },

  /**
   * Check backend health and status
   */
  async getHealth() {
    try {
      const response = await fetch(`${API_BASE_URL}/health.php?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (response.ok) return await response.json();
    } catch {
      // Return safe offline state
    }
    return {
      success: true,
      data: {
        store: 'VALERIE JEWELS',
        status: 'online',
        database: { connected: false, message: 'Running with cached catalog' },
      },
    };
  },

  /**
   * Fetch all active categories with seed fallback
   */
  async getCategories() {
    try {
      const response = await fetch(`${API_BASE_URL}/products/categories.php?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
        },
      });
      if (response.ok) {
        const result = await response.json();
        if (Array.isArray(result.data) && result.data.length > 0) {
          try {
            localStorage.setItem('valerie_categories_cache', JSON.stringify(result.data));
          } catch (e) {}
          return result.data;
        }
      }
    } catch (err) {
      console.warn('API getCategories error, falling back to cached or seed categories:', err);
    }
    try {
      const cached = localStorage.getItem('valerie_categories_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return SEED_CATEGORIES;
  },

  /**
   * Fetch products with optional filters and pagination; empty when the shop data cannot be loaded
   */
  async getProducts(params = {}) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'all') query.append('category', params.category);
    if (params.minPrice) query.append('min_price', params.minPrice);
    if (params.maxPrice) query.append('max_price', params.maxPrice);
    if (params.sort) query.append('sort', params.sort);
    if (params.bestseller) query.append('bestseller', params.bestseller);
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);

    try {
      const qs = query.toString();
      const url = `${API_BASE_URL}/products/list.php?${qs ? qs + '&' : ''}_t=${Date.now()}`;
      const response = await fetch(url, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
        },
      });
      if (response.ok) {
        const result = await response.json();
        if (Array.isArray(result.data)) {
          return {
            products: result.data.map(normalizeProductMedia),
            meta: result.meta || {},
          };
        }
      }
    } catch (err) {
      console.warn('API getProducts error, showing no products:', err);
    }
    return { products: [], meta: {} };
  },

  /**
   * Fetch full product details by slug or id with fuzzy resolution
   */
  async getProductDetail(slugOrId, options = {}) {
    if (!slugOrId) return null;
    const isId = typeof slugOrId === 'number' || /^\d+$/.test(slugOrId);
    const param = isId ? `id=${slugOrId}` : `slug=${encodeURIComponent(slugOrId)}`;

    const adminToken = (typeof window !== 'undefined') ? (localStorage.getItem('valerie_admin_token') || '') : '';
    const headers = {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
    };
    if (adminToken) {
      headers['Authorization'] = `Bearer ${adminToken}`;
      headers['X-Admin-Token'] = adminToken;
    }
    const tokenQuery = (adminToken || options.preview) ? `&preview=1&token=${encodeURIComponent(adminToken)}` : '';

    try {
      const url = `${API_BASE_URL}/products/detail.php?${param}${tokenQuery}&_t=${Date.now()}`;
      const response = await fetch(url, {
        cache: 'no-store',
        headers,
      });
      if (response.ok) {
        const result = await response.json();
        if (result.data) return normalizeProductMedia(result.data);
      }
      // If 404, proceed to the catalog fallback rather than aborting immediately
    } catch (err) {
      console.warn('API getProductDetail error, checking catalog fallback:', err);
    }

    const isMystery =
      slugOrId === 'mystery-jewellery-jar' ||
      slugOrId === 'mystery-jar' ||
      slugOrId === 'valerie-signature-mystery-jar' ||
      (typeof slugOrId === 'string' && slugOrId.toLowerCase().includes('mystery'));

    // Secondary Fallback: If not found by exact slug, search catalog for partial/fuzzy match
    if (!isId && typeof slugOrId === 'string') {
      try {
        const catalogRes = await this.getProducts({ limit: 100 });
        const catalog = catalogRes?.products || [];
        const normTarget = slugOrId.toLowerCase().replace(/[^a-z0-9]/g, ' ');
        const targetWords = normTarget.split(/\s+/).filter((w) => w.length > 2);

        let bestMatch = null;
        let highestScore = 0;

        for (const item of catalog) {
          const itemSlug = (item.slug || '').toLowerCase();
          const itemName = (item.name || '').toLowerCase();
          const itemCat = (item.category_slug || '').toLowerCase();

          // High priority: Mystery Jar resolution
          if (isMystery && (itemCat.includes('mystery') || itemName.includes('mystery') || itemSlug === 't' || itemSlug.includes('mystery'))) {
            bestMatch = item;
            break;
          }

          if (itemSlug === slugOrId.toLowerCase()) {
            bestMatch = item;
            break;
          }
          if (itemSlug && itemSlug.length > 2 && (itemSlug.includes(slugOrId.toLowerCase()) || slugOrId.toLowerCase().includes(itemSlug))) {
            bestMatch = item;
            break;
          }

          let score = 0;
          for (const word of targetWords) {
            if (itemSlug.includes(word) || itemName.includes(word)) {
              score++;
            }
          }
          if (score > highestScore && score >= 2) {
            highestScore = score;
            bestMatch = item;
          }
        }

        if (bestMatch && bestMatch.id) {
          try {
            const detailRes = await fetch(`${API_BASE_URL}/products/detail.php?id=${bestMatch.id}&_t=${Date.now()}`);
            if (detailRes.ok) {
              const resJson = await detailRes.json();
              if (resJson.data) return normalizeProductMedia(resJson.data);
            }
          } catch (_) {}
          return normalizeProductMedia(bestMatch);
        }
      } catch (catErr) {
        console.warn('API getProductDetail catalog fallback error:', catErr);
      }
    }

    return null;
  },

  /**
   * Fetch curated bundles and combo offers
   */
  async getBundles() {
    try {
      const response = await fetch(`${API_BASE_URL}/products/bundles.php`);
      if (response.ok) {
        const result = await response.json();
        if (Array.isArray(result.data) && result.data.length > 0) {
          return result.data;
        }
      }
    } catch (err) {
      console.warn('API getBundles error, showing no bundles:', err);
    }
    return [];
  },

  /**
   * Customer and Admin Login
   */
  async login({ email, password, isAdminPortal = false }) {
    const response = await fetch(`${API_BASE_URL}/auth/login.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, is_admin_portal: isAdminPortal }),
    });
    return handleResponse(response);
  },

  /**
   * Customer Registration
   */
  async register({ name, email, phone, password }) {
    const response = await fetch(`${API_BASE_URL}/auth/register.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password }),
    });
    return handleResponse(response);
  },

  /**
   * Fetch current authenticated profile
   */
  async getMe(token) {
    const response = await fetch(`${API_BASE_URL}/auth/me.php`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  /**
   * Phase 5: Calculate checkout totals & payment splits strictly server-side
   */
  async calculateCheckout({ items, couponCode = '' }) {
    const response = await fetch(`${API_BASE_URL}/payments/calculate.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        coupon_code: couponCode,
      }),
    });
    return handleResponse(response);
  },

  /**
   * Phase 5: Initiate checkout & create order in MySQL
   */
  async initiateCheckout(checkoutPayload, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(`${API_BASE_URL}/payments/initiate.php`, {
      method: 'POST',
      headers,
      body: JSON.stringify(checkoutPayload),
    });
    return handleResponse(response);
  },

  /**
   * Phase 5: Verify payment status & get order receipt
   */
  async verifyPayment(verificationData, simulateSuccess = false) {
    let payload;
    if (typeof verificationData === 'string') {
      payload = {
        order_number: verificationData,
        ...(simulateSuccess ? { simulate_success: true } : {}),
      };
    } else if (verificationData && typeof verificationData === 'object') {
      payload = { ...verificationData };
      if (simulateSuccess) payload.simulate_success = true;
    } else {
      throw new Error('Order number or payment verification data is required');
    }

    const response = await fetch(`${API_BASE_URL}/payments/verify.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  /**
   * Report payment failed or drop-off to trigger instant customer recovery email
   */
  async reportPaymentFailed(data) {
    const response = await fetch(`${API_BASE_URL}/payments/report_failed.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      keepalive: true,
    });
    return handleResponse(response);
  },

  /**
   * Phase 6: Track order by order reference & contact
   */
  async trackOrder(orderNumber, contact = '') {
    const query = new URLSearchParams({
      order_number: orderNumber,
    });
    if (contact) query.append('contact', contact);

    const response = await fetch(`${API_BASE_URL}/orders/track.php?${query.toString()}`);
    return handleResponse(response);
  },

  /**
   * Fetch verified order confirmation details
   */
  async getOrderConfirmation(orderNumber) {
    if (!orderNumber || !orderNumber.trim()) {
      throw new Error('Order reference number is required');
    }
    const cleanNum = encodeURIComponent(orderNumber.trim());

    // 1. Try verify.php endpoint
    try {
      const response = await fetch(`${API_BASE_URL}/payments/verify.php?order_number=${cleanNum}&_t=${Date.now()}`);
      if (response.ok) {
        const result = await response.json();
        if (result && result.success && result.data?.order) {
          return result.data;
        }
      }
    } catch (_) {}

    // 2. Fallback to track.php endpoint
    const response2 = await fetch(`${API_BASE_URL}/orders/track.php?order_number=${cleanNum}&_t=${Date.now()}`);
    return handleResponse(response2);
  },

  /**
   * Retry online payment via Razorpay for an existing pending order
   */
  async retryPaymentOrder({ orderNumber, paymentType = 'full_prepaid' }) {
    const response = await fetch(`${API_BASE_URL}/payments/retry.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: orderNumber,
        action: 'pay_online',
        payment_type: paymentType,
      }),
    });
    return handleResponse(response);
  },

  /**
   * Psychological conversion: Switch a pending/failed payment order directly to Cash on Delivery
   */
  async convertOrderToCod({ orderNumber }) {
    const response = await fetch(`${API_BASE_URL}/payments/retry.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: orderNumber,
        action: 'switch_to_cod',
      }),
    });
    return handleResponse(response);
  },

  /**
   * Phase 6: Fetch customer order history
   */
  async getCustomerOrders({ token = null, email = '', phone = '' } = {}) {
    const query = new URLSearchParams();
    if (email) query.append('email', email);
    if (phone) query.append('phone', phone);

    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/orders/list.php?${query.toString()}`, {
      headers,
    });
    return handleResponse(response);
  },

  /**
   * Phase 6: Customer-initiated order cancellation
   */
  async cancelOrder({ orderNumber, reason = '', contact = '', token = null }) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/orders/cancel.php`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        order_number: orderNumber,
        reason,
        contact,
      }),
    });
    return handleResponse(response);
  },

  /**
   * Phase 6 Sandbox: Advance shipment status for testing
   */
  async advanceShipmentStatus({ orderNumber, status, location = '', note = '' }) {
    const response = await fetch(`${API_BASE_URL}/shipping/advance.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: orderNumber,
        status,
        location,
        note,
      }),
    });
    return handleResponse(response);
  },

  /**
   * Fetch legal policies (Shipping, Returns, Privacy, Terms) with fallback
   */
  async getPolicies() {
    try {
      const response = await fetch(`${API_BASE_URL}/policies/get.php`);
      if (response.ok) {
        const result = await response.json();
        if (result.data) return result.data;
      }
    } catch (err) {
      console.warn('API getPolicies error, falling back to default policies:', err);
    }
    return DEFAULT_POLICIES;
  },

  /**
   * Fetch FAQs with fallback
   */
  async getFaqs() {
    try {
      const response = await fetch(`${API_BASE_URL}/faqs/get.php`);
      if (response.ok) {
        const result = await response.json();
        if (result.data) return cleanStorefrontCopy(withJhumkhaFaqs(result.data));
      }
    } catch (err) {
      console.warn('API getFaqs error, falling back to default faqs:', err);
    }
    return DEFAULT_FAQS_DATA;
  },

  /**
   * Phase 5: Fetch active Fastrr & Payment configuration
   */
  async getPaymentSettings({ requireFresh = false } = {}) {
    try {
      const response = await fetch(`${API_BASE_URL}/settings/payments.php?_t=${Date.now()}`);
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          try {
            localStorage.setItem('valerie_payment_settings_cache_v2', JSON.stringify(result.data));
          } catch (_) {}
          return cleanStorefrontCopy(result.data);
        }
      }
    } catch (err) {
      console.warn('API getPaymentSettings fallback to defaults:', err);
    }
    if (requireFresh) throw new Error('Checkout settings are unavailable. Please retry.');
    const cached = localStorage.getItem('valerie_payment_settings_cache_v2');
    if (cached) {
      try { return cleanStorefrontCopy(JSON.parse(cached)); } catch (e) {}
    }
    return {
      gateway_mode: 'sandbox',
      prepaid_discount: 50,
      prepaid_gift_title: 'Assured Gift Worth ₹399',
      prepaid_gift_subtitle: 'Included complimentary with all prepaid orders',
      online_payment_enabled: true,
      partial_cod_enabled: true,
      partial_advance: 49,
      cod_fee: 0,
      cod_available: true,
      checkout_banner_text: ' Prepaid Orders = ₹50 OFF + Free Luxury Gift +  Priority Shipping',
      exit_intent_enabled: true,
      exit_intent_title: 'Wait! Are you sure you want to exit?',
      exit_intent_message: 'High-demand handcrafted pieces in your bag might sell out before your next visit.',
      testimonial_quote: '',
      testimonial_author: 'Ananya Sharma, Verified Buyer • New Delhi',
    };
  },

  /**
   * Request Checkout OTP (Handles Sandbox test code & Live SMS Gateways)
   */
  async sendCheckoutOtp(phone) {
    const response = await fetch(`${API_BASE_URL}/auth/send_checkout_otp.php`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }),
    });
    const result = await response.json();
    if (!response.ok || !result.success || !result.data?.challenge_id) throw new Error(result.message || 'SMS could not be delivered.');
    return result.data;
  },

  /**
   * Verify Checkout OTP
   */
  async verifyCheckoutOtp(phone, otp, challengeId) {
    const response = await fetch(`${API_BASE_URL}/auth/verify_checkout_otp.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, otp, challenge_id: challengeId }),
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Incorrect OTP code. Please enter the 6-digit code received on your phone.');
    }
    if (!data.data?.verified) throw new Error('Phone verification failed.');
    return data.data;
  },

  async getFastrrStatus(sessionId) {
    const response = await fetch(`${API_BASE_URL}/fastrr/status.php?session_id=${encodeURIComponent(sessionId)}`);
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Unable to confirm order status.');
    return result.data;
  },

  /**
   * Official Shiprocket Fastrr: Create Access Token Session
   */
  async createFastrrSession({ items, couponCode = '' }) {
    const response = await fetch(`${API_BASE_URL}/fastrr/create_session.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        coupon_code: couponCode,
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      console.error('[Fastrr] Session creation failed:', result);
      throw new Error(result.message || 'Failed to initiate Fastrr Checkout session');
    }
    return result.data;
  },

  async syncFastrrContact(sessionId, contactToken, contact) {
    const response = await fetch(`${API_BASE_URL}/fastrr/contact.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, contact_token: contactToken, ...contact }),
    });
    if (!response.ok) throw new Error('FasTRR contact sync failed');
  },

  /**
   * Server-side Checkout Calculation
   */
  async calculateCheckout({ items, couponCode }) {
    const response = await fetch(`${API_BASE_URL}/payments/calculate.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, coupon_code: couponCode }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to calculate checkout');
    }
    const result = await response.json();
    return result.data;
  },

  /**
   * Create Fastrr / Store Order
   */
  async createFastrrOrder(orderPayload) {
    const response = await fetch(`${API_BASE_URL}/orders/create.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to place order');
    }
    const result = await response.json();
    return result.data;
  },

  /**
   * Phase 5: Initiate Checkout & Fastrr/Razorpay Payment Session
   */
  async initiateCheckout(payload, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(`${API_BASE_URL}/payments/initiate.php`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Failed to initiate order session');
    }
    return result.data;
  },


  /**
   * Fetch approved customer reviews and customer photo gallery
   */
  async getProductReviews(productId, slug = '') {
    try {
      const qs = productId ? `product_id=${productId}` : `slug=${encodeURIComponent(slug)}`;
      const response = await fetch(`${API_BASE_URL}/reviews/index.php?${qs}&_t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (response.ok) {
        const result = await response.json();
        if (result && result.data) return result.data;
      }
    } catch (e) {
      console.warn('Failed to fetch reviews:', e);
    }
    return {
      reviews: [],
      customer_photos: [],
      average_rating: 4.9,
      reviews_count: 128,
      breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  },

  /**
   * Submit an atelier contact inquiry
   */
  async submitContactInquiry(inquiryData) {
    const response = await fetch(`${API_BASE_URL}/contact.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiryData),
    });
    return handleResponse(response);
  },
};

export default apiService;
