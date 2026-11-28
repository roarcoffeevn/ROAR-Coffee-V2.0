import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Copy, Gift, ShoppingBag, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { useStore } from '../context/StoreContext';
import { useI18n } from '../i18n/I18nContext';

interface GiftProductItem {
  id: number;
  slug: string;
  sku: string;
  name_vi: string;
  name_en: string;
  subtitle_vi: string;
  subtitle_en: string;
  price_vnd: number;
  price_usd: number;
  image_key: string;
  variants: Array<{ label: string; priceVnd: number; priceUsd: number }>;
}

interface GiftUnboxingData {
  giftToken: string;
  senderName: string;
  recipientName: string;
  message: string;
  cardTheme: 'gold' | 'emerald' | 'cream';
  voucherCode: string;
  giftSummaryVi: string;
  giftSummaryEn: string;
  audioMood: string;
  openedCount: number;
  claimedAt?: string | null;
  products: GiftProductItem[];
}

function playWarmUnboxingChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77]; // G4 B4 D5 G5 B5 warm chord
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.085;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  } catch {
    // ignore Web Audio block
  }
}

export const GiftUnboxingPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { lang, t, localePath } = useI18n();
  const { apiFetch, addToCart, formatPrice, setPendingVoucherCode, showToast } = useStore();

  const [gift, setGift] = useState<GiftUnboxingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [stage, setStage] = useState<'sealed' | 'breaking' | 'opened'>('sealed');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [claimed, setClaimed] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setErrorMsg('');
    apiFetch(`/api/gifts/unboxing/${encodeURIComponent(token)}`)
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok || !d?.gift) {
          setErrorMsg(d?.error || t('Thiệp quà tặng không tồn tại hoặc đã hết hạn.', 'Gift card not found.'));
          return;
        }
        setGift(d.gift);
        if (d.gift.claimedAt) setClaimed(true);
      })
      .catch(() => setErrorMsg(t('Không thể tải thiệp quà tặng.', 'Unable to load gift card.')))
      .finally(() => setLoading(false));
  }, [token, apiFetch]);

  const handleBreakSeal = () => {
    if (stage !== 'sealed') return;
    if (soundEnabled) playWarmUnboxingChime();
    setStage('breaking');
    window.setTimeout(() => {
      setStage('opened');
    }, 620);
  };

  const handleClaimGift = async (alsoAddProducts: boolean) => {
    if (!gift) return;
    try {
      const res = await apiFetch(`/api/gifts/unboxing/${encodeURIComponent(gift.giftToken)}/claim`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => null);
      const code = data?.voucherCode || gift.voucherCode || 'ROARCOMBO12';
      setPendingVoucherCode(code);
      setClaimed(true);
      if (alsoAddProducts && gift.products.length > 0) {
        gift.products.forEach((p) => {
          const firstVar = p.variants?.[0];
          addToCart({
            productId: p.id,
            slug: p.slug,
            sku: p.sku,
            nameVi: p.name_vi,
            nameEn: p.name_en,
            variantLabel: firstVar?.label || '250g',
            unitPriceVnd: firstVar?.priceVnd || p.price_vnd,
            unitPriceUsd: firstVar?.priceUsd || p.price_usd,
            quantity: 1,
            imageKey: p.image_key,
          });
        });
      }
      showToast(
        t(
          `Đã nhận quà & tự động áp dụng mã ưu đãi ${code}!`,
          `Gift claimed & voucher ${code} applied automatically!`
        )
      );
    } catch {
      showToast(t('Có lỗi khi nhận quà, vui lòng thử lại.', 'Could not claim gift right now.'));
    }
  };

  const handleCopyVoucher = () => {
    if (!gift?.voucherCode) return;
    navigator.clipboard?.writeText(gift.voucherCode).catch(() => {});
    setCopiedVoucher(true);
    setTimeout(() => setCopiedVoucher(false), 1800);
  };

  const themeClasses =
    gift?.cardTheme === 'emerald'
      ? {
          bg: 'bg-[#003D25] text-[#F8F5EF] border-[#C6A667]/45',
          accent: 'text-[#C6A667]',
          sub: 'text-white/75',
        }
      : gift?.cardTheme === 'cream'
      ? {
          bg: 'bg-[#FBF8F1] text-[#202020] border-[#C6A667]/60',
          accent: 'text-[#00552B]',
          sub: 'text-[#202020]/70',
        }
      : {
          bg: 'bg-gradient-to-br from-[#121A16] via-[#0B1410] to-[#1A160D] text-[#F8F5EF] border-[#C6A667]/60',
          accent: 'text-[#D8BA7D]',
          sub: 'text-white/75',
        };

  return (
    <div className="min-h-screen bg-[#0B120F] text-[#F8F5EF] py-12 sm:py-16 px-4 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Ambient subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(198,166,103,0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(0,85,43,0.32), transparent 50%)',
        }}
      />

      <div className="relative z-10 w-full max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#C6A667]">
            ROAR COFFEE · {t('THIỆP MỞ QUÀ ĐẶC QUYỀN', 'BESPOKE GIFT UNBOXING')}
          </p>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="flex items-center gap-1.5 text-xs text-white/75 hover:text-[#C6A667] border border-white/15 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {soundEnabled ? t('Âm thanh: Bật', 'Chime: On') : t('Âm thanh: Tắt', 'Chime: Off')}
          </button>
        </div>

        {loading ? (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center text-sm text-white/70">
            {t('Đang chuẩn bị phong thư sáp vàng...', 'Preparing your wax-sealed gift envelope...')}
          </div>
        ) : errorMsg || !gift ? (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center space-y-4">
            <Gift className="w-10 h-10 text-[#C6A667] mx-auto" />
            <p className="text-base font-medium text-white">{errorMsg}</p>
            <Link
              to={localePath('/')}
              className="inline-block px-5 py-2.5 rounded-xl bg-[#C6A667] text-[#0E1512] text-sm font-semibold"
            >
              {t('Về trang chủ ROAR COFFEE', 'Return to ROAR COFFEE')}
            </Link>
          </div>
        ) : stage !== 'opened' ? (
          /* STAGE 1: WAX-SEALED ENVELOPE */
          <div className="relative rounded-2xl border border-[#C6A667]/45 bg-gradient-to-b from-[#0E241A] to-[#08150F] p-8 sm:p-12 shadow-2xl text-center overflow-hidden">
            {/* Decorative diagonal envelope fold lines */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 320"
              className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-500 ${
                stage === 'breaking' ? 'opacity-10' : 'opacity-30'
              }`}
              preserveAspectRatio="none"
            >
              <path d="M0,0 L300,175 L600,0" fill="none" stroke="#C6A667" strokeWidth="1.2" />
              <path d="M0,320 L220,165 M600,320 L380,165" fill="none" stroke="#C6A667" strokeWidth="0.9" strokeOpacity="0.6" />
            </svg>

            <div className="relative z-10 space-y-6">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#C6A667]">
                  {t('Bạn vừa nhận được một hộp quà từ', 'You have received a private coffee gift from')}
                </p>
                <p className="mt-2 text-2xl sm:text-3xl font-serif font-semibold text-white">{gift.senderName}</p>
                <p className="mt-2 text-sm text-white/70">
                  {t('Gửi riêng đến', 'Exclusively addressed to')}{' '}
                  <span className="text-[#E6CC93] font-semibold">{gift.recipientName}</span>
                </p>
              </div>

              {/* Interactive Wax Seal */}
              <div className="py-4 flex justify-center">
                <button
                  type="button"
                  onClick={handleBreakSeal}
                  className={`group relative w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-500 cursor-pointer ${
                    stage === 'breaking' ? 'scale-125 opacity-0 rotate-12' : 'hover:scale-105'
                  }`}
                  style={{
                    background: 'radial-gradient(circle at 35% 30%, #E7C986, #B68F44 65%, #7A5A1E 100%)',
                    boxShadow: '0 0 0 6px rgba(198,166,103,0.18), 0 14px 36px rgba(0,0,0,0.55)',
                  }}
                >
                  <span className="font-serif text-lg font-bold tracking-[0.18em] text-[#1A1408]">ROAR</span>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-[#1A1408]/80 mt-0.5">
                    {t('Chạm để mở', 'Tap to open')}
                  </span>
                </button>
              </div>

              <p className="text-xs text-white/60">
                {t(
                  'Chạm vào con dấu sáp vàng để bóc thiệp chúc mừng & nhận đặc quyền cà phê đặc sản.',
                  'Tap the embossed gold wax seal to unveil your greeting card & claim your specialty coffee gift.'
                )}
              </p>
            </div>
          </div>
        ) : (
          /* STAGE 2: REVEALED LUXURY CARD & GIFT BOX */
          <div className="space-y-6 animate-fadeIn">
            <div className={`rounded-2xl border p-7 sm:p-10 shadow-2xl ${themeClasses.bg}`}>
              <div className="flex items-center justify-between border-b border-current/15 pb-4">
                <span className={`text-[11px] font-mono uppercase tracking-[0.22em] ${themeClasses.accent}`}>
                  {lang === 'vi' ? gift.giftSummaryVi : gift.giftSummaryEn}
                </span>
                <Sparkles className={`w-4 h-4 ${themeClasses.accent}`} />
              </div>

              <div className="mt-6 space-y-4">
                <p className={`text-sm font-mono uppercase tracking-wider ${themeClasses.sub}`}>
                  {t('Thân gửi', 'Dear')} {gift.recipientName},
                </p>
                <blockquote className="text-lg sm:text-2xl font-serif leading-relaxed whitespace-pre-line">
                  “{gift.message}”
                </blockquote>
                <p className={`pt-2 text-sm font-medium ${themeClasses.accent}`}>
                  — {gift.senderName}
                </p>
              </div>

              {/* Voucher Box */}
              <div className="mt-8 pt-6 border-t border-current/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className={`text-[11px] font-mono uppercase tracking-widest ${themeClasses.sub}`}>
                    {t('Mã đặc quyền kèm theo thiệp', 'Exclusive Gift Voucher')}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className={`text-xl font-mono font-bold tracking-wider ${themeClasses.accent}`}>
                      {gift.voucherCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyVoucher}
                      className="p-1.5 rounded border border-current/20 hover:border-current/50 cursor-pointer"
                      aria-label="Copy voucher"
                    >
                      {copiedVoucher ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleClaimGift(gift.products.length > 0)}
                    className="px-5 py-3 rounded-xl bg-[#C6A667] hover:bg-[#b59454] text-[#0E1512] font-semibold text-sm flex items-center gap-2 transition cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {claimed
                      ? t('Đã áp dụng mã · Thêm giỏ hàng', 'Voucher Applied · Add Set to Cart')
                      : t('Nhận quà & Áp dụng mã ưu đãi', 'Claim Gift & Apply Voucher')}
                  </button>
                </div>
              </div>
            </div>

            {/* Included Coffee Set */}
            {gift.products.length > 0 && (
              <div className="bg-white/5 border border-white/12 rounded-2xl p-6 space-y-4">
                <p className="text-xs font-mono uppercase tracking-widest text-[#C6A667]">
                  {t('Tuyển phẩm cà phê trong hộp quà', 'Curated Coffee Inside This Gift')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gift.products.map((p) => (
                    <Link
                      key={p.slug}
                      to={localePath(`/product/${p.slug}`)}
                      className="flex items-center gap-3.5 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-[#C6A667]/50 transition"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-black/30 shrink-0">
                        <MediaImage imageKey={p.image_key} alt={p.name_vi} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {lang === 'vi' ? p.name_vi : p.name_en}
                        </p>
                        <p className="text-xs text-white/65 truncate mt-0.5">
                          {lang === 'vi' ? p.subtitle_vi : p.subtitle_en}
                        </p>
                        <p className="text-xs font-mono font-semibold text-[#C6A667] mt-1 tabular-nums">
                          {formatPrice(p.price_vnd, p.price_usd)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
              <Link to={localePath('/checkout')} className="text-[#C6A667] hover:underline font-medium">
                {t('Đi tới thanh toán với mã quà tặng →', 'Proceed to checkout with gift voucher →')}
              </Link>
              <Link to={localePath('/#combos')} className="hover:text-white transition">
                {t('Tự tạo thiệp mở quà sáp vàng gửi bạn bè →', 'Create your own wax-seal gift card →')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
