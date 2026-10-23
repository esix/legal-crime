// Decoding compressed MIDI stream blocks.
// <imports>
import { cadd, rd32, wr32 } from "../runtime/mem.js";
import { memmove } from "./crt.js";
// </imports>

// Original: sub_446d40 at 0x446d40
// midiHeader is a MIDIHDR record, source a descriptor {+0 src ptr, +8 byte count}. Expands {delta, event[, params]}
// triples into MIDIEVENT {delta, streamID = 0, event[, params]} at lpData and sets dwBytesRecorded (field_0x8).
// Returns 1 on success, 0 on malformed or oversized input.
/** Expands compressed MIDS events into MIDIEVENTs in the MIDIHDR buffer; returns 1 or 0. */
export function expandMidiStreamBlock(midiHeader, source) {
  const src = source.field_0x0;                           // src pointer; byte view
  let srcOffs = 0;                                         // byte offset into src
  const dst = midiHeader.field_0x0;
  let dstOffs = 0;                                       // byte offset into dst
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
      // dwDeltaTime
      wr32(dst, dstOffs, rd32(src, srcOffs));
      srcOffs = srcOffs + 4;
      dstOffs = dstOffs + 4;
      srcLeft = (srcLeft - 4) >>> 0;
      dstLeft = (dstLeft - 4) >>> 0;
      // dwStreamID = 0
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
      // round the parameter length up to a multiple of 4
      paramLen = ((paramLen + 3) & 0xfffffffc) >>> 0;
      // dwEvent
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
    } while (srcLeft !== 0);
  }
  // dwBytesRecorded = bytes written to lpData
  midiHeader.field_0x8 = dstOffs >>> 0;
  return 1;
}
