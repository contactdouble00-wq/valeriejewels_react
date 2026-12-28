import React, { useState, useEffect } from 'react';
import {
  Zap,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Save,
  Check,
  AlertCircle,
  RefreshCw,
  Gift,
  Truck,
  CreditCard,
  MessageSquare,
  HelpCircle,
  Copy,
  ExternalLink,
  Smartphone,
  CheckCircle2,
  XCircle,
  ArrowRight,
  PackageCheck,
  MapPin
} from 'lucide-react';
import { adminApi } from './adminApi';

export default function AdminPaymentSettingsView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [showSecret, setShowSecret] = useState(false);
  const [testingFastrr, setTestingFastrr] = useState(false);
  const [fastrrTestResult, setFastrrTestResult] = useState(null);
  const [showRazorpaySecret, setShowRazorpaySecret] = useState(false);
  const [showShiprocketPass, setShowShiprocketPass] = useState(false);
  const [testingShiprocket, setTestingShiprocket] = useState(false);
  const [shiprocketTestResult, setShiprocketTestResult] = useState(null);
  const [showJustShypToken, setShowJustShypToken] = useState(false);
  const [testingJustShyp, setTestingJustShyp] = useState(false);
  const [justshypTestResult, setJustShypTestResult] = useState(null);
  const [webhookCopied, setWebhookCopied] = useState(false);

  // 1-Click Operations state
  const [togglingMethod, setTogglingMethod] = useState(null);
  const [instantSuccessMsg, setInstantSuccessMsg] = useState(null);
  const [partialAdvanceInput, setPartialAdvanceInput] = useState('49');
  const [updatingPartialAmount, setUpdatingPartialAmount] = useState(false);
  const [recoveryTiming, setRecoveryTiming] = useState({ razorpay_delay_minutes: 360, fastrr_delay_minutes: 360 });
  const [recoveryLoading, setRecoveryLoading] = useState(true);
  const [recoverySaving, setRecoverySaving] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySaved, setRecoverySaved] = useState(false);

  // Configuration state
  const [settings, setSettings] = useState({
    gateway_mode: 'live',
    checkout_engine: 'razorpay_direct',
    fastrr_app_id: '',
    fastrr_secret_key: '',
    fastrr_webhook_secret: '',
    razorpay_key_id: '',
    razorpay_key_secret: '',
    sms_provider: 'fast2sms',
    fast2sms_otp_id: '',
    prepaid_discount: 50,
    prepaid_gift_title: 'Assured Gift Worth ₹399',
    prepaid_gift_subtitle: 'Included complimentary with all prepaid orders',
    online_payment_enabled: true,
    partial_cod_enabled: true,
    partial_advance: 49,
    cod_fee: 0,
    cod_available: true,
    shiprocket_email: '',
    shiprocket_password: '',
    shiprocket_pickup_location: 'Primary',
    shiprocket_auto_sync: true,
    default_delivery_provider: 'shiprocket',
    justshyp_base_url: 'https://backend.justshyp.com',
    justshyp_access_token: '8cf39dd6a9d4df7548fc86764cb4bd82cb4240f489215521af3540bd9a606426',
    justshyp_warehouse_id: '166',
    justshyp_auto_sync: true,
    checkout_banner_text: '🎁 Prepaid Orders = ₹50 OFF + Free Luxury Gift + ⚡ Priority Shipping',
    exit_intent_enabled: true,
    exit_intent_title: 'Wait! Are you sure you want to exit?',
    exit_intent_message: 'High-demand handcrafted pieces in your bag might sell out before your next visit.',
    testimonial_quote: '',
    testimonial_author: 'Ananya Sharma, Verified Buyer • New Delhi',
  });

  const handleTestFastrr = async () => {
    setTestingFastrr(true);
    setFastrrTestResult(null);
    try {
      const res = await adminApi.testFastrrConnection({
        app_id: settings.fastrr_app_id || '',
        secret_key: settings.fastrr_secret_key || '',
        webhook_secret: settings.fastrr_webhook_secret || '',
      });
      setFastrrTestResult(res);
      if (res?.success) {
        setInstantSuccessMsg('Fastrr API credentials verified successfully!');
        setTimeout(() => setInstantSuccessMsg(null), 4000);
      }
    } catch (err) {
      setFastrrTestResult({
        success: false,
        message: err.message || 'Fastrr connection test failed',
      });
    } finally {
      setTestingFastrr(false);
    }
  };

  const handleTestShiprocket = async () => {
    setTestingShiprocket(true);
    setShiprocketTestResult(null);
    try {
      const res = await adminApi.testShiprocketConnection({
        email: settings.shiprocket_email || '',
        password: settings.shiprocket_password || '',
      });
      setShiprocketTestResult(res);
      if (res?.success) {
        setInstantSuccessMsg('Shiprocket connection verified successfully!');
        setTimeout(() => setInstantSuccessMsg(null), 4000);
      }
    } catch (err) {
      setShiprocketTestResult({
        success: false,
        message: err.message || 'Connection test failed',
      });
    } finally {
      setTestingShiprocket(false);
    }
  };

  const handleTestJustShyp = async () => {
    setTestingJustShyp(true);
    setJustShypTestResult(null);
    try {
      const res = await adminApi.testJustShypConnection({
        access_token: settings.justshyp_access_token || '',
        base_url: settings.justshyp_base_url || '',
      });
      setJustShypTestResult(res);
      if (res?.success) {
        setInstantSuccessMsg('JustShyp connection verified successfully!');
        setTimeout(() => setInstantSuccessMsg(null), 4000);
      }
    } catch (err) {
      setJustShypTestResult({
        success: false,
        message: err.message || 'JustShyp connection test failed',
      });
    } finally {
      setTestingJustShyp(false);
    }
  };

  useEffect(() => {
    loadSettings();
    loadRecoveryTiming();
  }, []);

  const loadRecoveryTiming = async () => {
    setRecoveryLoading(true);
    setRecoveryError('');
    try {
      setRecoveryTiming(await adminApi.getRecoveryEmailTiming());
    } catch (err) {
      setRecoveryError(err.message || 'Could not load recovery timing.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const saveRecoveryTiming = async () => {
    setRecoveryError('');
    setRecoverySaved(false);
    setRecoverySaving(true);
    try {
      const saved = await adminApi.saveRecoveryEmailTiming(recoveryTiming);
      setRecoveryTiming(saved);
      setRecoverySaved(true);
    } catch (err) {
      setRecoveryError(err.message || 'Could not save recovery timing.');
    } finally {
      setRecoverySaving(false);
    }
  };

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.getPaymentSettings();
      if (data) {
        setSettings((prev) => ({ ...prev, ...data }));
        if (data.partial_advance !== undefined && data.partial_advance !== null) {
          setPartialAdvanceInput(String(data.partial_advance));
        }
      }
    } catch (err) {
      setError('Failed to load payment settings. Using local fallback.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePartialAdvance = async (newAmount) => {
    const numeric = Math.round(Number(newAmount));
    if (isNaN(numeric) || numeric < 1) {
      setError('Please enter a valid partial advance token deposit (minimum ₹1).');
      return;
    }

    setUpdatingPartialAmount(true);
    setError(null);

    const updatedSettings = {
      ...settings,
      partial_advance: numeric,
    };

    setSettings(updatedSettings);
    setPartialAdvanceInput(String(numeric));

    try {
      const updated = await adminApi.updatePaymentSettings(updatedSettings);
      if (updated) {
        setSettings((prev) => ({ ...prev, ...updated }));
        setPartialAdvanceInput(String(updated.partial_advance ?? numeric));
      }
      setInstantSuccessMsg(`Partial COD advance deposit set to ₹${numeric} (Live updated on checkout & product pages)!`);
      setTimeout(() => setInstantSuccessMsg(null), 4000);
    } catch (err) {
      setError(err.message || 'Failed to update partial payment amount');
    } finally {
      setUpdatingPartialAmount(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await adminApi.updatePaymentSettings(settings);
      if (updated) {
        setSettings((prev) => ({ ...prev, ...updated }));
        setPartialAdvanceInput(String(updated.partial_advance ?? settings.partial_advance));
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update payment settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSingleClickToggle = async (key) => {
    const currentVal = key === 'online_payment_enabled'
      ? settings.online_payment_enabled !== false
      : !!settings[key];
    const nextVal = !currentVal;

    // Safety validation: Ensure at least one payment method stays enabled
    const onlineActive = key === 'online_payment_enabled' ? nextVal : (settings.online_payment_enabled !== false);
    const partialActive = key === 'partial_cod_enabled' ? nextVal : !!settings.partial_cod_enabled;
    const codActive = key === 'cod_available' ? nextVal : !!settings.cod_available;

    if (!onlineActive && !partialActive && !codActive) {
      setError('Cannot disable all payment options. At least one payment method (Full COD, Partial COD, or Online Payment) must remain active for checkout.');
      return;
    }

    setTogglingMethod(key);
    setError(null);

    const updatedSettings = {
      ...settings,
      [key]: nextVal,
    };

    // Optimistically update local UI state immediately
    setSettings(updatedSettings);

    try {
      const updated = await adminApi.updatePaymentSettings(updatedSettings);
      if (updated) {
        setSettings((prev) => ({ ...prev, ...updated }));
      }
      const labels = {
        cod_available: 'Full Cash on Delivery (COD)',
        partial_cod_enabled: 'Partial COD (Smart Split Advance)',
        online_payment_enabled: '100% Online Payment (Prepaid UPI/Cards)',
      };
      setInstantSuccessMsg(`${labels[key] || key} turned ${nextVal ? 'ON (Active on Storefront)' : 'OFF (Hidden from Storefront)'}!`);
      setTimeout(() => setInstantSuccessMsg(null), 3500);
    } catch (err) {
      // Rollback to previous state on error
      setSettings(settings);
      setError(err.message || 'Failed to toggle payment method. Please try again.');
    } finally {
      setTogglingMethod(null);
    }
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://valeriejewels.in';
  const webhookUrl = `${originUrl}/api/payments/webhook.php`;
  const fastrrWebhookUrl = `${originUrl}/api/fastrr/webhook.php`;
  const fastrrAbandonWebhookUrl = `${originUrl}/api/fastrr/abandon_webhook.php`;

  const copyWebhookUrl = (url = webhookUrl, key = 'razorpay') => {
    navigator.clipboard.writeText(url);
    setWebhookCopied(key);
    setTimeout(() => setWebhookCopied(false), 2000);
  };


  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center space-x-3 text-brand-muted">
        <RefreshCw className="w-5 h-5 animate-spin text-brand-primary" />
        <span className="text-sm font-medium">Loading Fastrr & Payment Engine Configuration...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border/60 pb-5">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-editorial font-bold text-brand-tertiary">
              Fastrr 1-Click Checkout & Payment Rules
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-caps tracking-wider uppercase font-bold bg-purple-100 text-brand-primary border border-purple-200">
              {settings.gateway_mode === 'live' ? '🟢 Live Production' : '🧪 Sandbox Mode'}
            </span>
          </div>
          <p className="text-xs text-brand-muted mt-1 font-light">
            Configure Fastrr 1-Click payment routing, instant prepaid discounts, partial COD risk protection, and exit-intent recovery.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={loadSettings}
            className="p-2.5 rounded-xl border border-brand-border bg-white text-brand-tertiary hover:bg-brand-surface transition-all"
            title="Reload settings"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-caps tracking-wider uppercase font-bold shadow-md hover:shadow-luxury-hover transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Saved & Live!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success Alert */}
      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2 animate-fade-in shadow-xs">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">Payment rules updated successfully! The storefront checkout has been refreshed.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2 shadow-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-2xl border border-brand-border bg-white p-5 sm:p-6 shadow-sm" aria-labelledby="recovery-email-title">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h2 id="recovery-email-title" className="text-base font-bold text-brand-tertiary">Automatic recovery emails</h2>
            <p className="mt-1 text-sm text-brand-muted">Set how long to wait after an incomplete checkout before emailing the customer.</p>
          </div>
          <button type="button" onClick={saveRecoveryTiming} disabled={recoveryLoading || recoverySaving} className="rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {recoverySaving ? 'Saving…' : 'Save email timing'}
          </button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            ['razorpay_delay_minutes', 'Razorpay abandoned checkout'],
            ['fastrr_delay_minutes', 'FasTRR incomplete checkout'],
          ].map(([key, label]) => (
            <label key={key} className="block text-sm font-semibold text-brand-tertiary">
              {label}
              <div className="mt-2 flex items-center rounded-xl border border-brand-border bg-white focus-within:border-brand-primary">
                <input type="number" inputMode="numeric" min="15" max="10080" step="1" value={recoveryTiming[key]} disabled={recoveryLoading || recoverySaving} onChange={(event) => { setRecoverySaved(false); setRecoveryTiming((prev) => ({ ...prev, [key]: event.target.value })); }} className="w-full min-w-0 rounded-xl bg-transparent px-3 py-2.5 outline-none" />
                <span className="pr-3 text-brand-muted">minutes</span>
              </div>
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-brand-muted">15 minutes to 7 days. Default: 360 minutes (6 hours). Changes apply to emails that have not been sent yet. Manual emails and order confirmations are immediate. Automatic emails go out on the next recovery run after the delay.</p>
        {recoveryError && <p role="alert" className="mt-3 text-sm text-rose-700">{recoveryError}</p>}
        {recoverySaved && <p role="status" className="mt-3 text-sm text-emerald-700">Recovery email timing saved.</p>}
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* ══════════════════════════════════════════════════════════════
            MASTER 1-CLICK PAYMENT CONTROLS (COD, PARTIAL COD, ONLINE)
        ══════════════════════════════════════════════════════════════ */}
        <div className="bg-gradient-to-br from-white via-purple-50/20 to-white rounded-2xl border-2 border-brand-primary/30 p-5 sm:p-6 shadow-sm space-y-4 relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-purple-200/30 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-border/60 pb-3 relative">
            <div>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                  <Zap className="w-4 h-4 fill-brand-primary" />
                </div>
                <h2 className="text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
                  Master 1-Click Payment Operations Hub
                </h2>
              </div>
              <p className="text-[11.5px] text-brand-muted mt-1">
                Toggle payment methods ON or OFF in a single click. Changes take effect instantly on storefront checkout without needing to click Save.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-caps tracking-wider uppercase font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Single-Click Auto-Save</span>
              </span>
            </div>
          </div>

          {/* Instant feedback notification */}
          {instantSuccessMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-fade-in shadow-xs">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{instantSuccessMsg}</span>
              </div>
              <span className="text-[10px] text-emerald-700 font-mono">Live synced</span>
            </div>
          )}

          {/* 3 Operational Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 relative">
            
            {/* 1. Full Cash on Delivery (COD) Card */}
            <div className={`p-4 rounded-xl border-2 transition-all flex flex-col justify-between ${
              settings.cod_available
                ? 'bg-white border-emerald-500/60 shadow-xs ring-1 ring-emerald-500/20'
                : 'bg-gray-50/90 border-gray-200 opacity-80'
            }`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      settings.cod_available ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-500'
                    }`}>
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-brand-tertiary">Cash on Delivery (COD)</h3>
                      <span className="text-[10px] text-brand-muted">100% Doorstep Payment</span>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-caps tracking-wider uppercase font-bold border ${
                    settings.cod_available
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-gray-150 text-gray-600 border-gray-300'
                  }`}>
                    {settings.cod_available ? '● Active' : '○ Off'}
                  </span>
                </div>

                <p className="text-[11px] text-brand-muted leading-relaxed">
                  Customers pay 100% cash upon doorstep package arrival.
                  {settings.cod_fee > 0 ? ` (+₹${settings.cod_fee} handling surcharge)` : ' (Zero COD surcharge)'}
                </p>
              </div>

              <div className="pt-3 border-t border-brand-border/40 mt-3 flex items-center justify-between">
                <span className="text-[10px] font-medium text-brand-muted">
                  {settings.cod_available ? 'Shown on Checkout' : 'Hidden from Checkout'}
                </span>
                <button
                  type="button"
                  disabled={togglingMethod === 'cod_available'}
                  onClick={() => handleSingleClickToggle('cod_available')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                    settings.cod_available
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                  } disabled:opacity-50`}
                >
                  {togglingMethod === 'cod_available' ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : settings.cod_available ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>ON (Click to Turn Off)</span>
                    </>
                  ) : (
                    <>
                      <span>OFF (Click to Turn On)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 2. Partial COD (Smart Split Advance) Card */}
            <div className={`p-4 rounded-xl border-2 transition-all flex flex-col justify-between ${
              settings.partial_cod_enabled
                ? 'bg-white border-purple-500/60 shadow-xs ring-1 ring-purple-500/20'
                : 'bg-gray-50/90 border-gray-200 opacity-80'
            }`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      settings.partial_cod_enabled ? 'bg-purple-100 text-brand-primary' : 'bg-gray-200 text-gray-500'
                    }`}>
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-brand-tertiary">Partial COD (Smart Split)</h3>
                      <span className="text-[10px] text-brand-muted">RTO Protection Engine</span>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-caps tracking-wider uppercase font-bold border ${
                    settings.partial_cod_enabled
                      ? 'bg-purple-50 text-brand-primary border-purple-200'
                      : 'bg-gray-150 text-gray-600 border-gray-300'
                  }`}>
                    {settings.partial_cod_enabled ? '● Active' : '○ Off'}
                  </span>
                </div>

                <p className="text-[11px] text-brand-muted leading-relaxed">
                  Requires <strong className="text-brand-tertiary font-mono">₹{settings.partial_advance}</strong> per item UPI token deposit now (e.g. 2 items = ₹{Number(settings.partial_advance) * 2}) + remaining on delivery. Cuts RTO fake orders by 70%+.
                </p>

                {/* Interactive Partial Advance Amount Controller */}
                <div className="p-2.5 rounded-xl bg-purple-50/80 border border-purple-100/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold text-brand-tertiary uppercase tracking-wider">
                      Advance Token Deposit (Per Item)
                    </span>
                    <span className="text-xs font-mono font-extrabold text-brand-primary">
                      ₹{settings.partial_advance}
                    </span>
                  </div>

                  {/* Preset Pills */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {[99, 100, 149, 199, 249, 299].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleUpdatePartialAdvance(preset)}
                        disabled={updatingPartialAmount}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                          Number(settings.partial_advance) === preset
                            ? 'bg-brand-primary text-white shadow-2xs'
                            : 'bg-white text-brand-tertiary border border-gray-200 hover:border-brand-primary/50'
                        }`}
                      >
                        ₹{preset}
                      </button>
                    ))}
                  </div>

                  {/* Custom Input & Instant Set Button */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1 text-[11px] font-bold text-brand-muted">₹</span>
                      <input
                        type="number"
                        min="1"
                        max="5000"
                        value={partialAdvanceInput}
                        onChange={(e) => setPartialAdvanceInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleUpdatePartialAdvance(partialAdvanceInput);
                          }
                        }}
                        placeholder="Custom amount"
                        className="w-full bg-white border border-brand-border rounded-lg pl-6 pr-2 py-1 text-xs font-mono font-bold text-brand-tertiary focus:outline-none focus:border-brand-primary"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={updatingPartialAmount || !partialAdvanceInput || Number(partialAdvanceInput) === Number(settings.partial_advance)}
                      onClick={() => handleUpdatePartialAdvance(partialAdvanceInput)}
                      className="px-2.5 py-1 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-white text-[10.5px] font-bold transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1 shrink-0"
                    >
                      {updatingPartialAmount ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Save className="w-3 h-3" />
                      )}
                      <span>Set</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-brand-border/40 mt-3 flex items-center justify-between">
                <span className="text-[10px] font-medium text-brand-muted">
                  {settings.partial_cod_enabled ? 'Shown on Checkout' : 'Hidden from Checkout'}
                </span>
                <button
                  type="button"
                  disabled={togglingMethod === 'partial_cod_enabled'}
                  onClick={() => handleSingleClickToggle('partial_cod_enabled')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                    settings.partial_cod_enabled
                      ? 'bg-brand-primary hover:bg-brand-primary-hover text-white shadow-2xs'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                  } disabled:opacity-50`}
                >
                  {togglingMethod === 'partial_cod_enabled' ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : settings.partial_cod_enabled ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>ON (Click to Turn Off)</span>
                    </>
                  ) : (
                    <>
                      <span>OFF (Click to Turn On)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 3. Online Payment (100% Prepaid) Card */}
            <div className={`p-4 rounded-xl border-2 transition-all flex flex-col justify-between ${
              settings.online_payment_enabled !== false
                ? 'bg-white border-blue-500/60 shadow-xs ring-1 ring-blue-500/20'
                : 'bg-gray-50/90 border-gray-200 opacity-80'
            }`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      settings.online_payment_enabled !== false ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-500'
                    }`}>
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-brand-tertiary">100% Online Payment</h3>
                      <span className="text-[10px] text-brand-muted">Prepaid UPI & Cards</span>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-caps tracking-wider uppercase font-bold border ${
                    settings.online_payment_enabled !== false
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-gray-150 text-gray-600 border-gray-300'
                  }`}>
                    {settings.online_payment_enabled !== false ? '● Active' : '○ Off'}
                  </span>
                </div>

                <p className="text-[11px] text-brand-muted leading-relaxed">
                  Instant payment via UPI (GPay, PhonePe, Paytm), NetBanking & Cards.
                  {settings.prepaid_discount > 0 && ` Includes ₹${settings.prepaid_discount} discount.`}
                </p>
              </div>

              <div className="pt-3 border-t border-brand-border/40 mt-3 flex items-center justify-between">
                <span className="text-[10px] font-medium text-brand-muted">
                  {settings.online_payment_enabled !== false ? 'Shown on Checkout' : 'Hidden from Checkout'}
                </span>
                <button
                  type="button"
                  disabled={togglingMethod === 'online_payment_enabled'}
                  onClick={() => handleSingleClickToggle('online_payment_enabled')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                    settings.online_payment_enabled !== false
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                  } disabled:opacity-50`}
                >
                  {togglingMethod === 'online_payment_enabled' ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : settings.online_payment_enabled !== false ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>ON (Click to Turn Off)</span>
                    </>
                  ) : (
                    <>
                      <span>OFF (Click to Turn On)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
        
        {/* Section 1: Fastrr Gateway Mode & Credentials */}
        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2 text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
              <Zap className="w-4 h-4 text-brand-primary" />
              <span>1. Checkout Engine & Gateway Credentials</span>
            </div>
            <span className="text-[11px] text-brand-muted">Shiprocket Fastrr & Razorpay</span>
          </div>

          {/* Checkout Engine Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-tertiary">Active Checkout Architecture</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, checkout_engine: 'shiprocket_fastrr' })}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  (settings.checkout_engine || 'shiprocket_fastrr') === 'shiprocket_fastrr'
                    ? 'border-brand-primary bg-purple-50/60 ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-brand-tertiary flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    Shiprocket Fastrr (Recommended)
                  </span>
                  {(settings.checkout_engine || 'shiprocket_fastrr') === 'shiprocket_fastrr' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-primary text-white font-bold">Selected</span>
                  )}
                </div>
                <p className="text-[11px] text-brand-muted leading-relaxed">
                  Everlasting-style 1-Click checkout with pan-India address pre-fill (50M+ buyers) and instant Razorpay UPI/Card routing.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, checkout_engine: 'razorpay_direct' })}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  settings.checkout_engine === 'razorpay_direct'
                    ? 'border-brand-primary bg-purple-50/60 ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-brand-tertiary flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                    Direct Razorpay Standard
                  </span>
                  {settings.checkout_engine === 'razorpay_direct' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-primary text-white font-bold">Selected</span>
                  )}
                </div>
                <p className="text-[11px] text-brand-muted leading-relaxed">
                  Direct official Razorpay Checkout SDK popup modal for instant UPI QR, PhonePe, GPay, NetBanking & Cards.
                </p>
              </button>
            </div>
          </div>

          {/* Gateway Environment Mode */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-brand-tertiary">Environment Mode</label>
            <div className="grid grid-cols-2 gap-3 max-w-md">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, gateway_mode: 'sandbox' })}
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center space-x-2 transition-all cursor-pointer ${
                  settings.gateway_mode === 'sandbox'
                    ? 'border-brand-primary bg-purple-50 text-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] text-brand-muted hover:text-brand-tertiary'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span>Sandbox / Test Mode</span>
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, gateway_mode: 'live' })}
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center space-x-2 transition-all cursor-pointer ${
                  settings.gateway_mode === 'live'
                    ? 'border-brand-primary bg-purple-50 text-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] text-brand-muted hover:text-brand-tertiary'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>Live Production</span>
              </button>
            </div>
            <p className="text-[11px] text-brand-muted font-light">
              {settings.gateway_mode === 'sandbox'
                ? 'Sandbox mode allows risk-free testing without debiting real bank accounts or customer wallets.'
                : 'Live mode charges customer accounts via your production Razorpay & Shiprocket credentials.'}
            </p>
          </div>

          {/* Grid of Credentials: Fastrr + Razorpay */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">

            {/* Fastrr Credentials Box */}
            <div className="p-4 rounded-xl bg-purple-50/40 border border-purple-200/70 space-y-3">
              <div className="flex items-center justify-between border-b border-purple-200/50 pb-2">
                <span className="text-xs font-bold text-brand-tertiary flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  Shiprocket Checkout (Fastrr) API Keys
                </span>
                <a
                  href="https://checkout.shiprocket.in"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10.5px] text-brand-primary hover:underline flex items-center gap-1"
                >
                  Dashboard <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              {/* App ID */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-brand-tertiary">Fastrr App ID</label>
                <input
                  type="text"
                  value={settings.fastrr_app_id || ''}
                  onChange={(e) => setSettings({ ...settings, fastrr_app_id: e.target.value })}
                  placeholder="e.g. vj_fastrr_app_live_xxxx"
                  className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Secret Key */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-brand-tertiary">Fastrr Secret Key</label>
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="text-[10px] text-brand-primary hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showSecret ? 'Hide' : 'Reveal'}</span>
                  </button>
                </div>
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={settings.fastrr_secret_key || ''}
                  onChange={(e) => setSettings({ ...settings, fastrr_secret_key: e.target.value })}
                  placeholder="vj_fastrr_sec_xxxx"
                  className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Webhook Secret */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-brand-tertiary">Fastrr Webhook Signing Secret</label>
                <input
                  type="password"
                  value={settings.fastrr_webhook_secret || ''}
                  onChange={(e) => setSettings({ ...settings, fastrr_webhook_secret: e.target.value })}
                  placeholder="whsec_xxxx"
                  className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Fastrr Webhook URL & Connection Test */}
              <div className="space-y-2 pt-2 border-t border-purple-200/50">
                <label className="text-[11px] font-semibold text-brand-tertiary">Fastrr Order Webhook URL</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={fastrrWebhookUrl}
                    className="w-full bg-white border border-brand-border rounded-xl px-3 py-1.5 text-[11px] font-mono text-brand-muted select-all cursor-text"
                  />
                  <button
                    type="button"
                    onClick={() => copyWebhookUrl(fastrrWebhookUrl, 'fastrr')}
                    className="p-1.5 rounded-xl border border-brand-border bg-white text-brand-tertiary hover:bg-brand-surface text-xs shrink-0 transition-all cursor-pointer"
                    title="Copy Fastrr Webhook URL"
                  >
                    {webhookCopied === 'fastrr' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-brand-muted">
                  Set this in Fastrr Dashboard for order callbacks (<code className="font-mono bg-white px-1 rounded">X-Fastrr-Webhook-Token</code> or <code className="font-mono bg-white px-1 rounded">X-Api-HMAC-SHA256</code>).
                </p>
                <label className="text-[11px] font-semibold text-brand-tertiary">Fastrr Abandon Cart Webhook URL</label>
                <div className="flex items-center space-x-2">
                  <input type="text" readOnly value={fastrrAbandonWebhookUrl} className="w-full bg-white border border-brand-border rounded-xl px-3 py-1.5 text-[11px] font-mono text-brand-muted select-all cursor-text" />
                  <button type="button" onClick={() => copyWebhookUrl(fastrrAbandonWebhookUrl, 'fastrr-abandon')} className="p-1.5 rounded-xl border border-brand-border bg-white text-brand-tertiary hover:bg-brand-surface text-xs shrink-0 transition-all cursor-pointer" title="Copy Fastrr Abandon Cart Webhook URL">
                    {webhookCopied === 'fastrr-abandon' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-brand-muted">Add a separate Abandon Cart webhook in Fastrr with the same webhook signing secret.</p>

                <button
                  type="button"
                  disabled={testingFastrr}
                  onClick={handleTestFastrr}
                  className="w-full py-2 px-3 rounded-xl bg-purple-100 hover:bg-purple-200 text-brand-primary text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {testingFastrr ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Testing Fastrr Connection...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>Test Fastrr Connection</span>
                    </>
                  )}
                </button>

                {fastrrTestResult && (
                  <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${
                    fastrrTestResult.success
                      ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50/90 border-rose-200 text-rose-900'
                  }`}>
                    <div className="flex items-center gap-1.5 font-bold">
                      {fastrrTestResult.success ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      )}
                      <span>{fastrrTestResult.message}</span>
                    </div>
                    {!fastrrTestResult.has_webhook_secret && (
                      <p className="text-[10.5px] text-amber-800 pl-5">
                        Webhook secret not set yet — save `FASTRR_WEBHOOK_SECRET` before enabling live webhooks.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Razorpay Credentials Box */}
            <div className="p-4 rounded-xl bg-blue-50/40 border border-blue-200/70 space-y-3">
              <div className="flex items-center justify-between border-b border-blue-200/50 pb-2">
                <span className="text-xs font-bold text-brand-tertiary flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  Razorpay Payment Gateway API Keys
                </span>
                <a
                  href="https://dashboard.razorpay.com/app/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10.5px] text-blue-700 hover:underline flex items-center gap-1"
                >
                  Dashboard <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              {/* Razorpay Key ID */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-brand-tertiary">Razorpay Key ID</label>
                <input
                  type="text"
                  value={settings.razorpay_key_id || ''}
                  onChange={(e) => setSettings({ ...settings, razorpay_key_id: e.target.value })}
                  placeholder="rzp_live_xxxx or rzp_test_xxxx"
                  className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10px] text-brand-muted">Starts with <code className="font-mono bg-white px-1 rounded">rzp_live_</code> for live or <code className="font-mono bg-white px-1 rounded">rzp_test_</code> for testing.</p>
              </div>

              {/* Razorpay Key Secret */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-brand-tertiary">Razorpay Key Secret</label>
                  <button
                    type="button"
                    onClick={() => setShowRazorpaySecret(!showRazorpaySecret)}
                    className="text-[10px] text-blue-700 hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    {showRazorpaySecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showRazorpaySecret ? 'Hide' : 'Reveal'}</span>
                  </button>
                </div>
                <input
                  type={showRazorpaySecret ? 'text' : 'password'}
                  value={settings.razorpay_key_secret || ''}
                  onChange={(e) => setSettings({ ...settings, razorpay_key_secret: e.target.value })}
                  placeholder="Enter your Razorpay Key Secret"
                  className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10px] text-brand-muted">Kept securely encrypted on the server; never exposed to customer browsers.</p>
              </div>

              <div className="p-2.5 rounded-lg bg-white/80 border border-blue-100 text-[10.5px] text-blue-800 leading-relaxed">
                💡 <strong>Unified Settlement:</strong> Both Fastrr 1-Click and direct modal route all settlements to your registered Razorpay bank account.
              </div>
            </div>

          </div>

          {/* Live Webhook URL Callback Display */}
          <div className="space-y-1 pt-1 border-t border-brand-border/40">
            <label className="text-xs font-semibold text-brand-tertiary">Webhook Callback URL (for Razorpay Payment Webhooks)</label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={webhookUrl}
                className="w-full bg-gray-100 border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-muted select-all cursor-text"
              />
              <button
                type="button"
                onClick={() => copyWebhookUrl(webhookUrl, 'razorpay')}
                className="p-2 rounded-xl border border-brand-border bg-white text-brand-tertiary hover:bg-brand-surface text-xs shrink-0 transition-all flex items-center space-x-1 cursor-pointer"
                title="Copy Razorpay Webhook URL"
              >
                {webhookCopied === 'razorpay' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[10.5px] text-brand-muted">
              Add this webhook endpoint in your Razorpay Dashboard (under Settings → Webhooks) for payment confirmation events (<code className="font-mono text-[10px] bg-gray-100 px-1 rounded">order.paid</code>, <code className="font-mono text-[10px] bg-gray-100 px-1 rounded">payment.captured</code>).
            </p>
          </div>

        </div>

        {/* Section 2: Fastrr Native Mobile OTP & Address Verification */}
        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2 text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
              <Smartphone className="w-4 h-4 text-brand-primary" />
              <span>2. Mobile OTP & Address Verification</span>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border text-emerald-700 bg-emerald-50 border-emerald-200 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {settings.sms_provider === 'fast2sms'
                  ? 'Fast2SMS Cellular Active'
                  : settings.sms_provider === 'twofactor'
                  ? '2Factor Cellular Active'
                  : 'Fastrr 1-Click Verification Active'}
              </span>
            </span>
          </div>

          {/* SMS Provider Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-tertiary">SMS & OTP Delivery Provider</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, sms_provider: 'fastrr' })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  (settings.sms_provider || 'fastrr') === 'fastrr'
                    ? 'border-brand-primary bg-purple-50 text-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] text-brand-muted hover:text-brand-tertiary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    Hosted Fastrr OTP
                  </span>
                  {(settings.sms_provider || 'fastrr') === 'fastrr' && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-brand-primary text-white font-bold">Selected</span>
                  )}
                </div>
                <p className="text-[10.5px] leading-tight">Fastrr handles live mobile OTP inside its popup when active; Direct Razorpay requires Fast2SMS or 2Factor.</p>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, sms_provider: 'fast2sms' })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  settings.sms_provider === 'fast2sms'
                    ? 'border-brand-primary bg-purple-50 text-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] text-brand-muted hover:text-brand-tertiary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold">Fast2SMS (India)</span>
                  {settings.sms_provider === 'fast2sms' && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-brand-primary text-white font-bold">Selected</span>
                  )}
                </div>
                <p className="text-[10.5px] leading-tight">Sends real cellular SMS OTPs to Indian mobile numbers via Fast2SMS API.</p>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, sms_provider: 'twofactor' })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  settings.sms_provider === 'twofactor'
                    ? 'border-brand-primary bg-purple-50 text-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                    : 'border-brand-border bg-[#FAF8FC] text-brand-muted hover:text-brand-tertiary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold">2Factor.in (India)</span>
                  {settings.sms_provider === 'twofactor' && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-brand-primary text-white font-bold">Selected</span>
                  )}
                </div>
                <p className="text-[10.5px] leading-tight">Dedicated Indian transactional SMS OTP gateway with TRAI DLT routing.</p>
              </button>
            </div>
          </div>

          {/* Conditional API Key inputs */}
          {settings.sms_provider === 'fast2sms' && (
            <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/80 space-y-2 animate-fade-in">
              <label className="text-xs font-bold text-brand-tertiary">Fast2SMS Authorization API Key</label>
              <input
                type="text"
                value={settings.fast2sms_api_key || ''}
                onChange={(e) => setSettings({ ...settings, fast2sms_api_key: e.target.value })}
                placeholder="Enter your Fast2SMS API Key"
                className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
              />
              <p className="text-[10.5px] text-brand-muted">Get your key from <a href="https://www.fast2sms.com" target="_blank" rel="noreferrer" className="text-brand-primary underline">fast2sms.com</a> → Dev API.</p>
            </div>
          )}

          {settings.sms_provider === 'twofactor' && (
            <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/80 space-y-2 animate-fade-in">
              <label className="text-xs font-bold text-brand-tertiary">2Factor.in API Key</label>
              <input
                type="text"
                value={settings.twofactor_api_key || ''}
                onChange={(e) => setSettings({ ...settings, twofactor_api_key: e.target.value })}
                placeholder="Enter your 2Factor.in API Key"
                className="w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
              />
              <p className="text-[10.5px] text-brand-muted">Get your key from <a href="https://2factor.in" target="_blank" rel="noreferrer" className="text-brand-primary underline">2factor.in</a> dashboard.</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200/70 space-y-1.5">
              <div className="flex items-center gap-2 text-brand-primary font-bold text-xs">
                <ShieldCheck className="w-4 h-4" />
                <span>Zero External SMS Fees</span>
              </div>
              <p className="text-[11px] text-brand-muted leading-relaxed">
                When Checkout Engine is set to Fastrr, Shiprocket verifies shopper mobile numbers via live OTP inside the Fastrr popup without external SMS gateway costs. For Direct Razorpay checkouts, configure Fast2SMS or 2Factor for live OTPs.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/70 space-y-1.5">
              <div className="flex items-center gap-2 text-blue-700 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>50M+ Shopper Network</span>
              </div>
              <p className="text-[11px] text-brand-muted leading-relaxed">
                Once customer enters their 6-digit OTP, Fastrr automatically pre-fills saved delivery addresses, name, and email from over 50 million Indian shoppers in 1 click.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/70 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                <Lock className="w-4 h-4" />
                <span>Pre-Approved TRAI DLT</span>
              </div>
              <p className="text-[11px] text-brand-muted leading-relaxed">
                Fully compliant with Telecom Regulatory Authority of India (TRAI) regulations with pre-approved transactional OTP templates and high-priority cellular delivery.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Prepaid Discount & Complimentary Luxury Perk */}
        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2 text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
              <Gift className="w-4 h-4 text-brand-primary" />
              <span>3. Prepaid Incentives & Complimentary Gift (High Conversion)</span>
            </div>
            <span className="text-[11px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              MadeWidLove Benchmark
            </span>
          </div>

          {/* Online Payment Method Toggle in Section 3 */}
          <div className="p-3.5 bg-[#FAF8FC] rounded-xl border border-brand-border/70 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-brand-tertiary">Enable 100% Online Payment (Prepaid UPI/Cards)</span>
                <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded border ${
                  settings.online_payment_enabled !== false ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-gray-150 text-gray-500 border-gray-300'
                }`}>
                  {settings.online_payment_enabled !== false ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-[11px] text-brand-muted font-light">
                Allows customers to pay instantly via UPI apps (GPay, PhonePe, Paytm), NetBanking, and Credit/Debit Cards.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.online_payment_enabled !== false}
              onChange={(e) => setSettings({ ...settings, online_payment_enabled: e.target.checked })}
              className="w-4 h-4 accent-brand-primary cursor-pointer shrink-0 ml-3"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-brand-tertiary"><input type="checkbox" checked={settings.gift_wrap_enabled ?? true} onChange={e => setSettings({ ...settings, gift_wrap_enabled: e.target.checked })} className="accent-brand-primary" />Gift packaging</label>
              <label className="block text-xs text-brand-muted">Price per product unit (₹)<input type="number" min="0" max="10000" step="0.01" value={settings.gift_wrap_price ?? 249} onChange={e => setSettings({ ...settings, gift_wrap_price: e.target.value })} className="mt-1 w-full border border-brand-border rounded-xl px-3 py-2" /></label>
              <p className="text-xs text-brand-muted">Optional on every product. Collected with the advance for partial COD.</p>
            </div>
            {/* Prepaid Discount */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Instant Prepaid Discount (₹)</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs font-bold text-brand-muted">₹</span>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={settings.prepaid_discount}
                  onChange={(e) => setSettings({ ...settings, prepaid_discount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl pl-7 pr-3 py-2 text-xs font-mono font-bold text-brand-tertiary"
                />
              </div>
              <p className="text-[10.5px] text-brand-muted font-light">
                Auto-deducted when customer selects UPI, Card, or NetBanking at checkout.
              </p>
            </div>

            {/* Gift Title */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Free Gift Item Name</label>
              <input
                type="text"
                value={settings.prepaid_gift_title}
                onChange={(e) => setSettings({ ...settings, prepaid_gift_title: e.target.value })}
                placeholder="Assured Gift Worth ₹399"
                className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-tertiary font-medium"
              />
              <p className="text-[10.5px] text-brand-muted font-light">
                Appears on the checkout badge, product page perk box, and customer order invoice.
              </p>
            </div>

            {/* Gift Subtitle */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Free Gift Ad Copy / Subtitle</label>
              <input
                type="text"
                value={settings.prepaid_gift_subtitle}
                onChange={(e) => setSettings({ ...settings, prepaid_gift_subtitle: e.target.value })}
                placeholder="Included complimentary with all prepaid orders"
                className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-tertiary"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Partial COD (RTO Protection) & Standard COD */}
        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2 text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
              <CreditCard className="w-4 h-4 text-brand-primary" />
              <span>4. Smart Partial COD (RTO Engine) & Standard Cash on Delivery</span>
            </div>
            <span className="text-[11px] text-brand-muted">Risk Mitigation</span>
          </div>

          {/* Two Master Checkboxes in Section 4 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full COD Toggle */}
            <div className="space-y-2 p-3.5 bg-[#FAF8FC] rounded-xl border border-brand-border/70">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-tertiary">Enable Cash on Delivery (Full COD)</span>
                <input
                  type="checkbox"
                  checked={settings.cod_available}
                  onChange={(e) => setSettings({ ...settings, cod_available: e.target.checked })}
                  className="w-4 h-4 accent-brand-primary cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-brand-muted font-light leading-snug">
                Allows customers to pay 100% cash upon doorstep delivery.
              </p>
            </div>

            {/* Partial COD Toggle */}
            <div className="space-y-2 p-3.5 bg-[#FAF8FC] rounded-xl border border-brand-border/70">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-tertiary">Enable Partial COD (Smart Split)</span>
                <input
                  type="checkbox"
                  checked={settings.partial_cod_enabled}
                  onChange={(e) => setSettings({ ...settings, partial_cod_enabled: e.target.checked })}
                  className="w-4 h-4 accent-brand-primary cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-brand-muted font-light leading-snug">
                Reduces Return-to-Origin (RTO) fake orders by 70%+ by collecting a small token advance upfront.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Advance Deposit Amount */}
            <div className="space-y-2 p-3.5 bg-[#FAF8FC] rounded-xl border border-brand-border/70">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-tertiary">Partial COD Advance Deposit (₹ per item)</label>
                <span className="text-xs font-mono font-extrabold text-brand-primary">₹{settings.partial_advance} / item</span>
              </div>
              <p className="text-[10.5px] text-brand-muted font-light leading-snug">
                Deposit collected per item quantity via UPI now (e.g. 2 items = ₹{Number(settings.partial_advance) * 2}) to guarantee delivery dispatch. Remainder collected at doorstep.
              </p>

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[10px] text-brand-muted font-medium">Quick Presets:</span>
                {[99, 100, 149, 199, 249, 299].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleUpdatePartialAdvance(preset)}
                    disabled={updatingPartialAmount}
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      Number(settings.partial_advance) === preset
                        ? 'bg-brand-primary text-white shadow-2xs'
                        : 'bg-white text-brand-tertiary border border-gray-200 hover:border-brand-primary/50'
                    }`}
                  >
                    ₹{preset}
                  </button>
                ))}
              </div>

              {/* Custom Input & Instant Update */}
              <div className="flex items-center gap-2 pt-1">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2 text-xs font-bold text-brand-muted">₹</span>
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    value={partialAdvanceInput}
                    onChange={(e) => {
                      setPartialAdvanceInput(e.target.value);
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val) && val > 0) {
                        setSettings({ ...settings, partial_advance: val });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleUpdatePartialAdvance(partialAdvanceInput);
                      }
                    }}
                    placeholder="Enter deposit amount"
                    className="w-full bg-white border border-brand-border rounded-xl pl-7 pr-3 py-2 text-xs font-mono font-bold text-brand-tertiary focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <button
                  type="button"
                  disabled={updatingPartialAmount || !partialAdvanceInput || Number(partialAdvanceInput) === Number(settings.partial_advance)}
                  onClick={() => handleUpdatePartialAdvance(partialAdvanceInput)}
                  className="px-3 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1.5 shrink-0"
                >
                  {updatingPartialAmount ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Update Amount</span>
                </button>
              </div>
            </div>

            {/* Full COD Handling Fee */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Full COD Convenience Surcharge (₹)</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs font-bold text-brand-muted">₹</span>
                <input
                  type="number"
                  min="0"
                  max="250"
                  value={settings.cod_fee}
                  onChange={(e) => setSettings({ ...settings, cod_fee: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl pl-7 pr-3 py-2 text-xs font-mono font-bold text-brand-tertiary"
                />
              </div>
              <p className="text-[10.5px] text-brand-muted font-light">
                Convenience surcharge added when customer opts for 100% Cash on Delivery (set to 0 for Free COD).
              </p>
            </div>
          </div>
        </div>

        {/* Section 5: Delivery Partners & Automated Logistics (Shiprocket + JustShyp Dual Engine) */}
        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-border/60 pb-3 gap-2">
            <div className="flex items-center space-x-2 text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
              <Truck className="w-4 h-4 text-brand-primary" />
              <span>5. Delivery Partners & Automated Logistics</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-brand-muted">Active Partner:</span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-brand-primary border border-purple-200 uppercase">
                {settings.default_delivery_provider === 'justshyp' ? 'JustShyp (API v3)' : 'Shiprocket'}
              </span>
            </div>
          </div>

          {/* Partner Selector */}
          <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-brand-tertiary block">Default Fulfillment Partner</span>
                <span className="text-[11px] text-brand-muted">
                  New orders with auto-sync enabled will automatically book shipments with this selected partner.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, default_delivery_provider: 'shiprocket' })}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex items-start justify-between ${
                  (settings.default_delivery_provider || 'shiprocket') === 'shiprocket'
                    ? 'bg-white border-brand-primary ring-2 ring-brand-primary/20 shadow-sm'
                    : 'bg-white/70 border-brand-border hover:border-brand-primary/40'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-xs text-brand-tertiary">
                    <span>🚀 Shiprocket Logistics</span>
                    {(settings.default_delivery_provider || 'shiprocket') === 'shiprocket' && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-brand-primary text-white font-bold">DEFAULT</span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand-muted mt-1">
                    Multi-carrier adhoc booking, live manifest, and courier tracking.
                  </p>
                </div>
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ml-2 mt-0.5 ${
                  (settings.default_delivery_provider || 'shiprocket') === 'shiprocket'
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : 'border-brand-muted'
                }`}>
                  {(settings.default_delivery_provider || 'shiprocket') === 'shiprocket' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, default_delivery_provider: 'justshyp' })}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex items-start justify-between ${
                  settings.default_delivery_provider === 'justshyp'
                    ? 'bg-white border-brand-primary ring-2 ring-brand-primary/20 shadow-sm'
                    : 'bg-white/70 border-brand-border hover:border-brand-primary/40'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-xs text-brand-tertiary">
                    <span>📦 JustShyp Logistics (v3)</span>
                    {settings.default_delivery_provider === 'justshyp' && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-brand-primary text-white font-bold">DEFAULT</span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand-muted mt-1">
                    High-speed REST API v3, automated cheapest courier selection, and 4x6 labels.
                  </p>
                </div>
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ml-2 mt-0.5 ${
                  settings.default_delivery_provider === 'justshyp'
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : 'border-brand-muted'
                }`}>
                  {settings.default_delivery_provider === 'justshyp' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </button>
            </div>
          </div>

          {/* Sub-Card 1: Shiprocket Credentials */}
          <div className="border border-brand-border/80 rounded-xl p-4 space-y-4 bg-[#FAF9FC]/40">
            <div className="flex items-center justify-between border-b border-brand-border/40 pb-2">
              <span className="text-xs font-bold text-brand-tertiary flex items-center gap-1.5">
                <span>🚀 Shiprocket Configuration</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                settings.shiprocket_auto_sync !== false ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600'
              }`}>
                {settings.shiprocket_auto_sync !== false ? 'Auto-Sync Active' : 'Auto-Sync Paused'}
              </span>
            </div>

          {/* Credentials Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Shiprocket Email */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Shiprocket Registered Email</label>
              <input
                type="email"
                value={settings.shiprocket_email || ''}
                onChange={(e) => setSettings({ ...settings, shiprocket_email: e.target.value })}
                placeholder="e.g. shipping@valeriejewels.in"
                className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-medium text-brand-tertiary focus:outline-none focus:border-brand-primary"
              />
              <p className="text-[10.5px] text-brand-muted">Used to authenticate with Shiprocket API v2.</p>
            </div>

            {/* Shiprocket Password */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-brand-tertiary">Shiprocket API Password</label>
                <button
                  type="button"
                  onClick={() => setShowShiprocketPass(!showShiprocketPass)}
                  className="text-[10.5px] text-brand-primary hover:underline flex items-center space-x-1 cursor-pointer"
                >
                  {showShiprocketPass ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showShiprocketPass ? 'Hide' : 'Reveal'}</span>
                </button>
              </div>
              <input
                type={showShiprocketPass ? 'text' : 'password'}
                value={settings.shiprocket_password || ''}
                onChange={(e) => setSettings({ ...settings, shiprocket_password: e.target.value })}
                placeholder="••••••••••••"
                className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
              />
              <p className="text-[10.5px] text-brand-muted">Kept securely encrypted. Never exposed to customers.</p>
            </div>

            {/* Pickup Location */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Pickup Location Nickname</label>
              <input
                type="text"
                value={settings.shiprocket_pickup_location || 'Primary'}
                onChange={(e) => setSettings({ ...settings, shiprocket_pickup_location: e.target.value })}
                placeholder="e.g. Primary or Warehouse 1"
                className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-medium text-brand-tertiary focus:outline-none focus:border-brand-primary"
              />
              <p className="text-[10.5px] text-brand-muted">Must match a verified pickup address configured in your Shiprocket panel.</p>
            </div>

            {/* Auto-Sync Toggle & Test Button */}
            <div className="space-y-2 flex flex-col justify-between">
              <div className="flex items-center justify-between p-2.5 bg-[#FAF8FC] rounded-xl border border-brand-border/70">
                <div>
                  <span className="text-xs font-bold text-brand-tertiary block">Instant Auto-Sync Orders</span>
                  <span className="text-[10.5px] text-brand-muted">Push orders to Shiprocket right upon payment</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.shiprocket_auto_sync !== false}
                  onChange={(e) => setSettings({ ...settings, shiprocket_auto_sync: e.target.checked })}
                  className="w-4 h-4 accent-brand-primary cursor-pointer shrink-0 ml-2"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={testingShiprocket}
                  onClick={handleTestShiprocket}
                  className="w-full py-2 px-3 rounded-xl bg-purple-100 hover:bg-purple-200 text-brand-primary text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {testingShiprocket ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Testing Shiprocket Connection...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>Test Shiprocket Connection</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Test Result Display */}
          {shiprocketTestResult && (
            <div className={`p-4 rounded-xl border text-xs space-y-2 animate-fade-in ${
              shiprocketTestResult.success
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/80 border-rose-200 text-rose-900'
            }`}>
              <div className="flex items-center gap-2 font-bold">
                {shiprocketTestResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{shiprocketTestResult.message}</span>
              </div>

              {shiprocketTestResult.company_name && (
                <div className="text-[11px] text-emerald-800 space-y-0.5 pl-6">
                  <div>Company: <strong>{shiprocketTestResult.company_name}</strong> ({shiprocketTestResult.email})</div>
                </div>
              )}

              {Array.isArray(shiprocketTestResult.pickup_locations) && shiprocketTestResult.pickup_locations.length > 0 && (
                <div className="pt-1 pl-6">
                  <div className="text-[11px] font-semibold text-emerald-800 mb-1">Detected Pickup Addresses in Account (Click to select):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {shiprocketTestResult.pickup_locations.map((loc, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSettings({ ...settings, shiprocket_pickup_location: loc.pickup_location })}
                        className={`px-2 py-1 rounded-md text-[10.5px] border cursor-pointer font-medium transition-all ${
                          settings.shiprocket_pickup_location === loc.pickup_location
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                        }`}
                      >
                        📍 {loc.pickup_location} ({loc.city}, {loc.pin_code})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

          {/* Sub-Card 2: JustShyp Credentials & Logistics (API v3) */}
          <div className="border border-brand-border/80 rounded-xl p-4 space-y-4 bg-[#FAF9FC]/40">
            <div className="flex items-center justify-between border-b border-brand-border/40 pb-2">
              <span className="text-xs font-bold text-brand-tertiary flex items-center gap-1.5">
                <span>📦 JustShyp Configuration (API v3)</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                settings.justshyp_auto_sync !== false ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600'
              }`}>
                {settings.justshyp_auto_sync !== false ? 'Auto-Sync Active' : 'Auto-Sync Paused'}
              </span>
            </div>

            <p className="text-xs text-brand-muted leading-relaxed">
              Authenticate via your JustShyp seller API key or access token. When active, orders automatically book the cheapest serviceable courier via <code>https://backend.justshyp.com/api/v3/</code>.
            </p>

            {/* JustShyp Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* JustShyp Access Token */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-brand-tertiary">JustShyp Access Token / API Key</label>
                  <button
                    type="button"
                    onClick={() => setShowJustShypToken(!showJustShypToken)}
                    className="text-[10.5px] text-brand-primary hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    {showJustShypToken ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showJustShypToken ? 'Hide' : 'Reveal'}</span>
                  </button>
                </div>
                <input
                  type={showJustShypToken ? 'text' : 'password'}
                  value={settings.justshyp_access_token || ''}
                  onChange={(e) => setSettings({ ...settings, justshyp_access_token: e.target.value })}
                  placeholder="Paste access-token from JustShyp..."
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10.5px] text-brand-muted">Sent as <code>access-token</code> header. Kept securely encrypted on server.</p>
              </div>

              {/* JustShyp Base URL */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-tertiary">API Base URL</label>
                <input
                  type="text"
                  value={settings.justshyp_base_url || 'https://backend.justshyp.com'}
                  onChange={(e) => setSettings({ ...settings, justshyp_base_url: e.target.value })}
                  placeholder="https://backend.justshyp.com"
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-medium text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10.5px] text-brand-muted">Default production endpoint: <code>https://backend.justshyp.com</code></p>
              </div>

              {/* JustShyp Warehouse ID */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-tertiary">Pickup Warehouse ID (pick_address_id)</label>
                <input
                  type="text"
                  value={settings.justshyp_warehouse_id || ''}
                  onChange={(e) => setSettings({ ...settings, justshyp_warehouse_id: e.target.value })}
                  placeholder="e.g. 166 (Default: Valerie Jewels Rajkot)"
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-medium text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] text-brand-muted">Verified Warehouse:</span>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, justshyp_warehouse_id: '166' })}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
                      String(settings.justshyp_warehouse_id || '166') === '166'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                    }`}
                  >
                    📍 Valerie Jewels (Rajkot, Gujarat - 360002) — #166
                  </button>
                </div>
                <p className="text-[10.5px] text-brand-muted">Assigned pickup warehouse in JustShyp dashboard. Defaults to #166.</p>
              </div>

              {/* Auto-Sync Toggle & Test Button */}
              <div className="space-y-2 flex flex-col justify-between">
                <div className="flex items-center justify-between p-2.5 bg-[#FAF8FC] rounded-xl border border-brand-border/70">
                  <div>
                    <span className="text-xs font-bold text-brand-tertiary block">Instant Auto-Sync with JustShyp</span>
                    <span className="text-[10.5px] text-brand-muted">Book shipment immediately when default is JustShyp</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.justshyp_auto_sync !== false}
                    onChange={(e) => setSettings({ ...settings, justshyp_auto_sync: e.target.checked })}
                    className="w-4 h-4 accent-brand-primary cursor-pointer shrink-0 ml-2"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={testingJustShyp}
                    onClick={handleTestJustShyp}
                    className="w-full py-2 px-3 rounded-xl bg-purple-100 hover:bg-purple-200 text-brand-primary text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {testingJustShyp ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Testing JustShyp Connection...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        <span>Test JustShyp Connection</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* JustShyp Test Result Display */}
            {justshypTestResult && (
              <div className={`p-4 rounded-xl border text-xs space-y-2 animate-fade-in ${
                justshypTestResult.success
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50/80 border-rose-200 text-rose-900'
              }`}>
                <div className="flex items-center gap-2 font-bold">
                  {justshypTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{justshypTestResult.message}</span>
                </div>

                {Array.isArray(justshypTestResult.warehouses) && justshypTestResult.warehouses.length > 0 && (
                  <div className="pt-1 pl-6">
                    <div className="text-[11px] font-semibold text-emerald-800 mb-1">Detected Warehouses in JustShyp Account (Click to select):</div>
                    <div className="flex flex-wrap gap-1.5">
                      {justshypTestResult.warehouses.map((w, idx) => {
                        const wid = String(w.warehouse_id || w.id || w.pick_address_id || w.pickup_id || '');
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSettings({ ...settings, justshyp_warehouse_id: wid })}
                            className={`px-2 py-1 rounded-md text-[10.5px] border cursor-pointer font-medium transition-all ${
                              settings.justshyp_warehouse_id === wid
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                            }`}
                          >
                            📍 {w.title || 'Warehouse'} ({w.ciity || w.city || 'City'}, {w.pincode}) — #{wid}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zero-Mismatch Partial COD Guarantee Card */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50/80 to-blue-50/60 border border-purple-200/80 space-y-3">
            <div className="flex items-center gap-2 text-brand-primary font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-brand-primary" />
              <span>Partial COD Invoice & Doorstep Cash Guarantee (Zero Mismatch)</span>
            </div>

            <p className="text-[11.5px] text-brand-tertiary leading-relaxed">
              To prevent any cash discrepancy between your store, the customer, and the delivery courier, the system enforces the following mathematical rules directly on Shiprocket:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3 bg-white rounded-lg border border-purple-100 space-y-1">
                <span className="text-[10.5px] font-bold text-brand-primary uppercase tracking-wide block">1. Advance Paid Online</span>
                <p className="text-[11px] text-brand-muted leading-tight">
                  Customer pays token deposit (e.g. ₹{settings.partial_advance || 49}) via UPI. Recorded as upfront payment with Razorpay Transaction ID.
                </p>
              </div>

              <div className="p-3 bg-white rounded-lg border border-purple-100 space-y-1">
                <span className="text-[10.5px] font-bold text-blue-700 uppercase tracking-wide block">2. Shiprocket Collectable Cash</span>
                <p className="text-[11px] text-brand-muted leading-tight">
                  Transmitted with payment method <code>COD</code>. Discount is strictly calibrated so Collectable Cash = <strong>Remaining Balance Due</strong>.
                </p>
              </div>

              <div className="p-3 bg-white rounded-lg border border-purple-100 space-y-1">
                <span className="text-[10.5px] font-bold text-emerald-700 uppercase tracking-wide block">3. Label & Tax Invoice Notice</span>
                <p className="text-[11px] text-brand-muted leading-tight">
                  Shipping label & tax invoice prominently print: <em>"Advance Paid Online: ₹{settings.partial_advance || 49} | COLLECT EXACTLY REMAINING BALANCE ONLY"</em>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 6: 1-Click Fastrr Modal Branding & Conversion Messaging */}
        <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2 text-sm font-bold text-brand-tertiary font-caps tracking-wider uppercase">
              <Sparkles className="w-4 h-4 text-brand-primary" />
              <span>6. Fastrr Modal Banners, Exit-Intent & Social Proof</span>
            </div>
            <span className="text-[11px] text-brand-muted">Customer Experience</span>
          </div>

          <div className="space-y-4">
            {/* Top Checkout Announcement */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-tertiary">Top Checkout Announcement Banner</label>
              <input
                type="text"
                value={settings.checkout_banner_text}
                onChange={(e) => setSettings({ ...settings, checkout_banner_text: e.target.value })}
                placeholder="🎁 Prepaid Orders = ₹50 OFF + Free Luxury Gift + ⚡ Priority Shipping"
                className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold text-brand-tertiary"
              />
            </div>

            {/* Exit-Intent Popup Controls */}
            <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-primary flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Exit-Intent Recovery Pop-up (Prevents Abandonment)</span>
                </span>
                <input
                  type="checkbox"
                  checked={settings.exit_intent_enabled}
                  onChange={(e) => setSettings({ ...settings, exit_intent_enabled: e.target.checked })}
                  className="w-4 h-4 accent-brand-primary cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-brand-tertiary">Pop-up Header</label>
                  <input
                    type="text"
                    value={settings.exit_intent_title}
                    onChange={(e) => setSettings({ ...settings, exit_intent_title: e.target.value })}
                    className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs text-brand-tertiary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-brand-tertiary">Pop-up Message Hook</label>
                  <input
                    type="text"
                    value={settings.exit_intent_message}
                    onChange={(e) => setSettings({ ...settings, exit_intent_message: e.target.value })}
                    className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs text-brand-tertiary"
                  />
                </div>
              </div>
            </div>

            {/* Social Proof Testimonial */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-xs font-semibold text-brand-tertiary">Embedded Customer Review Quote</label>
                <textarea
                  rows={2}
                  value={settings.testimonial_quote}
                  onChange={(e) => setSettings({ ...settings, testimonial_quote: e.target.value })}
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-tertiary font-serif italic"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-brand-tertiary">Review Author & Location</label>
                <input
                  type="text"
                  value={settings.testimonial_author}
                  onChange={(e) => setSettings({ ...settings, testimonial_author: e.target.value })}
                  className="w-full bg-[#FAF8FC] border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-tertiary"
                />
              </div>
            </div>

          </div>
        </div>

      </form>
    </div>
  );
}
