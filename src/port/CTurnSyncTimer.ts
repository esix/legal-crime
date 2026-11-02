// The world's per-period timer, created for every game (single player too), not only network games. Each period
// (game hour) it sends the local turn acknowledgement once, ends the local turn when the sync interval times out,
// reads received commands, and then either starts the next period, checking the victory conditions, or deletes
// one entry of the world's delete queue (WORLD_LIST.DELETE_QUEUE). Extends CGameObject.
// Original: vtable 0x488cbc, size 0x20.
// <imports>
import { int16, int8 } from "../runtime/mem.ts";
import { queryCommStatus } from "./app.ts";
import { CGameObject, CTurnAckControl, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { readTickCount, roundUpToNextPeriod } from "./gameTime.ts";
import { KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CWorld } from "./classes.ts";

/** Timer event codes of CTurnSyncTimer. */
export const TURN_SYNC_EVENT = {
    /** Read a received command and return whether the game is still running (CWorld schedules it at start). */
    RECEIVE_COMMAND: 1,
    /** The per-period update. */
    PERIOD: 2,
} as const;

// vtable 0x488cbc
export class CTurnSyncTimer extends CGameObject {
    declare world: CWorld;              // set by the constructor, never cleared
    declare syncStartTick: number;
    declare isLocalTurnDone: number;    // this period's turn was ended (sync interval timed out, or on a server comm)
                                        // (a separate flag from CWorld.isLocalTurnDone)
    declare hasSentTurnAck: number;     // this period's CTurnAckControl was issued
    declare lastSyncPhase: number;

    // Original: sub_436fa7 at 0x436fa7
    // Starts the first sync period.
    onAddedToWorld() {
      const timeRef = this.world.getGameTimeValue();
      const periodTime = roundUpToNextPeriod(timeRef);
      this.syncStartTick = readTickCount() | 0;
      this.isLocalTurnDone = 0;
      this.hasSentTurnAck = 0;
      this.lastSyncPhase = int8(this.world.getSyncPhase());
      return this.world.scheduleEvent(this, TURN_SYNC_EVENT.PERIOD, periodTime);
    }

    // Original: sub_437000 at 0x437000
    // Event handler. PERIOD: per-period update; RECEIVE_COMMAND: read a received command and return the game-over state.
    // Other codes return 0.
    onTimerEvent(eventCode: number) {
      let result = 0;
      const code = int16(eventCode);
      if (code === TURN_SYNC_EVENT.PERIOD) {
        if (this.world.isGameRunning() === 0) {
          this.world.receiveNetworkCommand();
          return 0;
        }
        this.sendTurnAckOnce();
        if (this.isLocalTurnDone === 0) {
          const now = readTickCount();
          const deadline = (this.world.getSyncIntervalMs() + this.syncStartTick) | 0;
          if ((now | 0) > deadline) {
            this.world.markLocalTurnDoneAndBroadcastNext();
            this.isLocalTurnDone = 1;
          }
        }
        // getCommStatus is 0 on the peer-to-peer comm and the send window (2 by default) on a server comm: this means "on
        // a server comm the local turn ends at once".
        if (this.isLocalTurnDone === 0 && (queryCommStatus() & 0xffff) !== 0) {
          this.world.markLocalTurnDoneAndBroadcastNext();
          this.isLocalTurnDone = 1;
        }
        do {
          if ((this.world.getSyncPhase() & 0xff) !== (this.lastSyncPhase & 0xff)) {
            break;
          }
        } while (this.world.receiveNetworkCommand() !== 0);
        if ((this.world.getSyncPhase() & 0xff) !== (this.lastSyncPhase & 0xff) &&
            (this.world.isEpisodeLoadedAndJoined() === 0 || this.isLocalTurnDone !== 0)) {
          this.isLocalTurnDone = 0;
          this.hasSentTurnAck = 0;
          this.lastSyncPhase = int8(this.world.getSyncPhase());
          const timeRef = this.world.getGameTimeValue();
          const periodTime = roundUpToNextPeriod(timeRef);
          this.syncStartTick = readTickCount() | 0;
          // result unused
          this.world.scheduleEvent(this, TURN_SYNC_EVENT.PERIOD, periodTime);
          this.sendTurnAckOnce();
          this.world.checkVictoryConditionsAndEndEpisode();          // result unused
          result = 1;
        } else {
          // Otherwise delete the first entry of the world's delete queue.
          const list = this.world.getCategoryList(WORLD_LIST.DELETE_QUEUE);
          const entry = list.seek(LIST_OP.FIRST, 0);
          if (entry) {
            list.removeCurrent();             // result unused
            if (entry.canBeDeleted() !== 0) {
              crtOperatorDelete(entry);
            }
          }
        }
      } else if (code === TURN_SYNC_EVENT.RECEIVE_COMMAND) {
        this.world.receiveNetworkCommand();            // result unused
        result = this.world.isGameRunning();
      }
      return result;
    }

    // Part of onTimerEvent in the original (two copies).
    /** Issues this period's CTurnAckControl for the local player, unless it was sent already or there is none. */
    sendTurnAckOnce() {
      if (this.hasSentTurnAck === 0 && this.world.getLocalPlayer() !== 0) {
        const ack = new CTurnAckControl();
        const syncPhase = this.world.getSyncPhase();
        const localPlayerNumber = this.world.getLocalPlayerNumber();
        this.world.issueCommand(ack.initTurnAckControl(localPlayerNumber, syncPhase));
        this.hasSentTurnAck = 1;
      }
    }

    // Original: sub_437250 at 0x437250
    getKind() {
      return KIND.TURN_SYNC_TIMER;
    }

    // Original: sub_436f80 at 0x436f80
    /** Constructor (CTurnSyncTimer). */
    initTurnSyncTimer(gameWorld: CWorld): this {
      this.initGameObjectDefault();
      setClass(this, CTurnSyncTimer);
      this.world = gameWorld;
      this.syncStartTick = 0;
      return this;
    }
}
