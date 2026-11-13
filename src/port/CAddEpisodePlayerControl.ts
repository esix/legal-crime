// Control that creates a player from an episode file (extends CAddPlayerControl): makes a remote, local or AI
// player, optionally with a starting hotel HQ and two characters, and applies the AI difficulty.
// Original: vtable 0x47613c, size 0x80.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { isNetPlayerDemo } from "./app.ts";
import { CAddPlayerControl, CPlayerEliminatedCondition, setClass } from "./classes.ts";
// </imports>
import type { CAIPlayer, CPlayer } from "./classes.ts";

export class CAddEpisodePlayerControl extends CAddPlayerControl {
    spawnsStartingHq = 0;   // +0x78
    aiDifficulty = 0;       // +0x7c int16
    episodeFileId = 0;      // +0x7e int16

    // Original: sub_404390 at 0x404390
    /** Constructor (CAddEpisodePlayerControl). */
    initAddEpisodePlayerControl(id: number, kind: number, name: string, startsWithHq: number, aiLevel: number, episodeId: number): this {
        this.initAddPlayerControl(id, kind, name);
        setClass(this, CAddEpisodePlayerControl);
        this.spawnsStartingHq = startsWithHq | 0;
        this.aiDifficulty = int16(aiLevel);
        this.episodeFileId = int16(episodeId);
        return this;
    }

    // Original: sub_4043d0 at 0x4043d0
    /**
     * Execute.
     *
     * The event code is never read.
     */
    onTimerEvent(eventCode: number) {
        const startPos = this.world.pickFreeStartPosition();
        if (startPos === null) {
            return 1;
        }
        const localNum = this.world.getLocalPlayerNumber();
        // A createdPlayerKind that is not a PLAYER_KIND (which would leave player stale in the original) cannot occur:
        // this class is only constructed by the episode loader, which passes kind 0 or 1, and each instance is
        // executed right away, so createdPlayerKind still holds the ctor value here. The 0 it would return is never
        // observed.
        const player = this.createPlayerObject(localNum === this.createdPlayerId);
        const newPlayer = player as CPlayer;   // never 0, see above
        // the id is read as a 16-bit value down the call chain
        const isDemo = isNetPlayerDemo(this.createdPlayerId);
        if (isDemo) {
            this.world.scheduleDemoTimeout(newPlayer);
        }
        newPlayer.setName(this.createdPlayerName);
        // the original pushes a dword at +0x7e, 2 bytes past the 0x80-byte object; setEpisodeId reads only the low word
        newPlayer.setEpisodeId(this.episodeFileId);
        const difficulty = this.aiDifficulty;
        if (difficulty > 0) {
            // CAIPlayer.applyDifficulty reads only the low word.
            // Original bug: the CPlayer and CLocalPlayer vtables have 72 slots (last +0x11c), so this slot (+0x160)
            // lies past them and the original faults on this call; JS faults too (the method is undefined).
            // CLocalPlayer never gets here: aiDifficulty and createdPlayerKind come from the same .epi word (kind 0 iff
            // it is 0), so difficulty > 0 implies kind 1. CPlayer gets here only if the local player number !=
            // createdPlayerId for an .epi PLAYER line with a positive second number; whether that occurs depends on the
            // local player number at load time, i.e. on the network role.
            (newPlayer as CAIPlayer).applyDifficulty(difficulty);
        }
        if (this.spawnsStartingHq !== 0) {
            this.createStartingHqAndUnits(startPos, newPlayer);
        } else {
            newPlayer.setRacketEconomyEnabled(0);
            const condition = new CPlayerEliminatedCondition().initPlayerEliminatedCondition(newPlayer);
            this.world.addVictoryCondition(condition);
        }
        return 1;
    }
}
