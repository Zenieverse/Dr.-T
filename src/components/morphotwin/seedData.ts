import type {
  CurriculumWeek,
  MorphoTwinProfile,
  MorphoTwinWorkspaceState,
  OutreachRecord,
  ScheduleCadenceItem,
  SprintDayTask,
} from './types';

export const MORPHOTWIN_STORAGE_KEY = 'morphotwin_os_workspace_v1';

export const SEEDED_PROFILES: MorphoTwinProfile[] = [
  {
    id: 'hepatic-nams-wedge',
    name: 'Vascularized Hepatic/NAMs Assay Wedge',
    shortLabel: 'Hepatic / NAMs',
    tagline: 'Perfusable liver sinusoid microtissue for preclinical DILI & metabolic NAMs screening',
    sector: 'Drug Safety / Non-Animal Methods (NAMs)',
    isSeeded: true,
    beachhead: {
      targetTissue: 'Liver Sinusoid / Hepatic Lobule',
      applicationWedge: 'Preclinical DILI & CYP450 NAMs Assay Plate (RUO)',
      cellSource: 'primary',
      matrixChemistry: 'decm',
      stimulus: 'thermal',
      targetThicknessUm: 1200,
      vascularizationPlan: 'sacrificial_channels',
      regulatoryPath: 'ruo_nams',
      runwayMonths: 18,
      teamWetLabReady: true,
      hasPerfusionPartner: true,
    },
    rheology: {
      modality: 'extrusion',
      viscosityMpaS: 1850,
      shearThinningN: 0.42,
      yieldStressPa: 48,
      nozzleDiameterUm: 250,
      pressureKpa: 95,
      printSpeedMmS: 8.5,
      layerHeightUm: 180,
      crosslinkDoseMjCm2: 120,
      swellingRatio: 1.12,
      actuationWindowLabel: '35-37°C thermal clearing (4 h)',
      cellDensityMillionMl: 12,
      constructWidthMm: 8,
      constructLengthMm: 8,
      numLayers: 7,
    },
    perfusion: {
      constructThicknessUm: 1200,
      channelSpacingUm: 360,
      channelDiameterUm: 160,
      oxygenConsumptionFactor: 1.65,
      targetFlowMlMin: 0.18,
      mediaVolumeMl: 12,
      cultureDays: 14,
      batchSizeConstructs: 24,
    },
    qc: {
      batchId: 'MT-HEP-2026-04A',
      lotDate: '2026-05-12',
      operator: 'Dr. M. Chen',
      sterilization: 'aseptic_filtration',
      endotoxinEuMl: 0.18,
      targetPressureKpa: 95,
      observedPressureKpa: 96.4,
      targetNozzleTempC: 22,
      observedNozzleTempC: 22.2,
      day1ViabilityPct: '91.4',
      day3ViabilityPct: '88.7',
      day7ViabilityPct: '85.2',
      dimensionalErrorPct: '3.4',
      summaryNotes: 'Fugitive gelatin channels cleared smoothly at 37°C. Albumin secretion assay queued for Day 7.',
      checklist: [
        {
          id: 'hep-1',
          code: 'QC-RHEO-01',
          criterion: 'Shear-thinning viscosity within ±10% of SOP',
          threshold: '1665 - 2035 mPa·s',
          status: 'pass',
          notes: 'Measured 1890 mPa·s at 1 s^-1',
        },
        {
          id: 'hep-2',
          code: 'QC-STER-02',
          criterion: 'Endotoxin burden (LAL kinetic chromogenic)',
          threshold: '< 0.25 EU/mL',
          status: 'pass',
          notes: '0.18 EU/mL on dECM feedstock lot',
        },
        {
          id: 'hep-3',
          code: 'QC-PERF-03',
          criterion: 'Channel patency & leak-free dye perfusion',
          threshold: '100% channels open at 0.18 mL/min',
          status: 'pass',
          notes: 'FITC-dextran trace confirmed unobstructed lumen',
        },
        {
          id: 'hep-4',
          code: 'QC-VIAB-04',
          criterion: 'Day 7 hepatocyte Live/Dead viability',
          threshold: '>= 80% viable in core zone',
          status: 'pending',
          notes: 'Confocal Z-stack pending Day 7 harvest',
        },
        {
          id: 'hep-5',
          code: 'QC-FUNC-05',
          criterion: 'CYP3A4 induction & albumin/urea ratio',
          threshold: '>= 2.5x rifampicin fold-change',
          status: 'pending',
          notes: 'Scheduled for LC-MS read window',
        },
        {
          id: 'hep-6',
          code: 'QC-DATA-06',
          criterion: 'Electronic batch record & CoA signed off',
          threshold: 'Dual QC reviewer signature',
          status: 'blocked',
          notes: 'Awaiting final Day 7 viability export',
        },
      ],
    },
    customCopilotPrompt:
      'Critique shear stress vs. hepatocyte viability for liver dECM at 95 kPa through a 250 µm nozzle and suggest how to tighten channel spacing toward the ~200 µm O2 diffusion radius.',
  },
  {
    id: 'craniofacial-4d-expander',
    name: '4D Adaptive Craniofacial Expander',
    shortLabel: '4D Craniofacial',
    tagline: 'Anisotropic bilayer hydrogel expander that actuates along pediatric suture geometry',
    sector: 'Reconstructive Surgery / 4D Morphing Implants',
    isSeeded: true,
    beachhead: {
      targetTissue: 'Craniofacial Bone / Periosteal Interface',
      applicationWedge: 'Preclinical Ovine/Porcine Morphing Scaffold Study',
      cellSource: 'autologous_ipsc',
      matrixChemistry: 'hybrid_hydrogel',
      stimulus: 'swelling_mechanical',
      targetThicknessUm: 3200,
      vascularizationPlan: 'coaxial_endothelial',
      regulatoryPath: 'pma_implant',
      runwayMonths: 24,
      teamWetLabReady: true,
      hasPerfusionPartner: false,
    },
    rheology: {
      modality: 'support_bath',
      viscosityMpaS: 3100,
      shearThinningN: 0.31,
      yieldStressPa: 82,
      nozzleDiameterUm: 410,
      pressureKpa: 140,
      printSpeedMmS: 6.0,
      layerHeightUm: 280,
      crosslinkDoseMjCm2: 240,
      swellingRatio: 1.48,
      actuationWindowLabel: '0-72 h anisotropic hydration morph',
      cellDensityMillionMl: 8,
      constructWidthMm: 14,
      constructLengthMm: 22,
      numLayers: 12,
    },
    perfusion: {
      constructThicknessUm: 3200,
      channelSpacingUm: 520,
      channelDiameterUm: 240,
      oxygenConsumptionFactor: 0.85,
      targetFlowMlMin: 0.32,
      mediaVolumeMl: 28,
      cultureDays: 21,
      batchSizeConstructs: 8,
    },
    qc: {
      batchId: 'MT-CRN-2026-09B',
      lotDate: '2026-05-14',
      operator: 'A. Patel',
      sterilization: 'sc_co2',
      endotoxinEuMl: 0.31,
      targetPressureKpa: 140,
      observedPressureKpa: 148.2,
      targetNozzleTempC: 18,
      observedNozzleTempC: 18.6,
      day1ViabilityPct: '86.2',
      day3ViabilityPct: '81.5',
      day7ViabilityPct: '',
      dimensionalErrorPct: '6.8',
      summaryNotes: 'Bilayer curvature matched finite-element target within 6.8%. Endotoxin exceeds strict implant target — purify PEGDA lot.',
      checklist: [
        {
          id: 'crn-1',
          code: 'QC-RHEO-01',
          criterion: 'Support bath yield stress & recovery time',
          threshold: '65 - 95 Pa, < 500 ms recovery',
          status: 'pass',
          notes: '82 Pa yield stress; 310 ms thixotropic recovery',
        },
        {
          id: 'crn-2',
          code: 'QC-STER-02',
          criterion: 'Implant-grade endotoxin threshold',
          threshold: '< 0.25 EU/mL (or device limit)',
          status: 'blocked',
          notes: '0.31 EU/mL — repeat scCO2 + dialysis wash required',
        },
        {
          id: 'crn-3',
          code: 'QC-4D-03',
          criterion: '72-hour anisotropic curvature accuracy',
          threshold: 'Within ±8% of target bend angle',
          status: 'pass',
          notes: 'Measured 6.8% deviation in PBS at 37°C',
        },
        {
          id: 'crn-4',
          code: 'QC-PERF-04',
          criterion: 'Core channel oxygenation (<200 µm half-span)',
          threshold: 'No hypoxic necrotic core at Day 7',
          status: 'blocked',
          notes: '520 µm spacing leaves inner zone diffusion-limited',
        },
        {
          id: 'crn-5',
          code: 'QC-VIAB-05',
          criterion: 'iPSC-MSC osteogenic differentiation baseline',
          threshold: 'ALP + RUNX2 expression >= 2.0x',
          status: 'pending',
          notes: 'Day 7 and Day 14 RNA pulls queued',
        },
        {
          id: 'crn-6',
          code: 'QC-REG-06',
          criterion: 'ISO 10993 extractables/leachables pre-screen',
          threshold: 'Zero acute cytotoxicity (Grade <= 1)',
          status: 'pending',
          notes: 'Partner CRO quote requested',
        },
      ],
    },
    customCopilotPrompt:
      'Review our 4D swelling-mechanical craniofacial expander in a FRESH support bath (3.2 mm thickness, 520 µm channel spacing). Identify vascularization fixes and key pre-IND/ISO 10993 risk gates.',
  },
];

