import React, { useEffect, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Flame,
  Gift,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { type Product, useStore } from '../../context/StoreContext';

interface AdminGrowthToolsManagerProps {
  products: Product[];
}

type SubTab = 'batches' | 'subscriptions' | 'referrals' | 'gifts';

export const AdminGrowthToolsManager: React.FC<AdminGrowthToolsManagerProps> = ({ products }) => {
  const { apiFetch, formatPrice, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<SubTab>('batches');
  const [loading, setLoading] = useState(false);

  const [batches, setBatches] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [gifts, setGifts] = useState<any[]>([]);

  // New Roast Batch Form
  const [batchForm, setBatchForm] = useState({
    batch_code: '',
    product_slug: products[0]?.slug || 'signature-reserve',
    roast_date: new Date().toISOString().slice(0, 10),
    origin_region: 'Cầu Đất (Lâm Đồng) & Ea H’leo (Đắk Lắk)',
    farm_partner: 'Nông trại liên kết ROAR Highland',
    harvest_crop: 'Vụ mùa 2025/2026',
    altitude_m: '1,500m',
    process_method: 'Honey / Natural',
    moisture_pct: '11.4%',
    roast_level: 'Medium-Dark',
    agtron_score: '50',
    cupping_score: '86.0',
    roaster_master: 'Nguyễn Hoàng Minh (Q-Grader)',
    tasting_notes_vi: 'Socola đen, caramel bơ cháy, hậu ngọt sâu bền',
    tasting_notes_en: 'Dark cocoa, toasted caramel, lingering sweet finish',
  });

  const loadTabData = async (tab: SubTab) => {
    setLoading(true);
    try {
      if (tab === 'batches') {
        const res = await apiFetch('/api/admin/roast-batches');
        if (res.ok) {
          const d = await res.json();
          setBatches(Array.isArray(d?.batches) ? d.batches : []);
        }
      } else if (tab === 'subscriptions') {
        const res = await apiFetch('/api/admin/subscriptions');
        if (res.ok) {
          const d = await res.json();
          setSubscriptions(Array.isArray(d?.subscriptions) ? d.subscriptions : []);
        }
      } else if (tab === 'referrals') {
        const res = await apiFetch('/api/admin/referrals');
        if (res.ok) {
          const d = await res.json();
          setReferrals(Array.isArray(d?.referrals) ? d.referrals : []);
        }
      } else if (tab === 'gifts') {
        const res = await apiFetch('/api/admin/gifts/unboxings');
        if (res.ok) {
          const d = await res.json();
          setGifts(Array.isArray(d?.gifts) ? d.gifts : []);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab]);

  const generateBatchCode = () => {
    const d = new Date();
    const ym = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    setBatchForm((f) => ({ ...f, batch_code: `ROAR-${ym}-${rand}` }));
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchForm.batch_code.trim()) {
      showToast('Vui lòng nhập hoặc tạo mã lô rang.');
      return;
    }
    const res = await apiFetch('/api/admin/roast-batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...batchForm,
        cupping_score: Number(batchForm.cupping_score || 85),
      }),
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) {
      showToast(d?.error || 'Không thể tạo lô rang mới.');
      return;
    }
    showToast(`Đã tạo hồ sơ mẻ rang ${batchForm.batch_code.toUpperCase()} thành công!`);
    setBatchForm((f) => ({ ...f, batch_code: '' }));
    loadTabData('batches');
  };

  const handleDeleteBatch = async (id: number) => {
    const res = await apiFetch(`/api/admin/roast-batches/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Đã xóa hồ sơ mẻ rang.');
      loadTabData('batches');
    }
  };

  const handleAdminSubUpdate = async (id: number, payload: { status?: string; dispatchNow?: boolean }, msg: string) => {
    const res = await apiFetch(`/api/admin/subscriptions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(msg);
      loadTabData('subscriptions');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-serif font-semibold text-[#202020] dark:text-white">
          Tăng trưởng: Mẻ rang QR · Giao định kỳ · Referral · Thiệp mở quà
        </h2>
        <p className="text-xs text-[#202020]/65 dark:text-white/65 mt-1">
          Quản lý hồ sơ truy xuất mẻ rang trực tiếp, xuất kho gói định kỳ, theo dõi thưởng giới thiệu bạn bè và thiệp sáp vàng.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#202020]/10 dark:border-[#2E443A] pb-3">
        {[
          { id: 'batches' as SubTab, label: 'Hồ sơ Mẻ Rang (QR)', icon: Flame },
          { id: 'subscriptions' as SubTab, label: 'Gói Giao Định Kỳ', icon: RefreshCw },
          { id: 'referrals' as SubTab, label: 'Giới Thiệu Bạn Bè', icon: Users },
          { id: 'gifts' as SubTab, label: 'Thiệp Mở Quà Sáp Vàng', icon: Gift },
        ].map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 border transition cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#00552B] text-white border-[#00552B]'
                : 'bg-white dark:bg-[#131D19] text-[#202020] dark:text-white border-[#202020]/12 dark:border-white/12 hover:border-[#00552B]'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ROAST BATCHES */}
      {activeTab === 'batches' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateBatch}
            className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#202020] dark:text-white">Tạo hồ sơ mẻ rang mới (hiển thị ngay tại /trace)</h3>
              <button
                type="button"
                onClick={generateBatchCode}
                className="text-xs font-mono text-[#00552B] dark:text-[#C6A667] hover:underline cursor-pointer"
              >
                + Sinh mã lô tự động
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Mã lô (VD: ROAR-2611-NEW)"
                value={batchForm.batch_code}
                onChange={(e) => setBatchForm({ ...batchForm, batch_code: e.target.value.toUpperCase() })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs font-mono dark:bg-[#23362E] dark:text-slate-50"
              />
              <select
                value={batchForm.product_slug}
                onChange={(e) => setBatchForm({ ...batchForm, product_slug: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-white dark:bg-[#23362E] text-xs dark:text-slate-50"
              >
                {products.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name_vi}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={batchForm.roast_date}
                onChange={(e) => setBatchForm({ ...batchForm, roast_date: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
              <input
                type="text"
                placeholder="Mức rang (VD: Medium-Dark)"
                value={batchForm.roast_level}
                onChange={(e) => setBatchForm({ ...batchForm, roast_level: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
              <input
                type="text"
                placeholder="Vùng nguyên liệu"
                value={batchForm.origin_region}
                onChange={(e) => setBatchForm({ ...batchForm, origin_region: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
              <input
                type="text"
                placeholder="Nông trại đối tác"
                value={batchForm.farm_partner}
                onChange={(e) => setBatchForm({ ...batchForm, farm_partner: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
              <input
                type="text"
                placeholder="Agtron / SCA (VD: 50)"
                value={batchForm.agtron_score}
                onChange={(e) => setBatchForm({ ...batchForm, agtron_score: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Điểm SCA (VD: 86.5)"
                value={batchForm.cupping_score}
                onChange={(e) => setBatchForm({ ...batchForm, cupping_score: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Ghi chú hương vị (VI)"
                value={batchForm.tasting_notes_vi}
                onChange={(e) => setBatchForm({ ...batchForm, tasting_notes_vi: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
              <input
                type="text"
                placeholder="Tasting Notes (EN)"
                value={batchForm.tasting_notes_en}
                onChange={(e) => setBatchForm({ ...batchForm, tasting_notes_en: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#202020]/15 dark:border-[#3D5B4D] bg-transparent text-xs dark:bg-[#23362E] dark:text-slate-50"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Lưu hồ sơ mẻ rang
            </button>
          </form>

          <div className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#202020]/10 dark:border-[#2E443A] text-[#202020]/60 dark:text-white/60 uppercase font-mono">
                <tr>
                  <th className="p-3">Mã lô</th>
                  <th className="p-3">Sản phẩm</th>
                  <th className="p-3">Ngày rang</th>
                  <th className="p-3">Trạng thái tươi</th>
                  <th className="p-3">SCA / Agtron</th>
                  <th className="p-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#202020]/10 dark:divide-white/10">
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-mono font-bold text-[#00552B] dark:text-[#C6A667]">{b.batch_code}</td>
                    <td className="p-3 font-medium">{b.product_name_vi}</td>
                    <td className="p-3 font-mono tabular-nums">{b.roast_date} ({b.daysSinceRoast}d)</td>
                    <td className="p-3">{b.freshnessLabelVi}</td>
                    <td className="p-3 font-mono tabular-nums">{Number(b.cupping_score).toFixed(1)} / #{b.agtron_score}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={`/trace/${b.batch_code}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1"
                        >
                          Xem <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteBatch(b.id)}
                          className="text-red-600 dark:text-red-400 hover:opacity-80 cursor-pointer"
                          title="Xóa mẻ rang"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && batches.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#202020]/50 dark:text-white/50">
                      Chưa có mẻ rang nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SUBSCRIPTIONS */}
      {activeTab === 'subscriptions' && (
        <div className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#202020]/10 dark:border-[#2E443A] text-[#202020]/60 dark:text-white/60 uppercase font-mono">
              <tr>
                <th className="p-3">Khách hàng</th>
                <th className="p-3">Sản phẩm & Độ xay</th>
                <th className="p-3">Chu kỳ</th>
                <th className="p-3">Kỳ giao tới</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202020]/10 dark:divide-white/10">
              {subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="p-3">
                    <p className="font-semibold">{s.full_name}</p>
                    <p className="text-[11px] text-[#202020]/60 dark:text-white/60">{s.email}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-medium">{s.product_name_vi} ({s.variant_label} × {s.quantity})</p>
                    <p className="text-[11px] text-[#202020]/60 dark:text-white/60">Xay: {s.grind_type} · Đã giao {s.total_deliveries} kỳ</p>
                  </td>
                  <td className="p-3 font-mono tabular-nums">{s.frequency_days} ngày (-{s.discount_pct}%)</td>
                  <td className="p-3 font-mono tabular-nums">{s.next_delivery_date}</td>
                  <td className="p-3 font-mono uppercase">{s.status}</td>
                  <td className="p-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleAdminSubUpdate(
                          s.id,
                          { dispatchNow: true },
                          `Đã xuất kho kỳ mới & gửi thông báo cho ${s.full_name}!`
                        )
                      }
                      className="px-2.5 py-1 rounded bg-[#00552B] text-white font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Truck className="w-3 h-3" /> Xuất kho kỳ này
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAdminSubUpdate(
                          s.id,
                          { status: s.status === 'active' ? 'paused' : 'active' },
                          'Đã cập nhật trạng thái gói định kỳ.'
                        )
                      }
                      className="px-2.5 py-1 rounded border border-[#202020]/15 dark:border-[#3D5B4D] cursor-pointer"
                    >
                      {s.status === 'active' ? 'Tạm dừng' : 'Kích hoạt'}
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && subscriptions.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[#202020]/50 dark:text-white/50">
                    Chưa có thành viên đăng ký gói giao định kỳ.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: REFERRALS */}
      {activeTab === 'referrals' && (
        <div className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#202020]/10 dark:border-[#2E443A] text-[#202020]/60 dark:text-white/60 uppercase font-mono">
              <tr>
                <th className="p-3">Người giới thiệu</th>
                <th className="p-3">Bạn được mời</th>
                <th className="p-3">Mã mời</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3 text-right">Thưởng Ví ROAR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202020]/10 dark:divide-white/10">
              {referrals.map((r) => (
                <tr key={r.id}>
                  <td className="p-3">
                    <p className="font-semibold">{r.referrer_name}</p>
                    <p className="text-[11px] text-[#202020]/60 dark:text-white/60">{r.referrer_email}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-medium">{r.referee_name}</p>
                    <p className="text-[11px] text-[#202020]/60 dark:text-white/60">{r.referee_email}</p>
                  </td>
                  <td className="p-3 font-mono">{r.referral_code}</td>
                  <td className="p-3">
                    <span className={r.status === 'rewarded' ? 'text-[#00552B] dark:text-[#7CE0A8] font-semibold' : 'text-amber-600'}>
                      {r.status === 'rewarded' ? 'Đã thưởng đơn đầu' : 'Đã đăng ký (chờ đơn đầu)'}
                    </span>
                  </td>
                  <td className="p-3 text-right font-mono font-semibold tabular-nums">
                    {formatPrice(Number(r.referrer_reward_vnd || 50000))}
                  </td>
                </tr>
              ))}
              {!loading && referrals.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-[#202020]/50 dark:text-white/50">
                    Chưa có lượt giới thiệu bạn bè nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: GIFT UNBOXINGS */}
      {activeTab === 'gifts' && (
        <div className="bg-white dark:bg-[#131D19] border border-[#202020]/12 dark:border-white/12 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#202020]/10 dark:border-[#2E443A] text-[#202020]/60 dark:text-white/60 uppercase font-mono">
              <tr>
                <th className="p-3">Người gửi → Người nhận</th>
                <th className="p-3">Lời chúc</th>
                <th className="p-3">Mã ưu đãi</th>
                <th className="p-3">Lượt mở / Nhận quà</th>
                <th className="p-3 text-right">Link thiệp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202020]/10 dark:divide-white/10">
              {gifts.map((g) => (
                <tr key={g.id}>
                  <td className="p-3 font-medium">
                    {g.sender_name} → <span className="text-[#00552B] dark:text-[#C6A667]">{g.recipient_name}</span>
                  </td>
                  <td className="p-3 max-w-xs truncate">{g.message}</td>
                  <td className="p-3 font-mono font-semibold">{g.voucher_code}</td>
                  <td className="p-3 font-mono tabular-nums">
                    {g.opened_count || 0} lượt · {g.claimed_at ? 'Đã nhận' : 'Chưa nhận'}
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/gift/${g.gift_token}`;
                          navigator.clipboard?.writeText(url).catch(() => {});
                          showToast('Đã sao chép link thiệp mở quà!');
                        }}
                        className="text-xs border border-[#202020]/15 dark:border-[#3D5B4D] px-2 py-1 rounded inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                      <a
                        href={`/gift/${g.gift_token}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1"
                      >
                        Mở <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && gifts.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-[#202020]/50 dark:text-white/50">
                    Chưa có thiệp mở quà tương tác nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
