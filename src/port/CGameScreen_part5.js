// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0 (docs/specs/structs/UIObjectsBig.md "CGameScreen").
// Part 5: minimap draw (sub_40ebd0), sync-window release/load (sub_40f290, sub_40ff60), chat/text-entry
// commit (sub_40f2b7), map hit test (sub_40f701) and the surface/colour loader (sub_40fa16).
//
// Representation notes:
//   field_0x8e8 is the u16[10] colour table (_layouts.json CGameScreen +0x8e8): C `this+0x8e8+2*k` is
//     field_0x8e8[k] (+0x8ec = [2], +0x8ee = [3], +0x8f0 = [4], +0x8f4 = [6], +0x8f6 = [7], +0x8f8 = [8],
//     +0x8fa = [9]).
//   The DDSURFACEDESC passed to sub_40ebd0 is a W32_DDSURFACEDESC; its lpSurface (+0x24) is the raw surface
//     memory, a Uint8Array supplied by the host Lock shim (as in sub_407c20, free_402000.js). A C pointer
//     `lpSurface + n` is kept as the byte offset n into it; 16-bit pixel stores go through wr16 (§12b).
//   The RECT passed to sub_40ebd0 is a W32_RECT (+0 left, +4 top, +8 right, +0xc bottom).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, hi16s, i16, idiv32, lo16s, localRef, setHi16, setLo16, wr16 } from "../runtime/mem.js";
import { sub_414e30, sub_437693, sub_437950, sub_438085 } from "./C437693.js";
import { sub_414e20 } from "./CAppConfig_part1.js";
import { sub_4072c0, sub_407800, sub_407820, sub_408e80, sub_414b40 } from "./CApp_part1.js";
import { sub_414a30, sub_414a94 } from "./CGameScreen_part10.js";
import { sub_4060a1, sub_407d50, sub_442b70, sub_442bc0, sub_442ec6, sub_442fb0 } from "./classes.ts";
import { sub_46956c, sub_46a378, sub_46af0c } from "./crt.js";
import { sub_407830, sub_407c20, sub_407ce7 } from "./free_402000.js";
import { sub_437280 } from "./free_433b20.js";
// </imports>

