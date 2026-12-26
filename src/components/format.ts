export function formatPrice(amount: number): string {
  const hasCents = Math.abs(amount % 1) > 0.001;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amount);
}

export function discountPercent(price: number, originalPrice: number): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

const COLOR_HEX_MAP: Record<string, string> = {
  'matte black': '#18181b',
  'night black': '#111827',
  'slate black': '#1f2937',
  'obsidian black': '#18181b',
  'obsidian crimson': '#b91c1c',
  'red black': '#dc2626',
  'crimson black': '#991b1b',
  'crimson red': '#dc2626',
  'charcoal red': '#ef4444',
  'graphite crimson': '#e11d48',
  'midnight blue': '#1d4ed8',
  'cobalt blue': '#2563eb',
  'twilight gray': '#64748b',
  'pearl gray': '#cbd5e1',
  'silver frost': '#e2e8f0',
};

export function colorToHex(colorName: string): string {
  return COLOR_HEX_MAP[colorName.trim().toLowerCase()] ?? '#71717a';
}

export const IMAGE_PRESETS = [
  { label: 'Studio Over-Ear (Flagship)', url: '/images/home.jpg' },
  { label: 'Foldable Crimson ANC', url: '/images/discount.jpg' },
  { label: 'Over-Ear Headphones 1', url: '/images/product1.svg' },
  { label: 'Crimson Sport Headphones', url: '/images/product2.svg' },
  { label: 'Night Edition Headphones', url: '/images/product3.svg' },
  { label: 'Cobalt Edition Headphones', url: '/images/product4.svg' },
  { label: 'Twilight Silver Headphones', url: '/images/product5.svg' },
  { label: 'Airdopes TWS Earbuds', url: '/images/earbuds.svg' },
  { label: 'FlexBand Neckband', url: '/images/neckband.svg' },
  { label: 'Stone 360 Speaker', url: '/images/speaker.svg' },
  { label: 'Wave AMOLED Smartwatch', url: '/images/watch.svg' },
] as const;
