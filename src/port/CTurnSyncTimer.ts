// Multiplayer turn synchronisation timer: each period it sends the local turn acknowledgement, relays received
// commands, and ends the local turn when the sync interval times out. Extends CGameObject.
// Original: vtable 0x488cbc, size 0x20.
// <imports>
import { int16 } from "../runtime/mem.js";
import { queryCommStatus } from "./app.js";
import { CGameObject, CPtr, CTurnAckControl, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x488cbc
export class CTurnSyncTimer extends CGameObject {
    // Original: sub_436fa7 at 0x436fa7
    // Starts the first sync period.
    onAddedToWorld() {
      const periodTime = new CPtr();
      const gameTime = new CPtr();
      const timeRef = this.world.copyGameTimeTo(gameTime);
      // result unused
      timeRef.roundUpToNextPeriod(periodTime);
      this.syncStartTick = readTickCount() | 0;
      this.isSyncTimedOut = 0;
      this.hasLocalNotice = 0;
      this.lastSyncPhase = (this.world.getSyncPhase() << 24) >> 24;
      return this.world.scheduleEvent(this, 2, periodTime.value);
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
          let esi = new CTurnAckControl();
          const push_6c = this.world.getSyncPhase();
          const push_77 = this.world.getLocalPlayerNumber();
          esi = esi.initTurnAckControl(push_77, push_6c);
          this.world.issueCommand(esi);
          this.hasLocalNotice = 1;
        }
        if (this.isSyncTimedOut === 0) {
          const push_9e = readTickCount();
          const deadline = (this.world.getSyncIntervalMs() + this.syncStartTick) | 0;
          if ((push_9e | 0) > deadline) {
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
          const periodTime = new CPtr();
          const gameTime = new CPtr();
          this.isSyncTimedOut = 0;
          this.hasLocalNotice = 0;
          this.lastSyncPhase = (this.world.getSyncPhase() << 24) >> 24;
          const timeRef = this.world.copyGameTimeTo(gameTime);
          // result unused
          timeRef.roundUpToNextPeriod(periodTime);
          this.syncStartTick = readTickCount() | 0;
          // result unused
          this.world.scheduleEvent(this, 2, periodTime.value);
          if (this.hasLocalNotice === 0 && this.world.getLocalPlayer() !== 0) {
            let esi = new CTurnAckControl();
            const push_a5 = this.world.getSyncPhase();
            const push_b0 = this.world.getLocalPlayerNumber();
            esi = esi.initTurnAckControl(push_b0, push_a5);
            this.world.issueCommand(esi);
            this.hasLocalNotice = 1;
          }
          this.world.checkVictoryConditionsAndEndEpisode();          // result unused
          res = 1;
        } else {
          // Otherwise delete the first entry of category list 0xf.
          const esi = this.world.getCategoryList(0xf);
          const entry = esi.seek(4, 0);
          if (entry) {
            esi.removeCurrent();             // result unused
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
    initTurnSyncTimer(gameWorld: CWorld): any {
      this.initGameObjectDefault();
      setClass(this, CTurnSyncTimer);
      this.world = gameWorld;
      this.syncStartTick = 0;
      return this;
    }
}
