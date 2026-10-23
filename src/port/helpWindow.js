// The in-game help window with the episode tips. The window object's fields are still named by offset:
// +0x0 HelpWin.bmp surface, +0x4 page mode (0 first, 1 middle, 2 last), +0x8 title (char[0x100]),
// +0x108 hovered button, +0x10c current tip index.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, localRef, uint16, ule, ult } from "../runtime/mem.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, strcpy } from "./crt.js";
import { readEpisodeSection } from "./episode.js";
import { readTickCount } from "./gameTime.js";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// Original: sub_466450 at 0x466450
// The original has a byte-identical twin, sub_464460.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTipTextLine(dest, src) {
  let len = 0;
  let ch = cbyte(src, 0);
  if (ch !== 0 && ch !== 0xa) {
    let srcPos = 0;
    for (;;) {
      ch = cbyte(src, srcPos);
      const dstPos = srcPos;
      // UNVERIFIED: the original can overflow dest here (no capacity check); a typed-array store past the end
      // is dropped.
      dest[dstPos] = ch;
      srcPos = (srcPos + 1) | 0;
      len = (len + 1) | 0;
      ch = cbyte(src, srcPos);
      if (ch === 0) break;
      if (ch === 0xa) break;
    }
  }
  // UNVERIFIED: the original can overflow dest here.
  dest[len] = 0;
  return len;
}

