// CAllyWindow "CAllyWin" — no vtable, size 0x20 (UIObjectsSmall.md §7; _layouts.json "CAllyWindow").
// Fields: +0x0 ptr surface (Pics\AllyWin.bmp), +0x4 int32 hovered button (-1/0/1), +0x8 CWorld*,
// +0xc ptr dragged list item (CAllyWindowIcon), +0x10 embedded CList of CAllyWindowIcon items (new(0x18) + sub_45b700).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// IDirectDrawSurface slots used: +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore.
// Read-only image data used here (_globals.json "mutable": false): four {x, y} start-position tables of 13 entries
// at 0x48e010 / 0x48e078 / 0x48e0e0 / 0x48e148 (stride 8; _globals.md l.1433-1440), the drop-zone bounds
// 0x48e1e8..0x48e224 (_globals.md Groups 3..14), strings 0x48e1b0 / 0x48e1c1 (_globals.md l.1993-1994).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, uint16, ult } from "../runtime/mem.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CAllyWindowIcon, CDib, CSetAllianceCommand } from "./classes.ts";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { CWorld } from "./classes.ts";
import type { IDirectDraw } from "../host/comtypes.ts";

// CAllyWindow has no vtable; its member functions are methods of this class (create one with new CAllyWindow()).
export class CAllyWindow {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45b796 at 0x45b796
    // ctor. __thiscall: ecx = this (spilled [ebp-0x1c] @0x45b79f), one stack slot s0 = CWorld* (ret 4 @0x45b874).
    // Builds one list item per CWorld list-2 entry that is not the local player (sub_43c184) and whose slot +0x54 is
    // nonzero; each item gets a start position from one of four 13-entry tables chosen by the two mutual slot +0xe0
    // tests (local counters [ebp-0x14], [ebp-0x10], [ebp-0xc], [ebp-0x8], each advanced mod 13). Returns this.
    /** Constructor: builds a draggable icon per other living player, placed by mutual alliance zone. */
    initAllyWin(world: CWorld): any {
      this.playerItems.initList();                      // CList ctor
      this.surface = 0;
      this.hoveredButton = -1;
      this.world = world;
      this.draggedItem = 0;
      const localPlayer = this.world.getLocalPlayer();
      // loop: mov dword [ebx], 0
      // → zeroes the four int32 counters [ebp-0x14] (idx 0), [ebp-0x10] (idx 1), [ebp-0xc] (idx 2), [ebp-0x8] (idx 3)
      const zoneCounters = new Int32Array(4);
      let i = 0;
      do {
        zoneCounters[i] = 0;
        i = i + 1;
      } while (i < 4);
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // _abi.md §8 row sub_45b796 0x45b7f9).
      const playerList = this.world.getCategoryList(2);
      let player = playerList.seek(4, 0);
      if (player === 0) {
        return this;
      }
      const items = this.playerItems;
      do {
        if (player !== localPlayer) {
          if (player.isAlive() !== 0) {
            let item = new CAllyWindowIcon().initAllyWindowIcon(player, this.world);
            if (item !== 0) {
              if (uint16(items.insertItem(8, item)) === 1) {
                if (player.getRelation(localPlayer) === 1) {
                  if (localPlayer.getRelation(player) === 1) {
                    item.setIconPosition(ro_i32(0x48e010 + Math.imul(zoneCounters[0], 8)), ro_i32(0x48e014 + Math.imul(zoneCounters[0], 8)));
                    zoneCounters[0] = ((zoneCounters[0] + 1) | 0) % 0xd;
                  } else {
                    item.setIconPosition(ro_i32(0x48e078 + Math.imul(zoneCounters[1], 8)), ro_i32(0x48e07c + Math.imul(zoneCounters[1], 8)));
                    zoneCounters[1] = ((zoneCounters[1] + 1) | 0) % 0xd;
                  }
                } else {
                  if (localPlayer.getRelation(player) === 1) {
                    item.setIconPosition(ro_i32(0x48e0e0 + Math.imul(zoneCounters[2], 8)), ro_i32(0x48e0e4 + Math.imul(zoneCounters[2], 8)));
                    zoneCounters[2] = ((zoneCounters[2] + 1) | 0) % 0xd;
                  } else {
                    item.setIconPosition(ro_i32(0x48e148 + Math.imul(zoneCounters[3], 8)), ro_i32(0x48e14c + Math.imul(zoneCounters[3], 8)));
                    zoneCounters[3] = ((zoneCounters[3] + 1) | 0) % 0xd;
                  }
                }
              } else {
                if (item !== 0) {
                  item.destroy(1);
                }
              }
            }
          }
        }
        player = playerList.seek(5, 0);
      } while (player !== 0);
      return this;
    }

