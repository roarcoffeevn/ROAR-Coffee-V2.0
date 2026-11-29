import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarCheck2,
  Check,
  Coffee,
  Compass,
  Flame,
  FlaskConical,
  Gift,
  HeartHandshake,
  MapPin,
  Share2,
  Sparkles,
  Trophy,
  Users,
  Wand2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { copyShareText } from '../lib/socialShare';
import { BrewCommunityFeed } from '../components/BrewCommunityFeed';
import { CoffeePassportStudio } from '../components/CoffeePassportStudio';
import { CoffeeSoulmateMatch } from '../components/CoffeeSoulmateMatch';
import { CoffeeTarotOracle } from '../components/CoffeeTarotOracle';
import { CommunityCuppingRoom } from '../components/CommunityCuppingRoom';
import { DailyCoffeePollCard } from '../components/DailyCoffeePollCard';
import { GroupOrderHub } from '../components/GroupOrderHub';
import { LuckyEnvelopeHub } from '../components/LuckyEnvelopeHub';
import { MascotBadgeVault } from '../components/MascotBadgeVault';
import { MascotClanWarHub } from '../components/MascotClanWarHub';
import { RecipeContestHub } from '../components/RecipeContestHub';
import { ReferralMilestonePanel } from '../components/ReferralMilestonePanel';
import { SevenDayHabitChallenge } from '../components/SevenDayHabitChallenge';
import { SmartRestockBirthdayHub } from '../components/SmartRestockBirthdayHub';
import { StoryCardGenerator } from '../components/StoryCardGeneratorModal';
import { SuspendedCoffeeWall } from '../components/SuspendedCoffeeWall';
import { VietnamCheckinMapHub } from '../components/VietnamCheckinMapHub';

export type CommunityHubTab =
  | 'feed'
  | 'match'
  | 'clan'
  | 'suspended'
  | 'habit7'
  | 'cupping'
  | 'poll'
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

const TAB_CANONICAL_PATH: Record<CommunityHubTab, string> = {
  feed: '/community',
  match: '/hop-gu-ca-phe',
  clan: '/dai-chien-bo-lac',
  suspended: '/ca-phe-treo',
  habit7: '/thu-thach-7-ngay',
  cupping: '/phong-thu-nem',
  poll: '/binh-chon-gu',
  lucky: '/chia-loc',
  recipes: '/cong-thuc',
  map: '/ban-do-roar',
  badges: '/huy-hieu',
  tarot: '/rut-que-ca-phe',
  group: '/mua-chung',
  passport: '/ho-chieu-ca-phe',
  restock: '/nhac-het-hat',
  referral: '/moi-ban',
  story: '/the-gu-story',
};

const VALID_TABS = new Set<string>(Object.keys(TAB_CANONICAL_PATH));

