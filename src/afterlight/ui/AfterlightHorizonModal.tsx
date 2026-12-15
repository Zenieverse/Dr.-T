import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';

interface AfterlightHorizonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HORIZON_WORLD_SNIPPET = `import * as hz from 'horizon/core';

export class AfterlightWorldManager extends hz.Component<typeof AfterlightWorldManager> {
  static propsDefinition = {
    startingFood: { type: hz.PropTypes.Number, default: 18 },
    startingWater: { type: hz.PropTypes.Number, default: 20 },
    startingWood: { type: hz.PropTypes.Number, default: 16 },
    beaconGoalLevel: { type: hz.PropTypes.Number, default: 3 },
  };

  private day = 1;
  private beaconLevel = 0;

  start() {
    this.connectNetworkBroadcastEvent(
      new hz.NetworkEvent<{ player: hz.Player; resource: string; amount: number }>('AfterlightGather'),
      (payload) => this.handleGather(payload.resource, payload.amount)
    );
  }

  private handleGather(resource: string, amount: number) {
    // Full Horizon Worlds TypeScript implementation stored in horizon-worlds/afterlight/
    this.sendLocalBroadcastEvent(new hz.LocalEvent('AfterlightHUDRefresh'), { day: this.day, resource, amount });
  }
}`;

export const AfterlightHorizonModal: React.FC<AfterlightHorizonModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(HORIZON_WORLD_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="horizon-pack-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#151F1B] border border-white/15 text-stone-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 id="horizon-pack-title" className="text-lg font-semibold text-amber-100">
              Meta Horizon Studio Export Pack
            </h2>
            <p className="text-xs text-stone-400">
              horizon-worlds/afterlight/ · TypeScript v2 Components for Meta Horizon Worlds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 text-stone-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-sm text-stone-300">
          <p className="leading-relaxed">
            For the Meta Horizon Creator Competition: Game Build 2026 submission, the complete
            Horizon Worlds TypeScript architecture is included in the repository under{' '}
            <code className="font-mono text-amber-300">horizon-worlds/afterlight/</code> along with
            the step-by-step publishing guide in{' '}
            <code className="font-mono text-amber-300">docs/AFTERLIGHT_META_HORIZON_GUIDE.md</code>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#1C2A24] border border-white/10">
              <div className="font-semibold text-stone-100">AfterlightSimulation.ts</div>
              <div className="text-stone-400 mt-1">
                Zero-DOM simulation core: 5 resources, 5 crafts, 7 buildings, 8 techs, 4 crew roles, crises, and 3 endings.
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#1C2A24] border border-white/10">
              <div className="font-semibold text-stone-100">AfterlightWorldManager.ts</div>
              <div className="text-stone-400 mt-1">
                Horizon Core controller with persistentStorage PPV saving, AudioGizmos, ParticleGizmos, and valley visibility progression.
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#1C2A24] border border-white/10">
              <div className="font-semibold text-stone-100">AfterlightMobileUI.ts</div>
              <div className="text-stone-400 mt-1">
                Horizon Custom UI (`hz.ui.UIComponent`) mobile thumb-zone HUD, tabs, crisis overlay, and campaign ending screen.
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#1C2A24] border border-white/10">
              <div className="font-semibold text-stone-100">AfterlightInteractables.ts & Types</div>
              <div className="text-stone-400 mt-1">
                Trigger gizmo components for the 5 valley resource areas and 7 inspectable building pads.
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1411] border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 text-xs text-stone-400">
              <span className="font-mono">AfterlightWorldManager.ts (preview)</span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-stone-100 font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-3 text-[11px] font-mono text-emerald-200/90 overflow-x-auto leading-relaxed">
              {HORIZON_WORLD_SNIPPET}
            </pre>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