export const SEEDED_OUTREACH: OutreachRecord[] = [
  {
    id: 'out-1',
    name: 'SBIR/STTR Phase I — Biofabrication & NAMs',
    organization: 'NIH / NIBIB',
    track: 'grant',
    stage: 'Technical Call',
    followUpDate: '2026-06-03',
    fundingOrValue: '$306,000',
    focusArea: 'Vascularized tissue assays & translational microphysiological systems',
    templateSubject: 'Specific Aims Alignment — Vascularized Hepatic NAMs Platform (NIBIB SBIR)',
    templateBody:
      'Dear Program Officer,\n\nI am writing to confirm program fit for a Phase I SBIR submission focused on a perfusable hepatic assay platform designed around strict ~200 µm oxygen diffusion gates and shear-calibrated bioink QC.\n\nOur primary milestones are (1) reproducible channel patency with dECM/GelMA inks, (2) Day 7 viability >=80% under continuous laminar perfusion, and (3) blinded DILI concordance benchmarks.\n\nCould we schedule a brief 15-minute aims review next week?\n\nBest regards,\nMorphoTwin Translational Team',
    notes: 'Confirm active NOFO expiration date and human-relevant NAMs co-funding interest.',
  },
  {
    id: 'out-2',
    name: 'ARPA-H PRINT Program Track',
    organization: 'ARPA-H Health Science Futures',
    track: 'grant',
    stage: 'Targeted',
    followUpDate: '2026-06-10',
    fundingOrValue: '$1.5M–$5M Consortium',
    focusArea: 'On-demand functional vascularized tissues & scalable biofabrication',
    templateSubject: 'Teaming Inquiry — Real-Time Rheology & Perfusion Twin for Vascularized Constructs',
    templateBody:
      'Hello Team,\n\nAs consortia assemble around scalable vascularized tissue fabrication, we are contributing a deterministic rheology, perfusion diffusion (~200 µm), and lot-release QC twin paired with benchtop extrusion verification.\n\nWould you be open to exploring a subcontract or teaming LOI focused on automated QC gating and printable G-code validation?\n\nBest regards,\nMorphoTwin Translational Team',
    notes: 'Look for lead academic PIs assembling multi-site PRINT bids.',
  },
  {
    id: 'out-3',
    name: 'Horizon Europe Regenerative Bioprinting Call',
    organization: 'European Commission / EIC',
    track: 'consortium',
    stage: 'Contacted',
    followUpDate: '2026-06-14',
    fundingOrValue: '€2.4M Multi-Partner',
    focusArea: 'Standardized bioinks, GMP lot release, and cross-border tissue validation',
    templateSubject: 'Consortium Partner — Cross-Lab QC & Rheology Standardization Module',
    templateBody:
      'Dear Coordinator,\n\nWe are seeking EU academic and clinical partners for regenerative bioprinting calls requiring harmonized Critical Process Parameters (CPPs), endotoxin gates, and reproducible diffusion/perfusion documentation.\n\nI have attached our 1-page compatibility brief and lot-release template. Happy to connect for a 20-minute scoping call.\n\nKind regards,\nMorphoTwin Translational Team',
    notes: 'Identify one Dutch or German GMP-adjacent core facility.',
  },
  {
    id: 'out-4',
    name: 'Core Microfluidics & Perfusion Facility',
    organization: 'Wake Forest / Academic Perfusion Core',
    track: 'perfusion_core',
    stage: 'MTA / LOI',
    followUpDate: '2026-06-05',
    fundingOrValue: '$28K Pilot Benchmark',
    focusArea: 'FITC-dextran patency, O2 microprobe validation & laminar bioreactor runs',
    templateSubject: 'Pilot Perfusion Benchmark — Day 7 Core Viability & Patency Validation',
    templateBody:
      'Hi Core Director,\n\nWe would like to book a 4-week pilot evaluating 24 vascularized constructs (1.2 mm thickness, 360 µm channel spacing) under continuous 0.18 mL/min laminar flow.\n\nKey outputs: confocal Z-stack Live/Dead ratio (Day 1/3/7), dye patency, and pressure-drop logs. Ready to execute standard MTA terms this month.\n\nBest,\nMorphoTwin Translational Team',
    notes: 'Send draft MTA spec generated from Rheology Copilot.',
  },
  {
    id: 'out-5',
    name: 'Custom dECM & Photoink Formulation Partner',
    organization: 'Bioink Foundry / Preclinical CRO',
    track: 'bioink_cro',
    stage: 'Contacted',
    followUpDate: '2026-06-09',
    fundingOrValue: 'Co-Dev Reagent Supply',
    focusArea: 'Low-endotoxin porcine liver dECM & shear-thinning hybrid hydrogel lots',
    templateSubject: 'Spec Request — Low-Endotoxin dECM Lot (<0.25 EU/mL) & Shear-Thinning CoA',
    templateBody:
      'Hello Formulation Team,\n\nWe are qualifying two bioink suppliers for Q3 bench runs. Please share lot availability, shear-sweep rheology curves (0.1–1000 s^-1), and LAL endotoxin CoAs for your dECM and GelMA-alginate blends.\n\nHappy to share our target viscosity (1850 mPa·s) and power-law index (n = 0.42) specification sheet.\n\nBest regards,\nMorphoTwin Translational Team',
    notes: 'Request dual lot CoAs to measure batch-to-batch viscosity drift.',
  },
];

