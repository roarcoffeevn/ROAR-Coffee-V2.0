import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Box } from 'lucide-react';
import { stripLocalePrefix, useI18n } from '../../i18n/I18nContext';
import { hasPendingDailyRewards } from '../../lib/roarCubeStore';

export const FloatingGameLauncher: React.FC = () => {
  const { t, localePath } = useI18n();
  const { pathname } = useLocation();
  const [hasUnclaimed, setHasUnclaimed] = useState(() => hasPendingDailyRewards());

  useEffect(() => {
    const sync = () => setHasUnclaimed(hasPendingDailyRewards());
    window.addEventListener('roar-cube-state-sync', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('roar-cube-state-sync', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const route = stripLocalePrefix(pathname);
  if (
    route.startsWith('/game') ||
    route.startsWith('/roar-cube') ||
    route.startsWith('/play') ||
    route.startsWith('/games') ||
    route.startsWith('/roar-play') ||
    route.startsWith('/admin') ||
    route.startsWith('/checkout')
  ) {
    return null;
  }

  const isProductRoute = route.startsWith('/product/');

  return (
    <Link
      to={localePath('/game')}
      aria-label={t('Mở ROAR Cube 3D săn Voucher miễn phí', 'Launch ROAR Cube 3D to win free vouchers')}
      className={`fixed bottom-[calc(126px+env(safe-area-inset-bottom,0px))] lg:bottom-[4.75rem] left-4 sm:left-5 z-[38] group ${
        isProductRoute ? 'hidden lg:inline-flex' : 'inline-flex'
      } items-center gap-2 pl-2 pr-2.5 py-1.5 sm:pl-2.5 sm:pr-3.5 sm:py-2 rounded-2xl bg-[#082416] hover:bg-[#00552B] text-[#F8F5EF] border border-[#C6A667]/55 shadow-lg transition-all`}
    >
      <span className="relative w-8 h-8 rounded-xl bg-[#C6A667]/20 border border-[#C6A667]/45 flex items-center justify-center shrink-0">
        <Box className="w-4 h-4 text-[#C6A667]" />
        {hasUnclaimed && (
          <span
            aria-label={t('Có quà điểm danh hoặc vòng quay miễn phí hôm nay', 'Unclaimed daily check-in or lucky wheel')}
            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-600 text-[9px] font-extrabold text-white flex items-center justify-center border border-[#082416]"
          >
            !
          </span>
        )}
      </span>
      <span className="leading-tight text-left">
        <span className="block text-[11px] font-extrabold text-[#C6A667] whitespace-nowrap">ROAR Cube 3D</span>
        <span className="block text-[10px] text-[#F8F5EF]/80 whitespace-nowrap">
          {hasUnclaimed ? t('Nhận quà hôm nay', 'Claim Daily Gift') : t('Săn Voucher Free', 'Win Vouchers')}
        </span>
      </span>
    </Link>
  );
};
