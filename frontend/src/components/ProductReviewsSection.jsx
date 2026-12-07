import React, { useState, useEffect, useMemo } from 'react';
import { Star, Camera, Check, X } from 'lucide-react';
import { apiService } from '../services/api';

export default function ProductReviewsSection({
  productId,
  productSlug,
  initialReviews = [],
  initialSummary = null,
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [ratingSummary, setRatingSummary] = useState(initialSummary || {
    average_rating: 4.9,
    reviews_count: 128,
  });
  const [customerPhotos, setCustomerPhotos] = useState([]);
  const [breakdown, setBreakdown] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });

  // Lightbox for reviewing photo zoom
  const [activePhotoModal, setActivePhotoModal] = useState(null);

  // Filter reviews by star rating
  const [selectedStarFilter, setSelectedStarFilter] = useState(null);

  // Fetch reviews on mount or product change
  useEffect(() => {
    let isMounted = true;
    async function loadReviews() {
      if (!productId && !productSlug) return;
      try {
        const data = await apiService.getProductReviews(productId, productSlug);
        if (isMounted && data) {
          if (Array.isArray(data.reviews) && data.reviews.length > 0) {
            setReviews(data.reviews);
          } else if (initialReviews && initialReviews.length > 0) {
            setReviews(initialReviews);
          }
          if (data.customer_photos) setCustomerPhotos(data.customer_photos);
          if (data.breakdown) setBreakdown(data.breakdown);
          if (data.average_rating) {
            setRatingSummary({
              average_rating: data.average_rating,
              reviews_count: data.reviews_count || 128,
            });
          }
        }
      } catch (err) {
        console.warn('Failed to load dynamic reviews:', err);
      }
    }
    loadReviews();
    return () => {
      isMounted = false;
    };
  }, [productId, productSlug]);

  // Aggregate photos from reviews if not explicitly provided
  const allCustomerPhotos = useMemo(() => {
    if (customerPhotos && customerPhotos.length > 0) return customerPhotos;
    const list = [];
    reviews.forEach((r) => {
      const photos = r.images || (r.image_url ? [r.image_url] : []);
      photos.forEach((pic) => {
        if (pic) {
          list.push({
            review_id: r.id,
            reviewer_name: r.reviewer_name,
            rating: r.rating,
            image_url: pic,
          });
        }
      });
    });
    return list;
  }, [customerPhotos, reviews]);

  // Filtered reviews
  const displayedReviews = useMemo(() => {
    if (!selectedStarFilter) return reviews;
    return reviews.filter((r) => Number(r.rating) === selectedStarFilter);
  }, [reviews, selectedStarFilter]);

  const avgRatingNumber = Number(ratingSummary.average_rating || 4.9);
  const reviewsCountNumber = Number(ratingSummary.reviews_count || reviews.length || 128);

  return (
    <div id="product-reviews-section" className="pt-6 border-t border-brand-border/80 space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-caps uppercase tracking-wider text-brand-primary text-[10px] font-bold">
              Customer Experiences & Reviews
            </span>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-white text-black border border-gray-300 inline-flex items-center gap-1">
              {avgRatingNumber.toFixed(1)} <Star className="w-3 h-3 fill-current" aria-hidden="true" /> Rated
            </span>
          </div>
          <h2 className="type-section font-serif text-brand-tertiary mt-0.5">
            Verified Customer Reviews
          </h2>
        </div>
      </div>

      {/* Aggregate Rating Spotlight Card */}
      <div className="bg-gradient-to-r from-brand-surface via-[#FAF7FD] to-brand-surface p-4 sm:p-5 rounded-2xl border border-brand-border/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Left: Star Average */}
        <div className="flex items-center space-x-4 text-center sm:text-left">
          <div className="flex flex-col items-center sm:items-start">
            <div className="flex items-baseline space-x-1">
              <span className="text-3xl sm:text-4xl font-extrabold text-brand-tertiary font-serif">
                {avgRatingNumber.toFixed(1)}
              </span>
              <Star className="w-4 h-4 text-black fill-current" aria-hidden="true" />
            </div>
            <div className="flex items-center space-x-0.5 text-black mt-0.5">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < Math.round(avgRatingNumber)
                      ? 'fill-black text-black'
                      : 'fill-gray-200 text-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-brand-muted mt-1 font-light">
              Verified Atelier Rating
            </span>
          </div>
        </div>

        {/* Center / Right: Star Filter Badges */}
        {reviews.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 justify-center sm:justify-end text-xs">
            <button
              onClick={() => setSelectedStarFilter(null)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                selectedStarFilter === null
                  ? 'bg-brand-primary text-white shadow-xs'
                  : 'bg-white border border-brand-border text-brand-muted hover:text-brand-tertiary'
              }`}
            >
              All Reviews
            </button>
            {[5, 4, 3].map((star) => (
              <button
                key={star}
                onClick={() => setSelectedStarFilter(selectedStarFilter === star ? null : star)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 transition-all ${
                  selectedStarFilter === star
                    ? 'bg-gray-100 text-black ring-1 ring-black shadow-xs'
                    : 'bg-white border border-brand-border text-brand-muted hover:text-brand-tertiary'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-black">{star} <Star className="w-3 h-3 fill-current" aria-hidden="true" /></span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Customer Photo Gallery Slider */}
      {allCustomerPhotos.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-caps uppercase tracking-wider text-brand-muted text-[10.5px] font-bold flex items-center space-x-1">
              <Camera className="w-3 h-3 text-brand-primary" />
              <span>Real Customer Photos</span>
            </span>
            <span className="text-[10px] text-brand-muted font-light">Tap photo to enlarge</span>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
            {allCustomerPhotos.map((photo, idx) => (
              <div
                key={idx}
                onClick={() => setActivePhotoModal(photo.image_url)}
                className="relative w-16 h-16 sm:w-20 sm:h-20 aspect-square rounded-xl overflow-hidden border border-brand-border hover:border-brand-primary shadow-xs transition-transform hover:scale-105 shrink-0 cursor-pointer bg-brand-light group"
              >
                <img
                  src={photo.image_url}
                  alt={`Customer photo by ${photo.reviewer_name}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-semibold">
                  <span>View</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews Cards List */}
      {displayedReviews.length > 0 && (
        <div className="space-y-3">
          {displayedReviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-border shadow-xs space-y-2.5 transition-all"
            >
              {/* Reviewer Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-full bg-brand-primary/10 text-brand-primary font-bold text-xs flex items-center justify-center font-serif">
                    {rev.reviewer_name?.charAt(0) || 'V'}
                  </div>
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-semibold text-xs text-brand-tertiary">
                        {rev.reviewer_name}
                      </span>
                      {Boolean(rev.is_verified_buyer) && (
                        <span className="inline-flex items-center space-x-0.5 text-[9.5px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                          <Check className="w-2.5 h-2.5" />
                          <span>Verified Buyer</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-0.5 text-black">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < rev.rating
                            ? 'fill-black text-black'
                            : 'fill-gray-200 text-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-brand-muted font-light">
                    {rev.created_at ? rev.created_at.slice(0, 10) : 'Recent'}
                  </span>
                </div>
              </div>

              {/* Title & Comment */}
              <div className="space-y-1">
                {rev.title && (
                  <h4 className="font-semibold text-xs text-brand-tertiary">
                    {rev.title}
                  </h4>
                )}
                <p className="text-xs text-brand-tertiary/90 font-light leading-relaxed">
                  {rev.comment}
                </p>
              </div>

              {/* Review Photos Thumbnail Grid */}
              {(rev.images?.length > 0 || rev.image_url) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(rev.images || [rev.image_url]).map((img, i) => (
                    <div
                      key={i}
                      onClick={() => setActivePhotoModal(img)}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-brand-border hover:scale-105 transition-transform cursor-pointer shadow-xs bg-brand-light"
                    >
                      <img src={img} alt="Customer review photo" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* High-Res Photo Lightbox */}
      {activePhotoModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in"
          onClick={() => setActivePhotoModal(null)}
        >
          <button
            onClick={() => setActivePhotoModal(null)}
            className="absolute top-5 right-5 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={activePhotoModal}
            alt="Customer review photo"
            className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
