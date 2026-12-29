import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  ExternalLink,
  Globe,
  KeyRound,
  LayoutDashboard,
  Lock,
  Network,
} from 'lucide-react';
import {
  OPENCARE_PARTNER_STANDALONE_PATH,
  OPENCARE_STANDALONE_PATH,
} from './data/opencareData';
import {
  appendOpenCareAudit,
  createEmptyRuntimeState,
  loadOpenCareRuntimeState,
  saveOpenCareRuntimeState,
} from './services/opencareClient';
import {
  DiscoveredPartnerSummary,
  OpenCareRuntimeState,
  OpenCareSubTab,
} from './types/opencare';
import { NetworkOverview } from './components/NetworkOverview';
import { AgentExplorer } from './components/AgentExplorer';
import { OpenWebDiscovery } from './components/OpenWebDiscovery';
import { CareCoordination } from './components/CareCoordination';
import { TrustAndConsent } from './components/TrustAndConsent';
import { ModelSettings } from './components/ModelSettings';
import { MarketSolution } from './components/MarketSolution';
import { ImpactDashboard } from './components/ImpactDashboard';

const SUB_TABS: Array<{ id: OpenCareSubTab; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Network Overview', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
  { id: 'agents', label: 'Agent Explorer', icon: <Bot className="h-3.5 w-3.5" /> },
  { id: 'discovery', label: 'Open Web Discovery', icon: <Globe className="h-3.5 w-3.5" /> },
  { id: 'coordination', label: 'Care Coordination', icon: <Activity className="h-3.5 w-3.5" /> },
  { id: 'consent', label: 'Trust & Consent', icon: <Lock className="h-3.5 w-3.5" /> },
  { id: 'models', label: 'Model Settings', icon: <KeyRound className="h-3.5 w-3.5" /> },
  { id: 'market', label: 'Market Solution', icon: <Briefcase className="h-3.5 w-3.5" /> },
  { id: 'impact', label: 'Impact Dashboard', icon: <BarChart3 className="h-3.5 w-3.5" /> },
];

export const OpenCarePage: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<OpenCareSubTab>('overview');
  const [runtimeState, setRuntimeState] = useState<OpenCareRuntimeState>(() =>
    loadOpenCareRuntimeState()
  );
  const [pendingConsentOrigin, setPendingConsentOrigin] = useState<string | null>(null);
  const [pendingConsentBrand, setPendingConsentBrand] = useState<string | null>(null);

  const handlePartnerValidated = (partner: DiscoveredPartnerSummary) => {
    const updated: OpenCareRuntimeState = {
      ...runtimeState,
      lastDiscoveredPartner: partner,
    };
    const withAudit = appendOpenCareAudit(
      updated,
      'partner_discovered',
      `Validated partner manifest for ${partner.brand}`,
      {
        origin: partner.origin,
        networkName: partner.networkName,
        agentCount: partner.agentCount,
      }
    );
    setRuntimeState(withAudit);
  };

  const handleRequestConsentForPartner = (origin: string, brand: string) => {
    setPendingConsentOrigin(origin);
    setPendingConsentBrand(brand);
    setActiveSubTab('consent');
  };

  const handleResetLocalState = () => {
    const fresh = createEmptyRuntimeState();
    saveOpenCareRuntimeState(fresh);
    setRuntimeState(fresh);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Module Header */}
      <header className="rounded-2xl border border-slate-200/80 bg-slate-900 text-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
              <Network className="h-4 w-4" />
              Dr. T OpenCare Network · Open Agentic Web (nsdeploy)
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              OpenCare Network Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              One open web. Many trusted agents. Better coordinated care.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href={OPENCARE_STANDALONE_PATH}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-500 transition-colors"
            >
              Launch /opencare/ <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={OPENCARE_PARTNER_STANDALONE_PATH}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors"
            >
              Launch /opencare-partner/ <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Sub-navigation */}
      <nav
        aria-label="OpenCare Network sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200"
      >
        {SUB_TABS.map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                isActive
                  ? 'border-teal-700 text-teal-800 bg-teal-50/70'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Section */}
      {activeSubTab === 'overview' && (
        <NetworkOverview runtimeState={runtimeState} onNavigate={setActiveSubTab} />
      )}
      {activeSubTab === 'agents' && <AgentExplorer />}
      {activeSubTab === 'discovery' && (
        <OpenWebDiscovery
          lastPartner={runtimeState.lastDiscoveredPartner}
          onPartnerValidated={handlePartnerValidated}
          onRequestConsentForPartner={handleRequestConsentForPartner}
        />
      )}
      {activeSubTab === 'coordination' && (
        <CareCoordination runtimeState={runtimeState} onStateChange={setRuntimeState} />
      )}
      {activeSubTab === 'consent' && (
        <TrustAndConsent
          runtimeState={runtimeState}
          pendingOrigin={pendingConsentOrigin}
          pendingBrand={pendingConsentBrand}
          onStateChange={setRuntimeState}
          onClearPending={() => {
            setPendingConsentOrigin(null);
            setPendingConsentBrand(null);
          }}
        />
      )}
      {activeSubTab === 'models' && <ModelSettings />}
      {activeSubTab === 'market' && <MarketSolution />}
      {activeSubTab === 'impact' && (
        <ImpactDashboard
          runtimeState={runtimeState}
          onResetLocalState={handleResetLocalState}
        />
      )}
    </div>
  );
};
