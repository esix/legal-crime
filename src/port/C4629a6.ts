// C4629a6 "CMoneyWin" — no vtable, no base, size 0xbc (UIObjectsSmall.md §1).
// Money-transfer window: loads Pics\MoneyWin.bmp, holds a CTextWidget2 amount slider at +0xc and a CList of
// recipient entries (CRefItem_491358) at +0xac.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { lo16s, lo16u, localRef, uge, ult } from "../runtime/mem.js";
import { CCommand_Id41, CDib, CRefItem_491358 } from "./classes.ts";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { formatNumberWithSpaces } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C4629a6 has no vtable; its member functions are methods of this class (create one with new C4629a6()).
export class C4629a6 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_4629a6 at 0x4629a6
    // ctor. __thiscall (ecx = this, spilled [ebp-0x10] @0x4629af), one stack slot s0 = CWorld* (ret 4 @0x462b0f/0x462b2b).
    // Returns this.
    /** Constructor: sets up the amount slider and the recipient list from other players; returns this. */
    initMoneyWin(world: any): any {
      this.amountSlider.initTextWidget2();                       // CTextWidget2 ctor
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
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // pushed at 0x462a90/0x462a92).
      const playerList = this.world.getCategoryList(2);
      let player: any = playerList.seek(4, 0);
      if (player === 0) {
        return this;
      }
      const items = this.recipientItems;
      do {
        if (player !== localPlayer && player.isAlive() !== 0) {
          let item: any = new CRefItem_491358().initRefItem491358(player);
          if (item !== 0) {
            if (lo16u(items.insertItem(8, item)) !== 1) {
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
    // Cleanup (non-virtual dtor). __thiscall (ecx = this), plain ret (0x462b5d). Returns sub_406a34's eax.
    /** Releases the surface, destroys the recipient list and the amount slider. */
    destroyMoneyWin(): any {
      const surf = this.surface;
      if (surf !== 0) {
        surf.release();
        this.surface = 0;
      }
      this.recipientItems.destroyList();                         // CList dtor
      return this.amountSlider.destructSlider();                   // CTextWidget2 dtor
    }

    // Original: sub_462b60 at 0x462b60
    // __thiscall (ecx = this, spilled [ebp-0x4] @0x462b64), one stack slot s0 that is never read (ret 4 @0x462b83).
    // Returns 1 if sub_462b86 succeeded, else 0.
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(unused1: any): any {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurface();
      // inc eax → (eax unsigned< 1) ? 0 : 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_462b86 at 0x462b86
    // Load surface. __thiscall (ecx = this), plain ret (0x462bd7/0x462c12). Loads Pics\MoneyWin.bmp into +0x0, sets its
    // colour key from pixel (0x16f, 0x138) and hands it to the slider (sub_406f74). Returns 1, or 0 on failure.
    /** Loads Pics\MoneyWin.bmp, sets its colour key and gives it to the slider; returns 1 or 0. */
    loadSurface(): any {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // CDib ctor
      // "Pics\MoneyWin.bmp", _globals.md
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10.
      // 4 slots pushed (_abi.json sub_407830 params s0..s3, §7a).
      const loadedSurf = ddLoadBitmap(G.data_477994.getDirectDraw(), 0x491330, 0, 0);
      this.surface = loadedSurf;
      if (loadedSurf === 0) {
        // "Couldn't load surface"
        appendErrorLog(0x491342, 0);
        dib.destructDib();                                // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      const colorKey = getSurfacePixel(this.surface, 0x16f, 0x138);
      ddSetColorKey(this.surface, colorKey);
      this.amountSlider.setSourceSurface(this.surface);
      dib.destructDib();                                  // CDib dtor
      // pops the sub_407ce7 arguments
      return 1;
    }

    // Original: sub_462c13 at 0x462c13
    // Draw. __thiscall (ecx = this, held in edi @0x462c1c), plain ret (0x462fba).
    // Blits the window, the hovered button, the slider and up to 3 columns of recipient check boxes, then draws the
    // recipient names and the formatted amount through the surface DC.
    /** Draws the window, hovered button, slider, recipient check boxes, names and amount. */
    drawWindow(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x60] RECT: +0x0 [ebp-0x60], +0x4 [ebp-0x5c], +0x8 [ebp-0x58], +0xc [ebp-0x54]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x190;
      srcRect.field_0xc = 0x12c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;                                       // still in eax
      }
      let item: any;
      for (;;) {
        item = backBuffer.bltFast(0xc8, 0x96, this.surface, srcRect, 0);
        if (item === 0) break;
        if ((item | 0) === (0x887601c2 | 0)) {
          item = restoreAppSurfaces();
          if (item !== 0) break;                           // else fall to 0x462c8a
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
      // slider draw, slot 0
      this.amountSlider.draw();
      srcRect.field_0x0 = 0x138;
      srcRect.field_0x4 = 0x12c;
      srcRect.field_0x8 = 0x151;
      srcRect.field_0xc = 0x145;
      // [ebp-0x50] RECT: +0x0 [ebp-0x50], +0x4 [ebp-0x4c], +0x8 [ebp-0x48], +0xc [ebp-0x44]
      const checkRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct; fully written before use
      checkRect.field_0x0 = 0x12c;
      checkRect.field_0x4 = 0x12c;
      checkRect.field_0x8 = 0x138;
      checkRect.field_0xc = 0x13e;
      let count: any = 0;
      const boxList = this.recipientItems;
      item = boxList.navigate(4);
      if (item !== 0) {
        let boxY: any = 0xbd;
        do {
          // BltFast; result unused
          backBuffer.bltFast(0xda, (boxY + -0x3) | 0, this.surface, srcRect, 0x11);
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
        let boxY2: any = (Math.imul(count, 0x1e) + 0xbd) | 0;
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
        let boxY3: any = (Math.imul(count, 0x1e) + 0xbd) | 0;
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
      const hdc = localRef(0);                         // [ebp-0x40] HDC out-param; only read after GetDC returned 0 (DD_OK), which writes it
      const dcResult = backBuffer.getDC(hdc);
      if (dcResult !== 0) {
        return dcResult;
      }
      count = 0;
      const nameList = this.recipientItems;
      item = nameList.navigate(4);
      if (item !== 0) {
        let nameY: any = 0xc1;
        do {
          const playerName = item.getPlayerName();
          if (playerName !== 0) {
            // not read by the callee, _abi.json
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
        let nameY2: any = (Math.imul(count, 0x1e) + 0xd) | 0;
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
        let nameY3: any = (Math.imul(count, 0x1e) + -0xa7) | 0;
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
      // arguments of the sub_41a648 call below
      const amountText = formatNumberWithSpaces((Math.imul(this.amountSlider.getValue(), 0xc350) + 0xc350) | 0);
      drawShadowedTextAligned(hdc.get(), amountText, 0x1f5, 0x182, 0x50, 3, 2);
      return backBuffer.releaseDC(hdc.get());
    }

    // Original: sub_4630a8 at 0x4630a8
    // Click. __thiscall (ecx = this, spilled [ebp-0x40] @0x4630b1), two stack slots s0 = x, s1 = y (each read as a word;
    // unsigned 16-bit compares; ret 8). Returns 1 (OK button: sends a transfer command per checked recipient),
    // 2 (Cancel button), else 0 (toggles a recipient check box when one was hit).
    /** OK sends transfers to checked recipients (1), Cancel returns 2, else toggles a check box (0). */
    handleMouseDown(x_: any, y: any): any {
      let my: any = lo16u(y);
      if (this.amountSlider.handleMouseDown(lo16u(x_), my) !== 0) {
        return 0;
      }
      const x = lo16u(x_);                                // word [ebp+0x8], compared unsigned (jbe/jae)
      // x > 0xfa && x < 0x15e && bx > 0x1a2 && bx < 0x1bb → 0x4631ba
      if (x > 0xfa && x < 0x15e && my > 0x1a2 && my < 0x1bb) {
        const okList = this.recipientItems;
        let recipItem: any = okList.navigate(4);
        if (recipItem !== 0) {
          // address of the world pointer field, dereferenced at 0x4632b0
          do {
            if (recipItem.isRecipientChecked() !== 0) {
              let esi: any = new CCommand_Id41();
              const amount = (Math.imul(this.amountSlider.getValue(), 0xc350) + 0xc350) | 0;
              const recipient = recipItem.getRecipientPlayer();
              esi = esi.initCommandId41(this.world, recipient, amount);
              this.world.issueCommand(esi);
            }
            recipItem = okList.navigate(5);
          } while (recipItem !== 0);
        }
        G.data_477994.playSound(0, 0);
        return 1;
      }
      // x > 0x1c2 && x < 0x226 && bx > 0x1a2 && bx < 0x1bb → 0x4631f4
      if (x > 0x1c2 && x < 0x226 && my > 0x1a2 && my < 0x1bb) {
        G.data_477994.playSound(0, 0);
        return 2;
      }
      let recipItem: any;                                            // the item pointer (ebx); 0x4633ec..0x46340c common tail uses it
      let found: any = false;                                  // control-flow flag: a column hit reached the 0x4633ec / 0x463193 tail
      if (x > 0xdc && x < 0xf6) {
        let esi: any = 0;
        const col1List = this.recipientItems;
        let edi: any = 0xd5;
        do {
          if ((edi - 0x18) < my && my < edi && lo16s(col1List.getCount()) > esi) {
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
              return 0;                                   // jmp 0x4631af → xor eax, eax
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
        let row2: any = 6;
        let esi: any = 0xd5;
        do {
          if ((esi - 0x18) < my && my < esi && lo16s(col2List.getCount()) > row2) {
            esi = (row2 + -0x6) | 0;
            let edi: any = 0;
            const col2Scan = this.recipientItems;
            recipItem = col2Scan.navigate(4);
            // while (ebx && esi + 6 > edi) { ebx = sub_41f3c2(var_30, 5); edi++ } (0x463235..0x463242)
            while (recipItem !== 0 && ((esi + 0x6) | 0) > edi) {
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
        // if (ax <= 0x1cc || ax >= 0x1dc) return 0 (unsigned)
        if (x <= 0x1cc) {
          return 0;
        }
        if (x >= 0x1dc) {
          return 0;
        }
        const col3List = this.recipientItems;
        let row3: any = 0xc;
        let esi: any = 0xd5;
        for (;;) {
          if ((esi - 0x18) < my && my < esi && lo16s(col3List.getCount()) > row3) {
            esi = (row3 + -0xc) | 0;
            let edi: any = 0;
            const col3Scan = this.recipientItems;
            recipItem = col3Scan.navigate(4);
            // while (ebx && esi + 0xc > edi) { ebx = sub_41f3c2(var_24, 5); edi++ } (0x463247..0x463254)
            while (recipItem !== 0 && ((esi + 0xc) | 0) > edi) {
              recipItem = col3Scan.navigate(5);
              edi = (edi + 1) | 0;
            }
            break;                                        // fall through to 0x4633ec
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
      return 0;                                           // jmp 0x4631af → xor eax, eax
    }

    // Original: sub_463426 at 0x463426
    // __thiscall (ecx = this, spilled [ebp-0x4] @0x46342a), two stack slots s0 = x, s1 = y (each read as movzx word;
    // ret 8 @0x463447). Forwards to the slider (sub_406c00 with flag 1); returns its eax.
    /** Forwards the release to the amount slider (drag with release flag); returns its result. */
    handleMouseUp(x: any, y: any): any {
      return this.amountSlider.dragThumb(lo16u(x), lo16u(y), 1);
    }

    // Original: sub_463450 at 0x463450
    // Mouse move. __thiscall (ecx = this, held in ebx @0x463459), two stack slots s0 = x, s1 = y (each read as a word;
    // unsigned 16-bit compares; ret 8 @0x4634f0). Updates the hovered button (+0x4: 0 none, 1, 2) and plays sound 9 when
    // a button becomes hovered. Returns eax: the new +0x4 value, or sub_41d670's eax when it was called.
    /** Drags the slider and updates the hovered button, playing a sound on a new hover. */
    handleMouseMove(x: any, y: any): any {
      const mx = lo16u(x);
      const my = lo16u(y);
      const prevHovered = this.hoveredButton;
      this.amountSlider.dragThumb(mx, my, 0);
      this.hoveredButton = 0;
      // si > 0xfa && si < 0x15e && di > 0x1a2 && di < 0x1bb (unsigned jbe/jae)
      if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
        this.hoveredButton = 1;
      }
      // si > 0x1c2 && si < 0x226 && di > 0x1a2 && di < 0x1bb (unsigned jbe/jae)
      if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
        this.hoveredButton = 2;
      }
      let res: any = this.hoveredButton;
      if (res > 0 && res !== prevHovered) {
        res = G.data_477994.playSound(9, 0);
      }
      return res;
    }

    // Original: sub_4634f3 at 0x4634f3
    // Restore surfaces. __thiscall (ecx = this, held in ebx @0x4634f8), plain ret (0x463514). Calls Restore on the
    // surface; if it succeeds (0) reloads the bitmap (sub_462b86). Returns the Restore result.
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const surf = this.surface;
      const hr = surf.restore();
      if (hr === 0) {
        this.loadSurface();
      }
      return hr;
    }
}

