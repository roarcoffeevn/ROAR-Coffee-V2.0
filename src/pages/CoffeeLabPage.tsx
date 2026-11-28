import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Gift, Sparkles, Timer } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { CoffeeTasteQuiz } from '../components/CoffeeTasteQuizModal';
import { FlavorWheelExplorer } from '../components/FlavorWheelExplorer';
import { GiftBoxBuilder } from '../components/GiftBoxBuilder';
import { LiveBrewTimer } from '../components/LiveBrewTimer';

type LabTab = 'quiz' | 'wheel' | 'giftbox' | 'timer';

export const CoffeeLabPage: React.FC<{ defaultTab?: LabTab }> = ({ defaultTab = 'quiz' }) => {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as LabTab | null;

  const [activeTab, setActiveTab] = useState<LabTab>(() => {
    if (tabParam && ['quiz', 'wheel', 'giftbox', 'timer'].includes(tabParam)) return tabParam;
    return defaultTab;
  });

  useEffect(() => {
    if (tabParam && ['quiz', 'wheel', 'giftbox', 'timer'].includes(tabParam)) {
      setActiveTab(tabParam);
    } else {
      setActiveTab(defaultTab);
    }
  }, [tabParam, defaultTab]);

  const selectTab = (tab: LabTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const tabs: Array<{ key: LabTab; icon: React.ComponentType<{ className?: string }>; labelVi: string; labelEn: string }> = [
    { key: 'quiz', icon: Sparkles, labelVi: 'Tìm Gu Cà Phê 30s', labelEn: '30s Taste Quiz' },
    { key: 'wheel', icon: Compass, labelVi: 'Bánh Xe Hương Vị', labelEn: 'Flavor Wheel' },
    { key: 'giftbox', icon: Gift, labelVi: 'Thiết Kế Hộp Quà', labelEn: 'Custom Gift Box' },
    { key: 'timer', icon: Timer, labelVi: 'Đồng Hồ Pha Chế', labelEn: 'Live Brew Timer' },
  ];

  return (
    <div className="bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020] dark:text-[#F1EFEA] min-h-[75vh]">
      <div className="bg-[#003D25] text-[#F8F5EF] border-b border-[#C6A667]/25">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-9 space-y-5">
          <div className="max-w-3xl space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#C6A667]">
              ROAR COFFEE® · {t('TRẢI NGHIỆM CẢM QUAN & CÁ NHÂN HÓA', 'SENSORY LAB & PERSONALIZATION')}
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
              {t('Tìm Đúng Gu Cà Phê, Khám Phá Hương Vị & Tự Tạo Hộp Quà', 'Discover Your Taste, Explore Flavors & Build Custom Gift Boxes')}
            </h1>
            <p className="text-xs sm:text-sm text-[#F8F5EF]/80 leading-relaxed">
              {t(
                'Bốn công cụ chuyên biệt giúp bạn chọn đúng dòng hạt ROAR chỉ trong 30 giây, pha chuẩn từng giọt mỗi sáng và tự tay thiết kế hộp quà kèm thiệp chúc mừng.',
                'Four interactive coffee craft tools to match your ideal ROAR roast in 30 seconds, time every pour, and design bespoke gift boxes.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#C6A667] text-[#111111]'
                      : 'bg-white/10 text-[#F8F5EF] hover:bg-white/18'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t(item.labelVi, item.labelEn)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'quiz' && <CoffeeTasteQuiz />}
        {activeTab === 'wheel' && <FlavorWheelExplorer />}
        {activeTab === 'giftbox' && <GiftBoxBuilder />}
        {activeTab === 'timer' && <LiveBrewTimer />}
      </div>
    </div>
  );
};
