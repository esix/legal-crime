// CRefItem_48d48c — vtable 0x48d48c, size 0x114, base CRefItem (docs/specs/structs/Network.md "CRefItem_48d48c").
// List item of the CApp-owned message lists managed by sub_43c505..sub_43c6e0 (CRefItem tag 1).
// Fields (_layouts.json "CRefItem_48d48c"): field_0x8 = char[0x100] (Int8Array), field_0x108 = GetTickCount at
// construction, field_0x10c = int32 written as two words by the ctor (setLo16/setHi16, overlap group
// +0x10c..+0x10f), field_0x110 = int32.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { hi16s, lo16s, setHi16, setLo16 } from "../runtime/mem.js";
import { CRefItem, setClass, sub_4176c0, sub_417710 } from "./classes.ts";
import { sub_469210, sub_46af0c } from "./crt.js";
import { sub_408b87 } from "./free_407e51.js";
// </imports>

// Port of sub_43c4b0 — PseudoC-result/sub_43c4b0.c; ghidra fcn.0043c4b0.c; disasm 0x43c4b0
// Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = source string (char*), s1 = packed dword
// (low word → word +0x10c, high word → word +0x10e; _abi.json packed_slots [1]), s2 = int32 → +0x110.
// Returns this.
export function sub_43c4b0(arg1: any, s0: any, s1: any, s2: any) {
    const ebx = arg1;                                         // 0x43c4b4: mov ebx, ecx
    sub_4176c0(ebx, 1);                                       // 0x43c4b6..0x43c4ba: push 1; mov ecx, ebx; call sub_4176c0 (CRefItem ctor, tag 1)
    setClass(ebx, CRefItem_48d48c);                                   // 0x43c4bf: mov dword [ebx], 0x48d48c
    // 0x43c4c5..0x43c4cc: push [ebp+0x8]; lea eax, [ebx+0x8]; push eax; call sub_469210 (strcpy; cleaned @0x43c4fb)
    // UNVERIFIED: original can overflow field_0x8 (char[0x100]) here (decision X8: unbounded strcpy)
    sub_469210(ebx.field_0x8, s0);
    // 0x43c4d1..0x43c4d5: mov ax, word [ebp+0xc]; mov word [ebx+0x10c], ax
    ebx.field_0x10c = setLo16(ebx.field_0x10c, lo16s(s1));
    // 0x43c4dc..0x43c4e0: mov ax, word [ebp+0xe]; mov word [ebx+0x10e], ax
    ebx.field_0x10c = setHi16(ebx.field_0x10c, hi16s(s1));
    ebx.field_0x110 = s2 | 0;                                 // 0x43c4e7..0x43c4ea: mov eax, [ebp+0x10]; mov [ebx+0x110], eax
    ebx.field_0x108 = sub_408b87() | 0;                       // 0x43c4f0..0x43c4f5: call sub_408b87 (GetTickCount); mov [ebx+0x108], eax
    return ebx;                                               // 0x43c4fe: mov eax, ebx
}

// vtable 0x48d48c
export class CRefItem_48d48c extends CRefItem {
    // Port of sub_43c740 — PseudoC-result/sub_43c740.c; ghidra fcn.0043c740.c; disasm 0x43c740
    // Deleting dtor (vtable 0x48d48c slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48d48c);                               // 0x43c74a: mov dword [ebx], 0x48d48c
            sub_417710(this);                                      // 0x43c750..0x43c752: mov ecx, ebx; call sub_417710 (CRefItem dtor)
            if ((flags & 0x1) !== 0) {                               // 0x43c757..0x43c75b: test byte [ebp+0x8], 1; je 0x43c766
                sub_46af0c(this);                                  // 0x43c75d..0x43c763: push ebx; call sub_46af0c (operator delete); add esp, 4
            }
        return this;                                               // 0x43c766: mov eax, ebx
    }
}

// Port of sub_43c770 — PseudoC-result/sub_43c770.c; ghidra fcn.0043c770.c; disasm 0x43c770
// __thiscall (ecx = this), plain ret. Returns dword +0x10c (both words).
export function sub_43c770(arg1: any) {
    const var_4 = arg1;                                       // 0x43c774: mov [ebp-0x4], ecx
    return var_4.field_0x10c;                                 // 0x43c777..0x43c77a: mov eax, [ebp-4]; mov eax, dword [eax+0x10c]
}

// Port of sub_43c790 — PseudoC-result/sub_43c790.c; ghidra fcn.0043c790.c; disasm 0x43c790
// __thiscall (ecx = this), plain ret. Returns dword +0x110.
export function sub_43c790(arg1: any) {
    const var_4 = arg1;                                       // 0x43c794: mov [ebp-0x4], ecx
    return var_4.field_0x110;                                 // 0x43c797..0x43c79a: mov eax, [ebp-4]; mov eax, dword [eax+0x110]
}

// Port of sub_43c7b0 — PseudoC-result/sub_43c7b0.c; ghidra fcn.0043c7b0.c; disasm 0x43c7b0
// __thiscall (ecx = this), plain ret. Returns &this+8 = the embedded char[0x100] (field_0x8 byte array, §12b:
// a pointer to the start of the array is the array itself).
export function sub_43c7b0(arg1: any) {
    const var_4 = arg1;                                       // 0x43c7b4: mov [ebp-0x4], ecx
    return var_4.field_0x8;                                   // 0x43c7b7..0x43c7ba: mov eax, [ebp-4]; add eax, 8
}

// Port of sub_43c7d0 — PseudoC-result/sub_43c7d0.c; ghidra fcn.0043c7d0.c; disasm 0x43c7d0
// __thiscall (ecx = this), plain ret. Returns dword +0x108 (tick count stored by the ctor).
export function sub_43c7d0(arg1: any) {
    const var_4 = arg1;                                       // 0x43c7d4: mov [ebp-0x4], ecx
    return var_4.field_0x108;                                 // 0x43c7d7..0x43c7da: mov eax, [ebp-4]; mov eax, dword [eax+0x108]
}
