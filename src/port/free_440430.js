// free_440430.js — free functions (no owning class per _owners_final.json), batch B_440430.
// Strict port of: sub_440430, sub_440462, sub_440fc6, sub_4420f2, sub_442210, sub_442250, sub_442275,
// sub_4422a4, sub_4422e0, sub_442310, sub_442344, sub_442380, sub_4423c0, sub_442423, sub_442450,
// sub_4424e0, sub_442520, sub_442538, sub_442593, sub_4425f6, sub_442634, sub_442660, sub_4426d0,
// sub_442716, sub_442750.
//
// Representations used in this file:
//  - `char*` byte pointers (Pascal-style message buffers: length byte at [0], text from [1]) are typed-array
//    views (Uint8Array/Int8Array, §12b); `p + 1` is cadd(p, 1); byte reads go through cbyte/csbyte.
//  - The `this` of sub_442450..sub_442750 is an element of the global array G.data_4a1978 (Pool8C_4a1978,
//    1000 × 0x8c, _globals.md 0x4a1978). _layouts.json lists no fields for Pool8C_4a1978 (Q6, "fields out of
//    scope"), so the fields below are named field_0xNN by byte offset with the widths the instructions use:
//    +0x64 FILE* (CRT stream object or 0), +0x68/+0x6c Pool80 element pointers (list head/tail, object or 0),
//    +0x70/+0x72/+0x74/+0x78 int16 (word inc/dec, signed jl at 0x442764), +0x76 int8 (movsx at 0x44276c),
//    +0x7c/+0x80/+0x84/+0x88 int32.
//  - Scalar out-params (`lea r,[ebp-x]; push r`) are localRef(); x86 64-bit helper results are arrays
//    ([eax, edx] for sub_46caf0, [eax, edx, ebx, ecx] for sub_46cbc4 per crt.js).
//  - WSOCK32 import thunk sub_472c4a (`jmp [0x401dd4]`, crt-library.md import table: Ordinal_WSOCK32_6 =
//    getsockname) has no owner and is called by import name (as CCListCommunication_part1.js does).
// <imports>
import { G } from "../runtime/globals.js";
import { cadd, cbyte, csbyte, lo16s, localRef, ult } from "../runtime/mem.js";
import { Ordinal_WSOCK32_6 } from "../runtime/win32.js";
import { crtExit, crtLdiv, crtLmul, fclose, fread, fseek, ftell, fwrite, printf, sprintf, sscanf, strlen } from "./crt.js";
import { shiftBytesRightOneBit } from "./free_43d879.js";
import { freePlayerNode, getPlayerNodeNext, getPlayerNodePrev, recountSessionTurnDone, setPlayerNodeNext, setPlayerNodePrev, setPlayerNodeState } from "./free_4427a0.js";
// </imports>

// Original: sub_440430 at 0x440430
// cdecl (s0 = byte buffer, s1 = count; only the low word is read @0x440438). Returns 1 if any of the first
// (int16)s1 bytes is nonzero, else 0.
/** Returns 1 if any of the first (int16) count bytes is nonzero, else 0. */
export function hasNonZeroByte(buffer, count) {
  const n = lo16s(count);
  let i = 0;
  if (n > i) {
    do {
      if (cbyte(buffer, i) !== 0) {
        return 1;
      }
      i = ((i + 1) << 16) >> 16;
    } while (i < n);
  }
  return 0;
}

