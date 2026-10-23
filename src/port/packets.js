// Building and parsing network messages; sequence number comparisons.
// <imports>
import { cadd, csbyte, int16, localRef, ule, ult } from "../runtime/mem.js";
import { sprintf, sscanf, strlen } from "./crt.js";
// </imports>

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
  if (scanned !== 1) {
    return 0;
  }
  return code.get() & 0xffff;
}

// Original: sub_442250 at 0x442250
// cdecl (s0 = char buffer, s1 = int16 value). sprintf(s0, "%d", (int16)s1); returns strlen(s0).
/** Writes an int16 as decimal into a buffer and returns its length. */
export function formatShortDecimal(buffer, value) {
  sprintf(buffer, 0x48d6c0, int16(value));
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
  if (scanned !== 1) {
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
  sprintf(text, 0x48d6ce, 7, value, int16(playerId));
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
  if (scanned !== 2) {
    return -1;
  }
  return 0;
}

// Original: sub_442310 at 0x442310
// cdecl (s0 = Pascal buffer, s1 = int8 value). sprintf(s0 + 1, "%d %d\n", 5, (int8)s1);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
/** Formats message code 5 "5 turn" into a Pascal-style buffer. */
export function formatTurnMessage(buffer, turn) {
  const turnValue = (turn << 24) >> 24;
  const text = cadd(buffer, 1);
  sprintf(text, 0x48d6e4, 5, turnValue);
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
  sprintf(text, 0x48d6eb, 2, int16(playerId), int16(value));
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
  sprintf(text, 0x48d6ce, 0x13, value, int16(playerWord));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_465160 at 0x465160
// cdecl (s0, s1): returns 1 when s0 <= s1 (unsigned, jbe), else 0.
/** Returns 1 when sequence <= reference (unsigned), else 0. */
export function isSequenceAtOrBefore(sequence, reference) {
  let result = 1;
  if (!ule(sequence, reference)) {
    result = 0;
  }
  return result;
}

// Original: sub_465174 at 0x465174
// cdecl (s0, s1): returns 1 when s0 < s1 (unsigned), else 0.
/** Returns 1 when sequence < reference (unsigned), else 0. */
export function isSequenceBefore(sequence, reference) {
  return ult(sequence, reference) ? 1 : 0;
}

// Original: sub_465186 at 0x465186
// cdecl (s0, s1): returns 1 when (s0 == 0 && s1 == -2) or s1 + 1 == s0, else 0.
/** Returns 1 when sequence == previous + 1 (or 0 after -2), else 0. */
export function isSequenceSuccessor(sequence, previous) {
  if (sequence === 0 && (previous | 0) === -2) {
    return 1;
  }
  if (((previous + 1) | 0) === (sequence | 0)) {
    return 1;
  }
  return 0;
}
