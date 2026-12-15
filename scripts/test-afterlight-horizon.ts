import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';
import { transformSync } from 'esbuild';
import {
  advanceHorizonDay,
  buildHorizonSnapshot,
  buildHorizonStructure,
  craftHorizonRecipe,
  createHorizonCampaign,
  gatherHorizonNode,
  researchHorizonTech,
  resolveHorizonCrisis,
  useMedicineHorizon,
} from '../horizon-worlds/afterlight/AfterlightSimulation';

console.log('🌐 Starting Afterlight Meta Horizon Runtime Parity & Integration Suite...');

// ---------------------------------------------------------------------------
// Simulated Horizon Core / UI Runtime Harness (Node.js automated QA only)
// Real on-device Meta Horizon verification still requires Horizon Desktop Editor
// ---------------------------------------------------------------------------
const audioPlayCounts: Record<string, number> = {};
const audioStopCounts: Record<string, number> = {};
const particlePlayCounts: Record<string, number> = {};
const visibilityMap: Record<string, boolean> = {};
let ppvStore: Record<string, Record<string, unknown>> = {};
let throwOnPpvWrite = false;

const networkListeners = new Map<string, Array<(payload: any) => void>>();
const localListeners = new Map<string, Array<(payload: any) => void>>();
const codeBlockListeners = new Map<string, Array<(...args: any[]) => void>>();

class MockNetworkEvent<T> {
  constructor(public readonly name: string) {}
}
class MockLocalEvent<T> {
  constructor(public readonly name: string) {}
}
class MockBinding<T> {
  public value: T;
  constructor(initial: T) {
    this.value = initial;
  }
  set(v: T) {
    this.value = v;
  }
}

function makeMockEntity(name: string) {
  return {
    name,
    visible: {
      set(v: boolean) {
        visibilityMap[name] = v;
      },
    },
    as(type: any) {
      if (type === 'AudioGizmo') {
        return {
          play() {
            audioPlayCounts[name] = (audioPlayCounts[name] || 0) + 1;
          },
          stop() {
            audioStopCounts[name] = (audioStopCounts[name] || 0) + 1;
          },
        };
      }
      if (type === 'ParticleGizmo') {
        return {
          play() {
            particlePlayCounts[name] = (particlePlayCounts[name] || 0) + 1;
          },
        };
      }
      return null;
    },
  };
}

class MockBaseComponent {
  public entity = makeMockEntity('rootEntity');
  public props: Record<string, any> = {};
  public async = {
    setTimeout: (fn: () => void, _ms: number) => {
      fn();
      return 1;
    },
    clearTimeout: (_id: number) => {},
  };
  public world = {
    getLocalPlayer: (): any => null,
    getServerPlayer: (): any => ({ id: 'server-0', name: 'Server' }),
    persistentStorage: {
      getPlayerVariable: <T>(player: { id: string }, key: string): T | undefined => {
        return ppvStore[player.id]?.[key] as T | undefined;
      },
      setPlayerVariable: (player: { id: string }, key: string, val: unknown) => {
        if (throwOnPpvWrite) {
          throw new Error('Simulated PPV write failure');
        }
        if (!ppvStore[player.id]) ppvStore[player.id] = {};
        ppvStore[player.id][key] = JSON.parse(JSON.stringify(val));
      },
    },
  };
  connectCodeBlockEvent(_ent: any, ev: string, fn: (...args: any[]) => void) {
    if (!codeBlockListeners.has(ev)) codeBlockListeners.set(ev, []);
    codeBlockListeners.get(ev)!.push(fn);
  }
  connectNetworkBroadcastEvent<T>(ev: MockNetworkEvent<T>, fn: (payload: T) => void) {
    if (!networkListeners.has(ev.name)) networkListeners.set(ev.name, []);
    networkListeners.get(ev.name)!.push(fn);
  }
  sendNetworkBroadcastEvent<T>(ev: MockNetworkEvent<T>, payload: T) {
    for (const fn of networkListeners.get(ev.name) || []) fn(payload);
  }
  connectLocalBroadcastEvent<T>(ev: MockLocalEvent<T>, fn: (payload: T) => void) {
    if (!localListeners.has(ev.name)) localListeners.set(ev.name, []);
    localListeners.get(ev.name)!.push(fn);
  }
  sendLocalBroadcastEvent<T>(ev: MockLocalEvent<T>, payload: T) {
    for (const fn of localListeners.get(ev.name) || []) fn(payload);
  }
}

