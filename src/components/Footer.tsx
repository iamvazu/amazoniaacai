'use client';

/**
 * Footer.tsx
 * ---------------------------------------------------------------------------
 * Catering pitch band + site footer.
 * ---------------------------------------------------------------------------
 */

import Image from 'next/image';
import { motion } from 'framer-motion';
import FooterStage from './FooterStage';
import {
  BRAND,
  UNLOCK_THRESHOLD,
  formatPrice,
  navLinks,
  offers,
  tastingFlight,
} from '@/data/menuData';

export interface FooterProps {
  onOpenCatering: (packageId?: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export default function Footer({ onOpenCatering }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <>
      {/* ================= Catering band ================= */}
      <section
        id="catering"
        className="relative z-10 scroll-mt-24 overflow-hidden border-t border-white/5 bg-ink"
      >
        <div className="pointer-events-none absolute inset-0 bg-berry-radial opacity-80" />

        <div className="pad-safe-x relative mx-auto max-w-7xl py-16 sm:py-20 lg:px-8 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: EASE }}
            className="max-w-2xl"
          >
            <p className="eyebrow">Order &amp; Passes</p>
            <h2 className="mt-4 text-fluid-h2 font-display font-black">
              Buy the bowls before
              <br />
              <span className="text-gradient-acai">we pour them.</span>
            </h2>
            <p className="mt-5 max-w-xl text-cream/60">
              Pre-paid, pre-ordered, pre-routed. Passes lock your price and skip the queue;
              standing orders put the van outside your door on the same day every week. A
              stop only runs once {UNLOCK_THRESHOLD} bowls are claimed there — so we never
              drive somewhere the demand is not.
            </p>
          </motion.div>

          <div className="mt-10 grid gap-5 sm:mt-14 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((pkg, i) => (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.6, ease: EASE, delay: i * 0.09 }}
                className={`flex flex-col rounded-3xl border p-6 sm:p-8 ${
                  pkg.featured
                    ? 'border-toucan/50 bg-gradient-to-b from-toucan/10 to-transparent'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                {pkg.featured && (
                  <span className="mb-4 w-fit rounded-full bg-toucan px-3 py-1 text-[10px] font-black uppercase tracking-widest text-ink">
                    Most booked
                  </span>
                )}

                <h3 className="font-display text-xl font-extrabold">{pkg.name}</h3>
                <p className="mt-1 text-xs uppercase tracking-wider text-cream/40">
                  {pkg.kicker}
                </p>

                <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-display text-4xl font-black text-toucan">
                    {formatPrice(pkg.price)}
                  </span>
                  <span className="text-sm text-cream/45">{pkg.unit}</span>
                  {pkg.compareAt && (
                    <span className="text-sm text-cream/30 line-through">
                      {formatPrice(pkg.compareAt)}
                    </span>
                  )}
                </div>

                {pkg.terms && (
                  <p className="mt-1.5 text-[11px] uppercase tracking-wider text-cream/35">
                    {pkg.terms}
                  </p>
                )}

                <p className="mt-5 text-sm text-cream/60">{pkg.description}</p>

                <ul className="mt-5 flex-1 space-y-2">
                  {pkg.includes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-cream/65"
                    >
                      <span className="mt-0.5 shrink-0 text-toucan">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenCatering(pkg.id)}
                  className={`mt-8 w-full ${pkg.featured ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {pkg.cta}
                </button>
              </motion.div>
            ))}
          </div>

          {/* ---- Paid tasting flight ----
               A free sampler attracts people who were never going to book, and
               every one costs real product. Charging for it and crediting it
               back removes the risk for a genuine buyer without giving anything
               away to a tyre-kicker. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mt-6 flex flex-col gap-5 rounded-3xl border border-toucan/25
                       bg-gradient-to-r from-berry/40 via-ink to-ink p-6 sm:p-8
                       lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-display text-xl font-extrabold">{tastingFlight.name}</h3>
                <span className="font-display text-2xl font-black text-toucan">
                  {formatPrice(tastingFlight.price)}
                </span>
                <span className="text-sm text-cream/45">
                  · {tastingFlight.bowls} bowls
                </span>
              </div>
              <p className="mt-2 text-sm text-cream/60">{tastingFlight.description}</p>
              <p className="mt-2 text-sm font-semibold text-toucan">
                {tastingFlight.creditNote}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCatering('tasting-flight')}
              className="btn-primary shrink-0"
            >
              Book a Tasting Flight
            </button>
          </motion.div>
        </div>
      </section>

      {/* ================= Closing stage ================= */}
      <FooterStage onOpenCatering={() => onOpenCatering()} />

      {/* ================= Footer ================= */}
      <footer className="relative z-10 border-t border-white/10 bg-ink-soft">
        <div className="pad-safe-x pad-safe-b mx-auto max-w-7xl py-14 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.2fr] lg:gap-12">
            {/* Brand */}
            <div>
              <Image
                src="/logo.png"
                alt={`${BRAND.name} logo`}
                width={280}
                height={280}
                className="mb-5 h-24 w-24 rounded-2xl object-cover ring-1 ring-white/15"
              />
              <h3 className="font-display text-2xl font-extrabold">
                Amazônia <span className="text-toucan">Açaí</span>
              </h3>
              <p className="mt-3 max-w-xs text-sm text-cream/50">{BRAND.tagline}</p>
              <p className="mt-2 text-sm text-cream/40">{BRAND.serviceArea}</p>
              <p className="mt-6 max-w-xs text-xs italic leading-relaxed text-cream/35">
                {BRAND.scripture}
              </p>
            </div>

            {/* Explore */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.22em] text-cream/40">
                Explore
              </h4>
              <ul className="mt-4 space-y-2.5">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm text-cream/60 transition-colors hover:text-toucan"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Menu */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.22em] text-cream/40">
                The Menu
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-cream/60">
                <li>Regular 16 oz — {formatPrice(16)}</li>
                <li>Large 32 oz — {formatPrice(32)}</li>
                <li className="pt-1 text-xs text-cream/35">
                  Banana + 3 toppings included
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.22em] text-cream/40">
                Say hello
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a
                    href={`mailto:${BRAND.email}`}
                    className="text-cream/60 transition-colors hover:text-toucan"
                  >
                    {BRAND.email}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${BRAND.cateringEmail}`}
                    className="text-cream/60 transition-colors hover:text-toucan"
                  >
                    {BRAND.cateringEmail}
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${BRAND.phone.replace(/[^\d+]/g, '')}`}
                    className="text-cream/60 transition-colors hover:text-toucan"
                  >
                    {BRAND.phone}
                  </a>
                </li>
                <li>
                  <a
                    href={BRAND.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cream/60 transition-colors hover:text-toucan"
                  >
                    {BRAND.instagram}
                  </a>
                </li>
              </ul>

              <button
                type="button"
                onClick={() => onOpenCatering()}
                className="btn-primary mt-6 !px-5 !py-2.5 !text-[13px]"
              >
                Book Catering
              </button>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-cream/35 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {year} {BRAND.name}. Wild-harvested in {BRAND.origin}. Served across the
              Bay Area.
            </p>
            <p>Layered, not just topped.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
