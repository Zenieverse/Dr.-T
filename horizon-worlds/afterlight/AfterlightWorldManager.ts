import * as hz from 'horizon/core';
import {
  advanceHorizonDay,
  assignHorizonWorker,
  buildHorizonSnapshot,
  buildHorizonStructure,
  craftHorizonRecipe,
  createHorizonCampaign,
  describeBlockedCraft,
  describeBlockedGather,
  describeBlockedResearch,
  gatherHorizonNode,
  getBuildingUpgradeCost,
  HORIZON_BUILDINGS,
  migrateHorizonCampaign,
  researchHorizonTech,
  resolveHorizonCrisis,
  scoutHorizonValley,
  useMedicineHorizon,
} from './AfterlightSimulation';
import {
  AfterlightCampaignState,
  AfterlightHorizonDifficulty,
  AfterlightSnapshotPayload,
  HorizonBuildingKey,
  HorizonTechId,
  HorizonWorkerRole,
} from './AfterlightTypes';

export const AFTERLIGHT_PPV_KEY = 'Afterlight:CampaignState';

export type HorizonUiTab = 'camp' | 'craft' | 'build' | 'tech';

export const AfterlightGatherEvent = new hz.NetworkEvent<{
  player: hz.Player;
  nodeId: 'orchard' | 'river' | 'timber' | 'quarry' | 'ruins';
}>('AfterlightGather');

export const AfterlightCraftEvent = new hz.NetworkEvent<{
  player: hz.Player;
  recipeId: string;
}>('AfterlightCraft');

export const AfterlightBuildEvent = new hz.NetworkEvent<{
  player: hz.Player;
  building: HorizonBuildingKey;
  inspectOnly?: boolean;
}>('AfterlightBuild');

export const AfterlightAssignWorkerEvent = new hz.NetworkEvent<{
  player: hz.Player;
  role: HorizonWorkerRole;
  delta: 1 | -1;
}>('AfterlightAssignWorker');

export const AfterlightResearchEvent = new hz.NetworkEvent<{
  player: hz.Player;
  techId: HorizonTechId;
}>('AfterlightResearch');

export const AfterlightCrisisChoiceEvent = new hz.NetworkEvent<{
  player: hz.Player;
  choiceId: string;
}>('AfterlightCrisisChoice');

export const AfterlightUtilityActionEvent = new hz.NetworkEvent<{
  player: hz.Player;
  action:
    | 'advanceDay'
    | 'scout'
    | 'useMedicine'
    | 'dismissTutorial'
    | 'replayTutorial'
    | 'togglePause'
    | 'toggleMute'
    | 'openTab';
  tab?: HorizonUiTab;
}>('AfterlightUtilityAction');

export const AfterlightRestartEvent = new hz.NetworkEvent<{
  player: hz.Player;
  difficulty?: AfterlightHorizonDifficulty;
  seed?: number;
}>('AfterlightRestart');

export const AfterlightSnapshotNetworkEvent =
  new hz.NetworkEvent<AfterlightSnapshotPayload>('AfterlightSnapshotNet');

export const AfterlightSnapshotLocalEvent =
  new hz.LocalEvent<AfterlightSnapshotPayload>('AfterlightSnapshot');

export const AfterlightOpenTabNetworkEvent = new hz.NetworkEvent<{
  targetPlayerId?: string;
  tab: HorizonUiTab;
  hint?: string;
}>('AfterlightOpenTabNet');

export const AfterlightOpenTabLocalEvent = new hz.LocalEvent<{
  targetPlayerId?: string;
  tab: HorizonUiTab;
  hint?: string;
}>('AfterlightOpenTab');

export const AfterlightRequestSyncEvent = new hz.NetworkEvent<{
  player?: hz.Player;
}>('AfterlightRequestSync');

