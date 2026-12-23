import { useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import {
  getDashboardFeatureSlides,
  type FeatureAlbumKey,
} from '../utils/featureSlidesData.ts';
import { FeaturePhotoSlider } from './FeaturePhotoSlider.tsx';

interface FeatureShowcaseCarouselProps {
  onNavigate: (tab: Exclude<FeatureAlbumKey, 'auth' | 'dashboard'>) => void;
}

export function FeatureShowcaseCarousel({ onNavigate }: FeatureShowcaseCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cards = getDashboardFeatureSlides();
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  const scrollTrackBy = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
    setActiveCardIdx((prev) =>
      Math.max(0, Math.min(cards.length - 1, prev + direction * 2))
    );
  };

  return (
    <section
      aria-label="Slideable photo tour of UTSARANG features"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Slideable Feature Gallery · 10 Workspaces · 3 Photos Each</span>
          </div>
          <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white tracking-tight mt-0.5">
            Explore Every Feature in Pictures
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Slide horizontally across all 10 workspaces or swipe inside any card to preview feature photos
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono tabular-nums text-xs text-neutral-500 dark:text-neutral-400 mr-1">
            {activeCardIdx + 1}–{Math.min(cards.length, activeCardIdx + 3)} of {cards.length}
          </span>
          <button
            type="button"
            onClick={() => scrollTrackBy(-1)}
            aria-label="Slide feature carousel left"
            className="w-10 h-10 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-800 dark:text-neutral-200 flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrackBy(1)}
            aria-label="Slide feature carousel right"
            className="w-10 h-10 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-800 dark:text-neutral-200 flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Horizontal Snap-Slide Feature Carousel */}
      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2"
        style={{ scrollbarWidth: 'thin' }}
      >
        {cards.map((card) => (
          <article
            key={card.id}
            className="snap-start shrink-0 w-[86%] sm:w-[48%] lg:w-[32%] rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-4 flex flex-col justify-between gap-3.5 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
          >
            <div className="space-y-3">
              <FeaturePhotoSlider slides={card.slides} variant="compact" />

              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  {card.eyebrow}
                </div>
                <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white leading-snug">
                  {card.title}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-2">
                  {card.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-950 hover:text-white hover:border-neutral-950 dark:hover:bg-white dark:hover:text-neutral-950 dark:hover:border-white text-xs font-semibold text-neutral-900 dark:text-neutral-100 transition-colors"
            >
              <span>Open {card.eyebrow.replace(/^\d+\s*·\s*/, '')}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
