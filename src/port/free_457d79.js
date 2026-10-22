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
  visBuffer[0x1e] = 1;
  visBuffer[0x27] = 1;
  visBuffer[0x30] = 1;
  visBuffer[0x1f] = 1;
  visBuffer[0x28] = 1;
  visBuffer[0x31] = 1;
  visBuffer[0x20] = 1;
  visBuffer[0x29] = 1;
  visBuffer[0x32] = 1;
  visBuffer[0x14] = visBuffer[0x1e] & seeThroughGrid[0x1e];
  visBuffer[0x18] = visBuffer[0x20] & seeThroughGrid[0x20];
  visBuffer[0x1d] = (visBuffer[0x1e] & seeThroughGrid[0x1e]) | (visBuffer[0x27] & seeThroughGrid[0x27]);
  visBuffer[0x21] = (visBuffer[0x20] & seeThroughGrid[0x20]) | (visBuffer[0x29] & seeThroughGrid[0x29]);
  visBuffer[0x26] = visBuffer[0x27] & seeThroughGrid[0x27];
  visBuffer[0x2a] = visBuffer[0x29] & seeThroughGrid[0x29];
  visBuffer[0x2f] = (visBuffer[0x27] & seeThroughGrid[0x27]) | (visBuffer[0x30] & seeThroughGrid[0x30]);
  visBuffer[0x33] = (visBuffer[0x29] & seeThroughGrid[0x29]) | (visBuffer[0x32] & seeThroughGrid[0x32]);
  visBuffer[0x38] = visBuffer[0x30] & seeThroughGrid[0x30];
  visBuffer[0x3c] = visBuffer[0x32] & seeThroughGrid[0x32];
  visBuffer[0x15] = (visBuffer[0x1e] & seeThroughGrid[0x1e]) | (visBuffer[0x1f] & seeThroughGrid[0x1f]);
  visBuffer[0x39] = (visBuffer[0x30] & seeThroughGrid[0x30]) | (visBuffer[0x31] & seeThroughGrid[0x31]);
  visBuffer[0x16] = visBuffer[0x1f] & seeThroughGrid[0x1f];
  visBuffer[0x3a] = visBuffer[0x31] & seeThroughGrid[0x31];
  visBuffer[0x17] = (visBuffer[0x20] & seeThroughGrid[0x20]) | (visBuffer[0x1f] & seeThroughGrid[0x1f]);
  visBuffer[0x3b] = (visBuffer[0x32] & seeThroughGrid[0x32]) | (visBuffer[0x31] & seeThroughGrid[0x31]);
  visBuffer[0xa] = 0;
  visBuffer[0x10] = 0;
  visBuffer[0x13] = (visBuffer[0x14] & seeThroughGrid[0x14]) | (visBuffer[0x1d] & seeThroughGrid[0x1d]);
  visBuffer[0x19] = (visBuffer[0x18] & seeThroughGrid[0x18]) | (visBuffer[0x21] & seeThroughGrid[0x21]);
  visBuffer[0x1c] = (visBuffer[0x1d] & seeThroughGrid[0x1d]) | (visBuffer[0x26] & seeThroughGrid[0x26]);
  visBuffer[0x22] = (visBuffer[0x21] & seeThroughGrid[0x21]) | (visBuffer[0x2a] & seeThroughGrid[0x2a]);
  visBuffer[0x25] = visBuffer[0x26] & seeThroughGrid[0x26];
  visBuffer[0x2b] = visBuffer[0x2a] & seeThroughGrid[0x2a];
  visBuffer[0x2e] = (visBuffer[0x26] & seeThroughGrid[0x26]) | (visBuffer[0x2f] & seeThroughGrid[0x2f]);
  visBuffer[0x34] = (visBuffer[0x2a] & seeThroughGrid[0x2a]) | (visBuffer[0x33] & seeThroughGrid[0x33]);
  visBuffer[0x37] = (visBuffer[0x2f] & seeThroughGrid[0x2f]) | (visBuffer[0x38] & seeThroughGrid[0x38]);
  visBuffer[0x3d] = (visBuffer[0x33] & seeThroughGrid[0x33]) | (visBuffer[0x3c] & seeThroughGrid[0x3c]);
  visBuffer[0x40] = 0;
  visBuffer[0x46] = 0;
  visBuffer[0xb] = (visBuffer[0x14] & seeThroughGrid[0x14]) | (visBuffer[0x15] & seeThroughGrid[0x15]);
  visBuffer[0x41] = (visBuffer[0x38] & seeThroughGrid[0x38]) | (visBuffer[0x39] & seeThroughGrid[0x39]);
  visBuffer[0xc] = (visBuffer[0x15] & seeThroughGrid[0x15]) | (visBuffer[0x16] & seeThroughGrid[0x16]);
  visBuffer[0x42] = (visBuffer[0x39] & seeThroughGrid[0x39]) | (visBuffer[0x3a] & seeThroughGrid[0x3a]);
  visBuffer[0xd] = visBuffer[0x16] & seeThroughGrid[0x16];
  visBuffer[0x43] = visBuffer[0x3a] & seeThroughGrid[0x3a];
  visBuffer[0xe] = (visBuffer[0x17] & seeThroughGrid[0x17]) | (visBuffer[0x16] & seeThroughGrid[0x16]);
  visBuffer[0x44] = (visBuffer[0x3b] & seeThroughGrid[0x3b]) | (visBuffer[0x3a] & seeThroughGrid[0x3a]);
  visBuffer[0xf] = (visBuffer[0x18] & seeThroughGrid[0x18]) | (visBuffer[0x17] & seeThroughGrid[0x17]);
  visBuffer[0x45] = (visBuffer[0x3c] & seeThroughGrid[0x3c]) | (visBuffer[0x3b] & seeThroughGrid[0x3b]);
  visBuffer[0x0] = 0;
  visBuffer[0x8] = 0;
  visBuffer[0x9] = 0;
  visBuffer[0x11] = 0;
  visBuffer[0x12] = 0;
  visBuffer[0x1a] = 0;
  visBuffer[0x1b] = 0;
  visBuffer[0x23] = 0;
  visBuffer[0x24] = 0;
  visBuffer[0x2c] = 0;
  visBuffer[0x2d] = 0;
  visBuffer[0x35] = 0;
  visBuffer[0x36] = 0;
  visBuffer[0x3e] = 0;
  visBuffer[0x3f] = 0;
  visBuffer[0x47] = 0;
  visBuffer[0x48] = 0;
  visBuffer[0x50] = 0;
  visBuffer[0x1] = 0;
  visBuffer[0x49] = 0;
  visBuffer[0x2] = 0;
  visBuffer[0x4a] = 0;
  visBuffer[0x3] = 0;
  visBuffer[0x4b] = 0;
  visBuffer[0x4] = 0;
  visBuffer[0x4c] = 0;
  visBuffer[0x5] = 0;
  visBuffer[0x4d] = 0;
  visBuffer[0x6] = 0;
  visBuffer[0x4e] = 0;
  visBuffer[0x7] = 0;
  visBuffer[0x4f] = 0;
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
  // UNVERIFIED: [ebp-0xc], [ebp-0x8], [ebp-0x4] are uninitialised stack dwords; when sscanf assigns fewer than three
  // fields the original stores stack garbage. The cells start at 0 here.
  const slotRef = localRef(0);
  const turnRef = localRef(0);
  const reasonRef = localRef(0);
  let retVal = sscanf(packet.field_0x8.subarray(1), 0x48de55, slotRef, turnRef, reasonRef);
  retVal = (retVal & ~0xff) | (slotRef.get() & 0xff);
  outSlotId.set(slotRef.get() & 0xff);
  retVal = (retVal & ~0xff) | (turnRef.get() & 0xff);
  outDropTurn.set(turnRef.get() & 0xff);
  retVal = (retVal & ~0xffff) | (reasonRef.get() & 0xffff);
  outReason.set(reasonRef.get() & 0xffff);
  // ret 0xc. eax = upper half of the sscanf result | the word; the only caller
  // (0x458f48) does not read it.
  return retVal | 0;
}

