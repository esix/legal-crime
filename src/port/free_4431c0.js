// free_4431c0.js — free functions (no owning class per _owners_final.json), batch B_4431c0.
// Strict port of: sub_4431c0, sub_443230, sub_443271, sub_443550, sub_443752, sub_443814, sub_4438d6,
// sub_443946.
//
// All eight are __thiscall text-packet parsers. ecx is a CPacket (Network.md "CPacket": every call site
// passes a packet, and the first instruction after the prologue is `call sub_443fd0` = atoi(this+0xc), the
// message type). The packet payload is CPacket.field_0x8 (embedded byte[0x100], Uint8Array per zeroInit):
// C `this + 8 + i` is field_0x8 index i, so `this + 9` is index 1 and `this + esi + 8` is index esi.
// Representations (_conventions.md §4/§12b):
//  - The "current position" pointers of the original (`ecx`/`eax` = this+esi+8) are kept as indices into
//    field_0x8. Byte reads go through cbyte: every byte test is `cmp byte ptr [..], imm/bl` followed by
//    je/jne, an equality test, so the byte is compared as its 0..255 value.
//  - Pointer arguments handed to atoi/atol (sub_46c9dc/sub_46b340) and sscanf (sub_46a404) are byte views
//    cadd(field_0x8, n).
//  - int16/int32 out-params (`mov word ptr [ecx], ax` / `mov dword ptr [ecx], eax`) are refs (§4), written
//    with .set(). char* out-buffers are typed-array views written by index.
// <imports>
import { cadd, cbyte, uge } from "../runtime/mem.js";
import { atoi, atol, sscanf } from "./crt.js";
// </imports>

// Port of sub_4431c0 — PseudoC-result/sub_4431c0.c; ghidra fcn.004431c0.c; disasm 0x4431c0
// __thiscall (ecx = CPacket, s0 = int16 out-param). For a type-2 message: skip past the second space of the
// text at field_0x8[1..] and store atoi of the rest into *s0; returns 1, else 0.
/** Parses a "-1 2 <id>" control packet into an int16 player id; returns 1 on success. */
export function parsePlayerIdMessage(packet, outPlayerId) {
  const edi = packet;                                  // 0x4431c6: mov edi, ecx
  let esi = 1;                                      // 0x4431c8: mov esi, 0x1
  let ebx = 0;                                      // 0x4431cd: xor ebx, ebx
  const eax = edi.getControlMessageType();                      // 0x4431cf..0x4431d1: mov ecx, edi; call sub_443fd0
  if (eax !== 2) {                                  // 0x4431d6..0x4431d9: cmp eax, 0x2; jne 0x4431ee
    return 0;                                       // 0x4431ee: xor eax, eax; ret 0x4
  }
  if (cbyte(edi.field_0x8, 1) !== ebx) {            // 0x4431db..0x4431de: cmp byte [edi+0x9], bl; jne 0x4431f7
    let p = 1;                                      // 0x4431f7: lea ecx, [edi+0x9]  (field_0x8 index 1)
    for (;;) {
      if (cbyte(edi.field_0x8, p) === 0x20) {       // 0x4431fa..0x4431fd: cmp byte [ecx], 0x20; jne 0x443200
        ebx = ebx + 1;                              // 0x4431ff: inc ebx
      }
      p = p + 1;                                    // 0x443200: inc ecx
      esi = esi + 1;                                // 0x443201: inc esi
      if (uge(ebx, 2)) break;                       // 0x443202..0x443205: cmp ebx, 0x2; jae 0x4431e0 (unsigned)
      if (cbyte(edi.field_0x8, p) === 0) break;     // 0x443207..0x44320a: cmp byte [ecx], 0x0; jne 0x4431fa
    }                                               // 0x44320c: jmp 0x4431e0
  }
  if (ebx !== 2) {                                  // 0x4431e0..0x4431e3: cmp ebx, 0x2; jne 0x4431ee
    return 0;                                       // 0x4431ee: xor eax, eax
  }
  // 0x4431e5..0x4431ec: mov ecx, edi; add ecx, esi; add ecx, 0x8; jne 0x44320e — the pointer this+esi+8 is
  // tested against NULL (it never is one).
  const ptr = cadd(edi.field_0x8, esi);
  if (ptr !== 0) {
    // 0x44320e..0x443216: ecx = edi + esi + 8; push ecx; call sub_46c9dc (atoi); add esp, 0x4 @0x443221
    const ax = atoi(cadd(edi.field_0x8, esi));
    outPlayerId.set((ax << 16) >> 16);                       // 0x44321b..0x44321e: mov ecx, [ebp+0x8]; mov word [ecx], ax
    return 1;                                       // 0x443224: mov eax, 0x1; ret 0x4
  }
  return 0;                                         // 0x4431ee: xor eax, eax; ret 0x4
}

// Port of sub_443230 — PseudoC-result/sub_443230.c; ghidra fcn.00443230.c; disasm 0x443230
// __thiscall (ecx = CPacket, s0/s1 = int out-params). For a type-8 message:
// sscanf(this+9, "%*d %*ld %d %d\n", s0, s1); returns 1, else 0.
/** Parses a type-8 "-1 8 <a> <b>" control packet into two ints; returns 1 on success. */
export function parseValuePairMessage(packet, outFirstValue, outSecondValue) {
  const var_4 = packet;                                // 0x443234: mov [ebp-0x4], ecx
  const eax = var_4.getControlMessageType();                    // 0x443237..0x44323a: mov ecx, [ebp-0x4]; call sub_443fd0
  if (eax !== 8) {                                  // 0x44323f..0x443242: cmp eax, 0x8; je 0x44324c
    return 0;                                       // 0x443244: xor eax, eax; ret 0x8
  }
  // 0x44324c..0x44325e: push [ebp+0xc]; push [ebp+0x8]; push 0x48d7e3 ("%*d %*ld %d %d\n", PseudoC line 13);
  // eax = [ebp-0x4] + 0x9; push eax; call sub_46a404 (sscanf); add esp, 0x10 @0x443263 (4 slots pushed).
  // The sscanf result is discarded.
  sscanf(cadd(var_4.field_0x8, 1), 0x48d7e3, outFirstValue, outSecondValue);
  return 1;                                         // 0x443266: mov eax, 0x1; ret 0x8
}

