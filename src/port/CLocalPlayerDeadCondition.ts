// Episode victory condition met when the local player is dead; extends CVictoryCondition, no fields of its own. Not
// a VCOND type: world/episodeFile.ts adds it to every episode.
// Original: vtable 0x491424, size 0x4.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x491424
export class CLocalPlayerDeadCondition extends CVictoryCondition {
    // Original: sub_464106 at 0x464106
    /** Returns 1 unless the world has a local player who is still alive. */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
      const localPlayer = world.getLocalPlayer();
      let alive = false;
      if (localPlayer !== 0) {
        if (localPlayer.isAlive() !== 0) {
          alive = true;
        }
      }
      return !alive ? 1 : 0;
    }

    // Original: sub_464140 at 0x464140
    /** Returns 1 if the player is alive, else 0. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
      const alive = (player as CPlayer).isAlive();
      return alive !== 0 ? 1 : 0;           // CPlayer.alive is 0 or 1
    }

    // Original: sub_4640f0 at 0x4640f0
    /** Constructor (CLocalPlayerDeadCondition). */
    initLocalPlayerDeadCondition(): this {
      this.initVictoryCondition();
      setClass(this, CLocalPlayerDeadCondition);
      return this;
    }
}
