'use client';

/**
 * ScrollOverlays.tsx
 * ---------------------------------------------------------------------------
 * The narrative layer above ScrollCanvas.
 *
 * Editorial treatment (no card): the copy sits directly on the footage, pinned
 * to the left third, with a soft directional scrim behind it instead of a glass
 * panel. A scene counter, a letterspaced eyebrow, an oversized headline, a short
 * paragraph and a row of pill tags — in that order, always.
 *
 * A named rail on the right mirrors the nav: the active scene's label is shown
 * as a chip, and the matching nav item lights up. Clicking either jumps to that
 * scene's position on the scroll runway.
 *
 * ---------------------------------------------------------------------------
 * TWO RULES THIS FILE EXISTS TO ENFORCE
 * ---------------------------------------------------------------------------
 *
 * 1. POSITIONING AND ANIMATION LIVE ON DIFFERENT ELEMENTS.
 *    Framer Motion writes `transform` as an inline style, and inline styles beat
 *    class styles — so an element carrying both a Tailwind `-translate-x-1/2`
 *    and an animated `y` silently loses the translate and runs off screen.
 *    Every animated node here is a motion child inside a static positioner.
 *
 * 2. COPY REFLOWS, IT NEVER CLIPS.
 *    A 13" laptop is a SHORT screen (~690px). Type is clamped against
 *    min(vw, vh), and low-priority rows drop out by height media query so the
 *    primary CTA is the last thing standing.
 * ---------------------------------------------------------------------------
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  BRAND,
  EXTRA_TOPPING_PRICE,
  ORDER_CUTOFF,
  bowlSizes,
  formatPrice,
  scrollScenes,
  type ScrollScene,
} from '@/data/menuData';

export interface ScrollOverlaysProps {
  onOpenCatering: () => void;
}

/* -------------------------------------------------------------------------- */
/*  Tuning                                                                     */
/* -------------------------------------------------------------------------- */

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The video finishes at this fraction of the section, leaving the remainder as
 * a hold on the final frame. ScrollCanvas applies the identical constant.
 */
export const SCROLL_HOLD = 0.9;

/**
 * Progress at which Dive D's clean gradient backdrop takes over from the street.
 * The scrim softens here so the hero product shot is not muddied by a heavy
 * black wash — the footage is already doing the contrast work on that side.
 */
const FINALE_FROM = 0.78;

const textVariants = {
  enter: { opacity: 0, y: 34, filter: 'blur(8px)' },
  center: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -26, filter: 'blur(8px)' },
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function positionClasses(align: ScrollScene['align']): string {
  const base =
    'absolute inset-x-0 bottom-[max(1.25rem,var(--safe-b))] flex px-5 sm:px-8 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2';
  return align === 'right'
    ? `${base} justify-start lg:justify-end lg:pr-[6%]`
    : `${base} justify-start lg:pl-[6%]`;
}

