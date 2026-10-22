// CNewGameScreen_part1.js — CNewGameScreen (no vtable, 0x510 bytes; ctor sub_424360), batch B_41eef0.
// Layout: docs/specs/structs/_layouts.json "CNewGameScreen"; spec UIObjectsBig.md §CNewGameScreen (lines 371-469).
// Strict port of: sub_41eef0, sub_41ef10, sub_41f0e0, sub_41f100, sub_41f120, sub_424360, sub_424880,
// sub_424950, sub_4249a0, sub_4249e7, sub_424a68, sub_424aa0, sub_424ab6.
//
// Representations used in this file:
//  - +0x10, +0xb0, +0x150, +0x1f0, +0x2d8 are nested CTextWidget2 objects, +0x290 and +0x4c0 nested CTextWidget
//    objects, +0x480 and +0x49c nested CList objects (zeroInit'ed by the allocation site, X2).
//    `lea ecx,[this+off]` → `this.field_0xoff`.
//  - +0x37c (char[0x100]) is an Int8Array (strings rule §11). +0x47c is an int16 field (X1).
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_476970 is an int32 property whose lo16 is the word flag tested here (_globals.json 0x476970);
//    G.data_4779b0 int32 flag (_globals.json 0x4779b0).
//  - Read-only image data (_globals.md 0x480c9c..0x480d88 numeric scalars, strings 0x480d9c..0x480de4) is read with
//    ro_i32 / passed as its VA.
//  - Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject (crt-library.md import table).
//
// CNewGameScreen_part2.js — CNewGameScreen (no vtable, 0x510 bytes; ctor sub_424360), batch B_424c51.
// Layout: docs/specs/structs/_layouts.json "CNewGameScreen"; spec UIObjectsBig.md §CNewGameScreen (lines 371-469).
// Strict port of: sub_424c51, sub_425983.
//
// Representations used in this file:
//  - +0x10, +0xb0, +0x150, +0x1f0, +0x2d8 are nested CTextWidget2 objects, +0x290 and +0x4c0 nested CTextWidget
//    objects, +0x480 and +0x49c nested CList objects (zeroInit'ed by the allocation site, X2).
//    `lea ecx,[this+off]` → `this.field_0xoff`. A saved `lea ecx,[this+0x47c]` / `[this+0x4]` / `[this+0x4ac]`
//    (pointer to a scalar field, dereferenced later) is kept as the object itself and the field is read/written
//    through it at the dereference site.
//  - +0x47c is an int16 field (X1); every access here is a 16-bit `cmp ax, word [..]` (equality only).
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_476970 is an int32 property whose lo16 is the word flag tested here (_globals.json 0x476970);
//    G.data_4779b0 int32 flag (_globals.json 0x4779b0); G.data_488c10 = char*[6] (_globals.md 0x488c10).
//  - Read-only image data (_globals.md §B.1 tables 0x480c4c..0x480d98: RECT-shaped tables {left, top, right, bottom};
//    0x4779ac = pointer constant 0x47799c; strings 0x480e03 "%s", 0x480e06 "%ld") is read with ro_i32 / ro_u32 or
//    passed as its VA.
//  - Win32 imports are host shims named after the import: IAT 0x401f14 Sleep, 0x401f58 CreateSolidBrush,
//    0x401f5c DeleteObject, 0x401fdc FillRect (crt-library.md import table).
//
// CNewGameScreen_part3.js — CNewGameScreen (no vtable, 0x510 bytes; ctor sub_424360), batch B_4260b8.
// Layout: docs/specs/structs/_layouts.json "CNewGameScreen"; spec UIObjectsBig.md §CNewGameScreen (lines 371-469).
// Strict port of: sub_4260b8, sub_426150, sub_426280, sub_4262e0, sub_426325, sub_426894.
//
// Representations used in this file:
//  - +0x10, +0xb0, +0x150, +0x1f0, +0x2d8 are nested CTextWidget2 objects, +0x290 and +0x4c0 nested CTextWidget
//    objects, +0x480 and +0x49c nested CList objects. `lea ecx,[this+off]` → `this.field_0xoff`.
//  - +0x37c (char[0x100]) is an Int8Array (strings rule §11). +0x47c is an int16 field (X1).
//  - Out-pointers to scalar fields (&this->localPlayerId (+0x47c), &this->registeredPeerId (+0x494), &this->registeredGameKey (+0x498)) are refs.
//  - APP = G.data_477994 (_globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md 0x4a0cc0);
//    G.data_476970 is an int32 property whose lo16 is the word flag tested here (_globals.json 0x476970);
//    G.data_4779b0 int32 flag (_globals.json 0x4779b0).
//  - The hit-rectangle table at 0x480c4c (3 entries × 16 bytes, read-only, _globals.json 0x480c4c/0x480c58) is read
//    with ro_i32 at the addresses the original computes from edx = 0x480c58.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slot +0x6c (DirectX 5 SDK order) = Restore.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, lo16u, localRef, ref, ult } from "../runtime/mem.js";
import { CreatePalette, CreateSolidBrush, DeleteObject, FillRect, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CBuffer256, CDib, CInfoWindow, CPacket } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, sprintf, strcpy, strlen } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { formatNumberWithSpaces, isPlayerSlotStatusNegative, readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, getGameRecordId, getListCountSigned, getPlayerEntryInfoText, getPlayerEntryName, restoreAppSurfaces } from "./free_4167a0.js";
import { isPlayerEntrySelected, setPlayerEntrySelected } from "./free_41bf1c.js";
import { appendErrorLog } from "./free_433b20.js";
import { parsePlayerIdMessage } from "./free_4431c0.js";
import { pruneStalePlayerItems } from "./free_443ae4.js";
// </imports>

