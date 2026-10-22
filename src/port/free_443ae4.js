// free_443ae4.js — free functions (no owning class per _owners_final.json), batch B_443ae4.
// Strict port of: sub_443ae4, sub_443dc2, sub_4449f0, sub_444aa0, sub_444c20, sub_444c75, sub_444cf0,
// sub_445470, sub_4454a1, sub_445542, sub_445558, sub_4455f2.
//
// Representations used in this file (_conventions.md §12):
//  - CPacket (Network.md:491): the text body at +0x8 is the u8[256] array `field_0x8`; C `*(pkt + i + 8)` is
//    `pkt.field_0x8[i]` and the pointer `pkt + i + 8` is `pkt.field_0x8.subarray(i)` (§12b).
//  - `char*` out-buffers are typed arrays (Int8Array members of the caller, or local Uint8Array stack buffers).
//  - Scalar out-params (`push &local` / `push &obj->field`) are ref()/localRef() objects written with .set() (§4).
//  - CObjList444920 (CApp.md §8, X5): its CList is `field_0x0`; CList methods get `list.field_0x0`.
//  - The TCP server object of sub_445470/sub_4454a1/sub_445558 has no layout entry (spec gap): its fields are
//    accessed as field_0xNN at the byte offsets the instructions use (+0x0 socket, +0x4/+0x14 embedded CLists,
//    +0x24 int32, +0x28 int16).
//  - WSOCK32 import thunks are called by API name (sub_472c14 → Ordinal_WSOCK32_1 accept, sub_472c80 →
//    Ordinal_WSOCK32_3 closesocket), as in CCListCommunication_part1.js.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { i16, localRef, uge } from "../runtime/mem.js";
import { Beep, GetCurrentThread, Ordinal_WSOCK32_1, Ordinal_WSOCK32_3, SetThreadPriority } from "../runtime/win32.js";
import { sub_43e560 } from "./CApp_part6.js";
import { sub_414d80, sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670 } from "./CList.js";
import { sub_419080, sub_4190e0, sub_443fd0, sub_444860, sub_4448c0, sub_444d50, sub_444d70, sub_444d90 } from "./classes.ts";
import { sub_46a378, sub_46b340, sub_46c9dc, sub_46cd58 } from "./crt.js";
import { sub_408a92 } from "./free_407e51.js";
import { sub_433af0 } from "./free_42ff42.js";
import { sub_443550 } from "./free_4431c0.js";
import { sub_445613 } from "./free_445613.js";
// </imports>

