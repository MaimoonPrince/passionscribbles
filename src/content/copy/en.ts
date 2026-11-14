// Interface words for English pages (docs/05: "every string comes from the copy files").
// Tamil (ta.ts) and Hindi (hi.ts) must have exactly the same keys; a unit test checks it.
// Anything marked "[to confirm]" is a placeholder that `pnpm launch:check` will refuse to ship.
export const en = {
  languageName: 'English',
  meta: {
    title: 'Passion Scribbles',
    description: 'Handwriting workbooks and classes by Maimoon Prince, Chennai.',
  },
  nav: {
    label: 'Main',
    workbooks: 'Workbooks',
    courses: 'Courses',
    results: 'Student Results',
    about: 'About',
    blog: 'Blog',
    contact: 'Contact',
  },
  header: {
    home: 'Passion Scribbles home',
    skip: 'Skip to content',
    bag: 'Bag',
    bagCount: 'items in your bag',
    menu: 'Menu',
    close: 'Close menu',
    language: 'Language',
  },
  footer: {
    shop: 'Shop',
    learn: 'Learn',
    help: 'Help',
    follow: 'Follow',
    shipping: 'Shipping',
    refunds: 'Refunds',
    privacy: 'Privacy',
    terms: 'Terms',
    instagram: 'Instagram',
    youtube: 'YouTube',
    whatsapp: 'WhatsApp',
    alsoFrom: 'Also from Maimoon Prince',
    copyright: '© {year} Passion Scribbles',
  },
  brands: {
    mpTutoringAcademy: 'MP Tutoring Academy',
    modernKannamma: 'Modern Kannamma',
  },
  comingSoon: {
    mpTutoringAcademy: 'Tutoring, exam coaching and spoken English. [to confirm]',
    modernKannamma: "Women's empowerment, clarity sessions and community events. [to confirm]",
    onItsWay: 'A separate site is on its way.',
    whatsapp: 'Message us on WhatsApp',
    back: 'Back to Passion Scribbles',
  },
  placeholder: {
    workbookCover: 'Workbook cover',
    portrait: 'Portrait of Maimoon',
    studentPage: "Student's page",
    handwriting: '“Passion Scribbles” written by hand, replayed from recorded strokes',
  },
  shop: {
    workbooks: 'Workbooks',
    none: 'No workbooks yet.',
    from: 'from',
    allWorkbooks: '← All workbooks',
    priceToConfirm: '(price to be confirmed)',
  },
}

export type Copy = typeof en
