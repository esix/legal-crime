// CRefItem_48e4c4 — vtable 0x48e4c4, size 0x88, base CRefItem (docs/specs/structs/Network.md "CRefItem_48e4c4").
// CRefItem tag 0. Fields (_layouts.json "CRefItem_48e4c4"): field_0x8 = char[0x14] (Int8Array), field_0x59 =
// char[0xf] (Int8Array), field_0x68 / field_0x6c = int32 (filled by sub_43f643), field_0x70 = flag (init 1),
// field_0x74 = sub_43f643 result.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ref } from "../runtime/mem.js";
import { sub_467000 } from "./CStringTable.js";
import { CRefItem, setClass, sub_4176c0, sub_417710, sub_43f643 } from "./classes.ts";
import { sub_469210, sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_436db0 — PseudoC-result/sub_436db0.c; ghidra fcn.00436db0.c; disasm 0x436db0
// Getter. __thiscall (ecx = this), plain ret. Returns &this+0x8 (the embedded char array itself, §12b).
// Shared accessor (Network.md open question 6): proven on CRefItem_48e4c4 at 0x45fb50/0x45fb58; the call sites
// 0x4356a5 and 0x45e5f1 use the result as a char*.
export function sub_436db0(ecx: any) {
    const var_4 = ecx;                                  // 0x436db4: mov [ebp-0x4], ecx
    return var_4.field_0x8;                             // 0x436db7..0x436dba: mov eax, [ebp-0x4]; add eax, 0x8; 0x436dc0: ret
}

// Port of sub_45f9d0 — PseudoC-result/sub_45f9d0.c; ghidra fcn.0045f9d0.c; disasm 0x45f9d0
// Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256 packet (deleted here).
// +0x70 = 1; strcpy(string table group 2 index 0) → +0x8; then sub_43f643 (record type 0x3e) fills +0x6c, +0x68,
// +0x8, +0x59 and its result goes to +0x74. Returns this.
export function sub_45f9d0(ecx: any, s0: any) {
    const ebx = ecx;                                    // 0x45f9d6: mov ebx, ecx
    const esi = s0;                                     // 0x45f9d8: mov esi, [ebp+0x8]
    sub_4176c0(ebx, 0);                                 // 0x45f9db..0x45f9df: push 0x0; mov ecx, ebx; call sub_4176c0 (CRefItem tag 0)
    setClass(ebx, CRefItem_48e4c4);                             // 0x45f9e4: mov dword [ebx], 0x48e4c4
    ebx.field_0x70 = 0x1;                               // 0x45f9ea: mov dword [ebx+0x70], 0x1
    // 0x45f9f1..0x45f9fa: push 0x0; push 0x2; mov ecx, 0x4a0cc0; call sub_467000 (string table group 2, index 0)
    const eax = sub_467000(G.data_4a0cc0, 0x2, 0);
    // 0x45f9ff..0x45fa07: push eax; lea ecx, [ebx+0x8]; push ecx; mov [ebp-0x4], ecx; call strcpy (add esp, 8 @0x45fa32)
    // UNVERIFIED (X8): original can overflow field_0x8 (char[0x14]) here; no length check.
    const var_4 = ebx.field_0x8;
    sub_469210(var_4, eax);
    // 0x45fa0c..0x45fa1e: push &this+0x59; push [ebp-0x4] (&this+0x8); push &this+0x68; push &this+0x6c;
    // mov ecx, esi; call sub_43f643
    // UNVERIFIED (Network.md open question 8): sub_43f643 copies len-0x1e bytes to +0x59 without a bound; a long
    // record overwrites +0x68..+0x74 and past the object in the original, which the separate JS fields cannot reproduce.
    ebx.field_0x74 = sub_43f643(esi, ref(ebx, 'field_0x6c'), ref(ebx, 'field_0x68'), var_4, ebx.field_0x59) | 0; // 0x45fa23: mov [ebx+0x74], eax
    if (esi !== 0) {                                    // 0x45fa26..0x45fa28: test esi, esi; je 0x45fa32
        esi.vt0(0x1);                      // 0x45fa2a..0x45fa30: push 0x1; mov ecx, esi; mov edx, [esi]; call [edx] (deleting dtor)
    }
    return ebx;                                         // 0x45fa35: mov eax, ebx; 0x45fa3c: ret 0x4
}

// vtable 0x48e4c4
export class CRefItem_48e4c4 extends CRefItem {
    // Port of sub_45fce0 — PseudoC-result/sub_45fce0.c; ghidra fcn.0045fce0.c; disasm 0x45fce0
    // Deleting dtor (vtable 0x48e4c4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e4c4);                         // 0x45fcea: mov dword [ebx], 0x48e4c4
            sub_417710(this);                                // 0x45fcf0..0x45fcf2: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {                         // 0x45fcf7..0x45fcfb: test byte [ebp+0x8], 0x1; je 0x45fd06
                sub_46af0c(this);                            // 0x45fcfd..0x45fd03: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                                         // 0x45fd06: mov eax, ebx; 0x45fd0a: ret 0x4
    }
}

// Port of sub_45fd10 — PseudoC-result/sub_45fd10.c; ghidra fcn.0045fd10.c; disasm 0x45fd10
// Getter. __thiscall (ecx = this), plain ret. Returns the dword at +0x70.
export function sub_45fd10(ecx: any) {
    const var_4 = ecx;                                  // 0x45fd14: mov [ebp-0x4], ecx
    return var_4.field_0x70;                            // 0x45fd17..0x45fd1a: mov eax, [ebp-0x4]; mov eax, [eax+0x70]; 0x45fd20: ret
}

// Port of sub_45fd30 — PseudoC-result/sub_45fd30.c; ghidra fcn.0045fd30.c; disasm 0x45fd30
// __thiscall (ecx = this), plain ret. Clears the dword at +0x70. Returns this (eax = [ebp-0x4] at 0x45fd37).
export function sub_45fd30(ecx: any) {
    const var_4 = ecx;                                  // 0x45fd34: mov [ebp-0x4], ecx
    const eax = var_4;                                  // 0x45fd37: mov eax, [ebp-0x4]
    eax.field_0x70 = 0;                                 // 0x45fd3a: mov dword [eax+0x70], 0x0
    return eax;                                         // 0x45fd44: ret
}
