// CTextWidget — text edit box. vtable 0x476650 (slot +0x0 sub_406133 draw, +0x4 sub_406470 key input),
// base CTextWidgetBase (vtable 0x476648, packed: +0x7 i32, +0xb ptr next, +0xf ptr prev, +0x13 u8 focus),
// size 0x48 (UIObjectsSmall.md §12/§13; _layouts.json "CTextWidget", "CTextWidgetBase").
// +0x14 is a heap char buffer (operator new(cap+1)); raw byte buffers are typed arrays (§12c), here Int8Array
// (char, §11 "Strings"). A pointer into it (buf + n) is `buf.subarray(n)` (§12b).
// Stack SIZE locals (cx at +0x0, cy at +0x4) are zeroInit({}, 'W32_SIZE') and RECT locals 'W32_RECT' (§12d).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CreateSolidBrush, DeleteObject, FillRect, GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { sub_469210, sub_469274, sub_46af0c, sub_46b37c } from "./crt.js";
import { sub_408b87 } from "./free_407e51.js";
// </imports>

// vtable 0x476650
export class CTextWidget extends CTextWidgetBase {
    // Port of sub_406133 — PseudoC-result/sub_406133.c; ghidra fcn.00406133.c (absent); disasm 0x406133
    // vtable 0x476650 slot +0x0 (draw). __thiscall (ecx = this), plain `ret`, no stack params.
    // Draws the text (shadow + coloured), the caret rectangle (FillRect, blinking), with GDI on the surface DC.
    draw(): any {
        // 0x40613e: cmp dword [esi+0x14], 0; jne 0x40614e
        if (this.field_0x14 === 0) {
            if (this.field_0x13 === 0) {                     // 0x406144: cmp byte [esi+0x13], 0; je 0x40642a
                return;                                     // eax not set: original returns caller's stale eax
            }
        }
        if (G.data_477994 === 0) {                          // 0x40614e: cmp dword [0x477994], 0; je 0x40642a
            return;                                         // eax not set: original returns caller's stale eax
        }
        const hdcRef = localRef(0);                         // [ebp-0x44] HDC out-param; 0x40615b: lea eax,[ebp-0x44]; push eax
        // 0x40615f: mov ecx, [0x477994]; 0x406165: call sub_41ab62 (plain ret: the pushed &hdc stays on the stack)
        const var_48 = G.data_477994.getBackBuffer();           // 0x40616a: mov [ebp-0x48], eax
        // 0x40616d: push eax; 0x40616e: mov eax,[eax]; 0x406170: call [eax+0x44]
        // (stack-sharing, §7a: the &hdc pushed at 0x40615e is the second argument of this call)
        let eax: any = var_48.getDC(hdcRef);
        if (eax === 0) {                                    // 0x406173: test eax, eax; jne 0x406405
            const var_40 = SetTextColor(hdcRef.get(), 0x2101010);   // 0x40617b..0x406189: push 0x2101010; push hdc; call [0x401f64]
            const var_3c = SetTextAlign(hdcRef.get(), 0);           // 0x40618c..0x406197: push 0; push hdc; call [0x401f68]
            const var_38 = SetBkMode(hdcRef.get(), 1);              // 0x40619a..0x4061a5: push 1; push hdc; call [0x401f6c]
            // 0x4061a8: push dword [esi+0x2c]; 0x4061ab: mov ecx, [0x477994]; 0x4061b1: call sub_41ab73 (ret 4)
            eax = G.data_477994.getFont(this.field_0x2c);
            const var_34 = SelectObject(hdcRef.get(), eax);         // 0x4061b6..0x4061c0: push eax; push hdc; call [0x401f70]
            // [ebp-0x30] / [ebp-0x2c]: SIZE (cx, cy)
            const size = zeroInit({}, 'W32_SIZE');          // stack-local SDK struct (§12d)
            // [ebp-0x28]..[ebp-0x1c]: RECT (left +0x0, top +0x4, right +0x8, bottom +0xc); every field is written before FillRect
            const rect = zeroInit({}, 'W32_RECT');          // stack-local SDK struct (§12d)
            // 0x4061c3..0x4061d1: GetTextExtentPoint32A(hdc, "A" @0x476644, 1, &size)
            GetTextExtentPoint32A(hdcRef.get(), 0x476644, 1, size);
            // 0x4061d7..0x4061e0: eax = [esi+0x28] - cy; cdq; sub eax, edx; sar eax  (signed /2, truncating)
            let var_18: any = (this.field_0x28 - size.field_0x4) | 0;
            var_18 = (var_18 - (var_18 >> 31)) >> 1;        // 0x4061e2: mov [ebp-0x18], eax
            const ecx0 = 0;                                 // 0x4061e5: xor ecx, ecx
            if (var_18 < ecx0) {                            // 0x4061e7: cmp eax, ecx; jns 0x4061ee
                var_18 = ecx0;                              // 0x4061eb: mov [ebp-0x18], ecx
            }
            // 0x4061ee..0x4061f6: push [esi+0x14]; call sub_469274 (strlen); add esp, 4
            if (sub_469274(this.field_0x14) !== 0) {         // 0x4061f9: test eax, eax; je 0x406367
                if (this.field_0x13 === 1) {                 // 0x406201: cmp byte [esi+0x13], 1; jne 0x4062c4
                    if (this.field_0x30 === 0) {             // 0x40620b: cmp dword [esi+0x30], 0; jne 0x40622e
                        // 0x406211..0x40621f: GetTextExtentPoint32A(hdc, "A" @0x476644, 1, &size)
                        GetTextExtentPoint32A(hdcRef.get(), 0x476644, 1, size);
                        size.field_0x0 = 0;                 // 0x406225: mov dword [ebp-0x30], 0
                    } else {
                        // 0x40622e..0x406244: ecx = [esi+0x34]; GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                        const ecx = this.field_0x34;
                        GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(ecx), (this.field_0x30 - ecx) | 0, size);
                    }
                    const ebx = CreateSolidBrush(0x2808080);  // 0x40624a..0x406255: push 0x2808080; call [0x401f58]; mov ebx, eax
                    rect.field_0x0 = (this.field_0x1c + size.field_0x0) | 0;   // 0x406257..0x40625d: left = x + cx
                    let ecx: any = (this.field_0x20 + var_18) | 0;                  // 0x406260..0x406263
                    rect.field_0x4 = ecx;                                     // 0x406266: top = y + var_18
                    ecx = (ecx + size.field_0x4) | 0;                         // 0x406269: add ecx, cy
                    rect.field_0xc = ecx;                                     // 0x40626c: bottom
                    // 0x40626f..0x406277: strlen(buf); 0x40627a: cmp eax, [esi+0x30]; jne 0x40628a
                    if (sub_469274(this.field_0x14) === this.field_0x30) {
                        rect.field_0x8 = (rect.field_0x0 + 0xa) | 0;          // 0x40627f..0x406285: right = left + 0xa
                    } else {
                        // 0x40628a..0x40629a: GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                        GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x30), 1, size);
                        rect.field_0x8 = (rect.field_0x0 + size.field_0x0) | 0; // 0x4062a0..0x4062a6: right = left + cx
                    }
                    if (this.field_0x44 !== 0) {             // 0x4062a9: cmp dword [esi+0x44], 0; je 0x4062bd
                        FillRect(hdcRef.get(), rect, ebx);  // 0x4062af..0x4062b7: push ebx; push &rect; push hdc; call [0x401fdc]
                    }
                    DeleteObject(ebx);                      // 0x4062bd..0x4062be: push ebx; call [0x401f5c]
                }
                // 0x4062c4..0x4062d9: [ebp-0x4] = &[esi+0x14], [ebp-0x8] = &[esi+0x34]; var_14 = buf + [esi+0x34]
                const var_14 = this.field_0x14.subarray(this.field_0x34);    // 0x4062d2: mov [ebp-0x14], edx
                let edi: any = sub_469274(var_14);               // 0x4062d5..0x4062e4: push edx; call sub_469274; mov edi, eax
                // 0x4062e6..0x4062f5: GetTextExtentPoint32A(hdc, [[ebp-0x4]] + [[ebp-0x8]], edi, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x34), edi, size);
                // 0x4062fb: mov ecx, [esi+0x24]; cmp ecx, [ebp-0x30]; jge 0x40630c
                // 0x406303: cmp edi, 1; jg 0x406431
                if (this.field_0x24 < size.field_0x0 && edi > 1) {
                    // 0x406431..0x40643d: ebx = [ebp-0x4] (&+0x14), [ebp-0x10] = &+0x34, [ebp-0xc] = &+0x24
                    do {
                        edi = (edi - 1) | 0;                // 0x406440: dec edi
                        // 0x406441..0x406451: GetTextExtentPoint32A(hdc, [ebx] + [[ebp-0x10]], edi, &size)
                        GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x34), edi, size);
                        // 0x406457..0x40645f: cmp [esi+0x24], [ebp-0x30]; jge 0x40630c
                        if (this.field_0x24 >= size.field_0x0) {
                            break;
                        }
                    } while (edi > 1);                      // 0x406465: cmp edi, 1; jg 0x406440 (else 0x40646a: jmp 0x40630c)
                }
                // 0x40630c..0x406324: TextOutA(hdc, x + 2, y + var_18 + 2, var_14, edi) — shadow
                TextOutA(hdcRef.get(), (this.field_0x1c + 2) | 0, (((this.field_0x20 + var_18) | 0) + 2) | 0, var_14, edi);
                if (this.field_0x38 !== 0) {                 // 0x40632a: cmp dword [esi+0x38], 0; je 0x406340
                    SetTextColor(hdcRef.get(), 0x20000ff);  // 0x406330..0x406338: push 0x20000ff; push hdc; call [0x401f64]
                } else {
                    SetTextColor(hdcRef.get(), 0x200ffff);  // 0x406340..0x406348: push 0x200ffff; push hdc; call [0x401f64]
                }
                // 0x40634e..0x40635f: TextOutA(hdc, x, y + var_18, var_14, edi)
                TextOutA(hdcRef.get(), this.field_0x1c, (this.field_0x20 + var_18) | 0, var_14, edi);
                // 0x406365: jmp 0x4063c7
            } else {
                if (this.field_0x13 === 1) {                 // 0x406367: cmp byte [esi+0x13], 1; jne 0x4063c7
                    // 0x40636d..0x40637b: GetTextExtentPoint32A(hdc, "A" @0x476644, 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), 0x476644, 1, size);
                    const ebx = CreateSolidBrush(0x2808080);  // 0x406381..0x40638c: push 0x2808080; call [0x401f58]; mov ebx, eax
                    rect.field_0x0 = this.field_0x1c;        // 0x40638e..0x406391: left = x
                    let ecx: any = (this.field_0x20 + var_18) | 0;  // 0x406394..0x406397
                    rect.field_0x4 = ecx;                   // 0x40639a: top
                    ecx = (ecx + size.field_0x4) | 0;       // 0x40639d: add ecx, cy
                    rect.field_0xc = ecx;                   // 0x4063a0: bottom
                    rect.field_0x8 = (rect.field_0x0 + 0xa) | 0;   // 0x4063a3..0x4063a9: right = left + 0xa
                    if (this.field_0x44 !== 0) {             // 0x4063ac: cmp dword [esi+0x44], 0; je 0x4063c0
                        FillRect(hdcRef.get(), rect, ebx);  // 0x4063b2..0x4063ba: push ebx; push &rect; push hdc; call [0x401fdc]
                    }
                    DeleteObject(ebx);                      // 0x4063c0..0x4063c1: push ebx; call [0x401f5c]
                }
            }
            SetTextColor(hdcRef.get(), var_40);             // 0x4063c7..0x4063cd: call [0x401f64]
            SetTextAlign(hdcRef.get(), var_3c);             // 0x4063d3..0x4063d9: call [0x401f68]
            SetBkMode(hdcRef.get(), var_38);                // 0x4063df..0x4063e5: call [0x401f6c]
            SelectObject(hdcRef.get(), var_34);             // 0x4063eb..0x4063f1: call [0x401f70]
            // 0x4063f7..0x406402: push hdc; push [ebp-0x48]; call [[ebp-0x48]] + 0x68
            var_48.releaseDC(hdcRef.get());
        }
        eax = sub_408b87();                                 // 0x406405: call sub_408b87 (GetTickCount)
        // 0x40640a..0x406415: ecx = [esi+0x40] + 0x1f4; cmp eax, ecx; jle 0x40642a (signed)
        if ((eax | 0) <= ((this.field_0x40 + 0x1f4) | 0)) {
            return eax;
        }
        this.field_0x40 = sub_408b87() >>> 0;                // 0x406417..0x40641c: call sub_408b87; mov [esi+0x40], eax
        eax = (1 - this.field_0x44) | 0;                     // 0x40641f..0x406424: mov eax, 1; sub eax, [esi+0x44]
        this.field_0x44 = eax;                               // 0x406427: mov [esi+0x44], eax
        return eax;                                         // 0x40642a
    }

    // Port of sub_406470 — PseudoC-result/sub_406470.c; ghidra fcn.00406470.c (absent); disasm 0x406470
    // vtable 0x476650 slot +0x4 (key input). __thiscall (ecx = this), ret 8:
    //   s0 = key (word read @0x4064e1 movzx / byte read @0x406705), s1 = flags dword (test 0x1000000 @0x4064d4).
    // Returns 1 after an extended (arrow) key, else 0.
    handleKey(keyCode: any, keyFlags: any): any {
        if (G.data_477994 === 0) {                          // 0x40647b: cmp dword [0x477994], 0; je 0x4064a0
            return 0;                                       // 0x4064a0: xor eax, eax; ret 8
        }
        const hdcRef = localRef(0);                         // [ebp-0x14] HDC out-param; 0x406484: lea eax,[ebp-0x14]; push eax
        // 0x406488: mov ecx, [0x477994]; 0x40648e: call sub_41ab62 (plain ret: the pushed &hdc stays on the stack)
        const var_18 = G.data_477994.getBackBuffer();           // 0x406493: mov [ebp-0x18], eax
        // 0x406496: push eax; 0x406497: mov eax,[eax]; 0x406499: call [eax+0x44]
        // (stack-sharing, §7a: the &hdc pushed at 0x406487 is the second argument of this call)
        if (var_18.getDC(hdcRef) !== 0) {    // 0x40649c: test eax, eax; je 0x4064ab
            return 0;                                       // 0x4064a0: xor eax, eax; ret 8
        }
        const var_10 = SetTextAlign(hdcRef.get(), 0);       // 0x4064ab..0x4064b6: push 0; push hdc; call [0x401f68]
        // 0x4064b9: push dword [esi+0x2c]; 0x4064bc: mov ecx, [0x477994]; 0x4064c2: call sub_41ab73 (ret 4)
        const eax0 = G.data_477994.getFont(this.field_0x2c);
        const var_c = SelectObject(hdcRef.get(), eax0);     // 0x4064c7..0x4064d1: push eax; push hdc; call [0x401f70]
        // [ebp-0x8] / [ebp-0x4]: SIZE (cx, cy)
        const size = zeroInit({}, 'W32_SIZE');              // stack-local SDK struct (§12d)
        let ebx: any;
        if ((keyFlags & 0x1000000) !== 0) {                     // 0x4064d4: test dword [ebp+0xc], 0x1000000; je 0x4065c8
            const eax = keyCode & 0xffff;                      // 0x4064e1: movzx eax, word [ebp+8]
            if (eax === 0x25) {                             // 0x4064e5: cmp eax, 0x25; je 0x4064f1
                // 0x4064f1: xor eax, eax; 0x4064f3: cmp [esi+0x30], eax; jle 0x406535
                if (this.field_0x30 > 0) {
                    this.field_0x30 = (this.field_0x30 - 1) | 0;     // 0x4064f8: dec dword [esi+0x30]
                    // 0x4064fb..0x406503: mov ecx,[esi+0x30]; lea edx,[esi+0x34]; cmp ecx,[edx]; jg 0x406535
                    if (this.field_0x30 <= this.field_0x34) {
                        this.field_0x34 = (this.field_0x34 + -0x5) | 0;   // 0x406505: add dword [edx], -5
                        if (this.field_0x34 < 0) {           // 0x406508..0x40650c: mov ecx,[edx]; cmp ecx, eax(0); jns 0x406535
                            this.field_0x34 = 0;             // 0x40650e: mov [edx], eax
                        }
                    }
                }
            } else if (eax === 0x27) {                      // 0x4064ea: cmp eax, 0x27; je 0x406512
                // 0x406512..0x40651a: strlen(buf); 0x40651d: cmp eax, [esi+0x30]; jg 0x406532
                if (sub_469274(this.field_0x14) > this.field_0x30) {
                    this.field_0x30 = (this.field_0x30 + 1) | 0;     // 0x406532: inc dword [esi+0x30]
                } else {
                    this.field_0x30 = sub_469274(this.field_0x14);   // 0x406522..0x40652a: strlen(buf); mov [esi+0x30], eax
                }
            }
            // 0x406535..0x40654b: GetTextExtentPoint32A(hdc, buf + [esi+0x34], [esi+0x30] - [esi+0x34], &size)
            GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x34), (this.field_0x30 - this.field_0x34) | 0, size);
            ebx = size.field_0x0;                           // 0x406551: mov ebx, [ebp-0x8]
            for (;;) {
                // 0x406554..0x40655c: strlen(buf); 0x40655f: cmp eax, [esi+0x30]; je 0x406696
                if (sub_469274(this.field_0x14) !== this.field_0x30) {
                    // 0x406568..0x406578: GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x30), 1, size);
                    ebx = (ebx + size.field_0x0) | 0;       // 0x40657e: add ebx, [ebp-0x8]
                } else {
                    ebx = (ebx + 0xa) | 0;                  // 0x406696: add ebx, 0xa; 0x406699: jmp 0x406581
                }
                // 0x406581..0x406586: mov ecx,[esi+0x24]; cmp ecx, ebx; jge 0x406594
                // 0x406588..0x40658e: mov ecx,[esi+0x34]; cmp ecx,[esi+0x30]; jl 0x406660
                if (!(this.field_0x24 < ebx && this.field_0x34 < this.field_0x30)) {
                    break;
                }
                this.field_0x34 = (this.field_0x34 + 1) | 0;  // 0x406660: inc dword [esi+0x34]
                const ecx = this.field_0x34;                 // 0x406663: mov ecx, [esi+0x34]
                // 0x406666..0x406679: GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(ecx), (this.field_0x30 - ecx) | 0, size);
                ebx = size.field_0x0;                       // 0x40667f: mov ebx, [ebp-0x8]
                // 0x406682..0x406690: strlen(buf); cmp eax, [esi+0x30]; jne 0x406568 (else fall to 0x406696)
            }
            SetTextAlign(hdcRef.get(), var_10);             // 0x406594..0x40659a: call [0x401f68]
            SelectObject(hdcRef.get(), var_c);              // 0x4065a0..0x4065a6: call [0x401f70]
            // 0x4065ac..0x4065b7: push hdc; push [ebp-0x18]; call [[ebp-0x18]] + 0x68
            var_18.releaseDC(hdcRef.get());
            return 1;                                       // 0x4065ba: mov eax, 1; ret 8
        }
        // 0x4065c8..0x4065d2: push [esi+0x14]; call sub_469274 (strlen); mov edi, eax
        let edi: any = sub_469274(this.field_0x14);
        const ecxk = keyCode & 0xffff;                         // 0x4065d5: movzx ecx, word [ebp+8]
        // 0x4065d9: test byte [ecx+0x49f45d], 0x57; jne 0x40669e   (CRT ctype table, read-only)
        // 0x4065e6: cmp word [ebp+8], 0x20; jae 0x40669e (unsigned 16-bit)
        // UNVERIFIED: for key words >= 0x100 the original reads past the 0x49f45d ctype table here (ported literally).
        // From key 0x103 on it reads live mutable data (G.data_49f560 ...), which ro_u8 sees only as its image bytes.
        if ((ro_u8(0x49f45d + ecxk) & 0x57) !== 0 || (keyCode & 0xffff) >= 0x20) {
            // 0x40669e
            let ecx: any = 1;                                    // 0x40669e: mov ecx, 1
            // 0x4066a3: cmp [esi+0x3c], ecx; jne 0x4066d7
            // 0x4066a8: cmp dword [esi+0x30], 0; jle 0x4066d7
            // 0x4066ae..0x4066b3: mov edx,[esi+0x18]; cmp edx, edi; jne 0x4066d7
            if (this.field_0x3c === ecx && this.field_0x30 > 0 && this.field_0x18 === edi) {
                ebx = ecx;                                  // 0x4066b5: mov ebx, ecx
                if (edi > ecx) {                            // 0x4066b7: cmp edi, ecx; jle 0x4066cc
                    do {
                        // 0x4066bb..0x4066c4: ecx = buf + ebx; mov dl,[ecx]; mov [ecx-1], dl
                        this.field_0x14[(ebx - 1) | 0] = this.field_0x14[ebx];
                        ebx = (ebx + 1) | 0;                // 0x4066c7: inc ebx
                    } while (ebx < edi);                    // 0x4066c8: cmp ebx, edi; jl 0x4066be
                }
                this.field_0x14[ebx] = 0;                    // 0x4066cc..0x4066cf: mov byte [buf + ebx], 0
                edi = (edi - 1) | 0;                        // 0x4066d3: dec edi
                this.field_0x30 = (this.field_0x30 - 1) | 0;  // 0x4066d4: dec dword [esi+0x30]
            }
            // 0x4066d7..0x4066dc: mov ecx,[esi+0x18]; cmp ecx, edi; jle 0x406714
            if (this.field_0x18 > edi) {
                // In bounds: edi < [esi+0x18] here, and [esi+0x18] = cap is written only at 0x4060bd (0, buffer NULL) and
                // 0x4068f1 together with the cap+1-byte buffer (0x4068f4..0x4068fe), so edi + 1 <= cap (sub_406470 is only
                // CTextWidget slot 0x476650+0x4; CTextWidget2's +0x18 = 0xa store at 0x4069b5 is another class).
                this.field_0x14[(edi + 1) | 0] = 0;          // 0x4066de..0x4066e1: mov byte [buf + edi + 1], 0
                ebx = edi;                                  // 0x4066e6: mov ebx, edi
                // 0x4066e8..0x4066ed: mov ecx,[esi+0x30]; cmp ecx, edi; jge 0x406705
                if (this.field_0x30 < edi) {
                    // 0x4066ef..0x4066f2: lea eax,[esi+0x14]; lea edi,[esi+0x30] (edi is not read again in this path)
                    do {
                        // 0x4066f5..0x4066fc: ecx = buf + ebx; mov dl,[ecx-1]; mov [ecx], dl
                        this.field_0x14[ebx] = this.field_0x14[(ebx - 1) | 0];
                        ebx = (ebx - 1) | 0;                // 0x4066fe: dec ebx
                    } while (this.field_0x30 < ebx);         // 0x4066ff..0x406703: mov ecx,[edi]; cmp ecx, ebx; jl 0x4066f5
                }
                // 0x406705..0x40670e: mov al, byte [ebp+8]; mov byte [buf + [esi+0x30]], al
                this.field_0x14[this.field_0x30] = (keyCode << 24) >> 24;
                this.field_0x30 = (this.field_0x30 + 1) | 0;  // 0x406711: inc dword [esi+0x30]
            }
            // 0x406714..0x40672a: GetTextExtentPoint32A(hdc, buf + [esi+0x34], [esi+0x30] - [esi+0x34], &size)
            GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x34), (this.field_0x30 - this.field_0x34) | 0, size);
            ebx = size.field_0x0;                           // 0x406730: mov ebx, [ebp-0x8]
            for (;;) {
                // 0x406733..0x40673b: strlen(buf); 0x40673e: cmp eax, [esi+0x30]; je 0x4067a5
                if (sub_469274(this.field_0x14) !== this.field_0x30) {
                    // 0x406743..0x406753: GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x30), 1, size);
                    ebx = (ebx + size.field_0x0) | 0;       // 0x406759: add ebx, [ebp-0x8]
                } else {
                    ebx = (ebx + 0xa) | 0;                  // 0x4067a5: add ebx, 0xa; 0x4067a8: jmp 0x40675c
                }
                // 0x40675c..0x406761: mov ecx,[esi+0x24]; cmp ecx, ebx; jge 0x40662f
                // 0x406767..0x40676d: mov ecx,[esi+0x34]; cmp ecx,[esi+0x30]; jge 0x40662f
                if (!(this.field_0x24 < ebx && this.field_0x34 < this.field_0x30)) {
                    break;
                }
                this.field_0x34 = (this.field_0x34 + 1) | 0;  // 0x406773: inc dword [esi+0x34]
                const ecx2 = this.field_0x34;                // 0x406776: mov ecx, [esi+0x34]
                // 0x406779..0x40678c: GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(ecx2), (this.field_0x30 - ecx2) | 0, size);
                ebx = size.field_0x0;                       // 0x406792: mov ebx, [ebp-0x8]
                // 0x406795..0x4067a3: strlen(buf); cmp eax, [esi+0x30]; jne 0x406743 (else fall to 0x4067a5)
            }
            // -> 0x40662f
        } else if ((keyCode & 0xffff) === 0x8) {               // 0x4065f1: cmp word [ebp+8], 8; je 0x4067aa
            // 0x4067aa
            const ecx = this.field_0x30;                     // 0x4067aa: mov ecx, [esi+0x30]
            if (ecx > 0) {                                  // 0x4067ad: test ecx, ecx; jle 0x4067ea
                ebx = ecx;                                  // 0x4067b1: mov ebx, ecx
                if (ebx < edi) {                            // 0x4067b3: cmp ebx, edi; jge 0x4067c8
                    do {
                        // 0x4067b7..0x4067c0: ecx = buf + ebx; mov dl,[ecx]; mov [ecx-1], dl
                        this.field_0x14[(ebx - 1) | 0] = this.field_0x14[ebx];
                        ebx = (ebx + 1) | 0;                // 0x4067c3: inc ebx
                    } while (ebx < edi);                    // 0x4067c4: cmp ebx, edi; jl 0x4067ba
                }
                // UNVERIFIED: with an empty buffer (edi = 0) the original writes buf[-1] here — ported literally.
                this.field_0x14[(edi - 1) | 0] = 0;          // 0x4067c8..0x4067cb: mov byte [buf + edi - 1], 0
                this.field_0x30 = (this.field_0x30 - 1) | 0;  // 0x4067d0: dec dword [esi+0x30]
                // 0x4067d3..0x4067db: mov ecx,[esi+0x30]; lea edx,[esi+0x34]; cmp ecx,[edx]; jg 0x4067ea
                if (this.field_0x30 <= this.field_0x34) {
                    this.field_0x34 = (this.field_0x34 + -0x5) | 0;   // 0x4067dd: add dword [edx], -5
                    // 0x4067e0..0x4067e6: mov eax,[edx]; xor ecx,ecx; cmp eax, ecx; jns 0x4067ea
                    if (this.field_0x34 < 0) {
                        this.field_0x34 = 0;                 // 0x4067e8: mov [edx], ecx
                    }
                }
            }
            // 0x4067ea..0x406800: GetTextExtentPoint32A(hdc, buf + [esi+0x34], [esi+0x30] - [esi+0x34], &size)
            GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x34), (this.field_0x30 - this.field_0x34) | 0, size);
            ebx = size.field_0x0;                           // 0x406806: mov ebx, [ebp-0x8]
            for (;;) {
                // 0x406809..0x406811: strlen(buf); 0x406814: cmp eax, [esi+0x30]; je 0x40687b
                if (sub_469274(this.field_0x14) !== this.field_0x30) {
                    // 0x406819..0x406829: GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(this.field_0x30), 1, size);
                    ebx = (ebx + size.field_0x0) | 0;       // 0x40682f: add ebx, [ebp-0x8]
                } else {
                    ebx = (ebx + 0xa) | 0;                  // 0x40687b: add ebx, 0xa; 0x40687e: jmp 0x406832
                }
                // 0x406832..0x406837: mov ecx,[esi+0x24]; cmp ecx, ebx; jge 0x40662f
                // 0x40683d..0x406843: mov ecx,[esi+0x34]; cmp ecx,[esi+0x30]; jge 0x40662f
                if (!(this.field_0x24 < ebx && this.field_0x34 < this.field_0x30)) {
                    break;
                }
                this.field_0x34 = (this.field_0x34 + 1) | 0;  // 0x406849: inc dword [esi+0x34]
                const ecx3 = this.field_0x34;                // 0x40684c: mov ecx, [esi+0x34]
                // 0x40684f..0x406862: GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.field_0x14.subarray(ecx3), (this.field_0x30 - ecx3) | 0, size);
                ebx = size.field_0x0;                       // 0x406868: mov ebx, [ebp-0x8]
                // 0x40686b..0x406879: strlen(buf); cmp eax, [esi+0x30]; jne 0x406819 (else fall to 0x40687b)
            }
            // -> 0x40662f
        } else if ((keyCode & 0xffff) === 0x9) {               // 0x4065fc: cmp word [ebp+8], 9; je 0x406880
            // 0x406880..0x406889: push [esi+0xb]; mov ecx, [0x477994]; call sub_4072c0 (ret 4)
            G.data_477994.setFocusedWidget(this.field_0xb);
            this.setFocused(0);                             // 0x40688e..0x406892: push 0; mov ecx, esi; call sub_4072e0
            this.field_0xb.setFocused(1);                   // 0x406897..0x40689c: push 1; mov ecx, [esi+0xb]; call sub_4072e0
            // 0x4068a1: jmp 0x40662f
        } else if ((keyCode & 0xffff) === 0xb) {               // 0x406607: cmp word [ebp+8], 0xb; jne 0x40662f
            // 0x40660e..0x406617: push [esi+0xf]; mov ecx, [0x477994]; call sub_4072c0 (ret 4)
            G.data_477994.setFocusedWidget(this.field_0xf);
            this.setFocused(0);                             // 0x40661c..0x406620: push 0; mov ecx, esi; call sub_4072e0
            this.field_0xf.setFocused(1);                   // 0x406625..0x40662a: push 1; mov ecx, [esi+0xf]; call sub_4072e0
        }
        // 0x40662f
        SetTextAlign(hdcRef.get(), var_10);                 // 0x40662f..0x406635: call [0x401f68]
        SelectObject(hdcRef.get(), var_c);                  // 0x40663b..0x406641: call [0x401f70]
        // 0x406647..0x406652: push hdc; push [ebp-0x18]; call [[ebp-0x18]] + 0x68
        var_18.releaseDC(hdcRef.get());
        return 0;                                           // 0x406655: xor eax, eax; ret 8
    }

    // Port of sub_406114 — PseudoC-result/sub_406114.c; ghidra fcn.00406114.c; disasm 0x406114
    // Non-virtual dtor. __thiscall (ecx = this), plain `ret`, no stack params. Frees the +0x14 buffer.
    /** Non-virtual dtor: restores the vtable and frees the text buffer. */
    destructTextBox(): any {
        setClass(this, CTextWidget);                             // 0x40611a: mov dword [ebx], 0x476650
        const eax = this.field_0x14;                         // 0x406120: mov eax, [ebx+0x14]
        if (eax !== 0) {                                    // 0x406123: test eax, eax; je 0x406130
            // 0x406127..0x40612d: push eax; call sub_46af0c (free); add esp, 4
            // UNVERIFIED: the original's eax here is sub_46af0c's p - 4 (0x46af1c..0x46af1f: mov eax,[ebp+8]; sub eax,4) on the
            // uncontended path (else whatever sub_46e598 at 0x46af3d leaves), an interior heap pointer that cannot be
            // represented (the shim returns nothing); ghidra types this dtor void.
            return sub_46af0c(eax);
        }
        return eax;                                         // 0x406130: eax = [ebx+0x14] = 0
    }

    // Port of sub_4068a6 — PseudoC-result/sub_4068a6.c; ghidra fcn.004068a6.c; disasm 0x4068a6
    // Init geometry/buffer. __thiscall (ecx = this), ret 0x18:
    //   s0 = capacity ([ebp+8]), s1 = x ([ebp+0xc]), s2 = y ([ebp+0x10]), s3 = width ([ebp+0x14]),
    //   s4 = font index ([ebp+0x18]; > 0x63 selects alternate colour and subtracts 0x64), s5 = height ([ebp+0x1c]).
    // Returns 1 if operator new failed, else 0.
    /** Sets position/size/font and allocates a zeroed text buffer; returns 1 on alloc failure. */
    initLayout(capacity: any, x: any, y: any, width: any, fontIndex: any, height: any): any {
        const ecx = fontIndex | 0;                               // 0x4068ac: mov ecx, [ebp+0x18]
        this.field_0x1c = x | 0;                          // 0x4068af..0x4068b2: mov [ebx+0x1c], [ebp+0xc]
        this.field_0x20 = y | 0;                          // 0x4068b5..0x4068b8: mov [ebx+0x20], [ebp+0x10]
        this.field_0x24 = width | 0;                          // 0x4068bb..0x4068be: mov [ebx+0x24], [ebp+0x14]
        this.field_0x28 = height | 0;                          // 0x4068c1..0x4068c4: mov [ebx+0x28], [ebp+0x1c]
        if (ecx > 0x63) {                                   // 0x4068c7: cmp ecx, 0x63; jle 0x4068db
            this.field_0x38 = 1;                             // 0x4068cc: mov dword [ebx+0x38], 1
            this.field_0x2c = (ecx - 0x64) | 0;              // 0x4068d3..0x4068d6: lea eax,[ecx-0x64]; mov [ebx+0x2c], eax
        } else {
            this.field_0x2c = ecx;                           // 0x4068db: mov [ebx+0x2c], ecx
        }
        let eax: any = this.field_0x14;                           // 0x4068de: mov eax, [ebx+0x14]
        if (eax !== 0) {                                    // 0x4068e1: test eax, eax; je 0x4068ee
            sub_46af0c(eax);                                // 0x4068e5..0x4068eb: push eax; call sub_46af0c (free); add esp, 4
        }
        eax = capacity | 0;                                     // 0x4068ee: mov eax, [ebp+8]
        this.field_0x18 = eax;                               // 0x4068f1: mov [ebx+0x18], eax
        eax = (eax + 1) | 0;                                // 0x4068f4: inc eax
        // 0x4068f5..0x4068fb: push eax; call sub_46a378 (operator new); add esp, 4
        // operator new(n) @0x4068f6: raw buffer (§12c) — char buffer, Int8Array (§11 "Strings").
        // UNVERIFIED: a negative/huge size (operator new failing with NULL) is not reproduced; the NULL check is kept (X9).
        eax = new Int8Array(eax >>> 0);
        this.field_0x14 = eax;                               // 0x4068fe: mov [ebx+0x14], eax
        if (eax === 0) {                                    // 0x406901: test eax, eax; jne 0x40690f
            return 1;                                       // 0x406905: mov eax, 1; ret 0x18
        }
        // 0x40690f..0x40691e: push [ebx+0x18]+1; push 0; push [ebx+0x14]; call sub_46b37c (memset); add esp, 0xc
        sub_46b37c(this.field_0x14, 0, (this.field_0x18 + 1) | 0);
        return 0;                                           // 0x406921: xor eax, eax; ret 0x18
    }

    // Port of sub_406928 — PseudoC-result/sub_406928.c; ghidra fcn.00406928.c; disasm 0x406928
    // Hit test. __thiscall (ecx = this), ret 8: s0 = x, s1 = y. Signed compares. Returns 1 if inside, else 0.
    /** Returns 1 if (x, y) lies within the widget rect, else 0. */
    containsPoint(x: any, y: any): any {
        let eax: any;
        // 0x40692d..0x406933: mov eax,[edx+0x1c]; cmp eax,[ebp+8]; jg 0x40694d
        // 0x406935..0x40693b: add eax,[edx+0x24]; cmp eax,[ebp+8]; jl 0x40694d
        // 0x40693d..0x406943: mov eax,[edx+0x20]; cmp eax,[ebp+0xc]; jg 0x40694d
        // 0x406945..0x40694b: add eax,[edx+0x28]; cmp eax,[ebp+0xc]; jge 0x406951
        if (this.field_0x1c > (x | 0)
            || ((this.field_0x1c + this.field_0x24) | 0) < (x | 0)
            || this.field_0x20 > (y | 0)
            || ((this.field_0x20 + this.field_0x28) | 0) < (y | 0)) {
            eax = 0;                                        // 0x40694d: xor eax, eax
        } else {
            eax = 1;                                        // 0x406951: mov eax, 1
        }
        // 0x406956..0x40695b: cmp eax, 1; sbb eax, eax; inc eax  (0 → 0, 1 → 1)
        eax = (eax >>> 0) < 1 ? 0 : 1;
        return eax;                                         // 0x40695d: ret 8
    }

    // Port of sub_406960 — PseudoC-result/sub_406960.c; ghidra fcn.00406960.c; disasm 0x406960
    // Set text. __thiscall (ecx = this), ret 4: s0 = source char* (strcpy source).
    // Returns eax: 0 when the buffer is NULL, the buffer pointer when s0 is NULL, else strlen of the new text.
    // s0 is a char* (§12b): an image VA at most call sites (e.g. 0x41795b push 0x4778f2, 0x424723 push 0x480d9c) or a
    // byte view of a stack buffer (CLicenceScreen 0x45c685: lea eax,[ebp-0x30]); the sub_469210 shim accepts both.
    /** Copies text into the buffer, updates length and resets cursor; returns new length. */
    setText(text: any): any {
        const eax = this.field_0x14;                         // 0x406966: mov eax, [ebx+0x14]
        if (eax === 0) {                                    // 0x406969: test eax, eax; je 0x406991
            return eax;
        }
        if (text === 0) {                                   // 0x40696d: cmp dword [ebp+8], 0; je 0x406991
            return eax;
        }
        // UNVERIFIED: original can overflow the +0x14 buffer here (strcpy without capacity check, X8).
        sub_469210(eax, text);                              // 0x406973..0x406977: push [ebp+8]; push eax; call sub_469210 (strcpy)
        const eax2 = sub_469274(this.field_0x14);            // 0x40697c..0x40697f: push [ebx+0x14]; call sub_469274 (strlen)
        this.field_0x30 = eax2 | 0;                          // 0x406984: mov [ebx+0x30], eax
        this.field_0x34 = 0;                                 // 0x406987: mov dword [ebx+0x34], 0
        // 0x40698e: add esp, 0xc
        return eax2;                                        // 0x406991: ret 4
    }

    // Port of sub_4072e0 — PseudoC-result/sub_4072e0.c; ghidra fcn.004072e0.c; disasm 0x4072e0
    // Set focus byte (+0x13, CTextWidgetBase field). __thiscall (ecx = this), ret 4: s0 = value (byte read @0x4072e7).
    // Returns al = the byte (upper eax bits are the caller's stale eax; no caller uses the result).
    /** Sets the focus byte (+0x13). */
    setFocused(focused: any): any {
        const al = focused & 0xff;                             // 0x4072e7: mov al, byte [ebp+8]
        this.field_0x13 = al;                               // 0x4072ea..0x4072ed: mov ecx,[ebp-4]; mov byte [ecx+0x13], al
        return al;                                          // 0x4072f3: ret 4
    }

    // Port of sub_414e00 — PseudoC-result/sub_414e00.c; ghidra fcn.00414e00.c; disasm 0x414e00
    // Get text buffer. __thiscall (ecx = this), plain `ret`. Returns [this+0x14].
    /** Returns the text buffer (+0x14). */
    getText(): any {
        return this.field_0x14;                             // 0x414e07..0x414e0a: mov eax,[ebp-4]; mov eax,[eax+0x14]
    }

    // Port of sub_418fe0 — PseudoC-result/sub_418fe0.c; ghidra fcn.00418fe0.c; disasm 0x418fe0
    // Set next widget in focus chain (+0xb, CTextWidgetBase field). __thiscall (ecx = this), ret 4: s0 = widget ptr.
    // Returns s0 (eax).
    /** Sets the next widget in the focus chain (+0xb). */
    setNextWidget(nextWidget: any): any {
        this.field_0xb = nextWidget;                               // 0x418fea..0x418fed: mov ecx,[ebp-4]; mov [ecx+0xb], eax
        return nextWidget;                                         // 0x418ff3: ret 4
    }

    // Port of sub_419000 — PseudoC-result/sub_419000.c; ghidra fcn.00419000.c; disasm 0x419000
    // Set previous widget in focus chain (+0xf, CTextWidgetBase field). __thiscall (ecx = this), ret 4: s0 = widget ptr.
    // Returns s0 (eax).
    /** Sets the previous widget in the focus chain (+0xf). */
    setPrevWidget(prevWidget: any): any {
        this.field_0xf = prevWidget;                               // 0x41900a..0x41900d: mov ecx,[ebp-4]; mov [ecx+0xf], eax
        return prevWidget;                                         // 0x419013: ret 4
    }

    // Port of sub_41ef90 — PseudoC-result/sub_41ef90.c; ghidra fcn.0041ef90.c; disasm 0x41ef90
    // __thiscall (ecx = the focused CTextWidgetBase* from CApp+0xd874, callers 0x41b1b3 / 0x41b247), plain ret.
    // Returns the unaligned dword at +0x7 (CTextWidgetBase widget kind tag).
    /** Returns the widget kind tag stored at +0x7. */
    getWidgetKind(): any {
        return this.field_0x7;                             // 0x41ef97..0x41ef9a: mov eax,[ebp-0x4]; mov eax,[eax+0x7]
    }

    // Port of sub_4060a1 — PseudoC-result/sub_4060a1.c; ghidra fcn.004060a1.c; disasm 0x4060a1
    // ctor. __thiscall (ecx = this), plain `ret`, no stack params. Returns this (0x40610f: mov eax, ebx).
    /** Constructor (CTextWidget). */
    initTextWidget(): any {
        this.initTextWidgetBase(0);                                 // 0x4060a7..0x4060ab: push 0; mov ecx, ebx; call sub_406080 (ret 4)
        setClass(this, CTextWidget);                             // 0x4060b0: mov dword [ebx], 0x476650
        this.field_0x14 = 0;                                 // 0x4060b6: mov dword [ebx+0x14], 0
        this.field_0x18 = 0;                                 // 0x4060bd: mov dword [ebx+0x18], 0
        this.field_0x1c = 0;                                 // 0x4060c4: mov dword [ebx+0x1c], 0
        this.field_0x20 = 0;                                 // 0x4060cb: mov dword [ebx+0x20], 0
        this.field_0x24 = 0x64;                              // 0x4060d2: mov dword [ebx+0x24], 0x64
        this.field_0x28 = 0xa;                               // 0x4060d9: mov dword [ebx+0x28], 0xa
        const eax = 1;                                      // 0x4060e0: mov eax, 1
        this.field_0x2c = eax;                               // 0x4060e5: mov [ebx+0x2c], eax
        this.field_0x30 = 0;                                 // 0x4060e8: mov dword [ebx+0x30], 0
        this.field_0x34 = 0;                                 // 0x4060ef: mov dword [ebx+0x34], 0
        this.field_0x38 = 0;                                 // 0x4060f6: mov dword [ebx+0x38], 0
        this.field_0x3c = 0;                                 // 0x4060fd: mov dword [ebx+0x3c], 0
        this.field_0x44 = eax;                               // 0x406104: mov [ebx+0x44], eax
        this.field_0x40 = sub_408b87() >>> 0;                // 0x406107..0x40610c: call sub_408b87 (GetTickCount); mov [ebx+0x40], eax
        return this;                                         // 0x40610f: mov eax, ebx
    }

    // Port of sub_418fc0 — PseudoC-result/sub_418fc0.c; ghidra fcn.00418fc0.c; disasm 0x418fc0
    // Set input-mode flag (+0x3c). __thiscall (ecx = this), ret 4: s0 = value. Returns s0 (eax).
    /** Sets +0x3c: when 1, typing into a full buffer drops the first character. */
    setScrollWhenFull(enabled: any): any {
        const eax = enabled | 0;                               // 0x418fc7: mov eax, [ebp+8]
        this.field_0x3c = eax;                              // 0x418fca..0x418fcd: mov ecx,[ebp-4]; mov [ecx+0x3c], eax
        return eax;                                         // 0x418fd3: ret 4
    }
}

