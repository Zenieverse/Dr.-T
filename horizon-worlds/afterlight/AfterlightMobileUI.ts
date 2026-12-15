import * as hz from 'horizon/core';
import * as ui from 'horizon/ui';
import {
  getBuildingUpgradeCost,
  HORIZON_BUILDINGS,
  HORIZON_CRAFT_RECIPES,
  HORIZON_TECHNOLOGIES,
} from './AfterlightSimulation';
import {
  AfterlightAssignWorkerEvent,
  AfterlightBuildEvent,
  AfterlightCraftEvent,
  AfterlightCrisisChoiceEvent,
  AfterlightGatherEvent,
  AfterlightOpenTabLocalEvent,
  AfterlightOpenTabNetworkEvent,
  AfterlightRequestSyncEvent,
  AfterlightResearchEvent,
  AfterlightRestartEvent,
  AfterlightSnapshotLocalEvent,
  AfterlightSnapshotNetworkEvent,
  AfterlightUtilityActionEvent,
  HorizonUiTab,
} from './AfterlightWorldManager';
import {
  AfterlightSnapshotPayload,
  HorizonBuildingKey,
  HorizonResourceInventory,
  HorizonWorkerRole,
} from './AfterlightTypes';

function formatCompactCost(cost?: Partial<HorizonResourceInventory>): string {
  if (!cost) return 'Free';
  const short: Record<keyof HorizonResourceInventory, string> = {
    food: 'Fd',
    water: 'Wa',
    wood: 'Wo',
    stone: 'St',
    metal: 'Me',
    purifiedWater: 'PW',
    charcoal: 'Ch',
    tools: 'Tl',
    medicine: 'Md',
    solarGlass: 'SG',
  };
  return (Object.keys(cost) as Array<keyof HorizonResourceInventory>)
    .filter((k) => (cost[k] ?? 0) > 0)
    .map((k) => `${cost[k]}${short[k]}`)
    .join(' ');
}

export class AfterlightMobileUI extends ui.UIComponent<typeof AfterlightMobileUI> {
  static propsDefinition = {};

  private currentTab: HorizonUiTab = 'camp';
  private tabTitleText = new ui.Binding<string>('Camp · Gather & Crew');
  private headerLine = new ui.Binding<string>('Day 1/30 · Era 1 · Calm Dawn');
  private vitalsLine = new ui.Binding<string>('Pop 6/6 · Health 86% [OK] · Hope 78% [OK] · AP 4/4');
  private resourcesLine = new ui.Binding<string>('Food 18 (+1) · Water 20 (+1) · Wood 16 · Stone 10 · Metal 5');
  private craftedLine = new ui.Binding<string>('Purified 3 · Charcoal 2 · Tools 1 · Meds 1 · Glass 0');
  private alertsLine = new ui.Binding<string>('[OK] Camp vitals stable');
  private objectiveLine = new ui.Binding<string>('Objective: Build Shelter Quarter & Waterworks');
  private tutorialLine = new ui.Binding<string>('Tutorial 1/4: Gather supplies at valley nodes.');
  private activeBuildingLine = new ui.Binding<string>('Shelter Quarter (L0/3)');
  private workersLine = new ui.Binding<string>('Forager 3 · Timber 2 · Salvage 1 · Medic 0');
  private statusLine = new ui.Binding<string>('Day 1: Settlement camp established.');
  private muteLabel = new ui.Binding<string>('SFX: ON');
  private crisisLine = new ui.Binding<string>('');
  private endingLine = new ui.Binding<string>('');

  private choiceLabels = [
    new ui.Binding<string>('Option 1'),
    new ui.Binding<string>('Option 2'),
    new ui.Binding<string>('Option 3'),
  ];
  private choiceVisible = [
    new ui.Binding<boolean>(false),
    new ui.Binding<boolean>(false),
    new ui.Binding<boolean>(false),
  ];

  private craftLabels: Record<string, ui.Binding<string>> = Object.fromEntries(
    HORIZON_CRAFT_RECIPES.map((r) => [
      r.id,
      new ui.Binding<string>(`${r.name} +${r.outputAmount} (${formatCompactCost(r.inputs)})`),
    ])
  );

