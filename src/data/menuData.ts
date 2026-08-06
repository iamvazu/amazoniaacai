/**
 * menuData.ts
 * ---------------------------------------------------------------------------
 * Single source of truth for all Amazônia Açaí menu, topping, catering and
 * scroll-scene content. Everything is fully typed so components stay honest.
 * ---------------------------------------------------------------------------
 */

/* ========================================================================== */
/*  Types                                                                      */
/* ========================================================================== */

export type ToppingCategory = 'drizzle' | 'fruit' | 'crunch' | 'candy';

export interface Topping {
  /** Stable machine id — used as React key and selector state. */
  id: string;
  /** English display name. */
  name: string;
  /** Original Brazilian Portuguese name, when it differs meaningfully. */
  ptName?: string;
  category: ToppingCategory;
  /** Short flavor note surfaced on hover / under the chip. */
  blurb: string;
  /** Included on every bowl at no cost (currently only banana). */
  alwaysIncluded?: boolean;
  /** Emoji-free icon glyph rendered inside the chip. */
  glyph: string;
}

export interface BowlSize {
  id: string;
  /** e.g. "Regular" */
  label: string;
  /** e.g. "16 oz" */
  volume: string;
  /** Numeric price in USD — format with formatPrice(). */
  price: number;
  /** Number of optional toppings included in the base price. */
  includedToppings: number;
  /** Marketing one-liner. */
  tagline: string;
  /** Bullet list rendered on the pricing card. */
  features: string[];
  /** Highlighted as the "most popular" card. */
  featured?: boolean;
}

/**
 * Commercial offers. Nothing here is free — every tier takes money up front or
 * is fully credited against a booking. That is deliberate: a mobile operation
 * lives or dies on cash arriving BEFORE the product does.
 */
export type OfferKind = 'pass' | 'standing' | 'event';

export interface Offer {
  id: string;
  kind: OfferKind;
  name: string;
  /** One-line positioning. */
  kicker: string;
  /** Headline price in USD. */
  price: number;
  /** What the price is per — rendered after the number. */
  unit: string;
  /** Undiscounted comparison price, if there is a saving to show. */
  compareAt?: number;
  /** Secondary qualifier, e.g. "20 bowls / week minimum". */
  terms?: string;
  description: string;
  includes: string[];
  cta: string;
  featured?: boolean;
}

export interface NavLink {
  label: string;
  href: string;
  /** When set, this link jumps to a scene inside the scroll-world. */
  sceneId?: string;
}

export interface ScrollScene {
  id: string;
  /** Short label shown in the nav and the right-hand rail. */
  navLabel: string;
  /** Scroll progress (0–1) at which the card starts fading in. */
  start: number;
  /** Scroll progress (0–1) at which the card finishes fading out. */
  end: number;
  eyebrow: string;
  title: string;
  body: string;
  /** Optional supporting stat chips. */
  stats?: { value: string; label: string }[];
  /** Small pill tags under the body copy. */
  tags: string[];
  /** Which side of the viewport the text block anchors to on desktop. */
  align: 'left' | 'right' | 'center';
}

/**
 * One van working its way down the Peninsula, SF to San José.
 *
 * These are route legs, not storefronts — and the times below are a TYPICAL
 * day, not a guarantee. Replace them with the real schedule (or drive them from
 * the daily Instagram post) before launch.
 */
export interface RouteStop {
  id: string;
  city: string;
  /** Neighbourhoods / cross streets for this leg. */
  area: string;
  /** Human-readable arrival time, e.g. "1:00 PM". */
  time: string;
  /** Same time as a decimal hour (13.5 = 1:30 PM) — drives the timeline. */
  hour: number;
  /** Position along each highway as a 0–1 fraction of the drawn path. */
  t: { us101: number; i280: number };
  /** Projected coordinates inside the 900x760 map viewBox. */
  x: number;
  y: number;
  /** Label placement, so the dense South Bay cluster does not collide. */
  label: { dx: number; dy: number; anchor: 'start' | 'end' };
  note?: string;
}

/** Highways the van actually runs. */
export type HighwayId = 'us101' | 'i280';

export interface Highway {
  id: HighwayId;
  shield: string;
  name: string;
  blurb: string;
  /** SVG path data in the 900x760 map viewBox. */
  d: string;
}

/* ========================================================================== */
/*  Brand constants                                                            */
/* ========================================================================== */

export const BRAND = {
  /** Display name. Note the accents — Amazônia Açaí, no "SF" suffix. */
  name: 'Amazônia Açaí',
  shortName: 'Amazônia',
  tagline: 'Authentic Wild-Harvested Brazilian Açaí',
  origin: 'Pará, Brazil',
  /** We are a mobile operation, not a storefront. */
  serviceArea: 'San Francisco → San José',
  email: 'hello@amazoniaacai.com',
  cateringEmail: 'catering@amazoniaacai.com',
  phone: '+1 (650) 669-6690',
  instagram: '@amazoniaacaii',
  instagramUrl: 'https://www.instagram.com/amazoniaacaii/',
  scripture: '"If you are willing and obedient, you shall eat the good of the land." — Isaiah 1:19',
} as const;

