import React, { useEffect, useRef, useState } from 'react';
import { NavTab, LanguageCode, PlatformNotification } from '../../types';
import { DR_T_AVATAR } from '../../assets/drTAvatar';
import { 
  HeartPulse, 
  Activity, 
  FileText, 
  Cpu, 
  FlaskConical, 
  Sparkles, 
  Bot, 
  ShieldCheck, 
  Zap, 
  Settings, 
  Mic, 
  Bell, 
  BellRing,
  Command, 
  Compass,
  Globe,
  Cloud,
  Cake,
  Trees,
  Infinity,
  Heart,
  Coins,
  Clapperboard,
  FileCheck,
  Stethoscope,
  Network,
  Presentation,
  Piano,
  Briefcase,
  Play,
  Hammer,
  Flame,
  MapPin,
  Gamepad2,
  Sun,
  Rocket,
  Users,
  UserCheck,
  Flower2,
  Layers,
  Glasses,
  Sunrise,
  TrendingUp,
  Menu,
  X,
  Sprout,
  Scale,
  BookOpen,
  Landmark
} from 'lucide-react';

interface NavbarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  currentLanguage: LanguageCode;
  setCurrentLanguage: (lang: LanguageCode) => void;
  notifications: PlatformNotification[];
  openNotifications: () => void;
  openCommandPalette: () => void;
  openVoiceMode: () => void;
  openDemoJourney: () => void;
  openBirthdayModal?: () => void;
  openFeaturedVideo?: () => void;
  openGuestAccess?: () => void;
  authDisplayLabel?: string | null;
}

