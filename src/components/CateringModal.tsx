'use client';

/**
 * CateringModal.tsx
 * ---------------------------------------------------------------------------
 * Corporate catering lead-gen modal for Bay Area office managers and event
 * coordinators. Posts to /api/catering.
 *
 * Accessibility: focus is trapped inside the dialog, Escape closes, background
 * scroll is locked, and focus returns to the trigger on close.
 * ---------------------------------------------------------------------------
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BRAND, formatPrice, offers, tastingFlight } from '@/data/menuData';

export interface CateringModalProps {
  open: boolean;
  onClose: () => void;
  /** Pre-select a package when opened from a specific card. */
  initialPackageId?: string;
}

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

interface FormValues {
  name: string;
  email: string;
  company: string;
  phone: string;
  packageId: string;
  headcount: string;
  eventDate: string;
  location: string;
  notes: string;
}

const EMPTY_FORM: FormValues = {
  name: '',
  email: '',
  company: '',
  phone: '',
  packageId: offers[0].id,
  headcount: '',
  eventDate: '',
  location: '',
  notes: '',
};

const EASE = [0.16, 1, 0.3, 1] as const;

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function CateringModal({
  open,
  onClose,
  initialPackageId,
}: CateringModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [status, setStatus] = useState<SubmitState>('idle');
  const [serverMessage, setServerMessage] = useState('');

  /* ---------------------------------------------------------------------- */
  /*  Open / close side-effects                                              */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    if (initialPackageId) {
      setValues((v) => ({ ...v, packageId: initialPackageId }));
    }

    // Defer so the entry animation has mounted the input.
    const t = window.setTimeout(() => firstFieldRef.current?.focus(), 180);

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = '';
      previouslyFocused.current?.focus?.();
    };
  }, [open, initialPackageId]);

  /* Escape to close + simple focus trap. */
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;

      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => el.offsetParent !== null);
      if (nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  /* ---------------------------------------------------------------------- */
  /*  Form handling                                                          */
  /* ---------------------------------------------------------------------- */

  const setField = useCallback(
    (field: keyof FormValues) =>
      (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => {
        const { value } = e.target;
        setValues((v) => ({ ...v, [field]: value }));
        setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
      },
    [],
  );

  const validate = useCallback((v: FormValues) => {
    const next: Partial<Record<keyof FormValues, string>> = {};
    if (!v.name.trim()) next.name = 'Tell us who to ask for.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) {
      next.email = 'A valid work email, please.';
    }
    if (!v.company.trim()) next.company = 'Company or organization is required.';
    const heads = Number(v.headcount);
    if (!v.headcount.trim() || Number.isNaN(heads) || heads < 1) {
      next.headcount = 'Roughly how many people?';
    }
    if (!v.location.trim()) next.location = 'Where are we going?';
    return next;
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const found = validate(values);
      setErrors(found);
      if (Object.keys(found).length > 0) return;

      setStatus('submitting');
      setServerMessage('');

      try {
        const res = await fetch('/api/catering', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...values,
            headcount: Number(values.headcount),
            submittedAt: new Date().toISOString(),
          }),
        });

        const data: { ok?: boolean; message?: string } = await res
          .json()
          .catch(() => ({}));

        if (!res.ok || data.ok === false) {
          throw new Error(data.message || 'Request failed.');
        }

        setStatus('success');
        setServerMessage(data.message ?? '');
      } catch (err) {
        setStatus('error');
        setServerMessage(
          err instanceof Error
            ? err.message
            : 'Something went wrong. Email us directly and we will sort it out.',
        );
      }
    },
    [validate, values],
  );

  const resetAndClose = useCallback(() => {
    onClose();
    // Delay the reset until the exit animation finishes.
    window.setTimeout(() => {
      setValues(EMPTY_FORM);
      setErrors({});
      setStatus('idle');
      setServerMessage('');
    }, 400);
  }, [onClose]);

  const selectedPackage =
    offers.find((p) => p.id === values.packageId) ?? offers[0];

  /* ---------------------------------------------------------------------- */
  /*  Render                                                                 */
  /* ---------------------------------------------------------------------- */

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="catering-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="pad-safe-x pad-safe-b pad-safe-t fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto py-4 sm:items-center sm:py-6"
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close catering form"
            onClick={resetAndClose}
            className="fixed inset-0 h-full w-full cursor-default bg-ink/80 backdrop-blur-md"
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="catering-title"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="glass relative my-4 w-full max-w-3xl overflow-hidden rounded-3xl sm:my-8"
          >
            {/* Brand ribbon */}
            <div className="h-1 w-full bg-gradient-to-r from-amazon via-toucan to-berry-400" />

            {/* Close */}
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close"
              className="absolute right-4 top-5 z-10 grid h-9 w-9 place-items-center rounded-full
                         border border-white/15 bg-white/5 text-cream/70 transition-colors
                         hover:border-toucan/60 hover:text-cream"
            >
              ✕
            </button>

            {status === 'success' ? (
              /* ------------------- Success state ------------------- */
              <div className="px-5 py-12 text-center sm:px-12 sm:py-16">
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amazon text-3xl"
                >
                  ✓
                </motion.div>
                <h2 className="mt-6 font-display text-3xl font-black">
                  Request received.
                </h2>
                <p className="mx-auto mt-3 max-w-md text-cream/60">
                  {serverMessage ||
                    'We reply to catering requests within one business day — usually much faster. Check your inbox for a confirmation from our team.'}
                </p>
                <p className="mt-6 text-sm text-cream/40">
                  In a hurry? {BRAND.cateringEmail} · {BRAND.phone}
                </p>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="btn-primary mt-8"
                >
                  Back to the bowls
                </button>
              </div>
            ) : (
              /* ------------------- Form state ------------------- */
              <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto">
                <div className="px-5 pt-7 sm:px-10 sm:pt-8">
                  <p className="eyebrow">Order &amp; Passes</p>
                  <h2
                    id="catering-title"
                    className="mt-3 font-display text-[clamp(1.6rem,6vw,2.25rem)] font-black leading-tight"
                  >
                    Bring the açaí cart
                    <br />
                    <span className="text-gradient-acai">to your office.</span>
                  </h2>
                  <p className="mt-3 max-w-xl text-sm text-cream/55">
                    Free tasting kits for Bay Area offices. Tell us the shape of your event
                    and we will come back with a real quote — no back-and-forth.
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="px-5 pb-7 pt-6 sm:px-10 sm:pb-8 sm:pt-8">
                  {/* ---- Package selector ---- */}
                  <fieldset className="mb-8">
                    <legend className="field-label">What do you need?</legend>
                    <div className="grid gap-2.5 min-[420px]:grid-cols-3">
                      {offers.map((pkg) => {
                        const active = pkg.id === values.packageId;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() =>
                              setValues((v) => ({ ...v, packageId: pkg.id }))
                            }
                            aria-pressed={active}
                            className={`rounded-2xl border p-4 text-left transition-all duration-200 ${
                              active
                                ? 'border-toucan bg-toucan/10'
                                : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                            }`}
                          >
                            <div className="font-display text-sm font-bold text-cream">
                              {pkg.name}
                            </div>
                            <div className="mt-1 text-[11px] text-cream/45">
                              {pkg.kicker}
                            </div>
                            <div className="mt-2 text-xs font-semibold text-toucan">
                              {formatPrice(pkg.price)}{' '}
                              <span className="font-normal text-cream/45">{pkg.unit}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="text-sm text-cream/65">{selectedPackage.description}</p>
                      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                        {selectedPackage.includes.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-cream/50"
                          >
                            <span className="mt-0.5 text-toucan">✓</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                      {selectedPackage.terms && (
                        <p className="mt-3 text-[11px] uppercase tracking-wider text-cream/35">
                          {selectedPackage.terms}
                        </p>
                      )}
                      <p className="mt-3 rounded-lg bg-toucan/10 px-3 py-2 text-[11px] text-toucan">
                        Not ready to commit? {tastingFlight.name} is{' '}
                        {formatPrice(tastingFlight.price)} for {tastingFlight.bowls} bowls —{' '}
                        {tastingFlight.creditNote.toLowerCase()}
                      </p>
                    </div>
                  </fieldset>

                  {/* ---- Contact fields ---- */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      id="name"
                      label="Your name *"
                      error={errors.name}
                    >
                      <input
                        ref={firstFieldRef}
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        className="field"
                        placeholder="Alex Rivera"
                        value={values.name}
                        onChange={setField('name')}
                      />
                    </Field>

                    <Field id="email" label="Work email *" error={errors.email}>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        className="field"
                        placeholder="alex@company.com"
                        value={values.email}
                        onChange={setField('email')}
                      />
                    </Field>

                    <Field id="company" label="Company *" error={errors.company}>
                      <input
                        id="company"
                        name="company"
                        type="text"
                        autoComplete="organization"
                        className="field"
                        placeholder="Northbay Labs"
                        value={values.company}
                        onChange={setField('company')}
                      />
                    </Field>

                    <Field id="phone" label="Phone">
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        className="field"
                        placeholder="(415) 555-0100"
                        value={values.phone}
                        onChange={setField('phone')}
                      />
                    </Field>

                    <Field id="headcount" label="Headcount *" error={errors.headcount}>
                      <input
                        id="headcount"
                        name="headcount"
                        type="number"
                        min={1}
                        inputMode="numeric"
                        className="field"
                        placeholder="60"
                        value={values.headcount}
                        onChange={setField('headcount')}
                      />
                    </Field>

                    <Field id="eventDate" label="Target date">
                      <input
                        id="eventDate"
                        name="eventDate"
                        type="date"
                        className="field"
                        value={values.eventDate}
                        onChange={setField('eventDate')}
                      />
                    </Field>

                    <div className="sm:col-span-2">
                      <Field
                        id="location"
                        label="Event location *"
                        error={errors.location}
                      >
                        <input
                          id="location"
                          name="location"
                          type="text"
                          className="field"
                          placeholder="475 Brannan St, San Francisco — 3rd floor kitchen"
                          value={values.location}
                          onChange={setField('location')}
                        />
                      </Field>
                    </div>

                    <div className="sm:col-span-2">
                      <Field id="notes" label="Anything else?">
                        <textarea
                          id="notes"
                          name="notes"
                          rows={3}
                          className="field resize-none"
                          placeholder="Dietary needs, loading dock details, whether we need to bring power…"
                          value={values.notes}
                          onChange={setField('notes')}
                        />
                      </Field>
                    </div>
                  </div>

                  {status === 'error' && (
                    <p
                      role="alert"
                      className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
                    >
                      {serverMessage}
                    </p>
                  )}

                  <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[11px] leading-relaxed text-cream/35">
                      We only use this to quote your event. No lists, no spam.
                    </p>
                    <button
                      type="submit"
                      disabled={status === 'submitting'}
                      className="btn-primary min-w-[190px]"
                    >
                      {status === 'submitting' ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink" />
                          Sending…
                        </>
                      ) : (
                        'Request my quote'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small labelled field wrapper                                               */
/* -------------------------------------------------------------------------- */

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-xs text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
