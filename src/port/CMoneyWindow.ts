// Money-transfer window: an amount slider and up to 18 recipient check boxes (other living players) in three
// columns, with OK and Cancel buttons. Drawn from Pics\MoneyWin.bmp.
// Original: size 0xbc, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, uge, uint16, ult } from "../runtime/mem.ts";
import { CGiveMoneyCommand, CMoneyRecipient, Rect } from "./classes.ts";
import { LIST_INSERT, LIST_OP, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, FONT, drawShadowedTextAligned } from "./textStyle.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// The amount step of the slider: slider value v sends (v + 1) * MONEY_STEP.
const MONEY_STEP = 0xc350;
import type { CList, CScrollBar, CWorld } from "./classes.ts";

export class CMoneyWindow {
    // Fields in layout order (runtime/layouts.ts "CMoneyWindow").
    declare surface: Surface | 0;
    declare hoveredButton: number;                 // 0 none, 1 OK, 2 Cancel (unlike the other screens, which use -1 for none)
    declare world: CWorld;                         // set by the constructor
    declare amountSlider: CScrollBar;
    declare recipientItems: CList<CMoneyRecipient>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4629a6 at 0x4629a6
    /** Constructor: sets up the amount slider and the recipient list from other players; returns this. */
    initMoneyWin(world: CWorld): this {
      this.amountSlider.initScrollBar();
      this.recipientItems.initList();
      const localPlayer = world.getLocalPlayer();
      this.surface = 0;
      this.hoveredButton = 0;
      this.world = world;
      const slider = this.amountSlider;
      slider.setMaxValue(0x13);
      // (The original first sets the slider to the sound volume, then below to 0; only the 0 is ever seen.)
      slider.setValue(G.app.getConfig().getSoundVolume());
      slider.setBarRect(0x130, 0x182, 0x1f0, 0x196, 0);
      slider.setThumbSrcRect(0xf0, 0x12c, 0x104, 0x140);
      slider.setDecButtonSrcRects(0xc8, 0x12c, 0xdc, 0x140, 0x14);
      slider.setIncButtonSrcRects(0x104, 0x12c, 0x118, 0x140, 0x14);
      slider.setValue(0);
      const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
      let player = playerList.seek(LIST_OP.FIRST, 0);
      if (player === 0) {
        return this;
      }
      const items = this.recipientItems;
      do {
        if (player !== localPlayer && player.isAlive() !== 0) {
          let item = new CMoneyRecipient().initMoneyRecipient(player);
          if ((item as CMoneyRecipient | 0) !== 0) {
            if (uint16(items.insertItem(LIST_INSERT.BACK, item)) !== 1) {
              if ((item as CMoneyRecipient | 0) !== 0) {
                item.destroy(1);
              }
              return this;
            }
          }
        }
        player = playerList.seek(LIST_OP.NEXT, 0);
      } while (player !== 0);
      return this;
    }

    // Original: sub_462b30 at 0x462b30
    // Non-virtual destructor. Returns the slider destructor's result.
    /** Clears the surface field, destroys the recipient list and the amount slider. */
    destroyMoneyWin() {
      this.surface = 0;
      this.recipientItems.destroyList();                         // CList dtor
      return this.amountSlider.destructSlider();                   // CScrollBar dtor
    }

