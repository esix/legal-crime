// Multiplayer turn synchronisation timer: each period it sends the local turn acknowledgement, relays received
// commands, and ends the local turn when the sync interval times out. Extends CGameObject.
// Original: vtable 0x488cbc, size 0x20.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { queryCommStatus } from "./app.ts";
import { CGameObject, CTurnAckControl, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { readTickCount, roundUpToNextPeriod } from "./gameTime.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x488cbc
export class CTurnSyncTimer extends CGameObject {
    declare world: CWorld;              // set by the constructor, never cleared
    declare syncStartTick: number;
    declare isSyncTimedOut: number;
    declare hasLocalNotice: number;
    declare lastSyncPhase: number;

    // Original: sub_436fa7 at 0x436fa7
    // Starts the first sync period.
    onAddedToWorld() {
      const timeRef = this.world.getGameTimeValue();
      // result unused
      const periodTime = roundUpToNextPeriod(timeRef);
      this.syncStartTick = readTickCount() | 0;
      this.isSyncTimedOut = 0;
      this.hasLocalNotice = 0;
      this.lastSyncPhase = (this.world.getSyncPhase() << 24) >> 24;
      return this.world.scheduleEvent(this, 2, periodTime);
    }

    // Original: sub_437000 at 0x437000
    // Event handler. Code 2: per-period update; code 1: relay a command and return the game-over state.
    // Other codes return 0.
    onTimerEvent(eventCode: number) {
      let res = 0;
      const code = int16(eventCode);
      if (code === 2) {
        if (this.world.isGameRunning() === 0) {
          this.world.receiveRelayedCommand();
          return 0;
        }
        if (this.hasLocalNotice === 0 && this.world.getLocalPlayer() !== 0) {
          const ack = new CTurnAckControl();
          const syncPhase = this.world.getSyncPhase();
          const localPlayerNumber = this.world.getLocalPlayerNumber();
          this.world.issueCommand(ack.initTurnAckControl(localPlayerNumber, syncPhase));
          this.hasLocalNotice = 1;
        }
        if (this.isSyncTimedOut === 0) {
          const now = readTickCount();
          const deadline = (this.world.getSyncIntervalMs() + this.syncStartTick) | 0;
          if ((now | 0) > deadline) {
            this.world.markLocalTurnDoneAndBroadcastNext();
            this.isSyncTimedOut = 1;
          }
        }
        if (this.isSyncTimedOut === 0 && (queryCommStatus() & 0xffff) !== 0) {
          this.world.markLocalTurnDoneAndBroadcastNext();
          this.isSyncTimedOut = 1;
        }
        do {
          if ((this.world.getSyncPhase() & 0xff) !== (this.lastSyncPhase & 0xff)) {
            break;
          }
        } while (this.world.receiveRelayedCommand() !== 0);
        if ((this.world.getSyncPhase() & 0xff) !== (this.lastSyncPhase & 0xff) &&
            (this.world.isEpisodeLoadedAndJoined() === 0 || this.isSyncTimedOut !== 0)) {
          this.isSyncTimedOut = 0;
          this.hasLocalNotice = 0;
          this.lastSyncPhase = (this.world.getSyncPhase() << 24) >> 24;
          const timeRef = this.world.getGameTimeValue();
          // result unused
          const periodTime = roundUpToNextPeriod(timeRef);
          this.syncStartTick = readTickCount() | 0;
          // result unused
          this.world.scheduleEvent(this, 2, periodTime);
          if (this.hasLocalNotice === 0 && this.world.getLocalPlayer() !== 0) {
            const ack = new CTurnAckControl();
            const syncPhase = this.world.getSyncPhase();
            const localPlayerNumber = this.world.getLocalPlayerNumber();
            this.world.issueCommand(ack.initTurnAckControl(localPlayerNumber, syncPhase));
            this.hasLocalNotice = 1;
          }
          this.world.checkVictoryConditionsAndEndEpisode();          // result unused
          res = 1;
        } else {
          // Otherwise delete the first entry of category list 0xf.
          const list = this.world.getCategoryList(0xf);
          const entry = list.seek(4, 0);
          if (entry) {
            list.removeCurrent();             // result unused
            if (entry.canBeDeleted() !== 0) {
              crtOperatorDelete(entry);
            }
          }
        }
      } else if (code === 1) {
        this.world.receiveRelayedCommand();            // result unused
        res = this.world.isGameRunning();
      }
      return res;
    }

    // Original: sub_437250 at 0x437250
    getKind() {
      return 8;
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