// Port of sub_443271 — PseudoC-result/sub_443271.c; ghidra fcn.00443271.c; disasm 0x443271
// __thiscall (ecx = CPacket; s0, s1 = int16 out-params; s2 = char* out-buffer; s3 = int32 out-param;
// s4 = char* out-buffer; s5 = int32 out-param). Parses a type-4 message "<x> <x> <s0> <s1> <len> <s2 bytes>
// <s3> <len> <s4 bytes> <s5>" (fields after the second space, separated by single spaces; the two strings are
// length-prefixed and copied byte by byte, then NUL-terminated). Returns 1 on success, 0 on a malformed message.
// Network.md: sub_444860 calls it with (this+8, this+0xa, this+0xc, this+0x20, this+0x24, this+0x60).
/** Parses a type-4 player-info control packet with its two length-prefixed strings. */
export function parsePlayerInfoMessage(packet, outPlayerSlot, outShortValue, outPlayerName, outReservedValue, outExtraText, outLongValue) {
  const var_24 = packet;                               // 0x44327a: mov [ebp-0x24], ecx
  let esi = 1;                                      // 0x44327d: mov esi, 0x1
  let ebx = 0;                                      // 0x443282: xor ebx, ebx
  let eax = var_24.getControlMessageType();                     // 0x443284..0x443287: mov ecx, [ebp-0x24]; call sub_443fd0
  if (eax !== 4) {                                  // 0x44328c..0x44328f: cmp eax, 0x4; jne 0x443473
    return 0;                                       // 0x443473: xor eax, eax; ret 0x18
  }
  const buf = var_24.field_0x8;                     // this + 8 (payload base)
  if (cbyte(buf, 1) !== ebx) {                      // 0x443295..0x44329b: cmp byte [ecx+0x9], bl; jne 0x44347e
    let p = 1;                                      // 0x44347e..0x443480: mov eax, ecx; add eax, 0x9
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443483..0x443486: cmp byte [eax], 0x20; jne 0x443489
        ebx = ebx + 1;                              // 0x443488: inc ebx
      }
      p = p + 1;                                    // 0x443489: inc eax
      esi = esi + 1;                                // 0x44348a: inc esi
      if (uge(ebx, 2)) break;                       // 0x44348b..0x44348e: cmp ebx, 0x2; jae 0x4432a1 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443494..0x443497: cmp byte [eax], 0x0; jne 0x443483
    }                                               // 0x443499: jmp 0x4432a1
  }
  if (ebx !== 2) return 0;                          // 0x4432a1..0x4432a4: cmp ebx, 0x2; jne 0x443473
  if (cbyte(buf, esi) === 0) return 0;              // 0x4432aa..0x4432b2: cmp byte [ecx+esi+0x8], 0x0; je 0x443473

  // ---- field 1: int16 -> *s0 ----
  const var_14 = esi;                               // 0x4432b8..0x4432c1: ecx = this+esi+8; [ebp-0x14] = ecx
  eax = atoi(cadd(buf, esi));                 // 0x4432c0..0x4432c4: push ecx; call sub_46c9dc (atoi)
  outPlayerSlot.set((eax << 16) >> 16);                        // 0x4432c9..0x4432cc: mov ecx, [ebp+0x8]; mov word [ecx], ax
  ebx = 0;                                          // 0x4432cf: xor ebx, ebx  (add esp, 0x4 @0x4432d1)
  if (cbyte(buf, var_14) !== ebx) {                 // 0x4432d4..0x4432d9: ecx = [ebp-0x14]; cmp byte [ecx], bl; jne 0x44349e
    let p = esi;                                    // 0x44349e..0x4434a3: eax = esi + [ebp-0x24] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4434a6..0x4434a9: cmp byte [eax], 0x20; jne 0x4434ac
        ebx = ebx + 1;                              // 0x4434ab: inc ebx
      }
      p = p + 1;                                    // 0x4434ac: inc eax
      esi = esi + 1;                                // 0x4434ad: inc esi
      if (uge(ebx, 1)) break;                       // 0x4434ae..0x4434b1: cmp ebx, 0x1; jae 0x4432df (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4434b7..0x4434ba: cmp byte [eax], 0x0; jne 0x4434a6
    }                                               // 0x4434bc: jmp 0x4432df
  }
  if (ebx !== 1) return 0;                          // 0x4432df..0x4432e2: cmp ebx, 0x1; jne 0x443473
  if (cbyte(buf, esi) === 0) return 0;              // 0x4432e8..0x4432f0: cmp byte [ecx+esi+0x8], 0x0; je 0x443473

  // ---- field 2: int16 -> *s1 ----
  const var_10 = esi;                               // 0x4432f6..0x4432ff: ecx = this+esi+8; [ebp-0x10] = ecx
  eax = atoi(cadd(buf, esi));                 // 0x4432fe..0x443302: push ecx; call sub_46c9dc (atoi)
  outShortValue.set((eax << 16) >> 16);                        // 0x443307..0x44330a: mov ecx, [ebp+0xc]; mov word [ecx], ax
  ebx = 0;                                          // 0x44330d: xor ebx, ebx  (add esp, 0x4 @0x44330f)
  if (cbyte(buf, var_10) !== ebx) {                 // 0x443312..0x443317: ecx = [ebp-0x10]; cmp byte [ecx], bl; jne 0x4434c1
    let p = esi;                                    // 0x4434c1..0x4434c6: eax = esi + [ebp-0x24] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4434c9..0x4434cc: cmp byte [eax], 0x20; jne 0x4434cf
        ebx = ebx + 1;                              // 0x4434ce: inc ebx
      }
      p = p + 1;                                    // 0x4434cf: inc eax
      esi = esi + 1;                                // 0x4434d0: inc esi
      if (uge(ebx, 1)) break;                       // 0x4434d1..0x4434d4: cmp ebx, 0x1; jae 0x44331d (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4434da..0x4434dd: cmp byte [eax], 0x0; jne 0x4434c9
    }                                               // 0x4434df: jmp 0x44331d
  }
  if (ebx !== 1) return 0;                          // 0x44331d..0x443320: cmp ebx, 0x1; jne 0x443473
  if (cbyte(buf, esi) === 0) return 0;              // 0x443326..0x44332e: cmp byte [ecx+esi+0x8], 0x0; je 0x443473

  // ---- field 3: length of string 1 ----
  const var_c = esi;                                // 0x443334..0x44333d: ecx = this+esi+8; [ebp-0xc] = ecx
  let var_20 = atol(cadd(buf, esi));          // 0x44333c..0x443345: push ecx; call sub_46b340 (atol); [ebp-0x20] = eax
  ebx = 0;                                          // 0x443348: xor ebx, ebx  (add esp, 0x4 @0x44334a)
  if (cbyte(buf, var_c) !== ebx) {                  // 0x44334d..0x443352: ecx = [ebp-0xc]; cmp byte [ecx], bl; jne 0x4434e4
    let p = esi;                                    // 0x4434e4..0x4434e9: eax = esi + [ebp-0x24] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4434ec..0x4434ef: cmp byte [eax], 0x20; jne 0x4434f2
        ebx = ebx + 1;                              // 0x4434f1: inc ebx
      }
      p = p + 1;                                    // 0x4434f2: inc eax
      esi = esi + 1;                                // 0x4434f3: inc esi
      if (uge(ebx, 1)) break;                       // 0x4434f4..0x4434f7: cmp ebx, 0x1; jae 0x443358 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4434fd..0x443500: cmp byte [eax], 0x0; jne 0x4434ec
    }                                               // 0x443502: jmp 0x443358
  }
  if (ebx !== 1) return 0;                          // 0x443358..0x44335b: cmp ebx, 0x1; jne 0x443473
  if (cbyte(buf, esi) === 0) return 0;              // 0x443361..0x443369: cmp byte [ecx+esi+0x8], 0x0; je 0x443473

  // ---- string 1: var_20 bytes -> s2, NUL-terminated ----
  ebx = 0;                                          // 0x44336f: xor ebx, ebx
  if (var_20 > ebx) {                               // 0x443371..0x443374: cmp [ebp-0x20], ebx; jle 0x44339a (signed)
    let edi = esi;                                  // 0x443376..0x44337d: eax = this+esi; edi = eax + 8
    const var_1c = esi;                             // 0x443380..0x443383: lea ecx, [eax+0x8]; [ebp-0x1c] = ecx
    do {
      const cl = cbyte(buf, edi);                   // 0x443386: mov cl, byte [edi]
      const edx = edi - var_1c;                     // 0x443388..0x44338a: edx = edi - [ebp-0x1c]
      // 0x44338d..0x443390: mov eax, [ebp+0x10]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow s2 here (length comes from the packet, no capacity check; X8)
      outPlayerName[edx] = cl;
      edi = edi + 1;                                // 0x443393: inc edi
      ebx = ebx + 1;                                // 0x443394: inc ebx
    } while (ebx < var_20);                         // 0x443395..0x443398: cmp ebx, [ebp-0x20]; jl 0x443386 (signed)
  }
  outPlayerName[ebx] = 0;                                      // 0x44339a..0x44339d: mov ecx, [ebp+0x10]; mov byte [ecx+ebx], 0x0
  esi = (esi + (var_20 + 1)) | 0;                   // 0x4433a1..0x4433a5: ecx = [ebp-0x20]; inc ecx; add esi, ecx

  // ---- field 4: int32 -> *s3 ----
  const var_8 = esi;                                // 0x4433a7..0x4433b0: ecx = this+esi+8; [ebp-0x8] = ecx
  eax = atol(cadd(buf, esi));                 // 0x4433af..0x4433b3: push ecx; call sub_46b340 (atol)
  outReservedValue.set(eax | 0);                                  // 0x4433b8..0x4433bb: mov ecx, [ebp+0x14]; mov dword [ecx], eax
  ebx = 0;                                          // 0x4433bd: xor ebx, ebx  (add esp, 0x4 @0x4433bf)
  if (cbyte(buf, var_8) !== ebx) {                  // 0x4433c2..0x4433c7: ecx = [ebp-0x8]; cmp byte [ecx], bl; jne 0x443507
    let p = esi;                                    // 0x443507..0x44350c: eax = esi + [ebp-0x24] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x44350f..0x443512: cmp byte [eax], 0x20; jne 0x443515
        ebx = ebx + 1;                              // 0x443514: inc ebx
      }
      p = p + 1;                                    // 0x443515: inc eax
      esi = esi + 1;                                // 0x443516: inc esi
      if (uge(ebx, 1)) break;                       // 0x443517..0x44351a: cmp ebx, 0x1; jae 0x4433cd (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443520..0x443523: cmp byte [eax], 0x0; jne 0x44350f
    }                                               // 0x443525: jmp 0x4433cd
  }
  if (ebx !== 1) return 0;                          // 0x4433cd..0x4433d0: cmp ebx, 0x1; jne 0x443473
  if (cbyte(buf, esi) === 0) return 0;              // 0x4433d6..0x4433de: cmp byte [ecx+esi+0x8], 0x0; je 0x443473

  // ---- field 5: length of string 2 ----
  const var_4 = esi;                                // 0x4433e4..0x4433ed: ecx = this+esi+8; [ebp-0x4] = ecx
  var_20 = atol(cadd(buf, esi));              // 0x4433ec..0x4433f5: push ecx; call sub_46b340 (atol); [ebp-0x20] = eax
  ebx = 0;                                          // 0x4433f8: xor ebx, ebx  (add esp, 0x4 @0x4433fa)
  if (cbyte(buf, var_4) !== ebx) {                  // 0x4433fd..0x443402: ecx = [ebp-0x4]; cmp byte [ecx], bl; jne 0x44352a
    let p = esi;                                    // 0x44352a..0x44352f: eax = esi + [ebp-0x24] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443532..0x443535: cmp byte [eax], 0x20; jne 0x443538
        ebx = ebx + 1;                              // 0x443537: inc ebx
      }
      p = p + 1;                                    // 0x443538: inc eax
      esi = esi + 1;                                // 0x443539: inc esi
      if (uge(ebx, 1)) break;                       // 0x44353a..0x44353d: cmp ebx, 0x1; jae 0x443408 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443543..0x443546: cmp byte [eax], 0x0; jne 0x443532
    }                                               // 0x443548: jmp 0x443408
  }
  if (ebx !== 1) return 0;                          // 0x443408..0x44340b: cmp ebx, 0x1; jne 0x443473
  if (cbyte(buf, esi) === 0) return 0;              // 0x44340d..0x443415: cmp byte [ecx+esi+0x8], 0x0; je 0x443473

  // ---- string 2: var_20 bytes -> s4, NUL-terminated ----
  ebx = 0;                                          // 0x443417: xor ebx, ebx
  if (var_20 > ebx) {                               // 0x443419..0x44341c: cmp [ebp-0x20], ebx; jle 0x443442 (signed)
    let edi = esi;                                  // 0x44341e..0x443425: eax = this+esi; edi = eax + 8
    const var_18 = esi;                             // 0x443428..0x44342b: lea ecx, [eax+0x8]; [ebp-0x18] = ecx
    do {
      const cl = cbyte(buf, edi);                   // 0x44342e: mov cl, byte [edi]
      const edx = edi - var_18;                     // 0x443430..0x443432: edx = edi - [ebp-0x18]
      // 0x443435..0x443438: mov eax, [ebp+0x18]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow s4 here (length comes from the packet, no capacity check; X8)
      outExtraText[edx] = cl;
      edi = edi + 1;                                // 0x44343b: inc edi
      ebx = ebx + 1;                                // 0x44343c: inc ebx
    } while (ebx < var_20);                         // 0x44343d..0x443440: cmp ebx, [ebp-0x20]; jl 0x44342e (signed)
  }
  outExtraText[ebx] = 0;                                      // 0x443442..0x443445: mov ecx, [ebp+0x18]; mov byte [ecx+ebx], 0x0
  esi = (esi + (var_20 + 1)) | 0;                   // 0x443449..0x44344d: ecx = [ebp-0x20]; inc ecx; add esi, ecx

  // ---- field 6: int32 -> *s5 ----
  eax = atol(cadd(buf, esi));                 // 0x44344f..0x443458: ecx = this+esi+8; push ecx; call sub_46b340 (atol)
  outLongValue.set(eax | 0);                                  // 0x44345d..0x443460: mov ecx, [ebp+0x1c]; mov dword [ecx], eax
  return 1;                                         // 0x443465: mov eax, 0x1; ret 0x18
}

