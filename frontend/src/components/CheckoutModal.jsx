import React, { useState, useEffect, useRef } from 'react';
import './CheckoutModal.css';
import valerieLogo from '../assets/valerie_text.png';
import googlePayIcon from '../../../assets/Payment_icons/google-pay-icon.png';
import phonePeIcon from '../assets/Payment_icons/phone-pe.png';
import paytmIcon from '../assets/Payment_icons/paytm.png';
import { startFastrrCheckout } from '../utils/fastrrCheckout';
import {
  ShoppingBag,
  X,
  ShieldCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
  Truck,
  CreditCard,
  Smartphone,
  Banknote,
  Tag,
  Check,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  Phone,
  Edit2,
  Gift,
  MessageCircle,
  ExternalLink,
  Landmark,
  Wallet,
  User,
  MapPin
} from 'lucide-react';
import { apiService } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSiteContent } from '../context/SiteContentContext';
import { trackGABeginCheckout, trackGAPurchase } from '../utils/analytics';
import { initPixelWithMatching } from '../utils/metaPixel';

// Pincode directory lookup helper for instant city/state auto-fill
const PINCODE_MAP = {
  '110': { city: 'New Delhi', state: 'Delhi', days: '2–3 Days' },
  '400': { city: 'Mumbai', state: 'Maharashtra', days: '2–3 Days' },
  '411': { city: 'Pune', state: 'Maharashtra', days: '3–4 Days' },
  '560': { city: 'Bengaluru', state: 'Karnataka', days: '3–4 Days' },
  '600': { city: 'Chennai', state: 'Tamil Nadu', days: '3–4 Days' },
  '500': { city: 'Hyderabad', state: 'Telangana', days: '3–4 Days' },
  '700': { city: 'Kolkata', state: 'West Bengal', days: '3–5 Days' },
  '380': { city: 'Ahmedabad', state: 'Gujarat', days: '2–3 Days' },
  '360': { city: 'Rajkot', state: 'Gujarat', days: '2–3 Days' },
  '395': { city: 'Surat', state: 'Gujarat', days: '2–3 Days' },
  '302': { city: 'Jaipur', state: 'Rajasthan', days: '3–4 Days' },
  '226': { city: 'Lucknow', state: 'Uttar Pradesh', days: '3–4 Days' },
  '160': { city: 'Chandigarh', state: 'Punjab', days: '2–3 Days' },
  '682': { city: 'Kochi', state: 'Kerala', days: '3–5 Days' },
  '452': { city: 'Indore', state: 'Madhya Pradesh', days: '3–4 Days' },
  '800': { city: 'Patna', state: 'Bihar', days: '4–5 Days' },
  '781': { city: 'Guwahati', state: 'Assam', days: '4–5 Days' },
};

