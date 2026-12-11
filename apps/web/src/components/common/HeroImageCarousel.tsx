import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { api } from '../../lib/api';

const DEFAULT_HERO_IMAGES = [
  {
    id: 'hero-1',
    imageUrl: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80',
    title: 'Fresh Vegetables at Local Market',
  },
  {
    id: 'hero-2',
    imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
    title: 'Fresh Tomatoes & Produce',
  },
  {
    id: 'hero-3',
    imageUrl: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=600&q=80',
    title: 'Vibrant Regional Marketplace',
  },
  {
    id: 'hero-4',
    imageUrl: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=600&q=80',
    title: 'Ethiopian Grains, Spices & Staples',
  },
];

export const HeroImageCarousel: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const { data: apiImages } = useQuery({
    queryKey: ['hero-images'],
    queryFn: () => api.getHeroImages(),
    staleTime: 60 * 1000,
  });

  // Backend wraps arrays as { value: [...], Count: N } — unwrap before using
  const rawImages = (apiImages as any)?.value ?? apiImages;
  const images = (Array.isArray(rawImages) && rawImages.length > 0) ? rawImages : DEFAULT_HERO_IMAGES;

  // Auto-advance every 2 seconds (2000ms) as requested
  useEffect(() => {
    if (images.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 2000);

    return () => clearInterval(timer);
  }, [images.length, isPaused]);

  // Handle case where currentIndex exceeds images length after deletion
  useEffect(() => {
    if (currentIndex >= images.length) {
      setCurrentIndex(0);
    }
  }, [images.length, currentIndex]);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div
      className="w-full lg:w-80 h-40 sm:h-48 rounded-2xl overflow-hidden shadow-card border border-white/80 shrink-0 relative bg-emerald-950 group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Stacked Images with crossfade transition */}
      {images.map((img: any, idx: number) => {
        const isActive = idx === currentIndex;
        return (
          <div
            key={img.id || idx}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={img.imageUrl}
              alt={img.title || 'MarketLens ET Market'}
              className="w-full h-full object-cover transform transition-transform duration-1000 scale-100"
              onError={(e) => {
                // Fallback placeholder if image fails to load
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80';
              }}
            />
            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

            {/* Optional Title Badge */}
            {img.title && (
              <div className="absolute bottom-2.5 left-3 right-12 z-20">
                <p className="text-[11px] font-bold text-white drop-shadow-sm truncate">
                  {img.title}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {/* Slide Navigation Arrows on Hover */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs cursor-pointer"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs cursor-pointer"
            aria-label="Next image"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Top Counter Badge */}
      {images.length > 1 && (
        <div className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-white text-[10px] font-mono font-bold flex items-center gap-1 border border-white/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>
            {currentIndex + 1}/{images.length}
          </span>
        </div>
      )}

      {/* Bottom Indicator Dots */}
      {images.length > 1 && (
        <div className="absolute bottom-2 right-2.5 z-20 flex items-center gap-1">
          {images.map((_: any, idx: number) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === currentIndex
                  ? 'w-4 bg-emerald-400'
                  : 'w-1.5 bg-white/50 hover:bg-white/80'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

