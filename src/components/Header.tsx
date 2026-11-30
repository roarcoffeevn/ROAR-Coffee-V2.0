import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, ChevronRight, Menu, Monitor, Moon, Search, ShoppingBag, Sun, User, X, Phone, Mail } from 'lucide-react';
import { AdaptiveLogo } from './AdaptiveLogo';
import { PWAInstallButton } from './PWAInstallPrompt';
import { stripLocalePrefix, useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { groupSubMenuItems, parseCmsMenus, type CmsMenuItem, type CmsSubMenuItem } from '../lib/cmsNavigation';

function isExternalHref(path: string): boolean {
  return /^https?:\/\//i.test(path);
}

export const Header: React.FC = () => {
  const { lang, setLang, t, localePath } = useI18n();
  const { cartCount, setCartOpen, user, theme, themeMode, setThemeMode, toggleTheme, settings } = useStore();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const cleanPath = stripLocalePrefix(pathname);

  const [openMegaId, setOpenMegaId] = useState<string | null>(null);
  const [activeLevel2GroupKey, setActiveLevel2GroupKey] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState<string | null>('m-coffee');
  const [drawerSubExpanded, setDrawerSubExpanded] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickbarPaused, setQuickbarPaused] = useState(false);

  useEffect(() => {
    setActiveLevel2GroupKey(null);
  }, [openMegaId]);

  const allMenus = useMemo(() => parseCmsMenus(settings.cms_menus_json), [settings.cms_menus_json]);

  const headerMenus = useMemo(
    () => allMenus.filter((m) => m.location === 'header' && m.visible),
    [allMenus]
  );

  const quickBarMenus = useMemo(
    () => allMenus.filter((m) => m.location === 'header_quickbar' && m.visible),
    [allMenus]
  );

  const activeMegaItem: CmsMenuItem | null = useMemo(() => {
    if (!openMegaId) return null;
    const found = headerMenus.find((m) => m.id === openMegaId);
    if (!found) return null;
    const visibleChildren = (found.children || []).filter((c) => c.visible !== false);
    return visibleChildren.length > 0 ? found : null;
  }, [headerMenus, openMegaId]);

  const activeMegaGroups = useMemo(() => {
    if (!activeMegaItem?.children?.length) return [];
    return groupSubMenuItems(activeMegaItem.children);
  }, [activeMegaItem]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    setDrawerOpen(false);
    navigate(`${localePath('/shop')}?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const closeAll = () => {
    setOpenMegaId(null);
    setActiveLevel2GroupKey(null);
    setDrawerOpen(false);
  };

  const renderNavLink = (
    item: { path: string; labelVi: string; labelEn: string; openInNewTab?: boolean },
    className: string,
    onMouseEnter?: () => void,
    tabIndex?: number
  ) => {
    const label = lang === 'vi' ? item.labelVi : item.labelEn;
    if (isExternalHref(item.path) || item.openInNewTab) {
      return (
        <a
          href={isExternalHref(item.path) ? item.path : localePath(item.path)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={closeAll}
          onMouseEnter={onMouseEnter}
          tabIndex={tabIndex}
          className={className}
        >
          {label}
        </a>
      );
    }
    return (
      <Link to={localePath(item.path)} onClick={closeAll} onMouseEnter={onMouseEnter} tabIndex={tabIndex} className={className}>
        {label}
      </Link>
    );
  };

  const renderSubLink = (sub: CmsSubMenuItem, extraClass = '') => {
    const label = lang === 'vi' ? sub.labelVi : sub.labelEn;
    const baseClass = sub.highlight
      ? `font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline ${extraClass}`
      : `hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors ${extraClass}`;
    if (isExternalHref(sub.path) || sub.openInNewTab) {
      return (
        <a
          href={isExternalHref(sub.path) ? sub.path : localePath(sub.path)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={closeAll}
          className={baseClass}
        >
          {label}
        </a>
      );
    }
    return (
      <Link to={localePath(sub.path)} onClick={closeAll} className={baseClass}>
        {label}
      </Link>
    );
  };

  const showCoffeeCatalogCard = activeMegaItem?.id === 'm-coffee';
  const desktopMegaGridCols = (() => {
    const totalCols = activeMegaGroups.length + (showCoffeeCatalogCard ? 1 : 0);
    if (totalCols >= 4) return 'grid-cols-4';
    if (totalCols === 3) return 'grid-cols-3';
    if (totalCols === 2) return 'grid-cols-2';
    return 'grid-cols-1 max-w-md';
  })();

  return (
    <>
      <header
        onMouseLeave={() => setOpenMegaId(null)}
        className="sticky top-0 z-40 bg-[#F8F5EF]/95 dark:bg-[#0E1512]/95 backdrop-blur-md border-b border-[#202020]/10 dark:border-white/10 pt-safe transition-colors"
      >
        {/* Desktop Header */}
        <div className="hidden lg:flex max-w-[1280px] mx-auto px-6 h-[82px] items-center justify-between gap-8">
          <Link to={localePath('/')} onClick={closeAll} className="shrink-0 flex items-center">
            <AdaptiveLogo variant="horizontal" surface={theme === 'dark' ? 'dark' : 'light'} size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-7 text-sm font-medium text-[#202020] dark:text-[#F1EFEA]">
            {headerMenus.map((item) => {
              const visibleChildren = (item.children || []).filter((c) => c.visible !== false);
              const hasChildren = visibleChildren.length > 0;
              const isHashOnly = item.path.startsWith('#') || !item.path.trim();
              const label = lang === 'vi' ? item.labelVi : item.labelEn;

              if (!hasChildren) {
                return (
                  <React.Fragment key={item.id}>
                    {renderNavLink(
                      item,
                      'whitespace-nowrap shrink-0 hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors py-2',
                      () => setOpenMegaId(null)
                    )}
                  </React.Fragment>
                );
              }

              return (
                <div key={item.id} className="relative" onMouseEnter={() => setOpenMegaId(item.id)}>
                  {isHashOnly ? (
                    <button
                      type="button"
                      onClick={() => setOpenMegaId(openMegaId === item.id ? null : item.id)}
                      className="flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors py-2 cursor-pointer"
                      aria-expanded={openMegaId === item.id}
                    >
                      <span>{label}</span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                    </button>
                  ) : (
                    <Link
                      to={localePath(item.path)}
                      onClick={closeAll}
                      className="flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors py-2"
                      aria-expanded={openMegaId === item.id}
                    >
                      <span>{label}</span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                    </Link>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              aria-label={t('Tìm kiếm sản phẩm', 'Search products')}
              className="p-2 text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                themeMode === 'system'
                  ? t('Giao diện theo hệ thống — bấm để chuyển Sáng', 'System Theme — click for Light Mode')
                  : themeMode === 'light'
                    ? t('Chế độ Sáng — bấm để chuyển Tối', 'Light Mode — click for Dark Mode')
                    : t('Chế độ Tối — bấm để theo hệ thống', 'Dark Mode — click for System Theme')
              }
              title={
                themeMode === 'system'
                  ? t('Theo thiết bị (Tự động Sáng/Tối)', 'System Auto (Matches device)')
                  : themeMode === 'light'
                    ? t('Chế độ Sáng', 'Light Mode')
                    : t('Chế độ Tối', 'Dark Mode')
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#202020]/15 dark:border-white/15 text-[#202020] dark:text-[#C6A667] hover:bg-[#202020]/5 dark:hover:bg-white/10 transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
            >
              {themeMode === 'system' ? (
                <Monitor className="w-3.5 h-3.5" />
              ) : themeMode === 'dark' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
              <span>
                {themeMode === 'system'
                  ? t('Hệ thống', 'Auto')
                  : themeMode === 'dark'
                    ? t('Tối', 'Dark')
                    : t('Sáng', 'Light')}
              </span>
            </button>

            <div className="flex items-center border border-[#202020]/15 dark:border-white/15 rounded-md overflow-hidden text-xs font-medium">
              <button
                type="button"
                onClick={() => setLang('vi')}
                className={`px-2 py-1 transition-colors cursor-pointer ${
                  lang === 'vi'
                    ? 'bg-[#00552B] text-white'
                    : 'text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#202020] dark:hover:text-white'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#00552B] text-white'
                    : 'text-[#202020]/70 dark:text-[#F1EFEA]/70 hover:text-[#202020] dark:hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {user && (
              <Link
                to={`${localePath('/account')}?tab=notifications`}
                aria-label={t('Thông báo thành viên', 'Member notifications')}
                className="relative p-2 text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {(user.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C6A667] text-[#111111] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {user.unreadNotifications}
                  </span>
                )}
              </Link>
            )}

            <Link
              to={localePath('/account')}
              aria-label={t('Tài khoản thành viên', 'Member account')}
              className="p-2 text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors flex items-center gap-1.5"
            >
              <User className="w-4 h-4" />
              {user && <span className="text-xs font-medium max-w-[90px] truncate">{user.fullName.split(' ').slice(-1)[0]}</span>}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t('Mở giỏ hàng', 'Open shopping cart')}
              className="relative p-2 text-[#202020] dark:text-[#F1EFEA] hover:text-[#00552B] dark:hover:text-[#C6A667] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#00552B] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Compact Header (320px–430px & tablet) with centered vertical logo */}
        <div className="lg:hidden relative flex items-center justify-between h-[72px] px-2.5 sm:px-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={t('Mở menu điều hướng', 'Open navigation menu')}
            className="w-10 h-10 flex items-center justify-center text-[#202020] dark:text-[#F1EFEA] cursor-pointer shrink-0 z-10"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to={localePath('/')}
            onClick={closeAll}
            className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center py-1"
          >
            <AdaptiveLogo variant="vertical" surface={theme === 'dark' ? 'dark' : 'light'} darkTone="gold" size="xs" />
          </Link>

          <div className="flex items-center gap-1 shrink-0 z-10">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                themeMode === 'system'
                  ? t('Giao diện theo thiết bị', 'System Theme')
                  : themeMode === 'dark'
                    ? t('Chế độ Tối', 'Dark Mode')
                    : t('Chế độ Sáng', 'Light Mode')
              }
              title={
                themeMode === 'system'
                  ? t('Theo thiết bị (Tự động)', 'System Auto')
                  : themeMode === 'dark'
                    ? t('Chế độ Tối', 'Dark Mode')
                    : t('Chế độ Sáng', 'Light Mode')
              }
              className="w-8 h-8 flex items-center justify-center rounded border border-[#202020]/15 dark:border-white/15 text-[#202020] dark:text-[#C6A667] cursor-pointer"
            >
              {themeMode === 'system' ? (
                <Monitor className="w-3.5 h-3.5" />
              ) : themeMode === 'dark' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
              className="px-2 py-1 text-[11px] font-semibold border border-[#202020]/15 dark:border-white/15 rounded text-[#00552B] dark:text-[#C6A667] cursor-pointer"
            >
              {lang === 'vi' ? 'EN' : 'VI'}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t('Giỏ hàng', 'Cart')}
              className="relative w-9 h-9 flex items-center justify-center text-[#202020] dark:text-[#F1EFEA] cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#00552B] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Always-Visible Product Category Quick-Access Slow Carousel Bar (Managed via Admin CMS) */}
        {quickBarMenus.length > 0 && (
          <div
            className="bg-[#003D25] text-[#F8F5EF] border-t border-white/10"
            onTouchStart={() => setQuickbarPaused(true)}
            onTouchEnd={() => setQuickbarPaused(false)}
            onTouchCancel={() => setQuickbarPaused(false)}
          >
            <nav
              aria-label={t('Danh mục sản phẩm nhanh', 'Quick product categories')}
              className="relative max-w-[1280px] mx-auto overflow-hidden py-1.5 text-xs"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-12 z-10 bg-gradient-to-r from-[#003D25] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-12 z-10 bg-gradient-to-l from-[#003D25] to-transparent"
              />
              <div
                className="animate-quickbar-carousel items-center"
                data-paused={quickbarPaused ? 'true' : 'false'}
              >
                {[0, 1].map((loopIdx) => (
                  <div
                    key={loopIdx}
                    aria-hidden={loopIdx === 1 ? true : undefined}
                    className="flex items-center gap-1.5 sm:gap-2 pr-1.5 sm:pr-2 shrink-0"
                  >
                    {quickBarMenus.map((cat) => {
                      const active =
                        cleanPath === cat.path ||
                        (cat.path === '/coffee/green-coffee' && cleanPath === '/shop' && search.includes('category=green_bean')) ||
                        (cat.path === '/coffee/ca-phe-phin-giay' && cleanPath === '/shop' && (search.includes('category=drip_bag') || search.includes('category=ca-phe-phin-giay'))) ||
                        (cat.path === '/shop' && cleanPath === '/shop' && !search.includes('category='));
                      const cls = `px-3 py-1 rounded-md whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#C6A667] text-[#111111] font-bold'
                          : 'text-[#F8F5EF]/85 hover:text-white hover:bg-white/10 font-medium'
                      }`;
                      return (
                        <React.Fragment key={`${loopIdx}-${cat.id}`}>
                          {renderNavLink(cat, cls, undefined, loopIdx === 1 ? -1 : undefined)}
                        </React.Fragment>
                      );
                    })}
                  </div>
                ))}
              </div>
            </nav>
          </div>
        )}

        {/* Desktop Search Bar Dropdown */}
        {searchOpen && (
          <div className="hidden lg:block border-t border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C]">
            <form onSubmit={handleSearchSubmit} className="max-w-[1280px] mx-auto px-6 py-3 flex items-center gap-3">
              <Search className="w-4 h-4 text-[#202020]/50 dark:text-[#F1EFEA]/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Tìm theo tên cà phê, SKU (vd: RO-S18), Barcode EAN-13, CBU, hoặc vùng nguyên liệu...',
                  'Search coffee name, SKU (e.g. RO-S18), Barcode, CBU, or origin...'
                )}
                className="flex-1 text-sm bg-transparent focus:outline-none text-[#202020] dark:text-[#F1EFEA]"
                autoFocus
              />
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium bg-[#00552B] text-white rounded hover:bg-[#003D25] transition-colors cursor-pointer"
              >
                {t('Tìm kiếm', 'Search')}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-[#202020]/60 dark:text-[#F1EFEA]/60 hover:text-[#202020] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Dynamic Desktop Level-2 Mega Menu Dropdown (Managed via Admin CMS) */}
        {activeMegaItem && activeMegaGroups.length > 0 && (() => {
          const isCompactLevel2Flyout =
            activeMegaItem.id === 'm-discover' ||
            (activeMegaGroups.length >= 3 && (activeMegaItem.children?.length || 0) >= 12);

          if (isCompactLevel2Flyout) {
            const expandedGroup =
              activeMegaGroups.find((g) => g.key === activeLevel2GroupKey) || null;
            return (
              <div className="hidden lg:block border-t border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] shadow-lg">
                <div className="max-w-[1280px] mx-auto px-6 py-4">
                  <div className="flex items-start gap-5">
                    {/* Compact Level-2 Category Column (Children hidden until hover or click) */}
                    <div className="w-[270px] shrink-0 space-y-1">
                      <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#202020]/50 dark:text-[#F1EFEA]/50">
                        {t('Chọn danh mục để xổ mục con', 'Hover or click a category')}
                      </p>
                      {activeMegaGroups.map((group) => {
                        const isSelected = activeLevel2GroupKey === group.key;
                        return (
                          <button
                            key={group.key}
                            type="button"
                            onMouseEnter={() => setActiveLevel2GroupKey(group.key)}
                            onClick={() =>
                              setActiveLevel2GroupKey((prev) => (prev === group.key ? null : group.key))
                            }
                            aria-expanded={isSelected}
                            className={`w-full px-3 py-2.5 rounded-lg text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#00552B] text-white'
                                : 'text-[#202020] dark:text-[#F1EFEA] hover:bg-[#F8F5EF] dark:hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{lang === 'vi' ? group.groupVi : group.groupEn}</span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <span
                                className={`text-[10px] font-mono tabular-nums ${
                                  isSelected ? 'text-white/80' : 'text-[#202020]/45 dark:text-[#F1EFEA]/45'
                                }`}
                              >
                                {group.items.length}
                              </span>
                              <ChevronRight
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isSelected ? 'translate-x-0.5 text-[#C6A667]' : 'opacity-60'
                                }`}
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Right Panel: Revealed ONLY when a Level-2 category is hovered or clicked */}
                    {expandedGroup ? (
                      <div className="flex-1 min-w-0 pl-5 border-l border-[#202020]/10 dark:border-white/10 py-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#00552B] dark:text-[#C6A667] mb-3">
                          {lang === 'vi' ? expandedGroup.groupVi : expandedGroup.groupEn}
                        </p>
                        <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#202020]/85 dark:text-[#F1EFEA]/85">
                          {expandedGroup.items.map((sub) => (
                            <li key={sub.id} className="py-0.5">
                              {renderSubLink(sub, 'block')}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="flex-1 min-w-0 pl-5 border-l border-[#202020]/10 dark:border-white/10 py-6 flex items-center">
                        <p className="text-xs text-[#202020]/55 dark:text-[#F1EFEA]/55 leading-relaxed max-w-md">
                          {t(
                            'Di chuột hoặc nhấn vào từng danh mục bên trái để mở nhanh các trang Bản sắc, Pha chế, ROAR Coffee Lab, Tạp chí & Cộng đồng.',
                            'Hover or click any category on the left to reveal Brand Identity, Brewing, ROAR Coffee Lab, Journal, and Community pages.'
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="hidden lg:block border-t border-[#202020]/10 dark:border-white/10 bg-white dark:bg-[#16221C] shadow-lg">
              <div className={`max-w-[1280px] mx-auto px-6 py-8 grid ${desktopMegaGridCols} gap-8`}>
                {activeMegaGroups.map((group) => {
                  const useTwoColGrid = group.items.length >= 9 && activeMegaGroups.length >= 2;
                  return (
                    <div key={group.key}>
                      {(group.groupVi || group.groupEn) && (
                        <p className="text-xs font-semibold tracking-wider uppercase text-[#00552B] dark:text-[#C6A667] mb-3">
                          {lang === 'vi' ? group.groupVi : group.groupEn}
                        </p>
                      )}
                      <ul
                        className={
                          useTwoColGrid
                            ? 'grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#202020]/85 dark:text-[#F1EFEA]/85'
                            : 'space-y-2 text-sm text-[#202020]/85 dark:text-[#F1EFEA]/85'
                        }
                      >
                        {group.items.map((sub) => (
                          <li key={sub.id} className={useTwoColGrid && sub.highlight ? 'col-span-2 pt-1.5 border-t border-[#202020]/10 dark:border-white/10' : ''}>
                            {renderSubLink(sub)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}

                {showCoffeeCatalogCard && (
                  <div className="bg-[#F8F5EF] dark:bg-[#0E1512] p-5 rounded-lg flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#00552B] dark:text-[#C6A667] font-semibold uppercase tracking-wider mb-1">
                        {t('Danh mục toàn diện', 'Full Catalog')}
                      </p>
                      <p className="text-sm text-[#202020]/80 dark:text-[#F1EFEA]/80 leading-relaxed">
                        {t(
                          'Khám phá toàn bộ sản phẩm bán lẻ, nhân xanh 27 cấu hình B2B và ưu đãi thành viên.',
                          'Explore retail roasts, the 27-variant B2B green coffee matrix, and member offers.'
                        )}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 mt-4">
                      <Link
                        to={localePath('/shop')}
                        onClick={closeAll}
                        className="inline-flex justify-center px-4 py-2 bg-[#00552B] text-white text-xs font-medium rounded hover:bg-[#003D25] transition-colors"
                      >
                        {t('Tất cả sản phẩm', 'All Products')}
                      </Link>
                      <Link
                        to={localePath('/promotions')}
                        onClick={closeAll}
                        className="inline-flex justify-center px-4 py-2 border border-[#00552B]/30 dark:border-[#C6A667]/40 text-[#00552B] dark:text-[#C6A667] text-xs font-medium rounded hover:bg-[#00552B]/5 transition-colors"
                      >
                        {t('Ưu đãi & Voucher', 'Promotions & Vouchers')}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </header>

      {/* Mobile Slide-in Navigation Drawer (Synchronized with Admin CMS Level-1 & Level-2 Menus) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/55" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-[86%] max-w-[340px] bg-[#F8F5EF] dark:bg-[#0E1512] h-full flex flex-col shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between px-4 h-[68px] border-b border-[#202020]/10 dark:border-white/10">
              <AdaptiveLogo variant="horizontal" surface={theme === 'dark' ? 'dark' : 'light'} darkTone="gold" size="xs" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="w-10 h-10 flex items-center justify-center text-[#202020] dark:text-[#F1EFEA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="p-4 border-b border-[#202020]/10 dark:border-white/10 flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Tìm sản phẩm, SKU...', 'Search coffee, SKU...')}
                className="flex-1 bg-white dark:bg-[#16221C] border border-[#202020]/15 dark:border-white/15 rounded px-3 py-2 text-sm text-[#202020] dark:text-[#F1EFEA] focus:outline-none focus:border-[#00552B]"
              />
              <button type="submit" className="px-3 py-2 bg-[#00552B] text-white rounded text-xs font-medium cursor-pointer">
                <Search className="w-4 h-4" />
              </button>
            </form>

            <nav className="flex-1 px-4 py-3 space-y-1 text-sm font-medium text-[#202020] dark:text-[#F1EFEA]">
              {headerMenus.map((item) => {
                const visibleChildren = (item.children || []).filter((c) => c.visible !== false);
                const label = lang === 'vi' ? item.labelVi : item.labelEn;

                if (visibleChildren.length === 0) {
                  return (
                    <React.Fragment key={item.id}>
                      {renderNavLink(item, 'block py-3 border-b border-[#202020]/8 dark:border-white/10')}
                    </React.Fragment>
                  );
                }

                const groups = groupSubMenuItems(visibleChildren);
                const expanded = drawerExpanded === item.id;

                return (
                  <div key={item.id} className="border-b border-[#202020]/8 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setDrawerExpanded(expanded ? null : item.id)}
                      className="w-full py-3 flex items-center justify-between cursor-pointer"
                    >
                      <span>{label}</span>
                      <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                    </button>
                    {expanded && (
                      <div className="pb-3 pl-2 space-y-2 text-[13px] font-normal text-[#202020]/80 dark:text-[#F1EFEA]/80">
                        {groups.map((grp) => {
                          const useNestedAccordion = item.id === 'm-discover' || (groups.length >= 3 && visibleChildren.length >= 12);
                          const subKey = `${item.id}:${grp.key}`;
                          const isSubOpen = !useNestedAccordion || drawerSubExpanded === subKey;
                          return (
                            <div key={grp.key} className="space-y-1">
                              {groups.length > 1 && (grp.groupVi || grp.groupEn) && (
                                useNestedAccordion ? (
                                  <button
                                    type="button"
                                    onClick={() => setDrawerSubExpanded((prev) => (prev === subKey ? null : subKey))}
                                    className="w-full py-2 px-2.5 rounded-lg bg-white/70 dark:bg-white/[0.04] flex items-center justify-between gap-2 text-xs font-semibold text-[#00552B] dark:text-[#C6A667] cursor-pointer"
                                  >
                                    <span>{lang === 'vi' ? grp.groupVi : grp.groupEn}</span>
                                    <span className="inline-flex items-center gap-1 text-[10px] opacity-75">
                                      <span className="font-mono">{grp.items.length}</span>
                                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isSubOpen ? 'rotate-180' : ''}`} />
                                    </span>
                                  </button>
                                ) : (
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#00552B] dark:text-[#C6A667] pt-1">
                                    {lang === 'vi' ? grp.groupVi : grp.groupEn}
                                  </p>
                                )
                              )}
                              {isSubOpen && (
                                <div className="space-y-1.5 pl-1.5 ml-1 border-l border-[#00552B]/20 dark:border-[#C6A667]/25 py-1">
                                  {grp.items.map((sub) => (
                                    <div key={sub.id} className="pl-2 py-0.5">
                                      {renderSubLink(sub, 'block')}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#202020]/10 dark:border-white/10 space-y-3 bg-white dark:bg-[#16221C]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70 shrink-0">{t('Giao diện', 'Theme')}</span>
                <div className="flex gap-1">
                  {([
                    { mode: 'system' as const, vi: 'Hệ thống', en: 'Auto', Icon: Monitor },
                    { mode: 'light' as const, vi: 'Sáng', en: 'Light', Icon: Sun },
                    { mode: 'dark' as const, vi: 'Tối', en: 'Dark', Icon: Moon },
                  ]).map(({ mode, vi, en, Icon }) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setThemeMode(mode)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded font-medium cursor-pointer transition-colors ${
                        themeMode === mode
                          ? 'bg-[#00552B] text-white dark:bg-[#C6A667] dark:text-[#111111]'
                          : 'bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020] dark:text-[#F1EFEA] border border-[#202020]/10 dark:border-white/10'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{t(vi, en)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70">{t('Ngôn ngữ', 'Language')}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLang('vi')}
                    className={`px-3 py-1 text-xs rounded font-medium cursor-pointer ${
                      lang === 'vi' ? 'bg-[#00552B] text-white' : 'bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020] dark:text-[#F1EFEA]'
                    }`}
                  >
                    Tiếng Việt
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-3 py-1 text-xs rounded font-medium cursor-pointer ${
                      lang === 'en' ? 'bg-[#00552B] text-white' : 'bg-[#F8F5EF] dark:bg-[#0E1512] text-[#202020] dark:text-[#F1EFEA]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <Link
                to={localePath('/account')}
                onClick={closeAll}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#00552B] text-white rounded text-sm font-medium"
              >
                <User className="w-4 h-4" />
                <span>{user ? user.fullName : t('Đăng nhập / Thành viên', 'Member Sign In')}</span>
              </Link>

              <PWAInstallButton variant="drawer" />

              {/* Mobile Social Media Channels */}
              {(() => {
                const safeUrl = (raw: string | undefined, fallback: string) => {
                  const v = String(raw || '').trim();
                  return /^https?:\/\//i.test(v) ? v : fallback;
                };
                const zaloDigits = String(settings.zalo_phone || settings.hotline || '0901234567').replace(/\D/g, '') || '0901234567';
                const mobileSocials = [
                  { key: 'facebook', label: 'FB', enabled: settings.social_facebook_enabled !== '0', href: safeUrl(settings.facebook_url, 'https://www.facebook.com/roarcoffeevn') },
                  { key: 'instagram', label: 'IG', enabled: settings.social_instagram_enabled !== '0', href: safeUrl(settings.instagram_url, 'https://www.instagram.com/roarcoffee.vn') },
                  { key: 'tiktok', label: 'TikTok', enabled: settings.social_tiktok_enabled !== '0', href: safeUrl(settings.tiktok_url, 'https://www.tiktok.com/@roarcoffee.vn') },
                  { key: 'youtube', label: 'YT', enabled: settings.social_youtube_enabled !== '0', href: safeUrl(settings.youtube_url, 'https://www.youtube.com/@roarcoffeevn') },
                  { key: 'zalo', label: 'Zalo', enabled: settings.social_zalo_enabled !== '0', href: safeUrl(settings.zalo_url, `https://zalo.me/${zaloDigits}`) },
                ].filter((s) => s.enabled);
                if (mobileSocials.length === 0) return null;
                return (
                  <div className="pt-2 border-t border-[#202020]/10 dark:border-white/10 space-y-1.5">
                    <span className="block text-[11px] font-semibold text-[#202020]/65 dark:text-[#F1EFEA]/65">
                      {t('Kết nối mạng xã hội ROAR', 'Follow ROAR Social')}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mobileSocials.map((s) => (
                        <a
                          key={s.key}
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg border border-[#202020]/12 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] text-[11px] font-bold text-[#00552B] dark:text-[#C6A667] hover:border-[#00552B] dark:hover:border-[#C6A667] transition-colors"
                        >
                          {s.label}
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70 pt-1">
                <a
                  href={`mailto:${settings.contact_email || 'hello@roarcoffee.vn'}`}
                  className="flex items-center gap-1"
                >
                  <Mail className="w-3.5 h-3.5" /> {settings.contact_email || 'hello@roarcoffee.vn'}
                </a>
                <Link to={localePath('/contact')} onClick={closeAll} className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {t('Hỗ trợ', 'Support')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