// Original: sub_45a320 at 0x45a320
// __thiscall (ecx = CPacket), 2 stack slots (ret 8): s0 = byte out-ref, s1 = byte out-ref. Only caller:
// sub_458ce0 @0x459077 (lea of its locals [ebp-0x1c], [ebp-0x1b]). Parses "%*d %*ld %u %u" (0x48de75), then builds
// a CPacketAck (new 0x134 + sub_45a000) and loads it (sub_443150) from the bytes that follow the text's NUL:
// length byte at this+0xa+len, data at this+0xb+len. Returns the new packet.
/** Parses a type-15 relay header and returns a new CPacketAck built from the embedded bytes. */
export function unwrapRelayedPacket(packet, outRecoveryPeerId, outSlotId) {
  // UNVERIFIED: [ebp-0x10], [ebp-0xc] are uninitialised stack dwords (garbage if sscanf does not assign them).
  const peerRef = localRef(0);
  const slotRef = localRef(0);
  const text = packet.field_0x8.subarray(1);
  sscanf(text, 0x48de75, peerRef, slotRef);
  outRecoveryPeerId.set(peerRef.get() & 0xff);
  outSlotId.set(slotRef.get() & 0xff);
  const textLen = strlen(text);
  let ack = new CPacketAck().initPacketAck();
  const textOff = (textLen << 16) >> 16;
  // C this+0xa+di = field_0x8[2+di]
  const len = (packet.field_0x8[2 + textOff] << 24) >> 24;
  // C this+0xb+di = field_0x8 + 3+di
  // (called even when ebx is NULL, as in the original)
  ack.setPayloadBytes(packet.field_0x8.subarray(3 + textOff), len);
  // sscanf 4 slots + strlen 1 slot
  return ack;
}

