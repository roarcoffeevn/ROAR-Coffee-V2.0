export type MarketTabKey = 'futures' | 'vietnam' | 'brazil' | 'pepper' | 'export';

export type FeedStatus =
  | 'live'
  | 'delayed'
  | 'daily'
  | 'closed'
  | 'latest_session'
  | 'unconnected'
  | 'error_cached';

export type TradingViewSymbolId =
  | 'CMCMARKETS:ROBCOFFEE'
  | 'CMCMARKETS:USCOFFEE'
  | 'BMFBOVESPA:ICF1!';

export interface TradingViewSymbolMeta {
  symbol: TradingViewSymbolId;
  exchange: string;
  titleVi: string;
  titleEn: string;
  bannerVi: string;
  bannerEn: string;
  headerBgClass: string;
  unitVi: string;
  unitEn: string;
  contractNoteVi: string;
  contractNoteEn: string;
  tradingViewUrl: string;
}

export const TRADINGVIEW_COFFEE_SYMBOLS: TradingViewSymbolMeta[] = [
  {
    symbol: 'CMCMARKETS:ROBCOFFEE',
    exchange: 'ICE Futures Europe',
    titleVi: 'Robusta London',
    titleEn: 'London Robusta',
    bannerVi: 'ROBUSTA - SÀN LONDON (ICE FUTURES EU)',
    bannerEn: 'ROBUSTA - LONDON EXCHANGE (ICE FUTURES EU)',
    headerBgClass: 'bg-[#144D36] dark:bg-[#0D3A27]',
    unitVi: 'USD/tấn',
    unitEn: 'USD/MT',
    contractNoteVi: 'Biểu đồ tham chiếu trực tiếp Robusta London (ROBCOFFEE)',
    contractNoteEn: 'Live London Robusta reference chart (ROBCOFFEE)',
    tradingViewUrl: 'https://www.tradingview.com/chart/?symbol=CMCMARKETS%3AROBCOFFEE',
  },
  {
    symbol: 'CMCMARKETS:USCOFFEE',
    exchange: 'ICE Futures US',
    titleVi: 'Arabica New York',
    titleEn: 'New York Arabica',
    bannerVi: 'ARABICA - SÀN NEW YORK (ICE FUTURES US)',
    bannerEn: 'ARABICA - NEW YORK EXCHANGE (ICE FUTURES US)',
    headerBgClass: 'bg-[#4A3121] dark:bg-[#3A2417]',
    unitVi: 'US cent/lb',
    unitEn: 'US cent/lb',
    contractNoteVi: 'Biểu đồ tham chiếu trực tiếp Arabica New York (USCOFFEE)',
    contractNoteEn: 'Live New York Arabica reference chart (USCOFFEE)',
    tradingViewUrl: 'https://www.tradingview.com/chart/?symbol=CMCMARKETS%3AUSCOFFEE',
  },
  {
    symbol: 'BMFBOVESPA:ICF1!',
    exchange: 'B3 (Brasil Bolsa Balcão)',
    titleVi: 'Arabica B3 Brazil',
    titleEn: 'Brazil B3 Arabica (4/5)',
    bannerVi: 'ARABICA - SÀN B3 BRAZIL (BMFBOVESPA)',
    bannerEn: 'ARABICA - B3 BRAZIL EXCHANGE (BMFBOVESPA)',
    headerBgClass: 'bg-[#2C4735] dark:bg-[#1E3325]',
    unitVi: 'USD/bao 60 kg',
    unitEn: 'USD/60 kg bag',
    contractNoteVi: 'Hợp đồng liên tục Arabica B3 Brazil (BMFBOVESPA:ICF1!)',
    contractNoteEn: 'Brazil B3 Arabica continuous contract (BMFBOVESPA:ICF1!)',
    tradingViewUrl: 'https://www.tradingview.com/chart/?symbol=BMFBOVESPA%3AICF1%21',
  },
];