function resolveActiveIndex(progress: number): number {
  for (let i = 0; i < scrollScenes.length; i += 1) {
    const s = scrollScenes[i];
    const isLast = i === scrollScenes.length - 1;
    if (progress >= s.start && (progress < s.end || (isLast && progress <= 1))) return i;
  }
  return -1;
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function ScrollOverlays({ onOpenCatering }: ScrollOverlaysProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', (raw) => {
      const v = Math.min(1, raw / SCROLL_HOLD);
      setProgress(v);
      setActiveIndex(resolveActiveIndex(v));
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  /* Broadcast the active scene so the navbar can highlight the matching link. */
  useEffect(() => {
    const scene = scrollScenes[activeIndex];
    window.dispatchEvent(
      new CustomEvent('acai:scene', { detail: { id: scene ? scene.id : null } }),
    );
  }, [activeIndex]);

  /* Nav / rail clicks jump to a scene's position on the runway. */
  const jumpToScene = useCallback((sceneId: string) => {
    const el = sectionRef.current;
    const scene = scrollScenes.find((s) => s.id === sceneId);
    if (!el || !scene) return;
    const runway = el.offsetHeight - window.innerHeight;
    const mid = (scene.start + Math.min(scene.end, 1)) / 2;
    const top = el.offsetTop + mid * SCROLL_HOLD * runway;
    window.scrollTo({ top, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handler = (e: Event) => jumpToScene((e as CustomEvent).detail?.id);
    window.addEventListener('acai:jump-scene', handler);
    return () => window.removeEventListener('acai:jump-scene', handler);
  }, [jumpToScene]);

  const activeScene = activeIndex >= 0 ? scrollScenes[activeIndex] : null;
  const stageY = useTransform(scrollYProgress, [0, 1], ['0%', '-3%']);

  const heroVisible = progress < 0.06;
  /** 0 on the street, 1 once Dive D's clean backdrop has taken over. */
  const finaleMix = Math.min(1, Math.max(0, (progress - FINALE_FROM) / 0.09));

  const sceneNumber = useMemo(
    () => String(Math.max(1, activeIndex + 1)).padStart(2, '0'),
    [activeIndex],
  );
  const sceneTotal = String(scrollScenes.length).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      id="our-acai"
      aria-label="The Amazônia Açaí story"
      className="relative h-[820vh] w-full"
    >
      <div className="sticky top-0 flex h-stage w-full items-center justify-center overflow-hidden">
        {/* ============ Directional scrim ============ */}
        {/* Replaces the old glass card: a soft wash from the anchored edge so the
            copy sits ON the footage, the way the reference does. */}
        {!heroVisible && (
          <>
            {/* Street scenes: near-black wash from the anchored edge. */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                opacity: 1 - finaleMix,
                background:
                  'linear-gradient(100deg, rgba(8,10,9,0.92) 0%, rgba(8,10,9,0.72) 26%, rgba(8,10,9,0.22) 52%, rgba(8,10,9,0) 72%)',
              }}
            />
            {/* Finale: a narrower, purple-tinted wash. Dive D ends on a light
                cream-to-mauve backdrop, so cream type needs a guaranteed dark
                bed on the left — but a full-width black scrim would kill the
                clean product shot on the right. */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                opacity: finaleMix,
                background:
                  'linear-gradient(100deg, rgba(20,4,36,0.94) 0%, rgba(20,4,36,0.86) 22%, rgba(20,4,36,0.42) 42%, rgba(20,4,36,0.06) 58%, rgba(20,4,36,0) 70%)',
              }}
            />
          </>
        )}

        {/* ============ Hero ============ */}
        <AnimatePresence>
          {heroVisible && (
            <div
              key="hero"
              className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center
                         justify-center px-5 text-center"
              style={{
                paddingTop: 'calc(var(--nav-h) + var(--safe-t))',
                paddingBottom: 'var(--safe-b)',
              }}
            >
              <motion.div
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -26, filter: 'blur(8px)' }}
                transition={{ duration: 0.8, ease: EASE }}
                className="flex w-full max-w-5xl flex-col items-center"
              >
                <Image
                  src="/logo.png"
                  alt={`${BRAND.name} logo`}
                  width={320}
                  height={320}
                  priority
                  sizes="(max-width: 640px) 72px, 112px"
                  className="mb-4 h-[clamp(3.25rem,min(14vw,9vh),7rem)] w-auto rounded-[22%]
                             shadow-[0_18px_60px_-12px_rgba(0,0,0,0.85)] ring-1 ring-white/15 sm:mb-6"
                />
                <p className="eyebrow mb-2 sm:mb-4">{BRAND.tagline}</p>
                <h1 className="text-hero font-display font-black">
                  <span className="wordmark-light block">AMAZÔNIA</span>
                  <span className="wordmark-gold block">AÇAÍ</span>
                </h1>
                <p className="text-shadow-deep mt-4 max-w-md text-fluid-body text-cream/70 sm:mt-6">
                  Wild-harvested in Pará. Served out of a van from San Francisco to San José.
                </p>
                <div className="hide-short mt-8 flex flex-col items-center gap-2 text-cream/35">
                  <span className="text-[10px] uppercase tracking-[0.35em]">Scroll</span>
                  <span className="block h-10 w-px bg-gradient-to-b from-toucan/70 to-transparent" />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ============ Scene copy — no card, editorial ============ */}
        <motion.div style={{ y: stageY }} className="absolute inset-0">
          <AnimatePresence mode="wait">
            {activeScene && !heroVisible && (
              <div
                key={activeScene.id}
                className={positionClasses(activeScene.align)}
                style={{ paddingTop: 'calc(var(--nav-h) + var(--safe-t))' }}
              >
                <motion.div
                  variants={textVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.55, ease: EASE }}
                  className="w-full max-w-[30rem] text-left lg:max-w-[34rem]"
                >
                  {/* scene counter */}
                  <p className="mb-3 font-display text-[11px] font-bold tabular-nums tracking-[0.35em] text-cream/45">
                    {sceneNumber} <span className="text-cream/25">/ {sceneTotal}</span>
                  </p>

                  <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-toucan sm:text-[11px]">
                    {activeScene.eyebrow}
                  </p>

                  <h2 className="text-shadow-deep font-display text-[clamp(2rem,min(6.4vw,7.2vh),4.5rem)]
                                 font-black leading-[0.95] tracking-tight text-cream">
                    {activeScene.title}
                  </h2>

                  <p className="text-shadow-deep mt-4 max-w-[30rem] text-fluid-body text-cream/75">
                    {activeScene.body}
                  </p>

                  {/* pill tags */}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {activeScene.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/15 bg-black/40 px-3 py-1.5
                                   text-[11px] font-semibold text-cream/80 backdrop-blur-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* finale: pricing + the primary CTA */}
                  {activeScene.id === 'scene-cup' && (
                    <div className="mt-6" style={{ marginTop: 'calc(var(--card-gap) * 1.5)' }}>
                      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                        {bowlSizes.map((size) => (
                          <span key={size.id} className="leading-none">
                            <span className="block text-[10px] uppercase tracking-[0.2em] text-cream/50">
                              {size.volume}
                            </span>
                            <span className="mt-1 block font-display text-[clamp(1.75rem,5vw,2.5rem)] font-black text-toucan">
                              {formatPrice(size.price)}
                            </span>
                          </span>
                        ))}
                      </div>

                      <p className="hide-shorter mt-3 text-[11px] text-cream/50">
                        Banana + 3 toppings included · extras{' '}
                        {formatPrice(EXTRA_TOPPING_PRICE)} · order by {ORDER_CUTOFF}
                      </p>

                      <div className="mt-5 flex flex-col items-stretch gap-2.5 min-[420px]:flex-row min-[420px]:items-center">
                        <a
                          href="#menu"
                          onClick={(e) => {
                            e.preventDefault();
                            document.querySelector('#menu')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="btn-primary"
                        >
                          Build Your Bowl
                        </a>
                        <button
                          type="button"
                          onClick={onOpenCatering}
                          className="btn-secondary !px-5"
                        >
                          Bowl Passes &amp; Catering
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ============ Named rail — mirrors the nav ============ */}
        <div className="pointer-events-auto absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex lg:right-5">
          {scrollScenes.map((scene, i) => {
            const on = i === activeIndex;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => jumpToScene(scene.id)}
                aria-label={`Jump to ${scene.navLabel}`}
                aria-current={on ? 'true' : undefined}
                className="group flex items-center gap-2.5"
              >
                <AnimatePresence>
                  {on && (
                    <motion.span
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="whitespace-nowrap rounded-full border border-white/15 bg-black/70
                                 px-3 py-1 text-[11px] font-semibold text-cream backdrop-blur-md"
                    >
                      {scene.navLabel}
                    </motion.span>
                  )}
                </AnimatePresence>
                <span
                  className={`block rounded-full transition-all duration-500 ${
                    on
                      ? 'h-2.5 w-2.5 bg-toucan shadow-[0_0_12px_2px_rgba(250,204,21,0.5)]'
                      : 'h-1.5 w-1.5 bg-white/30 group-hover:bg-white/60'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* ============ Blend into the section below ============ */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-40"
          style={{
            background:
              'linear-gradient(to bottom, rgba(18,18,18,0) 0%, rgba(18,18,18,0.55) 55%, rgba(18,18,18,0.95) 100%)',
          }}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-0.5 bg-white/5">
          <motion.div
            style={{ scaleX: scrollYProgress }}
            className="h-full origin-left bg-gradient-to-r from-amazon via-toucan to-berry-400"
          />
        </div>
      </div>
    </section>
  );
}
