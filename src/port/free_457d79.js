// free_457d79.js — free functions (no owning class per _owners_final.json), batch B_457d79.
// Strict port of: sub_457d79, sub_458edc (fragment, throwing stub), sub_45a230, sub_45a320, sub_45a440, sub_45a530,
// sub_45a560, sub_45a593, sub_45a6e0, sub_45a710, sub_45a908, sub_45aa08, sub_45c2f8, sub_45c443, sub_45c5e0,
// sub_45d060, sub_45d080, sub_45dd50, sub_45df10, sub_45dfb1.
//
// Representations used in this file:
//  - sub_457d79: s0 and s1 are uint8 grids passed as byte typed arrays (Uint8Array or a subarray of one); `p[k]` is
//    C `p[k]`. Only caller: sub_447870 @0x4478df (push esi; push 0x4e3058), so s0 = sub_447870's arg2 grid and
//    s1 = G.data_4e3058 (_globals.md 0x4e3058: uint8[31*31] scratch grid). It touches s0[0..0x50] (9*9 bytes).
//  - Packet methods (sub_45a230 .. sub_45aa08): ecx is a CPacket / CPacketAck (Network.md §CPacket, §CPacketAck;
//    _layouts.json "CPacket": field_0x8 = u8[256] payload, field_0x108 = int32 length). The payload byte at +0x8
//    is the text length and the text starts at +0x9, so C `this + 0x9` is `this.field_0x8.subarray(1)` and
//    C `this + 0x8 + k` is `this.field_0x8[k]`.
//  - Caller stack locals whose address is passed as an out-parameter (sub_45a230, sub_45a320, sub_45a530,
//    sub_45a6e0, sub_45a908) are refs: the callee writes through `.set()` with the width of its own store.
//  - sscanf (sub_46a404) out-params are localRef cells of the callee's stack dwords (crt.js stores through `.set`).
//  - sub_45dd50 / sub_45df10 / sub_45dfb1 work on an object with no _layouts.json entry (see each header).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { lo16s, localRef, rd16s, rd32, ult, unported } from "../runtime/mem.js";
import { Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CNetPlayerSlot, CPacketAck } from "./classes.ts";
import { crtOperatorDelete, crtVecDtor, memmove, memset, sprintf, sscanf, strcmp, strlen } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { destroyReliableMessageList, initReliableMessageList, loadChatSurfaces, updateChatPresence } from "./free_45dff0.js";
import { destroyChatLineList, destroyPlayerList, initChatLineList, initPlayerList } from "./free_45f460.js";
// </imports>

