// Site-wide content. Everything marked PLACEHOLDER is draft copy to replace
// with real details before launch.

export const nav = [
  { label: 'Community', href: '/community' },
  { label: 'Learn', href: '/learn' },
  { label: 'Courses', href: '/courses' },
  { label: 'Webinars', href: '/webinars' },
  { label: 'Newsletter', href: '/newsletter' },
  { label: 'MarketMate', href: '/market-mate', soon: true },
] as const;

// PLACEHOLDER: swap in the real profile URLs.
export const socials = [
  { name: 'Instagram', href: 'https://instagram.com/', icon: 'instagram' },
  { name: 'YouTube', href: 'https://youtube.com/', icon: 'youtube' },
  { name: 'X', href: 'https://x.com/', icon: 'x' },
  { name: 'Telegram', href: 'https://t.me/', icon: 'telegram' },
  { name: 'WhatsApp', href: 'https://whatsapp.com/', icon: 'whatsapp' },
] as const;

export const photoCredits = [
  { use: 'Home — reading', author: 'Ketut Subiyanto', href: 'https://www.pexels.com/photo/calm-man-reading-book-in-bedroom-alone-4307668/' },
  { use: 'Home — students in Santiniketan', author: 'Arto Suraj', href: 'https://www.pexels.com/photo/group-of-indian-students-on-campus-bench-in-santiniketan-39006532/' },
  { use: 'Founder placeholder', author: 'Pranjall Kumar', href: 'https://www.pexels.com/photo/casual-portrait-of-a-smiling-young-man-indoors-34692967/' },
  { use: 'Founder placeholder', author: 'shootsaga', href: 'https://www.pexels.com/photo/young-woman-in-traditional-rajasthani-attire-smiling-37798732/' },
  { use: 'Founder placeholder', author: 'Prudvi Raj', href: 'https://www.pexels.com/photo/a-bearded-man-in-an-olive-colored-shirt-6595899/' },
] as const;
