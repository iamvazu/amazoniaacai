'use client';

/**
 * MenuSection.tsx
 * ---------------------------------------------------------------------------
 * Solid content slab below the scroll-world. Two pricing cards ($16 / $32) plus
 * an interactive bowl builder.
 *
 * Pricing rule (matches the printed menu): fresh banana is always free, the
 * first three optional toppings are included in the base price, and every
 * topping after that adds $5.00. The builder enforces this and shows the math
 * line by line so nobody is surprised at the window.
 * ---------------------------------------------------------------------------
 */

import { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BRAND,
  EXTRA_TOPPING_PRICE,
  INCLUDED_TOPPING_COUNT,
  bowlSizes,
  calculateBowlTotal,
  formatPrice,
  groupToppingsByCategory,
  toppingCategoryLabels,
  toppings,
  type ToppingCategory,
} from '@/data/menuData';

export interface MenuSectionProps {
  onOpenCatering: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0 },
};

export default function MenuSection({ onOpenCatering }: MenuSectionProps) {
  const [selectedSizeId, setSelectedSizeId] = useState(bowlSizes[0].id);
  /** Ordered — the first three entries are the free ones. */
  const [picked, setPicked] = useState<string[]>(['nutella', 'leite-ninho', 'granola']);

  const selectedSize = useMemo(
    () => bowlSizes.find((s) => s.id === selectedSizeId) ?? bowlSizes[0],
    [selectedSizeId],
  );

  const grouped = useMemo(() => groupToppingsByCategory(), []);
  const banana = useMemo(() => toppings.find((t) => t.alwaysIncluded)!, []);

  const freeRemaining = Math.max(0, INCLUDED_TOPPING_COUNT - picked.length);
  const extras = Math.max(0, picked.length - INCLUDED_TOPPING_COUNT);
  const extrasCost = extras * EXTRA_TOPPING_PRICE;
  const total = calculateBowlTotal(selectedSize.price, picked.length);

  /* ---------------------------------------------------------------------- */
  /*  Selection                                                              */
  /* ---------------------------------------------------------------------- */

  const addTopping = useCallback((id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const removeTopping = useCallback((id: string) => {
    setPicked((prev) => prev.filter((t) => t !== id));
  }, []);

  const toggleTopping = useCallback((id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }, []);

  /** Price contribution of a topping given its position in the pick order. */
  const priceForIndex = (index: number) =>
    index < INCLUDED_TOPPING_COUNT ? 0 : EXTRA_TOPPING_PRICE;

  return (
    <section
      id="menu"
      className="relative z-10 border-t border-white/5 bg-ink-soft/95 backdrop-blur-2xl"
    >
      <div className="pointer-events-none absolute inset-0 bg-amazon-radial opacity-70" />

      <div className="pad-safe-x relative mx-auto max-w-7xl py-16 sm:py-20 lg:px-8 lg:py-28">
        {/* ================= Heading ================= */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: EASE }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="eyebrow">Menu &amp; Pricing</p>
          <h2 className="mt-4 text-fluid-h2 font-display font-black">
            Two sizes.
            <br />
            <span className="text-gradient-acai">One correct build.</span>
          </h2>
          <p className="mt-5 text-cream/60">
            Every bowl starts with 100% wild-harvested açaí and fresh banana. Three
            toppings are on us. After that, {formatPrice(EXTRA_TOPPING_PRICE)} each — pile
            it as high as you like.
          </p>
        </motion.div>

        {/* ================= Pricing cards ================= */}
        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:gap-8">
          {bowlSizes.map((size, i) => {
            const active = size.id === selectedSizeId;
            return (
              <motion.button
                key={size.id}
                type="button"
                onClick={() => setSelectedSizeId(size.id)}
                aria-pressed={active}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, ease: EASE, delay: i * 0.1 }}
                whileHover={{ y: -6 }}
                className={`group relative overflow-hidden rounded-3xl border p-6 text-left
                            transition-colors duration-300 sm:p-8 lg:p-10 ${
                              active
                                ? 'border-toucan/60 bg-gradient-to-br from-berry/50 via-ink-soft to-ink-soft'
                                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                            }`}
              >
                {size.featured && (
                  <span className="absolute right-6 top-6 rounded-full bg-toucan px-3 py-1 text-[10px] font-black uppercase tracking-widest text-ink">
                    Most ordered
                  </span>
                )}

                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-2xl font-extrabold text-cream">
                    {size.label}
                  </h3>
                  <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs font-semibold text-cream/60">
                    {size.volume}
                  </span>
                </div>

                <p className="mt-1.5 text-sm text-cream/45">{size.tagline}</p>

                <div className="mt-6 flex items-end gap-2">
                  <span className="font-display text-[clamp(2.75rem,11vw,4.5rem)] font-black leading-none text-toucan">
                    {formatPrice(size.price)}
                  </span>
                </div>

                <ul className="mt-7 space-y-2.5">
                  {size.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-cream/70">
                      <span className="mt-0.5 shrink-0 text-toucan">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2.5 text-sm text-cream/45">
                    <span className="mt-0.5 shrink-0 text-cream/35">+</span>
                    <span>
                      Extra toppings {formatPrice(EXTRA_TOPPING_PRICE)} each
                    </span>
                  </li>
                </ul>

                <div
                  className={`mt-8 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-toucan text-ink'
                      : 'border border-white/20 text-cream/70 group-hover:border-toucan/50 group-hover:text-cream'
                  }`}
                >
                  {active ? 'Selected' : 'Choose this size'}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* ================= Bowl builder ================= */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, ease: EASE }}
          className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]"
        >
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-6 lg:p-8">
            <div>
              <h3 className="font-display text-2xl font-extrabold">Build your bowl</h3>
              <p className="mt-1 text-sm text-cream/50">
                Banana is on the house. Three toppings included, then{' '}
                {formatPrice(EXTRA_TOPPING_PRICE)} each.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div
                className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                  extras > 0
                    ? 'bg-berry-400/30 text-cream ring-1 ring-toucan/40'
                    : freeRemaining === 0
                      ? 'bg-amazon text-cream'
                      : 'border border-toucan/40 text-toucan'
                }`}
              >
                {extras > 0
                  ? `${extras} extra · +${formatPrice(extrasCost)}`
                  : freeRemaining === 0
                    ? 'All 3 included used'
                    : `${freeRemaining} included left`}
              </div>
              <button
                type="button"
                onClick={() => setPicked([])}
                className="text-xs font-semibold uppercase tracking-wider text-cream/40 underline-offset-4 transition-colors hover:text-cream/80 hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 lg:p-8 xl:grid-cols-[minmax(0,1fr)_236px_330px]">
            {/* ------------------------------------------------------------- */}
            {/*  Topping picker                                               */}
            {/* ------------------------------------------------------------- */}
            <div className="space-y-7">
              {/* Always-included banana */}
              <div>
                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-cream/40">
                  Always included
                </p>
                <div className="inline-flex items-center gap-3 rounded-xl border border-amazon-400/50 bg-amazon/25 px-4 py-3">
                  <span className="text-lg text-toucan">{banana.glyph}</span>
                  <span className="text-sm font-semibold text-cream">{banana.name}</span>
                  <span className="hidden text-xs text-cream/45 sm:inline">
                    {banana.blurb}
                  </span>
                  <span className="rounded-full bg-amazon px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-cream">
                    Free
                  </span>
                </div>
              </div>

              {(Object.keys(grouped) as ToppingCategory[]).map((category) => (
                <div key={category}>
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-cream/40">
                    {toppingCategoryLabels[category]}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {grouped[category].map((topping) => {
                      const index = picked.indexOf(topping.id);
                      const isPicked = index !== -1;
                      const costsExtra = isPicked
                        ? index >= INCLUDED_TOPPING_COUNT
                        : picked.length >= INCLUDED_TOPPING_COUNT;

                      return (
                        <span
                          key={topping.id}
                          className={`group/chip flex items-center rounded-full border text-sm font-medium
                                      transition-all duration-200 ${
                                        isPicked
                                          ? 'border-toucan bg-toucan text-ink shadow-[0_0_24px_-6px_rgba(250,204,21,0.8)]'
                                          : 'border-white/15 bg-white/[0.04] text-cream/75 hover:border-white/35 hover:text-cream'
                                      }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleTopping(topping.id)}
                            aria-pressed={isPicked}
                            title={topping.blurb}
                            className="flex items-center gap-2 py-2.5 pl-4 pr-2 active:scale-95"
                          >
                            <span className={isPicked ? 'text-ink/70' : 'text-toucan'}>
                              {topping.glyph}
                            </span>
                            <span>{topping.name}</span>
                            {topping.ptName && topping.ptName !== topping.name && (
                              <span
                                className={`text-[11px] italic ${
                                  isPicked ? 'text-ink/55' : 'text-cream/35'
                                }`}
                              >
                                {topping.ptName}
                              </span>
                            )}
                            <span
                              className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                                isPicked
                                  ? costsExtra
                                    ? 'bg-ink/20 text-ink'
                                    : 'bg-ink/15 text-ink/70'
                                  : costsExtra
                                    ? 'bg-white/10 text-cream/60'
                                    : 'bg-amazon/40 text-cream/80'
                              }`}
                            >
                              {costsExtra ? `+$${EXTRA_TOPPING_PRICE.toFixed(0)}` : 'FREE'}
                            </span>
                          </button>

                          {/* Explicit remove affordance on selected chips */}
                          {isPicked ? (
                            <button
                              type="button"
                              onClick={() => removeTopping(topping.id)}
                              aria-label={`Remove ${topping.name}`}
                              className="mr-1.5 grid h-6 w-6 shrink-0 place-items-center rounded-full
                                         text-ink/50 transition-colors hover:bg-ink/15 hover:text-ink"
                            >
                              ✕
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addTopping(topping.id)}
                              aria-label={`Add ${topping.name}`}
                              className="mr-1.5 grid h-6 w-6 shrink-0 place-items-center rounded-full
                                         text-cream/40 transition-colors hover:bg-white/10 hover:text-cream"
                            >
                              +
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* ------------------------------------------------------------- */}
            {/*  The bowl itself                                              */}
            {/* ------------------------------------------------------------- */}
            <div className="relative hidden items-center justify-center xl:flex">
              {/* glow puck behind the cup */}
              <div
                className="pointer-events-none absolute h-[300px] w-[300px] rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(76,13,128,0.75) 0%, rgba(5,93,43,0.28) 45%, rgba(0,0,0,0) 72%)',
                }}
              />
              <div className="relative flex flex-col items-center">
                <motion.div
                  animate={{ y: [0, -9, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Image
                    src="/cup-hero.png"
                    alt="A 16 oz Amazônia Açaí bowl layered with condensed milk, granola, banana and strawberry"
                    width={768}
                    height={1048}
                    className="h-[420px] w-auto drop-shadow-[0_28px_45px_rgba(0,0,0,0.75)]"
                  />
                </motion.div>
                {/* contact shadow */}
                <div className="mt-[-14px] h-4 w-32 rounded-[100%] bg-black/60 blur-md" />
                <p className="mt-4 text-center text-[11px] uppercase tracking-[0.22em] text-cream/35">
                  {selectedSize.volume} · as built
                </p>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/*  Live order summary                                           */}
            {/* ------------------------------------------------------------- */}
            <aside
              className="h-fit rounded-2xl border border-white/10 bg-gradient-to-b from-berry/35 to-ink-soft p-5 sm:p-6 lg:sticky"
              style={{ top: 'calc(var(--nav-h) + 1.5rem)' }}
            >
              <p className="eyebrow">Your bowl</p>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display text-xl font-extrabold">
                  {selectedSize.label}
                </span>
                <span className="text-sm text-cream/50">{selectedSize.volume}</span>
              </div>

              {/* cup on small screens, where the dedicated column is hidden */}
              <div className="mt-4 flex justify-center xl:hidden">
                <Image
                  src="/cup-hero.png"
                  alt=""
                  aria-hidden="true"
                  width={768}
                  height={1048}
                  className="h-40 w-auto drop-shadow-[0_18px_30px_rgba(0,0,0,0.7)]"
                />
              </div>

              <div className="mt-5 space-y-2 border-y border-white/10 py-5 text-sm">
                <div className="flex items-center justify-between text-cream/70">
                  <span>
                    {selectedSize.volume} açaí base
                  </span>
                  <span className="tabular-nums text-cream/90">
                    {formatPrice(selectedSize.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-cream/70">
                  <span className="flex items-center gap-2">
                    <span className="text-toucan">{banana.glyph}</span>
                    Banana
                  </span>
                  <span className="text-cream/40">free</span>
                </div>

                <AnimatePresence initial={false}>
                  {picked.length === 0 ? (
                    <motion.p
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="pt-1 text-cream/35"
                    >
                      No toppings yet — three are included.
                    </motion.p>
                  ) : (
                    picked.map((id, index) => {
                      const t = toppings.find((x) => x.id === id);
                      if (!t) return null;
                      const price = priceForIndex(index);
                      return (
                        <motion.div
                          key={id}
                          layout
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 12 }}
                          transition={{ duration: 0.22 }}
                          className="group flex items-center justify-between text-cream/70"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => removeTopping(id)}
                              aria-label={`Remove ${t.name}`}
                              className="grid h-5 w-5 shrink-0 place-items-center rounded-full border
                                         border-white/15 text-[10px] text-cream/40 transition-colors
                                         hover:border-red-400/60 hover:bg-red-500/15 hover:text-red-200"
                            >
                              ✕
                            </button>
                            <span className="text-toucan">{t.glyph}</span>
                            <span className="truncate">{t.name}</span>
                          </span>
                          <span
                            className={`shrink-0 tabular-nums ${
                              price > 0 ? 'text-toucan' : 'text-cream/40'
                            }`}
                          >
                            {price > 0 ? `+${formatPrice(price)}` : 'included'}
                          </span>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>

              {extras > 0 && (
                <div className="mt-4 flex items-center justify-between text-xs text-cream/45">
                  <span>
                    {extras} extra topping{extras > 1 ? 's' : ''} ×{' '}
                    {formatPrice(EXTRA_TOPPING_PRICE)}
                  </span>
                  <span className="tabular-nums">{formatPrice(extrasCost)}</span>
                </div>
              )}

              <div className="mt-5 flex items-end justify-between">
                <span className="text-xs uppercase tracking-widest text-cream/45">
                  Total
                </span>
                <motion.span
                  key={total}
                  initial={{ scale: 0.9, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="font-display text-4xl font-black tabular-nums text-toucan"
                >
                  {formatPrice(total)}
                </motion.span>
              </div>

              <a
                href={`tel:${BRAND.phone.replace(/[^\d+]/g, '')}`}
                className="btn-primary mt-6 w-full"
              >
                Order by phone
              </a>
              <button
                type="button"
                onClick={onOpenCatering}
                className="btn-secondary mt-2.5 w-full"
              >
                Cater this for my office
              </button>

              <p className="mt-4 text-center text-[11px] leading-relaxed text-cream/35">
                Prices shown are for pickup at the van. Tax not included.
              </p>
            </aside>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
