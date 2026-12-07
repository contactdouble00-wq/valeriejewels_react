import React, { useEffect, useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { apiService } from '../services/api';
import { DEFAULT_FAQS_DATA } from '../data/defaultFaqs';

const PRODUCT_FAQ_IDS = ['faq-1', 'faq-5', 'faq-8'];

export default function ProductFaqs({ isJhumkhaBox = false }) {
  const titleId = useId();
  const [faqs, setFaqs] = useState(DEFAULT_FAQS_DATA.faqs);

  useEffect(() => {
    let active = true;
    apiService.getFaqs().then(data => {
      if (active && Array.isArray(data?.faqs)) setFaqs(data.faqs);
    });
    return () => { active = false; };
  }, []);

  const questions = isJhumkhaBox
    ? faqs.filter(faq => faq.category === 'Jhumkha Box' && faq.isActive !== false)
      .sort((a, b) => (Number(a.priority) || 99) - (Number(b.priority) || 99))
    : PRODUCT_FAQ_IDS.map(id => faqs.find(faq => faq.id === id && faq.isActive !== false)).filter(Boolean);
  if (!questions.length) return null;

  return (
    <section aria-labelledby={titleId} className="border-t border-brand-border pt-6 pb-6 space-y-4">
      <div>
        <h2 id={titleId} className="text-lg font-bold text-brand-tertiary">Frequently asked questions</h2>
        <p className="text-xs text-brand-muted mt-1">{isJhumkhaBox ? 'Your Jhumkha Box questions, answered.' : 'Delivery, tracking and returns at a glance.'}</p>
      </div>
      <div className="divide-y divide-brand-border border-y border-brand-border">
        {questions.map(faq => (
          <details key={faq.id} className="group bg-white">
            <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none text-sm font-semibold text-brand-tertiary [&::-webkit-details-marker]:hidden">
              <span>{faq.q}</span>
              <ChevronDown className="w-4 h-4 shrink-0 text-brand-primary transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="pb-4 text-xs sm:text-sm leading-relaxed text-brand-muted whitespace-pre-line">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
