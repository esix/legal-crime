// Money-transfer window: an amount slider and up to 18 recipient check boxes (other living players) in three
// columns, with OK and Cancel buttons. Drawn from Pics\MoneyWin.bmp.
// Original: size 0xbc, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { int16, localRef, uge, uint16, ult } from "../runtime/mem.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CDib, CGiveMoneyCommand, CMoneyRecipient } from "./classes.ts";
import { drawShadowedTextAligned, formatNumberWithSpaces } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { CWorld } from "./classes.ts";
import type { IDirectDraw } from "../host/comtypes.ts";

export class CMoneyWindow {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4629a6 at 0x4629a6
    /** Constructor: sets up the amount slider and the recipient list from other players; returns this. */
    initMoneyWin(world: CWorld): any {
      this.amountSlider.initScrollBar();                       // CScrollBar ctor
      this.recipientItems.initList();                      // CList init
      const localPlayer = world.getLocalPlayer();
      this.surface = 0;
      this.hoveredButton = 0;
      this.world = world;
      const slider = this.amountSlider;
      slider.setMaxValue(0x13);
      slider.setValue(G.data_477994.getConfig().getSoundVolume());
      slider.setBarRect(0x130, 0x182, 0x1f0, 0x196, 0);
      slider.setThumbSrcRect(0xf0, 0x12c, 0x104, 0x140);
      slider.setDecButtonSrcRects(0xc8, 0x12c, 0xdc, 0x140, 0x14);
      slider.setIncButtonSrcRects(0x104, 0x12c, 0x118, 0x140, 0x14);
      slider.setValue(0);
      const playerList = this.world.getCategoryList(2);
      let player = playerList.seek(4, 0);
      if (player === 0) {
        return this;
      }
      const items = this.recipientItems;
      do {
        if (player !== localPlayer && player.isAlive() !== 0) {
          let item = new CMoneyRecipient().initMoneyRecipient(player);
          if (item !== 0) {
            if (uint16(items.insertItem(8, item)) !== 1) {
              if (item !== 0) {
                item.destroy(1);
              }
              return this;
            }
          }
        }
        player = playerList.seek(5, 0);
      } while (player !== 0);
      return this;
    }

    // Original: sub_462b30 at 0x462b30
    // Non-virtual destructor. Returns the slider destructor's result.
    /** Releases the surface, destroys the recipient list and the amount slider. */
    destroyMoneyWin() {
      const surf = this.surface;
      if (surf !== 0) {
        surf.release();
        this.surface = 0;
      }
      this.recipientItems.destroyList();                         // CList dtor
      return this.amountSlider.destructSlider();                   // CScrollBar dtor
    }