export interface FuturesContractRow {
  contractCode: string;
  maturityLabel: string;
  priceFieldType: 'last' | 'settlement';
  price: number | null;
  previousPrice?: number | null;
  changeAbs: number | null;
  changePct: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  openInterest: number | null;
  unit: string;
  currency: string;
  dataTimestamp: string | null;
}

export interface VietnamRegionRow {
  regionKey: string;
  regionVi: string;
  regionEn: string;
  priceVndPerKg: number | null;
  previousPriceVndPerKg?: number | null;
  changeVnd: number | null;
  changePct: number | null;
  publishedAt: string | null;
  unit: 'VND/kg';
}

export interface VietnamAverageSummary {
  priceVndPerKg: number | null;
  changeVnd: number | null;
  changePct: number | null;
  publishedAt: string | null;
  sourceName: string;
  sourceUrl: string;
}

export interface DomesticPepperReferenceRow {
  regionVi: string;
  regionEn: string;
  priceVndPerKg: number | null;
  changeVnd: number | null;
  publishedAt: string | null;
  unit: 'VND/kg';
}

export interface BrazilDomesticRow {
  date: string;
  commodity: 'robusta' | 'arabica';
  priceBrlPer60kg: number | null;
  priceUsdPer60kg: number | null;
  priceVndPerKg: number | null;
  change1mPct: number | null;
  isConvertedVnd?: boolean;
}

export interface WorldPepperRow {
  countryKey: string;
  countryVi: string;
  countryEn: string;
  grade: string;
  priceUsdPerTon: number | null;
  priceVndPerKg: number | null;
  isConvertedVnd?: boolean;
  changeAbs: number | null;
  changePct: number | null;
  publishedAt: string | null;
  unit: 'USD/tấn';
}

export interface IndiaPepperRow {
  market: string;
  grade: string;
  priceOriginal: number | null;
  unitOriginal: string;
  changeAbs: number | null;
  changePct: number | null;
  publishedAt: string | null;
}

export interface ExportReferenceRow {
  id: number | string;
  productVi: string;
  productEn: string;
  specVi: string;
  specEn: string;
  price: number | null;
  unit: string;
  currency: string;
  incoterm: string;
  quotedAt: string | null;
  sourceName: string;
  sourceUrl: string;
}

export interface MarketHistoryPoint {
  date: string;
  value: number | null;
}

export interface MarketHistorySeries {
  seriesId: string;
  labelVi: string;
  labelEn: string;
  unit: string;
  color: string;
  points: MarketHistoryPoint[];
}

export interface MarketSectionMeta<T> {
  sectionKey: string;
  titleVi: string;
  titleEn: string;
  sourceName: string;
  sourceUrl: string;
  status: FeedStatus;
  delayMinutes?: number | null;
  dataTimestamp: string | null;
  dataDateOnly?: boolean;
  syncedAt: string | null;
  lastError?: string | null;
  unitVi: string;
  unitEn: string;
  syncCadenceVi: string;
  syncCadenceEn: string;
  conversionMethodVi?: string | null;
  conversionMethodEn?: string | null;
  noteVi?: string | null;
  noteEn?: string | null;
  rows: T[];
  history?: MarketHistorySeries[];
}

export interface ExchangeRateInfo {
  pair: 'USD/VND';
  buy: number | null;
  transfer: number | null;
  sell: number | null;
  activeRate: number | null;
  rateMode: 'buy' | 'transfer' | 'sell';
  sourceName: string;
  sourceUrl: string;
  status: FeedStatus;
  dataTimestamp: string | null;
  syncedAt: string | null;
}

export interface MarketPricesResponse {
  generatedAt: string;
  timezone: 'Asia/Ho_Chi_Minh';
  scenario?: string | null;
  exchangeRate: ExchangeRateInfo;
  futures: {
    robustaLondon: MarketSectionMeta<FuturesContractRow>;
    arabicaNewYork: MarketSectionMeta<FuturesContractRow>;
    arabicaB3Brazil: MarketSectionMeta<FuturesContractRow>;
  };
  vietnam: {
    coffeeRegions: MarketSectionMeta<VietnamRegionRow>;
    average: VietnamAverageSummary | null;
    domesticPepper: MarketSectionMeta<DomesticPepperReferenceRow>;
  };
  brazil: {
    robusta: MarketSectionMeta<BrazilDomesticRow>;
    arabica: MarketSectionMeta<BrazilDomesticRow>;
  };
  pepper: {
    international: MarketSectionMeta<WorldPepperRow>;
    indiaDomestic: MarketSectionMeta<IndiaPepperRow>;
  };
  exportReference: {
    section: MarketSectionMeta<ExportReferenceRow>;
  };
}

