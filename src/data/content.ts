import media from './media.json'

export type MediaKey = keyof typeof media

/** Responsive <img> attributes for an optimised work photo. */
export function img(key: MediaKey, sizes = '(min-width: 1024px) 50vw, 100vw') {
  const m = media[key]
  const srcSet = m.sizes.map((w) => `/media/work/${key}-${w}.webp ${w}w`).join(', ')
  const largest = m.sizes[m.sizes.length - 1]
  return {
    src: `/media/work/${key}-${largest}.webp`,
    srcSet,
    sizes,
    style: { aspectRatio: String(m.ratio) },
    lqip: m.lqip,
    ratio: m.ratio,
  }
}

export const contact = {
  phone: '+91 98450 63655',
  phoneHref: 'tel:+919845063655',
  whatsapp: 'https://wa.me/919845063655?text=' + encodeURIComponent('Hi Prime Associates! I would like a quote for…'),
  email: 'prime.a9b@gmail.com',
  emailHref: 'mailto:prime.a9b@gmail.com',
  addressLines: ['No. 873, Dar-ul-Noor, Ground Floor', '14th B Cross Road, Opp. Brahma Kumaris', 'Indiranagar 2nd Stage', 'Bengaluru 560038'],
  // Prime Associates' own Google business profile (place 12.974946, 77.6348486)
  mapsHref: 'https://maps.google.com/?cid=697720880184645341',
  mapsEmbed: 'https://maps.google.com/maps?q=12.974946,77.6348486&z=17&output=embed',
}

export const nav = [
  { label: 'Services', href: '#services' },
  { label: 'Print Lab', href: '#print-lab' },
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
]

export type Service = {
  no: string
  title: string
  blurb: string
  tags: string[]
  image: MediaKey
  ink: 'cyan' | 'magenta' | 'yellow' | 'key'
  /** the matching option in the quote form */
  quote: string
}

export const services: Service[] = [
  {
    no: '01',
    title: 'Design Studio',
    blurb: 'Logos, banners and campaign artwork, proofed before we print.',
    tags: ['Artwork', 'Layouts', 'Proofing'],
    image: 'humana-banner-design',
    quote: 'Design & Artwork',
    ink: 'cyan',
  },
  {
    no: '02',
    title: 'Digital & Offset Printing',
    blurb: 'Colour, B/W and bulk offset runs in any volume.',
    tags: ['B/W & colour', 'Offset', 'Photocopy'],
    image: 'print-books',
    quote: 'Digital and Offset Printing',
    ink: 'magenta',
  },
  {
    no: '03',
    title: 'ID Cards & Lanyards',
    blurb: 'Photo IDs and printed lanyards built for daily wear.',
    tags: ['PVC cards', 'Lanyards', 'Holders'],
    image: 'moder-lanyard-yellow',
    quote: 'Lanyards',
    ink: 'yellow',
  },
  {
    no: '04',
    title: 'Corporate Gifting & Merch',
    blurb: 'Mugs, tees, caps and diaries people actually keep.',
    tags: ['Mugs', 'Apparel', 'Diaries'],
    image: 'startek-mug',
    quote: 'Custom Corporate Gifting Solutions',
    ink: 'key',
  },
  {
    no: '05',
    title: 'Office Stationery',
    blurb: 'Letterheads, envelopes and visiting cards.',
    tags: ['Letterheads', 'Visiting cards', 'Envelopes'],
    image: 'archwell-pen',
    quote: 'Office Stationery Printing',
    ink: 'cyan',
  },
  {
    no: '06',
    title: 'Signage & Large Format',
    blurb: 'Banners, standees and signage, indoors or out.',
    tags: ['Banners', 'Posters', 'Signage'],
    image: 'fire-order-signage',
    quote: 'Large Format Printing',
    ink: 'magenta',
  },
  {
    no: '07',
    title: 'Office & Event Branding',
    blurb: 'Wall graphics, pillar wraps and event flags.',
    tags: ['Wall graphics', 'Pillar wraps', 'Flags'],
    image: 'humana-pillars-close',
    quote: 'Office & Event Branding',
    ink: 'yellow',
  },
  {
    no: '08',
    title: 'Binding & Lamination',
    blurb: 'Spiral, hard and project binding. Hot and cold lamination.',
    tags: ['Spiral', 'Hard bound', 'Lamination'],
    image: 'spiral-binding',
    quote: 'Spiral, Hard, or Project Binding',
    ink: 'key',
  },
]

/** Service names exactly as the quote email template has always received them. */
export const quoteServices = [
  'Design & Artwork',
  'Digital and Offset Printing',
  'Photocopying (B/W and Colour)',
  'Office Stationery Printing',
  'Photo Identity Cards and Visiting Cards',
  'Lanyards',
  'Custom Corporate Gifting Solutions',
  'Mug, Bottle, T-Shirt, and Cap Printing',
  'Large Format Printing',
  'Office & Event Branding',
  'Lamination (Cold and Hot)',
  'Spiral, Hard, or Project Binding',
]

export const process = [
  { no: '01', title: 'Brief', text: 'WhatsApp, call or walk in.' },
  { no: '02', title: 'Proof', text: 'Nothing prints until you approve.' },
  { no: '03', title: 'Print', text: 'Colour-checked, sheet by sheet.' },
  { no: '04', title: 'Deliver', text: 'Finished and handed over on time.' },
]

export const values = [
  {
    ink: 'cyan' as const,
    plate: 'C',
    name: 'Cyan',
    value: 'Quality',
    text: 'The right paper, ink and finish. Every time.',
  },
  {
    ink: 'magenta' as const,
    plate: 'M',
    name: 'Magenta',
    value: 'Precision',
    text: 'Exact shades, clean trims. Checked twice.',
  },
  {
    ink: 'yellow' as const,
    plate: 'Y',
    name: 'Yellow',
    value: 'On time',
    text: 'Your date is our deadline.',
  },
  {
    ink: 'key' as const,
    plate: 'K',
    name: 'Key',
    value: 'Trust',
    text: 'Honest pricing. We keep our word.',
  },
]

