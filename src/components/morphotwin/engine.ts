import type {
  AudioSegment,
  BeachheadInputs,
  CompatibilityResult,
  MorphoTwinProfile,
  OutreachRecord,
  PerfusionInputs,
  PerfusionResult,
  QcBatchRecord,
  RheologyInputs,
  RheologyResult,
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 1): number {
  const p = 10 ** digits;
  return Math.round(value * p) / p;
}

export function calculateCompatibility(inputs: BeachheadInputs): CompatibilityResult {
  const cellScoreMap: Record<BeachheadInputs['cellSource'], number> = {
    primary: 86,
    msc: 82,
    organoid: 74,
    autologous_ipsc: 66,
  };
  const matrixScoreMap: Record<BeachheadInputs['matrixChemistry'], number> = {
    decm: 88,
    gelma_alginate: 82,
    hybrid_hydrogel: 76,
    synthetic_peg: 71,
  };
  const regRiskMap: Record<BeachheadInputs['regulatoryPath'], number> = {
    ruo_nams: 18,
    de_novo_510k: 48,
    bla_combo: 68,
    pma_implant: 82,
  };
  const regMonthsMap: Record<BeachheadInputs['regulatoryPath'], number> = {
    ruo_nams: 9,
    de_novo_510k: 26,
    bla_combo: 42,
    pma_implant: 54,
  };

  let bioCompat = (cellScoreMap[inputs.cellSource] + matrixScoreMap[inputs.matrixChemistry]) / 2;
  if (inputs.cellSource === 'primary' && inputs.matrixChemistry === 'decm') bioCompat += 6;
  if (inputs.cellSource === 'autologous_ipsc' && inputs.matrixChemistry === 'synthetic_peg') bioCompat -= 4;
  if (inputs.stimulus === 'light') bioCompat -= 3; // photoinitiator cytotoxicity caution
  if (inputs.stimulus === 'ph') bioCompat -= 4; // physiological drift sensitivity
  bioCompat = clamp(Math.round(bioCompat), 35, 98);

  const diffusionBaselineUm = 200;
  const vascularizationRequired = inputs.targetThicknessUm > diffusionBaselineUm * 2;
  let diffusionGate: CompatibilityResult['diffusionGate'] = 'Pass';

  if (inputs.targetThicknessUm > 400 && inputs.vascularizationPlan === 'none_diffusion') {
    diffusionGate = 'Blocked';
  } else if (inputs.targetThicknessUm > 1500 && inputs.vascularizationPlan === 'sacrificial_channels') {
    diffusionGate = 'Caution';
  } else if (inputs.targetThicknessUm > 2500 && inputs.vascularizationPlan === 'coaxial_endothelial') {
    diffusionGate = 'Caution';
  } else if (inputs.targetThicknessUm > 220 && inputs.vascularizationPlan === 'none_diffusion') {
    diffusionGate = 'Caution';
  }

  let runwayRisk = regRiskMap[inputs.regulatoryPath];
  if (inputs.runwayMonths < 12) runwayRisk += 22;
  else if (inputs.runwayMonths < 18) runwayRisk += 10;
  else if (inputs.runwayMonths >= 24) runwayRisk -= 8;
  if (!inputs.teamWetLabReady) runwayRisk += 16;
  if (!inputs.hasPerfusionPartner && vascularizationRequired) runwayRisk += 12;
  if (diffusionGate === 'Blocked') runwayRisk += 18;
  if (inputs.cellSource === 'autologous_ipsc') runwayRisk += 8;
  runwayRisk = clamp(Math.round(runwayRisk), 8, 97);

  const overallScore = clamp(
    Math.round(
      bioCompat * 0.45 +
        (100 - runwayRisk) * 0.35 +
        (diffusionGate === 'Pass' ? 92 : diffusionGate === 'Caution' ? 62 : 28) * 0.2
    ),
    15,
    98
  );

  const riskBand: CompatibilityResult['riskBand'] =
    overallScore >= 72 && diffusionGate !== 'Blocked'
      ? 'Nominal'
      : overallScore >= 52 && diffusionGate !== 'Blocked'
        ? 'Caution'
        : 'Critical';

  const keyGates: CompatibilityResult['keyGates'] = [
    {
      label: 'Diffusion (~200 µm) Gate',
      status: diffusionGate === 'Pass' ? 'Pass' : diffusionGate === 'Caution' ? 'Caution' : 'Critical',
      detail:
        diffusionGate === 'Pass'
          ? `${inputs.targetThicknessUm} µm construct matched to ${inputs.vascularizationPlan.replace(/_/g, ' ')}.`
          : diffusionGate === 'Caution'
            ? `${inputs.targetThicknessUm} µm construct requires verified inner-channel spacing <= 400 µm.`
            : `${inputs.targetThicknessUm} µm exceeds passive ~200 µm O2 diffusion without vascular channels.`,
    },
    {
      label: 'Cell–Matrix Compatibility',
      status: bioCompat >= 78 ? 'Pass' : bioCompat >= 64 ? 'Caution' : 'Critical',
      detail: `Score ${bioCompat}/100 for ${inputs.cellSource.replace(/_/g, ' ')} in ${inputs.matrixChemistry.replace(/_/g, ' ')}.`,
    },
    {
      label: 'Regulatory & Runway Fit',
      status: runwayRisk <= 40 ? 'Pass' : runwayRisk <= 68 ? 'Caution' : 'Critical',
      detail: `${inputs.runwayMonths} mo runway vs. ~${regMonthsMap[inputs.regulatoryPath]} mo path to revenue milestone.`,
    },
    {
      label: 'External Validation Readiness',
      status: inputs.teamWetLabReady && inputs.hasPerfusionPartner ? 'Pass' : 'Caution',
      detail:
        inputs.teamWetLabReady && inputs.hasPerfusionPartner
          ? 'In-house wet-lab execution plus perfusion partner confirmed.'
          : !inputs.hasPerfusionPartner
            ? 'Secure an academic perfusion core or CRO before scaling thickness > 400 µm.'
            : 'Complete benchtop wet-lab setup prior to external MTA commitments.',
    },
  ];

  const wedgeComparison: CompatibilityResult['wedgeComparison'] = [
    {
      name: 'RUO / NAMs Perfusable Assay Plate',
      timeToDataMonths: 6,
      regulatoryBurden: 'Low (Non-Clinical)',
      diffusionComplexity: 'Moderate (1.2 mm)',
      score: 91,
      recommended: inputs.regulatoryPath === 'ruo_nams',
    },
    {
      name: 'Preclinical Scaffold / Device Study',
      timeToDataMonths: 14,
      regulatoryBurden: 'High (ISO 10993 / GLP)',
      diffusionComplexity: 'High (2–4 mm)',
      score: 68,
      recommended: inputs.regulatoryPath === 'de_novo_510k',
    },
    {
      name: 'Implantable 4D Vascularized Organ',
      timeToDataMonths: 36,
      regulatoryBurden: 'Very High (BLA / PMA)',
      diffusionComplexity: 'Extreme (> 5 mm)',
      score: 43,
      recommended: inputs.regulatoryPath === 'pma_implant' || inputs.regulatoryPath === 'bla_combo',
    },
  ];

  const recommendedWedge =
    inputs.regulatoryPath === 'ruo_nams'
      ? 'Keep focus on RUO/NAMs assay revenue to fund perfusion data before pursuing implant claims.'
      : 'Consider staging an interim RUO/NAMs or reagent co-dev wedge to de-risk bioink QC before full implant trials.';

  return {
    overallScore,
    compatibilityScore: bioCompat,
    runwayRiskScore: runwayRisk,
    diffusionGate,
    vascularizationRequired,
    riskBand,
    estimatedTimeToRevenueMonths: regMonthsMap[inputs.regulatoryPath],
    recommendedWedge,
    keyGates,
    wedgeComparison,
  };
}

