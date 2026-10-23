// CAssignPlayerNumberControl — vtable 0x47635c, base CControl 0x475ec4, size 0x18, factory id 7
// (ControlsCommands.md §2.10 / §0). Fields: +0x10 int32, +0x14 int16.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x47635c
export class CAssignPlayerNumberControl extends CControl {
    // Original: sub_404927 at 0x404927
    // vtable slot +0x50 (type id). No register/stack inputs (ecx not read), plain `ret` (0x40492d). Returns al only.
    // Vtable-slot target: takes ecx first although the body never reads it.
    getFactoryId() {
      return 7;
    }

    // Original: sub_404930 at 0x404930
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x40494b). s0 is never read.
    onTimerEvent(eventCode: any) {
      // push dword [ebx+0x14] (int16 field, widened push; sub_43b5b0 reads word [ebp+0xc] @0x43b5c9
      //           — narrow read)
      this.world.assignLocalPlayerNumber(this.sessionId, this.playerNumber);
      return 1;
    }

    // Original: sub_404950 at 0x404950
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x404979).
    writeToStream(stream: any) {
      // stream writes int32
      stream.writeInt32(this.sessionId);
      // push dword [this+0x14] (int16 field, widened push; stream slot +0x0c writes int16
      //                     — narrow read); ecx = ebx; call [vt+0xc]
      return stream.writeInt16(this.playerNumber);
    }

    // Original: sub_404980 at 0x404980
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x4049ab).
    readFromStream(stream: any) {
      // stream reads int32*
      stream.readInt32(ref(this, 'field_0x10'));
      // stream reads int16*
      return stream.readInt16(ref(this, 'field_0x14'));
    }

    // Original: sub_4049b0 at 0x4049b0
    // default ctor (factory id 7, sub_42ff02): ecx = this, plain `ret` (0x4049da).
    /** Default constructor (CAssignPlayerNumberControl). */
    initAssignPlayerNumberControlDefault(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CAssignPlayerNumberControl);
      this.sessionId = 0;
      this.playerNumber = 0;
      return this;
    }

    // Original: sub_4049e0 at 0x4049e0
    // ctor: thiscall (this, a, b), ret 8 (0x404a0b).
    /** Constructor (CAssignPlayerNumberControl). */
    initAssignPlayerNumberControl(newSessionId: any, newPlayerNumber: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CAssignPlayerNumberControl);
      this.sessionId = newSessionId | 0;
      this.playerNumber = (newPlayerNumber << 16) >> 16;
      return this;
    }
}