// Original: sub_440462 at 0x440462
// cdecl (s0 = base, s1 = pointer to five int32 exponent words, s2 = modulus). Square-and-multiply modular
// exponentiation: the 160-bit exponent is copied big-endian into a 20-byte local, its bits are recorded LSB
// first into the OPBUF byte array G.data_4a1878 (1 = multiply, 2 = square), then replayed from the last entry
// with the CRT 64-bit multiply sub_46caf0 and signed 64-bit div/mod sub_46cbc4. Returns the low dword.
// s1 is the caller's Int32Array (CCListCommunication_part1.js sub_4405f8: var_58 = new Int32Array(6)); element i
// is C ((int*)s1)[i].
/** Square-and-multiply modular exponentiation with a 160-bit exponent. */
export function modularExponentiate(base, exponentWords, modulus) {
  let opCount = 0;
  // [ebp-0x38..ebp-0x25]: 20-byte local exponent buffer (ebp-0x38 + 4*i + k).
  const expBytes = new Uint8Array(0x14);
  let i = opCount;
  do {
    const wordIdx = i;
    const byteOffs = wordIdx << 2;
    const dw = exponentWords[wordIdx] | 0;                      // dword [ecx]
    expBytes[(wordIdx << 2) + 3] = dw & 0xff;
    expBytes[(wordIdx << 2) + 2] = (dw & 0xff00) >>> 8; // [ebp+eax-0x36]
    expBytes[(wordIdx << 2) + 1] = (dw & 0xff0000) >>> 16; // [ebp+eax-0x37]
    expBytes[byteOffs] = ((dw & 0xff000000) >>> 24) & 0xff; // [ebp+edx-0x38]
    i = ((i + 1) << 16) >> 16;
  } while (ult(i & 0xffff, 5));
  let nonZero = hasNonZeroByte(expBytes, 0x14);
  while ((nonZero & 0xffff) !== 0) {
    // last byte of the buffer = exponent LSB
    if ((expBytes[0x13] & 0x1) !== 0) {
      G.data_4a1878[opCount] = 0x1;
      opCount = ((opCount + 1) << 16) >> 16;
      expBytes[0x13] = expBytes[0x13] & 0xfe;
    } else {
      G.data_4a1878[opCount] = 0x2;
      opCount = ((opCount + 1) << 16) >> 16;
      shiftBytesRightOneBit(expBytes, 0x14);
    }
    if (opCount >= 0x100) {
      printf(0x48d638);
      crtExit(1);
    }
    nonZero = hasNonZeroByte(expBytes, 0x14);
  }
  // 64-bit locals result = 1, base = (uint32)s0, modulus = (uint32)s2
  let resultLo = 0x1;
  let resultHi = 0x0;
  const baseLo = base | 0;
  const baseHi = 0;
  const modLo = modulus | 0;
  const modHi = 0;
  i = ((opCount - 1) << 16) >> 16;
  if (i >= 0) {
    do {
      if (G.data_4a1878[i] === 0x1) {
        const m = crtLmul(baseHi, resultHi, resultLo, baseLo);
        resultLo = m[0];
        resultHi = m[1];
        const d = crtLdiv(modHi, resultHi, resultLo, modLo);
        resultLo = d[2];
        resultHi = d[3];
      } else {
        const m = crtLmul(resultHi, resultHi, resultLo, resultLo);
        resultLo = m[0];
        resultHi = m[1];
        // eax/edx = result
        const d = crtLdiv(modHi, resultHi, resultLo, modLo);
        resultLo = d[2];
        resultHi = d[3];
      }
      i = ((i - 1) << 16) >> 16;
    } while (i >= 0);
  }
  return resultLo;
}

// Original: sub_440fc6 at 0x440fc6
// No direct call site; ecx read before write -> ecx param. Class of ecx unknown (unreferenced
// function located between CCListCommunication methods); field named by offset.
/** Returns 1 if the comm object's +0x118 handle is set, else 0. */
export function hasCommHandle(comm) {
  // inc eax  ->  field != 0 ? 1 : 0
  // CF = 1 only for 0; +0x118 is a ptr/HANDLE (_layouts.json CCListCommunication 0x118), so no >>> 0 coercion
  const cf = comm.field_0x118 === 0 ? 1 : 0;
  return (-cf + 1) | 0;
}