export function calculateRheology(inputs: RheologyInputs): RheologyResult {
  const radiusM = Math.max(inputs.nozzleDiameterUm, 50) * 1e-6 * 0.5;
  const n = clamp(inputs.shearThinningN, 0.12, 0.98);
  const kConsistency = Math.max(inputs.viscosityMpaS, 50) / 1000; // Pa·s^n approximation at 1 s^-1
  const pressurePa = Math.max(inputs.pressureKpa, 5) * 1000;

  // Effective shear-thinning conical nozzle wall shear stress (calibrated to 25-800 Pa across 15-280 kPa)
  const modalityFactor = inputs.modality === 'dlp' ? 0.12 : inputs.modality === 'support_bath' ? 0.78 : 1.0;
  const effectiveDeltaP = pressurePa * modalityFactor;

  // Tapered nozzle & syringe hub drop accounts for majority of dP; effective aspect L/R ~ 120 scaled by shear-thinning n
  const nozzleLenM = Math.max(inputs.nozzleDiameterUm * 60, 14000) * 1e-6;
  const rawWallShearPa = ((effectiveDeltaP * radiusM) / (2 * nozzleLenM)) * (0.65 + n * 0.65);
  const wallShearStressPa = clamp(rawWallShearPa + inputs.yieldStressPa * 0.55, 10, 4500);

  // Rabinowitsch-corrected power-law wall shear rate estimate
  const apparentRate = Math.pow(Math.max(wallShearStressPa / Math.max(kConsistency, 0.05), 0.1), 1 / n);
  const wallShearRateS1 = clamp(apparentRate * ((3 * n + 1) / (4 * n)), 5, 12000);

  const computeViabilityAtPressure = (pKpa: number): { shearPa: number; viabilityPct: number } => {
    const dP = pKpa * 1000 * modalityFactor;
    const shear = clamp(
      ((dP * radiusM) / (2 * nozzleLenM)) * (0.65 + n * 0.65) + inputs.yieldStressPa * 0.55,
      10,
      4500
    );
    // Smooth cell-survival response: nominal <= ~450 Pa, caution 450-850 Pa, steep drop above 850 Pa
    const shearPenalty = Math.max(0, (shear - 360) / 34) + (shear > 820 ? (shear - 820) / 14 : 0);
    const dosePenalty = Math.max(0, inputs.crosslinkDoseMjCm2 - 180) * 0.045;
    const densityPenalty = Math.max(0, inputs.cellDensityMillionMl - 16) * 0.35;
    const dlpBonus = inputs.modality === 'dlp' ? 3.5 : 0;
    const v = clamp(94.5 - shearPenalty - dosePenalty - densityPenalty + dlpBonus, 28, 96);
    return { shearPa: round(shear, 0), viabilityPct: round(v, 1) };
  };

  const activePoint = computeViabilityAtPressure(inputs.pressureKpa);
  const viabilityRiskBand: RheologyResult['viabilityRiskBand'] =
    activePoint.viabilityPct >= 82 ? 'Nominal' : activePoint.viabilityPct >= 66 ? 'Caution' : 'Critical';

  const crosslinkWindowStatus: RheologyResult['crosslinkWindowStatus'] =
    inputs.crosslinkDoseMjCm2 < 85
      ? 'Under-cured'
      : inputs.crosslinkDoseMjCm2 > 280
        ? 'Over-cured'
        : 'Optimal';

  let fidelity = 90;
  if (inputs.yieldStressPa < 25 && inputs.modality === 'extrusion') fidelity -= 18;
  if (inputs.shearThinningN > 0.65 && inputs.modality !== 'dlp') fidelity -= 14;
  if (crosslinkWindowStatus === 'Under-cured') fidelity -= 16;
  if (crosslinkWindowStatus === 'Over-cured') fidelity -= 6;
  if (inputs.printSpeedMmS > 16) fidelity -= 9;
  if (inputs.modality === 'support_bath') fidelity += 5;
  if (inputs.modality === 'dlp') fidelity += 7;
  const shapeFidelityScore = clamp(Math.round(fidelity), 32, 99);

  const morphingDeflectionDeg = round(clamp((inputs.swellingRatio - 1) * 95 * (1 + (inputs.numLayers > 8 ? 0.15 : 0)), 0, 145), 1);

  const warnings: string[] = [];
  if (viabilityRiskBand === 'Critical') {
    warnings.push(`Wall shear stress (${round(wallShearStressPa, 0)} Pa) exceeds safe cell envelope; raise nozzle diameter or drop pressure.`);
  } else if (viabilityRiskBand === 'Caution') {
    warnings.push(`Shear stress (${round(wallShearStressPa, 0)} Pa) approaches caution band; verify Day 1 Live/Dead post-print.`);
  }
  if (inputs.yieldStressPa < 25 && inputs.modality === 'extrusion') {
    warnings.push('Low yield stress (< 25 Pa) risks filament slumping without a support bath or faster photocure.');
  }
  if (inputs.shearThinningN > 0.65 && inputs.modality !== 'dlp') {
    warnings.push(`Weak shear-thinning (n = ${inputs.shearThinningN}) increases dispensing pressure spikes.`);
  }
  if (crosslinkWindowStatus === 'Under-cured') {
    warnings.push('Crosslink dose < 85 mJ/cm² may cause poor layer bonding and premature construct collapse.');
  } else if (crosslinkWindowStatus === 'Over-cured') {
    warnings.push('Crosslink dose > 280 mJ/cm² elevates radical/UV burden and reduces matrix diffusion.');
  }
  if (inputs.swellingRatio > 1.65) {
    warnings.push('High swelling ratio (> 1.65x) can delaminate bilayer interfaces during hydration actuation.');
  }
  if (warnings.length === 0) {
    warnings.push('Parameters sit inside the nominal printable & cell-safe window for bench qualification.');
  }

  const curvePressures = [30, 55, 80, 105, 130, 160, 195, 230, 270];
  const curvePoints = curvePressures.map((p) => {
    const pt = computeViabilityAtPressure(p);
    return { pressureKpa: p, shearPa: pt.shearPa, viabilityPct: pt.viabilityPct };
  });

  const gcodePreview = generateGcodePreview(inputs, morphingDeflectionDeg);

  return {
    wallShearRateS1: round(wallShearRateS1, 0),
    wallShearStressPa: round(wallShearStressPa, 0),
    viabilityRiskBand,
    predictedViabilityPct: activePoint.viabilityPct,
    crosslinkWindowStatus,
    shapeFidelityScore,
    morphingDeflectionDeg,
    warnings,
    curvePoints,
    gcodePreview,
  };
}

