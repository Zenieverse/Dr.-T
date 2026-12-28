import assert from 'node:assert/strict';
import { SEEDED_OUTREACH, SEEDED_PROFILES } from '../src/components/morphotwin/seedData';
import {
  buildBeachheadMarkdown,
  buildOutreachCsv,
  buildQcCsv,
  buildQcDossierMarkdown,
  calculateCompatibility,
  calculatePerfusion,
  calculateRheology,
  generateAudioScriptSegments,
} from '../src/components/morphotwin/engine';

const hepatic = SEEDED_PROFILES[0];
const cranio = SEEDED_PROFILES[1];

const hepCompat = calculateCompatibility(hepatic.beachhead);
const hepRheo = calculateRheology(hepatic.rheology);
const hepPerf = calculatePerfusion(hepatic.perfusion, hepatic.beachhead.matrixChemistry);

const crnCompat = calculateCompatibility(cranio.beachhead);
const crnRheo = calculateRheology(cranio.rheology);
const crnPerf = calculatePerfusion(cranio.perfusion, cranio.beachhead.matrixChemistry);

// Distinct scores across both seeded profiles
assert.notEqual(hepCompat.overallScore, crnCompat.overallScore, 'Profiles should yield distinct compatibility scores');
assert.ok(hepCompat.overallScore > crnCompat.overallScore, 'RUO hepatic wedge should outscore PMA craniofacial implant on runway score');

// ~200 um baseline oxygen diffusion physics
assert.ok(hepPerf.maxDiffusionRadiusUm < 200, 'High-metabolism hepatocytes should tighten diffusion radius below 200 um');
assert.ok(crnPerf.maxDiffusionRadiusUm >= 200, 'Lower-metabolism bone/MSC gradient should exceed or match 200 um baseline');
assert.equal(hepPerf.profileGrid.length, 12, 'Diffusion grid rows should be 12');
assert.equal(hepPerf.profileGrid[0].length, 16, 'Diffusion grid cols should be 16');

// Shear / viability curves & G-code
assert.ok(hepRheo.curvePoints.length >= 6, 'Shear curve must include sweep points');
assert.ok(hepRheo.predictedViabilityPct >= 82, `Hepatic wedge should be Nominal (>=82%), got ${hepRheo.predictedViabilityPct}`);
assert.ok(crnRheo.predictedViabilityPct >= 66 && crnRheo.predictedViabilityPct <= 95, `Craniofacial viability should be in realistic range, got ${crnRheo.predictedViabilityPct}`);
assert.ok(hepRheo.curvePoints[0].viabilityPct > hepRheo.curvePoints[hepRheo.curvePoints.length - 1].viabilityPct, 'Viability should decline across pressure sweep');
assert.ok(hepRheo.gcodePreview.includes('G21'), 'G-code must set millimeter mode');
assert.ok(crnRheo.morphingDeflectionDeg > hepRheo.morphingDeflectionDeg, 'Higher swelling craniofacial expander should deflect further');

// Audio hub script regeneration
const hepAudio = generateAudioScriptSegments(hepatic, hepCompat, hepRheo, hepPerf, SEEDED_OUTREACH);
assert.equal(hepAudio.length, 4, 'Audio hub should generate 4 structured segments');
assert.ok(hepAudio[0].text.includes(hepatic.name), 'Audio brief must reference active profile name');

// Exports
assert.ok(buildBeachheadMarkdown(hepatic, hepCompat, hepPerf).includes('# MorphoTwin OS'));
assert.ok(buildQcDossierMarkdown(hepatic, hepPerf, hepRheo).includes(hepatic.qc.batchId));
assert.ok(buildQcCsv(hepatic).split('\n').length === hepatic.qc.checklist.length + 1);
assert.ok(buildOutreachCsv(SEEDED_OUTREACH).split('\n').length === SEEDED_OUTREACH.length + 1);

console.log('MorphoTwin engine tests passed:', {
  hepatic: { score: hepCompat.overallScore, diffRadiusUm: hepPerf.maxDiffusionRadiusUm, viabilityPct: hepRheo.predictedViabilityPct, cogsUsd: hepPerf.cogsPerConstructUsd },
  craniofacial: { score: crnCompat.overallScore, diffRadiusUm: crnPerf.maxDiffusionRadiusUm, viabilityPct: crnRheo.predictedViabilityPct, cogsUsd: crnPerf.cogsPerConstructUsd },
});
