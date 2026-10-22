// CBusinessBuilding (part 1) — vtable 0x4803cc, base CStaticObject, size 0xd8 (docs/specs/structs/CBusinessBuilding.md).
// Batch B_420c90. Strict port of: sub_420c90, sub_420d80, sub_420e50, sub_420e70, sub_420ec7, sub_420ed5,
// sub_4211f0, sub_421370, sub_421c53, sub_421c60, sub_421c80, sub_421ca0, sub_421cc0, sub_421cf5 (with its
// jump-table fragments sub_421d17, sub_421d42, sub_421d9b, sub_421dcf ported inline), sub_421e40, sub_422056.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CBusinessBuilding"): field_0x44 char[100] (Int8Array), field_0xa8 i32,
// field_0xac i8, field_0xb0 i32, field_0xb4 i32 business index, field_0xb8 CPtr {field_0x0}, field_0xbc i16,
// field_0xc0 f32, field_0xc4 ptr, field_0xc8 i32, field_0xcc i32, field_0xd0 CPtr {field_0x0}, field_0xd4 i32.
// Business table 0x47ddc0 (161 x 0x30, read-only, CBusinessBuilding.md §7) is read with ro_i32/ro_u32.
// Jump tables (image dwords, verified against Capone.EXE):
//   0x4802bc (sub_421cf5, index = (int16)s0 - 1, 14 entries) = [0x421d17, 0x421d42, 0x421d6f x5, 0x421d87,
//            0x421d9b, 0x421df8, 0x421dcf, 0x421dcf, 0x421df8, 0x421dcf]
//   0x4802f4 (sub_421e40, index = (int16)s0 - 0xb, 4 entries) = [0x421e65, 0x421edc, 0x422004, 0x421f0a]
// Vtable slots called on `this` resolve through 0x4803cc (CBusinessBuilding.md §1). `field_0x40` is the city
// block (CCityBlock 0x47cf28), `field_0x14` the owner player (CPlayer 0x488858 family).
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CBusinessBuilding — vtable 0x4803cc, base CStaticObject, size 0xd8 (docs/specs/structs/CBusinessBuilding.md).
// Part 2: functions at 0x422070..0x423330.
// Strict port of: sub_422070, sub_422158, sub_422224, sub_422244, sub_422276, sub_422af4, sub_422bc5,
// sub_422c60, sub_422c80, sub_422d82, sub_422de0, sub_422e10, sub_422e50, sub_422e57, sub_422e60,
// sub_422f13, sub_422f50, sub_422fb4, sub_4232c1, sub_423330.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CBusinessBuilding" + CStaticObject/CMapObject/CGameObject):
// field_0x8 world (CWorld), field_0x10 int32, field_0x14 owner ptr (CPlayer family), field_0x18 int32,
// field_0x20 u16, field_0x24 int32, field_0x28 packed int16 pair {x = lo16, y = hi16} (GameObjectBase.md G2/G3),
// field_0x40 block ptr (CCityBlock), field_0xa8 int32, field_0xb4 int32 business-table index, field_0xbc int16,
// field_0xc8 int32 animation frame, field_0xcc int32, field_0xd4 int32 displayed business index.
// Business table 0x47ddc0, stride 0x30, 161 entries (CBusinessBuilding.md §7) is read-only → ro_* reads.
// Read-only image constants (_globals.json "mutable": false): 0x4802a4 f32 100.0, 0x480364 f64 0.75,
// 0x48036c f64 0.25, 0x480374 f32 0.5, 0x4803a0 f64 0.15, table 0x47fcac..0x47fcc8 (sub_423330).
// Mutable global: 0x48029c (G.data_48029c, "menu-selected building"); 0x4a0cc0 = the CStringTable object.
// Jump tables are read from the EXE (file offset = VA - 0x400C00) and cited at each switch.
// ABI: docs/specs/structs/_abi.json (§7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CBusinessBuilding — vtable 0x4803cc, base CStaticObject, size 0xd8 (docs/specs/structs/CBusinessBuilding.md).
// Part 3: vtable slots at 0x4234a3..0x423a80.
// Strict port of: sub_4234a3, sub_4234c0, sub_4234d0, sub_423500, sub_4237b0, sub_423800, sub_423840,
// sub_423861, sub_423880, sub_4238b0, sub_4238d8, sub_423900, sub_423930, sub_423960, sub_423980,
// sub_423990, sub_4239a0, sub_4239c0, sub_4239e0, sub_423a00, sub_423a10, sub_423a20, sub_423a40,
// sub_423a60, sub_423a80.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CBusinessBuilding" + CStaticObject/CMapObject/CGameObject):
// field_0x8 world (CWorld), field_0x14 owner ptr, field_0x18 int32, field_0x28 packed int16 pair
// {x = lo16, y = hi16} (GameObjectBase.md G2/G3), field_0x44 char[100] (Int8Array), field_0xa8 int32,
// field_0xb4 int32 business-table index, field_0xc4 ptr, field_0xcc int32, field_0xd0 CPtr { field_0x0 }.
// Business table 0x47ddc0, stride 0x30, 161 entries (CBusinessBuilding.md §7) is read-only → ro_* reads.
// ABI: docs/specs/structs/_abi.json (§7a); vtable-slot targets take ecx first (Q1) even if unread.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i16, ro_i32, ro_u16, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, hi16s, i16, idiv32, irem32, lo16s, lo16u, localRef, pack16, setLo16, u16, udiv32, uge, ugt, ule, ult, unported, urem32 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, sub, toFloat32 } from "../runtime/x87.js";
import { sub_437780, sub_437910 } from "./C437693.js";
import { sub_402cb0, sub_403430, sub_4208f0, sub_420a90 } from "./CPtr.js";
import { sub_467000 } from "./CStringTable.js";
import { CStaticObject, setClass, sub_43b187 } from "./classes.ts";
import { sub_469170, sub_46956c, sub_469ecf, sub_469eda, sub_469efb, sub_46a378, sub_46c675 } from "./crt.js";
import { sub_402cd0 } from "./free_402000.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_408a70, sub_408a92, sub_408ad0, sub_408b87 } from "./free_407e51.js";
import { sub_416790 } from "./free_40f126.js";
import { sub_4212c2 } from "./free_41bf1c.js";
import { sub_437760, sub_4383b0 } from "./free_433b20.js";
// </imports>

