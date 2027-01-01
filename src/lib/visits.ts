import { useEffect } from 'react';

/**
 * Visit numbers on brain's 网站访问 card: which page, where the visit came from, which button. Only day totals are kept:
 * no cookie, no visitor id, no IP. The key is public, it only says which site. Open /?team once to leave a device out
 * (/?team=0 counts it again).
 */
const SITE = { url: 'https://brain.protontech.co.nz/api/webhooks/web/33', key: 'Q7fmEPmrRL_g6YjB_sQAILzzi8KzXbvo' };

/** Storage can be blocked; the page works without it. */
function read(s: () => Storage, k: string) {
  try { return s().getItem(k); } catch { return null; }
}
function write(s: () => Storage, k: string, v: string) {
  try { s().setItem(k, v); } catch { /* not kept */ }
}
const local = () => localStorage;
const session = () => sessionStorage;

const here = new URL(location.href);
const team = here.searchParams.get('team');
if (team !== null) {
  write(local, 'driftae.team', team === '0' ? '' : '1');
  here.searchParams.delete('team');
  history.replaceState(history.state, '', here.pathname + here.search + here.hash);
}
const off = location.hostname !== 'www.driftae.com' || window.top !== window || navigator.webdriver || !!read(local, 'driftae.team');

/** brain takes plain names only: letters, numbers and simple punctuation, starting with a letter or number. */
const plain = (s: string) =>
  s.replace(/[^\p{L}\p{N}\p{M} .,:&()/'’+·_-]+/gu, ' ').replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s+/g, ' ').trim().slice(0, 80);

function cameFrom() {
  const utm = here.searchParams.get('utm_source');
  if (utm) return plain(utm).toLowerCase() || 'direct';
  if (here.searchParams.has('fbclid')) return 'facebook.com';
  try {
    const host = new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, '');
    return host === 'driftae.com' ? 'direct' : host;
  } catch {
    return 'direct';
  }
}

let last = '';
export function seen(b: { page?: string; act?: string }) {
  if (off) return;
  const page = b.page && plain(b.page);
  if (page && page === last) return;
  let from: string | undefined;
  if (page) {
    last = page;
    if (!read(session, 'driftae.visit')) {
      from = cameFrom();
      write(session, 'driftae.visit', '1');
    }
  }
  fetch(`${SITE.url}/seen`, {
    method: 'POST', keepalive: true, credentials: 'omit', body: JSON.stringify({ key: SITE.key, page, from, act: b.act }),
  }).catch(() => {});
}

const PAGES: Record<string, string> = {
  '/': '首页', '/collection': '全部车款', '/about': '关于我们', '/returns': '退换货', '/privacy': '隐私政策', '/terms': '条款', '/giveaway': '抽奖',
};

/** A model's own page is counted by ProductDetail, once its name is known. */
export function usePageSeen(path: string) {
  useEffect(() => {
    const page = PAGES[path.replace(/(.)\/$/, '$1')] ?? (path.startsWith('/checkout/') ? '结账页' : undefined);
    if (page) seen({ page });
  }, [path]);
}

/** The links that matter, by where they go. */
const LINKS: [RegExp, string][] = [
  [/^https?:\/\/[^/]+\/checkout\//, '点了购买'],
  [/^https:\/\/(www\.)?trademe\.co\.nz\//, '去 Trade Me'],
  [/^https:\/\/m\.me\//, '去 Messenger'],
  [/^https:\/\/www\.instagram\.com\//, '去 Instagram'],
  [/^https:\/\/www\.facebook\.com\//, '去 Facebook'],
  [/^mailto:/, '发邮件'],
];
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest('a') : null;
  const act = a && LINKS.find(([to]) => to.test(a.href))?.[1];
  if (act) seen({ act });
}, true);