/* ========================================================================== */
/*  Navigation                                                                 */
/* ========================================================================== */

/**
 * The first four entries are SCENES inside the scroll-world, not separate
 * sections — clicking one scrolls to that scene's position on the runway, and
 * the right-hand rail shows the same label. The last two are real page anchors.
 */
export const navLinks: NavLink[] = [
  { label: 'The Harvest', href: '#our-acai', sceneId: 'scene-harvest' },
  { label: 'The Blend', href: '#our-acai', sceneId: 'scene-blend' },
  { label: 'The Bowl', href: '#our-acai', sceneId: 'scene-bowl' },
  { label: 'The Cup', href: '#our-acai', sceneId: 'scene-cup' },
  { label: 'Menu', href: '#menu' },
  { label: 'Order & Passes', href: '#catering' },
];

/* ========================================================================== */
/*  Bowl sizes — exact pricing from the storefront menu                        */
/* ========================================================================== */

export const bowlSizes: BowlSize[] = [
  {
    id: 'regular-16',
    label: 'Regular',
    volume: '16 oz',
    price: 16.0,
    includedToppings: 3,
    tagline: 'The everyday classic.',
    features: [
      'Fresh banana always included',
      'Choose any 3 optional toppings',
      'Layered — not just topped',
      '100% wild-harvested açaí base',
    ],
    featured: true,
  },
  {
    id: 'large-32',
    label: 'Large',
    volume: '32 oz',
    price: 32.0,
    includedToppings: 3,
    tagline: 'Post-workout fuel. Or lunch. Or both.',
    features: [
      'Fresh banana always included',
      'Choose any 3 optional toppings',
      'Double the layered Leite Ninho ribbons',
      'Shares well — barely',
    ],
  },
];

/* ========================================================================== */
/*  Toppings                                                                   */
/* ========================================================================== */

export const toppings: Topping[] = [
  {
    id: 'banana',
    name: 'Banana',
    category: 'fruit',
    glyph: '◗',
    blurb: 'Fresh sliced. On every single bowl, always.',
    alwaysIncluded: true,
  },
  {
    id: 'nutella',
    name: 'Nutella',
    category: 'drizzle',
    glyph: '≈',
    blurb: 'Warm hazelnut cascade over the top layer.',
  },
  {
    id: 'leite-ninho',
    name: 'Powdered Milk',
    ptName: 'Leite Ninho',
    category: 'drizzle',
    glyph: '❈',
    blurb: 'The Brazilian secret. Sweet, creamy, dusted thick.',
  },
  {
    id: 'leite-condensado',
    name: 'Condensed Milk',
    ptName: 'Leite Condensado',
    category: 'drizzle',
    glyph: '∿',
    blurb: 'Ribboned down the inside of the cup.',
  },
  {
    id: 'pacoca',
    name: 'Paçoca',
    ptName: 'Paçoca',
    category: 'crunch',
    glyph: '◈',
    blurb: 'Crumbled Brazilian peanut candy. Non-negotiable.',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    ptName: 'Morango',
    category: 'fruit',
    glyph: '❤',
    blurb: 'Hand-cut, never frozen.',
  },
  {
    id: 'granola',
    name: 'Granola',
    category: 'crunch',
    glyph: '⁘',
    blurb: 'Toasted oat clusters layered mid-cup for texture.',
  },
  {
    id: 'honey',
    name: 'Honey',
    category: 'drizzle',
    glyph: '◠',
    blurb: 'Raw, local, drizzled at the finish.',
  },
  {
    id: 'coconut',
    name: 'Coconut',
    category: 'crunch',
    glyph: '✻',
    blurb: 'Shaved and toasted for tropical snap.',
  },
  {
    id: 'oreo',
    name: 'Oreo',
    category: 'candy',
    glyph: '●',
    blurb: 'Crushed cookie rubble. Dangerous.',
  },
  {
    id: 'mnm',
    name: 'M&M',
    category: 'candy',
    glyph: '◉',
    blurb: 'Because sometimes you are eight years old again.',
  },
];

/** Toppings the guest can actually pick (excludes the always-included banana). */
export const optionalToppings: Topping[] = toppings.filter((t) => !t.alwaysIncluded);

/** Number of optional toppings included at no extra charge. */
export const INCLUDED_TOPPING_COUNT = 3;

/** Price of each optional topping beyond the included three. */
export const EXTRA_TOPPING_PRICE = 5.0;

export const toppingCategoryLabels: Record<ToppingCategory, string> = {
  drizzle: 'Drizzles & Creams',
  fruit: 'Fresh Fruit',
  crunch: 'Crunch',
  candy: 'Candy',
};

/* ========================================================================== */
/*  Catering packages                                                          */
/* ========================================================================== */