// Original: sub_457d79 at 0x457d79
// cdecl (caller cleanup, 2 slots; _abi.json params [s0, s1]): s0 = dst grid ([ebp+8]), s1 = mask grid ([ebp+0xc]).
// Straight-line code, no branches: 81 byte stores into s0 (a 9x9 grid, row stride 9), each
// `s0[k] = <and/or of bytes of s0 and s1>` or a constant. The `enter 0x70` frame only holds cached element pointers
// (s0 + off / s1 + off) that the code reloads into registers; they carry no state beyond those addresses. Every
// byte load reads s0/s1 memory at the point of the original load, and no load is separated from the store that
// consumes it by a store to the same address (checked mechanically over 0x457d80..0x4581f4, assuming s0 and s1 do
// not alias — true for the only call site), so each statement below reads exactly the bytes the original reads.
// Statements are in the original store order; each comment gives the instruction range ending at its
// `mov byte ptr [...]` store.
/** Unrolled 9x9 visibility spread for radius 4: a cell is visible if a see-through inner neighbour is. */
export function propagateVisibilityRadius4(visBuffer, seeThroughGrid) {
  visBuffer[0x1e] = 1; // 0x457d80..0x457d88
  visBuffer[0x27] = 1; // 0x457d8a..0x457d90
  visBuffer[0x30] = 1; // 0x457d92..0x457d98
  visBuffer[0x1f] = 1; // 0x457d9a..0x457da0
  visBuffer[0x28] = 1; // 0x457da2..0x457da5
  visBuffer[0x31] = 1; // 0x457da8..0x457dab
  visBuffer[0x20] = 1; // 0x457dad..0x457db6
  visBuffer[0x29] = 1; // 0x457db8..0x457dc1
  visBuffer[0x32] = 1; // 0x457dc3..0x457dcc
  visBuffer[0x14] = visBuffer[0x1e] & seeThroughGrid[0x1e]; // 0x457dce..0x457de7
  visBuffer[0x18] = visBuffer[0x20] & seeThroughGrid[0x20]; // 0x457de9..0x457e02
  visBuffer[0x1d] = (visBuffer[0x1e] & seeThroughGrid[0x1e]) | (visBuffer[0x27] & seeThroughGrid[0x27]); // 0x457e04..0x457e26
  visBuffer[0x21] = (visBuffer[0x20] & seeThroughGrid[0x20]) | (visBuffer[0x29] & seeThroughGrid[0x29]); // 0x457e28..0x457e4d
  visBuffer[0x26] = visBuffer[0x27] & seeThroughGrid[0x27]; // 0x457e4f..0x457e62
  visBuffer[0x2a] = visBuffer[0x29] & seeThroughGrid[0x29]; // 0x457e64..0x457e74
  visBuffer[0x2f] = (visBuffer[0x27] & seeThroughGrid[0x27]) | (visBuffer[0x30] & seeThroughGrid[0x30]); // 0x457e76..0x457e98
  visBuffer[0x33] = (visBuffer[0x29] & seeThroughGrid[0x29]) | (visBuffer[0x32] & seeThroughGrid[0x32]); // 0x457e9a..0x457ebf
  visBuffer[0x38] = visBuffer[0x30] & seeThroughGrid[0x30]; // 0x457ec1..0x457ed1
  visBuffer[0x3c] = visBuffer[0x32] & seeThroughGrid[0x32]; // 0x457ed3..0x457ee3
  visBuffer[0x15] = (visBuffer[0x1e] & seeThroughGrid[0x1e]) | (visBuffer[0x1f] & seeThroughGrid[0x1f]); // 0x457ee5..0x457f07
  visBuffer[0x39] = (visBuffer[0x30] & seeThroughGrid[0x30]) | (visBuffer[0x31] & seeThroughGrid[0x31]); // 0x457f09..0x457f25
  visBuffer[0x16] = visBuffer[0x1f] & seeThroughGrid[0x1f]; // 0x457f27..0x457f34
  visBuffer[0x3a] = visBuffer[0x31] & seeThroughGrid[0x31]; // 0x457f36..0x457f46
  visBuffer[0x17] = (visBuffer[0x20] & seeThroughGrid[0x20]) | (visBuffer[0x1f] & seeThroughGrid[0x1f]); // 0x457f48..0x457f61
  visBuffer[0x3b] = (visBuffer[0x32] & seeThroughGrid[0x32]) | (visBuffer[0x31] & seeThroughGrid[0x31]); // 0x457f63..0x457f7c
  visBuffer[0xa] = 0; // 0x457f7e..0x457f83
  visBuffer[0x10] = 0; // 0x457f86
  visBuffer[0x13] = (visBuffer[0x14] & seeThroughGrid[0x14]) | (visBuffer[0x1d] & seeThroughGrid[0x1d]); // 0x457f89..0x457fab
  visBuffer[0x19] = (visBuffer[0x18] & seeThroughGrid[0x18]) | (visBuffer[0x21] & seeThroughGrid[0x21]); // 0x457fae..0x457fd3
  visBuffer[0x1c] = (visBuffer[0x1d] & seeThroughGrid[0x1d]) | (visBuffer[0x26] & seeThroughGrid[0x26]); // 0x457fd6..0x457fef
  visBuffer[0x22] = (visBuffer[0x21] & seeThroughGrid[0x21]) | (visBuffer[0x2a] & seeThroughGrid[0x2a]); // 0x457ff2..0x45800b
  visBuffer[0x25] = visBuffer[0x26] & seeThroughGrid[0x26]; // 0x45800e..0x458015
  visBuffer[0x2b] = visBuffer[0x2a] & seeThroughGrid[0x2a]; // 0x458018..0x45801f
  visBuffer[0x2e] = (visBuffer[0x26] & seeThroughGrid[0x26]) | (visBuffer[0x2f] & seeThroughGrid[0x2f]); // 0x458022..0x45803b
  visBuffer[0x34] = (visBuffer[0x2a] & seeThroughGrid[0x2a]) | (visBuffer[0x33] & seeThroughGrid[0x33]); // 0x45803e..0x458057
  visBuffer[0x37] = (visBuffer[0x2f] & seeThroughGrid[0x2f]) | (visBuffer[0x38] & seeThroughGrid[0x38]); // 0x45805a..0x458073
  visBuffer[0x3d] = (visBuffer[0x33] & seeThroughGrid[0x33]) | (visBuffer[0x3c] & seeThroughGrid[0x3c]); // 0x458076..0x45808f
  visBuffer[0x40] = 0; // 0x458092
  visBuffer[0x46] = 0; // 0x458096
  visBuffer[0xb] = (visBuffer[0x14] & seeThroughGrid[0x14]) | (visBuffer[0x15] & seeThroughGrid[0x15]); // 0x45809a..0x4580b3
  visBuffer[0x41] = (visBuffer[0x38] & seeThroughGrid[0x38]) | (visBuffer[0x39] & seeThroughGrid[0x39]); // 0x4580b6..0x4580cc
  visBuffer[0xc] = (visBuffer[0x15] & seeThroughGrid[0x15]) | (visBuffer[0x16] & seeThroughGrid[0x16]); // 0x4580cf..0x4580e8
  visBuffer[0x42] = (visBuffer[0x39] & seeThroughGrid[0x39]) | (visBuffer[0x3a] & seeThroughGrid[0x3a]); // 0x4580eb..0x458101
  visBuffer[0xd] = visBuffer[0x16] & seeThroughGrid[0x16]; // 0x458104..0x45810b
  visBuffer[0x43] = visBuffer[0x3a] & seeThroughGrid[0x3a]; // 0x45810e..0x458112
  visBuffer[0xe] = (visBuffer[0x17] & seeThroughGrid[0x17]) | (visBuffer[0x16] & seeThroughGrid[0x16]); // 0x458115..0x45812e
  visBuffer[0x44] = (visBuffer[0x3b] & seeThroughGrid[0x3b]) | (visBuffer[0x3a] & seeThroughGrid[0x3a]); // 0x458131..0x45814a
  visBuffer[0xf] = (visBuffer[0x18] & seeThroughGrid[0x18]) | (visBuffer[0x17] & seeThroughGrid[0x17]); // 0x45814d..0x458163
  visBuffer[0x45] = (visBuffer[0x3c] & seeThroughGrid[0x3c]) | (visBuffer[0x3b] & seeThroughGrid[0x3b]); // 0x458166..0x458176
  visBuffer[0x0] = 0; // 0x458179
  visBuffer[0x8] = 0; // 0x45817c
  visBuffer[0x9] = 0; // 0x458180
  visBuffer[0x11] = 0; // 0x458184
  visBuffer[0x12] = 0; // 0x458188
  visBuffer[0x1a] = 0; // 0x45818c
  visBuffer[0x1b] = 0; // 0x458190
  visBuffer[0x23] = 0; // 0x458194
  visBuffer[0x24] = 0; // 0x458198
  visBuffer[0x2c] = 0; // 0x45819c
  visBuffer[0x2d] = 0; // 0x4581a0
  visBuffer[0x35] = 0; // 0x4581a4
  visBuffer[0x36] = 0; // 0x4581a8
  visBuffer[0x3e] = 0; // 0x4581ac
  visBuffer[0x3f] = 0; // 0x4581b0
  visBuffer[0x47] = 0; // 0x4581b4
  visBuffer[0x48] = 0; // 0x4581b8
  visBuffer[0x50] = 0; // 0x4581bc
  visBuffer[0x1] = 0; // 0x4581c0
  visBuffer[0x49] = 0; // 0x4581c4
  visBuffer[0x2] = 0; // 0x4581c8
  visBuffer[0x4a] = 0; // 0x4581cc
  visBuffer[0x3] = 0; // 0x4581d0
  visBuffer[0x4b] = 0; // 0x4581d4
  visBuffer[0x4] = 0; // 0x4581d8
  visBuffer[0x4c] = 0; // 0x4581dc
  visBuffer[0x5] = 0; // 0x4581e0
  visBuffer[0x4d] = 0; // 0x4581e4
  visBuffer[0x6] = 0; // 0x4581e8
  visBuffer[0x4e] = 0; // 0x4581ec
  visBuffer[0x7] = 0; // 0x4581f0
  visBuffer[0x4f] = 0; // 0x4581f4
  // 0x4581f8..0x4581fc: pop edi; pop esi; pop ebx; leave; ret
  // UNVERIFIED: eax at ret is the pointer s0 + 0x3c (0x458166 mov eax,[ebp-0x24], [ebp-0x24] = s0 + 0x3c from 0x457eda)
  // with al replaced by the byte stored to s0[0x45] ((s0[0x3c] & s1[0x3c]) | (s0[0x3b] & s1[0x3b]), 0x458166..0x458176);
  // a pointer with a replaced low byte is not representable. sub_447870 passes it on as its own eax
  // (0x4478e7: jmp 0x4478c6; ret), and no caller of sub_447870 (0x42357a, 0x42ab79, 0x4393f8) reads eax afterwards.
  return;
}

// Original: sub_458edc at 0x458edc
// Not a function: _abi.json "fragment_of": ["sub_458ce0"]. It is a jump-table case body inside sub_458ce0 (CPacket
// allocation, 0x458edc..0x458f2f, jumps back to 0x4590ea), reached only from that function's dispatch.
export const sub_458edc = unported('sub_458edc'); // fragment of sub_458ce0 (jump-table case), not an entry point

