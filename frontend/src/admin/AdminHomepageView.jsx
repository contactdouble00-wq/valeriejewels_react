import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Save,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Eye,
  Sliders,
  Flame,
  Tag,
  ShieldCheck,
  Truck,
  ArrowRight,
  Droplet,
  UploadCloud,
  Image as ImageIcon,
  Trash2,
  Smartphone,
  Plus,
  ChevronUp,
  ChevronDown,
  Layers,
  ExternalLink,
  Clock,
  Gift,
  Zap,
  Percent,
  EyeOff,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Headphones,
  Globe,
  BarChart3,
  Search,
  Copy,
  Check,
  ChevronRight,
} from 'lucide-react';
import InstagramIcon from '../components/InstagramIcon';
import { adminApi } from './adminApi';
import { DEFAULT_MOBILE_SLIDES } from '../components/MobileHeroSlider';
import { OriginalAmazonLogo } from '../components/AmazonTrustBadge';
import AnnouncementBanner from '../components/AnnouncementBanner';
import { WhatsAppOutlineIcon } from '../components/Footer';

const FACTORY_DEFAULTS = {
  customerSupport: {
    whatsappNumber: '+91 90234 22392',
    drawerButtonText: 'Customer Care: +91 90234 22392',
    phone: '+91 90234 22392',
    email: 'orders@valeriejewels.in',
    address: 'Patel Chowk, Rajkot, Gujarat',
    hours: '7 days a week, 8:00 AM – 4:00 PM',
    whatsappMessage: 'Hello Valerie Jewels, I have an inquiry about my order / jewelry.',
    instagramUrl: 'https://www.instagram.com/valeriejewels.in/',
    instagramHandle: '@valeriejewels.in',
  },
  siteIdentity: {
    siteTitle: 'VALERIÉ JEWELS | WEAR YOUR ELEGANCE',
    faviconUrl: 'https://valeriejewels.in/api/uploads/img_652d52ce8e378f9b8d50c7460e783ef1.png',
    metaDescription: 'Discover affordable luxury jewelry and curated accessories crafted for everyday elegance at Valerie Jewels.',
  },
  announcementBanner: {
    enabled: true,
    text: '🪔 Order might get delay due to diwali festive season',
  },
  topRibbon: {
    enabled: true,
    text: 'FREE DELIVERY ACROSS INDIA',
    highlightAmount: '',
    suffix: '',
  },
  mobileSlider: {
    enabled: true,
    autoPlay: true,
    interval: 4500,
    slides: DEFAULT_MOBILE_SLIDES,
  },
  heroBanner: {
    badgeText: '',
    upToDiscountPercent: '',
    headline: 'YOUR STYLE,',
    accentText: 'FINISHED BEAUTIFULLY.',
    subtitle: 'Thoughtfully crafted jewellery with timeless silhouettes,\nbeautiful detailing, and an effortless feel.',
    primaryBtnText: 'DISCOVER YOUR STYLE',
    primaryBtnLink: '#jhumka-boxes',
    secondaryBtnText: 'ALL EVERYDAY JEWELRY',
    secondaryBtnLink: '#catalog',
    trustPoint1: '100% Anti-Tarnish',
    trustPoint2: 'Free Express Delivery',
    showAmazon: true,
    amazonText: 'Also on',
    rightImageUrl: 'https://valeriejewels.in/api/uploads/img_62d3764202c18f8a096bc0bb76e74a47.png',
  },
  jhumkaHero: {
    badgeText: '🔥 Customer Bestsellers • Most Loved Pieces',
    titleLine1: 'Our Curated',
    titleLine2: 'Bestseller Collection',
    subtitle: 'Our highest rated handcrafted pieces and viral jewelry, curated for everyday luxury and timeless elegance.',
    pill1: 'Curated Bestselling Designs',
    pill2: 'Zero Earache • Featherlight',
    pill3: 'Save up to 50% vs Individual Pieces',
    pairsBadgeSuffix: 'Pairs Inside',
    showBoxNumber: true,
    showPricePerPair: true,
    featuredProductIds: [],
    guaranteeStrip: {
      enabled: true,
      showPulseDot: true,
      pulseDotColor: 'emerald',
      promoPrefix: 'Buy 2 or More → Extra 10% Off with Code',
      couponCode: 'VALERIE10',
      copyButtonText: 'Copy',
      perk1Text: '✨ Free Luxury Keepsake Box',
      perk1Enabled: true,
      separator: '•',
      perk2Text: '🚀 Express Dispatch in 24h',
      perk2Enabled: true,
      perk3Text: '',
      perk3Enabled: false,
    },
  },
  catalogHeader: {
    eyebrow: 'Curated Catalog',
    title: 'Discover Everyday Fine Jewelry',
  },
  combosHeader: {
    eyebrow: 'Curated Pairings',
    title: 'Jewelry Combo Sets & Duos',
    subtitle: 'Expertly styled layered pairings with bundle-exclusive discounts up to 45%.',
  },
  festivalOffer: {
    enabled: false,
    badgeText: '✨ GRAND FESTIVE CELEBRATION • LIMITED EDITION',
    headline: 'The Royal Festive Edit',
    subtitle: 'Celebrate auspicious traditions with handcrafted fine jewelry. Handcrafted for festivities, weddings, and every luminous moment.',
    countdownEnabled: true,
    countdownEndDate: '2026-11-15T23:59:59',
    countdownLabel: 'FESTIVE CELEBRATION OFFERS END IN:',
    couponCode: 'FESTIVE20',
    couponDiscount: 'FLAT 20% OFF',
    couponDescription: 'Applicable on all handcrafted festive jhumka boxes & fine jewelry above ₹999.',
    perk1Title: 'Free Velvet Keepsake Box',
    perk1Desc: 'Luxury royal unboxing packaging included complimentary with all festive orders.',
    perk2Title: 'Extra ₹50 OFF + Free Gift',
    perk2Desc: 'Instant discount & assured gift worth ₹399 on 1-Click Fastrr Prepaid.',
    perk3Title: 'Shiprocket Priority Express',
    perk3Desc: 'Priority dispatch & insured delivery across 29,000+ Indian pincodes.',
  },
  trustStrip: [
    {
      id: 'pillar1',
      title: '100% Anti-Tarnish',
      desc: 'High-grade protective coating guaranteed not to fade or tarnish.',
    },
    {
      id: 'pillar2',
      title: 'Water & Sweat Proof',
      desc: 'Wear comfortably in the shower, gym, or pool with zero worry.',
    },
    {
      id: 'pillar3',
      title: 'Hypoallergenic Skin-Safe',
      desc: 'Zero nickel, zero lead. Designed for the most sensitive skin.',
    },
    {
      id: 'pillar4',
      title: 'Shiprocket Express',
      desc: 'Dispatched via premium couriers across 29,000+ Indian pincodes.',
    },
  ],
  telemetryBanner: {
    enabled: false,
    title: 'Phase 4 Authentication & Guest Mode Active',
    subtitle: 'Guest checkout supported • Customer JWT optional • Secure staff role partitioning active.',
  },
  customerSupport: {
    whatsappNumber: '+91 90234 22392',
    drawerButtonText: 'Customer Care: +91 90234 22392',
    phone: '+91 90234 22392',
    email: 'orders@valeriejewels.in',
    address: 'Patel Chowk, Rajkot, Gujarat',
    hours: '7 days a week, 8:00 AM – 4:00 PM',
    whatsappMessage: 'Hello Valerie Jewels, I have an inquiry about an item.',
  },
  amazonStore: {
    enabled: true,
    url: 'https://www.amazon.in/s?rh=n%3A1951048031%2Cp_4%3AHOUSE%2BOF%2BVJ',
    storeName: 'HOUSE OF VJ',
    label: 'Also Available on Amazon',
    tagline: 'Verified Marketplace Storefront',
  },
  seoTracking: {
    googleAnalyticsId: 'G-RCCMMLZFTB',
    googleSearchConsoleTag: '',
  },
};

