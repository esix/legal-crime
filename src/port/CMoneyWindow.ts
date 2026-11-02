// Money-transfer window: an amount slider and up to 18 recipient check boxes (other living players) in three
// columns, with OK and Cancel buttons. Drawn from Pics\MoneyWin.bmp.
// Original: size 0xbc, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, uint16 } from "../runtime/mem.ts";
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

// The recipients' check boxes: RECIPIENT_COLUMN_ROWS to a column, filled column by column; further recipients have
// none. hitLeft and hitRight are exclusive (handleMouseDown); the first column's hit area is wider, as in the original.
const RECIPIENT_COLUMNS = [
    { boxX: 0xda, checkX: 0xe0, nameX: 0xf8, hitLeft: 0xdc, hitRight: 0xf6 },
    { boxX: 0x152, checkX: 0x158, nameX: 0x170, hitLeft: 0x154, hitRight: 0x164 },
    { boxX: 0x1ca, checkX: 0x1d0, nameX: 0x1e8, hitLeft: 0x1cc, hitRight: 0x1dc },
];
const RECIPIENT_COLUMN_ROWS = 6;
const RECIPIENT_MAX_SHOWN = RECIPIENT_COLUMNS.length * RECIPIENT_COLUMN_ROWS;
const RECIPIENT_ROW_HEIGHT = 0x1e;

/** Flips the check box of the list's row-th recipient, if there is one. */
function toggleRecipient(recipients: CList<CMoneyRecipient>, row: number) {
    let item = recipients.moveFirst();
    for (let skipped = 0; item !== 0 && skipped < row; skipped++) {
        item = recipients.moveNext();
    }
    if (item !== 0) {
        item.setRecipientChecked(item.isRecipientChecked() !== 0 ? 0 : 1);
    }
}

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
    destroyWindow() {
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
      const recipients = this.recipientItems;      // an embedded list, never reassigned
      let item = recipients.moveFirst();
      for (let row = 0; item !== 0 && row < RECIPIENT_MAX_SHOWN; row++) {
        const column = RECIPIENT_COLUMNS[(row / RECIPIENT_COLUMN_ROWS) | 0];
        backBuffer.drawSurface(this.surface, srcRect, column.boxX, (row % RECIPIENT_COLUMN_ROWS) * RECIPIENT_ROW_HEIGHT + 0xba);
        if (item.isRecipientChecked() !== 0) {
          // Original bug: this y does not restart per column, so a check mark in the second or third column is
          // drawn far below its box; from row 14 on it is past the bottom of the screen and is not drawn.
          backBuffer.drawSurface(this.surface, checkRect, column.checkX, row * RECIPIENT_ROW_HEIGHT + 0xbd);
        }
        item = recipients.moveNext();
      }
      item = recipients.moveFirst();
      for (let row = 0; item !== 0 && row < RECIPIENT_MAX_SHOWN; row++) {
        const column = RECIPIENT_COLUMNS[(row / RECIPIENT_COLUMN_ROWS) | 0];
        const playerName = item.getPlayerName();
        if ((playerName as string | 0) !== 0) {
          drawShadowedTextAligned(backBuffer, playerName, column.nameX, (row % RECIPIENT_COLUMN_ROWS) * RECIPIENT_ROW_HEIGHT + 0xc1, 0x5a, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
        }
        item = recipients.moveNext();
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
      const columnIndex = RECIPIENT_COLUMNS.findIndex((column) => x > column.hitLeft && x < column.hitRight);
      if (columnIndex < 0) {
        return 0;
      }
      for (let rowInColumn = 0; rowInColumn < RECIPIENT_COLUMN_ROWS; rowInColumn++) {
        const rowBottom = rowInColumn * RECIPIENT_ROW_HEIGHT + 0xd5;
        const row = columnIndex * RECIPIENT_COLUMN_ROWS + rowInColumn;
        if ((rowBottom - 0x18) < my && my < rowBottom && int16(this.recipientItems.getCount()) > row) {
          toggleRecipient(this.recipientItems, row);
          return 0;
        }
      }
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

