import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale, ShoppingBag, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { type Product, useStore } from '../context/StoreContext';
import { useCompareProducts } from '../lib/compareStore';
import { MediaImage } from './MediaImage';

function deriveSensoryScores(p: Product) {
  const text = `${p.name_vi} ${p.coffee_type} ${p.roast_profile_vi} ${p.tasting_notes_vi} ${p.processing_method}`.toLowerCase();
  const isRobusta = text.includes('robusta') || text.includes('culi') || text.includes('phin') || text.includes('đậm');
  const isArabica = text.includes('arabica') || text.includes('cầu đất') || text.includes('sơn la') || text.includes('hoa');
  const isHoney = text.includes('honey') || text.includes('mật ong') || text.includes('natural');
  const isDark = text.includes('dark') || text.includes('đậm');

  return {
    body: isRobusta ? (isDark ? 94 : 88) : isArabica ? 64 : 78,
    aroma: isArabica ? 92 : isHoney ? 86 : 80,
    acidity: isArabica ? 82 : isRobusta ? 32 : 54,
    sweetness: isHoney ? 90 : isArabica ? 84 : 74,
  };
}

function estimateCostPerCupVnd(p: Product): number | null {
  if (p.category === 'pepper' || p.sub_category === 'Gift Voucher') return null;
  if (p.category === 'roasted_beans' || (p.pricing_tiers && p.pricing_tiers.length > 0)) {
    return Math.round((p.price_vnd / 1000) * 20);
  }
  const firstVar = p.variants?.[0];
  const label = (firstVar?.label || '').toLowerCase();
  const basePrice = firstVar?.priceVnd || p.price_vnd;
  if (label.includes('1kg') || label.includes('1000g')) return Math.round((basePrice / 1000) * 20);
  if (label.includes('500g')) return Math.round((basePrice / 500) * 20);
  if (label.includes('250g')) return Math.round((basePrice / 250) * 20);
  if (p.category === 'instant') return Math.round(basePrice / 16);
  return Math.round((basePrice / 250) * 20);
}

export const CoffeeCompareButton: React.FC<{ product: Product; compact?: boolean }> = ({ product, compact = false }) => {
  const { t } = useI18n();
  const { showToast } = useStore();
  const { isCompared, toggle } = useCompareProducts();
  const active = isCompared(product.slug);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggle(product);
    if (res.full) {
      showToast(t('Bạn chỉ có thể so sánh tối đa 3 sản phẩm cùng lúc.', 'You can compare up to 3 products at once.'));
    } else if (res.added) {
      showToast(t('Đã thêm vào bảng so sánh cà phê.', 'Added to coffee comparison.'));
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      title={t('So sánh sản phẩm', 'Compare product')}
      className={`inline-flex items-center justify-center gap-1 rounded border text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
        compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
      } ${
        active
          ? 'bg-[#00552B] text-white border-[#00552B]'
          : 'bg-white/90 dark:bg-[#0E1512]/90 text-[#202020]/75 dark:text-[#F1EFEA]/80 border-[#202020]/15 dark:border-white/15 hover:border-[#00552B] dark:hover:border-[#C6A667]'
      }`}
    >
      <Scale className="w-3.5 h-3.5 shrink-0" />
      <span>{active ? t('Đang so sánh', 'Comparing') : t('So sánh', 'Compare')}</span>
    </button>
  );
};