// Original: sub_45a440 at 0x45a440
// __thiscall (ecx = CPacket; _abi.json Q10: no direct call site), 1 stack slot (ret 4): s0 read as a word.
// Clears the payload and formats message type 2: sprintf(this+9, "%d %d 0 \n" (0x48de8d), 2, (int16)s0); stores the
// text length at +0x8 and length+1 at +0x108.
/** Clears the payload and formats a type-2 "%d %d 0" message with the given word value. */
export function buildMessageType2(packet, value) {
  memset(packet.field_0x8, 0, 0x100);
  const text = packet.field_0x8.subarray(1);
  sprintf(text, 0x48de8d, 2, lo16s(value));
  let len = strlen(text);
  packet.field_0x8[0] = len & 0xff;
  len = (((len << 24) >> 24) + 1) | 0;
  packet.field_0x108 = len;
  return len;
}

// Original: sub_45a530 at 0x45a530
// __thiscall (ecx = CPacket), 1 stack slot (ret 4): s0 = byte out-ref. Only caller: sub_4593e5 @0x459580.
// Parses "%*d %*d %d" (0x48de9e) and stores the low byte of the value.
/** Parses the third payload number ("%*d %*d %d") into a sequence byte out-ref. */
export function parseTurnEndSequence(packet, outSequence) {
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const seqRef = localRef(0);
  let result = sscanf(packet.field_0x8.subarray(1), 0x48de9e, seqRef);
  result = (result & ~0xff) | (seqRef.get() & 0xff);
  outSequence.set(seqRef.get() & 0xff);
  return result | 0;
}

// Original: sub_45a560 at 0x45a560
// __fastcall (ecx = CPacket), plain `ret`. Parses the message type ("%d", 0x48dea9); returns 1 if its low word is 4
// (acknowledge), else 0.
/** Returns 1 if the payload's message type is 4, else 0. */
export function isTurnEndPacket(packet) {
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const typeRef = localRef(0);
  sscanf(packet.field_0x8.subarray(1), 0x48dea9, typeRef);
  let result = 1;
  if ((typeRef.get() & 0xffff) !== 4) {
    result = 0;
  }
  return result;
}

// Original: sub_45a593 at 0x45a593
// __fastcall (ecx = CPacket), plain `ret`. Parses the message type ("%d", 0x48dea9); returns 1 if its low word is one
// of 1, 0x1f, 0x20, 2, 3, 7, 0x13, 0x32, else 0.
/** Returns 1 if the payload's message type is one of 1,2,3,7,0x13,0x1f,0x20,0x32, else 0. */
export function isImmediatePacketType(packet) {
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const typeRef = localRef(0);
  sscanf(packet.field_0x8.subarray(1), 0x48dea9, typeRef);
  const type = typeRef.get() & 0xffff;
  let result;
  if (type === 0x1 ||
      type === 0x1f ||
      type === 0x20 ||
      type === 0x2 ||
      type === 0x3 ||
      type === 0x7 ||
      type === 0x13 ||
      type === 0x32) {
    result = 1;
  } else {
    result = 0;
  }
  // inc eax → 0 if eax == 0, else 1
  result = (ult(result, 1) ? -1 : 0) + 1;
  return result;
}

