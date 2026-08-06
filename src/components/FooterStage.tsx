'use client';

/**
 * FooterStage.tsx
 * ---------------------------------------------------------------------------
 * The closing shot.
 *
 * The scroll-world opens on a rainforest and ends on a cup; the footer should
 * land the same way instead of trailing off into a link list. So: a full-bleed
 * berry field drifting upward, an oversized outlined wordmark, the cup, a live
 * "next stop" ticker, and one loud CTA.
 *
 * The canvas is cheap and honest about it — it only runs while the section is
 * on screen, drops to a low particle count on small viewports, and does not run
 * at all under `prefers-reduced-motion`.
 * ---------------------------------------------------------------------------
 */

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useInView } from 'framer-motion';
import {
  BRAND,
  ORDER_CUTOFF,
  formatPrice,
  routeStops,
  bowlSizes,
} from '@/data/menuData';

export interface FooterStageProps {
  onOpenCatering: () => void;
}

/* -------------------------------------------------------------------------- */
/*  Berry field                                                                */
/* -------------------------------------------------------------------------- */

interface Berry {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  a: number;
  p: number;
  leaf: boolean;
}

function BerryCanvas({ running }: { running: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !running) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let berries: Berry[] = [];

    const seed = () => {
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      // Fewer particles on small screens — this runs behind real content.
      const count = canvas.offsetWidth < 700 ? 26 : 52;
      berries = Array.from({ length: count }, (): Berry => ({
        x: Math.random(),
        y: Math.random(),
        r: 2 + Math.random() * 11,
        vy: -(0.015 + Math.random() * 0.05),
        vx: (Math.random() - 0.5) * 0.015,
        a: 0.12 + Math.random() * 0.55,
        p: Math.random() * Math.PI * 2,
        leaf: Math.random() < 0.18,
      }));
    };

    seed();
    window.addEventListener('resize', seed);

    const draw = (t: number) => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      berries.forEach((b) => {
        b.y += b.vy / 100;
        b.x += b.vx / 100 + Math.sin(t / 2600 + b.p) * 0.00035;
        if (b.y < -0.12) {
          b.y = 1.12;
          b.x = Math.random();
        }
        const px = b.x * w;
        const py = b.y * h;
        const r = b.r * dpr;

        if (b.leaf) {
          // A drifting leaf: a rotated lens shape in amazon green.
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.sin(t / 2000 + b.p) * 0.9);
          ctx.fillStyle = `rgba(27,143,74,${b.a * 0.7})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.6, r * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }

        const g = ctx.createRadialGradient(px - r * 0.32, py - r * 0.36, r * 0.1, px, py, r);
        g.addColorStop(0, `rgba(150,96,190,${b.a})`);
        g.addColorStop(0.5, `rgba(76,13,128,${b.a})`);
        g.addColorStop(1, `rgba(26,3,48,${b.a})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      });

      raf.current = requestAnimationFrame(draw);
    };

    raf.current = requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', seed);
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
  }, [running]);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}

/* -------------------------------------------------------------------------- */
/*  Next-stop ticker                                                           */
/* -------------------------------------------------------------------------- */

/** Which stop the van is at (or heading to) right now, in local time. */
function useNextStop() {
  const [label, setLabel] = useState<{ city: string; time: string; live: boolean } | null>(
    null,
  );

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const hour = now.getHours() + now.getMinutes() / 60;
      const upcoming = routeStops.find((s) => s.hour > hour);
      const current = [...routeStops].reverse().find((s) => s.hour <= hour);
      const last = routeStops[routeStops.length - 1];

      if (hour >= last.hour + 1 || hour < routeStops[0].hour - 1) {
        setLabel({ city: routeStops[0].city, time: routeStops[0].time, live: false });
      } else if (upcoming) {
        setLabel({ city: upcoming.city, time: upcoming.time, live: true });
      } else if (current) {
        setLabel({ city: current.city, time: current.time, live: true });
      }
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  return label;
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function FooterStage({ onOpenCatering }: FooterStageProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.15 });
  const next = useNextStop();

  return (
    <div
      ref={ref}
      className="relative isolate overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 50% 120%, #4c0d80 0%, #24063d 38%, #0a0f0d 72%)',
      }}
    >
      <BerryCanvas running={inView} />

      {/* Giant outlined wordmark, bleeding off both edges. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 select-none text-center"
      >
        <span
          className="block font-display font-black leading-[0.78] tracking-tighter"
          style={{
            fontSize: 'clamp(4rem, 19vw, 17rem)',
            color: 'transparent',
            WebkitTextStroke: '1px rgba(248,250,252,0.10)',
          }}
        >
          AMAZÔNIA
        </span>
      </div>

      <div className="pad-safe-x relative mx-auto max-w-7xl py-20 text-center sm:py-24 lg:px-8 lg:py-28">
        {/* live ticker */}
        {next && (
          <motion.a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="glass mx-auto inline-flex items-center gap-2.5 rounded-full px-4 py-2
                       text-[11px] font-semibold text-cream/80 transition-colors hover:text-cream sm:text-xs"
          >
            <span className="relative flex h-2 w-2">
              {next.live && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-toucan opacity-70" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  next.live ? 'bg-toucan' : 'bg-cream/40'
                }`}
              />
            </span>
            {next.live ? 'Next stop' : 'Tomorrow'} · {next.city} · {next.time}
            <span className="text-cream/40">→</span>
          </motion.a>
        )}

        <motion.h2
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-7 max-w-3xl font-display text-[clamp(2rem,min(7vw,8vh),4.5rem)]
                     font-black leading-[0.98] tracking-tight"
        >
          <span className="wordmark-light">Order tonight.</span>
          <br />
          <span className="wordmark-gold">Skip the line tomorrow.</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mx-auto mt-5 max-w-lg text-fluid-body text-cream/60"
        >
          Pre-order by {ORDER_CUTOFF} and your bowl is built before you arrive.
          {bowlSizes.length > 0 && (
            <>
              {' '}
              {formatPrice(bowlSizes[0].price)} for 16 oz,{' '}
              {formatPrice(bowlSizes[1].price)} for 32 oz.
            </>
          )}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="mt-9 flex flex-col items-center justify-center gap-3 min-[420px]:flex-row"
        >
          <a href={`tel:${BRAND.phone.replace(/[^\d+]/g, '')}`} className="btn-primary !px-7">
            Order · {BRAND.phone}
          </a>
          <button type="button" onClick={onOpenCatering} className="btn-secondary !px-6">
            Bowl Passes &amp; Catering
          </button>
        </motion.div>

        {/* The cup, floating on the stage. */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          className="relative mt-12 flex justify-center"
        >
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Image
              src="/cup-hero.png"
              alt="A 16 oz Amazônia Açaí bowl"
              width={768}
              height={1048}
              sizes="(max-width: 640px) 45vw, 22rem"
              className="h-[clamp(11rem,34vw,20rem)] w-auto drop-shadow-[0_36px_60px_rgba(0,0,0,0.8)]"
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
