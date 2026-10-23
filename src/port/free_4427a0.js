// free_4427a0.js — free functions (no owning class per _owners_final.json), batch B_4427a0.
// Strict port of: sub_4427a0, sub_4427c0, sub_4427d6, sub_442800, sub_442840, sub_442870, sub_442890,
// sub_4428b0, sub_4428d0, sub_4428f0, sub_442945, sub_442960, sub_4429e0, sub_442a07, sub_442a18, sub_442a30,
// sub_442aa1, sub_442ab2, sub_442ac8, sub_442ae0, sub_442af8, sub_442b10, sub_442b26, sub_442b50, sub_442c32.
//
// Representations used in this file:
//  - `this` of sub_4427a0, sub_4427c0, sub_4427d6, sub_442800, sub_442b50 is an element of G.data_4a1978
//    (CRelayGame, 1000 × 0x8c, _globals.md 0x4a1978): sub_442960 / sub_442a30 call them with ecx = [CRelayPlayer+0x64],
//    which sub_4429e0 sets from sub_442660's CRelayGame `this` (free_440430.js). _layouts.json lists no fields for
//    CRelayGame, so fields are field_0xNN with the widths the instructions use, matching free_440430.js:
//    +0x68 CRelayPlayer pointer (list head), +0x74/+0x78 int16 (word inc/write; signed jl at 0x442764), +0x76 int8
//    (movsx at 0x44276c), +0x7c int32.
//  - `this` of sub_442870, sub_442890, sub_4428b0, sub_4428d0, sub_442945, sub_442960, sub_4429e0, sub_442a07,
//    sub_442a18, sub_442a30, sub_442aa1, sub_442ab2, sub_442ac8, sub_442ae0, sub_442af8, sub_442b10 is an element of
//    G.data_4c3c58 (CRelayPlayer, 1000 × 0x80, _globals.md 0x4c3c58; handed out by sub_4428f0). _layouts.json lists
//    no fields; widths per instructions: +0x64 CRelayGame pointer, +0x68 int32, +0x6c/+0x70 CRelayPlayer pointers
//    (prev/next, sub_442538 / sub_442660), +0x74 int32, +0x78 int8 (byte; written -1 at 0x4429f1), +0x7a int16,
//    +0x7c int32.
//  - `this` of sub_442c32 is a CPacket (_layouts.json CPacket: +0x8 u8[256] Pascal-style buffer, length byte at
//    [0], text from [1]); byte pointer `esi + ebx + 8` is field_0x8.subarray(ebx).
// <imports>
import { G } from "../runtime/globals.js";
import { int16, uge, ult } from "../runtime/mem.js";
import { atoi, crtVecCtor } from "./crt.js";
import { advanceSessionTurn, appendSessionRecord, formatPlayerCaughtUpRecord, markGameSessionClosing, parseMessageCode, parseMessageThirdByte } from "./free_440430.js";
// </imports>

// Original: sub_4427a0 at 0x4427a0
// thiscall on CRelayGame: ++(int16)+0x74, then sub_442750 (which resets the counter and writes a record when it
// reaches +0x72). Returns ax-only per _abi.json: eax is whatever sub_442750 left.
/** Counts one more player done with the turn; advances the session turn when all are done. */
export function registerSessionTurnDone(session) {
  session.field_0x74 = ((session.field_0x74 + 1) << 16) >> 16;
  return advanceSessionTurn(session);
}

// Original: sub_4427d6 at 0x4427d6
// thiscall on CRelayGame: returns the dword at +0x7c.
/** Returns the session log file's write position (bytes logged so far). */
export function getSessionLogLength(session) {
  return session.field_0x7c | 0;
}

// Original: sub_442800 at 0x442800
// thiscall on CRelayGame: (int16)+0x74 = number of CRelayPlayer list entries (from head +0x68, linked by +0x70) whose
// byte +0x78 equals this byte +0x76.
/** Recounts session players whose turn byte equals the session's current turn. */
export function recountSessionTurnDone(session) {
  let node = session.field_0x68;
  session.field_0x74 = 0;
  if (node) {
    // pointers to this's fields, read below
    do {
      const turn = getPlayerNodeTurn(node);
      if ((turn & 0xff) === (session.field_0x76 & 0xff)) {
        session.field_0x74 = ((session.field_0x74 + 1) << 16) >> 16;
      }
      node = getPlayerNodeNext(node);
    } while (node);
  }
  return; // eax not set: original returns caller's stale eax (or sub_442890's 0 when the loop ran)
}

