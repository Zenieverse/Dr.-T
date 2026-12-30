import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { EXPERIMENTS } from '../data/quizzesAndExperiments';
import { CivLang } from '../types';

interface ExperimentsViewProps {
  lang: CivLang;
  completedExperimentIds: string[];
  onCompleteExperiment: (experimentId: string) => void;
}

export const ExperimentsView: React.FC<ExperimentsViewProps> = ({
  lang,
  completedExperimentIds,
  onCompleteExperiment,
}) => {
  const [activeId, setActiveId] = useState(EXPERIMENTS[0].id);

  // 1. Water filtration state
  const [gravelCm, setGravelCm] = useState(8);
  const [sandCm, setSandCm] = useState(12);
  const [charcoalCm, setCharcoalCm] = useState(6);
  const [disinfected, setDisinfected] = useState(false);

  // 2. Lever state
  const [loadKg, setLoadKg] = useState(60);
  const [loadArmM, setLoadArmM] = useState(1.2);
  const [effortArmM, setEffortArmM] = useState(2.4);

  // 3. Plant vascular state
  const [sunlight, setSunlight] = useState(65);
  const [soilMoisture, setSoilMoisture] = useState(70);
  const [stomataOpen, setStomataOpen] = useState(60);

  // 4. Civilization cascade state
  const [waterRes, setWaterRes] = useState(80);
  const [powerRes, setPowerRes] = useState(75);
  const [sanitationRes, setSanitationRes] = useState(85);
  const [trustRes, setTrustRes] = useState(70);

  const active = EXPERIMENTS.find((e) => e.id === activeId) || EXPERIMENTS[0];
  const isDone = completedExperimentIds.includes(active.id);

  // Water filter math
  const clarityPct = Math.min(99, Math.round(18 + gravelCm * 1.8 + sandCm * 2.6 + charcoalCm * 3.1));
  const microbeSafe = disinfected && clarityPct >= 65;

  // Lever math
  const ma = effortArmM / Math.max(0.2, loadArmM);
  const effortForceN = (loadKg * 9.81) / ma;

  // Plant vascular math
  const transpirationRate = Math.round((sunlight * 0.45 + soilMoisture * 0.3 + stomataOpen * 0.25) * (soilMoisture < 20 ? 0.45 : 1));
  const sugarProduction = Math.round((sunlight * 0.55 + soilMoisture * 0.25 + stomataOpen * 0.2));

  // Civilization cascade math
  const healthIndex = Math.round(waterRes * 0.38 + sanitationRes * 0.34 + powerRes * 0.14 + trustRes * 0.14);
  const foodIndex = Math.round(waterRes * 0.4 + powerRes * 0.25 + trustRes * 0.2 + sanitationRes * 0.15);
  const knowledgeIndex = Math.round(powerRes * 0.35 + trustRes * 0.4 + healthIndex * 0.25);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B1526]/12 pb-4">
        <div>
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
            {lang === 'vi' ? '4 Thí nghiệm & Mô phỏng Tương tác' : 'Experiments & Interactive Simulations'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
            {lang === 'vi'
              ? 'Thực hành nguyên lý vật lý, sinh học và hệ thống'
              : 'Hands-on visual models for water, mechanics, plants, and resilience'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onCompleteExperiment(active.id)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-sans font-semibold cursor-pointer whitespace-nowrap ${
            isDone ? 'bg-[#C9A24B] text-[#0B1526]' : 'bg-[#0B1526] text-[#F7F2E7]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isDone ? (lang === 'vi' ? 'Đã hoàn thành' : 'Completed') : lang === 'vi' ? 'Ghi nhận hoàn thành' : 'Log Experiment'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {EXPERIMENTS.map((exp) => (
          <button
            key={exp.id}
            type="button"
            onClick={() => setActiveId(exp.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-sans font-semibold whitespace-nowrap cursor-pointer ${
              exp.id === active.id
                ? 'bg-[#0B1526] text-[#F7F2E7]'
                : 'bg-white border border-[#0B1526]/15 text-[#334155] hover:border-[#C9A24B]'
            }`}
          >
            {exp.title[lang]}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="text-xl font-semibold text-[#0B1526]">{active.title[lang]}</h3>
          <p className="font-sans text-sm text-[#475569]">{active.summary[lang]}</p>
        </div>

        {active.type === 'water_filter' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Lớp sỏi thô (Gravel)' : 'Coarse Gravel Depth'}</span>
                  <span className="font-mono tabular-nums">{gravelCm} cm</span>
                </div>
                <input type="range" min="0" max="20" value={gravelCm} onChange={(e) => setGravelCm(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Lớp cát mịn (Fine Sand)' : 'Fine Sand Depth'}</span>
                  <span className="font-mono tabular-nums">{sandCm} cm</span>
                </div>
                <input type="range" min="0" max="20" value={sandCm} onChange={(e) => setSandCm(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Lớp than hoạt tính (Charcoal)' : 'Activated Charcoal Depth'}</span>
                  <span className="font-mono tabular-nums">{charcoalCm} cm</span>
                </div>
                <input type="range" min="0" max="15" value={charcoalCm} onChange={(e) => setCharcoalCm(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="flex items-center gap-2.5 text-sm font-sans font-semibold text-[#0B1526] pt-1 cursor-pointer">
                <input type="checkbox" checked={disinfected} onChange={(e) => setDisinfected(e.target.checked)} className="w-4 h-4 accent-[#0B1526]" />
                <span>
                  {lang === 'vi'
                    ? 'Đun sôi / Khử trùng sau lọc'
                    : 'Add Boiling / Verified Disinfection Step'}
                </span>
              </label>
            </div>

            <div className="lg:col-span-6 rounded-2xl bg-[#0B1526] p-5 text-[#F7F2E7] space-y-4">
              <svg viewBox="0 0 260 210" className="w-full max-w-[260px] mx-auto" role="img" aria-label="Layered water filter cross section">
                <rect x="70" y="15" width="120" height="170" rx="10" fill="#10203A" stroke="#C9A24B" strokeWidth="2" />
                <rect x="74" y="25" width="112" height="30" fill="#78716C" opacity="0.55" />
                <rect x="74" y="55" width="112" height={Math.max(4, gravelCm * 1.8)} fill="#94A3B8" />
                <rect x="74" y={55 + Math.max(4, gravelCm * 1.8)} width="112" height={Math.max(4, sandCm * 1.8)} fill="#E2C799" />
                <rect x="74" y={55 + Math.max(4, gravelCm * 1.8) + Math.max(4, sandCm * 1.8)} width="112" height={Math.max(4, charcoalCm * 1.8)} fill="#1E293B" />
                <rect x="115" y="185" width="30" height="16" fill={microbeSafe ? '#38BDF8' : '#D97706'} />
              </svg>
              <div className="grid grid-cols-2 gap-3 text-xs font-sans">
                <div className="rounded-xl bg-[#10203A] p-3">
                  <div className="text-[#CBD5E1]">{lang === 'vi' ? 'Độ trong (lọc cặn)' : 'Physical Clarity'}</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-[#F7F2E7]">{clarityPct}%</div>
                </div>
                <div className="rounded-xl bg-[#10203A] p-3">
                  <div className="text-[#CBD5E1]">{lang === 'vi' ? 'An toàn vi sinh' : 'Microbial Status'}</div>
                  <div className={`text-sm font-semibold inline-flex items-center gap-1 mt-1 ${microbeSafe ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {microbeSafe ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    <span>{microbeSafe ? (lang === 'vi' ? 'Đạt mô phỏng' : 'Modeled Safe') : lang === 'vi' ? 'Chưa khử trùng' : 'Not Disinfected'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {active.type === 'lever_mechanics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-4">
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Khối lượng tải' : 'Load Mass'}</span>
                  <span className="font-mono tabular-nums">{loadKg} kg</span>
                </div>
                <input type="range" min="10" max="150" value={loadKg} onChange={(e) => setLoadKg(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Cánh tay tải (d_load)' : 'Load Arm'}</span>
                  <span className="font-mono tabular-nums">{loadArmM.toFixed(1)} m</span>
                </div>
                <input type="range" min="0.4" max="3.0" step="0.1" value={loadArmM} onChange={(e) => setLoadArmM(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Cánh tay lực (d_effort)' : 'Effort Arm'}</span>
                  <span className="font-mono tabular-nums">{effortArmM.toFixed(1)} m</span>
                </div>
                <input type="range" min="0.4" max="4.0" step="0.1" value={effortArmM} onChange={(e) => setEffortArmM(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
            </div>
            <div className="lg:col-span-7 rounded-2xl bg-[#0B1526] p-5 text-[#F7F2E7] space-y-4">
              <svg viewBox="0 0 400 180" className="w-full" role="img" aria-label="First-class lever diagram">
                <line x1="20" y1="150" x2="380" y2="150" stroke="rgba(247,242,231,0.2)" strokeWidth="2" />
                {(() => {
                  const total = loadArmM + effortArmM;
                  const fulcrumX = 60 + (loadArmM / total) * 280;
                  return (
                    <>
                      <polygon points={`${fulcrumX},110 ${fulcrumX - 18},150 ${fulcrumX + 18},150`} fill="#C9A24B" />
                      <line x1="60" y1="110" x2="340" y2="110" stroke="#F7F2E7" strokeWidth="8" strokeLinecap="round" />
                      <rect x="40" y="68" width="40" height="38" rx="4" fill="#94A3B8" />
                      <text x="60" y="92" textAnchor="middle" fontSize="11" fill="#0B1526" fontWeight="700">{loadKg}kg</text>
                      <line x1="340" y1="60" x2="340" y2="104" stroke="#38BDF8" strokeWidth="4" />
                      <polygon points="340,108 333,96 347,96" fill="#38BDF8" />
                    </>
                  );
                })()}
              </svg>
              <div className="grid grid-cols-2 gap-3 text-xs font-sans">
                <div className="rounded-xl bg-[#10203A] p-3">
                  <div className="text-[#CBD5E1]">{lang === 'vi' ? 'Lợi thế cơ học (MA)' : 'Mechanical Advantage'}</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-[#C9A24B]">{ma.toFixed(2)}×</div>
                </div>
                <div className="rounded-xl bg-[#10203A] p-3">
                  <div className="text-[#CBD5E1]">{lang === 'vi' ? 'Lực nâng cần thiết' : 'Required Effort Force'}</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-[#F7F2E7]">{effortForceN.toFixed(0)} N</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {active.type === 'plant_vascular' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-4">
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Cường độ ánh sáng' : 'Sunlight Intensity'}</span>
                  <span className="font-mono tabular-nums">{sunlight}%</span>
                </div>
                <input type="range" min="10" max="100" value={sunlight} onChange={(e) => setSunlight(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Độ ẩm đất' : 'Soil Moisture'}</span>
                  <span className="font-mono tabular-nums">{soilMoisture}%</span>
                </div>
                <input type="range" min="5" max="100" value={soilMoisture} onChange={(e) => setSoilMoisture(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
              <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                <div className="flex justify-between">
                  <span>{lang === 'vi' ? 'Độ mở khí khổng' : 'Stomatal Opening'}</span>
                  <span className="font-mono tabular-nums">{stomataOpen}%</span>
                </div>
                <input type="range" min="10" max="100" value={stomataOpen} onChange={(e) => setStomataOpen(Number(e.target.value))} className="w-full accent-[#0B1526]" />
              </label>
            </div>
            <div className="lg:col-span-7 rounded-2xl bg-[#0B1526] p-5 text-[#F7F2E7] space-y-4">
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-sans mb-1">
                    <span>{lang === 'vi' ? 'Mạch gỗ (Xylem — nước đi lên)' : 'Xylem Upward Water Pull'}</span>
                    <span className="font-mono tabular-nums text-sky-300">{transpirationRate}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#10203A] overflow-hidden">
                    <div className="h-full bg-sky-400 transition-all" style={{ width: `${transpirationRate}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-sans mb-1">
                    <span>{lang === 'vi' ? 'Mạch rây (Phloem — phân phối đường)' : 'Phloem Sugar Transport'}</span>
                    <span className="font-mono tabular-nums text-[#C9A24B]">{sugarProduction}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#10203A] overflow-hidden">
                    <div className="h-full bg-[#C9A24B] transition-all" style={{ width: `${sugarProduction}%` }} />
                  </div>
                </div>
              </div>
              <p className="text-xs font-sans text-[#CBD5E1]">
                {soilMoisture < 20
                  ? lang === 'vi'
                    ? 'Cảnh báo: Độ ẩm đất thấp khiến khí khổng hạn chế thoát hơi nước để chống héo.'
                    : 'Low soil moisture restricts xylem flow even under high sunlight.'
                  : lang === 'vi'
                  ? 'Hệ vận chuyển kép duy trì cân bằng nước và năng lượng quang hợp.'
                  : 'Dual vascular transport balances transpiration cooling with sugar delivery.'}
              </p>
            </div>
          </div>
        )}

        {active.type === 'civilization_cascade' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              {[
                { label: lang === 'vi' ? 'Nước sạch' : 'Clean Water', value: waterRes, set: setWaterRes },
                { label: lang === 'vi' ? 'Điện năng' : 'Power Grid', value: powerRes, set: setPowerRes },
                { label: lang === 'vi' ? 'Vệ sinh công cộng' : 'Sanitation', value: sanitationRes, set: setSanitationRes },
                { label: lang === 'vi' ? 'Niềm tin & thiết chế' : 'Civic Trust', value: trustRes, set: setTrustRes },
              ].map((ctrl) => (
                <label key={ctrl.label} className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
                  <div className="flex justify-between">
                    <span>{ctrl.label}</span>
                    <span className="font-mono tabular-nums">{ctrl.value}%</span>
                  </div>
                  <input type="range" min="10" max="100" value={ctrl.value} onChange={(e) => ctrl.set(Number(e.target.value))} className="w-full accent-[#0B1526]" />
                </label>
              ))}
            </div>
            <div className="lg:col-span-6 rounded-2xl bg-[#0B1526] p-5 text-[#F7F2E7] space-y-3">
              {[
                { label: lang === 'vi' ? 'Sức khỏe cộng đồng' : 'Public Health', val: healthIndex },
                { label: lang === 'vi' ? 'An ninh lương thực' : 'Food Stability', val: foodIndex },
                { label: lang === 'vi' ? 'Bảo tồn tri thức' : 'Knowledge Continuity', val: knowledgeIndex },
              ].map((out) => (
                <div key={out.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-sans">
                    <span>{out.label}</span>
                    <span className="font-mono tabular-nums text-[#C9A24B]">{out.val}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#10203A] overflow-hidden">
                    <div
                      className={`h-full transition-all ${out.val >= 65 ? 'bg-emerald-400' : out.val >= 40 ? 'bg-amber-400' : 'bg-rose-400'}`}
                      style={{ width: `${out.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-[#F7F2E7] px-4 py-3 text-xs font-sans text-[#334155]">
          <Info className="w-4 h-4 text-[#8B6A21] shrink-0 mt-0.5" />
          <span>{active.safetyNote[lang]}</span>
        </div>
      </section>
    </div>
  );
};
