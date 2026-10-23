// CLocalPlayerDeadCondition — vtable 0x491424, base CVictoryCondition (0x491370), size 0x4 (docs/specs/structs/Network.md
// §CLocalPlayerDeadCondition; _layouts.json "CLocalPlayerDeadCondition"). Built by the episode loader sub_4670a5
// (operator new(0x4) @0x4677cb -> sub_4640f0). No fields beyond the vtable.
// Slots +0x0 sub_464106, +0x4 sub_464140, +0x8 sub_4635e0.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x491424
export class CLocalPlayerDeadCondition extends CVictoryCondition {
    // Original: sub_464106 at 0x464106
    // Vtable slot +0x0 (0x491424). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = world.
    // Returns 1 unless world+0x162 (sub_43c184) is non-NULL and its vt[+0x54]() != 0, in which case 0.
    isEpisodeEndMet(world: CWorld) {
      const localPlayer = world.getLocalPlayer();
      let alive = 0;
      if (localPlayer !== 0) {
        if (localPlayer.isAlive() !== 0) {
          alive = 1;
        }
      }
      // and eax, 1  -> (eax == 0) ? 1 : 0
      return (alive) < 1 ? 1 : 0;
    }

    // Original: sub_464140 at 0x464140
    // Vtable slot +0x4 (0x491424). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = object.
    // Returns 1 if s0->vt[+0x54]() != 0, else 0.
    isVictoryFor(player: any) {
      const alive = player.isAlive();
      // inc eax  -> (eax == 0) ? 0 : 1
      return (alive >>> 0) < 1 ? 0 : 1;
    }

    // Original: sub_4640f0 at 0x4640f0
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Constructor (CLocalPlayerDeadCondition). */
    initLocalPlayerDeadCondition(): any {
      this.initVictoryCondition();                                  // preserves ecx, edx
      setClass(this, CLocalPlayerDeadCondition);
      return this;
    }
}