// Original: sub_442840 at 0x442840
// Static initializer: construct the 1000 CRelayGame elements of G.data_4a1978 with sub_442432.
/** Static initializer: constructs the 1000 game session slots. */
export function initGameSessionPool() {
  return crtVecCtor(G.data_4a1978, 0x8c, 0x3e8, 0x442432, 0);
}

// Original: sub_442870 at 0x442870
// thiscall on CRelayPlayer: returns the dword at +0x6c (previous entry).
/** Returns the previous player node in the session list. */
export function getPlayerNodePrev(node) {
  return node.field_0x6c;
}

// Original: sub_442890 at 0x442890
// thiscall on CRelayPlayer: returns the dword at +0x70 (next entry).
/** Returns the next player node in the session list. */
export function getPlayerNodeNext(node) {
  return node.field_0x70;
}

// Original: sub_4428b0 at 0x4428b0
// thiscall on CRelayPlayer, ret 4: +0x70 = s0. eax = s0 on return.
/** Sets the next-node link of a player node. */
export function setPlayerNodeNext(node, next) {
  node.field_0x70 = next;
  return next;
}

// Original: sub_4428d0 at 0x4428d0
// thiscall on CRelayPlayer, ret 4: +0x6c = s0. eax = s0 on return.
/** Sets the previous-node link of a player node. */
export function setPlayerNodePrev(node, prev) {
  node.field_0x6c = prev;
  return prev;
}

// Original: sub_4428f0 at 0x4428f0
// Returns the first element of G.data_4c3c58 (CRelayPlayer[1000], stride 0x80) whose state sub_442a90 (+0x74) is 0,
// or 0 if none.
/** Returns the first free player node in the pool of 1000, or 0. */
export function findFreePlayerNode() {
  let i = 0;
  do {
    const node = G.data_4c3c58[(i << 16) >> 16];
    const state = node.getState();
    if (state === 0) {
      return node;
    }
    i = (i + 1) & 0xffff;
  } while (i < 0x3e8);
  return 0;
}

// Original: sub_442945 at 0x442945
// thiscall on CRelayPlayer: state +0x74 = 0. eax = this on return.
/** Marks a player node free (state 0). */
export function freePlayerNode(node) {
  node.field_0x74 = 0;
  return node;
}

// Original: sub_442960 at 0x442960
// thiscall on CRelayPlayer, ret 4: s0 = Pascal-style message buffer (byte view). Dispatches on the message code parsed
// by sub_442210. Always returns 0.
/** Dispatches a player's message: start, turn-done ack, or append to the session log. */
export function handlePlayerNodeMessage(node, message) {
  const code = (parseMessageCode(message) << 16) >> 16;
  if (code === 3) {
    markGameSessionClosing(node.field_0x64);
    appendSessionRecord(node.field_0x64, message);
  } else if (code === 4) {
    if ((node.field_0x74 | 0) === 2) {
      const turn = parseMessageThirdByte(message);
      if ((node.field_0x78 & 0xff) !== (turn & 0xff)) {
        node.field_0x78 = (turn << 24) >> 24;
        const al_1 = getSessionTurn(node.field_0x64);
        if ((al_1 & 0xff) === (node.field_0x78 & 0xff)) {
          registerSessionTurnDone(node.field_0x64);
        }
      }
    }
  } else {
    appendSessionRecord(node.field_0x64, message);
  }
  return 0;
}

// Original: sub_442a07 at 0x442a07
// thiscall on CRelayPlayer: returns the dword at +0x64 (owning CRelayGame).
/** Returns the game session that owns a player node. */
export function getPlayerNodeSession(node) {
  return node.field_0x64;
}

// Original: sub_442a18 at 0x442a18
// thiscall on CRelayPlayer: returns the dword at +0x68.
/** Returns how many bytes of the session log were sent to this player. */
export function getPlayerNodeSentOffset(node) {
  return node.field_0x68 | 0;
}

// Original: sub_442a30 at 0x442a30
// thiscall on CRelayPlayer, ret 4: +0x68 = s0; if state is 1 and the owner's +0x7c equals it, set state 2, format a
// record (sub_442380) and write it through the owner (sub_4426d0), then sub_4427a0 on the owner.
// Returns ax-only per _abi.json; eax per path is returned as the original leaves it (no caller reads it).
/** Stores the sent offset; once a joining player catches up, logs its join and counts it. */
export function updatePlayerSentOffset(node, offset) {
  const record = new Uint8Array(0x104);            // [ebp-0x104]: char[0x104] local (sub esp, 0x104 @0x442a33)
  let result = offset;
  node.field_0x68 = result;
  if ((node.field_0x74 | 0) !== 1) {
    return result;
  }
  result = getSessionLogLength(node.field_0x64);
  if (result !== (node.field_0x68 | 0)) {
    return result;
  }
  node.field_0x74 = 2;
  // The dword pushed from +0x7a is read by sub_442380 as a word (movsx word [ebp+0x10] @0x442388), so only the
  // int16 field +0x7a is passed.
  formatPlayerCaughtUpRecord(record, node.field_0x7c, node.field_0x7a);
  appendSessionRecord(node.field_0x64, record);
  result = registerSessionTurnDone(node.field_0x64);
  // sub_442380's three slots
  return result;
}