export function generateGcodePreview(inputs: RheologyInputs, deflectionDeg: number): string {
  const feedMmMin = Math.round(inputs.printSpeedMmS * 60);
  const layerMm = (inputs.layerHeightUm / 1000).toFixed(3);
  const previewLayers = Math.min(inputs.numLayers, 4);
  const lines: string[] = [
    '; MorphoTwin OS — 4D Gradient Toolpath Preview (Non-Clinical Research)',
    `; Modality: ${inputs.modality} | Nozzle: ${inputs.nozzleDiameterUm} um | Pressure: ${inputs.pressureKpa} kPa`,
    `; Viscosity: ${inputs.viscosityMpaS} mPa.s | n: ${inputs.shearThinningN} | Yield: ${inputs.yieldStressPa} Pa`,
    `; Crosslink Dose: ${inputs.crosslinkDoseMjCm2} mJ/cm2 | Swelling: ${inputs.swellingRatio}x | Target Bend: ${deflectionDeg} deg`,
    'G21 ; millimeters',
    'G90 ; absolute positioning',
    'M83 ; relative extrusion',
    `M106 S${Math.min(255, Math.round((inputs.crosslinkDoseMjCm2 / 300) * 255))} ; UV/curing duty proxy`,
    '',
  ];

  for (let layer = 1; layer <= previewLayers; layer++) {
    const z = (layer * inputs.layerHeightUm * 0.001).toFixed(3);
    const gradientFactor = (0.85 + (layer / Math.max(inputs.numLayers, 1)) * (inputs.swellingRatio - 1) * 0.8).toFixed(3);
    lines.push(`; --- Layer ${layer}/${inputs.numLayers} (Z=${z} mm, 4D E-scale=${gradientFactor}) ---`);
    lines.push(`G0 X0.000 Y0.000 Z${z} F${feedMmMin}`);
    const w = inputs.constructWidthMm.toFixed(2);
    const l = inputs.constructLengthMm.toFixed(2);
    lines.push(`G1 X${w} Y0.000 E${(Number(gradientFactor) * 0.42).toFixed(3)} F${feedMmMin}`);
    lines.push(`G1 X${w} Y${l} E${(Number(gradientFactor) * 0.42).toFixed(3)}`);
    lines.push(`G1 X0.000 Y${l} E${(Number(gradientFactor) * 0.42).toFixed(3)}`);
    lines.push(`G1 X0.000 Y0.000 E${(Number(gradientFactor) * 0.42).toFixed(3)}`);
    lines.push('');
  }

  if (inputs.numLayers > previewLayers) {
    lines.push(`; ... (${inputs.numLayers - previewLayers} additional layers omitted in inline preview; layer height ${layerMm} mm)`);
  }
  lines.push('M107 ; curing off');
  lines.push('G0 Z15.000 F900 ; park head');
  return lines.join('\n');
}