    // Original: sub_462b60 at 0x462b60
    // The argument is never read.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_462b86 at 0x462b86
    // The colour key is taken from pixel (0x16f, 0x138).
    /** Loads Pics\MoneyWin.bmp, sets its colour key and gives it to the slider; returns 1 or 0. */
    loadSurface() {
      const dib = new CDib();                 // stack-local CDib
      dib.initDib();                                  // CDib ctor
      // "Pics\MoneyWin.bmp"
      const loadedSurf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x491330, 0, 0);
      this.surface = loadedSurf;
      if (loadedSurf === 0) {
        // "Couldn't load surface"
        appendErrorLog(0x491342, 0);
        dib.destructDib();                                // CDib dtor
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0x16f, 0x138);
      ddSetColorKey(this.surface, colorKey);
      this.amountSlider.setSourceSurface(this.surface);
      dib.destructDib();                                  // CDib dtor
      return 1;
    }

    // Original: sub_462c13 at 0x462c13
    // Names and the amount are drawn through the back buffer's DC.
    /** Draws the window, hovered button, slider, recipient check boxes, names and amount. */
    drawWindow() {
      const backBuffer = G.data_477994.getBackBuffer();
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x190;
      srcRect.field_0xc = 0x12c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;
      }
      let item;
      for (;;) {
        item = backBuffer.bltFast(0xc8, 0x96, this.surface, srcRect, 0);
        if (item === 0) break;
        if ((item | 0) === (0x887601c2 | 0)) {
          item = restoreAppSurfaces();
          if (item !== 0) break;
        }
        if ((item | 0) !== (0x8876021c | 0)) break;
      }
      const hovered = this.hoveredButton;
      if (hovered === 1) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x12c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x145;
        // BltFast; result unused
        backBuffer.bltFast(0xfa, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 2) {
        srcRect.field_0x0 = 0x64;
        srcRect.field_0x4 = 0x12c;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x145;
        // BltFast; result unused
        backBuffer.bltFast(0x1c2, 0x1a2, this.surface, srcRect, 0x10);
      }
      this.amountSlider.draw();
      srcRect.field_0x0 = 0x138;
      srcRect.field_0x4 = 0x12c;
      srcRect.field_0x8 = 0x151;
      srcRect.field_0xc = 0x145;
      const checkRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct; fully written before use
      checkRect.field_0x0 = 0x12c;
      checkRect.field_0x4 = 0x12c;
      checkRect.field_0x8 = 0x138;
      checkRect.field_0xc = 0x13e;
      let count = 0;
      const boxList = this.recipientItems;
      item = boxList.navigate(4);
      if (item !== 0) {
        let boxY = 0xbd;
        do {
          // BltFast; result unused
          backBuffer.bltFast(0xda, (boxY + -3) | 0, this.surface, srcRect, 0x11);
          if (item.isRecipientChecked() !== 0) {
            // BltFast; result unused
            backBuffer.bltFast(0xe0, boxY, this.surface, checkRect, 0x11);
          }
          item = boxList.navigate(5);
          boxY = (boxY + 0x1e) | 0;
          if (uge(boxY, 0x171)) break;
        } while (item !== 0);
        count = ((boxY + -0xbd) / 0x1e) | 0;
      }
      if (count < 0xc && item !== 0) {
        const boxList2 = this.recipientItems;
        let boxY2 = (Math.imul(count, 0x1e) + 0xbd) | 0;
        do {
          // BltFast; result unused
          backBuffer.bltFast(0x152, (boxY2 + -0xb7) | 0, this.surface, srcRect, 0x11);
          if (item.isRecipientChecked() !== 0) {
            // BltFast; result unused
            backBuffer.bltFast(0x158, boxY2, this.surface, checkRect, 0x11);
          }
          item = boxList2.navigate(5);
          boxY2 = (boxY2 + 0x1e) | 0;
          count = (count + 1) | 0;
          if (count >= 0xc) break;
        } while (item !== 0);
      }
      if (count < 0x12 && item !== 0) {
        const boxList3 = this.recipientItems;
        let boxY3 = (Math.imul(count, 0x1e) + 0xbd) | 0;
        do {
          // BltFast; result unused
          backBuffer.bltFast(0x1ca, (boxY3 + -0x16b) | 0, this.surface, srcRect, 0x11);
          if (item.isRecipientChecked() !== 0) {
            // BltFast; result unused
            backBuffer.bltFast(0x1d0, boxY3, this.surface, checkRect, 0x11);
          }
          item = boxList3.navigate(5);
          boxY3 = (boxY3 + 0x1e) | 0;
          count = (count + 1) | 0;
          if (count >= 0x12) break;
        } while (item !== 0);
      }
      const hdc = localRef(0);                         // HDC out-param; only read after GetDC returned 0 (DD_OK), which writes it
      const dcResult = backBuffer.getDC(hdc);
      if (dcResult !== 0) {
        return dcResult;
      }
      count = 0;
      const nameList = this.recipientItems;
      item = nameList.navigate(4);
      if (item !== 0) {
        let nameY = 0xc1;
        do {
          const playerName = item.getPlayerName();
          if (playerName !== 0) {
            drawShadowedTextAligned(hdc.get(), playerName, 0xf8, nameY, 0x5a, 3, 2);
          }
          item = nameList.navigate(5);
          nameY = (nameY + 0x1e) | 0;
          if (uge(nameY, 0x175)) break;
        } while (item !== 0);
        count = ((nameY + -0xc1) / 0x1e) | 0;
      }
      if (count < 0xc && item !== 0) {
        const nameList2 = this.recipientItems;
        let nameY2 = (Math.imul(count, 0x1e) + 0xd) | 0;
        do {
          const playerName = item.getPlayerName();
          if (playerName !== 0) {
            drawShadowedTextAligned(hdc.get(), playerName, 0x170, nameY2, 0x5a, 3, 2);
          }
          item = nameList2.navigate(5);
          nameY2 = (nameY2 + 0x1e) | 0;
          if (nameY2 >= 0x175) break;
        } while (item !== 0);
        count = ((nameY2 + -0xd) / 0x1e) | 0;
      }
      if (count < 0x12 && item !== 0) {
        const nameList3 = this.recipientItems;
        let nameY3 = (Math.imul(count, 0x1e) + -0xa7) | 0;
        do {
          const playerName = item.getPlayerName();
          if (playerName !== 0) {
            drawShadowedTextAligned(hdc.get(), playerName, 0x1e8, nameY3, 0x5a, 3, 2);
          }
          item = nameList3.navigate(5);
          nameY3 = (nameY3 + 0x1e) | 0;
          if (nameY3 >= 0x175) break;
        } while (item !== 0);
      }
      const amountText = formatNumberWithSpaces((Math.imul(this.amountSlider.getValue(), 0xc350) + 0xc350) | 0);
      drawShadowedTextAligned(hdc.get(), amountText, 0x1f5, 0x182, 0x50, 3, 2);
      return backBuffer.releaseDC(hdc.get());
    }

    // Original: sub_4630a8 at 0x4630a8
    // x and y are compared as unsigned 16-bit values. Returns 1 (OK button: sends a transfer command per checked
    // recipient), 2 (Cancel button), else 0 (toggles a recipient check box when one was hit).
    /** OK sends transfers to checked recipients (1), Cancel returns 2, else toggles a check box (0). */
    handleMouseDown(x_: number, y: number) {
      let my = uint16(y);
      if (this.amountSlider.handleMouseDown(uint16(x_), my) !== 0) {
        return 0;
      }
      const x = uint16(x_);                                // compared unsigned
      // OK button
      if (x > 0xfa && x < 0x15e && my > 0x1a2 && my < 0x1bb) {
        const okList = this.recipientItems;
        let recipItem = okList.navigate(4);
        if (recipItem !== 0) {
          do {
            if (recipItem.isRecipientChecked() !== 0) {
              let esi = new CGiveMoneyCommand();
              const amount = (Math.imul(this.amountSlider.getValue(), 0xc350) + 0xc350) | 0;
              const recipient = recipItem.getRecipientPlayer();
              esi = esi.initGiveMoneyCommand(this.world, recipient, amount);
              this.world.issueCommand(esi);
            }
            recipItem = okList.navigate(5);
          } while (recipItem !== 0);
        }
        G.data_477994.playSound(0, 0);
        return 1;
      }
      // Cancel button
      if (x > 0x1c2 && x < 0x226 && my > 0x1a2 && my < 0x1bb) {
        G.data_477994.playSound(0, 0);
        return 2;
      }
      let recipItem;                                            // used by the common tail below
      let found = false;                                  // control-flow flag: a column-2 hit goes to the common tail
      if (x > 0xdc && x < 0xf6) {
        let esi = 0;
        const col1List = this.recipientItems;
        let edi = 0xd5;
        do {
          if ((edi - 0x18) < my && my < edi && int16(col1List.getCount()) > esi) {
            edi = 0;
            const col1Scan = this.recipientItems;
            recipItem = col1Scan.navigate(4);
            if (recipItem !== 0 && esi !== 0) {
              do {
                edi = (edi + 1) | 0;
                recipItem = col1Scan.navigate(5);
                if (recipItem === 0) break;
              } while (edi < esi);
            }
            if (recipItem === 0) {
              return 0;
            }
            if (recipItem.isRecipientChecked() !== 0) {
              recipItem.setRecipientChecked(0);
              return 0;
            }
            recipItem.setRecipientChecked(1);
            return 0;
          }
          edi = (edi + 0x1e) | 0;
          esi = (esi + 1) | 0;
        } while (ult(esi, 6));
      }
      if (x > 0x154 && x < 0x164) {
        const col2List = this.recipientItems;
        let row2 = 6;
        let esi = 0xd5;
        do {
          if ((esi - 0x18) < my && my < esi && int16(col2List.getCount()) > row2) {
            esi = (row2 + -6) | 0;
            let edi = 0;
            const col2Scan = this.recipientItems;
            recipItem = col2Scan.navigate(4);
            while (recipItem !== 0 && ((esi + 6) | 0) > edi) {
              recipItem = col2Scan.navigate(5);
              edi = (edi + 1) | 0;
            }
            found = true;
            break;
          }
          row2 = (row2 + 1) | 0;
          esi = (esi + 0x1e) | 0;
        } while (ult(row2, 0xc));
      }
      if (!found) {
        if (x <= 0x1cc) {
          return 0;
        }
        if (x >= 0x1dc) {
          return 0;
        }
        const col3List = this.recipientItems;
        let row3 = 0xc;
        let esi = 0xd5;
        for (;;) {
          if ((esi - 0x18) < my && my < esi && int16(col3List.getCount()) > row3) {
            esi = (row3 + -0xc) | 0;
            let edi = 0;
            const col3Scan = this.recipientItems;
            recipItem = col3Scan.navigate(4);
            while (recipItem !== 0 && ((esi + 0xc) | 0) > edi) {
              recipItem = col3Scan.navigate(5);
              edi = (edi + 1) | 0;
            }
            break;                                        // to the common tail
          }
          row3 = (row3 + 1) | 0;
          esi = (esi + 0x1e) | 0;
          if (uge(row3, 0x12)) {
            return 0;
          }
        }
      }
      if (recipItem === 0) {
        return 0;
      }
      if (recipItem.isRecipientChecked() === 0) {
        recipItem.setRecipientChecked(1);
        return 0;
      }
      recipItem.setRecipientChecked(0);
      return 0;
    }

    // Original: sub_463426 at 0x463426
    /** Forwards the release to the amount slider (drag with release flag); returns its result. */
    handleMouseUp(x: number, y: number) {
      return this.amountSlider.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_463450 at 0x463450
    // hoveredButton: 0 none, 1 OK, 2 Cancel. Returns the new hoveredButton, or playSound's result when it was called.
    /** Drags the slider and updates the hovered button, playing a sound on a new hover. */
    handleMouseMove(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      const prevHovered = this.hoveredButton;
      this.amountSlider.dragThumb(mx, my, 0);
      this.hoveredButton = 0;
      if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
        this.hoveredButton = 1;
      }
      if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
        this.hoveredButton = 2;
      }
      let res = this.hoveredButton;
      if (res > 0 && res !== prevHovered) {
        res = G.data_477994.playSound(9, 0);
      }
      return res;
    }

    // Original: sub_4634f3 at 0x4634f3
    // Returns the Restore result.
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

