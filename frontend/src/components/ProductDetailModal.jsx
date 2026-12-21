import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X, Star, ShieldCheck, Truck, RefreshCw, ShoppingBag, Heart,
  Check, ChevronRight, ChevronLeft, Share2, HelpCircle, AlertCircle,
  Play, Pause, Volume2, VolumeX, ArrowLeft, Maximize2, Gift
} from 'lucide-react';
import { normalizeMediaUrl, isVideoMedia } from '../utils/mediaUtils';
import { apiService } from '../services/api';
import { SEED_PRODUCTS } from '../data/seedCatalog';
import { useWishlist } from '../context/WishlistContext';
import { useSiteContent } from '../context/SiteContentContext';
import { trackGAViewItem } from '../utils/analytics';
import ProductReviewsSection from './ProductReviewsSection';
import ProductFaqs from './ProductFaqs';
import AmazonTrustBadge from './AmazonTrustBadge';
import FormattedDescription from './FormattedDescription';
import { setProductSeo, restorePageSeo } from '../utils/seo';

import googlePayIcon from '../assets/Payment_icons/google-pay.png';
import phonePeIcon from '../assets/Payment_icons/phone-pe.png';
import paytmIcon from '../assets/Payment_icons/paytm.png';

function PaymentAppLogos({ large = false }) {
  const iconSize = large ? 'w-[30px] h-[30px]' : 'w-6 h-6 sm:w-7 sm:h-7';
  return (
      <span className="flex items-center -space-x-1.5 sm:-space-x-2 shrink-0" aria-hidden="true">
        <span className={`relative z-10 ${iconSize} rounded-full bg-white border-[1.5px] border-white shadow-xs overflow-hidden flex items-center justify-center shrink-0`}>
          <img src={googlePayIcon} alt="" className="w-full h-full object-cover" />
        </span>
        <span className={`relative z-20 ${iconSize} rounded-full bg-[#5f259f] border-[1.5px] border-white shadow-xs overflow-hidden flex items-center justify-center shrink-0`}>
          <img src={phonePeIcon} alt="" className="w-full h-full object-cover" />
        </span>
        <span className={`relative z-30 ${iconSize} rounded-full bg-white border-[1.5px] border-white shadow-xs overflow-hidden flex items-center justify-center shrink-0`}>
          <img src={paytmIcon} alt="" className="w-full h-full object-cover" />
        </span>
      </span>
  );
}

function OrderNowButtonContent() {
  return (
    <>
      <span className="font-bold tracking-wider text-white text-xs sm:text-lg uppercase whitespace-nowrap">ORDER NOW</span>
      <PaymentAppLogos />
      <ChevronRight aria-hidden="true" className="w-4 h-4 sm:w-6 sm:h-6 text-white group-hover:translate-x-0.5 transition-transform shrink-0" strokeWidth={3} />
    </>
  );
}

// Helper to choose the initial default variant for a product.
// For Mystery Jar products, the "Classic Edition" (₹1,999) is selected by default as requested.
export function pickDefaultVariant(prod, slug = '') {
  if (!prod || !Array.isArray(prod.variants) || prod.variants.length === 0) {
    return null;
  }

  const isMystery = Boolean(
    slug === 'mystery-jewellery-jar' ||
    slug === 'mystery-jar' ||
    slug === 'valerie-signature-mystery-jar' ||
    prod.slug === 'mystery-jewellery-jar' ||
    prod.slug === 'mystery-jar' ||
    prod.category_slug === 'mystery-jar' ||
    prod.category_slug === 'mystery-box' ||
    (prod.category_name || '').toLowerCase().includes('mystery') ||
    (prod.name || '').toLowerCase().includes('mystery') ||
    (prod.sku || '').toLowerCase().includes('mjar') ||
    (prod.slug || '').toLowerCase().includes('mystery') ||
    (typeof slug === 'string' && slug.toLowerCase().includes('mystery'))
  );

  if (isMystery) {
    const byPrice = prod.variants.find((v) => Math.round(Number(v.price || 0)) === 1999);
    if (byPrice) return byPrice;

    const byTitle = prod.variants.find((v) => {
      const text = `${v.title || ''} ${v.option1_value || ''}`.toLowerCase();
      return text.includes('classic');
    });
    if (byTitle) return byTitle;

    if (prod.variants.length >= 2) {
      return prod.variants[1];
    }
  }

  return prod.variants[0];
}

