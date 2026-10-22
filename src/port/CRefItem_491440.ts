// CRefItem_491440 — vtable 0x491440, size 0x24, base CRefItem (docs/specs/structs/Network.md "CRefItem_491440").
// Record appended by sub_464213 (operator new(0x24) at 0x464221 + ctor sub_464160).
// Fields (_layouts.json "CRefItem_491440"): field_0x8 = int32, field_0xc = char[0x10] (Int8Array),
// field_0x1c = int16, field_0x20 = GetTickCount at construction. +0x1e..+0x1f are not accessed.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { sub_469210, sub_46af0c, sub_46b37c } from "./crt.js";
import { sub_408b87 } from "./free_407e51.js";
// </imports>

// vtable 0x491440
export class CRefItem_491440 extends CRefItem {
    // Port of sub_464370 — PseudoC-result/sub_464370.c; ghidra: no fcn.00464370.c; disasm 0x464370
    // Deleting dtor (vtable 0x491440 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_491440);         // 0x46437a: mov dword [ebx], 0x491440
            this.destructRefItem();                // 0x464380..0x464382: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {         // 0x464387..0x46438b: test byte [ebp+0x8], 0x1; je 0x464396
                sub_46af0c(this);            // 0x46438d..0x464393: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                         // 0x464396: mov eax, ebx; 0x46439a: ret 0x4
    }

    // Port of sub_464160 — PseudoC-result/sub_464160.c; ghidra fcn.00464160.c; disasm 0x464160
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 → +0x8, s1 = source string (char*) copied into
    // +0xc, s2 = dword whose low word → word +0x1c. Returns this.
    /** Constructor (CRefItem_491440). */
    initRefItem491440(s0: any, s1: any, s2: any): any {
        this.initRefItem(0x0);               // 0x464167..0x46416b: push 0x0; mov ecx, ebx; call sub_4176c0 (CRefItem tag 0)
        setClass(this, CRefItem_491440);             // 0x464170: mov dword [ebx], 0x491440
        this.field_0x8 = s0 | 0;             // 0x464176..0x464179: mov eax, [ebp+0x8]; mov [ebx+0x8], eax
        const var_4 = this.field_0xc;        // 0x464180, 0x464184: lea eax, [ebx+0xc]; mov [ebp-0x4], eax
        // 0x46417c..0x464187: push 0x10; push 0x0; push eax; call sub_46b37c (memset)
        sub_46b37c(var_4, 0x0, 0x10);
        // 0x46418c..0x464193: push dword [ebp+0xc]; mov eax, [ebp-0x4]; push eax; call sub_469210 (strcpy)
        // UNVERIFIED: original can overflow field_0xc (char[0x10]) here (X8: unbounded strcpy of s1).
        sub_469210(var_4, s1);
        this.field_0x1c = (s2 << 16) >> 16;  // 0x464198..0x46419c: mov ax, word [ebp+0x10]; mov word [ebx+0x1c], ax
        this.field_0x20 = sub_408b87() | 0;  // 0x4641a0..0x4641a5: call sub_408b87 (GetTickCount); mov [ebx+0x20], eax
        // 0x4641a8: add esp, 0x14 (cleans the 5 slots of both CRT calls)
        return this;                         // 0x4641ab: mov eax, ebx; 0x4641b1: ret 0xc
    }
}

// Port of sub_4643e0 — PseudoC-result/sub_4643e0.c; ghidra fcn.004643e0.c; disasm 0x4643e0
// Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
export function sub_4643e0(ecx: any) {
    const var_4 = ecx;                  // 0x4643e4: mov [ebp-0x4], ecx
    return var_4.field_0x8;             // 0x4643e7..0x4643ea: mov eax, [ebp-0x4]; mov eax, [eax+0x8]; 0x4643f0: ret
}

// Port of sub_464400 — PseudoC-result/sub_464400.c; ghidra fcn.00464400.c; disasm 0x464400
// Getter. __thiscall (ecx = this), plain `ret`. Writes only ax (word +0x1c); the upper half of eax keeps the
// high word of `this` (stale, 0x464407: mov eax, [ebp-0x4]). The 16-bit value is returned; the only caller
// (sub_464280 0x4642bb) compares it as a word (_abi.json caller_use: ax).
export function sub_464400(ecx: any) {
    const var_4 = ecx;                  // 0x464404: mov [ebp-0x4], ecx
    return var_4.field_0x1c;            // 0x464407..0x46440a: mov eax, [ebp-0x4]; mov ax, word [eax+0x1c]; 0x464411: ret
}

// Port of sub_464420 — PseudoC-result/sub_464420.c; ghidra fcn.00464420.c; disasm 0x464420
// Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0xc (the embedded char[0x10]).
export function sub_464420(ecx: any) {
    const var_4 = ecx;                  // 0x464424: mov [ebp-0x4], ecx
    return var_4.field_0xc;             // 0x464427..0x46442a: mov eax, [ebp-0x4]; add eax, 0xc; 0x464430: ret
}
