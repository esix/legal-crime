// CTurnAckControl — vtable 0x476218, base CControl 0x475ec4, size 0x14, factory id 4
// (ControlsCommands.md §2.7 / §0). Fields: +0x10 int16, +0x12 int8.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x476218
export class CTurnAckControl extends CControl {
    // Original: sub_404680 at 0x404680
    // vtable slot +0x50 (type id). No stack inputs, plain `ret`. ecx is not read but is the first param
    // (vtable-slot target, _conventions.md §7a Q1). Returns al only.
    getFactoryId() {
      return 4;
    }

    // Original: sub_404687 at 0x404687
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x4046a2). s0 is never read.
    onTimerEvent(eventCode: number) {
      // push dword [ebx+0x12] (int8 field, widened push reading +0x12..+0x15, 2 bytes past the
      //           0x14-byte object; sub_43b3e1 reads only byte [ebp+0xc] @0x43b3f8 — narrow read)
      // int16 field, widened push; sub_43b3e1 never reads [ebp+0x8]
      this.world.acknowledgeSyncPhase(this.senderPlayerNumber, this.syncPhase);
      return 1;
    }

    // Original: sub_4046a5 at 0x4046a5
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x4046ce).
    // The `push eax` @0x4046a8 only reserves the local [ebp-0x4] (= this spill @0x4046aa); eax is not a param.
    writeToStream(stream: any) {
      // push dword [this+0x10] (int16 field, widened push; stream slot +0x0c writes int16
      //                     — ControlsCommands.md "Write side"); ecx = ebx; call [vt+0xc]
      stream.writeInt16(this.senderPlayerNumber);
      // push dword [this+0x12] (int8 field, widened push reading 2 bytes past the object end;
      //                     stream slot +0x08 reads only `movsx byte [ebp+8]` @0x405407 — decision X1); call [vt+0x8]
      return stream.writeInt8(this.syncPhase); // 0x4046ca..0x4046ce: no eax write
    }

    // Original: sub_4046d1 at 0x4046d1
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x4046fc).
    readFromStream(stream: any) {
      // stream reads int16*
      stream.readInt16(ref(this, 'field_0x10'));
      // stream reads int8*
      return stream.readInt8(ref(this, 'field_0x12'));
    }

    // Original: sub_404700 at 0x404700
    // default ctor (factory id 4, sub_42fea2): ecx = this, plain `ret` (0x404727).
    /** Default constructor (CTurnAckControl). */
    initTurnAckControlDefault(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CTurnAckControl);
      this.senderPlayerNumber = 0;
      this.syncPhase = 0;
      return this;
    }

    // Original: sub_404728 at 0x404728
    // ctor: thiscall (this, a, b), ret 8 (0x404753).
    /** Constructor (CTurnAckControl). */
    initTurnAckControl(playerNum: number, phase: number): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CTurnAckControl);
      this.senderPlayerNumber = (playerNum << 16) >> 16;
      this.syncPhase = (phase << 24) >> 24;
      return this;
    }
}