export const offers: Offer[] = [
  {
    id: 'bowl-pass-16',
    kind: 'pass',
    name: 'The Bowl Pass',
    kicker: 'For the regulars',
    price: 150,
    unit: 'for 10 bowls',
    compareAt: 160,
    terms: '16 oz · never expires · transferable',
    description:
      'Ten bowls, paid once, redeemed whenever you catch the van. Pass holders skip the line — your bowl is built before you arrive.',
    includes: [
      'Locked at $15.00 a bowl',
      'Priority pickup, no queue',
      'Pre-order the night before',
      'Works at any stop on the route',
    ],
    cta: 'Buy a Bowl Pass',
    featured: true,
  },
  {
    id: 'standing-order',
    kind: 'standing',
    name: 'Office Standing Order',
    kicker: 'For teams',
    price: 15,
    unit: 'per bowl',
    compareAt: 16,
    terms: '20 bowls / week minimum · invoiced monthly',
    description:
      'We park outside on the same day each week and build to order. Your team pre-picks toppings in the app; we arrive with the line already sorted.',
    includes: [
      'Same slot every week, locked in',
      'Van + 2 servers on site',
      'Live build-to-order topping bar',
      'Compostable cups & spoons',
      'Net-30 invoicing, one line item',
    ],
    cta: 'Start a Standing Order',
  },
  {
    id: 'event-activation',
    kind: 'event',
    name: 'Event Activation',
    kicker: 'For launches & offsites',
    price: 12,
    unit: 'per person',
    terms: '120 people minimum · $1,800 minimum spend',
    description:
      'Branded pop-up for conferences, product launches, race days and campus events, anywhere on the SF → San José corridor.',
    includes: [
      'Branded van + custom signage',
      'Co-branded cup sleeves',
      'Up to 4 hours of continuous service',
      'Post-event serve count report',
    ],
    cta: 'Request a Quote',
  },
];

/**
 * The paid tasting flight. Replaces the old free sampler — a free kit attracts
 * people who were never going to book, and every one costs real product.
 * Crediting it back removes the risk for a genuine buyer without giving anything
 * away to a tyre-kicker.
 */
export const tastingFlight = {
  name: 'The Tasting Flight',
  price: 99,
  bowls: 6,
  description:
    'Six signature bowls delivered to your office so the decision-makers can taste before you commit.',
  creditNote: '100% credited against any Standing Order or Event booking within 30 days.',
} as const;

/** Kept as an alias so older imports keep compiling. */
export const cateringPackages = offers;

/* ========================================================================== */
/*  Locations                                                                  */
/* ========================================================================== */

export const routeStops: RouteStop[] = [
  {
    id: 'sf',
    city: 'San Francisco',
    area: 'Mission · Embarcadero',
    time: '9:00 AM',
    hour: 9,
    t: { us101: 0.0, i280: 0.0 },
    x: 162,
    y: 111,
    label: { dx: 18, dy: -2, anchor: 'start' },
    note: 'Doors open. Coffee crowd and the post-run rush.',
  },
  {
    id: 'daly-city',
    city: 'Daly City',
    area: 'Serramonte · Westlake',
    time: '10:15 AM',
    hour: 10.25,
    t: { us101: 0.11, i280: 0.13 },
    x: 104,
    y: 213,
    label: { dx: 18, dy: 0, anchor: 'start' },
    note: 'Quick stop before the Peninsula run.',
  },
  {
    id: 'san-mateo',
    city: 'San Mateo',
    area: 'Downtown · Hillsdale',
    time: '11:45 AM',
    hour: 11.75,
    t: { us101: 0.29, i280: 0.3 },
    x: 271,
    y: 359,
    label: { dx: 18, dy: 0, anchor: 'start' },
    note: 'Early lunch.',
  },
  {
    id: 'palo-alto',
    city: 'Palo Alto',
    area: 'University Ave · Stanford',
    time: '1:00 PM',
    hour: 13,
    t: { us101: 0.5, i280: 0.51 },
    x: 481,
    y: 500,
    label: { dx: 20, dy: -30, anchor: 'start' },
    note: 'Peak lunch. Expect a line.',
  },
  {
    id: 'mountain-view',
    city: 'Mountain View',
    area: 'Castro St · Shoreline',
    time: '2:30 PM',
    hour: 14.5,
    t: { us101: 0.64, i280: 0.66 },
    x: 549,
    y: 566,
    label: { dx: -18, dy: 20, anchor: 'end' },
    note: 'Office park afternoon.',
  },
  {
    id: 'santa-clara',
    city: 'Santa Clara',
    area: 'Santana Row · El Camino',
    time: '4:15 PM',
    hour: 16.25,
    t: { us101: 0.85, i280: 0.86 },
    x: 698,
    y: 603,
    label: { dx: 16, dy: -18, anchor: 'start' },
    note: 'The after-school stop.',
  },
  {
    id: 'san-jose',
    city: 'San José',
    area: 'Downtown · SoFA',
    time: '6:00 PM',
    hour: 18,
    t: { us101: 1.0, i280: 1.0 },
    x: 777,
    y: 622,
    label: { dx: 16, dy: 22, anchor: 'start' },
    note: 'Last stop before the van heads home.',
  },
];

