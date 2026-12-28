export interface Product {
  id: string;
  name: string;
  brand: string;
  brandShort: string;
  year: string;
  mileage: string;
  price: number;
  originalPrice?: number;
  image: string;
  images: string[];
  edition?: string;
  status: 'new' | 'preorder' | 'instock' | 'sale';
  description: string;
  specs: Record<string, string>;
  tags: string[];
  /** Vehicle marque (Subaru, Porsche…) — from sync, used for collection filters. */
  marque?: string;
  vehicleModel?: string;
  /** Resolved at runtime from trademe-links.json (changes when you relist). */
  trademeUrl?: string;
  trademeListingId?: string;
  /** Buyable on this site (bank transfer); then `price` is the site price. */
  buyHere?: boolean;
  /** The Trade Me price while the car is live there, to show the saving. */
  tradeMePrice?: number;
}

export interface ProductsCatalog {
  generatedAt?: string;
  products: Product[];
}
