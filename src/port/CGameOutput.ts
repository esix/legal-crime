// CGameOutput — vtable 0x47654c, base none, abstract (size 0x4) (UIObjectsSmall.md §17.1; _layouts.json "CGameOutput").
// Fields: +0x0 vtable only. All six vtable slots are empty stubs.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { setClass } from "./classes.ts";
// </imports>

// vtable 0x47654c
export class CGameOutput {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_405270 — PseudoC-result/sub_405270.c; ghidra fcn.00405270.c (absent); disasm 0x405270
    // vtable 0x47654c slot +0x14: empty, plain `ret`. No register/stack inputs; ecx (arg1) not read (Q1).
    /** Terminates the message, wraps it in a packet and sends it. */
    endWrite(): any {
        // 0x405273..0x405274: pop ebp; ret
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_405275 — PseudoC-result/sub_405275.c; ghidra fcn.00405275.c (absent); disasm 0x405275
    // vtable 0x47654c slot +0x8: empty, ret 4 (0x405279): one stack slot s0 = arg2, never read. ecx (arg1) not read (Q1).
    /** Writes an int8 value as a decimal text token. */
    writeInt8(value: any): any {
        // 0x405278..0x405279: pop ebp; ret 0x4
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_405280 — PseudoC-result/sub_405280.c; ghidra fcn.00405280.c (absent); disasm 0x405280
    // vtable 0x47654c slot +0xc: empty, ret 4 (0x405284): one stack slot s0 = arg2, never read. ecx (arg1) not read (Q1).
    /** Writes an int16 value as a decimal text token. */
    writeInt16(value: any): any {
        // 0x405283..0x405284: pop ebp; ret 0x4
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_405287 — PseudoC-result/sub_405287.c; ghidra fcn.00405287.c (absent); disasm 0x405287
    // vtable 0x47654c slot +0x10: empty, ret 4 (0x40528b): one stack slot s0 = arg2, never read. ecx (arg1) not read (Q1).
    /** Writes an int32 value as a decimal text token. */
    writeInt32(value: any): any {
        // 0x40528a..0x40528b: pop ebp; ret 0x4
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_405290 — PseudoC-result/sub_405290.c; ghidra fcn.00405290.c (absent); disasm 0x405290
    // vtable 0x47654c slot +0x4: empty, ret 4 (0x405294): one stack slot s0 = arg2, never read. ecx (arg1) not read (Q1).
    /** Writes a length-prefixed string at the cursor. */
    writeString(text: any): any {
        // 0x405293..0x405294: pop ebp; ret 0x4
        return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_4052b0 — PseudoC-result/sub_4052b0.c; ghidra fcn.004052b0.c (absent); disasm 0x4052b0
    // vtable 0x47654c slot +0x0: empty, plain `ret`. No register/stack inputs; ecx (arg1) not read (Q1).
    /** Resets the output buffer write cursor for a new message. */
    beginWrite(): any {
        // 0x4052b3..0x4052b4: pop ebp; ret
        return; // eax not set: original returns caller's stale eax
    }

    vt0(...args: any[]): any { return (this as any).beginWrite(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).writeString(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).writeInt8(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).writeInt16(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).writeInt32(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).endWrite(...args); }   // call sites not yet resolved
}

// Port of sub_405297 — PseudoC-result/sub_405297.c; ghidra fcn.00405297.c (absent); disasm 0x405297
// ctor (fastcall: ecx = this, spilled to [ebp-4]), plain `ret`. Stores the vtable; returns this
// (eax = [ebp-4] loaded @0x40529e, not overwritten before ret).
export function sub_405297(arg1: any) {
    const var_4 = arg1;                                 // 0x40529b: mov [ebp-4], ecx
    setClass(var_4, CGameOutput);                           // 0x40529e..0x4052a1: mov eax,[ebp-4]; mov dword [eax], 0x47654c
    return var_4;                                       // eax = this
}
