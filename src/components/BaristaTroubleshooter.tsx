import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Stethoscope } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

type MethodId = 'phin' | 'espresso' | 'v60' | 'moka' | 'coldbrew';
type SymptomId = 'sour' | 'bitter' | 'weak' | 'fast' | 'stalled' | 'thin_crema';

interface DiagnosisResult {
  stateVi: string;
  stateEn: string;
  extractionPosition: number; // 0 (Under) -> 50 (Sweet Spot) -> 100 (Over)
  rootCauseVi: string;
  rootCauseEn: string;
  priorityFixVi: string;
  priorityFixEn: string;
  checklistVi: string[];
  checklistEn: string[];
  suggestedSlug: string;
  suggestedNameVi: string;
  suggestedNameEn: string;
}

const METHODS: Array<{ id: MethodId; labelVi: string; labelEn: string }> = [
  { id: 'phin', labelVi: 'Phin Việt Nam', labelEn: 'Vietnamese Phin' },
  { id: 'espresso', labelVi: 'Máy Espresso', labelEn: 'Espresso 9 Bar' },
  { id: 'v60', labelVi: 'Pour-Over V60', labelEn: 'V60 Pour-Over' },
  { id: 'moka', labelVi: 'Ấm Moka Pot', labelEn: 'Moka Pot' },
  { id: 'coldbrew', labelVi: 'Cold Brew ủ lạnh', labelEn: 'Cold Brew' },
];

const SYMPTOMS: Array<{
  id: SymptomId;
  labelVi: string;
  labelEn: string;
  methods?: MethodId[];
}> = [
  { id: 'sour', labelVi: 'Chua gắt · Vị mỏng', labelEn: 'Sharp Sour · Thin' },
  { id: 'bitter', labelVi: 'Đắng khét · Chát cổ', labelEn: 'Burnt Bitter · Astringent' },
  { id: 'weak', labelVi: 'Nhạt nước · Thiếu hương', labelEn: 'Watery · Flat Aroma' },
  { id: 'fast', labelVi: 'Chảy quá nhanh', labelEn: 'Drains Too Fast', methods: ['phin', 'espresso', 'v60'] },
  { id: 'stalled', labelVi: 'Nghẹt · Chảy quá chậm', labelEn: 'Stalled · Too Slow', methods: ['phin', 'espresso', 'v60', 'moka'] },
  { id: 'thin_crema', labelVi: 'Crema mỏng · Tan nhanh', labelEn: 'Thin / Pale Crema', methods: ['espresso', 'moka'] },
];

