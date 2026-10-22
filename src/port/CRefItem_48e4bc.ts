// CRefItem_48e4bc — vtable 0x48e4bc, size 0x138, base CRefItem (docs/specs/structs/Network.md "CRefItem_48e4bc").
// Word-wrapped text line item (CRefItem tag 1). Fields (_layouts.json "CRefItem_48e4bc"): field_0x8 = char[0x100]
// (Int8Array), field_0x108 = line start offsets (dword[10], +0x108..+0x12f; _layouts.json int32[10]),
// field_0x130 = line count, field_0x134 = int32 from the ctor's third argument.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { GetTextExtentPoint32A, SelectObject } from "../runtime/win32.js";
import { sub_41ab73 } from "./CApp_part2.js";
import { CRefItem, setClass } from "./classes.ts";
import { sub_469210, sub_469274, sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x48e4bc
export class CRefItem_48e4bc extends CRefItem {
    // Port of sub_45f980 — PseudoC-result/sub_45f980.c; ghidra fcn.0045f980.c; disasm 0x45f980
    // Deleting dtor (vtable 0x48e4bc slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e4bc);                         // 0x45f98a: mov dword [ebx], 0x48e4bc
            this.destructRefItem();                                // 0x45f990..0x45f992: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {                         // 0x45f997..0x45f99b: test byte [ebp+0x8], 0x1; je 0x45f9a6
                sub_46af0c(this);                            // 0x45f99d..0x45f9a3: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                                         // 0x45f9a6: mov eax, ebx; 0x45f9aa: ret 0x4
    }

    // Port of sub_45f5a0 — PseudoC-result/sub_45f5a0.c; ghidra fcn.0045f5a0.c; disasm 0x45f5a0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = char* text, s1 = HDC, s2 = int32 → +0x134.
    // Copies the text to +0x8 and word-wraps it with the font sub_41ab73(app, 1) selected into s1: first line max width
    // 0x209, following lines 0x1f5, at most 10 lines. Each line is terminated in place; its start offset goes to
    // +0x108[i]. Returns this.
    /** Constructor (CRefItem_48e4bc). */
    initRefItem48e4bc(s0: any, s1: any, s2: any): any {
        this.initRefItem(0x1);                               // 0x45f5ab..0x45f5af: push 0x1; mov ecx, esi; call sub_4176c0 (CRefItem tag 1)
        setClass(this, CRefItem_48e4bc);                             // 0x45f5b4: mov dword [esi], 0x48e4bc
        const var_28 = sub_469274(s0);                      // 0x45f5ba..0x45f5c2: push [ebp+0x8]; call strlen; mov [ebp-0x28], eax (add esp, 4 @0x45f5e8)
        let var_24: any = -1;                                    // 0x45f5c5: mov dword [ebp-0x24], 0xffffffff
        let var_20: any = 0x209;                                 // 0x45f5cc: mov dword [ebp-0x20], 0x209
        this.field_0x134 = s2 | 0;                           // 0x45f5d3..0x45f5d6: mov ecx, [ebp+0x10]; mov [esi+0x134], ecx
        // [ebp-0x18..ebp-0x11]: SIZE written by GetTextExtentPoint32A (cx at [ebp-0x18])
        const var_18 = zeroInit({}, 'W32_SIZE');
        // +0x108 is int32[10] per the instructions: this loop zeroes the 10 dwords +0x108..+0x12c (0x45f5dc..0x45f5f4:
        // lea ebx,[esi+0x108]; lea edi,[esi+0x130]; ... ja), 0x45f666 / 0x45f66b / 0x45f6e0 index it by
        // the line count +0x130 (always < 10 here: 0x45f629, 0x45f6bb), and sub_436df0 indexes it too.
        // _layouts.json: +0x108 int32[10] (zeroInit creates the Int32Array).
        // 0x45f5dc..0x45f5e2: lea ebx, [esi+0x108]; lea edi, [esi+0x130]
        let ebx: any = 0x108;
        const edi_end = 0x130;
        do {
            this.field_0x108[(ebx - 0x108) >> 2] = 0;        // 0x45f5eb..0x45f5ed: xor ecx, ecx; mov [ebx], ecx
            ebx = (ebx + 0x4) | 0;                          // 0x45f5ef: add ebx, 0x4
        } while (edi_end > ebx);                            // 0x45f5f2..0x45f5f4: cmp edi, ebx; ja 0x45f5eb (unsigned; both offsets small)
        // 0x45f5f6..0x45f5fd: push [ebp+0x8]; lea eax, [esi+0x8]; push eax; call strcpy (add esp, 8 @0x45f626)
        // UNVERIFIED (X8): original can overflow field_0x8 (char[0x100]) here; no length check.
        sub_469210(this.field_0x8, s0);
        const eax_font = sub_41ab73(G.data_477994, 0x1);    // 0x45f602..0x45f60a: push 0x1; mov ecx, [0x477994]; call sub_41ab73
        const var_1c = SelectObject(s1, eax_font);          // 0x45f60f..0x45f619: push eax; push [ebp+0xc]; call [0x401f70] SelectObject; mov [ebp-0x1c], eax
        const eax = 0;                                      // 0x45f61c: xor eax, eax
        this.field_0x130 = eax;                              // 0x45f61e..0x45f624: lea ecx, [esi+0x130]; mov [ecx], eax
        // 0x45f629..0x45f632: cmp eax, 0xa; jge 0x45f634; cmp dword [ebp-0x28], -0x1; jg 0x45f64b (signed)
        if (!(eax >= 0xa) && (var_28 | 0) > -1) {
            // 0x45f64b..0x45f657: [ebp-0x8] = [ebp-0xc] = &this->field_0x130; [ebp-0x4] = &this->field_0x108
            for (;;) {
                // 0x45f65a..0x45f666: mov ecx, [ebp-0x24]; inc ecx; mov eax, [field_0x130]; mov [ebx+4*eax], ecx
                const ecx_1 = (var_24 + 1) | 0;
                this.field_0x108[this.field_0x130] = ecx_1;
                // 0x45f669..0x45f67d: mov ecx, [esi+4*ecx+0x108]; add ecx, esi; add ecx, 0x8; push ecx; call strlen; mov edi, eax
                let edi: any = sub_469274(this.field_0x8.subarray(this.field_0x108[this.field_0x130]));
                const ecx_2 = 0x258;                        // 0x45f67f: mov ecx, 0x258
                var_18.field_0x0 = ecx_2;                   // 0x45f684: mov [ebp-0x18], ecx
                let var_10: any = 0x1;                           // 0x45f687: mov dword [ebp-0x10], 0x1
                // 0x45f691..0x45f699: cmp ecx, [ebp-0x20]; jle 0x45f69b; cmp edi, 0x1; jg 0x45f6ce (signed)
                if (!(ecx_2 <= var_20) && (edi | 0) > 0x1) {
                    for (;;) {
                        // 0x45f6ce..0x45f6d2: cmp dword [ebp-0x10], 0x0; jne 0x45f6f0
                        if (var_10 === 0) {
                            for (;;) {
                                edi = (edi - 1) | 0;        // 0x45f6d4: dec edi
                                if (edi <= 0xf) break;      // 0x45f6d5..0x45f6d8: cmp edi, 0xf; jle 0x45f6f0 (signed)
                                // 0x45f6da..0x45f6ee: mov ecx, [esi+0x130]; mov ecx, [esi+4*ecx+0x108]; add ecx, esi;
                                // cmp byte [ecx+edi+0x8], 0x20; jne 0x45f6d4
                                if (this.field_0x8[(this.field_0x108[this.field_0x130] + edi) | 0] === 0x20) break;
                            }
                        }
                        // 0x45f6f0..0x45f70a: lea ecx, [ebp-0x18]; push ecx; push edi; mov ecx, [ebp-0xc]; mov ecx, [ecx];
                        // mov ecx, [esi+4*ecx+0x108]; add ecx, esi; add ecx, 0x8; push ecx; push [ebp+0xc];
                        // call [0x401f74] GetTextExtentPoint32A
                        GetTextExtentPoint32A(s1, this.field_0x8.subarray(this.field_0x108[this.field_0x130]), edi, var_18);
                        var_10 = 0;                         // 0x45f710: mov dword [ebp-0x10], 0x0
                        // 0x45f717..0x45f71d: mov ecx, [ebp-0x18]; cmp ecx, [ebp-0x20]; jle 0x45f69b (signed)
                        if (var_18.field_0x0 <= var_20) break;
                        // 0x45f723..0x45f728: cmp edi, 0x1; jg 0x45f6ce; jmp 0x45f69b (signed)
                        if (!((edi | 0) > 0x1)) break;
                    }
                }
                // 0x45f69b..0x45f6a8: mov edx, [field_0x108 + 4*field_0x130]; add edx, edi; mov [ebp-0x24], edx
                const edx = (this.field_0x108[this.field_0x130] + edi) | 0;
                var_24 = edx;
                // 0x45f6ab: mov byte [edx+esi+0x8], 0x0
                // UNVERIFIED: with a text longer than 0xff bytes (see strcpy above) this writes past field_0x8; ported literally.
                this.field_0x8[edx] = 0;
                this.field_0x130 = (this.field_0x130 + 1) | 0; // 0x45f6b0: inc dword [ecx]
                const ecx_3 = this.field_0x130;              // 0x45f6b2: mov ecx, [ecx]
                var_20 = 0x1f5;                             // 0x45f6b4: mov dword [ebp-0x20], 0x1f5
                if (ecx_3 >= 0xa) break;                    // 0x45f6bb..0x45f6be: cmp ecx, 0xa; jge 0x45f634 (signed)
                if (!(edx < (var_28 | 0))) break;           // 0x45f6c4..0x45f6c9: cmp edx, [ebp-0x28]; jl 0x45f65a; jmp 0x45f634 (signed)
            }
        }
        SelectObject(s1, var_1c);                           // 0x45f634..0x45f63a: push [ebp-0x1c]; push [ebp+0xc]; call [0x401f70] SelectObject
        return this;                                         // 0x45f640: mov eax, esi; 0x45f648: ret 0xc
    }
}