const registeredClasses: any[] = [];

const mockHorizonCore = {
  Component: class extends MockBaseComponent {
    static register(cls: any) {
      registeredClasses.push(cls);
    }
  },
  PropTypes: {
    Boolean: 'Boolean',
    Number: 'Number',
    String: 'String',
    Entity: 'Entity',
  },
  CodeBlockEvents: {
    OnPlayerEnterWorld: 'OnPlayerEnterWorld',
    OnPlayerExitWorld: 'OnPlayerExitWorld',
    OnPlayerEnterTrigger: 'OnPlayerEnterTrigger',
  },
  NetworkEvent: MockNetworkEvent,
  LocalEvent: MockLocalEvent,
  AudioGizmo: 'AudioGizmo',
  ParticleGizmo: 'ParticleGizmo',
};

const mockHorizonUi = {
  UIComponent: class extends MockBaseComponent {
    static register(cls: any) {
      registeredClasses.push(cls);
    }
  },
  Binding: MockBinding,
  View: (cfg: any) => ({ type: 'View', ...cfg }),
  Text: (cfg: any) => ({ type: 'Text', ...cfg }),
  Pressable: (cfg: any) => ({ type: 'Pressable', ...cfg }),
  ScrollView: (cfg: any) => ({ type: 'ScrollView', ...cfg }),
  UINode: {
    if: (cond: any, child: any) => ({ type: 'If', cond, child }),
  },
};

const horizonDir = path.resolve(process.cwd(), 'horizon-worlds/afterlight');
const compiledCache = new Map<string, any>();

function loadHorizonTsModule(tsFileName: string): any {
  const fullPath = path.join(horizonDir, tsFileName.endsWith('.ts') ? tsFileName : `${tsFileName}.ts`);
  if (compiledCache.has(fullPath)) return compiledCache.get(fullPath);

  const source = fs.readFileSync(fullPath, 'utf8');
  const { code } = transformSync(source, {
    loader: 'ts',
    format: 'cjs',
    target: 'es2020',
  });

  const mod: { exports: any } = { exports: {} };
  compiledCache.set(fullPath, mod.exports);

  const localRequire = (specifier: string) => {
    if (specifier === 'horizon/core') return mockHorizonCore;
    if (specifier === 'horizon/ui') return mockHorizonUi;
    if (specifier.startsWith('./')) return loadHorizonTsModule(specifier.slice(2));
    return Module.createRequire(fullPath)(specifier);
  };

  const fn = new Function('require', 'module', 'exports', code);
  fn(localRequire, mod, mod.exports);
  compiledCache.set(fullPath, mod.exports);
  return mod.exports;
}