// Port of sub_443550 — PseudoC-result/sub_443550.c; ghidra fcn.00443550.c; disasm 0x443550
// __thiscall (ecx = CPacket; s0, s1 = char* out-buffers; s2 = the third stack slot, see below). Parses a
// type-7 message "<x> <x> <len> <s0 bytes> <len> <s1 bytes> [<int>]". Returns 1 once both strings are copied,
// 0 on a malformed message.
// The original overwrites its own third argument slot with 0 (`mov [ebp+0x10], ebx` @0x44367b) and later
// stores the trailing atoi result through that slot (@0x4436ab) — a word store to address 0. The caller's
// s2 (sub_444aa0 pushes `lea ecx,[ebp-0x2]` @0x444aba) is therefore never written.
/** Parses a type-7 notice packet (sender, text, value); the value is never stored. */
export function parseNoticeMessage(packet, outSenderName, outText, unusedValueSlot) {
  const var_18 = packet;                               // 0x443559: mov [ebp-0x18], ecx
  let esi = 1;                                      // 0x44355c: mov esi, 0x1
  let ebx = 0;                                      // 0x443561: xor ebx, ebx
  let eax = var_18.getControlMessageType();                     // 0x443563..0x443566: mov ecx, [ebp-0x18]; call sub_443fd0
  if (eax !== 7) {                                  // 0x44356b..0x44356e: cmp eax, 0x7; jne 0x4436bf
    return 0;                                       // 0x4436bf: xor eax, eax; ret 0xc
  }
  const buf = var_18.field_0x8;                     // this + 8 (payload base)
  if (cbyte(buf, 1) !== ebx) {                      // 0x443574..0x44357a: cmp byte [ecx+0x9], bl; jne 0x4436ca
    let p = 1;                                      // 0x4436ca..0x4436cc: mov eax, ecx; add eax, 0x9
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4436cf..0x4436d2: cmp byte [eax], 0x20; jne 0x4436d5
        ebx = ebx + 1;                              // 0x4436d4: inc ebx
      }
      p = p + 1;                                    // 0x4436d5: inc eax
      esi = esi + 1;                                // 0x4436d6: inc esi
      if (uge(ebx, 2)) break;                       // 0x4436d7..0x4436da: cmp ebx, 0x2; jae 0x443580 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4436e0..0x4436e3: cmp byte [eax], 0x0; jne 0x4436cf
    }                                               // 0x4436e5: jmp 0x443580
  }
  if (ebx !== 2) return 0;                          // 0x443580..0x443583: cmp ebx, 0x2; jne 0x4436bf
  if (cbyte(buf, esi) === 0) return 0;              // 0x443589..0x443591: cmp byte [ecx+esi+0x8], 0x0; je 0x4436bf

  // ---- length of string 1 ----
  const var_8 = esi;                                // 0x443597..0x4435a0: ecx = this+esi+8; [ebp-0x8] = ecx
  let var_14 = atol(cadd(buf, esi));          // 0x44359f..0x4435a8: push ecx; call sub_46b340 (atol); [ebp-0x14] = eax
  ebx = 0;                                          // 0x4435ab: xor ebx, ebx  (add esp, 0x4 @0x4435ad)
  if (cbyte(buf, var_8) !== ebx) {                  // 0x4435b0..0x4435b5: ecx = [ebp-0x8]; cmp byte [ecx], bl; jne 0x4436ea
    let p = esi;                                    // 0x4436ea..0x4436ef: eax = esi + [ebp-0x18] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4436f2..0x4436f5: cmp byte [eax], 0x20; jne 0x4436f8
        ebx = ebx + 1;                              // 0x4436f7: inc ebx
      }
      p = p + 1;                                    // 0x4436f8: inc eax
      esi = esi + 1;                                // 0x4436f9: inc esi
      if (uge(ebx, 1)) break;                       // 0x4436fa..0x4436fd: cmp ebx, 0x1; jae 0x4435bb (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443703..0x443706: cmp byte [eax], 0x0; jne 0x4436f2
    }                                               // 0x443708: jmp 0x4435bb
  }
  if (ebx !== 1) return 0;                          // 0x4435bb..0x4435be: cmp ebx, 0x1; jne 0x4436bf
  if (cbyte(buf, esi) === 0) return 0;              // 0x4435c4..0x4435cc: cmp byte [ecx+esi+0x8], 0x0; je 0x4436bf

  // ---- string 1: var_14 bytes -> s0, NUL-terminated ----
  ebx = 0;                                          // 0x4435d2: xor ebx, ebx
  if (var_14 > ebx) {                               // 0x4435d4..0x4435d7: cmp [ebp-0x14], ebx; jle 0x4435fd (signed)
    let edi = esi;                                  // 0x4435d9..0x4435e0: eax = this+esi; edi = eax + 8
    const var_10 = esi;                             // 0x4435e3..0x4435e6: lea ecx, [eax+0x8]; [ebp-0x10] = ecx
    do {
      const cl = cbyte(buf, edi);                   // 0x4435e9: mov cl, byte [edi]
      const edx = edi - var_10;                     // 0x4435eb..0x4435ed: edx = edi - [ebp-0x10]
      // 0x4435f0..0x4435f3: mov eax, [ebp+0x8]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow s0 here (length comes from the packet, no capacity check; X8)
      outSenderName[edx] = cl;
      edi = edi + 1;                                // 0x4435f6: inc edi
      ebx = ebx + 1;                                // 0x4435f7: inc ebx
    } while (ebx < var_14);                         // 0x4435f8..0x4435fb: cmp ebx, [ebp-0x14]; jl 0x4435e9 (signed)
  }
  outSenderName[ebx] = 0;                                      // 0x4435fd..0x443600: mov ecx, [ebp+0x8]; mov byte [ecx+ebx], 0x0
  esi = (esi + (var_14 + 1)) | 0;                   // 0x443604..0x443608: ecx = [ebp-0x14]; inc ecx; add esi, ecx

  // ---- length of string 2 ----
  const var_4 = esi;                                // 0x44360a..0x443613: ecx = this+esi+8; [ebp-0x4] = ecx
  var_14 = atol(cadd(buf, esi));              // 0x443612..0x44361b: push ecx; call sub_46b340 (atol); [ebp-0x14] = eax
  ebx = 0;                                          // 0x44361e: xor ebx, ebx  (add esp, 0x4 @0x443620)
  if (cbyte(buf, var_4) !== ebx) {                  // 0x443623..0x443628: ecx = [ebp-0x4]; cmp byte [ecx], bl; jne 0x44370d
    let p = esi;                                    // 0x44370d..0x443712: eax = esi + [ebp-0x18] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443715..0x443718: cmp byte [eax], 0x20; jne 0x44371b
        ebx = ebx + 1;                              // 0x44371a: inc ebx
      }
      p = p + 1;                                    // 0x44371b: inc eax
      esi = esi + 1;                                // 0x44371c: inc esi
      if (uge(ebx, 1)) break;                       // 0x44371d..0x443720: cmp ebx, 0x1; jae 0x44362e (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443726..0x443729: cmp byte [eax], 0x0; jne 0x443715
    }                                               // 0x44372b: jmp 0x44362e
  }
  if (ebx !== 1) return 0;                          // 0x44362e..0x443631: cmp ebx, 0x1; jne 0x4436bf
  if (cbyte(buf, esi) === 0) return 0;              // 0x443637..0x44363f: cmp byte [ecx+esi+0x8], 0x0; je 0x4436bf

  // ---- string 2: var_14 bytes -> s1, NUL-terminated ----
  ebx = 0;                                          // 0x443641: xor ebx, ebx
  if (var_14 > ebx) {                               // 0x443643..0x443646: cmp [ebp-0x14], ebx; jle 0x44366c (signed)
    let edi = esi;                                  // 0x443648..0x44364f: eax = this+esi; edi = eax + 8
    const var_c = esi;                              // 0x443652..0x443655: lea ecx, [eax+0x8]; [ebp-0xc] = ecx
    do {
      const cl = cbyte(buf, edi);                   // 0x443658: mov cl, byte [edi]
      const edx = edi - var_c;                      // 0x44365a..0x44365c: edx = edi - [ebp-0xc]
      // 0x44365f..0x443662: mov eax, [ebp+0xc]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow s1 here (length comes from the packet, no capacity check; X8)
      outText[edx] = cl;
      edi = edi + 1;                                // 0x443665: inc edi
      ebx = ebx + 1;                                // 0x443666: inc ebx
    } while (ebx < var_14);                         // 0x443667..0x44366a: cmp ebx, [ebp-0x14]; jl 0x443658 (signed)
  }
  outText[ebx] = 0;                                      // 0x44366c..0x44366f: mov ecx, [ebp+0xc]; mov byte [ecx+ebx], 0x0
  esi = (esi + (var_14 + 1)) | 0;                   // 0x443673..0x443677: ecx = [ebp-0x14]; inc ecx; add esi, ecx

  // ---- optional trailing int ----
  ebx = 0;                                          // 0x443679: xor ebx, ebx
  const arg_10 = 0;                                 // 0x44367b: mov [ebp+0x10], ebx — s2's slot is overwritten with 0
  if (cbyte(buf, esi) !== ebx) {                    // 0x44367e..0x443685: cmp byte [ecx+esi+0x8], bl; jne 0x443730
    let p = esi;                                    // 0x443730..0x443734: eax = esi + ecx + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443737..0x44373a: cmp byte [eax], 0x20; jne 0x44373d
        ebx = ebx + 1;                              // 0x44373c: inc ebx
      }
      p = p + 1;                                    // 0x44373d: inc eax
      esi = esi + 1;                                // 0x44373e: inc esi
      if (uge(ebx, 1)) break;                       // 0x44373f..0x443742: cmp ebx, 0x1; jae 0x44368b (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443748..0x44374b: cmp byte [eax], 0x0; jne 0x443737
    }                                               // 0x44374d: jmp 0x44368b
  }
  if (ebx === 1) {                                  // 0x44368b..0x44368e: cmp ebx, 0x1; jne 0x4436b1
    if (cbyte(buf, esi) !== 0) {                    // 0x443690..0x443698: cmp byte [ecx+esi+0x8], 0x0; je 0x4436b1
      // 0x44369a..0x4436a3: eax = this+esi+8; push eax; call sub_46c9dc (atoi)
      eax = atoi(cadd(buf, esi));
      // 0x4436a8..0x4436ab: mov ecx, [ebp+0x10]; mov word [ecx], ax — ecx is arg_10 = 0 (PseudoC: `*0 = ...`).
      // UNVERIFIED: the original stores a word to address 0 here (access violation in Win32); a store
      // through NULL cannot be represented, so the port throws.
      throw new Error('sub_443550: word store through NULL at 0x4436ab (arg_10 = ' + arg_10 + ', ax = ' + (eax & 0xffff) + ')');
    }
  }
  return 1;                                         // 0x4436b1: mov eax, 0x1; ret 0xc
}