  private buildLabels: Record<HorizonBuildingKey, ui.Binding<string>> = {
    shelter: new ui.Binding<string>('Shelter L0/3'),
    waterFilter: new ui.Binding<string>('Waterworks L0/3'),
    greenhouse: new ui.Binding<string>('Greenhouse L0/3'),
    timberMill: new ui.Binding<string>('Timber Mill L0/3'),
    forge: new ui.Binding<string>('Forge L0/3'),
    clinic: new ui.Binding<string>('Clinic L0/3'),
    beacon: new ui.Binding<string>('Beacon L0/3'),
  };

  private techLabels: Record<string, ui.Binding<string>> = Object.fromEntries(
    HORIZON_TECHNOLOGIES.map((t) => [
      t.id,
      new ui.Binding<string>(`Era ${t.era}: ${t.name} (${formatCompactCost(t.cost)})`),
    ])
  );

  private tabPanelBindings = {
    camp: new ui.Binding<boolean>(true),
    craft: new ui.Binding<boolean>(false),
    build: new ui.Binding<boolean>(false),
    tech: new ui.Binding<boolean>(false),
  };
  private tabButtonLabels = {
    camp: new ui.Binding<string>('[Camp]'),
    craft: new ui.Binding<string>('Craft'),
    build: new ui.Binding<string>('Build'),
    tech: new ui.Binding<string>('Tech'),
  };
  private showTutorial = new ui.Binding<boolean>(true);
  private showPaused = new ui.Binding<boolean>(false);
  private showCrisis = new ui.Binding<boolean>(false);
  private showEnding = new ui.Binding<boolean>(false);
  private latestSnapshot: AfterlightSnapshotPayload | null = null;

