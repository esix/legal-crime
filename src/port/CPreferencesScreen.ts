// The Preferences screen: player and location name text boxes, view-inset / sound / music sliders, and the
// OK / Cancel buttons (OK saves the settings to "Capone.config").
// The two buttons' rectangles are PREFS_BUTTONS below.
// Original: size 0x288, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
import type { CScrollBar, CTextWidget } from "./classes.ts";
// </imports>

// The settings file.
const CONFIG_FILE_PATH = "Capone.config";

// OK / Cancel button rectangles (inclusive bounds; RECT[2] table at 0x4889a4). The button picture is blitted at
// (left, top).
const PREFS_BUTTONS = [
    { left: 102, top: 535, right: 302, bottom: 577 },   // OK
    { left: 502, top: 535, right: 702, bottom: 577 },   // Cancel
];

// CPreferencesScreen has no vtable; its member functions are methods of this class (create one with new CPreferencesScreen()).
export class CPreferencesScreen {
    // Fields in layout order (runtime/layouts.ts "CPreferencesScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare playerNameInput: CTextWidget;
    declare locationNameInput: CTextWidget;
    declare viewInsetSlider: CScrollBar;
    declare soundVolumeSlider: CScrollBar;
    declare musicVolumeSlider: CScrollBar;
    declare lastSoundVolume: number;
    declare lastMusicVolume: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_432ee0 at 0x432ee0
    // Returns this.
    /** Constructs the two name text boxes and three volume/speed sliders from the app config. */
    initPreferencesScreen(): this {
      this.playerNameInput.initTextWidget();                         // CTextWidget ctor
      this.locationNameInput.initTextWidget();                         // CTextWidget ctor
      this.viewInsetSlider.initScrollBar();                         // CScrollBar ctor
      this.soundVolumeSlider.initScrollBar();                        // CScrollBar ctor
      this.musicVolumeSlider.initScrollBar();                        // CScrollBar ctor
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      const nameInput = this.playerNameInput;
      nameInput.initLayout(0x13, 0x12e, 0x8b, 0x1d4, 2, 0x18);
      nameInput.setText(G.app.getConfig().getPlayerName());
      if (G.playerNameFromCommandLine !== 0) {
        nameInput.setFocused(0);
        nameInput.setNextWidget(nameInput);
        nameInput.setPrevWidget(nameInput);
      } else {
        const nameInput2 = this.playerNameInput;
        nameInput2.setFocused(1);
        const locInput2 = this.locationNameInput;
        nameInput2.setNextWidget(locInput2);
        nameInput2.setPrevWidget(locInput2);
      }
      const locInput = this.locationNameInput;
      locInput.initLayout(9, 0x12e, 0xd4, 0x1d4, 2, 0x18);
      locInput.setText(G.app.getConfig().getLocationName());
      if (G.playerNameFromCommandLine !== 0) {
        locInput.setFocused(1);
        locInput.setNextWidget(locInput);
        locInput.setPrevWidget(locInput);
        G.app.setFocusedWidget(locInput);
      } else {
        const locInput3 = this.locationNameInput;
        locInput3.setFocused(0);
        const nameInput3 = this.playerNameInput;
        locInput3.setNextWidget(nameInput3);
        locInput3.setPrevWidget(nameInput3);
        G.app.setFocusedWidget(nameInput3);
      }
      // Slider #1
      const insetSlider = this.viewInsetSlider;
      insetSlider.setMaxValue(0xc8);
      insetSlider.setStep(0x28);
      insetSlider.setValue((0xc8 - G.app.getConfig().getViewInset()) | 0);
      insetSlider.setBarRect(0x190, 0x1b7, 0x2b2, 0x1cb, 0);
      insetSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      insetSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      insetSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #2
      const soundSlider = this.soundVolumeSlider;
      soundSlider.setMaxValue(0xf);
      soundSlider.setValue(G.app.getConfig().getSoundVolume());
      soundSlider.setBarRect(0x190, 0x122, 0x2b2, 0x136, 0);
      soundSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      soundSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      soundSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #3
      const musicSlider = this.musicVolumeSlider;
      musicSlider.setMaxValue(0xf);
      musicSlider.setValue(G.app.getConfig().getMusicVolume());
      musicSlider.setBarRect(0x190, 0x16c, 0x2b2, 0x180, 0);
      musicSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      musicSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      musicSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      this.lastSoundVolume = soundSlider.getValue() | 0;
      this.lastMusicVolume = musicSlider.getValue() | 0;
      return this;
    }

