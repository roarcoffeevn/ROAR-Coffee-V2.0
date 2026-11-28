import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Coffee,
  MapPin,
  Send,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import {
  loadVietnamCheckins,
  submitVietnamCheckin,
  VIETNAM_COFFEE_CITIES,
  type VietnamCheckinEntry,
  type VietnamCityPin,
} from '../lib/engagementCloudService';
import { gameSound } from './games/RoarGamesSound';

export const VietnamCheckinMapHub: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { user, setPendingVoucherCode, showToast } = useStore();
  const navigate = useNavigate();

  const [checkins, setCheckins] = useState<VietnamCheckinEntry[]>([]);
  const [selectedCity, setSelectedCity] = useState<VietnamCityPin>(VIETNAM_COFFEE_CITIES[8]); // TP.HCM default
  const [displayName, setDisplayName] = useState<string>(user?.fullName || '');
  const [drinkName, setDrinkName] = useState<string>('Phin Sữa Đá Robusta Cư M\'gar');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [justCheckedIn, setJustCheckedIn] = useState<boolean>(false);

  useEffect(() => {
    loadVietnamCheckins().then(setCheckins);
  }, []);

  useEffect(() => {
    if (user?.fullName && !displayName) setDisplayName(user.fullName);
  }, [user]);

  const cityCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of VIETNAM_COFFEE_CITIES) map[c.id] = c.baseCount;
    for (const entry of checkins) {
      map[entry.cityId] = (map[entry.cityId] || 0) + 1;
    }
    return map;
  }, [checkins]);

  const totalCheckins = useMemo(
    () => Object.values(cityCounts).reduce((a, b) => a + b, 0),
    [cityCounts]
  );

  const cityCheckins = useMemo(
    () => checkins.filter((c) => c.cityId === selectedCity.id),
    [checkins, selectedCity]
  );

  const topCities = useMemo(
    () =>
      [...VIETNAM_COFFEE_CITIES]
        .sort((a, b) => (cityCounts[b.id] || 0) - (cityCounts[a.id] || 0))
        .slice(0, 5),
    [cityCounts]
  );

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { entry } = await submitVietnamCheckin({
        displayName: displayName.trim() || t('Người Yêu ROAR', 'ROAR Lover'),
        cityId: selectedCity.id,
        cityName: selectedCity.nameVi,
        drinkName: drinkName.trim() || selectedCity.signatureDrink,
        note: note.trim() || t(`Chào buổi sáng từ ${selectedCity.nameVi}!`, `Good morning from ${selectedCity.nameEn}!`),
      });
      setCheckins((prev) => [entry, ...prev]);
      setNote('');
      setJustCheckedIn(true);
      setPendingVoucherCode('ROARMAP10');
      gameSound.playWin();
      showToast(
        t(
          `Đã thắp sáng ${selectedCity.nameVi} trên Bản Đồ ROAR! Tặng bạn mã ROARMAP10 (-10%)`,
          `Lit up ${selectedCity.nameEn} on the ROAR Map! Code ROARMAP10 (10% OFF) saved!`
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-[#0B140F] text-[#F8F5EF] p-6 sm:p-8 border border-[#C6A667]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E8C984]">
            {t('BẢN ĐỒ CỘNG ĐỒNG TRỰC TIẾP · 12 TỈNH THÀNH', 'LIVE COMMUNITY MAP · ACROSS VIETNAM')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-balance">
            {t('Bản Đồ Người Uống ROAR Khắp Việt Nam', 'ROAR Coffee Drinkers Across Vietnam')}
          </h2>
          <p className="text-sm text-[#F8F5EF]/75 leading-relaxed">
            {t(
              'Chạm vào tỉnh thành của bạn và Check-in ly cà phê sáng để thắp sáng bản đồ hình chữ S. Nhận ngay mã ưu đãi ROARMAP10 (-10%) cho đơn hàng kế tiếp!',
              'Tap your city and check in your morning ROAR cup to light up the Vietnam map. Earn an instant 10% OFF code (ROARMAP10)!'
            )}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="px-4 py-3 rounded-xl bg-white/5 border border-[#C6A667]/30 text-center">
            <div className="text-2xl font-extrabold text-[#E8C984] tabular-nums">
              {totalCheckins.toLocaleString('vi-VN')}
            </div>
            <div className="text-[11px] text-white/70">
              {t('Ly ROAR đã thắp sáng', 'Cups Lit Up')}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-center">
            <div className="text-2xl font-extrabold text-emerald-300 tabular-nums">12</div>
            <div className="text-[11px] text-white/70">
              {t('Điểm cầu nổi bật', 'Active Cities')}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Vietnam SVG Map + Check-in Form & Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_1fr] gap-6 items-start">
        {/* Stylized SVG Map of Vietnam */}
        <div className="rounded-2xl bg-[#0D1A14] border border-[#C6A667]/30 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#F1EFEA]/80">
            <span className="font-semibold text-[#E8C984] flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              {t('Chọn tỉnh/thành trên bản đồ', 'Tap any city pin')}
            </span>
            <span className="font-mono text-[11px] text-emerald-300">
              {lang === 'vi' ? selectedCity.nameVi : selectedCity.nameEn}
            </span>
          </div>

          <div className="relative w-full aspect-[1/1.75] max-h-[580px] mx-auto">
            <svg viewBox="0 0 320 620" className="w-full h-full">
              <defs>
                <radialGradient id="roarPinGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#E8C984" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#E8C984" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Stylized S-curve silhouette of Vietnam mainland + islands */}
              <path
                d="M118,52 C142,42 184,56 202,86 C214,108 206,134 188,150 C172,166 164,194 176,226 C188,256 210,282 224,316 C238,350 248,396 244,442 C240,480 218,516 186,544 C162,566 134,584 114,578 C98,572 100,552 114,536 C126,522 146,506 154,484 C164,458 166,422 162,386 C158,348 152,312 138,278 C124,244 106,210 104,174 C102,138 92,70 118,52 Z"
                fill="#143225"
                stroke="#C6A667"
                strokeOpacity="0.45"
                strokeWidth="2"
              />
              {/* Phu Quoc Island */}
              <ellipse cx="82" cy="558" rx="9" ry="14" fill="#143225" stroke="#C6A667" strokeOpacity="0.5" strokeWidth="1.5" />
              {/* Hoang Sa & Truong Sa subtle markers */}
              <circle cx="272" cy="296" r="3" fill="#C6A667" fillOpacity="0.45" />
              <text x="272" y="310" textAnchor="middle" fill="#C6A667" fillOpacity="0.55" fontSize="7" fontFamily="monospace">Hoàng Sa</text>
              <circle cx="278" cy="492" r="3" fill="#C6A667" fillOpacity="0.45" />
              <text x="278" y="506" textAnchor="middle" fill="#C6A667" fillOpacity="0.55" fontSize="7" fontFamily="monospace">Trường Sa</text>

              {/* Connecting aroma route line */}
              <polyline
                fill="none"
                stroke="#C6A667"
                strokeOpacity="0.22"
                strokeDasharray="4 4"
                strokeWidth="1.5"
                points="146,112 175,274 196,300 196,422 204,468 162,516 132,556"
              />

              {/* Interactive City Pins */}
              {VIETNAM_COFFEE_CITIES.map((city) => {
                const isSelected = selectedCity.id === city.id;
                const count = cityCounts[city.id] || 0;
                const radius = isSelected ? 10 : Math.min(8, 4.5 + count / 160);
                return (
                  <g
                    key={city.id}
                    onClick={() => {
                      setSelectedCity(city);
                      setDrinkName(city.signatureDrink);
                      gameSound.playClick();
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={city.x}
                      cy={city.y}
                      r={isSelected ? 24 : 15}
                      fill="url(#roarPinGlow)"
                      opacity={isSelected ? 0.95 : 0.5}
                    />
                    <circle
                      cx={city.x}
                      cy={city.y}
                      r={radius}
                      fill={isSelected ? '#E8C984' : '#4CE09B'}
                      stroke="#0B140F"
                      strokeWidth="2"
                    />
                    <text
                      x={city.x + (city.x > 180 ? -12 : 12)}
                      y={city.y + 4}
                      textAnchor={city.x > 180 ? 'end' : 'start'}
                      fill={isSelected ? '#FFF4D4' : '#D5E5DC'}
                      fontSize={isSelected ? '11' : '9.5'}
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {lang === 'vi' ? city.nameVi : city.nameEn}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Side: Selected City Check-in + Top Cities + Live Feed */}
        <div className="space-y-5">
          {/* Check-in Card */}
          <form
            onSubmit={handleCheckin}
            className="rounded-2xl bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#00552B] dark:text-[#C6A667]">
                  {t(`CHECK-IN TẠI ${selectedCity.nameVi.toUpperCase()}`, `CHECK IN · ${selectedCity.nameEn.toUpperCase()}`)}
                </p>
                <h3 className="text-lg font-bold text-[#202020] dark:text-[#F1EFEA]">
                  {t(
                    `${(cityCounts[selectedCity.id] || 0).toLocaleString('vi-VN')} ly ROAR tại ${selectedCity.nameVi}`,
                    `${(cityCounts[selectedCity.id] || 0).toLocaleString()} ROAR cups in ${selectedCity.nameEn}`
                  )}
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
                {t('Gu phổ biến:', 'Top pick:')} {selectedCity.signatureDrink}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('Tên hiển thị của bạn', 'Your display name')}
                className="px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 text-sm text-[#202020] dark:text-[#F1EFEA]"
              />
              <input
                type="text"
                required
                value={drinkName}
                onChange={(e) => setDrinkName(e.target.value)}
                placeholder={t('Món ROAR bạn đang thưởng thức', 'Your ROAR cup')}
                className="px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 text-sm text-[#202020] dark:text-[#F1EFEA]"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t(`Gửi lời chào buổi sáng từ ${selectedCity.nameVi}...`, `Morning note from ${selectedCity.nameEn}...`)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 text-sm text-[#202020] dark:text-[#F1EFEA]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? t('Đang gửi...', 'Sending...') : t('Thắp sáng bản đồ (-10%)', 'Check-in (-10%)')}
              </button>
            </div>

            {justCheckedIn && (
              <div className="rounded-xl bg-[#00552B]/10 dark:bg-[#C6A667]/15 border border-[#00552B]/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {t('Đã tặng mã ROARMAP10 (-10%) vào giỏ hàng của bạn!', 'ROARMAP10 (10% OFF) saved to your cart!')}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(localePath('/shop'))}
                  className="px-3 py-1.5 rounded-lg bg-[#00552B] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {t('Mua hạt ngay', 'Shop Now')}
                </button>
              </div>
            )}
          </form>

          {/* Top 5 Coffee Cities Leaderboard */}
          <div className="rounded-2xl bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#00552B] dark:text-[#C6A667] flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              {t('Top 5 tỉnh thành yêu ROAR nhất', 'Top 5 ROAR Coffee Cities')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {topCities.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCity(c)}
                  className={`rounded-xl p-2.5 border text-left transition-colors cursor-pointer ${
                    selectedCity.id === c.id
                      ? 'bg-[#00552B] text-white border-[#00552B]'
                      : 'bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020] dark:text-[#F1EFEA] border-[#202020]/10 dark:border-white/10'
                  }`}
                >
                  <div className="text-[10px] font-mono opacity-75">#{idx + 1}</div>
                  <div className="text-xs font-bold truncate">{lang === 'vi' ? c.nameVi : c.nameEn}</div>
                  <div className="text-[11px] font-mono tabular-nums opacity-85">
                    {(cityCounts[c.id] || 0).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Live Check-in Stream */}
          <div className="rounded-2xl bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#202020]/75 dark:text-[#F1EFEA]/75 flex items-center gap-1.5">
                <Coffee className="w-4 h-4 text-[#C6A667]" />
                {t('Nhật ký check-in mới nhất toàn quốc', 'Latest Nationwide Check-ins')}
              </h3>
              <span className="text-[11px] text-[#00552B] dark:text-[#C6A667]">
                {cityCheckins.length > 0
                  ? t(`${cityCheckins.length} bài gần đây ở ${selectedCity.nameVi}`, `${cityCheckins.length} recent in ${selectedCity.nameEn}`)
                  : ''}
              </span>
            </div>
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {checkins.slice(0, 12).map((item) => (
                <div
                  key={item.checkinId}
                  className="rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/10 dark:border-white/10 p-3 flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-[#202020] dark:text-[#F1EFEA]">
                      {item.displayName}{' '}
                      <span className="font-normal text-[#00552B] dark:text-[#C6A667]">
                        · {item.cityName}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#202020]/80 dark:text-[#F1EFEA]/80">
                      ☕ {item.drinkName}
                    </div>
                    {item.note && (
                      <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65">{item.note}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