// Original: sub_45a230 at 0x45a230
// __thiscall (ecx = CPacket, spilled @0x45a236), 3 stack slots (ret 0xc): s0 = byte out-ref, s1 = byte out-ref,
// s2 = word out-ref. Only caller: sub_458ce0 @0x458f43 (lea of its locals [ebp-0x28], [ebp-0x27], [ebp-0x26]).
// Parses the payload text with "%*d %*ld %u %u %d" (0x48de55, _globals.md) into three dword locals and stores
// their low byte / byte / word.
/** Parses a type-14 drop notice payload into slot id, drop turn and reason out-refs. */
export function parseDropNoticePacket(packet, outSlotId, outDropTurn, outReason) {
  const var_10 = packet;                               // 0x45a236: mov [ebp-0x10], ecx
  // UNVERIFIED: [ebp-0xc], [ebp-0x8], [ebp-0x4] are uninitialised stack dwords; when sscanf assigns fewer than three
  // fields the original stores stack garbage. The cells start at 0 here.
  const var_c = localRef(0);
  const var_8 = localRef(0);
  const var_4 = localRef(0);
  // 0x45a239..0x45a251: push &[ebp-4]; push &[ebp-8]; push &[ebp-0xc]; push 0x48de55; push this+9; call sub_46a404
  let eax = sscanf(var_10.field_0x8.subarray(1), 0x48de55, var_c, var_8, var_4);
  eax = (eax & ~0xff) | (var_c.get() & 0xff);        // 0x45a256: mov al, [ebp-0xc]
  outSlotId.set(var_c.get() & 0xff);                        // 0x45a259..0x45a25c: mov ecx, [ebp+8]; mov byte [ecx], al
  eax = (eax & ~0xff) | (var_8.get() & 0xff);        // 0x45a25e: mov al, [ebp-0x8]
  outDropTurn.set(var_8.get() & 0xff);                        // 0x45a261..0x45a264: mov ecx, [ebp+0xc]; mov byte [ecx], al
  eax = (eax & ~0xffff) | (var_4.get() & 0xffff);    // 0x45a266: mov ax, [ebp-0x4]
  outReason.set(var_4.get() & 0xffff);                      // 0x45a26a..0x45a26d: mov ecx, [ebp+0x10]; mov word [ecx], ax
  // 0x45a270..0x45a276: add esp, 0x14; ret 0xc. eax = upper half of the sscanf result | the word; the only caller
  // (0x458f48) does not read it.
  return eax | 0;
}

// Original: sub_45a320 at 0x45a320
// __thiscall (ecx = CPacket), 2 stack slots (ret 8): s0 = byte out-ref, s1 = byte out-ref. Only caller:
// sub_458ce0 @0x459077 (lea of its locals [ebp-0x1c], [ebp-0x1b]). Parses "%*d %*ld %u %u" (0x48de75), then builds
// a CPacketAck (new 0x134 + sub_45a000) and loads it (sub_443150) from the bytes that follow the text's NUL:
// length byte at this+0xa+len, data at this+0xb+len. Returns the new packet.
/** Parses a type-15 relay header and returns a new CPacketAck built from the embedded bytes. */
export function unwrapRelayedPacket(packet, outRecoveryPeerId, outSlotId) {
  const esi = packet;                                  // 0x45a329: mov esi, ecx
  // UNVERIFIED: [ebp-0x10], [ebp-0xc] are uninitialised stack dwords (garbage if sscanf does not assign them).
  const var_10 = localRef(0);
  const var_c = localRef(0);
  const var_8 = esi.field_0x8.subarray(1);           // 0x45a338..0x45a33c: lea ecx, [esi+9]; mov [ebp-0x8], ecx
  // 0x45a32b..0x45a33f: push &[ebp-0xc]; push &[ebp-0x10]; push 0x48de75; push ecx; call sub_46a404
  sscanf(var_8, 0x48de75, var_10, var_c);
  outRecoveryPeerId.set(var_10.get() & 0xff);                       // 0x45a344..0x45a34a: mov cl, [ebp-0x10]; mov byte [[ebp+8]], cl
  outSlotId.set(var_c.get() & 0xff);                        // 0x45a34c..0x45a352: mov cl, [ebp-0xc]; mov byte [[ebp+0xc]], cl
  const edi = strlen(var_8);                     // 0x45a354..0x45a35d: push [ebp-0x8]; call sub_469274; mov edi, eax
  // 0x45a35f..0x45a36c: push 0x134; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
  let ebx = new CPacketAck().initPacketAck(); // 0x45a372..0x45a379: ecx = ebx; call sub_45a000; mov ebx, eax
  const di = (edi << 16) >> 16;                      // 0x45a37b: movsx ecx, di
  // 0x45a37e..0x45a383: add ecx, esi; mov [ebp-0x4], ecx; movsx ecx, byte [ecx+0xa]  (C this+0xa+di = field_0x8[2+di])
  const len = (esi.field_0x8[2 + di] << 24) >> 24;
  // 0x45a387..0x45a391: push ecx; push [ebp-0x4]+0xb (C this+0xb+di = field_0x8 + 3+di); ecx = ebx; call sub_443150
  // (called even when ebx is NULL, as in the original)
  ebx.setPayloadBytes(esi.field_0x8.subarray(3 + di), len);
  // 0x45a396: add esp, 0x14 (sscanf 4 slots + strlen 1 slot)
  return ebx;                                        // 0x45a399..0x45a3a1: mov eax, ebx; ret 0x8
}

// Original: sub_45a440 at 0x45a440
// __thiscall (ecx = CPacket; _abi.json Q10: no direct call site), 1 stack slot (ret 4): s0 read as a word.
// Clears the payload and formats message type 2: sprintf(this+9, "%d %d 0 \n" (0x48de8d), 2, (int16)s0); stores the
// text length at +0x8 and length+1 at +0x108.
/** Clears the payload and formats a type-2 "%d %d 0" message with the given word value. */
export function buildMessageType2(packet, value) {
  const ebx = packet;                                  // 0x45a445: mov ebx, ecx
  memset(ebx.field_0x8, 0, 0x100);               // 0x45a447..0x45a452: push 0x100; push 0; push ebx+8; call sub_46b37c
  const var_4 = ebx.field_0x8.subarray(1);           // 0x45a463..0x45a467: lea eax, [ebx+9]; mov [ebp-0x4], eax
  // 0x45a457..0x45a46a: movsx eax, word [ebp+8]; push eax; push 2; push 0x48de8d; push eax(this+9); call sub_46956c
  sprintf(var_4, 0x48de8d, 2, lo16s(value));
  let eax = strlen(var_4);                       // 0x45a46f..0x45a473: push [ebp-0x4]; call sub_469274
  ebx.field_0x8[0] = eax & 0xff;                     // 0x45a478: mov byte [ebx+0x8], al
  eax = (((eax << 24) >> 24) + 1) | 0;               // 0x45a47b..0x45a47e: movsx eax, al; inc eax
  ebx.field_0x108 = eax;                             // 0x45a47f: mov [ebx+0x108], eax
  return eax;                                        // 0x45a485..0x45a48c: add esp, 0x20; ret 0x4
}