  start() {
    const applySnapshot = (snap: AfterlightSnapshotPayload) => {
      try {
        const w = this.world as {
          getLocalPlayer?: () => hz.Player | null;
          getServerPlayer?: () => hz.Player | null;
        };
        const localPlayer = w?.getLocalPlayer?.();
        const serverPlayer = w?.getServerPlayer?.();
        const isServerCtx = Boolean(
          serverPlayer && localPlayer && String(localPlayer.id) === String(serverPlayer.id)
        );
        if (!isServerCtx && snap.targetPlayerId && localPlayer && localPlayer.id !== undefined) {
          if (String(localPlayer.id) !== snap.targetPlayerId) return;
        }
      } catch {
        // Safe fallback if localPlayer lookup is unavailable
      }
      this.latestSnapshot = snap;
      this.headerLine.set(`Day ${snap.day}/${snap.maxDays} · Era ${snap.era} · ${snap.weather}`);
      const hTag = snap.warningFlags.lowHealth ? '[LOW]' : '[OK]';
      const mTag = snap.warningFlags.lowHope ? '[LOW]' : '[OK]';
      this.vitalsLine.set(
        `Pop ${snap.population}/${snap.populationCapacity} · Health ${snap.health}% ${hTag} · Hope ${snap.hope}% ${mTag} · AP ${snap.actionPoints}/${snap.maxActionPoints}`
      );
      const fNet = snap.foodNet >= 0 ? `+${snap.foodNet}` : `${snap.foodNet}`;
      const wNet = snap.waterNet >= 0 ? `+${snap.waterNet}` : `${snap.waterNet}`;
      this.resourcesLine.set(
        `Food ${snap.resources.food} (${fNet}) · Water ${snap.resources.water} (${wNet}) · Wood ${snap.resources.wood} · Stone ${snap.resources.stone} · Metal ${snap.resources.metal}`
      );
      this.craftedLine.set(
        `Purified ${snap.resources.purifiedWater} · Charcoal ${snap.resources.charcoal} · Tools ${snap.resources.tools} · Meds ${snap.resources.medicine} · Glass ${snap.resources.solarGlass}`
      );

      const warnings: string[] = [];
      if (snap.warningFlags.lowFood) warnings.push('[WARN: LOW FOOD]');
      if (snap.warningFlags.lowWater) warnings.push('[WARN: LOW WATER]');
      if (snap.warningFlags.lowHealth) warnings.push('[CRIT: HEALTH]');
      if (snap.warningFlags.lowHope) warnings.push('[WARN: HOPE]');
      this.alertsLine.set(
        warnings.length > 0 ? warnings.join(' ') : '[OK] Camp supplies and vitals stable'
      );

      this.objectiveLine.set(`Objective: ${snap.objectiveText}`);
      this.activeBuildingLine.set(snap.activeBuildingText);
      this.workersLine.set(
        `Forager ${snap.workers.forager} · Timber ${snap.workers.lumberjack} · Salvage ${snap.workers.crafter} · Medic ${snap.workers.medic} (${snap.assignedWorkers}/${snap.population})`
      );
      this.statusLine.set(snap.statusMessage);
      this.muteLabel.set(snap.audioMuted ? 'SFX: MUTED' : 'SFX: ON');
      this.tutorialLine.set(snap.tutorialText);
      this.showTutorial.set(snap.tutorialStep < 4 && snap.phase === 'PLAYING');
      this.showPaused.set(snap.phase === 'PAUSED');

      // Update reactive Craft button labels with clear costs & readiness badges
      for (const r of HORIZON_CRAFT_RECIPES) {
        const hasTech = !r.requiredTech || snap.unlockedTechs.includes(r.requiredTech);
        const hasBld = !r.requiredBuilding || (snap.buildings[r.requiredBuilding] ?? 0) >= 1;
        const canPay = (Object.keys(r.inputs) as Array<keyof HorizonResourceInventory>).every(
          (k) => (snap.resources[k] ?? 0) >= (r.inputs[k] ?? 0)
        );
        const tag = !hasTech || !hasBld ? '[LOCKED]' : snap.actionPoints < r.energyCost ? '[0 AP]' : canPay ? '[CRAFT]' : '[NEED MATS]';
        this.craftLabels[r.id]?.set(
          `${r.name} +${r.outputAmount} (${formatCompactCost(r.inputs)}) ${tag}`
        );
      }

      // Update reactive Build button labels with clear levels, costs & unlock tags
      const simLike = {
        phase: snap.phase,
        era: snap.era,
        resources: snap.resources,
        buildings: snap.buildings,
        unlockedTechs: snap.unlockedTechs,
      } as Parameters<typeof getBuildingUpgradeCost>[0];
      for (const bKey of Object.keys(HORIZON_BUILDINGS) as HorizonBuildingKey[]) {
        const meta = HORIZON_BUILDINGS[bKey];
        const lvl = snap.buildings[bKey] ?? 0;
        const chk = getBuildingUpgradeCost(simLike, bKey);
        const tag = lvl >= meta.maxLevel ? '[MAX]' : chk.ok ? '[BUILD]' : `[${chk.reason}]`;
        const costStr = lvl >= meta.maxLevel ? 'Complete' : formatCompactCost(chk.cost);
        this.buildLabels[bKey]?.set(`${meta.name} L${lvl}/${meta.maxLevel} (${costStr}) ${tag}`);
      }

      // Update reactive Tech labels with Era, cost, and Done/Locked status
      for (const t of HORIZON_TECHNOLOGIES) {
        const done = snap.unlockedTechs.includes(t.id);
        const preOk = !t.prerequisite || snap.unlockedTechs.includes(t.prerequisite);
        const canPay = (Object.keys(t.cost) as Array<keyof HorizonResourceInventory>).every(
          (k) => (snap.resources[k] ?? 0) >= (t.cost[k] ?? 0)
        );
        const tag = done ? '[DONE]' : !preOk ? '[LOCKED]' : canPay ? '[RESEARCH]' : '[NEED MATS]';
        this.techLabels[t.id]?.set(`Era ${t.era}: ${t.name} (${formatCompactCost(t.cost)}) ${tag}`);
      }

      if (snap.phase === 'CRISIS' && snap.activeCrisis) {
        this.showCrisis.set(true);
        this.crisisLine.set(
          `[CRISIS · ${snap.activeCrisis.severity}] ${snap.activeCrisis.title}: ${snap.activeCrisis.description}`
        );
        for (let i = 0; i < 3; i++) {
          const ch = snap.activeCrisis.choices[i];
          if (ch) {
            const affordable =
              !ch.cost ||
              (Object.keys(ch.cost) as Array<keyof HorizonResourceInventory>).every(
                (k) => (snap.resources[k] ?? 0) >= (ch.cost?.[k] ?? 0)
              );
            const tag = affordable ? '[CHOOSE]' : '[NEED MATS]';
            this.choiceLabels[i].set(`${ch.label} — ${ch.summary} ${tag}`);
            this.choiceVisible[i].set(true);
          } else {
            this.choiceVisible[i].set(false);
          }
        }
      } else {
        this.showCrisis.set(false);
        this.choiceVisible.forEach((b) => b.set(false));
      }

      if ((snap.phase === 'VICTORY' || snap.phase === 'GAME_OVER') && snap.ending) {
        this.showEnding.set(true);
        this.endingLine.set(
          `[${snap.ending.tier}] ${snap.ending.title}: ${snap.ending.summary} (Day ${snap.day}, Crises Resolved: ${snap.crisesResolvedCount})`
        );
      } else {
        this.showEnding.set(false);
      }
    };

    this.connectNetworkBroadcastEvent(AfterlightSnapshotNetworkEvent, applySnapshot);
    this.connectLocalBroadcastEvent(AfterlightSnapshotLocalEvent, applySnapshot);

    const handleTabOpen = (payload: { targetPlayerId?: string; tab: HorizonUiTab; hint?: string }) => {
      try {
        const w = this.world as {
          getLocalPlayer?: () => hz.Player | null;
          getServerPlayer?: () => hz.Player | null;
        };
        const localPlayer = w?.getLocalPlayer?.();
        const serverPlayer = w?.getServerPlayer?.();
        const isServerCtx = Boolean(
          serverPlayer && localPlayer && String(localPlayer.id) === String(serverPlayer.id)
        );
        if (!isServerCtx && payload.targetPlayerId && localPlayer && localPlayer.id !== undefined) {
          if (String(localPlayer.id) !== payload.targetPlayerId) return;
        }
      } catch {
        // Safe fallback if localPlayer lookup is unavailable
      }
      this.switchTab(payload.tab);
      if (payload.hint) this.statusLine.set(payload.hint);
    };
    this.connectNetworkBroadcastEvent(AfterlightOpenTabNetworkEvent, handleTabOpen);
    this.connectLocalBroadcastEvent(AfterlightOpenTabLocalEvent, handleTabOpen);

    // Request authoritative snapshot if UI mounts after OnPlayerEnterWorld
    try {
      const w = this.world as {
        getLocalPlayer?: () => hz.Player | null;
        getServerPlayer?: () => hz.Player | null;
      };
      const localPlayer = w?.getLocalPlayer?.();
      const serverPlayer = w?.getServerPlayer?.();
      const isServerCtx = Boolean(
        serverPlayer && localPlayer && String(localPlayer.id) === String(serverPlayer.id)
      );
      if (!isServerCtx && localPlayer) {
        this.sendNetworkBroadcastEvent(AfterlightRequestSyncEvent, { player: localPlayer });
      }
    } catch {
      // Safe fallback in server or test context
    }
  }

