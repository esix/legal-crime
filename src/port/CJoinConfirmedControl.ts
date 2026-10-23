// CJoinConfirmedControl — vtable 0x485964, base CAssignPlayerNumberControl 0x47635c, size 0x18, factory id 0x13
// (ControlsCommands.md §2.11). No own fields: +0x10 int32, +0x14 int16 inherited from CAssignPlayerNumberControl.
// <imports>
import { uint16 } from "../runtime/mem.js";
import { CAssignPlayerNumberControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x485964
export class CJoinConfirmedControl extends CAssignPlayerNumberControl {
    // Original: sub_404a10 at 0x404a10
    // vtable slot +0x50 (type id). No stack inputs; ecx is not read but is the first param (vtable-slot
    // target, _conventions.md §7a Q1). Returns al only.
    getFactoryId() {
      return 0x13;
    }

    // Original: sub_404a17 at 0x404a17
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x404a53). s0 is never read.
    // [ebp-4] = &this->+0x08; the world pointer is re-loaded from it before every call.
    onTimerEvent(eventCode: any) {
      // returns ax only
      const localPlayer = this.world.getLocalPlayerNumber();
      if (uint16(localPlayer) === uint16(this.playerNumber)) {
        const localSession = this.world.getLocalSessionId();
        if ((localSession | 0) === (this.sessionId | 0)) {
          this.world.markLocalPlayerJoined();
        }
      }
      return 1;
    }

    // Original: sub_4302a0 at 0x4302a0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4302b7).
    /** Default constructor (CJoinConfirmedControl). */
    initJoinConfirmedControlDefault(): any {
      this.initAssignPlayerNumberControlDefault();                       // CAssignPlayerNumberControl default ctor
      setClass(this, CJoinConfirmedControl);
      return this;
    }

    // Original: sub_43c340 at 0x43c340
    // ctor: thiscall (this, a, b), ret 8 (0x43c35d). Both stack slots are forwarded unchanged.
    /** Constructor (CJoinConfirmedControl). */
    initJoinConfirmedControl(newSessionId: any, newPlayerNumber: any): any {
      this.initAssignPlayerNumberControl(newSessionId, newPlayerNumber);           // CAssignPlayerNumberControl ctor(a, b)
      setClass(this, CJoinConfirmedControl);
      return this;
    }
}

