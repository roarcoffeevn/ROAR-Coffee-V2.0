export type CmsMenuLocation = 'header' | 'header_quickbar' | 'footer_explore' | 'footer_support';

export interface CmsSubMenuItem {
  id: string;
  labelVi: string;
  labelEn: string;
  path: string;
  groupVi?: string;
  groupEn?: string;
  highlight?: boolean;
  visible: boolean;
  openInNewTab?: boolean;
}

export interface CmsMenuItem {
  id: string;
  location: CmsMenuLocation;
  labelVi: string;
  labelEn: string;
  path: string;
  visible: boolean;
  openInNewTab?: boolean;
  children?: CmsSubMenuItem[];
}

export interface CmsCategoryItem {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  type: 'product' | 'journal';
  parentId?: string;
  descriptionVi: string;
  descriptionEn: string;
  visible: boolean;
}

export const DEFAULT_CMS_MENUS: CmsMenuItem[] = [
  // Header Primary Navigation (Level 1 + Level 2 Mega-Menu & Mobile Submenus)
  {
    id: 'm-home',
    location: 'header',
    labelVi: 'Trang chủ',
    labelEn: 'Home',
    path: '/',
    visible: true,
    children: [],
  },
  {
    id: 'm-coffee',
    location: 'header',
    labelVi: 'Cà phê',
    labelEn: 'Coffee',
    path: '/shop',
    visible: true,
    children: [
      // Group 1: Cà Phê Rang Xay
      {
        id: 'm-coffee-robusta-hb',
        labelVi: 'Robusta House Blend',
        labelEn: 'Robusta House Blend',
        path: '/product/robusta-house-blend',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        visible: true,
      },
      {
        id: 'm-coffee-arabica-sel',
        labelVi: 'Arabica Selection',
        labelEn: 'Arabica Selection',
        path: '/product/arabica-selection',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        visible: true,
      },
      {
        id: 'm-coffee-espresso',
        labelVi: 'ROAR Espresso (Cá tính Cáo)',
        labelEn: 'ROAR Espresso (Fox)',
        path: '/product/roar-espresso',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        visible: true,
      },
      {
        id: 'm-coffee-espresso-gold',
        labelVi: 'ROAR Espresso Gold (Đại Bàng)',
        labelEn: 'ROAR Espresso Gold (Eagle)',
        path: '/product/roar-espresso-gold',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        visible: true,
      },
      {
        id: 'm-coffee-sig-reserve',
        labelVi: 'Signature Reserve',
        labelEn: 'Signature Reserve',
        path: '/signature-reserve',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-coffee-all-roasted',
        labelVi: 'Tất cả dòng rang xay',
        labelEn: 'All Roasted Collections',
        path: '/coffee/roasted',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        visible: true,
      },
      {
        id: 'm-coffee-roasted-beans',
        labelVi: 'Cà Phê Hạt Rang (Bảng giá kg / Sỉ)',
        labelEn: 'Roasted Coffee Beans (Kg Tiers)',
        path: '/coffee/roasted-beans',
        groupVi: 'Cà Phê Rang Xay',
        groupEn: 'Roasted Coffee',
        highlight: true,
        visible: true,
      },

      // Group 2: Cà Phê Nhân Xanh
      {
        id: 'm-green-robusta',
        labelVi: 'Robusta Nhân Xanh',
        labelEn: 'Green Robusta',
        path: '/coffee/green-coffee?type=Robusta',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-arabica',
        labelVi: 'Arabica Nhân Xanh',
        labelEn: 'Green Arabica',
        path: '/coffee/green-coffee?type=Arabica',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-culi',
        labelVi: 'Culi (Hạt tròn / Peaberry)',
        labelEn: 'Culi / Peaberry',
        path: '/coffee/green-coffee?type=Culi',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-s14',
        labelVi: 'Cỡ sàng S14',
        labelEn: 'Screen S14',
        path: '/coffee/green-coffee?screen=S14',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-s16',
        labelVi: 'Cỡ sàng S16',
        labelEn: 'Screen S16',
        path: '/coffee/green-coffee?screen=S16',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-s18',
        labelVi: 'Cỡ sàng S18',
        labelEn: 'Screen S18',
        path: '/coffee/green-coffee?screen=S18',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-nat',
        labelVi: 'Sơ chế Khô (Natural)',
        labelEn: 'Natural Process',
        path: '/coffee/green-coffee?proc=NAT',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-hon',
        labelVi: 'Sơ chế Mật ong (Honey)',
        labelEn: 'Honey Process',
        path: '/coffee/green-coffee?proc=HON',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-cbu',
        labelVi: 'Chế biến ướt (Washed / CBU)',
        labelEn: 'Washed / CBU',
        path: '/coffee/green-coffee?proc=CBU',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        visible: true,
      },
      {
        id: 'm-green-matrix',
        labelVi: 'Mở Ma trận Nhân xanh (27 SKU) →',
        labelEn: 'Open 27-SKU Green Matrix →',
        path: '/coffee/green-beans',
        groupVi: 'Cà Phê Nhân Xanh',
        groupEn: 'Green Coffee Beans',
        highlight: true,
        visible: true,
      },

      // Group 3: Cà Phê Hòa Tan & Đặc Sản
      {
        id: 'm-inst-silver',
        labelVi: 'Bộ sưu tập Hòa tan Silver',
        labelEn: 'Silver Collection',
        path: '/product/instant-silver-collection',
        groupVi: 'Cà Phê Hòa Tan & Quà Tặng',
        groupEn: 'Instant Coffee & Gifts',
        visible: true,
      },
      {
        id: 'm-inst-gold',
        labelVi: 'Bộ sưu tập Hòa tan Gold',
        labelEn: 'Gold Collection',
        path: '/product/instant-gold-collection',
        groupVi: 'Cà Phê Hòa Tan & Quà Tặng',
        groupEn: 'Instant Coffee & Gifts',
        visible: true,
      },
      {
        id: 'm-drip-bag',
        labelVi: 'Cà phê phin giấy (Đậm Vị · Gu Việt · Vị Thanh)',
        labelEn: 'Drip Bag Coffee (Đậm Vị · Gu Việt · Vị Thanh)',
        path: '/coffee/ca-phe-phin-giay',
        groupVi: 'Cà Phê Hòa Tan & Quà Tặng',
        groupEn: 'Instant Coffee & Gifts',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-inst-all',
        labelVi: 'Xem bộ sưu tập hòa tan',
        labelEn: 'View Instant Coffee',
        path: '/coffee/instant',
        groupVi: 'Cà Phê Hòa Tan & Quà Tặng',
        groupEn: 'Instant Coffee & Gifts',
        visible: true,
      },
      {
        id: 'm-spec-pepper',
        labelVi: 'Tiêu Đen & Tiêu Sọ Tây Nguyên',
        labelEn: 'Highland Black & White Pepper',
        path: '/coffee/pepper',
        groupVi: 'Cà Phê Hòa Tan & Quà Tặng',
        groupEn: 'Instant Coffee & Gifts',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-spec-voucher',
        labelVi: 'Thẻ Quà Tặng Gift Voucher (50.000đ–1.000.000đ)',
        labelEn: 'ROAR Gift Vouchers (50.000–1.000.000₫)',
        path: '/coffee/gift-vouchers',
        groupVi: 'Cà Phê Hòa Tan & Quà Tặng',
        groupEn: 'Instant Coffee & Gifts',
        highlight: true,
        visible: true,
      },
    ],
  },
  {
    id: 'm-discover',
    location: 'header',
    labelVi: 'Khám phá',
    labelEn: 'Discover',
    path: '#discover',
    visible: true,
    children: [
      // Group 1: Bản sắc & Câu chuyện
      {
        id: 'm-disc-about',
        labelVi: 'Về ROAR COFFEE',
        labelEn: 'About ROAR COFFEE',
        path: '/about',
        groupVi: 'Bản sắc & Câu chuyện',
        groupEn: 'Brand & Identity',
        visible: true,
      },
      {
        id: 'm-disc-personalities',
        labelVi: '7 Cá Tính Thương Hiệu',
        labelEn: 'Seven Personalities',
        path: '/personalities',
        groupVi: 'Bản sắc & Câu chuyện',
        groupEn: 'Brand & Identity',
        visible: true,
      },
      {
        id: 'm-disc-sig',
        labelVi: 'Signature Reserve',
        labelEn: 'Signature Reserve',
        path: '/signature-reserve',
        groupVi: 'Bản sắc & Câu chuyện',
        groupEn: 'Brand & Identity',
        visible: true,
      },

      // Group 2: Nguồn gốc & Chế tác
      {
        id: 'm-disc-origins',
        labelVi: 'Bản đồ Vùng Nguyên Liệu',
        labelEn: 'Coffee Origins Map',
        path: '/origins',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        visible: true,
      },
      {
        id: 'm-disc-farm',
        labelVi: 'Hành trình Từ Nông Trại Đến Tách Cà Phê',
        labelEn: 'From Farm to Cup',
        path: '/farm-to-cup',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        visible: true,
      },
      {
        id: 'm-disc-brewing',
        labelVi: 'Hướng Dẫn Pha Chế',
        labelEn: 'Brewing Guide',
        path: '/brewing',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        visible: true,
      },
      {
        id: 'm-disc-handbook',
        labelVi: 'Cẩm Nang Pha Chế (15 chuyên đề)',
        labelEn: 'Brewing Handbook (15 Guides)',
        path: '/brewing-handbook',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-coffee-lab-quiz',
        labelVi: 'ROAR Coffee Lab · Tìm Gu 30s & Bánh Xe Hương Vị',
        labelEn: 'ROAR Coffee Lab · 30s Quiz & Flavor Wheel',
        path: '/tim-gu-ca-phe',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-coffee-lab-blend',
        labelVi: 'Xưởng Tự Phối Trộn Gu & In Nhãn Riêng',
        labelEn: 'Custom Blend Studio & Label',
        path: '/tu-phoi-tron',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-coffee-lab-doctor',
        labelVi: 'Bác Sĩ Pha Chế · Chẩn Đoán Lỗi 1 Chạm',
        labelEn: 'Barista Brew Troubleshooter',
        path: '/bac-si-pha-che',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        visible: true,
      },
      {
        id: 'm-disc-coffee-lab-caffeine',
        labelVi: 'Lịch Uống Caffeine & Tối Ưu Giấc Ngủ',
        labelEn: 'Caffeine & Sleep Planner',
        path: '/lich-caffeine',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        visible: true,
      },
      {
        id: 'm-disc-coffee-lab-timer',
        labelVi: 'Đồng Hồ Pha Chế Trực Tiếp (Phin · V60)',
        labelEn: 'Live Brew Timer & Ratio Scaler',
        path: '/dong-ho-pha-che',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        visible: true,
      },
      {
        id: 'm-disc-coffee-lab-giftbox',
        labelVi: 'Tự Thiết Kế Hộp Quà Tặng & Thiệp',
        labelEn: 'Custom Gift Box & E-Card Builder',
        path: '/hop-qua-tang',
        groupVi: 'Nguồn gốc & Chế tác',
        groupEn: 'Origins & Craft',
        highlight: true,
        visible: true,
      },

      // Group 3: Tri thức & Cộng đồng
      {
        id: 'm-disc-journal-all',
        labelVi: 'Tất cả Tạp chí Cà Phê →',
        labelEn: 'All Coffee Journal →',
        path: '/journal',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-journal-proc',
        labelVi: '· Sơ chế & Chế biến',
        labelEn: '· Coffee Processing',
        path: '/journal?category=Coffee%20processing',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-journal-var',
        labelVi: '· Giống & Phân loại hạt',
        labelEn: '· Coffee Varieties',
        path: '/journal?category=Coffee%20varieties',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-journal-brew',
        labelVi: '· Kỹ thuật Pha chế',
        labelEn: '· Brewing Techniques',
        path: '/journal?category=Brewing%20techniques',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-journal-know',
        labelVi: '· Kiến thức Cà phê',
        labelEn: '· Coffee Knowledge',
        path: '/journal?category=Coffee%20knowledge',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-journal-orig',
        labelVi: '· Vùng Nguyên liệu',
        labelEn: '· Coffee Origins',
        path: '/journal?category=Coffee%20origins',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-farm-mem',
        labelVi: 'Trang trại ROAR & Thành viên',
        labelEn: 'ROAR Coffee Farm & Membership',
        path: '/farm-membership',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-roar-cube',
        labelVi: 'ROAR Cube 3D — Chơi Game Săn Voucher',
        labelEn: 'ROAR Cube 3D — Win Free Vouchers',
        path: '/game',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-play',
        labelVi: 'ROAR Play & Win — Săn Quà Cà Phê',
        labelEn: 'ROAR Play & Win — Interactive Gifts',
        path: '/play',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-community',
        labelVi: 'Cộng Đồng Khoe Ly & Mua Chung',
        labelEn: 'Brew Feed & Office Group Order',
        path: '/community',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-coffee-match',
        labelVi: 'So Độ Hợp Gu 2 Người (Thẻ Đôi 9:16)',
        labelEn: 'Two-Person Coffee Match',
        path: '/hop-gu-ca-phe',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        highlight: true,
        visible: true,
      },
      {
        id: 'm-disc-clan-war',
        labelVi: 'Đại Chiến 8 Bộ Lạc Linh Vật',
        labelEn: '8-Mascot Clan War',
        path: '/dai-chien-bo-lac',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-suspended',
        labelVi: 'Bức Tường Cà Phê Treo',
        labelEn: 'Suspended Coffee Wall',
        path: '/ca-phe-treo',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-habit7',
        labelVi: 'Thử Thách 7 Ngày Uống Chuẩn Gu',
        labelEn: '7-Day Coffee Challenge',
        path: '/thu-thach-7-ngay',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-cupping',
        labelVi: 'Phòng Thử Nếm & Radar Cộng Đồng',
        labelEn: 'Community Cupping Radar',
        path: '/phong-thu-nem',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
      {
        id: 'm-disc-story-card',
        labelVi: 'Tạo Thẻ Gu Cà Phê Story 9:16',
        labelEn: '9:16 Coffee Identity Story Card',
        path: '/the-gu-story',
        groupVi: 'Tri thức & Cộng đồng',
        groupEn: 'Journal & Community',
        visible: true,
      },
    ],
  },
  {
    id: 'm-partners',
    location: 'header',
    labelVi: 'Hợp tác',
    labelEn: 'Partners',
    path: '#partners',
    visible: true,
    children: [
      {
        id: 'm-part-dist',
        labelVi: 'Nhà phân phối',
        labelEn: 'Distributors',
        path: '/partners?tab=distributors',
        groupVi: 'Thương mại Nội địa',
        groupEn: 'Domestic Commercial',
        visible: true,
      },
      {
        id: 'm-part-wholesale',
        labelVi: 'Bán sỉ cà phê rang & nhân xanh',
        labelEn: 'Wholesale',
        path: '/partners?tab=wholesale',
        groupVi: 'Thương mại Nội địa',
        groupEn: 'Domestic Commercial',
        visible: true,
      },
      {
        id: 'm-part-horeca',
        labelVi: 'Quán cà phê · Nhà hàng · Khách sạn (HORECA)',
        labelEn: 'HORECA',
        path: '/partners?tab=horeca',
        groupVi: 'Thương mại Nội địa',
        groupEn: 'Domestic Commercial',
        visible: true,
      },
      {
        id: 'm-part-oem',
        labelVi: 'Gia công OEM & Nhãn riêng',
        labelEn: 'OEM / Private Label',
        path: '/oem-export',
        groupVi: 'Sản xuất & Quốc tế',
        groupEn: 'Manufacturing & Global',
        visible: true,
      },
      {
        id: 'm-part-export',
        labelVi: 'Xuất khẩu cà phê Việt Nam',
        labelEn: 'Export',
        path: '/oem-export#export',
        groupVi: 'Sản xuất & Quốc tế',
        groupEn: 'Manufacturing & Global',
        visible: true,
      },
      {
        id: 'm-part-green-quote',
        labelVi: 'Báo giá Nhân xanh S14/S16/S18',
        labelEn: 'Green Coffee Quotations',
        path: '/coffee/green-beans',
        groupVi: 'Sản xuất & Quốc tế',
        groupEn: 'Manufacturing & Global',
        visible: true,
      },
      {
        id: 'm-part-gifting',
        labelVi: 'Tìm hiểu Quà tặng Doanh nghiệp →',
        labelEn: 'Explore Corporate Gifting →',
        path: '/signature-reserve#gifting',
        groupVi: 'Quà tặng Doanh nghiệp',
        groupEn: 'Corporate Gifting',
        highlight: true,
        visible: true,
      },
    ],
  },
  {
    id: 'm-market-prices',
    location: 'header',
    labelVi: 'Giá thị trường',
    labelEn: 'Market Prices',
    path: '/gia-thi-truong',
    visible: true,
    children: [],
  },
  {
    id: 'm-contact',
    location: 'header',
    labelVi: 'Liên hệ',
    labelEn: 'Contact',
    path: '/contact',
    visible: true,
    children: [],
  },

  // Quick-Access Secondary Bar below Header
  { id: 'qb-roasted', location: 'header_quickbar', labelVi: 'Cà phê Rang Xay', labelEn: 'Roasted Coffee', path: '/coffee/roasted', visible: true },
  { id: 'qb-beans', location: 'header_quickbar', labelVi: 'Cà phê Hạt Rang (kg)', labelEn: 'Roasted Beans (kg)', path: '/coffee/roasted-beans', visible: true },
  { id: 'qb-drip-bag', location: 'header_quickbar', labelVi: 'Cà phê phin giấy', labelEn: 'Drip Bag Coffee', path: '/coffee/ca-phe-phin-giay', visible: true },
  { id: 'qb-green', location: 'header_quickbar', labelVi: 'Cà phê Nhân Xanh', labelEn: 'Green Coffee', path: '/coffee/green-coffee', visible: true },
  { id: 'qb-instant', location: 'header_quickbar', labelVi: 'Cà phê Hòa Tan', labelEn: 'Instant Coffee', path: '/coffee/instant', visible: true },
  { id: 'qb-pepper', location: 'header_quickbar', labelVi: 'Tiêu Tây Nguyên', labelEn: 'Highland Pepper', path: '/coffee/pepper', visible: true },
  { id: 'qb-vouchers', location: 'header_quickbar', labelVi: 'Gift Voucher', labelEn: 'Gift Voucher', path: '/coffee/gift-vouchers', visible: true },
  { id: 'qb-coffeelab', location: 'header_quickbar', labelVi: 'ROAR Coffee Lab', labelEn: 'ROAR Coffee Lab', path: '/coffee-lab', visible: true },
  { id: 'qb-community', location: 'header_quickbar', labelVi: 'Cộng đồng & Hợp Gu', labelEn: 'Community & Match', path: '/community', visible: true },
  { id: 'qb-roarcube', location: 'header_quickbar', labelVi: 'ROAR Cube 3D · Săn Voucher', labelEn: 'ROAR Cube 3D · Vouchers', path: '/game', visible: true },
  { id: 'qb-market-prices', location: 'header_quickbar', labelVi: 'Giá thị trường', labelEn: 'Market Prices', path: '/gia-thi-truong', visible: true },
  { id: 'qb-shop', location: 'header_quickbar', labelVi: 'Tất cả sản phẩm', labelEn: 'All Products', path: '/shop', visible: true },

  // Footer Explore
  { id: 'fe-shop', location: 'footer_explore', labelVi: 'Cửa hàng cà phê', labelEn: 'Coffee Shop', path: '/shop', visible: true },
  { id: 'fe-green', location: 'footer_explore', labelVi: 'Cà phê nhân xanh S14/S16/S18', labelEn: 'Green Coffee S14/S16/S18', path: '/coffee/green-beans', visible: true },
  { id: 'fe-market-prices', location: 'footer_explore', labelVi: 'Giá thị trường', labelEn: 'Market Prices', path: '/gia-thi-truong', visible: true },
  { id: 'fe-b2b', location: 'footer_explore', labelVi: 'Hợp tác B2B & Xuất khẩu', labelEn: 'B2B & Export', path: '/partners', visible: true },
  { id: 'fe-journal', location: 'footer_explore', labelVi: 'Nhật ký & Kiến thức', labelEn: 'Journal & Guides', path: '/journal', visible: true },

  // Footer Support
  { id: 'fs-account', location: 'footer_support', labelVi: 'Tài khoản & Ví ROAR', labelEn: 'Account & ROAR Wallet', path: '/account', visible: true },
  { id: 'fs-track', location: 'footer_support', labelVi: 'Tra cứu đơn hàng', labelEn: 'Track Order', path: '/orders/track', visible: true },
  { id: 'fs-contact', location: 'footer_support', labelVi: 'Liên hệ & Showroom', labelEn: 'Contact & Showroom', path: '/contact', visible: true },
];

export const DEFAULT_CMS_CATEGORIES: CmsCategoryItem[] = [
  {
    id: 'cat-roasted-ground',
    slug: 'roasted-coffee',
    nameVi: 'Cà phê Rang Xay & Phin',
    nameEn: 'Roasted & Phin Coffee',
    type: 'product',
    descriptionVi: 'Dòng cà phê rang xay chuẩn gu Việt & quốc tế',
    descriptionEn: 'Signature roasted Vietnamese & international profiles',
    visible: true,
  },
  {
    id: 'cat-whole-beans',
    slug: 'roasted-beans',
    nameVi: 'Hạt Rang Nguyên Chất (5 mốc kg)',
    nameEn: 'Whole Roasted Beans (5 kg tiers)',
    type: 'product',
    descriptionVi: '6 dòng hạt rang chuyên biệt cho quán & văn phòng',
    descriptionEn: '6 specialty roasted bean lines for cafes & offices',
    visible: true,
  },
  {
    id: 'cat-drip-bag',
    slug: 'ca-phe-phin-giay',
    nameVi: 'Cà phê phin giấy',
    nameEn: 'Drip Bag Coffee',
    type: 'product',
    descriptionVi:
      'Cà phê rang xay trong phin giấy có quai gài miệng ly. Mỗi phin được bọc kín riêng. Chọn hộp 10 phin để thử gu hoặc túi zip 30 phin để pha hằng ngày.',
    descriptionEn:
      'Ground coffee in a paper filter that hooks onto your cup. Each drip bag is individually sealed. Choose a box of 10 to find your favorite or a zip pouch of 30 for everyday brewing.',
    visible: true,
  },
  {
    id: 'cat-green-beans',
    slug: 'green-coffee',
    nameVi: 'Cà phê Nhân Xanh S14/S16/S18',
    nameEn: 'Green Coffee Beans S14/S16/S18',
    type: 'product',
    descriptionVi: '27 dòng nhân xanh tuyển chọn từ 10 vùng trồng Việt Nam',
    descriptionEn: '27 curated green bean lots across 10 Vietnamese origins',
    visible: true,
  },
  {
    id: 'cat-pepper',
    slug: 'pepper',
    nameVi: 'Tiêu Đen & Tiêu Sọ Tây Nguyên',
    nameEn: 'Highland Black & White Pepper',
    type: 'product',
    descriptionVi: '6 dòng tiêu xay, tiêu sọ & cối xay 70g Đắk Lắk – Gia Lai',
    descriptionEn: '6 highland ground, whole & built-in grinder pepper lines',
    visible: true,
  },
  {
    id: 'cat-gift-vouchers',
    slug: 'gift-vouchers',
    nameVi: 'Gift Voucher & Quà Tặng ROAR',
    nameEn: 'Gift Vouchers & Reserve Gifting',
    type: 'product',
    descriptionVi: 'Phiếu quà tặng 50.000đ–1.000.000đ & bộ quà tặng cao cấp',
    descriptionEn: '50.000–1.000.000 VND gift vouchers & luxury Reserve gift sets',
    visible: true,
  },
  {
    id: 'cat-journal-processing',
    slug: 'coffee-processing',
    nameVi: 'Sơ chế & Chế biến',
    nameEn: 'Coffee processing',
    type: 'journal',
    descriptionVi: 'Quy trình phơi giàn Natural, Honey & chế biến ướt CBU sạch vị',
    descriptionEn: 'Natural, Honey, and CBU Washed fermentation & drying protocols',
    visible: true,
  },
  {
    id: 'cat-journal-varieties',
    slug: 'coffee-varieties',
    nameVi: 'Giống & Phân loại hạt',
    nameEn: 'Coffee varieties',
    type: 'journal',
    descriptionVi: 'Hình thái Culi Peaberry, Robusta TR4/TR9, Arabica và tiêu chuẩn sàng S14–S18',
    descriptionEn: 'Culi Peaberry morphology, Robusta TR4/TR9, Arabica, and S14–S18 grading',
    visible: true,
  },
  {
    id: 'cat-journal-brewing',
    slug: 'brewing-techniques',
    nameVi: 'Kỹ thuật Pha chế',
    nameEn: 'Brewing techniques',
    type: 'journal',
    descriptionVi: 'Nghệ thuật pha Phin truyền thống, Ristretto/Espresso và kỹ thuật ủ Bloom',
    descriptionEn: 'Vietnamese Phin craft, Ristretto/Espresso dialing, and Pour Over bloom control',
    visible: true,
  },
  {
    id: 'cat-journal-knowledge',
    slug: 'coffee-knowledge',
    nameVi: 'Kiến thức Cà phê',
    nameEn: 'Coffee knowledge',
    type: 'journal',
    descriptionVi: 'Phản ứng Maillard, nhận biết cà phê rang mộc, 7 cá tính & giải pháp HORECA',
    descriptionEn: 'Maillard roast chemistry, 100% pure coffee verification, 7 personalities & HORECA',
    visible: true,
  },
  {
    id: 'cat-journal-origins',
    slug: 'coffee-origins',
    nameVi: 'Vùng Nguyên liệu',
    nameEn: 'Coffee origins',
    type: 'journal',
    descriptionVi: 'Đất đỏ bazan Đắk Lắk – Đắk Nông, Cầu Đất 1.500m, Sơn La, Điện Biên & Măng Đen',
    descriptionEn: 'Central Highlands basalt terroirs, Cầu Đất 1,500m, Sơn La, Điện Biên & Măng Đen',
    visible: true,
  },
];

export const QUICK_CMS_PAGES = [
  { labelVi: 'Trang chủ', labelEn: 'Home', path: '/' },
  { labelVi: 'Cửa hàng (Tất cả sản phẩm)', labelEn: 'Shop (All Products)', path: '/shop' },
  { labelVi: 'Cà phê Rang xay', labelEn: 'Roasted Coffee', path: '/coffee/roasted' },
  { labelVi: 'Cà phê Hạt rang (Bảng giá kg / Sỉ)', labelEn: 'Roasted Beans (Kg Tiers)', path: '/coffee/roasted-beans' },
  { labelVi: 'Cà phê Nhân xanh', labelEn: 'Green Coffee', path: '/coffee/green-coffee' },
  { labelVi: 'Ma trận Nhân xanh B2B (27 SKU)', labelEn: 'B2B Green Matrix (27 SKUs)', path: '/coffee/green-beans' },
  { labelVi: 'Cà phê Hòa tan', labelEn: 'Instant Coffee', path: '/coffee/instant' },
  { labelVi: 'Tiêu Đen & Tiêu Sọ Tây Nguyên', labelEn: 'Highland Pepper', path: '/coffee/pepper' },
  { labelVi: 'Thẻ Quà Tặng Gift Voucher', labelEn: 'Gift Voucher', path: '/coffee/gift-vouchers' },
  { labelVi: 'Signature Reserve', labelEn: 'Signature Reserve', path: '/signature-reserve' },
  { labelVi: '7 Cá Tính Thương Hiệu', labelEn: '7 Personalities', path: '/personalities' },
  { labelVi: 'Bản đồ Vùng Nguyên Liệu', labelEn: 'Origins Map', path: '/origins' },
  { labelVi: 'Từ Nông Trại Đến Tách Cà Phê', labelEn: 'From Farm to Cup', path: '/farm-to-cup' },
  { labelVi: 'Hướng dẫn Pha chế', labelEn: 'Brewing Guide', path: '/brewing' },
  { labelVi: 'Cẩm nang Pha chế (15 chuyên đề)', labelEn: 'Brewing Handbook', path: '/brewing-handbook' },
  { labelVi: 'Tạp chí Cà phê (Tất cả B001–B050)', labelEn: 'Journal (All)', path: '/journal' },
  { labelVi: 'Tạp chí: Sơ chế & Chế biến', labelEn: 'Journal: Processing', path: '/journal?category=Coffee%20processing' },
  { labelVi: 'Tạp chí: Giống & Phân loại hạt', labelEn: 'Journal: Varieties', path: '/journal?category=Coffee%20varieties' },
  { labelVi: 'Tạp chí: Kỹ thuật Pha chế', labelEn: 'Journal: Brewing', path: '/journal?category=Brewing%20techniques' },
  { labelVi: 'Tạp chí: Kiến thức Cà phê', labelEn: 'Journal: Knowledge', path: '/journal?category=Coffee%20knowledge' },
  { labelVi: 'Tạp chí: Vùng Nguyên liệu', labelEn: 'Journal: Origins', path: '/journal?category=Coffee%20origins' },
  { labelVi: 'ROAR Cube 3D (Săn Voucher & Giải Đấu Tuần)', labelEn: 'ROAR Cube 3D (Vouchers & Tournament)', path: '/game' },
  { labelVi: 'ROAR Play & Win (22 Mini-Game)', labelEn: 'ROAR Play & Win', path: '/play' },
  { labelVi: 'Cộng đồng Khoe ly & Công thức pha', labelEn: 'Brew Community Feed', path: '/community' },
  { labelVi: 'Mua chung Văn phòng (Chia bill)', labelEn: 'Office Group Order', path: '/group-order' },
  { labelVi: 'Tạo Thẻ Gu Cà Phê Story 9:16', labelEn: '9:16 Coffee Identity Card', path: '/community?tab=story' },
  { labelVi: 'Trắc nghiệm 30s Tìm Gu Cà Phê', labelEn: '30s Coffee Taste Quiz', path: '/coffee-lab?tab=quiz' },
  { labelVi: 'Bánh Xe Hương Vị Tương Tác', labelEn: 'Interactive Flavor Wheel', path: '/coffee-lab?tab=wheel' },
  { labelVi: 'Tự Thiết Kế Hộp Quà Tặng & Thiệp', labelEn: 'Custom Gift Box & E-Card', path: '/coffee-lab?tab=giftbox' },
  { labelVi: 'Đồng Hồ Pha Chế Trực Tiếp', labelEn: 'Live Brew Timer', path: '/coffee-lab?tab=timer' },
  { labelVi: 'Ưu đãi & Voucher', labelEn: 'Promotions', path: '/promotions' },
  { labelVi: 'Giao cà phê định kỳ (-15%)', labelEn: 'Coffee Subscription', path: '/subscriptions' },
  { labelVi: 'Truy xuất lô rang', labelEn: 'Roast Batch Tracker', path: '/roast-tracker' },
  { labelVi: 'Về ROAR COFFEE', labelEn: 'About ROAR COFFEE', path: '/about' },
  { labelVi: 'Trang trại ROAR & Thành viên', labelEn: 'ROAR Farm & Membership', path: '/farm-membership' },
  { labelVi: 'Hợp tác B2B / HORECA', labelEn: 'B2B Partner / HORECA', path: '/partners' },
  { labelVi: 'Gia công OEM & Xuất khẩu', labelEn: 'OEM & Export', path: '/oem-export' },
  { labelVi: 'Giá thị trường (Cà phê & Hồ tiêu)', labelEn: 'Market Prices (Coffee & Pepper)', path: '/gia-thi-truong' },
  { labelVi: 'Tài khoản & Ví ROAR', labelEn: 'Account & Wallet', path: '/account' },
  { labelVi: 'Liên hệ & Showroom', labelEn: 'Contact & Showroom', path: '/contact' },
];

export function parseCmsMenus(rawJson?: string): CmsMenuItem[] {
  if (!rawJson) return DEFAULT_CMS_MENUS;
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CMS_MENUS;
    const normalized: CmsMenuItem[] = parsed.map((m: any, idx: number) => ({
      id: String(m.id || `m-${idx}`),
      location: (['header', 'header_quickbar', 'footer_explore', 'footer_support'].includes(m.location)
        ? m.location
        : 'header') as CmsMenuLocation,
      labelVi: String(m.labelVi || ''),
      labelEn: String(m.labelEn || m.labelVi || ''),
      path: String(m.path || '/'),
      visible: m.visible !== false,
      openInNewTab: Boolean(m.openInNewTab),
      children: Array.isArray(m.children)
        ? m.children.map((c: any, cIdx: number) => ({
            id: String(c.id || `sub-${idx}-${cIdx}`),
            labelVi: String(c.labelVi || ''),
            labelEn: String(c.labelEn || c.labelVi || ''),
            path: String(c.path || '/'),
            groupVi: c.groupVi ? String(c.groupVi) : '',
            groupEn: c.groupEn ? String(c.groupEn) : '',
            highlight: Boolean(c.highlight),
            visible: c.visible !== false,
            openInNewTab: Boolean(c.openInNewTab),
          }))
        : [],
    }));
    // Backward compatibility: if an older saved config doesn't have header_quickbar or Market Prices yet, inject defaults
    const result = [...normalized];
    if (!result.some((m) => m.location === 'header_quickbar')) {
      result.push(...DEFAULT_CMS_MENUS.filter((m) => m.location === 'header_quickbar'));
    }
    if (!result.some((m) => m.location === 'header' && m.path === '/gia-thi-truong')) {
      const contactIdx = result.findIndex((m) => m.location === 'header' && (m.id === 'm-contact' || m.path === '/contact'));
      const marketItem: CmsMenuItem = {
        id: 'm-market-prices',
        location: 'header',
        labelVi: 'Giá thị trường',
        labelEn: 'Market Prices',
        path: '/gia-thi-truong',
        visible: true,
        children: [],
      };
      if (contactIdx >= 0) {
        result.splice(contactIdx, 0, marketItem);
      } else {
        result.push(marketItem);
      }
    }
    if (!result.some((m) => m.location === 'header_quickbar' && m.path === '/gia-thi-truong')) {
      const shopIdx = result.findIndex((m) => m.location === 'header_quickbar' && m.path === '/shop');
      const marketQuick: CmsMenuItem = {
        id: 'qb-market-prices',
        location: 'header_quickbar',
        labelVi: 'Giá thị trường',
        labelEn: 'Market Prices',
        path: '/gia-thi-truong',
        visible: true,
      };
      if (shopIdx >= 0) {
        result.splice(shopIdx, 0, marketQuick);
      } else {
        result.push(marketQuick);
      }
    }
    return result;
  } catch {
    return DEFAULT_CMS_MENUS;
  }
}