// CNewGameScreen has no vtable; its member functions are methods of this class (create one with new CNewGameScreen()).
export class CNewGameScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_41eef0 at 0x41eef0
    // Getter. __thiscall: ecx = this (spilled @0x41eef4), plain `ret` (0x41ef03).
    /** Returns +0x498, the second value from server message 0x7c (-1 until received). */
    getRegisteredGameKey(): any {
      return this.registeredGameKey;
    }

    // Original: sub_41ef10 at 0x41ef10
    // Getter. __thiscall: ecx = this (spilled @0x41ef14), plain `ret` (0x41ef23).
    /** Returns +0x494, the peer id from server message 0x7c (-1 until received). */
    getRegisteredPeerId(): any {
      return this.registeredPeerId;
    }

    // Original: sub_41f0e0 at 0x41f0e0
    // __thiscall: ecx = this (spilled @0x41f0e4), plain `ret` (0x41f0f2). Returns the address of the embedded CObjList444920 +0x480
    // (the wrapper object; its CList is backgroundSurface (+0x0), decision X5).
    /** Returns the embedded joined-player list object at +0x480. */
    getPlayerEntryList(): any {
      return this.playerEntries;
    }

    // Original: sub_41f100 at 0x41f100
    // Getter. __thiscall: ecx = this (spilled @0x41f104), plain `ret` (0x41f113).
    /** Returns the +0x378 tick-box toggle state. */
    isTickBoxChecked(): any {
      return this.tickBoxState;
    }

    // Original: sub_41f120 at 0x41f120
    // __thiscall: ecx = this (spilled @0x41f124), plain `ret` (0x41f13e). Returns spinner #4's value × 50000.
    /** Returns spinner #4's value multiplied by 50000. */
    getStartingMoney(): any {
      const value = this.startingMoneySpinner.getValue();
      return Math.imul(value, 0xc350);
    }

    // Original: sub_424360 at 0x424360
    // ctor. __thiscall/fastcall: ecx = this (@0x424367), plain `ret` (0x42487b). Returns this (0x424875).
    /** Constructor: builds the widgets and lists and initializes all screen fields. */
    initNewGameScreen(): any {
      this.maxPlayersSpinner.initTextWidget2();                         // CTextWidget2 ctor
      this.newGameOptionSpinner.initTextWidget2();
      this.playerListScrollBar.initTextWidget2();
      this.mapListScrollBar.initTextWidget2();
      this.playerInfoTextInput.initTextWidget();                        // CTextWidget ctor
      this.startingMoneySpinner.initTextWidget2();
      this.playerEntries.initObjList();
      this.mapList.initMapList();
      this.gameDescriptionInput.initTextWidget();
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      if (lo16u(G.data_476970) !== 0) {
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
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x424885), plain `ret` (0x42494c). Clears the focus, releases both
    // surfaces and the palette, then destroys the embedded widgets and lists. Returns sub_406a34's eax.
    /** Destructor: clears focus, releases surfaces/palette, destroys widgets and lists. */
    destroyNewGameScreen(): any {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surface: any = this.backgroundSurface;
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
      this.gameDescriptionInput.destructTextBox();                        // CTextWidget dtor
      this.mapList.clearMaps();
      this.playerEntries.destroyObjList();
      this.startingMoneySpinner.destructSlider();                        // CTextWidget2 dtor
      this.playerInfoTextInput.destructTextBox();
      this.mapListScrollBar.destructSlider();
      this.playerListScrollBar.destructSlider();
      this.newGameOptionSpinner.destructSlider();
      return this.maxPlayersSpinner.destructSlider();
    }

    // Original: sub_424950 at 0x424950
    // Init. __thiscall: ecx = this (spilled @0x424954), one stack slot s0 (ret 4 @0x424988/0x42499c), never read.
    // The `push eax` @0x424953 only reserves the local [ebp-0x4]; eax is not a param.
    // Loads the game map list (+0x49c); on failure shows "Game map list loading failed!" and returns 0. Otherwise runs
    // the loader and returns 1 if it succeeded, 0 if not.
    /** Loads the game map list then the screen bitmaps; returns 1 on success, 0 on failure. */
    loadMapListAndBitmaps(unused1: any): any {
      G.data_477994.getPrimarySurface();
      const scanned = this.mapList.scanMapFiles();
      if (scanned === 0) {
        // "Game map list loading failed!", _globals.md 0x480d9d
        appendErrorLog(0x480d9d, 1);
        return 0;
      }
      const loaded = this.loadScreenBitmaps();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_4249a0 at 0x4249a0
    // __thiscall: ecx = this (@0x4249a4), plain `ret` (0x4249e6). Clears the text of whichever of the two text inputs
    // (+0x290, +0x4c0) is focused. Returns the last sub_419020 result, or sub_406960's result when +0x4c0 is cleared.
    /** Clears the text of whichever of the two text inputs currently has focus. */
    clearFocusedTextInput(): any {
      let focused: any = G.data_477994.getFocusedWidget();
      let input: any = this.playerInfoTextInput;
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
    // __thiscall: ecx = this (spilled @0x4249ef), one stack slot s0 (ret 4). Walks the game map list (+0x49c) from the
    // start to the first entry for which sub_426910 returns nonzero. None → "Panic" (VA 0x480dbb). Otherwise returns
    // sub_426930(entry) when s0 != 0, else sub_426950(entry).
    /** Returns the selected map's display text or file name, or "Panic" if none is selected. */
    getSelectedMapName(wantDisplayText: any): any {
      const maps = this.mapList;
      let entry: any = maps.iterateMaps(1);
      if (entry !== 0) {
        if (entry.isSelected() === 0) {
          do {
            entry = maps.iterateMaps(0);
            if (entry === 0) break;
          } while (entry.isSelected() === 0);
        }
      }
      if (entry === 0) {
        return 0x480dbb;                                  // "Panic", _globals.md 0x480dbb
      }
      if (wantDisplayText !== 0) {
        return entry.getDisplayText();
      }
      return entry.getMapName();
    }

    // Original: sub_424a68 at 0x424a68
    // __thiscall: ecx = this (spilled @0x424a6e), plain `ret`. Returns the count of list +0x480, or 1 when it is 0.
    /** Returns the number of entries in the player list +0x480, or 1 when it is empty. */
    getPlayerEntryCount(): any {
      const entries = this.playerEntries;
      // call sub_419040. X5: var_4 = &this+0x480 (CObjList444920); sub_419040 is CList-typed → backgroundSurface (+0x0)
      const count = getListCountSigned(entries.field_0x0);
      if (count !== 0) {
        return getListCountSigned(entries.field_0x0);
      }
      return 1;
    }

    // Original: sub_424aa0 at 0x424aa0
    // __thiscall: ecx = this (spilled @0x424aa4), plain `ret` (0x424ab5). Returns spinner #0's value.
    /** Returns the current value of spinner widget #0 (+0x10). */
    getFirstSpinnerValue(): any {
      return this.maxPlayersSpinner.getValue();
    }

    // Original: sub_424ab6 at 0x424ab6
    // Loader. __thiscall: ecx = this (@0x424abe), plain `ret` (0x424b2d/0x424c29/0x424c50).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\NewGame.bmp into +0x0 and
    // Pics\NewGameB.bmp into +0x4, sets the buttons' colour key to -1 and hands +0x4 to the five CTextWidget2 widgets.
    // Returns 1, or 0 on failure (both load failures report "Couldn't load Pics\NewGame.bmp").
    /** Loads NewGame.bmp/NewGameB.bmp surfaces and hands the button surface to the widgets. */
    loadScreenBitmaps(): any {
      const dib1 = new CDib();                // [ebp-0x28] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
      dib2.initDib();                                 // CDib ctor
      const primary = G.data_477994.getPrimarySurface();
      const dd = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x424b08). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 0x4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
        // pops the sub_46af0c argument
      }
      // "Pics\NewGame.bmp", _globals.md 0x480dc1
      // 4 slots pushed, passed literally per _abi.json s0..s3
      let surface: any = ddLoadBitmap(dd, 0x480dc1, 0, 0);
      this.backgroundSurface = surface;
      if (surface !== 0) {
        // "Pics\NewGameB.bmp", _globals.md 0x480dd2
        // 4 slots pushed, as above
        surface = ddLoadBitmap(dd, 0x480dd2, 0, 0);
        // var_4 = &this->buttonSurface (+0x4)
        this.buttonSurface = surface;
        if (surface !== 0) {
          ddSetColorKey(surface, -1);
          this.newGameOptionSpinner.setSourceSurface(this.buttonSurface);
          this.maxPlayersSpinner.setSourceSurface(this.buttonSurface);
          this.mapListScrollBar.setSourceSurface(this.buttonSurface);
          this.playerListScrollBar.setSourceSurface(this.buttonSurface);
          this.startingMoneySpinner.setSourceSurface(this.buttonSurface);
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          // pops the sub_407ce7 arguments
          return 1;
        }
      }
      // "Couldn't load Pics\NewGame.bmp", _globals.md 0x480de4
      appendErrorLog(0x480de4, 0);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      // pops the sub_437280 arguments
      return 0;
    }

    // Original: sub_424c51 at 0x424c51
    // Draw. __thiscall/fastcall: ecx = this (@0x424c5d), plain `ret` (0x424f15). Updates the "start"/"ready" button
    // flags (+0x4b0/+0x4b4), clamps the two scroll bars and spinner #0, blits the background, the enabled/hovered
    // buttons, draws the widgets, then (inside GetDC/ReleaseDC) the texts and the visible rows of both lists; after
    // ReleaseDC blits a marker per visible player row and the +0x378 tick box, and finally removes every player entry
    // (other than +0x47c) for which var_84->vtable[0x8] returns 0. Every exit returns eax = 0 (0x424edc xor, or the
    /** Draws background, buttons, widgets, texts and lists; prunes stale player entries. */
    drawScreen(): any {
      const backBuf = G.data_477994.getBackBuffer();
      const config = G.data_477994.getConfig();
      const comm = G.data_477994.getCommObject();
      const entries = this.playerEntries;
      let flag_4b0: any = false;
      if (lo16u(entries.areAllItemsReady()) !== 0) {
        if ((this.registeredPeerId | 0) !== -1 || G.data_4779b0 !== 0) {
          // X5: var_4c = &this+0x480 (CObjList444920); sub_419040 is CList-typed → backgroundSurface (+0x0)
          const count = getListCountSigned(entries.field_0x0);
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
      let item: any = entries2.getFirstOrNextItem(1);
      this.hasSelectedPlayer = 0;
      if (item !== 0) {
        if (isPlayerEntrySelected(item) === 0) {
          do {
            item = entries2.getFirstOrNextItem(0);
            if (item === 0) break;
          } while (isPlayerEntrySelected(item) === 0);
        }
      }
      if (item !== 0) {
        this.hasSelectedPlayer = 1;
      }

      // X5: +0x480 is a CObjList444920; sub_419040 is CList-typed → backgroundSurface (+0x0)
      let count: any = (getListCountSigned(this.playerEntries.field_0x0) + -0x8) | 0;
      if (count > 0) {
        const playerBar = this.playerListScrollBar;
        playerBar.setMaxValue(count);
        if ((playerBar.getValue() | 0) > count) {
          // ecx is still [ebp-0x40] (sub_419060 @0x419060
          // only spills ecx to its own frame and never writes it)
          playerBar.setValue(count);
        }
      } else {
        const playerBar0 = this.playerListScrollBar;
        playerBar0.setMaxValue(0);
        playerBar0.setValue(0);
      }
      count = (this.mapList.getMapCount() + -0x8) | 0;
      if (count > 0) {
        const mapBar = this.mapListScrollBar;
        mapBar.setMaxValue(count);
        if ((mapBar.getValue() | 0) > count) {
          mapBar.setValue(count);                     // ecx still [ebp-0x38]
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
        // ecx still [ebp-0x2c]: sub_419060 never writes ecx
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
      // [ebp-0x100] RECT: +0x0 left [ebp-0x100], +0x4 top [ebp-0xfc], +0x8 right [ebp-0xf8], +0xc bottom [ebp-0xf4]
      const srcRect = zeroInit({}, 'W32_RECT');           // stack-local SDK struct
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
          if (item !== 0) break;                           // else fall to 0x424f57
        }
        // else loop to 0x424f1e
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
      optSpin.draw();                         // CTextWidget2 slot 0
      const w_10 = this.maxPlayersSpinner;
      w_10.draw();
      const w_290 = this.playerInfoTextInput;
      w_290.draw();                           // CTextWidget slot 0
      const w_4c0 = this.gameDescriptionInput;
      w_4c0.draw();
      const w_1f0 = this.mapListScrollBar;
      w_1f0.draw();
      const w_150 = this.playerListScrollBar;
      w_150.draw();
      const w_2d8 = this.startingMoneySpinner;
      w_2d8.draw();
      const hdcRef = localRef(0);                         // [ebp-0xec] HDC out-param (written by GetDC before any read)
      // [ebp-0xe8] char buffer: 0x54 bytes up to the next local [ebp-0x94] (stack frame layout of sub_424c51).
      const textBuf = new Int8Array(0x54);
      const dcErr = backBuf.getDC(hdcRef);
      if (dcErr === 0) {
        const w_c = (ro_i32(0x480c84) - ro_i32(0x480c7c)) | 0;
        const playerName = config.getPlayerName();
        drawShadowedTextAligned(hdcRef.get(), playerName, ro_i32(0x480c7c), ro_i32(0x480c80), w_c, 2, 2);
        const savedOpt = config.getNewGameOption();
        const curOpt = optSpin.getValue();
        if (savedOpt !== curOpt) {
          // ecx is still [ebp-0x20] (sub_419060 never writes ecx)
          const value = optSpin.getValue();
          config.setNewGameOption(value);
          // ro pointer constant 0x47799c, _globals.md 0x4779ac
          config.saveConfigFile(ro_u32(0x4779ac));
        }
        if (lo16u(G.data_476970) !== 0) {
          drawShadowedTextAligned(hdcRef.get(), G.data_488c10[5], 0xa9, 0x142, 0xd2, 2, 2);
        } else {
          const optIdx = this.newGameOptionSpinner.getValue();
          drawShadowedTextAligned(hdcRef.get(), G.data_488c10[optIdx], 0xa9, 0x142, 0xd2, 2, 2);
        }
        // sprintf; its 3 slots are popped by the add esp, 0x18 @0x4252b9
        sprintf(textBuf, 0x480e06, this.maxPlayersSpinner.getValue());
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x148, 0x17c, 0x3b, 2, 2);
        const moneyText = formatNumberWithSpaces(Math.imul(this.startingMoneySpinner.getValue(), 0xc350));
        // 3 slots, popped @0x4252b9
        sprintf(textBuf, 0x480e03, moneyText);
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x125, 0x19c, 0x64, 2, 2);
        let rowY: any = ro_i32(0x480cc0);
        const brush = CreateSolidBrush(0x2000000);
        const rowEntries = this.playerEntries;
        item = rowEntries.getFirstOrNextItem(1);
        count = 0;
        // pops the two sprintf calls @0x42520a / 0x42525e
        if ((this.playerListScrollBar.getValue() | 0) > 0 && item !== 0) {
          const playerBar2 = this.playerListScrollBar;                 // ecx still edi+0x150 after sub_419060
          do {
            item = rowEntries.getFirstOrNextItem(0);
            count = (count + 1) | 0;
            if ((playerBar2.getValue() | 0) <= count) break;
          } while (item !== 0);
        }
        if (item !== 0 && ((ro_i32(0x480cc8) + -0xe) | 0) > rowY) {
          const rowEntries2 = this.playerEntries;
          for (;;) {
            if (lo16u(item.getPlayerId()) === lo16u(this.localPlayerId)) {
              // its 2 slots are popped by the add esp, 0x8 @0x425743
              sprintf(textBuf, G.data_4a0cc0.getString(0xc, 5));
              drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 0x3) | 0, ro_i32(0x480c80), 0x5e, 2, 2);
            } else {
              let textColor: any;
              if (isPlayerSlotStatusNegative(item) !== 0) {
                textColor = 1;
              } else {
                textColor = 2;
              }
              if (isPlayerEntrySelected(item) !== 0) {
                srcRect.field_0x0 = ro_i32(0x480cbc);
                srcRect.field_0x4 = rowY;
                srcRect.field_0x8 = ro_i32(0x480cc4);
                srcRect.field_0xc = (rowY + 0xf) | 0;
                FillRect(hdcRef.get(), srcRect, brush);
              }
              if (cbyte(getPlayerEntryName(item), 0) !== 0) {
                if (isPlayerSlotStatusNegative(item) !== 0) {
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0xe8] here (
                  // unbounded sprintf of an entry string)
                  const entryName = getPlayerEntryName(item);
                  sprintf(textBuf, G.data_4a0cc0.getString(0xc, 2), entryName);
                } else {
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0xe8] here
                  sprintf(textBuf, 0x480e03, getPlayerEntryName(item));
                }
              } else {
                sprintf(textBuf, G.data_4a0cc0.getString(0xc, 3));
              }
              drawShadowedTextAligned(hdcRef.get(), textBuf, ro_i32(0x480c7c), rowY, (ro_i32(0x480c84) - ro_i32(0x480c7c)) | 0, 1, textColor);
              let ping: any = 0;
              if (comm === 0) {
                sprintf(textBuf, G.data_4a0cc0.getString(0xc, 4));
              } else {
                const peerId = item.getPlayerId();
                ping = comm.getPlayerPing(peerId);
                sprintf(textBuf, 0x480e06, ping);
              }
              if ((ping | 0) <= 0x3e8) {
                drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 0x3) | 0, rowY, 0x5e, 1, 0);
              } else if ((ping | 0) <= 0x5dc) {
                drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 0x3) | 0, rowY, 0x5e, 1, 2);
              } else {
                drawShadowedTextAligned(hdcRef.get(), textBuf, (ro_i32(0x480c84) + 0x3) | 0, rowY, 0x5e, 1, 1);
              }
              if (cbyte(getPlayerEntryInfoText(item), 0) !== 0) {
                // its 3 slots are popped by the add esp, 0xc @0x4256f2
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0xe8] here
                sprintf(textBuf, 0x480e03, getPlayerEntryInfoText(item));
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
          const mapBar2 = this.mapListScrollBar;                 // ecx still edi+0x1f0 after sub_419060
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
          const playerBar3 = this.playerListScrollBar;                 // ecx still edi+0x150 after sub_419060
          do {
            item = markEntries.getFirstOrNextItem(0);
            count = (count + 1) | 0;
            if ((playerBar3.getValue() | 0) <= count) break;
          } while (item !== 0);
        }
        if (item !== 0 && ((ro_i32(0x480cc8) + -0xe) | 0) > rowY) {
          const markEntries2 = this.playerEntries;
          do {
            if (lo16u(item.getPlayerId()) !== lo16u(this.localPlayerId)) {
              if (lo16u(item.getReadyFlag()) !== 0) {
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
          backBuf.bltFast((ro_i32(0x480d8c) + 0x4) | 0, ro_i32(0x480d90), this.buttonSurface, srcRect, 0x11);
        }
      }
      const pruneEntries = this.playerEntries;
      item = pruneEntries.getFirstOrNextItem(1);
      if (item === 0) {
        return item;
      }
      for (;;) {
        if (lo16u(item.getPlayerId()) !== lo16u(this.localPlayerId)) {
          // (var_84 is not NULL-checked here in the original)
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
    // Click. __thiscall: ecx = this (spilled @0x42598c), two stack slots s0 = x, s1 = y (each read as a word @0x42598f /
    // 0x4259b2 and zero-extended with movzx; compares against the int32 tables are signed jl/jg; ret 8).
    // Returns 0, or (button index + 1) for the buttons 1 and 2 of the 3-entry RECT table 0x480c4c.
    /** Handles a click at (x, y); returns the pressed button index + 1 or 0. */
    handleClick(x: any, y: any): any {
      const clickY = lo16u(y);                               // only movzx'ed below
      let edi: any = G.data_477994.getCommObject();
      const primary = G.data_477994.getPrimarySurface();
      const xPos = lo16u(x);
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
      // Button RECT table 0x480c4c (3 entries × 16 bytes: left, top, right, bottom); ebx points at each entry's bottom.
      let rectPtr: any = 0x480c58;
      for (;;) {
        hit: {
          if (ro_i32(rectPtr - 0xc) > xPos) break hit;
          if (lo16u(x) > ro_i32(rectPtr - 0x4)) break hit;
          if (clickY < ro_i32(rectPtr - 0x8)) break hit;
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
          // [ebp-0x60] RECT: +0x0 left [ebp-0x60], +0x4 top [ebp-0x5c], +0x8 right [ebp-0x58], +0xc bottom [ebp-0x54]
          const srcRect = zeroInit({}, 'W32_RECT');        // stack-local SDK struct
          if ((index | 0) <= 0) {
            const entryList = this.playerEntries;
            let item: any = entryList.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (isPlayerEntrySelected(item) !== 0) {
                  // ecx is still ebx (sub_426990 @0x426990 never writes ecx)
                  setPlayerEntrySelected(item, 0);
                  let esi: any = new CPacket().initPacket();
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
            let item: any = entries2.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (lo16u(item.getPlayerId()) !== lo16u(this.localPlayerId)) {
                  let esi: any = new CPacket().initPacket();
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
              // s2 of sub_442d60
              const noticeText = G.data_4a0cc0.getString(0xc, 6);
              // pops 3: s0 = name, s1 = str, s2 = 0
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
          return (index + 1) | 0;
        }
        rectPtr = (rectPtr + 0x10) | 0;
        if (!ult(rectPtr, 0x480c88)) break;
      }
      const clickX = lo16u(x);
      if (clickX >= ro_i32(0x480c8c) && clickX <= ro_i32(0x480c94) && clickY >= ro_i32(0x480c90) && clickY <= ro_i32(0x480c98)) {
        const scrollPos = this.mapListScrollBar.getValue();
        const index = (scrollPos + ((((clickY - ro_i32(0x480c90)) | 0) / 0xf) | 0)) | 0;
        const maps = this.mapList;
        if ((maps.getMapCount() | 0) <= index) {
          return 0;
        }
        let esi: any = 0;
        let item: any = maps.iterateMaps(1);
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
              // ecx is still edi (sub_4269f0 @0x4269f0 never writes ecx)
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
        // X5: var_10 = &this+0x480 (CObjList444920); sub_419040 is CList-typed → backgroundSurface (+0x0)
        if (((getListCountSigned(entries3.field_0x0) - 1) | 0) <= index) {
          return 0;
        }
        let esi: any = 0;
        let item: any = entries3.getFirstOrNextItem(1);
        if (item === 0) {
          return 0;
        }
        edi = this;                                     // &this->localPlayerId (+0x47c)
        for (;;) {
          if (lo16u(item.getPlayerId()) !== lo16u(edi.field_0x47c)) {
            if (index === esi) {
              G.data_477994.playSound(0, 0);
              if (isPlayerEntrySelected(item) !== 0) {
                setPlayerEntrySelected(item, 0);
              } else {
                // ecx is still ebx (sub_426990 never writes ecx)
                setPlayerEntrySelected(item, 1);
              }
            } else {
              setPlayerEntrySelected(item, 0);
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
    // __thiscall: ecx = this (@0x4260c1), two stack slots (ret 8 @0x426147); only the low words are read
    // (mov bx, [ebp+0x8] @0x4260c3; mov di, [ebp+0xc] @0x4260c7). Sets +0x4ac = 1 and forwards the point (movzx) with
    // flag 1 to sub_406c00 of the five CTextWidget2 widgets. Returns the last sub_406c00 result.
    /** Marks the announcement dirty and forwards a mouse-up at (x, y) to the five widgets. */
    handleMouseUp(x: any, y: any): any {
      const px = lo16u(x);
      const py = lo16u(y);
      const flag = 1;
      this.isAnnounceDirty = flag;
      this.newGameOptionSpinner.dragThumb(px, py, flag);
      this.maxPlayersSpinner.dragThumb(px, py, 1);
      this.mapListScrollBar.dragThumb(px, py, 1);
      this.playerListScrollBar.dragThumb(px, py, 1);
      return this.startingMoneySpinner.dragThumb(px, py, 1);
    }

    // Original: sub_426150 at 0x426150
    // __thiscall: ecx = this (spilled @0x426159), two stack slots (ret 8 @0x426233); only the low words are read
    // (mov si, [ebp+0x8] @0x42615c; mov bx, [ebp+0xc] @0x426160). Hit-tests the point against the three rectangles
    // at 0x480c4c (x0,y0,x1,y1 per 16-byte entry): entry 0 counts only when +0x4b4 != 0, entry 1 only when +0x4b0 != 0,
    // entry 2 always; the last hit index (or -1) becomes +0xc, with sound/notification sub_41d670(APP, 9, 0) when it
    // is a hit that differs from the old +0xc. Then forwards the point with flag 0 to sub_406c00 of the five widgets.
    // Returns the last sub_406c00 result.
    /** Updates the hovered button (with sound) and forwards the mouse move to the widgets. */
    handleMouseMove(x: any, y: any): any {
      const px = lo16u(x);
      const py = lo16u(y);
      let hit: any = -1;
      let i: any = 0;
      // var_14 = &this->canStartGame (+0x4b0); 0x42617c..0x426184: var_10 = &this->hasSelectedPlayer (+0x4b4)
      // (both only dereferenced for reads below, so the fields are read directly).
      let rectPtr: any = 0x480c58;
      do {
        if (!(ro_i32(rectPtr - 0xc) > px) && !(px > ro_i32(rectPtr - 0x4)) &&
            !(py < ro_i32(rectPtr - 0x8)) && !(py > ro_i32(rectPtr))) {
          if (i === 0) {
            if (this.hasSelectedPlayer !== 0) {
              hit = i;
            }
          } else if (i === 1) {
            if (this.canStartGame !== 0) {
              hit = i;                                  // 0x42627d → 0x426265: mov edi, ecx
            }
          } else {
            hit = i;                                    // 0x42625b → 0x426265: mov edi, ecx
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
    // Network message handler. __thiscall: ecx = this (spilled @0x426285), one stack slot s0 = message (ret 4).
    // The `push eax` @0x426283 only reserves the local [ebp-0x4]; eax is not a param.
    // Type 2 → sub_4431c0(msg, &this->localPlayerId (+0x47c)), then the message is deleted. Types 7/4 → the message is added to
    // list +0x480 (not deleted). Other types → the message is deleted. Returns the last eax.
    /** Handles a control packet: type 2 sets +0x47c, types 7/4 join the player list. */
    handleControlMessage(message: any): any {
      let result: any = message.getControlMessageType();
      if (result === 2) {
        result = parsePlayerIdMessage(message, ref(this, 'field_0x47c'));
        // falls through to 0x4262b3
      } else if (result === 7 || result === 4) {
        return this.playerEntries.applyPlayerPacket(message);
      }
      if (message !== 0) {
        result = message.destroy(1);
      }
      return result;
    }

    // Original: sub_426325 at 0x426325
    // Periodic update. __thiscall/fastcall: ecx = this (@0x42632e), plain `ret` (0x426406). Returns the last eax.
    // Without a connection (sub_41ef30 == 0) and data_4779b0 == 0: unless sub_414e70(APP) is set, opens a CInfoWindow
    // (string table 0xc / 7, 8, 9) and returns. Otherwise: re-sends the game announcement packet (CBuffer256) when the
    // text of +0x4c0 changed and 5 s passed, or every 30 s; once per second sends a CPacket (status / join request,
    // retrying list +0x480 reset after 16 sends); then copies the name (sub_426a70) of the entry of APP's list
    // (sub_419120) whose sub_4191a0 value equals +0x494 into +0x37c.
    /** Periodically re-announces the game, sends status/join packets and refreshes the title. */
    updateNetworkAnnouncements(): any {
      let result: any;
      const comm = G.data_477994.getCommObject();
      const config = G.data_477994.getConfig();
      const packetQueue = G.data_477994.getPacketQueue();
      const listComm = G.data_477994.getListCommunication();
      let esi: any = G.data_477994.getConfig();
      result = G.data_477994.hasServerReply();
      if (result === 0 && G.data_4779b0 === 0) {
        result = G.data_477994.hasInfoWindow();
        if (result !== 0) {
          return result;
        }
        // this is overwritten
        let infoWin: any = new CInfoWindow(); // new memory is zero-filled
        const msgText = G.data_4a0cc0.getString(0xc, 7);
        // s1 = the 1 pushed @0x4263b7 (stack-sharing,
        // _abi.md §8 sub_426325 @0x4263ca)
        infoWin = infoWin.initInfoWindow(msgText, 1);
        if (infoWin === 0) {
          return 0;                                       // operator new or sub_447a41 returned 0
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
        let announce: any = new CBuffer256().initBuffer256(); // new memory is zero-filled
        if (announce === 0) {
          return 0;
        }
        if (lo16u(G.data_476970) !== 0) {
          // Stack-sharing (_abi.md §8 sub_426325 @0x426589): the pushes below accumulate the 10 slots of sub_43ee63.
          const a9 = this.gameDescriptionInput.getText();
          const a8 = this.getSelectedMapName(0);
          // slot s7 of sub_43ee63; sub_41eeb0 reads no stack slot
          const a6 = esi.getLocationName();
          const a5 = this.getFirstSpinnerValue();
          const a4 = this.getPlayerEntryCount();
          const a3 = esi.getPlayerName();
          const a2 = this.registeredGameKey;
          const a1 = this.registeredPeerId;
          const a0 = listComm.getClientId();
          announce.buildMsg7dGameAnnounce(a0, a1, a2, a3, a4, a5, a6, 5, a8, a9);
        } else if (G.data_477994.shouldUseServerComm() !== 0) {
          // Stack-sharing (_abi.md §8 sub_426325 @0x426605): the pushes below accumulate the 12 slots of sub_43f020.
          const a11 = esi.getServerPort();
          const a10 = esi.getHostAddress();
          const a9 = this.gameDescriptionInput.getText();
          const a8 = this.getSelectedMapName(0);
          const a7 = esi.getNewGameOption();
          // call sub_41eeb0 without reloading ecx: sub_4268d0 (0x4268d0..0x4268e0) does not modify ecx, so
          // ecx is still esi.
          const a6 = esi.getLocationName();
          const a5 = this.getFirstSpinnerValue();
          const a4 = this.getPlayerEntryCount();
          const a3 = esi.getPlayerName();
          const a2 = this.registeredGameKey;
          const a1 = this.registeredPeerId;
          const a0 = listComm.getClientId();
          announce.buildMsg7fGameAnnounce(a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11);
        } else {
          // Stack-sharing (_abi.md §8 sub_426325 @0x42665f): the pushes below accumulate the 10 slots of sub_43ee63.
          const a9 = this.gameDescriptionInput.getText();
          const a8 = this.getSelectedMapName(0);
          const a7 = esi.getNewGameOption();
          // call sub_41eeb0 without reloading ecx: sub_4268d0 does not modify ecx, so ecx is still esi.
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
        // the pushes build the 6 slots of sub_442ce0 (stack-sharing, _abi.md §8 sub_426325 @0x426720)
        const b5 = listComm.getClientId();
        const b3 = this.playerInfoTextInput.getText();
        const b1 = config.getPlayerName();
        // the callee reads only the low word (movsx @0x442d20; X1 narrow read,
        // _layouts.json 0x47c "i32-arg16"), so the int16 field is passed.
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
        if (lo16u(G.data_476970) !== 0) {
          // Stack-sharing (_abi.md §8 sub_426325 @0x4267a7): the pushes below build the 6 slots of sub_442f34.
          const c5 = this.tickBoxState;
          result = this.startingMoneySpinner.getValue();
          const c4 = Math.imul(result, 0xc350);
          const c3 = this.gameDescriptionInput.getText();
          const c2 = this.getSelectedMapName(1);
          const c1 = this.maxPlayersSpinner.getValue();
          esi.writeGameSettingsMessage(5, c1, c2, c3, c4, c5);
        } else {
          // Stack-sharing (_abi.md §8 sub_426325 @0x4267f3): the pushes below build the 6 slots of sub_442f34.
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
          result = pruneStalePlayerItems(this.playerEntries);
          this.pruneCounter = 0;
        } else {
          this.pruneCounter = (this.pruneCounter + 1) | 0;
        }
      }
      const peers = G.data_477994.getPeerList();
      if (peers === 0) {
        return 0;
      }
      esi = peers.getFirstOrNextItem(1);
      if (esi === 0) {
        return 0;
      }
      // var_c = &ebx->registeredPeerId (+0x494); var_8 = &ebx->titleText (+0x37c) (the field is read through var_c on
      // every iteration; ebx->titleText (+0x37c) is passed as the strcpy destination)
      const title = this.titleText;
      do {
        result = getGameRecordId(esi);
        if (result === this.registeredPeerId) {
          result = esi.getSessionComment();
          // UNVERIFIED: original can overflow +0x37c (char[0x100]) here (X8: unbounded strcpy)
          strcpy(title, result);
        }
        esi = peers.getFirstOrNextItem(0);
      } while (esi !== 0);
      return 0;
    }

    // Original: sub_426894 at 0x426894
    // Restore surfaces. __thiscall/fastcall: ecx = this (@0x426899), plain `ret` (0x4268c4). Calls Restore on surface
    // +0x0; if it returns 0 (DD_OK), calls Restore on +0x4; if that also returns 0, reloads the bitmaps (sub_424ab6).
    // Returns the last Restore result. No NULL checks on the surfaces.
    /** Restores both lost DirectDraw surfaces and reloads the screen bitmaps. */
    restoreSurfaces(): any {
      let surface: any = this.backgroundSurface;
      let hr: any = surface.restore();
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
// Network message handler. __thiscall: ecx = this (spilled @0x4262e5), one stack slot s0 = message (ret 4).
// The `push eax` @0x4262e3 only reserves the local [ebp-0x4]; eax is not a param.
// Message 0x7c → sub_43fe85(msg, &this->registeredPeerId (+0x494), &this->registeredGameKey (+0x498)). The message is always deleted.
// Returns the last eax.
/** Reads message 0x7c into the new-game screen's fields, then deletes the message. */
export function handleNewGameScreenMessage(screen: any, message: any) {
  let result: any = message.getMessageType();
  if (result === 0x7c) {                                 // else jmp 0x426312
    result = message.readMsg7c(ref(screen, 'field_0x494'), ref(screen, 'field_0x498'));
  }
  if (message !== 0) {
    result = message.destroy(1);
  }
  return result;
}

