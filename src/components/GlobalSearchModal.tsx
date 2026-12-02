import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Coffee,
  Compass,
  FileText,
  Gamepad2,
  PackageSearch,
  Plus,
  Search,
  Sparkles,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { MediaImage } from './MediaImage';
import { fetchJournalWithFallback, fetchProductsWithFallback } from '../lib/staticFallback';
import { DEFAULT_GAME_CONFIGS, GAME_URL_SLUGS } from '../lib/gamesCatalog';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchShortcut {
  id: string;
  group: 'guide' | 'feature';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  path: string;
  keywords: string;
}

const BREW_AND_FEATURE_SHORTCUTS: SearchShortcut[] = [
  {
    id: 'track-order',
    group: 'feature',
    titleVi: 'Tra cứu đơn hàng & Mua lại 1 chạm',
    titleEn: 'Track Order & 1-Tap Reorder',
    subtitleVi: 'Xem 5 bước rang → đóng gói → giao hàng bằng Mã đơn hoặc SĐT',
    subtitleEn: '5-step roast-to-door progress via Order ID or phone',
    path: '/tra-cuu-don-hang',
    keywords: 'tra cuu don hang van don shipping track reorder mua lai',
  },
  {
    id: 'affiliate-shop',
    group: 'feature',
    titleVi: 'Gian hàng Đại Sứ ROAR (CTV Hoa hồng 8%)',
    titleEn: 'ROAR Ambassador Mini-Shop (8% Commission)',
    subtitleVi: 'Tạo trang Top 3 gu tủ cá nhân, chia sẻ nhận hoa hồng về Ví ROAR',
    subtitleEn: 'Curate your Top 3 coffees and earn 8% wallet commission',
    path: '/dai-su',
    keywords: 'dai su ctv affiliate hoa hong gian hang chia se link kiem tien',
  },
  {
    id: 'market-prices',
    group: 'feature',
    titleVi: 'Giá Cà Phê Hôm Nay (Nội địa & London/NY)',
    titleEn: 'Live Coffee Market Prices (VN & ICE)',
    subtitleVi: 'Biểu đồ diễn biến Đắk Lắk, Lâm Đồng, Gia Lai, Robusta & Arabica',
    subtitleEn: 'Vietnam domestic & ICE futures real-time coffee charts',
    path: '/gia-thi-truong',
    keywords: 'gia ca phe hom nay thi truong dak lak lam dong robusta arabica london',
  },
  {
    id: 'b2b-horeca',
    group: 'feature',
    titleVi: 'Báo giá Sỉ Quán & HORECA / Nhân xanh 27 SKU',
    titleEn: 'B2B Wholesale HORECA & 27-SKU Green Beans',
    subtitleVi: 'Ước tính Cost ly, chiết khấu 5 bậc kg & đăng ký mẫu thử miễn phí',
    subtitleEn: 'Cup cost calculator, 5-tier kg pricing & free B2B samples',
    path: '/partners',
    keywords: 'gia si horeca mo quan b2b nhan xanh xuong rang oem xuat khau',
  },
  {
    id: 'voice-reminders',
    group: 'feature',
    titleVi: 'Lịch Nhắc Thông Minh & Nhắc Bằng Giọng Nói ROAR',
    titleEn: 'Smart Schedule & Spoken Voice Reminders',
    subtitleVi: 'Tự đọc giọng tiếng Việt nhắc pha cà phê, uống nước, cắt caffeine & xuất lịch .ICS',
    subtitleEn: 'Automated voice reminders for brewing, hydration, caffeine curfew & .ICS export',
    path: '/lich-nhac-giong-noi',
    keywords: 'lich nhac thong minh giong noi voice reminder bao thuc doc tieng viet uong nuoc cat caffeine',
  },
  {
    id: 'roast-lab',
    group: 'feature',
    titleVi: 'Phòng Rang Ảo Trực Tiếp (Roast Curve Lab)',
    titleEn: 'Interactive Roast Curve & Bean Lab',
    subtitleVi: 'Kéo thanh nhiệt 145°C–234°C xem hạt biến màu, 1st/2nd Crack & biểu đồ hương vị',
    subtitleEn: 'Scrub 145°C–234°C roast timeline with live bean color & flavor shift',
    path: '/phong-rang-ao',
    keywords: 'phong rang ao roast curve lab rang nhat rang vua rang dam agtron 1st crack',
  },
  {
    id: 'mood-pairing',
    group: 'feature',
    titleVi: 'Hôm Nay Uống Gì? (Gợi Ý Theo Tâm Trạng & Đồ Ăn)',
    titleEn: 'Mood & Food Pairing Coffee Picker',
    subtitleVi: 'Chọn tâm trạng + đồ ăn kèm → ra ngay công thức pha, hạt ROAR & nhạc quán',
    subtitleEn: 'Pick your mood + snack pairing for tailored recipe, beans & soundtrack',
    path: '/hom-nay-uong-gi',
    keywords: 'hom nay uong gi mood pairing tam trang banh mi croissant keo ngot goi y',
  },
  {
    id: 'extraction-compass',
    group: 'feature',
    titleVi: 'La Bàn Chiết Xuất 2D & Bác Sĩ Pha Chế',
    titleEn: '2D Coffee Extraction Compass & Troubleshooter',
    subtitleVi: 'Chạm tọa độ Chua/Đắng × Nhạt/Đậm để vẽ mũi tên cân chỉnh về Sweet Spot',
    subtitleEn: 'Tap Sour/Bitter × Weak/Strong grid for instant dial-in correction vector',
    path: '/bac-si-pha-che',
    keywords: 'la ban chiet xuat bac si pha che chua dang nhat dam sweet spot dial in',
  },
  {
    id: 'gift-scratch-card',
    group: 'feature',
    titleVi: 'Thiệp Quà Tặng Sáp Vàng & Cào Voucher Ẩn',
    titleEn: 'Wax Seal Gift Unboxing & Gold Foil Scratch Card',
    subtitleVi: 'Trải nghiệm mở thiệp sáp ROAR & cào lớp nhũ vàng mở mã ưu đãi bí mật',
    subtitleEn: 'Break the wax seal and scratch gold foil to reveal a secret voucher',
    path: '/gift/roar-reserve-gift-demo',
    keywords: 'thiep qua tang cao voucher sap vang gift unboxing scratch card qua tang',
  },
  {
    id: 'taste-quiz',
    group: 'feature',
    titleVi: 'Trắc nghiệm Tìm Gu Cà Phê 30 giây & Tự Phối Trộn 3D',
    titleEn: '30s Coffee Taste Quiz & 3D Custom Blend Studio',
    subtitleVi: 'Gợi ý chuẩn tỷ lệ Robusta/Arabica, xoay túi 3D, chọn huy hiệu & tải ảnh PNG',
    subtitleEn: 'Find your roast profile, tilt 3D pouch with crests & export PNG mockup',
    path: '/tim-gu-ca-phe',
    keywords: 'tim gu quiz coffee lab phoi tron nhan rieng custom blend 3d png',
  },
  {
    id: 'subscription',
    group: 'feature',
    titleVi: 'Giao Cà Phê Định Kỳ (Tiết kiệm đến 15% + Freeship)',
    titleEn: 'Coffee Subscription (Save up to 15% + Freeship)',
    subtitleVi: 'Tự động rang mới và giao định kỳ 14–45 ngày không lo hết hạt',
    subtitleEn: 'Freshly roasted recurring delivery every 14–45 days',
    path: '/giao-dinh-ky',
    keywords: 'giao dinh ky subscription dat dinh ky freeship tiet kiem',
  },
  {
    id: 'community-viral',
    group: 'feature',
    titleVi: 'Cộng đồng ROAR · Giải Đấu Tuần · Blind-Box · Chém Giá',
    titleEn: 'ROAR Community · Weekly Tournament · Blind-Box · Slash',
    subtitleVi: 'Đập hộp 8 linh vật, tổ đội điểm danh 7 ngày & chém giá tập thể',
    subtitleEn: 'Collect 8 mascots, 7-day squad chest & group slash deals',
    path: '/community',
    keywords: 'cong dong blind box linh vat giai dau tuan chem gia to doi diem danh',
  },
  {
    id: 'roast-trace',
    group: 'feature',
    titleVi: 'Truy xuất Mẻ Rang & Nhật ký Cao Nguyên',
    titleEn: 'Roast Batch Traceability',
    subtitleVi: 'Kiểm tra ngày rang, nông hộ, độ cao và đường cong rang mẻ hạt',
    subtitleEn: 'Verify roast date, farm lot, altitude & roast curve',
    path: '/truy-xuat-me-rang',
    keywords: 'truy xuat me rang trace batch ngay rang cau dat dak lak',
  },
  {
    id: 'guide-phin',
    group: 'guide',
    titleVi: 'Cẩm nang pha Phin Truyền Thống chuẩn đậm vị',
    titleEn: 'Vietnamese Phin Brewing Master Guide',
    subtitleVi: 'Tỷ lệ 25g cà phê · 92°C · Ủ 30 giây cho giọt đậm sánh mịn',
    subtitleEn: '25g dose · 92°C · 30s bloom for syrupy rich Phin extraction',
    path: '/brewing-handbook',
    keywords: 'pha phin cam nang pha che ty le nuoc nhiet do u ca phe',
  },
  {
    id: 'guide-espresso',
    group: 'guide',
    titleVi: 'Công thức pha Espresso & Latte Art tại nhà',
    titleEn: 'Espresso & Latte Art Home Guide',
    subtitleVi: '18g in → 36g out trong 27 giây · Crema dày màu hạt dẻ',
    subtitleEn: '18g in → 36g out in 27s · Rich hazelnut crema',
    path: '/brewing-handbook',
    keywords: 'espresso may pha latte cappuccino crema chiet xuat barista',
  },
  {
    id: 'guide-pourover',
    group: 'guide',
    titleVi: 'Pour-Over V60 & Cold Brew ủ lạnh 14 giờ',
    titleEn: 'V60 Pour-Over & 14h Cold Brew Guide',
    subtitleVi: 'Khai mở hương hoa quả thanh tao của Arabica Cầu Đất 1.500m',
    subtitleEn: 'Unlock floral & fruity notes of 1,500m Cau Dat Arabica',
    path: '/brewing-handbook',
    keywords: 'v60 pour over cold brew u lanh arabica chua thanh',
  },
];

