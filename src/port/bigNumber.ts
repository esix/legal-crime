// Multi-byte number arithmetic used by the network key exchange.
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, int16 } from "../runtime/mem.ts";
import { crtDiv64, crtExit, crtMul64, printf } from "./crt.ts";
// </imports>

// The exponent of modularExponentiate: 160 bits, as 20 big-endian bytes; the last byte holds the least significant bit.
const EXPONENT_BYTES = 20;
const EXPONENT_LSB_BYTE = 19;
// The operations recorded in G.bigNumberOpBuffer.
const OP_MULTIPLY = 1;
const OP_SQUARE = 2;

// Original: sub_4403f2 at 0x4403f2
// Each byte is shifted right, with bit 0 of the previous byte carried into bit 7. The length is read as a
// 16-bit value. The only caller passes a 20-byte buffer.
/** Shifts a big-endian multi-byte number right by one bit in place. */
export function shiftBytesRightOneBit(bytes: Uint8Array, length: number): void {
  let i = int16(length);
  i = int16(i - 1);
  while (i >= 0) {
    bytes[i] = (cbyte(bytes, i) >> 1) & 0xff;
    if (i > 0) {
      if ((cbyte(bytes, i - 1) & 1) !== 0) {
        bytes[i] = (cbyte(bytes, i) | 0x80) & 0xff;
      }
    }
    i = int16(i - 1);
  }
}

// Original: sub_440430 at 0x440430
/** Returns 1 if any of the first (int16) count bytes is nonzero, else 0. */
export function hasNonZeroByte(buffer: Uint8Array, count: number): number {
  const n = int16(count);
  let i = 0;
  if (n > i) {
    do {
      if (cbyte(buffer, i) !== 0) {
        return 1;
      }
      i = int16(i + 1);
    } while (i < n);
  }
  return 0;
}

// Original: sub_440462 at 0x440462
// The 160-bit exponent (five int32 words) is copied big-endian into a 20-byte buffer, its bits are recorded LSB
// first into the operation buffer G.bigNumberOpBuffer (1 = multiply, 2 = square), then replayed from the last entry
// with 64-bit multiply and signed 64-bit modulo. Returns the low dword.
/** Square-and-multiply modular exponentiation with a 160-bit exponent. */
export function modularExponentiate(base: number, exponentWords: ArrayLike<number>, modulus: number): number {
  let opCount = 0;
  const expBytes = new Uint8Array(EXPONENT_BYTES);
  let word = 0;
  do {
    const dw = exponentWords[word] | 0;
    const at = word << 2;
    expBytes[at + 3] = dw & 0xff;
    expBytes[at + 2] = (dw & 0xff00) >>> 8;
    expBytes[at + 1] = (dw & 0xff0000) >>> 16;
    expBytes[at] = (dw & 0xff000000) >>> 24;
    word = int16(word + 1);
  } while ((word & 0xffff) < 5);
  let nonZero = hasNonZeroByte(expBytes, EXPONENT_BYTES);
  while ((nonZero & 0xffff) !== 0) {
    // last byte of the buffer = exponent LSB
    if ((expBytes[EXPONENT_LSB_BYTE] & 1) !== 0) {
      G.bigNumberOpBuffer[opCount] = OP_MULTIPLY;
      opCount = int16(opCount + 1);
      expBytes[EXPONENT_LSB_BYTE] = expBytes[EXPONENT_LSB_BYTE] & 0xfe;
    } else {
      G.bigNumberOpBuffer[opCount] = OP_SQUARE;
      opCount = int16(opCount + 1);
      shiftBytesRightOneBit(expBytes, EXPONENT_BYTES);
    }
    if (opCount >= 0x100) {
      printf("OPBUF exceeded.\n");
      crtExit(1);
    }
    nonZero = hasNonZeroByte(expBytes, EXPONENT_BYTES);
  }
  // 64-bit values: result = 1, base and modulus zero-extended
  let resultLo = 1;
  let resultHi = 0;
  const baseLo = base | 0;
  const baseHi = 0;
  const modLo = modulus | 0;
  const modHi = 0;
  // replay the recorded operations from the last one (the exponent's most significant bit) down
  let op = int16(opCount - 1);
  if (op >= 0) {
    do {
      if (G.bigNumberOpBuffer[op] === OP_MULTIPLY) {
        const m = crtMul64(resultLo, resultHi, baseLo, baseHi);
        resultLo = m[0];
        resultHi = m[1];
        const d = crtDiv64(resultLo, resultHi, modLo, modHi);
        resultLo = d[2];
        resultHi = d[3];
      } else {
        const m = crtMul64(resultLo, resultHi, resultLo, resultHi);
        resultLo = m[0];
        resultHi = m[1];
        const d = crtDiv64(resultLo, resultHi, modLo, modHi);
        resultLo = d[2];
        resultHi = d[3];
      }
      op = int16(op - 1);
    } while (op >= 0);
  }
  return resultLo;
}
