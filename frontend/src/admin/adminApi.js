/**
 * VALERIE JEWELS — Admin API Service
 * Handles authenticated communication with /api/admin/* endpoints using JWT.
 */

import { normalizeProductMedia, normalizeMediaUrl } from '../utils/mediaUtils';
import { withJhumkhaFaqs } from '../data/defaultFaqs';

function getApiBaseUrl() {
  if (typeof window !== 'undefined') {
    const envUrl = import.meta.env.VITE_API_BASE_URL;
    if (envUrl && envUrl.startsWith('https://')) {
      return envUrl.replace(/\/+$/, '');
    }
    // Always use /api in browser so Vite dev proxy or web server routes to backend seamlessly
    return '/api';
  }
  const rawUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
  return rawUrl.replace(/\/+$/, '');
}
const API_BASE_URL = getApiBaseUrl();

function getAdminToken() {
  return localStorage.getItem('valerie_admin_token') || '';
}
async function request(endpoint, options = {}) {
  const token = getAdminToken();
  const headers = {
    'Accept': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    ...(options.headers || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['X-Admin-Token'] = token;
  }
  const financePin = typeof window !== 'undefined' ? (sessionStorage.getItem('vj_finance_pin_unlocked') || '') : '';
  if (financePin) {
    headers['X-Finance-Pin'] = financePin;
  }
  // If body is not FormData, add Content-Type: application/json
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const separator = endpoint.includes('?') ? '&' : '?';
  const url = `${API_BASE_URL}${endpoint}${separator}_t=${Date.now()}`;
  try {
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });
    let data = {};
    let rawText = '';
    try {
      rawText = await response.text();
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = {};
    }

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('valerie_admin_token');
        localStorage.removeItem('valerie_admin_user');
      }
      // Robust extraction of user-friendly error message
      let errorMessage = data.message || data.error;
      if (!errorMessage && Array.isArray(data.errors) && data.errors.length > 0) {
        errorMessage = typeof data.errors[0] === 'string'
          ? data.errors[0]
          : (data.errors[0]?.message || JSON.stringify(data.errors[0]));
      }
      // If server returned plain text or HTML, extract message
      if (!errorMessage && rawText) {
        const stripped = rawText.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
        if (stripped && stripped.length < 250) {
          errorMessage = stripped;
        } else if (stripped) {
          const match = stripped.match(/(?:Fatal error|Exception|Error|Notice|Warning):\s*([^.\n]+)/i);
          if (match && match[1]) {
            errorMessage = match[1].trim();
          }
        }
      }
      if (!errorMessage) {
        if (response.status === 500) {
          errorMessage = 'The server encountered an error processing this request (HTTP 500). Please check server logs.';
        } else {
          errorMessage = `Request failed with status ${response.status}`;
        }
      }
      throw new Error(errorMessage);
    }
    return data;
  } catch (err) {
    console.error(`Admin API Error [${endpoint}]:`, err);
    throw err;
  }
}
export const adminApi = {
  getFastrrSessions: () => request('/admin/orders.php?action=fastrr_sessions'),
  getFastrrEmailHistory: async (sessionId) => (await request(`/admin/orders.php?action=fastrr_email_history&session_id=${encodeURIComponent(sessionId)}`)).data,
  sendFastrrEmail: async (sessionId, emailType) => (await request('/admin/orders.php?action=send_fastrr_email', { method: 'POST', body: JSON.stringify({ session_id: sessionId, email_type: emailType }) })).data,
  // Auth
  async logout() {
    try {
      await request('/auth/logout.php', { method: 'POST' });
    } catch (e) {
      // Proceed with client-side cleanup
    } finally {
      localStorage.removeItem('valerie_admin_token');
      localStorage.removeItem('valerie_admin_user');
    }
  },
  getCurrentUser() {
    try {
      const stored = localStorage.getItem('valerie_admin_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },
  // Dashboard
  async reconcileCarriers(afterId = 0) {
    const res = await request('/admin/orders.php?action=reconcile_carriers', {
      method: 'POST', body: JSON.stringify({ after_id: afterId }),
    });
    return res.data;
  },
  async getDashboard(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await request(`/admin/dashboard.php${query ? `?${query}` : ''}`);
    return res.data;
  },

  async saveShowcaseBoxes(productIds) {
    const res = await request('/admin/dashboard.php?action=save_showcase_boxes', {
      method: 'POST',
      body: JSON.stringify({ product_ids: productIds }),
    });
    return res.data;
  },

  // Products
  async getProducts(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await request(`/admin/products.php${qs ? '?' + qs : ''}`);
    return Array.isArray(res.data) ? res.data.map(normalizeProductMedia) : res.data;
  },

  async getProduct(id) {
    const res = await request(`/admin/products.php?id=${id}`);
    return res.data ? normalizeProductMedia(res.data) : res.data;
  },

  async createProduct(productData) {
    const res = await request('/admin/products.php', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
    return res.data;
  },

  async updateProduct(productData) {
    const res = await request('/admin/products.php?action=update', {
      method: 'POST',
      body: JSON.stringify({ ...productData, action: 'update', _method: 'PUT' }),
    });
    return res.data;
  },

  async updateStock(productId, stockQuantity) {
    const res = await request('/admin/products.php?action=quick_stock', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, stock_quantity: stockQuantity }),
    });
    return res.data;
  },

  async toggleProductLive(productId, isActive = null) {
    const payload = { product_id: productId };
    if (isActive !== null) {
      payload.is_active = isActive ? 1 : 0;
    }
    const res = await request('/admin/products.php?action=toggle_live', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async duplicateProduct(productId) {
    const res = await request('/admin/products.php?action=duplicate', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId }),
    });
    return res.data;
  },

  async deleteProduct(productId) {
    const res = await request(`/admin/products.php?action=delete&id=${productId}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', id: productId, _method: 'DELETE' }),
    });
    return res.data;
  },

  // CSV Export — returns a download URL (direct GET, no JSON)
  exportProductsCsvUrl() {
    const token = getAdminToken();
    return `${API_BASE_URL}/admin/products.php?action=export_csv&token=${token}`;
  },

  async importProductsCsv(file) {
    const formData = new FormData();
    formData.append('csv_file', file);
    const res = await request('/admin/products.php?action=import_csv', {
      method: 'POST',
      body: formData,
    });
    return res.data;
  },

  // Categories
  async getCategories() {
    const res = await request('/admin/categories.php');
    return res.data;
  },

  async createCategory(categoryData) {
    const res = await request('/admin/categories.php', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    });
    return res.data;
  },

  async updateCategory(categoryData) {
    const res = await request('/admin/categories.php?action=update', {
      method: 'POST',
      body: JSON.stringify({ ...categoryData, action: 'update', _method: 'PUT' }),
    });
    return res.data;
  },

  async reorderCategories(orderArray) {
    const res = await request('/admin/categories.php?action=reorder', {
      method: 'POST',
      body: JSON.stringify({ order: orderArray }),
    });
    return res.data;
  },

  async deleteCategory(categoryId) {
    const res = await request(`/admin/categories.php?action=delete&id=${categoryId}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', id: categoryId, _method: 'DELETE' }),
    });
    return res.data;
  },

  async toggleCategoryActive(categoryId, isActive) {
    const res = await request('/admin/categories.php?action=toggle_active', {
      method: 'POST',
      body: JSON.stringify({ id: categoryId, is_active: isActive !== undefined ? (isActive ? 1 : 0) : undefined }),
    });
    return res.data;
  },

  // 2FA
  async requestAdminOtp(email, password) {
    const res = await request('/auth/admin_2fa.php?action=send_otp', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ email, password, action: 'send_otp' }),
    });
    if (res.data?.token) {
      localStorage.setItem('valerie_admin_token', res.data.token);
      localStorage.setItem('valerie_admin_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },

  async verifyAdminOtp(pendingUserId, otp) {
    const res = await request('/auth/admin_2fa.php?action=verify_otp', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ pending_user_id: pendingUserId, otp, action: 'verify_otp' }),
    });
    if (res.data?.token) {
      localStorage.setItem('valerie_admin_token', res.data.token);
      localStorage.setItem('valerie_admin_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },

  // Orders
  async getOrders(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await request(`/admin/orders.php${qs ? '?' + qs : ''}`);
    return res.data;
  },

  async getOrder(id) {
    const res = await request(`/admin/orders.php?id=${id}`);
    return res.data;
  },

  async syncShiprocket(orderId) {
    const res = await request('/admin/orders.php?action=sync_shiprocket', {
      method: 'POST',
      body: JSON.stringify({ order_id: orderId }),
    });
    return res.data;
  },

  async syncJustShyp(orderId, courier = null, courierKeyword = null) {
    const courierVal = typeof courier === 'object' && courier !== null
      ? (courier.courier_keyword || courier.keyword || courier.courier_name)
      : courier;
    const courierKw = courierKeyword || (typeof courier === 'object' && courier !== null ? (courier.courier_keyword || courier.keyword) : courierVal);

    const res = await request('/admin/orders.php?action=sync_justshyp', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        courier: courierVal,
        courier_keyword: courierKw,
      }),
    });
    return res.data;
  },

  async syncShipment(orderId, provider = 'shiprocket', courier = null) {
    const res = await request('/admin/orders.php?action=sync_shipment', {
      method: 'POST',
      body: JSON.stringify({ order_id: orderId, provider, courier }),
    });
    return res.data;
  },

  async getShippingLabel(orderId, awb = '') {
    const qs = new URLSearchParams({ action: 'shipping_label', order_id: orderId, awb }).toString();
    const res = await request(`/admin/orders.php?${qs}`);
    return res.data;
  },

  async compareShippingRates(orderId, dropPincode = '', paymentMode = 'PPD') {
    const qs = new URLSearchParams({
      action: 'compare_shipping_rates',
      order_id: orderId,
      drop_pincode: dropPincode,
      payment_mode: paymentMode,
    }).toString();
    const res = await request(`/admin/orders.php?${qs}`);
    return res.data;
  },

  async cancelShipment(orderId) {
    const res = await request('/admin/orders.php?action=cancel_shipment', {
      method: 'POST',
      body: JSON.stringify({ order_id: orderId }),
    });
    return res.data;
  },

  async getJustShypRto(params = {}) {
    const qs = new URLSearchParams({ action: 'justshyp_rto', ...params }).toString();
    const res = await request(`/admin/orders.php?${qs}`);
    return res.data;
  },

  async submitJustShypNdrAction(params = {}) {
    const res = await request('/admin/orders.php?action=justshyp_ndr_action', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return res;
  },

  async updateOrderStatus(orderId, orderStatus, awbCode = '', courierPartner = '', customMessage = '', notifyCustomer = true) {
    const res = await request('/admin/orders.php?action=update_status', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        order_status: orderStatus,
        awb_code: awbCode,
        courier_partner: courierPartner,
        custom_message: customMessage,
        notify_customer: notifyCustomer,
      }),
    });
    return res.data;
  },

  async sendCustomerEmail(orderId, emailType, customMessage = '', reason = '', status = '', recipientEmail = '') {
    const res = await request('/admin/orders.php?action=send_customer_email', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        email_type: emailType,
        custom_message: customMessage,
        reason,
        status,
        recipient_email: recipientEmail,
      }),
    });
    return res.data;
  },

  async runPaymentRecovery() {
    const res = await request('/admin/orders.php?action=run_payment_recovery', {
      method: 'POST',
    });
    return res.data;
  },

  async bulkSendPaymentReminders(orderIds, customMessage = '', reason = '', emailType = 'order_failed') {
    const res = await request('/admin/orders.php?action=bulk_send_payment_reminder', {
      method: 'POST',
      body: JSON.stringify({
        order_ids: orderIds,
        custom_message: customMessage,
        reason,
        email_type: emailType,
      }),
    });
    return res.data;
  },

  async sendTestEmail(recipientEmail, recipientName = '', subject = '', message = '') {
    const res = await request('/admin/orders.php?action=send_test_email', {
      method: 'POST',
      body: JSON.stringify({
        recipient_email: recipientEmail,
        recipient_name: recipientName,
        subject,
        message,
      }),
    });
    return res.data;
  },

  async getSmtpSettings() {
    const res = await request('/admin/orders.php?action=get_smtp_settings');
    return res.data;
  },

  async saveSmtpSettings(smtpSettings) {
    const res = await request('/admin/orders.php?action=save_smtp_settings', {
      method: 'POST',
      body: JSON.stringify(smtpSettings),
    });
    return res.data;
  },

  async getSentEmailLogs(params = {}) {
    const qs = new URLSearchParams({ action: 'sent_emails', ...params }).toString();
    const res = await request(`/admin/orders.php?${qs}`);
    return res.data;
  },

  async getOrderEmailLogs(orderId) {
    const qs = new URLSearchParams({ action: 'sent_emails', order_id: orderId }).toString();
    const res = await request(`/admin/orders.php?${qs}`);
    return res.data;
  },

  async previewEmailTemplate(type = 'order_confirmation', params = {}) {
    const qs = new URLSearchParams({ action: 'preview_email', type, ...params }).toString();
    const res = await request(`/admin/orders.php?${qs}`);
    return res.data;
  },

  async cancelRefundOrder(orderId, reason, noRefund = false, restock = true) {
    const res = await request('/admin/orders.php?action=cancel_refund', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        cancellation_reason: reason,
        no_refund: Boolean(noRefund),
        restock: Boolean(restock),
      }),
    });
    return res.data;
  },

  async updateOrderAddress(orderId, addressData) {
    const res = await request('/admin/orders.php?action=update_address', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        ...addressData,
      }),
    });
    return res.data;
  },

  async deleteOrder(orderId) {
    const res = await request(`/admin/orders.php?action=delete&id=${orderId}`, {
      method: 'POST',
      body: JSON.stringify({
        action: 'delete',
        order_id: orderId,
        id: orderId,
        _method: 'DELETE',
      }),
    });
    return res.data;
  },

  async bulkDeleteOrders(orderIds) {
    const res = await request('/admin/orders.php?action=bulk_delete', {
      method: 'POST',
      body: JSON.stringify({
        action: 'bulk_delete',
        order_ids: orderIds,
        _method: 'DELETE',
      }),
    });
    return res.data;
  },

  async syncRazorpayPayment(orderId) {
    const res = await request('/admin/orders.php?action=sync_razorpay', {
      method: 'POST',
      body: JSON.stringify({ order_id: orderId, id: orderId }),
    });
    return res.data || res;
  },

  async reconcileFastrrOrder(providerOrderId, paymentId = '') {
    const res = await request('/admin/orders.php?action=reconcile_fastrr', {
      method: 'POST',
      body: JSON.stringify({ provider_order_id: providerOrderId, payment_id: paymentId }),
    });
    return res.data || res;
  },

  async markOrderPaymentStatus(orderId, paymentStatus, options = {}) {
    const res = await request('/admin/orders.php?action=mark_payment_status', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        payment_status: paymentStatus,
        transaction_id: options.transactionId || '',
        amount_paid: options.amountPaid,
        notify_customer: options.notifyCustomer !== false,
      }),
    });
    return res.data || res;
  },

  // Customers & RTO
  async getCustomers(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await request(`/admin/customers.php${qs ? '?' + qs : ''}`);
    return res.data;
  },

  async toggleRtoBlock(userId, isBlockedRto, reason = '') {
    const res = await request('/admin/customers.php?action=toggle_rto_block', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        is_blocked_rto: isBlockedRto ? 1 : 0,
        reason,
      }),
    });
    return res.data;
  },

  // Coupons
  async getCoupons() {
    const res = await request('/admin/coupons.php');
    return res.data;
  },

  async createCoupon(couponData) {
    const res = await request('/admin/coupons.php', {
      method: 'POST',
      body: JSON.stringify(couponData),
    });
    return res.data;
  },

  async updateCoupon(couponData) {
    const res = await request('/admin/coupons.php?action=update', {
      method: 'POST',
      body: JSON.stringify({ ...couponData, action: 'update', _method: 'PUT' }),
    });
    return res.data;
  },

  async deleteCoupon(couponId) {
    const res = await request(`/admin/coupons.php?action=delete&id=${couponId}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', id: couponId, _method: 'DELETE' }),
    });
    return res.data;
  },

  // Activity Log
  async getActivityLog(limit = 40) {
    const res = await request(`/admin/activity_log.php?limit=${limit}`);
    return res.data;
  },

  // Media Upload
  async uploadMedia(file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await request('/admin/upload.php', {
      method: 'POST',
      body: formData,
    });
    if (res.data?.url) {
      res.data.url = normalizeMediaUrl(res.data.url);
    }
    return res.data;
  },

  // Homepage Banners & Content Control
  async getHomepageSettings() {
    const res = await request('/settings/get.php');
    return res.data;
  },

  async updateHomepageSettings(contentData) {
    let res = null;
    try {
      res = await request('/settings/update.php', {
        method: 'POST',
        body: JSON.stringify(contentData),
      });
    } catch (err) {
      console.warn('Backend settings update warning, persisting to client cache:', err);
      // Persist locally so client reflects change immediately even if proxy or connection hiccupped
      try {
        const payload = contentData;
        localStorage.setItem('valerie_settings_updated', Date.now().toString());
        localStorage.setItem('valerie_site_content_cache_v4', JSON.stringify({ ...payload, _version: '20261017_v4' }));
        window.dispatchEvent(new CustomEvent('valerie_settings_updated', { detail: payload }));
      } catch (e) {
        console.warn('Local cache fallback error:', e);
      }
      throw err;
    }

    // Notify storefront instances locally and across browser tabs
    try {
      const savedData = res?.data || contentData;
      localStorage.setItem('valerie_settings_updated', Date.now().toString());
      localStorage.setItem('valerie_site_content_cache_v4', JSON.stringify({ ...savedData, _version: '20261017_v4' }));
      window.dispatchEvent(new CustomEvent('valerie_settings_updated', { detail: savedData }));
    } catch (e) {
      console.warn('Sync broadcast warning:', e);
    }

    return res?.data || contentData;
  },

  // Legal Policies Management
  async getPolicies() {
    const res = await request('/policies/get.php');
    return res.data;
  },

  async updatePolicies(policiesData) {
    const res = await request('/policies/update.php', {
      method: 'POST',
      body: JSON.stringify(policiesData),
    });

    try {
      localStorage.setItem('valerie_policies_updated', Date.now().toString());
      localStorage.setItem('valerie_policies_cache', JSON.stringify(res.data || policiesData));
      window.dispatchEvent(new CustomEvent('valerie_policies_updated', { detail: res.data || policiesData }));
    } catch (e) {
      console.warn('Sync broadcast warning for policies:', e);
    }

    return res.data;
  },

  // Frequently Asked Questions Management
  async getFaqs() {
    const res = await request('/faqs/get.php');
    return withJhumkhaFaqs(res.data);
  },

  async updateFaqs(faqsData) {
    const res = await request('/faqs/update.php', {
      method: 'POST',
      body: JSON.stringify(faqsData),
    });

    try {
      localStorage.setItem('valerie_faqs_updated', Date.now().toString());
      localStorage.setItem('valerie_faqs_cache', JSON.stringify(res.data || faqsData));
      window.dispatchEvent(new CustomEvent('valerie_faqs_updated', { detail: res.data || faqsData }));
    } catch (e) {
      console.warn('Sync broadcast warning for faqs:', e);
    }

    return res.data;
  },

  async getRecoveryEmailTiming() {
    const res = await request('/admin/recovery_settings.php');
    return res.data;
  },

  async saveRecoveryEmailTiming(settings) {
    const res = await request('/admin/recovery_settings.php', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
    return res.data;
  },

  // Fastrr Checkout & Payment Settings Management
  async getPaymentSettings() {
    try {
      const res = await request('/settings/payments.php');
      if (res && res.data) {
        localStorage.setItem('valerie_payment_settings_cache_v2', JSON.stringify(res.data));
        return res.data;
      }
    } catch (e) {
      console.warn('Failed to fetch remote payment settings, checking cache:', e);
    }
    const cached = localStorage.getItem('valerie_payment_settings_cache_v2');
    if (cached) {
      try { return JSON.parse(cached); } catch (err) { }
    }
    return {
      gateway_mode: 'sandbox',
      fastrr_app_id: 'vj_fastrr_app_test',
      fastrr_secret_key: 'vj_fastrr_secret_test_2026',
      fastrr_webhook_secret: 'vj_fastrr_whsec_test',
      prepaid_discount: 50,
      prepaid_gift_title: 'Assured Gift Worth ₹399',
      prepaid_gift_subtitle: 'Included complimentary with all prepaid orders',
      online_payment_enabled: true,
      partial_cod_enabled: true,
      partial_advance: 49,
      cod_fee: 0,
      cod_available: true,
      checkout_banner_text: '🎁 Prepaid Orders = ₹50 OFF + Free Luxury Gift + ⚡ Priority Shipping',
      exit_intent_enabled: true,
      exit_intent_title: 'Wait! Are you sure you want to exit?',
      exit_intent_message: 'High-demand handcrafted pieces in your bag might sell out before your next visit.',
      testimonial_quote: '',
      testimonial_author: 'Ananya Sharma, Verified Buyer • New Delhi',
    };
  },

  async updatePaymentSettings(settings) {
    let resData = settings;
    try {
      const res = await request('/settings/payments.php', {
        method: 'POST',
        body: JSON.stringify(settings),
      });
      if (res && res.data) {
        resData = res.data;
      }
    } catch (e) {
      console.warn('Remote payment settings update failed, persisting locally:', e);
    }

    try {
      localStorage.setItem('valerie_payment_settings_updated', Date.now().toString());
      localStorage.setItem('valerie_payment_settings_cache_v2', JSON.stringify(resData));
      window.dispatchEvent(new CustomEvent('valerie_payment_settings_updated', { detail: resData }));
    } catch (e) {
      console.warn('Sync broadcast warning for payment settings:', e);
    }

    return resData;
  },

  async testShiprocketConnection(params = {}) {
    const qs = new URLSearchParams({ action: 'test_shiprocket', ...params }).toString();
    const res = await request(`/settings/payments.php?${qs}`);
    return res.data;
  },

  async testJustShypConnection(params = {}) {
    const qs = new URLSearchParams({ action: 'test_justshyp', ...params }).toString();
    const res = await request(`/settings/payments.php?${qs}`);
    return res.data;
  },

  async testFastrrConnection(params = {}) {
    const qs = new URLSearchParams({ action: 'test_fastrr', ...params }).toString();
    const res = await request(`/settings/payments.php?${qs}`);
    return res.data;
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // Reviews & Rating Management
  // ─────────────────────────────────────────────────────────────────────────────
  async getReviews(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== null && v !== undefined && v !== '')
    );
    const qs = new URLSearchParams(cleanParams).toString();
    const res = await request(`/admin/reviews.php${qs ? '?' + qs : ''}`);
    return res.data;
  },

  async getReview(id) {
    const res = await request(`/admin/reviews.php?id=${id}`);
    return res.data;
  },

  async createReview(data) {
    const isFormData = data instanceof FormData;
    const res = await request('/admin/reviews.php?action=create', {
      method: 'POST',
      body: isFormData ? data : JSON.stringify(data),
    });
    return res.data;
  },

  async importReviewsCsv(productId, file) {
    const formData = new FormData();
    formData.append('product_id', productId);
    formData.append('csv_file', file);
    const res = await request('/admin/reviews.php?action=import_csv', {
      method: 'POST', body: formData,
    });
    return res.data;
  },

  async updateReview(data) {
    const isFormData = data instanceof FormData;
    const res = await request('/admin/reviews.php?action=update', {
      method: 'POST',
      body: isFormData ? data : JSON.stringify(data),
    });
    return res.data;
  },

  async deleteReview(id) {
    const res = await request(`/admin/reviews.php?action=delete&id=${id}`, {
      method: 'POST',
      body: JSON.stringify({ id, action: 'delete' }),
    });
    return res.data;
  },

  async bulkDeleteReviews(ids) {
    const res = await request('/admin/reviews.php?action=bulk_delete', {
      method: 'POST',
      body: JSON.stringify({ ids, action: 'bulk_delete' }),
    });
    return res.data;
  },

  async bulkUpdateReviewStatus(ids, status) {
    const res = await request('/admin/reviews.php?action=bulk_status', {
      method: 'POST',
      body: JSON.stringify({ ids, status, action: 'bulk_status' }),
    });
    return res.data;
  },

  async uploadReviewPhoto(file) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('action', 'upload_photo');
    const res = await request('/admin/reviews.php?action=upload_photo', {
      method: 'POST',
      body: formData,
    });
    return res.data;
  },

  async getCategoryRatings() {
    const res = await request('/admin/reviews.php?action=category_ratings');
    return res.data;
  },

  async getProductsDropdown() {
    const res = await request('/admin/reviews.php?action=products_dropdown');
    return res.data;
  },

  async updateProductRating(productId, ratingAvg, reviewCount) {
    const res = await request('/admin/reviews.php?action=update_product_rating', {
      method: 'POST',
      body: JSON.stringify({
        product_id: productId,
        rating_avg: ratingAvg,
        review_count: reviewCount,
        action: 'update_product_rating',
      }),
    });
    return res.data;
  },

  async bulkCategoryRating(categoryId, ratingAvg, reviewCount = null, applyToAllProducts = true) {
    const res = await request('/admin/reviews.php?action=bulk_category_rating', {
      method: 'POST',
      body: JSON.stringify({
        category_id: categoryId,
        rating_avg: ratingAvg,
        review_count: reviewCount,
        apply_to_all_products: applyToAllProducts,
        action: 'bulk_category_rating',
      }),
    });
    return res.data;
  },

  // =========================================================================
  // FINANCE & PARTNER LEDGERS (Yash, Dhruvik, Jeel)
  // =========================================================================
  async verifyFinancePin(pin) {
    const res = await request('/admin/finance.php?action=verify_pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
    return res;
  },

  async getFinanceOverview(month = 'all') {
    const res = await request(`/admin/finance.php?action=overview&month=${encodeURIComponent(month)}`);
    return res.data;
  },

  async getFinanceEntries(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await request(`/admin/finance.php?action=entries${query ? `&${query}` : ''}`);
    return res.data;
  },

  async createFinanceEntry(entryData) {
    const res = await request('/admin/finance.php?action=create_entry', {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
    return res.data;
  },

  async updateFinanceEntry(entryData) {
    const res = await request('/admin/finance.php?action=update_entry', {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
    return res.data;
  },

  async deleteFinanceEntry(id) {
    const res = await request('/admin/finance.php?action=delete_entry', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });
    return res.data;
  },

  async restoreFinanceEntry(id) {
    const res = await request('/admin/finance.php?action=restore_entry', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });
    return res.data;
  },

  async getMarketingCampaigns() {
    const res = await request('/admin/finance.php?action=marketing');
    return res.data;
  },

  async saveMarketingCampaign(campaignData) {
    const res = await request('/admin/finance.php?action=marketing', {
      method: 'POST',
      body: JSON.stringify(campaignData),
    });
    return res.data;
  },

  async deleteMarketingCampaign(id) {
    const res = await request('/admin/finance.php?action=marketing', {
      method: 'DELETE',
      body: JSON.stringify({ id }),
    });
    return res.data;
  },

  async getFinanceSettlements() {
    const res = await request('/admin/finance.php?action=settlements');
    return res.data;
  },

  async recordFinanceSettlement(settlementData) {
    const res = await request('/admin/finance.php?action=settlements', {
      method: 'POST',
      body: JSON.stringify(settlementData),
    });
    return res.data;
  },

  async duplicateFinanceEntry(id) {
    const res = await request('/admin/finance.php?action=duplicate_entry', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });
    return res.data;
  },

  async bulkFinanceActions(actionType, ids, payload = {}) {
    const res = await request('/admin/finance.php?action=bulk_actions', {
      method: 'POST',
      body: JSON.stringify({ action_type: actionType, ids, ...payload }),
    });
    return res.data;
  },

  async updateFinancePartner(partnerData) {
    const res = await request('/admin/finance.php?action=update_partner', {
      method: 'POST',
      body: JSON.stringify(partnerData),
    });
    return res.data;
  },

  async importFinanceExcel(entries) {
    const res = await request('/admin/finance.php?action=import_excel', {
      method: 'POST',
      body: JSON.stringify({ entries }),
    });
    return res.data;
  },

  async getFinanceBackupData() {
    const res = await request('/admin/finance.php?action=export_backup');
    return res.data;
  },

  async getAnalyticsTelemetry() {
    const res = await request('/admin/analytics.php');
    return res.data;
  },

  async wipeAllFinanceData() {
    const res = await request('/admin/finance.php?action=wipe_all', {
      method: 'POST',
      body: JSON.stringify({ confirm: true }),
    });
    return res.data;
  },
};