export type Project = {
  id: string
  client: string
  title: string
  scope: string[]
  cover: MediaKey
  gallery: MediaKey[]
  video?: string
  span: 'wide' | 'tall' | 'square'
}

export const featured = {
  client: 'Startek × Humana',
  text: 'Offices, events, merchandise and signage. Designed, printed and installed by one team.',
  slides: [
    { key: 'humana-lobby' as MediaKey, caption: 'Reception & lobby signage' },
    { key: 'humana-pillars' as MediaKey, caption: 'Pillar wraps across the floor' },
    { key: 'humana-wall-values' as MediaKey, caption: 'Values & mission wall' },
    { key: 'humana-entrance-wall' as MediaKey, caption: 'Entrance feature wall' },
  ],
}

export const projects: Project[] = [
  {
    id: 'moder',
    client: 'Moder',
    title: 'Lanyards & ID cards',
    scope: ['Printed lanyards', 'ID cards', 'Visitor passes'],
    cover: 'moder-lanyard-yellow',
    gallery: ['moder-lanyard-yellow', 'moder-lanyard-orange', 'moder-lanyard-blue', 'moder-lanyard-id', 'moder-id-cards'],
    span: 'tall',
  },
  {
    id: 'humana-events',
    client: 'Humana × Startek',
    title: 'Event flags & bunting',
    scope: ['Flags', 'Bunting', 'Floor décor'],
    cover: 'humana-floor-flags',
    gallery: ['humana-floor-flags', 'humana-bunting-ceiling', 'humana-flag', 'humana-flag-desk', 'humana-live-banner', 'humana-banner-design'],
    video: '/media/work/humana-bunting.mp4',
    span: 'wide',
  },
  {
    id: 'scps',
    client: 'Silicon City Public School',
    title: 'Sports Meet 2026 & school kits',
    scope: ['Caps', 'Bags', 'Workbooks', 'ID cards'],
    cover: 'scps-cap',
    gallery: ['scps-cap', 'scps-bag', 'scps-workbook-design', 'id-cards'],
    span: 'square',
  },
  {
    id: 'startek',
    client: 'Startek',
    title: '#StartekLife merchandise',
    scope: ['Lanyards', 'Diaries', 'Mugs', 'Apparel'],
    cover: 'startek-diary',
    gallery: ['startek-diary', 'startek-lanyard-yellow', 'startek-lanyard-blue', 'startek-mug', 'startek-tshirt', 'startek-womens-day', 'startek-badge-design'],
    span: 'tall',
  },
  {
    id: 'avanze',
    client: 'Avanze',
    title: 'Employee ID cards',
    scope: ['Photo ID cards', 'Holders'],
    cover: 'avanze-id-cards',
    gallery: ['avanze-id-cards'],
    span: 'square',
  },
  {
    id: 'signage',
    client: 'Workplaces',
    title: 'Safety & wayfinding signage',
    scope: ['Fire orders', 'Access signs'],
    cover: 'fire-order-signage',
    gallery: ['fire-order-signage', 'entry-signage', 'print-books', 'spiral-binding'],
    span: 'square',
  },
]

export const clients = {
  corporate: ['Startek', 'Moder', 'Avanze', 'Tesco', 'Pressto'],
  education: ['Silicon City Public School', 'Pristine Public School', 'Elegant International School', 'B Mona High School'],
}

export const ribbon = ['Design', 'Print', 'Bind', 'Brand', 'ID Cards', 'Lanyards', 'Mugs', 'Diaries', 'Banners', 'Signage', 'Office Branding', 'Stationery']

/* ------------------------------------------------------------------
   A note from the proprietor. A few drafts in Jameel's voice:
   change `activeNote` to switch which one the site shows.
------------------------------------------------------------------- */
export type ProprietorNote = { id: string; lead: string; accent: string; body: string[]; signoff: string }

export const proprietorNotes: ProprietorNote[] = [
  {
    id: 'one-rule',
    lead: 'I started Prime with one rule:',
    accent: 'print it like it’s ours.',
    body: [
      'Fifty visiting cards or a whole office floor, every job gets the same care. I look over the proofs myself, and if something isn’t right, we put it right before it ever reaches you.',
    ],
    signoff: 'Planning something? Drop us a request and we’ll take it from there.',
  },
  {
    id: 'two-names',
    lead: 'Your name goes on the work.',
    accent: 'So does ours.',
    body: [
      'That’s why every proof gets a second look and every deadline is one we mean to keep. Big run or small, it’s the same people and the same care.',
    ],
    signoff: 'Thank you for letting us be part of your story.',
  },
  {
    id: 'small-decisions',
    lead: 'Good printing is a hundred small decisions',
    accent: 'you never have to notice.',
    body: [
      'The right paper. The exact shade of your blue. A card that feels right in the hand. We sweat those details so that what arrives is exactly what you approved.',
    ],
    signoff: 'Thank you for trusting us with your name.',
  },
  {
    id: 'long-memory',
    lead: 'We’re a small shop',
    accent: 'with a long memory.',
    body: [
      'We remember your colours, your logo files and how you like your cards cut, so the next order is easier than the last. It’s why our clients keep coming back.',
    ],
    signoff: 'Whatever you’re planning next, we’d love to print it.',
  },
]

export const activeNote = 'one-rule'
export const proprietorNote = proprietorNotes.find((n) => n.id === activeNote) ?? proprietorNotes[0]