// Original: sub_45a530 at 0x45a530
// __thiscall (ecx = CPacket), 1 stack slot (ret 4): s0 = byte out-ref. Only caller: sub_4593e5 @0x459580.
// Parses "%*d %*d %d" (0x48de9e) and stores the low byte of the value.
/** Parses the third payload number ("%*d %*d %d") into a sequence byte out-ref. */
export function parseTurnEndSequence(packet, outSequence) {
  const var_8 = packet;                                // 0x45a536: mov [ebp-0x8], ecx
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const var_4 = localRef(0);
  // 0x45a539..0x45a549: push &[ebp-4]; push 0x48de9e; push this+9; call sub_46a404
  let eax = sscanf(var_8.field_0x8.subarray(1), 0x48de9e, var_4);
  eax = (eax & ~0xff) | (var_4.get() & 0xff);        // 0x45a54e: mov al, [ebp-0x4]
  outSequence.set(var_4.get() & 0xff);                        // 0x45a551..0x45a554: mov ecx, [ebp+8]; mov byte [ecx], al
  return eax | 0;                                    // 0x45a556..0x45a55c: add esp, 0xc; ret 0x4
}

// Original: sub_45a560 at 0x45a560
// __fastcall (ecx = CPacket), plain `ret`. Parses the message type ("%d", 0x48dea9); returns 1 if its low word is 4
// (acknowledge), else 0.
/** Returns 1 if the payload's message type is 4, else 0. */
export function isTurnEndPacket(packet) {
  const var_8 = packet;                                // 0x45a566: mov [ebp-0x8], ecx
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const var_4 = localRef(0);
  // 0x45a569..0x45a579: push &[ebp-4]; push 0x48dea9; push this+9; call sub_46a404; add esp, 0xc
  sscanf(var_8.field_0x8.subarray(1), 0x48dea9, var_4);
  let eax = 1;                                       // 0x45a586: mov eax, 0x1
  if ((var_4.get() & 0xffff) !== 4) {                // 0x45a581: cmp word [ebp-0x4], 0x4; 0x45a58b: je 0x45a58f
    eax = 0;                                         // 0x45a58d: xor eax, eax
  }
  return eax;                                        // 0x45a58f..0x45a592: ret
}

// Original: sub_45a593 at 0x45a593
// __fastcall (ecx = CPacket), plain `ret`. Parses the message type ("%d", 0x48dea9); returns 1 if its low word is one
// of 1, 0x1f, 0x20, 2, 3, 7, 0x13, 0x32, else 0.
/** Returns 1 if the payload's message type is one of 1,2,3,7,0x13,0x1f,0x20,0x32, else 0. */
export function isImmediatePacketType(packet) {
  const var_8 = packet;                                // 0x45a599: mov [ebp-0x8], ecx
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const var_4 = localRef(0);
  // 0x45a59c..0x45a5ac: push &[ebp-4]; push 0x48dea9; push this+9; call sub_46a404; add esp, 0xc
  sscanf(var_8.field_0x8.subarray(1), 0x48dea9, var_4);
  const ax = var_4.get() & 0xffff;                   // 0x45a5b4: mov ax, word [ebp-0x4]
  let eax;
  if (ax === 0x1 ||                                  // 0x45a5b8: cmp ax, 0x1; je 0x45a5ec
      ax === 0x1f ||                                 // 0x45a5be: cmp ax, 0x1f; je 0x45a5ec
      ax === 0x20 ||                                 // 0x45a5c4: cmp ax, 0x20; je 0x45a5ec
      ax === 0x2 ||                                  // 0x45a5ca: cmp ax, 0x2; je 0x45a5ec
      ax === 0x3 ||                                  // 0x45a5d0: cmp ax, 0x3; je 0x45a5ec
      ax === 0x7 ||                                  // 0x45a5d6: cmp ax, 0x7; je 0x45a5ec
      ax === 0x13 ||                                 // 0x45a5dc: cmp ax, 0x13; je 0x45a5ec
      ax === 0x32) {                                 // 0x45a5e2: cmp ax, 0x32; je 0x45a5ec
    eax = 1;                                         // 0x45a5ec: mov eax, 0x1
  } else {
    eax = 0;                                         // 0x45a5e8..0x45a5ea: xor eax, eax; jmp 0x45a5f1
  }
  // 0x45a5f1..0x45a5f6: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
  eax = (ult(eax, 1) ? -1 : 0) + 1;
  return eax;                                        // 0x45a5f7..0x45a5fa: ret
}

// Original: sub_45a6e0 at 0x45a6e0
// __thiscall (ecx = CPacket), 1 stack slot (ret 4): s0 = byte out-ref. Callers: sub_458ce0 @0x458e56 (lea [ebp-0x3c]),
// sub_465a60 @0x465a8c. Parses "%*d %*ld %u" (0x48deb4) and stores the low byte of the value.
/** Parses the third payload field ("%*d %*ld %u") into a player id byte out-ref. */
export function parsePacketPlayerId(packet, outPlayerId) {
  const var_8 = packet;                                // 0x45a6e6: mov [ebp-0x8], ecx
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const var_4 = localRef(0);
  // 0x45a6e9..0x45a6f9: push &[ebp-4]; push 0x48deb4; push this+9; call sub_46a404
  let eax = sscanf(var_8.field_0x8.subarray(1), 0x48deb4, var_4);
  eax = (eax & ~0xff) | (var_4.get() & 0xff);        // 0x45a6fe: mov al, [ebp-0x4]
  outPlayerId.set(var_4.get() & 0xff);                        // 0x45a701..0x45a704: mov ecx, [ebp+8]; mov byte [ecx], al
  return eax | 0;                                    // 0x45a706..0x45a70c: add esp, 0xc; ret 0x4
}