  private switchTab(tab: HorizonUiTab) {
    this.currentTab = tab;
    this.tabPanelBindings.camp.set(tab === 'camp');
    this.tabPanelBindings.craft.set(tab === 'craft');
    this.tabPanelBindings.build.set(tab === 'build');
    this.tabPanelBindings.tech.set(tab === 'tech');
    this.tabButtonLabels.camp.set(tab === 'camp' ? '[Camp]' : 'Camp');
    this.tabButtonLabels.craft.set(tab === 'craft' ? '[Craft]' : 'Craft');
    this.tabButtonLabels.build.set(tab === 'build' ? '[Build]' : 'Build');
    this.tabButtonLabels.tech.set(tab === 'tech' ? '[Tech]' : 'Tech');
    const labels: Record<HorizonUiTab, string> = {
      camp: 'Camp · Gather & Crew',
      craft: 'Craft · Resource Conversion',
      build: 'Build · 7 Structures',
      tech: 'Tech · 8 Innovations',
    };
    this.tabTitleText.set(labels[tab]);
  }

  private actionButton(
    label: string | ui.Binding<string>,
    bgColor: string,
    onClick: (player: hz.Player) => void,
    textColor = '#FFFFFF',
    fullWidth = false
  ): ui.UINode {
    return ui.Pressable({
      onClick,
      style: {
        width: fullWidth ? '100%' : undefined,
        backgroundColor: bgColor,
        borderRadius: 10,
        paddingVertical: 10,
        paddingHorizontal: 12,
        marginRight: fullWidth ? 0 : 6,
        marginBottom: 6,
        minHeight: 44,
        justifyContent: 'center',
      },
      children: [
        ui.Text({
          text: label,
          style: { color: textColor, fontSize: 13, fontWeight: 'bold' },
        }),
      ],
    });
  }