const STAGE_TITLES = [
  'Stage 1: Beachhead & Biological Truth',
  'Stage 2: Bioink Rheology & 4D Control',
  'Stage 3: Vascularization & Perfusion Core',
  'Stage 4: QC, Endotoxin & Regulatory Hygiene',
  'Stage 5: External Validation & Grant Capital',
  'Stage 6: Pilot Co-Dev & Repeatable Unit Economics',
];

export const SEEDED_CURRICULUM: CurriculumWeek[] = [
  // Stage 1 (Weeks 1-4)
  { week: 1, stageIndex: 0, stageTitle: STAGE_TITLES[0], title: 'Lock primary wedge vs. moonshot organ', deliverable: '1-page Beachhead Brief', completed: true },
  { week: 2, stageIndex: 0, stageTitle: STAGE_TITLES[0], title: 'Cell source viability & sourcing audit', deliverable: 'Supplier matrix + cost/M cells', completed: true },
  { week: 3, stageIndex: 0, stageTitle: STAGE_TITLES[0], title: 'Matrix chemistry & degradation window', deliverable: 'dECM vs. hybrid trade study', completed: false },
  { week: 4, stageIndex: 0, stageTitle: STAGE_TITLES[0], title: 'Compatibility & runway gate review', deliverable: 'Go/no-go score >= 70/100', completed: false },
  // Stage 2 (Weeks 5-8)
  { week: 5, stageIndex: 1, stageTitle: STAGE_TITLES[1], title: 'Shear-sweep rheology & power-law fit', deliverable: 'n & yield-stress curves', completed: false },
  { week: 6, stageIndex: 1, stageTitle: STAGE_TITLES[1], title: 'Nozzle diameter vs. viability map', deliverable: 'Safe pressure envelope', completed: false },
  { week: 7, stageIndex: 1, stageTitle: STAGE_TITLES[1], title: 'Crosslink dose & fidelity calibration', deliverable: 'Dimensional error < 5%', completed: false },
  { week: 8, stageIndex: 1, stageTitle: STAGE_TITLES[1], title: '4D stimulus & actuation repeatability', deliverable: '3-run swelling/bend dataset', completed: false },
  // Stage 3 (Weeks 9-12)
  { week: 9, stageIndex: 2, stageTitle: STAGE_TITLES[2], title: '200 µm diffusion boundary modeling', deliverable: 'Channel spacing spec sheet', completed: false },
  { week: 10, stageIndex: 2, stageTitle: STAGE_TITLES[2], title: 'Sacrificial / coaxial channel print', deliverable: 'FITC-dextran patency images', completed: false },
  { week: 11, stageIndex: 2, stageTitle: STAGE_TITLES[2], title: 'Laminar bioreactor flow conditioning', deliverable: 'Pressure drop & shear log', completed: false },
  { week: 12, stageIndex: 2, stageTitle: STAGE_TITLES[2], title: 'Day 1/3/7 hypoxic core audit', deliverable: 'Core vs. shell Live/Dead', completed: false },
  // Stage 4 (Weeks 13-16)
  { week: 13, stageIndex: 3, stageTitle: STAGE_TITLES[3], title: 'Critical Process Parameters (CPP) freeze', deliverable: 'Versioned SOP v1.0', completed: false },
  { week: 14, stageIndex: 3, stageTitle: STAGE_TITLES[3], title: 'Sterilization & endotoxin reduction', deliverable: 'LAL < 0.25 EU/mL lot CoA', completed: false },
  { week: 15, stageIndex: 3, stageTitle: STAGE_TITLES[3], title: 'ISO 10993 / NAMs dossier framing', deliverable: 'Regulatory gap matrix', completed: false },
  { week: 16, stageIndex: 3, stageTitle: STAGE_TITLES[3], title: 'Lot-release electronic batch record', deliverable: '3 mock signed batch cards', completed: false },
  // Stage 5 (Weeks 17-20)
  { week: 17, stageIndex: 4, stageTitle: STAGE_TITLES[4], title: 'NIH/NIBIB & ARPA-H aims drafting', deliverable: '1-page Specific Aims PDF', completed: false },
  { week: 18, stageIndex: 4, stageTitle: STAGE_TITLES[4], title: 'Perfusion core MTA & benchmark scope', deliverable: 'Redlined MTA + LOI', completed: false },
  { week: 19, stageIndex: 4, stageTitle: STAGE_TITLES[4], title: 'Blinded external replicate study', deliverable: 'Independent lab data note', completed: false },
  { week: 20, stageIndex: 4, stageTitle: STAGE_TITLES[4], title: 'Grant / consortium submission packet', deliverable: 'Submitted proposal receipt', completed: false },
  // Stage 6 (Weeks 21-24)
  { week: 21, stageIndex: 5, stageTitle: STAGE_TITLES[5], title: 'COGS per construct sensitivity model', deliverable: 'Batch size 8 vs. 96 sheet', completed: false },
  { week: 22, stageIndex: 5, stageTitle: STAGE_TITLES[5], title: 'Freedom-to-operate & IP claims map', deliverable: 'Bioink/toolpath claims memo', completed: false },
  { week: 23, stageIndex: 5, stageTitle: STAGE_TITLES[5], title: 'Pilot co-dev pricing & SLA terms', deliverable: '2 paid pilot term sheets', completed: false },
  { week: 24, stageIndex: 5, stageTitle: STAGE_TITLES[5], title: 'Scale-up gate & Series/Consortium memo', deliverable: '24-week evidence dossier', completed: false },
];