// Port of sub_40ebd0 — PseudoC-result/sub_40ebd0.c; ghidra fcn.0040ebd0.c; disasm 0x40ebd0
// thiscall (this, s0 = DDSURFACEDESC* of the locked minimap surface, s1 = RECT*), ret 8 (0x40ed5f).
// Plots two pixels per object of list 0 and list 1 of the world into the locked surface, then computes the
// viewport rectangle into *s1 and draws its frame with colour data_4e4dca.
export function sub_40ebd0(arg1, arg2, arg3) {
    const var_80 = arg1;                                    // 0x40ebdc: mov [ebp-0x80], ecx
    // 0x40ebdf..0x40ebec: var_c = &this->+0x8b4; ecx = [var_c]; call sub_414cd0; 0x40ebf1: cwde
    const t0 = lo16s(var_80.field_0x8b4.getMapWidth());
    // 0x40ebf3..0x40ebff: ecx = [var_c]; call sub_414cf0; movsx ecx, cx
    const t1 = lo16s(var_80.field_0x8b4.getMapHeight());
    const var_74 = (t0 + t1) | 0;                           // 0x40ec02..0x40ec05: pop eax; add eax, ecx; mov [ebp-0x74], eax
    // 0x40ec08..0x40ec18: eax = s1->right - s1->left - var_74; cdq; sub eax, edx; sar eax (signed /2)
    const var_7c = (((arg3.field_0x8 - arg3.field_0x0 - var_74) | 0) / 2) | 0;
    // 0x40ec1b..0x40ec29: eax = s1->bottom - s1->top - var_74; cdq; sub eax, edx; sar eax
    const var_78 = (((arg3.field_0xc - arg3.field_0x4 - var_74) | 0) / 2) | 0;
    // 0x40ec2c..0x40ec37: push 0; push 4; push 0; ecx = [var_c]; call sub_43aef0 (ret 4: pops only the 0).
    // The dwords 4 and 0 stay on the stack and are the stack args of the list call [eax] (§7a stack-sharing).
    let var_6c = var_80.field_0x8b4.getCategoryList(0);         // 0x40ec3c..0x40ec3e: mov ecx, eax; mov [ebp-0x6c], ecx
    let edi = var_6c.seek(4, 0);             // 0x40ec41..0x40ec45: call [eax]; mov edi, eax
    if (edi !== 0) {                                        // 0x40ec47..0x40ec49: test edi, edi; jne 0x40ed62
        // 0x40ed62..0x40edbb: loop invariants
        const var_68 = (var_7c + var_7c) | 0;               // 0x40ed62..0x40ed67: add eax, eax
        // var_64 = &s0->lPitch (+0x10), var_60 = &s0->lpSurface (+0x24): re-read below at each use
        const var_5c = ((var_74 | 0) / 2) | 0;              // 0x40ed7c..0x40ed84: cdq; sub eax, edx; sar eax
        // var_58 = &this->+0x8f0, var_54 = +0x8f8, var_50 = +0x8ec, var_4c = +0x8f6, var_48 = +0x8ee
        do {
            // 0x40edbe..0x40edc5: ecx = edi; call [vt+0x60]; mov [ebp-0x70], eax (two words: x at -0x70, y at -0x6e)
            const var_70 = edi.getPosition();
            const var_8 = lo16s(var_70);                    // 0x40edc8..0x40edcc: movsx esi, word [ebp-0x70]; mov [ebp-0x8], esi
            const ecx = hi16s(var_70);                      // 0x40edd2: movsx ecx, word [ebp-0x6e]
            // 0x40edcf..0x40ede4: esi = (var_8 + var_78 + ecx) * [var_64] + var_68 + [var_60]
            // 0x40ede6..0x40edf2: edx = (var_5c - ecx + var_8) * 2; esi += edx
            const esi = (Math.imul((var_8 + var_78 + ecx) | 0, arg2.field_0x10) + var_68
                + (((var_5c - ecx + var_8) | 0) * 2)) | 0;  // byte offset into lpSurface
            // 0x40edf4..0x40edfe: ecx = edi; call [vt+0xe4]; mov ebx, eax
            const ebx = edi.getRelation();
            if (!((ebx >>> 0) > 4)) {                       // 0x40ee00..0x40ee03: cmp ebx, 4; ja 0x40ee7a (unsigned)
                let dx;
                // 0x40ee05: jmp [4*ebx + 0x476f68]; table (image bytes 0x476f68..0x476f7b):
                //   0 -> 0x40f05f, 1 -> 0x40ee0c, 2 -> 0x40ee2f, 3 -> 0x40ee52, 4 -> 0x40f05f
                switch (ebx) {
                case 0:
                case 4:
                    // 0x40f05f..0x40f074: cmp [0x476f50], 0; je 0x40f081; call [vt+0xd4]; test eax, eax; je 0x40f081
                    if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f076..0x40f079: eax = var_4c; mov dx, word [eax] (+0x8f6)
                    } else {
                        dx = arg1.field_0x8e8[3];           // 0x40f081..0x40f084: eax = var_48; mov dx, word [eax] (+0x8ee)
                    }
                    break;
                case 1:
                    // 0x40ee0c..0x40ee21: cmp [0x476f50], 0; je 0x40ee27; call [vt+0xd4]; test; jne 0x40f076
                    if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f076..0x40f079 (+0x8f6)
                    } else {
                        dx = arg1.field_0x8e8[2];           // 0x40ee27..0x40ee2a: eax = var_50; mov dx, word [eax] (+0x8ec)
                    }
                    break;
                case 2:
                    // 0x40ee2f..0x40ee44: same test; jne 0x40f076
                    if (G.data_476f50 !== 0 && edi.vtd4() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f076..0x40f079 (+0x8f6)
                    } else {
                        dx = arg1.field_0x8e8[8];           // 0x40ee4a..0x40ee4d: eax = var_54; mov dx, word [eax] (+0x8f8)
                    }
                    break;
                case 3:
                    // 0x40ee52..0x40ee67: same test; jne 0x40f076
                    if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f076..0x40f079 (+0x8f6)
                    } else {
                        dx = arg1.field_0x8e8[4];           // 0x40ee6d..0x40ee70: eax = var_58; mov dx, word [eax] (+0x8f0)
                    }
                    break;
                }
                wr16(arg2.field_0x24, esi, dx);             // 0x40ee73: mov word [esi], dx
                wr16(arg2.field_0x24, (esi + 2) | 0, dx);   // 0x40ee76: mov word [esi+0x2], dx
            }
            // 0x40ee7a..0x40ee85: push 0; push 5; ecx = [ebp-0x6c]; call [[ecx]]; mov edi, eax
            edi = var_6c.seek(5, 0);
        } while (edi !== 0);                                // 0x40ee87..0x40ee89: test edi, edi; jne 0x40edbe
        // 0x40ee8f: jmp 0x40ec4f
    }
    // 0x40ec4f..0x40ec5e: push 0; push 4; push 1; ecx = this->+0x8b4; call sub_43aef0 (ret 4; 4 and 0 stay for [eax])
    var_6c = var_80.field_0x8b4.getCategoryList(1);             // 0x40ec63..0x40ec65: mov ecx, eax; mov [ebp-0x6c], ecx
    let ebx = var_6c.seek(4, 0);             // 0x40ec68..0x40ec6c: call [eax]; mov ebx, eax
    if (ebx !== 0) {                                        // 0x40ec6e..0x40ec70: test ebx, ebx; jne 0x40ee94
        // 0x40ee94..0x40ef07: loop invariants
        const var_44 = (var_7c + var_7c) | 0;               // 0x40ee94..0x40ee99: add ecx, ecx
        const var_38 = ((var_74 | 0) / 2) | 0;              // 0x40eeae..0x40eeb6: cdq; sub eax, edx; sar eax
        // edi2 = &this->+0x8b4 (0x40eeb9); var_34 = +0x8f8, var_30 = +0x8ec, var_2c = +0x8f4, var_28 = +0x8fa,
        // var_24 = +0x8ee, var_20 = +0x8f6
        do {
            // 0x40ef0a..0x40ef11: ecx = ebx; call [vt+0x60]; mov [ebp-0x70], eax
            const var_70 = ebx.getPosition();
            const var_4 = lo16s(var_70);                    // 0x40ef14..0x40ef18: movsx esi, word [ebp-0x70]; mov [ebp-0x4], esi
            const ecx = hi16s(var_70);                      // 0x40ef1e: movsx ecx, word [ebp-0x6e]
            // 0x40ef1b..0x40ef3e: esi = (var_4 + var_78 + ecx) * [var_40] + var_44 + [var_3c] + (var_38 - ecx + var_4) * 2
            const esi = (Math.imul((var_4 + var_78 + ecx) | 0, arg2.field_0x10) + var_44
                + (((var_38 - ecx + var_4) | 0) * 2)) | 0;  // byte offset into lpSurface
            let dx;
            let store = 0;                                  // 1 = reach the store at 0x40efb8
            // 0x40ef40..0x40ef4c: ecx = ebx; call [vt+0xdc]; test eax, eax; jne 0x40f08c
            if (ebx.isVisible() !== 0) {
                // 0x40f08c..0x40f0a0: call [vt+0x78]; push eax; ecx = [edi2]; call sub_43c184; pop eax; cmp eax, ecx; je 0x40ef80
                const e78 = ebx.getOwner();
                if (e78 === arg1.field_0x8b4.getLocalPlayer()) {
                    // 0x40ef80..0x40ef95: cmp [0x476f50], 0; je 0x40ef9b; call [vt+0xd4]; test; jne 0x40f11b
                    if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f11b..0x40f11e: ecx = var_20; mov dx, word [ecx] (+0x8f6)
                    } else if ((ebx.getUnitType() | 0) === 7) { // 0x40ef9b..0x40efa8: call [vt+0x18c]; cmp eax, 7; jne 0x40efb2
                        dx = arg1.field_0x8e8[9];           // 0x40efaa..0x40efad: ecx = var_28; mov dx, word [ecx] (+0x8fa)
                    } else {
                        dx = arg1.field_0x8e8[3];           // 0x40efb2..0x40efb5: ecx = var_24; mov dx, word [ecx] (+0x8ee)
                    }
                    store = 1;
                } else if (ebx.getOwner() === 0) {   // 0x40f0a6..0x40f0af: call [vt+0x78]; test eax, eax; je 0x40f0fc
                    // 0x40f0fc..0x40f115: cmp [0x476f50], 0; je 0x40ef78; call [vt+0xd4]; test; je 0x40ef78
                    if (G.data_476f50 !== 0 && ebx.vtd4() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f11b..0x40f11e (+0x8f6)
                    } else {
                        dx = arg1.field_0x8e8[6];           // 0x40ef78..0x40ef7b: ecx = var_2c; mov dx, word [ecx] (+0x8f4)
                    }
                    store = 1;
                } else {
                    // 0x40f0b1..0x40f0c6: cmp [0x476f50], 0; je 0x40f0c8; call [vt+0xd4]; test; jne 0x40f11b
                    if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                        dx = arg1.field_0x8e8[7];           // 0x40f11b..0x40f11e (+0x8f6)
                    } else {
                        // 0x40f0c8..0x40f0cf: call [vt+0x78]; push eax. 0x40f0d0..0x40f0d2: ecx = [edi2]; call sub_43c184
                        // (no stack args): the pushed eax is the stack arg of [vt+0xe0] (§7a stack-sharing, 0x40f0cf).
                        const e78b = ebx.getOwner();
                        const pl = arg1.field_0x8b4.getLocalPlayer();
                        // 0x40f0d7..0x40f0e4: mov ecx, eax; call [vt+0xe0]; cmp eax, 2; jne 0x40f0f1
                        if ((pl.getRelation(e78b) | 0) === 2) {
                            dx = arg1.field_0x8e8[8];       // 0x40f0e6..0x40f0e9: ecx = var_34; mov dx, word [ecx] (+0x8f8)
                        } else {
                            dx = arg1.field_0x8e8[2];       // 0x40f0f1..0x40f0f4: ecx = var_30; mov dx, word [ecx] (+0x8ec)
                        }
                    }
                    store = 1;
                }
            } else if ((ebx.getKind() | 0) === 0xc) { // 0x40ef52..0x40ef5b: call [vt+0]; cmp eax, 0xc; jne 0x40efbf
                // 0x40ef5d..0x40ef72: cmp [0x476f50], 0; je 0x40ef78; call [vt+0xd4]; test; jne 0x40f11b
                if (G.data_476f50 !== 0 && ebx.vtd4() !== 0) {
                    dx = arg1.field_0x8e8[7];               // 0x40f11b..0x40f11e (+0x8f6)
                } else {
                    dx = arg1.field_0x8e8[6];               // 0x40ef78..0x40ef7b (+0x8f4)
                }
                store = 1;
            }
            if (store) {
                wr16(arg2.field_0x24, esi, dx);             // 0x40efb8: mov word [esi], dx
                wr16(arg2.field_0x24, (esi + 2) | 0, dx);   // 0x40efbb: mov word [esi+0x2], dx
            }
            // 0x40efbf..0x40efca: push 0; push 5; ecx = [ebp-0x6c]; call [[ecx]]; mov ebx, eax
            ebx = var_6c.seek(5, 0);
        } while (ebx !== 0);                                // 0x40efcc..0x40efce: test ebx, ebx; jne 0x40ef0a
        // 0x40efd4: jmp 0x40ec76
    }
    // 0x40ec76..0x40ec8f: s1->left = var_7c + 2 * (this->+0x8ac / data_476b08)  (cdq; idiv: signed)
    arg3.field_0x0 = (var_7c + 2 * idiv32(var_80.field_0x8ac, ro_i32(0x476b08), 0x40ec80)) | 0;
    // 0x40ec91..0x40eca7: s1->top = this->+0x8b0 / data_476b14 + var_78
    arg3.field_0x4 = (idiv32(var_80.field_0x8b0, ro_i32(0x476b14), 0x40ec9b) + var_78) | 0;
    // 0x40eca9..0x40ecc1: s1->right = s1->left + 2 * (this->+0x908 / data_476b08)
    arg3.field_0x8 = (arg3.field_0x0 + 2 * idiv32(var_80.field_0x908, ro_i32(0x476b08), 0x40ecb3)) | 0;
    // 0x40ecc4..0x40ecd9: s1->bottom = this->+0x90c / data_476b14 + s1->top
    arg3.field_0xc = (idiv32(var_80.field_0x90c, ro_i32(0x476b14), 0x40ecce) + arg3.field_0x4) | 0;
    if (arg3.field_0x4 < 0) {                               // 0x40ecdc..0x40ece0: xor eax, eax; cmp [ecx], eax; jns 0x40ece4
        arg3.field_0x4 = 0;                                 // 0x40ece2: mov [ecx], eax
    }
    // 0x40ece4..0x40ecf6: esi = s1->top * s0->lPitch + 2 * s1->left + s0->lpSurface
    let esi = (Math.imul(arg3.field_0x4, arg2.field_0x10) + 2 * arg3.field_0x0) | 0;
    let edi2 = arg3.field_0x0;                              // 0x40ecff: mov edi, ebx
    // 0x40ecf9..0x40ed03: edx = s1->right + 2; cmp edx, edi; jg 0x40efd9 (signed)
    if (((arg3.field_0x8 + 2) | 0) > edi2) {
        do {
            wr16(arg2.field_0x24, esi, G.data_4e4dca);      // 0x40efde..0x40efe5: mov cx, word [0x4e4dca]; mov word [esi], cx
            esi = (esi + 2) | 0;                            // 0x40efe8..0x40efed: add esi, 2
            edi2 = (edi2 + 1) | 0;                          // 0x40efef: inc edi
        } while (((arg3.field_0x8 + 2) | 0) > edi2);        // 0x40eff0..0x40eff6: edx = [eax] + 2; cmp edx, edi; jg 0x40efde
        // 0x40eff8: jmp 0x40ed09
    }
    edi2 = (arg3.field_0x4 + 1) | 0;                        // 0x40ed09..0x40ed0f: mov edi, [eax+0x4]; inc edi
    if (edi2 < arg3.field_0xc) {                            // 0x40ed10..0x40ed13: cmp edi, [eax+0xc]; jl 0x40effd
        do {
            // 0x40f01e..0x40f03a: cx = [0x4e4dca]; esi = s0->lPitch * edi + 2 * s1->left + s0->lpSurface; mov word [esi], cx
            esi = (Math.imul(arg2.field_0x10, edi2) + 2 * arg3.field_0x0) | 0;
            wr16(arg2.field_0x24, esi, G.data_4e4dca);
            // 0x40f03d..0x40f04b: cx = [0x4e4dca]; edx = s1->right - s1->left; mov word [esi + 2*edx + 0x2], cx
            const edx = (arg3.field_0x8 - arg3.field_0x0) | 0;
            wr16(arg2.field_0x24, (esi + 2 * edx + 2) | 0, G.data_4e4dca);
            edi2 = (edi2 + 1) | 0;                          // 0x40f050: inc edi
        } while (arg3.field_0xc > edi2);                    // 0x40f051..0x40f058: ecx = s1->bottom; cmp ecx, edi; jg 0x40f01e
        // 0x40f05a: jmp 0x40ed19
    }
    // 0x40ed19..0x40ed2b: esi = s1->bottom * s0->lPitch + 2 * s1->left + s0->lpSurface (eax = s0 from 0x40ed1f)
    esi = (Math.imul(arg3.field_0xc, arg2.field_0x10) + 2 * arg3.field_0x0) | 0;
    edi2 = arg3.field_0x0;                                  // 0x40ed34: mov edi, ebx
    // 0x40ed2e..0x40ed38: edx = s1->right + 2; cmp edx, edi; jle 0x40ed59
    if (!(((arg3.field_0x8 + 2) | 0) <= edi2)) {
        // 0x40ed3a..0x40ed3c: mov eax, ecx; add eax, 8 (eax = &s1->right)
        do {
            wr16(arg2.field_0x24, esi, G.data_4e4dca);      // 0x40ed3f..0x40ed46: mov cx, word [0x4e4dca]; mov word [esi], cx
            esi = (esi + 2) | 0;                            // 0x40ed49..0x40ed4e
            edi2 = (edi2 + 1) | 0;                          // 0x40ed50: inc edi
        } while (((arg3.field_0x8 + 2) | 0) > edi2);        // 0x40ed51..0x40ed57: edx = [eax] + 2; cmp edx, edi; jg 0x40ed3f
        return fieldPtr(arg3, 0x8);                         // 0x40ed59..0x40ed5f: eax = s1 + 8
    }
    return arg2;                                            // 0x40ed59..0x40ed5f: eax = s0 (0x40ed1f: mov eax, [ebp+8])
}

