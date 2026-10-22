// Pool80_4c3c58.js — element functions of the static array Pool80[1000] at 0x4c3c58 (0x80 each, no vtable),
// batch B_442432. Strict port of: sub_442930, sub_442a90.
//
// _layouts.json lists Pool80_4c3c58 with size 0x80 and NO fields (_globals.md 0x4c3c58, Q6: element layout out of
// scope). The only field touched here is +0x74, accessed as a full dword (mov dword ptr [eax+0x74], 0 /
// mov eax, dword ptr [eax+0x74]); it is named field_0x74 per _conventions.md §1 (spec gap reported).
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>

// Pool80_4c3c58 has no vtable; its member functions are methods of this class. zeroInit(obj, 'Pool80_4c3c58') gives an object its prototype.
export class Pool80_4c3c58 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_442930 — PseudoC-result/sub_442930.c; ghidra fcn.00442930.c (absent); disasm 0x442930
    // Element ctor: sub_442b26 calls sub_46b8e8(0x4c3c58, 0x80, 0x3e8, sub_442930) (_globals.md line 2177).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442937: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x74; returns this. */
    initPoolEntry(): any {
        // 0x442934: mov [ebp-4], ecx ; 0x442937: mov eax, [ebp-4]
        // 0x44293a: mov dword ptr [eax+0x74], 0x0
        this.nodeState = 0;
        // 0x442944: ret — eax = this
        return this;
    }

    // Port of sub_4429e0 — PseudoC-result/sub_4429e0.c; ghidra fcn.004429e0.c; disasm 0x4429e0
    // thiscall on Pool80, ret 4: if state +0x74 is 0, attach to Pool8C s0 and set state 1.
    /** If free, binds the entry to a Pool8C transfer object and sets state 1. */
    attachToTransfer(transfer: any): any {
      if ((this.nodeState | 0) === 0x0) {               // 0x4429e5..0x4429e9: cmp dword [edx+0x74], 0; jne 0x442a03
        this.session = transfer;                            // 0x4429eb..0x4429ee: mov eax, [ebp+8]; mov [edx+0x64], eax
        this.ackedTurn = -0x1;                          // 0x4429f1: mov byte [edx+0x78], -1
        this.sentOffset = 0x0;                           // 0x4429f5: mov dword [edx+0x68], 0
        this.nodeState = 0x1;                           // 0x4429fc: mov dword [edx+0x74], 1
      }
      return; // eax not set: original returns caller's stale eax (s0 when the branch ran)
    }

    // Port of sub_442a90 — PseudoC-result/sub_442a90.c; ghidra fcn.00442a90.c; disasm 0x442a90
    // Returns the dword at +0x74 (sub_4428f0 0x44290f loops i < 0x3e8 and picks the first element returning 0).
    /** Returns the entry state dword at +0x74 (0 = free). */
    getState(): any {
        // 0x442a97: mov eax, [ebp-4] ; 0x442a9a: mov eax, dword ptr [eax+0x74]
        return this.nodeState | 0;
    }
}

