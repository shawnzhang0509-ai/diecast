import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useProducts } from '../context/ProductsContext';
import ProductImage from '../components/ProductImage';
import { formatPrice } from '../data/products';
import { SHIPPING_ZONES, formatNzd } from '@/config/shipping';
import { usePageTitle } from '../hooks/use-page-title';
import { seen } from '../lib/visits';

// Buy direct (owner 2026-12-28: 网站比 Trade Me 便宜 6 块钱, no success fee): the visitor leaves name, email, address and
// area; the ledger works out the price (/api/site-order, never this page's number) and answers with the bank details.
// The server mails the same and tells the team; once someone sees the money, the model is ordered in.
const ORDER_URL =
  import.meta.env.VITE_SITE_ORDER_URL?.trim() || 'https://ledger-nu-ruddy.vercel.app/api/site-order';
const ZONE_KEY = 'driftae-shipping-zone';

type Placed = { ref: string; model: string; price: number; shipping: number; total: number; bank: { name: string; account: string } };

function savedZone(): string {
  try {
    return localStorage.getItem(ZONE_KEY) ?? '';
  } catch {
    return '';
  }
}

const field =
  'w-full border border-driftae-border bg-[#0D0D0D] px-3 py-2.5 font-body text-[14px] text-driftae-white focus:border-driftae-gold focus:outline-none';
const label = 'mb-1 block font-body text-[12px] uppercase tracking-[0.1em] text-driftae-muted';

export default function CheckoutPage() {
  const { id } = useParams();
  const { getProductById, loading } = useProducts();
  const product = id ? getProductById(id) : undefined;
  usePageTitle('Checkout');
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', zone: savedZone(), note: '', website: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle');
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState<Placed | null>(null);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const zone = SHIPPING_ZONES.find((z) => z.id === form.zone);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!product) return;
    setState('sending');
    try {
      const res = await fetch(ORDER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, productId: product.id }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ref) throw new Error(body.error || 'Please try again later.');
      setPlaced(body as Placed);
      seen({ act: '下单成功' });
      window.scrollTo(0, 0);
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Please try again later.');
    }
  }

  const wrap = (children: React.ReactNode) => (
    <div className="mx-auto px-5 pb-24 pt-32 sm:px-10" style={{ maxWidth: 760 }}>{children}</div>
  );

  if (placed) {
    return wrap(
      <>
        <h1 className="font-display text-[32px] font-light text-driftae-white">Thank you! Order {placed.ref}</h1>
        <p className="mt-3 font-body text-[15px] text-driftae-muted">{placed.model}</p>
        <div className="mt-8 border border-driftae-gold p-5 font-body text-[15px] text-driftae-white">
          <p className="text-[12px] uppercase tracking-[0.1em] text-driftae-muted">Please pay by bank transfer</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="text-driftae-muted">Account name</dt><dd>{placed.bank.name}</dd>
            <dt className="text-driftae-muted">Account number</dt><dd className="font-medium tracking-wide">{placed.bank.account}</dd>
            <dt className="text-driftae-muted">Reference</dt><dd className="font-medium text-driftae-gold">{placed.ref}</dd>
            <dt className="text-driftae-muted">Amount</dt><dd className="font-medium">{formatNzd(placed.total)}</dd>
          </dl>
          <p className="mt-3 text-[13px] text-driftae-muted">
            Model {formatNzd(placed.price)} + courier {formatNzd(placed.shipping)}
          </p>
        </div>
        <p className="mt-6 font-body text-[14px] leading-relaxed text-driftae-muted">
          We've emailed you these details too. As soon as your payment arrives we order your model in and email you; it
          usually reaches you 2–3 weeks after that, by tracked courier. Questions? Just reply to our email.
        </p>
        <Link to="/collection" className="mt-8 inline-block text-driftae-gold hover:underline">Keep browsing</Link>
      </>,
    );
  }

  if (loading) return wrap(<p className="font-body text-driftae-muted">Loading…</p>);
  if (!product || !product.buyHere) {
    return wrap(
      <>
        <h1 className="font-display text-[28px] font-light text-driftae-white">This model can't be ordered here right now</h1>
        <Link to={product ? `/product/${product.id}` : '/collection'} className="mt-6 inline-block text-driftae-gold hover:underline">
          Back
        </Link>
      </>,
    );
  }

  return wrap(
    <>
      <h1 className="font-display text-[32px] font-light text-driftae-white">Checkout</h1>
      <div className="mt-6 flex items-center gap-4 border border-driftae-border p-3">
        <div className="w-24 shrink-0"><ProductImage src={product.image} alt={product.name} aspectRatio="4/3" /></div>
        <div className="font-body">
          <p className="text-[14px] text-driftae-white">{product.name}</p>
          <p className="mt-1 text-[15px] text-driftae-gold">{formatPrice(product.price)}</p>
          {product.tradeMePrice != null && product.tradeMePrice > product.price && (
            <p className="text-[12px] text-driftae-muted">
              {formatPrice(product.tradeMePrice)} on Trade Me: you save {formatPrice(product.tradeMePrice - product.price)}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="co-name" className={label}>Name</label>
          <input id="co-name" required autoComplete="name" value={form.name} onChange={set('name')} className={field} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="co-email" className={label}>Email</label>
            <input id="co-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} className={field} />
          </div>
          <div>
            <label htmlFor="co-phone" className={label}>Phone (for the courier)</label>
            <input id="co-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} className={field} />
          </div>
        </div>
        <div>
          <label htmlFor="co-address" className={label}>Delivery address</label>
          <textarea id="co-address" required rows={3} autoComplete="street-address" value={form.address} onChange={set('address')} className={field} />
        </div>
        <div>
          <label htmlFor="co-zone" className={label}>Delivery area</label>
          <select id="co-zone" required value={form.zone} onChange={set('zone')} className={field}>
            <option value="">Choose your area…</option>
            {SHIPPING_ZONES.map((z) => (
              <option key={z.id} value={z.id}>{z.label} · {formatNzd(z.price)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="co-note" className={label}>Note (optional)</label>
          <input id="co-note" value={form.note} onChange={set('note')} className={field} />
        </div>
        <input type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')}
          className="hidden" aria-hidden="true" />

        <div className="border-t border-driftae-border pt-5 font-body text-[15px] text-driftae-white">
          <div className="flex justify-between"><span className="text-driftae-muted">Model</span><span>{formatNzd(product.price)}</span></div>
          <div className="mt-1 flex justify-between"><span className="text-driftae-muted">Courier</span><span>{zone ? formatNzd(zone.price) : '—'}</span></div>
          <div className="mt-2 flex justify-between text-[18px]"><span>Total</span>
            <span className="text-driftae-gold">{zone ? formatNzd(product.price + zone.price) : '—'}</span></div>
        </div>

        {state === 'error' && <p className="font-body text-[13px] text-red-400">{error}</p>}
        <button type="submit" disabled={state === 'sending'} className="btn-gold w-full py-4 disabled:opacity-60">
          {state === 'sending' ? 'Placing order…' : 'Place order · pay by bank transfer'}
        </button>
        <p className="font-body text-[12px] leading-relaxed text-driftae-muted">
          Next you'll see our bank details (Proton Tech Limited); we email them to you too. Nothing is charged now. By
          ordering you agree to our <Link to="/terms" className="text-driftae-gold hover:underline">terms</Link>; your
          details are used only for this order (<Link to="/privacy" className="text-driftae-gold hover:underline">privacy</Link>).
        </p>
      </form>
    </>,
  );
}
