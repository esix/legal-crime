// A command button in the HUD command panel: id, rectangle, command code, sprite, tooltip text and hotkeys.
// The game screen embeds an array of 18 of them.
// Original: size 0x78, no vtable.
// <imports>
import { cssFromColorref } from "../host/colors.ts";
import { textWidth } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { cString, crtOperatorDelete, tolower, toupper } from "./crt.ts";
import { FONT } from "./textStyle.ts";
import { emptyHudButtonBaseDtor } from "./trivial.ts";
import { showLabel } from "../ui/labels.ts";
import type { CText } from "../runtime/mem.ts";
// </imports>
import type { CTileSet } from "./classes.ts";

// The tooltip text's limits: characters kept (setCommand), and the first line's width in pixels and shortest length
// (drawTooltipText).
const TOOLTIP_MAX_LENGTH = 80;
const TOOLTIP_MAX_LINE_WIDTH = 248;
const TOOLTIP_MIN_LINE_LENGTH = 15;

export class CHudButton {
    buttonId = 0;       // +0x00
    commandCode = 0;    // +0x04 int16
    spriteIndex = 0;    // +0x08
    isPressed = 0;      // +0x0c
    tooltipText = "";   // +0x10 int8[80]
    // Stored, never read (the original's only reader, sub_402346, has no caller); the keys are KEY_ACTIONS in
    // gameScreen/keyboard.ts.
    hotkeyLower = 0;    // +0x62 int16
    hotkeyUpper = 0;    // +0x64 int16
    x = 0;              // +0x68
    y = 0;              // +0x6c
    width = 0;          // +0x70
    height = 0;         // +0x74

    // Original: sub_402010 at 0x402010
    /** Constructor (CHudButton): zeroes id/command, sets 30x30 rect, sprite -1, empty text and hotkeys. */
    initHudButton(): this {
        this.buttonId = 0;
        this.commandCode = 0;
        this.x = 0;
        this.y = 0;
        this.width = 30;
        this.height = 30;
        this.spriteIndex = -1;
        this.isPressed = 0;
        this.tooltipText = "";
        this.hotkeyLower = 0;
        this.hotkeyUpper = 0;
        return this;
    }