export class AfterlightWorldManager extends hz.Component<typeof AfterlightWorldManager> {
  static propsDefinition = {
    enablePersistence: { type: hz.PropTypes.Boolean, default: true },
    defaultDifficulty: { type: hz.PropTypes.String, default: 'standard' },
    // AudioGizmo entity bindings
    gatherAudioEntity: { type: hz.PropTypes.Entity },
    craftAudioEntity: { type: hz.PropTypes.Entity },
    buildAudioEntity: { type: hz.PropTypes.Entity },
    warningAudioEntity: { type: hz.PropTypes.Entity },
    crisisAudioEntity: { type: hz.PropTypes.Entity },
    victoryAudioEntity: { type: hz.PropTypes.Entity },
    collapseAudioEntity: { type: hz.PropTypes.Entity },
    ambientAudioEntity: { type: hz.PropTypes.Entity },
    // ParticleGizmo VFX bindings
    buildVfxEntity: { type: hz.PropTypes.Entity },
    // Visual Valley Transformation entities
    ruinedSettlementGroup: { type: hz.PropTypes.Entity },
    era2TurbinesGroup: { type: hz.PropTypes.Entity },
    era3SolarGridGroup: { type: hz.PropTypes.Entity },
    shelterL1Entity: { type: hz.PropTypes.Entity },
    shelterL2Entity: { type: hz.PropTypes.Entity },
    shelterL3Entity: { type: hz.PropTypes.Entity },
    waterworksEntity: { type: hz.PropTypes.Entity },
    greenhouseEntity: { type: hz.PropTypes.Entity },
    timberMillEntity: { type: hz.PropTypes.Entity },
    forgeEntity: { type: hz.PropTypes.Entity },
    clinicEntity: { type: hz.PropTypes.Entity },
    beaconPlinthEntity: { type: hz.PropTypes.Entity },
    beaconArrayEntity: { type: hz.PropTypes.Entity },
    beaconFlameEntity: { type: hz.PropTypes.Entity },
    // Optional Local-mode CustomUI Gizmo for explicit ownership handoff
    mobileHudEntity: { type: hz.PropTypes.Entity },
  };

  private playerStates = new Map<string, AfterlightCampaignState>();
  private persistTimers = new Map<string, number>();
  private activePlayerId = 'default';

  private defaultDifficulty(): AfterlightHorizonDifficulty {
    const raw = this.props.defaultDifficulty;
    return raw === 'relaxed' || raw === 'hardship' ? raw : 'standard';
  }

  private safePlayerId(player?: hz.Player): string | undefined {
    try {
      if (player && player.id !== undefined && player.id !== null) {
        return String(player.id);
      }
    } catch {
      // Disconnected player handles may throw when reading .id in Horizon runtime
    }
    return undefined;
  }

  private getPlayerKey(player?: hz.Player): string {
    return this.safePlayerId(player) ?? this.activePlayerId;
  }

  private getState(player?: hz.Player): AfterlightCampaignState {
    const key = this.getPlayerKey(player);
    let st = this.playerStates.get(key);
    if (!st) {
      st = createHorizonCampaign(this.defaultDifficulty());
      this.playerStates.set(key, st);
    }
    return st;
  }

  private setState(player: hz.Player | undefined, next: AfterlightCampaignState) {
    const key = this.getPlayerKey(player);
    this.activePlayerId = key;
    this.playerStates.set(key, next);
  }