// Port of sub_40f290 — PseudoC-result/sub_40f290.c; ghidra fcn.0040f290.c; disasm 0x40f290
// thiscall (this), plain ret (0x40f2b6). Releases the SyncWin surface (+0x10) and clears +0xa3c.
export function sub_40f290(arg1) {
    const ebx = arg1;                                       // 0x40f294: mov ebx, ecx
    let eax = ebx.field_0x10;                               // 0x40f296: mov eax, [ebx+0x10]
    if (eax !== 0) {                                        // 0x40f299..0x40f29b: test eax, eax; je 0x40f2aa
        // 0x40f29d..0x40f2a0: push eax; mov eax, [eax]; call [eax+0x8] (IDirectDrawSurface::Release)
        eax = eax.release();
        ebx.field_0x10 = 0;                                 // 0x40f2a3: mov dword [ebx+0x10], 0
    }
    ebx.field_0xa3c = 0;                                    // 0x40f2aa: mov dword [ebx+0xa3c], 0
    return eax;                                             // 0x40f2b4..0x40f2b6: eax = Release result, or 0
}

// Port of sub_40f2b7 — PseudoC-result/sub_40f2b7.c; ghidra fcn.0040f2b7.c; disasm 0x40f2b7
// thiscall (this, s0), ret 4 (0x40f505). With no text widget (+0x93c) and s0 == 0 it creates and shows the
// text-entry CTextWidget; otherwise it closes the widget and, when s0 == 0 and the text is not empty, sends the
// text as CPacket(s) through the object returned by sub_408e80 (vt+0x28). +0xa18 is the text-entry mode.
export function sub_40f2b7(arg1, arg2) {
    const var_ac = arg1;                                    // 0x40f2c3: mov [ebp-0xac], ecx
    const var_2c = sub_408e80(G.data_477994);               // 0x40f2c9..0x40f2d6: ecx = [0x477994]; call sub_408e80; mov [ebp-0x2c], eax
    if (var_2c === 0) {                                     // 0x40f2d4..0x40f2d9: test eax, eax; je 0x40f4ff
        return 0;                                           // 0x40f4ff..0x40f505: eax = 0
    }
    // 0x40f2df..0x40f2f0: eax = &this->+0x93c; cmp [eax], 0; mov [ebp-0x1c], eax; jne 0x40f370
    if (var_ac.field_0x93c === 0) {
        if (arg2 !== 0) {                                   // 0x40f2f2..0x40f2f6: cmp [ebp+8], 0; jne 0x40f4ff
            return fieldPtr(var_ac, 0x93c);                 // 0x40f4ff: eax = &this->+0x93c (var_1c)
        }
        let ebx = sub_46a378(0x48);                         // 0x40f2fc..0x40f306: push 0x48; call operator new; add esp, 4; mov ebx, eax
        if (ebx) {                                          // 0x40f308..0x40f30a: test ebx, ebx; je 0x40f315
            zeroInit(ebx, 'CTextWidget');                   // decision X2: new memory is zero-filled
            ebx = sub_4060a1(ebx);                          // 0x40f30c..0x40f313: mov ecx, ebx; call sub_4060a1; mov ebx, eax
        }
        var_ac.field_0x93c = ebx;                           // 0x40f315..0x40f318: eax = var_1c; mov [eax], ebx
        if (ebx === 0) {                                    // 0x40f31a..0x40f31c: test ebx, ebx; je 0x40f4ff
            return fieldPtr(var_ac, 0x93c);                 // 0x40f4ff: eax = var_1c
        }
        // 0x40f322..0x40f33b: push 0xa; push 3; push 0x26c; push data_476bac - 0x1e; push 0x56; push 0x65; ecx = ebx
        ebx.initLayout(0x65, 0x56, (ro_i32(0x476bac) - 0x1e) | 0, 0x26c, 3, 0xa);
        var_ac.field_0x93c.setFocused(1);                  // 0x40f340..0x40f347: push 1; ecx = [var_1c]; call sub_4072e0
        sub_4072c0(G.data_477994, var_ac.field_0x93c);      // 0x40f34c..0x40f357: push [var_1c]; ecx = [0x477994]; call sub_4072c0
        var_ac.field_0xa18 = 0;                             // 0x40f35c..0x40f362: mov word [eax+0xa18], 0
        return var_ac;                                      // 0x40f36b -> 0x40f4ff: eax = this (0x40f35c)
    }
    // 0x40f370
    sub_4072c0(G.data_477994, 0);                           // 0x40f370..0x40f378: push 0; ecx = [0x477994]; call sub_4072c0
    const var_a8 = var_ac.field_0x93c.getText();          // 0x40f37d..0x40f38e: ecx = this->+0x93c; call sub_414e00; mov [ebp-0xa8], eax
    // [ebp-0xa4] char buffer for sprintf; its extent ends at the next local [ebp-0x2c] (0x78 bytes, frame layout)
    const var_a4 = new Int8Array(0x78);
    let edi = 0;                                            // edi: set on every path below before it is read
    // 0x40f394..0x40f3a1: cmp [ebp+8], 0; jne 0x40f4c1; cmp byte [eax], 0; je 0x40f4c1
    if (arg2 === 0 && cbyte(var_a8, 0) !== 0) {
        // 0x40f3a7..0x40f3b5: cmp word [ecx+0xa18], 0; jg 0x40f413 (signed 16-bit)
        if (!(i16(var_ac.field_0xa18) > 0)) {
            let ebx = sub_46a378(0x10c);                    // 0x40f3b7..0x40f3c4: push 0x10c; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x40f3c6..0x40f3c8: test ebx, ebx; je 0x40f3d3
                zeroInit(ebx, 'CPacket');                   // decision X2: new memory is zero-filled
                ebx = sub_442b70(ebx);                      // 0x40f3ca..0x40f3d1: mov ecx, ebx; call sub_442b70; mov ebx, eax
            }
            edi = ebx;                                      // 0x40f3d3: mov edi, ebx
            if (ebx !== 0) {                                // 0x40f3d5..0x40f3d7: test ebx, ebx; je 0x40f4c1
                // 0x40f3dd: push [ebp-0xa8]; 0x40f3e3..0x40f3f0: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_414e20
                // 0x40f3f5..0x40f3f8: push eax; mov ecx, ebx; call sub_442ec6
                sub_442ec6(ebx, sub_414e20(sub_414b40(G.data_477994)), var_a8);
                // 0x40f3fd..0x40f408: push ebx; ecx = var_2c; call [vt+0x28]; test eax, eax; jne 0x40f4c1
                if (var_2c.vt28(ebx) === 0) {
                    // 0x40f40e -> 0x40f4b5: test edi, edi; je 0x40f4c1
                    if (edi !== 0) {
                        edi.vt0(1);            // 0x40f4b9..0x40f4bf: push 1; ecx = edi; call [[edi]] (deleting dtor)
                    }
                }
            }
        } else {
            // 0x40f413..0x40f433: push [ebp-0xa8]; push (int)(short)this->+0xa18; push 0x476f90 "(F%ld) %s"; push &buf;
            // call sub_46956c (sprintf; cdecl, cleaned by add esp, 0x10 at 0x40f456)
            sub_46956c(var_a4, 0x476f90, i16(var_ac.field_0xa18), var_a8);
            let esi = sub_46a378(0x10c);                    // 0x40f438..0x40f445: push 0x10c; call operator new; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x40f447..0x40f449: test esi, esi; je 0x40f454
                zeroInit(esi, 'CPacket');                   // decision X2: new memory is zero-filled
                esi = sub_442b70(esi);                      // 0x40f44b..0x40f452: mov ecx, esi; call sub_442b70; mov esi, eax
            }
            edi = esi;                                      // 0x40f454: mov edi, esi
            if (esi !== 0) {                                // 0x40f459..0x40f45b: test esi, esi; je 0x40f4c1
                // 0x40f45d..0x40f463: push &buf; 0x40f464..0x40f471: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_414e20
                // 0x40f476..0x40f479: push eax; mov ecx, esi; call sub_442fb0
                sub_442fb0(esi, sub_414e20(sub_414b40(G.data_477994)), var_a4);
                // 0x40f47e..0x40f490: push 0; push 4; push 2; ecx = this->+0x8b4; call sub_43aef0 (ret 4: pops only the 2).
                // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
                const var_28 = var_ac.field_0x8b4.getCategoryList(2); // 0x40f495..0x40f497: mov ecx, eax; mov [ebp-0x28], ecx
                let ebx = var_28.vt0(4, 0); // 0x40f49a..0x40f49e: call [edx]; mov ebx, eax
                if (ebx !== 0) {                            // 0x40f4a0..0x40f4a2: test ebx, ebx; jne 0x40f508
                    // 0x40f508..0x40f523: var_24 = &this->+0xa18; var_20 = &this->+0x8b4
                    do {
                        let esi2 = 0;                       // 0x40f526: xor esi, esi
                        const eax = i16(var_ac.field_0xa18); // 0x40f528..0x40f52b: ecx = var_24; movsx eax, word [ecx]
                        if (eax === 0) {                    // 0x40f52e..0x40f530: cmp eax, esi; je 0x40f543
                            // 0x40f543..0x40f552: call [vt+0xe4]; test ax, ax; jne 0x40f5ae; jmp 0x40f5a9
                            if ((ebx.vte4() & 0xffff) === 0) {
                                esi2 = 1;                   // 0x40f5a9: mov esi, 1
                            }
                        } else if (eax === 9) {             // 0x40f532..0x40f535: cmp eax, 9; je 0x40f554
                            // 0x40f554..0x40f56f: call [vt+0xe4]; cmp ax, 1; jne 0x40f5ae; call [vt+0x54]; test eax, eax; je 0x40f5ae
                            if ((ebx.vte4() & 0xffff) === 1 && ebx.vt54() !== 0) {
                                esi2 = 1;                   // 0x40f5a9
                            }
                        } else if (eax === 0xb) {           // 0x40f537..0x40f53a: cmp eax, 0xb; je 0x40f571
                            // 0x40f571..0x40f58c: call [vt+0xe4]; cmp ax, 2; jne; call [vt+0x54]; test; je 0x40f5ae
                            if ((ebx.vte4() & 0xffff) === 2 && ebx.vt54() !== 0) {
                                esi2 = 1;                   // 0x40f5a9
                            }
                        } else if (eax === 0xc) {           // 0x40f53c..0x40f53f: cmp eax, 0xc; je 0x40f58e
                            // 0x40f58e..0x40f5a7: call [vt+0xe4]; cmp ax, 3; jne; call [vt+0x54]; test; je 0x40f5ae
                            if ((ebx.vte4() & 0xffff) === 3 && ebx.vt54() !== 0) {
                                esi2 = 1;                   // 0x40f5a9
                            }
                        }                                   // 0x40f541: jmp 0x40f5ae
                        // 0x40f5ae..0x40f5ba: ecx = [var_20]; call sub_43c184; cmp eax, ebx; jne 0x40f5c1
                        if (var_ac.field_0x8b4.getLocalPlayer() === ebx) {
                            esi2 = 1;                       // 0x40f5bc: mov esi, 1
                        }
                        // 0x40f5c1..0x40f5c3: test esi, esi; je 0x40f6a0
                        // 0x40f5c9..0x40f5dd: call [vt+0x88]; push eax; ecx = edi; call sub_442bc0; test eax, eax; jne 0x40f6a0
                        if (esi2 !== 0 && sub_442bc0(edi, ebx.vt88()) === 0) {
                            let cont = 0;                   // 1 = go on at 0x40f6a0
                            // 0x40f5e3..0x40f5ee: push edi; ecx = var_2c; call [vt+0x28]; test eax, eax; je 0x40f64d
                            if (var_2c.vt28(edi) !== 0) {
                                let esi3 = sub_46a378(0x10c); // 0x40f5f0..0x40f5fd: push 0x10c; call operator new; add esp, 4; mov esi, eax
                                if (esi3) {                 // 0x40f5ff..0x40f601: test esi, esi; je 0x40f60c
                                    zeroInit(esi3, 'CPacket'); // decision X2: new memory is zero-filled
                                    esi3 = sub_442b70(esi3); // 0x40f603..0x40f60a: mov ecx, esi; call sub_442b70; mov esi, eax
                                }
                                edi = esi3;                 // 0x40f60c: mov edi, esi
                                if (edi === 0) {            // 0x40f60e..0x40f610: test edi, edi; je 0x40f6ba
                                    // 0x40f6ba..0x40f6ef: same cleanup as 0x40f4c1
                                    const p = var_ac.field_0x93c; // 0x40f6ba..0x40f6c9: eax = &this->+0x93c; ecx = [eax]; mov [ebp-0x14], eax
                                    if (p !== 0) {          // 0x40f6c7..0x40f6cc: test ecx, ecx; je 0x40f6e0
                                        p.destructTextBox();      // 0x40f6ce: call sub_406114
                                        sub_46af0c(var_ac.field_0x93c); // 0x40f6d3..0x40f6dd: push [eax]; call operator delete; add esp, 4
                                    }
                                    var_ac.field_0x93c = 0; // 0x40f6e0..0x40f6e3: mov dword [eax], 0
                                    var_ac.field_0xa18 = -1; // 0x40f6e9..0x40f6ef: mov word [eax+0xa18], 0xffff
                                    return var_ac;          // 0x40f6f8..0x40f6fe: eax = this (0x40f6e9)
                                }
                                // 0x40f616..0x40f61c: push &buf; 0x40f61d..0x40f62a: ecx = [0x477994]; call sub_414b40; mov ecx, eax;
                                // call sub_414e20; 0x40f62f..0x40f632: push eax; mov ecx, esi; call sub_442fb0
                                sub_442fb0(esi3, sub_414e20(sub_414b40(G.data_477994)), var_a4);
                                // 0x40f637..0x40f64b: call [vt+0x88]; push eax; ecx = esi; call sub_442bc0; test eax, eax; jne 0x40f6a0
                                if (sub_442bc0(esi3, ebx.vt88()) !== 0) {
                                    cont = 1;
                                }
                            }
                            if (!cont) {
                                // 0x40f64d..0x40f657: test edi, edi; je 0x40f659; push 1; ecx = edi; call [[edi]]
                                if (edi !== 0) {
                                    edi.vt0(1);
                                }
                                const p = var_ac.field_0x93c; // 0x40f659..0x40f66b: eax = &this->+0x93c; ecx = [eax]; mov [ebp-0xc], eax
                                if (p !== 0) {              // 0x40f666..0x40f66b: test ecx, ecx; je 0x40f67f
                                    p.destructTextBox();          // 0x40f66d: call sub_406114
                                    sub_46af0c(var_ac.field_0x93c); // 0x40f672..0x40f67c: push [eax]; call operator delete; add esp, 4
                                }
                                var_ac.field_0x93c = 0;     // 0x40f67f..0x40f682: mov dword [eax], 0
                                var_ac.field_0xa18 = -1;    // 0x40f688..0x40f68e: mov word [eax+0xa18], 0xffff
                                return var_ac;              // 0x40f697..0x40f69d: eax = this (0x40f688)
                            }
                        }
                        // 0x40f6a0..0x40f6ab: push 0; push 5; ecx = var_28; call [[ecx]]; mov ebx, eax
                        ebx = var_28.vt0(5, 0);
                    } while (ebx !== 0);                    // 0x40f6ad..0x40f6af: test ebx, ebx; jne 0x40f526
                    // 0x40f6b5: jmp 0x40f4a4
                }
                // 0x40f4a4..0x40f4b3: test edi, edi; je 0x40f4c1; push edi; ecx = var_2c; call [vt+0x28]; test eax, eax; jne 0x40f4c1
                if (edi !== 0 && var_2c.vt28(edi) === 0) {
                    // 0x40f4b5..0x40f4bf: test edi, edi; je 0x40f4c1; push 1; ecx = edi; call [[edi]]
                    if (edi !== 0) {
                        edi.vt0(1);
                    }
                }
            }
        }
    }
    // 0x40f4c1..0x40f4d3: eax = &this->+0x93c; ecx = [eax]; test ecx, ecx; mov [ebp-0x4], eax; je 0x40f4e7
    const p = var_ac.field_0x93c;
    if (p !== 0) {
        p.destructTextBox();                                      // 0x40f4d5: call sub_406114
        sub_46af0c(var_ac.field_0x93c);                     // 0x40f4da..0x40f4e4: push [eax]; call operator delete; add esp, 4
    }
    var_ac.field_0x93c = 0;                                 // 0x40f4e7..0x40f4ea: mov dword [eax], 0
    var_ac.field_0xa18 = -1;                                // 0x40f4f0..0x40f4f6: mov word [eax+0xa18], 0xffff
    return var_ac;                                          // 0x40f4ff..0x40f505: eax = this (0x40f4f0)
}

