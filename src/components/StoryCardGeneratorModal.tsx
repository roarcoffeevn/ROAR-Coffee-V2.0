import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, Sparkles, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { copyShareText } from '../lib/socialShare';

export interface StoryArchetypePreset {
  slug: string;
  nameVi: string;
  nameEn: string;
  taglineVi: string;
  taglineEn: string;
  quoteVi: string;
  quoteEn: string;
  coffeeVi: string;
  coffeeEn: string;
  metrics: { body: number; aroma: number; acidity: number; sweetness: number };
}

const ARCHETYPE_PRESETS: StoryArchetypePreset[] = [
  {
    slug: 'tiger',
    nameVi: 'Gu Hổ — Bản Lĩnh Quyết Đoán',
    nameEn: 'Tiger — Bold & Decisive',
    taglineVi: 'Đậm đặc nội lực · Hậu vị socola đen sâu lắng',
    taglineEn: 'Full-bodied intensity · Deep dark chocolate finish',
    quoteVi: 'Một ngụm đậm sâu, cả ngày dẫn đầu.',
    quoteEn: 'One bold sip to lead the entire day.',
    coffeeVi: 'Robusta Honey S18 Đắk Lắk',
    coffeeEn: 'Dak Lak Robusta Honey S18',
    metrics: { body: 95, aroma: 84, acidity: 32, sweetness: 72 },
  },
  {
    slug: 'lion',
    nameVi: 'Gu Sư Tử — Khí Chất Thủ Lĩnh',
    nameEn: 'Lion — Sovereign Balance',
    taglineVi: 'Cân bằng hoàn hảo · Hạt dẻ rang & caramel',
    taglineEn: 'Commanding balance · Roasted hazelnut & caramel',
    quoteVi: 'Vững vàng trong từng quyết định lớn.',
    quoteEn: 'Steady focus behind every decisive move.',
    coffeeVi: 'ROAR Signature Espresso Blend',
    coffeeEn: 'ROAR Signature Espresso Blend',
    metrics: { body: 88, aroma: 90, acidity: 55, sweetness: 82 },
  },
  {
    slug: 'fox',
    nameVi: 'Gu Cáo — Sáng Tạo Linh Hoạt',
    nameEn: 'Fox — Agile & Expressive',
    taglineVi: 'Thanh thoát · Hương cam chanh & hoa trắng',
    taglineEn: 'Lively & bright · Citrus blossom & crisp finish',
    quoteVi: 'Ý tưởng hay bắt đầu từ tách cà phê sáng trong trẻo.',
    quoteEn: 'Sharp ideas begin with a vibrant morning pour.',
    coffeeVi: 'Arabica Cầu Đất CBU Washed',
    coffeeEn: 'Cau Dat Arabica CBU Washed',
    metrics: { body: 62, aroma: 96, acidity: 88, sweetness: 86 },
  },
  {
    slug: 'eagle',
    nameVi: 'Gu Đại Bàng — Tầm Nhìn Xa',
    nameEn: 'Eagle — High-Altitude Clarity',
    taglineVi: 'Sạch vị · Hậu ngọt mật ong kéo dài',
    taglineEn: 'Clean clarity · Lingering wild honey sweetness',
    quoteVi: 'Nhìn xa hơn ồn ào, giữ tâm trí sắc bén.',
    quoteEn: 'See above the noise with crystal-clear focus.',
    coffeeVi: 'Culi S18 Tuyển Chọn Cao Nguyên',
    coffeeEn: 'Highland Selected Culi Peaberry S18',
    metrics: { body: 86, aroma: 88, acidity: 48, sweetness: 79 },
  },
  {
    slug: 'wolf',
    nameVi: 'Gu Sói — Bền Bỉ Kiên Định',
    nameEn: 'Wolf — Relentless Endurance',
    taglineVi: 'Đậm êm · Ít chua · Chịu đá xuất sắc',
    taglineEn: 'Smooth strength · Low acidity · Built for iced coffee',
    quoteVi: 'Bền bỉ từng bước, chạm đích không ồn ào.',
    quoteEn: 'Relentless momentum from dawn till dusk.',
    coffeeVi: 'Phin Truyền Thống Robusta Natural',
    coffeeEn: 'Traditional Phin Robusta Natural',
    metrics: { body: 92, aroma: 80, acidity: 28, sweetness: 75 },
  },
  {
    slug: 'owl',
    nameVi: 'Gu Cú Mèo — Chiều Sâu Trí Tuệ',
    nameEn: 'Owl — Deep & Contemplative',
    taglineVi: 'Hương gỗ thông, cacao & thảo mộc dịu nhẹ',
    taglineEn: 'Cedarwood, raw cacao & gentle herbal depth',
    quoteVi: 'Tĩnh lặng thưởng thức, sâu sắc tư duy.',
    quoteEn: 'Quiet craft for deep, uninterrupted thought.',
    coffeeVi: 'Fine Robusta Anaerobic Lâm Đồng',
    coffeeEn: 'Lam Dong Fine Robusta Anaerobic',
    metrics: { body: 80, aroma: 94, acidity: 70, sweetness: 88 },
  },
  {
    slug: 'black-panther',
    nameVi: 'Gu Báo Đen — Signature Reserve',
    nameEn: 'Black Panther — Signature Reserve',
    taglineVi: 'Phiên bản giới hạn · Đẳng cấp tinh tuyển',
    taglineEn: 'Limited micro-lot · Rare high-altitude elegance',
    quoteVi: 'Khác biệt không cần phô trương.',
    quoteEn: 'Rare character needs no introduction.',
    coffeeVi: 'ROAR Black Panther Reserve Micro-Lot',
    coffeeEn: 'ROAR Black Panther Reserve Micro-Lot',
    metrics: { body: 90, aroma: 97, acidity: 76, sweetness: 92 },
  },
];

