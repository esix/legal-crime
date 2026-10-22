// free_4431c0.js — free functions (no owning class per _owners_final.json), batch B_4431c0.
// Strict port of: sub_4431c0, sub_443230, sub_443271, sub_443550, sub_443752, sub_443814, sub_4438d6,
// sub_443946.
//
// All eight are __thiscall text-packet parsers. ecx is a CPacket (Network.md "CPacket": every call site
// passes a packet, and the first instruction after the prologue is `call sub_443fd0` = atoi(this+0xc), the
// message type). The packet payload is CPacket.field_0x8 (embedded byte[0x100], Uint8Array per zeroInit):
// C `this + 8 + i` is field_0x8 index i, so `this + 9` is index 1 and `this + esi + 8` is index esi.
// Representations:
//  - The "current position" pointers of the original (`ecx`/`eax` = this+esi+8) are kept as indices into
//    field_0x8. Byte reads go through cbyte: every byte test is `cmp byte ptr [..], imm/bl` followed by
//    je/jne, an equality test, so the byte is compared as its 0..255 value.
//  - Pointer arguments handed to atoi/atol (sub_46c9dc/sub_46b340) and sscanf (sub_46a404) are byte views
//    cadd(field_0x8, n).
//  - int16/int32 out-params (`mov word ptr [ecx], ax` / `mov dword ptr [ecx], eax`) are refs, written
//    with .set(). char* out-buffers are typed-array views written by index.
// <imports>
import { cadd, cbyte, uge } from "../runtime/mem.js";
import { atoi, atol, sscanf } from "./crt.js";
// </imports>

// Original: sub_4431c0 at 0x4431c0
// __thiscall (ecx = CPacket, s0 = int16 out-param). For a type-2 message: skip past the second space of the
// text at field_0x8[1..] and store atoi of the rest into *s0; returns 1, else 0.
/** Parses a "-1 2 <id>" control packet into an int16 player id; returns 1 on success. */
export function parsePlayerIdMessage(packet, outPlayerId) {
  let pos = 1;
  let spaceCount = 0;
  const msgType = packet.getControlMessageType();
  if (msgType !== 2) {
    return 0;
  }
  if (cbyte(packet.field_0x8, 1) !== spaceCount) {
    let p = 1;
    for (;;) {
      if (cbyte(packet.field_0x8, p) === 0x20) {
        spaceCount = spaceCount + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(spaceCount, 2)) break;
      if (cbyte(packet.field_0x8, p) === 0) break;
    }
  }
  if (spaceCount !== 2) {
    return 0;
  }
  // the pointer this+esi+8 is
  // tested against NULL (it never is one).
  const ptr = cadd(packet.field_0x8, pos);
  if (ptr !== 0) {
    // add esp, 0x4 @0x443221
    const playerId = atoi(cadd(packet.field_0x8, pos));
    outPlayerId.set((playerId << 16) >> 16);
    return 1;
  }
  return 0;
}

// Original: sub_443230 at 0x443230
// __thiscall (ecx = CPacket, s0/s1 = int out-params). For a type-8 message:
// sscanf(this+9, "%*d %*ld %d %d\n", s0, s1); returns 1, else 0.
/** Parses a type-8 "-1 8 <a> <b>" control packet into two ints; returns 1 on success. */
export function parseValuePairMessage(packet, outFirstValue, outSecondValue) {
  const msgType = packet.getControlMessageType();
  if (msgType !== 8) {
    return 0;
  }
  // "%*d %*ld %d %d\n", PseudoC line 13
  // eax = [ebp-0x4] + 0x9; push eax; call sub_46a404 (sscanf); add esp, 0x10 @0x443263 (4 slots pushed).
  // The sscanf result is discarded.
  sscanf(cadd(packet.field_0x8, 1), 0x48d7e3, outFirstValue, outSecondValue);
  return 1;
}

