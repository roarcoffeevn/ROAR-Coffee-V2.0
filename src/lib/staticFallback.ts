import type { Product, CmsPageData, CoffeeOrigin, Personality } from '../context/StoreContext';
import { BREWING_HANDBOOK_ARTICLES, type BrewingHandbookArticle } from '../data/brewingHandbook';
import { getStaticProductReviews } from './staticRuntime';

interface SnapshotFile {
  version: number;
  exportedAt: string;
  tables: {
    products: any[];
    coffee_origins: any[];
    personalities: any[];
    cms_pages: any[];
    journal_articles: any[];
    brewing_handbook_articles?: any[];
    promotions: any[];
    membership_tiers: any[];
    loyalty_settings: any[];
    site_settings: Array<{ key: string; value: string }>;
    media_assets: any[];
    game_configs?: any[];
    game_rewards?: any[];
    combos?: any[];
    roast_batches?: any[];
    inventory_logs?: any[];
    crm_automation_rules?: any[];
    crm_automation_runs?: any[];
  };
}

let cachedSnapshotPromise: Promise<SnapshotFile | null> | null = null;

async function fetchJsonSafe(url: string): Promise<any | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const SNAPSHOT_CACHE_BUSTER = '20261128-53';

export async function loadStaticSnapshot(): Promise<SnapshotFile | null> {
  if (!cachedSnapshotPromise) {
    cachedSnapshotPromise = fetch(`/roar-snapshot.json?v=${SNAPSHOT_CACHE_BUSTER}`, { cache: 'no-store' })
      .catch(() => fetch('/roar-snapshot.json', { cache: 'no-store' }))
      .then((res) => (res.ok ? (res.json() as Promise<SnapshotFile>) : null))
      .then((data) => {
        if (!data) {
          cachedSnapshotPromise = null;
        }
        return data;
      })
      .catch(() => {
        cachedSnapshotPromise = null;
        return null;
      });
  }
  return cachedSnapshotPromise;
}

function safeParseJson<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProductRow(p: any): Product {
  return {
    ...p,
    barcode: p.barcode || '',
    blend_summary_vi: p.blend_public ? p.blend_summary_vi : 'Tỷ lệ phối trộn bảo mật nội bộ',
    blend_summary_en: p.blend_public ? p.blend_summary_en : 'Confidential proprietary blend ratio',
    brewing_methods: Array.isArray(p.brewing_methods) ? p.brewing_methods : safeParseJson(p.brewing_methods_json, []),
    variants: Array.isArray(p.variants) ? p.variants : safeParseJson(p.variants_json, []),
    pricing_tiers: Array.isArray(p.pricing_tiers) ? p.pricing_tiers : safeParseJson(p.pricing_tiers_json, []),
    packaging_options: Array.isArray(p.packaging_options) ? p.packaging_options : safeParseJson(p.packaging_options_json, []),
    gallery_images: Array.isArray(p.gallery_images) ? p.gallery_images : safeParseJson(p.gallery_images_json, []),
  };
}

export async function fetchBootstrapWithFallback(): Promise<{
  settings: Record<string, string>;
  personalities: Personality[];
  origins: CoffeeOrigin[];
  tiers: any[];
  loyaltySettings: any;
  cmsPages: Record<string, CmsPageData>;
} | null> {
  const live = await fetchJsonSafe('/api/site-bootstrap');
  if (live && (live.origins?.length || live.personalities?.length || Object.keys(live.cmsPages || {}).length)) {
    return live;
  }

  const snap = await loadStaticSnapshot();
  if (!snap?.tables) return live;

  const settings: Record<string, string> = {};
  for (const row of snap.tables.site_settings || []) {
    settings[row.key] = row.value;
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const rawStatic = window.localStorage.getItem('roar_static_runtime_v1');
      if (rawStatic) {
        const parsedStatic = JSON.parse(rawStatic);
        if (parsedStatic?.settingsOverlay && typeof parsedStatic.settingsOverlay === 'object') {
          for (const [k, v] of Object.entries(parsedStatic.settingsOverlay)) {
            if (!k.startsWith('_')) {
              settings[k] = String(v ?? '');
            }
          }
        }
      }
    }
  } catch {
    // ignore storage read errors
  }

  const origins: CoffeeOrigin[] = (snap.tables.coffee_origins || []).map((o) => ({
    ...o,
    related_skus: safeParseJson(o.related_skus_json, []),
  }));

  const cmsPages: Record<string, CmsPageData> = {};
  for (const p of snap.tables.cms_pages || []) {
    cmsPages[p.slug] = {
      ...p,
      sections: safeParseJson(p.sections_json, []),
    };
  }

  return {
    settings,
    personalities: snap.tables.personalities || [],
    origins,
    tiers: snap.tables.membership_tiers || [],
    loyaltySettings: (snap.tables.loyalty_settings || [])[0] || null,
    cmsPages,
  };
}

