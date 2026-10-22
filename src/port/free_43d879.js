// free_43d879.js — free functions (no owning class per _owners_final.json), batch B_43d879.
// Strict port of: sub_43d879, sub_43dff1, sub_43e851, sub_43e8e0, sub_43ecb0, sub_43f1b6, sub_43f2c0, sub_43f4a2,
// sub_4403e0, sub_4403f2.
//
// Representations used in this file:
//  - sub_43dff1 runs on a CRefItem_48d620 (its only caller sub_43e332 @0x43e39e passes a CList item of
//    CAppSub68; Network.md CRefItem_48d620). Its char[] members are Int8Array views; pointers to its scalar
//    members passed to the parser sub_43fc66 are ref(obj, key) out-params.
//  - sub_43e851, sub_43e8e0, sub_43ecb0, sub_43f1b6, sub_43f2c0, sub_43f4a2 are packet builders with the exact
//    shape of the CBuffer256 builders sub_43e9e6..sub_43ec60 next to them: memset(this+8, 0, 0x100), payload
//    written into the 256-byte block at +0x8, payload length stored to dword +0x108. They have no direct call
//    site (_abi.json Q10: ecx taken as param). `this` is therefore treated as a CBuffer256 (_layouts.json:
//    field_0x8 u8[256] = Uint8Array, field_0x108 i32). Every access at this+N with 8 <= N < 0x108 is the byte
//    offset N-8 of field_0x8; mixed-width stores go through wr16/wr32.
//  - sub_472c6e = WSOCK32 ordinal 9 (htons), sub_472c2c = WSOCK32 ordinal 8 (htonl) import thunks
//    (_abi.json notes); htons results are stored as words (only ax used).
//  - `push dword ptr [0x476972]` (argument of htons) is the high word of the int32 global G.data_476970
//    (_globals.md 0x476970: hi16 = word 0x476972). htons reads only the low 16 bits of its slot,
//    so the slot is passed as hi16u(G.data_476970); the upper 16 bits of the original slot are the bytes
//    0x476974..0x476975 of the read-only string "%ld" and do not influence the result.
//  - `push dword ptr [0x47696c]` is a read-only pointer (file fixup → 0x47695d, _globals.md 0x47696c), passed
//    as the image VA ro_u32(0x47696c).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { cbyte, hi16u, lo16s, unported, wr16, wr32 } from "../runtime/mem.js";
import { sub_472c2c, sub_472c6e } from "./_stubs.js";
import { crtEndThread, memset, strcpy, strlen, strncpy } from "./crt.js";
// </imports>

// Original: sub_43d879 at 0x43d879
// Not a function: _abi.json "fragment_of": ["sub_43ccd0"] (params null, "mid-function fragment"). 0x43d879..0x43d889
// is the case body for entries 6 and 10 of the jump table at 0x48d5cc used by sub_43ccd0 @0x43d78e
// (`jmp [4*ebx + 0x48d5cc]`, ebx = edi % 11; table read from Capone.EXE = [0x43d795, 0x43d7b0, 0x43d7cb, 0x43d7e6,
// 0x43d801, 0x43d819, 0x43d879, 0x43d831, 0x43d849, 0x43d861, 0x43d879]). It is ported inline by the owner of
// sub_43ccd0 (C43c7f0); no call to 0x43d879 exists.
export const sub_43d879 = unported('sub_43d879'); // fragment of sub_43ccd0 (jump-table cases 6/10), not an entry point

