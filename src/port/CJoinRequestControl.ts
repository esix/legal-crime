// CJoinRequestControl — vtable 0x4762f0, base CControl 0x475ec4, size 0x18, factory id 6
// (ControlsCommands.md §2.9 / §0). Fields: +0x10 int16, +0x14 int32.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x4762f0
export class CJoinRequestControl extends CControl {
    // Original: sub_404808 at 0x404808
    // vtable slot +0x50 (type id). ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs, plain `ret`. Returns al only.
    getFactoryId() {
      return 6;
    }

    // Original: sub_404810 at 0x404810
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x40482d). s0 is never read.
    // The `push eax` @0x404813 only reserves the local [ebp-0x4] (= this spill @0x404814); eax is not a param.
    onTimerEvent(eventCode: any) {
      this.world.addNetworkPlayer(this.sessionId);
      return 1;
    }

    // Original: sub_404830 at 0x404830
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x404859).
    writeToStream(stream: any) {
      // push dword [this+0x10] (int16 field, widened push; stream slot +0x0c writes int16
      //                     — narrow read); ecx = ebx; call [vt+0xc]
      stream.writeInt16(this.unused10);
      // stream writes int32
      return stream.writeInt32(this.sessionId);
    }

    // Original: sub_404860 at 0x404860
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x40488b).
    readFromStream(stream: any) {
      // stream reads int16*
      stream.readInt16(ref(this, 'field_0x10'));
      // stream reads int32*
      return stream.readInt32(ref(this, 'field_0x14'));
    }

    // Original: sub_404890 at 0x404890
    // default ctor (factory id 6, sub_42fee2): ecx = this, plain `ret` (0x4048ba).
    /** Default constructor (CJoinRequestControl). */
    initJoinRequestControlDefault(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CJoinRequestControl);
      this.unused10 = 0;
      this.sessionId = 0;
      return this;
    }

    // Original: sub_4048c0 at 0x4048c0
    // ctor: thiscall (this, b), ret 4 (0x4048e9).
    /** Constructor (CJoinRequestControl). */
    initJoinRequestControlSingle(session: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CJoinRequestControl);
      this.unused10 = 0;
      this.sessionId = session | 0;
      return this;
    }

    // Original: sub_4048f0 at 0x4048f0
    // ctor: thiscall (this, a, b), ret 8 (0x40491b).
    /** Constructor (CJoinRequestControl). */
    initJoinRequestControl(unusedWord: any, session: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CJoinRequestControl);
      this.unused10 = (unusedWord << 16) >> 16;
      this.sessionId = session | 0;
      return this;
    }
}

