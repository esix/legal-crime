// Pool8C_4a1978.js — element functions of the static array Pool8C[1000] at 0x4a1978 (0x8c each, no vtable),
// batch B_442432. Strict port of: sub_442432, sub_4427e7.
//
// _layouts.json lists Pool8C_4a1978 with size 0x8c and NO fields (_globals.md 0x4a1978, Q6: element layout out of
// scope). The only field touched here is +0x88, accessed as a full dword (mov dword ptr [eax+0x88], 0 /
// mov eax, dword ptr [eax+0x88]); it is named field_0x88 per _conventions.md §1 (spec gap reported).
// <imports>
// </imports>

// Pool8C_4a1978 has no vtable; its member functions are methods of this class. zeroInit(obj, 'Pool8C_4a1978') gives an object its prototype.
export class Pool8C_4a1978 {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_442432 — PseudoC-result/sub_442432.c; ghidra fcn.00442432.c (absent); disasm 0x442432
    // Element ctor: sub_442840 calls sub_46b8e8(0x4a1978, 0x8c, 0x3e8, sub_442432) (_globals.md line 2175).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442439: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x88; returns this. */
    initPoolEntry(): any {
        // 0x442436: mov [ebp-4], ecx ; 0x442439: mov eax, [ebp-4]
        // 0x44243c: mov dword ptr [eax+0x88], 0x0
        this.field_0x88 = 0;
        // 0x442449: ret — eax = this
        return this;
    }
}

// Port of sub_4427e7 — PseudoC-result/sub_4427e7.c; ghidra fcn.004427e7.c; disasm 0x4427e7
// Returns the dword at +0x88 (sub_4423c0 0x4423e3 loops i < 0x3e8 and picks the first element returning 0).
export function sub_4427e7(ecx: any) {
    // 0x4427ee: mov eax, [ebp-4] ; 0x4427f1: mov eax, dword ptr [eax+0x88]
    return ecx.field_0x88 | 0;
}