/**
 * Demand routing. A stop only runs when enough bowls are pre-ordered for it —
 * so the van never burns fuel and product on a corner that will not pay. This
 * is the mechanic that turns customers into demand aggregators, and it is the
 * only realistic path to high daily volume: batched pre-orders build several
 * times faster than one-at-a-time walk-ups.
 */
export const UNLOCK_THRESHOLD = 25;

/** Order cut-off for next-day pickup. */
export const ORDER_CUTOFF = '9:00 PM the night before';

/** First and last hour on the timeline. */
export const ROUTE_START_HOUR = 9;
export const ROUTE_END_HOUR = 18;

/**
 * Highway geometry, projected from real coordinates onto the 900x760 map
 * viewBox. US-101 hugs the bay shore; I-280 runs inland through the hills.
 */
export const highways: Highway[] = [
  {
    id: 'us101',
    shield: 'M177.7 100.6 L177.8 102.7 L177.9 105.3 L178.0 108.4 L178.1 111.9 L178.3 115.7 L178.4 119.7 L178.6 123.9 L178.7 128.2 L178.9 132.6 L179.1 136.8 L179.3 141.0 L179.5 144.9 L179.8 148.6 L180.0 152.0 L180.2 155.1 L180.5 158.1 L180.8 160.9 L181.0 163.6 L181.3 166.3 L181.6 168.9 L181.9 171.4 L182.2 174.0 L182.5 176.5 L182.9 179.0 L183.3 181.5 L183.7 184.1 L184.1 186.7 L184.6 189.4 L185.1 192.2 L185.7 194.9 L186.3 197.7 L186.9 200.4 L187.5 203.2 L188.2 205.9 L188.9 208.7 L189.6 211.5 L190.3 214.4 L191.0 217.2 L191.7 220.1 L192.4 223.1 L193.1 226.1 L193.8 229.2 L194.5 232.3 L195.1 235.5 L195.7 238.7 L196.3 242.0 L196.8 245.4 L197.4 248.7 L198.0 252.1 L198.6 255.5 L199.3 258.9 L200.1 262.4 L200.9 265.8 L201.9 269.2 L203.0 272.6 L204.2 275.9 L205.6 279.3 L207.1 282.6 L208.6 286.0 L210.2 289.4 L211.9 292.7 L213.7 296.1 L215.6 299.5 L217.6 302.8 L219.6 306.2 L221.7 309.5 L223.9 312.8 L226.1 316.1 L228.4 319.4 L230.8 322.7 L233.2 326.0 L235.7 329.2 L238.2 332.4 L240.8 335.6 L243.5 338.8 L246.3 342.0 L249.1 345.2 L252.0 348.4 L255.0 351.5 L258.0 354.7 L261.2 357.8 L264.4 360.9 L267.7 364.0 L271.2 367.1 L274.7 370.2 L278.3 373.3 L282.1 376.4 L285.9 379.4 L289.8 382.5 L293.8 385.5 L297.9 388.5 L302.0 391.6 L306.2 394.6 L310.5 397.5 L314.8 400.5 L319.1 403.4 L323.4 406.3 L327.7 409.2 L332.1 412.1 L336.5 415.0 L341.0 417.9 L345.6 420.8 L350.3 423.7 L354.9 426.5 L359.6 429.3 L364.4 432.1 L369.1 434.9 L373.8 437.6 L378.5 440.2 L383.1 442.8 L387.7 445.4 L392.3 447.8 L396.8 450.2 L401.4 452.5 L405.9 454.8 L410.4 457.1 L414.9 459.2 L419.4 461.4 L423.8 463.5 L428.3 465.5 L432.7 467.5 L437.1 469.5 L441.5 471.4 L445.9 473.3 L450.3 475.2 L454.6 477.0 L458.9 478.8 L463.2 480.5 L467.4 482.1 L471.5 483.7 L475.7 485.2 L479.8 486.7 L484.0 488.2 L488.1 489.6 L492.2 491.1 L496.4 492.6 L500.6 494.2 L504.8 495.8 L509.1 497.5 L513.5 499.3 L517.9 501.1 L522.3 503.1 L526.9 505.2 L531.4 507.3 L536.0 509.4 L540.6 511.6 L545.3 513.8 L549.9 516.0 L554.5 518.2 L559.1 520.4 L563.6 522.5 L568.1 524.6 L572.6 526.6 L576.9 528.5 L581.2 530.3 L585.5 532.1 L589.7 533.8 L593.8 535.4 L598.0 537.0 L602.1 538.6 L606.1 540.1 L610.2 541.7 L614.2 543.2 L618.3 544.9 L622.4 546.5 L626.4 548.2 L630.5 550.0 L634.6 551.9 L638.7 553.8 L642.9 555.9 L647.0 558.0 L651.2 560.2 L655.3 562.5 L659.5 564.7 L663.6 567.0 L667.7 569.3 L671.9 571.6 L676.0 573.8 L680.1 576.0 L684.2 578.2 L688.3 580.3 L692.3 582.3 L696.4 584.2 L700.6 586.2 L704.8 588.1 L709.1 589.9 L713.4 591.8 L717.7 593.6 L721.9 595.4 L726.0 597.1 L730.1 598.8 L734.0 600.5 L737.7 602.1 L741.3 603.7 L744.6 605.3 L747.7 606.8 L750.6 608.3 L753.3 609.9 L756.0 611.4 L758.4 612.9 L760.8 614.3 L763.0 615.8 L765.0 617.1 L766.9 618.4 L768.7 619.7 L770.3 620.8 L771.8 621.9 L773.1 622.8 L774.3 623.7 L775.4 624.4',
    name: 'US-101',
    blurb: 'The bayshore run — faster on a clear morning, brutal after 4pm.',
    d: 'M177.7 100.6 Q177.7 100.6 178.8 126.3 Q180 152 182.3 170.7 Q184.6 189.4 189.2 209.3 Q193.8 229.2 199 252.5 Q204.2 275.9 217.5 299.3 Q230.8 322.7 251 344.9 Q271.2 367.1 299.4 388.1 Q327.7 409.2 360 428.5 Q392.3 447.8 423.5 462.4 Q454.6 477 484.1 488.1 Q513.5 499.3 545.2 513.9 Q576.9 528.5 605.8 540.2 Q634.6 551.9 663.5 567.1 Q692.3 582.3 720 594.5 Q747.7 606.8 761.5 615.6 T775.4 624.4',
  },
  {
    id: 'i280',
    shield: 'M177.7 100.6 L176.2 102.3 L174.4 104.4 L172.3 106.8 L169.9 109.6 L167.3 112.6 L164.5 115.8 L161.6 119.1 L158.6 122.6 L155.7 126.1 L152.7 129.6 L149.8 133.0 L147.0 136.4 L144.3 139.6 L141.9 142.6 L139.6 145.5 L137.2 148.4 L134.8 151.2 L132.3 154.0 L129.9 156.8 L127.6 159.6 L125.3 162.4 L123.1 165.2 L121.0 168.0 L119.0 170.8 L117.2 173.6 L115.6 176.5 L114.2 179.4 L113.1 182.4 L112.1 185.4 L111.4 188.5 L110.8 191.7 L110.3 194.8 L110.0 198.0 L109.8 201.2 L109.8 204.5 L109.9 207.7 L110.2 210.9 L110.6 214.2 L111.0 217.4 L111.6 220.6 L112.3 223.7 L113.1 226.8 L114.0 229.9 L115.0 232.9 L116.2 235.9 L117.5 238.8 L119.0 241.7 L120.5 244.7 L122.2 247.6 L123.9 250.5 L125.8 253.5 L127.7 256.5 L129.7 259.5 L131.8 262.6 L134.0 265.7 L136.2 268.9 L138.4 272.2 L140.8 275.5 L143.2 278.8 L145.7 282.2 L148.3 285.6 L151.0 289.0 L153.8 292.5 L156.6 296.0 L159.5 299.5 L162.5 303.1 L165.6 306.8 L168.8 310.5 L172.0 314.2 L175.4 318.0 L178.8 321.9 L182.4 325.9 L186.1 330.0 L190.0 334.1 L193.9 338.3 L197.9 342.6 L201.9 346.8 L206.0 351.1 L210.2 355.4 L214.3 359.7 L218.5 364.0 L222.6 368.2 L226.7 372.4 L230.8 376.5 L234.8 380.6 L238.9 384.6 L243.0 388.7 L247.1 392.7 L251.2 396.7 L255.3 400.7 L259.5 404.7 L263.6 408.7 L267.8 412.7 L271.9 416.6 L276.1 420.6 L280.2 424.6 L284.3 428.6 L288.5 432.6 L292.5 436.6 L296.5 440.7 L300.4 444.8 L304.3 448.9 L308.1 452.9 L312.0 457.0 L315.9 461.1 L319.8 465.2 L323.8 469.2 L328.0 473.2 L332.3 477.2 L336.7 481.1 L341.3 484.9 L346.2 488.7 L351.2 492.5 L356.4 496.2 L361.7 499.8 L367.2 503.4 L372.8 507.0 L378.5 510.5 L384.4 514.0 L390.3 517.5 L396.3 520.9 L402.3 524.4 L408.4 527.8 L414.6 531.1 L420.7 534.5 L426.9 537.8 L433.2 541.2 L439.5 544.5 L445.9 547.7 L452.5 550.9 L459.0 554.2 L465.7 557.3 L472.4 560.5 L479.1 563.6 L485.8 566.8 L492.5 569.9 L499.2 573.0 L505.9 576.1 L512.6 579.2 L519.2 582.3 L525.9 585.4 L532.5 588.6 L539.2 591.9 L545.9 595.2 L552.7 598.4 L559.4 601.7 L566.1 604.9 L572.8 608.1 L579.4 611.2 L586.0 614.1 L592.5 616.9 L599.0 619.6 L605.3 622.1 L611.5 624.4 L617.7 626.5 L623.8 628.5 L629.9 630.4 L636.0 632.2 L641.9 633.9 L647.9 635.5 L653.7 636.9 L659.5 638.3 L665.2 639.4 L670.8 640.5 L676.4 641.3 L681.8 642.1 L687.1 642.7 L692.3 643.1 L697.5 643.3 L702.7 643.2 L707.8 642.9 L713.0 642.4 L718.0 641.8 L723.0 641.0 L727.9 640.2 L732.5 639.2 L737.0 638.2 L741.3 637.2 L745.4 636.2 L749.2 635.3 L752.6 634.5 L755.8 633.7 L758.6 633.0 L761.0 632.3 L763.2 631.5 L765.1 630.8 L766.8 630.0 L768.3 629.2 L769.5 628.5 L770.7 627.7 L771.6 627.0 L772.5 626.4 L773.3 625.8 L774.0 625.2 L774.7 624.7 L775.4 624.4',
    name: 'I-280',
    blurb: 'The scenic one, over Crystal Springs. Longer, prettier, no trucks.',
    d: 'M177.7 100.6 Q177.7 100.6 159.8 121.6 Q141.9 142.6 127.5 162.5 Q113.1 182.4 113.1 204.6 Q113.1 226.8 124.6 247.8 Q136.2 268.9 155.8 293.4 Q175.4 318 203.1 347.2 Q230.8 376.5 259.6 404.6 Q288.5 432.6 317.4 460.6 Q346.2 488.7 386.5 513.2 Q426.9 537.8 473.1 560 Q519.2 582.3 565.4 603.3 Q611.5 624.4 651.9 633.8 Q692.3 643.1 724 638.4 Q755.8 633.7 765.6 629 T775.4 624.4',
  },
];