// Original: sub_45a6e0 at 0x45a6e0
// __thiscall (ecx = CPacket), 1 stack slot (ret 4): s0 = byte out-ref. Callers: sub_458ce0 @0x458e56 (lea [ebp-0x3c]),
// sub_465a60 @0x465a8c. Parses "%*d %*ld %u" (0x48deb4) and stores the low byte of the value.
/** Parses the third payload field ("%*d %*ld %u") into a player id byte out-ref. */
export function parsePacketPlayerId(packet, outPlayerId) {
  // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
  const idRef = localRef(0);
  let result = sscanf(packet.field_0x8.subarray(1), 0x48deb4, idRef);
  result = (result & ~0xff) | (idRef.get() & 0xff);
  outPlayerId.set(idRef.get() & 0xff);
  return result | 0;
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
  // call [vt+0x54] (sub_458cc8 for CCUDPGameCommunication: no stack args,
  // returns &this+0x188). The `push 4` is left on the stack and is the s0 of the following sub_41f3c2 call
  // (_abi.md §8: stack-sharing 0x45a71f → 0x45a72d).
  let retVal = comm.getSlotList();
  const slotList = retVal;
  retVal = slotList.navigate(4);                       // s0 = 4 pushed @0x45a71f
  let slotItem = retVal;
  // ---- 0x45a734: test ebx, ebx; jne 0x45a7c5 — first pass: mark every slot
  while (slotItem !== 0) {
    slotItem.setListed(0);
    retVal = slotList.navigate(5);
    slotItem = retVal;
  }
  retVal = strlen(packet.field_0x8.subarray(1));
  retVal = (retVal + 2) | 0;
  let readPos = retVal & 0xffff;
  retVal = (retVal << 16) >> 16;
  // C this+8+eax = field_0x8[eax]
  const recordCount = rd16s(packet.field_0x8, retVal);
  readPos = (readPos + 2) & 0xffff;
  let recordIndex = 0;
  let slotId = 0;                                     // byte [ebp-0x4]
  let searchId = 0;                                     // byte [ebp-0x3]
  if (recordCount > 0) {
    for (;;) {
      // ---- 0x45a7e6: record loop
      const recId = packet.field_0x8[(readPos << 16) >> 16];
      slotId = recId;
      readPos = (readPos + 1) & 0xffff;
      // call [vt+0x50] (sub_458c70: find slot by id). The pushed dword is
      // ecx = (sign-extended offset with cl in its low byte); the callee reads only that byte (0x458ca8
      // `cmp al, byte [ebp+8]`), so the byte is passed.
      retVal = comm.findSlotById(recId);
      slotItem = retVal;
      if (slotItem !== 0) {
        slotItem.setListed(1);
      } else {
        searchId = (slotId - 1) & 0xff;
        if (slotItem === 0) {
          // ---- 0x45a88c: search downward for an id that has a slot
          do {
            // call [vt+0x50]. The dword's upper three bytes
            // are [ebp-0x2], [ebp-0x1] and the low byte of the saved ebp (_abi.json unverified ebp read 0x45a893);
            // the callee reads only the low byte (0x458ca8), so the byte is passed.
            retVal = comm.findSlotById(searchId);
            slotItem = retVal;
            searchId = (searchId - 1) & 0xff;
          } while (slotItem === 0);
        }
        let newSlot = new CNetPlayerSlot();
        const off = (readPos << 16) >> 16;
        // push dword [ebp-0x4]; ecx = edi; call sub_45ab40 (ret 0x18). The 16 payload bytes are the by-value
        // SOCKADDR_IN (4 dword slots s1..s4). The s0 dword is [ebp-0x4..-0x1] = id byte, search byte and two
        // uninitialised bytes; sub_45ab40 reads only its low byte (0x45ab93 `mov cl, byte [ebp+8]`), so the id
        // byte is passed. s5 = s1 of this function (sub_45ab40 reads its byte @0x45ab9c).
        newSlot = newSlot.initNetPlayerSlot(slotId, rd32(packet.field_0x8, off), rd32(packet.field_0x8, off + 4),
          rd32(packet.field_0x8, off + 8), rd32(packet.field_0x8, off + 0xc), ownPlayerId);
        slotList.insertItem(5, newSlot);
        // edi NULL if operator new failed: literal, X9
        newSlot.setListed(1);
      }
      readPos = (readPos + 0x10) & 0xffff;
      recordIndex = (recordIndex + 1) & 0xffff;
      if (!(((recordIndex << 16) >> 16) < recordCount)) break;
    }
  }
  // ---- 0x45a76f: second pass: delete the slots that stayed unmarked
  retVal = slotList.navigate(4);
  slotItem = retVal;
  if (slotItem !== 0) {
    do {
      retVal = slotItem.isListed();
      if ((retVal & 0xffff) === 0) {
        retVal = slotList.removeCurrent();
        if (slotItem !== 0) {
          retVal = slotItem.destroy(1);
        }
        retVal = slotList.navigate(4);
      }
      retVal = slotList.navigate(5);
      slotItem = retVal;
    } while (slotItem !== 0);
  }
  // ---- 0x45a7bc..0x45a7c2: ret 0x8; eax = the last sub_41f3c2 result (0)
  return retVal;
}

