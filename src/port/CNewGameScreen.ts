// The new-game (host lobby) screen: option spinners, the joined-player and map lists, the player info and
// game description inputs; announces the hosted game on the network and keeps the player list current.
// Original: size 0x510, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, localRef, ref, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, CreateSolidBrush, DeleteObject, FillRect, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDatagram, CDib, CInfoWindow, CPacket } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, sprintf, strcpy, strlen } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { drawShadowedTextAligned, formatNumberWithSpaces } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// CNewGameScreen has no vtable; its member functions are methods of this class (create one with new CNewGameScreen()).
export class CNewGameScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41eef0 at 0x41eef0
    /** Returns the game key, the second value from server message 0x7c (-1 until received). */
    getRegisteredGameKey() {
      return this.registeredGameKey;
    }

    // Original: sub_41ef10 at 0x41ef10
    /** Returns the peer id from server message 0x7c (-1 until received). */
    getRegisteredPeerId() {
      return this.registeredPeerId;
    }

    // Original: sub_41f0e0 at 0x41f0e0
    // Returns the embedded CLobbyPlayerList (the wrapper object; its CList is its field_0x0).
    /** Returns the embedded joined-player list object. */
    getPlayerEntryList() {
      return this.playerEntries;
    }

    // Original: sub_41f100 at 0x41f100
    /** Returns the tick-box toggle state. */
    isTickBoxChecked() {
      return this.tickBoxState;
    }

    // Original: sub_41f120 at 0x41f120
    /** Returns spinner #4's value multiplied by 50000. */
    getStartingMoney() {
      const value = this.startingMoneySpinner.getValue();
      return Math.imul(value, 0xc350);
    }

    // Original: sub_424360 at 0x424360
    // Returns this.
    /** Constructor: builds the widgets and lists and initializes all screen fields. */
    initNewGameScreen(): any {
      this.maxPlayersSpinner.initScrollBar();
      this.newGameOptionSpinner.initScrollBar();
      this.playerListScrollBar.initScrollBar();
      this.mapListScrollBar.initScrollBar();
      this.playerInfoTextInput.initTextWidget();
      this.startingMoneySpinner.initScrollBar();
      this.playerEntries.initObjList();
      this.mapList.initMapList();
      this.gameDescriptionInput.initTextWidget();
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      if (uint16(G.data_476970) !== 0) {
        const optSpinOff = this.newGameOptionSpinner;
        optSpinOff.setMaxValue(0);
        optSpinOff.setValue(0);
      } else {
        const optSpinOn = this.newGameOptionSpinner;
        optSpinOn.setMaxValue(4);
        const config = G.data_477994.getConfig();
        const option = config.getNewGameOption();
        optSpinOn.setValue(option);
      }
      const optSpin = this.newGameOptionSpinner;
      optSpin.setBarRect(ro_i32(0x480cdc), ro_i32(0x480ce0), ro_i32(0x480ce4), ro_i32(0x480ce8), 0);
      optSpin.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      optSpin.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      optSpin.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const playersSpin = this.maxPlayersSpinner;
      playersSpin.setMaxValue(0x14);
      playersSpin.setValue(0x14);
      playersSpin.setMinValue(2);
      playersSpin.setBarRect(ro_i32(0x480c9c), ro_i32(0x480ca0), ro_i32(0x480ca4), ro_i32(0x480ca8), 0);
      playersSpin.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      playersSpin.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      playersSpin.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const playerBar = this.playerListScrollBar;
      playerBar.setMaxValue(0);
      playerBar.setValue(0);
      playerBar.setStep(6);
      playerBar.setVertical(1);
      playerBar.setBarRect(0x2f0, 0x93, 0x304, 0x116, 1);
      playerBar.setThumbSrcRect(0x28, 0x150, 0x3c, 0x167);
      playerBar.setDecButtonSrcRects(0, 0x150, 0x14, 0x168, 0x14);
      playerBar.setIncButtonSrcRects(0x3c, 0x150, 0x50, 0x164, 0x14);

      const mapBar = this.mapListScrollBar;
      mapBar.setMaxValue(0);
      mapBar.setValue(0);
      mapBar.setStep(6);
      mapBar.setVertical(1);
      mapBar.setBarRect(0x2f0, 0x152, 0x304, 0x1d6, 1);
      mapBar.setThumbSrcRect(0x28, 0x150, 0x3c, 0x167);
      mapBar.setDecButtonSrcRects(0, 0x150, 0x14, 0x168, 0x14);
      mapBar.setIncButtonSrcRects(0x3c, 0x150, 0x50, 0x164, 0x14);

      const moneySpin = this.startingMoneySpinner;
      moneySpin.setMaxValue(0x14);
      moneySpin.setValue(4);
      moneySpin.setBarRect(ro_i32(0x480d7c), ro_i32(0x480d80), ro_i32(0x480d84), ro_i32(0x480d88), 0);
      moneySpin.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      moneySpin.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      moneySpin.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const infoInput = this.playerInfoTextInput;
      infoInput.initLayout(0x28, ro_i32(0x480cac), ro_i32(0x480cb0), (ro_i32(0x480cb4) - ro_i32(0x480cac)) | 0, 0x66,
        (ro_i32(0x480cb8) - ro_i32(0x480cb0)) | 0);
      infoInput.setScrollWhenFull(1);
      infoInput.setText(0x480d9c);
      infoInput.setFocused(1);
      const descInput = this.gameDescriptionInput;
      infoInput.setNextWidget(descInput);
      infoInput.setPrevWidget(descInput);
      G.data_477994.setFocusedWidget(infoInput);
      if (G.data_4779b0 !== 0) {
        const title0 = G.data_4a0cc0.getString(0xc, 0);
        sprintf(this.titleText, title0);
      } else {
        const title1 = G.data_4a0cc0.getString(0xc, 1);
        sprintf(this.titleText, title1);
      }
      this.hoveredButton = -1;
      this.pruneCounter = 0;
      this.localPlayerId = 0;
      this.registeredPeerId = -1;
      this.registeredGameKey = -1;
      this.isAnnounceDirty = 1;
      this.canStartGame = 0;
      this.hasSelectedPlayer = 0;
      this.lastAnnounceTick = -5000;
      this.lastStatusTick = -5000;
      this.tickBoxState = 1;
      const descEdit = this.gameDescriptionInput;
      descEdit.initLayout(0x26, 0xb7, 0x1eb, 0x24e, 0x66, 0x18);
      descEdit.setScrollWhenFull(0);
      descEdit.setText(0x480d9c);
      descEdit.setFocused(0);
      const infoEdit = this.playerInfoTextInput;
      descEdit.setNextWidget(infoEdit);
      descEdit.setPrevWidget(infoEdit);
      this.lastDescriptionLength = 0;
      this.isJoinRequestSent = 0;
      return this;
    }

    // Original: sub_424880 at 0x424880
    // Returns the result of the last scroll bar's destructor.
    /** Destructor: clears focus, releases surfaces/palette, destroys widgets and lists. */
    destroyNewGameScreen() {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surface = this.backgroundSurface;
      if (surface !== 0) {
        surface.release();
        this.backgroundSurface = 0;
      }
      surface = this.buttonSurface;
      if (surface !== 0) {
        surface.release();
        this.buttonSurface = 0;
      }
      if (this.palette !== 0) {
        if (primary !== 0) {
          primary.setPalette(0);
        }
        const pal = this.palette;
        pal.release();
        this.palette = 0;
      }
      this.gameDescriptionInput.destructTextBox();
      this.mapList.clearMaps();
      this.playerEntries.destroyObjList();
      this.startingMoneySpinner.destructSlider();
      this.playerInfoTextInput.destructTextBox();
      this.mapListScrollBar.destructSlider();
      this.playerListScrollBar.destructSlider();
      this.newGameOptionSpinner.destructSlider();
      return this.maxPlayersSpinner.destructSlider();
    }

    // Original: sub_424950 at 0x424950
    // The argument is never read. If the map list fails to load, logs "Game map list loading failed!".
    /** Loads the game map list then the screen bitmaps; returns 1 on success, 0 on failure. */
    loadMapListAndBitmaps(unused1: any) {
      G.data_477994.getPrimarySurface();
      const scanned = this.mapList.scanMapFiles();
      if (scanned === 0) {
        // "Game map list loading failed!"
        appendErrorLog(0x480d9d, 1);
        return 0;
      }
      const loaded = this.loadScreenBitmaps();
      // 0 if the loader returned 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_4249a0 at 0x4249a0
    // Returns the last getFocusedWidget() result, or setText()'s result when the description input is cleared.
    /** Clears the text of whichever of the two text inputs currently has focus. */
    clearFocusedTextInput() {
      let focused = G.data_477994.getFocusedWidget();
      let input = this.playerInfoTextInput;
      if (focused === input) {
        input.setText(0x480d9c);
      }
      focused = G.data_477994.getFocusedWidget();
      input = this.gameDescriptionInput;
      if (focused === input) {
        focused = input.setText(0x480d9c);
      }
      return focused;
    }

    // Original: sub_4249e7 at 0x4249e7
    // Walks the map list to the first selected entry. None → "Panic" (string address). Otherwise returns the entry's
    // display text when wantDisplayText != 0, else its map name.
    /** Returns the selected map's display text or file name, or "Panic" if none is selected. */
    getSelectedMapName(wantDisplayText: any) {
      const maps = this.mapList;
      let entry = maps.iterateMaps(1);
      if (entry !== 0) {
        if (entry.isSelected() === 0) {
          do {
            entry = maps.iterateMaps(0);
            if (entry === 0) break;
          } while (entry.isSelected() === 0);
        }
      }
      if (entry === 0) {
        return 0x480dbb;                                  // "Panic"
      }
      if (wantDisplayText !== 0) {
        return entry.getDisplayText();
      }
      return entry.getMapName();
    }

    // Original: sub_424a68 at 0x424a68
    /** Returns the number of entries in the player list, or 1 when it is empty. */
    getPlayerEntryCount() {
      const entries = this.playerEntries;
      // The count comes from the CList inside the CLobbyPlayerList (its field_0x0).
      const count = entries.field_0x0.getSignedCount();
      if (count !== 0) {
        return entries.field_0x0.getSignedCount();
      }
      return 1;
    }

    // Original: sub_424aa0 at 0x424aa0
    /** Returns the current value of spinner widget #0 (max players). */
    getFirstSpinnerValue() {
      return this.maxPlayersSpinner.getValue();
    }

    // Original: sub_424ab6 at 0x424ab6
    // If a palette is held (never set, so this branch is dead), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\NewGame.bmp into backgroundSurface and
    // Pics\NewGameB.bmp into buttonSurface, sets the buttons' colour key to -1 and hands buttonSurface to the five
    // CScrollBar widgets.
    // Returns 1, or 0 on failure (both load failures report "Couldn't load Pics\NewGame.bmp").
    /** Loads NewGame.bmp/NewGameB.bmp surfaces and hands the button surface to the widgets. */
    loadScreenBitmaps() {
      const dib1 = new CDib();                // stack-local CDib
      dib1.initDib();
      const dib2 = new CDib();                // stack-local CDib
      dib2.initDib();
      const primary = G.data_477994.getPrimarySurface();
      const dd = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // The block is a LOGPALETTE (256 entries = 0x404 bytes; the game allocates 0x408). The 4 bytes past
        // palPalEntry[255] have no SDK field and are not represented. Every field is written (+0x0/+0x2 below,
        // +0x4.. by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // &logPal->palPalEntry is an interior pointer into the struct.
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
      }
      // "Pics\NewGame.bmp"
      let surface = ddLoadBitmap(dd, 0x480dc1, 0, 0);
      this.backgroundSurface = surface;
      if (surface !== 0) {
        // "Pics\NewGameB.bmp"
        surface = ddLoadBitmap(dd, 0x480dd2, 0, 0);
        this.buttonSurface = surface;
        if (surface !== 0) {
          ddSetColorKey(surface, -1);
          this.newGameOptionSpinner.setSourceSurface(this.buttonSurface);
          this.maxPlayersSpinner.setSourceSurface(this.buttonSurface);
          this.mapListScrollBar.setSourceSurface(this.buttonSurface);
          this.playerListScrollBar.setSourceSurface(this.buttonSurface);
          this.startingMoneySpinner.setSourceSurface(this.buttonSurface);
          dib2.destructDib();
          dib1.destructDib();
          return 1;
        }
      }
      // "Couldn't load Pics\NewGame.bmp"
      appendErrorLog(0x480de4, 0);
      dib2.destructDib();
      dib1.destructDib();
      return 0;
    }

    // Original: sub_424c51 at 0x424c51
    // Updates the "start"/"ready" button flags (canStartGame/hasSelectedPlayer), clamps the two scroll bars and
    // spinner #0, blits the background, the enabled/hovered buttons, draws the widgets, then (inside GetDC/ReleaseDC)
    // the texts and the visible rows of both lists; after ReleaseDC blits a marker per visible player row and the tick
    // box, and finally removes every player entry (other than the local player) whose ping is 0. Every exit returns 0.
    /** Draws background, buttons, widgets, texts and lists; prunes stale player entries. */
    drawScreen() {
      const backBuf = G.data_477994.getBackBuffer();
      const config = G.data_477994.getConfig();
      const comm = G.data_477994.getCommObject();
      const entries = this.playerEntries;
      let flag_4b0 = false;
      if (uint16(entries.areAllItemsReady()) !== 0) {
        if ((this.registeredPeerId | 0) !== -1 || G.data_4779b0 !== 0) {
          const count = entries.field_0x0.getSignedCount();
          const playersSpin = this.maxPlayersSpinner;
          if (!((playersSpin.getMinValue() | 0) > count)) {
            if (!((playersSpin.getValue() | 0) < count)) {
              flag_4b0 = true;
            }
          }
        }
      }
      if (flag_4b0) {
        this.canStartGame = 1;
      } else {
        this.canStartGame = 0;
      }
      const entries2 = this.playerEntries;
      let item = entries2.getFirstOrNextItem(1);
      this.hasSelectedPlayer = 0;
      if (item !== 0) {
        if (item.isSelected() === 0) {
          do {
            item = entries2.getFirstOrNextItem(0);
            if (item === 0) break;
          } while (item.isSelected() === 0);
        }
      }
      if (item !== 0) {
        this.hasSelectedPlayer = 1;
      }

      let count = (this.playerEntries.field_0x0.getSignedCount() + -8) | 0;
      if (count > 0) {
        const playerBar = this.playerListScrollBar;
        playerBar.setMaxValue(count);
        if ((playerBar.getValue() | 0) > count) {
          playerBar.setValue(count);
        }
      } else {
        const playerBar0 = this.playerListScrollBar;
        playerBar0.setMaxValue(0);
        playerBar0.setValue(0);
      }
      count = (this.mapList.getMapCount() + -8) | 0;
      if (count > 0) {
        const mapBar = this.mapListScrollBar;
        mapBar.setMaxValue(count);
        if ((mapBar.getValue() | 0) > count) {
          mapBar.setValue(count);
        }
      } else {
        const mapBar0 = this.mapListScrollBar;
        mapBar0.setMaxValue(0);
        mapBar0.setValue(0);
      }

      const maps = this.mapList;
      item = maps.iterateMaps(1);
      if (item !== 0) {
        if (item.isSelected() === 0) {
          do {
            item = maps.iterateMaps(0);
            if (item === 0) break;
          } while (item.isSelected() === 0);
        }
      }
      if (item !== 0) {
        const mapPlayers = item.getMapPlayerCount();
        const playersSpin2 = this.maxPlayersSpinner;
        playersSpin2.setMaxValue(mapPlayers);
        const value = playersSpin2.getValue();
        const maxVal = playersSpin2.getMaxValue();
        if ((value | 0) > (maxVal | 0)) {
          const clampTo = playersSpin2.getMaxValue();
          playersSpin2.setValue(clampTo);
        }
      }
      if (comm !== 0) {
        const playerCount = this.maxPlayersSpinner.getValue();
        comm.vt34(playerCount);
      }
      this.newGameOptionSpinner.autoRepeatPressedButton();
      this.maxPlayersSpinner.autoRepeatPressedButton();
      this.mapListScrollBar.autoRepeatPressedButton();
      this.playerListScrollBar.autoRepeatPressedButton();
      this.startingMoneySpinner.autoRepeatPressedButton();
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x320;
      srcRect.field_0xc = 0x258;
      if (backBuf === 0) {
        return 0;
      }
      if (this.backgroundSurface === 0) {
        return 0;
      }
      if (this.buttonSurface === 0) {
        return 0;
      }
      for (;;) {
        item = backBuf.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (item === 0) break;
        if ((item | 0) === (0x887601c2 | 0)) {
          item = restoreAppSurfaces();
          if (item !== 0) break;
        }
        if ((item | 0) !== (0x8876021c | 0)) break;
      }
      if (this.hasSelectedPlayer !== 0 && this.hoveredButton !== 0) {
        srcRect.field_0x0 = ro_i32(0x480d4c);
        srcRect.field_0x4 = ro_i32(0x480d50);
        srcRect.field_0x8 = ro_i32(0x480d54);
        srcRect.field_0xc = ro_i32(0x480d58);
        // BltFast; result unused
        backBuf.bltFast(ro_i32(0x480c4c), ro_i32(0x480c50), this.buttonSurface, srcRect, 0x11);
      }
      if (this.canStartGame !== 0 && this.hoveredButton !== 1) {
        srcRect.field_0x0 = ro_i32(0x480d5c);
        srcRect.field_0x4 = ro_i32(0x480d60);
        srcRect.field_0x8 = ro_i32(0x480d64);
        srcRect.field_0xc = ro_i32(0x480d68);
        // BltFast; result unused
        backBuf.bltFast(ro_i32(0x480c5c), ro_i32(0x480c60), this.buttonSurface, srcRect, 0x11);
      }
      if (this.hoveredButton >= 0) {
        srcRect.field_0x0 = ro_i32(0x480cec + (this.hoveredButton << 5));
        srcRect.field_0x4 = ro_i32(0x480cf0 + (this.hoveredButton << 5));
        srcRect.field_0x8 = ro_i32(0x480cf4 + (this.hoveredButton << 5));
        srcRect.field_0xc = ro_i32(0x480cf8 + (this.hoveredButton << 5));
        // BltFast; result unused
        const off = this.hoveredButton << 4;
        backBuf.bltFast(ro_i32(0x480c4c + off), ro_i32(0x480c50 + off), this.buttonSurface, srcRect, 0x11);
      }
      const optSpin = this.newGameOptionSpinner;
      optSpin.draw();
      const w_10 = this.maxPlayersSpinner;
      w_10.draw();
      const w_290 = this.playerInfoTextInput;
      w_290.draw();
      const w_4c0 = this.gameDescriptionInput;
      w_4c0.draw();
      const w_1f0 = this.mapListScrollBar;
      w_1f0.draw();
      const w_150 = this.playerListScrollBar;
      w_150.draw();
      const w_2d8 = this.startingMoneySpinner;
      w_2d8.draw();
      const hdcRef = localRef(0);                         // HDC out-param (written by GetDC before any read)
      // The original's stack text buffer is 0x54 bytes.
      const textBuf = new Int8Array(0x54);
      const dcErr = backBuf.getDC(hdcRef);
      if (dcErr === 0) {
        const w_c = (ro_i32(0x480c84) - ro_i32(0x480c7c)) | 0;
        const playerName = config.getPlayerName();
        drawShadowedTextAligned(hdcRef.get(), playerName, ro_i32(0x480c7c), ro_i32(0x480c80), w_c, 2, 2);
        const savedOpt = config.getNewGameOption();
        const curOpt = optSpin.getValue();
        if (savedOpt !== curOpt) {
          const value = optSpin.getValue();
          config.setNewGameOption(value);
          // config file name pointer
          config.saveConfigFile(ro_u32(0x4779ac));
        }
        if (uint16(G.data_476970) !== 0) {
          drawShadowedTextAligned(hdcRef.get(), G.data_488c10[5], 0xa9, 0x142, 0xd2, 2, 2);
        } else {
          const optIdx = this.newGameOptionSpinner.getValue();
          drawShadowedTextAligned(hdcRef.get(), G.data_488c10[optIdx], 0xa9, 0x142, 0xd2, 2, 2);
        }
        sprintf(textBuf, 0x480e06, this.maxPlayersSpinner.getValue());
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x148, 0x17c, 0x3b, 2, 2);
        const moneyText = formatNumberWithSpaces(Math.imul(this.startingMoneySpinner.getValue(), 0xc350));
        sprintf(textBuf, 0x480e03, moneyText);
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x125, 0x19c, 0x64, 2, 2);
        let rowY = ro_i32(0x480cc0);
        const brush = CreateSolidBrush(0x2000000);
        const rowEntries = this.playerEntries;
        item = rowEntries.getFirstOrNextItem(1);
        count = 0;
        if ((this.playerListScrollBar.getValue() | 0) > 0 && item !== 0) {
          const playerBar2 = this.playerListScrollBar;
          do {
            item = rowEntries.getFirstOrNextItem(0);
            count = (count + 1) | 0;
            if ((playerBar2.getValue() | 0) <= count) break;
          } while (item !== 0);
        }
        if (item !== 0 && ((ro_i32(0x480cc8) + -0xe) | 0) > rowY) {
          const rowEntries2 = this.playerEntries;
          for (;;) {
            if (uint16(item.getPlayerId()) === uint16(this.localPlayerId)) {
              sprintf(textBuf, G.data_4a0cc0.getString(0xc, 5));
              drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 3) | 0, ro_i32(0x480c80), 0x5e, 2, 2);
            } else {
              let textColor;
              if (item.isStatusNegative() !== 0) {
                textColor = 1;
              } else {
                textColor = 2;
              }
              if (item.isSelected() !== 0) {
                srcRect.field_0x0 = ro_i32(0x480cbc);
                srcRect.field_0x4 = rowY;
                srcRect.field_0x8 = ro_i32(0x480cc4);
                srcRect.field_0xc = (rowY + 0xf) | 0;
                FillRect(hdcRef.get(), srcRect, brush);
              }
              if (cbyte(item.getPlayerName(), 0) !== 0) {
                if (item.isStatusNegative() !== 0) {
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer here (unbounded sprintf of an
                  // entry string)
                  const entryName = item.getPlayerName();
                  sprintf(textBuf, G.data_4a0cc0.getString(0xc, 2), entryName);
                } else {
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer here
                  sprintf(textBuf, 0x480e03, item.getPlayerName());
                }
              } else {
                sprintf(textBuf, G.data_4a0cc0.getString(0xc, 3));
              }
              drawShadowedTextAligned(hdcRef.get(), textBuf, ro_i32(0x480c7c), rowY, (ro_i32(0x480c84) - ro_i32(0x480c7c)) | 0, 1, textColor);
              let ping = 0;
              if (comm === 0) {
                sprintf(textBuf, G.data_4a0cc0.getString(0xc, 4));
              } else {
                const peerId = item.getPlayerId();
                ping = comm.getPlayerPing(peerId);
                sprintf(textBuf, 0x480e06, ping);
              }
              if ((ping | 0) <= 0x3e8) {
                drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 3) | 0, rowY, 0x5e, 1, 0);
              } else if ((ping | 0) <= 0x5dc) {
                drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 3) | 0, rowY, 0x5e, 1, 2);
              } else {
                drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 3) | 0, rowY, 0x5e, 1, 1);
              }
              if (cbyte(item.getInfoText(), 0) !== 0) {
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer here
                sprintf(textBuf, 0x480e03, item.getInfoText());
                drawShadowedTextAligned(hdcRef.get(), textBuf, ro_i32(0x480cac), rowY, 0x154, 1, 2);
              }
              rowY = (rowY + 0xf) | 0;
            }
            item = rowEntries2.getFirstOrNextItem(0);
            if (item === 0) break;
            if (!(((ro_i32(0x480cc8) + -0xe) | 0) > rowY)) break;
          }
        }
        const rowMaps = this.mapList;
        item = rowMaps.iterateMaps(1);
        count = 0;
        if ((this.mapListScrollBar.getValue() | 0) > 0 && item !== 0) {
          const mapBar2 = this.mapListScrollBar;
          do {
            item = rowMaps.iterateMaps(0);
            count = (count + 1) | 0;
            if ((mapBar2.getValue() | 0) <= count) break;
          } while (item !== 0);
        }
        rowY = ro_i32(0x480c90);
        if (item !== 0 && ((ro_i32(0x480c98) + -0xe) | 0) > ro_i32(0x480c90)) {
          const rowMaps2 = this.mapList;
          do {
            if (item.isSelected() !== 0) {
              srcRect.field_0x0 = ro_i32(0x480c8c);
              srcRect.field_0x4 = rowY;
              srcRect.field_0x8 = ro_i32(0x480c94);
              srcRect.field_0xc = (rowY + 0xf) | 0;
              FillRect(hdcRef.get(), srcRect, brush);
            }
            const w_r = (ro_i32(0x480c94) - ro_i32(0x480c8c)) | 0;
            const mapText = item.getDisplayText();
            drawShadowedTextAligned(hdcRef.get(), mapText, ro_i32(0x480c8c), rowY, w_r, 3, 2);
            rowY = (rowY + 0xf) | 0;
            item = rowMaps2.iterateMaps(0);
            if (item === 0) break;
          } while (((ro_i32(0x480c98) + -0xe) | 0) > rowY);
        }
        DeleteObject(brush);
        // ReleaseDC; result unused
        backBuf.releaseDC(hdcRef.get());
        const markEntries = this.playerEntries;
        item = markEntries.getFirstOrNextItem(1);
        count = 0;
        rowY = ro_i32(0x480cc0);
        if ((this.playerListScrollBar.getValue() | 0) > 0 && item !== 0) {
          const playerBar3 = this.playerListScrollBar;
          do {
            item = markEntries.getFirstOrNextItem(0);
            count = (count + 1) | 0;
            if ((playerBar3.getValue() | 0) <= count) break;
          } while (item !== 0);
        }
        if (item !== 0 && ((ro_i32(0x480cc8) + -0xe) | 0) > rowY) {
          const markEntries2 = this.playerEntries;
          do {
            if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
              if (uint16(item.getReadyFlag()) !== 0) {
                srcRect.field_0x0 = ro_i32(0x480d6c);
                srcRect.field_0x4 = ro_i32(0x480d70);
                srcRect.field_0x8 = ro_i32(0x480d74);
                srcRect.field_0xc = ro_i32(0x480d78);
                // BltFast; result unused
                backBuf.bltFast((ro_i32(0x480cbc) + 0xc) | 0, rowY, this.buttonSurface, srcRect, 0x11);
              }
              rowY = (rowY + 0xf) | 0;
            }
            item = markEntries2.getFirstOrNextItem(0);
            if (item === 0) break;
          } while (((ro_i32(0x480cc8) + -0xe) | 0) > rowY);
        }
        if (this.tickBoxState !== 0) {
          srcRect.field_0x0 = 0xbb;
          srcRect.field_0x4 = 0x166;
          srcRect.field_0x8 = 0xc8;
          srcRect.field_0xc = 0x17c;
          // BltFast; result unused
          backBuf.bltFast((ro_i32(0x480d8c) + 4) | 0, ro_i32(0x480d90), this.buttonSurface, srcRect, 0x11);
        }
      }
      const pruneEntries = this.playerEntries;
      item = pruneEntries.getFirstOrNextItem(1);
      if (item === 0) {
        return item;
      }
      for (;;) {
        if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
          // (comm is not NULL-checked here in the original)
          const peerId = item.getPlayerId();
          if (comm.getPlayerPing(peerId) === 0) {
            pruneEntries.deleteFirstItem();
            item = pruneEntries.getFirstOrNextItem(1);
            if (item === 0) {
              return item;
            }
            continue;
          }
        }
        item = pruneEntries.getFirstOrNextItem(0);
        if (item === 0) {
          return item;
        }
      }
    }

    // Original: sub_425983 at 0x425983
    // x and y are used as unsigned 16-bit values; compares against the int32 tables are signed.
    // Returns 0, or (button index + 1) for the buttons 1 and 2 of the 3-entry button RECT table.
    /** Handles a click at (x, y); returns the pressed button index + 1 or 0. */
    handleClick(x: any, y: any) {
      const clickY = uint16(y);
      let edi = G.data_477994.getCommObject();
      const primary = G.data_477994.getPrimarySurface();
      const xPos = uint16(x);
      if (this.newGameOptionSpinner.handleMouseDown(xPos, clickY) !== 0) {
        return 0;
      }
      if (this.maxPlayersSpinner.handleMouseDown(xPos, clickY) !== 0) {
        return 0;
      }
      if (this.mapListScrollBar.handleMouseDown(xPos, clickY) !== 0) {
        return 0;
      }
      if (this.playerListScrollBar.handleMouseDown(xPos, clickY) !== 0) {
        return 0;
      }
      if (this.startingMoneySpinner.handleMouseDown(xPos, clickY) !== 0) {
        return 0;
      }
      if (this.playerInfoTextInput.containsPoint(xPos, clickY) !== 0) {
        const focused = G.data_477994.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const infoInput = this.playerInfoTextInput;
        G.data_477994.setFocusedWidget(infoInput);
        infoInput.setFocused(1);
        G.data_477994.playSound(0, 0);
        return 0;
      }
      if (this.gameDescriptionInput.containsPoint(xPos, clickY) !== 0) {
        const focused = G.data_477994.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const descInput = this.gameDescriptionInput;
        G.data_477994.setFocusedWidget(descInput);
        descInput.setFocused(1);
        G.data_477994.playSound(0, 0);
        return 0;
      }
      // Button RECT table (3 entries × 16 bytes: left, top, right, bottom); rectPtr points at each entry's bottom.
      let rectPtr = 0x480c58;
      for (;;) {
        hit: {
          if (ro_i32(rectPtr - 0xc) > xPos) break hit;
          if (uint16(x) > ro_i32(rectPtr - 4)) break hit;
          if (clickY < ro_i32(rectPtr - 8)) break hit;
          if (clickY > ro_i32(rectPtr)) break hit;
          const index = ((rectPtr - 0x480c58) >>> 0) >>> 4;
          if (index === 1) {
            if (this.canStartGame === 0) {
              return 0;
            }
          }
          if (index === 0) {
            if (this.hasSelectedPlayer === 0) {
              return 0;
            }
          }
          G.data_477994.playSound(0, 0);
          const srcRect = zeroInit({}, 'W32_RECT');
          if ((index) <= 0) {
            const entryList = this.playerEntries;
            let item = entryList.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (item.isSelected() !== 0) {
                  item.setSelected(0);
                  let esi = new CPacket().initPacket();
                  if (esi !== 0) {
                    const peerId = item.getPlayerId();
                    esi.writeKickPlayerMessage(peerId);
                    if (edi.sendPacket(esi) === 0) {
                      if (esi !== 0) {
                        esi.destroy(1);
                      }
                    }
                  }
                }
                item = entryList.getFirstOrNextItem(0);
              } while (item !== 0);
            }
            const off32 = index << 5;
            srcRect.field_0x0 = ro_i32(0x480cfc + off32);
            srcRect.field_0x4 = ro_i32(0x480d00 + off32);
            srcRect.field_0x8 = ro_i32(0x480d04 + off32);
            srcRect.field_0xc = ro_i32(0x480d08 + off32);
            // BltFast; result unused
            const off16 = index << 4;
            primary.bltFast(ro_i32(0x480c4c + off16), ro_i32(0x480c50 + off16), this.buttonSurface, srcRect, 0x11);
            this.hoveredButton = -1;
            Sleep(0xfa);
            return 0;
          }
          G.data_477994.setFocusedWidget(0);
          if (index === 2) {
            const entries2 = this.playerEntries;
            let item = entries2.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
                  let esi = new CPacket().initPacket();
                  if (esi !== 0) {
                    const peerId = item.getPlayerId();
                    esi.writeKickPlayerMessage(peerId);
                    if (edi.sendPacket(esi) === 0) {
                      if (esi !== 0) {
                        esi.destroy(1);
                      }
                    }
                  }
                }
                item = entries2.getFirstOrNextItem(0);
              } while (item !== 0);
            }
            item = new CPacket().initPacket();
            if (item !== 0) {
              const noticeText = G.data_4a0cc0.getString(0xc, 6);
              const playerName = G.data_477994.getConfig().getPlayerName();
              item.writeNoticeMessage(playerName, noticeText, 0);
              if (edi.sendPacket(item) === 0) {
                if (item !== 0) {
                  item.destroy(1);
                }
              }
            }
          }
          const off32 = index << 5;
          srcRect.field_0x0 = ro_i32(0x480cfc + off32);
          srcRect.field_0x4 = ro_i32(0x480d00 + off32);
          srcRect.field_0x8 = ro_i32(0x480d04 + off32);
          srcRect.field_0xc = ro_i32(0x480d08 + off32);
          // BltFast; result unused
          const off16 = index << 4;
          primary.bltFast(ro_i32(0x480c4c + off16), ro_i32(0x480c50 + off16), this.buttonSurface, srcRect, 0x11);
          Sleep(0x1f4);
          return index + 1;
        }
        rectPtr = (rectPtr + 0x10) | 0;
        if (!ult(rectPtr, 0x480c88)) break;
      }
      const clickX = uint16(x);
      if (clickX >= ro_i32(0x480c8c) && clickX <= ro_i32(0x480c94) && clickY >= ro_i32(0x480c90) && clickY <= ro_i32(0x480c98)) {
        const scrollPos = this.mapListScrollBar.getValue();
        const index = (scrollPos + ((((clickY - ro_i32(0x480c90)) | 0) / 0xf) | 0)) | 0;
        const maps = this.mapList;
        if ((maps.getMapCount() | 0) <= index) {
          return 0;
        }
        let esi = 0;
        let item = maps.iterateMaps(1);
        if (item === 0) {
          return 0;
        }
        edi = this.maxPlayersSpinner;
        for (;;) {
          if (index === esi) {
            if (item.isSelected() === 0) {
              G.data_477994.playSound(0, 0);
              this.isAnnounceDirty = 1;
              item.setSelected(1);
              const mapPlayers = item.getMapPlayerCount();
              edi.setMaxValue(mapPlayers);
              const maxVal = edi.getMaxValue();
              edi.setValue(maxVal);
            }
          } else {
            item.setSelected(0);
          }
          esi = (esi + 1) | 0;
          item = maps.iterateMaps(0);
          if (item === 0) {
            return 0;
          }
        }
      }
      if (clickX >= ro_i32(0x480cbc) && clickX <= ro_i32(0x480cc4) && clickY >= ro_i32(0x480cc0) && clickY <= ro_i32(0x480cc8)) {
        const scrollPos = this.playerListScrollBar.getValue();
        const index = (scrollPos + ((((clickY - ro_i32(0x480cc0)) | 0) / 0xf) | 0)) | 0;
        const entries3 = this.playerEntries;
        if (((entries3.field_0x0.getSignedCount() - 1) | 0) <= index) {
          return 0;
        }
        let esi = 0;
        let item = entries3.getFirstOrNextItem(1);
        if (item === 0) {
          return 0;
        }
        edi = this;                                     // edi.field_0x47c below is localPlayerId
        for (;;) {
          if (uint16(item.getPlayerId()) !== uint16(edi.field_0x47c)) {
            if (index === esi) {
              G.data_477994.playSound(0, 0);
              if (item.isSelected() !== 0) {
                item.setSelected(0);
              } else {
                item.setSelected(1);
              }
            } else {
              item.setSelected(0);
            }
            esi = (esi + 1) | 0;
          }
          item = entries3.getFirstOrNextItem(0);
          if (item === 0) {
            return 0;
          }
        }
      }
      if (clickX < ro_i32(0x480d8c) || clickX > ro_i32(0x480d94)) {
        return 0;
      }
      if (clickY < ro_i32(0x480d90) || clickY > ro_i32(0x480d98)) {
        return 0;
      }
      this.tickBoxState = (1 - this.tickBoxState) | 0;
      G.data_477994.playSound(0, 0);
      return 0;
    }

    // Original: sub_4260b8 at 0x4260b8
    // Only the low 16 bits of x and y are used. Returns the last dragThumb() result.
    /** Marks the announcement dirty and forwards a mouse-up at (x, y) to the five widgets. */
    handleMouseUp(x: any, y: any) {
      const px = uint16(x);
      const py = uint16(y);
      const flag = 1;
      this.isAnnounceDirty = flag;
      this.newGameOptionSpinner.dragThumb(px, py, flag);
      this.maxPlayersSpinner.dragThumb(px, py, 1);
      this.mapListScrollBar.dragThumb(px, py, 1);
      this.playerListScrollBar.dragThumb(px, py, 1);
      return this.startingMoneySpinner.dragThumb(px, py, 1);
    }

    // Original: sub_426150 at 0x426150
    // Only the low 16 bits of x and y are used. Hit-tests the point against the three button rectangles
    // (x0,y0,x1,y1 per 16-byte entry): entry 0 counts only when hasSelectedPlayer != 0, entry 1 only when
    // canStartGame != 0, entry 2 always; the last hit index (or -1) becomes hoveredButton, with sound 9 when it is a
    // hit that differs from the old one. Then forwards the point with flag 0 to the five widgets.
    // Returns the last dragThumb() result.
    /** Updates the hovered button (with sound) and forwards the mouse move to the widgets. */
    handleMouseMove(x: any, y: any) {
      const px = uint16(x);
      const py = uint16(y);
      let hit = -1;
      let i = 0;
      let rectPtr = 0x480c58;
      do {
        if (!(ro_i32(rectPtr - 0xc) > px) && !(px > ro_i32(rectPtr - 4)) &&
            !(py < ro_i32(rectPtr - 8)) && !(py > ro_i32(rectPtr))) {
          if (i === 0) {
            if (this.hasSelectedPlayer !== 0) {
              hit = i;
            }
          } else if (i === 1) {
            if (this.canStartGame !== 0) {
              hit = i;
            }
          } else {
            hit = i;
          }
        }
        rectPtr = rectPtr + 0x10;
        i = i + 1;
      } while (ult(i, 3));
      if (hit !== -1) {
        if (this.hoveredButton !== hit) {
          G.data_477994.playSound(9, 0);
        }
      }
      this.hoveredButton = hit;
      this.newGameOptionSpinner.dragThumb(px, py, 0);
      this.maxPlayersSpinner.dragThumb(px, py, 0);
      this.mapListScrollBar.dragThumb(px, py, 0);
      this.playerListScrollBar.dragThumb(px, py, 0);
      return this.startingMoneySpinner.dragThumb(px, py, 0);
    }

    // Original: sub_426280 at 0x426280
    // Network message handler. Type 2 → reads localPlayerId from the message, then the message is deleted.
    // Types 7/4 → the message is added to the player list (not deleted). Other types → the message is deleted.
    /** Handles a control packet: type 2 sets localPlayerId, types 7/4 join the player list. */
    handleControlMessage(message: any) {
      let result = message.getControlMessageType();
      if (result === 2) {
        result = message.readPlayerIdMessage(ref(this, 'field_0x47c'));
      } else if (result === 7 || result === 4) {
        return this.playerEntries.applyPlayerPacket(message);
      }
      if (message !== 0) {
        result = message.destroy(1);
      }
      return result;
    }

    // Original: sub_426325 at 0x426325
    // Periodic update. Without a server reply and data_4779b0 == 0: unless an info window is already open, opens a
    // CInfoWindow (string table 0xc / 7, 8, 9) and returns. Otherwise: re-sends the game announcement packet
    // (CDatagram) when the description text changed and 5 s passed, or every 30 s; once per second sends a CPacket
    // (status / join request, pruning the player list after 16 sends); then copies the session comment of the game
    // list entry whose session id equals registeredPeerId into titleText.
    /** Periodically re-announces the game, sends status/join packets and refreshes the title. */
    updateNetworkAnnouncements() {
      let result;
      const comm = G.data_477994.getCommObject();
      const config = G.data_477994.getConfig();
      const packetQueue = G.data_477994.getPacketQueue();
      const listComm = G.data_477994.getListCommunication();
      let esi = G.data_477994.getConfig();
      result = G.data_477994.hasServerReply();
      if (result === 0 && G.data_4779b0 === 0) {
        result = G.data_477994.hasInfoWindow();
        if (result !== 0) {
          return result;
        }
        let infoWin: any = new CInfoWindow(); // new memory is zero-filled
        const msgText = G.data_4a0cc0.getString(0xc, 7);
        infoWin = infoWin.initInfoWindow(msgText, 1);
        if (infoWin === 0) {
          return 0;                                       // allocation or initInfoWindow failed
        }
        result = G.data_477994.getDirectDraw();
        result = infoWin.openInfoWindow(result);
        if (result === 0) {
          if (infoWin === 0) {
            return result;
          }
          infoWin.releaseSurface();
          result = crtOperatorDelete(infoWin);
          return result;
        }
        result = G.data_4a0cc0.getString(0xc, 8);
        infoWin.setBodyLine(0, result);
        result = G.data_4a0cc0.getString(0xc, 9);
        infoWin.setBodyLine(2, result);
        G.data_477994.replaceInfoWindow(infoWin, 2);
        result = G.data_477994.setFocusedWidget(0);
        return result;
      }

      const descInput = this.gameDescriptionInput;
      result = descInput.getText();
      result = strlen(result);
      if (result !== this.lastDescriptionLength) {
        this.isAnnounceDirty = 1;
        result = descInput.getText();
        result = strlen(result);
        this.lastDescriptionLength = result | 0;
      }
      if ((this.isAnnounceDirty !== 0 && ((result = readTickCount()) | 0) > ((this.lastAnnounceTick + 0x1388) | 0)) ||
          ((result = readTickCount()) | 0) > ((this.lastAnnounceTick + 0x7530) | 0)) {
        let announce = new CDatagram().initDatagram(); // new memory is zero-filled
        if (announce === 0) {
          return 0;
        }
        if (uint16(G.data_476970) !== 0) {
          const a9 = this.gameDescriptionInput.getText();
          const a8 = this.getSelectedMapName(0);
          const a6 = esi.getLocationName();
          const a5 = this.getFirstSpinnerValue();
          const a4 = this.getPlayerEntryCount();
          const a3 = esi.getPlayerName();
          const a2 = this.registeredGameKey;
          const a1 = this.registeredPeerId;
          const a0 = listComm.getClientId();
          announce.buildMsg7dGameAnnounce(a0, a1, a2, a3, a4, a5, a6, 5, a8, a9);
        } else if (G.data_477994.shouldUseServerComm() !== 0) {
          const a11 = esi.getServerPort();
          const a10 = esi.getHostAddress();
          const a9 = this.gameDescriptionInput.getText();
          const a8 = this.getSelectedMapName(0);
          const a7 = esi.getNewGameOption();
          const a6 = esi.getLocationName();
          const a5 = this.getFirstSpinnerValue();
          const a4 = this.getPlayerEntryCount();
          const a3 = esi.getPlayerName();
          const a2 = this.registeredGameKey;
          const a1 = this.registeredPeerId;
          const a0 = listComm.getClientId();
          announce.buildMsg7fGameAnnounce(a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11);
        } else {
          const a9 = this.gameDescriptionInput.getText();
          const a8 = this.getSelectedMapName(0);
          const a7 = esi.getNewGameOption();
          const a6 = esi.getLocationName();
          const a5 = this.getFirstSpinnerValue();
          const a4 = this.getPlayerEntryCount();
          const a3 = esi.getPlayerName();
          const a2 = this.registeredGameKey;
          const a1 = this.registeredPeerId;
          const a0 = listComm.getClientId();
          announce.buildMsg7dGameAnnounce(a0, a1, a2, a3, a4, a5, a6, a7, a8, a9);
        }
        packetQueue.enqueuePacket(announce);
        this.lastAnnounceTick = readTickCount() | 0;
        this.isAnnounceDirty = 0;
      }
      result = readTickCount();
      if ((result | 0) <= ((this.lastStatusTick + 0x3e8) | 0)) {
        return result;
      }
      this.lastStatusTick = readTickCount() | 0;
      esi = new CPacket().initPacket();       // new memory is zero-filled
      if (esi === 0) {
        return 0;
      }
      if (this.localPlayerId < 1) {
        L4266e1: {
          if (this.isJoinRequestSent === 0) {
            esi.writeJoinRequestMessage();
            result = comm.sendPacket(esi);
            if (result !== 0) {
              this.isJoinRequestSent = 1;
              break L4266e1;
            }
          }
          if (esi !== 0) {
            result = esi.destroy(1);
          }
        }
      } else {
        const b5 = listComm.getClientId();
        const b3 = this.playerInfoTextInput.getText();
        const b1 = config.getPlayerName();
        // the callee reads only the low word, so the int16 field is passed.
        esi.writePlayerInfoMessage(this.localPlayerId, b1, 0, b3, 1, b5);
        result = comm.sendPacket(esi);
        if (result === 0) {
          if (esi !== 0) {
            result = esi.destroy(1);
          }
        }
        esi = new CPacket().initPacket();     // new memory is zero-filled
        if (esi === 0) {
          return 0;
        }
        if (uint16(G.data_476970) !== 0) {
          const c5 = this.tickBoxState;
          result = this.startingMoneySpinner.getValue();
          const c4 = Math.imul(result, 0xc350);
          const c3 = this.gameDescriptionInput.getText();
          const c2 = this.getSelectedMapName(1);
          const c1 = this.maxPlayersSpinner.getValue();
          esi.writeGameSettingsMessage(5, c1, c2, c3, c4, c5);
        } else {
          const c5 = this.tickBoxState;
          result = this.startingMoneySpinner.getValue();
          const c4 = Math.imul(result, 0xc350);
          const c3 = this.gameDescriptionInput.getText();
          const c2 = this.getSelectedMapName(1);
          const c1 = this.maxPlayersSpinner.getValue();
          const c0 = this.newGameOptionSpinner.getValue();
          esi.writeGameSettingsMessage(c0, c1, c2, c3, c4, c5);
        }
        result = comm.sendPacket(esi);
        if (result === 0) {
          if (esi !== 0) {
            result = esi.destroy(1);
          }
        }
        if (this.pruneCounter > 0xf) {
          result = this.playerEntries.pruneStaleItems();
          this.pruneCounter = 0;
        } else {
          this.pruneCounter = (this.pruneCounter + 1) | 0;
        }
      }
      const peers = G.data_477994.getGameList();
      if (peers === 0) {
        return 0;
      }
      esi = peers.getFirstOrNextItem(1);
      if (esi === 0) {
        return 0;
      }
      // registeredPeerId is re-read on every iteration; titleText is the strcpy destination.
      const title = this.titleText;
      do {
        result = esi.getSessionId();
        if (result === this.registeredPeerId) {
          result = esi.getSessionComment();
          // UNVERIFIED: original can overflow titleText (char[0x100]) here (unbounded strcpy)
          strcpy(title, result);
        }
        esi = peers.getFirstOrNextItem(0);
      } while (esi !== 0);
      return 0;
    }

    // Original: sub_426894 at 0x426894
    // Calls Restore on backgroundSurface; if it returns 0 (DD_OK), calls Restore on buttonSurface; if that also
    // returns 0, reloads the bitmaps.
    // Returns the last Restore result. No NULL checks on the surfaces.
    /** Restores both lost DirectDraw surfaces and reloads the screen bitmaps. */
    restoreSurfaces() {
      let surface = this.backgroundSurface;
      let hr = surface.restore();
      if (hr === 0) {
        surface = this.buttonSurface;
        hr = surface.restore();
        if (hr === 0) {
          this.loadScreenBitmaps();
        }
      }
      return hr;
    }
}

// Original: sub_4262e0 at 0x4262e0
// Network message handler. Message 0x7c → reads registeredPeerId and registeredGameKey from it.
// The message is always deleted.
/** Reads message 0x7c into the new-game screen's fields, then deletes the message. */
export function handleNewGameScreenMessage(screen: any, message: any) {
  let result = message.getMessageType();
  if (result === 0x7c) {
    result = message.readMsg7c(ref(screen, 'field_0x494'), ref(screen, 'field_0x498'));
  }
  if (message !== 0) {
    result = message.destroy(1);
  }
  return result;
}

