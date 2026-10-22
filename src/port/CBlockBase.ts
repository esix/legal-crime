// CBlockBase — vtable 0x47caa8, base CStaticObject, size 0x64 (StaticBuildings.md "CBlockBase").
// Own fields: field_0x44 (i32: lo16 = min x, hi16 = max x), field_0x48 (i32: lo16 = min y, hi16 = max y),
// field_0x4c = embedded CObList_Block (vtable 0x47ca98, CList at +0x4), field_0x60 = embedded CPtr { field_0x0 }.
// Strict port of: sub_41fba0, sub_41fc15, sub_41fd70, sub_41fda0, sub_41fe20, sub_41fe80, sub_41fef0,
// sub_41ff60, sub_420112, sub_420150, sub_420960, sub_420970, sub_420980, sub_420990, sub_4209a0,
// sub_4209c0, sub_4209d0, sub_4209f0, sub_420a00, sub_420b30.
// Faithful port; see docs/specs/structs/_conventions.md.
// Helper (not an original function): the two dwords of a double stored with `fstp qword [ebp-0x38]`
// and reloaded as `mov edx,[ebp-0x34]; mov eax,[ebp-0x38]` (returns [lo, hi]).
// <imports>
import { ro_f64 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { lo16s } from "../runtime/mem.js";
import { fromDouble, mul, toDouble } from "../runtime/x87.js";
import { sub_41f2b0 } from "./CList.js";
import { sub_402cb0, sub_403430, sub_4208f0, sub_420a90 } from "./CPtr.js";
import { CObList_Block, CStaticObject, setClass, sub_4027e0, sub_420ab0, sub_428cf0, sub_42a150, sub_43b187 } from "./classes.ts";
import { sub_469ecf, sub_46a378, sub_46c675, sub_46c68a } from "./crt.js";
import { sub_402cd0 } from "./free_402000.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_420b10, sub_420b20 } from "./free_41bf1c.js";
// </imports>

const qwordView = new DataView(new ArrayBuffer(8));
function qwordHalves(x: any) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getUint32(0, true) >>> 0, qwordView.getUint32(4, true) >>> 0];
}

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    // Port of sub_41fba0 — PseudoC-result/sub_41fba0.c; ghidra fcn.0041fba0.c (absent); disasm 0x41fba0
    // vtable slot +0x24 (0x47caa8 / 0x47cf28). __thiscall (ecx = this), plain `ret` (0x41fc14), no stack slots.
    onAddedToWorld(): any {
      const var_18 = zeroInit({}, 'CPtr');    // [ebp-0x18] stack CPtr (decision X2 / X3)
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr
      const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr
      const eax_1 = sub_402cd0();             // 0x41fba9: call sub_402cd0
      // 0x41fbae..0x41fbb7: push eax; lea eax,[ebx+8]; ecx = [eax] (world, not read per _abi.json); [ebp-4] = &this+8;
      // call sub_43b187 (ret 4, consumes the pushed eax)
      const eax_2 = sub_43b187(eax_1);
      // 0x41fbbc: cwde (sign-extend ax); 0x41fbbd..0x41fbc1: push eax; lea ecx,[ebp-0x14]; call sub_402cb0 (ret 4)
      // 0x41fbc6: push dword [eax] (stays as sub_402d20's 2nd cdecl slot)
      const s1 = sub_402cb0(var_14, lo16s(eax_2)).field_0x0;
      // 0x41fbc8..0x41fbd1: lea eax,[ebp-0x18]; push eax; ecx = [[ebp-4]] (world); call sub_43c150 (ret 4)
      // 0x41fbd6: push dword [eax]
      const s0 = this.field_0x8.copyGameTimeTo(var_18).field_0x0;
      const eax_3 = sub_402d20(s0, s1);       // 0x41fbd8..0x41fbdd: call sub_402d20; add esp, 8
      // 0x41fbe0..0x41fbe9: push eax; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); push dword [eax]
      const s2 = sub_402cb0(var_10, eax_3).field_0x0;
      // 0x41fbeb..0x41fbf3: push 1; push ebx; ecx = world; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 1, s2);
      // 0x41fbf8..0x41fc02: push 0; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4); push dword [eax]
      const s1b = sub_402cb0(var_c, 0).field_0x0;
      // 0x41fc04..0x41fc0b: lea eax,[ebp-8]; push eax; lea ecx,[ebx+0x60]; call sub_420a90 (ret 8)
      return sub_420a90(this.field_0x60, var_8, s1b);   // 0x41fc10..0x41fc14: eax = its result; ret
    }

    // Port of sub_41fc15 — PseudoC-result/sub_41fc15.c; ghidra fcn.0041fc15.c (absent); disasm 0x41fc15
    // vtable slot +0x178. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fd6c): s0 = object (esi).
    /** Registers the building owner's money collector, spawning a type-7 unit from HQ if absent. */
    ensureCollectorFor(building: any): any {
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr
      let eax: any = building.getOwner();        // 0x41fc23..0x41fc27: ecx = esi; call [vt+0x78]
      if (eax === 0) {                        // 0x41fc2a..0x41fc2c: test eax, eax; je 0x41fd66
        return eax;                           // 0x41fd66..0x41fd6c: eax = 0
      }
      eax = building.getOwner();            // 0x41fc32..0x41fc36: call [vt+0x78]
      eax = this.findHeadquartersOfOwner(eax);             // 0x41fc39..0x41fc3c: push eax; ecx = ebx; call sub_41fef0 (ret 4)
      if (eax === 0) {                        // 0x41fc41..0x41fc43: test eax, eax; je 0x41fd66
        return eax;                           // 0x41fd66..0x41fd6c: eax = 0
      }
      let edi: any = building.getOwner();        // 0x41fc49..0x41fc50: call [vt+0x78]; mov edi, eax
      eax = edi.getObjectId();             // 0x41fc52..0x41fc56: ecx = edi; call [vt+0x8]
      const var_20 = lo16s(eax);              // 0x41fc59: mov word [ebp-0x20], ax
      const var_8 = this.field_0x4c;           // 0x41fc5e..0x41fc63: lea ecx,[ebx+0x4c]; [ebp-8] = ecx
      // 0x41fc5d: push eax (whole eax); 0x41fc66: call [vt+0xc] (CObList_Block contains, ret 4)
      eax = var_8.containsObjectId(eax);
      if (eax !== 0) {                        // 0x41fc69..0x41fc6b: test eax, eax; jne 0x41fd66
        return eax;                           // 0x41fd66..0x41fd6c: eax = contains result
      }
      edi = sub_46a378(0x18);                 // 0x41fc71..0x41fc7b: push 0x18; call operator new; add esp, 4; mov edi, eax
      if (edi) {                              // 0x41fc7d..0x41fc7f: test edi, edi; je 0x41fc8a
        zeroInit(edi, 'CRefItem_47cf20');     // decision X2 (ctor sub_420ab0, vtable 0x47cf20)
        edi = sub_420ab0(edi);                // 0x41fc81..0x41fc88: ecx = edi; call sub_420ab0; mov edi, eax
      }
      let var_1c: any = sub_46a378(0xfc);          // 0x41fc8a..0x41fc99: push 0xfc; call operator new; add esp, 4; [ebp-0x1c] = eax
      if (var_1c) {                           // 0x41fc97/0x41fc9c: test eax, eax; je 0x41fccf
        zeroInit(var_1c, 'CCharacter');       // decision X2 (ctor sub_42a150, vtable 0x485320)
        const s3 = building.getOwner();     // 0x41fc9e..0x41fca5: call [vt+0x78]; push eax (sub_42a150 4th slot)
        // 0x41fca6: push 7 (sub_42a150 3rd slot)
        const eax_a = building.getOwner();  // 0x41fca8..0x41fcac: call [vt+0x78]
        const eax_b = this.findHeadquartersOfOwner(eax_a); // 0x41fcaf..0x41fcb2: push eax; ecx = ebx; call sub_41fef0 (ret 4)
        // 0x41fcb7..0x41fcbb: push eax; ecx = [ebx+8] (world); call sub_43b955 (ret 4)
        const eax_c = this.field_0x8.findFreeRoadCellNearObject(eax_b);
        // 0x41fcc0..0x41fcc7: push eax; push dword [ebx+8]; ecx = [ebp-0x1c]; call sub_42a150 (ret 0x10)
        var_1c = sub_42a150(var_1c, this.field_0x8, eax_c, 7, s3);   // 0x41fccc: [ebp-0x1c] = eax
      }
      // 0x41fccf..0x41fcda: push [ebp-0x1c]; lea ecx,[ebx+8]; [ebp-4] = ecx; ecx = [ecx] (world); call sub_43a990
      this.field_0x8.registerObject(var_1c);
      let var_18: any = sub_46a378(0x70);          // 0x41fcdf..0x41fceb: push 0x70; call operator new; add esp, 4; [ebp-0x18] = eax
      if (var_18) {                           // 0x41fce9/0x41fcee: test eax, eax; je 0x41fd03
        zeroInit(var_18, 'CCommand_483dc0');  // decision X2 (ctor sub_428cf0 stores vtable 0x483dc0 at 0x428d1d)
        // 0x41fcf0..0x41fcfb: push [ebp-0x1c]; push ebx; push dword [[ebp-4]] (world); ecx = eax; call sub_428cf0 (ret 0xc)
        var_18 = sub_428cf0(var_18, this.field_0x8, this, var_1c);    // 0x41fd00: [ebp-0x18] = eax
      }
      // 0x41fd03..0x41fd0c: lea ecx,[ebp-0x14]; push ecx; ecx = world; call sub_43c150 (ret 4); 0x41fd11: push dword [eax]
      const s2 = this.field_0x8.copyGameTimeTo(var_14).field_0x0;
      // 0x41fd13..0x41fd1d: push 1; push [ebp-0x18]; ecx = world; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(var_18, 1, s2);
      // 0x41fd22..0x41fd26: cx = word [ebp-0x20]; mov word [edi+0x8], cx
      // (X9: if operator new(0x18) returned NULL the original writes through NULL here)
      edi.field_0x8 = var_20;
      eax = var_1c.getObjectId();       // 0x41fd2a..0x41fd2f: ecx = [ebp-0x1c]; call [vt+0x8]
      edi.field_0xa = lo16s(eax);             // 0x41fd32: mov word [edi+0xa], ax
      edi.field_0xc = 1;                      // 0x41fd36: mov dword [edi+0xc], 1
      edi.field_0x14 = 0;                     // 0x41fd3d: mov word [edi+0x14], 0
      // 0x41fd43..0x41fd4d: push 0; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); push dword [eax]
      const s1 = sub_402cb0(var_10, 0).field_0x0;
      // 0x41fd4f..0x41fd56: lea ecx,[ebp-0xc]; push ecx; lea ecx,[edi+0x10]; call sub_420a90 (ret 8)
      sub_420a90(edi.field_0x10, var_c, s1);
      // 0x41fd5b..0x41fd63: push edi; push 8; ecx = [ebp-8] (this+0x4c); call [vt+0x4] (CObList_Block insert, ret 8)
      return var_8.insert(8, edi);   // 0x41fd66..0x41fd6c: eax = its result; ret 4
    }

    // Port of sub_41fd70 — PseudoC-result/sub_41fd70.c; ghidra fcn.0041fd70.c (absent); disasm 0x41fd70
    // vtable slot +0x17c. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fd9b): s0 = object.
    /** Removes the player's collector record from the block's list. */
    removeCollectorEntry(player: any): any {
      let eax: any = player.vt8();       // 0x41fd77..0x41fd7c: ecx = [ebp+8]; call [vt+0x8]
      const var_4 = this.field_0x4c;           // 0x41fd80..0x41fd85: lea ecx,[ebx+0x4c]; [ebp-4] = ecx
      eax = var_4.vtc(eax);    // 0x41fd7f: push eax; 0x41fd88: call [vt+0xc] (contains, ret 4)
      if (eax !== 0) {                        // 0x41fd8b..0x41fd8d: test eax, eax; je 0x41fd97
        eax = var_4.vt8();       // 0x41fd8f..0x41fd94: ecx = [ebp-4]; call [vt+0x8] (remove cursor item)
      }
      return eax;                             // 0x41fd97..0x41fd9b: ret 4
    }

    // Port of sub_41fda0 — PseudoC-result/sub_41fda0.c; ghidra fcn.0041fda0.c (absent); disasm 0x41fda0
    // vtable slot +0x180. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fdec / 0x41fe19): s0 = object (edi).
    /** Marks the collector record inactive and stamps the time, starting its respawn delay. */
    onCollectorLost(collector: any): any {
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr
      const var_4 = this.field_0x4c;        // 0x41fdb3..0x41fdbb: ecx = [ebp-0x10] + 0x4c; [ebp-4] = ecx
      // 0x41fdaf..0x41fdbe: push 0; push 4; call [vt+0x0] (CObList_Block iterate, op 4 = first)
      let ebx: any = var_4.seek(4, 0);   // 0x41fdc0: mov ebx, eax
      if (ebx === 0) {                        // 0x41fdc2..0x41fdc4: test ebx, ebx; je 0x41fde6
        return ebx;                           // 0x41fde6..0x41fdec: eax = 0; ret 4
      }
      const esi = var_4;                      // 0x41fdc6: mov esi, [ebp-4]
      let eax: any;
      for (;;) {
        eax = collector.getObjectId();           // 0x41fdc9..0x41fdcd: ecx = edi; call [vt+0x8]
        // 0x41fdd0..0x41fdd4: cmp ax, word [ebx+0xa]; je 0x41fdef
        if ((eax & 0xffff) === (ebx.field_0xa & 0xffff)) {
          break;
        }
        // 0x41fdd6..0x41fdde: push 0; push 5; ecx = esi; call [vt+0x0] (iterate, op 5 = next)
        ebx = esi.seek(5, 0);     // 0x41fde0: mov ebx, eax
        if (ebx === 0) {                      // 0x41fde2..0x41fde4: test ebx, ebx; jne 0x41fdc9
          return ebx;                         // 0x41fde6..0x41fdec: eax = 0; ret 4
        }
      }
      ebx.field_0xc = 0;                      // 0x41fdef: mov dword [ebx+0xc], 0
      // 0x41fdf6..0x41fe00: lea eax,[ebp-0xc]; push eax; ecx = [[ebp-0x10]+8] (world); call sub_43c150 (ret 4)
      // 0x41fe05: push dword [eax]
      const s1 = this.field_0x8.copyGameTimeTo(var_c).field_0x0;
      // 0x41fe07..0x41fe0e: lea eax,[ebp-8]; push eax; lea ecx,[ebx+0x10]; call sub_420a90 (ret 8)
      return sub_420a90(ebx.field_0x10, var_8, s1);   // 0x41fe13..0x41fe19: eax = its result; ret 4
    }

    // Port of sub_41fe20 — PseudoC-result/sub_41fe20.c; ghidra fcn.0041fe20.c (absent); disasm 0x41fe20
    // vtable slot +0x184. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fe6c / 0x41fe7c): s0 = object (edi).
    /** Marks the record of this collector unit active (flag = 1). */
    onCollectorStarted(collector: any): any {
      const var_4 = this.field_0x4c;         // 0x41fe33..0x41fe3b: ecx = [ebp-8] + 0x4c; [ebp-4] = ecx
      // 0x41fe2f..0x41fe3e: push 0; push 4; call [vt+0x0] (CObList_Block iterate, op 4 = first)
      let ebx: any = var_4.seek(4, 0);   // 0x41fe40: mov ebx, eax
      if (ebx === 0) {                        // 0x41fe42..0x41fe44: test ebx, ebx; je 0x41fe66
        return ebx;                           // 0x41fe66..0x41fe6c: eax = 0; ret 4
      }
      const esi = var_4;                      // 0x41fe46: mov esi, [ebp-4]
      let eax: any;
      for (;;) {
        eax = collector.getObjectId();           // 0x41fe49..0x41fe4d: ecx = edi; call [vt+0x8]
        // 0x41fe50..0x41fe54: cmp ax, word [ebx+0xa]; je 0x41fe6f
        if ((eax & 0xffff) === (ebx.field_0xa & 0xffff)) {
          break;
        }
        // 0x41fe56..0x41fe5e: push 0; push 5; ecx = esi; call [vt+0x0] (iterate, op 5 = next)
        ebx = esi.seek(5, 0);     // 0x41fe60: mov ebx, eax
        if (ebx === 0) {                      // 0x41fe62..0x41fe64: test ebx, ebx; jne 0x41fe49
          return ebx;                         // 0x41fe66..0x41fe6c: eax = 0; ret 4
        }
      }
      ebx.field_0xc = 1;                      // 0x41fe6f: mov dword [ebx+0xc], 1
      return eax;                             // 0x41fe76..0x41fe7c: eax = edi's [vt+0x8] result (unchanged); ret 4
    }

    // Port of sub_41fe80 — PseudoC-result/sub_41fe80.c; ghidra fcn.0041fe80.c (absent); disasm 0x41fe80
    // vtable slot +0x188. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = object.
    /** Collector-active flag for the building owner's record (1 when none). */
    getCollectorStatusFor(building: any): any {
      const esi = building.getOwner();    // 0x41fe8c..0x41fe94: ecx = [ebp+8]; call [vt+0x78]; mov esi, eax
      if (esi === 0) {                        // 0x41fe96..0x41fe98: test esi, esi; je 0x41feb1
        return 1;                             // 0x41feb1..0x41febc: mov eax, 1; ret 4
      }
      const var_4 = this.field_0x4c;         // 0x41fe9e..0x41fea6: ecx = [ebp-8] + 0x4c; [ebp-4] = ecx
      // 0x41fe9a..0x41fea9: push 0; push 4; call [vt+0x0] (CObList_Block iterate, op 4 = first)
      let ebx: any = var_4.seek(4, 0);   // 0x41feab: mov ebx, eax
      if (ebx === 0) {                        // 0x41fead..0x41feaf: test ebx, ebx; jne 0x41febf
        return 1;                             // 0x41feb1..0x41febc: mov eax, 1; ret 4
      }
      const edi = var_4;                      // 0x41febf: mov edi, [ebp-4]
      for (;;) {
        const eax = esi.getObjectId();     // 0x41fec2..0x41fec6: ecx = esi; call [vt+0x8]
        // 0x41fec9..0x41fecd: cmp ax, word [ebx+0x8]; jne 0x41fedb
        if ((eax & 0xffff) === (ebx.field_0x8 & 0xffff)) {
          return ebx.field_0xc;               // 0x41fecf..0x41fed8: mov eax, [ebx+0xc]; ret 4
        }
        // 0x41fedb..0x41fee3: push 0; push 5; ecx = edi; call [vt+0x0] (iterate, op 5 = next)
        ebx = edi.seek(5, 0);     // 0x41fee5: mov ebx, eax
        if (ebx === 0) {                      // 0x41fee7..0x41fee9: test ebx, ebx; jne 0x41fec2
          return 1;                           // 0x41feeb: jmp 0x41feb1 (mov eax, 1; ret 4)
        }
      }
    }

    // Port of sub_41ff60 — PseudoC-result/sub_41ff60.c; ghidra fcn.0041ff60.c (absent); disasm 0x41ff60
    // vtable slot +0x2c. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41ffc7); s0 is never read.
    onTimerEvent(eventCode: any): any {
      const var_28 = zeroInit({}, 'CPtr');    // [ebp-0x28] stack CPtr (decision X2 / X3)
      const var_24 = zeroInit({}, 'CPtr');    // [ebp-0x24] stack CPtr
      const var_20 = zeroInit({}, 'CPtr');    // [ebp-0x20] stack CPtr
      const var_18 = zeroInit({}, 'CPtr');    // [ebp-0x18] stack CPtr
      const var_14 = zeroInit({}, 'CPtr');    // [ebp-0x14] stack CPtr
      const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr
      const var_4 = this.field_0x4c;           // 0x41ff6f..0x41ff74: lea ecx,[edi+0x4c]; [ebp-4] = ecx
      // 0x41ff6b..0x41ff77: push 0; push 4; call [vt+0x0] (CObList_Block iterate, op 4 = first)
      let var_30: any = var_4.seek(4, 0);   // 0x41ff7b: mov [ebp-0x30], eax
      if (var_30 !== 0) {                     // 0x41ff79..0x41ff7e: test eax, eax; jne 0x41ffca
        // 0x41ffca: lea esi,[edi+8] (esi = &this->world; only dereferenced below as the world pointer)
        const var_8 = var_4;                  // 0x41ffcd..0x41ffd0: ecx = [ebp-4]; [ebp-8] = ecx
        do {
          // 0x41ffd3..0x41ffdd: ecx = [ebp-0x30]; push dword [ecx+0x8]; ecx = [esi] (world); call [vt+0x4] (ret 4)
          // X1: dword push of the 16-bit item field (i32-arg16 in _layouts.json); passed as the narrow field.
          const var_2c = this.field_0x8.getObjectById(var_30.field_0x8);   // 0x41ffe0: [ebp-0x2c] = eax
          // 0x41ffe3..0x41ffed: ecx = [ebp-0x30]; push dword [ecx+0xa]; ecx = world; call [vt+0x4] (ret 4)
          // X1: dword push of the 16-bit item field (i32-arg16 in _layouts.json); passed as the narrow field.
          let ebx: any = this.field_0x8.getObjectById(var_30.field_0xa);        // 0x41fff0: mov ebx, eax
          // 0x41fff2..0x41fff6: cmp dword [ebp-0x2c], 0; je 0x420108
          // 0x41fffc..0x420006: ecx = [ebp-0x2c]; call [vt+0x54]; test eax, eax; je 0x420108
          if (var_2c === 0 || !var_2c.isAlive()) {
            var_8.vt8();         // 0x420108..0x42010d: ecx = [ebp-8]; call [vt+0x8] (remove cursor item)
            // 0x420110: jmp 0x4200ed
          } else {
            let skip: any = false;
            if (ebx !== 0) {                  // 0x42000c..0x42000e: test ebx, ebx; je 0x42001f
              // 0x420010..0x420019: ecx = ebx; call [vt+0x54]; test eax, eax; jne 0x4200ed
              if (ebx.isAlive()) {
                skip = true;
              }
            }
            if (!skip) {
              // 0x42001f..0x420026: lea ecx,[ebp-0x24]; push ecx; ecx = [edi+8] (world); call sub_43c150 (ret 4)
              // 0x42002b: push dword [eax] (sub_420b10's 2nd cdecl slot)
              const t1 = this.field_0x8.copyGameTimeTo(var_24).field_0x0;
              const eax_1 = sub_402cd0();     // 0x42002d: call sub_402cd0
              // 0x420032..0x42003b: push eax; lea ecx,[ebp-0x28]; call sub_402cb0 (ret 4); push dword [eax]
              // (sub_402d20's 2nd cdecl slot)
              const u1 = sub_402cb0(var_28, eax_1).field_0x0;
              // 0x42003d..0x420040: ecx = [ebp-0x30]; push dword [ecx+0x10] (item CPtr value, sub_402d20's 1st slot)
              const u0 = var_30.field_0x10.field_0x0;
              const eax_2 = sub_402d20(u0, u1);   // 0x420043..0x420048: call sub_402d20; add esp, 8
              // 0x42004b..0x420054: push eax; lea ecx,[ebp-0x20]; call sub_402cb0 (ret 4); push dword [eax]
              const t0 = sub_402cb0(var_20, eax_2).field_0x0;
              // 0x420056..0x42005b: call sub_420b10 (cdecl: (t0 <u t1)); add esp, 8
              // 0x42005e..0x420060: test eax, eax; je 0x4200ed
              if (sub_420b10(t0, t1)) {
                ebx = sub_46a378(0xfc);       // 0x420066..0x420073: push 0xfc; call operator new; add esp, 4; mov ebx, eax
                if (ebx) {                    // 0x420075..0x420077: test ebx, ebx; je 0x42009e
                  zeroInit(ebx, 'CCharacter');   // decision X2 (ctor sub_42a150, vtable 0x485320)
                  // 0x420079: push [ebp-0x2c] (sub_42a150 4th slot); 0x42007c: push 7 (3rd slot)
                  // 0x42007e..0x420083: push [ebp-0x2c]; ecx = edi; call sub_41fef0 (ret 4)
                  const eax_3 = this.findHeadquartersOfOwner(var_2c);
                  // 0x420088..0x42008c: push eax; ecx = [edi+8] (world); call sub_43b955 (ret 4)
                  const eax_4 = this.field_0x8.findFreeRoadCellNearObject(eax_3);
                  // 0x420091..0x420097: push eax; push dword [edi+8]; ecx = ebx; call sub_42a150 (ret 0x10)
                  ebx = sub_42a150(ebx, this.field_0x8, eax_4, 7, var_2c);   // 0x42009c: mov ebx, eax
                }
                this.field_0x8.registerObject(ebx);   // 0x42009e..0x4200a1: push ebx; ecx = [esi] (world); call sub_43a990
                let var_1c: any = sub_46a378(0x70);    // 0x4200a6..0x4200b2: push 0x70; call operator new; add esp, 4; [ebp-0x1c] = eax
                if (var_1c) {                 // 0x4200b0/0x4200b5: test eax, eax; je 0x4200c6
                  zeroInit(var_1c, 'CCommand_483dc0');   // decision X2 (ctor sub_428cf0 stores vtable 0x483dc0)
                  // 0x4200b7..0x4200be: push ebx; push edi; push dword [edi+8]; ecx = eax; call sub_428cf0 (ret 0xc)
                  var_1c = sub_428cf0(var_1c, this.field_0x8, this, ebx);   // 0x4200c3: [ebp-0x1c] = eax
                }
                // 0x4200c6..0x4200cc: lea ecx,[ebp-0x18]; push ecx; ecx = [esi] (world); call sub_43c150 (ret 4)
                // 0x4200d1: push dword [eax]
                const s2 = this.field_0x8.copyGameTimeTo(var_18).field_0x0;
                // 0x4200d3..0x4200da: push 1; push [ebp-0x1c]; ecx = [esi] (world); call sub_43af10 (ret 0xc)
                this.field_0x8.scheduleEvent(var_1c, 1, s2);
                const eax_5 = ebx.vt8();   // 0x4200df..0x4200e3: ecx = ebx; call [vt+0x8]
                var_30.field_0xa = lo16s(eax_5);      // 0x4200e6..0x4200e9: ecx = [ebp-0x30]; mov word [ecx+0xa], ax
              }
            }
          }
          // 0x4200ed..0x4200f6: push 0; push 5; ecx = [ebp-8]; call [vt+0x0] (iterate, op 5 = next)
          var_30 = var_8.seek(5, 0);   // 0x4200fa: mov [ebp-0x30], eax
        } while (var_30 !== 0);               // 0x4200f8 / 0x4200fd: test eax, eax; jne 0x41ffd3
        // 0x420103: jmp 0x41ff80
      }
      const eax_6 = sub_402cd0();             // 0x41ff80: call sub_402cd0
      // 0x41ff85..0x41ff8e: push eax; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); push dword [eax] (sub_402d20 2nd slot)
      const s1 = sub_402cb0(var_10, eax_6).field_0x0;
      // 0x41ff90..0x41ff97: lea eax,[ebp-0x14]; push eax; ecx = [edi+8] (world); call sub_43c150 (ret 4); 0x41ff9c: push dword [eax]
      const s0 = this.field_0x8.copyGameTimeTo(var_14).field_0x0;
      const eax_7 = sub_402d20(s0, s1);       // 0x41ff9e..0x41ffa3: call sub_402d20; add esp, 8
      // 0x41ffa6..0x41ffaf: push eax; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4); push dword [eax]
      const s2b = sub_402cb0(var_c, eax_7).field_0x0;
      // 0x41ffb1..0x41ffb7: push 1; push edi; ecx = [edi+8] (world); call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 1, s2b);
      return 1;                               // 0x41ffbc..0x41ffc7: mov eax, 1; ret 4
    }

    // Port of sub_420112 — PseudoC-result/sub_420112.c; ghidra fcn.00420112.c (absent); disasm 0x420112
    // vtable slot +0x18c. __thiscall (ecx = this), plain `ret` (0x42014e). Returns 1 if this->field_0x60 <= now (unsigned).
    /** True when the block's game-time deadline (+0x60) has passed. */
    isBlockTimerExpired(): any {
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x42011b..0x420121: ecx = [ebp-8] + 0x60; call sub_403430; 0x420126: push eax
      const eax_1 = sub_403430(this.field_0x60);
      // 0x420127..0x420131: lea ecx,[ebp-4]; push ecx; ecx = [[ebp-8]+8] (world); call sub_43c150 (ret 4)
      const eax_2 = this.field_0x8.copyGameTimeTo(var_4);
      const ecx_1 = sub_403430(eax_2);        // 0x420136..0x42013d: mov ecx, eax; call sub_403430; mov ecx, eax
      // 0x42013f..0x42014b: pop eax; cmp eax, ecx; mov eax, 1; jbe 0x42014b; xor eax, eax (unsigned compare)
      if ((eax_1 >>> 0) <= (ecx_1 >>> 0)) {
        return 1;
      }
      return 0;
    }

    // Port of sub_420150 — PseudoC-result/sub_420150.c; ghidra fcn.00420150.c (absent); disasm 0x420150
    // vtable slot +0x98. __thiscall (ecx = this), 2 stack slots (ret 8 @0x420298): s0 = event code (read as int16),
    // s1 = object (esi). _abi.json returns: none (every path ends at 0x420293 without a final eax write of its own).
    handleNotification(eventCode: any, sender: any): any {
      // 0x42015d..0x420166: movsx ecx, word [ebp+8]; cmp ecx, 1; je 0x42016b; jmp 0x420293
      if (lo16s(eventCode) !== 1) {
        return;                               // eax not set: original returns caller's stale eax
      }
      if (sender === 0) {                        // 0x42016b..0x42016d: test esi, esi; je 0x420293
        return;                               // eax not set: original returns caller's stale eax
      }
      // 0x420173..0x42017f: ecx = ebx; call [vt+0x18c]; test eax, eax; je 0x420293
      if (!this.isBlockTimerExpired()) {
        return;                               // eax not set: original returns caller's stale eax (_abi.json none)
      }
      // 0x420185..0x420193: push 0x1c; ecx = esi; call [vt+0xbc]; test eax, eax; je 0x4201d9
      if (sender.vtbc(0x1c)) {
        const var_30 = zeroInit({}, 'CPtr');  // [ebp-0x30] stack CPtr (decision X2 / X3)
        const var_2c = zeroInit({}, 'CPtr');  // [ebp-0x2c] stack CPtr
        const var_28 = zeroInit({}, 'CPtr');  // [ebp-0x28] stack CPtr
        const var_24 = zeroInit({}, 'CPtr');  // [ebp-0x24] stack CPtr
        let eax: any = sub_402cd0();               // 0x420195: call sub_402cd0
        eax = (eax + eax) | 0;                // 0x42019a: add eax, eax (32-bit wrap)
        // 0x42019c..0x4201a5: push eax; lea ecx,[ebp-0x2c]; call sub_402cb0 (ret 4); push dword [eax] (sub_402d20 2nd slot)
        const s1 = sub_402cb0(var_2c, eax).field_0x0;
        // 0x4201a7..0x4201ae: lea eax,[ebp-0x30]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4); 0x4201b3: push dword [eax]
        const s0 = this.field_0x8.copyGameTimeTo(var_30).field_0x0;
        const eax_2 = sub_402d20(s0, s1);     // 0x4201b5..0x4201ba: call sub_402d20; add esp, 8
        // 0x4201bd..0x4201c6: push eax; lea ecx,[ebp-0x28]; call sub_402cb0 (ret 4); push dword [eax]
        const v = sub_402cb0(var_28, eax_2).field_0x0;
        // 0x4201c8..0x4201cf: lea eax,[ebp-0x24]; push eax; lea ecx,[ebx+0x60]; call sub_420a90 (ret 8)
        sub_420a90(this.field_0x60, var_24, v);
        return;                               // 0x4201d4: jmp 0x420293 (eax = sub_420a90 result; _abi.json returns none)
      }
      // 0x4201d9..0x4201e7: push 0x19; ecx = esi; call [vt+0xbc]; test eax, eax; je 0x420228
      if (sender.vtbc(0x19)) {
        const var_20 = zeroInit({}, 'CPtr');  // [ebp-0x20] stack CPtr (decision X2 / X3)
        const var_1c = zeroInit({}, 'CPtr');  // [ebp-0x1c] stack CPtr
        const var_18 = zeroInit({}, 'CPtr');  // [ebp-0x18] stack CPtr
        const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14] stack CPtr
        const eax = sub_402cd0();             // 0x4201e9: call sub_402cd0
        // 0x4201ee..0x4201f7: push eax; lea ecx,[ebp-0x1c]; call sub_402cb0 (ret 4); push dword [eax] (sub_402d20 2nd slot)
        const s1 = sub_402cb0(var_1c, eax).field_0x0;
        // 0x4201f9..0x420200: lea eax,[ebp-0x20]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4); 0x420205: push dword [eax]
        const s0 = this.field_0x8.copyGameTimeTo(var_20).field_0x0;
        const eax_2 = sub_402d20(s0, s1);     // 0x420207..0x42020c: call sub_402d20; add esp, 8
        // 0x42020f..0x420218: push eax; lea ecx,[ebp-0x18]; call sub_402cb0 (ret 4); push dword [eax]
        const v = sub_402cb0(var_18, eax_2).field_0x0;
        // 0x42021a..0x420221: lea eax,[ebp-0x14]; push eax; lea ecx,[ebx+0x60]; call sub_420a90 (ret 8)
        sub_420a90(this.field_0x60, var_14, v);
        return;                               // 0x420226: jmp 0x420293 (eax = sub_420a90 result; _abi.json returns none)
      }
      // 0x420228..0x420236: push 0x15; ecx = esi; call [vt+0xbc]; test eax, eax; je 0x420293
      if (sender.vtbc(0x15)) {
        const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr (decision X2 / X3)
        const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr
        const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr
        const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr
        const eax_1 = sub_420b20();           // 0x420238: call sub_420b20
        // 0x42023d: call sub_46c675 ((double)(uint32)eax in EDX:EAX); 0x420242: call sub_469ecf (fld qword EDX:EAX -> ST0)
        const st0 = sub_469ecf(sub_46c675(eax_1));
        // 0x420247: fmul qword [0x47b654] (read-only float64 3.5, _globals.md B.1); 0x42024d: fstp qword [ebp-0x38]
        const var_38 = toDouble(mul(st0, fromDouble(ro_f64(0x47b654))));
        // 0x420250..0x420253: mov edx, [ebp-0x34] (high dword); mov eax, [ebp-0x38] (low dword)
        const [lo, hi] = qwordHalves(var_38);
        const eax_2 = sub_46c68a(hi, lo);     // 0x420256: call sub_46c68a ((uint32)trunc(double EDX:EAX))
        // 0x42025b..0x420264: push eax; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4); push dword [eax] (sub_402d20 2nd slot)
        const s1 = sub_402cb0(var_c, eax_2).field_0x0;
        // 0x420266..0x42026d: lea eax,[ebp-0x10]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4); 0x420272: push dword [eax]
        const s0 = this.field_0x8.copyGameTimeTo(var_10).field_0x0;
        const eax_3 = sub_402d20(s0, s1);     // 0x420274..0x420279: call sub_402d20; add esp, 8
        // 0x42027c..0x420285: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); push dword [eax]
        const v = sub_402cb0(var_8, eax_3).field_0x0;
        // 0x420287..0x42028e: lea eax,[ebp-4]; push eax; lea ecx,[ebx+0x60]; call sub_420a90 (ret 8)
        sub_420a90(this.field_0x60, var_4, v);
      }
      return;                                 // 0x420293..0x420298: ret 8 (_abi.json returns none: eax = last callee's result)
    }

    // Port of sub_420960 — PseudoC-result/sub_420960.c; ghidra fcn.00420960.c (absent); disasm 0x420960
    // vtable slot +0x0 (GetKind); no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind(): any {
      return 3;                               // 0x420963: mov eax, 0x3
    }

    // Port of sub_420970 — PseudoC-result/sub_420970.c; ghidra fcn.00420970.c (absent); disasm 0x420970
    // vtable slot +0xc; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getPlacementKind(): any {
      return 0;                               // 0x420973: xor eax, eax
    }

    // Port of sub_420980 — PseudoC-result/sub_420980.c; ghidra fcn.00420980.c (absent); disasm 0x420980
    // vtable slot +0x64; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize(): any {
      return 0;                               // 0x420983: xor eax, eax
    }

    // Port of sub_420990 — PseudoC-result/sub_420990.c; ghidra fcn.00420990.c (absent); disasm 0x420990
    // vtable slot +0x68; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getSpriteId(): any {
      return 0;                               // 0x420993: xor eax, eax
    }

    // Port of sub_4209a0 — PseudoC-result/sub_4209a0.c; ghidra fcn.004209a0.c (absent); disasm 0x4209a0
    // vtable slot +0x74. __thiscall (ecx = this), 1 stack slot (ret 4 @0x4209b3). this->field_0x14 = s0.
    setOwner(owner: any): any {
      this.field_0x14 = owner;                 // 0x4209aa..0x4209ad: ecx = [ebp-4]; mov dword [ecx+0x14], eax (ptr field)
      return owner;                             // 0x4209b0..0x4209b3: eax = s0; ret 4
    }

    // Port of sub_4209c0 — PseudoC-result/sub_4209c0.c; ghidra fcn.004209c0.c (absent); disasm 0x4209c0
    // vtable slot +0x16c; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getDistrictClass(): any {
      return 1;                               // 0x4209c3: mov eax, 0x1
    }

    // Port of sub_4209d0 — PseudoC-result/sub_4209d0.c; ghidra fcn.004209d0.c (absent); disasm 0x4209d0
    // vtable slot +0x170 (0x47caa8, 0x47cf28). __thiscall (ecx = this), plain `ret` (0x4209e3). _abi.json returns
    // edx:eax → [eax, edx] (§7a): edx = [this+0x48] (0x4209da), eax = [this+0x44] (0x4209dd), rect {x0,x1,y0,y1}.
    // vt+0x170 sites that reach it (receiver always a CCityBlock; proofs there) read both halves: sub_429146 @0x42915a,
    // sub_42d8d0 @0x42d99c/0x42ddd8/0x42de91/0x42e036/0x42e11a/0x42e2e9, sub_42f540 @0x42f659, sub_445a10 @0x445b2e.
    // No other vt+0x170 site can reach a CBlockBase/CCityBlock: 0x4024a9 (this = CResidentialBuilding, sub_402490 is
    // slot +0x2c of 0x475790 only), 0x40256a (world list 0 = CHotelHQ 0x41511f / CBusinessBuilding 0x420e15 only),
    // 0x40b6dc/0x40b6ee (only via 0x40b387 when vt+0x94 != 0; block +0x94 = sub_4029d0 returns 0), 0x423be4..0x423e02
    // (CCop +0x40 = the CPoliceStation this pushed @0x429c88/0x429caf), 0x429ce1/0x429cf0 (this = CPoliceStation),
    // 0x430e7a/0x430e87, 0x461ff7 (world list 1 = CCharacter/CCadillac only, CGameScreen_part6.js @0x410a56), 0x43bae9
    // (grid-cell occupant: vt+0xc == 1 classes only; blocks return 0 via sub_420970), 0x402f56/0x40300e (dead, X6).
    /** Returns the block's cell rectangle {x0,x1,y0,y1} as two packed dwords. */
    getBlockRect(): any {
      let eax: any = this;                        // 0x4209d7: mov eax, [ebp-4]
      const edx = eax.field_0x48;             // 0x4209da: mov edx, [eax+0x48]
      eax = eax.field_0x44;                   // 0x4209dd: mov eax, [eax+0x44]
      return [eax, edx];                      // 0x4209e3: ret (edx:eax)
    }

    // Port of sub_4209f0 — PseudoC-result/sub_4209f0.c; ghidra fcn.004209f0.c (absent); disasm 0x4209f0
    // vtable slot +0x174; 1 stack slot (ret 4 @0x4209f6), unread; Q1: vtable-slot target, takes ecx (arg1, unread).
    /** Ground sprite index for a cell of this block from the block-type table. */
    getCellSpriteIndex(packedCell: any): any {
      return 0;                               // 0x4209f3: xor eax, eax
    }

    // Port of sub_420a00 — PseudoC-result/sub_420a00.c; ghidra fcn.00420a00.c (absent); disasm 0x420a00
    // vtable slot +0x190; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    /** Returns the city block type index 0..37 (0 for the base class). */
    getBlockType(): any {
      return 0;                               // 0x420a03: xor eax, eax
    }

    // Port of sub_41fef0 — PseudoC-result/sub_41fef0.c; ghidra fcn.0041fef0.c; disasm 0x41fef0
    // Non-slot method (thiscall-inferred). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = owner (edi).
    // Returns the first world object of kind 9 whose [vt+0x78] equals s0, else 0.
    /** Returns the first world object of kind 9 (HQ) owned by owner, else 0. */
    findHeadquartersOfOwner(owner: any): any {
      // 0x41fefd..0x41ff09: push 0; push 4; push 0; ecx = [this+8] (world); call sub_43aef0 (ret 4: consumes only the
      // last push 0). Stack sharing (§7a): the push 4 (0x41feff) and push 0 (0x41fefd) stay on the stack and become
      // the two slots of the [vt+0x0] call at 0x41ff14.
      const esi = this.field_0x8.getCategoryList(0);   // 0x41ff0e: mov esi, eax
      let ebx: any = esi.seek(4, 0);   // 0x41ff10..0x41ff14: ecx = esi; call [vt+0x0] (iterate, op 4 = first)
      if (ebx === 0) {                        // 0x41ff16..0x41ff1a: mov ebx, eax; test ebx, ebx; jne 0x41ff27
        return 0;                             // 0x41ff1c..0x41ff24: xor eax, eax; ret 4
      }
      for (;;) {
        // 0x41ff27..0x41ff30: ecx = ebx; call [vt+0x0] (GetKind); cmp eax, 9; jne 0x41ff48
        if (ebx.getKind() === 9) {
          // 0x41ff32..0x41ff3b: ecx = ebx; call [vt+0x78]; cmp eax, edi; jne 0x41ff48
          if (ebx.getOwner() === owner) {
            return ebx;                       // 0x41ff3d..0x41ff45: mov eax, ebx; ret 4
          }
        }
        // 0x41ff48..0x41ff50: push 0; push 5; ecx = esi; call [vt+0x0] (iterate, op 5 = next)
        ebx = esi.seek(5, 0);     // 0x41ff52: mov ebx, eax
        if (ebx === 0) {                      // 0x41ff54..0x41ff56: test ebx, ebx; jne 0x41ff27
          return 0;                           // 0x41ff58: jmp 0x41ff1c (xor eax, eax; ret 4)
        }
      }
    }

    vt170(...args: any[]): any { return (this as any).getBlockRect(...args); }   // call sites not yet resolved

    vt174(...args: any[]): any { return (this as any).getCellSpriteIndex(...args); }   // call sites not yet resolved

    vt17c(...args: any[]): any { return (this as any).removeCollectorEntry(...args); }   // call sites not yet resolved

    vt180(...args: any[]): any { return (this as any).onCollectorLost(...args); }   // call sites not yet resolved

    vt184(...args: any[]): any { return (this as any).onCollectorStarted(...args); }   // call sites not yet resolved

    vt18c(...args: any[]): any { return (this as any).isBlockTimerExpired(...args); }   // call sites not yet resolved

    vt190(...args: any[]): any { return (this as any).getBlockType(...args); }   // call sites not yet resolved
}

