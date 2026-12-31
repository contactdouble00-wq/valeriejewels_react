import { cleanStorefrontCopy } from '../utils/storefrontCopy';
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { apiService } from '../services/api';
import { DEFAULT_MOBILE_SLIDES } from '../components/MobileHeroSlider';

const CONTENT_CACHE_KEY = 'valerie_site_content_cache_v5';
const CONTENT_CACHE_VERSION = '20261107_v5';

const DEFAULT_SITE_CONTENT = {
  announcementBanner: {
    enabled: true,
    text: ' Order might get delay due to diwali festive season',
  },
  siteIdentity: {
    siteTitle: 'VALERIÉ JEWELS | WEAR YOUR ELEGANCE',
    faviconUrl: '/v-logo.png',
    metaDescription: 'Discover affordable luxury jewelry and curated accessories crafted for everyday elegance at Valerie Jewels.',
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
    badgeText: ' Customer Bestsellers • Most Loved Pieces',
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
      perk1Text: ' Free Luxury Keepsake Box',
      perk1Enabled: true,
      separator: '•',
      perk2Text: ' Express Dispatch in 24h',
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
    badgeText: ' GRAND FESTIVE CELEBRATION • LIMITED EDITION',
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

const SiteContentContext = createContext({
  content: DEFAULT_SITE_CONTENT,
  refreshContent: () => { },
  loading: false,
});

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(() => {
    try {
      // Immediately purge any stale legacy caches that caused millisecond flicker
      localStorage.removeItem('valerie_site_content_cache');
      localStorage.removeItem('valerie_site_content_cache_v2');
      localStorage.removeItem('valerie_site_content_cache_v3');

      const cached = localStorage.getItem(CONTENT_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?._version === CONTENT_CACHE_VERSION) {
          return {
            ...DEFAULT_SITE_CONTENT,
            ...parsed,
            announcementBanner: {
              ...DEFAULT_SITE_CONTENT.announcementBanner,
              ...(parsed.announcementBanner || {}),
            },
            heroBanner: {
              ...DEFAULT_SITE_CONTENT.heroBanner,
              ...(parsed.heroBanner || {}),
            },
            jhumkaHero: {
              ...DEFAULT_SITE_CONTENT.jhumkaHero,
              ...(parsed.jhumkaHero || {}),
              guaranteeStrip: {
                ...DEFAULT_SITE_CONTENT.jhumkaHero.guaranteeStrip,
                ...(parsed.jhumkaHero?.guaranteeStrip || {}),
              },
            },
            festivalOffer: {
              ...DEFAULT_SITE_CONTENT.festivalOffer,
              ...(parsed.festivalOffer || {}),
              enabled: parsed.festivalOffer?.enabled !== undefined
                ? (parsed.festivalOffer.enabled !== false && parsed.festivalOffer.enabled !== 'false' && parsed.festivalOffer.enabled !== 0 && parsed.festivalOffer.enabled !== '0')
                : false,
            },
          };
        }
      }
    } catch { }
    return DEFAULT_SITE_CONTENT;
  });
  const [loading, setLoading] = useState(true);

  const fetchContent = useCallback(async () => {
    try {
      const res = await apiService.get('/settings/get.php');
      if (res && res.data) {
        setContent((prev) => {
          const merged = {
            ...DEFAULT_SITE_CONTENT,
            ...res.data,
            siteIdentity: { ...DEFAULT_SITE_CONTENT.siteIdentity, ...(res.data.siteIdentity || {}) },
            announcementBanner: { ...DEFAULT_SITE_CONTENT.announcementBanner, ...(res.data.announcementBanner || {}) },
            topRibbon: { ...DEFAULT_SITE_CONTENT.topRibbon, ...(res.data.topRibbon || {}) },
            heroBanner: { ...DEFAULT_SITE_CONTENT.heroBanner, ...(res.data.heroBanner || {}) },
            jhumkaHero: {
              ...DEFAULT_SITE_CONTENT.jhumkaHero,
              ...(res.data.jhumkaHero || {}),
              guaranteeStrip: {
                ...DEFAULT_SITE_CONTENT.jhumkaHero.guaranteeStrip,
                ...(res.data.jhumkaHero?.guaranteeStrip || {}),
              },
            },
            catalogHeader: { ...DEFAULT_SITE_CONTENT.catalogHeader, ...(res.data.catalogHeader || {}) },
            combosHeader: { ...DEFAULT_SITE_CONTENT.combosHeader, ...(res.data.combosHeader || {}) },
            festivalOffer: {
              ...DEFAULT_SITE_CONTENT.festivalOffer,
              ...(res.data.festivalOffer || {}),
              enabled: res.data.festivalOffer?.enabled !== undefined
                ? (res.data.festivalOffer.enabled !== false && res.data.festivalOffer.enabled !== 'false' && res.data.festivalOffer.enabled !== 0 && res.data.festivalOffer.enabled !== '0')
                : true,
            },
            trustStrip: Array.isArray(res.data.trustStrip) && res.data.trustStrip.length > 0
              ? res.data.trustStrip
              : DEFAULT_SITE_CONTENT.trustStrip,
            mobileSlider: {
              ...DEFAULT_SITE_CONTENT.mobileSlider,
              ...(res.data.mobileSlider || {}),
              slides: Array.isArray(res.data.mobileSlider?.slides) && res.data.mobileSlider.slides.length > 0
                ? res.data.mobileSlider.slides
                : DEFAULT_SITE_CONTENT.mobileSlider.slides,
            },
            telemetryBanner: { ...DEFAULT_SITE_CONTENT.telemetryBanner, ...(res.data.telemetryBanner || {}) },
            customerSupport: { ...DEFAULT_SITE_CONTENT.customerSupport, ...(res.data.customerSupport || {}) },
            amazonStore: { ...DEFAULT_SITE_CONTENT.amazonStore, ...(res.data.amazonStore || {}) },
            seoTracking: { ...DEFAULT_SITE_CONTENT.seoTracking, ...(res.data.seoTracking || {}) },
          };
          try {
            localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify({ ...merged, _version: CONTENT_CACHE_VERSION }));
          } catch { }
          return merged;
        });
      }
    } catch (err) {
      console.warn('Could not load dynamic site content, using defaults/cached:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContent();

    const handleUpdate = (e) => {
      if (e?.detail) {
        setContent((prev) => {
          const incoming = e.detail;
          const merged = {
            ...prev,
            ...incoming,
            jhumkaHero: {
              ...prev.jhumkaHero,
              ...(incoming.jhumkaHero || {}),
              guaranteeStrip: {
                ...(prev.jhumkaHero?.guaranteeStrip || {}),
                ...(incoming.jhumkaHero?.guaranteeStrip || {}),
              },
            },
            festivalOffer: {
              ...prev.festivalOffer,
              ...(incoming.festivalOffer || {}),
              enabled: incoming.festivalOffer?.enabled !== undefined
                ? (incoming.festivalOffer.enabled !== false && incoming.festivalOffer.enabled !== 'false' && incoming.festivalOffer.enabled !== 0 && incoming.festivalOffer.enabled !== '0')
                : (prev.festivalOffer?.enabled ?? false),
            },
          };
          try {
            localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify({ ...merged, _version: CONTENT_CACHE_VERSION }));
          } catch { }
          return merged;
        });
      }
      fetchContent();
    };

    const handleStorage = (e) => {
      if (e.key === 'valerie_settings_updated') {
        fetchContent();
      }
    };

    window.addEventListener('valerie_settings_updated', handleUpdate);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('valerie_settings_updated', handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [fetchContent]);

  // Sync document title and favicon icon to live DOM
  useEffect(() => {
    // The admin's site title and description belong to the homepage; other pages set their own.
    const isHomepage = window.location.pathname === '/';
    if (isHomepage && content?.siteIdentity?.siteTitle) {
      document.title = content.siteIdentity.siteTitle;
    }
    if (content?.siteIdentity?.faviconUrl) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = content.siteIdentity.faviconUrl;
    }
    if (isHomepage && content?.siteIdentity?.metaDescription) {
      let meta = document.querySelector("meta[name='description']");
      if (meta) {
        meta.setAttribute('content', content.siteIdentity.metaDescription);
      }
    }
  }, [content?.siteIdentity]);

  // Sync Google Analytics 4 Measurement ID and Google Search Console verification tag
  useEffect(() => {
    if (content?.seoTracking?.googleAnalyticsId) {
      const gaId = content.seoTracking.googleAnalyticsId.trim();
      if (gaId && typeof window !== 'undefined' && typeof window.initGA4 === 'function') {
        window.initGA4(gaId);
      }
    }
    if (content?.seoTracking?.googleSearchConsoleTag) {
      let raw = content.seoTracking.googleSearchConsoleTag.trim();
      if (raw) {
        // If user pasted `<meta name="google-site-verification" content="XYZ" />`, extract XYZ
        const match = raw.match(/content=["']([^"']+)["']/i);
        const code = match ? match[1] : raw;
        let meta = document.getElementById('google-site-verification') || document.querySelector("meta[name='google-site-verification']");
        if (!meta) {
          meta = document.createElement('meta');
          meta.name = 'google-site-verification';
          meta.id = 'google-site-verification';
          document.getElementsByTagName('head')[0].appendChild(meta);
        }
        meta.setAttribute('content', code);
      }
    }
  }, [content?.seoTracking]);

  const storefrontContent = useMemo(() => cleanStorefrontCopy(content), [content]);

  return (
    <SiteContentContext.Provider value={{ content: storefrontContent, refreshContent: fetchContent, loading, DEFAULT_SITE_CONTENT }}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const context = useContext(SiteContentContext);
  if (!context) {
    return { content: DEFAULT_SITE_CONTENT, refreshContent: () => { }, loading: false, DEFAULT_SITE_CONTENT };
  }
  return context;
}
