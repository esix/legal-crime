// CTurnBeginControl — vtable 0x476284, base CControl 0x475ec4, size 0x14, factory id 5
// (ControlsCommands.md §2.8 / §0). Fields: +0x10 int8.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, randomBelow, setClass } from "./classes.ts";
// </imports>

// vtable 0x476284
export class CTurnBeginControl extends CControl {
    // Original: sub_404756 at 0x404756
    // vtable slot +0x50 (type id). No stack inputs, plain `ret`. Returns al only. ecx is not read, but as a
    // vtable-slot target it takes ecx first (_conventions.md §7a Q1; _abi.json vslot_ecx_added).
    getFactoryId() {
      return 5;
    }

    // Original: sub_404760 at 0x404760
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x404785). s0 is never read.
    onTimerEvent(eventCode: number) {
      // call sub_43b187 (ret 4). sub_43b187 never reads ecx
      // (0x43b187..0x43b199: rand() % (movsx word [ebp+8])), so the world pointer is not one of its params.
      // Its result (eax) is discarded.
      randomBelow(0x7fff);
      // push dword [ebx+0x10] (int8 field, widened push; sub_43b460 reads byte [ebp+8]
      //                     @0x43b46b — narrow read); ecx = [ebx+0x8] (world); call sub_43b460 (ret 4)
      this.world.beginLockstepTurn(this.lockstepTurn);
      return 1;
    }

    // Original: sub_404788 at 0x404788
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x4047a0).
    // The `push eax` @0x40478b only reserves the local [ebp-0x4] (= this spill); eax is not a param.
    writeToStream(stream: any) {
      // push dword [this+0x10] (int8 field, widened push; stream slot +0x08 reads
      //                     `movsx byte [ebp+8]` @0x405407 — decision X1); ecx = [ebp+0x8]; call [vt+0x8]
      return stream.writeInt8(this.lockstepTurn);
    }

    // Original: sub_4047a3 at 0x4047a3
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x4047bc).
    readFromStream(stream: any) {
      // stream reads int8*
      return stream.readInt8(ref(this, 'field_0x10'));
    }

    // Original: sub_4047c0 at 0x4047c0
    // default ctor (factory id 5, sub_42fec2): ecx = this, plain `ret` (0x4047e1).
    /** Default constructor (CTurnBeginControl). */
    initTurnBeginControlDefault(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CTurnBeginControl);
      this.lockstepTurn = 0;
      return this;
    }

    // Original: sub_4047e2 at 0x4047e2
    // ctor: thiscall (this, a), ret 4 (0x404805).
    /** Constructor (CTurnBeginControl). */
    initTurnBeginControl(turn: number): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CTurnBeginControl);
      this.lockstepTurn = (turn << 24) >> 24;
      return this;
    }
}

