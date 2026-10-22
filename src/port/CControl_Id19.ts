// CControl_Id19 — vtable 0x485964, base CControl_Id07 0x47635c, size 0x18, factory id 0x13
// (ControlsCommands.md §2.11). No own fields: +0x10 int32, +0x14 int16 inherited from CControl_Id07.
// <imports>
import { lo16u } from "../runtime/mem.js";
import { CControl_Id07, setClass } from "./classes.ts";
// </imports>

// vtable 0x485964
export class CControl_Id19 extends CControl_Id07 {
    // Original: sub_404a10 at 0x404a10
    // vtable slot +0x50 (type id). No stack inputs; ecx is not read but is the first param (vtable-slot
    // target, _conventions.md §7a Q1). Returns al only.
    getFactoryId(): any {
      return 0x13;
    }

    // Original: sub_404a17 at 0x404a17
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x404a53). s0 is never read.
    // [ebp-4] = &this->+0x08; the world pointer is re-loaded from it before every call.
    onTimerEvent(eventCode: any): any {
      // returns ax only
      const localPlayer = this.world.getLocalPlayerNumber();
      if (lo16u(localPlayer) === lo16u(this.playerNumber)) {
        const localSession = this.world.getLocalSessionId();
        if ((localSession | 0) === (this.sessionId | 0)) {
          this.world.markLocalPlayerJoined();
        }
      }
      return 1;
    }

    // Original: sub_4302a0 at 0x4302a0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4302b7).
    /** Default constructor (CControl_Id19). */
    initControlId19Default(): any {
      this.initControlId07Default();                       // CControl_Id07 default ctor
      setClass(this, CControl_Id19);
      return this;
    }

    // Original: sub_43c340 at 0x43c340
    // ctor: thiscall (this, a, b), ret 8 (0x43c35d). Both stack slots are forwarded unchanged.
    /** Constructor (CControl_Id19). */
    initControlId19(newSessionId: any, newPlayerNumber: any): any {
      this.initControlId07(newSessionId, newPlayerNumber);           // CControl_Id07 ctor(a, b)
      setClass(this, CControl_Id19);
      return this;
    }
}