const LANGUAGES: Array<{ code: LanguageCode; label: string; flag: string }> = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'vi', label: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'zh', label: '中文', flag: '🇨🇳' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentLanguage,
  setCurrentLanguage,
  notifications,
  openNotifications,
  openCommandPalette,
  openVoiceMode,
  openDemoJourney,
  openBirthdayModal,
  openFeaturedVideo,
  openGuestAccess,
  authDisplayLabel,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const activeTabButtonRef = useRef<HTMLButtonElement | null>(null);
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (activeTabButtonRef.current && typeof activeTabButtonRef.current.scrollIntoView === 'function') {
      activeTabButtonRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [activeTab]);

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: string }> = [
    { 
      id: 'drt', 
      label: 'Dr. T', 
      icon: (
        <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-rose-500 via-purple-500 to-teal-400 flex items-center justify-center shrink-0 text-white shadow-2xs">
          <Infinity className="w-3.5 h-3.5" />
        </div>
      ) 
    },
    { id: 'opencare', label: 'OpenCare Network', icon: <Network className="w-4 h-4 text-teal-700" />, badge: 'Open Web' },
    { id: 'civilization', label: 'Civilization Academy', icon: <BookOpen className="w-4 h-4 text-amber-600" />, badge: '23 Books' },
    { id: 'chronicle', label: '2026 Chronicle', icon: <Landmark className="w-4 h-4 text-amber-500" />, badge: 'Archive' },
    { id: 'pianist', label: '🎹 Pianist', icon: <Piano className="w-4 h-4 text-teal-400" />, badge: 'Adaptive' },
    { id: 'living-sound-garden', label: '🌸 Living Sound Garden', icon: <Flower2 className="w-4 h-4 text-amber-400" />, badge: 'Quest VR' },
    { id: 'touchgrass', label: '🌿 Touch Grass', icon: <Trees className="w-4 h-4 text-emerald-400" />, badge: 'Outdoor' },
    { id: 'bridge', label: 'Health Bridge', icon: <Stethoscope className="w-4 h-4 text-rose-500" />, badge: '11 Pillars' },
    // Backward-compatibility alias for legacy stcool and HealthAlert Companion references:
    // { id: 'stcool', label: 'HealthAlert Companion' }
    { id: 'chatquestlive', label: 'ChatQuest Live', icon: <Gamepad2 className="w-4 h-4 text-fuchsia-500" />, badge: 'Twitch' },
    { id: 'healthalert', label: 'Health Alert Mini', icon: <BellRing className="w-4 h-4 text-rose-500" />, badge: 'Mini' },
    { id: 'vitalgarden', label: '🌱 VitalGarden', icon: <Sprout className="w-4 h-4 text-emerald-500" />, badge: 'Presage R2' },
    { id: 'futurehealth', label: 'Future Health', icon: <HeartPulse className="w-4 h-4 text-teal-500" />, badge: 'Challenge 2026' },
    { id: 'population-health', label: 'Population Health', icon: <Users className="w-4 h-4 text-teal-600" />, badge: 'FHC 2026' },
    { id: 'buildwithai', label: 'Build With AI', icon: <Hammer className="w-4 h-4 text-indigo-600" />, badge: 'Workspace' },
    { id: 'memorylantern', label: 'Lantern Keeper', icon: <Flame className="w-4 h-4 text-amber-400" />, badge: 'Personal AI' },
    { id: 'threehats', label: 'Three Hats', icon: <Compass className="w-4 h-4 text-violet-400" />, badge: 'Roles' },
    { id: 'hatbridge', label: 'HatBridge', icon: <Layers className="w-4 h-4 text-teal-700" />, badge: 'Mission Control' },
    { id: 'carebridge', label: 'CareBridge', icon: <Stethoscope className="w-4 h-4 text-teal-700" />, badge: 'Codegeist 2026' },
    { id: 'carecue-g2', label: 'CareCue G2', icon: <Glasses className="w-4 h-4 text-emerald-600" />, badge: 'Even G2' },
    { id: 'zen-town', label: 'Zen Town', icon: <Sunrise className="w-4 h-4 text-amber-500" />, badge: 'Reddit 2026' },
    { id: 'streetvendorsmap', label: 'StreetVendorsMap', icon: <MapPin className="w-4 h-4 text-amber-500" />, badge: 'Gánh Mưu Sinh' },
    { id: 'gatherglow', label: 'Gather & Glow', icon: <Sparkles className="w-4 h-4 text-rose-500" />, badge: 'AI Events' },
    { id: 'deck', label: 'Executive Deck', icon: <Presentation className="w-4 h-4 text-purple-600" />, badge: 'MVP Brief' },
    { id: 'cinema', label: '🎬 Cinema', icon: <Clapperboard className="w-4 h-4 text-amber-500" />, badge: 'Studio' },
    { id: 'tribhouse', label: '🌳 Trib-House', icon: <Trees className="w-4 h-4 text-emerald-600" />, badge: 'Living Library' },
    { id: 'petwhisperer', label: 'K9Whisperer', icon: <span className="text-sm">🐾</span> },
    { id: 'openwebos', label: 'OpenWebOS', icon: <Globe className="w-4 h-4 text-cyan-500" />, badge: 'WebMCP' },
    { id: 'greenieverse', label: 'GreenieVerse', icon: <span className="text-sm">🌌</span>, badge: 'Galactic' },
    { id: 'intelligence', label: 'Health Intelligence', icon: <Activity className="w-4 h-4 text-emerald-500" /> },
    { id: 'copilot360', label: 'Patient 360 & Copilot', icon: <FileCheck className="w-4 h-4 text-indigo-500" />, badge: '360° AI' },
    { id: 'informatics', label: 'Clinical Informatics', icon: <FileText className="w-4 h-4 text-blue-500" /> },
    { id: 'swarm', label: 'AI Swarm', icon: <Cpu className="w-4 h-4 text-purple-500" />, badge: '7 Agents' },
    { id: 'research', label: 'Research Lab', icon: <FlaskConical className="w-4 h-4 text-amber-500" /> },
    { id: 'smarist', label: 'SmArtist AR', icon: <Sparkles className="w-4 h-4 text-pink-500" />, badge: 'AR' },
    { id: 'automation', label: 'Automation', icon: <Bot className="w-4 h-4 text-teal-500" /> },
    { id: 'lifeweave', label: 'LIFEWEAVE', icon: <Network className="w-4 h-4 text-cyan-600" />, badge: 'SWE Agent' },
    { id: 'hedera', label: 'Hedera Commons', icon: <ShieldCheck className="w-4 h-4 text-purple-600" />, badge: 'Trust & HCS' },
    { id: 'microbiz', label: 'MicroBiz', icon: <Briefcase className="w-4 h-4 text-emerald-600" />, badge: 'Made for All' },
    { id: 'privacy', label: 'Privacy', icon: <ShieldCheck className="w-4 h-4 text-indigo-500" /> },
    { id: 'x402', label: 'x402 Pay-Per-Request', icon: <Coins className="w-4 h-4 text-amber-500" />, badge: 'Bazaar & Challenge' },
    { id: 'economy', label: 'Agent Economy', icon: <Zap className="w-4 h-4 text-amber-500" /> },
    { id: 'solarfilament', label: '☀️ Solar Filament Lab', icon: <Sun className="w-4 h-4 text-amber-500" />, badge: 'Kaggle PQ' },
    { id: 'buildarena', label: '🚀 BuildArena S02', icon: <Rocket className="w-4 h-4 text-cyan-500" />, badge: 'Zenith-01' },
    { id: 'cmc-intelligence', label: 'CMC Market Intel', icon: <TrendingUp className="w-4 h-4 text-emerald-600" />, badge: 'CMC 2026' },
    { id: 'clawops', label: '🦞 ClawOps', icon: <Bot className="w-4 h-4 text-cyan-500" />, badge: 'OpenClaw' },
    { id: 'afterlight', label: '🌅 Afterlight', icon: <Sun className="w-4 h-4 text-amber-500" />, badge: 'Horizon 2026' },
    { id: 'morphotwin', label: 'MorphoTwin OS', icon: <Layers className="w-4 h-4 text-cyan-600" />, badge: '4D Bioprint' },
    { id: 'aisafetylab', label: 'AI Safety Lab', icon: <Scale className="w-4 h-4 text-teal-700" />, badge: 'EN · VI' },
    { id: 'gcp', label: 'Google Cloud & Firestore', icon: <Cloud className="w-4 h-4 text-sky-500" />, badge: 'GCP' },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 text-slate-400" /> },
  ];

  return (
    <header className="sticky top-0 z-40 w-full max-w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      {/* Top Banner & Quick Controls */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-w-0">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-3 min-w-0">
          
          {/* Logo & Identity */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('drt');
              setMobileMenuOpen(false);
            }}
            aria-label="Dr. T Home"
            className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer group select-none min-w-0 shrink text-left rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <div className="relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-rose-500 via-purple-500 to-teal-400 p-0.5 shadow-md shadow-rose-500/15 group-hover:scale-105 transition transform shrink-0">
              <div className="w-full h-full bg-gradient-to-br from-white via-rose-50/50 to-teal-50/50 rounded-[14px] flex items-center justify-center shadow-inner">
                <Infinity className="w-5 h-5 sm:w-6 sm:h-6 text-rose-500 group-hover:text-teal-600 transition-colors" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-gradient-to-tr from-rose-500 to-pink-500 border-2 border-white flex items-center justify-center shadow-xs">
                <Heart className="w-2 h-2 text-white fill-white" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-base sm:text-lg font-black bg-gradient-to-r from-rose-600 via-pink-600 to-teal-600 bg-clip-text text-transparent tracking-tight font-display whitespace-nowrap">
                  Dr. T
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-rose-50 to-teal-50 text-rose-800 border border-rose-200/80 shadow-2xs whitespace-nowrap">
                  <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500 shrink-0" />
                  <span>Polymath with Heart</span>
                </span>
              </div>
            </div>
          </button>

          {/* Center Quick Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Command Palette trigger (Desktop full bar, compact icon below xl) */}
            <button
              type="button"
              onClick={openCommandPalette}
              className="hidden xl:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs border border-slate-200 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
              title="Global Search & Commands (⌘K)"
              aria-label="Global Search and Commands"
            >
              <Command className="w-3.5 h-3.5 text-slate-400" />
              <span>Search or ask...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white rounded border border-slate-300 shadow-2xs text-slate-500">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={openCommandPalette}
              className="flex xl:hidden items-center justify-center p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
              title="Global Search & Commands (⌘K)"
              aria-label="Search or ask commands"
            >
              <Command className="w-4 h-4 text-slate-500" />
            </button>

            {/* Birthday Celebration Window Trigger (Desktop bar; inside responsive menu below xl) */}
            {openBirthdayModal && (
              <button
                type="button"
                onClick={openBirthdayModal}
                className="hidden xl:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-400 to-pink-500 hover:from-amber-500 hover:to-pink-600 text-slate-950 text-xs font-black shadow-sm shadow-amber-500/20 transition transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500"
                title="Open Birthday Dedication & Poem"
              >
                <Cake className="w-3.5 h-3.5 text-slate-950" />
                <span>🎂 Birthday</span>
              </button>
            )}

            {/* Voice Mode Quick Launch */}
            <button
              type="button"
              onClick={openVoiceMode}
              className="flex items-center space-x-1.5 p-2 xl:px-3 xl:py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs font-bold shadow-sm shadow-rose-500/20 transition animate-pulse focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500"
              title="Launch Live Voice Conversation"
              aria-label="Launch Live Voice Conversation"
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Live Voice</span>
            </button>

            {/* Watch Featured Video Launcher (Desktop bar; inside responsive menu below xl) */}
            <button
              type="button"
              onClick={openFeaturedVideo || (() => window.dispatchEvent(new CustomEvent('drt-open-featured-video')))}
              className="hidden xl:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 hover:from-red-500 hover:to-pink-500 text-white text-xs font-bold shadow-sm shadow-red-500/20 transition transform hover:scale-105 active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500"
              title="Watch Featured Video"
              aria-label="Watch Featured Video"
            >
              <Play className="w-3.5 h-3.5 fill-white text-white" />
              <span>Featured Video</span>
            </button>

            {/* Demo Journey Walkthrough (Desktop bar; inside responsive menu below xl) */}
            <button
              type="button"
              onClick={openDemoJourney}
              className="hidden xl:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <Compass className="w-3.5 h-3.5 text-teal-600" />
              <span>Guided Tour</span>
            </button>

            {/* Language Selector (Desktop dropdown; compact selection inside responsive menu below xl) */}
            <div className="relative group hidden md:block">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-expanded={langMenuOpen}
                aria-haspopup="menu"
                aria-label={`Select language (current: ${currentLanguage})`}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium border border-slate-200 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                <span className="uppercase text-[11px] font-bold">{currentLanguage}</span>
              </button>
              <div
                role="menu"
                className={`absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-50 ${
                  langMenuOpen ? 'block' : 'hidden group-hover:block'
                }`}
              >
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={currentLanguage === lang.code}
                    onClick={() => {
                      setCurrentLanguage(lang.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center space-x-2 hover:bg-slate-50 transition focus-visible:outline-hidden focus-visible:bg-slate-100 ${
                      currentLanguage === lang.code ? 'font-bold text-teal-700 bg-teal-50' : 'text-slate-700'
                    }`}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Guest / Session Access Control */}
            {openGuestAccess && (
              <button
                type="button"
                onClick={openGuestAccess}
                className={`flex items-center space-x-1.5 p-2 xl:px-2.5 xl:py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  authDisplayLabel
                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
                title={authDisplayLabel ? `Signed in as ${authDisplayLabel}` : 'Continue as Guest or Sign In'}
                aria-label={authDisplayLabel ? `Account: ${authDisplayLabel}` : 'Guest Mode or Sign In'}
              >
                <UserCheck className={`w-3.5 h-3.5 ${authDisplayLabel ? 'text-emerald-600' : 'text-teal-600'}`} />
                <span className="hidden xl:inline max-w-[110px] truncate">
                  {authDisplayLabel || 'Guest Mode'}
                </span>
              </button>
            )}

            {/* Notification Center Trigger */}
            <button
              type="button"
              onClick={openNotifications}
              className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
              title="Notifications"
              aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Accessible Responsive Quick Actions Menu Toggle (Tablet & Mobile < xl) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="drt-header-actions-menu"
              aria-label={mobileMenuOpen ? 'Close quick actions menu' : 'Open quick actions menu'}
              className="flex xl:hidden items-center justify-center p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

          </div>

        </div>

        {/* Accessible Responsive Quick Actions Panel (Tablet & Mobile < xl) */}
        {mobileMenuOpen && (
          <div
            id="drt-header-actions-menu"
            role="region"
            aria-label="Header quick actions"
            className="xl:hidden border-t border-slate-100 py-3 space-y-3 bg-white"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveTab('opencare');
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  activeTab === 'opencare'
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-200'
                }`}
              >
                <Network className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">OpenCare Network</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveTab('civilization');
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-600 ${
                  activeTab === 'civilization'
                    ? 'bg-[#0B1526] text-[#F7F2E7] border-[#C9A24B]'
                    : 'bg-amber-50 hover:bg-amber-100 text-slate-900 border-amber-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Civilization Academy</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveTab('chronicle');
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  activeTab === 'chronicle'
                    ? 'bg-[#07090F] text-[#E5C98E] border-[#D4AF6A]'
                    : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-slate-700'
                }`}
              >
                <Landmark className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">2026 Chronicle</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCommandPalette();
                }}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <Command className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">Search &amp; Ask</span>
              </button>

              {openBirthdayModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openBirthdayModal();
                  }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-rose-400 to-pink-500 text-slate-950 text-xs font-black shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <Cake className="w-3.5 h-3.5 shrink-0" />
                  <span>Birthday</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  (openFeaturedVideo || (() => window.dispatchEvent(new CustomEvent('drt-open-featured-video'))))();
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-red-600 to-pink-600 text-white text-xs font-bold shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <Play className="w-3.5 h-3.5 fill-white shrink-0" />
                <span>Featured Video</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openDemoJourney();
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <Compass className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span>Guided Tour</span>
              </button>

              {openGuestAccess && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openGuestAccess();
                  }}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span className="truncate">{authDisplayLabel || 'Guest Mode'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" /> Language:
              </span>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setCurrentLanguage(lang.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    currentLanguage === lang.code
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {lang.flag} {lang.code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Primary Tab Navigation Ribbon */}
        <nav
          aria-label="Dr. T Primary Navigation"
          className="flex w-full max-w-full min-w-0 space-x-1.5 overflow-x-auto scrollbar-none py-1.5 border-t border-slate-100"
        >
          {navItems.map((item) => {
            const isActive = 
              activeTab === item.id || 
              (item.id === 'healthalert' && (activeTab as string) === 'stcool') ||
              (item.id === 'stcool' && (activeTab as string) === 'healthalert');
            
            // Dynamic bright active styles
            const getActiveStyle = (id: NavTab) => {
              switch (id) {
                case 'drt':
                  return 'bg-gradient-to-r from-rose-500 via-purple-500 to-pink-500 text-white shadow-md shadow-rose-500/25 ring-1 ring-rose-300/40';
                case 'stcool':
                case 'healthalert':
                  return 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 ring-1 ring-rose-300/40';
                case 'tribhouse':
                  return 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-400/40';
                case 'petwhisperer':
                  return 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 ring-1 ring-amber-300/40';
                case 'openwebos':
                  return 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-300/40';
                case 'greenieverse':
                  return 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-500/25 ring-1 ring-teal-300/40';
                case 'intelligence':
                  return 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 ring-1 ring-emerald-300/40';
                case 'informatics':
                  return 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 ring-1 ring-blue-300/40';
                case 'swarm':
                  return 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/25 ring-1 ring-purple-300/40';
                case 'research':
                  return 'bg-gradient-to-r from-amber-600 to-yellow-600 text-white shadow-md shadow-amber-500/25 ring-1 ring-amber-300/40';
                case 'smarist':
                  return 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-500/25 ring-1 ring-pink-300/40';
                case 'automation':
                  return 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md shadow-teal-500/25 ring-1 ring-teal-300/40';
                case 'privacy':
                  return 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-500/25 ring-1 ring-indigo-300/40';
                case 'economy':
                  return 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-md shadow-amber-500/25 font-black ring-1 ring-amber-300/50';
                case 'solarfilament':
                  return 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-md shadow-amber-500/25 ring-1 ring-amber-300/40';
                case 'buildarena':
                  return 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-cyan-300/40';
                case 'cmc-intelligence':
                  return 'bg-slate-900 text-white shadow-md shadow-slate-900/25 ring-1 ring-emerald-400/40';
                case 'gcp':
                  return 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25 ring-1 ring-sky-300/40';
                case 'population-health':
                  return 'bg-gradient-to-r from-teal-700 to-emerald-600 text-white shadow-md shadow-teal-500/25 ring-1 ring-teal-300/40';
                case 'hatbridge':
                  return 'bg-slate-900 text-white shadow-md shadow-slate-900/25 ring-1 ring-teal-400/50';
                case 'carebridge':
                  return 'bg-teal-700 text-white shadow-md shadow-teal-700/25 ring-1 ring-teal-400/50';
                case 'carecue-g2':
                  return 'bg-emerald-700 text-white shadow-md shadow-emerald-700/25 ring-1 ring-emerald-400/50';
                case 'zen-town':
                  return 'bg-gradient-to-r from-amber-500 to-emerald-600 text-white shadow-md shadow-amber-500/25 ring-1 ring-amber-300/50';
                case 'vitalgarden':
                  return 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-300/50';
                case 'afterlight':
                  return 'bg-gradient-to-r from-amber-600 to-emerald-700 text-white shadow-md shadow-amber-500/25 ring-1 ring-amber-300/50';
                case 'morphotwin':
                  return 'bg-slate-900 text-white shadow-md shadow-slate-900/25 ring-1 ring-cyan-400/50';
                case 'aisafetylab':
                  return 'bg-slate-900 text-white shadow-md shadow-slate-900/25 ring-1 ring-teal-400/50';
                case 'opencare':
                  return 'bg-gradient-to-r from-teal-700 to-slate-900 text-white shadow-md shadow-teal-700/25 ring-1 ring-teal-400/50';
                case 'civilization':
                  return 'bg-[#0B1526] text-[#F7F2E7] shadow-md shadow-slate-900/25 ring-1 ring-[#C9A24B]/70';
                case 'chronicle':
                  return 'bg-[#07090F] text-[#E5C98E] shadow-md shadow-slate-950/35 ring-1 ring-[#D4AF6A]/75';
                case 'settings':
                  return 'bg-gradient-to-r from-slate-600 to-slate-700 text-white shadow-md shadow-slate-500/20';
                default:
                  return 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-500/25';
              }
            };

            return (
              <button
                key={item.id}
                ref={isActive ? activeTabButtonRef : undefined}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 ${
                  isActive
                    ? getActiveStyle(item.id)
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/90 border border-transparent hover:border-slate-200/60'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
                {item.badge && (
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase transition-colors ${
                    isActive ? 'bg-white/25 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 border border-slate-200/80'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

      </div>
    </header>
  );
};
