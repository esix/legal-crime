// The game rank screen (Pics\GameRank.bmp): five bars ranking the local player against all players by cash,
// net income, units, legal businesses and illegal businesses, plus a close box with hover highlight.
// Layout comes from read-only image data: the close box at 0x48e4dc..0x48e4e8 and the bar table at
// 0x48e4ec (5 entries of 0x10 bytes, starting with x, y).
// Original: size 0x1c, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { idiv32, uint16, ule, ult } from "../runtime/mem.js";
import { div, fromDouble, fromInt32, mul, sub, toDouble } from "../runtime/x87.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtFtol } from "./crt.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { CWorld } from "./classes.ts";
import type { IDirectDraw } from "../host/comtypes.ts";

export class CRankWindow {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45fd50 at 0x45fd50
    // Constructor. The world is only used here (not stored). Returns this.
    // Phase 1 scans every live player (world list 2) and records the min and max over players of: cash, net
    // income, the count of their units (list 1) whose unit type is not 7, and the counts of their legal and
    // illegal businesses (list 0, kind 0). Phase 2 places the local player on each range as a bar length.
    /** Computes the local player's rank bar lengths relative to all players' min/max stats. */
    initGameRank(world: CWorld): any {
      this.surface = 0;
      this.hoveredButton = -1;
      // Pair i = (min mm[2i], max mm[2i+1]). Int32Array stores truncate to int32.
      const mm = new Int32Array(10);
      let mmIdx = 1;                                        // index into mm
      let tmp = 0;                                        // index into this.rankBarLengths
      do {
        this.rankBarLengths[tmp] = 0x78;
        mm[mmIdx - 1] = 0x7fffffff;
        mm[mmIdx] = 0x80000000 | 0;
        mmIdx = mmIdx + 2;
        tmp = tmp + 1;
      } while (mmIdx < 11);
      const playerList = world.getCategoryList(2);
      let player = playerList.seek(4, 0);
      if (player !== 0) {
        do {
          if (player.isAlive() !== 0) {
            if ((player.getNetIncome() | 0) > mm[3]) {
              mm[3] = player.getNetIncome();
            }
            if ((player.getNetIncome() | 0) < mm[2]) {
              mm[2] = player.getNetIncome();
            }
            if ((player.getCash() | 0) > mm[1]) {
              mm[1] = player.getCash();
            }
            if ((player.getCash() | 0) < mm[0]) {
              mm[0] = player.getCash();
            }
            let n = 0;
            let objList = world.getCategoryList(1);
            let obj = objList.seek(4, 0);
            if (obj !== 0) {
              do {
                if (obj.getOwner() === player && (obj.getUnitType() | 0) !== 7) {
                  n = (n + 1) | 0;
                }
                obj = objList.seek(5, 0);
              } while (obj !== 0);
            }
            if (n > mm[5]) {
              mm[5] = n;
            }
            if (n < mm[4]) {
              mm[4] = n;
            }
            n = 0;
            let tally = 0;
            objList = world.getCategoryList(0);
            obj = objList.seek(4, 0);
            if (obj !== 0) {
              do {
                if (obj.getOwner() === player && obj.getKind() === 0) {
                  if (obj.isIllegal() !== 0) {
                    n = (n + 1) | 0;
                  } else {
                    tally = (tally + 1) | 0;
                  }
                }
                obj = objList.seek(5, 0);
              } while (obj !== 0);
            }
            if (n > mm[9]) {
              mm[9] = n;
            }
            if (n < mm[8]) {
              mm[8] = n;
            }
            if (tally > mm[7]) {
              mm[7] = tally;
            }
            if (tally < mm[6]) {
              mm[6] = tally;
            }
          }
          player = playerList.seek(5, 0);
        } while (player !== 0);
      }
      const localPlayer = world.getLocalPlayer();
      let n = 0;
      // Full bar length: the difference of two fields of the first bar-table entry (+0xc minus +4).
      const barMax = (ro_i32(0x48e4f8) - ro_i32(0x48e4f0)) | 0;
      const barMaxD = toDouble(fromInt32(barMax));
      let barIdx = 0;                                      // index into rankBarLengths
      let pairIdx = 0;                                      // index into mm
      do {
        const range = (mm[pairIdx + 1] - mm[pairIdx]) | 0;
        if (range > 0 && ule(n, 4)) {
          switch (n) {
            case 0: {
              const stat = localPlayer.getCash() | 0;
              // float result truncated to int32
              tmp = crtFtol(div(mul(sub(fromInt32(stat), fromInt32(mm[0])), fromDouble(barMaxD)), fromInt32(range)));
              this.rankBarLengths[0] = (barMax - tmp) | 0;
              break;
            }
            case 1: {
              const stat = localPlayer.getNetIncome() | 0;
              // float result truncated to int32
              tmp = crtFtol(div(mul(sub(fromInt32(stat), fromInt32(mm[2])), fromDouble(barMaxD)), fromInt32(range)));
              this.rankBarLengths[1] = (barMax - tmp) | 0;
              break;
            }
            case 2: {
              let tally = 0;
              const objList = world.getCategoryList(1);
              let obj = objList.seek(4, 0);
              if (obj !== 0) {
                do {
                  if (obj.getOwner() === localPlayer && (obj.getUnitType() | 0) !== 7) {
                    tally = (tally + 1) | 0;
                  }
                  obj = objList.seek(5, 0);
                } while (obj !== 0);
              }
              // signed, truncating; range > 0 here
              tmp = idiv32(Math.imul((tally - mm[4]) | 0, barMax), range, 0x45feae);
              this.rankBarLengths[2] = (barMax - tmp) | 0;
              break;
            }
            case 3: {
              let tally = 0;
              const objList = world.getCategoryList(0);
              let obj = objList.seek(4, 0);
              if (obj !== 0) {
                do {
                  if (obj.getOwner() === localPlayer && obj.getKind() === 0 && obj.isIllegal() === 0) {
                    tally = (tally + 1) | 0;
                  }
                  obj = objList.seek(5, 0);
                } while (obj !== 0);
              }
              tmp = idiv32(Math.imul((tally - mm[6]) | 0, barMax), range, 0x45feeb);
              this.rankBarLengths[3] = (barMax - tmp) | 0;
              break;
            }
            case 4: {
              let tally = 0;
              const objList = world.getCategoryList(0);
              let obj = objList.seek(4, 0);
              if (obj !== 0) {
                do {
                  if (obj.getOwner() === localPlayer && obj.getKind() === 0 && obj.isIllegal() !== 0) {
                    tally = (tally + 1) | 0;
                  }
                  obj = objList.seek(5, 0);
                } while (obj !== 0);
              }
              tmp = idiv32(Math.imul((tally - mm[8]) | 0, barMax), range, 0x45ff28);
              this.rankBarLengths[4] = (barMax - tmp) | 0;
              break;
            }
          }
        }
        // clamp to [0, barMax]
        if ((this.rankBarLengths[barIdx] | 0) < 0) {
          this.rankBarLengths[barIdx] = 0;
        }
        if ((this.rankBarLengths[barIdx] | 0) > barMax) {
          this.rankBarLengths[barIdx] = barMax;
        }
        barIdx = barIdx + 1;
        pairIdx = pairIdx + 2;
        n = (n + 1) | 0;
      } while (ult(n, 5));
      return this;
    }