// Original: sub_4420f2 at 0x4420f2
// No direct call site; ecx read before write -> ecx param. `ret 8`. Calls the WSOCK32 #6
// (getsockname) import thunk sub_472c4a with (this->field_0x0, s0, &s1) — the third argument is the address
// of this function's own second stack argument (lea eax, [ebp+0xc]).
/** Calls getsockname on the comm object's socket. */
export function querySocketName(comm, addrBuffer, addrLength) {
  const var_s1 = localRef(addrLength);                      // address of the s1 slot
  // thunk → WSOCK32 #6 getsockname
  Ordinal_WSOCK32_6(comm.field_0x0, addrBuffer, var_s1);
  // _abi.json returns "none"; in the instructions eax still holds the getsockname result here (abi_notes).
  return; // eax not set: original returns caller's stale eax
}

// Original: sub_442210 at 0x442210
// cdecl (s0 = Pascal string). NUL-terminates the text at s0[1 + (signed)s0[0]], sscanf("%d") it; returns the
// low word (zero-extended) on success, else 0.
/** Parses the leading integer code of a Pascal-style message; 0 on failure. */
export function parseMessageCode(message) {
  // local dword [ebp-4]; mov word [ebp-4], ax.
  // The upper word of the local is the caller's stale eax; "%d" overwrites the whole dword on success, and the
  // local is only read on success, so the stale half is never observed.
  const code = localRef(0);
  const text = cadd(message, 1);
  const len = csbyte(message, 0);
  // mov byte [ebx+ecx], al (al = 0). ebx = s0 + 1, so the target is byte (1 + ecx) of s0.
  // A length byte of 0xff (ecx = -1) hits s0[0] itself. A length byte in 0x80..0xfe is sign-extended, so
  // the original writes before s0, which a byte view cannot represent.
  if (len < -1) {
    throw new Error('sub_442210: write before the start of s0 (UNVERIFIED, §12b)');
  }
  // Here ecx is -1..0x7f, so the target is s0[0..0x80]. Both callers pass 0x100-byte stack receive buffers
  // (sub_444de7 [ebp-0x118] @0x444e2a; sub_442960 @0x44296b, whose only caller 0x44528b passes sub_445098's
  // [ebp-0x108]), so this store is always inside the buffer.
  cadd(message, 0)[1 + len] = 0;
  const scanned = sscanf(text, 0x48d6c0, code);
  if (scanned !== 0x1) {
    return 0;
  }
  return code.get() & 0xffff;
}

// Original: sub_442250 at 0x442250
// cdecl (s0 = char buffer, s1 = int16 value). sprintf(s0, "%d", (int16)s1); returns strlen(s0).
/** Writes an int16 as decimal into a buffer and returns its length. */
export function formatShortDecimal(buffer, value) {
  sprintf(buffer, 0x48d6c0, lo16s(value));
  return strlen(buffer);
}

// Original: sub_442275 at 0x442275
// cdecl (s0 = Pascal string). sscanf(s0 + 1, "%*d %*d %d", &local); returns the low byte (zero-extended) on
// success, else 0.
/** Parses the third integer of a Pascal-style message as a byte; 0 on failure. */
export function parseMessageThirdByte(message) {
  // local dword [ebp-4], uninitialised; only read after sscanf assigned it
  const value = localRef(0);
  // "%*d %*d %d"
  const scanned = sscanf(cadd(message, 1), 0x48d6c3, value);
  if (scanned !== 0x1) {
    return 0;
  }
  return value.get() & 0xff;
}