export async function fetchProductsWithFallback(queryParams?: URLSearchParams): Promise<Product[]> {
  const qs = queryParams ? queryParams.toString() : '';
  const live = await fetchJsonSafe(`/api/products${qs ? `?${qs}` : ''}`);
  if (live && Array.isArray(live.products)) {
    return live.products;
  }

  const snap = await loadStaticSnapshot();
  if (!snap?.tables?.products) return [];

  const category = queryParams?.get('category');
  const screen = queryParams?.get('screen');
  const processing = queryParams?.get('processing');
  const coffeeType = queryParams?.get('coffee_type');
  const mascot = queryParams?.get('mascot');
  const status = queryParams?.get('status');
  const search = queryParams?.get('search')?.trim().toLowerCase();

  const normalizedCategory =
    category === 'ca-phe-phin-giay' || category === 'drip-bag' ? 'drip_bag' : category;
  const dripBagOrder: Record<string, number> = {
    'phin-giay-dam-vi': 1,
    'phin-giay-gu-viet': 2,
    'phin-giay-vi-thanh': 3,
  };

  return snap.tables.products
    .filter((p) => p.status !== 'draft')
    .filter((p) => {
      if (!normalizedCategory || normalizedCategory === 'all') return true;
      if (normalizedCategory === 'gift_voucher') {
        return p.sub_category === 'Gift Voucher' || String(p.slug || '').startsWith('gift-voucher-');
      }
      if (normalizedCategory === 'roasted') {
        return p.category === 'roasted' && p.sub_category !== 'Gift Voucher';
      }
      return p.category === normalizedCategory;
    })
    .filter((p) => (!screen || screen === 'all' ? true : p.screen_size === screen))
    .filter((p) => (!processing || processing === 'all' ? true : p.processing_method === processing))
    .filter((p) => (!coffeeType || coffeeType === 'all' ? true : String(p.coffee_type || '').toLowerCase().includes(coffeeType.toLowerCase())))
    .filter((p) => (!mascot ? true : p.mascot_slug === mascot))
    .filter((p) => (!status || status === 'all' ? true : p.status === status))
    .filter((p) => {
      if (!search) return true;
      return (
        String(p.name_vi || '').toLowerCase().includes(search) ||
        String(p.name_en || '').toLowerCase().includes(search) ||
        String(p.sku || '').toLowerCase().includes(search) ||
        String(p.variants_json || '').toLowerCase().includes(search) ||
        String(p.barcode || '').toLowerCase().includes(search) ||
        String(p.sub_category || '').toLowerCase().includes(search) ||
        String(p.grading_spec || '').toLowerCase().includes(search) ||
        String(p.coffee_type || '').toLowerCase().includes(search) ||
        String(p.origin_region || '').toLowerCase().includes(search)
      );
    })
    .sort((a, b) => {
      if (normalizedCategory === 'drip_bag' || (a.category === 'drip_bag' && b.category === 'drip_bag')) {
        const oa = dripBagOrder[String(a.slug)] ?? 99;
        const ob = dripBagOrder[String(b.slug)] ?? 99;
        if (oa !== ob) return oa - ob;
      }
      return (b.featured || 0) - (a.featured || 0) || (a.id || 0) - (b.id || 0);
    })
    .map(mapProductRow);
}

export async function fetchProductBySlugWithFallback(
  slug: string
): Promise<{ product: Product; reviews: any[]; related: Product[] } | null> {
  const live = await fetchJsonSafe(`/api/products/${encodeURIComponent(slug)}`);
  if (live?.product) {
    return live;
  }

  const snap = await loadStaticSnapshot();
  if (!snap?.tables?.products) return null;

  const found = snap.tables.products.find((p) => p.slug === slug && p.status !== 'draft');
  if (!found) return null;

  const related = snap.tables.products
    .filter((p) => p.category === found.category && p.id !== found.id && p.status !== 'draft')
    .slice(0, 4)
    .map(mapProductRow);

  return {
    product: mapProductRow(found),
    reviews: getStaticProductReviews(slug),
    related,
  };
}

let cachedBundledJournal: any[] | null = null;

async function loadBundledJournalArticles(): Promise<any[]> {
  if (cachedBundledJournal) return cachedBundledJournal;
  try {
    const mod = await import('../data/journalArticlesBundle.json');
    const arr = Array.isArray(mod.default) ? mod.default : [];
    cachedBundledJournal = arr;
    return arr;
  } catch {
    return [];
  }
}

function normalizeJournalArticle(a: any) {
  return {
    ...a,
    published: a.published === 0 || a.published === false ? 0 : 1,
    tags: Array.isArray(a.tags) ? a.tags : safeParseJson(a.tags_json, []),
    gallery: Array.isArray(a.gallery) ? a.gallery : safeParseJson(a.gallery_json, []),
    chart_type: String(a.chart_type || ''),
  };
}

function mergeJournalLists(bundled: any[], primary: any[]): any[] {
  const bySlug = new Map<string, any>();
  for (const a of bundled) {
    if (a?.slug) bySlug.set(String(a.slug), normalizeJournalArticle(a));
  }
  for (const a of primary) {
    if (a?.slug) bySlug.set(String(a.slug), normalizeJournalArticle(a));
  }
  return Array.from(bySlug.values()).filter((a) => a.published === 1 || a.published === true);
}

