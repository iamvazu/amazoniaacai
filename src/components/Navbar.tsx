'use client';

/**
 * Navbar.tsx
 * ---------------------------------------------------------------------------
 * Fixed glassmorphism navigation. Transparent over the hero, then condenses
 * into a solid glass bar once the user scrolls past the first viewport.
 * ---------------------------------------------------------------------------
 */

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { BRAND, navLinks } from '@/data/menuData';

export interface NavbarProps {
  /** Opens the catering lead-gen modal. */
  onOpenCatering: () => void;
}

/* -------------------------------------------------------------------------- */
/*  Brand mark                                                                 */
/*                                                                             */
/*  The supplied logo is designed on its own purple field — the toucan's body  */
/*  is the same purple as the background, so it cannot be knocked out without  */
/*  redrawing the artwork. We present it as a rounded badge instead, which     */
/*  keeps it exactly as the designer intended.                                 */
/* -------------------------------------------------------------------------- */

function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-xl ring-1 ring-white/15 ${className}`}
    >
      <Image
        src="/logo.png"
        alt={`${BRAND.name} logo`}
        width={96}
        height={96}
        priority
        sizes="40px"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function Navbar({ onOpenCatering }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /* Which scroll-world scene is on screen. ScrollOverlays broadcasts this so
     the matching nav item lights up, the way the reference site does. */
  const [activeScene, setActiveScene] = useState<string | null>(null);

  useEffect(() => {
    const onScene = (e: Event) =>
      setActiveScene((e as CustomEvent).detail?.id ?? null);
    window.addEventListener('acai:scene', onScene);
    return () => window.removeEventListener('acai:scene', onScene);
  }, []);

  /* Condense the bar after ~60% of a viewport of scroll. */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Lock body scroll while the mobile sheet is open. */
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  /* Escape closes the mobile sheet. */
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleNavClick =
    (href: string, sceneId?: string) => (e: React.MouseEvent) => {
      e.preventDefault();
      setMenuOpen(false);

      // Scene links do not scroll to an anchor — they seek to a position on the
      // scroll-world runway, which ScrollOverlays owns.
      if (sceneId) {
        window.dispatchEvent(
          new CustomEvent('acai:jump-scene', { detail: { id: sceneId } }),
        );
        return;
      }

      const el = document.querySelector(href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', href);
      }
    };

  return (
    <>
      {/* Static positioner + motion child: Framer writes an inline `transform`,
          which would silently discard any Tailwind translate on the same node. */}
      <header className="pad-safe-t fixed inset-x-0 top-0 z-50">
        <motion.div
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        >
        <nav
          aria-label="Primary"
          className={`pad-safe-x mx-auto flex max-w-7xl items-center justify-between gap-3
                      transition-all duration-500 sm:gap-4 lg:px-8 ${
                        scrolled ? 'my-2 rounded-2xl py-2 glass' : 'my-2 rounded-2xl py-3 sm:my-3'
                      }`}
        >
          {/* ---- Logo ---- */}
          <a
            href="#top"
            onClick={handleNavClick('#top')}
            className="group flex shrink-0 items-center gap-2.5"
          >
            <BrandMark className="h-9 w-9 transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105 sm:h-10 sm:w-10" />
            <span className="font-display text-base font-extrabold leading-none tracking-tight text-cream sm:text-lg md:text-xl">
              Amazônia <span className="text-toucan">Açaí</span>
            </span>
          </a>

          {/* ---- Desktop links ---- */}
          <ul className="hidden items-center gap-0.5 lg:flex">
            {navLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  onClick={handleNavClick(link.href, link.sceneId)}
                  aria-current={
                    link.sceneId && link.sceneId === activeScene ? 'true' : undefined
                  }
                  className={`relative block rounded-full px-3 py-1.5 text-[13px] font-medium
                              transition-colors xl:px-4 xl:text-sm ${
                                link.sceneId && link.sceneId === activeScene
                                  ? 'bg-toucan/15 text-toucan'
                                  : 'text-cream/70 hover:text-cream'
                              }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          {/* ---- CTA + burger ---- */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCatering}
              className="btn-primary hidden !px-4 !text-[13px] md:inline-flex lg:!px-5"
            >
              Book Catering
            </button>

            <button
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5
                         backdrop-blur-md transition-colors hover:border-toucan/60 lg:hidden"
            >
              <span className="relative block h-3.5 w-4">
                <span
                  className={`absolute left-0 h-0.5 w-4 rounded bg-cream transition-all duration-300 ${
                    menuOpen ? 'top-1.5 rotate-45' : 'top-0'
                  }`}
                />
                <span
                  className={`absolute left-0 top-1.5 h-0.5 w-4 rounded bg-cream transition-all duration-300 ${
                    menuOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                <span
                  className={`absolute left-0 h-0.5 w-4 rounded bg-cream transition-all duration-300 ${
                    menuOpen ? 'top-1.5 -rotate-45' : 'top-3'
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>
        </motion.div>
      </header>

      {/* ---- Mobile sheet ---- */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="mobile-nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 h-full w-full bg-ink/85 backdrop-blur-xl"
            />
            <motion.ul
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -16, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              /* Scrollable so a landscape phone can still reach every link. */
              className="pad-safe-x pad-safe-b relative flex max-h-dstage flex-col gap-1
                         overflow-y-auto"
              style={{ paddingTop: 'calc(var(--nav-h) + var(--safe-t) + 1.5rem)' }}
            >
              {navLinks.map((link, i) => (
                <motion.li
                  key={link.label}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.06 * i + 0.08, duration: 0.35 }}
                >
                  <a
                    href={link.href}
                    onClick={handleNavClick(link.href, link.sceneId)}
                    className="block border-b border-white/10 py-4 font-display
                               text-[clamp(1.5rem,7vw,2rem)] font-bold text-cream
                               transition-colors hover:text-toucan sm:py-5"
                  >
                    {link.label}
                  </a>
                </motion.li>
              ))}
              <motion.li
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.35 }}
                className="mt-8"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenCatering();
                  }}
                  className="btn-primary w-full"
                >
                  Book Catering
                </button>
                <p className="mt-6 text-center text-xs text-cream/40">
                  {BRAND.phone} ·{' '}
                  <a
                    href={BRAND.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-toucan"
                  >
                    {BRAND.instagram}
                  </a>
                </p>
              </motion.li>
            </motion.ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
