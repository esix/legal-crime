// CEmptyLot — vtable 0x47cdb0, base CStaticObject, size 0x44, no own fields (StaticBuildings.md "CEmptyLot").
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { int16, ult } from "../runtime/mem.js";
import { CStaticObject, setClass } from "./classes.ts";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x47cdb0
export class CEmptyLot extends CStaticObject {
    // Original: sub_409430 at 0x409430
    // vtable slot +0x0 (GetKind); no register/stack inputs; plain `ret` (0x409439); Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind() {
      return 3;
    }

    // Original: sub_409440 at 0x409440
    // vtable slot +0x14; no inputs; plain `ret` (0x409449); Q1: vtable-slot target, takes ecx (arg1, unread). Returns the image VA of the cstr "Empty space"
    // (_globals.md 0x476ae4, kind cstr, read-only) — §4: an image pointer is its VA as a number.
    getDescription() {
      return 0x476ae4;
    }

    // Original: sub_409450 at 0x409450
    // vtable slot +0x44; no inputs; plain `ret` (0x409459); Q1: vtable-slot target, takes ecx (arg1, unread). 0x476ae0 is read-only (_globals.md: ptr, file
    // fixup -> 0x476ad8, mutable=false), so it is an image read.
    getSaveTag() {
      return ro_u32(0x476ae0);
    }

    // Original: sub_409460 at 0x409460
    // vtable slot +0x10; thiscall (this, s0, s1), ret 8 (0x40949e); s1 = [ebp+0xc] is never read.
    drawInfoPanel(surface: any, shiftHeld: any) {
      // loop: push ebx
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); its one stack arg (ret 4, 0x437779) = ebx.
      let i = 0;
      do {
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while (ult(i, 6));
      // vt+0x68 targets for the vtables holding this slot (_vtables.json slot 0x10 = sub_409460):
      // CEmptyLot/_G/_I -> sub_420a80 (no inputs, plain `ret` 0x420a89); CEmptyLot_48d30c -> sub_43c490
      // (reads ecx only, plain `ret` 0x43c4a1). Neither reads nor pops the three pushed dwords, so they stay on
      // the stack and become sub_437780's stack args s1..s3 (§7a stack-sharing; sub_437780 is thiscall, ret 0x10).
      // §7a: JS params = _abi.json params; both vt+0x68 targets are (ecx) only, so only the object is passed.
      const spriteId = this.getSpriteId();
      // call sub_437780 (its eax is returned: 0x409499..0x40949e
      // only pop esi/ebx/ebp)
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1); // pushes: 0x409491 (eax), 0x409483, 0x40947e, 0x40947c
    }

    // Original: sub_420a70 at 0x420a70
    // vtable slot +0x64; no inputs; plain `ret` (0x420a79); Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize() {
      return 1;
    }

    // Original: sub_420a80 at 0x420a80
    // vtable slot +0x68 (sprite index); no inputs; plain `ret` (0x420a89). Full eax is written.
    // Q1: vtable-slot target, takes ecx (arg1, unread).
    getSpriteId() {
      return 0xc1f;
    }

    // Original: sub_420940 at 0x420940
    // ctor: thiscall (this, s0 = world, s1 = packedPos), ret 8 (0x42095d).
    /** Constructor (CEmptyLot). */
    initEmptyLot(world: CWorld, packedPos: number): any {
      // CStaticObject ctor, ret 8
      this.initStaticObject(world, packedPos);
      setClass(this, CEmptyLot);
      return this;
    }

    // Original: sub_430280 at 0x430280
    // deserialise ctor (fastcall, ecx = this), plain `ret` (0x430297).
    /** Default constructor (CEmptyLot). */
    initEmptyLotDefault(): any {
      this.initStaticObjectDefault();                       // CStaticObject default ctor
      setClass(this, CEmptyLot);
      return this;
    }
}

