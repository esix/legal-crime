// CCharacter (part 1) — vtable 0x485320, base CMobileObject, size 0xfc (docs/specs/structs/Mobiles.md §5).
// Batch B_42a150. Strict port of: sub_42a150 (ctor), sub_42a438, sub_42a460, sub_42a477, sub_42a535 (with its
// jump-table fragments sub_42a5ce, sub_42a6de, sub_42a7e7, sub_42a7fb, sub_42a80f, sub_42a823, sub_42a834,
// sub_42a845, sub_42a859 ported inline), sub_42a884, sub_42a890, sub_42a8c0, sub_42a8e1, sub_42a9d0, sub_42aa68,
// sub_42aa86.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CCharacter" + CMobileObject/CMapObject/CGameObject): field_0x8 world (CWorld),
// field_0xc i32, field_0x14 owner player, field_0x20 u16 (HP; read sites extend per instruction), field_0x28 host,
// field_0x2c packed position {x int16 lo, y int16 hi} (G1), field_0x34 i16, field_0xa0..field_0xf8 per Mobiles.md §5,
// field_0xcc / field_0xd0 embedded CPtr {field_0x0}, field_0xe4 vision buffer (raw Uint8Array, §12c).
// Unit-type table 0x484030..0x484063 (stride 0x34, read-only, _globals.md l.1231-1235): ro_* image reads.
// Jump tables (image dwords, read from Capone.EXE):
//   0x484590 (sub_42a535, index = (int16)s0 - 1, 6 entries) = [0x42a556, 0x42a69d, 0x42a777, 0x42a777, 0x42a729, 0x42a6de]
//   0x4845a8 (sub_42a535, index = field_0xb0, 12 entries) = [0x42a5bf, 0x42a7e7, 0x42a845, 0x42a834, 0x42a80f,
//            0x42a5bf, 0x42a5bf, 0x42a5bf, 0x42a7fb, 0x42a823, 0x42a5bf, 0x42a859]
//   0x4845d8 (sub_42a9d0, index = (int16)s0, 4 entries) = [0x42a9e7, 0x42a9fc, 0x42aa11, 0x42aa26]
//   0x4845f0 (sub_42aa86, index = field_0xa8->vt[0x90](), 5 entries) = [0x42af59, 0x42af70, 0x42afc4, 0x42b014, 0x42b0ed]
// Float constants (image): 0x48458c = 0.1f (0x3dcccccd), 0x4845e8 = 10000.0f (0x461c4000), 0x4845ec = 5.0f (0x40a00000).
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CCharacter (part 2) — vtable 0x485320 (CCadillac 0x48563c shares these slots), base CMobileObject, size 0xfc
// (docs/specs/structs/Mobiles.md §5). Batch B_42b3c0. Strict port of: sub_42b3c0, sub_42b490, sub_42b500,
// sub_42b6f0, sub_42b750, sub_42b880, sub_42b8a3, sub_42bbb0, sub_42bc00, sub_42bcf7, sub_42bd15, sub_42c0a0,
// sub_42c0c0 (with its jump-table fragments sub_42c0f2, sub_42c11b, sub_42c144 ported inline), sub_42c172,
// sub_42c1f6 (with its jump-table fragments sub_42c3be, sub_42c3ec, sub_42c41a, 0x42c445, 0x42c470 ported inline).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CCharacter" + bases): field_0x8 world (CWorld*), field_0x14 owner player,
// field_0x20 u16 HP (CMapObject), field_0x28 host, field_0x2c i32 packed pos (lo16 x / hi16 y, G1), field_0x38 i32,
// field_0xa4 i32, field_0xa8 ptr, field_0xb0 i32 unit type, field_0xb8 ptr, field_0xbc i32, field_0xc4 i32,
// field_0xc8 i16, field_0xca i16, field_0xcc / field_0xd0 CPtr {field_0x0}, field_0xd4 i32, field_0xe4 vision
// buffer (raw byte buffer, §12c), field_0xe8 / field_0xea / field_0xec i16 (G4/G5: i32-trunc16 reads, X1), field_0xf4 i32.
// Unit-type table 0x484030 (stride 0x34, read-only, _globals.md): +0 float32 (0x484030), +0x14 float32 (0x484044),
// +0x2e u16 (0x48405e). Sound table 0x484554 (4-byte entries, read-only).
// Jump tables (image dwords, read from Capone.EXE):
//   0x484614 (sub_42b8a3, index = field_0xb0, 13 entries) = [0x42b94d, 0x42baca, 0x42bb25, 0x42bb14, 0x42badb,
//            0x42b94d, 0x42b94d, 0x42b94d, 0x42baef, 0x42bb03, 0x42b94d, 0x42bb4a, 0x42bb39]
//   0x484648 (sub_42c0c0, index = (int16)s0, 13 entries) = [0x42c16b x3, 0x42c0f2, 0x42c16b x6, 0x42c11b,
//            0x42c144, 0x42c144]
//   0x48467c (sub_42c1f6, index = (int16)s0, 9 entries) = [0x42c258, 0x42c357, 0x42c445, 0x42c4a4, 0x42c41a,
//            0x42c3be, 0x42c3ec, 0x42c4a4, 0x42c470]
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1).
//
// CCharacter (part 3) — vtable 0x485320, base CMobileObject, size 0xfc (docs/specs/structs/Mobiles.md §5).
// Batch B_42c445. Strict port of: sub_42c445, sub_42c470 (jump-table fragments of sub_42c1f6, throwing stubs),
// sub_42c503, sub_42c6c6, sub_42c760, sub_42c868, sub_42c890, sub_42c960, sub_42ca30, sub_42ca90, sub_42cab0,
// sub_42cad0, sub_42caf0, sub_42cce5, sub_42ced7, sub_42cef8, sub_42d250, sub_42d2c1, sub_42d5e8, sub_42d890.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CCharacter"): field_0x8 world (CGameObject), field_0x14 owner player,
// field_0xa8 ptr, field_0xb0 i32 unit type, field_0xb4 i32, field_0xb8 ptr, field_0xbc i32, field_0xd0 CPtr
// {field_0x0}, field_0xd4 i32, field_0xd8 i32, field_0xe0 i32.
// Unit-type table 0x484030 (stride 0x34, read-only, _globals.md l.1226..1241) is read with ro_*.
// Command-panel tables 0x4842e4/0x484318/0x48434c/0x484380/0x4843e8/0x48441c/0x484484/0x4844ec (dword per type)
// and the hotkey chars 0x4842d4..0x4842de are read-only (_globals.md l.1242..1259).
// Jump tables (image dwords, verified against Capone.EXE and _globals.md l.1680..1684):
//   0x4846a8 (sub_42cef8, index = type, 13) = [42cfdf 42cf5c 42cf95 42cfa9 42cf81 42cfdf 42cfdf 42cfdf 42cf6d 42cfa9
//            42cfdf 42cfcb 42cfba]
//   0x4846dc (sub_42cef8, index = type, 12) = [42d0a8 42d06c 42d058 42d047 42d022 42d0a8 42d0a8 42d0a8 42d080 42d036
//            42d0a8 42d094]
//   0x48470c (sub_42cef8, index = type, 13) = [42d162 42d0e3 42d124 42d0d2 42d105 42d135 42d162 42d162 42d0f4 42d116
//            42d162 42d151 42d143]
//   0x484740 (sub_42cef8, index = type-1, 12) = [42d1b5 42d1f3 42d1a7 42d1d4 42d204 42d23a 42d23a 42d1c3 42d1e5
//            42d23a 42d226 42d215]
//   0x484770 (sub_42d890, index = (int16)s0, 9) = [42d8c3 42d8c3 42d8c3 42d8ba 42d8c3 42d8c3 42d8c3 42d8ba 42d8c3]
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CCharacter (part 4) — vtable 0x485320 (CCadillac 0x48563c shares most of these slots), base CMobileObject,
// size 0xfc (docs/specs/structs/Mobiles.md §5).
// Batch B_42d8d0. Strict port of: sub_42d8d0, sub_42e385, sub_42e420, sub_42e454, sub_42e4c1, sub_42e4f3, sub_42e511,
// sub_42e600, sub_42e610, sub_42e660, sub_42e712 (jump-table fragment of sub_42e660, throwing stub), sub_42e8d0,
// sub_42eb70, sub_42ec08, sub_42ec88, sub_42ecc2, sub_42ece0, sub_42f9c0, sub_42f9f0, sub_42fa00, sub_42fa20,
// sub_42fa30, sub_42fa50, sub_42fa60, sub_42fa80.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CCharacter" + bases): field_0x8 world, field_0x14 owner player, field_0x20 u16 (CMapObject),
// field_0x28 host (CMobileObject), field_0x2c packed pos {x lo16, y hi16} (G1), field_0x34 i16, field_0x38 i32,
// field_0x3c char[100], field_0xa0, field_0xa4, field_0xa8 ptr, field_0xac i16, field_0xb0 type, field_0xbc state,
// field_0xca i16, field_0xcc/field_0xd0 CPtr {field_0x0}, field_0xd4, field_0xd8, field_0xdc i16, field_0xf0, field_0xf4.
// Read-only image tables (_globals.json mutable:false): unit-type table 0x484030 stride 0x34 (0x48405a/0x48405c i16,
// 0x484060 16-bit); float32 0x4849e0 = 27.0, 0x4849e4 = 15.0; frame tables 0x4849e4/0x484b24/0x484c64/0x485024 (row
// stride 0x28) and 0x4851a0 (row stride 0x14), dword entries.
// Jump tables (image dwords, read with ro_u32 at run time; contents dumped from Capone.EXE, cf. _globals.md l.1685..):
//   0x484794 (sub_42d8d0, idx = [+0xbc]-1, 8)  = [42e1ff 42e249 42e1f4 42d901 42e22c 42e23a 42e21b 42e20a]
//   0x4847b4 (sub_42d8d0, idx = type, 13) = [42da06 42d954 42d95f 42d96a 42d975 42d98b 42d9da 42da4a 42d9e5 42d9f0 42da06
//            42d9fb 42d980]
//   0x4847e8 (13) = [42da3f 42e0dd 42e0e8 42e0f3 42e0fe 42e109 42de1d 42da4a 42de28 42de33 42da3f 42de3e 42de49]
//   0x48481c (13) = [42da5c 42de54 42de5f 42de6a 42de75 42de80 42ded6 42da67 42dee1 42deec 42da5c 42def7 42df02]
//   0x484850 (13) = [42daa3 42db13 42db1b 42db22 42db2d 42db38 42db38 42db43 42e15d 42e168 42daa3 42e173 42db5b]
//   0x484884 (12) = [42db83 42db8e 42db99 42dc65 42dba4 42e196 42e196 42dd37 42dbaf 42dbba 42dd37 42dbba]
//   0x4848b4 (12) = [42dbd7 42dbe2 42dbed 42dc70 42dbf8 42dca3 42dca3 42dc19 42dc03 42dc0e 42dc19 42dc0e]
//   0x4848e4 (12) = [42dd90 42dd9b 42dda6 42ddb1 42ddbc 42ddc7 42de1d 42e1d0 42df98 42dfa3 42dfc2 42dfae]
//   0x484914 (12) = [42df23 42df2e 42df39 42db22 42df44 42db38 42db38 42daa3 42df4f 42df5a 42daa3 42df5a]
//   0x484944 (13) = [42dfe3 42dfee 42dff9 42e004 42e00f 42e025 42ded6 42e1e2 42e0a8 42e0b3 42e0d2 42e0be 42e01a]
//   0x484978 (13) = [42e296 42e2a1 42e2ac 42e2b7 42e2c2 42e2d8 42d9da 42dafb 42dae5 42daf0 42dd4f 42dd42 42e2cd]
//   0x4849ac (13) = [42e375 42dc24 42dc41 42dc5e 42dc7b 42dc98 42e18b 42e1b1 42dce7 42dd04 42dd2c 42dcae 42dd21]
//   0x4849e8 (sub_42e511, idx = [+0xbc]-1, 4) = [42e5d1 42e5af 42e590 42e573]
//   0x4849f8 (sub_42e610, idx = [+0xbc], 9) = [42e654 42e626 42e626 42e626 42e626 42e62b 42e62b 42e62b 42e62b]
//   0x484a1c (sub_42e660, idx = (int16)vt+0x158, 4) = [42e6a1 42e6be 42e712 42e8a7]
//   0x484a2c (sub_42e660, idx = type, 12) = [42e7a2 42e7c8 42e863 42e825 42e806 42e7a2 42e7a2 42e7a2 42e7e7 42e844
//            42e7a2 42e885]
//   0x48527c (sub_42e8d0, idx = type, 10) = [42e947 42e98b 42e9cf 42eaea 42ea13 42eaea 42eaea 42eaea 42eb14 42ea65]
//   0x4852a4 (sub_42eb70, idx = type, 13) = [42eb8d 42ebbf 42ebc9 42eb97 42ebd3 42ebab 42ebfb 42ebe7 42ebb5 42ebdd
//            42ebfb 42eba1 42ebf1]
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CCharacter (part 5) — vtable 0x485320, base CMobileObject, size 0xfc (docs/specs/structs/Mobiles.md §5).
// Batch B_42faa0. Strict port of the accessor slots: sub_42faa0, sub_42fac0, sub_42fae0, sub_42fb00, sub_42fb20,
// sub_42fb40, sub_42fb60, sub_42fb80, sub_42fba0, sub_42fbc0, sub_42fbe0, sub_42fc00.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CCharacter"): field_0xa0 i32, field_0xa4 i32, field_0xb0 i32 (unit type),
// field_0xb8 ptr, field_0xbc i32, field_0xc0 i32, field_0xf0 i32, field_0xf8 i16; CMapObject field_0x20 u16 (HP).
// None of these functions has a ghidra fcn file (ghidra_decompiled/fcn.0042faa0.c .. fcn.0042fc00.c are absent);
// the disassembly (docs/disasm/capone_text.dis) is the primary evidence.
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a). All twelve are vtable-slot targets of 0x485320 and
// 0x48563c (CCadillac), so they take ecx first (Q1).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i16, ro_i32, ro_i8, ro_u16, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, idiv32, irem32, lo16s, lo16u, localRef, pack16, rd16s, setLo16, u16, uge, ugt, ule, ult, unported, wr32 } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, sub, toFloat32 } from "../runtime/x87.js";
import { CGameObject, CMobileObject, setClass, randomBelow } from "./classes.ts";
import { strncpy, sprintf, crtFtoUint16, crtOperatorNew } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { postGameMessage, playGameSound, formatNumberWithSpaces, readTickCount, getAppTicksPerSecond, tickRandomCountdown } from "./free_407e51.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { isUnsignedLess, getMinutesPerDay } from "./free_41bf1c.js";
import { isUnsignedGreater, getConst10080Indirect } from "./free_427c28.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x485320
export class CCharacter extends CMobileObject {
    // Port of sub_42a438 — PseudoC-result/sub_42a438.c; ghidra fcn.0042a438.c; disasm 0x42a438
    // vtable slot +0x1b0; thiscall (this), plain ret. Returns 3 if type (field_0xb0) == 3, else 1.
    /** Returns default order mode: 3 for unit type 3, else 1. */
    getDefaultOrderMode(): any {
      const ecx = 3;                        // 0x42a442: mov ecx, 3
      let eax: any = 1;                          // 0x42a44d: mov eax, 1
      if (this.field_0xb0 === ecx) {        // 0x42a447..0x42a452: cmp [eax+0xb0], ecx; jne 0x42a456
        eax = ecx;                          // 0x42a454: mov eax, ecx
      }
      return eax;                           // 0x42a456..0x42a459: ret
    }

    // Port of sub_42a460 — PseudoC-result/sub_42a460.c; ghidra fcn.0042a460.c (absent); disasm 0x42a460
    // vtable slot +0x17c; thiscall (this), plain ret. Returns (uint16)field_0x20 * 6.
    /** Returns current HP (+0x20, unsigned) multiplied by six. */
    getHealthScore(): any {
      const eax = u16(this.field_0x20);     // 0x42a46a: movzx eax, word [eax+0x20] (zero-extend, GameObjectBase.md G1)
      return (eax + 2 * eax) * 2;           // 0x42a46e..0x42a471: lea eax,[eax+2*eax]; add eax, eax (<= 0x5fffa, no wrap)
    }

    // Port of sub_42a477 — PseudoC-result/sub_42a477.c; ghidra fcn.0042a477.c (absent); disasm 0x42a477
    // vtable slot +0x24; thiscall (this), plain ret (0x42a534).
    onAddedToWorld(): any {
      const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14] stack CPtr (decision X2 / X3)
      const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr
      super.onAddedToWorld();                      // 0x42a480..0x42a482: ecx = ebx; call sub_4395c0
      // 0x42a487..0x42a493: lea eax,[ebp-0x14]; push eax; lea eax,[ebx+8]; ecx = [eax]; [ebp-4] = &this+8;
      // call sub_43c150 (ret 4); 0x42a498..0x42a49a: ecx = eax; call sub_403430
      const t_1 = this.field_0x8.copyGameTimeTo(var_14).getValue();
      // 0x42a49f..0x42a4a4: inc eax; push eax; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); 0x42a4a9: push dword [eax]
      const s2_1 = var_10.setValue((t_1 + 1) | 0).field_0x0;
      // 0x42a4ab..0x42a4b3: push 1; push ebx; ecx = [[ebp-4]] (world); call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 1, s2_1);
      // 0x42a4b8..0x42a4c1: lea eax,[ebp-0xc]; push eax; ecx = world; call sub_43c150; 0x42a4c6..0x42a4c8: call sub_403430
      const t_2 = this.field_0x8.copyGameTimeTo(var_c).getValue();
      // 0x42a4cd: push eax (saved); 0x42a4ce: call sub_402cd0; 0x42a4d3..0x42a4d6: ecx = eax; pop eax; lea eax,[eax+4*ecx]
      const ecx_1 = getMinutesPerWeek();
      const eax_2 = (t_2 + 4 * ecx_1) | 0;
      // 0x42a4d9..0x42a4dd: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); 0x42a4e2: push dword [eax]
      const s2_2 = var_8.setValue(eax_2).field_0x0;
      // 0x42a4e4..0x42a4ec: push 2; push ebx; ecx = world; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 2, s2_2);
      // 0x42a4f1..0x42a4f9: push 1; push ebx; ecx = world; call sub_43ae61 (ret 8)
      this.field_0x8.addToCategoryList(this, 1);
      // 0x42a4fe..0x42a503: ecx = [ebx+0x14]; call [vt+0x7c]; 0x42a506..0x42a508: test eax, eax; je 0x42a511
      if (this.field_0x14.isPlayer()) {
        this.field_0xc = 1;                  // 0x42a50a: mov dword [ebx+0xc], 1
      }
      // 0x42a511..0x42a514: ecx = [ebx+8]; call sub_43c184
      let eax: any = this.field_0x8.getLocalPlayer();
      if (eax === this.field_0x14) {         // 0x42a519..0x42a51c: cmp eax, [ebx+0x14]; jne 0x42a530
        // 0x42a51e..0x42a524: push 3; push ebx; ecx = [ebx+8]; call sub_43ae61 (ret 8)
        eax = this.field_0x8.addToCategoryList(this, 3);
        this.field_0xc = 1;                  // 0x42a529: mov dword [ebx+0xc], 1
      }
      return eax;                           // 0x42a530..0x42a534: ret (eax = last call result)
    }

    // Port of sub_42a535 — PseudoC-result/sub_42a535.c (unresolved jump); ghidra fcn.0042a535.c (absent);
    // disasm 0x42a535..0x42a883. vtable slot +0x2c (timer/event handler); thiscall (this, s0 = event id read as word),
    // ret 4. Always returns 1 (0x42a781). The jump-table fragments sub_42a5ce, sub_42a6de, sub_42a7e7, sub_42a7fb,
    // sub_42a80f, sub_42a823, sub_42a834, sub_42a845, sub_42a859 (and 0x42a556, 0x42a5bf, 0x42a5d9, 0x42a616, 0x42a69d,
    // 0x42a729, 0x42a777, 0x42a78e, 0x42a86d) are its case bodies and are ported inline here.
    onTimerEvent(eventCode: any): any {
      const var_3c = zeroInit({}, 'CPtr');  // [ebp-0x3c] stack CPtr (decision X2 / X3)
      const var_38 = zeroInit({}, 'CPtr');  // [ebp-0x38]
      const var_34 = zeroInit({}, 'CPtr');  // [ebp-0x34]
      const var_30 = zeroInit({}, 'CPtr');  // [ebp-0x30]
      const var_2c = zeroInit({}, 'CPtr');  // [ebp-0x2c]
      const var_28 = zeroInit({}, 'CPtr');  // [ebp-0x28]
      const var_24 = zeroInit({}, 'CPtr');  // [ebp-0x24]
      const var_20 = zeroInit({}, 'CPtr');  // [ebp-0x20]
      const var_1c = zeroInit({}, 'CPtr');  // [ebp-0x1c]
      const var_18 = zeroInit({}, 'CPtr');  // [ebp-0x18]
      const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14]
      const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10]
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc]
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8]
      // 0x42a53f..0x42a543: movsx ebx, word [ebp+8]; sub ebx, 1
      const ebx = (lo16s(eventCode) - 1) | 0;
      let caseIdx: any = -1;                     // -1: default (0x42a777)
      if (ule(ebx, 5)) {                    // 0x42a546..0x42a549: cmp ebx, 5; ja 0x42a777 (unsigned)
        caseIdx = ebx;                      // 0x42a54f: jmp dword [4*ebx + 0x484590]
      }
      // Table 0x484590 = [0x42a556, 0x42a69d, 0x42a777, 0x42a777, 0x42a729, 0x42a6de]
      switch (caseIdx) {
        case 0: {
          // ---- 0x42a556 ----
          // 0x42a556..0x42a55f: lea eax,[esi+0x14]; cmp dword [eax], 0; [ebp-4] = eax; je 0x42a781
          if (this.field_0x14 === 0) {
            break;
          }
          // 0x42a565..0x42a56e: ecx = esi; call [vt+0x54]; test eax, eax; je 0x42a781
          if (!this.isAlive()) {
            break;
          }
          // 0x42a574..0x42a580: eax = [esi+0xa0]; ecx = 7; cdq; idiv ecx (signed, truncating)
          const q_1 = (this.field_0xa0 / 7) | 0;
          // 0x42a582..0x42a58a: push eax; ecx = [[ebp-4]] (player); call [vt+0x70] (ret 4)
          const eax_70 = this.field_0x14.canAfford(q_1);
          if (eax_70 === 0) {               // 0x42a58d..0x42a58f: test eax, eax; jne 0x42a78e
            if (this.field_0xb0 !== 7) {     // 0x42a595..0x42a59c: cmp dword [esi+0xb0], 7; je 0x42a5d9
              // 0x42a59e..0x42a5a1: ecx = [esi+8]; call sub_43c184
              const eax_lp = this.field_0x8.getLocalPlayer();
              if (eax_lp === this.field_0x14) { // 0x42a5a6..0x42a5ab: ecx = [ebp-4]; cmp eax, [ecx]; jne 0x42a5ce
                const ebx_t = this.field_0xb0; // 0x42a5ad: mov ebx, [esi+0xb0]
                let typeIdx: any = -1;           // -1: 0x42a5bf (ja target)
                if (ule(ebx_t, 0xb)) {      // 0x42a5b3..0x42a5b6: cmp ebx, 0xb; ja 0x42a5bf (unsigned)
                  typeIdx = ebx_t;          // 0x42a5b8: jmp dword [4*ebx + 0x4845a8]
                }
                // Table 0x4845a8 = [0x42a5bf, 0x42a7e7, 0x42a845, 0x42a834, 0x42a80f, 0x42a5bf, 0x42a5bf, 0x42a5bf,
                //                   0x42a7fb, 0x42a823, 0x42a5bf, 0x42a859]
                switch (typeIdx) {
                  case 1:
                    // ---- 0x42a7e7 (fragment sub_42a7e7) ----
                    playGameSound(0x90, 0);    // 0x42a7e7..0x42a7f3: push 0; push 0x90; call sub_408a92; add esp, 8
                    break;                  // 0x42a7f6: jmp 0x42a5ce
                  case 2:
                    // ---- 0x42a845 (fragment sub_42a845) ----
                    playGameSound(0xc0, 0);    // 0x42a845..0x42a851: push 0; push 0xc0; call sub_408a92; add esp, 8
                    break;                  // 0x42a854: jmp 0x42a5ce
                  case 3:
                    // ---- 0x42a834 (fragment sub_42a834) ----
                    playGameSound(0x68, 0);    // 0x42a834..0x42a83d: push 0; push 0x68; call sub_408a92; add esp, 8
                    break;                  // 0x42a840: jmp 0x42a5ce
                  case 4:
                    // ---- 0x42a80f (fragment sub_42a80f) ----
                    playGameSound(0xa8, 0);    // 0x42a80f..0x42a81b: push 0; push 0xa8; call sub_408a92; add esp, 8
                    break;                  // 0x42a81e: jmp 0x42a5ce
                  case 8:
                    // ---- 0x42a7fb (fragment sub_42a7fb) ----
                    playGameSound(0x9c, 0);    // 0x42a7fb..0x42a807: push 0; push 0x9c; call sub_408a92; add esp, 8
                    break;                  // 0x42a80a: jmp 0x42a5ce
                  case 9:
                    // ---- 0x42a823 (fragment sub_42a823) ----
                    playGameSound(0x7b, 0);    // 0x42a823..0x42a82c: push 0; push 0x7b; call sub_408a92; add esp, 8
                    break;                  // 0x42a82f: jmp 0x42a5ce
                  case 11:
                    // ---- 0x42a859 (fragment sub_42a859) ----
                    playGameSound(0xb4, 0);    // 0x42a859..0x42a865: push 0; push 0xb4; call sub_408a92; add esp, 8
                    break;                  // 0x42a868: jmp 0x42a5ce
                  default:
                    // ---- 0x42a5bf ---- (ja target, and table entries 0, 5, 6, 7, 10)
                    playGameSound(0xcc, 0);    // 0x42a5bf..0x42a5cb: push 0; push 0xcc; call sub_408a92; add esp, 8
                    break;                  // falls through to 0x42a5ce
                }
              }
              // ---- 0x42a5ce (fragment sub_42a5ce) ----
              // 0x42a5ce..0x42a5d4: push 0; ecx = esi; call [vt+0x74] (ret 4); 0x42a5d7: jmp 0x42a616
              this.setOwner(0);
            } else {
              // ---- 0x42a5d9 ---- (type 7)
              // 0x42a5d9..0x42a5e7: lea eax,[ebp-0x34]; push eax; ecx = [esi+8]; call sub_43c150; ecx = eax; call sub_403430
              const t_5d9 = this.field_0x8.copyGameTimeTo(var_34).getValue();
              // 0x42a5ec: push eax (saved); 0x42a5ed: call sub_42fc20
              const r_5ed = getConst10080Indirect();
              // 0x42a5f2..0x42a5fe: ecx = 7; xor edx, edx; div ecx (unsigned); ecx = eax; pop eax; add eax, ecx
              const eax_5fe = (t_5d9 + (((r_5ed >>> 0) / 7) >>> 0)) | 0;
              // 0x42a600..0x42a604: push eax; lea ecx,[ebp-0x30]; call sub_402cb0 (ret 4); 0x42a609: push dword [eax]
              const s2_5d9 = var_30.setValue(eax_5fe).field_0x0;
              // 0x42a60b..0x42a611: push 1; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
              this.field_0x8.scheduleEvent(this, 1, s2_5d9);
            }
          } else {
            // ---- 0x42a78e ----
            // 0x42a78e..0x42a79a: eax = [esi+0xa0]; ecx = 7; cdq; idiv ecx (signed, truncating)
            const q_2 = (this.field_0xa0 / 7) | 0;
            // 0x42a79c..0x42a7a2: push eax; ecx = [esi+0x14]; call [vt+0x6c] (ret 4)
            this.field_0x14.spendMoney(q_2);
            // 0x42a7a5..0x42a7b3: lea eax,[ebp-0x3c]; push eax; ecx = [esi+8]; call sub_43c150; ecx = eax; call sub_403430
            const t_78e = this.field_0x8.copyGameTimeTo(var_3c).getValue();
            // 0x42a7b8: push eax (saved); 0x42a7b9: call sub_42fc20
            const r_7b9 = getConst10080Indirect();
            // 0x42a7be..0x42a7ca: ecx = 7; xor edx, edx; div ecx (unsigned); ecx = eax; pop eax; add eax, ecx
            const eax_7ca = (t_78e + (((r_7b9 >>> 0) / 7) >>> 0)) | 0;
            // 0x42a7cc..0x42a7d0: push eax; lea ecx,[ebp-0x38]; call sub_402cb0 (ret 4); 0x42a7d5: push dword [eax]
            const s2_78e = var_38.setValue(eax_7ca).field_0x0;
            // 0x42a7d7..0x42a7dd: push 1; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc); 0x42a7e2: jmp 0x42a616
            this.field_0x8.scheduleEvent(this, 1, s2_78e);
          }
          // ---- 0x42a616 ----
          // 0x42a616..0x42a61a: ecx = esi; call [vt+0xf8]
          const eax_f8 = this.getMaxHitPoints();
          // 0x42a620..0x42a626: movzx ecx, word [esi+0x20]; cmp eax, ecx; jbe 0x42a781 (unsigned)
          if (ule(eax_f8, u16(this.field_0x20))) {
            break;
          }
          // 0x42a62c..0x42a633: lea eax,[ebp-0x28]; push eax; ecx = [esi+8]; call sub_43c150 (ret 4)
          // 0x42a638: push dword [eax] — survives sub_420b20/sub_402cb0/sub_402d20/sub_402cb0 and becomes sub_420b10's
          // 2nd cdecl slot (_abi.md §8 proven, 0x42a663)
          const s1_b10 = this.field_0x8.copyGameTimeTo(var_28).field_0x0;
          const eax_b20 = getMinutesPerDay();     // 0x42a63a: call sub_420b20 (pops nothing)
          // 0x42a63f..0x42a643: push eax; lea ecx,[ebp-0x2c]; call sub_402cb0 (ret 4); 0x42a648: push dword [eax]
          const s1_d20 = var_2c.setValue(eax_b20).field_0x0;
          // 0x42a64a..0x42a655: push dword [esi+0xcc] (CPtr value); call sub_402d20; add esp, 8
          const eax_d20 = addGameTime(this.field_0xcc.field_0x0, s1_d20);
          // 0x42a658..0x42a65c: push eax; lea ecx,[ebp-0x24]; call sub_402cb0 (ret 4); 0x42a661: push dword [eax]
          const s0_b10 = var_24.setValue(eax_d20).field_0x0;
          // 0x42a663..0x42a668: call sub_420b10; add esp, 8 (pops 0x42a661 and 0x42a638)
          const eax_b10 = isUnsignedLess(s0_b10, s1_b10);
          if (eax_b10 === 0) {              // 0x42a66b..0x42a66d: test eax, eax; je 0x42a781
            break;
          }
          // 0x42a673: push 0 — survives the vt+0xf8 call and sub_469eda and becomes sub_438710's 2nd stack slot
          // (_abi.md §8 proven, 0x42a693)
          // 0x42a675..0x42a679: ecx = esi; call [vt+0xf8]; 0x42a67f: mov [ebp-0x44], eax
          const var_44 = this.getMaxHitPoints() | 0;
          // 0x42a682: fild dword [ebp-0x44]; 0x42a685: fmul dword [0x48458c] (0.1f)
          const st0 = mul(fromInt32(var_44), fromDouble(ro_f32(0x48458c)));
          const eax_eda = crtFtoUint16(st0);  // 0x42a68b: call sub_469eda (ST0 -> uint16 chop)
          // 0x42a690..0x42a693: push eax; ecx = esi; call sub_438710 (ret 8); 0x42a698: jmp 0x42a781
          super.adjustHitPoints(eax_eda, 0);
          break;
        }
        case 1: {
          // ---- 0x42a69d ----
          this.field_0xac = ((this.field_0xac + 1) << 16) >> 16; // 0x42a69d: inc word [esi+0xac]
          // 0x42a6a4..0x42a6b2: lea eax,[ebp-0x20]; push eax; ecx = [esi+8]; call sub_43c150; ecx = eax; call sub_403430
          const t_69d = this.field_0x8.copyGameTimeTo(var_20).getValue();
          // 0x42a6b7: push eax (saved); 0x42a6b8: call sub_402cd0; 0x42a6bd..0x42a6c0: ecx = eax; pop eax; lea eax,[eax+4*ecx]
          const ecx_69d = getMinutesPerWeek();
          const eax_6c0 = (t_69d + 4 * ecx_69d) | 0;
          // 0x42a6c3..0x42a6c7: push eax; lea ecx,[ebp-0x1c]; call sub_402cb0 (ret 4); 0x42a6cc: push dword [eax]
          const s2_69d = var_1c.setValue(eax_6c0).field_0x0;
          // 0x42a6ce..0x42a6d4: push 2; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc); 0x42a6d9: jmp 0x42a781
          this.field_0x8.scheduleEvent(this, 2, s2_69d);
          break;
        }
        case 5: {
          // ---- 0x42a6de (fragment sub_42a6de) ----
          this.field_0xbc = (this.field_0xbc + 1) | 0; // 0x42a6de: inc dword [esi+0xbc]
          // 0x42a6e4..0x42a6ed: eax = [esi+0xbc]; cmp eax, 0x1b; jge 0x42a86d (signed)
          if (this.field_0xbc >= 0x1b) {
            // ---- 0x42a86d ----
            this.field_0x8.unregisterObject(this); // 0x42a86d..0x42a871: push esi; ecx = [esi+8]; call sub_43ab50 (ret 4)
            this.notifyChange(8);       // 0x42a876..0x42a87c: push 8; ecx = esi; call [vt+0x30]
            break;                          // 0x42a87f: jmp 0x42a781
          }
          // 0x42a6f3..0x42a701: lea eax,[ebp-0x18]; push eax; ecx = [esi+8]; call sub_43c150; ecx = eax; call sub_403430
          const t_6de = this.field_0x8.copyGameTimeTo(var_18).getValue();
          // 0x42a706: push eax (saved); 0x42a707: call sub_416790; 0x42a70c..0x42a70f: ecx = eax; pop eax; add eax, ecx
          const ecx_6de = getBaseTimeInterval();
          const eax_70f = (t_6de + ecx_6de) | 0;
          // 0x42a711..0x42a715: push eax; lea ecx,[ebp-0x14]; call sub_402cb0 (ret 4); 0x42a71a: push dword [eax]
          const s2_6de = var_14.setValue(eax_70f).field_0x0;
          // 0x42a71c..0x42a722: push 6; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc); 0x42a727: jmp 0x42a781
          this.field_0x8.scheduleEvent(this, 6, s2_6de);
          break;
        }
        case 4: {
          // ---- 0x42a729 ----
          if (this.field_0xbc >= 0x1b) {     // 0x42a729..0x42a730: cmp dword [esi+0xbc], 0x1b; jge 0x42a781 (signed)
            break;
          }
          this.scanSurroundings();            // 0x42a732..0x42a736: ecx = esi; call [vt+0x5c]
          const eax_739 = getBaseTimeInterval();     // 0x42a739: call sub_416790
          // 0x42a73e..0x42a742: push eax; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4)
          // 0x42a747: push dword [eax] — survives sub_43c150 and becomes sub_402d20's 2nd slot (_abi.md §8 proven, 0x42a757)
          const s1_729 = var_c.setValue(eax_739).field_0x0;
          // 0x42a749..0x42a750: lea eax,[ebp-0x10]; push eax; ecx = [esi+8]; call sub_43c150 (ret 4); 0x42a755: push dword [eax]
          const s0_729 = this.field_0x8.copyGameTimeTo(var_10).field_0x0;
          const eax_757 = addGameTime(s0_729, s1_729); // 0x42a757..0x42a75c: call sub_402d20; add esp, 8
          // 0x42a75f..0x42a763: push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); 0x42a768: push dword [eax]
          const s2_729 = var_8.setValue(eax_757).field_0x0;
          // 0x42a76a..0x42a770: push 5; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc); 0x42a775: jmp 0x42a781
          this.field_0x8.scheduleEvent(this, 5, s2_729);
          break;
        }
        default: {
          // ---- 0x42a777 ---- (ja target, and table entries 2, 3)
          super.onTimerEvent(eventCode);            // 0x42a777..0x42a77c: push dword [ebp+8]; ecx = esi; call sub_439620 (ret 4)
          break;
        }
      }
      return 1;                             // 0x42a781..0x42a78b: mov eax, 1; ret 4
    }

    // fragment of sub_42a535 (jump-table 0x4845a8 case 11), not an entry point

    // Port of sub_42a884 — PseudoC-result/sub_42a884.c; ghidra fcn.0042a884.c (absent); disasm 0x42a884
    // vtable slot +0x184; empty body, ret 4. ecx (unread) per Q1; s0 unread.
    /** Empty stub; ignores its argument. */
    handleUnusedEvent(arg: any): any {
      // 0x42a884..0x42a888: push ebp; mov ebp, esp; pop ebp; ret 4
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_42a890 — PseudoC-result/sub_42a890.c; ghidra fcn.0042a890.c (absent); disasm 0x42a890
    // vtable slot +0x9c (assign order target); thiscall (this, s0 = object), ret 4. Returns s0 (eax = [ebp+8]).
    setCurrentCommand(command: any): any {
      this.field_0xa8 = command;                 // 0x42a898: mov [edx+0xa8], eax
      this.field_0xb4 = 0;                   // 0x42a89e: mov dword [edx+0xb4], 0
      if (this.field_0xa8 !== 0) {           // 0x42a8a8..0x42a8af: cmp dword [edx+0xa8], 0; je 0x42a8bb
        this.field_0xb8 = 0;                 // 0x42a8b1: mov dword [edx+0xb8], 0 (NULL)
      }
      return command;                           // 0x42a8bb..0x42a8bc: ret 4
    }

    // Port of sub_42a8c0 — PseudoC-result/sub_42a8c0.c; ghidra fcn.0042a8c0.c (absent); disasm 0x42a8c0
    // vtable slot +0x28; thiscall (this), plain ret.
    onRemovedFromWorld(): any {
      CGameObject.prototype.onRemovedFromWorld.call(this);                      // 0x42a8c6..0x42a8c8: ecx = ebx; call sub_414f55
      let eax: any = this.field_0xa8;             // 0x42a8cd: mov eax, [ebx+0xa8]
      if (eax) {                            // 0x42a8d3..0x42a8d5: test eax, eax; je 0x42a8de
        eax = eax.cancelCommand();        // 0x42a8d7..0x42a8db: ecx = eax; call [vt+0x7c]
      }
      return eax;                           // 0x42a8de..0x42a8e0: ret
    }

    // Port of sub_42a8e1 — PseudoC-result/sub_42a8e1.c; ghidra fcn.0042a8e1.c (absent); disasm 0x42a8e1
    // vtable slot +0x164; thiscall (this, s0 = target object), ret 4 (0x42a9c8).
    /** If target in range, schedules a CCommand_Id23 attack (mode 3) order on it. */
    issueAttackOrder(target: any): any {
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr
      // 0x42a8ef..0x42a8f3: ecx = ebx; call [vt+0x12c] (GetHost); 0x42a8f9: mov edi, eax
      let edi: any = this.getHostObject();
      // 0x42a8fb..0x42a8ff: ecx = edi; call [vt+0x0] (GetKind)
      let eax: any = edi.getKind();
      if (eax === 5) {                      // 0x42a901..0x42a904: cmp eax, 5; je 0x42a9c2
        return eax;
      }
      // 0x42a90a..0x42a918: ecx = ebx; call [vt+0x12c]; ecx = eax; call [vt+0x0]
      const eax_h = this.getHostObject();
      eax = eax_h.getKind();
      if (eax === 0xc) {                    // 0x42a91a..0x42a91d: cmp eax, 0xc; je 0x42a9c2
        return eax;
      }
      // 0x42a923..0x42a928: push esi; ecx = ebx; call [vt+0x110] (ret 4)
      eax = this.getMaxDamage(target);
      if (lo16u(eax) === 0) {               // 0x42a92e..0x42a931: test ax, ax; je 0x42a9c2
        return eax;
      }
      let var_c: any = 0;                        // [ebp-0xc]
      // 0x42a937..0x42a943: ecx = esi; call [vt+0x94]; test eax, eax; je 0x42a974
      if (target.isMobileObject()) {
        // 0x42a945..0x42a94c: push 0x60; call sub_46a378 (operator new); add esp, 4
        edi = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23'); // decision X2 (ctor sub_4284b0 = CCommand_Id23, 0x483a60)
        if (edi) {                          // 0x42a94f..0x42a953: mov edi, eax; test edi, edi; je 0x42a96f
          // 0x42a955..0x42a95c: push 3; push ebx; ecx = esi; call [vt+0x12c] (pops nothing): 3 and ebx stay on the
          // stack as sub_4284b0's 3rd/4th stack args (_abi.md §8 proven, 0x42a968)
          const eax_12c = target.getHostObject();
          // 0x42a962..0x42a968: push eax; push [ebx+8]; ecx = edi; call sub_4284b0 (ret 0x10); 0x42a96d: mov edi, eax
          edi = edi.initCommandId23(this.field_0x8, eax_12c, this, 3);
        }
        var_c = edi;                        // 0x42a96f: mov [ebp-0xc], edi; 0x42a972: jmp 0x42a997
      } else {
        // 0x42a974..0x42a97b: push 0x60; call sub_46a378 (operator new); add esp, 4
        edi = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23'); // decision X2
        if (edi) {                          // 0x42a97e..0x42a982: mov edi, eax; test edi, edi; je 0x42a994
          // 0x42a984..0x42a98d: push 3; push ebx; push esi; push [ebx+8]; ecx = edi; call sub_4284b0 (ret 0x10)
          edi = edi.initCommandId23(this.field_0x8, target, this, 3); // 0x42a992: mov edi, eax
        }
        var_c = edi;                        // 0x42a994: mov [ebp-0xc], edi
      }
      // 0x42a997..0x42a9a5: lea eax,[ebp-8]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
      const t_1 = this.field_0x8.copyGameTimeTo(var_8).getValue();
      // 0x42a9aa..0x42a9ae: push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); 0x42a9b3: push dword [eax]
      const s2_1 = var_4.setValue(t_1).field_0x0;
      // 0x42a9b5..0x42a9bd: push 1; push [ebp-0xc]; ecx = [ebx+8]; call sub_43af10 (ret 0xc)
      return this.field_0x8.scheduleEvent(var_c, 1, s2_1); // 0x42a9c2..0x42a9c8: ret 4 (eax = sub_43af10 result)
    }

    // Port of sub_42a9d0 — PseudoC-result/sub_42a9d0.c; ghidra fcn.0042a9d0.c (absent); disasm 0x42a9d0
    // vtable slot +0x140 (move one step); thiscall (this, s0 = direction read as word, s1), ret 8 (0x42aa65).
    stepInDirection(direction: any, unused: any): any {
      const ebx = lo16s(direction);              // 0x42a9d7: movsx ebx, word [ebp+8]
      // 0x42a9db..0x42a9de: cmp ebx, 3; ja 0x42aa3b (unsigned); 0x42a9e0: jmp dword [4*ebx + 0x4845d8]
      // Table 0x4845d8 = [0x42a9e7, 0x42a9fc, 0x42aa11, 0x42aa26]
      switch (ugt(ebx, 3) ? -1 : ebx) {
        case 0:
          this.field_0xbc = 4;               // 0x42a9e7: mov dword [esi+0xbc], 4
          this.field_0x34 = lo16s(getAppTicksPerSecond()); // 0x42a9f1..0x42a9f6: call sub_408b92; mov word [esi+0x34], ax
          break;                            // 0x42a9fa: jmp 0x42aa4b
        case 1:
          this.field_0xbc = 3;               // 0x42a9fc: mov dword [esi+0xbc], 3
          this.field_0x34 = lo16s(getAppTicksPerSecond()); // 0x42aa06..0x42aa0b: call sub_408b92; mov word [esi+0x34], ax
          break;                            // 0x42aa0f: jmp 0x42aa4b
        case 2:
          this.field_0xbc = 2;               // 0x42aa11: mov dword [esi+0xbc], 2
          this.field_0x34 = lo16s(getAppTicksPerSecond()); // 0x42aa1b..0x42aa20: call sub_408b92; mov word [esi+0x34], ax
          break;                            // 0x42aa24: jmp 0x42aa4b
        case 3:
          this.field_0xbc = 1;               // 0x42aa26: mov dword [esi+0xbc], 1
          this.field_0x34 = lo16s(getAppTicksPerSecond()); // 0x42aa30..0x42aa35: call sub_408b92; mov word [esi+0x34], ax
          break;                            // 0x42aa39: jmp 0x42aa4b
        default:
          // ---- 0x42aa3b ---- (ja target)
          this.field_0xbc = 3;               // 0x42aa3b: mov dword [esi+0xbc], 3
          this.field_0x34 = 0;               // 0x42aa45: mov word [esi+0x34], 0
          break;
      }
      // 0x42aa4b..0x42aa53: push [ebp+0xc]; push [ebp+8]; ecx = esi; call sub_439690 (ret 8)
      super.stepInDirection(direction, unused);
      // 0x42aa58..0x42aa5c: ecx = esi; call [vt+0x198]
      return this.getStepDuration();        // 0x42aa62..0x42aa65: ret 8 (eax = vt+0x198 result)
    }

    // Port of sub_42aa68 — PseudoC-result/sub_42aa68.c; ghidra fcn.0042aa68.c (absent); disasm 0x42aa68
    // vtable slot +0x198; thiscall (this), plain ret. Returns the 16-bit unit-type value word[type*0x34 + 0x484048].
    /** Returns per-type movement step delay (word 0x484048 + type*0x34). */
    getStepDuration(): any {
      const eax = Math.imul(this.field_0xb0, 0x34); // 0x42aa72..0x42aa78: eax = [eax+0xb0]; imul eax, eax, 0x34
      // 0x42aa7b: mov ax, word [eax+0x484048] (read-only table) — only ax is written; the upper 16 bits of eax keep
      // the high half of type*0x34 (_abi.json returns "eax")
      return ((eax & 0xffff0000) | ro_u16((eax + 0x484048) | 0)) | 0;
    }

    // Port of sub_42aa86 — PseudoC-result/sub_42aa86.c; ghidra fcn.0042aa86.c (absent); disasm 0x42aa86..0x42b3bd
    // vtable slot +0x5c (per-tick vision / target scan); thiscall (this), plain ret. Returns eax of the exit path.
    scanSurroundings(): any {
      let var_8c: any = 0;                       // 0x42aa94..0x42aa96: xor ecx, ecx; mov [ebp-0x8c], ecx (best target, non-0x11c)
      let var_88: any = 0;                       // 0x42aa9c: mov [ebp-0x88], ecx (best target, 0x11c != 0)
      let var_84: any = 0;                       // 0x42aaa2: mov [ebp-0x84], ecx (nearest cell object)
      // 0x42aaa8..0x42aab8: ecx = edi; call [vt+0x12c] (GetHost); ebx = eax; ecx = ebx; call [vt+0x0] (GetKind)
      let ebx: any = this.getHostObject();
      if (ebx.getKind() === 5) {     // 0x42aaba..0x42aabd: cmp eax, 5; jne 0x42aad7
        // 0x42aabf..0x42aacf: ecx = edi; call [vt+0x12c]; ebx = eax; ecx = ebx; call [vt+0x60] (GetPos)
        ebx = this.getHostObject();
        this.field_0x2c = ebx.getPosition() | 0; // 0x42aad2: mov [edi+0x2c], eax (G1 full dword); 0x42aad5: jmp 0x42aaf2
      } else {
        // 0x42aad7..0x42aae7: ecx = edi; call [vt+0x12c]; ebx = eax; ecx = ebx; call [vt+0x0]
        ebx = this.getHostObject();
        const eax_k = ebx.getKind();
        if (eax_k === 0xc) {                // 0x42aae9..0x42aaec: cmp eax, 0xc; je 0x42b2f4
          return eax_k;                     // 0x42b2f4..0x42b2fa: ret (eax = 0xc)
        }
      }
      // ---- 0x42aaf2 ----
      // 0x42aaf2..0x42aafe: ecx = edi; call [vt+0x1dc]; test eax, eax; je 0x42ab2e
      if (this.isExposed()) {
        this.markSeen();              // 0x42ab00..0x42ab04: ecx = edi; call [vt+0xd8]
        // 0x42ab0a..0x42ab16: ecx = edi; call [vt+0x12c]; test eax, eax; je 0x42ab2e
        if (this.getHostObject()) {
          // 0x42ab18..0x42ab28: ecx = edi; call [vt+0x12c]; ebx = eax; ecx = ebx; call [vt+0xd8]
          ebx = this.getHostObject();
          ebx.markSeen();
        }
      }
      // ---- 0x42ab2e ---- vision rebuild when position or radius changed
      // 0x42ab2e..0x42ab3e: mov ax, word [edi+0xe8]; lea ecx,[edi+0x2c]; cmp ax, word [ecx] (x, G1 low half);
      // [ebp-0x2c] = ecx; jne 0x42ab60
      let rebuild: any = this.field_0xe8 !== lo16s(this.field_0x2c);
      if (!rebuild) {
        // 0x42ab40..0x42ab4b: mov ax, word [edi+0xea]; cmp ax, word [edi+0x2e] (y, G1 high half); jne 0x42ab60
        rebuild = this.field_0xea !== hi16s(this.field_0x2c);
      }
      if (!rebuild) {
        // 0x42ab4d..0x42ab5e: ecx = edi; call [vt+0xe8] (radius); cmp ax, word [edi+0xec]; je 0x42abaa
        rebuild = lo16s(this.getVisionRadius()) !== this.field_0xec;
      }
      if (rebuild) {
        // ---- 0x42ab60 ----
        const eax_r = this.getVisionRadius(); // 0x42ab60..0x42ab64: ecx = edi; call [vt+0xe8]
        // 0x42ab6a..0x42ab79: push eax; push dword [[ebp-0x2c]] (G1 packed pos); push [edi+0xe4]; push [edi+8];
        // call sub_447870 (cdecl; add esp, 0x10 at 0x42aba7)
        this.field_0x8.computeVisibilityArea(this.field_0xe4, this.field_0x2c, eax_r);
        this.field_0xe8 = lo16s(this.field_0x2c); // 0x42ab7e..0x42ab84: mov ax, word [eax] (x); mov word [edi+0xe8], ax
        this.field_0xea = hi16s(this.field_0x2c); // 0x42ab8b..0x42ab8f: mov ax, word [edi+0x2e]; mov word [edi+0xea], ax
        // 0x42ab96..0x42aba0: ecx = edi; call [vt+0xe8]; mov word [edi+0xec], ax
        this.field_0xec = lo16s(this.getVisionRadius());
      }
      // ---- 0x42abaa ----
      let var_80: any = ro_f32(0x4845e8);        // 0x42abaa..0x42abb0: fld dword [0x4845e8] (10000.0f); fstp dword [ebp-0x80]
      let var_7c: any = ro_f32(0x4845e8);        // 0x42abb3..0x42abb9: fld; fstp dword [ebp-0x7c]
      let var_78: any = ro_f32(0x4845e8);        // 0x42abbc..0x42abc2: fld; fstp dword [ebp-0x78]
      // 0x42abc5..0x42abcf: ecx = edi; call [vt+0xe8]; mov word [ebp-0x74], ax
      // [ebp-0x74] is later read as a dword (0x42ac18, 0x42ac6b) whose upper word is stack garbage; every such use
      // keeps only the low 16 bits of the result, so only the word is modelled.
      const var_74 = lo16s(this.getVisionRadius());
      // 0x42abd3..0x42abdd: mov cx, word [edi+0x2c] (x); [ebp-0x28] = ecx; movsx ecx, cx; movsx edx, ax
      const x_0 = lo16s(this.field_0x2c);
      const edx = var_74;
      const ecx_0 = (x_0 + edx) | 0;        // 0x42abe0: add ecx, edx
      // 0x42abe2..0x42abe7: ebx = [ebp-0x28]; sub ebx, eax; mov word [ebp-0x90], bx
      let var_90: any = ((x_0 - var_74) << 16) >> 16;
      // 0x42abee..0x42abf3: movsx ebx, bx; cmp ecx, ebx; jl 0x42ae9e (signed)
      if (!(ecx_0 < var_90)) {
        // 0x42abf9..0x42ac05: [ebp-0x38] = &edi+0x2e; [ebp-0x34] = edx; [ebp-0x30] = &edi+0x2c
        const var_34 = edx;
        do {
          // ---- 0x42ac08 ---- outer loop (column x)
          // 0x42ac08..0x42ac0e: mov ax, word [[ebp-0x38]] (y); [ebp-0x20] = eax
          const y_1 = hi16s(this.field_0x2c);
          const eax_1 = (y_1 + var_34) | 0; // 0x42ac11..0x42ac12: cwde; add eax, [ebp-0x34]
          // 0x42ac15..0x42ac1b: ecx = [ebp-0x20]; sub ecx, dword [ebp-0x74]; mov word [ebp-0x8e], cx
          let var_8e: any = ((y_1 - var_74) << 16) >> 16;
          // 0x42ac22..0x42ac27: movsx ecx, cx; cmp eax, ecx; jl 0x42ae7f (signed)
          if (!(eax_1 < var_8e)) {
            // 0x42ac2d..0x42ac5c: [ebp-0x54] = &+0x2c; [ebp-0x50] = &+0x2e; eax = movsx word [ebp-0x74];
            // [ebp-0x4c] = 2*eax+1; [ebp-0x48] = &+0xe4; [ebp-0x44] = &+0x8; [ebp-0x40] = &+0x14; [ebp-0x3c] = eax
            const var_4c = (2 * var_74 + 1) | 0;
            const var_3c = var_74;
            do {
              // ---- 0x42ac5f ---- inner loop (row y)
              L_ae60: {
                // 0x42ac5f..0x42ac6e: mov ax, word [ebp-0x90]; sub eax, dword [[ebp-0x54]] (G1 full dword, only the low
                // 16 bits of the result are used); add eax, dword [ebp-0x74]; mov word [ebp-0x70], ax
                const var_70 = ((var_90 - this.field_0x2c + var_74) << 16) >> 16;
                // 0x42ac72..0x42ac81: mov ax, word [ebp-0x8e]; sub eax, dword [[ebp-0x50]] (G2: dword at +0x2e spans y and
                // the low half of field_0x30; the low 16 bits of the result depend only on y = hi16 of field_0x2c);
                // add eax, dword [ebp-0x74]; mov word [ebp-0x6e], ax
                const var_6e = ((var_8e - hi16s(this.field_0x2c) + var_74) << 16) >> 16;
                // 0x42ac85..0x42ac99: movsx ecx, ax; imul ecx, [ebp-0x4c]; add ecx, [[ebp-0x48]] (vision buffer);
                // movsx eax, word [ebp-0x70]; cmp byte [ecx+eax], 0; je 0x42ae60
                // In bounds: the buffer holds (2R+1)^2 bytes, R = sub_42e420 = max(word +0x1a, word +0x1c) of the unit's
                // stats row (0x42a336..0x42a359), and the index is < (2r+1)^2 with r = vt+0xe8. Slot +0xe8 is sub_42e385 in
                // both CCharacter (0x485320) and CCadillac (0x48563c); it returns word +0x1c (field_0xbc 1..4, 0x42e3b0),
                // word +0x1a (field_0xbc < 0xc, 0x42e3cd) or trunc((27 - field_0xbc) / 15 * word +0x1a) when > 0, else 1
                // (0x42e3d8..0x42e414), never more than R: both words are >= 3 for unit types 0..12 in the image table at
                // 0x48405a / 0x48405c, and field_0xb0 (the row) is written only by the ctor (0x42a2a6) before 0x42a336.
                if (this.field_0xe4[(Math.imul(var_6e, var_4c) + var_70) | 0] === 0) {
                  break L_ae60;
                }
                // 0x42ac9f..0x42aca8: push dword [ebp-0x90] (= word [ebp-0x90] | word [ebp-0x8e] << 16);
                // ecx = [edi+8]; call sub_43bfb0 (ret 4)
                if (!this.field_0x8.isCellInMapBounds(pack16(var_90, var_8e))) { // 0x42acad..0x42acaf: test eax, eax; je 0x42ae60
                  break L_ae60;
                }
                // 0x42acb5..0x42acc0: push dword [ebp-0x90]; ecx = [[ebp-0x44]] (world); call sub_43ab00 (ret 4)
                const eax_id = this.field_0x8.getCellObjectId(pack16(var_90, var_8e));
                // 0x42acc5..0x42accd: push eax; ecx = world; call [vt+0x4] (object by id, ret 4); 0x42acd0: mov esi, eax
                const esi = this.field_0x8.getObjectById(eax_id);
                // 0x42acd2..0x42ace1: ecx = world; call sub_43c184; ecx = [ebp-0x40]; cmp eax, [ecx]; je 0x42acf1
                let reveal: any = this.field_0x8.getLocalPlayer() === this.field_0x14;
                if (!reveal) {
                  // 0x42ace3..0x42acef: ecx = edi; call [vt+0x1e4]; test eax, eax; je 0x42ad05
                  reveal = !!this.isInformant();
                }
                if (reveal) {
                  // ---- 0x42acf1 ----
                  esi.markSeen();    // 0x42acf1..0x42acf5: ecx = esi; call [vt+0xd8]
                  esi.updateRelation();    // 0x42acfb..0x42acff: ecx = esi; call [vt+0xe0]
                }
                // ---- 0x42ad05 ----
                if (this.field_0x14 !== 0) { // 0x42ad05..0x42ad0b: ecx = [ebp-0x40]; cmp dword [ecx], 0; je 0x42ad4f
                  const eax_78 = esi.getOwner(); // 0x42ad0d..0x42ad11: ecx = esi; call [vt+0x78]
                  // 0x42ad14..0x42ad1a: push eax; ecx = [edi+0x14]; call [vt+0xe0] (ret 4)
                  // 0x42ad20..0x42ad23: cmp eax, 1; jne 0x42ad4f
                  if (this.field_0x14.getRelation(eax_78) === 1) {
                    // [ebp-0x68]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
                    const var_68 = localRef(0);
                    // 0x42ad25..0x42ad2e: push esi; lea ecx,[ebp-0x68]; push ecx; ecx = edi; call [vt+0x100] (ret 8)
                    const eax_100 = this.getDistanceTo(var_68, esi);
                    const st_d = fromDouble(eax_100.get()); // 0x42ad34: fld dword [eax] (float32 value, exact; §12a)
                    const var_6c = toFloat32(st_d); // 0x42ad36: fst dword [ebp-0x6c]
                    // 0x42ad39..0x42ad3e: fcomp dword [ebp-0x78]; fnstsw ax; sahf
                    const sw_1 = fcomSW(st_d, fromDouble(var_78));
                    // 0x42ad3f: jae 0x42ad4f (C0 clear); 0x42ad41: jp 0x42ad4f (C2 set, unordered)
                    if ((sw_1 & 0x100) !== 0 && (sw_1 & 0x400) === 0) {
                      var_84 = esi;         // 0x42ad43: mov [ebp-0x84], esi
                      var_78 = var_6c;      // 0x42ad49..0x42ad4c: fld dword [ebp-0x6c]; fstp dword [ebp-0x78] (exact)
                    }
                  }
                }
                // ---- 0x42ad4f ----
                // 0x42ad4f..0x42ad59: ecx = esi; call [vt+0x130]; mov ebx, eax (mobile standing in the cell object)
                ebx = esi.getFirstOccupant();
                if (ebx) {                  // 0x42ad5b..0x42ad5d: test ebx, ebx; je 0x42ad8e
                  // 0x42ad5f..0x42ad6a: ecx = [edi+8]; call sub_43c184; cmp eax, [edi+0x14]; je 0x42ad7a
                  let reveal2: any = this.field_0x8.getLocalPlayer() === this.field_0x14;
                  if (!reveal2) {
                    // 0x42ad6c..0x42ad78: ecx = edi; call [vt+0x1e4]; test eax, eax; je 0x42ad8e
                    reveal2 = !!this.isInformant();
                  }
                  if (reveal2) {
                    // ---- 0x42ad7a ----
                    ebx.markSeen();  // 0x42ad7a..0x42ad7e: ecx = ebx; call [vt+0xd8]
                    ebx.updateRelation();  // 0x42ad84..0x42ad88: ecx = ebx; call [vt+0xe0]
                  }
                }
                // ---- 0x42ad8e ----
                if (!ebx) {                 // 0x42ad8e..0x42ad90: test ebx, ebx; je 0x42ae60
                  break L_ae60;
                }
                // 0x42ad96..0x42ad9f: ecx = ebx; call [vt+0x0]; cmp eax, 5; jne 0x42ae60
                if (ebx.getKind() !== 5) {
                  break L_ae60;
                }
                // 0x42ada5..0x42adae: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x42ae60
                if (!ebx.isAlive()) {
                  break L_ae60;
                }
                // 0x42adb4..0x42adc1: push edi; ecx = ebx; call [vt+0x19c] (ret 4); test eax, eax; je 0x42ae60
                if (!ebx.isVisibleTo(this)) {
                  break L_ae60;
                }
                L_ae0a: {
                  // 0x42adc7..0x42add0: lea ecx,[edi+0x14]; cmp dword [ecx], 0; [ebp-0x1c] = ecx; je 0x42adf7
                  if (this.field_0x14 !== 0) {
                    const eax_78b = ebx.getOwner(); // 0x42add2..0x42add6: ecx = ebx; call [vt+0x78]
                    // 0x42add9..0x42ade1: push eax; ecx = [[ebp-0x1c]]; call [vt+0xe0] (ret 4)
                    // 0x42ade7..0x42adea: cmp eax, 1; je 0x42ae0a
                    if (this.field_0x14.getRelation(eax_78b) === 1) {
                      break L_ae0a;
                    }
                    // 0x42adec..0x42adf5: ecx = ebx; call [vt+0x78]; test eax, eax; je 0x42ae0a
                    if (!ebx.getOwner()) {
                      break L_ae0a;
                    }
                  }
                  // ---- 0x42adf7 ----
                  if (this.field_0x14 !== 0) { // 0x42adf7..0x42adfd: ecx = [ebp-0x1c]; cmp dword [ecx], 0; jne 0x42ae60
                    break L_ae60;
                  }
                  // 0x42adff..0x42ae08: ecx = ebx; call [vt+0x78]; test eax, eax; je 0x42ae60
                  if (!ebx.getOwner()) {
                    break L_ae60;
                  }
                }
                // ---- 0x42ae0a ----
                // [ebp-0x60]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
                const var_60 = localRef(0);
                // 0x42ae0a..0x42ae13: push ebx; lea ecx,[ebp-0x60]; push ecx; ecx = edi; call [vt+0x100] (ret 8)
                const eax_100b = this.getDistanceTo(var_60, ebx);
                const var_64 = eax_100b.get(); // 0x42ae19..0x42ae1b: fld dword [eax]; fstp dword [ebp-0x64] (exact)
                // 0x42ae1e..0x42ae2a: ecx = ebx; call [vt+0x11c]; test eax, eax; je 0x42ae47
                if (ebx.isUnderAttack()) {
                  // 0x42ae2c..0x42ae34: fld dword [ebp-0x64]; fcomp dword [ebp-0x7c]; fnstsw ax; sahf
                  const sw_2 = fcomSW(fromDouble(var_64), fromDouble(var_7c));
                  // 0x42ae35: jae 0x42ae60; 0x42ae37: jp 0x42ae60
                  if ((sw_2 & 0x100) !== 0 && (sw_2 & 0x400) === 0) {
                    var_88 = ebx;           // 0x42ae39: mov [ebp-0x88], ebx
                    var_7c = var_64;        // 0x42ae3f..0x42ae42: fld dword [ebp-0x64]; fstp dword [ebp-0x7c] (exact)
                  }
                  // 0x42ae45: jmp 0x42ae60
                } else {
                  // ---- 0x42ae47 ----
                  // 0x42ae47..0x42ae4f: fld dword [ebp-0x64]; fcomp dword [ebp-0x80]; fnstsw ax; sahf
                  const sw_3 = fcomSW(fromDouble(var_64), fromDouble(var_80));
                  // 0x42ae50: jae 0x42ae60; 0x42ae52: jp 0x42ae60
                  if ((sw_3 & 0x100) !== 0 && (sw_3 & 0x400) === 0) {
                    var_8c = ebx;           // 0x42ae54: mov [ebp-0x8c], ebx
                    var_80 = var_64;        // 0x42ae5a..0x42ae5d: fld dword [ebp-0x64]; fstp dword [ebp-0x80] (exact)
                  }
                }
              }
              // ---- 0x42ae60 ----
              var_8e = ((var_8e + 1) << 16) >> 16; // 0x42ae60: inc word [ebp-0x8e]
              // 0x42ae67..0x42ae79: eax = movsx word [[ebp-0x50]] (y); add eax, [ebp-0x3c]; movsx ecx, word [ebp-0x8e];
              // cmp eax, ecx; jge 0x42ac5f (signed)
            } while (((hi16s(this.field_0x2c) + var_3c) | 0) >= var_8e);
          }
          // ---- 0x42ae7f ----
          var_90 = ((var_90 + 1) << 16) >> 16; // 0x42ae7f: inc word [ebp-0x90]
          // 0x42ae86..0x42ae98: eax = movsx word [[ebp-0x30]] (x); add eax, [ebp-0x34]; movsx ecx, word [ebp-0x90];
          // cmp eax, ecx; jge 0x42ac08 (signed)
        } while (((lo16s(this.field_0x2c) + var_34) | 0) >= var_90);
      }
      // ---- 0x42ae9e ----
      // 0x42ae9e..0x42aea6: fld dword [ebp-0x80]; fcomp dword [ebp-0x7c]; fnstsw ax; sahf
      const sw_4 = fcomSW(fromDouble(var_80), fromDouble(var_7c));
      let esi: any;
      // 0x42aea7: jae 0x42aeb3; 0x42aea9: jp 0x42aeb3
      if ((sw_4 & 0x100) !== 0 && (sw_4 & 0x400) === 0) {
        esi = var_8c;                       // 0x42aeab: mov esi, [ebp-0x8c]; 0x42aeb1: jmp 0x42aeb9
      } else {
        esi = var_88;                       // 0x42aeb3: mov esi, [ebp-0x88]
      }
      // ---- 0x42aeb9 ----
      // 0x42aeb9..0x42aec2: ecx = edi; call [vt+0x54]; test eax, eax; je 0x42b2f4
      if (!this.isAlive()) {
        return 0;                           // 0x42b2f4: ret (eax = 0, the tested value)
      }
      const ecx_b8 = this.field_0xb8;        // 0x42aec8: mov ecx, [edi+0xb8]
      if (ecx_b8) {                         // 0x42aece..0x42aed0: test ecx, ecx; je 0x42aee5
        // 0x42aed2..0x42aed9: call [vt+0x54]; test eax, eax; jne 0x42aee5
        if (!ecx_b8.isAlive()) {
          this.field_0xb8 = 0;               // 0x42aedb: mov dword [edi+0xb8], 0 (NULL)
        }
      }
      // ---- 0x42aee5 ---- [ebp-0x14] = &edi+0xa8
      const edx_a8 = this.field_0xa8;        // 0x42aee5..0x42aeeb: lea ecx,[edi+0xa8]; mov edx, [ecx]
      L_b181: {
        if (!edx_a8) {                      // 0x42aeed..0x42aef2: test edx, edx; je 0x42b181
          break L_b181;
        }
        // 0x42aef8..0x42af2b: four calls of [field_0xa8]->vt[0x50]() compared (al) with 0x17, 0x22, 0x27, 0x28;
        // none matches -> jne 0x42b181
        let match: any = (edx_a8.getFactoryId() & 0xff) === 0x17;    // 0x42aef8..0x42af01
        if (!match) {
          match = (this.field_0xa8.getFactoryId() & 0xff) === 0x22; // 0x42af03..0x42af0f
        }
        if (!match) {
          match = (this.field_0xa8.getFactoryId() & 0xff) === 0x27; // 0x42af11..0x42af1d
        }
        if (!match) {
          match = (this.field_0xa8.getFactoryId() & 0xff) === 0x28; // 0x42af1f..0x42af2b
        }
        if (!match) {
          break L_b181;
        }
        // ---- 0x42af31 ----
        this.field_0xc8 = 0;                 // 0x42af31: mov word [edi+0xc8], 0
        // 0x42af3a..0x42af47: ecx = [[ebp-0x14]]; call [vt+0x90]; mov ebx, eax
        const ebx_m = this.field_0xa8.getActionMode();
        if (ugt(ebx_m, 4)) {                // 0x42af49..0x42af4c: cmp ebx, 4; ja 0x42b181 (unsigned)
          break L_b181;
        }
        // 0x42af52: jmp dword [4*ebx + 0x4845f0]; table = [0x42af59, 0x42af70, 0x42afc4, 0x42b014, 0x42b0ed]
        switch (ebx_m) {
          case 0: {
            // ---- 0x42af59 ----
            // 0x42af59..0x42af63: ecx = edi; call [vt+0x1b0]; mov [edi+0xc0], eax
            const eax_1b0 = this.getDefaultOrderMode();
            this.field_0xc0 = eax_1b0 | 0;
            return eax_1b0;                 // 0x42af69..0x42af6f: ret
          }
          case 1: {
            // ---- 0x42af70 ----
            // 0x42af70..0x42af82: push [edi+0xb8]; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; je 0x42b2f4
            if (!this.isTargetInRange(this.field_0xb8)) {
              return 0;                     // 0x42b2f4: ret (eax = 0)
            }
            this.field_0xc4 = 0;             // 0x42af88: mov dword [edi+0xc4], 0
            this.field_0xc0 = this.getDefaultOrderMode() | 0; // 0x42af92..0x42af9c: call [vt+0x1b0]; mov [edi+0xc0], eax
            this.field_0xa8.cancelCommand(); // 0x42afa2..0x42afaa: ecx = [edi+0xa8]; call [vt+0x7c]
            // 0x42afad..0x42afb7: push [edi+0xb8]; ecx = edi; call [vt+0x104] (ret 4)
            return this.attack(this.field_0xb8); // 0x42afbd..0x42afc3: ret
          }
          case 2: {
            // ---- 0x42afc4 ----
            if (!esi) {                     // 0x42afc4..0x42afc6: test esi, esi; je 0x42b2f4
              return ebx_m;                 // 0x42b2f4: ret (eax still holds the vt+0x90 result, 2)
            }
            // 0x42afcc..0x42afd9: push esi; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; je 0x42b2f4
            if (!this.isTargetInRange(esi)) {
              return 0;                     // 0x42b2f4: ret (eax = 0)
            }
            this.field_0xc4 = 1;             // 0x42afdf: mov dword [edi+0xc4], 1
            this.field_0xc0 = this.getDefaultOrderMode() | 0; // 0x42afe9..0x42aff3: call [vt+0x1b0]; mov [edi+0xc0], eax
            this.field_0xa8.cancelCommand(); // 0x42aff9..0x42b001: ecx = [edi+0xa8]; call [vt+0x7c]
            // 0x42b004..0x42b009: push esi; ecx = edi; call [vt+0x104] (ret 4); 0x42b00f: jmp 0x42b2f4
            return this.attack(esi);
          }
          case 3: {
            // ---- 0x42b014 ----
            L_b0b7: {
              const ecx_3 = this.field_0xb8; // 0x42b014: mov ecx, [edi+0xb8]
              if (ecx_3) {                  // 0x42b01a..0x42b01c: test ecx, ecx; je 0x42b03e
                // 0x42b01e..0x42b028: call [vt+0x94]; test eax, eax; je 0x42b03e
                if (ecx_3.isMobileObject()) {
                  // 0x42b02a..0x42b03c: push [edi+0xb8]; ecx = edi; call [vt+0x118]; test eax, eax; jne 0x42b0b7
                  if (this.isTargetInRange(this.field_0xb8)) {
                    break L_b0b7;
                  }
                }
              }
              // ---- 0x42b03e ----
              if (esi) {                    // 0x42b03e..0x42b040: test esi, esi; je 0x42b082
                // 0x42b042..0x42b04f: push esi; ecx = edi; call [vt+0x118]; test eax, eax; je 0x42b082
                if (this.isTargetInRange(esi)) {
                  this.field_0xc4 = 1;       // 0x42b051: mov dword [edi+0xc4], 1
                  this.field_0xc0 = 2;       // 0x42b05b: mov dword [edi+0xc0], 2
                  this.field_0xa8.cancelCommand(); // 0x42b065..0x42b06d: ecx = [edi+0xa8]; call [vt+0x7c]
                  // 0x42b070..0x42b075: push esi; ecx = edi; call [vt+0x104] (ret 4)
                  return this.attack(esi); // 0x42b07b..0x42b081: ret
                }
              }
              // ---- 0x42b082 ----
              const eax_b8 = this.field_0xb8; // 0x42b082: mov eax, [edi+0xb8]
              if (!eax_b8) {                // 0x42b088..0x42b08a: test eax, eax; je 0x42b2f4
                return 0;                   // 0x42b2f4: ret (eax = 0)
              }
              // 0x42b090..0x42b099: ecx = eax; call [vt+0x78]; test eax, eax; je 0x42b2f4
              if (!eax_b8.getOwner()) {
                return 0;                   // 0x42b2f4: ret (eax = 0)
              }
              // 0x42b09f..0x42b0b1: push [edi+0xb8]; ecx = edi; call [vt+0x118]; test eax, eax; je 0x42b2f4
              if (!this.isTargetInRange(this.field_0xb8)) {
                return 0;                   // 0x42b2f4: ret (eax = 0)
              }
            }
            // ---- 0x42b0b7 ----
            this.field_0xc4 = 1;             // 0x42b0b7: mov dword [edi+0xc4], 1
            this.field_0xc0 = 2;             // 0x42b0c1: mov dword [edi+0xc0], 2
            this.field_0xa8.cancelCommand(); // 0x42b0cb..0x42b0d3: ecx = [edi+0xa8]; call [vt+0x7c]
            // 0x42b0d6..0x42b0e0: push [edi+0xb8]; ecx = edi; call [vt+0x104] (ret 4)
            return this.attack(this.field_0xb8); // 0x42b0e6..0x42b0ec: ret
          }
          case 4: {
            // ---- 0x42b0ed ----
            if (esi) {                      // 0x42b0ed..0x42b0ef: test esi, esi; jne 0x42b2fb
              // ---- 0x42b2fb ----
              // 0x42b2fb..0x42b308: push esi; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; je 0x42b33b
              if (this.isTargetInRange(esi)) {
                this.field_0xc4 = 1;         // 0x42b30a: mov dword [edi+0xc4], 1
                this.field_0xc0 = 4;         // 0x42b314: mov dword [edi+0xc0], 4
                this.field_0xa8.cancelCommand(); // 0x42b31e..0x42b326: ecx = [edi+0xa8]; call [vt+0x7c]
                // 0x42b329..0x42b32e: push esi; ecx = edi; call [vt+0x104] (ret 4)
                return this.attack(esi); // 0x42b334..0x42b33a: ret
              }
              // ---- 0x42b33b ----
              this.field_0xc4 = 1;           // 0x42b33b: mov dword [edi+0xc4], 1
              this.field_0xc0 = 4;           // 0x42b345: mov dword [edi+0xc0], 4
              this.field_0xa8.cancelCommand(); // 0x42b34f..0x42b357: ecx = [edi+0xa8]; call [vt+0x7c]
              // 0x42b35a..0x42b35f: push esi; ecx = edi; call [vt+0x164] (ret 4)
              return this.issueAttackOrder(esi); // 0x42b365..0x42b36b: ret
            }
            if (var_84 === 0) {             // 0x42b0f5..0x42b0fc: cmp dword [ebp-0x84], 0; je 0x42b2f4
              return ebx_m;                 // 0x42b2f4: ret (eax still holds the vt+0x90 result, 4)
            }
            // 0x42b102..0x42b114: push [ebp-0x84]; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; je 0x42b14b
            if (this.isTargetInRange(var_84)) {
              this.field_0xc4 = 1;           // 0x42b116: mov dword [edi+0xc4], 1
              this.field_0xc0 = 4;           // 0x42b120: mov dword [edi+0xc0], 4
              // 0x42b12a..0x42b131: ecx = [[ebp-0x14]] (field_0xa8); call [vt+0x7c]
              this.field_0xa8.cancelCommand();
              // 0x42b134..0x42b13e: push [ebp-0x84]; ecx = edi; call [vt+0x104] (ret 4)
              return this.attack(var_84); // 0x42b144..0x42b14a: ret
            }
            // ---- 0x42b14b ----
            this.field_0xc4 = 1;             // 0x42b14b: mov dword [edi+0xc4], 1
            this.field_0xc0 = 4;             // 0x42b155: mov dword [edi+0xc0], 4
            this.field_0xa8.cancelCommand(); // 0x42b15f..0x42b167: ecx = [edi+0xa8]; call [vt+0x7c]
            // 0x42b16a..0x42b174: push [ebp-0x84]; ecx = edi; call [vt+0x164] (ret 4)
            return this.issueAttackOrder(var_84); // 0x42b17a..0x42b180: ret
          }
        }
      }
      // ---- 0x42b181 ---- [ebp-4] = &edi+0xb8
      const edx_b8 = this.field_0xb8;        // 0x42b181..0x42b187: lea ecx,[edi+0xb8]; mov edx, [ecx]
      if (edx_b8) {                         // 0x42b189..0x42b18e: test edx, edx; je 0x42b1e2
        // 0x42b190..0x42b19d: push edx; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; je 0x42b1c1
        if (this.isTargetInRange(edx_b8)) {
          // 0x42b19f..0x42b1a6: cmp dword [edi+0xc4], 0; je 0x42b37e
          // 0x42b1ac..0x42b1bb: ecx = [[ebp-4]]; call [vt+0x94]; test eax, eax; jne 0x42b37e
          if (this.field_0xc4 === 0 || this.field_0xb8.isMobileObject()) {
            // ---- 0x42b37e ----
            // 0x42b37e..0x42b388: push [edi+0xb8]; ecx = edi; call [vt+0x104] (ret 4)
            return this.attack(this.field_0xb8); // 0x42b38e..0x42b394: ret
          }
        }
        // ---- 0x42b1c1 ----
        // 0x42b1c1..0x42b1ce: ecx = edi; call [vt+0x18c] (unit type); cmp eax, 4; jne 0x42b1e2
        if (this.getUnitType() === 4) {
          this.field_0xb8 = 0;               // 0x42b1d0..0x42b1d3: ecx = [ebp-4]; mov dword [ecx], 0 (NULL)
          this.field_0xc8 = 0;               // 0x42b1d9: mov word [edi+0xc8], 0
        }
      }
      // ---- 0x42b1e2 ----
      if (esi) {                            // 0x42b1e2..0x42b1e4: test esi, esi; je 0x42b202
        // 0x42b1e6..0x42b1f3: push esi; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; je 0x42b202
        if (this.isTargetInRange(esi)) {
          if (this.field_0xc0 !== 3) {       // 0x42b1f5..0x42b1fc: cmp dword [edi+0xc0], 3; jne 0x42b36c
            // ---- 0x42b36c ----
            // 0x42b36c..0x42b371: push esi; ecx = edi; call [vt+0x104] (ret 4)
            return this.attack(esi); // 0x42b377..0x42b37d: ret
          }
        }
      }
      // ---- 0x42b202 ----
      const ecx_b8b = this.field_0xb8;       // 0x42b202: mov ecx, [edi+0xb8]
      if (ecx_b8b) {                        // 0x42b208..0x42b20a: test ecx, ecx; je 0x42b22d
        // 0x42b20c..0x42b213: call [vt+0x78]; test eax, eax; je 0x42b22d
        if (ecx_b8b.getOwner()) {
          // 0x42b215..0x42b227: push [edi+0xb8]; ecx = edi; call [vt+0x118] (ret 4); test eax, eax; jne 0x42b37e
          if (this.isTargetInRange(this.field_0xb8)) {
            // ---- 0x42b37e ----
            // 0x42b37e..0x42b388: push [edi+0xb8]; ecx = edi; call [vt+0x104] (ret 4)
            return this.attack(this.field_0xb8); // 0x42b38e..0x42b394: ret
          }
        }
      }
      // ---- 0x42b22d ----
      this.field_0xc8 = 0;                   // 0x42b22d: mov word [edi+0xc8], 0
      L_b2ca: {
        if (!esi) {                         // 0x42b236..0x42b238: test esi, esi; je 0x42b2ca
          break L_b2ca;
        }
        const ecx_c0 = this.field_0xc0;      // 0x42b23e: mov ecx, [edi+0xc0]
        let attack: any = ecx_c0 === 2;          // 0x42b244..0x42b247: cmp ecx, 2; je 0x42b395
        if (!attack) {
          attack = ecx_c0 === 4;            // 0x42b24d..0x42b250: cmp ecx, 4; je 0x42b395
        }
        if (!attack && ecx_c0 === 1) {      // 0x42b256..0x42b259: cmp ecx, 1; jne 0x42b27d
          // [ebp-0x5c]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
          const var_5c = localRef(0);
          // 0x42b25b..0x42b264: push esi; lea ecx,[ebp-0x5c]; push ecx; ecx = edi; call [vt+0x100] (ret 8)
          const eax_100c = this.getDistanceTo(var_5c, esi);
          // 0x42b26a..0x42b274: fld dword [eax]; fcomp dword [0x4845ec] (5.0f); fnstsw ax; sahf
          const sw_5 = fcomSW(fromDouble(eax_100c.get()), fromDouble(ro_f32(0x4845ec)));
          // 0x42b275: jp 0x42b27d (C2 set); 0x42b277: jbe 0x42b395 (C0 or C3 set)
          if ((sw_5 & 0x400) === 0 && (sw_5 & 0x4100) !== 0) {
            attack = true;
          }
        }
        if (!attack) {
          // ---- 0x42b27d ----
          // 0x42b27d..0x42b284: cmp dword [edi+0xb0], 3; jne 0x42b2ca
          if (this.field_0xb0 !== 3) {
            break L_b2ca;
          }
          // 0x42b286..0x42b293: ecx = esi; call [vt+0x0]; ecx = 5; cmp eax, ecx; jne 0x42b2ca
          if (esi.getKind() !== 5) {
            break L_b2ca;
          }
          // 0x42b295..0x42b2a6: ecx = esi; call [vt+0x18c]; ecx = 5; cmp eax, ecx; jne 0x42b2ca
          if (esi.getUnitType() !== 5) {
            break L_b2ca;
          }
          // [ebp-0x58]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
          const var_58 = localRef(0);
          // 0x42b2a8..0x42b2b1: push esi; lea ecx,[ebp-0x58]; push ecx; ecx = edi; call [vt+0x100] (ret 8)
          const eax_100d = this.getDistanceTo(var_58, esi);
          // 0x42b2b7..0x42b2c1: fld dword [eax]; fcomp dword [0x4845ec] (5.0f); fnstsw ax; sahf
          const sw_6 = fcomSW(fromDouble(eax_100d.get()), fromDouble(ro_f32(0x4845ec)));
          // 0x42b2c2: jp 0x42b2ca (C2 set); 0x42b2c4: jbe 0x42b395 (C0 or C3 set)
          if (!((sw_6 & 0x400) === 0 && (sw_6 & 0x4100) !== 0)) {
            break L_b2ca;
          }
        }
        // ---- 0x42b395 ----
        // 0x42b395..0x42b39a: push esi; ecx = edi; call [vt+0x164] (ret 4)
        return this.issueAttackOrder(esi); // 0x42b3a0..0x42b3a6: ret
      }
      // ---- 0x42b2ca ----
      // 0x42b2ca..0x42b2d1: cmp dword [ebp-0x88], 0; je 0x42b2e0
      // 0x42b2d3..0x42b2da: cmp dword [edi+0xc0], 1; je 0x42b3a7
      if (var_88 !== 0 && this.field_0xc0 === 1) {
        // ---- 0x42b3a7 ----
        // 0x42b3a7..0x42b3b1: push [ebp-0x88]; ecx = edi; call [vt+0x164] (ret 4)
        return this.issueAttackOrder(var_88); // 0x42b3b7..0x42b3bd: ret
      }
      // ---- 0x42b2e0 ----
      const eax_15c = this.moveOffCrowdedCell(); // 0x42b2e0..0x42b2e4: ecx = edi; call [vt+0x15c] (nothing pushed)
      this.field_0xbc = 0;                   // 0x42b2ea: mov dword [edi+0xbc], 0
      return eax_15c;                       // 0x42b2f4..0x42b2fa: ret (eax = vt+0x15c result)
    }

    // Port of sub_42b3c0 — PseudoC-result/sub_42b3c0.c; ghidra fcn.0042b3c0.c; disasm 0x42b3c0
    // vtable slot +0x19c; thiscall (this, s0 unread), ret 4. Returns 1/0 (timer check on field_0xd0 / field_0xd4).
    /** 1 unless disguised (killer: unless fired recently); observer is unused. */
    isVisibleTo(observer: any): any {
      if (this.field_0xb0 === 9) {             // 0x42b3c9..0x42b3d0: cmp dword [ebx+0xb0], 9; jne 0x42b424
        const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14] stack CPtr (decision X2 / X3)
        const var_18 = zeroInit({}, 'CPtr');  // [ebp-0x18] stack CPtr
        const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr
        // 0x42b3d2..0x42b3d9: lea eax,[ebp-0x14]; push eax; ecx = [ebx+8]; call sub_43c150 (ret 4)
        // 0x42b3de: push dword [eax] — stays on the stack as sub_429b50's 2nd arg (_abi.md §8, 0x42b40c)
        const s1_a = this.field_0x8.copyGameTimeTo(var_14).field_0x0;
        const eax_1 = getBaseTimeInterval();           // 0x42b3e0: call sub_416790 (cdecl, no args)
        // 0x42b3e5..0x42b3ec: imul eax, eax, 0x1e; push eax; lea ecx,[ebp-0x18]; call sub_402cb0 (ret 4)
        // 0x42b3f1: push dword [eax]; 0x42b3f3: push dword [ebx+0xd0]
        const s1_b = var_18.setValue(Math.imul(eax_1, 0x1e)).field_0x0;
        const eax_2 = addGameTime(this.field_0xd0.field_0x0, s1_b);   // 0x42b3f9..0x42b3fe: call sub_402d20; add esp, 8
        // 0x42b401..0x42b405: push eax; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); 0x42b40a: push dword [eax]
        const s0_c = var_10.setValue(eax_2).field_0x0;
        const eax_3 = isUnsignedGreater(s0_c, s1_a); // 0x42b40c..0x42b411: call sub_429b50; add esp, 8
        if (eax_3 === 0) {                    // 0x42b414..0x42b416: test eax, eax; je 0x42b487
          return 0;                           // 0x42b487: xor eax, eax; ret 4
        }
        return 1;                             // 0x42b418: mov eax, 1; ret 4
      }
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr
      // 0x42b424..0x42b432: lea eax,[ebp-0xc]; push eax; ecx = [ebx+8]; call sub_43c150; ecx = eax; call sub_403430
      const eax_4 = this.field_0x8.copyGameTimeTo(var_c).getValue();   // 0x42b437: push eax
      const eax_5 = getBaseTimeInterval();             // 0x42b438: call sub_416790
      // 0x42b43d..0x42b440: imul ecx, eax, 0x3c; add ecx, [ebx+0xd4]
      const ecx_1 = (Math.imul(eax_5, 0x3c) + this.field_0xd4) | 0;
      if ((eax_4 | 0) >= ecx_1) {             // 0x42b446..0x42b449: pop eax; cmp eax, ecx; jge 0x42b418 (signed)
        return 1;                             // 0x42b418: mov eax, 1; ret 4
      }
      const eax_6 = getBaseTimeInterval();             // 0x42b44b: call sub_416790
      // 0x42b450..0x42b457: imul eax, eax, 0x1e; push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4)
      // 0x42b45c: push dword [eax]; 0x42b45e: push dword [ebx+0xd0]
      const s1_d = var_8.setValue(Math.imul(eax_6, 0x1e)).field_0x0;
      const eax_7 = addGameTime(this.field_0xd0.field_0x0, s1_d);   // 0x42b464..0x42b469: call sub_402d20; add esp, 8
      // 0x42b46c: push eax; 0x42b46d..0x42b47b: lea ecx,[ebp-4]; push ecx; ecx = [ebx+8]; call sub_43c150;
      // ecx = eax; call sub_403430; 0x42b480: mov ecx, eax
      const ecx_2 = this.field_0x8.copyGameTimeTo(var_4).getValue();
      if (uge(eax_7, ecx_2)) {                // 0x42b482..0x42b485: pop eax; cmp eax, ecx; jae 0x42b418 (unsigned)
        return 1;                             // 0x42b418: mov eax, 1; ret 4
      }
      return 0;                               // 0x42b487: xor eax, eax; ret 4
    }

    // Port of sub_42b490 — PseudoC-result/sub_42b490.c; ghidra fcn.0042b490.c; disasm 0x42b490
    // vtable slot +0x160; thiscall (this, s0 = map object), ret 4. Iterates s0's object list (s0->vt[0x88]) and
    // returns 0 if any other object o (o != this) has o->vt[0xa0]() == 0 and o->vt[0x54]() != 0, else 1.
    /** Returns 1 unless another live idle unit (no current command) stands in the cell. */
    isCellFreeOfIdleUnits(cell: any): any {
      let edi: any = 1;                            // 0x42b49a: mov edi, 1
      // 0x42b49f: push 0; 0x42b4a1: push 4 — not consumed by vt[0x88] (pops nothing); they are the arguments of the
      // iterator call at 0x42b4b4 (_abi.md §8 sim: sub_42b490 0x42b4b4)
      // 0x42b4a3..0x42b4a8: ecx = [ebp+8]; call [vt+0x88]; 0x42b4ae: mov esi, eax
      const esi = cell.getOccupantList();
      let ebx: any = esi.seek(4, 0);   // 0x42b4b0..0x42b4b6: ecx = esi; call [edx]; mov ebx, eax
      if (ebx === 0) {                        // 0x42b4b8..0x42b4ba: test ebx, ebx; jne 0x42b4c7
        return edi;                           // 0x42b4bc: mov eax, edi; ret 4
      }
      do {
        if (ebx !== this) {                  // 0x42b4c7..0x42b4ca: cmp ebx, [ebp-4]; je 0x42b4e7
          // 0x42b4cc..0x42b4d8: ecx = ebx; call [vt+0xa0]; test eax, eax; jne 0x42b4e7
          if (ebx.getCurrentCommand() === 0) {
            // 0x42b4da..0x42b4e3: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x42b4e7
            if (ebx.isAlive() !== 0) {
              edi = 0;                        // 0x42b4e5: xor edi, edi
            }
          }
        }
        ebx = esi.seek(5, 0);     // 0x42b4e7..0x42b4f1: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      } while (ebx !== 0);                    // 0x42b4f3..0x42b4f5: test ebx, ebx; jne 0x42b4c7
      return edi;                             // 0x42b4f7: jmp 0x42b4bc; mov eax, edi; ret 4
    }

    // Port of sub_42b500 — PseudoC-result/sub_42b500.c; ghidra fcn.0042b500.c; disasm 0x42b500
    // vtable slot +0x15c; fastcall (this), plain ret. If idle (field_0xa8 == 0) and standing in a host that is not a
    // car and is blocked (vt[0x160](host) == 0), tries the 4 neighbouring cells starting at a random direction and
    // calls this->vt[0x140](dir, 0) for the first suitable one. Returns the last eax (see the per-path comments).
    /** If idle in a cell shared with idle units, step to a free adjacent cell. */
    moveOffCrowdedCell(): any {
      let eax: any = this;                       // 0x42b50c: mov eax, [ebp-0x40]
      if (eax.field_0xa8 !== 0) {             // 0x42b50f..0x42b516: cmp dword [eax+0xa8], 0; jne 0x42b6e4
        return eax;                           // 0x42b6e4..0x42b6ea: ret (eax = this)
      }
      const ecx_h = eax.field_0x28;           // 0x42b51c: mov ecx, [eax+0x28]
      if (ecx_h === 0) {                      // 0x42b51f..0x42b521: test ecx, ecx; je 0x42b6e4
        return eax;                           // 0x42b6e4: ret (eax = this)
      }
      eax = ecx_h.getKind();         // 0x42b527..0x42b529: mov edx, [ecx]; call [edx]
      if (eax === 5) {                        // 0x42b52b..0x42b52e: cmp eax, 5; je 0x42b6e4
        return eax;                           // 0x42b6e4: ret (eax = 5)
      }
      // 0x42b534..0x42b53e: push [this+0x28]; ecx = this; call [vt+0x160]
      eax = this.isCellFreeOfIdleUnits(this.field_0x28);
      if (eax !== 0) {                        // 0x42b544..0x42b546: test eax, eax; jne 0x42b6e4
        return eax;                           // 0x42b6e4: ret
      }
      // 0x42b54c..0x42b554: push 4; ecx = [this+8] (not read by the callee); call sub_43b187 (ret 4)
      const ax_r = randomBelow(4);
      const var_3c = lo16s(ax_r);             // 0x42b559: mov word [ebp-0x3c], ax
      // [ebp-0x38..ebp-0x29]: 16-byte local block filled from read-only image dwords:
      // 0x42b55d..0x42b56c: [ebp-0x38] = [0x484604] (0x00010000), [ebp-0x34] = [0x484608] (0xffff0000)
      // 0x42b56f..0x42b57e: [ebp-0x30] = [0x48460c] (0x0000ffff), [ebp-0x2c] = [0x484610] (0x00000001)
      // As words: [ebp-0x38 + 2k] = dy[k] = (0, 1, 0, -1); [ebp-0x30 + 2k] = dx[k] = (-1, 0, 1, 0).
      const var_38 = new Uint8Array(16);
      wr32(var_38, 0, ro_u32(0x484604));
      wr32(var_38, 4, ro_u32(0x484608));
      wr32(var_38, 8, ro_u32(0x48460c));
      wr32(var_38, 12, ro_u32(0x484610));
      let si: any = 0;                             // 0x42b581: xor esi, esi
      let ebx: any = 0;                            // ebx: remainder (direction index), set in the loop
      let found: any = false;                      // true: jump to 0x42b6c4
      const var_20 = var_3c;                  // 0x42b583..0x42b586: movsx ecx, ax; mov [ebp-0x20], ecx
      // 0x42b589..0x42b5a1: [ebp-0x1c] = this+0x2c, [ebp-0x18] = this+0x2e, [ebp-0x14] = this+8 (local pointers)
      do {
        const cx_x = lo16s(this.field_0x2c);   // 0x42b5a4..0x42b5a7: ecx = [ebp-0x1c]; mov cx, word [ecx] (G1 x)
        eax = (si + var_20) | 0;              // 0x42b5aa..0x42b5ad: movsx eax, si; add eax, [ebp-0x20]
        // 0x42b5b0: mov edi, 4 (edi = 4 also serves as the loop bound below)
        ebx = (eax % 4) | 0;                  // 0x42b5b5..0x42b5b8: cdq; idiv edi; mov ebx, edx (signed remainder)
        const k = (ebx << 16) >> 16;          // 0x42b5ba..0x42b5bc: mov edx, ebx; movsx edx, dx
        // k is always 0..3: sub_43b187(4) (0x42b54c..0x42b554) returns rand() % 4 with rand = sub_46afb4 in 0..0x7fff, so var_20 is
        // 0..3; si runs 0..3 (0x42b62b jb), so eax = si + var_20 >= 0 and the idiv remainder is 0..3.
        // 0x42b5bf: add ecx, dword [ebp+2*edx-0x30]; 0x42b5c3: mov word [ebp-0x28], cx — only the low 16 bits are
        // stored, so the dword read contributes its low word dx[k] (X1 narrow read)
        const var_28_x = ((cx_x + rd16s(var_38, 8 + 2 * k)) << 16) >> 16;
        const cx_y = hi16s(this.field_0x2c);   // 0x42b5c7..0x42b5ca: ecx = [ebp-0x18]; mov cx, word [ecx] (G1 y)
        // 0x42b5cd..0x42b5d4: movsx edx, bx; add ecx, dword [ebp+2*edx-0x38]; mov word [ebp-0x26], cx
        const var_28_y = ((cx_y + rd16s(var_38, 2 * k)) << 16) >> 16;
        const var_28 = pack16(var_28_x, var_28_y);
        // 0x42b5d8..0x42b5e0: push dword [ebp-0x28]; ecx = [[ebp-0x14]] (world); call sub_43bfb0 (ret 4)
        eax = this.field_0x8.isCellInMapBounds(var_28);
        if (eax !== 0) {                      // 0x42b5e5..0x42b5e7: test eax, eax; je 0x42b629
          // 0x42b5e9..0x42b5f1: push dword [ebp-0x28]; ecx = world; call sub_43ab00 (ret 4)
          const eax_c = this.field_0x8.getCellObjectId(var_28);
          // 0x42b5f6..0x42b5fe: push eax; ecx = world; call [vt+4]; 0x42b601: mov [ebp-0x24], eax
          const w_1 = this.field_0x8;
          const var_24 = w_1.getObjectById(eax_c);
          eax = var_24.getStructureKind(); // 0x42b604..0x42b608: ecx = eax; call [vt+0x158]
          if (eax === 1) {                    // 0x42b60e..0x42b611: cmp eax, 1; jne 0x42b629
            // 0x42b613..0x42b61b: push [ebp-0x24]; ecx = this; call [vt+0x160]
            eax = this.isCellFreeOfIdleUnits(var_24);
            if (eax !== 0) {                  // 0x42b621..0x42b623: test eax, eax; jne 0x42b6c4
              found = true;
              break;
            }
          }
        }
        si = (si + 1) & 0xffff;               // 0x42b629: inc si
      } while (ult(si, 4));                   // 0x42b62b..0x42b62e: cmp si, di (di = 4); jb 0x42b5a4 (unsigned)
      if (!found) {
        si = 0;                               // 0x42b634: xor esi, esi
        const var_10 = var_3c;                // 0x42b636..0x42b63a: movsx eax, word [ebp-0x3c]; mov [ebp-0x10], eax
        // 0x42b63d..0x42b655: [ebp-0xc] = this+0x2c, [ebp-8] = this+0x2e, [ebp-4] = this+8 (local pointers)
        do {
          const cx_x = lo16s(this.field_0x2c);   // 0x42b658..0x42b65b: ecx = [ebp-0xc]; mov cx, word [ecx]
          eax = (si + var_10) | 0;            // 0x42b65e..0x42b661: movsx eax, si; add eax, [ebp-0x10]
          ebx = (eax % 4) | 0;                // 0x42b664..0x42b66c: mov edi, 4; cdq; idiv edi; mov ebx, edx
          const k = (ebx << 16) >> 16;        // 0x42b66e..0x42b670: mov edx, ebx; movsx edx, dx
          // 0x42b673..0x42b677: add ecx, dword [ebp+2*edx-0x30]; mov word [ebp-0x28], cx (low word only, X1)
          const var_28_x = ((cx_x + rd16s(var_38, 8 + 2 * k)) << 16) >> 16;
          const cx_y = hi16s(this.field_0x2c);   // 0x42b67b..0x42b67e: ecx = [ebp-8]; mov cx, word [ecx]
          // 0x42b681..0x42b688: movsx edx, bx; add ecx, dword [ebp+2*edx-0x38]; mov word [ebp-0x26], cx
          const var_28_y = ((cx_y + rd16s(var_38, 2 * k)) << 16) >> 16;
          const var_28 = pack16(var_28_x, var_28_y);
          // 0x42b68c..0x42b694: push dword [ebp-0x28]; ecx = [[ebp-4]] (world); call sub_43bfb0 (ret 4)
          eax = this.field_0x8.isCellInMapBounds(var_28);
          if (eax !== 0) {                    // 0x42b699..0x42b69b: test eax, eax; je 0x42b6d9
            // 0x42b69d..0x42b6a5: push dword [ebp-0x28]; ecx = world; call sub_43ab00 (ret 4)
            const eax_c = this.field_0x8.getCellObjectId(var_28);
            // 0x42b6aa..0x42b6b2: push eax; ecx = world; call [vt+4]
            const w_2 = this.field_0x8;
            const cell = w_2.getObjectById(eax_c);
            eax = cell.getStructureKind();   // 0x42b6b5..0x42b6b9: ecx = eax; call [vt+0x158]
            if (eax === 1) {                  // 0x42b6bf..0x42b6c2: cmp eax, 1; jne 0x42b6d9
              found = true;                   // falls through to 0x42b6c4
              break;
            }
          }
          si = (si + 1) & 0xffff;             // 0x42b6d9: inc si
        } while (ult(si, 4));                 // 0x42b6db..0x42b6de: cmp si, di (di = 4); jb 0x42b658 (unsigned)
        if (!found) {
          return eax;                         // 0x42b6e4..0x42b6ea: ret (eax = last sub_43bfb0 / vt[0x158] result)
        }
      }
      // 0x42b6c4..0x42b6cc: push 0; push ebx; ecx = [ebp-0x40]; call [vt+0x140]
      return this.stepInDirection(ebx, 0);   // 0x42b6d2..0x42b6d8: ret (eax = its result)
    }

    // Port of sub_42b6f0 — PseudoC-result/sub_42b6f0.c; ghidra fcn.0042b6f0.c; disasm 0x42b6f0
    // vtable slot +0x168; thiscall (this, s0 = map object), ret 4. Returns 1 if any object o != this in s0's object
    // list has o->vt[0x11c]() != 0, else 0.
    /** Returns 1 if another object in the cell is in combat (vt11c). */
    isCombatInCell(cell: any): any {
      // 0x42b6f8: push 0; 0x42b6fa: push 4 — arguments of the iterator call at 0x42b70d (vt[0x88] pops nothing;
      // _abi.md §8 sim: sub_42b6f0 0x42b70d)
      // 0x42b6fc..0x42b701: ecx = [ebp+8]; call [vt+0x88]; 0x42b707: mov esi, eax
      const esi = cell.getOccupantList();
      let ebx: any = esi.seek(4, 0);   // 0x42b709..0x42b70f: ecx = esi; call [edx]; mov ebx, eax
      if (ebx === 0) {                        // 0x42b711..0x42b713: test ebx, ebx; jne 0x42b71e
        return 0;                             // 0x42b715: xor eax, eax; ret 4
      }
      do {
        if (ebx !== this) {                    // 0x42b71e..0x42b720: cmp ebx, edi; je 0x42b73c
          // 0x42b722..0x42b72e: ecx = ebx; call [vt+0x11c]; test eax, eax; je 0x42b73c
          if (ebx.isUnderAttack() !== 0) {
            return 1;                         // 0x42b730: mov eax, 1; ret 4
          }
        }
        ebx = esi.seek(5, 0);     // 0x42b73c..0x42b746: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      } while (ebx !== 0);                    // 0x42b748..0x42b74a: test ebx, ebx; jne 0x42b71e
      return 0;                               // 0x42b74c: jmp 0x42b715; xor eax, eax; ret 4
    }

    // Port of sub_42b750 — PseudoC-result/sub_42b750.c; ghidra fcn.0042b750.c; disasm 0x42b750
    // vtable slot +0x118 (can see / reach target); thiscall (this, s0 = target), ret 4. Returns 1 if the target lies
    // inside the vision buffer (field_0xe4, centred on field_0xe8/field_0xea, radius field_0xec), is within range
    // (float32 at 0x484044 + type*0x34) and target->vt[0x54]() != 0; else 0.
    isTargetInRange(target: any): any {
      const ecx_h = this.field_0x28;           // 0x42b75d: mov ecx, [esi+0x28]
      if (ecx_h.getKind() !== 5) {   // 0x42b760..0x42b767: call [edx]; cmp eax, 5; je 0x42b77e
        // 0x42b769..0x42b770: push [esi+0x28]; ecx = esi; call [vt+0x168]
        if (this.isCombatInCell(this.field_0x28) !== 0) {   // 0x42b776..0x42b778: test eax, eax; jne 0x42b870
          return 0;                           // 0x42b870: xor eax, eax; ret 4
        }
      }
      if (target === 0) {                        // 0x42b77e..0x42b780: test ebx, ebx; je 0x42b870
        return 0;
      }
      const var_c = target.getPosition();    // 0x42b786..0x42b78d: ecx = ebx; call [vt+0x60]; mov [ebp-0xc], eax
      this.getVisionRadius();                  // 0x42b790..0x42b794: ecx = esi; call [vt+0xe8] (result unused)
      // 0x42b79a..0x42b7ad: mov cx, word [ebp-0xc]; sub ecx, dword [esi+0xe8]; mov dx, word [esi+0xec]; add ecx, edx;
      // 0x42b7ad: mov word [ebp-8], cx — only the low 16 bits are kept, so the dword read is field_0xe8 (G4, X1)
      const var_8 = ((lo16s(var_c) - this.field_0xe8 + this.field_0xec) << 16) >> 16;
      // 0x42b7b1..0x42b7bd: mov cx, word [ebp-0xa]; sub ecx, dword [esi+0xea]; add ecx, edx (dx = field_0xec);
      // mov word [ebp-6], cx (low 16 bits only: field_0xea, G5, X1)
      const var_6 = ((hi16s(var_c) - this.field_0xea + this.field_0xec) << 16) >> 16;
      // 0x42b7c1..0x42b7ca: mov dx, word [ebp-8]; xor eax, eax; cmp dx, ax; js 0x42b870
      if (var_8 < 0) {
        return 0;
      }
      if (var_6 < 0) {                        // 0x42b7d0..0x42b7d3: cmp cx, ax; js 0x42b870
        return 0;
      }
      // 0x42b7d9..0x42b7e4: ecx = esi; call [vt+0x1ac]; cwde; lea ecx, [2*eax+1]
      const ecx_1 = (2 * lo16s(this.getMaxVisionRadius()) + 1) | 0;
      if (ecx_1 < var_8) {                    // 0x42b7eb..0x42b7f1: movsx edx, word [ebp-8]; cmp ecx, edx; jl 0x42b870
        return 0;
      }
      // 0x42b7f3..0x42b7fe: ecx = esi; call [vt+0x1ac]; cwde; lea ecx, [2*eax+1]
      const ecx_2 = (2 * lo16s(this.getMaxVisionRadius()) + 1) | 0;
      if (ecx_2 < var_6) {                    // 0x42b805..0x42b80b: movsx edx, word [ebp-6]; cmp ecx, edx; jl 0x42b870
        return 0;
      }
      // 0x42b80d..0x42b81f: movsx ecx, word [esi+0xec]; lea eax, [2*ecx+1]; movsx ecx, word [ebp-6]; imul ecx
      // 0x42b821..0x42b82b: add eax, [esi+0xe4]; movsx ecx, word [ebp-8]; cmp byte [eax+ecx], 0; je 0x42b870
      // UNVERIFIED: original reads past the end of the vision buffer field_0xe4 here. The bound checks use R = vt[0x1ac]()
      // (sub_42e420, max radius; the ctor sizes the buffer (2R+1)^2 at 0x42a336..0x42a356) and accept var_8/var_6 up to
      // 2R+1 inclusive (jl), while the row stride uses r = field_0xec (vt[0xe8] radius cached at 0x42ab96, r <= R), so idx
      // can reach (2r+2)(2R+1), past the buffer when r = R. Ported literally (§7b): the JS read yields undefined (nonzero).
      const idx = (Math.imul((2 * this.field_0xec + 1) | 0, var_6) + var_8) | 0;
      if (this.field_0xe4[idx] === 0) {
        return 0;
      }
      // [ebp-4]: float local written by the callee (slot +0x100 = sub_4387f6 stores through s0 and returns s0)
      const var_4 = localRef(0);
      // 0x42b831..0x42b83a: push ebx; lea ecx,[ebp-4]; push ecx; ecx = esi; call [vt+0x100]
      const eax_p = this.getDistanceTo(var_4, target);
      const st_a = fromDouble(eax_p.get());   // 0x42b840: fld dword [eax] (float32, exact)
      // 0x42b842..0x42b84b: ecx = [esi+0xb0]; imul ecx, ecx, 0x34; fld dword [ecx+0x484044] (read-only table)
      const st_b = fromDouble(ro_f32(0x484044 + Math.imul(this.field_0xb0, 0x34)));
      // 0x42b851..0x42b855: fcompp (st0 = st_b vs st1 = st_a); fnstsw ax; sahf
      const sw = fcomSW(st_b, st_a);
      if ((sw & 0x100) !== 0) {               // 0x42b856: jb 0x42b870 (CF = C0)
        return 0;
      }
      // 0x42b858..0x42b861: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x42b870
      if (target.isAlive() === 0) {
        return 0;
      }
      return 1;                               // 0x42b863: mov eax, 1; ret 4
    }

    // Port of sub_42b880 — PseudoC-result/sub_42b880.c; ghidra fcn.0042b880.c; disasm 0x42b880
    // vtable slot +0x180; thiscall (this, s0, s1), ret 8. Forwards to owner->vt[0x80](this, s0, s1) if there is an
    // owner; returns its eax, or 0 (the owner value) when field_0x14 is NULL.
    /** Forwards (this, a, b) to the owning player's slot +0x80 if owned. */
    notifyOwner(eventId: any, eventArg: any): any {
      const eax = this.field_0x14;             // 0x42b886: mov eax, [ebx+0x14]
      if (eax !== 0) {                        // 0x42b889..0x42b88b: test eax, eax; je 0x42b89e
        // 0x42b88d..0x42b898: push [ebp+0xc]; push [ebp+8]; push ebx; ecx = eax; call [vt+0x80]
        // UNVERIFIED: for a CPlayer/CAIPlayer owner, slot +0x80 (sub_430bd0) does not set eax, so the original returns
        // the owner's vtable address loaded at 0x42b896 (mov eax, [eax]); the JS callee returns undefined, passed through.
        return eax.onUnitNotify(this, eventId, eventArg);
      }
      return eax;                             // 0x42b89e..0x42b8a0: ret 8 (eax = 0)
    }

    // Port of sub_42b8a3 — PseudoC-result/sub_42b8a3.c; ghidra fcn.0042b8a3.c; disasm 0x42b8a3
    // vtable slot +0xfc (death); thiscall (this, s0 = killer or 0), ret 4. Plays the death sound, transfers the bounty
    // (field_0xa4) to the killer's owner with a message, schedules removal (world event 6) and detaches from the host.
    onDestroyed(killer: any): any {
      if (this.field_0xb0 === 3) {             // 0x42b8b4..0x42b8bb: cmp dword [esi+0xb0], 3; jne 0x42b8df
        if (killer !== 0) {                      // 0x42b8bd..0x42b8bf: test edi, edi; je 0x42b8df
          const eax_h = this.getHostObject();   // 0x42b8c1..0x42b8c5: ecx = esi; call [vt+0x12c]
          // 0x42b8cb..0x42b8d0: push eax; ecx = esi; call [vt+0x104]
          return this.attack(eax_h);   // 0x42b8d6..0x42b8dc: ret 4 (eax = its result)
        }
      }
      if (killer !== 0) {                        // 0x42b8df..0x42b8e1: test edi, edi; je 0x42b95c
        const ebx_h = this.getHostObject(); // 0x42b8e3..0x42b8ed: ecx = esi; call [vt+0x12c]; mov ebx, eax
        let visible: any = false;                  // true: reach 0x42b92e
        // 0x42b8ef..0x42b8fb: ecx = ebx; call [vt+0xdc]; test eax, eax; jne 0x42b92e
        if (ebx_h.isVisible() !== 0) {
          visible = true;
        } else if (killer.isVisible() !== 0) {   // 0x42b8fd..0x42b909: ecx = edi; call [vt+0xdc]; jne 0x42b92e
          visible = true;
        } else if (killer.getKind() === 5) {    // 0x42b90b..0x42b914: ecx = edi; call [edx]; cmp eax, 5; jne 0x42b95c
          const eax_kh = killer.getHostObject();    // 0x42b916..0x42b91a: ecx = edi; call [vt+0x12c]
          // 0x42b920..0x42b92c: ecx = eax; call [vt+0xdc]; test eax, eax; je 0x42b95c
          if (eax_kh.isVisible() !== 0) {
            visible = true;
          }
        }
        if (visible) {
          // 0x42b92e..0x42b939: ecx = [esi+8]; call sub_43c184; cmp eax, [esi+0x14]; jne 0x42b95c
          if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
            const ebx_t = this.field_0xb0;     // 0x42b93b: mov ebx, [esi+0xb0]
            // 0x42b941..0x42b946: cmp ebx, 0xc; ja 0x42b94d; jmp dword [4*ebx + 0x484614]
            let tgt: any = 0x42b94d;
            if (ule(ebx_t, 0xc)) {
              tgt = ro_u32(0x484614 + 4 * ebx_t);
            }
            switch (tgt) {
              case 0x42b94d: playGameSound(0xc4, 0); break;   // 0x42b94d..0x42b959: push 0; push 0xc4; call sub_408a92; add esp, 8
              case 0x42baca: playGameSound(0x7f, 0); break;   // 0x42baca..0x42bad6: push 0; push 0x7f; ...; jmp 0x42b95c
              case 0x42badb: playGameSound(0xa0, 0); break;   // 0x42badb..0x42baea: push 0; push 0xa0; ...
              case 0x42baef: playGameSound(0x94, 0); break;   // 0x42baef..0x42bafe: push 0; push 0x94; ...
              case 0x42bb03: playGameSound(0x73, 0); break;   // 0x42bb03..0x42bb0f: push 0; push 0x73; ...
              case 0x42bb14: playGameSound(0x5f, 0); break;   // 0x42bb14..0x42bb20: push 0; push 0x5f; ...
              case 0x42bb25: playGameSound(0xb8, 0); break;   // 0x42bb25..0x42bb34: push 0; push 0xb8; ...
              case 0x42bb39: playGameSound(0x6e, 0); break;   // 0x42bb39..0x42bb45: push 0; push 0x6e; ...
              case 0x42bb4a: playGameSound(0xac, 0); break;   // 0x42bb4a..0x42bb59: push 0; push 0xac; ...
              default: throw new Error('sub_42b8a3: unexpected jump-table target 0x' + tgt.toString(16));
            }
          }
        }
      }
      // 0x42b95c..0x42b965: lea ecx, [esi+0xa4]; cmp dword [ecx], 0; mov [ebp-4], ecx (local pointer to field_0xa4)
      if (this.field_0xa4 !== 0 && killer !== 0) {   // je 0x42ba6e; 0x42b96e..0x42b970: test edi, edi; je 0x42ba6e
        // 0x42b976..0x42b97f: ecx = edi; call [vt+0x78]; test eax, eax; je 0x42ba6e
        if (killer.getOwner() !== 0) {
          // 0x42b985..0x42b988: ecx = [ebp-4]; push dword [ecx] (field_0xa4, read before the vt[0x78] call and
          // consumed by vt[0x68] below)
          const s0_a4 = this.field_0xa4;
          // 0x42b98a..0x42b991: ecx = edi; call [vt+0x78]; mov ebx, eax
          const ebx_p = killer.getOwner();
          ebx_p.addIncome(s0_a4);   // 0x42b993..0x42b997: ecx = ebx; call [vt+0x68] (ret 4)
          // 0x42b99a..0x42b9ad: ecx = edi; call [vt+0x78]; push eax; ecx = [esi+8]; call sub_43c184; ecx = eax;
          // pop eax; cmp eax, ecx; jne 0x42b9bb
          const eax_o = killer.getOwner();
          const ecx_l = this.field_0x8.getLocalPlayer();
          let toBb5e: any = false;
          if (eax_o === ecx_l) {
            if (this.field_0x14 !== 0) {       // 0x42b9b1..0x42b9b5: cmp dword [esi+0x14], 0; jne 0x42bb5e
              toBb5e = true;
            }
          }
          if (toBb5e) {
            // ---- 0x42bb5e ----
            const var_20c = new Uint8Array(0x100);   // [ebp-0x20c..ebp-0x10d] char[256] local
            // 0x42bb5e..0x42bb69: push dword [esi+0xa4]; call sub_408ad0; add esp, 4; 0x42bb6c: push eax
            const s3_m = formatNumberWithSpaces(this.field_0xa4);
            // 0x42bb6d..0x42bb72: ecx = [esi+0x14]; call [vt+0x74]; 0x42bb75: push eax
            const p14 = this.field_0x14;
            const s2_n = p14.getName();
            // 0x42bb76..0x42bb7f: push 0x10; push 0x1d; ecx = 0x4a0cc0; call sub_467000 (ret 8); 0x42bb84: push eax
            const s1_f = G.data_4a0cc0.getString(0x1d, 0x10);
            // 0x42bb85..0x42bb8c: lea ecx,[ebp-0x20c]; push ecx; call sub_46956c (sprintf; 4 slots pushed)
            sprintf(var_20c, s1_f, s2_n, s3_m);
            // 0x42bb91..0x42bb97: lea ecx,[ebp-0x20c]; push ecx; 0x42bb98..0x42bb9c: ecx = edi; call [vt+0x60]
            const eax_pos = killer.getPosition();
            // 0x42bb9f..0x42bba2: push eax; push 0; call sub_408a70 (3 slots pushed); 0x42bba7: add esp, 0x1c
            postGameMessage(0, eax_pos, var_20c);
            // 0x42bbaa: jmp 0x42ba6e
          } else {
            // ---- 0x42b9bb ----
            // 0x42b9bb..0x42b9c8: ecx = [esi+8]; call sub_43c184; ecx = [esi+0x14]; cmp eax, ecx; jne 0x42ba6e
            const eax_l = this.field_0x8.getLocalPlayer();
            const ecx_o = this.field_0x14;
            if (eax_l === ecx_o && ecx_o !== 0) {   // 0x42b9ce..0x42b9d0: test ecx, ecx; je 0x42ba6e
              const var_10c = new Uint8Array(0x100);   // [ebp-0x10c..ebp-0xd] char[256] local
              // 0x42b9d6..0x42b9df: ecx = edi; call [vt+0x78]; test eax, eax; jne 0x42ba17
              if (killer.getOwner() === 0) {
                // 0x42b9e1..0x42b9eb: ecx = [ebp-4]; push dword [ecx]; call sub_408ad0; add esp, 4; 0x42b9ee: push eax
                const s3_m = formatNumberWithSpaces(this.field_0xa4);
                const s2_n = killer.getTypeName();   // 0x42b9ef..0x42b9f3: ecx = edi; call [vt+0x18]; 0x42b9f6: push eax
                // 0x42b9f7..0x42ba00: push 0x11; push 0x1d; ecx = 0x4a0cc0; call sub_467000; 0x42ba05: push eax
                const s1_f = G.data_4a0cc0.getString(0x1d, 0x11);
                // 0x42ba06..0x42ba12: lea ecx,[ebp-0x10c]; push ecx; call sub_46956c; add esp, 0x10
                sprintf(var_10c, s1_f, s2_n, s3_m);
                // 0x42ba15: jmp 0x42ba55
              } else {
                // ---- 0x42ba17 ----
                // 0x42ba17..0x42ba22: push dword [esi+0xa4]; call sub_408ad0; add esp, 4; 0x42ba25: push eax
                const s3_m = formatNumberWithSpaces(this.field_0xa4);
                const ebx_q = killer.getOwner();   // 0x42ba26..0x42ba2d: ecx = edi; call [vt+0x78]; mov ebx, eax
                const s2_n = ebx_q.getName(); // 0x42ba2f..0x42ba33: ecx = ebx; call [vt+0x74]; 0x42ba36: push eax
                // 0x42ba37..0x42ba40: push 0x12; push 0x1d; ecx = 0x4a0cc0; call sub_467000; 0x42ba45: push eax
                const s1_f = G.data_4a0cc0.getString(0x1d, 0x12);
                // 0x42ba46..0x42ba52: lea ecx,[ebp-0x10c]; push ecx; call sub_46956c; add esp, 0x10
                sprintf(var_10c, s1_f, s2_n, s3_m);
              }
              // ---- 0x42ba55 ---- lea eax,[ebp-0x10c]; push eax; 0x42ba5c..0x42ba60: ecx = esi; call [vt+0x60]
              const eax_pos = this.getPosition();
              // 0x42ba63..0x42ba6b: push eax; push 1; call sub_408a70 (3 slots pushed); add esp, 0xc
              postGameMessage(1, eax_pos, var_10c);
            }
          }
        }
      }
      // ---- 0x42ba6e ----
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr
      // 0x42ba6e..0x42ba7c: lea eax,[ebp-0xc]; push eax; ecx = [esi+8]; call sub_43c150; ecx = eax; call sub_403430
      const eax_t = this.field_0x8.copyGameTimeTo(var_c).getValue();
      // 0x42ba81..0x42ba86: inc eax; push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); 0x42ba8b: push dword [eax]
      const s2_t = var_8.setValue((eax_t + 1) | 0).field_0x0;
      // 0x42ba8d..0x42ba93: push 6; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
      this.field_0x8.scheduleEvent(this, 6, s2_t);
      this.field_0xbc = 0xc;                   // 0x42ba98: mov dword [esi+0xbc], 0xc
      this.field_0x38 = 0;                     // 0x42baa2: mov dword [esi+0x38], 0
      const ecx_h = this.field_0x28;           // 0x42baa9: mov ecx, [esi+0x28]
      let eax: any = ecx_h.getKind();     // 0x42baac..0x42baae: mov eax, [ecx]; call [eax]
      if (eax !== 5) {                        // 0x42bab0..0x42bab3: cmp eax, 5; je 0x42bac1
        const ecx_h2 = this.field_0x28;        // 0x42bab6: mov ecx, [esi+0x28]
        eax = ecx_h2.moveOccupantToBack(this);   // 0x42bab5..0x42babb: push esi; call [vt+0x12c]
      }
      return eax;                             // 0x42bac1..0x42bac7: ret 4 (eax = 5 or the vt[0x12c] result)
    }

    // Port of sub_42bbb0 — PseudoC-result/sub_42bbb0.c; ghidra fcn.0042bbb0.c; disasm 0x42bbb0
    // vtable slot +0x1b4; fastcall (this), plain ret. f = float32 [0x484030 + type*0x34]:
    // returns 1 if !(1.0 > f) (ordered), else (uint16-truncated) 1.0 / f via sub_469eda.
    /** Ticks between shots: 1 if fire rate >= 1, else 1/fireRate. */
    getFireInterval(): any {
      // 0x42bbb7..0x42bbc3: eax = [this+0xb0]; imul eax, eax, 0x34; fld dword [eax+0x484030] (read-only table)
      const st_f = fromDouble(ro_f32(0x484030 + Math.imul(this.field_0xb0, 0x34)));
      // 0x42bbc9..0x42bbcf: fld1; fcompp (st0 = 1.0 vs st1 = f); fnstsw ax; sahf
      const sw = fcomSW(fromInt32(1), st_f);
      // 0x42bbd0: ja 0x42bbdd (CF = 0 and ZF = 0); 0x42bbd2: jp 0x42bbdd (PF = C2: unordered)
      if (!((sw & 0x4100) === 0) && !((sw & 0x400) !== 0)) {
        return 1;                             // 0x42bbd4: mov eax, 1; ret
      }
      // 0x42bbdd..0x42bbeb: fld1; eax = [this+0xb0]; imul eax, eax, 0x34; fdiv dword [eax+0x484030]
      const st_q = div(fromInt32(1), fromDouble(ro_f32(0x484030 + Math.imul(this.field_0xb0, 0x34))));
      return crtFtoUint16(st_q);                // 0x42bbf1: call sub_469eda; 0x42bbf6..0x42bbf9: ret (eax = its result)
    }

    // Port of sub_42bc00 — PseudoC-result/sub_42bc00.c; ghidra fcn.0042bc00.c; disasm 0x42bc00
    // vtable slot +0xec (take damage); thiscall (this, s0, s1), ret 8. Calls the CMapObject handler sub_438710, resets
    // the hit counters, plays a "hurt" voice for the local player's type-7 unit when HP crosses half of vt[0xf8](),
    // and stores the current world time in field_0xcc. Returns sub_420a90's eax.
    adjustHitPoints(delta: any, source: any): any {
      const si = this.field_0x20;              // 0x42bc0a: mov si, word [ebx+0x20] (u16 storage, 16-bit copy)
      super.adjustHitPoints(delta, source);            // 0x42bc0e..0x42bc16: push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_438710
      this.field_0xc8 = 0;                     // 0x42bc1b..0x42bc1d: xor ecx, ecx; mov word [ebx+0xc8], cx
      // 0x42bc24..0x42bc35: ecx = ebx; call [vt+0x1b4]; cmp ax, word [ebx+0xca]; jle 0x42bc50 (signed 16-bit)
      if (lo16s(this.getFireInterval()) > this.field_0xca) {
        // 0x42bc37..0x42bc45: ecx = ebx; call [vt+0x1b4]; cmp ax, 1; jle 0x42bc50
        if (lo16s(this.getFireInterval()) > 1) {
          this.field_0xca = 0;                 // 0x42bc47: mov word [ebx+0xca], 0
        }
      }
      if (this.field_0xb0 === 7) {             // 0x42bc50..0x42bc57: cmp dword [ebx+0xb0], 7; jne 0x42bcd2
        // 0x42bc59..0x42bc64: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x42bcd2
        if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
          // 0x42bc66..0x42bc77: ecx = ebx; call [vt+0xf8]; shr eax; movzx ecx, si; cmp eax, ecx; jae 0x42bcd2
          if (ult(this.getMaxHitPoints() >>> 1, u16(si))) {
            // 0x42bc79..0x42bc8b: ecx = ebx; call [vt+0xf8]; shr eax; movzx ecx, word [ebx+0x20]; cmp eax, ecx;
            // jb 0x42bcd2
            if (uge(this.getMaxHitPoints() >>> 1, u16(this.field_0x20))) {
              // 0x42bc8d..0x42bc98: call sub_408b87; mov ecx, 3; cdq; idiv ecx (signed remainder in edx)
              const edx = (readTickCount() | 0) % 3;
              if (edx === 0) {                // 0x42bc9a..0x42bc9c: test edx, edx; je 0x42bcaa
                playGameSound(0x69, 0);          // 0x42bcaa..0x42bcb3: push 0; push 0x69; call sub_408a92; add esp, 8
              } else if (edx === 1) {         // 0x42bc9e..0x42bca1: cmp edx, 1; je 0x42bcb8
                playGameSound(0x6a, 0);          // 0x42bcb8..0x42bcc1: push 0; push 0x6a; call sub_408a92; add esp, 8
              } else if (edx === 2) {         // 0x42bca3..0x42bca6: cmp edx, 2; je 0x42bcc6
                playGameSound(0x6b, 0);          // 0x42bcc6..0x42bccf: push 0; push 0x6b; call sub_408a92; add esp, 8
              }                               // 0x42bca8: jmp 0x42bcd2
            }
          }
        }
      }
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr
      // 0x42bcd2..0x42bcd9: lea eax,[ebp-8]; push eax; ecx = [ebx+8]; call sub_43c150 (ret 4); 0x42bcde: push dword [eax]
      const s1_t = this.field_0x8.copyGameTimeTo(var_8).field_0x0;
      // 0x42bce0..0x42bcea: lea eax,[ebp-4]; push eax; lea ecx,[ebx+0xcc]; call sub_420a90 (ret 8)
      return this.field_0xcc.setValueAndCopyTo(var_4, s1_t);   // 0x42bcef..0x42bcf4: ret 8 (eax = its result)
    }

    // Port of sub_42bcf7 — PseudoC-result/sub_42bcf7.c; ghidra fcn.0042bcf7.c; disasm 0x42bcf7
    // vtable slot +0x1b8; fastcall (this), plain ret. Returns word [0x48405e + type*0x34] in ax; the upper 16 bits of
    // eax are those of type*0x34 (0x42bd07 imul; 0x42bd0a writes only ax).
    /** Returns per-type game-time delay between shots (word 0x48405e). */
    getReloadTime(): any {
      const eax = Math.imul(this.field_0xb0, 0x34);   // 0x42bcfe..0x42bd07: eax = [this+0xb0]; imul eax, eax, 0x34
      // 0x42bd0a: mov ax, word [eax+0x48405e] (read-only table)
      return setLo16(eax, ro_u16(0x48405e + eax));
    }

    // Port of sub_42bd15 — PseudoC-result/sub_42bd15.c; ghidra fcn.0042bd15.c; disasm 0x42bd15
    // vtable slot +0x104 (attack target); thiscall (this, s0 = target), ret 4. Counts attack ticks (field_0xc8,
    // field_0xca), fires via sub_438873 when the reload time has passed, then faces the target (field_0xbc = 5..8).
    // _abi.json: the ebp "read" at 0x42bf98 is the high word of the local [ebp-4] plus saved-ebp bytes (dword read of
    // [ebp-2]); only its low 16 bits (= hi16 of [ebp-4]) reach the result, so it is not a parameter.
    attack(target: any): any {
      let eax: any;
      let edi: any = this.getHostObject();       // 0x42bd23..0x42bd2d: ecx = ebx; call [vt+0x12c]; mov edi, eax
      if (edi.getKind() === 5) {       // 0x42bd2f..0x42bd38: ecx = edi; call [edx]; cmp eax, 5; jne 0x42bd4d
        eax = this.canFireFromCar();         // 0x42bd3a..0x42bd3e: ecx = ebx; call [vt+0x1bc]
        if (lo16u(eax) === 0) {               // 0x42bd44..0x42bd47: test ax, ax; je 0x42c02d
          return eax;                         // 0x42c02d..0x42c033: ret 4
        }
      }
      const eax_h = this.getHostObject();   // 0x42bd4d..0x42bd51: ecx = ebx; call [vt+0x12c]
      eax = eax_h.getKind();         // 0x42bd57..0x42bd5b: ecx = eax; call [edx]
      if (eax === 0xc) {                      // 0x42bd5d..0x42bd60: cmp eax, 0xc; je 0x42c02d
        return eax;
      }
      eax = this.getMaxDamage(target);      // 0x42bd66..0x42bd6b: push esi; ecx = ebx; call [vt+0x110]
      if (lo16u(eax) === 0) {                 // 0x42bd71..0x42bd74: test ax, ax; je 0x42c02d
        return eax;
      }
      if (this.getUnitType() === 4) {     // 0x42bd7a..0x42bd87: ecx = ebx; call [vt+0x18c]; cmp eax, 4; jne 0x42bdb0
        const ecx_b8 = this.field_0xb8;        // 0x42bd89: mov ecx, [ebx+0xb8]
        // 0x42bd8f..0x42bd95: test ecx, ecx; je 0x42bd97; cmp ecx, esi; je 0x42bdb0
        if (ecx_b8 === 0 || ecx_b8 !== target) {
          this.field_0xb8 = target;               // 0x42bd97: mov [ebx+0xb8], esi
          this.field_0xc4 = 0;                 // 0x42bd9d: mov dword [ebx+0xc4], 0
          this.field_0xc8 = 0;                 // 0x42bda7: mov word [ebx+0xc8], 0
        }
      }
      if (this.field_0xc8 === 0) {             // 0x42bdb0..0x42bdb8: cmp word [ebx+0xc8], 0; jne 0x42bdc1
        this.field_0x38 = 0;                   // 0x42bdba: mov dword [ebx+0x38], 0
      }
      this.field_0xc8 = ((this.field_0xc8 + 1) << 16) >> 16;   // 0x42bdc1: inc word [ebx+0xc8]
      let incCa: any = true;                       // false: 0x42c073 ja 0x42bde2 (skip 0x42bddb)
      if (this.getUnitType() === 8) {     // 0x42bdc8..0x42bdd5: ecx = ebx; call [vt+0x18c]; cmp eax, 8; je 0x42c036
        // ---- 0x42c036 ----
        const var_20 = zeroInit({}, 'CPtr');  // [ebp-0x20] stack CPtr (decision X2 / X3)
        const var_1c = zeroInit({}, 'CPtr');  // [ebp-0x1c] stack CPtr
        // 0x42c036..0x42c045: ecx = ebx; call [vt+0x1b8]; cwde; push eax; lea ecx,[ebp-0x20]; call sub_402cb0 (ret 4)
        // 0x42c04a: push dword [eax]; 0x42c04c: push dword [ebx+0xd0]
        const s1_r = var_20.setValue(lo16s(this.getReloadTime())).field_0x0;
        const eax_e = addGameTime(this.field_0xd0.field_0x0, s1_r);   // 0x42c052..0x42c057: call sub_402d20; add esp, 8
        // 0x42c05a: push eax; 0x42c05b..0x42c069: lea ecx,[ebp-0x1c]; push ecx; ecx = [ebx+8]; call sub_43c150;
        // ecx = eax; call sub_403430; 0x42c06e: mov ecx, eax
        const ecx_n = this.field_0x8.copyGameTimeTo(var_1c).getValue();
        if (ugt(eax_e, ecx_n)) {              // 0x42c070..0x42c073: pop eax; cmp eax, ecx; ja 0x42bde2 (unsigned)
          incCa = false;
        }                                     // 0x42c079: jmp 0x42bddb
      }
      if (incCa) {
        this.field_0xca = ((this.field_0xca + 1) << 16) >> 16;   // 0x42bddb: inc word [ebx+0xca]
      }
      // ---- 0x42bde2 ----
      if (this.getUnitType() === 4) {     // 0x42bde2..0x42bdef: ecx = ebx; call [vt+0x18c]; cmp eax, 4; jne 0x42be49
        // 0x42bdf1..0x42bdff: ecx = ebx; call [vt+0x1b4]; cwde; cdq; sub eax, edx; sar eax (signed /2, toward zero)
        const ax_h = lo16s(this.getFireInterval());
        const half = (ax_h - (ax_h >> 31)) >> 1;
        if (half < this.field_0xc8) {          // 0x42be01..0x42be0a: movsx ecx, word [ebx+0xc8]; cmp eax, ecx; jge 0x42be49
          if (this.field_0x8 !== 0) {          // 0x42be0c..0x42be10: cmp dword [ebx+8], 0; je 0x42be49
            // 0x42be12..0x42be27: ecx = esi; call [vt+0x78]; push eax; ecx = [ebx+8]; call sub_43c184; ecx = eax;
            // pop eax; cmp eax, ecx; jne 0x42be49
            const eax_o = target.getOwner();
            if (eax_o === this.field_0x8.getLocalPlayer()) {
              edi = this.getHostObject();   // 0x42be29..0x42be33: ecx = ebx; call [vt+0x12c]; mov edi, eax
              edi.markSeen();          // 0x42be35..0x42be39: ecx = edi; call [vt+0xd8]
              this.markSeen();          // 0x42be3f..0x42be43: ecx = ebx; call [vt+0xd8]
            }
          }
        }
      }
      // ---- 0x42be49 ----
      // 0x42be49..0x42be5a: ecx = ebx; call [vt+0x1b4]; cmp ax, word [ebx+0xc8]; jg 0x42bf6b (signed 16-bit)
      if (!(lo16s(this.getFireInterval()) > this.field_0xc8)) {
        const var_18 = zeroInit({}, 'CPtr');  // [ebp-0x18] stack CPtr (decision X2 / X3)
        const var_14 = zeroInit({}, 'CPtr');  // [ebp-0x14] stack CPtr
        // 0x42be60..0x42be6f: ecx = ebx; call [vt+0x1b8]; cwde; push eax; lea ecx,[ebp-0x18]; call sub_402cb0 (ret 4)
        // 0x42be74: push dword [eax]; 0x42be76: push dword [ebx+0xd0]
        const s1_r = var_18.setValue(lo16s(this.getReloadTime())).field_0x0;
        const eax_e = addGameTime(this.field_0xd0.field_0x0, s1_r);   // 0x42be7c..0x42be81: call sub_402d20; add esp, 8
        // 0x42be84: push eax; 0x42be85..0x42be93: lea ecx,[ebp-0x14]; push ecx; ecx = [ebx+8]; call sub_43c150;
        // ecx = eax; call sub_403430; 0x42be98: mov ecx, eax
        const ecx_n = this.field_0x8.copyGameTimeTo(var_14).getValue();
        if (!ugt(eax_e, ecx_n)) {             // 0x42be9a..0x42be9d: pop eax; cmp eax, ecx; ja 0x42bf6b (unsigned)
          super.attack(target);               // 0x42bea3..0x42bea6: push esi; ecx = ebx; call sub_438873 (ret 4)
          edi = this.getHostObject();       // 0x42beab..0x42beb5: ecx = ebx; call [vt+0x12c]; mov edi, eax
          let visible: any = false;                // true: reach 0x42bef6
          // 0x42beb7..0x42bec3: ecx = edi; call [vt+0xdc]; test eax, eax; jne 0x42bef6
          if (edi.isVisible() !== 0) {
            visible = true;
          } else if (target.isVisible() !== 0) {   // 0x42bec5..0x42bed1: ecx = esi; call [vt+0xdc]; jne 0x42bef6
            visible = true;
          } else if (target.getKind() === 5) {    // 0x42bed3..0x42bedc: ecx = esi; call [edx]; cmp eax, 5; jne 0x42bf0d
            const eax_th = target.getHostObject();    // 0x42bede..0x42bee2: ecx = esi; call [vt+0x12c]
            // 0x42bee8..0x42bef4: ecx = eax; call [vt+0xdc]; test eax, eax; je 0x42bf0d
            if (eax_th.isVisible() !== 0) {
              visible = true;
            }
          }
          if (visible) {
            // 0x42bef6..0x42bf0a: push 0; ecx = [ebx+0xb0]; push dword [4*ecx + 0x484554] (read-only table);
            // call sub_408a92; add esp, 8
            playGameSound(ro_i32(0x484554 + 4 * this.field_0xb0), 0);
          }
          const var_10 = zeroInit({}, 'CPtr');   // [ebp-0x10] stack CPtr
          const var_c = zeroInit({}, 'CPtr');    // [ebp-0xc] stack CPtr
          // 0x42bf0d..0x42bf14: lea ecx,[ebp-0x10]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4); 0x42bf19: push dword [eax]
          const s1_t = this.field_0x8.copyGameTimeTo(var_10).field_0x0;
          // 0x42bf1b..0x42bf25: lea ecx,[ebp-0xc]; push ecx; lea ecx,[ebx+0xd0]; call sub_420a90 (ret 8)
          this.field_0xd0.setValueAndCopyTo(var_c, s1_t);
          this.field_0xc8 = 0;                 // 0x42bf2a: mov word [ebx+0xc8], 0
          const k = this.getUnitType();   // 0x42bf33..0x42bf37: ecx = ebx; call [vt+0x18c]
          if (k === 4) {                      // 0x42bf3d..0x42bf40: cmp eax, 4; je 0x42bf49
            this.field_0xf4 = 0xa;             // 0x42bf49: mov dword [ebx+0xf4], 0xa
          } else if (k === 8) {               // 0x42bf42..0x42bf45: cmp eax, 8; je 0x42bf55
            this.field_0xf4 = 1;               // 0x42bf55: mov dword [ebx+0xf4], 1
          } else {
            this.field_0xf4 = -1;              // 0x42bf61: mov dword [ebx+0xf4], 0xffffffff
          }
        }
      }
      // ---- 0x42bf6b ----
      const cx_x = lo16s(this.field_0x2c);     // 0x42bf6b: mov cx, word [ebx+0x2c] (G1 x); 0x42bf6f: push ecx
      const var_8 = target.getPosition();    // 0x42bf70..0x42bf77: ecx = esi; call [vt+0x60]; mov [ebp-8], eax
      // 0x42bf7a..0x42bf81: mov dx, word [ebp-8]; pop ecx; sub ecx, edx; mov word [ebp-0x24], cx
      const var_24 = ((cx_x - lo16s(var_8)) << 16) >> 16;
      const cx_y = hi16s(this.field_0x2c);     // 0x42bf85: mov cx, word [ebx+0x2e] (G1 y); 0x42bf89: push ecx
      const var_4 = target.getPosition();    // 0x42bf8a..0x42bf91: ecx = esi; call [vt+0x60]; mov [ebp-4], eax
      eax = var_4;
      // 0x42bf94..0x42bf9b: lea edx,[ebp-4]; pop ecx; sub ecx, dword [edx+2]; mov word [ebp-0x22], cx — only the low
      // 16 bits are stored, i.e. hi16 of [ebp-4] (X1 narrow read)
      const var_22 = ((cx_y - hi16s(var_4)) << 16) >> 16;
      let tgt: any;
      if (var_24 === 0) {                     // 0x42bf9f..0x42bfa4: cmp word [ebp-0x24], 0; je 0x42c07e
        // 0x42c07e..0x42c089: cmp word [ebp-0x22], 0; js 0x42bfe3; jmp 0x42bffc
        tgt = (var_22 < 0) ? 7 : 5;
      } else if (var_22 === 0) {              // 0x42bfaa..0x42bfad: test cx, cx; je 0x42c08e
        // 0x42c08e..0x42c099: cmp word [ebp-0x24], 0; js 0x42c008; jmp 0x42bfcd
        tgt = (var_24 < 0) ? 6 : 8;
      } else if (var_24 > 0) {                // 0x42bfb3..0x42bfb8: cmp word [ebp-0x24], 0; jle 0x42bfd9
        if (var_22 >= var_24) {               // 0x42bfba..0x42bfbe: cmp cx, word [ebp-0x24]; jge 0x42bffc
          tgt = 5;
        } else {
          eax = (-var_22) | 0;                // 0x42bfc0..0x42bfc3: movsx eax, cx; neg eax
          // 0x42bfc5..0x42bfcb: movsx ecx, word [ebp-0x24]; cmp eax, ecx; jge 0x42bfe3
          tgt = (eax >= var_24) ? 7 : 8;      // 0x42bfcd: 8
        }
      } else {
        eax = setLo16(eax, var_24);           // 0x42bfd9: mov ax, word [ebp-0x24]
        if (var_22 > var_24) {                // 0x42bfdd..0x42bfe1: cmp word [ebp-0x22], ax; jg 0x42bfef
          // 0x42bfef..0x42bffa: movsx ecx, word [ebp-0x22]; neg ecx; movsx edx, ax; cmp ecx, edx; jg 0x42c008
          tgt = (((-var_22) | 0) > var_24) ? 6 : 5;
        } else {
          tgt = 7;                            // 0x42bfe3
        }
      }
      // 0x42bfcd: = 8; 0x42bfe3: = 7; 0x42bffc: = 5; 0x42c008: = 6 (mov dword [ebx+0xbc], n; jmp 0x42c012)
      this.field_0xbc = tgt;
      // ---- 0x42c012 ----
      if (this.field_0xb0 === 3) {             // 0x42c012..0x42c019: cmp dword [ebx+0xb0], 3; jne 0x42c02d
        this.field_0x20 = 0;                   // 0x42c01b: mov word [ebx+0x20], 0
        eax = this.onDestroyed(0);       // 0x42c021..0x42c027: push 0; ecx = ebx; call [vt+0xfc]
      }
      return eax;                             // 0x42c02d..0x42c033: ret 4
    }

    // Port of sub_42c0a0 — PseudoC-result/sub_42c0a0.c; ghidra fcn.0042c0a0.c; disasm 0x42c0a0
    // vtable slot +0x188; fastcall (this), plain ret. Returns sub_43ab50(world, this).
    /** Removes this unit from the world object table and scheduler. */
    removeFromWorld(): any {
      // 0x42c0a7..0x42c0b0: push [ebp-4]; eax = [ebp-4]; ecx = [eax+8]; call sub_43ab50 (ret 4)
      return this.field_0x8.unregisterObject(this);
    }

    // Port of sub_42c0c0 — PseudoC-result/sub_42c0c0.c; ghidra fcn.0042c0c0.c (absent); disasm 0x42c0c0..0x42c16f
    // vtable slot +0xbc (command request); thiscall (this, s0 = command id, read as word), ret 4. The jump-table
    // fragments sub_42c0f2, sub_42c11b, sub_42c144 are its case bodies and are ported inline here.
    // `push edi` (0x42c0cc, 0x42c102, 0x42c12b, 0x42c154) pushes edi whose low word is [ebp+8] (0x42c0c8: mov di,
    // word [ebp+8]) and whose high word is the caller's edi. The callees read that slot only as a word (sub_42caf0
    // 0x42caf8 `mov si, word [ebp+8]`, sub_42f1d3 0x42f1f1 `cmp word [ebp+8]`, sub_428752 0x428783 movsx), so the
    // 16-bit di is passed.
    issueCommand(commandId: any): any {
      const di = lo16s(commandId);                 // 0x42c0c8: mov di, word [ebp+8]
      // 0x42c0cc..0x42c0d1: push edi; ecx = esi; call [vt+0x1c0]
      const eax = this.canExecuteCommand(di);
      if (eax === 0) {                        // 0x42c0d7..0x42c0d9: test eax, eax; je 0x42c16b
        return eax;                           // 0x42c16b..0x42c16f: ret 4
      }
      const ebx = di;                         // 0x42c0df: movsx ebx, di
      if (ugt(ebx, 0xc)) {                    // 0x42c0e2..0x42c0e5: cmp ebx, 0xc; ja 0x42c16b (unsigned)
        return eax;
      }
      // 0x42c0eb: jmp dword [4*ebx + 0x484648]
      const tgt = ro_u32(0x484648 + 4 * ebx);
      switch (tgt) {
        case 0x42c0f2:                        // ---- 0x42c0f2 (fragment sub_42c0f2), table entry 3 ----
        case 0x42c11b:                        // ---- 0x42c11b (fragment sub_42c11b), table entry 10 ----
        case 0x42c144: {                      // ---- 0x42c144 (fragment sub_42c144), table entries 11, 12 ----
          // The three case bodies are byte-identical apart from their addresses:
          // 0x42c0f2/0x42c11b/0x42c144: push 0x28; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x28), 'CCommand_Id24');   // decision X2 (ctor sub_428752 = CCommand_Id24)
          if (ebx_o) {                        // 0x42c0fe/0x42c127/0x42c150: test ebx, ebx; je 0x42c110/0x42c139/0x42c162
            // 0x42c102..0x42c109 (0x42c12b.., 0x42c154..): push edi; push esi; push [esi+8]; ecx = ebx; call sub_428752
            ebx_o = ebx_o.initCommandId24(this.field_0x8, this, di);   // ret 0xc; mov ebx, eax
          }
          // 0x42c110..0x42c114 (0x42c139.., 0x42c162..): push ebx; ecx = [esi+8]; call sub_43b297 (ret 4)
          return this.field_0x8.issueCommand(ebx_o);   // 0x42c119/0x42c142: jmp 0x42c16b; ret 4 (eax = its result)
        }
        case 0x42c16b:                        // table entries 0-2, 4-9
          return eax;                         // 0x42c16b..0x42c16f: ret 4 (eax = vt[0x1c0] result)
        default:
          throw new Error('sub_42c0c0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // fragment of sub_42c0c0 (jump-table cases 11/12), not an entry point

    // Port of sub_42c172 — PseudoC-result/sub_42c172.c; ghidra fcn.0042c172.c; disasm 0x42c172
    // vtable slot +0x190; thiscall (this, s0 = packed cell position), ret 4. Returns 1 if the cell is a hostile
    // building (vt[0x158]() is 4 or 3 and owned by another player) or holds a car (kind 5) of another player; else 0.
    /** 1 if the cell holds a hostile-owned building (class 3/4) or enemy car. */
    isEnemyAt(pos: any): any {
      // 0x42c17a..0x42c180: push [ebp+8]; ecx = [esi+8]; call sub_43ab00 (ret 4)
      const eax_c = this.field_0x8.getCellObjectId(pos);
      // 0x42c185..0x42c18e: push eax; ecx = [esi+8]; call [vt+4]; mov ebx, eax
      const w = this.field_0x8;
      const ebx = w.getObjectById(eax_c);
      let check: any = false;                      // true: reach 0x42c1ae
      if (ebx.getStructureKind() === 4) {     // 0x42c190..0x42c19d: ecx = ebx; call [vt+0x158]; cmp eax, 4; je 0x42c1ae
        check = true;
      } else if (ebx.getStructureKind() === 3) {   // 0x42c19f..0x42c1ac: call [vt+0x158]; cmp eax, 3; jne 0x42c1ba
        check = true;
      }
      if (check) {
        // 0x42c1ae..0x42c1b8: ecx = ebx; call [vt+0x78]; cmp eax, [esi+0x14]; jne 0x42c1e1
        if (ebx.getOwner() !== this.field_0x14) {
          return 1;                           // 0x42c1e1: mov eax, 1; ret 4
        }
      }
      const edi = ebx.getFirstOccupant();     // 0x42c1ba..0x42c1c4: ecx = ebx; call [vt+0x130]; mov edi, eax
      if (edi === 0) {                        // 0x42c1c6..0x42c1c8: test edi, edi; je 0x42c1ed
        return 0;                             // 0x42c1ed: xor eax, eax; ret 4
      }
      if (edi.getKind() !== 5) {       // 0x42c1ca..0x42c1d3: ecx = edi; call [edx]; cmp eax, 5; jne 0x42c1ed
        return 0;
      }
      // 0x42c1d5..0x42c1df: ecx = edi; call [vt+0x78]; cmp eax, [esi+0x14]; je 0x42c1ed
      if (edi.getOwner() === this.field_0x14) {
        return 0;
      }
      return 1;                               // 0x42c1e1: mov eax, 1; ret 4
    }

    // Port of sub_42c1f6 — PseudoC-result/sub_42c1f6.c; ghidra fcn.0042c1f6.c (absent); disasm 0x42c1f6..0x42c501
    // vtable slot +0xc0 (command on a target cell); thiscall (this, s0 = command id, read as word, s1 = packed cell
    // position), ret 8. The jump-table fragments sub_42c3be, sub_42c3ec, sub_42c41a (and 0x42c258, 0x42c357, 0x42c445,
    // 0x42c470, 0x42c4ad, 0x42c4d8) are its case bodies and are ported inline here.
    issueCommandAtCell(commandId: any, cellPos: any): any {
      // 0x42c201..0x42c207: push [ebp+0xc]; ecx = [esi+8]; call sub_43ab00 (ret 4)
      const eax_c = this.field_0x8.getCellObjectId(cellPos);
      // 0x42c20c..0x42c212: push eax; ecx = [esi+8]; call [vt+4]; 0x42c215..0x42c217: mov ecx, eax; mov [ebp-0x14], ecx
      const w = this.field_0x8;
      const var_14 = w.getObjectById(eax_c);
      let ebx: any = var_14.getFirstOccupant(); // 0x42c21a..0x42c222: call [vt+0x130]; mov ebx, eax
      let edi: any;
      if (ebx === 0) {                        // 0x42c224..0x42c226: test ebx, ebx; jne 0x42c22d
        edi = var_14;                         // 0x42c228: mov edi, [ebp-0x14]
      } else {
        edi = ebx;                            // 0x42c22d: mov edi, ebx
      }
      // 0x42c22f..0x42c236: push dword [ebp+8]; ecx = esi; call [vt+0x1c0]
      const eax = this.canExecuteCommand(commandId);
      if (eax === 0) {                        // 0x42c23c..0x42c23e: test eax, eax; je 0x42c4a4
        return eax;                           // 0x42c4a4..0x42c4aa: ret 8
      }
      ebx = lo16s(commandId);                      // 0x42c244: movsx ebx, word [ebp+8]
      if (ugt(ebx, 8)) {                      // 0x42c248..0x42c24b: cmp ebx, 8; ja 0x42c4a4 (unsigned)
        return eax;
      }
      // 0x42c251: jmp dword [4*ebx + 0x48467c]
      const tgt = ro_u32(0x48467c + 4 * ebx);
      switch (tgt) {
        case 0x42c258: {                      // ---- 0x42c258 (table entry 0) ----
          let toC4ad: any = false;
          // 0x42c258..0x42c265: ecx = edi; call [edx]; mov ecx, 5; cmp eax, ecx; jne 0x42c291
          if (edi.getKind() === 5) {
            // 0x42c267..0x42c278: ecx = edi; call [vt+0x18c]; mov ecx, 5; cmp eax, ecx; jne 0x42c291
            if (edi.vt18c() === 5) {
              // 0x42c27a..0x42c28b: ecx = esi; call [vt+0x18c]; mov ecx, 5; cmp eax, ecx; jne 0x42c4ad
              if (this.getUnitType() !== 5) {
                toC4ad = true;
              }
            }
          }
          if (toC4ad) {
            // ---- 0x42c4ad ---- push 0x60; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
            let ebx_o: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id38');   // decision X2 (ctor sub_42fc30 = CCommand_Id38)
            if (ebx_o) {                      // 0x42c4b9..0x42c4bb: test ebx, ebx; je 0x42c4cd
              // 0x42c4bd..0x42c4c6: push 2; push esi; push edi; push [esi+8]; ecx = ebx; call sub_42fc30 (ret 0x10)
              ebx_o = ebx_o.initCommandId38(this.field_0x8, edi, this, 2);   // 0x42c4cb: mov ebx, eax
            }
            // 0x42c4cd..0x42c4d1: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c4d6: jmp 0x42c4a4
            return this.field_0x8.issueCommand(ebx_o);
          }
          // ---- 0x42c291 ---- ecx = esi; call [vt+0x18c]; cmp eax, 0xb; je 0x42c4d8
          if (this.getUnitType() === 0xb) {
            // ---- 0x42c4d8 ---- push 0x60; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
            let ebx_o: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id40');   // decision X2 (ctor sub_42fc60 = CCommand_Id40)
            if (ebx_o) {                      // 0x42c4e4..0x42c4e6: test ebx, ebx; je 0x42c4f8
              // 0x42c4e8..0x42c4f1: push 0; push esi; push edi; push [esi+8]; ecx = ebx; call sub_42fc60 (ret 0x10)
              ebx_o = ebx_o.initCommandId40(this.field_0x8, edi, this, 0);   // 0x42c4f6: mov ebx, eax
            }
            // 0x42c4f8..0x42c4fc: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c501: jmp 0x42c4a4
            return this.field_0x8.issueCommand(ebx_o);
          }
          // 0x42c2a4..0x42c2ad: ecx = [ebp-0x14]; call [edx]; test eax, eax; jne 0x42c2fd
          if (var_14.getKind() === 0) {
            // 0x42c2af..0x42c2bc: ecx = [ebp-0x14]; call [vt+0x78]; ecx = [esi+0x14]; cmp eax, ecx; je 0x42c2fd
            const eax_o = var_14.getOwner();
            const ecx_p = this.field_0x14;
            if (eax_o !== ecx_p && ecx_p !== 0) {   // 0x42c2be..0x42c2c0: test ecx, ecx; je 0x42c2fd
              // 0x42c2c2..0x42c2cd: call [vt+0xa0] (on [esi+0x14]); test ax, ax; je 0x42c2fd
              if (lo16u(ecx_p.isBribePanelEnabled()) !== 0) {
                // 0x42c2cf..0x42c2d9: push 0x64; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
                let ebx_o: any = zeroInit(crtOperatorNew(0x64), 'CCommand_Id34');   // decision X2 (ctor sub_428bc8 = CCommand_Id34)
                if (ebx_o) {                  // 0x42c2db..0x42c2dd: test ebx, ebx; je 0x42c2ef
                  // 0x42c2df..0x42c2e8: push esi; push [ebp-0x14]; push [esi+8]; ecx = ebx; call sub_428bc8 (ret 0xc)
                  ebx_o = ebx_o.initCommandId34(this.field_0x8, var_14, this);   // 0x42c2ed: mov ebx, eax
                }
                // 0x42c2ef..0x42c2f3: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c2f8: jmp 0x42c4a4
                return this.field_0x8.issueCommand(ebx_o);
              }
            }
          }
          // ---- 0x42c2fd ----
          if (this.field_0xb0 !== 3) {         // 0x42c2fd..0x42c304: cmp dword [esi+0xb0], 3; je 0x42c330
            // 0x42c306..0x42c312: push 0x60; call sub_46a378; add esp, 4; test eax, eax; mov [ebp-0x10], eax
            let var_10: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            if (var_10) {                     // 0x42c315: je 0x42c328
              // 0x42c317..0x42c320: push 2; push esi; push edi; push [esi+8]; ecx = eax; call sub_4284b0 (ret 0x10)
              var_10 = var_10.initCommandId23(this.field_0x8, edi, this, 2);   // 0x42c325: mov [ebp-0x10], eax
            }
            ebx = var_10;                     // 0x42c328: mov ebx, [ebp-0x10]; 0x42c32b: jmp 0x42c3b0
          } else {
            // 0x42c330..0x42c33c: push 0x60; call sub_46a378; add esp, 4; test eax, eax; mov [ebp-0xc], eax
            let var_c: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');    // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            if (var_c) {                      // 0x42c33f: je 0x42c352
              // 0x42c341..0x42c34a: push 0; push esi; push edi; push [esi+8]; ecx = eax; call sub_4284b0 (ret 0x10)
              var_c = var_c.initCommandId23(this.field_0x8, edi, this, 0);     // 0x42c34f: mov [ebp-0xc], eax
            }
            ebx = var_c;                      // 0x42c352: mov ebx, [ebp-0xc]; 0x42c355: jmp 0x42c3b0
          }
          // ---- 0x42c3b0 ---- push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c3b9: jmp 0x42c4a4
          return this.field_0x8.issueCommand(ebx);
        }
        case 0x42c357: {                      // ---- 0x42c357 (table entry 1) ----
          // 0x42c357..0x42c362: mov ecx, 3; cmp dword [esi+0xb0], ecx; je 0x42c38b
          if (this.field_0xb0 !== 3) {
            // 0x42c364..0x42c370: push 0x60; call sub_46a378; add esp, 4; test eax, eax; mov [ebp-8], eax
            let var_8: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');    // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            if (var_8) {                      // 0x42c373: je 0x42c386
              // 0x42c375..0x42c37e: push 3; push esi; push edi; push [esi+8]; ecx = eax; call sub_4284b0 (ret 0x10)
              var_8 = var_8.initCommandId23(this.field_0x8, edi, this, 3);     // 0x42c383: mov [ebp-8], eax
            }
            ebx = var_8;                      // 0x42c386: mov ebx, [ebp-8]; 0x42c389: jmp 0x42c3b0
          } else {
            // 0x42c38b..0x42c397: push 0x60; call sub_46a378; add esp, 4; test eax, eax; mov [ebp-4], eax
            let var_4: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');    // decision X2 (ctor sub_4284b0 = CCommand_Id23)
            if (var_4) {                      // 0x42c39a: je 0x42c3ad
              // 0x42c39c..0x42c3a5: push 1; push esi; push edi; push [esi+8]; ecx = eax; call sub_4284b0 (ret 0x10)
              var_4 = var_4.initCommandId23(this.field_0x8, edi, this, 1);     // 0x42c3aa: mov [ebp-4], eax
            }
            ebx = var_4;                      // 0x42c3ad: mov ebx, [ebp-4]
          }
          // ---- 0x42c3b0 ---- push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c3b9: jmp 0x42c4a4
          return this.field_0x8.issueCommand(ebx);
        }
        case 0x42c3be: {                      // ---- 0x42c3be (fragment sub_42c3be, table entry 5) ----
          // 0x42c3be..0x42c3c8: push 0x60; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          if (ebx_o) {                        // 0x42c3ca..0x42c3cc: test ebx, ebx; je 0x42c3de
            // 0x42c3ce..0x42c3d7: push 0; push esi; push edi; push [esi+8]; ecx = ebx; call sub_4284b0 (ret 0x10)
            ebx_o = ebx_o.initCommandId23(this.field_0x8, edi, this, 0);   // 0x42c3dc: mov ebx, eax
          }
          // 0x42c3de..0x42c3e2: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c3e7: jmp 0x42c4a4
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 0x42c3ec: {                      // ---- 0x42c3ec (fragment sub_42c3ec, table entry 6) ----
          // 0x42c3ec..0x42c3f6: push 0x60; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          if (ebx_o) {                        // 0x42c3f8..0x42c3fa: test ebx, ebx; je 0x42c40c
            // 0x42c3fc..0x42c405: push 1; push esi; push edi; push [esi+8]; ecx = ebx; call sub_4284b0 (ret 0x10)
            ebx_o = ebx_o.initCommandId23(this.field_0x8, edi, this, 1);   // 0x42c40a: mov ebx, eax
          }
          // 0x42c40c..0x42c410: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c415: jmp 0x42c4a4
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 0x42c41a: {                      // ---- 0x42c41a (fragment sub_42c41a, table entry 4) ----
          // 0x42c41a..0x42c424: push 0x60; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x60), 'CCommand_Id23');   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          if (ebx_o) {                        // 0x42c426..0x42c428: test ebx, ebx; je 0x42c43a
            // 0x42c42a..0x42c433: push 4; push esi; push edi; push [esi+8]; ecx = ebx; call sub_4284b0 (ret 0x10)
            ebx_o = ebx_o.initCommandId23(this.field_0x8, edi, this, 4);   // 0x42c438: mov ebx, eax
          }
          // 0x42c43a..0x42c43e: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c443: jmp 0x42c4a4
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 0x42c445: {                      // ---- 0x42c445 (table entry 2) ----
          // 0x42c445..0x42c44f: push 0x64; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x64), 'CCommand_Id34');   // decision X2 (ctor sub_428bc8 = CCommand_Id34)
          if (ebx_o) {                        // 0x42c451..0x42c453: test ebx, ebx; je 0x42c465
            // 0x42c455..0x42c45e: push esi; push [ebp-0x14]; push [esi+8]; ecx = ebx; call sub_428bc8 (ret 0xc)
            ebx_o = ebx_o.initCommandId34(this.field_0x8, var_14, this);   // 0x42c463: mov ebx, eax
          }
          // 0x42c465..0x42c469: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4); 0x42c46e: jmp 0x42c4a4
          return this.field_0x8.issueCommand(ebx_o);
        }
        case 0x42c470: {                      // ---- 0x42c470 (table entry 8) ----
          // 0x42c470..0x42c47a: push 0x68; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx_o: any = zeroInit(crtOperatorNew(0x68), 'CCommand_Id39');   // decision X2 (ctor sub_4292e0 = CCommand_Id39)
          if (ebx_o) {                        // 0x42c47c..0x42c47e: test ebx, ebx; je 0x42c49b
            // 0x42c480: push [ebp-0x14] (survives vt[0x12c], which pops nothing; _abi.md §8: sub_42c1f6 0x42c494)
            // 0x42c483..0x42c487: ecx = esi; call [vt+0x12c]
            const eax_h = this.getHostObject();
            // 0x42c48d..0x42c494: push eax; push esi; push [esi+8]; ecx = ebx; call sub_4292e0 (ret 0x10)
            ebx_o = ebx_o.initCommandId39(this.field_0x8, this, eax_h, var_14);   // 0x42c499: mov ebx, eax
          }
          // 0x42c49b..0x42c49f: push ebx; ecx = [esi+8]; call sub_43b297 (ret 4)
          return this.field_0x8.issueCommand(ebx_o);   // 0x42c4a4..0x42c4aa: ret 8
        }
        case 0x42c4a4:                        // table entries 3, 7
          return eax;                         // 0x42c4a4..0x42c4aa: ret 8 (eax = vt[0x1c0] result)
        default:
          throw new Error('sub_42c1f6: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // fragment of sub_42c1f6 (jump-table case), not an entry point

    // Port of sub_42c503 — PseudoC-result/sub_42c503.c; ghidra fcn.0042c503.c; disasm 0x42c503
    // vtable slot +0x98 (notification); thiscall (this, s0 = event id read as word, s1 = object), ret 8 (0x42c5f2).
    handleNotification(eventCode: any, sender: any): any {
      const var_100 = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100]
      const var_104 = zeroInit({}, 'CPtr');   // [ebp-0x104] stack CPtr (decision X2 / X3)
      const var_108 = zeroInit({}, 'CPtr');   // [ebp-0x108] stack CPtr (decision X2 / X3)
      const ax = eventCode & 0xffff;               // 0x42c510: mov ax, word [ebp+8] (only ax written)
      let esi: any = sender;                         // 0x42c514: mov esi, [ebp+0xc]
      let eax: any;
      if (ax === 0x3) {                       // 0x42c517..0x42c51b: cmp ax, 3; jne 0x42c53d
        eax = this.field_0xa8;                 // 0x42c51d: mov eax, [ebx+0xa8]
        if (eax) {                            // 0x42c523..0x42c525: test eax, eax; je 0x42c52e
          eax = eax.cancelCommand();        // 0x42c527..0x42c52b: ecx = eax; call [vt+0x7c] (nothing pushed)
        }
        this.field_0xb4 = 0;                   // 0x42c52e: mov dword [ebx+0xb4], 0
        return eax;                           // 0x42c538: jmp 0x42c5ed (eax = 0 or the vt+0x7c result)
      }
      if (ax === 0xa) {                       // 0x42c53d..0x42c541: cmp ax, 0xa; je 0x42c5f5
        eax = this.field_0x14;                 // 0x42c5f5: mov eax, [ebx+0x14]
        if (!eax) return eax;                 // 0x42c5f8..0x42c5fa: test eax, eax; je 0x42c5ed (eax = 0)
        eax = eax.spendFavoursFor(0x12);    // 0x42c5fc..0x42c602: push 0x12; ecx = eax; call [vt+0xbc]
        if (eax === 0) return eax;            // 0x42c608..0x42c60a: test eax, eax; je 0x42c5ed
        // 0x42c60c..0x42c616: lea eax,[ebp-0x108]; push eax; ecx = [ebx+8] (world); call sub_43c150 (ret 4)
        const eax_t = this.field_0x8.copyGameTimeTo(var_108);
        eax = eax_t.getValue();              // 0x42c61b..0x42c61d: mov ecx, eax; call sub_403430
        this.field_0xd4 = eax | 0;             // 0x42c622: mov [ebx+0xd4], eax
        return eax;                           // 0x42c628: jmp 0x42c5ed
      }
      if (ax === 0xb) {                       // 0x42c547..0x42c54b: cmp ax, 0xb; je 0x42c62a
        if (!esi) {                           // 0x42c62a..0x42c62c: test esi, esi; je 0x42c5ed
          // UNVERIFIED: only ax (= 0xb) was written; eax's upper 16 bits are the caller's stale eax.
          return ax;
        }
        let ok: any = 0;                           // 1 = reached 0x42c686
        let ecx: any = this.field_0xb0;             // 0x42c62e: mov ecx, [ebx+0xb0]
        if (ecx === 0 || ecx === 0x1) {       // 0x42c634..0x42c63b: test ecx, ecx; je 0x42c63d; cmp ecx, 1; jne 0x42c64d
          eax = esi.vtbc(0x2c);  // 0x42c63d..0x42c643: push 0x2c; ecx = esi; call [vt+0xbc]
          if (eax !== 0) ok = 1;              // 0x42c649..0x42c64b: test eax, eax; jne 0x42c686
        }
        if (!ok) {
          ecx = this.field_0xb0;               // 0x42c64d: mov ecx, [ebx+0xb0]
          if (ecx === 0x8 || ecx === 0x3 || ecx === 0x2) {   // 0x42c653..0x42c660: cmp 8 / 3 / 2
            eax = esi.vtbc(0x31);   // 0x42c662..0x42c668: push 0x31; ecx = esi; call [vt+0xbc]
            if (eax !== 0) ok = 1;            // 0x42c66e..0x42c670: test eax, eax; jne 0x42c686
          }
        }
        if (!ok) {
          eax = esi.vtb8(0x34);  // 0x42c672..0x42c678: push 0x34; ecx = esi; call [vt+0xb8]
          if (eax === 0) return eax;          // 0x42c67e..0x42c680: test eax, eax; je 0x42c5ed
        }
        // ---- 0x42c686 ----
        // 0x42c686..0x42c68d: push 0x78; call sub_46a378 (operator new); add esp, 4
        esi = zeroInit(crtOperatorNew(0x78), 'CCommandEx_48da88');   // decision X2 (ctor sub_4460c5 = CCommandEx_48da88)
        if (esi) {                            // 0x42c690..0x42c694: mov esi, eax; test esi, esi; je 0x42c6a5
          // 0x42c696..0x42c69e: push 1; push ebx; push [ebx+8]; ecx = esi; call sub_4460c5 (ret 0xc); 0x42c6a3: mov esi, eax
          esi = esi.initCommandEx48da88(this.field_0x8, this, 1);
        }
        // 0x42c6a5..0x42c6af: lea ecx,[ebp-0x104]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4); 0x42c6b4: push dword [eax]
        const t = this.field_0x8.copyGameTimeTo(var_104).field_0x0;
        // 0x42c6b6..0x42c6bc: push 1; push esi; ecx = [ebx+8]; call sub_43af10 (ret 0xc); 0x42c6c1: jmp 0x42c5ed
        return this.field_0x8.scheduleEvent(esi, 1, t);
      }
      if (ax !== 0xc) {                       // 0x42c551..0x42c555: cmp ax, 0xc; jne 0x42c5ed
        // UNVERIFIED: only ax (= (u16)s0) was written; eax's upper 16 bits are the caller's stale eax.
        return ax;
      }
      if (!esi) {                             // 0x42c55b..0x42c55d: test esi, esi; je 0x42c5ed
        // UNVERIFIED: only ax (= 0xc) was written; eax's upper 16 bits are the caller's stale eax.
        return ax;
      }
      eax = esi.vt70(0x30d40);   // 0x42c563..0x42c56c: push 0x30d40; ecx = esi; call [vt+0x70]
      if (eax === 0) return eax;              // 0x42c56f..0x42c571: test eax, eax; je 0x42c5ed
      if (this.field_0x14 === esi) return eax; // 0x42c573..0x42c578: mov ecx, [ebx+0x14]; cmp ecx, esi; je 0x42c5ed
      let show: any = 0;                           // 1 = reached 0x42c59d
      eax = this.field_0x8.getLocalPlayer();        // 0x42c57a..0x42c57d: ecx = [ebx+8]; call sub_43c184
      if (eax === esi) {                      // 0x42c582..0x42c584: cmp eax, esi; je 0x42c59d
        show = 1;
      } else {
        eax = this.getOwner();          // 0x42c586..0x42c58a: ecx = ebx; call [vt+0x78]; 0x42c58d: push eax
        const ecx_p = this.field_0x8.getLocalPlayer();   // 0x42c58e..0x42c596: ecx = [ebx+8]; call sub_43c184; mov ecx, eax
        if (eax === ecx_p) show = 1;          // 0x42c598..0x42c59b: pop eax; cmp eax, ecx; jne 0x42c5d9
      }
      if (show) {
        // ---- 0x42c59d ----
        const name = this.getTypeName();   // 0x42c59d..0x42c5a1: ecx = ebx; call [vt+0x18]; 0x42c5a4: push eax
        // 0x42c5a5..0x42c5ae: push 0x13; push 0x1d; ecx = 0x4a0cc0; call sub_467000 (ret 8)
        const fmt = G.data_4a0cc0.getString(0x1d, 0x13);
        // 0x42c5b3..0x42c5bb: push eax; lea ecx,[ebp-0x100]; push ecx; call sub_46956c (sprintf, caller cleanup)
        sprintf(var_100, fmt, name);
        // 0x42c5c0..0x42c5cb: lea ecx,[ebp-0x100]; push ecx; ecx = ebx; call [vt+0x60] (sub_424230 pops nothing)
        const pos = this.getPosition();
        // 0x42c5ce..0x42c5d6: push eax; push 0; call sub_408a70; add esp, 0x18 (6 slots, incl. sprintf's 3)
        // Stack-sharing (_abi.md §8, 0x42c5d1, proven): the buffer pushed at 0x42c5c6 is sub_408a70's 3rd slot;
        // slots 4..6 are sprintf's leftover args (buf, fmt, name).
        postGameMessage(0, pos, var_100, var_100, fmt, name);
      }
      // ---- 0x42c5d9 ----
      this.setOwner(esi);             // 0x42c5d9..0x42c5de: push esi; ecx = ebx; call [vt+0x74]
      // 0x42c5e1..0x42c5ea: push 0x30d40; ecx = esi; call [vt+0x6c]
      return esi.vt6c(0x30d40);
    }

    // Port of sub_42c6c6 — PseudoC-result/sub_42c6c6.c; ghidra fcn.0042c6c6.c; disasm 0x42c6c6
    // vtable slot +0xc4 (hotkey); thiscall (this, s0 = key char, s1..s3 unread), ret 0x10 (0x42c758). Returns 1.
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any): any {
      if (keyChar === 0x47 || keyChar === 0x67) {     // 0x42c6cf..0x42c6d7: 'G' / 'g' -> 0x42c70d
        this.issueCommand(0);             // 0x42c70d..0x42c713: push 0; ecx = ebx; call [vt+0xbc]
      } else if (keyChar === 0x41 || keyChar === 0x61) {   // 0x42c6d9..0x42c6e1: 'A' / 'a' -> 0x42c71b
        this.issueCommand(1);             // 0x42c71b..0x42c721: push 1; call [vt+0xbc]
      } else if (keyChar === 0x46 || keyChar === 0x66) {   // 0x42c6e3..0x42c6eb: 'F' / 'f' -> 0x42c729
        this.issueCommand(5);             // 0x42c729..0x42c72f: push 5; call [vt+0xbc]
      } else if (keyChar === 0x53 || keyChar === 0x73) {   // 0x42c6ed..0x42c6f5: 'S' / 's' -> 0x42c751 (nothing)
        // 0x42c751
      } else if (keyChar === 0x4e || keyChar === 0x6e) {   // 0x42c6f7..0x42c6ff: 'N' / 'n' -> 0x42c737
        this.issueCommand(3);             // 0x42c737..0x42c73d: push 3; call [vt+0xbc]
      } else if (keyChar === 0x50 || keyChar === 0x70) {   // 0x42c701..0x42c709: 'P' / 'p' -> 0x42c745
        this.issueCommand(2);             // 0x42c745..0x42c74b: push 2; call [vt+0xbc]
      }
      return 1;                               // 0x42c751: mov eax, 1
    }

    // Port of sub_42c760 — PseudoC-result/sub_42c760.c; ghidra fcn.0042c760.c (absent); disasm 0x42c760
    // vtable slot +0xc8 (order on a clicked object); thiscall (this, s0 = target object, s1 = flag), ret 8.
    issueOrderOnTarget(target: any, modifier: any): any {
      // 0x42c76a..0x42c777: ecx = ebx; call [vt+0x18c]; cmp eax, 0xb; jne 0x42c793
      if (this.getUnitType() === 0xb) {
        const pos = target.getPosition();    // 0x42c779..0x42c77d: ecx = esi; call [vt+0x60]; 0x42c780: push eax
        return this.issueCommandAtCell(0, pos); // 0x42c781..0x42c787: push 0; ecx = ebx; call [vt+0xc0]; ret 8
      }
      let order: any = 1;                          // 1 = 0x42c7d0, 0 = 0x42c84e
      if (target.getKind() !== 0) {       // 0x42c793..0x42c79b: ecx = esi; call [vt]; test eax, eax; jne 0x42c7d0
        // fallthrough to 0x42c7d0
      } else if (target.getOwner() === this.field_0x14) {   // 0x42c79d..0x42c7a7: call [vt+0x78]; cmp eax, [ebx+0x14]; je 0x42c7d0
        // 0x42c7d0
      } else if (target.getBusinessCategory() === 0x7) {   // 0x42c7a9..0x42c7b6: call [vt+0x1a8] (nothing pushed); cmp eax, 7; je 0x42c7d0
        // 0x42c7d0
      } else {
        const ecx = this.field_0x14;           // 0x42c7b8: mov ecx, [ebx+0x14]
        if (!ecx) {                           // 0x42c7bb..0x42c7bd: test ecx, ecx; je 0x42c84e
          order = 0;
        } else if ((ecx.isBribePanelEnabled() & 0xffff) !== 0) {   // 0x42c7c3..0x42c7ce: call [vt+0xa0]; test ax, ax; jne 0x42c84e
          order = 0;
        }
      }
      if (order) {
        // ---- 0x42c7d0 ----
        const pos = target.getPosition();    // 0x42c7d0..0x42c7d4: ecx = esi; call [vt+0x60]; 0x42c7d7: push eax
        // 0x42c7d8..0x42c7e4: ecx = ebx; call [vt+0x190]; test eax, eax; je 0x42c818
        if (this.isEnemyAt(pos) !== 0) {
          if (modifier !== 0) {                   // 0x42c7e6..0x42c7ea: cmp dword [ebp+0xc], 0; je 0x42c802
            const pos1 = target.getPosition();    // 0x42c7ec..0x42c7f0: call [vt+0x60]; push eax
            return this.issueCommandAtCell(0x6, pos1);   // 0x42c7f4..0x42c7fa: push 6; ecx = ebx; call [vt+0xc0]
          }
          const pos2 = target.getPosition(); // 0x42c802..0x42c806: call [vt+0x60]; push eax
          return this.issueCommandAtCell(0x1, pos2);   // 0x42c80a..0x42c810: push 1; call [vt+0xc0]
        }
        if (modifier !== 0) {                     // 0x42c818..0x42c81c: cmp dword [ebp+0xc], 0; je 0x42c834
          const pos3 = target.getPosition(); // 0x42c81e..0x42c822: call [vt+0x60]; push eax
          return this.issueCommandAtCell(0x5, pos3);   // 0x42c826..0x42c82c: push 5; call [vt+0xc0]
        }
        const pos4 = target.getPosition();   // 0x42c834..0x42c838: call [vt+0x60]; push eax
        return this.issueCommandAtCell(0x0, pos4);     // 0x42c83c..0x42c842: push 0; call [vt+0xc0]
      }
      // ---- 0x42c84e ----
      const pos5 = target.getPosition();     // 0x42c84e..0x42c852: ecx = esi; call [vt+0x60]; 0x42c855: push eax
      return this.issueCommandAtCell(0x2, pos5);       // 0x42c856..0x42c85c: push 2; ecx = ebx; call [vt+0xc0]; ret 8
    }

    // Port of sub_42c868 — PseudoC-result/sub_42c868.c; ghidra fcn.0042c868.c; disasm 0x42c868
    // vtable slot +0x108; thiscall (this), plain ret. Returns (u16) chop(float32 [0x484030 + type*0x34]).
    getShotsPerAttack(): any {
      const eax = Math.imul(this.field_0xb0, 0x34);  // 0x42c86f..0x42c878: mov eax, [eax+0xb0]; imul eax, eax, 0x34
      // 0x42c87b: fld dword [eax+0x484030] (unit-type table float32, _globals.md l.1226); 0x42c881: call sub_469eda
      return crtFtoUint16(fromDouble(ro_f32(0x484030 + eax)));
    }

    // Port of sub_42c890 — PseudoC-result/sub_42c890.c; ghidra fcn.0042c890.c; disasm 0x42c890
    // vtable slot +0x10c; thiscall (this, s0 = other object), ret 4 (0x42c92a / 0x42c942 / 0x42c95a).
    getMinDamage(target: any): any {
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      // 0x42c89d..0x42c8c9: test esi, esi; je 0x42c945; call [esi vt]; cmp eax, 5; jne 0x42c945;
      //                     call [esi vt+0x18c]; cmp eax, 5; je 0x42c945
      if (target && target.getKind() === 0x5 && target.getUnitType() !== 0x5) {
        // 0x42c8cb..0x42c8d8: ecx = ebx; call [vt+0x18c]; cmp eax, 9; jne 0x42c92d
        if (this.getUnitType() === 0x9) {
          // 0x42c8da..0x42c8e1: lea eax,[ebp-8]; push eax; ecx = [ebx+8]; call sub_43c150 (ret 4); 0x42c8e6: push dword [eax]
          const now = this.field_0x8.copyGameTimeTo(var_8).field_0x0;
          // 0x42c8e8..0x42c8f4: call sub_416790; imul eax, eax, 0x1e; push eax; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4)
          const c1 = var_c.setValue(Math.imul(getBaseTimeInterval(), 0x1e)).field_0x0;   // 0x42c8f9: push dword [eax]
          // 0x42c8fb..0x42c906: push dword [ebx+0xd0]; call sub_402d20; add esp, 8
          const eax_d = addGameTime(this.field_0xd0.field_0x0, c1);
          // 0x42c909..0x42c90d: push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); 0x42c912: push dword [eax]
          const v = var_4.setValue(eax_d).field_0x0;
          // 0x42c914..0x42c91e: call sub_429b50 (v, now); add esp, 8; test eax, eax; je 0x42c92d
          if (isUnsignedGreater(v, now) !== 0) {
            return 0x14;                      // 0x42c920: mov eax, 0x14
          }
        }
        // ---- 0x42c92d ---- eax = type*0x34; mov ax, word [eax+0x484034] (upper 16 bits of eax keep the imul result)
        const eax_1 = Math.imul(this.field_0xb0, 0x34);
        return (eax_1 & 0xffff0000) | ro_u16(0x484034 + eax_1);   // _globals.md l.1227
      }
      // ---- 0x42c945 ---- eax = type*0x34; mov ax, word [eax+0x484038]
      const eax_2 = Math.imul(this.field_0xb0, 0x34);
      return (eax_2 & 0xffff0000) | ro_u16(0x484038 + eax_2);     // _globals.md l.1229
    }

    // Port of sub_42c960 — PseudoC-result/sub_42c960.c; ghidra fcn.0042c960.c; disasm 0x42c960
    // vtable slot +0x110; thiscall (this, s0 = other object), ret 4 (0x42c9fa / 0x42ca12 / 0x42ca2a).
    getMaxDamage(target: any): any {
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      // 0x42c96d..0x42c999: test esi, esi; je 0x42ca15; call [esi vt]; cmp eax, 5; jne 0x42ca15;
      //                     call [esi vt+0x18c]; cmp eax, 5; je 0x42ca15
      if (target && target.getKind() === 0x5 && target.getUnitType() !== 0x5) {
        // 0x42c99b..0x42c9a8: ecx = ebx; call [vt+0x18c]; cmp eax, 9; jne 0x42c9fd
        if (this.getUnitType() === 0x9) {
          // 0x42c9aa..0x42c9b1: lea eax,[ebp-8]; push eax; ecx = [ebx+8]; call sub_43c150 (ret 4); 0x42c9b6: push dword [eax]
          const now = this.field_0x8.copyGameTimeTo(var_8).field_0x0;
          // 0x42c9b8..0x42c9c4: call sub_416790; imul eax, eax, 0x1e; push eax; lea ecx,[ebp-0xc]; call sub_402cb0 (ret 4)
          const c1 = var_c.setValue(Math.imul(getBaseTimeInterval(), 0x1e)).field_0x0;   // 0x42c9c9: push dword [eax]
          // 0x42c9cb..0x42c9d6: push dword [ebx+0xd0]; call sub_402d20; add esp, 8
          const eax_d = addGameTime(this.field_0xd0.field_0x0, c1);
          // 0x42c9d9..0x42c9dd: push eax; lea ecx,[ebp-4]; call sub_402cb0 (ret 4); 0x42c9e2: push dword [eax]
          const v = var_4.setValue(eax_d).field_0x0;
          // 0x42c9e4..0x42c9ee: call sub_429b50 (v, now); add esp, 8; test eax, eax; je 0x42c9fd
          if (isUnsignedGreater(v, now) !== 0) {
            return 0x1e;                      // 0x42c9f0: mov eax, 0x1e
          }
        }
        // ---- 0x42c9fd ---- eax = type*0x34; mov ax, word [eax+0x484036] (upper 16 bits of eax keep the imul result)
        const eax_1 = Math.imul(this.field_0xb0, 0x34);
        return (eax_1 & 0xffff0000) | ro_u16(0x484036 + eax_1);   // _globals.md l.1228
      }
      // ---- 0x42ca15 ---- eax = type*0x34; mov ax, word [eax+0x48403a]
      const eax_2 = Math.imul(this.field_0xb0, 0x34);
      return (eax_2 & 0xffff0000) | ro_u16(0x48403a + eax_2);     // _globals.md l.1230
    }

    // Port of sub_42ca30 — PseudoC-result/sub_42ca30.c; ghidra fcn.0042ca30.c; disasm 0x42ca30
    // vtable slot +0x114; thiscall (this, s0 unread), ret 4 (0x42ca73 / 0x42ca8a).
    getHitChance(distance: any): any {
      const host = this.getHostObject();    // 0x42ca39..0x42ca3d: ecx = ebx; call [vt+0x12c]
      // 0x42ca43..0x42ca4c: ecx = eax; call [vt]; cmp eax, 5; jne 0x42ca76
      if (host.getKind() === 0x5) {
        const eax = Math.imul(this.field_0xb0, 0x34);   // 0x42ca4e..0x42ca54: mov eax, [ebx+0xb0]; imul eax, eax, 0x34
        const v = ro_i16(0x48403c + eax);     // 0x42ca57: movsx eax, word [eax+0x48403c] (_globals.md l.1231)
        // 0x42ca5e..0x42ca61: mov [ebp-8], eax; fild dword [ebp-8]
        // 0x42ca64: fmul dword [0x4846a4] (float32 0.2, _globals.md l.1269); 0x42ca6a: call sub_469eda
        return crtFtoUint16(mul(fromInt32(v), fromDouble(ro_f32(0x4846a4))));
      }
      // ---- 0x42ca76 ---- eax = type*0x34; mov ax, word [eax+0x48403c] (upper 16 bits keep the imul result)
      const eax_1 = Math.imul(this.field_0xb0, 0x34);
      return (eax_1 & 0xffff0000) | ro_u16(0x48403c + eax_1);
    }

    // Port of sub_42ca90 — PseudoC-result/sub_42ca90.c; ghidra fcn.0042ca90.c; disasm 0x42ca90
    // vtable slot +0xf8; thiscall (this), plain ret. Returns movsx word [0x48403e + type*0x34] (max HP).
    getMaxHitPoints(): any {
      const eax = Math.imul(this.field_0xb0, 0x34);  // 0x42ca97..0x42caa0: mov eax, [eax+0xb0]; imul eax, eax, 0x34
      return ro_i16(0x48403e + eax);          // 0x42caa3: movsx eax, word [eax+0x48403e] (_globals.md l.1232)
    }

    // Port of sub_42cab0 — PseudoC-result/sub_42cab0.c; ghidra fcn.0042cab0.c; disasm 0x42cab0
    // vtable slot +0x120; thiscall (this), plain ret.
    getAttackRadius(): any {
      const eax = Math.imul(this.field_0xb0, 0x34);  // 0x42cab7..0x42cac0: mov eax, [eax+0xb0]; imul eax, eax, 0x34
      // 0x42cac3: mov ax, word [eax+0x484056] (_globals.md l.1236); upper 16 bits of eax keep the imul result
      return (eax & 0xffff0000) | ro_u16(0x484056 + eax);
    }

    // Port of sub_42cad0 — PseudoC-result/sub_42cad0.c; ghidra fcn.0042cad0.c; disasm 0x42cad0
    // vtable slot +0x124; thiscall (this), plain ret.
    getScatterChance(): any {
      const eax = Math.imul(this.field_0xb0, 0x34);  // 0x42cad7..0x42cae0: mov eax, [eax+0xb0]; imul eax, eax, 0x34
      // 0x42cae3: mov ax, word [eax+0x484058] (_globals.md l.1237); upper 16 bits of eax keep the imul result
      return (eax & 0xffff0000) | ro_u16(0x484058 + eax);
    }

    // Port of sub_42caf0 — PseudoC-result/sub_42caf0.c; ghidra fcn.0042caf0.c; disasm 0x42caf0
    // vtable slot +0x1c0 (command available?); thiscall (this, s0 = command id read as word), ret 4. Returns 0/1.
    /** Returns 1 if the given command id may be executed by this unit now. */
    canExecuteCommand(commandId: any): any {
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const si = lo16s(commandId);                 // 0x42caf8: mov si, word [ebp+8]
      if (this.field_0xb0 === 0x7) return 0;   // 0x42cafc..0x42cb03: cmp dword [ebx+0xb0], 7; je 0x42cc2c
      if (this.isAlive() === 0) return 0;     // 0x42cb09..0x42cb12: call [vt+0x54]; test eax, eax; je 0x42cc2c
      if (this.getHostObject() === 0) return 0;    // 0x42cb18..0x42cb24: call [vt+0x12c]; test eax, eax; je 0x42cc2c
      const h1 = this.getHostObject();      // 0x42cb2a..0x42cb2e: call [vt+0x12c]
      if (h1.getKind() === 0x5) return 0;      // 0x42cb34..0x42cb3d: ecx = eax; call [vt]; cmp eax, 5; je 0x42cc2c
      const h2 = this.getHostObject();      // 0x42cb43..0x42cb47: call [vt+0x12c]
      if (h2.getKind() === 0xc) return 0;      // 0x42cb4d..0x42cb56: ecx = eax; call [vt]; cmp eax, 0xc; je 0x42cc2c
      // 0x42cb5c..0x42cb67: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x42ccb2
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        // 0x42cb6d..0x42cb7b: push ebx; ecx = ebx; call [vt+0x110]; test ax, ax; jne 0x42cb9b
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (si === 0x1 || si === 0x2 || si === 0x8) return 0;   // 0x42cb7d..0x42cb95: cmp si, 1 / 2 / 8; je 0x42cc2c
        }
        // ---- 0x42cb9b ----
        // 0x42cb9b..0x42cbe4: si == 0 / 1 / 5 / 3 / 6 / 4 / 2 / 8 -> 0x42ccd8
        if (si === 0 || si === 0x1 || si === 0x5 || si === 0x3 || si === 0x6 || si === 0x4 || si === 0x2 || si === 0x8) {
          return 1;
        }
        if (si !== 0xa) return 0;             // 0x42cbea..0x42cbee: cmp si, 0xa; jne 0x42cc2c
        const pl = this.field_0x14;            // 0x42cbf2: mov ecx, [ebx+0x14]
        if (pl.hasFavoursFor(0x12) === 0) return 0;   // 0x42cbf0..0x42cbff: push 0x12; call [vt+0xb8]; test; je 0x42cc2c
        // 0x42cc01..0x42cc08: lea ecx,[ebp-4]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4)
        const eax_t = this.field_0x8.copyGameTimeTo(var_4);
        const now = eax_t.getValue();        // 0x42cc0d..0x42cc0f: mov ecx, eax; call sub_403430; 0x42cc14: push eax
        // 0x42cc15..0x42cc1d: call sub_416790; imul ecx, eax, 0x3c; add ecx, [ebx+0xd4]
        const ecx = (Math.imul(getBaseTimeInterval(), 0x3c) + this.field_0xd4) | 0;
        if ((now | 0) > ecx) return 1;        // 0x42cc23..0x42cc26: pop eax; cmp eax, ecx; jg 0x42ccd8 (signed)
        return 0;                             // 0x42cc2c: xor eax, eax
      }
      // ---- 0x42ccb2 ----
      if (si === 0xb) {                       // 0x42ccb2..0x42ccb6: cmp si, 0xb; je 0x42cc36
        // ---- 0x42cc36 ----
        let ecx: any = this.field_0xb0;             // 0x42cc36: mov ecx, [ebx+0xb0]
        if (ecx === 0 || ecx === 0x1) {       // 0x42cc3c..0x42cc43: test ecx, ecx; je 0x42cc45; cmp ecx, 1; jne 0x42cc5f
          const p0 = this.field_0x8.getLocalPlayer();   // 0x42cc45..0x42cc4f: push 0x2c; ecx = [ebx+8]; call sub_43c184; mov esi, eax
          if (p0.hasFavoursFor(0x2c) !== 0) return 1;   // 0x42cc51..0x42cc5d: call [vt+0xb8]; test; jne 0x42ccd8
        }
        ecx = this.field_0xb0;                 // 0x42cc5f: mov ecx, [ebx+0xb0]
        if (ecx === 0x8 || ecx === 0x3 || ecx === 0x2) {   // 0x42cc65..0x42cc76: cmp 8 / 3 / 2
          const p1 = this.field_0x8.getLocalPlayer();   // 0x42cc78..0x42cc82: push 0x31; ecx = [ebx+8]; call sub_43c184
          if (p1.hasFavoursFor(0x31) !== 0) return 1;   // 0x42cc84..0x42cc90: call [vt+0xb8]; test; jne 0x42ccd8
        }
        const p2 = this.field_0x8.getLocalPlayer(); // 0x42cc92..0x42cc9c: push 0x34; ecx = [ebx+8]; call sub_43c184
        if (p2.hasFavoursFor(0x34) === 0) return 0;     // 0x42cc9e..0x42ccaa: call [vt+0xb8]; test; je 0x42cc2c
        return 1;                             // 0x42ccb0: jmp 0x42ccd8
      }
      if (si !== 0xc) return 0;               // 0x42ccbc..0x42ccc0: cmp si, 0xc; jne 0x42cc2c
      if (this.isInformant() === 0) return 0;    // 0x42ccc6..0x42ccd2: call [vt+0x1e4]; test eax, eax; je 0x42cc2c
      return 1;                               // 0x42ccd8: mov eax, 1
    }

    // Port of sub_42cce5 — PseudoC-result/sub_42cce5.c; ghidra fcn.0042cce5.c; disasm 0x42cce5
    // vtable slot +0x1c4 (command enabled?); thiscall (this, s0 = command id read as word), ret 4. Returns 0/1.
    /** Returns 1 if the command panel shows the button for this command id. */
    hasCommandButton(commandId: any): any {
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const di = lo16s(commandId);                 // 0x42ccef: mov di, word [ebp+8]
      if (this.field_0xb0 === 0x7) return 0;   // 0x42ccf3..0x42ccfa: cmp dword [esi+0xb0], 7; je 0x42ce1e
      if (this.isAlive() === 0) return 0;     // 0x42cd00..0x42cd09: call [vt+0x54]; test eax, eax; je 0x42ce1e
      if (this.getHostObject() === 0) return 0;    // 0x42cd0f..0x42cd1b: call [vt+0x12c]; test eax, eax; je 0x42ce1e
      const h1 = this.getHostObject();      // 0x42cd21..0x42cd25: call [vt+0x12c]
      if (h1.getKind() === 0x5) return 0;      // 0x42cd2b..0x42cd34: ecx = eax; call [vt]; cmp eax, 5; je 0x42ce1e
      const h2 = this.getHostObject();      // 0x42cd3a..0x42cd3e: call [vt+0x12c]
      if (h2.getKind() === 0xc) return 0;      // 0x42cd44..0x42cd4d: ecx = eax; call [vt]; cmp eax, 0xc; je 0x42ce1e
      // 0x42cd53..0x42cd63: ecx = [esi+8]; call sub_43c184; lea ecx,[esi+0x14]; cmp eax, [ecx]; mov [ebp-4], ecx;
      //                     jne 0x42cea4 ([ebp-4] = &this->field_0x14, read in place below)
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        // 0x42cd69..0x42cd77: push esi; ecx = esi; call [vt+0x110]; test ax, ax; jne 0x42cd97
        if ((this.getMaxDamage(this) & 0xffff) === 0) {
          if (di === 0x1 || di === 0x2 || di === 0x8) return 0;   // 0x42cd79..0x42cd91: cmp di, 1 / 2 / 8; je 0x42ce1e
        }
        // ---- 0x42cd97 ----
        if (di === 0x2) {                     // 0x42cd97..0x42cd9f: mov ecx, 2; cmp di, cx; jne 0x42cdb3
          const pl = this.field_0x14;          // 0x42cda1..0x42cda4: mov edx, [ebp-4]; mov ecx, [edx]
          // 0x42cda6..0x42cdb1: call [vt+0xa0]; test ax, ax; je 0x42ce1e
          if ((pl.isBribePanelEnabled() & 0xffff) === 0) return 0;
        }
        // ---- 0x42cdb3 ---- di == 0 / 1 / 2 / 8 -> 0x42ceca
        if (di === 0 || di === 0x1 || di === 0x2 || di === 0x8) return 1;
        if (di !== 0xa) return 0;             // 0x42cdda..0x42cdde: cmp di, 0xa; jne 0x42ce1e
        const pl2 = this.field_0x14;           // 0x42cde2..0x42cde5: mov ecx, [ebp-4]; mov ecx, [ecx]
        if (pl2.hasFavoursFor(0x12) === 0) return 0;   // 0x42cde0..0x42cdf1: push 0x12; call [vt+0xb8]; test; je 0x42ce1e
        // 0x42cdf3..0x42cdfa: lea ecx,[ebp-8]; push ecx; ecx = [esi+8]; call sub_43c150 (ret 4)
        const eax_t = this.field_0x8.copyGameTimeTo(var_8);
        const now = eax_t.getValue();        // 0x42cdff..0x42ce01: mov ecx, eax; call sub_403430; 0x42ce06: push eax
        // 0x42ce07..0x42ce0f: call sub_416790; imul ecx, eax, 0x3c; add ecx, [esi+0xd4]
        const ecx = (Math.imul(getBaseTimeInterval(), 0x3c) + this.field_0xd4) | 0;
        if ((now | 0) > ecx) return 1;        // 0x42ce15..0x42ce18: pop eax; cmp eax, ecx; jg 0x42ceca (signed)
        return 0;                             // 0x42ce1e: xor eax, eax
      }
      // ---- 0x42cea4 ----
      if (di === 0xb) {                       // 0x42cea4..0x42cea8: cmp di, 0xb; je 0x42ce28
        // ---- 0x42ce28 ----
        let ecx: any = this.field_0xb0;             // 0x42ce28: mov ecx, [esi+0xb0]
        if (ecx === 0 || ecx === 0x1) {       // 0x42ce2e..0x42ce35: test ecx, ecx; je 0x42ce37; cmp ecx, 1; jne 0x42ce51
          const p0 = this.field_0x8.getLocalPlayer();   // 0x42ce37..0x42ce41: push 0x2c; ecx = [esi+8]; call sub_43c184; mov edi, eax
          if (p0.hasFavoursFor(0x2c) !== 0) return 1;   // 0x42ce43..0x42ce4f: call [vt+0xb8]; test; jne 0x42ceca
        }
        ecx = this.field_0xb0;                 // 0x42ce51: mov ecx, [esi+0xb0]
        if (ecx === 0x8 || ecx === 0x3 || ecx === 0x2) {   // 0x42ce57..0x42ce68: cmp 8 / 3 / 2
          const p1 = this.field_0x8.getLocalPlayer();   // 0x42ce6a..0x42ce74: push 0x31; ecx = [esi+8]; call sub_43c184
          if (p1.hasFavoursFor(0x31) !== 0) return 1;   // 0x42ce76..0x42ce82: call [vt+0xb8]; test; jne 0x42ceca
        }
        const p2 = this.field_0x8.getLocalPlayer(); // 0x42ce84..0x42ce8e: push 0x34; ecx = [esi+8]; call sub_43c184
        if (p2.hasFavoursFor(0x34) === 0) return 0;     // 0x42ce90..0x42ce9c: call [vt+0xb8]; test; je 0x42ce1e
        return 1;                             // 0x42cea2: jmp 0x42ceca
      }
      if (di !== 0xc) return 0;               // 0x42ceae..0x42ceb2: cmp di, 0xc; jne 0x42ce1e
      if (this.isInformant() === 0) return 0;    // 0x42ceb8..0x42cec4: call [vt+0x1e4]; test eax, eax; je 0x42ce1e
      return 1;                               // 0x42ceca: mov eax, 1
    }

    // Port of sub_42ced7 — PseudoC-result/sub_42ced7.c; ghidra fcn.0042ced7.c; disasm 0x42ced7
    // vtable slot +0x1e4; thiscall (this), plain ret. Returns field_0xd8 == 2000000 (sentinel, Mobiles.md §5 0xd8).
    /** Returns 1 if the exposure time is the 2000000 informant sentinel. */
    isInformant(): any {
      // 0x42cee1..0x42cef2: cmp dword [eax+0xd8], 0x1e8480; mov eax, 1; je 0x42cef4; xor eax, eax
      if (this.field_0xd8 === 0x1e8480) return 1;
      return 0;
    }

    // Port of sub_42cef8 — PseudoC-result/sub_42cef8.c; ghidra fcn.0042cef8.c; disasm 0x42cef8..0x42d24d
    // vtable slot +0xd0 (selection / order acknowledgement sound); thiscall (this, s0 = event read as word), ret 4.
    // Jump tables 0x4846a8, 0x4846dc, 0x48470c, 0x484740 are dispatched on the target read from the image (§ header).
    playEventSound(eventId: any): any {
      const eax = lo16s(eventId);                // 0x42ceff: movsx eax, word [ebp+8]
      let ebx: any;
      if (eax === 0x1) {                      // 0x42cf03..0x42cf06: cmp eax, 1; je 0x42cf16
        // 0x42cf16..0x42cf35: ecx = [esi+8]; call sub_43c184; cmp eax, [esi+0x14]; jne 0x42cf3b;
        //                     cmp dword [esi+0xb0], 7; je 0x42cf3b; call [vt+0x54]; test eax, eax; jne 0x42d18e
        if (this.field_0x8.getLocalPlayer() === this.field_0x14 && this.field_0xb0 !== 0x7 && this.isAlive() !== 0) {
          // ---- 0x42d18e ----
          ebx = (this.field_0xb0 - 1) | 0;     // 0x42d18e..0x42d194: mov ebx, [esi+0xb0]; sub ebx, 1
          // 0x42d197..0x42d19a: cmp ebx, 0xb; ja 0x42d23a (unsigned); 0x42d1a0: jmp dword [4*ebx + 0x484740]
          const tgt = ugt(ebx, 0xb) ? 0x42d23a : ro_u32(0x484740 + ebx * 4);
          switch (tgt) {
            case 0x42d1a7: playGameSound(0x5d, 0); break;    // 0x42d1a7..0x42d1b0: push 0; push 0x5d; call; add esp, 8
            case 0x42d1b5: playGameSound(0x7d, 0); break;    // 0x42d1b5..0x42d1be
            case 0x42d1c3: playGameSound(0x92, 0); break;    // 0x42d1c3..0x42d1cf
            case 0x42d1d4: playGameSound(0x9e, 0); break;    // 0x42d1d4..0x42d1e0
            case 0x42d1e5: playGameSound(0x71, 0); break;    // 0x42d1e5..0x42d1ee
            case 0x42d1f3: playGameSound(0xb6, 0); break;    // 0x42d1f3..0x42d1ff
            case 0x42d204: playGameSound(0x36, 0); break;    // 0x42d204..0x42d20d
            case 0x42d215: playGameSound(0x6c, 0); break;    // 0x42d215..0x42d21e
            case 0x42d226: playGameSound(0xaa, 0); break;    // 0x42d226..0x42d232
            case 0x42d23a: playGameSound(0xc2, 0); break;    // 0x42d23a..0x42d246 (default)
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 12 dwords of table 0x484740 (image) are case targets above
          }
          // 0x42d1b3 etc.: jmp 0x42d188. sub_408a92 returns none:
          // eax not set: original returns sub_408a92's leftover eax (UNVERIFIED for any caller that uses it)
          return;
        }
        // ---- 0x42cf3b ----
        const eax_t = this.field_0xb0;         // 0x42cf3b: mov eax, [esi+0xb0]
        if (eax_t === 0x7) return eax_t;      // 0x42cf41..0x42cf44: cmp eax, 7; je 0x42d188 (eax = 7)
        ebx = eax_t;                          // 0x42cf4a: mov ebx, eax
        // 0x42cf4c..0x42cf4f: cmp ebx, 0xc; ja 0x42cfdf (unsigned); 0x42cf55: jmp dword [4*ebx + 0x4846a8]
        const tgt = ugt(ebx, 0xc) ? 0x42cfdf : ro_u32(0x4846a8 + ebx * 4);
        switch (tgt) {
          case 0x42cf5c: playGameSound(0x7e, 0); break;      // 0x42cf5c..0x42cf65
          case 0x42cf6d: playGameSound(0x93, 0); break;      // 0x42cf6d..0x42cf79
          case 0x42cf81: playGameSound(0x9f, 0); break;      // 0x42cf81..0x42cf8d
          case 0x42cf95: playGameSound(0xb7, 0); break;      // 0x42cf95..0x42cfa1
          case 0x42cfa9: playGameSound(0x5e, 0); break;      // 0x42cfa9..0x42cfb2
          case 0x42cfba: playGameSound(0x6d, 0); break;      // 0x42cfba..0x42cfc3
          case 0x42cfcb: playGameSound(0xab, 0); break;      // 0x42cfcb..0x42cfd7
          case 0x42cfdf: playGameSound(0xc3, 0); break;      // 0x42cfdf..0x42cfeb (default)
          default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 13 dwords of table 0x4846a8 (image) are case targets above
        }
        // jmp 0x42d188. eax not set: original returns sub_408a92's leftover eax (sub_408a92 returns none)
        return;
      }
      if (eax === 0x2) {                      // 0x42cf08..0x42cf0b: cmp eax, 2; je 0x42cff3
        const t = readTickCount();               // 0x42cff3: call sub_408b87
        // 0x42cff8..0x42d006: mov ecx, [esi+0xe0]; add ecx, 0x3e8; cmp eax, ecx; jge 0x42d0bc (signed)
        if ((t | 0) < ((this.field_0xe0 + 0x3e8) | 0)) {
          ebx = this.field_0xb0;               // 0x42d00c: mov ebx, [esi+0xb0]
          // 0x42d012..0x42d015: cmp ebx, 0xb; ja 0x42d0a8 (unsigned); 0x42d01b: jmp dword [4*ebx + 0x4846dc]
          const tgt = ugt(ebx, 0xb) ? 0x42d0a8 : ro_u32(0x4846dc + ebx * 4);
          switch (tgt) {
            case 0x42d022: playGameSound(0xa7, 0); break;    // 0x42d022..0x42d02e
            case 0x42d036: playGameSound(0x7a, 0); break;    // 0x42d036..0x42d03f
            case 0x42d047: playGameSound(0x67, 0); break;    // 0x42d047..0x42d050
            case 0x42d058: playGameSound(0xbf, 0); break;    // 0x42d058..0x42d064
            case 0x42d06c: playGameSound(0x8f, 0); break;    // 0x42d06c..0x42d078
            case 0x42d080: playGameSound(0x9b, 0); break;    // 0x42d080..0x42d08c
            case 0x42d094: playGameSound(0xb3, 0); break;    // 0x42d094..0x42d0a0
            case 0x42d0a8: playGameSound(0xcb, 0); break;    // 0x42d0a8..0x42d0b4 (default)
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 12 dwords of table 0x4846dc (image) are case targets above
          }
        } else {
          ebx = this.field_0xb0;               // 0x42d0bc: mov ebx, [esi+0xb0]
          // 0x42d0c2..0x42d0c5: cmp ebx, 0xc; ja 0x42d162 (unsigned); 0x42d0cb: jmp dword [4*ebx + 0x48470c]
          const tgt = ugt(ebx, 0xc) ? 0x42d162 : ro_u32(0x48470c + ebx * 4);
          switch (tgt) {
            case 0x42d0d2: playGameSound(0x66, 0); break;    // 0x42d0d2..0x42d0db
            case 0x42d0e3: playGameSound(0x8e, 0); break;    // 0x42d0e3..0x42d0ef
            case 0x42d0f4: playGameSound(0x9a, 0); break;    // 0x42d0f4..0x42d0ff
            case 0x42d105: playGameSound(0xa6, 0); break;    // 0x42d105..0x42d111
            case 0x42d116: playGameSound(0x79, 0); break;    // 0x42d116..0x42d11f
            case 0x42d124: playGameSound(0xbe, 0); break;    // 0x42d124..0x42d130
            case 0x42d135: playGameSound(0x37, 0); break;    // 0x42d135..0x42d13e
            case 0x42d143: playGameSound(0x6f, 0); break;    // 0x42d143..0x42d14c
            case 0x42d151: playGameSound(0xb2, 0); break;    // 0x42d151..0x42d15d
            case 0x42d162: playGameSound(0xca, 0); break;    // 0x42d162..0x42d16e (default)
            default: throw new Error('sub_42cef8: unexpected jump target 0x' + tgt.toString(16));   // unreachable: all 13 dwords of table 0x48470c (image) are case targets above
          }
        }
        // ---- 0x42d171 ----
        const eax_2 = readTickCount();           // 0x42d171: call sub_408b87
        this.field_0xe0 = eax_2 | 0;           // 0x42d176: mov [esi+0xe0], eax
        return eax_2;                         // 0x42d17c: jmp 0x42d188
      }
      // ---- 0x42d17e ---- push dword [ebp+8]; ecx = esi; call sub_438605 (CMapObject base, ret 4)
      return super.playEventSound(eventId);
    }

    // Port of sub_42d250 — PseudoC-result/sub_42d250.c; ghidra fcn.0042d250.c; disasm 0x42d250
    // vtable slot +0x144; thiscall (this, s0 = object, s1 = flag), ret 8. Returns 0 / 1 / 2.
    classifyMoveTarget(cell: any, checkEnterable: any): any {
      const eax = this.field_0xb8;             // 0x42d256: mov eax, [ebx+0xb8]
      // 0x42d25c..0x42d27d: test eax, eax; je 0x42d289; call [eax vt+0x54]; test; je 0x42d289;
      //                     push [ebx+0xb8]; ecx = ebx; call [vt+0x118]; test; je 0x42d289
      if (eax && eax.isAlive() !== 0 && this.isTargetInRange(this.field_0xb8) !== 0) {
        return 1;                             // 0x42d27f: mov eax, 1
      }
      // ---- 0x42d289 ----
      if (checkEnterable !== 0) {                       // 0x42d289..0x42d28d: cmp dword [ebp+0xc], 0; je 0x42d2a0
        // 0x42d28f..0x42d29e: push [ebp+8]; ecx = ebx; call [vt+0x160]; test eax, eax; je 0x42d2b0
        if (this.isCellFreeOfIdleUnits(cell) === 0) return 0;
      }
      // ---- 0x42d2a0 ---- ecx = [ebp+8]; call [vt+0x158]; cmp eax, 1; je 0x42d2b7
      if (cell.vt158() === 0x1) return 2;   // 0x42d2b7: mov eax, 2
      return 0;                               // 0x42d2b0: xor eax, eax
    }

    // Port of sub_42d2c1 — PseudoC-result/sub_42d2c1.c; ghidra fcn.0042d2c1.c; disasm 0x42d2c1..0x42d5e3
    // vtable slot +0x10 (command panel + portrait); thiscall (this, s0 = panel object, s1 = alt flag), ret 8.
    // sub_437760 / sub_4383b0 do not read ecx (_abi.json); the original loads ecx = s0 before each call.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // Dword tables indexed [4*ecx + table] with ecx = [ebx+0xb0] (read-only, _globals.md l.1251..1259).
      // 0x42d2cb..0x42d2d6: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x42d3b0
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        if (this.hasCommandButton(0) !== 0) {   // 0x42d2dc..0x42d2ea: push 0; call [vt+0x1c4]; test; jne 0x42d461
          if (shiftHeld !== 0) {                   // 0x42d461..0x42d465: cmp dword [ebp+0xc], 0; je 0x42d492
            // 0x42d467..0x42d488: push movsx byte [0x4842d9]; push [0x4a137c]; push [4*type+0x4843e8]; push 0; push 5
            setGameHudButton(0x5, 0, ro_u32(0x4843e8 + this.field_0xb0 * 4), G.data_4a137c, ro_i8(0x4842d9));
          } else {
            // 0x42d492..0x42d4b3: push movsx byte [0x4842d4]; push [0x4a1368]; push [4*type+0x4842e4]; push 0; push 0
            setGameHudButton(0, 0, ro_u32(0x4842e4 + this.field_0xb0 * 4), G.data_4a1368, ro_i8(0x4842d4));
          }
        } else {
          clearGameHudButton(0);                      // 0x42d2f0..0x42d2f4: push 0; ecx = esi; call sub_437760
        }
        // ---- 0x42d2f9 ----
        if (this.hasCommandButton(1) !== 0) {   // 0x42d2f9..0x42d307: push 1; call [vt+0x1c4]; test; jne 0x42d4bd
          if (shiftHeld !== 0) {                   // 0x42d4bd..0x42d4c1: cmp dword [ebp+0xc], 0; je 0x42d4ee
            // 0x42d4c3..0x42d4e4: push movsx byte [0x4842da]; push [0x4a1380]; push [4*type+0x48441c]; push 1; push 6
            setGameHudButton(0x6, 0x1, ro_u32(0x48441c + this.field_0xb0 * 4), G.data_4a1380, ro_i8(0x4842da));
          } else {
            // 0x42d4ee..0x42d50f: push movsx byte [0x4842d5]; push [0x4a136c]; push [4*type+0x484318]; push 1; push 1
            setGameHudButton(0x1, 0x1, ro_u32(0x484318 + this.field_0xb0 * 4), G.data_4a136c, ro_i8(0x4842d5));
          }
        } else {
          clearGameHudButton(1);                      // 0x42d30d..0x42d311: push 1; call sub_437760
        }
        // ---- 0x42d316 ----
        if (this.hasCommandButton(2) !== 0) {   // 0x42d316..0x42d324: push 2; call [vt+0x1c4]; test; jne 0x42d519
          // 0x42d519..0x42d53a: push movsx byte [0x4842d6]; push [0x4a1370]; push [4*type+0x48434c]; push 2; push 2
          setGameHudButton(0x2, 0x2, ro_u32(0x48434c + this.field_0xb0 * 4), G.data_4a1370, ro_i8(0x4842d6));
        } else {
          clearGameHudButton(2);                      // 0x42d32a..0x42d32e: push 2; call sub_437760
        }
        // ---- 0x42d333 ----
        if (this.hasCommandButton(3) !== 0) {   // 0x42d333..0x42d341: push 3; call [vt+0x1c4]; test; jne 0x42d544
          // 0x42d544..0x42d565: push movsx byte [0x4842d7]; push [0x4a1374]; push [4*type+0x484380]; push 3; push 3
          setGameHudButton(0x3, 0x3, ro_u32(0x484380 + this.field_0xb0 * 4), G.data_4a1374, ro_i8(0x4842d7));
        } else {
          clearGameHudButton(3);                      // 0x42d347..0x42d34b: push 3; call sub_437760
        }
        // ---- 0x42d350 ----
        if (this.hasCommandButton(0xa) !== 0) {   // 0x42d350..0x42d35e: push 0xa; call [vt+0x1c4]; test; jne 0x42d56f
          // 0x42d56f..0x42d590: push movsx byte [0x4842de]; push [0x4a1390]; push [4*type+0x4844ec]; push 4; push 0xa
          setGameHudButton(0xa, 0x4, ro_u32(0x4844ec + this.field_0xb0 * 4), G.data_4a1390, ro_i8(0x4842de));
        } else {
          clearGameHudButton(4);                      // 0x42d364..0x42d368: push 4; call sub_437760
        }
        // ---- 0x42d36d ----
        if (this.hasCommandButton(0x8) !== 0) {   // 0x42d36d..0x42d37b: push 8; call [vt+0x1c4]; test; je 0x42d3a5
          // 0x42d37d..0x42d39e: push movsx byte [0x4842dc]; push [0x4a1388]; push [4*type+0x484484]; push 5; push 8
          setGameHudButton(0x8, 0x5, ro_u32(0x484484 + this.field_0xb0 * 4), G.data_4a1388, ro_i8(0x4842dc));
        } else {
          clearGameHudButton(5);                      // 0x42d3a5..0x42d3a9: push 5; call sub_437760
        }
        // 0x42d3a3 / 0x42d3ae: jmp 0x42d40e
      } else {
        // ---- 0x42d3b0 ----
        if (this.hasCommandButton(0xb) !== 0) {   // 0x42d3b0..0x42d3be: push 0xb; call [vt+0x1c4]; test; jne 0x42d59a
          // 0x42d59a..0x42d5b3: push movsx byte [0x4842d9]; push [0x4a1394]; push 0xad8; push 0; push 0xb
          setGameHudButton(0xb, 0, 0xad8, G.data_4a1394, ro_i8(0x4842d9));
        } else {
          clearGameHudButton(0);                      // 0x42d3c4..0x42d3c8: push 0; call sub_437760
        }
        // ---- 0x42d3cd ----
        if (this.hasCommandButton(0xc) !== 0) {   // 0x42d3cd..0x42d3db: push 0xc; call [vt+0x1c4]; test; jne 0x42d5bd
          // 0x42d5bd..0x42d5de: push movsx byte [0x4842d9]; push [0x4a1398]; push [4*type+0x4844ec]; push 1; push 0xc
          setGameHudButton(0xc, 0x1, ro_u32(0x4844ec + this.field_0xb0 * 4), G.data_4a1398, ro_i8(0x4842d9));
        } else {
          clearGameHudButton(1);                      // 0x42d3e1..0x42d3e5: push 1; call sub_437760
        }
        // ---- 0x42d3ea ----
        clearGameHudButton(2);                        // 0x42d3ea..0x42d3ee
        clearGameHudButton(3);                        // 0x42d3f3..0x42d3f7
        clearGameHudButton(4);                        // 0x42d3fc..0x42d400
        clearGameHudButton(5);                        // 0x42d405..0x42d409
      }
      // ---- 0x42d40e ----
      const ecx = this.field_0xbc;             // 0x42d40e: mov ecx, [ebx+0xbc]
      if (ecx >= 0xc && ecx <= 0x1b) {        // 0x42d414..0x42d41c: cmp ecx, 0xc; jl 0x42d43c; cmp ecx, 0x1b; jg 0x42d43c
        // 0x42d41e..0x42d42e: push 0; push 0x1e8; push 0x113; ecx = ebx; call [vt+0x68]
        // Stack-sharing (_abi.md §8, 0x42d435, proven): vt+0x68 (sub_42d8d0) pops nothing, so the three pushes become
        // sub_437780's s1..s3.
        const eax = this.getSpriteId();
        // 0x42d431..0x42d435: cwde; push eax; ecx = esi; call sub_437780 (ret 0x10)
        return surface.drawSprite(lo16s(eax), 0x113, 0x1e8, 0);
      }
      // ---- 0x42d43c ---- push -1; push 0x1e8; push 0x113; ecx = ebx; call [vt+0x128]
      // Stack-sharing (_abi.md §8, 0x42d456, proven): vt+0x128 (sub_42eb70) pops nothing.
      const eax_1 = this.getPortraitSprite();
      // 0x42d452..0x42d456: cwde; push eax; ecx = esi; call sub_437780 (ret 0x10)
      return surface.drawSprite(lo16s(eax_1), 0x113, 0x1e8, -1);
    }

    // Port of sub_42d5e8 — PseudoC-result/sub_42d5e8.c; ghidra fcn.0042d5e8.c; disasm 0x42d5e8..0x42d886
    // vtable slot +0xb0 (command panel); thiscall (this, s0 = panel object, s1 = alt flag), ret 8; returns none.
    // sub_437760 / sub_4383b0 do not read ecx (_abi.json); the original loads ecx = s0 before each call.
    drawGroupPanel(surface: any, shiftHeld: any): any {
      // 0x42d5ef: mov esi, [ebp+8] (s0 is only loaded into ecx for sub_437760 / sub_4383b0, which do not read it)
      // Dword tables indexed [4*ecx + table] with ecx = [ebx+0xb0] (read-only, _globals.md l.1251..1259).
      // 0x42d5f2..0x42d5fd: ecx = [ebx+8]; call sub_43c184; cmp eax, [ebx+0x14]; jne 0x42d6d7
      if (this.field_0x8.getLocalPlayer() === this.field_0x14) {
        if (this.hasCommandButton(0) !== 0) {   // 0x42d603..0x42d611: push 0; call [vt+0x1c4]; test; jne 0x42d727
          if (shiftHeld !== 0) {                   // 0x42d727..0x42d72b: cmp dword [ebp+0xc], 0; je 0x42d758
            // 0x42d72d..0x42d74e: push movsx byte [0x4842d9]; push [0x4a137c]; push [4*type+0x4843e8]; push 0; push 5
            setGameHudButton(0x5, 0, ro_u32(0x4843e8 + this.field_0xb0 * 4), G.data_4a137c, ro_i8(0x4842d9));
          } else {
            // 0x42d758..0x42d779: push movsx byte [0x4842d4]; push [0x4a1368]; push [4*type+0x4842e4]; push 0; push 0
            setGameHudButton(0, 0, ro_u32(0x4842e4 + this.field_0xb0 * 4), G.data_4a1368, ro_i8(0x4842d4));
          }
        } else {
          clearGameHudButton(0);                      // 0x42d617..0x42d61b: push 0; ecx = esi; call sub_437760
        }
        // ---- 0x42d620 ----
        if (this.hasCommandButton(1) !== 0) {   // 0x42d620..0x42d62e: push 1; call [vt+0x1c4]; test; jne 0x42d783
          if (shiftHeld !== 0) {                   // 0x42d783..0x42d787: cmp dword [ebp+0xc], 0; je 0x42d7b4
            // 0x42d789..0x42d7aa: push movsx byte [0x4842da]; push [0x4a1380]; push [4*type+0x48441c]; push 1; push 6
            setGameHudButton(0x6, 0x1, ro_u32(0x48441c + this.field_0xb0 * 4), G.data_4a1380, ro_i8(0x4842da));
          } else {
            // 0x42d7b4..0x42d7d5: push movsx byte [0x4842d5]; push [0x4a136c]; push [4*type+0x484318]; push 1; push 1
            setGameHudButton(0x1, 0x1, ro_u32(0x484318 + this.field_0xb0 * 4), G.data_4a136c, ro_i8(0x4842d5));
          }
        } else {
          clearGameHudButton(1);                      // 0x42d634..0x42d638: push 1; call sub_437760
        }
        // ---- 0x42d63d ----
        if (this.hasCommandButton(2) !== 0) {   // 0x42d63d..0x42d64b: push 2; call [vt+0x1c4]; test; jne 0x42d7df
          // 0x42d7df..0x42d800: push movsx byte [0x4842d6]; push [0x4a1370]; push [4*type+0x48434c]; push 2; push 2
          setGameHudButton(0x2, 0x2, ro_u32(0x48434c + this.field_0xb0 * 4), G.data_4a1370, ro_i8(0x4842d6));
        } else {
          clearGameHudButton(2);                      // 0x42d651..0x42d655: push 2; call sub_437760
        }
        // ---- 0x42d65a ----
        if (this.hasCommandButton(3) !== 0) {   // 0x42d65a..0x42d668: push 3; call [vt+0x1c4]; test; jne 0x42d80a
          // 0x42d80a..0x42d82b: push movsx byte [0x4842d7]; push [0x4a1374]; push [4*type+0x484380]; push 3; push 3
          setGameHudButton(0x3, 0x3, ro_u32(0x484380 + this.field_0xb0 * 4), G.data_4a1374, ro_i8(0x4842d7));
        } else {
          clearGameHudButton(3);                      // 0x42d66e..0x42d672: push 3; call sub_437760
        }
        // ---- 0x42d677 ----
        if (this.hasCommandButton(0xa) !== 0) {   // 0x42d677..0x42d685: push 0xa; call [vt+0x1c4]; test; jne 0x42d835
          // 0x42d835..0x42d856: push movsx byte [0x4842de]; push [0x4a1390]; push [4*type+0x4844ec]; push 4; push 0xa
          setGameHudButton(0xa, 0x4, ro_u32(0x4844ec + this.field_0xb0 * 4), G.data_4a1390, ro_i8(0x4842de));
        } else {
          clearGameHudButton(4);                      // 0x42d68b..0x42d68f: push 4; call sub_437760
        }
        // ---- 0x42d694 ----
        if (this.hasCommandButton(0x8) !== 0) {   // 0x42d694..0x42d6a2: push 8; call [vt+0x1c4]; test; je 0x42d6cc
          // 0x42d6a4..0x42d6c5: push movsx byte [0x4842dc]; push [0x4a1388]; push [4*type+0x484484]; push 5; push 8
          setGameHudButton(0x8, 0x5, ro_u32(0x484484 + this.field_0xb0 * 4), G.data_4a1388, ro_i8(0x4842dc));
        } else {
          clearGameHudButton(5);                      // 0x42d6cc..0x42d6d0: push 5; call sub_437760
        }
        // 0x42d6ca / 0x42d6d5: jmp 0x42d721
      } else {
        // ---- 0x42d6d7 ----
        if (this.hasCommandButton(0xb) !== 0) {   // 0x42d6d7..0x42d6e5: push 0xb; call [vt+0x1c4]; test; jne 0x42d860
          // 0x42d860..0x42d881: push movsx byte [0x4842d9]; push [0x4a137c]; push [4*type+0x4843e8]; push 0; push 0xb
          setGameHudButton(0xb, 0, ro_u32(0x4843e8 + this.field_0xb0 * 4), G.data_4a137c, ro_i8(0x4842d9));
        } else {
          clearGameHudButton(0);                      // 0x42d6eb..0x42d6ef: push 0; call sub_437760
        }
        // ---- 0x42d6f4 ----
        clearGameHudButton(1);                        // 0x42d6f4..0x42d6f8
        clearGameHudButton(2);                        // 0x42d6fd..0x42d701
        clearGameHudButton(3);                        // 0x42d706..0x42d70a
        clearGameHudButton(4);                        // 0x42d70f..0x42d713
        clearGameHudButton(5);                        // 0x42d718..0x42d71c
      }
      // ---- 0x42d721 ---- ret 8
      // eax not set: original returns caller's stale eax
      return;
    }

    // Port of sub_42d890 — PseudoC-result/sub_42d890.c; ghidra fcn.0042d890.c; disasm 0x42d890
    // vtable slot +0xac; thiscall (this, s0 = command id), ret 4. Returns 0/1.
    isCommandEnabled(commandId: any): any {
      // 0x42d898..0x42d8a8: push dword [ebp+8]; call [vt+0x1c0]; test eax, eax; je 0x42d8ba
      if (this.canExecuteCommand(commandId) === 0) return 0;
      const ebx = lo16s(commandId);                // 0x42d8aa: movsx ebx, word [ebp+8]
      if (ugt(ebx, 0x8)) return 0;            // 0x42d8ae..0x42d8b1: cmp ebx, 8; ja 0x42d8ba (unsigned)
      // 0x42d8b3: jmp dword [4*ebx + 0x484770]
      switch (ro_u32(0x484770 + ebx * 4)) {
        case 0x42d8c3: return 1;              // 0x42d8c3: mov eax, 1
        case 0x42d8ba: return 0;              // 0x42d8ba: xor eax, eax
        default: throw new Error('sub_42d890: unexpected jump target');   // unreachable: the 9 dwords of table 0x484770 (image) are 0x42d8c3/0x42d8ba only
      }
    }

    // Port of sub_42d8d0 — PseudoC-result/sub_42d8d0.c; ghidra fcn.0042d8d0.c (absent); disasm 0x42d8d0..0x42e380
    // vtable slot +0x68 (sprite index for the current state); thiscall (this), plain `ret`, caller cleanup.
    // The original is a web of jump tables and shared tails; it is mirrored as a block dispatcher: `L` holds the address
    // of the next basic block (jump-table targets are read from the image with ro_u32), each `case` is one block.
    // Locals: [ebp-0x68] var_68, [ebp-0x66] var_66, [ebp-0x64] var_64 (int16, all zeroed at 0x42d8dc..0x42d8e4);
    // [ebp-0x60] var_60 / [ebp-0x5c] var_5c = the edx:eax result of obj->vt[0x170]() (words [ebp-0x60], [ebp-0x5e],
    // [ebp-0x5a] are read).
    getSpriteId(): any {
      let eax: any = 0;                            // 0x42d8da: xor eax, eax
      let var_68: any = 0;                         // 0x42d8dc: mov word [ebp-0x68], ax
      let var_66: any = 0;                         // 0x42d8e0: mov word [ebp-0x66], ax
      let var_64: any = 0;                         // 0x42d8e4: mov word [ebp-0x64], ax
      let var_60: any = 0;                         // [ebp-0x60] (dword; written before every read)
      let var_5c: any = 0;                         // [ebp-0x5c] (dword; written before every read)
      let ebx: any;
      let ecx: any;
      let edx: any;
      let L: any;
      // 0x42d8e8..0x42d8f1: mov ebx, [esi+0xbc]; sub ebx, 1; cmp ebx, 7; ja 0x42e249 (unsigned)
      ebx = (this.field_0xbc - 1) | 0;
      L = ugt(ebx, 7) ? 0x42e249 : ro_u32(0x484794 + ebx * 4); // 0x42d8fa: jmp [4*ebx + 0x484794]
      for (;;) {
        switch (L) {
          // ---- entry jump table 0x484794 targets ----
          case 0x42e1ff:
            var_68 = 0x1;                     // 0x42e1ff: mov word [ebp-0x68], 1
            L = 0x42d907; continue;           // 0x42e205: jmp 0x42d907
          case 0x42e1f4:
            var_68 = 0x3;                     // 0x42e1f4: mov word [ebp-0x68], 3
            L = 0x42d907; continue;           // 0x42e1fa: jmp 0x42d907
          case 0x42d901:
            var_68 = 0x2;                     // 0x42d901: mov word [ebp-0x68], 2
            L = 0x42d907; continue;           // falls through to 0x42d907
          case 0x42e22c:
            eax = (eax + 1) | 0;              // 0x42e22c: inc eax (eax = 0 from 0x42d8da → 1)
            var_68 = (eax << 16) >> 16;       // 0x42e22d: mov word [ebp-0x68], ax
            var_66 = (eax << 16) >> 16;       // 0x42e231: mov word [ebp-0x66], ax
            L = 0x42d907; continue;           // 0x42e235: jmp 0x42d907
          case 0x42e23a:
            var_68 = (eax << 16) >> 16;       // 0x42e23a: mov word [ebp-0x68], ax (ax = 0 from 0x42d8da)
            var_66 = 0x1;                     // 0x42e23e: mov word [ebp-0x66], 1
            L = 0x42d907; continue;           // 0x42e244: jmp 0x42d907
          case 0x42e21b:
            var_68 = 0x3;                     // 0x42e21b: mov word [ebp-0x68], 3
            var_66 = 0x1;                     // 0x42e221: mov word [ebp-0x66], 1
            L = 0x42d907; continue;           // 0x42e227: jmp 0x42d907
          case 0x42e20a:
            var_68 = 0x2;                     // 0x42e20a: mov word [ebp-0x68], 2
            var_66 = 0x1;                     // 0x42e210: mov word [ebp-0x66], 1
            L = 0x42d907; continue;           // 0x42e216: jmp 0x42d907
          case 0x42e249:
            eax = this.field_0xbc;             // 0x42e249: mov eax, [esi+0xbc]
            if (eax < 0xc) { L = 0x42d907; continue; }   // 0x42e24f..0x42e252: cmp eax, 0xc; jl 0x42d907
            if (eax >= 0x1b) { L = 0x42d907; continue; } // 0x42e258..0x42e25b: cmp eax, 0x1b; jge 0x42d907
            eax = this.field_0x8.getLocalPlayer();  // 0x42e261..0x42e264: ecx = [esi+8]; call sub_43c184
            if (eax === this.field_0x14) { L = 0x42e280; continue; } // 0x42e269..0x42e26c: cmp eax, [esi+0x14]; je
            eax = this.isDisguised();     // 0x42e26e..0x42e272: ecx = esi; call [vt+0x1d8]
            if (eax === 0) { L = 0x42dd5a; continue; }   // 0x42e278..0x42e27a: test eax, eax; je 0x42dd5a
            L = 0x42e280; continue;
          case 0x42e280:
            ebx = this.field_0xb0;             // 0x42e280: mov ebx, [esi+0xb0]
            // 0x42e286..0x42e28f: cmp ebx, 0xc; ja 0x42dd4f (unsigned); jmp [4*ebx + 0x484978]
            L = ugt(ebx, 0xc) ? 0x42dd4f : ro_u32(0x484978 + ebx * 4);
            continue;
          case 0x42e296: return 0x9fe;        // 0x42e296: mov eax, 0x9fe; ret
          case 0x42e2a1: return 0x9ff;        // 0x42e2a1: mov eax, 0x9ff; ret
          case 0x42e2ac: return 0xa6f;        // 0x42e2ac: mov eax, 0xa6f; ret
          case 0x42e2b7: return 0xa70;        // 0x42e2b7: mov eax, 0xa70; ret
          case 0x42e2c2: return 0xa71;        // 0x42e2c2: mov eax, 0xa71; ret
          case 0x42e2cd: return 0xdce;        // 0x42e2cd: mov eax, 0xdce; ret
          case 0x42e2d8: {
            // 0x42e2d8..0x42e2e9: ecx = [esi+0x28]; call [vt+0x8c]; ebx = eax; ecx = ebx; call [vt+0x170]
            const obj = this.field_0x28.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0 returns edx:eax, §7a): 0x42e2ef: mov [ebp-0x60], eax;
            // 0x42e2f2: mov [ebp-0x5c], edx
            [var_60, var_5c] = obj.getBlockRect();
            // obj is always a CCityBlock, whose +0x170 is sub_4209d0 (edx = [this+0x48] @0x4209da, eax = [this+0x44]
            // @0x4209dd). Proof: obj comes from vt+0x8c,
            // i.e. sub_4029a0 (`mov eax, [this+0x40]` @0x4029aa) for static objects, sub_424080 (forwards to the host
            // @0x42408f) for mobiles. +0x40 is written only by the ctor (0, sub_4027e0 @0x40280a) and slot +0x13c
            // sub_402b90 @0x402b9d, called at 0x4204ae (s0 = [ebp-0x30] = this of the CCityBlock ctor sub_420312,
            // vtable 0x47cf28 stored @0x42032f; no class derives from it) and at 0x43aad3 (sub_43a990: s0 = an
            // existing occupant's vt+0x8c parent, so again a CCityBlock or 0); the third call 0x402e93 is in
            // sub_402d80, dead code (X6); the fourth vt+0x13c call 0x461f7e is on a CAIPlayer (sub_461f24, slot
            // +0x13c = sub_461e10, no push). A NULL parent faults at the vtable load in the original and throws here.
            ecx = hi16s(var_60);              // 0x42e2f5: movsx ecx, word [ebp-0x5e]
            edx = lo16s(this.field_0x2c);      // 0x42e2f9: movsx edx, word [esi+0x2c] (G1 x)
            const var_54 = ecx;               // 0x42e2fd: mov [ebp-0x54], ecx
            ecx = (ecx - edx) | 0;            // 0x42e300: sub ecx, edx
            // 0x42e302..0x42e30a: movsx edx, word [ebp-0x5a]; movsx eax, word [esi+0x2e] (G1 y); sub edx, eax
            edx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            if (ecx <= edx) { L = 0x42dab2; continue; } // 0x42e30c..0x42e30e: cmp ecx, edx; jle 0x42dab2
            ecx = (ecx + edx) | 0;            // 0x42e314: add ecx, edx
            eax = (var_54 - lo16s(var_60)) | 0; // 0x42e316..0x42e31d: eax = [ebp-0x54]; movsx edx, word [ebp-0x60]; sub
            if (ecx < eax) { L = 0x42d9da; continue; } // 0x42e31f..0x42e321: cmp ecx, eax; jl 0x42d9da
            L = 0x42e327; continue;
          }
          case 0x42e327: return 0xaee;        // 0x42e327: mov eax, 0xaee; ret
          case 0x42dafb:
            // 0x42dafb..0x42db02: cmp dword [esi+0xa4], 0; je 0x42dd4f
            if (this.field_0xa4 === 0) { L = 0x42dd4f; continue; }
            L = 0x42db08; continue;
          case 0x42db08: return 0x9fc;        // 0x42db08: mov eax, 0x9fc; ret
          case 0x42dd42:
            // 0x42dd42..0x42dd49: cmp dword [esi+0xa4], 0; jne 0x42db08
            if (this.field_0xa4 !== 0) { L = 0x42db08; continue; }
            L = 0x42dd4f; continue;
          case 0x42dd4f: return 0x9fd;        // 0x42dd4f: mov eax, 0x9fd; ret
          case 0x42dd5a: {
            // 0x42dd5a..0x42dd6b: push [esi+0x14]; ecx = [esi+8]; call sub_43c184; ebx = eax; ecx = ebx; call [vt+0xe0]
            // Stack-sharing (_abi.md §8, 0x42dd6b, proven): the push at 0x42dd5a is vt+0xe0's s0.
            const lp = this.field_0x8.getLocalPlayer();
            eax = lp.getRelation(this.field_0x14);
            if (eax !== 0x2) { L = 0x42dfcd; continue; } // 0x42dd71..0x42dd74: cmp eax, 2; jne 0x42dfcd
            ebx = this.field_0xb0;             // 0x42dd7a: mov ebx, [esi+0xb0]
            // 0x42dd80..0x42dd89: cmp ebx, 0xb; ja 0x42dfc2 (unsigned); jmp [4*ebx + 0x4848e4]
            L = ugt(ebx, 0xb) ? 0x42dfc2 : ro_u32(0x4848e4 + ebx * 4);
            continue;
          }
          case 0x42dd90: return 0xa26;        // 0x42dd90: mov eax, 0xa26; ret
          case 0x42dd9b: return 0xa27;        // 0x42dd9b: mov eax, 0xa27; ret
          case 0x42dda6: return 0xa75;        // 0x42dda6: mov eax, 0xa75; ret
          case 0x42ddb1: return 0xa76;        // 0x42ddb1: mov eax, 0xa76; ret
          case 0x42ddbc: return 0xa77;        // 0x42ddbc: mov eax, 0xa77; ret
          case 0x42ddc7: {
            // 0x42ddc7..0x42ddd8: ecx = [esi+0x28]; call [vt+0x8c]; ebx = eax; ecx = ebx; call [vt+0x170]
            const obj = this.field_0x28.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42ddde: mov [ebp-0x60], eax; 0x42dde1: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [var_60, var_5c] = obj.getBlockRect();
            ecx = hi16s(var_60);              // 0x42dde4: movsx ecx, word [ebp-0x5e]
            edx = lo16s(this.field_0x2c);      // 0x42dde8: movsx edx, word [esi+0x2c]
            const var_48 = ecx;               // 0x42ddec: mov [ebp-0x48], ecx
            ecx = (ecx - edx) | 0;            // 0x42ddef: sub ecx, edx
            // 0x42ddf1..0x42ddf9: movsx edx, word [ebp-0x5a]; movsx eax, word [esi+0x2e]; sub edx, eax
            edx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            if (ecx <= edx) { L = 0x42df65; continue; } // 0x42ddfb..0x42ddfd: cmp ecx, edx; jle 0x42df65
            ecx = (ecx + edx) | 0;            // 0x42de03: add ecx, edx
            eax = (var_48 - lo16s(var_60)) | 0; // 0x42de05..0x42de0c: eax = [ebp-0x48]; movsx edx, word [ebp-0x60]; sub
            if (ecx < eax) { L = 0x42de1d; continue; } // 0x42de0e..0x42de10: cmp ecx, eax; jl 0x42de1d
            L = 0x42de12; continue;
          }
          case 0x42de12: return 0xaf6;        // 0x42de12: mov eax, 0xaf6; ret
          case 0x42de1d: return 0xaf3;        // 0x42de1d: mov eax, 0xaf3; ret
          case 0x42de28: return 0xa9c;        // 0x42de28: mov eax, 0xa9c; ret
          case 0x42de33: return 0xa9f;        // 0x42de33: mov eax, 0xa9f; ret
          case 0x42de3e: return 0xd90;        // 0x42de3e: mov eax, 0xd90; ret
          case 0x42de49: return 0xdc7;        // 0x42de49: mov eax, 0xdc7; ret
          case 0x42de54: return 0xa29;        // 0x42de54: mov eax, 0xa29; ret
          case 0x42de5f: return 0xa4a;        // 0x42de5f: mov eax, 0xa4a; ret
          case 0x42de6a: return 0xa2c;        // 0x42de6a: mov eax, 0xa2c; ret
          case 0x42de75: return 0xa59;        // 0x42de75: mov eax, 0xa59; ret
          case 0x42de80: {
            // 0x42de80..0x42de91: ecx = [esi+0x28]; call [vt+0x8c]; ebx = eax; ecx = ebx; call [vt+0x170]
            const obj = this.field_0x28.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42de97: mov [ebp-0x60], eax; 0x42de9a: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [var_60, var_5c] = obj.getBlockRect();
            ecx = hi16s(var_60);              // 0x42de9d: movsx ecx, word [ebp-0x5e]
            edx = lo16s(this.field_0x2c);      // 0x42dea1: movsx edx, word [esi+0x2c]
            const var_10 = ecx;               // 0x42dea5: mov [ebp-0x10], ecx
            ecx = (ecx - edx) | 0;            // 0x42dea8: sub ecx, edx
            // 0x42deaa..0x42deb2: movsx edx, word [ebp-0x5a]; movsx eax, word [esi+0x2e]; sub edx, eax
            edx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            if (ecx <= edx) { L = 0x42e075; continue; } // 0x42deb4..0x42deb6: cmp ecx, edx; jle 0x42e075
            ecx = (ecx + edx) | 0;            // 0x42debc: add ecx, edx
            eax = (var_10 - lo16s(var_60)) | 0; // 0x42debe..0x42dec5: eax = [ebp-0x10]; movsx edx, word [ebp-0x60]; sub
            if (ecx < eax) { L = 0x42ded6; continue; } // 0x42dec7..0x42dec9: cmp ecx, eax; jl 0x42ded6
            L = 0x42decb; continue;
          }
          case 0x42decb: return 0xaf2;        // 0x42decb: mov eax, 0xaf2; ret
          case 0x42ded6: return 0xaef;        // 0x42ded6: mov eax, 0xaef; ret
          case 0x42dee1: return 0xa9b;        // 0x42dee1: mov eax, 0xa9b; ret
          case 0x42deec: return 0xa9e;        // 0x42deec: mov eax, 0xa9e; ret
          case 0x42def7: return 0xd8f;        // 0x42def7: mov eax, 0xd8f; ret
          case 0x42df02: return 0xdd0;        // 0x42df02: mov eax, 0xdd0; ret
          case 0x42df65: {
            eax = hi16s(var_60);              // 0x42df65: movsx eax, word [ebp-0x5e]
            ecx = lo16s(this.field_0x2c);      // 0x42df69: movsx ecx, word [esi+0x2c]
            const var_14 = eax;               // 0x42df6d: mov [ebp-0x14], eax
            eax = (eax - ecx) | 0;            // 0x42df70: sub eax, ecx
            // 0x42df72..0x42df7a: movsx ecx, word [ebp-0x5a]; movsx edx, word [esi+0x2e]; sub ecx, edx
            ecx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            eax = (eax + ecx) | 0;            // 0x42df7c: add eax, ecx
            // 0x42df7e..0x42df87: ecx = [ebp-0x14]; movsx edx, word [ebp-0x60]; sub ecx, edx; inc ecx
            ecx = (((var_14 - lo16s(var_60)) | 0) + 1) | 0;
            const cmpLess = eax < ecx;        // 0x42df88: cmp eax, ecx
            eax = 0xaf4;                      // 0x42df8a: mov eax, 0xaf4
            if (!cmpLess) eax = (eax + 1) | 0; // 0x42df8f..0x42df91: jl 0x42df92; inc eax
            return eax;                       // 0x42df92..0x42df97: ret
          }
          case 0x42df98: return 0xaae;        // 0x42df98: mov eax, 0xaae; ret
          case 0x42dfa3: return 0xab1;        // 0x42dfa3: mov eax, 0xab1; ret
          case 0x42dfae:
            // 0x42dfae..0x42dfb5: cmp dword [esi+0xa4], 0; je 0x42dfc2
            if (this.field_0xa4 === 0) { L = 0x42dfc2; continue; }
            L = 0x42dfb7; continue;
          case 0x42dfb7: return 0xa24;        // 0x42dfb7: mov eax, 0xa24; ret
          case 0x42dfc2: return 0xa25;        // 0x42dfc2: mov eax, 0xa25; ret
          case 0x42e1d0:
            // 0x42e1d0..0x42e1dd: cmp dword [esi+0xa4], 0; jne 0x42dfb7; jmp 0x42dfc2
            if (this.field_0xa4 !== 0) { L = 0x42dfb7; continue; }
            L = 0x42dfc2; continue;
          case 0x42dfcd:
            ebx = this.field_0xb0;             // 0x42dfcd: mov ebx, [esi+0xb0]
            // 0x42dfd3..0x42dfdc: cmp ebx, 0xc; ja 0x42e0d2 (unsigned); jmp [4*ebx + 0x484944]
            L = ugt(ebx, 0xc) ? 0x42e0d2 : ro_u32(0x484944 + ebx * 4);
            continue;
          case 0x42dfe3: return 0xa02;        // 0x42dfe3: mov eax, 0xa02; ret
          case 0x42dfee: return 0xa03;        // 0x42dfee: mov eax, 0xa03; ret
          case 0x42dff9: return 0xa72;        // 0x42dff9: mov eax, 0xa72; ret
          case 0x42e004: return 0xa73;        // 0x42e004: mov eax, 0xa73; ret
          case 0x42e00f: return 0xa74;        // 0x42e00f: mov eax, 0xa74; ret
          case 0x42e01a: return 0xdcd;        // 0x42e01a: mov eax, 0xdcd; ret
          case 0x42e025: {
            // 0x42e025..0x42e036: ecx = [esi+0x28]; call [vt+0x8c]; ebx = eax; ecx = ebx; call [vt+0x170]
            const obj = this.field_0x28.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42e03c: mov [ebp-0x60], eax; 0x42e03f: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [var_60, var_5c] = obj.getBlockRect();
            ecx = hi16s(var_60);              // 0x42e042: movsx ecx, word [ebp-0x5e]
            edx = lo16s(this.field_0x2c);      // 0x42e046: movsx edx, word [esi+0x2c]
            const var_3c = ecx;               // 0x42e04a: mov [ebp-0x3c], ecx
            ecx = (ecx - edx) | 0;            // 0x42e04d: sub ecx, edx
            // 0x42e04f..0x42e057: movsx edx, word [ebp-0x5a]; movsx eax, word [esi+0x2e]; sub edx, eax
            edx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            if (ecx <= edx) { L = 0x42e075; continue; } // 0x42e059..0x42e05b: cmp ecx, edx; jle 0x42e075
            ecx = (ecx + edx) | 0;            // 0x42e05d: add ecx, edx
            eax = (var_3c - lo16s(var_60)) | 0; // 0x42e05f..0x42e066: eax = [ebp-0x3c]; movsx edx, word [ebp-0x60]; sub
            if (ecx >= eax) { L = 0x42decb; continue; } // 0x42e068..0x42e06a: cmp ecx, eax; jge 0x42decb
            L = 0x42ded6; continue;           // 0x42e070: jmp 0x42ded6
          }
          case 0x42e075: {
            eax = hi16s(var_60);              // 0x42e075: movsx eax, word [ebp-0x5e]
            ecx = lo16s(this.field_0x2c);      // 0x42e079: movsx ecx, word [esi+0x2c]
            const var_4 = eax;                // 0x42e07d: mov [ebp-0x4], eax
            eax = (eax - ecx) | 0;            // 0x42e080: sub eax, ecx
            // 0x42e082..0x42e08a: movsx ecx, word [ebp-0x5a]; movsx edx, word [esi+0x2e]; sub ecx, edx
            ecx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            eax = (eax + ecx) | 0;            // 0x42e08c: add eax, ecx
            // 0x42e08e..0x42e097: ecx = [ebp-0x4]; movsx edx, word [ebp-0x60]; sub ecx, edx; inc ecx
            ecx = (((var_4 - lo16s(var_60)) | 0) + 1) | 0;
            const cmpLess = eax < ecx;        // 0x42e098: cmp eax, ecx
            eax = 0xaf0;                      // 0x42e09a: mov eax, 0xaf0
            if (!cmpLess) eax = (eax + 1) | 0; // 0x42e09f..0x42e0a1: jl 0x42e0a2; inc eax
            return eax;                       // 0x42e0a2..0x42e0a7: ret
          }
          case 0x42e0a8: return 0xaad;        // 0x42e0a8: mov eax, 0xaad; ret
          case 0x42e0b3: return 0xab0;        // 0x42e0b3: mov eax, 0xab0; ret
          case 0x42e0be:
            // 0x42e0be..0x42e0c5: cmp dword [esi+0xa4], 0; je 0x42e0d2
            if (this.field_0xa4 === 0) { L = 0x42e0d2; continue; }
            L = 0x42e0c7; continue;
          case 0x42e0c7: return 0xa00;        // 0x42e0c7: mov eax, 0xa00; ret
          case 0x42e0d2: return 0xa01;        // 0x42e0d2: mov eax, 0xa01; ret
          case 0x42e1e2:
            // 0x42e1e2..0x42e1ef: cmp dword [esi+0xa4], 0; jne 0x42e0c7; jmp 0x42e0d2
            if (this.field_0xa4 !== 0) { L = 0x42e0c7; continue; }
            L = 0x42e0d2; continue;

          // ---- 0x42d907: states other than 0xc..0x1a ----
          case 0x42d907:
            // 0x42d907..0x42d90e: cmp dword [esi+0xa8], 0; jne 0x42da67
            if (this.field_0xa8 !== 0) { L = 0x42da67; continue; }
            if (var_66 !== 0) { L = 0x42da67; continue; } // 0x42d914..0x42d919: cmp word [ebp-0x66], 0; jne 0x42da67
            eax = this.field_0x8.getLocalPlayer();  // 0x42d91f..0x42d922: ecx = [esi+8]; call sub_43c184
            if (eax === this.field_0x14) { L = 0x42d93e; continue; } // 0x42d927..0x42d92a: cmp eax, [esi+0x14]; je
            eax = this.isDisguised();     // 0x42d92c..0x42d930: ecx = esi; call [vt+0x1d8]
            if (eax === 0) { L = 0x42da11; continue; }   // 0x42d936..0x42d938: test eax, eax; je 0x42da11
            L = 0x42d93e; continue;
          case 0x42d93e:
            ebx = this.field_0xb0;             // 0x42d93e: mov ebx, [esi+0xb0]
            // 0x42d944..0x42d94d: cmp ebx, 0xc; ja 0x42da06 (unsigned); jmp [4*ebx + 0x4847b4]
            L = ugt(ebx, 0xc) ? 0x42da06 : ro_u32(0x4847b4 + ebx * 4);
            continue;
          case 0x42d954: return 0xa28;        // 0x42d954: mov eax, 0xa28; ret
          case 0x42d95f: return 0xa49;        // 0x42d95f: mov eax, 0xa49; ret
          case 0x42d96a: return 0xa2b;        // 0x42d96a: mov eax, 0xa2b; ret
          case 0x42d975: return 0xa58;        // 0x42d975: mov eax, 0xa58; ret
          case 0x42d980: return 0xdcf;        // 0x42d980: mov eax, 0xdcf; ret
          case 0x42d98b: {
            // 0x42d98b..0x42d99c: ecx = [esi+0x28]; call [vt+0x8c]; ebx = eax; ecx = ebx; call [vt+0x170]
            const obj = this.field_0x28.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42d9a2: mov [ebp-0x60], eax; 0x42d9a5: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [var_60, var_5c] = obj.getBlockRect();
            ecx = hi16s(var_60);              // 0x42d9a8: movsx ecx, word [ebp-0x5e]
            edx = lo16s(this.field_0x2c);      // 0x42d9ac: movsx edx, word [esi+0x2c]
            const var_30 = ecx;               // 0x42d9b0: mov [ebp-0x30], ecx
            ecx = (ecx - edx) | 0;            // 0x42d9b3: sub ecx, edx
            // 0x42d9b5..0x42d9bd: movsx edx, word [ebp-0x5a]; movsx eax, word [esi+0x2e]; sub edx, eax
            edx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            if (ecx <= edx) { L = 0x42dab2; continue; } // 0x42d9bf..0x42d9c1: cmp ecx, edx; jle 0x42dab2
            ecx = (ecx + edx) | 0;            // 0x42d9c7: add ecx, edx
            eax = (var_30 - lo16s(var_60)) | 0; // 0x42d9c9..0x42d9d0: eax = [ebp-0x30]; movsx edx, word [ebp-0x60]; sub
            if (ecx >= eax) { L = 0x42e327; continue; } // 0x42d9d2..0x42d9d4: cmp ecx, eax; jge 0x42e327
            L = 0x42d9da; continue;
          }
          case 0x42d9da: return 0xaeb;        // 0x42d9da: mov eax, 0xaeb; ret
          case 0x42d9e5: return 0xa9a;        // 0x42d9e5: mov eax, 0xa9a; ret
          case 0x42d9f0: return 0xa9d;        // 0x42d9f0: mov eax, 0xa9d; ret
          case 0x42d9fb: return 0xd8e;        // 0x42d9fb: mov eax, 0xd8e; ret
          case 0x42da06: return 0xa2e;        // 0x42da06: mov eax, 0xa2e; ret
          case 0x42da11: {
            // 0x42da11..0x42da22: push [esi+0x14]; ecx = [esi+8]; call sub_43c184; ebx = eax; ecx = ebx; call [vt+0xe0]
            // Stack-sharing (_abi.md §8, 0x42da22, proven): the push at 0x42da11 is vt+0xe0's s0.
            const lp = this.field_0x8.getLocalPlayer();
            eax = lp.getRelation(this.field_0x14);
            if (eax !== 0x2) { L = 0x42da4a; continue; } // 0x42da28..0x42da2b: cmp eax, 2; jne 0x42da4a
            ebx = this.field_0xb0;             // 0x42da2d: mov ebx, [esi+0xb0]
            // 0x42da33..0x42da38: cmp ebx, 0xc; ja 0x42da3f (unsigned); jmp [4*ebx + 0x4847e8]
            L = ugt(ebx, 0xc) ? 0x42da3f : ro_u32(0x4847e8 + ebx * 4);
            continue;
          }
          case 0x42da3f: return 0xa30;        // 0x42da3f: mov eax, 0xa30; ret
          case 0x42da4a:
            ebx = this.field_0xb0;             // 0x42da4a: mov ebx, [esi+0xb0]
            // 0x42da50..0x42da55: cmp ebx, 0xc; ja 0x42da5c (unsigned); jmp [4*ebx + 0x48481c]
            L = ugt(ebx, 0xc) ? 0x42da5c : ro_u32(0x48481c + ebx * 4);
            continue;
          case 0x42da5c: return 0xa2f;        // 0x42da5c: mov eax, 0xa2f; ret
          case 0x42e0dd: return 0xa2a;        // 0x42e0dd: mov eax, 0xa2a; ret
          case 0x42e0e8: return 0xa4b;        // 0x42e0e8: mov eax, 0xa4b; ret
          case 0x42e0f3: return 0xa2d;        // 0x42e0f3: mov eax, 0xa2d; ret
          case 0x42e0fe: return 0xa5a;        // 0x42e0fe: mov eax, 0xa5a; ret
          case 0x42e109: {
            // 0x42e109..0x42e11a: ecx = [esi+0x28]; call [vt+0x8c]; ebx = eax; ecx = ebx; call [vt+0x170]
            const obj = this.field_0x28.getParentBlock();
            // edx:eax result (_abi.json sub_4209d0, §7a): 0x42e120: mov [ebp-0x60], eax; 0x42e123: mov [ebp-0x5c], edx
            // obj is a CCityBlock, +0x170 = sub_4209d0 (0x4209da/0x4209dd); proof at 0x42e2f2 above.
            [var_60, var_5c] = obj.getBlockRect();
            ecx = hi16s(var_60);              // 0x42e126: movsx ecx, word [ebp-0x5e]
            edx = lo16s(this.field_0x2c);      // 0x42e12a: movsx edx, word [esi+0x2c]
            const var_20 = ecx;               // 0x42e12e: mov [ebp-0x20], ecx
            ecx = (ecx - edx) | 0;            // 0x42e131: sub ecx, edx
            // 0x42e133..0x42e13b: movsx edx, word [ebp-0x5a]; movsx eax, word [esi+0x2e]; sub edx, eax
            edx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            if (ecx <= edx) { L = 0x42df65; continue; } // 0x42e13d..0x42e13f: cmp ecx, edx; jle 0x42df65
            ecx = (ecx + edx) | 0;            // 0x42e145: add ecx, edx
            eax = (var_20 - lo16s(var_60)) | 0; // 0x42e147..0x42e14e: eax = [ebp-0x20]; movsx edx, word [ebp-0x60]; sub
            if (ecx >= eax) { L = 0x42de12; continue; } // 0x42e150..0x42e152: cmp ecx, eax; jge 0x42de12
            L = 0x42de1d; continue;           // 0x42e158: jmp 0x42de1d
          }
          case 0x42dab2: {
            eax = hi16s(var_60);              // 0x42dab2: movsx eax, word [ebp-0x5e]
            ecx = lo16s(this.field_0x2c);      // 0x42dab6: movsx ecx, word [esi+0x2c]
            const var_24 = eax;               // 0x42daba: mov [ebp-0x24], eax
            eax = (eax - ecx) | 0;            // 0x42dabd: sub eax, ecx
            // 0x42dabf..0x42dac7: movsx ecx, word [ebp-0x5a]; movsx edx, word [esi+0x2e]; sub ecx, edx
            ecx = (hi16s(var_5c) - hi16s(this.field_0x2c)) | 0;
            eax = (eax + ecx) | 0;            // 0x42dac9: add eax, ecx
            // 0x42dacb..0x42dad4: ecx = [ebp-0x24]; movsx edx, word [ebp-0x60]; sub ecx, edx; inc ecx
            ecx = (((var_24 - lo16s(var_60)) | 0) + 1) | 0;
            const cmpLess = eax < ecx;        // 0x42dad5: cmp eax, ecx
            eax = 0xaec;                      // 0x42dad7: mov eax, 0xaec
            if (!cmpLess) eax = (eax + 1) | 0; // 0x42dadc..0x42dade: jl 0x42dadf; inc eax
            return eax;                       // 0x42dadf..0x42dae4: ret
          }
          case 0x42dae5: return 0xaac;        // 0x42dae5: mov eax, 0xaac; ret
          case 0x42daf0: return 0xaaf;        // 0x42daf0: mov eax, 0xaaf; ret

          // ---- 0x42da67: has an order (+0xa8) or var_66 set ----
          case 0x42da67:
            eax = this.field_0x8.getLocalPlayer();  // 0x42da67..0x42da6a: ecx = [esi+8]; call sub_43c184
            if (eax === this.field_0x14) { L = 0x42da86; continue; } // 0x42da6f..0x42da72: cmp eax, [esi+0x14]; je
            eax = this.isDisguised();     // 0x42da74..0x42da78: ecx = esi; call [vt+0x1d8]
            if (eax === 0) { L = 0x42e332; continue; }   // 0x42da7e..0x42da80: test eax, eax; je 0x42e332
            L = 0x42da86; continue;
          case 0x42da86:
            if (var_66 !== 0) { L = 0x42df0d; continue; } // 0x42da86..0x42da8b: cmp word [ebp-0x66], 0; jne 0x42df0d
            ebx = this.field_0xb0;             // 0x42da91: mov ebx, [esi+0xb0]
            // 0x42da97..0x42da9c: cmp ebx, 0xc; ja 0x42daa3 (unsigned); jmp [4*ebx + 0x484850]
            L = ugt(ebx, 0xc) ? 0x42daa3 : ro_u32(0x484850 + ebx * 4);
            continue;
          case 0x42daa3:
            var_68 = ((var_68 + 0x23) << 16) >> 16; // 0x42daa3: add word [ebp-0x68], 0x23
            L = 0x42daa8; continue;
          case 0x42daa8:
            // 0x42daa8: mov ax, word [ebp-0x68]; ret
            // UNVERIFIED: only ax is written; the upper 16 bits of eax are stale (a call result or a pointer from
            // sub_43c184 / vt+0x1d8 / vt+0xe0 on the way here). The 16-bit value is returned (callers cwde it).
            return var_68 & 0xffff;
          case 0x42db13:
            var_68 = ((var_68 + 0x9dc) << 16) >> 16; // 0x42db13: add word [ebp-0x68], 0x9dc
            L = 0x42daa8; continue;
          case 0x42db1b:
            var_68 = ((var_68 + 0x27) << 16) >> 16; // 0x42db1b: add word [ebp-0x68], 0x27
            L = 0x42daa8; continue;
          case 0x42db22:
            var_68 = ((var_68 + 0x9e4) << 16) >> 16; // 0x42db22: add word [ebp-0x68], 0x9e4
            L = 0x42daa8; continue;
          case 0x42db2d:
            var_68 = ((var_68 + 0x9b8) << 16) >> 16; // 0x42db2d: add word [ebp-0x68], 0x9b8
            L = 0x42daa8; continue;
          case 0x42db38:
            var_68 = ((var_68 + 0xaeb) << 16) >> 16; // 0x42db38: add word [ebp-0x68], 0xaeb
            L = 0x42daa8; continue;
          case 0x42db43:
            // 0x42db43..0x42db4a: cmp dword [esi+0xa4], 0; je 0x42e180
            if (this.field_0xa4 === 0) { L = 0x42e180; continue; }
            L = 0x42db50; continue;
          case 0x42db50:
            var_68 = ((var_68 + 0x9d4) << 16) >> 16; // 0x42db50: add word [ebp-0x68], 0x9d4
            L = 0x42daa8; continue;
          case 0x42db5b:
            var_68 = ((var_68 + 0xdbe) << 16) >> 16; // 0x42db5b: add word [ebp-0x68], 0xdbe
            L = 0x42daa8; continue;
          case 0x42e15d:
            var_68 = ((var_68 + 0xa82) << 16) >> 16; // 0x42e15d: add word [ebp-0x68], 0xa82
            L = 0x42daa8; continue;
          case 0x42e168:
            var_68 = ((var_68 + 0xa8e) << 16) >> 16; // 0x42e168: add word [ebp-0x68], 0xa8e
            L = 0x42daa8; continue;
          case 0x42e173:
            // 0x42e173..0x42e17a: cmp dword [esi+0xa4], 0; jne 0x42db50
            if (this.field_0xa4 !== 0) { L = 0x42db50; continue; }
            L = 0x42e180; continue;
          case 0x42e180:
            var_68 = ((var_68 + 0x9f4) << 16) >> 16; // 0x42e180: add word [ebp-0x68], 0x9f4
            L = 0x42daa8; continue;
          case 0x42df0d:
            ebx = this.field_0xb0;             // 0x42df0d: mov ebx, [esi+0xb0]
            // 0x42df13..0x42df1c: cmp ebx, 0xb; ja 0x42daa3 (unsigned); jmp [4*ebx + 0x484914]
            L = ugt(ebx, 0xb) ? 0x42daa3 : ro_u32(0x484914 + ebx * 4);
            continue;
          case 0x42df23:
            var_68 = ((var_68 + 0xa31) << 16) >> 16; // 0x42df23: add word [ebp-0x68], 0xa31
            L = 0x42daa8; continue;
          case 0x42df2e:
            var_68 = ((var_68 + 0x9ec) << 16) >> 16; // 0x42df2e: add word [ebp-0x68], 0x9ec
            L = 0x42daa8; continue;
          case 0x42df39:
            var_68 = ((var_68 + 0xa3d) << 16) >> 16; // 0x42df39: add word [ebp-0x68], 0xa3d
            L = 0x42daa8; continue;
          case 0x42df44:
            var_68 = ((var_68 + 0xa4c) << 16) >> 16; // 0x42df44: add word [ebp-0x68], 0xa4c
            L = 0x42daa8; continue;
          case 0x42df4f:
            var_68 = ((var_68 + 0xaa0) << 16) >> 16; // 0x42df4f: add word [ebp-0x68], 0xaa0
            L = 0x42daa8; continue;
          case 0x42df5a:
            var_68 = ((var_68 + 0xab4) << 16) >> 16; // 0x42df5a: add word [ebp-0x68], 0xab4
            L = 0x42daa8; continue;

          // ---- 0x42e332: not the local player's unit and vt+0x1d8 == 0 ----
          case 0x42e332: {
            // 0x42e332..0x42e343: push [esi+0x14]; ecx = [esi+8]; call sub_43c184; ebx = eax; ecx = ebx; call [vt+0xe0]
            // Stack-sharing (_abi.md §8, 0x42e343, proven): the push at 0x42e332 is vt+0xe0's s0.
            const lp = this.field_0x8.getLocalPlayer();
            eax = lp.getRelation(this.field_0x14);
            if (eax === 0x2) {                // 0x42e349..0x42e34c: cmp eax, 2; jne 0x42e354
              var_64 = 0x1;                   // 0x42e34e: mov word [ebp-0x64], 1
            }
            if (var_66 !== 0) { L = 0x42db66; continue; } // 0x42e354..0x42e359: cmp word [ebp-0x66], 0; jne 0x42db66
            ebx = this.field_0xb0;             // 0x42e35f: mov ebx, [esi+0xb0]
            // 0x42e365..0x42e36e: cmp ebx, 0xc; ja 0x42dd2c (unsigned); jmp [4*ebx + 0x4849ac]
            L = ugt(ebx, 0xc) ? 0x42dd2c : ro_u32(0x4849ac + ebx * 4);
            continue;
          }
          case 0x42e375:
            // 0x42e375..0x42e380: cmp word [ebp-0x64], 0; jne 0x42dd37; jmp 0x42dc19
            if (var_64 !== 0) { L = 0x42dd37; continue; }
            L = 0x42dc19; continue;
          case 0x42dc24:
            if (var_64 === 0) { L = 0x42dc36; continue; } // 0x42dc24..0x42dc29: cmp word [ebp-0x64], 0; je 0x42dc36
            var_68 = ((var_68 + 0xa14) << 16) >> 16; // 0x42dc2b: add word [ebp-0x68], 0xa14
            L = 0x42daa8; continue;
          case 0x42dc36:
            var_68 = ((var_68 + 0x9e0) << 16) >> 16; // 0x42dc36: add word [ebp-0x68], 0x9e0
            L = 0x42daa8; continue;
          case 0x42dc41:
            if (var_64 === 0) { L = 0x42dc53; continue; } // 0x42dc41..0x42dc46: cmp word [ebp-0x64], 0; je 0x42dc53
            var_68 = ((var_68 + 0xa08) << 16) >> 16; // 0x42dc48: add word [ebp-0x68], 0xa08
            L = 0x42daa8; continue;
          case 0x42dc53:
            var_68 = ((var_68 + 0x9c0) << 16) >> 16; // 0x42dc53: add word [ebp-0x68], 0x9c0
            L = 0x42daa8; continue;
          case 0x42dc5e:
            if (var_64 === 0) { L = 0x42dc70; continue; } // 0x42dc5e..0x42dc63: cmp word [ebp-0x64], 0; je 0x42dc70
            L = 0x42dc65; continue;
          case 0x42dc65:
            var_68 = ((var_68 + 0xa18) << 16) >> 16; // 0x42dc65: add word [ebp-0x68], 0xa18
            L = 0x42daa8; continue;
          case 0x42dc70:
            var_68 = ((var_68 + 0x9e8) << 16) >> 16; // 0x42dc70: add word [ebp-0x68], 0x9e8
            L = 0x42daa8; continue;
          case 0x42dc7b:
            if (var_64 === 0) { L = 0x42dc8d; continue; } // 0x42dc7b..0x42dc80: cmp word [ebp-0x64], 0; je 0x42dc8d
            var_68 = ((var_68 + 0xa0c) << 16) >> 16; // 0x42dc82: add word [ebp-0x68], 0xa0c
            L = 0x42daa8; continue;
          case 0x42dc8d:
            var_68 = ((var_68 + 0x9c4) << 16) >> 16; // 0x42dc8d: add word [ebp-0x68], 0x9c4
            L = 0x42daa8; continue;
          case 0x42dc98:
            if (var_64 !== 0) { L = 0x42e196; continue; } // 0x42dc98..0x42dc9d: cmp word [ebp-0x64], 0; jne 0x42e196
            L = 0x42dca3; continue;
          case 0x42dca3:
            var_68 = ((var_68 + 0xaef) << 16) >> 16; // 0x42dca3: add word [ebp-0x68], 0xaef
            L = 0x42daa8; continue;
          case 0x42e18b:
            if (var_64 === 0) { L = 0x42dca3; continue; } // 0x42e18b..0x42e190: cmp word [ebp-0x64], 0; je 0x42dca3
            L = 0x42e196; continue;
          case 0x42e196:
            var_68 = ((var_68 + 0xaf3) << 16) >> 16; // 0x42e196: add word [ebp-0x68], 0xaf3
            L = 0x42daa8; continue;
          case 0x42e1b1:
            // 0x42e1b1..0x42e1b8: cmp dword [esi+0xa4], 0; jne 0x42e1a1
            if (this.field_0xa4 !== 0) { L = 0x42e1a1; continue; }
            if (var_64 === 0) { L = 0x42dcc6; continue; } // 0x42e1ba..0x42e1bf: cmp word [ebp-0x64], 0; je 0x42dcc6
            L = 0x42e1c5; continue;
          case 0x42e1a1:
            // 0x42e1a1..0x42e1ac: cmp word [ebp-0x64], 0; je 0x42dcdc; jmp 0x42dcd1
            if (var_64 === 0) { L = 0x42dcdc; continue; }
            L = 0x42dcd1; continue;
          case 0x42e1c5:
            var_68 = ((var_68 + 0xa20) << 16) >> 16; // 0x42e1c5: add word [ebp-0x68], 0xa20
            L = 0x42daa8; continue;
          case 0x42dcae:
            // 0x42dcae..0x42dcb5: cmp dword [esi+0xa4], 0; jne 0x42e1a1
            if (this.field_0xa4 !== 0) { L = 0x42e1a1; continue; }
            if (var_64 !== 0) { L = 0x42e1c5; continue; } // 0x42dcbb..0x42dcc0: cmp word [ebp-0x64], 0; jne 0x42e1c5
            L = 0x42dcc6; continue;
          case 0x42dcc6:
            var_68 = ((var_68 + 0x9f8) << 16) >> 16; // 0x42dcc6: add word [ebp-0x68], 0x9f8
            L = 0x42daa8; continue;
          case 0x42dcd1:
            var_68 = ((var_68 + 0xa10) << 16) >> 16; // 0x42dcd1: add word [ebp-0x68], 0xa10
            L = 0x42daa8; continue;
          case 0x42dcdc:
            var_68 = ((var_68 + 0x9d8) << 16) >> 16; // 0x42dcdc: add word [ebp-0x68], 0x9d8
            L = 0x42daa8; continue;
          case 0x42dce7:
            if (var_64 === 0) { L = 0x42dcf9; continue; } // 0x42dce7..0x42dcec: cmp word [ebp-0x64], 0; je 0x42dcf9
            var_68 = ((var_68 + 0xa8a) << 16) >> 16; // 0x42dcee: add word [ebp-0x68], 0xa8a
            L = 0x42daa8; continue;
          case 0x42dcf9:
            var_68 = ((var_68 + 0xa86) << 16) >> 16; // 0x42dcf9: add word [ebp-0x68], 0xa86
            L = 0x42daa8; continue;
          case 0x42dd04:
            if (var_64 === 0) { L = 0x42dd16; continue; } // 0x42dd04..0x42dd09: cmp word [ebp-0x64], 0; je 0x42dd16
            var_68 = ((var_68 + 0xa96) << 16) >> 16; // 0x42dd0b: add word [ebp-0x68], 0xa96
            L = 0x42daa8; continue;
          case 0x42dd16:
            var_68 = ((var_68 + 0xa92) << 16) >> 16; // 0x42dd16: add word [ebp-0x68], 0xa92
            L = 0x42daa8; continue;
          case 0x42dd21:
            var_68 = ((var_68 + 0xdc2) << 16) >> 16; // 0x42dd21: add word [ebp-0x68], 0xdc2
            L = 0x42daa8; continue;
          case 0x42dd2c:
            if (var_64 === 0) { L = 0x42dc19; continue; } // 0x42dd2c..0x42dd31: cmp word [ebp-0x64], 0; je 0x42dc19
            L = 0x42dd37; continue;
          case 0x42dd37:
            var_68 = ((var_68 + 0xa04) << 16) >> 16; // 0x42dd37: add word [ebp-0x68], 0xa04
            L = 0x42daa8; continue;
          case 0x42dc19:
            var_68 = ((var_68 + 0x9bc) << 16) >> 16; // 0x42dc19: add word [ebp-0x68], 0x9bc
            L = 0x42daa8; continue;
          case 0x42db66:
            if (var_64 === 0) { L = 0x42dbc5; continue; } // 0x42db66..0x42db6b: cmp word [ebp-0x64], 0; je 0x42dbc5
            ebx = this.field_0xb0;             // 0x42db6d: mov ebx, [esi+0xb0]
            // 0x42db73..0x42db7c: cmp ebx, 0xb; ja 0x42dd37 (unsigned); jmp [4*ebx + 0x484884]
            L = ugt(ebx, 0xb) ? 0x42dd37 : ro_u32(0x484884 + ebx * 4);
            continue;
          case 0x42db83:
            var_68 = ((var_68 + 0xa39) << 16) >> 16; // 0x42db83: add word [ebp-0x68], 0xa39
            L = 0x42daa8; continue;
          case 0x42db8e:
            var_68 = ((var_68 + 0xa1c) << 16) >> 16; // 0x42db8e: add word [ebp-0x68], 0xa1c
            L = 0x42daa8; continue;
          case 0x42db99:
            var_68 = ((var_68 + 0xa45) << 16) >> 16; // 0x42db99: add word [ebp-0x68], 0xa45
            L = 0x42daa8; continue;
          case 0x42dba4:
            var_68 = ((var_68 + 0xa54) << 16) >> 16; // 0x42dba4: add word [ebp-0x68], 0xa54
            L = 0x42daa8; continue;
          case 0x42dbaf:
            var_68 = ((var_68 + 0xaa8) << 16) >> 16; // 0x42dbaf: add word [ebp-0x68], 0xaa8
            L = 0x42daa8; continue;
          case 0x42dbba:
            var_68 = ((var_68 + 0xabc) << 16) >> 16; // 0x42dbba: add word [ebp-0x68], 0xabc
            L = 0x42daa8; continue;
          case 0x42dbc5:
            ebx = this.field_0xb0;             // 0x42dbc5: mov ebx, [esi+0xb0]
            // 0x42dbcb..0x42dbd0: cmp ebx, 0xb; ja 0x42dc19 (unsigned); jmp [4*ebx + 0x4848b4]
            L = ugt(ebx, 0xb) ? 0x42dc19 : ro_u32(0x4848b4 + ebx * 4);
            continue;
          case 0x42dbd7:
            var_68 = ((var_68 + 0xa35) << 16) >> 16; // 0x42dbd7: add word [ebp-0x68], 0xa35
            L = 0x42daa8; continue;
          case 0x42dbe2:
            var_68 = ((var_68 + 0x9f0) << 16) >> 16; // 0x42dbe2: add word [ebp-0x68], 0x9f0
            L = 0x42daa8; continue;
          case 0x42dbed:
            var_68 = ((var_68 + 0xa41) << 16) >> 16; // 0x42dbed: add word [ebp-0x68], 0xa41
            L = 0x42daa8; continue;
          case 0x42dbf8:
            var_68 = ((var_68 + 0xa50) << 16) >> 16; // 0x42dbf8: add word [ebp-0x68], 0xa50
            L = 0x42daa8; continue;
          case 0x42dc03:
            var_68 = ((var_68 + 0xaa4) << 16) >> 16; // 0x42dc03: add word [ebp-0x68], 0xaa4
            L = 0x42daa8; continue;
          case 0x42dc0e:
            var_68 = ((var_68 + 0xab8) << 16) >> 16; // 0x42dc0e: add word [ebp-0x68], 0xab8
            L = 0x42daa8; continue;
          default:
            // Dispatcher only: every block address reachable from the code and the jump tables above has a case.
            throw new Error('sub_42d8d0: no block at 0x' + (L >>> 0).toString(16));
        }
      }
    }

    // Port of sub_42e385 — PseudoC-result/sub_42e385.c; ghidra fcn.0042e385.c (absent); disasm 0x42e385
    // vtable slot +0xe8 (vision radius); thiscall (this in edx after 0x42e38b), plain `ret`.
    getVisionRadius(): any {
      let eax: any = this.field_0xbc;               // 0x42e38d: mov eax, [edx+0xbc]
      // 0x42e393..0x42e3a5: cmp eax, 1/3/4 → je 0x42e3a7; cmp eax, 2; jne 0x42e3bb
      if (eax === 0x1 || eax === 0x3 || eax === 0x4 || eax === 0x2) {
        eax = Math.imul(this.field_0xb0, 0x34); // 0x42e3a7..0x42e3ad: mov eax, [edx+0xb0]; imul eax, eax, 0x34
        // 0x42e3b0: mov ax, word [eax+0x48405c] (only ax written; upper half = upper half of type*0x34)
        return ((eax & 0xffff0000) | ro_u16(0x48405c + eax)) | 0;
      }
      if (this.field_0xbc < 0xc) {             // 0x42e3bb..0x42e3c2: cmp dword [edx+0xbc], 0xc; jge 0x42e3d8 (signed)
        eax = Math.imul(this.field_0xb0, 0x34); // 0x42e3c4..0x42e3ca: mov eax, [edx+0xb0]; imul eax, eax, 0x34
        // 0x42e3cd: mov ax, word [eax+0x48405a] (only ax written)
        return ((eax & 0xffff0000) | ro_u16(0x48405a + eax)) | 0;
      }
      let st: any = fromDouble(ro_f32(0x4849e0));  // 0x42e3d8: fld dword [0x4849e0] (27.0)
      const st_bc = fromInt32(this.field_0xbc); // 0x42e3de: fild dword [edx+0xbc]
      st = sub(st, st_bc);                    // 0x42e3e4: fsubp st(1), st (DE E9: st1 = st1 - st0)
      st = div(st, fromDouble(ro_f32(0x4849e4))); // 0x42e3e6: fdiv dword [0x4849e4] (15.0)
      eax = Math.imul(this.field_0xb0, 0x34);  // 0x42e3ec..0x42e3f2: mov eax, [edx+0xb0]; imul eax, eax, 0x34
      const var_8 = ro_i16(0x48405a + eax);   // 0x42e3f5..0x42e3fc: movsx eax, word [eax+0x48405a]; mov [ebp-8], eax
      st = mul(st, fromInt32(var_8));         // 0x42e3ff..0x42e402: fild dword [ebp-8]; fmulp st(1), st
      eax = crtFtoUint16(st);                   // 0x42e404: call sub_469eda (fistp word, movzx eax)
      const ecx = eax;                        // 0x42e409: mov ecx, eax
      if (lo16s(ecx) > 0) {                   // 0x42e40b..0x42e40e: test cx, cx; jle 0x42e414 (signed 16)
        return ecx;                           // 0x42e410..0x42e412: mov eax, ecx; jmp 0x42e419
      }
      return 0x1;                             // 0x42e414: mov eax, 1
    }

    // Port of sub_42e420 — PseudoC-result/sub_42e420.c; ghidra fcn.0042e420.c; disasm 0x42e420
    // vtable slot +0x1ac (max of the two radii); thiscall (this in edx after 0x42e423), plain `ret`.
    // _abi.json caller_use: ax (both direct callers in sub_42a150 cwde the result).
    /** Returns the larger of the two per-type vision radii (0x48405a/0x48405c). */
    getMaxVisionRadius(): any {
      let eax: any = Math.imul(this.field_0xb0, 0x34); // 0x42e425..0x42e42b: mov eax, [edx+0xb0]; imul eax, eax, 0x34
      const cx = ro_i16(0x48405c + eax);      // 0x42e42e: mov cx, word [eax+0x48405c]
      if (cx > ro_i16(0x48405a + eax)) {      // 0x42e435..0x42e43c: cmp cx, word [eax+0x48405a]; jle 0x42e442 (signed 16)
        // 0x42e43e: mov eax, ecx
        // UNVERIFIED: the upper 16 bits of ecx are the upper half of `this` (0x42e423 mov edx, ecx left ecx = this);
        // only the 16-bit value is returned (callers use ax).
        return cx & 0xffff;
      }
      eax = Math.imul(this.field_0xb0, 0x34);  // 0x42e442..0x42e448: mov eax, [edx+0xb0]; imul eax, eax, 0x34
      // 0x42e44b: mov ax, word [eax+0x48405a] (only ax written; upper half = upper half of type*0x34)
      return ((eax & 0xffff0000) | ro_u16(0x48405a + eax)) | 0;
    }

    // Port of sub_42e454 — PseudoC-result/sub_42e454.c; ghidra fcn.0042e454.c; disasm 0x42e454
    // vtable slot +0x11c; thiscall (this), plain `ret`. 1 if state is 5..8 or the last hit (+0xcc) is at least
    // sub_416790() ticks old, else 0.
    isUnderAttack(): any {
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr
      const eax = this.field_0xbc;             // 0x42e45d: mov eax, [ebx+0xbc]
      // 0x42e463..0x42e475: cmp eax, 5/6/7/8; je 0x42e4b0
      if (eax === 0x5 || eax === 0x6 || eax === 0x7 || eax === 0x8) {
        return 0x1;                           // 0x42e4b0: mov eax, 1
      }
      // 0x42e477..0x42e480: call sub_416790; push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4)
      const p_8 = var_8.setValue(getBaseTimeInterval());
      // 0x42e485..0x42e492: push dword [eax]; push dword [ebx+0xcc]; call sub_402d20; add esp, 8
      const eax_d = addGameTime(this.field_0xcc.field_0x0, p_8.field_0x0);
      // 0x42e495: push eax (saved, popped at 0x42e4ab)
      // 0x42e496..0x42e49d: lea ecx,[ebp-4]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4)
      const p_4 = this.field_0x8.copyGameTimeTo(var_4);
      const ecx = p_4.getValue();            // 0x42e4a2..0x42e4a9: mov ecx, eax; call sub_403430; mov ecx, eax
      // 0x42e4ab: pop eax
      if (ult(eax_d, ecx)) {                  // 0x42e4ac..0x42e4ae: cmp eax, ecx; jb 0x42e4ba (unsigned)
        return 0;                             // 0x42e4ba: xor eax, eax
      }
      return 0x1;                             // 0x42e4b0: mov eax, 1
    }

    // Port of sub_42e4c1 — PseudoC-result/sub_42e4c1.c; ghidra fcn.0042e4c1.c (absent); disasm 0x42e4c1
    // vtable slot +0x1a0 (die/remove); thiscall (this), plain `ret`; returns sub_43ab50's eax.
    /** Zeroes HP, notifies current command, posts event 8, removes unit from world. */
    arrest(): any {
      this.field_0x20 = 0;                     // 0x42e4c7: mov word [ebx+0x20], 0
      const eax = this.field_0xa8;             // 0x42e4cd: mov eax, [ebx+0xa8]
      if (eax) {                              // 0x42e4d3..0x42e4d5: test eax, eax; je 0x42e4de
        eax.cancelCommand();                // 0x42e4d7..0x42e4db: ecx = eax; call [vt+0x7c]
      }
      this.notifyChange(0x8);             // 0x42e4de..0x42e4e4: push 8; ecx = ebx; call [vt+0x30]
      return this.field_0x8.unregisterObject(this);  // 0x42e4e7..0x42e4eb: push ebx; ecx = [ebx+8]; call sub_43ab50 (ret 4)
    }

    // Port of sub_42e4f3 — PseudoC-result/sub_42e4f3.c; ghidra fcn.0042e4f3.c (absent); disasm 0x42e4f3
    // vtable slot +0x1bc; thiscall (this), plain `ret`.
    /** Per-type flag (word 0x484060); gates attacking while riding in a car. */
    canFireFromCar(): any {
      // 0x42e4fa..0x42e503: mov eax, [ebp-4]; mov eax, [eax+0xb0]; imul eax, eax, 0x34
      const eax = Math.imul(this.field_0xb0, 0x34);
      // 0x42e506: mov ax, word [eax+0x484060] (only ax written; upper half = upper half of type*0x34)
      return ((eax & 0xffff0000) | ro_u16(0x484060 + eax)) | 0;
    }

    // Port of sub_42e511 — PseudoC-result/sub_42e511.c; ghidra fcn.0042e511.c (absent); disasm 0x42e511
    // vtable slot +0x154 (draw offset for the walk direction); thiscall (this, s0 = int* dx, s1 = int* dy, s2 = flag),
    // ret 0xc. s0/s1 are refs (mem.js ref/localRef) written through .set.
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      // 0x42e523..0x42e52a: movsx ecx, word [this+0x34]; imul eax, ecx, 0x14; push eax (saved)
      let eax: any = Math.imul(this.field_0x34, 0x14);
      let ecx: any = getAppTicksPerSecond();                 // 0x42e52e..0x42e533: call sub_408b92; mov ecx, eax
      // 0x42e535..0x42e539: pop eax; cdq; idiv ecx; mov [ebp-8], eax (signed quotient)
      const var_8 = idiv32(eax, ecx, 0x42e537);
      // 0x42e53c..0x42e548: movsx eax, word [this+0x34]; lea eax,[eax+4*eax]; add eax, eax; push eax (saved)
      eax = Math.imul(this.field_0x34, 0xa);
      ecx = getAppTicksPerSecond();                     // 0x42e549..0x42e54e: call sub_408b92; mov ecx, eax
      // 0x42e550..0x42e554: pop eax; cdq; idiv ecx; mov [ebp-4], eax (signed quotient)
      const var_4 = idiv32(eax, ecx, 0x42e552);
      eax = var_4;                            // eax still holds the quotient (used at 0x42e5d8)
      // 0x42e557..0x42e566: mov ebx, [this+0xbc]; sub ebx, 1; cmp ebx, 3; ja 0x42e5ee (unsigned)
      const ebx = (this.field_0xbc - 1) | 0;
      const tgt = ugt(ebx, 3) ? 0x42e5ee : ro_u32(0x4849e8 + ebx * 4); // 0x42e56c: jmp [4*ebx + 0x4849e8]
      switch (tgt) {
        case 0x42e573:
          ecx = var_8;                        // 0x42e573: mov ecx, [ebp-8]
          outDx.set(ecx);                       // 0x42e576: mov [esi], ecx
          outDy.set(var_4);                     // 0x42e578..0x42e57b: mov edx, [ebp-4]; mov [edi], edx
          if (flag !== 0) break;              // 0x42e57d..0x42e581: cmp dword [ebp+0x10], 0; jne 0x42e5f4
          if (ecx <= 0xa) break;              // 0x42e583..0x42e586: cmp ecx, 0xa; jle 0x42e5f4
          outDx.set((outDx.get() + -0x14) | 0);   // 0x42e588: add dword [esi], -0x14
          outDy.set((outDy.get() + -0xa) | 0);    // 0x42e58b: add dword [edi], -0xa
          break;                              // 0x42e58e: jmp 0x42e5f4
        case 0x42e590:
          ecx = var_8;                        // 0x42e590: mov ecx, [ebp-8]
          outDx.set(ecx);                       // 0x42e593: mov [esi], ecx
          outDy.set((-var_4) | 0);              // 0x42e595..0x42e59a: mov edx, [ebp-4]; neg edx; mov [edi], edx
          if (flag !== 0) break;              // 0x42e59c..0x42e5a0: cmp dword [ebp+0x10], 0; jne 0x42e5f4
          if (ecx <= 0xa) break;              // 0x42e5a2..0x42e5a5: cmp ecx, 0xa; jle 0x42e5f4
          outDx.set((outDx.get() + -0x14) | 0);   // 0x42e5a7: add dword [esi], -0x14
          outDy.set((outDy.get() + 0xa) | 0);     // 0x42e5aa: add dword [edi], 0xa
          break;                              // 0x42e5ad: jmp 0x42e5f4
        case 0x42e5af:
          outDx.set((-var_8) | 0);              // 0x42e5af..0x42e5b4: mov ecx, [ebp-8]; neg ecx; mov [esi], ecx
          outDy.set((-var_4) | 0);              // 0x42e5b6..0x42e5bb: mov ecx, [ebp-4]; neg ecx; mov [edi], ecx
          if (flag !== 0) break;              // 0x42e5bd..0x42e5c1: cmp dword [ebp+0x10], 0; jne 0x42e5f4
          if (var_8 <= 0xa) break;            // 0x42e5c3..0x42e5c7: cmp dword [ebp-8], 0xa; jle 0x42e5f4
          outDx.set((outDx.get() + 0x14) | 0);    // 0x42e5c9: add dword [esi], 0x14
          outDy.set((outDy.get() + 0xa) | 0);     // 0x42e5cc: add dword [edi], 0xa
          break;                              // 0x42e5cf: jmp 0x42e5f4
        case 0x42e5d1:
          outDx.set((-var_8) | 0);              // 0x42e5d1..0x42e5d6: mov ecx, [ebp-8]; neg ecx; mov [esi], ecx
          outDy.set(eax);                       // 0x42e5d8: mov [edi], eax (eax = [ebp-4] quotient)
          if (flag !== 0) break;              // 0x42e5da..0x42e5de: cmp dword [ebp+0x10], 0; jne 0x42e5f4
          if (var_8 <= 0xa) break;            // 0x42e5e0..0x42e5e4: cmp dword [ebp-8], 0xa; jle 0x42e5f4
          outDx.set((outDx.get() + 0x14) | 0);    // 0x42e5e6: add dword [esi], 0x14
          outDy.set((outDy.get() + -0xa) | 0);    // 0x42e5e9: add dword [edi], -0xa
          break;                              // 0x42e5ec: jmp 0x42e5f4
        case 0x42e5ee:
          ecx = 0;                            // 0x42e5ee: xor ecx, ecx
          outDx.set(ecx);                       // 0x42e5f0: mov [esi], ecx
          outDy.set(ecx);                       // 0x42e5f2: mov [edi], ecx
          break;
        default:
          throw new Error('sub_42e511: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
      // 0x42e5f4..0x42e5fa: ret 0xc. eax at return: the quotient [ebp-4] on every path (no later write to eax).
      return eax;
    }

    // Port of sub_42e600 — PseudoC-result/sub_42e600.c; ghidra fcn.0042e600.c (absent); disasm 0x42e600
    // vtable slot +0xb8; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getPickHeight(): any {
      return 0x1e;                            // 0x42e603: mov eax, 0x1e
    }

    // Port of sub_42e610 — PseudoC-result/sub_42e610.c; ghidra fcn.0042e610.c (absent); disasm 0x42e610
    // vtable slot +0x158 (movement/animation class of the state); thiscall (this), plain `ret`.
    getAnimationKind(): any {
      const ebx = this.field_0xbc;             // 0x42e614: mov ebx, [ecx+0xbc]
      // 0x42e61a..0x42e61f: cmp ebx, 8; ja 0x42e633 (unsigned); jmp [4*ebx + 0x4849f8]
      let tgt: any = ugt(ebx, 0x8) ? 0x42e633 : ro_u32(0x4849f8 + ebx * 4);
      if (tgt === 0x42e633) {
        const eax = this.field_0xbc;           // 0x42e633: mov eax, [ecx+0xbc]
        // 0x42e639..0x42e641: cmp eax, 0xc; jl 0x42e64b; cmp eax, 0x1b; jge 0x42e64b
        if (eax >= 0xc && eax < 0x1b) {
          return 0x3;                         // 0x42e643: mov eax, 3
        }
        // ---- 0x42e64b ----
        if (this.field_0xa8 !== 0) {           // 0x42e64b..0x42e652: cmp dword [ecx+0xa8], 0; jne 0x42e626
          tgt = 0x42e626;
        } else {
          tgt = 0x42e654;
        }
      }
      switch (tgt) {
        case 0x42e626:
          return 0;                           // 0x42e626: xor eax, eax
        case 0x42e62b:
          return 0x1;                         // 0x42e62b: mov eax, 1
        case 0x42e654:
          return 0x2;                         // 0x42e654: mov eax, 2
        default:
          throw new Error('sub_42e610: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Port of sub_42e660 — PseudoC-result/sub_42e660.c; ghidra fcn.0042e660.c (absent); disasm 0x42e660..0x42e8c5
    // vtable slot +0x150 (animation tick); thiscall (this, s0 = tile set object (ecx of sub_437910), s1 = flag), ret 8.
    // Includes the jump-table case body 0x42e712 (PseudoC fragment sub_42e712). _abi.json returns: none.
    advanceAnimation(tileSet: any, force: any): any {
      if (this.field_0x34 > 0) {               // 0x42e66b..0x42e670: cmp word [esi+0x34], 0; jle 0x42e676 (signed)
        this.field_0x34 = ((this.field_0x34 - 1) << 16) >> 16; // 0x42e672: dec word [esi+0x34]
      }
      const edi = lo16s(this.getSpriteId()); // 0x42e676..0x42e67f: call [vt+0x68]; mov edi, eax; movsx edi, di
      const ebx = lo16s(this.getAnimationKind()); // 0x42e682..0x42e68e: call [vt+0x158]; mov ebx, eax; movsx ebx, bx
      // 0x42e691..0x42e69a: cmp ebx, 3; ja 0x42e7bf (unsigned); jmp [4*ebx + 0x484a1c]
      let L: any = ugt(ebx, 0x3) ? 0x42e7bf : ro_u32(0x484a1c + ebx * 4);
      let eax: any;
      let ecx: any;
      for (;;) {
        switch (L) {
          case 0x42e6a1:
            this.field_0xdc = 0;               // 0x42e6a1: mov word [esi+0xdc], 0
            eax = tileSet.getTileFrameCount(edi);      // 0x42e6aa..0x42e6ae: push edi; ecx = [ebp+8]; call sub_437910 (ret 4)
            if (eax > this.field_0x38) { L = 0x42e73c; continue; } // 0x42e6b3..0x42e6b6: cmp eax, [esi+0x38]; jg (signed)
            L = 0x42e722; continue;           // 0x42e6bc: jmp 0x42e722
          case 0x42e6be: {
            eax = 0;                          // 0x42e6be: xor eax, eax
            this.field_0xdc = (eax << 16) >> 16; // 0x42e6c0: mov word [esi+0xdc], ax
            eax = getAppTicksPerSecond();               // 0x42e6c7: call sub_408b92
            if (eax <= this.field_0x38) { L = 0x42e722; continue; } // 0x42e6cc..0x42e6cf: cmp eax, [esi+0x38]; jle
            eax = this.getFireInterval();     // 0x42e6d1..0x42e6d5: ecx = esi; call [vt+0x1b4]
            // 0x42e6db..0x42e6e2: cmp ax, word [esi+0xca]; jg 0x42e722 (signed 16)
            if (lo16s(eax) > this.field_0xca) { L = 0x42e722; continue; }
            eax = getAppTicksPerSecond();               // 0x42e6e4: call sub_408b92
            ecx = (this.field_0x38 + 1) | 0;   // 0x42e6e9..0x42e6ec: mov ecx, [esi+0x38]; inc ecx
            if (eax === ecx) {                // 0x42e6ed..0x42e6ef: cmp eax, ecx; jne 0x42e6fa
              this.field_0xca = 0;             // 0x42e6f1: mov word [esi+0xca], 0
            }
            const t = (this.field_0x38 + 1) | 0; // 0x42e6fa..0x42e6fe: mov eax, [esi+0x38]; inc eax; push eax (saved)
            ecx = getAppTicksPerSecond();               // 0x42e6ff..0x42e704: call sub_408b92; mov ecx, eax
            // 0x42e706..0x42e70a: pop eax; cdq; idiv ecx; mov [esi+0x38], edx (signed remainder)
            this.field_0x38 = irem32(t, ecx, 0x42e708);
            L = 0x42e7bf; continue;           // 0x42e70d: jmp 0x42e7bf
          }
          case 0x42e712:
            // ---- 0x42e712 (fragment sub_42e712) ----
            eax = tileSet.getTileFrameCount(edi);      // 0x42e712..0x42e716: push edi; ecx = [ebp+8]; call sub_437910 (ret 4)
            ecx = this.field_0x38;             // 0x42e71b: mov ecx, [esi+0x38]
            if (eax > ecx) { L = 0x42e72e; continue; } // 0x42e71e..0x42e720: cmp eax, ecx; jg 0x42e72e (signed)
            L = 0x42e722; continue;
          case 0x42e722:
            this.field_0x38 = 0;               // 0x42e722: mov dword [esi+0x38], 0
            L = 0x42e7bf; continue;           // 0x42e729: jmp 0x42e7bf
          case 0x42e72e:
            if (ecx <= 0) { L = 0x42e755; continue; } // 0x42e72e..0x42e730: test ecx, ecx; jle 0x42e755
            if (force === 0) { L = 0x42e7bf; continue; } // 0x42e732..0x42e736: cmp dword [ebp+0xc], 0; je 0x42e7bf
            L = 0x42e73c; continue;
          case 0x42e73c: {
            const t = (this.field_0x38 + 1) | 0; // 0x42e73c..0x42e740: mov eax, [esi+0x38]; inc eax; push eax (saved)
            ecx = tileSet.getTileFrameCount(edi);      // 0x42e741..0x42e74a: push edi; ecx = [ebp+8]; call sub_437910; mov ecx, eax
            // 0x42e74c..0x42e750: pop eax; cdq; idiv ecx; mov [esi+0x38], edx (signed remainder)
            this.field_0x38 = irem32(t, ecx, 0x42e74e);
            L = 0x42e7bf; continue;           // 0x42e753: jmp 0x42e7bf
          }
          case 0x42e755: {
            eax = tickRandomCountdown();               // 0x42e755: call sub_408bb2
            if ((eax & 0xffff) === 0) { L = 0x42e7bf; continue; } // 0x42e75a..0x42e75d: test ax, ax; je 0x42e7bf
            // 0x42e75f..0x42e765: lea eax,[esi+0xdc]; inc word [eax] (pointer kept in [ebp-4], local only)
            this.field_0xdc = ((this.field_0xdc + 1) << 16) >> 16;
            this.field_0x38 = 0x1;             // 0x42e768: mov dword [esi+0x38], 1
            eax = this.field_0x8.getLocalPlayer();  // 0x42e76f..0x42e775: ecx = [esi+8]; [ebp-4] = &+0xdc; call sub_43c184
            if (eax !== this.field_0x14) { L = 0x42e7bf; continue; } // 0x42e77a..0x42e77d: cmp eax, [esi+0x14]; jne
            // 0x42e77f..0x42e786: eax = [ebp-4]; cmp word [eax], 0xf; jle 0x42e7bf (signed)
            if (this.field_0xdc <= 0xf) { L = 0x42e7bf; continue; }
            eax = 0;                          // 0x42e788: xor eax, eax
            this.field_0xdc = (eax << 16) >> 16; // 0x42e78a..0x42e78d: ecx = [ebp-4]; mov word [ecx], ax
            const ebx_t = this.field_0xb0;     // 0x42e790: mov ebx, [esi+0xb0]
            // 0x42e796..0x42e79b: cmp ebx, 0xb; ja 0x42e7a2 (unsigned); jmp [4*ebx + 0x484a2c]
            L = ugt(ebx_t, 0xb) ? 0x42e7a2 : ro_u32(0x484a2c + ebx_t * 4);
            continue;
          }
          // Sound cases: push eax (= 0, s1 of sub_408a92); call sub_408b87; ecx = 5; cdq; idiv ecx; add edx, base;
          // push edx; call sub_408a92; add esp, 8. Stack-sharing (_abi.md §8, proven): the `push eax` before
          // sub_408b87 is sub_408a92's s1.
          case 0x42e7a2:
            // 0x42e7a2..0x42e7bc: base 0xc5
            playGameSound((((readTickCount() | 0) % 0x5) + 0xc5) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e7c8:
            // 0x42e7c8..0x42e7e5: base 0x80
            playGameSound((((readTickCount() | 0) % 0x5) + 0x80) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e7e7:
            // 0x42e7e7..0x42e804: base 0x95
            playGameSound((((readTickCount() | 0) % 0x5) + 0x95) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e806:
            // 0x42e806..0x42e823: base 0xa1
            playGameSound((((readTickCount() | 0) % 0x5) + 0xa1) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e825:
            // 0x42e825..0x42e83f: base 0x60
            playGameSound((((readTickCount() | 0) % 0x5) + 0x60) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e844:
            // 0x42e844..0x42e85e: base 0x74
            playGameSound((((readTickCount() | 0) % 0x5) + 0x74) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e863:
            // 0x42e863..0x42e880: base 0xb9
            playGameSound((((readTickCount() | 0) % 0x5) + 0xb9) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e885:
            // 0x42e885..0x42e8a2: base 0xad
            playGameSound((((readTickCount() | 0) % 0x5) + 0xad) | 0, eax);
            L = 0x42e7bf; continue;
          case 0x42e8a7:
            this.field_0xdc = 0;               // 0x42e8a7: mov word [esi+0xdc], 0
            if (this.field_0x38 >= 0x4) {      // 0x42e8b0..0x42e8b4: cmp dword [esi+0x38], 4; jge 0x42e8be (signed)
              this.field_0x38 = 0x4;           // 0x42e8be: mov dword [esi+0x38], 4
            } else {
              this.field_0x38 = (this.field_0x38 + 1) | 0; // 0x42e8b6: inc dword [esi+0x38]
            }
            L = 0x42e7bf; continue;           // 0x42e8b9 / 0x42e8c5: jmp 0x42e7bf
          case 0x42e7bf:
            // 0x42e7bf..0x42e7c5: ret 8
            return; // eax not set: original returns caller's stale eax (_abi.json returns: none)
          default:
            throw new Error('sub_42e660: no block at 0x' + (L >>> 0).toString(16)); // dispatcher only
        }
      }
    }

    // fragment of sub_42e660 (jump-table case), not an entry point

    // Port of sub_42e8d0 — PseudoC-result/sub_42e8d0.c; ghidra fcn.0042e8d0.c (absent); disasm 0x42e8d0..0x42eb6b
    // vtable slot +0x148 (draw); thiscall (this, s0 = tile set (ecx of sub_437780), s1 = x, s2 = y, s3 unread), ret 0x10.
    // Each draw is: push frame; push y; push x; call [vt+0x68] (sub_42d8d0, pops nothing); cwde; push eax;
    // ecx = s0; call sub_437780 (ret 0x10). Stack-sharing (_abi.md §8, proven, 0x42e981..0x42eb60): the three pushes are
    // sub_437780's s1..s3.
    drawMobile(tileSet: any, x_: any, y_: any, animate: any): any {
      let edi: any = y_;                         // 0x42e8db: mov edi, [ebp+0x10]
      let eax: any = this.getAnimationKind();       // 0x42e8de..0x42e8e2: ecx = esi; call [vt+0x158]
      if ((eax & 0xffff) === 0x3) {           // 0x42e8e8..0x42e8ec: cmp ax, 3; je 0x42e8f3
        edi = (edi + -0x4) | 0;               // 0x42e8f3: add edi, -4
      } else {
        edi = (edi + -0x8) | 0;               // 0x42e8ee: add edi, -8
      }
      const var_4 = localRef(0);              // [ebp-0x4] (written by vt+0x154 on every path)
      const var_8 = localRef(0);              // [ebp-0x8]
      // 0x42e8f6..0x42e904: push 0; push &[ebp-4]; push &[ebp-8]; ecx = esi; call [vt+0x154] (ret 0xc)
      this.getDrawOffset(var_8, var_4, 0);
      eax = this.isVisible();            // 0x42e90a..0x42e90e: ecx = esi; call [vt+0xdc]
      if (eax === 0) {                        // 0x42e914..0x42e916: test eax, eax; je 0x42eb0b
        return eax;                           // 0x42eb0b..0x42eb11: ret 0x10 (eax = 0)
      }
      eax = lo16s(this.getAnimationKind());    // 0x42e91c..0x42e926: call [vt+0x158]; cwde
      let L: any;
      if (eax === 0x1) {                      // 0x42e927..0x42e92c: cmp eax, 1; je 0x42e931; jmp 0x42eaa6
        const ebx = this.field_0xb0;           // 0x42e931: mov ebx, [esi+0xb0]
        // 0x42e937..0x42e940: cmp ebx, 9; ja 0x42eaea (unsigned); jmp [4*ebx + 0x48527c]
        L = ugt(ebx, 0x9) ? 0x42eaea : ro_u32(0x48527c + ebx * 4);
      } else {
        L = 0x42eaa6;
      }
      let frame: any;
      for (;;) {
        switch (L) {
          case 0x42e947:
            if (this.field_0x38 > 0x9) {       // 0x42e947..0x42e94b: cmp dword [esi+0x38], 9; jle 0x42e954 (signed)
              this.field_0x38 = 0;             // 0x42e94d: mov dword [esi+0x38], 0
            }
            // 0x42e954..0x42e962: call sub_408b92; imul ecx, eax, 0x28; edx = [esi+0x38]; lea ecx,[ecx+4*edx];
            // push dword [ecx+0x4849e4]
            eax = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(eax, 0x28) + Math.imul(this.field_0x38, 4) + 0x4849e4) | 0);
            L = 0x42eb06; continue;           // draw (0x42e968..0x42e981), then jmp 0x42eb0b
          case 0x42e98b:
            if (this.field_0x38 > 0x9) {       // 0x42e98b..0x42e98f: cmp dword [esi+0x38], 9; jle 0x42e998
              this.field_0x38 = 0;             // 0x42e991: mov dword [esi+0x38], 0
            }
            // 0x42e998..0x42e9a6: call sub_408b92; imul ecx, eax, 0x28; lea ecx,[ecx+4*[esi+0x38]];
            // push dword [ecx+0x484b24]
            eax = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(eax, 0x28) + Math.imul(this.field_0x38, 4) + 0x484b24) | 0);
            L = 0x42eb06; continue;           // draw (0x42e9ac..0x42e9c5), then jmp 0x42eb0b
          case 0x42e9cf:
            if (this.field_0x38 > 0x9) {       // 0x42e9cf..0x42e9d3: cmp dword [esi+0x38], 9; jle 0x42e9dc
              this.field_0x38 = 0;             // 0x42e9d5: mov dword [esi+0x38], 0
            }
            // 0x42e9dc..0x42e9ea: call sub_408b92; imul ecx, eax, 0x28; lea ecx,[ecx+4*[esi+0x38]];
            // push dword [ecx+0x484c64]
            eax = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(eax, 0x28) + Math.imul(this.field_0x38, 4) + 0x484c64) | 0);
            L = 0x42eb06; continue;           // draw (0x42e9f0..0x42ea09), then jmp 0x42eb0b
          case 0x42ea13:
            if (this.field_0x38 > 0x9) {       // 0x42ea13..0x42ea17: cmp dword [esi+0x38], 9; jle 0x42ea20
              this.field_0x38 = 0;             // 0x42ea19: mov dword [esi+0x38], 0
            }
            if (this.field_0xf4 > 0xb) {       // 0x42ea20..0x42ea27: cmp dword [esi+0xf4], 0xb; jle 0x42ea33 (signed)
              this.field_0xf4 = -1;            // 0x42ea29: mov dword [esi+0xf4], 0xffffffff
            }
            if (this.field_0xf4 > 0) { L = 0x42eb41; continue; } // 0x42ea33..0x42ea3a: cmp dword [esi+0xf4], 0; jg
            L = 0x42ea40; continue;
          case 0x42ea40:
            frame = 0;                        // 0x42ea40: push 0
            L = 0x42eb06; continue;           // draw (0x42ea42..0x42ea5b), then jmp 0x42eb0b
          case 0x42ea65:
            if (this.field_0x38 > 0x9) {       // 0x42ea65..0x42ea69: cmp dword [esi+0x38], 9; jle 0x42ea72
              this.field_0x38 = 0;             // 0x42ea6b: mov dword [esi+0x38], 0
            }
            // 0x42ea72..0x42ea80: call sub_408b92; imul ecx, eax, 0x28; lea ecx,[ecx+4*[esi+0x38]];
            // push dword [ecx+0x485024]
            eax = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(eax, 0x28) + Math.imul(this.field_0x38, 4) + 0x485024) | 0);
            L = 0x42eb06; continue;           // draw (0x42ea86..0x42ea9f), then jmp 0x42eb0b
          case 0x42eaa6: {
            const ecx = this.field_0xbc;       // 0x42eaa6: mov ecx, [esi+0xbc]
            if (ecx < 0xc) { L = 0x42eaea; continue; }  // 0x42eaac..0x42eaaf: cmp ecx, 0xc; jl 0x42eaea
            if (ecx > 0x1b) { L = 0x42eaea; continue; } // 0x42eab1..0x42eab4: cmp ecx, 0x1b; jg 0x42eaea
            // 0x42eab6..0x42eac4: call sub_408b92; imul ecx, eax, 0x14; edx = [esi+0x38]; lea ecx,[ecx+4*edx];
            // push dword [ecx+0x4851a0]
            eax = getAppTicksPerSecond();
            frame = ro_i32((Math.imul(eax, 0x14) + Math.imul(this.field_0x38, 4) + 0x4851a0) | 0);
            L = 0x42eb06; continue;           // draw (0x42eaca..0x42eae3), then jmp 0x42eb0b
          }
          case 0x42eaea:
            frame = this.field_0x38;           // 0x42eaea: push dword [esi+0x38]
            L = 0x42eb06; continue;           // draw (0x42eaed..0x42eb06)
          case 0x42eb06: {
            // Shared shape of every draw block: ecx = edi + [ebp-4]; push ecx (y); ecx = [ebp+0xc] + [ebp-8]; push ecx (x);
            // ecx = esi; call [vt+0x68]; cwde; push eax; ecx = [ebp+8]; call sub_437780.
            const y = (edi + var_4.get()) | 0;
            const x = (x_ + var_8.get()) | 0;
            const spr = this.getSpriteId();
            eax = tileSet.drawSprite(lo16s(spr), x, y, frame);
            return eax;                       // 0x42eb0b..0x42eb11: ret 0x10
          }
          case 0x42eb14:
            if (this.field_0x38 > 0x9) {       // 0x42eb14..0x42eb18: cmp dword [esi+0x38], 9; jle 0x42eb21
              this.field_0x38 = 0;             // 0x42eb1a: mov dword [esi+0x38], 0
            }
            if (this.field_0xf4 > 0x2) {       // 0x42eb21..0x42eb28: cmp dword [esi+0xf4], 2; jle 0x42eb34 (signed)
              this.field_0xf4 = -1;            // 0x42eb2a: mov dword [esi+0xf4], 0xffffffff
            }
            if (this.field_0xf4 <= 0) { L = 0x42ea40; continue; } // 0x42eb34..0x42eb3b: cmp dword [esi+0xf4], 0; jle
            L = 0x42eb41; continue;
          case 0x42eb41: {
            frame = this.field_0xf4;           // 0x42eb41: push dword [esi+0xf4]
            // 0x42eb47..0x42eb60: draw (same shape as 0x42eb06)
            const y = (edi + var_4.get()) | 0;
            const x = (x_ + var_8.get()) | 0;
            const spr = this.getSpriteId();
            eax = tileSet.drawSprite(lo16s(spr), x, y, frame);
            this.field_0xf4 = (this.field_0xf4 + 1) | 0; // 0x42eb65: inc dword [esi+0xf4]
            return eax;                       // 0x42eb6b: jmp 0x42eb0b; ret 0x10
          }
          default:
            throw new Error('sub_42e8d0: no block at 0x' + (L >>> 0).toString(16)); // dispatcher only
        }
      }
    }

    // Port of sub_42eb70 — PseudoC-result/sub_42eb70.c; ghidra fcn.0042eb70.c (absent); disasm 0x42eb70
    // vtable slot +0x128 (portrait/icon sprite per type); thiscall (this), plain `ret`.
    getPortraitSprite(): any {
      const ebx = this.field_0xb0;           // 0x42eb78..0x42eb7b: mov eax, [ebp-4]; mov ebx, [eax+0xb0]
      // 0x42eb81..0x42eb86: cmp ebx, 0xc; ja 0x42ebfb (unsigned); jmp [4*ebx + 0x4852a4]
      const tgt = ugt(ebx, 0xc) ? 0x42ebfb : ro_u32(0x4852a4 + ebx * 4);
      switch (tgt) {
        case 0x42eb8d: return 0xdaf;          // 0x42eb8d: mov eax, 0xdaf; ret
        case 0x42eb97: return 0xdb0;          // 0x42eb97: mov eax, 0xdb0; ret
        case 0x42eba1: return 0xdb1;          // 0x42eba1: mov eax, 0xdb1; ret
        case 0x42ebab: return 0xdb2;          // 0x42ebab: mov eax, 0xdb2; ret
        case 0x42ebb5: return 0xae6;          // 0x42ebb5: mov eax, 0xae6; ret
        case 0x42ebbf: return 0xdae;          // 0x42ebbf: mov eax, 0xdae; ret
        case 0x42ebc9: return 0xdad;          // 0x42ebc9: mov eax, 0xdad; ret
        case 0x42ebd3: return 0xd93;          // 0x42ebd3: mov eax, 0xd93; ret
        case 0x42ebdd: return 0xd94;          // 0x42ebdd: mov eax, 0xd94; ret
        case 0x42ebe7: return 0xdb9;          // 0x42ebe7: mov eax, 0xdb9; ret
        case 0x42ebf1: return 0xdbb;          // 0x42ebf1: mov eax, 0xdbb; ret
        case 0x42ebfb:
          // 0x42ebfb..0x42ec00: ecx = [ebp-4]; call [vt+0x68]; eax passed through
          return this.getSpriteId();
        default:
          throw new Error('sub_42eb70: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Port of sub_42ec08 — PseudoC-result/sub_42ec08.c; ghidra fcn.0042ec08.c (absent); disasm 0x42ec08
    // vtable slot +0x1d8; thiscall (this), plain `ret`.
    /** 1 if disguised within the last 60 hours and not fired in last 30. */
    isDisguised(): any {
      const var_c = zeroInit({}, 'CPtr');     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const var_8 = zeroInit({}, 'CPtr');     // [ebp-0x8]
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4]
      // 0x42ec11..0x42ec18: lea eax,[ebp-0xc]; push eax; ecx = [ebx+8]; call sub_43c150 (ret 4)
      const p_c = this.field_0x8.copyGameTimeTo(var_c);
      let eax: any = p_c.getValue();              // 0x42ec1d..0x42ec1f: mov ecx, eax; call sub_403430
      // 0x42ec24: push eax (saved, popped at 0x42ec33)
      // 0x42ec25..0x42ec2d: call sub_416790; imul ecx, eax, 0x3c; add ecx, [ebx+0xd4]
      let ecx: any = (Math.imul(getBaseTimeInterval(), 0x3c) + this.field_0xd4) | 0;
      // 0x42ec33: pop eax
      if (eax >= ecx) {                       // 0x42ec34..0x42ec36: cmp eax, ecx; jge 0x42ec74 (signed)
        eax = 0;                              // 0x42ec74: xor eax, eax
      } else {
        // 0x42ec38..0x42ec44: call sub_416790; imul eax, eax, 0x1e; push eax; lea ecx,[ebp-8]; call sub_402cb0 (ret 4)
        const p_8 = var_8.setValue(Math.imul(getBaseTimeInterval(), 0x1e));
        // 0x42ec49..0x42ec56: push dword [eax]; push dword [ebx+0xd0]; call sub_402d20; add esp, 8
        const eax_d = addGameTime(this.field_0xd0.field_0x0, p_8.field_0x0);
        // 0x42ec59: push eax (saved, popped at 0x42ec6f)
        // 0x42ec5a..0x42ec61: lea ecx,[ebp-4]; push ecx; ecx = [ebx+8]; call sub_43c150 (ret 4)
        const p_4 = this.field_0x8.copyGameTimeTo(var_4);
        ecx = p_4.getValue();                // 0x42ec66..0x42ec6d: mov ecx, eax; call sub_403430; mov ecx, eax
        // 0x42ec6f: pop eax
        if (ult(eax_d, ecx)) {                // 0x42ec70..0x42ec72: cmp eax, ecx; jb 0x42ec78 (unsigned)
          eax = 0x1;                          // 0x42ec78: mov eax, 1
        } else {
          eax = 0;                            // 0x42ec74: xor eax, eax
        }
      }
      // 0x42ec7d..0x42ec82: cmp eax, 1; sbb eax, eax; inc eax (eax = (eax <u 1) ? 0 : 1)
      eax = ult(eax, 0x1) ? 0 : 0x1;
      return eax;
    }

    // Port of sub_42ec88 — PseudoC-result/sub_42ec88.c; ghidra fcn.0042ec88.c (absent); disasm 0x42ec88
    // vtable slot +0x1dc; thiscall (this), plain `ret`. 1 while now < [+0xd8] + 0x3d.
    /** 1 while now < exposure time (+0xd8) + 61, i.e. location revealed. */
    isExposed(): any {
      const var_4 = zeroInit({}, 'CPtr');     // [ebp-0x4] stack CPtr (decision X2 / X3)
      // 0x42ec91..0x42ec9b: lea eax,[ebp-4]; push eax; ecx = [[ebp-8]+8]; call sub_43c150 (ret 4)
      const p_4 = this.field_0x8.copyGameTimeTo(var_4);
      const eax = p_4.getValue();            // 0x42eca0..0x42eca2: mov ecx, eax; call sub_403430
      const ecx = (this.field_0xd8 + 0x3d) | 0; // 0x42eca7..0x42ecb0: ecx = [ebp-8]; ecx = [ecx+0xd8]; add ecx, 0x3d
      // 0x42ecb3..0x42ecbc: cmp eax, ecx; mov eax, 1; jl 0x42ecbe (signed); xor eax, eax
      if (eax < ecx) {
        return 0x1;
      }
      return 0;
    }

    // Port of sub_42ecc2 — PseudoC-result/sub_42ecc2.c; ghidra fcn.0042ecc2.c (absent); disasm 0x42ecc2
    // vtable slot +0x1e0; thiscall (this, s0), ret 4. Sets [+0xd8]; eax = s0 at return.
    /** Sets the exposure timestamp (+0xd8); 2000000 marks a permanent informant. */
    setExposedTime(time: any): any {
      this.field_0xd8 = time | 0;             // 0x42eccc..0x42eccf: ecx = [ebp-4]; mov [ecx+0xd8], eax
      return time;                             // 0x42ecd8: ret 4
    }

    // Port of sub_42ece0 — PseudoC-result/sub_42ece0.c; ghidra fcn.0042ece0.c (absent); disasm 0x42ece0
    // vtable slot +0x58; thiscall (this), plain `ret`.
    canBeDeleted(): any {
      if (this.field_0xf0 !== 0) {           // 0x42ece7..0x42ecf1: cmp dword [eax+0xf0], 0; je 0x42ecfc
        return 0x1;                           // 0x42ecf3: mov eax, 1
      }
      this.field_0x20 = 0;                   // 0x42ecfc..0x42ecff: mov word [eax+0x20], 0
      return 0;                               // 0x42ed05: xor eax, eax
    }

    // Port of sub_42f9c0 — PseudoC-result/sub_42f9c0.c; ghidra fcn.0042f9c0.c; disasm 0x42f9c0
    // vtable slot +0x178 (SetName); thiscall (this, s0 = char* name), ret 4. Returns strncpy's eax (dest).
    /** Copies up to 100 chars into the display-name buffer (+0x3c). */
    setUnitName(name: any): any {
      // 0x42f9c7..0x42f9d8: push 0x64; push [ebp+8]; eax = [ebp-4] + 0x3c; push eax; call sub_469170 (strncpy); add esp, 0xc
      return strncpy(this.field_0x3c, name, 0x64);
    }

    // Port of sub_42f9f0 — PseudoC-result/sub_42f9f0.c; ghidra fcn.0042f9f0.c (absent); disasm 0x42f9f0
    // vtable slot +0x0 (GetKind); no inputs; Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind(): any {
      return 0x5;                             // 0x42f9f3: mov eax, 5
    }

    // Port of sub_42fa00 — PseudoC-result/sub_42fa00.c; ghidra fcn.0042fa00.c (absent); disasm 0x42fa00
    // vtable slot +0x18 (GetName); returns this + 0x3c, i.e. the char[100] member (Mobiles.md §8).
    getTypeName(): any {
      return this.field_0x3c;                // 0x42fa07..0x42fa0a: mov eax, [ebp-4]; add eax, 0x3c
    }

    // Port of sub_42fa20 — PseudoC-result/sub_42fa20.c; ghidra fcn.0042fa20.c (absent); disasm 0x42fa20
    // vtable slot +0x64; no inputs; Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize(): any {
      return 0;                               // 0x42fa23: xor eax, eax
    }

    // Port of sub_42fa30 — PseudoC-result/sub_42fa30.c; ghidra fcn.0042fa30.c (absent); disasm 0x42fa30
    // vtable slot +0xa0; returns [+0xa8].
    getCurrentCommand(): any {
      return this.field_0xa8;                // 0x42fa37..0x42fa3a: mov eax, [ebp-4]; mov eax, [eax+0xa8]
    }

    // Port of sub_42fa50 — PseudoC-result/sub_42fa50.c; ghidra fcn.0042fa50.c (absent); disasm 0x42fa50
    // vtable slot +0xcc; no inputs; Q1: vtable-slot target, takes ecx (arg1, unread).
    handlesHotkeys(): any {
      return 0x1;                             // 0x42fa53: mov eax, 1
    }

    // Port of sub_42fa60 — PseudoC-result/sub_42fa60.c; ghidra fcn.0042fa60.c (absent); disasm 0x42fa60
    // vtable slot +0x16c; returns word [+0xac] in ax.
    /** Returns word +0xac, incremented every four game weeks by the timer handler. */
    getMonthsServed(): any {
      // 0x42fa67..0x42fa6a: mov eax, [ebp-4]; mov ax, word [eax+0xac]
      // UNVERIFIED: only ax is written; the upper 16 bits of eax are the upper half of `this`. The 16-bit value is returned.
      return this.field_0xac & 0xffff;
    }

    // Port of sub_42fa80 — PseudoC-result/sub_42fa80.c; ghidra fcn.0042fa80.c (absent); disasm 0x42fa80
    // vtable slot +0x170 (GetSalary); returns [+0xa0].
    /** Returns the unit's salary (+0xa0). */
    getSalary(): any {
      return this.field_0xa0;                // 0x42fa87..0x42fa8a: mov eax, [ebp-4]; mov eax, [eax+0xa0]
    }

    // Port of sub_42faa0 — PseudoC-result/sub_42faa0.c; ghidra fcn.0042faa0.c (absent); disasm 0x42faa0
    // vtable slot +0x174 (salary setter); thiscall (this, s0), `ret 4` (0x42fab6).
    /** Sets the unit's salary (+0xa0). */
    setSalary(salary: any): any {
      this.field_0xa0 = salary | 0;              // 0x42faaa..0x42faad: ecx = this; mov [ecx+0xa0], eax (i32)
      return salary;                             // 0x42fab6: ret 4 (eax = s0)
    }

    // Port of sub_42fac0 — PseudoC-result/sub_42fac0.c; ghidra fcn.0042fac0.c (absent); disasm 0x42fac0
    // vtable slot +0x18c (unit type getter); thiscall (this), `ret` (0x42fad3).
    /** Returns the unit type index (+0xb0) into the unit stats table. */
    getUnitType(): any {
      return this.field_0xb0;                 // 0x42fac7..0x42faca: eax = this; mov eax, [eax+0xb0]
    }

    // Port of sub_42fae0 — PseudoC-result/sub_42fae0.c; ghidra fcn.0042fae0.c (absent); disasm 0x42fae0
    // vtable slot +0x194; thiscall (this, s0), `ret 4` (0x42faf6).
    /** Sets the behaviour/order mode (+0xc0) used by the vision/target scan. */
    setOrderMode(mode: any): any {
      this.field_0xc0 = mode | 0;              // 0x42faea..0x42faed: ecx = this; mov [ecx+0xc0], eax (i32)
      return mode;                             // 0x42faf6: ret 4 (eax = s0)
    }

    // Port of sub_42fb00 — PseudoC-result/sub_42fb00.c; ghidra fcn.0042fb00.c (absent); disasm 0x42fb00
    // vtable slot +0x1a4; thiscall (this, s0 = object pointer), `ret 4` (0x42fb16).
    /** Sets the order/attack target object (+0xb8). */
    setOrderTarget(target: any): any {
      this.field_0xb8 = target;                  // 0x42fb0a..0x42fb0d: ecx = this; mov [ecx+0xb8], eax (ptr)
      return target;                             // 0x42fb16: ret 4 (eax = s0)
    }

    // Port of sub_42fb20 — PseudoC-result/sub_42fb20.c; ghidra fcn.0042fb20.c (absent); disasm 0x42fb20
    // vtable slot +0x1a8 (HP setter); thiscall (this, s0 read as word), `ret 4` (0x42fb35).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax
    // (0x42fb23 `push eax` does not change it) — a caller that uses them needs an UNVERIFIED note there.
    /** Sets current hit points (word +0x20). */
    setCurrentHp(hp: any): any {
      const ax = hp & 0xffff;                 // 0x42fb27: mov ax, word [ebp+8]
      this.field_0x20 = ax;                   // 0x42fb2b..0x42fb2e: ecx = this; mov word [ecx+0x20], ax (u16)
      return ax;                              // ax-only result
    }

    // Port of sub_42fb40 — PseudoC-result/sub_42fb40.c; ghidra fcn.0042fb40.c (absent); disasm 0x42fb40
    // vtable slot +0x1c8 (action/animation state getter); thiscall (this), `ret` (0x42fb53).
    /** Returns the action/animation state (+0xbc): walk dirs, fire dirs, dying. */
    getActionState(): any {
      return this.field_0xbc;                 // 0x42fb47..0x42fb4a: eax = this; mov eax, [eax+0xbc]
    }

    // Port of sub_42fb60 — PseudoC-result/sub_42fb60.c; ghidra fcn.0042fb60.c (absent); disasm 0x42fb60
    // vtable slot +0x1cc (accumulator getter); thiscall (this), `ret` (0x42fb73).
    /** Returns money the unit is carrying (+0xa4). */
    getCarriedMoney(): any {
      return this.field_0xa4;                 // 0x42fb67..0x42fb6a: eax = this; mov eax, [eax+0xa4]
    }

    // Port of sub_42fb80 — PseudoC-result/sub_42fb80.c; ghidra fcn.0042fb80.c (absent); disasm 0x42fb80
    // vtable slot +0x1d0 (accumulator add); thiscall (this, s0), `ret 4` (0x42fb96).
    /** Adds amount to the carried money (+0xa4). */
    addCarriedMoney(amount: any): any {
      this.field_0xa4 = (this.field_0xa4 + amount) | 0; // 0x42fb8a..0x42fb8d: ecx = this; add dword [ecx+0xa4], eax
      return amount;                             // 0x42fb96: ret 4 (eax = s0)
    }

    // Port of sub_42fba0 — PseudoC-result/sub_42fba0.c; ghidra fcn.0042fba0.c (absent); disasm 0x42fba0
    // vtable slot +0x1d4 (accumulator clear); thiscall (this), `ret` (0x42fbb7).
    /** Resets carried money (+0xa4) to zero. */
    clearCarriedMoney(): any {
      this.field_0xa4 = 0;                     // 0x42fbaa: mov dword [eax+0xa4], 0
      return this;                             // 0x42fbb7: ret (eax = this)
    }

    // Port of sub_42fbc0 — PseudoC-result/sub_42fbc0.c; ghidra fcn.0042fbc0.c (absent); disasm 0x42fbc0
    // vtable slot +0x1e8 (clears the alive/valid flag); thiscall (this), `ret` (0x42fbd7).
    /** Clears the alive/valid flag (+0xf0) so the unit gets removed. */
    markForRemoval(): any {
      this.field_0xf0 = 0;                     // 0x42fbca: mov dword [eax+0xf0], 0
      return this;                             // 0x42fbd7: ret (eax = this)
    }

    // Port of sub_42fbe0 — PseudoC-result/sub_42fbe0.c; ghidra fcn.0042fbe0.c (absent); disasm 0x42fbe0
    // vtable slot +0x1ec; thiscall (this, s0 read as word), `ret 4` (0x42fbf8).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax
    // (0x42fbe3 `push eax` does not change it) — a caller that uses them needs an UNVERIFIED note there.
    /** Sets word +0xf8 (scenario flag; nonzero makes AI skip ordering this unit). */
    setAiControlDisabled(flag: any): any {
      const ax = flag & 0xffff;                 // 0x42fbe7: mov ax, word [ebp+8]
      this.field_0xf8 = (ax << 16) >> 16;     // 0x42fbeb..0x42fbee: ecx = this; mov word [ecx+0xf8], ax (i16)
      return ax;                              // ax-only result
    }

    // Port of sub_42fc00 — PseudoC-result/sub_42fc00.c; ghidra fcn.0042fc00.c (absent); disasm 0x42fc00
    // vtable slot +0x1f0; thiscall (this), `ret` (0x42fc14). Loads only ax = word field_0xf8.
    /** Returns word +0xf8; AI gives no orders to units with it set. */
    isAiControlDisabled(): any {
      // 0x42fc07..0x42fc0a: mov eax, [ebp-4]; mov ax, word [eax+0xf8]
      // UNVERIFIED: only ax is written; the upper 16 bits of eax are the upper half of the `this` pointer
      // (unrepresentable). _abi.json says returns "eax"; the int16 field value is returned.
      return this.field_0xf8;                 // 0x42fc14: ret
    }

    // Port of sub_42a150 — PseudoC-result/sub_42a150.c; ghidra fcn.0042a150.c; disasm 0x42a150
    // ctor: thiscall (this, world, host, type, player), ret 0x10 (0x42a413). Returns this.
    /** Constructor (CCharacter). */
    initCharacter(world: any, host: any, type: any, player: any): any {
      const var_10 = zeroInit({}, 'CPtr');  // [ebp-0x10] stack CPtr (decision X2 / X3)
      const var_c = zeroInit({}, 'CPtr');   // [ebp-0xc] stack CPtr
      const var_8 = zeroInit({}, 'CPtr');   // [ebp-0x8] stack CPtr
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-0x4] stack CPtr
      // 0x42a159..0x42a161: push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_423f80 (CMobileObject ctor, ret 8)
      this.initMobileObject(world, host);
      this.field_0xcc.clearValue();           // 0x42a166..0x42a16c: lea ecx,[ebx+0xcc]; call sub_4208f0 (CPtr init)
      this.field_0xd0.clearValue();           // 0x42a171..0x42a177: lea ecx,[ebx+0xd0]; call sub_4208f0 (CPtr init)
      setClass(this, CCharacter);               // 0x42a17c: mov dword [ebx], 0x485320
      // 0x42a182..0x42a26b: string-table pointers, ecx = 0x4a0cc0, push id, push 0x1d; call sub_467000 (ret 8)
      G.data_4a1368 = G.data_4a0cc0.getString(0x1d, 0x0);  // 0x42a190
      G.data_4a136c = G.data_4a0cc0.getString(0x1d, 0x1);  // 0x42a1a3
      G.data_4a1370 = G.data_4a0cc0.getString(0x1d, 0x3);  // 0x42a1b6
      G.data_4a1374 = G.data_4a0cc0.getString(0x1d, 0x4);  // 0x42a1c9
      G.data_4a1378 = G.data_4a0cc0.getString(0x1d, 0x5);  // 0x42a1dc
      G.data_4a137c = G.data_4a0cc0.getString(0x1d, 0x6);  // 0x42a1ef
      G.data_4a1380 = G.data_4a0cc0.getString(0x1d, 0x7);  // 0x42a202
      G.data_4a1384 = 0x484588;                              // 0x42a207: image address of "" (_globals.md l.91)
      G.data_4a1388 = G.data_4a0cc0.getString(0x1d, 0x8);  // 0x42a21f
      G.data_4a138c = G.data_4a0cc0.getString(0x1d, 0x9);  // 0x42a232
      G.data_4a1390 = G.data_4a0cc0.getString(0x1d, 0xa);  // 0x42a245
      G.data_4a1394 = G.data_4a0cc0.getString(0x1d, 0xb);  // 0x42a258
      G.data_4a1398 = G.data_4a0cc0.getString(0x1d, 0xc);  // 0x42a26b
      if (type !== 7) {                     // 0x42a270..0x42a274: cmp dword [ebp+0x10], 7; je 0x42a28d
        // 0x42a276..0x42a27e: push [ebp+0x14]; push 1; ecx = [ebp+8] (world); call sub_43b000 (ret 8)
        const eax_n = world.pickUniqueRandomName(1, player);
        CCharacter.prototype.setUnitName.call(this, eax_n);             // 0x42a283..0x42a286: push eax; ecx = ebx; call sub_42f9c0 (ret 4)
      } else {
        // 0x42a28d..0x42a296: push 0xd; push 0x1d; ecx = 0x4a0cc0; call sub_467000
        const eax_n = G.data_4a0cc0.getString(0x1d, 0xd);
        CCharacter.prototype.setUnitName.call(this, eax_n);             // 0x42a29b..0x42a29e: push eax; ecx = ebx; call sub_42f9c0
      }
      this.field_0xb0 = type | 0;            // 0x42a2a3..0x42a2a6: eax = [ebp+0x10]; mov [ebx+0xb0], eax
      // 0x42a2ac..0x42a2b5: imul eax, eax, 0x34; mov eax, [eax+0x484050]; mov [ebx+0xa0], eax (salary, read-only table)
      this.field_0xa0 = ro_i32((Math.imul(type, 0x34) + 0x484050) | 0);
      this.field_0xa4 = 0;                   // 0x42a2bb..0x42a2bd: xor eax, eax; mov [ebx+0xa4], eax
      this.field_0xa8 = 0;                   // 0x42a2c3: mov [ebx+0xa8], eax (NULL)
      this.field_0x14 = player;                // 0x42a2c9..0x42a2cc: ecx = [ebp+0x14]; mov [ebx+0x14], ecx
      // 0x42a2cf..0x42a2d7: ecx = [ebx+0x28]; call [vt+0x60] (host GetPos); mov [ebx+0x2c], eax (G1 full dword)
      this.field_0x2c = this.field_0x28.getPosition() | 0;
      // 0x42a2da..0x42a2e0: push ebx; ecx = [ebx+0x28]; call [vt+0x80] (attach mobile)
      this.field_0x28.addOccupant(this);
      this.field_0xac = 0;                   // 0x42a2e6..0x42a2e8: xor eax, eax; mov word [ebx+0xac], ax
      // 0x42a2ef..0x42a2ff: ecx = [ebx+0xb0]; imul ecx, ecx, 0x34; mov cx, word [ecx+0x48403e]; mov word [ebx+0x20], cx
      this.field_0x20 = ro_u16((Math.imul(this.field_0xb0, 0x34) + 0x48403e) | 0);
      this.field_0xb4 = 0;                   // 0x42a303: mov [ebx+0xb4], eax (eax = 0)
      this.field_0xb8 = 0;                   // 0x42a309: mov [ebx+0xb8], eax (NULL)
      this.field_0xbc = 0;                   // 0x42a30f: mov [ebx+0xbc], eax
      this.field_0xc0 = CCharacter.prototype.getDefaultOrderMode.call(this) | 0; // 0x42a315..0x42a31c: ecx = ebx; call sub_42a438; mov [ebx+0xc0], eax
      this.field_0xc4 = 1;                   // 0x42a322..0x42a327: eax = 1; mov [ebx+0xc4], eax
      this.field_0xc8 = 0;                   // 0x42a32d: mov word [ebx+0xc8], 0
      // 0x42a336..0x42a345: ecx = ebx; call sub_42e420; cwde; lea eax,[2*eax+1]; push eax (saved, popped @0x42a355)
      const eax_1 = (2 * lo16s(CCharacter.prototype.getMaxVisionRadius.call(this)) + 1) | 0;
      // 0x42a346..0x42a34e: ecx = ebx; call sub_42e420; cwde; lea ecx,[2*eax+1]
      const ecx_1 = (2 * lo16s(CCharacter.prototype.getMaxVisionRadius.call(this)) + 1) | 0;
      // 0x42a355..0x42a356: pop eax; mul ecx (unsigned; low 32 bits used)
      const n = Math.imul(eax_1, ecx_1) >>> 0;
      // 0x42a358..0x42a35e: push eax; call sub_46a378; mov [ebx+0xe4], eax
      // operator new(n) @0x42a359: raw buffer (§12c) — the vision mask, read as bytes (0x42ac95, sub_42b750)
      this.field_0xe4 = new Uint8Array(n);
      this.field_0xe8 = -1;                  // 0x42a364..0x42a369: eax = 0xffffffff; mov word [ebx+0xe8], ax
      this.field_0xea = -1;                  // 0x42a370: mov word [ebx+0xea], ax
      this.field_0xec = 0;                   // 0x42a377: mov word [ebx+0xec], 0
      this.field_0xca = 0;                   // 0x42a380: mov word [ebx+0xca], 0
      this.field_0xdc = 0;                   // 0x42a389: mov word [ebx+0xdc], 0
      this.field_0xe0 = -1000;               // 0x42a392: mov dword [ebx+0xe0], 0xfffffc18
      // 0x42a39c..0x42a3a1: push -0xa; lea ecx,[ebp-0x10]; call sub_402cb0 (ret 4); 0x42a3a6: push dword [eax]
      const s1_cc = var_10.setValue(-0xa).field_0x0;
      // 0x42a3a8..0x42a3b2: lea eax,[ebp-0xc]; push eax; lea ecx,[ebx+0xcc]; call sub_420a90 (ret 8)
      this.field_0xcc.setValueAndCopyTo(var_c, s1_cc);
      // 0x42a3b7..0x42a3bc: push 0; lea ecx,[ebp-8]; call sub_402cb0 (ret 4); 0x42a3c1: push dword [eax]
      const s1_d0 = var_8.setValue(0).field_0x0;
      // 0x42a3c3..0x42a3cd: lea eax,[ebp-4]; push eax; lea ecx,[ebx+0xd0]; call sub_420a90 (ret 8)
      this.field_0xd0.setValueAndCopyTo(var_4, s1_d0);
      // 0x42a3d2..0x42a3dd: call sub_416790; imul eax, eax, 0x3c; neg eax; dec eax; mov [ebx+0xd4], eax
      this.field_0xd4 = (-Math.imul(getBaseTimeInterval(), 0x3c) - 1) | 0;
      this.field_0xd8 = -62;                 // 0x42a3e3: mov dword [ebx+0xd8], 0xffffffc2
      this.field_0xf0 = 1;                   // 0x42a3ed: mov dword [ebx+0xf0], 1
      this.field_0xf4 = -1;                  // 0x42a3f7: mov dword [ebx+0xf4], 0xffffffff
      this.field_0xf8 = 0;                   // 0x42a401: mov word [ebx+0xf8], 0
      // 0x42a40a: add esp, 4 (pops the operator new argument pushed at 0x42a358)
      return this;                           // 0x42a40d: mov eax, ebx; ret 0x10
    }

    vt15c(...args: any[]): any { return (this as any).moveOffCrowdedCell(...args); }   // call sites not yet resolved

    vt16c(...args: any[]): any { return (this as any).getMonthsServed(...args); }   // call sites not yet resolved

    vt170(...args: any[]): any { return (this as any).getSalary(...args); }   // call sites not yet resolved

    vt174(...args: any[]): any { return (this as any).setSalary(...args); }   // call sites not yet resolved

    vt17c(...args: any[]): any { return (this as any).getHealthScore(...args); }   // call sites not yet resolved

    vt184(...args: any[]): any { return (this as any).handleUnusedEvent(...args); }   // call sites not yet resolved

    vt18c(...args: any[]): any { return (this as any).getUnitType(...args); }   // call sites not yet resolved

    vt1a0(...args: any[]): any { return (this as any).arrest(...args); }   // call sites not yet resolved

    vt1b0(...args: any[]): any { return (this as any).getDefaultOrderMode(...args); }   // call sites not yet resolved

    vt1cc(...args: any[]): any { return (this as any).getCarriedMoney(...args); }   // call sites not yet resolved
}

// Port of sub_42a5ce — PseudoC-result/sub_42a5ce.c (titled sub_42a535); disasm 0x42a5ce
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; reached by the fall-through at 0x42a5cb, the jne at
// 0x42a5ab and the tail jumps of the 0x4845a8 cases. Its code is ported inline in sub_42a535 above.
export const sub_42a5ce = unported('sub_42a5ce'); // fragment of sub_42a535, not an entry point

// Port of sub_42a6de — PseudoC-result/sub_42a6de.c; disasm 0x42a6de
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 5 of the jump table at 0x484590.
// Its code is ported inline in sub_42a535 above.
export const sub_42a6de = unported('sub_42a6de'); // fragment of sub_42a535 (jump-table 0x484590 case 5), not an entry point

// Port of sub_42a7e7 — PseudoC-result/sub_42a7e7.c; disasm 0x42a7e7
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 1 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a7e7 = unported('sub_42a7e7'); // fragment of sub_42a535 (jump-table 0x4845a8 case 1), not an entry point

// Port of sub_42a7fb — PseudoC-result/sub_42a7fb.c; disasm 0x42a7fb
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 8 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a7fb = unported('sub_42a7fb'); // fragment of sub_42a535 (jump-table 0x4845a8 case 8), not an entry point

// Port of sub_42a80f — PseudoC-result/sub_42a80f.c; disasm 0x42a80f
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 4 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a80f = unported('sub_42a80f'); // fragment of sub_42a535 (jump-table 0x4845a8 case 4), not an entry point

// Port of sub_42a823 — PseudoC-result/sub_42a823.c; disasm 0x42a823
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 9 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a823 = unported('sub_42a823'); // fragment of sub_42a535 (jump-table 0x4845a8 case 9), not an entry point

// Port of sub_42a834 — PseudoC-result/sub_42a834.c; disasm 0x42a834
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 3 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a834 = unported('sub_42a834'); // fragment of sub_42a535 (jump-table 0x4845a8 case 3), not an entry point

// Port of sub_42a845 — PseudoC-result/sub_42a845.c; disasm 0x42a845
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 2 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a845 = unported('sub_42a845'); // fragment of sub_42a535 (jump-table 0x4845a8 case 2), not an entry point

// Port of sub_42a859 — PseudoC-result/sub_42a859.c; disasm 0x42a859
// Not a function: _abi.json "fragment_of": ["sub_42a535"]; entry 11 of the jump table at 0x4845a8.
// Its code is ported inline in sub_42a535 above.
export const sub_42a859 = unported('sub_42a859');

// Port of sub_42c0f2 — PseudoC-result/sub_42c0f2.c; disasm 0x42c0f2
// Not a function: _abi.json "fragment_of": ["sub_42c0c0"]; entry 3 of the jump table at 0x484648
// (dispatch 0x42c0eb `jmp dword [4*ebx + 0x484648]`). Its code is ported inline in sub_42c0c0 above.
export const sub_42c0f2 = unported('sub_42c0f2'); // fragment of sub_42c0c0 (jump-table case 3), not an entry point

// Port of sub_42c11b — PseudoC-result/sub_42c11b.c; disasm 0x42c11b
// Not a function: _abi.json "fragment_of": ["sub_42c0c0"]; entry 10 of the jump table at 0x484648.
// Its code is ported inline in sub_42c0c0 above.
export const sub_42c11b = unported('sub_42c11b'); // fragment of sub_42c0c0 (jump-table case 10), not an entry point

// Port of sub_42c144 — PseudoC-result/sub_42c144.c; disasm 0x42c144
// Not a function: _abi.json "fragment_of": ["sub_42c0c0"]; entries 11, 12 of the jump table at 0x484648.
// Its code is ported inline in sub_42c0c0 above.
export const sub_42c144 = unported('sub_42c144');

// Port of sub_42c3be — PseudoC-result/sub_42c3be.c; disasm 0x42c3be
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"]; entry 5 of the jump table at 0x48467c
// (dispatch 0x42c251 `jmp dword [4*ebx + 0x48467c]`). Its code is ported inline in sub_42c1f6 above.
export const sub_42c3be = unported('sub_42c3be'); // fragment of sub_42c1f6 (jump-table case 5), not an entry point

// Port of sub_42c3ec — PseudoC-result/sub_42c3ec.c; disasm 0x42c3ec
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"]; entry 6 of the jump table at 0x48467c.
// Its code is ported inline in sub_42c1f6 above.
export const sub_42c3ec = unported('sub_42c3ec'); // fragment of sub_42c1f6 (jump-table case 6), not an entry point

// Port of sub_42c41a — PseudoC-result/sub_42c41a.c; disasm 0x42c41a
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"]; entry 4 of the jump table at 0x48467c.
// Its code is ported inline in sub_42c1f6 above.
export const sub_42c41a = unported('sub_42c41a'); // fragment of sub_42c1f6 (jump-table case 4), not an entry point

// Port of sub_42c445 — PseudoC-result/sub_42c445.c; disasm 0x42c445
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"] (Mobiles.md §9); a jump-table case body of
// sub_42c1f6 (CCharacter slot +0xc0, ported in CCharacter_part2.js) that uses its esi/[ebp-0x14] frame.
export const sub_42c445 = unported('sub_42c445'); // fragment of sub_42c1f6 (jump-table case), not an entry point

// Port of sub_42c470 — PseudoC-result/sub_42c470.c; disasm 0x42c470
// Not a function: _abi.json "fragment_of": ["sub_42c1f6"] (Mobiles.md §9); a jump-table case body of
// sub_42c1f6 (ported in CCharacter_part2.js); it ends in sub_42c1f6's epilogue 0x42c4a4 (ret 8).
export const sub_42c470 = unported('sub_42c470');

// Port of sub_42e712 — PseudoC-result/sub_42e712.c; disasm 0x42e712
// Not a function: _abi.json "fragment_of": ["sub_42e660"] (Mobiles.md §9); jump-table 0x484a1c case 2 of
// sub_42e660 (ported inline above), using its esi/edi/[ebp+8] frame.
export const sub_42e712 = unported('sub_42e712');