  start() {
    const initial = createHorizonCampaign(this.defaultDifficulty());
    this.playerStates.set(this.activePlayerId, initial);
    this.syncWorldScene(initial);

    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterWorld,
      (player: hz.Player) => {
        try {
          const hudEnt = this.props.mobileHudEntity as
            | { owner?: { set?: (p: hz.Player) => void } }
            | undefined;
          hudEnt?.owner?.set?.(player);
        } catch {
          // Optional ownership assignment for Local-mode CustomUI Gizmo
        }
        const loaded = this.loadPlayerCampaign(player);
        this.setState(player, loaded);
        this.syncWorldScene(loaded);
        if (!loaded.audioMuted) {
          this.playAudioGizmo(this.props.ambientAudioEntity, loaded);
        }
        this.broadcastSnapshot(loaded, player);
      }
    );

    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerExitWorld,
      (player: hz.Player) => {
        this.clearScheduledSave(player);
        this.savePlayerCampaign(player);
      }
    );

    this.connectNetworkBroadcastEvent(AfterlightGatherEvent, (data) => {
      const cur = this.getState(data.player);
      const next = gatherHorizonNode(cur, data.nodeId);
      if (next !== cur) {
        this.setState(data.player, next);
        this.playAudioGizmo(this.props.gatherAudioEntity, next);
        this.commitUpdate(data.player, next);
      } else {
        this.emitStatusHint(data.player, cur, describeBlockedGather(cur, data.nodeId));
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightCraftEvent, (data) => {
      const cur = this.getState(data.player);
      const next = craftHorizonRecipe(cur, data.recipeId);
      if (next !== cur) {
        this.setState(data.player, next);
        this.playAudioGizmo(this.props.craftAudioEntity, next);
        this.commitUpdate(data.player, next);
      } else {
        this.emitStatusHint(data.player, cur, describeBlockedCraft(cur, data.recipeId));
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightBuildEvent, (data) => {
      const cur = this.getState(data.player);
      if (!(data.building in HORIZON_BUILDINGS)) {
        this.emitStatusHint(data.player, cur, 'Unknown settlement building plot.');
        return;
      }
      if (data.inspectOnly) {
        const inspected = { ...cur, activeBuilding: data.building };
        this.setState(data.player, inspected);
        this.broadcastSnapshot(inspected, data.player);
        return;
      }
      const prevPhase = cur.phase;
      const next = buildHorizonStructure(cur, data.building);
      if (next !== cur) {
        this.setState(data.player, next);
        try {
          this.props.buildVfxEntity?.as(hz.ParticleGizmo)?.play();
        } catch {
          // Optional VFX gizmo not assigned
        }
        if (next.phase === 'VICTORY' && prevPhase !== 'VICTORY') {
          this.playAudioGizmo(this.props.victoryAudioEntity, next);
        } else {
          this.playAudioGizmo(this.props.buildAudioEntity, next);
        }
        this.commitUpdate(data.player, next);
      } else {
        const check = getBuildingUpgradeCost(cur, data.building);
        const label = HORIZON_BUILDINGS[data.building].name;
        this.emitStatusHint(
          data.player,
          cur,
          `${label}: ${check.reason ?? 'Cannot build right now.'}`
        );
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightAssignWorkerEvent, (data) => {
      const cur = this.getState(data.player);
      const next = assignHorizonWorker(cur, data.role, data.delta);
      if (next !== cur) {
        this.setState(data.player, next);
        this.commitUpdate(data.player, next);
      } else {
        this.emitStatusHint(
          data.player,
          cur,
          data.delta > 0
            ? 'All survivors already assigned. Upgrade Shelter Quarter to expand crew.'
            : `No ${data.role} workers left to unassign.`
        );
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightResearchEvent, (data) => {
      const cur = this.getState(data.player);
      const next = researchHorizonTech(cur, data.techId);
      if (next !== cur) {
        this.setState(data.player, next);
        this.playAudioGizmo(this.props.buildAudioEntity, next);
        this.commitUpdate(data.player, next);
      } else {
        this.emitStatusHint(data.player, cur, describeBlockedResearch(cur, data.techId));
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightCrisisChoiceEvent, (data) => {
      const cur = this.getState(data.player);
      const next = resolveHorizonCrisis(cur, data.choiceId);
      if (next !== cur) {
        this.setState(data.player, next);
        this.playPhaseTransitionAudio(next.phase, next);
        this.commitUpdate(data.player, next);
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightUtilityActionEvent, (data) => {
      const cur = this.getState(data.player);
      let next = cur;
      if (data.action === 'advanceDay') {
        next = advanceHorizonDay(cur);
        if (next.phase === 'CRISIS') {
          this.playAudioGizmo(this.props.crisisAudioEntity, next);
        } else if (next.phase === 'VICTORY' || next.phase === 'GAME_OVER') {
          this.playPhaseTransitionAudio(next.phase, next);
        } else if (next.health <= 40 || next.resources.food <= next.population) {
          this.playAudioGizmo(this.props.warningAudioEntity, next);
        }
      } else if (data.action === 'scout') {
        next = scoutHorizonValley(cur);
        if (next !== cur) {
          this.playAudioGizmo(this.props.gatherAudioEntity, next);
        } else {
          this.emitStatusHint(
            data.player,
            cur,
            cur.scoutCooldown > 0
              ? `Scouts resting (${cur.scoutCooldown} day cooldown).`
              : 'Need 1 Action Point to send scouts.'
          );
          return;
        }
      } else if (data.action === 'useMedicine') {
        next = useMedicineHorizon(cur);
        if (next !== cur) {
          this.playAudioGizmo(this.props.craftAudioEntity, next);
        } else {
          this.emitStatusHint(data.player, cur, 'No Herbal Medicine reserves in stock.');
          return;
        }
      } else if (data.action === 'dismissTutorial') {
        next = { ...cur, tutorialStep: 4, statusMessage: 'Tutorial skipped. You can replay it anytime from Pause.' };
      } else if (data.action === 'replayTutorial') {
        next = {
          ...cur,
          phase: cur.phase === 'PAUSED' ? 'PLAYING' : cur.phase,
          tutorialStep: 0,
          statusMessage: 'Tutorial guide restarted (Step 1/4).',
        };
      } else if (data.action === 'togglePause') {
        if (cur.phase === 'PLAYING' || cur.phase === 'PAUSED') {
          next = {
            ...cur,
            phase: cur.phase === 'PAUSED' ? 'PLAYING' : 'PAUSED',
          };
        }
      } else if (data.action === 'toggleMute') {
        const nextMuted = !cur.audioMuted;
        next = {
          ...cur,
          audioMuted: nextMuted,
          statusMessage: nextMuted ? 'Audio muted (visual alerts remain active).' : 'Audio enabled.',
        };
        if (nextMuted) {
          this.stopAudioGizmo(this.props.ambientAudioEntity);
        } else {
          this.playAudioGizmo(this.props.ambientAudioEntity, next);
        }
      } else if (data.action === 'openTab' && data.tab) {
        const tabHints: Record<HorizonUiTab, string> = {
          camp: 'Opened Council Station (Camp Tab).',
          craft: 'Opened Crafting Workbench (Craft Tab).',
          build: 'Opened Settlement Build Board (Build Tab).',
          tech: 'Opened Research Bench (Tech Tab).',
        };
        const tabPayload = {
          targetPlayerId: this.safePlayerId(data.player),
          tab: data.tab,
          hint: tabHints[data.tab],
        };
        this.sendLocalBroadcastEvent(AfterlightOpenTabLocalEvent, tabPayload);
        this.sendNetworkBroadcastEvent(AfterlightOpenTabNetworkEvent, tabPayload);
        return;
      }

      if (next !== cur) {
        this.setState(data.player, next);
        this.commitUpdate(data.player, next);
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightRestartEvent, (data) => {
      const cur = this.getState(data.player);
      const nextDiff = data.difficulty ?? cur.difficulty;
      const nextSeed = typeof data.seed === 'number' ? data.seed : cur.seed;
      this.clearScheduledSave(data.player);
      const fresh: AfterlightCampaignState = {
        ...createHorizonCampaign(nextDiff, nextSeed),
        audioMuted: cur.audioMuted,
      };
      this.setState(data.player, fresh);
      this.syncWorldScene(fresh);
      this.broadcastSnapshot(fresh, data.player);
      if (data.player && this.props.enablePersistence) {
        this.savePlayerCampaign(data.player);
      }
    });

    this.connectNetworkBroadcastEvent(AfterlightRequestSyncEvent, (data) => {
      const st = this.getState(data?.player);
      this.syncWorldScene(st);
      this.broadcastSnapshot(st, data?.player);
    });

    this.broadcastSnapshot(initial);
  }

  private emitStatusHint(
    player: hz.Player | undefined,
    cur: AfterlightCampaignState,
    message: string
  ) {
    const hinted: AfterlightCampaignState = { ...cur, statusMessage: message };
    this.setState(player, hinted);
    this.broadcastSnapshot(hinted, player);
  }

  private commitUpdate(player: hz.Player | undefined, state: AfterlightCampaignState) {
    this.syncWorldScene(state);
    this.broadcastSnapshot(state, player);
    if (player && this.props.enablePersistence) {
      this.scheduleSave(player);
    }
  }

  private clearScheduledSave(player: hz.Player) {
    const key = this.getPlayerKey(player);
    const existing = this.persistTimers.get(key);
    if (existing !== undefined) {
      this.async.clearTimeout(existing);
      this.persistTimers.delete(key);
    }
  }

  private scheduleSave(player: hz.Player) {
    const key = this.getPlayerKey(player);
    this.clearScheduledSave(player);
    const id = this.async.setTimeout(() => {
      this.savePlayerCampaign(player);
      this.persistTimers.delete(key);
    }, 350);
    this.persistTimers.set(key, id);
  }

  private loadPlayerCampaign(player: hz.Player): AfterlightCampaignState {
    const key = this.getPlayerKey(player);
    const cachedSession = this.playerStates.get(key);
    if (!this.props.enablePersistence) {
      return cachedSession ?? createHorizonCampaign(this.defaultDifficulty());
    }
    try {
      const stored = this.world.persistentStorage.getPlayerVariable<unknown>(
        player,
        AFTERLIGHT_PPV_KEY
      );
      const migrated = migrateHorizonCampaign(stored, this.defaultDifficulty());
      if (migrated) {
        return migrated;
      }
    } catch {
      // PPV group not configured yet in Horizon Editor; keep active in-memory campaign safely
    }
    return cachedSession ?? createHorizonCampaign(this.defaultDifficulty());
  }

  private savePlayerCampaign(player: hz.Player) {
    if (!this.props.enablePersistence) return;
    const key = this.safePlayerId(player);
    if (!key) return;
    const stateToSave = this.playerStates.get(key);
    if (!stateToSave) return;
    try {
      this.world.persistentStorage.setPlayerVariable(player, AFTERLIGHT_PPV_KEY, stateToSave);
    } catch {
      // Gracefully ignore when PPV variable group is absent in local editor preview
    }
  }

  private syncWorldScene(state: AfterlightCampaignState) {
    const b = state.buildings;
    this.props.ruinedSettlementGroup?.visible.set(state.era === 1);
    this.props.era2TurbinesGroup?.visible.set(state.era >= 2);
    this.props.era3SolarGridGroup?.visible.set(state.era >= 3);

    this.props.shelterL1Entity?.visible.set(b.shelter === 1);
    this.props.shelterL2Entity?.visible.set(b.shelter === 2);
    this.props.shelterL3Entity?.visible.set(b.shelter >= 3);

    this.props.waterworksEntity?.visible.set(b.waterFilter >= 1);
    this.props.greenhouseEntity?.visible.set(b.greenhouse >= 1);
    this.props.timberMillEntity?.visible.set(b.timberMill >= 1);
    this.props.forgeEntity?.visible.set(b.forge >= 1);
    this.props.clinicEntity?.visible.set(b.clinic >= 1);

    this.props.beaconPlinthEntity?.visible.set(b.beacon >= 1);
    this.props.beaconArrayEntity?.visible.set(b.beacon >= 2);
    this.props.beaconFlameEntity?.visible.set(b.beacon >= 3);
  }

  private playPhaseTransitionAudio(
    phase: AfterlightCampaignState['phase'],
    state: AfterlightCampaignState
  ) {
    if (phase === 'VICTORY') {
      this.playAudioGizmo(this.props.victoryAudioEntity, state);
    } else if (phase === 'GAME_OVER') {
      this.playAudioGizmo(this.props.collapseAudioEntity, state);
    }
  }

  private playAudioGizmo(entity: hz.Entity | undefined, state: AfterlightCampaignState) {
    if (state.audioMuted) return;
    try {
      entity?.as(hz.AudioGizmo)?.play();
    } catch {
      // Safe no-op if optional AudioGizmo isn't wired
    }
  }

  private stopAudioGizmo(entity?: hz.Entity) {
    try {
      entity?.as(hz.AudioGizmo)?.stop();
    } catch {
      // Safe no-op if optional AudioGizmo isn't wired
    }
  }

  private broadcastSnapshot(state: AfterlightCampaignState, player?: hz.Player) {
    const targetId = this.safePlayerId(player);
    const snap = buildHorizonSnapshot(state, targetId);
    this.sendLocalBroadcastEvent(AfterlightSnapshotLocalEvent, snap);
    this.sendNetworkBroadcastEvent(AfterlightSnapshotNetworkEvent, snap);
  }
}

hz.Component.register(AfterlightWorldManager);
