// CMessageSendWindow "CMessSend" — no vtable, size 0x20 (UIObjectsSmall.md §8; _layouts.json "CMessageSendWindow").
// Fields: +0x0 ptr surface (Pics\MessSend.bmp), +0x4 int32 hovered button, +0x8 ptr CWorld, +0xc ptr dragged item
// (CMessageSendIcon, ctor sub_45d0b0), +0x10 embedded CList (nested object, §4).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`, as in CRankWindow.js.
// Read-only image data used here (_globals.json "mutable": false): button boxes 0x48e2fc..0x48e314, the 16-byte-stride
// slot table 0x48e31c/0x48e320 (indexed by the player's slot +0xe4 value), the drop-zone bounds 0x48e324..0x48e354,
// strings 0x48e35c "Pics\MessSend.bmp" and 0x48e36e "Couldn't load Pics\MessSend.bmp" (_globals.md l.2004-2005).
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
    // ctor. __thiscall: ecx = this (spilled [ebp-0x1c] @0x45d14f), one stack slot s0 = CWorld* (ret 4 @0x45d224).
    // For every player of CWorld list 2 except the local one (sub_43c184) whose slot +0x54 is nonzero, creates a
    // CMessageSendIcon (new 0x18 + sub_45d0b0), inserts it into the CList at +0x10 (sub_41f3e0 mode 8) and positions it
    // (sub_45dcd0) from the per-slot table 0x48e31c/0x48e320 and a per-slot running counter (local int32[4]).
    // Returns this.
    /** Constructor: builds a draggable icon per other living player, placed by its message zone. */
    initMessSend(world: CWorld): any {
      this.playerItems.initList();                      // CList ctor
      this.surface = 0;
      this.hoveredButton = -1;
      this.world = world;
      this.draggedItem = 0;
      const localPlayer = this.world.getLocalPlayer();
      // Local int32 array at [ebp-0x14..ebp-0x5]: var_14[k] = dword [ebp-0x14 + 4*k], k = 0..3.
      // Int32Array stores truncate to int32 like the dword stores.
      const zoneCounters = new Int32Array(4);
      let k = 0;
      do {
        zoneCounters[k] = 0;
        k = k + 1;
      } while (k < 4);
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // _abi.md §8 proven: sub_45d146 0x45d1a9).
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
                // The slot +0xe4 value is always 0..3: ebx comes from world list 2, filled only by sub_43ae61(.., 2) at
                // 0x430994 in sub_430980 (CPlayer slot +0x24, also called from the derived players at 0x43847f / 0x46248b,
                // `this` = the player), and players' slot +0xe4 is sub_432d80 = word +0x1d0, written only by the
                // ctor (0x43070e, 0) and the slot +0xe8 setter sub_432da0. The vt+0xe8 calls on players pass 2/3/0/1
                // (0x45d7ce/0x45d7e5/0x45d81f/0x45d836 in sub_45d686); the other vt+0xe8 sites (0x423559, 0x42ab51..0x42abc9,
                // 0x42b794, 0x4393d7) call it on `this` inside map-object methods.
                let t = zoneCounters[group];
                // sar eax → signed t / 2 (truncating)
                // idiv ecx → edx = signed remainder
                let pos = Math.imul(((t - (t >> 31)) >> 1) % 6, 0x32);
                // register save; popped @0x45d255
                group = int16(otherPlayer.getMessageGroup());
                const var_y = (pos + ro_i32(0x48e320 + (group << 4))) | 0;
                // s1 of sub_45dcd0 @0x45d295
                group = int16(otherPlayer.getMessageGroup());
                t = zoneCounters[group];                          // index 0..3, see above
                const sgn = t >> 31;
                pos = (sgn + ((t ^ sgn) & 1)) * 0x49;
                // register save; popped @0x45d288
                group = int16(otherPlayer.getMessageGroup());
                pos = (((pos + ro_i32(0x48e31c + (group << 4))) | 0) + 0x16) | 0;
                item.setIconPosition(pos, var_y);
                group = int16(otherPlayer.getMessageGroup());
                const nextCount = ((zoneCounters[group] + 1) | 0) % 12;
                // register save; popped @0x45d2be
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
    // Cleanup. __thiscall: ecx = this (@0x45d2cf), plain `ret` (0x45d304). Deletes every list item, releases the
    // surface, then destroys the CList (sub_41f2c7).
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
      this.playerItems.destroyList();                         // CList dtor
      return;
      // eax not set: original returns caller's stale eax (_abi.json sub_45d2c8 returns "none")
    }

    // Original: sub_45d330 at 0x45d330
    // __thiscall: ecx = this (spilled @0x45d334), one stack slot s0 (ret 4 @0x45d353), never read.
    // The `push eax` @0x45d333 only reserves the local [ebp-0x4]; eax is not a param.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45d356 at 0x45d356
    // __thiscall: ecx = this (@0x45d35d), plain `ret` (0x45d3a7/0x45d3d8). Loads Pics\MessSend.bmp into +0x0 and
    // sets its colour key from pixel (0xea, 0x1a4). Returns 1, or 0 if the surface could not be loaded.
    /** Loads Pics\MessSend.bmp and sets its colour key; returns 1, or 0 on failure. */
    loadSurface() {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // CDib ctor
      // "Pics\MessSend.bmp", _globals.md l.2004
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (_abi.json params s0..s3; _abi.md §8 proven: sub_45d356 0x45d37c). All pushed
      // values are passed literally.
      const surf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x48e35c, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\MessSend.bmp", _globals.md l.2005
        appendErrorLog(0x48e36e, 0);
        dib.destructDib();                                // CDib dtor
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0xea, 0x1a4);
      ddSetColorKey(this.surface, colorKey);
      dib.destructDib();                                  // CDib dtor
      return 1;
    }

    // Original: sub_45d3e0 at 0x45d3e0
    // Draw. __thiscall: ecx = this (@0x45d3e9), plain `ret` (0x45d53f). Returns the final eax (see return sites).
    // Pass A drops list items whose sub_45d0e6 is 0; pass B blits each item's icon (the dragged one, +0xc, with the
    // alternate source rect); pass C draws each item's text (sub_41a648) inside GetDC/ReleaseDC.
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow() {
      let obj: any = this;
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x30] RECT: +0x0 left [ebp-0x30], +0x4 top [ebp-0x2c], +0x8 right [ebp-0x28], +0xc bottom [ebp-0x24]
      // Stack-local Win32 RECT, passed by reference to BltFast.
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x258;
      srcRect.field_0xc = 0x190;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (obj.surface === 0) {
        return backBuffer;                                       // eax still = sub_41ab62 result
      }
      let value;
      for (;;) {
        value = backBuffer.bltFast(0x64, 0x64, obj.surface, srcRect, 0);
        if (value === 0) break;
        if ((value | 0) === (0x887601c2 | 0)) {
          value = restoreAppSurfaces();
          if (value !== 0) break;                           // else fall to 0x45d451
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
        // re-read as [[ebp-0x18]] = edi.draggedItem (+0xc) each pass
        do {
          if (obj.draggedItem === value) {
            srcRect.field_0x0 = 0xe6;
            srcRect.field_0x8 = 0x104;
            const y_1 = value.getIconY();
            const x_1 = value.getIconX();
            // BltFast; _abi.md §8 proven: sub_45d3e0 0x45d670
            backBuffer.bltFast(x_1, y_1, obj.field_0x0, srcRect, 0x11);
            srcRect.field_0x0 = 0xc8;
            srcRect.field_0x8 = 0xe6;
          } else {
            const y_2 = value.getIconY();
            const x_2 = value.getIconX();
            // BltFast; _abi.md §8 proven: sub_45d3e0 0x45d5ab
            backBuffer.bltFast(x_2, y_2, obj.surface, srcRect, 0x11);
          }
          value = iconList.navigate(5);
        } while (value !== 0);
      }
      const hdcRef = localRef(0);                         // [ebp-0x20] HDC out-param (written by GetDC before any read)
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
            // not a param per _abi.json
            // (ret 0x1c; _abi.md §8 proven: sub_45d3e0 0x45d5ff)
            drawShadowedTextAligned(hdcRef.get(), obj, nameX, nameY, 0x96, 0x65, 0);
          }
          value = nameList.navigate(5);
        } while (value !== 0);
      }
      return backBuffer.releaseDC(hdcRef.get());
    }

    // Original: sub_45d686 at 0x45d686
    // Mouse down. __thiscall: ecx = this (spilled [ebp-0x1c] @0x45d68f), two stack slots s0 = x, s1 = y (each read as a
    // word: di = [ebp+0x8], si = [ebp+0xc]; ret 8). Returns 2 (button 2 box), 1 (button 1 box: every list item's player
    // gets slot +0xe8 with its zone 0..3), or 0 (an item under the cursor becomes the dragged item +0xc, or none).
    /** OK stores each player's zone (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      let coord = clickY;
      let box1 = false;
      if (coord > ro_i32(0x48e300) && coord < ro_i32(0x48e308)) {
        coord = clickX;
        if (coord > ro_i32(0x48e2fc) && coord < ro_i32(0x48e304)) {
          box1 = true;                                    // → 0x45d70e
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
              // pops nothing; the 0 stays for slot +0xe8
              recipient = item.getDraggedRecipientPlayer();
              // _abi.md §8 proven: sub_45d686 0x45d81f
              recipient.setMessageGroup(0);
            } else if ((item.getIconX() | 0) < ro_i32(0x48e334)) {
              // ecx still = ebx: sub_45dd10 preserves ecx
              // the 1 stays for slot +0xe8
              recipient = item.getDraggedRecipientPlayer();
              // _abi.md §8 proven: sub_45d686 0x45d836
              recipient.setMessageGroup(1);
            } else if ((item.getIconX() | 0) < ro_i32(0x48e344)) {
              // ecx still = ebx, preserved by sub_45dd10; the 2 stays
              recipient = item.getDraggedRecipientPlayer();
              // _abi.md §8 proven: sub_45d686 0x45d7ce
              recipient.setMessageGroup(2);
            } else {
              // the 3 stays for slot +0xe8
              recipient = item.getDraggedRecipientPlayer();
              // _abi.md §8 proven: sub_45d686 0x45d7e5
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
    // Mouse up. __thiscall: ecx = this (@0x45d845), two stack slots s0 = x, s1 = y (each read as a word: dx = [ebp+0x8],
    // bx = [ebp+0xc]; ret 8). If an item is being dragged (+0xc), clamps (x-0xf, y-0xf) into the drop zone that x falls
    // in, moves the item there (sub_45dcd0) and clears +0xc.
    /** Drops the dragged icon clamped into the zone under x and clears the drag. */
    handleMouseUp(x: number, y: number) {
      let dropX = uint16(x);
      let dropY = uint16(y);
      if (this.draggedItem === 0) {
        return;
        // eax not set: original returns caller's stale eax (_abi.json sub_45d840 returns "none")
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
      // eax not set: original returns caller's stale eax (_abi.json sub_45d840 returns "none")
    }

    // Original: sub_45da20 at 0x45da20
    // Mouse move. __thiscall: ecx = this (@0x45da26), two stack slots s0 = x, s1 = y (each read as a word: dx = [ebp+0x8],
    // bx = [ebp+0xc]; ret 8). Dragging (+0xc set): clamps (x-0xf, y-0xf) into the zone of x and moves the item
    // (sub_45dcd0). Otherwise updates the hovered button +0x4 and plays sound 9 when it changes to a button.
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
    // Restore surfaces. __thiscall: ecx = this (@0x45dc79), plain `ret` (0x45dc95).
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