// Original: sub_45a710 at 0x45a710
// __thiscall (ecx = CPacket, spilled @0x45a719), 2 stack slots (ret 8): s0 = the CCUDPGameCommunication (esi),
// s1 = its byte +0x2a8 pushed as a dword (only caller: sub_458ce0 @0x458ec8..0x458ed2).
// Rebuilds the player-slot list (s0 vt+0x54 → CList +0x188, items CNetPlayerSlot) from a player-table packet:
// marks every slot (slot vt+0xa0(0)), then for each of the word count of records after the text (each record =
// id byte + 16-byte SOCKADDR_IN) marks the slot found by id (s0 vt+0x50) or creates one, then deletes the slots
// that stayed unmarked (slot vt+0x9c == 0).
// Words [ebp-0xc] (read offset), [ebp-0xa] (record count), [ebp-0x8] (index); bytes [ebp-0x4] (record id),
// [ebp-0x3] (search id).
/** Rebuilds the comm's player-slot list from a type-12 player table packet. */
export function syncPlayerSlotsFromTable(packet, comm, ownPlayerId) {
  const var_14 = packet;                               // 0x45a719: mov [ebp-0x14], ecx
  const esi = comm;                                    // 0x45a71c: mov esi, [ebp+0x8]
  // 0x45a71f..0x45a725: push 4; ecx = esi; call [vt+0x54] (sub_458cc8 for CCUDPGameCommunication: no stack args,
  // returns &this+0x188). The `push 4` is left on the stack and is the s0 of the following sub_41f3c2 call
  // (_abi.md §8: stack-sharing 0x45a71f → 0x45a72d).
  let eax = esi.getSlotList();
  const var_10 = eax;                                // 0x45a728..0x45a72a: mov ecx, eax; mov [ebp-0x10], ecx
  eax = var_10.navigate(4);                       // 0x45a72d: call sub_41f3c2 (s0 = 4 pushed @0x45a71f)
  let ebx = eax;                                     // 0x45a732: mov ebx, eax
  // ---- 0x45a734: test ebx, ebx; jne 0x45a7c5 — first pass: mark every slot
  while (ebx !== 0) {
    ebx.setListed(0);                        // 0x45a7c5..0x45a7cb: push 0; ecx = ebx; call [vt+0xa0]
    eax = var_10.navigate(5);                     // 0x45a7d1..0x45a7d6: push 5; ecx = [ebp-0x10]; call sub_41f3c2
    ebx = eax;                                       // 0x45a7db: mov ebx, eax
  }                                                  // 0x45a7dd..0x45a7e1: test ebx, ebx; jne 0x45a7c5; jmp 0x45a73c
  // ---- 0x45a73c
  eax = strlen(var_14.field_0x8.subarray(1));    // 0x45a73c..0x45a743: push this+9; call sub_469274
  eax = (eax + 2) | 0;                               // 0x45a748: add eax, 0x2
  let var_c = eax & 0xffff;                          // 0x45a74b: mov word [ebp-0xc], ax
  eax = (eax << 16) >> 16;                           // 0x45a74f: cwde
  // 0x45a750..0x45a753: mov ecx, [ebp-0x14]; mov ax, word [eax+ecx+0x8]  (C this+8+eax = field_0x8[eax])
  const var_a = rd16s(var_14.field_0x8, eax);        // 0x45a758: mov word [ebp-0xa], ax
  var_c = (var_c + 2) & 0xffff;                      // 0x45a75c: add word [ebp-0xc], 0x2
  let var_8 = 0;                                     // 0x45a761..0x45a763: xor ecx, ecx; mov word [ebp-0x8], cx
  // 0x45a767: add esp, 0x4 (strlen)
  let var_4 = 0;                                     // byte [ebp-0x4]
  let var_3 = 0;                                     // byte [ebp-0x3]
  if (var_a > 0) {                                   // 0x45a76a..0x45a76d: cmp ax, cx; jg 0x45a7e6 (signed word)
    for (;;) {
      // ---- 0x45a7e6: record loop
      // 0x45a7e6..0x45a7ed: movsx ecx, word [ebp-0xc]; mov edx, [ebp-0x14]; mov cl, byte [ecx+edx+0x8]
      const cl = var_14.field_0x8[(var_c << 16) >> 16];
      var_4 = cl;                                    // 0x45a7f1: mov byte [ebp-0x4], cl
      var_c = (var_c + 1) & 0xffff;                  // 0x45a7f4: inc word [ebp-0xc]
      // 0x45a7f8..0x45a7fd: push ecx; ecx = esi; call [vt+0x50] (sub_458c70: find slot by id). The pushed dword is
      // ecx = (sign-extended offset with cl in its low byte); the callee reads only that byte (0x458ca8
      // `cmp al, byte [ebp+8]`), so the byte is passed.
      eax = esi.findSlotById(cl);
      ebx = eax;                                     // 0x45a800: mov ebx, eax
      if (ebx !== 0) {                               // 0x45a802..0x45a804: test ebx, ebx; je 0x45a831
        ebx.setListed(1);                    // 0x45a806..0x45a80c: push 1; ecx = ebx; call [vt+0xa0]
      } else {
        // ---- 0x45a831
        var_3 = (var_4 - 1) & 0xff;                  // 0x45a831..0x45a835: mov cl, [ebp-0x4]; dec ecx; mov byte [ebp-0x3], cl
        if (ebx === 0) {                             // 0x45a838..0x45a83a: test ebx, ebx; je 0x45a88c (always taken)
          // ---- 0x45a88c: search downward for an id that has a slot
          do {
            // 0x45a88c..0x45a893: push dword [ebp-0x3]; ecx = esi; call [vt+0x50]. The dword's upper three bytes
            // are [ebp-0x2], [ebp-0x1] and the low byte of the saved ebp (_abi.json unverified ebp read 0x45a893);
            // the callee reads only the low byte (0x458ca8), so the byte is passed.
            eax = esi.findSlotById(var_3);
            ebx = eax;                               // 0x45a896: mov ebx, eax
            var_3 = (var_3 - 1) & 0xff;              // 0x45a898: dec byte [ebp-0x3]
          } while (ebx === 0);                       // 0x45a89b..0x45a89f: test ebx, ebx; je 0x45a88c; jmp 0x45a83c
        }
        // ---- 0x45a83c
        // 0x45a83c..0x45a849: push 0xe0; call sub_46a378 (operator new); add esp, 4; mov edi, eax
        let edi = new CNetPlayerSlot();
        const off = (var_c << 16) >> 16;
        // 0x45a84f..0x45a86c: push [ebp+0xc]; push [ebx+0xc]; push [ebx+0x8]; push [ebx+0x4]; push [ebx];
        // push dword [ebp-0x4]; ecx = edi; call sub_45ab40 (ret 0x18). The 16 payload bytes are the by-value
        // SOCKADDR_IN (4 dword slots s1..s4). The s0 dword is [ebp-0x4..-0x1] = id byte, search byte and two
        // uninitialised bytes; sub_45ab40 reads only its low byte (0x45ab93 `mov cl, byte [ebp+8]`), so the id
        // byte is passed. s5 = s1 of this function (sub_45ab40 reads its byte @0x45ab9c).
        edi = edi.initNetPlayerSlot(var_4, rd32(var_14.field_0x8, off), rd32(var_14.field_0x8, off + 4),
          rd32(var_14.field_0x8, off + 8), rd32(var_14.field_0x8, off + 0xc), ownPlayerId);
        var_10.insertItem(5, edi);                  // 0x45a873..0x45a879: push edi; push 5; ecx = [ebp-0x10]; call sub_41f3e0
        // 0x45a87e..0x45a884: push 1; ecx = edi; call [vt+0xa0] (edi NULL if operator new failed: literal, X9)
        edi.setListed(1);
        // 0x45a88a: jmp 0x45a812
      }
      // ---- 0x45a812
      var_c = (var_c + 0x10) & 0xffff;               // 0x45a812..0x45a81a: mov ax, [ebp-0xc]; add ax, 0x10; mov [ebp-0xc], ax
      var_8 = (var_8 + 1) & 0xffff;                  // 0x45a81e: inc word [ebp-0x8]
      // 0x45a822..0x45a82a: mov ax, [ebp-0x8]; cmp ax, [ebp-0xa]; jl 0x45a7e6 (signed word)
      if (!(((var_8 << 16) >> 16) < var_a)) break;
    }                                                // 0x45a82c: jmp 0x45a76f
  }
  // ---- 0x45a76f: second pass: delete the slots that stayed unmarked
  eax = var_10.navigate(4);                       // 0x45a76f..0x45a774: push 4; ecx = [ebp-0x10]; call sub_41f3c2
  ebx = eax;                                         // 0x45a779: mov ebx, eax
  if (ebx !== 0) {                                   // 0x45a77b..0x45a77d: test ebx, ebx; je 0x45a7bc
    do {
      // ---- 0x45a77f
      eax = ebx.isListed();                   // 0x45a77f..0x45a783: ecx = ebx; call [vt+0x9c]
      if ((eax & 0xffff) === 0) {                    // 0x45a789..0x45a78c: test ax, ax; jne 0x45a7ac
        eax = var_10.removeCurrent();                    // 0x45a78e..0x45a791: ecx = [ebp-0x10]; call sub_41f670
        if (ebx !== 0) {                             // 0x45a796..0x45a798: test ebx, ebx; je 0x45a7a2
          eax = ebx.destroy(1);             // 0x45a79a..0x45a7a0: push 1; ecx = ebx; call [vt+0x0]
        }
        eax = var_10.navigate(4);                 // 0x45a7a2..0x45a7a7: push 4; call sub_41f3c2 (result unused)
      }
      // ---- 0x45a7ac
      eax = var_10.navigate(5);                   // 0x45a7ac..0x45a7b1: push 5; ecx = [ebp-0x10]; call sub_41f3c2
      ebx = eax;                                     // 0x45a7b6: mov ebx, eax
    } while (ebx !== 0);                             // 0x45a7b8..0x45a7ba: test ebx, ebx; jne 0x45a77f
  }
  // ---- 0x45a7bc..0x45a7c2: ret 0x8; eax = the last sub_41f3c2 result (0)
  return eax;
}

