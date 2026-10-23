// The send-message window ("CMessSend"): the other living players appear as icons (CMessageSendIcon) that are
// dragged into one of four zones; OK gives each player the message group of the zone its icon is in.
// Button boxes, zone origins (16-byte stride, indexed by message group) and zone bounds are read-only image tables.
// Original: size 0x20, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { int16, localRef, uint16, ult } from "../runtime/mem.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CDib, CMessageSendIcon } from "./classes.ts";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { CWorld } from "./classes.ts";
import type { IDirectDraw } from "../host/comtypes.ts";

// CMessageSendWindow has no vtable; its member functions are methods of this class (create one with new CMessageSendWindow()).
export class CMessageSendWindow {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45d146 at 0x45d146
    // For every living player except the local one, creates a CMessageSendIcon, appends it to playerItems and
    // positions it from the zone-origin table of the player's message group and a per-group running counter.
    /** Constructor: builds a draggable icon per other living player, placed by its message zone. */
    initMessSend(world: CWorld): any {
      this.playerItems.initList();
      this.surface = 0;
      this.hoveredButton = -1;
      this.world = world;
      this.draggedItem = 0;
      const localPlayer = this.world.getLocalPlayer();
      // Icons placed so far per message group.
      const zoneCounters = new Int32Array(4);
      let k = 0;
      do {
        zoneCounters[k] = 0;
        k = k + 1;
      } while (k < 4);
      const playerList = this.world.getCategoryList(2);
      let otherPlayer = playerList.seek(4, 0);
      if (otherPlayer !== 0) {
        const items = this.playerItems;
        do {
          if (otherPlayer !== localPlayer && otherPlayer.isAlive() !== 0) {
            let item = new CMessageSendIcon().initMessageSendIcon(otherPlayer, this.world);
            if (item !== 0) {
              if (uint16(items.insertItem(8, item)) === 1) {
                let group = int16(otherPlayer.getMessageGroup());
                // A player's message group is always 0..3 (only ever set to 0 or by handleMouseDown).
                let t = zoneCounters[group];
                // two columns per zone: row = (t / 2) % 6, column = t % 2 (signed, truncating)
                let pos = Math.imul(((t - (t >> 31)) >> 1) % 6, 0x32);
                group = int16(otherPlayer.getMessageGroup());
                const var_y = (pos + ro_i32(0x48e320 + (group << 4))) | 0;
                group = int16(otherPlayer.getMessageGroup());
                t = zoneCounters[group];
                const sgn = t >> 31;
                pos = (sgn + ((t ^ sgn) & 1)) * 0x49;
                group = int16(otherPlayer.getMessageGroup());
                pos = (((pos + ro_i32(0x48e31c + (group << 4))) | 0) + 0x16) | 0;
                item.setIconPosition(pos, var_y);
                group = int16(otherPlayer.getMessageGroup());
                const nextCount = ((zoneCounters[group] + 1) | 0) % 12;
                group = int16(otherPlayer.getMessageGroup());
                zoneCounters[group] = nextCount;
              } else if (item !== 0) {
                item.destroy(1);
              }
            }
          }
          otherPlayer = playerList.seek(5, 0);
        } while (otherPlayer !== 0);
      }
      return this;
    }

    // Original: sub_45d2c8 at 0x45d2c8
    /** Deletes all player icon items, releases the surface and destroys the item list. */
    destroyMessSend() {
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
      return;
      // the original returns a stale value here
    }

