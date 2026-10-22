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
  const esi = packet;                       // 0x43e858: mov esi, ecx
  const edi = values5;                       // 0x43e85a: mov edi, [ebp+0xc]
  memset(esi.field_0x8, 0x0, 0x100);  // 0x43e85d..0x43e868: push 0x100; push 0; lea ecx, [esi+8]; push ecx; call memset
  wr16(esi.field_0x8, 0x0, sub_472c6e(0x14));   // 0x43e86d..0x43e874: push 0x14; call htons; mov word [esi+8], ax
  wr16(esi.field_0x8, 0x2, sub_472c6e(0x0));    // 0x43e878..0x43e87f: push 0; call htons; mov word [esi+0xa], ax
  // 0x43e883..0x43e88e: push dword [0x476972]; call htons; mov word [esi+0xc], ax (X1 narrow read, see header)
  wr16(esi.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
  let eax = sub_472c2c(value);             // 0x43e892..0x43e895: push dword [ebp+8]; call htonl
  wr32(esi.field_0x8, 0x6, eax);          // 0x43e89a: mov dword [esi+0xe], eax
  // 0x43e89d: xor ebx, ebx; 0x43e89f: add esp, 0xc (memset slots); 0x43e8a2: jmp 0x43e8b7
  // loop 0x43e8b7..0x43e8d5: inc bx; cmp bx, 5; jb (unsigned 16-bit)
  for (let bx = 0; bx < 0x5; bx = (bx + 1) & 0xffff) {
    const ecx = lo16s(bx) << 2;           // 0x43e8b7..0x43e8ba: movsx ecx, bx; shl ecx, 2
    // 0x43e8bd: push dword [ecx+edi] — edi is a pointer to dwords; element ecx/4.
    // UNVERIFIED: no direct call site, so the representation of s1 (int32 array) cannot be checked against a caller.
    eax = sub_472c2c(edi[ecx >> 2]);      // 0x43e8c0..0x43e8c3: mov [ebp-4], ecx; call htonl
    wr32(esi.field_0x8, 0xa + ecx, eax);  // 0x43e8c8..0x43e8cb: mov ecx, [ebp-4]; mov dword [ecx+esi+0x12], eax
  }
  // 0x43e8d7: jmp 0x43e8a4
  esi.field_0x108 = 0x1e;                 // 0x43e8a4: mov dword [esi+0x108], 0x1e
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
}