// Original: sub_45a908 at 0x45a908
// __thiscall (ecx = CPacketAck), 3 stack slots (ret 0xc): s0 = dword out-ref, s1 = byte out-ref, s2 = dword
// out-ref. Callers: sub_45ae60 @0x45ae82, sub_465ff0 @0x466046. Copies +0x10c, +0x110 (byte), +0x114.
/** Copies a CPacketAck's sequence, player id byte and ack sequence into out-refs. */
export function readPacketAckHeader(packet, outSequence, outPlayerId, outAckSequence) {
  const edx = packet;                                  // 0x45a90b: mov edx, ecx
  outSequence.set(edx.field_0x10c);                           // 0x45a90d..0x45a916: mov eax, [edx+0x10c]; mov [[ebp+8]], eax
  outPlayerId.set(edx.field_0x110);                           // 0x45a918..0x45a921: mov al, [edx+0x110]; mov byte [[ebp+0xc]], al
  const eax = edx.field_0x114;                       // 0x45a923: mov eax, [edx+0x114]
  outAckSequence.set(eax);                                       // 0x45a929..0x45a92c: mov [[ebp+0x10]], eax
  return eax;                                        // 0x45a92e..0x45a92f: ret 0xc
}

// Original: sub_45aa08 at 0x45aa08
// __fastcall (ecx = CPacketAck; _abi.json Q10: no direct call site), plain `ret`. Returns the ticks elapsed since
// +0x130 (sub_408b87() - +0x130) when +0x130 > 0 (signed), else 0.
/** Returns ticks elapsed since the packet's first-send tick, or 0 if never sent. */
export function getTicksSinceFirstSend(packet) {
  const var_4 = packet;                                // 0x45aa0c: mov [ebp-0x4], ecx
  // 0x45aa0f..0x45aa1a: mov eax, [ebp-4]; xor ecx, ecx; cmp dword [eax+0x130], ecx; jg 0x45aa22
  if (!(var_4.field_0x130 > 0)) {
    return 0;                                        // 0x45aa1c..0x45aa21: mov eax, ecx; ret
  }
  const eax = readTickCount();                          // 0x45aa22: call sub_408b87
  return (eax - var_4.field_0x130) | 0;              // 0x45aa27..0x45aa33: sub eax, [ecx+0x130]; ret
}

// Original: sub_45c2f8 at 0x45c2f8
// __thiscall (ecx = CRefItem_48e234 list item, spilled @0x45c301), 1 stack slot (ret 4): s0 = the CBuffer256
// record passed to sub_45c4e4 (only caller, @0x45c539). Extracts the record's text (sub_43f5f0) into a stack
// char[0x100] and returns 1 if it equals the item's name (+0x8, strcmp sub_4691c0 == 0), else 0.
/** Returns 1 if the record's extracted text equals the list item's name, else 0. */
export function nameItemMatchesRecord(item, record) {
  const var_104 = item;                              // 0x45c301: mov [ebp-0x104], ecx
  const var_100 = new Int8Array(0x100);              // [ebp-0x100]: stack char[0x100] (uninitialised in the original)
  // 0x45c307..0x45c311: lea eax, [ebp-0x100]; push eax; ecx = [ebp+0x8]; call sub_43f5f0
  let eax = record.readMsg0bText(var_100);
  if (eax !== 0) {                                   // 0x45c316..0x45c318: test eax, eax; je 0x45c342
    // 0x45c31a..0x45c32b: push [ebp-0x104]+8; push &[ebp-0x100]; call sub_4691c0; add esp, 8
    eax = strcmp(var_100, var_104.field_0x8);
    if (eax === 0) {                                 // 0x45c333..0x45c335: test eax, eax; jne 0x45c342
      return 1;                                      // 0x45c337..0x45c33f: mov eax, 0x1; ret 0x4
    }
  }
  return 0;                                          // 0x45c342..0x45c347: xor eax, eax; ret 0x4
}

// Original: sub_45d060 at 0x45d060
// __fastcall, plain `ret`: the `eh vector destructor` helper for CLicenceScreen +0x30 (CTextWidget[7], stride 0x48;
// UIObjectsSmall.md, UIObjectsBig.md CLicenceScreen). ecx is that array (§7b: a JS Array of 7 CTextWidget objects).
// Only caller: sub_45c8b1 @0x45c910.
/** Destroys CLicenceScreen's array of 7 embedded CTextWidgets. */
export function destroyLicenceTextWidgets(widgets) {
  const var_4 = widgets;                                // 0x45d064: mov [ebp-0x4], ecx
  // 0x45d067..0x45d073: push 0x45d080 (element dtor sub_45d080); push 7; push 0x48; push [ebp-4]; call sub_46b7c4
  crtVecDtor(var_4, 0x48, 7, 0x45d080);
  // 0x45d078..0x45d07e: add esp, 0x10; ret
  return; // eax not set: original returns caller's stale eax
}

