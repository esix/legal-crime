// Multi-byte number arithmetic used by the network key exchange.
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, int16 } from "../runtime/mem.ts";
import { crtExit, crtLdiv, crtLmul, printf } from "./crt.ts";
// </imports>

// Original: sub_4403f2 at 0x4403f2
// Each byte is shifted right, with bit 0 of the previous byte carried into bit 7. The length is read as a
// 16-bit value. The only caller passes a 20-byte buffer.
/** Shifts a big-endian multi-byte number right by one bit in place. */
export function shiftBytesRightOneBit(bytes: Uint8Array, length: number): void {
  let i = int16(length);
  i = ((i - 1) << 16) >> 16;
  while (i >= 0) {
    const idx = i;
    let b = cbyte(bytes, idx);
    b = b >> 1;
    bytes[idx] = b & 0xff;
    if (i > 0) {
      if ((cbyte(bytes, idx - 1) & 1) !== 0) {
        bytes[idx] = (cbyte(bytes, idx) | 0x80) & 0xff;
      }
    }
    i = ((i - 1) << 16) >> 16;
  }
  return; // the original returns a stale value here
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
      i = ((i + 1) << 16) >> 16;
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
  const expBytes = new Uint8Array(0x14);
  let i = opCount;
  do {
    const wordIdx = i;
    const byteOffs = wordIdx << 2;
    const dw = exponentWords[wordIdx] | 0;
    expBytes[(wordIdx << 2) + 3] = dw & 0xff;
    expBytes[(wordIdx << 2) + 2] = (dw & 0xff00) >>> 8;
    expBytes[(wordIdx << 2) + 1] = (dw & 0xff0000) >>> 16;
    expBytes[byteOffs] = (dw & 0xff000000) >>> 24;
    i = ((i + 1) << 16) >> 16;
  } while ((i & 0xffff) < 5);
  let nonZero = hasNonZeroByte(expBytes, 0x14);
  while ((nonZero & 0xffff) !== 0) {
    // last byte of the buffer = exponent LSB
    if ((expBytes[0x13] & 1) !== 0) {
      G.bigNumberOpBuffer[opCount] = 1;
      opCount = ((opCount + 1) << 16) >> 16;
      expBytes[0x13] = expBytes[0x13] & 0xfe;
    } else {
      G.bigNumberOpBuffer[opCount] = 2;
      opCount = ((opCount + 1) << 16) >> 16;
      shiftBytesRightOneBit(expBytes, 0x14);
    }
    if (opCount >= 0x100) {
      printf("OPBUF exceeded.\n");
      crtExit(1);
    }
    nonZero = hasNonZeroByte(expBytes, 0x14);
  }
  // 64-bit values: result = 1, base and modulus zero-extended
  let resultLo = 1;
  let resultHi = 0;
  const baseLo = base | 0;
  const baseHi = 0;
  const modLo = modulus | 0;
  const modHi = 0;
  i = ((opCount - 1) << 16) >> 16;
  if (i >= 0) {
    do {
      if (G.bigNumberOpBuffer[i] === 1) {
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
        const d = crtLdiv(modHi, resultHi, resultLo, modLo);
        resultLo = d[2];
        resultHi = d[3];
      }
      i = ((i - 1) << 16) >> 16;
    } while (i >= 0);
  }
  return resultLo;
}