    // Original: sub_45d330 at 0x45d330
    // The argument is never read.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45d356 at 0x45d356
    // The colour key is taken from pixel (0xea, 0x1a4).
    /** Loads Pics\MessSend.bmp and sets its colour key; returns 1, or 0 on failure. */
    loadSurface() {
      const dib = new CDib();                 // unused local CDib
      dib.initDib();
      // "Pics\MessSend.bmp"
      const surf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e35c, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\MessSend.bmp"
        appendErrorLog(0x48e36e, 0);
        dib.destructDib();
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0xea, 0x1a4);
      ddSetColorKey(this.surface, colorKey);
      dib.destructDib();
      return 1;
    }

    // Original: sub_45d3e0 at 0x45d3e0
    // Pass 1 drops icons of players who left; pass 2 blits each icon (the dragged one with the alternate source
    // rect); pass 3 draws each player's name inside GetDC/ReleaseDC. Returns the result of the last call.
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow() {
      let obj: any = this;
      const backBuffer = G.data_477994.getBackBuffer();
      // Win32 RECT (field_0x0 left, field_0x4 top, field_0x8 right, field_0xc bottom), passed to BltFast.
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x258;
      srcRect.field_0xc = 0x190;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (obj.surface === 0) {
        return backBuffer;
      }
      let value;
      for (;;) {
        value = backBuffer.bltFast(0x64, 0x64, obj.surface, srcRect, 0);
        if (value === 0) break;
        if ((value | 0) === (0x887601c2 | 0)) {
          value = restoreAppSurfaces();
          if (value !== 0) break;
        }
        if ((value | 0) !== (0x8876021c | 0)) break;
      }
      const hovered = obj.hoveredButton;
      if (hovered === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x190;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x1a9;
        backBuffer.bltFast(0xfa, 0x1d4, obj.field_0x0, srcRect, 0x10);
      } else if (hovered === 1) {
        srcRect.field_0x0 = 0x64;
        srcRect.field_0x4 = 0x190;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x1a9;
        backBuffer.bltFast(0x1c2, 0x1d4, obj.field_0x0, srcRect, 0x10);
      }
      const pruneList = obj.playerItems;
      value = pruneList.navigate(4);
      if (value !== 0) {
        do {
          if (value.getPlayerNameIfPresent() !== 0) {
            value = pruneList.navigate(5);
          } else {
            pruneList.removeCurrent();
            if (value !== 0) {
              value.destroy(1);
            }
            value = pruneList.navigate(4);
          }
        } while (value !== 0);
      }
      srcRect.field_0x0 = 0xc8;
      srcRect.field_0x4 = 0x190;
      srcRect.field_0x8 = 0xe6;
      srcRect.field_0xc = 0x1ae;
      const iconList = obj.playerItems;
      value = iconList.navigate(4);
      if (value !== 0) {
        do {
          if (obj.draggedItem === value) {
            srcRect.field_0x0 = 0xe6;
            srcRect.field_0x8 = 0x104;
            const y_1 = value.getIconY();
            const x_1 = value.getIconX();
            backBuffer.bltFast(x_1, y_1, obj.field_0x0, srcRect, 0x11);
            srcRect.field_0x0 = 0xc8;
            srcRect.field_0x8 = 0xe6;
          } else {
            const y_2 = value.getIconY();
            const x_2 = value.getIconX();
            backBuffer.bltFast(x_2, y_2, obj.surface, srcRect, 0x11);
          }
          value = iconList.navigate(5);
        } while (value !== 0);
      }
      const hdcRef = localRef(0);                         // HDC out-param (written by GetDC before any read)
      const hr = backBuffer.getDC(hdcRef);
      if (hr !== 0) {
        return hr;
      }
      const nameList = obj.playerItems;
      value = nameList.navigate(4);
      if (value !== 0) {
        do {
          obj = value.getPlayerNameIfPresent();
          if (obj !== 0) {
            const nameY = (value.getIconY() + 0x1e) | 0;
            const nameX = (value.getIconX() + 0xf) | 0;
            drawShadowedTextAligned(hdcRef.get(), obj, nameX, nameY, 0x96, 0x65, 0);
          }
          value = nameList.navigate(5);
        } while (value !== 0);
      }
      return backBuffer.releaseDC(hdcRef.get());
    }

    // Original: sub_45d686 at 0x45d686
    // x and y are read as 16 bits. Returns 2 (Cancel), 1 (OK: every icon's player gets the message group 0..3 of its
    // zone), or 0 (an icon under the cursor becomes the dragged item, or nothing was hit).
    /** OK stores each player's zone (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      let coord = clickY;
      let box1 = false;
      if (coord > ro_i32(0x48e300) && coord < ro_i32(0x48e308)) {
        coord = clickX;
        if (coord > ro_i32(0x48e2fc) && coord < ro_i32(0x48e304)) {
          box1 = true;
        } else if (coord > ro_i32(0x48e30c) && coord < ro_i32(0x48e314)) {
          G.data_477994.playSound(0, 0);
          return 2;
        }
      }
      if (box1) {
        G.data_477994.playSound(0, 0);
        const okList = this.playerItems;
        let item = okList.navigate(4);
        if (item !== 0) {
          do {
            let recipient;
            if ((item.getIconX() | 0) < ro_i32(0x48e324)) {
              recipient = item.getDraggedRecipientPlayer();
              recipient.setMessageGroup(0);
            } else if ((item.getIconX() | 0) < ro_i32(0x48e334)) {
              recipient = item.getDraggedRecipientPlayer();
              recipient.setMessageGroup(1);
            } else if ((item.getIconX() | 0) < ro_i32(0x48e344)) {
              recipient = item.getDraggedRecipientPlayer();
              recipient.setMessageGroup(2);
            } else {
              recipient = item.getDraggedRecipientPlayer();
              recipient.setMessageGroup(3);
            }
            item = okList.navigate(5);
          } while (item !== 0);
        }
        return 1;
      }
      const hitList = this.playerItems;
      let item = hitList.navigate(4);
      if (item !== 0) {
        do {
          if ((item.getIconX() | 0) < clickX
              && ((item.getIconX() + 0x1e) | 0) > clickX
              && (item.getIconY() | 0) < clickY
              && ((item.getIconY() + 0x1e) | 0) > clickY) {
            this.draggedItem = item;
            return 0;
          }
          item = hitList.navigate(5);
        } while (item !== 0);
      }
      return 0;
    }

    // Original: sub_45d840 at 0x45d840
    // x and y are read as 16 bits. If an icon is being dragged, clamps (x-0xf, y-0xf) into the zone that x falls
    // in, moves the icon there and ends the drag.
    /** Drops the dragged icon clamped into the zone under x and clears the drag. */
    handleMouseUp(x: number, y: number) {
      let dropX = uint16(x);
      let dropY = uint16(y);
      if (this.draggedItem === 0) {
        return;
        // the original returns a stale value here
      }
      dropY = (dropY - 0xf) & 0xffff;
      dropX = (dropX - 0xf) & 0xffff;
      const zoneX = dropX;
      if (zoneX < ro_i32(0x48e324)) {
        // zone 0
        if (dropY < ro_i32(0x48e320)) {
          dropY = ro_u16(0x48e320);
        }
        if (dropY > ro_i32(0x48e328)) {
          dropY = ro_u16(0x48e328);
        }
        if (((ro_i32(0x48e31c) + 0x16) | 0) > dropX) {
          dropX = (ro_u16(0x48e31c) + 0x16) & 0xffff;
        }
        if (((ro_i32(0x48e324) - 0x34) | 0) < dropX) {
          dropX = (ro_u16(0x48e324) - 0x34) & 0xffff;
        }
      } else if (zoneX < ro_i32(0x48e334)) {
        // zone 1
        if (dropY < ro_i32(0x48e320)) {
          dropY = ro_u16(0x48e320);
        }
        if (dropY > ro_i32(0x48e328)) {
          dropY = ro_u16(0x48e328);
        }
        if (((ro_i32(0x48e32c) + 0x16) | 0) > dropX) {
          dropX = (ro_u16(0x48e32c) + 0x16) & 0xffff;
        }
        if (((ro_i32(0x48e334) - 0x34) | 0) < dropX) {
          dropX = (ro_u16(0x48e334) - 0x34) & 0xffff;
        }
      } else if (zoneX < ro_i32(0x48e344)) {
        // zone 2
        if (dropY < ro_i32(0x48e320)) {
          dropY = ro_u16(0x48e320);
        }
        if (dropY > ro_i32(0x48e328)) {
          dropY = ro_u16(0x48e328);
        }
        if (((ro_i32(0x48e33c) + 0x16) | 0) > dropX) {
          dropX = (ro_u16(0x48e33c) + 0x16) & 0xffff;
        }
        if (((ro_i32(0x48e344) - 0x34) | 0) < dropX) {
          dropX = (ro_u16(0x48e344) - 0x34) & 0xffff;
        }
      } else {
        // zone 3
        if (dropY < ro_i32(0x48e320)) {
          dropY = ro_u16(0x48e320);
        }
        if (dropY > ro_i32(0x48e328)) {
          dropY = ro_u16(0x48e328);
        }
        if (((ro_i32(0x48e34c) + 0x16) | 0) > dropX) {
          dropX = (ro_u16(0x48e34c) + 0x16) & 0xffff;
        }
        if (((ro_i32(0x48e354) - 0x34) | 0) < dropX) {
          dropX = (ro_u16(0x48e354) - 0x34) & 0xffff;
        }
      }
      this.draggedItem.setIconPosition(dropX, dropY);
      this.draggedItem = 0;
      return;
      // the original returns a stale value here
    }

    // Original: sub_45da20 at 0x45da20
    // x and y are read as 16 bits. While dragging: clamps (x-0xf, y-0xf) into the zone of x and moves the icon.
    // Otherwise updates hoveredButton and plays sound 9 when it changes to a button.
    /** Moves the dragged icon within its zone, or updates the hovered button with a sound. */
    handleMouseMove(x: number, y: number) {
      let moveX = uint16(x);
      let moveY = uint16(y);
      const oldHover = this.hoveredButton;
      this.hoveredButton = -1;
      if (this.draggedItem !== 0) {
        moveX = (moveX - 0xf) & 0xffff;
        moveY = (moveY - 0xf) & 0xffff;
        const zoneX = moveX;
        if (zoneX < ro_i32(0x48e324)) {
          // zone 0
          if (moveY < ro_i32(0x48e320)) {
            moveY = ro_u16(0x48e320);
          }
          if (moveY > ro_i32(0x48e328)) {
            moveY = ro_u16(0x48e328);
          }
          if (((ro_i32(0x48e31c) + 0x16) | 0) > moveX) {
            moveX = (ro_u16(0x48e31c) + 0x16) & 0xffff;
          }
          if (((ro_i32(0x48e324) - 0x34) | 0) < moveX) {
            moveX = (ro_u16(0x48e324) - 0x34) & 0xffff;
          }
        } else if (zoneX < ro_i32(0x48e334)) {
          // zone 1
          if (moveY < ro_i32(0x48e320)) {
            moveY = ro_u16(0x48e320);
          }
          if (moveY > ro_i32(0x48e328)) {
            moveY = ro_u16(0x48e328);
          }
          if (((ro_i32(0x48e32c) + 0x16) | 0) > moveX) {
            moveX = (ro_u16(0x48e32c) + 0x16) & 0xffff;
          }
          if (((ro_i32(0x48e334) - 0x34) | 0) < moveX) {
            moveX = (ro_u16(0x48e334) - 0x34) & 0xffff;
          }
        } else if (zoneX < ro_i32(0x48e344)) {
          // zone 2
          if (moveY < ro_i32(0x48e320)) {
            moveY = ro_u16(0x48e320);
          }
          if (moveY > ro_i32(0x48e328)) {
            moveY = ro_u16(0x48e328);
          }
          if (((ro_i32(0x48e33c) + 0x16) | 0) > moveX) {
            moveX = (ro_u16(0x48e33c) + 0x16) & 0xffff;
          }
          if (((ro_i32(0x48e344) - 0x34) | 0) < moveX) {
            moveX = (ro_u16(0x48e344) - 0x34) & 0xffff;
          }
        } else {
          // zone 3
          if (moveY < ro_i32(0x48e320)) {
            moveY = ro_u16(0x48e320);
          }
          if (moveY > ro_i32(0x48e328)) {
            moveY = ro_u16(0x48e328);
          }
          if (((ro_i32(0x48e34c) + 0x16) | 0) > moveX) {
            moveX = (ro_u16(0x48e34c) + 0x16) & 0xffff;
          }
          if (((ro_i32(0x48e354) - 0x34) | 0) < moveX) {
            moveX = (ro_u16(0x48e354) - 0x34) & 0xffff;
          }
        }
        return this.draggedItem.setIconPosition(moveX, moveY);
      }
      let coordY = moveY;
      if (coordY > ro_i32(0x48e300) && coordY < ro_i32(0x48e308)) {
        let coordX = moveX;
        if (coordX > ro_i32(0x48e2fc) && coordX < ro_i32(0x48e304)) {
          this.hoveredButton = 0;
        }
        coordX = moveX;
        if (coordX > ro_i32(0x48e30c) && coordX < ro_i32(0x48e314)) {
          this.hoveredButton = 1;
        }
      }
      const hover = this.hoveredButton;
      if ((hover | 0) > -1 && hover !== oldHover) {
        return G.data_477994.playSound(9, 0);
      }
      return hover;
    }

    // Original: sub_45dc74 at 0x45dc74
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface() {
      const surf = this.surface;
      // no NULL check
      const hr = surf.restore();
      if (hr === 0) {
        this.loadSurface();
      }
      return hr;
    }
}