// Original: sub_43e851 at 0x43e851
// __thiscall (ecx = this, Q10), 2 stack slots (ret 8): s0 = dword (htonl'd to +0xe), s1 = pointer to 5 dwords
// (each htonl'd to +0x12 + 4*i). Builds a type-0x14 packet; length 0x1e.
/** Builds a type-0x14 message with version word, one dword and five dwords; length 0x1e. */
export function buildMsg14Packet(packet, value, values5) {
  memset(packet.field_0x8, 0x0, 0x100);
  wr16(packet.field_0x8, 0x0, sub_472c6e(0x14));
  wr16(packet.field_0x8, 0x2, sub_472c6e(0x0));
  // X1 narrow read, see header
  wr16(packet.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
  let netValue = sub_472c2c(value);
  wr32(packet.field_0x8, 0x6, netValue);
  // loop 0x43e8b7..0x43e8d5: inc bx; cmp bx, 5; jb (unsigned 16-bit)
  for (let i = 0; i < 0x5; i = (i + 1) & 0xffff) {
    const offset = lo16s(i) << 2;
    // edi is a pointer to dwords; element ecx/4.
    // UNVERIFIED: no direct call site, so the representation of s1 (int32 array) cannot be checked against a caller.
    netValue = sub_472c2c(values5[offset >> 2]);
    wr32(packet.field_0x8, 0xa + offset, netValue);
  }
  packet.field_0x108 = 0x1e;
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
}

// Original: sub_43e8e0 at 0x43e8e0
// __thiscall (ecx = this, Q10), 10 stack slots (ret 0x28). s5 ([ebp+0x1c]) is never read.
// Builds a type-2 packet: two htonl dwords, strings s2/s6/s8/s9 and htons words s3/s4/s7; length 0x64 + strlen(s9)
// or 0xc7 if s9 has 100+ chars (then copied with strncpy 100 and terminated).
/** Builds a type-2 message with dwords, names, words and text; returns length. */
export function buildMsg02Packet(packet, value0, value1, playerName, word0, word1, unused1, locationName, word2, infoText, longText) {
  memset(packet.field_0x8, 0x0, 0x100);
  wr16(packet.field_0x8, 0x0, sub_472c6e(0x2));
  wr32(packet.field_0x8, 0x2, sub_472c2c(value0));
  wr32(packet.field_0x8, 0x6, sub_472c2c(value1));
  strcpy(packet.field_0x8.subarray(0xa), playerName);
  packet.field_0x8[0x1d] = 0;
  wr16(packet.field_0x8, 0x1e, sub_472c6e(word0));
  wr16(packet.field_0x8, 0x20, sub_472c6e(word1));
  strcpy(packet.field_0x8.subarray(0x22), ro_u32(0x47696c));
  packet.field_0x8[0x2b] = 0;
  wr16(packet.field_0x8, 0x2c, sub_472c6e(0x0));
  strcpy(packet.field_0x8.subarray(0x2e), locationName);
  packet.field_0x8[0x37] = 0;
  wr16(packet.field_0x8, 0x38, sub_472c6e(word2));
  strcpy(packet.field_0x8.subarray(0x3a), infoText);
  packet.field_0x8[0x61] = 0;
  let len = strlen(longText);
  const maxLen = 0x64;
  if ((len >>> 0) < (maxLen >>> 0)) {
    strcpy(packet.field_0x8.subarray(0x62), longText);
    len = (strlen(longText) + 0x64) | 0;
    packet.field_0x108 = len;
    return len;                           // jmp 0x43e9e0 → ret 0x28
  }
  len = strncpy(packet.field_0x8.subarray(0x62), longText, maxLen);
  packet.field_0x8[0xc6] = 0;
  packet.field_0x108 = 0xc7;
  return len;
}

// Original: sub_43ecb0 at 0x43ecb0
// __fastcall (ecx = this, Q10), plain ret. Builds a type-4 packet (words 4, 0, version word 0x476972); length 6.
/** Builds a type-4 message holding the version word; length 6. */
export function buildMsg04Packet(packet) {
  memset(packet.field_0x8, 0x0, 0x100);
  wr16(packet.field_0x8, 0x0, sub_472c6e(0x4));
  wr16(packet.field_0x8, 0x2, sub_472c6e(0x0));
  // X1 narrow read, see header
  wr16(packet.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
  packet.field_0x108 = 0x6;
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htons result)
}

// Original: sub_43f1b6 at 0x43f1b6
// __thiscall (ecx = this, Q10), 6 stack slots (ret 0x18). Builds a type-0 packet: words 0, 0, version word
// 0x476972, strings s0/s2/s4/s5, htons words 1/s1/0/s3; length 0x60 + strlen(s5) or 0xc3 if s5 has 100+ chars.
/** Builds a type-0 message with version, names, words and text; returns length. */
export function buildMsg00Packet(packet, playerName, word0, locationName, word1, infoText, longText) {
  memset(packet.field_0x8, 0x0, 0x100);
  wr16(packet.field_0x8, 0x0, sub_472c6e(0x0));
  wr16(packet.field_0x8, 0x2, sub_472c6e(0x0));
  // X1 narrow read, see header
  wr16(packet.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
  strcpy(packet.field_0x8.subarray(0x6), playerName);
  packet.field_0x8[0x19] = 0;
  wr16(packet.field_0x8, 0x1a, sub_472c6e(0x1));
  wr16(packet.field_0x8, 0x1c, sub_472c6e(word0));
  strcpy(packet.field_0x8.subarray(0x1e), ro_u32(0x47696c));
  packet.field_0x8[0x27] = 0;
  wr16(packet.field_0x8, 0x28, sub_472c6e(0x0));
  strcpy(packet.field_0x8.subarray(0x2a), locationName);
  packet.field_0x8[0x33] = 0;
  wr16(packet.field_0x8, 0x34, sub_472c6e(word1));
  strcpy(packet.field_0x8.subarray(0x36), infoText);
  packet.field_0x8[0x5d] = 0;
  let len = strlen(longText);
  if ((len >>> 0) < 0x64) {
    strcpy(packet.field_0x8.subarray(0x5e), longText);
    len = (strlen(longText) + 0x60) | 0;
    packet.field_0x108 = len;
    return len;                           // jmp 0x43f2b6 → ret 0x18
  }
  len = strncpy(packet.field_0x8.subarray(0x5e), longText, 0x64);
  packet.field_0x8[0xc2] = 0;
  packet.field_0x108 = 0xc3;
  return len;
}

// Original: sub_43f2c0 at 0x43f2c0
// __fastcall (ecx = this, Q10), plain ret. Builds a type-0x103 packet; length 2.
/** Builds an empty type-0x103 message; length 2. */
export function buildMsg103Packet(packet) {
  memset(packet.field_0x8, 0x0, 0x100);
  wr16(packet.field_0x8, 0x0, sub_472c6e(0x103));
  packet.field_0x108 = 0x2;
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
}

// Original: sub_43f4a2 at 0x43f4a2
// __thiscall (ecx = this, Q10), 2 stack slots (ret 8). Builds a type-3 packet with two htonl dwords; length 0xa.
/** Builds a type-3 message holding two htonl dwords; length 0xa. */
export function buildMsg03Packet(packet, value0, value1) {
  memset(packet.field_0x8, 0x0, 0x100);
  wr16(packet.field_0x8, 0x0, sub_472c6e(0x3));
  wr32(packet.field_0x8, 0x2, sub_472c2c(value0));
  wr32(packet.field_0x8, 0x6, sub_472c2c(value1));
  packet.field_0x108 = 0xa;
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
}

// Original: sub_4403e0 at 0x4403e0
// cdecl thread entry (its VA is pushed @0x440f02), 1 stack slot: s0 = the object handed to the thread. Runs
// sub_4412e3 with ecx = s0, then ends the thread (_endthread sub_46cd58, noreturn).
/** Thread entry: runs the owner's receive loop (sub_4412e3), then ends the thread. */
export function receiveThreadMain(owner) {
  owner.runReceiveThread();
  crtEndThread();
  return; // unreachable; eax not set: original returns caller's stale eax
}

// Original: sub_4403f2 at 0x4403f2
// cdecl, 2 stack slots: s0 = byte buffer, s1 = length (read as word). Shifts the big-endian multi-byte number in
// s0[0..len-1] right by one bit (each byte >> 1, bit 0 of the previous byte carried into bit 7). The only caller
// (0x440542) passes a 0x14-byte local buffer (byte typed array).
/** Shifts a big-endian multi-byte number right by one bit in place. */
export function shiftBytesRightOneBit(bytes, length) {
  let i = lo16s(length);
  i = ((i - 1) << 16) >> 16;
  while (i >= 0) {
    const idx = i;
    let b = cbyte(bytes, idx);
    b = b >> 1;
    bytes[idx] = b & 0xff;
    if (i > 0) {
      if ((cbyte(bytes, idx - 1) & 0x1) !== 0) {
        bytes[idx] = (cbyte(bytes, idx) | 0x80) & 0xff;
      }
    }
    i = ((i - 1) << 16) >> 16;
  }
  return; // eax not set: original returns caller's stale eax
}
