/**
 * /api/catering
 * ---------------------------------------------------------------------------
 * Catering lead intake endpoint.
 *
 * Currently validates and logs the lead. Swap the `deliverLead` body for your
 * transport of choice (Resend, SendGrid, Slack webhook, HubSpot, Airtable) —
 * the validated `CateringLead` shape is stable.
 * ---------------------------------------------------------------------------
 */

import { NextResponse } from 'next/server';
import { BRAND, offers } from '@/data/menuData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export interface CateringLead {
  name: string;
  email: string;
  company: string;
  phone: string;
  packageId: string;
  packageName: string;
  headcount: number;
  eventDate: string;
  location: string;
  notes: string;
  submittedAt: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** ASCII control characters — stripped from all free-text input. */
const CONTROL_CHARS = new RegExp('[\\x00-\\x1F\\x7F]', 'g');

/** Trim, cap length, and strip control characters from free text. */
function clean(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS, ' ').trim().slice(0, maxLength);
}

/**
 * Replace with a real transport. Kept isolated so the validation above stays
 * unchanged when you wire up email/CRM.
 */
async function deliverLead(lead: CateringLead): Promise<void> {
  // eslint-disable-next-line no-console
  console.info('[catering-lead]', JSON.stringify(lead));

  // Example wiring:
  //
  // await fetch(process.env.SLACK_WEBHOOK_URL!, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({
  //     text: `New catering lead: ${lead.company} — ${lead.headcount} people — ${lead.packageName}`,
  //   }),
  // });
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Malformed request body.' },
      { status: 400 },
    );
  }

  const body = (payload ?? {}) as Record<string, unknown>;

  const name = clean(body.name, 120);
  const email = clean(body.email, 200).toLowerCase();
  const company = clean(body.company, 160);
  const phone = clean(body.phone, 40);
  const packageId = clean(body.packageId, 60);
  const eventDate = clean(body.eventDate, 40);
  const location = clean(body.location, 300);
  const notes = clean(body.notes, 2000);

  const headcountRaw =
    typeof body.headcount === 'number' ? body.headcount : Number(body.headcount);
  const headcount = Number.isFinite(headcountRaw) ? Math.floor(headcountRaw) : Number.NaN;

  const errors: Record<string, string> = {};
  if (!name) errors.name = 'Name is required.';
  if (!EMAIL_RE.test(email)) errors.email = 'A valid email is required.';
  if (!company) errors.company = 'Company is required.';
  if (!Number.isFinite(headcount) || headcount < 1 || headcount > 100000) {
    errors.headcount = 'Headcount must be a positive number.';
  }
  if (!location) errors.location = 'Event location is required.';

  const pkg = offers.find((p) => p.id === packageId);
  if (!pkg) errors.packageId = 'Unknown offer.';

  if (Object.keys(errors).length > 0 || !pkg) {
    return NextResponse.json(
      { ok: false, message: 'Please check the highlighted fields.', errors },
      { status: 422 },
    );
  }

  const lead: CateringLead = {
    name,
    email,
    company,
    phone,
    packageId,
    packageName: pkg.name,
    headcount,
    eventDate,
    location,
    notes,
    submittedAt: new Date().toISOString(),
  };

  try {
    await deliverLead(lead);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: `We could not deliver your request. Please email ${BRAND.cateringEmail} directly.`,
      },
      { status: 502 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      message: `Thanks ${lead.name.split(' ')[0]} — your ${pkg.name} request for ${lead.headcount} people is in. We reply within one business day.`,
    },
    { status: 200 },
  );
}

/** Reject everything else explicitly so probes get a clean answer. */
export async function GET() {
  return NextResponse.json(
    { ok: false, message: 'Method not allowed. POST a catering lead to this endpoint.' },
    { status: 405 },
  );
}
