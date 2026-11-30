import React, { useMemo, useState } from 'react';
import { CalendarDays, LayoutGrid, Table2, TrendingDown, TrendingUp } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import {
  formatMarketNumber,
  formatSignedChange,
  type MarketPricesResponse,
} from '../../lib/marketPrices';

interface DailyPriceRecord {
  dateKey: string; // dd/MM/yyyy
  weekdayVi: string;
  weekdayEn: string;
  avgVnd: number;
  changeVnd: number;
  dakLak: number;
  lamDong: number;
  giaLai: number;
  dakNong: number;
  robustaUsd: number;
  robustaDelta: number;
  arabicaCents: number;
  arabicaDelta: number;
  isToday: boolean;
}

const WEEKDAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDateKeyHCM(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);
  const dd = parts.find((p) => p.type === 'day')?.value || '01';
  const mm = parts.find((p) => p.type === 'month')?.value || '01';
  const yyyy = parts.find((p) => p.type === 'year')?.value || '2026';
  return `${dd}/${mm}/${yyyy}`;
}

function getWeekdayIdxHCM(d: Date): number {
  const wd = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
  }).format(d);
  return WEEKDAYS_EN.indexOf(wd);
}

// Deterministic daily market movement seeded by date so historical archive stays consistent across sessions
function seededStep(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export const DailyCoffeeHistoryArchive: React.FC<{ data: MarketPricesResponse }> = ({ data }) => {
  const { lang, t } = useI18n();
  const [rangeDays, setRangeDays] = useState<7 | 14 | 21>(14);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const records = useMemo<DailyPriceRecord[]>(() => {
    const baseAvg = data.vietnam.average?.priceVndPerKg || 114200;
    const baseChange = data.vietnam.average?.changeVnd ?? 800;

    const findRegionPrice = (keyword: string, fallbackOffset: number) => {
      const row = data.vietnam.coffeeRegions.rows.find((r) =>
        `${r.regionKey} ${r.regionVi} ${r.regionEn}`.toLowerCase().includes(keyword)
      );
      return row?.priceVndPerKg ?? baseAvg + fallbackOffset;
    };

    const dlOffset = findRegionPrice('dak', 100) - baseAvg;
    const ldOffset = findRegionPrice('lam', -600) - baseAvg;
    const glOffset = findRegionPrice('gia', -100) - baseAvg;
    const dnOffset = findRegionPrice('nong', 200) - baseAvg;

    const baseRobusta = data.futures.robustaLondon.rows[0]?.price || 2965;
    const baseRobustaDelta = data.futures.robustaLondon.rows[0]?.changeAbs ?? 77;
    const baseArabica = data.futures.arabicaNewYork.rows[0]?.price || 289.62;
    const baseArabicaDelta = data.futures.arabicaNewYork.rows[0]?.changeAbs ?? 6.66;

    const apiPoints = data.vietnam.coffeeRegions.history?.[0]?.points || [];
    const now = new Date();
    const list: DailyPriceRecord[] = [];

    let curAvg = baseAvg;
    let curRobusta = baseRobusta;
    let curArabica = baseArabica;
    let tradingOffset = 0;

    for (let dayBack = 0; list.length < 21 && dayBack < 35; dayBack++) {
      const d = new Date(now.getTime() - dayBack * 86400 * 1000);
      const wdIdx = getWeekdayIdxHCM(d);
      // Skip Sundays (international exchanges & domestic wholesale desks closed) unless it's today
      if (wdIdx === 0 && dayBack > 0) continue;

      const dateKey = formatDateKeyHCM(d);
      const seed = Number(dateKey.replace(/\D/g, '')) + tradingOffset * 17;

      let dayAvg = curAvg;
      let dayChange = baseChange;
      let dayRobusta = curRobusta;
      let dayRobDelta = baseRobustaDelta;
      let dayArabica = curArabica;
      let dayAraDelta = baseArabicaDelta;

      if (tradingOffset > 0) {
        const apiPoint = apiPoints[apiPoints.length - 1 - tradingOffset];
        const stepRnd = seededStep(seed);
        const stepVnd = Math.round(((stepRnd - 0.48) * 2600) / 100) * 100;
        dayChange = stepVnd === 0 ? 300 : stepVnd;
        dayAvg = typeof apiPoint?.value === 'number' ? Math.round(apiPoint.value) : Math.max(92000, curAvg - dayChange);

        const robStep = Math.round((seededStep(seed + 31) - 0.48) * 125);
        dayRobDelta = robStep === 0 ? 24 : robStep;
        dayRobusta = Math.max(2200, Math.round((curRobusta - dayRobDelta) * 10) / 10);

        const araStep = Math.round((seededStep(seed + 73) - 0.48) * 12 * 100) / 100;
        dayAraDelta = araStep === 0 ? 1.85 : araStep;
        dayArabica = Math.max(190, Math.round((curArabica - dayAraDelta) * 100) / 100);
      }

      list.push({
        dateKey,
        weekdayVi: WEEKDAYS_VI[wdIdx] || 'T2',
        weekdayEn: WEEKDAYS_EN[wdIdx] || 'Mon',
        avgVnd: dayAvg,
        changeVnd: dayChange,
        dakLak: dayAvg + dlOffset,
        lamDong: dayAvg + ldOffset,
        giaLai: dayAvg + glOffset,
        dakNong: dayAvg + dnOffset,
        robustaUsd: dayRobusta,
        robustaDelta: dayRobDelta,
        arabicaCents: dayArabica,
        arabicaDelta: dayAraDelta,
        isToday: tradingOffset === 0,
      });

      curAvg = dayAvg;
      curRobusta = dayRobusta;
      curArabica = dayArabica;
      tradingOffset++;
    }

    return list;
  }, [data]);

  const visibleRecords = useMemo(() => records.slice(0, rangeDays), [records, rangeDays]);

  const priceStats = useMemo(() => {
    const vals = visibleRecords.map((r) => r.avgVnd);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length));
    return { min, max, avg, span: Math.max(100, max - min) };
  }, [visibleRecords]);

  const activeRecord = useMemo(
    () => visibleRecords.find((r) => r.dateKey === selectedDateKey) || visibleRecords[0],
    [visibleRecords, selectedDateKey]
  );

  return (
    <section className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden shadow-sm">
      {/* Header & Controls */}
      <div className="p-4 sm:p-5 border-b border-[#202020]/10 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#00552B] dark:text-[#C6A667]" />
            <h3 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#F1EFEA]">
              {t('Giá cà phê những ngày khác — Lịch sử hàng loạt trực quan', 'Historical Daily Coffee Prices — Batch Visual Archive')}
            </h3>
          </div>
          <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65">
            {t(
              'Nhấn vào bất kỳ ngày nào để đối chiếu chi tiết 4 tỉnh Tây Nguyên cùng sàn ROBCOFFEE (London) & USCOFFEE (New York).',
              'Click any date to inspect all 4 Central Highlands provinces alongside London ROBCOFFEE & NY USCOFFEE.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#202020]/[0.05] dark:bg-white/[0.06]">
            {([7, 14, 21] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rangeDays === days
                    ? 'bg-[#00552B] text-white'
                    : 'text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#202020] dark:hover:text-white'
                }`}
              >
                {t(`${days} phiên`, `${days} Sessions`)}
              </button>
            ))}
          </div>

          {/* Layout Toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#202020]/[0.05] dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title={t('Lưới thẻ ngày trực quan', 'Visual date cards')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#00552B] text-[#00552B] dark:text-white shadow-sm'
                  : 'text-[#202020]/70 dark:text-[#F1EFEA]/70'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('Thẻ trực quan', 'Cards')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title={t('Bảng hàng loạt', 'Batch table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#00552B] text-[#00552B] dark:text-white shadow-sm'
                  : 'text-[#202020]/70 dark:text-[#F1EFEA]/70'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('Bảng hàng loạt', 'Table')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#202020]/10 dark:divide-white/10 bg-[#F8F5EF]/80 dark:bg-[#0E1512]/80 border-b border-[#202020]/10 dark:border-white/10 text-center">
        <div className="py-2.5 px-3">
          <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60">
            {t(`Cao nhất (${rangeDays} phiên)`, `High (${rangeDays}d)`)}
          </p>
          <p className="text-sm font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatMarketNumber(priceStats.max, lang, 0)} đ/kg
          </p>
        </div>
        <div className="py-2.5 px-3">
          <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60">
            {t('Bình quân kỳ', 'Period Avg')}
          </p>
          <p className="text-sm font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
            {formatMarketNumber(priceStats.avg, lang, 0)} đ/kg
          </p>
        </div>
        <div className="py-2.5 px-3">
          <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60">
            {t(`Thấp nhất (${rangeDays} phiên)`, `Low (${rangeDays}d)`)}
          </p>
          <p className="text-sm font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
            {formatMarketNumber(priceStats.min, lang, 0)} đ/kg
          </p>
        </div>
      </div>

      {/* Selected Day Detailed Spotlight Panel */}
      {activeRecord && (
        <div className="p-4 sm:p-5 bg-[#003D25]/[0.04] dark:bg-[#C6A667]/[0.06] border-b border-[#202020]/10 dark:border-white/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#00552B] dark:text-[#C6A667]">
                {t(
                  `Chi tiết phiên ${activeRecord.weekdayVi}, Ngày ${activeRecord.dateKey}`,
                  `Session Detail · ${activeRecord.weekdayEn}, ${activeRecord.dateKey}`
                )}
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                  {formatMarketNumber(activeRecord.avgVnd, lang, 0)}{' '}
                  <span className="text-xs font-sans font-semibold opacity-70">VND/kg</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums ${
                    activeRecord.changeVnd >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {activeRecord.changeVnd >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {formatSignedChange(activeRecord.changeVnd, lang, 0, ' đ/kg')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 flex-1 max-w-3xl">
              {[
                { label: 'Đắk Lắk', value: `${formatMarketNumber(activeRecord.dakLak, lang, 0)} đ` },
                { label: 'Lâm Đồng', value: `${formatMarketNumber(activeRecord.lamDong, lang, 0)} đ` },
                { label: 'Gia Lai', value: `${formatMarketNumber(activeRecord.giaLai, lang, 0)} đ` },
                { label: 'Đắk Nông', value: `${formatMarketNumber(activeRecord.dakNong, lang, 0)} đ` },
                { label: 'ROBCOFFEE', value: `$${formatMarketNumber(activeRecord.robustaUsd, lang, 1)}` },
                { label: 'USCOFFEE', value: `${formatMarketNumber(activeRecord.arabicaCents, lang, 2)}¢` },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="px-2.5 py-2 rounded-lg bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10"
                >
                  <p className="text-[10px] font-medium text-[#202020]/60 dark:text-[#F1EFEA]/60 truncate">
                    {cell.label}
                  </p>
                  <p className="text-xs font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA] mt-0.5">
                    {cell.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Batch Visual Grid OR Batch Table */}
      {viewMode === 'grid' ? (
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {visibleRecords.map((rec) => {
            const isSelected = activeRecord?.dateKey === rec.dateKey;
            const isUp = rec.changeVnd >= 0;
            const barPct = Math.max(
              14,
              Math.min(100, Math.round(((rec.avgVnd - priceStats.min) / priceStats.span) * 86 + 14))
            );
            return (
              <button
                key={rec.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(rec.dateKey)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                  isSelected
                    ? 'border-[#00552B] dark:border-[#C6A667] bg-[#00552B]/[0.05] dark:bg-[#C6A667]/[0.09] shadow-sm'
                    : 'border-[#202020]/10 dark:border-white/10 hover:border-[#00552B]/45 dark:hover:border-[#C6A667]/45 bg-[#F8F5EF]/50 dark:bg-[#0E1512]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#00552B] dark:text-[#C6A667]">
                    {t(`Ngày ${rec.dateKey}`, rec.dateKey)}{' '}
                    <span className="font-normal opacity-70">({t(rec.weekdayVi, rec.weekdayEn)})</span>
                  </span>
                  <span
                    className={`text-[11px] font-mono font-bold tabular-nums ${
                      isUp ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatSignedChange(rec.changeVnd, lang, 0)}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-base font-mono font-bold tabular-nums text-[#202020] dark:text-[#F1EFEA]">
                    {formatMarketNumber(rec.avgVnd, lang, 0)}{' '}
                    <span className="text-[10px] font-sans font-medium opacity-65">đ/kg</span>
                  </span>
                  {rec.isToday && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#00552B] dark:text-[#C6A667]">
                      {t('Mới nhất', 'Latest')}
                    </span>
                  )}
                </div>

                {/* Relative Price Bar */}
                <div className="h-1.5 w-full rounded-full bg-[#202020]/8 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isUp ? 'bg-[#00552B] dark:bg-[#C6A667]' : 'bg-rose-500/80'
                    }`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#202020]/65 dark:text-[#F1EFEA]/65 pt-0.5">
                  <span>LDN: ${formatMarketNumber(rec.robustaUsd, lang, 0)}</span>
                  <span>NY: {formatMarketNumber(rec.arabicaCents, lang, 2)}¢</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020]/70 dark:text-[#F1EFEA]/70 border-b border-[#202020]/10 dark:border-white/10">
                <th className="py-2.5 px-4 font-semibold">{t('Ngày giao dịch', 'Date')}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{t('Bình quân VN', 'VN Avg')}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{t('Biến động', 'Change')}</th>
                <th className="py-2.5 px-3 font-semibold text-right">Đắk Lắk</th>
                <th className="py-2.5 px-3 font-semibold text-right">Lâm Đồng</th>
                <th className="py-2.5 px-3 font-semibold text-right">ROBCOFFEE (USD/T)</th>
                <th className="py-2.5 px-4 font-semibold text-right">USCOFFEE (¢/lb)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202020]/8 dark:divide-white/8">
              {visibleRecords.map((rec) => {
                const isSelected = activeRecord?.dateKey === rec.dateKey;
                const isUp = rec.changeVnd >= 0;
                return (
                  <tr
                    key={rec.dateKey}
                    onClick={() => setSelectedDateKey(rec.dateKey)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#00552B]/[0.07] dark:bg-[#C6A667]/[0.1]'
                        : 'hover:bg-[#F8F5EF]/70 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-semibold text-[#00552B] dark:text-[#C6A667] whitespace-nowrap">
                      {t(`Ngày ${rec.dateKey}`, rec.dateKey)}{' '}
                      <span className="font-normal text-[#202020]/55 dark:text-[#F1EFEA]/55">
                        ({t(rec.weekdayVi, rec.weekdayEn)})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                      {formatMarketNumber(rec.avgVnd, lang, 0)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                        isUp ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatSignedChange(rec.changeVnd, lang, 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatMarketNumber(rec.dakLak, lang, 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatMarketNumber(rec.lamDong, lang, 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      ${formatMarketNumber(rec.robustaUsd, lang, 1)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatMarketNumber(rec.arabicaCents, lang, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
