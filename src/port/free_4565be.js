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
//   push dword [ebp-0x24]; mov ecx, esi; call sub_43ab00; push eax; mov ecx, esi; mov eax,[ecx]; call [eax+0x4]
//   mov ecx, eax; mov eax,[eax]; call [eax+0x168]; test eax, eax; jne L1
//   L0: xor eax, eax; jmp L2;  L1: mov eax, 0x1;  L2:
// <imports>
// </imports>

export function cellTest_4565be(world, xy) {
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

// Original: sub_456d98 at 0x456d98..0x456f8b
// cdecl (caller cleans: sub_447870 0x447902 add esp, 0x14). s0 = destination byte grid ([ebp+0x8]),
// s1 = 7x7 source grid ([ebp+0xc], G.data_4e3058 filled by sub_4565be). Both are byte buffers (row stride 7).
// The original keeps interior pointers in registers/locals (ecx/edx/ebx/esi/edi, [ebp-0x2c..-0x4]); each is
// a fixed offset into s0 or s1 and is written below as a direct index, with the pointer named in the comment:
//   [ebp-0x2c]=s0+0x10, edx/[ebp-0x14]=s0+0x17, ebx=s0+0x1e, esi=s0+0x11, edi=s0+0x1f, [ebp-0x28]=s0+0x12,
//   [ebp-0x24]=s0+0x19, [ebp-0x20]=s0+0x20, [ebp-0x1c]=s1+0x10, [ebp-0x18]=s1+0x12, [ebp-0x10]=s1+0x17,
//   [ebp-0xc]=s1+0x19, [ebp-0x8]=s1+0x1e, [ebp-0x4]=s1+0x20, (second) edx=s1+0x11, ecx=s1+0x1f.
// Returns eax = 0 (0x456f3e xor eax, eax).
/** Unrolled radius-3 visibility propagation from the probe grid into the 7x7 grid. */
export function spreadVisibilityRadius3(visGrid, probeGrid) {
    // 0x456d98: enter 0x2c, 0; push ebx/esi/edi
    let acc = 0, term = 0, term2 = 0;
    acc = 1;                                       // 0x456d9f: mov al, 0x1
    visGrid[0x10] = acc;                                // 0x456da1..0x456da7: ecx = s0+0x10; mov byte [ecx], al
    visGrid[0x17] = acc;                                // 0x456da9..0x456daf: edx = s0+0x17; mov byte [edx], al
    visGrid[0x1e] = acc;                                // 0x456db1..0x456db7: ebx = s0+0x1e; mov byte [ebx], al
    visGrid[0x11] = acc;                                // 0x456db9..0x456dbf: esi = s0+0x11; mov byte [esi], al
    visGrid[0x18] = acc;                                // 0x456dc1..0x456dc4: edi = s0; mov byte [edi+0x18], al
    visGrid[0x1f] = acc;                                // 0x456dc7..0x456dca: edi = s0+0x1f; mov byte [edi], al
    // 0x456dcc: [ebp-0x2c] = s0+0x10
    visGrid[0x12] = acc;                                // 0x456dcf..0x456dd5: ecx = s0+0x12; mov byte [ecx], al
    // 0x456dd7: [ebp-0x28] = s0+0x12
    visGrid[0x19] = acc;                                // 0x456dda..0x456de0: ecx = s0+0x19; mov byte [ecx], al
    // 0x456de2: [ebp-0x24] = s0+0x19
    visGrid[0x20] = acc;                                // 0x456de5..0x456deb: ecx = s0+0x20; mov byte [ecx], al
    acc = visGrid[0x10];                                // 0x456ded..0x456df0: mov eax, [ebp-0x2c]; mov al, byte [eax]
    // 0x456df2: [ebp-0x20] = s0+0x20
    acc = acc & probeGrid[0x10];                           // 0x456df5..0x456dfb: ecx = s1+0x10; and al, byte [ecx]
    // 0x456dfd: [ebp-0x1c] = s1+0x10
    visGrid[0x8] = acc;                                 // 0x456e00..0x456e03: mov byte [s0+0x8], al
    acc = visGrid[0x12];                                // 0x456e06..0x456e09: mov eax, [ebp-0x28]; mov al, byte [eax]
    acc = acc & probeGrid[0x12];                           // 0x456e0b..0x456e11: ecx = s1+0x12; and al, byte [ecx]
    // 0x456e13: [ebp-0x18] = s1+0x12
    visGrid[0xc] = acc;                                 // 0x456e16..0x456e19: mov byte [s0+0xc], al
    acc = visGrid[0x10];                                // 0x456e1c..0x456e1f: mov eax, [ebp-0x2c]; mov al, byte [eax]
    acc = acc & probeGrid[0x10];                           // 0x456e21..0x456e24: mov ecx, [ebp-0x1c]; and al, byte [ecx]
    term = visGrid[0x17];                                // 0x456e26: mov cl, byte [edx] (edx = s0+0x17)
    // 0x456e28: [ebp-0x14] = s0+0x17
    term = term & probeGrid[0x17];                           // 0x456e2b..0x456e31: edx = s1+0x17; and cl, byte [edx]
    acc = acc | term;                                 // 0x456e33: or al, cl
    visGrid[0xf] = acc;                                 // 0x456e35..0x456e38: mov byte [s0+0xf], al
    acc = visGrid[0x12];                                // 0x456e3b..0x456e3e: mov eax, [ebp-0x28]; mov al, byte [eax]
    acc = acc & probeGrid[0x12];                           // 0x456e40..0x456e43: mov ecx, [ebp-0x18]; and al, byte [ecx]
    term = visGrid[0x19];                                // 0x456e45..0x456e48: mov ecx, [ebp-0x24]; mov cl, byte [ecx]
    // 0x456e4a: [ebp-0x10] = s1+0x17
    term = term & probeGrid[0x19];                           // 0x456e4d..0x456e53: edx = s1+0x19; and cl, byte [edx]
    acc = acc | term;                                 // 0x456e55: or al, cl
    visGrid[0x13] = acc;                                // 0x456e57..0x456e5a: mov byte [s0+0x13], al
    acc = visGrid[0x17];                                // 0x456e5d..0x456e60: mov eax, [ebp-0x14]; mov al, byte [eax]
    acc = acc & probeGrid[0x17];                           // 0x456e62..0x456e65: mov ecx, [ebp-0x10]; and al, byte [ecx]
    visGrid[0x16] = acc;                                // 0x456e67..0x456e6a: ecx = s0; mov byte [ecx+0x16], al
    acc = visGrid[0x19];                                // 0x456e6d..0x456e70: mov eax, [ebp-0x24]; mov al, byte [eax]
    acc = acc & probeGrid[0x19];                           // 0x456e72: and al, byte [edx] (edx = s1+0x19)
    visGrid[0x1a] = acc;                                // 0x456e74: mov byte [ecx+0x1a], al
    acc = visGrid[0x17];                                // 0x456e77..0x456e7a: mov eax, [ebp-0x14]; mov al, byte [eax]
    acc = acc & probeGrid[0x17];                           // 0x456e7c..0x456e7f: mov ecx, [ebp-0x10]; and al, byte [ecx]
    term = visGrid[0x1e];                                // 0x456e81: mov cl, byte [ebx] (ebx = s0+0x1e)
    // 0x456e83: [ebp-0xc] = s1+0x19
    term = term & probeGrid[0x1e];                           // 0x456e86..0x456e8c: edx = s1+0x1e; and cl, byte [edx]
    acc = acc | term;                                 // 0x456e8e: or al, cl
    visGrid[0x1d] = acc;                                // 0x456e90..0x456e93: mov byte [s0+0x1d], al
    acc = visGrid[0x19];                                // 0x456e96..0x456e99: mov eax, [ebp-0x24]; mov al, byte [eax]
    acc = acc & probeGrid[0x19];                           // 0x456e9b..0x456e9e: mov ecx, [ebp-0xc]; and al, byte [ecx]
    term = visGrid[0x20];                                // 0x456ea0..0x456ea3: mov ecx, [ebp-0x20]; mov cl, byte [ecx]
    // 0x456ea5: [ebp-0x8] = s1+0x1e
    term = term & probeGrid[0x20];                           // 0x456ea8..0x456eae: edx = s1+0x20; and cl, byte [edx]
    acc = acc | term;                                 // 0x456eb0: or al, cl
    visGrid[0x21] = acc;                                // 0x456eb2..0x456eb5: mov byte [s0+0x21], al
    acc = visGrid[0x1e];                                // 0x456eb8: mov al, byte [ebx] (ebx = s0+0x1e)
    acc = acc & probeGrid[0x1e];                           // 0x456eba..0x456ebd: mov ecx, [ebp-0x8]; and al, byte [ecx]
    visGrid[0x24] = acc;                                // 0x456ebf..0x456ec2: ecx = s0; mov byte [ecx+0x24], al
    acc = visGrid[0x20];                                // 0x456ec5..0x456ec8: mov eax, [ebp-0x20]; mov al, byte [eax]
    acc = acc & probeGrid[0x20];                           // 0x456eca: and al, byte [edx] (edx = s1+0x20)
    visGrid[0x28] = acc;                                // 0x456ecc: mov byte [ecx+0x28], al
    acc = visGrid[0x10];                                // 0x456ecf..0x456ed2: mov eax, [ebp-0x2c]; mov al, byte [eax]
    acc = acc & probeGrid[0x10];                           // 0x456ed4..0x456ed7: mov ecx, [ebp-0x1c]; and al, byte [ecx]
    term = visGrid[0x11];                                // 0x456ed9: mov cl, byte [esi] (esi = s0+0x11)
    // 0x456edb: [ebp-0x4] = s1+0x20
    term = term & probeGrid[0x11];                           // 0x456ede..0x456ee4: edx = s1+0x11; and cl, byte [edx]
    acc = acc | term;                                 // 0x456ee6: or al, cl
    visGrid[0x9] = acc;                                 // 0x456ee8..0x456eeb: mov byte [s0+0x9], al
    acc = visGrid[0x1e];                                // 0x456eee: mov al, byte [ebx] (ebx = s0+0x1e)
    acc = acc & probeGrid[0x1e];                           // 0x456ef0..0x456ef3: mov ebx, [ebp-0x8]; and al, byte [ebx]
    term2 = visGrid[0x1f];                                // 0x456ef5: mov bl, byte [edi] (edi = s0+0x1f)
    term2 = term2 & probeGrid[0x1f];                           // 0x456ef7..0x456efd: ecx = s1+0x1f; and bl, byte [ecx]
    acc = acc | term2;                                 // 0x456eff: or al, bl
    visGrid[0x25] = acc;                                // 0x456f01..0x456f04: ebx = s0; mov byte [ebx+0x25], al
    acc = visGrid[0x11];                                // 0x456f07: mov al, byte [esi] (esi = s0+0x11)
    acc = acc & probeGrid[0x11];                           // 0x456f09: and al, byte [edx] (edx = s1+0x11)
    visGrid[0xa] = acc;                                 // 0x456f0b: mov byte [ebx+0xa], al
    acc = visGrid[0x1f];                                // 0x456f0e: mov al, byte [edi] (edi = s0+0x1f)
    acc = acc & probeGrid[0x1f];                           // 0x456f10: and al, byte [ecx] (ecx = s1+0x1f)
    visGrid[0x26] = acc;                                // 0x456f12: mov byte [ebx+0x26], al
    acc = visGrid[0x12];                                // 0x456f15..0x456f18: mov eax, [ebp-0x28]; mov al, byte [eax]
    acc = acc & probeGrid[0x12];                           // 0x456f1a..0x456f1d: mov ebx, [ebp-0x18]; and al, byte [ebx]
    term2 = visGrid[0x11];                                // 0x456f1f: mov bl, byte [esi] (esi = s0+0x11)
    term2 = term2 & probeGrid[0x11];                           // 0x456f21: and bl, byte [edx] (edx = s1+0x11)
    acc = acc | term2;                                 // 0x456f23: or al, bl
    visGrid[0xb] = acc;                                 // 0x456f25..0x456f28: edx = s0; mov byte [edx+0xb], al
    acc = visGrid[0x20];                                // 0x456f2b..0x456f2e: mov eax, [ebp-0x20]; mov al, byte [eax]
    acc = acc & probeGrid[0x20];                           // 0x456f30..0x456f33: mov ebx, [ebp-0x4]; and al, byte [ebx]
    term2 = visGrid[0x1f];                                // 0x456f35: mov bl, byte [edi] (edi = s0+0x1f)
    term2 = term2 & probeGrid[0x1f];                           // 0x456f37: and bl, byte [ecx] (ecx = s1+0x1f)
    acc = acc | term2;                                 // 0x456f39: or al, bl
    visGrid[0x27] = acc;                                // 0x456f3b: mov byte [edx+0x27], al
    const zero = 0;                                // 0x456f3e: xor eax, eax
    visGrid[0x0] = zero;                                // 0x456f40: mov byte [edx], al
    visGrid[0x6] = zero;                                // 0x456f42: mov byte [edx+0x6], al
    visGrid[0x7] = zero;                                // 0x456f45: mov byte [edx+0x7], al
    visGrid[0xd] = zero;                                // 0x456f48: mov byte [edx+0xd], al
    visGrid[0xe] = zero;                                // 0x456f4b: mov byte [edx+0xe], al
    visGrid[0x14] = zero;                               // 0x456f4e: mov byte [edx+0x14], al
    visGrid[0x15] = zero;                               // 0x456f51: mov byte [edx+0x15], al
    visGrid[0x1b] = zero;                               // 0x456f54: mov byte [edx+0x1b], al
    visGrid[0x1c] = zero;                               // 0x456f57: mov byte [edx+0x1c], al
    visGrid[0x22] = zero;                               // 0x456f5a: mov byte [edx+0x22], al
    visGrid[0x23] = zero;                               // 0x456f5d: mov byte [edx+0x23], al
    visGrid[0x29] = zero;                               // 0x456f60: mov byte [edx+0x29], al
    visGrid[0x2a] = zero;                               // 0x456f63: mov byte [edx+0x2a], al
    visGrid[0x30] = zero;                               // 0x456f66: mov byte [edx+0x30], al
    visGrid[0x1] = zero;                                // 0x456f69: mov byte [edx+0x1], al
    visGrid[0x2b] = zero;                               // 0x456f6c: mov byte [edx+0x2b], al
    visGrid[0x2] = zero;                                // 0x456f6f: mov byte [edx+0x2], al
    visGrid[0x2c] = zero;                               // 0x456f72: mov byte [edx+0x2c], al
    visGrid[0x3] = zero;                                // 0x456f75: mov byte [edx+0x3], al
    visGrid[0x2d] = zero;                               // 0x456f78: mov byte [edx+0x2d], al
    visGrid[0x4] = zero;                                // 0x456f7b: mov byte [edx+0x4], al
    visGrid[0x2e] = zero;                               // 0x456f7e: mov byte [edx+0x2e], al
    visGrid[0x5] = zero;                                // 0x456f81: mov byte [edx+0x5], al
    visGrid[0x2f] = zero;                               // 0x456f84: mov byte [edx+0x2f], al
    // 0x456f87: pop edi/esi/ebx; leave; ret
    return zero;
}
