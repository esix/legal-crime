// Money-transfer window: an amount slider and up to 18 recipient check boxes (other living players) in three
// columns, with OK and Cancel buttons. Drawn from Pics\MoneyWin.bmp.
// Original: size 0xbc, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { G } from "../runtime/globals.ts";
import { NULL, int16, uint16 } from "../runtime/mem.ts";
import { CGiveMoneyCommand, CList, CMoneyRecipient, CScrollBar, Rect } from "./classes.ts";
import { LIST_INSERT, LIST_OP, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { appendErrorLog } from "./textLog.ts";
import { showMoneyWindowText } from "../ui/moneyWindow.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// The amount step of the slider: slider value v sends (v + 1) * MONEY_STEP.
const MONEY_STEP = 50000;
// OK / Cancel button boxes { left, top, right, bottom } on the screen (compared exclusively); a hovered button's
// picture is drawn at its left, top.
const OK_BUTTON = { left: 250, top: 418, right: 350, bottom: 443 };
const CANCEL_BUTTON = { left: 450, top: 418, right: 550, bottom: 443 };
import type { CWorld } from "./classes.ts";

// The recipients' check boxes: RECIPIENT_COLUMN_ROWS to a column, filled column by column; further recipients have
// none. hitLeft and hitRight are exclusive (handleMouseDown); the first column's hit area is wider, as in the original.
// nameX is where the original draws the name; the HTML layer places the names (ui.css .money-window).
const RECIPIENT_COLUMNS = [
    { boxX: 218, checkX: 224, nameX: 248, hitLeft: 220, hitRight: 246 },
    { boxX: 338, checkX: 344, nameX: 368, hitLeft: 340, hitRight: 356 },
    { boxX: 458, checkX: 464, nameX: 488, hitLeft: 460, hitRight: 476 },
];
const RECIPIENT_COLUMN_ROWS = 6;
const RECIPIENT_MAX_SHOWN = RECIPIENT_COLUMNS.length * RECIPIENT_COLUMN_ROWS;
const RECIPIENT_ROW_HEIGHT = 30;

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
    surface: Surface | 0 = 0;                               // +0x00
    // 0 none, 1 OK, 2 Cancel (unlike the other screens, which use -1 for none)
    hoveredButton = 0;                                      // +0x04
    world: CWorld = NULL;                                   // +0x08 set by the constructor
    amountSlider = new CScrollBar();                        // +0x0c CScrollBar
    recipientItems: CList<CMoneyRecipient> = new CList();   // +0xac CList

    // Original: sub_4629a6 at 0x4629a6
    /** Constructor (CMoneyWindow): sets up the amount slider and the recipient list from other players. */
    initMoneyWin(world: CWorld): this {
        this.amountSlider.initScrollBar();
        this.recipientItems.initList();
        const localPlayer = world.getLocalPlayer();
        this.surface = 0;
        this.hoveredButton = 0;
        this.world = world;
        const slider = this.amountSlider;
        slider.setMaxValue(19);
        // (The original first sets the slider to the sound volume, then below to 0; only the 0 is ever seen.)
        slider.setValue(G.app.getConfig().getSoundVolume());
        slider.setBarRect(304, 386, 496, 406, 0);
        slider.setThumbSrcRect(240, 300, 260, 320);
        slider.setDecButtonSrcRects(200, 300, 220, 320, 20);
        slider.setIncButtonSrcRects(260, 300, 280, 320, 20);
        slider.setValue(0);
        const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let player = playerList.seek(LIST_OP.FIRST, 0);
        if (player === 0) {
            return this;
        }
        const items = this.recipientItems;
        do {
            if (player !== localPlayer && player.isAlive()) {
                const item = new CMoneyRecipient().initMoneyRecipient(player);
                items.insertItem(LIST_INSERT.BACK, item);
            }
            player = playerList.seek(LIST_OP.NEXT, 0);
        } while (player !== 0);
        return this;
    }

    // Original: sub_462b30 at 0x462b30
    /**
     * Destructor (CMoneyWindow): clears the surface field, destroys the recipient list and the amount slider.
     *
     * Non-virtual destructor.
     */
    destroyWindow() {
        this.surface = 0;
        this.recipientItems.destroyList();                         // CList dtor
        this.amountSlider.destructSlider();                   // CScrollBar dtor
    }

    // Original: sub_462b60 at 0x462b60
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(): 0 | 1 {
        const loaded = this.loadSurface();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_462b86 at 0x462b86
    /** Loads Pics\MoneyWin.bmp and gives it to the slider; returns 1 or 0. */
    loadSurface(): 0 | 1 {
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
    /** Draws the window, hovered button, slider and recipient check boxes; shows the names and amount. */
    drawWindow() {
        const backBuffer = G.app.getBackBuffer();
        const srcRect = new Rect();                          // stack-local SDK struct
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 400;
        srcRect.bottom = 300;
        if (backBuffer === 0) {
            return;
        }
        if (this.surface === 0) {
            return;
        }
        // ui.css .money-window places the text over the picture at this position: move both together
        backBuffer.drawSurface(this.surface, srcRect, 200, 150);
        coverBlit(srcRect, 200, 150);   // the window hides HTML text drawn before it
        const hovered = this.hoveredButton;
        if (hovered === 1) {
            srcRect.left = 0;
            srcRect.top = 300;
            srcRect.right = 100;
            srcRect.bottom = 325;
            backBuffer.drawSurface(this.surface, srcRect, OK_BUTTON.left, OK_BUTTON.top);
        } else if (hovered === 2) {
            srcRect.left = 100;
            srcRect.top = 300;
            srcRect.right = 200;
            srcRect.bottom = 325;
            backBuffer.drawSurface(this.surface, srcRect, CANCEL_BUTTON.left, CANCEL_BUTTON.top);
        }
        this.amountSlider.draw();
        srcRect.left = 312;
        srcRect.top = 300;
        srcRect.right = 337;
        srcRect.bottom = 325;
        const checkRect = new Rect();                          // stack-local SDK struct; fully written before use
        checkRect.left = 300;
        checkRect.top = 300;
        checkRect.right = 312;
        checkRect.bottom = 318;
        const recipients = this.recipientItems;      // an embedded list, never reassigned
        let item = recipients.moveFirst();
        for (let row = 0; item !== 0 && row < RECIPIENT_MAX_SHOWN; row++) {
            const column = RECIPIENT_COLUMNS[(row / RECIPIENT_COLUMN_ROWS) | 0];
            backBuffer.drawSurface(this.surface, srcRect, column.boxX, (row % RECIPIENT_COLUMN_ROWS) * RECIPIENT_ROW_HEIGHT + 186);
            if (item.isRecipientChecked() !== 0) {
                // Original bug: this y does not restart per column, so a check mark in the second or third column is
                // drawn far below its box; from row 14 on it is past the bottom of the screen and is not drawn.
                backBuffer.drawSurface(this.surface, checkRect, column.checkX, row * RECIPIENT_ROW_HEIGHT + 189);
            }
            item = recipients.moveNext();
        }
        // The names and the amount go into the HTML layer (ui/moneyWindow.ts) instead of the frame. The original draws
        // them here with sub_41a648 (showShadowedTextAligned) in ARIAL16_BOLD yellow: each name at (column.nameX, row's
        // y + 193), at most 90 wide; the amount at (501, 386), at most 80 wide.
        const names: string[] = [];
        item = recipients.moveFirst();
        for (let row = 0; item !== 0 && row < RECIPIENT_MAX_SHOWN; row++) {
            names.push(item.getPlayerName());
            item = recipients.moveNext();
        }
        const amountText =
            formatNumberWithSpaces((Math.imul(this.amountSlider.getValue(), MONEY_STEP) + MONEY_STEP) | 0);
        showMoneyWindowText({ names, amount: amountText });
    }

    // Original: sub_4630a8 at 0x4630a8
    /**
     * OK sends transfers to checked recipients (1), Cancel returns 2, else toggles a check box (0).
     *
     * x and y are compared as unsigned 16-bit values. OK sends one transfer command per checked recipient; a 0 result
     * toggles a recipient check box when one was hit.
     */
    handleMouseDown(x_: number, y: number) {
        const my = uint16(y);
        if (this.amountSlider.handleMouseDown(uint16(x_), my) !== 0) {
            return 0;
        }
        const x = uint16(x_);                                // compared unsigned
        // OK button
        if (x > OK_BUTTON.left && x < OK_BUTTON.right && my > OK_BUTTON.top && my < OK_BUTTON.bottom) {
            const okList = this.recipientItems;
            for (let recipItem = okList.moveFirst(); recipItem !== 0; recipItem = okList.moveNext()) {
                if (recipItem.isRecipientChecked() !== 0) {
                    let command = new CGiveMoneyCommand();
                    const amount = (Math.imul(this.amountSlider.getValue(), MONEY_STEP) + MONEY_STEP) | 0;
                    const recipient = recipItem.getRecipientPlayer();
                    command = command.initGiveMoneyCommand(this.world, recipient, amount);
                    this.world.issueCommand(command);
                }
            }
            G.app.playSound(SOUND.CLICK, 0);
            return 1;
        }
        // Cancel button
        if (x > CANCEL_BUTTON.left && x < CANCEL_BUTTON.right && my > CANCEL_BUTTON.top && my < CANCEL_BUTTON.bottom) {
            G.app.playSound(SOUND.CLICK, 0);
            return 2;
        }
        const columnIndex = RECIPIENT_COLUMNS.findIndex((column) => x > column.hitLeft && x < column.hitRight);
        if (columnIndex < 0) {
            return 0;
        }
        for (let rowInColumn = 0; rowInColumn < RECIPIENT_COLUMN_ROWS; rowInColumn++) {
            const rowBottom = rowInColumn * RECIPIENT_ROW_HEIGHT + 213;
            const row = columnIndex * RECIPIENT_COLUMN_ROWS + rowInColumn;
            if ((rowBottom - 24) < my && my < rowBottom && int16(this.recipientItems.getCount()) > row) {
                toggleRecipient(this.recipientItems, row);
                return 0;
            }
        }
        return 0;
    }

    // Original: sub_463426 at 0x463426
    /** Forwards the release to the amount slider (drag with release flag). */
    handleMouseUp(x: number, y: number) {
        this.amountSlider.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_463450 at 0x463450
    /**
     * Drags the slider and updates the hovered button, playing a sound on a new hover.
     *
     * hoveredButton: 0 none, 1 OK, 2 Cancel.
     */
    handleMouseMove(x: number, y: number) {
        const mx = uint16(x);
        const my = uint16(y);
        const prevHovered = this.hoveredButton;
        this.amountSlider.dragThumb(mx, my, 0);
        this.hoveredButton = 0;
        if (mx > OK_BUTTON.left && mx < OK_BUTTON.right && my > OK_BUTTON.top && my < OK_BUTTON.bottom) {
            this.hoveredButton = 1;
        }
        if (mx > CANCEL_BUTTON.left && mx < CANCEL_BUTTON.right &&
            my > CANCEL_BUTTON.top && my < CANCEL_BUTTON.bottom) {
            this.hoveredButton = 2;
        }
        const hovered = this.hoveredButton;
        if (hovered > 0 && hovered !== prevHovered) {
            G.app.playSound(SOUND.SELECT, 0);
        }
    }

}

