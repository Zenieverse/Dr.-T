import React, { useState, useEffect } from 'react';
import { NavTab } from '../../types';
import { 
  Search, 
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
  Upload, 
  FileSpreadsheet,
  Cloud,
  X,
  Trees,
  BookOpen,
  Clock,
  Coins,
  Clapperboard,
  Network,
  Leaf,
  Trophy,
  Globe,
  FileCheck,
  Stethoscope,
  FolderArchive,
  Award,
  Presentation,
  Piano,
  Music,
  Headphones,
  Compass,
  MapPin,
  EyeOff,
  Users,
  Store,
  ScanLine,
  Briefcase,
  Play,
  BellRing,
  Hammer,
  CheckCircle2,
  Camera,
  Flame,
  DollarSign,
  Sun,
  Rocket,
  Layers,
  GitBranch,
  Glasses,
  Sunrise,
  TrendingUp,
  Sprout,
  Scale,
  Landmark
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  setActiveTab: (tab: NavTab) => void;
  openVoiceMode: () => void;
  onSelectAction?: (actionKey: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  setActiveTab,
  openVoiceMode,
  onSelectAction,
}) => {
  const [search, setSearch] = useState('');

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // Toggle handled by parent
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commands = [
    {
      category: '🎬 Featured Video & Broadcasts',
      items: [
        {
          label: 'Watch Featured Video (Global Video Player — jQOC2qYPIvY)',
          icon: <Play className="w-4 h-4 text-red-500 fill-red-500" />,
          action: () => {
            window.dispatchEvent(new CustomEvent('drt-open-featured-video'));
            onClose();
          }
        }
      ]
    },
    {
      category: '🌅 Afterlight (Meta Horizon Creator Competition 2026)',
      items: [
        {
          label: 'Afterlight — Rebuild the Last Civilization (Survival & Resource Game)',
          icon: <Sun className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('afterlight');
            onClose();
          }
        }
      ]
    },
    {
      category: 'MorphoTwin OS (3D/4D Bioprinting Venture Workspace)',
      items: [
        {
          label: 'MorphoTwin OS — Compatibility Gate, Rheology, Perfusion, QC & Audio Hub',
          icon: <FlaskConical className="w-4 h-4 text-cyan-600" />,
          action: () => {
            setActiveTab('morphotwin');
            onClose();
          }
        }
      ]
    },
    {
      category: 'AI Safety Lab (Multilingual EN–VI Evaluation)',
      items: [
        {
          label: 'AI Safety Lab — Prompt Pairs, Manual Response Log, 0–2 Review & Comparison',
          icon: <Scale className="w-4 h-4 text-teal-700" />,
          action: () => {
            setActiveTab('aisafetylab');
            onClose();
          }
        }
      ]
    },
    {
      category: 'Dr. T OpenCare Network (Open Agentic Web)',
      items: [
        {
          label: 'OpenCare Network — 7 Agents, Open Web Discovery, Care Coordination, Consent & BYOK',
          icon: <Network className="w-4 h-4 text-teal-700" />,
          action: () => {
            setActiveTab('opencare');
            onClose();
          }
        }
      ]
    },
    {
      category: 'Civilization Academy (Bilingual EN/VI Encyclopedia)',
      items: [
        {
          label: 'Civilization Academy — 8 Paths, 23 Sections, Video Lessons, Maps, Tutor & Studio',
          icon: <BookOpen className="w-4 h-4 text-amber-600" />,
          action: () => {
            setActiveTab('civilization');
            onClose();
          }
        }
      ]
    },
    {
      category: 'Zenieverse — 2026: The Human × AI Chronicle',
      items: [
        {
          label: '2026 Chronicle — Interactive Museum Archive, Timeline, Reflections & 2027 Vision',
          icon: <Landmark className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('chronicle');
            onClose();
          }
        }
      ]
    },
    {
      category: '🌱 Presage VitalGarden (SmartSpectra Challenge — Round Two)',
      items: [
        {
          label: 'VitalGarden — Living Interactive Wellbeing Garden (Live Camera & Demo)',
          icon: <Sprout className="w-4 h-4 text-emerald-500" />,
          action: () => {
            setActiveTab('vitalgarden');
            onClose();
          }
        }
      ]
    },
    {
      category: '🔔 Health Alert Mini (Symptom-to-Care Orientation)',
      items: [
        {
          label: 'Health Alert Mini — Early Warning & Clinical Navigation',
          icon: <BellRing className="w-4 h-4 text-rose-500" />,
          action: () => {
            setActiveTab('healthalert');
            onClose();
          }
        },
        {
          label: 'Vision Alert — Physical Health Monitor Visual Reading Assistant (OpenCV 5 & AWS)',
          icon: <Camera className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('healthalert');
            onClose();
          }
        }
      ]
    },
    {
      category: '🌍 Population Health (Future Health Challenge 2026)',
      items: [
        {
          label: 'Population Health — Community Health Signal Intelligence (12 Workspaces)',
          icon: <Users className="w-4 h-4 text-teal-600" />,
          action: () => {
            setActiveTab('population-health');
            onClose();
          }
        },
        {
          label: 'Population Health — Screening, Care Navigation & k-Anonymity Governance',
          icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
          action: () => {
            setActiveTab('population-health');
            onClose();
          }
        }
      ]
    },
    {
      category: '🛠️ Build With AI (AI Engineering Workspace)',
      items: [
        {
          label: 'Build With AI — Idea to Tested, Documented AI Project',
          icon: <Hammer className="w-4 h-4 text-indigo-600" />,
          action: () => {
            setActiveTab('buildwithai');
            onClose();
          }
        },
        {
          label: 'Build With AI — Draft & Validate scope.md, prd.md, spec.md',
          icon: <FileText className="w-4 h-4 text-teal-600" />,
          action: () => {
            setActiveTab('buildwithai');
            onClose();
          }
        },
        {
          label: 'Build With AI — Project Quality & Release Readiness Checklist',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
          action: () => {
            setActiveTab('buildwithai');
            onClose();
          }
        }
      ]
    },
    {
      category: '🏮 Memory Lantern — Stories That Stay (Hacktoberfest Week 4)',
      items: [
        {
          label: 'Memory Lantern — Open-Weight Gemma Narrative Sanctuary & Garden',
          icon: <Flame className="w-4 h-4 text-amber-400" />,
          action: () => {
            setActiveTab('memorylantern');
            onClose();
          }
        },
        {
          label: 'Memory Lantern — Compose Story with Gemma 2 Open AI',
          icon: <Sparkles className="w-4 h-4 text-amber-300" />,
          action: () => {
            setActiveTab('memorylantern');
            onClose();
          }
        },
        {
          label: 'Memory Lantern — Chronicle Timeline & Printable Tributes',
          icon: <BookOpen className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('memorylantern');
            onClose();
          }
        }
      ]
    },
    {
      category: '🎩 Three Hats — Many Roles (Professional, Personal & Social Balance)',
      items: [
        {
          label: 'Three Hats — Role Map, Weekly Commitments & Balance Tracker',
          icon: <Compass className="w-4 h-4 text-violet-400" />,
          action: () => {
            setActiveTab('threehats');
            onClose();
          }
        }
      ]
    },
    {
      category: '🧭 Dr. T — HatBridge: Life & Work Mission Control (Codegeist 2026)',
      items: [
        {
          label: 'HatBridge — My Hats, Today Bridge & Cross-Role Continuity',
          icon: <Layers className="w-4 h-4 text-teal-600" />,
          action: () => {
            setActiveTab('hatbridge');
            onClose();
          }
        },
        {
          label: 'HatBridge — 8-Question Re-entry Brief, Decision Memory & Role Handoffs',
          icon: <GitBranch className="w-4 h-4 text-slate-700" />,
          action: () => {
            setActiveTab('hatbridge');
            onClose();
          }
        },
        {
          label: 'HatBridge — Time Protection & Atlassian Jira / Confluence Workspace',
          icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
          action: () => {
            setActiveTab('hatbridge');
            onClose();
          }
        }
      ]
    },
    {
      category: '🩺 Dr. T — CareBridge: Healthcare Continuity & JSM (Codegeist 2026)',
      items: [
        {
          label: 'CareBridge — Care Overview & Non-Emergency Follow-Up Coordination',
          icon: <Stethoscope className="w-4 h-4 text-teal-700" />,
          action: () => {
            setActiveTab('carebridge');
            onClose();
          }
        },
        {
          label: 'CareBridge — Jira Service Management Requests & Confluence Knowledge Hub',
          icon: <FileCheck className="w-4 h-4 text-teal-600" />,
          action: () => {
            setActiveTab('carebridge');
            onClose();
          }
        },
        {
          label: 'CareBridge — Rovo Healthcare Assistant & 4-Bucket Care Re-entry Brief',
          icon: <Bot className="w-4 h-4 text-slate-700" />,
          action: () => {
            setActiveTab('carebridge');
            onClose();
          }
        }
      ]
    },
    {
      category: '👓 Dr. T CareCue G2 — Even Realities G2 & Telegram (Hackathon 2026)',
      items: [
        {
          label: 'CareCue G2 — 576×288 Waveguide HUD Simulator, AI Drafts & Wearer Confirmation',
          icon: <Glasses className="w-4 h-4 text-emerald-600" />,
          action: () => {
            setActiveTab('carecue-g2');
            onClose();
          }
        }
      ]
    },
    {
      category: '🌅 Zen Town: Rise and Shine — Reddit Game of the Day 2026',
      items: [
        {
          label: 'Zen Town: Rise and Shine — Cooperative Daily Town Strategy & MicroBiz Bridge',
          icon: <Sunrise className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('zen-town');
            onClose();
          }
        }
      ]
    },
    {
      category: '🥢 StreetVendorsMap — Gánh Mưu Sinh (Community Initiative)',
      items: [
        {
          label: 'StreetVendorsMap — Bản Đồ Gánh Mưu Sinh (Bilingual EN/VI)',
          icon: <MapPin className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('streetvendorsmap');
            onClose();
          }
        },
        {
          label: 'StreetVendorsMap — Đặt Shipper Grab & Xanh SM Giao Tận Nơi',
          icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
          action: () => {
            setActiveTab('streetvendorsmap');
            onClose();
          }
        }
      ]
    },
    {
      category: '🏮 Gather & Glow — Complete AI-Powered Event Planning Assistant',
      items: [
        {
          label: 'Gather & Glow — Master AI Event Planner & Concept Architecture',
          icon: <Sparkles className="w-4 h-4 text-rose-500" />,
          action: () => {
            setActiveTab('gatherglow');
            onClose();
          }
        },
        {
          label: 'Gather & Glow — Smart Budget Manager & MicroBiz Ledger Voucher',
          icon: <DollarSign className="w-4 h-4 text-emerald-500" />,
          action: () => {
            setActiveTab('gatherglow');
            onClose();
          }
        },
        {
          label: 'Gather & Glow — Three Hats Team Roles & Master Day-Of Run-Sheet',
          icon: <Compass className="w-4 h-4 text-purple-500" />,
          action: () => {
            setActiveTab('gatherglow');
            onClose();
          }
        }
      ]
    },
    {
      category: '🎹 PIANIST & 🌿 Touch Grass (Outdoor Music Discovery)',
      items: [
        {
          label: 'PIANIST — Touch Grass: 60-Second Music Walk (Outdoor Signature Demo)',
          icon: <Compass className="w-4 h-4 text-emerald-400" />,
          action: () => {
            setActiveTab('touchgrass');
            onClose();
          }
        },
        {
          label: 'Touch Grass: Outdoor Rhythm Hunt (Footsteps, Rain, Traffic, Bells)',
          icon: <Clock className="w-4 h-4 text-emerald-300" />,
          action: () => {
            setActiveTab('touchgrass');
            onClose();
          }
        },
        {
          label: 'Touch Grass: Melody Hunt & Avian Contour Reproduction',
          icon: <Headphones className="w-4 h-4 text-teal-400" />,
          action: () => {
            setActiveTab('touchgrass');
            onClose();
          }
        },
        {
          label: 'Touch Grass: Acoustic Sound Map Radar (No-GPS Coarse Plotter)',
          icon: <MapPin className="w-4 h-4 text-amber-400" />,
          action: () => {
            setActiveTab('touchgrass');
            onClose();
          }
        },
        {
          label: 'Touch Grass: 60-Second Silence Mission (Active Listening Training)',
          icon: <EyeOff className="w-4 h-4 text-purple-400" />,
          action: () => {
            setActiveTab('touchgrass');
            onClose();
          }
        },
        {
          label: 'PIANIST: Today\'s Practice Mission & Adaptive Routine',
          icon: <Piano className="w-4 h-4 text-teal-400" />,
          action: () => {
            setActiveTab('pianist');
            onClose();
          }
        },
        {
          label: 'Interactive Acoustic Piano & Physical Modeling Synthesizer',
          icon: <Piano className="w-4 h-4 text-emerald-400" />,
          action: () => {
            setActiveTab('pianist');
            onClose();
          }
        },
        {
          label: 'Ear Lab: Relative Pitch, Interval Recognition & Play-by-Ear',
          icon: <Headphones className="w-4 h-4 text-amber-400" />,
          action: () => {
            setActiveTab('pianist');
            onClose();
          }
        },
        {
          label: 'Sheet Music & Sight-Reading Lab (Interactive Grand Staff)',
          icon: <Music className="w-4 h-4 text-sky-400" />,
          action: () => {
            setActiveTab('pianist');
            onClose();
          }
        },
        {
          label: 'The Ultimate Test: Independent Pianist Milestone Challenge',
          icon: <Trophy className="w-4 h-4 text-amber-400" />,
          action: () => {
            setActiveTab('pianist');
            onClose();
          }
        }
      ]
    },
    {
      category: '📊 Executive Pitch Deck & MVP Brief (1-Slide Briefs & 1024c Spec)',
      items: [
        {
          label: 'Executive Deck: Problem Brief, Architecture & Impact',
          icon: <Presentation className="w-4 h-4 text-purple-600" />,
          action: () => {
            setActiveTab('deck');
            onClose();
          }
        },
        {
          label: '1-Slide Problem Statement ($300B Gap & Dual Personas)',
          icon: <Presentation className="w-4 h-4 text-rose-500" />,
          action: () => {
            setActiveTab('deck');
            onClose();
          }
        },
        {
          label: 'System Architecture & CoCo CLI Skills Pipeline Flowchart',
          icon: <Cpu className="w-4 h-4 text-indigo-500" />,
          action: () => {
            setActiveTab('deck');
            onClose();
          }
        },
        {
          label: 'Measurable Outcomes, Clinical Time Savings & Scalability ROI',
          icon: <Activity className="w-4 h-4 text-emerald-500" />,
          action: () => {
            setActiveTab('deck');
            onClose();
          }
        },
        {
          label: 'Ultra-Crisp MVP Specification (Strict <= 1024 Characters)',
          icon: <ShieldCheck className="w-4 h-4 text-purple-500" />,
          action: () => {
            setActiveTab('deck');
            onClose();
          }
        }
      ]
    },
    {
      category: '🩺 Dr. T Health Bridge (11 Responsible Health-AI Pillars)',
      items: [
        {
          label: 'Health Bridge Hub: The Path to the Right Human Decision',
          icon: <Stethoscope className="w-4 h-4 text-rose-500" />,
          action: () => {
            setActiveTab('bridge');
            onClose();
          }
        },
        {
          label: 'Evidence-Grounded Reasoning with GRADE & PubMed Attribution',
          icon: <Activity className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('bridge');
            onClose();
          }
        },
        {
          label: 'HL7 FHIR R4 Structured Health Data & LOINC Inspector',
          icon: <FileSpreadsheet className="w-4 h-4 text-teal-500" />,
          action: () => {
            setActiveTab('bridge');
            onClose();
          }
        },
        {
          label: 'Clinical Decision Support with Human-in-the-Loop (HITL) Sign-Off',
          icon: <ShieldCheck className="w-4 h-4 text-indigo-500" />,
          action: () => {
            setActiveTab('bridge');
            onClose();
          }
        },
        {
          label: 'Personalized Nutrition & Blood Health Biomarker Matching',
          icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
          action: () => {
            setActiveTab('bridge');
            onClose();
          }
        },
        {
          label: 'Continuous Safety Benchmarking (MedQA USMLE & Hallucination)',
          icon: <ShieldCheck className="w-4 h-4 text-purple-500" />,
          action: () => {
            setActiveTab('bridge');
            onClose();
          }
        }
      ]
    },
    {
      category: '🎬 Dr. T Cinema (Autonomous Evidence-to-Screen Studio)',
      items: [
        {
          label: 'Cinema Studio Command Center (Active Production Overview)',
          icon: <Clapperboard className="w-4 h-4 text-amber-500" />,
          action: () => {
            setActiveTab('cinema');
            onClose();
          }
        },
        {
          label: 'Master Screenplay & Evidence Traceability Markers [C-xxx]',
          icon: <Clapperboard className="w-4 h-4 text-sky-500" />,
          action: () => {
            setActiveTab('cinema');
            onClose();
          }
        },
        {
          label: 'Parallel Search Evidence Ledger & Provenance Graph',
          icon: <Clapperboard className="w-4 h-4 text-emerald-500" />,
          action: () => {
            setActiveTab('cinema');
            onClose();
          }
        },
        {
          label: 'Director Storyboard, Lens Profiles & Lighting Palettes',
          icon: <Clapperboard className="w-4 h-4 text-purple-500" />,
          action: () => {
            setActiveTab('cinema');
            onClose();
          }
        },
        {
          label: 'Export Center (Director Package, Evidence JSON, SRT Subtitles)',
          icon: <Clapperboard className="w-4 h-4 text-amber-400" />,
          action: () => {
            setActiveTab('cinema');
            onClose();
          }
        }
      ]
    },
    {
      category: '🌳 Trib-House (The Living Library in the Trees)',
      items: [
        { 
          label: 'Federated Mesh Explorer (P2P Constellation, Gossip Protocol & Node Sync)', 
          icon: <Network className="w-4 h-4 text-emerald-400" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'zen-world' } })); 
            setTimeout(() => {
              window.dispatchEvent(new CustomEvent('zen-world-open-mesh'));
            }, 120);
          } 
        },
        { 
          label: 'Zen World Online Library (Connected Libraries, Online Reading & Virus Scans)', 
          icon: <Sparkles className="w-4 h-4 text-amber-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'zen-world', mode: 'vault' } })); 
          } 
        },
        { 
          label: 'Zen World Reading Nest (Distraction-Free Sanctuary, Themes, Koans & Rice Paper)', 
          icon: <Leaf className="w-4 h-4 text-emerald-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'zen-world', mode: 'nest' } })); 
          } 
        },
        { 
          label: 'Living Forests & World Library Map (16 Countries, Mobile Fleets)', 
          icon: <Trees className="w-4 h-4 text-emerald-600" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'living-forests' } })); 
          } 
        },
        { 
          label: 'Living Campus 3D (Pavilions, Blueprints & Perspectives)', 
          icon: <Trees className="w-4 h-4 text-teal-600" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'campus' } })); 
          } 
        },
        { 
          label: 'Open Trib-House Living Treehouse Commons (Village Hub)', 
          icon: <Trees className="w-4 h-4 text-emerald-600" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'village' } })); 
          } 
        },
        { 
          label: 'Ask Trib — AI Knowledge Steward & Librarian', 
          icon: <Bot className="w-4 h-4 text-teal-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-open-librarian')); 
            onSelectAction?.('trib_ask'); 
          } 
        },
        { 
          label: 'Open Reading Nest (Books, PDFs, Ingress)', 
          icon: <BookOpen className="w-4 h-4 text-amber-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'reading' } })); 
            onSelectAction?.('trib_library'); 
          } 
        },
        { 
          label: 'Explore Knowledge Graph & Idea Connections', 
          icon: <Sparkles className="w-4 h-4 text-purple-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'graph' } })); 
            onSelectAction?.('trib_graph'); 
          } 
        },
        { 
          label: 'Open Personal Knowledge Forest & Flourishing', 
          icon: <Trees className="w-4 h-4 text-green-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'forest' } })); 
            onSelectAction?.('trib_forest'); 
          } 
        },
        { 
          label: 'Future Library — 100-Year Branch & Letters to 2036..2126', 
          icon: <Clock className="w-4 h-4 text-indigo-400" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'century' } })); 
            onSelectAction?.('trib_future'); 
          } 
        },
        { 
          label: 'Earth & Groves Dashboard (Knowledge-to-Ground TreeLedger)', 
          icon: <Trees className="w-4 h-4 text-emerald-500" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'groves' } })); 
            onSelectAction?.('trib_earth'); 
          } 
        },
        { 
          label: 'Launch Slow Zen Reading & Forest Soundscapes', 
          icon: <Sparkles className="w-4 h-4 text-teal-400" />, 
          action: () => { 
            setActiveTab('tribhouse'); 
            onClose(); 
            window.dispatchEvent(new CustomEvent('tribhouse-navigate', { detail: { view: 'reading' } })); 
            onSelectAction?.('trib_zen'); 
          } 
        },
      ],
    },
    {
      category: 'Conversational Health',
      items: [
        { label: 'Talk to Dr. T (Socratic Health Companion)', icon: <HeartPulse className="w-4 h-4 text-rose-500" />, action: () => { setActiveTab('drt'); onClose(); } },
        { label: 'Launch Live Voice Mode', icon: <Mic className="w-4 h-4 text-rose-500" />, action: () => { openVoiceMode(); onClose(); } },
        { label: 'Upload Lab Report / Image for Analysis', icon: <Upload className="w-4 h-4 text-cyan-600" />, action: () => { setActiveTab('drt'); onClose(); onSelectAction?.('upload'); } },
      ],
    },
    {
      category: 'Health Intelligence & Timeline',
      items: [
        { label: 'Open Longitudinal Health Timeline', icon: <Activity className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('intelligence'); onClose(); } },
        { label: 'View Biomarker Trends & Sleep Correlations', icon: <Activity className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('intelligence'); onClose(); } },
      ],
    },
    {
      category: 'Clinical Informatics & FHIR',
      items: [
        { label: 'Generate SOAP Clinical Progress Note', icon: <FileText className="w-4 h-4 text-blue-500" />, action: () => { setActiveTab('informatics'); onClose(); } },
        { label: 'Interpret Laboratory Results (Serum Ferritin, CMP, CBC)', icon: <FileSpreadsheet className="w-4 h-4 text-blue-500" />, action: () => { setActiveTab('informatics'); onClose(); } },
        { label: 'Inspect FHIR R4 Interoperability Graph', icon: <FileText className="w-4 h-4 text-blue-500" />, action: () => { setActiveTab('informatics'); onClose(); } },
      ],
    },
    {
      category: 'K9Whisperer',
      items: [
        { label: '01 Autonomous Taskmaster & 5-Stage Pipeline', icon: <Sparkles className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('petwhisperer'); onClose(); } },
        { label: '02 Strands & AgentCore Hub (Everyday & Clinical SOAP)', icon: <Cpu className="w-4 h-4 text-indigo-500" />, action: () => { setActiveTab('petwhisperer'); onClose(); } },
        { label: '03 Vision Decoder (Micro-Expression & Whale Eye)', icon: <Activity className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('petwhisperer'); onClose(); } },
        { label: '04 Bark Acoustic & Spectrogram (FFT & HNR)', icon: <Mic className="w-4 h-4 text-rose-500" />, action: () => { setActiveTab('petwhisperer'); onClose(); } },
        { label: '07 Web Audio 432 Hz Resonator & Ultrasonic Whistle', icon: <Zap className="w-4 h-4 text-teal-500" />, action: () => { setActiveTab('petwhisperer'); onClose(); } },
        { label: '09 Solana Devnet On-Chain Passport & TREATS Mint', icon: <Zap className="w-4 h-4 text-purple-500" />, action: () => { setActiveTab('petwhisperer'); onClose(); } },
      ],
    },
    {
      category: 'OpenWebOS (WebMCP Workspace)',
      items: [
        { label: 'Open OpenWebOS Agentic Web Canvas', icon: <Bot className="w-4 h-4 text-cyan-400" />, action: () => { setActiveTab('openwebos'); onClose(); } },
        { label: 'Run 2-Minute WebMCP Demo Scenario', icon: <Sparkles className="w-4 h-4 text-teal-400" />, action: () => { setActiveTab('openwebos'); onClose(); } },
        { label: 'Inspect 12 WebMCP Tool Schemas & Sandbox', icon: <FileText className="w-4 h-4 text-indigo-400" />, action: () => { setActiveTab('openwebos'); onClose(); } },
        { label: 'View Zero-Trust Safety & Cryptographic Audit', icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />, action: () => { setActiveTab('openwebos'); onClose(); } },
      ],
    },
    {
      category: 'GreenieVerse (Galactic Agriculture AI)',
      items: [
        { label: 'Launch GreenieVerse Command Center (10x10 Grid)', icon: <span className="text-sm">🌌</span>, action: () => { setActiveTab('greenieverse'); onClose(); } },
        { label: 'Market Arbitrage Terminal & Price Forecasts', icon: <Activity className="w-4 h-4 text-emerald-400" />, action: () => { setActiveTab('greenieverse'); onClose(); } },
        { label: 'GreenieCulture Strategy & Performance Benchmark', icon: <Zap className="w-4 h-4 text-amber-400" />, action: () => { setActiveTab('greenieverse'); onClose(); } },
        { label: 'Evolutionary Strategy Lab & Self-Play', icon: <Cpu className="w-4 h-4 text-purple-400" />, action: () => { setActiveTab('greenieverse'); onClose(); } },
        { label: 'Export Kaggle submission/main.py Agent', icon: <FileText className="w-4 h-4 text-cyan-400" />, action: () => { setActiveTab('greenieverse'); onClose(); } },
      ],
    },
    {
      category: 'LIFEWEAVE (Autonomous Software Engineering)',
      items: [
        { label: 'Open LIFEWEAVE Investigation Workspace', icon: <Network className="w-4 h-4 text-cyan-400" />, action: () => { setActiveTab('lifeweave'); onClose(); } },
        { label: 'Inspect Living Code Map & Topology Graph', icon: <Network className="w-4 h-4 text-purple-400" />, action: () => { setActiveTab('lifeweave'); onClose(); } },
        { label: 'Evaluate Evidence Field & Contradiction Scores', icon: <Award className="w-4 h-4 text-amber-400" />, action: () => { setActiveTab('lifeweave'); onClose(); } },
        { label: 'EVIDENCE-SWE Benchmark Lab & Baselines', icon: <FlaskConical className="w-4 h-4 text-emerald-400" />, action: () => { setActiveTab('lifeweave'); onClose(); } },
        { label: 'Export Kaggle Gemma 4 Developer Agent Package', icon: <FolderArchive className="w-4 h-4 text-cyan-400" />, action: () => { setActiveTab('lifeweave'); onClose(); } },
      ],
    },
    {
      category: 'AI Multi-Agent Swarm',
      items: [
        { label: 'Launch AI Swarm Orchestrator (7 Agents)', icon: <Cpu className="w-4 h-4 text-purple-500" />, action: () => { setActiveTab('swarm'); onClose(); } },
        { label: 'Inspect Agent Disagreement & Reasoning Review', icon: <Cpu className="w-4 h-4 text-purple-500" />, action: () => { setActiveTab('swarm'); onClose(); } },
      ],
    },
    {
      category: 'Patient & Member 360 Copilot',
      items: [
        { label: 'Patient & Member 360 Clinical & Regulatory Copilot', icon: <FileCheck className="w-4 h-4 text-indigo-500" />, action: () => { setActiveTab('copilot360'); onClose(); } },
        { label: 'Cross-Silo EHR, Claims & Dense Document Unification', icon: <FileCheck className="w-4 h-4 text-indigo-500" />, action: () => { setActiveTab('copilot360'); onClose(); } },
        { label: 'Explainable Risk Stratification (Never Opaque Predictions)', icon: <FileCheck className="w-4 h-4 text-indigo-500" />, action: () => { setActiveTab('copilot360'); onClose(); } },
      ],
    },
    {
      category: 'Research Lab & Predictive Analytics',
      items: [
        { label: 'Explore Biomedical Evidence & Literature (GRADE)', icon: <FlaskConical className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('research'); onClose(); } },
        { label: 'Run ICU Deterioration & Length-of-Stay Simulation', icon: <FlaskConical className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('research'); onClose(); } },
        { label: 'Model Arena: Compare Clinical Reasoning Benchmarks', icon: <FlaskConical className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('research'); onClose(); } },
      ],
    },
    {
      category: 'SmArist AR & Wellness Studio',
      items: [
        { label: 'Virtual Try-On 3D WebCam AR Studio', icon: <Sparkles className="w-4 h-4 text-pink-500" />, action: () => { setActiveTab('smarist'); onClose(); } },
        { label: '14-Dimension Spectroscopic Skin Analysis', icon: <Sparkles className="w-4 h-4 text-pink-500" />, action: () => { setActiveTab('smarist'); onClose(); } },
        { label: 'Longitudinal Skin Age Simulator (-5 to +20 yrs)', icon: <Sparkles className="w-4 h-4 text-pink-500" />, action: () => { setActiveTab('smarist'); onClose(); } },
      ],
    },
    {
      category: '🛡️ Hedera Commons (Trust, Provenance & Verification Center)',
      items: [
        { label: 'Hedera Commons Dashboard (Trust, Provenance & Verification)', icon: <ShieldCheck className="w-4 h-4 text-purple-600" />, action: () => { setActiveTab('hedera'); onClose(); } },
        { label: 'Register & Anchor Artifact Provenance (HCS Topic 0.0.5892147)', icon: <Network className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('hedera'); onClose(); } },
        { label: 'Cryptographic SHA-256 Provenance Verifier (Dual-Hash Audit)', icon: <FileCheck className="w-4 h-4 text-indigo-500" />, action: () => { setActiveTab('hedera'); onClose(); } },
        { label: 'Hedera Mirror Node Consensus Event Stream & Activity', icon: <Activity className="w-4 h-4 text-blue-500" />, action: () => { setActiveTab('hedera'); onClose(); } },
        { label: 'How It Works: Zero-PHI Off-Chain Cryptographic Trust Architecture', icon: <Sparkles className="w-4 h-4 text-purple-500" />, action: () => { setActiveTab('hedera'); onClose(); } },
      ],
    },
    {
      category: '💼 MicroBiz — Social Learning & Enterprise (Made for All, By All)',
      items: [
        { label: 'MicroBiz Community Discovery Feed & Maker Stories', icon: <Sparkles className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'Practical Hands-on Courses & Peer Certifications', icon: <BookOpen className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'Community Groups, Collaborative Projects & Mentorship', icon: <Users className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'Local Artisan Marketplace & Quotation Requests', icon: <Store className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'MicroBiz Operations, Daily Bookkeeping & Invoice Generator', icon: <FileText className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'Receipt & Invoice Document OCR Scanner', icon: <ScanLine className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'MicroBiz AI Studio: Curriculum, Copywriting & Lean Canvas', icon: <Bot className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
        { label: 'Trust, Safety & Zero-Deception Moderation Desk', icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />, action: () => { setActiveTab('microbiz'); onClose(); } },
      ],
    },
    {
      category: 'Automation & Governance',
      items: [
        { label: 'Clinical Workflow & RPA Control Center', icon: <Bot className="w-4 h-4 text-teal-500" />, action: () => { setActiveTab('automation'); onClose(); } },
        { label: 'Sovereign Privacy & Zero-Knowledge Proof Center', icon: <ShieldCheck className="w-4 h-4 text-indigo-500" />, action: () => { setActiveTab('privacy'); onClose(); } },
        { label: 'Turn Your API Endpoint into a Pay-Per-Request Service (x402)', icon: <Coins className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('x402'); onClose(); } },
        { label: 'GoPlausible Bazaar Discovery Catalog (#x402-global-challenge)', icon: <Globe className="w-4 h-4 text-cyan-400" />, action: () => { setActiveTab('x402'); onClose(); window.dispatchEvent(new CustomEvent('x402-navigate', { detail: { subTab: 'bazaar' } })); } },
        { label: 'Global x402 Challenge Competition Leaderboard', icon: <Trophy className="w-4 h-4 text-amber-400" />, action: () => { setActiveTab('x402'); onClose(); window.dispatchEvent(new CustomEvent('x402-navigate', { detail: { subTab: 'leaderboard' } })); } },
        { label: 'Algorand MainNet Real Payment Settlement Ledger', icon: <Coins className="w-4 h-4 text-emerald-400" />, action: () => { setActiveTab('x402'); onClose(); window.dispatchEvent(new CustomEvent('x402-navigate', { detail: { subTab: 'ledger' } })); } },
        { label: 'Agent Economy & x402 Micro-Transaction Marketplace', icon: <Zap className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('economy'); onClose(); } },
        { label: 'Solar Filament Lab — Kaggle 2026 Segmentation & PQ Workspace', icon: <Sun className="w-4 h-4 text-amber-500" />, action: () => { setActiveTab('solarfilament'); onClose(); } },
        { label: 'BuildArena S02 — Zenith-01 Aerospace Mission Control', icon: <Rocket className="w-4 h-4 text-cyan-500" />, action: () => { setActiveTab('buildarena'); onClose(); } },
        { label: 'CMC Market Intelligence Agent — Live Crypto Quotes, AI Analyst & MCP (#BuildwithCMC)', icon: <TrendingUp className="w-4 h-4 text-emerald-600" />, action: () => { setActiveTab('cmc-intelligence'); onClose(); } },
        { label: 'Google Cloud Infrastructure & Firestore Hub', icon: <Cloud className="w-4 h-4 text-sky-500" />, action: () => { setActiveTab('gcp'); onClose(); } },
        { label: 'Platform & AI Model Configuration Settings', icon: <Settings className="w-4 h-4 text-slate-500" />, action: () => { setActiveTab('settings'); onClose(); } },
      ],
    },
  ];

  const filtered = commands.map(grp => ({
    ...grp,
    items: grp.items.filter(item => 
      item.label.toLowerCase().includes(search.toLowerCase()) ||
      grp.category.toLowerCase().includes(search.toLowerCase())
    )
  })).filter(grp => grp.items.length > 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150 flex items-start justify-center">
      <div 
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            type="text"
            placeholder="Type a command or search health modules..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Command list */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No matching commands or modules found for "{search}".
            </div>
          ) : (
            filtered.map((grp) => (
              <div key={grp.category} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {grp.category}
                </div>
                {grp.items.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={item.action}
                    className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 text-left transition group"
                  >
                    <span className="p-1.5 rounded-lg bg-slate-50 group-hover:bg-white border border-slate-200 shadow-2xs">
                      {item.icon}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-slate-950">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center space-x-2">
            <span>Navigate with click or arrow keys</span>
          </div>
          <span className="font-mono text-[10px] bg-slate-200 px-1.5 py-0.5 rounded text-slate-600">
            ESC to close
          </span>
        </div>
      </div>
    </div>
  );
};