    // Original: sub_414c70 at 0x414c70
    /**
     * Element destructor (CHudButton): runs cleanup and frees the button when flag bit 0 is set.
     *
     * Used by the array destructor of the game screen's button array.
     */
    destroyHudButton(deleteFlags: number) {
        // The base destructor is empty and does not read this.
        emptyHudButtonBaseDtor();
        if ((deleteFlags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_402050 at 0x402050
    /** Clears the button: sprite -1, empty tooltip text, no hotkeys. */
    clearCommand() {
        this.spriteIndex = -1;
        this.tooltipText = "";
        this.hotkeyLower = 0;
        this.hotkeyUpper = 0;
    }

    // Original: sub_402070 at 0x402070
    /** Draws the command sprite (next frame if pressed) bottom-centered in the button rect. */
    drawIcon(spriteDrawer: CTileSet) {
        let sprite = this.spriteIndex;
        if (sprite < 0) {
            return;
        }
        if (this.isPressed !== 0) {
            sprite = (sprite + 1) | 0;
        }
        const bottomY = (this.y + this.height) | 0;            // y + h
        // signed w/2, truncating (width is an int32)
        let centerX = (this.width / 2) | 0;
        centerX = (centerX + this.x) | 0;
        spriteDrawer.drawSprite(sprite, centerX, bottomY, -1);
    }

    // Original: sub_4020b2 at 0x4020b2
    /** Wraps the tooltip text into two lines and shows them shadowed on the HUD. */
    drawTooltipText() {
        const font = G.app.getFont(FONT.ARIAL16);
        const text = this.tooltipText;
        // The first line is cut back to a space until it fits; it stops being cut at TOOLTIP_MIN_LINE_LENGTH
        // characters, fitting or not and even inside a word. The character at the cut is not drawn.
        let line1Len = text.length;
        while (line1Len > TOOLTIP_MIN_LINE_LENGTH && textWidth(font, text, line1Len) > TOOLTIP_MAX_LINE_WIDTH) {
            do {
                line1Len = (line1Len - 1) | 0;
            } while (line1Len > TOOLTIP_MIN_LINE_LENGTH && text[line1Len] !== " ");
        }
        // Original bug: the second line is the whole rest, however long. The original's wrap loop for it measures the
        // first line again, which by now fits or is too short to cut, so it never shortens the second line.
        const line2 = text.slice(line1Len + 1);
        // The lines go into the HTML layer (ui/labels.ts) instead of the frame. The original draws each with GDI text
        // output in ARIAL16, its shadow first (0x101010, 2 pixels right and down), then the text in 0x00ffff: line 1 at
        // (232, 555), line 2 at (232, 570); neither is cut to a width, so a long line stops at the screen's right
        // edge (#ui clips to 800x600, as the back buffer does).
        const textColor = 0x00ffff;
        showLabel({ text: text.slice(0, line1Len), x: 232, y: 555, width: null, font: "arial16",
            color: cssFromColorref(textColor), align: "left", shadow: true });
        if (line2.length > 0) {
            showLabel({ text: line2, x: 232, y: 570, width: null, font: "arial16",
                color: cssFromColorref(textColor), align: "left", shadow: true });
        }
    }

    // Original: sub_4022e0 at 0x4022e0
    /** Sets the button id and its screen rectangle. */
    setIdAndRect(id: number, x: number, y: number, width: number, height: number) {
        this.buttonId = id | 0;
        this.x = x | 0;
        this.y = y | 0;
        this.width = width | 0;
        this.height = height | 0;
    }

    // Original: sub_402306 at 0x402306
    /**
     * Returns 1 if (x,y) is inside the rect and the button has a command (or ignoreEmpty set).
     *
     * The first argument is never read.
     */
    containsPoint(unused1: CTileSet, x: number, y: number, ignoreEmpty: number): 0 | 1 {
        if (ignoreEmpty === 0 && this.spriteIndex < 0) {
            return 0;
        }
        let edge = this.x;
        if (edge > x) return 0;
        edge = (edge + this.width) | 0;
        if (edge <= x) return 0;
        edge = this.y;
        if (edge > y) return 0;
        edge = (edge + this.height) | 0;
        if (edge <= y) return 0;
        return 1;
    }

    // Original: sub_402374 at 0x402374
    /**
     * Assigns command code, sprite, tooltip text and lower/upper-case hotkey.
     *
     * Only the low 16 bits of the command code and the hotkey are used; text may be 0.
     */
    setCommand(commandCode: number, spriteIndex: number, text: CText | 0, hotkey: number) {
        this.spriteIndex = spriteIndex | 0;
        this.commandCode = int16(commandCode);
        if (text !== 0) {
            this.tooltipText = cString(text).slice(0, TOOLTIP_MAX_LENGTH);     // strncpy into char[0x50]
        } else {
            this.tooltipText = "";
        }
        const key = hotkey & 0xffff;
        let keyCase = tolower(key);
        this.hotkeyLower = int16(keyCase);
        keyCase = toupper(key);
        this.hotkeyUpper = int16(keyCase);
    }

    // Original: sub_414d40 at 0x414d40
    /** Returns 1 if a command sprite is assigned (sprite index >= 0), else 0. */
    hasCommand(): 0 | 1 {
        return this.spriteIndex >= 0 ? 1 : 0;
    }

    // Original: sub_414d60 at 0x414d60
    /** Sets the pressed-state flag. */
    setPressed(pressed: number) {
        this.isPressed = pressed | 0;
    }

    // Original: sub_414dc0 at 0x414dc0
    /** Returns the 16-bit command code assigned to the button. */
    getCommandCode() {
        // The original returns only 16 bits; the upper half of the return register is stale.
        return this.commandCode;
    }

    // Original: sub_414e90 at 0x414e90
    /** Returns the button's icon sprite index. */
    getSpriteIndex() {
        return this.spriteIndex;
    }
}

