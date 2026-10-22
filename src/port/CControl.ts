// CControl — vtable 0x475ec4, base CFactoryObject 0x475f30, no own fields (ControlsCommands.md §2.0).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CFactoryObject } from "./classes.ts";
// </imports>

// vtable 0x475ec4
export class CControl extends CFactoryObject {
    // Port of sub_403440 — PseudoC-result/sub_403440.c; ghidra fcn.00403440.c (absent); disasm 0x403440
    // vtable slot +0x64: returns 1. ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs, plain `ret`.
    executesImmediately(): any {
      return 1;                               // 0x403443: mov eax, 0x1
    }

    // Port of sub_404ad0 — PseudoC-result/sub_404ad0.c; ghidra fcn.00404ad0.c (absent); disasm 0x404ad0
    // vtable slot +0x18 (GetName): returns image address 0x475de8 (_globals.md: string "Control", 7 bytes).
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack inputs.
    getTypeName(): any {
      return 0x475de8;                        // 0x404ad3: mov eax, 0x475de8
    }
}