// Original: sub_443271 at 0x443271
// __thiscall (ecx = CPacket; s0, s1 = int16 out-params; s2 = char* out-buffer; s3 = int32 out-param;
// s4 = char* out-buffer; s5 = int32 out-param). Parses a type-4 message "<x> <x> <s0> <s1> <len> <s2 bytes>
// <s3> <len> <s4 bytes> <s5>" (fields after the second space, separated by single spaces; the two strings are
// length-prefixed and copied byte by byte, then NUL-terminated). Returns 1 on success, 0 on a malformed message.
// Network.md: sub_444860 calls it with (this+8, this+0xa, this+0xc, this+0x20, this+0x24, this+0x60).
/** Parses a type-4 player-info control packet with its two length-prefixed strings. */
export function parsePlayerInfoMessage(packet, outPlayerSlot, outShortValue, outPlayerName, outReservedValue, outExtraText, outLongValue) {
  let pos = 1;
  let count = 0;
  let value = packet.getControlMessageType();
  if (value !== 4) {
    return 0;
  }
  const buf = packet.field_0x8;                     // this + 8 (payload base)
  if (cbyte(buf, 1) !== count) {
    let p = 1;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 2)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 2) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- field 1: int16 -> *s0 ----
  const slotPos = pos;
  value = atoi(cadd(buf, pos));
  outPlayerSlot.set((value << 16) >> 16);
  count = 0;                                          // add esp, 0x4 @0x4432d1
  if (cbyte(buf, slotPos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- field 2: int16 -> *s1 ----
  const shortPos = pos;
  value = atoi(cadd(buf, pos));
  outShortValue.set((value << 16) >> 16);
  count = 0;                                          // add esp, 0x4 @0x44330f
  if (cbyte(buf, shortPos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- field 3: length of string 1 ----
  const len1Pos = pos;
  let strLen = atol(cadd(buf, pos));
  count = 0;                                          // add esp, 0x4 @0x44334a
  if (cbyte(buf, len1Pos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- string 1: var_20 bytes -> s2, NUL-terminated ----
  count = 0;
  if (strLen > count) {
    let srcPos = pos;
    const str1Start = pos;
    do {
      const ch = cbyte(buf, srcPos);
      const dstIdx = srcPos - str1Start;
      // UNVERIFIED: original can overflow s2 here (length comes from the packet, no capacity check; X8)
      outPlayerName[dstIdx] = ch;
      srcPos = srcPos + 1;
      count = count + 1;
    } while (count < strLen);
  }
  outPlayerName[count] = 0;
  pos = (pos + (strLen + 1)) | 0;

  // ---- field 4: int32 -> *s3 ----
  const reservedPos = pos;
  value = atol(cadd(buf, pos));
  outReservedValue.set(value | 0);
  count = 0;                                          // add esp, 0x4 @0x4433bf
  if (cbyte(buf, reservedPos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- field 5: length of string 2 ----
  const len2Pos = pos;
  strLen = atol(cadd(buf, pos));
  count = 0;                                          // add esp, 0x4 @0x4433fa
  if (cbyte(buf, len2Pos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- string 2: var_20 bytes -> s4, NUL-terminated ----
  count = 0;
  if (strLen > count) {
    let srcPos = pos;
    const str2Start = pos;
    do {
      const ch = cbyte(buf, srcPos);
      const dstIdx = srcPos - str2Start;
      // UNVERIFIED: original can overflow s4 here (length comes from the packet, no capacity check; X8)
      outExtraText[dstIdx] = ch;
      srcPos = srcPos + 1;
      count = count + 1;
    } while (count < strLen);
  }
  outExtraText[count] = 0;
  pos = (pos + (strLen + 1)) | 0;

  // ---- field 6: int32 -> *s5 ----
  value = atol(cadd(buf, pos));
  outLongValue.set(value | 0);
  return 1;
}

// Original: sub_443550 at 0x443550
// __thiscall (ecx = CPacket; s0, s1 = char* out-buffers; s2 = the third stack slot, see below). Parses a
// type-7 message "<x> <x> <len> <s0 bytes> <len> <s1 bytes> [<int>]". Returns 1 once both strings are copied,
// 0 on a malformed message.
// The original overwrites its own third argument slot with 0 (`mov [ebp+0x10], ebx` @0x44367b) and later
// stores the trailing atoi result through that slot (@0x4436ab) — a word store to address 0. The caller's
// s2 (sub_444aa0 pushes `lea ecx,[ebp-0x2]` @0x444aba) is therefore never written.
/** Parses a type-7 notice packet (sender, text, value); the value is never stored. */
export function parseNoticeMessage(packet, outSenderName, outText, unusedValueSlot) {
  let pos = 1;
  let count = 0;
  let value = packet.getControlMessageType();
  if (value !== 7) {
    return 0;
  }
  const buf = packet.field_0x8;                     // this + 8 (payload base)
  if (cbyte(buf, 1) !== count) {
    let p = 1;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 2)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 2) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- length of string 1 ----
  const len1Pos = pos;
  let strLen = atol(cadd(buf, pos));
  count = 0;                                          // add esp, 0x4 @0x4435ad
  if (cbyte(buf, len1Pos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- string 1: var_14 bytes -> s0, NUL-terminated ----
  count = 0;
  if (strLen > count) {
    let srcPos = pos;
    const str1Start = pos;
    do {
      const ch = cbyte(buf, srcPos);
      const dstIdx = srcPos - str1Start;
      // UNVERIFIED: original can overflow s0 here (length comes from the packet, no capacity check; X8)
      outSenderName[dstIdx] = ch;
      srcPos = srcPos + 1;
      count = count + 1;
    } while (count < strLen);
  }
  outSenderName[count] = 0;
  pos = (pos + (strLen + 1)) | 0;

  // ---- length of string 2 ----
  const len2Pos = pos;
  strLen = atol(cadd(buf, pos));
  count = 0;                                          // add esp, 0x4 @0x443620
  if (cbyte(buf, len2Pos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- string 2: var_14 bytes -> s1, NUL-terminated ----
  count = 0;
  if (strLen > count) {
    let srcPos = pos;
    const str2Start = pos;
    do {
      const ch = cbyte(buf, srcPos);
      const dstIdx = srcPos - str2Start;
      // UNVERIFIED: original can overflow s1 here (length comes from the packet, no capacity check; X8)
      outText[dstIdx] = ch;
      srcPos = srcPos + 1;
      count = count + 1;
    } while (count < strLen);
  }
  outText[count] = 0;
  pos = (pos + (strLen + 1)) | 0;

  // ---- optional trailing int ----
  count = 0;
  const arg_10 = 0;                                 // s2's slot is overwritten with 0
  if (cbyte(buf, pos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count === 1) {
    if (cbyte(buf, pos) !== 0) {
      value = atoi(cadd(buf, pos));
      // ecx is arg_10 = 0 (PseudoC: `*0 = ...`).
      // UNVERIFIED: the original stores a word to address 0 here (access violation in Win32); a store
      // through NULL cannot be represented, so the port throws.
      throw new Error('sub_443550: word store through NULL at 0x4436ab (arg_10 = ' + arg_10 + ', ax = ' + (value & 0xffff) + ')');
    }
  }
  return 1;
}

// Original: sub_443752 at 0x443752
// __thiscall (ecx = CPacket, s0 = int16 out-param, s1 = int32 out-param). Parses a type-11 message
// "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
/** Parses a type-11 ping control packet into player id and send tick. */
export function parsePingMessage(packet, outPlayerId, outSendTick) {
  let pos = 1;
  let spaceCount = 0;
  let value = packet.getControlMessageType();
  if (value !== 0xb) {
    return 0;
  }
  const buf = packet.field_0x8;                        // this + 8 (payload base)
  if (cbyte(buf, 1) !== spaceCount) {
    let p = 1;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        spaceCount = spaceCount + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(spaceCount, 2)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (spaceCount !== 2) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  const idPos = pos;
  value = atoi(cadd(buf, pos));
  outPlayerId.set((value << 16) >> 16);
  spaceCount = 0;                                          // add esp, 0x4 @0x443797
  if (cbyte(buf, idPos) !== spaceCount) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        spaceCount = spaceCount + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(spaceCount, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (spaceCount !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  value = atol(cadd(buf, pos));
  outSendTick.set(value | 0);
  return 1;
}

// Original: sub_443814 at 0x443814
// __thiscall (ecx = CPacket, s0 = int16 out-param, s1 = int32 out-param). Same as sub_443752 for a type-12
// message "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
/** Parses a type-12 ping reply control packet into player id and echoed tick. */
export function parsePingReplyMessage(packet, outPlayerId, outEchoedTick) {
  let pos = 1;
  let spaceCount = 0;
  let value = packet.getControlMessageType();
  if (value !== 0xc) {
    return 0;
  }
  const buf = packet.field_0x8;                        // this + 8 (payload base)
  if (cbyte(buf, 1) !== spaceCount) {
    let p = 1;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        spaceCount = spaceCount + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(spaceCount, 2)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (spaceCount !== 2) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  const idPos = pos;
  value = atoi(cadd(buf, pos));
  outPlayerId.set((value << 16) >> 16);
  spaceCount = 0;                                          // add esp, 0x4 @0x443859
  if (cbyte(buf, idPos) !== spaceCount) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        spaceCount = spaceCount + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(spaceCount, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (spaceCount !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  value = atol(cadd(buf, pos));
  outEchoedTick.set(value | 0);
  return 1;
}

// Original: sub_4438d6 at 0x4438d6
// __thiscall (ecx = CPacket, s0 = int16 out-param). Same as sub_4431c0 for a type-6 message: skip past the
// second space and store atoi of the rest into *s0; returns 1, else 0.
/** Parses a "-1 6 <id>" kick-player control packet into an int16 player id. */
export function parseKickPlayerMessage(packet, outPlayerId) {
  let pos = 1;
  let spaceCount = 0;
  const msgType = packet.getControlMessageType();
  if (msgType !== 6) {
    return 0;
  }
  if (cbyte(packet.field_0x8, 1) !== spaceCount) {
    let p = 1;
    for (;;) {
      if (cbyte(packet.field_0x8, p) === 0x20) {
        spaceCount = spaceCount + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(spaceCount, 2)) break;
      if (cbyte(packet.field_0x8, p) === 0) break;
    }
  }
  if (spaceCount !== 2) {
    return 0;
  }
  // the pointer this+esi+8 is
  // tested against NULL (it never is one).
  const ptr = cadd(packet.field_0x8, pos);
  if (ptr !== 0) {
    // add esp, 0x4 @0x443937
    const playerId = atoi(cadd(packet.field_0x8, pos));
    outPlayerId.set((playerId << 16) >> 16);
    return 1;
  }
  return 0;
}

// Original: sub_443946 at 0x443946
// __thiscall (ecx = CPacket; s0, s1 = char* out-buffers). Parses a type-5 message
// "<x> <x> <len> <s0 bytes> <len> <s1 bytes>" (both strings copied byte by byte and NUL-terminated).
// Returns 1 on success, else 0.
/** Parses a type-5 chat control packet into sender name and text strings. */
export function parseChatMessage(packet, outSenderName, outText) {
  let pos = 1;
  let count = 0;
  const msgType = packet.getControlMessageType();
  if (msgType !== 5) {
    return 0;
  }
  const buf = packet.field_0x8;                     // this + 8 (payload base)
  if (cbyte(buf, 1) !== count) {
    let p = 1;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 2)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 2) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- length of string 1 ----
  const nameLenPos = pos;
  let fieldLen = atol(cadd(buf, pos));
  count = 0;                                          // add esp, 0x4 @0x4439a3
  if (cbyte(buf, nameLenPos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- string 1: var_14 bytes -> s0, NUL-terminated ----
  count = 0;
  if (fieldLen > count) {
    let src = pos;
    const nameStart = pos;
    do {
      const ch = cbyte(buf, src);
      const dst = src - nameStart;
      // UNVERIFIED: original can overflow s0 here (length comes from the packet, no capacity check; X8)
      outSenderName[dst] = ch;
      src = src + 1;
      count = count + 1;
    } while (count < fieldLen);
  }
  outSenderName[count] = 0;
  pos = (pos + (fieldLen + 1)) | 0;

  // ---- length of string 2 ----
  const textLenPos = pos;
  fieldLen = atol(cadd(buf, pos));
  count = 0;                                          // add esp, 0x4 @0x443a16
  if (cbyte(buf, textLenPos) !== count) {
    let p = pos;
    for (;;) {
      if (cbyte(buf, p) === 0x20) {
        count = count + 1;
      }
      p = p + 1;
      pos = pos + 1;
      if (uge(count, 1)) break;
      if (cbyte(buf, p) === 0) break;
    }
  }
  if (count !== 1) return 0;
  if (cbyte(buf, pos) === 0) return 0;

  // ---- string 2: var_14 bytes -> s1, NUL-terminated ----
  count = 0;
  if (fieldLen > count) {
    let src = pos;
    const textStart = pos;
    do {
      const ch = cbyte(buf, src);
      const dst = src - textStart;
      // UNVERIFIED: original can overflow s1 here (length comes from the packet, no capacity check; X8)
      outText[dst] = ch;
      src = src + 1;
      count = count + 1;
    } while (count < fieldLen);
  }
  outText[count] = 0;
  return 1;
}