export const CommunityViralPage: React.FC<{ defaultTab?: CommunityHubTab }> = ({ defaultTab = 'feed' }) => {
  const { t, localePath } = useI18n();
  const { setCustomBreadcrumb, showToast } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [copiedLink, setCopiedLink] = useState(false);

  const resolveTab = (): CommunityHubTab => {
    const param = searchParams.get('tab');
    if (param && VALID_TABS.has(param)) {
      return param as CommunityHubTab;
    }
    if (searchParams.get('m') || searchParams.get('match')) return 'match';
    if (searchParams.get('clan')) return 'clan';
    if (searchParams.get('fromOrder') || searchParams.get('envelope') || searchParams.get('e')) {
      return 'lucky';
    }
    if (searchParams.get('boost')) return 'referral';
    if (searchParams.get('room') || searchParams.get('gdata')) return 'group';
    if (searchParams.get('gu')) return 'story';
    return defaultTab;
  };

  const [activeTab, setActiveTab] = useState<CommunityHubTab>(resolveTab);

  useEffect(() => {
    setActiveTab(resolveTab());
  }, [searchParams, defaultTab]);

  const tabs: Array<{ id: CommunityHubTab; vi: string; en: string; icon: React.ReactNode }> = [
    { id: 'feed', vi: 'Khoe Ly Sáng', en: 'Brew Feed', icon: <Coffee className="w-4 h-4" /> },
    { id: 'match', vi: 'Hợp Gu 2 Người', en: 'Coffee Match', icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'clan', vi: 'Đại Chiến 8 Bộ Lạc', en: '8 Clan War', icon: <Trophy className="w-4 h-4" /> },
    { id: 'suspended', vi: 'Cà Phê Treo', en: 'Suspended Cup', icon: <Gift className="w-4 h-4" /> },
    { id: 'habit7', vi: 'Thử Thách 7 Ngày', en: '7-Day Habit', icon: <CalendarCheck2 className="w-4 h-4" /> },
    { id: 'cupping', vi: 'Phòng Thử Nếm', en: 'Cupping Radar', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'poll', vi: 'Bình Chọn Gu', en: 'Daily Poll', icon: <Flame className="w-4 h-4" /> },
    { id: 'lucky', vi: 'Bao Lì Xì', en: 'Lucky Envelope', icon: <Gift className="w-4 h-4" /> },
    { id: 'recipes', vi: 'Thi Công Thức', en: 'Recipe Contest', icon: <Flame className="w-4 h-4" /> },
    { id: 'map', vi: 'Bản Đồ VN', en: 'Vietnam Map', icon: <MapPin className="w-4 h-4" /> },
    { id: 'badges', vi: '8 Huy Hiệu', en: '8 Badges', icon: <Award className="w-4 h-4" /> },
    { id: 'tarot', vi: 'Rút Quẻ Cà Phê', en: 'Coffee Tarot', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'group', vi: 'Đơn Nhóm Live', en: 'Group Order', icon: <Users className="w-4 h-4" /> },
    { id: 'passport', vi: 'Hộ Chiếu 8 Vùng', en: 'Coffee Passport', icon: <Compass className="w-4 h-4" /> },
    { id: 'restock', vi: 'Nhắc Hết Hạt & SN', en: 'Restock & B-Day', icon: <Bell className="w-4 h-4" /> },
    { id: 'referral', vi: 'Mời Bạn', en: 'Referral', icon: <Gift className="w-4 h-4" /> },
    { id: 'story', vi: 'Thẻ Story 9:16', en: '9:16 Story', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const activeTabMeta = useMemo(
    () => tabs.find((item) => item.id === activeTab) || tabs[0],
    [activeTab]
  );

  useEffect(() => {
    setCustomBreadcrumb([
      { labelVi: 'Cộng Đồng ROAR', labelEn: 'ROAR Community', to: '/community' },
      ...(activeTab !== 'feed'
        ? [{ labelVi: activeTabMeta.vi, labelEn: activeTabMeta.en }]
        : []),
    ]);
    return () => setCustomBreadcrumb(null);
  }, [setCustomBreadcrumb, activeTab, activeTabMeta]);

  const switchTab = (next: CommunityHubTab) => {
    setActiveTab(next);
    const targetPath = localePath(TAB_CANONICAL_PATH[next]);
    navigate(targetPath, { replace: false });
  };

  const currentShareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}${localePath(TAB_CANONICAL_PATH[activeTab])}`;
  }, [activeTab, localePath]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Editorial Header */}
      <header className="space-y-4 border-b border-[#202020]/10 dark:border-white/10 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
            {t('ROAR COFFEE® · Hệ sinh thái cộng đồng & lan tỏa tự nhiên', 'ROAR COFFEE® · Community & Viral Experience Hub')}
          </p>
          <button
            type="button"
            onClick={async () => {
              await copyShareText(currentShareUrl);
              setCopiedLink(true);
              showToast(
                t(
                  `Đã sao chép đường dẫn riêng: ${TAB_CANONICAL_PATH[activeTab]}`,
                  `Copied shareable URL: ${TAB_CANONICAL_PATH[activeTab]}`
                )
              );
              window.setTimeout(() => setCopiedLink(false), 2200);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#F8F5EF] dark:bg-[#16221C] border border-[#202020]/12 dark:border-white/15 hover:border-[#00552B] dark:hover:border-[#C6A667] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" /> : <Share2 className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />}
            <span>
              {copiedLink
                ? t('Đã chép link!', 'Copied!')
                : `${t('Chép link mục này', 'Copy Direct Link')} (${TAB_CANONICAL_PATH[activeTab]})`}
            </span>
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="text-2xl sm:text-4xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
              {t('Cộng Đồng Yêu Cà Phê & Trải Nghiệm Tương Tác ROAR', 'ROAR Coffee Community & Interactive Ritual Hub')}
            </h1>
            <p className="text-sm text-[#202020]/70 dark:text-[#F1EFEA]/70 leading-relaxed">
              {t(
                'Mỗi tính năng đều có đường dẫn riêng để bạn chia sẻ trực tiếp lên Facebook, Zalo, TikTok: So độ hợp gu 2 người, Đại chiến 8 Bộ Lạc Linh Vật, Bức tường Cà Phê Treo, Thử thách 7 ngày và Phòng thử nếm Radar cộng đồng.',
                'Every feature has its own shareable URL: Two-Person Coffee Match, 8-Mascot Clan War, Suspended Coffee Wall, 7-Day Ritual Challenge, Community Cupping Radar, and more.'
              )}
            </p>
          </div>

          {/* Segmented Navigation */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#16221C] p-1.5 rounded-xl border border-[#202020]/10 dark:border-white/10">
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
      {activeTab === 'feed' && (
        <div className="space-y-6">
          <DailyCoffeePollCard compact />
          <BrewCommunityFeed />
        </div>
      )}
      {activeTab === 'match' && <CoffeeSoulmateMatch />}
      {activeTab === 'clan' && <MascotClanWarHub />}
      {activeTab === 'suspended' && <SuspendedCoffeeWall />}
      {activeTab === 'habit7' && <SevenDayHabitChallenge />}
      {activeTab === 'cupping' && <CommunityCuppingRoom />}
      {activeTab === 'poll' && <DailyCoffeePollCard />}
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
