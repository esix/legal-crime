// CNetMsgBase — vtable 0x491370, size 0x4 (docs/specs/structs/Network.md §CNetMsgBase; _layouts.json
// "CNetMsgBase"). Abstract root of the 15 CNetMsg_* episode goal/condition classes: vtable only.
// Slots +0x0 sub_4635c4, +0x4 sub_4635d0, +0x8 sub_4635e0 (_vtables.json). No dtor exists.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { setClass } from "./classes.ts";
// </imports>

// Port of sub_4635b0 — PseudoC-result/sub_4635b0.c; ghidra fcn.004635b0.c; disasm 0x4635b0
// Ctor. __thiscall (ecx = this), no stack slots (plain ret). Stores the vtable only; preserves ecx and edx
// (the subclass ctors rely on edx, Network.md §CNetMsgBase notes).
export function sub_4635b0(ecx: any) {
  const var_4 = ecx;                                // 0x4635b4: mov [ebp-0x4], ecx
  const eax = var_4;                                // 0x4635b7: mov eax, [ebp-0x4]
  setClass(eax, CNetMsgBase);                           // 0x4635ba: mov dword [eax], 0x491370
  return eax;                                       // 0x4635c0..0x4635c3: eax = this (left from 0x4635b7); ret
}

// vtable 0x491370
export class CNetMsgBase {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_4635c4 — PseudoC-result/sub_4635c4.c; ghidra fcn.004635c4.c; disasm 0x4635c4
    // Vtable slot +0x0 (0x491370). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Episode end condition: returns 1 when this goal/condition is satisfied in the world. */
    isEpisodeEndMet(world: any): any {
      return 0;                                         // 0x4635c7: xor eax, eax; 0x4635ca: ret 0x4
    }

    // Port of sub_4635d0 — PseudoC-result/sub_4635d0.c; ghidra fcn.004635d0.c; disasm 0x4635d0
    // Vtable slot +0x4 (0x491370). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Given the local player, nonzero selects SUCCESSTEXT, zero selects FAILURETEXT. */
    isVictoryFor(player: any): any {
      return 0;                                         // 0x4635d3: xor eax, eax; 0x4635d6: ret 0x4
    }

    // Port of sub_4635e0 — PseudoC-result/sub_4635e0.c; ghidra fcn.004635e0.c; disasm 0x4635e0
    // Vtable slot +0x8 (0x491370 and every CNetMsg_* subclass). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Unused condition query; every implementation returns 0. */
    getConditionFlag(): any {
      return 0;                                         // 0x4635e3: xor eax, eax; 0x4635e6: ret
    }

    vt0(...args: any[]): any { return (this as any).isEpisodeEndMet(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).isVictoryFor(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).getConditionFlag(...args); }   // call sites not yet resolved
}