export function calculatePerfusion(inputs: PerfusionInputs, matrixChemistry: BeachheadInputs['matrixChemistry']): PerfusionResult {
  // Baseline ~200 um O2 diffusion radius modulated by metabolic consumption factor
  const maxDiffusionRadiusUm = round(200 / Math.sqrt(clamp(inputs.oxygenConsumptionFactor, 0.4, 2.5)), 0);
  const halfSpacingUm = round(inputs.channelSpacingUm / 2, 0);
  const diffusionMarginUm = round(maxDiffusionRadiusUm - halfSpacingUm, 0);

  // Build 12x16 normalized O2 cross-section grid with 2 parallel embedded channels
  const cols = 16;
  const rows = 12;
  const ch1 = { x: 4.5, y: 5.5 };
  const ch2 = { x: 10.5, y: 5.5 };
  const chRadiusPx = clamp((inputs.channelDiameterUm / Math.max(inputs.channelSpacingUm, 200)) * 2.1, 0.7, 2.2);
  const pxScaleUm = inputs.channelSpacingUm / (ch2.x - ch1.x);

  const profileGrid: number[][] = [];
  let hypoxicCells = 0;
  const totalCells = cols * rows;

  for (let r = 0; r < rows; r++) {
    const rowArr: number[] = [];
    for (let c = 0; c < cols; c++) {
      const d1 = Math.max(0, Math.hypot(c - ch1.x, r - ch1.y) - chRadiusPx) * pxScaleUm;
      const d2 = Math.max(0, Math.hypot(c - ch2.x, r - ch2.y) - chRadiusPx) * pxScaleUm;
      const distUm = Math.min(d1, d2);
      // Exponential diffusion decay scaled to thickness pressure
      const thicknessFactor = inputs.constructThicknessUm > 2000 ? 1.15 : 1.0;
      const o2 = clamp(Math.exp(-(distUm * thicknessFactor) / Math.max(maxDiffusionRadiusUm * 1.15, 60)), 0.08, 1.0);
      rowArr.push(round(o2, 2));
      if (o2 < 0.32) hypoxicCells++;
    }
    profileGrid.push(rowArr);
  }

  const hypoxicFractionPct = round((hypoxicCells / totalCells) * 100, 1);
  const zoneStatus: PerfusionResult['zoneStatus'] =
    diffusionMarginUm >= 20 && hypoxicFractionPct < 10
      ? 'Nominal'
      : diffusionMarginUm >= -45 && hypoxicFractionPct < 28
        ? 'Caution'
        : 'Critical';

  const requiredTier =
    inputs.constructThicknessUm <= 400
      ? 'Tier 1: Passive Diffusion Dish'
      : inputs.constructThicknessUm <= 1600
        ? 'Tier 2: Sacrificial / Fugitive Microchannels'
        : inputs.constructThicknessUm <= 3000
          ? 'Tier 3: Coaxial Endothelialized Perfusion Loop'
          : 'Tier 4: Anastomosed Multi-Inlet Bioreactor';

  // Approximate laminar wall shear stress in cylindrical channel (dyn/cm^2)
  // tau = 4 * mu * Q / (pi * r^3), water/media mu ~ 0.008 dyn·s/cm^2
  const rCm = Math.max(inputs.channelDiameterUm, 50) * 1e-4 * 0.5;
  const qCm3S = Math.max(inputs.targetFlowMlMin, 0.01) / 60;
  const estimatedShearDynCm2 = round(clamp((4 * 0.008 * qCm3S) / (Math.PI * Math.pow(rCm, 3)), 0.05, 45), 2);

  const flowRegimeNote =
    estimatedShearDynCm2 < 0.5
      ? 'Low convective exchange — risk of boundary-layer O2 depletion.'
      : estimatedShearDynCm2 <= 12
        ? 'Physiological laminar endothelial window (0.5–12 dyn/cm²).'
        : 'Elevated shear stress (> 12 dyn/cm²) — risk of endothelial detachment.';

  // Deterministic unit COGS per construct (USD)
  const matrixCostMap: Record<BeachheadInputs['matrixChemistry'], number> = {
    decm: 44,
    gelma_alginate: 18,
    hybrid_hydrogel: 31,
    synthetic_peg: 26,
  };
  const matrixCost = matrixCostMap[matrixChemistry] * (inputs.constructThicknessUm / 1200);
  const cellCost = 62 * clamp(inputs.oxygenConsumptionFactor, 0.6, 2.0) * (inputs.constructThicknessUm / 1500);
  const mediaCost = inputs.mediaVolumeMl * 0.55 * (inputs.cultureDays / 7);
  const consumablesAndSetup = (190 + inputs.batchSizeConstructs * 14) / Math.max(inputs.batchSizeConstructs, 1);
  const qcOverhead = 380 / Math.max(inputs.batchSizeConstructs, 1);

  const totalCost = matrixCost + cellCost + mediaCost + consumablesAndSetup + qcOverhead;
  const breakdownRaw = [
    { label: 'Cells & Co-Culture', costUsd: round(cellCost, 2) },
    { label: 'Bioink / Matrix', costUsd: round(matrixCost, 2) },
    { label: 'Media & Factors', costUsd: round(mediaCost, 2) },
    { label: 'Hardware / Consumables', costUsd: round(consumablesAndSetup, 2) },
    { label: 'QC & Lot Testing', costUsd: round(qcOverhead, 2) },
  ];

  const cogsBreakdown = breakdownRaw.map((item) => ({
    ...item,
    sharePct: round((item.costUsd / Math.max(totalCost, 1)) * 100, 1),
  }));

  return {
    maxDiffusionRadiusUm,
    halfSpacingUm,
    diffusionMarginUm,
    hypoxicFractionPct,
    zoneStatus,
    requiredTier,
    flowRegimeNote,
    estimatedShearDynCm2,
    cogsPerConstructUsd: round(totalCost, 2),
    cogsBreakdown,
    profileGrid,
  };
}

