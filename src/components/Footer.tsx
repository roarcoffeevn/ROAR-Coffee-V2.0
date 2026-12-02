import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, BarChart3, CalendarDays, Users } from 'lucide-react';
import { AdaptiveLogo } from './AdaptiveLogo';
import { PWAInstallButton } from './PWAInstallPrompt';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { recordAndFetchSiteTraffic } from '../lib/productionTrafficAnalytics';

interface VisitStatsState {
  onlineNow: number;
  todayVisits: number;
  totalVisits: number;
}

const VISITOR_SESSION_STORAGE_KEY = 'roar_visitor_session_id';

function getOrCreateVisitorSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(VISITOR_SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    window.sessionStorage.setItem(VISITOR_SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export const Footer: React.FC = () => {
  const { lang, setLang, t, localePath } = useI18n();
  const { pathname } = useLocation();
  const { settings, showToast, apiFetch } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [visitStats, setVisitStats] = useState<VisitStatsState | null>(null);

  useEffect(() => {
    let active = true;
    const sessionId = getOrCreateVisitorSessionId();

    const sendHeartbeat = async () => {
      try {
        const stats = await recordAndFetchSiteTraffic(apiFetch, sessionId, pathname || '/');
        if (active && typeof stats?.totalVisits === 'number') {
          setVisitStats({
            onlineNow: Math.max(1, stats.onlineNow),
            todayVisits: Math.max(1, stats.todayVisits),
            totalVisits: Math.max(1, stats.totalVisits),
          });
        }
      } catch {
        // Keep last known stats
      }
    };

    void sendHeartbeat();
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void sendHeartbeat();
    }, 35_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [apiFetch, pathname]);

  const formatVisitCount = (val: number) =>
    new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US').format(val);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), lang }),
      });
      if (res.ok) {
        setEmail('');
        showToast(t('Đã đăng ký nhận bản tin ROAR COFFEE.', 'Subscribed to ROAR COFFEE updates.'));
      } else {
        showToast(t('Vui lòng nhập địa chỉ email hợp lệ.', 'Please enter a valid email address.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#003D25] text-[#F8F5EF] pb-16 lg:pb-0">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 sm:py-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-12 gap-x-5 gap-y-6 border-b border-white/10">
        {/* Brand Column with Adaptive Logo (vertical on desktop, horizontal on mobile) */}
        <div className="col-span-2 sm:col-span-3 lg:col-span-4 space-y-2.5">
          <AdaptiveLogo variant="auto" surface="dark" size="sm" />
          <p className="text-[11px] tracking-[0.14em] uppercase text-[#C6A667] font-medium">
            {lang === 'vi'
              ? settings.tagline_vi || 'KHƠI BẢN LĨNH. ĐẬM CHẤT RIÊNG.'
              : settings.tagline_en || 'IGNITING COURAGE. DEFINING CHARACTER.'}
          </p>
          <p className="text-xs text-[#F8F5EF]/75 leading-relaxed max-w-sm">
            {t(
              'Thương hiệu cà phê Việt Nam kết nối bản sắc vùng nguyên liệu Tây Nguyên và quy chuẩn rang xay chuyên nghiệp.',
              'Vietnamese coffee brand uniting authentic highland origins and disciplined craft roasting.'
            )}
          </p>

          <form onSubmit={handleSubscribe} className="pt-1 space-y-1.5 max-w-sm">
            <label htmlFor="footer-newsletter" className="block text-[11px] font-medium text-[#F8F5EF]/85">
              {t('Đăng ký nhận bản tin & lô thu hoạch mới', 'Subscribe for Roast Releases & Harvest Notes')}
            </label>
            <div className="flex gap-1.5">
              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@domain.com"
                className="flex-1 bg-white/10 border border-white/20 rounded px-2.5 py-1.5 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#C6A667]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-3.5 py-1.5 bg-[#C6A667] text-[#111111] text-xs font-semibold rounded hover:bg-[#d4b67a] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {t('Đăng ký', 'Join')}
              </button>
            </div>
          </form>
        </div>

        {/* Products */}
        <div className="col-span-1 lg:col-span-2 space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A667]">
            {t('Sản phẩm', 'Products')}
          </h3>
          <ul className="space-y-1 text-xs text-[#F8F5EF]/80 leading-snug">
            <li>
              <Link to={localePath('/coffee/roasted')} className="hover:text-white">
                {t('Cà phê rang xay', 'Roasted Coffee')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/product/robusta-house-blend')} className="hover:text-white">
                Robusta House Blend
              </Link>
            </li>
            <li>
              <Link to={localePath('/product/arabica-selection')} className="hover:text-white">
                Arabica Selection
              </Link>
            </li>
            <li>
              <Link to={localePath('/product/roar-espresso')} className="hover:text-white">
                ROAR Espresso
              </Link>
            </li>
            <li>
              <Link to={localePath('/product/roar-espresso-gold')} className="hover:text-white">
                ROAR Espresso Gold
              </Link>
            </li>
            <li>
              <Link to={localePath('/signature-reserve')} className="hover:text-white">
                Signature Reserve
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/roasted-beans')} className="hover:text-white font-medium text-[#C6A667]">
                {t('Cà phê Hạt rang (Giá theo kg)', 'Roasted Coffee Beans')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/green-coffee')} className="hover:text-white">
                {t('Cà phê nhân xanh', 'Green Coffee Beans')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/green-beans')} className="hover:text-white">
                {t('Ma trận Nhân xanh (27 SKU)', '27-SKU Green Matrix')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/ca-phe-phin-giay')} className="hover:text-white">
                {t('Cà phê phin giấy', 'Drip Bag Coffee')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/instant')} className="hover:text-white">
                {t('Cà phê hòa tan', 'Instant Coffee')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/pepper')} className="hover:text-white">
                {t('Tiêu Tây Nguyên', 'Highland Pepper')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee/gift-vouchers')} className="hover:text-white">
                {t('Thẻ Quà Tặng Gift Voucher', 'ROAR Gift Vouchers')}
              </Link>
            </li>
          </ul>
        </div>

        {/* Brand & Discovery */}
        <div className="col-span-1 lg:col-span-2 space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A667]">
            {t('Khám phá', 'Discover')}
          </h3>
          <ul className="space-y-1 text-xs text-[#F8F5EF]/80 leading-snug">
            <li>
              <Link to={localePath('/about')} className="hover:text-white">
                {t('Về ROAR COFFEE', 'About ROAR COFFEE')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/personalities')} className="hover:text-white">
                {t('8 Linh Vật Bản Sắc', 'Eight Brand Personalities')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/origins')} className="hover:text-white">
                {t('Vùng Nguyên Liệu', 'Coffee Origins Map')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/farm-to-cup')} className="hover:text-white">
                {t('Từ Nông Trại Đến Tách', 'From Farm to Cup')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/brewing')} className="hover:text-white">
                {t('Hướng dẫn pha chế', 'Brewing Guide')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/brewing-handbook')} className="hover:text-white text-[#C6A667]">
                {t('Cẩm nang pha chế (15 bài)', 'Brewing Handbook (15 Guides)')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/journal')} className="hover:text-white">
                {t('Tạp chí cà phê', 'Coffee Journal')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/gia-thi-truong')} className="hover:text-white text-[#C6A667]">
                {t('Giá thị trường', 'Market Prices')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/coffee-lab')} className="hover:text-white text-[#C6A667] font-medium">
                {t('Coffee Lab · Tìm Gu & Phối Trộn', 'Coffee Lab · Taste & Blend')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/dau-gia')} className="hover:text-white text-[#C6A667]">
                {t('Đấu Giá Live ROAR', 'ROAR Live Auction')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/promotions')} className="hover:text-white text-[#C6A667] font-medium">
                {t('Ưu đãi & Khuyến mãi (Promotions)', 'Promotions & Vouchers')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/play')} className="hover:text-white text-[#C6A667] font-medium">
                {t('ROAR Play & Win (Nhận Quà)', 'ROAR Play & Win (Gifts)')}
              </Link>
            </li>
          </ul>
        </div>

        {/* B2B & Customer Care */}
        <div className="col-span-1 lg:col-span-2 space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A667]">
            {t('Đối tác & Dịch vụ', 'Partners & Care')}
          </h3>
          <ul className="space-y-1 text-xs text-[#F8F5EF]/80 leading-snug">
            <li>
              <Link to={localePath('/dai-ly')} className="hover:text-white text-[#C6A667] font-medium">
                {t('Đăng ký Đại lý Phân phối', 'Become a Distributor')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/cong-dai-ly')} className="hover:text-white">
                {t('Cổng Đại Lý & Tra Cứu Hồ Sơ', 'Distributor Self-Service Portal')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/partners')} className="hover:text-white">
                {t('Bán sỉ & HORECA', 'Wholesale & HORECA')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/oem-export')} className="hover:text-white">
                {t('Gia công OEM, Nhãn riêng & Xuất khẩu', 'OEM / Private Label / Export')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/account')} className="hover:text-white">
                {t('Thành viên ROAR COFFEE', 'ROAR COFFEE Members')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/dai-su')} className="hover:text-white text-[#C6A667] font-medium">
                {t('Đại Sứ ROAR (Hoa hồng 8%)', 'ROAR Ambassador (8% Comm.)')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/orders/track')} className="hover:text-white">
                {t('Tra cứu đơn hàng', 'Track Order')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/shipping')} className="hover:text-white">
                {t('Giao hàng & Đổi trả', 'Shipping & Returns')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/privacy')} className="hover:text-white">
                {t('Chính sách bảo mật', 'Privacy Policy')}
              </Link>
            </li>
            <li>
              <Link to={localePath('/terms')} className="hover:text-white">
                {t('Điều khoản sử dụng', 'Terms & Conditions')}
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="col-span-1 lg:col-span-2 space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A667]">
            {t('Liên hệ', 'Contact')}
          </h3>
          <div className="space-y-1 text-xs text-[#F8F5EF]/80">
            <p className="truncate">{settings.contact_email || 'hello@roarcoffee.vn'}</p>
            <p className="truncate">{settings.b2b_email || 'b2b@roarcoffee.vn'}</p>
            <p className="text-[11px] text-[#F8F5EF]/60">
              {lang === 'vi'
                ? settings.office_address_vi || 'TP. Hồ Chí Minh, Việt Nam'
                : settings.office_address_en || 'Ho Chi Minh City, Vietnam'}
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-[#F8F5EF]/75">
            <Link to={localePath('/contact')} className="underline underline-offset-4 hover:text-white">
              {t('Gửi liên hệ', 'Contact Form')}
            </Link>
            <PWAInstallButton variant="footer" />
          </div>
        </div>
      </div>

      {/* Website Visitor & Live Online Counter Bar */}
      <div className="border-b border-white/10 bg-[#002D1B]/60">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#F8F5EF]/80">
          <div className="flex items-center gap-2 font-medium text-[#C6A667]">
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('Thống kê truy cập website', 'Website Traffic Statistics')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 tabular-nums">
            <div className="inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="text-[#F8F5EF]/65">{t('Đang online:', 'Online now:')}</span>
              <strong className="text-white font-semibold">
                {visitStats ? formatVisitCount(visitStats.onlineNow) : '1'}
              </strong>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#C6A667]/85 shrink-0" aria-hidden="true" />
              <span className="text-[#F8F5EF]/65">{t('Hôm nay:', 'Today:')}</span>
              <strong className="text-white font-semibold">
                {visitStats ? formatVisitCount(visitStats.todayVisits) : '—'}
              </strong>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#C6A667]/85 shrink-0" aria-hidden="true" />
              <span className="text-[#F8F5EF]/65">{t('Tổng lượt truy cập:', 'Total visits:')}</span>
              <strong className="text-white font-semibold">
                {visitStats ? formatVisitCount(visitStats.totalVisits) : '—'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal + Social Media Icons + Language + Discreet CMS link */}
      {(() => {
        const safeHttpUrl = (raw: string | undefined, fallback: string) => {
          const v = String(raw || '').trim();
          return /^https?:\/\//i.test(v) ? v : fallback;
        };
        const zaloDigits = String(settings.zalo_phone || settings.hotline || '0904313192').replace(/\D/g, '') || '0904313192';
        const socialLinks = [
          {
            key: 'facebook',
            name: 'Facebook',
            enabled: settings.social_facebook_enabled !== '0',
            href: safeHttpUrl(settings.facebook_url, 'https://www.facebook.com/RoArCoffee.vn'),
            icon: (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2V10H7.6v3h2.7v8h3.2z" />
              </svg>
            ),
          },
          {
            key: 'instagram',
            name: 'Instagram',
            enabled: settings.social_instagram_enabled !== '0',
            href: safeHttpUrl(settings.instagram_url, 'https://www.instagram.com/roarcoffee.vn'),
            icon: (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.9" className="fill-current stroke-none" />
              </svg>
            ),
          },
          {
            key: 'tiktok',
            name: 'TikTok',
            enabled: settings.social_tiktok_enabled !== '0',
            href: safeHttpUrl(settings.tiktok_url, 'https://www.tiktok.com/@roarcoffee.vn'),
            icon: (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M16.6 5.8A4.4 4.4 0 0 0 19.5 7v2.9a7.3 7.3 0 0 1-3-.7v5.5a5.3 5.3 0 1 1-4.6-5.2v2.9a2.4 2.4 0 1 0 1.7 2.3V3h3a4.4 4.4 0 0 0 0 2.8z" />
              </svg>
            ),
          },
          {
            key: 'youtube',
            name: 'YouTube',
            enabled: settings.social_youtube_enabled !== '0',
            href: safeHttpUrl(settings.youtube_url, 'https://www.youtube.com/@RoArCoffeeShorts'),
            icon: (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2 28.4 28.4 0 0 0 2 12a28.4 28.4 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28.4 28.4 0 0 0 22 12a28.4 28.4 0 0 0-.4-4.8zM10 15.1V8.9l5.2 3.1L10 15.1z" />
              </svg>
            ),
          },
          {
            key: 'zalo',
            name: 'Zalo',
            enabled: settings.social_zalo_enabled !== '0',
            href: safeHttpUrl(settings.zalo_url, `https://zalo.me/${zaloDigits}`),
            icon: (
              <span className="text-[10px] font-bold tracking-tight leading-none" aria-hidden="true">
                Zalo
              </span>
            ),
          },
        ].filter((item) => item.enabled);

        return (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 sm:pr-20 lg:pr-24 pt-3 pb-6 lg:pb-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#F8F5EF]/60">
            <p className="text-center md:text-left">
              © {new Date().getFullYear()} ROAR COFFEE®. {t('Bảo lưu mọi quyền.', 'All rights reserved.')}
            </p>

            {/* Social Media Icons */}
            {socialLinks.length > 0 && (
              <div className="flex items-center gap-2.5" aria-label={t('Kênh mạng xã hội ROAR COFFEE', 'ROAR COFFEE Social Channels')}>
                {socialLinks.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`ROAR COFFEE ${item.name}`}
                    title={item.name}
                    className="w-8 h-8 rounded-full border border-white/15 bg-white/5 text-[#F8F5EF]/80 hover:bg-[#C6A667] hover:text-[#111111] hover:border-[#C6A667] transition-colors flex items-center justify-center"
                  >
                    {item.icon}
                  </a>
                ))}
              </div>
            )}

            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLang('vi')}
                  className={`cursor-pointer ${lang === 'vi' ? 'text-white font-semibold' : 'hover:text-white'}`}
                >
                  Tiếng Việt
                </button>
                <span>/</span>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`cursor-pointer ${lang === 'en' ? 'text-white font-semibold' : 'hover:text-white'}`}
                >
                  English
                </button>
              </div>

              <span className="opacity-30">|</span>

              <Link
                to="/admin"
                className="text-[11px] tracking-wide text-[#F8F5EF]/55 hover:text-[#F8F5EF]/90 transition-colors"
              >
                {t('Quản trị Website (CMS)', 'CMS Admin')}
              </Link>
            </div>
          </div>
        );
      })()}
    </footer>
  );
};