    // Original: sub_4601c5 at 0x4601c5
    /** Releases the GameRank.bmp surface. */
    releaseSurface() {
      let retVal = this.surface;
      if (retVal !== 0) {
        retVal = retVal.release();
        this.surface = 0;
      }
      return retVal;
    }

    // Original: sub_4601e0 at 0x4601e0
    // The argument is never read.
    /** Loads the rank bitmap; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_460206 at 0x460206
    // Loads Pics\GameRank.bmp into surface and sets its colour key from pixel (0xef, 0x1a5). Returns 1, or 0 if
    // the surface could not be loaded.
    /** Loads GameRank.bmp and sets its colour key; returns 1 or 0. */
    loadSurface() {
      const dib = new CDib();                 // stack-local CDib, unused apart from its ctor/dtor
      dib.initDib();
      // 0x48e550 = "Pics\GameRank.bmp"
      const surf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e550, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // 0x48e562 = "Couldn't load surface"
        appendErrorLog(0x48e562, 0);
        dib.destructDib();
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0xef, 0x1a5);
      ddSetColorKey(this.surface, colorKey);
      dib.destructDib();
      return 1;
    }

    // Original: sub_460290 at 0x460290
    // Returns the result of the last call made (see return sites).
    /** Blits the rank panel and the five rank bars. */
    drawScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      // Win32 RECT {left, top, right, bottom} at field_0x0/0x4/0x8/0xc, passed by reference to BltFast.
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x258;
      srcRect.field_0xc = 0x190;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;                                       // stale result: the back buffer
      }
      let hr;
      for (;;) {
        hr = backBuffer.bltFast(0x64, 0x64, this.surface, srcRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      let retVal;
      if (this.hoveredButton === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x190;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x1a9;
        retVal = backBuffer.bltFast(0x15e, 0x1d4, this.surface, srcRect, 0x10);
      }
      srcRect.field_0x0 = 0x64;
      srcRect.field_0x4 = 0x190;
      srcRect.field_0x8 = 0x96;
      srcRect.field_0xc = 0x1cc;
      let barEntry = 0x48e4ec;                               // bar table, stride 0x10
      let barIdx = 0;                                      // index into rankBarLengths
      do {
        retVal = backBuffer.bltFast(ro_i32(barEntry), (ro_i32(barEntry + 4) + this.rankBarLengths[barIdx]) | 0, this.surface, srcRect, 0x11);
        barEntry = barEntry + 0x10;
        barIdx = barIdx + 1;
      } while (ult(barEntry, 0x48e53c));
      return retVal;
    }

    // Original: sub_4603f0 at 0x4603f0
    // x and y are read as unsigned 16-bit values.
    /** Updates the hover state over the close box, playing a sound when entering it. */
    handleMouseMove(x: number, y: number) {
      const oldHover = this.hoveredButton;
      this.hoveredButton = -1;
      let coord = uint16(y);
      if (coord > ro_i32(0x48e4e0) && coord < ro_i32(0x48e4e8)) {
        coord = uint16(x);
        if (coord > ro_i32(0x48e4dc) && coord < ro_i32(0x48e4e4)) {
          this.hoveredButton = 0;
        }
      }
      const hover = this.hoveredButton;
      if ((hover | 0) > -1 && hover !== oldHover) {
        return G.data_477994.playSound(9, 0);
      }
      return hover;
    }

    // Original: sub_460450 at 0x460450
    /** Restores the screen surface and reloads its bitmap on success. */
    restoreSurface() {
      const surf = this.surface;
      // IDirectDrawSurface::Restore; no NULL check
      const hr = surf.restore();
      if (hr === 0) {
        this.loadSurface();
      }
      return hr;
    }
}