// Original: sub_4422a4 at 0x4422a4
// cdecl (s0 = Pascal buffer, s1 = int32, s2 = int16). sprintf(s0 + 1, "%d %ld %d\n", 7, s1, (int16)s2);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
/** Formats message code 7 "7 value playerId" into a Pascal-style buffer. */
export function formatJoinReplyMessage(buffer, value, playerId) {
  const text = cadd(buffer, 1);
  // "%d %ld %d\n"
  sprintf(text, 0x48d6ce, 0x7, value, lo16s(playerId));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_4422e0 at 0x4422e0
// cdecl (s0 = Pascal string, s1/s2 = out-pointers from the caller). sscanf(s0 + 1, "%*d %d %ld", s1, s2);
// returns 0 if both were assigned, else -1.
/** Parses the session index and value of a join message; 0 if both read, else -1. */
export function parseJoinRequest(message, outSessionIndex, outValue) {
  // "%*d %d %ld"
  const scanned = sscanf(cadd(message, 1), 0x48d6d9, outSessionIndex, outValue);
  if (scanned !== 0x2) {
    return -1;
  }
  return 0;
}

// Original: sub_442310 at 0x442310
// cdecl (s0 = Pascal buffer, s1 = int8 value). sprintf(s0 + 1, "%d %d\n", 5, (int8)s1);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
/** Formats message code 5 "5 turn" into a Pascal-style buffer. */
export function formatTurnMessage(buffer, turn) {
  const turnValue = (((turn << 24) >> 24) << 16) >> 16;
  const text = cadd(buffer, 1);
  sprintf(text, 0x48d6e4, 0x5, turnValue);
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_442344 at 0x442344
// cdecl (s0 = Pascal buffer, s1/s2 = int16 values). sprintf(s0 + 1, "%d %d %d\n", 2, (int16)s1, (int16)s2);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
/** Formats message code 2 "2 playerId value" into a Pascal-style buffer. */
export function formatPlayerJoinRecord(buffer, playerId, value) {
  const text = cadd(buffer, 1);
  // "%d %d %d\n"
  sprintf(text, 0x48d6eb, 0x2, lo16s(playerId), lo16s(value));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_442380 at 0x442380
// cdecl (s0 = Pascal buffer, s1 = int32, s2 = int16). sprintf(s0 + 1, "%d %ld %d\n", 0x13, s1, (int16)s2);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
/** Formats message code 0x13 "19 value word" into a Pascal-style buffer. */
export function formatPlayerCaughtUpRecord(buffer, value, playerWord) {
  const text = cadd(buffer, 1);
  // "%d %ld %d\n"
  sprintf(text, 0x48d6ce, 0x13, value, lo16s(playerWord));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_4423c0 at 0x4423c0
// cdecl (s0 = int16 index; only the low word is read @0x4423c5). Index -1: returns the first element of
// G.data_4a1978 (Pool8C[1000], stride 0x8c) for which sub_4427e7 returns 0, or 0 if none. Otherwise returns
// &G.data_4a1978[index] for 0 <= index < 1000, else 0.
/** Returns the game session at index, or the first free one for index -1, else 0. */
export function getGameSession(index) {
  const idx = lo16s(index);
  if (idx === -1) {
    let i = 0;
    do {
      const session = G.data_4a1978[i];
      const useState = session.getUseState();
      if (useState === 0) {
        return session;
      }
      i = (i + 1) & 0xffff;
    } while (ult(i, 0x3e8));
    return 0;
  }
  if (idx < 0) {
    return 0;
  }
  if (idx >= 0x3e8) {
    return 0;
  }
  return G.data_4a1978[idx];
}

// Original: sub_442423 at 0x442423
// No params. Returns sub_4423c0(-1) (first free Pool8C element or 0).
/** Returns the first unused game session, or 0. */
export function findFreeGameSession() {
  return getGameSession(-1);
}

// Original: sub_4424e0 at 0x4424e0
// thiscall (ecx = Pool8C element), plain ret. Marks the element free, unlinks every node from the list head
// +0x68 with sub_442538, closes the +0x64 stream. Returns 0.
/** Frees a game session: unlinks all its players and closes its log file. */
export function closeGameSession(session) {
  session.field_0x88 = 0x0;
  if (session.field_0x68) {
    do {
      unlinkSessionPlayer(session, session.field_0x68);
    } while (session.field_0x68);
  }
  fclose(session.field_0x64);
  return 0;
}

// Original: sub_442520 at 0x442520
// thiscall (ecx = Pool8C element), plain ret. Sets +0x88 = 2; eax is left = this (0x442527).
/** Sets a game session's +0x88 state to 2 and returns it. */
export function markGameSessionClosing(session) {
  session.field_0x88 = 0x2;
  return session;
}

// Original: sub_442538 at 0x442538
// thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Unlinks node s0 from the doubly linked list
// (+0x68 head, +0x6c tail) using the node accessors sub_442870 / sub_442890 / sub_4428b0 / sub_4428d0, then
// calls sub_442945 on the node and returns its eax.
/** Removes a player node from a game session's linked list and resets its state. */
export function unlinkSessionPlayer(session, player) {
  const prev = getPlayerNodePrev(player);
  const next = getPlayerNodeNext(player);
  if (prev) {
    setPlayerNodeNext(prev, next);
  }
  if (next) {
    setPlayerNodePrev(next, prev);
  }
  if (!prev) {
    session.field_0x68 = next;
  }
  if (!next) {
    session.field_0x6c = prev;
  }
  return freePlayerNode(player);
}

// Original: sub_442593 at 0x442593
// thiscall (ecx = Pool8C element, s0 = Pool80 node, s1 = int32 flag), `ret 8`. Returns ax-only per _abi.json:
// eax at the ret is the last callee's eax (printf on the finish path, sub_442750 otherwise); no caller uses it
// (0x44519f, 0x4452a5).
/** Removes or marks a session player gone; closes the session when none remain. */
export function dropSessionPlayer(session, player, markDisconnected) {
  if (markDisconnected !== 0x1) {
    unlinkSessionPlayer(session, player);
    session.field_0x70 = ((session.field_0x70 - 1) << 16) >> 16;
  } else {
    setPlayerNodeState(player, 0x3);
  }
  session.field_0x72 = ((session.field_0x72 - 1) << 16) >> 16;
  const connectedCount = session.field_0x72;
  if (session.field_0x70 === 0 || connectedCount === 0) {
    closeGameSession(session);
    return printf(0x48d709);                    // ax-only: eax = printf result
  }
  recountSessionTurnDone(session);
  return advanceSessionTurn(session);
}

// Original: sub_4426d0 at 0x4426d0
// thiscall (ecx = Pool8C element, s0 = Pascal buffer), `ret 4`. Writes the s0[0] + 1 bytes of s0 at file
// offset +0x7c of the +0x64 stream and stores the new ftell position in +0x7c (returned).
/** Writes a Pascal-style message at the session log's end offset and updates it. */
export function appendSessionRecord(session, message) {
  fseek(session.field_0x64, session.field_0x7c, 0x0);
  const recordLen = (cbyte(message, 0) + 1) | 0;
  fwrite(message, 0x1, recordLen, session.field_0x64);
  const filePos = ftell(session.field_0x64);
  session.field_0x7c = filePos;
  return filePos;
}

// Original: sub_442716 at 0x442716
// thiscall (ecx = Pool8C element, s0 = destination buffer, s1 = byte count, s2 = file offset), `ret 0xc`.
// fseek(+0x64, s2, SEEK_SET); returns fread(s0, 1, s1, +0x64).
/** Reads bytes from a game session's log file at the given offset. */
export function readSessionLog(session, buffer, byteCount, fileOffset) {
  fseek(session.field_0x64, fileOffset, 0x0);
  return fread(buffer, 0x1, byteCount, session.field_0x64);
}

// Original: sub_442750 at 0x442750
// thiscall (ecx = Pool8C element), plain ret. When the word +0x74 has reached the word +0x72, resets +0x74,
// advances the byte +0x76 modulo 0x80, formats it with sub_442310 into a local buffer and appends that to the
// file with sub_4426d0. Returns ax-only per _abi.json: ax = word +0x74 on the early exit (upper eax stale),
// else eax = sub_4426d0's result.
/** When all players are ready, bumps the session turn and logs a turn message. */
export function advanceSessionTurn(session) {
  const msgBuffer = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442753)
  const doneCount = session.field_0x74;
  if (doneCount < session.field_0x72) {
    return doneCount;                                      // ax-only result
  }
  session.field_0x74 = 0x0;
  const nextTurn = (session.field_0x76 + 1) | 0;
  const turn = (nextTurn % 0x80) | 0;
  session.field_0x76 = (turn << 24) >> 24;
  formatTurnMessage(msgBuffer, turn);
  return appendSessionRecord(session, msgBuffer);
}
