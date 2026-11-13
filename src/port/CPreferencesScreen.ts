// The Preferences screen: player and location name text boxes, view-inset / sound / music sliders, and the
// OK / Cancel buttons (OK saves the settings to "Capone.config").
// The two buttons' rectangles are PREFS_BUTTONS below.
// Original: size 0x288, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { MAX_VOLUME_LEVEL } from "./application/sound.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { CONFIG_FILE_PATH, CScrollBar, CTextWidget, MAX_VIEW_INSET, Rect } from "./classes.ts";
import { ALIGNED_TEXT_COLOR, FONT, showShadowedTextAligned } from "./textStyle.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// OK / Cancel button rectangles (inclusive bounds; RECT[2] table at 0x4889a4). The button picture is blitted at
// (left, top).
const PREFS_BUTTONS = [
    { left: 102, top: 535, right: 302, bottom: 577 },   // OK
    { left: 502, top: 535, right: 702, bottom: 577 },   // Cancel
];

/**
 * Places a horizontal preferences slider: its bar from x 400 to 690 and barTop to barTop + 20, and the thumb and
 * step-button pictures (the same for the three sliders).
 *
 * Split from: CPreferencesScreen.initPreferencesScreen (sub_432ee0), which writes it out three times.
 */
function placeSlider(slider: CScrollBar, barTop: number) {
    slider.setBarRect(400, barTop, 690, (barTop + 20) | 0, 0);
    slider.setThumbSrcRect(40, 168, 60, 188);
    slider.setDecButtonSrcRects(0, 168, 20, 188, 20);
    slider.setIncButtonSrcRects(60, 168, 80, 188, 20);
}

// CPreferencesScreen has no vtable; its member functions are methods of this class (create one with new
// CPreferencesScreen()).
export class CPreferencesScreen {
    backgroundSurface: Surface | 0 = 0;      // +0x00
    buttonSurface: Surface | 0 = 0;          // +0x04
    palette = 0;                             // +0x08 only zeroed by the constructor
    hoveredButton = 0;                       // +0x0c -1 none, else the button index
    playerNameInput = new CTextWidget();     // +0x10 CTextWidget
    locationNameInput = new CTextWidget();   // +0x58 CTextWidget
    viewInsetSlider = new CScrollBar();      // +0xa0 CScrollBar
    soundVolumeSlider = new CScrollBar();    // +0x140 CScrollBar
    musicVolumeSlider = new CScrollBar();    // +0x1e0 CScrollBar
    lastSoundVolume = 0;                     // +0x280
    lastMusicVolume = 0;                     // +0x284

    // Original: sub_432ee0 at 0x432ee0
    /**
     * Constructor (CPreferencesScreen): constructs the two name text boxes and three volume/speed sliders from the app
     * config.
     */
    initPreferencesScreen(): this {
        this.playerNameInput.initTextWidget();
        this.locationNameInput.initTextWidget();
        this.viewInsetSlider.initScrollBar();
        this.soundVolumeSlider.initScrollBar();
        this.musicVolumeSlider.initScrollBar();
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.hoveredButton = -1;
        const nameInput = this.playerNameInput;
        nameInput.configureTextBox(19, 302, 139, 468, FONT.ARIAL24_BOLD, 24);
        nameInput.setText(G.app.getConfig().getPlayerName());
        if (G.playerNameFromCommandLine !== 0) {
            nameInput.setFocused(0);
            nameInput.setNextWidget(nameInput);
            nameInput.setPrevWidget(nameInput);
        } else {
            nameInput.setFocused(1);
            nameInput.setNextWidget(this.locationNameInput);
            nameInput.setPrevWidget(this.locationNameInput);
        }
        const locInput = this.locationNameInput;
        locInput.configureTextBox(9, 302, 212, 468, FONT.ARIAL24_BOLD, 24);
        locInput.setText(G.app.getConfig().getLocationName());
        if (G.playerNameFromCommandLine !== 0) {
            locInput.setFocused(1);
            locInput.setNextWidget(locInput);
            locInput.setPrevWidget(locInput);
            G.app.setFocusedWidget(locInput);
        } else {
            locInput.setFocused(0);
            locInput.setNextWidget(nameInput);
            locInput.setPrevWidget(nameInput);
            G.app.setFocusedWidget(nameInput);
        }
        // Slider #1
        const insetSlider = this.viewInsetSlider;
        insetSlider.setMaxValue(MAX_VIEW_INSET);
        insetSlider.setStep(40);
        insetSlider.setValue((MAX_VIEW_INSET - G.app.getConfig().getViewInset()) | 0);
        placeSlider(insetSlider, 439);
        // Slider #2
        const soundSlider = this.soundVolumeSlider;
        soundSlider.setMaxValue(MAX_VOLUME_LEVEL);
        soundSlider.setValue(G.app.getConfig().getSoundVolume());
        placeSlider(soundSlider, 290);
        // Slider #3
        const musicSlider = this.musicVolumeSlider;
        musicSlider.setMaxValue(MAX_VOLUME_LEVEL);
        musicSlider.setValue(G.app.getConfig().getMusicVolume());
        placeSlider(musicSlider, 364);
        this.lastSoundVolume = soundSlider.getValue() | 0;
        this.lastMusicVolume = musicSlider.getValue() | 0;
        return this;
    }