export async function fetchJournalWithFallback(queryParams?: URLSearchParams): Promise<any[]> {
  const qs = queryParams ? queryParams.toString() : '';
  const category = queryParams?.get('category');
  const search = queryParams?.get('search')?.trim().toLowerCase();

  const [live, snap, bundled] = await Promise.all([
    fetchJsonSafe(`/api/journal${qs ? `?${qs}` : ''}`),
    loadStaticSnapshot(),
    loadBundledJournalArticles(),
  ]);

  const primary =
    live && Array.isArray(live.articles) && live.articles.length > 0
      ? live.articles
      : snap?.tables?.journal_articles || [];

  // Always merge with the 50-article bundled curriculum unless filtered server-side
  const merged = qs && live && Array.isArray(live.articles) && live.articles.length >= 50
    ? live.articles.map(normalizeJournalArticle)
    : mergeJournalLists(bundled, primary);

  return merged
    .filter((a: any) => (!category || category === 'all' ? true : a.category === category))
    .filter((a: any) => {
      if (!search) return true;
      return (
        String(a.title_vi || '').toLowerCase().includes(search) ||
        String(a.title_en || '').toLowerCase().includes(search) ||
        String(a.excerpt_vi || '').toLowerCase().includes(search) ||
        String(a.excerpt_en || '').toLowerCase().includes(search) ||
        String(a.slug || '').toLowerCase().includes(search)
      );
    });
}

export async function fetchArticleBySlugWithFallback(
  slug: string
): Promise<{ article: any; related: any[] } | null> {
  const live = await fetchJsonSafe(`/api/journal/${encodeURIComponent(slug)}`);
  if (live?.article) {
    return live;
  }

  const [snap, bundled] = await Promise.all([
    loadStaticSnapshot(),
    loadBundledJournalArticles(),
  ]);
  const all = mergeJournalLists(bundled, snap?.tables?.journal_articles || []);
  const found = all.find((a) => a.slug === slug);
  if (!found) return null;

  const related = all
    .filter((a) => a.slug !== found.slug)
    .sort((a, b) => (a.category === found.category ? 0 : 1) - (b.category === found.category ? 0 : 1))
    .slice(0, 3);

  return {
    article: found,
    related,
  };
}

export async function fetchPromotionsWithFallback(): Promise<any[]> {
  const live = await fetchJsonSafe('/api/promotions');
  if (live && Array.isArray(live.promotions)) {
    return live.promotions;
  }

  const snap = await loadStaticSnapshot();
  if (!snap?.tables?.promotions) return [];

  const today = new Date().toISOString().slice(0, 10);
  return snap.tables.promotions.filter(
    (p) => (p.active === 1 || p.active === true) && p.start_date <= today && p.end_date >= today
  );
}

export async function fetchBrewingHandbookWithFallback(): Promise<BrewingHandbookArticle[]> {
  const live = await fetchJsonSafe('/api/brewing-handbook');
  if (live && Array.isArray(live.articles) && live.articles.length > 0) {
    return live.articles as BrewingHandbookArticle[];
  }
  const snap = await loadStaticSnapshot();
  if (snap?.tables?.brewing_handbook_articles?.length) {
    return snap.tables.brewing_handbook_articles
      .filter((r) => r.published === 1 || r.published === true)
      .map((r) => ({
        id: Number(r.id),
        slug: String(r.slug),
        topic: (r.topic || 'phin') as BrewingHandbookArticle['topic'],
        topicVi: String(r.topic_vi || ''),
        topicEn: String(r.topic_en || ''),
        titleVi: String(r.title_vi || ''),
        titleEn: String(r.title_en || r.title_vi || ''),
        excerptVi: String(r.excerpt_vi || ''),
        excerptEn: String(r.excerpt_en || r.excerpt_vi || ''),
        readMinutes: Number(r.read_minutes || 4),
        coverImageKey: String(r.cover_image_key || 'journal_phin_ritual'),
        spec: safeParseJson(r.spec_json, { dose: '', water: '', temp: '', time: '', grindVi: '', grindEn: '' }),
        introVi: safeParseJson(r.intro_vi_json, []),
        introEn: safeParseJson(r.intro_en_json, []),
        stepsVi: safeParseJson(r.steps_vi_json, []),
        stepsEn: safeParseJson(r.steps_en_json, []),
        baristaTipVi: String(r.barista_tip_vi || ''),
        baristaTipEn: String(r.barista_tip_en || ''),
        primaryProductSlug: String(r.primary_product_slug || 'roar-phin-heritage'),
        secondaryProductSlug: String(r.secondary_product_slug || 'roar-dam-bold'),
        upsellHeadlineVi: String(r.upsell_headline_vi || ''),
        upsellHeadlineEn: String(r.upsell_headline_en || ''),
        upsellReasonVi: String(r.upsell_reason_vi || ''),
        upsellReasonEn: String(r.upsell_reason_en || ''),
      }));
  }
  return BREWING_HANDBOOK_ARTICLES;
}
