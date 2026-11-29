import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Flame, RotateCcw, Share2, ShoppingBag, Sliders } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { buildCanonicalShareUrl, copyShareText } from '../lib/socialShare';

interface BeanBase {
  id: 'robusta' | 'arabica' | 'culi' | 'anaerobic';
  nameVi: string;
  nameEn: string;
  regionVi: string;
  regionEn: string;
  pricePer500g: number;
  body: number;
  aroma: number;
  sweetness: number;
  acidity: number;
  caffeinePct: number;
  notesVi: string[];
  notesEn: string[];
  barColor: string;
}

const BEAN_BASES: BeanBase[] = [
  {
    id: 'robusta',
    nameVi: 'Robusta Honey S18',
    nameEn: 'Dak Lak Robusta Honey S18',
    regionVi: 'Buôn Ma Thuột · 650m',
    regionEn: 'Buon Ma Thuot · 650m',
    pricePer500g: 215000,
    body: 4.9,
    aroma: 3.9,
    sweetness: 3.8,
    acidity: 1.4,
    caffeinePct: 2.35,
    notesVi: ['Sô-cô-la đen', 'Hạt dẻ rang'],
    notesEn: ['Dark Chocolate', 'Toasted Hazelnut'],
    barColor: '#00552B',
  },
  {
    id: 'arabica',
    nameVi: 'Arabica Cầu Đất CBU',
    nameEn: 'Cau Dat Arabica CBU Washed',
    regionVi: 'Lâm Đồng · 1.550m',
    regionEn: 'Lam Dong · 1,550m',
    pricePer500g: 315000,
    body: 2.8,
    aroma: 4.9,
    sweetness: 4.5,
    acidity: 4.6,
    caffeinePct: 1.2,
    notesVi: ['Hoa nhài trắng', 'Cam chanh thanh'],
    notesEn: ['White Jasmine', 'Crisp Citrus'],
    barColor: '#C6A667',
  },
  {
    id: 'culi',
    nameVi: 'Culi Peaberry S18',
    nameEn: 'Highland Culi Peaberry S18',
    regionVi: 'Gia Lai & Đắk Lắk · 800m',
    regionEn: 'Gia Lai & Dak Lak · 800m',
    pricePer500g: 270000,
    body: 4.7,
    aroma: 4.3,
    sweetness: 4.0,
    acidity: 2.2,
    caffeinePct: 2.1,
    notesVi: ['Caramel mật mía', 'Cacao ấm'],
    notesEn: ['Cane Caramel', 'Warm Cacao'],
    barColor: '#7C4D2B',
  },
  {
    id: 'anaerobic',
    nameVi: 'Fine Robusta Anaerobic',
    nameEn: 'Fine Robusta Anaerobic',
    regionVi: 'Di Linh · Lên men yếm khí',
    regionEn: 'Di Linh · Anaerobic Lot',
    pricePer500g: 345000,
    body: 4.2,
    aroma: 4.8,
    sweetness: 4.8,
    acidity: 3.5,
    caffeinePct: 1.85,
    notesVi: ['Mứt mận chín', 'Mật ong rừng'],
    notesEn: ['Ripe Plum Jam', 'Wild Honey'],
    barColor: '#4A7C59',
  },
];

type RoastKey = 'light-med' | 'medium' | 'med-dark' | 'dark';
type GrindKey = 'whole' | 'phin' | 'espresso' | 'v60';
type WeightKey = 250 | 500 | 1000;
type LabelTheme = 'forest' | 'obsidian' | 'ivory';

const ROAST_OPTIONS: Array<{
  id: RoastKey;
  labelVi: string;
  labelEn: string;
  agtron: string;
  bodyDelta: number;
  acidityDelta: number;
  sweetDelta: number;
}> = [
  { id: 'light-med', labelVi: 'Sáng-Vừa', labelEn: 'Light-Med', agtron: 'Agtron #64', bodyDelta: -0.4, acidityDelta: 0.45, sweetDelta: 0.2 },
  { id: 'medium', labelVi: 'Rang Vừa', labelEn: 'Medium', agtron: 'Agtron #56', bodyDelta: 0, acidityDelta: 0.1, sweetDelta: 0.3 },
  { id: 'med-dark', labelVi: 'Vừa-Đậm', labelEn: 'Med-Dark', agtron: 'Agtron #48', bodyDelta: 0.35, acidityDelta: -0.35, sweetDelta: 0.1 },
  { id: 'dark', labelVi: 'Rang Đậm', labelEn: 'Dark', agtron: 'Agtron #40', bodyDelta: 0.5, acidityDelta: -0.6, sweetDelta: -0.2 },
];

