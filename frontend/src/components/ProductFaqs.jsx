import React, { useEffect, useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { apiService } from '../services/api';
import { DEFAULT_FAQS_DATA } from '../data/defaultFaqs';

const PRODUCT_FAQ_IDS = ['faq-1', 'faq-5', 'faq-8'];

export default function ProductFaqs({ isJhumkhaBox = false }) {
  const titleId = useId();
  const [faqs, setFaqs] = useState(DEFAULT_FAQS_DATA.faqs);
  const [openIds, setOpenIds] = useState([]);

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
        {questions.map(faq => {
          const open = openIds.includes(faq.id);
          const answerId = `${titleId}-${faq.id}`;
          return (
            <div key={faq.id} className="bg-white">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={answerId}
                onClick={() => setOpenIds(ids => ids.includes(faq.id) ? ids.filter(id => id !== faq.id) : [...ids, faq.id])}
                className="flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer text-sm font-semibold text-brand-tertiary"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 text-brand-primary transition-transform duration-500 ease-in-out motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              <div id={answerId} aria-hidden={!open} className={`grid transition-[grid-template-rows] duration-500 ease-in-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="min-h-0 overflow-hidden">
                  <p className={`pb-4 text-xs sm:text-sm leading-relaxed text-brand-muted whitespace-pre-line transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}>{faq.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