// Port of sub_443752 — PseudoC-result/sub_443752.c; ghidra fcn.00443752.c; disasm 0x443752
// __thiscall (ecx = CPacket, s0 = int16 out-param, s1 = int32 out-param). Parses a type-11 message
// "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
/** Parses a type-11 ping control packet into player id and send tick. */
export function parsePingMessage(packet, outPlayerId, outSendTick) {
  const edi = packet;                                  // 0x443759: mov edi, ecx
  let esi = 1;                                      // 0x44375b: mov esi, 0x1
  let ebx = 0;                                      // 0x443760: xor ebx, ebx
  let eax = edi.getControlMessageType();                        // 0x443762..0x443764: mov ecx, edi; call sub_443fd0
  if (eax !== 0xb) {                                // 0x443769..0x44376c: cmp eax, 0xb; jne 0x4437d4
    return 0;                                       // 0x4437d4: xor eax, eax; ret 0x8
  }
  const buf = edi.field_0x8;                        // this + 8 (payload base)
  if (cbyte(buf, 1) !== ebx) {                      // 0x44376e..0x443771: cmp byte [edi+0x9], bl; jne 0x4437df
    let p = 1;                                      // 0x4437df: lea ecx, [edi+0x9]
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4437e2..0x4437e5: cmp byte [ecx], 0x20; jne 0x4437e8
        ebx = ebx + 1;                              // 0x4437e7: inc ebx
      }
      p = p + 1;                                    // 0x4437e8: inc ecx
      esi = esi + 1;                                // 0x4437e9: inc esi
      if (uge(ebx, 2)) break;                       // 0x4437ea..0x4437ed: cmp ebx, 0x2; jae 0x443773 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4437ef..0x4437f2: cmp byte [ecx], 0x0; jne 0x4437e2
    }                                               // 0x4437f4: jmp 0x443773
  }
  if (ebx !== 2) return 0;                          // 0x443773..0x443776: cmp ebx, 0x2; jne 0x4437d4
  if (cbyte(buf, esi) === 0) return 0;              // 0x443778..0x44377d: cmp byte [edi+esi+0x8], 0x0; je 0x4437d4

  const var_4 = esi;                                // 0x44377f..0x443787: ecx = edi+esi+8; [ebp-0x4] = ecx
  eax = atoi(cadd(buf, esi));                 // 0x443786..0x44378a: push ecx; call sub_46c9dc (atoi)
  outPlayerId.set((eax << 16) >> 16);                        // 0x44378f..0x443792: mov ecx, [ebp+0x8]; mov word [ecx], ax
  ebx = 0;                                          // 0x443795: xor ebx, ebx  (add esp, 0x4 @0x443797)
  if (cbyte(buf, var_4) !== ebx) {                  // 0x44379a..0x44379f: ecx = [ebp-0x4]; cmp byte [ecx], bl; jne 0x4437f9
    let p = esi;                                    // 0x4437f9..0x4437fd: ecx = esi + edi + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443800..0x443803: cmp byte [ecx], 0x20; jne 0x443806
        ebx = ebx + 1;                              // 0x443805: inc ebx
      }
      p = p + 1;                                    // 0x443806: inc ecx
      esi = esi + 1;                                // 0x443807: inc esi
      if (uge(ebx, 1)) break;                       // 0x443808..0x44380b: cmp ebx, 0x1; jae 0x4437a1 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x44380d..0x443810: cmp byte [ecx], 0x0; jne 0x443800
    }                                               // 0x443812: jmp 0x4437a1
  }
  if (ebx !== 1) return 0;                          // 0x4437a1..0x4437a8: mov ecx, 0x1; cmp ebx, ecx; jne 0x4437d4
  if (cbyte(buf, esi) === 0) return 0;              // 0x4437aa..0x4437af: cmp byte [edi+esi+0x8], 0x0; je 0x4437d4

  eax = atol(cadd(buf, esi));                 // 0x4437b1..0x4437b9: edx = edi+esi+8; push edx; call sub_46b340 (atol)
  outSendTick.set(eax | 0);                                  // 0x4437be..0x4437c1: mov ecx, [ebp+0xc]; mov dword [ecx], eax
  return 1;                                         // 0x4437c6: mov eax, 0x1; ret 0x8
}

