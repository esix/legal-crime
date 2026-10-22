// CGameInput — vtable 0x4764a0 (9 slots), base none, abstract (UIObjectsSmall.md §16.1; _layouts.json "CGameInput").
// Fields: +0x0 vtable, +0x4 ptr CWorld.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { setClass } from "./classes.ts";
// </imports>

// Port of sub_404ca0 — PseudoC-result/sub_404ca0.c; ghidra fcn.00404ca0.c; disasm 0x404ca0
// ctor. __thiscall: ecx = this (read @0x404ca3), one stack slot s0 = CWorld* (ret 4 @0x404cb4). Returns this.
export function sub_404ca0(arg1: any, s0: any) {
  const edx = arg1;                       // 0x404ca3: mov edx, ecx
  setClass(edx, CGameInput);                 // 0x404ca5: mov dword [edx], 0x4764a0
  edx.field_0x4 = s0;                     // 0x404cab..0x404cae: mov eax, [ebp+0x8]; mov [edx+0x4], eax
  return edx;                             // 0x404cb1: mov eax, edx
}

// vtable 0x4764a0
export class CGameInput {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_404cb7 — PseudoC-result/sub_404cb7.c; ghidra fcn.00404cb7.c; disasm 0x404cb7
    // vtable 0x4764a0 slot +0x10. Empty body; ecx not read; ret 4 (0x404cbb) → one stack slot (never read).
    // Vtable-slot target: takes ecx first (§7a Q1, decided 2026-10-12) although it is not read.
    /** Parses the next integer token and stores it as int16. */
    readInt16(out: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_404cc0 — PseudoC-result/sub_404cc0.c; ghidra fcn.00404cc0.c; disasm 0x404cc0
    // vtable 0x4764a0 slot +0x14. Empty body; ecx not read; ret 4 (0x404cc4) → one stack slot (never read).
    /** Parses the next long integer token and stores it as int32. */
    readInt32(out: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_404cc7 — PseudoC-result/sub_404cc7.c; ghidra fcn.00404cc7.c; disasm 0x404cc7
    // vtable 0x4764a0 slot +0x18. Empty body; ecx not read; ret 4 (0x404ccb) → one stack slot (never read).
    /** Parses the next integer token and stores it as int8. */
    readInt8(out: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_404cd0 — PseudoC-result/sub_404cd0.c; ghidra fcn.00404cd0.c; disasm 0x404cd0
    // vtable 0x4764a0 slot +0xc. Empty body; ecx not read; ret 4 (0x404cd4) → one stack slot (never read).
    /** Reads a length-prefixed (or line) string into the destination buffer. */
    readString(dest: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_404cd7 — PseudoC-result/sub_404cd7.c; ghidra fcn.00404cd7.c; disasm 0x404cd7
    // vtable 0x4764a0 slot +0x1c. Empty body; ecx not read; ret 4 (0x404cdb) → one stack slot (never read).
    /** Sets maximum string width used by readString (text input). */
    setMaxStringLength(maxLength: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_404ce0 — PseudoC-result/sub_404ce0.c; ghidra fcn.00404ce0.c; disasm 0x404ce0
    // vtable 0x4764a0 slot +0x8. No register/stack inputs (ecx not read), plain `ret` (0x404ce6).
    /** Starts a read pass (packet: receive into buffer; file: open and seek); 1 if data. */
    beginRead(): any {
      return 0;                               // 0x404ce3: xor eax, eax
    }

    // Port of sub_404ce7 — PseudoC-result/sub_404ce7.c; ghidra fcn.00404ce7.c; disasm 0x404ce7
    // vtable 0x4764a0 slot +0x4. Empty body; no register/stack inputs (ecx not read), plain `ret` (0x404ceb).
    /** Ends a read pass (file: consume newline, save position, close). */
    endRead(): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_404cf0 — PseudoC-result/sub_404cf0.c; ghidra fcn.00404cf0.c; disasm 0x404cf0
    // vtable 0x4764a0 slot +0x0. __thiscall: ecx = this (spilled @0x404cf4), plain `ret` (0x404d00).
    // The `push eax` @0x404cf3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Returns the world pointer (+0x4). */
    getWorld(): any {
      return this.field_0x4;                 // 0x404cf7..0x404cfa: mov eax, [ebp-0x4]; mov eax, [eax+0x4]
    }

    // Port of sub_405220 — PseudoC-result/sub_405220.c; ghidra fcn.00405220.c; disasm 0x405220
    // vtable 0x4764a0 slot +0x20. Empty body; no register/stack inputs (ecx not read), plain `ret` (0x405224).
    /** Logs the packet length and data for debugging. */
    dumpDebug(): any {
      return; // eax not set: original returns caller's stale eax
    }

    vt0(...args: any[]): any { return (this as any).getWorld(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).endRead(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).beginRead(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).readString(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).readInt16(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).readInt32(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).readInt8(...args); }   // call sites not yet resolved

    vt1c(...args: any[]): any { return (this as any).setMaxStringLength(...args); }   // call sites not yet resolved

    vt20(...args: any[]): any { return (this as any).dumpDebug(...args); }   // call sites not yet resolved
}