    // Original: sub_433250 at 0x433250
    // Returns the result of the last text box destructor.
    /** Clears app focus and the surface fields, and destroys the embedded widgets. */
    destroyPreferencesScreen() {
      G.app.setFocusedWidget(0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.musicVolumeSlider.destructSlider();                        // CScrollBar dtor
      this.soundVolumeSlider.destructSlider();                        // CScrollBar dtor
      this.viewInsetSlider.destructSlider();                         // CScrollBar dtor
      this.locationNameInput.destructTextBox();                         // CTextWidget dtor
      return this.playerNameInput.destructTextBox();                  // CTextWidget dtor
    }

    // Original: sub_4332f0 at 0x4332f0
    /** Loads the screen's bitmaps; returns 1 on success, 0 on failure. */
    openScreen() {
      const ok = this.loadSurfaces();
      // 0 if ok == 0, else 1
      return ult(ok, 1) ? 0 : 1;
    }

    // Original: sub_433316 at 0x433316
    // Loads Pics\Preferen.bmp as the background and Pics\PreferBu.bmp as the button surface and hands the button
    // surface to the three sliders. Returns 1, or 0 on failure.
    /** Loads Preferen.bmp and PreferBu.bmp and sets the slider surfaces; returns 1 or 0. */
    loadSurfaces() {
      // "Pics\Preferen.bmp"
      let bmpSurface = loadPictureSurface("Pics\\Preferen.bmp");
      this.backgroundSurface = bmpSurface;
      if (bmpSurface === 0) {
        // "Couldn't load surface Pics\Preferen.bmp"
        appendErrorLog("Couldn't load surface Pics\\Preferen.bmp", 0);
        return 0;
      }
      // "Pics\PreferBu.bmp"
      bmpSurface = loadPictureSurface("Pics\\PreferBu.bmp");
      this.buttonSurface = bmpSurface;
      if (bmpSurface === 0) {
        // "Couldn't load surface Pics\PreferBu.bmp"
        appendErrorLog("Couldn't load surface Pics\\PreferBu.bmp", 0);
        return 0;
      }
      this.viewInsetSlider.setSourceSurface(this.buttonSurface);
      this.soundVolumeSlider.setSourceSurface(this.buttonSurface);
      this.musicVolumeSlider.setSourceSurface(this.buttonSurface);
      return 1;
    }

    // Original: sub_4334b7 at 0x4334b7
    // Updates the three sliders, blits the background and the hovered button, draws the five widgets, pushes changed
    // sound / music values to the app (plus OverButton.wav) and the CD audio, and with the "-name" command-line flag
    // (G.playerNameFromCommandLine) draws string-table text 0xd/0 (and returns 0). Returns the result of the last call (tracked in
    // `result`; callers ignore it).
    /** Draws background, hovered button and widgets; applies changed slider values to app and CD audio. */
    drawScreen() {
      const backBuffer = G.app.getBackBuffer();
      this.viewInsetSlider.autoRepeatPressedButton();
      this.soundVolumeSlider.autoRepeatPressedButton();
      let result: any = this.musicVolumeSlider.autoRepeatPressedButton();
      const srcRect = new Rect();                          // stack-local SDK struct
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x320;
      srcRect.bottom = 0x258;
      if (backBuffer === 0) {
        return result;
      }
      if (this.backgroundSurface === 0) {
        return result;
      }
      if (this.buttonSurface === 0) {
        return result;
      }
      G.app.clearScreen(0, 0, 0);
      let hr;
      hr = backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
      const hovered = this.hoveredButton;
      if (!(hovered < 0)) {
        // drawSurface destination x / y. For hoveredButton >= 2 the original would blit with them unwritten, but that
        // cannot happen: hoveredButton is written only by the ctor (-1) and handleMouseMove (-1/0/1). 0 is only a
        // placeholder.
        let dstX = 0;
        let dstY = 0;
        if (hovered === 0) {
          srcRect.left = 0;
          srcRect.top = 0;
          srcRect.right = 0xc8;
          srcRect.bottom = 0x2a;
          dstX = PREFS_BUTTONS[0].left;
          dstY = PREFS_BUTTONS[0].top;
        } else if (hovered === 1) {
          srcRect.left = 0;
          srcRect.top = 0x54;
          srcRect.right = 0xc8;
          srcRect.bottom = 0x7e;
          dstX = PREFS_BUTTONS[1].left;
          dstY = PREFS_BUTTONS[1].top;
        }
        // buttonSurface is re-read every pass
        hr = backBuffer.drawSurface(this.buttonSurface, srcRect, dstX, dstY);
      }
      const w_10 = this.playerNameInput;
      w_10.draw();                             // CTextWidget slot 0
      const w_58 = this.locationNameInput;
      w_58.draw();                             // CTextWidget slot 0
      const w_a0 = this.viewInsetSlider;
      w_a0.draw();                             // CScrollBar slot 0
      const soundSlider = this.soundVolumeSlider;
      soundSlider.draw();                           // CScrollBar slot 0
      const w_1e0 = this.musicVolumeSlider;
      w_1e0.draw();                           // CScrollBar slot 0
      result = soundSlider.getValue();
      if ((result | 0) !== this.lastSoundVolume) {
        result = soundSlider.getValue();
        this.lastSoundVolume = result | 0;
        G.app.setSoundVolume(result);
        result = G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);   // a preview of the new sound volume
      }
      result = this.musicVolumeSlider.getValue();
      if ((result | 0) !== this.lastMusicVolume) {
        result = this.musicVolumeSlider.getValue();
        this.lastMusicVolume = result | 0;
        result = G.cdAudio.setMusicLevel(result);
      }
      if (G.playerNameFromCommandLine !== 0) {
        const str = G.stringTable.getString(TEXT_GROUP.PREFERENCES, 0);   // "(locked)"
        drawShadowedTextAligned(backBuffer, str, 0x2d0, 0x91, 0x32, 3, 2);
        result = 0;                                          // the original returns ReleaseDC's DD_OK here
      }
      return result;                                         // the result of the last call on the path
    }