// Original: sub_43e8e0 at 0x43e8e0
// __thiscall (ecx = this, Q10), 10 stack slots (ret 0x28). s5 ([ebp+0x1c]) is never read.
// Builds a type-2 packet: two htonl dwords, strings s2/s6/s8/s9 and htons words s3/s4/s7; length 0x64 + strlen(s9)
// or 0xc7 if s9 has 100+ chars (then copied with strncpy 100 and terminated).
/** Builds a type-2 message with dwords, names, words and text; returns length. */
export function buildMsg02Packet(packet, value0, value1, playerName, word0, word1, unused1, locationName, word2, infoText, longText) {
  const ebx = packet;                       // 0x43e8e5: mov ebx, ecx
  const esi = longText;                      // 0x43e8e7: mov esi, [ebp+0x2c] (s9)
  memset(ebx.field_0x8, 0x0, 0x100);  // 0x43e8ea..0x43e8f5: push 0x100; push 0; lea ecx, [ebx+8]; push ecx; call memset
  wr16(ebx.field_0x8, 0x0, sub_472c6e(0x2));    // 0x43e8fa..0x43e901: push 2; call htons; mov word [ebx+8], ax
  wr32(ebx.field_0x8, 0x2, sub_472c2c(value0));   // 0x43e905..0x43e90d: push [ebp+8]; call htonl; mov dword [ebx+0xa], eax
  wr32(ebx.field_0x8, 0x6, sub_472c2c(value1));   // 0x43e910..0x43e918: push [ebp+0xc]; call htonl; mov dword [ebx+0xe], eax
  strcpy(ebx.field_0x8.subarray(0xa), playerName); // 0x43e91b..0x43e922: push [ebp+0x10]; lea ecx, [ebx+0x12]; push ecx; call strcpy
  ebx.field_0x8[0x1d] = 0;                // 0x43e927..0x43e929: xor ecx, ecx; mov byte [ebx+0x25], cl
  wr16(ebx.field_0x8, 0x1e, sub_472c6e(word0));  // 0x43e92c..0x43e934: push [ebp+0x14]; call htons; mov word [ebx+0x26], ax
  wr16(ebx.field_0x8, 0x20, sub_472c6e(word1));  // 0x43e938..0x43e940: push [ebp+0x18]; call htons; mov word [ebx+0x28], ax
  // 0x43e944..0x43e94e: push dword [0x47696c]; lea ecx, [ebx+0x2a]; push ecx; call strcpy
  strcpy(ebx.field_0x8.subarray(0x22), ro_u32(0x47696c));
  ebx.field_0x8[0x2b] = 0;                // 0x43e953: mov byte [ebx+0x33], 0
  wr16(ebx.field_0x8, 0x2c, sub_472c6e(0x0));   // 0x43e957..0x43e95e: push 0; call htons; mov word [ebx+0x34], ax
  strcpy(ebx.field_0x8.subarray(0x2e), locationName); // 0x43e962..0x43e969: push [ebp+0x20]; lea ecx, [ebx+0x36]; push ecx; call strcpy
  ebx.field_0x8[0x37] = 0;                // 0x43e96e: mov byte [ebx+0x3f], 0
  wr16(ebx.field_0x8, 0x38, sub_472c6e(word2));  // 0x43e972..0x43e97a: push [ebp+0x24]; call htons; mov word [ebx+0x40], ax
  strcpy(ebx.field_0x8.subarray(0x3a), infoText); // 0x43e97e..0x43e985: push [ebp+0x28]; lea ecx, [ebx+0x42]; push ecx; call strcpy
  ebx.field_0x8[0x61] = 0;                // 0x43e98a: mov byte [ebx+0x69], 0
  // 0x43e98e: add esp, 0x2c
  let eax = strlen(esi);              // 0x43e991..0x43e997: push esi; call strlen; add esp, 4
  const ecx = 0x64;                       // 0x43e99a: mov ecx, 0x64
  if ((eax >>> 0) < (ecx >>> 0)) {        // 0x43e99f..0x43e9a1: cmp eax, ecx; jae 0x43e9c1 (unsigned)
    strcpy(ebx.field_0x8.subarray(0x62), esi); // 0x43e9a3..0x43e9a8: push esi; lea edx, [ebx+0x6a]; push edx; call strcpy
    eax = (strlen(esi) + 0x64) | 0;   // 0x43e9ad..0x43e9b3: push esi; call strlen; add eax, 0x64
    ebx.field_0x108 = eax;                // 0x43e9b6: mov dword [ebx+0x108], eax
    return eax;                           // 0x43e9bc..0x43e9bf: add esp, 0xc; jmp 0x43e9e0 → ret 0x28
  }
  // 0x43e9c1..0x43e9c7: push ecx (0x64); push esi; lea ecx, [ebx+0x6a]; push ecx; call strncpy
  eax = strncpy(ebx.field_0x8.subarray(0x62), esi, ecx);
  ebx.field_0x8[0xc6] = 0;                // 0x43e9cc: mov byte [ebx+0xce], 0
  ebx.field_0x108 = 0xc7;                 // 0x43e9d3: mov dword [ebx+0x108], 0xc7
  return eax;                             // 0x43e9dd..0x43e9e3: add esp, 0xc; ret 0x28 (eax = strncpy result)
}

// Original: sub_43ecb0 at 0x43ecb0
// __fastcall (ecx = this, Q10), plain ret. Builds a type-4 packet (words 4, 0, version word 0x476972); length 6.
/** Builds a type-4 message holding the version word; length 6. */
export function buildMsg04Packet(packet) {
  const ebx = packet;                       // 0x43ecb4: mov ebx, ecx
  memset(ebx.field_0x8, 0x0, 0x100);  // 0x43ecb6..0x43ecc1: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
  wr16(ebx.field_0x8, 0x0, sub_472c6e(0x4));    // 0x43ecc6..0x43eccd: push 4; call htons; mov word [ebx+8], ax
  wr16(ebx.field_0x8, 0x2, sub_472c6e(0x0));    // 0x43ecd1..0x43ecd8: push 0; call htons; mov word [ebx+0xa], ax
  // 0x43ecdc..0x43ece7: push dword [0x476972]; call htons; mov word [ebx+0xc], ax (X1 narrow read, see header)
  wr16(ebx.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
  ebx.field_0x108 = 0x6;                  // 0x43eceb: mov dword [ebx+0x108], 6
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htons result)
}

