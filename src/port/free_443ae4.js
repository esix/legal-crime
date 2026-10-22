// free_443ae4.js — free functions (no owning class per _owners_final.json), batch B_443ae4.
// Strict port of: sub_443ae4, sub_443dc2, sub_4449f0, sub_444aa0, sub_444c20, sub_444c75, sub_444cf0,
// sub_445470, sub_4454a1, sub_445542, sub_445558, sub_4455f2.
//
// Representations used in this file:
//  - CPacket (Network.md:491): the text body at +0x8 is the u8[256] array `field_0x8`; C `*(pkt + i + 8)` is
//    `pkt.field_0x8[i]` and the pointer `pkt + i + 8` is `pkt.field_0x8.subarray(i)`.
//  - `char*` out-buffers are typed arrays (Int8Array members of the caller, or local Uint8Array stack buffers).
//  - Scalar out-params (`push &local` / `push &obj->field`) are ref()/localRef() objects written with .set().
//  - CObjList444920 (CApp.md §8, X5): its CList is `field_0x0`; CList methods get `list.field_0x0`.
//  - The TCP server object of sub_445470/sub_4454a1/sub_445558 has no layout entry (spec gap): its fields are
//    accessed as field_0xNN at the byte offsets the instructions use (+0x0 socket, +0x4/+0x14 embedded CLists,
//    +0x24 int32, +0x28 int16).
//  - WSOCK32 import thunks are called by API name (sub_472c14 → Ordinal_WSOCK32_1 accept, sub_472c80 →
//    Ordinal_WSOCK32_3 closesocket), as in CCListCommunication_part1.js.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef, uge } from "../runtime/mem.js";
import { GetCurrentThread, Ordinal_WSOCK32_1, Ordinal_WSOCK32_3, SetThreadPriority } from "../runtime/win32.js";
import { CRefItem_48d8d0 } from "./classes.ts";
import { atoi, atol, crtEndThread } from "./crt.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { runTcpServerLoop } from "./free_445613.js";
// </imports>