/**
 * Only compute percentage change when both values belong to the exact same contract/series,
 * share the exact same unit, and have a valid positive base price.
 */
export function computeSafePercentChange(opts: {
  currentPrice: number | null | undefined;
  previousPrice: number | null | undefined;
  currentSeriesId: string;
  previousSeriesId: string;
  currentUnit: string;
  previousUnit: string;
}): number | null {
  const { currentPrice, previousPrice, currentSeriesId, previousSeriesId, currentUnit, previousUnit } = opts;
  if (!currentSeriesId || currentSeriesId !== previousSeriesId) return null;
  if (!currentUnit || currentUnit !== previousUnit) return null;
  if (
    typeof currentPrice !== 'number' ||
    typeof previousPrice !== 'number' ||
    !Number.isFinite(currentPrice) ||
    !Number.isFinite(previousPrice) ||
    previousPrice <= 0
  ) {
    return null;
  }
  const pct = ((currentPrice - previousPrice) / previousPrice) * 100;
  return Number.isFinite(pct) ? Math.round(pct * 100) / 100 : null;
}

export function formatMarketNumber(
  value: number | null | undefined,
  lang: 'vi' | 'en',
  decimals = 0
): string {
  if (value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatSignedChange(
  value: number | null | undefined,
  lang: 'vi' | 'en',
  decimals = 0,
  suffix = ''
): string {
  if (value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const absFormatted = formatMarketNumber(Math.abs(value), lang, decimals);
  return `${sign}${absFormatted}${suffix}`;
}

export function formatHoChiMinhDateTime(
  raw: string | null | undefined,
  lang: 'vi' | 'en',
  dateOnly = false
): string {
  if (!raw || !raw.trim()) return '—';
  const trimmed = raw.trim();
  // Pure YYYY-MM-DD date string -> keep date-only without inventing a clock time
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-');
    return lang === 'vi' ? `${d}/${m}/${y}` : `${y}-${m}-${d}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }
  if (dateOnly) {
    return new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
  }
  return new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function getStatusLabel(
  status: FeedStatus,
  lang: 'vi' | 'en',
  delayMinutes?: number | null
): string {
  switch (status) {
    case 'live':
      return lang === 'vi' ? 'Trực tiếp' : 'Live';
    case 'delayed': {
      const mins = Number.isFinite(delayMinutes) && (delayMinutes || 0) > 0 ? Math.round(delayMinutes!) : 15;
      return lang === 'vi' ? `Trễ ${mins} phút` : `Delayed ${mins}m`;
    }
    case 'daily':
      return lang === 'vi' ? 'Cập nhật theo ngày' : 'Daily update';
    case 'closed':
      return lang === 'vi' ? 'Đóng cửa' : 'Market closed';
    case 'latest_session':
      return lang === 'vi' ? 'Dữ liệu kỳ gần nhất' : 'Latest session';
    case 'error_cached':
      return lang === 'vi' ? 'Lỗi nguồn · Giữ bản ghi gần nhất' : 'Feed error · Last valid data';
    case 'unconnected':
    default:
      return lang === 'vi' ? 'Chưa kết nối nguồn dữ liệu' : 'Data source not connected';
  }
}

export function buildStaticFallbackMarketPayload(vcbRate = 25930, vcbUpdatedAt = ''): MarketPricesResponse {
  const nowIso = new Date().toISOString();
  return {
    generatedAt: nowIso,
    timezone: 'Asia/Ho_Chi_Minh',
    scenario: null,
    exchangeRate: {
      pair: 'USD/VND',
      buy: null,
      transfer: null,
      sell: vcbRate > 0 ? vcbRate : null,
      activeRate: vcbRate > 0 ? vcbRate : null,
      rateMode: 'sell',
      sourceName: 'Vietcombank (Cached Snapshot)',
      sourceUrl: 'https://portal.vietcombank.com.vn/Usercontrols/TVPortal.TyGia/pXML.aspx?b=10',
      status: vcbUpdatedAt ? 'latest_session' : 'unconnected',
      dataTimestamp: vcbUpdatedAt || null,
      syncedAt: nowIso,
    },
    futures: {
      robustaLondon: {
        sectionKey: 'futures_robusta_london',
        titleVi: 'Robusta London (ICE Europe)',
        titleEn: 'London Robusta (ICE Europe)',
        sourceName: 'ICE Futures Europe (London)',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'USD/tấn',
        unitEn: 'USD/MT',
        syncCadenceVi: 'Đồng bộ tự động mỗi 5 phút',
        syncCadenceEn: 'Auto-syncs every 5 minutes',
        noteVi: 'Số liệu hợp đồng theo từng kỳ hạn đáo hạn, đơn vị gốc USD/tấn.',
        noteEn: 'Per-maturity futures contracts in native USD/MT exchange units.',
        rows: [],
      },
      arabicaNewYork: {
        sectionKey: 'futures_arabica_ny',
        titleVi: 'Arabica New York (ICE US Coffee C)',
        titleEn: 'New York Arabica (ICE US Coffee C)',
        sourceName: 'ICE Futures US (New York)',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'US cent/lb',
        unitEn: 'US cent/lb',
        syncCadenceVi: 'Đồng bộ tự động mỗi 5 phút',
        syncCadenceEn: 'Auto-syncs every 5 minutes',
        noteVi: 'Số liệu hợp đồng Coffee C theo từng kỳ hạn đáo hạn, đơn vị gốc US cent/lb.',
        noteEn: 'Per-maturity Coffee C futures contracts in native US cent/lb units.',
        rows: [],
      },
      arabicaB3Brazil: {
        sectionKey: 'futures_arabica_b3',
        titleVi: 'Arabica B3 Brazil (Hợp đồng ICF 4/5)',
        titleEn: 'Brazil B3 Arabica (ICF 4/5 Futures)',
        sourceName: 'B3 (Brasil Bolsa Balcão)',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'USD/bao 60 kg',
        unitEn: 'USD/60 kg bag',
        syncCadenceVi: 'Đồng bộ tự động mỗi 5 phút',
        syncCadenceEn: 'Auto-syncs every 5 minutes',
        noteVi: 'Đơn vị hợp đồng B3 Arabica 4/5 (ICF): USD/bao 60 kg. Bảng giá nội địa Brazil hiển thị riêng tại tab “Cà phê Brazil”.',
        noteEn: 'B3 4/5 Arabica (ICF) contract unit: USD/60 kg bag. Brazil domestic spot prices are displayed separately under “Brazil Coffee”.',
        rows: [],
      },
    },
    vietnam: {
      coffeeRegions: {
        sectionKey: 'vietnam_coffee_domestic',
        titleVi: 'Giá cà phê nội địa Việt Nam theo vùng',
        titleEn: 'Vietnam Domestic Coffee Prices by Region',
        sourceName: 'Tổng hợp thị trường Tây Nguyên · ROAR Coffee',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'VND/kg',
        unitEn: 'VND/kg',
        syncCadenceVi: 'Đồng bộ tự động mỗi 15 phút',
        syncCadenceEn: 'Auto-syncs every 15 minutes',
        noteVi: 'Giá thu mua cà phê nhân xô tham khảo tại các tỉnh trọng điểm Tây Nguyên.',
        noteEn: 'Reference farmgate green coffee procurement prices across Central Highlands provinces.',
        rows: [],
        history: [],
      },
      average: null,
      domesticPepper: {
        sectionKey: 'vietnam_pepper_domestic',
        titleVi: 'Giá hồ tiêu nội địa (nhóm Hồ tiêu)',
        titleEn: 'Vietnam Domestic Pepper (Pepper Group)',
        sourceName: 'Tổng hợp thị trường Tây Nguyên · ROAR Coffee',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'VND/kg',
        unitEn: 'VND/kg',
        syncCadenceVi: 'Đồng bộ tự động mỗi 15 phút',
        syncCadenceEn: 'Auto-syncs every 15 minutes',
        rows: [],
      },
    },
    brazil: {
      robusta: {
        sectionKey: 'brazil_domestic_robusta',
        titleVi: 'Giá nội địa Brazil — Robusta (Conilon)',
        titleEn: 'Brazil Domestic Prices — Robusta (Conilon)',
        sourceName: 'CEPEA/Esalq · Thị trường nội địa Brazil',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        dataDateOnly: true,
        syncedAt: nowIso,
        unitVi: 'BRL/bao 60 kg · USD/bao 60 kg · VND/kg',
        unitEn: 'BRL/60 kg bag · USD/60 kg bag · VND/kg',
        syncCadenceVi: 'Cập nhật theo ngày (30 phút kiểm tra một lần)',
        syncCadenceEn: 'Daily publication (checked every 30 minutes)',
        rows: [],
        history: [],
      },
      arabica: {
        sectionKey: 'brazil_domestic_arabica',
        titleVi: 'Giá nội địa Brazil — Arabica',
        titleEn: 'Brazil Domestic Prices — Arabica',
        sourceName: 'CEPEA/Esalq · Thị trường nội địa Brazil',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        dataDateOnly: true,
        syncedAt: nowIso,
        unitVi: 'BRL/bao 60 kg · USD/bao 60 kg · VND/kg',
        unitEn: 'BRL/60 kg bag · USD/60 kg bag · VND/kg',
        syncCadenceVi: 'Cập nhật theo ngày (30 phút kiểm tra một lần)',
        syncCadenceEn: 'Daily publication (checked every 30 minutes)',
        rows: [],
        history: [],
      },
    },
    pepper: {
      international: {
        sectionKey: 'world_pepper_international',
        titleVi: 'Giá tham chiếu hồ tiêu quốc tế (USD/tấn)',
        titleEn: 'Reference World Pepper Prices (USD/MT)',
        sourceName: 'Hiệp hội Hồ tiêu Quốc tế (IPC) · Tham chiếu thị trường',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'USD/tấn',
        unitEn: 'USD/MT',
        syncCadenceVi: 'Cập nhật theo ngày (30 phút kiểm tra một lần)',
        syncCadenceEn: 'Daily publication (checked every 30 minutes)',
        rows: [],
        history: [],
      },
      indiaDomestic: {
        sectionKey: 'world_pepper_india_domestic',
        titleVi: 'Giá tham chiếu hồ tiêu nội địa Ấn Độ (đơn vị gốc)',
        titleEn: 'India Domestic Reference Pepper (Original Unit)',
        sourceName: 'Thị trường nội địa Ấn Độ (Kochi)',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'INR/tạ (100 kg)',
        unitEn: 'INR/quintal (100 kg)',
        syncCadenceVi: 'Cập nhật theo ngày',
        syncCadenceEn: 'Daily publication',
        rows: [],
      },
    },
    exportReference: {
      section: {
        sectionKey: 'export_reference_quotes',
        titleVi: 'Báo giá tham khảo xuất khẩu ROAR Coffee',
        titleEn: 'ROAR Coffee Verified Export Quotations',
        sourceName: 'Bộ phận Xuất khẩu ROAR Coffee',
        sourceUrl: '',
        status: 'unconnected',
        dataTimestamp: null,
        syncedAt: nowIso,
        unitVi: 'Theo từng báo giá',
        unitEn: 'Per quotation',
        syncCadenceVi: 'Cập nhật trực tiếp từ bộ phận xuất khẩu ROAR Coffee',
        syncCadenceEn: 'Updated directly by the ROAR Coffee Export Desk',
        rows: [],
      },
    },
  };
}
