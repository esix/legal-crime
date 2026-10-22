// CEmptyLot — vtable 0x47cdb0, base CStaticObject, size 0x44, no own fields (StaticBuildings.md "CEmptyLot").
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { i16, ult } from "../runtime/mem.js";
import { sub_437780 } from "./C437693.js";
import { CStaticObject, setClass } from "./classes.ts";
import { sub_437760 } from "./free_433b20.js";
// </imports>

// vtable 0x47cdb0
export class CEmptyLot extends CStaticObject {
    // Port of sub_409430 — PseudoC-result/sub_409430.c; ghidra fcn.00409430.c (absent); disasm 0x409430
    // vtable slot +0x0 (GetKind); no register/stack inputs; plain `ret` (0x409439); Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind(): any {
      return 3;                               // 0x409433: mov eax, 0x3
    }

    // Port of sub_409440 — PseudoC-result/sub_409440.c; ghidra fcn.00409440.c (absent); disasm 0x409440
    // vtable slot +0x14; no inputs; plain `ret` (0x409449); Q1: vtable-slot target, takes ecx (arg1, unread). Returns the image VA of the cstr "Empty space"
    // (_globals.md 0x476ae4, kind cstr, read-only) — §4: an image pointer is its VA as a number.
    getDescription(): any {
      return 0x476ae4;                        // 0x409443: mov eax, 0x476ae4
    }

    // Port of sub_409450 — PseudoC-result/sub_409450.c; ghidra fcn.00409450.c (absent); disasm 0x409450
    // vtable slot +0x44; no inputs; plain `ret` (0x409459); Q1: vtable-slot target, takes ecx (arg1, unread). 0x476ae0 is read-only (_globals.md: ptr, file
    // fixup -> 0x476ad8, mutable=false), so it is an image read.
    getSaveTag(): any {
      return ro_u32(0x476ae0);                // 0x409453: mov eax, dword ptr [0x476ae0]
    }

    // Port of sub_409460 — PseudoC-result/sub_409460.c; ghidra fcn.00409460.c (absent); disasm 0x409460
    // vtable slot +0x10; thiscall (this, s0, s1), ret 8 (0x40949e); s1 = [ebp+0xc] is never read.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // 0x409466: mov [ebp-4], ecx (this)
      // 0x40946c..0x40947a: xor ebx, ebx; loop: push ebx; ecx = esi; call sub_437760; inc ebx; cmp ebx, 6; jb 0x40946e
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); its one stack arg (ret 4, 0x437779) = ebx.
      let ebx: any = 0;                            // 0x40946c: xor ebx, ebx
      do {
        sub_437760(ebx);                      // 0x40946e..0x409471
        ebx = (ebx + 1) | 0;                  // 0x409476: inc ebx
      } while (ult(ebx, 6));                  // 0x409477..0x40947a: cmp ebx, 6; jb (bottom-tested)
      // 0x40947c..0x40948d: push -1; push 0x1e8; push 0x113; ecx = [ebp-4]; eax = [ecx]; call [eax+0x68].
      // vt+0x68 targets for the vtables holding this slot (_vtables.json slot 0x10 = sub_409460):
      // CEmptyLot/_G/_I -> sub_420a80 (no inputs, plain `ret` 0x420a89); CEmptyLot_48d30c -> sub_43c490
      // (reads ecx only, plain `ret` 0x43c4a1). Neither reads nor pops the three pushed dwords, so they stay on
      // the stack and become sub_437780's stack args s1..s3 (§7a stack-sharing; sub_437780 is thiscall, ret 0x10).
      // §7a: JS params = _abi.json params; both vt+0x68 targets are (ecx) only, so only the object is passed.
      const eax = this.getSpriteId();
      // 0x409490..0x409494: cwde; push eax; ecx = esi; call sub_437780 (its eax is returned: 0x409499..0x40949e
      // only pop esi/ebx/ebp)
      return sub_437780(surface, i16(eax), 0x113, 0x1e8, -1); // pushes: 0x409491 (eax), 0x409483, 0x40947e, 0x40947c
    }

    // Port of sub_420a70 — PseudoC-result/sub_420a70.c; ghidra fcn.00420a70.c (absent); disasm 0x420a70
    // vtable slot +0x64; no inputs; plain `ret` (0x420a79); Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize(): any {
      return 1;                               // 0x420a73: mov eax, 0x1
    }

    // Port of sub_420a80 — PseudoC-result/sub_420a80.c; ghidra fcn.00420a80.c (absent); disasm 0x420a80
    // vtable slot +0x68 (sprite index); no inputs; plain `ret` (0x420a89). Full eax is written.
    // Q1: vtable-slot target, takes ecx (arg1, unread).
    getSpriteId(): any {
      return 0xc1f;                           // 0x420a83: mov eax, 0xc1f
    }

    // Port of sub_420940 — PseudoC-result/sub_420940.c; ghidra fcn.00420940.c; disasm 0x420940
    // ctor: thiscall (this, s0 = world, s1 = packedPos), ret 8 (0x42095d).
    /** Constructor (CEmptyLot). */
    initEmptyLot(world: any, packedPos: any): any {
      // 0x420944..0x42094e: ebx = ecx; push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_4027e0 (CStaticObject ctor, ret 8)
      this.initStaticObject(world, packedPos);
      setClass(this, CEmptyLot);                // 0x420953: mov dword [ebx], 0x47cdb0
      return this;                            // 0x420959: mov eax, ebx
    }

    // Port of sub_430280 — PseudoC-result/sub_430280.c; ghidra fcn.00430280.c; disasm 0x430280
    // deserialise ctor (fastcall, ecx = this), plain `ret` (0x430297).
    /** Default constructor (CEmptyLot). */
    initEmptyLotDefault(): any {
      this.initStaticObjectDefault();                       // 0x430284..0x430288: ebx = ecx; ecx = ebx; call sub_430220 (CStaticObject default ctor)
      setClass(this, CEmptyLot);                // 0x43028d: mov dword [ebx], 0x47cdb0
      return this;                            // 0x430293: mov eax, ebx
    }
}

