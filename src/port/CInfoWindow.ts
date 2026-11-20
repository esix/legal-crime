// Modal message box drawn from Pics\InfoWin.bmp: a title, up to 10 body lines or one of the TIPTEXT tips, and
// an OK button (buttonMode 1) or two buttons (buttonMode 2).
// The shared TIPTEXT table G.infoTipLines is char*[21][18]; row r, column j is G.infoTipLines[r][j]
// (byte offset r*0x48 + j*4 in the original).
// Original: size 0x6c4, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { cString, crtChkstk } from "./crt.ts";
import { readEpisodeSection } from "./episode.ts";
import { textLines } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import { showInfoWindowText } from "../ui/infoWindow.ts";
// </imports>
import type { Surface } from "../host/display.ts";
import type { CText } from "../runtime/mem.ts";

// char* addresses of the file names "episode\\ep1.epi" .. "episode\\ep21.epi" whose TIPTEXT sections fill the
// tip table (one row per file). Table at 0x48dcf4.
const EPISODE_FILE_NAME_PTRS = [
    "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi", "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi", "episode\\ep11.epi",
    "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi", "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi", "episode\\ep21.epi",
];

// The buttons { left, top, right, bottom } on the screen (compared exclusively); a hovered button's picture is drawn at
// its left, top. buttonMode 1 has one button in the middle, buttonMode 2 one on the left (1) and one on the right (2).
const MIDDLE_BUTTON = { left: 350, top: 418, right: 450, bottom: 443 };
const LEFT_BUTTON = { left: 250, top: 418, right: 350, bottom: 443 };
const RIGHT_BUTTON = { left: 450, top: 418, right: 550, bottom: 443 };

// CInfoWindow has no vtable; its member functions are methods of this class (create one with new CInfoWindow()).
export class CInfoWindow {
    surface: Surface | 0 = 0;                       // +0x00
    buttonMode = 0;                                 // +0x04
    title = "";                                     // +0x08 int8[256]
    bodyLines: string[] = new Array(10).fill("");   // +0x108 int8[10][81]
    // 0 none, 1..3 a button (unlike the other screens, which use -1 for none)
    hoveredButton = 0;                              // +0x6bc
    tipIndex = 0;                                   // +0x6c0

    // Original: sub_447a41 at 0x447a41
    /** Constructor (CInfoWindow): sets title and button layout, clears body lines, no tip. */
    initInfoWindow(title: CText | 0, buttonMode: number): this {
        this.surface = 0;
        this.buttonMode = buttonMode | 0;
        this.hoveredButton = 0;
        this.title = cString(title);
        this.bodyLines.fill("");
        this.tipIndex = -1;
        return this;
    }

    // Original: sub_447a97 at 0x447a97
    /**
     * Constructor (CInfoWindow): a window with a tip index; builds the shared TIPTEXT table on first use.
     *
     * Unlike initInfoWindow, the original does not clear the body lines here. On first use (guard G.tipTableLoaded)
     * it builds the TIPTEXT table G.infoTipLines: 21 rows (keys from the read-only char* table 0x48dcf4..0x48dd48),
     * 18 heap 0x100-byte lines per row, parsed from the "TIPTEXT" episode section; empty lines are freed and set
     * to NULL.
     */
    initTipWindow(title: CText | 0, buttonMode: number, tipIndex: number): this {
        crtChkstk();
        this.surface = 0;
        this.buttonMode = buttonMode | 0;
        this.hoveredButton = 0;
        this.title = cString(title);
        this.tipIndex = tipIndex | 0;
        if (G.tipTableLoaded === 0) {
            // 18 lines per file; an empty line is 0 (the original frees it)
            EPISODE_FILE_NAME_PTRS.forEach((fileName, row) => {
                const lines = textLines(readEpisodeSection("TIPTEXT", fileName, 0x1000), 18);
                G.infoTipLines[row] = lines.map((line) => line || 0);
            });
            G.tipTableLoaded = 1;
        }
        return this;
    }

