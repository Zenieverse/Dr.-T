import * as hz from 'horizon/core';
import { HORIZON_BUILDINGS, HORIZON_NODE_YIELDS } from './AfterlightSimulation';
import {
  AfterlightBuildEvent,
  AfterlightGatherEvent,
  AfterlightUtilityActionEvent,
  HorizonUiTab,
} from './AfterlightWorldManager';
import { HorizonBuildingKey } from './AfterlightTypes';

export class AfterlightResourceNodeTrigger extends hz.Component<
  typeof AfterlightResourceNodeTrigger
> {
  static propsDefinition = {
    nodeId: { type: hz.PropTypes.String, default: 'orchard' },
    audioFeedbackEntity: { type: hz.PropTypes.Entity },
    particleFeedbackEntity: { type: hz.PropTypes.Entity },
  };

  start() {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      (player: hz.Player) => {
        const raw = this.props.nodeId;
        const nodeId = (
          raw in HORIZON_NODE_YIELDS ? raw : 'orchard'
        ) as keyof typeof HORIZON_NODE_YIELDS;
        this.sendNetworkBroadcastEvent(AfterlightGatherEvent, { player, nodeId });
        try {
          this.props.audioFeedbackEntity?.as(hz.AudioGizmo)?.play();
          this.props.particleFeedbackEntity?.as(hz.ParticleGizmo)?.play();
        } catch {
          // Optional trigger feedback gizmos
        }
      }
    );
  }
}

export class AfterlightBuildingPadTrigger extends hz.Component<
  typeof AfterlightBuildingPadTrigger
> {
  static propsDefinition = {
    buildingId: { type: hz.PropTypes.String, default: 'shelter' },
    inspectOnly: { type: hz.PropTypes.Boolean, default: true },
  };

  start() {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      (player: hz.Player) => {
        const raw = this.props.buildingId;
        const building = (raw in HORIZON_BUILDINGS ? raw : 'shelter') as HorizonBuildingKey;
        this.sendNetworkBroadcastEvent(AfterlightBuildEvent, {
          player,
          building,
          inspectOnly: this.props.inspectOnly,
        });
      }
    );
  }
}

export class AfterlightStationTrigger extends hz.Component<typeof AfterlightStationTrigger> {
  static propsDefinition = {
    targetTab: { type: hz.PropTypes.String, default: 'tech' },
    audioFeedbackEntity: { type: hz.PropTypes.Entity },
    particleFeedbackEntity: { type: hz.PropTypes.Entity },
  };

  start() {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      (player: hz.Player) => {
        const raw = this.props.targetTab;
        const tab: HorizonUiTab =
          raw === 'craft' || raw === 'build' || raw === 'tech' ? raw : 'camp';
        this.sendNetworkBroadcastEvent(AfterlightUtilityActionEvent, {
          player,
          action: 'openTab',
          tab,
        });
        try {
          this.props.audioFeedbackEntity?.as(hz.AudioGizmo)?.play();
          this.props.particleFeedbackEntity?.as(hz.ParticleGizmo)?.play();
        } catch {
          // Optional trigger feedback gizmos
        }
      }
    );
  }
}

hz.Component.register(AfterlightResourceNodeTrigger);
hz.Component.register(AfterlightBuildingPadTrigger);
hz.Component.register(AfterlightStationTrigger);