export default function AdminHomepageView() {
  const [formData, setFormData] = useState(FACTORY_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }
  const [activeSection, setActiveSection] = useState('hero');
  const [copiedSitemap, setCopiedSitemap] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingHeroPhoto, setUploadingHeroPhoto] = useState(false);
  const [uploadingSlideIndex, setUploadingSlideIndex] = useState(null);
  const [faviconDims, setFaviconDims] = useState(null);
  const [heroPhotoDims, setHeroPhotoDims] = useState(null);
  const [slideDims, setSlideDims] = useState({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getHomepageSettings();
      if (data) {
        setFormData({
          ...FACTORY_DEFAULTS,
          ...data,
          siteIdentity: { ...FACTORY_DEFAULTS.siteIdentity, ...(data.siteIdentity || {}) },
          mobileSlider: {
            ...FACTORY_DEFAULTS.mobileSlider,
            ...(data.mobileSlider || {}),
            slides: Array.isArray(data.mobileSlider?.slides) && data.mobileSlider.slides.length > 0
              ? data.mobileSlider.slides
              : FACTORY_DEFAULTS.mobileSlider.slides,
          },
          announcementBanner: { ...FACTORY_DEFAULTS.announcementBanner, ...(data.announcementBanner || {}) },
          topRibbon: { ...FACTORY_DEFAULTS.topRibbon, ...(data.topRibbon || {}) },
          heroBanner: { ...FACTORY_DEFAULTS.heroBanner, ...(data.heroBanner || {}) },
          jhumkaHero: {
            ...FACTORY_DEFAULTS.jhumkaHero,
            ...(data.jhumkaHero || {}),
            guaranteeStrip: {
              ...FACTORY_DEFAULTS.jhumkaHero.guaranteeStrip,
              ...(data.jhumkaHero?.guaranteeStrip || {}),
            },
          },
          catalogHeader: { ...FACTORY_DEFAULTS.catalogHeader, ...(data.catalogHeader || {}) },
          combosHeader: { ...FACTORY_DEFAULTS.combosHeader, ...(data.combosHeader || {}) },
          festivalOffer: { ...FACTORY_DEFAULTS.festivalOffer, ...(data.festivalOffer || {}) },
          trustStrip: Array.isArray(data.trustStrip) && data.trustStrip.length > 0
            ? data.trustStrip
            : FACTORY_DEFAULTS.trustStrip,
          telemetryBanner: { ...FACTORY_DEFAULTS.telemetryBanner, ...(data.telemetryBanner || {}) },
          customerSupport: { ...FACTORY_DEFAULTS.customerSupport, ...(data.customerSupport || {}) },
          amazonStore: { ...FACTORY_DEFAULTS.amazonStore, ...(data.amazonStore || {}) },
          seoTracking: { ...FACTORY_DEFAULTS.seoTracking, ...(data.seoTracking || {}) },
        });
      }
    } catch (err) {
      console.warn('Could not load remote settings, using local defaults:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await adminApi.updateHomepageSettings(formData);
      setFeedback({
        type: 'success',
        message: 'Homepage banners, posters and text updated! Changes are now live on the storefront.',
      });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to update homepage settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleHeroPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHeroPhoto(true);
    try {
      const res = await adminApi.uploadMedia(file);
      if (res && res.url) {
        updateNested('heroBanner', 'rightImageUrl', res.url);
        setFeedback({
          type: 'success',
          message: 'Hero photograph uploaded! Click "Save Live Changes" to publish.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to upload photo.',
      });
    } finally {
      setUploadingHeroPhoto(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleFaviconUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFavicon(true);
    try {
      const res = await adminApi.uploadMedia(file);
      if (res && res.url) {
        updateNested('siteIdentity', 'faviconUrl', res.url);
        setFeedback({
          type: 'success',
          message: 'Site logo / favicon uploaded! Click "Save Live Changes" to publish.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to upload favicon.',
      });
    } finally {
      setUploadingFavicon(false);
      if (e.target) e.target.value = '';
    }
  };

  const addSlide = () => {
    const newSlide = {
      id: 'slide-' + Date.now(),
      imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
      title: 'New Poster Edit',
      subtitle: 'Under ₹999 Luxury Collection',
      buttonText: 'SHOP NOW',
      linkUrl: '#catalog',
      isActive: true,
    };
    setFormData((prev) => ({
      ...prev,
      mobileSlider: {
        ...prev.mobileSlider,
        slides: [...(prev.mobileSlider?.slides || []), newSlide],
      },
    }));
    setFeedback({
      type: 'success',
      message: 'New slide added! You can upload an image and click "Save Live Changes".',
    });
  };

  const removeSlide = (idx) => {
    if ((formData.mobileSlider?.slides?.length || 0) <= 1) {
      alert('You must keep at least 1 slide in the mobile slider.');
      return;
    }
    if (!window.confirm(`Delete slide ${idx + 1}?`)) return;
    setFormData((prev) => {
      const updated = prev.mobileSlider.slides.filter((_, i) => i !== idx);
      return {
        ...prev,
        mobileSlider: {
          ...prev.mobileSlider,
          slides: updated,
        },
      };
    });
  };

  const updateSlide = (idx, field, value) => {
    setFormData((prev) => {
      const updated = [...(prev.mobileSlider?.slides || [])];
      updated[idx] = { ...updated[idx], [field]: value };
      return {
        ...prev,
        mobileSlider: {
          ...prev.mobileSlider,
          slides: updated,
        },
      };
    });
  };

  const moveSlide = (idx, direction) => {
    setFormData((prev) => {
      const slides = [...(prev.mobileSlider?.slides || [])];
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= slides.length) return prev;
      const temp = slides[idx];
      slides[idx] = slides[targetIdx];
      slides[targetIdx] = temp;
      return {
        ...prev,
        mobileSlider: {
          ...prev.mobileSlider,
          slides,
        },
      };
    });
  };

  const handleSlideUpload = async (e, idx) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSlideIndex(idx);
    try {
      const res = await adminApi.uploadMedia(file);
      if (res && res.url) {
        updateSlide(idx, 'imageUrl', res.url);
        setFeedback({
          type: 'success',
          message: `Slide ${idx + 1} poster uploaded successfully! Click "Save Live Changes" to publish.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to upload slide image.',
      });
    } finally {
      setUploadingSlideIndex(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset all homepage banners, mobile slider, and text to factory original defaults?')) {
      setFormData(FACTORY_DEFAULTS);
      setFeedback({
        type: 'success',
        message: 'Reverted to defaults in editor. Click "Save Live Changes" to publish.',
      });
    }
  };

  // Field change helpers
  const updateNested = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const updateTrustPillar = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.trustStrip];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, trustStrip: updated };
    });
  };

  const updateGuaranteeStrip = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      jhumkaHero: {
        ...prev.jhumkaHero,
        guaranteeStrip: {
          ...FACTORY_DEFAULTS.jhumkaHero.guaranteeStrip,
          ...(prev.jhumkaHero?.guaranteeStrip || {}),
          [field]: value,
        },
      },
    }));
  };

  const applyGuaranteeStripPreset = (presetKey) => {
    const presets = {
      default: {
        enabled: true,
        showPulseDot: true,
        pulseDotColor: 'emerald',
        promoPrefix: 'Buy 2 or More → Extra 10% Off with Code',
        couponCode: 'VALERIE10',
        copyButtonText: 'Copy',
        perk1Text: '✨ Free Luxury Keepsake Box',
        perk1Enabled: true,
        separator: '•',
        perk2Text: '🚀 Express Dispatch in 24h',
        perk2Enabled: true,
        perk3Text: '',
        perk3Enabled: false,
      },
      festive: {
        enabled: true,
        showPulseDot: true,
        pulseDotColor: 'gold',
        promoPrefix: 'Festive Grand Edit → Flat 20% Off with Code',
        couponCode: 'FESTIVE20',
        copyButtonText: 'Copy',
        perk1Text: '🎁 Free Royal Velvet Box',
        perk1Enabled: true,
        separator: '•',
        perk2Text: '⚡ Same-Day Express Dispatch',
        perk2Enabled: true,
        perk3Text: '✨ Assured Gift Worth ₹399',
        perk3Enabled: true,
      },
      prepaid: {
        enabled: true,
        showPulseDot: true,
        pulseDotColor: 'purple',
        promoPrefix: 'Prepaid Special → Instant ₹50 Off with Code',
        couponCode: 'PREPAID50',
        copyButtonText: 'Copy',
        perk1Text: '💎 Assured Gift Worth ₹399 on Prepaid',
        perk1Enabled: true,
        separator: '•',
        perk2Text: '🚀 Bluedart Air Express in 24h',
        perk2Enabled: true,
        perk3Text: '🛡️ 100% Anti-Tarnish Lifetime Reassurance',
        perk3Enabled: false,
      },
      flashSale: {
        enabled: true,
        showPulseDot: true,
        pulseDotColor: 'rose',
        promoPrefix: 'Limited Offer → Extra 15% Off with Code',
        couponCode: 'LUSTRE15',
        copyButtonText: 'Copy',
        perk1Text: '✨ Free Luxury Keepsake Box',
        perk1Enabled: true,
        separator: '•',
        perk2Text: '📦 Insured Air Delivery Across India',
        perk2Enabled: true,
        perk3Text: '',
        perk3Enabled: false,
      },
    };

    if (presets[presetKey]) {
      setFormData((prev) => ({
        ...prev,
        jhumkaHero: {
          ...prev.jhumkaHero,
          guaranteeStrip: {
            ...presets[presetKey],
          },
        },
      }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-3 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const sections = [
    { id: 'announcementBanner', label: 'Festive Announcement Banner', icon: AlertCircle, badge: 'Holiday Alert' },
    { id: 'hero', label: 'Main Hero Banner & Headlines', icon: Sparkles, badge: 'Top Banner' },
    { id: 'trustBadges', label: '100% Anti-Tarnish & Delivery Badges', icon: ShieldCheck, badge: 'Reassurance' },
    { id: 'mobileSlider', label: 'Mobile Poster Slider (Tanishq Style)', icon: Smartphone },
    { id: 'jhumka', label: 'Bestsellers Spotlight Section', icon: Flame },
    { id: 'guaranteeStrip', label: 'Bestseller Promo & Guarantee Strip', icon: Gift, badge: 'Voucher Bar' },
    { id: 'festivalOffer', label: 'Festival Offer Panel', icon: Sparkles, badge: 'Festive' },
    { id: 'ribbon', label: 'Top Announcement Ribbon', icon: Sparkles },
    { id: 'catalog', label: 'Catalog Headers', icon: Tag },
    { id: 'trust', label: 'Trust Strip (4 Pillars)', icon: ShieldCheck },
    { id: 'siteIdentity', label: 'Site Title, Logo & Favicon', icon: Globe, badge: 'Browser Tab' },
    { id: 'customerSupport', label: 'Customer Care & WhatsApp Support', icon: MessageCircle, badge: 'Support' },
    { id: 'seoTracking', label: 'Google Analytics & Search Console', icon: BarChart3, badge: 'SEO & Tracking' },
    { id: 'telemetry', label: 'Developer System Banner', icon: Eye },
  ];

  const renderGuaranteeStripControls = (isStandalone = false) => {
    const stripData = {
      ...FACTORY_DEFAULTS.jhumkaHero.guaranteeStrip,
      ...(formData.jhumkaHero?.guaranteeStrip || {}),
    };

    return (
      <div className="space-y-6">
        {isStandalone && (
          <div className="border-b border-brand-border/60 pb-4 flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
                <Gift className="w-3 h-3 text-brand-primary" />
                <span>Storefront Conversion Voucher & Guarantee Strip</span>
              </div>
              <h3 className="text-base font-editorial font-bold text-brand-tertiary mt-1">
                Bestseller Promo & Guarantee Callout Strip
              </h3>
              <p className="text-xs text-brand-muted font-light">
                Controls the voucher discount message, coupon code (VALERIE10), pulsing live dot indicator, and luxury shipping/keepsake box perks displayed directly under the bestsellers collection.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#26153D] hover:bg-brand-primary text-white text-xs font-semibold transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
            </button>
          </div>
        )}

        {/* 1. Real-time Live Storefront Preview */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#FAF8FC] via-purple-50/40 to-white border border-purple-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Eye className="w-3.5 h-3.5 text-brand-primary" />
              <span className="text-xs font-bold text-brand-tertiary">Real-Time Storefront Preview</span>
              <span className="text-[10px] bg-purple-100 text-purple-900 font-semibold px-2 py-0.5 rounded-full">
                Interactive
              </span>
            </div>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
              stripData.enabled !== false
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-rose-100 text-rose-800 border-rose-300'
            }`}>
              {stripData.enabled !== false ? '● Live on Storefront' : '○ Hidden from Storefront'}
            </span>
          </div>

          {/* Exact Replica of Storefront Banner */}
          <div className={`relative bg-white/95 backdrop-blur-xs rounded-2xl p-3 sm:p-4 border border-brand-primary/20 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-xs text-brand-tertiary shadow-2xs transition-all ${
            stripData.enabled === false ? 'opacity-40 grayscale' : 'opacity-100'
          }`}>
            <div className="flex items-center space-x-2 w-full sm:w-auto justify-between sm:justify-start">
              <div className="flex items-center space-x-2">
                {stripData.showPulseDot !== false && (
                  <div className={`w-2 h-2 rounded-full shrink-0 animate-ping ${
                    stripData.pulseDotColor === 'gold'
                      ? 'bg-amber-500'
                      : stripData.pulseDotColor === 'purple'
                      ? 'bg-purple-600'
                      : stripData.pulseDotColor === 'rose'
                      ? 'bg-rose-500'
                      : 'bg-emerald-500'
                  }`}></div>
                )}
                <span className={`font-semibold text-[11px] sm:text-xs ${
                  stripData.pulseDotColor === 'gold'
                    ? 'text-amber-950'
                    : stripData.pulseDotColor === 'purple'
                    ? 'text-purple-950'
                    : stripData.pulseDotColor === 'rose'
                    ? 'text-rose-950'
                    : 'text-emerald-900'
                }`}>
                  {(Boolean(stripData.promoPrefix?.trim()) || Boolean(stripData.couponCode?.trim())) && (
                    <>
                      {Boolean(stripData.promoPrefix?.trim()) && (
                        <span>{stripData.promoPrefix.trim()}{Boolean(stripData.couponCode?.trim()) ? ' ' : ''}</span>
                      )}
                      {Boolean(stripData.couponCode?.trim()) && (
                        <span className="font-bold text-brand-primary">{stripData.couponCode.trim()}</span>
                      )}
                    </>
                  )}
                </span>
              </div>
              {Boolean(stripData.couponCode?.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(stripData.couponCode);
                      setFeedback({
                        type: 'success',
                        message: `Preview: Copied promo code "${stripData.couponCode}" to clipboard!`,
                      });
                      setTimeout(() => setFeedback(null), 3000);
                    }
                  }}
                  className="sm:hidden px-2 py-1 rounded-lg bg-brand-primary-light text-brand-primary text-[10px] font-bold border border-brand-primary/25 flex items-center space-x-1 shrink-0 cursor-pointer active:scale-95 transition-all"
                  title="Test copy promo code"
                >
                  <Copy className="w-3 h-3" />
                  <span>{stripData.copyButtonText || 'Copy'}</span>
                </button>
              )}
            </div>
            <div className="text-brand-muted text-[10px] sm:text-[11px] flex items-center space-x-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-1.5 sm:pt-0 border-brand-border/60">
              {stripData.perk1Enabled !== false && stripData.perk1Text && (
                <span>{stripData.perk1Text}</span>
              )}
              {stripData.perk1Enabled !== false && stripData.perk1Text && stripData.perk2Enabled !== false && stripData.perk2Text && (
                <span>{stripData.separator || '•'}</span>
              )}
              {stripData.perk2Enabled !== false && stripData.perk2Text && (
                <span>{stripData.perk2Text}</span>
              )}
              {stripData.perk3Enabled && stripData.perk3Text && (
                <>
                  <span>{stripData.separator || '•'}</span>
                  <span>{stripData.perk3Text}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 2. Master Visibility Toggle */}
        <div className="p-4 rounded-xl bg-white border border-brand-border flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-brand-tertiary block">
              Enable Promo & Guarantee Strip
            </span>
            <span className="text-[11px] text-brand-muted block">
              Turn off if you want to temporarily hide the entire callout strip without losing your customized text.
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={stripData.enabled !== false}
              onChange={(e) => updateGuaranteeStrip('enabled', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-primary"></div>
          </label>
        </div>

        {/* 4. Left-side Promo Offer & Coupon Settings */}
        <div className="p-5 rounded-xl bg-white border border-brand-border space-y-4">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2">
              <Percent className="w-4 h-4 text-brand-primary" />
              <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-brand-tertiary">
                Left Section: Offer Message & Coupon Code
              </h4>
            </div>
            <span className="text-[10px] font-bold text-brand-primary bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
              Voucher & Pulse Dot
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-brand-tertiary block">
                Offer Headline / Text Prefix
              </label>
              <input
                type="text"
                value={stripData.promoPrefix}
                onChange={(e) => updateGuaranteeStrip('promoPrefix', e.target.value)}
                placeholder="e.g. Buy 2 or More → Extra 10% Off with Code"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
              />
              <span className="text-[10px] text-brand-muted block">
                Text shown before the coupon code. Highlighted in emerald or selected color scheme.
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-tertiary block">
                Coupon / Promo Code
              </label>
              <input
                type="text"
                value={stripData.couponCode}
                onChange={(e) => updateGuaranteeStrip('couponCode', e.target.value.toUpperCase())}
                placeholder="e.g. VALERIE10"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs font-bold font-mono text-brand-primary uppercase focus:outline-none focus:border-brand-primary"
              />
              <span className="text-[10px] text-brand-muted block">
                Highlighted with signature purple font. Copied automatically when users tap "Copy" on mobile.
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-tertiary block">
                Mobile "Copy" Button Label
              </label>
              <input
                type="text"
                value={stripData.copyButtonText || 'Copy'}
                onChange={(e) => updateGuaranteeStrip('copyButtonText', e.target.value)}
                placeholder="e.g. Copy"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
              />
              <span className="text-[10px] text-brand-muted block">
                Small interactive button displayed on smartphones next to the code.
              </span>
            </div>

            {/* Pulsing Status Dot Controls */}
            <div className="sm:col-span-2 p-3.5 rounded-xl bg-[#FAF8FD] border border-brand-border space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-brand-tertiary block">
                    Live Pulsing Status Dot
                  </span>
                  <span className="text-[10px] text-brand-muted block">
                    Draws eyes to the coupon offer with subtle live ping animation.
                  </span>
                </div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stripData.showPulseDot !== false}
                    onChange={(e) => updateGuaranteeStrip('showPulseDot', e.target.checked)}
                    className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                  />
                  <span className="text-xs font-semibold text-brand-tertiary">Show Dot</span>
                </label>
              </div>

              {stripData.showPulseDot !== false && (
                <div className="pt-1 space-y-1.5">
                  <label className="text-[11px] font-bold text-brand-tertiary block">
                    Dot & Text Accent Color
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'emerald', label: 'Emerald Green', dotClass: 'bg-emerald-500', desc: 'Standard / High Trust' },
                      { id: 'gold', label: 'Gold Amber', dotClass: 'bg-amber-500', desc: 'Festive / Premium' },
                      { id: 'purple', label: 'Royal Atelier', dotClass: 'bg-purple-600', desc: 'Brand Signature' },
                      { id: 'rose', label: 'Rose Pink', dotClass: 'bg-rose-500', desc: 'Urgent / Flash Sale' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => updateGuaranteeStrip('pulseDotColor', c.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center space-x-2 ${
                          (stripData.pulseDotColor || 'emerald') === c.id
                            ? 'bg-white border-brand-primary ring-2 ring-brand-primary/20 shadow-2xs'
                            : 'bg-white/60 border-brand-border hover:bg-white'
                        }`}
                      >
                        <div className={`w-3 h-3 rounded-full ${c.dotClass} shrink-0`}></div>
                        <div>
                          <div className="text-[11px] font-bold text-brand-tertiary leading-tight">{c.label}</div>
                          <div className="text-[9px] text-brand-muted">{c.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. Right-side Trust & Delivery Guarantee Perks */}
        <div className="p-5 rounded-xl bg-white border border-brand-border space-y-4">
          <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
            <div className="flex items-center space-x-2">
              <Truck className="w-4 h-4 text-brand-primary" />
              <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-brand-tertiary">
                Right Section: Trust, Packaging & Dispatch Perks
              </h4>
            </div>
            <span className="text-[10px] font-bold text-brand-primary bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
              Perk Badges
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Perk 1 */}
            <div className="space-y-2 p-3.5 rounded-xl bg-[#FAF8FD] border border-brand-border">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-tertiary">Perk 1 (Packaging / Box)</label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stripData.perk1Enabled !== false}
                    onChange={(e) => updateGuaranteeStrip('perk1Enabled', e.target.checked)}
                    className="rounded text-brand-primary focus:ring-brand-primary h-3.5 w-3.5"
                  />
                  <span className="text-[11px] text-brand-tertiary">Enabled</span>
                </label>
              </div>
              <input
                type="text"
                value={stripData.perk1Text}
                onChange={(e) => updateGuaranteeStrip('perk1Text', e.target.value)}
                placeholder="e.g. ✨ Free Luxury Keepsake Box"
                className="w-full px-3 py-2 rounded-lg bg-white border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
              />
            </div>

            {/* Perk 2 */}
            <div className="space-y-2 p-3.5 rounded-xl bg-[#FAF8FD] border border-brand-border">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-tertiary">Perk 2 (Dispatch Timeline)</label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stripData.perk2Enabled !== false}
                    onChange={(e) => updateGuaranteeStrip('perk2Enabled', e.target.checked)}
                    className="rounded text-brand-primary focus:ring-brand-primary h-3.5 w-3.5"
                  />
                  <span className="text-[11px] text-brand-tertiary">Enabled</span>
                </label>
              </div>
              <input
                type="text"
                value={stripData.perk2Text}
                onChange={(e) => updateGuaranteeStrip('perk2Text', e.target.value)}
                placeholder="e.g. 🚀 Express Dispatch in 24h"
                className="w-full px-3 py-2 rounded-lg bg-white border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
              />
            </div>

            {/* Separator Symbol */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-tertiary block">
                Separator Character
              </label>
              <input
                type="text"
                value={stripData.separator || '•'}
                onChange={(e) => updateGuaranteeStrip('separator', e.target.value)}
                placeholder="•"
                className="w-full max-w-[120px] px-3 py-2 rounded-xl border border-brand-border text-xs text-center font-bold focus:outline-none focus:border-brand-primary"
              />
              <span className="text-[10px] text-brand-muted block">
                Symbol separating perks (e.g. • or | or ★)
              </span>
            </div>

            {/* Perk 3 (Optional) */}
            <div className="space-y-2 p-3.5 rounded-xl bg-[#FAF8FD] border border-brand-border">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-brand-tertiary">Perk 3 (Optional Third Badge)</label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(stripData.perk3Enabled)}
                    onChange={(e) => updateGuaranteeStrip('perk3Enabled', e.target.checked)}
                    className="rounded text-brand-primary focus:ring-brand-primary h-3.5 w-3.5"
                  />
                  <span className="text-[11px] text-brand-tertiary">Enabled</span>
                </label>
              </div>
              <input
                type="text"
                value={stripData.perk3Text || ''}
                onChange={(e) => updateGuaranteeStrip('perk3Text', e.target.value)}
                placeholder="e.g. 🛡️ 100% Anti-Tarnish Guarantee"
                className="w-full px-3 py-2 rounded-lg bg-white border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
              />
            </div>
          </div>
        </div>

        {/* Action Save Bar */}
        <div className="p-4 rounded-2xl bg-white border border-brand-border flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-2 text-xs text-brand-muted">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>Changes broadcast instantly to storefront without restarting server.</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => applyGuaranteeStripPreset('default')}
              className="px-3.5 py-2 rounded-xl border border-brand-border text-xs font-semibold text-brand-tertiary hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Reset to Default
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#26153D] hover:bg-brand-primary text-white text-xs font-semibold transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 w-full">
      {/* Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-brand-border shadow-xs">
        <div>
          <div className="inline-flex items-center space-x-2 text-[10px] font-caps uppercase tracking-widest text-brand-primary font-bold">
            <Sliders className="w-3.5 h-3.5" />
            <span>Storefront Visual Customizer</span>
          </div>
          <h2 className="text-2xl font-editorial font-bold text-brand-tertiary mt-1">
            Homepage Banners & Text Control
          </h2>
          <p className="text-xs text-brand-muted font-light mt-0.5">
            Modify any headline, badge, subtitle, or button. Edits broadcast to the live storefront immediately without page reloads.
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl border border-brand-border text-xs font-semibold text-brand-muted hover:text-brand-tertiary hover:border-gray-400 transition-colors flex items-center space-x-1.5"
            title="Revert back to default marketing copy"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-brand-primary text-white text-xs font-bold tracking-wider uppercase shadow-md hover:bg-brand-primary-hover disabled:opacity-50 transition-all flex items-center space-x-2 active:scale-95"
          >
            {saving ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
          </button>
        </div>
      </div>

      {/* Status Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center space-x-3 text-xs font-medium animate-in fade-in duration-200 ${feedback.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {sections.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide whitespace-nowrap transition-all flex items-center space-x-2 ${isActive
                ? 'bg-brand-primary text-white shadow-xs font-bold'
                : 'bg-white border border-brand-border text-brand-tertiary hover:border-brand-primary/40'
                }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-brand-muted'}`} />
              <span>{sec.label}</span>
              {sec.id === 'festivalOffer' ? (
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${(formData.festivalOffer?.enabled === false || formData.festivalOffer?.enabled === 'false')
                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                  {(formData.festivalOffer?.enabled === false || formData.festivalOffer?.enabled === 'false') ? 'Hidden' : 'Active'}
                </span>
              ) : sec.badge ? (
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${isActive ? 'bg-amber-300 text-[#1B0A33]' : 'bg-amber-100 text-amber-900 border border-amber-300/80'
                  }`}>
                  {sec.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-2xl border border-brand-border p-6 sm:p-8 shadow-xs space-y-6">

        {/* 0.0 SITE IDENTITY & BROWSER TAB (TITLE & FAVICON LOGO) */}
        {activeSection === 'siteIdentity' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-5">
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-primary-light text-brand-primary text-[10px] font-caps uppercase tracking-wider font-bold mb-1">
                <Globe className="w-3 h-3" />
                <span>Browser Tab & SEO Identity</span>
              </div>
              <h3 className="text-lg font-editorial font-bold text-brand-tertiary">
                Site Title & Browser Tab Logo / Favicon
              </h3>
              <p className="text-xs text-brand-muted font-light max-w-2xl mt-0.5">
                Customize the title and icon displayed on your visitors' browser tabs, bookmarks, and search engine results.
              </p>
            </div>

            {/* Live Browser Tab Preview */}
            <div className="bg-[#FAF8FC] border border-brand-border rounded-2xl p-5 space-y-2.5">
              <span className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-muted">
                Live Browser Tab Preview
              </span>
              <div className="bg-[#EAE6F0] p-2.5 rounded-xl flex items-center max-w-md shadow-2xs">
                <div className="bg-white px-3.5 py-2 rounded-lg shadow-xs flex items-center space-x-2.5 border border-brand-border/60 max-w-sm w-full">
                  {formData.siteIdentity?.faviconUrl ? (
                    <img
                      src={formData.siteIdentity.faviconUrl}
                      alt="Favicon preview"
                      className="w-4 h-4 object-contain rounded-xs shrink-0"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-4 h-4 rounded-xs bg-brand-primary/20 flex items-center justify-center text-brand-primary text-[10px] font-bold shrink-0">
                      💎
                    </div>
                  )}
                  <span className="text-xs text-brand-tertiary font-medium truncate">
                    {formData.siteIdentity?.siteTitle || 'VALERIE JEWELS | D2C Luxury Everyday Jewelry'}
                  </span>
                </div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Site / Browser Tab Title */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-semibold text-brand-tertiary">
                  Browser Tab Title (Page & Store Title)
                </label>
                <input
                  type="text"
                  value={formData.siteIdentity?.siteTitle || ''}
                  onChange={(e) => updateNested('siteIdentity', 'siteTitle', e.target.value)}
                  placeholder="VALERIE JEWELS | D2C Luxury Everyday Jewelry"
                  className="w-full px-3.5 py-2.5 bg-[#FAF8FC] border border-brand-border rounded-xl text-xs text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10px] text-brand-muted">
                  The primary text visible on browser tabs, bookmarks, and Google search snippets.
                </p>
              </div>

              {/* Favicon Logo */}
              <div className="space-y-2 md:col-span-2">
                <label className="block text-xs font-semibold text-brand-tertiary">
                  Site Logo / Browser Favicon Icon
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#FAF8FC] border-2 border-dashed border-brand-border flex items-center justify-center overflow-hidden shrink-0 shadow-xs relative">
                    {formData.siteIdentity?.faviconUrl ? (
                      <>
                        <img
                          src={formData.siteIdentity.faviconUrl}
                          alt="Favicon"
                          onLoad={(e) => setFaviconDims({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
                          className="w-10 h-10 object-contain"
                        />
                        {faviconDims && (
                          <span className="absolute bottom-0 inset-x-0 text-center text-[7.5px] font-mono font-bold bg-black/75 text-white py-0.5">
                            {faviconDims.w}×{faviconDims.h}
                          </span>
                        )}
                      </>
                    ) : (
                      <Globe className="w-6 h-6 text-brand-muted" />
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-1 w-full">
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold tracking-wider uppercase transition-all shadow-xs flex items-center space-x-1.5 active:scale-95">
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>{uploadingFavicon ? 'Uploading...' : 'Upload Icon / Logo (512×512 px)'}</span>
                        <input
                          type="file"
                          accept=".png,.ico,.svg,.jpg,.jpeg,.webp"
                          onChange={handleFaviconUpload}
                          disabled={uploadingFavicon}
                          className="hidden"
                        />
                      </label>

                      <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        Recommended: 512 × 512 px (Square 1:1)
                      </span>

                      {formData.siteIdentity?.faviconUrl && (
                        <button
                          type="button"
                          onClick={() => updateNested('siteIdentity', 'faviconUrl', '')}
                          className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Reset to Default
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formData.siteIdentity?.faviconUrl || ''}
                      onChange={(e) => updateNested('siteIdentity', 'faviconUrl', e.target.value)}
                      placeholder="Or paste direct image URL (https://.../favicon.png)"
                      className="w-full px-3.5 py-2 bg-[#FAF8FC] border border-brand-border rounded-xl text-xs text-brand-tertiary focus:outline-none focus:border-brand-primary font-mono"
                    />
                    <p className="text-[10.5px] text-brand-muted leading-relaxed">
                      Recommended: <strong className="font-mono text-brand-tertiary">512 × 512 px</strong> (Square 1:1) transparent PNG or SVG for sharp display in browser tabs, mobile PWA shortcuts, and Google bookmarks without blur.
                    </p>
                  </div>
                </div>
              </div>

              {/* Meta Description */}
              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-brand-tertiary">
                    SEO Meta Description
                  </label>
                  <span className={`text-[10px] ${(formData.siteIdentity?.metaDescription || '').length > 160 ? 'text-rose-500' : 'text-brand-muted'}`}>
                    {(formData.siteIdentity?.metaDescription || '').length}/160
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={formData.siteIdentity?.metaDescription || ''}
                  onChange={(e) => updateNested('siteIdentity', 'metaDescription', e.target.value)}
                  placeholder="Discover affordable luxury jewelry and curated accessories crafted for everyday elegance at Valerie Jewels."
                  className="w-full px-3.5 py-2 bg-[#FAF8FC] border border-brand-border rounded-xl text-xs text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10px] text-brand-muted">
                  Appears below the title in search engine results. Keep between 120–160 characters for best SEO ranking.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 0.1 GOOGLE ANALYTICS & SEARCH CONSOLE TRACKING */}
        {activeSection === 'seoTracking' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-5">
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-primary-light text-brand-primary text-[10px] font-caps uppercase tracking-wider font-bold mb-1">
                <BarChart3 className="w-3 h-3" />
                <span>Analytics & Search Indexing</span>
              </div>
              <h3 className="text-lg font-editorial font-bold text-brand-tertiary">
                Google Analytics 4 (GA4) & Search Console Verification
              </h3>
              <p className="text-xs text-brand-muted font-light max-w-2xl mt-0.5">
                Connect your Google Analytics 4 Measurement ID and verify your website in Google Search Console to monitor real-time visitors, track e-commerce purchases, and get indexed in Google Search.
              </p>
            </div>

            {/* Quick Status Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FAF8FC] border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-muted">
                    Google Analytics 4
                  </div>
                  <div className="text-sm font-bold text-brand-tertiary mt-0.5 truncate max-w-[160px]">
                    {formData.seoTracking?.googleAnalyticsId ? formData.seoTracking.googleAnalyticsId : 'Not Configured'}
                  </div>
                </div>
                {formData.seoTracking?.googleAnalyticsId ? (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                    <Check className="w-3 h-3" />
                    <span>Active</span>
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                    Pending
                  </span>
                )}
              </div>

              <div className="bg-[#FAF8FC] border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-muted">
                    Search Console Tag
                  </div>
                  <div className="text-sm font-bold text-brand-tertiary mt-0.5">
                    {formData.seoTracking?.googleSearchConsoleTag ? 'Verification Tag Set' : 'Not Added'}
                  </div>
                </div>
                {formData.seoTracking?.googleSearchConsoleTag ? (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                    <Check className="w-3 h-3" />
                    <span>Injected</span>
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                    Pending
                  </span>
                )}
              </div>

              <div className="bg-[#FAF8FC] border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-muted">
                    XML Dynamic Sitemap
                  </div>
                  <div className="text-sm font-bold text-brand-tertiary mt-0.5">
                    /sitemap.xml
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                  <Check className="w-3 h-3" />
                  <span>Live</span>
                </span>
              </div>
            </div>

            {/* 1. Google Analytics 4 Section */}
            <div className="bg-white border border-brand-border rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center space-x-2 text-brand-tertiary">
                <BarChart3 className="w-4 h-4 text-brand-primary" />
                <h4 className="text-sm font-bold">1. Google Analytics 4 (GA4) Configuration</h4>
              </div>

              <div className="space-y-1.5 max-w-xl">
                <label className="text-xs font-semibold text-brand-tertiary flex items-center justify-between">
                  <span>Measurement ID (G-XXXXXXXXXX)</span>
                  <span className="text-[10px] text-brand-muted font-normal">Starts with G-</span>
                </label>
                <input
                  type="text"
                  value={formData.seoTracking?.googleAnalyticsId || ''}
                  onChange={(e) => updateNested('seoTracking', 'googleAnalyticsId', e.target.value.trim())}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3.5 py-2.5 bg-[#FAF8FC] border border-brand-border rounded-xl text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10px] text-brand-muted">
                  Find this in your Google Analytics account: <strong>Admin &gt; Data Streams &gt; Web &gt; Measurement ID</strong>.
                </p>
              </div>

              {/* Automatic Events Box */}
              <div className="bg-[#FAF8FC] rounded-xl p-4 border border-brand-border/60 space-y-2">
                <span className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-tertiary">
                  Automatic E-Commerce Funnel Tracking Enabled
                </span>
                <p className="text-[11px] text-brand-muted">
                  Once your Measurement ID is entered, Valerie Jewels automatically transmits standard GA4 e-commerce events:
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    { name: 'page_view', desc: 'All Page Navigation' },
                    { name: 'view_item', desc: 'Product Quickviews & Pages' },
                    { name: 'add_to_cart', desc: 'Bag Additions & Quantity' },
                    { name: 'begin_checkout', desc: 'Fastrr & 1-Click Launch' },
                    { name: 'purchase', desc: 'Prepaid & COD Order Conversions' },
                  ].map((evt) => (
                    <div
                      key={evt.name}
                      className="px-2.5 py-1 bg-white border border-brand-border rounded-lg text-[10px] flex items-center space-x-1.5 shadow-2xs"
                    >
                      <span className="font-mono font-bold text-brand-primary">{evt.name}</span>
                      <span className="text-brand-muted">({evt.desc})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Google Search Console Verification Section */}
            <div className="bg-white border border-brand-border rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center space-x-2 text-brand-tertiary">
                <Search className="w-4 h-4 text-brand-primary" />
                <h4 className="text-sm font-bold">2. Google Search Console Ownership Verification</h4>
              </div>

              <div className="space-y-1.5 max-w-xl">
                <label className="text-xs font-semibold text-brand-tertiary flex items-center justify-between">
                  <span>HTML Verification Meta Tag or Code</span>
                  <span className="text-[10px] text-brand-muted font-normal">HTML Tag Method</span>
                </label>
                <input
                  type="text"
                  value={formData.seoTracking?.googleSearchConsoleTag || ''}
                  onChange={(e) => updateNested('seoTracking', 'googleSearchConsoleTag', e.target.value.trim())}
                  placeholder='<meta name="google-site-verification" content="..." /> or just verification token'
                  className="w-full px-3.5 py-2.5 bg-[#FAF8FC] border border-brand-border rounded-xl text-xs font-mono text-brand-tertiary focus:outline-none focus:border-brand-primary"
                />
                <p className="text-[10px] text-brand-muted">
                  You can paste either the full <code>&lt;meta name="google-site-verification" content="..." /&gt;</code> snippet or just the code token. It will be injected directly into the HTML <code>&lt;head&gt;</code>.
                </p>
              </div>

              {/* Step-by-step instructions */}
              <div className="bg-[#FAF8FC] rounded-xl p-4 border border-brand-border/60 space-y-2">
                <span className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-tertiary">
                  How to verify in 3 simple steps:
                </span>
                <ol className="list-decimal list-inside text-[11px] text-brand-muted space-y-1 pl-1">
                  <li>
                    Open{' '}
                    <a
                      href="https://search.google.com/search-console"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-primary underline font-medium inline-flex items-center space-x-0.5"
                    >
                      <span>Google Search Console</span>
                      <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                    </a>{' '}
                    and add property <strong>https://valeriejewels.in</strong> (select <em>URL prefix</em>).
                  </li>
                  <li>
                    In the verification modal under <strong>Other verification methods</strong>, choose <strong>HTML tag</strong>.
                  </li>
                  <li>
                    Copy the tag, paste it into the field above, click <strong>Save Live Changes</strong> at the top right, then return to Search Console and click <strong>VERIFY</strong>.
                  </li>
                </ol>
              </div>
            </div>

            {/* 3. Sitemap & Indexing */}
            <div className="bg-white border border-brand-border rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center space-x-2 text-brand-tertiary">
                <Globe className="w-4 h-4 text-brand-primary" />
                <h4 className="text-sm font-bold">3. XML Sitemap & Crawling for Search Console</h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FAF8FC] border border-brand-border/80 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-tertiary">
                      Official XML Sitemap
                    </span>
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Auto-Updated
                    </span>
                  </div>
                  <p className="text-[11px] text-brand-muted">
                    Submit this URL inside Google Search Console under <strong>Sitemaps &gt; Add a new sitemap</strong>:
                  </p>
                  <div className="flex items-center space-x-2 pt-1">
                    <input
                      type="text"
                      readOnly
                      value="https://valeriejewels.in/sitemap.xml"
                      className="w-full px-3 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-mono text-brand-tertiary select-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('https://valeriejewels.in/sitemap.xml');
                        setCopiedSitemap(true);
                        setTimeout(() => setCopiedSitemap(false), 2000);
                      }}
                      className="px-3 py-1.5 bg-brand-primary text-white text-xs font-semibold rounded-lg hover:bg-brand-primary-dark transition-colors shrink-0 flex items-center space-x-1"
                    >
                      {copiedSitemap ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <a
                      href="https://valeriejewels.in/sitemap.xml"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 border border-brand-border bg-white rounded-lg text-brand-muted hover:text-brand-tertiary transition-colors"
                      title="Open sitemap in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="bg-[#FAF8FC] border border-brand-border/80 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-caps uppercase tracking-wider font-bold text-brand-tertiary">
                      Robots.txt Configuration
                    </span>
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Standard Compliant
                    </span>
                  </div>
                  <p className="text-[11px] text-brand-muted">
                    Instructs Googlebot and other legitimate search engine crawlers to index all storefront pages while protecting admin paths:
                  </p>
                  <div className="flex items-center space-x-2 pt-1">
                    <input
                      type="text"
                      readOnly
                      value="https://valeriejewels.in/robots.txt"
                      className="w-full px-3 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-mono text-brand-tertiary select-all"
                    />
                    <a
                      href="https://valeriejewels.in/robots.txt"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 border border-brand-border bg-white rounded-lg text-brand-muted hover:text-brand-tertiary transition-colors"
                      title="Open robots.txt in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 0. MOBILE HERO POSTER SLIDER (TANISHQ STYLE) */}
        {activeSection === 'mobileSlider' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border/60 pb-5">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-primary-light text-brand-primary text-[10px] font-caps uppercase tracking-wider font-bold mb-1">
                  <Smartphone className="w-3 h-3" />
                  <span>Mobile Viewport Exclusive</span>
                </div>
                <h3 className="text-lg font-editorial font-bold text-brand-tertiary">
                  Mobile Poster Slider (Tanishq Style)
                </h3>
                <p className="text-xs text-brand-muted font-light max-w-2xl mt-0.5">
                  Replaces the text banner on mobile viewports with an auto-playing, touch-swipable luxury poster slider with diamond indicators. Upload any number of slides, reorder them, or set custom landing links.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={addSlide}
                  className="px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold tracking-wider uppercase shadow-xs flex items-center space-x-1.5 active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slide ({formData.mobileSlider?.slides?.length || 0})</span>
                </button>
              </div>
            </div>

            {/* Slider Master Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#FAF8FD] border border-brand-border/60">
              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.mobileSlider?.enabled !== false}
                  onChange={(e) => updateNested('mobileSlider', 'enabled', e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                />
                <div>
                  <span className="text-xs font-bold text-brand-tertiary block">Enable Mobile Slider</span>
                  <span className="text-[10px] text-brand-muted font-light">Show poster slider on mobile devices</span>
                </div>
              </label>

              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.mobileSlider?.autoPlay !== false}
                  onChange={(e) => updateNested('mobileSlider', 'autoPlay', e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                />
                <div>
                  <span className="text-xs font-bold text-brand-tertiary block">Auto-Play Carousel</span>
                  <span className="text-[10px] text-brand-muted font-light">Automatically advances slides</span>
                </div>
              </label>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-tertiary">Slide Duration</span>
                  <span className="text-[11px] font-mono text-brand-primary font-bold">
                    {((formData.mobileSlider?.interval || 4500) / 1000).toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min="2500"
                  max="8000"
                  step="500"
                  value={formData.mobileSlider?.interval || 4500}
                  onChange={(e) => updateNested('mobileSlider', 'interval', Number(e.target.value))}
                  className="w-full accent-brand-primary cursor-pointer"
                />
              </div>
            </div>

            {/* Live Mobile Interactive Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-caps uppercase tracking-wider text-brand-muted font-bold block">
                  Live Mobile Storefront Preview:
                </span>
                <span className="text-[11px] text-brand-muted font-light">
                  {formData.mobileSlider?.slides?.length || 0} total slides in rotation
                </span>
              </div>

              {/* Centered Phone Mockup Frame */}
              <div className="max-w-xs mx-auto bg-white p-3 rounded-2xl border-2 border-brand-primary/20 shadow-md">
                <div className="relative w-full aspect-square rounded-t-none rounded-b-2xl overflow-hidden bg-[#FAF7FC] border border-brand-border">
                  {/* First active slide preview */}
                  {(() => {
                    const activeSlides = (formData.mobileSlider?.slides || []).filter((s) => s.isActive !== false);
                    const previewSlide = activeSlides[0] || formData.mobileSlider?.slides?.[0];
                    if (!previewSlide) {
                      return (
                        <div className="w-full h-full flex items-center justify-center text-xs text-brand-muted">
                          No slides added yet. Click "Add Slide" below.
                        </div>
                      );
                    }
                    return (
                      <div className="relative w-full h-full flex items-end">
                        <img
                          src={previewSlide.imageUrl}
                          alt="Mobile Poster Preview"
                          className="absolute inset-0 w-full h-full object-cover object-center"
                        />
                        {(previewSlide.title || previewSlide.buttonText) && (
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />
                        )}
                        <div className="relative z-10 w-full p-4 flex items-end justify-between gap-2">
                          {(previewSlide.title || previewSlide.subtitle) && (
                            <div className="text-white space-y-0.5 max-w-[70%]">
                              {previewSlide.subtitle && (
                                <p className="text-[9px] font-caps uppercase tracking-widest text-white/90 font-semibold truncate">
                                  {previewSlide.subtitle}
                                </p>
                              )}
                              {previewSlide.title && (
                                <h4 className="type-subheading font-editorial text-white leading-tight truncate">
                                  {previewSlide.title}
                                </h4>
                              )}
                            </div>
                          )}
                          {previewSlide.buttonText && (
                            <span className="shrink-0 ml-auto px-3 py-1.5 rounded bg-white text-brand-tertiary text-[10px] font-caps tracking-widest uppercase font-bold shadow-md flex items-center space-x-1">
                              <span>{previewSlide.buttonText}</span>
                              <ArrowRight className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Reference Diamond Indicators */}
                <div className="flex items-center justify-center space-x-2 pt-2.5 pb-1">
                  {(formData.mobileSlider?.slides || []).map((_, idx) => (
                    <span
                      key={idx}
                      className={`block transform rotate-45 transition-all ${idx === 0
                        ? 'w-2 h-2 bg-[#8366B0]'
                        : 'w-1.5 h-1.5 bg-gray-300'
                        }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Slides List & Editor Cards */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-brand-border pb-2">
                <h4 className="text-sm font-editorial font-bold text-brand-tertiary">
                  Manage Poster Slides ({formData.mobileSlider?.slides?.length || 0})
                </h4>
                <button
                  type="button"
                  onClick={addSlide}
                  className="text-xs text-brand-primary hover:text-brand-primary-hover font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Slide</span>
                </button>
              </div>

              <div className="space-y-4">
                {(formData.mobileSlider?.slides || []).map((slide, idx) => (
                  <div
                    key={slide.id || idx}
                    className="p-4 sm:p-5 rounded-xl border border-brand-border bg-[#FAF8FD]/40 space-y-4 transition-all hover:border-brand-primary/40"
                  >
                    {/* Top Bar of Card */}
                    <div className="flex items-center justify-between pb-3 border-b border-brand-border/60">
                      <div className="flex items-center space-x-2.5">
                        <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-brand-tertiary">
                          Slide #{idx + 1}: {slide.title || 'Untitled Poster'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        {/* Reorder Buttons */}
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, 'up')}
                          disabled={idx === 0}
                          title="Move Slide Up"
                          className="p-1.5 rounded-lg border border-brand-border bg-white text-brand-tertiary hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, 'down')}
                          disabled={idx === (formData.mobileSlider?.slides?.length || 1) - 1}
                          title="Move Slide Down"
                          className="p-1.5 rounded-lg border border-brand-border bg-white text-brand-tertiary hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>

                        {/* Active Checkbox */}
                        <label className="flex items-center space-x-1.5 px-2 py-1 rounded-lg border border-brand-border bg-white cursor-pointer text-[11px] font-semibold text-brand-tertiary">
                          <input
                            type="checkbox"
                            checked={slide.isActive !== false}
                            onChange={(e) => updateSlide(idx, 'isActive', e.target.checked)}
                            className="rounded text-brand-primary focus:ring-brand-primary h-3.5 w-3.5"
                          />
                          <span>Active</span>
                        </label>

                        {/* Delete Slide */}
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete this slide"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Image Upload & Poster Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                      {/* Left: Thumbnail & File Upload */}
                      <div className="md:col-span-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-brand-tertiary block">
                            Poster Image
                          </label>
                          <span className="text-[9.5px] font-mono font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200">
                            1920 × 1080 px
                          </span>
                        </div>
                        <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-brand-border bg-gray-50 group shadow-2xs">
                          <img
                            src={slide.imageUrl}
                            alt={`Slide ${idx + 1}`}
                            onLoad={(e) => {
                              const w = e.target.naturalWidth;
                              const h = e.target.naturalHeight;
                              setSlideDims((prev) => ({ ...prev, [idx]: { w, h, isHd: w >= 1200 } }));
                            }}
                            className="w-full h-full object-cover object-center"
                          />
                          {slideDims[idx] && (
                            <span className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold shadow-xs z-10 ${slideDims[idx].isHd ? 'bg-emerald-700/90 text-white' : 'bg-amber-600/90 text-white'
                              }`}>
                              {slideDims[idx].w}×{slideDims[idx].h} px {slideDims[idx].isHd ? '• HD' : '• Low Res'}
                            </span>
                          )}
                          {uploadingSlideIndex === idx && (
                            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white space-y-1">
                              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span className="text-[10px] font-medium">Uploading...</span>
                            </div>
                          )}
                        </div>

                        {/* Direct File Upload Button */}
                        <div className="pt-1">
                          <label className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold cursor-pointer shadow-xs active:scale-95 transition-all">
                            <UploadCloud className="w-3.5 h-3.5 text-white" />
                            <span>{uploadingSlideIndex === idx ? 'Uploading...' : 'Upload Image (1920×1080 px)'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/jpg"
                              onChange={(e) => handleSlideUpload(e, idx)}
                              disabled={uploadingSlideIndex === idx}
                              className="hidden"
                            />
                          </label>
                          <p className="text-[10px] text-brand-muted mt-1 leading-snug">
                            Recommended: <strong className="font-mono text-brand-tertiary">1920 × 1080 px</strong> (16:9 Landscape) or <strong className="font-mono text-brand-tertiary">1200 × 800 px</strong> (3:2). High quality HD ensures zero pixelation on desktop monitors and mobile retina screens.
                          </p>
                        </div>

                        {/* Image URL text fallback */}
                        <div className="space-y-1 pt-1">
                          <span className="text-[10px] text-brand-muted font-light block">Or paste image URL:</span>
                          <input
                            type="text"
                            value={slide.imageUrl}
                            onChange={(e) => updateSlide(idx, 'imageUrl', e.target.value)}
                            placeholder="https://images.unsplash.com/..."
                            className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-[11px] font-mono bg-white focus:outline-none focus:border-brand-primary"
                          />
                        </div>
                      </div>

                      {/* Right: Slide Text & Destination Settings */}
                      <div className="md:col-span-8 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-brand-tertiary block">
                              Subtitle / Eyebrow Text
                            </label>
                            <input
                              type="text"
                              value={slide.subtitle || ''}
                              onChange={(e) => updateSlide(idx, 'subtitle', e.target.value)}
                              placeholder="e.g. Under 30k • The Everyday Diamond Edit"
                              className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-bold text-brand-tertiary block">
                              Main Title Headline
                            </label>
                            <input
                              type="text"
                              value={slide.title || ''}
                              onChange={(e) => updateSlide(idx, 'title', e.target.value)}
                              placeholder="e.g. The Everyday Diamond Edit"
                              className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-brand-tertiary block">
                              Action Button Text
                            </label>
                            <input
                              type="text"
                              value={slide.buttonText || ''}
                              onChange={(e) => updateSlide(idx, 'buttonText', e.target.value)}
                              placeholder="e.g. SHOP NOW"
                              className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-bold text-brand-tertiary block">
                              Destination Link
                            </label>
                            <select
                              value={['#catalog', '#jhumka-boxes'].includes(slide.linkUrl) ? slide.linkUrl : 'custom'}
                              onChange={(e) => {
                                if (e.target.value !== 'custom') {
                                  updateSlide(idx, 'linkUrl', e.target.value);
                                }
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary mb-1.5"
                            >
                              <option value="#catalog">All Everyday Jewelry (#catalog)</option>
                              <option value="#jhumka-boxes">4 Signature Jhumka Boxes (#jhumka-boxes)</option>
                              <option value="custom">Custom URL or Anchor</option>
                            </select>
                            <input
                              type="text"
                              value={slide.linkUrl || '#catalog'}
                              onChange={(e) => updateSlide(idx, 'linkUrl', e.target.value)}
                              placeholder="#catalog, #jhumka-boxes, or /product/slug"
                              className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-[11px] font-mono bg-white focus:outline-none focus:border-brand-primary"
                            />
                          </div>
                        </div>

                        <div className="p-3 rounded-lg bg-white/70 border border-brand-border/60 text-[11px] text-brand-muted flex items-center justify-between">
                          <span>
                            Tip: For exact 1:1 Tanishq proportions on mobile, upload square posters (e.g. 1080×1080px).
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 0.5. CUSTOMER CARE & WHATSAPP SUPPORT CONTROLS */}
        {activeSection === 'customerSupport' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border/60 pb-5">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-caps uppercase tracking-wider font-bold mb-1">
                  <MessageCircle className="w-3 h-3 text-emerald-600" />
                  <span>Storefront & Drawer Live Sync</span>
                </div>
                <h3 className="text-lg font-editorial font-bold text-brand-tertiary">
                  Customer Care & WhatsApp Support Controls
                </h3>
                <p className="text-xs text-brand-muted font-light max-w-2xl mt-0.5">
                  Directly customize the green Customer Care button in the mobile sidebar drawer, the footer contact strip, product detail inquiry buttons, and pre-filled WhatsApp concierge messages.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${(formData.customerSupport?.whatsappNumber || '919023422392').replace(/\D/g, '')}?text=${encodeURIComponent(formData.customerSupport?.whatsappMessage || 'Hello Valerie Jewels, I have an inquiry.')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Test WhatsApp Chat</span>
                  <ExternalLink className="w-3 h-3 text-emerald-600/70" />
                </a>
              </div>
            </div>

            {/* Live Interactive Preview Box */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FAF8FD] to-[#F2EBF9] border border-brand-border/80 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-caps uppercase tracking-wider text-brand-primary font-bold flex items-center space-x-1.5">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Live Mobile Drawer Button Preview</span>
                </span>
                <span className="text-[10px] text-brand-muted font-light">Updates in real-time as you type</span>
              </div>

              {/* Exact Mobile Drawer Bottom Simulation */}
              <div className="max-w-md mx-auto p-4 rounded-xl bg-white border border-brand-border shadow-xs space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-widest text-brand-muted/70 text-center">
                  Mobile Navigation Drawer — Bottom Link
                </div>
                <div className="border-y border-brand-border">
                  <div className="w-full py-3 px-1 text-brand-tertiary text-xs font-medium flex items-center gap-2.5">
                    <MessageCircle className="w-4 h-4 text-brand-muted shrink-0" />
                    <span>{formData.customerSupport?.drawerButtonText || `Customer Care: ${formData.customerSupport?.whatsappNumber || '+91 90234 22392'}`}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-brand-muted ml-auto shrink-0" />
                  </div>
                </div>
                <div className="text-center text-[10px] text-brand-muted font-light">
                  Target Link: <span className="font-mono text-emerald-700 font-semibold">https://wa.me/{(formData.customerSupport?.whatsappNumber || '919023422392').replace(/\D/g, '')}</span>
                </div>
              </div>

              {/* Footer Strip Simulation (Matches Live Footer Design) */}
              <div className="max-w-4xl mx-auto p-4 rounded-xl bg-white border border-brand-border/80 text-xs text-brand-muted space-y-2.5 shadow-xs">
                <div className="text-[10px] uppercase font-bold tracking-widest text-brand-muted/70 text-center">
                  Storefront Footer Contact Strip Live Preview
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 text-xs text-neutral-800 py-2.5 border-y border-neutral-200">
                  <div className="flex items-center justify-center space-x-2 py-1 sm:py-0 px-2 text-center">
                    <MapPin className="w-3.5 h-3.5 text-[#642A7F] shrink-0" strokeWidth={1.8} />
                    <span className="truncate">{formData.customerSupport?.address || 'Patel Chowk, Rajkot, Gujarat'}</span>
                  </div>
                  <div className="flex items-center justify-center space-x-2 py-1 sm:py-0 px-2 text-center">
                    <WhatsAppOutlineIcon className="w-3.5 h-3.5 text-[#642A7F] shrink-0" />
                    <span className="truncate">{formData.customerSupport?.whatsappNumber || '+91 90234 22392'} · WhatsApp</span>
                  </div>
                  <div className="flex items-center justify-center space-x-2 py-1 sm:py-0 px-2 text-center">
                    <Mail className="w-3.5 h-3.5 text-[#642A7F] shrink-0" strokeWidth={1.8} />
                    <span className="truncate">{formData.customerSupport?.email || 'orders@valeriejewels.in'}</span>
                  </div>
                  <div className="flex items-center justify-center space-x-2 py-1 sm:py-0 px-2 text-center">
                    <InstagramIcon className="w-3.5 h-3.5 text-[#642A7F] shrink-0" strokeWidth={1.8} />
                    <span className="truncate">Instagram {formData.customerSupport?.instagramHandle || '@valeriejewels.in'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Field 1: Drawer Button Text */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Mobile Drawer Button Label</span>
                </label>
                <input
                  type="text"
                  value={formData.customerSupport?.drawerButtonText || ''}
                  onChange={(e) => updateNested('customerSupport', 'drawerButtonText', e.target.value)}
                  placeholder="Customer Care: +91 90234 22392"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  The exact text displayed on the green WhatsApp quick-action button in the mobile slide-out menu.
                </p>
              </div>

              {/* Field 2: WhatsApp Number */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp Support Number</span>
                </label>
                <input
                  type="text"
                  value={formData.customerSupport?.whatsappNumber || ''}
                  onChange={(e) => updateNested('customerSupport', 'whatsappNumber', e.target.value)}
                  placeholder="+91 90234 22392"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  Include country code (e.g. <span className="font-mono">+91 90234 22392</span>). Non-digits are automatically filtered for wa.me links.
                </p>
              </div>

              {/* Field 3: Pre-filled WhatsApp Welcome Message */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60 md:col-span-2">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Pre-filled WhatsApp Chat Message</span>
                </label>
                <input
                  type="text"
                  value={formData.customerSupport?.whatsappMessage || ''}
                  onChange={(e) => updateNested('customerSupport', 'whatsappMessage', e.target.value)}
                  placeholder="Hello Valerie Jewels, I have an inquiry about my order / jewelry."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  When the customer clicks the WhatsApp button, this message will automatically pre-populate in their WhatsApp chat input.
                </p>
              </div>

              {/* Field 4: Direct Phone Hotline */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Direct Calling Phone Hotline</span>
                </label>
                <input
                  type="text"
                  value={formData.customerSupport?.phone || ''}
                  onChange={(e) => updateNested('customerSupport', 'phone', e.target.value)}
                  placeholder="+91 90234 22392"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  Appears in the footer contact strip and customer invoices for voice calls.
                </p>
              </div>

              {/* Field 5: Support Email */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Concierge Support Email</span>
                </label>
                <input
                  type="email"
                  value={formData.customerSupport?.email || ''}
                  onChange={(e) => updateNested('customerSupport', 'email', e.target.value)}
                  placeholder="orders@valeriejewels.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  Official support mailbox for customer return queries and escalation emails.
                </p>
              </div>

              {/* Field 6: Support Hours */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Support Operating Hours</span>
                </label>
                <input
                  type="text"
                  value={formData.customerSupport?.hours || ''}
                  onChange={(e) => updateNested('customerSupport', 'hours', e.target.value)}
                  placeholder="7 days a week, 8:00 AM – 4:00 PM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  Operating schedule displayed in the copyright strip and FAQ pages.
                </p>
              </div>

              {/* Field 7: Atelier Address */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#FAF9FC] border border-brand-border/60">
                <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Atelier Location / City</span>
                </label>
                <input
                  type="text"
                  value={formData.customerSupport?.address || ''}
                  onChange={(e) => updateNested('customerSupport', 'address', e.target.value)}
                  placeholder="Patel Chowk, Rajkot, Gujarat"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary font-medium"
                />
                <p className="text-[11px] text-brand-muted font-light">
                  Displayed alongside the location pin icon in the footer and contact sections.
                </p>
              </div>
            </div>

            {/* Quick Action Save Bar */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-brand-primary/5 border border-brand-primary/20">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-brand-primary" />
                <span className="text-xs text-brand-tertiary font-medium">
                  Changes made here publish live to all visitors upon clicking "Save Live Changes".
                </span>
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold tracking-wider uppercase shadow-xs hover:bg-brand-primary-hover disabled:opacity-50 transition-all flex items-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
              </button>
            </div>
          </div>
        )}

        {/* TEMPORARY HOLIDAY & DIWALI ANNOUNCEMENT BANNER */}
        {activeSection === 'announcementBanner' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border/60 pb-4">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 mb-1">
                  <span>🪔</span>
                  <span>Diwali & Festive Notice Controls</span>
                </div>
                <h3 className="text-base font-editorial font-bold text-brand-tertiary">
                  Temporary Store Announcement Banner
                </h3>
                <p className="text-xs text-brand-muted font-light">
                  Displays a prominent responsive notice bar across desktop & mobile for holiday delivery schedules, Diwali festive delays, or store announcements.
                </p>
              </div>

              {/* Master ON / OFF Toggle */}
              <label className="flex items-center space-x-3 cursor-pointer p-2.5 rounded-xl border border-brand-border bg-white shadow-xs hover:border-brand-primary transition-all shrink-0">
                <input
                  type="checkbox"
                  checked={Boolean(formData.announcementBanner?.enabled)}
                  onChange={(e) => updateNested('announcementBanner', 'enabled', e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-brand-tertiary block">
                    {formData.announcementBanner?.enabled ? '🟢 Banner Active (Visible)' : '⚪ Banner Turned OFF (Hidden)'}
                  </span>
                  <span className="text-[10px] text-brand-muted block">
                    {formData.announcementBanner?.enabled ? 'Notice is showing on storefront' : 'Notice is hidden from shoppers'}
                  </span>
                </div>
              </label>
            </div>

            {/* Live Storefront Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-caps uppercase tracking-wider text-brand-muted font-bold block">
                  Live Storefront Preview:
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${formData.announcementBanner?.enabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-500'}`}>
                  {formData.announcementBanner?.enabled ? 'Status: Active on Storefront' : 'Status: Currently Inactive'}
                </span>
              </div>
              <div className="rounded-xl overflow-hidden border border-brand-border shadow-xs">
                <AnnouncementBanner previewBanner={formData.announcementBanner} isPreview={true} />
              </div>
              {!formData.announcementBanner?.enabled && (
                <p className="text-[11px] text-amber-700 italic bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  ℹ️ Note: The banner is currently switched OFF. Toggle the checkbox above to make it visible on the storefront.
                </p>
              )}
            </div>

            {/* Text Editor */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-brand-tertiary block">
                Announcement Message Text
              </label>
              <textarea
                rows={3}
                value={formData.announcementBanner?.text || ''}
                onChange={(e) => updateNested('announcementBanner', 'text', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium leading-relaxed"
                placeholder="e.g. Due to Diwali festive holidays, order delivery might face delays. We appreciate your patience!"
              />
              <p className="text-[10px] text-brand-muted">
                Tip: You can include emojis like 🪔, ✨, 📦, 🚚, or ⚠️. Keep it concise so it reads clearly on mobile devices.
              </p>
            </div>

            {/* Quick Festive Presets */}
            <div className="space-y-2 pt-1">
              <span className="text-[10px] font-caps uppercase tracking-wider text-brand-muted font-bold block">
                Quick 1-Click Message Presets:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updateNested('announcementBanner', 'text', '🪔 Order might get delay due to diwali festive season')}
                  className="px-3 py-1.5 rounded-lg border border-brand-border bg-white hover:bg-amber-50 text-[11px] font-medium text-brand-tertiary transition-colors cursor-pointer"
                >
                  🪔 Diwali Festive Season Delay
                </button>
                <button
                  type="button"
                  onClick={() => updateNested('announcementBanner', 'text', '📦 Festive Delivery Notice: Orders may take 2–3 additional days for delivery due to holiday courier schedules.')}
                  className="px-3 py-1.5 rounded-lg border border-brand-border bg-white hover:bg-purple-50 text-[11px] font-medium text-brand-tertiary transition-colors cursor-pointer"
                >
                  📦 Courier Schedule Delay
                </button>
                <button
                  type="button"
                  onClick={() => updateNested('announcementBanner', 'text', '✨ Happy Diwali! Enjoy free express delivery across India on all jewelry orders.')}
                  className="px-3 py-1.5 rounded-lg border border-brand-border bg-white hover:bg-purple-50 text-[11px] font-medium text-brand-tertiary transition-colors cursor-pointer"
                >
                  ✨ Happy Diwali Greeting
                </button>
              </div>
            </div>

            {/* Save Action */}
            <div className="pt-4 border-t border-brand-border/60 flex items-center justify-end">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-brand-primary text-white text-xs font-bold tracking-wider uppercase shadow-xs hover:bg-brand-primary-hover disabled:opacity-50 transition-all flex items-center space-x-1.5 active:scale-95 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 1. TOP RIBBON */}
        {activeSection === 'ribbon' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-brand-border/60 pb-4">
              <div>
                <h3 className="text-base font-editorial font-bold text-brand-tertiary">
                  Top Editorial Ribbon
                </h3>
                <p className="text-xs text-brand-muted font-light">
                  Appears at the very top of every page above the main navigation header.
                </p>
              </div>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.topRibbon.enabled}
                  onChange={(e) => updateNested('topRibbon', 'enabled', e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                />
                <span className="text-xs font-bold text-brand-tertiary">
                  {formData.topRibbon.enabled ? 'Ribbon Visible' : 'Ribbon Hidden'}
                </span>
              </label>
            </div>

            {/* Live Preview Box */}
            <div className="space-y-2">
              <span className="text-[10px] font-caps uppercase tracking-wider text-brand-muted font-bold block">
                Live Storefront Preview:
              </span>
              <div className="bg-[#FAF7FC] border border-brand-border text-brand-tertiary text-[10px] sm:text-[11px] font-medium py-1.5 sm:py-2 px-3 sm:px-4 text-center tracking-wider sm:tracking-widest uppercase flex items-center justify-center rounded-xl">
                <span className="truncate sm:overflow-visible">
                  {formData.topRibbon.text && formData.topRibbon.text.trim() ? formData.topRibbon.text.trim() : (
                    !formData.topRibbon.highlightAmount?.trim() && !formData.topRibbon.suffix?.trim()
                      ? 'FREE DELIVERY ACROSS INDIA'
                      : ''
                  )}
                  {Boolean(formData.topRibbon.highlightAmount && formData.topRibbon.highlightAmount.trim()) && (
                    <> <span className="font-bold text-brand-primary">{formData.topRibbon.highlightAmount.trim()}</span></>
                  )}
                  {Boolean(formData.topRibbon.suffix && formData.topRibbon.suffix.trim()) && (
                    <> {formData.topRibbon.suffix.trim()}</>
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-brand-tertiary block">
                  Announcement Message
                </label>
                <input
                  type="text"
                  value={formData.topRibbon.text}
                  onChange={(e) => updateNested('topRibbon', 'text', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                  placeholder="e.g. COMPLIMENTARY EXPRESS DELIVERY ON ALL ORDERS ABOVE"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-brand-tertiary block">
                  Highlight Text / Amount
                </label>
                <input
                  type="text"
                  value={formData.topRibbon.highlightAmount}
                  onChange={(e) => updateNested('topRibbon', 'highlightAmount', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                  placeholder="e.g. ₹999"
                />
              </div>

              <div className="sm:col-span-3 space-y-1.5">
                <label className="text-xs font-bold text-brand-tertiary block">
                  Suffix Tagline
                </label>
                <input
                  type="text"
                  value={formData.topRibbon.suffix}
                  onChange={(e) => updateNested('topRibbon', 'suffix', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                  placeholder="e.g. • EVERYDAY LUXURY JEWELRY"
                />
              </div>
            </div>
          </div>
        )}

        {/* 2. HERO BANNER */}
        {activeSection === 'hero' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-4 flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
                  <Sparkles className="w-3 h-3 text-brand-primary" />
                  <span>Storefront Fast Fashion Hero Section</span>
                </div>
                <h3 className="text-base font-editorial font-bold text-brand-tertiary mt-1">
                  Main Hero Banner & Headlines
                </h3>
                <p className="text-xs text-brand-muted font-light">
                  Directly customize all headlines, subtext, call-to-action buttons, trust reassurance points, and photo displayed at the very top of your homepage.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold tracking-wider uppercase shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
              </button>
            </div>

            {/* Live Preview Card */}
            <div className="space-y-2">
              <span className="text-[10px] font-caps uppercase tracking-wider text-brand-muted font-bold block">
                Live Storefront Preview (Desktop):
              </span>
              <div className="relative overflow-hidden p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#FAF7FD] via-white to-[#F6F2FA] border border-brand-border space-y-4">
                {/* Desktop Faded Photograph Preview */}
                {Boolean(formData.heroBanner.rightImageUrl ?? 'https://valeriejewels.in/api/uploads/img_62d3764202c18f8a096bc0bb76e74a47.png') && (
                  <div className="hidden sm:block absolute top-0 right-0 w-[65%] lg:w-[60%] xl:w-[56%] h-full pointer-events-none select-none overflow-hidden z-0">
                    <img
                      src={formData.heroBanner.rightImageUrl || 'https://valeriejewels.in/api/uploads/img_62d3764202c18f8a096bc0bb76e74a47.png'}
                      alt="Hero Preview"
                      className="w-full h-full object-cover object-[center_15%]"
                      style={{
                        maskImage: 'linear-gradient(to right, transparent 0%, transparent 4%, rgba(0,0,0,0.12) 10%, rgba(0,0,0,0.55) 16%, #000 22%, #000 100%)',
                        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, transparent 4%, rgba(0,0,0,0.12) 10%, rgba(0,0,0,0.55) 16%, #000 22%, #000 100%)',
                      }}
                    />
                  </div>
                )}

                <div className="relative z-10 space-y-3.5 max-w-xl">
                  {Boolean(formData.heroBanner.badgeText?.trim() && formData.heroBanner.badgeText.trim().toUpperCase() !== 'FASHION JEWELLERY') && (
                    <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-brand-primary-light border border-brand-primary/20 text-brand-primary text-[10px] font-caps uppercase tracking-wider">
                      <span>{formData.heroBanner.badgeText.trim()}</span>
                    </div>
                  )}
                  {Boolean(String(formData.heroBanner.upToDiscountPercent ?? '').trim().replace(/%+$/, '')) && (
                    <div className="text-base sm:text-lg font-extrabold tracking-wide uppercase text-brand-primary leading-tight">
                      UP TO {String(formData.heroBanner.upToDiscountPercent).trim().replace(/%+$/, '')}% OFF
                    </div>
                  )}
                  <h4 className="text-2xl sm:text-3xl home-hero-headline text-brand-tertiary">
                    {Boolean(formData.heroBanner.headline?.trim()) && (
                      <>{formData.heroBanner.headline.trim()} </>
                    )}
                    {Boolean(formData.heroBanner.headline?.trim()) && Boolean(formData.heroBanner.accentText?.trim()) && <br />}
                    {Boolean(formData.heroBanner.accentText?.trim()) && (
                      <span className="text-brand-primary">{formData.heroBanner.accentText.trim()}</span>
                    )}
                  </h4>
                  {Boolean(formData.heroBanner.subtitle?.trim()) && (
                    <p className="text-xs text-brand-muted font-light max-w-sm sm:max-w-md leading-relaxed whitespace-pre-line">
                      {formData.heroBanner.subtitle.trim()}
                    </p>
                  )}
                  {(Boolean(formData.heroBanner.primaryBtnText?.trim()) || Boolean(formData.heroBanner.secondaryBtnText?.trim())) && (
                    <div className="flex items-center gap-3 pt-1">
                      {Boolean(formData.heroBanner.primaryBtnText?.trim()) && (
                        <span className="px-4 py-2 rounded-xl bg-brand-primary text-white text-[11px] font-caps uppercase font-bold flex items-center space-x-1.5 shadow-sm">
                          <span>{formData.heroBanner.primaryBtnText.trim()}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                      {Boolean(formData.heroBanner.secondaryBtnText?.trim()) && (
                        <span className="px-4 py-2 rounded-xl bg-white border border-brand-border text-brand-tertiary text-[11px] font-caps uppercase font-semibold">
                          {formData.heroBanner.secondaryBtnText.trim()}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Reassurance Trust Points Preview */}
                  {(() => {
                    const hasTp1 = Boolean(formData.heroBanner?.trustPoint1 && formData.heroBanner.trustPoint1.trim());
                    const hasTp2 = Boolean(formData.heroBanner?.trustPoint2 && formData.heroBanner.trustPoint2.trim());
                    const hasAmazon = formData.heroBanner?.showAmazon !== false;

                    const previewItems = [];
                    if (hasTp1) {
                      previewItems.push(
                        <span key="tp1" className="flex items-center space-x-1 text-emerald-700 font-medium">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>{formData.heroBanner.trustPoint1.trim()}</span>
                        </span>
                      );
                    }
                    if (hasTp2) {
                      previewItems.push(
                        <span key="tp2" className="flex items-center space-x-1 text-emerald-700 font-medium">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>{formData.heroBanner.trustPoint2.trim()}</span>
                        </span>
                      );
                    }
                    if (hasAmazon) {
                      previewItems.push(
                        <span key="amazon" className="inline-flex items-center space-x-1 text-brand-tertiary font-medium">
                          {Boolean(formData.heroBanner?.amazonText && formData.heroBanner.amazonText.trim()) && (
                            <span>{formData.heroBanner.amazonText.trim()}</span>
                          )}
                          <span className="bg-white px-1.5 py-0.5 rounded border border-brand-border/80 inline-flex items-center shadow-2xs">
                            <OriginalAmazonLogo className="h-2.5 w-auto" />
                          </span>
                          <ExternalLink className="w-2.5 h-2.5 text-brand-muted" />
                        </span>
                      );
                    }

                    if (previewItems.length === 0) return null;

                    return (
                      <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-brand-muted font-light">
                        {previewItems.map((item, idx) => (
                          <React.Fragment key={idx}>
                            {idx > 0 && <span className="text-brand-border">•</span>}
                            {item}
                          </React.Fragment>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Inputs Section */}
            <div className="space-y-5 pt-2">
              {/* Group 1: Headline & Typography */}
              <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-4">
                <div className="flex items-center space-x-2 border-b border-brand-border/40 pb-2">
                  <Sparkles className="w-4 h-4 text-brand-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-tertiary">
                    1. Headlines & Editorial Typography
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Eyebrow Badge Text (Top Pill)
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.badgeText || ''}
                      onChange={(e) => updateNested('heroBanner', 'badgeText', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                      placeholder="e.g. FASHION JEWELLERY"
                    />
                    <p className="text-[11px] text-brand-muted">
                      Displayed inside the purple badge directly above the main title.
                    </p>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-brand-tertiary block">
                        UP TO [__]% OFF Highlight (Above Headline)
                      </label>
                      <span className="text-[10px] text-brand-muted">
                        {String(formData.heroBanner?.upToDiscountPercent ?? '').trim().replace(/%+$/, '')
                          ? `Preview: UP TO ${String(formData.heroBanner.upToDiscountPercent).trim().replace(/%+$/, '')}% OFF`
                          : 'Leave empty to hide'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-extrabold text-brand-tertiary uppercase tracking-wide">UP TO</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.heroBanner?.upToDiscountPercent ?? ''}
                        onChange={(e) => updateNested('heroBanner', 'upToDiscountPercent', e.target.value)}
                        placeholder="e.g. 50"
                        className="w-28 px-3.5 py-2.5 rounded-xl border border-brand-border text-xs font-bold text-brand-primary focus:outline-none focus:border-brand-primary"
                      />
                      <span className="text-xs font-extrabold text-brand-tertiary uppercase tracking-wide">% OFF</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Main Headline (Line 1)
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.headline || ''}
                      onChange={(e) => updateNested('heroBanner', 'headline', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                      placeholder="e.g. YOUR STYLE,"
                    />
                    <p className="text-[11px] text-brand-muted">
                      Primary bold Cormorant headline.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Italic Accent Text (Line 2)
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.accentText || ''}
                      onChange={(e) => updateNested('heroBanner', 'accentText', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary text-brand-primary italic font-serif"
                      placeholder="e.g. FINISHED BEAUTIFULLY."
                    />
                    <p className="text-[11px] text-brand-muted">
                      Highlighted second line styled in signature brand purple italic.
                    </p>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Descriptive Subtitle Paragraph
                    </label>
                    <textarea
                      rows={2}
                      value={formData.heroBanner.subtitle || ''}
                      onChange={(e) => updateNested('heroBanner', 'subtitle', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary leading-relaxed"
                      placeholder="Thoughtfully crafted jewellery with timeless silhouettes, beautiful detailing, and an effortless feel."
                    />
                    <p className="text-[11px] text-brand-muted">
                      Supports multi-line text and explains the jewelry collection craftsmanship.
                    </p>
                  </div>
                </div>
              </div>

              {/* Group 2: Action Buttons */}
              <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-4">
                <div className="flex items-center space-x-2 border-b border-brand-border/40 pb-2">
                  <ArrowRight className="w-4 h-4 text-brand-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-tertiary">
                    2. Call-to-Action Buttons & Links
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Primary Button Text (Purple CTA)
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.primaryBtnText || ''}
                      onChange={(e) => updateNested('heroBanner', 'primaryBtnText', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium"
                      placeholder="e.g. DISCOVER YOUR STYLE"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Primary Button Link / Section Anchor
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.primaryBtnLink || ''}
                      onChange={(e) => updateNested('heroBanner', 'primaryBtnLink', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-mono text-xs"
                      placeholder="#jhumka-boxes"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Secondary Button Text (Outlined)
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.secondaryBtnText || ''}
                      onChange={(e) => updateNested('heroBanner', 'secondaryBtnText', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium"
                      placeholder="e.g. ALL EVERYDAY JEWELRY"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Secondary Button Link / Section Anchor
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.secondaryBtnLink || ''}
                      onChange={(e) => updateNested('heroBanner', 'secondaryBtnLink', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-mono text-xs"
                      placeholder="#catalog"
                    />
                  </div>
                </div>
              </div>

              {/* Group 3: Trust Reassurance & Badges */}
              <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-4">
                <div className="flex items-center space-x-2 border-b border-brand-border/40 pb-2">
                  <ShieldCheck className="w-4 h-4 text-brand-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-tertiary">
                    3. Reassurance Trust Points & Amazon Badge
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Reassurance Trust Point 1
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.trustPoint1 || ''}
                      onChange={(e) => updateNested('heroBanner', 'trustPoint1', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium"
                      placeholder="e.g. 100% Anti-Tarnish"
                    />
                    <p className="text-[11px] text-brand-muted">
                      Appears with a green checkmark directly under the CTA buttons. Leave empty to hide.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Reassurance Trust Point 2
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.trustPoint2 || ''}
                      onChange={(e) => updateNested('heroBanner', 'trustPoint2', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium"
                      placeholder="e.g. Free Express Delivery"
                    />
                    <p className="text-[11px] text-brand-muted">
                      Appears with a green checkmark next to Trust Point 1. Leave empty to hide.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Amazon Marketplace Link Label
                    </label>
                    <input
                      type="text"
                      value={formData.heroBanner.amazonText || ''}
                      onChange={(e) => updateNested('heroBanner', 'amazonText', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium"
                      placeholder="e.g. Also on"
                    />
                    <p className="text-[11px] text-brand-muted">
                      Label preceding the official Amazon logo badge.
                    </p>
                  </div>

                  <div className="space-y-1.5 flex flex-col justify-center">
                    <label className="flex items-center space-x-2.5 cursor-pointer pt-3">
                      <input
                        type="checkbox"
                        checked={formData.heroBanner.showAmazon !== false}
                        onChange={(e) => updateNested('heroBanner', 'showAmazon', e.target.checked)}
                        className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                      />
                      <span className="text-xs font-bold text-brand-tertiary">
                        Display "Also on Amazon" Badge in Hero
                      </span>
                    </label>
                    <p className="text-[11px] text-brand-muted pl-6.5">
                      Links visitors directly to your verified House of VJ storefront on Amazon.
                    </p>
                  </div>
                </div>
              </div>

              {/* Group 4: Hero Photograph Upload & Controls (Desktop) */}
              <div className="p-4 rounded-xl border border-brand-primary/20 bg-brand-primary-light/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h5 className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5 flex-wrap">
                      <ImageIcon className="w-4 h-4 text-brand-primary" />
                      <span>Hero Right Photograph (Desktop View)</span>
                      <span className="text-[9.5px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Recommended: 1264 × 848 px (3:2)
                      </span>
                    </h5>
                    <p className="text-[11px] text-brand-muted mt-0.5 leading-relaxed">
                      Recommended: <strong className="font-mono text-brand-tertiary">1264 × 848 px</strong> (or 1600 × 1060 px). Fades creatively into the card background. High resolution ensures zero pixelation on desktop displays.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className={`cursor-pointer px-3.5 py-1.5 rounded-lg bg-brand-primary text-white text-xs font-caps tracking-wider uppercase font-bold hover:bg-brand-primary-hover transition-colors flex items-center space-x-1.5 shadow-sm active:scale-95 ${uploadingHeroPhoto ? 'opacity-70 pointer-events-none' : ''}`}>
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{uploadingHeroPhoto ? 'Uploading...' : 'Upload Photo (1264×848 px)'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handleHeroPhotoUpload}
                        disabled={uploadingHeroPhoto}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => updateNested('heroBanner', 'rightImageUrl', 'https://valeriejewels.in/api/uploads/img_62d3764202c18f8a096bc0bb76e74a47.png')}
                      className="px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-brand-tertiary text-xs font-caps tracking-wider uppercase font-semibold hover:border-brand-primary transition-colors cursor-pointer"
                      title="Reset to default luxury model photograph"
                    >
                      Default Photo
                    </button>
                    {formData.heroBanner.rightImageUrl && (
                      <button
                        type="button"
                        onClick={() => updateNested('heroBanner', 'rightImageUrl', '')}
                        className="p-1.5 rounded-lg border border-brand-border bg-white text-brand-muted hover:text-red-600 hover:border-red-300 transition-colors cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  {/* Thumbnail with resolution badge */}
                  <div className="w-20 h-20 rounded-xl border border-brand-border bg-white overflow-hidden flex-shrink-0 relative shadow-inner">
                    {formData.heroBanner.rightImageUrl ? (
                      <>
                        <img
                          src={formData.heroBanner.rightImageUrl}
                          alt="Hero Preview Thumbnail"
                          onLoad={(e) => setHeroPhotoDims({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
                          className="w-full h-full object-cover"
                        />
                        {heroPhotoDims && (
                          <span className="absolute bottom-0 inset-x-0 text-center text-[7.5px] font-mono font-bold bg-black/75 text-white py-0.5">
                            {heroPhotoDims.w}×{heroPhotoDims.h} px
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-brand-muted text-[10px] text-center px-1">
                        No Photo
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium text-brand-muted block">
                        Image URL or Uploaded Path
                      </label>
                      {heroPhotoDims && (
                        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Current: {heroPhotoDims.w} × {heroPhotoDims.h} px {heroPhotoDims.w >= 1200 ? '• High Quality HD' : ''}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formData.heroBanner.rightImageUrl || ''}
                      onChange={(e) => updateNested('heroBanner', 'rightImageUrl', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white font-mono"
                      placeholder="e.g. /hero-jewelry-model.jpg or https://..."
                    />
                  </div>
                </div>
              </div>

              {/* Bottom Quick Action Save Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-brand-primary/5 border border-brand-primary/20 gap-3">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-brand-primary shrink-0" />
                  <span className="text-xs text-brand-tertiary font-medium">
                    Changes made here publish live to all website visitors immediately upon clicking "Save Live Changes".
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold tracking-wider uppercase shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TRUST REASSURANCE BADGES (100% Anti-Tarnish & Free Express Delivery) */}
        {activeSection === 'trustBadges' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-4 flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Storefront Reassurance Trust Badges</span>
                </div>
                <h3 className="text-base font-editorial font-bold text-brand-tertiary mt-1">
                  100% Anti-Tarnish & Free Express Delivery Controls
                </h3>
                <p className="text-xs text-brand-muted font-light">
                  Directly customize the trust badge reassurance texts displayed under the main hero banner, in the product view modal, and throughout your storefront.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold tracking-wider uppercase shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
              </button>
            </div>

            {/* Live Preview Card */}
            <div className="space-y-2">
              <span className="text-[10px] font-caps uppercase tracking-wider text-brand-muted font-bold block">
                Live Storefront Display Preview:
              </span>
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[#FAF7FD] via-white to-[#F6F2FA] border border-brand-border space-y-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-brand-tertiary font-medium">
                  {(() => {
                    const hasTp1 = Boolean(formData.heroBanner?.trustPoint1 && formData.heroBanner.trustPoint1.trim());
                    const hasTp2 = Boolean(formData.heroBanner?.trustPoint2 && formData.heroBanner.trustPoint2.trim());
                    const hasAmazon = formData.heroBanner?.showAmazon !== false;

                    const previewBadges = [];
                    if (hasTp1) {
                      previewBadges.push(
                        <span key="tp1" className="flex items-center space-x-1.5 text-emerald-700 bg-white px-3 py-1.5 rounded-lg border border-emerald-200 shadow-2xs">
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span className="font-semibold">{formData.heroBanner.trustPoint1.trim()}</span>
                        </span>
                      );
                    }
                    if (hasTp2) {
                      previewBadges.push(
                        <span key="tp2" className="flex items-center space-x-1.5 text-emerald-700 bg-white px-3 py-1.5 rounded-lg border border-emerald-200 shadow-2xs">
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span className="font-semibold">{formData.heroBanner.trustPoint2.trim()}</span>
                        </span>
                      );
                    }
                    if (hasAmazon) {
                      previewBadges.push(
                        <span key="amazon" className="inline-flex items-center space-x-1.5 text-brand-tertiary bg-white px-3 py-1.5 rounded-lg border border-brand-border shadow-2xs">
                          {Boolean(formData.heroBanner?.amazonText && formData.heroBanner.amazonText.trim()) && (
                            <span>{formData.heroBanner.amazonText.trim()}</span>
                          )}
                          <span className="bg-white px-1.5 py-0.5 rounded border border-brand-border/80 inline-flex items-center shadow-2xs">
                            <OriginalAmazonLogo className="h-3 w-auto" />
                          </span>
                          <ExternalLink className="w-3 h-3 text-brand-muted" />
                        </span>
                      );
                    }

                    if (previewBadges.length === 0) {
                      return (
                        <span className="text-xs text-brand-muted italic">
                          (All trust badges currently empty / hidden on storefront)
                        </span>
                      );
                    }

                    return previewBadges.map((badge, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <span className="text-brand-border">•</span>}
                        {badge}
                      </React.Fragment>
                    ));
                  })()}
                </div>
              </div>
            </div>

            {/* Form Controls */}
            <div className="space-y-4">
              {/* Badge 1: Anti-Tarnish */}
              <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-brand-primary" />
                    <span>Trust Badge 1 (e.g. 100% Anti-Tarnish)</span>
                  </label>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    Boolean(formData.heroBanner.trustPoint1 && formData.heroBanner.trustPoint1.trim())
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      : 'text-amber-700 bg-amber-50 border-amber-200'
                  }`}>
                    {Boolean(formData.heroBanner.trustPoint1 && formData.heroBanner.trustPoint1.trim()) ? 'Live Active' : 'Hidden (Field Empty)'}
                  </span>
                </div>
                <input
                  type="text"
                  value={formData.heroBanner.trustPoint1 || ''}
                  onChange={(e) => updateNested('heroBanner', 'trustPoint1', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium text-brand-tertiary"
                  placeholder="e.g. 100% Anti-Tarnish (leave empty to hide)"
                />
                <p className="text-[11px] text-brand-muted">Leave empty to completely hide this badge from the storefront.</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-brand-muted font-light">Quick Presets:</span>
                  {['100% Anti-Tarnish', 'Waterproof & Sweatproof', 'Lifetime Polish Guarantee', 'Hypoallergenic Skin-Safe'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateNested('heroBanner', 'trustPoint1', preset)}
                      className="px-2 py-0.5 text-[10px] rounded-md bg-purple-50 text-brand-primary border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Badge 2: Delivery */}
              <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                    <Truck className="w-4 h-4 text-brand-primary" />
                    <span>Trust Badge 2 (e.g. Free Express Delivery)</span>
                  </label>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    Boolean(formData.heroBanner.trustPoint2 && formData.heroBanner.trustPoint2.trim())
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      : 'text-amber-700 bg-amber-50 border-amber-200'
                  }`}>
                    {Boolean(formData.heroBanner.trustPoint2 && formData.heroBanner.trustPoint2.trim()) ? 'Live Active' : 'Hidden (Field Empty)'}
                  </span>
                </div>
                <input
                  type="text"
                  value={formData.heroBanner.trustPoint2 || ''}
                  onChange={(e) => updateNested('heroBanner', 'trustPoint2', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium text-brand-tertiary"
                  placeholder="e.g. Free Express Delivery (leave empty to hide)"
                />
                <p className="text-[11px] text-brand-muted">Leave empty to completely hide this badge from the storefront.</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-brand-muted font-light">Quick Presets:</span>
                  {['Free Express Delivery', 'Dispatched within 24h', 'Free All-India Shipping', 'Cash On Delivery Available'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateNested('heroBanner', 'trustPoint2', preset)}
                      className="px-2 py-0.5 text-[10px] rounded-md bg-purple-50 text-brand-primary border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amazon Storefront Reassurance */}
              <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary flex items-center space-x-1.5">
                    <ExternalLink className="w-4 h-4 text-brand-primary" />
                    <span>Amazon Marketplace Link & Label</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.heroBanner.showAmazon !== false}
                      onChange={(e) => updateNested('heroBanner', 'showAmazon', e.target.checked)}
                      className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                    />
                    <span className="text-xs font-bold text-brand-tertiary">
                      {formData.heroBanner.showAmazon !== false ? 'Badge Visible' : 'Badge Hidden'}
                    </span>
                  </label>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] text-brand-muted font-medium block">
                    Link Prefix Label (default: "Also on")
                  </label>
                  <input
                    type="text"
                    value={formData.heroBanner.amazonText || ''}
                    onChange={(e) => updateNested('heroBanner', 'amazonText', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary font-medium"
                    placeholder="e.g. Also on"
                  />
                </div>
              </div>

              {/* Bottom Quick Action Save Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-brand-primary/5 border border-brand-primary/20 gap-3">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-brand-primary shrink-0" />
                  <span className="text-xs text-brand-tertiary font-medium">
                    Changes made here publish live to all website visitors immediately upon clicking "Save Live Changes".
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold tracking-wider uppercase shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Live Changes'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. JHUMKA HERO SPOTLIGHT */}
        {activeSection === 'jhumka' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-4">
              <h3 className="text-base font-editorial font-bold text-brand-tertiary">
                Bestsellers Hero Spotlight Section
              </h3>
              <p className="text-xs text-brand-muted font-light">
                The high-converting hero showcase displaying the products you selected as bestsellers in Products manager.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Ad Campaign Badge
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide from storefront</span>
                </div>
                <input
                  type="text"
                  value={formData.jhumkaHero?.badgeText ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'badgeText', e.target.value)}
                  placeholder="e.g. 🔥 Customer Bestsellers • Most Loved Pieces"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Title Line 1
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide</span>
                </div>
                <input
                  type="text"
                  value={formData.jhumkaHero?.titleLine1 ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'titleLine1', e.target.value)}
                  placeholder="e.g. Our Curated"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Title Line 2 (Accent)
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide</span>
                </div>
                <input
                  type="text"
                  value={formData.jhumkaHero?.titleLine2 ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'titleLine2', e.target.value)}
                  placeholder="e.g. Bestseller Collection"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary text-brand-primary italic font-serif"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Section Description
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide</span>
                </div>
                <textarea
                  rows={2}
                  value={formData.jhumkaHero?.subtitle ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'subtitle', e.target.value)}
                  placeholder="e.g. Our highest rated handcrafted pieces and viral jewelry, curated for everyday luxury and timeless elegance."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Feature Pill 1
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide</span>
                </div>
                <input
                  type="text"
                  value={formData.jhumkaHero?.pill1 ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'pill1', e.target.value)}
                  placeholder="e.g. Curated Bestselling Designs"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Feature Pill 2
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide</span>
                </div>
                <input
                  type="text"
                  value={formData.jhumkaHero?.pill2 ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'pill2', e.target.value)}
                  placeholder="e.g. Zero Earache • Featherlight"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Feature Pill 3 (Savings / Value)
                  </label>
                  <span className="text-[10px] text-brand-muted">Leave empty to hide</span>
                </div>
                <input
                  type="text"
                  value={formData.jhumkaHero?.pill3 ?? ''}
                  onChange={(e) => updateNested('jhumkaHero', 'pill3', e.target.value)}
                  placeholder="e.g. Save up to 50% vs Individual Pieces"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Pairs Badge Label Customization */}
              <div className="sm:col-span-2 p-4 rounded-xl bg-amber-50/80 border border-amber-200/90 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-600" />
                    <span>Pairs Badge Label Format</span>
                  </span>
                  <span className="text-[10px] text-amber-800 font-semibold bg-amber-100 px-2 py-0.5 rounded">
                    Storefront Card Badge
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-amber-900 font-medium">Badge Suffix (after pairs count)</label>
                    <input
                      type="text"
                      value={formData.jhumkaHero.pairsBadgeSuffix || 'Pairs Inside'}
                      onChange={(e) => updateNested('jhumkaHero', 'pairsBadgeSuffix', e.target.value)}
                      placeholder="e.g. Pairs Inside, Curated Pairs"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-amber-300 text-xs focus:outline-none focus:border-amber-500 font-semibold text-brand-tertiary"
                    />
                  </div>
                  <div className="text-[11px] text-amber-800 leading-snug self-center bg-white/60 p-2.5 rounded-lg border border-amber-200/60">
                    Renders as <strong>"6 {formData.jhumkaHero.pairsBadgeSuffix || 'Pairs Inside'}"</strong>. You can customize the exact count of pairs (e.g. 5 or 6 pairs) for each individual box under <strong>Products Control</strong>.
                  </div>
                </div>
              </div>

              {/* Image Badges & Clutter Control */}
              <div className="sm:col-span-2 p-4 rounded-xl bg-purple-50/70 border border-purple-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-brand-primary" />
                    <span>Jhumka Card On-Image Badges (Clutter Controls)</span>
                  </span>
                  <span className="text-[10px] text-purple-900 font-semibold bg-purple-100/80 px-2 py-0.5 rounded">
                    Image Overlays
                  </span>
                </div>
                <p className="text-[11px] text-purple-900/80 font-light leading-relaxed">
                  Control which promotional badges overlay the jhumka box photographs. Keep badges unchecked to prevent image clutter and ensure photos look clean and high-end.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-start space-x-2.5 p-3 rounded-lg bg-white border border-purple-200/60 cursor-pointer hover:border-brand-primary transition-colors">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.jhumkaHero.showBoxNumber)}
                      onChange={(e) => updateNested('jhumkaHero', 'showBoxNumber', e.target.checked)}
                      className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4 mt-0.5"
                    />
                    <div>
                      <span className="text-xs font-bold text-brand-tertiary block">Show "Box #1 / #2" Badge</span>
                      <span className="text-[10px] text-brand-muted font-light block">Shows the purple Box numbering pill on top-left of image</span>
                    </div>
                  </label>

                  <label className="flex items-start space-x-2.5 p-3 rounded-lg bg-white border border-purple-200/60 cursor-pointer hover:border-brand-primary transition-colors">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.jhumkaHero.showPricePerPair)}
                      onChange={(e) => updateNested('jhumkaHero', 'showPricePerPair', e.target.checked)}
                      className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4 mt-0.5"
                    />
                    <div>
                      <span className="text-xs font-bold text-brand-tertiary block">Show "₹.../pair" Price Pill</span>
                      <span className="text-[10px] text-brand-muted font-light block">Shows the calculated per-pair price pill on bottom-right of image</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Bestseller Promo & Guarantee Callout Strip */}
              <div className="sm:col-span-2 p-5 rounded-2xl bg-white border border-brand-border space-y-4">
                <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
                  <div className="flex items-center space-x-2">
                    <Gift className="w-4 h-4 text-brand-primary" />
                    <div>
                      <h4 className="text-sm font-bold text-brand-tertiary">
                        Bestseller Promo & Guarantee Callout Strip
                      </h4>
                      <p className="text-[11px] text-brand-muted">
                        Controls the interactive voucher strip with coupon code, pulsing live dot, and shipping/keepsake box perks.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('guaranteeStrip')}
                    className="text-xs font-bold text-brand-primary hover:underline flex items-center space-x-1 cursor-pointer shrink-0"
                  >
                    <span>Full Editor View</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                {renderGuaranteeStripControls(false)}
              </div>
            </div>
          </div>
        )}

        {/* BESTSELLER PROMO & GUARANTEE STRIP (STANDALONE SECTION) */}
        {activeSection === 'guaranteeStrip' && (
          renderGuaranteeStripControls(true)
        )}

        {/* 4. CATALOG & COMBOS HEADERS */}
        {activeSection === 'catalog' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-4">
              <h3 className="text-base font-editorial font-bold text-brand-tertiary">
                Catalog & Combo Offer Headers
              </h3>
              <p className="text-xs text-brand-muted font-light">
                Controls the headlines and eyebrow tags above the dynamic product grids.
              </p>
            </div>

            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-[#FAF8FD] border border-brand-border space-y-4">
                <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-brand-primary">
                  1. Main Jewelry Catalog Header
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">Eyebrow Tag</label>
                    <input
                      type="text"
                      value={formData.catalogHeader.eyebrow}
                      onChange={(e) => updateNested('catalogHeader', 'eyebrow', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">Main Title</label>
                    <input
                      type="text"
                      value={formData.catalogHeader.title}
                      onChange={(e) => updateNested('catalogHeader', 'title', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-gradient-to-r from-amber-50 to-purple-50 border border-amber-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-amber-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>2. Combo Sets Upgraded to Festival Offer Panel</span>
                  </h4>
                  <span className="px-2 py-0.5 rounded text-[9.5px] font-bold bg-amber-200/80 text-amber-900">
                    Upgraded
                  </span>
                </div>
                <p className="text-xs text-amber-900/80 font-light leading-relaxed">
                  The old Combo Sets & Duos section has been successfully converted into the high-converting <strong>Festival Offer Panel</strong> with live countdown tickers, 1-click promo coupons, and curated gifting perks.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('festivalOffer')}
                  className="px-3.5 py-1.5 rounded-lg bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary-hover transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Configure Festival Offer Panel</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FESTIVAL OFFER PANEL (GRAND CELEBRATIONS) */}
        {activeSection === 'festivalOffer' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border/60 pb-5">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-caps uppercase tracking-wider font-bold mb-1">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Grand Festival Campaign Engine</span>
                </div>
                <h3 className="text-lg font-editorial font-bold text-brand-tertiary">
                  Festival Offer Panel Controls
                </h3>
                <p className="text-xs text-brand-muted font-light max-w-2xl mt-0.5">
                  Convert holiday and wedding shopping traffic with a royal festive showcase module. Customize live countdown tickers, 1-click festive promo vouchers, complimentary gifting perks, and festive spotlight jewelry pieces.
                </p>
              </div>

              {/* Master Visibility Segmented Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 bg-[#FAF8FD] p-1.5 rounded-xl border border-brand-border">
                  <button
                    type="button"
                    onClick={() => updateNested('festivalOffer', 'enabled', true)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${formData.festivalOffer?.enabled !== false && formData.festivalOffer?.enabled !== 'false'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-brand-muted hover:text-brand-tertiary bg-transparent'
                      }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Active on Storefront</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNested('festivalOffer', 'enabled', false)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${formData.festivalOffer?.enabled === false || formData.festivalOffer?.enabled === 'false'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'text-brand-muted hover:text-brand-tertiary bg-transparent'
                      }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Section Hidden</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Visibility Status Alert Banner */}
            {(formData.festivalOffer?.enabled === false || formData.festivalOffer?.enabled === 'false') ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-900 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <EyeOff className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    <strong>Section is set to HIDDEN:</strong> The Festival Offer Panel and navbar link are completely removed from the storefront. Click <strong>"Save Live Changes"</strong> above to publish.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => updateNested('festivalOffer', 'enabled', true)}
                  className="text-xs font-bold text-rose-700 underline hover:text-rose-900 shrink-0 cursor-pointer"
                >
                  Unhide Section
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900 animate-in fade-in">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Section is ACTIVE:</strong> The festival showcase banner and navbar link are visible to visiting customers on the homepage.
                </span>
              </div>
            )}

            {/* 1. Header & Storytelling Copy */}
            <div className="p-5 rounded-xl bg-[#FAF8FD] border border-brand-border space-y-4">
              <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-brand-primary flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>1. Festival Campaign Branding & Copy</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Festive Eyebrow Tag / Badge
                  </label>
                  <input
                    type="text"
                    value={formData.festivalOffer?.badgeText || ''}
                    onChange={(e) => updateNested('festivalOffer', 'badgeText', e.target.value)}
                    placeholder="e.g. ✨ GRAND FESTIVE CELEBRATION • LIMITED EDITION"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Grand Festive Headline
                  </label>
                  <input
                    type="text"
                    value={formData.festivalOffer?.headline || ''}
                    onChange={(e) => updateNested('festivalOffer', 'headline', e.target.value)}
                    placeholder="e.g. The Royal Festive Edit"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white font-medium"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Festive Storytelling Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={formData.festivalOffer?.subtitle || ''}
                    onChange={(e) => updateNested('festivalOffer', 'subtitle', e.target.value)}
                    placeholder="Descriptive copy introducing your anti-tarnish festive jewelry..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* 2. Live Countdown Timer Engine */}
            <div className="p-5 rounded-xl bg-gradient-to-r from-purple-50/70 to-amber-50/70 border border-purple-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-purple-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-700" />
                  <span>2. Live Countdown Timer Configuration</span>
                </h4>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.festivalOffer?.countdownEnabled !== false}
                    onChange={(e) => updateNested('festivalOffer', 'countdownEnabled', e.target.checked)}
                    className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                  />
                  <span className="text-xs font-bold text-purple-950">
                    Enable Countdown Ticker
                  </span>
                </label>
              </div>

              {formData.festivalOffer?.countdownEnabled !== false && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Target Expiry Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={(formData.festivalOffer?.countdownEndDate || '2026-11-15T23:59').slice(0, 16)}
                      onChange={(e) => updateNested('festivalOffer', 'countdownEndDate', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white font-mono"
                    />
                    <span className="text-[10px] text-brand-muted block">
                      Ticking down live second-by-second on the storefront.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-tertiary block">
                      Timer Header Label
                    </label>
                    <input
                      type="text"
                      value={formData.festivalOffer?.countdownLabel || ''}
                      onChange={(e) => updateNested('festivalOffer', 'countdownLabel', e.target.value)}
                      placeholder="e.g. FESTIVE CELEBRATION OFFERS END IN:"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 3. Interactive Festive Voucher Card Settings */}
            <div className="p-5 rounded-xl bg-[#FAF8FD] border border-brand-border space-y-4">
              <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-brand-primary flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                <span>3. Festive Promo Voucher Strip (1-Click Copy)</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Promo Coupon Code
                  </label>
                  <input
                    type="text"
                    value={formData.festivalOffer?.couponCode || ''}
                    onChange={(e) => updateNested('festivalOffer', 'couponCode', e.target.value.toUpperCase())}
                    placeholder="e.g. FESTIVE20"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white font-mono font-bold tracking-wider uppercase text-amber-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Discount Value Pill
                  </label>
                  <input
                    type="text"
                    value={formData.festivalOffer?.couponDiscount || ''}
                    onChange={(e) => updateNested('festivalOffer', 'couponDiscount', e.target.value)}
                    placeholder="e.g. FLAT 20% OFF or ₹300 OFF"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white font-bold text-emerald-700"
                  />
                </div>

                <div className="sm:col-span-1 space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">
                    Offer Description / Terms
                  </label>
                  <input
                    type="text"
                    value={formData.festivalOffer?.couponDescription || ''}
                    onChange={(e) => updateNested('festivalOffer', 'couponDescription', e.target.value)}
                    placeholder="e.g. Applicable on all handcrafted festive jhumka boxes & fine jewelry above ₹999."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                  />
                </div>
              </div>
            </div>

            {/* 4. Three Festive Perks (Packaging, Fastrr, Delivery) */}
            <div className="p-5 rounded-xl bg-[#FAF8FD] border border-brand-border space-y-4">
              <h4 className="text-xs font-caps uppercase tracking-wider font-bold text-brand-primary flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5" />
                <span>4. Curated Festive Perks Cards</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                {/* Perk 1 */}
                <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-2.5">
                  <span className="text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-amber-600" />
                    <span>Perk 1 (Packaging / Gift)</span>
                  </span>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-brand-muted block">Title</label>
                    <input
                      type="text"
                      value={formData.festivalOffer?.perk1Title || ''}
                      onChange={(e) => updateNested('festivalOffer', 'perk1Title', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-brand-muted block">Description</label>
                    <textarea
                      rows={2}
                      value={formData.festivalOffer?.perk1Desc || ''}
                      onChange={(e) => updateNested('festivalOffer', 'perk1Desc', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary leading-tight"
                    />
                  </div>
                </div>

                {/* Perk 2 */}
                <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-2.5">
                  <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Perk 2 (Prepaid / Fastrr)</span>
                  </span>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-brand-muted block">Title</label>
                    <input
                      type="text"
                      value={formData.festivalOffer?.perk2Title || ''}
                      onChange={(e) => updateNested('festivalOffer', 'perk2Title', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-brand-muted block">Description</label>
                    <textarea
                      rows={2}
                      value={formData.festivalOffer?.perk2Desc || ''}
                      onChange={(e) => updateNested('festivalOffer', 'perk2Desc', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary leading-tight"
                    />
                  </div>
                </div>

                {/* Perk 3 */}
                <div className="p-4 rounded-xl border border-brand-border/80 bg-white space-y-2.5">
                  <span className="text-[11px] font-bold text-purple-800 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-purple-600" />
                    <span>Perk 3 (Shipping / Delivery)</span>
                  </span>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-brand-muted block">Title</label>
                    <input
                      type="text"
                      value={formData.festivalOffer?.perk3Title || ''}
                      onChange={(e) => updateNested('festivalOffer', 'perk3Title', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-brand-muted block">Description</label>
                    <textarea
                      rows={2}
                      value={formData.festivalOffer?.perk3Desc || ''}
                      onChange={(e) => updateNested('festivalOffer', 'perk3Desc', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-border text-xs focus:outline-none focus:border-brand-primary leading-tight"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* 5. Live Admin Preview Box */}
            <div className="relative p-6 rounded-3xl bg-gradient-to-br from-[#26153D] via-[#1E0F33] to-[#150A24] border border-[#C5A25D]/40 text-white space-y-4 shadow-2xl overflow-hidden">
              {(formData.festivalOffer?.enabled === false || formData.festivalOffer?.enabled === 'false') && (
                <div className="absolute top-3 right-3 z-20 px-3 py-1 rounded-full bg-rose-600/90 text-white text-[10px] font-bold uppercase tracking-wider shadow-md backdrop-blur-xs flex items-center gap-1.5">
                  <EyeOff className="w-3 h-3" />
                  <span>Hidden on Storefront</span>
                </div>
              )}

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-[11px] font-caps uppercase tracking-wider text-[#E7CF9B] font-bold flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#C5A25D]" />
                  <span>Real-Time Live Storefront Preview (Brand Palette)</span>
                </span>
                <span className="text-[10px] text-white/50">
                  Updates dynamically as you edit
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#C5A25D]/15 text-[#E7CF9B] border border-[#C5A25D]/30">
                    {formData.festivalOffer?.badgeText || '✨ GRAND FESTIVE CELEBRATION'}
                  </span>
                  <h4 className="text-2xl font-editorial font-bold text-white mt-1.5">
                    {formData.festivalOffer?.headline || 'The Royal Festive Edit'}
                  </h4>
                  <p className="text-xs text-[#D8CEE8] font-light mt-1 max-w-xl line-clamp-2">
                    {formData.festivalOffer?.subtitle || 'Celebrate auspicious traditions with handcrafted fine jewelry.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="px-3 py-1.5 bg-[#140822] border border-dashed border-[#C5A25D]/60 rounded-lg font-mono text-sm font-bold text-[#F2DFB8]">
                    {formData.festivalOffer?.couponCode || 'FESTIVE20'}
                  </div>
                  <span className="text-xs font-bold text-[#6EE7B7]">
                    {formData.festivalOffer?.couponDiscount || 'FLAT 20% OFF'}
                  </span>
                  {formData.festivalOffer?.countdownEnabled !== false && (
                    <span className="text-xs text-[#D8CEE8]/70">
                      • Countdown Timer Active
                    </span>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* 5. TRUST PILLARS */}
        {activeSection === 'trust' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-4">
              <h3 className="text-base font-editorial font-bold text-brand-tertiary">
                Trust Strip (4 Pillars of Valerie Jewels)
              </h3>
              <p className="text-xs text-brand-muted font-light">
                Displayed in a clean horizontal grid to establish credibility with first-time buyers.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {formData.trustStrip.map((pillar, idx) => (
                <div key={pillar.id || idx} className="p-4 rounded-xl border border-brand-border space-y-3 bg-[#FAF8FD]/50">
                  <div className="flex items-center space-x-2 text-xs font-bold text-brand-primary">
                    <span>Pillar {idx + 1}</span>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-brand-tertiary block">Title</label>
                    <input
                      type="text"
                      value={pillar.title}
                      onChange={(e) => updateTrustPillar(idx, 'title', e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-brand-tertiary block">Description</label>
                    <textarea
                      rows={2}
                      value={pillar.desc}
                      onChange={(e) => updateTrustPillar(idx, 'desc', e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white leading-relaxed"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Amazon Verified Storefront Trust Configuration */}
            <div className="mt-8 pt-6 border-t border-brand-border/80 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-editorial font-bold text-brand-tertiary flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#232F3E] text-amber-400 flex items-center justify-center font-bold text-[10px]">a</span>
                    <span>Amazon Verified Storefront Credibility</span>
                  </h4>
                  <p className="text-xs text-brand-muted font-light mt-0.5">
                    Displays subtle, verified Amazon badges across the homepage trust strip, PDP reassurance area, footer, and mobile drawer to build visitor confidence.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.amazonStore?.enabled !== false && formData.amazonStore?.enabled !== 'false')}
                    onChange={(e) => updateNested('amazonStore', 'enabled', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-primary"></div>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-brand-tertiary block">
                    Amazon Store Name
                  </label>
                  <input
                    type="text"
                    value={formData.amazonStore?.storeName || 'HOUSE OF VJ'}
                    onChange={(e) => updateNested('amazonStore', 'storeName', e.target.value)}
                    placeholder="e.g. HOUSE OF VJ"
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                  />
                  <p className="text-[10px] text-brand-muted">The official seller/storefront brand name on Amazon.</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-brand-tertiary block">
                      Amazon Storefront URL
                    </label>
                    {Boolean(formData.amazonStore?.url) && (
                      <a
                        href={formData.amazonStore.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-brand-primary hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <span>Test Link ↗</span>
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    value={formData.amazonStore?.url || ''}
                    onChange={(e) => updateNested('amazonStore', 'url', e.target.value)}
                    placeholder="https://www.amazon.in/s?rh=..."
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary bg-white"
                  />
                  <p className="text-[10px] text-brand-muted">Direct URL to your Amazon storefront or search collection.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. TELEMETRY BANNER */}
        {activeSection === 'telemetry' && (
          <div className="space-y-6">
            <div className="border-b border-brand-border/60 pb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-editorial font-bold text-brand-tertiary">
                  Live System Status Banner
                </h3>
                <p className="text-xs text-brand-muted font-light">
                  Show or hide the system status badge that was used during phase testing.
                </p>
              </div>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.telemetryBanner.enabled}
                  onChange={(e) => updateNested('telemetryBanner', 'enabled', e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary h-4 w-4"
                />
                <span className="text-xs font-bold text-brand-tertiary">
                  {formData.telemetryBanner.enabled ? 'Banner Shown' : 'Banner Hidden (Recommended for Live Store)'}
                </span>
              </label>
            </div>

            {formData.telemetryBanner.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">Banner Title</label>
                  <input
                    type="text"
                    value={formData.telemetryBanner.title}
                    onChange={(e) => updateNested('telemetryBanner', 'title', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-brand-tertiary block">Banner Subtitle</label>
                  <input
                    type="text"
                    value={formData.telemetryBanner.subtitle}
                    onChange={(e) => updateNested('telemetryBanner', 'subtitle', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
