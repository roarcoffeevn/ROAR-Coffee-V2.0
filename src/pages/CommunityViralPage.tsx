import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, Bell, Coffee, Compass, Flame, Gift, MapPin, Sparkles, Users, Wand2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { BrewCommunityFeed } from '../components/BrewCommunityFeed';
import { CoffeePassportStudio } from '../components/CoffeePassportStudio';
import { CoffeeTarotOracle } from '../components/CoffeeTarotOracle';
import { GroupOrderHub } from '../components/GroupOrderHub';
import { LuckyEnvelopeHub } from '../components/LuckyEnvelopeHub';
import { MascotBadgeVault } from '../components/MascotBadgeVault';
import { RecipeContestHub } from '../components/RecipeContestHub';
import { ReferralMilestonePanel } from '../components/ReferralMilestonePanel';
import { SmartRestockBirthdayHub } from '../components/SmartRestockBirthdayHub';
import { StoryCardGenerator } from '../components/StoryCardGeneratorModal';
import { VietnamCheckinMapHub } from '../components/VietnamCheckinMapHub';

type HubTab =
  | 'feed'
  | 'tarot'
  | 'group'
  | 'passport'
  | 'restock'
  | 'referral'
  | 'story'
  | 'lucky'
  | 'recipes'
  | 'map'
  | 'badges';

export const CommunityViralPage: React.FC<{ defaultTab?: HubTab }> = ({ defaultTab = 'feed' }) => {
  const { t } = useI18n();
  const { setCustomBreadcrumb } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveTab = (): HubTab => {
    const param = searchParams.get('tab');
    if (
      param === 'feed' ||
      param === 'tarot' ||
      param === 'group' ||
      param === 'passport' ||
      param === 'restock' ||
      param === 'referral' ||
      param === 'story' ||
      param === 'lucky' ||
      param === 'recipes' ||
      param === 'map' ||
      param === 'badges'
    ) {
      return param;
    }
    if (searchParams.get('fromOrder') || searchParams.get('envelope') || searchParams.get('e')) {
      return 'lucky';
    }
    if (searchParams.get('boost')) return 'referral';
    if (searchParams.get('room') || searchParams.get('gdata')) return 'group';
    if (searchParams.get('gu')) return 'story';
    return defaultTab;
  };

  const [activeTab, setActiveTab] = useState<HubTab>(resolveTab);

  useEffect(() => {
    setActiveTab(resolveTab());
  }, [searchParams, defaultTab]);

  useEffect(() => {
    setCustomBreadcrumb([{ labelVi: 'Cộng Đồng & Lan Tỏa ROAR', labelEn: 'ROAR Community & Viral Hub' }]);
    return () => setCustomBreadcrumb(null);
  }, [setCustomBreadcrumb]);

  const switchTab = (next: HubTab) => {
    setActiveTab(next);
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  const tabs: Array<{ id: HubTab; vi: string; en: string; icon: React.ReactNode }> = [
    { id: 'feed', vi: 'Khoe Ly Sáng', en: 'Brew Feed', icon: <Coffee className="w-4 h-4" /> },
    { id: 'lucky', vi: 'Bao Lì Xì', en: 'Lucky Envelope', icon: <Gift className="w-4 h-4" /> },
    { id: 'recipes', vi: 'Thi Công Thức', en: 'Recipe Contest', icon: <Flame className="w-4 h-4" /> },
    { id: 'map', vi: 'Bản Đồ VN', en: 'Vietnam Map', icon: <MapPin className="w-4 h-4" /> },
    { id: 'badges', vi: '7 Huy Hiệu', en: '7 Badges', icon: <Award className="w-4 h-4" /> },
    { id: 'tarot', vi: 'Rút Quẻ Cà Phê', en: 'Coffee Tarot', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'group', vi: 'Đơn Nhóm Live', en: 'Group Order', icon: <Users className="w-4 h-4" /> },
    { id: 'passport', vi: 'Hộ Chiếu 8 Vùng', en: 'Coffee Passport', icon: <Compass className="w-4 h-4" /> },
    { id: 'restock', vi: 'Nhắc Hết Hạt & SN', en: 'Restock & B-Day', icon: <Bell className="w-4 h-4" /> },
    { id: 'referral', vi: 'Mời Bạn', en: 'Referral', icon: <Gift className="w-4 h-4" /> },
    { id: 'story', vi: 'Thẻ Story 9:16', en: '9:16 Story', icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Editorial Header */}
      <header className="space-y-4 border-b border-[#202020]/10 dark:border-white/10 pb-6">
        <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
          {t('ROAR COFFEE® · Hệ sinh thái cộng đồng & trải nghiệm giữ chân', 'ROAR COFFEE® · Community & Retention Experience Hub')}
        </p>
        <div className="flex flex-col gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="text-2xl sm:text-4xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
              {t('Cộng Đồng Yêu Cà Phê & Trải Nghiệm Tương Tác ROAR', 'ROAR Coffee Community & Interactive Ritual Hub')}
            </h1>
            <p className="text-sm text-[#202020]/70 dark:text-[#F1EFEA]/70 leading-relaxed">
              {t(
                'Gửi Bao Lì Xì chia lộc 5 bạn bè, thi công thức pha chế tuần, ghim ly cà phê lên Bản đồ Việt Nam, sưu tập 7 Huy hiệu Linh vật, rút quẻ cà phê hay gom đơn nhóm trực tiếp.',
                'Share 5-slot Lucky Envelopes, enter weekly brew recipe contests, pin your cup on the Vietnam Coffee Map, unlock all 7 Mascot Badges, draw Coffee Tarot, or host live team group orders.'
              )}
            </p>
          </div>

          {/* Segmented Navigation */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#16221C] p-1.5 rounded-xl border border-[#202020]/10 dark:border-white/10 w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#00552B] text-white'
                    : 'text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                }`}
              >
                {tab.icon}
                <span>{t(tab.vi, tab.en)}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Active Feature Panel */}
      {activeTab === 'feed' && <BrewCommunityFeed />}
      {activeTab === 'lucky' && <LuckyEnvelopeHub />}
      {activeTab === 'recipes' && <RecipeContestHub />}
      {activeTab === 'map' && <VietnamCheckinMapHub />}
      {activeTab === 'badges' && <MascotBadgeVault />}
      {activeTab === 'tarot' && <CoffeeTarotOracle />}
      {activeTab === 'group' && <GroupOrderHub />}
      {activeTab === 'passport' && <CoffeePassportStudio />}
      {activeTab === 'restock' && <SmartRestockBirthdayHub />}
      {activeTab === 'referral' && <ReferralMilestonePanel />}
      {activeTab === 'story' && (
        <StoryCardGenerator
          mode="inline"
          initialArchetypeSlug={searchParams.get('gu') || 'tiger'}
        />
      )}
    </div>
  );
};
