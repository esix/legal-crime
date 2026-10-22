// Pool80_4c3c58.js — element functions of the static array Pool80[1000] at 0x4c3c58 (0x80 each, no vtable),
// batch B_442432. Strict port of: sub_442930, sub_442a90.
//
// _layouts.json lists Pool80_4c3c58 with size 0x80 and NO fields (_globals.md 0x4c3c58, Q6: element layout out of
// scope). The only field touched here is +0x74, accessed as a full dword (mov dword ptr [eax+0x74], 0 /
// mov eax, dword ptr [eax+0x74]); it is named field_0x74 per _conventions.md §1 (spec gap reported).
// <imports>
// </imports>

// Pool80_4c3c58 has no vtable; its member functions are methods of this class. zeroInit(obj, 'Pool80_4c3c58') gives an object its prototype.
export class Pool80_4c3c58 {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_442930 — PseudoC-result/sub_442930.c; ghidra fcn.00442930.c (absent); disasm 0x442930
    // Element ctor: sub_442b26 calls sub_46b8e8(0x4c3c58, 0x80, 0x3e8, sub_442930) (_globals.md line 2177).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442937: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x74; returns this. */
    initPoolEntry(): any {
        // 0x442934: mov [ebp-4], ecx ; 0x442937: mov eax, [ebp-4]
        // 0x44293a: mov dword ptr [eax+0x74], 0x0
        this.field_0x74 = 0;
        // 0x442944: ret — eax = this
        return this;
    }
}

// Port of sub_442a90 — PseudoC-result/sub_442a90.c; ghidra fcn.00442a90.c; disasm 0x442a90
// Returns the dword at +0x74 (sub_4428f0 0x44290f loops i < 0x3e8 and picks the first element returning 0).
export function sub_442a90(ecx: any) {
    // 0x442a97: mov eax, [ebp-4] ; 0x442a9a: mov eax, dword ptr [eax+0x74]
    return ecx.field_0x74 | 0;
}
