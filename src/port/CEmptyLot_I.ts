// CEmptyLot_I — vtable 0x47d514, base CEmptyLot, size 0x44, no fields (StaticBuildings.md "CEmptyLot_I"; cell 'I').
// <imports>
import { CEmptyLot, setClass } from "./classes.ts";
// </imports>

// vtable 0x47d514
export class CEmptyLot_I extends CEmptyLot {
    // Original: sub_420c80 at 0x420c80
    // vtable slot +0x15c; ret 4 (0x420c89): one stack slot s0 = arg2, never read. ecx (arg1) not read.
    canBeEnteredBy(mobile: any): any {
      return 1;                               // 0x420c83: mov eax, 0x1
    }

    // Original: sub_420bd0 at 0x420bd0
    // ctor: thiscall (this, s0, s1), ret 8 (0x420bed).
    /** Constructor (CEmptyLot_I). */
    initEmptyLotI(world: any, packedPos: any): any {
      // 0x420bd4..0x420bde: ebx = ecx; push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_420940 (CEmptyLot ctor)
      this.initEmptyLot(world, packedPos);
      setClass(this, CEmptyLot_I);                // 0x420be3: mov dword [ebx], 0x47d514
      return this;                            // 0x420be9: mov eax, ebx
    }
}
