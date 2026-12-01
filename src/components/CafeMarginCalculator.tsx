import React, { useMemo, useState } from 'react';
import { Calculator, Coffee, FileText, PackageCheck, ShoppingBag, TrendingUp } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { resolveVolumeTier } from '../lib/pricing';
import { formatVndNumber } from '../lib/currencyFormat';
import { printCafeProfitPlan } from '../lib/printDocuments';
import { VndInput } from './VndInput';
import { B2BInquiryModal } from './B2BInquiryModal';

interface CafeMarginCalculatorProps {
  product?: Product;
  products?: Product[];
}

function parseWeightGrams(label?: string): number | null {
  if (!label) return null;
  const kgMatch = label.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  if (kgMatch) return Math.round(parseFloat(kgMatch[1].replace(',', '.')) * 1000);
  const gMatch = label.match(/(\d+(?:[.,]\d+)?)\s*g\b/i);
  if (gMatch) return Math.round(parseFloat(gMatch[1].replace(',', '.')));
  return null;
}

function estimateRetailPerKgPricing(p: Product, monthlyKg: number) {
  const variants = Array.isArray(p.variants) ? p.variants : [];
  // Prefer explicit 1kg variant if available
  const oneKgVariant = variants.find((v) => parseWeightGrams(v.label) === 1000);
  let base1KgVnd = oneKgVariant ? oneKgVariant.priceVnd : 0;
  let base1KgUsd = oneKgVariant ? oneKgVariant.priceUsd : 0;
  let packNoteVi = 'Quy đổi từ túi 1kg';
  let packNoteEn = 'Based on 1kg pack';

  if (!base1KgVnd) {
    // Pick largest weighted variant (e.g., 500g or 250g) for fairest bulk conversion
    const weighted = variants
      .map((v) => ({ v, grams: parseWeightGrams(v.label) }))
      .filter((x): x is { v: (typeof variants)[number]; grams: number } => Boolean(x.grams && x.grams > 0))
      .sort((a, b) => b.grams - a.grams);

    if (weighted.length > 0) {
      const best = weighted[0];
      const mult = 1000 / best.grams;
      base1KgVnd = Math.round(best.v.priceVnd * mult);
      base1KgUsd = Number((best.v.priceUsd * mult).toFixed(2));
      packNoteVi = `Quy đổi từ gói ${best.grams}g`;
      packNoteEn = `Scaled from ${best.grams}g pack`;
    } else {
      // Fallback for roasted packs priced per 250g default if no variant weight specified
      const isRetailPack = p.category === 'roasted' || String(p.category) === 'signature_reserve';
      const fallbackGrams = isRetailPack && p.price_vnd < 280000 ? 250 : 1000;
      const mult = 1000 / fallbackGrams;
      base1KgVnd = Math.round(p.price_vnd * mult);
      base1KgUsd = Number((p.price_usd * mult).toFixed(2));
      packNoteVi = fallbackGrams === 1000 ? 'Giá chuẩn 1kg' : `Quy đổi từ gói ${fallbackGrams}g`;
      packNoteEn = fallbackGrams === 1000 ? 'Standard 1kg rate' : `Scaled from ${fallbackGrams}g pack`;
    }
  }

  // Apply transparent HORECA wholesale bracket estimates for retail roasted lines
  let discountPct = 0;
  let labelVi = `Giá lẻ quy đổi (${packNoteVi})`;
  let labelEn = `Retail rate (${packNoteEn})`;
  if (monthlyKg >= 100) {
    discountPct = 22;
    labelVi = 'Ước tính sỉ HORECA ≥100kg (-22%)';
    labelEn = 'Est. HORECA ≥100kg (-22%)';
  } else if (monthlyKg >= 50) {
    discountPct = 18;
    labelVi = 'Ước tính sỉ HORECA 50–99kg (-18%)';
    labelEn = 'Est. HORECA 50–99kg (-18%)';
  } else if (monthlyKg >= 20) {
    discountPct = 14;
    labelVi = 'Ước tính sỉ quán 20–49kg (-14%)';
    labelEn = 'Est. Café 20–49kg (-14%)';
  } else if (monthlyKg >= 5) {
    discountPct = 8;
    labelVi = 'Ước tính sỉ quán 5–19kg (-8%)';
    labelEn = 'Est. Café 5–19kg (-8%)';
  }

  const priceVnd = Math.round((base1KgVnd * (100 - discountPct)) / 100);
  const priceUsd = Number(((base1KgUsd * (100 - discountPct)) / 100).toFixed(2));
  return { priceVnd, priceUsd, labelVi, labelEn, discountPct, packNoteVi, packNoteEn };
}

