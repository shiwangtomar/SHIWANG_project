import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Images,
  Pause,
  Play,
} from 'lucide-react';
import {
  evaluateSwipeAction,
  wrapSlideIndex,
  type FeatureSlideItem,
} from '../utils/featureSlidesData.ts';

interface FeaturePhotoSliderProps {
  slides: FeatureSlideItem[];
  variant?: 'hero' | 'gallery' | 'compact';
  heading?: string;
  autoPlayMs?: number;
  className?: string;
  onSlideAction?: (slide: FeatureSlideItem) => void;
}

export function FeaturePhotoSlider({
  slides,
  variant = 'gallery',
  heading,
  autoPlayMs = 5500,
  className = '',
  onSlideAction,
}: FeaturePhotoSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(variant === 'hero');
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const dragStartXRef = useRef<number | null>(null);

  const total = slides.length;

  useEffect(() => {
    setActiveIndex(0);
    setDragOffsetPx(0);
  }, [slides]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) setIsPlaying(false);
  }, []);

  const stepSlide = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setActiveIndex((prev) => wrapSlideIndex(prev, delta, total));
    },
    [total]
  );

  useEffect(() => {
    if (!isPlaying || isPausedByHover || total <= 1 || autoPlayMs <= 0) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => wrapSlideIndex(prev, 1, total));
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, isPausedByHover, total, autoPlayMs]);

  if (total === 0) return null;

  const currentSlide = slides[Math.min(activeIndex, total - 1)];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    // Ignore button clicks inside overlays
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragStartXRef.current = e.clientX;
    setDragOffsetPx(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = e.clientX - dragStartXRef.current;
    setDragOffsetPx(Math.max(-90, Math.min(90, delta)));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    setDragOffsetPx(0);
    const action = evaluateSwipeAction(delta, 40);
    if (action === 'next') stepSlide(1);
    else if (action === 'prev') stepSlide(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepSlide(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepSlide(-1);
    }
  };

  if (variant === 'compact') {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 select-none ${className}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div className="relative aspect-[16/9] overflow-hidden touch-pan-y">
          <div
            className="flex h-full transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            }}
          >
            {slides.map((slide) => (
              <div key={slide.id} className="w-full h-full shrink-0 relative">
                {!failedSlides[slide.id] ? (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() =>
                      setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                    }
                    className="w-full h-full object-cover grayscale-[14%] contrast-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-neutral-900 text-white text-center">
                    <span className="font-display text-sm font-bold">{slide.title}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepSlide(-1);
                }}
                aria-label={`Previous photo (${activeIndex + 1} of ${total})`}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors backdrop-blur-xs"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepSlide(1);
                }}
                aria-label={`Next photo (${activeIndex + 1} of ${total})`}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors backdrop-blur-xs"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}

          <div className="absolute inset-x-3 bottom-2 flex items-center justify-between gap-2 text-white">
            <span className="text-[11px] font-mono truncate text-neutral-200">
              {currentSlide.kicker}
            </span>
            {total > 1 && (
              <div className="flex items-center gap-1.5 shrink-0">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Show photo ${idx + 1} of ${total}`}
                    aria-pressed={idx === activeIndex}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <section
        aria-roledescription="carousel"
        aria-label={heading || 'Slideable photo showcase'}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsPausedByHover(true)}
        onMouseLeave={() => setIsPausedByHover(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 select-none focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 ${className}`}
      >
        {/* Sliding Viewport Track */}
        <div className="relative w-full h-full min-h-[240px] overflow-hidden touch-pan-y">
          <div
            className="flex h-full transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            }}
          >
            {slides.map((slide) => (
              <div key={slide.id} className="w-full h-full shrink-0 relative min-h-[240px]">
                {!failedSlides[slide.id] ? (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() =>
                      setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                    }
                    className="w-full h-full object-cover grayscale-[15%] contrast-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col justify-center items-center p-8 bg-neutral-950 text-white text-center">
                    <span className="font-display text-xl font-bold">{slide.title}</span>
                    <span className="text-xs text-neutral-400 mt-1">{slide.caption}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Top Slide Controls Bar */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-xs text-white text-[11px] font-mono tabular-nums pointer-events-auto">
            {activeIndex + 1} / {total}
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause photo slideshow' : 'Play photo slideshow'}
                  className="w-9 h-9 rounded-lg bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => stepSlide(-1)}
                  aria-label="Previous slide"
                  className="w-9 h-9 rounded-lg bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepSlide(1)}
                  aria-label="Next slide"
                  className="w-9 h-9 rounded-lg bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Measured Scrim & Active Slide Caption */}
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-black/95 via-black/65 to-transparent text-white space-y-2.5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-300 truncate">
                {currentSlide.kicker}
              </div>
              <div className="text-sm sm:text-base font-semibold text-white leading-snug mt-0.5">
                {currentSlide.title}
              </div>
              <p className="text-xs text-neutral-300 line-clamp-2 mt-0.5">
                {currentSlide.caption}
              </p>
            </div>
            {onSlideAction && currentSlide.targetTab && (
              <button
                type="button"
                onClick={() => onSlideAction(currentSlide)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold shrink-0 whitespace-nowrap transition-colors"
              >
                <span>{currentSlide.actionLabel || 'Open'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {total > 1 && (
            <div className="flex items-center gap-1.5 pt-0.5" role="tablist" aria-label="Select slide">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Slide ${idx + 1}: ${s.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex
                      ? 'w-7 bg-white'
                      : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // GALLERY VARIANT (Used inside every Feature View to show 3 slideable photos + thumbnail picker)
  return (
    <section
      aria-roledescription="carousel"
      aria-label={heading || 'Feature photo gallery'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPausedByHover(true)}
      onMouseLeave={() => setIsPausedByHover(false)}
      className={`rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-4 sm:p-5 space-y-3.5 select-none focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
          <Images className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{heading || 'Visual Feature Gallery · Swipe or Click Slides'}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono tabular-nums text-xs text-neutral-500 dark:text-neutral-400 mr-1.5">
            Slide {activeIndex + 1} / {total}
          </span>
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause gallery auto-slide' : 'Auto-play gallery slides'}
                className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => stepSlide(-1)}
                aria-label="Previous gallery photo"
                className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepSlide(1)}
                aria-label="Next gallery photo"
                className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Main Slide Viewport */}
        <div
          className="lg:col-span-8 relative rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 aspect-[16/9] max-h-[300px] w-full bg-neutral-100 dark:bg-neutral-900 touch-pan-y"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <div
            className="flex h-full transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            }}
          >
            {slides.map((slide) => (
              <div key={slide.id} className="w-full h-full shrink-0 relative">
                {!failedSlides[slide.id] ? (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() =>
                      setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                    }
                    className="w-full h-full object-cover grayscale-[14%] contrast-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-neutral-950 text-white text-center">
                    <span className="font-display text-lg font-bold">{slide.title}</span>
                    <span className="text-xs text-neutral-400 mt-1">{slide.caption}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/55 to-transparent text-white">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-300">
              {currentSlide.kicker}
            </div>
            <div className="text-sm sm:text-base font-bold text-white leading-snug mt-0.5">
              {currentSlide.title}
            </div>
            <p className="text-xs text-neutral-200/90 mt-0.5 line-clamp-2">
              {currentSlide.caption}
            </p>
          </div>
        </div>

        {/* Slideable Thumbnail Selector Rail */}
        <div
          className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 lg:grid-rows-3 gap-2.5"
          role="tablist"
          aria-label="Choose feature photo slide"
        >
          {slides.map((slide, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveIndex(idx)}
                className={`group text-left rounded-xl border p-2 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 transition-all ${
                  isSelected
                    ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-900 dark:text-neutral-100'
                }`}
              >
                <div className="w-full sm:w-20 aspect-[16/9] sm:h-12 rounded-lg overflow-hidden shrink-0 bg-neutral-200 dark:bg-neutral-800">
                  {!failedSlides[slide.id] ? (
                    <img
                      src={slide.imageUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover grayscale-[18%]"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-800" />
                  )}
                </div>
                <div className="min-w-0 flex-1 hidden sm:block">
                  <div
                    className={`text-[10px] font-mono uppercase tracking-wider truncate ${
                      isSelected
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    Photo 0{idx + 1}
                  </div>
                  <div className="text-xs font-semibold leading-snug line-clamp-2">
                    {slide.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
