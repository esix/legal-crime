// The credits screen: shows Pics\Credit.bmp with a single button (Pics\CreditBu.bmp). Original: size 0x18, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// The button box { left, top, right, bottom } on the screen (compared exclusively); its pictures are drawn at its
// left, top.
const BUTTON = { left: 300, top: 540, right: 500, bottom: 582 };

export class CCreditsScreen {
    backgroundSurface: Surface | 0 = 0;   // +0x00
    buttonSurface: Surface | 0 = 0;       // +0x04
    palette = 0;                          // +0x08 only zeroed by the constructor
    hoveredButton = 0;                    // +0x0c -1 none, else the button index
    unused10 = 0;                         // +0x10 only set by the constructor (-10)
    unused14 = 0;                         // +0x14 only zeroed by the constructor

    // Original: sub_407300 at 0x407300
    /**
     * Constructor (CCreditsScreen): clears fields and fills six credits string pointers (never read) from
     * TEXT_GROUP.CREDITS.
     *
     * Also fills six entries of the string-pointer list G.creditLines with the credits role titles, which
     * nothing reads: drawScreen draws no text (dead in the original).
     */
    initCreditsScreen(): this {
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.hoveredButton = -1;
        this.unused10 = -10;
        this.unused14 = 0;
        G.creditLines[0] = G.stringTable.getString(TEXT_GROUP.CREDITS, 0);   // "Music"
        G.creditLines[5] = G.stringTable.getString(TEXT_GROUP.CREDITS, 1);   // "Voices"
        G.creditLines[12] = G.stringTable.getString(TEXT_GROUP.CREDITS, 2);   // "Sound Effects"
        G.creditLines[17] = G.stringTable.getString(TEXT_GROUP.CREDITS, 3);   // "Graphics Assistant"
        G.creditLines[22] = G.stringTable.getString(TEXT_GROUP.CREDITS, 4);   // "Quality Assurance"
        G.creditLines[29] = G.stringTable.getString(TEXT_GROUP.CREDITS, 5);   // "Spanish Version"
        return this;
    }

    // Original: sub_407397 at 0x407397
    /** Destructor (CCreditsScreen): clears the credits and button surface fields; called before operator delete. */
    destroyCreditsScreen() {
        if (this.backgroundSurface !== 0) {
            this.backgroundSurface = 0;
        }
        if (this.buttonSurface !== 0) {
            this.buttonSurface = 0;
        }
    }

    // Original: sub_4073f7 at 0x4073f7
    /** Loads the credits bitmaps; returns 1 on success, 0 on failure. */
    openScreen(): 0 | 1 {
        const loaded = this.loadSurfaces();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_407420 at 0x407420
    /**
     * Loads Credit.bmp and CreditBu.bmp; returns 1 or 0.
     *
     * Both are in Pics\; 0 means a load failed.
     */
    loadSurfaces(): 0 | 1 {
        let surf = loadPictureSurface("Pics\\Credit.bmp");
        this.backgroundSurface = surf;
        if (surf !== 0) {
            surf = loadPictureSurface("Pics\\CreditBu.bmp");
            this.buttonSurface = surf;
            if (surf !== 0) {
                return 1;
            }
        }
        appendErrorLog("Couldn't load surface", 0);
        return 0;
    }

    // Original: sub_407573 at 0x407573
    /**
     * Blits the credits background, the button when hovered, and two background strips onto themselves.
     *
     * The two strips it blits last are parts of the background copied onto themselves, where the credit texts would go;
     * no text is drawn (G.creditLines is never read).
     */
    drawScreen() {
        const backBuffer = G.app.getBackBuffer();
        const blitRect = new Rect();                          // stack-local SDK struct
        blitRect.left = 0;
        blitRect.top = 0;
        blitRect.right = SCREEN_W;
        blitRect.bottom = SCREEN_H;
        if (backBuffer === 0) {
            return;
        }
        if (this.backgroundSurface === 0) {
            return;
        }
        if (this.buttonSurface === 0) {
            return;
        }
        backBuffer.drawSurface(this.backgroundSurface, blitRect, 0, 0);
        if (this.hoveredButton === 0) {
            blitRect.left = 0;
            blitRect.top = 0;
            blitRect.right = 200;
            blitRect.bottom = BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, blitRect, BUTTON.left, BUTTON.top);
        }
        blitRect.left = 100;
        blitRect.top = 345;
        blitRect.right = 700;
        blitRect.bottom = 370;
        backBuffer.drawSurface(this.backgroundSurface, blitRect, 100, 345);
        blitRect.left = 100;
        blitRect.top = 500;
        blitRect.right = 700;
        blitRect.bottom = 535;
        backBuffer.drawSurface(this.backgroundSurface, blitRect, 100, 500);
    }

    // Original: sub_4076c0 at 0x4076c0
    /**
     * If the point is on the button, plays a sound, shows it pressed and returns 1; else 0.
     *
     * x and y are compared as unsigned 16-bit values. Inside the button box (300 < x < 500,
     * 540 < y < 582): plays ButtonClick.wav, blits the pressed button, sleeps 250 ms and returns 1.
     */
    handleMouseDown(x: number, y: number) {
        const primarySurf = G.app.getPrimarySurface();
        let coord = uint16(y);
        if (coord <= BUTTON.top) {
            return 0;
        }
        if (coord >= BUTTON.bottom) {
            return 0;
        }
        coord = uint16(x);
        if (coord <= BUTTON.left) {
            return 0;
        }
        if (coord >= BUTTON.right) {
            return 0;
        }
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        const blitRect = new Rect();                          // stack-local SDK struct
        blitRect.left = 0;
        blitRect.top = BUTTON_HEIGHT;
        blitRect.right = 200;
        blitRect.bottom = 2 * BUTTON_HEIGHT;
        primarySurf.drawSurface(this.buttonSurface, blitRect, BUTTON.left, BUTTON.top);
        Sleep(BUTTON_PRESS_MS);
        return 1;
    }

    // Original: sub_407760 at 0x407760
    /**
     * Sets the hovered-button state from the point, playing a sound when entering the button.
     *
     * x and y are compared as unsigned 16-bit values. Sets hoveredButton to 0 inside the button box, else -1;
     * plays OverButton.wav when it changes to the button.
     */
    handleMouseMove(x: number, y: number) {
        let hovered = -1;
        let coord = uint16(y);
        if (coord > BUTTON.top && coord < BUTTON.bottom) {
            coord = uint16(x);
            if (coord > BUTTON.left && coord < BUTTON.right) {
                hovered = 0;
            }
        }
        if (hovered !== -1 && this.hoveredButton !== hovered) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hovered;
    }

}

