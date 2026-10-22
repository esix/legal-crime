// C45fd50 "CGameRank" — no vtable, size 0x1c (UIObjectsSmall.md §9; _layouts.json "C45fd50").
// Fields: +0x0 ptr surface (Pics\GameRank.bmp), +0x4 int32 hovered button, +0x8 int32[5] rank bar lengths.
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`, as in free_402000.js.
// Read-only image data used here (_globals.json "mutable": false): 0x48e4dc..0x48e4e8 (hover box), the
// 5 × 0x10-byte bar table 0x48e4ec..0x48e53b ({x, y, ?, ?}; 0x48e4f0 = entry0 +4, 0x48e4f8 = entry0 +0xc), and the
// sub_45fd50 jump table 0x48e53c (reko Capone_CRT_XIA_0000.asm l.6983-6984).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { idiv32, lo16u, ule, ult } from "../runtime/mem.js";
import { div, fromDouble, fromInt32, mul, sub, toDouble } from "../runtime/x87.js";
import { CDib } from "./classes.ts";
import { crtFtol } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C45fd50 has no vtable; its member functions are methods of this class (create one with new C45fd50()).
export class C45fd50 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_45fd50 at 0x45fd50
    // ctor. __thiscall: ecx = this (spilled [ebp-0x68] @0x45fd59), one stack slot s0 = CWorld* (ret 4 @0x45ff73).
    // s0 is only used here (not stored). Returns this.
    // Phase 1 scans every active player (CWorld list 2, slot +0x54 != 0) and records, in the local min/max pairs
    // [ebp-0x58..ebp-0x34], the min and max over players of: slot +0x60, slot +0x64, the count of their list-1
    // objects with slot +0x18c != 7, the count of their list-0 objects with slot +0 == 0 and slot +0x1cc == 0, and
    // the same with slot +0x1cc != 0. Phase 2 places the local player (sub_43c184) on each range as a bar length.
    /** Computes the local player's rank bar lengths relative to all players' min/max stats. */
    initGameRank(world: any): any {
      this.surface = 0;
      this.hoveredButton = -1;
      // Local int32 pairs at [ebp-0x58..ebp-0x31]: mm[k] = dword [ebp-0x58 + 4*k], k = 0..9.
      // Pair i = (min mm[2i], max mm[2i+1]). Int32Array stores truncate to int32 like the dword stores.
      const mm = new Int32Array(10);
      // loop body first
      let mmIdx: any = 1;                                        // index into mm of [edx]
      let tmp: any = 0;                                        // index into this.rankBarLengths (+0x8) of [ecx]
      do {
        this.rankBarLengths[tmp] = 0x78;
        mm[mmIdx - 1] = 0x7fffffff;
        mm[mmIdx] = 0x80000000 | 0;
        mmIdx = mmIdx + 2;
        tmp = tmp + 1;
      } while (mmIdx < 11);
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [eax] (§7a stack-sharing).
      const playerList = world.getCategoryList(2);
      let player: any = playerList.seek(4, 0);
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
            let n: any = 0;
            let objList: any = world.getCategoryList(1);
            let obj: any = objList.seek(4, 0);
            if (obj !== 0) {
              do {
                if (obj.getOwner() === player && (obj.getUnitType() | 0) !== 7) {
                  n = (n + 1) | 0;
                }
                obj = objList.seek(5, 0);
              } while (obj !== 0);
            }
            // cmp eax(=[ebp-0x30]), [ebp-0x44]
            if (n > mm[5]) {
              mm[5] = n;
            }
            if (n < mm[4]) {
              mm[4] = n;
            }
            n = 0;
            let tally: any = 0;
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
            // cmp eax(=[ebp-0x30]), [ebp-0x34]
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
      let n: any = 0;
      //   → rankBarLengths (+0x8)[4], rankBarLengths (+0x8)[3], rankBarLengths (+0x8)[2] (stores below index rankBarLengths (+0x8) directly)
      const barMax = (ro_i32(0x48e4f8) - ro_i32(0x48e4f0)) | 0;
      const barMaxD = toDouble(fromInt32(barMax));
      // rankBarLengths (+0x8)[0]
      let barIdx: any = 0;                                      // byte offset into rankBarLengths (+0x8); kept as element index
      let pairIdx: any = 0;                                      // index into mm
      do {
        const range = (mm[pairIdx + 1] - mm[pairIdx]) | 0;
        if (range > 0 && ule(n, 4)) {
          // table (reko Capone_CRT_XIA_0000.asm l.6983-6984):
          switch (n) {
            case 0: {
              // push eax (register save; popped @0x45fe43; slot +0x60 takes no stack
              //           args, it is called without pushes @0x45ffdb)
              const stat = localPlayer.getCash() | 0;
              // ST0 → int32, truncating
              tmp = crtFtol(div(mul(sub(fromInt32(stat), fromInt32(mm[0])), fromDouble(barMaxD)), fromInt32(range)));
              this.rankBarLengths[0] = (barMax - tmp) | 0;
              break;
            }
            case 1: {
              const stat = localPlayer.getNetIncome() | 0;
              // ST0 → int32, truncating
              tmp = crtFtol(div(mul(sub(fromInt32(stat), fromInt32(mm[2])), fromDouble(barMaxD)), fromInt32(range)));
              this.rankBarLengths[1] = (barMax - tmp) | 0;
              break;
            }
            case 2: {
              let tally: any = 0;
              const objList = world.getCategoryList(1);
              let obj: any = objList.seek(4, 0);
              if (obj !== 0) {
                do {
                  if (obj.getOwner() === localPlayer && (obj.getUnitType() | 0) !== 7) {
                    tally = (tally + 1) | 0;
                  }
                  obj = objList.seek(5, 0);
                } while (obj !== 0);
              }
              // signed, truncating; [ebp-0x28] > 0 here
              tmp = idiv32(Math.imul((tally - mm[4]) | 0, barMax), range, 0x45feae);
              this.rankBarLengths[2] = (barMax - tmp) | 0;
              break;
            }
            case 3: {
              let tally: any = 0;
              const objList = world.getCategoryList(0);
              let obj: any = objList.seek(4, 0);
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
              let tally: any = 0;
              const objList = world.getCategoryList(0);
              let obj: any = objList.seek(4, 0);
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
        // &rankBarLengths (+0x8)[i]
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
    // Cleanup. __thiscall: ecx = this (@0x4601c9), plain `ret` (0x4601df). Releases the surface.
    /** Releases the GameRank.bmp surface. */
    releaseSurface(): any {
      let retVal: any = this.surface;
      if (retVal !== 0) {
        retVal = retVal.release();
        this.surface = 0;
      }
      return retVal;
    }

    // Original: sub_4601e0 at 0x4601e0
    // __thiscall: ecx = this (spilled @0x4601e4), one stack slot s0 (ret 4 @0x460203), never read.
    // The `push eax` @0x4601e3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the rank bitmap; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_460206 at 0x460206
    // __thiscall: ecx = this (@0x46020d), plain `ret` (0x460257/0x460288). Loads Pics\GameRank.bmp into +0x0 and
    // sets its colour key from pixel (0xef, 0x1a5). Returns 1, or 0 if the surface could not be loaded.
    /** Loads GameRank.bmp and sets its colour key; returns 1 or 0. */
    loadSurface(): any {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // CDib ctor
      // "Pics\GameRank.bmp", _globals.md
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (_abi.json params s0..s3); sub_407830 reads only [ebp+0x8] and [ebp+0xc]
      // (0x40783a, 0x407899/0x40789c). All pushed values are passed literally.
      const surf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e550, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load surface", _globals.md
        appendErrorLog(0x48e562, 0);
        dib.destructDib();                                // CDib dtor
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0xef, 0x1a5);
      ddSetColorKey(this.surface, colorKey);
      dib.destructDib();                                  // CDib dtor
      return 1;
    }

    // Original: sub_460290 at 0x460290
    // Draw. __thiscall: ecx = this (@0x460299), plain `ret` (0x460390). Returns the final eax (see return sites).
    /** Blits the rank panel and the five rank bars. */
    drawScreen(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x14] RECT: +0x0 left [ebp-0x14], +0x4 top [ebp-0x10], +0x8 right [ebp-0xc], +0xc bottom [ebp-0x8]
      // Stack-local Win32 RECT, passed by reference to BltFast.
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x258;
      srcRect.field_0xc = 0x190;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;                                       // eax still = sub_41ab62 result (ebx)
      }
      let hr: any;
      for (;;) {
        hr = backBuffer.bltFast(0x64, 0x64, this.surface, srcRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;                           // else fall to 0x460301
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      let retVal: any;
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
      let barEntry: any = 0x48e4ec;                               // bar table, stride 0x10
      let barIdx: any = 0;                                      // index into rankBarLengths (+0x8)
      do {
        retVal = backBuffer.bltFast(ro_i32(barEntry), (ro_i32(barEntry + 0x4) + this.rankBarLengths[barIdx]) | 0, this.surface, srcRect, 0x11);
        barEntry = barEntry + 0x10;
        barIdx = barIdx + 1;
      } while (ult(barEntry, 0x48e53c));
      return retVal;
    }

    // Original: sub_4603f0 at 0x4603f0
    // Hover. __thiscall: ecx = this (@0x4603f4), two stack slots s0 = x, s1 = y (each read as movzx word; ret 8 @0x46044c).
    /** Updates the hover state over the close box, playing a sound when entering it. */
    handleMouseMove(x: any, y: any): any {
      const oldHover = this.hoveredButton;
      this.hoveredButton = -1;
      let coord: any = lo16u(y);
      if (coord > ro_i32(0x48e4e0) && coord < ro_i32(0x48e4e8)) {
        coord = lo16u(x);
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
    // Restore surfaces. __thiscall: ecx = this (@0x460455), plain `ret` (0x460471).
    /** Restores the screen surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const surf = this.surface;
      // IDirectDrawSurface::Restore; IsLost is +0x60; no NULL check
      const hr = surf.restore();
      if (hr === 0) {
        this.loadSurface();
      }
      return hr;
    }
}

