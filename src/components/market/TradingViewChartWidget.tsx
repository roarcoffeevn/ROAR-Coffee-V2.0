import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../context/StoreContext';
import {
  TRADINGVIEW_COFFEE_SYMBOLS,
  type TradingViewSymbolMeta,
} from '../../lib/marketPrices';

type MiniDateRange = '1D' | '1M' | '3M' | '12M';

const DATE_RANGE_OPTIONS: Array<{ value: MiniDateRange; labelVi: string; labelEn: string }> = [
  { value: '1D', labelVi: 'Hôm nay', labelEn: '1D' },
  { value: '1M', labelVi: '1 tháng', labelEn: '1M' },
  { value: '3M', labelVi: '3 tháng', labelEn: '3M' },
  { value: '12M', labelVi: '1 năm', labelEn: '1Y' },
];

interface MiniChartCardProps {
  meta: TradingViewSymbolMeta;
  dateRange: MiniDateRange;
}

const TradingViewMiniCard: React.FC<MiniChartCardProps> = ({ meta, dateRange }) => {
  const { lang, t } = useI18n();
  const { theme } = useStore();
  const [widgetState, setWidgetState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    setWidgetState('loading');
    host.textContent = '';

    const widgetSlot = document.createElement('div');
    widgetSlot.className = 'tradingview-widget-container__widget w-full h-full';
    host.appendChild(widgetSlot);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js';
    script.async = true;

    const isDark = theme === 'dark';
    const config = {
      symbol: meta.symbol,
      width: '100%',
      height: '100%',
      locale: lang === 'vi' ? 'vi_VN' : 'en',
      dateRange,
      colorTheme: isDark ? 'dark' : 'light',
      isTransparent: true,
      autosize: true,
      largeChartUrl: meta.tradingViewUrl,
      chartOnly: false,
      noTimeScale: false,
      trendLineColor: isDark ? 'rgba(198, 166, 103, 1)' : 'rgba(0, 122, 82, 1)',
      underLineColor: isDark ? 'rgba(198, 166, 103, 0.22)' : 'rgba(0, 122, 82, 0.14)',
      underLineBottomColor: isDark ? 'rgba(198, 166, 103, 0)' : 'rgba(0, 122, 82, 0)',
    };
    script.textContent = JSON.stringify(config);

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        const hasIframe = host.querySelector('iframe');
        setWidgetState(hasIframe ? 'ready' : 'error');
        settled = true;
      }
    }, 8000);

    script.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeoutId);
        setWidgetState('ready');
      }
    };
    script.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeoutId);
        setWidgetState('error');
      }
    };

    host.appendChild(script);

    return () => {
      window.clearTimeout(timeoutId);
      host.textContent = '';
    };
  }, [meta.symbol, meta.tradingViewUrl, dateRange, theme, lang, reloadKey]);

  return (
    <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden shadow-sm flex flex-col">
      {/* Banner Header matching London (Forest Green) / New York (Espresso Brown) */}
      <div className={`${meta.headerBgClass} px-4 py-3 text-center`}>
        <h3 className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-white leading-tight">
          {t(meta.bannerVi, meta.bannerEn)}
        </h3>
      </div>

      {/* Live Display-Only Mini Chart Viewport */}
      <div className="relative w-full h-[270px] sm:h-[290px] bg-white dark:bg-[#16221C]">
        <div
          ref={containerRef}
          className="tradingview-widget-container w-full h-full"
        />

        {widgetState === 'error' && (
          <div className="absolute inset-0 bg-white/95 dark:bg-[#16221C]/95 flex flex-col items-center justify-center p-5 text-center space-y-3">
            <AlertTriangle className="w-7 h-7 text-[#C6A667]" />
            <p className="text-xs text-[#202020]/75 dark:text-[#F1EFEA]/75 max-w-xs leading-relaxed">
              {t(
                `Không thể tải biểu đồ trực tiếp cho ${meta.titleVi}. Bạn có thể xem trực tiếp trên TradingView.`,
                `Unable to load live chart for ${meta.titleEn}. Open directly on TradingView.`
              )}
            </p>
            <div className="flex items-center gap-2">
              <a
                href={meta.tradingViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00552B] text-white text-xs font-semibold hover:bg-[#003D25]"
              >
                <span>{t('Mở trên TradingView', 'Open on TradingView')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#202020]/15 dark:border-white/15 text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('Thử lại', 'Retry')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const TradingViewChartWidget: React.FC = () => {
  const { t } = useI18n();
  const [dateRange, setDateRange] = useState<MiniDateRange>('1D');

  const londonMeta = TRADINGVIEW_COFFEE_SYMBOLS[0];
  const newYorkMeta = TRADINGVIEW_COFFEE_SYMBOLS[1];
  const b3Meta = TRADINGVIEW_COFFEE_SYMBOLS[2];

  return (
    <section className="space-y-4">
      {/* Compact Header & Timeframe Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#F1EFEA]">
            {t(
              'Biểu đồ giá cà phê trực tiếp — Sàn London & New York',
              'Live Coffee Price Charts — London & New York'
            )}
          </h2>
          <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65 mt-0.5">
            {t(
              'Cập nhật trực tiếp từ TradingView chỉ để theo dõi diễn biến thị trường, không giao dịch.',
              'Updated directly from TradingView for market price display only — view-only, no trading.'
            )}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#202020]/[0.05] dark:bg-white/[0.06] self-start sm:self-auto"
          role="group"
          aria-label={t('Khung thời gian biểu đồ', 'Chart timeframe')}
        >
          {DATE_RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDateRange(opt.value)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                dateRange === opt.value
                  ? 'bg-white dark:bg-[#00552B] text-[#00552B] dark:text-white shadow-sm'
                  : 'text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#202020] dark:hover:text-white'
              }`}
            >
              {t(opt.labelVi, opt.labelEn)}
            </button>
          ))}
        </div>
      </div>

      {/* Dual Side-by-Side Live Display Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        <TradingViewMiniCard meta={londonMeta} dateRange={dateRange} />
        <TradingViewMiniCard meta={newYorkMeta} dateRange={dateRange} />
      </div>

      {/* Subtle Centered Attribution matching reference */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#202020]/60 dark:text-[#F1EFEA]/60 pt-0.5">
        <span>
          {t('Nguồn:', 'Source:')}{' '}
          <a
            href="https://www.tradingview.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium hover:text-[#00552B] dark:hover:text-[#C6A667] hover:underline"
          >
            tradingview.com
          </a>
        </span>
        {b3Meta && (
          <>
            <span aria-hidden="true">·</span>
            <a
              href={b3Meta.tradingViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#00552B] dark:hover:text-[#C6A667] hover:underline"
            >
              <span>{t('Xem thêm Arabica B3 Brazil trên TradingView', 'View Arabica B3 Brazil on TradingView')}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </>
        )}
      </div>
    </section>
  );
};
