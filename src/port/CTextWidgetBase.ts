// CTextWidgetBase.js — abstract base of the text widgets (vtable 0x476648, 2 slots).
// Layout: docs/specs/structs/_layouts.json "CTextWidgetBase" (packed: dwords at +0x7/+0xb/+0xf);
// spec UIObjectsSmall.md §12. Slots: +0x0 sub_4072a0, +0x4 sub_4072b0 (_vtables.json 0x476648).
// <imports>
import { setClass } from "./classes.ts";
// </imports>

// Port of sub_406080 — PseudoC-result/sub_406080.c; ghidra fcn.00406080.c; disasm 0x406080
// ABI: ecx = this; s0 = kind ([ebp+8]); ret 0x4; returns this (0x406095: mov eax, edx).
export function sub_406080(arg1: any, arg2: any) {
  const edx = arg1;                 // 0x406083: mov edx, ecx
  setClass(edx, CTextWidgetBase);           // 0x406085: mov dword [edx], 0x476648
  edx.field_0x13 = 0;               // 0x40608b: mov byte [edx+0x13], 0
  const eax = arg2;                 // 0x40608f: mov eax, [ebp+8]
  edx.field_0x7 = eax | 0;          // 0x406092: mov [edx+0x7], eax
  const eax_1 = edx;                // 0x406095: mov eax, edx
  eax_1.field_0xb = edx;            // 0x406097: mov [eax+0xb], edx
  eax_1.field_0xf = edx;            // 0x40609a: mov [eax+0xf], edx
  return eax_1;                     // 0x40609e: ret 0x4
}

// vtable 0x476648
export class CTextWidgetBase {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_4072a0 — PseudoC-result/sub_4072a0.c; ghidra fcn.004072a0.c; disasm 0x4072a0
    // ABI: no register or stack slot is read; plain `ret` (0x4072a4). Vtable 0x476648 slot +0x0, so it takes
    // ecx first although the body never reads it (_conventions.md §7a Q1; _abi.json vslot_ecx_added).
    /** Draws the widget (text box with caret, or scroll bar). */
    draw(): any {
      // 0x4072a0..0x4072a4: push ebp; mov ebp, esp; pop ebp; ret — empty body
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_4072b0 — PseudoC-result/sub_4072b0.c; ghidra fcn.004072b0.c; disasm 0x4072b0
    // ABI: ecx not read; two stack slots (ret 0x8 @0x4072b6), neither read. Vtable 0x476648/0x476658 slot +0x4,
    // so it takes ecx first although the body never reads it (_conventions.md §7a Q1; _abi.json vslot_ecx_added).
    /** Handles a keyboard key (edit/caret movement); returns 1 after an extended key. */
    handleKey(keyCode: any, keyFlags: any): any {
      return 0;                         // 0x4072b3: xor eax, eax; 0x4072b6: ret 0x8
    }

    vt0(...args: any[]): any { return (this as any).draw(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).handleKey(...args); }   // call sites not yet resolved
}