function diagnoseBrew(method: MethodId, symptom: SymptomId): DiagnosisResult {
  if (symptom === 'sour' || symptom === 'fast') {
    const methodFixes: Record<MethodId, { fixVi: string; fixEn: string; checksVi: string[]; checksEn: string[] }> = {
      phin: {
        fixVi: 'Xay mịn hơn 1–2 nấc (~100 µm) và kéo dài bước ủ nở (bloom) đủ 45–60 giây với 30ml nước 92°C.',
        fixEn: 'Grind 1–2 clicks finer (~100 µm) and extend bloom to a full 45–60 seconds with 30ml of 92°C water.',
        checksVi: [
          'Tráng nóng phin trước khi cho bột để tránh tụt nhiệt xuống dưới 88°C.',
          'Đặt nắp gài phẳng nhẹ đều tay, không nghiêng làm nước chảy lách thành phin.',
          'Mục tiêu nhịp chảy chuẩn là ~1 giọt/giây, tổng thời gian 4–5 phút.',
        ],
        checksEn: [
          'Preheat the Phin so brew temperature stays above 90°C.',
          'Level the coffee bed before setting the gravity press so water does not channel.',
          'Target a steady 1 drop/sec cadence over 4–5 minutes total.',
        ],
      },
      espresso: {
        fixVi: 'Siết cỡ xay mịn hơn 1–2 nấc (về 250–300 µm) để kéo thời gian chiết xuất từ dưới 22 giây lên chuẩn 26–30 giây.',
        fixEn: 'Tighten grind 1–2 clicks finer (250–300 µm) to bring shot duration up to 26–30 seconds.',
        checksVi: [
          'Tăng nhẹ lượng bột +0.5g (ví dụ 18g → 18.5g) nếu rổ lọc còn khoảng trống.',
          'Dùng kim WDT đánh tơi bột trước khi nén phẳng 15kg để triệt channeling.',
          'Kiểm tra nhiệt nồi hơi đạt 91–93°C (nước nguội gây vị chua xanh).',
        ],
        checksEn: [
          'Increase dose by +0.5g (18g → 18.5g) if headroom allows.',
          'Use WDT distribution before tamping level to eliminate channeling.',
          'Verify boiler temperature holds 91–93°C.',
        ],
      },
      v60: {
        fixVi: 'Xay mịn hơn 2 nấc (~550–650 µm) và nâng nhiệt nước lên 92–94°C để chiết hết tầng ngọt.',
        fixEn: 'Grind 2 clicks finer (~550–650 µm) and raise brew water to 92–94°C to unlock sweetness.',
        checksVi: [
          'Chia nước thành 3–4 lần rót nhỏ thay vì rót 1 lần làm tuột nhanh.',
          'Rót xoáy ốc chậm ở tâm phễu, không xối thẳng lên thành giấy lọc.',
          'Đảm bảo tổng thời gian drawdown đạt 2 phút 30 – 3 phút 00.',
        ],
        checksEn: [
          'Split pours into 3–4 pulses instead of one flood pour.',
          'Pour gently in concentric circles at the center, avoiding filter walls.',
          'Target total drawdown between 2:30 and 3:00.',
        ],
      },
      moka: {
        fixVi: 'Rót nước sôi sẵn vào ngăn đáy (thay vì nước lạnh) và vặn nhỏ lửa liu riu để nước lên ổn định ở nhiệt cao.',
        fixEn: 'Preheat the bottom chamber with hot water and keep flame on low so extraction is hot and calm.',
        checksVi: [
          'Đong đầy ngang miệng phễu lọc, gạt phẳng mặt bột (không nén chặt).',
          'Chỉnh cỡ xay mịn hơn Phin một chút (~400–500 µm).',
          'Nhấc ấm ngay khi dòng cà phê chuyển vàng mật ong.',
        ],
        checksEn: [
          'Fill the basket level without tamping down.',
          'Use a fine-medium grind (~400–500 µm).',
          'Remove from heat as soon as the stream turns honey-blonde.',
        ],
      },
      coldbrew: {
        fixVi: 'Kéo dài thời gian ủ lạnh thêm +3 đến +4 giờ (đủ 14–16 giờ) hoặc siết tỷ lệ xuống 1:8.',
        fixEn: 'Extend cold steep by +3–4 hours (to 14–16h total) or tighten ratio to 1:8.',
        checksVi: [
          'Khuấy đều toàn bộ bề mặt bột sau 5 phút đầu để mọi hạt thấm nước.',
          'Chỉnh cỡ xay về thô vừa (950–1100 µm), không quá thô như hạt đập vỡ.',
          'Dùng nước lọc sạch độ cứng vừa (TDS 70–120 ppm).',
        ],
        checksEn: [
          'Stir thoroughly after 5 minutes so zero dry clumps float on top.',
          'Keep grind medium-coarse (950–1,100 µm) rather than boulder-coarse.',
          'Brew with clean filtered water (70–120 ppm TDS).',
        ],
      },
    };
    const m = methodFixes[method];
    return {
      stateVi: 'Thiếu chiết xuất (Under-extracted)',
      stateEn: 'Under-Extracted',
      extractionPosition: 18,
      rootCauseVi: 'Nước đi qua bột quá nhanh hoặc nhiệt chưa đủ, mới hòa tan axit chua mà chưa kịp kéo đường ngọt và độ sánh ra khỏi hạt.',
      rootCauseEn: 'Water moved too quickly or too cool through the bed, extracting sharp acids before balanced sugars and body could dissolve.',
      priorityFixVi: m.fixVi,
      priorityFixEn: m.fixEn,
      checklistVi: m.checksVi,
      checklistEn: m.checksEn,
      suggestedSlug: 'roar-phin-heritage',
      suggestedNameVi: 'ROAR Phin Di Sản (Cân bằng, hậu ngọt)',
      suggestedNameEn: 'ROAR Phin Heritage (Balanced & Sweet)',
    };
  }

  if (symptom === 'bitter' || symptom === 'stalled') {
    const isEspresso = method === 'espresso';
    return {
      stateVi: 'Chiết xuất quá mức (Over-extracted)',
      stateEn: 'Over-Extracted',
      extractionPosition: 84,
      rootCauseVi: 'Cỡ xay quá mịn gây bít lỗ lọc hoặc nhiệt độ nước quá nóng (>95°C) làm hòa tan các hợp chất đắng chát ở cuối quá trình chiết xuất.',
      rootCauseEn: 'Grind is too fine (choking flow) or brew water is scorching hot (>95°C), pulling dry, bitter wood compounds late in extraction.',
      priorityFixVi: isEspresso
        ? 'Mở cỡ xay thô hơn 1–2 nấc để shot chảy mượt 36g trong đúng 26–29 giây; hạ nhiệt máy về 90–91°C.'
        : 'Xay thô hơn 1–2 nấc (+120 µm) và hạ nhiệt nước xuống 89–91°C (chờ ấm sôi nguội 45 giây rồi mới rót).',
      priorityFixEn: isEspresso
        ? 'Coarsen grind 1–2 clicks so 36g yields smoothly in 26–29s; drop boiler temp to 90–91°C.'
        : 'Coarsen grind 1–2 clicks (+120 µm) and drop water temperature to 89–91°C.',
      checklistVi: [
        method === 'phin'
          ? 'Không nén nắp gài quá chặt tay — chỉ đặt vừa chạm phẳng mặt bột.'
          : 'Rút ngắn thời gian tiếp xúc giữa nước và bã cà phê khoảng 20–30 giây.',
        'Rây nhẹ bỏ lớp bột cám mịn nếu dùng máy xay lưỡi dao.',
        'Tắt dòng sớm (bỏ ~10% nước cuối) nếu pha Phin/Moka để giữ hậu vị sạch ngọt.',
      ],
      checklistEn: [
        method === 'phin'
          ? 'Do not press the Phin screen hard — let it rest lightly on the leveled bed.'
          : 'Shorten total contact time by 20–30 seconds.',
        'Sift excess fines if grinding with a blade grinder.',
        'Cut the final 10% tail on Phin/Moka to preserve a clean sweet finish.',
      ],
      suggestedSlug: 'ca-phe-rang-xay-hai-hoa-500g',
      suggestedNameVi: 'ROAR Rang Xay Hài Hòa 500g (Ít đắng gắt)',
      suggestedNameEn: 'ROAR Balanced Ground 500g (Smooth Low-Bitter)',
    };
  }

  if (symptom === 'thin_crema') {
    return {
      stateVi: 'Crema yếu · Thiếu áp suất hoặc hạt đã xả hết khí',
      stateEn: 'Weak Crema · Pressure or Degassing Issue',
      extractionPosition: 34,
      rootCauseVi: 'Hạt xay sẵn để mở quá lâu (mất khí CO₂ tạo bọt), cỡ xay hơi thô làm áp suất không đạt 9 Bar, hoặc tỷ lệ Arabica quá cao khi pha máy.',
      rootCauseEn: 'Grounds lost CO₂ from exposure, grind is slightly too coarse for 9-bar resistance, or blend lacks crema-building Robusta.',
      priorityFixVi: 'Xay tươi ngay trước khi pha (hạt rang trong vòng 7–30 ngày), siết xay mịn thêm 1 nấc và phối tối thiểu 30–50% Robusta Honey.',
      priorityFixEn: 'Grind fresh (beans roasted 7–30 days ago), tighten grind 1 click, and use at least 30–50% Robusta Honey.',
      checklistVi: [
        'Tăng lượng bột lên đúng chuẩn 18–19g cho tay pha đôi.',
        'Đóng kín túi có van 1 chiều hoặc hũ kín khí ngay sau mỗi lần lấy hạt.',
        'Tráng nóng tách sứ trước khi hứng shot để giữ lớp crema bền mịn.',
      ],
      checklistEn: [
        'Dose a full 18–19g into your double basket.',
        'Reseal one-way valve bags immediately after dosing.',
        'Preheat ceramic cups so crema stays dense and glossy.',
      ],
      suggestedSlug: 'roar-espresso-gold',
      suggestedNameVi: 'ROAR Espresso Gold (Crema hổ phách dày)',
      suggestedNameEn: 'ROAR Espresso Gold (Thick Tiger-Stripe Crema)',
    };
  }

  // symptom === 'weak'
  return {
    stateVi: 'Tỷ lệ pha loãng · Thiếu độ đậm (Low Strength)',
    stateEn: 'Low Brew Strength (Too Diluted)',
    extractionPosition: 30,
    rootCauseVi: 'Tỷ lệ nước so với cà phê đang quá nhiều (ví dụ >1:6 với Phin hoặc >1:17 với V60), hoặc đá viên tan quá nhanh vào cốt nóng.',
    rootCauseEn: 'Brew ratio is too diluted (e.g., >1:6 for Phin or >1:17 for V60), or ice melted too rapidly into hot concentrate.',
    priorityFixVi: 'Tăng lượng cà phê thêm +3g đến +5g (hoặc giảm 20% lượng nước rót) để tăng độ sánh TDS lên mức tròn vị.',
    priorityFixEn: 'Increase coffee dose by +3g to +5g (or cut water volume by 20%) to raise TDS body and aroma.',
    checklistVi: [
      'Với cà phê đá: luôn dùng đá viên già và để cốt nguội nhẹ 1 phút trước khi đổ đá.',
      'Khuấy đều cốt cà phê trước khi uống vì lớp tinh chất đậm lắng ở đáy ly.',
      'Chọn dòng nền Robusta / Culi nếu bạn thích gu đậm rõ vị khi uống cùng đá hoặc sữa đặc.',
    ],
    checklistEn: [
      'For iced coffee: use dense ice cubes and cool concentrate slightly before pouring over ice.',
      'Stir the finished cup well — heaviest aromatics settle at the bottom.',
      'Switch to a Robusta/Culi-forward roast if you prefer bold iced or milk coffee.',
    ],
    suggestedSlug: 'roar-dam-bold',
    suggestedNameVi: 'ROAR Đậm Bold (Nội lực dày sánh, chịu đá tốt)',
    suggestedNameEn: 'ROAR Bold (Full-Bodied, Built for Ice)',
  };
}