// Port of sub_40f701 — PseudoC-result/sub_40f701.c; ghidra fcn.0040f701.c; disasm 0x40f701
// thiscall (this, s0 = screen x, s1 = screen y, s2 = flag), ret 0xc (0x40f9b8). Returns the map object under
// the screen point (s2 == 0 also considers the objects contained in the cells), or 0.
// var_18 is the 4-byte stack slot [ebp-0x18] holding a packed cell coordinate (word x at -0x18, word y at
// -0x16): it is passed by address to sub_414a94, which writes both words, and pushed as one dword to
// sub_43ab00 / sub_43bfb0 / sub_414a30. It is a localRef holding the packed int32.
export function sub_40f701(arg1, arg2, arg3, arg4) {
    const var_2c = arg1;                                    // 0x40f70a: mov [ebp-0x2c], ecx
    let var_14 = 0;                                         // 0x40f70d..0x40f70f: xor eax, eax; mov [ebp-0x14], eax
    let var_10 = 0;                                         // 0x40f712: mov [ebp-0x10], eax
    let var_8 = 0;                                          // 0x40f715: mov [ebp-0x8], eax
    // [ebp-0x18] is uninitialised in the original, but nothing reads it before sub_414a94 overwrites both words
    // unconditionally (0x414acd: mov word [esi+0x2], ax; 0x414b07: mov word [esi], ax), so the 0 here is never observed.
    const var_18 = localRef(0);
    // 0x40f71c..0x40f72e: eax = s1 - this->+0x904 + this->+0x8b0; mov [ebp-0x28], eax
    const var_28 = (arg3 - var_2c.field_0x904 + var_2c.field_0x8b0) | 0;
    // 0x40f732..0x40f73b: edi = s0 - this->+0x900 + this->+0x8ac
    const edi = (arg2 - var_2c.field_0x900 + var_2c.field_0x8ac) | 0;
    // 0x40f718..0x40f742: push &var_18; push eax; push edi; ecx = this; call sub_414a94
    sub_414a94(var_2c, edi, var_28, var_18);
    // 0x40f747..0x40f74d: xor eax, eax; cmp word [ebp-0x18], ax; js 0x40f9ea
    if (lo16s(var_18.get()) < 0) {
        return var_14;                                      // 0x40f9ea: mov eax, [ebp-0x14]
    }
    // 0x40f753..0x40f757: cmp word [ebp-0x16], ax; js 0x40f9ea
    if (hi16s(var_18.get()) < 0) {
        return var_14;
    }
    // 0x40f75d..0x40f76f: ecx = this->+0x8b4; call sub_414cd0; cmp ax, word [ebp-0x18]; jle 0x40f9ea (signed 16-bit)
    if (lo16s(var_2c.field_0x8b4.getMapWidth()) <= lo16s(var_18.get())) {
        return var_14;
    }
    // 0x40f775..0x40f787: ecx = this->+0x8b4; call sub_414cf0; cmp ax, word [ebp-0x16]; jle 0x40f9ea
    if (lo16s(var_2c.field_0x8b4.getMapHeight()) <= hi16s(var_18.get())) {
        return var_14;
    }
    // 0x40f78d..0x40f799: push [ebp-0x18]; ecx = this->+0x8b4; call sub_43ab00
    // 0x40f79e..0x40f7ad: push eax; ecx = this->+0x8b4; call [vt+0x4]; mov ebx, eax
    let ebx = var_2c.field_0x8b4.getObjectById(var_2c.field_0x8b4.getCellObjectId(var_18.get()));
    // 0x40f7af..0x40f7c9: call [vt+0]; cmp eax, 9; jne 0x40f7cc; call [vt+0xe4]; cmp eax, 5; je 0x40f7cc; mov [ebp-0x10], ebx
    if ((ebx.getKind() | 0) === 9 && (ebx.vte4() | 0) !== 5) {
        var_10 = ebx;
    }
    // 0x40f7cc..0x40f7e5: call [vt+0]; test eax, eax; jne 0x40f7e8; call [vt+0xe4]; cmp eax, 5; je 0x40f7e8; mov [ebp-0x10], ebx
    if (ebx.getKind() === 0 && (ebx.getRelation() | 0) !== 5) {
        var_10 = ebx;
    }
    var_14 = ebx;                                           // 0x40f7e8: mov [ebp-0x14], ebx
    if (arg4 === 0) {                                       // 0x40f7eb..0x40f7ef: cmp [ebp+0x10], 0; jne 0x40f855
        // 0x40f7f1..0x40f7ff: push 0; push 4; ecx = ebx; call [vt+0x88]; mov esi, eax. Slot +0x88 takes no stack
        // args (_abi.json: (ecx)); 4 and 0 are the stack args of the list call [edx] (§7a stack-sharing, 0x40f7f1/0x40f7f3).
        const esi = ebx.getOccupantList();
        ebx = esi.seek(4, 0);                   // 0x40f801..0x40f807: ecx = esi; call [[esi]]; mov ebx, eax
        while (ebx !== 0) {                                 // 0x40f809..0x40f80b: test ebx, ebx; je 0x40f855
            // 0x40f80d..0x40f81e: call [vt+0xe4]; mov ecx, 5; cmp eax, ecx; je 0x40f845
            if ((ebx.getRelation() | 0) !== 5) {
                // 0x40f820..0x40f82d: call [vt+0]; mov ecx, 5; cmp eax, ecx; jne 0x40f845
                if ((ebx.getKind() | 0) === 5) {
                    // 0x40f82f..0x40f83c: call [vt+0x18c]; cmp eax, 7; jne 0x40f9b0
                    if ((ebx.getUnitType() | 0) !== 7) {
                        return ebx;                         // 0x40f9b0: mov eax, ebx
                    }
                    var_10 = ebx;                           // 0x40f842: mov [ebp-0x10], ebx
                }
            }
            // 0x40f845..0x40f84f: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
            ebx = esi.seek(5, 0);
        }                                                   // 0x40f851..0x40f853: test ebx, ebx; jne 0x40f80d
    }
    // 0x40f855..0x40f863: push &var_20; push &var_24; push [ebp-0x18]; ecx = this; call sub_414a30
    // [ebp-0x24]/[ebp-0x20] are uninitialised in the original, but sub_414a30 writes both unconditionally before any
    // read (0x414a72: mov [ecx], eax via [ebp+0xc]; 0x414a8c: via [ebp+0x10]), so the 0 here is never observed.
    const var_24 = localRef(0);
    const var_20 = localRef(0);
    sub_414a30(var_2c, var_18.get(), var_24, var_20);
    const var_1c = (var_20.get() - var_28) | 0;             // 0x40f868..0x40f86e: eax = var_20 - var_28; mov [ebp-0x1c], eax
    let var_c;
    // 0x40f871..0x40f874: cmp edi, [ebp-0x24]; jge 0x40fa0a (signed)
    if (edi >= var_24.get()) {
        var_c = 1;                                          // 0x40fa0a: mov dword [ebp-0xc], 1; jmp 0x40f881
    } else {
        var_c = 0;                                          // 0x40f87a: mov dword [ebp-0xc], 0
    }
    // 0x40f881..0x40f889: var_4 = &this->+0x8b4
    let edi2;                                               // edi in the loop (0x40f949)
    do {
        // 0x40f88c..0x40f898: cmp [ebp-0xc], 0; je 0x40f898; inc word [ebp-0x18] / 0x40f898: inc word [ebp-0x16]
        if (var_c !== 0) {
            var_18.set(setLo16(var_18.get(), lo16s(var_18.get()) + 1));
        } else {
            var_18.set(setHi16(var_18.get(), hi16s(var_18.get()) + 1));
        }
        var_c = (1 - var_c) | 0;                            // 0x40f89c..0x40f8a4: mov eax, 1; sub eax, [ebp-0xc]; mov [ebp-0xc], eax
        // 0x40f8a7..0x40f8b6: push [ebp-0x18]; ecx = [var_4]; call sub_43bfb0; test eax, eax; je 0x40f9cb
        if (var_2c.field_0x8b4.isCellInMapBounds(var_18.get()) !== 0) {
            // 0x40f8bc..0x40f8c4: push [ebp-0x18]; ecx = [var_4]; call sub_43ab00
            // 0x40f8c9..0x40f8d4: push eax; ecx = [var_4]; call [vt+0x4]; mov ebx, eax
            ebx = var_2c.field_0x8b4.getObjectById(var_2c.field_0x8b4.getCellObjectId(var_18.get()));
            // 0x40f8d6..0x40f8e4: push &var_20; push &var_24; push [ebp-0x18]; ecx = this; call sub_414a30
            sub_414a30(var_2c, var_18.get(), var_24, var_20);
            // 0x40f8e9..0x40f902: call [vt+0xb8]; ecx = var_8 * data_476b14 + var_1c; cmp eax, ecx; jle 0x40f949 (signed)
            if ((ebx.getPickHeight() | 0) > ((Math.imul(var_8, ro_i32(0x476b14)) + var_1c) | 0)) {
                // 0x40f904..0x40f924: call [vt+0]; cmp eax, 9; jne; call [vt+0xe4]; cmp eax, 5; je; cmp [ebp-0x10], 0; jne
                if ((ebx.getKind() | 0) === 9 && (ebx.vte4() | 0) !== 5 && var_10 === 0) {
                    var_10 = ebx;                           // 0x40f924: mov [ebp-0x10], ebx
                }
                // 0x40f927..0x40f946: call [vt+0]; test eax, eax; jne; call [vt+0xe4]; cmp eax, 5; je; cmp [ebp-0x10], 0; jne
                if (ebx.getKind() === 0 && (ebx.getRelation() | 0) !== 5 && var_10 === 0) {
                    var_10 = ebx;                           // 0x40f946: mov [ebp-0x10], ebx
                }
            }
            edi2 = ebx;                                     // 0x40f949: mov edi, ebx
            if (arg4 === 0) {                               // 0x40f94b..0x40f94f: cmp [ebp+0x10], 0; jne 0x40f9cb
                // 0x40f951..0x40f95f: push 0; push 4; ecx = ebx; call [vt+0x88]; mov esi, eax (4 and 0 are the
                // stack args of the list call [edx], §7a stack-sharing, 0x40f951/0x40f953)
                const esi = ebx.getOccupantList();
                ebx = esi.seek(4, 0);           // 0x40f961..0x40f967: ecx = esi; call [[esi]]; mov ebx, eax
                while (ebx !== 0) {                         // 0x40f969..0x40f96b: test ebx, ebx; je 0x40f9cb
                    // 0x40f96d..0x40f986: call [vt+0xb8]; ecx = var_8 * data_476b14 + var_1c; cmp eax, ecx; jle 0x40f9bb
                    // 0x40f988..0x40f995: call [vt+0xe4]; cmp eax, 5; je 0x40f9bb
                    // 0x40f997..0x40f9a3: ecx = edi; call [vt+0xdc]; test eax, eax; je 0x40f9bb
                    if ((ebx.getPickHeight() | 0) > ((Math.imul(var_8, ro_i32(0x476b14)) + var_1c) | 0)
                        && (ebx.getRelation() | 0) !== 5
                        && edi2.isVisible() !== 0) {
                        // 0x40f9a5..0x40f9ae: call [vt+0]; cmp eax, 5; je 0x40f9f6
                        if ((ebx.getKind() | 0) !== 5) {
                            return ebx;                     // 0x40f9b0: mov eax, ebx
                        }
                        // 0x40f9f6..0x40fa03: call [vt+0x18c]; cmp eax, 7; jne 0x40f9b0
                        if ((ebx.getUnitType() | 0) !== 7) {
                            return ebx;                     // 0x40f9b0
                        }
                        var_10 = ebx;                       // 0x40fa05: mov [ebp-0x10], ebx; jmp 0x40f9bb
                    }
                    // 0x40f9bb..0x40f9c5: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
                    ebx = esi.seek(5, 0);
                }                                           // 0x40f9c7..0x40f9c9: test ebx, ebx; jne 0x40f96d
            }
        }
        var_8 = (var_8 + 1) | 0;                            // 0x40f9cb: inc dword [ebp-0x8]
    } while ((var_8 >>> 0) < 5);                            // 0x40f9ce..0x40f9d2: cmp [ebp-0x8], 5; jb 0x40f88c (unsigned)
    if (var_10 !== 0) {                                     // 0x40f9d8..0x40f9dc: cmp [ebp-0x10], 0; je 0x40f9ea
        return var_10;                                      // 0x40f9de: mov eax, [ebp-0x10]
    }
    return var_14;                                          // 0x40f9ea: mov eax, [ebp-0x14]
}