export default function ProductDetailModal({ productSlug, initialProduct, onClose, onAddToCart, onBuyNow }) {
  const mobileScrollRef = useRef(null);
  const desktopScrollRef = useRef(null);
  const mobilePriceRef = useRef(null);
  const desktopActionRef = useRef(null);
  const [showMobilePriceBar, setShowMobilePriceBar] = useState(false);
  const [showDesktopPriceBar, setShowDesktopPriceBar] = useState(false);
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { content: siteContent } = useSiteContent();

  const findSeedProduct = (slug, initial) => {
    if (initial) return initial;
    if (!slug) return null;
    const cleanTarget = slug.toLowerCase().replace(/-6-pair|-5-pair/g, '');
    const isMystery = cleanTarget === 'mystery-jewellery-jar' || cleanTarget.includes('mystery');
    return SEED_PRODUCTS.find((p) => {
      if (p.slug === slug) return true;
      const cleanP = (p.slug || '').toLowerCase().replace(/-6-pair|-5-pair/g, '');
      if (cleanP === cleanTarget) return true;
      if (isMystery && (p.slug === 'mystery-jar' || p.category_slug === 'mystery-jar' || (p.name || '').toLowerCase().includes('mystery'))) return true;
      return false;
    }) || null;
  };

  // Find synchronous fallback from seed catalog to prevent empty screen or loading jump
  const fallbackProduct = findSeedProduct(productSlug, initialProduct);

  const [product, setProduct] = useState(fallbackProduct);
  const [loading, setLoading] = useState(!fallbackProduct);
  const [error, setError] = useState(null);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [userSelectedVariantId, setUserSelectedVariantId] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(() => pickDefaultVariant(fallbackProduct, productSlug));
  const [giftWrap, setGiftWrap] = useState(false);
  useEffect(() => { setGiftWrap(false); }, [productSlug]);
  useEffect(() => { let active = true; apiService.getPaymentSettings({ requireFresh: true }).then(s => { if (active) setPaySettings(s); }).catch(() => {}); return () => { active = false; }; }, []);
  const [addedNotice, setAddedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const [paySettings, setPaySettings] = useState(() => {
    try {
      const cached = localStorage.getItem('valerie_payment_settings_cache');
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return {
      cod_available: true,
      partial_cod_enabled: true,
      partial_advance: 49,
      online_payment_enabled: true,
      prepaid_discount: 50,
    };
  });

  useEffect(() => {
    const onSettingsUpdate = (e) => {
      if (e.detail) setPaySettings((prev) => ({ ...prev, ...e.detail }));
    };
    window.addEventListener('valerie_payment_settings_updated', onSettingsUpdate);
    return () => window.removeEventListener('valerie_payment_settings_updated', onSettingsUpdate);
  }, []);

  // Track Product View event
  useEffect(() => {
    if (product && product.id) {
      trackGAViewItem({
        ...product,
        price: selectedVariant?.price || product.price,
      });
    }
  }, [product?.id]);

  const videoRefMobile = useRef(null);
  const videoRefDesktop = useRef(null);
  const [videoReady, setVideoReady] = useState(false);

  // Track active viewport (desktop >= 768px vs mobile < 768px) to prevent dual playback/audio
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 768;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(min-width: 768px)');
    const onChange = (e) => setIsDesktop(e.matches);
    if (mql.addEventListener) {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    } else {
      mql.addListener(onChange);
      return () => mql.removeListener(onChange);
    }
  }, []);

  // Touch swipe detection for mobile gallery
  const [touchStartX, setTouchStartX] = useState(null);
  const handleTouchStart = (e) => {
    setTouchStartX(e.touches[0].clientX);
  };
  const handleTouchEnd = (e) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 45 && mediaItems.length > 1) {
      setSelectedMediaIndex((prev) => (prev < mediaItems.length - 1 ? prev + 1 : 0));
    } else if (diff < -45 && mediaItems.length > 1) {
      setSelectedMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaItems.length - 1));
    }
    setTouchStartX(null);
  };

  const wishlisted = isInWishlist(product?.id);

  // Sync state when productSlug changes or when initialProduct is passed
  useEffect(() => {
    setSelectedMediaIndex(0);
    setUserSelectedVariantId(null);
    if (initialProduct) {
      setProduct(initialProduct);
      if (initialProduct.variants && initialProduct.variants.length > 0) {
        setSelectedVariant(pickDefaultVariant(initialProduct, productSlug));
      }
      setLoading(false);
    } else {
      const isMysterySlug =
        productSlug === 'mystery-jewellery-jar' ||
        productSlug === 'mystery-jar' ||
        productSlug === 'valerie-signature-mystery-jar' ||
        (typeof productSlug === 'string' && productSlug.toLowerCase().includes('mystery'));

      const found = findSeedProduct(productSlug, null);

      if (found) {
        setProduct(found);
        if (found.variants && found.variants.length > 0) {
          setSelectedVariant(pickDefaultVariant(found, productSlug));
        }
        setLoading(false);
      }
    }
  }, [productSlug, initialProduct]);

  // Fetch full details from API in the background
  useEffect(() => {
    let isMounted = true;
    async function loadDetail() {
      try {
        const data = await apiService.getProductDetail(productSlug);
        if (isMounted) {
          if (data) {
            setProduct(data);
            if (data.variants && data.variants.length > 0) {
              setSelectedVariant((prev) => {
                if (userSelectedVariantId) {
                  const match = data.variants.find((v) => v.id === userSelectedVariantId);
                  if (match) return match;
                }
                return pickDefaultVariant(data, productSlug);
              });
            }
            setError(null);
          } else {
            // Only set error if no product is currently loaded (e.g. from seed or initialProduct)
            setProduct((prev) => {
              if (prev) {
                setError(null);
                return prev;
              }
              setError('This jewelry piece is currently inactive or not available on the storefront.');
              return null;
            });
          }
        }
      } catch (err) {
        if (isMounted) {
          setProduct((prev) => {
            if (prev) {
              setError(null);
              return prev;
            }
            setError(err.message || 'Unable to load product details');
            return null;
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (productSlug) {
      loadDetail();
    }
    return () => {
      isMounted = false;
    };
  }, [productSlug]);

  useEffect(() => {
    setShowMobilePriceBar(false);
    setShowDesktopPriceBar(false);
    if (!product || !productSlug) return;
    const observePrice = (priceRef, scrollRef, setVisible) => {
      if (!priceRef.current || !scrollRef.current) return null;
      const observer = new IntersectionObserver(([entry]) => {
        setVisible(!entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0));
      }, { root: scrollRef.current });
      observer.observe(priceRef.current);
      return observer;
    };
    const mobileObserver = observePrice(mobilePriceRef, mobileScrollRef, setShowMobilePriceBar);
    const desktopObserver = observePrice(desktopActionRef, desktopScrollRef, setShowDesktopPriceBar);
    return () => {
      mobileObserver?.disconnect();
      desktopObserver?.disconnect();
    };
  }, [productSlug, product]);

  // Lock background body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // ESC key listener for desktop
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!productSlug) return null;

  const handleAdd = () => {
    if (!product) return;
    if (onAddToCart) {
      onAddToCart({ ...product, giftWrap: giftWrap && paySettings.gift_wrap_enabled === true, giftWrapPrice: Number(paySettings.gift_wrap_price ?? 249) }, selectedVariant);
    }
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2200);
  };

  const handleBuyNow = () => {
    if (!product) return;
    const initialMode = 'full_prepaid';
    if (onBuyNow) {
      onBuyNow({ ...product, giftWrap: giftWrap && paySettings.gift_wrap_enabled === true, giftWrapPrice: Number(paySettings.gift_wrap_price ?? 249) }, selectedVariant, initialMode);
    } else if (onAddToCart) {
      onAddToCart({ ...product, giftWrap: giftWrap && paySettings.gift_wrap_enabled === true, giftWrapPrice: Number(paySettings.gift_wrap_price ?? 249) }, selectedVariant);
    }
  };

  const handleShare = async () => {
    const cleanSlug = (product?.slug || productSlug || '').replace(/^\/+/, '');
    const shareUrl = `${window.location.origin}/${cleanSlug}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product?.name || 'Valerie Jewels',
          text: `Check out ${product?.name} at Valerie Jewels:`,
          url: shareUrl,
        });
      } catch {
        // Silent cancel
      }
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2200);
    }
  };

  const basePrice = Number(selectedVariant?.price || product?.price || 0);
  const baseMrp = Number(selectedVariant?.mrp || product?.mrp || 0);
  const giftPackagingCharge = giftWrap && paySettings.gift_wrap_enabled === true
    ? Number(paySettings.gift_wrap_price ?? 249) : 0;
  // Display the selected package total; cart and checkout retain the base product price.
  const activePrice = Math.round((basePrice + giftPackagingCharge) * 100) / 100;
  const activeMrp = baseMrp > basePrice ? Math.round((baseMrp + giftPackagingCharge) * 100) / 100 : 0;

  // Build unified media items:
  // When product video is available, user sees the video of the product FIRST, then other product photos.
  // When product video is unavailable, product images are shown as it is.
  const mediaItems = useMemo(() => {
    if (!product) {
      return [
        {
          id: 'fallback-0',
          url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&h=1600&q=85',
          alt: 'Valerie Jewels',
          type: 'image',
          is_primary: 1,
        },
      ];
    }

    // 1. Process all raw image/media items from product
    let rawList = [];
    if (Array.isArray(product.images) && product.images.length > 0) {
      rawList = product.images
        .map((img, idx) => {
          const rawUrl = typeof img === 'string' ? img : (img.image_url || img.url);
          if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.trim() === '' || rawUrl === 'null' || rawUrl === 'undefined') {
            return null;
          }
          const url = normalizeMediaUrl(rawUrl);
          const isVideo = isVideoMedia(img) || isVideoMedia(url);
          return {
            id: img.id || `media-${idx}`,
            url,
            alt: img.alt_text || product.name,
            type: isVideo ? 'video' : 'image',
            is_primary: img.is_primary ?? (idx === 0 ? 1 : 0),
            display_order: img.display_order ?? idx,
          };
        })
        .filter(Boolean);
    } else if (product.primary_image) {
      const rawPri = product.primary_image;
      if (typeof rawPri === 'string' && rawPri.trim() !== '' && rawPri !== 'null' && rawPri !== 'undefined') {
        const normPri = normalizeMediaUrl(rawPri);
        const isPriVideo = isVideoMedia(normPri);
        rawList = [
          {
            id: 'primary-0',
            url: normPri,
            alt: product.name,
            type: isPriVideo ? 'video' : 'image',
            is_primary: 1,
            display_order: 0,
          },
        ];
      }
    }

    // 2. Identify video from product.video_url if available
    const rawVideoUrl = product.video_url && typeof product.video_url === 'string' && product.video_url.trim() !== '' && product.video_url !== 'null' && product.video_url !== 'undefined'
      ? product.video_url.trim()
      : null;
    const normVideoUrl = rawVideoUrl ? normalizeMediaUrl(rawVideoUrl) : null;

    // 3. Separate into videos and photos (images)
    const videos = [];
    const photos = [];

    // If explicit video_url exists, make it the main first video
    if (normVideoUrl) {
      videos.push({
        id: 'product-video-main',
        url: normVideoUrl,
        alt: `${product.name} Reel Showcase`,
        type: 'video',
        is_primary: 0,
      });
    }

    // Add remaining items from rawList
    for (const item of rawList) {
      if (item.type === 'video') {
        // Prevent adding duplicate if this video matches normVideoUrl
        if (!normVideoUrl || item.url !== normVideoUrl) {
          videos.push(item);
        }
      } else {
        photos.push(item);
      }
    }

    // Preserve original photo ordering (primary photo first, then display_order)
    photos.sort((a, b) => {
      if (b.is_primary !== a.is_primary) return (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0);
      return (a.display_order ?? 0) - (b.display_order ?? 0);
    });

    // 4. If product video is available: video of the product FIRST, then other product photos!
    // If product video is unavailable: show product images as it is!
    let finalList = [];
    if (videos.length > 0) {
      finalList = [...videos, ...photos];
    } else {
      finalList = photos;
    }

    // Fallback if empty
    if (finalList.length === 0) {
      finalList = [
        {
          id: 'fallback-0',
          url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&h=1600&q=85',
          alt: product.name || 'Valerie Jewels',
          type: 'image',
          is_primary: 1,
        },
      ];
    }

    return finalList;
  }, [product]);

  // List of indices for photo-only slides (used for zoom lightbox navigation)
  const photoIndices = useMemo(() => {
    return mediaItems
      .map((item, idx) => (item.type !== 'video' ? idx : null))
      .filter((idx) => idx !== null);
  }, [mediaItems]);

  const activeMedia = mediaItems[selectedMediaIndex] || mediaItems[0];
  const videoPosterUrl = useMemo(
    () => mediaItems.find((item) => item.type !== 'video')?.url || null,
    [mediaItems]
  );

  useEffect(() => {
    setVideoReady(false);
  }, [activeMedia?.url]);

  const handleVideoLoadedMetadata = (e) => {
    const v = e.currentTarget;
    v.defaultMuted = true;
    v.muted = isMuted;
    const p = v.play();
    if (p !== undefined) {
      p.then(() => setIsPlaying(true)).catch(() => {
        v.muted = true;
        setIsMuted(true);
        v.play().then(() => setIsPlaying(true)).catch(() => {});
      });
    }
  };

  const handleAttachVideo = (el, viewType) => {
    if (viewType === 'desktop') {
      videoRefDesktop.current = el;
    } else {
      videoRefMobile.current = el;
    }
    if (!el) return;

    // Direct DOM-level property assignment to guarantee bypass of browser autoplay policies
    el.defaultMuted = true;
    el.muted = isMuted;
    el.playsInline = true;

    // Immediately trigger playback
    const startPlay = () => {
      el.muted = isMuted;
      const p = el.play();
      if (p !== undefined) {
        p.then(() => {
          setIsPlaying(true);
        }).catch(() => {
          // If browser blocked with sound, force mute and retry instantly
          el.muted = true;
          setIsMuted(true);
          el.play().then(() => {
            setIsPlaying(true);
          }).catch(() => {});
        });
      }
    };

    startPlay();
  };

  const toggleMute = (e) => {
    e?.stopPropagation?.();
    const next = !isMuted;
    setIsMuted(next);

    const activeVid = isDesktop ? videoRefDesktop.current : videoRefMobile.current;
    const inactiveVid = isDesktop ? videoRefMobile.current : videoRefDesktop.current;

    if (activeVid) {
      activeVid.muted = next;
    }
    // Strictly ensure the inactive viewport video is muted and paused
    if (inactiveVid) {
      inactiveVid.muted = true;
      inactiveVid.pause();
    }
  };

  const togglePlay = (e) => {
    e?.stopPropagation?.();
    const activeVid = isDesktop ? videoRefDesktop.current : videoRefMobile.current;
    if (!activeVid) return;

    if (activeVid.paused) {
      activeVid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      activeVid.pause();
      setIsPlaying(false);
    }
  };

  // Sync autoplay when switching media slides or viewport (strictly isolated to active viewport)
  useEffect(() => {
    setIsPlaying(true);
    if (activeMedia?.type === 'video') {
      const timer = setTimeout(() => {
        const activeVid = isDesktop ? videoRefDesktop.current : videoRefMobile.current;
        const inactiveVid = isDesktop ? videoRefMobile.current : videoRefDesktop.current;

        // Stop and mute the inactive video ref completely to prevent any duplicate audio stream
        if (inactiveVid) {
          inactiveVid.pause();
          inactiveVid.muted = true;
        }

        // Play only the active video element with direct DOM-level unblocking
        if (activeVid) {
          activeVid.defaultMuted = true;
          activeVid.muted = isMuted;
          const p = activeVid.play();
          if (p !== undefined) {
            p.then(() => setIsPlaying(true)).catch(() => {
              activeVid.muted = true;
              setIsMuted(true);
              activeVid.play().then(() => setIsPlaying(true)).catch(() => {});
            });
          }
        }
      }, 50);
      return () => clearTimeout(timer);
    } else {
      // If active media is an image, ensure all video streams are halted and muted
      if (videoRefMobile.current) {
        videoRefMobile.current.pause();
        videoRefMobile.current.muted = true;
      }
      if (videoRefDesktop.current) {
        videoRefDesktop.current.pause();
        videoRefDesktop.current.muted = true;
      }
    }
  }, [selectedMediaIndex, activeMedia?.url, isDesktop, isMuted]);

  // Clean up and stop video audio when modal unmounts
  useEffect(() => {
    return () => {
      if (videoRefMobile.current) {
        try {
          videoRefMobile.current.pause();
          videoRefMobile.current.muted = true;
          videoRefMobile.current.removeAttribute('src');
          videoRefMobile.current.load();
        } catch (e) {}
      }
      if (videoRefDesktop.current) {
        try {
          videoRefDesktop.current.pause();
          videoRefDesktop.current.muted = true;
          videoRefDesktop.current.removeAttribute('src');
          videoRefDesktop.current.load();
        } catch (e) {}
      }
    };
  }, []);

  // Check if current product is a mystery box / mystery jar item
  const isMysteryProduct = Boolean(
    productSlug === 'mystery-jewellery-jar' ||
    product?.category_slug === 'mystery-jar' ||
    product?.category_slug === 'mystery-box' ||
    (product?.category_name || '').toLowerCase().includes('mystery') ||
    (product?.name || '').toLowerCase().includes('mystery') ||
    (product?.sku || '').toLowerCase().includes('mjar') ||
    (product?.slug || '').toLowerCase().includes('mystery')
  );

  // Dynamic SEO head tags, canonical link, and JSON-LD schema for Google Rich Results
  useEffect(() => {
    if (product) {
      setProductSeo(product, selectedVariant);
    }
    return () => {
      restorePageSeo();
    };
  }, [product, selectedVariant]);

  // Helper to format product title into clean Title Case (e.g. "mystery jar" -> "Mystery Jar")
  const formatProductTitle = (str) => {
    if (!str) return '';
    return str.replace(/\b([a-z])/g, (m) => m.toUpperCase());
  };

  // Helper to parse variant attributes cleanly (especially for Mystery Jar tiers & surprise pieces)
  const parseVariantData = (v, isMysteryJar) => {
    const rawTitle = v?.title || v?.option1_value || '';
    if (!isMysteryJar) {
      return {
        tierName: rawTitle,
        pieceBadge: '',
        isMystery: false,
      };
    }

    // Extract piece count from parentheses e.g. (5/6 Surprise Pieces) or (18 Pieces)
    const parenMatch = rawTitle.match(/\(([^)]+)\)/);
    let pieceBadge = parenMatch ? parenMatch[1].trim() : '';

    if (!pieceBadge) {
      const pieceMatch = rawTitle.match(/(\d+[\s\-\/]+\d*|\d+)\s*(surprise\s*)?(pieces|piece|pcs|items)/i);
      if (pieceMatch) pieceBadge = pieceMatch[0].trim();
    }

    // Remove parenthetical piece count for tier title
    let cleanName = rawTitle.replace(/\(([^)]+)\)/, '').trim();
    // Strip redundant 'mystery jar' or 'mystery box'
    cleanName = cleanName.replace(/\s*(mystery\s*(jar|box))\s*/i, ' ').trim();

    // If tier name is short like 'Mini', 'Classic', 'Custom', append 'Edition'
    let tierName = cleanName;
    if (tierName && !/edition|size|tier|pack|jar/i.test(tierName)) {
      tierName = `${tierName} Edition`;
    }
    if (!tierName) tierName = rawTitle;

    // Title case
    tierName = tierName.replace(/\b([a-z])/g, (m) => m.toUpperCase());

    // Beautify pieceBadge
    if (pieceBadge) {
      pieceBadge = pieceBadge.replace(/(\d+)\s*\/\s*(\d+)/, '$1–$2');
      pieceBadge = pieceBadge.replace(/\b([a-z])/g, (m) => m.toUpperCase());
    }

    return {
      tierName,
      pieceBadge,
      isMystery: true,
    };
  };

  const activeDiscount = activeMrp > activePrice && activeMrp > 0
    ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
    : 0;
  const activeSavings = activeMrp > activePrice
    ? Math.round(activeMrp - activePrice)
    : 0;

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MOBILE FULL-SCREEN PDP EXPERIENCE (< md screens)                      */}
      {/* 3-tier architecture: Pinned Header, Momentum Scroll Body, Pinned Footer   */}
      {/* ========================================================================= */}
      <div className="md:hidden fixed inset-0 z-50 bg-white flex flex-col">

        {/* Sticky Mobile Header */}
        <header className="shrink-0 h-14 bg-white/95 backdrop-blur-md border-b border-brand-border px-4 flex items-center justify-between z-20">
          <button
            onClick={onClose}
            className="flex items-center space-x-1.5 py-2 px-2 -ml-2 text-brand-tertiary hover:text-brand-primary active:scale-95 transition-all"
            aria-label="Back to catalog"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2]" />
            <span className="text-xs font-semibold">Back</span>
          </button>

          {/* Center Brand Logo */}
          <img
            src="/valerie.png"
            alt="VALERIÉ"
            className="h-6 w-auto object-contain"
          />

          {/* Action Cluster (Share + Wishlist) */}
          <div className="flex items-center space-x-1 -mr-1">
            <button
              onClick={handleShare}
              className="p-2 text-brand-tertiary hover:text-brand-primary active:scale-90 transition-all rounded-full"
              title="Share piece"
              aria-label="Share product"
            >
              <Share2 className="w-4 h-4 stroke-[1.8]" />
            </button>
            <button
              onClick={() => product && toggleWishlist(product)}
              className={`p-2 rounded-full transition-all active:scale-90 ${
                wishlisted ? 'text-rose-500' : 'text-brand-tertiary hover:text-brand-primary'
              }`}
              title={wishlisted ? 'Saved' : 'Save to Wishlist'}
              aria-label="Wishlist toggle"
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 stroke-rose-500' : 'stroke-[1.8]'}`} />
            </button>
          </div>
        </header>

        {/* Admin Preview Mode Notice Banner */}
        {Boolean(product && (product.is_preview || Number(product.is_active) === 0)) && (
          <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-md z-30 shrink-0 border-b border-amber-500/40">
            <div className="flex items-center space-x-2">

              <div>
                <span className="font-bold uppercase tracking-wider text-[10px] bg-black/30 px-1.5 py-0.5 rounded mr-1.5">
                  ADMIN PREVIEW
                </span>
                <span className="text-amber-100 text-[11px]">
                  This product is currently <strong>HIDDEN</strong> from the live storefront. Only authorized admins can see this preview.
                </span>
              </div>
            </div>
          </div>
        )}

        {loading && !product ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 p-12">
            <div className="w-10 h-10 border-2 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
            <p className="text-xs font-caps uppercase tracking-wider text-brand-muted">Loading Piece Details...</p>
          </div>
        ) : error && !product ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center space-y-4">
            <p className="text-sm text-red-600 font-semibold">{error}</p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-brand-primary text-white text-xs font-caps uppercase tracking-wider font-bold rounded-xl shadow-md active:scale-95 transition-all"
            >
              Return to Catalog
            </button>
          </div>
        ) : !product ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FAF5FF] border border-[#E9D5FF] flex items-center justify-center text-2xl shadow-sm">

            </div>
            <h3 className="font-serif text-lg font-bold text-brand-primary">Jewelry Piece Not Found</h3>
            <p className="text-xs text-brand-muted max-w-xs leading-relaxed">
              We couldn't locate this piece in the showcase. It may have been updated or moved.
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-brand-primary text-white text-xs font-caps uppercase tracking-wider font-bold rounded-xl shadow-md hover:bg-brand-primary-hover active:scale-95 transition-all"
            >
              Explore Collection
            </button>
          </div>
        ) : product ? (
          <div ref={mobileScrollRef} className="flex-1 overflow-y-auto overscroll-contain">

            {/* Edge-to-Edge Hero Media Stage: 1:1 Square Aspect Ratio */}
            <div className="w-full px-4 pt-3 pb-1 flex flex-col items-center">
              <div
                className="relative w-full max-w-[400px] sm:max-w-[440px] aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-white shadow-sm border border-brand-border/60 select-none"
                style={{ aspectRatio: '1 / 1', minHeight: '320px' }}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {activeMedia.type === 'video' ? (
                  !isDesktop ? (
                    <div
                      onClick={togglePlay}
                      className="absolute inset-0 w-full h-full flex items-center justify-center cursor-pointer select-none bg-[#FAF8FC] overflow-hidden"
                    >
                      {!videoReady && videoPosterUrl && (
                        <img
                          src={videoPosterUrl}
                          alt={product.name || 'Valerie Jewels'}
                          className="absolute inset-0 w-full h-full object-cover rounded-2xl"
                        />
                      )}
                      {!videoReady && (
                        <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[10px] font-semibold tracking-wide flex items-center space-x-1.5 pointer-events-none">
                          <span className="w-2.5 h-2.5 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                          <span>Loading reel...</span>
                        </div>
                      )}
                      {/* Full-bleed Vertical Video Reel that fills the square player */}
                      <video
                        key={`video-mobile-${activeMedia.url}`}
                        ref={(el) => handleAttachVideo(el, 'mobile')}
                        src={activeMedia.url}
                        poster={videoPosterUrl || undefined}
                        muted={isMuted}
                        defaultMuted
                        autoPlay
                        loop
                        playsInline
                        preload="auto"
                        onLoadedMetadata={handleVideoLoadedMetadata}
                        onLoadedData={() => setVideoReady(true)}
                        onCanPlay={() => setVideoReady(true)}
                        onPlay={() => {
                          setVideoReady(true);
                          setIsPlaying(true);
                        }}
                        onPause={() => {
                          if (!isDesktop) setIsPlaying(false);
                        }}
                        className={`w-full h-full object-cover rounded-2xl transition-opacity duration-200 ${videoReady ? 'opacity-100' : 'opacity-0'}`}
                      />



                      {/* Audio Mute/Unmute Toggle */}
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="absolute bottom-3 left-3 z-20 p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition-all shadow-md active:scale-90"
                        title={isMuted ? 'Unmute video audio' : 'Mute audio'}
                        aria-label="Toggle audio mute"
                      >
                        {isMuted ? <VolumeX className="w-4 h-4 text-white/90" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                      </button>

                      {/* Play/Pause Overlay */}
                      {!isPlaying && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 backdrop-blur-2xs pointer-events-none">
                          <div className="w-12 h-12 rounded-full bg-white/90 text-brand-tertiary flex items-center justify-center shadow-xl">
                            <Play className="w-6 h-6 fill-current ml-0.5" />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null
                ) : (
                  <div
                    onClick={() => setLightboxOpen(true)}
                    className="absolute inset-0 w-full h-full bg-white cursor-zoom-in group overflow-hidden flex items-center justify-center"
                  >
                    <img
                      src={activeMedia.url}
                      alt={activeMedia.alt || product.name}
                      className="w-full h-full object-cover object-center transition-all duration-300 select-none"
                    />

                    {/* Badges Overlay */}
                    {Boolean(product.is_anti_tarnish) && !isMysteryProduct ? (
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10 pointer-events-none">
                        <span className="px-2.5 py-0.5 rounded-full text-[8.5px] font-caps uppercase tracking-wider font-semibold bg-white/95 text-brand-tertiary shadow-sm flex items-center gap-1 w-fit">
                          <ShieldCheck className="w-3 h-3 text-brand-primary" />
                          Anti-Tarnish Polish
                        </span>
                      </div>
                    ) : isMysteryProduct ? (
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10 pointer-events-none">
                        <span className="px-2.5 py-0.5 rounded-full text-[8.5px] font-caps uppercase tracking-wider font-semibold bg-purple-900/90 text-white backdrop-blur-xs shadow-sm flex items-center gap-1 w-fit">

                          Curated Mystery Jar
                        </span>
                      </div>
                    ) : null}

                    {/* Tap to Zoom indicator */}
                    <div className="absolute bottom-3 left-3 px-2 py-1 rounded-full bg-black/50 backdrop-blur-xs text-white text-[9px] flex items-center gap-1 font-medium pointer-events-none">
                      <Maximize2 className="w-3 h-3" />
                      <span>Tap to zoom</span>
                    </div>
                  </div>
                )}

                {/* Left & Right Circular Arrow Buttons (Matching Reference) */}
                {mediaItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaItems.length - 1));
                      }}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-brand-tertiary shadow-md flex items-center justify-center border border-brand-border/40 transition-all active:scale-90 cursor-pointer z-20"
                      title="Previous media"
                      aria-label="Previous slide"
                    >
                      <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMediaIndex((prev) => (prev < mediaItems.length - 1 ? prev + 1 : 0));
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-brand-tertiary shadow-md flex items-center justify-center border border-brand-border/40 transition-all active:scale-90 cursor-pointer z-20"
                      title="Next media"
                      aria-label="Next slide"
                    >
                      <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </>
                )}
              </div>

              {/* Centered Pagination Dots (Matching Reference: Elongated Active Pill) */}
              {mediaItems.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-3 pb-1">
                  {mediaItems.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedMediaIndex(idx)}
                      className={`transition-all duration-300 rounded-full cursor-pointer ${
                        selectedMediaIndex === idx
                          ? 'w-6 h-1.5 bg-[#26153D]'
                          : 'w-1.5 h-1.5 bg-gray-300 hover:bg-gray-400'
                      }`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Horizontal Thumbnail Selector Track: 1:1 Square Thumbnails */}
            {mediaItems.length > 1 && (
              <div className="flex items-center gap-2.5 px-4 py-2 overflow-x-auto no-scrollbar bg-white border-b border-brand-border/60">
                {mediaItems.map((item, idx) => {
                  const isSelected = selectedMediaIndex === idx;
                  const isVideo = item.type === 'video';
                  return (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => setSelectedMediaIndex(idx)}
                      className={`relative w-14 h-14 aspect-square rounded-xl p-0.5 transition-all shrink-0 cursor-pointer bg-white outline-none select-none ${
                        isSelected
                          ? 'border-2 border-brand-primary shadow-sm ring-2 ring-brand-primary/20'
                          : 'border border-brand-border/80 opacity-65 hover:opacity-100'
                      }`}
                      aria-label={`View media ${idx + 1}`}
                    >
                      <div className="w-full h-full rounded-[9px] overflow-hidden bg-[#1f1b26] flex items-center justify-center relative">
                        {isVideo ? (
                          <>
                            <video src={item.url} poster={videoPosterUrl || undefined} preload="none" muted className="w-full h-full object-cover pointer-events-none" />
                            <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                              <div className="w-4 h-4 rounded-full bg-white/90 text-brand-tertiary flex items-center justify-center shadow-xs">
                                <Play className="w-2 h-2 fill-current ml-0.5" />
                              </div>
                            </div>
                            <span className="absolute bottom-0.5 inset-x-0 text-center text-[7px] font-extrabold bg-brand-primary text-white tracking-wider">
                              REEL
                            </span>
                          </>
                        ) : (
                          <img
                            src={item.url}
                            alt={item.alt || product.name}
                            className="w-full h-full object-cover object-center pointer-events-none select-none"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Product Body Information */}
            <div className="px-4 py-5 space-y-5 pb-6">

              {/* Category & Rating */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-caps uppercase tracking-[0.16em] text-brand-primary font-bold">
                  {product.category_name || 'Everyday Luxury'}
                </span>
                <div
                  onClick={() => {
                    document.getElementById('product-reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="flex items-center space-x-1 text-black cursor-pointer hover:opacity-80 transition-opacity"
                  title="View Customer Reviews"
                >
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${
                        i < Math.round(Number(product.rating_avg || product.rating_summary?.average_rating || 4.9))
                          ? 'fill-current'
                          : 'fill-gray-200 text-gray-200'
                      }`}
                    />
                  ))}
                  <span className="text-xs text-brand-muted ml-1 font-medium">
                    {Number(product.rating_avg || product.rating_summary?.average_rating || 4.9).toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Title */}
              <h1 className="type-product font-sans text-brand-tertiary capitalize">
                {formatProductTitle(product.name)}
              </h1>

              {/* Price Row */}
              <div ref={mobilePriceRef} className="space-y-1 pb-3.5 border-b border-brand-border/80">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-2xl font-bold text-brand-tertiary">
                    ₹{activePrice.toLocaleString('en-IN')}
                  </span>
                  {activeMrp > activePrice && (
                    <span className="text-sm text-brand-muted line-through font-light">
                      ₹{activeMrp.toLocaleString('en-IN')}
                    </span>
                  )}
                  {activeDiscount > 0 && (
                    <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 shadow-2xs">
                      Save {activeDiscount}% (₹{activeSavings.toLocaleString('en-IN')} OFF)
                    </span>
                  )}
                  <span className="text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    <Truck className="w-3 h-3 text-emerald-600" />
                    Free Delivery
                  </span>
                </div>
                {giftWrap && paySettings.gift_wrap_enabled === true && <p role="status" className="text-xs text-brand-primary">Includes ₹{giftPackagingCharge.toLocaleString('en-IN')} gift packaging</p>}
                <p className="text-[10px] text-brand-muted font-light">
                  Inclusive of all taxes • Zero hidden shipping fees
                </p>
              </div>

              {/* Variant / Size Selector (Specially Tailored for Mystery Jar & Multi-Size Pieces) */}
              {product.variants && product.variants.length > 0 && (() => {
                const isMysteryJar = isMysteryProduct;
                const activeParsed = parseVariantData(selectedVariant, isMysteryJar);

                return (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-caps uppercase tracking-wider font-bold text-brand-tertiary flex items-center gap-1.5">

                        <span>{isMysteryJar ? 'Select Mystery Jar Size / Edition:' : `Select ${product.variants[0]?.option1_name || 'Size / Option'}:`}</span>
                      </span>
                      <span className="text-brand-primary font-bold text-xs bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200 shadow-2xs">
                        {activeParsed.tierName} {activeParsed.pieceBadge ? `• ${activeParsed.pieceBadge}` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {product.variants.map((v, idx) => {
                        const isSelected = selectedVariant?.id === v.id;
                        const vPrice = Number(v.price || product.price || 0);
                        const vMrp = Number(v.mrp || product.mrp || 0);
                        const vDiscount = vMrp > vPrice && vMrp > 0 ? Math.round(((vMrp - vPrice) / vMrp) * 100) : 0;
                        const isLowStock = v.stock_quantity !== undefined && Number(v.stock_quantity) > 0 && Number(v.stock_quantity) <= 10;
                        const parsed = parseVariantData(v, isMysteryJar);
                        const isPopular = isMysteryJar && product.variants.length === 3 && idx === 1;

                        return (
                          <div
                            key={v.id}
                            onClick={() => {
                              setSelectedVariant(v);
                              setUserSelectedVariantId(v.id);
                            }}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer select-none text-left relative flex flex-col justify-between ${
                              isSelected
                                ? 'bg-white border-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                                : 'bg-white border-brand-border/80 hover:border-brand-primary/40 hover:bg-[#FAF8FC]'
                            }`}
                          >
                            {isPopular && (
                              <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-brand-primary to-purple-700 text-white text-[8.5px] font-caps uppercase tracking-wider font-bold px-2 py-0.5 rounded-full shadow-xs whitespace-nowrap">
                                ★ Most Popular
                              </div>
                            )}

                            <div>
                              <div className="flex items-start justify-between gap-1 mb-1">
                                <span className={`text-xs font-bold leading-tight ${isSelected ? 'text-brand-primary' : 'text-brand-tertiary'}`}>
                                  {parsed.tierName}
                                </span>
                                <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                                  isSelected ? 'bg-brand-primary border-brand-primary text-white' : 'border-gray-300 bg-white'
                                }`}>
                                  {isSelected && <Check className="w-2 h-2 stroke-[3]" />}
                                </div>
                              </div>

                              {parsed.pieceBadge && (
                                <div className="mb-1.5">
                                  <span className={`inline-flex items-center gap-1 text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${
                                    isSelected
                                      ? 'bg-purple-100 text-purple-900 border-purple-200'
                                      : 'bg-gray-100 text-gray-700 border-gray-200'
                                  }`}>
                                     {parsed.pieceBadge}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="pt-0.5">
                              <div className="flex items-baseline space-x-1.5">
                                <span className="text-sm font-bold text-brand-tertiary">
                                  ₹{Math.round(vPrice).toLocaleString('en-IN')}
                                </span>
                                {vMrp > vPrice && (
                                  <span className="text-[10.5px] text-brand-muted line-through font-light">
                                    ₹{Math.round(vMrp).toLocaleString('en-IN')}
                                  </span>
                                )}
                              </div>

                              <div className="mt-1 flex items-center justify-between">
                                {vDiscount > 0 && (
                                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                    Save {vDiscount}%
                                  </span>
                                )}
                                {isLowStock && (
                                  <span className="text-[9px] font-semibold text-amber-700">
                                    Only {v.stock_quantity} left!
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {isMysteryProduct && (
                      <div className="p-3.5 rounded-2xl bg-white border border-brand-primary/20 shadow-2xs space-y-2">
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-brand-primary">

                          <span className="font-caps tracking-wider uppercase">Mystery Value Guarantee</span>
                        </div>
                        <p className="text-[11px] text-brand-tertiary leading-relaxed font-normal">
                          Handpicked surprises guaranteed to be worth at least <strong>2× what you pay</strong>. Zero duplicate pieces, 100% unboxing happiness!
                        </p>
                        <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[9.5px]">
                          <div className="p-1.5 rounded-lg bg-white border border-purple-100 flex flex-col items-center text-center">

                            <span className="font-bold text-brand-tertiary mt-0.5">2× Value</span>
                            <span className="text-[8.5px] text-brand-muted">Guaranteed</span>
                          </div>
                          <div className="p-1.5 rounded-lg bg-white border border-purple-100 flex flex-col items-center text-center">

                            <span className="font-bold text-brand-tertiary mt-0.5">No Duplicates</span>
                            <span className="text-[8.5px] text-brand-muted">Curated mix</span>
                          </div>
                          <div className="p-1.5 rounded-lg bg-white border border-purple-100 flex flex-col items-center text-center">

                            <span className="font-bold text-brand-tertiary mt-0.5">Keepsake Jar</span>
                            <span className="text-[8.5px] text-brand-muted">Included</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {paySettings.gift_wrap_enabled === true && paySettings.checkout_engine !== 'shiprocket_fastrr' && <section className="border-t border-brand-border pt-4 space-y-3">
                <div className="flex justify-between text-sm"><span className="font-bold text-brand-tertiary">Make it a gift</span><span className="text-brand-muted">Optional</span></div>
                <label className={`flex items-center gap-3 p-3 sm:p-4 border rounded-xl cursor-pointer transition-colors ${giftWrap ? 'border-brand-primary bg-brand-primary-light' : 'border-brand-border bg-white'}`}>
                  <span className="w-12 h-12 rounded-lg bg-brand-primary-light flex items-center justify-center shrink-0 text-brand-primary"><Gift className="w-7 h-7" strokeWidth={1.5} /></span>
                  <span className="flex-1 min-w-0"><span className="block text-sm font-bold">Premium gift wrapping</span><span className="block text-xs text-brand-muted mt-1">Extra gift wrapping. Any included jewellery box is already part of the product price.</span><span className="block text-sm font-bold mt-1">+₹{Number(paySettings.gift_wrap_price ?? 249).toLocaleString('en-IN')} <span className="text-xs font-normal text-brand-muted">per unit</span></span></span>
                  <input type="checkbox" checked={giftWrap} onChange={e => setGiftWrap(e.target.checked)} className="w-5 h-5 shrink-0 accent-brand-primary" />
                </label>
              </section>}
              {/* Material Specification / Curation Details Card */}
              <div className="p-3.5 rounded-2xl bg-white border border-brand-border/90 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-caps uppercase tracking-wider text-brand-tertiary font-bold flex items-center gap-1.5">
                    {isMysteryProduct ? <Gift className="w-3.5 h-3.5 text-brand-primary" /> : <ShieldCheck className="w-3.5 h-3.5 text-brand-primary" />}
                    <span>{isMysteryProduct ? 'Mystery Curation Details' : 'Material Specification'}</span>
                  </span>
                  {isMysteryProduct ? (
                    <span className="text-[10px] font-semibold text-brand-primary bg-brand-primary-light px-2 py-0.5 rounded">
                      Surprise Edition
                    </span>
                  ) : Boolean(siteContent?.heroBanner?.trustPoint1 && siteContent.heroBanner.trustPoint1.trim()) && (
                    <span className="text-[10px] font-semibold text-brand-primary bg-brand-primary-light px-2 py-0.5 rounded">
                      {siteContent.heroBanner.trustPoint1.trim()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-brand-tertiary font-medium">
                  {isMysteryProduct
                    ? (product.material &&
                       !product.material.toLowerCase().includes('18k gold plated') &&
                       !product.material.toLowerCase().includes('18 gold plated') &&
                       !product.material.toLowerCase().includes('anti-tarnish')
                        ? product.material
                        : 'Assorted Beads, Chains & Playful Accessories')
                    : (product.material &&
                       !product.material.toLowerCase().includes('18k gold plated') &&
                       !product.material.toLowerCase().includes('18 gold plated')
                        ? product.material
                        : 'Oxidized Jewellery')}
                </p>
                <p className="text-[11px] text-brand-muted font-light leading-relaxed">
                  {isMysteryProduct
                    ? 'Handcrafted with oxidized material, crystal beads, and gold-tone charms. Every jar contains a unique, non-repeating mix curated for pure unboxing excitement!'
                    : 'Safe for water, perfume, and daily wear without fading, rusting, or causing green skin marks.'}
                </p>
                {isMysteryProduct && (
                  <div className="pt-0.5 flex flex-wrap gap-1.5 text-[9.5px]">
                    <span className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-purple-200/60 text-purple-900 font-medium">
                       Hypoallergenic & Skin-Friendly
                    </span>
                    <span className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-purple-200/60 text-purple-900 font-medium">
                       Signature Glass Keepsake Jar
                    </span>
                  </div>
                )}
              </div>

              {/* Free All-India Delivery & 6-7 Days Easy Returns (Placed directly under Material Specification) */}
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl border border-brand-border bg-white flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <Truck className="w-4 h-4 text-brand-primary shrink-0" />
                    <div>
                      <span className="font-semibold text-brand-tertiary block text-[11.5px]">Free All-India Delivery</span>
                      <span className="text-[10px] text-brand-muted font-light">Arrives in 5–7 working days via Shiprocket</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-brand-border bg-white flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-semibold text-brand-tertiary block text-[11.5px]">6–7 Days Easy Returns</span>
                      <span className="text-[10px] text-brand-muted font-light">Uncut continuous 360° unboxing video required</span>
                    </div>
                  </div>
                </div>

                {!isMysteryProduct && <AmazonTrustBadge variant="pdp" />}
              </div>

              {/* Description Content (Placed under Delivery & Returns) */}
              <div className="space-y-1.5 text-xs text-brand-tertiary/90 leading-relaxed font-light">
                <div className="font-caps uppercase tracking-wider text-brand-muted text-[10px] font-bold">
                  About This Piece
                </div>
                <FormattedDescription content={product.description || product.short_description} />
              </div>

              {/* Customer Reviews Section */}
              <ProductReviewsSection
                productId={product.id}
                productSlug={product.slug}
                initialReviews={product.reviews || []}
                initialSummary={product.rating_summary}
              />

              <ProductFaqs isJhumkhaBox={/jhumkha|jhumka/i.test(`${product.category_slug || ''} ${product.category_name || ''}`)} />

            </div>

            {/* Mobile Link Copied Toast */}
            {copiedNotice && (
              <div className="fixed top-16 inset-x-4 z-40 bg-brand-tertiary text-white text-xs px-4 py-2.5 rounded-xl text-center shadow-2xl animate-fade-in">
                Link copied to clipboard!
              </div>
            )}

          </div>
        ) : null}

        {/* Persistent selected-product price and checkout action. */}
        {product && (
          <div className={`pdp-buy-bar shrink-0 min-h-[92px] bg-white border-t border-brand-border px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] flex items-center z-20 ${showMobilePriceBar ? 'has-price' : ''}`}>
            <div className="pdp-price-details min-w-0" aria-live="polite" aria-hidden={!showMobilePriceBar}>
              <p className="text-xs text-brand-muted truncate">{product.name}{selectedVariant?.name ? ` · ${selectedVariant.name}` : ''}</p>
              <div className="flex items-baseline whitespace-nowrap overflow-hidden gap-x-2 mt-1">
                <span className="text-xl font-extrabold text-brand-tertiary">₹{Number(activePrice).toLocaleString('en-IN')}</span>
                {Number(activeMrp) > Number(activePrice) && <span className="text-sm text-brand-muted line-through">₹{Number(activeMrp).toLocaleString('en-IN')}</span>}
              </div>
            </div>
            <button type="button" onClick={handleBuyNow} className={`pdp-buy-button min-h-[58px] px-4 rounded-xl bg-[#372248] hover:bg-[#2c1a38] text-white font-bold flex items-center justify-center gap-2 ${showMobilePriceBar ? 'text-base' : 'text-lg'}`}>Buy now <PaymentAppLogos large={!showMobilePriceBar} /></button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. DESKTOP FULL-SCREEN PDP EXPERIENCE (>= md screens)                     */}
      {/* Edge-to-edge flagship layout utilizing 100% of the desktop screen         */}
      {/* ========================================================================= */}
      <div className="hidden md:flex fixed inset-0 z-50 bg-white flex-col overflow-hidden animate-fade-in">

        {/* Desktop Sticky Header across 100% width */}
        <header className="shrink-0 h-16 bg-white/95 backdrop-blur-md border-b border-brand-border px-8 flex items-center justify-between z-20">
          <div className="flex items-center space-x-4 min-w-[240px]">
            <button
              onClick={onClose}
              className="flex items-center space-x-2 py-1.5 px-3 rounded-xl bg-brand-surface hover:bg-brand-primary-light text-brand-tertiary hover:text-brand-primary transition-all border border-brand-border/60 text-xs font-semibold cursor-pointer group"
              aria-label="Back to catalog"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Store</span>
            </button>

            {product && (
              <div className="hidden lg:flex items-center space-x-1.5 text-xs text-brand-muted">
                <span>/</span>
                <span className="capitalize">{product.category_name || 'Jewelry'}</span>
                <span>/</span>
                <span className="text-brand-tertiary font-medium truncate max-w-[200px] capitalize">{formatProductTitle(product.name)}</span>
              </div>
            )}
          </div>

          {/* Center Brand Logo */}
          <div className="flex items-center justify-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onClose();
              }}
              className="group py-1"
            >
              <img
                src="/valerie.png"
                alt="VALERIÉ"
                className="h-7 w-auto object-contain"
              />
            </a>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center space-x-2.5 min-w-[240px] justify-end">
            <button
              onClick={handleShare}
              className="px-3.5 py-1.5 rounded-xl border border-brand-border text-xs font-semibold text-brand-tertiary hover:text-brand-primary hover:bg-brand-surface transition-all flex items-center space-x-1.5 cursor-pointer"
              title="Share piece"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>

            <button
              onClick={() => product && toggleWishlist(product)}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                wishlisted
                  ? 'border-rose-300 bg-rose-50 text-rose-500'
                  : 'border-brand-border text-brand-tertiary hover:text-rose-500 hover:bg-brand-surface'
              }`}
              title={wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 stroke-rose-500' : 'stroke-[1.8]'}`} />
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-brand-surface hover:bg-brand-primary-light border border-brand-border/60 text-brand-tertiary hover:text-brand-primary transition-all flex items-center justify-center cursor-pointer"
              title="Close Preview (Esc)"
              aria-label="Close full screen preview"
            >
              <X className="w-4 h-4 stroke-[2]" />
            </button>
          </div>
        </header>

        {/* Desktop Full-Screen Body */}
        {loading && !product ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 p-16">
            <div className="w-12 h-12 border-2 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
            <p className="text-xs font-caps uppercase tracking-wider text-brand-muted font-bold">Loading Jewelry Details...</p>
          </div>
        ) : error && !product ? (
          <div className="flex-1 p-16 flex flex-col items-center justify-center text-center space-y-4">
            <p className="text-base text-red-600 font-semibold">{error}</p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-brand-primary text-white text-xs font-caps uppercase tracking-wider font-bold rounded-xl shadow-md"
            >
              Back to Catalog
            </button>
          </div>
        ) : !product ? (
          <div className="flex-1 p-16 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#FAF5FF] border border-[#E9D5FF] flex items-center justify-center text-3xl shadow-sm">

            </div>
            <h3 className="font-serif text-xl font-bold text-brand-primary">Jewelry Piece Not Found</h3>
            <p className="text-sm text-brand-muted max-w-sm leading-relaxed">
              We couldn't locate this piece in the showcase. It may have been updated or moved.
            </p>
            <button
              onClick={onClose}
              className="px-8 py-3 bg-brand-primary text-white text-xs font-caps uppercase tracking-wider font-bold rounded-xl shadow-md hover:bg-brand-primary-hover active:scale-95 transition-all"
            >
              Explore Valerie Collection
            </button>
          </div>
        ) : product ? (
          <div className="flex-1 overflow-hidden grid grid-cols-12 min-h-0">

            {/* Left Stage (7 cols on 12-col grid): Gallery Stage with High-Res Zoom & Thumbnails */}
            <div className="col-span-7 p-6 lg:p-10 overflow-y-auto bg-white border-r border-brand-border flex flex-col items-center justify-start space-y-5">

              {/* Main 1:1 Square Stage with High-Definition Framing */}
              <div className="w-full max-w-[480px] lg:max-w-[540px] flex flex-col items-center space-y-3">
                <div
                  className="relative w-full aspect-square rounded-3xl overflow-hidden bg-white shadow-luxury border border-brand-border group select-none"
                  style={{ aspectRatio: '1 / 1', minHeight: '380px' }}
                >
                  {activeMedia.type === 'video' ? (
                    isDesktop ? (
                      <div
                        onClick={togglePlay}
                        className="absolute inset-0 w-full h-full flex items-center justify-center cursor-pointer select-none bg-[#FAF8FC] overflow-hidden"
                      >
                        {!videoReady && videoPosterUrl && (
                          <img
                            src={videoPosterUrl}
                            alt={product.name || 'Valerie Jewels'}
                            className="absolute inset-0 w-full h-full object-cover rounded-3xl"
                          />
                        )}
                        {!videoReady && (
                          <div className="absolute top-4 right-4 z-20 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold tracking-wide flex items-center space-x-1.5 pointer-events-none">
                            <span className="w-3 h-3 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                            <span>Loading reel...</span>
                          </div>
                        )}
                        {/* Full-bleed Vertical Reel Player */}
                        <video
                          key={`video-desktop-${activeMedia.url}`}
                          ref={(el) => handleAttachVideo(el, 'desktop')}
                          src={activeMedia.url}
                          poster={videoPosterUrl || undefined}
                          muted={isMuted}
                          defaultMuted
                          autoPlay
                          loop
                          playsInline
                          preload="auto"
                          onLoadedMetadata={handleVideoLoadedMetadata}
                          onLoadedData={() => setVideoReady(true)}
                          onCanPlay={() => setVideoReady(true)}
                          onPlay={() => {
                            setVideoReady(true);
                            setIsPlaying(true);
                          }}
                          onPause={() => {
                            if (isDesktop) setIsPlaying(false);
                          }}
                          className={`w-full h-full object-cover rounded-3xl shadow-xl transition-opacity duration-200 ${videoReady ? 'opacity-100' : 'opacity-0'}`}
                        />



                        {/* Audio Mute/Unmute Toggle */}
                        <button
                          type="button"
                          onClick={toggleMute}
                          className="absolute bottom-4 left-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
                          title={isMuted ? 'Unmute video audio' : 'Mute audio'}
                          aria-label="Toggle audio mute"
                        >
                          {isMuted ? <VolumeX className="w-4 h-4 text-white/90" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                        </button>

                        {/* Play/Pause Overlay */}
                        {!isPlaying && (
                          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 backdrop-blur-2xs pointer-events-none">
                            <div className="w-14 h-14 rounded-full bg-white/95 text-brand-tertiary flex items-center justify-center shadow-xl">
                              <Play className="w-7 h-7 fill-current ml-0.5" />
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null
                  ) : (
                    <div
                      onClick={() => setLightboxOpen(true)}
                      className="absolute inset-0 w-full h-full bg-white cursor-zoom-in overflow-hidden group flex items-center justify-center"
                    >
                      <img
                        src={activeMedia.url}
                        alt={activeMedia.alt || product.name}
                        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105 select-none"
                      />

                      {/* Badges */}
                      {Boolean(product.is_anti_tarnish) && !isMysteryProduct ? (
                        <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10 pointer-events-none">
                          <span className="px-3 py-1 rounded-full text-[10px] font-caps uppercase tracking-wider font-semibold bg-white/95 text-brand-tertiary backdrop-blur-sm shadow-sm flex items-center gap-1.5 w-fit">
                            <ShieldCheck className="w-3.5 h-3.5 text-brand-primary" />
                            Anti-Tarnish Polish
                          </span>
                        </div>
                      ) : isMysteryProduct ? (
                        <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10 pointer-events-none">
                          <span className="px-3 py-1 rounded-full text-[10px] font-caps uppercase tracking-wider font-semibold bg-purple-900/90 text-white backdrop-blur-sm shadow-sm flex items-center gap-1.5 w-fit">

                            Curated Mystery Jar
                          </span>
                        </div>
                      ) : null}

                      {/* Click to zoom badge */}
                      <div className="absolute bottom-4 left-4 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-xs text-white text-[10px] flex items-center gap-1.5 font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Click to expand high-res view</span>
                      </div>
                    </div>
                  )}

                  {/* Prev / Next Nav Buttons (Circular white buttons matching reference) */}
                  {mediaItems.length > 1 && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaItems.length - 1));
                        }}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-brand-tertiary shadow-md flex items-center justify-center border border-brand-border/40 transition-all hover:scale-110 active:scale-95 cursor-pointer z-20"
                        title="Previous media"
                        aria-label="Previous slide"
                      >
                        <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMediaIndex((prev) => (prev < mediaItems.length - 1 ? prev + 1 : 0));
                        }}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-brand-tertiary shadow-md flex items-center justify-center border border-brand-border/40 transition-all hover:scale-110 active:scale-95 cursor-pointer z-20"
                        title="Next media"
                        aria-label="Next slide"
                      >
                        <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    </>
                  )}
                </div>

                {/* Centered Pagination Dots Row (Matching Reference: Elongated Active Pill) */}
                {mediaItems.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5 pt-1">
                    {mediaItems.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedMediaIndex(idx)}
                        className={`transition-all duration-300 rounded-full cursor-pointer ${
                          selectedMediaIndex === idx
                            ? 'w-7 h-2 bg-[#26153D]'
                            : 'w-2 h-2 bg-gray-300 hover:bg-gray-400'
                        }`}
                        aria-label={`Go to photo ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Desktop 1:1 Square Thumbnails Row */}
              {mediaItems.length > 1 && (
                <div className="w-full max-w-md flex flex-wrap items-center justify-center gap-3 py-1 px-2">
                  {mediaItems.map((item, idx) => {
                    const isSelected = selectedMediaIndex === idx;
                    const isVideo = item.type === 'video';
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => setSelectedMediaIndex(idx)}
                        className={`relative w-16 h-16 aspect-square rounded-2xl p-1 transition-all shrink-0 cursor-pointer bg-white outline-none select-none ${
                          isSelected
                            ? 'border-2 border-brand-primary ring-2 ring-brand-primary/20 shadow-md'
                            : 'border border-brand-border/80 opacity-60 hover:opacity-100 hover:border-brand-primary/50'
                        }`}
                        title={isVideo ? 'Watch try-on reel' : `View photo ${idx + 1}`}
                        aria-label={`View media ${idx + 1}`}
                      >
                        <div className="w-full h-full rounded-xl overflow-hidden bg-[#1b1822] flex items-center justify-center relative">
                          {isVideo ? (
                            <>
                              <video src={item.url} poster={videoPosterUrl || undefined} preload="none" muted className="w-full h-full object-cover pointer-events-none" />
                              <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                                <div className="w-5 h-5 rounded-full bg-white/95 text-brand-tertiary flex items-center justify-center shadow-xs">
                                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                                </div>
                              </div>
                              <span className="absolute bottom-1 inset-x-0 text-center text-[7.5px] font-bold bg-brand-primary text-white tracking-wider">
                                REEL
                              </span>
                            </>
                          ) : (
                            <img
                              src={item.url}
                              alt={item.alt || product.name}
                              className="w-full h-full object-cover object-center pointer-events-none select-none"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quality & Trust Badges Strip (matching policies) */}
              <div className="w-full max-w-xl pt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-white border border-brand-border/70 flex items-center space-x-3 shadow-2xs">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-brand-primary flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-brand-tertiary block text-xs">Free Delivery (5–7 Days)</span>
                    <span className="text-[10.5px] text-brand-muted font-light">All 29,000+ Indian pincodes</span>
                  </div>
                </div>

                {isMysteryProduct ? (
                  <div className="p-3.5 rounded-2xl bg-white border border-brand-border/70 flex items-center space-x-3 shadow-2xs">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-brand-primary flex items-center justify-center shrink-0">

                    </div>
                    <div>
                      <span className="font-bold text-brand-tertiary block text-xs">Surprise Selection</span>
                      <span className="text-[10.5px] text-brand-muted font-light">Hand-curated assorted mix</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-white border border-brand-border/70 flex items-center space-x-3 shadow-2xs">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-brand-tertiary block text-xs">Anti-Tarnish Finish</span>
                      <span className="text-[10.5px] text-brand-muted font-light">Waterproof &amp; sweat-resistant</span>
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* Right Stage (5 cols on 12-col grid): Product Information, Variants & Actions */}
            <div ref={desktopScrollRef} className="col-span-5 p-8 lg:p-12 overflow-y-auto space-y-6">
              <div className="max-w-xl space-y-6">

                {/* Category & Rating */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-caps uppercase tracking-[0.2em] text-brand-primary font-bold">
                    {product.category_name || 'Everyday Luxury'}
                  </span>
                  <div
                    onClick={() => {
                      document.getElementById('product-reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex items-center space-x-1.5 text-black cursor-pointer hover:opacity-80 transition-opacity"
                    title="View Customer Reviews"
                  >
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(Number(product.rating_avg || product.rating_summary?.average_rating || 4.9))
                            ? 'fill-current'
                            : 'fill-gray-200 text-gray-200'
                        }`}
                      />
                    ))}
                    <span className="text-xs text-brand-muted ml-1 font-medium">
                      {Number(product.rating_avg || product.rating_summary?.average_rating || 4.9).toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h1 className="type-product font-editorial text-brand-tertiary capitalize">
                  {formatProductTitle(product.name)}
                </h1>

                {/* Price Row */}
                <div className="space-y-1.5 pb-4 border-b border-brand-border">
                  <div className="flex items-center flex-wrap gap-3">
                    <span className="text-3xl lg:text-4xl font-extrabold text-brand-tertiary">
                      ₹{activePrice.toLocaleString('en-IN')}
                    </span>
                    {activeMrp > activePrice && (
                      <span className="text-base lg:text-lg text-brand-muted line-through font-light">
                        ₹{activeMrp.toLocaleString('en-IN')}
                      </span>
                    )}
                    {activeDiscount > 0 && (
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200/90 shadow-2xs">
                        Save {activeDiscount}% (₹{activeSavings.toLocaleString('en-IN')} OFF)
                      </span>
                    )}
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-emerald-600" />
                      Free Express Delivery
                    </span>
                  </div>
                  {giftWrap && paySettings.gift_wrap_enabled === true && <p role="status" className="text-xs text-brand-primary">Includes ₹{giftPackagingCharge.toLocaleString('en-IN')} gift packaging</p>}
                  <p className="text-[11px] text-brand-muted font-light">
                    Inclusive of all taxes • Zero hidden shipping fees across India
                  </p>
                </div>

                {/* Prepaid Bonus Perk Card */}
                <div className="p-4 rounded-2xl bg-white border border-brand-primary/20 shadow-2xs space-y-1">
                  <div className="flex items-center space-x-2 text-xs font-bold text-brand-primary">

                    <span>Assured Gift with Prepaid Orders</span>
                  </div>
                  <p className="text-xs text-brand-tertiary font-medium">
                    Get an <strong>assured gift worth ₹399</strong> plus an extra <strong>₹50 instant discount</strong> when paying via UPI or Card.
                  </p>
                </div>

                {/* Variant / Size Selector (Specially Tailored for Mystery Jar & Multi-Size Pieces) */}
                {product.variants && product.variants.length > 0 && (() => {
                  const isMysteryJar = isMysteryProduct;
                  const activeParsed = parseVariantData(selectedVariant, isMysteryJar);

                  return (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-caps uppercase tracking-wider font-bold text-brand-tertiary flex items-center gap-1.5">

                          <span>{isMysteryJar ? 'Select Mystery Jar Size / Edition:' : `Select ${product.variants[0]?.option1_name || 'Size / Option'}:`}</span>
                        </span>
                        <span className="text-brand-primary font-bold text-xs bg-purple-50 px-3 py-1 rounded-full border border-purple-200 shadow-2xs">
                          {activeParsed.tierName} {activeParsed.pieceBadge ? `• ${activeParsed.pieceBadge}` : ''}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {product.variants.map((v, idx) => {
                          const isSelected = selectedVariant?.id === v.id;
                          const vPrice = Number(v.price || product.price || 0);
                          const vMrp = Number(v.mrp || product.mrp || 0);
                          const vDiscount = vMrp > vPrice && vMrp > 0 ? Math.round(((vMrp - vPrice) / vMrp) * 100) : 0;
                          const isLowStock = v.stock_quantity !== undefined && Number(v.stock_quantity) > 0 && Number(v.stock_quantity) <= 10;
                          const parsed = parseVariantData(v, isMysteryJar);
                          const isPopular = isMysteryJar && product.variants.length === 3 && idx === 1;

                          return (
                            <div
                              key={v.id}
                              onClick={() => {
                                setSelectedVariant(v);
                                setUserSelectedVariantId(v.id);
                              }}
                              className={`p-3.5 rounded-2xl border transition-all cursor-pointer select-none text-left relative flex flex-col justify-between ${
                                isSelected
                                  ? 'bg-white border-brand-primary ring-2 ring-brand-primary/25 shadow-md -translate-y-0.5'
                                  : 'bg-white border-brand-border/80 hover:border-brand-primary/40 hover:bg-[#FAF8FC]'
                              }`}
                            >
                              {isPopular && (
                                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-brand-primary to-purple-700 text-white text-[9px] font-caps uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap">
                                  ★ Most Popular
                                </div>
                              )}

                              <div>
                                <div className="flex items-start justify-between gap-1 mb-1.5">
                                  <span className={`text-xs font-bold leading-tight ${isSelected ? 'text-brand-primary' : 'text-brand-tertiary'}`}>
                                    {parsed.tierName}
                                  </span>
                                  <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                                    isSelected ? 'bg-brand-primary border-brand-primary text-white' : 'border-gray-300 bg-white'
                                  }`}>
                                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                  </div>
                                </div>

                                {parsed.pieceBadge && (
                                  <div className="mb-2">
                                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                      isSelected
                                        ? 'bg-purple-100/90 text-purple-900 border-purple-200'
                                        : 'bg-gray-100 text-gray-700 border-gray-200'
                                    }`}>
                                       {parsed.pieceBadge}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="pt-1">
                                <div className="flex items-baseline space-x-1.5">
                                  <span className="text-base font-extrabold text-brand-tertiary">
                                    ₹{Math.round(vPrice).toLocaleString('en-IN')}
                                  </span>
                                  {vMrp > vPrice && (
                                    <span className="text-xs text-brand-muted line-through font-light">
                                      ₹{Math.round(vMrp).toLocaleString('en-IN')}
                                    </span>
                                  )}
                                </div>

                                <div className="mt-1.5 flex items-center justify-between gap-1">
                                  {vDiscount > 0 && (
                                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                      Save {vDiscount}%
                                    </span>
                                  )}
                                  {isLowStock && (
                                    <span className="text-[10px] font-semibold text-amber-700">
                                      Only {v.stock_quantity} left
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {isMysteryProduct && (
                        <div className="p-4 rounded-2xl bg-white border border-brand-primary/20 shadow-2xs space-y-2.5">
                          <div className="flex items-center space-x-2 text-xs font-bold text-brand-primary">

                            <span className="font-caps tracking-wider uppercase">Mystery Value Guarantee</span>
                          </div>
                          <p className="text-xs text-brand-tertiary leading-relaxed font-normal">
                            Every jar is handpicked with love & guaranteed to contain authentic surprises worth at least <strong>2× what you pay</strong>. Zero duplicate pieces, 100% unboxing happiness!
                          </p>
                          <div className="grid grid-cols-3 gap-2 pt-1 text-[10.5px]">
                            <div className="p-2 rounded-xl bg-white border border-purple-100 flex flex-col items-center text-center shadow-2xs">

                              <span className="font-bold text-brand-tertiary mt-0.5">2× Retail Value</span>
                              <span className="text-[9.5px] text-brand-muted">Guaranteed</span>
                            </div>
                            <div className="p-2 rounded-xl bg-white border border-purple-100 flex flex-col items-center text-center shadow-2xs">

                              <span className="font-bold text-brand-tertiary mt-0.5">Zero Duplicates</span>
                              <span className="text-[9.5px] text-brand-muted">Unique pieces</span>
                            </div>
                            <div className="p-2 rounded-xl bg-white border border-purple-100 flex flex-col items-center text-center shadow-2xs">

                              <span className="font-bold text-brand-tertiary mt-0.5">Keepsake Jar</span>
                              <span className="text-[9.5px] text-brand-muted">Glass jar included</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Primary Fastrr 1-Click Order & Add to Bag CTAs (MadeWidLove Format) */}
                <div className="pt-2 space-y-3">
                  {/* High-Converting 1-Click Fastrr Button */}
                  <button
                    ref={desktopActionRef}
                    type="button"
                    onClick={handleBuyNow}
                    aria-label="Order Now"
                    className="w-full px-5 sm:px-6 min-h-[52px] sm:min-h-[56px] py-3.5 sm:py-4 rounded-xl bg-[#372248] hover:bg-[#2c1a38] active:scale-[0.99] text-white flex items-center justify-center gap-2 sm:gap-3.5 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer group select-none"
                  >
                    <OrderNowButtonContent />
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleAdd}
                      className="flex-1 py-3.5 px-6 rounded-xl border border-brand-border bg-white hover:bg-brand-surface active:scale-[0.99] text-brand-tertiary text-xs font-caps tracking-wider uppercase font-bold shadow-2xs transition-all flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      {addedNotice ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-500" />
                          <span>Added to Bag!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4 text-brand-primary" />
                          <span>Add to Bag • ₹{activePrice.toLocaleString('en-IN')}</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => product && toggleWishlist(product)}
                      aria-label={wishlisted ? 'Remove from saved pieces' : 'Save to wishlist'}
                      title={wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                        wishlisted
                          ? 'border-rose-300 bg-rose-50 text-rose-500 shadow-sm scale-105'
                          : 'border-brand-border hover:border-brand-primary text-brand-tertiary hover:text-rose-500 bg-white'
                      }`}
                    >
                      <Heart className={`w-5 h-5 transition-colors ${wishlisted ? 'fill-rose-500 stroke-rose-500' : 'stroke-[1.8]'}`} />
                    </button>
                  </div>

                  <p className="text-[11px] text-center text-brand-muted font-light flex items-center justify-center gap-1.5">

                    <span>
                      {`Fastrr 1-Click Checkout • ${
                        paySettings.online_payment_enabled !== false ? 'UPI, Cards, NetBanking' : ''
                      }${
                        paySettings.online_payment_enabled !== false && (paySettings.cod_available || paySettings.partial_cod_enabled) ? ' & ' : ''
                      }${
                        paySettings.cod_available ? 'Cash on Delivery' : (paySettings.partial_cod_enabled ? `Partial COD (₹${paySettings.partial_advance || 49})` : '')
                      } Available`}
                    </span>
                  </p>
                </div>

                {paySettings.gift_wrap_enabled === true && paySettings.checkout_engine !== 'shiprocket_fastrr' && <section className="border-t border-brand-border pt-4 space-y-3">
                <div className="flex justify-between text-sm"><span className="font-bold text-brand-tertiary">Make it a gift</span><span className="text-brand-muted">Optional</span></div>
                <label className={`flex items-center gap-3 p-3 sm:p-4 border rounded-xl cursor-pointer transition-colors ${giftWrap ? 'border-brand-primary bg-brand-primary-light' : 'border-brand-border bg-white'}`}>
                  <span className="w-12 h-12 rounded-lg bg-brand-primary-light flex items-center justify-center shrink-0 text-brand-primary"><Gift className="w-7 h-7" strokeWidth={1.5} /></span>
                  <span className="flex-1 min-w-0"><span className="block text-sm font-bold">Premium gift wrapping</span><span className="block text-xs text-brand-muted mt-1">Extra gift wrapping. Any included jewellery box is already part of the product price.</span><span className="block text-sm font-bold mt-1">+₹{Number(paySettings.gift_wrap_price ?? 249).toLocaleString('en-IN')} <span className="text-xs font-normal text-brand-muted">per unit</span></span></span>
                  <input type="checkbox" checked={giftWrap} onChange={e => setGiftWrap(e.target.checked)} className="w-5 h-5 shrink-0 accent-brand-primary" />
                </label>
              </section>}
                {/* Material Specification & Reassurance Cards */}
                <div className="space-y-3 pt-2">
                  <div className="p-4 rounded-2xl bg-white border border-brand-border space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-caps uppercase tracking-wider text-brand-tertiary font-bold flex items-center gap-1.5">
                        {isMysteryProduct ? <Gift className="w-3.5 h-3.5 text-brand-primary" /> : <ShieldCheck className="w-3.5 h-3.5 text-brand-primary" />}
                        <span>{isMysteryProduct ? 'Mystery Curation Details' : 'Material Specification'}</span>
                      </span>
                      {isMysteryProduct ? (
                        <span className="text-[10px] font-semibold text-brand-primary bg-brand-primary-light px-2.5 py-0.5 rounded">
                          Surprise Edition
                        </span>
                      ) : Boolean(siteContent?.heroBanner?.trustPoint1 && siteContent.heroBanner.trustPoint1.trim()) && (
                        <span className="text-[10px] font-semibold text-brand-primary bg-brand-primary-light px-2 py-0.5 rounded">
                          {siteContent.heroBanner.trustPoint1.trim()}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-brand-tertiary font-semibold">
                      {isMysteryProduct
                        ? (product.material &&
                           !product.material.toLowerCase().includes('18k gold plated') &&
                           !product.material.toLowerCase().includes('18 gold plated') &&
                           !product.material.toLowerCase().includes('anti-tarnish')
                            ? product.material
                            : 'Assorted Beads, Chains & Playful Accessories')
                        : (product.material &&
                           !product.material.toLowerCase().includes('18k gold plated') &&
                           !product.material.toLowerCase().includes('18 gold plated')
                            ? product.material
                            : 'Oxidized Jewellery')}
                    </p>
                    <p className="text-[11.5px] text-brand-muted font-light leading-relaxed">
                      {isMysteryProduct
                        ? 'Handcrafted with oxidized material, crystal beads, and gold-tone charms. Every jar contains a unique, non-repeating mix curated for pure unboxing excitement!'
                        : 'Safe for water, perfume, and daily wear without fading, rusting, or causing green skin marks.'}
                    </p>
                    {isMysteryProduct && (
                      <div className="pt-1 flex flex-wrap gap-2 text-[10.5px]">
                        <span className="inline-flex items-center gap-1 bg-white px-2.5 py-0.5 rounded-md border border-purple-200/60 text-purple-900 font-medium">
                           Hypoallergenic & Skin-Friendly
                        </span>
                        <span className="inline-flex items-center gap-1 bg-white px-2.5 py-0.5 rounded-md border border-purple-200/60 text-purple-900 font-medium">
                           Signature Glass Keepsake Jar Included
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Free All-India Delivery & 6-7 Days Easy Returns (Placed directly under Material Specification) */}
                  <div className="space-y-2 text-xs">
                    <div className="p-3.5 rounded-xl border border-brand-border bg-white flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <Truck className="w-4 h-4 text-brand-primary shrink-0" />
                        <div>
                          <span className="font-semibold text-brand-tertiary block">Free All-India Delivery</span>
                          <span className="text-[10.5px] text-brand-muted font-light">Arrives in 5–7 working days via Shiprocket</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-brand-border bg-white flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <span className="font-semibold text-brand-tertiary block">6–7 Days Easy Returns</span>
                          <span className="text-[10.5px] text-brand-muted font-light">Uncut continuous 360° unboxing video required</span>
                        </div>
                      </div>
                    </div>

                    {!isMysteryProduct && <AmazonTrustBadge variant="pdp" />}
                  </div>

                  {/* About This Piece (Placed under Delivery & Returns) */}
                  <div className="space-y-1.5 text-xs text-brand-tertiary/90 leading-relaxed font-light pt-1">
                    <div className="font-caps uppercase tracking-wider text-brand-muted text-[10px] font-bold">
                      About This Piece
                    </div>
                    <FormattedDescription content={product.description || product.short_description} />
                  </div>
                </div>

                {/* WhatsApp Concierge Assistance */}
                <div className="pt-2">
                  {(() => {
                    const waNum = siteContent?.customerSupport?.whatsappNumber || '+91 90234 22392';
                    const cleanWa = (waNum || '919023422392').replace(/\D/g, '');
                    const inquiryMsg = encodeURIComponent(`Hello Valerie Jewels, I need sizing/styling advice regarding ${product?.title || 'your jewelry'}.`);
                    return (
                      <a
                        href={`https://wa.me/${cleanWa}?text=${inquiryMsg}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                      >
                        <span>Need sizing or styling advice? Chat on WhatsApp ({waNum})</span>
                      </a>
                    );
                  })()}
                </div>

                {/* Customer Reviews Section */}
                <ProductReviewsSection
                  productId={product.id}
                  productSlug={product.slug}
                  initialReviews={product.reviews || []}
                  initialSummary={product.rating_summary}
                />

                <ProductFaqs isJhumkhaBox={/jhumkha|jhumka/i.test(`${product.category_slug || ''} ${product.category_name || ''}`)} />

              </div>
            </div>

          </div>
        ) : null}

        {/* Persistent selected-product price and checkout action. */}
        {product && showDesktopPriceBar && (
          <div className="pdp-buy-bar pdp-desktop-bar has-price shrink-0 min-h-[92px] bg-white border-t border-brand-border px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] flex items-center z-20">
            <div className="pdp-price-details min-w-0" aria-live="polite">
              <p className="text-xs text-brand-muted truncate">{product.name}{selectedVariant?.name ? ` · ${selectedVariant.name}` : ''}</p>
              <div className="flex items-baseline whitespace-nowrap overflow-hidden gap-x-2 mt-1">
                <span className="text-xl font-extrabold text-brand-tertiary">₹{Number(activePrice).toLocaleString('en-IN')}</span>
                {Number(activeMrp) > Number(activePrice) && <span className="text-sm text-brand-muted line-through">₹{Number(activeMrp).toLocaleString('en-IN')}</span>}
              </div>
            </div>
            <button type="button" onClick={handleBuyNow} className="pdp-buy-button min-h-[52px] px-4 sm:px-6 rounded-xl bg-[#372248] hover:bg-[#2c1a38] text-white text-sm font-bold flex items-center justify-center gap-2 sm:gap-3">Buy now <PaymentAppLogos /></button>
          </div>
        )}

        {/* Desktop Link Copied Toast */}
        {copiedNotice && (
          <div className="fixed top-20 right-8 z-40 bg-brand-tertiary text-white text-xs px-5 py-2.5 rounded-xl shadow-2xl animate-fade-in flex items-center space-x-2">
            <span> Link copied to clipboard!</span>
          </div>
        )}

      </div>

      {/* Full-Screen High-Resolution Inspection Lightbox */}
      {lightboxOpen && activeMedia.type !== 'video' && (
        <div
          className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer z-50 shadow-lg"
            title="Close zoom view (Esc)"
            aria-label="Close high-res lightbox"
          >
            <X className="w-6 h-6 stroke-[2]" />
          </button>

          {photoIndices.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const currentPos = photoIndices.indexOf(selectedMediaIndex);
                  if (currentPos > 0) {
                    setSelectedMediaIndex(photoIndices[currentPos - 1]);
                  } else {
                    setSelectedMediaIndex(photoIndices[photoIndices.length - 1]);
                  }
                }}
                className="absolute left-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all hover:scale-105 active:scale-95 cursor-pointer z-50 shadow-lg"
                title="Previous photo"
              >
                <ChevronLeft className="w-6 h-6 stroke-[2]" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const currentPos = photoIndices.indexOf(selectedMediaIndex);
                  if (currentPos >= 0 && currentPos < photoIndices.length - 1) {
                    setSelectedMediaIndex(photoIndices[currentPos + 1]);
                  } else {
                    setSelectedMediaIndex(photoIndices[0]);
                  }
                }}
                className="absolute right-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all hover:scale-105 active:scale-95 cursor-pointer z-50 shadow-lg"
                title="Next photo"
              >
                <ChevronRight className="w-6 h-6 stroke-[2]" />
              </button>
            </>
          )}

          <div
            className="relative max-w-4xl max-h-[88vh] flex flex-col items-center justify-center select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeMedia.url}
              alt={activeMedia.alt || product.name}
              className="max-w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl"
            />
            <div className="mt-3 text-center text-xs text-white/75 font-mono tracking-wider">
              {product.name} • {Math.max(1, photoIndices.indexOf(selectedMediaIndex) + 1)} of {photoIndices.length} photos
            </div>
          </div>
        </div>
      )}
    </>
  );
}