export function parseCmsCategories(rawJson?: string): CmsCategoryItem[] {
  if (!rawJson) return DEFAULT_CMS_CATEGORIES;
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CMS_CATEGORIES;
    return parsed.map((c: any, idx: number) => ({
      id: String(c.id || `cat-${idx}`),
      slug: String(c.slug || `cat-${idx}`),
      nameVi: String(c.nameVi || ''),
      nameEn: String(c.nameEn || c.nameVi || ''),
      type: c.type === 'journal' ? 'journal' : 'product',
      parentId: c.parentId ? String(c.parentId) : undefined,
      descriptionVi: String(c.descriptionVi || ''),
      descriptionEn: String(c.descriptionEn || c.descriptionVi || ''),
      visible: c.visible !== false,
    }));
  } catch {
    return DEFAULT_CMS_CATEGORIES;
  }
}

export interface SubMenuGroup {
  key: string;
  groupVi: string;
  groupEn: string;
  items: CmsSubMenuItem[];
}

export function groupSubMenuItems(children: CmsSubMenuItem[]): SubMenuGroup[] {
  const visibleItems = children.filter((c) => c.visible !== false);
  const groups: SubMenuGroup[] = [];
  const byKey = new Map<string, SubMenuGroup>();

  for (const item of visibleItems) {
    const gVi = (item.groupVi || '').trim();
    const gEn = (item.groupEn || gVi).trim();
    const key = gVi || gEn || '__default__';
    let grp = byKey.get(key);
    if (!grp) {
      grp = { key, groupVi: gVi, groupEn: gEn, items: [] };
      byKey.set(key, grp);
      groups.push(grp);
    }
    grp.items.push(item);
  }
  return groups;
}