// Port of sub_40fa16 — PseudoC-result/sub_40fa16.c; ghidra fcn.0040fa16.c; disasm 0x40fa16
// thiscall (this), plain ret. Game-screen loader: loads GameBack/GameButt/Blood/Menu surfaces, clears the +0x8
// surface, loads Chicago.tile and builds the colour table +0x8e8 and data_4e4dca/data_4e4dc8. Returns 1, or 0.
export function sub_40fa16(arg1) {
    const ebx = arg1;                                       // 0x40fa20: mov ebx, ecx
    const var_b4 = sub_407800(G.data_477994);               // 0x40fa22..0x40fa2d: ecx = [0x477994]; call sub_407800; mov [ebp-0xb4], eax
    // Four CDib locals at [ebp-0xb0], [ebp-0xa8], [ebp-0xa0], [ebp-0x98] (8 bytes each)
    const var_b0 = zeroInit({}, 'CDib');                    // decision X2: stack-local struct
    sub_407d50(var_b0);                                     // 0x40fa33..0x40fa39: lea ecx, [ebp-0xb0]; call sub_407d50
    const var_a8 = zeroInit({}, 'CDib');
    sub_407d50(var_a8);                                     // 0x40fa3e..0x40fa44: lea ecx, [ebp-0xa8]; call sub_407d50
    const var_a0 = zeroInit({}, 'CDib');
    sub_407d50(var_a0);                                     // 0x40fa49..0x40fa4f: lea ecx, [ebp-0xa0]; call sub_407d50
    const var_98 = zeroInit({}, 'CDib');
    sub_407d50(var_98);                                     // 0x40fa54..0x40fa5a: lea ecx, [ebp-0x98]; call sub_407d50
    const var_24 = sub_407820(G.data_477994);               // 0x40fa5f..0x40fa6a: ecx = [0x477994]; call sub_407820; mov [ebp-0x24], eax
    const eax0 = ebx.field_0xc;                             // 0x40fa6d: mov eax, [ebx+0xc]
    if (eax0 !== 0) {                                       // 0x40fa70..0x40fa72: test eax, eax; je 0x40fae0
        // 0x40fa74..0x40fa83: push eax; push var_b4; call [[var_b4]+0x7c] (IDirectDrawSurface::SetPalette)
        var_b4.vt7c(eax0);
        ebx.field_0x8e8[0] = 0xfe0a;                        // 0x40fa86: mov word [ebx+0x8e8], 0xfe0a
        ebx.field_0x8e8[1] = 0x30c0;                        // 0x40fa8f: mov word [ebx+0x8ea], 0x30c0
        ebx.field_0x8e8[2] = 0xf000;                        // 0x40fa98: mov word [ebx+0x8ec], 0xf000
        ebx.field_0x8e8[3] = 0x3fc0;                        // 0x40faa1: mov word [ebx+0x8ee], 0x3fc0
        ebx.field_0x8e8[4] = 0xff;                          // 0x40faaa: mov word [ebx+0x8f0], 0xff
        ebx.field_0x8e8[5] = 0x2080;                        // 0x40fab3: mov word [ebx+0x8f2], 0x2080
        ebx.field_0x8e8[6] = 0x40bf;                        // 0x40fabc: mov word [ebx+0x8f4], 0x40bf
        ebx.field_0x8e8[7] = 0x0;                           // 0x40fac5: mov word [ebx+0x8f6], 0
        ebx.field_0x8e8[8] = 0x2fc0;                        // 0x40face: mov word [ebx+0x8f8], 0x2fc0
        ebx.field_0x8e8[9] = 0x2000;                        // 0x40fad7: mov word [ebx+0x8fa], 0x2000
    }
    // 0x40fae0..0x40faf4: push 0; push 0; push 0x476f9a "Pics\GameBack.bmp"; push var_24; call sub_407830; add esp, 0x10
    let eax = sub_407830(var_24, 0x476f9a, 0, 0);
    ebx.field_0x0 = eax;                                    // 0x40faf4: mov [ebx], eax
    if (eax === 0) {                                        // 0x40faf6..0x40faf8: test eax, eax; je 0x40fe56
        sub_437280(0x477002, 0);                            // 0x40fe56..0x40fe5d: push 0; push 0x477002 "Couldn't load surface Pics\GameBack.bmp"
        var_98.destructDib();                                 // 0x40fe62..0x40fe68
        var_a0.destructDib();                                 // 0x40fe6d..0x40fe73
        var_a8.destructDib();                                 // 0x40fe78..0x40fe7e
        var_b0.destructDib();                                 // 0x40fe83..0x40fe89
        return 0;                                           // 0x40fe91: xor eax, eax
    }
    // 0x40fafe..0x40fb12: push 0; push 0; push 0x476fac "Pics\GameButt.bmp"; push var_24; call sub_407830
    eax = sub_407830(var_24, 0x476fac, 0, 0);
    ebx.field_0x4 = eax;                                    // 0x40fb12: mov [ebx+0x4], eax
    if (eax === 0) {                                        // 0x40fb15..0x40fb17: test eax, eax; je 0x40fe98
        sub_437280(0x47702a, 0);                            // 0x40fe98..0x40fe9f: push 0; push 0x47702a "Couldn't load surface Pics\GameButt.bmp"
        var_98.destructDib();                                 // 0x40fea4..0x40feaa
        var_a0.destructDib();                                 // 0x40feaf..0x40feb5
        var_a8.destructDib();                                 // 0x40feba..0x40fec0
        var_b0.destructDib();                                 // 0x40fec5..0x40fecb
        return 0;                                           // 0x40fed3: xor eax, eax
    }
    sub_407ce7(eax, -1);                                    // 0x40fb1d..0x40fb20: push -1; push eax; call sub_407ce7
    // 0x40fb28..0x40fb3c: push 0; push 0; push 0x476fbe "Pics\Blood.bmp"; push var_24; call sub_407830
    eax = sub_407830(var_24, 0x476fbe, 0, 0);
    ebx.field_0x14 = eax;                                   // 0x40fb3c: mov [ebx+0x14], eax
    if (eax === 0) {                                        // 0x40fb3f..0x40fb41: test eax, eax; je 0x40feda
        sub_437280(0x477052, 0);                            // 0x40feda..0x40fee1: push 0; push 0x477052 "Couldn't load surface Pics\Blood.bmp"
        var_98.destructDib();                                 // 0x40fee6..0x40feec
        var_a0.destructDib();                                 // 0x40fef1..0x40fef7
        var_a8.destructDib();                                 // 0x40fefc..0x40ff02
        var_b0.destructDib();                                 // 0x40ff07..0x40ff0d
        return 0;                                           // 0x40ff15: xor eax, eax
    }
    sub_407ce7(eax, -1);                                    // 0x40fb47..0x40fb4a: push -1; push eax; call sub_407ce7
    // 0x40fb52..0x40fb66: push 0; push 0; push 0x476fcd "Pics\Menu.bmp"; push var_24; call sub_407830
    eax = sub_407830(var_24, 0x476fcd, 0, 0);
    ebx.field_0x18 = eax;                                   // 0x40fb66: mov [ebx+0x18], eax
    if (eax === 0) {                                        // 0x40fb69..0x40fb6b: test eax, eax; je 0x40ff1c
        sub_437280(0x477077, 0);                            // 0x40ff1c..0x40ff23: push 0; push 0x477077 "Couldn't load surface Pics\Menu.bmp"
        var_98.destructDib();                                 // 0x40ff28..0x40ff2e
        var_a0.destructDib();                                 // 0x40ff33..0x40ff39
        var_a8.destructDib();                                 // 0x40ff3e..0x40ff44
        var_b0.destructDib();                                 // 0x40ff49..0x40ff4f
        return 0;                                           // 0x40ff57: xor eax, eax
    }
    sub_407ce7(eax, -1);                                    // 0x40fb71..0x40fb74: push -1; push eax; call sub_407ce7
    // 0x40fb79..0x40fb84: eax = &ebx->+0x8 (var_c); ecx = [eax]; push ecx; call [[ecx]+0x6c] (IDirectDrawSurface::Restore)
    let surf = ebx.field_0x8;
    surf.restore();
    // DDCOLORKEY at [ebp-0x90]: +0x0 low, +0x4 high
    const var_90 = zeroInit({}, 'W32_DDCOLORKEY');         // §12d
    var_90.field_0x0 = ebx.field_0x8e8[0];                  // 0x40fb87..0x40fb93: var_8 = &ebx->+0x8e8; movzx eax, word [eax]; mov [ebp-0x90], eax
    var_90.field_0x4 = ebx.field_0x8e8[0];                  // 0x40fb99..0x40fb9f: movzx eax, word [var_8]; mov [ebp-0x8c], eax
    // 0x40fba5..0x40fbb6: push &ck; push 8 (DDCKEY_SRCBLT); ecx = [var_c]; push ecx; call [[ecx]+0x74] (SetColorKey)
    surf = ebx.field_0x8;
    surf.setColorKey(8, var_90);
    // DDBLTFX at [ebp-0x88] (0x64 bytes). Members other than dwSize and dwFillColor are stack garbage in the original
    // (0 here) and never read: the Blt flags are DDBLT_COLORFILL|DDBLT_WAIT only (push 0x1000400 @0x40fbcc..0x40fbe6),
    // for which DirectDraw reads only dwSize and dwFillColor (host-layer.md §4.4).
    const var_88 = zeroInit({}, 'W32_DDBLTFX');            // §12d
    var_88.field_0x0 = 0x64;                                // 0x40fbb9: mov dword [ebp-0x88], 0x64 (dwSize)
    var_88.field_0x50 = ebx.field_0x8e8[0];                 // 0x40fbc3..0x40fbc9: movzx eax, word [var_8]; mov [ebp-0x38], eax (dwFillColor)
    // 0x40fbcc..0x40fbe6: push &fx; push 0x1000400 (DDBLT_COLORFILL|DDBLT_WAIT); push 0; push 0; push 0;
    // eax = [var_c]; push eax; call [[eax]+0x14] (IDirectDrawSurface::Blt)
    surf = ebx.field_0x8;
    surf.blt(0, 0, 0, 0x1000400, var_88);
    // 0x40fbe9: add esp, 8 (deferred cleanup of the sub_407ce7 args pushed at 0x40fb71/0x40fb73)
    if (ebx.field_0x1c === 0) {                             // 0x40fbec..0x40fbf0: cmp [ebx+0x1c], 0; jne 0x40fcb6
        let var_20 = sub_46a378(0x2c);                      // 0x40fbf6..0x40fc02: push 0x2c; call operator new; add esp, 4; mov [ebp-0x20], eax
        if (var_20) {                                       // 0x40fc00..0x40fc05: test eax, eax; je 0x40fc11
            zeroInit(var_20, 'C437693');                    // decision X2: new memory is zero-filled
            var_20 = sub_437693(var_20);                    // 0x40fc07..0x40fc0e: mov ecx, eax; call sub_437693; mov [ebp-0x20], eax
        }
        ebx.field_0x1c = var_20;                            // 0x40fc11..0x40fc14: mov eax, [ebp-0x20]; mov [ebx+0x1c], eax
        if (var_20 === 0) {                                 // 0x40fc17..0x40fc19: test eax, eax; jne 0x40fc4e
            var_98.destructDib();                             // 0x40fc1b..0x40fc21
            var_a0.destructDib();                             // 0x40fc26..0x40fc2c
            var_a8.destructDib();                             // 0x40fc31..0x40fc37
            var_b0.destructDib();                             // 0x40fc3c..0x40fc42
            return 0;                                       // 0x40fc47: xor eax, eax
        }
        // 0x40fc4e..0x40fc57: push dword [ebx+0x8e8]; ecx = [ebx+0x1c]; call sub_414e30. The dword push covers
        // +0x8e8..+0x8eb; the callee reads its low byte (layout tag i32-arg8, decision X1: narrow value).
        sub_414e30(ebx.field_0x1c, ebx.field_0x8e8[0]);
        // 0x40fc5c..0x40fc69: push 0x476fdb "Chicago.tile"; ecx = [ebx+0x1c]; call sub_437950; test eax, eax; je 0x40fd1a
        if (sub_437950(ebx.field_0x1c, 0x476fdb) !== 0) {
            sub_437280(0x476fe8, 0xbd8);                    // 0x40fc71..0x40fc7b: push 0xbd8; push 0x476fe8 "Can't load game pictures!"
            var_98.destructDib();                             // 0x40fc80..0x40fc86
            var_a0.destructDib();                             // 0x40fc8b..0x40fc91
            var_a8.destructDib();                             // 0x40fc96..0x40fc9c
            var_b0.destructDib();                             // 0x40fca1..0x40fca7
            return 0;                                       // 0x40fcaf: xor eax, eax
        }
    } else {
        // 0x40fcb6..0x40fcbf: push dword [ebx+0x8e8]; ecx = [ebx+0x1c]; call sub_414e30 (i32-arg8, X1 narrow value)
        sub_414e30(ebx.field_0x1c, ebx.field_0x8e8[0]);
        // 0x40fcc4..0x40fcd1: push 0x476fdb "Chicago.tile"; ecx = [ebx+0x1c]; call sub_438085; test eax, eax; je 0x40fd1a
        if (sub_438085(ebx.field_0x1c, 0x476fdb) !== 0) {
            sub_437280(0x476fe8, 0xbe1);                    // 0x40fcd5..0x40fcdf: push 0xbe1; push 0x476fe8 "Can't load game pictures!"
            var_98.destructDib();                             // 0x40fce4..0x40fcea
            var_a0.destructDib();                             // 0x40fcef..0x40fcf5
            var_a8.destructDib();                             // 0x40fcfa..0x40fd00
            var_b0.destructDib();                             // 0x40fd05..0x40fd0b
            return 0;                                       // 0x40fd13: xor eax, eax
        }
    }
    // 0x40fd1a..0x40fd2c: push 0x4a374f; var_4 = &ebx->+0x8; push [var_4]; call sub_407c20; mov word [ebx+0x8e8], ax
    ebx.field_0x8e8[0] = sub_407c20(ebx.field_0x8, 0x4a374f) & 0xffff;
    ebx.field_0x8e8[1] = sub_407c20(ebx.field_0x8, 0xc0c0c0) & 0xffff; // 0x40fd33..0x40fd42: mov word [ebx+0x8ea], ax
    ebx.field_0x8e8[2] = sub_407c20(ebx.field_0x8, 0xff) & 0xffff;     // 0x40fd49..0x40fd58: mov word [ebx+0x8ec], ax
    ebx.field_0x8e8[3] = sub_407c20(ebx.field_0x8, 0xff00) & 0xffff;   // 0x40fd5f..0x40fd6e: mov word [ebx+0x8ee], ax
    ebx.field_0x8e8[4] = sub_407c20(ebx.field_0x8, 0xff0000) & 0xffff; // 0x40fd75..0x40fd84: mov word [ebx+0x8f0], ax
    ebx.field_0x8e8[5] = sub_407c20(ebx.field_0x8, 0x808080) & 0xffff; // 0x40fd8b..0x40fd9a: mov word [ebx+0x8f2], ax
    ebx.field_0x8e8[6] = sub_407c20(ebx.field_0x8, 0xffff00) & 0xffff; // 0x40fda1..0x40fdb0: mov word [ebx+0x8f4], ax
    ebx.field_0x8e8[7] = sub_407c20(ebx.field_0x8, 0) & 0xffff;        // 0x40fdb7..0x40fdc3: mov word [ebx+0x8f6], ax
    ebx.field_0x8e8[8] = sub_407c20(ebx.field_0x8, 0xffff) & 0xffff;   // 0x40fdca..0x40fdd9: mov word [ebx+0x8f8], ax
    ebx.field_0x8e8[9] = sub_407c20(ebx.field_0x8, 0x8000) & 0xffff;   // 0x40fde0..0x40fdef: mov word [ebx+0x8fa], ax
    // 0x40fdf6..0x40fe05: push 0xffffff; push [var_4]; call sub_407c20; mov word [0x4e4dca], ax (int16 global)
    G.data_4e4dca = (sub_407c20(ebx.field_0x8, 0xffffff) << 16) >> 16;
    // 0x40fe0b..0x40fe17: push 0; push [var_4]; call sub_407c20; mov word [0x4e4dc8], ax (int16 global)
    G.data_4e4dc8 = (sub_407c20(ebx.field_0x8, 0) << 16) >> 16;
    var_98.destructDib();                                     // 0x40fe1d..0x40fe23
    var_a0.destructDib();                                     // 0x40fe28..0x40fe2e
    var_a8.destructDib();                                     // 0x40fe33..0x40fe39
    var_b0.destructDib();                                     // 0x40fe3e..0x40fe44
    return 1;                                               // 0x40fe49..0x40fe4c: add esp, 0x60; mov eax, 1
}