export function generateAudioScriptSegments(
  profile: MorphoTwinProfile,
  compat: CompatibilityResult,
  rheo: RheologyResult,
  perf: PerfusionResult,
  outreach: OutreachRecord[]
): AudioSegment[] {
  const activeGrants = outreach.filter((o) => o.track === 'grant' || o.track === 'consortium');
  const blockedQc = profile.qc.checklist.filter((c) => c.status === 'blocked');

  return [
    {
      id: 'seg-1',
      title: 'Executive Brief & Wedge Gate',
      category: 'Beachhead',
      durationSec: 28,
      text:
        `MorphoTwin fast-listen brief for ${profile.name}. ` +
        `Target tissue is ${profile.beachhead.targetTissue}, focused on ${profile.beachhead.applicationWedge}. ` +
        `Overall compatibility and runway score is ${compat.overallScore} out of 100, currently flagged as ${compat.riskBand}. ` +
        `${compat.recommendedWedge}`,
    },
    {
      id: 'seg-2',
      title: 'Diffusion & Vascularization Reality',
      category: 'Perfusion',
      durationSec: 26,
      text:
        `Using the 200 micrometer oxygen baseline adjusted for metabolic load, effective diffusion radius is ${perf.maxDiffusionRadiusUm} micrometers. ` +
        `At ${profile.perfusion.channelSpacingUm} micrometer channel spacing, half-distance is ${perf.halfSpacingUm} micrometers, giving a margin of ${perf.diffusionMarginUm} micrometers and ${perf.hypoxicFractionPct} percent hypoxic grid area. ` +
        `Recommended tier is ${perf.requiredTier}. Estimated unit COGS is ${perf.cogsPerConstructUsd} dollars per construct.`,
    },
    {
      id: 'seg-3',
      title: 'Rheology & 4D Print Window',
      category: 'Rheology',
      durationSec: 25,
      text:
        `In ${profile.rheology.modality.replace('_', ' ')} mode at ${profile.rheology.pressureKpa} kilopascals through a ${profile.rheology.nozzleDiameterUm} micrometer nozzle, ` +
        `calculated wall shear stress is ${rheo.wallShearStressPa} pascals with predicted acute cell viability of ${rheo.predictedViabilityPct} percent (${rheo.viabilityRiskBand}). ` +
        `Shape fidelity scores ${rheo.shapeFidelityScore} out of 100 with crosslink status ${rheo.crosslinkWindowStatus} and projected 4D deflection of ${rheo.morphingDeflectionDeg} degrees.`,
    },
    {
      id: 'seg-4',
      title: 'QC Vault & Next Partner Actions',
      category: 'Operations',
      durationSec: 24,
      text:
        `Active batch ${profile.qc.batchId} has ${blockedQc.length} blocked lot-release items and endotoxin at ${profile.qc.endotoxinEuMl} EU per milliliter. ` +
        `You are tracking ${activeGrants.length} active grant or consortium tracks, led by ${activeGrants[0]?.organization || 'NIH NIBIB'}. ` +
        `Reminder: all scores and simulations are non-clinical research decision support only.`,
    },
  ];
}