type ThemeStyle = 'forest' | 'obsidian' | 'ivory';
type AspectFormat = '9:16' | '1:1';

const THEMES: Record<
  ThemeStyle,
  {
    labelVi: string;
    labelEn: string;
    bgTop: string;
    bgBottom: string;
    cardBg: string;
    border: string;
    primaryText: string;
    mutedText: string;
    accent: string;
    barBg: string;
  }
> = {
  forest: {
    labelVi: 'Xanh Rừng ROAR',
    labelEn: 'ROAR Forest',
    bgTop: '#003D25',
    bgBottom: '#081711',
    cardBg: 'rgba(255, 255, 255, 0.06)',
    border: 'rgba(198, 166, 103, 0.45)',
    primaryText: '#F8F5EF',
    mutedText: 'rgba(248, 245, 239, 0.72)',
    accent: '#C6A667',
    barBg: 'rgba(255, 255, 255, 0.14)',
  },
  obsidian: {
    labelVi: 'Đen Reserve',
    labelEn: 'Reserve Obsidian',
    bgTop: '#161616',
    bgBottom: '#050505',
    cardBg: 'rgba(198, 166, 103, 0.07)',
    border: 'rgba(198, 166, 103, 0.55)',
    primaryText: '#F8F5EF',
    mutedText: 'rgba(248, 245, 239, 0.7)',
    accent: '#D4B574',
    barBg: 'rgba(255, 255, 255, 0.14)',
  },
  ivory: {
    labelVi: 'Kem Editorial',
    labelEn: 'Warm Ivory',
    bgTop: '#FAF6EE',
    bgBottom: '#EFE7D6',
    cardBg: 'rgba(0, 85, 43, 0.05)',
    border: 'rgba(0, 85, 43, 0.25)',
    primaryText: '#1A241E',
    mutedText: 'rgba(26, 36, 30, 0.68)',
    accent: '#00552B',
    barBg: 'rgba(0, 85, 43, 0.12)',
  },
};

