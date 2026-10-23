// CTurnSyncTimer — vtable 0x488cbc, base CGameObject (0x475f9c), size 0x20 (Players.md §4; _layouts.json
// "CTurnSyncTimer"). Fields: +0x8 CWorld* (inherited), +0x10 int32 GetTickCount stamp, +0x14 int32 timeout flag,
// +0x18 int32 "local-player notice created" flag, +0x1c int8 snapshot of CWorld byte +0x1a6 (sub_414ba0).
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
    // vtable slot +0x24 (on add-to-world). __thiscall: ecx = this (0x436fae: mov ebx, ecx), no stack slots (plain ret
    // @0x436ffd). Returns sub_43af10's eax (0x436ff4 is the last call; eax is untouched until ret).
    onAddedToWorld() {
      const periodTime = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const gameTime = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      // stays on the stack for sub_429870, _abi.md §8 0x436fc7
      // ([ebp-0x4] = &this->world (+0x8), only dereferenced below)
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
    // vtable slot +0x2c (event handler). __thiscall: ecx = this (0x437009: mov ebx, ecx), s0 = event code read as a
    // signed word (0x437012: movsx eax, word ptr [ebp+0x8]); ret 4 (@0x437234 / 0x437247).
    // Code 2: per-tick update; code 1: sub_43b354 then return sub_43b340. Other codes return 0.
    onTimerEvent(eventCode: number) {
      let res = 0;
      const code = int16(eventCode);
      if (code === 2) {
        if (this.world.isGameOver() === 0) {
          this.world.receiveRelayedCommand();
          return 0;
        }
        if (this.hasLocalNotice === 0 && this.world.getLocalPlayer() !== 0) {
          let esi = new CTurnAckControl();
          const push_6c = this.world.getSyncPhase();
          // ax-only; callee reads a word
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
          const periodTime = new CPtr(); // [ebp-0x14] stack CPtr (decision X2 / X3)
          const gameTime = new CPtr(); // [ebp-0x10] stack CPtr (decision X2 / X3)
          this.isSyncTimedOut = 0;
          // = &this->hasLocalNotice (+0x18)
          this.hasLocalNotice = 0;
          this.lastSyncPhase = (this.world.getSyncPhase() << 24) >> 24;
          // stays on the stack for sub_429870, _abi.md §8 0x437158
          const timeRef = this.world.copyGameTimeTo(gameTime);
          // result unused
          timeRef.roundUpToNextPeriod(periodTime);
          this.syncStartTick = readTickCount() | 0;
          // call sub_43af10 (ret 0xc); result unused
          this.world.scheduleEvent(this, 2, periodTime.value);
          // this->hasLocalNotice (+0x18)
          if (this.hasLocalNotice === 0 && this.world.getLocalPlayer() !== 0) {
            let esi = new CTurnAckControl();
            const push_a5 = this.world.getSyncPhase();
            // ax-only; callee reads a word
            const push_b0 = this.world.getLocalPlayerNumber();
            esi = esi.initTurnAckControl(push_b0, push_a5);
            this.world.issueCommand(esi);
            this.hasLocalNotice = 1;
          }
          this.world.checkVictoryConditionsAndEndEpisode();          // result unused
          res = 1;
        } else {
          // call sub_43aef0 (ret 4: pops only the
          // 0xf). The dwords 4 and 0 stay on the stack and are the stack args of [edx] (_abi.md §8 0x4371f3).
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
        res = this.world.isGameOver();
      }
      return res;
    }

    // Original: sub_437250 at 0x437250
    // vtable slot +0x00 (GetKind). ecx unread (Q1: vtable-slot targets take ecx); plain ret @0x437259.
    getKind() {
      return 8;
    }

    // Original: sub_436f80 at 0x436f80
    // ctor. __thiscall: ecx = this (0x436f84: mov ebx, ecx), s0 = CWorld* (ret 4 @0x436fa4). Returns this.
    /** Constructor (CTurnSyncTimer). */
    initTurnSyncTimer(gameWorld: CWorld): any {
      this.initGameObjectDefault();                        // CGameObject base ctor
      setClass(this, CTurnSyncTimer);
      this.world = gameWorld;
      this.syncStartTick = 0;
      return this;
    }
}
