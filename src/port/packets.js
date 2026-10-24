// Building and parsing network messages; sequence number comparisons.
// <imports>
import { cadd, csbyte, int16, localRef, ule, ult } from "../runtime/mem.js";
import { sprintf, sscanf, strlen } from "./crt.js";
// </imports>

// Original: sub_442210 at 0x442210
// NUL-terminates the text after the (signed) length byte and parses it with "%d"; returns the low word on
// success, else 0.
/** Parses the leading integer code of a Pascal-style message; 0 on failure. */
export function parseMessageCode(message) {
  // The original leaves the upper half of this local stale; "%d" overwrites it on success and the local is only
  // read on success, so the stale half is never observed.
  const code = localRef(0);
  const text = cadd(message, 1);
  const len = csbyte(message, 0);
  // A length byte of 0xff (-1) hits the length byte itself. A length byte in 0x80..0xfe is sign-extended, so
  // the original writes before the buffer, which a byte view cannot represent.
  if (len < -1) {
    throw new Error('sub_442210: write before the start of s0 (UNVERIFIED)');
  }
  // Here the length is -1..0x7f, so the target is message[0..0x80]. Both callers pass 0x100-byte receive buffers,
  // so this store is always inside the buffer.
  cadd(message, 0)[1 + len] = 0;
  const scanned = sscanf(text, "%d", code);
  if (scanned !== 1) {
    return 0;
  }
  return code.get() & 0xffff;
}

// Original: sub_442250 at 0x442250
/** Writes an int16 as decimal into a buffer and returns its length. */
export function formatShortDecimal(buffer, value) {
  sprintf(buffer, "%d", int16(value));
  return strlen(buffer);
}

// Original: sub_442275 at 0x442275
/** Parses the third integer of a Pascal-style message as a byte; 0 on failure. */
export function parseMessageThirdByte(message) {
  // uninitialised in the original; only read after sscanf assigned it
  const value = localRef(0);
  // "%*d %*d %d"
  const scanned = sscanf(cadd(message, 1), "%*d %*d %d", value);
  if (scanned !== 1) {
    return 0;
  }
  return value.get() & 0xff;
}

// Original: sub_4422a4 at 0x4422a4
// Returns the text length (also stored in the length byte).
/** Formats message code 7 "7 value playerId" into a Pascal-style buffer. */
export function formatJoinReplyMessage(buffer, value, playerId) {
  const text = cadd(buffer, 1);
  // "%d %ld %d\n"
  sprintf(text, "%d %ld %d\n", 7, value, int16(playerId));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_4422e0 at 0x4422e0
/** Parses the session index and value of a join message; 0 if both read, else -1. */
export function parseJoinRequest(message, outSessionIndex, outValue) {
  // "%*d %d %ld"
  const scanned = sscanf(cadd(message, 1), "%*d %d %ld", outSessionIndex, outValue);
  if (scanned !== 2) {
    return -1;
  }
  return 0;
}

// Original: sub_442310 at 0x442310
// Returns the text length (also stored in the length byte).
/** Formats message code 5 "5 turn" into a Pascal-style buffer. */
export function formatTurnMessage(buffer, turn) {
  const turnValue = (turn << 24) >> 24;
  const text = cadd(buffer, 1);
  sprintf(text, "%d %d\n", 5, turnValue);
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_442344 at 0x442344
// Returns the text length (also stored in the length byte).
/** Formats message code 2 "2 playerId value" into a Pascal-style buffer. */
export function formatPlayerJoinRecord(buffer, playerId, value) {
  const text = cadd(buffer, 1);
  // "%d %d %d\n"
  sprintf(text, "%d %d %d\n", 2, int16(playerId), int16(value));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_442380 at 0x442380
// Returns the text length (also stored in the length byte).
/** Formats message code 0x13 "19 value word" into a Pascal-style buffer. */
export function formatPlayerCaughtUpRecord(buffer, value, playerWord) {
  const text = cadd(buffer, 1);
  // "%d %ld %d\n"
  sprintf(text, "%d %ld %d\n", 0x13, value, int16(playerWord));
  const len = strlen(text);
  buffer[0] = len & 0xff;
  return len;
}

// Original: sub_465160 at 0x465160
/** Returns 1 when sequence <= reference (unsigned), else 0. */
export function isSequenceAtOrBefore(sequence, reference) {
  let result = 1;
  if (!ule(sequence, reference)) {
    result = 0;
  }
  return result;
}

// Original: sub_465174 at 0x465174
/** Returns 1 when sequence < reference (unsigned), else 0. */
export function isSequenceBefore(sequence, reference) {
  return ult(sequence, reference) ? 1 : 0;
}

// Original: sub_465186 at 0x465186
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