    // Original: sub_45b970 at 0x45b970
    // Cleanup. __thiscall: ecx = this (@0x45b977), plain `ret` (0x45b9ac). Removes and deletes every list item,
    // releases the surface, then calls sub_41f2c7 on the list. The `push eax` @0x45b973 only reserves [ebp-0x4].
    /** Deletes all player icon items, releases the surface and destroys the item list. */
    destroyAllyWin() {
      const items = this.playerItems;
      let item = items.navigate(4);
      if (item !== 0) {
        do {
          items.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = items.navigate(4);
        } while (item !== 0);
      }
      const surf = this.surface;
      if (surf !== 0) {
        surf.release();
        this.surface = 0;
      }
      this.playerItems.destroyList();
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; sub_41f2c7 returns "none")
      return;
    }

    // Original: sub_45b9d4 at 0x45b9d4
    // __thiscall: ecx = this (spilled @0x45b9d8), one stack slot s0 (ret 4 @0x45b9f7), never read.
    // The `push eax` @0x45b9d7 only reserves the local [ebp-0x4]; eax is not a param.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45ba00 at 0x45ba00
    // __thiscall: ecx = this (@0x45ba07), plain `ret` (0x45ba51/0x45ba82). Loads Pics\AllyWin.bmp into +0x0 and
    // sets its colour key from pixel (0x15d, 0x18d). Returns 1, or 0 if the surface could not be loaded.
    /** Loads Pics\AllyWin.bmp and sets its colour key; returns 1, or 0 on failure. */
    loadSurface() {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // CDib ctor
      // "Pics\AllyWin.bmp", _globals.md l.1993
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (_abi.json params s0..s3; _abi.md §8 row sub_45ba00 0x45ba26). All passed.
      const surf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e1b0, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load bitmap Pics\AllyWin.bmp", _globals.md l.1994
        appendErrorLog(0x48e1c1, 0);
        dib.destructDib();                                // CDib dtor
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0x15d, 0x18d);
      ddSetColorKey(this.surface, colorKey);
      dib.destructDib();                                  // CDib dtor
      return 1;
    }

    // Original: sub_45ba83 at 0x45ba83
    // Draw. __thiscall: ecx = this (@0x45ba8c), plain `ret` (0x45bbe8). Blits the AllyWin background, the hovered
    // button (+0x4), removes and deletes every item whose sub_45b736 is 0, blits each item's icon (the dragged item
    // +0xc with a different source rect), then draws each item's text through sub_41a648 on the back buffer's DC.
    // Returns the final eax (see return sites).
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow() {
      let obj: any = this;
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x30] RECT: +0x0 left [ebp-0x30], +0x4 top [ebp-0x2c], +0x8 right [ebp-0x28], +0xc bottom [ebp-0x24]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x190;
      srcRect.field_0xc = 0x17c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (obj.surface === 0) {
        return backBuffer;                                       // eax still = sub_41ab62 result (esi)
      }
      let value;
      for (;;) {
        value = backBuffer.bltFast(0xc8, 0x96, obj.surface, srcRect, 0);
        if (value === 0) break;
        if ((value | 0) === (0x887601c2 | 0)) {
          value = restoreAppSurfaces();
          if (value !== 0) break;                           // else fall to 0x45bafa
        }
        if ((value | 0) !== (0x8876021c | 0)) break;
      }
      const hovered = obj.hoveredButton;
      if (hovered === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // BltFast; result unused
        backBuffer.bltFast(0xfa, 0x1f2, obj.field_0x0, srcRect, 0x10);
      } else if (hovered === 1) {
        srcRect.field_0x0 = 0x64;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x195;
        // BltFast; result unused
        backBuffer.bltFast(0x1c2, 0x1f2, obj.field_0x0, srcRect, 0x10);
      }
      const pruneList = obj.playerItems;
      value = pruneList.navigate(4);
      if (value !== 0) {
        do {
          if (value.getPlayerNameIfPresent() === 0) {
            pruneList.removeCurrent();
            if (value !== 0) {
              value.destroy(1);
            }
            value = pruneList.navigate(4);
          } else {
            value = pruneList.navigate(5);
          }
        } while (value !== 0);
      }
      srcRect.field_0x0 = 0xd2;
      srcRect.field_0x4 = 0x17c;
      srcRect.field_0x8 = 0xf0;
      srcRect.field_0xc = 0x19a;
      const iconList = obj.playerItems;
      value = iconList.navigate(4);
      if (value !== 0) {
        // &this->draggedItem (+0xc), re-read per pass
        const self = obj;
        do {
          if (self.draggedItem === value) {
            srcRect.field_0x0 = 0xf0;
            srcRect.field_0x8 = 0x10e;
            // BltFast; result unused
            // sub_45c260/sub_45c280 take no stack slots (_abi.md §8 row sub_45ba83 0x45bd19).
            const y_1 = value.getIconY();
            const x_1 = value.getIconX();
            backBuffer.bltFast(x_1, y_1, obj.field_0x0, srcRect, 0x11);
            srcRect.field_0x0 = 0xd2;
            srcRect.field_0x8 = 0xf0;
          } else {
            // BltFast; result unused
            // sub_45c260/sub_45c280 take no stack slots (_abi.md §8 row sub_45ba83 0x45bc54).
            const y_2 = value.getIconY();
            const x_2 = value.getIconX();
            backBuffer.bltFast(x_2, y_2, obj.surface, srcRect, 0x11);
          }
          value = iconList.navigate(5);
        } while (value !== 0);
      }
      const hdcRef = localRef(0);                         // [ebp-0x20] HDC; UNVERIFIED: stack-uninitialised in original until GetDC writes it
      const hr = backBuffer.getDC(hdcRef);
      if (hr !== 0) {
        return hr;
      }
      const nameList = obj.playerItems;
      value = nameList.navigate(4);
      if (value !== 0) {
        do {
          // (edi no longer holds `this` from here on; it is not used as `this` afterwards)
          obj = value.getPlayerNameIfPresent();
          if (obj !== 0) {
            // 7 slots, callee cleanup; ecx not read per _abi.json
            const y_3 = (value.getIconY() + 0x1e) | 0;
            const x_3 = (value.getIconX() + 0xf) | 0;
            drawShadowedTextAligned(hdcRef.get(), obj, x_3, y_3, 0x96, 0x65, 0);
          }
          value = nameList.navigate(5);
        } while (value !== 0);
      }
      return backBuffer.releaseDC(hdcRef.get());
    }

    // Original: sub_45bd30 at 0x45bd30
    // Mouse down. __thiscall: ecx = this (spilled [ebp-0x20] @0x45bd39), two stack slots s0 = x, s1 = y (each read
    // as a word: `mov di, word [ebp+0x8]`, `mov si, word [ebp+0xc]`; ret 8). Button 1 (x in (0xfa,0x15e)) plays sound 0
    // and issues a CSetAllianceCommand per item (arg 1 if the item's x < split, else 2) to CWorld; returns 1. Button 2 plays
    // sound 0 and returns 2. Otherwise starts dragging the item under the cursor (+0xc) and returns 0.
    /** OK sends alliance commands (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      const t = (ro_i32(0x48e1f0) + 0x1e - ro_i32(0x48e218)) | 0;
      const splitX = (((t / 2) | 0) + ro_i32(0x48e1f0) + 0x1e) | 0;
      if (clickY > 0x1f2 && clickY < 0x20b) {
        if (clickX > 0xfa && clickX < 0x15e) {
          G.data_477994.playSound(0, 0);
          const okList = this.playerItems;
          let item = okList.navigate(4);
          if (item === 0) {
            return 1;
          }
          // re-read per pass
          do {
            let cmd: any;
            if ((item.getIconX() | 0) < splitX) {
              let newCmd = new CSetAllianceCommand();
              const iconPlayer = item.getAllianceIconPlayer();
              newCmd = newCmd.initSetAllianceCommand(this.world, iconPlayer, 1);
              cmd = newCmd;
            } else {
              let newCmd = new CSetAllianceCommand();
              const iconPlayer2 = item.getAllianceIconPlayer();
              newCmd = newCmd.initSetAllianceCommand(this.world, iconPlayer2, 2);
              cmd = newCmd;
            }
            if (cmd !== 0) {
              this.world.issueCommand(cmd);
            }
            item = okList.navigate(5);
          } while (item !== 0);
          return 1;                                       // 0x45bef0 → 0x45bdf0: mov eax, 0x1; ret 8
        }
        if (clickX > 0x1c2 && clickX < 0x226) {
          G.data_477994.playSound(0, 0);
          return 2;
        }
      }
      const hitList = this.playerItems;
      let item = hitList.navigate(4);
      if (item === 0) {
        return 0;
      }
      do {
        // ecx stays = ebx across the getters (sub_45c260/sub_45c280 do not modify ecx).
        if ((item.getIconX() | 0) < clickX) {
          if (((item.getIconX() + 0x1e) | 0) > clickX) {
            if ((item.getIconY() | 0) < clickY) {
              if (((item.getIconY() + 0x1e) | 0) > clickY) {
                this.draggedItem = item;
                return 0;
              }
            }
          }
        }
        item = hitList.navigate(5);
      } while (item !== 0);
      return 0;                                           // 0x45be51 → 0x45bdc0: xor eax, eax; ret 8
    }

    // Original: sub_45bf06 at 0x45bf06
    // Mouse up. __thiscall: ecx = this (@0x45bf0f), two stack slots s0 = x, s1 = y (each read as a word:
    // `mov bx, word [ebp+0x8]`, `mov si, word [ebp+0xc]`; ret 8). Drops the dragged item (+0xc) at (x-15, y-15) clamped
    // into one of four zones (chosen by the item's current position against the zone split lines), then clears +0xc.
    // Clamp compares are `movzx ecx, reg16; cmp ecx, dword [G]` (signed jge/jle); clamp loads are `mov reg16, word [G]`.
    /** Drops the dragged icon clamped into its alliance zone and clears the drag. */
    handleMouseUp(x: number, y: number) {
      let dropX = uint16(x);
      let dropY = uint16(y);
      const t_8 = (ro_i32(0x48e1f4) + 0x1e - ro_i32(0x48e21c)) | 0;
      const splitY = (((t_8 / 2) | 0) + ro_i32(0x48e1f4) + 0x1e) | 0;
      const t_4 = (ro_i32(0x48e1f0) + 0x1e - ro_i32(0x48e218)) | 0;
      const splitX = (((t_4 / 2) | 0) + ro_i32(0x48e1f0) + 0x1e) | 0;
      const dragged = this.draggedItem;
      if (dragged === 0) {
        return splitX;                                     // last set @0x45bf51
      }
      dropY = (dropY - 0xf) & 0xffff;
      dropX = (dropX - 0xf) & 0xffff;
      if ((dragged.getIconY() | 0) > splitY) {
        if (dropY < ro_i32(0x48e21c)) {
          dropY = ro_u16(0x48e21c);
        }
        if (dropY > ro_i32(0x48e224)) {
          dropY = ro_u16(0x48e224);
        }
        if ((this.draggedItem.getIconX() | 0) > splitX) {
          if (dropX < ro_i32(0x48e218)) {
            dropX = ro_u16(0x48e218);
          }
          if (dropX > ro_i32(0x48e220)) {
            dropX = ro_u16(0x48e220);
          }
        } else {
          if (dropX < ro_i32(0x48e208)) {
            dropX = ro_u16(0x48e208);
          }
          if (dropX > ro_i32(0x48e210)) {
            dropX = ro_u16(0x48e210);
          }
        }
      } else {
        if (dropY < ro_i32(0x48e1ec)) {
          dropY = ro_u16(0x48e1ec);
        }
        if (dropY > ro_i32(0x48e1f4)) {
          dropY = ro_u16(0x48e1f4);
        }
        if ((this.draggedItem.getIconX() | 0) > splitX) {
          if (dropX < ro_i32(0x48e1f8)) {
            dropX = ro_u16(0x48e1f8);
          }
          if (dropX > ro_i32(0x48e200)) {
            dropX = ro_u16(0x48e200);
          }
        } else {
          if (dropX < ro_i32(0x48e1e8)) {
            dropX = ro_u16(0x48e1e8);
          }
          if (dropX > ro_i32(0x48e1f0)) {
            dropX = ro_u16(0x48e1f0);
          }
        }
      }
      const retVal = this.draggedItem.setIconPosition(dropX, dropY);
      this.draggedItem = 0;
      return retVal;
    }

    // Original: sub_45c0a0 at 0x45c0a0
    // Mouse move. __thiscall: ecx = this (@0x45c0a9), two stack slots s0 = x, s1 = y (each read as a word:
    // `mov si, word [ebp+0x8]`, `mov bx, word [ebp+0xc]`; ret 8). Resets the hovered button (+0x4) to -1. While dragging
    // (+0xc), moves the item to (x-15, y-15) clamped to the window; otherwise sets +0x4 to the button under the cursor
    // and plays sound 9 when it changed to a button.
    /** Moves the dragged icon within the window, or updates the hovered button with a sound. */
    handleMouseMove(x: number, y: number) {
      let moveX = uint16(x);
      let moveY = uint16(y);
      const oldHover = this.hoveredButton;
      const t = (ro_i32(0x48e1f4) + 0x1e - ro_i32(0x48e21c)) | 0;
      const splitY = (((t / 2) | 0) + ro_i32(0x48e1f4) + 0x1e) | 0;
      this.hoveredButton = -1;
      const dragged = this.draggedItem;
      if (dragged !== 0) {
        moveX = (moveX - 0xf) & 0xffff;
        moveY = (moveY - 0xf) & 0xffff;
        if ((dragged.getIconY() | 0) > splitY) {
          if (moveY < ro_i32(0x48e21c)) {
            moveY = ro_u16(0x48e21c);
          }
          if (moveY > ro_i32(0x48e224)) {
            moveY = ro_u16(0x48e224);
          }
        } else {
          if (moveY < ro_i32(0x48e1ec)) {
            moveY = ro_u16(0x48e1ec);
          }
          if (moveY > ro_i32(0x48e1f4)) {
            moveY = ro_u16(0x48e1f4);
          }
        }
        if (moveX > ro_i32(0x48e220)) {
          moveX = ro_u16(0x48e220);
        }
        if (moveX < ro_i32(0x48e1e8)) {
          moveX = ro_u16(0x48e1e8);
        }
        return this.draggedItem.setIconPosition(moveX, moveY);
      }
      if (moveY > 0x1f2 && moveY < 0x20b) {
        if (moveX > 0xfa && moveX < 0x15e) {
          this.hoveredButton = 0;
        }
        if (moveX > 0x1c2 && moveX < 0x226) {
          this.hoveredButton = 1;
        }
      }
      let retVal = this.hoveredButton;
      if ((retVal | 0) > -1 && retVal !== oldHover) {
        retVal = G.data_477994.playSound(9, 0);
      }
      return retVal;
    }

    // Original: sub_45c1e3 at 0x45c1e3
    // __thiscall: ecx = this (@0x45c1e8), plain `ret` (0x45c204). Restores the surface; if Restore succeeded (0),
    // reloads the bitmap via sub_45ba00. Returns the Restore result.
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface() {
      const surf = this.surface;
      const hr = surf.restore();
      if (hr === 0) {
        this.loadSurface();
      }
      return hr;
    }
}

