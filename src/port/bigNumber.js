// Multi-byte number arithmetic used by the network key exchange.
// <imports>
import { G } from "../runtime/globals.js";
import { cbyte, int16 } from "../runtime/mem.js";
import { crtExit, crtLdiv, crtLmul, printf } from "./crt.js";
// </imports>

// Original: sub_4403f2 at 0x4403f2
// cdecl, 2 stack slots: s0 = byte buffer, s1 = length (read as word). Shifts the big-endian multi-byte number in
// s0[0..len-1] right by one bit (each byte >> 1, bit 0 of the previous byte carried into bit 7). The only caller
// (0x440542) passes a 0x14-byte local buffer (byte typed array).
/** Shifts a big-endian multi-byte number right by one bit in place. */
export function shiftBytesRightOneBit(bytes, length) {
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
  return; // eax not set: original returns caller's stale eax
}

// Original: sub_440430 at 0x440430
// cdecl (s0 = byte buffer, s1 = count; only the low word is read @0x440438). Returns 1 if any of the first
// (int16)s1 bytes is nonzero, else 0.
/** Returns 1 if any of the first (int16) count bytes is nonzero, else 0. */
export function hasNonZeroByte(buffer, count) {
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
    expBytes[byteOffs] = (dw & 0xff000000) >>> 24; // [ebp+edx-0x38]
    i = ((i + 1) << 16) >> 16;
  } while ((i & 0xffff) < 5);
  let nonZero = hasNonZeroByte(expBytes, 0x14);
  while ((nonZero & 0xffff) !== 0) {
    // last byte of the buffer = exponent LSB
    if ((expBytes[0x13] & 1) !== 0) {
      G.data_4a1878[opCount] = 1;
      opCount = ((opCount + 1) << 16) >> 16;
      expBytes[0x13] = expBytes[0x13] & 0xfe;
    } else {
      G.data_4a1878[opCount] = 2;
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
  let resultLo = 1;
  let resultHi = 0;
  const baseLo = base | 0;
  const baseHi = 0;
  const modLo = modulus | 0;
  const modHi = 0;
  i = ((opCount - 1) << 16) >> 16;
  if (i >= 0) {
    do {
      if (G.data_4a1878[i] === 1) {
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