export const CoffeeCompareDock: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { addToCart, formatPrice, showToast } = useStore();
  const { items, maxItems, remove, clear } = useCompareProducts();
  const [modalOpen, setModalOpen] = useState(false);

  if (items.length === 0) return null;

  const handleQuickAdd = (p: Product) => {
    const firstVar = p.variants?.[0];
    const tiers = p.pricing_tiers || [];
    const isKg = tiers.length > 0 || p.category === 'roasted_beans';
    addToCart({
      productId: p.id,
      slug: p.slug,
      sku: p.sku,
      nameVi: p.name_vi,
      nameEn: p.name_en,
      variantLabel: isKg ? '1 kg' : firstVar?.label || 'Standard',
      unitPriceVnd: isKg ? tiers[0]?.priceVnd || p.price_vnd : firstVar?.priceVnd || p.price_vnd,
      unitPriceUsd: isKg ? tiers[0]?.priceUsd || p.price_usd : firstVar?.priceUsd || p.price_usd,
      quantity: 1,
      imageKey: p.image_key,
      unit: isKg ? 'kg' : 'unit',
      pricingTiers: isKg ? tiers : undefined,
    });
    showToast(t(`Đã thêm ${p.name_vi} vào giỏ hàng`, `Added ${p.name_en} to cart`));
  };

  return (
    <>
      {/* Floating Compare Dock */}
      <div className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl bg-[#101A15] text-[#F8F5EF] border border-[#C6A667]/45 rounded-xl shadow-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-x-auto">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#C6A667] shrink-0">
            <Scale className="w-4 h-4" />
            <span className="font-mono tabular-nums">
              {items.length}/{maxItems}
            </span>
          </div>
          {items.map((p) => (
            <div
              key={p.slug}
              className="flex items-center gap-1.5 bg-white/10 rounded-lg pl-1 pr-2 py-1 shrink-0 max-w-[165px]"
            >
              <div className="w-6 h-6 rounded overflow-hidden shrink-0 bg-black/30">
                <MediaImage imageKey={p.image_key} alt={p.name_vi} className="w-full h-full object-cover" />
              </div>
              <span className="text-[11px] font-medium truncate">
                {lang === 'vi' ? p.name_vi : p.name_en}
              </span>
              <button
                type="button"
                onClick={() => remove(p.slug)}
                aria-label={t('Bỏ khỏi so sánh', 'Remove from compare')}
                className="text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clear}
            className="text-[11px] text-white/65 hover:text-white px-2 py-1.5 cursor-pointer"
          >
            {t('Xóa hết', 'Clear')}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#C6A667] hover:bg-[#d7b97b] text-[#111111] text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {t('So sánh ngay', 'Compare Now')}
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#141E19] text-[#202020] dark:text-[#F1EFEA] w-full max-w-5xl max-h-[90vh] rounded-2xl border border-[#202020]/15 dark:border-[#C6A667]/30 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#202020]/10 dark:border-white/10">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667] font-semibold">
                  ROAR COFFEE® · {t('SO SÁNH TRỰC QUAN', 'SIDE-BY-SIDE COMPARE')}
                </p>
                <h2 className="text-lg font-bold">
                  {t('Đối Chiếu Hương Vị, Mức Rang & Chi Phí / Ly', 'Compare Flavor Profile, Roast & Cost per Cup')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-[#202020]/15 dark:border-white/15 flex items-center justify-center hover:bg-[#F8F5EF] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto p-5">
              <div
                className="grid gap-4"
                style={{ gridTemplateColumns: `repeat(${items.length}, minmax(230px, 1fr))` }}
              >
                {items.map((p) => {
                  const sensory = deriveSensoryScores(p);
                  const costCup = estimateCostPerCupVnd(p);
                  return (
                    <div
                      key={p.slug}
                      className="rounded-xl border border-[#202020]/10 dark:border-white/10 bg-[#F8F5EF] dark:bg-[#0E1512] p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#00552B] dark:text-[#C6A667]">
                            {p.sku}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              remove(p.slug);
                              if (items.length <= 1) setModalOpen(false);
                            }}
                            className="text-[#202020]/45 dark:text-white/45 hover:text-red-600 cursor-pointer"
                            title={t('Bỏ sản phẩm', 'Remove')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <Link
                          to={localePath(`/product/${p.slug}`)}
                          onClick={() => setModalOpen(false)}
                          className="block aspect-[4/3] rounded-lg overflow-hidden bg-white dark:bg-[#16221C]"
                        >
                          <MediaImage
                            imageKey={p.image_key}
                            alt={lang === 'vi' ? p.name_vi : p.name_en}
                            className="w-full h-full object-cover"
                          />
                        </Link>

                        <div>
                          <Link
                            to={localePath(`/product/${p.slug}`)}
                            onClick={() => setModalOpen(false)}
                            className="font-bold text-sm hover:text-[#00552B] dark:hover:text-[#C6A667] line-clamp-2"
                          >
                            {lang === 'vi' ? p.name_vi : p.name_en}
                          </Link>
                          <p className="font-mono font-bold text-base text-[#00552B] dark:text-[#C6A667] mt-1 tabular-nums">
                            {formatPrice(p.price_vnd, p.price_usd)}
                            {p.category === 'roasted_beans' && <span className="text-xs font-normal">/kg</span>}
                          </p>
                          {costCup !== null && (
                            <p className="text-[11px] font-mono text-[#202020]/65 dark:text-[#F1EFEA]/65 tabular-nums">
                              ≈ {formatPrice(costCup)} / {t('ly (20g)', 'cup (20g)')}
                            </p>
                          )}
                        </div>

                        {/* Sensory Bars */}
                        <div className="space-y-2 pt-2 border-t border-[#202020]/10 dark:border-white/10">
                          {[
                            { label: t('Độ đậm (Body)', 'Body'), val: sensory.body },
                            { label: t('Hương thơm', 'Aroma'), val: sensory.aroma },
                            { label: t('Độ chua thanh', 'Acidity'), val: sensory.acidity },
                            { label: t('Hậu vị ngọt', 'Sweetness'), val: sensory.sweetness },
                          ].map((m) => (
                            <div key={m.label} className="space-y-0.5">
                              <div className="flex justify-between text-[11px]">
                                <span className="opacity-70">{m.label}</span>
                                <span className="font-mono font-bold tabular-nums">{m.val}/100</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#202020]/10 dark:bg-white/10 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#00552B] dark:bg-[#C6A667]"
                                  style={{ width: `${m.val}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Key Specs */}
                        <dl className="space-y-1.5 pt-2 border-t border-[#202020]/10 dark:border-white/10 text-xs">
                          <div className="flex justify-between gap-2">
                            <dt className="opacity-60">{t('Dòng hạt', 'Type')}</dt>
                            <dd className="font-medium text-right">{p.coffee_type || 'Specialty Blend'}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="opacity-60">{t('Vùng trồng', 'Origin')}</dt>
                            <dd className="font-medium text-right">{p.origin_region || 'Tây Nguyên'}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="opacity-60">{t('Mức rang', 'Roast')}</dt>
                            <dd className="font-medium text-right line-clamp-1">
                              {lang === 'vi' ? p.roast_profile_vi || 'Rang vừa-đậm' : p.roast_profile_en || 'Medium-Dark'}
                            </dd>
                          </div>
                          <div>
                            <dt className="opacity-60 mb-0.5">{t('Nốt hương', 'Tasting Notes')}</dt>
                            <dd className="font-medium text-[#00552B] dark:text-[#C6A667]">
                              {lang === 'vi' ? p.tasting_notes_vi || 'Socola đen, caramel' : p.tasting_notes_en || 'Dark chocolate, caramel'}
                            </dd>
                          </div>
                          {p.brewing_methods && p.brewing_methods.length > 0 && (
                            <div>
                              <dt className="opacity-60 mb-0.5">{t('Cách pha hợp nhất', 'Best Brewing')}</dt>
                              <dd className="font-medium">{p.brewing_methods.slice(0, 3).join(' · ')}</dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-[#202020]/10 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(p)}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{t('Thêm vào giỏ', 'Add to Cart')}</span>
                        </button>
                        <Link
                          to={localePath(`/product/${p.slug}`)}
                          onClick={() => setModalOpen(false)}
                          className="py-2 px-3 rounded-lg border border-[#202020]/15 dark:border-white/15 text-xs font-semibold hover:bg-white dark:hover:bg-white/10 whitespace-nowrap"
                        >
                          {t('Chi tiết', 'Details')}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
