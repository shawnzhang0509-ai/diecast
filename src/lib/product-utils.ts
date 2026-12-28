import type { Product } from '../types/product';

/** Diecast makers in titles — not the vehicle marque. */
const MAKERS = /\b(Sun Star|NOREV|MINI GT|AutoArt|Kyosho|OttOmobile|Ignition Model)\b/i;

/** Longest first so "Mercedes-Benz" wins over "Mercedes". */
const MARQUES = [
  'Mercedes-Benz',
  'Alfa Romeo',
  'Aston Martin',
  'Land Rover',
  'DeLorean',
  'Volkswagen',
  'Lamborghini',
  'Porsche',
  'Ferrari',
  'McLaren',
  'Subaru',
  'Bugatti',
  'Jaguar',
  'Bentley',
  'Rolls-Royce',
  'Mustang',
  'Audi',
  'Ford',
  'BMW',
  'MINI',
  'Jeep',
  'Lexus',
  'Toyota',
  'Nissan',
  'Honda',
  'Mazda',
  'Volvo',
  'Peugeot',
  'Renault',
  'Citroën',
  'Citroen',
];

const MARQUE_TAGLINES: Record<string, string> = {
  Subaru: 'Rally & performance',
  Porsche: 'Sports car icon',
  'Mercedes-Benz': 'German engineering',
  Volkswagen: 'Classic VW',
  'Alfa Romeo': 'Italian soul',
  DeLorean: 'Back to the Future',
  Audi: 'Quattro legend',
  Ford: 'American muscle',
  MINI: 'British icon',
};

export function extractMarque(product: Product): string {
  if (product.marque?.trim()) return product.marque.trim();
  const t = product.tags?.find((x) => x.startsWith('marque:'));
  if (t) return t.slice(7);
  let title = product.name.replace(MAKERS, ' ').replace(/\s+/g, ' ').trim();
  for (const m of MARQUES) {
    const re = new RegExp(`\\b${m.replace(/-/g, '[- ]')}\\b`, 'i');
    if (re.test(title)) {
      if (m.toLowerCase() === 'mustang') return 'Ford';
      return m === 'Citroen' ? 'Citroën' : m;
    }
  }
  return '';
}

export function getRelatedProducts(
  products: Product[],
  productId: string,
  limit: number = 4,
): Product[] {
  const product = products.find((p) => p.id === productId);
  if (!product) return products.slice(0, limit);
  const marque = extractMarque(product);
  return products
    .filter((p) => {
      if (p.id === productId) return false;
      if (marque && extractMarque(p) === marque) return true;
      return p.brand === product.brand || p.tags.some((t) => product.tags.includes(t));
    })
    .slice(0, limit);
}

export function formatPrice(price: number): string {
  if (!price || price <= 0) return 'Price on request';
  if (price >= 1_000_000) {
    return `NZ$${(price / 1_000_000).toFixed(price % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  return `NZ$${price.toLocaleString('en-NZ')}`;
}

export function deriveBrands(products: Product[]) {
  const counts = new Map<string, number>();
  for (const p of products) {
    const marque = extractMarque(p);
    if (!marque) continue;
    counts.set(marque, (counts.get(marque) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([marque, count]) => ({
      name: marque.toUpperCase(),
      slug: marque,
      descriptor: MARQUE_TAGLINES[marque] ?? `${count} model${count === 1 ? '' : 's'}`,
      country: '',
    }));
}

export function filterByMarque(products: Product[], marqueSlug: string | null | undefined) {
  if (!marqueSlug?.trim()) return products;
  const want = marqueSlug.trim().toLowerCase();
  return products.filter((p) => extractMarque(p).toLowerCase() === want);
}

export function pickNewArrivals(products: Product[], limit = 8): Product[] {
  return [...products]
    .filter((p) => p.status === 'new' || p.status === 'instock')
    .slice(0, limit);
}

/** Can be bought right now: here, or on Trade Me. */
export function canBuyNow(product: Product): boolean {
  return Boolean(product.buyHere || product.trademeUrl);
}

/** Buyable now first, then the rest. */
export function pickMarqueeProducts(products: Product[], limit = 12): Product[] {
  const live = products.filter(canBuyNow);
  const rest = products.filter((p) => !canBuyNow(p));
  return [...live, ...rest].slice(0, limit);
}

export function pickFeaturedProduct(products: Product[]): Product | undefined {
  return products.find((p) => p.status === 'new') ?? products[0];
}

export function productMetaLine(product: Product): string {
  const scale = product.specs?.Scale;
  const marque = extractMarque(product);
  const model = product.vehicleModel || product.specs?.Model;
  return [marque || product.brand, model, product.year || scale].filter(Boolean).join(' · ');
}