    // Original: sub_447bf4 at 0x447bf4
    /** Destructor (CInfoWindow): clears the window's bitmap surface field (callers then free the window). */
    destroyInfoWindow() {
        this.surface = 0;
    }

    // Original: sub_447c10 at 0x447c10
    /** Loads the window bitmap; returns 1 on success, 0 on failure. */
    openWindow(): 0 | 1 {
        const loaded = this.loadWindowBitmap();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_447c36 at 0x447c36
    /** Loads Pics\InfoWin.bmp into a surface; returns 1 or 0. */
    loadWindowBitmap(): 0 | 1 {
        const surf = loadPictureSurface("Pics\\InfoWin.bmp");
        this.surface = surf;
        if (surf === 0) {
            appendErrorLog("Couldn't load bitmap Pics\\InfoWin.bmp", 0);
            return 0;
        }
        return 1;
    }

    // Original: sub_447cb0 at 0x447cb0
    /**
     * Draws the window, buttons, title and either the body lines or the selected tip text.
     *
     * The button strip is chosen by buttonMode, with the hovered button blitted over it; the button labels are texts
     * of TEXT_GROUP.INFO_WINDOW; the body is 10 lines (tipIndex == -1), the tip text 17 lines of TIPTEXT row tipIndex.
     */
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
        // ui.css .info-window places the text over the picture at this position: move both together
        backBuffer.drawSurface(this.surface, srcRect, 200, 150);
        coverBlit(srcRect, 200, 150);   // the window hides HTML text drawn before it
        const mode = this.buttonMode;
        if (mode === 1) {
            srcRect.left = 0;
            srcRect.top = 300;
            srcRect.right = 400;
            srcRect.bottom = 340;
            backBuffer.drawSurface(this.surface, srcRect, 200, 410);
        } else if (mode === 2) {
            srcRect.left = 0;
            srcRect.top = 340;
            srcRect.right = 400;
            srcRect.bottom = 380;
            backBuffer.drawSurface(this.surface, srcRect, 200, 410);
        }
        const hovered = this.hoveredButton;
        if (hovered === 1) {
            srcRect.left = 0;
            srcRect.top = 380;
            srcRect.right = 100;
            srcRect.bottom = 405;
            backBuffer.drawSurface(this.surface, srcRect, MIDDLE_BUTTON.left, MIDDLE_BUTTON.top);
        } else if (hovered === 2) {
            srcRect.left = 0;
            srcRect.top = 380;
            srcRect.right = 100;
            srcRect.bottom = 405;
            backBuffer.drawSurface(this.surface, srcRect, LEFT_BUTTON.left, LEFT_BUTTON.top);
        } else if (hovered === 3) {
            srcRect.left = 0;
            srcRect.top = 380;
            srcRect.right = 100;
            srcRect.bottom = 405;
            backBuffer.drawSurface(this.surface, srcRect, RIGHT_BUTTON.left, RIGHT_BUTTON.top);
        }
        // The text goes into the HTML layer (ui/infoWindow.ts) instead of the frame. The original draws it here with
        // sub_41a648 (showShadowedTextAligned): the title in ARIAL24_BOLD at (205, 152), at most 290 wide; the button
        // labels (TEXT_GROUP.INFO_WINDOW) in ARIAL24_BOLD at (380, 418) for buttonMode 1, in ARIAL16 at (280, 422)
        // and (465, 422) for buttonMode 2; the lines in ARIAL16_BOLD green from (210, 180), 15 apart, at most
        // 380 wide; everything else yellow.
        // Divergence: the button labels are centred on their buttons (ui.css), not drawn left-aligned at these x.
        let buttonLabels: (string | 0)[] = [];
        if (this.buttonMode === 1) {
            buttonLabels = [G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 0)];   // "OK"
        } else if (this.buttonMode === 2) {
            buttonLabels = [G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 1),    // "OK"
                G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 2)];               // "Cancel"
        }
        let lines: (string | 0)[];
        if (this.tipIndex === -1) {
            lines = this.bodyLines;   // 10 lines (char[0x51] each in the original)
        } else {
            // Original bug: a tip index outside 0..20 reads outside the TIPTEXT table in the original (no range check).
            lines = G.infoTipLines[this.tipIndex].slice(0, 17);   // the 17 lines of the tip (an empty one is 0)
        }
        showInfoWindowText({
            buttonMode: this.buttonMode,
            title: this.title,
            buttonLabels: buttonLabels.map((label) => label || ""),
            lines: lines.map((line) => line || ""),
            isTip: this.tipIndex !== -1,
        });
    }

    // Original: sub_448010 at 0x448010
    /**
     * Hit-tests the buttons for a click, plays click sound; returns 1, 2 or 0.
     *
     * x and y are compared as unsigned 16-bit values. 1 is OK (the first button), 2 the second button. Plays sound 0 on
     * a hit. The window opens both in the menus and in the game, so the id stays a number: it plays ButtonClick.wav
     * (MENU_SOUND.BUTTON_CLICK) in the menus and Click.wav (SOUND.CLICK) in the game.
     */
    handleMouseDown(x: number, y: number) {
        const mx = uint16(x);
        const my = uint16(y);
        const mode = this.buttonMode;
        if (mode === 1) {
            if (mx > MIDDLE_BUTTON.left && mx < MIDDLE_BUTTON.right && my > MIDDLE_BUTTON.top && my < MIDDLE_BUTTON.bottom) {
                G.app.playSound(0, 0);
                return 1;
            }
            return 0;
        }
        if (mode === 2) {
            if (mx > LEFT_BUTTON.left && mx < LEFT_BUTTON.right && my > LEFT_BUTTON.top && my < LEFT_BUTTON.bottom) {
                G.app.playSound(0, 0);
                return 1;
            }
            if (mx > RIGHT_BUTTON.left && mx < RIGHT_BUTTON.right &&
                my > RIGHT_BUTTON.top && my < RIGHT_BUTTON.bottom) {
                G.app.playSound(0, 0);
                return 2;
            }
            return 0;
        }
        return 0;
    }

    // Original: sub_4480c1 at 0x4480c1
    /**
     * Sets the hovered button from the mouse position, playing a sound when it changes.
     *
     * x and y are compared as unsigned 16-bit values. Sets hoveredButton (0..3); plays sound 9 when it becomes a
     * different non-zero value.
     * Sound 9 is OverButton.wav in the menus and select.wav (SOUND.SELECT) in the game.
     */
    handleMouseMove(x: number, y: number) {
        const mx = uint16(x);
        const my = uint16(y);
        const prevHover = this.hoveredButton;
        this.hoveredButton = 0;
        const mode = this.buttonMode;
        if (mode === 1) {
            if (mx > MIDDLE_BUTTON.left && mx < MIDDLE_BUTTON.right && my > MIDDLE_BUTTON.top && my < MIDDLE_BUTTON.bottom) {
                this.hoveredButton = 1;
            }
        } else if (mode === 2) {
            if (mx > LEFT_BUTTON.left && mx < LEFT_BUTTON.right && my > LEFT_BUTTON.top && my < LEFT_BUTTON.bottom) {
                this.hoveredButton = 2;
            }
            if (mx > RIGHT_BUTTON.left && mx < RIGHT_BUTTON.right &&
                my > RIGHT_BUTTON.top && my < RIGHT_BUTTON.bottom) {
                this.hoveredButton = 3;
            }
        }
        const hover = this.hoveredButton;
        if (hover > 0 && hover !== prevHover) {
            G.app.playSound(9, 0);
        }
    }

    // Original: sub_4481a5 at 0x4481a5
    /**
     * Sets body line lineIndex if it is below 10.
     *
     * lineIndex is compared signed.
     */
    setBodyLine(lineIndex: number, text: CText | 0) {
        const lineIdx = lineIndex | 0;
        if (lineIdx < 10) {
            // Original bug: a negative line index writes before bodyLines in the original (only `>= 10` is rejected);
            // here the store would add a "-1"-style property to the array instead. No caller passes one: all pass 0..9.
            this.bodyLines[lineIdx] = cString(text);
        }
    }

}