export const SEEDED_SPRINT_DAYS: SprintDayTask[] = Array.from({ length: 42 }, (_, idx) => {
  const day = idx + 1;
  const phase =
    day <= 7
      ? 'Week 1: Wedge Lock'
      : day <= 14
        ? 'Week 2: Rheology Gate'
        : day <= 21
          ? 'Week 3: Diffusion Twin'
          : day <= 28
            ? 'Week 4: QC & Lot Card'
            : day <= 35
              ? 'Week 5: Partner Outreach'
              : 'Week 6: Grant & Economics';

  const checkCycle: SprintDayTask['checkType'][] = ['compatibility', 'economics_ip', 'evidence_log', 'outreach'];
  const checkType = checkCycle[idx % 4];

  const titles: Record<SprintDayTask['checkType'], string[]> = {
    compatibility: [
      'Audit diffusion radius vs. construct thickness',
      'Score cell source vs. matrix compatibility',
      'Verify stimulus window vs. physiological temp',
      'Check shear stress margin at target nozzle',
      'Review vascularization plan against hypoxic zone',
      'Re-check crosslink dose vs. cell viability band',
      'Compare wedge vs. full-organ runway score',
      'Validate sterilization impact on matrix modulus',
      'Confirm core endothelialization step timing',
      'Update risk gates from latest bench readout',
      'Benchmark Day 7 viability assumption vs. literature',
    ],
    economics_ip: [
      'Update reagent & dECM COGS per construct',
      'Map bioink patent landscape & FTO notes',
      'Test batch size 8 vs. 24 vs. 96 cost curve',
      'Draft IP ownership clause for core facility MTA',
      'Price pilot co-dev tier vs. competitor CROs',
      'Audit media & growth factor consumption / day',
      'Record capital equipment depreciation assumptions',
      'Review grant matching-fund & indirect cost caps',
      'Capture proprietary toolpath/G-code trade secret',
      'Model price floor for recurring NAMs assay plate',
      'Check cell-line commercial licensing fees',
    ],
    evidence_log: [
      'Log rheology zero-shear viscosity reading',
      'Archive G-code & toolpath checksum in QC vault',
      'Record nozzle pressure drift vs. setpoint',
      'Attach Day 1 Live/Dead imaging note',
      'Document endotoxin LAL result & lot number',
      'Verify channel dye-perfusion patency score',
      'Update dimensional error % from caliper/CAD',
      'Log 4D swelling deflection vs. simulation',
      'Snapshot JSON/Markdown dossier export',
      'Update checklist sign-off blockers',
      'Compile 1-page weekly lab evidence digest',
    ],
    outreach: [
      'Send 2 targeted perfusion-core intro notes',
      'Follow up with NIH/NIBIB program officer',
      'Draft ARPA-H PRINT teaming brief',
      'Request CoA from alternate dECM vendor',
      'Book Friday business-model advisor review',
      'Review Horizon Europe partner call notes',
      'Send updated MTA spec to pilot prospect',
      'Update CRM follow-up dates & pipeline stage',
      'Record 5-min audio brief for async partner intro',
      'Capture objections from last technical call',
    ],
  };

  const pool = titles[checkType];
  return {
    day,
    phase,
    title: pool[Math.floor(idx / 4) % pool.length],
    checkType,
    completed: day <= 4,
  };
});