// Original: sub_45a908 at 0x45a908
// __thiscall (ecx = CPacketAck), 3 stack slots (ret 0xc): s0 = dword out-ref, s1 = byte out-ref, s2 = dword
// out-ref. Callers: sub_45ae60 @0x45ae82, sub_465ff0 @0x466046. Copies +0x10c, +0x110 (byte), +0x114.
/** Copies a CPacketAck's sequence, player id byte and ack sequence into out-refs. */
export function readPacketAckHeader(packet, outSequence, outPlayerId, outAckSequence) {
  outSequence.set(packet.field_0x10c);
  outPlayerId.set(packet.field_0x110);
  const ackSeq = packet.field_0x114;
  outAckSequence.set(ackSeq);
  return ackSeq;
}

// Original: sub_45aa08 at 0x45aa08
// __fastcall (ecx = CPacketAck; _abi.json Q10: no direct call site), plain `ret`. Returns the ticks elapsed since
// +0x130 (sub_408b87() - +0x130) when +0x130 > 0 (signed), else 0.
/** Returns ticks elapsed since the packet's first-send tick, or 0 if never sent. */
export function getTicksSinceFirstSend(packet) {
  if (!(packet.field_0x130 > 0)) {
    return 0;
  }
  const now = readTickCount();
  return (now - packet.field_0x130) | 0;
}

// Original: sub_45c2f8 at 0x45c2f8
// __thiscall (ecx = CRefItem_48e234 list item, spilled @0x45c301), 1 stack slot (ret 4): s0 = the CBuffer256
// record passed to sub_45c4e4 (only caller, @0x45c539). Extracts the record's text (sub_43f5f0) into a stack
// char[0x100] and returns 1 if it equals the item's name (+0x8, strcmp sub_4691c0 == 0), else 0.
/** Returns 1 if the record's extracted text equals the list item's name, else 0. */
export function nameItemMatchesRecord(item, record) {
  const name = new Int8Array(0x100);              // [ebp-0x100]: stack char[0x100] (uninitialised in the original)
  let result = record.readMsg0bText(name);
  if (result !== 0) {
    result = strcmp(name, item.field_0x8);
    if (result === 0) {
      return 1;
    }
  }
  return 0;
}

// Original: sub_45d060 at 0x45d060
// __fastcall, plain `ret`: the `eh vector destructor` helper for CLicenceScreen +0x30 (CTextWidget[7], stride 0x48;
// UIObjectsSmall.md, UIObjectsBig.md CLicenceScreen). ecx is that array (§7b: a JS Array of 7 CTextWidget objects).
// Only caller: sub_45c8b1 @0x45c910.
/** Destroys CLicenceScreen's array of 7 embedded CTextWidgets. */
export function destroyLicenceTextWidgets(widgets) {
  // element dtor sub_45d080
  crtVecDtor(widgets, 0x48, 7, 0x45d080);
  return; // eax not set: original returns caller's stale eax
}