export const CafeMarginCalculator: React.FC<CafeMarginCalculatorProps> = ({ product, products = [] }) => {
  const { lang, t } = useI18n();
  const { addToCart, formatPrice, showToast, settings } = useStore();

  const roastedBeanCatalog = useMemo(() => {
    if (product) return [product];
    return products.filter(
      (p) =>
        p.status === 'active' &&
        (p.category === 'roasted_beans' ||
          p.category === 'roasted' ||
          String(p.category) === 'signature_reserve' ||
          (p.pricing_tiers && p.pricing_tiers.length > 0))
    );
  }, [product, products]);

  const wholesaleBeanItems = useMemo(
    () => roastedBeanCatalog.filter((p) => p.category === 'roasted_beans' || (p.pricing_tiers && p.pricing_tiers.length > 0)),
    [roastedBeanCatalog]
  );

  const retailRoastedItems = useMemo(
    () => roastedBeanCatalog.filter((p) => p.category !== 'roasted_beans' && !(p.pricing_tiers && p.pricing_tiers.length > 0)),
    [roastedBeanCatalog]
  );

  const [selectedSlug, setSelectedSlug] = useState<string>(
    product?.slug || roastedBeanCatalog[0]?.slug || ''
  );

  const activeProduct = useMemo(() => {
    if (product) return product;
    return roastedBeanCatalog.find((p) => p.slug === selectedSlug) || roastedBeanCatalog[0] || null;
  }, [product, roastedBeanCatalog, selectedSlug]);

  const [cafeName, setCafeName] = useState('');
  const [cupsPerDay, setCupsPerDay] = useState(80);
  const [doseG, setDoseG] = useState(20);
  const [menuPriceVnd, setMenuPriceVnd] = useState(32000);
  const [extraCostPerCupVnd, setExtraCostPerCupVnd] = useState(5500);
  const [monthlyFixedCostVnd, setMonthlyFixedCostVnd] = useState(18000000);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  if (!activeProduct) return null;

  const monthlyKg = Math.max(1, Math.ceil((cupsPerDay * doseG * 30) / 1000));
  const tiers = activeProduct.pricing_tiers || [];
  const resolvedTier = tiers.length > 0 ? resolveVolumeTier(tiers, monthlyKg) : null;
  const retailEstimate = resolvedTier ? null : estimateRetailPerKgPricing(activeProduct, monthlyKg);
  const pricePerKgVnd = resolvedTier ? resolvedTier.priceVnd : retailEstimate!.priceVnd;
  const pricePerKgUsd = resolvedTier ? resolvedTier.priceUsd : retailEstimate!.priceUsd;
  const activeTierLabelVi = resolvedTier ? resolvedTier.labelVi : retailEstimate!.labelVi;
  const activeTierLabelEn = resolvedTier ? resolvedTier.labelEn : retailEstimate!.labelEn;

  const beanCostPerCupVnd = Math.round((pricePerKgVnd / 1000) * doseG);
  const totalCogsPerCupVnd = beanCostPerCupVnd + extraCostPerCupVnd;
  const grossMarginPerCupVnd = Math.max(0, menuPriceVnd - totalCogsPerCupVnd);
  const monthlyCups = cupsPerDay * 30;
  const monthlyRevenueVnd = monthlyCups * menuPriceVnd;
  const monthlyBeanSpendVnd = monthlyKg * pricePerKgVnd;
  const monthlyExtraSpendVnd = monthlyCups * extraCostPerCupVnd;
  const monthlyGrossMarginVnd = Math.max(0, monthlyRevenueVnd - monthlyBeanSpendVnd - monthlyExtraSpendVnd);
  const monthlyNetProfitVnd = monthlyRevenueVnd - monthlyBeanSpendVnd - monthlyExtraSpendVnd - monthlyFixedCostVnd;
  const breakEvenCupsPerDay =
    grossMarginPerCupVnd > 0 ? Math.ceil(monthlyFixedCostVnd / (grossMarginPerCupVnd * 30)) : 0;
  const beanCostPct = menuPriceVnd > 0 ? ((beanCostPerCupVnd / menuPriceVnd) * 100).toFixed(1) : '0';

  const handleAddMonthlyKg = () => {
    addToCart({
      productId: activeProduct.id,
      slug: activeProduct.slug,
      sku: activeProduct.sku,
      nameVi: activeProduct.name_vi,
      nameEn: activeProduct.name_en,
      variantLabel: resolvedTier
        ? `${monthlyKg} kg · ${resolvedTier.labelVi}`
        : `${monthlyKg} kg · ${activeTierLabelVi}`,
      unitPriceVnd: pricePerKgVnd,
      unitPriceUsd: pricePerKgUsd,
      quantity: monthlyKg,
      imageKey: activeProduct.image_key,
      unit: 'kg',
      pricingTiers: tiers.length > 0 ? tiers : undefined,
    });
    showToast(
      t(
        `Đã thêm ${monthlyKg} kg (${formatPrice(monthlyBeanSpendVnd)}) vào giỏ hàng`,
        `Added ${monthlyKg} kg batch to cart`
      )
    );
  };

  const handleExportPdf = () => {
    const ok = printCafeProfitPlan(
      {
        cafeName,
        productName: lang === 'vi' ? activeProduct.name_vi : activeProduct.name_en,
        sku: activeProduct.sku,
        tierLabel: lang === 'vi' ? activeTierLabelVi : activeTierLabelEn,
        pricePerKgVnd,
        cupsPerDay,
        doseG,
        menuPriceVnd,
        extraCostPerCupVnd,
        monthlyFixedCostVnd,
        monthlyKg,
        beanCostPerCupVnd,
        monthlyRevenueVnd,
        monthlyBeanSpendVnd,
        monthlyExtraSpendVnd,
        monthlyNetProfitVnd,
        breakEvenCupsPerDay,
        settings,
      },
      lang
    );
    if (ok) {
      showToast(
        t('Đã mở bản PDF Dự Toán Lợi Nhuận Quán — chọn Lưu PDF hoặc Tải HTML.', 'Opened Café Profit Plan PDF preview.')
      );
    }
  };

  return (
    <section className="bg-white dark:bg-[#16221C] rounded-xl border border-[#202020]/10 dark:border-[#C6A667]/25 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#202020]/10 dark:border-white/10 pb-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1">
            <Calculator className="w-3 h-3" />
            <span>{t('Chủ Quán & HORECA', 'HORECA Simulator')}</span>
          </span>
          <h3 className="text-sm sm:text-base font-bold text-[#202020] dark:text-[#F1EFEA] truncate">
            {t('Ước Tính Cost Ly, Hòa Vốn & PDF Dự Toán', 'Cup COGS, Break-Even & PDF Plan')}
          </h3>
        </div>
        <span className="font-mono text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums shrink-0">
          {lang === 'vi' ? activeTierLabelVi : activeTierLabelEn}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Controls (Compact Left) */}
        <div className="lg:col-span-6 space-y-2.5">
          <div className={`grid grid-cols-1 ${!product && roastedBeanCatalog.length > 1 ? 'sm:grid-cols-2' : ''} gap-2`}>
            {!product && roastedBeanCatalog.length > 1 && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#202020]/70 dark:text-[#F1EFEA]/70 block">
                  {t('Dòng hạt rang / rang xay:', 'Roasted Coffee SKU:')}
                </label>
                <select
                  value={activeProduct.slug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="w-full bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]"
                >
                  {wholesaleBeanItems.length > 0 && (
                    <optgroup label={t('Hạt Rang Sỉ HORECA · S18 (5 Mức Kg)', 'HORECA Wholesale Beans · S18')}>
                      {wholesaleBeanItems.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {lang === 'vi' ? p.name_vi : p.name_en} ({p.sku})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {retailRoastedItems.length > 0 && (
                    <optgroup label={t('Rang Xay · 8 Linh Vật & Reserve', 'Roasted · 8 Mascots & Reserve')}>
                      {retailRoastedItems.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {lang === 'vi' ? p.name_vi : p.name_en} ({p.sku})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#202020]/70 dark:text-[#F1EFEA]/70 block">
                {t('Tên quán (in trên PDF):', 'Café Name (on PDF):')}
              </label>
              <input
                type="text"
                value={cafeName}
                onChange={(e) => setCafeName(e.target.value)}
                placeholder={t('VD: Tiệm Cà Phê Mộc — Q1', 'e.g., Moc Specialty Coffee')}
                className="w-full bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-[#202020] dark:text-[#F1EFEA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="flex items-center justify-between text-[11px] font-semibold">
                <span>{t('Sản lượng / ngày', 'Cups / Day')}</span>
                <span className="font-mono font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                  {cupsPerDay} {t('ly', 'cups')}
                </span>
              </span>
              <input
                type="range"
                min={20}
                max={500}
                step={10}
                value={cupsPerDay}
                onChange={(e) => setCupsPerDay(Number(e.target.value))}
                className="w-full h-1.5 accent-[#00552B] dark:accent-[#C6A667] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex items-center justify-between text-[11px] font-semibold">
                <span>{t('Giá bán / ly', 'Avg. Menu Price')}</span>
                <span className="font-mono font-bold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                  {formatPrice(menuPriceVnd)}
                </span>
              </span>
              <input
                type="range"
                min={18000}
                max={75000}
                step={1000}
                value={menuPriceVnd}
                onChange={(e) => setMenuPriceVnd(Number(e.target.value))}
                className="w-full h-1.5 accent-[#00552B] dark:accent-[#C6A667] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#202020]/75 dark:text-[#F1EFEA]/75">
              {t('Định lượng / ly:', 'Dose / Cup:')}
            </span>
            <div className="flex flex-wrap gap-1">
              {[16, 18, 20, 22, 25].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDoseG(g)}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] font-semibold border cursor-pointer transition-colors ${
                    doseG === g
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-[#F8F5EF] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15'
                  }`}
                >
                  {g}g
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-0.5">
              <span className="text-[10.5px] font-semibold text-[#202020]/70 dark:text-[#F1EFEA]/70 block truncate">
                {t('Vật tư phụ / ly (ly, đá, sữa)', 'Extra / Cup (cup/ice/milk)')}
              </span>
              <VndInput
                value={extraCostPerCupVnd}
                onValueChange={(v) => setExtraCostPerCupVnd(v ?? 0)}
                className="w-full bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block space-y-0.5">
              <span className="text-[10.5px] font-semibold text-[#202020]/70 dark:text-[#F1EFEA]/70 block truncate">
                {t('Chi phí cố định / tháng (VNĐ)', 'Fixed Monthly Cost (VND)')}
              </span>
              <VndInput
                value={monthlyFixedCostVnd}
                onValueChange={(v) => setMonthlyFixedCostVnd(v ?? 0)}
                className="w-full bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono"
              />
            </label>
          </div>
        </div>

        {/* Live Output Cards (Compact Right) */}
        <div className="lg:col-span-6 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 p-2.5">
              <span className="text-[10.5px] text-[#202020]/65 dark:text-[#F1EFEA]/65 block">
                {t('Nhu cầu hạt / tháng', 'Monthly Volume')}
              </span>
              <div className="flex items-baseline justify-between gap-1 mt-0.5">
                <span className="text-lg font-bold font-mono text-[#00552B] dark:text-[#C6A667] tabular-nums">
                  {monthlyKg} kg
                </span>
                <span className="text-[10px] font-mono text-[#202020]/60 dark:text-[#F1EFEA]/60 tabular-nums">
                  {formatPrice(pricePerKgVnd, pricePerKgUsd)}/kg
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 p-2.5">
              <span className="text-[10.5px] text-[#202020]/65 dark:text-[#F1EFEA]/65 flex items-center gap-1">
                <Coffee className="w-3 h-3 text-[#00552B] dark:text-[#C6A667]" />
                {t('Cost hạt / 1 ly', 'Bean COGS / Cup')}
              </span>
              <div className="flex items-baseline justify-between gap-1 mt-0.5 flex-wrap">
                <span className="text-lg font-bold font-mono text-[#202020] dark:text-[#F1EFEA] tabular-nums">
                  {formatPrice(beanCostPerCupVnd)}
                </span>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-[#C6A667] tabular-nums">
                  ≈{beanCostPct}% · HV {breakEvenCupsPerDay} ly/d
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#003D25] text-white p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] uppercase tracking-wider text-[#C6A667] font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {t('Lợi nhuận ròng / tháng', 'Est. Net Profit / Mo')}
                </span>
                <div className="flex items-baseline gap-2 flex-wrap mt-0.5">
                  <span
                    className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${
                      monthlyNetProfitVnd < 0 ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {formatPrice(monthlyNetProfitVnd)}
                  </span>
                  <span className="text-[10.5px] text-white/75 font-mono tabular-nums">
                    {formatVndNumber(monthlyCups)} {t('ly', 'cups')} · {t('Lãi gộp:', 'Gross:')} {formatPrice(monthlyGrossMarginVnd)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddMonthlyKg}
                className="px-3 py-1.5 rounded-lg bg-[#C6A667] hover:bg-[#d7b97b] text-[#111111] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{t(`Đặt ${monthlyKg} kg ngay`, `Order ${monthlyKg} kg`)}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-white/15 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportPdf}
                className="px-2.5 py-1.5 rounded-md bg-white/12 hover:bg-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <FileText className="w-3 h-3 text-[#C6A667]" />
                <span>{t('Xuất PDF Dự Toán', 'Export PDF Plan')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSampleModalOpen(true)}
                className="px-2.5 py-1.5 rounded-md border border-[#C6A667]/60 hover:bg-[#C6A667]/15 text-[#F8F5EF] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <PackageCheck className="w-3 h-3 text-[#C6A667]" />
                <span>{t('Sample Test 3 gu miễn phí', 'Free 3-Gu Sample Kit')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <B2BInquiryModal
        open={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
        defaultType="sample_request"
        productSku={activeProduct.sku}
        productTitle={
          lang === 'vi'
            ? `Bộ Sample Test 3 gu cho quán ${cafeName ? `(${cafeName})` : ''} — tham chiếu ${activeProduct.name_vi} (${monthlyKg}kg/tháng)`
            : `Free 3-Profile Sample Kit ${cafeName ? `(${cafeName})` : ''} — ref ${activeProduct.name_en} (${monthlyKg}kg/mo)`
        }
      />
    </section>
  );
};