// Original: sub_45d080 at 0x45d080
// __thiscall (ecx = CTextWidget element), 1 stack slot (ret 4): s0 = delete flags. Called by sub_46b7c4 through the
// pointer pushed at 0x45d067 (with s0 = 2). Runs the CTextWidget dtor sub_406114 and frees the object if bit 0 of
// s0 is set. Returns this.
/** Runs the CTextWidget dtor and frees the object when bit 0 of the flags is set. */
export function destroyTextWidgetElement(widget, deleteFlags) {
  const ebx = widget;                                  // 0x45d084: mov ebx, ecx
  if (ebx !== 0) {                                   // 0x45d086..0x45d088: test ebx, ebx; je 0x45d0a0
    ebx.destructTextBox();                                 // 0x45d08a..0x45d08c: ecx = ebx; call sub_406114
    if ((deleteFlags & 0x1) !== 0) {                          // 0x45d091..0x45d095: test byte [ebp+8], 0x1; je 0x45d0a0
      crtOperatorDelete(ebx);                               // 0x45d097..0x45d09d: push ebx; call sub_46af0c (operator delete); add esp, 4
    }
  }
  return ebx;                                        // 0x45d0a0..0x45d0a4: mov eax, ebx; ret 0x4
}

// ---- sub_45dd50 / sub_45df10 / sub_45dfb1: an object with no _layouts.json entry ("C45dd50", the chat display
// that sub_45e0d0 loads Pics\ChatDisp.bmp / Pics\ChatDiBu.bmp for). None of the three has a direct call site and no
// data reference to them was found, so the object is never allocated and its layout is not in the
// specs. The members below are named by byte offset as the instructions access them; embedded members whose
// address is passed as `this` are nested objects: +0x10 CTextWidget2 (ctor sub_406996, 0xa0 bytes,
// UIObjectsBig.md "Embedded-member sizes"), +0xb0 CTextWidget (ctor sub_4060a1, 0x48 bytes), +0x108 / +0x128 / +0x13c
// CList wrappers (sub_45f730 / sub_45fab8 / sub_45f400 = sub_41f2b0(this), UIObjectsBig.md), +0x118 SOCKADDR_IN
// (16 bytes copied/cleared as a block, word +0x11a = htons port nested struct, sin_port = field_0x2).
// Scalars: +0x0/+0x4/+0x8 COM pointers (Release = vt+0x8), +0xc int32, +0xf8 int16 (read with movsx @0x45e063),
// +0xfc/+0x100/+0x104/+0x138 int32.

// Original: sub_45dd50 at 0x45dd50
// ctor. __thiscall (ecx = this; _abi.json Q10: no direct call site), 1 stack slot (ret 4): s0 = SOCKADDR_IN pointer
// or NULL. Returns this.
/** Constructs the chat display object: members, address/port, scrollbar and text input. */
export function initChatDisplay(chat, address) {
  const ebx = chat;                                  // 0x45dd57: mov ebx, ecx
  ebx.field_0x10.initTextWidget2();                        // 0x45dd59..0x45dd5c: lea ecx, [ebx+0x10]; call sub_406996 (CTextWidget2 ctor)
  ebx.field_0xb0.initTextWidget();                        // 0x45dd61..0x45dd67: lea ecx, [ebx+0xb0]; call sub_4060a1 (CTextWidget ctor)
  initChatLineList(ebx.field_0x108);                       // 0x45dd6c..0x45dd72: lea ecx, [ebx+0x108]; call sub_45f730 (CList init)
  initPlayerList(ebx.field_0x128);                       // 0x45dd77..0x45dd7d: lea ecx, [ebx+0x128]; call sub_45fab8 (CList init)
  initReliableMessageList(ebx.field_0x13c);                       // 0x45dd82..0x45dd88: lea ecx, [ebx+0x13c]; call sub_45f400 (CList init)
  if (address !== 0) {                                    // 0x45dd8d..0x45dd91: cmp dword [ebp+8], 0x0; je 0x45dda9
    // 0x45dd93..0x45dda4: push 0x10; push [ebp+8]; push ebx+0x118; call sub_469380 (memcpy); add esp, 0xc
    memmove(ebx.field_0x118, address, 0x10);
  } else {
    // 0x45dda9..0x45ddb9: push 0x10; push 0; push ebx+0x118; call sub_46b37c (memset); add esp, 0xc
    memset(ebx.field_0x118, 0, 0x10);
  }
  // 0x45ddbc..0x45ddc6: push 0x31df; call sub_472c6e (WSOCK32 #9 htons); mov word [ebx+0x11a], ax (sin_port)
  ebx.field_0x118.field_0x2 = Ordinal_WSOCK32_9(0x31df) & 0xffff;
  ebx.field_0x0 = 0;                                 // 0x45ddcd..0x45ddcf: xor eax, eax; mov [ebx], eax
  ebx.field_0x4 = 0;                                 // 0x45ddd1: mov [ebx+0x4], eax
  ebx.field_0x8 = 0;                                 // 0x45ddd4: mov [ebx+0x8], eax
  ebx.field_0xc = -1;                                // 0x45ddd7: mov dword [ebx+0xc], 0xffffffff
  const var_8 = ebx.field_0x10;                      // 0x45dddf..0x45dde2: lea ecx, [ebx+0x10]; mov [ebp-0x8], ecx
  var_8.setMaxValue(0);                              // 0x45ddde..0x45dde5: push eax(0); call sub_418f40
  var_8.setValue(0);                              // 0x45ddea..0x45ddef: push 0; call sub_418f60
  var_8.setStep(6);                              // 0x45ddf4..0x45ddf9: push 6; call sub_418f80
  var_8.setVertical(1);                              // 0x45ddfe..0x45de03: push 1; call sub_418fa0
  // 0x45de08..0x45de1e: push 1; push 0x1c3; push 0x304; push 0x51; push 0x2f0; call sub_406d24
  var_8.setBarRect(0x2f0, 0x51, 0x304, 0x1c3, 1);
  // 0x45de23..0x45de2e: push 0x6c; push 0x3c; push 0x54; push 0x28; call sub_406db0
  var_8.setThumbSrcRect(0x28, 0x54, 0x3c, 0x6c);
  // 0x45de33..0x45de40: push 0x14; push 0x6c; push 0x14; push 0x54; push 0; call sub_406e32
  var_8.setDecButtonSrcRects(0, 0x54, 0x14, 0x6c, 0x14);
  // 0x45de45..0x45de52: push 0x14; push 0x68; push 0x50; push 0x54; push 0x3c; call sub_406ed0
  var_8.setIncButtonSrcRects(0x3c, 0x54, 0x50, 0x68, 0x14);
  // Read-only image dwords (_globals.json mutable: false): 0x48e3e8 = 0x91, 0x48e3ec = 0x1d9, 0x48e3f0 = 0x302,
  // 0x48e3f4 = 0x1f2 (a rectangle left, top, right, bottom).
  const h = (ro_i32(0x48e3f4) - ro_i32(0x48e3ec)) | 0;   // 0x45de57..0x45de5c: mov eax, [0x48e3f4]; sub eax, [0x48e3ec]
  const w = (ro_i32(0x48e3f0) - ro_i32(0x48e3e8)) | 0;   // 0x45de65..0x45de6a: mov eax, [0x48e3f0]; sub eax, [0x48e3e8]
  const var_4 = ebx.field_0xb0;                      // 0x45de7f..0x45de85: lea ecx, [ebx+0xb0]; mov [ebp-0x4], ecx
  // 0x45de62..0x45de88: push h; push 2; push w; push [0x48e3ec]; push [0x48e3e8]; push 0x4f; call sub_4068a6
  var_4.initLayout(0x4f, ro_i32(0x48e3e8), ro_i32(0x48e3ec), w, 2, h);
  var_4.setScrollWhenFull(0);                              // 0x45de8d..0x45de92: push 0; ecx = [ebp-4]; call sub_418fc0
  var_4.setText(0x48e408);                       // 0x45de97..0x45de9f: push 0x48e408 (image string, empty); call sub_406960
  var_4.setFocused(1);                              // 0x45dea4..0x45dea9: push 1; call sub_4072e0
  var_4.setNextWidget(var_4);                          // 0x45deae..0x45deb4: push eax; ecx = eax (= [ebp-4]); call sub_418fe0
  var_4.setPrevWidget(var_4);                          // 0x45deb9..0x45debf: push eax; ecx = eax; call sub_419000
  G.data_477994.setFocusedWidget(var_4);                  // 0x45dec4..0x45dece: push [ebp-4]; ecx = [0x477994]; call sub_4072c0
  ebx.field_0xfc = 0;                                // 0x45ded3: mov dword [ebx+0xfc], 0x0
  ebx.field_0xf8 = -1;                               // 0x45dedd: mov word [ebx+0xf8], 0xffff (int16)
  ebx.field_0x100 = readTickCount();                    // 0x45dee6..0x45deeb: call sub_408b87; mov [ebx+0x100], eax
  ebx.field_0x104 = 0;                               // 0x45def1: mov dword [ebx+0x104], 0x0
  ebx.field_0x138 = 0;                               // 0x45defb: mov dword [ebx+0x138], 0x0
  return ebx;                                        // 0x45df05..0x45df0b: mov eax, ebx; ret 0x4
}