const SYMPTOM_COORDS: Record<SymptomId, { x: number; y: number }> = {
  sour: { x: 20, y: 46 },
  bitter: { x: 82, y: 58 },
  weak: { x: 46, y: 80 },
  fast: { x: 24, y: 74 },
  stalled: { x: 80, y: 24 },
  thin_crema: { x: 30, y: 72 },
};

export const BaristaTroubleshooter: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const isVi = lang === 'vi';

  const [method, setMethod] = useState<MethodId>('phin');
  const [symptom, setSymptom] = useState<SymptomId>('sour');
  const [compassPt, setCompassPt] = useState<{ x: number; y: number }>(SYMPTOM_COORDS.sour);
  const draggingCompassRef = useRef(false);

  const availableSymptoms = useMemo(
    () => SYMPTOMS.filter((s) => !s.methods || s.methods.includes(method)),
    [method]
  );

  const effectiveSymptom = availableSymptoms.some((s) => s.id === symptom)
    ? symptom
    : availableSymptoms[0].id;

  const isSweetSpot = Math.hypot(compassPt.x - 50, compassPt.y - 50) <= 14;

  const diagnosis = useMemo(
    () => diagnoseBrew(method, effectiveSymptom),
    [method, effectiveSymptom]
  );

  const compassVectorGuide = useMemo(() => {
    const dx = compassPt.x - 50; // <0 sour/under, >0 bitter/over
    const dy = compassPt.y - 50; // <0 strong/concentrated, >0 weak/watery
    if (Math.hypot(dx, dy) <= 14) {
      return {
        vi: 'Điểm Ngọt Chuẩn (Sweet Spot 18–22% EY) — Giữ nguyên công thức này!',
        en: 'Sweet Spot (18–22% EY) — Lock in this recipe!',
      };
    }
    const partsVi: string[] = [];
    const partsEn: string[] = [];
    if (dx < -14) {
      partsVi.push('Xay mịn hơn 1–2 nấc');
      partsEn.push('Grind 1–2 clicks finer');
    } else if (dx > 14) {
      partsVi.push('Xay thô hơn 1–2 nấc & hạ nhiệt 2°C');
      partsEn.push('Coarsen 1–2 clicks & lower temp 2°C');
    }
    if (dy > 14) {
      partsVi.push('Tăng thêm +2–3g cà phê (hoặc bớt nước)');
      partsEn.push('Add +2–3g coffee dose (or less water)');
    } else if (dy < -14) {
      partsVi.push('Thêm +15–20ml nước (hoặc giảm 2g bột)');
      partsEn.push('Add +15–20ml water (or -2g dose)');
    }
    return {
      vi: partsVi.join(' + '),
      en: partsEn.join(' + '),
    };
  }, [compassPt]);

  const updateCompassFromPointer = (clientX: number, clientY: number, el: SVGSVGElement) => {
    const rect = el.getBoundingClientRect();
    const nx = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    const ny = Math.max(8, Math.min(92, ((clientY - rect.top) / rect.height) * 100));
    setCompassPt({ x: Math.round(nx), y: Math.round(ny) });

    // Sync closest symptom automatically so full prescription stays coherent
    const dx = nx - 50;
    const dy = ny - 50;
    if (Math.abs(dy) > Math.abs(dx) && dy > 16) {
      setSymptom('weak');
    } else if (dx < -12) {
      setSymptom(dy > 18 && availableSymptoms.some((s) => s.id === 'fast') ? 'fast' : 'sour');
    } else if (dx > 12) {
      setSymptom(dy < -18 && availableSymptoms.some((s) => s.id === 'stalled') ? 'stalled' : 'bitter');
    }
  };

  return (
    <section
      id="barista-troubleshooter"
      className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-y lg:divide-y-0 divide-[#202020]/10 dark:divide-white/10">
        {/* LEFT: 2-Step Selector */}
        <div className="lg:col-span-5 p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5" />
              {t('Bác Sĩ Pha Chế · Chẩn Đoán Ly Cà Phê Tại Nhà', 'Barista Dial-In Doctor · Instant Cup Diagnosis')}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance">
              {t('Ly Vừa Pha Chưa Vừa Ý? Chỉnh Đúng 1 Bước Cho Ly Sau Ngon Ngay', 'Cup Off Balance? Fix Your Next Brew in One Step')}
            </h2>
            <p className="text-xs sm:text-sm text-[#202020]/70 dark:text-[#F1EFEA]/75 leading-relaxed">
              {t(
                'Chọn dụng cụ bạn vừa dùng và vị chưa ổn — hệ thống chỉ ngay nguyên nhân chiết xuất và thông số cần điều chỉnh.',
                'Select your brewing gear and taste issue — get the exact extraction cause and single highest-impact fix.'
              )}
            </p>
          </div>

          {/* Step 1: Method */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] block">
              01. {t('Bạn đang pha bằng dụng cụ nào?', 'Which brewer did you use?')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {METHODS.map((m) => {
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#00552B] text-white border-[#00552B]'
                        : 'bg-[#FAF7F0] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15 text-[#202020] dark:text-[#F1EFEA] hover:border-[#00552B]'
                    }`}
                  >
                    {isVi ? m.labelVi : m.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Symptom */}
          <div className="space-y-2.5 pt-2 border-t border-[#202020]/10 dark:border-white/10">
            <span className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA] block">
              02. {t('Ly cà phê vừa pha gặp vấn đề gì?', 'What did the cup taste or look like?')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableSymptoms.map((s) => {
                const active = effectiveSymptom === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSymptom(s.id);
                      setCompassPt(SYMPTOM_COORDS[s.id]);
                    }}
                    className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold text-left border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202020] dark:bg-[#C6A667] text-white dark:text-[#111111] border-[#202020] dark:border-[#C6A667]'
                        : 'bg-[#FAF7F0] dark:bg-[#0E1512] border-[#202020]/12 dark:border-white/15 text-[#202020] dark:text-[#F1EFEA] hover:border-[#00552B]'
                    }`}
                  >
                    {isVi ? s.labelVi : s.labelEn}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Prescription & Extraction Compass */}
        <div className="lg:col-span-7 p-6 sm:p-8 bg-[#FAF7F0]/60 dark:bg-[#0E1512]/55 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Interactive 2D Coffee Extraction Compass */}
            <div className="rounded-xl bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 flex flex-col items-center">
                <svg
                  viewBox="0 0 200 200"
                  className="w-[188px] h-[188px] select-none touch-none cursor-crosshair"
                  role="application"
                  aria-label={t('La bàn chiết xuất 2D tương tác', 'Interactive 2D Extraction Compass')}
                  onPointerDown={(e) => {
                    draggingCompassRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    updateCompassFromPointer(e.clientX, e.clientY, e.currentTarget);
                  }}
                  onPointerMove={(e) => {
                    if (!draggingCompassRef.current) return;
                    updateCompassFromPointer(e.clientX, e.clientY, e.currentTarget);
                  }}
                  onPointerUp={() => {
                    draggingCompassRef.current = false;
                  }}
                  onPointerCancel={() => {
                    draggingCompassRef.current = false;
                  }}
                >
                  {/* Compass Backdrop */}
                  <rect
                    x="12"
                    y="12"
                    width="176"
                    height="176"
                    rx="14"
                    className="fill-[#FAF7F0] dark:fill-[#0E1512] stroke-[#202020]/15 dark:stroke-white/15"
                    strokeWidth="1.2"
                  />
                  {/* Axes */}
                  <line x1="100" y1="20" x2="100" y2="180" stroke="currentColor" className="text-[#202020]/15 dark:text-white/15" strokeDasharray="3 3" />
                  <line x1="20" y1="100" x2="180" y2="100" stroke="currentColor" className="text-[#202020]/15 dark:text-white/15" strokeDasharray="3 3" />

                  {/* Sweet Spot Target Ring */}
                  <circle cx="100" cy="100" r="24" fill="rgba(0,85,43,0.14)" stroke="#00552B" strokeWidth="1.4" />
                  <circle cx="100" cy="100" r="4" fill="#00552B" />

                  {/* Axis Labels */}
                  <text x="100" y="25" textAnchor="middle" className="fill-[#202020]/65 dark:fill-[#F1EFEA]/70 text-[9px] font-bold">
                    {t('ĐẬM ĐẶC', 'STRONG')}
                  </text>
                  <text x="100" y="182" textAnchor="middle" className="fill-[#202020]/65 dark:fill-[#F1EFEA]/70 text-[9px] font-bold">
                    {t('LOÃNG / NHẠT', 'WEAK')}
                  </text>
                  <text x="20" y="96" textAnchor="start" className="fill-[#D97706] text-[9px] font-bold">
                    {t('CHUA', 'SOUR')}
                  </text>
                  <text x="180" y="96" textAnchor="end" className="fill-[#9A3412] dark:fill-[#F59E0B] text-[9px] font-bold">
                    {t('ĐẮNG', 'BITTER')}
                  </text>

                  {/* Guidance Vector Arrow toward Sweet Spot */}
                  {!isSweetSpot && (
                    <line
                      x1={compassPt.x * 2}
                      y1={compassPt.y * 2}
                      x2={100}
                      y2={100}
                      stroke="#C6A667"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* User Cup Pin */}
                  <circle
                    cx={compassPt.x * 2}
                    cy={compassPt.y * 2}
                    r="8"
                    fill={isSweetSpot ? '#00552B' : '#C6A667'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </svg>
                <span className="text-[10px] text-[#202020]/55 dark:text-[#F1EFEA]/60 mt-1">
                  {t('Chạm hoặc kéo chấm vàng theo vị ly bạn pha', 'Click or drag dot to match your cup taste')}
                </span>
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t('La Bàn Chiết Xuất 2D', '2D Extraction Compass')}</span>
                </p>
                <p className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA]">
                  {isSweetSpot
                    ? t('Điểm Ngọt Chuẩn ROAR (18–22% EY)', 'ROAR Sweet Spot (18–22% EY)')
                    : isVi
                      ? diagnosis.stateVi
                      : diagnosis.stateEn}
                </p>
                <div className="rounded-lg bg-[#FAF7F0] dark:bg-[#0E1512] border border-[#00552B]/15 dark:border-[#C6A667]/25 px-3 py-2 text-xs">
                  <span className="text-[10px] uppercase tracking-wider text-[#202020]/55 dark:text-[#F1EFEA]/55 block">
                    {t('Hướng chỉnh theo mũi tên La Bàn', 'Compass Vector Direction')}
                  </span>
                  <span className="font-bold text-[#00552B] dark:text-[#C6A667]">
                    {isVi ? compassVectorGuide.vi : compassVectorGuide.en}
                  </span>
                </div>
              </div>
            </div>

            {/* Priority Fix */}
            <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#16221C] border border-[#00552B]/25 dark:border-[#C6A667]/35 space-y-1.5">
              <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
                01. {t('1 Bước Chỉnh Ưu Tiên Cho Ly Tiếp Theo', 'Single Priority Adjustment for Your Next Cup')}
              </p>
              <p className="text-sm sm:text-[15px] font-bold text-[#202020] dark:text-[#F1EFEA] leading-relaxed">
                {isVi ? diagnosis.priorityFixVi : diagnosis.priorityFixEn}
              </p>
            </div>

            {/* Root Cause */}
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                02. {t('Vì sao xảy ra hiện tượng này?', 'Why This Happened')}
              </h3>
              <p className="text-xs sm:text-sm text-[#202020]/75 dark:text-[#F1EFEA]/80 leading-relaxed">
                {isVi ? diagnosis.rootCauseVi : diagnosis.rootCauseEn}
              </p>
            </div>

            {/* 3-Point Checklist */}
            <div className="space-y-2 pt-3 border-t border-[#202020]/10 dark:border-white/10">
              <h3 className="text-xs font-semibold text-[#202020] dark:text-[#F1EFEA]">
                03. {t('Checklist tinh chỉnh bổ sung từ Barista ROAR', 'Additional Barista Checkpoints')}
              </h3>
              <ul className="space-y-2">
                {(isVi ? diagnosis.checklistVi : diagnosis.checklistEn).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#202020]/80 dark:text-[#F1EFEA]/82 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Suggested Coffee Pairing */}
          <div className="pt-4 border-t border-[#202020]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <span className="text-[#202020]/60 dark:text-[#F1EFEA]/65 block">
                {t('Gợi ý dòng hạt dễ pha chuẩn nhất cho gu này:', 'Easiest ROAR roast to dial in for this style:')}
              </span>
              <span className="font-bold text-[#202020] dark:text-[#F1EFEA]">
                {isVi ? diagnosis.suggestedNameVi : diagnosis.suggestedNameEn}
              </span>
            </div>
            <Link
              to={localePath(`/product/${diagnosis.suggestedSlug}`)}
              className="px-4 py-2 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>{t('Xem sản phẩm', 'View Roast')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