  initializeUI(): ui.UINode {
    return ui.View({
      style: {
        width: '100%',
        paddingTop: 28,
        paddingBottom: 22,
        paddingLeft: 14,
        paddingRight: 14,
        backgroundColor: 'rgba(15, 23, 20, 0.92)',
        borderRadius: 16,
      },
      children: [
        // Top Compact Mobile HUD
        ui.Text({ text: this.headerLine, style: { color: '#FDE68A', fontSize: 15, fontWeight: 'bold' } }),
        ui.Text({ text: this.vitalsLine, style: { color: '#F5F5F4', fontSize: 13, marginTop: 3 } }),
        ui.Text({ text: this.resourcesLine, style: { color: '#A7F3D0', fontSize: 12, marginTop: 3 } }),
        ui.Text({ text: this.craftedLine, style: { color: '#D6D3D1', fontSize: 12, marginTop: 2 } }),
        ui.Text({ text: this.alertsLine, style: { color: '#FCD34D', fontSize: 12, fontWeight: 'bold', marginTop: 3 } }),
        ui.Text({ text: this.objectiveLine, style: { color: '#FBBF24', fontSize: 12, marginTop: 3 } }),
        ui.Text({ text: this.statusLine, style: { color: '#E7E5E4', fontSize: 12, marginTop: 3 } }),

        // Conditional Tutorial Banner (Skip + Replay supported)
        ui.UINode.if(
          this.showTutorial,
          ui.View({
            style: { backgroundColor: '#1B2E24', padding: 8, borderRadius: 10, marginTop: 6 },
            children: [
              ui.Text({ text: this.tutorialLine, style: { color: '#FDE68A', fontSize: 12 } }),
              this.actionButton('Skip Tutorial', '#293D33', (player) =>
                this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                  player,
                  action: 'dismissTutorial',
                })
              ),
            ],
          })
        ),

        // Conditional Pause, Difficulty, Mute & Tutorial Replay Overlay
        ui.UINode.if(
          this.showPaused,
          ui.View({
            style: { backgroundColor: '#1E2924', padding: 10, borderRadius: 12, marginTop: 8 },
            children: [
              ui.Text({
                text: 'Expedition Paused — Resume, Mute, Replay Tutorial, or Start Difficulty',
                style: { color: '#FDE68A', fontSize: 13, fontWeight: 'bold' },
              }),
              ui.View({
                style: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
                children: [
                  this.actionButton(
                    'Resume',
                    '#10B981',
                    (player) =>
                      this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                        player,
                        action: 'togglePause',
                      }),
                    '#0F172A'
                  ),
                  this.actionButton('Replay Tutorial', '#1F3A2E', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                      player,
                      action: 'replayTutorial',
                    })
                  ),
                  this.actionButton(this.muteLabel, '#334155', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                      player,
                      action: 'toggleMute',
                    })
                  ),
                  this.actionButton('New: Solarpunk', '#253B31', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightRestartEvent, {
                      player,
                      difficulty: 'relaxed',
                    })
                  ),
                  this.actionButton('New: Frontier', '#253B31', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightRestartEvent, {
                      player,
                      difficulty: 'standard',
                    })
                  ),
                  this.actionButton('New: Hardship', '#7F1D1D', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightRestartEvent, {
                      player,
                      difficulty: 'hardship',
                    })
                  ),
                ],
              }),
            ],
          })
        ),

        // Conditional Crisis Overlay with Reactive Choice Labels
        ui.UINode.if(
          this.showCrisis,
          ui.View({
            style: { backgroundColor: '#3B1E1A', padding: 10, borderRadius: 12, marginTop: 8 },
            children: [
              ui.Text({ text: this.crisisLine, style: { color: '#FEE2E2', fontSize: 13, fontWeight: 'bold' } }),
              ui.View({
                style: { flexDirection: 'column', marginTop: 8 },
                children: [0, 1, 2].map((idx) =>
                  ui.UINode.if(
                    this.choiceVisible[idx],
                    this.actionButton(this.choiceLabels[idx], '#D97706', (player) => {
                      const choice = this.latestSnapshot?.activeCrisis?.choices[idx];
                      if (choice) {
                        this.sendNetworkBroadcastEvent(AfterlightCrisisChoiceEvent, {
                          player,
                          choiceId: choice.id,
                        });
                      }
                    })
                  )
                ),
              }),
            ],
          })
        ),

        // Conditional Ending Overlay
        ui.UINode.if(
          this.showEnding,
          ui.View({
            style: { backgroundColor: '#1D3327', padding: 12, borderRadius: 12, marginTop: 8 },
            children: [
              ui.Text({ text: this.endingLine, style: { color: '#FDE68A', fontSize: 14, fontWeight: 'bold' } }),
              this.actionButton(
                'Play Again (Clean Restart)',
                '#F59E0B',
                (player) => this.sendNetworkBroadcastEvent(AfterlightRestartEvent, { player }),
                '#0F172A'
              ),
            ],
          })
        ),

        // 4-Tab Thumb Switcher
        ui.View({
          style: { flexDirection: 'row', marginTop: 8, justifyContent: 'space-between' },
          children: [
            this.actionButton(this.tabButtonLabels.camp, '#1F2F28', () => this.switchTab('camp')),
            this.actionButton(this.tabButtonLabels.craft, '#1F2F28', () => this.switchTab('craft')),
            this.actionButton(this.tabButtonLabels.build, '#1F2F28', () => this.switchTab('build')),
            this.actionButton(this.tabButtonLabels.tech, '#1F2F28', () => this.switchTab('tech')),
          ],
        }),
        ui.Text({ text: this.tabTitleText, style: { color: '#FCD34D', fontSize: 13, fontWeight: 'bold', marginTop: 4 } }),

        // Tab: Camp (Gather, Crew, Medicine, Scout)
        ui.UINode.if(
          this.tabPanelBindings.camp,
          ui.ScrollView({
            style: { maxHeight: 220, marginTop: 6 },
            children: [
              ui.View({
                style: { flexDirection: 'row', flexWrap: 'wrap' },
                children: [
                  this.actionButton('Gather Food (1AP)', '#1E3A2A', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player, nodeId: 'orchard' })
                  ),
                  this.actionButton('Gather Water (1AP)', '#173A4A', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player, nodeId: 'river' })
                  ),
                  this.actionButton('Gather Wood (1AP)', '#1E3A2A', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player, nodeId: 'timber' })
                  ),
                  this.actionButton('Mine Stone (1AP)', '#374151', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player, nodeId: 'quarry' })
                  ),
                  this.actionButton('Salvage Metal (1AP)', '#7C2D12', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player, nodeId: 'ruins' })
                  ),
                  this.actionButton('Scout Valley (1AP)', '#92400E', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player, action: 'scout' })
                  ),
                  this.actionButton('Use Medicine', '#047857', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, { player, action: 'useMedicine' })
                  ),
                ],
              }),
              ui.Text({ text: this.workersLine, style: { color: '#D6D3D1', fontSize: 12, marginTop: 4 } }),
              ui.View({
                style: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
                children: (['forager', 'lumberjack', 'crafter', 'medic'] as HorizonWorkerRole[]).flatMap((role) => [
                  this.actionButton(`+ ${role}`, '#253B31', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightAssignWorkerEvent, { player, role, delta: 1 })
                  ),
                  this.actionButton(`- ${role}`, '#1C2822', (player) =>
                    this.sendNetworkBroadcastEvent(AfterlightAssignWorkerEvent, { player, role, delta: -1 })
                  ),
                ]),
              }),
            ],
          })
        ),

        // Tab: Craft (All 5 recipes with full-width reactive rows)
        ui.UINode.if(
          this.tabPanelBindings.craft,
          ui.ScrollView({
            style: { maxHeight: 220, marginTop: 6 },
            children: [
              ui.View({
                style: { flexDirection: 'column' },
                children: HORIZON_CRAFT_RECIPES.map((r) =>
                  this.actionButton(
                    this.craftLabels[r.id],
                    '#23382E',
                    (player) =>
                      this.sendNetworkBroadcastEvent(AfterlightCraftEvent, { player, recipeId: r.id }),
                    '#FFFFFF',
                    true
                  )
                ),
              }),
            ],
          })
        ),

        // Tab: Build (All 7 buildings with full-width reactive rows)
        ui.UINode.if(
          this.tabPanelBindings.build,
          ui.ScrollView({
            style: { maxHeight: 220, marginTop: 6 },
            children: [
              ui.Text({ text: this.activeBuildingLine, style: { color: '#A7F3D0', fontSize: 12, marginBottom: 6 } }),
              ui.View({
                style: { flexDirection: 'column' },
                children: (Object.keys(HORIZON_BUILDINGS) as HorizonBuildingKey[]).map((bKey) =>
                  this.actionButton(
                    this.buildLabels[bKey],
                    bKey === 'beacon' ? '#B45309' : '#065F46',
                    (player) =>
                      this.sendNetworkBroadcastEvent(AfterlightBuildEvent, {
                        player,
                        building: bKey,
                        inspectOnly: false,
                      }),
                    '#FFFFFF',
                    true
                  )
                ),
              }),
            ],
          })
        ),

        // Tab: Tech (All 8 technologies with full-width reactive rows)
        ui.UINode.if(
          this.tabPanelBindings.tech,
          ui.ScrollView({
            style: { maxHeight: 220, marginTop: 6 },
            children: [
              ui.View({
                style: { flexDirection: 'column' },
                children: HORIZON_TECHNOLOGIES.map((t) =>
                  this.actionButton(
                    this.techLabels[t.id],
                    '#1E3A5F',
                    (player) =>
                      this.sendNetworkBroadcastEvent(AfterlightResearchEvent, {
                        player,
                        techId: t.id,
                      }),
                    '#FFFFFF',
                    true
                  )
                ),
              }),
            ],
          })
        ),

        // Persistent Bottom Thumb Bar: Advance Day, Mute, Pause, Restart
        ui.View({
          style: { flexDirection: 'row', marginTop: 8, justifyContent: 'space-between', flexWrap: 'wrap' },
          children: [
            this.actionButton(
              'Advance Day',
              '#F59E0B',
              (player) =>
                this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                  player,
                  action: 'advanceDay',
                }),
              '#0F172A'
            ),
            this.actionButton(this.muteLabel, '#334155', (player) =>
              this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                player,
                action: 'toggleMute',
              })
            ),
            this.actionButton('Pause', '#292524', (player) =>
              this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
                player,
                action: 'togglePause',
              })
            ),
            this.actionButton('Restart', '#7F1D1D', (player) =>
              this.sendNetworkBroadcastEvent(AfterlightRestartEvent, { player })
            ),
          ],
        }),
      ],
    });
  }
}

ui.UIComponent.register(AfterlightMobileUI);
