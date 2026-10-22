// free_4565be.js — free functions (no owning class per _owners_final.json), batch B_4565be.
// Strict port of: sub_4565be, sub_456d98.
//
// Representations used in this file:
//  - The byte grids are the buffers the caller passes. sub_447870 @0x4478ea: `mov ecx, 0x4e3058; push ecx`
//    → G.data_4e3058, a Uint8Array (_globals.md 0x4e3058, uint8[31*31] scratch grid). sub_4565be writes the
//    7x7 window (row stride 7, bytes 0x0..0x30) at its start; sub_456d98 combines it into the caller's grid
//    (sub_447870's arg2: G.data_4a0fa4 / G.data_4a14b4 / CCharacter field_0xe4 — byte buffers).
//  - The 16-bit registers ax/bx/dx and the stack locals are JS numbers holding the sign-extended low word
//    (lo16s). Dword locals [ebp-N] that receive a full register (`mov dword [ebp-N], edx`) carry a stale upper
//    half in the original; every read-back uses only the low word (`mov eax,[ebp-N]` followed by a 16-bit use),
//    so only the low word is modelled.
//  - [ebp-0x24] (lo word var_24, hi word var_22) is the packed (x, y) slot pushed as one dword (§7a pack16).
// Helper (not an original function): one unrolled cell probe of sub_4565be. Every probe in the original is
// the same 20-instruction sequence (first one: 0x4565fe..0x456633):
//   push dword [ebp-0x24]; mov ecx, esi; call sub_43bfb0; test eax, eax; je L0
//   mov ecx, eax; mov eax,[eax]; call [eax+0x168]; test eax, eax; jne L1
//   L0: xor eax, eax; jmp L2;  L1: mov eax, 0x1;  L2:
// <imports>
// </imports>

export function cellTest_4565be(world, xy) {
    if (world.isCellInMapBounds(xy) === 0) {            // call 0x43bfb0 (CWorld, ret 4); test eax, eax; je L0
        return 0;                                 // L0: xor eax, eax
    }
    const idx = world.getCellObjectId(xy);            // CWorld, ret 4
    const cell = world.getObjectById(idx);   // CWorld vt 0x48d2f0+0x4 = sub_43ab22
    if (cell.isSeeThrough() !== 0) {         // mov ecx, eax; call [vt+0x168]; test eax, eax; jne L1
        return 1;                                 // L1: mov eax, 0x1
    }
    return 0;
}

// Original: sub_456d98 at 0x456d98..0x456f8b
// cdecl (caller cleans: sub_447870 0x447902 add esp, 0x14). s0 = destination byte grid ([ebp+0x8]),
// s1 = 7x7 source grid ([ebp+0xc], G.data_4e3058 filled by sub_4565be). Both are byte buffers (row stride 7).
// The original keeps interior pointers in registers/locals (ecx/edx/ebx/esi/edi, [ebp-0x2c..-0x4]); each is
// a fixed offset into s0 or s1 and is written below as a direct index, with the pointer named in the comment:
// Returns eax = 0 (0x456f3e xor eax, eax).
/** Unrolled radius-3 visibility propagation from the probe grid into the 7x7 grid. */
export function spreadVisibilityRadius3(visGrid, probeGrid) {
    // enter 0x2c, 0
    let acc = 0, term = 0, term2 = 0;
    acc = 1;
    visGrid[0x10] = acc;
    visGrid[0x17] = acc;
    visGrid[0x1e] = acc;
    visGrid[0x11] = acc;
    visGrid[0x18] = acc;
    visGrid[0x1f] = acc;
    visGrid[0x12] = acc;
    visGrid[0x19] = acc;
    visGrid[0x20] = acc;
    acc = visGrid[0x10];
    acc = acc & probeGrid[0x10];
    visGrid[0x8] = acc;
    acc = visGrid[0x12];
    acc = acc & probeGrid[0x12];
    visGrid[0xc] = acc;
    acc = visGrid[0x10];
    acc = acc & probeGrid[0x10];
    term = visGrid[0x17];
    term = term & probeGrid[0x17];
    acc = acc | term;
    visGrid[0xf] = acc;
    acc = visGrid[0x12];
    acc = acc & probeGrid[0x12];
    term = visGrid[0x19];
    term = term & probeGrid[0x19];
    acc = acc | term;
    visGrid[0x13] = acc;
    acc = visGrid[0x17];
    acc = acc & probeGrid[0x17];
    visGrid[0x16] = acc;
    acc = visGrid[0x19];
    acc = acc & probeGrid[0x19];
    visGrid[0x1a] = acc;
    acc = visGrid[0x17];
    acc = acc & probeGrid[0x17];
    term = visGrid[0x1e];
    term = term & probeGrid[0x1e];
    acc = acc | term;
    visGrid[0x1d] = acc;
    acc = visGrid[0x19];
    acc = acc & probeGrid[0x19];
    term = visGrid[0x20];
    term = term & probeGrid[0x20];
    acc = acc | term;
    visGrid[0x21] = acc;
    acc = visGrid[0x1e];
    acc = acc & probeGrid[0x1e];
    visGrid[0x24] = acc;
    acc = visGrid[0x20];
    acc = acc & probeGrid[0x20];
    visGrid[0x28] = acc;
    acc = visGrid[0x10];
    acc = acc & probeGrid[0x10];
    term = visGrid[0x11];
    term = term & probeGrid[0x11];
    acc = acc | term;
    visGrid[0x9] = acc;
    acc = visGrid[0x1e];
    acc = acc & probeGrid[0x1e];
    term2 = visGrid[0x1f];
    term2 = term2 & probeGrid[0x1f];
    acc = acc | term2;
    visGrid[0x25] = acc;
    acc = visGrid[0x11];
    acc = acc & probeGrid[0x11];
    visGrid[0xa] = acc;
    acc = visGrid[0x1f];
    acc = acc & probeGrid[0x1f];
    visGrid[0x26] = acc;
    acc = visGrid[0x12];
    acc = acc & probeGrid[0x12];
    term2 = visGrid[0x11];
    term2 = term2 & probeGrid[0x11];
    acc = acc | term2;
    visGrid[0xb] = acc;
    acc = visGrid[0x20];
    acc = acc & probeGrid[0x20];
    term2 = visGrid[0x1f];
    term2 = term2 & probeGrid[0x1f];
    acc = acc | term2;
    visGrid[0x27] = acc;
    const zero = 0;
    visGrid[0x0] = zero;
    visGrid[0x6] = zero;
    visGrid[0x7] = zero;
    visGrid[0xd] = zero;
    visGrid[0xe] = zero;
    visGrid[0x14] = zero;
    visGrid[0x15] = zero;
    visGrid[0x1b] = zero;
    visGrid[0x1c] = zero;
    visGrid[0x22] = zero;
    visGrid[0x23] = zero;
    visGrid[0x29] = zero;
    visGrid[0x2a] = zero;
    visGrid[0x30] = zero;
    visGrid[0x1] = zero;
    visGrid[0x2b] = zero;
    visGrid[0x2] = zero;
    visGrid[0x2c] = zero;
    visGrid[0x3] = zero;
    visGrid[0x2d] = zero;
    visGrid[0x4] = zero;
    visGrid[0x2e] = zero;
    visGrid[0x5] = zero;
    visGrid[0x2f] = zero;
    // pop edi/esi/ebx
    return zero;
}
