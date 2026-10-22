// free_448640.js — free function (no owning class per _owners_final.json), batch B_448640.
// Strict port of: sub_448640.
//
// Representations used in this file (_conventions.md §12):
//  - s1 is the byte grid the caller passes (sub_447870 @0x447887: `mov ecx, 0x4e3058; push ecx` → G.data_4e3058,
//    a Uint8Array, _globals.md 0x4e3058). sub_448640 writes the 17x17 window (row stride 0x11) at its start.
//  - The 16-bit registers ax/bx/cx/dx and the stack locals are JS numbers holding the sign-extended low word
//    (lo16s). Dword locals [ebp-N] that receive a full register (`mov dword [ebp-N], edx`) carry a stale upper
//    half in the original; every read-back uses only the low word (`mov eax,[ebp-N]` followed by a 16-bit use),
//    so only the low word is modelled.
//  - [ebp-0x74] (lo word var_74, hi word var_72) is the packed (x, y) slot pushed as one dword (§7a pack16).
// Helper (not an original function): one unrolled cell probe of sub_448640. Every probe in the original is
// the same 20-instruction sequence (first one: 0x4486c5..0x4486fa):
//   push dword [ebp-0x74]; mov ecx, esi; call sub_43bfb0; test eax, eax; je L0
//   push dword [ebp-0x74]; mov ecx, esi; call sub_43ab00; push eax; mov ecx, esi; mov eax,[ecx]; call [eax+0x4]
//   mov ecx, eax; mov eax,[eax]; call [eax+0x168]; test eax, eax; jne L1
//   L0: xor eax, eax; jmp L2;  L1: mov eax, 0x1;  L2:
// <imports>
// </imports>

export function cellTest_448640(world, xy) {
    if (world.isCellInMapBounds(xy) === 0) {            // call 0x43bfb0 (CWorld, ret 4); test eax, eax; je L0
        return 0;                                 // L0: xor eax, eax
    }
    const idx = world.getCellObjectId(xy);            // call 0x43ab00 (CWorld, ret 4)
    const cell = world.getObjectById(idx);   // push eax; mov ecx, esi; call [vt+0x4] (CWorld vt 0x48d2f0+0x4 = sub_43ab22)
    if (cell.isSeeThrough() !== 0) {         // mov ecx, eax; call [vt+0x168]; test eax, eax; jne L1
        return 1;                                 // L1: mov eax, 0x1
    }
    return 0;                                     // xor eax, eax
}

