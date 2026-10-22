// C45fd50 "CGameRank" — no vtable, size 0x1c (UIObjectsSmall.md §9; _layouts.json "C45fd50").
// Fields: +0x0 ptr surface (Pics\GameRank.bmp), +0x4 int32 hovered button, +0x8 int32[5] rank bar lengths.
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5), as in free_402000.js.
// Read-only image data used here (_globals.json "mutable": false): 0x48e4dc..0x48e4e8 (hover box), the
// 5 × 0x10-byte bar table 0x48e4ec..0x48e53b ({x, y, ?, ?}; 0x48e4f0 = entry0 +4, 0x48e4f8 = entry0 +0xc), and the
// sub_45fd50 jump table 0x48e53c (reko Capone_CRT_XIA_0000.asm l.6983-6984).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { idiv32, lo16u, ule, ult } from "../runtime/mem.js";
import { div, fromDouble, fromInt32, mul, sub, toDouble } from "../runtime/x87.js";
import { CDib } from "./classes.ts";
import { crtFtol } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C45fd50 has no vtable; its member functions are methods of this class (create one with new C45fd50()).
export class C45fd50 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_45fd50 — PseudoC-result/sub_45fd50.c; ghidra fcn.0045fd50.c; disasm 0x45fd50
    // ctor. __thiscall: ecx = this (spilled [ebp-0x68] @0x45fd59), one stack slot s0 = CWorld* (ret 4 @0x45ff73).
    // s0 is only used here (not stored). Returns this.
    // Phase 1 scans every active player (CWorld list 2, slot +0x54 != 0) and records, in the local min/max pairs
    // [ebp-0x58..ebp-0x34], the min and max over players of: slot +0x60, slot +0x64, the count of their list-1
    // objects with slot +0x18c != 7, the count of their list-0 objects with slot +0 == 0 and slot +0x1cc == 0, and
    // the same with slot +0x1cc != 0. Phase 2 places the local player (sub_43c184) on each range as a bar length.
    /** Computes the local player's rank bar lengths relative to all players' min/max stats. */
    initGameRank(world: any): any {
      this.surface = 0;                               // 0x45fd5f: mov dword [eax], 0x0
      this.hoveredButton = -1;                              // 0x45fd65: mov dword [eax+0x4], 0xffffffff
      // Local int32 pairs at [ebp-0x58..ebp-0x31]: mm[k] = dword [ebp-0x58 + 4*k], k = 0..9.
      // Pair i = (min mm[2i], max mm[2i+1]). Int32Array stores truncate to int32 like the dword stores.
      const mm = new Int32Array(10);
      // 0x45fd6c..0x45fd74: lea edx, [ebp-0x54] (mm[1]); ecx = this + 0x8; jmp 0x45ff76 (loop body first)
      let edx: any = 1;                                        // index into mm of [edx]
      let ecx: any = 0;                                        // index into this.field_0x8 of [ecx]
      do {
        this.rankBarLengths[ecx] = 0x78;                     // 0x45ff76: mov dword [ecx], 0x78
        mm[edx - 1] = 0x7fffffff;                         // 0x45ff7c: mov dword [edx-0x4], 0x7fffffff (min)
        mm[edx] = 0x80000000 | 0;                         // 0x45ff83: mov dword [edx], 0x80000000 (max)
        edx = edx + 2;                                    // 0x45ff89: add edx, 0x8
        ecx = ecx + 1;                                    // 0x45ff8c: add ecx, 0x4
      } while (edx < 11);                                 // 0x45ff8f..0x45ff94: lea eax, [ebp-0x2c] (= mm[11]); cmp edx, eax; jb 0x45ff76
      // 0x45ff96: jmp 0x45fd79
      // 0x45fd79..0x45fd82: push 0; push 4; push 2; ecx = s0; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [eax] (§7a stack-sharing).
      const var_64 = world.getCategoryList(2);                   // 0x45fd87..0x45fd89: mov ecx, eax; mov [ebp-0x64], ecx
      let var_60: any = var_64.seek(4, 0);      // 0x45fd8c..0x45fd92: call [eax]; mov [ebp-0x60], eax
      if (var_60 !== 0) {                                 // 0x45fd90/0x45fd95: test eax, eax; jne 0x45ff9b
        do {
          // 0x45ff9b
          // 0x45ff9b..0x45ffa5: ecx = [ebp-0x60]; call [vt+0x54]; test eax, eax; je 0x460093
          if (var_60.isAlive() !== 0) {
            // 0x45ffab..0x45ffb6: call [vt+0x64]; cmp eax, [ebp-0x4c]; jle 0x45ffc3 (signed)
            if ((var_60.getNetIncome() | 0) > mm[3]) {
              mm[3] = var_60.getNetIncome();        // 0x45ffb8..0x45ffc0: call [vt+0x64]; mov [ebp-0x4c], eax
            }
            // 0x45ffc3..0x45ffce: call [vt+0x64]; cmp eax, [ebp-0x50]; jge 0x45ffdb (signed)
            if ((var_60.getNetIncome() | 0) < mm[2]) {
              mm[2] = var_60.getNetIncome();        // 0x45ffd0..0x45ffd8: call [vt+0x64]; mov [ebp-0x50], eax
            }
            // 0x45ffdb..0x45ffe6: call [vt+0x60]; cmp eax, [ebp-0x54]; jle 0x45fff3 (signed)
            if ((var_60.getCash() | 0) > mm[1]) {
              mm[1] = var_60.getCash();        // 0x45ffe8..0x45fff0: call [vt+0x60]; mov [ebp-0x54], eax
            }
            // 0x45fff3..0x45fffe: call [vt+0x60]; cmp eax, [ebp-0x58]; jge 0x46000b (signed)
            if ((var_60.getCash() | 0) < mm[0]) {
              mm[0] = var_60.getCash();        // 0x460000..0x460008: call [vt+0x60]; mov [ebp-0x58], eax
            }
            let var_30: any = 0;                               // 0x46000b: mov dword [ebp-0x30], 0x0
            // 0x460012..0x46001b: push 0; push 4; push 1; ecx = s0; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
            let esi: any = world.getCategoryList(1);                  // 0x460020: mov esi, eax
            let ebx: any = esi.seek(4, 0);         // 0x460022..0x460028: call [edx]; mov ebx, eax
            if (ebx !== 0) {                              // 0x46002a..0x46002c: test ebx, ebx; jne 0x460153
              do {
                // 0x460153..0x46015d: ecx = ebx; call [vt+0x78]; cmp eax, [ebp-0x60]; jne 0x460171
                // 0x46015f..0x46016c: call [vt+0x18c]; cmp eax, 0x7; je 0x460171
                if (ebx.getOwner() === var_60 && (ebx.getUnitType() | 0) !== 7) {
                  var_30 = (var_30 + 1) | 0;              // 0x46016e: inc dword [ebp-0x30]
                }
                ebx = esi.seek(5, 0);         // 0x460171..0x46017b: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
              } while (ebx !== 0);                        // 0x46017d..0x46017f: test ebx, ebx; jne 0x460153
              // 0x460181: jmp 0x460032
            }
            // 0x460032..0x460038: cmp eax(=[ebp-0x30]), [ebp-0x44]; jle 0x46003d
            if (var_30 > mm[5]) {
              mm[5] = var_30;                             // 0x46003a: mov [ebp-0x44], eax
            }
            // 0x46003d..0x460043: cmp eax, [ebp-0x48]; jge 0x460048
            if (var_30 < mm[4]) {
              mm[4] = var_30;                             // 0x460045: mov [ebp-0x48], eax
            }
            var_30 = 0;                                   // 0x460048..0x46004a: xor ecx, ecx; mov [ebp-0x30], ecx
            let edi: any = 0;                                  // 0x46004d: mov edi, ecx
            // 0x46004f..0x460056: push 0; push 4; push 0; ecx = s0; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
            esi = world.getCategoryList(0);                      // 0x46005b: mov esi, eax
            ebx = esi.seek(4, 0);             // 0x46005d..0x460063: call [edx]; mov ebx, eax
            if (ebx !== 0) {                              // 0x460065..0x460067: test ebx, ebx; jne 0x460186
              do {
                // 0x460186..0x460190: call [vt+0x78]; cmp eax, [ebp-0x60]; jne 0x4601b0
                // 0x460192..0x46019a: call [vt+0x0]; test eax, eax; jne 0x4601b0
                if (ebx.getOwner() === var_60 && ebx.getKind() === 0) {
                  // 0x46019c..0x4601a8: call [vt+0x1cc]; test eax, eax; je 0x4601af
                  if (ebx.isIllegal() !== 0) {
                    var_30 = (var_30 + 1) | 0;            // 0x4601aa: inc dword [ebp-0x30]; jmp 0x4601b0
                  } else {
                    edi = (edi + 1) | 0;                  // 0x4601af: inc edi
                  }
                }
                ebx = esi.seek(5, 0);         // 0x4601b0..0x4601ba: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
              } while (ebx !== 0);                        // 0x4601bc..0x4601be: test ebx, ebx; jne 0x460186
              // 0x4601c0: jmp 0x46006d
            }
            // 0x46006d..0x460073: cmp eax(=[ebp-0x30]), [ebp-0x34]; jle 0x460078
            if (var_30 > mm[9]) {
              mm[9] = var_30;                             // 0x460075: mov [ebp-0x34], eax
            }
            // 0x460078..0x46007e: cmp eax, [ebp-0x38]; jge 0x460083
            if (var_30 < mm[8]) {
              mm[8] = var_30;                             // 0x460080: mov [ebp-0x38], eax
            }
            // 0x460083..0x460086: cmp edi, [ebp-0x3c]; jle 0x46008b
            if (edi > mm[7]) {
              mm[7] = edi;                                // 0x460088: mov [ebp-0x3c], edi
            }
            // 0x46008b..0x46008e: cmp edi, [ebp-0x40]; jge 0x460093
            if (edi < mm[6]) {
              mm[6] = edi;                                // 0x460090: mov [ebp-0x40], edi
            }
          }
          // 0x460093..0x4600a0: push 0; push 5; ecx = [ebp-0x64]; call [eax]; mov [ebp-0x60], eax
          var_60 = var_64.seek(5, 0);
        } while (var_60 !== 0);                           // 0x46009e/0x4600a3: test eax, eax; jne 0x45ff9b
        // 0x4600a9: jmp 0x45fd9b
      }
      // 0x45fd9b
      const var_5c = world.getLocalPlayer();                      // 0x45fd9b..0x45fda3: ecx = s0; call sub_43c184; mov [ebp-0x5c], eax
      let var_30: any = 0;                                     // 0x45fda6..0x45fda8: xor eax, eax; mov [ebp-0x30], eax
      // 0x45fdab..0x45fdc3: [ebp-0x24] = this+0x18, [ebp-0x20] = this+0x14, [ebp-0x1c] = this+0x10
      //   → field_0x8[4], field_0x8[3], field_0x8[2] (stores below index field_0x8 directly)
      // 0x45fdc6..0x45fdd2: mov ecx, [0x48e4f8]; sub ecx, [0x48e4f0]; mov [ebp-0x2c], ecx
      const var_2c = (ro_i32(0x48e4f8) - ro_i32(0x48e4f0)) | 0;
      // 0x45fdd5..0x45fddb: mov [ebp-0x70], ecx; fild dword [ebp-0x70]; fstp qword [ebp-0x18] (§12a)
      const var_18 = toDouble(fromInt32(var_2c));
      // 0x45fdde..0x45fded: [ebp-0x10] = this+0xc (field_0x8[1]), [ebp-0xc] = this+0x8 (field_0x8[0])
      let var_8: any = 0;                                      // 0x45fdf0: mov [ebp-0x8], eax (byte offset into field_0x8; kept as element index)
      let var_4: any = 0;                                      // 0x45fdf3..0x45fdf6: lea eax, [ebp-0x58]; mov [ebp-0x4], eax (index into mm)
      do {
        // 0x45fdf9..0x45fe01: eax = [ebp-0x4]; ecx = [eax+0x4] - [eax]; mov [ebp-0x28], ecx
        const var_28 = (mm[var_4 + 1] - mm[var_4]) | 0;
        // 0x45fe04..0x45fe08: xor eax, eax; cmp ecx, eax; jle 0x45ff35 (signed)
        // 0x45fe0e..0x45fe14: ebx = [ebp-0x30]; cmp ebx, 0x4; ja 0x45ff35 (unsigned)
        if (var_28 > 0 && ule(var_30, 4)) {
          // 0x45fe1a: jmp dword [4*ebx + 0x48e53c]; table (reko Capone_CRT_XIA_0000.asm l.6983-6984):
          //   0x45fe21, 0x45fe50, 0x45fe7f, 0x45febd, 0x45fefa
          switch (var_30) {
            case 0: {
              // 0x45fe21: mov eax, [ebp-0x2c]; push eax (register save; popped @0x45fe43 — slot +0x60 takes no stack
              //           args, it is called without pushes @0x45ffdb)
              // 0x45fe25..0x45fe2a: ecx = [ebp-0x5c]; call [vt+0x60]
              const var_70 = var_5c.getCash() | 0;   // 0x45fe2d: mov [ebp-0x70], eax
              // 0x45fe30..0x45fe39: fild [ebp-0x70]; fisub [ebp-0x58]; fmul qword [ebp-0x18]; fidiv [ebp-0x28] (§12a)
              // 0x45fe3c: call sub_469efb (ST0 → int32, truncating)
              ecx = crtFtol(div(mul(sub(fromInt32(var_70), fromInt32(mm[0])), fromDouble(var_18)), fromInt32(var_28)));
              // 0x45fe41..0x45fe49: mov ecx, eax; pop eax; sub eax, ecx; ecx = [ebp-0xc]; mov [ecx], eax
              this.rankBarLengths[0] = (var_2c - ecx) | 0;
              break;                                      // 0x45fe4b: jmp 0x45ff35
            }
            case 1: {
              // 0x45fe50..0x45fe59: push [ebp-0x2c] (register save); ecx = [ebp-0x5c]; call [vt+0x64]
              const var_70 = var_5c.getNetIncome() | 0;   // 0x45fe5c: mov [ebp-0x70], eax
              // 0x45fe5f..0x45fe68: fild [ebp-0x70]; fisub [ebp-0x50]; fmul qword [ebp-0x18]; fidiv [ebp-0x28] (§12a)
              // 0x45fe6b: call sub_469efb (ST0 → int32, truncating)
              ecx = crtFtol(div(mul(sub(fromInt32(var_70), fromInt32(mm[2])), fromDouble(var_18)), fromInt32(var_28)));
              // 0x45fe70..0x45fe78: mov ecx, eax; pop eax; sub eax, ecx; ecx = [ebp-0x10]; mov [ecx], eax
              this.rankBarLengths[1] = (var_2c - ecx) | 0;
              break;                                      // 0x45fe7a: jmp 0x45ff35
            }
            case 2: {
              let edi: any = 0;                                // 0x45fe7f: xor edi, edi
              // 0x45fe81..0x45fe89: push eax (0); push 4; push 1; ecx = s0; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
              const esi = world.getCategoryList(1);              // 0x45fe8e: mov esi, eax
              let ebx: any = esi.seek(4, 0);       // 0x45fe90..0x45fe96: call [edx]; mov ebx, eax
              if (ebx !== 0) {                            // 0x45fe98..0x45fe9a: test ebx, ebx; jne 0x4600ae
                do {
                  // 0x4600ae..0x4600b8: call [vt+0x78]; cmp eax, [ebp-0x5c]; jne 0x4600ca
                  // 0x4600ba..0x4600c7: call [vt+0x18c]; cmp eax, 0x7; je 0x4600ca
                  if (ebx.getOwner() === var_5c && (ebx.getUnitType() | 0) !== 7) {
                    edi = (edi + 1) | 0;                  // 0x4600c9: inc edi
                  }
                  ebx = esi.seek(5, 0);       // 0x4600ca..0x4600d4: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
                } while (ebx !== 0);                      // 0x4600d6..0x4600d8: test ebx, ebx; jne 0x4600ae
                // 0x4600da: jmp 0x45fea0
              }
              // 0x45fea0..0x45feae: push [ebp-0x2c] (save); eax = edi - [ebp-0x48]; imul eax, [ebp-0x2c]; cdq;
              //                     idiv dword [ebp-0x28] (signed, truncating; [ebp-0x28] > 0 here)
              ecx = idiv32(Math.imul((edi - mm[4]) | 0, var_2c), var_28, 0x45feae);
              // 0x45feb1..0x45feb9: mov ecx, eax; pop eax; sub eax, ecx; ecx = [ebp-0x1c]; mov [ecx], eax
              this.rankBarLengths[2] = (var_2c - ecx) | 0;
              break;                                      // 0x45febb: jmp 0x45ff35
            }
            case 3: {
              let edi: any = 0;                                // 0x45febd: xor edi, edi
              // 0x45febf..0x45fec6: push eax (0); push 4; push eax (0); ecx = s0; call sub_43aef0 (ret 4)
              const esi = world.getCategoryList(0);              // 0x45fecb: mov esi, eax
              let ebx: any = esi.seek(4, 0);       // 0x45fecd..0x45fed3: call [edx]; mov ebx, eax
              if (ebx !== 0) {                            // 0x45fed5..0x45fed7: test ebx, ebx; jne 0x4600df
                do {
                  // 0x4600df..0x4600e9: call [vt+0x78]; cmp eax, [ebp-0x5c]; jne 0x460104
                  // 0x4600eb..0x4600f3: call [vt+0x0]; test eax, eax; jne 0x460104
                  // 0x4600f5..0x460101: call [vt+0x1cc]; test eax, eax; jne 0x460104
                  if (ebx.getOwner() === var_5c && ebx.getKind() === 0 && ebx.isIllegal() === 0) {
                    edi = (edi + 1) | 0;                  // 0x460103: inc edi
                  }
                  ebx = esi.seek(5, 0);       // 0x460104..0x46010e: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
                } while (ebx !== 0);                      // 0x460110..0x460112: test ebx, ebx; jne 0x4600df
                // 0x460114: jmp 0x45fedd
              }
              // 0x45fedd..0x45feeb: push [ebp-0x2c] (save); eax = edi - [ebp-0x40]; imul eax, [ebp-0x2c]; cdq; idiv [ebp-0x28]
              ecx = idiv32(Math.imul((edi - mm[6]) | 0, var_2c), var_28, 0x45feeb);
              // 0x45feee..0x45fef6: mov ecx, eax; pop eax; sub eax, ecx; ecx = [ebp-0x20]; mov [ecx], eax
              this.rankBarLengths[3] = (var_2c - ecx) | 0;
              break;                                      // 0x45fef8: jmp 0x45ff35
            }
            case 4: {
              let edi: any = 0;                                // 0x45fefa: mov edi, eax (eax = 0 from 0x45fe04)
              // 0x45fefc..0x45ff03: push eax (0); push 4; push eax (0); ecx = s0; call sub_43aef0 (ret 4)
              const esi = world.getCategoryList(0);              // 0x45ff08: mov esi, eax
              let ebx: any = esi.seek(4, 0);       // 0x45ff0a..0x45ff10: call [edx]; mov ebx, eax
              if (ebx !== 0) {                            // 0x45ff12..0x45ff14: test ebx, ebx; jne 0x460119
                do {
                  // 0x460119..0x460123: call [vt+0x78]; cmp eax, [ebp-0x5c]; jne 0x46013e
                  // 0x460125..0x46012d: call [vt+0x0]; test eax, eax; jne 0x46013e
                  // 0x46012f..0x46013b: call [vt+0x1cc]; test eax, eax; je 0x46013e
                  if (ebx.getOwner() === var_5c && ebx.getKind() === 0 && ebx.isIllegal() !== 0) {
                    edi = (edi + 1) | 0;                  // 0x46013d: inc edi
                  }
                  ebx = esi.seek(5, 0);       // 0x46013e..0x460148: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
                } while (ebx !== 0);                      // 0x46014a..0x46014c: test ebx, ebx; jne 0x460119
                // 0x46014e: jmp 0x45ff1a
              }
              // 0x45ff1a..0x45ff28: push [ebp-0x2c] (save); eax = edi - [ebp-0x38]; imul eax, [ebp-0x2c]; cdq; idiv [ebp-0x28]
              ecx = idiv32(Math.imul((edi - mm[8]) | 0, var_2c), var_28, 0x45ff28);
              // 0x45ff2b..0x45ff33: mov ecx, eax; pop eax; sub eax, ecx; ecx = [ebp-0x24]; mov [ecx], eax
              this.rankBarLengths[4] = (var_2c - ecx) | 0;
              break;
            }
          }
        }
        // 0x45ff35..0x45ff41: eax = [ebp-0x8] + [ebp-0xc] (&field_0x8[i]); cmp dword [eax], 0; jns 0x45ff43; mov [eax], 0
        if ((this.rankBarLengths[var_8] | 0) < 0) {
          this.rankBarLengths[var_8] = 0;
        }
        // 0x45ff43..0x45ff53: eax = [ebp-0x8] + [ebp-0xc]; cmp [eax], [ebp-0x2c]; jle 0x45ff55 (signed); mov [eax], [ebp-0x2c]
        if ((this.rankBarLengths[var_8] | 0) > var_2c) {
          this.rankBarLengths[var_8] = var_2c;
        }
        var_8 = var_8 + 1;                                // 0x45ff55: add dword [ebp-0x8], 0x4
        var_4 = var_4 + 2;                                // 0x45ff59: add dword [ebp-0x4], 0x8
        var_30 = (var_30 + 1) | 0;                        // 0x45ff5d: inc dword [ebp-0x30]
      } while (ult(var_30, 5));                           // 0x45ff60..0x45ff64: cmp dword [ebp-0x30], 0x5; jb 0x45fdf9
      return this;                                      // 0x45ff6a: mov eax, [ebp-0x68]; ret 4
    }

    // Port of sub_4601c5 — PseudoC-result/sub_4601c5.c; ghidra fcn.004601c5.c; disasm 0x4601c5
    // Cleanup. __thiscall: ecx = this (@0x4601c9), plain `ret` (0x4601df). Releases the surface.
    /** Releases the GameRank.bmp surface. */
    releaseSurface(): any {
      let eax: any = this.surface;                            // 0x4601cb: mov eax, [ebx]
      if (eax !== 0) {                                    // 0x4601cd..0x4601cf: test eax, eax; je 0x4601dd
        // 0x4601d1..0x4601d4: push eax; mov eax, [eax]; call [eax+0x8] (IUnknown::Release)
        eax = eax.release();
        this.surface = 0;                                // 0x4601d7: mov dword [ebx], 0x0
      }
      return eax;                                         // 0x4601dd..0x4601df: eax = 0 or the Release result
    }

    // Port of sub_4601e0 — PseudoC-result/sub_4601e0.c; ghidra fcn.004601e0.c; disasm 0x4601e0
    // __thiscall: ecx = this (spilled @0x4601e4), one stack slot s0 (ret 4 @0x460203), never read.
    // The `push eax` @0x4601e3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the rank bitmap; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();                          // 0x4601e7..0x4601ed: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurface();                      // 0x4601f2..0x4601f5: ecx = [ebp-0x4]; call sub_460206
      // 0x4601fa..0x4601ff: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_460206 — PseudoC-result/sub_460206.c; ghidra fcn.00460206.c; disasm 0x460206
    // __thiscall: ecx = this (@0x46020d), plain `ret` (0x460257/0x460288). Loads Pics\GameRank.bmp into +0x0 and
    // sets its colour key from pixel (0xef, 0x1a5). Returns 1, or 0 if the surface could not be loaded.
    /** Loads GameRank.bmp and sets its colour key; returns 1 or 0. */
    loadSurface(): any {
      const var_8 = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      var_8.initDib();                                  // 0x46020f..0x460212: lea ecx, [ebp-0x8]; call sub_407d50 (CDib ctor)
      // 0x460217..0x46022c: push 0; push 0; push 0x48e550 ("Pics\GameRank.bmp", _globals.md); ecx = [0x477994];
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (_abi.json params s0..s3); sub_407830 reads only [ebp+0x8] and [ebp+0xc]
      // (0x40783a, 0x407899/0x40789c). All pushed values are passed literally (§7a).
      const eax = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e550, 0, 0);
      this.surface = eax;                                // 0x460234: mov [ebx], eax
      if (eax === 0) {                                    // 0x460236..0x460238: test eax, eax; jne 0x460258
        // 0x46023a..0x460241: push 0; push 0x48e562 ("Couldn't load surface", _globals.md); call sub_437280
        appendErrorLog(0x48e562, 0);
        var_8.destructDib();                                // 0x460246..0x460249: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
        // 0x46024e: add esp, 0x8
        return 0;                                         // 0x460251: xor eax, eax
      }
      // 0x460258..0x460269: push 0x1a5; push 0xef; push dword [ebx]; call sub_407d14; add esp, 0xc
      const eax_1 = getSurfacePixel(this.surface, 0xef, 0x1a5);
      // 0x46026c..0x46026f: push eax; push dword [ebx]; call sub_407ce7
      ddSetColorKey(this.surface, eax_1);
      var_8.destructDib();                                  // 0x460274..0x460277: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
      // 0x46027c: add esp, 0x8
      return 1;                                           // 0x46027f: mov eax, 0x1
    }

    // Port of sub_460290 — PseudoC-result/sub_460290.c; ghidra fcn.00460290.c; disasm 0x460290
    // Draw. __thiscall: ecx = this (@0x460299), plain `ret` (0x460390). Returns the final eax (see return sites).
    /** Blits the rank panel and the five rank bars. */
    drawScreen(): any {
      // 0x46029b..0x4602a6: ecx = [0x477994]; call sub_41ab62; mov ebx, eax (back-buffer surface)
      const ebx = G.data_477994.getBackBuffer();
      // [ebp-0x14] RECT: +0x0 left [ebp-0x14], +0x4 top [ebp-0x10], +0x8 right [ebp-0xc], +0xc bottom [ebp-0x8]
      // Stack-local Win32 RECT (§12d), passed by reference to BltFast.
      const var_14 = zeroInit({}, 'W32_RECT');
      var_14.field_0x0 = 0;                               // 0x4602a8..0x4602aa: xor ecx, ecx; mov [ebp-0x14], ecx
      var_14.field_0x4 = 0;                               // 0x4602ad: mov [ebp-0x10], ecx
      var_14.field_0x8 = 0x258;                           // 0x4602b0: mov dword [ebp-0xc], 0x258
      var_14.field_0xc = 0x190;                           // 0x4602b7: mov dword [ebp-0x8], 0x190
      if (ebx === 0) {                                    // 0x4602be..0x4602c0: test ebx, ebx; je 0x46038a
        return ebx;                                       // 0x46038a: eax = ebx = 0
      }
      if (this.surface === 0) {                          // 0x4602c6..0x4602c8: cmp dword [edi], ecx(0); je 0x46038a
        return ebx;                                       // 0x46038a: eax still = sub_41ab62 result (ebx)
      }
      let esi: any;
      for (;;) {
        // 0x4602ce: push 0; push &rect; push dword [edi]; push 0x64; push 0x64; push ebx; call [[ebx]+0x1c] (BltFast)
        esi = ebx.bltFast(0x64, 0x64, this.surface, var_14, 0);   // 0x4602e0: mov esi, eax
        if (esi === 0) break;                             // 0x4602e2..0x4602e4: test esi, esi; je 0x460301
        // 0x4602e6..0x4602ec: cmp esi, 0x887601c2 (DDERR_SURFACELOST); jne 0x460391
        if ((esi | 0) === (0x887601c2 | 0)) {
          esi = restoreAppSurfaces();                             // 0x4602f2..0x4602f7: call sub_419290; mov esi, eax
          if (esi !== 0) break;                           // 0x4602f9..0x4602fb: test esi, esi; je 0x460391 (else fall to 0x460301)
        }
        // 0x460391..0x46039d: cmp esi, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x4602ce; jmp 0x460301
        if ((esi | 0) !== (0x8876021c | 0)) break;
      }
      // 0x460301
      let eax: any;
      if (this.hoveredButton === 0) {                          // 0x460301..0x460305: cmp dword [edi+0x4], 0x0; jne 0x46033b
        var_14.field_0x0 = 0;                             // 0x460307: mov dword [ebp-0x14], 0x0
        var_14.field_0x4 = 0x190;                         // 0x46030e: mov dword [ebp-0x10], 0x190
        var_14.field_0x8 = 0x64;                          // 0x460315: mov dword [ebp-0xc], 0x64
        var_14.field_0xc = 0x1a9;                         // 0x46031c: mov dword [ebp-0x8], 0x1a9
        // 0x460323..0x460338: push 0x10; push &rect; push dword [edi]; push 0x1d4; push 0x15e; push ebx; call [[ebx]+0x1c]
        eax = ebx.bltFast(0x15e, 0x1d4, this.surface, var_14, 0x10);
      }
      // 0x46033b
      var_14.field_0x0 = 0x64;                            // 0x46033b: mov dword [ebp-0x14], 0x64
      var_14.field_0x4 = 0x190;                           // 0x460342: mov dword [ebp-0x10], 0x190
      var_14.field_0x8 = 0x96;                            // 0x460349: mov dword [ebp-0xc], 0x96
      var_14.field_0xc = 0x1cc;                           // 0x460350: mov dword [ebp-0x8], 0x1cc
      let esi_1: any = 0x48e4ec;                               // 0x460357: mov esi, 0x48e4ec (bar table, stride 0x10)
      let var_4: any = 0;                                      // 0x46035c..0x46035f: lea ecx, [edi+0x8]; mov [ebp-0x4], ecx (index into field_0x8)
      do {
        // 0x460362..0x460378: push 0x11; push &rect; push dword [edi]; ecx = [esi+0x4] + dword [[ebp-0x4]]; push ecx;
        //                     push dword [esi]; push ebx; call [[ebx]+0x1c] (BltFast)
        eax = ebx.bltFast(ro_i32(esi_1), (ro_i32(esi_1 + 0x4) + this.rankBarLengths[var_4]) | 0, this.surface, var_14, 0x11);
        esi_1 = esi_1 + 0x10;                             // 0x46037b: add esi, 0x10
        var_4 = var_4 + 1;                                // 0x46037e: add dword [ebp-0x4], 0x4
      } while (ult(esi_1, 0x48e53c));                     // 0x460382..0x460388: cmp esi, 0x48e53c; jb 0x460362
      return eax;                                         // 0x46038a: eax = result of the last BltFast
    }

    // Port of sub_4603f0 — PseudoC-result/sub_4603f0.c; ghidra fcn.004603f0.c; disasm 0x4603f0
    // Hover. __thiscall: ecx = this (@0x4603f4), two stack slots s0 = x, s1 = y (each read as movzx word; ret 8 @0x46044c).
    /** Updates the hover state over the close box, playing a sound when entering it. */
    handleMouseMove(x: any, y: any): any {
      // 0x4603f6: lea eax, [edx+0x4]
      const ebx = this.hoveredButton;                          // 0x4603f9: mov ebx, [eax]
      this.hoveredButton = -1;                                 // 0x4603fb: mov dword [eax], 0xffffffff
      let ecx: any = lo16u(y);                                // 0x460401: movzx ecx, word [ebp+0xc]
      // 0x460405..0x460413: cmp ecx, [0x48e4e0]; jle 0x46042f; cmp ecx, [0x48e4e8]; jge 0x46042f (signed)
      if (ecx > ro_i32(0x48e4e0) && ecx < ro_i32(0x48e4e8)) {
        ecx = lo16u(x);                                  // 0x460415: movzx ecx, word [ebp+0x8]
        // 0x460419..0x460427: cmp ecx, [0x48e4dc]; jle 0x46042f; cmp ecx, [0x48e4e4]; jge 0x46042f (signed)
        if (ecx > ro_i32(0x48e4dc) && ecx < ro_i32(0x48e4e4)) {
          this.hoveredButton = 0;                              // 0x460429: mov dword [eax], 0x0
        }
      }
      const eax = this.hoveredButton;                          // 0x46042f: mov eax, [edx+0x4]
      // 0x460432..0x460439: cmp eax, -0x1; jle 0x46044a (signed); cmp eax, ebx; je 0x46044a
      if ((eax | 0) > -1 && eax !== ebx) {
        // 0x46043b..0x460445: push 0; push 0x9; ecx = [0x477994]; call sub_41d670 (ret 8)
        return G.data_477994.playSound(9, 0);
      }
      return eax;                                         // 0x46044a..0x46044c: eax = [edx+0x4]
    }

    // Port of sub_460450 — PseudoC-result/sub_460450.c; ghidra fcn.00460450.c; disasm 0x460450
    // Restore surfaces. __thiscall: ecx = this (@0x460455), plain `ret` (0x460471).
    /** Restores the screen surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const ecx = this.surface;                          // 0x460457: mov ecx, [ebx]
      // 0x460459..0x46045c: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore; IsLost is +0x60) — no NULL check
      const esi = ecx.restore();                  // 0x46045f: mov esi, eax
      if (esi === 0) {                                    // 0x460461..0x460463: test esi, esi; jne 0x46046c
        this.loadSurface();                                  // 0x460465..0x460467: mov ecx, ebx; call sub_460206
      }
      return esi;                                         // 0x46046c: mov eax, esi
    }
}