export function buildLocalCopilotFallback(
  task: 'rheology_critique' | 'mta_spec' | 'outreach_draft',
  profile: MorphoTwinProfile,
  rheo: RheologyResult,
  perf: PerfusionResult,
  compat: CompatibilityResult,
  recipient?: { name?: string; organization?: string; track?: string; stage?: string }
): string {
  if (task === 'rheology_critique') {
    return [
      `## Local Deterministic Diagnosis (${profile.name})`,
      `- **Modality:** \`${profile.rheology.modality}\` · Nozzle \`${profile.rheology.nozzleDiameterUm} µm\` · Pressure \`${profile.rheology.pressureKpa} kPa\``,
      `- **Wall Shear Stress:** \`${rheo.wallShearStressPa} Pa\` (Shear rate \`${rheo.wallShearRateS1} s⁻¹\`) → Viability Band: **${rheo.viabilityRiskBand}** (\`${rheo.predictedViabilityPct}%\` estimated)`,
      `- **4D / Crosslink:** Dose \`${profile.rheology.crosslinkDoseMjCm2} mJ/cm²\` (**${rheo.crosslinkWindowStatus}**) · Shape Fidelity \`${rheo.shapeFidelityScore}/100\` · Deflection \`${rheo.morphingDeflectionDeg}°\``,
      `- **Perfusion Margin:** \`${perf.diffusionMarginUm} µm\` vs. \`${perf.maxDiffusionRadiusUm} µm\` effective O₂ radius (\`${perf.hypoxicFractionPct}%\` hypoxic zone)`,
      '',
      '## Recommended Mitigations',
      ...rheo.warnings.map((w) => `- ${w}`),
      perf.diffusionMarginUm < 0
        ? `- Tighten embedded channel spacing from \`${profile.perfusion.channelSpacingUm} µm\` toward \`${Math.max(240, perf.maxDiffusionRadiusUm * 1.8)} µm\` to eliminate hypoxic pockets.`
        : `- Maintain channel spacing at or below \`${profile.perfusion.channelSpacingUm} µm\` and verify lumen patency via FITC-dextran perfusion.`,
      '',
      '## Next Bench Experiments',
      '1. Run a 3-point pressure bracket (`-15%`, setpoint, `+15%`) and log Day 1 Live/Dead ratio.',
      '2. Perform amplitude/frequency sweep rheology after sterilization to verify yield-stress drift < 10%.',
      '3. Capture cross-sectional O₂ gradient readout or core vs. shell viability at Day 3 and Day 7.',
      '',
      '_Note: Generated by MorphoTwin deterministic local fallback. Research decision support only._',
    ].join('\n');
  }

  if (task === 'mta_spec') {
    return [
      `## Draft MTA & Benchmark Evaluation Spec — ${profile.name}`,
      `**Material / Construct:** ${profile.beachhead.targetTissue} (${profile.beachhead.matrixChemistry.replace(/_/g, ' ')}, ${profile.beachhead.cellSource.replace(/_/g, ' ')})`,
      `**Batch Reference:** \`${profile.qc.batchId}\` · **Sterilization:** \`${profile.qc.sterilization}\``,
      '',
      '### 1. Acceptance Criteria (Critical Process Parameters)',
      `- **Rheology:** Nominal viscosity \`${profile.rheology.viscosityMpaS} mPa·s ±10%\`, shear-thinning index \`n = ${profile.rheology.shearThinningN} ±0.05\`, yield stress \`${profile.rheology.yieldStressPa} Pa\`.`,
      `- **Dispensing Window:** \`${profile.rheology.nozzleDiameterUm} µm\` nozzle, \`${profile.rheology.pressureKpa} kPa\`, predicted wall shear \`<= ${Math.max(450, Math.round(rheo.wallShearStressPa * 1.1))} Pa\`.`,
      `- **Endotoxin Gate:** \`< 0.25 EU/mL\` (current lot: \`${profile.qc.endotoxinEuMl} EU/mL\`).`,
      `- **Perfusion & Patency:** \`${profile.perfusion.targetFlowMlMin} mL/min\` laminar flow, target shear \`${perf.estimatedShearDynCm2} dyn/cm²\`, zero lumen occlusion.`,
      `- **Viability Benchmark:** Day 1 >= 85%, Day 3 >= 82%, Day 7 >= 80% inside core diffusion zone.`,
      '',
      '### 2. Partner Deliverables & IP Hygiene',
      '- Raw confocal Z-stacks, pressure-drop traces, and CSV batch logs returned within 10 business days of Day 7 harvest.',
      '- Background IP remains with originating party; formulation parameter improvements governed by pre-agreed bilateral addendum.',
      '',
      '_Note: Draft generated by MorphoTwin deterministic local fallback. Have counsel review before execution._',
    ].join('\n');
  }

  const org = recipient?.organization || 'Partner Organization';
  const contact = recipient?.name || 'Program Lead';
  return [
    `Subject: Technical Benchmark & Collaboration — ${profile.shortLabel} (${profile.beachhead.applicationWedge})`,
    '',
    `Dear ${contact},`,
    '',
    `I am reaching out regarding ${org} (${recipient?.track || 'translational bioprinting'}). We are advancing ${profile.name}, scored at ${compat.overallScore}/100 for compatibility and runway alignment.`,
    '',
    `Key current engineering metrics:`,
    `- Effective O2 diffusion radius: ${perf.maxDiffusionRadiusUm} µm vs. ${profile.perfusion.channelSpacingUm} µm channel spacing (${perf.requiredTier})`,
    `- Shear-calibrated viability estimate: ${rheo.predictedViabilityPct}% (${rheo.viabilityRiskBand}) at ${rheo.wallShearStressPa} Pa`,
    `- Unit economics baseline: $${perf.cogsPerConstructUsd}/construct at batch size ${profile.perfusion.batchSizeConstructs}`,
    '',
    `Could we schedule a concise 20-minute technical review to confirm alignment on benchmark criteria, lot-release CoAs, and potential pilot/MTA scope?`,
    '',
    `Best regards,`,
    `MorphoTwin Translational Team`,
    '',
    '_Note: Draft generated by MorphoTwin deterministic local fallback. Non-clinical research communication._',
  ].join('\n');
}

