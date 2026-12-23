import React from 'react';
import {
  HelpCircle,
  ShieldCheck,
  AlertTriangle,
  Camera,
  Wind,
  BookOpen,
} from 'lucide-react';
import {
  VITALGARDEN_APP_VERSION,
  type VitalGardenSdkReadiness,
} from '../../types/vitalGarden';

interface VitalGardenHelpProps {
  readiness: VitalGardenSdkReadiness | null;
}

export const VitalGardenHelp: React.FC<VitalGardenHelpProps> = ({ readiness }) => {
  const requestedMetrics = readiness?.requestedMetrics ?? [];
  const supportedMetricLabels = requestedMetrics.map((metric) => {
    switch (metric) {
      case 'breathing.rate': return 'breathing rate';
      case 'breathing.amplitude': return 'breathing amplitude';
      case 'breathing.upperTrace': return 'breathing trace';
      case 'cardio.pulseRate': return 'pulse rate';
      case 'cardio.hrv': return 'HRV';
      case 'expression': return 'expression cues';
      default: return metric;
    }
  });
  const metricDisclosure = readiness
    ? supportedMetricLabels.length > 0
      ? `This server runtime is configured to request: ${supportedMetricLabels.join(', ')}. A configured metric is not a live measurement; values appear only after a genuine fresh SDK packet is decoded.`
      : 'The server has not reported a supported metric set yet. No live measurement should be assumed.'
    : 'The supported metric set is being checked. No live measurement should be assumed until the server reports a genuine decoded packet.';

  return (
    <div className="space-y-6 text-slate-100">
      <section className="rounded-2xl border border-white/10 bg-[#12211C] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <HelpCircle className="w-4 h-4" />
              <span>User Guide, Known Limitations &amp; Release Information</span>
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              How Presage VitalGarden Works
            </h2>
          </div>
          <div className="rounded-xl bg-black/30 border border-white/10 px-3.5 py-2 text-xs font-mono text-emerald-200">
            App v{readiness?.appVersion || VITALGARDEN_APP_VERSION} · SDK v{readiness?.sdkVersion || '3.4.0'}
          </div>
        </div>

        {/* Core Modes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-emerald-400/25 bg-black/25 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-200">
              <Camera className="w-4 h-4" />
              <span>1. Live Camera Garden</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Requires explicit privacy consent, browser webcam access, and a server-configured <code className="text-emerald-300">PRESAGE_API_KEY</code>. Samples frames transiently in memory for <code className="text-emerald-300">@smartspectra/node-sdk</code> processing. {metricDisclosure} VitalGarden never substitutes synthetic values when a signal is absent or stale.
            </p>
          </div>

          <div className="rounded-xl border border-teal-400/25 bg-black/25 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-teal-200">
              <Wind className="w-4 h-4" />
              <span>2. Mindfulness Studio</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              100% camera-free guided 1-minute, 3-minute, and 5-minute breathing pauses. Always available even without webcam hardware or Presage credentials, growing your sanctuary tree purely through consistent practice.
            </p>
          </div>
        </div>
      </section>

      {/* Known Limitations & Requirements */}
      <section className="rounded-2xl border border-amber-400/25 bg-[#12211C] p-6 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-300" />
          <span>Known Limitations &amp; Environment Requirements</span>
        </h3>
        <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed list-disc pl-5">
          <li>
            <strong className="text-white">Server Credential Requirement:</strong> Live optical signal extraction requires <code className="text-emerald-300">PRESAGE_API_KEY</code> configured as a server secret (e.g. Cloud Run environment secret). When unset, VitalGarden reports <code className="text-amber-300">CREDENTIAL_NOT_CONFIGURED</code> and blocks fake live metrics.
          </li>
          <li>
            <strong className="text-white">Lighting, Framing &amp; Warm-Up Latency:</strong> SmartSpectra optical sensing typically needs 5–15 seconds of steady illumination with your face centered and upper shoulders visible for breathing extraction. Excessive motion or backlighting triggers <code className="text-amber-300">SIGNAL_QUALITY_INSUFFICIENT</code>.
          </li>
          <li>
            <strong className="text-white">Browser &amp; Iframe Camera Constraints:</strong> Embedded preview iframes require <code className="text-emerald-300">Permissions-Policy</code> camera delegation and browser user permission. Use HTTPS or <code className="text-emerald-300">localhost</code> when granting camera access.
          </li>
          <li>
            <strong className="text-white">Local vs. Signed-In Storage:</strong> Without Firebase authentication, minimal participation summaries and retention preferences stay in browser <code className="text-emerald-300">localStorage</code>; signed-in Dr. T users sync owner-scoped summaries to Firestore (<code className="text-emerald-300">vitalgarden_sessions</code>, <code className="text-emerald-300">vitalgarden_consents</code>).
          </li>
        </ul>
      </section>

      {/* Non-Diagnostic Disclaimers & Support */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-white/10 bg-[#12211C] p-5 space-y-2">
          <h3 className="text-sm font-bold text-emerald-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Non-Diagnostic Terms &amp; Wellbeing Disclaimer</span>
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            VitalGarden is a non-diagnostic wellbeing and mindfulness experience within Dr. T. It is not a medical device, does not provide clinical screening, and must not be used to diagnose, treat, cure, prevent, or make decisions about any disease or health condition. Seek qualified medical care for health concerns.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#12211C] p-5 space-y-2">
          <h3 className="text-sm font-bold text-teal-200 flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            <span>Documentation &amp; Technical Support</span>
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Architecture, privacy disclosures, SDK testing steps, and submission notes are maintained in the Zenieverse Dr. T repository under <code className="text-emerald-300">docs/VITALGARDEN_*.md</code> (<code className="text-slate-200">https://github.com/Zenieverse/Dr.-T</code>).
          </p>
        </section>
      </div>
    </div>
  );
};