    // Original: sub_433705 at 0x433705
    // x and y are read as 16-bit values and compared signed against PREFS_BUTTONS.
    // Returns 0, or 1 after one of the two buttons was pressed (button 0 first writes the settings back to the profile
    // and saves it to "Capone.config").
    /** Focuses a clicked text box, presses OK/Cancel (OK saves config) returning 1, or forwards to sliders. */
    handleMouseDown(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      const primary = G.app.getPrimarySurface();
      if (this.playerNameInput.containsPoint(px, py) !== 0 && G.playerNameFromCommandLine === 0) {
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
      if (this.locationNameInput.containsPoint(px, py) !== 0) {
        const focused2 = G.app.getFocusedWidget();
        if (focused2 !== 0) {
          focused2.setFocused(0);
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
        if (!(r.left > px) && !(px > r.right) && !(py < r.top) && !(py > r.bottom)) {
          G.app.setFocusedWidget(0);
          if (button === 0) {
            const cfg = G.app.getConfig();
            cfg.setPlayerName(this.playerNameInput.getText());
            cfg.setViewInset((0xc8 - this.viewInsetSlider.getValue()) | 0);
            cfg.setSoundVolume(this.soundVolumeSlider.getValue());
            cfg.setMusicVolume(this.musicVolumeSlider.getValue());
            cfg.setLocationName(this.locationNameInput.getText());
            cfg.saveConfigFile(CONFIG_FILE_PATH);
          }
          const srcRect = new Rect();                      // stack-local SDK struct
          srcRect.left = 0;
          srcRect.top = (Math.imul(button, 0x54) + 0x2a) | 0;
          srcRect.right = 0xc8;
          srcRect.bottom = (srcRect.top + 0x2a) | 0;
          primary.drawSurface(this.buttonSurface, srcRect, PREFS_BUTTONS[button].left, PREFS_BUTTONS[button].top);
          Sleep(0xfa);
          return 1;
        }
        button = button + 1;
      } while (button < 2);
      if (this.viewInsetSlider.handleMouseDown(px, py) === 0) {
        if (this.soundVolumeSlider.handleMouseDown(px, py) === 0) {
          this.musicVolumeSlider.handleMouseDown(px, py);
        }
      }
      return 0;
    }

    // Original: sub_433986 at 0x433986
    // x and y are read as 16-bit values. Returns the last slider's result.
    /** Forwards a mouse-button release (x, y, 1) to the three sliders. */
    handleMouseUp(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      this.viewInsetSlider.dragThumb(px, py, 1);
      this.soundVolumeSlider.dragThumb(px, py, 1);
      return this.musicVolumeSlider.dragThumb(px, py, 1);
    }

    // Original: sub_4339e7 at 0x4339e7
    // x and y are read as 16-bit values. Hit-tests the 2 PREFS_BUTTONS (the last hit wins), plays OverButton.wav
    // when the hovered button changes to another button, stores it and forwards (x, y, 0) to the three sliders.
    // Returns the last slider's result.
    /** Updates the hovered button (sound on change) and forwards the move to the three sliders. */
    handleMouseMove(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      let hovered = -1;
      let i = 0;
      do {
        const r = PREFS_BUTTONS[i];
        if (!(r.left > px) && !(px > r.right) && !(py < r.top) && !(py > r.bottom)) {
          hovered = i;
        }
        i = (i + 1) | 0;
      } while (ult(i, 2));
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
      }
      this.hoveredButton = hovered;
      this.viewInsetSlider.dragThumb(px, py, 0);
      this.soundVolumeSlider.dragThumb(px, py, 0);
      return this.musicVolumeSlider.dragThumb(px, py, 0);
    }

}