/** Draws a deterministic visual QR-style finder + data matrix seeded from the invite string */
function drawStylizedQr(
  ctx: CanvasRenderingContext2D,
  seedText: string,
  x: number,
  y: number,
  size: number,
  fgColor: string,
  bgColor: string
) {
  const cells = 21;
  const cell = size / cells;
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, size, size);

  const drawFinder = (cx: number, cy: number) => {
    ctx.fillStyle = fgColor;
    ctx.fillRect(x + cx * cell, y + cy * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = bgColor;
    ctx.fillRect(x + (cx + 1) * cell, y + (cy + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = fgColor;
    ctx.fillRect(x + (cx + 2) * cell, y + (cy + 2) * cell, 3 * cell, 3 * cell);
  };

  drawFinder(0, 0);
  drawFinder(cells - 7, 0);
  drawFinder(0, cells - 7);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = fgColor;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= cells - 8;
      const inBottomLeft = r >= cells - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      const bit = ((hash ^ (r * 31 + c * 17) ^ ((r + 1) * (c + 3) * 13)) >>> 0) % 5;
      if (bit === 0 || bit === 2) {
        ctx.fillRect(x + c * cell + 0.5, y + r * cell + 0.5, cell - 1, cell - 1);
      }
    }
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface StoryCardGeneratorProps {
  initialArchetypeSlug?: string;
  initialAchievement?: string;
  mode?: 'inline' | 'modal';
  open?: boolean;
  onClose?: () => void;
}

export const StoryCardGenerator: React.FC<StoryCardGeneratorProps> = ({
  initialArchetypeSlug = 'tiger',
  initialAchievement = '',
  mode = 'inline',
  open = true,
  onClose,
}) => {
  const { lang, t } = useI18n();
  const { user, showToast } = useStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [archetypeSlug, setArchetypeSlug] = useState(initialArchetypeSlug);
  const [themeKey, setThemeKey] = useState<ThemeStyle>('forest');
  const [aspect, setAspect] = useState<AspectFormat>('9:16');
  const [displayName, setDisplayName] = useState(user?.fullName || 'ROAR Coffee Lover');
  const [customQuote, setCustomQuote] = useState(initialAchievement);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (initialArchetypeSlug) setArchetypeSlug(initialArchetypeSlug);
  }, [initialArchetypeSlug]);

  useEffect(() => {
    if (user?.fullName && displayName === 'ROAR Coffee Lover') {
      setDisplayName(user.fullName);
    }
  }, [user?.fullName]);

  const preset = useMemo(
    () => ARCHETYPE_PRESETS.find((a) => a.slug === archetypeSlug) || ARCHETYPE_PRESETS[0],
    [archetypeSlug]
  );

  const referralCode = useMemo(() => {
    if (user?.memberCode) return user.memberCode;
    const slugPart = (displayName || 'ROAR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6);
    return `ROAR-${slugPart || 'FRIEND'}`;
  }, [user?.memberCode, displayName]);

  const shareUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://roarcoffee.vn';
    return `${origin}/account?ref=${encodeURIComponent(referralCode)}&gu=${encodeURIComponent(preset.slug)}`;
  }, [referralCode, preset.slug]);

  const drawPoster = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 1080;
    const H = aspect === '9:16' ? 1920 : 1080;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const th = THEMES[themeKey];
    const isStory = aspect === '9:16';

    // 1. Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, th.bgTop);
    grad.addColorStop(1, th.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle architectural double frame
    const pad = isStory ? 64 : 48;
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    ctx.strokeStyle = th.border;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2);
    ctx.globalAlpha = 1;

    // 3. Brand Header
    let cursorY = pad + (isStory ? 96 : 64);
    ctx.fillStyle = th.accent;
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROAR COFFEE®  ·  THẺ GU CÀ PHÊ CHÍNH HÃNG', W / 2, cursorY);

    cursorY += isStory ? 68 : 46;
    ctx.fillStyle = th.mutedText;
    ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const ownerLabel =
      lang === 'en'
        ? `COFFEE IDENTITY OF ${(displayName || 'GUEST').toUpperCase()}`
        : `CHÂN DUNG GU CÀ PHÊ CỦA ${(displayName || 'BẠN').toUpperCase()}`;
    ctx.fillText(ownerLabel, W / 2, cursorY);

    // 4. Main Headline (Archetype Name)
    cursorY += isStory ? 110 : 76;
    ctx.fillStyle = th.primaryText;
    ctx.font = `700 ${isStory ? 68 : 52}px "Playfair Display", Georgia, serif`;
    const titleLines = wrapCanvasText(ctx, lang === 'en' ? preset.nameEn : preset.nameVi, W - pad * 2 - 110);
    for (const ln of titleLines) {
      ctx.fillText(ln, W / 2, cursorY);
      cursorY += isStory ? 82 : 62;
    }

    // Tagline
    ctx.fillStyle = th.accent;
    ctx.font = `600 ${isStory ? 30 : 24}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(lang === 'en' ? preset.taglineEn : preset.taglineVi, W / 2, cursorY + 8);
    cursorY += isStory ? 92 : 60;

    // 5. Sensory Profile Bars Box
    const boxX = pad + 64;
    const boxW = W - (pad + 64) * 2;
    const boxH = isStory ? 440 : 280;
    ctx.fillStyle = th.cardBg;
    ctx.fillRect(boxX, cursorY, boxW, boxH);
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, cursorY, boxW, boxH);

    const bars = [
      { label: lang === 'en' ? 'Body / Intensity' : 'Độ đậm đà (Body)', value: preset.metrics.body },
      { label: lang === 'en' ? 'Aroma Complexity' : 'Độ lan tỏa hương (Aroma)', value: preset.metrics.aroma },
      { label: lang === 'en' ? 'Bright Acidity' : 'Vị chua thanh (Acidity)', value: preset.metrics.acidity },
      { label: lang === 'en' ? 'Sweet Aftertaste' : 'Hậu ngọt kéo dài (Sweetness)', value: preset.metrics.sweetness },
    ];

    const barTop = cursorY + (isStory ? 54 : 34);
    const barGap = isStory ? 96 : 60;
    const innerPad = 48;
    const trackW = boxW - innerPad * 2;

    bars.forEach((b, idx) => {
      const by = barTop + idx * barGap;
      ctx.textAlign = 'left';
      ctx.fillStyle = th.primaryText;
      ctx.font = `600 ${isStory ? 26 : 20}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(b.label, boxX + innerPad, by);

      ctx.textAlign = 'right';
      ctx.fillStyle = th.accent;
      ctx.font = `700 ${isStory ? 26 : 20}px "JetBrains Mono", monospace`;
      ctx.fillText(`${b.value}/100`, boxX + boxW - innerPad, by);

      // Track
      const trackY = by + (isStory ? 18 : 12);
      const trackH = isStory ? 16 : 11;
      ctx.fillStyle = th.barBg;
      ctx.fillRect(boxX + innerPad, trackY, trackW, trackH);
      ctx.fillStyle = th.accent;
      ctx.fillRect(boxX + innerPad, trackY, (trackW * b.value) / 100, trackH);
    });

    cursorY += boxH + (isStory ? 84 : 44);

    // 6. Quote + Recommended Coffee
    const quoteText = (customQuote.trim() || (lang === 'en' ? preset.quoteEn : preset.quoteVi)).replace(/^"|"$/g, '');
    ctx.textAlign = 'center';
    ctx.fillStyle = th.primaryText;
    ctx.font = `italic 500 ${isStory ? 38 : 26}px "Playfair Display", Georgia, serif`;
    const quoteLines = wrapCanvasText(ctx, `“${quoteText}”`, W - pad * 2 - 140);
    for (const qln of quoteLines.slice(0, 3)) {
      ctx.fillText(qln, W / 2, cursorY);
      cursorY += isStory ? 54 : 36;
    }

    cursorY += isStory ? 36 : 14;
    ctx.fillStyle = th.mutedText;
    ctx.font = `600 ${isStory ? 24 : 19}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(
      `${lang === 'en' ? 'SIGNATURE MATCH:' : 'GỢI Ý HẠT RANG CHUẨN GU:'}  ${lang === 'en' ? preset.coffeeEn : preset.coffeeVi}`,
      W / 2,
      cursorY
    );

    // 7. Bottom Referral + QR Footer Panel
    const footerH = isStory ? 270 : 185;
    const footerY = H - pad - footerH - 36;
    ctx.fillStyle = th.cardBg;
    ctx.fillRect(boxX, footerY, boxW, footerH);
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, footerY, boxW, footerH);

    const qrSize = isStory ? 196 : 136;
    const qrX = boxX + 36;
    const qrY = footerY + (footerH - qrSize) / 2;
    drawStylizedQr(ctx, shareUrl, qrX, qrY, qrSize, '#111111', '#FFFFFF');

    const textX = qrX + qrSize + 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = th.accent;
    ctx.font = `700 ${isStory ? 24 : 19}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(
      lang === 'en' ? 'SCAN OR USE INVITE CODE · GET 50.000₫ OFF' : 'QUÉT MÃ HOẶC NHẬP MÃ · NHẬN NGAY 50.000₫',
      textX,
      footerY + (isStory ? 84 : 58)
    );

    ctx.fillStyle = th.primaryText;
    ctx.font = `700 ${isStory ? 44 : 32}px "JetBrains Mono", monospace`;
    ctx.fillText(referralCode, textX, footerY + (isStory ? 148 : 106));

    ctx.fillStyle = th.mutedText;
    ctx.font = `500 ${isStory ? 22 : 17}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText('roarcoffee.vn · Igniting Courage. Defining Character.', textX, footerY + (isStory ? 202 : 146));
  }, [aspect, themeKey, preset, displayName, customQuote, lang, referralCode, shareUrl]);

  useEffect(() => {
    if (mode === 'modal' && !open) return;
    drawPoster();
  }, [drawPoster, mode, open]);

  if (mode === 'modal' && !open) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ROAR-Story-Gu-${preset.slug}-${aspect.replace(':', 'x')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(t('Đã tải Thẻ Gu Cà Phê chất lượng cao (.PNG)!', 'Downloaded high-res Coffee Identity Card (.PNG)!'));
  };

  const handleShareNative = async () => {
    const canvas = canvasRef.current;
    const shareTitle = `${lang === 'en' ? preset.nameEn : preset.nameVi} — ROAR COFFEE®`;
    const shareText = t(
      `Gu cà phê của mình là ${preset.nameVi} tại ROAR COFFEE®! Nhập mã ${referralCode} để nhận ưu đãi 50.000₫ khi thử gu của bạn:`,
      `My ROAR COFFEE® archetype is ${preset.nameEn}! Use code ${referralCode} for 50.000₫ off:`
    );

    if (canvas && typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const file = new File([blob], `ROAR-Gu-${preset.slug}.png`, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: shareTitle, text: shareText, url: shareUrl, files: [file] });
            return;
          }
        }
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // User canceled or browser blocked file share -> fallback to copy
      }
    }
    await copyShareText(`${shareText} ${shareUrl}`);
    setCopiedLink(true);
    showToast(t('Đã sao chép nội dung + link mời bạn để dán lên Story/Zalo!', 'Copied invite caption & link for Story/Zalo!'));
    window.setTimeout(() => setCopiedLink(false), 2500);
  };

  const bodyContent = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Controls */}
      <div className="lg:col-span-7 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
            {t('Chia sẻ mạng xã hội · Kèm mã mời nhận 50.000₫', 'Social Story Studio · Includes 50.000₫ Invite Code')}
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA]">
            {t('Tạo Thẻ "Gu Cà Phê" chuẩn Story 9:16', 'Create Your 9:16 Coffee Character Card')}
          </h3>
          <p className="text-xs sm:text-sm text-[#202020]/70 dark:text-[#F1EFEA]/70 leading-relaxed">
            {t(
              'Chọn bản lĩnh gu vị của bạn, tùy chỉnh tên và tải ngay tấm thẻ thiết kế riêng để đăng Story Facebook, Instagram, Zalo hoặc TikTok. Ai dùng mã trên thẻ đều nhận ưu đãi và cộng điểm thưởng cho bạn.',
              'Pick your coffee archetype, personalize your name, and export a studio-grade card for Instagram, Facebook, Zalo, or TikTok Stories with your personal invite code.'
            )}
          </p>
        </div>

        {/* Archetype Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
            {t('1. Chọn 1 trong 7 Gu Cá Tính ROAR', '1. Choose Your Coffee Archetype')}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ARCHETYPE_PRESETS.map((a) => {
              const active = a.slug === archetypeSlug;
              return (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => setArchetypeSlug(a.slug)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold text-left border transition-colors cursor-pointer whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15 hover:border-[#00552B] text-[#202020] dark:text-[#F1EFEA]'
                  }`}
                >
                  {(lang === 'en' ? a.nameEn : a.nameVi).split('—')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Name & Custom Quote */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] mb-1">
              {t('2. Tên hiển thị trên thẻ', '2. Name on Card')}
            </label>
            <input
              type="text"
              maxLength={32}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t('Nhập tên của bạn...', 'Your name...')}
              className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] mb-1">
              {t('3. Câu nói / Thành tích (tùy chọn)', '3. Custom Quote or Game Score (optional)')}
            </label>
            <input
              type="text"
              maxLength={80}
              value={customQuote}
              onChange={(e) => setCustomQuote(e.target.value)}
              placeholder={lang === 'en' ? preset.quoteEn : preset.quoteVi}
              className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-sm"
            />
          </div>
        </div>

        {/* Theme & Aspect Format */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
              {t('4. Phong cách màu thẻ', '4. Card Theme')}
            </span>
            <div className="flex items-center gap-1.5">
              {(Object.keys(THEMES) as ThemeStyle[]).map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setThemeKey(tk)}
                  className={`flex-1 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    themeKey === tk
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15'
                  }`}
                >
                  {lang === 'en' ? THEMES[tk].labelEn : THEMES[tk].labelVi}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
              {t('5. Khổ ảnh xuất', '5. Export Format')}
            </span>
            <div className="flex items-center gap-1.5">
              {([
                { id: '9:16', label: 'Story 9:16 (TikTok / IG / FB)' },
                { id: '1:1', label: 'Vuông 1:1 (Zalo / Post)' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAspect(f.id)}
                  className={`flex-1 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                    aspect === f.id
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="px-5 py-2.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{t(`Tải ảnh ${aspect} (.PNG)`, `Download ${aspect} PNG`)}</span>
          </button>

          <button
            type="button"
            onClick={handleShareNative}
            className="px-4 py-2.5 rounded-lg bg-[#C6A667] hover:bg-[#b59454] text-[#111111] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>{t('Chia sẻ lên Story / Zalo', 'Share to Story / Zalo')}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              await copyShareText(shareUrl);
              setCopiedLink(true);
              showToast(t('Đã sao chép link mời kèm mã ưu đãi!', 'Copied personal invite link!'));
              window.setTimeout(() => setCopiedLink(false), 2200);
            }}
            className="px-4 py-2.5 rounded-lg border border-[#202020]/15 dark:border-white/15 hover:border-[#00552B] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {copiedLink ? <Check className="w-4 h-4 text-[#00552B]" /> : <Copy className="w-4 h-4" />}
            <span>{copiedLink ? t('Đã chép link', 'Copied') : t('Chép link mời', 'Copy Invite Link')}</span>
          </button>
        </div>

        <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 font-mono">
          {t('Mã giới thiệu nhúng trên thẻ:', 'Embedded invite code:')} <strong>{referralCode}</strong>
        </p>
      </div>

      {/* Right: Live High-Res Canvas Preview */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div
          className={`w-full rounded-xl overflow-hidden border border-[#202020]/15 dark:border-[#C6A667]/30 shadow-lg bg-[#081711] ${
            aspect === '9:16' ? 'max-w-[280px] aspect-[9/16]' : 'max-w-[360px] aspect-square'
          }`}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>
        <span className="mt-2.5 text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
          <span>{t('Xem trước trực tiếp · Xuất ảnh sắc nét 1080px', 'Live preview · Crisp 1080px PNG export')}</span>
        </span>
      </div>
    </div>
  );

  if (mode === 'inline') {
    return (
      <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 p-5 sm:p-8">
        {bodyContent}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/15 dark:border-[#C6A667]/30 max-w-5xl w-full p-5 sm:p-8 relative max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        {bodyContent}
      </div>
    </div>
  );
};
