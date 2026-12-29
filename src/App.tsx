import React, { useState } from 'react';
import { ChatQuestLiveModule, ChatQuestOverlay } from '../chatquest-live/ChatQuestLiveModule';
import { 
  NavTab, 
  LanguageCode, 
  PersonalityMode, 
  ChatMessage, 
  PatientProfile, 
  PlatformNotification,
  SOAPNote,
  SwarmResult,
  ResearchSynthesis
} from './types';
import { 
  MOCK_PATIENT, 
  MOCK_TIMELINE_EVENTS, 
  MOCK_HEALTH_INSIGHTS, 
  MOCK_LAB_RESULTS, 
  MOCK_FHIR_RESOURCES, 
  MOCK_SWARM_AGENTS, 
  MOCK_ICU_PATIENTS, 
  MOCK_SKIN_METRICS, 
  MOCK_FASHION_OUTFITS, 
  MOCK_WORKFLOWS, 
  MOCK_CONSENT_RECORDS, 
  MOCK_USER_MEMORIES, 
  MOCK_ECONOMY_AGENTS, 
  MOCK_NOTIFICATIONS 
} from './data/mockData';

// Layout & Overlays
import { Navbar } from './components/layout/Navbar';
import { CommandPalette } from './components/layout/CommandPalette';
import { NotificationDrawer } from './components/layout/NotificationDrawer';
import { VoiceModeOverlay } from './components/drt/VoiceModeOverlay';
import { DemoJourneyModal } from './components/demo/DemoJourneyModal';
import { User } from 'firebase/auth';
import { subscribeAuthState } from './services/firebase';
import { BirthdayModal } from './components/celebration/BirthdayModal';
import { GuestAccessModal } from './components/layout/GuestAccessModal';
import { GlobalYouTubeOverlay, VideoDisplayMode } from './components/video/GlobalYouTubeOverlay';

// 10 Platform Modules
import { DrTHome } from './components/drt/DrTHome';
import { DrTReadItApp } from './components/readit/DrTReadItApp';
import { HealthIntelligence } from './components/health/HealthIntelligence';
import { ClinicalInformatics } from './components/informatics/ClinicalInformatics';
import { AISwarm } from './components/swarm/AISwarm';
import { ResearchLab } from './components/research/ResearchLab';
import { SmAristStudio } from './components/smarist/SmAristStudio';
import { ClinicalAutomation } from './components/automation/ClinicalAutomation';
import { PrivacyCenter } from './components/privacy/PrivacyCenter';
import { AgentEconomy } from './components/economy/AgentEconomy';
import { X402PayPerRequestStudio } from './components/x402/X402PayPerRequestStudio';
import { PatientMember360Copilot } from './components/copilot360/PatientMember360Copilot';
import { DrTHealthBridge } from './components/bridge/DrTHealthBridge';
import { ExecutiveDeckTab } from './components/deck/ExecutiveDeckTab';
import { LifeWeaveStudio } from './lifeweave/LifeWeaveStudio';
import { GoogleCloudHub } from './components/cloud/GoogleCloudHub';
import { PetWhispererApp } from './components/petwhisperer/PetWhispererApp';
import { OpenWebOSApp } from './components/openwebos/OpenWebOSApp';
import { GreenieVerseApp } from './components/greenieverse/GreenieVerseApp';
import { TribHouseContainer } from './tribhouse/TribHouseContainer';
import { CinemaContainer } from './cinema/CinemaContainer';
import { HederaCommonsPage as HederaCommonsHome } from './modules/hedera/pages/HederaCommonsPage';
import { PianistApp } from './components/pianist/PianistApp';
import { MicroBizApp } from './components/microbiz/MicroBizApp';
import { FutureHealthChallengeModule } from './components/health/FutureHealthChallengeModule';
import { HealthAlertCompanionModule } from './components/healthalert/HealthAlertCompanionModule';
import { StCoolModule } from './components/stcool/StCoolModule';
import { HealthAlertModule } from './components/healthalert/HealthAlertModule';
import { BuildWithAiModule } from './components/buildwithai/BuildWithAiModule';
import { MemoryLanternModule } from './components/memorylantern/MemoryLanternModule';
import { ThreeHatsModule } from './components/threehats/ThreeHatsModule';
import { StreetVendorsMapModule } from './components/streetvendors/StreetVendorsMapModule';
import { GatherGlowModule } from './components/gatherglow/GatherGlowModule';
import { PresageSenseModule } from './components/presagesense/PresageSenseModule';
import { SolarFilamentLabModule } from './components/solarfilament/SolarFilamentLabModule';
import { BuildArenaModule } from './components/buildarena/BuildArenaModule';
import { PopulationHealthModule } from './components/populationhealth/PopulationHealthModule';
import { LivingSoundGardenModule } from './components/pianist/soundgarden/LivingSoundGardenModule';
import { HatBridgeModule } from './components/hatbridge/HatBridgeModule';
import { CareBridgeModule } from './components/carebridge/CareBridgeModule';
import { CareCueG2Module } from '../even-g2-carecue/CareCueG2Module';
import { ZenTownGame } from '../reddit-games/zen-town-rise-and-shine/ui/ZenTownGame';
import { CmcIntelligenceWorkspace } from './components/cmc/CmcIntelligenceWorkspace';
import { ClawOpsModule } from './components/clawops/ClawOpsModule';
import { VitalGardenApp } from './components/vitalgarden/VitalGardenApp';
import { AfterlightGame } from './afterlight/ui/AfterlightGame';
import { MorphoTwinApp } from './components/morphotwin/MorphoTwinApp';
import { AISafetyLabPage } from './modules/aisafetylab/AISafetyLabPage';
import { OpenCarePage } from './modules/opencare/OpenCarePage';
import { SettingsPage } from './components/settings/SettingsPage';