export function buildBeachheadMarkdown(
  profile: MorphoTwinProfile,
  compat: CompatibilityResult,
  perf: PerfusionResult
): string {
  return [
    `# MorphoTwin OS — 1-Page Beachhead Brief`,
    `**Profile:** ${profile.name}`,
    `**Sector:** ${profile.sector}`,
    `**Application Wedge:** ${profile.beachhead.applicationWedge}`,
    `**Generated:** ${new Date().toISOString().slice(0, 10)}`,
    '',
    `> Disclaimer: Non-clinical research decision support only. Not medical advice or regulatory approval.`,
    '',
    `## Compatibility & Runway Summary`,
    `- Overall Score: **${compat.overallScore}/100** (${compat.riskBand})`,
    `- Bio-Compatibility Score: **${compat.compatibilityScore}/100**`,
    `- Runway Risk Score: **${compat.runwayRiskScore}/100**`,
    `- Diffusion Gate (~200 µm baseline): **${compat.diffusionGate}**`,
    `- Estimated Time to Revenue Milestone: **${compat.estimatedTimeToRevenueMonths} months** (current runway: ${profile.beachhead.runwayMonths} mo)`,
    `- Estimated Unit COGS: **$${perf.cogsPerConstructUsd} / construct**`,
    '',
    `## Technical Stack`,
    `- Target Tissue: ${profile.beachhead.targetTissue}`,
    `- Cell Source: ${profile.beachhead.cellSource.replace(/_/g, ' ')}`,
    `- Matrix Chemistry: ${profile.beachhead.matrixChemistry.replace(/_/g, ' ')}`,
    `- 4D Stimulus: ${profile.beachhead.stimulus.replace(/_/g, ' ')}`,
    `- Construct Thickness: ${profile.beachhead.targetThicknessUm} µm`,
    `- Vascularization Strategy: ${profile.beachhead.vascularizationPlan.replace(/_/g, ' ')}`,
    '',
    `## Key Gates`,
    ...compat.keyGates.map((g) => `- **[${g.status}] ${g.label}:** ${g.detail}`),
    '',
    `## Recommended Next Move`,
    compat.recommendedWedge,
  ].join('\n');
}