const GRIND_OPTIONS: Array<{ id: GrindKey; labelVi: string; labelEn: string }> = [
  { id: 'whole', labelVi: 'Nguyên hạt', labelEn: 'Whole Bean' },
  { id: 'phin', labelVi: 'Xay Phin', labelEn: 'Phin Grind' },
  { id: 'espresso', labelVi: 'Xay Espresso', labelEn: 'Espresso Grind' },
  { id: 'v60', labelVi: 'Xay Pour-Over', labelEn: 'V60 / Filter' },
];

const BLEND_PRESETS: Array<{
  id: string;
  labelVi: string;
  labelEn: string;
  ratios: Record<BeanBase['id'], number>;
  roast: RoastKey;
}> = [
  {
    id: 'bold-morning',
    labelVi: 'Đậm Sáng Tỉnh Táo',
    labelEn: 'Bold Morning Wakeup',
    ratios: { robusta: 60, arabica: 15, culi: 25, anaerobic: 0 },
    roast: 'med-dark',
  },
  {
    id: 'balanced-house',
    labelVi: 'Hài Hòa Hạt Dẻ',
    labelEn: 'Balanced Hazelnut',
    ratios: { robusta: 40, arabica: 40, culi: 15, anaerobic: 5 },
    roast: 'medium',
  },
  {
    id: 'aromatic-bloom',
    labelVi: 'Thơm Thanh Cầu Đất',
    labelEn: 'Highland Floral Clarity',
    ratios: { robusta: 10, arabica: 65, culi: 10, anaerobic: 15 },
    roast: 'light-med',
  },
  {
    id: 'espresso-crema',
    labelVi: 'Espresso Crema Dày',
    labelEn: 'Thick Crema Espresso',
    ratios: { robusta: 45, arabica: 35, culi: 10, anaerobic: 10 },
    roast: 'med-dark',
  },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const CustomBlendStudio: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { user, addToCart, formatPrice, showToast } = useStore();
  const [searchParams] = useSearchParams();
  const isVi = lang === 'vi';

  const [ratios, setRatios] = useState<Record<BeanBase['id'], number>>({
    robusta: 45,
    arabica: 35,
    culi: 15,
    anaerobic: 5,
  });
  const [roast, setRoast] = useState<RoastKey>('medium');
  const [grind, setGrind] = useState<GrindKey>('phin');
  const [weight, setWeight] = useState<WeightKey>(500);
  const [labelTheme, setLabelTheme] = useState<LabelTheme>('forest');
  const [blendName, setBlendName] = useState<string>('');
  const [dedication, setDedication] = useState<string>('');
  const [copiedFormula, setCopiedFormula] = useState(false);

  // Hydrate shared custom blend from URL query params if present
  useEffect(() => {
    const r = Number(searchParams.get('r'));
    const a = Number(searchParams.get('a'));
    const c = Number(searchParams.get('c'));
    const f = Number(searchParams.get('f'));
    if (
      Number.isFinite(r) &&
      Number.isFinite(a) &&
      Number.isFinite(c) &&
      Number.isFinite(f) &&
      r + a + c + f === 100
    ) {
      setRatios({ robusta: r, arabica: a, culi: c, anaerobic: f });
    }
    const roastParam = searchParams.get('roast') as RoastKey | null;
    if (roastParam && ROAST_OPTIONS.some((o) => o.id === roastParam)) {
      setRoast(roastParam);
    }
    const nameParam = searchParams.get('bname');
    if (nameParam) setBlendName(nameParam.slice(0, 36));
  }, [searchParams]);

  // Adjust one slider and proportionally rebalance the remaining beans to sum strictly to 100%
  const handleRatioChange = (targetId: BeanBase['id'], rawVal: number) => {
    const nextVal = clamp(Math.round(rawVal / 5) * 5, 0, 100);
    setRatios((prev) => {
      const others = (Object.keys(prev) as BeanBase['id'][]).filter((k) => k !== targetId);
      const remaining = 100 - nextVal;
      const otherSum = others.reduce((acc, k) => acc + prev[k], 0);
      const next: Record<BeanBase['id'], number> = { ...prev, [targetId]: nextVal };

      if (remaining === 0) {
        others.forEach((k) => {
          next[k] = 0;
        });
        return next;
      }

      if (otherSum === 0) {
        const share = Math.floor(remaining / others.length / 5) * 5;
        let allocated = 0;
        others.forEach((k, idx) => {
          const val = idx === others.length - 1 ? remaining - allocated : share;
          next[k] = val;
          allocated += val;
        });
        return next;
      }

      let allocated = 0;
      others.forEach((k, idx) => {
        if (idx === others.length - 1) {
          next[k] = Math.max(0, remaining - allocated);
        } else {
          const scaled = Math.round(((prev[k] / otherSum) * remaining) / 5) * 5;
          const bounded = Math.min(scaled, remaining - allocated);
          next[k] = bounded;
          allocated += bounded;
        }
      });
      return next;
    });
  };

  const roastMeta = useMemo(
    () => ROAST_OPTIONS.find((r) => r.id === roast) || ROAST_OPTIONS[1],
    [roast]
  );

  const computed = useMemo(() => {
    let body = 0;
    let aroma = 0;
    let sweetness = 0;
    let acidity = 0;
    let caffeinePct = 0;
    let base500 = 0;

    for (const bean of BEAN_BASES) {
      const w = ratios[bean.id] / 100;
      body += bean.body * w;
      aroma += bean.aroma * w;
      sweetness += bean.sweetness * w;
      acidity += bean.acidity * w;
      caffeinePct += bean.caffeinePct * w;
      base500 += bean.pricePer500g * w;
    }

    body = clamp(body + roastMeta.bodyDelta, 1.5, 5);
    acidity = clamp(acidity + roastMeta.acidityDelta, 1, 5);
    sweetness = clamp(sweetness + roastMeta.sweetDelta, 1.5, 5);
    aroma = clamp(aroma, 2, 5);
    const intensity = clamp((body * 0.55 + (caffeinePct / 2.4) * 5 * 0.45), 1.8, 5);

    // Custom small-batch roast craftsmanship fee included transparently
    const customCraft500 = Math.round((base500 + 25000) / 1000) * 1000;
    const weightMult = weight === 250 ? 0.56 : weight === 1000 ? 1.88 : 1;
    const priceVnd = Math.round((customCraft500 * weightMult) / 1000) * 1000;
    const priceUsd = Number((priceVnd / 25000).toFixed(2));

    // Derive top tasting notes from dominant beans
    const sortedBeans = [...BEAN_BASES]
      .filter((b) => ratios[b.id] >= 15)
      .sort((a, b) => ratios[b.id] - ratios[a.id]);
    const notesVi: string[] = [];
    const notesEn: string[] = [];
    sortedBeans.forEach((b) => {
      notesVi.push(b.notesVi[0]);
      notesEn.push(b.notesEn[0]);
      if (ratios[b.id] >= 40) {
        notesVi.push(b.notesVi[1]);
        notesEn.push(b.notesEn[1]);
      }
    });

    const formulaCode = `RC-BLD-${ratios.robusta}${ratios.arabica}${ratios.culi}${ratios.anaerobic}`;

    return {
      body,
      aroma,
      sweetness,
      acidity,
      intensity,
      caffeineMgCup: Math.round(caffeinePct * 68),
      priceVnd,
      priceUsd,
      notesVi: notesVi.slice(0, 4),
      notesEn: notesEn.slice(0, 4),
      formulaCode,
    };
  }, [ratios, roastMeta, weight]);

  const effectiveBlendName =
    blendName.trim() ||
    (user?.fullName
      ? isVi
        ? `Gu Riêng Của ${user.fullName.split(' ').slice(-1)[0]}`
        : `${user.fullName.split(' ')[0]}'s Signature Blend`
      : isVi
      ? 'ROAR Custom Reserve'
      : 'ROAR Custom Reserve');

  const grindLabel =
    GRIND_OPTIONS.find((g) => g.id === grind)?.[isVi ? 'labelVi' : 'labelEn'] || '';

  const handleAddCustomBlend = () => {
    const ratioSummary = BEAN_BASES.filter((b) => ratios[b.id] > 0)
      .map((b) => `${ratios[b.id]}% ${b.id === 'robusta' ? 'Robusta' : b.id === 'arabica' ? 'Arabica' : b.id === 'culi' ? 'Culi' : 'Anaerobic'}`)
      .join(' / ');

    addToCart({
      productId: 99000 + weight,
      slug: 'signature-reserve',
      sku: `${computed.formulaCode}-${weight}G`,
      nameVi: `Rang Riêng: ${effectiveBlendName}`,
      nameEn: `Custom Roast: ${effectiveBlendName}`,
      variantLabel: `${weight}g · ${roastMeta.labelVi} · ${grindLabel} · ${ratioSummary}`,
      unitPriceVnd: computed.priceVnd,
      unitPriceUsd: computed.priceUsd,
      quantity: 1,
      imageKey: 'product_signature_reserve',
    });
    showToast(
      t(
        `Đã thêm công thức "${effectiveBlendName}" (${weight}g) vào giỏ hàng!`,
        `Added custom blend "${effectiveBlendName}" (${weight}g) to cart!`
      )
    );
  };

  const handleShareFormula = async () => {
    const query = new URLSearchParams({
      tab: 'blend',
      r: String(ratios.robusta),
      a: String(ratios.arabica),
      c: String(ratios.culi),
      f: String(ratios.anaerobic),
      roast,
      bname: effectiveBlendName,
    });
    const url = buildCanonicalShareUrl(`${localePath('/coffee-lab')}?${query.toString()}`);
    await copyShareText(
      `${t('Thử công thức phối trộn cà phê riêng của mình tại ROAR COFFEE:', 'Try my custom ROAR COFFEE blend formula:')} "${effectiveBlendName}" — ${url}`
    );
    setCopiedFormula(true);
    showToast(t('Đã sao chép link công thức phối trộn để gửi bạn bè!', 'Copied custom blend link to share!'));
    window.setTimeout(() => setCopiedFormula(false), 2400);
  };

  const labelPalette =
    labelTheme === 'forest'
      ? { bg: 'bg-[#003D25]', text: 'text-[#F8F5EF]', accent: 'text-[#C6A667]', border: 'border-[#C6A667]/40', muted: 'text-[#F8F5EF]/70' }
      : labelTheme === 'obsidian'
      ? { bg: 'bg-[#121212]', text: 'text-[#F8F5EF]', accent: 'text-[#D4B574]', border: 'border-[#D4B574]/45', muted: 'text-[#F8F5EF]/70' }
      : { bg: 'bg-[#FAF5EB]', text: 'text-[#1C241F]', accent: 'text-[#00552B]', border: 'border-[#00552B]/25', muted: 'text-[#1C241F]/65' };

  return (
    <section className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-y lg:divide-y-0 divide-[#202020]/10 dark:divide-white/10">
        {/* LEFT: Interactive Formula Controls */}
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                {t('Xưởng Tự Phối Trộn · Rang Mẻ Nhỏ Theo Yêu Cầu', 'Custom Blend Lab · Small-Batch Bespoke Roast')}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
                {t('Tự Phối Trộn Gu Cà Phê & In Nhãn Tên Riêng', 'Craft Your Own Coffee Blend & Personal Bag Label')}
              </h2>
              <p className="text-xs sm:text-sm text-[#202020]/70 dark:text-[#F1EFEA]/75 leading-relaxed">
                {t(
                  'Kéo tỷ lệ 4 dòng hạt nền Tây Nguyên (tự cân bằng chuẩn 100%) và chọn mức rang để xem hương vị, hàm lượng caffeine và giá rang riêng theo thời gian thực.',
                  'Blend 4 Vietnam highland origins (auto-balanced to 100%) and dial your roast degree to preview live sensory balance, caffeine, and custom roast pricing.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRatios({ robusta: 45, arabica: 35, culi: 15, anaerobic: 5 });
                setRoast('medium');
              }}
              className="text-xs font-semibold text-[#202020]/65 dark:text-[#F1EFEA]/70 hover:text-[#00552B] dark:hover:text-[#C6A667] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Đặt lại', 'Reset')}</span>
            </button>
          </div>

          {/* Starter Presets */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] block">
              {t('Gợi ý công thức nhanh', 'Quick Starter Ratios')}
            </span>
            <div className="flex flex-wrap gap-2">
              {BLEND_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setRatios({ ...p.ratios });
                    setRoast(p.roast);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#202020]/12 dark:border-white/15 bg-[#FAF7F0] dark:bg-[#0E1512] hover:border-[#00552B] dark:hover:border-[#C6A667] text-xs font-medium text-[#202020] dark:text-[#F1EFEA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isVi ? p.labelVi : p.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Composition Stacked Bar + 4 Bean Sliders */}
          <div className="space-y-4 pt-2 border-t border-[#202020]/10 dark:border-white/10">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#202020] dark:text-[#F1EFEA]">
                  {t('1. Tỷ lệ phối trộn 4 dòng hạt nền', '1. Four-Origin Blend Ratio')}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#00552B] dark:text-[#C6A667]">
                  100%
                </span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex bg-[#202020]/8 dark:bg-white/10">
                {BEAN_BASES.map((b) =>
                  ratios[b.id] > 0 ? (
                    <div
                      key={b.id}
                      style={{ width: `${ratios[b.id]}%`, backgroundColor: b.barColor }}
                      className="h-full transition-all duration-150"
                    />
                  ) : null
                )}
              </div>
            </div>

            <div className="space-y-3.5">
              {BEAN_BASES.map((bean) => (
                <div key={bean.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#202020] dark:text-[#F1EFEA]">
                        {isVi ? bean.nameVi : bean.nameEn}
                      </span>
                      <span className="text-[#202020]/55 dark:text-[#F1EFEA]/60 ml-2">
                        {isVi ? bean.regionVi : bean.regionEn}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#00552B] dark:text-[#C6A667] shrink-0">
                      {ratios[bean.id]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={ratios[bean.id]}
                    onChange={(e) => handleRatioChange(bean.id, Number(e.target.value))}
                    aria-label={isVi ? bean.nameVi : bean.nameEn}
                    className="w-full accent-[#00552B] dark:accent-[#C6A667] cursor-pointer h-1.5"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Roast Level, Grind, Weight */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#202020]/10 dark:border-white/10">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
                {t('2. Mức độ rang', '2. Roast Profile')}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {ROAST_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoast(r.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      roast === r.id
                        ? 'bg-[#00552B] text-white border-[#00552B]'
                        : 'bg-[#FAF7F0] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15 text-[#202020] dark:text-[#F1EFEA]'
                    }`}
                  >
                    {isVi ? r.labelVi : r.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] block">
                {t('3. Cỡ xay & Trọng lượng', '3. Grind & Pack Weight')}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {GRIND_OPTIONS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGrind(g.id)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                      grind === g.id
                        ? 'bg-[#202020] dark:bg-[#C6A667] text-white dark:text-[#111111] border-[#202020] dark:border-[#C6A667]'
                        : 'bg-[#FAF7F0] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15 text-[#202020] dark:text-[#F1EFEA]'
                    }`}
                  >
                    {isVi ? g.labelVi : g.labelEn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Personalization Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#202020]/10 dark:border-white/10">
            <div>
              <label className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] mb-1.5">
                {t('4. Tên in trên nhãn túi cà phê', '4. Custom Name on Bag Label')}
              </label>
              <input
                type="text"
                maxLength={34}
                value={blendName}
                onChange={(e) => setBlendName(e.target.value)}
                placeholder={t('VD: Gu Sáng Của Minh', 'e.g., Minh Morning Reserve')}
                className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#FAF7F0] dark:bg-[#0E1512] text-sm text-[#202020] dark:text-[#F1EFEA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] mb-1.5">
                {t('5. Lời nhắn / Ghi chú trên nhãn (tùy chọn)', '5. Label Tagline (optional)')}
              </label>
              <input
                type="text"
                maxLength={48}
                value={dedication}
                onChange={(e) => setDedication(e.target.value)}
                placeholder={t('VD: Rang mộc cho những buổi sáng tập trung', 'e.g., Clean roasted for focused mornings')}
                className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#FAF7F0] dark:bg-[#0E1512] text-sm text-[#202020] dark:text-[#F1EFEA]"
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Live Label Mockup + Sensory Forecast + Checkout */}
        <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FAF7F0]/65 dark:bg-[#0E1512]/55 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Label Theme Selector */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                {t('Xem trước nhãn túi in tên riêng', 'Live Custom Bag Label')}
              </span>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#202020]/8 dark:bg-white/10">
                {(['forest', 'obsidian', 'ivory'] as const).map((th) => (
                  <button
                    key={th}
                    type="button"
                    onClick={() => setLabelTheme(th)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      labelTheme === th
                        ? 'bg-white dark:bg-[#16221C] text-[#00552B] dark:text-[#C6A667]'
                        : 'text-[#202020]/65 dark:text-[#F1EFEA]/70'
                    }`}
                  >
                    {th === 'forest' ? t('Xanh', 'Forest') : th === 'obsidian' ? t('Đen', 'Black') : t('Kem', 'Ivory')}
                  </button>
                ))}
              </div>
            </div>

            {/* Bespoke Coffee Bag Label Preview */}
            <div className={`rounded-xl border ${labelPalette.border} ${labelPalette.bg} ${labelPalette.text} p-5 space-y-4`}>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className={`font-bold ${labelPalette.accent}`}>ROAR COFFEE® · BESPOKE LOT</span>
                <span className={labelPalette.muted}>{computed.formulaCode}</span>
              </div>

              <div className="space-y-1 py-2 border-y border-current/12">
                <p className={`text-[11px] ${labelPalette.muted}`}>
                  {isVi ? roastMeta.labelVi : roastMeta.labelEn} · {roastMeta.agtron} · {grindLabel}
                </p>
                <h3 className="font-serif text-2xl font-bold leading-snug break-words">
                  {effectiveBlendName}
                </h3>
                {dedication.trim() && (
                  <p className={`text-xs italic ${labelPalette.muted}`}>“{dedication.trim()}”</p>
                )}
              </div>

              <div className="space-y-1.5">
                <p className={`text-xs font-semibold ${labelPalette.accent}`}>
                  {(isVi ? computed.notesVi : computed.notesEn).join(' · ')}
                </p>
                <p className={`text-[11px] font-mono tabular-nums ${labelPalette.muted}`}>
                  {BEAN_BASES.filter((b) => ratios[b.id] > 0)
                    .map((b) => `${ratios[b.id]}% ${b.id === 'robusta' ? 'Robusta' : b.id === 'arabica' ? 'Arabica' : b.id === 'culi' ? 'Culi' : 'Anaerobic'}`)
                    .join(' · ')}
                </p>
              </div>

              <div className={`flex items-center justify-between text-[11px] font-mono tabular-nums pt-2 border-t border-current/12 ${labelPalette.muted}`}>
                <span>NET WT {weight}g</span>
                <span>~{computed.caffeineMgCup}mg CAFFEINE / CUP</span>
              </div>
            </div>

            {/* Live 5-Axis Sensory Forecast */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                {t('Dự báo cảm quan ly cà phê sau rang', 'Live Sensory Cup Forecast')}
              </h4>
              {[
                { label: t('Độ đậm (Body)', 'Body'), val: computed.body },
                { label: t('Hương thơm (Aroma)', 'Aroma'), val: computed.aroma },
                { label: t('Hậu ngọt (Sweetness)', 'Sweetness'), val: computed.sweetness },
                { label: t('Chua thanh (Acidity)', 'Acidity'), val: computed.acidity },
                { label: t('Độ tỉnh táo (Intensity)', 'Intensity'), val: computed.intensity },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-5 text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80 truncate">
                    {row.label}
                  </span>
                  <div className="col-span-5 h-1.5 rounded-full bg-[#202020]/10 dark:bg-white/12 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#00552B] dark:bg-[#C6A667] transition-all duration-150"
                      style={{ width: `${(row.val / 5) * 100}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono text-xs font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                    {row.val.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Weight Switcher + Price + Actions */}
          <div className="space-y-3 pt-4 border-t border-[#202020]/10 dark:border-white/10">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#202020]/6 dark:bg-white/8">
                {([250, 500, 1000] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeight(w)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                      weight === w
                        ? 'bg-[#00552B] text-white'
                        : 'text-[#202020]/75 dark:text-[#F1EFEA]/75'
                    }`}
                  >
                    {w >= 1000 ? '1kg' : `${w}g`}
                  </button>
                ))}
              </div>
              <div className="text-right">
                <p className="text-xl font-bold font-mono tabular-nums text-[#00552B] dark:text-[#C6A667]">
                  {formatPrice(computed.priceVnd, computed.priceUsd)}
                </p>
                <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/65">
                  {t('Đã gồm rang riêng & in nhãn tên bạn', 'Includes custom roast & printed name label')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddCustomBlend}
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>{t('Đặt rang riêng · Thêm vào giỏ', 'Order Custom Roast')}</span>
              </button>
              <button
                type="button"
                onClick={handleShareFormula}
                className="px-3.5 py-2.5 rounded-lg border border-[#202020]/15 dark:border-white/15 hover:border-[#00552B] dark:hover:border-[#C6A667] text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                {copiedFormula ? <Check className="w-3.5 h-3.5 text-[#00552B]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedFormula ? t('Đã chép', 'Copied') : t('Chia sẻ', 'Share')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