// Original: sub_45df10 at 0x45df10
// dtor/cleanup. __fastcall (ecx = this; _abi.json Q10: no direct call site), plain `ret`. Clears the focus
// (sub_4072c0(app, 0)), releases the surfaces +0x0/+0x4 and the palette +0x8 (detached from the primary surface
// first), then destroys the embedded members in reverse order. Returns the CTextWidget2 dtor's eax.
/** Releases the chat display's surfaces and palette and destroys its embedded members. */
export function destroyChatDisplay(chat) {
  const ebx = chat;                                  // 0x45df15: mov ebx, ecx
  // 0x45df17..0x45df22: ecx = [0x477994]; call sub_407800; mov esi, eax (primary surface)
  const esi = G.data_477994.getPrimarySurface();
  G.data_477994.setFocusedWidget(0);                      // 0x45df24..0x45df2c: push 0; ecx = [0x477994]; call sub_4072c0
  let ecx = ebx.field_0x0;                           // 0x45df31: mov ecx, [ebx]
  if (ecx !== 0) {                                   // 0x45df33..0x45df35: test ecx, ecx; je 0x45df43
    ecx.release();                            // 0x45df37..0x45df3a: push ecx; call [[ecx]+0x8] (Release)
    ebx.field_0x0 = 0;                               // 0x45df3d: mov dword [ebx], 0x0
  }
  ecx = ebx.field_0x4;                               // 0x45df43: mov ecx, [ebx+0x4]
  if (ecx !== 0) {                                   // 0x45df46..0x45df48: test ecx, ecx; je 0x45df57
    ecx.release();                            // 0x45df4a..0x45df4d: push ecx; call [[ecx]+0x8] (Release)
    ebx.field_0x4 = 0;                               // 0x45df50: mov dword [ebx+0x4], 0x0
  }
  if (ebx.field_0x8 !== 0) {                         // 0x45df57..0x45df5b: cmp dword [ebx+0x8], 0x0; je 0x45df79
    if (esi !== 0) {                                 // 0x45df5d..0x45df5f: test esi, esi; je 0x45df69
      esi.setPalette(0);                      // 0x45df61..0x45df66: push 0; push esi; call [[esi]+0x7c] (SetPalette)
    }
    const eax = ebx.field_0x8;                       // 0x45df69: mov eax, [ebx+0x8]
    eax.release();                            // 0x45df6c..0x45df6f: push eax; call [[eax]+0x8] (Release)
    ebx.field_0x8 = 0;                               // 0x45df72: mov dword [ebx+0x8], 0x0
  }
  destroyReliableMessageList(ebx.field_0x13c);                       // 0x45df79..0x45df7f: lea ecx, [ebx+0x13c]; call sub_45f416
  destroyPlayerList(ebx.field_0x128);                       // 0x45df84..0x45df8a: lea ecx, [ebx+0x128]; call sub_45fad0
  destroyChatLineList(ebx.field_0x108);                       // 0x45df8f..0x45df95: lea ecx, [ebx+0x108]; call sub_45f746
  ebx.field_0xb0.destructTextBox();                        // 0x45df9a..0x45dfa0: lea ecx, [ebx+0xb0]; call sub_406114 (CTextWidget dtor)
  const eax = ebx.field_0x10.destructSlider();            // 0x45dfa5..0x45dfa8: lea ecx, [ebx+0x10]; call sub_406a34 (CTextWidget2 dtor)
  return eax;                                        // 0x45dfad..0x45dfb0: ret
}

// Original: sub_45dfb1 at 0x45dfb1
// __thiscall (ecx = this; _abi.json Q10: no direct call site), 1 stack slot (ret 4) that is never read.
// Calls sub_406f74 on the CTextWidget2 +0x10 with the surface +0x4, then loads the bitmaps (sub_45e0d0); on success
// runs sub_45eab1 and returns 1, else returns 0.
/** Binds the scrollbar surface and loads chat bitmaps; returns 1 on success, else 0. */
export function loadChatDisplay(chat, unused1) {
  const ebx = chat;                                  // 0x45dfb5: mov ebx, ecx
  G.data_477994.getPrimarySurface();                         // 0x45dfb7..0x45dfbd: ecx = [0x477994]; call sub_407800 (result unused)
  ebx.field_0x10.setSourceSurface(ebx.field_0x4);         // 0x45dfc2..0x45dfc8: push [ebx+0x4]; lea ecx, [ebx+0x10]; call sub_406f74
  const eax = loadChatSurfaces(ebx);                       // 0x45dfcd..0x45dfcf: ecx = ebx; call sub_45e0d0
  if (eax === 0) {                                   // 0x45dfd4..0x45dfd6: test eax, eax; jne 0x45dfdf
    return 0;                                        // 0x45dfd8..0x45dfdc: xor eax, eax; ret 0x4
  }
  updateChatPresence(ebx);                                   // 0x45dfdf..0x45dfe1: ecx = ebx; call sub_45eab1
  return 1;                                          // 0x45dfe6..0x45dfed: mov eax, 0x1; ret 0x4
}
