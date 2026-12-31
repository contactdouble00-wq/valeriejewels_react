import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Truck,
  Gift,
  HeartHandshake,
  MapPin,
  Clock,
  Phone,
  Mail,
  MessageCircle,
  ExternalLink,
  ShoppingBag,
  HelpCircle,
} from 'lucide-react';
import InstagramIcon from './InstagramIcon';
import { useSiteContent } from '../context/SiteContentContext';

export default function AboutPage({ onReturnToStore, onOpenContact, onOpenFaqs, onOpenTracking }) {
  const { content } = useSiteContent();
  const cs = content?.customerSupport || {};

  const phone = cs.phone || '+91 90234 22392';
  const whatsappNumber = cs.whatsappNumber || '+91 90234 22392';
  const cleanWaNumber = whatsappNumber.replace(/[^0-9]/g, '');
  const email = cs.email || 'orders@valeriejewels.in';
  const address = cs.address || 'Patel Chowk, Rajkot, Gujarat, 360002';
  const hours = cs.hours || '7 days a week, 8:00 AM – 4:00 PM IST';
  const instagramUrl = cs.instagramUrl || 'https://www.instagram.com/valeriejewels.in/';
  const instagramHandle = cs.instagramHandle || '@valeriejewels.in';

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'About Us | Our Story & Rajkot Atelier | Valerie Jewels';

    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc ? metaDesc.getAttribute('content') : '';
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Discover the story behind Valerie Jewels — everyday luxury jewelry, signature Jhumka Boxes, and anti-tarnish festive sets crafted and curated from our Rajkot atelier.'
      );
    }

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About Valerie Jewels',
      description: 'Our story, craftsmanship promise, and Rajkot jewelry atelier.',
      url: 'https://valeriejewels.in/about-us',
      mainEntity: {
        '@type': 'JewelryStore',
        name: 'Valerie Jewels',
        telephone: phone,
        email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Patel Chowk',
          addressLocality: 'Rajkot',
          addressRegion: 'Gujarat',
          postalCode: '360002',
          addressCountry: 'IN',
        },
      },
    });
    document.head.appendChild(script);

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, [phone, email]);

  const handleGoHome = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (onReturnToStore) onReturnToStore();
    else window.location.href = '/';
  };

  const pillars = [
    {
      icon: Sparkles,
      accent: 'bg-purple-50 text-brand-primary border-purple-200',
      title: 'Anti-Tarnish & Skin-Safe',
      desc: 'Hypoallergenic finishes engineered to stay luminous and lightweight for effortless all-day wear.',
    },
    {
      icon: Gift,
      accent: 'bg-amber-50 text-amber-700 border-amber-200',
      title: 'Signature Jhumka Boxes',
      desc: 'Hand-curated multi-pair combos and keepsake gift boxes tailored for weddings, festivals, and daily styling.',
    },
    {
      icon: Truck,
      accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      title: 'Free Pan-India Delivery',
      desc: 'Complimentary tracked shipping across India in 5–7 working days with secure prepaid perks and COD.',
    },
    {
      icon: HeartHandshake,
      accent: 'bg-rose-50 text-rose-700 border-rose-200',
      title: '7-Day Atelier Concierge',
      desc: 'Real styling guidance, gift curation, and order support directly from our Rajkot team.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-brand-tertiary antialiased flex flex-col">
      {/* Global Announcement Ribbon */}
      <div className="bg-brand-primary text-white text-[11px] py-2 px-4 text-center font-medium tracking-wider">
        <span>
          VALERIÉ ATELIER • EVERYDAY LUXURY JEWELRY •{' '}
          <span className="font-bold">FREE PAN-INDIA SHIPPING</span>
        </span>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-brand-border px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <button
          onClick={handleGoHome}
          className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-brand-tertiary hover:text-brand-primary hover:bg-brand-surface transition-all active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Return to Boutique</span>
        </button>

        <a href="/" onClick={handleGoHome} className="flex items-center">
          <img src="/valerie.png" alt="VALERIÉ" className="h-6 sm:h-7 w-auto object-contain" />
        </a>

        <button
          type="button"
          onClick={handleGoHome}
          className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-brand-primary-light text-brand-primary border border-purple-200 text-xs font-bold hover:bg-purple-100 transition-colors shadow-2xs"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Explore Collection</span>
        </button>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-white via-purple-50/20 to-[#FCFBFE] border-b border-brand-border/60 py-10 sm:py-16 px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-3.5">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-primary-light text-brand-primary text-xs font-bold font-caps tracking-wider uppercase">
            <span>Our Story & Atelier</span>
          </div>
          <h1 className="type-page font-editorial text-brand-tertiary">
            Everyday Luxury, Crafted for Modern Indian Traditions
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted max-w-2xl mx-auto font-light leading-relaxed">
            Born in Rajkot, Gujarat, VALERIÉ curates lightweight ethnic jhumkas, oxidized silver sets, and
            gift-ready jewelry boxes designed to bring effortless elegance from daily moments to festive celebrations.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* 4 Brand Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-5 border border-brand-border/80 shadow-xs space-y-3 hover:border-brand-primary/40 transition-all"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${item.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-serif font-bold text-sm text-brand-tertiary">{item.title}</h2>
                <p className="text-[12px] text-brand-muted leading-relaxed font-light">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Story & Atelier Details Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Story */}
          <div className="lg:col-span-7 bg-[#FCFBFE] rounded-3xl p-6 sm:p-8 border border-brand-border/80 space-y-5">
            <div className="space-y-1.5">
              <span className="text-[11px] font-caps uppercase tracking-widest text-brand-primary font-bold">
                Why VALERIÉ
              </span>
              <h2 className="font-editorial text-2xl text-brand-tertiary">
                Thoughtful Design Without the Heavy Weight
              </h2>
            </div>

            <div className="space-y-3.5 text-xs sm:text-[13.5px] text-brand-muted leading-relaxed font-light">
              <p>
                Great jewelry shouldn’t sit locked away for one occasion a year—and it shouldn’t leave your ears
                aching after an hour. Every VALERIÉ piece is selected and quality-checked in our Rajkot atelier for
                balanced weight, clean stone-setting, and durable anti-tarnish finishes.
              </p>
              <p>
                From our signature 12-pair and 16-pair Jhumka Boxes to contemporary bracelets and festive combos, we
                pack each order in protective keepsake packaging so it arrives ready to wear or gift.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-all shadow-xs"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop Signature Pieces</span>
              </button>
              {onOpenFaqs && (
                <button
                  type="button"
                  onClick={onOpenFaqs}
                  className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white hover:bg-brand-surface text-brand-tertiary border border-brand-border text-xs font-semibold transition-all"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Read FAQs</span>
                </button>
              )}
              <a
                href="/jhumka-boxes"
                className="inline-flex items-center px-4 py-2.5 rounded-xl bg-white hover:bg-brand-surface text-brand-tertiary border border-brand-border text-xs font-semibold transition-all"
              >
                Shop Jhumka Boxes
              </a>
              {onOpenTracking && (
                <button
                  type="button"
                  onClick={() => onOpenTracking('')}
                  className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white hover:bg-brand-surface text-brand-tertiary border border-brand-border text-xs font-semibold transition-all"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Track Order</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Atelier Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-brand-border/80 shadow-xs space-y-5">
            <div className="space-y-1">
              <span className="text-[11px] font-caps uppercase tracking-widest text-brand-primary font-bold">
                Rajkot Atelier & Concierge
              </span>
              <h3 className="font-serif font-bold text-lg text-brand-tertiary">Visit or Reach Our Team</h3>
            </div>

            <div className="space-y-3.5 text-xs text-brand-muted">
              <div className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-brand-tertiary">Atelier Address</div>
                  <div>{address}</div>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Clock className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-brand-tertiary">Concierge Hours</div>
                  <div>{hours}</div>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Phone className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-brand-tertiary">Phone & WhatsApp</div>
                  <div className="font-mono text-brand-tertiary">{phone}</div>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Mail className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-brand-tertiary">Customer Care Email</div>
                  <div>{email}</div>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <InstagramIcon className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-brand-tertiary">Instagram Community</div>
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-primary hover:underline inline-flex items-center space-x-1"
                  >
                    <span>{instagramHandle}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-2.5">
              <a
                href={`https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(
                  cs.whatsappMessage || 'Hello Valerie Jewels, I would like to know more about your collection.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              {onOpenContact && (
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="inline-flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-brand-primary border border-purple-200 text-xs font-bold transition-all"
                >
                  <span>Contact Page</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