/** Stylised coastline geometry for the map backdrop (same viewBox). */
export const mapGeometry = {
  pacific:
    'M46.2 70.2 L46.7 73.5 L47.4 77.4 L48.3 82.1 L49.3 87.2 L50.4 92.9 L51.5 98.9 L52.6 105.2 L53.8 111.8 L54.8 118.6 L55.7 125.4 L56.5 132.2 L57.2 139.0 L57.6 145.6 L57.7 152.0 L57.5 158.3 L57.0 164.9 L56.1 171.5 L55.1 178.2 L53.9 185.0 L52.5 191.9 L51.2 198.8 L49.9 205.7 L48.7 212.5 L47.6 219.3 L46.8 226.1 L46.2 232.7 L46.0 239.2 L46.2 245.5 L46.7 251.7 L47.4 257.8 L48.4 263.9 L49.6 269.8 L50.9 275.6 L52.4 281.4 L54.1 287.2 L55.9 292.9 L57.9 298.6 L59.9 304.3 L62.1 310.1 L64.4 315.8 L66.8 321.6 L69.2 327.4 L71.8 333.2 L74.6 339.0 L77.6 344.7 L80.7 350.4 L84.0 356.1 L87.4 361.8 L90.9 367.6 L94.4 373.3 L98.0 379.1 L101.5 385.0 L105.1 390.9 L108.6 396.9 L112.0 403.0 L115.4 409.2 L118.6 415.5 L121.8 421.9 L124.9 428.3 L127.9 434.8 L130.9 441.3 L134.0 447.9 L137.0 454.5 L140.1 461.2 L143.4 468.0 L146.7 474.9 L150.1 481.7 L153.7 488.7 L157.5 495.7 L161.5 502.8 L165.8 509.9 L170.2 517.2 L174.8 524.5 L179.6 532.0 L184.6 539.5 L189.6 547.1 L194.7 554.7 L199.9 562.3 L205.1 569.9 L210.3 577.6 L215.5 585.2 L220.7 592.9 L225.8 600.5 L230.8 608.0 L235.7 615.7 L240.7 623.5 L245.6 631.6 L250.5 639.8 L255.5 648.0 L260.4 656.2 L265.4 664.3 L270.3 672.2 L275.3 680.0 L280.2 687.4 L285.2 694.5 L290.1 701.3 L295.1 707.5 L300.0 713.2 L305.1 718.5 L310.5 723.4 L316.1 728.0 L321.8 732.2 L327.6 736.2 L333.3 739.8 L338.9 743.2 L344.4 746.3 L349.6 749.1 L354.5 751.8 L359.0 754.1 L363.0 756.3 L366.4 758.2 L369.2 760.0',
  bayWest:
    'M196.2 70.2 L196.4 73.0 L196.8 76.6 L197.2 80.8 L197.7 85.4 L198.3 90.5 L198.8 95.9 L199.4 101.6 L200.0 107.4 L200.5 113.2 L200.9 119.1 L201.3 124.8 L201.7 130.3 L201.9 135.5 L201.9 140.3 L201.8 144.8 L201.5 149.2 L201.0 153.4 L200.4 157.5 L199.8 161.6 L199.0 165.6 L198.3 169.5 L197.6 173.5 L197.0 177.5 L196.5 181.6 L196.1 185.7 L195.9 189.9 L195.9 194.3 L196.2 198.8 L196.7 203.4 L197.3 208.2 L198.1 213.0 L199.1 218.0 L200.2 223.0 L201.4 228.0 L202.6 233.1 L204.0 238.2 L205.5 243.4 L207.0 248.5 L208.6 253.7 L210.2 258.8 L211.8 263.9 L213.5 268.9 L215.1 274.0 L216.7 279.1 L218.4 284.4 L220.0 289.6 L221.7 294.9 L223.5 300.2 L225.4 305.5 L227.3 310.6 L229.4 315.7 L231.6 320.7 L234.0 325.6 L236.6 330.3 L239.3 334.8 L242.3 339.1 L245.5 343.1 L248.9 347.0 L252.6 350.6 L256.4 354.1 L260.3 357.5 L264.4 360.8 L268.6 363.9 L273.0 367.0 L277.4 370.1 L281.8 373.2 L286.4 376.2 L290.9 379.4 L295.5 382.6 L300.0 385.8 L304.6 389.2 L309.2 392.5 L313.9 395.9 L318.6 399.2 L323.4 402.5 L328.3 405.9 L333.2 409.2 L338.1 412.6 L343.2 415.9 L348.3 419.3 L353.4 422.6 L358.6 425.9 L363.9 429.3 L369.2 432.6 L374.6 436.0 L380.1 439.5 L385.6 443.1 L391.1 446.7 L396.8 450.3 L402.4 453.9 L408.2 457.5 L414.0 461.0 L419.8 464.4 L425.7 467.7 L431.7 470.9 L437.8 473.9 L443.8 476.8 L450.0 479.4 L456.3 481.7 L462.7 483.9 L469.2 485.7 L475.9 487.4 L482.6 489.0 L489.4 490.4 L496.2 491.8 L502.9 493.2 L509.7 494.5 L516.4 495.9 L523.1 497.4 L529.6 499.0 L536.0 500.8 L542.3 502.8 L548.5 504.9 L554.6 507.1 L560.6 509.3 L566.6 511.6 L572.5 514.0 L578.3 516.4 L584.1 518.8 L589.9 521.4 L595.6 524.0 L601.2 526.6 L606.7 529.3 L612.2 532.1 L617.7 535.0 L623.1 537.8 L628.4 540.9 L633.6 544.0 L638.7 547.3 L643.7 550.7 L648.7 554.2 L653.6 557.7 L658.4 561.2 L663.2 564.8 L668.1 568.3 L672.9 571.8 L677.7 575.2 L682.5 578.4 L687.4 581.6 L692.3 584.6 L697.4 587.6 L702.8 590.5 L708.4 593.5 L714.1 596.5 L719.9 599.4 L725.6 602.3 L731.3 605.1 L736.7 607.7 L741.9 610.2 L746.8 612.6 L751.3 614.7 L755.3 616.6 L758.7 618.3 L761.5 619.7',
  bayEast:
    'M784.6 631.4 L781.9 627.1 L778.6 621.8 L774.8 615.6 L770.6 608.6 L765.9 601.1 L761.0 593.0 L755.8 584.6 L750.3 576.0 L744.7 567.2 L738.9 558.4 L733.0 549.8 L727.1 541.5 L721.2 533.6 L715.4 526.2 L709.4 519.1 L703.2 512.1 L696.7 505.1 L690.0 498.2 L683.2 491.4 L676.2 484.6 L669.2 477.9 L662.2 471.3 L655.3 464.7 L648.4 458.1 L641.7 451.7 L635.3 445.3 L629.0 438.9 L623.1 432.6 L617.5 426.5 L612.2 420.5 L607.1 414.7 L602.3 409.1 L597.6 403.5 L593.0 397.9 L588.5 392.4 L583.9 386.9 L579.3 381.2 L574.6 375.5 L569.8 369.6 L564.7 363.6 L559.4 357.3 L553.8 350.8 L548.0 343.9 L541.9 336.8 L535.6 329.3 L529.2 321.7 L522.6 314.0 L515.9 306.1 L509.1 298.2 L502.3 290.2 L495.5 282.4 L488.6 274.6 L481.7 267.0 L474.9 259.5 L468.2 252.4 L461.5 245.5 L454.9 238.9 L448.1 232.5 L441.3 226.2 L434.5 220.1 L427.6 214.1 L420.8 208.2 L413.9 202.4 L407.2 196.7 L400.5 191.1 L393.9 185.5 L387.5 180.0 L381.2 174.6 L375.1 169.1 L369.2 163.7 L363.5 158.3 L357.9 153.0 L352.5 147.7 L347.1 142.5 L341.9 137.3 L336.7 132.2 L331.7 127.2 L326.8 122.2 L322.1 117.3 L317.4 112.4 L312.9 107.6 L308.5 102.8 L304.2 98.2 L300.0 93.5 L295.9 88.9 L291.8 84.1 L287.8 79.2 L283.8 74.3 L279.9 69.4 L276.2 64.6 L272.6 59.9 L269.2 55.4 L266.0 51.2 L263.0 47.2 L260.3 43.5 L257.8 40.3 L255.7 37.4 L253.8 35.1',
} as const;