// Original: sub_442aa1 at 0x442aa1
// thiscall on CRelayPlayer: returns the byte at +0x78 in al.
/** Returns the player's last acknowledged turn byte. */
export function getPlayerNodeTurn(node) {
  // mov al, byte [eax+0x78]. The upper 24 bits of eax are the object pointer's; the only caller
  // (0x44281b, sub_442800) compares al only.
  return node.field_0x78 & 0xff;
}

// Original: sub_442ab2 at 0x442ab2
// thiscall on CRelayPlayer, ret 4: state +0x74 = s0. eax = s0 on return.
/** Sets a player node's state (0 free, 1 joining, 2 active, 3 disconnected). */
export function setPlayerNodeState(node, state) {
  node.field_0x74 = state | 0;
  return state;
}

// Original: sub_442ac8 at 0x442ac8
// thiscall on CRelayPlayer: returns the word at +0x7a in ax.
/** Returns a player node's player id word. */
export function getPlayerNodeId(node) {
  // mov ax, word [eax+0x7a]. The upper 16 bits of eax are the object pointer's; the only caller
  // (0x444ec8, sub_444de7) stores ax only.
  return node.field_0x7a;
}

// Original: sub_442ae0 at 0x442ae0
// thiscall on CRelayPlayer, ret 4: (int16)+0x7a = low word of s0. Returns ax-only (the stored word).
/** Sets a player node's player id word. */
export function setPlayerNodeId(node, playerId) {
  const id = int16(playerId);
  node.field_0x7a = id;
  return id;
}

// Original: sub_442af8 at 0x442af8
// thiscall on CRelayPlayer (ecx param per Q10, _abi.json q10_ecx_added): returns the dword at +0x7c.
/** Returns the player node's start offset dword (+0x7c). */
export function getPlayerNodeStartOffset(node) {
  return node.field_0x7c | 0;
}

// Original: sub_442b10 at 0x442b10
// thiscall on CRelayPlayer, ret 4: +0x7c = s0. eax = s0 on return.
/** Sets the player node's start offset dword (+0x7c). */
export function setPlayerNodeStartOffset(node, offset) {
  node.field_0x7c = offset | 0;
  return offset;
}

// Original: sub_442b26 at 0x442b26
// Static initializer: construct the 1000 CRelayPlayer elements of G.data_4c3c58 with sub_442930.
/** Static initializer: constructs the 1000 player node slots. */
export function initPlayerNodePool() {
  return crtVecCtor(G.data_4c3c58, 0x80, 0x3e8, 0x442930, 0);
}

// Original: sub_442b50 at 0x442b50
// thiscall on CRelayGame: returns the byte at +0x76 in al.
/** Returns the session's current turn byte. */
export function getSessionTurn(session) {
  // mov al, byte [eax+0x76]. The upper 24 bits of eax are the object pointer's; the only caller
  // (0x4429b4, sub_442960) compares al only.
  return session.field_0x76 & 0xff;
}

// Original: sub_442c32 at 0x442c32
// thiscall on CPacket, ret 4: returns 1 if the packet text (field_0x8 from [1]) contains two spaces and the
// number after the second one (atoi) equals the low word of s0; else 0.
/** True if the packet's third token parses to the given player number. */
export function isPacketForPlayer(packet, playerNumber) {
  let pos = 1;
  let spaces = 0;
  if (packet.field_0x8[1] !== 0) {
    let ecxIdx = 1;
    for (;;) {
      // UNVERIFIED: if field_0x8 holds no NUL after [1] before the second space, the original reads past the
      // 256-byte array (into +0x108 and beyond) here.
      if (packet.field_0x8[ecxIdx] === 0x20) {
        spaces = (spaces + 1) | 0;
      }
      ecxIdx = ecxIdx + 1;
      pos = (pos + 1) | 0;
      if (uge(spaces, 2)) break;
      if (packet.field_0x8[ecxIdx] === 0) break;
    }
  }
  if (spaces === 2) {
    if (packet.field_0x8[pos] !== 0) {
      const value = atoi(packet.field_0x8.subarray(pos));
      if ((value & 0xffff) === (playerNumber & 0xffff)) {
        return 1;
      }
    }
  }
  return 0;
}
