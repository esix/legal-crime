// The licence-number screen: seven numeric input fields in a focus ring; when the numbers pass the checksum the
// Save button appears and writes them to LCData.bin; "Not now" sets the low word of G.versionAndUnlicensedFlag
// instead. Either button goes on to the start-net screen (menuScreens.ts handleLicenceScreenClick); there is no way
// back to the main menu.
// Original: size 0x228, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { cbyte, setLo16, uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { atol, crtVecCtor, crtVecDtor, format, strcmp } from "./crt.ts";
import { writeTextFile } from "./gameFiles.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, ALIGN_CENTER, FONT, showShadowedTextAligned } from "./textStyle.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import { CTextWidget, LICENCE_CHECKSUM_MODULUS, LICENCE_ID_FIRST_CHECKED, Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// The two button boxes { left, top, right, bottom } on the screen (compared exclusively), in one row; their pictures
// are drawn at their left, top. Button 0 saves the licence (only while it is valid), button 1 goes on without one.
const SAVE_BUTTON = { left: 102, top: 535, right: 300, bottom: 577 };
const NO_LICENCE_BUTTON = { left: 502, top: 535, right: 700, bottom: 577 };

// Original: sub_45d060 at 0x45d060
/**
 * Destroys CLicenceScreen's array of 7 embedded CTextWidgets.
 *
 * The vector destructor of the screen's array of 7 CTextWidgets (a JS Array); only destroyLicenceScreen calls it.
 */
function destroyLicenceTextWidgets(widgets: CTextWidget[]): void {
    // element destructor: CTextWidget.destroyArrayElement
    crtVecDtor(widgets, 0x48, 7, (widget: CTextWidget, flags: number) => widget.destroyArrayElement(flags));
}

// CLicenceScreen has no vtable; its member functions are methods of this class (create one with new CLicenceScreen()).
export class CLicenceScreen {
    backgroundSurface: Surface | 0 = 0;                                  // +0x00
    buttonSurface: Surface | 0 = 0;                                      // +0x04
    palette = 0;                                                         // +0x08 only zeroed by the constructor
    hoveredButton = 0;                                                   // +0x0c -1 none, else the button index
    isLicenceValid = 0;                                                  // +0x10
    licenceNumbers = new Int32Array(7);                                  // +0x14 int32[7]
    numberInputs = Array.from({ length: 7 }, () => new CTextWidget());   // +0x30 CTextWidget[7]

    // Original: sub_45c600 at 0x45c600
    /**
     * Constructor (CLicenceScreen): builds the 7 licence input fields in a focus ring and clears state.
     *
     * The fields are a CTextWidget array (vector ctor) at x 404 and y 182 + 44*i, linked 0→1→…→6→0, with element 0
     * focused; the state cleared is the surfaces, the hover, the valid flag and the 7 licence numbers.
     */
    initLicenceScreen(): this {
        // CTextWidget ctor on each of the 7 fields
        crtVecCtor(this.numberInputs, 0x48, 7, (widget: CTextWidget) => widget.initTextWidget(), 0);
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.hoveredButton = -1;
        this.isLicenceValid = 0;
        let i = 0;
        do {
            this.licenceNumbers[i] = 0;
            i = i + 1;
        } while (i < 7);
        // char buffer, 0x14 bytes
        const emptyText = format("0");
        // The fields at x 404, y 182 + 44 * field, in a focus ring; field 0 has the focus. (Written out per field
        // in the original.)
        for (let field = 0; field < 7; field++) {
            const input = this.numberInputs[field];
            input.configureTextBox(11, 404, (182 + Math.imul(field, 44)) | 0, 180, FONT.ARIAL24_BOLD, 24);
            input.setText(emptyText);
            input.setFocused(field === 0 ? 1 : 0);
            input.setNextWidget(this.numberInputs[(field + 1) % 7]);
            input.setPrevWidget(this.numberInputs[(field + 6) % 7]);
        }
        G.app.setFocusedWidget(this.numberInputs[0]);
        return this;
    }

    // Original: sub_45c8b1 at 0x45c8b1
    /** Destructor (CLicenceScreen): clears both surface fields, then destroys the seven embedded input widgets. */
    destroyLicenceScreen() {
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        destroyLicenceTextWidgets(this.numberInputs);
        return;
    }

    // Original: sub_45c920 at 0x45c920
    /** Loads the licence screen surfaces; returns 1 on success, 0 on failure. */
    openScreen(): 0 | 1 {
        const loaded = this.loadSurfaces();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_45c946 at 0x45c946
    /**
     * Loads Licence.bmp and LicencB.bmp surfaces (and palette); returns 1 or 0.
     *
     * Both are in Pics\: Licence.bmp becomes backgroundSurface, LicencB.bmp buttonSurface. 0 means a load failed.
     */
    loadSurfaces(): 0 | 1 {
        let surf = loadPictureSurface("Pics\\Licence.bmp");
        this.backgroundSurface = surf;
        if (surf === 0) {
            appendErrorLog("Couldn't load surface Pics\\Licence.bmp", 0);
            return 0;
        }
        surf = loadPictureSurface("Pics\\LicencB.bmp");
        this.buttonSurface = surf;
        if (surf === 0) {
            appendErrorLog("Couldn't load surface Pics\\LicencB.bmp", 0);
            return 0;
        }
        return 1;
    }

    // Original: sub_45cab2 at 0x45cab2
    /**
     * Draws background and fields, parses licence numbers and updates the valid flag.
     *
     * Blits the background; for each of the 7 fields parses its text with atol into licenceNumbers[i], re-formats it
     * with "%ld" and writes the result back into the field when it differs (unless both the number is 0 and the text
     * is empty), and draws the field. Then recomputes isLicenceValid from the checksum, blits the accept button (if
     * valid) and the hovered button, and draws string-table text 0xa/0.
     */
    drawScreen() {
        const backBuffer = G.app.getBackBuffer();
        const srcRect = new Rect();
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = SCREEN_W;
        srcRect.bottom = SCREEN_H;
        if (backBuffer === 0) {
            return;
        }
        if (this.backgroundSurface === 0) {
            return;
        }
        if (this.buttonSurface === 0) {
            return;
        }
        backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
        // Parse each field into licenceNumbers, normalise its text ("%ld" of the number, unless both are empty / 0)
        // and draw it.
        let numText = "";                                  // char buffer, 0x14 bytes
        for (let i = 0; i < 7; i++) {
            const input = this.numberInputs[i];
            const n = atol(input.getText());
            this.licenceNumbers[i] = n | 0;
            numText = format("%ld", n);
            if (strcmp(numText, input.getText()) !== 0 &&
                (this.licenceNumbers[i] !== 0 || cbyte(input.getText(), 0) !== 0)) {
                input.setText(numText);
            }
            input.draw();
        }
        // Valid: the first number is at least LICENCE_ID_FIRST_CHECKED (the original also tests > 999, which is
        // redundant), and the last is the checksum of numbers 1..5 (odd-numbered ones weighted 10) modulo
        // LICENCE_CHECKSUM_MODULUS.
        const first = this.licenceNumbers[0];
        let valid = false;
        if (first > 999 && !(first < LICENCE_ID_FIRST_CHECKED)) {
            let checksum = 0;
            for (let k = 1; k < 6; k++) {
                const v = this.licenceNumbers[k];
                if ((k & 1) === 0) {
                    checksum = (checksum + v) | 0;
                } else {
                    checksum = (checksum + Math.imul(v, 10)) | 0;
                }
            }
            if (checksum > 0) {
                checksum = (checksum % LICENCE_CHECKSUM_MODULUS) | 0;
                if (this.licenceNumbers[6] === checksum) {
                    this.isLicenceValid = 1;
                    valid = true;
                }
            }
        }
        if (!valid) {
            this.isLicenceValid = 0;
        }
        if (this.isLicenceValid !== 0) {
            srcRect.left = 0;
            srcRect.top = 0;
            srcRect.right = 198;
            srcRect.bottom = BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, srcRect, SAVE_BUTTON.left, SAVE_BUTTON.top);
        }
        const hovered = this.hoveredButton;
        if (hovered === 0) {
            srcRect.left = 0;
            srcRect.top = BUTTON_HEIGHT;
            srcRect.right = 198;
            srcRect.bottom = 2 * BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, srcRect, SAVE_BUTTON.left, SAVE_BUTTON.top);
        } else if (hovered === 1) {
            srcRect.left = 0;
            srcRect.top = 2 * BUTTON_HEIGHT;
            srcRect.right = 198;
            srcRect.bottom = 3 * BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, srcRect, NO_LICENCE_BUTTON.left, NO_LICENCE_BUTTON.top);
        }
        const str = G.stringTable.getString(TEXT_GROUP.LICENCE, 0);   // "For a license number contact http://www.byteench..."
        showShadowedTextAligned(str, 400, 580, 780, FONT.ARIAL16_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.YELLOW);
    }

    // Original: sub_45cd91 at 0x45cd91
    /**
     * Focuses a clicked field, or handles OK (writes LCData.bin, returns 1) and Cancel (returns 2).
     *
     * x and y are used as unsigned 16-bit values.
     * A click on one of the 7 fields moves the focus to it (returns 0). Otherwise, inside y∈(535,577): button 0
     * (x∈(102,300), only when isLicenceValid is set) writes the 7 numbers to "LCData.bin" and returns 1 (0 if the
     * file cannot be written); button 1 (x∈(502,700)) sets the low word of G.versionAndUnlicensedFlag to 1 and
     * returns 2. Anything else returns 0.
     */
    handleMouseDown(x: number, y: number) {
        const primary = G.app.getPrimarySurface();
        const my = uint16(y);
        const mx = uint16(x);
        let i = 0;
        do {
            if (this.numberInputs[i].containsPoint(mx, my)) {
                const focused = G.app.getFocusedWidget();
                if (focused !== 0) {
                    focused.setFocused(0);
                }
                const input = this.numberInputs[i];
                G.app.setFocusedWidget(input);
                input.setFocused(1);
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                return 0;
            }

            i = i + 1;
        } while (i < 7);
        let coord = uint16(y);
        if (coord <= SAVE_BUTTON.top) {
            return 0;
        }
        if (coord >= SAVE_BUTTON.bottom) {
            return 0;
        }
        if (this.isLicenceValid !== 0) {
            coord = uint16(x);
            if (coord > SAVE_BUTTON.left && coord < SAVE_BUTTON.right) {
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                const srcRect = new Rect();
                srcRect.left = 0;
                srcRect.top = 3 * BUTTON_HEIGHT;
                srcRect.right = 198;
                srcRect.bottom = 4 * BUTTON_HEIGHT;
                primary.drawSurface(this.buttonSurface, srcRect, SAVE_BUTTON.left, SAVE_BUTTON.top);
                const text = format("%ld %ld %ld %ld %ld %ld %ld\n", this.licenceNumbers[0], this.licenceNumbers[1], this.licenceNumbers[2],
                    this.licenceNumbers[3], this.licenceNumbers[4], this.licenceNumbers[5], this.licenceNumbers[6]);
                if (!writeTextFile("LCData.bin", text)) {
                    return 0;
                }
                Sleep(BUTTON_PRESS_MS);
                return 1;
            }
        }
        coord = uint16(x);
        if (coord <= NO_LICENCE_BUTTON.left) {
            return 0;
        }
        if (coord >= NO_LICENCE_BUTTON.right) {
            return 0;
        }
        G.versionAndUnlicensedFlag = setLo16(G.versionAndUnlicensedFlag, 1);
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        const srcRect = new Rect();
        srcRect.left = 0;
        srcRect.top = 4 * BUTTON_HEIGHT;
        srcRect.right = 198;
        srcRect.bottom = 5 * BUTTON_HEIGHT;
        primary.drawSurface(this.buttonSurface, srcRect, NO_LICENCE_BUTTON.left, NO_LICENCE_BUTTON.top);
        Sleep(BUTTON_PRESS_MS);
        return 2;
    }

    // Original: sub_45cfb0 at 0x45cfb0
    /**
     * Tracks the hovered button and plays a sound when it changes.
     *
     * x and y are used as unsigned 16-bit values. Hit-tests the two buttons inside y∈(535,577): button 0
     * x∈(102,300) only when isLicenceValid is set, button 1 x∈(502,700) (tested after button 0, so it wins).
     * Plays OverButton.wav when the hovered button changes to another button and stores the result (-1 none) in
     * hoveredButton.
     */
    handleMouseMove(x: number, y: number) {
        const mx = uint16(x);
        let hover = -1;
        const my = uint16(y);
        if (my > SAVE_BUTTON.top && my < SAVE_BUTTON.bottom) {
            if (this.isLicenceValid !== 0 && mx > SAVE_BUTTON.left && mx < SAVE_BUTTON.right) {
                hover = 0;
            }

            if (mx > NO_LICENCE_BUTTON.left && mx < NO_LICENCE_BUTTON.right) {
                hover = 1;
            }
        }
        if (hover !== -1 && this.hoveredButton !== hover) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hover;
        return;
    }

}