    // Original: sub_462b60 at 0x462b60
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow() {
      const loaded = this.loadSurface();
      return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_462b86 at 0x462b86
    /** Loads Pics\MoneyWin.bmp and gives it to the slider; returns 1 or 0. */
    loadSurface() {
      const loadedSurf = loadPictureSurface("Pics\\MoneyWin.bmp");
      this.surface = loadedSurf;
      if (loadedSurf === 0) {
        appendErrorLog("Couldn't load surface", 0);
        return 0;
      }
      this.amountSlider.setSourceSurface(this.surface);
      return 1;
    }

    // Original: sub_462c13 at 0x462c13
    // Returns the back buffer (0 when there is none, or the window has no surface) or 0 once drawn.
    /** Draws the window, hovered button, slider, recipient check boxes, names and amount. */
    drawWindow() {
      const backBuffer = G.app.getBackBuffer();
      const srcRect = new Rect();                          // stack-local SDK struct
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x190;
      srcRect.bottom = 0x12c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;
      }
      let item: CMoneyRecipient | 0;
      backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x96);
      const hovered = this.hoveredButton;
      if (hovered === 1) {
        srcRect.left = 0;
        srcRect.top = 0x12c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x145;
        backBuffer.drawSurface(this.surface, srcRect, 0xfa, 0x1a2);
      } else if (hovered === 2) {
        srcRect.left = 0x64;
        srcRect.top = 0x12c;
        srcRect.right = 0xc8;
        srcRect.bottom = 0x145;
        backBuffer.drawSurface(this.surface, srcRect, 0x1c2, 0x1a2);
      }
      this.amountSlider.draw();
      srcRect.left = 0x138;
      srcRect.top = 0x12c;
      srcRect.right = 0x151;
      srcRect.bottom = 0x145;
      const checkRect = new Rect();                          // stack-local SDK struct; fully written before use
      checkRect.left = 0x12c;
      checkRect.top = 0x12c;
      checkRect.right = 0x138;
      checkRect.bottom = 0x13e;
      let count = 0;
      const recipients = this.recipientItems;      // an embedded list, never reassigned
      item = recipients.moveFirst();
      if (item !== 0) {
        let boxY = 0xbd;
        do {
          backBuffer.drawSurface(this.surface, srcRect, 0xda, (boxY + -3) | 0);
          if (item.isRecipientChecked() !== 0) {
            backBuffer.drawSurface(this.surface, checkRect, 0xe0, boxY);
          }
          item = recipients.moveNext();
          boxY = (boxY + 0x1e) | 0;
          if (uge(boxY, 0x171)) break;
        } while (item !== 0);
        count = ((boxY + -0xbd) / 0x1e) | 0;
      }
      if (count < 0xc && item !== 0) {
        let boxY2 = (Math.imul(count, 0x1e) + 0xbd) | 0;
        do {
          backBuffer.drawSurface(this.surface, srcRect, 0x152, (boxY2 + -0xb7) | 0);
          if (item.isRecipientChecked() !== 0) {
            backBuffer.drawSurface(this.surface, checkRect, 0x158, boxY2);
          }
          item = recipients.moveNext();
          boxY2 = (boxY2 + 0x1e) | 0;
          count = (count + 1) | 0;
          if (count >= 0xc) break;
        } while (item !== 0);
      }
      if (count < 0x12 && item !== 0) {
        let boxY3 = (Math.imul(count, 0x1e) + 0xbd) | 0;
        do {
          backBuffer.drawSurface(this.surface, srcRect, 0x1ca, (boxY3 + -0x16b) | 0);
          if (item.isRecipientChecked() !== 0) {
            backBuffer.drawSurface(this.surface, checkRect, 0x1d0, boxY3);
          }
          item = recipients.moveNext();
          boxY3 = (boxY3 + 0x1e) | 0;
          count = (count + 1) | 0;
          if (count >= 0x12) break;
        } while (item !== 0);
      }
      count = 0;
      item = recipients.moveFirst();
      if (item !== 0) {
        let nameY = 0xc1;
        do {
          const playerName = item.getPlayerName();
          if ((playerName as string | 0) !== 0) {
            drawShadowedTextAligned(backBuffer, playerName, 0xf8, nameY, 0x5a, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
          }
          item = recipients.moveNext();
          nameY = (nameY + 0x1e) | 0;
          if (uge(nameY, 0x175)) break;
        } while (item !== 0);
        count = ((nameY + -0xc1) / 0x1e) | 0;
      }
      if (count < 0xc && item !== 0) {
        let nameY2 = (Math.imul(count, 0x1e) + 0xd) | 0;
        do {
          const playerName = item.getPlayerName();
          if ((playerName as string | 0) !== 0) {
            drawShadowedTextAligned(backBuffer, playerName, 0x170, nameY2, 0x5a, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
          }
          item = recipients.moveNext();
          nameY2 = (nameY2 + 0x1e) | 0;
          if (nameY2 >= 0x175) break;
        } while (item !== 0);
        count = ((nameY2 + -0xd) / 0x1e) | 0;
      }
      if (count < 0x12 && item !== 0) {
        let nameY3 = (Math.imul(count, 0x1e) + -0xa7) | 0;
        do {
          const playerName = item.getPlayerName();
          if ((playerName as string | 0) !== 0) {
            drawShadowedTextAligned(backBuffer, playerName, 0x1e8, nameY3, 0x5a, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
          }
          item = recipients.moveNext();
          nameY3 = (nameY3 + 0x1e) | 0;
          if (nameY3 >= 0x175) break;
        } while (item !== 0);
      }
      const amountText = formatNumberWithSpaces((Math.imul(this.amountSlider.getValue(), MONEY_STEP) + MONEY_STEP) | 0);
      drawShadowedTextAligned(backBuffer, amountText, 0x1f5, 0x182, 0x50, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      return 0;
    }

    // Original: sub_4630a8 at 0x4630a8
    // x and y are compared as unsigned 16-bit values. Returns 1 (OK button: sends a transfer command per checked
    // recipient), 2 (Cancel button), else 0 (toggles a recipient check box when one was hit).
    /** OK sends transfers to checked recipients (1), Cancel returns 2, else toggles a check box (0). */
    handleMouseDown(x_: number, y: number) {
      const my = uint16(y);
      if (this.amountSlider.handleMouseDown(uint16(x_), my) !== 0) {
        return 0;
      }
      const x = uint16(x_);                                // compared unsigned
      // OK button
      if (x > 0xfa && x < 0x15e && my > 0x1a2 && my < 0x1bb) {
        const okList = this.recipientItems;
        let recipItem = okList.moveFirst();
        if (recipItem !== 0) {
          do {
            if (recipItem.isRecipientChecked() !== 0) {
              let command = new CGiveMoneyCommand();
              const amount = (Math.imul(this.amountSlider.getValue(), MONEY_STEP) + MONEY_STEP) | 0;
              const recipient = recipItem.getRecipientPlayer();
              command = command.initGiveMoneyCommand(this.world, recipient, amount);
              this.world.issueCommand(command);
            }
            recipItem = okList.moveNext();
          } while (recipItem !== 0);
        }
        G.app.playSound(SOUND.CLICK, 0);
        return 1;
      }
      // Cancel button
      if (x > 0x1c2 && x < 0x226 && my > 0x1a2 && my < 0x1bb) {
        G.app.playSound(SOUND.CLICK, 0);
        return 2;
      }
      let recipItem!: CMoneyRecipient | 0;                      // used by the common tail below; set on every path to it
      let found = false;                                  // control-flow flag: a column-2 hit goes to the common tail
      if (x > 0xdc && x < 0xf6) {
        let row1 = 0;
        const col1List = this.recipientItems;
        let rowBottom = 0xd5;
        do {
          if ((rowBottom - 0x18) < my && my < rowBottom && int16(col1List.getCount()) > row1) {
            let skipped = 0;
            const col1Scan = this.recipientItems;
            recipItem = col1Scan.moveFirst();
            if (recipItem !== 0 && row1 !== 0) {
              do {
                skipped = (skipped + 1) | 0;
                recipItem = col1Scan.moveNext();
                if (recipItem === 0) break;
              } while (skipped < row1);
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
          rowBottom = (rowBottom + 0x1e) | 0;
          row1 = (row1 + 1) | 0;
        } while (ult(row1, 6));
      }
      if (x > 0x154 && x < 0x164) {
        const col2List = this.recipientItems;
        let row2 = 6;
        let rowBottom = 0xd5;
        do {
          if ((rowBottom - 0x18) < my && my < rowBottom && int16(col2List.getCount()) > row2) {
            let skipped = 0;
            const col2Scan = this.recipientItems;
            recipItem = col2Scan.moveFirst();
            while (recipItem !== 0 && row2 > skipped) {
              recipItem = col2Scan.moveNext();
              skipped = (skipped + 1) | 0;
            }
            found = true;
            break;
          }
          row2 = (row2 + 1) | 0;
          rowBottom = (rowBottom + 0x1e) | 0;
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
        let rowBottom = 0xd5;
        for (;;) {
          if ((rowBottom - 0x18) < my && my < rowBottom && int16(col3List.getCount()) > row3) {
            let skipped = 0;
            const col3Scan = this.recipientItems;
            recipItem = col3Scan.moveFirst();
            while (recipItem !== 0 && row3 > skipped) {
              recipItem = col3Scan.moveNext();
              skipped = (skipped + 1) | 0;
            }
            break;                                        // to the common tail
          }
          row3 = (row3 + 1) | 0;
          rowBottom = (rowBottom + 0x1e) | 0;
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
        res = G.app.playSound(SOUND.SELECT, 0);
      }
      return res;
    }

}