export const SCHEDULE_TEMPLATES: ScheduleCadenceItem[] = [
  {
    id: 'cad-mon',
    dayLabel: 'Monday',
    theme: 'Outreach & Technical Calls',
    durationMin: 90,
    blocks: [
      '00-20m: Review active profile compatibility gates and refresh audio brief.',
      '20-60m: Send 3 tailored outreach emails to perfusion cores & bioink/CRO partners.',
      '60-90m: Update pipeline stages, follow-up dates, and call notes from prior week.',
    ],
  },
  {
    id: 'cad-tue',
    dayLabel: 'Tuesday',
    theme: 'Grants, Consortia & MTA Specs',
    durationMin: 120,
    blocks: [
      '00-35m: Align NIH/NIBIB SBIR, ARPA-H PRINT, or Horizon Europe milestone tables.',
      '35-85m: Draft or refine MTA & benchmark specification from active rheology data.',
      '85-120m: Export updated partner dossier (Markdown + JSON) for advisor review.',
    ],
  },
  {
    id: 'cad-fri',
    dayLabel: 'Friday',
    theme: 'Business-Model & Unit Economics Review',
    durationMin: 75,
    blocks: [
      '00-25m: Recalculate COGS per construct across batch sizes and cell-source shifts.',
      '25-50m: Audit QC batch blockers (endotoxin, Day 7 viability, dimensional error).',
      '50-75m: Lock next week’s 42-day sprint priorities and verify streak completion.',
    ],
  },
];

export function createInitialWorkspaceState(): MorphoTwinWorkspaceState {
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    version: 1,
    theme: 'light',
    activeProfileId: SEEDED_PROFILES[0].id,
    activeModule: 'beachhead',
    profiles: structuredClone(SEEDED_PROFILES),
    outreach: structuredClone(SEEDED_OUTREACH),
    curriculum: structuredClone(SEEDED_CURRICULUM),
    sprintDays: structuredClone(SEEDED_SPRINT_DAYS),
    completedDates: [todayIso],
    webhookUrlPlaceholder: 'https://hooks.example.org/morphotwin/lot-release',
    lastSavedAt: new Date().toISOString(),
  };
}