    // Original: sub_433250 at 0x433250
    /** Destructor (CPreferencesScreen): clears app focus and the surface fields, and destroys the embedded widgets. */
    destroyPreferencesScreen() {
        G.app.setFocusedWidget(0);
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.musicVolumeSlider.destructSlider();                        // CScrollBar dtor
        this.soundVolumeSlider.destructSlider();                        // CScrollBar dtor
        this.viewInsetSlider.destructSlider();                         // CScrollBar dtor
        this.locationNameInput.destructTextBox();                         // CTextWidget dtor
        this.playerNameInput.destructTextBox();                  // CTextWidget dtor
    }

    // Original: sub_4332f0 at 0x4332f0
    /** Loads the screen's bitmaps; returns 1 on success, 0 on failure. */
    openScreen(): 0 | 1 {
        const ok = this.loadSurfaces();
        return ok !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_433316 at 0x433316
    /**
     * Loads Preferen.bmp and PreferBu.bmp and sets the slider surfaces; returns 1 or 0.
     *
     * Both are in Pics\: Preferen.bmp is the background, PreferBu.bmp the button surface, which the three sliders get.
     * 0 means a load failed.
     */
    loadSurfaces(): 0 | 1 {
        let bmpSurface = loadPictureSurface("Pics\\Preferen.bmp");
        this.backgroundSurface = bmpSurface;
        if (bmpSurface === 0) {
            appendErrorLog("Couldn't load surface Pics\\Preferen.bmp", 0);
            return 0;
        }
        bmpSurface = loadPictureSurface("Pics\\PreferBu.bmp");
        this.buttonSurface = bmpSurface;
        if (bmpSurface === 0) {
            appendErrorLog("Couldn't load surface Pics\\PreferBu.bmp", 0);
            return 0;
        }
        this.viewInsetSlider.setSourceSurface(this.buttonSurface);
        this.soundVolumeSlider.setSourceSurface(this.buttonSurface);
        this.musicVolumeSlider.setSourceSurface(this.buttonSurface);
        return 1;
    }

    // Original: sub_4334b7 at 0x4334b7
    /**
     * Draws background, hovered button and widgets; applies changed slider values to app and CD audio.
     *
     * The three sliders are updated first; there are five widgets; a changed sound value also plays OverButton.wav.
     * With the "-name" command-line flag (G.playerNameFromCommandLine) it also draws string-table text 0xd/0.
     */
    drawScreen() {
        const backBuffer = G.app.getBackBuffer();
        this.viewInsetSlider.autoRepeatPressedButton();
        this.soundVolumeSlider.autoRepeatPressedButton();
        this.musicVolumeSlider.autoRepeatPressedButton();
        const srcRect = new Rect();                          // stack-local SDK struct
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
        G.app.clearScreen(0, 0, 0);
        backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
        const hovered = this.hoveredButton;
        if (hovered >= 0) {
            // drawSurface destination x / y. For hoveredButton >= 2 the original would blit with them unwritten, but
            // that cannot happen: hoveredButton is written only by the ctor (-1) and handleMouseMove (-1/0/1). 0 is
            // only a placeholder.
            let dstX = 0;
            let dstY = 0;
            if (hovered === 0) {
                srcRect.left = 0;
                srcRect.top = 0;
                srcRect.right = 200;
                srcRect.bottom = BUTTON_HEIGHT;
                dstX = PREFS_BUTTONS[0].left;
                dstY = PREFS_BUTTONS[0].top;
            } else if (hovered === 1) {
                srcRect.left = 0;
                srcRect.top = 2 * BUTTON_HEIGHT;
                srcRect.right = 200;
                srcRect.bottom = 3 * BUTTON_HEIGHT;
                dstX = PREFS_BUTTONS[1].left;
                dstY = PREFS_BUTTONS[1].top;
            }
            backBuffer.drawSurface(this.buttonSurface, srcRect, dstX, dstY);
        }
        this.playerNameInput.draw();
        this.locationNameInput.draw();
        this.viewInsetSlider.draw();
        const soundSlider = this.soundVolumeSlider;
        soundSlider.draw();
        this.musicVolumeSlider.draw();
        const soundVolume = soundSlider.getValue();
        if ((soundVolume | 0) !== this.lastSoundVolume) {
            this.lastSoundVolume = soundVolume | 0;
            G.app.setSoundVolume(soundVolume);
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);   // a preview of the new sound volume
        }
        const musicVolume = this.musicVolumeSlider.getValue();
        if ((musicVolume | 0) !== this.lastMusicVolume) {
            this.lastMusicVolume = musicVolume | 0;
            G.cdAudio.setMusicLevel(musicVolume);
        }
        if (G.playerNameFromCommandLine !== 0) {
            const str = G.stringTable.getString(TEXT_GROUP.PREFERENCES, 0);   // "(locked)"
            showShadowedTextAligned(str, 720, 145, 50, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
        }
    }

    // Original: sub_433705 at 0x433705
    /**
     * Focuses a clicked text box, presses OK/Cancel (OK saves config) returning 1, or forwards to sliders.
     *
     * x and y are read as 16-bit values and compared signed against PREFS_BUTTONS.
     * Returns 0, or 1 after one of the two buttons was pressed (button 0 first writes the settings back to the profile
     * and saves it to "Capone.config").
     */
    handleMouseDown(x: number, y: number) {
        const px = uint16(x);
        const py = uint16(y);
        const primary = G.app.getPrimarySurface();
        if (this.playerNameInput.containsPoint(px, py) && G.playerNameFromCommandLine === 0) {
            const focused = G.app.getFocusedWidget();
            if (focused !== 0) {
                focused.setFocused(0);
            }
            const nameInput = this.playerNameInput;
            G.app.setFocusedWidget(nameInput);
            nameInput.setFocused(1);
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            return 0;
        }
        if (this.locationNameInput.containsPoint(px, py)) {
            const focused = G.app.getFocusedWidget();
            if (focused !== 0) {
                focused.setFocused(0);
            }
            const locInput = this.locationNameInput;
            G.app.setFocusedWidget(locInput);
            locInput.setFocused(1);
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            return 0;
        }
        let button = 0;
        do {
            const r = PREFS_BUTTONS[button];
            if (r.left <= px && px <= r.right && py >= r.top && py <= r.bottom) {
                G.app.setFocusedWidget(0);
                if (button === 0) {
                    const cfg = G.app.getConfig();
                    cfg.setPlayerName(this.playerNameInput.getText());
                    cfg.setViewInset((MAX_VIEW_INSET - this.viewInsetSlider.getValue()) | 0);
                    cfg.setSoundVolume(this.soundVolumeSlider.getValue());
                    cfg.setMusicVolume(this.musicVolumeSlider.getValue());
                    cfg.setLocationName(this.locationNameInput.getText());
                    cfg.saveConfigFile(CONFIG_FILE_PATH);
                }
                const srcRect = new Rect();                      // stack-local SDK struct
                srcRect.left = 0;
                srcRect.top = (Math.imul(button, 2 * BUTTON_HEIGHT) + BUTTON_HEIGHT) | 0;
                srcRect.right = 200;
                srcRect.bottom = (srcRect.top + BUTTON_HEIGHT) | 0;
                primary.drawSurface(this.buttonSurface, srcRect, PREFS_BUTTONS[button].left, PREFS_BUTTONS[button].top);
                Sleep(BUTTON_PRESS_MS);
                return 1;
            }
            button = button + 1;
        } while (button < 2);
        if (this.viewInsetSlider.handleMouseDown(px, py) === 0 &&
            this.soundVolumeSlider.handleMouseDown(px, py) === 0) {
            this.musicVolumeSlider.handleMouseDown(px, py);
        }
        return 0;
    }

    // Original: sub_433986 at 0x433986
    /**
     * Forwards a mouse-button release (x, y, 1) to the three sliders.
     *
     * x and y are read as 16-bit values.
     */
    handleMouseUp(x: number, y: number) {
        const px = uint16(x);
        const py = uint16(y);
        this.viewInsetSlider.dragThumb(px, py, 1);
        this.soundVolumeSlider.dragThumb(px, py, 1);
        this.musicVolumeSlider.dragThumb(px, py, 1);
    }

    // Original: sub_4339e7 at 0x4339e7
    /**
     * Updates the hovered button (sound on change) and forwards the move to the three sliders.
     *
     * x and y are read as 16-bit values. Hit-tests the 2 PREFS_BUTTONS (the last hit wins), plays OverButton.wav
     * when the hovered button changes to another button, stores it and forwards (x, y, 0) to the three sliders.
     */
    handleMouseMove(x: number, y: number) {
        const px = uint16(x);
        const py = uint16(y);
        let hovered = -1;
        let i = 0;
        do {
            const r = PREFS_BUTTONS[i];
            if (r.left <= px && px <= r.right && py >= r.top && py <= r.bottom) {
                hovered = i;
            }
            i = (i + 1) | 0;
        } while (i < 2);
        if (hovered !== -1 && this.hoveredButton !== hovered) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hovered;
        this.viewInsetSlider.dragThumb(px, py, 0);
        this.soundVolumeSlider.dragThumb(px, py, 0);
        this.musicVolumeSlider.dragThumb(px, py, 0);
    }

}

