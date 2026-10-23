// Decoding compressed MIDI stream blocks.
// <imports>
import { cadd, rd32, wr32 } from "../runtime/mem.js";
import { memmove } from "./crt.js";
// </imports>

// Original: sub_446d40 at 0x446d40
// stdcall, ret 8 (Audio.md: compressed-MIDS expander; the caller's ecx is not read). s0 = MIDIHDR record
// (MIDIHDR_block), s1 = source descriptor {+0 src ptr, +8 byte count}. Expands {delta, event[, params]} triples into
// MIDIEVENT {delta, streamID = 0, event[, params]} at lpData; sets s0.field_0x8 (dwBytesRecorded). Returns 1 / 0.
/** Expands compressed MIDS events into MIDIEVENTs in the MIDIHDR buffer; returns 1 or 0. */
export function expandMidiStreamBlock(midiHeader, source) {
  const src = source.field_0x0;                           // src pointer; byte view
  let srcOffs = 0;                                         // edi kept as a byte offset into src
  const dst = midiHeader.field_0x0;
  let dstOffs = 0;                                       // [ebp-0x8] kept as a byte offset into dst
  let dstLeft = midiHeader.field_0x4 >>> 0;
  let srcLeft = source.field_0x8 >>> 0;
  if ((srcLeft & 3) !== 0) {
    return 0;
  }
  if (srcLeft !== 0) {
    do {
      if (dstLeft < 0xc) {
        return 0;
      }
      // var_8 += 4 (dwDeltaTime)
      wr32(dst, dstOffs, rd32(src, srcOffs));
      srcOffs = srcOffs + 4;
      dstOffs = dstOffs + 4;
      srcLeft = (srcLeft - 4) >>> 0;
      dstLeft = (dstLeft - 4) >>> 0;
      // var_8 += 4
      wr32(dst, dstOffs, 0);
      dstOffs = dstOffs + 4;
      dstLeft = (dstLeft - 4) >>> 0;
      if (srcLeft === 0) {
        return 0;
      }
      let paramLen = 0;
      const ev = rd32(src, srcOffs);
      if ((ev & 0x80000000) !== 0) {
        paramLen = ev & 0xffffff;
      }
      // clears the two low bits of ebx
      paramLen = ((paramLen + 3) & 0xfffffffc) >>> 0;
      // var_8 += 4 (dwEvent)
      wr32(dst, dstOffs, rd32(src, srcOffs));
      srcOffs = srcOffs + 4;
      dstOffs = dstOffs + 4;
      srcLeft = (srcLeft - 4) >>> 0;
      dstLeft = (dstLeft - 4) >>> 0;
      if (paramLen !== 0) {
        if (paramLen > srcLeft) {
          return 0;
        }
        if (!(paramLen <= dstLeft)) {
          return 0;
        }
        memmove(cadd(dst, dstOffs), cadd(src, srcOffs), paramLen);
      }
      const step = ((paramLen >>> 2) << 2) >>> 0;
      dstOffs = dstOffs + step;
      srcOffs = srcOffs + step;
      srcLeft = (srcLeft - paramLen) >>> 0;
      dstLeft = (dstLeft - paramLen) >>> 0;
    } while (srcLeft !== 0);                               // else jmp 0x446d6f
  }
  // ([ebp-8] - lpData = the byte offset var_8, s0.field_0x0 being the same view read @0x446d51)
  midiHeader.field_0x8 = dstOffs >>> 0;
  return 1;
}