// Port of sub_40ff60 — PseudoC-result/sub_40ff60.c; ghidra fcn.0040ff60.c; disasm 0x40ff60
// thiscall (this), plain ret. Loads Pics\SyncWin.bmp into +0x10. Returns 1, or 0 after an error message.
export function sub_40ff60(arg1) {
    const var_10 = arg1;                                    // 0x40ff66: mov [ebp-0x10], ecx
    const var_c = sub_407820(G.data_477994);                // 0x40ff69..0x40ff74: ecx = [0x477994]; call sub_407820; mov [ebp-0xc], eax
    const var_8 = zeroInit({}, 'CDib');                     // [ebp-0x8] CDib local (decision X2: stack-local struct)
    sub_407d50(var_8);                                      // 0x40ff77..0x40ff7a: lea ecx, [ebp-0x8]; call sub_407d50
    // 0x40ff7f..0x40ff90: push 0; push 0; push 0x47709b "Pics\SyncWin.bmp"; push var_c; call sub_407830; add esp, 0x10
    const eax = sub_407830(var_c, 0x47709b, 0, 0);
    var_10.field_0x10 = eax;                                // 0x40ff93..0x40ff96: ecx = [ebp-0x10]; mov [ecx+0x10], eax
    if (eax === 0) {                                        // 0x40ff99..0x40ff9b: test eax, eax; jne 0x40ffba
        sub_437280(0x4770ac, 0);                            // 0x40ff9d..0x40ffa4: push 0; push 0x4770ac "Couldn't load surface"
        var_8.destructDib();                                  // 0x40ffa9..0x40ffac: lea ecx, [ebp-0x8]; call sub_407d73
        return 0;                                           // 0x40ffb4: xor eax, eax
    }
    var_8.destructDib();                                      // 0x40ffba..0x40ffbd: lea ecx, [ebp-0x8]; call sub_407d73
    return 1;                                               // 0x40ffc2: mov eax, 1
}
