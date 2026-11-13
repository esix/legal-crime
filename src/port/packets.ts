// Building and parsing network messages; sequence number comparisons.
// <imports>
import { encodeCp1251 } from "../runtime/cp1251.ts";
import { int8, ule, ult } from "../runtime/mem.ts";
import { format, strlen } from "./crt.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>

/**
 * Stores text as a NUL-terminated cp1251 string at buffer[offset], as sprintf into the buffer did; returns its
 * length in bytes.
 *
 * Original bug: the original writes past the end of the buffer when the text does not fit; here the text is cut so
 * that it and its NUL fit (the last byte of the buffer becomes the NUL), and nothing is stored when offset is at or
 * past the end.
 */
export function storeText(buffer: Uint8Array | Int8Array, offset: number, text: string): number {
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

/** A string as the messages carry it: its length in bytes, a space, then the text. */
export function lengthPrefixed(text: string): string {
    return format("%lu %s", strlen(text), text);
}

/**
 * Stores a Pascal-style message: the text from buffer[1] and its length (low 8 bits) in buffer[0].
 *
 * Returns the length.
 */
export function storeMessage(buffer: Uint8Array | Int8Array, text: string): number {
    const length = storeText(buffer, 1, text);
    buffer[0] = length & 0xff;
    return length;
}

// Original: sub_442310 at 0x442310
/**
 * Formats a TURN_BEGIN control "5 <turn>" into a Pascal-style buffer.
 *
 * The text of a CTurnBeginControl game packet (see CPacket), with its length in the length byte.
 */
export function formatTurnMessage(buffer: Uint8Array | Int8Array, turn: number): void {
    storeMessage(buffer, format("%d %d\n", FACTORY_ID.TURN_BEGIN, int8(turn)));
}

// Original: sub_465160 at 0x465160
/**
 * Returns 1 when sequence <= reference (unsigned), else 0.
 *
 * Unsigned on purpose: sequence numbers are int32 counters that run to 0xfffffffe (negative past 0x7fffffff).
 */
export function isSequenceAtOrBefore(sequence: number, reference: number): 0 | 1 {
    let result: 0 | 1 = 1;
    if (!ule(sequence, reference)) {
        result = 0;
    }
    return result;
}

// Original: sub_465174 at 0x465174
/**
 * Returns 1 when sequence < reference (unsigned), else 0.
 *
 * Unsigned on purpose, as isSequenceAtOrBefore.
 */
export function isSequenceBefore(sequence: number, reference: number): 0 | 1 {
    return ult(sequence, reference) ? 1 : 0;
}

// Original: sub_465186 at 0x465186
/** Returns 1 when sequence == previous + 1 (or 0 after -2), else 0. */
export function isSequenceSuccessor(sequence: number, previous: number): 0 | 1 {
    if (sequence === 0 && (previous | 0) === -2) {
        return 1;
    }
    if (((previous + 1) | 0) === (sequence | 0)) {
        return 1;
    }
    return 0;
}