// Port of sub_443814 — PseudoC-result/sub_443814.c; ghidra fcn.00443814.c; disasm 0x443814
// __thiscall (ecx = CPacket, s0 = int16 out-param, s1 = int32 out-param). Same as sub_443752 for a type-12
// message "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
/** Parses a type-12 ping reply control packet into player id and echoed tick. */
export function parsePingReplyMessage(packet, outPlayerId, outEchoedTick) {
  const edi = packet;                                  // 0x44381b: mov edi, ecx
  let esi = 1;                                      // 0x44381d: mov esi, 0x1
  let ebx = 0;                                      // 0x443822: xor ebx, ebx
  let eax = edi.getControlMessageType();                        // 0x443824..0x443826: mov ecx, edi; call sub_443fd0
  if (eax !== 0xc) {                                // 0x44382b..0x44382e: cmp eax, 0xc; jne 0x443896
    return 0;                                       // 0x443896: xor eax, eax; ret 0x8
  }
  const buf = edi.field_0x8;                        // this + 8 (payload base)
  if (cbyte(buf, 1) !== ebx) {                      // 0x443830..0x443833: cmp byte [edi+0x9], bl; jne 0x4438a1
    let p = 1;                                      // 0x4438a1: lea ecx, [edi+0x9]
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4438a4..0x4438a7: cmp byte [ecx], 0x20; jne 0x4438aa
        ebx = ebx + 1;                              // 0x4438a9: inc ebx
      }
      p = p + 1;                                    // 0x4438aa: inc ecx
      esi = esi + 1;                                // 0x4438ab: inc esi
      if (uge(ebx, 2)) break;                       // 0x4438ac..0x4438af: cmp ebx, 0x2; jae 0x443835 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4438b1..0x4438b4: cmp byte [ecx], 0x0; jne 0x4438a4
    }                                               // 0x4438b6: jmp 0x443835
  }
  if (ebx !== 2) return 0;                          // 0x443835..0x443838: cmp ebx, 0x2; jne 0x443896
  if (cbyte(buf, esi) === 0) return 0;              // 0x44383a..0x44383f: cmp byte [edi+esi+0x8], 0x0; je 0x443896

  const var_4 = esi;                                // 0x443841..0x443849: ecx = edi+esi+8; [ebp-0x4] = ecx
  eax = atoi(cadd(buf, esi));                 // 0x443848..0x44384c: push ecx; call sub_46c9dc (atoi)
  outPlayerId.set((eax << 16) >> 16);                        // 0x443851..0x443854: mov ecx, [ebp+0x8]; mov word [ecx], ax
  ebx = 0;                                          // 0x443857: xor ebx, ebx  (add esp, 0x4 @0x443859)
  if (cbyte(buf, var_4) !== ebx) {                  // 0x44385c..0x443861: ecx = [ebp-0x4]; cmp byte [ecx], bl; jne 0x4438bb
    let p = esi;                                    // 0x4438bb..0x4438bf: ecx = esi + edi + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x4438c2..0x4438c5: cmp byte [ecx], 0x20; jne 0x4438c8
        ebx = ebx + 1;                              // 0x4438c7: inc ebx
      }
      p = p + 1;                                    // 0x4438c8: inc ecx
      esi = esi + 1;                                // 0x4438c9: inc esi
      if (uge(ebx, 1)) break;                       // 0x4438ca..0x4438cd: cmp ebx, 0x1; jae 0x443863 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x4438cf..0x4438d2: cmp byte [ecx], 0x0; jne 0x4438c2
    }                                               // 0x4438d4: jmp 0x443863
  }
  if (ebx !== 1) return 0;                          // 0x443863..0x44386a: mov ecx, 0x1; cmp ebx, ecx; jne 0x443896
  if (cbyte(buf, esi) === 0) return 0;              // 0x44386c..0x443871: cmp byte [edi+esi+0x8], 0x0; je 0x443896

  eax = atol(cadd(buf, esi));                 // 0x443873..0x44387b: edx = edi+esi+8; push edx; call sub_46b340 (atol)
  outEchoedTick.set(eax | 0);                                  // 0x443880..0x443883: mov ecx, [ebp+0xc]; mov dword [ecx], eax
  return 1;                                         // 0x443888: mov eax, 0x1; ret 0x8
}