// Original: sub_466491 at 0x466491
// A negative tipIndex picks GetTickCount % 22. Returns helpWin.
// On the first construction (G.data_4919f0 == 0) it fills G.data_4e4068[22][18] with the TIPTEXT lines of the
// 22 episode files, freeing the empty lines.
/** Constructs the help window, loading all episode TIPTEXT lines on first use. */
export function initHelpWindow(helpWin, title, tipIndex) {
  crtChkstk();
  if (G.data_4919f0 === 0) {
    // UNVERIFIED: uninitialized stack buffer in the original; every use below first writes byte 0 and lets
    // the callee fill it.
    const buf = new Uint8Array(0x1000);
    let rowOffs = 0;                                      // byte offset of the row, stride 0x48
    let namePtr = 0x49198c;                             // image char*[22] file names
    do {
      const row = G.data_4e4068[(rowOffs / 0x48) | 0];
      let pos = 0;
      do {
        const lineBuf = new Uint8Array(0x100);
        row[pos >> 2] = lineBuf;
        lineBuf[0] = 0;
        pos = (pos + 4) | 0;
      } while (ult(pos, 0x48));
      buf[0] = 0;
      readEpisodeSection(0x4919f2, ro_u32(namePtr), buf, 0x1000);
      pos = 0;                                        // offset into buf
      let lineIdx = 0;                                    // index into row
      const lineCount = 18;                               // 0x48 / 4
      do {
        pos = (pos + copyTipTextLine(row[lineIdx], buf.subarray(pos))) | 0;
        // UNVERIFIED: if pos reaches 0x1000 the original reads past the end of the stack buffer here.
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
  // UNVERIFIED: the original can overflow field_0x8 (char[0x100]) here: unbounded strcpy.
  strcpy(helpWin.field_0x8, title);
  return helpWin;
}

// Original: sub_466620 at 0x466620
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
// unused1 is never read.
/** Loads the help window bitmap; returns 1 on success, else 0. */
export function createHelpWindowSurface(helpWin, unused1) {
  G.data_477994.getPrimarySurface();
  const loaded = loadHelpWindowBitmap(helpWin);
  // 0 if loaded == 0, else 1
  return ult(loaded, 1) ? 0 : 1;
}

// Original: sub_466666 at 0x466666
/** Loads Pics\HelpWin.bmp into the help window surface; shows an error and returns 0 on failure. */
export function loadHelpWindowBitmap(helpWin) {
  const dib = new CDib();                 // stack-local CDib
  dib.initDib();                                  // CDib ctor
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
// Blits HelpWin.bmp, the mode-1 button strip and the hovered button, then in one GetDC/ReleaseDC pair draws
// the title, the mode's button labels (string table group 0x10) and the 18 tip lines of the current tip.
/** Draws the help window background, hovered button, title, button labels and tip lines. */
export function drawHelpWindow(helpWin) {
  const backBuffer = G.data_477994.getBackBuffer();
  // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
  const rect = zeroInit({}, 'W32_RECT');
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
      if (ebx !== 0) break;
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
    // Dispatches on the original's jump table (one entry per hovered button 1..5).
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
        backBuffer.bltFast(0x1db, 0x1b1, helpWin.field_0x0, rect, 0x10);
        break;
    }
  }
  const hdc = localRef(0);                          // UNVERIFIED: uninitialized in the original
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
    // string 0x4a at x 0x113
    const t0 = G.data_4a0cc0.getString(0x10, 0x4a);
    drawShadowedTextAligned(hdc.get(), t0, 0x113, 0x1b1, 0x64, 0x66, 2);
    // string 0x4b at x 0x190
    const t1 = G.data_4a0cc0.getString(0x10, 0x4b);
    drawShadowedTextAligned(hdc.get(), t1, 0x190, 0x1b1, 0x64, 0x66, 2);
    // string 0x4c at x 0x20d
    const t2 = G.data_4a0cc0.getString(0x10, 0x4c);
    drawShadowedTextAligned(hdc.get(), t2, 0x20d, 0x1b1, 0x64, 0x66, 2);
  } else if (mode === 2) {
    // string 0x4d at x 0x12c
    const t0 = G.data_4a0cc0.getString(0x10, 0x4d);
    drawShadowedTextAligned(hdc.get(), t0, 0x12c, 0x1b1, 0x64, 0x66, 2);
    // string 0x4e at x 0x1f4
    const t1 = G.data_4a0cc0.getString(0x10, 0x4e);
    drawShadowedTextAligned(hdc.get(), t1, 0x1f4, 0x1b1, 0x64, 0x66, 2);
  }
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
  // row element 17
  const footerText = G.data_4e4068[helpWin.field_0x10c][17];
  if (footerText !== 0) {
    drawShadowedTextAligned(hdc.get(), footerText, 0x24e, 0x195, 0x17c, 0xcb, 0);
  }
  rc = backBuffer.releaseDC(hdc.get());
  return rc;
}

// Original: sub_466a74 at 0x466a74
// x and y are compared as unsigned 16-bit values. Per page mode, hit-tests the buttons on the row y in
// (0x1b1, 0x1ca): "previous" (decrements the tip index), "next" (increments it) or "close" (returns 1).
// Each hit plays sound 0.
/** Hit-tests prev/next/close buttons; pages tips or returns 1 to close. */
export function handleHelpWindowClick(helpWin, x, y) {
  const mouseX = uint16(x);
  const mouseY = uint16(y);
  let target;                                         // 0x466ae8 prev, 0x466b85 next, 0x466c06 close, 0 none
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
    updateHelpWindowHover(helpWin, mouseX, mouseY);
    return 0;
  }
  if (target === 0x466b85) {
    G.data_477994.playSound(0, 0);
    helpWin.field_0x10c = (helpWin.field_0x10c + 1) | 0;
    setHelpWindowTip(helpWin, helpWin.field_0x10c);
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
// x and y are compared as unsigned 16-bit values. Sets the hovered button (0 none; mode 0/2: 2 or 4;
// mode 1: 1, 3 or 5) and plays sound 9 when it changes to a nonzero button.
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
// When Restore returns 0 the bitmap is reloaded (result unused). Returns Restore's result.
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
// tipIndex <= 0 → (0, mode 0); tipIndex >= 0x15 → (0x15, mode 2); else (tipIndex, mode 1).
// Returns 0 on the first path, 0x15 on the other two.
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