// Original: sub_43f1b6 at 0x43f1b6
// __thiscall (ecx = this, Q10), 6 stack slots (ret 0x18). Builds a type-0 packet: words 0, 0, version word
// 0x476972, strings s0/s2/s4/s5, htons words 1/s1/0/s3; length 0x60 + strlen(s5) or 0xc3 if s5 has 100+ chars.
/** Builds a type-0 message with version, names, words and text; returns length. */
export function buildMsg00Packet(packet, playerName, word0, locationName, word1, infoText, longText) {
  const ebx = packet;                       // 0x43f1bb: mov ebx, ecx
  const esi = longText;                       // 0x43f1bd: mov esi, [ebp+0x1c] (s5)
  memset(ebx.field_0x8, 0x0, 0x100);  // 0x43f1c0..0x43f1cb: push 0x100; push 0; lea ecx, [ebx+8]; push ecx; call memset
  wr16(ebx.field_0x8, 0x0, sub_472c6e(0x0));    // 0x43f1d0..0x43f1d7: push 0; call htons; mov word [ebx+8], ax
  wr16(ebx.field_0x8, 0x2, sub_472c6e(0x0));    // 0x43f1db..0x43f1e2: push 0; call htons; mov word [ebx+0xa], ax
  // 0x43f1e6..0x43f1f1: push dword [0x476972]; call htons; mov word [ebx+0xc], ax (X1 narrow read, see header)
  wr16(ebx.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
  strcpy(ebx.field_0x8.subarray(0x6), playerName); // 0x43f1f5..0x43f1fc: push [ebp+8]; lea ecx, [ebx+0xe]; push ecx; call strcpy
  ebx.field_0x8[0x19] = 0;                // 0x43f201..0x43f203: xor ecx, ecx; mov byte [ebx+0x21], cl
  wr16(ebx.field_0x8, 0x1a, sub_472c6e(0x1));   // 0x43f206..0x43f20d: push 1; call htons; mov word [ebx+0x22], ax
  wr16(ebx.field_0x8, 0x1c, sub_472c6e(word0));  // 0x43f211..0x43f219: push [ebp+0xc]; call htons; mov word [ebx+0x24], ax
  // 0x43f21d..0x43f227: push dword [0x47696c]; lea ecx, [ebx+0x26]; push ecx; call strcpy
  strcpy(ebx.field_0x8.subarray(0x1e), ro_u32(0x47696c));
  ebx.field_0x8[0x27] = 0;                // 0x43f22c: mov byte [ebx+0x2f], 0
  wr16(ebx.field_0x8, 0x28, sub_472c6e(0x0));   // 0x43f230..0x43f237: push 0; call htons; mov word [ebx+0x30], ax
  strcpy(ebx.field_0x8.subarray(0x2a), locationName); // 0x43f23b..0x43f242: push [ebp+0x10]; lea ecx, [ebx+0x32]; push ecx; call strcpy
  ebx.field_0x8[0x33] = 0;                // 0x43f247: mov byte [ebx+0x3b], 0
  wr16(ebx.field_0x8, 0x34, sub_472c6e(word1));  // 0x43f24b..0x43f253: push [ebp+0x14]; call htons; mov word [ebx+0x3c], ax
  strcpy(ebx.field_0x8.subarray(0x36), infoText); // 0x43f257..0x43f25e: push [ebp+0x18]; lea ecx, [ebx+0x3e]; push ecx; call strcpy
  ebx.field_0x8[0x5d] = 0;                // 0x43f263: mov byte [ebx+0x65], 0
  // 0x43f267: add esp, 0x2c
  let eax = strlen(esi);              // 0x43f26a..0x43f270: push esi; call strlen; add esp, 4
  if ((eax >>> 0) < 0x64) {               // 0x43f273..0x43f276: cmp eax, 0x64; jae 0x43f296 (unsigned)
    strcpy(ebx.field_0x8.subarray(0x5e), esi); // 0x43f278..0x43f27d: push esi; lea ecx, [ebx+0x66]; push ecx; call strcpy
    eax = (strlen(esi) + 0x60) | 0;   // 0x43f282..0x43f288: push esi; call strlen; add eax, 0x60
    ebx.field_0x108 = eax;                // 0x43f28b: mov dword [ebx+0x108], eax
    return eax;                           // 0x43f291..0x43f294: add esp, 0xc; jmp 0x43f2b6 → ret 0x18
  }
  // 0x43f296..0x43f29d: push 0x64; push esi; lea ecx, [ebx+0x66]; push ecx; call strncpy
  eax = strncpy(ebx.field_0x8.subarray(0x5e), esi, 0x64);
  ebx.field_0x8[0xc2] = 0;                // 0x43f2a2: mov byte [ebx+0xca], 0
  ebx.field_0x108 = 0xc3;                 // 0x43f2a9: mov dword [ebx+0x108], 0xc3
  return eax;                             // 0x43f2b3..0x43f2b9: add esp, 0xc; ret 0x18 (eax = strncpy result)
}

// Original: sub_43f2c0 at 0x43f2c0
// __fastcall (ecx = this, Q10), plain ret. Builds a type-0x103 packet; length 2.
/** Builds an empty type-0x103 message; length 2. */
export function buildMsg103Packet(packet) {
  const ebx = packet;                       // 0x43f2c4: mov ebx, ecx
  memset(ebx.field_0x8, 0x0, 0x100);  // 0x43f2c6..0x43f2d1: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
  wr16(ebx.field_0x8, 0x0, sub_472c6e(0x103));  // 0x43f2d6..0x43f2e0: push 0x103; call htons; mov word [ebx+8], ax
  ebx.field_0x108 = 0x2;                  // 0x43f2e4: mov dword [ebx+0x108], 2
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
}

// Original: sub_43f4a2 at 0x43f4a2
// __thiscall (ecx = this, Q10), 2 stack slots (ret 8). Builds a type-3 packet with two htonl dwords; length 0xa.
/** Builds a type-3 message holding two htonl dwords; length 0xa. */
export function buildMsg03Packet(packet, value0, value1) {
  const ebx = packet;                       // 0x43f4a6: mov ebx, ecx
  memset(ebx.field_0x8, 0x0, 0x100);  // 0x43f4a8..0x43f4b3: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
  wr16(ebx.field_0x8, 0x0, sub_472c6e(0x3));    // 0x43f4b8..0x43f4bf: push 3; call htons; mov word [ebx+8], ax
  wr32(ebx.field_0x8, 0x2, sub_472c2c(value0));   // 0x43f4c3..0x43f4cb: push [ebp+8]; call htonl; mov dword [ebx+0xa], eax
  wr32(ebx.field_0x8, 0x6, sub_472c2c(value1));   // 0x43f4ce..0x43f4d6: push [ebp+0xc]; call htonl; mov dword [ebx+0xe], eax
  ebx.field_0x108 = 0xa;                  // 0x43f4d9: mov dword [ebx+0x108], 0xa
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
}

// Original: sub_4403e0 at 0x4403e0
// cdecl thread entry (its VA is pushed @0x440f02), 1 stack slot: s0 = the object handed to the thread. Runs
// sub_4412e3 with ecx = s0, then ends the thread (_endthread sub_46cd58, noreturn).
/** Thread entry: runs the owner's receive loop (sub_4412e3), then ends the thread. */
export function receiveThreadMain(owner) {
  // 0x4403e3..0x4403e6: mov ecx, [ebp+8]; call sub_4412e3 (eax discarded)
  owner.runReceiveThread();
  crtEndThread();                           // 0x4403eb: call sub_46cd58 (_endthread, noreturn)
  return; // 0x4403f0..0x4403f1: pop ebp; ret — unreachable; eax not set: original returns caller's stale eax
}

// Original: sub_4403f2 at 0x4403f2
// cdecl, 2 stack slots: s0 = byte buffer, s1 = length (read as word). Shifts the big-endian multi-byte number in
// s0[0..len-1] right by one bit (each byte >> 1, bit 0 of the previous byte carried into bit 7). The only caller
// (0x440542) passes a 0x14-byte local buffer (byte typed array).
/** Shifts a big-endian multi-byte number right by one bit in place. */
export function shiftBytesRightOneBit(bytes, length) {
  const ebx = bytes;                       // 0x4403f6: mov ebx, [ebp+8]
  let dx = lo16s(length);                   // 0x4403f9: mov dx, word [ebp+0xc]
  dx = ((dx - 1) << 16) >> 16;            // 0x4403fd: dec dx
  // 0x4403ff..0x440402: test dx, dx; js 0x440426 (signed 16-bit)
  while (dx >= 0) {
    const ecx = dx;                       // 0x440404..0x440409: xor eax, eax; movsx ecx, dx; add ecx, ebx
    let eax = cbyte(ebx, ecx);            // 0x44040b: mov al, byte [ecx] (eax zero-extended)
    eax = eax >> 1;                       // 0x44040d: sar eax (1)
    ebx[ecx] = eax & 0xff;                // 0x44040f: mov byte [ecx], al
    if (dx > 0) {                         // 0x440411..0x440414: test dx, dx; jle 0x44041f (signed)
      if ((cbyte(ebx, ecx - 1) & 0x1) !== 0) { // 0x440416..0x44041a: test byte [ecx-1], 1; je 0x44041f
        ebx[ecx] = (cbyte(ebx, ecx) | 0x80) & 0xff; // 0x44041c: or byte [ecx], 0x80
      }
    }
    dx = ((dx - 1) << 16) >> 16;          // 0x44041f: dec dx
    // 0x440421..0x440424: test dx, dx; jns 0x440404
  }
  return; // 0x440426..0x440428: pop ebx; pop ebp; ret — eax not set: original returns caller's stale eax
}
