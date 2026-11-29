import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Flame, SlidersHorizontal, Thermometer } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  ROASTED_GUIDELINE_PROFILES,
  type FlavorFamilyKey,
  type RoastedGuidelineProfile,
} from '../lib/dossiers/roastedGuidelineTasting';

interface RoastedCatalogGuideSectionProps {
  compact?: boolean;
}

const ROAST_SEGMENTS = [
  { level: 1, color: '#C79A63' },
  { level: 2, color: '#A97442' },
  { level: 3, color: '#86512B' },
  { level: 4, color: '#5C3218' },
  { level: 5, color: '#361C0E' },
];

export const RoastedCatalogGuideSection: React.FC<RoastedCatalogGuideSectionProps> = ({
  compact = false,
}) => {
  const { lang, t, localePath } = useI18n();
  const isVi = lang === 'vi';
  const sectionRef = useRef<HTMLElement | null>(null);

  const [viewMode, setViewMode] = useState<'tasting' | 'guideline'>('tasting');
  const [familyFilter, setFamilyFilter] = useState<'all' | FlavorFamilyKey>('all');
  const [selectedSlug, setSelectedSlug] = useState<string>(ROASTED_GUIDELINE_PROFILES[0].slug);
  const [activeMethodIdx, setActiveMethodIdx] = useState<number>(0);
  const [servings, setServings] = useState<1 | 2 | 4>(1);

  const filteredProfiles = useMemo(() => {
    if (familyFilter === 'all') return ROASTED_GUIDELINE_PROFILES;
    return ROASTED_GUIDELINE_PROFILES.filter((p) => p.flavorFamily === familyFilter);
  }, [familyFilter]);

  const activeProfile: RoastedGuidelineProfile = useMemo(() => {
    const inFiltered = filteredProfiles.find((p) => p.slug === selectedSlug);
    if (inFiltered) return inFiltered;
    return filteredProfiles[0] || ROASTED_GUIDELINE_PROFILES[0];
  }, [filteredProfiles, selectedSlug]);

  const activeRecipe = activeProfile.recipes[activeMethodIdx] || activeProfile.recipes[0];

  const handleSelectProfileForGuideline = (profile: RoastedGuidelineProfile) => {
    setSelectedSlug(profile.slug);
    const recIdx = profile.recipes.findIndex((r) => r.recommended);
    setActiveMethodIdx(recIdx >= 0 ? recIdx : 0);
    setServings(1);
    setViewMode('guideline');
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSwitchProfile = (profile: RoastedGuidelineProfile) => {
    setSelectedSlug(profile.slug);
    const recIdx = profile.recipes.findIndex((r) => r.recommended);
    setActiveMethodIdx(recIdx >= 0 ? recIdx : 0);
    setServings(1);
  };

  const familyTabs: { id: 'all' | FlavorFamilyKey; labelVi: string; labelEn: string }[] = [
    { id: 'all', labelVi: `Tất cả (${ROASTED_GUIDELINE_PROFILES.length})`, labelEn: `All (${ROASTED_GUIDELINE_PROFILES.length})` },
    { id: 'bold', labelVi: 'Đậm mạnh · Socola', labelEn: 'Bold · Dark Cacao' },
    { id: 'balanced', labelVi: 'Hài hòa · Hạt dẻ', labelEn: 'Balanced · Hazelnut' },
    { id: 'aromatic', labelVi: 'Thơm thanh · Hoa quả', labelEn: 'Aromatic · Citrus & Floral' },
    { id: 'espresso', labelVi: 'Espresso & Crema', labelEn: 'Espresso & Crema' },
  ];

  const scaledDoseG = Math.round(activeRecipe.doseG * servings * 10) / 10;
  const scaledWaterMl = Math.round(activeRecipe.waterMl * servings);

  return (
    <section
      ref={sectionRef}
      id="roasted-guideline-catalog"
      aria-labelledby="roasted-catalog-guide-heading"
      className={`bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 ${
        compact ? 'p-5 sm:p-7' : 'p-6 sm:p-8'
      } space-y-6`}
    >
      {/* Top Header + Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#202020]/10 dark:border-white/10">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
            {t(
              `Hồ sơ hương vị & Chuẩn pha chế · ${ROASTED_GUIDELINE_PROFILES.length} Dòng Cà Phê Rang Xay ROAR`,
              `Sensory Matrix & Brewing Calibration · All ${ROASTED_GUIDELINE_PROFILES.length} ROAR Roasted Lines`
            )}
          </p>
          <h2
            id="roasted-catalog-guide-heading"
            className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] tracking-tight text-balance"
          >
            {t('Guideline Pha Chế & Tasting Notes Theo Từng Dòng Rang Xay', 'Brewing Guidelines & Tasting Notes by Roasted Line')}
          </h2>
          <p className="text-xs sm:text-sm text-[#202020]/70 dark:text-[#F1EFEA]/75 leading-relaxed">
            {t(
              'So sánh tầng hương, mức rang, 5 trục cảm quan và mở ngay công thức pha chuẩn (tỷ lệ, cỡ xay micron, nhiệt độ nước, cách chỉnh vị) cho từng dòng rang xay của ROAR COFFEE.',
              'Compare aroma layers, roast levels, 5-axis sensory balance, and open exact brewing recipes (ratio, micron grind, water temperature, dial-in fixes) for every ROAR roasted coffee.'
            )}
          </p>
        </div>

        {/* View Mode Segmented Control */}
        <div
          role="tablist"
          aria-label={t('Chế độ xem hướng dẫn', 'Guide view mode')}
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#202020]/6 dark:bg-white/8 self-start lg:self-end shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'tasting'}
            onClick={() => setViewMode('tasting')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B] ${
              viewMode === 'tasting'
                ? 'bg-[#00552B] text-white'
                : 'text-[#202020]/75 dark:text-[#F1EFEA]/80 hover:text-[#202020] dark:hover:text-white'
            }`}
          >
            {t('Tasting Notes · So sánh', 'Tasting Notes · Compare')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'guideline'}
            onClick={() => setViewMode('guideline')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B] ${
              viewMode === 'guideline'
                ? 'bg-[#00552B] text-white'
                : 'text-[#202020]/75 dark:text-[#F1EFEA]/80 hover:text-[#202020] dark:hover:text-white'
            }`}
          >
            {t('Guideline · Công thức pha', 'Guideline · Brew Recipes')}
          </button>
        </div>
      </div>

      {/* Flavor Family Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {familyTabs.map((tab) => {
          const active = familyFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFamilyFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B] ${
                active
                  ? 'bg-[#202020] dark:bg-[#C6A667] text-white dark:text-[#111111] border-[#202020] dark:border-[#C6A667]'
                  : 'bg-transparent text-[#202020]/75 dark:text-[#F1EFEA]/80 border-[#202020]/15 dark:border-white/15 hover:border-[#00552B] dark:hover:border-[#C6A667]'
              }`}
            >
              {isVi ? tab.labelVi : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* VIEW 1: TASTING NOTES COMPARISON MATRIX */}
      {viewMode === 'tasting' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[#202020]/10 dark:bg-white/10 rounded-xl overflow-hidden border border-[#202020]/10 dark:border-white/10">
          {filteredProfiles.map((item) => {
            const bestRecipe = item.recipes.find((r) => r.recommended) || item.recipes[0];
            return (
              <article
                key={item.slug}
                className="bg-white dark:bg-[#16221C] p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  {/* Quiet Metadata Kicker */}
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[11px] font-medium text-[#202020]/60 dark:text-[#F1EFEA]/65 truncate">
                      {isVi ? item.lineBadgeVi : item.lineBadgeEn} · <span className="font-mono tabular-nums">{item.sku}</span>
                    </p>
                    <span className="text-[11px] font-mono tabular-nums text-[#202020]/60 dark:text-[#F1EFEA]/65 shrink-0">
                      {item.agtronRef}
                    </span>
                  </div>

                  {/* Product Title & Key Notes */}
                  <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#F1EFEA]">
                      {isVi ? item.nameVi : item.nameEn}
                    </h3>
                    <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
                      {(isVi ? item.keyNotesVi : item.keyNotesEn).join(' · ')}
                    </p>
                  </div>

                  {/* Compact Roast Level Bar */}
                  <div className="flex items-center gap-3">
                    <div className="grid grid-cols-5 gap-0.5 w-24 h-1.5 rounded-full overflow-hidden shrink-0">
                      {ROAST_SEGMENTS.map((seg) => (
                        <div
                          key={seg.level}
                          className="h-full"
                          style={{
                            backgroundColor: seg.color,
                            opacity: item.roastLevel >= seg.level - 0.5 ? 1 : 0.22,
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#202020]/70 dark:text-[#F1EFEA]/75 truncate">
                      {isVi ? item.roastLabelVi : item.roastLabelEn}
                    </span>
                  </div>

                  {/* 3-Layer Tasting Summary */}
                  <dl className="space-y-1.5 text-xs text-[#202020]/78 dark:text-[#F1EFEA]/80 leading-relaxed pt-1">
                    <div>
                      <dt className="inline font-semibold text-[#202020] dark:text-[#F1EFEA]">
                        {t('Hương:', 'Aroma:')}{' '}
                      </dt>
                      <dd className="inline">{isVi ? item.tastingLayers.aromaVi : item.tastingLayers.aromaEn}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-[#202020] dark:text-[#F1EFEA]">
                        {t('Vị:', 'Palate:')}{' '}
                      </dt>
                      <dd className="inline">{isVi ? item.tastingLayers.palateVi : item.tastingLayers.palateEn}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-[#202020] dark:text-[#F1EFEA]">
                        {t('Hậu vị:', 'Finish:')}{' '}
                      </dt>
                      <dd className="inline">{isVi ? item.tastingLayers.aftertasteVi : item.tastingLayers.aftertasteEn}</dd>
                    </div>
                  </dl>

                  {/* Tabular 4-Axis Mini Strip */}
                  <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#202020]/8 dark:border-white/8 text-xs">
                    <div>
                      <span className="text-[11px] text-[#202020]/55 dark:text-[#F1EFEA]/60 block">
                        {t('Độ đậm', 'Body')}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                        {item.sensory.body.toFixed(1)}/5
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#202020]/55 dark:text-[#F1EFEA]/60 block">
                        {t('Hương', 'Aroma')}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                        {item.sensory.aroma.toFixed(1)}/5
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#202020]/55 dark:text-[#F1EFEA]/60 block">
                        {t('Hậu ngọt', 'Sweet')}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                        {item.sensory.sweetness.toFixed(1)}/5
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#202020]/55 dark:text-[#F1EFEA]/60 block">
                        {t('Độ chua', 'Acid')}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                        {item.sensory.acidity.toFixed(1)}/5
                      </span>
                    </div>
                  </div>
                </div>

                {/* Best Brew Baseline + Actions */}
                <div className="pt-3 border-t border-[#202020]/10 dark:border-white/10 space-y-2.5">
                  <p className="text-[11px] text-[#202020]/65 dark:text-[#F1EFEA]/70 font-mono tabular-nums">
                    {t('Pha chuẩn:', 'Best brew:')}{' '}
                    <span className="font-sans font-semibold text-[#202020] dark:text-[#F1EFEA]">
                      {isVi ? bestRecipe.labelVi : bestRecipe.labelEn}
                    </span>
                    {' · '}
                    {bestRecipe.doseG}g / {bestRecipe.waterMl}ml · {bestRecipe.waterTempC}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectProfileForGuideline(item)}
                      className="px-3.5 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B]"
                    >
                      {t('Mở Guideline pha chế', 'Open Brew Guideline')}
                    </button>
                    <Link
                      to={localePath(`/product/${item.slug}`)}
                      className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>{t('Xem sản phẩm', 'View Product')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* VIEW 2: INTERACTIVE GUIDELINE INSPECTOR BY PRODUCT */}
      {viewMode === 'guideline' && (
        <div className="space-y-5">
          {/* Product Line Selector */}
          <div className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-[#202020]/10 dark:border-white/10">
            {filteredProfiles.map((item) => {
              const active = item.slug === activeProfile.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => handleSwitchProfile(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B] ${
                    active
                      ? 'bg-[#00552B] text-white'
                      : 'bg-[#FAF7F0] dark:bg-[#0E1512] text-[#202020]/80 dark:text-[#F1EFEA]/80 hover:text-[#00552B] dark:hover:text-[#C6A667]'
                  }`}
                >
                  {isVi ? item.nameVi : item.nameEn}
                </button>
              );
            })}
          </div>

          {/* Selected Line Split Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Left Summary: Tasting Profile */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs text-[#202020]/60 dark:text-[#F1EFEA]/65 font-mono tabular-nums">
                  {activeProfile.sku} · {activeProfile.agtronRef} · {t('Caffeine', 'Caffeine')} {activeProfile.caffeineMg}
                </p>
                <h3 className="text-xl font-bold text-[#202020] dark:text-[#F1EFEA]">
                  {isVi ? activeProfile.nameVi : activeProfile.nameEn}
                </h3>
                <p className="text-sm font-semibold text-[#00552B] dark:text-[#C6A667]">
                  {(isVi ? activeProfile.keyNotesVi : activeProfile.keyNotesEn).join(' · ')}
                </p>
                <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/70">
                  {isVi ? activeProfile.originVi : activeProfile.originEn} · {isVi ? activeProfile.roastLabelVi : activeProfile.roastLabelEn}
                </p>
              </div>

              <div className="divide-y divide-[#202020]/8 dark:divide-white/8 border-y border-[#202020]/10 dark:border-white/10">
                <div className="py-3 space-y-0.5">
                  <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                    01. {t('Hương thơm (Aroma)', 'Aroma')}
                  </p>
                  <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80 leading-relaxed">
                    {isVi ? activeProfile.tastingLayers.aromaVi : activeProfile.tastingLayers.aromaEn}
                  </p>
                </div>
                <div className="py-3 space-y-0.5">
                  <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                    02. {t('Vị trung tâm (Palate)', 'Palate')}
                  </p>
                  <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80 leading-relaxed">
                    {isVi ? activeProfile.tastingLayers.palateVi : activeProfile.tastingLayers.palateEn}
                  </p>
                </div>
                <div className="py-3 space-y-0.5">
                  <p className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                    03. {t('Hậu vị (Aftertaste)', 'Aftertaste')}
                  </p>
                  <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80 leading-relaxed">
                    {isVi ? activeProfile.tastingLayers.aftertasteVi : activeProfile.tastingLayers.aftertasteEn}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80">
                <p>
                  <span className="font-semibold text-[#202020] dark:text-[#F1EFEA] inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
                    {t('Ủ degas khuyến nghị:', 'Recommended degas:')}{' '}
                  </span>
                  {isVi ? activeProfile.degasWindowVi : activeProfile.degasWindowEn}
                </p>
                <p>
                  <span className="font-semibold text-[#202020] dark:text-[#F1EFEA]">
                    {t('Kết hợp món ăn:', 'Food pairing:')}{' '}
                  </span>
                  {isVi ? activeProfile.foodPairingVi : activeProfile.foodPairingEn}
                </p>
              </div>

              <Link
                to={localePath(`/product/${activeProfile.slug}`)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <span>{t('Xem chi tiết & Đặt mua dòng này', 'View Product & Order')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Right Interactive Recipe */}
            <div className="lg:col-span-7 bg-[#FAF7F0] dark:bg-[#0E1512] rounded-xl p-5 sm:p-6 space-y-5">
              {/* Method & Servings Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#202020]/6 dark:bg-white/8">
                  {activeProfile.recipes.map((r, idx) => {
                    const active = idx === activeMethodIdx;
                    return (
                      <button
                        key={r.methodKey}
                        type="button"
                        onClick={() => setActiveMethodIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B] ${
                          active
                            ? 'bg-[#00552B] text-white'
                            : 'text-[#202020]/75 dark:text-[#F1EFEA]/80 hover:text-[#202020] dark:hover:text-white'
                        }`}
                      >
                        {isVi ? r.labelVi : r.labelEn}
                        {r.recommended ? ' ★' : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#202020]/6 dark:bg-white/8">
                  {([1, 2, 4] as const).map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setServings(mult)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        servings === mult
                          ? 'bg-white dark:bg-[#16221C] text-[#00552B] dark:text-[#C6A667]'
                          : 'text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#202020] dark:hover:text-white'
                      }`}
                    >
                      {mult}×
                    </button>
                  ))}
                </div>
              </div>

              {/* 4-Col KPI Parameters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#202020]/10 dark:border-white/10">
                <div>
                  <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 block">
                    {t('Lượng cà phê', 'Dose')}
                  </span>
                  <span className="text-lg font-bold font-mono tabular-nums text-[#00552B] dark:text-[#C6A667]">
                    {scaledDoseG}g
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#202020]/60 dark:text-[#F1EFEA]/65 block">
                    {activeRecipe.ratioText}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 block">
                    {activeRecipe.methodKey === 'espresso' ? t('Chiết xuất', 'Yield') : t('Nước nóng', 'Water')}
                  </span>
                  <span className="text-lg font-bold font-mono tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                    {scaledWaterMl}ml
                  </span>
                  <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/65 block truncate">
                    {isVi ? activeRecipe.yieldNoteVi : activeRecipe.yieldNoteEn}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 flex items-center gap-1">
                    <Thermometer className="w-3 h-3" />
                    {t('Nhiệt & Thời gian', 'Temp & Time')}
                  </span>
                  <span className="text-lg font-bold font-mono tabular-nums text-[#202020] dark:text-[#F1EFEA] block">
                    {activeRecipe.waterTempC}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#202020]/60 dark:text-[#F1EFEA]/65 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {isVi ? activeRecipe.totalTimeVi : activeRecipe.totalTimeEn}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 block">
                    {t('Cỡ xay', 'Grind Size')}
                  </span>
                  <span className="text-xs font-bold text-[#202020] dark:text-[#F1EFEA] block pt-1">
                    {isVi ? activeRecipe.grindSizeVi : activeRecipe.grindSizeEn}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#00552B] dark:text-[#C6A667] block">
                    {activeRecipe.grindMicron}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80">
                <span className="font-semibold text-[#202020] dark:text-[#F1EFEA]">
                  {t('Ủ nở (Bloom):', 'Bloom:')}{' '}
                </span>
                <span className="font-mono tabular-nums">
                  {isVi ? activeRecipe.bloomVi : activeRecipe.bloomEn}
                </span>
              </p>

              <ol className="space-y-2">
                {(isVi ? activeRecipe.stepsVi : activeRecipe.stepsEn).map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-[#202020]/85 dark:text-[#F1EFEA]/85 leading-relaxed">
                    <span className="font-mono text-xs font-bold tabular-nums text-[#00552B] dark:text-[#C6A667] pt-0.5 shrink-0">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <div className="pt-3 border-t border-[#202020]/10 dark:border-white/10 space-y-1">
                <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {t('Chỉnh vị nhanh (Dial-in Fix)', 'Quick Dial-In Fix')}
                </p>
                <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/80 leading-relaxed">
                  {isVi ? activeRecipe.dialInFixVi : activeRecipe.dialInFixEn}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