// Port of sub_443ae4 — PseudoC-result/sub_443ae4.c; ghidra fcn.00443ae4.c; disasm 0x443ae4
// __thiscall (ecx = CPacket), 6 stack slots (ret 0x18). Parses a type-3 packet body
// "<x> <y> <n1> <str1> <n2> <str2> <a> <b>": skips two space-separated words, then
// s0 = atoi, s1 = atoi, s2 = n1 bytes copied + NUL, s3 = n2 bytes copied + NUL, s4 = atol, s5 = atol.
// Returns 1 on success, 0 on any parse failure.
// UNVERIFIED: indices are never bounded; the original can read past field_0x8[255] into +0x108 here.
// UNVERIFIED: s2/s3 copies are unbounded (decision X8: original can overflow the caller's buffers).
export function sub_443ae4(arg1, s0, s1, s2, s3, s4, s5) {
  const var_24 = arg1;                                  // 0x443aed: mov [ebp-0x24], ecx
  let esi = 1;                                          // 0x443af0: mov esi, 0x1
  let ebx = 0;                                          // 0x443af5: xor ebx, ebx
  let eax;
  let var_20;
  if (sub_443fd0(var_24) !== 0x3) {                     // 0x443af7..0x443b02: call sub_443fd0; cmp eax, 3; jne 0x443ce8
    return 0;                                           // 0x443ce8: xor eax, eax; ret 0x18
  }
  if (var_24.field_0x8[1] !== 0) {                      // 0x443b08..0x443b0e: cmp byte [ecx+0x9], bl; jne 0x443cf3
    eax = 1;                                            // 0x443cf3..0x443cf5: eax = ecx + 9 (index 1 of field_0x8)
    do {
      if (var_24.field_0x8[eax] === 0x20) {             // 0x443cf8..0x443cfb: cmp byte [eax], 0x20; jne 0x443cfe
        ebx = (ebx + 1) | 0;                            // 0x443cfd: inc ebx
      }
      eax = (eax + 1) | 0;                              // 0x443cfe: inc eax
      esi = (esi + 1) | 0;                              // 0x443cff: inc esi
      if (uge(ebx, 0x2)) {                              // 0x443d00..0x443d03: cmp ebx, 2; jae 0x443b14
        break;
      }
    } while (var_24.field_0x8[eax] !== 0);              // 0x443d09..0x443d0e: cmp byte [eax], 0; jne 0x443cf8; jmp 0x443b14
  }
  if (ebx !== 0x2) {                                    // 0x443b14..0x443b17: cmp ebx, 2; jne 0x443ce8
    return 0;
  }
  if (var_24.field_0x8[esi] === 0) {                    // 0x443b1d..0x443b25: cmp byte [ecx+esi+8], 0; je 0x443ce8
    return 0;
  }
  // ---- s0 = atoi ----
  const var_14 = var_24.field_0x8.subarray(esi);        // 0x443b2b..0x443b34: ecx = this+esi+8; push ecx; mov [ebp-0x14], ecx
  eax = sub_46c9dc(var_14);                             // 0x443b37: call sub_46c9dc (atoi); add esp, 4 @0x443b43
  s0.set(eax);                                          // 0x443b3c..0x443b3f: mov ecx, [ebp+0x8]; mov [ecx], eax
  ebx = 0;                                              // 0x443b41: xor ebx, ebx
  if (var_14[0] !== 0) {                                // 0x443b46..0x443b4b: cmp byte [ecx], bl; jne 0x443d13
    eax = esi;                                          // 0x443d13..0x443d18: eax = esi + this + 8
    do {
      if (var_24.field_0x8[eax] === 0x20) {             // 0x443d1b..0x443d1e: cmp byte [eax], 0x20; jne 0x443d21
        ebx = (ebx + 1) | 0;                            // 0x443d20: inc ebx
      }
      eax = (eax + 1) | 0;                              // 0x443d21: inc eax
      esi = (esi + 1) | 0;                              // 0x443d22: inc esi
      if (uge(ebx, 0x1)) {                              // 0x443d23..0x443d26: cmp ebx, 1; jae 0x443b51
        break;
      }
    } while (var_24.field_0x8[eax] !== 0);              // 0x443d2c..0x443d31: cmp byte [eax], 0; jne 0x443d1b; jmp 0x443b51
  }
  if (ebx !== 0x1) {                                    // 0x443b51..0x443b54: cmp ebx, 1; jne 0x443ce8
    return 0;
  }
  if (var_24.field_0x8[esi] === 0) {                    // 0x443b5a..0x443b62: cmp byte [ecx+esi+8], 0; je 0x443ce8
    return 0;
  }
  // ---- s1 = atoi ----
  const var_10 = var_24.field_0x8.subarray(esi);        // 0x443b68..0x443b71: ecx = this+esi+8; push ecx; mov [ebp-0x10], ecx
  eax = sub_46c9dc(var_10);                             // 0x443b74: call sub_46c9dc (atoi); add esp, 4 @0x443b80
  s1.set(eax);                                          // 0x443b79..0x443b7c: mov ecx, [ebp+0xc]; mov [ecx], eax
  ebx = 0;                                              // 0x443b7e: xor ebx, ebx
  if (var_10[0] !== 0) {                                // 0x443b83..0x443b88: cmp byte [ecx], bl; jne 0x443d36
    eax = esi;                                          // 0x443d36..0x443d3b: eax = esi + this + 8
    do {
      if (var_24.field_0x8[eax] === 0x20) {             // 0x443d3e..0x443d41: cmp byte [eax], 0x20; jne 0x443d44
        ebx = (ebx + 1) | 0;                            // 0x443d43: inc ebx
      }
      eax = (eax + 1) | 0;                              // 0x443d44: inc eax
      esi = (esi + 1) | 0;                              // 0x443d45: inc esi
      if (uge(ebx, 0x1)) {                              // 0x443d46..0x443d49: cmp ebx, 1; jae 0x443b8e
        break;
      }
    } while (var_24.field_0x8[eax] !== 0);              // 0x443d4f..0x443d54: cmp byte [eax], 0; jne 0x443d3e; jmp 0x443b8e
  }
  if (ebx !== 0x1) {                                    // 0x443b8e..0x443b91: cmp ebx, 1; jne 0x443ce8
    return 0;
  }
  if (var_24.field_0x8[esi] === 0) {                    // 0x443b97..0x443b9f: cmp byte [ecx+esi+8], 0; je 0x443ce8
    return 0;
  }
  // ---- n1 = atoi ----
  const var_c = var_24.field_0x8.subarray(esi);         // 0x443ba5..0x443bae: ecx = this+esi+8; push ecx; mov [ebp-0xc], ecx
  var_20 = sub_46c9dc(var_c);                           // 0x443bb1..0x443bb6: call sub_46c9dc (atoi); mov [ebp-0x20], eax
  ebx = 0;                                              // 0x443bb9: xor ebx, ebx
  if (var_c[0] !== 0) {                                 // 0x443bbe..0x443bc3: cmp byte [ecx], bl; jne 0x443d59
    eax = esi;                                          // 0x443d59..0x443d5e: eax = esi + this + 8
    do {
      if (var_24.field_0x8[eax] === 0x20) {             // 0x443d61..0x443d64: cmp byte [eax], 0x20; jne 0x443d67
        ebx = (ebx + 1) | 0;                            // 0x443d66: inc ebx
      }
      eax = (eax + 1) | 0;                              // 0x443d67: inc eax
      esi = (esi + 1) | 0;                              // 0x443d68: inc esi
      if (uge(ebx, 0x1)) {                              // 0x443d69..0x443d6c: cmp ebx, 1; jae 0x443bc9
        break;
      }
    } while (var_24.field_0x8[eax] !== 0);              // 0x443d72..0x443d77: cmp byte [eax], 0; jne 0x443d61; jmp 0x443bc9
  }
  if (ebx !== 0x1) {                                    // 0x443bc9..0x443bcc: cmp ebx, 1; jne 0x443ce8
    return 0;
  }
  if (var_24.field_0x8[esi] === 0) {                    // 0x443bd2..0x443bda: cmp byte [ecx+esi+8], 0; je 0x443ce8
    return 0;
  }
  // ---- s2 = n1 bytes ----
  ebx = 0;                                              // 0x443be0: xor ebx, ebx
  if (var_20 > ebx) {                                   // 0x443be2..0x443be5: cmp [ebp-0x20], ebx; jle 0x443c0b (signed)
    let edi = esi;                                      // 0x443be7..0x443bee: edi = this + esi + 8
    const var_1c = esi;                                 // 0x443bf1..0x443bf4: lea ecx, [eax+0x8]; mov [ebp-0x1c], ecx
    do {
      const cl = var_24.field_0x8[edi];                 // 0x443bf7: mov cl, byte [edi]
      const edx = (edi - var_1c) | 0;                   // 0x443bf9..0x443bfb: mov edx, edi; sub edx, [ebp-0x1c]
      s2[edx] = cl;                                     // 0x443bfe..0x443c01: mov eax, [ebp+0x10]; mov byte [edx+eax], cl
      edi = (edi + 1) | 0;                              // 0x443c04: inc edi
      ebx = (ebx + 1) | 0;                              // 0x443c05: inc ebx
    } while (ebx < var_20);                             // 0x443c06..0x443c09: cmp ebx, [ebp-0x20]; jl 0x443bf7
  }
  s2[ebx] = 0;                                          // 0x443c0b..0x443c0e: mov ecx, [ebp+0x10]; mov byte [ecx+ebx], 0
  esi = (esi + ((var_20 + 1) | 0)) | 0;                 // 0x443c12..0x443c16: ecx = [ebp-0x20] + 1; add esi, ecx
  // A negative n1 can move esi before the start of field_0x8 (into the CPacket header); a byte view cannot
  // represent that pointer (§12b).
  if (esi < 0) {
    throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
  }
  // ---- n2 = atoi ----
  const var_8 = var_24.field_0x8.subarray(esi);         // 0x443c18..0x443c21: ecx = this+esi+8; push ecx; mov [ebp-0x8], ecx
  var_20 = sub_46c9dc(var_8);                           // 0x443c24..0x443c29: call sub_46c9dc (atoi); mov [ebp-0x20], eax
  ebx = 0;                                              // 0x443c2c: xor ebx, ebx
  if (var_8[0] !== 0) {                                 // 0x443c31..0x443c36: cmp byte [ecx], bl; jne 0x443d7c
    eax = esi;                                          // 0x443d7c..0x443d81: eax = esi + this + 8
    do {
      if (var_24.field_0x8[eax] === 0x20) {             // 0x443d84..0x443d87: cmp byte [eax], 0x20; jne 0x443d8a
        ebx = (ebx + 1) | 0;                            // 0x443d89: inc ebx
      }
      eax = (eax + 1) | 0;                              // 0x443d8a: inc eax
      esi = (esi + 1) | 0;                              // 0x443d8b: inc esi
      if (uge(ebx, 0x1)) {                              // 0x443d8c..0x443d8f: cmp ebx, 1; jae 0x443c3c
        break;
      }
    } while (var_24.field_0x8[eax] !== 0);              // 0x443d95..0x443d9a: cmp byte [eax], 0; jne 0x443d84; jmp 0x443c3c
  }
  if (ebx !== 0x1) {                                    // 0x443c3c..0x443c3f: cmp ebx, 1; jne 0x443ce8
    return 0;
  }
  if (var_24.field_0x8[esi] === 0) {                    // 0x443c45..0x443c4d: cmp byte [ecx+esi+8], 0; je 0x443ce8
    return 0;
  }
  // ---- s3 = n2 bytes ----
  ebx = 0;                                              // 0x443c53: xor ebx, ebx
  if (var_20 > ebx) {                                   // 0x443c55..0x443c58: cmp [ebp-0x20], ebx; jle 0x443c7e (signed)
    let edi = esi;                                      // 0x443c5a..0x443c61: edi = this + esi + 8
    const var_18 = esi;                                 // 0x443c64..0x443c67: lea ecx, [eax+0x8]; mov [ebp-0x18], ecx
    do {
      const cl = var_24.field_0x8[edi];                 // 0x443c6a: mov cl, byte [edi]
      const edx = (edi - var_18) | 0;                   // 0x443c6c..0x443c6e: mov edx, edi; sub edx, [ebp-0x18]
      s3[edx] = cl;                                     // 0x443c71..0x443c74: mov eax, [ebp+0x14]; mov byte [edx+eax], cl
      edi = (edi + 1) | 0;                              // 0x443c77: inc edi
      ebx = (ebx + 1) | 0;                              // 0x443c78: inc ebx
    } while (ebx < var_20);                             // 0x443c79..0x443c7c: cmp ebx, [ebp-0x20]; jl 0x443c6a
  }
  s3[ebx] = 0;                                          // 0x443c7e..0x443c81: mov ecx, [ebp+0x14]; mov byte [ecx+ebx], 0
  esi = (esi + ((var_20 + 1) | 0)) | 0;                 // 0x443c85..0x443c89: ecx = [ebp-0x20] + 1; add esi, ecx
  // A negative n2 can move esi before the start of field_0x8 (into the CPacket header); a byte view cannot
  // represent that pointer (§12b).
  if (esi < 0) {
    throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
  }
  // ---- s4 = atol ----
  const var_4 = var_24.field_0x8.subarray(esi);         // 0x443c8b..0x443c94: ecx = this+esi+8; push ecx; mov [ebp-0x4], ecx
  eax = sub_46b340(var_4);                              // 0x443c97: call sub_46b340 (atol); add esp, 4 @0x443ca3
  s4.set(eax);                                          // 0x443c9c..0x443c9f: mov ecx, [ebp+0x18]; mov [ecx], eax
  ebx = 0;                                              // 0x443ca1: xor ebx, ebx
  if (var_4[0] !== 0) {                                 // 0x443ca6..0x443cab: cmp byte [ecx], bl; jne 0x443d9f
    eax = esi;                                          // 0x443d9f..0x443da4: eax = esi + this + 8
    do {
      if (var_24.field_0x8[eax] === 0x20) {             // 0x443da7..0x443daa: cmp byte [eax], 0x20; jne 0x443dad
        ebx = (ebx + 1) | 0;                            // 0x443dac: inc ebx
      }
      eax = (eax + 1) | 0;                              // 0x443dad: inc eax
      esi = (esi + 1) | 0;                              // 0x443dae: inc esi
      if (uge(ebx, 0x1)) {                              // 0x443daf..0x443db2: cmp ebx, 1; jae 0x443cb1
        break;
      }
    } while (var_24.field_0x8[eax] !== 0);              // 0x443db8..0x443dbd: cmp byte [eax], 0; jne 0x443da7; jmp 0x443cb1
  }
  if (ebx !== 0x1) {                                    // 0x443cb1..0x443cb8: mov ecx, 1; cmp ebx, ecx; jne 0x443ce8
    return 0;
  }
  if (var_24.field_0x8[esi] === 0) {                    // 0x443cba..0x443cc2: cmp byte [edx+esi+8], 0; je 0x443ce8
    return 0;
  }
  // ---- s5 = atol ----
  // 0x443cc4..0x443ccd: eax = this+esi+8; push eax; call sub_46b340 (atol); add esp, 4 @0x443cd7
  eax = sub_46b340(var_24.field_0x8.subarray(esi));
  s5.set(eax);                                          // 0x443cd2..0x443cd5: mov ecx, [ebp+0x1c]; mov [ecx], eax
  return 1;                                             // 0x443cda..0x443ce5: mov eax, 1; ret 0x18
}

