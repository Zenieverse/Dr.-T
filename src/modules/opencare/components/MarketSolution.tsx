import React, { useState } from 'react';
import { Briefcase, Calculator, CheckSquare, TrendingUp } from 'lucide-react';
import { MARKET_SOLUTION_DATA } from '../data/opencareData';

export const MarketSolution: React.FC = () => {
  const [monthlyInquiries, setMonthlyInquiries] = useState<number>(1200);
  const [minutesSavedPerInquiry, setMinutesSavedPerInquiry] = useState<number>(3.5);
  const [hourlyStaffCost, setHourlyStaffCost] = useState<number>(22);
  const [deflectionSharePct, setDeflectionSharePct] = useState<number>(30);

  const automatedInquiries = Math.round(monthlyInquiries * (deflectionSharePct / 100));
  const monthlyHoursSaved = (automatedInquiries * minutesSavedPerInquiry) / 60;
  const monthlyEstimatedSavings = monthlyHoursSaved * hourlyStaffCost;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-teal-700" />
            Commercial Value Proposition & Market Fit
          </h3>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
            Proposed business hypotheses — not realized revenue
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
          {MARKET_SOLUTION_DATA.valueProposition}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {MARKET_SOLUTION_DATA.customerSegments.map((seg) => (
            <div key={seg.segment} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-xs">
              <p className="font-bold text-slate-900">{seg.segment}</p>
              <p className="text-slate-600"><strong>Pain:</strong> {seg.pain}</p>
              <p className="text-teal-800"><strong>Fit:</strong> {seg.fit}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Business Impact Calculator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="h-4 w-4 text-teal-700" />
            Illustrative Coordinator-Time Impact Estimator (Hypothetical Inputs)
          </h4>
          <p className="mt-1 text-xs text-slate-600">
            Adjust assumptions to model potential administrative hours saved when routine hours,
            language, and accessibility lookups are answered via OpenCare manifests. Numbers reflect
            user-entered assumptions only — not verified customer outcomes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1.5 block">
            <span className="font-semibold text-slate-700">Monthly navigation inquiries</span>
            <input
              type="number"
              min={0}
              max={100000}
              value={monthlyInquiries}
              onChange={(e) => setMonthlyInquiries(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="font-semibold text-slate-700">Routine share answered (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={deflectionSharePct}
              onChange={(e) => setDeflectionSharePct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="font-semibold text-slate-700">Minutes saved / inquiry</span>
            <input
              type="number"
              min={0}
              max={60}
              step={0.5}
              value={minutesSavedPerInquiry}
              onChange={(e) => setMinutesSavedPerInquiry(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="font-semibold text-slate-700">Coordinator cost ($/hr)</span>
            <input
              type="number"
              min={0}
              max={300}
              value={hourlyStaffCost}
              onChange={(e) => setHourlyStaffCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Modeled Routine Lookups / Mo</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{automatedInquiries.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Modeled Hours Saved / Mo</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-800">{monthlyHoursSaved.toFixed(1)} hrs</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Illustrative Cost Equivalent / Mo</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              ${Math.round(monthlyEstimatedSavings).toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      {/* Pricing & Competitive Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h4 className="text-sm font-bold text-slate-900">Proposed Pricing Tiers (Hypotheses)</h4>
          <div className="space-y-2.5">
            {MARKET_SOLUTION_DATA.proposedPricing.map((tier) => (
              <div key={tier.tier} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{tier.tier}</span>
                  <span className="font-semibold text-teal-800">{tier.price}</span>
                </div>
                <p className="text-slate-600">{tier.scope}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-teal-700" />
            Pilot Roadmap (12-Week Validation Plan)
          </h4>
          <div className="space-y-2.5">
            {MARKET_SOLUTION_DATA.pilotRoadmap.map((step) => (
              <div key={step.phase} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1">
                <p className="font-bold text-slate-900">{step.phase}</p>
                <p className="text-slate-600">{step.milestone}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h4 className="text-sm font-bold text-slate-900">Competitive Positioning</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Approach</th>
                <th className="py-2 pr-4 font-semibold">Discovery</th>
                <th className="py-2 pr-4 font-semibold">Data Boundary</th>
                <th className="py-2 pr-4 font-semibold">Deployment</th>
                <th className="py-2 font-semibold">Safety</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MARKET_SOLUTION_DATA.competitivePositioning.map((row) => (
                <tr key={row.approach}>
                  <td className="py-2.5 pr-4 font-bold text-slate-900">{row.approach}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{row.discovery}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{row.patientData}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{row.deployment}</td>
                  <td className="py-2.5 text-slate-600">{row.safety}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <CheckSquare className="h-3.5 w-3.5 text-teal-700" />
          Go-to-Market Hypotheses to Validate
        </h4>
        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
          {MARKET_SOLUTION_DATA.goToMarketHypotheses.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};
