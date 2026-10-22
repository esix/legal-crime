// free_464460.js — free functions (no owning class per _owners_final.json), batch B_464460.
// Strict port of: sub_464460, sub_465130, sub_465160, sub_465174, sub_465186, sub_4651b0, sub_466288,
// sub_466450, sub_466491, sub_466620, sub_466640, sub_466666, sub_4666d0 (with its jump-table fragment
// sub_46681e ported inline), sub_466a74, sub_466c21, sub_466d42, sub_466d64, sub_467050.
//
// sub_466491 .. sub_466d64 are the methods of an unnamed "help window" object (Pics\HelpWin.bmp + TIPTEXT tips)
// that has no class in _layouts.json and no direct call site (_abi.md Q10: ecx taken as the first param).
// Its fields are named by byte offset exactly as the instructions access them:
//   +0x0   ptr    IDirectDrawSurface (Pics\HelpWin.bmp)          (sub_466666 0x466697, sub_466620, sub_466d42)
//   +0x4   int32  page mode 0/1/2 (sub_466d64 0x466d78/0x466d89/0x466d98; read sub_4666d0 0x466747/0x46686d)
//   +0x8   char[0x100] title text (strcpy target sub_466491 0x466603; sub_41a648 text sub_4666d0 0x46685b)
//   +0x108 int32  hovered button 0..5 (sub_466c21 0x466c37..0x466d13; jump index sub_4666d0 0x46679d)
//   +0x10c int32  tip index 0..0x15 (sub_466d64 0x466d72/0x466d83/0x466d92; row of G.data_4e4068)
// UNVERIFIED: no allocation site exists in the binary, so the object's JS form cannot be zeroInit'ed from a
// layout; field_0x8 must be a byte array (Int8Array(0x100)) for the strcpy at 0x466603.
//
// Mutable static table G.data_4e4068: char*[22][18] (_globals.md 0x4e4068, stride 0x48), rows are JS Arrays of 18
// entries, each a Uint8Array(0x100) raw buffer or 0. Built once (guard word G.data_4919f0) by sub_466491.
// Read-only image data (_globals.json "mutable": false):
//   0x49198c char*[22] episode file names ("episode\ep1.epi" .. "episode\ep22.epi"); loop end 0x4919e4;
//   0x491a34 jump table [0x4667b6, 0x4667d0, 0x4667ea, 0x466804, 0x46681e] (sub_4666d0, read from Capone.EXE).
// Strings (Capone.EXE): 0x4919f2 "TIPTEXT", 0x4919fa "Pics\HelpWin.bmp", 0x491a0b "Couldn't load bitmap Pics\HelpWin.bmp".
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`. IDirectDrawSurface
// slots: 0x8 Release, 0x1c BltFast, 0x44 GetDC, 0x68 ReleaseDC, 0x6c Restore.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, highUint16, localRef, uint16, ule, ult, unported } from "../runtime/mem.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, strcpy } from "./crt.js";
import { ddLoadBitmap } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { readEpisodeSection } from "./free_4670a5.js";
// </imports>

// Original: sub_464460 at 0x464460
// cdecl (s0 = dest char*, s1 = src char*), plain `ret`. Copies src up to (not including) the first NUL or '\n'
// into dest, NUL-terminates dest and returns the number of characters copied.
// Called by sub_4644a1 with dest = a 0x100-byte raw buffer (Uint8Array) and src = a view into a 0x1000-byte buffer.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTextLine(dest, src) {
  let len = 0;
  let ch = cbyte(src, 0);
  if (ch !== 0 && ch !== 0xa) {
    let srcPos = 0;                                      // kept as the offset ebx - esi
    for (;;) {
      ch = cbyte(src, srcPos);
      const dstPos = srcPos;
      // UNVERIFIED: original can overflow dest here (X8): no capacity check; a typed-array store past the end is dropped.
      dest[dstPos] = ch;
      srcPos = (srcPos + 1) | 0;
      len = (len + 1) | 0;
      ch = cbyte(src, srcPos);
      if (ch === 0) break;
      if (ch === 0xa) break;
    }
  }
  // UNVERIFIED: original can overflow dest here (X8).
  dest[len] = 0;
  return len;
}

// Original: sub_465130 at 0x465130
// LCG on G.data_491738 (_globals.md Group 26): seed = seed * 0x41c64e6d + 0x3039; returns word [0x49173a] & 0x7fff.
/** Advances the LCG seed at 0x491738 and returns a 15-bit random value. */
export function nextLcgRandom() {
  G.data_491738 = Math.imul(G.data_491738, 0x41c64e6d);
  G.data_491738 = (G.data_491738 + 0x3039) | 0;
  // clears the stale upper bits
  return highUint16(G.data_491738) & 0x7fff;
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

// Original: sub_4651b0 at 0x4651b0
// cdecl (s0 = string object). Returns 1 when its length (sub_405230) is >= 3 and its buffer (sub_405250) has
// '5' (0x35) at [1] and ' ' (0x20) at [2], else 0.
/** Returns 1 if the packet's payload text starts with message type "5 ", else 0. */
export function isTurnSequencePacket(packet) {
  const payload = packet.getPayloadBuffer();
  const len = packet.getPayloadLength();
  if ((len | 0) >= 3 && cbyte(payload, 1) === 0x35 && cbyte(payload, 2) === 0x20) {
    return 1;
  }
  return 0;
}

// Original: sub_466288 at 0x466288
// Empty body (push ebp; mov ebp, esp; pop ebp; ret).
/** Empty function with no effect. */
export function doNothing() {
  return;                                             // eax not set: original returns caller's stale eax
}

// Original: sub_466450 at 0x466450
// cdecl (s0 = dest char*, s1 = src char*), plain `ret`. Byte-identical copy of sub_464460: copies src up to the
// first NUL or '\n' into dest, NUL-terminates dest, returns the number of characters copied.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTipTextLine(dest, src) {
  let len = 0;
  let ch = cbyte(src, 0);
  if (ch !== 0 && ch !== 0xa) {
    let srcPos = 0;                                      // kept as the offset ebx - esi
    for (;;) {
      ch = cbyte(src, srcPos);
      const dstPos = srcPos;
      // UNVERIFIED: original can overflow dest here (X8): no capacity check; a typed-array store past the end is dropped.
      dest[dstPos] = ch;
      srcPos = (srcPos + 1) | 0;
      len = (len + 1) | 0;
      ch = cbyte(src, srcPos);
      if (ch === 0) break;
      if (ch === 0xa) break;
    }
  }
  // UNVERIFIED: original can overflow dest here (X8).
  dest[len] = 0;
  return len;
}

// Original: sub_466491 at 0x466491
// Help-window ctor. __thiscall: ecx = this (spilled [ebp-0x1018] @0x4664a1; _abi.json Q10), s0 = title char*,
// s1 = tip index (< 0 → GetTickCount % 22); ret 8 (0x466617). Returns this.
// On the first construction (word G.data_4919f0 == 0) it fills G.data_4e4068[22][18] with the TIPTEXT lines of
// the 22 episode files (0x49198c[i]) through sub_468006 / sub_466450, freeing the empty lines.
/** Constructs the help window, loading all episode TIPTEXT lines on first use. */
export function initHelpWindow(helpWin, title, tipIndex) {
  crtChkstk();
  if (G.data_4919f0 === 0) {
    // [ebp-0x1014] char[0x1000] stack buffer (0x1014 - 0x14); raw byte buffer.
    // UNVERIFIED: stack-uninitialised in the original; every use below first writes byte 0 and lets the callee fill it.
    const buf = new Uint8Array(0x1000);
    // row pointer, advanced by 0x48; kept as the row index esi / 0x48.
    let rowOffs = 0;                                      // byte offset of the row, stride 0x48
    let namePtr = 0x49198c;                             // image char*[22] file names
    do {
      const row = G.data_4e4068[(rowOffs / 0x48) | 0];    // row at 0x4e4068 + esi; [ebp-0x10] = &row[0]
      let pos = 0;
      do {
        const lineBuf = new Uint8Array(0x100);          // operator new(0x100) @0x4664cc: raw buffer
        row[pos >> 2] = lineBuf;
        lineBuf[0] = 0;
        pos = (pos + 4) | 0;
      } while (ult(pos, 0x48));
      buf[0] = 0;
      readEpisodeSection(0x4919f2, ro_u32(namePtr), buf, 0x1000);
      pos = 0;                                        // offset into buf
      let lineIdx = 0;                                    // index into row
      const lineCount = 18;                               // [ebp-0x8] as an index (0x48 / 4)
      // pops the sub_468006 slots
      do {
        pos = (pos + copyTipTextLine(row[lineIdx], buf.subarray(pos))) | 0;
        // UNVERIFIED: if ebx reaches 0x1000 the original reads past the end of the stack buffer here.
        if (buf[pos] === 0xa) {
          pos = (pos + 1) | 0;
        }
        lineIdx = lineIdx + 1;
      } while (lineCount > lineIdx);
      pos = 0;
      do {
        if (cbyte(row[pos >> 2], 0) === 0) {
          crtOperatorDelete(row[pos >> 2]);
          row[pos >> 2] = 0;
        }
        pos = (pos + 4) | 0;
      } while (ult(pos, 0x48));
      // next row; implicit in row = table[esi / 0x48]
      rowOffs = (rowOffs + 0x48) | 0;
      namePtr = (namePtr + 4) | 0;
    } while (ult(namePtr, 0x4919e4));
    G.data_4919f0 = 1;
  }
  helpWin.field_0x0 = 0;
  helpWin.field_0x4 = 0;
  helpWin.field_0x10c = 0;
  if ((tipIndex | 0) < 0) {
    const tip = (readTickCount() | 0) % 0x16;
    setHelpWindowTip(helpWin, tip);
  } else {
    setHelpWindowTip(helpWin, tipIndex);
  }
  helpWin.field_0x108 = 0;
  // UNVERIFIED: original can overflow field_0x8 (char[0x100]) here (X8): unbounded strcpy.
  strcpy(helpWin.field_0x8, title);
  return helpWin;
}

// Original: sub_466620 at 0x466620
// __thiscall: ecx = this (mov ebx, ecx @0x466624; _abi.json Q10), plain `ret`. Releases the +0x0 surface.
// Returns Release's result, or 0 when no surface is held.
/** Releases the help window's HelpWin.bmp surface if held. */
export function releaseHelpWindowSurface(helpWin) {
  let result = helpWin.field_0x0;
  if (result !== 0) {
    result = result.release();
    helpWin.field_0x0 = 0;
  }
  return result;
}

// Original: sub_466640 at 0x466640
// __thiscall: ecx = this (spilled [ebp-0x4] @0x466644; _abi.json Q10), one stack slot s0 (never read), ret 4.
// Loads the surface (sub_466666); returns 1 on success, 0 on failure.
/** Loads the help window bitmap; returns 1 on success, else 0. */
export function createHelpWindowSurface(helpWin, unused1) {
  G.data_477994.getPrimarySurface();
  const loaded = loadHelpWindowBitmap(helpWin);
  // inc eax → 0 if eax == 0, else 1
  return ult(loaded, 1) ? 0 : 1;
}

// Original: sub_466666 at 0x466666
// __thiscall: ecx = this (spilled [ebp-0xc] @0x46666c), plain `ret`. Loads Pics\HelpWin.bmp into +0x0.
// Returns 1, or 0 (after the error message box) when the bitmap cannot be loaded.
/** Loads Pics\HelpWin.bmp into the help window surface; shows an error and returns 0 on failure. */
export function loadHelpWindowBitmap(helpWin) {
  const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
  dib.initDib();                                  // CDib ctor
  // add esp, 0x10.
  // The caller pushes 4 slots (sub_407830 reads only the first two); all pushed values are passed.
  const directDraw = G.data_477994.getDirectDraw();
  const surface = ddLoadBitmap(directDraw, 0x4919fa, 0, 0);
  helpWin.field_0x0 = surface;
  if (surface === 0) {
    // "Couldn't load bitmap Pics\HelpWin.bmp"
    appendErrorLog(0x491a0b, 0);
    dib.destructDib();                                // CDib dtor
    return 0;
  }
  dib.destructDib();                                  // CDib dtor
  return 1;
}

// Original: sub_4666d0 at 0x4666d0..0x466a73
// Draw. __thiscall: ecx = this (mov edi, ecx @0x4666d9; _abi.json Q10), plain `ret` (0x466a62).
// Blits HelpWin.bmp, the mode-1 button strip, the hovered button (jump table 0x491a34 on +0x108 - 1), then in one
// GetDC/ReleaseDC pair draws the title (+0x8), the mode's button labels (string table group 0x10) and the 18
// TIPTEXT lines of row +0x10c of G.data_4e4068. The jump-table fragment sub_46681e (entry 4) is ported inline.
/** Draws the help window background, hovered button, title, button labels and tip lines. */
export function drawHelpWindow(helpWin) {
  const backBuffer = G.data_477994.getBackBuffer();
  // [ebp-0x1c] RECT: +0x0 left [ebp-0x1c], +0x4 top [ebp-0x18], +0x8 right [ebp-0x14], +0xc bottom [ebp-0x10]
  const rect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
  rect.field_0x0 = 0;
  rect.field_0x4 = 0;
  rect.field_0x8 = 0x190;
  rect.field_0xc = 0x14a;
  if (backBuffer === 0) {
    return backBuffer;
  }
  if (helpWin.field_0x0 === 0) {
    return backBuffer;
  }
  let ebx;
  for (;;) {
    ebx = backBuffer.bltFast(0xc8, 0x87, helpWin.field_0x0, rect, 0);
    if (ebx === 0) break;
    if ((ebx | 0) === (0x887601c2 | 0)) {
      ebx = restoreAppSurfaces();
      if (ebx !== 0) break;                           // else fall to 0x466747
    }
    if ((ebx | 0) !== (0x8876021c | 0)) break;
  }
  if (helpWin.field_0x4 === 1) {
    rect.field_0x0 = 0;
    rect.field_0x4 = 0x14a;
    rect.field_0x8 = 0x190;
    rect.field_0xc = 0x172;
    // BltFast; result unused
    backBuffer.bltFast(0xc8, 0x1a9, helpWin.field_0x0, rect, 0x10);
  }
  rect.field_0x0 = 0;
  rect.field_0x4 = 0x172;
  rect.field_0x8 = 0x64;
  rect.field_0xc = 0x18b;
  ebx = (helpWin.field_0x108 - 1) | 0;
  if (ule(ebx, 4)) {
    // Table 0x491a34 = [0x4667b6, 0x4667d0, 0x4667ea, 0x466804, 0x46681e]
    switch (ro_u32(0x491a34 + Math.imul(ebx, 4))) {
      case 0x4667b6:
        backBuffer.bltFast(0xe1, 0x1b1, helpWin.field_0x0, rect, 0x10);
        break;
      case 0x4667d0:
        backBuffer.bltFast(0xfa, 0x1b1, helpWin.field_0x0, rect, 0x10);
        break;
      case 0x4667ea:
        backBuffer.bltFast(0x15e, 0x1b1, helpWin.field_0x0, rect, 0x10);
        break;
      case 0x466804:
        backBuffer.bltFast(0x1c2, 0x1b1, helpWin.field_0x0, rect, 0x10);
        break;
      case 0x46681e:
        // ---- 0x46681e (fragment sub_46681e) ----
        backBuffer.bltFast(0x1db, 0x1b1, helpWin.field_0x0, rect, 0x10);
        break;                                        // falls into 0x466836
    }
  }
  const hdc = localRef(0);                          // [ebp-0xc] HDC; UNVERIFIED: stack-uninitialised in original
  let rc = backBuffer.getDC(hdc);
  if (rc !== 0) {
    return rc;
  }
  drawShadowedTextAligned(hdc.get(), helpWin.field_0x8, 0xcd, 0x87, 0x122, 2, 2);
  const mode = helpWin.field_0x4;
  if (mode === 0) {
    const t0 = G.data_4a0cc0.getString(0x10, 0x48);
    drawShadowedTextAligned(hdc.get(), t0, 0x12c, 0x1b1, 0x64, 0x66, 2);
    // same with string 0x49 at x 0x1f4
    const t1 = G.data_4a0cc0.getString(0x10, 0x49);
    drawShadowedTextAligned(hdc.get(), t1, 0x1f4, 0x1b1, 0x64, 0x66, 2);
  } else if (mode === 1) {
    // string 0x4a at x 0x113 (push 0x2; push 0x66; push 0x64; push 0x1b1; push 0x113; ...)
    const t0 = G.data_4a0cc0.getString(0x10, 0x4a);
    drawShadowedTextAligned(hdc.get(), t0, 0x113, 0x1b1, 0x64, 0x66, 2);
    // string 0x4b at x 0x190
    const t1 = G.data_4a0cc0.getString(0x10, 0x4b);
    drawShadowedTextAligned(hdc.get(), t1, 0x190, 0x1b1, 0x64, 0x66, 2);
    // string 0x4c at x 0x20d
    const t2 = G.data_4a0cc0.getString(0x10, 0x4c);
    drawShadowedTextAligned(hdc.get(), t2, 0x20d, 0x1b1, 0x64, 0x66, 2);
  } else if (mode === 2) {                           // else jmp 0x4669c9
    // string 0x4d at x 0x12c
    const t0 = G.data_4a0cc0.getString(0x10, 0x4d);
    drawShadowedTextAligned(hdc.get(), t0, 0x12c, 0x1b1, 0x64, 0x66, 2);
    // string 0x4e at x 0x1f4
    const t1 = G.data_4a0cc0.getString(0x10, 0x4e);
    drawShadowedTextAligned(hdc.get(), t1, 0x1f4, 0x1b1, 0x64, 0x66, 2);
  }
  // re-read per pass as [[ebp-0x8]]
  ebx = 0;                                            // byte offset into the row
  let textY = 0xa5;
  do {
    const lineText = G.data_4e4068[helpWin.field_0x10c][ebx >> 2];
    if (lineText !== 0) {
      drawShadowedTextAligned(hdc.get(), lineText, 0xd2, textY, 0x17c, 3, 0);
    }
    ebx = (ebx + 4) | 0;
    textY = (textY + 0xf) | 0;
  } while (ult(ebx, 0x44));
  // row element 17, +0x44
  const footerText = G.data_4e4068[helpWin.field_0x10c][17];
  if (footerText !== 0) {
    drawShadowedTextAligned(hdc.get(), footerText, 0x24e, 0x195, 0x17c, 0xcb, 0);
  }
  rc = backBuffer.releaseDC(hdc.get());
  return rc;
}

// Original: sub_46681e at 0x46681e
// Not a function: _abi.json "fragment_of": ["sub_4666d0"]; entry 4 of the jump table at 0x491a34
// (dispatch 0x4667af `jmp dword [4*ebx + 0x491a34]`). Its code is ported inline in sub_4666d0 above.
export const sub_46681e = unported('sub_46681e'); // fragment of sub_4666d0 (jump-table case 4), not an entry point

// Original: sub_466a74 at 0x466a74
// Click. __thiscall: ecx = this (mov edi, ecx @0x466a7a; _abi.json Q10), s0 = x, s1 = y (each read as a word;
// compares are unsigned 16-bit), ret 8. Per mode (+0x4) hit-tests the buttons on the row y in (0x1b1, 0x1ca):
// "previous" (dec +0x10c), "next" (inc +0x10c) or "close" (returns 1). Each hit plays sound 0 (sub_41d670).
/** Hit-tests prev/next/close buttons; pages tips or returns 1 to close. */
export function handleHelpWindowClick(helpWin, x, y) {
  const mouseX = uint16(x);
  const mouseY = uint16(y);
  let target;                                         // 0x466ae8 (prev), 0x466b85 (next), 0x466c06 (close), 0 (none)
  const mode = helpWin.field_0x4;
  if (mode === 0) {
    if (mouseX > 0xfa && mouseX < 0x15e && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466c06;
    } else if (mouseX > 0x1c2 && mouseX < 0x226 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466b85;
    } else {
      target = 0;
    }
  } else if (mode === 1) {
    if (mouseX > 0xe1 && mouseX < 0x145 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466ae8;
    } else if (mouseX > 0x15e && mouseX < 0x1c2 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466c06;
    } else if (mouseX > 0x1db && mouseX < 0x23f && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466b85;
    } else {
      target = 0;
    }
  } else if (mode === 2) {
    if (mouseX > 0xfa && mouseX < 0x15e && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466ae8;
    } else if (mouseX > 0x1c2 && mouseX < 0x226 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      target = 0x466c06;
    } else {
      target = 0;
    }
  } else {
    target = 0;
  }
  if (target === 0x466ae8) {
    G.data_477994.playSound(0, 0);
    helpWin.field_0x10c = (helpWin.field_0x10c - 1) | 0;
    setHelpWindowTip(helpWin, helpWin.field_0x10c);
    // call sub_466c21 (ret 8). The upper 16 bits of esi/ebx are
    // the caller's stale registers; sub_466c21 reads both slots only as words (0x466c29, 0x466c2d), so si/bx are passed.
    updateHelpWindowHover(helpWin, mouseX, mouseY);
    return 0;
  }
  if (target === 0x466b85) {
    G.data_477994.playSound(0, 0);
    helpWin.field_0x10c = (helpWin.field_0x10c + 1) | 0;
    setHelpWindowTip(helpWin, helpWin.field_0x10c);
    // word reads, see above
    updateHelpWindowHover(helpWin, mouseX, mouseY);
    return 0;
  }
  if (target === 0x466c06) {
    G.data_477994.playSound(0, 0);
    return 1;
  }
  return 0;
}

// Original: sub_466c21 at 0x466c21
// Hover. __thiscall: ecx = this (mov edx, ecx @0x466c27), s0 = x, s1 = y (each read as a word; compares are
// unsigned 16-bit), ret 8. Sets +0x108 to the hovered button (0 none; mode 0/2: 2 or 4; mode 1: 1, 3 or 5) and
// plays sound 9 (sub_41d670) when it changes to a nonzero button.
/** Sets the hovered help window button and plays a sound when it changes. */
export function updateHelpWindowHover(helpWin, x, y) {
  const mouseX = uint16(x);
  const mouseY = uint16(y);
  const prevHover = helpWin.field_0x108;
  helpWin.field_0x108 = 0;
  let value = helpWin.field_0x4;
  if (value === 0 || value === 2) {
    if (mouseX > 0xfa && mouseX < 0x15e && mouseY > 0x1b1 && mouseY < 0x1ca) {
      helpWin.field_0x108 = 2;
    }
    if (mouseX > 0x1c2 && mouseX < 0x226 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      helpWin.field_0x108 = 4;
    }
  } else if (value === 1) {
    if (mouseX > 0xe1 && mouseX < 0x145 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      helpWin.field_0x108 = 1;
    }
    if (mouseX > 0x15e && mouseX < 0x1c2 && mouseY > 0x1b1 && mouseY < 0x1ca) {
      helpWin.field_0x108 = 3;
    }
    if (mouseX > 0x1db && mouseX < 0x23f && mouseY > 0x1b1 && mouseY < 0x1ca) {
      helpWin.field_0x108 = 5;
    }
  }
  value = helpWin.field_0x108;
  if ((value | 0) > 0 && value !== prevHover) {
    value = G.data_477994.playSound(9, 0);
  }
  return value;
}

// Original: sub_466d42 at 0x466d42
// __thiscall: ecx = this (mov ebx, ecx @0x466d47; _abi.json Q10), plain `ret`. Restores the +0x0 surface; when
// Restore returns 0 the bitmap is reloaded (sub_466666, result unused). Returns Restore's result.
/** Restores the help window surface, reloading the bitmap when Restore succeeds. */
export function restoreHelpWindowSurface(helpWin) {
  const surface = helpWin.field_0x0;
  const hr = surface.restore();
  if (hr === 0) {
    loadHelpWindowBitmap(helpWin);
  }
  return hr;
}

// Original: sub_466d64 at 0x466d64
// __thiscall: ecx = this (mov edx, ecx @0x466d67), s0 = tip index, ret 4. Clamps the index into +0x10c and sets
// the page mode +0x4: s0 <= 0 → (0, mode 0); s0 >= 0x15 → (0x15, mode 2); else (s0, mode 1).
// Returns eax: 0 on the first path, 0x15 on the other two (mov al, 0x15 over eax = 0).
/** Clamps the tip index to 0..0x15 and sets the page mode (first, middle, last). */
export function setHelpWindowTip(helpWin, tipIndex) {
  let result = 0;
  if ((tipIndex | 0) <= result) {
    helpWin.field_0x10c = result;
    helpWin.field_0x4 = result;
    return result;
  }
  result = 0x15;
  if ((tipIndex | 0) >= result) {
    helpWin.field_0x10c = result;
    helpWin.field_0x4 = 2;
    return result;
  }
  helpWin.field_0x10c = tipIndex | 0;
  helpWin.field_0x4 = 1;
  return result;
}

