import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardPaste, Gift, Plus, Send, Trash2, Users } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';

interface RecipientRow {
  id: string;
  name: string;
  phone: string;
  address: string;
  wish: string;
  qty: number;
}

const GIFT_TIERS = [
  { id: 'box-signature', labelVi: 'Hộp Quà Signature Reserve VIP (690.000₫)', labelEn: 'Signature Reserve VIP Box (690k VND)', priceVnd: 690000 },
  { id: 'box-trio', labelVi: 'Bộ 3 Gu Nguyên Bản Cao Nguyên (480.000₫)', labelEn: 'Highland 3-Roast Gift Set (480k VND)', priceVnd: 480000 },
  { id: 'box-drip', labelVi: 'Hộp Quà Phin Giấy Doanh Nhân (320.000₫)', labelEn: 'Executive Drip Bag Gift Box (320k VND)', priceVnd: 320000 },
  { id: 'voucher-500k', labelVi: 'Thẻ Quà Tặng E-Voucher 500.000₫', labelEn: 'ROAR Gift E-Voucher 500k VND', priceVnd: 500000 },
];

export const MultiRecipientGiftingPanel: React.FC = () => {
  const { t } = useI18n();
  const { user, apiFetch, formatPrice, showToast } = useStore();

  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [contactName, setContactName] = useState(user?.fullName || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [giftTierId, setGiftTierId] = useState(GIFT_TIERS[0].id);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState('');

  const [rows, setRows] = useState<RecipientRow[]>([
    { id: 'r-1', name: '', phone: '', address: '', wish: '', qty: 1 },
    { id: 'r-2', name: '', phone: '', address: '', wish: '', qty: 1 },
  ]);

  const activeTier = GIFT_TIERS.find((g) => g.id === giftTierId) || GIFT_TIERS[0];
  const validRows = useMemo(
    () => rows.filter((r) => r.name.trim() && (r.address.trim() || r.phone.trim())),
    [rows]
  );
  const totalBoxes = useMemo(
    () => rows.reduce((s, r) => s + Math.max(1, Number(r.qty || 1)), 0),
    [rows]
  );
  const discountPct = totalBoxes >= 50 ? 15 : totalBoxes >= 20 ? 10 : totalBoxes >= 10 ? 5 : 0;
  const grossVnd = totalBoxes * activeTier.priceVnd;
  const netVnd = Math.round((grossVnd * (100 - discountPct)) / 100);

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: `r-${Date.now()}-${prev.length}`, name: '', phone: '', address: '', wish: '', qty: 1 },
    ]);
  };

  const handleImportBulk = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const parsed: RecipientRow[] = lines.slice(0, 80).map((line, i) => {
      const parts = line.split(/[|;\t]/).map((s) => s.trim());
      return {
        id: `imp-${Date.now()}-${i}`,
        name: parts[0] || '',
        phone: parts[1] || '',
        address: parts[2] || '',
        wish: parts[3] || '',
        qty: Math.max(1, Number(parts[4]) || 1),
      };
    });
    setRows(parsed);
    setBulkText('');
    setBulkPasteOpen(false);
    showToast(t(`Đã nhập ${parsed.length} người nhận từ danh sách!`, `Imported ${parsed.length} recipients!`));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validRows.length === 0) {
      showToast(t('Vui lòng nhập ít nhất 1 người nhận có Tên và Địa chỉ/SĐT.', 'Enter at least 1 recipient with Name and Address/Phone.'));
      return;
    }
    setSubmitting(true);
    try {
      const manifest = validRows
        .map(
          (r, i) =>
            `${i + 1}. ${r.name} (${r.phone || '—'}) ×${r.qty} | ĐC: ${r.address || '—'}${r.wish ? ` | Thiệp: "${r.wish}"` : ''}`
        )
        .join('\n');

      const res = await apiFetch('/api/b2b/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiry_type: 'corporate_gifting',
          company_name: companyName.trim() || contactName.trim() || 'Corporate Gift Order',
          contact_name: contactName.trim(),
          email: contactEmail.trim(),
          phone: contactPhone.trim(),
          product_interest: `${activeTier.labelVi} · ${validRows.length} địa chỉ (${totalBoxes} hộp)`,
          estimated_volume: `${totalBoxes} hộp · ~${netVnd.toLocaleString('vi-VN')}₫`,
          message: `[ĐƠN QUÀ TẶNG NHIỀU ĐỊA CHỈ${deliveryDate ? ` · Ngày giao: ${deliveryDate}` : ''} · Chiết khấu -${discountPct}%]\n${manifest}`,
        }),
      });
      if (res.ok) {
        const ref = `GIFT-${Date.now().toString().slice(-6)}`;
        setSubmittedRef(ref);
        showToast(t(`Đã gửi danh sách ${validRows.length} địa chỉ quà tặng thành công!`, `Submitted ${validRows.length} gift recipients!`));
      } else {
        showToast(t('Không thể gửi danh sách lúc này.', 'Unable to submit right now.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="qua-tang-nhieu-dia-chi"
      className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-[#C6A667]/25 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#202020]/10 dark:border-white/10 pb-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#00552B] dark:text-[#C6A667] font-bold flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5" />
            <span>{t('Quà Tặng Doanh Nghiệp · Giao Nhiều Địa Chỉ', 'Corporate Multi-Recipient Gift Dispatch')}</span>
          </p>
          <h2 className="text-lg font-bold text-[#202020] dark:text-[#F1EFEA] mt-0.5">
            {t('1 Đơn Hàng — Gửi Tặng Đối Tác Đến Nhiều Địa Chỉ & Thiệp Riêng', '1 Order — Ship to Multiple Addresses with Personal Gift Cards')}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setBulkPasteOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#00552B]/30 dark:border-[#C6A667]/40 text-xs font-semibold text-[#00552B] dark:text-[#C6A667] hover:bg-[#00552B]/5 cursor-pointer shrink-0"
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          <span>{t('Dán nhanh từ Excel / Danh sách', 'Paste from Excel / CSV')}</span>
        </button>
      </div>

      {submittedRef ? (
        <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-300 mx-auto" />
          <p className="text-sm font-bold">
            {t(`Đã tiếp nhận hồ sơ gửi quà đa địa chỉ (${submittedRef})`, `Multi-recipient gift request received (${submittedRef})`)}
          </p>
          <p className="text-xs text-[#202020]/70 dark:text-[#F1EFEA]/70">
            {t(
              `Đội ngũ Quà tặng Doanh nghiệp ROAR sẽ xác nhận danh sách ${validRows.length} người nhận, thiệp cá nhân hóa & hóa đơn VAT trong 30 phút.`,
              `Our corporate gifting team will confirm your ${validRows.length} recipients, custom cards, and VAT invoice within 30 minutes.`
            )}
          </p>
          <button
            type="button"
            onClick={() => setSubmittedRef('')}
            className="px-4 py-1.5 rounded-lg bg-[#00552B] text-white text-xs font-semibold cursor-pointer"
          >
            {t('Tạo đợt gửi quà mới', 'Create Another Dispatch')}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {bulkPasteOpen && (
            <div className="p-3.5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#00552B]/25 space-y-2">
              <p className="font-semibold text-[#00552B] dark:text-[#C6A667]">
                {t('Mỗi dòng 1 người nhận theo mẫu: Tên | SĐT | Địa chỉ | Lời chúc riêng | Số lượng', 'One recipient per line: Name | Phone | Address | Personal Note | Qty')}
              </p>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Nguyễn Văn An | 0901234567 | 12 Lê Lợi, Q1, TP.HCM | Chúc quý đối tác thịnh vượng! | 2\nTrần Thị Mai | 0918889999 | 45 Tràng Tiền, Hà Nội | Cảm ơn chị đã đồng hành cùng công ty! | 1'}
                className="w-full rounded-lg border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] p-2.5 font-mono text-[11px]"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setBulkPasteOpen(false)} className="px-3 py-1.5 rounded-lg border border-[#202020]/15 cursor-pointer">
                  {t('Đóng', 'Close')}
                </button>
                <button type="button" onClick={handleImportBulk} className="px-3.5 py-1.5 rounded-lg bg-[#00552B] text-white font-semibold cursor-pointer">
                  {t('Nạp vào bảng', 'Import Rows')}
                </button>
              </div>
            </div>
          )}

          {/* Sender + Gift Set Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <select
              value={giftTierId}
              onChange={(e) => setGiftTierId(e.target.value)}
              className="lg:col-span-2 rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-2.5 py-2 font-semibold"
            >
              {GIFT_TIERS.map((g) => (
                <option key={g.id} value={g.id}>{t(g.labelVi, g.labelEn)}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={t('Tên Công ty / Người gửi *', 'Company / Sender *')}
              className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-2.5 py-2"
            />
            <input
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder={t('SĐT liên hệ *', 'Contact Phone *')}
              className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-2.5 py-2"
            />
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              title={t('Ngày mong muốn giao quà', 'Preferred delivery date')}
              className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-2.5 py-2 font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder={t('Họ tên người phụ trách đặt quà *', 'Coordinator Full Name *')}
              className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-2.5 py-2"
            />
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder={t('Email nhận báo giá & hóa đơn VAT *', 'Email for quote & VAT invoice *')}
              className="rounded-lg border border-[#202020]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#0E1512] px-2.5 py-2"
            />
          </div>

          {/* Recipient Rows */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#202020] dark:text-[#F1EFEA] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#00552B] dark:text-[#C6A667]" />
                {t(`Danh sách người nhận (${rows.length})`, `Recipients (${rows.length})`)}
              </span>
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/15 dark:border-white/15 font-semibold hover:border-[#00552B] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> {t('Thêm người nhận', 'Add Recipient')}
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {rows.map((r, idx) => (
                <div
                  key={r.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-xl bg-[#F8F5EF] dark:bg-[#0E1512] border border-[#202020]/8 dark:border-white/10 items-center"
                >
                  <input
                    type="text"
                    value={r.name}
                    onChange={(e) => setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))}
                    placeholder={`#${idx + 1} ${t('Tên người nhận', 'Recipient name')}`}
                    className="sm:col-span-2 rounded border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2 py-1.5"
                  />
                  <input
                    type="tel"
                    value={r.phone}
                    onChange={(e) => setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, phone: e.target.value } : x)))}
                    placeholder={t('SĐT nhận', 'Phone')}
                    className="sm:col-span-2 rounded border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2 py-1.5"
                  />
                  <input
                    type="text"
                    value={r.address}
                    onChange={(e) => setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, address: e.target.value } : x)))}
                    placeholder={t('Địa chỉ giao quà chi tiết', 'Full delivery address')}
                    className="sm:col-span-4 rounded border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2 py-1.5"
                  />
                  <input
                    type="text"
                    value={r.wish}
                    onChange={(e) => setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, wish: e.target.value } : x)))}
                    placeholder={t('Lời chúc in trên thiệp', 'Personal card note')}
                    className="sm:col-span-2 rounded border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] px-2 py-1.5"
                  />
                  <div className="sm:col-span-2 flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={r.qty}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((x) => (x.id === r.id ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))
                        )
                      }
                      className="w-14 text-center font-mono rounded border border-[#202020]/15 dark:border-white/15 bg-white dark:bg-[#16221C] py-1.5"
                    />
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                        className="p-1.5 text-[#202020]/45 hover:text-red-600 cursor-pointer"
                        aria-label="Remove row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary & Submit */}
          <div className="p-3.5 rounded-xl bg-[#003D25] text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#E6C987] font-mono">
                {totalBoxes} {t('hộp quà', 'gift sets')}
                {discountPct > 0 ? ` · ${t(`Ưu đãi doanh nghiệp -${discountPct}%`, `Corporate tier -${discountPct}%`)}` : ''}
              </p>
              <p className="text-base font-bold font-mono tabular-nums">
                {t('Ước tính:', 'Est. Total:')} {formatPrice(netVnd)}
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#C6A667] hover:bg-[#D5B77B] text-[#111111] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? t('Đang gửi...', 'Submitting...') : t('Gửi Đơn Quà Đa Địa Chỉ', 'Submit Multi-Address Order')}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