// Port of sub_420b30 — PseudoC-result/sub_420b30.c; ghidra fcn.00420b30.c; disasm 0x420b30
// Ctor (world, packedPos). __thiscall (ecx = this), 2 stack slots (ret 8 @0x420b6a).
// Does not initialise field_0x44 / field_0x48 (StaticBuildings.md; set by the CCityBlock ctor sub_420312).
export function sub_420b30(arg1: any, arg2: any, arg3: any) {
  const ebx = arg1;                       // 0x420b35: mov ebx, ecx
  // 0x420b37..0x420b3f: push dword [ebp+0xc]; push dword [ebp+8]; ecx = ebx; call sub_4027e0 (CStaticObject ctor, ret 8)
  sub_4027e0(ebx, arg2, arg3);
  const esi = ebx.field_0x4c;             // 0x420b44: lea esi, [ebx+0x4c] (embedded CObList_Block)
  sub_41f2b0(esi.field_0x4);              // 0x420b47..0x420b4c: ecx = esi + 4; call sub_41f2b0 (CList ctor)
  setClass(esi, CObList_Block);                 // 0x420b51: mov dword [esi], 0x47ca98
  sub_4208f0(ebx.field_0x60);             // 0x420b57..0x420b5a: lea ecx, [ebx+0x60]; call sub_4208f0 (CPtr = 0)
  setClass(ebx, CBlockBase);                 // 0x420b5f: mov dword [ebx], 0x47caa8
  return ebx;                             // 0x420b65: mov eax, ebx; ret 8
}