/* ========================================================================== */
/*  Scroll scenes — drive ScrollOverlays.tsx                                   */
/* ========================================================================== */

/**
 * Ranges are tuned to the actual footage in /public/assets/scroll_optimized.mp4
 * (35.6s, FOUR dives crossfaded):
 *
 *   0.000 – 0.236   Dive A — rainforest canopy into a hanging açaí cluster
 *   0.253 – 0.500   Dive B — frozen pulp churning in the blender
 *   0.517 – 0.756   Dive C — the finished cup on the counter, van behind
 *   0.781 – 1.000   Dive D — the street dissolves; the cup floats free and
 *                            settles into a locked-off hero product shot
 *
 * The gaps between scene ranges sit on the crossfades, so the frame is empty
 * exactly when the camera changes scene.
 *
 * `align` is chosen per scene so the card never lands on the hero subject:
 * the cup sits left-of-centre through Dive C, so those cards go right.
 */
export const scrollScenes: ScrollScene[] = [
  {
    id: 'scene-harvest',
    navLabel: 'The Harvest',
    start: 0.0,
    end: 0.225,
    eyebrow: 'From palm to pulp',
    title: 'It starts in the floodplain.',
    body: 'Wild açaí, hand-picked from palms in Pará, Brazil. Pulped within hours, flash-frozen, shipped cold. No sorbet base, no syrup, no filler — the fruit and nothing else.',
    tags: ['Wild-harvested', 'Single origin', 'Zero filler'],
    stats: [
      { value: '100%', label: 'Wild-harvested' },
      { value: '0', label: 'Fillers or syrups' },
      { value: 'Pará', label: 'Single origin' },
    ],
    align: 'left',
  },
  {
    id: 'scene-blend',
    navLabel: 'The Blend',
    start: 0.265,
    end: 0.49,
    eyebrow: 'Where the layers are built',
    title: 'Blended to velvet, then layered.',
    body: 'This is not a smoothie with sprinkles on top. Ribbons of Leite Ninho, Leite Condensado and Nutella run through the cup, so every spoonful — top, middle and bottom — hits differently.',
    tags: ['Leite Ninho', 'Leite Condensado', 'Layered, not topped'],
    stats: [
      { value: '3', label: 'Layered ribbons' },
      { value: '10', label: 'Topping options' },
      { value: '1', label: 'Correct way to build it' },
    ],
    align: 'left',
  },
  {
    id: 'scene-bowl',
    navLabel: 'The Bowl',
    start: 0.53,
    end: 0.745,
    eyebrow: 'Built for the Bay',
    title: 'Fuel that actually fills you up.',
    body: 'Antioxidant-dense, plant-powered and genuinely filling. Built for the ride up Hawk Hill, the post-lift refuel, the 2pm desk wall and the walk back from Ocean Beach.',
    tags: ['Vegan base', 'Clean energy', '16 oz / 32 oz'],
    stats: [
      { value: 'Clean', label: 'Slow-release energy' },
      { value: 'Vegan', label: 'Base by default' },
      { value: '16/32', label: 'Ounce options' },
    ],
    align: 'left',
  },
  {
    id: 'scene-cup',
    navLabel: 'The Cup',
    start: 0.79,
    end: 1.0,
    eyebrow: 'And it all pours into',
    title: 'One perfect cup.',
    body: 'Pará, the blend, the layers and the route — the whole thing, in your hands. Order the night before and walk straight up to the window.',
    tags: ['Layered, not topped', 'Pre-order & skip the line', 'SF → San José, daily'],
    align: 'left',
  },
];

/* ========================================================================== */
/*  Helpers                                                                    */
/* ========================================================================== */

/**
 * Bowl total = base price + $5 for every optional topping beyond the included
 * three. Banana is free and is never counted.
 */
export function calculateBowlTotal(basePrice: number, toppingCount: number): number {
  const extras = Math.max(0, toppingCount - INCLUDED_TOPPING_COUNT);
  return basePrice + extras * EXTRA_TOPPING_PRICE;
}

/** Format a USD number the way the storefront menu does: $16.00 */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value);
}

/** Look up a topping by id. */
export function getTopping(id: string): Topping | undefined {
  return toppings.find((t) => t.id === id);
}

/** Group optional toppings by category, preserving declaration order. */
export function groupToppingsByCategory(): Record<ToppingCategory, Topping[]> {
  return optionalToppings.reduce(
    (acc, topping) => {
      acc[topping.category].push(topping);
      return acc;
    },
    { drizzle: [], fruit: [], crunch: [], candy: [] } as Record<ToppingCategory, Topping[]>,
  );
}