// Original: sub_443ae4 at 0x443ae4
// __thiscall (ecx = CPacket), 6 stack slots (ret 0x18). Parses a type-3 packet body
// "<x> <y> <n1> <str1> <n2> <str2> <a> <b>": skips two space-separated words, then
// s0 = atoi, s1 = atoi, s2 = n1 bytes copied + NUL, s3 = n2 bytes copied + NUL, s4 = atol, s5 = atol.
// Returns 1 on success, 0 on any parse failure.
// UNVERIFIED: indices are never bounded; the original can read past field_0x8[255] into +0x108 here.
// UNVERIFIED: s2/s3 copies are unbounded (original can overflow the caller's buffers).
/** Parses a type-3 text packet into two ints, two strings and two longs; returns 1 or 0. */
export function parseGameSetupPacket(packet, outNum0, outNum1, outName, outText, outValue0, outValue1) {
  let pos = 1;
  let count = 0;
  let tmp;
  let fieldLen;
  if (packet.getControlMessageType() !== 0x3) {
    return 0;
  }
  if (packet.field_0x8[1] !== 0) {
    tmp = 1;                                            // index 1 of field_0x8
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x2)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x2) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s0 = atoi ----
  const num0Str = packet.field_0x8.subarray(pos);
  tmp = atoi(num0Str);                             // add esp, 4 @0x443b43
  outNum0.set(tmp);
  count = 0;
  if (num0Str[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s1 = atoi ----
  const num1Str = packet.field_0x8.subarray(pos);
  tmp = atoi(num1Str);                             // add esp, 4 @0x443b80
  outNum1.set(tmp);
  count = 0;
  if (num1Str[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- n1 = atoi ----
  const nameLenStr = packet.field_0x8.subarray(pos);
  fieldLen = atoi(nameLenStr);
  count = 0;
  if (nameLenStr[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s2 = n1 bytes ----
  count = 0;
  if (fieldLen > count) {
    let src = pos;
    const nameStart = pos;
    do {
      const ch = packet.field_0x8[src];
      const dst = (src - nameStart) | 0;
      outName[dst] = ch;
      src = (src + 1) | 0;
      count = (count + 1) | 0;
    } while (count < fieldLen);
  }
  outName[count] = 0;
  pos = (pos + ((fieldLen + 1) | 0)) | 0;
  // A negative n1 can move esi before the start of field_0x8 (into the CPacket header); a byte view cannot
  // represent that pointer.
  if (pos < 0) {
    throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
  }
  // ---- n2 = atoi ----
  const textLenStr = packet.field_0x8.subarray(pos);
  fieldLen = atoi(textLenStr);
  count = 0;
  if (textLenStr[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s3 = n2 bytes ----
  count = 0;
  if (fieldLen > count) {
    let src = pos;
    const textStart = pos;
    do {
      const ch = packet.field_0x8[src];
      const dst = (src - textStart) | 0;
      outText[dst] = ch;
      src = (src + 1) | 0;
      count = (count + 1) | 0;
    } while (count < fieldLen);
  }
  outText[count] = 0;
  pos = (pos + ((fieldLen + 1) | 0)) | 0;
  // A negative n2 can move esi before the start of field_0x8 (into the CPacket header); a byte view cannot
  // represent that pointer.
  if (pos < 0) {
    throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
  }
  // ---- s4 = atol ----
  const value0Str = packet.field_0x8.subarray(pos);
  tmp = atol(value0Str);                              // add esp, 4 @0x443ca3
  outValue0.set(tmp);
  count = 0;
  if (value0Str[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s5 = atol ----
  // add esp, 4 @0x443cd7
  tmp = atol(packet.field_0x8.subarray(pos));
  outValue1.set(tmp);
  return 1;
}

// Original: sub_443dc2 at 0x443dc2
// __thiscall (ecx = CPacket), 3 stack slots (ret 0xc): s0 = id (only the low word is compared), s1/s2 = char*.
// Parses a type-9 packet body "<x> <y> <n1> <str1> <n2> <str2> <id> <id> ...": skips two words, copies
// n1 bytes to s1 and n2 bytes to s2 (each NUL-terminated), then scans the remaining words and returns 1 if
// any word's atoi low word equals s0's low word, else 0.
// UNVERIFIED: indices are never bounded; the original can read past field_0x8[255] into +0x108 here.
// UNVERIFIED: s1/s2 copies are unbounded (original can overflow the caller's buffers).
/** Parses a type-9 chat packet into sender and text; returns 1 if playerId is a recipient. */
export function parseChatPacket(packet, playerId, outSender, outText) {
  let pos = 1;
  let count = 0;
  let tmp;
  let fieldLen;
  tmp = packet.getControlMessageType();
  if (tmp !== 0x9) {
    return 0;
  }
  if (packet.field_0x8[1] !== 0) {
    tmp = 1;                                            // index 1 of field_0x8
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x2)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x2) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- n1 = atol ----
  const senderLenStr = packet.field_0x8.subarray(pos);
  fieldLen = atol(senderLenStr);
  count = 0;
  if (senderLenStr[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s1 = n1 bytes ----
  count = 0;
  if (fieldLen > count) {
    let senderSrc = pos;
    const senderStart = pos;
    do {
      const ch = packet.field_0x8[senderSrc];
      const idx = (senderSrc - senderStart) | 0;
      outSender[idx] = ch;
      senderSrc = (senderSrc + 1) | 0;
      count = (count + 1) | 0;
    } while (count < fieldLen);
  }
  outSender[count] = 0;
  pos = (pos + ((fieldLen + 1) | 0)) | 0;
  // A negative n1 can move ebx before the start of field_0x8 (into the CPacket header); a byte view cannot
  // represent that pointer.
  if (pos < 0) {
    throw new Error('sub_443dc2: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
  }
  // ---- n2 = atol ----
  const textLenStr = packet.field_0x8.subarray(pos);
  fieldLen = atol(textLenStr);
  count = 0;
  if (textLenStr[0] !== 0) {
    tmp = pos;
    do {
      if (packet.field_0x8[tmp] === 0x20) {
        count = (count + 1) | 0;
      }
      tmp = (tmp + 1) | 0;
      pos = (pos + 1) | 0;
      if (uge(count, 0x1)) {
        break;
      }
    } while (packet.field_0x8[tmp] !== 0);
  }
  if (count !== 0x1) {
    return 0;
  }
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- s2 = n2 bytes ----
  count = 0;
  if (fieldLen > count) {
    let textSrc = pos;
    const textStart = pos;
    do {
      const ch = packet.field_0x8[textSrc];
      const idx = (textSrc - textStart) | 0;
      outText[idx] = ch;
      textSrc = (textSrc + 1) | 0;
      count = (count + 1) | 0;
    } while (count < fieldLen);
  }
  outText[count] = 0;
  pos = (pos + ((count + 1) | 0)) | 0;                    // esi, not n2
  if (packet.field_0x8[pos] === 0) {
    return 0;
  }
  // ---- scan the remaining words for s0 ----
  for (;;) {
    if (packet.field_0x8[pos] === 0x20) {
      let idx = pos;
      do {
        idx = (idx + 1) | 0;
        pos = (pos + 1) | 0;
      } while (packet.field_0x8[idx] === 0x20);
    }
    if (packet.field_0x8[pos] === 0) {
      return 0;
    }
    tmp = atoi(packet.field_0x8.subarray(pos));
    if ((tmp & 0xffff) === (playerId & 0xffff)) {
      return 1;
    }
    const cur = packet.field_0x8[pos];
    if (cur !== 0) {
      if (cur !== 0x20) {
        let idx = pos;
        for (;;) {
          idx = (idx + 1) | 0;
          pos = (pos + 1) | 0;
          const ch = packet.field_0x8[idx];
          if (ch === 0) {
            break;
          }
          if (ch === 0x20) {
            break;
          }
        }
      }
    }
    if (packet.field_0x8[pos] === 0) {
      return 0;
    }
  }
}

// Original: sub_444c75 at 0x444c75
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x418ed8 (+0xfc), 0x426481 (+0x480).
// __fastcall (ecx = CObjList444920), plain ret. Removes and deletes every item whose sub_444d50 returns 0
// (restarting from the first item after each removal), then calls sub_444d70 on every remaining item.
// Returns the final sub_41f3c2 result (0).
/** Deletes player items not marked present, then clears the present flag on the rest. */
export function pruneStalePlayerItems(playerList) {
  let result = playerList.field_0x0.navigate(0x4);
  let item = result;
  for (;;) {
    if (item === 0) {
      result = playerList.field_0x0.navigate(0x4);
      item = result;
      if (item !== 0) {
        do {
          item.clearPresent();
          result = playerList.field_0x0.navigate(0x5);
          item = result;
        } while (item !== 0);
      }
      return result;
    }
    result = item.isPresent();
    if (result === 0) {
      playerList.field_0x0.removeCurrent();
      if (item !== 0) {
        item.destroy(0x1);
      }
      result = playerList.field_0x0.navigate(0x4);
      item = result;
    } else {
      result = playerList.field_0x0.navigate(0x5);
      item = result;
    }
  }
}

// Original: sub_444cf0 at 0x444cf0
// X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
// +0xfc / CNewGameScreen +0x480): 0x41e38e, 0x41e459, 0x41e546, 0x41e57c (sub_41f0e0 / sub_41f160 results).
// __fastcall (ecx = CObjList444920), plain ret. Pops the first item (not deleted) and returns it (0 if empty).
/** Unlinks and returns the first item of the player list (not deleted), or 0. */
export function popFirstPlayerItem(playerList) {
  const item = playerList.field_0x0.navigate(0x4);
  playerList.field_0x0.removeCurrent();
  return item;
}

// Original: sub_445470 at 0x445470
// Ctor of the TCP server object (no direct caller; ecx per _abi.md Q10). __fastcall, plain ret. Returns this.
/** TCP server ctor: inits both CLists, socket = -1, flags cleared, next player id = 1. */
export function initTcpServer(server) {
  server.field_0x4.initList();                            // CList init
  server.field_0x14.initList();                           // CList init
  server.field_0x0 = -1;
  server.field_0x24 = 0;
  G.data_48d8cc = 0;
  server.field_0x28 = 0x1;
  return server;
}

// Original: sub_4454a1 at 0x4454a1
// Dtor of the TCP server object (no direct caller; ecx per _abi.md Q10). __fastcall, plain ret.
// Pops and deletes every item of the CLists at +0x4 and +0x14, closes the socket at +0x0 if not -1,
// then destroys both CLists.
/** TCP server dtor: deletes all list items, closes the socket and destroys both CLists. */
export function destroyTcpServer(server) {
  let list;
  const firstList = server.field_0x4;
  let item = firstList.navigate(0x4);
  if (item !== 0) {
    list = firstList;
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(0x1);
      }
      item = list.navigate(0x4);
    } while (item !== 0);
  }
  const secondList = server.field_0x14;
  item = secondList.navigate(0x4);
  if (item !== 0) {
    list = secondList;
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(0x1);
      }
      item = list.navigate(0x4);
    } while (item !== 0);
  }
  const sock = server.field_0x0;
  if ((sock | 0) !== -1) {
    Ordinal_WSOCK32_3(sock);                             // thunk → WSOCK32 #3 closesocket
  }
  server.field_0x14.destroyList();
  server.field_0x4.destroyList();
  return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
}

// Original: sub_445542 at 0x445542
// __fastcall (ecx = TCP server object), plain ret. Pre-increments the int16 at +0x28 and returns it in ax.
// UNVERIFIED: only ax is written; eax's upper 16 bits are the upper half of the object pointer in the original
// (mov ax, [eax+0x28] with eax = this). The 16-bit value is returned here.
/** Pre-increments and returns the server's 16-bit player id counter at +0x28. */
export function nextServerPlayerId(server) {
  server.field_0x28 = (server.field_0x28 + 1) & 0xffff;
  return server.field_0x28 & 0xffff;
}

// Original: sub_445558 at 0x445558
// __fastcall (ecx = TCP server object), plain ret. Accepts one connection on the listening socket at +0x0,
// makes it non-blocking (sub_433af0), wraps it in a new CRefItem_48d8d0 and appends it to the CList at +0x4.
// Returns -1 if accept or sub_433af0 fails; otherwise the eax of the last call made.
/** Accepts one connection, makes it non-blocking and appends a new connection item. */
export function acceptServerConnection(server) {
  const addrLen = localRef(0x10);
  const addr = zeroInit({}, 'SOCKADDR_IN');           // [ebp-0x14..ebp-0x5]: local SOCKADDR_IN
  // thunk → WSOCK32 #1 accept
  let retVal = Ordinal_WSOCK32_1(server.field_0x0, addr, addrLen);
  const sock = retVal;
  retVal = -1;
  if ((sock | 0) === (retVal | 0)) {
    return retVal;
  }
  retVal = setSocketNonBlocking(sock);
  if ((retVal | 0) === -1) {
    return retVal;
  }
  retVal = new CRefItem_48d8d0();
  let conn = retVal;
  if (conn !== 0) {
    retVal = conn.initRefItem48d8d0(sock, server);
    conn = retVal;
  }
  if (conn === 0) {
    // thunk → WSOCK32 #3 closesocket
    // _abi.json returns_detail lists this exit (0x4455f1) as "none" (thunk result not modelled); closesocket's
    // stdcall result is what eax holds at the ret.
    retVal = Ordinal_WSOCK32_3(sock);
    return retVal;
  }
  retVal = server.field_0x4.insertItem(0x8, conn);
  if ((retVal & 0xffff) === 0x1) {
    return retVal;
  }
  if (conn !== 0) {
    retVal = conn.destroy(0x1);
  }
  return retVal;
}

// Original: sub_4455f2 at 0x4455f2
// cdecl thread start routine (address pushed at 0x445892): s0 = TCP server object. Raises the thread
// priority, runs the server loop sub_445613(s0), then ends the thread (sub_46cd58, _endthread). No return.
/** Server thread entry: raises priority, runs the server loop, then ends the thread. */
export function tcpServerThreadMain(server) {
  const thread = GetCurrentThread();
  SetThreadPriority(thread, 0x2);
  runTcpServerLoop(server);
  crtEndThread();
  return; // eax not set: original returns caller's stale eax (no return path: sub_46cd58 does not return)
}