// Port of sub_443dc2 — PseudoC-result/sub_443dc2.c; ghidra fcn.00443dc2.c; disasm 0x443dc2
// __thiscall (ecx = CPacket), 3 stack slots (ret 0xc): s0 = id (only the low word is compared), s1/s2 = char*.
// Parses a type-9 packet body "<x> <y> <n1> <str1> <n2> <str2> <id> <id> ...": skips two words, copies
// n1 bytes to s1 and n2 bytes to s2 (each NUL-terminated), then scans the remaining words and returns 1 if
// any word's atoi low word equals s0's low word, else 0.
// UNVERIFIED: indices are never bounded; the original can read past field_0x8[255] into +0x108 here.
// UNVERIFIED: s1/s2 copies are unbounded (decision X8: original can overflow the caller's buffers).
export function sub_443dc2(arg1, s0, s1, s2) {
  const edi = arg1;                                     // 0x443dcb: mov edi, ecx
  let ebx = 1;                                          // 0x443dcd: mov ebx, 0x1
  let esi = 0;                                          // 0x443dd2: xor esi, esi
  let eax;
  let var_1c;
  eax = sub_443fd0(edi);                                // 0x443dd4..0x443dd6: mov ecx, edi; call sub_443fd0
  if (eax !== 0x9) {                                    // 0x443ddb..0x443de2: mov ecx, 9; cmp eax, ecx; jne 0x443f48
    return 0;                                           // 0x443f48: xor eax, eax; ret 0xc
  }
  if (edi.field_0x8[1] !== 0) {                         // 0x443de8..0x443dec: cmp byte [edi+0x9], 0; jne 0x443f53
    eax = 1;                                            // 0x443f53: lea eax, [edi+0x9] (index 1 of field_0x8)
    do {
      if (edi.field_0x8[eax] === 0x20) {                // 0x443f56..0x443f59: cmp byte [eax], 0x20; jne 0x443f5c
        esi = (esi + 1) | 0;                            // 0x443f5b: inc esi
      }
      eax = (eax + 1) | 0;                              // 0x443f5c: inc eax
      ebx = (ebx + 1) | 0;                              // 0x443f5d: inc ebx
      if (uge(esi, 0x2)) {                              // 0x443f5e..0x443f61: cmp esi, 2; jae 0x443df2
        break;
      }
    } while (edi.field_0x8[eax] !== 0);                 // 0x443f67..0x443f6c: cmp byte [eax], 0; jne 0x443f56; jmp 0x443df2
  }
  if (esi !== 0x2) {                                    // 0x443df2..0x443df5: cmp esi, 2; jne 0x443f48
    return 0;
  }
  if (edi.field_0x8[ebx] === 0) {                       // 0x443dfb..0x443e00: cmp byte [edi+ebx+8], 0; je 0x443f48
    return 0;
  }
  // ---- n1 = atol ----
  const var_8 = edi.field_0x8.subarray(ebx);            // 0x443e06..0x443e0e: ecx = edi+ebx+8; push ecx; mov [ebp-0x8], ecx
  var_1c = sub_46b340(var_8);                           // 0x443e11..0x443e16: call sub_46b340 (atol); mov [ebp-0x1c], eax
  esi = 0;                                              // 0x443e19: xor esi, esi
  if (var_8[0] !== 0) {                                 // 0x443e1e..0x443e24: cmp byte [ecx], 0; jne 0x443f71
    eax = ebx;                                          // 0x443f71..0x443f75: eax = ebx + edi + 8
    do {
      if (edi.field_0x8[eax] === 0x20) {                // 0x443f78..0x443f7b: cmp byte [eax], 0x20; jne 0x443f7e
        esi = (esi + 1) | 0;                            // 0x443f7d: inc esi
      }
      eax = (eax + 1) | 0;                              // 0x443f7e: inc eax
      ebx = (ebx + 1) | 0;                              // 0x443f7f: inc ebx
      if (uge(esi, 0x1)) {                              // 0x443f80..0x443f83: cmp esi, 1; jae 0x443e2a
        break;
      }
    } while (edi.field_0x8[eax] !== 0);                 // 0x443f89..0x443f8e: cmp byte [eax], 0; jne 0x443f78; jmp 0x443e2a
  }
  if (esi !== 0x1) {                                    // 0x443e2a..0x443e2d: cmp esi, 1; jne 0x443f48
    return 0;
  }
  if (edi.field_0x8[ebx] === 0) {                       // 0x443e33..0x443e38: cmp byte [edi+ebx+8], 0; je 0x443f48
    return 0;
  }
  // ---- s1 = n1 bytes ----
  esi = 0;                                              // 0x443e3e: xor esi, esi
  if (var_1c > esi) {                                   // 0x443e40..0x443e43: cmp [ebp-0x1c], esi; jle 0x443e6e (signed)
    let var_18 = ebx;                                   // 0x443e45..0x443e4e: [ebp-0x18] = edi + ebx + 8
    const var_10 = ebx;                                 // 0x443e51..0x443e54: lea ecx, [eax+0x8]; mov [ebp-0x10], ecx
    do {
      const dl = edi.field_0x8[var_18];                 // 0x443e57..0x443e5a: mov ecx, [ebp-0x18]; mov dl, byte [ecx]
      const ecx = (var_18 - var_10) | 0;                // 0x443e5c: sub ecx, [ebp-0x10]
      s1[ecx] = dl;                                     // 0x443e5f..0x443e62: mov eax, [ebp+0xc]; mov byte [ecx+eax], dl
      var_18 = (var_18 + 1) | 0;                        // 0x443e65: inc dword [ebp-0x18]
      esi = (esi + 1) | 0;                              // 0x443e68: inc esi
    } while (esi < var_1c);                             // 0x443e69..0x443e6c: cmp esi, [ebp-0x1c]; jl 0x443e57
  }
  s1[esi] = 0;                                          // 0x443e6e..0x443e71: mov ecx, [ebp+0xc]; mov byte [ecx+esi], 0
  ebx = (ebx + ((var_1c + 1) | 0)) | 0;                 // 0x443e75..0x443e79: ecx = [ebp-0x1c] + 1; add ebx, ecx
  // A negative n1 can move ebx before the start of field_0x8 (into the CPacket header); a byte view cannot
  // represent that pointer (§12b).
  if (ebx < 0) {
    throw new Error('sub_443dc2: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
  }
  // ---- n2 = atol ----
  const var_4 = edi.field_0x8.subarray(ebx);            // 0x443e7b..0x443e83: ecx = edi+ebx+8; push ecx; mov [ebp-0x4], ecx
  var_1c = sub_46b340(var_4);                           // 0x443e86..0x443e8b: call sub_46b340 (atol); mov [ebp-0x1c], eax
  esi = 0;                                              // 0x443e8e: xor esi, esi
  if (var_4[0] !== 0) {                                 // 0x443e93..0x443e99: cmp byte [ecx], 0; jne 0x443f93
    eax = ebx;                                          // 0x443f93..0x443f97: eax = ebx + edi + 8
    do {
      if (edi.field_0x8[eax] === 0x20) {                // 0x443f9a..0x443f9d: cmp byte [eax], 0x20; jne 0x443fa0
        esi = (esi + 1) | 0;                            // 0x443f9f: inc esi
      }
      eax = (eax + 1) | 0;                              // 0x443fa0: inc eax
      ebx = (ebx + 1) | 0;                              // 0x443fa1: inc ebx
      if (uge(esi, 0x1)) {                              // 0x443fa2..0x443fa5: cmp esi, 1; jae 0x443e9f
        break;
      }
    } while (edi.field_0x8[eax] !== 0);                 // 0x443fab..0x443fb0: cmp byte [eax], 0; jne 0x443f9a; jmp 0x443e9f
  }
  if (esi !== 0x1) {                                    // 0x443e9f..0x443ea2: cmp esi, 1; jne 0x443f48
    return 0;
  }
  if (edi.field_0x8[ebx] === 0) {                       // 0x443ea8..0x443ead: cmp byte [edi+ebx+8], 0; je 0x443f48
    return 0;
  }
  // ---- s2 = n2 bytes ----
  esi = 0;                                              // 0x443eb3: xor esi, esi
  if (var_1c > esi) {                                   // 0x443eb5..0x443eb8: cmp [ebp-0x1c], esi; jle 0x443ee3 (signed)
    let var_14 = ebx;                                   // 0x443eba..0x443ec3: [ebp-0x14] = edi + ebx + 8
    const var_c = ebx;                                  // 0x443ec6..0x443ec9: lea ecx, [eax+0x8]; mov [ebp-0xc], ecx
    do {
      const dl = edi.field_0x8[var_14];                 // 0x443ecc..0x443ecf: mov ecx, [ebp-0x14]; mov dl, byte [ecx]
      const ecx = (var_14 - var_c) | 0;                 // 0x443ed1: sub ecx, [ebp-0xc]
      s2[ecx] = dl;                                     // 0x443ed4..0x443ed7: mov eax, [ebp+0x10]; mov byte [ecx+eax], dl
      var_14 = (var_14 + 1) | 0;                        // 0x443eda: inc dword [ebp-0x14]
      esi = (esi + 1) | 0;                              // 0x443edd: inc esi
    } while (esi < var_1c);                             // 0x443ede..0x443ee1: cmp esi, [ebp-0x1c]; jl 0x443ecc
  }
  s2[esi] = 0;                                          // 0x443ee3..0x443ee6: mov ecx, [ebp+0x10]; mov byte [ecx+esi], 0
  ebx = (ebx + ((esi + 1) | 0)) | 0;                    // 0x443eea..0x443eed: lea ecx, [esi+0x1]; add ebx, ecx (esi, not n2)
  if (edi.field_0x8[ebx] === 0) {                       // 0x443eef..0x443ef4: cmp byte [edi+ebx+8], 0; je 0x443f48
    return 0;
  }
  // 0x443ef6: lea esi, [edi+0x8] (esi = &field_0x8[0]; byte [esi+k] is field_0x8[k] below)
  // ---- scan the remaining words for s0 ----
  for (;;) {
    if (edi.field_0x8[ebx] === 0x20) {                  // 0x443ef9..0x443efe: cmp byte [edi+ebx+8], 0x20; jne 0x443f0b
      let ecx = ebx;                                    // 0x443f00..0x443f02: mov ecx, ebx; add ecx, esi
      do {
        ecx = (ecx + 1) | 0;                            // 0x443f04: inc ecx
        ebx = (ebx + 1) | 0;                            // 0x443f05: inc ebx
      } while (edi.field_0x8[ecx] === 0x20);            // 0x443f06..0x443f09: cmp byte [ecx], 0x20; je 0x443f04
    }
    if (edi.field_0x8[ebx] === 0) {                     // 0x443f0b..0x443f15: ecx = edi+ebx+8; cmp byte [ecx], 0; je 0x443f48
      return 0;
    }
    // 0x443f17..0x443f1d: push ecx; call sub_46c9dc (atoi); add esp, 4
    eax = sub_46c9dc(edi.field_0x8.subarray(ebx));
    if ((eax & 0xffff) === (s0 & 0xffff)) {             // 0x443f20..0x443f24: cmp ax, word [ebp+0x8]; jne 0x443f34
      return 1;                                         // 0x443f26..0x443f31: mov eax, 1; ret 0xc
    }
    const cl = edi.field_0x8[ebx];                      // 0x443f34: mov cl, byte [edi+ebx+8]
    if (cl !== 0) {                                     // 0x443f38..0x443f3a: test cl, cl; je 0x443f41
      if (cl !== 0x20) {                                // 0x443f3c..0x443f3f: cmp cl, 0x20; jne 0x443fb5
        let ecx = ebx;                                  // 0x443fb5..0x443fb7: mov ecx, ebx; add ecx, esi
        for (;;) {
          ecx = (ecx + 1) | 0;                          // 0x443fb9: inc ecx
          ebx = (ebx + 1) | 0;                          // 0x443fba: inc ebx
          const dl = edi.field_0x8[ecx];                // 0x443fbb: mov dl, byte [ecx]
          if (dl === 0) {                               // 0x443fbd..0x443fbf: test dl, dl; je 0x443f41
            break;
          }
          if (dl === 0x20) {                            // 0x443fc5..0x443fc8: cmp dl, 0x20; je 0x443f41
            break;
          }
        }                                               // 0x443fce: jmp 0x443fb9
      }
    }
    if (edi.field_0x8[ebx] === 0) {                     // 0x443f41..0x443f46: cmp byte [edi+ebx+8], 0; jne 0x443ef9
      return 0;                                         // 0x443f48: xor eax, eax; ret 0xc
    }
  }
}

// Port of sub_4449f0 — PseudoC-result/sub_4449f0.c; ghidra fcn.004449f0.c; disasm 0x4449f0
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x418489, 0x42590f.
// __fastcall (ecx = CObjList444920), plain ret. Pops the first item (CList mode 4 + sub_41f670) and deletes it.
// Returns the eax of the last call made.
export function sub_4449f0(arg1) {
  const var_4 = arg1;                                   // 0x4449f5: mov [ebp-0x4], ecx
  let eax = sub_41f3c2(var_4.field_0x0, 0x4);           // 0x4449f8..0x4449fd: push 4; mov ecx, [ebp-4]; call sub_41f3c2
  const ebx = eax;                                      // 0x444a02: mov ebx, eax
  if (ebx !== 0) {                                      // 0x444a04..0x444a06: test ebx, ebx; je 0x444a1c
    eax = sub_41f670(var_4.field_0x0);                  // 0x444a08..0x444a0b: mov ecx, [ebp-4]; call sub_41f670
    if (ebx !== 0) {                                    // 0x444a10..0x444a12: test ebx, ebx; je 0x444a1c
      eax = ebx.vt0(0x1);                  // 0x444a14..0x444a1a: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
    }
  }
  return eax;                                           // 0x444a1c..0x444a20: ret
}

// Port of sub_444aa0 — PseudoC-result/sub_444aa0.c; ghidra fcn.00444aa0.c; disasm 0x444aa0
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x418845 (+0xfc), 0x4262d0 (+0x480).
// __thiscall (ecx = CObjList444920), 1 stack slot (ret 4): s0 = CPacket (ownership passes to this function).
// For a type-7 packet, parses it with sub_443550 and requires id >= 1; then walks the list: a type-7 packet
// whose id matches an item removes and deletes that item; other packets are offered to each item
// (sub_4448c0) and consumed when one accepts. If nothing consumed it, a new CRefItem_48d8c4 is built from the
// packet and appended (with a sound/beep when the list was non-empty). The packet is deleted when not kept.
// Returns the eax of the last call made on the exit path taken.
export function sub_444aa0(arg1, s0) {
  const edi = arg1;                                     // 0x444aa9: mov edi, ecx
  let esi = s0;                                         // 0x444aab: mov esi, [ebp+0x8]
  // Stack locals passed to sub_443550: [ebp-0x70] char buffer up to [ebp-0x54] (0x1c bytes),
  // [ebp-0x54] char buffer up to [ebp-0x2] (0x52 bytes), [ebp-0x2] int16 out-param.
  const var_70 = new Uint8Array(0x1c);                  // raw stack buffer (§12b)
  const var_54 = new Uint8Array(0x52);                  // raw stack buffer (§12b)
  // UNVERIFIED: [ebp-0x2] is never written in the original. sub_443550 overwrites its own third argument slot
  // with 0 (@0x44367b) and stores its trailing atoi result through that NULL pointer (@0x4436ab), so the
  // address pushed at 0x444aba is never used. Both reads of the word (cmp @0x444ad5 and cmp ax @0x444b49)
  // see stack garbage. It is kept as 0 here, so every type-7 packet takes the jl at 0x444ada to 0x444b64
  // and is deleted.
  const var_2 = localRef(0);
  let eax;
  let ebx;
  b64: {
    eax = sub_443fd0(esi);                              // 0x444aae..0x444ab0: mov ecx, esi; call sub_443fd0
    if (eax === 0x7) {                                  // 0x444ab5..0x444ab8: cmp eax, 7; jne 0x444ae0
      // 0x444aba..0x444ac8: push &[ebp-0x2]; push &[ebp-0x54]; push &[ebp-0x70]; mov ecx, esi; call sub_443550
      eax = sub_443550(esi, var_70, var_54, var_2);
      if (eax === 0) {                                  // 0x444acd..0x444acf: test eax, eax; je 0x444b64
        break b64;
      }
      if (i16(var_2.get()) < 0x1) {                     // 0x444ad5..0x444ada: cmp word [ebp-0x2], 1; jl 0x444b64
        break b64;
      }
    }
    eax = sub_41f3c2(edi.field_0x0, 0x4);               // 0x444ae0..0x444ae4: push 4; mov ecx, edi; call sub_41f3c2
    ebx = eax;                                          // 0x444ae9: mov ebx, eax
    for (;;) {
      if (ebx === 0) {                                  // 0x444aeb..0x444aed: test ebx, ebx; jne 0x444b32
        // 0x444aef
        if (esi === 0) {                                // 0x444aef..0x444af1: test esi, esi; je 0x444b29
          return eax;                                   // 0x444b29..0x444b2f: ret 4
        }
        eax = sub_443fd0(esi);                          // 0x444af3..0x444af5: mov ecx, esi; call sub_443fd0
        if (eax === 0x7) {                              // 0x444afa..0x444afd: cmp eax, 7; je 0x444b64
          break b64;
        }
        // 0x444aff..0x444b06: push 0x64; call sub_46a378 (operator new); add esp, 4
        eax = sub_46a378(0x64);
        zeroInit(eax, 'CRefItem_48d8c4');               // decision X2: new memory is zero-filled
        ebx = eax;                                      // 0x444b09: mov ebx, eax
        if (ebx !== 0) {                                // 0x444b0b..0x444b0d: test ebx, ebx; je 0x444b19
          eax = sub_444860(ebx, esi);                   // 0x444b0f..0x444b12: push esi; mov ecx, ebx; call sub_444860
          ebx = eax;                                    // 0x444b17: mov ebx, eax
        }
        if (ebx === 0) {                                // 0x444b19..0x444b1b: test ebx, ebx; jne 0x444b79
          if (esi !== 0) {                              // 0x444b1d..0x444b1f: test esi, esi; je 0x444b29
            eax = esi.vt0(0x1);            // 0x444b21..0x444b27: push 1; mov ecx, esi; call [[esi]] (deleting dtor)
          }
          return eax;                                   // 0x444b29..0x444b2f: ret 4
        }
        // 0x444b79
        eax = sub_414d80(edi.field_0x0);                // 0x444b79..0x444b7b: mov ecx, edi; call sub_414d80
        if (i16(eax) > 0) {                             // 0x444b80..0x444b85: xor ecx, ecx; cmp ax, cx; jle 0x444bb4
          eax = sub_43e560(G.data_477994);              // 0x444b87..0x444b8d: mov ecx, [0x477994]; call sub_43e560
          if (eax !== 0) {                              // 0x444b92..0x444b94: test eax, eax; je 0x444ba4
            sub_408a92(0x17, 0x0);                      // 0x444b96..0x444b9f: push 0; push 0x17; call sub_408a92; add esp, 8
            // eax not set by sub_408a92 (returns "none"): eax stays sub_43e560's result here.
          } else {
            eax = Beep(0x5dc, 0xfa);                    // 0x444ba4..0x444bae: push 0xfa; push 0x5dc; call [0x401edc] (Beep)
          }
        }
        // 0x444bb4..0x444bb9: push ebx; push 8; mov ecx, edi; call sub_41f3e0
        eax = sub_41f3e0(edi.field_0x0, 0x8, ebx);
        if ((eax & 0xffff) === 0x1) {                   // 0x444bbe..0x444bc2: cmp ax, 1; je 0x444b29
          return eax;
        }
        if (ebx === 0) {                                // 0x444bc8..0x444bca: test ebx, ebx; je 0x444b29
          return eax;
        }
        eax = ebx.vt0(0x1);                // 0x444bd0..0x444bd6: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
        return eax;                                     // 0x444bd8: jmp 0x444b29
      }
      // 0x444b32
      eax = sub_443fd0(esi);                            // 0x444b32..0x444b34: mov ecx, esi; call sub_443fd0
      if (eax !== 0x7) {                                // 0x444b39..0x444b3c: cmp eax, 7; jne 0x444c05
        eax = sub_4448c0(ebx, esi);                     // 0x444c05..0x444c08: push esi; mov ecx, ebx; call sub_4448c0
        if (eax !== 0) {                                // 0x444c0d..0x444c0f: test eax, eax; je 0x444b53
          esi = 0;                                      // 0x444c15: xor esi, esi
          ebx = 0;                                      // 0x444c17: xor ebx, ebx
          continue;                                     // 0x444c19: jmp 0x444b5e (test ebx, ebx → 0x444aef)
        }
      } else {
        eax = sub_419080(ebx);                          // 0x444b42..0x444b44: mov ecx, ebx; call sub_419080
        if ((eax & 0xffff) === (var_2.get() & 0xffff)) { // 0x444b49..0x444b4d: cmp ax, word [ebp-0x2]; je 0x444bdd
          eax = sub_41f670(edi.field_0x0);              // 0x444bdd..0x444bdf: mov ecx, edi; call sub_41f670
          if (ebx !== 0) {                              // 0x444be4..0x444be6: test ebx, ebx; je 0x444bf0
            eax = ebx.vt0(0x1);            // 0x444be8..0x444bee: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
          }
          if (esi !== 0) {                              // 0x444bf0..0x444bf2: test esi, esi; je 0x444bfc
            eax = esi.vt0(0x1);            // 0x444bf4..0x444bfa: push 1; mov ecx, esi; call [[esi]] (deleting dtor)
          }
          return eax;                                   // 0x444bfc..0x444c02: ret 4
        }
      }
      // 0x444b53
      eax = sub_41f3c2(edi.field_0x0, 0x5);             // 0x444b53..0x444b57: push 5; mov ecx, edi; call sub_41f3c2
      ebx = eax;                                        // 0x444b5c: mov ebx, eax
    }                                                   // 0x444b5e..0x444b62: test ebx, ebx; jne 0x444b32; jmp 0x444aef
  }
  // 0x444b64
  if (esi !== 0) {                                      // 0x444b64..0x444b66: test esi, esi; je 0x444b70
    eax = esi.vt0(0x1);                    // 0x444b68..0x444b6e: push 1; mov ecx, esi; call [[esi]] (deleting dtor)
  }
  return eax;                                           // 0x444b70..0x444b76: ret 4
}

// Port of sub_444c20 — PseudoC-result/sub_444c20.c; ghidra fcn.00444c20.c; disasm 0x444c20
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x424c9b (+0x480).
// __fastcall (ecx = CObjList444920), plain ret. Returns 0 if the list count (low word, signed) is < 1;
// otherwise 1 if every item's sub_4190e0 low word is nonzero, else 0.
export function sub_444c20(arg1) {
  const esi = arg1;                                     // 0x444c26: mov esi, ecx
  let edi = 1;                                          // 0x444c28: mov edi, 0x1
  let eax = sub_414d80(esi.field_0x0);                  // 0x444c2d..0x444c2f: mov ecx, esi; call sub_414d80
  if (i16(eax) < i16(edi)) {                            // 0x444c34..0x444c37: cmp ax, di; jge 0x444c40 (signed)
    return 0;                                           // 0x444c39..0x444c3f: xor eax, eax; ret
  }
  eax = sub_41f3c2(esi.field_0x0, 0x4);                 // 0x444c40..0x444c44: push 4; mov ecx, esi; call sub_41f3c2
  let ebx = eax;                                        // 0x444c49: mov ebx, eax
  while (ebx !== 0) {                                   // 0x444c4b..0x444c4d: test ebx, ebx; jne 0x444c56
    eax = sub_4190e0(ebx);                              // 0x444c56..0x444c58: mov ecx, ebx; call sub_4190e0
    if ((eax & 0xffff) === 0) {                         // 0x444c5d..0x444c60: test ax, ax; jne 0x444c64
      edi = 0;                                          // 0x444c62: xor edi, edi
    }
    eax = sub_41f3c2(esi.field_0x0, 0x5);               // 0x444c64..0x444c68: push 5; mov ecx, esi; call sub_41f3c2
    ebx = eax;                                          // 0x444c6d: mov ebx, eax
  }                                                     // 0x444c6f..0x444c73: test ebx, ebx; jne 0x444c56; jmp 0x444c4f
  return edi;                                           // 0x444c4f..0x444c55: mov eax, edi; ret
}

// Port of sub_444c75 — PseudoC-result/sub_444c75.c; ghidra fcn.00444c75.c; disasm 0x444c75
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x418ed8 (+0xfc), 0x426481 (+0x480).
// __fastcall (ecx = CObjList444920), plain ret. Removes and deletes every item whose sub_444d50 returns 0
// (restarting from the first item after each removal), then calls sub_444d70 on every remaining item.
// Returns the final sub_41f3c2 result (0).
export function sub_444c75(arg1) {
  const esi = arg1;                                     // 0x444c7a: mov esi, ecx
  let eax = sub_41f3c2(esi.field_0x0, 0x4);             // 0x444c7c..0x444c80: push 4; mov ecx, esi; call sub_41f3c2
  let ebx = eax;                                        // 0x444c85: mov ebx, eax
  for (;;) {
    if (ebx === 0) {                                    // 0x444c87..0x444c89 / 0x444cea..0x444cee: test ebx, ebx
      // 0x444c8b
      eax = sub_41f3c2(esi.field_0x0, 0x4);             // 0x444c8b..0x444c8f: push 4; mov ecx, esi; call sub_41f3c2
      ebx = eax;                                        // 0x444c94: mov ebx, eax
      if (ebx !== 0) {                                  // 0x444c96..0x444c98: test ebx, ebx; je 0x444cb0
        do {
          sub_444d70(ebx);                              // 0x444c9a..0x444c9c: mov ecx, ebx; call sub_444d70
          eax = sub_41f3c2(esi.field_0x0, 0x5);         // 0x444ca1..0x444ca5: push 5; mov ecx, esi; call sub_41f3c2
          ebx = eax;                                    // 0x444caa: mov ebx, eax
        } while (ebx !== 0);                            // 0x444cac..0x444cae: test ebx, ebx; jne 0x444c9a
      }
      return eax;                                       // 0x444cb0..0x444cb3: ret
    }
    // 0x444cb4
    eax = sub_444d50(ebx);                              // 0x444cb4..0x444cb6: mov ecx, ebx; call sub_444d50
    if (eax === 0) {                                    // 0x444cbb..0x444cbd: test eax, eax; jne 0x444cdf
      sub_41f670(esi.field_0x0);                        // 0x444cbf..0x444cc1: mov ecx, esi; call sub_41f670
      if (ebx !== 0) {                                  // 0x444cc6..0x444cc8: test ebx, ebx; je 0x444cd2
        ebx.vt0(0x1);                      // 0x444cca..0x444cd0: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
      }
      eax = sub_41f3c2(esi.field_0x0, 0x4);             // 0x444cd2..0x444cd6: push 4; mov ecx, esi; call sub_41f3c2
      ebx = eax;                                        // 0x444cdb: mov ebx, eax; jmp 0x444cea
    } else {
      eax = sub_41f3c2(esi.field_0x0, 0x5);             // 0x444cdf..0x444ce3: push 5; mov ecx, esi; call sub_41f3c2
      ebx = eax;                                        // 0x444ce8: mov ebx, eax
    }
  }                                                     // 0x444cea..0x444cee: test ebx, ebx; jne 0x444cb4; jmp 0x444c8b
}

// Port of sub_444cf0 — PseudoC-result/sub_444cf0.c; ghidra fcn.00444cf0.c; disasm 0x444cf0
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x41e38e, 0x41e459, 0x41e546, 0x41e57c (sub_41f0e0 / sub_41f160 results).
// __fastcall (ecx = CObjList444920), plain ret. Pops the first item (not deleted) and returns it (0 if empty).
export function sub_444cf0(arg1) {
  const var_4 = arg1;                                   // 0x444cf5: mov [ebp-0x4], ecx
  const ebx = sub_41f3c2(var_4.field_0x0, 0x4);         // 0x444cf8..0x444d02: push 4; mov ecx, [ebp-4]; call sub_41f3c2; mov ebx, eax
  sub_41f670(var_4.field_0x0);                          // 0x444d04..0x444d07: mov ecx, [ebp-4]; call sub_41f670
  return ebx;                                           // 0x444d0c..0x444d12: mov eax, ebx; ret
}

// Port of sub_445470 — PseudoC-result/sub_445470.c; ghidra fcn.00445470.c; disasm 0x445470
// Ctor of the TCP server object (no direct caller; ecx per _abi.md Q10). __fastcall, plain ret. Returns this.
export function sub_445470(arg1) {
  const ebx = arg1;                                     // 0x445474: mov ebx, ecx
  sub_41f2b0(ebx.field_0x4);                            // 0x445476..0x445479: lea ecx, [ebx+0x4]; call sub_41f2b0 (CList init)
  sub_41f2b0(ebx.field_0x14);                           // 0x44547e..0x445481: lea ecx, [ebx+0x14]; call sub_41f2b0 (CList init)
  ebx.field_0x0 = -1;                                   // 0x445486: mov dword [ebx], 0xffffffff
  ebx.field_0x24 = 0;                                   // 0x44548c..0x44548e: xor eax, eax; mov [ebx+0x24], eax
  G.data_48d8cc = 0;                                    // 0x445491: mov [0x48d8cc], eax
  ebx.field_0x28 = 0x1;                                 // 0x445496: mov word [ebx+0x28], 0x1
  return ebx;                                           // 0x44549c..0x4454a0: mov eax, ebx; ret
}

// Port of sub_4454a1 — PseudoC-result/sub_4454a1.c; ghidra fcn.004454a1.c; disasm 0x4454a1
// Dtor of the TCP server object (no direct caller; ecx per _abi.md Q10). __fastcall, plain ret.
// Pops and deletes every item of the CLists at +0x4 and +0x14, closes the socket at +0x0 if not -1,
// then destroys both CLists.
export function sub_4454a1(arg1) {
  const edi = arg1;                                     // 0x4454aa: mov edi, ecx
  let esi;
  const var_8 = edi.field_0x4;                          // 0x4454ac..0x4454b1: lea ecx, [edi+0x4]; mov [ebp-0x8], ecx
  let ebx = sub_41f3c2(var_8, 0x4);                     // 0x4454ac / 0x4454b4..0x4454b9: push 4; call sub_41f3c2; mov ebx, eax
  if (ebx !== 0) {                                      // 0x4454bb..0x4454bd: test ebx, ebx; je 0x4454e4
    esi = var_8;                                        // 0x4454bf: mov esi, [ebp-0x8]
    do {
      sub_41f670(esi);                                  // 0x4454c2..0x4454c4: mov ecx, esi; call sub_41f670
      if (ebx !== 0) {                                  // 0x4454c9..0x4454cb: test ebx, ebx; je 0x4454d5
        ebx.vt0(0x1);                      // 0x4454cd..0x4454d3: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
      }
      ebx = sub_41f3c2(esi, 0x4);                       // 0x4454d5..0x4454de: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
    } while (ebx !== 0);                                // 0x4454e0..0x4454e2: test ebx, ebx; jne 0x4454c2
  }
  const var_4 = edi.field_0x14;                         // 0x4454e4..0x4454e9: lea ecx, [edi+0x14]; mov [ebp-0x4], ecx
  ebx = sub_41f3c2(var_4, 0x4);                         // 0x4454e4 / 0x4454ec..0x4454f1: push 4; call sub_41f3c2; mov ebx, eax
  if (ebx !== 0) {                                      // 0x4454f3..0x4454f5: test ebx, ebx; jne 0x44551b
    esi = var_4;                                        // 0x44551b: mov esi, [ebp-0x4]
    do {
      sub_41f670(esi);                                  // 0x44551e..0x445520: mov ecx, esi; call sub_41f670
      if (ebx !== 0) {                                  // 0x445525..0x445527: test ebx, ebx; je 0x445531
        ebx.vt0(0x1);                      // 0x445529..0x44552f: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
      }
      ebx = sub_41f3c2(esi, 0x4);                       // 0x445531..0x44553a: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
    } while (ebx !== 0);                                // 0x44553c..0x445540: test ebx, ebx; jne 0x44551e; jmp 0x4454f7
  }
  const eax = edi.field_0x0;                            // 0x4454f7: mov eax, [edi]
  if ((eax | 0) !== -1) {                               // 0x4454f9..0x4454fc: cmp eax, -1; je 0x445504
    Ordinal_WSOCK32_3(eax);                             // 0x4454fe..0x4454ff: push eax; call sub_472c80 (thunk → WSOCK32 #3 closesocket)
  }
  sub_41f2c7(edi.field_0x14);                           // 0x445504..0x445507: lea ecx, [edi+0x14]; call sub_41f2c7
  sub_41f2c7(edi.field_0x4);                            // 0x44550c..0x44550f: lea ecx, [edi+0x4]; call sub_41f2c7
  return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
}

// Port of sub_445542 — PseudoC-result/sub_445542.c; ghidra fcn.00445542.c; disasm 0x445542
// __fastcall (ecx = TCP server object), plain ret. Pre-increments the int16 at +0x28 and returns it in ax.
// UNVERIFIED: only ax is written; eax's upper 16 bits are the upper half of the object pointer in the original
// (mov ax, [eax+0x28] with eax = this). The 16-bit value is returned here.
export function sub_445542(arg1) {
  const var_4 = arg1;                                   // 0x445546: mov [ebp-0x4], ecx
  const eax = var_4;                                    // 0x445549: mov eax, [ebp-0x4]
  eax.field_0x28 = (eax.field_0x28 + 1) & 0xffff;       // 0x44554c: inc word [eax+0x28]
  return eax.field_0x28 & 0xffff;                       // 0x445550..0x445557: mov ax, word [eax+0x28]; ret
}

// Port of sub_445558 — PseudoC-result/sub_445558.c; ghidra fcn.00445558.c; disasm 0x445558
// __fastcall (ecx = TCP server object), plain ret. Accepts one connection on the listening socket at +0x0,
// makes it non-blocking (sub_433af0), wraps it in a new CRefItem_48d8d0 and appends it to the CList at +0x4.
// Returns -1 if accept or sub_433af0 fails; otherwise the eax of the last call made.
export function sub_445558(arg1) {
  const var_18 = arg1;                                  // 0x445560: mov [ebp-0x18], ecx
  const var_4 = localRef(0x10);                         // 0x445563: mov dword [ebp-0x4], 0x10 (addrlen)
  const var_14 = zeroInit({}, 'SOCKADDR_IN');           // [ebp-0x14..ebp-0x5]: local SOCKADDR_IN (decision X4)
  // 0x44556a..0x445577: push &[ebp-0x4]; push &[ebp-0x14]; push [this+0x0]; call sub_472c14 (thunk → WSOCK32 #1 accept)
  let eax = Ordinal_WSOCK32_1(var_18.field_0x0, var_14, var_4);
  const esi = eax;                                      // 0x44557c: mov esi, eax
  eax = -1;                                             // 0x44557e: mov eax, 0xffffffff
  if ((esi | 0) === (eax | 0)) {                        // 0x445583..0x445585: cmp esi, eax; je 0x4455e0
    return eax;                                         // 0x4455e0..0x4455e5: ret
  }
  eax = sub_433af0(esi);                                // 0x445587..0x44558d: push esi; call sub_433af0; add esp, 4
  if ((eax | 0) === -1) {                               // 0x445590..0x445597: mov ecx, -1; cmp eax, ecx; je 0x4455e0
    return eax;                                         // 0x4455e0..0x4455e5: ret
  }
  // 0x445599..0x4455a0: push 0x1c; call sub_46a378 (operator new); add esp, 4
  eax = sub_46a378(0x1c);
  zeroInit(eax, 'CRefItem_48d8d0');                     // decision X2: new memory is zero-filled
  let ebx = eax;                                        // 0x4455a3: mov ebx, eax
  if (ebx !== 0) {                                      // 0x4455a5..0x4455a7: test ebx, ebx; je 0x4455b6
    eax = sub_444d90(ebx, esi, var_18);                 // 0x4455a9..0x4455af: push [ebp-0x18]; push esi; mov ecx, ebx; call sub_444d90
    ebx = eax;                                          // 0x4455b4: mov ebx, eax
  }
  if (ebx === 0) {                                      // 0x4455b6..0x4455b8: test ebx, ebx; je 0x4455e6
    // 0x4455e6..0x4455e7: push esi; call sub_472c80 (thunk → WSOCK32 #3 closesocket)
    // _abi.json returns_detail lists this exit (0x4455f1) as "none" (thunk result not modelled); closesocket's
    // stdcall result is what eax holds at the ret.
    eax = Ordinal_WSOCK32_3(esi);
    return eax;                                         // 0x4455ec..0x4455f1: ret
  }
  // 0x4455ba..0x4455c3: push ebx; push 8; ecx = [ebp-0x18] + 4; call sub_41f3e0
  eax = sub_41f3e0(var_18.field_0x4, 0x8, ebx);
  if ((eax & 0xffff) === 0x1) {                         // 0x4455c8..0x4455cc: cmp ax, 1; je 0x4455e0
    return eax;                                         // 0x4455e0..0x4455e5: ret
  }
  if (ebx !== 0) {                                      // 0x4455ce..0x4455d0: test ebx, ebx; je 0x4455da
    eax = ebx.vt0(0x1);                    // 0x4455d2..0x4455d8: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
  }
  return eax;                                           // 0x4455da..0x4455df: ret
}

// Port of sub_4455f2 — PseudoC-result/sub_4455f2.c; ghidra fcn.004455f2.c; disasm 0x4455f2
// cdecl thread start routine (address pushed at 0x445892): s0 = TCP server object. Raises the thread
// priority, runs the server loop sub_445613(s0), then ends the thread (sub_46cd58, _endthread). No return.
export function sub_4455f2(s0) {
  // 0x4455f5: push 0x2 (nPriority, THREAD_PRIORITY_HIGHEST)
  const eax = GetCurrentThread();                       // 0x4455f7: call [0x401ec0] (GetCurrentThread)
  SetThreadPriority(eax, 0x2);                          // 0x4455fd..0x4455fe: push eax; call [0x401ec4] (SetThreadPriority)
  sub_445613(s0);                                       // 0x445604..0x445607: mov ecx, [ebp+0x8]; call sub_445613
  sub_46cd58();                                         // 0x44560c: call sub_46cd58 (_endthread)
  return; // eax not set: original returns caller's stale eax (no return path: sub_46cd58 does not return)
}
