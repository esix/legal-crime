// Building and parsing network messages; sequence number comparisons.
// <imports>
import { encodeCp1251 } from "../runtime/cp1251.js";
import { cadd, csbyte, int16, int8, ule, ult } from "../runtime/mem.js";
import { format, scanText, strlen } from "./crt.js";
// </imports>

// Stores text as a NUL-terminated cp1251 string at buffer[offset], as sprintf into the buffer did; returns its
// length in bytes.
// UNVERIFIED: the original writes past the end of the buffer when the text does not fit; here the text is cut so
// that it and its NUL fit (the last byte of the buffer becomes the NUL), and nothing is stored when offset is at or
// past the end.
export function storeText(buffer, offset, text) {
  const bytes = encodeCp1251(text);
  const room = buffer.length - offset;
  if (room <= 0) {
    return 0;
  }
  const length = Math.min(bytes.length, room - 1);
  buffer.set(bytes.subarray(0, length), offset);
  buffer[offset + length] = 0;
  return length;
}

// A string as the messages carry it: its length in bytes, a space, then the text.
export function lengthPrefixed(text) {
  return format("%lu %s", strlen(text), text);
}

// Stores a Pascal-style message: the text from buffer[1] and its length (low 8 bits) in buffer[0]. Returns the
// length.
export function storeMessage(buffer, text) {
  const length = storeText(buffer, 1, text);
  buffer[0] = length & 0xff;
  return length;
}

// Original: sub_442210 at 0x442210
// NUL-terminates the text after the (signed) length byte and parses it with "%d"; returns the low word on
// success, else 0.
/** Parses the leading integer code of a Pascal-style message; 0 on failure. */
export function parseMessageCode(message) {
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
  const { count, values } = scanText(text, "%d");
  return count === 1 ? values[0] & 0xffff : 0;
}

// Original: sub_442250 at 0x442250
/** Writes an int16 as decimal into a buffer and returns its length. */
export function formatShortDecimal(buffer, value) {
  return storeText(buffer, 0, format("%d", int16(value)));
}

// Original: sub_442275 at 0x442275
/** Parses the third integer of a Pascal-style message as a byte; 0 on failure. */
export function parseMessageThirdByte(message) {
  const { count, values } = scanText(cadd(message, 1), "%*d %*d %d");
  return count === 1 ? values[0] & 0xff : 0;
}

// Original: sub_4422a4 at 0x4422a4
// Returns the text length (also stored in the length byte).
/** Formats message code 7 "7 value playerId" into a Pascal-style buffer. */
export function formatJoinReplyMessage(buffer, value, playerId) {
  return storeMessage(buffer, format("%d %ld %d\n", 7, value, int16(playerId)));
}

// Original: sub_4422e0 at 0x4422e0
// (The original stores the two numbers through out-pointers and returns 0, or -1 when it could not read both.)
/** Parses "<code> <session index> <start offset>": { sessionIndex, startOffset }, or null if malformed. */
export function parseJoinRequest(message) {
  const { count, values } = scanText(cadd(message, 1), "%*d %d %ld");
  return count === 2 ? { sessionIndex: values[0], startOffset: values[1] } : null;
}

// Original: sub_442310 at 0x442310
// Returns the text length (also stored in the length byte).
/** Formats message code 5 "5 turn" into a Pascal-style buffer. */
export function formatTurnMessage(buffer, turn) {
  return storeMessage(buffer, format("%d %d\n", 5, int8(turn)));
}

// Original: sub_442344 at 0x442344
// Returns the text length (also stored in the length byte).
/** Formats message code 2 "2 playerId value" into a Pascal-style buffer. */
export function formatPlayerJoinRecord(buffer, playerId, value) {
  return storeMessage(buffer, format("%d %d %d\n", 2, int16(playerId), int16(value)));
}

// Original: sub_442380 at 0x442380
// Returns the text length (also stored in the length byte).
/** Formats message code 0x13 "19 value word" into a Pascal-style buffer. */
export function formatPlayerCaughtUpRecord(buffer, value, playerWord) {
  return storeMessage(buffer, format("%d %ld %d\n", 0x13, value, int16(playerWord)));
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
