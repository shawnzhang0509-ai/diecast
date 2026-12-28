import type { Product } from '../types/product';

/** Stable storefront id; Trade Me listing id changes on every relist. */
export type TrademeLinkEntry = {
  listingId?: number | string;
  /** Paste full URL after relist; prefer listingId long term. */
  trademeUrl?: string;
  price?: number;
  /** What this site sells it for (ledger /api/storefront: Trade Me price less the site discount); absent = not buyable here. */
  sitePrice?: number;
  status?: Product['status'];
  sold?: boolean;
};

export type TrademeLinksFile = Record<string, TrademeLinkEntry>;

const LISTING_ID_RE = /\/a\/listing\/(\d+)/i;

export function trademeUrlFromListingId(listingId: number | string): string {
  return `https://www.trademe.co.nz/a/listing/${listingId}`;
}

export function parseListingIdFromUrl(url: string): string | undefined {
  const m = url.match(LISTING_ID_RE);
  return m?.[1];
}

export function resolveTrademeUrl(entry: TrademeLinkEntry | undefined): string | undefined {
  if (!entry) return undefined;
  if (entry.sold) return undefined;
  if (entry.listingId != null && String(entry.listingId).length > 0) {
    return trademeUrlFromListingId(entry.listingId);
  }
  if (entry.trademeUrl?.trim()) {
    return entry.trademeUrl.trim();
  }
  return undefined;
}

export function applyTrademeLinks(products: Product[], links: TrademeLinksFile): Product[] {
  return products.map((p) => {
    const link = links[p.id];
    if (!link) return p;

    const trademeUrl = resolveTrademeUrl(link);
    const status = link.sold ? ('sale' as const) : link.status ?? p.status;
    const tm = typeof link.price === 'number' ? link.price : p.price;
    const site = typeof link.sitePrice === 'number' && !link.sold ? link.sitePrice : undefined;

    return {
      ...p,
      price: site ?? tm,
      buyHere: site != null,
      tradeMePrice: site != null && trademeUrl ? tm : undefined,
      status,
      trademeUrl,
      trademeListingId:
        link.listingId != null
          ? String(link.listingId)
          : link.trademeUrl
            ? parseListingIdFromUrl(link.trademeUrl)
            : undefined,
    };
  });
}