// Port of sub_4438d6 — PseudoC-result/sub_4438d6.c; ghidra fcn.004438d6.c; disasm 0x4438d6
// __thiscall (ecx = CPacket, s0 = int16 out-param). Same as sub_4431c0 for a type-6 message: skip past the
// second space and store atoi of the rest into *s0; returns 1, else 0.
/** Parses a "-1 6 <id>" kick-player control packet into an int16 player id. */
export function parseKickPlayerMessage(packet, outPlayerId) {
  const edi = packet;                                  // 0x4438dc: mov edi, ecx
  let esi = 1;                                      // 0x4438de: mov esi, 0x1
  let ebx = 0;                                      // 0x4438e3: xor ebx, ebx
  const eax = edi.getControlMessageType();                      // 0x4438e5..0x4438e7: mov ecx, edi; call sub_443fd0
  if (eax !== 6) {                                  // 0x4438ec..0x4438ef: cmp eax, 0x6; jne 0x443904
    return 0;                                       // 0x443904: xor eax, eax; ret 0x4
  }
  if (cbyte(edi.field_0x8, 1) !== ebx) {            // 0x4438f1..0x4438f4: cmp byte [edi+0x9], bl; jne 0x44390d
    let p = 1;                                      // 0x44390d: lea ecx, [edi+0x9]
    for (;;) {
      if (cbyte(edi.field_0x8, p) === 0x20) {       // 0x443910..0x443913: cmp byte [ecx], 0x20; jne 0x443916
        ebx = ebx + 1;                              // 0x443915: inc ebx
      }
      p = p + 1;                                    // 0x443916: inc ecx
      esi = esi + 1;                                // 0x443917: inc esi
      if (uge(ebx, 2)) break;                       // 0x443918..0x44391b: cmp ebx, 0x2; jae 0x4438f6 (unsigned)
      if (cbyte(edi.field_0x8, p) === 0) break;     // 0x44391d..0x443920: cmp byte [ecx], 0x0; jne 0x443910
    }                                               // 0x443922: jmp 0x4438f6
  }
  if (ebx !== 2) {                                  // 0x4438f6..0x4438f9: cmp ebx, 0x2; jne 0x443904
    return 0;                                       // 0x443904: xor eax, eax
  }
  // 0x4438fb..0x443902: mov ecx, edi; add ecx, esi; add ecx, 0x8; jne 0x443924 — the pointer this+esi+8 is
  // tested against NULL (it never is one).
  const ptr = cadd(edi.field_0x8, esi);
  if (ptr !== 0) {
    // 0x443924..0x44392c: ecx = edi + esi + 8; push ecx; call sub_46c9dc (atoi); add esp, 0x4 @0x443937
    const ax = atoi(cadd(edi.field_0x8, esi));
    outPlayerId.set((ax << 16) >> 16);                       // 0x443931..0x443934: mov ecx, [ebp+0x8]; mov word [ecx], ax
    return 1;                                       // 0x44393a: mov eax, 0x1; ret 0x4
  }
  return 0;                                         // 0x443904: xor eax, eax; ret 0x4
}