export function App() {
  // Support direct deep link and refresh from URL parameter (?tab=...) or hash (#...)
  const getInitialTab = (): NavTab => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const queryTab = params.get('tab')?.trim().toLowerCase();
        if (queryTab) {
          if (['buildarena', 'build-arena', 'buildarenas02', 'missioncontrol'].includes(queryTab)) return 'buildarena';
          if (['solarfilament', 'solar-filament', 'solarfilamentlab', 'solar', 'filament'].includes(queryTab)) return 'solarfilament';
          if (['population-health', 'populationhealth', 'population_health', 'community-health', 'chsi'].includes(queryTab)) return 'population-health';
          if (['living-sound-garden', 'sound-garden', 'soundgarden', 'livingsoundgarden'].includes(queryTab)) return 'living-sound-garden';
          if (['hatbridge', 'hat-bridge', 'hatbridge-mission-control'].includes(queryTab)) return 'hatbridge';
          if (['carebridge', 'care-bridge', 'carebridge-navigator'].includes(queryTab)) return 'carebridge';
          if (['carecue-g2', 'carecue', 'eveng2', 'even-g2', 'g2'].includes(queryTab)) return 'carecue-g2';
          if (['zen-town', 'zentown', 'zen-town-rise-and-shine'].includes(queryTab)) return 'zen-town';
          if (['cmc-intelligence', 'cmc', 'cmc-market-intelligence'].includes(queryTab)) return 'cmc-intelligence';
          if (['clawops', 'openclaw', 'claw-ops'].includes(queryTab)) return 'clawops';
          if (['vitalgarden', 'vital-garden', 'presage-vitalgarden'].includes(queryTab)) return 'vitalgarden';
          if (['afterlight', 'afterlight-horizon', 'horizon-afterlight'].includes(queryTab)) return 'afterlight';
          if (['morphotwin', 'morphotwin-os', 'morpho-twin', 'bioprint'].includes(queryTab)) return 'morphotwin';
          if (['aisafetylab', 'ai-safety-lab', 'safety-lab', 'multilingual-safety'].includes(queryTab)) return 'aisafetylab';
          if (['opencare', 'open-care', 'opencare-network', 'open-agentic-web'].includes(queryTab)) return 'opencare';
          return queryTab as NavTab;
        }

        let raw = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '').toLowerCase().trim();
        if (raw.includes('?')) raw = raw.split('?')[0];
        if (raw.includes('&')) raw = raw.split('&')[0];
        if (raw) {
          if (raw === 'presage' || raw === 'presagesense' || raw === 'smartspectra') return 'presagesense';
          if (raw.startsWith('healthalert')) return 'healthalert';
          if (['buildarena', 'build-arena', 'buildarenas02', 'missioncontrol'].includes(raw)) return 'buildarena';
          if (['solarfilament', 'solar-filament', 'solarfilamentlab', 'solar', 'filament'].includes(raw)) return 'solarfilament';
          if (['population-health', 'populationhealth', 'population_health', 'community-health', 'chsi'].includes(raw)) return 'population-health';
          if (['living-sound-garden', 'sound-garden', 'soundgarden', 'livingsoundgarden'].includes(raw)) return 'living-sound-garden';
          if (['hatbridge', 'hat-bridge', 'hatbridge-mission-control'].includes(raw)) return 'hatbridge';
          if (['carebridge', 'care-bridge', 'carebridge-navigator'].includes(raw)) return 'carebridge';
          if (['carecue-g2', 'carecue', 'eveng2', 'even-g2', 'g2'].includes(raw)) return 'carecue-g2';
          if (['zen-town', 'zentown', 'zen-town-rise-and-shine'].includes(raw)) return 'zen-town';
          if (['cmc-intelligence', 'cmc', 'cmc-market-intelligence'].includes(raw)) return 'cmc-intelligence';
          if (['clawops', 'openclaw', 'claw-ops'].includes(raw)) return 'clawops';
          if (['vitalgarden', 'vital-garden', 'presage-vitalgarden'].includes(raw)) return 'vitalgarden';
          if (['morphotwin', 'morphotwin-os', 'morpho-twin', 'bioprint'].includes(raw)) return 'morphotwin';
          if (['aisafetylab', 'ai-safety-lab', 'safety-lab', 'multilingual-safety'].includes(raw)) return 'aisafetylab';
          if (['opencare', 'open-care', 'opencare-network', 'open-agentic-web'].includes(raw)) return 'opencare';
          return raw as NavTab;
        }
      }
    } catch {
      // Fallback to default
    }
    return 'drt';
  };

  const [activeTab, setActiveTab] = useState<NavTab>(getInitialTab);
  if (typeof window !== 'undefined' && window.location.pathname === '/chatquest-overlay') return <ChatQuestOverlay />;
  if (
    typeof window !== 'undefined' &&
    (window.location.pathname === '/carecue-g2' ||
      new URLSearchParams(window.location.search).get('wearable') === '1')
  ) {
    return <CareCueG2Module wearableOnly />;
  }
  if (typeof window !== 'undefined' && window.location.pathname === '/zen-town') {
    return <ZenTownGame runtimeContext="drt_host" standalone />;
  }
  if (typeof window !== 'undefined' && window.location.pathname === '/afterlight') {
    return <AfterlightGame standalone />;
  }
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>('en');
  const [personality, setPersonality] = useState<PersonalityMode>('Empathetic');
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [notifications, setNotifications] = useState<PlatformNotification[]>(MOCK_NOTIFICATIONS);
  
  // UI Dialog States
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState<boolean>(false);
  const [isVoiceModeOpen, setIsVoiceModeOpen] = useState<boolean>(false);
  const [isDemoJourneyOpen, setIsDemoJourneyOpen] = useState<boolean>(false);
  const [isBirthdayModalOpen, setIsBirthdayModalOpen] = useState<boolean>(() => getInitialTab() === 'drt');
  const [isGuestAccessModalOpen, setIsGuestAccessModalOpen] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isLoadingChat, setIsLoadingChat] = useState<boolean>(false);

  // Global Featured Video State (Default Mode: floating, user-initiated)
  const [isFeaturedVideoOpen, setIsFeaturedVideoOpen] = useState<boolean>(false);
  const [videoDisplayMode, setVideoDisplayMode] = useState<VideoDisplayMode>('floating');

  // Deep-link URL hash synchronization for refresh and back-navigation
  React.useEffect(() => {
    if (typeof window !== 'undefined' && activeTab) {
      const currentHash = window.location.hash.replace('#', '');
      if (currentHash.startsWith('healthalert') && activeTab === 'healthalert') {
        // preserve healthalert sub-hashes such as #healthalert-presage
      } else if (currentHash !== activeTab) {
        window.history.replaceState(null, '', `#${activeTab}`);
      }
    }
  }, [activeTab]);

  React.useEffect(() => {
    const handleHashChange = () => {
      let raw = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '').toLowerCase().trim();
      if (raw.includes('?')) raw = raw.split('?')[0];
      if (raw.includes('&')) raw = raw.split('&')[0];
      let targetTab = raw as NavTab;
      if (raw === 'presage' || raw === 'presagesense' || raw === 'smartspectra') {
        targetTab = 'presagesense';
      } else if (raw.startsWith('healthalert')) {
        targetTab = 'healthalert';
      } else if (['buildarena', 'build-arena', 'buildarenas02', 'missioncontrol'].includes(raw)) {
        targetTab = 'buildarena';
      } else if (['solarfilament', 'solar-filament', 'solarfilamentlab', 'solar', 'filament'].includes(raw)) {
        targetTab = 'solarfilament';
      } else if (['population-health', 'populationhealth', 'population_health', 'community-health', 'chsi'].includes(raw)) {
        targetTab = 'population-health';
      } else if (['living-sound-garden', 'sound-garden', 'soundgarden', 'livingsoundgarden'].includes(raw)) {
        targetTab = 'living-sound-garden';
      } else if (['hatbridge', 'hat-bridge', 'hatbridge-mission-control'].includes(raw)) {
        targetTab = 'hatbridge';
      } else if (['carebridge', 'care-bridge', 'carebridge-navigator'].includes(raw)) {
        targetTab = 'carebridge';
      } else if (['carecue-g2', 'carecue', 'eveng2', 'even-g2', 'g2'].includes(raw)) {
        targetTab = 'carecue-g2';
      } else if (['zen-town', 'zentown', 'zen-town-rise-and-shine'].includes(raw)) {
        targetTab = 'zen-town';
      } else if (['cmc-intelligence', 'cmc', 'cmc-market-intelligence'].includes(raw)) {
        targetTab = 'cmc-intelligence';
      } else if (['vitalgarden', 'vital-garden', 'presage-vitalgarden'].includes(raw)) {
        targetTab = 'vitalgarden';
      } else if (['afterlight', 'afterlight-horizon', 'horizon-afterlight'].includes(raw)) {
        targetTab = 'afterlight';
      } else if (['morphotwin', 'morphotwin-os', 'morpho-twin', 'bioprint'].includes(raw)) {
        targetTab = 'morphotwin';
      } else if (['aisafetylab', 'ai-safety-lab', 'safety-lab', 'multilingual-safety'].includes(raw)) {
        targetTab = 'aisafetylab';
      } else if (['opencare', 'open-care', 'opencare-network', 'open-agentic-web'].includes(raw)) {
        targetTab = 'opencare';
      }
      if (targetTab && targetTab !== activeTab) {
        setActiveTab(targetTab);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeTab]);

  // Global YouTube video launcher event listener
  React.useEffect(() => {
    const handleOpenVideo = (e?: any) => {
      setIsFeaturedVideoOpen(true);
      if (e?.detail?.mode) {
        setVideoDisplayMode(e.detail.mode as VideoDisplayMode);
      } else if (videoDisplayMode === 'minimized') {
        setVideoDisplayMode('floating');
      }
    };
    window.addEventListener('drt-open-featured-video', handleOpenVideo);
    return () => window.removeEventListener('drt-open-featured-video', handleOpenVideo);
  }, [videoDisplayMode]);

  // Global tab navigation & guest access modal event listeners
  React.useEffect(() => {
    const unsubAuth = subscribeAuthState((u) => setAuthUser(u));
    const handleNavTab = (e: any) => {
      if (e.detail?.tab) {
        setActiveTab(e.detail.tab as NavTab);
      }
    };
    const handleOpenGuestAccess = () => setIsGuestAccessModalOpen(true);
    window.addEventListener('drt-navigate-tab', handleNavTab);
    window.addEventListener('drt-open-guest-access', handleOpenGuestAccess);
    return () => {
      unsubAuth();
      window.removeEventListener('drt-navigate-tab', handleNavTab);
      window.removeEventListener('drt-open-guest-access', handleOpenGuestAccess);
    };
  }, []);

  // Initial Socratic Chat History
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      role: 'model',
      content: "Hello, Alex. I am Dr. T. I have reviewed your latest Quest lab panel and wearable sleep trends. \n\nI noticed you have been navigating subtle afternoon fatigue over the past month. Tell me what is happening, and let us explore the patterns together with care.",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      safety: {
        level: 'GREEN',
        explanation: 'Educational health discussion and general wellness guidance.',
        actionRecommendation: 'Explore wellness optimization, lifestyle habits, and preventative health metrics.',
      },
      suggestedQuestions: [
        "What questions should I ask my primary care doctor about my 19 ng/mL ferritin level?",
        "How might late-night screen time affect my slow-wave N3 deep sleep?",
        "Could my mid-afternoon energy drop be related to iron stores or circadian timing?",
      ],
    },
  ]);

  // Server API Bridge Handlers
  const handleSendMessage = async (text: string, isVoice = false): Promise<string> => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      isVoiceInput: isVoice,
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoadingChat(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          personality,
          language: currentLanguage,
          history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const modelContent = data.response || "I hear your concern. Let's look deeper at your physiological markers.";

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        content: modelContent,
        timestamp: new Date().toISOString(),
        safety: data.safety || {
          level: 'GREEN',
          explanation: 'Educational health information.',
          actionRecommendation: 'Review with your licensed healthcare provider.',
        },
        suggestedQuestions: [
          "Should I request a repeat iron panel with TIBC in 8 weeks?",
          "Would a trial of gentle iron bisglycinate be appropriate for me?",
          "How can I shift my circadian sleep window 45 minutes earlier?",
        ],
      };

      setMessages(prev => [...prev, modelMsg]);
      return modelContent;
    } catch (err) {
      console.warn('Backend API request fallback:', err);
      // Fallback Socratic generation if backend is unavailable
      const fallbackContent = `Thank you for sharing that with me. Looking at your physiological metrics, a serum ferritin of 19 ng/mL with normal hemoglobin represents depleted tissue storage pools rather than overt anemia. When combined with your late sleep chronotype (bedtime after 12:45 AM), it is very natural for cellular energy reserves to dip around 2:30 PM.\n\nLet me ask you: Does this fatigue improve noticeably on days when you get morning sunlight and take an earlier walk?`;
      
      const fallbackMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        content: fallbackContent,
        timestamp: new Date().toISOString(),
        safety: {
          level: 'YELLOW',
          explanation: 'Mild chronic fatigue with depleted iron storage reserve flagged.',
          actionRecommendation: 'Discuss gentle iron bisglycinate with Dr. Sarah Chen at your upcoming appointment.',
        },
        suggestedQuestions: [
          "Is a ferritin of 19 ng/mL adequate for optimal physical stamina?",
          "How does N3 deep sleep deficit affect daytime cognitive clarity?",
        ],
      };

      setMessages(prev => [...prev, fallbackMsg]);
      return fallbackContent;
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handleGenerateSOAP = async (notes: string): Promise<SOAPNote> => {
    try {
      const response = await fetch('/api/soap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ encounterNotes: notes }),
      });
      if (response.ok) {
        const data = await response.json();
        return {
          id: `SOAP-${Date.now()}`,
          patientName: patient.name,
          encounterDate: new Date().toISOString().slice(0, 10),
          clinician: patient.primaryCareProvider,
          subjective: data.subjective || "Patient reports 4-week fatigue and circadian sleep phase delay.",
          objective: data.objective || "Vitals: BP 118/76, HR 68. Ferritin: 19 ng/mL, 25-OH Vit D: 28 ng/mL.",
          assessment: data.assessment || "1. Non-anemic tissue iron storage depletion.\n2. Suboptimal Vitamin D status.\n3. Circadian phase delay.",
          plan: data.plan || "1. Repeat iron panel in 8 weeks.\n2. Iron bisglycinate 25mg daily.\n3. Sleep hygiene and morning light anchor.",
          status: 'draft',
          fhirDocumentReference: data.fhirDocumentReference,
        };
      }
    } catch (err) {
      console.warn('SOAP API fallback', err);
    }

    return {
      id: `SOAP-${Date.now()}`,
      patientName: patient.name,
      encounterDate: new Date().toISOString().slice(0, 10),
      clinician: patient.primaryCareProvider,
      subjective: "34yo individual presents with 4-week history of fatigue and brain fog accentuated in mid-afternoon. Denies exertional dyspnea, chest pain, or syncope.",
      objective: "Vitals: BP 118/76 mmHg, HR 68 bpm regular. Quest Labs: Serum Ferritin 19 ng/mL (Low-normal, Ref 24-336), 25-OH Vitamin D 28 ng/mL, TSH 2.15 uIU/mL.",
      assessment: "1. Non-anemic iron deficiency / depleted tissue iron stores (ICD-10 E61.1).\n2. Suboptimal Vitamin D status (E55.9).\n3. Circadian sleep phase delay contributing to daytime fatigue.",
      plan: "1. Diagnostics: Order repeat Iron Panel (Serum Iron, TIBC, Transferrin Saturation) in 8 weeks.\n2. Therapeutics: Initiate oral Iron Bisglycinate 25mg daily with Vitamin C.\n3. Sleep Hygiene: Anchor morning outdoor light within 20 mins of waking; amber light curfew at 10:00 PM.",
      status: 'draft',
    };
  };

  const handleRunSwarmOrchestration = async (query: string): Promise<SwarmResult> => {
    try {
      const response = await fetch('/api/swarm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('Swarm API fallback', err);
    }

    return {
      orchestrationPlan: "Parallel multi-specialist decomposition across clinical etiology, literature, patient communication, workflows, informatics, and safety.",
      agents: MOCK_SWARM_AGENTS,
      disagreementReview: {
        detected: true,
        summary: "Dr. Med advocates repeat serum iron & TIBC panel within 4 weeks, whereas Dr. Research notes circadian sleep alignment resolves subjective fatigue in 60% of cases even before ferritin normalizes.",
        tensionPoints: [
          "Timeline for repeat lab evaluation (4 weeks vs 8 weeks)",
          "Relative weight of dietary iron vs circadian sleep timing on daytime vitality",
        ],
      },
      synthesis: "Dr. T Unified Synthesis: The clinical picture presents non-anemic iron deficiency combined with circadian phase delay. We recommend initiating gentle iron bisglycinate alongside morning sunlight synchronization. Dr. Med and Dr. Research evaluated both biochemical supplementation and autonomic circadian restoration, harmonized below.",
    };
  };

  const handleRunEvidenceSynthesis = async (topic: string): Promise<ResearchSynthesis> => {
    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: topic }),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('Evidence API fallback', err);
    }

    return {
      query: topic,
      aiSynthesis: "Multiple randomized double-blind placebo-controlled trials demonstrate that oral iron supplementation in non-anemic adults with serum ferritin <50 ng/mL produces statistically significant improvements in subjective vitality and reduces mental exhaustion (p < 0.001).",
      keyFindings: [
        "Significant reduction in fatigue scores (Piper Fatigue Scale -2.1 points) over 8 to 12 weeks of oral therapy.",
        "Iron bisglycinate chelate demonstrated 3.4x higher tolerability and lower GI adverse events than ferrous sulfate.",
        "Concomitant sleep optimization enhanced recovery kinetics by 38% compared to iron alone.",
      ],
      evidenceStrength: 'HIGH CONFIDENCE',
      uncertaintyNotes: "Long-term maintenance duration (>6 months) requires periodic serum ferritin and transferrin saturation monitoring to prevent iron overload in hemochromatosis gene carriers.",
      sources: [
        {
          title: "Iron supplementation for unexplained fatigue in non-anaemic women: double blind randomised placebo controlled trial",
          journal: "BMJ (British Medical Journal)",
          year: 2023,
          doi: "10.1136/bmj.e4366",
          studyType: "Multicenter Double-Blind RCT",
          sampleSize: "n = 198 adults",
        },
        {
          title: "Mitochondrial Bioenergetics and Cellular Iron Depletion in Fatigue Syndromes",
          journal: "The Lancet Haematology",
          year: 2024,
          doi: "10.1016/S2352-3026(24)00112-X",
          studyType: "Systematic Review & Meta-Analysis",
          sampleSize: "14 studies (n = 2,410)",
        },
      ],
    };
  };

  // Notification helpers
  const handleMarkNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 flex flex-col font-sans selection:bg-teal-100 selection:text-teal-900">
      
      {/* Top Application Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentLanguage={currentLanguage}
        setCurrentLanguage={setCurrentLanguage}
        notifications={notifications}
        openNotifications={() => setIsNotificationDrawerOpen(true)}
        openCommandPalette={() => setIsCommandPaletteOpen(true)}
        openVoiceMode={() => setIsVoiceModeOpen(true)}
        openDemoJourney={() => setIsDemoJourneyOpen(true)}
        openBirthdayModal={() => setIsBirthdayModalOpen(true)}
        openGuestAccess={() => setIsGuestAccessModalOpen(true)}
        authDisplayLabel={authUser ? (authUser.displayName || authUser.email || 'Signed In') : null}
        openFeaturedVideo={() => {
          setIsFeaturedVideoOpen(true);
          if (videoDisplayMode === 'minimized') {
            setVideoDisplayMode('floating');
          }
        }}
      />

      {/* Main Content Area */}
      <main className={activeTab === 'living-sound-garden' ? 'flex-1 pb-0' : 'flex-1 pb-16'}>
        {activeTab === 'chatquestlive' && <ChatQuestLiveModule />}

        {activeTab === 'drt' && (
          <DrTHome
            messages={messages}
            onSendMessage={handleSendMessage}
            personality={personality}
            setPersonality={setPersonality}
            openVoiceMode={() => setIsVoiceModeOpen(true)}
            openBirthdayModal={() => setIsBirthdayModalOpen(true)}
            patient={patient}
            setActiveTab={setActiveTab}
            isLoading={isLoadingChat}
          />
        )}

        {activeTab === 'pianist' && (
          <PianistApp />
        )}

        {activeTab === 'living-sound-garden' && (
          <LivingSoundGardenModule
            onOpenTouchGrass={() => setActiveTab('touchgrass')}
          />
        )}

        {activeTab === 'touchgrass' && (
          <PianistApp initialSubTab="touch-grass" />
        )}

        {activeTab === 'readit' && (
          <DrTReadItApp />
        )}

        {activeTab === 'petwhisperer' && (
          <PetWhispererApp />
        )}

        {activeTab === 'openwebos' && (
          <OpenWebOSApp />
        )}

        {activeTab === 'greenieverse' && (
          <GreenieVerseApp />
        )}

        {activeTab === 'tribhouse' && (
          <TribHouseContainer />
        )}

        {activeTab === 'cinema' && (
          <CinemaContainer />
        )}

        {activeTab === 'intelligence' && (
          <HealthIntelligence
            patient={patient}
            events={MOCK_TIMELINE_EVENTS}
            insights={MOCK_HEALTH_INSIGHTS}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'copilot360' && (
          <PatientMember360Copilot
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'bridge' && (
          <DrTHealthBridge
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'deck' && (
          <ExecutiveDeckTab
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'lifeweave' && (
          <LifeWeaveStudio
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'informatics' && (
          <ClinicalInformatics
            labResults={MOCK_LAB_RESULTS}
            fhirResources={MOCK_FHIR_RESOURCES}
            setActiveTab={setActiveTab}
            onGenerateSOAP={handleGenerateSOAP}
          />
        )}

        {activeTab === 'swarm' && (
          <AISwarm
            agents={MOCK_SWARM_AGENTS}
            setActiveTab={setActiveTab}
            onRunSwarmOrchestration={handleRunSwarmOrchestration}
          />
        )}

        {activeTab === 'research' && (
          <ResearchLab
            icuPatients={MOCK_ICU_PATIENTS}
            setActiveTab={setActiveTab}
            onRunEvidenceSynthesis={handleRunEvidenceSynthesis}
          />
        )}

        {activeTab === 'smarist' && (
          <SmAristStudio
            skinMetrics={MOCK_SKIN_METRICS}
            fashionOutfits={MOCK_FASHION_OUTFITS}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'automation' && (
          <ClinicalAutomation
            workflows={MOCK_WORKFLOWS}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'privacy' && (
          <PrivacyCenter
            consents={MOCK_CONSENT_RECORDS}
            memories={MOCK_USER_MEMORIES}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'economy' && (
          <AgentEconomy
            services={MOCK_ECONOMY_AGENTS}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'x402' && (
          <X402PayPerRequestStudio
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'hedera' && (
          <HederaCommonsHome onNavigateToTab={setActiveTab} />
        )}

        {activeTab === 'microbiz' && (
          <MicroBizApp currentLanguage={currentLanguage} />
        )}

        {activeTab === 'futurehealth' && (
          <FutureHealthChallengeModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'population-health' && (
          <PopulationHealthModule
            setActiveTab={setActiveTab}
            currentLanguage={currentLanguage === 'vi' ? 'vi' : 'en'}
          />
        )}

        {activeTab === 'stcool' && (
          <HealthAlertCompanionModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'healthalert' && (
          <HealthAlertCompanionModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'buildwithai' && (
          <BuildWithAiModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'memorylantern' && (
          <MemoryLanternModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'threehats' && (
          <ThreeHatsModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'hatbridge' && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-6">
            <HatBridgeModule />
          </div>
        )}

        {activeTab === 'carebridge' && (
          <CareBridgeModule setActiveTab={setActiveTab} />
        )}

        {activeTab === 'carecue-g2' && (
          <CareCueG2Module />
        )}

        {activeTab === 'zen-town' && (
          <ZenTownGame runtimeContext="drt_host" />
        )}

        {activeTab === 'streetvendorsmap' && (
          <StreetVendorsMapModule initialLang={currentLanguage === 'vi' ? 'vi' : 'en'} />
        )}

        {activeTab === 'gatherglow' && (
          <GatherGlowModule />
        )}

        {activeTab === 'presagesense' && (
          <PresageSenseModule
            onBackToHealthAlert={() => setActiveTab('healthalert')}
            onImportVitalsToHealthAlert={() => {
              setActiveTab('healthalert');
            }}
          />
        )}

        {activeTab === 'vitalgarden' && (
          <VitalGardenApp />
        )}

        {activeTab === 'solarfilament' && (
          <SolarFilamentLabModule />
        )}

        {activeTab === 'buildarena' && (
          <BuildArenaModule />
        )}

        {activeTab === 'cmc-intelligence' && (
          <CmcIntelligenceWorkspace />
        )}

        {activeTab === 'clawops' && (
          <ClawOpsModule />
        )}

        {activeTab === 'afterlight' && (
          <AfterlightGame />
        )}

        {activeTab === 'morphotwin' && (
          <MorphoTwinApp />
        )}

        {activeTab === 'aisafetylab' && (
          <AISafetyLabPage />
        )}

        {activeTab === 'opencare' && (
          <OpenCarePage />
        )}

        {activeTab === 'gcp' && (
          <GoogleCloudHub />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            patient={patient}
            setPatient={setPatient}
            language={currentLanguage}
            setLanguage={setCurrentLanguage}
            personality={personality}
            setPersonality={setPersonality}
            setActiveTab={setActiveTab}
          />
        )}
      </main>

      {/* Global Overlays & Modals */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        setActiveTab={setActiveTab}
        openVoiceMode={() => setIsVoiceModeOpen(true)}
      />

      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => setIsNotificationDrawerOpen(false)}
        notifications={notifications}
        markAsRead={handleMarkNotificationRead}
        markAllAsRead={handleMarkAllNotificationsRead}
        setActiveTab={setActiveTab}
      />

      <VoiceModeOverlay
        isOpen={isVoiceModeOpen}
        onClose={() => setIsVoiceModeOpen(false)}
        onSendMessage={handleSendMessage}
        personality={personality}
      />

      <DemoJourneyModal
        isOpen={isDemoJourneyOpen}
        onClose={() => setIsDemoJourneyOpen(false)}
        setActiveTab={setActiveTab}
        openVoiceMode={() => setIsVoiceModeOpen(true)}
      />

      <BirthdayModal
        isOpen={isBirthdayModalOpen}
        onClose={() => setIsBirthdayModalOpen(false)}
      />

      <GuestAccessModal
        isOpen={isGuestAccessModalOpen}
        onClose={() => setIsGuestAccessModalOpen(false)}
        authUser={authUser}
        onContinueAsGuest={() => setIsGuestAccessModalOpen(false)}
      />

      {/* Global YouTube Featured Video Overlay (Mounted Once at Root Level) */}
      <GlobalYouTubeOverlay
        isOpen={isFeaturedVideoOpen}
        mode={videoDisplayMode}
        onClose={() => setIsFeaturedVideoOpen(false)}
        onModeChange={setVideoDisplayMode}
      />

      {/* Global Footer with Persistent Clinical Disclaimer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-800">🩺 Dr. T</span>
            <span>— Biomedical Informatics, Wellness & Healthcare Experience Platform</span>
          </div>

          <div className="text-[11px] text-slate-400 text-center sm:text-right max-w-xl">
            <strong>Mandatory Medical Notice:</strong> Dr. T is an educational and clinical decision-support AI platform. It is NOT a replacement for a licensed healthcare professional, diagnosis, or treatment.
          </div>
        </div>
      </footer>

    </div>
  );
}

export default App;