export function buildQcDossierMarkdown(profile: MorphoTwinProfile, perf: PerfusionResult, rheo: RheologyResult): string {
  const qc: QcBatchRecord = profile.qc;
  return [
    `# MorphoTwin OS — Partner & Grant QC Dossier`,
    `**Batch ID:** ${qc.batchId}  |  **Date:** ${qc.lotDate}  |  **Operator:** ${qc.operator}`,
    `**Profile:** ${profile.name}`,
    `**Sterilization:** ${qc.sterilization}  |  **Endotoxin:** ${qc.endotoxinEuMl} EU/mL`,
    '',
    `> Disclaimer: Non-clinical research decision support record. Not a certified GMP release or regulatory filing.`,
    '',
    `## Critical Process Parameters (CPPs)`,
    `| Parameter | Target | Observed |`,
    `| --- | --- | --- |`,
    `| Dispensing Pressure | ${qc.targetPressureKpa} kPa | ${qc.observedPressureKpa} kPa |`,
    `| Nozzle Temperature | ${qc.targetNozzleTempC} °C | ${qc.observedNozzleTempC} °C |`,
    `| Wall Shear Stress (Model) | <= 450 Pa | ${rheo.wallShearStressPa} Pa |`,
    `| Effective O2 Radius | ~200 µm ref | ${perf.maxDiffusionRadiusUm} µm |`,
    `| Dimensional Error | <= 5.0% | ${qc.dimensionalErrorPct || 'Pending'}% |`,
    '',
    `## Viability Tracking`,
    `- Day 1: ${qc.day1ViabilityPct || 'Pending'}%`,
    `- Day 3: ${qc.day3ViabilityPct || 'Pending'}%`,
    `- Day 7: ${qc.day7ViabilityPct || 'Pending'}%`,
    '',
    `## Lot-Release Checklist`,
    ...qc.checklist.map((item) => `- [${item.status.toUpperCase()}] **${item.code}** — ${item.criterion} (${item.threshold}) — ${item.notes}`),
    '',
    `## Summary Notes`,
    qc.summaryNotes || 'No additional notes logged.',
  ].join('\n');
}

export function buildQcCsv(profile: MorphoTwinProfile): string {
  const escape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['BatchID', 'LotDate', 'Code', 'Criterion', 'Threshold', 'Status', 'Notes'];
  const rows = profile.qc.checklist.map((item) =>
    [profile.qc.batchId, profile.qc.lotDate, item.code, item.criterion, item.threshold, item.status, item.notes]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildOutreachCsv(records: OutreachRecord[]): string {
  const escape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['ID', 'Name', 'Organization', 'Track', 'Stage', 'FollowUpDate', 'FundingOrValue', 'FocusArea', 'Notes'];
  const rows = records.map((r) =>
    [r.id, r.name, r.organization, r.track, r.stage, r.followUpDate, r.fundingOrValue, r.focusArea, r.notes]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function computeStreakDays(completedDates: string[]): number {
  if (!completedDates.length) return 0;
  const set = new Set(completedDates);
  const cursor = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const iso = cursor.toISOString().slice(0, 10);
    if (set.has(iso)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // allow streak to count if user completed yesterday and not yet today
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
