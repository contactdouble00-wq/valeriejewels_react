/**
 * VALERIE JEWELS — Default Frequently Asked Questions Dataset
 * Sourced from Valerie Jewels Atelier policies, benchmarked against Everlasting Shop, Fubs & Glomo.
 */

export const DEFAULT_FAQS_DATA = {
  meta: {
    lastUpdated: 'September 2026',
    supportEmail: 'orders@valeriejewels.in',
    supportPhone: '+91 90234 22392',
    whatsappNumber: '+91 90234 22392',
    workingHours: '7 Days a Week, 8:00 AM – 4:00 PM IST',
  },
  concierge: {
    enabled: true,
    eyebrow: 'Still Have Questions?',
    title: 'Speak with a Valerie Concierge',
    description: 'Our dedicated jewelry concierge team is available 7 days a week from 8:00 AM to 4:00 PM IST to assist you with styling advice, orders, or tracking.',
    whatsappNumber: '+91 90234 22392',
    whatsappMessage: 'Hello Valerie Jewels Concierge, I have an inquiry about my order / jewelry.',
    phone: '+91 90234 22392',
    hours: '7 days a week from 8:00 AM to 4:00 PM IST',
  },
  categories: [
    'Shipping & Delivery',
    'Orders & Payments',
    'Jewelry Care & Quality',
    'Returns & Refunds',
    'Gifting & Packaging',
    'Customer Support',
    'Jhumkha Box',
  ],
  faqs: [
    {
      id: 'faq-1',
      category: 'Shipping & Delivery',
      q: 'How long does shipping usually take across India?',
      a: 'Our standard delivery timeline is 5–7 working days across all 29,000+ serviceable Indian pincodes. All orders are processed at our fulfillment atelier within 24–48 business hours and dispatched via Shiprocket premium air couriers (Bluedart, Delhivery, DTDC, Xpressbees).',
      isActive: true,
      priority: 1
    },
    {
      id: 'faq-2',
      category: 'Shipping & Delivery',
      q: 'Do you charge for delivery across India?',
      a: 'No. We provide 100% Free Express Delivery across all of India on all orders, with zero hidden shipping or handling surcharges.',
      isActive: true,
      priority: 2
    },
    {
      id: 'faq-3',
      category: 'Orders & Payments',
      q: 'What special benefits do I get on Prepaid orders?',
      a: 'When you pay via 1-Click Fastrr Prepaid (UPI / Google Pay / PhonePe / Paytm / Credit & Debit Cards / NetBanking), you automatically receive:\n1. A complimentary Free Zircon Necklace gift included in your package.\n2. An instant ₹50 additional discount on your order total.',
      isActive: true,
      priority: 3
    },
    {
      id: 'faq-4',
      category: 'Orders & Payments',
      q: 'Do you offer Cash on Delivery (COD)?',
      a: 'Yes, Cash on Delivery (COD) is available across all serviceable Indian pincodes. You can also choose our Partial COD (Smart Split) option where you pay an advance token of ₹49 via UPI to confirm dispatch, and pay the remaining balance to the courier agent upon doorstep arrival.',
      isActive: true,
      priority: 4
    },
    {
      id: 'faq-5',
      category: 'Shipping & Delivery',
      q: 'Can I track my order in real-time?',
      a: 'Yes. As soon as your parcel is manifested with Shiprocket, an automated tracking link and AWB number are dispatched to your WhatsApp and Email. You can also track your live shipment anytime using the "Track Order" button in the website header and footer by entering your Order Number.',
      isActive: true,
      priority: 5
    },
    {
      id: 'faq-6',
      category: 'Jewelry Care & Quality',
      q: 'Are Valerié jewellery pieces anti-tarnish and waterproof?',
      a: 'Yes! All Valerié pieces are engineered with oxidized material with anti-tarnish protective plating. This makes them 10x more resilient than ordinary electroplating, completely hypoallergenic, water-resistant, and sweat-proof for everyday luxury wear.',
      isActive: true,
      priority: 6
    },
    {
      id: 'faq-7',
      category: 'Jewelry Care & Quality',
      q: 'How should I care for my anti-tarnish jewelry to ensure maximum longevity?',
      a: 'While our anti-tarnish finish is water and sweat resistant, we recommend wiping your jewelry with a soft microfiber cloth after wear and avoiding direct exposure to harsh industrial bleach or concentrated alcohol-based perfumes to preserve the lustrous gold finish for years.',
      isActive: true,
      priority: 7
    },
    {
      id: 'faq-8',
      category: 'Returns & Refunds',
      q: 'What is your Return & Refund Policy?',
      a: 'We offer a 5–7 business days return and replacement window for items delivered damaged, defective, or incorrect. To safeguard against fraudulent transit claims, an uncut, continuous 360° unboxing video showing the sealed parcel and shipping label before opening is strictly mandatory for return approval.',
      isActive: true,
      priority: 8
    },
    {
      id: 'faq-9',
      category: 'Returns & Refunds',
      q: 'How quickly are refunds processed?',
      a: 'Once the returned item is inspected at our warehouse, approved refunds are initiated within 24–48 hours. Prepaid Fastrr orders are reversed directly to your original bank account/UPI ID (3–5 business days). For COD orders, refunds are credited securely via UPI ID or direct NEFT transfer.',
      isActive: true,
      priority: 9
    },
    {
      id: 'faq-10',
      category: 'Gifting & Packaging',
      q: 'Does my order come with luxury packaging?',
      a: 'Yes. Every Valerié Jewels piece arrives packaged in our signature luxury gift box, complete with anti-tarnish velvet cushioning, authenticity care card, and premium satin ribbon detailing—ready for personal indulgence or gifting.',
      isActive: true,
      priority: 10
    },
    {
      id: 'faq-11',
      category: 'Customer Support',
      q: 'How do I contact Valerié Jewels customer concierge?',
      a: 'We are available 7 days a week, 8:00 AM – 4:00 PM IST:\n• WhatsApp Support: +91 90234 22392\n• Direct Phone: +91 90234 22392\n• Concierge Email: orders@valeriejewels.in\n• Atelier Address: Patel Chowk, Rajkot, Gujarat — 360001',
      isActive: true,
      priority: 11
    },
    {
      id: 'faq-12',
      category: 'Orders & Payments',
      q: 'Are Valerie Jewels pieces also available on Amazon?',
      a: 'Yes! To offer complete confidence and trust to our patrons, Valerie Jewels is also officially available on Amazon India under our brand storefront name "HOUSE OF VJ". You can find our verified Amazon store with 100% authentic anti-tarnish jewelry collections.',
      isActive: true,
      priority: 12
    },
    {
      id: 'jhumkha-1', category: 'Jhumkha Box', priority: 1, isActive: true,
      q: 'Will I receive the same jhumkas shown in the pictures?',
      a: 'Yes! She gets the exact same pieces shown in the product images, with the same designs, colours and details. No random assortments or surprises.'
    },
    {
      id: 'jhumkha-2', category: 'Jhumkha Box', priority: 2, isActive: true,
      q: 'How many pairs are included in the box?',
      a: 'Each box contains the number of jhumka pairs mentioned in the selected product or variant.'
    },
    {
      id: 'jhumkha-3', category: 'Jhumkha Box', priority: 3, isActive: true,
      q: 'When will my order arrive?',
      a: 'Orders are processed within 24–48 business hours. Our standard delivery timeline is 5–7 working days across serviceable locations in India.'
    },
    {
      id: 'jhumkha-4', category: 'Jhumkha Box', priority: 4, isActive: true,
      q: 'Can I order more than one Jhumkha Box?',
      a: 'Absolutely! You can add multiple Jhumkha Boxes to your cart and place a single order.'
    },
    {
      id: 'jhumkha-5', category: 'Jhumkha Box', priority: 5, isActive: true,
      q: 'Can I send the Jhumkha Box directly as a gift?',
      a: "Yes! Simply enter the recipient's delivery address during checkout. We recommend paying online for a hassle-free gifting experience."
    },
    {
      id: 'jhumkha-6', category: 'Jhumkha Box', priority: 6, isActive: true,
      q: 'Can I get a free gift with it?',
      a: 'Free gifts may be available with selected products or ongoing offers. Check the applicable offers on the product page before placing your order.'
    },
    {
      id: 'jhumkha-7', category: 'Jhumkha Box', priority: 7, isActive: true,
      q: 'What payment options are available?',
      a: 'You can choose from the available online payment and Cash on Delivery options displayed at checkout.'
    },
    {
      id: 'jhumkha-8', category: 'Jhumkha Box', priority: 8, isActive: true,
      q: 'Is delivery free?',
      a: 'Yes! We offer free delivery across India.'
    },
    {
      id: 'jhumkha-9', category: 'Jhumkha Box', priority: 9, isActive: true,
      q: 'What if I receive a damaged or incorrect product?',
      a: 'Contact our customer support with your order details and an unboxing video. Our team will assist you according to our return and replacement policy.'
    },
    {
      id: 'jhumkha-10', category: 'Jhumkha Box', priority: 10, isActive: true,
      q: 'Can I track my order?',
      a: 'Yes! Once your order is dispatched, you can track your shipment using the tracking details provided.'
    },
  ]
};

export function withJhumkhaFaqs(data) {
  if (!data || !Array.isArray(data.faqs) || data.meta?.jhumkhaFaqsAdded) return data;
  return {
    ...data,
    meta: { ...data.meta, jhumkhaFaqsAdded: true },
    categories: [...new Set([...(data.categories || []), 'Jhumkha Box'])],
    faqs: [...data.faqs, ...DEFAULT_FAQS_DATA.faqs.filter(faq => faq.category === 'Jhumkha Box' && !data.faqs.some(existing => existing.id === faq.id))]
  };
}