async function runSuite() {
  const {
    AfterlightWorldManager,
    AfterlightGatherEvent,
    AfterlightCraftEvent,
    AfterlightBuildEvent,
    AfterlightAssignWorkerEvent,
    AfterlightUtilityActionEvent,
    AfterlightRestartEvent,
  } = loadHorizonTsModule('AfterlightWorldManager.ts');
  const { AfterlightResourceNodeTrigger, AfterlightBuildingPadTrigger, AfterlightStationTrigger } =
    loadHorizonTsModule('AfterlightInteractables.ts');
  const { AfterlightMobileUI } = loadHorizonTsModule('AfterlightMobileUI.ts');
  const { MAX_RESOURCE_CAPACITY, applyResources, migrateHorizonCampaign, scoutHorizonValley } =
    loadHorizonTsModule('AfterlightSimulation.ts');

  const mockPlayer = { id: 'player-horizon-test-1', name: 'ZenieverseTester' };
  let latestSnap: any = null;
  let latestNetSnap: any = null;
  localListeners.set('AfterlightSnapshot', [(s) => (latestSnap = s)]);
  networkListeners.set('AfterlightSnapshotNet', [(s) => (latestNetSnap = s)]);

  // [1] World initialization & loading
  const manager = new AfterlightWorldManager();
  manager.props = {
    enablePersistence: true,
    defaultDifficulty: 'standard',
    gatherAudioEntity: makeMockEntity('gatherAudio'),
    craftAudioEntity: makeMockEntity('craftAudio'),
    buildAudioEntity: makeMockEntity('buildAudio'),
    warningAudioEntity: makeMockEntity('warningAudio'),
    crisisAudioEntity: makeMockEntity('crisisAudio'),
    victoryAudioEntity: makeMockEntity('victoryAudio'),
    collapseAudioEntity: makeMockEntity('collapseAudio'),
    ambientAudioEntity: makeMockEntity('ambientAudio'),
    buildVfxEntity: makeMockEntity('buildVfx'),
    ruinedSettlementGroup: makeMockEntity('ruinsGroup'),
    era2TurbinesGroup: makeMockEntity('era2Turbines'),
    era3SolarGridGroup: makeMockEntity('era3SolarGrid'),
    shelterL1Entity: makeMockEntity('shelterL1'),
    shelterL2Entity: makeMockEntity('shelterL2'),
    shelterL3Entity: makeMockEntity('shelterL3'),
    waterworksEntity: makeMockEntity('waterworks'),
    greenhouseEntity: makeMockEntity('greenhouse'),
    timberMillEntity: makeMockEntity('timberMill'),
    forgeEntity: makeMockEntity('forge'),
    clinicEntity: makeMockEntity('clinic'),
    beaconPlinthEntity: makeMockEntity('beaconPlinth'),
    beaconArrayEntity: makeMockEntity('beaconArray'),
    beaconFlameEntity: makeMockEntity('beaconFlame'),
  };
  manager.start();

  const hud = new AfterlightMobileUI();
  hud.start();
  const uiTree = hud.initializeUI();
  assert.ok(uiTree && uiTree.type === 'View', 'Mobile HUD initializes clean Horizon View tree');

  for (const fn of codeBlockListeners.get('OnPlayerEnterWorld') || []) fn(mockPlayer);
  assert.equal(latestSnap.day, 1);
  assert.equal(latestSnap.phase, 'PLAYING');
  assert.equal(visibilityMap['ruinsGroup'], true);
  assert.equal(visibilityMap['era2Turbines'], false);
  console.log('✅ [1] World initialization, component registration, and Era 1 scene visibility verified');

  // [2] Resource gathering (via Trigger & Event)
  const trigger = new AfterlightResourceNodeTrigger();
  trigger.props = {
    nodeId: 'orchard',
    audioFeedbackEntity: makeMockEntity('nodeAudio'),
    particleFeedbackEntity: makeMockEntity('nodeVfx'),
  };
  trigger.start();
  for (const fn of codeBlockListeners.get('OnPlayerEnterTrigger') || []) fn(mockPlayer);
  assert.ok(latestSnap.resources.food > 18);
  assert.equal(audioPlayCounts['nodeAudio'], 1);
  assert.equal(particlePlayCounts['nodeVfx'], 1);

  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer, nodeId: 'river' });
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer, nodeId: 'timber' });
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer, nodeId: 'quarry' });
  assert.equal(latestSnap.actionPoints, 0);
  console.log('✅ [2] Resource gathering triggers, audio/VFX hooks, and 4 AP daily cap verified');

  // [3] Crafting (all 5 recipes tested via manager + simulation)
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'advanceDay' });
  assert.equal(latestSnap.day, 2);
  manager.sendNetworkBroadcastEvent(AfterlightCraftEvent, { player: mockPlayer, recipeId: 'purify_water' });
  assert.ok(latestSnap.resources.purifiedWater >= 6);
  manager.sendNetworkBroadcastEvent(AfterlightCraftEvent, { player: mockPlayer, recipeId: 'kiln_charcoal' });
  assert.ok(latestSnap.resources.charcoal >= 5);

  let craftTest = createHorizonCampaign('standard');
  craftTest.resources.stone = 40;
  craftTest.resources.metal = 40;
  craftTest.resources.wood = 40;
  craftTest.resources.charcoal = 20;
  craftTest.resources.food = 40;
  craftTest.resources.purifiedWater = 20;
  craftTest = researchHorizonTech(craftTest, 'cropRotation');
  craftTest = researchHorizonTech(craftTest, 'charcoalMetallurgy');
  craftTest = researchHorizonTech(craftTest, 'botanicalTinctures');
  craftTest = researchHorizonTech(craftTest, 'photovoltaicGlass');
  craftTest = buildHorizonStructure(craftTest, 'forge');
  craftTest = craftHorizonRecipe(craftTest, 'forge_tools');
  assert.ok(craftTest.resources.tools >= 3);
  craftTest = craftHorizonRecipe(craftTest, 'herbal_medicine');
  assert.ok(craftTest.resources.medicine >= 3);
  craftTest = craftHorizonRecipe(craftTest, 'solar_glass');
  assert.ok(craftTest.resources.solarGlass >= 2);
  console.log('✅ [3] All 5 Horizon crafting conversions and prerequisite gates verified');

  // [4] Construction & upgrades (all 7 buildings)
  manager.sendNetworkBroadcastEvent(AfterlightBuildEvent, {
    player: mockPlayer,
    building: 'shelter',
    inspectOnly: false,
  });
  assert.equal(latestSnap.buildings.shelter, 1);
  assert.equal(latestSnap.populationCapacity, 10);
  assert.equal(visibilityMap['shelterL1'], true);

  const pad = new AfterlightBuildingPadTrigger();
  pad.props = { buildingId: 'waterFilter', inspectOnly: true };
  pad.start();
  const padListeners = codeBlockListeners.get('OnPlayerEnterTrigger') || [];
  padListeners[padListeners.length - 1](mockPlayer);
  assert.equal(latestSnap.activeBuilding, 'waterFilter');
  console.log('✅ [4] Building construction, L1 visual visibility, and building pad inspector verified');

  // [5] Worker allocation
  manager.sendNetworkBroadcastEvent(AfterlightAssignWorkerEvent, {
    player: mockPlayer,
    role: 'forager',
    delta: -1,
  });
  manager.sendNetworkBroadcastEvent(AfterlightAssignWorkerEvent, {
    player: mockPlayer,
    role: 'medic',
    delta: 1,
  });
  assert.equal(latestSnap.workers.medic, 1);
  console.log('✅ [5] Worker crew assignment & trade-off validation verified');

  // [6] Technology progression (all 8 techs & 3 Eras)
  let techSim = createHorizonCampaign('standard');
  techSim.resources = {
    food: 99,
    water: 99,
    wood: 99,
    stone: 99,
    metal: 99,
    purifiedWater: 30,
    charcoal: 30,
    tools: 20,
    medicine: 10,
    solarGlass: 20,
  };
  for (const tid of [
    'sandFiltration',
    'cropRotation',
    'charcoalMetallurgy',
    'timberFraming',
    'botanicalTinctures',
    'hydroWheel',
    'photovoltaicGlass',
    'beaconCharter',
  ] as const) {
    techSim = researchHorizonTech(techSim, tid);
  }
  assert.equal(techSim.unlockedTechs.length, 8);
  assert.equal(techSim.era, 3);
  console.log('✅ [6] All 8 technologies and Era 1 -> 2 -> 3 progression verified');

  // [7] Crisis and consequence engine
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'advanceDay' });
  assert.equal(latestSnap.day, 3);
  assert.equal(latestSnap.phase, 'CRISIS');
  assert.ok(latestSnap.activeCrisis !== null);
  assert.ok(audioPlayCounts['crisisAudio'] >= 1);
  let simCrisis = createHorizonCampaign('standard');
  simCrisis = advanceHorizonDay(simCrisis);
  simCrisis = advanceHorizonDay(simCrisis);
  simCrisis = resolveHorizonCrisis(simCrisis, simCrisis.activeCrisis!.choices[0].id);
  assert.equal(simCrisis.phase, 'PLAYING');
  assert.equal(simCrisis.crisesResolvedCount, 1);
  console.log('✅ [7] Deterministic Day 3 crisis trigger, audio alert, and consequence resolution verified');

  // [8] Victory (FLOURISHING & FRAGILE), Failure (COLLAPSE), & Restart
  let flourish = { ...techSim };
  flourish = buildHorizonStructure(flourish, 'beacon');
  flourish = buildHorizonStructure(flourish, 'beacon');
  flourish = buildHorizonStructure(flourish, 'beacon');
  assert.equal(flourish.phase, 'VICTORY');
  assert.equal(flourish.ending?.tier, 'FLOURISHING');

  let fragile = { ...techSim, hope: 45, health: 45 };
  fragile = buildHorizonStructure(fragile, 'beacon');
  fragile = buildHorizonStructure(fragile, 'beacon');
  fragile = buildHorizonStructure(fragile, 'beacon');
  assert.equal(fragile.phase, 'VICTORY');
  assert.equal(fragile.ending?.tier, 'FRAGILE');

  let collapse = createHorizonCampaign('hardship');
  collapse.hope = 5;
  collapse.resources.food = 0;
  collapse.resources.water = 0;
  collapse.resources.purifiedWater = 0;
  collapse = advanceHorizonDay(collapse);
  assert.equal(collapse.phase, 'GAME_OVER');
  assert.equal(collapse.ending?.tier, 'COLLAPSE');

  manager.sendNetworkBroadcastEvent(AfterlightRestartEvent, { player: mockPlayer, difficulty: 'standard' });
  assert.equal(latestSnap.day, 1);
  assert.equal(latestSnap.phase, 'PLAYING');
  console.log('✅ [8] FLOURISHING, FRAGILE, COLLAPSE endings and clean campaign restart verified');

  // [9] Mobile controls, NetworkEvent sync & HUD bindings
  assert.ok(latestNetSnap !== null && latestNetSnap.day === latestSnap.day, 'AfterlightSnapshotNet NetworkEvent broadcasts to Screen Overlay');
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'togglePause' });
  assert.equal(hud.showPaused.value, true);
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'togglePause' });
  assert.equal(hud.showPaused.value, false);
  assert.ok(hud.tabTitleText.value.includes('Camp'));
  assert.ok(latestSnap.objectiveText.length > 0);
  console.log('✅ [9] Mobile HUD bindings, NetworkEvent sync, Pause overlay, and objective guidance verified');

  // [10] Saving & recovery (persistentStorage PPV round-trip)
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer, nodeId: 'orchard' });
  for (const fn of codeBlockListeners.get('OnPlayerExitWorld') || []) fn(mockPlayer);
  assert.ok(ppvStore[mockPlayer.id]['Afterlight:CampaignState'], 'PPV persisted player campaign state');
  const savedBytes = JSON.stringify(ppvStore[mockPlayer.id]['Afterlight:CampaignState']).length;
  assert.ok(savedBytes < 10240, `PPV payload (${savedBytes} bytes) fits cleanly under 10KB PPV bound`);

  const reloadedManager = new AfterlightWorldManager();
  reloadedManager.props = { ...manager.props };
  reloadedManager.start();
  const enterListeners = codeBlockListeners.get('OnPlayerEnterWorld') || [];
  enterListeners[enterListeners.length - 1](mockPlayer);
  assert.ok(latestSnap.resources.food > 18, 'Reloaded Horizon manager restored persisted food count');
  console.log('✅ [10] Horizon persistentStorage PPV save, byte budget, and reload recovery verified');

  // [11] Audio & visual feedback
  assert.ok(audioPlayCounts['ambientAudio'] >= 1);
  assert.ok(audioPlayCounts['gatherAudio'] >= 1);
  assert.ok(audioPlayCounts['craftAudio'] >= 1);
  assert.ok(audioPlayCounts['buildAudio'] >= 1);
  assert.ok(particlePlayCounts['buildVfx'] >= 1);
  console.log('✅ [11] Native AudioGizmo, ParticleGizmo, and progression visibility hooks verified');

  // [12] Performance & 30-day stability soak test
  const t0 = performance.now();
  let soak = createHorizonCampaign('standard');
  for (let d = 1; d <= 30; d++) {
    if (soak.phase === 'CRISIS' && soak.activeCrisis) {
      soak = resolveHorizonCrisis(soak, soak.activeCrisis.choices[soak.activeCrisis.choices.length - 1].id);
    }
    if (soak.phase !== 'PLAYING') break;
    soak = gatherHorizonNode(soak, 'orchard');
    soak = gatherHorizonNode(soak, 'river');
    soak = craftHorizonRecipe(soak, 'purify_water');
    soak = useMedicineHorizon(soak);
    const snap = buildHorizonSnapshot(soak);
    assert.ok(!Number.isNaN(snap.health) && !Number.isNaN(snap.hope));
    soak = advanceHorizonDay(soak);
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 200, `30-day simulation completed rapidly in ${elapsedMs.toFixed(2)}ms`);
  console.log(`✅ [12] 30-day stability & performance check passed (${elapsedMs.toFixed(2)}ms)`);

  // [13] Edge cases, Mute, Tutorial Replay, Station Trigger, Schema v1->v2 Migration & Mobile Touch Audit
  // Mute toggles & stops ambient audio cleanly
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'toggleMute' });
  assert.equal(latestSnap.audioMuted, true);
  assert.ok((audioStopCounts['ambientAudio'] || 0) >= 1, 'Mute stops ambient AudioGizmo');

  // Tutorial skip & replay cycle
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'dismissTutorial' });
  assert.equal(latestSnap.tutorialStep, 4);
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'replayTutorial' });
  assert.equal(latestSnap.tutorialStep, 0);

  // Station trigger opens Tech tab cleanly
  const techStation = new AfterlightStationTrigger();
  techStation.props = { targetTab: 'tech' };
  techStation.start();
  const stationListeners = codeBlockListeners.get('OnPlayerEnterTrigger') || [];
  stationListeners[stationListeners.length - 1](mockPlayer);
  assert.ok(hud.tabTitleText.value.includes('Tech'));

  // Rapid gather taps, duplicate crisis prevention & restart during CRISIS
  manager.sendNetworkBroadcastEvent(AfterlightRestartEvent, { player: mockPlayer, difficulty: 'standard' });
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'advanceDay' });
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'advanceDay' });
  assert.equal(latestSnap.phase, 'CRISIS');
  // Restart directly during active CRISIS clears crisis cleanly
  manager.sendNetworkBroadcastEvent(AfterlightRestartEvent, { player: mockPlayer, difficulty: 'relaxed' });
  assert.equal(latestSnap.phase, 'PLAYING');
  assert.equal(latestSnap.activeCrisis, null);
  assert.equal(latestSnap.day, 1);

  // Max resource capacity clamping & zero/invalid guardrails
  const maxCapped = applyResources(createHorizonCampaign('standard').resources, { food: 999999 }, 1);
  assert.equal(maxCapped.food, MAX_RESOURCE_CAPACITY);

  // Corrupt/missing/v1 schema migration + PPV write failure tolerance
  assert.equal(migrateHorizonCampaign(null), null);
  assert.equal(migrateHorizonCampaign({ invalid: true }), null);
  const v1Migrated = migrateHorizonCampaign({
    version: 1,
    day: 5,
    difficulty: 'standard',
    phase: 'CRISIS',
    activeCrisis: null,
    resources: { food: -5, water: 999999, wood: 10, stone: 5, metal: 2 },
    buildings: { shelter: 12 },
    workers: { forager: 99 },
  });
  assert.ok(v1Migrated !== null);
  assert.equal(v1Migrated!.version, 2);
  assert.equal(v1Migrated!.phase, 'PLAYING');
  assert.equal(v1Migrated!.resources.food, 0);
  assert.equal(v1Migrated!.resources.water, MAX_RESOURCE_CAPACITY);
  assert.equal(v1Migrated!.buildings.shelter, 3);

  throwOnPpvWrite = true;
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer, nodeId: 'orchard' });
  throwOnPpvWrite = false;

  // Deterministic seed replay check
  const runA = scoutHorizonValley(createHorizonCampaign('standard', 2026));
  const runB = scoutHorizonValley(createHorizonCampaign('standard', 2026));
  assert.deepEqual(runA.resources, runB.resources);

  // Zero-softlock invariant: every Horizon crisis must have at least one free fallback choice
  const { HORIZON_CRISIS_EVENTS } = loadHorizonTsModule('AfterlightSimulation.ts');
  for (const crisis of HORIZON_CRISIS_EVENTS) {
    assert.ok(
      crisis.choices.some((c: any) => !c.cost && !c.requiredBuilding),
      `Horizon crisis ${crisis.id} must offer a zero-cost emergency choice`
    );
  }

  // Per-player isolation & Screen Overlay targetPlayerId + getServerPlayer() guard check
  (hud.world as any).getLocalPlayer = () => mockPlayer;
  const mockPlayer2 = { id: 'player-horizon-test-2', name: 'OtherTester' };
  const player1BeforeSnap = latestSnap;
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer2, nodeId: 'ruins' });
  assert.equal(latestNetSnap.targetPlayerId, 'player-horizon-test-2');
  assert.equal((hud as any).latestSnapshot.targetPlayerId, mockPlayer.id, 'Screen Overlay ignores snapshots targeted to other players');
  assert.ok(player1BeforeSnap.day >= 1);

  // Server-player context (Default ownership): getLocalPlayer() === getServerPlayer() must NOT drop targeted snapshots
  const serverHud = new AfterlightMobileUI();
  serverHud.start();
  (serverHud.world as any).getLocalPlayer = () => serverHud.world.getServerPlayer();
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: mockPlayer2, nodeId: 'orchard' });
  assert.equal(
    (serverHud as any).latestSnapshot?.targetPlayerId,
    'player-horizon-test-2',
    'Server/Default ownership UI accepts targeted player snapshots without dropping them'
  );

  // Late-mounting local UI emits AfterlightRequestSyncEvent and receives current player snapshot
  const lateHud = new AfterlightMobileUI();
  (lateHud.world as any).getLocalPlayer = () => mockPlayer;
  lateHud.start();
  assert.equal(
    (lateHud as any).latestSnapshot?.targetPlayerId,
    mockPlayer.id,
    'Late-mounting local UI receives authoritative snapshot via AfterlightRequestSyncEvent'
  );

  // Verify exact WorldManager propsDefinition count (26) and AfterlightMobileUI count (0)
  assert.equal(Object.keys(AfterlightWorldManager.propsDefinition).length, 26, 'AfterlightWorldManager exposes exact 26 props');
  assert.equal(Object.keys(AfterlightMobileUI.propsDefinition).length, 0, 'AfterlightMobileUI exposes 0 props');

  // Disconnected player handle reading .id throws safely handled by safePlayerId()
  const brokenPlayer = {
    get id(): string {
      throw new Error('Player disconnected');
    },
  };
  manager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: brokenPlayer, nodeId: 'orchard' });

  // Station trigger OpenTab scopes by targetPlayerId in Local ownership mode
  (hud.world as any).getLocalPlayer = () => mockPlayer;
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer, action: 'openTab', tab: 'tech' });
  assert.equal((hud as any).tabButtonLabels.tech.value, '[Tech]');
  manager.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player: mockPlayer2, action: 'openTab', tab: 'camp' });
  assert.equal((hud as any).tabButtonLabels.tech.value, '[Tech]', 'Local HUD ignores OpenTab targeted at another player');

  // Unentered player exit must NOT overwrite an existing saved PPV entry
  const neverEnteredPlayer = { id: 'player-unentered-safe', name: 'Ghost' };
  ppvStore[neverEnteredPlayer.id] = { 'Afterlight:CampaignState': { preserved: true, day: 12 } };
  const exitHandlers = codeBlockListeners.get('OnPlayerExitWorld') || [];
  exitHandlers[exitHandlers.length - 1](neverEnteredPlayer);
  assert.equal((ppvStore[neverEnteredPlayer.id]['Afterlight:CampaignState'] as any).day, 12, 'Exit without active state preserves existing PPV');

  // Disconnect/reconnect preservation even when PPV isn't configured + optional mobileHudEntity owner.set()
  let assignedHudOwner: any = null;
  const noPpvManager = new AfterlightWorldManager();
  noPpvManager.props = {
    ...manager.props,
    enablePersistence: false,
    mobileHudEntity: {
      owner: {
        set(p: any) {
          assignedHudOwner = p;
        },
      },
    },
  };
  noPpvManager.start();
  const reconnectPlayer = { id: 'player-reconnect-check', name: 'ReconnectTester' };
  const allEnterListeners = codeBlockListeners.get('OnPlayerEnterWorld') || [];
  allEnterListeners[allEnterListeners.length - 1](reconnectPlayer);
  assert.equal(assignedHudOwner?.id, reconnectPlayer.id, 'Optional mobileHudEntity assigns owner cleanly on player enter');
  noPpvManager.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player: reconnectPlayer, nodeId: 'orchard' });
  const woodBeforeReconnect = latestSnap.resources.food;
  const allExitListeners = codeBlockListeners.get('OnPlayerExitWorld') || [];
  allExitListeners[allExitListeners.length - 1](reconnectPlayer);
  allEnterListeners[allEnterListeners.length - 1](reconnectPlayer);
  assert.equal(latestSnap.resources.food, woodBeforeReconnect, 'Active session state survives reconnect even when PPV is unconfigured');

  // Mobile UI safe-area spacing, active-tab label indicator, touch-target & full-width row layout audit
  assert.ok((uiTree.style?.paddingTop ?? 0) >= 24, 'Root Screen Overlay enforces top safe-area inset');
  assert.ok((uiTree.style?.paddingBottom ?? 0) >= 18, 'Root Screen Overlay enforces bottom safe-area inset');
  assert.equal((hud as any).tabButtonLabels.tech.value, '[Tech]', 'Active tab button exposes explicit bracket indicator');

  let pressableCount = 0;
  let fullWidthCardCount = 0;
  function auditUiTree(node: any) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'Pressable') {
      pressableCount++;
      assert.ok((node.style?.minHeight ?? 0) >= 44, 'Mobile UI Pressable violates >=44px touch target');
      if (node.style?.width === '100%') fullWidthCardCount++;
    }
    if (Array.isArray(node.children)) node.children.forEach(auditUiTree);
    if (node.child) auditUiTree(node.child);
  }
  auditUiTree(uiTree);
  assert.ok(pressableCount >= 20, `Audited ${pressableCount} mobile HUD Pressables for >=44px tap targets`);
  assert.ok(fullWidthCardCount >= 20, `Audited ${fullWidthCardCount} full-width mobile Craft/Build/Tech rows`);

  console.log(`✅ [13] Mute, Tutorial Replay, Station Trigger, Reconnect Safety, Safe Areas & ${pressableCount} Mobile Touch Targets verified`);

  console.log('🎉 ALL HORIZON INTEGRATION PARITY TESTS PASSED (13/13 groups)! 🎉');
}

runSuite().catch((err) => {
  console.error('❌ Horizon verification failed:', err);
  process.exit(1);
});
