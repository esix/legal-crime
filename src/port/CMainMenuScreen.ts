// The main menu screen: background and button pictures, the hovered button (-1 none) and five animation slots, which
// drawScreen advances every 200 ms but nothing draws (dead in the original). The button geometry is MENU_BUTTONS
// below.
// Original: size 0x40, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { readTickCount } from "./gameTime.ts";
import { appendErrorLog } from "./textLog.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
import { MENU_SOUND } from "./soundIds.ts";
// </imports>

// Main menu button geometry (table at 0x47698c): the five buttons share one left/right x (exclusive bounds) and each
// has its own {top, bottom} y (exclusive bounds); the button picture is blitted at (left, top).
const MENU_BUTTONS = {
    left: 257,
    right: 540,
    rows: [
        { top: 152, bottom: 194 },
        { top: 237, bottom: 269 },
        { top: 321, bottom: 363 },
        { top: 407, bottom: 449 },
        { top: 491, bottom: 533 },
    ],
};

export class CMainMenuScreen {
    backgroundSurface: Surface | 0 = 0;   // +0x00
    buttonSurface: Surface | 0 = 0;       // +0x04
    palette = 0;                          // +0x08 only zeroed by the constructor
    hoveredButton = 0;                    // +0x0c -1 none, else the button index
    lastAnimTick = 0;                     // +0x10
    slotAnimFrames = new Int32Array(5);   // +0x14 int32[5]
    slotAnimIds = new Int32Array(5);      // +0x28 int32[5]
    unused3c = 0;                         // +0x3c only zeroed by the constructor

    // Original: sub_408ea0 at 0x408ea0
    /** Constructor (CMainMenuScreen): clears surfaces, hover and animation slots and records the current tick. */
    initMainMenu(): this {
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.hoveredButton = -1;
        this.unused3c = 0;
        for (let slot = 0; slot < 5; slot++) {
            this.slotAnimFrames[slot] = 0;
            this.slotAnimIds[slot] = -1;
        }
        this.lastAnimTick = readTickCount() >>> 0;
        return this;
    }

    // Original: sub_408ef5 at 0x408ef5
    /** Destructor (CMainMenuScreen): clears the main menu and button surface fields; called before operator delete. */
    destroyMainMenuScreen() {
        if (this.backgroundSurface !== 0) {
            this.backgroundSurface = 0;
        }
        if (this.buttonSurface !== 0) {
            this.buttonSurface = 0;
        }
    }

    // Original: sub_408f60 at 0x408f60
    /** Loads the main menu bitmaps; returns 1 on success, 0 on failure. */
    openScreen(): 0 | 1 {
        const loaded = this.loadSurfaces();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_408f86 at 0x408f86
    /** Loads MainMenu.bmp and MainMeBu.bmp; returns 1 or 0. */
    loadSurfaces(): 0 | 1 {
        let surf = loadPictureSurface("Pics\\MainMenu.bmp");
        this.backgroundSurface = surf;
        if (surf !== 0) {
            surf = loadPictureSurface("Pics\\MainMeBu.bmp");
            this.buttonSurface = surf;
            if (surf !== 0) {
                return 1;
            }
        }
        appendErrorLog("Couldn't load surface", 0);
        return 0;
    }

    // Original: sub_4090d0 at 0x4090d0
    /**
     * Blits the menu and hovered button and advances the five (never drawn) animation slots every 200 ms.
     *
     * A free animation slot draws a random id 0..25 not already in use. (The original then takes and releases the
     * back buffer's DC with nothing drawn in between.)
     */
    drawScreen() {
        const backBuffer = G.app.getBackBuffer();
        const blitRect = new Rect();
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
        if ((this.hoveredButton | 0) >= 0) {
            blitRect.left = 0;
            blitRect.top = Math.imul(this.hoveredButton, BUTTON_HEIGHT);
            blitRect.right = 283;
            blitRect.bottom = (blitRect.top + BUTTON_HEIGHT) | 0;
            backBuffer.drawSurface(this.buttonSurface, blitRect, MENU_BUTTONS.left, MENU_BUTTONS.rows[this.hoveredButton].top);
        }
        if ((readTickCount() | 0) > ((this.lastAnimTick + 200) | 0)) {
            this.lastAnimTick = readTickCount() >>> 0;
            const animIds = this.slotAnimIds;
            const animFrames = this.slotAnimFrames;
            for (let slot = 0; slot < 5; slot++) {
                if ((animIds[slot] | 0) < 0) {
                    animFrames[slot] = 0;
                    const animId = ((readTickCount() | 0) % 26) | 0;  // `| 0` folds a JS -0 remainder to 0
                    let inUse = false;
                    let j = 0;                                // index into slotAnimIds
                    do {
                        if (animIds[j] === animId) {
                            inUse = true;
                        }
                        j = j + 1;
                    } while (j < 5);
                    if (!inUse) {
                        animIds[slot] = animId;
                    }
                } else {
                    animFrames[slot] = (animFrames[slot] + 1) | 0;
                    if ((animFrames[slot] | 0) > 4) {
                        animFrames[slot] = 0;
                        animIds[slot] = -1;
                    }
                }
            }
        }
    }

    // Original: sub_4092a4 at 0x4092a4
    /**
     * Presses the menu button under the point and returns its index + 1, or 0 if none.
     *
     * x and y are read as unsigned 16-bit values; the comparisons against the int32 table are signed.
     * On a button: blits the pressed button, plays ButtonClick.wav and sleeps 250 ms.
     *
     * The result is a MAIN_MENU_BUTTON (application/menuScreens.ts, which acts on it).
     */
    handleMouseDown(x: number, y: number) {
        const my = uint16(y);
        const primarySurf = G.app.getPrimarySurface();
        const mx = uint16(x);
        if (mx <= MENU_BUTTONS.left) {
            return 0;
        }
        if (mx >= MENU_BUTTONS.right) {
            return 0;
        }
        let btnIndex = 0;
        do {
            if (MENU_BUTTONS.rows[btnIndex].top < my && my < MENU_BUTTONS.rows[btnIndex].bottom) {
                const blitRect = new Rect();
                blitRect.left = 0;
                blitRect.top = (Math.imul(btnIndex, BUTTON_HEIGHT) + 210) | 0;
                blitRect.right = 283;
                blitRect.bottom = (blitRect.top + BUTTON_HEIGHT) | 0;
                primarySurf.drawSurface(this.buttonSurface, blitRect,
                    MENU_BUTTONS.left, MENU_BUTTONS.rows[btnIndex].top);
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                Sleep(BUTTON_PRESS_MS);
                return btnIndex + 1;
            }
            btnIndex = btnIndex + 1;
        } while (btnIndex < 5);
        return 0;
    }

    // Original: sub_409380 at 0x409380
    /**
     * Sets the hovered menu button from the point, playing a sound when it changes.
     *
     * x and y are read as unsigned 16-bit values; the comparisons against the int32 table are signed. Takes the
     * last matching button (no early exit), else -1; plays OverButton.wav when it changes to a button.
     */
    handleMouseMove(x: number, y: number) {
        const my = uint16(y);
        let hovered = -1;
        const mx = uint16(x);
        if (mx > MENU_BUTTONS.left && mx < MENU_BUTTONS.right) {
            let i = 0;
            do {
                if (MENU_BUTTONS.rows[i].top < my && my < MENU_BUTTONS.rows[i].bottom) {
                    hovered = i;
                }
                i = (i + 1) | 0;
            } while (i < 5);
        }
        if (hovered !== -1 && this.hoveredButton !== hovered) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hovered;
    }

}

