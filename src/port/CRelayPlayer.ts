// CRelayPlayer.js — element functions of the static array CRelayPlayer[1000] at 0x4c3c58 (0x80 each, no vtable),
// batch B_442432. Strict port of: sub_442930, sub_442a90.
//
// _layouts.json lists CRelayPlayer with size 0x80 and NO fields (_globals.md 0x4c3c58, Q6: element layout out of
// scope). The only field touched here is +0x74, accessed as a full dword (mov dword ptr [eax+0x74], 0 /
// mov eax, dword ptr [eax+0x74]); it is named nodeState (+0x74) per _conventions.md §1 (spec gap reported).
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>

// CRelayPlayer has no vtable; its member functions are methods of this class. zeroInit(obj, 'CRelayPlayer') gives an object its prototype.
export class CRelayPlayer {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_442930 at 0x442930
    // Element ctor: sub_442b26 calls sub_46b8e8(0x4c3c58, 0x80, 0x3e8, sub_442930) (_globals.md line 2177).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442937: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x74; returns this. */
    initPoolEntry(): any {
        this.nodeState = 0;
        return this;
    }

    // Original: sub_4429e0 at 0x4429e0
    // thiscall on CRelayPlayer, ret 4: if state +0x74 is 0, attach to CRelayGame s0 and set state 1.
    /** If free, binds the entry to a CRelayGame transfer object and sets state 1. */
    attachToTransfer(transfer: any) {
      if ((this.nodeState | 0) === 0) {
        this.session = transfer;
        this.ackedTurn = -1;
        this.sentOffset = 0;
        this.nodeState = 1;
      }
      return; // eax not set: original returns caller's stale eax (s0 when the branch ran)
    }

    // Original: sub_442a90 at 0x442a90
    // Returns the dword at +0x74 (sub_4428f0 0x44290f loops i < 0x3e8 and picks the first element returning 0).
    /** Returns the entry state dword at +0x74 (0 = free). */
    getState() {
        return this.nodeState | 0;
    }
}