// vtable 0x4803cc
export class CBusinessBuilding extends CStaticObject {
    // Port of sub_420d80 — PseudoC-result/sub_420d80.c; ghidra fcn.00420d80.c (absent); disasm 0x420d80
    // vtable slot +0x24 (placed on map: schedule timers); fastcall (this), plain ret (0x420e4a).
    onAddedToWorld(): any {
      const var_18 = zeroInit({}, 'CPtr');  // [ebp-0x18] stack CPtr (decision X2 / X3)
      const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14] stack CPtr (decision X2 / X3)
      const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      super.onAddedToWorld();                     // 0x420d89..0x420d8b: ecx = ebx; call sub_438630
      // 0x420d90..0x420d9c: lea eax,[ebp-0x18]; push eax; lea eax,[ebx+8]; ecx = [eax]; [ebp-4] = eax
      // (&this->field_0x8, only dereferenced below); call sub_43c150 (ret 4); 0x420da1: push dword [eax]
      const s2_1 = this.field_0x8.copyGameTimeTo(var_18).field_0x0;
      // 0x420da3..0x420dab: push 1; push ebx; ecx = *[ebp-4] (= [ebx+8]); call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 1, s2_1);
      const eax_1 = sub_402cd0();           // 0x420db0: call sub_402cd0 (no inputs)
      // 0x420db5..0x420dbe: push eax; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); push dword [eax]
      // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
      const s1_2 = sub_402cb0(var_10, eax_1).field_0x0;
      // 0x420dc0..0x420dce: lea eax,[ebp-0x14]; push eax; ecx = *[ebp-4]; call sub_43c150 (ret 4); push dword [eax]
      const s0_2 = this.field_0x8.copyGameTimeTo(var_14).field_0x0;
      const eax_2 = sub_402d20(s0_2, s1_2); // 0x420dd0..0x420dd5: call sub_402d20 (cdecl); add esp, 8
      // 0x420dd8..0x420de1: push eax; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4); push dword [eax]
      const s2_2 = sub_402cb0(var_c, eax_2).field_0x0;
      // 0x420de3..0x420deb: push 2; push ebx; ecx = *[ebp-4]; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 2, s2_2);
      // 0x420df0..0x420dfe: lea eax,[ebp-8]; push eax; ecx = *[ebp-4]; call sub_43c150 (ret 4); push dword [eax]
      const s2_3 = this.field_0x8.copyGameTimeTo(var_8).field_0x0;
      // 0x420e00..0x420e08: push 4; push ebx; ecx = *[ebp-4]; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 4, s2_3);
      // 0x420e0d..0x420e15: push 0; push ebx; ecx = *[ebp-4]; call sub_43ae61 (ret 8)
      let eax: any = this.field_0x8.addToCategoryList(this, 0);
      if (this.field_0x14 === 0) {          // 0x420e1a..0x420e1e: cmp dword [ebx+0x14], 0; je 0x420e46
        return eax;                         // eax = sub_43ae61's result
      }
      eax = this.field_0x8.getLocalPlayer();     // 0x420e20..0x420e25: ecx = *[ebp-4]; call sub_43c184
      if (eax !== this.field_0x14) {        // 0x420e2a..0x420e2d: cmp eax, [ebx+0x14]; jne 0x420e46
        return eax;                         // eax = sub_43c184's result
      }
      // 0x420e2f..0x420e37: push 4; push ebx; ecx = *[ebp-4]; call sub_43ae61 (ret 8)
      this.field_0x8.addToCategoryList(this, 4);
      return this.updateRelation();       // 0x420e3c..0x420e40: ecx = ebx; call [vt+0xe0]; eax = its result
    }

    // Port of sub_420e50 — PseudoC-result/sub_420e50.c; ghidra fcn.00420e50.c (absent); disasm 0x420e50
    // vtable slot +0xe0; fastcall (this), plain ret (0x420e6b). Base call, then +0xd4 = +0xb4.
    updateRelation(): any {
      super.updateRelation();                     // 0x420e56..0x420e58: ecx = ebx; call sub_4386d0
      const eax = this.field_0xb4;          // 0x420e5d: mov eax, [ebx+0xb4]
      this.field_0xd4 = eax;                // 0x420e63: mov [ebx+0xd4], eax
      return eax;                           // eax = field_0xb4 at ret
    }

    // Port of sub_420e70 — PseudoC-result/sub_420e70.c; ghidra fcn.00420e70.c (absent); disasm 0x420e70
    // vtable slot +0x1a0; thiscall (this, s0 = float* out), ret 4. s0 is a ref (_conventions.md §4); returns s0.
    /** Writes the district multiplier (1.0, 1.25, ...) into outFactor and returns it. */
    getDistrictIncomeFactor(outFactor: any): any {
      // 0x420e7d..0x420e85: eax = [ebp-8] (= this); ecx = [eax+0x40] (block); call [vt+0x16c]
      const blk = this.field_0x40;
      const var_4 = blk.getDistrictClass(); // 0x420e8d: mov [ebp-4], eax
      if (var_4 === 0) {                    // 0x420e8b..0x420e90: test eax, eax; jne 0x420e9f
        outFactor.set(toFloat32(fromInt32(1)));   // 0x420e92..0x420e94: fld1; fstp dword [ebx]
        return outFactor;                         // 0x420e96: mov eax, ebx; ret 4
      }
      if (var_4 === 1) {                    // 0x420e9f..0x420ea3: cmp dword [ebp-4], 1; jne 0x420eb6
        // 0x420ea5..0x420eab: fld dword [0x4802ac] (ro float32 1.25, _globals.md); fstp dword [ebx]
        outFactor.set(toFloat32(fromDouble(ro_f32(0x4802ac))));
        return outFactor;                         // 0x420ead: mov eax, ebx; ret 4
      }
      // 0x420eb6..0x420ebc: fld dword [0x4802b0] (ro float32 1.875, _globals.md); fstp dword [ebx]
      outFactor.set(toFloat32(fromDouble(ro_f32(0x4802b0))));
      return outFactor;                           // 0x420ebe: mov eax, ebx; ret 4
    }

    // Port of sub_420ec7 — PseudoC-result/sub_420ec7.c; ghidra fcn.00420ec7.c (absent); disasm 0x420ec7
    // vtable slot +0x1a4; ecx not read (arg1 per Q1, §7a); s0 = float* out (ref, §4), ret 4 (0x420ed2). Returns s0.
    /** Writes constant 1.0 into outFactor; multiplier applied to table +0x18. */
    getRiskFactor(outFactor: any): any {
      const st0 = fromInt32(1);             // 0x420eca: fld1
      outFactor.set(toFloat32(st0));              // 0x420ecf: fstp dword [eax]
      return outFactor;                           // eax = s0 at ret
    }

    // Port of sub_420ed5 — PseudoC-result/sub_420ed5.c; ghidra fcn.00420ed5.c (absent); disasm 0x420ed5
    // vtable slot +0x2c (timer event); thiscall (this, s0 = event id, read as word), ret 4 (0x42101c). Returns 1.
    onTimerEvent(eventCode: any): any {
      const dx = lo16s(eventCode);               // 0x420ee0: mov dx, word [ebp+8]
      if (dx === 0x4) {                     // 0x420ee4..0x420ee8: cmp dx, 4; jne 0x420f7c
        const var_38 = zeroInit({}, 'CPtr');  // [ebp-0x38] stack CPtr (decision X2 / X3)
        const var_34 = zeroInit({}, 'CPtr');  // [ebp-0x34] stack CPtr (decision X2 / X3)
        const var_30 = zeroInit({}, 'CPtr');  // [ebp-0x30] stack CPtr (decision X2 / X3)
        // 0x420eee..0x420ef4: push esi; ecx = [esi+0x40] (block); call [vt+0x188] (CCityBlock sub_41fe80, ret 4)
        const blk = this.field_0x40;
        this.field_0xcc = blk.getCollectorStatusFor(this) | 0;   // 0x420efa: mov [esi+0xcc], eax
        this.scanSurroundings();              // 0x420f00..0x420f04: ecx = esi; call [vt+0x5c]
        let skip: any = false;
        // 0x420f07..0x420f19: cmp dword [esi+0x14], 0; je 0x420f1b; ecx = esi; call [vt+0x190]; test eax; jne 0x420f3b
        if (this.field_0x14 !== 0) {
          if (this.getIllegalKind() !== 0) {
            skip = true;
          }
        }
        if (!skip) {
          // 0x420f1b..0x420f1f: ecx = esi; call [vt+0xf8]
          const eax_f8 = this.getMaxHitPoints();
          // 0x420f25..0x420f2b: movzx ecx, word [esi+0x20]; cmp eax, ecx; jbe 0x420f3b (unsigned)
          if (ugt(eax_f8, u16(this.field_0x20))) {
            // 0x420f2d..0x420f35: push 0; push 5; ecx = esi; call [vt+0xec] (sub_423800, ret 8)
            this.adjustHitPoints(5, 0);
          }
        }
        const eax_1 = sub_416790();         // 0x420f3b: call sub_416790 (no inputs)
        // 0x420f40..0x420f49: push eax; lea ecx,[ebp-0x34]; call sub_402cb0 (ret 4); push dword [eax]
        // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
        const s1 = sub_402cb0(var_34, eax_1).field_0x0;
        // 0x420f4b..0x420f57: lea eax,[ebp-0x38]; push eax; ecx = [esi+8]; call sub_43c150 (ret 4); push dword [eax]
        const s0 = this.field_0x8.copyGameTimeTo(var_38).field_0x0;
        const eax_2 = sub_402d20(s0, s1);   // 0x420f59..0x420f5e: call sub_402d20 (cdecl); add esp, 8
        // 0x420f61..0x420f6a: push eax; lea ecx,[ebp-0x30]; call sub_402cb0 (ret 4); push dword [eax]
        const s2 = sub_402cb0(var_30, eax_2).field_0x0;
        // 0x420f6c..0x420f72: push 4; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc); 0x420f77: jmp 0x421011
        this.field_0x8.scheduleEvent(this, 4, s2);
        return 1;                           // 0x421011: mov eax, 1
      }
      if (dx === 0x1) {                     // 0x420f7c..0x420f80: cmp dx, 1; jne 0x420f98
        // 0x420f82..0x420f92: eax = [esi+0xb4]; imul eax, eax, 0x30; cmp dword [eax+0x47ddc8], 0; jne 0x42101f
        if (ro_i32(0x47ddc8 + Math.imul(this.field_0xb4, 0x30)) !== 0) {
          return bizTimerEvent1_42101f(this);    // ---- 0x42101f ----
        }
      }
      if (dx === 0x2) {                     // 0x420f98..0x420f9c: cmp dx, 2; jne 0x421011
        // 0x420f9e..0x420fae: eax = [esi+0xb4]; imul eax, eax, 0x30; cmp dword [eax+0x47ddc8], 0; je 0x421011
        if (ro_i32(0x47ddc8 + Math.imul(this.field_0xb4, 0x30)) !== 0) {
          const var_c = zeroInit({}, 'CPtr');  // [ebp-0xc] stack CPtr (decision X2 / X3)
          const var_8 = zeroInit({}, 'CPtr');  // [ebp-0x8] stack CPtr (decision X2 / X3)
          const var_4 = zeroInit({}, 'CPtr');  // [ebp-0x4] stack CPtr (decision X2 / X3)
          this.field_0xbc = 0x64;            // 0x420fb0: mov word [esi+0xbc], 0x64
          // 0x420fb9: fld dword [0x4802a4] (ro float32 100.0, _globals.md); 0x420fbf: fstp dword [esi+0xc0]
          this.field_0xc0 = toFloat32(fromDouble(ro_f32(0x4802a4)));
          if (this.field_0x14 === 0) {       // 0x420fc5..0x420fc9: cmp dword [esi+0x14], 0; jne 0x420fd5
            this.collectIncome();         // 0x420fcb..0x420fcf: ecx = esi; call [vt+0x184]
          }
          const eax_3 = sub_402cd0();       // 0x420fd5: call sub_402cd0 (no inputs)
          // 0x420fda..0x420fe3: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); push dword [eax]
          // (this dword stays on the stack as sub_402d20's 2nd cdecl arg, _abi.md §8)
          const s1_2 = sub_402cb0(var_8, eax_3).field_0x0;
          // 0x420fe5..0x420ff1: lea eax,[ebp-0xc]; push eax; ecx = [esi+8]; call sub_43c150 (ret 4); push dword [eax]
          const s0_2 = this.field_0x8.copyGameTimeTo(var_c).field_0x0;
          const eax_4 = sub_402d20(s0_2, s1_2);   // 0x420ff3..0x420ff8: call sub_402d20 (cdecl); add esp, 8
          // 0x420ffb..0x421004: push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); push dword [eax]
          const s2_2 = sub_402cb0(var_4, eax_4).field_0x0;
          // 0x421006..0x42100c: push 2; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
          this.field_0x8.scheduleEvent(this, 2, s2_2);
        }
      }
      return 1;                             // 0x421011: mov eax, 1
    }

    // Port of sub_4211f0 — PseudoC-result/sub_4211f0.c; ghidra fcn.004211f0.c (absent); disasm 0x4211f0
    // vtable slot +0x74 (SetOwner); thiscall (this, newOwner), ret 4 (0x4212bf).
    setOwner(owner: any): any {
      const ecx = this.field_0x14;           // 0x421201: mov ecx, [ebx+0x14]
      if (ecx !== owner) {                    // 0x421204..0x421206: cmp ecx, edi; je 0x4212ad
        let esi: any = 0;                        // 0x42120c: xor esi, esi
        // 0x42120e..0x421210: test ecx, ecx; je 0x421270
        if (ecx !== 0) {
          // 0x421212..0x42121f: ecx = [ebx+8]; call sub_43c184; ecx = [ebx+0x14]; cmp eax, ecx; jne 0x421270
          const eax_1 = this.field_0x8.getLocalPlayer();
          const own = this.field_0x14;
          if (eax_1 === own) {
            // 0x421221..0x421228: edx = [ecx]; call [edx+0x54] (CPlayer sub_432b60); test eax, eax; je 0x421270
            if (own.vt54() !== 0) {
              // 0x42122a..0x421230: push 4; push ebx; ecx = [ebx+8]; call sub_43ae84 (ret 8)
              this.field_0x8.removeFromCategoryList(this, 4);
              // 0x421235..0x421239: ecx = ebx; call [vt+0x18] (GetName); 0x42123c: push eax
              // (stays on the stack as sprintf's 3rd arg: sub_467000 pops only its own 2 slots, ret 8)
              const eax_name = this.getTypeName();
              // 0x42123d..0x421245: push esi (= 0); push 0x1e; ecx = 0x4a0cc0; call sub_467000
              const eax_fmt = sub_467000(G.data_4a0cc0, 0x1e, esi);
              // 0x42124a..0x421252: push eax; lea ecx,[ebp-0x100]; push ecx; call sub_46956c (sprintf)
              // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
              const var_100 = new Int8Array(0x100);   // stack char[0x100] at [ebp-0x100]
              sub_46956c(var_100, eax_fmt, eax_name);
              // 0x421257..0x421263: lea ecx,[ebp-0x100]; push ecx; push dword [ebx+0x28]; push 1; call sub_408a70
              sub_408a70(1, this.field_0x28, var_100);
              esi = 1;                      // 0x421268: mov esi, 1
              // 0x42126d: add esp, 0x18 (sprintf's 3 + sub_408a70's 3 slots)
            }
          }
        }
        // ---- 0x421270 ----
        // 0x421270..0x42127a: ecx = [ebx+8]; call sub_43c184; cmp eax, edi; jne 0x42128c
        if (this.field_0x8.getLocalPlayer() === owner) {
          // 0x42127c..0x421282: push 4; push ebx; ecx = [ebx+8]; call sub_43ae61 (ret 8)
          this.field_0x8.addToCategoryList(this, 4);
          esi = 1;                          // 0x421287: mov esi, 1
        }
        if (this.field_0x14 === 0) {         // 0x42128c..0x421290: cmp dword [ebx+0x14], 0; jne 0x42129c
          this.field_0xa8 = 0;               // 0x421292: mov dword [ebx+0xa8], 0
        }
        this.field_0x14 = owner;               // 0x42129c: mov [ebx+0x14], edi
        if (esi !== 0) {                    // 0x42129f..0x4212a1: test esi, esi; je 0x4212ad
          this.updateRelation();            // 0x4212a3..0x4212a7: ecx = ebx; call [vt+0xe0]
        }
      }
      // ---- 0x4212ad ----
      // 0x4212ad..0x4212b3: push ebx; ecx = [ebx+0x40] (block); call [vt+0x178] (CCityBlock sub_41fc15, ret 4)
      const blk = this.field_0x40;
      return blk.ensureCollectorFor(this);   // eax = its result at ret 4 (0x4212bf)
    }

    // Port of sub_421370 — PseudoC-result/sub_421370.c; ghidra fcn.00421370.c (absent); disasm 0x421370
    // vtable slot +0x10 (draw info panel); thiscall (this, panel, s1), ret 8 (0x421825); [ebp+0xc] is not read.
    // edi = this. [ebp-0x11c..ebp-0x1d] is a char[0x100] sprintf buffer; [ebp-0x1c] a word counter.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x11c] in the sprintf calls below
      // (X8, unbounded sprintf); an overflow would run into the locals at [ebp-0x1c..ebp-0x4].
      const var_11c = new Int8Array(0x100); // stack char[0x100] at [ebp-0x11c..ebp-0x1d]
      // 0x42137e..0x42138d: xor ebx, ebx; loop push ebx; ecx = [ebp+8]; call sub_437760; inc ebx; cmp ebx, 6; jb
      // sub_437760 takes only its stack arg (_abi.json params [s0]); ecx = panel is not read.
      for (let ebx: any = 0; ult(ebx, 6); ebx = (ebx + 1) | 0) {
        sub_437760(ebx);
      }
      // 0x42138f..0x421394: lea eax,[edi+8]; ecx = [eax]; [ebp-0x14] = eax (&this->field_0x8, a local alias that is
      // only dereferenced: every `*[ebp-0x14]` below reads edi.field_0x8)
      tail: {
        // 0x421397..0x4213a8: call sub_43c184; cmp eax, [edi+0x14]; jne 0x4213ae; cmp dword [edi+0xc4], 0; je 0x421828
        if (this.field_0x8.getLocalPlayer() === this.field_0x14 && this.field_0xc4 === 0) {
          // ---- 0x421828 ----
          // 0x421828..0x42183d: cmp dword [0x48029c], 0; je 0x421a15; cmp word [0x4802a0], 0; je 0x421a15
          if (G.data_48029c !== 0 && lo16s(G.data_4802a0) !== 0) {
            if (G.data_48029c !== this) {    // 0x421843..0x421849: cmp [0x48029c], edi; jne 0x421802
              break tail;
            }
            if (lo16s(G.data_4802a0) === 0) {   // 0x42184b..0x421853: cmp word [0x4802a0], 0; je 0x421802
              break tail;
            }
            // 0x421855..0x42185b: xor ecx, ecx; mov word [ebp-0x1c], cx; mov esi, ecx
            let var_1c: any = 0;                 // [ebp-0x1c] word counter (stored as u16)
            let esi: any = 0;                    // only si is incremented, so esi's upper 16 bits stay 0
            // 0x42185d..0x421860: lea ecx,[edi+0x14]; [ebp-0x18] = ecx (alias of &this->field_0x14, only dereferenced)
            do {
              // ---- 0x421863 ----
              // 0x421863..0x421872: movsx ecx, si; imul ecx, ecx, 0x30; lea ebx,[ecx+0x47dde4]; [ebp-0x10] = ecx
              const var_10 = Math.imul(lo16s(esi), 0x30);
              const ebx_e = (var_10 + 0x47dde4) | 0;   // table entry +0x24 (category)
              next: {
                if (ro_i32(ebx_e) !== 3) {  // 0x42186f..0x421875: cmp dword [ebx], 3; je 0x42188a
                  // 0x421877..0x421884: ecx = [edi+0x40] (block); call [vt+0x16c]; cmp eax, [ebx]; jne 0x4219e1
                  const blk = this.field_0x40;
                  if (blk.vt16c() !== ro_i32(ebx_e)) {
                    break next;
                  }
                }
                // 0x42188a..0x4218a2: edx = [var_10 + 0x47ddcc]; eax = [edi+0xb4]; imul eax, eax, 0x30;
                // cmp edx, [eax+0x47ddcc]; jne 0x4219e1
                if (ro_i32(var_10 + 0x47ddcc) !== ro_i32(0x47ddcc + Math.imul(this.field_0xb4, 0x30))) {
                  break next;
                }
                // 0x4218a8..0x4218b7: edx = [var_10 + 0x47ddd0]; movsx eax, word [0x4802a0]; cmp edx, eax; jne 0x4219e1
                if (ro_i32(var_10 + 0x47ddd0) !== lo16s(G.data_4802a0)) {
                  break next;
                }
                // 0x4218bd..0x4218ce: movsx edx, si; push edx; ecx = [edi+0x14]; call [vt+0xcc] (CPlayer sub_431244,
                // ret 4); test eax, eax; je 0x4219e1
                const own = this.field_0x14;
                if (own.vtcc(lo16s(esi)) === 0) {
                  break next;
                }
                // 0x4218d4..0x4218d9: cmp word [ebp-0x1c], 5; jae 0x4219dd (unsigned)
                if (ult(var_1c & 0xffff, 5)) {
                  // 0x4218df..0x4218ea: movsx ecx, si; push ecx; ecx = *[ebp-0x18] (= [edi+0x14]); call [vt+0xd0]
                  // (CPlayer sub_4313c6, ret 4); 0x4218f0: mov ebx, eax
                  const own2 = this.field_0x14;
                  const ebx_n = own2.vtd0(lo16s(esi));
                  if (ebx_n < 1) {          // 0x4218f2..0x4218f5: cmp ebx, 1; jge 0x421935 (signed)
                    // 0x4218f7..0x421905: ecx = [ebp-0x10]; push dword [ecx+0x47ddc4]; call sub_408ad0; add esp, 4
                    const eax_s = sub_408ad0(ro_i32(var_10 + 0x47ddc4));
                    // 0x421908..0x42191b: push eax; push dword [var_10 + 0x47ddc0] (name char*); push 9; push 0x1e;
                    // ecx = 0x4a0cc0; call sub_467000 (pops its 2 slots; the name and eax stay as sprintf args)
                    const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 9);
                    // 0x421920..0x42192d: push eax; lea ecx,[ebp-0x11c]; push ecx; call sub_46956c; add esp, 0x10
                    sub_46956c(var_11c, eax_f, ro_u32(var_10 + 0x47ddc0), eax_s);
                  } else if (ebx_n === 1) { // 0x421935..0x421938: cmp ebx, 1; jne 0x42197b
                    // 0x42193a..0x421946: movsx ecx, si; imul ecx, ecx, 0x30; push dword [ecx+0x47ddc4]; [ebp-8] = ecx
                    const var_8 = Math.imul(lo16s(esi), 0x30);
                    const eax_s = sub_408ad0(ro_i32(var_8 + 0x47ddc4));   // 0x421949..0x42194e: call sub_408ad0; add esp, 4
                    // 0x421951..0x421964: push eax; push dword [var_8 + 0x47ddc0]; push 0xa; push 0x1e; ecx = 0x4a0cc0;
                    // call sub_467000
                    const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0xa);
                    // 0x421969..0x421976: push eax; lea ecx,[ebp-0x11c]; push ecx; call sub_46956c; add esp, 0x10
                    sub_46956c(var_11c, eax_f, ro_u32(var_8 + 0x47ddc0), eax_s);
                  } else {
                    // 0x42197b..0x421988: push ebx; movsx ecx, si; imul ecx, ecx, 0x30; push dword [ecx+0x47ddc4]; [ebp-4] = ecx
                    const var_4 = Math.imul(lo16s(esi), 0x30);
                    const eax_s = sub_408ad0(ro_i32(var_4 + 0x47ddc4));   // 0x42198b..0x421990: call sub_408ad0; add esp, 4
                    // 0x421993..0x4219a6: push eax; push dword [var_4 + 0x47ddc0]; push 0xb; push 0x1e; ecx = 0x4a0cc0;
                    // call sub_467000
                    const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0xb);
                    // 0x4219ab..0x4219b8: push eax; lea ecx,[ebp-0x11c]; push ecx; call sub_46956c; add esp, 0x14
                    sub_46956c(var_11c, eax_f, ro_u32(var_4 + 0x47ddc0), eax_s, ebx_n);
                  }
                  // ---- 0x4219bb ----
                  // 0x4219bb..0x4219d8: push 0x75; push &[ebp-0x11c]; push 0xad4; movsx ecx, word [ebp-0x1c]; push ecx;
                  // ecx = esi; add cx, 0x1e; push ecx; ecx = [ebp+8] (not read by sub_4383b0, _abi.json); call sub_4383b0
                  // (esi's upper 16 bits are 0, so the pushed dword is (si + 0x1e) & 0xffff)
                  sub_4383b0((esi + 0x1e) & 0xffff, lo16s(var_1c), 0xad4, var_11c, 0x75);
                }
                var_1c = (var_1c + 1) & 0xffff;   // ---- 0x4219dd ----: inc word [ebp-0x1c]
              }
              // ---- 0x4219e1 ----
              esi = (esi + 1) & 0xffff;     // 0x4219e1: inc si
            } while (ult(esi & 0xffff, 0xa1));   // 0x4219e3..0x4219e8: cmp si, 0xa1; jb 0x421863 (unsigned)
            // 0x4219ee..0x4219f9: push 0x72; push 0xc; push 0x1e; ecx = 0x4a0cc0; call sub_467000
            const eax_c = sub_467000(G.data_4a0cc0, 0x1e, 0xc);
            // 0x4219fe..0x421a0b: push eax; push 0xade; push 5; push 8; ecx = [ebp+8]; call sub_4383b0
            // (0x72 pushed at 0x4219ee is its 5th stack arg, _abi.md §8)
            sub_4383b0(8, 5, 0xade, eax_c, 0x72);
            break tail;                     // 0x421a10: jmp 0x421802
          }
          // ---- 0x421a15 ----
          // 0x421a15..0x421a21: ecx = edi; call [vt+0x190]; test eax, eax; jne 0x421ad1
          if (this.getIllegalKind() === 0) {
            // 0x421a27..0x421a44: push 0x72; push 1; push 0x1e; ecx = 0x4a0cc0; call sub_467000; push eax; push 0xadc;
            // push 0; push 3; ecx = [ebp+8]; call sub_4383b0
            sub_4383b0(3, 0, 0xadc, sub_467000(G.data_4a0cc0, 0x1e, 1), 0x72);
            // 0x421a49..0x421a66: push 0x72; push 2; push 0x1e; call sub_467000; push eax; push 0xae2; push 1; push 4; call sub_4383b0
            sub_4383b0(4, 1, 0xae2, sub_467000(G.data_4a0cc0, 0x1e, 2), 0x72);
            // 0x421a6b..0x421a88: push 0x72; push 3; push 0x1e; call sub_467000; push eax; push 0xae0; push 2; push 5; call sub_4383b0
            sub_4383b0(5, 2, 0xae0, sub_467000(G.data_4a0cc0, 0x1e, 3), 0x72);
            // 0x421a8d..0x421aaa: push 0x72; push 4; push 0x1e; call sub_467000; push eax; push 0xada; push 3; push 6; call sub_4383b0
            sub_4383b0(6, 3, 0xada, sub_467000(G.data_4a0cc0, 0x1e, 4), 0x72);
            // 0x421aaf..0x421acc: push 0x72; push 5; push 0x1e; call sub_467000; push eax; push 0xae4; push 4; push 7; call sub_4383b0
            sub_4383b0(7, 4, 0xae4, sub_467000(G.data_4a0cc0, 0x1e, 5), 0x72);
          }
          // ---- 0x421ad1 ----
          // 0x421ad1..0x421ad5: ecx = edi; call [vt+0xf4]; 0x421adb: push eax
          const eax_f4 = this.getHitPoints();
          // 0x421adc..0x421ae6: ecx = edi; call [vt+0xf8]; mov ecx, eax
          const ecx_f8 = this.getMaxHitPoints();
          // 0x421ae8..0x421aeb: pop eax; cmp eax, ecx; jae 0x421b5c (unsigned)
          if (ult(eax_f4, ecx_f8)) {
            // 0x421aed..0x421af9: ecx = edi; call [vt+0x190]; test eax, eax; je 0x421b5c
            if (this.getIllegalKind() !== 0) {
              const eax_160 = this.getRepairCost();   // 0x421afb..0x421aff: call [vt+0x160]; 0x421b05: push eax
              const ecx_1 = this.getMaxHitPoints();      // 0x421b06..0x421b12: call [vt+0xf8]; mov ecx, eax; push ecx
              const eax_2 = this.getHitPoints();      // 0x421b13..0x421b17: call [vt+0xf4]
              const ecx_2 = (ecx_1 - eax_2) | 0;        // 0x421b1d..0x421b1e: pop ecx; sub ecx, eax
              const eax_p = Math.imul(eax_160, ecx_2);  // 0x421b20..0x421b21: pop eax; imul ecx (low 32 bits used)
              // 0x421b23..0x421b2d: push eax; push 6; push 0x1e; ecx = 0x4a0cc0; call sub_467000
              const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 6);
              // 0x421b32..0x421b3a: push eax; lea eax,[ebp-0x11c]; push eax; call sub_46956c
              sub_46956c(var_11c, eax_f, eax_p);
              // 0x421b3f..0x421b54: push 0x72; push &[ebp-0x11c]; push 0xad6; push 5; push 1; ecx = [ebp+8]; call sub_4383b0
              sub_4383b0(1, 5, 0xad6, var_11c, 0x72);
              // 0x421b59: add esp, 0xc (sprintf's 3 slots)
            }
          }
          // ---- 0x421b5c ----
          // 0x421b5c..0x421b60: ecx = edi; call [vt+0xf4]; 0x421b66: push eax
          const eax_f4b = this.getHitPoints();
          // 0x421b67..0x421b71: ecx = edi; call [vt+0xf8]; mov ecx, eax
          const ecx_f8b = this.getMaxHitPoints();
          // 0x421b73..0x421b76: pop eax; cmp eax, ecx; jne 0x421bd9
          if (eax_f4b === ecx_f8b) {
            // 0x421b78..0x421b84: ecx = edi; call [vt+0x190]; test eax, eax; je 0x421bd9
            if (this.getIllegalKind() !== 0) {
              // 0x421b86..0x421b8f: eax = [edi+0xb4]; imul eax, eax, 0x30; fild dword [eax+0x47ddc4]
              const st0 = fromInt32(ro_i32(0x47ddc4 + Math.imul(this.field_0xb4, 0x30)));
              // 0x421b95: fmul qword [0x4802b4] (ro float64 0.5, _globals.md); 0x421b9b: call sub_469efb (ST0 -> int32, chop)
              const eax_h = sub_469efb(mul(st0, fromDouble(ro_f64(0x4802b4))));
              // 0x421ba0..0x421baa: push eax; push 7; push 0x1e; ecx = 0x4a0cc0; call sub_467000
              const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 7);
              // 0x421baf..0x421bb7: push eax; lea eax,[ebp-0x11c]; push eax; call sub_46956c
              sub_46956c(var_11c, eax_f, eax_h);
              // 0x421bbc..0x421bd1: push 0x73; push &[ebp-0x11c]; push 0xd47; push 5; push 0xb; ecx = [ebp+8]; call sub_4383b0
              sub_4383b0(0xb, 5, 0xd47, var_11c, 0x73);
              // 0x421bd6: add esp, 0xc (sprintf's 3 slots)
            }
          }
          // ---- 0x421bd9 ----
          // 0x421bd9..0x421bea: ecx = edi; call [vt+0x1a8]; mov ecx, 4; cmp eax, ecx; jne 0x421802
          if (this.getBusinessCategory() !== 4) {
            break tail;
          }
          // 0x421bf0..0x421bfd: ecx = [edi+0x14] (owner); call [vt+0x8c] (CPlayer sub_431e63); cmp eax, edi; je 0x421802
          const own3 = this.field_0x14;
          if (own3.vt8c() === this) {
            break tail;
          }
          // 0x421c03..0x421c0f: ecx = edi; call [vt+0xa0]; test eax, eax; je 0x421c2c
          if (this.getCurrentCommand() !== 0) {
            // 0x421c11..0x421c1b: ecx = edi; call [vt+0xa0]; mov ebx, eax
            const ebx_a0 = this.getCurrentCommand();
            // 0x421c1d..0x421c26: ecx = ebx; call [vt+0x50]; cmp al, 0x16; jne 0x421802 (low byte only)
            if ((ebx_a0.vt50() & 0xff) !== 0x16) {
              break tail;
            }
          }
          // ---- 0x421c2c ----
          // 0x421c2c..0x421c37: push 0x70; push 8; push 0x1e; ecx = 0x4a0cc0; call sub_467000
          const eax_8 = sub_467000(G.data_4a0cc0, 0x1e, 8);
          // 0x421c3c..0x421c49: push eax; push 0xd45; push 4; push 0xc; ecx = [ebp+8]; call sub_4383b0; 0x421c4e: jmp 0x421802
          sub_4383b0(0xc, 4, 0xd45, eax_8, 0x70);
          break tail;
        }
        // ---- 0x4213ae ----
        // 0x4213ae..0x4213bb: ecx = *[ebp-0x14]; call sub_43c184; cmp eax, [edi+0x14]; je 0x421802
        if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
          break tail;
        }
        if (this.field_0x18 === 5) {         // 0x4213c1..0x4213c5: cmp dword [edi+0x18], 5; je 0x421802
          break tail;
        }
        // 0x4213cb..0x4213d7: eax = [edi+0xd4]; cmp eax, [edi+0xb4]; jne 0x421802
        if (this.field_0xd4 !== this.field_0xb4) {
          break tail;
        }
        L42176e: {
          // 0x4213dd..0x4213e9: ecx = edi; call [vt+0x190]; test eax, eax; je 0x42176e
          if (this.getIllegalKind() === 0) {
            break L42176e;
          }
          L42160e: {
            L421532: {
              // ---- 0x4213ef ---- vt+0x16c == 0 && sub_4212c2(+0xb4) == 0 && player->vt[0xb8](0x26)
              if (this.getDistrictClass() === 0) {              // 0x4213ef..0x4213fb: call [vt+0x16c]; test; jne 0x42142f
                if (sub_4212c2(this.field_0xb4) === 0) {        // 0x4213fd..0x42140d: push [edi+0xb4]; call sub_4212c2; add esp,4; test; jne
                  // 0x42140f..0x421421: push 0x26; ecx = *[ebp-0x14]; call sub_43c184 (pops nothing); mov ebx, eax;
                  // ecx = ebx; call [vt+0xb8] (CPlayer sub_4310a0, ret 4): the 0x26 is its stack arg (_abi.md §8)
                  const ebx_p = this.field_0x8.getLocalPlayer();
                  if (ebx_p.vtb8(0x26) !== 0) { // 0x421427..0x421429: test eax, eax; jne 0x421532
                    break L421532;
                  }
                }
              }
              // ---- 0x42142f ---- vt+0x16c == 0 && sub_4212c2 == 1 && vt[0xb8](0x2b)
              if (this.getDistrictClass() === 0) {              // 0x42142f..0x42143b
                if (sub_4212c2(this.field_0xb4) === 1) {        // 0x42143d..0x42144e: cmp eax, 1; jne 0x421470
                  // 0x421450..0x421462: push 0x2b; ecx = *[ebp-0x14]; call sub_43c184; mov esi, eax; call [vt+0xb8]
                  const esi_p = this.field_0x8.getLocalPlayer();
                  if (esi_p.vtb8(0x2b) !== 0) { // 0x421468..0x42146a: jne 0x421532
                    break L421532;
                  }
                }
              }
              // ---- 0x421470 ---- vt+0x16c == 0 && sub_4212c2 == 2 && vt[0xb8](0x2f)
              if (this.getDistrictClass() === 0) {              // 0x421470..0x42147c
                if (sub_4212c2(this.field_0xb4) === 2) {        // 0x42147e..0x42148f: cmp eax, 2; jne 0x4214af
                  // 0x421491..0x4214a1: push 0x2f; ecx = *[ebp-0x14]; call sub_43c184; ecx = eax; call [vt+0xb8]
                  const p_2f = this.field_0x8.getLocalPlayer();
                  if (p_2f.vtb8(0x2f) !== 0) {   // 0x4214a7..0x4214a9: jne 0x421532
                    break L421532;
                  }
                }
              }
              // ---- 0x4214af ---- vt+0x16c == 1 && sub_4212c2 == 0 && vt[0xb8](0x32)
              if (this.getDistrictClass() === 1) {              // 0x4214af..0x4214bc: cmp eax, 1; jne 0x4214ea
                if (sub_4212c2(this.field_0xb4) === 0) {        // 0x4214be..0x4214ce: test eax, eax; jne 0x4214ea
                  // 0x4214d0..0x4214e0: push 0x32; ecx = *[ebp-0x14]; call sub_43c184; ecx = eax; call [vt+0xb8]
                  const p_32 = this.field_0x8.getLocalPlayer();
                  if (p_32.vtb8(0x32) !== 0) {   // 0x4214e6..0x4214e8: jne 0x421532
                    break L421532;
                  }
                }
              }
              // ---- 0x4214ea ---- vt+0x16c == 1 && sub_4212c2 == 1 && vt[0xb8](0x35), else 0x42160e
              if (this.getDistrictClass() !== 1) {              // 0x4214ea..0x4214f7: cmp eax, 1; jne 0x42160e
                break L42160e;
              }
              if (sub_4212c2(this.field_0xb4) !== 1) {          // 0x4214fd..0x42150e: cmp eax, 1; jne 0x42160e
                break L42160e;
              }
              // 0x421514..0x421524: push 0x35; ecx = *[ebp-0x14]; call sub_43c184; ecx = eax; call [vt+0xb8]
              const p_35 = this.field_0x8.getLocalPlayer();
              if (p_35.vtb8(0x35) === 0) {       // 0x42152a..0x42152c: test eax, eax; je 0x42160e
                break L42160e;
              }
            }
            // ---- 0x421532 ----
            let ebx_v: any;
            // 0x421532..0x42153d: push [edi+0xb4]; call sub_4212c2; add esp, 4
            const eax_c = sub_4212c2(this.field_0xb4);
            if (eax_c === 0) {              // 0x421540..0x421542: test eax, eax; je 0x42154b
              // 0x42154b..0x421557: ecx = edi; call [vt+0x16c]; test eax, eax; jne 0x421568
              if (this.getDistrictClass() === 0) {
                // 0x421559..0x421564: fld dword [0x4801e4] (ro float32 18.0, _globals.md); call sub_469efb; mov ebx, eax
                ebx_v = sub_469efb(fromDouble(ro_f32(0x4801e4)));
              } else {
                // 0x421568..0x421573: fld dword [0x480274] (ro float32 100.0, _globals.md); call sub_469efb; mov ebx, eax
                ebx_v = sub_469efb(fromDouble(ro_f32(0x480274)));
              }
            } else if (eax_c === 1) {       // 0x421544..0x421547: cmp eax, 1; je 0x421577
              // 0x421577..0x421583: ecx = edi; call [vt+0x16c]; test eax, eax; jne 0x421594
              if (this.getDistrictClass() === 0) {
                // 0x421585..0x421590: fld dword [0x480220] (ro float32 30.0, _globals.md); call sub_469efb; mov ebx, eax
                ebx_v = sub_469efb(fromDouble(ro_f32(0x480220)));
              } else {
                // 0x421594..0x42159f: fld dword [0x480298] (ro float32 160.0, _globals.md); call sub_469efb; mov ebx, eax
                ebx_v = sub_469efb(fromDouble(ro_f32(0x480298)));
              }
            } else {
              // 0x421549: jmp 0x4215a3; 0x4215a3..0x4215ae: fld dword [0x480250] (ro float32 40.0); call sub_469efb; mov ebx, eax
              ebx_v = sub_469efb(fromDouble(ro_f32(0x480250)));
            }
            // ---- 0x4215b0 ----
            if (ebx_v > 1) {                // 0x4215b0..0x4215b3: cmp ebx, 1; jle 0x4215d6 (signed)
              // 0x4215b5..0x4215bf: push ebx; push 0xd; push 0x1e; ecx = 0x4a0cc0; call sub_467000
              const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0xd);
              // 0x4215c4..0x4215d1: push eax; lea ecx,[ebp-0x11c]; push ecx; call sub_46956c; add esp, 0xc
              sub_46956c(var_11c, eax_f, ebx_v);
            } else {
              // 0x4215d6..0x4215df: push 0xe; push 0x1e; ecx = 0x4a0cc0; call sub_467000
              const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0xe);
              // 0x4215e4..0x4215f1: push eax; lea eax,[ebp-0x11c]; push eax; call sub_46956c; add esp, 8
              sub_46956c(var_11c, eax_f);
            }
            // ---- 0x4215f4 ----
            // 0x4215f4..0x421609: push 0x75; push &[ebp-0x11c]; push 0xad8; push 5; push 2; ecx = [ebp+8]; call sub_4383b0
            sub_4383b0(2, 5, 0xad8, var_11c, 0x75);
          }
          // ---- 0x42160e ----
          L4216cc: {
            // vt+0x16c == 0 && sub_4212c2(+0xb4) == 0 && player->vt[0xb8](0x14)
            if (this.getDistrictClass() === 0) {                // 0x42160e..0x42161a: call [vt+0x16c]; test; jne 0x42164c
              if (sub_4212c2(this.field_0xb4) === 0) {          // 0x42161c..0x42162c: test eax, eax; jne 0x42164c
                // 0x42162e..0x42163e: push 0x14; ecx = [edi+8]; call sub_43c184; mov ebx, eax; call [vt+0xb8]
                const ebx_p = this.field_0x8.getLocalPlayer();
                if (ebx_p.vtb8(0x14) !== 0) {   // 0x421644..0x421646: jne 0x4216cc
                  break L4216cc;
                }
              }
            }
            // ---- 0x42164c ---- vt+0x16c == 0 && sub_4212c2 == 1 && vt[0xb8](0x18)
            if (this.getDistrictClass() === 0) {                // 0x42164c..0x421658
              if (sub_4212c2(this.field_0xb4) === 1) {          // 0x42165a..0x42166b: cmp eax, 1; jne 0x421687
                // 0x42166d..0x42167d: push 0x18; ecx = [edi+8]; call sub_43c184; mov esi, eax; call [vt+0xb8]
                const esi_p = this.field_0x8.getLocalPlayer();
                if (esi_p.vtb8(0x18) !== 0) {   // 0x421683..0x421685: jne 0x4216cc
                  break L4216cc;
                }
              }
            }
            // ---- 0x421687 ---- vt+0x16c == 0 && sub_4212c2 == 2 && vt[0xb8](0x1d), else 0x42176e
            if (this.getDistrictClass() !== 0) {                // 0x421687..0x421693: test eax, eax; jne 0x42176e
              break L42176e;
            }
            if (sub_4212c2(this.field_0xb4) !== 2) {            // 0x421699..0x4216aa: cmp eax, 2; jne 0x42176e
              break L42176e;
            }
            // 0x4216b0..0x4216be: push 0x1d; ecx = [edi+8]; call sub_43c184; ecx = eax; call [vt+0xb8]
            const p_1d = this.field_0x8.getLocalPlayer();
            if (p_1d.vtb8(0x1d) === 0) {         // 0x4216c4..0x4216c6: test eax, eax; je 0x42176e
              break L42176e;
            }
          }
          // ---- 0x4216cc ----
          let ebx_w: any;
          // 0x4216cc..0x4216d7: push [edi+0xb4]; call sub_4212c2; add esp, 4
          const eax_d = sub_4212c2(this.field_0xb4);
          if (eax_d === 0) {                // 0x4216da..0x4216dc: test eax, eax; je 0x4216e5
            // 0x4216e5..0x4216f0: fld dword [0x48010c] (ro float32 36.0, _globals.md); call sub_469efb; mov ebx, eax
            ebx_w = sub_469efb(fromDouble(ro_f32(0x48010c)));
          } else if (eax_d === 1) {         // 0x4216de..0x4216e1: cmp eax, 1; je 0x4216f4
            // 0x4216f4..0x4216ff: fld dword [0x48013c] (ro float32 60.0, _globals.md); call sub_469efb; mov ebx, eax
            ebx_w = sub_469efb(fromDouble(ro_f32(0x48013c)));
          } else {
            // 0x4216e3: jmp 0x421703; 0x421703..0x42170e: fld dword [0x480178] (ro float32 80.0); call sub_469efb; mov ebx, eax
            ebx_w = sub_469efb(fromDouble(ro_f32(0x480178)));
          }
          // ---- 0x421710 ----
          if (ebx_w > 1) {                  // 0x421710..0x421713: cmp ebx, 1; jle 0x421736 (signed)
            // 0x421715..0x42171f: push ebx; push 0xf; push 0x1e; ecx = 0x4a0cc0; call sub_467000
            const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0xf);
            // 0x421724..0x421731: push eax; lea ecx,[ebp-0x11c]; push ecx; call sub_46956c; add esp, 0xc
            sub_46956c(var_11c, eax_f, ebx_w);
          } else {
            // 0x421736..0x42173f: push 0x10; push 0x1e; ecx = 0x4a0cc0; call sub_467000
            const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0x10);
            // 0x421744..0x421751: push eax; lea eax,[ebp-0x11c]; push eax; call sub_46956c; add esp, 8
            sub_46956c(var_11c, eax_f);
          }
          // ---- 0x421754 ----
          // 0x421754..0x421769: push 0x75; push &[ebp-0x11c]; push 0xdb3; push 4; push 0xe; ecx = [ebp+8]; call sub_4383b0
          sub_4383b0(0xe, 4, 0xdb3, var_11c, 0x75);
        }
        // ---- 0x42176e ----
        // 0x42176e..0x42177e: push 0x15; ecx = [edi+8]; call sub_43c184 (pops nothing); mov ebx, eax; ecx = ebx;
        // call [vt+0xb8] (the 0x15 is its stack arg, _abi.md §8)
        const ebx_15 = this.field_0x8.getLocalPlayer();
        if (ebx_15.vtb8(0x15) === 0) {   // 0x421784..0x421786: test eax, eax; je 0x421802
          break tail;
        }
        // 0x421788..0x421795: ecx = [edi+0x40] (block); call [vt+0x18c]; test eax, eax; je 0x421802
        const blk2 = this.field_0x40;
        if (blk2.vt18c() === 0) {
          break tail;
        }
        // 0x421797..0x4217a2: fld dword [0x480118] (ro float32 60.0, _globals.md); call sub_469efb; mov ebx, eax
        const ebx_x = sub_469efb(fromDouble(ro_f32(0x480118)));
        if (ebx_x > 1) {                    // 0x4217a4..0x4217a7: cmp ebx, 1; jle 0x4217ca (signed)
          // 0x4217a9..0x4217b3: push ebx; push 0x11; push 0x1e; ecx = 0x4a0cc0; call sub_467000
          const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0x11);
          // 0x4217b8..0x4217c5: push eax; lea ecx,[ebp-0x11c]; push ecx; call sub_46956c; add esp, 0xc
          sub_46956c(var_11c, eax_f, ebx_x);
        } else {
          // 0x4217ca..0x4217d3: push 0x12; push 0x1e; ecx = 0x4a0cc0; call sub_467000
          const eax_f = sub_467000(G.data_4a0cc0, 0x1e, 0x12);
          // 0x4217d8..0x4217e5: push eax; lea eax,[ebp-0x11c]; push eax; call sub_46956c; add esp, 8
          sub_46956c(var_11c, eax_f);
        }
        // 0x4217e8..0x4217fd: push 0x75; push &[ebp-0x11c]; push 0xd43; push 3; push 9; ecx = [ebp+8]; call sub_4383b0
        sub_4383b0(9, 3, 0xd43, var_11c, 0x75);
      }
      // ---- 0x421802 ----
      // 0x421802..0x421812: push -1; push 0x1e8; push 0x113; ecx = edi; call [vt+0x68].
      // vt+0x68 = sub_422158 pops nothing (plain ret), so the three dwords stay on the stack and become
      // sub_437780's stack args 2..4 (_abi.md §8, 0x42181a).
      const eax_68 = this.getSpriteId();
      // 0x421815..0x42181a: cwde; push eax; ecx = [ebp+8]; call sub_437780 (ret 0x10)
      return sub_437780(surface, lo16s(eax_68), 0x113, 0x1e8, -1);
    }

    // Port of sub_421c53 — PseudoC-result/sub_421c53.c; ghidra fcn.00421c53.c (absent); disasm 0x421c53
    // vtable slot +0x0 (GetKind); ecx not read (arg1 per Q1, §7a); plain ret (0x421c59).
    getKind(): any {
      return 0;                             // 0x421c56: xor eax, eax
    }

    // Port of sub_421c60 — PseudoC-result/sub_421c60.c; ghidra fcn.00421c60.c (absent); disasm 0x421c60
    // vtable slot +0x19c; fastcall (this), plain ret (0x421c7c). Returns table[+0xb4].+0x0c.
    /** Tier/class value (table +0x0c, 1..4) of the business type. */
    getBusinessTier(): any {
      // 0x421c67..0x421c73: eax = [this+0xb4]; imul eax, eax, 0x30; mov eax, [eax+0x47ddcc]
      return ro_i32(0x47ddcc + Math.imul(this.field_0xb4, 0x30));
    }

    // Port of sub_421c80 — PseudoC-result/sub_421c80.c; ghidra fcn.00421c80.c (absent); disasm 0x421c80
    // vtable slot +0x174; fastcall (this), plain ret (0x421c9c). Returns table[+0xb4].+0x04.
    /** Price (table +0x04) of the current business type. */
    getBusinessPrice(): any {
      // 0x421c87..0x421c93: eax = [this+0xb4]; imul eax, eax, 0x30; mov eax, [eax+0x47ddc4]
      return ro_i32(0x47ddc4 + Math.imul(this.field_0xb4, 0x30));
    }

    // Port of sub_421ca0 — PseudoC-result/sub_421ca0.c; ghidra fcn.00421ca0.c (absent); disasm 0x421ca0
    // vtable slot +0x178; fastcall (this), plain ret (0x421cbc). Returns table[+0xb4].+0x04 (same code as sub_421c80).
    /** Price (table +0x04) of the current business type; used for asset totals. */
    getPropertyValue(): any {
      // 0x421ca7..0x421cb3: eax = [this+0xb4]; imul eax, eax, 0x30; mov eax, [eax+0x47ddc4]
      return ro_i32(0x47ddc4 + Math.imul(this.field_0xb4, 0x30));
    }

    // Port of sub_421cc0 — PseudoC-result/sub_421cc0.c; ghidra fcn.00421cc0.c (absent); disasm 0x421cc0
    // vtable slot +0x18 (GetName); fastcall (this), plain ret. Returns a char* (image VA, §4).
    getTypeName(): any {
      if (this.field_0x18 !== 5) {          // 0x421cca..0x421cce: cmp dword [eax+0x18], 5; je 0x421ce3
        // 0x421cd0..0x421cd9: eax = [eax+0xd4]; imul eax, eax, 0x30; mov eax, [eax+0x47ddc0] (name char*)
        return ro_u32(0x47ddc0 + Math.imul(this.field_0xd4, 0x30));
      }
      // 0x421ce3..0x421cec: push 0x13; push 0x1e; ecx = 0x4a0cc0; call sub_467000
      return sub_467000(G.data_4a0cc0, 0x1e, 0x13);
    }

    // Port of sub_421cf5 — PseudoC-result/sub_421cf5.c (decompiles only case 0x421d17); ghidra fcn.00421cf5.c (absent);
    // disasm 0x421cf5..0x421e38. vtable slot +0xbc (command request); thiscall (this, s0 = command id, read as word),
    // ret 4. The jump-table fragments sub_421d17, sub_421d42, sub_421d9b, sub_421dcf (and 0x421d6f, 0x421d87, 0x421df8)
    // are its case bodies and are ported inline here.
    issueCommand(commandId: any): any {
      // 0x421cfd: mov di, word [ebp+8] (only di is written; edi's upper 16 bits keep the caller's edi)
      const di = lo16s(commandId);
      const ebx = (di - 1) | 0;             // 0x421d01..0x421d04: movsx ebx, di; sub ebx, 1
      let caseIdx: any = -1;                     // -1: default (0x421df8)
      if (ule(ebx, 0xd)) {                  // 0x421d07..0x421d0a: cmp ebx, 0xd; ja 0x421df8 (unsigned)
        caseIdx = ebx;                      // 0x421d10: jmp dword [4*ebx + 0x4802bc]
      }
      // Table 0x4802bc = [0x421d17, 0x421d42, 0x421d6f, 0x421d6f, 0x421d6f, 0x421d6f, 0x421d6f, 0x421d87,
      //                   0x421d9b, 0x421df8, 0x421dcf, 0x421dcf, 0x421df8, 0x421dcf]
      switch (caseIdx) {
        case 0: {
          // ---- 0x421d17 (fragment sub_421d17) ----
          // 0x421d17..0x421d1e: push 0x30; call sub_46a378 (operator new); add esp, 4
          let ebx_o: any = zeroInit(sub_46a378(0x30), 'CCommand_Id30');   // decision X2 (ctor sub_4289a0 = CCommand_Id30)
          if (ebx_o) {                      // 0x421d21..0x421d25: mov ebx, eax; test ebx, ebx; je 0x421d34
            // 0x421d27..0x421d2d: push esi; push [esi+8]; ecx = ebx; call sub_4289a0 (ret 8); 0x421d32: mov ebx, eax
            ebx_o = ebx_o.initCommandId30(this.field_0x8, this);
          }
          // 0x421d34..0x421d38: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x421d3d: jmp 0x421e34
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 1: {
          // ---- 0x421d42 (fragment sub_421d42) ----
          // 0x421d42..0x421d49: push 0x6c; call sub_46a378 (operator new); add esp, 4
          let ebx_o: any = zeroInit(sub_46a378(0x6c), 'CCommand_Id33');   // decision X2 (ctor sub_445ca4 = CCommand_Id33)
          if (ebx_o) {                      // 0x421d4c..0x421d50: mov ebx, eax; test ebx, ebx; je 0x421d61
            // 0x421d52..0x421d5a: push 1; push esi; push [esi+8]; ecx = ebx; call sub_445ca4 (ret 0xc); 0x421d5f: mov ebx, eax
            ebx_o = ebx_o.initCommandId33(this.field_0x8, this, 1);
          }
          // 0x421d61..0x421d65: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x421d6a: jmp 0x421e34
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 2: case 3: case 4: case 5: case 6: {
          // ---- 0x421d6f ----
          G.data_48029c = this;              // 0x421d6f: mov [0x48029c], esi
          // 0x421d75..0x421d7b: mov ecx, edi; add cx, -2; mov word [0x4802a0], cx
          G.data_4802a0 = ((di + -2) << 16) >> 16;
          // 0x421d82: jmp 0x421e34
          return;                           // eax not set: original returns caller's stale eax
        }
        case 7: {
          // ---- 0x421d87 ----
          G.data_48029c = this;              // 0x421d87: mov [0x48029c], esi
          G.data_4802a0 = 0;                // 0x421d8d: mov word [0x4802a0], 0
          // 0x421d96: jmp 0x421e34
          return;                           // eax not set: original returns caller's stale eax
        }
        case 8: {
          // ---- 0x421d9b (fragment sub_421d9b) ----
          // 0x421d9b..0x421da2: push 0x28; call sub_46a378 (operator new); add esp, 4
          let ebx_o: any = zeroInit(sub_46a378(0x28), 'CCommand_Id24');   // decision X2 (ctor sub_428752 = CCommand_Id24)
          if (ebx_o) {                      // 0x421da5..0x421da9: mov ebx, eax; test ebx, ebx; je 0x421dc4
            // 0x421dab..0x421db1: push 1; ecx = esi; call [vt+0x8c] (sub_4029a0, pops nothing): the 1 stays on the
            // stack as sub_428752's 3rd stack arg (_abi.md §8, 0x421dbd)
            const eax_8c = this.getParentBlock();
            // 0x421db7..0x421dbd: push eax; push [esi+8]; ecx = ebx; call sub_428752 (ret 0xc); 0x421dc2: mov ebx, eax
            ebx_o = ebx_o.initCommandId24(this.field_0x8, eax_8c, 1);
          }
          // 0x421dc4..0x421dc8: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x421dcd: jmp 0x421e34
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 10: case 11: case 13: {
          // ---- 0x421dcf (fragment sub_421dcf) ----
          // 0x421dcf..0x421dd6: push 0x28; call sub_46a378 (operator new); add esp, 4
          let ebx_o: any = zeroInit(sub_46a378(0x28), 'CCommand_Id24');   // decision X2 (ctor sub_428752 = CCommand_Id24)
          if (ebx_o) {                      // 0x421dd9..0x421ddd: mov ebx, eax; test ebx, ebx; je 0x421ded
            // 0x421ddf..0x421de6: push edi; push esi; push [esi+8]; ecx = ebx; call sub_428752 (ret 0xc)
            // edi's upper 16 bits are the caller's stale edi; sub_428752 reads this slot only as a word
            // (0x428783 movsx eax, word [ebp+0x10]), so the 16-bit di is passed.
            ebx_o = ebx_o.initCommandId24(this.field_0x8, this, di);
          }
          // 0x421ded..0x421df1: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x421df6: jmp 0x421e34
          return this.field_0x8.issueCommand(ebx_o);
        }
        default: {
          // ---- 0x421df8 ---- (ja target, and table entries 9 and 12)
          if (di < 0x1e) {                  // 0x421df8..0x421dfc: cmp di, 0x1e; jl 0x421e34 (signed)
            return;                         // eax not set: original returns caller's stale eax
          }
          // 0x421dfe..0x421e05: push 0x38; call sub_46a378 (operator new); add esp, 4
          let ebx_o: any = zeroInit(sub_46a378(0x38), 'CCommand_Id21');   // decision X2 (ctor sub_427000 = CCommand_Id21)
          if (ebx_o) {                      // 0x421e08..0x421e0c: mov ebx, eax; test ebx, ebx; je 0x421e22
            // 0x421e0e..0x421e1b: movsx ecx, di; add ecx, -0x1e; push ecx; push esi; push [esi+8]; ecx = ebx;
            // call sub_427000 (ret 0xc); 0x421e20: mov ebx, eax
            ebx_o = ebx_o.initCommandId21(this.field_0x8, this, (di + -0x1e) | 0);
          }
          // 0x421e22..0x421e26: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4)
          const eax = this.field_0x8.issueCommand(ebx_o);
          G.data_4802a0 = 0;                // 0x421e2b: mov word [0x4802a0], 0
          return eax;                       // 0x421e34..0x421e38: eax = sub_43b297's result; ret 4
        }
      }
    }

    // fragment of sub_421cf5 (jump-table cases 10/11/13), not an entry point

    // Port of sub_421e40 — PseudoC-result/sub_421e40.c (unresolved jump); ghidra fcn.00421e40.c (absent); disasm 0x421e40
    // vtable slot +0x98 (notification); thiscall (this, s0 = event id read as word, s1 = player), ret 8 (0x422035).
    // _abi.json returns "none".
    handleNotification(eventCode: any, sender: any): any {
      const ebx = (lo16s(eventCode) - 0xb) | 0;  // 0x421e4e..0x421e52: movsx ebx, word [ebp+8]; sub ebx, 0xb
      if (ugt(ebx, 3)) {                    // 0x421e55..0x421e58: cmp ebx, 3; ja 0x42202f (unsigned)
        return;                             // eax not set: original returns caller's stale eax
      }
      // 0x421e5e: jmp dword [4*ebx + 0x4802f4]; table 0x4802f4 = [0x421e65, 0x421edc, 0x422004, 0x421f0a]
      switch (ebx) {
        case 0: {
          // ---- 0x421e65 ----
          const var_4 = this.field_0x14;     // 0x421e65..0x421e6a: mov eax, [esi+0x14]; [ebp-4] = eax
          if (var_4 === 0) {                // 0x421e68..0x421e6d: test eax, eax; je 0x42202f
            return;                         // eax = 0 (the tested owner) at 0x42202f; _abi.json returns none
          }
          // 0x421e73..0x421e7c: ecx = [esi+0xb4]; imul ecx, ecx, 0x30; fild dword [ecx+0x47ddc4]
          const st0 = fromInt32(ro_i32(0x47ddc4 + Math.imul(this.field_0xb4, 0x30)));
          // 0x421e82: fmul qword [0x4802b4] (ro float64 0.5, _globals.md); 0x421e88: call sub_469efb (ST0 -> int32, chop)
          const eax_h = sub_469efb(mul(st0, fromDouble(ro_f64(0x4802b4))));
          // 0x421e8d..0x421e93: push eax; ecx = [ebp-4] (owner); call [vt+0x68] (CPlayer sub_430790, ret 4)
          var_4.vt68(eax_h);
          // 0x421e96..0x421e9f: eax = [esi+0xb4]; imul eax, eax, 0x30; push dword [eax+0x47ddcc]
          const s1_t = ro_i32(0x47ddcc + Math.imul(this.field_0xb4, 0x30));
          // 0x421ea5..0x421eaa: ecx = [esi+0x40] (block); call [vt+0x16c] (CCityBlock sub_4208d0)
          const blk = this.field_0x40;
          const eax_16c = blk.vt16c();
          // 0x421eb0..0x421eb4: push eax; ecx = [esi+0x40]; call sub_4202a0 (ret 8)
          const eax_idx = this.field_0x40.pickRandomBusinessType(eax_16c, s1_t);
          // 0x421eb9..0x421ebe: push eax; ecx = esi; call [vt+0x17c] (sub_422070, ret 4)
          this.setBusinessType(eax_idx);
          this.collectIncome();           // 0x421ec4..0x421ec8: ecx = esi; call [vt+0x184]
          // 0x421ece..0x421ed4: push 0; ecx = esi; call [vt+0x74] (sub_4211f0, ret 4); 0x421ed7: jmp 0x42202f
          this.setOwner(0);
          return;                           // _abi.json returns none (eax = vt+0x74's result at 0x42202f)
        }
        case 1: {
          // ---- 0x421edc ----
          if (this.field_0x14 === 0) {       // 0x421edc..0x421ee0: cmp dword [esi+0x14], 0; je 0x42202f
            return;                         // eax not set: original returns caller's stale eax
          }
          // 0x421ee6..0x421ef3: ecx = esi; call [vt+0x1a8]; cmp eax, 4; jne 0x42202f
          if (this.getBusinessCategory() !== 4) {
            return;                         // _abi.json returns none (eax = vt+0x1a8's result)
          }
          // 0x421ef9..0x421eff: push esi; ecx = [esi+0x14] (owner); call [vt+0x90] (CPlayer sub_431fb4, ret 4)
          const own = this.field_0x14;
          own.vt90(this);
          return;                           // 0x421f05: jmp 0x42202f; _abi.json returns none
        }
        case 2: {
          // ---- 0x422004 ----
          // 0x422004..0x42200e: lea eax,[esi+0xc4]; ecx = [eax]; test ecx, ecx; [ebp-0xc] = eax (alias of &field_0xc4)
          const ecx_c4 = this.field_0xc4;
          if (ecx_c4 === 0) {               // 0x422011: je 0x42202f
            return;                         // _abi.json returns none (eax = &this->field_0xc4 at 0x42202f)
          }
          // 0x422013..0x42201a: edx = [ecx]; call [edx+0x50]; cmp al, 0x16; jne 0x42202f (low byte only)
          if ((ecx_c4.vt50() & 0xff) !== 0x16) {
            return;                         // _abi.json returns none (eax = vt+0x50's result)
          }
          // 0x42201c..0x422023: eax = [ebp-0xc]; ecx = [eax] (re-read field_0xc4); edx = [ecx]; call [edx+0x7c]
          const ecx_c4b = this.field_0xc4;
          ecx_c4b.vt7c();
          this.field_0xc4 = 0;               // 0x422026..0x422029: eax = [ebp-0xc]; mov dword [eax], 0
          return;                           // _abi.json returns none (eax = &this->field_0xc4 at 0x42202f)
        }
        case 3: {
          // ---- 0x421f0a ----
          if (sender === 0) {                  // 0x421f0a..0x421f0c: test edi, edi; je 0x42202f
            return;                         // eax not set: original returns caller's stale eax
          }
          // 0x421f12..0x421f1b: ecx = esi; call [vt+0x54]; test eax, eax; je 0x42202f
          if (this.isAlive() === 0) {
            return;                         // _abi.json returns none (eax = 0 from vt+0x54)
          }
          L421fbb: {
            // vt+0x16c == 0 && sub_4212c2(+0xb4) == 0 && edi->vt[0xbc](0x14)
            if (this.getDistrictClass() === 0) {                // 0x421f21..0x421f2d: call [vt+0x16c]; test; jne 0x421f51
              if (sub_4212c2(this.field_0xb4) === 0) {          // 0x421f2f..0x421f3f: push [esi+0xb4]; call sub_4212c2; add esp,4; test; jne
                // 0x421f41..0x421f4f: push 0x14; ecx = edi; call [vt+0xbc] (CPlayer sub_4310f6, ret 4); test eax; jne 0x421fbb
                if (sender.vtbc(0x14) !== 0) {
                  break L421fbb;
                }
              }
            }
            // ---- 0x421f51 ---- vt+0x16c == 0 && sub_4212c2 == 1 && edi->vt[0xbc](0x18)
            if (this.getDistrictClass() === 0) {                // 0x421f51..0x421f5d
              if (sub_4212c2(this.field_0xb4) === 1) {          // 0x421f5f..0x421f70: cmp eax, 1; jne 0x421f82
                // 0x421f72..0x421f80: push 0x18; ecx = edi; call [vt+0xbc]; test eax; jne 0x421fbb
                if (sender.vtbc(0x18) !== 0) {
                  break L421fbb;
                }
              }
            }
            // ---- 0x421f82 ---- vt+0x16c == 0 && sub_4212c2 == 2 && edi->vt[0xbc](0x1d), else 0x42202f
            if (this.getDistrictClass() !== 0) {                // 0x421f82..0x421f8e: test eax, eax; jne 0x42202f
              return;                       // _abi.json returns none
            }
            if (sub_4212c2(this.field_0xb4) !== 2) {            // 0x421f94..0x421fa5: cmp eax, 2; jne 0x42202f
              return;                       // _abi.json returns none
            }
            // 0x421fab..0x421fb9: push 0x1d; ecx = edi; call [vt+0xbc]; test eax, eax; je 0x42202f
            if (sender.vtbc(0x1d) === 0) {
              return;                       // _abi.json returns none
            }
          }
          // ---- 0x421fbb ----
          // 0x421fbb..0x421fc5: ecx = [esi+8]; call sub_43c184; cmp eax, edi; je 0x422038
          if (this.field_0x8.getLocalPlayer() === sender) {
            // ---- 0x422038 ----
            // 0x422038..0x422041: push 0x14; push 0x1e; ecx = 0x4a0cc0; call sub_467000
            const eax_s = sub_467000(G.data_4a0cc0, 0x1e, 0x14);
            // 0x422046..0x422051: push eax; push dword [esi+0x28]; push 0; call sub_408a70; add esp, 0xc
            sub_408a70(0, this.field_0x28, eax_s);
            // 0x422054: jmp 0x421ff0
          } else {
            // 0x421fc7..0x421fd2: ecx = [esi+8]; call sub_43c184; cmp eax, [esi+0x14]; jne 0x421ff0
            if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
              // 0x421fd4..0x421fdd: push 0x15; push 0x1e; ecx = 0x4a0cc0; call sub_467000
              const eax_s = sub_467000(G.data_4a0cc0, 0x1e, 0x15);
              // 0x421fe2..0x421fed: push eax; push dword [esi+0x28]; push 1; call sub_408a70; add esp, 0xc
              sub_408a70(1, this.field_0x28, eax_s);
            }
          }
          // ---- 0x421ff0 ----
          this.field_0x20 = 0;               // 0x421ff0: mov word [esi+0x20], 0 (u16 storage)
          // 0x421ff6..0x421ffc: push 0; ecx = esi; call [vt+0xfc] (sub_422de0, ret 4); 0x422002: jmp 0x42202f
          this.onDestroyed(0);
          return;                           // _abi.json returns none (eax = vt+0xfc's result at 0x42202f)
        }
      }
    }

    // Port of sub_422056 — PseudoC-result/sub_422056.c; ghidra fcn.00422056.c (absent); disasm 0x422056
    // vtable slot +0x180; ecx not read (arg1 per Q1, §7a); s0 = business index, ret 4 (0x422066).
    // Returns table[s0].+0x04.
    /** Price (table +0x04) of an arbitrary business type. */
    getPriceOfType(businessType: any): any {
      // 0x422059..0x42205f: eax = [ebp+8]; imul eax, eax, 0x30; mov eax, [eax+0x47ddc4]
      return ro_i32(0x47ddc4 + Math.imul(businessType, 0x30));
    }

    // Port of sub_422070 — PseudoC-result/sub_422070.c; ghidra fcn.00422070.c; disasm 0x422070
    // vtable slot +0x17c. thiscall (this, s0 = new business index), ret 4 (0x422149). Returns table[s0].+0x04.
    /** Converts to a new business type, adjusts HP and notifies; returns its price. */
    setBusinessType(businessType: any): any {
      let esi: any = 0;                                        // 0x42207d: xor esi, esi
      // 0x42207f..0x422083: ecx = ebx; call [vt+0xf8]
      let eax: any = this.getMaxHitPoints();
      let ecx: any = u16(this.field_0x20);                      // 0x422089: movzx ecx, word [ebx+0x20]
      if (eax === ecx) {                                  // 0x42208d..0x42208f: cmp eax, ecx; jne 0x422096
        esi = 1;                                          // 0x422091: mov esi, 1
      }
      this.field_0xb4 = businessType | 0;                          // 0x422096..0x422099: mov ecx,[ebp+8]; mov [ebx+0xb4], ecx
      eax = this.getMaxHitPoints();                        // 0x42209f..0x4220a3: ecx = ebx; call [vt+0xf8]
      ecx = u16(this.field_0x20);                          // 0x4220a9: movzx ecx, word [ebx+0x20]
      // 0x4220ad..0x4220b4: cmp eax, ecx; jb 0x4220b6 (unsigned); test si, si; je 0x4220c4
      if (ult(eax, ecx) || lo16u(esi) !== 0) {
        // 0x4220b6..0x4220c0: ecx = ebx; call [vt+0xf8]; mov word [ebx+0x20], ax
        this.field_0x20 = this.getMaxHitPoints() & 0xffff;
      }
      // 0x4220c4..0x4220c7: ecx = [ebx+0x8]; call sub_43c184
      eax = this.field_0x8.getLocalPlayer();
      ecx = this.field_0x14;                               // 0x4220cc: mov ecx, [ebx+0x14]
      if (eax === ecx) {                                  // 0x4220cf..0x4220d1: cmp eax, ecx; je 0x42214c
        this.updateRelation();                            // 0x42214c..0x422150: ecx = ebx; call [vt+0xe0]; jmp 0x422138
      } else {
        // 0x4220d3..0x4220e3: eax = [ebx+0xb4]; imul 0x30; cmp dword [eax+0x47dde0], 2; jne 0x422138
        // 0x4220e5..0x4220e7: test ecx, ecx; je 0x422138
        if (ro_i32(0x47dde0 + Math.imul(this.field_0xb4, 0x30)) === 2 && ecx !== 0) {
          this.updateRelation();                          // 0x4220e9..0x4220ed: ecx = ebx; call [vt+0xe0]
          const name = this.getTypeName();             // 0x4220f3..0x4220f7: ecx = ebx; call [vt+0x18]; 0x4220fa: push eax
          const owner = this.field_0x14;                   // 0x4220fb: mov ecx, [ebx+0x14]
          const ownerName = owner.vt74();    // 0x4220fe..0x422100: call [vt+0x74]; 0x422103: push eax
          // 0x422104..0x42210d: push 0x16; push 0x1e; ecx = 0x4a0cc0; call sub_467000 (ret 8)
          const fmt = sub_467000(G.data_4a0cc0, 0x1e, 0x16);
          // 0x422112..0x42211a: push eax; lea eax,[ebp-0x100]; push eax; call sub_46956c (sprintf, caller cleanup)
          // Stack-sharing (_abi.md §8, proven): the pushes at 0x4220fa/0x422103 survived the vt+0x74 / sub_467000 calls.
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x100] here (X8, unbounded sprintf).
          const var_100 = new Int8Array(0x100);           // stack char[0x100] at [ebp-0x100..ebp-0x1]
          sub_46956c(var_100, fmt, ownerName, name);
          // 0x42211f..0x42212a: lea eax,[ebp-0x100]; push eax; ecx = ebx; call [vt+0x60] (pops 0: the push stays)
          const pos = this.getPosition();
          // 0x42212d..0x422135: push eax; push 1; call sub_408a70; add esp, 0x1c (7 slots, incl. sprintf's 4)
          // Stack-sharing (_abi.md §8, proven): the buffer pushed at 0x422125 is sub_408a70's 3rd slot; slots 4..7
          // are sprintf's leftover args (buf, fmt, ownerName, name).
          sub_408a70(1, pos, var_100, var_100, fmt, ownerName, name);
        }
      }
      // 0x422138..0x42213e: eax = [ebp+8]; imul 0x30; mov eax, [eax+0x47ddc4]
      return ro_i32(0x47ddc4 + Math.imul(businessType, 0x30));
    }

    // Port of sub_422158 — PseudoC-result/sub_422158.c; ghidra fcn.00422158.c; disasm 0x422158
    // vtable slot +0x68. fastcall (this), plain ret. Returns a sprite id chosen from the block's kind (+0x40 vt+0x16c),
    // field_0x18 and table[+0xb4].+0x0c.
    getSpriteId(): any {
      if (this.field_0x40 === 0) {                       // 0x422162..0x422166: cmp dword [eax+0x40], 0; je 0x4221b0
        return 0xc14;                                     // 0x4221b0: mov eax, 0xc14
      }
      const blk = this.field_0x40;                       // 0x422168: mov ecx, [eax+0x40]
      const eax = blk.vt16c();                 // 0x42216b..0x42216d: call [vt+0x16c]
      if (eax === 0) {                                    // 0x422173..0x422175: test eax, eax; je 0x422183
        return 0xc1e;                                     // 0x422183: mov eax, 0xc1e
      }
      if (eax === 1) {                                    // 0x422177..0x42217a: cmp eax, 1; je 0x42218c
        if (this.field_0x18 !== 5) {                     // 0x42218c..0x422193: cmp dword [eax+0x18], 5; jne 0x4221b9
          // 0x4221b9..0x4221c2: eax = [eax+0xb4]; imul 0x30; mov eax, [eax+0x47ddcc]
          const t = ro_i32(0x47ddcc + Math.imul(this.field_0xb4, 0x30));
          if (t === 3) return 0xc13;                      // 0x4221c8..0x4221cb: je 0x4221d9; 0x4221d9: mov eax, 0xc13
          if (t === 2) return 0xc16;                      // 0x4221cd..0x4221d0: je 0x422209; 0x422209: mov eax, 0xc16
          if (t === 1) return 0xc1c;                      // 0x4221d2..0x4221d5: je 0x4221e2; 0x4221e2: mov eax, 0xc1c
          return 0xc1d;                                   // 0x4221d7: jmp 0x422195; 0x422195: mov eax, 0xc1d
        }
        return 0xc1d;                                     // 0x422195: mov eax, 0xc1d
      }
      if (eax === 2) {                                    // 0x42217c..0x42217f: cmp eax, 2; je 0x42219e
        if (this.field_0x18 !== 5) {                     // 0x42219e..0x4221a5: cmp dword [eax+0x18], 5; jne 0x4221eb
          // 0x4221eb..0x4221f4: eax = [eax+0xb4]; imul 0x30; mov eax, [eax+0x47ddcc]
          const t = ro_i32(0x47ddcc + Math.imul(this.field_0xb4, 0x30));
          if (t === 4) return 0xc1b;                      // 0x4221fa..0x4221fd: je 0x4221a7; 0x4221a7: mov eax, 0xc1b
          if (t === 3) return 0xc17;                      // 0x4221ff..0x422202: je 0x422212; 0x422212: mov eax, 0xc17
          if (t === 2) return 0xc15;                      // 0x422204..0x422207: je 0x42221b; 0x42221b: mov eax, 0xc15
          return 0xc16;                                   // 0x422209: mov eax, 0xc16
        }
        return 0xc1b;                                     // 0x4221a7: mov eax, 0xc1b
      }
      return 0xc14;                                       // 0x422181: jmp 0x4221b0; 0x4221b0: mov eax, 0xc14
    }

    // Port of sub_422224 — PseudoC-result/sub_422224.c; ghidra fcn.00422224.c; disasm 0x422224
    // vtable slot +0x184. fastcall (this), plain ret. Returns +0xa8 and clears it.
    /** Returns the accumulated income and resets it to 0. */
    collectIncome(): any {
      const edx = this.field_0xa8;                       // 0x42222e: mov edx, [eax+0xa8]
      this.field_0xa8 = 0;                               // 0x422234: mov dword [eax+0xa8], 0
      return edx;                                         // 0x42223e: mov eax, edx
    }

    // Port of sub_422244 — PseudoC-result/sub_422244.c; ghidra fcn.00422244.c; disasm 0x422244
    // vtable slot +0xa8. thiscall (this, s0 = tile drawer, s1 = x, s2 = y), ret 0xc (0x422273).
    drawSprite(tileDrawer: any, x: any, y: any): any {
      let eax: any = this.isVisible();                    // 0x42224a..0x42224e: ecx = ebx; call [vt+0xdc]
      if (eax !== 0) {                                    // 0x422254..0x422256: test eax, eax; je 0x422271
        // 0x422258..0x422264: push -1; push [ebp+0x10]; push [ebp+0xc]; ecx = ebx; call [vt+0x68]
        // Stack-sharing (_abi.md §8, proven): the three pushes survive vt+0x68 (it pops none) and become
        // sub_437780's s1..s3.
        eax = this.getSpriteId();
        // 0x422267..0x42226c: cwde; push eax; ecx = [ebp+8]; call sub_437780 (ret 0x10)
        eax = sub_437780(tileDrawer, lo16s(eax), x, y, -1);
      }
      return eax;                                         // 0x422271..0x422273: eax = last result
    }

    // Port of sub_422276 — PseudoC-result/sub_422276.c; ghidra fcn.00422276.c; disasm 0x422276
    // vtable slot +0xa4 (Draw). thiscall (this, s0 = tile drawer, s1 = x, s2 = y, s3 = block-sprite arg, s4 = animate flag),
    // ret 0x14 (0x422440). Every exit goes through 0x42243c and returns the eax of the last sub_437780 call.
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // 0x422284..0x422294: push -1; push [ebp+0x10]; push [ebp+0xc]; push [ebp+0x14]; ecx = [esi+0x40]; call [vt+0x174]
      // Stack-sharing (_abi.md §8, proven): vt+0x174 consumes only the push at 0x42228c ([ebp+0x14]); the pushes at
      // 0x422284/0x422286/0x422289 become sub_437780's s1..s3.
      const blk0 = this.field_0x40;
      let eax: any = blk0.getCellSpriteIndex(blockSpriteArg);
      // 0x42229a..0x42229e: cwde; push eax; ecx = edi; call sub_437780 (ret 0x10)
      eax = sub_437780(tileDrawer, lo16s(eax), x, y, -1);

      if (this.field_0x18 === 3) {                         // 0x4222a3..0x4222a7: cmp dword [esi+0x18], 3; jne 0x4222f9
        if (animate !== 0) {                                  // 0x4222a9..0x4222ab: test ebx, ebx; je 0x4222cd
          // 0x4222ad..0x4222c7: eax = [esi+0xc8] + 1; push eax; push 0x70a; ecx = edi; call sub_437910; ecx = eax; pop eax;
          // cdq; idiv ecx; mov [esi+0xc8], edx
          const n = (this.field_0xc8 + 1) | 0;
          this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x70a), 0x4222c5);
        }
        const blk = this.field_0x40;                       // 0x4222cd: mov ecx, [esi+0x40]
        blk.isBlockTimerExpired();                           // 0x4222d0..0x4222d2: call [vt+0x18c] (result unused)
        // 0x4222d8..0x4222ef: push [esi+0xc8]; ecx = [ebp+0x10] - 0xf; push ecx; push [ebp+0xc]; push 0xdc8; ecx = edi;
        // call sub_437780; jmp 0x42243c
        return sub_437780(tileDrawer, 0xdc8, x, (y + -0xf) | 0, this.field_0xc8);
      }

      // 0x4222f9..0x422309: ecx = [esi+0xd4]; imul 0x30; cmp dword [ecx+0x47ddd0], 0; jne 0x4223a1
      if (ro_i32(0x47ddd0 + Math.imul(this.field_0xd4, 0x30)) === 0) {
        const ecx = this.field_0x18;                       // 0x42230f: mov ecx, [esi+0x18]
        if (ecx === 0) {                                  // 0x422312..0x422314: test ecx, ecx; je 0x422443
          if (animate !== 0) {                                // 0x422443..0x422445: test ebx, ebx; je 0x422467
            // 0x422447..0x422461: frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x70e) (cdq; idiv)
            const n = (this.field_0xc8 + 1) | 0;
            this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x70e), 0x42245f);
          }
          const blk = this.field_0x40;                     // 0x422467: mov ecx, [esi+0x40]
          if (blk.isBlockTimerExpired() === 0) {             // 0x42246a..0x422474: call [vt+0x18c]; test eax, eax; je 0x422384
            // 0x422384..0x422397: push -1; eax = [ebp+0x10] - 0x1e; push eax; push [ebp+0xc]; push 0xd87; call sub_437780
            return sub_437780(tileDrawer, 0xd87, x, (y + -0x1e) | 0, -1);
          }
          if (this.field_0xcc !== 0) {                     // 0x42247a..0x422481: cmp dword [esi+0xcc], 0; je 0x4224a1
            // 0x422483..0x42249a: push [esi+0xc8]; push [ebp+0x10]-0x1e; push [ebp+0xc]; push 0x70e; call sub_437780
            return sub_437780(tileDrawer, 0x70e, x, (y + -0x1e) | 0, this.field_0xc8);
          }
          // 0x4224a1..0x4224b4: push 0; push [ebp+0x10]-0x1e; push [ebp+0xc]; push 0x70e; call sub_437780
          return sub_437780(tileDrawer, 0x70e, x, (y + -0x1e) | 0, 0);
        }
        if (ecx === 1) {                                  // 0x42231a..0x422321: mov edx, 1; cmp ecx, edx; je 0x4224be
          if (animate !== 0) {                                // 0x4224be..0x4224c0: test ebx, ebx; je 0x4224e2
            // 0x4224c2..0x4224dc: frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x70f)
            const n = (this.field_0xc8 + 1) | 0;
            this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x70f), 0x4224da);
          }
          const blk = this.field_0x40;                     // 0x4224e2: mov ecx, [esi+0x40]
          if (blk.isBlockTimerExpired() === 0) {             // 0x4224e5..0x4224ef: call [vt+0x18c]; test eax, eax; je 0x422384
            return sub_437780(tileDrawer, 0xd87, x, (y + -0x1e) | 0, -1);   // 0x422384..0x422397
          }
          // 0x4224f5..0x42250c: push [esi+0xc8]; push [ebp+0x10]-0x1e; push [ebp+0xc]; push 0x70f; call sub_437780
          return sub_437780(tileDrawer, 0x70f, x, (y + -0x1e) | 0, this.field_0xc8);
        }
        if (ecx !== 2) {                                  // 0x422327..0x42232a: cmp ecx, 2; jne 0x42243c
          return eax;                                     // 0x42243c: eax = result of the sub_437780 call at 0x42229e
        }
        if (animate !== 0) {                                  // 0x422330..0x422332: test ebx, ebx; je 0x422354
          // 0x422334..0x42234e: frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x70d)
          const n = (this.field_0xc8 + 1) | 0;
          this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x70d), 0x42234c);
        }
        const blk = this.field_0x40;                       // 0x422354: mov ecx, [esi+0x40]
        if (blk.isBlockTimerExpired() !== 0) {               // 0x422357..0x422361: call [vt+0x18c]; test eax, eax; je 0x422384
          // 0x422363..0x42237a: push [esi+0xc8]; push [ebp+0x10]-0x1e; push [ebp+0xc]; push 0x70d; call sub_437780
          return sub_437780(tileDrawer, 0x70d, x, (y + -0x1e) | 0, this.field_0xc8);
        }
        return sub_437780(tileDrawer, 0xd87, x, (y + -0x1e) | 0, -1);       // 0x422384..0x422397
      }

      // 0x4223a1
      const ecx = this.field_0x18;                         // 0x4223a1: mov ecx, [esi+0x18]
      if (ecx === 0) {                                    // 0x4223a4..0x4223a6: test ecx, ecx; je 0x422516
        // 0x422516
        if (animate !== 0) {                                  // 0x422516..0x422518: test ebx, ebx; je 0x42253a
          // 0x42251a..0x422534: frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x710)
          const n = (this.field_0xc8 + 1) | 0;
          this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x710), 0x422532);
        }
        const blk = this.field_0x40;                       // 0x42253a: mov ecx, [esi+0x40]
        if (blk.isBlockTimerExpired() === 0) {               // 0x42253d..0x422547: call [vt+0x18c]; test eax, eax; je 0x422aac
          return drawDamaged_422aac(this, tileDrawer, x, y);
        }
        if (this.field_0xcc !== 0) {                       // 0x42254d..0x422554: cmp dword [esi+0xcc], 0; je 0x422687
          // 0x42255a..0x422563: ecx = [esi+0xd4]; imul 0x30; mov ecx, [ecx+0x47dde8]
          const t = ro_i32(0x47dde8 + Math.imul(this.field_0xd4, 0x30));
          if (t === 4) {                                  // 0x422569..0x42256c: cmp ecx, 4; je 0x42257e
            return sub_437780(tileDrawer, 0xd95, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x42257e..0x422595
          }
          if (t === 3) {                                  // 0x42256e..0x422571: cmp ecx, 3; je 0x42259f
            return sub_437780(tileDrawer, 0xd99, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x42259f..0x4225b6
          }
          if (t === 7) {                                  // 0x422573..0x422576: cmp ecx, 7; je 0x422645
            return sub_437780(tileDrawer, 0xda9, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422645..0x42265c
          }
          // 0x4225c0..0x4225d5: ebx = table[+0xd4].+0x10 - 1; cmp ebx, 3; ja 0x422666 (unsigned)
          const idx = (ro_i32(0x47ddd0 + Math.imul(this.field_0xd4, 0x30)) - 1) | 0;
          if (ugt(idx, 3)) {
            return sub_437780(tileDrawer, 0x710, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422666..0x42267d
          }
          // 0x4225db: jmp [4*ebx + 0x480304]; table 0x480304 = {0x422624, 0x422603, 0x4225e2, 0x422645}
          switch (idx) {
            case 0: return sub_437780(tileDrawer, 0xda5, x, (y + -0x1e) | 0, this.field_0xc8); // 0x422624..0x42263b
            case 1: return sub_437780(tileDrawer, 0xda1, x, (y + -0x1e) | 0, this.field_0xc8); // 0x422603..0x42261a
            case 2: return sub_437780(tileDrawer, 0xd9d, x, (y + -0x1e) | 0, this.field_0xc8); // 0x4225e2..0x4225f9
            default: return sub_437780(tileDrawer, 0xda9, x, (y + -0x1e) | 0, this.field_0xc8); // case 3: 0x422645..0x42265c
          }
        }
        // 0x422687..0x422690: ecx = [esi+0xd4]; imul 0x30; mov ecx, [ecx+0x47dde8]
        const t = ro_i32(0x47dde8 + Math.imul(this.field_0xd4, 0x30));
        if (t === 4) {                                    // 0x422696..0x422699: cmp ecx, 4; je 0x4226ab
          return sub_437780(tileDrawer, 0xd95, x, (y + -0x1e) | 0, 0);   // 0x4226ab..0x4226be: push 0; ...; push 0xd95
        }
        if (t === 3) {                                    // 0x42269b..0x42269e: cmp ecx, 3; je 0x4226c8
          return sub_437780(tileDrawer, 0xd99, x, (y + -0x1e) | 0, 0);   // 0x4226c8..0x4226db
        }
        if (t === 7) {                                    // 0x4226a0..0x4226a3: cmp ecx, 7; je 0x42275a
          return sub_437780(tileDrawer, 0xda9, x, (y + -0x1e) | 0, 0);   // 0x42275a..0x42276d
        }
        // 0x4226e5..0x4226fa: ebx = table[+0xd4].+0x10 - 1; cmp ebx, 3; ja 0x422777 (unsigned)
        const idx = (ro_i32(0x47ddd0 + Math.imul(this.field_0xd4, 0x30)) - 1) | 0;
        if (ugt(idx, 3)) {
          return sub_437780(tileDrawer, 0x710, x, (y + -0x1e) | 0, 0);   // 0x422777..0x42278a
        }
        // 0x4226fc: jmp [4*ebx + 0x480314]; table 0x480314 = {0x42273d, 0x422720, 0x422703, 0x42275a}
        switch (idx) {
          case 0: return sub_437780(tileDrawer, 0xda5, x, (y + -0x1e) | 0, 0);   // 0x42273d..0x422750
          case 1: return sub_437780(tileDrawer, 0xda1, x, (y + -0x1e) | 0, 0);   // 0x422720..0x422733
          case 2: return sub_437780(tileDrawer, 0xd9d, x, (y + -0x1e) | 0, 0);   // 0x422703..0x422716
          default: return sub_437780(tileDrawer, 0xda9, x, (y + -0x1e) | 0, 0);  // case 3: 0x42275a..0x42276d
        }
      }
      if (ecx === 1) {                                    // 0x4223ac..0x4223b3: mov edx, 1; cmp ecx, edx; je 0x4227ec
        // 0x4227ec
        if (animate !== 0) {                                  // 0x4227ec..0x4227ee: test ebx, ebx; je 0x422810
          // 0x4227f0..0x42280a: frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x711)
          const n = (this.field_0xc8 + 1) | 0;
          this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x711), 0x422808);
        }
        const blk = this.field_0x40;                       // 0x422810: mov ecx, [esi+0x40]
        if (blk.isBlockTimerExpired() === 0) {               // 0x422813..0x42281d: call [vt+0x18c]; test eax, eax; je 0x422aac
          return drawDamaged_422aac(this, tileDrawer, x, y);
        }
        // 0x422823..0x42282c: ecx = [esi+0xd4]; imul 0x30; mov ecx, [ecx+0x47dde8]
        const t = ro_i32(0x47dde8 + Math.imul(this.field_0xd4, 0x30));
        if (t === 4) {                                    // 0x422832..0x422835: cmp ecx, 4; je 0x422847
          return sub_437780(tileDrawer, 0xd96, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422847..0x42285e
        }
        if (t === 3) {                                    // 0x422837..0x42283a: cmp ecx, 3; je 0x422868
          return sub_437780(tileDrawer, 0xd9a, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422868..0x42287f
        }
        if (t === 7) {                                    // 0x42283c..0x42283f: cmp ecx, 7; je 0x42290e
          return sub_437780(tileDrawer, 0xdaa, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x42290e..0x422925
        }
        // 0x422889..0x42289e: ebx = table[+0xd4].+0x10 - 1; cmp ebx, 3; ja 0x42292f (unsigned)
        const idx = (ro_i32(0x47ddd0 + Math.imul(this.field_0xd4, 0x30)) - 1) | 0;
        if (ugt(idx, 3)) {
          return sub_437780(tileDrawer, 0x711, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x42292f..0x422946
        }
        // 0x4228a4: jmp [4*ebx + 0x480334]; table 0x480334 = {0x4228ed, 0x4228cc, 0x4228ab, 0x42290e}
        switch (idx) {
          case 0: return sub_437780(tileDrawer, 0xda6, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x4228ed..0x422904
          case 1: return sub_437780(tileDrawer, 0xda2, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x4228cc..0x4228e3
          case 2: return sub_437780(tileDrawer, 0xd9e, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x4228ab..0x4228c2
          default: return sub_437780(tileDrawer, 0xdaa, x, (y + -0x1e) | 0, this.field_0xc8);  // case 3: 0x42290e..0x422925
        }
      }
      if (ecx !== 2) {                                    // 0x4223b9..0x4223bc: cmp ecx, 2; jne 0x42243c
        return eax;                                       // 0x42243c: eax = result of the sub_437780 call at 0x42229e
      }
      if (animate !== 0) {                                    // 0x4223be..0x4223c0: test ebx, ebx; je 0x4223e2
        // 0x4223c2..0x4223dc: frame = ([esi+0xc8] + 1) % sub_437910(edi, 0x9d3)
        const n = (this.field_0xc8 + 1) | 0;
        this.field_0xc8 = irem32(n, sub_437910(tileDrawer, 0x9d3), 0x4223da);
      }
      const blk = this.field_0x40;                         // 0x4223e2: mov ecx, [esi+0x40]
      if (blk.isBlockTimerExpired() === 0) {                 // 0x4223e5..0x4223ef: call [vt+0x18c]; test eax, eax; je 0x422aac
        return drawDamaged_422aac(this, tileDrawer, x, y);
      }
      // 0x4223f5..0x4223fe: ecx = [esi+0xd4]; imul 0x30; mov ecx, [ecx+0x47dde8]
      const t = ro_i32(0x47dde8 + Math.imul(this.field_0xd4, 0x30));
      if (t === 4) {                                      // 0x422404..0x422407: cmp ecx, 4; je 0x422420
        return sub_437780(tileDrawer, 0xd97, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422420..0x422437
      }
      if (t === 3) {                                      // 0x422409..0x42240c: cmp ecx, 3; je 0x4229c4
        return sub_437780(tileDrawer, 0xd9b, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x4229c4..0x4229db
      }
      if (t === 7) {                                      // 0x422412..0x422415: cmp ecx, 7; je 0x422a6a
        return sub_437780(tileDrawer, 0xdab, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422a6a..0x422a81
      }
      // 0x42241b: jmp 0x4229e5; 0x4229e5..0x4229fa: ebx = table[+0xd4].+0x10 - 1; cmp ebx, 3; ja 0x422a8b (unsigned)
      const idx = (ro_i32(0x47ddd0 + Math.imul(this.field_0xd4, 0x30)) - 1) | 0;
      if (ugt(idx, 3)) {
        return sub_437780(tileDrawer, 0x9d3, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422a8b..0x422aa2
      }
      // 0x422a00: jmp [4*ebx + 0x480344]; table 0x480344 = {0x422a49, 0x422a28, 0x422a07, 0x422a6a}
      switch (idx) {
        case 0: return sub_437780(tileDrawer, 0xda7, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422a49..0x422a60
        case 1: return sub_437780(tileDrawer, 0xda3, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422a28..0x422a3f
        case 2: return sub_437780(tileDrawer, 0xd9f, x, (y + -0x1e) | 0, this.field_0xc8);   // 0x422a07..0x422a1e
        default: return sub_437780(tileDrawer, 0xdab, x, (y + -0x1e) | 0, this.field_0xc8);  // case 3: 0x422a6a..0x422a81
      }
    }

    // Port of sub_422af4 — PseudoC-result/sub_422af4.c; ghidra fcn.00422af4.c; disasm 0x422af4
    // vtable slot +0x154. thiscall (this, s0 = business index), ret 4 (0x422bc2). Income of business s0 scaled by
    // +0xbc/100 and the multipliers of vt+0x198, vt+0x1a0 (only when table.+0x10 == 0) and the owner's vt+0xac.
    computeIncomeForType(businessType: any): any {
      // 0x422b01..0x422b06: ecx = esi; imul ecx, ecx, 0x30; mov ecx, [ecx+0x47ddc8]
      const ecx = ro_i32(0x47ddc8 + Math.imul(businessType, 0x30));
      if (ecx < 0) {                                      // 0x422b0c..0x422b0e: test ecx, ecx; jns 0x422b1a
        return ecx;                                       // 0x422b10: mov eax, ecx
      }
      // 0x422b1a..0x422b20: fild word [ebx+0xbc]; fdiv dword [0x4802a4] (100.0f)
      let st0: any = div(fromInt32(i16(this.field_0xbc)), fromDouble(ro_f32(0x4802a4)));
      const var_4 = Math.imul(businessType, 0x30);                 // 0x422b26..0x422b28 + 0x422b37: ecx = esi*0x30; [ebp-0x4] = ecx
      // 0x422b2b..0x422b31: fild dword [ecx+0x47ddc8]; fmulp st(1), st
      st0 = mul(st0, fromInt32(ro_i32(0x47ddc8 + var_4)));
      let var_14: any = st0;                                   // 0x422b3c: fstp tbyte [ebp-0x14]
      // 0x422b33..0x422b41: lea edx,[ebp-0x20]; push edx; ecx = ebx; call [vt+0x198] (float out-param)
      const var_20 = localRef(0);                         // [ebp-0x20] float out-param
      let p: any = this.getConditionIncomeFactor(var_20);
      // 0x422b47..0x422b4c: fld dword [eax]; fld tbyte [ebp-0x14]; fmulp st(1), st
      st0 = mul(fromDouble(p.get()), var_14);
      let var_24: any = sub_469efb(st0);                       // 0x422b4e..0x422b53: call sub_469efb; [ebp-0x24] = eax
      // 0x422b56..0x422b60: ecx = [ebp-0x4]; cmp dword [ecx+0x47ddd0], 0; jne 0x422b85
      if (ro_i32(0x47ddd0 + var_4) === 0) {
        var_14 = fromInt32(var_24);                       // 0x422b62 + 0x422b6b: fild dword [ebp-0x24]; fstp tbyte [ebp-0x14]
        // 0x422b65..0x422b70: lea eax,[ebp-0x1c]; push eax; ecx = ebx; call [vt+0x1a0]
        const var_1c = localRef(0);                       // [ebp-0x1c] float out-param
        p = this.getDistrictIncomeFactor(var_1c);
        // 0x422b76..0x422b7b: fld dword [eax]; fld tbyte [ebp-0x14]; fmulp st(1), st
        st0 = mul(fromDouble(p.get()), var_14);
        var_24 = sub_469efb(st0);                         // 0x422b7d..0x422b82: call sub_469efb; [ebp-0x24] = eax
      }
      if (this.field_0x14 !== 0) {                         // 0x422b85..0x422b89: cmp dword [ebx+0x14], 0; je 0x422bba
        var_14 = fromInt32(var_24);                       // 0x422b8b + 0x422b90: fild dword [ebp-0x24]; fstp tbyte [ebp-0x14]
        const e = this.getIllegalKind();                 // 0x422b8e..0x422b95: ecx = ebx; call [vt+0x190]
        // 0x422b9b..0x422ba5: push eax; lea eax,[ebp-0x18]; push eax; ecx = [ebx+0x14]; call [vt+0xac]
        const var_18 = localRef(0);                       // [ebp-0x18] float out-param
        const owner = this.field_0x14;
        p = owner.getCategoryMultiplier(var_18, e);
        // 0x422bab..0x422bb0: fld dword [eax]; fld tbyte [ebp-0x14]; fmulp st(1), st
        st0 = mul(fromDouble(p.get()), var_14);
        var_24 = sub_469efb(st0);                         // 0x422bb2..0x422bb7: call sub_469efb; [ebp-0x24] = eax
      }
      return var_24;                                      // 0x422bba: mov eax, [ebp-0x24]
    }

    // Port of sub_422bc5 — PseudoC-result/sub_422bc5.c; ghidra fcn.00422bc5.c; disasm 0x422bc5
    // vtable slot +0x18c. fastcall (this), plain ret. Income of the own business (+0xb4) scaled by +0xbc/100,
    // vt+0x198 and (only when table.+0x10 == 0) vt+0x1a0.
    /** Current income scaled by condition and district but without owner multiplier. */
    computeIncomeWithoutOwnerBonus(): any {
      // 0x422bce..0x422bd7: eax = [ebx+0xb4]; imul 0x30; mov eax, [eax+0x47ddc8]
      const eax = ro_i32(0x47ddc8 + Math.imul(this.field_0xb4, 0x30));
      if (eax < 0) {                                      // 0x422bdd..0x422bdf: test eax, eax; jns 0x422be6
        return eax;                                       // 0x422be1..0x422be5: ret (eax = table value)
      }
      // 0x422be6..0x422bec: fild word [ebx+0xbc]; fdiv dword [0x4802a4] (100.0f)
      let st0: any = div(fromInt32(i16(this.field_0xbc)), fromDouble(ro_f32(0x4802a4)));
      // 0x422bf2..0x422c01: eax = [ebx+0xb4]*0x30; fild dword [eax+0x47ddc8]; fmulp st(1), st
      st0 = mul(st0, fromInt32(ro_i32(0x47ddc8 + Math.imul(this.field_0xb4, 0x30))));
      let var_c: any = st0;                                    // 0x422c09: fstp tbyte [ebp-0xc]
      // 0x422c03..0x422c0e: lea eax,[ebp-0x14]; push eax; ecx = ebx; call [vt+0x198]
      const var_14 = localRef(0);                         // [ebp-0x14] float out-param
      let p: any = this.getConditionIncomeFactor(var_14);
      // 0x422c14..0x422c19: fld dword [eax]; fld tbyte [ebp-0xc]; fmulp st(1), st
      st0 = mul(fromDouble(p.get()), var_c);
      let var_18: any = sub_469efb(st0);                       // 0x422c1b..0x422c20: call sub_469efb; [ebp-0x18] = eax
      // 0x422c23..0x422c33: ecx = [ebx+0xb4]*0x30; cmp dword [ecx+0x47ddd0], 0; jne 0x422c58
      if (ro_i32(0x47ddd0 + Math.imul(this.field_0xb4, 0x30)) === 0) {
        var_c = fromInt32(var_18);                        // 0x422c35 + 0x422c3e: fild dword [ebp-0x18]; fstp tbyte [ebp-0xc]
        // 0x422c38..0x422c43: lea eax,[ebp-0x10]; push eax; ecx = ebx; call [vt+0x1a0]
        const var_10 = localRef(0);                       // [ebp-0x10] float out-param
        p = this.getDistrictIncomeFactor(var_10);
        // 0x422c49..0x422c4e: fld dword [eax]; fld tbyte [ebp-0xc]; fmulp st(1), st
        st0 = mul(fromDouble(p.get()), var_c);
        var_18 = sub_469efb(st0);                         // 0x422c50..0x422c55: call sub_469efb; [ebp-0x18] = eax
      }
      return var_18;                                      // 0x422c58: mov eax, [ebp-0x18]
    }

    // Port of sub_422c60 — PseudoC-result/sub_422c60.c; ghidra fcn.00422c60.c; disasm 0x422c60
    // vtable slot +0x190. fastcall (this), plain ret. Returns table[+0xb4].+0x10.
    /** Illegal-activity kind of the business type (table +0x10; 0 = legal). */
    getIllegalKind(): any {
      // 0x422c6a..0x422c73: eax = [eax+0xb4]; imul 0x30; mov eax, [eax+0x47ddd0]
      return ro_i32(0x47ddd0 + Math.imul(this.field_0xb4, 0x30));
    }

    // Port of sub_422c80 — PseudoC-result/sub_422c80.c; ghidra fcn.00422c80.c; disasm 0x422c80
    // vtable slot +0x70 (select / deselect). thiscall (this, s0), ret 4 (0x422ceb). _abi.json returns "none".
    setSelected(selected: any): any {
      this.field_0x10 = selected | 0;                           // 0x422c8b: mov [esi+0x10], edi
      // 0x422c8e..0x422c97: cmp dword [esi+0x18], 5; je 0x422cb9; cmp edi, 1; jne 0x422cb9
      if (this.field_0x18 !== 5 && selected === 1) {
        const off = Math.imul(this.field_0xd4, 0x30);      // 0x422c99..0x422c9f: ecx = [esi+0xd4]; imul ecx, ecx, 0x30
        if (ro_i32(0x47ddd0 + off) === 0) {               // 0x422ca2..0x422ca9: cmp dword [ecx+0x47ddd0], 0; jne 0x422cee
          sub_408a92(4, 0);                               // 0x422cab..0x422cb4: push 0; push 4; call sub_408a92; add esp, 8
        } else {
          const t = ro_i32(0x47dde8 + off);               // 0x422cee: mov ecx, [ecx+0x47dde8]
          if (t === 4) {                                  // 0x422cf4..0x422cf7: cmp ecx, 4; je 0x422d00
            sub_408a92(0x44, 0);                          // 0x422d00..0x422d09: push 0; push 0x44; call sub_408a92
          } else if (t === 3) {                           // 0x422cf9..0x422cfc: cmp ecx, 3; je 0x422d0e
            sub_408a92(0x3a, 0);                          // 0x422d0e..0x422d17: push 0; push 0x3a; call sub_408a92
          } else {
            // 0x422d1c..0x422d31: ebx = table[+0xd4].+0x10 - 1; cmp ebx, 3; ja 0x422cab (unsigned)
            const idx = (ro_i32(0x47ddd0 + Math.imul(this.field_0xd4, 0x30)) - 1) | 0;
            if (ugt(idx, 3)) {
              sub_408a92(4, 0);                           // 0x422cab..0x422cb4: push 0; push 4; call sub_408a92
            } else {
              // 0x422d37: jmp [4*ebx + 0x480354]; table 0x480354 = {0x422d60, 0x422d4f, 0x422d3e, 0x422d71}
              switch (idx) {
                case 0: sub_408a92(0x39, 0); break;       // 0x422d60..0x422d69: push 0; push 0x39
                case 1: sub_408a92(0x3b, 0); break;       // 0x422d4f..0x422d58: push 0; push 0x3b
                case 2: sub_408a92(0x3c, 0); break;       // 0x422d3e..0x422d47: push 0; push 0x3c
                default: sub_408a92(0x3d, 0); break;      // case 3: 0x422d71..0x422d7a: push 0; push 0x3d
              }
            }
          }
        }
      } else if (selected === 1) {                             // 0x422cb9..0x422cbc: cmp edi, 1; jne 0x422cca
        sub_408a92(9, 0);                                 // 0x422cbe..0x422cc7: push 0; push 9; call sub_408a92
      }
      this.field_0x24 = 0;                                 // 0x422cca: mov dword [esi+0x24], 0
      // 0x422cd1..0x422cdb: test edi, edi; jne 0x422ce7; cmp esi, [0x48029c]; jne 0x422ce7
      if (selected === 0 && this === G.data_48029c) {
        G.data_48029c = 0;                                // 0x422cdd: mov dword [0x48029c], 0
      }
      return; // eax not set: original returns caller's stale eax (0x422ceb; _abi.json returns "none")
    }

    // Port of sub_422d82 — PseudoC-result/sub_422d82.c; ghidra fcn.00422d82.c; disasm 0x422d82
    // vtable slot +0x1b0. fastcall (this), plain ret (0x422ddf). Re-rolls the business type from the block's
    // picker and resets the owner. Returns the eax of the final vt+0x74 call.
    /** Picks a new random business type from the block, resets income and owner. */
    rerollBusinessType(): any {
      // 0x422d88..0x422d93: ecx = [ebx+0x8]; call sub_43c184; cmp eax, [ebx+0x14]; je 0x422d9c
      if (this.field_0x8.getLocalPlayer() !== this.field_0x14) {
        this.field_0x18 = 5;                               // 0x422d95: mov dword [ebx+0x18], 5
      }
      // 0x422d9c..0x422da5: eax = [ebx+0xb4]*0x30; push dword [eax+0x47ddcc]
      const t = ro_i32(0x47ddcc + Math.imul(this.field_0xb4, 0x30));
      const blk = this.field_0x40;                         // 0x422dab: mov ecx, [ebx+0x40]
      const r = blk.vt16c();                   // 0x422dae..0x422db0: call [vt+0x16c]; 0x422db6: push eax
      // 0x422db7..0x422dba: ecx = [ebx+0x40]; call sub_4202a0 (ret 8). Stack-sharing (_abi.md §8, proven): the push at
      // 0x422da5 survived vt+0x16c and is sub_4202a0's 2nd slot.
      const eax = this.field_0x40.pickRandomBusinessType(r, t);
      this.setBusinessType(eax);                        // 0x422dbf..0x422dc4: push eax; ecx = ebx; call [vt+0x17c]
      this.collectIncome();                             // 0x422dca..0x422dce: ecx = ebx; call [vt+0x184]
      return this.setOwner(0);                    // 0x422dd4..0x422dda: push 0; ecx = ebx; call [vt+0x74]
    }

    // Port of sub_422de0 — PseudoC-result/sub_422de0.c; ghidra fcn.00422de0.c; disasm 0x422de0
    // vtable slot +0xfc. thiscall (this, s0 unused), ret 4 (0x422e06).
    onDestroyed(killer: any): any {
      sub_408a92(1, 0);                                   // 0x422de6..0x422dea: push 0; push 1; call sub_408a92 (cleaned at 0x422e01)
      this.notifyChange(0x40);                        // 0x422def..0x422df5: push 0x40; ecx = ebx; call [vt+0x30]
      // 0x422df8..0x422dfc: push ebx; ecx = [ebx+0x8]; call sub_43bce0 (ret 4); 0x422e01: add esp, 8
      return this.field_0x8.replaceBuildingWithEmptyLots(this);
    }

    // Port of sub_422e10 — PseudoC-result/sub_422e10.c; ghidra fcn.00422e10.c; disasm 0x422e10
    // vtable slot +0x1b4. fastcall (this), plain ret. Returns (uint16)trunc(table[+0xb4].+0x18 * *vt+0x1a4()).
    /** Table +0x18 value of the business type times getRiskFactor, as uint16. */
    getRiskLevel(): any {
      // 0x422e19..0x422e22: eax = [ebx+0xb4]*0x30; fild dword [eax+0x47ddd8]
      const var_c = fromInt32(ro_i32(0x47ddd8 + Math.imul(this.field_0xb4, 0x30)));   // 0x422e2e: fstp tbyte [ebp-0xc]
      // 0x422e28..0x422e33: lea eax,[ebp-0x10]; push eax; ecx = ebx; call [vt+0x1a4]
      const var_10 = localRef(0);                         // [ebp-0x10] float out-param
      const p = this.getRiskFactor(var_10);
      // 0x422e39..0x422e3e: fld dword [eax]; fld tbyte [ebp-0xc]; fmulp st(1), st
      const st0 = mul(fromDouble(p.get()), var_c);
      return sub_469eda(st0);                             // 0x422e40: call sub_469eda (eax = movzx result)
    }

    // Port of sub_422e50 — PseudoC-result/sub_422e50.c; ghidra fcn.00422e50.c; disasm 0x422e50
    // vtable slot +0x1b8. ecx unread (Q1). Returns 0.
    /** Stub returning 0; no known callers. */
    unusedQuery1b8(): any {
      return 0;                                           // 0x422e53: xor eax, eax
    }

    // Port of sub_422e57 — PseudoC-result/sub_422e57.c; ghidra fcn.00422e57.c; disasm 0x422e57
    // vtable slot +0x15c. ecx unread (Q1); one stack slot, unread; ret 4 (0x422e5d). Returns 0.
    canBeEnteredBy(mobile: any): any {
      return 0;                                           // 0x422e5a: xor eax, eax
    }

    // Port of sub_422e60 — PseudoC-result/sub_422e60.c; ghidra fcn.00422e60.c; disasm 0x422e60
    // vtable slot +0x198. thiscall (this, s0 = float* out), ret 4. Writes the HP-ratio multiplier into *s0 and returns s0
    // (s0 is a ref, _conventions.md §4).
    /** Writes the HP-ratio income multiplier into outFactor and returns it. */
    getConditionIncomeFactor(outFactor: any): any {
      let eax: any = this.getMaxHitPoints();                    // 0x422e6d..0x422e71: ecx = ebx; call [vt+0xf8]
      let ecx: any = u16(this.field_0x20);                      // 0x422e77: movzx ecx, word [ebx+0x20]
      if (eax === ecx) {                                  // 0x422e7b..0x422e7d: cmp eax, ecx; jne 0x422e8d
        outFactor.set(toFloat32(fromInt32(1)));                 // 0x422e7f..0x422e81: fld1; fstp dword [esi]
        return outFactor;                                       // 0x422e83: mov eax, esi
      }
      eax = this.getMaxHitPoints();                        // 0x422e8d..0x422e91: ecx = ebx; call [vt+0xf8]
      let var_18: any = eax | 0;                               // 0x422e97: mov [ebp-0x18], eax
      // 0x422e9a..0x422e9d: fild dword [ebp-0x18]; fmul qword [0x480364] (0.75)
      let st0: any = mul(fromInt32(var_18), fromDouble(ro_f64(0x480364)));
      ecx = u16(this.field_0x20);                          // 0x422ea3: movzx ecx, word [ebx+0x20]
      var_18 = ecx;                                       // 0x422ea7: mov [ebp-0x18], ecx
      // 0x422eaa..0x422eaf: ficomp dword [ebp-0x18]; fnstsw ax; sahf
      const sw = fcomSW(st0, fromInt32(var_18));
      // 0x422eb0: mov [ebp-0x4], ecx (dead store)
      // 0x422eb3..0x422eb5: jae 0x422f05 (CF = C0 clear); jp 0x422f05 (PF = C2 set)
      if ((sw & 0x100) === 0 || (sw & 0x400) !== 0) {
        outFactor.set(toFloat32(fromInt32(0)));                 // 0x422f05..0x422f07: fldz; fstp dword [esi]
        return outFactor;                                       // 0x422f09: mov eax, esi
      }
      var_18 = ecx;                                       // 0x422eb7: mov [ebp-0x18], ecx
      let var_10: any = fromInt32(var_18);                     // 0x422eba + 0x422ebf: fild dword [ebp-0x18]; fstp tbyte [ebp-0x10]
      eax = this.getMaxHitPoints();                        // 0x422ebd..0x422ec4: ecx = ebx; call [vt+0xf8]
      var_18 = eax | 0;                                   // 0x422eca: mov [ebp-0x18], eax
      // 0x422ecd..0x422ed0: fild dword [ebp-0x18]; fmul qword [0x480364] (0.75)
      st0 = mul(fromInt32(var_18), fromDouble(ro_f64(0x480364)));
      // 0x422ed6..0x422ed9: fld tbyte [ebp-0x10]; fsubrp st(1), st (bytes DE E1: st1 = st0 - st1)
      st0 = sub(var_10, st0);
      var_10 = st0;                                       // 0x422edd: fstp tbyte [ebp-0x10]
      eax = this.getMaxHitPoints();                        // 0x422edb..0x422ee2: ecx = ebx; call [vt+0xf8]
      var_18 = eax | 0;                                   // 0x422ee8: mov [ebp-0x18], eax
      // 0x422eeb..0x422eee: fild dword [ebp-0x18]; fmul qword [0x48036c] (0.25)
      st0 = mul(fromInt32(var_18), fromDouble(ro_f64(0x48036c)));
      // 0x422ef4..0x422ef7: fld tbyte [ebp-0x10]; fdivrp st(1), st (bytes DE F1: st1 = st0 / st1)
      st0 = div(var_10, st0);
      outFactor.set(toFloat32(st0));                            // 0x422ef9: fstp dword [esi]
      return outFactor;                                         // 0x422efb: mov eax, esi
    }

    // Port of sub_422f13 — PseudoC-result/sub_422f13.c; ghidra fcn.00422f13.c; disasm 0x422f13
    // vtable slot +0x160. fastcall (this), plain ret. Returns trunc((double)((u32)vt+0x178() / (u32)vt+0xf8()) * 0.5f).
    getRepairCost(): any {
      const eax = this.getPropertyValue();                 // 0x422f19..0x422f1d: ecx = ebx; call [vt+0x178]; 0x422f23: push eax
      const ecx = this.getMaxHitPoints();                  // 0x422f24..0x422f2e: ecx = ebx; call [vt+0xf8]; mov ecx, eax
      // 0x422f30..0x422f33: pop eax; xor edx, edx; div ecx (unsigned 32-bit quotient)
      // CBusinessBuilding's slot +0xf8 is sub_4234a3 = dword [0x47ddd4 + 0x30*field_0xb4], nonzero for every business
      // type 0..160; it is 0 only for an out-of-range type (entry 161).
      const q = udiv32(eax, ecx, 0x422f33);
      const d = sub_46c675(q);                            // 0x422f35: call sub_46c675 ((double)(u32)eax)
      let st0: any = sub_469ecf(d);                            // 0x422f3a: call sub_469ecf (fld qword edx:eax)
      st0 = mul(st0, fromDouble(ro_f32(0x480374)));       // 0x422f3f: fmul dword [0x480374] (0.5f)
      return sub_469efb(st0);                             // 0x422f45: call sub_469efb
    }

    // Port of sub_422f50 — PseudoC-result/sub_422f50.c; ghidra fcn.00422f50.c; disasm 0x422f50
    // vtable slot +0x1c0. thiscall (this, s0), ret 4 (0x422fad). Base by the block kind (0 → 10, 1 → 5, else 0) plus a
    // bonus from jump table 0x480378 on s0; negative (as int16) → 0.
    /** Attempt count (by district and unit type) at which a capture raises an alarm. */
    getAttemptsBeforeAlarm(unitType: any): any {
      const blk = this.field_0x40;                       // 0x422f5b: mov ecx, [eax+0x40]
      const ebx0 = blk.getDistrictClass();                // 0x422f5e..0x422f60: call [vt+0x16c]; 0x422f66: mov ebx, eax
      let edx: any;
      if (ebx0 === 0) {                                   // 0x422f68..0x422f6a: test ebx, ebx; jne 0x422f73
        edx = 0xa;                                        // 0x422f6c: mov edx, 0xa
      } else if (ebx0 === 1) {                            // 0x422f73..0x422f76: cmp ebx, 1; jne 0x422f7f
        edx = 5;                                          // 0x422f78: mov edx, 5
      } else {
        edx = 0;                                          // 0x422f7f: xor edx, edx
      }
      if (!ugt(unitType, 9)) {                                 // 0x422f84..0x422f87: cmp ebx, 9; ja 0x422fa0 (unsigned)
        // 0x422f89: jmp [4*ebx + 0x480378]; table 0x480378 = {0x422fa0, 0x422fb0, 0x422f90, 0x422f96, 0x422f9c,
        // 0x422fa0, 0x422fa0, 0x422fa0, 0x422fb0, 0x422f96}
        switch (unitType) {
          case 1: case 8: edx = setLo16(edx, edx + 1); break;    // 0x422fb0: inc dx; jmp 0x422fa0
          case 2: edx = setLo16(edx, edx + 3); break;            // 0x422f90: add dx, 3
          case 3: case 9: edx = setLo16(edx, edx + 5); break;    // 0x422f96: add dx, 5
          case 4: edx = setLo16(edx, edx + -2); break;           // 0x422f9c: add dx, -2
          default: break;                                        // cases 0, 5, 6, 7: 0x422fa0
        }
      }
      // 0x422fa0..0x422fa7: xor eax, eax; cmp dx, ax; js 0x422fa9; mov eax, edx
      let eax: any = 0;
      if (lo16s(edx) >= 0) {
        eax = edx;
      }
      return eax;                                         // 0x422fa9..0x422fad
    }

    // Port of sub_422fb4 — PseudoC-result/sub_422fb4.c; ghidra fcn.00422fb4.c; disasm 0x422fb4
    // vtable slot +0x164. thiscall (this, s0 = attacking object, s1 = int16 in the low word), ret 8.
    // Returns 1 (not captured / captured by the attacker) or 0.
    attemptCapture(attacker: any, attemptCount: any): any {
      let bx: any = lo16s(attemptCount);                               // 0x422fc5: mov bx, word [ebp+0xc]
      // 0x422fc9..0x422fd2: ecx = edi; call [vt+0x0]; cmp eax, 5; jne 0x4231fe
      if (attacker.getKind() !== 5) {
        return 1;                                         // 0x4231fe: mov eax, 1
      }
      // 0x422fd8..0x422fe2: ecx = edi; call [vt+0x78]; cmp eax, [esi+0x14]; je 0x4231fe
      if (attacker.getOwner() === this.field_0x14) {
        return 1;                                         // 0x4231fe: mov eax, 1
      }
      let eax: any = this.computeCaptureChance(attacker);              // 0x422fe8..0x422fed: push edi; ecx = esi; call [vt+0x1bc]
      // 0x422ff3..0x422ffd: test bx, bx; ecx = 1; jg 0x422fff; xor ecx, ecx (signed 16-bit)
      let ecx: any = (bx > 0) ? 1 : 0;
      eax = (eax - Math.imul(ecx, 0x2d)) | 0;             // 0x422fff..0x423002: imul ecx, ecx, 0x2d; sub eax, ecx
      // 0x423004..0x42300b: ecx = [esi+0x14]; neg ecx; sbb ecx, ecx; neg ecx (ecx = owner != 0)
      ecx = (this.field_0x14 !== 0) ? 1 : 0;
      eax = (eax - Math.imul(ecx, -0xf)) | 0;             // 0x42300d..0x423010: imul ecx, ecx, -0xf; sub eax, ecx
      let var_120: any = lo16s(eax);                           // 0x423012: mov word [ebp-0x120], ax
      let var_128: any = this.getHitPoints();                // 0x423019..0x423023: ecx = esi; call [vt+0xf4]; [ebp-0x128] = eax
      const var_10 = fromInt32(var_128);                  // 0x423029 + 0x423031: fild dword [ebp-0x128]; fstp tbyte [ebp-0x10]
      var_128 = this.getMaxHitPoints();                    // 0x42302f..0x42303c: ecx = esi; call [vt+0xf8]; [ebp-0x128] = eax
      // 0x423042..0x42304d: fild dword [ebp-0x128]; fld tbyte [ebp-0x10]; fxch st(1); fdivp st(1), st
      // (bytes DE F9: st1 = st1 / st0 → var_10 / fild)
      const st0 = div(var_10, fromInt32(var_128));
      const var_11c = toFloat32(st0);                     // 0x42304f: fstp dword [ebp-0x11c]

      if (this.field_0x14 === 0) {                         // 0x423055..0x423059: cmp dword [esi+0x14], 0; jne 0x42309b
        // 0x42305b..0x42306a: ecx = edi; call [vt+0x18c]; push eax; ecx = esi; call [vt+0x1c0]
        eax = this.getAttemptsBeforeAlarm(attacker.getUnitType());
        if (lo16s(eax) === bx) {                          // 0x423070..0x423073: cmp ax, bx; je 0x42320c
          // 0x42320c..0x423213: push 0x78; call sub_46a378 (operator new); add esp, 4
          let var_118: any = sub_46a378(0x78);
          if (var_118 !== 0) {                            // 0x423216..0x42321e: test eax, eax; [ebp-0x118] = eax; je 0x423233
            zeroInit(var_118, 'CCommandEx_48da88');       // decision X2: new memory is zero-filled (class of sub_4460c5, size 0x78)
            // 0x423220..0x423228: push 0; push edi; push [esi+0x8]; ecx = eax; call sub_4460c5 (ret 0xc)
            var_118 = var_118.initCommandEx48da88(this.field_0x8, attacker, 0);   // 0x42322d: [ebp-0x118] = eax
          }
          // 0x423233..0x423242: lea ecx,[ebp-0x114]; push ecx; lea ecx,[esi+0x8]; [ebp-0x4] = ecx; ecx = [ecx];
          // call sub_43c150 (ret 4); 0x423247: push dword [eax]
          const var_114 = zeroInit({}, 'CPtr');           // [ebp-0x114] stack CPtr (decision X2 / X3)
          const tick = this.field_0x8.copyGameTimeTo(var_114).field_0x0;
          // 0x423249..0x423256: push 1; push [ebp-0x118]; ecx = [[ebp-0x4]] (world); call sub_43af10 (ret 0xc)
          this.field_0x8.scheduleEvent(var_118, 1, tick);
          var_120 = lo16s(var_120 + -0x64);               // 0x42325b: add word [ebp-0x120], -0x64
          // 0x423263..0x42327a: ecx = edi; call [vt+0x78]; push eax; ecx = world; call sub_43c184; ecx = eax; pop eax;
          // cmp eax, ecx; jne 0x42309b
          const a = attacker.vt78();
          if (a === this.field_0x8.getLocalPlayer()) {
            const name = this.getTypeName();           // 0x423280..0x423284: ecx = esi; call [vt+0x18]; 0x423287: push eax
            // 0x423288..0x423291: push 0x17; push 0x1e; ecx = 0x4a0cc0; call sub_467000 (ret 8)
            const fmt = sub_467000(G.data_4a0cc0, 0x1e, 0x17);
            // 0x423296..0x42329e: push eax; lea ecx,[ebp-0x110]; push ecx; call sub_46956c (sprintf, caller cleanup)
            // Stack-sharing (_abi.md §8, proven): the push at 0x423287 survived sub_467000.
            // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x110] here (X8, unbounded sprintf).
            const var_110 = new Int8Array(0x100);         // stack char[0x100] at [ebp-0x110..ebp-0x11]
            sub_46956c(var_110, fmt, name);
            // 0x4232a3..0x4232ae: lea ecx,[ebp-0x110]; push ecx; ecx = esi; call [vt+0x60] (pops 0: the push stays)
            const pos = this.getPosition();
            // 0x4232b1..0x4232b9: push eax; push 1; call sub_408a70; add esp, 0x18 (6 slots, incl. sprintf's 3)
            // Stack-sharing (_abi.md §8, proven): the buffer pushed at 0x4232a9 is sub_408a70's 3rd slot; slots 4..6 are
            // sprintf's leftover args (buf, fmt, name).
            sub_408a70(1, pos, var_110, var_110, fmt, name);
          }
          // 0x4232bc: jmp 0x42309b
        } else {
          // 0x423079..0x423088: ecx = edi; call [vt+0x18c]; push eax; ecx = esi; call [vt+0x1c0]
          eax = this.getAttemptsBeforeAlarm(attacker.getUnitType());
          if (lo16s(eax) < bx) {                          // 0x42308e..0x423091: cmp ax, bx; jge 0x42309b (signed 16)
            var_120 = lo16s(var_120 + -0x64);             // 0x423093: add word [ebp-0x120], -0x64
          }
        }
      }

      // 0x42309b
      let goSuccess: any;                                      // true → 0x4230d7, false → 0x423178
      // 0x42309b..0x4230a7: ecx = esi; call [vt+0x190]; test eax, eax; jne 0x4230bc
      if (this.getIllegalKind() === 0 &&
          // 0x4230a9..0x4230ba: push 0x64; ecx = [esi+0x8] (not read per _abi.json); call sub_43b187 (ret 4);
          // cmp ax, word [ebp-0x120]; jle 0x4230d7 (signed 16)
          lo16s(sub_43b187(0x64)) <= var_120) {
        goSuccess = true;
      } else {
        // 0x4230bc..0x4230d1: fld dword [ebp-0x11c]; fcomp qword [0x4803a0] (0.15); fnstsw ax; sahf;
        // jae 0x423178 (CF = C0 clear); jp 0x423178 (PF = C2 set)
        const sw = fcomSW(fromDouble(var_11c), fromDouble(ro_f64(0x4803a0)));
        goSuccess = !((sw & 0x100) === 0 || (sw & 0x400) !== 0);
      }

      if (goSuccess) {
        // 0x4230d7..0x4230ec: ecx = edi; call [vt+0x78]; push eax; ecx = [esi+0x8]; call sub_43c184; ecx = eax; pop eax;
        // cmp eax, ecx; jne 0x42315b
        const a = attacker.getOwner();
        if (a === this.field_0x8.getLocalPlayer()) {
          // 0x4230ee..0x4230fb: call sub_408b87; mov ecx, 6; cdq; idiv ecx; mov ebx, edx
          const r = (sub_408b87() % 6) | 0;
          if (ugt(r, 4)) {                                // 0x4230fd..0x423100: cmp ebx, 4; ja 0x42314f (unsigned)
            sub_408a92(0x4a, 0);                          // 0x42314f..0x423158: push 0; push 0x4a; call sub_408a92
          } else {
            // 0x423102: jmp [4*ebx + 0x4803a8]; table 0x4803a8 = {0x423109, 0x423117, 0x423125, 0x423133, 0x423141}
            switch (r) {
              case 0: sub_408a92(0x45, 0); break;         // 0x423109..0x423112: push 0; push 0x45
              case 1: sub_408a92(0x46, 0); break;         // 0x423117..0x423120: push 0; push 0x46
              case 2: sub_408a92(0x47, 0); break;         // 0x423125..0x42312e: push 0; push 0x47
              case 3: sub_408a92(0x48, 0); break;         // 0x423133..0x42313c: push 0; push 0x48
              default: sub_408a92(0x49, 0); break;        // case 4: 0x423141..0x42314a: push 0; push 0x49
            }
          }
        }
        // 0x42315b..0x423167: ecx = edi; call [vt+0x78]; push eax; ecx = esi; call [vt+0x74]
        this.setOwner(attacker.getOwner());
        return 1;                                         // 0x42316a: mov eax, 1
      }

      // 0x423178
      if (bx === 0) {                                     // 0x423178..0x42317b: test bx, bx; jne 0x4231f3
        // 0x42317d..0x423192: ecx = edi; call [vt+0x78]; push eax; ecx = [esi+0x8]; call sub_43c184; pop eax;
        // cmp eax, ecx; jne 0x4231f3
        const a = attacker.getOwner();
        if (a === this.field_0x8.getLocalPlayer()) {
          // 0x423194..0x4231a1: call sub_408b87; mov ecx, 5; cdq; idiv ecx; mov ebx, edx
          const r = (sub_408b87() % 5) | 0;
          if (ugt(r, 3)) {                                // 0x4231a3..0x4231a6: cmp ebx, 3; ja 0x4231e7 (unsigned)
            sub_408a92(0x34, 0);                          // 0x4231e7..0x4231f0: push 0; push 0x34; call sub_408a92
          } else {
            // 0x4231a8: jmp [4*ebx + 0x4803bc]; table 0x4803bc = {0x4231af, 0x4231bd, 0x4231cb, 0x4231d9}
            switch (r) {
              case 0: sub_408a92(0x30, 0); break;         // 0x4231af..0x4231b8: push 0; push 0x30
              case 1: sub_408a92(0x31, 0); break;         // 0x4231bd..0x4231c6: push 0; push 0x31
              case 2: sub_408a92(0x32, 0); break;         // 0x4231cb..0x4231d4: push 0; push 0x32
              default: sub_408a92(0x33, 0); break;        // case 3: 0x4231d9..0x4231e2: push 0; push 0x33
            }
          }
        }
      }
      return 0;                                           // 0x4231f3: xor eax, eax
    }

    // Port of sub_4232c1 — PseudoC-result/sub_4232c1.c; ghidra fcn.004232c1.c; disasm 0x4232c1
    // vtable slot +0x1c4. ecx unread (Q1); thiscall (this, s0 = object), ret 4. Value of s0 by its vt+0x18c kind when
    // its vt+0x0 kind is 5.
    /** Capture-chance weight of a character by its unit type (0 if not a character). */
    getUnitCaptureInfluence(unit: any): any {
      // 0x4232c8..0x4232cf: call [vt+0x0]; cmp eax, 5; jne 0x423323
      if (unit.getKind() !== 5) {
        return 0;                                         // 0x423323: xor eax, eax
      }
      const ebx = unit.getUnitType();                   // 0x4232d4..0x4232dc: call [vt+0x18c]; mov ebx, eax
      if (ebx === 0) {                                    // 0x4232de..0x4232e0: test ebx, ebx; jne 0x4232ec
        return 5;                                         // 0x4232e2: mov eax, 5
      }
      if (ebx === 1 || ebx === 8) {                       // 0x4232ec..0x4232f4: cmp ebx, 1; je 0x4232f6; cmp ebx, 8; jne 0x423300
        return 6;                                         // 0x4232f6: mov eax, 6
      }
      if (ebx === 2) {                                    // 0x423300..0x423303: cmp ebx, 2; jne 0x42330f
        return 0xa;                                       // 0x423305: mov eax, 0xa
      }
      if (ebx === 3 || ebx === 9) {                       // 0x42330f..0x423317: cmp ebx, 3; je 0x423319; cmp ebx, 9; jne 0x423323
        return 0x14;                                      // 0x423319: mov eax, 0x14
      }
      return 0;                                           // 0x423323: xor eax, eax
    }

    // Port of sub_423330 — PseudoC-result/sub_423330.c; ghidra fcn.00423330.c; disasm 0x423330
    // vtable slot +0x1bc. thiscall (this, s0 = object), ret 4 (0x4234a0). Base value interpolated from the read-only
    // table 0x47fcb0 (8-byte entries {int16 value @+0, int32 threshold @+4}; 0x47fcac = threshold before entry 0) by
    // vt+0x188, then adjusted by sub_4232c1-style values (vt+0x1c4) of the objects in the 9×9 cell square around +0x28:
    // subtracted when the object's vt+0x78 differs from s0's vt+0x78, added when equal. The result is in ax; the upper
    // eax half is that of the last loop compare (lo16s(field_0x28) + 4), reproduced literally.
    /** Capture percentage from income bracket, adjusted by nearby friendly/enemy units. */
    computeCaptureChance(attacker: any): any {
      const var_28 = this.computeIncome();              // 0x42333b..0x423345: ecx = edi; call [vt+0x188]; [ebp-0x28] = eax
      let var_2c: any = 0;                                     // 0x423348: mov word [ebp-0x2c], 0
      // 0x42334e..0x423354: cmp dword [0x47fcb4], eax; jge 0x42336a (signed)
      if (ro_i32(0x47fcb4) < var_28) {
        let eax: any;
        do {
          var_2c = lo16s(var_2c + 1);                     // 0x423356: inc word [ebp-0x2c]
          // 0x42335a..0x42335e: movsx eax, word [ebp-0x2c]; mov eax, [8*eax + 0x47fcb4]
          eax = ro_i32(0x47fcb4 + 8 * var_2c);
        } while (eax < var_28);                           // 0x423365..0x423368: cmp eax, [ebp-0x28]; jl 0x423356
      }
      const var_10 = var_2c << 3;                         // 0x42336a..0x423371: movsx eax, word [ebp-0x2c]; shl eax, 3
      let eax: any = ro_i16(0x47fcb0 + var_10);                // 0x423374: movsx eax, word [eax+0x47fcb0]
      const ebxAddr = 0x47fcb8 + var_10;                  // 0x42337b..0x42337e: lea ebx, [ecx+0x47fcb8]
      eax = (eax - ro_i16(ebxAddr)) | 0;                  // 0x423384..0x423387: movsx ecx, word [ebx]; sub eax, ecx
      let esi: any = ro_i32(0x47fcb4 + var_10);                // 0x423389..0x42338c: esi = [ecx+0x47fcb4]
      const var_c = esi;                                  // 0x423392: mov [ebp-0xc], esi
      esi = (esi - var_28) | 0;                           // 0x423395: sub esi, [ebp-0x28]
      eax = Math.imul(eax, esi);                          // 0x423398: imul esi (edx:eax; edx is discarded by the cdq below)
      esi = (var_c - ro_i32(0x47fcac + var_10)) | 0;      // 0x42339a..0x42339d: esi = [ebp-0xc] - [ecx+0x47fcac]
      // 0x4233a3..0x4233a4: cdq; idiv esi
      // esi is never 0: the scan (0x423356..0x423368) stops at k <= 3 (threshold 0x47fccc = 0x7fffffff >= any int32),
      // and the thresholds 0, 25000, 100000, 1000000, 0x7fffffff (0x47fcac + 8k) strictly increase.
      eax = idiv32(eax, esi, 0x4233a4);
      eax = (eax + ro_i32(ebxAddr)) | 0;                  // 0x4233a6: add eax, dword [ebx] (dword read at 0x47fcb8 + off)
      let var_2a: any = lo16s(eax);                            // 0x4233a8: mov word [ebp-0x2a], ax
      // 0x4233ac..0x4233b4: ecx = [ebp+0x8]; call [vt+0x78]; [ebp-0x24] = eax
      const var_24 = attacker.getOwner();
      // 0x4233b7..0x4233d2: mov ax, word [edi+0x28]; [ebp-0x8] = eax; cwde; add eax, 4; ecx = [ebp-0x8]; add cx, -4;
      // mov word [ebp-0x20], cx; movsx ecx, cx; cmp eax, ecx; jl 0x423496
      eax = (lo16s(this.field_0x28) + 4) | 0;
      let var_20: any = lo16s(lo16s(this.field_0x28) + -4);
      if (eax >= var_20) {
        // 0x4233d8..0x4233e1: [ebp-0x18] = &this+0x2a; [ebp-0x14] = &this+0x28 (local aliases)
        do {
          // 0x4233e4..0x423401: mov ax, word [this+0x2a]; [ebp-0x4] = eax; cwde; add eax, 4; ecx = [ebp-0x4];
          // add cx, -4; mov word [ebp-0x1e], cx; movsx ecx, cx; cmp eax, ecx; jl 0x42347d
          eax = (hi16s(this.field_0x28) + 4) | 0;
          let var_1e: any = lo16s(hi16s(this.field_0x28) + -4);
          if (eax >= var_1e) {
            // 0x423403..0x423409: lea esi,[edi+0x8]; lea ecx,[edi+0x2a]; [ebp-0x1c] = ecx (local aliases)
            let ecx: any;
            do {
              // 0x42340c..0x423411: push dword [ebp-0x20] (packed: lo = [ebp-0x20], hi = [ebp-0x1e]); ecx = [esi];
              // call sub_43bfb0 (ret 4)
              if (this.field_0x8.isCellInMapBounds(pack16(var_20, var_1e)) !== 0) {   // 0x423416..0x423418: test eax, eax; je 0x423468
                // 0x42341a..0x42341f: push dword [ebp-0x20]; ecx = [esi]; call sub_43ab00 (ret 4)
                const idx = this.field_0x8.getCellObjectId(pack16(var_20, var_1e));
                // 0x423424..0x423429: push eax; ecx = [esi] (world); edx = [ecx]; call [vt+0x4]
                const w = this.field_0x8;
                const cell = w.getObjectById(idx);
                // 0x42342c..0x423430: ecx = eax; edx = [ecx]; call [vt+0x130]; 0x423436: mov ebx, eax
                const ebx = cell.getFirstOccupant();
                if (ebx !== 0) {                          // 0x423438..0x42343a: test ebx, ebx; je 0x423468
                  // 0x42343c..0x423446: ecx = ebx; call [vt+0x78]; cmp eax, [ebp-0x24]; je 0x423459
                  if (ebx.getOwner() !== var_24) {
                    // 0x423448..0x423453: push ebx; ecx = edi; call [vt+0x1c4]; sub word [ebp-0x2a], ax
                    var_2a = lo16s(var_2a - this.getUnitCaptureInfluence(ebx));
                  } else {
                    // 0x423459..0x423464: push ebx; ecx = edi; call [vt+0x1c4]; add word [ebp-0x2a], ax
                    var_2a = lo16s(var_2a + this.getUnitCaptureInfluence(ebx));
                  }
                }
              }
              var_1e = lo16s(var_1e + 1);                 // 0x423468: inc word [ebp-0x1e]
              // 0x42346c..0x42347b: ecx = [ebp-0x1c]; movsx ecx, word [ecx] (+0x2a); add ecx, 4;
              // movsx edx, word [ebp-0x1e]; cmp ecx, edx; jge 0x42340c
              ecx = (hi16s(this.field_0x28) + 4) | 0;
            } while (ecx >= var_1e);
          }
          // 0x42347d
          var_20 = lo16s(var_20 + 1);                     // 0x42347d: inc word [ebp-0x20]
          // 0x423481..0x423490: eax = [ebp-0x14]; movsx eax, word [eax] (+0x28); add eax, 4; movsx ecx, word [ebp-0x20];
          // cmp eax, ecx; jge 0x4233e4
          eax = (lo16s(this.field_0x28) + 4) | 0;
        } while (eax >= var_20);
      }
      return setLo16(eax, var_2a) | 0;                    // 0x423496: mov ax, word [ebp-0x2a] (upper half of eax kept)
    }

    // Port of sub_4234a3 — PseudoC-result/sub_4234a3.c; ghidra fcn.004234a3.c; disasm 0x4234a3
    // vtable slot +0xf8. fastcall (this), plain ret (0x4234bf). Returns table[+0xb4].+0x14.
    getMaxHitPoints(): any {
      // 0x4234aa..0x4234b6: eax = [this+0xb4]; imul eax, eax, 0x30; mov eax, dword [eax+0x47ddd4]
      return ro_i32(0x47ddd4 + Math.imul(this.field_0xb4, 0x30));
    }

    // Port of sub_4234c0 — PseudoC-result/sub_4234c0.c; ghidra fcn.004234c0.c (absent); disasm 0x4234c0
    // vtable slot +0xe8. ecx unread (Q1). Returns 4.
    getVisionRadius(): any {
      return 4;                              // 0x4234c3: mov eax, 0x4
    }

    // Port of sub_4234d0 — PseudoC-result/sub_4234d0.c; ghidra fcn.004234d0.c (absent); disasm 0x4234d0
    // vtable slot +0xb8. fastcall (this), plain ret.
    getPickHeight(): any {
      if (this.field_0x18 === 5) {           // 0x4234d7..0x4234de: cmp dword [eax+0x18], 0x5; jne 0x4234e6
        return 0;                            // 0x4234e0: xor eax, eax
      }
      let eax: any = 0x1c;                        // 0x4234ed: mov eax, 0x1c
      if (this.field_0x18 !== 3) {           // 0x4234e6..0x4234f2: cmp dword [eax+0x18], 0x3; je 0x4234f6
        eax = (eax & 0xffffff00) | 0x2c;     // 0x4234f4: mov al, 0x2c (upper bytes of 0x1c are 0 → 0x2c)
      }
      return eax;
    }

    // Port of sub_423500 — PseudoC-result/sub_423500.c; ghidra fcn.00423500.c (absent); disasm 0x423500
    // vtable slot +0x5c. fastcall (this), plain ret (0x4237ab). PseudoC's "arg2 @ edi" is not an input
    // (_abi.json psc_mismatch; edi is written at 0x4235ec before any read).
    // Locals: var_38 = word [ebp-0x38] (radius from vt+0xe8), var_3c = word [ebp-0x3c] (x),
    // var_3a = word [ebp-0x3a] (y), var_34 = dword [ebp-0x34] (chosen object), var_30/var_2e = words [ebp-0x30]/[ebp-0x2e]
    // (grid column/row). [ebp-0x18] / [ebp-0x20] = movsx var_38.
    scanSurroundings(): any {
      // 0x42350c..0x423512: ecx = [this+8]; call sub_43c184
      let eax: any = this.field_0x8.getLocalPlayer();
      if (eax === this.field_0x14) {         // 0x423517..0x42351d: cmp eax, dword [ecx+0x14]; jne 0x423539
        eax = this.getBusinessCategory();      // 0x42351f..0x423521: call [vt+0x1a8]
        if (eax !== 7) {                     // 0x423527..0x42352a: cmp eax, 0x7; je 0x423539
          // 0x42352c..0x423534: ecx = this; call sub_4393c6; jmp 0x4237a5 (eax = its result)
          return super.scanSurroundings();
        }
      }
      eax = this.getBusinessCategory();        // 0x423539..0x42353e: call [vt+0x1a8] (second call)
      if (eax !== 7) {                       // 0x423544..0x423547: cmp eax, 0x7; jne 0x4237a5
        return eax;                          // eax = vt+0x1a8 result at ret
      }
      let var_34: any = 0;                        // 0x42354d: mov dword [ebp-0x34], 0x0
      const eax_6 = this.getVisionRadius(); // 0x423554..0x423559: call [vt+0xe8]
      const var_38 = lo16s(eax_6);           // 0x42355f: mov word [ebp-0x38], ax
      // 0x423563..0x42357f: push eax (full eax_6); push dword [this+0x28]; push 0x4a0fa4; push dword [this+8];
      // call sub_447870; add esp, 0x10 (cdecl, 4 slots). 0x4a0fa4 = uint8[31*31] scratch grid (_globals.md).
      this.field_0x8.computeVisibilityArea(G.data_4a0fa4, this.field_0x28, eax_6);
      // 0x423582..0x42358b: eax = this+0x28; mov cx, word [eax]; movsx ecx, cx. (The upper half of ecx stored to
      // [ebp-0xc] at 0x423588 is never used: only bx of [ebp-0xc]-[ebp-0x38] is kept, 0x42359a.)
      const ecx_7 = lo16s(this.field_0x28);
      const edx_2 = var_38;                  // 0x42358e: movsx edx, word [ebp-0x38]; 0x4235b2: [ebp-0x18] = edx
      // 0x423594..0x42359a: ebx = [ebp-0xc] - dword [ebp-0x38]; mov word [ebp-0x3c], bx (only the low 16 bits)
      let var_3c: any = i16(ecx_7 - var_38);
      // 0x423592: add ecx, edx; 0x42359e..0x4235a3: movsx ebx, bx; cmp ecx, ebx; jl 0x423740 (signed 32-bit)
      if ((ecx_7 + edx_2) >= var_3c) {
        do {
          // 0x4235b8..0x4235c2: eax = this+0x2a; mov ax, word [eax]; [ebp-4] = eax; cwde; add eax, [ebp-0x18]
          const eax_7 = hi16s(this.field_0x28);
          // 0x4235c5..0x4235cb: ecx = [ebp-4] - dword [ebp-0x38]; mov word [ebp-0x3a], cx (low 16 bits only)
          let var_3a: any = i16(eax_7 - var_38);
          // 0x4235cf..0x4235d4: movsx ecx, cx; cmp eax, ecx; jl 0x423727 (signed 32-bit)
          if ((eax_7 + edx_2) >= var_3a) {
            // 0x4235da..0x4235ff: [ebp-0x2c] = this+0x28; [ebp-0x28] = this+0x2a; edi = this+8; [ebp-0x24] = this+0x14;
            // [ebp-0x20] = movsx word [ebp-0x38] (pointers dereferenced locally only)
            const var_20 = var_38;
            do {
              // 0x423602..0x42360e: mov ax, word [ebp-0x3c]; sub eax, dword [this+0x28]; add eax, dword [ebp-0x38];
              // mov word [ebp-0x30], ax (only ax kept: G2 i32-trunc16)
              const var_30 = i16(var_3c - this.field_0x28 + var_38);
              // 0x423612..0x42361e: mov ax, word [ebp-0x3a]; sub eax, dword [this+0x2a]; add eax, dword [ebp-0x38];
              // mov word [ebp-0x2e], ax. The dword at +0x2a straddles into +0x2c (G3); only ax is kept, so this is
              // hi16s(field_0x28) arithmetic truncated to 16 bits.
              const var_2e = i16(var_3a - hi16s(this.field_0x28) + var_38);
              // 0x423622..0x42362e: push dword [ebp-0x3c] (packed: lo = var_3c, hi = var_3a); ecx = [edi]
              // (= [this+8]); call sub_43bfb0; test eax, eax; je 0x42370e
              if (this.field_0x8.isCellInMapBounds(pack16(var_3c, var_3a)) !== 0) {
                // 0x423634..0x42364e: eax = 2*movsx(var_38) + 1; imul (movsx var_2e) (low 32 bits); add eax, 0x4a0fa4;
                // ecx = movsx var_30; cmp byte [eax+ecx], 0x0; je 0x42370e
                // The original does no bounds check on this index; cbyte throws if it falls outside the 964-byte grid
                // (adjacent .bss cannot be represented).
                const idx = (Math.imul((2 * var_38 + 1) | 0, var_2e) + var_30) | 0;
                if (cbyte(G.data_4a0fa4, idx) !== 0) {
                  // 0x423658..0x423667: push dword [ebp-0x3c]; ecx = [edi]; call sub_43ab00; push eax;
                  // ecx = [edi]; edx = [ecx]; call [edx+0x4] (CWorld slot +0x4 = sub_43ab22, ret 4)
                  const w = this.field_0x8;
                  const eax_26 = w.getCellObjectId(pack16(var_3c, var_3a));
                  const w2 = this.field_0x8;
                  const esi = w2.vt4(eax_26);       // 0x42366a: mov esi, eax
                  const ebx = esi.vt130();           // 0x42366c..0x423676: call [vt+0x130]; mov ebx, eax
                  // 0x423678..0x423684: ecx = [edi]; call sub_43c184; ecx = [ebp-0x24]; cmp eax, [ecx]; jne 0x4236b2
                  if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
                    esi.vtd8();                      // 0x423686..0x42368a: call [vt+0xd8]
                    esi.updateRelation();                      // 0x423690..0x423694: call [vt+0xe0]
                    if (ebx !== 0) {                            // 0x42369a..0x42369c: test ebx, ebx; je 0x4236b2
                      ebx.vtd8();                    // 0x42369e..0x4236a2: call [vt+0xd8]
                      ebx.updateRelation();                    // 0x4236a8..0x4236ac: call [vt+0xe0]
                    }
                  }
                  // 0x4236b2..0x4236b4: test ebx, ebx; je 0x42370e
                  if (ebx !== 0) {
                    // 0x4236b6..0x4236bf: call [vt+0x0]; cmp eax, 0x5; jne 0x42370e
                    if (ebx.vt0() === 5) {
                      // 0x4236c1..0x4236ca: call [vt+0x54]; test eax, eax; je 0x42370e
                      if (ebx.vt54() !== 0) {
                        // 0x4236cc..0x4236da: push 0x0; call [vt+0x19c]; test eax, eax; je 0x42370e
                        if (ebx.vt19c(0) !== 0) {
                          let take: any = false;
                          // 0x4236dc..0x4236e3: cmp dword [this+0x14], 0x0; je 0x423700
                          if (this.field_0x14 !== 0) {
                            const eax_33 = ebx.vt78();   // 0x4236e5..0x4236e9: call [vt+0x78]
                            // 0x4236ec..0x4236fe: push eax; ecx = [this+0x14]; call [vt+0xe0]; cmp eax, 0x1; je 0x42370b
                            const owner = this.field_0x14;
                            if (owner.vte0(eax_33) === 1) {
                              take = true;
                            }
                          }
                          // 0x423700..0x423709: call [ebx vt+0x78]; test eax, eax; jne 0x42370e
                          if (!take && ebx.vt78() === 0) {
                            take = true;
                          }
                          if (take) {
                            var_34 = ebx;                     // 0x42370b: mov dword [ebp-0x34], ebx
                          }
                        }
                      }
                    }
                  }
                }
              }
              var_3a = i16(var_3a + 1);                       // 0x42370e: inc word [ebp-0x3a]
              // 0x423712..0x423721: movsx eax, word [this+0x2a]; add eax, [ebp-0x20]; movsx ecx, var_3a;
              // cmp eax, ecx; jge 0x423602 (signed)
            } while ((hi16s(this.field_0x28) + var_20) >= var_3a);
          }
          var_3c = i16(var_3c + 1);                           // 0x423727: inc word [ebp-0x3c]
          // 0x42372b..0x42373a: eax = [ebp-0x14] (= this+0x28); movsx eax, word [eax]; add eax, [ebp-0x18];
          // movsx ecx, var_3c; cmp eax, ecx; jge 0x4235b8 (signed)
        } while ((lo16s(this.field_0x28) + edx_2) >= var_3c);
        eax = (lo16s(this.field_0x28) + edx_2) | 0;           // eax at 0x423740 after the loop exit (0x42372e..0x423731)
      } else {
        // eax at 0x423740 via the jl at 0x4235a3 is [ebp-0x10] = this+0x28 (0x423582: mov eax, [ebp-0x10])
        eax = fieldPtr(this, 0x28);
      }
      // 0x423740..0x423744: cmp dword [ebp-0x34], 0x0; je 0x4237a5
      if (var_34 === 0) {
        return eax;
      }
      this.attack(var_34);                       // 0x423746..0x42374e: push [ebp-0x34]; call [vt+0x104]
      // 0x423754..0x423761: call [vt+0xdc]; test eax, eax; jne 0x423799
      if (this.isVisible() === 0) {
        // 0x423763..0x423770: ecx = [ebp-0x34]; call [vt+0xdc]; test eax, eax; jne 0x423799
        if (var_34.isVisible() === 0) {
          // 0x423772..0x42377c: call [vt+0x0]; cmp eax, 0x5; jne 0x4237a5
          eax = var_34.vt0();
          if (eax !== 5) {
            return eax;
          }
          // 0x42377e..0x423789: ecx = [ebp-0x34]; call [vt+0x12c] (no push); mov ebx, eax
          const ebx_2 = var_34.vt12c();
          // 0x42378b..0x423797: call [ebx vt+0xdc]; test eax, eax; je 0x4237a5
          eax = ebx_2.isVisible();
          if (eax === 0) {
            return eax;
          }
        }
      }
      // 0x423799..0x4237a2: push 0x0; push 0x5; call sub_408a92; add esp, 0x8
      sub_408a92(5, 0);
      // UNVERIFIED: sub_408a92 returns "none" (_abi.json); the original returns whatever eax sub_408a92 leaves: the
      // nonzero vt+0xdc result that led to 0x423799 when [0x477994] == 0, else sub_41d670's eax (which may be the CApp
      // pointer, 0x41d6f1). Never consumed: sub_423500 is reached only as slot +0x5c of 0x4803cc (no direct call), and
      // the vt+0x5c sites that use eax never hold a CBusinessBuilding: 0x415028 tests a sub_42fe20 command/control
      // object (sub_414fd0), and 0x45ad89 / 0x45ad94 use s0 of sub_45ace0, whose vt+0x58 takes a stack slot
      // (push @0x45ad23) while 0x4803cc's +0x58 (sub_402900) takes none.
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_4237b0 — PseudoC-result/sub_4237b0.c; ghidra fcn.004237b0.c (absent); disasm 0x4237b0
    // vtable slot +0x11c. fastcall (this), plain ret (0x4237fc). PseudoC is wrong here (CBusinessBuilding.md);
    // the stack trace below is from the disassembly. Returns 1 iff (u32)(this+0xd0 + sub_416790()) >= (u32)now.
    isUnderAttack(): any {
      const var_8 = zeroInit({}, 'CPtr');    // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');    // [ebp-0x4] stack CPtr (decision X2 / X3)
      const eax_1 = sub_416790();            // 0x4237b9: call sub_416790
      // 0x4237be..0x4237c2: push eax; lea ecx, [ebp-0x8]; call sub_402cb0 (ret 4 pops the pushed eax)
      const eax_2 = sub_402cb0(var_8, eax_1);
      // 0x4237c7..0x4237d2: push dword [eax]; push dword [this+0xd0]; call sub_402d20 (cdecl; its 2 slots are
      // removed by the add esp, 0x8 at 0x4237f6)
      const eax_3 = sub_402d20(this.field_0xd0.field_0x0, eax_2.field_0x0);
      // 0x4237d7: push eax (kept on the stack; popped at 0x4237f0)
      // 0x4237d8..0x4237e2: lea ecx, [ebp-0x4]; push ecx; ecx = [this+8]; call sub_43c150 (ret 4)
      const eax_4 = this.field_0x8.copyGameTimeTo(var_4);
      const ecx_1 = sub_403430(eax_4);       // 0x4237e7..0x4237ee: mov ecx, eax; call sub_403430; mov ecx, eax
      // 0x4237f0..0x4237f5: pop eax (= eax_3); cmp eax, ecx; sbb eax, eax; inc eax  → (u32)eax_3 >= (u32)ecx_1
      return uge(eax_3, ecx_1) ? 1 : 0;
    }

    // Port of sub_423800 — PseudoC-result/sub_423800.c; ghidra fcn.00423800.c (absent); disasm 0x423800
    // vtable slot +0xec (TakeDamage override). thiscall (this, s0, s1), ret 8 (0x423837).
    adjustHitPoints(delta: any, source: any): any {
      const var_8 = zeroInit({}, 'CPtr');    // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');    // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x423809..0x423811: push [ebp+0xc]; push [ebp+0x8]; ecx = this; call sub_438710 (ret 8, returns none)
      super.adjustHitPoints(delta, source);
      // 0x423816..0x42381d: lea eax, [ebp-0x8]; push eax; ecx = [this+8]; call sub_43c150
      const eax_1 = this.field_0x8.copyGameTimeTo(var_8);
      // 0x423822..0x42382e: push dword [eax]; lea eax, [ebp-0x4]; push eax; lea ecx, [this+0xd0]; call sub_420a90
      return sub_420a90(this.field_0xd0, var_4, eax_1.field_0x0);
    }

    // Port of sub_423840 — PseudoC-result/sub_423840.c; ghidra fcn.00423840.c (absent); disasm 0x423840
    // vtable slot +0x1cc. fastcall (this), plain ret (0x423860). PseudoC is wrong here (CBusinessBuilding.md).
    /** True when the business type's illegal kind (table +0x10) is nonzero. */
    isIllegal(): any {
      // 0x423847..0x42385c: eax = [this+0xb4]; imul eax, eax, 0x30; cmp dword [eax+0x47ddd0], 0x1; sbb eax, eax;
      // inc eax  → 1 iff (u32)table[+0xb4].+0x10 >= 1
      return uge(ro_u32(0x47ddd0 + Math.imul(this.field_0xb4, 0x30)), 1) ? 1 : 0;
    }

    // Port of sub_423861 — PseudoC-result/sub_423861.c; ghidra fcn.00423861.c (absent); disasm 0x423861
    // vtable slot +0x1a8. fastcall (this), plain ret (0x42387d). Returns table[+0xb4].+0x28.
    /** Category code (table +0x28: 0 legal, 2 illegal, 3/4/7 special). */
    getBusinessCategory(): any {
      // 0x423868..0x423874: eax = [this+0xb4]; imul eax, eax, 0x30; mov eax, dword [eax+0x47dde8]
      return ro_i32(0x47dde8 + Math.imul(this.field_0xb4, 0x30));
    }

    // Port of sub_423880 — PseudoC-result/sub_423880.c; ghidra fcn.00423880.c (absent); disasm 0x423880
    // vtable slot +0x108. fastcall (this), plain ret.
    getShotsPerAttack(): any {
      // 0x423887..0x423895: call [vt+0x1a8]; cmp eax, 0x7; je 0x42389d
      if (this.getBusinessCategory() !== 7) {
        return 0;                            // 0x423897: xor eax, eax
      }
      // 0x42389d: fld dword [0x47fd90] (float32 1.0, read-only); 0x4238a3: call sub_469eda (ST0 → uint16, chop)
      return sub_469eda(fromDouble(ro_f32(0x47fd90)));
    }

    // Port of sub_4238b0 — PseudoC-result/sub_4238b0.c; ghidra fcn.004238b0.c (absent); disasm 0x4238b0
    // vtable slot +0x10c. thiscall (this, s0 unread), ret 4 (0x4238d5).
    getMinDamage(target: any): any {
      // 0x4238b7..0x4238bc: call [vt+0x1a8]
      const eax_1 = this.getBusinessCategory();
      let eax: any = 0;                           // 0x4238c5: mov eax, 0x0
      if (eax_1 === 7) {                     // 0x4238c2..0x4238ca: cmp eax, 0x7; jne 0x4238d2
        eax = ro_u16(0x47fd94);              // 0x4238cc: mov ax, word [0x47fd94] (upper half of eax is 0)
      }
      return eax;
    }

    // Port of sub_4238d8 — PseudoC-result/sub_4238d8.c; ghidra fcn.004238d8.c (absent); disasm 0x4238d8
    // vtable slot +0x110. thiscall (this, s0 unread), ret 4 (0x4238fd).
    getMaxDamage(target: any): any {
      // 0x4238df..0x4238e4: call [vt+0x1a8]
      const eax_1 = this.getBusinessCategory();
      let eax: any = 0;                           // 0x4238ed: mov eax, 0x0
      if (eax_1 === 7) {                     // 0x4238ea..0x4238f2: cmp eax, 0x7; jne 0x4238fa
        eax = ro_u16(0x47fd96);              // 0x4238f4: mov ax, word [0x47fd96] (upper half of eax is 0)
      }
      return eax;
    }

    // Port of sub_423900 — PseudoC-result/sub_423900.c; ghidra fcn.00423900.c (absent); disasm 0x423900
    // vtable slot +0x114. thiscall (this, s0 unread), ret 4 (0x423925).
    getHitChance(distance: any): any {
      // 0x423907..0x42390c: call [vt+0x1a8]
      const eax_1 = this.getBusinessCategory();
      let eax: any = -1;                          // 0x423915: mov eax, 0xffffffff
      if (eax_1 === 7) {                     // 0x423912..0x42391a: cmp eax, 0x7; jne 0x423922
        // 0x42391c: mov ax, word [0x47fd9c] — only ax is replaced; the upper half stays 0xffff
        eax = (0xffff0000 | ro_u16(0x47fd9c)) | 0;
      }
      return eax;
    }

    // Port of sub_423930 — PseudoC-result/sub_423930.c; ghidra fcn.00423930.c; disasm 0x423930
    // vtable slot +0x170 (also called directly by the ctor at 0x420cdf). thiscall (this, s0 = src), ret 4.
    /** Copies up to 100 chars of name into the business name buffer. */
    setBusinessName(name: any): any {
      // 0x423937..0x423948: push 0x64; push [ebp+8]; eax = this+0x44; push eax; call sub_469170 (strncpy);
      // add esp, 0xc. eax = sub_469170's result at ret.
      return sub_469170(this.field_0x44, name, 0x64);
    }

    // Port of sub_423960 — PseudoC-result/sub_423960.c; ghidra fcn.00423960.c (absent); disasm 0x423960
    // vtable slot +0x1c. fastcall (this), plain ret (0x423970). Returns &this->+0x44 (char[100]).
    getDisplayName(): any {
      return this.field_0x44;                // 0x423967..0x42396a: eax = this; add eax, 0x44
    }

    // Port of sub_423980 — PseudoC-result/sub_423980.c; ghidra fcn.00423980.c (absent); disasm 0x423980
    // vtable slot +0x64. ecx unread (Q1). Returns 1.
    getFootprintSize(): any {
      return 1;                              // 0x423983: mov eax, 0x1
    }

    // Port of sub_423990 — PseudoC-result/sub_423990.c; ghidra fcn.00423990.c (absent); disasm 0x423990
    // vtable slot +0x7c. ecx unread (Q1), s0 unread, ret 4 (0x423999). Returns 1.
    isDistantFromCell(cellPos: any): any {
      return 1;                              // 0x423993: mov eax, 0x1
    }

    // Port of sub_4239a0 — PseudoC-result/sub_4239a0.c; ghidra fcn.004239a0.c (absent); disasm 0x4239a0
    // vtable slot +0x9c: Set(+0xc4). thiscall (this, s0), ret 4 (0x4239b6).
    setCurrentCommand(command: any): any {
      // 0x4239a7..0x4239ad: eax = [ebp+8]; ecx = this; mov dword [ecx+0xc4], eax (ptr)
      this.field_0xc4 = command;
      return command;                           // eax = [ebp+8] at ret
    }

    // Port of sub_4239c0 — PseudoC-result/sub_4239c0.c; ghidra fcn.004239c0.c (absent); disasm 0x4239c0
    // vtable slot +0xa0: Get(+0xc4). fastcall (this), plain ret (0x4239d3).
    getCurrentCommand(): any {
      return this.field_0xc4;                // 0x4239c7..0x4239ca: mov eax, dword [eax+0xc4]
    }

    // Port of sub_4239e0 — PseudoC-result/sub_4239e0.c; ghidra fcn.004239e0.c (absent); disasm 0x4239e0
    // vtable slot +0xd4. fastcall (this), plain ret (0x4239f5). Forwards to this->vt[0x11c].
    shouldFlashOnMinimap(): any {
      // 0x4239e7..0x4239ec: ecx = this; eax = [ecx]; call [eax+0x11c]; eax = its result at ret
      return this.isUnderAttack();
    }

    // Port of sub_423a00 — PseudoC-result/sub_423a00.c; ghidra fcn.00423a00.c (absent); disasm 0x423a00
    // vtable slot +0x158. ecx unread (Q1). Returns 4.
    getStructureKind(): any {
      return 4;                              // 0x423a03: mov eax, 0x4
    }

    // Port of sub_423a10 — PseudoC-result/sub_423a10.c; ghidra fcn.00423a10.c (absent); disasm 0x423a10
    // vtable slot +0x168. ecx unread (Q1). Returns 0.
    isSeeThrough(): any {
      return 0;                              // 0x423a13: xor eax, eax
    }

    // Port of sub_423a20 — PseudoC-result/sub_423a20.c; ghidra fcn.00423a20.c (absent); disasm 0x423a20
    // vtable slot +0x188. fastcall (this), plain ret (0x423a38). Forwards to this->vt[0x154](this->+0xb4).
    /** Income of the current business type including all bonuses. */
    computeIncome(): any {
      // 0x423a24..0x423a30: ebx = this; push dword [ebx+0xb4]; ecx = ebx; call [vt+0x154]; eax = its result
      return this.computeIncomeForType(this.field_0xb4);
    }

    // Port of sub_423a40 — PseudoC-result/sub_423a40.c; ghidra fcn.00423a40.c (absent); disasm 0x423a40
    // vtable slot +0x194: Get(+0xb4). fastcall (this), plain ret (0x423a53).
    /** Returns the business type index (+0xb4). */
    getBusinessType(): any {
      return this.field_0xb4;                // 0x423a47..0x423a4a: mov eax, dword [eax+0xb4]
    }

    // Port of sub_423a60 — PseudoC-result/sub_423a60.c; ghidra fcn.00423a60.c (absent); disasm 0x423a60
    // vtable slot +0x1ac: Get(+0xcc). fastcall (this), plain ret (0x423a73).
    /** Returns the cached collector-active flag (+0xcc) taken from the block. */
    getCollectorStatus(): any {
      return this.field_0xcc;                // 0x423a67..0x423a6a: mov eax, dword [eax+0xcc]
    }

    // Port of sub_423a80 — PseudoC-result/sub_423a80.c; ghidra fcn.00423a80.c (absent); disasm 0x423a80
    // vtable slot +0x1c8: Get(+0xa8). fastcall (this), plain ret.
    /** Returns the accumulated, not yet collected income (+0xa8). */
    getAccumulatedIncome(): any {
      return this.field_0xa8;                // 0x423a87..0x423a8a: mov eax, dword [eax+0xa8]
    }

    // Port of sub_420c90 — PseudoC-result/sub_420c90.c; ghidra fcn.00420c90.c; disasm 0x420c90
    // ctor: thiscall (this, world, packedPos, owner, businessIdx), ret 0x10 (0x420d7b). Returns this.
    /** Constructor (CBusinessBuilding). */
    initBusinessBuilding(world: any, packedPos: any, owner: any, businessIdx: any): any {
      const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x420c99..0x420ca1: push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_4027e0 (CStaticObject ctor)
      this.initStaticObject(world, packedPos);
      sub_4208f0(this.field_0xb8);          // 0x420ca6..0x420cac: lea ecx,[ebx+0xb8]; call sub_4208f0 (CPtr init)
      sub_4208f0(this.field_0xd0);          // 0x420cb1..0x420cb7: lea ecx,[ebx+0xd0]; call sub_4208f0 (CPtr init)
      setClass(this, CBusinessBuilding);              // 0x420cbc: mov dword [ebx], 0x4803cc
      this.field_0x14 = owner;                // 0x420cc5: mov [ebx+0x14], eax
      this.field_0xb4 = businessIdx | 0;            // 0x420ccb: mov [ebx+0xb4], ecx
      // 0x420cd1..0x420cd7: push eax (= arg4); push 2; ecx = [ebx+8] (world); call sub_43b000 (ret 8)
      const eax_1 = this.field_0x8.pickUniqueRandomName(2, owner);
      CBusinessBuilding.prototype.setBusinessName.call(this, eax_1);              // 0x420cdc..0x420cdf: push eax; ecx = ebx; call sub_423930 (name -> +0x44)
      this.field_0xa8 = 0;                  // 0x420ce4..0x420ce6: xor eax, eax; mov [ebx+0xa8], eax
      this.field_0xac = 0;                  // 0x420cec: mov byte [ebx+0xac], al
      this.field_0xb0 = 0;                  // 0x420cf2: mov [ebx+0xb0], eax
      this.field_0xbc = 0x64;               // 0x420cf8: mov word [ebx+0xbc], 0x64
      // 0x420d01: fld dword [0x4802a4] (ro float32 100.0, _globals.md); 0x420d07: fstp dword [ebx+0xc0]
      this.field_0xc0 = toFloat32(fromDouble(ro_f32(0x4802a4)));
      // 0x420d0d..0x420d14: ecx = ebx; call sub_4234a3; mov word [ebx+0x20], ax (u16 storage)
      this.field_0x20 = CBusinessBuilding.prototype.getMaxHitPoints.call(this) & 0xffff;
      this.field_0xc4 = 0;                  // 0x420d18: mov dword [ebx+0xc4], 0
      // 0x420d22..0x420d2c: push 0; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); push dword [eax]
      const s1_b8 = sub_402cb0(var_10, 0).field_0x0;
      // 0x420d2e..0x420d38: lea eax,[ebp-0xc]; push eax; lea ecx,[ebx+0xb8]; call sub_420a90 (ret 8)
      sub_420a90(this.field_0xb8, var_c, s1_b8);
      this.field_0xc8 = 0;                  // 0x420d3d: mov dword [ebx+0xc8], 0
      this.field_0xcc = 1;                  // 0x420d47: mov dword [ebx+0xcc], 1
      // 0x420d51..0x420d5b: push -0xa; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); push dword [eax]
      const s1_d0 = sub_402cb0(var_8, -0xa).field_0x0;
      // 0x420d5d..0x420d67: lea eax,[ebp-4]; push eax; lea ecx,[ebx+0xd0]; call sub_420a90 (ret 8)
      sub_420a90(this.field_0xd0, var_4, s1_d0);
      this.field_0xd4 = businessIdx | 0;           // 0x420d6c..0x420d6f: mov eax, [ebp+0x14]; mov [ebx+0xd4], eax
      return this;                          // 0x420d75: mov eax, ebx
    }

    vt170(...args: any[]): any { return (this as any).setBusinessName(...args); }   // call sites not yet resolved

    vt174(...args: any[]): any { return (this as any).getBusinessPrice(...args); }   // call sites not yet resolved

    vt17c(...args: any[]): any { return (this as any).setBusinessType(...args); }   // call sites not yet resolved

    vt180(...args: any[]): any { return (this as any).getPriceOfType(...args); }   // call sites not yet resolved

    vt184(...args: any[]): any { return (this as any).collectIncome(...args); }   // call sites not yet resolved

    vt188(...args: any[]): any { return (this as any).computeIncome(...args); }   // call sites not yet resolved

    vt18c(...args: any[]): any { return (this as any).computeIncomeWithoutOwnerBonus(...args); }   // call sites not yet resolved

    vt190(...args: any[]): any { return (this as any).getIllegalKind(...args); }   // call sites not yet resolved

    vt19c(...args: any[]): any { return (this as any).getBusinessTier(...args); }   // call sites not yet resolved

    vt1a0(...args: any[]): any { return (this as any).getDistrictIncomeFactor(...args); }   // call sites not yet resolved

    vt1b0(...args: any[]): any { return (this as any).rerollBusinessType(...args); }   // call sites not yet resolved

    vt1b8(...args: any[]): any { return (this as any).unusedQuery1b8(...args); }   // call sites not yet resolved

    vt1c8(...args: any[]): any { return (this as any).getAccumulatedIncome(...args); }   // call sites not yet resolved

    vt1cc(...args: any[]): any { return (this as any).isIllegal(...args); }   // call sites not yet resolved
}

// Code of sub_420ed5 from 0x42101f (event 1 with a nonzero table +0x08 value), split out only for readability;
// it is part of sub_420ed5 (same frame: [ebp-0x2c..ebp-0x10] are sub_420ed5's stack CPtrs). Returns 1 (0x421011).
function bizTimerEvent1_42101f(esi: any) {
  const var_2c = zeroInit({}, 'CPtr');  // [ebp-0x2c] stack CPtr (decision X2 / X3)
  const var_28 = zeroInit({}, 'CPtr');  // [ebp-0x28] stack CPtr (decision X2 / X3)
  const var_24 = zeroInit({}, 'CPtr');  // [ebp-0x24] stack CPtr (decision X2 / X3)
  const var_20 = zeroInit({}, 'CPtr');  // [ebp-0x20] stack CPtr (decision X2 / X3)
  const var_1c = zeroInit({}, 'CPtr');  // [ebp-0x1c] stack CPtr (decision X2 / X3)
  const var_18 = zeroInit({}, 'CPtr');  // [ebp-0x18] stack CPtr (decision X2 / X3)
  const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14] stack CPtr (decision X2 / X3)
  const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr (decision X2 / X3)
  sub_4208f0(var_2c);                   // 0x42101f..0x421022: lea ecx,[ebp-0x2c]; call sub_4208f0
  sub_4208f0(var_28);                   // 0x421027..0x42102a: lea ecx,[ebp-0x28]; call sub_4208f0
  // 0x42102f..0x42103b: lea ecx,[ebp-0x24]; push ecx; ecx = [esi+8]; call sub_43c150 (ret 4); push dword [eax]
  const s1_a = esi.field_0x8.copyGameTimeTo(var_24).field_0x0;
  // 0x42103d..0x421044: lea ecx,[ebp-0x20]; push ecx; lea ecx,[ebp-0x2c]; call sub_420a90 (ret 8)
  sub_420a90(var_2c, var_20, s1_a);
  const eax_t = sub_403430(var_2c);     // 0x421049..0x42104c: lea ecx,[ebp-0x2c]; call sub_403430; 0x421051: push eax
  const ecx_p = sub_402cd0();           // 0x421052..0x421057: call sub_402cd0; mov ecx, eax
  // 0x421059..0x42105e: pop eax; xor edx, edx; div ecx; mov eax, edx (unsigned remainder)
  const eax_rem = urem32(eax_t, ecx_p, 0x42105c);
  // 0x421060: push eax; 0x421061: call sub_402cd0; 0x421066..0x42106f: mov ecx, 0x1b9; xor edx, edx; div ecx; mov ebx, eax
  const ebx_q = ((sub_402cd0() >>> 0) / 0x1b9) >>> 0;
  // 0x421071..0x421076: pop eax; xor edx, edx; div ebx; mov edi, eax (unsigned)
  const edi = udiv32(eax_rem, ebx_q, 0x421074);
  // 0x421078..0x421088: edx = [esi+0xb4]; imul edx, edx, 0x30; cmp dword [edx+0x47ddc8], 0; jle 0x42114b (signed)
  if (ro_i32(0x47ddc8 + Math.imul(esi.field_0xb4, 0x30)) > 0) {
    // 0x42108e..0x42109b: ecx = [esi+0x40] (block); call [vt+0x18c]; test eax, eax; je 0x4210cd
    const blk = esi.field_0x40;
    if (blk.isBlockTimerExpired() !== 0) {
      // 0x42109d..0x4210a9: ecx = esi; call [vt+0xa0]; test eax, eax; jne 0x4210cd
      if (esi.getCurrentCommand() === 0) {
        if (esi.field_0xcc !== 0) {     // 0x4210ab..0x4210b2: cmp dword [esi+0xcc], 0; je 0x4210cd
          // 0x4210b4..0x4210b8: ecx = esi; call [vt+0x188]
          const eax_188 = esi.computeIncome();
          // 0x4210be..0x4210c7: mov ecx, 0x1b9; xor edx, edx; div ecx (unsigned); add [esi+0xa8], eax
          esi.field_0xa8 = (esi.field_0xa8 + (((eax_188 >>> 0) / 0x1b9) >>> 0)) | 0;
        }
      }
    }

    // ---- 0x4210cd ----
    const eax_a1 = sub_402cd0();        // 0x4210cd: call sub_402cd0; 0x4210d2: push eax
    const eax_a2 = sub_403430(var_2c);  // 0x4210d3..0x4210d6: lea ecx,[ebp-0x2c]; call sub_403430; 0x4210db: push eax
    const ecx_a = sub_402cd0();         // 0x4210dc..0x4210e1: call sub_402cd0; mov ecx, eax
    // 0x4210e3..0x4210e8: pop eax; xor edx, edx; div ecx (unsigned); mov ecx, eax
    const ecx_q = udiv32(eax_a2, ecx_a, 0x4210e6);
    // 0x4210ea..0x4210eb: pop eax; mul ecx (low 32 bits kept)
    const eax_A = Math.imul(eax_a1, ecx_q) >>> 0;
    // 0x4210ed: push eax; 0x4210ee: call sub_402cd0; 0x4210f3..0x4210fa: mov ecx, 0x1b9; xor edx, edx; div ecx
    const eax_q2 = ((sub_402cd0() >>> 0) / 0x1b9) >>> 0;
    const ebx = (edi + 1) | 0;          // 0x4210fc: lea ebx, [edi+1]
    const edx_m = Math.imul(eax_q2, ebx) >>> 0;   // 0x4210ff..0x421101: mul ebx; mov edx, eax
    const eax_B = (eax_A + edx_m) | 0;  // 0x421103..0x421104: pop eax; add eax, edx
    // 0x421106: push eax; 0x421107: call sub_402cd0 (does not touch ecx = 0x1b9); 0x42110c..0x42110e: xor edx, edx; div ecx
    const eax_C = ((sub_402cd0() >>> 0) / 0x1b9) >>> 0;
    // 0x421110..0x421114: push eax; ecx = [esi+8] (not read by sub_43b187, _abi.json); call sub_43b187 (ret 4)
    const eax_r = sub_43b187(eax_C);
    // 0x421119..0x42111f: mov ecx, eax; movsx ecx, cx; pop eax; add eax, ecx
    const eax_D = (eax_B + lo16s(eax_r)) | 0;
    // 0x421121..0x42112a: push eax; lea ecx,[ebp-0x1c]; call sub_402cb0 (ret 4); push dword [eax]
    const s1_b = sub_402cb0(var_1c, eax_D).field_0x0;
    // 0x42112c..0x421133: lea ecx,[ebp-0x18]; push ecx; lea ecx,[ebp-0x28]; call sub_420a90 (ret 8)
    sub_420a90(var_28, var_18, s1_b);
    // 0x421138..0x421141: push dword [ebp-0x28]; push 1; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
    esi.field_0x8.scheduleEvent(esi, 1, var_28.field_0x0);
    return 1;                           // 0x421146: jmp 0x421011; mov eax, 1
  }
  // ---- 0x42114b ----
  const eax_188n = esi.computeIncome();   // 0x42114b..0x42114f: ecx = esi; call [vt+0x188]
  // 0x421155..0x42115f: neg eax; mov ecx, 0x1b9; cdq; idiv ecx (signed, truncates toward 0); mov ebx, eax
  const ebx_n = (((-eax_188n) | 0) / 0x1b9) | 0;
  const ecx_o = esi.field_0x14;         // 0x421161: mov ecx, [esi+0x14]
  if (ecx_o) {                          // 0x421164..0x421166: test ecx, ecx; je 0x42116e
    ecx_o.vt6c(ebx_n);   // 0x421168..0x42116b: push ebx; call [vt+0x6c] (CPlayer sub_430860, ret 4)
  }
  // ---- 0x42116e ---- (same computation as 0x4210cd, with [ebp-0x14]/[ebp-0x10])
  const eax_n1 = sub_402cd0();          // 0x42116e: call sub_402cd0; 0x421173: push eax
  const eax_n2 = sub_403430(var_2c);    // 0x421174..0x421177: lea ecx,[ebp-0x2c]; call sub_403430; 0x42117c: push eax
  const ecx_n = sub_402cd0();           // 0x42117d..0x421182: call sub_402cd0; mov ecx, eax
  // 0x421184..0x421189: pop eax; xor edx, edx; div ecx (unsigned); mov ecx, eax
  const ecx_nq = udiv32(eax_n2, ecx_n, 0x421187);
  // 0x42118b..0x42118c: pop eax; mul ecx (low 32 bits kept)
  const eax_nA = Math.imul(eax_n1, ecx_nq) >>> 0;
  // 0x42118e: push eax; 0x42118f: call sub_402cd0; 0x421194..0x42119b: mov ecx, 0x1b9; xor edx, edx; div ecx
  const eax_nq2 = ((sub_402cd0() >>> 0) / 0x1b9) >>> 0;
  const ebx_2 = (edi + 1) | 0;          // 0x42119d: lea ebx, [edi+1]
  const edx_nm = Math.imul(eax_nq2, ebx_2) >>> 0;   // 0x4211a0..0x4211a2: mul ebx; mov edx, eax
  const eax_nB = (eax_nA + edx_nm) | 0; // 0x4211a4..0x4211a5: pop eax; add eax, edx
  // 0x4211a7: push eax; 0x4211a8: call sub_402cd0 (ecx stays 0x1b9); 0x4211ad..0x4211af: xor edx, edx; div ecx
  const eax_nC = ((sub_402cd0() >>> 0) / 0x1b9) >>> 0;
  // 0x4211b1..0x4211b5: push eax; ecx = [esi+8] (not read by sub_43b187, _abi.json); call sub_43b187 (ret 4)
  const eax_nr = sub_43b187(eax_nC);
  // 0x4211ba..0x4211c0: mov ecx, eax; movsx ecx, cx; pop eax; add eax, ecx
  const eax_nD = (eax_nB + lo16s(eax_nr)) | 0;
  // 0x4211c2..0x4211cb: push eax; lea ecx,[ebp-0x14]; call sub_402cb0 (ret 4); push dword [eax]
  const s1_n = sub_402cb0(var_14, eax_nD).field_0x0;
  // 0x4211cd..0x4211d4: lea ecx,[ebp-0x10]; push ecx; lea ecx,[ebp-0x28]; call sub_420a90 (ret 8)
  sub_420a90(var_28, var_10, s1_n);
  // 0x4211d9..0x4211e2: push dword [ebp-0x28]; push 1; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
  esi.field_0x8.scheduleEvent(esi, 1, var_28.field_0x0);
  return 1;                             // 0x4211e7: jmp 0x421011; mov eax, 1
}

// Port of sub_421d17 — PseudoC-result/sub_421d17.c; disasm 0x421d17
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entry 0 of the jump table at 0x4802bc
// (dispatch 0x421d10 `jmp dword [4*ebx + 0x4802bc]`). Its code is ported inline in sub_421cf5 above.
export const sub_421d17 = unported('sub_421d17'); // fragment of sub_421cf5 (jump-table case 0), not an entry point

// Port of sub_421d42 — PseudoC-result/sub_421d42.c; disasm 0x421d42
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entry 1 of the jump table at 0x4802bc.
// Its code is ported inline in sub_421cf5 above.
export const sub_421d42 = unported('sub_421d42'); // fragment of sub_421cf5 (jump-table case 1), not an entry point

// Port of sub_421d9b — PseudoC-result/sub_421d9b.c; disasm 0x421d9b
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entry 8 of the jump table at 0x4802bc.
// Its code is ported inline in sub_421cf5 above.
export const sub_421d9b = unported('sub_421d9b'); // fragment of sub_421cf5 (jump-table case 8), not an entry point

// Port of sub_421dcf — PseudoC-result/sub_421dcf.c; disasm 0x421dcf
// Not a function: _abi.json "fragment_of": ["sub_421cf5"]; entries 10, 11, 13 of the jump table at 0x4802bc.
// Its code is ported inline in sub_421cf5 above.
export const sub_421dcf = unported('sub_421dcf');

// Helper (not an original function): the shared tail at 0x422aac of sub_422276, reached by `je 0x422aac` from
// 0x422547, 0x42281d and 0x4223ef when the block's vt+0x18c returns 0. Draws with frame -1 and returns the eax of
// that sub_437780 call (every target then jumps to the epilogue 0x42243c).
function drawDamaged_422aac(esi: any, edi: any, arg3: any, arg4: any) {
  // 0x422aac..0x422ab5: ecx = [esi+0xd4]; imul 0x30; mov ecx, [ecx+0x47dde8]
  const t = ro_i32(0x47dde8 + Math.imul(esi.field_0xd4, 0x30));
  if (t === 4) {                                      // 0x422abb..0x422abe: cmp ecx, 4; je 0x422ad7
    return sub_437780(edi, 0xd98, arg3, (arg4 + -0x1e) | 0, -1);   // 0x422ad7..0x422aea
  }
  if (t === 3) {                                      // 0x422ac0..0x422ac3: cmp ecx, 3; je 0x422950
    return sub_437780(edi, 0xd9c, arg3, (arg4 + -0x1e) | 0, -1);   // 0x422950..0x422963
  }
  if (t === 7) {                                      // 0x422ac9..0x422acc: cmp ecx, 7; je 0x4229a7
    return sub_437780(edi, 0xdac, arg3, (arg4 + -0x1e) | 0, -1);   // 0x4229a7..0x4229ba
  }
  // 0x422ad2: jmp 0x422794; 0x422794..0x4227a9: ebx = table[+0xd4].+0x10 - 1; cmp ebx, 3; ja 0x4227cf (unsigned)
  const idx = (ro_i32(0x47ddd0 + Math.imul(esi.field_0xd4, 0x30)) - 1) | 0;
  if (ugt(idx, 3)) {
    return sub_437780(edi, 0xd88, arg3, (arg4 + -0x1e) | 0, -1);   // 0x4227cf..0x4227e2
  }
  // 0x4227ab: jmp [4*ebx + 0x480324]; table 0x480324 = {0x42298a, 0x42296d, 0x4227b2, 0x4229a7}
  switch (idx) {
    case 0: return sub_437780(edi, 0xda8, arg3, (arg4 + -0x1e) | 0, -1);   // 0x42298a..0x42299d
    case 1: return sub_437780(edi, 0xda4, arg3, (arg4 + -0x1e) | 0, -1);   // 0x42296d..0x422980
    case 2: return sub_437780(edi, 0xda0, arg3, (arg4 + -0x1e) | 0, -1);   // 0x4227b2..0x4227c5
    default: return sub_437780(edi, 0xdac, arg3, (arg4 + -0x1e) | 0, -1);  // case 3: 0x4229a7..0x4229ba
  }
}