const TRENDING_TERMS_VI = [
  'Đậm vị ít chua',
  'Quà tặng 300k',
  'Pha máy Espresso',
  'Phin giấy',
  'Thơm thanh Arabica',
  'Bida',
  'Tra cứu đơn',
];
const TRENDING_TERMS_EN = [
  'Bold low acid',
  'Gift under 300k',
  'Espresso machine',
  'Drip Bag',
  'Floral Arabica',
  'Billiards',
  'Track Order',
];

function foldText(str: string): string {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

interface ParsedSearchIntent {
  hasIntent: boolean;
  maxVnd: number | null;
  lowAcidity: boolean;
  bold: boolean;
  floral: boolean;
  sweet: boolean;
  espresso: boolean;
  phin: boolean;
  drip: boolean;
  coldbrew: boolean;
  gift: boolean;
  summaryVi: string;
  summaryEn: string;
}

function parseSearchIntent(q: string): ParsedSearchIntent {
  const empty: ParsedSearchIntent = {
    hasIntent: false,
    maxVnd: null,
    lowAcidity: false,
    bold: false,
    floral: false,
    sweet: false,
    espresso: false,
    phin: false,
    drip: false,
    coldbrew: false,
    gift: false,
    summaryVi: '',
    summaryEn: '',
  };
  if (!q) return empty;

  let maxVnd: number | null = null;
  const kMatch = q.match(/(?:duoi|under|<=|tam|khoang|\s|^)(\d{2,4})\s*k\b/);
  if (kMatch) {
    const val = Number(kMatch[1]);
    if (val >= 30 && val <= 5000) maxVnd = val * 1000;
  } else {
    const vndMatch = q.match(/(?:duoi|under|<=)\s*(\d{5,7})\b/);
    if (vndMatch) {
      const val = Number(vndMatch[1]);
      if (val >= 30000 && val <= 5000000) maxVnd = val;
    }
  }

  const lowAcidity = /(it chua|khong chua|ko chua|bot chua|low acid)/.test(q);
  const bold = /(dam|dang|manh|bold|tinh tao|robusta|culi)/.test(q);
  const floral = /(thom|chua thanh|hoa qua|floral|fruity|arabica|cau dat|nhe nhang)/.test(q);
  const sweet = /(ngot|sua|caramel|honey|mat ong|hoa tan|instant)/.test(q);
  const espresso = /(pha may|espresso|latte|cappuccino|crema)/.test(q);
  const phin = /(pha phin|\bphin\b)/.test(q) && !/(phin giay)/.test(q);
  const drip = /(phin giay|drip|tui loc)/.test(q);
  const coldbrew = /(cold brew|coldbrew|u lanh|pour over|v60)/.test(q);
  const gift = /(qua tang|voucher|gift|tang qua|ly su|binh giu nhiet|non|du |tote|merch)/.test(q);

  const labelsVi: string[] = [];
  const labelsEn: string[] = [];
  if (gift) {
    labelsVi.push('Quà tặng & Voucher');
    labelsEn.push('Gifts & Vouchers');
  }
  if (bold) {
    labelsVi.push('Gu đậm đà');
    labelsEn.push('Bold body');
  }
  if (lowAcidity) {
    labelsVi.push('Ít chua');
    labelsEn.push('Low acidity');
  }
  if (floral) {
    labelsVi.push('Thơm thanh hoa quả');
    labelsEn.push('Floral & bright');
  }
  if (sweet) {
    labelsVi.push('Hậu ngọt dịu');
    labelsEn.push('Sweet finish');
  }
  if (espresso) {
    labelsVi.push('Pha máy Espresso');
    labelsEn.push('Espresso');
  }
  if (phin) {
    labelsVi.push('Pha Phin');
    labelsEn.push('Phin brew');
  }
  if (drip) {
    labelsVi.push('Phin giấy tiện lợi');
    labelsEn.push('Drip bag');
  }
  if (coldbrew) {
    labelsVi.push('Pour-Over / Cold Brew');
    labelsEn.push('Pour-Over / Cold Brew');
  }
  if (maxVnd !== null) {
    labelsVi.push(`Ngân sách ≤ ${maxVnd.toLocaleString('vi-VN')}₫`);
    labelsEn.push(`Budget ≤ ${maxVnd.toLocaleString('en-US')}₫`);
  }

  const hasIntent = labelsVi.length > 0;
  return {
    hasIntent,
    maxVnd,
    lowAcidity,
    bold,
    floral,
    sweet,
    espresso,
    phin,
    drip,
    coldbrew,
    gift,
    summaryVi: labelsVi.join(' · '),
    summaryEn: labelsEn.join(' · '),
  };
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const { lang, t, localePath } = useI18n();
  const { formatPrice, addToCart, showToast } = useStore();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 40);
    if (products.length === 0) {
      fetchProductsWithFallback(new URLSearchParams())
        .then((list) => setProducts((list || []).filter((p) => p.status === 'active')))
        .catch(() => {});
    }
    if (articles.length === 0) {
      fetchJournalWithFallback()
        .then((list) => setArticles(Array.isArray(list) ? list : []))
        .catch(() => {});
    }
  }, [open, products.length, articles.length]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  const normalizedQ = foldText(query);
  const searchIntent = useMemo(() => parseSearchIntent(normalizedQ), [normalizedQ]);
  const totalGamesCount = DEFAULT_GAME_CONFIGS.length;

  const matchedProducts = useMemo(() => {
    if (!normalizedQ) return products.filter((p) => p.category !== 'green_bean').slice(0, 4);

    const scored = products
      .map((p) => {
        const hay = foldText(
          `${p.name_vi} ${p.name_en} ${p.sku} ${p.category} ${p.sub_category || ''} ${p.coffee_type || ''} ${p.roast_profile_vi || ''} ${p.tasting_notes_vi || ''} ${p.subtitle_vi || ''} ${(p.brewing_methods || []).join(' ')}`
        );
        const effPrice = p.variants?.[0]?.priceVnd || p.price_vnd;
        let score = 0;

        if (hay.includes(normalizedQ)) score += 100;
        const tokens = normalizedQ.split(/\s+/).filter((tok) => tok.length >= 2);
        let tokenHits = 0;
        for (const tok of tokens) {
          if (hay.includes(tok)) tokenHits += 1;
        }
        if (tokenHits > 0) score += tokenHits * 14;

        if (searchIntent.hasIntent) {
          const isGiftItem =
            p.category === 'gift_voucher' ||
            /(voucher|qua tang|gift|ly su|binh|phin nhom|non|tote|du )/.test(hay);
          const isRobustaLike = /(robusta|culi|bold|dam|phin)/.test(hay);
          const isArabicaLike = /(arabica|cau dat|hoa qua|floral|signature|reserve|chua thanh)/.test(hay);

          if (searchIntent.gift) {
            if (isGiftItem) score += 55;
            else score -= 12;
          }
          if (searchIntent.lowAcidity) {
            if (isRobustaLike && !isGiftItem && p.category !== 'pepper' && p.category !== 'green_bean') score += 45;
            if (isArabicaLike && !isRobustaLike) score -= 25;
          }
          if (searchIntent.bold) {
            if (isRobustaLike && p.category !== 'green_bean') score += 40;
          }
          if (searchIntent.floral) {
            if (isArabicaLike && p.category !== 'green_bean') score += 45;
          }
          if (searchIntent.sweet) {
            if (/(honey|mat ong|caramel|sua|instant|hoa tan|milk)/.test(hay)) score += 42;
          }
          if (searchIntent.espresso) {
            if (/(espresso|pha may|crema|latte)/.test(hay)) score += 45;
          }
          if (searchIntent.phin) {
            if (/(phin|robusta|bold|heritage)/.test(hay) && p.category !== 'drip_bag') score += 40;
          }
          if (searchIntent.drip) {
            if (p.category === 'drip_bag' || /(phin giay|drip)/.test(hay)) score += 55;
          }
          if (searchIntent.coldbrew) {
            if (/(cold brew|pour over|v60|arabica|cau dat)/.test(hay)) score += 45;
          }
          if (searchIntent.maxVnd !== null) {
            if (effPrice > 0 && effPrice <= searchIntent.maxVnd && p.category !== 'green_bean') {
              score += 36;
            } else {
              score -= 60;
            }
          }
        }

        return { p, score };
      })
      .filter((x) => x.score > 18)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 6).map((x) => x.p);
  }, [products, normalizedQ, searchIntent]);

  const matchedArticles = useMemo(() => {
    if (articles.length === 0) return [];
    if (!normalizedQ) return articles.slice(0, 3);
    return articles
      .filter((a) => {
        const hay = foldText(
          `${a.title_vi || ''} ${a.title_en || ''} ${a.excerpt_vi || ''} ${a.excerpt_en || ''} ${a.category || ''} ${a.slug || ''} ${String(a.content_vi || '').slice(0, 400)}`
        );
        return hay.includes(normalizedQ);
      })
      .slice(0, 5);
  }, [articles, normalizedQ]);

  const matchedGames = useMemo(() => {
    if (!normalizedQ) return DEFAULT_GAME_CONFIGS.slice(0, 4);
    return DEFAULT_GAME_CONFIGS.filter((g) => {
      const slug = GAME_URL_SLUGS[g.game_key] || g.game_key;
      const hay = foldText(
        `${g.title_vi} ${g.title_en} ${slug} ${g.game_key} ${g.subtitle_vi} ${g.subtitle_en}`
      );
      return hay.includes(normalizedQ);
    }).slice(0, 5);
  }, [normalizedQ]);

  const matchedShortcuts = useMemo(() => {
    if (!normalizedQ) return BREW_AND_FEATURE_SHORTCUTS.slice(0, 5);
    return BREW_AND_FEATURE_SHORTCUTS.filter((s) => {
      const hay = foldText(`${s.titleVi} ${s.titleEn} ${s.subtitleVi} ${s.subtitleEn} ${s.keywords}`);
      return hay.includes(normalizedQ);
    }).slice(0, 5);
  }, [normalizedQ]);

  const flatDestinations = useMemo(() => {
    const list: Array<{ key: string; path: string }> = [];
    matchedProducts.forEach((p) => list.push({ key: `p-${p.id}`, path: `/product/${p.slug}` }));
    matchedArticles.forEach((a) => list.push({ key: `a-${a.slug || a.id}`, path: `/journal/${a.slug}` }));
    matchedGames.forEach((g) => {
      const slug = GAME_URL_SLUGS[g.game_key] || g.game_key;
      list.push({ key: `g-${g.game_key}`, path: `/play/${slug}` });
    });
    matchedShortcuts.forEach((s) => list.push({ key: `s-${s.id}`, path: s.path }));
    return list;
  }, [matchedProducts, matchedArticles, matchedGames, matchedShortcuts]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (flatDestinations.length ? (prev + 1) % flatDestinations.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatDestinations.length ? (prev - 1 + flatDestinations.length) % flatDestinations.length : 0
        );
      } else if (e.key === 'Enter' && flatDestinations[activeIndex]) {
        e.preventDefault();
        const target = flatDestinations[activeIndex];
        onClose();
        navigate(localePath(target.path));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, flatDestinations, activeIndex, navigate, localePath]);

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    navigate(localePath(path));
  };

  const hasAny =
    matchedProducts.length > 0 ||
    matchedArticles.length > 0 ||
    matchedGames.length > 0 ||
    matchedShortcuts.length > 0;
  let runningIdx = -1;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Tìm kiếm toàn trang ROAR COFFEE', 'Global ROAR COFFEE Search')}
      className="fixed inset-0 z-[105] flex items-start justify-center p-3 sm:p-6 pt-[7vh] sm:pt-[10vh]"
    >
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#131F19] border border-[#202020]/15 dark:border-[#C6A667]/30 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
        {/* Search Input Header */}
        <div className="px-4 py-3.5 border-b border-[#202020]/10 dark:border-white/10 flex items-center gap-3 bg-[#F8F5EF]/70 dark:bg-[#0E1512]">
          <Search className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(
              `Thử gõ "đậm vị ít chua", "quà tặng 300k", bài viết, ${totalGamesCount} game...`,
              `Try "bold low acid", "gift under 300k", guides, ${totalGamesCount} games...`
            )}
            className="flex-1 bg-transparent text-sm text-[#202020] dark:text-[#F1EFEA] placeholder:text-[#202020]/45 dark:placeholder:text-white/40 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('Xóa từ khóa', 'Clear query')}
              className="p-1 text-[#202020]/50 dark:text-white/50 hover:text-[#202020] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[#202020]/55 dark:text-white/55 border border-[#202020]/15 dark:border-white/15 rounded">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng tìm kiếm', 'Close search')}
            className="sm:hidden p-1 text-[#202020]/60 dark:text-white/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trending & Smart Intent Chips (Wrapped, Never Clipped) */}
        <div className="px-4 py-2 border-b border-[#202020]/8 dark:border-white/10 flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#131F19]">
          <TrendingUp className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
          {(lang === 'vi' ? TRENDING_TERMS_VI : TRENDING_TERMS_EN).map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:bg-[#00552B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {searchIntent.hasIntent && (
          <div className="px-4 py-2 bg-[#00552B]/8 dark:bg-[#C6A667]/12 border-b border-[#00552B]/15 dark:border-[#C6A667]/25 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#003D25] dark:text-[#F3D79B] min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
              <span className="truncate">
                {t('Bộ lọc thông minh:', 'Smart intent:')}{' '}
                <span className="font-bold">{lang === 'vi' ? searchIntent.summaryVi : searchIntent.summaryEn}</span>
              </span>
            </span>
            <span className="font-mono text-[10px] text-[#00552B] dark:text-[#C6A667] shrink-0">
              {matchedProducts.length} {t('gợi ý', 'matches')}
            </span>
          </div>
        )}

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {!hasAny ? (
            <div className="py-10 text-center space-y-2">
              <Coffee className="w-8 h-8 mx-auto text-[#202020]/25 dark:text-white/25" />
              <p className="text-sm font-medium text-[#202020]/75 dark:text-[#F1EFEA]/75">
                {t(`Không tìm thấy kết quả khớp với "${query}"`, `No results matched "${query}"`)}
              </p>
              <button
                type="button"
                onClick={() => go(`/shop?q=${encodeURIComponent(query.trim())}`)}
                className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline cursor-pointer"
              >
                {t('Mở trang Cửa hàng để tìm nâng cao →', 'Search full catalog in Shop →')}
              </button>
            </div>
          ) : (
            <>
              {/* 1. Products */}
              {matchedProducts.length > 0 && (
                <section className="space-y-1.5">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <Coffee className="w-3.5 h-3.5" />
                      <span>{t('Sản phẩm Cà phê ROAR', 'ROAR Coffee Products')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => go(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : '/shop')}
                      className="text-[11px] text-[#202020]/60 dark:text-white/60 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      {t('Xem tất cả →', 'All products →')}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {matchedProducts.map((p) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const firstVar = p.variants?.[0];
                      const priceVnd = firstVar?.priceVnd || p.price_vnd;
                      const priceUsd = firstVar?.priceUsd || p.price_usd;
                      return (
                        <div
                          key={p.id}
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => go(`/product/${p.slug}`)}
                            className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10">
                              <MediaImage
                                imageKey={p.image_key}
                                alt={lang === 'vi' ? p.name_vi : p.name_en}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs sm:text-sm font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                                {lang === 'vi' ? p.name_vi : p.name_en}
                              </p>
                              <p className="text-[11px] text-[#202020]/60 dark:text-white/60 truncate">
                                {p.sku} · {formatPrice(priceVnd, priceUsd)}
                              </p>
                            </div>
                          </button>
                          {p.category !== 'green_bean' && (
                            <button
                              type="button"
                              onClick={() => {
                                addToCart({
                                  productId: p.id,
                                  slug: p.slug,
                                  sku: firstVar?.sku || p.sku,
                                  nameVi: p.name_vi,
                                  nameEn: p.name_en,
                                  variantLabel: firstVar?.label || 'Standard',
                                  unitPriceVnd: priceVnd,
                                  unitPriceUsd: priceUsd,
                                  quantity: 1,
                                  imageKey: firstVar?.imageKey || p.image_key,
                                });
                                showToast(t(`Đã thêm ${p.name_vi} vào giỏ`, `Added ${p.name_en} to cart`));
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              <Plus className="w-3 h-3" />
                              <span>{t('Thêm', 'Add')}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 2. Journal Articles */}
              {matchedArticles.length > 0 && (
                <section className="space-y-1.5">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t('Bài viết & Tạp chí Cà phê', 'Journal Articles & Guides')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => go('/journal')}
                      className="text-[11px] text-[#202020]/60 dark:text-white/60 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      {t('Tất cả bài viết →', 'All articles →')}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {matchedArticles.map((art) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const artTitle = lang === 'en' ? art.title_en || art.title_vi : art.title_vi || art.title_en;
                      const artExcerpt = lang === 'en' ? art.excerpt_en || art.excerpt_vi : art.excerpt_vi || art.excerpt_en;
                      return (
                        <button
                          key={art.slug || art.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          onClick={() => go(`/journal/${art.slug}`)}
                          className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10">
                            {art.cover_image_key ? (
                              <MediaImage imageKey={art.cover_image_key} alt={artTitle} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#00552B] dark:text-[#C6A667]">
                                <BookOpen className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                              {artTitle}
                            </p>
                            <p className="text-[11px] text-[#202020]/60 dark:text-white/60 truncate">
                              {art.category ? `${art.category} · ` : ''}
                              {artExcerpt || t('Đọc chi tiết trên Tạp chí ROAR', 'Read on ROAR Journal')}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 3. Games */}
              {matchedGames.length > 0 && (
                <section className="space-y-1.5">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>{t(`${totalGamesCount} Trò chơi Săn Voucher ROAR Play`, `${totalGamesCount} ROAR Play Games`)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => go('/play')}
                      className="text-[11px] text-[#202020]/60 dark:text-white/60 hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer"
                    >
                      {t(`Sảnh ${totalGamesCount} game →`, `All ${totalGamesCount} games →`)}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {matchedGames.map((g) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const gameSlug = GAME_URL_SLUGS[g.game_key] || g.game_key;
                      return (
                        <button
                          key={g.game_key}
                          type="button"
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          onClick={() => go(`/play/${gameSlug}`)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                              {lang === 'vi' ? g.title_vi : g.title_en}
                            </p>
                            <p className="text-[11px] text-[#202020]/55 dark:text-white/55 truncate">
                              {lang === 'vi' ? g.subtitle_vi : g.subtitle_en}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 3. Guides & Features */}
              {matchedShortcuts.length > 0 && (
                <section className="space-y-1.5">
                  <div className="px-2">
                    <span className="text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5" />
                      <span>{t('Tiện ích, Cẩm nang & Cộng đồng', 'Tools, Guides & Community')}</span>
                    </span>
                  </div>
                  <div className="space-y-1">
                    {matchedShortcuts.map((s) => {
                      runningIdx += 1;
                      const isActive = runningIdx === activeIndex;
                      const Icon =
                        s.id === 'track-order'
                          ? PackageSearch
                          : s.id === 'affiliate-shop'
                            ? Store
                            : s.group === 'guide'
                              ? BookOpen
                              : Sparkles;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(runningIdx)}
                          onClick={() => go(s.path)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00552B]/10 dark:bg-[#C6A667]/15'
                              : 'hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-[#00552B]/10 dark:bg-[#C6A667]/15 text-[#00552B] dark:text-[#C6A667] flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] truncate">
                                {lang === 'vi' ? s.titleVi : s.titleEn}
                              </p>
                              <p className="text-[11px] text-[#202020]/55 dark:text-white/55 truncate">
                                {lang === 'vi' ? s.subtitleVi : s.subtitleEn}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#202020]/40 dark:text-white/40 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Clean Footer Hints */}
        <div className="px-4 py-2.5 border-t border-[#202020]/10 dark:border-white/10 bg-[#F8F5EF]/60 dark:bg-[#0E1512] flex items-center justify-between text-[11px] text-[#202020]/55 dark:text-white/55">
          <span>
            {t('Tìm nhanh sản phẩm, bài viết & toàn bộ hệ sinh thái ROAR COFFEE', 'Instant search across products, journal articles & ROAR ecosystem')}
          </span>
          <span className="hidden sm:inline font-mono">↑↓ · Enter · Ctrl+K</span>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
};