// Original: sub_45d080 at 0x45d080
// __thiscall (ecx = CTextWidget element), 1 stack slot (ret 4): s0 = delete flags. Called by sub_46b7c4 through the
// pointer pushed at 0x45d067 (with s0 = 2). Runs the CTextWidget dtor sub_406114 and frees the object if bit 0 of
// s0 is set. Returns this.
/** Runs the CTextWidget dtor and frees the object when bit 0 of the flags is set. */
export function destroyTextWidgetElement(widget, deleteFlags) {
  if (widget !== 0) {
    widget.destructTextBox();
    if ((deleteFlags & 0x1) !== 0) {
      crtOperatorDelete(widget);
    }
  }
  return widget;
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
  chat.field_0x10.initTextWidget2();                        // CTextWidget2 ctor
  chat.field_0xb0.initTextWidget();                        // CTextWidget ctor
  initChatLineList(chat.field_0x108);                       // CList init
  initPlayerList(chat.field_0x128);                       // CList init
  initReliableMessageList(chat.field_0x13c);                       // CList init
  if (address !== 0) {
    memmove(chat.field_0x118, address, 0x10);
  } else {
    memset(chat.field_0x118, 0, 0x10);
  }
  chat.field_0x118.field_0x2 = Ordinal_WSOCK32_9(0x31df) & 0xffff;
  chat.field_0x0 = 0;
  chat.field_0x4 = 0;
  chat.field_0x8 = 0;
  chat.field_0xc = -1;
  const slider = chat.field_0x10;
  slider.setMaxValue(0);
  slider.setValue(0);
  slider.setStep(6);
  slider.setVertical(1);
  slider.setBarRect(0x2f0, 0x51, 0x304, 0x1c3, 1);
  slider.setThumbSrcRect(0x28, 0x54, 0x3c, 0x6c);
  slider.setDecButtonSrcRects(0, 0x54, 0x14, 0x6c, 0x14);
  slider.setIncButtonSrcRects(0x3c, 0x54, 0x50, 0x68, 0x14);
  // Read-only image dwords (_globals.json mutable: false): 0x48e3e8 = 0x91, 0x48e3ec = 0x1d9, 0x48e3f0 = 0x302,
  // 0x48e3f4 = 0x1f2 (a rectangle left, top, right, bottom).
  const h = (ro_i32(0x48e3f4) - ro_i32(0x48e3ec)) | 0;
  const w = (ro_i32(0x48e3f0) - ro_i32(0x48e3e8)) | 0;
  const textBox = chat.field_0xb0;
  textBox.initLayout(0x4f, ro_i32(0x48e3e8), ro_i32(0x48e3ec), w, 2, h);
  textBox.setScrollWhenFull(0);
  textBox.setText(0x48e408);                       // image string, empty
  textBox.setFocused(1);
  textBox.setNextWidget(textBox);
  textBox.setPrevWidget(textBox);
  G.data_477994.setFocusedWidget(textBox);
  chat.field_0xfc = 0;
  chat.field_0xf8 = -1;
  chat.field_0x100 = readTickCount();
  chat.field_0x104 = 0;
  chat.field_0x138 = 0;
  return chat;
}

// Original: sub_45df10 at 0x45df10
// dtor/cleanup. __fastcall (ecx = this; _abi.json Q10: no direct call site), plain `ret`. Clears the focus
// (sub_4072c0(app, 0)), releases the surfaces +0x0/+0x4 and the palette +0x8 (detached from the primary surface
// first), then destroys the embedded members in reverse order. Returns the CTextWidget2 dtor's eax.
/** Releases the chat display's surfaces and palette and destroys its embedded members. */
export function destroyChatDisplay(chat) {
  const primarySurf = G.data_477994.getPrimarySurface();
  G.data_477994.setFocusedWidget(0);
  let comObj = chat.field_0x0;
  if (comObj !== 0) {
    comObj.release();
    chat.field_0x0 = 0;
  }
  comObj = chat.field_0x4;
  if (comObj !== 0) {
    comObj.release();
    chat.field_0x4 = 0;
  }
  if (chat.field_0x8 !== 0) {
    if (primarySurf !== 0) {
      primarySurf.setPalette(0);
    }
    const eax = chat.field_0x8;
    eax.release();
    chat.field_0x8 = 0;
  }
  destroyReliableMessageList(chat.field_0x13c);
  destroyPlayerList(chat.field_0x128);
  destroyChatLineList(chat.field_0x108);
  chat.field_0xb0.destructTextBox();                        // CTextWidget dtor
  const eax = chat.field_0x10.destructSlider();            // CTextWidget2 dtor
  return eax;
}

// Original: sub_45dfb1 at 0x45dfb1
// __thiscall (ecx = this; _abi.json Q10: no direct call site), 1 stack slot (ret 4) that is never read.
// Calls sub_406f74 on the CTextWidget2 +0x10 with the surface +0x4, then loads the bitmaps (sub_45e0d0); on success
// runs sub_45eab1 and returns 1, else returns 0.
/** Binds the scrollbar surface and loads chat bitmaps; returns 1 on success, else 0. */
export function loadChatDisplay(chat, unused1) {
  G.data_477994.getPrimarySurface();
  chat.field_0x10.setSourceSurface(chat.field_0x4);
  const loaded = loadChatSurfaces(chat);
  if (loaded === 0) {
    return 0;
  }
  updateChatPresence(chat);
  return 1;
}