export default function CheckoutModal({
  isOpen,
  onClose,
  onTrackOrder,
  initialPaymentType = 'full_prepaid',
  onOrderConfirmed,
  onOrderFailed,
}) {
  const { cartItems, clearCart, setGiftPackaging } = useCart();
  const { user, token } = useAuth();
  const { content: siteContent } = useSiteContent();
  const activePromoCode = siteContent?.jhumkaBoxHero?.guaranteeStrip?.couponCode || 'VALERIE10';

  // Fastrr Checkout Step Sequence:
  // 'details_payment' (direct) | 'phone' -> 'otp' (held for now)
  const [step, setStep] = useState('details_payment');

  // Fastrr dynamic settings loaded from backend / cache
  const [paymentSettings, setPaymentSettings] = useState({
    gateway_mode: 'live',
    prepaid_discount: 50,
    prepaid_gift_title: 'Mystery Gift',
    prepaid_gift_subtitle: 'Included complimentary with all prepaid orders',
    online_payment_enabled: true,
    partial_cod_enabled: true,
    partial_advance: 49,
    cod_fee: 0,
    cod_available: false,
    checkout_banner_text: 'GET A FREE ZIRCON BRACELET WORTH ₹399 WHEN YOU PAY ONLINE',
    exit_intent_enabled: true,
    exit_intent_title: 'Wait! Are you sure you want to exit?',
    exit_intent_message: 'High-demand handcrafted pieces in your bag might sell out before your next visit.',
    testimonial_quote: '',
    testimonial_author: 'Ananya Sharma, Verified Buyer • New Delhi',
  });

  // Contact & Address Fields
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [deliveryEta, setDeliveryEta] = useState('3–4 Days');

  // Modal / Drawer to Change Delivery Address
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressNudge, setAddressNudge] = useState(false);
  const [addressErrors, setAddressErrors] = useState({});
  const [addressModalError, setAddressModalError] = useState(null);
  const addressSectionRef = useRef(null);
  const addressNudgeTimer = useRef(null);
  const nameInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const addressLine1InputRef = useRef(null);
  const pincodeInputRef = useRef(null);
  const cityInputRef = useRef(null);
  const stateInputRef = useRef(null);

  // OTP State
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(25);
  const [otpResent, setOtpResent] = useState(false);
  const [otpChallengeId, setOtpChallengeId] = useState('');
  const [isLiveSms, setIsLiveSms] = useState(false);
  const [otpInfoMsg, setOtpInfoMsg] = useState(null);
  const otpInputs = useRef([]);

  // UI Toggles & Modals
  const [orderSummaryOpen, setOrderSummaryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [showExitIntent, setShowExitIntent] = useState(false);
  const [checkoutToast, setCheckoutToast] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [showAllCoupons, setShowAllCoupons] = useState(false);

  // Payment Selection: 'full_prepaid' | 'partial' | 'cod'
  const [paymentType, setPaymentType] = useState(initialPaymentType || 'full_prepaid');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    initialPaymentType === 'partial' ? 'partial_cod' : initialPaymentType === 'cod' ? 'cod' : 'upi'
  );
  const [selectedUpiApp, setSelectedUpiApp] = useState('google_pay');
  const [showUpiInput, setShowUpiInput] = useState(false);
  const [upiIdInput, setUpiIdInput] = useState('');

  useEffect(() => {
    if (!checkoutToast) return;
    const timer = setTimeout(() => setCheckoutToast(''), 2400);
    return () => clearTimeout(timer);
  }, [checkoutToast]);


  // Server Calculation & Submission States
  const [calcData, setCalcData] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  // Coupon Action Handlers
  const handleApplyCoupon = (code) => {
    const codeToApply = String(code).trim().toUpperCase();
    setCouponInput(codeToApply);
    setCouponCode(codeToApply);
    setCouponApplied(true);
    setCouponError('');
  };

  const handleRemoveCoupon = () => {
    setCouponApplied(false);
    setCouponInput('');
    setCouponError('');
  };

  // Load available promotional coupons for direct 1-click application
  useEffect(() => {
    if (isOpen) {
      apiService.getAvailableCoupons().then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setAvailableCoupons(list);
        }
      });
    }
  }, [isOpen]);

  // Synchronize available coupons with real-time checkout calculation response
  useEffect(() => {
    if (calcData?.available_coupons && Array.isArray(calcData.available_coupons) && calcData.available_coupons.length > 0) {
      setAvailableCoupons(calcData.available_coupons);
    }
  }, [calcData?.available_coupons]);

  // Sync initialPaymentType whenever modal opens or initialPaymentType prop changes
  useEffect(() => {
    if (isOpen) {
      if (initialPaymentType === 'partial') {
        setPaymentType('partial');
        setSelectedPaymentMethod('partial_cod');
      } else if (initialPaymentType === 'cod') {
        setPaymentType('cod');
        setSelectedPaymentMethod('cod');
      } else {
        setPaymentType('full_prepaid');
        setSelectedPaymentMethod('upi');
      }
    }
  }, [isOpen, initialPaymentType]);

  // Auto-fallback payment selection if currently selected method is disabled by admin
  useEffect(() => {
    const isOnlineOk = paymentSettings.online_payment_enabled !== false && calcData?.payment_splits?.full_prepaid?.enabled !== false;
    const isPartialOk = !!paymentSettings.partial_cod_enabled && calcData?.payment_splits?.partial?.enabled !== false;
    const isCodOk = !!paymentSettings.cod_available && calcData?.payment_splits?.cod?.enabled !== false;

    if (paymentType === 'full_prepaid' && !isOnlineOk) {
      if (isPartialOk) setPaymentType('partial');
      else if (isCodOk) setPaymentType('cod');
    } else if (paymentType === 'partial' && !isPartialOk) {
      if (isOnlineOk) setPaymentType('full_prepaid');
      else if (isCodOk) setPaymentType('cod');
    } else if (paymentType === 'cod' && !isCodOk) {
      if (isOnlineOk) setPaymentType('full_prepaid');
      else if (isPartialOk) setPaymentType('partial');
    }
  }, [paymentSettings.online_payment_enabled, paymentSettings.partial_cod_enabled, paymentSettings.cod_available, calcData?.payment_splits, paymentType]);

  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState('');
  const [settingsRetry, setSettingsRetry] = useState(0);

  // Choose the provider from fresh server settings on every checkout opening.
  useEffect(() => {
    if (!isOpen) { setSettingsLoading(true); return; }
    let cancelled = false;
    let loadingTimer;
    const loadingStarted = performance.now();
    setSettingsLoading(true);
    setSettingsError('');
    apiService.getPaymentSettings({ requireFresh: true }).then((s) => {
      if (!cancelled) setPaymentSettings((prev) => ({ ...prev, ...s }));
    }).catch((err) => { if (!cancelled) setSettingsError(err.message); })
      .finally(() => {
        if (cancelled) return;
        // Keep the branded introduction readable without delaying slower requests further.
        loadingTimer = window.setTimeout(() => {
          if (!cancelled) setSettingsLoading(false);
        }, Math.max(0, 2600 - (performance.now() - loadingStarted)));
      });
    return () => { cancelled = true; window.clearTimeout(loadingTimer); };
  }, [isOpen, settingsRetry]);

  // 2. Start each checkout with an empty delivery address.
  useEffect(() => {
    if (!isOpen) {
      window.clearTimeout(addressNudgeTimer.current);
      setAddressNudge(false);
      setStep('details_payment');
      setShowExitIntent(false);
      setCheckoutToast('');
      setIsAddressModalOpen(false);
      return;
    }

    setName(user?.name || '');
    setEmail(user?.email || '');
    setPhone(user?.phone ? user.phone.replace(/\D/g, '').slice(-10) : '');
    setAddressLine1('');
    setAddressLine2('');
    setCity('');
    setState('');
    setPincode('');
    try { localStorage.removeItem('valerie_saved_checkout_address'); } catch (e) {}

  }, [user, isOpen]);

  // Meta Pixel Manual Advanced Matching for Checkout
  useEffect(() => {
    if (isOpen && (email || phone)) {
      initPixelWithMatching({
        name,
        email,
        phone,
        addressLine1,
        addressLine2,
        city,
        state,
        pincode,
      });
    }
  }, [isOpen, email, phone, city, state, pincode]);

  // InitiateCheckout tracking
  const hasTrackedCheckout = useRef(false);
  useEffect(() => {
    if (isOpen && cartItems.length > 0 && !hasTrackedCheckout.current) {
      hasTrackedCheckout.current = true;
      const total = calcData?.final_total || cartItems.reduce((acc, i) => acc + (Number(i.price) * (i.quantity || 1)), 0);
      trackGABeginCheckout(cartItems, total);
    }
    if (!isOpen) {
      hasTrackedCheckout.current = false;
    }
  }, [isOpen, cartItems.length, calcData?.final_total]);

  // Purchase conversion tracking
  const hasTrackedPurchase = useRef(false);
  useEffect(() => {
    if (step === 'confirmed' && placedOrder && !hasTrackedPurchase.current) {
      hasTrackedPurchase.current = true;
      trackGAPurchase({
        orderId: placedOrder.order_number || placedOrder.id,
        totalAmount: Number(placedOrder.total || calcData?.final_total || 0),
        items: cartItems,
      });
    }
    if (step !== 'confirmed') {
      hasTrackedPurchase.current = false;
    }
  }, [step, placedOrder, calcData?.final_total]);

  // 3. OTP Countdown Timer
  useEffect(() => {
    let interval = null;
    if (step === 'otp' && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, otpTimer]);

  // 4. Server-Side Price & Payment Split Recalculation
  useEffect(() => {
    if (!isOpen || cartItems.length === 0) return;

    let isMounted = true;
    async function fetchCalculations() {
      setIsCalculating(true);
      setCalcError(null);
      try {
        const formattedItems = cartItems.map((item) => ({
          id: item.productId || item.bundleId || item.id,
          variantId: item.variantId || null,
          bundleId: item.bundleId || null,
          isBundle: item.isBundle || false,
          quantity: item.quantity,
          gift_wrap: !!item.giftWrap,
        }));

        const result = await apiService.calculateCheckout({
          items: formattedItems,
          couponCode: couponApplied ? couponCode : '',
        });

        if (isMounted) {
          setCalcData(result);
          if (couponApplied) {
            if (result?.coupon_error) {
              setCouponError(result.coupon_error);
              setCouponApplied(false);
            } else if (result?.applied_coupon) {
              setCouponError('');
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          if (cartItems.some(item => item.giftWrap)) {
            setCalcError('We could not confirm the gift packaging price. Please reopen checkout to try again.');
            setCalcData(null);
            return;
          }
          // Client-side fallback calculation if offline
          const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
          let disc = 0;
          if (couponApplied) {
            const foundC = (availableCoupons || []).find(
              (c) => String(c.code).toUpperCase() === String(couponCode).toUpperCase()
            );
            if (foundC && subtotal >= (Number(foundC.min_order_amount) || 0)) {
              if (foundC.discount_type === 'percentage') {
                disc = (subtotal * Number(foundC.discount_value)) / 100;
                if (foundC.max_discount_amount) disc = Math.min(disc, Number(foundC.max_discount_amount));
              } else {
                disc = Number(foundC.discount_value);
              }
              disc = Math.min(disc, subtotal);
            } else if (calcData?.applied_coupon?.amount_saved) {
              disc = Number(calcData.applied_coupon.amount_saved);
            }
          }
          const finalTot = Math.max(0, subtotal - disc);
          const maxPrepDisc = Number(paymentSettings.prepaid_discount ?? 50);
          const prepDisc = finalTot > 1 ? Math.min(maxPrepDisc, finalTot - 1) : 0;
          const prepaidDueNow = finalTot > 0 ? Math.max(1, finalTot - prepDisc) : 0;
          const totalItemQty = cartItems.reduce((acc, item) => acc + (Number(item.quantity) || 1), 0);
          const advanceConf = Number(paymentSettings.partial_advance ?? 49) * Math.max(1, totalItemQty);
          const partialDeposit = finalTot > 0 ? Math.min(advanceConf, finalTot) : 0;
          const partialBalance = Math.max(0, finalTot - partialDeposit);
          const codShipping = finalTot >= 999 ? 0 : 99;
          const codFee = Number(paymentSettings.cod_fee ?? 0);
          setCalcData({
            subtotal,
            total_mrp: cartItems.reduce((acc, item) => acc + (item.mrp || Math.round(item.price * 1.5)) * item.quantity, 0),
            discount_amount: disc,
            final_total: finalTot,
            is_free_shipping: true,
            shipping_fee: 0,
            cod_shipping_fee: codShipping,
            applied_coupon: couponApplied ? { code: couponCode, amount_saved: disc } : null,
            payment_splits: {
              full_prepaid: {
                title: 'Prepaid (UPI / Cards / NetBanking)',
                badge: prepDisc > 0 ? `₹${prepDisc} OFF because of Prepaid Order` : 'Free Delivery Included',
                incentive_discount: prepDisc,
                shipping_fee: 0,
                amount_due_now: prepaidDueNow,
                amount_due_on_delivery: 0,
              },
              partial: {
                enabled: paymentSettings.partial_cod_enabled,
                title: 'Partial COD (Smart Split)',
                badge: totalItemQty > 1
                  ? `Pay ₹${partialDeposit} Deposit Now (₹${Number(paymentSettings.partial_advance ?? 49)} × ${totalItemQty} items) • Rest on Delivery`
                  : `Pay ₹${partialDeposit} Deposit Now • Rest on Delivery (Prepaid discount not applicable)`,
                incentive_discount: 0,
                shipping_fee: 0,
                amount_due_now: partialDeposit,
                amount_due_on_delivery: partialBalance,
              },
              cod: {
                enabled: paymentSettings.cod_available,
                title: 'Cash on Delivery (Full COD)',
                badge: codShipping > 0 ? `₹${codShipping} Delivery Fee` : (codFee > 0 ? `₹${codFee} COD Fee` : 'Pay Full Cash at Doorstep'),
                shipping_fee: codShipping,
                amount_due_now: 0,
                amount_due_on_delivery: finalTot + codShipping + codFee,
              },
            },
          });
        }
      } finally {
        if (isMounted) setIsCalculating(false);
      }
    }

    fetchCalculations();
    return () => {
      isMounted = false;
    };
  }, [isOpen, cartItems, couponApplied, couponCode, paymentSettings]);

  // 5. Auto Pincode Directory Resolver
  const handlePincodeChange = (pin) => {
    const clean = pin.replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    if (clean.length >= 3) {
      const prefix = clean.substring(0, 3);
      if (PINCODE_MAP[prefix]) {
        setCity(PINCODE_MAP[prefix].city);
        setState(PINCODE_MAP[prefix].state);
        setDeliveryEta(PINCODE_MAP[prefix].days);
      }
    }
  };

  // Reusable comprehensive address validation
  const validateAddress = () => {
    const cleanP = (phone || '').replace(/\D/g, '').slice(-10);
    const errs = {};
    if (!name || !name.trim()) {
      errs.name = 'Full name is required';
    }
    if (!cleanP || cleanP.length !== 10) {
      errs.phone = 'Valid 10-digit mobile number is required';
    }
    if (!email || !email.trim() || !email.includes('@') || !email.includes('.')) {
      errs.email = 'Valid email is required (for invoice & tracking updates)';
    }
    if (!addressLine1 || !addressLine1.trim()) {
      errs.addressLine1 = 'Flat, house no., or building name is required';
    }
    const cleanPin = (pincode || '').replace(/\D/g, '').slice(0, 6);
    if (!cleanPin || cleanPin.length !== 6) {
      errs.pincode = 'Valid 6-digit pincode is required';
    }
    if (!city || !city.trim()) {
      errs.city = 'City is required';
    }
    if (!state || !state.trim()) {
      errs.state = 'State is required';
    }
    return errs;
  };

  // Auto-focus and scroll to the first invalid field
  const focusFirstAddressError = (errs) => {
    setTimeout(() => {
      if (errs.name && nameInputRef.current) {
        nameInputRef.current.focus();
        nameInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errs.phone && phoneInputRef.current) {
        phoneInputRef.current.focus();
        phoneInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errs.email && emailInputRef.current) {
        emailInputRef.current.focus();
        emailInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errs.addressLine1 && addressLine1InputRef.current) {
        addressLine1InputRef.current.focus();
        addressLine1InputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errs.pincode && pincodeInputRef.current) {
        pincodeInputRef.current.focus();
        pincodeInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errs.city && cityInputRef.current) {
        cityInputRef.current.focus();
        cityInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errs.state && stateInputRef.current) {
        stateInputRef.current.focus();
        stateInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const openAddressEditor = () => {
    window.clearTimeout(addressNudgeTimer.current);
    setAddressNudge(false);
    setAddressErrors({});
    setAddressModalError(null);
    setIsAddressModalOpen(true);
  };

  // Save address from slide-up drawer
  const handleSaveAddress = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const errs = validateAddress();
    if (Object.keys(errs).length > 0) {
      setAddressErrors(errs);
      setAddressModalError('Please fill in the required fields highlighted in red below.');
      focusFirstAddressError(errs);
      return;
    }

    const cleanP = phone.replace(/\D/g, '').slice(-10);

    // Update Meta Pixel with customer address & contact details
    initPixelWithMatching({
      name: name.trim(),
      email: email.trim(),
      phone: cleanP,
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
    });

    setAddressErrors({});
    setAddressModalError(null);
    setSubmitError(null);
    setAddressNudge(false);
    setIsAddressModalOpen(false);
  };

  // Step 1: Submit Phone Number -> Dispatch Fast2SMS OTP -> Go to OTP Verification
  const handlePhoneSubmit = async (e) => {
    if (e) e.preventDefault();
    const clean = phone.replace(/\D/g, '');
    if (clean.length !== 10) {
      setSubmitError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await apiService.sendCheckoutOtp(clean);
      setOtpChallengeId(res.challenge_id);
      setIsLiveSms(Boolean(res?.is_live_delivery));
      setOtpTimer(25);
      setOtp(['', '', '', '', '', '']);
      setStep('otp');
    } catch (err) {
      setSubmitError(err.message || 'SMS could not be delivered. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Handle OTP input & auto-advancing
  const handleOtpChange = (index, value) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = clean;
    setOtp(newOtp);

    // Auto-focus next input box
    if (clean && index < 5 && otpInputs.current[index + 1]) {
      otpInputs.current[index + 1].focus();
    }

    // Auto submit when all 6 digits entered
    const fullOtp = newOtp.join('');
    if (fullOtp.length === 6) {
      handleVerifyOtp(fullOtp);
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const newOtp = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newOtp[i] = pasted[i];
    }
    setOtp(newOtp);
    if (pasted.length === 6) {
      handleVerifyOtp(pasted);
    } else if (otpInputs.current[pasted.length]) {
      otpInputs.current[pasted.length].focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0 && otpInputs.current[index - 1]) {
      otpInputs.current[index - 1].focus();
    }
  };

  const handleVerifyOtp = async (codeToVerify) => {
    if (!codeToVerify || codeToVerify.length !== 6) {
      setSubmitError('Please enter the complete 6-digit verification code.');
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await apiService.verifyCheckoutOtp(phone, codeToVerify, otpChallengeId);
      setStep('details_payment');
    } catch (err) {
      setSubmitError(err.message || 'Invalid verification code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setOtpTimer(25);
    setOtpResent(true);
    setSubmitError(null);
    const clean = phone.replace(/\D/g, '');
    try {
      const res = await apiService.sendCheckoutOtp(clean);
      setOtpChallengeId(res.challenge_id);
      setIsLiveSms(Boolean(res?.is_live_delivery));
    } catch (e) { setSubmitError(e.message || 'Unable to resend code.'); }
    setTimeout(() => setOtpResent(false), 3500);
  };

  // Helper to dynamically load official Razorpay Checkout SDK
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayWithFastrr = async (e, preferredApp = null) => {
    e?.preventDefault();
    if (paymentSettings.checkout_engine !== 'shiprocket_fastrr') {
      return handlePlaceOrder(null, { method: 'upi', paymentType: 'full_prepaid', directUpiApp: preferredApp });
    }
    if (isSubmitting) return;
    if (cartItems.some(item => item.giftWrap)) { setSubmitError('Gift packaging requires our standard checkout. Please contact us if you need help.'); return; }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await startFastrrCheckout(cartItems, couponApplied && !couponError ? couponCode : '', e);
    } catch (err) {
      setSubmitError(err.message || 'Unable to open secure checkout. Please retry.');
    } finally { setIsSubmitting(false); }
  };

  // Step 3: Place Order via API & Gateway Engine
  const handlePlaceOrder = async (e, options = {}) => {
    if (e && e.preventDefault) e.preventDefault();
    if (settingsLoading || settingsError || isCalculating) return;
    if (calcError) { setSubmitError(calcError); return; }
    if (paymentSettings.checkout_engine === 'shiprocket_fastrr') return handlePayWithFastrr(e);

    const errs = validateAddress();
    if (Object.keys(errs).length > 0) {
      setSubmitError(null);
      setAddressErrors({});
      setAddressModalError(null);
      setAddressNudge(true);
      window.clearTimeout(addressNudgeTimer.current);
      addressNudgeTimer.current = window.setTimeout(() => {
        setIsAddressModalOpen(true);
        setAddressModalError('Add your delivery details to continue to payment.');
        setAddressNudge(false);
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500);
      addressSectionRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setAddressModalError(null);
    setAddressErrors({});

    const targetPaymentType = options.paymentType || paymentType;
    const targetMethod = options.method || selectedPaymentMethod;
    const directApp = options.directUpiApp || null;

    try {
      // Refresh Meta Advanced Matching before initiating checkout transaction
      initPixelWithMatching({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      });

      const formattedItems = cartItems.map((item) => ({
        id: item.productId || item.bundleId || item.id,
        variantId: item.variantId || null,
        bundleId: item.bundleId || null,
        isBundle: item.isBundle || false,
        quantity: item.quantity,
          gift_wrap: !!item.giftWrap,
      }));

      const payload = {
        customer_name: name.trim(),
        customer_email: email.trim() || `${phone.replace(/\D/g, '')}@valerieclient.in`,
        customer_phone: phone.trim(),
        shipping_address_line1: addressLine1.trim(),
        shipping_address_line2: addressLine2.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        payment_type: targetPaymentType,
        coupon_code: couponApplied ? couponCode : '',
        items: formattedItems,
      };

      // 1. Send Order Initiation to Backend
      const initResult = await apiService.initiateCheckout(payload, token);

      const finalOrderNumber = initResult?.order_number || `VJ-${Date.now().toString().slice(-6)}`;
      const activeSplit = calcData?.payment_splits?.[targetPaymentType];

      const orderData = {
        id: initResult?.order_id || Date.now(),
        order_number: finalOrderNumber,
        total_amount: activeSplit?.amount_due_now !== undefined ? activeSplit.amount_due_now : calcData?.final_total,
        amount_paid_upfront: activeSplit?.amount_due_now || 0,
        amount_due_on_delivery: activeSplit?.amount_due_on_delivery || 0,
        payment_type: targetPaymentType,
        payment_status: targetPaymentType === 'cod' ? 'pending' : 'paid',
        shipping_name: name.trim(),
        shipping_phone: phone.trim(),
        shipping_address_line1: addressLine1.trim(),
        shipping_city: city.trim(),
        shipping_pincode: pincode.trim(),
        created_at: new Date().toISOString(),
      };

      // Case A: 100% Cash on Delivery (Doorstep settlement)
      if (targetPaymentType === 'cod') {
        setPlacedOrder(orderData);
        clearCart();
        setIsSubmitting(false);
        if (onClose) onClose();
        if (onOrderConfirmed) {
          onOrderConfirmed(finalOrderNumber);
        } else {
          window.history.replaceState(null, '', `/order-confirmation/${finalOrderNumber}`);
          window.dispatchEvent(new Event('popstate'));
        }
        return;
      }

      // Case B: Live Razorpay Gateway Triggering
      const rzpKey = initResult?.razorpay_key_id;
      if (rzpKey && rzpKey.trim() !== '') {
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
          throw new Error('Payment gateway SDK could not be loaded. Please check your internet connection.');
        }

        if (rzpKey.startsWith('rzp_live_') && !initResult?.razorpay_order_id) {
          throw new Error('Secure Razorpay Order ID could not be generated. Please verify your Razorpay API Secret in Admin Settings.');
        }

        const dueNowInPaise = Math.round(Number(initResult.amount_payable_now || orderData.amount_paid_upfront) * 100);

        const cleanPhone = phone.replace(/\D/g, '').slice(-10);

        const rzpOptions = {
          key: rzpKey,
          amount: dueNowInPaise,
          currency: initResult.currency || 'INR',
          name: 'Valerie Jewels',
          description: targetPaymentType === 'partial'
            ? `Partial COD Advance Deposit (${finalOrderNumber})`
            : `Order ${finalOrderNumber}`,
          image: '/valerie.png',
          order_id: initResult.razorpay_order_id || undefined,
          prefill: {
            name: name.trim(),
            email: email.trim() || `${cleanPhone}@valerieclient.in`,
            contact: cleanPhone,
            ...(targetMethod === 'card' ? { method: 'card' } : {}),
            ...(targetMethod === 'netbanking' ? { method: 'netbanking' } : {}),
            ...(targetMethod === 'wallet' ? { method: 'wallet' } : {}),
            ...((targetMethod === 'upi' || targetPaymentType === 'partial') ? (upiIdInput.trim() ? { method: 'upi', vpa: upiIdInput.trim() } : { method: 'upi' }) : {}),
          },
          notes: {
            order_number: finalOrderNumber,
            payment_type: targetPaymentType,
            engine: paymentSettings.checkout_engine || 'shiprocket_fastrr',
            upi_app: directApp || selectedUpiApp,
          },
          theme: {
            color: '#8366B0',
          },
          retry: {
            enabled: true,
            max_count: 3,
          },
          handler: async (rpResponse) => {
            setStep('processing');
            try {
              await apiService.verifyPayment({
                order_number: finalOrderNumber,
                order_id: initResult.order_id,
                razorpay_payment_id: rpResponse.razorpay_payment_id,
                razorpay_order_id: rpResponse.razorpay_order_id || initResult.razorpay_order_id,
                razorpay_signature: rpResponse.razorpay_signature,
              });

              setPlacedOrder({
                ...orderData,
                payment_status: targetPaymentType === 'partial' ? 'partial_paid' : 'paid',
                transaction_id: rpResponse.razorpay_payment_id,
              });
              clearCart();
              if (onClose) onClose();
              if (onOrderConfirmed) {
                onOrderConfirmed(finalOrderNumber);
              } else {
                window.history.replaceState(null, '', `/order-confirmation/${finalOrderNumber}`);
                window.dispatchEvent(new Event('popstate'));
              }
            } catch (verErr) {
              setSubmitError(verErr.message || 'Payment confirmation failed. If debited, your order will sync automatically via webhook.');
              setStep('details_payment');
            } finally {
              setIsSubmitting(false);
            }
          },
          modal: {
            ondismiss: async () => {
              setIsSubmitting(false);
              // Check if payment was completed in UPI app before declaring failure
              try {
                const checkRes = await apiService.verifyPayment({
                  order_number: finalOrderNumber,
                  order_id: initResult.order_id,
                });
                if (checkRes?.order?.payment_status === 'paid' || checkRes?.order?.payment_status === 'partial_paid') {
                  clearCart();
                  if (onClose) onClose();
                  if (onOrderConfirmed) {
                    onOrderConfirmed(finalOrderNumber);
                  } else {
                    window.history.replaceState(null, '', `/order-confirmation/${finalOrderNumber}`);
                    window.dispatchEvent(new Event('popstate'));
                  }
                  return;
                }
              } catch (_) {}

              try {
                apiService.reportPaymentFailed({
                  order_number: finalOrderNumber,
                  reason: 'Customer closed payment window without completing transaction',
                }).catch(() => {});
              } catch (_) {}
              if (onClose) onClose();
              if (onOrderFailed) {
                onOrderFailed(finalOrderNumber, 'Customer closed payment window without completing transaction');
              } else {
                window.history.replaceState(null, '', `/order-failed/${finalOrderNumber}`);
                window.dispatchEvent(new Event('popstate'));
              }
            },
            backdropclose: false,
            escape: true,
          },
        };

        const rzpInstance = new window.Razorpay(rzpOptions);
        rzpInstance.on('payment.failed', (failResp) => {
          setIsSubmitting(false);
          const desc = failResp.error?.description || 'Payment was cancelled or unsuccessful. Please try again.';
          setSubmitError(desc);
          try {
            apiService.reportPaymentFailed({
              order_number: finalOrderNumber,
              reason: desc,
            }).catch(() => {});
          } catch (_) {}
          if (onClose) onClose();
          if (onOrderFailed) {
            onOrderFailed(finalOrderNumber, desc);
          } else {
            window.history.replaceState(null, '', `/order-failed/${finalOrderNumber}`);
            window.dispatchEvent(new Event('popstate'));
          }
        });
        rzpInstance.open();
        return;
      }

      // Case C: Sandbox Mode Simulation (when testing before live credentials are entered)
      setPlacedOrder(orderData);
      setStep('processing');

      setTimeout(async () => {
        try {
          await apiService.verifyPayment({
            order_number: finalOrderNumber,
            order_id: initResult?.order_id,
            simulate_success: true,
          }).catch(() => {});
        } catch (e) {}

        clearCart();
        setIsSubmitting(false);
        if (onClose) onClose();
        if (onOrderConfirmed) {
          onOrderConfirmed(finalOrderNumber);
        } else {
          window.history.replaceState(null, '', `/order-confirmation/${finalOrderNumber}`);
          window.dispatchEvent(new Event('popstate'));
        }
      }, 1400);

    } catch (err) {
      setSubmitError(err.message || 'Payment initiation failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleAttemptClose = () => {
    if (step === 'details_payment') {
      if (paymentSettings.exit_intent_enabled) {
        setShowExitIntent(true);
      } else {
        onClose();
      }
    } else if (step === 'otp') {
      setStep('phone');
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  const totalItemsCount = (cartItems || []).reduce((acc, i) => acc + (Number(i?.quantity) || 1), 0);

  // Exact Order Calculations & Payment Splits
  const totalMrp = Number(
    calcData?.total_mrp ||
    (cartItems || []).reduce((acc, item) => acc + (Number(item?.mrp) || Math.round((Number(item?.price) || 0) * 1.5)) * (Number(item?.quantity) || 1), 0)
  ) || 0;
  const subtotal = Number(
    calcData?.subtotal ||
    (cartItems || []).reduce((acc, item) => acc + (Number(item?.price) || 0) * (Number(item?.quantity) || 1), 0)
  ) || 0;
  const finalTotal = Number(calcData?.final_total !== undefined ? calcData.final_total : subtotal) || 0;

  const prepaidSplit = calcData?.payment_splits?.full_prepaid;
  const partialSplit = calcData?.payment_splits?.partial;
  const codSplit     = calcData?.payment_splits?.cod;

  const maxPrepaidDiscount = Number(paymentSettings?.prepaid_discount ?? 50) || 50;
  const prepaidDiscount = Number(
    prepaidSplit?.incentive_discount !== undefined
      ? prepaidSplit.incentive_discount
      : (finalTotal > 1 ? Math.min(maxPrepaidDiscount, finalTotal - 1) : 0)
  ) || 0;

  const prepaidAmountDue = Number(
    prepaidSplit?.amount_due_now !== undefined
      ? prepaidSplit.amount_due_now
      : (finalTotal > 0 ? Math.max(1, finalTotal - prepaidDiscount) : 0)
  ) || 0;

  const totalItemCount = totalItemsCount;
  const advancePerItem = Number(paymentSettings?.partial_advance ?? 49) || 49;
  const configuredPartialAdvance = advancePerItem * Math.max(1, totalItemCount);
  const partialDeposit = Number(
    partialSplit?.amount_due_now !== undefined
      ? partialSplit.amount_due_now
      : (finalTotal > 0 ? Math.min(configuredPartialAdvance, finalTotal) : 0)
  ) || 0;
  const partialBalance = Number(
    partialSplit?.amount_due_on_delivery !== undefined
      ? partialSplit.amount_due_on_delivery
      : Math.max(0, finalTotal - partialDeposit)
  ) || 0;

  const codTotal = Number(
    codSplit?.amount_due_on_delivery !== undefined
      ? codSplit.amount_due_on_delivery
      : (finalTotal + (finalTotal >= 999 ? 0 : 99) + Number(paymentSettings?.cod_fee ?? 0))
  ) || 0;

  const dueNow = Number(
    paymentType === 'partial'
      ? partialDeposit
      : paymentType === 'cod'
      ? 0
      : prepaidAmountDue
  ) || 0;

  const dueOnDelivery = Number(
    paymentType === 'partial'
      ? partialBalance
      : paymentType === 'cod'
      ? codTotal
      : 0
  ) || 0;



  const isPrepaid = paymentType === 'full_prepaid';
  const orderTotal = dueNow + dueOnDelivery;
  const summaryItemCount = totalItemsCount + (isPrepaid ? 1 : 0);
  const money = (amount) => Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const onlineEnabled = paymentSettings.online_payment_enabled !== false && prepaidSplit?.enabled !== false;

  const renderCouponSection = () => {
    const firstApplicableCoupon = availableCoupons.find(
      (c) => c?.is_applicable !== false && subtotal >= (Number(c?.min_order_amount) || 0)
    );
    const suggestedPromoCode = firstApplicableCoupon?.code || availableCoupons[0]?.code || activePromoCode;
    return (
      <section id="checkout-coupon-card" className="bg-white border border-[#E2DCEB] rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-2 border border-[#E2DCEB] rounded-xl px-3 h-10 bg-[#FAFAFC] focus-within:border-[#72549B]">
            <span className="text-[#137333] font-bold text-sm">%</span>
            <input aria-label="Coupon code" type="text" value={couponInput} onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); if (couponError) setCouponError(''); }} placeholder={`ENTER COUPON CODE (E.G. ${suggestedPromoCode})`} className="w-full min-w-0 bg-transparent text-[11.5px] font-medium text-[#1F1235] placeholder-[#9B93A8] focus:outline-none uppercase" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (couponApplied) return handleRemoveCoupon();
              const targetCode = couponInput.trim() || firstApplicableCoupon?.code || '';
              if (!targetCode) { setCouponError('Please enter a coupon code.'); return; }
              handleApplyCoupon(targetCode);
            }}
            className="h-10 px-4 rounded-xl bg-[#72549B] hover:bg-[#5F4385] active:scale-[0.98] text-white text-xs font-bold transition"
          >
            {couponApplied ? 'Remove' : 'Apply'}
          </button>
        </div>
        {couponError && <p role="alert" className="text-[11px] text-[#D93025]">{couponError}</p>}
        {couponApplied && calcData?.applied_coupon && <p role="status" className="text-[11px] text-[#137333]">Coupon {calcData.applied_coupon.code} applied: ₹{money(calcData.applied_coupon.amount_saved)} off</p>}
        {availableCoupons.length > 0 && (
          <>
            <button type="button" aria-expanded={showAllCoupons} onClick={() => setShowAllCoupons(open => !open)} className="w-full flex items-center gap-1.5 text-xs font-semibold text-[#3C334B]">
              <Tag className="w-3.5 h-3.5 text-[#72549B]" />
              <span>Available Offers &amp; Coupons</span>
              <span className="text-[#8D849B] font-medium">{availableCoupons.length}</span>
              <ChevronRight aria-hidden="true" className={`ml-auto w-4 h-4 transition-transform motion-reduce:transition-none ${showAllCoupons ? 'rotate-90' : ''}`} />
            </button>
            <div className={`checkout-option-expand ${showAllCoupons ? 'is-expanded' : ''}`} inert={!showAllCoupons} aria-hidden={!showAllCoupons}>
              <div className="checkout-option-expand-inner">
                <div className="space-y-3">
            {availableCoupons.map((coupon) => {
              const applied = couponApplied && (calcData?.applied_coupon?.code === coupon.code || couponCode === coupon.code);
              const minOrder = Number(coupon.min_order_amount) || 0;
              const applicable = subtotal >= minOrder;
              let saving = Number(coupon.potential_savings) || (coupon.discount_type === 'percentage' ? subtotal * Number(coupon.discount_value) / 100 : Number(coupon.discount_value));
              if (coupon.discount_type === 'percentage' && coupon.max_discount_amount) saving = Math.min(saving, Number(coupon.max_discount_amount));
              saving = Math.min(subtotal, Math.round(saving));
              return (
                <div key={coupon.code || coupon.id} className="border border-dashed border-[#D3C8E4] rounded-xl p-3 flex items-center justify-between gap-2 bg-[#FCFAFF]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-[#EFE7FA] border border-[#DDD0F2] text-[#72549B] text-[11px] font-extrabold tracking-wide">{coupon.code}</span>
                      <span className="text-xs font-bold text-[#1F1235]">{coupon.title || (coupon.discount_type === 'percentage' ? `${coupon.discount_value}% OFF` : `₹${coupon.discount_value} FLAT OFF`)}</span>
                    </div>
                    <p className="text-[11px] text-[#736A82]">{coupon.description || (coupon.discount_type === 'percentage' ? `Get ${coupon.discount_value}% off on your order` : `Flat ₹${coupon.discount_value} discount on your order`)}</p>
                    <p className={`text-[11px] font-semibold ${applicable ? 'text-[#137333]' : 'text-amber-700'}`}>{applicable ? `Save ₹${saving} on this order` : `Add ₹${Math.ceil(minOrder - subtotal)} more to unlock (Min order ₹${minOrder})`}</p>
                  </div>
                  <button type="button" disabled={!applicable && !applied} onClick={() => applied ? handleRemoveCoupon() : handleApplyCoupon(coupon.code)} aria-label={applied ? `Remove coupon ${coupon.code}` : `Apply coupon ${coupon.code}`} className={`shrink-0 px-3.5 py-1.5 rounded-lg border text-xs font-bold transition disabled:opacity-50 ${applied ? 'bg-[#E6F4EA] text-[#137333] border-[#C6E7CF]' : 'border-[#E2DCEB] bg-white hover:bg-[#F7F5FA] text-[#72549B]'}`}>{applied ? 'Applied ✓' : 'Apply'}</button>
                </div>
              );
            })}
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    );
  };

  if (settingsLoading || settingsError) {
    return <div role="dialog" aria-modal="true" aria-label="Secure checkout" className="checkout-loading-overlay fixed inset-0 z-50 flex items-center justify-center p-6">
      <button type="button" onClick={onClose} aria-label="Close checkout" className="absolute right-5 top-5 p-3 text-[#726A7E] hover:text-[#26153D] rounded-full focus-visible:outline focus-visible:outline-2"><X className="w-5 h-5" /></button>
      <div className="checkout-loading-content w-full max-w-xs text-center">
        <img src={valerieLogo} alt="VALERIÉ" className="h-7 w-auto max-w-full object-contain mx-auto" />
        {settingsLoading && <div className="checkout-loading-track" aria-hidden="true"><span /></div>}
        <div role="status" aria-live="polite">
          <h2 className="mt-3 text-xs font-normal tracking-wide text-[#665A70]">{settingsLoading ? 'Opening your checkout' : 'Unable to open checkout'}</h2>
        </div>
        {settingsError && <p role="alert" className="mt-4 text-sm text-red-700">{settingsError}</p>}
        {!settingsLoading && <button className="mt-5 bg-[#72549B] text-white px-8 py-3 rounded-lg" onClick={() => setSettingsRetry(n => n + 1)}>Retry</button>}
        <button type="button" onClick={onClose} className="mt-5 p-2 text-[11px] text-[#726A7E] underline underline-offset-4 hover:text-[#26153D]">Back to bag</button>
      </div>
    </div>;
  }

  if (paymentSettings.checkout_engine === 'shiprocket_fastrr') {
    return (
      <div role="dialog" aria-modal="true" aria-label="Secure 1-Click Fastrr Checkout" className="checkout-surface fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 font-sans text-[#1A1623]">
        <div className="bg-[#F7F5FA] border border-[#E2DCEB] rounded-3xl max-w-[412px] w-full max-h-[90dvh] overflow-y-auto shadow-2xl flex flex-col">
          <div className="bg-white border-b border-[#E2DCEB] px-4 py-3 flex items-center justify-between sticky top-0 z-10">
            <img src={valerieLogo} alt="VALERIÉ" className="h-5 w-auto object-contain" />
            <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-[#7E768A] hover:bg-[#F7F5FA]"><X className="w-5 h-5" /></button>
          </div>
          {prepaidDiscount > 0 && (
            <div className="bg-[#1F1235] text-white text-center px-3 py-2 text-[10.5px] font-bold tracking-[0.04em] uppercase">
              PREPAID ORDERS = ₹{prepaidDiscount} OFF + FREE LUXURY GIFT + PRIORITY SHIPPING
            </div>
          )}
          <div className="p-4 space-y-3">
            {renderCouponSection()}
            <div className="bg-white border border-[#E2DCEB] rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between text-[#6E657D]">
                <span>Bag Total ({totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'})</span>
                <span className="font-bold text-[#1F1235]">₹{money(subtotal)}</span>
              </div>
              {couponApplied && calcData?.applied_coupon && (
                <div className="flex justify-between text-[#137333] font-semibold">
                  <span>Coupon ({calcData.applied_coupon.code})</span>
                  <span>-₹{money(calcData.applied_coupon.amount_saved)}</span>
                </div>
              )}
              <div className="border-t border-[#EFEBF5] pt-2 flex justify-between items-baseline">
                <span className="font-bold text-[#1F1235]">Payable before prepaid offer</span>
                <span className="text-base font-extrabold text-[#72549B]">₹{money(finalTotal)}</span>
              </div>
              <div className="pt-1 space-y-1.5">
                {onlineEnabled && (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#E6F4EA] text-[#137333] font-semibold text-[11px]">
                    <span>UPI / Prepaid (1st Choice){prepaidDiscount > 0 ? ` • ₹${prepaidDiscount} OFF` : ''}</span>
                    <span>₹{money(prepaidAmountDue)}</span>
                  </div>
                )}
                {paymentSettings.partial_cod_enabled && (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7F5FA] border border-[#E2DCEB] text-[#3C334B] text-[11px]">
                    <span>Partial COD ({totalItemsCount > 1 ? `₹${advancePerItem} × ${totalItemsCount} items` : 'Advance'})</span>
                    <span className="font-bold">₹{money(partialDeposit)} now • ₹{money(partialBalance)} COD</span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-[#6E657D]">Next step: Verify mobile OTP &amp; choose saved address and UPI/Partial COD inside Fastrr.</p>
            </div>
            {submitError && <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">{submitError}</p>}
            <button
              type="button"
              disabled={isSubmitting || isCalculating}
              onClick={handlePayWithFastrr}
              className="w-full py-3.5 px-4 rounded-xl bg-[#72549B] hover:bg-[#5F4385] active:scale-[0.99] text-white text-xs font-extrabold tracking-wide uppercase flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {isSubmitting ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>{isSubmitting ? 'Opening Secure OTP Checkout…' : `Verify OTP & Pay • ₹${money(finalTotal)}`}</span>
            </button>
            <button type="button" onClick={onClose} className="w-full py-2 text-xs text-[#6E657D] hover:text-[#1F1235]">Back to bag</button>
          </div>
        </div>
      </div>
    );
  }
  const UPI_APPS = [
    { id: 'google_pay', name: 'Google Pay', icon: <img src={googlePayIcon} alt="" className="w-10 h-10 object-contain" /> },
    { id: 'phonepe', name: 'PhonePe', icon: <img src={phonePeIcon} alt="" className="w-10 h-10 object-contain" /> },
    { id: 'paytm', name: 'Paytm', icon: <img src={paytmIcon} alt="" className="w-10 h-10 object-contain" /> },
    { id: 'bhim', name: 'BHIM', icon: <span className="text-[10px] font-extrabold text-[#F37021] leading-5">BHIM</span> },
    { id: 'others', name: 'Others', icon: <span className="text-[10px] font-bold text-[#72549B] leading-5">+10</span> },
  ];

  const selectPaymentMethod = (method) => {
    const type = method === 'partial_cod' ? 'partial' : method === 'cod' ? 'cod' : 'full_prepaid';
    setPaymentType(type);
    setSelectedPaymentMethod(method);
  };

  const renderPaymentOption = (method, label, Icon) => {
    const isPartial = method === 'partial_cod';
    const isFullCod = method === 'cod';
    const isUpi = method === 'upi';
    const selected = isPartial ? paymentType === 'partial' : isFullCod ? paymentType === 'cod' : isPrepaid && selectedPaymentMethod === method;
    return (
      <div key={method} id={`method-${method}`} className={`p-3.5 transition-colors ${selected ? 'bg-[#FCFAFF]' : 'hover:bg-[#FAF8FD]'}`}>
        <button type="button" aria-pressed={selected} onClick={() => selectPaymentMethod(method)} className={`w-full flex justify-between gap-2 text-left ${isUpi ? 'items-start' : 'items-center'}`}>
          <div className="flex items-start gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${isPartial ? 'mt-0.5' : ''} ${isUpi ? 'mt-0.5 bg-[#EFE7FA] border-[#DDD0F2] text-[#72549B]' : 'bg-[#F7F5FA] border-[#E2DCEB] text-[#5B5269]'}`}>
              <Icon className="w-[18px] h-[18px]" strokeWidth={isUpi ? 2 : 1.9} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-[15px] text-[#1F1235] ${isFullCod ? 'font-bold' : 'font-extrabold'}`}>{label}</span>
                {isUpi && selected && <span className="px-1.5 py-0.5 rounded bg-[#EFE7FA] text-[#72549B] text-[9.5px] font-extrabold tracking-wide uppercase">Selected</span>}
                {isPartial && <span className="px-1.5 py-0.5 rounded bg-[#F1ECFA] border border-[#E1D7F2] text-[#72549B] text-[9.5px] font-bold">₹{partialDeposit} Advance</span>}
              </div>
              {isUpi ? (
                <p className="text-[11px] text-[#6E657D] mt-0.5">Flat ₹{prepaidDiscount} off for prepaid order</p>
              ) : isPartial ? (
                <p className="text-[11px] text-[#6E657D] mt-0.5">Pay ₹{money(partialDeposit)} now{Number(calcData?.gift_wrap_total) > 0 ? ` (includes ₹${money(calcData.gift_wrap_total)} gift packaging)` : ''} • Balance ₹{money(partialBalance)} on delivery</p>
              ) : isFullCod ? (
                <p className="text-[11px] text-[#6E657D] mt-0.5">Pay on delivery{finalTotal < 999 ? ' • ₹99 delivery fee' : ' • Free delivery'}</p>
              ) : (
                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded bg-[#E6F4EA] text-[#137333] text-[10px] font-semibold">% ₹{prepaidDiscount} off</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right flex flex-col">
              {!isPartial && !isFullCod && <><span className="text-[11px] text-[#9B93A8] line-through mr-1">₹{money(totalMrp)}</span>{' '}</>}
              <span className="text-[13px] font-extrabold text-[#1F1235]">₹{money(isPartial ? partialDeposit : isFullCod ? codTotal : prepaidAmountDue)}</span>
              {isPartial && <div className="text-[9px] font-bold tracking-wider text-[#8B8299] uppercase">To pay</div>}
            </div>
            <span aria-hidden="true" className={`w-5 h-5 rounded-full border flex items-center justify-center ${selected ? 'bg-[#72549B] border-[#72549B] text-white' : 'border-[#C8BFD6] bg-white'}`}>
              {selected && <Check className="w-[11px] h-[11px]" strokeWidth={3} />}
            </span>
          </div>
        </button>
        {isPartial && (
          <div className={`checkout-option-expand ${selected ? 'is-expanded' : ''}`} inert={!selected} aria-hidden={!selected}>
            <div className="checkout-option-expand-inner">
              <div className="mt-3 rounded-xl border border-[#DDCEED] bg-gradient-to-br from-[#FAF5FF] to-[#FFF5E7] p-3 flex items-center gap-3">
                <img src="/images/mystery-gift.svg" alt="Wrapped mystery gift with a gold ribbon" width="80" height="80" className="w-20 h-20 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#362047]">Don’t miss your surprise!</p>
                  <p className="mt-1 text-xs text-[#736080]">You’re losing a gift worth <strong>₹399</strong>.</p>
                  <button type="button" onClick={() => selectPaymentMethod('upi')} className="mt-2 rounded-lg bg-[#72549B] px-3 py-2 text-xs font-bold text-white">Keep my gift · Pay prepaid</button>
                </div>
              </div>
            </div>
          </div>
        )}
        {isUpi && (
          <div className={`checkout-option-expand ${selected ? 'is-expanded' : ''}`} inert={!selected} aria-hidden={!selected}>
          <div className="checkout-option-expand-inner"><div className="mt-3 space-y-2.5">
            <div className="bg-[#E6F4EA] border border-[#C6E7CF] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#137333]">
              <span className="w-4 h-4 rounded-full bg-[#137333] text-white text-[10px] font-bold flex items-center justify-center shrink-0">%</span>
              <span>₹{prepaidDiscount} OFF on prepaid order</span>
            </div>
            <div className="grid grid-cols-5 gap-2 pt-1">
              {UPI_APPS.map((app) => (
                <button key={app.id} type="button" disabled={isSubmitting} onClick={(e) => handlePayWithFastrr(e, app.id)} className="checkout-upi-app relative flex flex-col items-center justify-center h-[64px] py-1 px-1 rounded-xl border border-[#E2DCEB] bg-white hover:border-[#72549B] transition disabled:opacity-50">
                  <span className="flex h-10 shrink-0 items-center justify-center">
                    {isSubmitting && selectedUpiApp === app.id ? <span className="w-5 h-5 rounded-full border-2 border-[#137333] border-t-transparent animate-spin" /> : app.icon}
                  </span>
                  <span className="text-[9px] sm:text-[10px] leading-none whitespace-nowrap font-medium text-[#4A4256] mt-1 text-center">{app.name}</span>
                </button>
              ))}
            </div>
            <button type="button" disabled={isSubmitting} onClick={(e) => handlePayWithFastrr(e)} className="w-full py-2.5 px-3 rounded-xl bg-[#0B875B] hover:bg-[#09734D] active:scale-[0.99] text-white text-xs font-bold text-center transition disabled:opacity-50">
              Pay by UPI (Google Pay • PhonePe • Paytm)
            </button>
            <div className="text-center pt-0.5">
              {' '}
              <button type="button" onClick={() => setShowUpiInput(!showUpiInput)} className="text-[11px] font-semibold text-[#72549B] hover:underline">{showUpiInput ? 'Cancel UPI ID' : 'Add UPI ID'}</button>
              {' '}
              {showUpiInput && (
                <div className="pt-2 flex items-center gap-2">
                  <input aria-label="UPI ID" type="text" value={upiIdInput} onChange={(e) => setUpiIdInput(e.target.value)} placeholder="Enter UPI ID (e.g. mobile@upi)" className="min-w-0 flex-1 px-3 py-2 rounded-xl border border-[#E2DCEB] text-xs focus:border-[#72549B] focus:outline-none" />
                  <button type="button" disabled={isSubmitting} onClick={() => { setShowUpiInput(false); handlePlaceOrder(null, { method: 'upi', paymentType: 'full_prepaid' }); }} className="px-4 py-2 rounded-xl bg-[#72549B] text-white text-xs font-bold disabled:opacity-50">Pay</button>
                </div>
              )}
            </div>
          </div></div></div>
        )}
      </div>
    );
  };

  return (
    <div className="checkout-surface fixed inset-0 z-50 bg-white flex flex-col items-center sm:py-6 font-sans text-[#1A1623]">
      <div id="checkout-app-shell" className="relative w-full max-w-[412px] h-[100dvh] sm:h-[min(844px,calc(100dvh-48px))] bg-white sm:rounded-[28px] sm:border sm:border-[#E2DCEB] overflow-hidden flex flex-col">


        <header className="sticky top-0 z-30 bg-white border-b border-[#E2DCEB] shrink-0">
          <div className="flex items-center justify-between px-4 py-3">
            <button type="button" onClick={handleAttemptClose} aria-label="Back" className="p-1.5 rounded-lg text-[#4A4256] hover:bg-[#F7F5FA] active:scale-95 transition"><ArrowLeft className="w-5 h-5" strokeWidth={2} /></button>
            <img src={valerieLogo} alt="VALERIÉ" className="h-6 w-auto object-contain select-none" />
            {step !== 'confirmed' ? <button type="button" onClick={handleAttemptClose} aria-label="Close" className="p-1.5 rounded-lg text-[#7E768A] hover:bg-[#F7F5FA] active:scale-95 transition"><X className="w-[19px] h-[19px]" strokeWidth={1.9} /></button> : <span className="w-[31px]" />}
          </div>
          <div className="bg-[#1F1235] text-white text-center px-3 py-2 text-[10.5px] font-bold tracking-[0.04em] uppercase">Prepaid orders = ₹{prepaidDiscount} off + Free luxury gift + Priority shipping</div>
        </header>
        {submitError && <div role="alert" className="m-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shrink-0"><AlertCircle className="w-4 h-4 shrink-0" /><span>{submitError}</span></div>}

        {/* ══════════════════════════════════════════════════════════════
            SCROLLABLE BODY WRAPPER FOR ALL CHECKOUT STEPS
        ══════════════════════════════════════════════════════════════ */}
        <div id="checkout-scroll-container" className="flex-1 min-h-0 overflow-y-auto overscroll-contain">

        {/* ══════════════════════════════════════════════════════════════
            STEP 1: FULL SCREEN PHONE VERIFICATION
        ══════════════════════════════════════════════════════════════ */}
        {step === 'phone' && (
          <div className="p-4 sm:p-6 min-h-full flex flex-col justify-between animate-fade-in">
            <div className="space-y-5 pt-2">
              <div className="text-center space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Enter mobile number
                </h2>
                <p className="text-xs text-gray-500 font-light">
                  Provide your mobile number to continue with 1-click checkout
                </p>
              </div>

              <form onSubmit={handlePhoneSubmit} className="space-y-4">
                <div className="flex items-center border border-gray-300 rounded-2xl bg-white shadow-2xs overflow-hidden focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/20 transition-all">
                  <div className="flex items-center space-x-1.5 px-3.5 py-3.5 bg-gray-50 border-r border-gray-200 text-xs font-semibold text-gray-800 select-none">

                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    autoFocus
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile number"
                    className="flex-1 px-4 py-3.5 text-sm font-semibold tracking-wider text-gray-900 focus:outline-none bg-transparent placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-400 font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || phone.replace(/\D/g, '').length !== 10}
                  className="w-full py-4 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-50 text-white text-xs font-caps tracking-widest uppercase font-bold shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99]"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>CONTINUE</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

                <p className="text-xs text-center text-gray-600">You can add your delivery address before payment.</p>

              {/* Customer Testimonial Quote (Social Proof) */}
              {paymentSettings.testimonial_quote && (
              <div className="p-3.5 rounded-2xl bg-white border border-gray-200 text-center space-y-1 shadow-2xs">
                <p className="text-xs text-gray-700 italic leading-relaxed">
                  {paymentSettings.testimonial_quote}
                </p>
                <p className="text-[10.5px] text-gray-400 font-medium">
                  — {paymentSettings.testimonial_author}
                </p>
              </div>
              )}
            </div>

            {/* Trust Footer Badges */}
            <div className="pt-6 pb-2 grid grid-cols-4 gap-1 text-[9.5px] text-center text-gray-500 border-t border-gray-200/80 mt-auto">
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-brand-primary" />
                <span>PCI DSS certified</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>Secure payments</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-brand-primary" />
                <span>Assured delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1">

                <span>100% Genuine</span>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 2: FULL SCREEN OTP VERIFICATION
        ══════════════════════════════════════════════════════════════ */}
        {step === 'otp' && (
          <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between animate-fade-in">
            <div className="space-y-4 pt-2">
              <div className="text-center space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Verify phone number
                </h2>
                <div className="flex items-center justify-center space-x-1.5 text-xs text-gray-500">
                  <span>{isLiveSms ? 'Enter 6-digit code sent to' : 'Verification code for'}</span>
                  <strong className="text-gray-900 font-bold">+91 {phone}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError(null);
                      setStep('phone');
                    }}
                    className="p-1 text-brand-primary hover:underline cursor-pointer"
                    title="Change phone number"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {isLiveSms && <p role="status" className="text-center text-sm">A verification code was sent to your mobile.</p>}

              {/* 6-box OTP digits */}
              <div className="flex items-center justify-center gap-2 sm:gap-2.5 pt-2">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (otpInputs.current[idx] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    className="w-11 h-13 sm:w-12 sm:h-14 rounded-xl border-2 border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 text-center font-mono font-bold text-lg text-gray-900 outline-none bg-white transition-all shadow-2xs"
                  />
                ))}
              </div>

              {submitError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl text-center font-medium animate-fade-in">
                  {submitError}
                </div>
              )}

              {/* Verify Button */}
              <button
                type="button"
                disabled={isSubmitting || otp.join('').length !== 6}
                onClick={() => handleVerifyOtp(otp.join(''))}
                className="w-full py-4 px-4 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-caps tracking-wider uppercase font-bold shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99] disabled:opacity-50 mt-2"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span>VERIFY & CONTINUE</span>
                  </>
                )}
              </button>

              {/* Resend OTP Timer & Info */}
              <div className="text-center space-y-1.5 pt-1">
                <div className="text-xs text-gray-500">
                  {otpTimer > 0 ? (
                    <span>Didn't receive code? Resend OTP in <strong className="text-brand-primary font-mono">{otpTimer}s</strong></span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      className="text-brand-primary font-bold hover:underline cursor-pointer"
                    >
                      Resend OTP Code
                    </button>
                  )}
                </div>
                {otpResent && (
                  <p className="text-[11px] text-emerald-600 font-semibold animate-fade-in">
                    ✓ A new verification code has been dispatched.
                  </p>
                )}
              </div>
            </div>

            {/* Assurance Footer */}
            <div className="p-3 rounded-2xl bg-white border border-gray-200 text-center space-y-0.5 mt-auto shadow-2xs">
              <p className="text-xs text-gray-700 font-medium">
                We'll fill in your saved addresses automatically.
              </p>
              <p className="text-[10.5px] text-gray-400 flex items-center justify-center gap-1 font-light">
                <span>Fast2SMS Secured Verification </span>
              </p>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 3: EVERLASTING 1-CLICK CHECKOUT (Screenshots 1 & 2)
        ══════════════════════════════════════════════════════════════ */}
        {step === 'details_payment' && (
          <div className="px-3.5 pt-3.5 pb-6 space-y-3">
            <div id="checkout-gift-status" className={`border rounded-xl px-3.5 py-2.5 flex items-center justify-between transition-colors duration-200 ${isPrepaid ? 'bg-[#F3EEFA] border-[#DDD1F0]' : 'bg-[#FFF4F4] border-[#F2C6C6]'}`}>
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-lg bg-[#EFE7FA] text-[#72549B] grid place-items-center shrink-0" aria-hidden="true"><Gift className="w-6 h-6" /></span>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-xs font-bold ${isPrepaid ? 'text-[#1F1235]' : 'text-[#7A5A5A] line-through'}`}>FREE Mystery Gift {isPrepaid ? 'Added' : 'Removed'}</span>
                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${isPrepaid ? 'bg-[#E6F4EA] text-[#137333] border-[#C6E7CF]' : 'bg-white text-[#D93025] border-[#F2C6C6]'}`}>{isPrepaid ? 'Worth ₹399' : 'Prepaid Only'}</span>
                  </div>
                  <p className="text-[11px] text-[#665B78] mt-0.5">{isPrepaid ? 'Unlocked with Prepaid Order' : 'Switch back to Prepaid to claim free gift'}</p>
                </div>
              </div>
              <span className={isPrepaid ? 'text-xs font-extrabold text-[#137333]' : 'text-[11px] font-extrabold text-[#D93025]'}>{isPrepaid ? 'FREE' : 'LOST'}</span>
            </div>

            <section ref={addressSectionRef} className={`bg-white border border-[#E2DCEB] rounded-2xl px-3.5 py-2.5 space-y-1.5 transition-[border-color,box-shadow] duration-300 ${addressNudge ? 'checkout-address-nudge' : ''}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-[13px] font-bold text-[#1F1235]">Delivery details</h2>
                <button type="button" onClick={openAddressEditor} className="text-xs font-semibold text-[#72549B] hover:underline">{name && addressLine1 && phone ? 'Change' : 'Add'}</button>
              </div>
              {name && addressLine1 && phone ? (
                <div className="text-xs text-[#6E657D]">
                  <p className="font-bold text-[#1F1235]">{name} <span className="font-normal text-[#6E657D]">· +91 {phone}</span></p>
                  <p className="truncate mt-0.5" title={`${addressLine1}${addressLine2 ? `, ${addressLine2}` : ''}, ${city}, ${state}, ${pincode}`}>{addressLine1}{addressLine2 ? `, ${addressLine2}` : ''}, {city}, {state}, {pincode}</p>
                </div>
              ) : (
                <button type="button" onClick={openAddressEditor} className="w-full px-3 py-2 rounded-xl border border-dashed border-[#8E72B5] bg-[#FAF7FE] hover:bg-[#F3ECFC] text-left text-xs transition">
                  <span className="flex items-center gap-1.5 font-semibold text-[#72549B]"><MapPin className="w-3.5 h-3.5 shrink-0" />Add your delivery address <ChevronRight className="w-3.5 h-3.5 ml-auto" /></span>
                  <span className={`block mt-0.5 text-[11px] ${addressNudge ? 'font-semibold text-[#B93F4B]' : 'text-[#736A82]'}`} aria-live="polite">{addressNudge ? 'Complete delivery details to continue with payment' : 'Name, mobile number and address required before payment'}</span>
                </button>
              )}
            </section>

            <section className="pt-1 space-y-2">
              <div><h2 className="font-sans text-[15px] font-bold text-[#1F1235]">Pay via</h2><p className="text-[11.5px] text-[#6F667E]">Enjoy fast delivery on all prepaid orders.</p></div>
              <div className="bg-white border border-[#E2DCEB] rounded-2xl divide-y divide-[#EFEBF5] overflow-hidden">
                {onlineEnabled && renderPaymentOption('upi', 'UPI payment', Smartphone)}
                {paymentSettings.partial_cod_enabled && partialSplit?.enabled !== false && renderPaymentOption('partial_cod', 'Partial COD', Banknote)}
                {onlineEnabled && renderPaymentOption('card', 'Credit/Debit Card', CreditCard)}
                {onlineEnabled && renderPaymentOption('netbanking', 'Net Banking', Landmark)}
                {onlineEnabled && renderPaymentOption('wallet', 'Wallets', Wallet)}
                {paymentSettings.cod_available && codSplit?.enabled !== false && renderPaymentOption('cod', 'Cash on Delivery (Full COD)', Banknote)}
              </div>
            </section>

            {paymentSettings.gift_wrap_enabled === true && cartItems.some(item => !item.isBundle) && (
              <section className="bg-white border border-[#E2DCEB] rounded-2xl p-3.5 space-y-3" aria-labelledby="checkout-packaging-title">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="checkout-packaging-title" className="text-[13px] font-bold text-[#1F1235]">Optional gift wrapping</h2>
                  <span className="text-[11px] text-[#6E657D]">Optional</span>
                </div>
                <p className="text-xs text-[#6E657D]">Any jewellery box included with your product is already part of its price. This extra charge is only for gift wrapping.</p>
                <div className="space-y-2">
                  {cartItems.filter(item => !item.isBundle).map(item => (
                    <label key={item.key} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors duration-200 ${item.giftWrap ? 'border-[#72549B] bg-[#F7F4FB]' : 'border-[#E2DCEB] bg-white'}`}>
                      <Gift className="w-6 h-6 shrink-0 text-[#72549B]" strokeWidth={1.5} aria-hidden="true" />
                      <span className="flex-1 min-w-0 text-xs">
                        <span className="block font-semibold text-[#1F1235]">Add premium gift wrapping</span>
                        {cartItems.filter(product => !product.isBundle).length > 1 && <span className="block mt-1 text-[11px] text-[#6E657D]">For: {item.name}{item.variantTitle ? ` — ${item.variantTitle}` : ''}</span>}
                        <span className="block mt-1 text-[#72549B]">+₹{money(Number(paymentSettings.gift_wrap_price ?? 249) * item.quantity)}{item.quantity > 1 ? ` for ${item.quantity} units` : ''}</span>
                      </span>
                      <input type="checkbox" checked={!!item.giftWrap} disabled={isSubmitting || settingsLoading} onChange={event => {
                        setIsCalculating(true);
                        setSubmitError(null);
                        setGiftPackaging(item.key, event.target.checked, Number(paymentSettings.gift_wrap_price ?? 249));
                      }} aria-label={`Add premium gift wrapping for ${item.name}`} className="w-5 h-5 shrink-0 accent-[#72549B] cursor-pointer disabled:cursor-wait" />
                    </label>
                  ))}
                </div>
                <p role="status" className="text-[11px] text-[#6E657D]">{isCalculating ? 'Updating your total…' : calcError ? calcError : paymentType === 'partial' ? 'Selected packaging is included in the advance payment.' : 'Your total includes any selected gift packaging.'}</p>
              </section>
            )}

            {renderCouponSection()}

            <section className="bg-white border border-[#E2DCEB] rounded-2xl overflow-hidden">
              <button type="button" onClick={() => setAccountOpen(!accountOpen)} aria-expanded={accountOpen} className="w-full px-3.5 py-3 flex items-center justify-between">
                <span className="flex items-center gap-2.5"><span className="w-7 h-7 rounded-lg bg-[#F7F5FA] border border-[#E2DCEB] flex items-center justify-center text-[#5B5269]"><User className="w-3.5 h-3.5" /></span><span className="text-xs font-bold text-[#1F1235]">Account</span></span>
                <span className="flex items-center gap-1.5 text-xs text-[#7E758D] font-medium"><span>+91 {phone}</span><ChevronDown className={`w-3.5 h-3.5 ${accountOpen ? 'rotate-180' : ''}`} /></span>
              </button>
              {accountOpen && <div className="border-t border-[#EFEBF5] px-3.5 py-3 space-y-1 text-xs text-[#6E657D]"><p>{name || 'Guest'}</p><p>+91 {phone}</p>{email && <p>{email}</p>}</div>}
            </section>

            <section className="bg-white border border-[#E2DCEB] rounded-2xl overflow-hidden">
              <button type="button" onClick={() => setOrderSummaryOpen(!orderSummaryOpen)} aria-expanded={orderSummaryOpen} className="w-full px-3.5 py-3 flex items-center justify-between text-left">
                <span className="flex items-center gap-1.5"><span className="text-xs font-bold text-[#1F1235]">Order summary ({summaryItemCount} {summaryItemCount === 1 ? 'item' : 'items'})</span><ChevronDown className={`w-3.5 h-3.5 text-[#5B5269] transition-transform duration-200 ${orderSummaryOpen ? 'rotate-180' : ''}`} /></span>
                <span className="text-xs font-extrabold text-[#72549B]">₹{money(orderTotal)}</span>
              </button>
              {orderSummaryOpen && (
                <div className="border-t border-[#EFEBF5] px-3.5 py-3 space-y-2.5 bg-[#FCFBFE]">
                  {cartItems.map((item) => <div key={item.key || item.id} className="flex items-center justify-between gap-3 text-xs"><span className="text-[#3C334B] font-medium">{item.name}{item.quantity > 1 ? ` × ${item.quantity}` : ''}{item.variantTitle ? ` — ${item.variantTitle}` : ''}</span><span className="font-bold text-[#1F1235] shrink-0">₹{money(item.price * item.quantity)}</span></div>)}
                  {Number(calcData?.gift_wrap_total) > 0 && <div className="flex justify-between text-xs text-brand-primary"><span>Gift packaging{paymentType === 'partial' ? ' (included in advance)' : ''}</span><span>₹{money(calcData.gift_wrap_total)}</span></div>}
                  {isPrepaid && <div className="flex items-center justify-between gap-2 text-xs"><span className="text-[#72549B] font-semibold">Mystery Gift</span><span className="font-bold text-[#137333] shrink-0">FREE <span className="line-through text-[#9B93A8] font-normal">₹399</span></span></div>}
                  {isPrepaid && prepaidDiscount > 0 && <div className="flex items-center justify-between text-xs text-[#137333]"><span>Prepaid Instant Discount</span><span className="font-bold">-₹{money(prepaidDiscount)}</span></div>}
                  {couponApplied && calcData?.applied_coupon && <div className="flex items-center justify-between text-xs text-[#137333]"><span>Coupon ({calcData.applied_coupon.code})</span><span className="font-bold">-₹{money(calcData.applied_coupon.amount_saved)}</span></div>}
                  {paymentType === 'cod' && codTotal > finalTotal && <div className="flex items-center justify-between text-xs text-[#6E657D]"><span>COD &amp; delivery fees</span><span>₹{money(codTotal - finalTotal)}</span></div>}
                  <div className="border-t border-[#E2DCEB] pt-2 flex items-center justify-between text-xs font-extrabold text-[#1F1235]"><span>Total Payable</span><span>₹{money(orderTotal)}</span></div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 4: ORDER PROCESSING ANIMATION
        ══════════════════════════════════════════════════════════════ */}
        {step === 'processing' && (
          <div className="flex-1 p-8 flex flex-col items-center justify-center space-y-5 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center text-brand-primary relative shadow-md">

              <div className="absolute inset-0 rounded-full border-3 border-brand-primary border-t-transparent animate-spin"></div>
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-gray-900">
                Confirming your order...
              </h3>
              <p className="text-xs text-gray-500 font-light">
                Securing your handcrafted pieces and allocating priority delivery.
              </p>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STEP 5: ORDER CONFIRMED RECEIPT & TRACKING
        ══════════════════════════════════════════════════════════════ */}
        {step === 'confirmed' && placedOrder && (
          <div className="p-5 sm:p-6 space-y-5 text-center animate-fade-in flex-1 flex flex-col justify-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-md">
              <Check className="w-8 h-8 stroke-[2.5]" />
            </div>

            <div className="space-y-1">
              <span className="px-3 py-0.5 rounded-full text-[10px] font-caps uppercase tracking-wider font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block">
                Order Successfully Placed
              </span>
              <h2 className="text-xl font-editorial font-bold text-gray-900">
                Thank You, {placedOrder.shipping_name || name}!
              </h2>
              <p className="text-xs text-gray-500 font-mono font-bold tracking-wider">
                Order Ref: #{placedOrder.order_number}
              </p>
            </div>

            {/* Order Highlights Box */}
            <div className="p-4 rounded-2xl bg-white border border-gray-200 text-left space-y-2.5 text-xs shadow-2xs">
              <div className="flex items-center justify-between pb-2 border-b border-gray-150">
                <span className="text-gray-500">Payment Mode:</span>
                <span className="font-bold text-gray-900 uppercase text-[11px]">
                  {placedOrder.payment_type === 'full_prepaid' ? '100% Prepaid' : placedOrder.payment_type === 'partial' ? 'Partial COD' : 'Cash on Delivery'}
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-gray-150">
                <span className="text-gray-500">Estimated Delivery:</span>
                <span className="font-bold text-emerald-700">{deliveryEta}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-500">Shipping to:</span>
                <span className="font-medium text-gray-900 text-right line-clamp-1 max-w-[200px]">
                  {placedOrder.shipping_city}, {placedOrder.shipping_pincode}
                </span>
              </div>
            </div>

            {/* WhatsApp Order Support Button */}
            <div className="pt-2 space-y-2">
              <a
                href={`https://wa.me/919999999999?text=Hi%20Valerie%20Jewels,%20I%20have%20a%20question%20regarding%20my%20order%20%23${placedOrder.order_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-md"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Order Support</span>
              </a>

              <button
                onClick={() => {
                  onClose();
                  if (onTrackOrder) onTrackOrder(placedOrder.order_number);
                }}
                className="w-full py-3 rounded-2xl border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <span>Track Live Dispatch Status</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        </div>

        {/* ══════════════════════════════════════════════════════════════
            DOCKED BOTTOM ACTION BAR (Step 3: Details & Payment)
            Always 100% visible on Mobile & Desktop above home indicator
        ══════════════════════════════════════════════════════════════ */}
        {step === 'details_payment' && !isAddressModalOpen && (
          <footer className="sticky bottom-0 z-30 bg-white border-t border-[#E2DCEB] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shrink-0">
            <div>
              <div className="text-[10px] font-bold tracking-wider uppercase text-[#7E758D]">To pay</div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[17px] font-extrabold text-[#1F1235]">₹{money(dueNow)}</span>
                <span className={`text-[11px] ${isPrepaid ? 'font-semibold text-[#137333]' : 'font-medium text-[#7A7189]'}`}>{isPrepaid ? `₹${prepaidDiscount} off for prepaid order` : paymentType === 'partial' ? `now • ₹${orderTotal} total (No Free Gift)` : `₹${money(dueOnDelivery)} on delivery`}</span>
              </div>
            </div>
            <button type="button" disabled={isSubmitting} onClick={(e) => handlePlaceOrder(e, { method: selectedPaymentMethod, paymentType })} className="px-5 py-3 rounded-xl bg-[#72549B] hover:bg-[#5F4385] active:scale-[0.98] text-white text-xs font-extrabold tracking-wide flex items-center gap-1.5 shrink-0 transition disabled:opacity-50">
              {isSubmitting ? <span className="w-[15px] h-[15px] border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ShieldCheck className="w-[15px] h-[15px]" strokeWidth={2.2} />}
              <span>{paymentType === 'cod' ? 'CONFIRM COD' : `PAY ₹${Math.round(dueNow).toLocaleString('en-IN')}`}</span>
            </button>
          </footer>
        )}

        <div role="status" aria-live="polite" className={`pointer-events-none transition-opacity duration-200 absolute bottom-20 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-full bg-[#1F1235] text-white text-[11px] font-semibold text-center w-max max-w-[calc(100%-24px)] border border-[#45246B] ${checkoutToast ? 'opacity-100' : 'opacity-0'}`}>{checkoutToast}</div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
           SLIDE-UP ADDRESS MODAL / DRAWER (Opened from Delivery details)
      ══════════════════════════════════════════════════════════════ */}
      {isAddressModalOpen && (
        <div className="checkout-address-backdrop fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="checkout-address-panel w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-gray-150 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-primary" />
                <h3 className="text-sm font-bold text-gray-900">Delivery Address</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddressModalOpen(false);
                  setAddressModalError(null);
                }}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Notice inside Address Drawer */}
            {addressModalError && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2.5 animate-shake shrink-0 shadow-2xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold text-rose-900">Information Required</p>
                  <p className="text-[11px] text-rose-700 font-medium leading-tight mt-0.5">
                    {addressModalError}
                  </p>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSaveAddress}
              className="flex flex-col flex-1 overflow-hidden"
            >
              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-0.5">
                {/* Full Name */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (addressErrors.name) setAddressErrors((prev) => ({ ...prev, name: null }));
                    }}
                    placeholder="e.g. Priya Sharma"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 transition-all focus:outline-none ${
                      addressErrors.name
                        ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                        : 'border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                    }`}
                  />
                  {addressErrors.name && (
                    <p className="text-[10.5px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{addressErrors.name}</span>
                    </p>
                  )}
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                    Mobile Number <span className="text-rose-500">*</span>{' '}
                    <span className="text-[10px] text-gray-400 font-normal lowercase">(for delivery updates &amp; tracking)</span>
                  </label>
                  <div className={`flex items-center border rounded-xl bg-white overflow-hidden transition-all ${
                    addressErrors.phone
                      ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/20'
                      : 'border-gray-300 focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/20'
                  }`}>
                    <div className="flex items-center space-x-1.5 px-3 py-2.5 bg-gray-50 border-r border-gray-200 text-xs font-semibold text-gray-800 select-none">

                      <span>+91</span>
                    </div>
                    <input
                      ref={phoneInputRef}
                      type="tel"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        if (addressErrors.phone) setAddressErrors((prev) => ({ ...prev, phone: null }));
                      }}
                      placeholder="10-digit mobile number"
                      className="flex-1 px-3.5 py-2.5 text-xs font-mono font-medium text-gray-900 focus:outline-none bg-transparent placeholder:font-normal placeholder:text-gray-400"
                    />
                  </div>
                  {addressErrors.phone && (
                    <p className="text-[10.5px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{addressErrors.phone}</span>
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                    Email Address <span className="text-rose-500">*</span>{' '}
                    <span className="text-[10px] text-gray-400 font-normal lowercase">(for invoice &amp; tracking updates)</span>
                  </label>
                  <input
                    ref={emailInputRef}
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (addressErrors.email) setAddressErrors((prev) => ({ ...prev, email: null }));
                    }}
                    placeholder="e.g. customer@example.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 transition-all focus:outline-none ${
                      addressErrors.email
                        ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                        : 'border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                    }`}
                  />
                  {addressErrors.email && (
                    <p className="text-[10.5px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{addressErrors.email}</span>
                    </p>
                  )}
                </div>

                {/* Flat, House no., Building */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                    Flat, House no., Building <span className="text-rose-500">*</span>
                  </label>
                  <input
                    ref={addressLine1InputRef}
                    type="text"
                    value={addressLine1}
                    onChange={(e) => {
                      setAddressLine1(e.target.value);
                      if (addressErrors.addressLine1) setAddressErrors((prev) => ({ ...prev, addressLine1: null }));
                    }}
                    placeholder="e.g. Flat 402, Golden Heights"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 transition-all focus:outline-none ${
                      addressErrors.addressLine1
                        ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                        : 'border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                    }`}
                  />
                  {addressErrors.addressLine1 && (
                    <p className="text-[10.5px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{addressErrors.addressLine1}</span>
                    </p>
                  )}
                </div>

                {/* Street, Area, Landmark */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                    Street, Area, Landmark <span className="text-[10px] text-gray-400 font-normal lowercase">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="e.g. Near Indiranagar Club, 100 Feet Road"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
                  />
                </div>

                {/* Pincode, City, State */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                      Pincode <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={pincodeInputRef}
                      type="tel"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => {
                        handlePincodeChange(e.target.value);
                        if (addressErrors.pincode) setAddressErrors((prev) => ({ ...prev, pincode: null }));
                      }}
                      placeholder="6 digits"
                      className={`w-full px-3 py-2.5 rounded-xl border text-xs text-gray-900 font-mono transition-all focus:outline-none ${
                        addressErrors.pincode
                          ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                          : 'border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                      }`}
                    />
                    {addressErrors.pincode && (
                      <p className="text-[10px] text-rose-600 font-semibold mt-1">
                        {addressErrors.pincode}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                      City <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={cityInputRef}
                      type="text"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        if (addressErrors.city) setAddressErrors((prev) => ({ ...prev, city: null }));
                      }}
                      placeholder="City"
                      className={`w-full px-3 py-2.5 rounded-xl border text-xs text-gray-900 transition-all focus:outline-none ${
                        addressErrors.city
                          ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                          : 'border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                      }`}
                    />
                    {addressErrors.city && (
                      <p className="text-[10px] text-rose-600 font-semibold mt-1">
                        {addressErrors.city}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block mb-1">
                      State <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={stateInputRef}
                      type="text"
                      value={state}
                      onChange={(e) => {
                        setState(e.target.value);
                        if (addressErrors.state) setAddressErrors((prev) => ({ ...prev, state: null }));
                      }}
                      placeholder="State"
                      className={`w-full px-3 py-2.5 rounded-xl border text-xs text-gray-900 transition-all focus:outline-none ${
                        addressErrors.state
                          ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                          : 'border-gray-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20'
                      }`}
                    />
                    {addressErrors.state && (
                      <p className="text-[10px] text-rose-600 font-semibold mt-1">
                        {addressErrors.state}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Sticky Submit Button inside the Address Drawer */}
              <div className="pt-3 border-t border-gray-150 shrink-0 bg-white">
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-brand-primary text-white text-xs font-bold uppercase tracking-wider shadow-md hover:bg-brand-primary-hover active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center space-x-2"
                >
                  <span>SAVE &amp; CONTINUE TO PAYMENT</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          EXIT-INTENT RETENTION POPUP (High Conversion Safeguard)
      ══════════════════════════════════════════════════════════════ */}
      {showExitIntent && (
        <div role="dialog" aria-modal="true" aria-labelledby="checkout-exit-title" className="checkout-loading-content fixed inset-0 z-[110] flex flex-col items-center bg-white overflow-y-auto px-6 py-8 sm:py-12">
          <img src={valerieLogo} alt="VALERIÉ" className="h-6 w-auto object-contain" />
          <div className="w-full max-w-md my-auto py-10 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-[#EFE7F7] text-[#72549B] mx-auto flex items-center justify-center"><ShoppingBag className="w-7 h-7" strokeWidth={1.5} /></div>

            <div className="space-y-1.5">
              <h3 id="checkout-exit-title" className="text-2xl sm:text-3xl font-editorial text-[#26153D]">
                Your favourites are one step closer
              </h3>
              <p className="text-sm text-[#726A7E] leading-relaxed pt-2">
                Take a moment to review your order. You can check your delivery details and total before completing payment.
              </p>
            </div>

            {paymentType === 'full_prepaid' && <div className="p-4 rounded-2xl bg-white border border-[#E2DCEB] flex items-center gap-4 text-left">
              <img src="/images/mystery-gift.svg" alt="Wrapped mystery gift" width="64" height="64" className="w-16 h-16 shrink-0" />
              <div><span className="font-semibold text-[#26153D] block text-sm">A little surprise, on us</span>
              <span className="text-xs text-[#726A7E] block mt-1 leading-relaxed">Your prepaid order includes a mystery gift worth ₹399.</span></div>
            </div>}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setShowExitIntent(false)}
                autoFocus
                className="w-full py-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <ShieldCheck className="w-4 h-4" /> Continue secure checkout
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitIntent(false);
                  onClose();
                }}
                className="w-full py-3 text-xs text-[#726A7E] hover:text-[#26153D] underline underline-offset-4 transition-colors cursor-pointer"
              >
                Back to shopping
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