// Port of sub_443946 — PseudoC-result/sub_443946.c; ghidra fcn.00443946.c; disasm 0x443946
// __thiscall (ecx = CPacket; s0, s1 = char* out-buffers). Parses a type-5 message
// "<x> <x> <len> <s0 bytes> <len> <s1 bytes>" (both strings copied byte by byte and NUL-terminated).
// Returns 1 on success, else 0.
/** Parses a type-5 chat control packet into sender name and text strings. */
export function parseChatMessage(packet, outSenderName, outText) {
  const var_18 = packet;                               // 0x44394f: mov [ebp-0x18], ecx
  let esi = 1;                                      // 0x443952: mov esi, 0x1
  let ebx = 0;                                      // 0x443957: xor ebx, ebx
  const eax = var_18.getControlMessageType();                   // 0x443959..0x44395c: mov ecx, [ebp-0x18]; call sub_443fd0
  if (eax !== 5) {                                  // 0x443961..0x443964: cmp eax, 0x5; jne 0x443a73
    return 0;                                       // 0x443a73: xor eax, eax; ret 0x8
  }
  const buf = var_18.field_0x8;                     // this + 8 (payload base)
  if (cbyte(buf, 1) !== ebx) {                      // 0x44396a..0x443970: cmp byte [ecx+0x9], bl; jne 0x443a7e
    let p = 1;                                      // 0x443a7e..0x443a80: mov eax, ecx; add eax, 0x9
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443a83..0x443a86: cmp byte [eax], 0x20; jne 0x443a89
        ebx = ebx + 1;                              // 0x443a88: inc ebx
      }
      p = p + 1;                                    // 0x443a89: inc eax
      esi = esi + 1;                                // 0x443a8a: inc esi
      if (uge(ebx, 2)) break;                       // 0x443a8b..0x443a8e: cmp ebx, 0x2; jae 0x443976 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443a94..0x443a97: cmp byte [eax], 0x0; jne 0x443a83
    }                                               // 0x443a99: jmp 0x443976
  }
  if (ebx !== 2) return 0;                          // 0x443976..0x443979: cmp ebx, 0x2; jne 0x443a73
  if (cbyte(buf, esi) === 0) return 0;              // 0x44397f..0x443987: cmp byte [ecx+esi+0x8], 0x0; je 0x443a73

  // ---- length of string 1 ----
  const var_8 = esi;                                // 0x44398d..0x443996: ecx = this+esi+8; [ebp-0x8] = ecx
  let var_14 = atol(cadd(buf, esi));          // 0x443995..0x44399e: push ecx; call sub_46b340 (atol); [ebp-0x14] = eax
  ebx = 0;                                          // 0x4439a1: xor ebx, ebx  (add esp, 0x4 @0x4439a3)
  if (cbyte(buf, var_8) !== ebx) {                  // 0x4439a6..0x4439ab: ecx = [ebp-0x8]; cmp byte [ecx], bl; jne 0x443a9e
    let p = esi;                                    // 0x443a9e..0x443aa3: eax = esi + [ebp-0x18] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443aa6..0x443aa9: cmp byte [eax], 0x20; jne 0x443aac
        ebx = ebx + 1;                              // 0x443aab: inc ebx
      }
      p = p + 1;                                    // 0x443aac: inc eax
      esi = esi + 1;                                // 0x443aad: inc esi
      if (uge(ebx, 1)) break;                       // 0x443aae..0x443ab1: cmp ebx, 0x1; jae 0x4439b1 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443ab7..0x443aba: cmp byte [eax], 0x0; jne 0x443aa6
    }                                               // 0x443abc: jmp 0x4439b1
  }
  if (ebx !== 1) return 0;                          // 0x4439b1..0x4439b4: cmp ebx, 0x1; jne 0x443a73
  if (cbyte(buf, esi) === 0) return 0;              // 0x4439ba..0x4439c2: cmp byte [ecx+esi+0x8], 0x0; je 0x443a73

  // ---- string 1: var_14 bytes -> s0, NUL-terminated ----
  ebx = 0;                                          // 0x4439c8: xor ebx, ebx
  if (var_14 > ebx) {                               // 0x4439ca..0x4439cd: cmp [ebp-0x14], ebx; jle 0x4439f3 (signed)
    let edi = esi;                                  // 0x4439cf..0x4439d6: eax = this+esi; edi = eax + 8
    const var_10 = esi;                             // 0x4439d9..0x4439dc: lea ecx, [eax+0x8]; [ebp-0x10] = ecx
    do {
      const cl = cbyte(buf, edi);                   // 0x4439df: mov cl, byte [edi]
      const edx = edi - var_10;                     // 0x4439e1..0x4439e3: edx = edi - [ebp-0x10]
      // 0x4439e6..0x4439e9: mov eax, [ebp+0x8]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow s0 here (length comes from the packet, no capacity check; X8)
      outSenderName[edx] = cl;
      edi = edi + 1;                                // 0x4439ec: inc edi
      ebx = ebx + 1;                                // 0x4439ed: inc ebx
    } while (ebx < var_14);                         // 0x4439ee..0x4439f1: cmp ebx, [ebp-0x14]; jl 0x4439df (signed)
  }
  outSenderName[ebx] = 0;                                      // 0x4439f3..0x4439f6: mov ecx, [ebp+0x8]; mov byte [ecx+ebx], 0x0
  esi = (esi + (var_14 + 1)) | 0;                   // 0x4439fa..0x4439fe: ecx = [ebp-0x14]; inc ecx; add esi, ecx

  // ---- length of string 2 ----
  const var_4 = esi;                                // 0x443a00..0x443a09: ecx = this+esi+8; [ebp-0x4] = ecx
  var_14 = atol(cadd(buf, esi));              // 0x443a08..0x443a11: push ecx; call sub_46b340 (atol); [ebp-0x14] = eax
  ebx = 0;                                          // 0x443a14: xor ebx, ebx  (add esp, 0x4 @0x443a16)
  if (cbyte(buf, var_4) !== ebx) {                  // 0x443a19..0x443a1e: ecx = [ebp-0x4]; cmp byte [ecx], bl; jne 0x443ac1
    let p = esi;                                    // 0x443ac1..0x443ac6: eax = esi + [ebp-0x18] + 0x8
    for (;;) {
      if (cbyte(buf, p) === 0x20) {                 // 0x443ac9..0x443acc: cmp byte [eax], 0x20; jne 0x443acf
        ebx = ebx + 1;                              // 0x443ace: inc ebx
      }
      p = p + 1;                                    // 0x443acf: inc eax
      esi = esi + 1;                                // 0x443ad0: inc esi
      if (uge(ebx, 1)) break;                       // 0x443ad1..0x443ad4: cmp ebx, 0x1; jae 0x443a24 (unsigned)
      if (cbyte(buf, p) === 0) break;               // 0x443ada..0x443add: cmp byte [eax], 0x0; jne 0x443ac9
    }                                               // 0x443adf: jmp 0x443a24
  }
  if (ebx !== 1) return 0;                          // 0x443a24..0x443a27: cmp ebx, 0x1; jne 0x443a73
  if (cbyte(buf, esi) === 0) return 0;              // 0x443a29..0x443a31: cmp byte [ecx+esi+0x8], 0x0; je 0x443a73

  // ---- string 2: var_14 bytes -> s1, NUL-terminated ----
  ebx = 0;                                          // 0x443a33: xor ebx, ebx
  if (var_14 > ebx) {                               // 0x443a35..0x443a38: cmp [ebp-0x14], ebx; jle 0x443a5e (signed)
    let edi = esi;                                  // 0x443a3a..0x443a41: eax = this+esi; edi = eax + 8
    const var_c = esi;                              // 0x443a44..0x443a47: lea ecx, [eax+0x8]; [ebp-0xc] = ecx
    do {
      const cl = cbyte(buf, edi);                   // 0x443a4a: mov cl, byte [edi]
      const edx = edi - var_c;                      // 0x443a4c..0x443a4e: edx = edi - [ebp-0xc]
      // 0x443a51..0x443a54: mov eax, [ebp+0xc]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow s1 here (length comes from the packet, no capacity check; X8)
      outText[edx] = cl;
      edi = edi + 1;                                // 0x443a57: inc edi
      ebx = ebx + 1;                                // 0x443a58: inc ebx
    } while (ebx < var_14);                         // 0x443a59..0x443a5c: cmp ebx, [ebp-0x14]; jl 0x443a4a (signed)
  }
  outText[ebx] = 0;                                      // 0x443a5e..0x443a61: mov eax, [ebp+0xc]; mov byte [eax+ebx], 0x0
  return 1;                                         // 0x443a65: mov eax, 0x1; ret 0x8
}
