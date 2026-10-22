// CNewGameScreen_part1.js — CNewGameScreen (no vtable, 0x510 bytes; ctor sub_424360), batch B_41eef0.
// Layout: docs/specs/structs/_layouts.json "CNewGameScreen"; spec UIObjectsBig.md §CNewGameScreen (lines 371-469).
// Strict port of: sub_41eef0, sub_41ef10, sub_41f0e0, sub_41f100, sub_41f120, sub_424360, sub_424880,
// sub_424950, sub_4249a0, sub_4249e7, sub_424a68, sub_424aa0, sub_424ab6.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x10, +0xb0, +0x150, +0x1f0, +0x2d8 are nested CTextWidget2 objects, +0x290 and +0x4c0 nested CTextWidget
//    objects, +0x480 and +0x49c nested CList objects (zeroInit'ed by the allocation site, X2).
//    `lea ecx,[this+off]` → `this.field_0xoff`.
//  - +0x37c (char[0x100]) is an Int8Array (strings rule §11). +0x47c is an int16 field (X1).
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_476970 is an int32 property whose lo16 is the word flag tested here (_globals.json 0x476970);
//    G.data_4779b0 int32 flag (_globals.json 0x4779b0).
//  - Read-only image data (_globals.md 0x480c9c..0x480d88 numeric scalars, strings 0x480d9c..0x480de4) is read with
//    ro_i32 / passed as its VA.
//  - Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CNewGameScreen_part2.js — CNewGameScreen (no vtable, 0x510 bytes; ctor sub_424360), batch B_424c51.
// Layout: docs/specs/structs/_layouts.json "CNewGameScreen"; spec UIObjectsBig.md §CNewGameScreen (lines 371-469).
// Strict port of: sub_424c51, sub_425983.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x10, +0xb0, +0x150, +0x1f0, +0x2d8 are nested CTextWidget2 objects, +0x290 and +0x4c0 nested CTextWidget
//    objects, +0x480 and +0x49c nested CList objects (zeroInit'ed by the allocation site, X2).
//    `lea ecx,[this+off]` → `this.field_0xoff`. A saved `lea ecx,[this+0x47c]` / `[this+0x4]` / `[this+0x4ac]`
//    (pointer to a scalar field, dereferenced later) is kept as the object itself and the field is read/written
//    through it at the dereference site.
//  - +0x47c is an int16 field (X1); every access here is a 16-bit `cmp ax, word [..]` (equality only).
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_476970 is an int32 property whose lo16 is the word flag tested here (_globals.json 0x476970);
//    G.data_4779b0 int32 flag (_globals.json 0x4779b0); G.data_488c10 = char*[6] (_globals.md 0x488c10).
//  - Read-only image data (_globals.md §B.1 tables 0x480c4c..0x480d98: RECT-shaped tables {left, top, right, bottom};
//    0x4779ac = pointer constant 0x47799c; strings 0x480e03 "%s", 0x480e06 "%ld") is read with ro_i32 / ro_u32 or
//    passed as its VA.
//  - Win32 imports are host shims named after the import (§8): IAT 0x401f14 Sleep, 0x401f58 CreateSolidBrush,
//    0x401f5c DeleteObject, 0x401fdc FillRect (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CNewGameScreen_part3.js — CNewGameScreen (no vtable, 0x510 bytes; ctor sub_424360), batch B_4260b8.
// Layout: docs/specs/structs/_layouts.json "CNewGameScreen"; spec UIObjectsBig.md §CNewGameScreen (lines 371-469).
// Strict port of: sub_4260b8, sub_426150, sub_426280, sub_4262e0, sub_426325, sub_426894.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x10, +0xb0, +0x150, +0x1f0, +0x2d8 are nested CTextWidget2 objects, +0x290 and +0x4c0 nested CTextWidget
//    objects, +0x480 and +0x49c nested CList objects. `lea ecx,[this+off]` → `this.field_0xoff`.
//  - +0x37c (char[0x100]) is an Int8Array (strings rule §11). +0x47c is an int16 field (X1).
//  - Out-pointers to scalar fields (&this->field_0x47c, &this->field_0x494, &this->field_0x498) are refs (§4).
//  - APP = G.data_477994 (_globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md 0x4a0cc0);
//    G.data_476970 is an int32 property whose lo16 is the word flag tested here (_globals.json 0x476970);
//    G.data_4779b0 int32 flag (_globals.json 0x4779b0).
//  - The hit-rectangle table at 0x480c4c (3 entries × 16 bytes, read-only, _globals.json 0x480c4c/0x480c58) is read
//    with ro_i32 at the addresses the original computes from edx = 0x480c58.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slot +0x6c (DirectX 5 SDK order) = Restore.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, lo16u, localRef, ref, ult } from "../runtime/mem.js";
import { CreatePalette, CreateSolidBrush, DeleteObject, FillRect, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { strcpy, strlen, sprintf, crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { formatNumberWithSpaces, readTickCount, isPlayerSlotStatusNegative } from "./free_407e51.js";
import { getListCountSigned, getPlayerEntryName, getPlayerEntryInfoText, getGameRecordId, restoreAppSurfaces, drawShadowedTextAligned } from "./free_4167a0.js";
import { isPlayerEntrySelected, setPlayerEntrySelected } from "./free_41bf1c.js";
import { appendErrorLog } from "./free_433b20.js";
import { parsePlayerIdMessage } from "./free_4431c0.js";
import { pruneStalePlayerItems } from "./free_443ae4.js";
// </imports>

// CNewGameScreen has no vtable; its member functions are methods of this class. zeroInit(obj, 'CNewGameScreen') gives an object its prototype.
export class CNewGameScreen {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_41eef0 — PseudoC-result/sub_41eef0.c; ghidra fcn.0041eef0.c; disasm 0x41eef0
    // Getter. __thiscall: ecx = this (spilled @0x41eef4), plain `ret` (0x41ef03).
    /** Returns +0x498, the second value from server message 0x7c (-1 until received). */
    getRegisteredGameKey(): any {
      return this.registeredGameKey;                           // 0x41eef7..0x41eefa: mov eax, [eax+0x498]
    }

    // Port of sub_41ef10 — PseudoC-result/sub_41ef10.c; ghidra fcn.0041ef10.c; disasm 0x41ef10
    // Getter. __thiscall: ecx = this (spilled @0x41ef14), plain `ret` (0x41ef23).
    /** Returns +0x494, the peer id from server message 0x7c (-1 until received). */
    getRegisteredPeerId(): any {
      return this.registeredPeerId;                           // 0x41ef17..0x41ef1a: mov eax, [eax+0x494]
    }

    // Port of sub_41f0e0 — PseudoC-result/sub_41f0e0.c; ghidra fcn.0041f0e0.c; disasm 0x41f0e0
    // __thiscall: ecx = this (spilled @0x41f0e4), plain `ret` (0x41f0f2). Returns the address of the embedded CObjList444920 +0x480
    // (the wrapper object; its CList is field_0x0, decision X5).
    /** Returns the embedded joined-player list object at +0x480. */
    getPlayerEntryList(): any {
      return this.playerEntries;                           // 0x41f0e7..0x41f0ea: mov eax, [ebp-0x4]; add eax, 0x480
    }

    // Port of sub_41f100 — PseudoC-result/sub_41f100.c; ghidra fcn.0041f100.c; disasm 0x41f100
    // Getter. __thiscall: ecx = this (spilled @0x41f104), plain `ret` (0x41f113).
    /** Returns the +0x378 tick-box toggle state. */
    isTickBoxChecked(): any {
      return this.tickBoxState;                           // 0x41f107..0x41f10a: mov eax, [eax+0x378]
    }

    // Port of sub_41f120 — PseudoC-result/sub_41f120.c; ghidra fcn.0041f120.c; disasm 0x41f120
    // __thiscall: ecx = this (spilled @0x41f124), plain `ret` (0x41f13e). Returns spinner #4's value × 50000.
    /** Returns spinner #4's value multiplied by 50000. */
    getStartingMoney(): any {
      const eax = this.startingMoneySpinner.getValue();          // 0x41f127..0x41f130: ecx = [ebp-0x4]; add ecx, 0x2d8; call sub_419060
      return Math.imul(eax, 0xc350);                      // 0x41f135: imul eax, eax, 0xc350
    }

    // Port of sub_424360 — PseudoC-result/sub_424360.c; ghidra fcn.00424360.c; disasm 0x424360
    // ctor. __thiscall/fastcall: ecx = this (@0x424367), plain `ret` (0x42487b). Returns this (0x424875).
    /** Constructor: builds the widgets and lists and initializes all screen fields. */
    initNewGameScreen(): any {
      this.maxPlayersSpinner.initTextWidget2();                         // 0x424369..0x42436c: lea ecx, [esi+0x10]; call sub_406996 (CTextWidget2 ctor)
      this.newGameOptionSpinner.initTextWidget2();                         // 0x424371..0x424377: lea ecx, [esi+0xb0]; call sub_406996
      this.playerListScrollBar.initTextWidget2();                        // 0x42437c..0x424382: lea ecx, [esi+0x150]; call sub_406996
      this.mapListScrollBar.initTextWidget2();                        // 0x424387..0x42438d: lea ecx, [esi+0x1f0]; call sub_406996
      this.playerInfoTextInput.initTextWidget();                        // 0x424392..0x424398: lea ecx, [esi+0x290]; call sub_4060a1 (CTextWidget ctor)
      this.startingMoneySpinner.initTextWidget2();                        // 0x42439d..0x4243a3: lea ecx, [esi+0x2d8]; call sub_406996
      this.playerEntries.initObjList();                        // 0x4243a8..0x4243ae: lea ecx, [esi+0x480]; call sub_444920 (list init)
      this.mapList.initMapList();                        // 0x4243b3..0x4243b9: lea ecx, [esi+0x49c]; call sub_448336 (list init)
      this.gameDescriptionInput.initTextWidget();                        // 0x4243be..0x4243c4: lea ecx, [esi+0x4c0]; call sub_4060a1
      this.backgroundSurface = 0;                                  // 0x4243c9..0x4243cb: xor eax, eax; mov [esi], eax
      this.buttonSurface = 0;                                  // 0x4243cd: mov [esi+0x4], eax
      this.palette = 0;                                  // 0x4243d0: mov [esi+0x8], eax
      if (lo16u(G.data_476970) !== 0) {                   // 0x4243d3..0x4243da: cmp word [0x476970], ax(0); je 0x4243f7
        const var_2c = this.newGameOptionSpinner;                    // 0x4243dd..0x4243e3: lea ecx, [esi+0xb0]; mov [ebp-0x2c], ecx
        var_2c.setMaxValue(0);                            // 0x4243dc..0x4243e6: push eax(0); call sub_418f40
        var_2c.setValue(0);                            // 0x4243eb..0x4243f0: push 0x0; ecx = [ebp-0x2c]; call sub_418f60
        // 0x4243f5: jmp 0x424422
      } else {
        const var_28 = this.newGameOptionSpinner;                    // 0x4243f9..0x4243ff: lea ecx, [esi+0xb0]; mov [ebp-0x28], ecx
        var_28.setMaxValue(4);                            // 0x4243f7..0x424402: push 0x4; call sub_418f40
        const eax_1 = G.data_477994.getConfig();          // 0x424407..0x42440d: ecx = [0x477994]; call sub_414b40
        const eax_2 = eax_1.getNewGameOption();                  // 0x424412..0x424414: mov ecx, eax; call sub_4268d0
        var_28.setValue(eax_2);                        // 0x424419..0x42441d: push eax; ecx = [ebp-0x28]; call sub_418f60
      }
      // 0x424422..0x424445: push 0; push [0x480ce8]; push [0x480ce4]; push [0x480ce0]; push [0x480cdc];
      //                     lea ecx, [esi+0xb0]; mov [ebp-0x24], ecx; call sub_406d24
      const var_24 = this.newGameOptionSpinner;
      var_24.setBarRect(ro_i32(0x480cdc), ro_i32(0x480ce0), ro_i32(0x480ce4), ro_i32(0x480ce8), 0);
      // 0x42444a..0x424461: push 0x164; push 0xa0; push 0x150; push 0x8c; call sub_406db0
      var_24.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      // 0x424466..0x424479: push 0x14; push 0x164; push 0x78; push 0x150; push 0x64; call sub_406e32
      var_24.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      // 0x42447e..0x424497: push 0x14; push 0x164; push 0xb4; push 0x150; push 0xa0; call sub_406ed0
      var_24.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const var_20 = this.maxPlayersSpinner;                      // 0x42449e..0x4244a1: lea ecx, [esi+0x10]; mov [ebp-0x20], ecx
      var_20.setMaxValue(0x14);                           // 0x42449c..0x4244a4: push 0x14; call sub_418f40
      var_20.setValue(0x14);                           // 0x4244a9..0x4244ae: push 0x14; call sub_418f60
      var_20.setMinValue(2);                              // 0x4244b3..0x4244b8: push 0x2; call sub_4268f0
      // 0x4244bd..0x4244da: push 0; push [0x480ca8]; push [0x480ca4]; push [0x480ca0]; push [0x480c9c]; call sub_406d24
      var_20.setBarRect(ro_i32(0x480c9c), ro_i32(0x480ca0), ro_i32(0x480ca4), ro_i32(0x480ca8), 0);
      // 0x4244df..0x4244f6: push 0x164; push 0xa0; push 0x150; push 0x8c; call sub_406db0
      var_20.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      // 0x4244fb..0x42450e: push 0x14; push 0x164; push 0x78; push 0x150; push 0x64; call sub_406e32
      var_20.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      // 0x424513..0x42452c: push 0x14; push 0x164; push 0xb4; push 0x150; push 0xa0; call sub_406ed0
      var_20.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const var_1c = this.playerListScrollBar;                     // 0x424533..0x424539: lea ecx, [esi+0x150]; mov [ebp-0x1c], ecx
      var_1c.setMaxValue(0);                              // 0x424531..0x42453c: push 0x0; call sub_418f40
      var_1c.setValue(0);                              // 0x424541..0x424546: push 0x0; call sub_418f60
      var_1c.setStep(6);                              // 0x42454b..0x424550: push 0x6; call sub_418f80
      var_1c.setVertical(1);                              // 0x424555..0x42455a: push 0x1; call sub_418fa0
      // 0x42455f..0x424578: push 1; push 0x116; push 0x304; push 0x93; push 0x2f0; call sub_406d24
      var_1c.setBarRect(0x2f0, 0x93, 0x304, 0x116, 1);
      // 0x42457d..0x42458e: push 0x167; push 0x3c; push 0x150; push 0x28; call sub_406db0
      var_1c.setThumbSrcRect(0x28, 0x150, 0x3c, 0x167);
      // 0x424593..0x4245a6: push 0x14; push 0x168; push 0x14; push 0x150; push 0x0; call sub_406e32
      var_1c.setDecButtonSrcRects(0, 0x150, 0x14, 0x168, 0x14);
      // 0x4245ab..0x4245be: push 0x14; push 0x164; push 0x50; push 0x150; push 0x3c; call sub_406ed0
      var_1c.setIncButtonSrcRects(0x3c, 0x150, 0x50, 0x164, 0x14);

      const var_18 = this.mapListScrollBar;                     // 0x4245c5..0x4245cb: lea ecx, [esi+0x1f0]; mov [ebp-0x18], ecx
      var_18.setMaxValue(0);                              // 0x4245c3..0x4245ce: push 0x0; call sub_418f40
      var_18.setValue(0);                              // 0x4245d3..0x4245d8: push 0x0; call sub_418f60
      var_18.setStep(6);                              // 0x4245dd..0x4245e2: push 0x6; call sub_418f80
      var_18.setVertical(1);                              // 0x4245e7..0x4245ec: push 0x1; call sub_418fa0
      // 0x4245f1..0x42460a: push 1; push 0x1d6; push 0x304; push 0x152; push 0x2f0; call sub_406d24
      var_18.setBarRect(0x2f0, 0x152, 0x304, 0x1d6, 1);
      // 0x42460f..0x424620: push 0x167; push 0x3c; push 0x150; push 0x28; call sub_406db0
      var_18.setThumbSrcRect(0x28, 0x150, 0x3c, 0x167);
      // 0x424625..0x424638: push 0x14; push 0x168; push 0x14; push 0x150; push 0x0; call sub_406e32
      var_18.setDecButtonSrcRects(0, 0x150, 0x14, 0x168, 0x14);
      // 0x42463d..0x424650: push 0x14; push 0x164; push 0x50; push 0x150; push 0x3c; call sub_406ed0
      var_18.setIncButtonSrcRects(0x3c, 0x150, 0x50, 0x164, 0x14);

      const var_14 = this.startingMoneySpinner;                     // 0x424657..0x42465d: lea ecx, [esi+0x2d8]; mov [ebp-0x14], ecx
      var_14.setMaxValue(0x14);                           // 0x424655..0x424660: push 0x14; call sub_418f40
      var_14.setValue(4);                              // 0x424665..0x42466a: push 0x4; call sub_418f60
      // 0x42466f..0x42468c: push 0; push [0x480d88]; push [0x480d84]; push [0x480d80]; push [0x480d7c]; call sub_406d24
      var_14.setBarRect(ro_i32(0x480d7c), ro_i32(0x480d80), ro_i32(0x480d84), ro_i32(0x480d88), 0);
      // 0x424691..0x4246a8: push 0x164; push 0xa0; push 0x150; push 0x8c; call sub_406db0
      var_14.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      // 0x4246ad..0x4246c0: push 0x14; push 0x164; push 0x78; push 0x150; push 0x64; call sub_406e32
      var_14.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      // 0x4246c5..0x4246de: push 0x14; push 0x164; push 0xb4; push 0x150; push 0xa0; call sub_406ed0
      var_14.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      // 0x4246e3..0x424714: push ([0x480cb8] - [0x480cb0]); push 0x66; push ([0x480cb4] - [0x480cac]); push [0x480cb0];
      //                     push [0x480cac]; push 0x28; lea ecx, [esi+0x290]; mov [ebp-0x10], ecx; call sub_4068a6
      const var_10 = this.playerInfoTextInput;
      var_10.initLayout(0x28, ro_i32(0x480cac), ro_i32(0x480cb0), (ro_i32(0x480cb4) - ro_i32(0x480cac)) | 0, 0x66,
        (ro_i32(0x480cb8) - ro_i32(0x480cb0)) | 0);
      var_10.setScrollWhenFull(1);                              // 0x424719..0x42471e: push 0x1; ecx = [ebp-0x10]; call sub_418fc0
      var_10.setText(0x480d9c);                       // 0x424723..0x42472b: push 0x480d9c ("", _globals.md 0x480d9c); call sub_406960
      var_10.setFocused(1);                              // 0x424730..0x424735: push 0x1; call sub_4072e0
      const var_c = this.gameDescriptionInput;                      // 0x42473a..0x424744: lea eax, [esi+0x4c0]; mov [ebp-0xc], eax
      var_10.setNextWidget(var_c);                          // 0x424740..0x424747: push eax; ecx = [ebp-0x10]; call sub_418fe0
      var_10.setPrevWidget(var_c);                          // 0x42474c..0x424753: push [ebp-0xc]; ecx = [ebp-0x10]; call sub_419000
      G.data_477994.setFocusedWidget(var_10);                  // 0x424758..0x424762: push [ebp-0x10]; ecx = [0x477994]; call sub_4072c0
      if (G.data_4779b0 !== 0) {                          // 0x424767..0x42476e: cmp dword [0x4779b0], 0x0; je 0x424790
        // 0x424770..0x424779: push 0; push 0xc; ecx = 0x4a0cc0; call sub_467000
        const eax_3 = G.data_4a0cc0.getString(0xc, 0);
        // 0x42477e..0x42478b: push eax; lea eax, [esi+0x37c]; push eax; call sub_46956c (sprintf); add esp, 0x8
        sprintf(this.titleText, eax_3);
        // 0x42478e: jmp 0x4247ae
      } else {
        // 0x424790..0x424799: push 1; push 0xc; ecx = 0x4a0cc0; call sub_467000
        const eax_4 = G.data_4a0cc0.getString(0xc, 1);
        // 0x42479e..0x4247ab: push eax; lea eax, [esi+0x37c]; push eax; call sub_46956c (sprintf); add esp, 0x8
        sprintf(this.titleText, eax_4);
      }
      this.hoveredButton = -1;                                 // 0x4247ae..0x4247b3: mov eax, 0xffffffff; mov [esi+0xc], eax
      this.pruneCounter = 0;                                // 0x4247b6..0x4247b8: xor ecx, ecx; mov [esi+0x490], ecx
      this.localPlayerId = 0;                                // 0x4247be: mov word [esi+0x47c], cx
      this.registeredPeerId = -1;                               // 0x4247c5: mov [esi+0x494], eax (0xffffffff)
      this.registeredGameKey = -1;                               // 0x4247cb: mov [esi+0x498], eax (0xffffffff)
      this.isAnnounceDirty = 1;                                // 0x4247d1..0x4247d6: mov eax, 0x1; mov [esi+0x4ac], eax
      this.canStartGame = 0;                                // 0x4247dc: mov [esi+0x4b0], ecx (0)
      this.hasSelectedPlayer = 0;                                // 0x4247e2: mov [esi+0x4b4], ecx (0)
      this.lastAnnounceTick = -5000;                            // 0x4247e8..0x4247ed: mov edx, 0xffffec78; mov [esi+0x4b8], edx
      this.lastStatusTick = -5000;                            // 0x4247f3: mov [esi+0x4bc], edx (0xffffec78)
      this.tickBoxState = 1;                                // 0x4247f9: mov [esi+0x378], eax (1)
      // 0x4247ff..0x42481d: push 0x18; push 0x66; push 0x24e; push 0x1eb; push 0xb7; push 0x26;
      //                     lea ecx, [esi+0x4c0]; mov [ebp-0x8], ecx; call sub_4068a6
      const var_8 = this.gameDescriptionInput;
      var_8.initLayout(0x26, 0xb7, 0x1eb, 0x24e, 0x66, 0x18);
      var_8.setScrollWhenFull(0);                               // 0x424822..0x424827: push 0x0; ecx = [ebp-0x8]; call sub_418fc0
      var_8.setText(0x480d9c);                        // 0x42482c..0x424834: push 0x480d9c (""); call sub_406960
      var_8.setFocused(0);                               // 0x424839..0x42483e: push 0x0; call sub_4072e0
      const var_4 = this.playerInfoTextInput;                      // 0x424843..0x42484d: lea eax, [esi+0x290]; mov [ebp-0x4], eax
      var_8.setNextWidget(var_4);                           // 0x424849..0x424850: push eax; ecx = [ebp-0x8]; call sub_418fe0
      var_8.setPrevWidget(var_4);                           // 0x424855..0x42485c: push [ebp-0x4]; ecx = [ebp-0x8]; call sub_419000
      this.lastDescriptionLength = 0;                                // 0x424861: mov dword [esi+0x508], 0x0
      this.isJoinRequestSent = 0;                                // 0x42486b: mov dword [esi+0x50c], 0x0
      return this;                                         // 0x424875: mov eax, esi
    }

    // Port of sub_424880 — PseudoC-result/sub_424880.c; ghidra fcn.00424880.c; disasm 0x424880
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x424885), plain `ret` (0x42494c). Clears the focus, releases both
    // surfaces and the palette, then destroys the embedded widgets and lists. Returns sub_406a34's eax.
    /** Destructor: clears focus, releases surfaces/palette, destroys widgets and lists. */
    destroyNewGameScreen(): any {
      const esi = G.data_477994.getPrimarySurface();              // 0x424887..0x424892: ecx = [0x477994]; call sub_407800; mov esi, eax
      G.data_477994.setFocusedWidget(0);                       // 0x424894..0x42489c: push 0x0; ecx = [0x477994]; call sub_4072c0
      let ecx: any = this.backgroundSurface;                            // 0x4248a1: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x4248a3..0x4248a5: test ecx, ecx; je 0x4248b3
        ecx.release();                             // 0x4248a7..0x4248aa: push ecx; call [[ecx]+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x4248ad: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x4248b3: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x4248b6..0x4248b8: test ecx, ecx; je 0x4248c7
        ecx.release();                             // 0x4248ba..0x4248bd: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x4248c0: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x4248c7..0x4248cb: cmp dword [ebx+0x8], 0x0; je 0x4248e9
        if (esi !== 0) {                                  // 0x4248cd..0x4248cf: test esi, esi; je 0x4248d9
          esi.setPalette(0);                       // 0x4248d1..0x4248d6: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x4248d9: mov eax, [ebx+0x8]
        eax.release();                             // 0x4248dc..0x4248df: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x4248e2: mov dword [ebx+0x8], 0x0
      }
      this.gameDescriptionInput.destructTextBox();                        // 0x4248e9..0x4248ef: lea ecx, [ebx+0x4c0]; call sub_406114 (CTextWidget dtor)
      this.mapList.clearMaps();                        // 0x4248f4..0x4248fa: lea ecx, [ebx+0x49c]; call sub_448350 (list destroy)
      this.playerEntries.destroyObjList();                        // 0x4248ff..0x424905: lea ecx, [ebx+0x480]; call sub_444936 (list destroy)
      this.startingMoneySpinner.destructSlider();                        // 0x42490a..0x424910: lea ecx, [ebx+0x2d8]; call sub_406a34 (CTextWidget2 dtor)
      this.playerInfoTextInput.destructTextBox();                        // 0x424915..0x42491b: lea ecx, [ebx+0x290]; call sub_406114
      this.mapListScrollBar.destructSlider();                        // 0x424920..0x424926: lea ecx, [ebx+0x1f0]; call sub_406a34
      this.playerListScrollBar.destructSlider();                        // 0x42492b..0x424931: lea ecx, [ebx+0x150]; call sub_406a34
      this.newGameOptionSpinner.destructSlider();                         // 0x424936..0x42493c: lea ecx, [ebx+0xb0]; call sub_406a34
      return this.maxPlayersSpinner.destructSlider();                  // 0x424941..0x424944: lea ecx, [ebx+0x10]; call sub_406a34
    }

    // Port of sub_424950 — PseudoC-result/sub_424950.c; ghidra fcn.00424950.c; disasm 0x424950
    // Init. __thiscall: ecx = this (spilled @0x424954), one stack slot s0 (ret 4 @0x424988/0x42499c), never read.
    // The `push eax` @0x424953 only reserves the local [ebp-0x4]; eax is not a param.
    // Loads the game map list (+0x49c); on failure shows "Game map list loading failed!" and returns 0. Otherwise runs
    // the loader and returns 1 if it succeeded, 0 if not.
    /** Loads the game map list then the screen bitmaps; returns 1 on success, 0 on failure. */
    loadMapListAndBitmaps(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x424957..0x42495d: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.mapList.scanMapFiles();          // 0x424962..0x42496b: ecx = [ebp-0x4]; add ecx, 0x49c; call sub_4483d4
      if (eax === 0) {                                    // 0x424970..0x424972: test eax, eax; jne 0x42498b
        // 0x424974..0x424980: push 1; push 0x480d9d ("Game map list loading failed!", _globals.md 0x480d9d);
        //                     call sub_437280; add esp, 0x8
        appendErrorLog(0x480d9d, 1);
        return 0;                                         // 0x424983: xor eax, eax
      }
      const eax_1 = this.loadScreenBitmaps();                    // 0x42498b..0x42498e: ecx = [ebp-0x4]; call sub_424ab6
      // 0x424993..0x424998: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax_1, 1) ? 0 : 1;
    }

    // Port of sub_4249a0 — PseudoC-result/sub_4249a0.c; ghidra fcn.004249a0.c; disasm 0x4249a0
    // __thiscall: ecx = this (@0x4249a4), plain `ret` (0x4249e6). Clears the text of whichever of the two text inputs
    // (+0x290, +0x4c0) is focused. Returns the last sub_419020 result, or sub_406960's result when +0x4c0 is cleared.
    /** Clears the text of whichever of the two text inputs currently has focus. */
    clearFocusedTextInput(): any {
      let eax: any = G.data_477994.getFocusedWidget();                // 0x4249a6..0x4249ac: ecx = [0x477994]; call sub_419020
      let ecx: any = this.playerInfoTextInput;                          // 0x4249b1: lea ecx, [ebx+0x290]
      if (eax === ecx) {                                  // 0x4249b7..0x4249b9: cmp eax, ecx; jne 0x4249c5
        ecx.setText(0x480d9c);                        // 0x4249bb..0x4249c0: push 0x480d9c (""); call sub_406960 (ecx = this+0x290)
      }
      eax = G.data_477994.getFocusedWidget();                    // 0x4249c5..0x4249cb: ecx = [0x477994]; call sub_419020
      ecx = this.gameDescriptionInput;                              // 0x4249d0: lea ecx, [ebx+0x4c0]
      if (eax === ecx) {                                  // 0x4249d6..0x4249d8: cmp eax, ecx; jne 0x4249e4
        eax = ecx.setText(0x480d9c);                  // 0x4249da..0x4249df: push 0x480d9c (""); call sub_406960 (ecx = this+0x4c0)
      }
      return eax;                                         // 0x4249e4..0x4249e6: pop ebx; pop ebp; ret
    }

    // Port of sub_4249e7 — PseudoC-result/sub_4249e7.c; ghidra fcn.004249e7.c; disasm 0x4249e7
    // __thiscall: ecx = this (spilled @0x4249ef), one stack slot s0 (ret 4). Walks the game map list (+0x49c) from the
    // start to the first entry for which sub_426910 returns nonzero. None → "Panic" (VA 0x480dbb). Otherwise returns
    // sub_426930(entry) when s0 != 0, else sub_426950(entry).
    /** Returns the selected map's display text or file name, or "Panic" if none is selected. */
    getSelectedMapName(wantDisplayText: any): any {
      const var_4 = this.mapList;                    // 0x4249f4..0x4249fd: ecx = [ebp-0x8]; add ecx, 0x49c; mov [ebp-0x4], ecx
      let ebx: any = var_4.iterateMaps(1);                     // 0x4249f2..0x424a05: push 0x1; call sub_448393; mov ebx, eax
      if (ebx !== 0) {                                    // 0x424a07..0x424a09: test ebx, ebx; je 0x424a33
        if (ebx.isSelected() === 0) {                      // 0x424a0b..0x424a14: mov ecx, ebx; call sub_426910; test eax, eax; jne 0x424a33
          const esi = var_4;                              // 0x424a16: mov esi, [ebp-0x4]
          do {
            ebx = esi.iterateMaps(0);                     // 0x424a19..0x424a22: push 0x0; mov ecx, esi; call sub_448393; mov ebx, eax
            if (ebx === 0) break;                         // 0x424a24..0x424a26: test ebx, ebx; je 0x424a33
          } while (ebx.isSelected() === 0);                // 0x424a28..0x424a31: mov ecx, ebx; call sub_426910; test eax, eax; je 0x424a19
        }
      }
      if (ebx === 0) {                                    // 0x424a33..0x424a35: test ebx, ebx; jne 0x424a44
        return 0x480dbb;                                  // 0x424a37: mov eax, 0x480dbb ("Panic", _globals.md 0x480dbb)
      }
      if (wantDisplayText !== 0) {                                     // 0x424a44..0x424a48: cmp dword [ebp+0x8], 0x0; je 0x424a59
        return ebx.getDisplayText();                           // 0x424a4a..0x424a4c: mov ecx, ebx; call sub_426930
      }
      return ebx.getMapName();                             // 0x424a59..0x424a5b: mov ecx, ebx; call sub_426950
    }

    // Port of sub_424a68 — PseudoC-result/sub_424a68.c; ghidra fcn.00424a68.c; disasm 0x424a68
    // __thiscall: ecx = this (spilled @0x424a6e), plain `ret`. Returns the count of list +0x480, or 1 when it is 0.
    /** Returns the number of entries in the player list +0x480, or 1 when it is empty. */
    getPlayerEntryCount(): any {
      const var_4 = this.playerEntries;                    // 0x424a71..0x424a7a: ecx = [ebp-0x8]; add ecx, 0x480; mov [ebp-0x4], ecx
      // 0x424a7d: call sub_419040. X5: var_4 = &this+0x480 (CObjList444920); sub_419040 is CList-typed → field_0x0
      const eax = getListCountSigned(var_4.field_0x0);
      if (eax !== 0) {                                    // 0x424a82..0x424a84: test eax, eax; je 0x424a92
        return getListCountSigned(var_4.field_0x0);               // 0x424a86..0x424a89: ecx = [ebp-0x4]; call sub_419040 (X5: CList)
      }
      return 1;                                           // 0x424a92: mov eax, 0x1
    }

    // Port of sub_424aa0 — PseudoC-result/sub_424aa0.c; ghidra fcn.00424aa0.c; disasm 0x424aa0
    // __thiscall: ecx = this (spilled @0x424aa4), plain `ret` (0x424ab5). Returns spinner #0's value.
    /** Returns the current value of spinner widget #0 (+0x10). */
    getFirstSpinnerValue(): any {
      return this.maxPlayersSpinner.getValue();                // 0x424aa7..0x424aad: ecx = [ebp-0x4]; add ecx, 0x10; call sub_419060
    }

    // Port of sub_424ab6 — PseudoC-result/sub_424ab6.c; ghidra fcn.00424ab6.c; disasm 0x424ab6
    // Loader. __thiscall: ecx = this (@0x424abe), plain `ret` (0x424b2d/0x424c29/0x424c50).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\NewGame.bmp into +0x0 and
    // Pics\NewGameB.bmp into +0x4, sets the buttons' colour key to -1 and hands +0x4 to the five CTextWidget2 widgets.
    // Returns 1, or 0 on failure (both load failures report "Couldn't load Pics\NewGame.bmp").
    /** Loads NewGame.bmp/NewGameB.bmp surfaces and hands the button surface to the widgets. */
    loadScreenBitmaps(): any {
      const var_28 = zeroInit({}, 'CDib');                // [ebp-0x28] stack CDib (decision X2 for stack-local structs)
      var_28.initDib();                                 // 0x424ac0..0x424ac3: lea ecx, [ebp-0x28]; call sub_407d50 (CDib ctor)
      const var_20 = zeroInit({}, 'CDib');                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
      var_20.initDib();                                 // 0x424ac8..0x424acb: lea ecx, [ebp-0x20]; call sub_407d50 (CDib ctor)
      const var_18 = G.data_477994.getPrimarySurface();           // 0x424ad0..0x424adb: ecx = [0x477994]; call sub_407800; mov [ebp-0x18], eax
      const var_10 = G.data_477994.getDirectDraw();           // 0x424ade..0x424ae9: ecx = [0x477994]; call sub_407820; mov [ebp-0x10], eax
      const eax = this.palette;                          // 0x424aec: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x424aef..0x424af1: test eax, eax; je 0x424b79
        var_18.setPalette(eax);                 // 0x424af7..0x424b00: push eax; push [ebp-0x18]; call [[ecx]+0x7c] (SetPalette)
        // 0x424b03..0x424b10: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x424b08). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x424b12..0x424b14: test esi, esi; jne 0x424b2e
          var_20.destructDib();                             // 0x424b16..0x424b19: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
          var_28.destructDib();                             // 0x424b1e..0x424b21: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x424b26: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x424b2e: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x424b33: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x424b46: mov ecx, [ebx+0x8]
        // 0x424b39..0x424b4c: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
        const var_14 = CreatePalette(esi);                // 0x424b4f..0x424b56: push esi; call [0x401f50] CreatePalette; mov [ebp-0x14], eax
        crtOperatorDelete(esi);                                  // 0x424b59..0x424b5a: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_14, 0x24a374f);        // 0x424b5f..0x424b67: push 0x24a374f; push [ebp-0x14]; call [0x401f54] (result unused)
        DeleteObject(var_14);                             // 0x424b6d..0x424b70: push [ebp-0x14]; call [0x401f5c] DeleteObject
        // 0x424b76: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x424b79..0x424b8a: push 0; push 0; push 0x480dc1 ("Pics\NewGame.bmp", _globals.md 0x480dc1); push [ebp-0x10];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, passed literally per _abi.json s0..s3)
      let eax_5: any = ddLoadBitmap(var_10, 0x480dc1, 0, 0);
      this.backgroundSurface = eax_5;                              // 0x424b8d: mov [ebx], eax
      if (eax_5 !== 0) {                                  // 0x424b8f..0x424b91: test eax, eax; je 0x424c2a
        // 0x424b97..0x424ba8: push 0; push 0; push 0x480dd2 ("Pics\NewGameB.bmp", _globals.md 0x480dd2); push [ebp-0x10];
        //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
        eax_5 = ddLoadBitmap(var_10, 0x480dd2, 0, 0);
        // 0x424bab..0x424bb2: lea ecx, [ebx+0x4]; mov [ecx], eax; mov [ebp-0x4], ecx (var_4 = &this->field_0x4)
        this.buttonSurface = eax_5;
        if (eax_5 !== 0) {                                // 0x424bb0..0x424bb5: test eax, eax; je 0x424c2a
          ddSetColorKey(eax_5, -1);                          // 0x424bb7..0x424bba: push -0x1; push eax; call sub_407ce7
          this.newGameOptionSpinner.setSourceSurface(this.buttonSurface);      // 0x424bbf..0x424bca: push [[ebp-0x4]]; lea ecx, [ebx+0xb0]; call sub_406f74
          this.maxPlayersSpinner.setSourceSurface(this.buttonSurface);      // 0x424bcf..0x424bd7: push [[ebp-0x4]]; lea ecx, [ebx+0x10]; call sub_406f74
          this.mapListScrollBar.setSourceSurface(this.buttonSurface);     // 0x424bdc..0x424be7: push [[ebp-0x4]]; lea ecx, [ebx+0x1f0]; call sub_406f74
          this.playerListScrollBar.setSourceSurface(this.buttonSurface);     // 0x424bec..0x424bf7: push [[ebp-0x4]]; lea ecx, [ebx+0x150]; call sub_406f74
          this.startingMoneySpinner.setSourceSurface(this.buttonSurface);     // 0x424bfc..0x424c07: push [[ebp-0x4]]; lea ecx, [ebx+0x2d8]; call sub_406f74
          var_20.destructDib();                             // 0x424c0c..0x424c0f: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
          var_28.destructDib();                             // 0x424c14..0x424c17: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
          // 0x424c1c: add esp, 0x8 (pops the sub_407ce7 arguments)
          return 1;                                       // 0x424c1f: mov eax, 0x1
        }
      }
      // 0x424c2a..0x424c31: push 0; push 0x480de4 ("Couldn't load Pics\NewGame.bmp", _globals.md 0x480de4); call sub_437280
      appendErrorLog(0x480de4, 0);
      var_20.destructDib();                                 // 0x424c36..0x424c39: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
      var_28.destructDib();                                 // 0x424c3e..0x424c41: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
      // 0x424c46: add esp, 0x8 (pops the sub_437280 arguments)
      return 0;                                           // 0x424c49: xor eax, eax
    }

    // Port of sub_424c51 — PseudoC-result/sub_424c51.c; ghidra fcn.00424c51.c; disasm 0x424c51
    // Draw. __thiscall/fastcall: ecx = this (@0x424c5d), plain `ret` (0x424f15). Updates the "start"/"ready" button
    // flags (+0x4b0/+0x4b4), clamps the two scroll bars and spinner #0, blits the background, the enabled/hovered
    // buttons, draws the widgets, then (inside GetDC/ReleaseDC) the texts and the visible rows of both lists; after
    // ReleaseDC blits a marker per visible player row and the +0x378 tick box, and finally removes every player entry
    // (other than +0x47c) for which var_84->vtable[0x8] returns 0. Every exit returns eax = 0 (0x424edc xor, or the
    // ebx = eax = 0 list-end paths).
    /** Draws background, buttons, widgets, texts and lists; prunes stale player entries. */
    drawScreen(): any {
      const var_f0 = G.data_477994.getBackBuffer();           // 0x424c5f..0x424c6a: ecx = [0x477994]; call sub_41ab62; mov [ebp-0xf0], eax (back buffer)
      const var_88 = G.data_477994.getConfig();           // 0x424c70..0x424c7b: ecx = [0x477994]; call sub_414b40; mov [ebp-0x88], eax
      const var_84 = G.data_477994.getCommObject();           // 0x424c81..0x424c8c: ecx = [0x477994]; call sub_408e80; mov [ebp-0x84], eax
      const var_4c = this.playerEntries;                     // 0x424c92..0x424c98: lea ecx, [edi+0x480]; mov [ebp-0x4c], ecx
      let flag_4b0: any = false;
      // 0x424c9b..0x424ca3: call sub_444c20; test ax, ax; je 0x424cf4
      if (lo16u(var_4c.areAllItemsReady()) !== 0) {
        // 0x424ca5..0x424cb5: cmp dword [edi+0x494], -0x1; jne 0x424cb7; cmp dword [0x4779b0], 0x0; je 0x424cf4
        if ((this.registeredPeerId | 0) !== -1 || G.data_4779b0 !== 0) {
          // 0x424cb7..0x424cbf: ecx = [ebp-0x4c]; call sub_419040; mov [ebp-0x94], eax
          // X5: var_4c = &this+0x480 (CObjList444920); sub_419040 is CList-typed → field_0x0
          const var_94 = getListCountSigned(var_4c.field_0x0);
          const var_48 = this.maxPlayersSpinner;                  // 0x424cc5..0x424cc8: lea ecx, [edi+0x10]; mov [ebp-0x48], ecx
          // 0x424ccb..0x424cd6: call sub_426970; cmp eax, [ebp-0x94]; jg 0x424cf4 (signed)
          if (!((var_48.getMinValue() | 0) > var_94)) {
            // 0x424cd8..0x424ce6: ecx = [ebp-0x48]; call sub_419060; cmp eax, [ebp-0x94]; jl 0x424cf4 (signed)
            if (!((var_48.getValue() | 0) < var_94)) {
              flag_4b0 = true;
            }
          }
        }
      }
      if (flag_4b0) {
        this.canStartGame = 1;                              // 0x424ce8: mov dword [edi+0x4b0], 0x1; jmp 0x424cfe
      } else {
        this.canStartGame = 0;                              // 0x424cf4: mov dword [edi+0x4b0], 0x0
      }
      const var_44 = this.playerEntries;                     // 0x424d00..0x424d06: lea ecx, [edi+0x480]; mov [ebp-0x44], ecx
      let ebx: any = var_44.getFirstOrNextItem(1);                    // 0x424cfe..0x424d0e: push 0x1; call sub_444a70; mov ebx, eax
      this.hasSelectedPlayer = 0;                                // 0x424d10: mov dword [edi+0x4b4], 0x0
      if (ebx !== 0) {                                    // 0x424d1a..0x424d1c: test ebx, ebx; je 0x424d46
        if (isPlayerEntrySelected(ebx) === 0) {                      // 0x424d1e..0x424d27: mov ecx, ebx; call sub_426990; test eax, eax; jne 0x424d46
          const esi = var_44;                             // 0x424d29: mov esi, [ebp-0x44]
          do {
            ebx = esi.getFirstOrNextItem(0);                     // 0x424d2c..0x424d35: push 0x0; mov ecx, esi; call sub_444a70; mov ebx, eax
            if (ebx === 0) break;                         // 0x424d37..0x424d39: test ebx, ebx; je 0x424d46
          } while (isPlayerEntrySelected(ebx) === 0);                // 0x424d3b..0x424d44: mov ecx, ebx; call sub_426990; test eax, eax; je 0x424d2c
        }
      }
      if (ebx !== 0) {                                    // 0x424d46..0x424d48: test ebx, ebx; je 0x424d54
        this.hasSelectedPlayer = 1;                              // 0x424d4a: mov dword [edi+0x4b4], 0x1
      }

      // 0x424d54..0x424d62: lea ecx, [edi+0x480]; call sub_419040; add eax, -0x8; mov [ebp-0x94], eax
      // X5: +0x480 is a CObjList444920; sub_419040 is CList-typed → field_0x0
      let var_94: any = (getListCountSigned(this.playerEntries.field_0x0) + -0x8) | 0;
      if (var_94 > 0) {                                   // 0x424d68..0x424d6a: test eax, eax; jle 0x424d98 (signed)
        const var_40 = this.playerListScrollBar;                   // 0x424d6d..0x424d73: lea ecx, [edi+0x150]; mov [ebp-0x40], ecx
        var_40.setMaxValue(var_94);                       // 0x424d6c..0x424d76: push eax; call sub_418f40
        // 0x424d7b..0x424d89: ecx = [ebp-0x40]; call sub_419060; cmp eax, [ebp-0x94]; jle 0x424db2 (signed)
        if ((var_40.getValue() | 0) > var_94) {
          // 0x424d8b..0x424d91: push [ebp-0x94]; call sub_418f60 — ecx is still [ebp-0x40] (sub_419060 @0x419060
          // only spills ecx to its own frame and never writes it)
          var_40.setValue(var_94);
        }
      } else {
        const var_3c = this.playerListScrollBar;                   // 0x424d9a..0x424da0: lea ecx, [edi+0x150]; mov [ebp-0x3c], ecx
        var_3c.setMaxValue(0);                            // 0x424d98..0x424da3: push 0x0; call sub_418f40
        var_3c.setValue(0);                            // 0x424da8..0x424dad: push 0x0; ecx = [ebp-0x3c]; call sub_418f60
      }
      // 0x424db2..0x424dc0: lea ecx, [edi+0x49c]; call sub_4269b0; add eax, -0x8; mov [ebp-0x94], eax
      var_94 = (this.mapList.getMapCount() + -0x8) | 0;
      if (var_94 > 0) {                                   // 0x424dc6..0x424dc8: test eax, eax; jle 0x424df6 (signed)
        const var_38 = this.mapListScrollBar;                   // 0x424dcb..0x424dd1: lea ecx, [edi+0x1f0]; mov [ebp-0x38], ecx
        var_38.setMaxValue(var_94);                       // 0x424dca..0x424dd4: push eax; call sub_418f40
        // 0x424dd9..0x424de7: ecx = [ebp-0x38]; call sub_419060; cmp eax, [ebp-0x94]; jle 0x424e10 (signed)
        if ((var_38.getValue() | 0) > var_94) {
          var_38.setValue(var_94);                     // 0x424de9..0x424def: push [ebp-0x94]; call sub_418f60 (ecx still [ebp-0x38])
        }
      } else {
        const var_34 = this.mapListScrollBar;                   // 0x424df8..0x424dfe: lea ecx, [edi+0x1f0]; mov [ebp-0x34], ecx
        var_34.setMaxValue(0);                            // 0x424df6..0x424e01: push 0x0; call sub_418f40
        var_34.setValue(0);                            // 0x424e06..0x424e0b: push 0x0; ecx = [ebp-0x34]; call sub_418f60
      }

      const var_30 = this.mapList;                     // 0x424e12..0x424e18: lea ecx, [edi+0x49c]; mov [ebp-0x30], ecx
      ebx = var_30.iterateMaps(1);                        // 0x424e10..0x424e20: push 0x1; call sub_448393; mov ebx, eax
      if (ebx !== 0) {                                    // 0x424e22..0x424e24: test ebx, ebx; je 0x424e4e
        if (ebx.isSelected() === 0) {                      // 0x424e26..0x424e2f: mov ecx, ebx; call sub_426910; test eax, eax; jne 0x424e4e
          const esi = var_30;                             // 0x424e31: mov esi, [ebp-0x30]
          do {
            ebx = esi.iterateMaps(0);                     // 0x424e34..0x424e3d: push 0x0; mov ecx, esi; call sub_448393; mov ebx, eax
            if (ebx === 0) break;                         // 0x424e3f..0x424e41: test ebx, ebx; je 0x424e4e
          } while (ebx.isSelected() === 0);                // 0x424e43..0x424e4c: mov ecx, ebx; call sub_426910; test eax, eax; je 0x424e34
        }
      }
      if (ebx !== 0) {                                    // 0x424e4e..0x424e50: test ebx, ebx; je 0x424e8b
        const eax_d = ebx.getMapPlayerCount();                    // 0x424e52..0x424e54: mov ecx, ebx; call sub_4269d0
        const var_2c = this.maxPlayersSpinner;                    // 0x424e5a..0x424e5d: lea ecx, [edi+0x10]; mov [ebp-0x2c], ecx
        var_2c.setMaxValue(eax_d);                        // 0x424e59..0x424e60: push eax; call sub_418f40
        const eax_v = var_2c.getValue();                 // 0x424e65..0x424e68: ecx = [ebp-0x2c]; call sub_419060
        // 0x424e6d..0x424e78: push eax; call sub_4269f0 (ecx still [ebp-0x2c]: sub_419060 never writes ecx);
        //                     mov ecx, eax; pop eax; cmp eax, ecx; jle 0x424e8b (signed)
        const ecx_m = var_2c.getMaxValue();
        if ((eax_v | 0) > (ecx_m | 0)) {
          const eax_m = var_2c.getMaxValue();               // 0x424e7a..0x424e7d: ecx = [ebp-0x2c]; call sub_4269f0
          var_2c.setValue(eax_m);                      // 0x424e82..0x424e86: push eax; ecx = [ebp-0x2c]; call sub_418f60
        }
      }
      if (var_84 !== 0) {                                 // 0x424e8b..0x424e92: cmp dword [ebp-0x84], 0x0; je 0x424ea8
        const eax_s = this.maxPlayersSpinner.getValue();         // 0x424e94..0x424e97: lea ecx, [edi+0x10]; call sub_419060
        // 0x424e9c..0x424ea5: push eax; ecx = [ebp-0x84]; mov eax, [ecx]; call [eax+0x34] (result unused)
        var_84.vt34(eax_s);
      }
      this.newGameOptionSpinner.autoRepeatPressedButton();                         // 0x424ea8..0x424eae: lea ecx, [edi+0xb0]; call sub_407228
      this.maxPlayersSpinner.autoRepeatPressedButton();                         // 0x424eb3..0x424eb6: lea ecx, [edi+0x10]; call sub_407228
      this.mapListScrollBar.autoRepeatPressedButton();                        // 0x424ebb..0x424ec1: lea ecx, [edi+0x1f0]; call sub_407228
      this.playerListScrollBar.autoRepeatPressedButton();                        // 0x424ec6..0x424ecc: lea ecx, [edi+0x150]; call sub_407228
      this.startingMoneySpinner.autoRepeatPressedButton();                        // 0x424ed1..0x424ed7: lea ecx, [edi+0x2d8]; call sub_407228
      // [ebp-0x100] RECT: +0x0 left [ebp-0x100], +0x4 top [ebp-0xfc], +0x8 right [ebp-0xf8], +0xc bottom [ebp-0xf4]
      const var_100 = zeroInit({}, 'W32_RECT');           // stack-local SDK struct (§12d)
      var_100.field_0x0 = 0;                              // 0x424edc..0x424ede: xor eax, eax; mov [ebp-0x100], eax
      var_100.field_0x4 = 0;                              // 0x424ee4: mov [ebp-0xfc], eax
      var_100.field_0x8 = 0x320;                          // 0x424eea: mov dword [ebp-0xf8], 0x320
      var_100.field_0xc = 0x258;                          // 0x424ef4: mov dword [ebp-0xf4], 0x258
      if (var_f0 === 0) {                                 // 0x424efe..0x424f04: cmp [ebp-0xf0], eax(0); je 0x424f0f
        return 0;                                         // 0x424f0f: eax = 0 (xor @0x424edc)
      }
      if (this.backgroundSurface === 0) {                          // 0x424f06..0x424f08: cmp dword [edi], eax(0); je 0x424f0f
        return 0;
      }
      if (this.buttonSurface === 0) {                          // 0x424f0a..0x424f0d: cmp dword [edi+0x4], eax(0); jne 0x424f1e (else 0x424f0f)
        return 0;
      }
      for (;;) {
        // 0x424f1e..0x424f3b: push 0; push &rect; push dword [edi]; push 0; push 0; push [ebp-0xf0];
        //                     call [[ebp-0xf0]+0x1c] (BltFast)
        ebx = var_f0.bltFast(0, 0, this.backgroundSurface, var_100, 0);   // 0x424f3e: mov ebx, eax
        if (ebx === 0) break;                             // 0x424f40..0x424f42: test ebx, ebx; je 0x424f57
        // 0x424f44..0x424f4a: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x424f16
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x424f4c..0x424f51: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x424f53..0x424f55: test ebx, ebx; je 0x424f16 (else fall to 0x424f57)
        }
        // 0x424f16..0x424f1c: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); jne 0x424f57 (else loop to 0x424f1e)
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x424f57..0x424f64: cmp dword [edi+0x4b4], 0x0; je 0x424fbb; cmp dword [edi+0xc], 0x0; je 0x424fbb
      if (this.hasSelectedPlayer !== 0 && this.hoveredButton !== 0) {
        var_100.field_0x0 = ro_i32(0x480d4c);             // 0x424f66..0x424f6b: mov eax, [0x480d4c]; mov [ebp-0x100], eax
        var_100.field_0x4 = ro_i32(0x480d50);             // 0x424f71..0x424f76: mov eax, [0x480d50]; mov [ebp-0xfc], eax
        var_100.field_0x8 = ro_i32(0x480d54);             // 0x424f7c..0x424f81: mov eax, [0x480d54]; mov [ebp-0xf8], eax
        var_100.field_0xc = ro_i32(0x480d58);             // 0x424f87..0x424f8c: mov eax, [0x480d58]; mov [ebp-0xf4], eax
        // 0x424f92..0x424fb8: push 0x11; push &rect; push [edi+0x4]; push [0x480c50]; push [0x480c4c]; push [ebp-0xf0];
        //                     call [[ebp-0xf0]+0x1c] (BltFast; result unused)
        var_f0.bltFast(ro_i32(0x480c4c), ro_i32(0x480c50), this.buttonSurface, var_100, 0x11);
      }
      // 0x424fbb..0x424fc8: cmp dword [edi+0x4b0], 0x0; je 0x42501f; cmp dword [edi+0xc], 0x1; je 0x42501f
      if (this.canStartGame !== 0 && this.hoveredButton !== 1) {
        var_100.field_0x0 = ro_i32(0x480d5c);             // 0x424fca..0x424fcf: mov eax, [0x480d5c]; mov [ebp-0x100], eax
        var_100.field_0x4 = ro_i32(0x480d60);             // 0x424fd5..0x424fda: mov eax, [0x480d60]; mov [ebp-0xfc], eax
        var_100.field_0x8 = ro_i32(0x480d64);             // 0x424fe0..0x424fe5: mov eax, [0x480d64]; mov [ebp-0xf8], eax
        var_100.field_0xc = ro_i32(0x480d68);             // 0x424feb..0x424ff0: mov eax, [0x480d68]; mov [ebp-0xf4], eax
        // 0x424ff6..0x42501c: push 0x11; push &rect; push [edi+0x4]; push [0x480c60]; push [0x480c5c]; push [ebp-0xf0];
        //                     call [[ebp-0xf0]+0x1c] (BltFast; result unused)
        var_f0.bltFast(ro_i32(0x480c5c), ro_i32(0x480c60), this.buttonSurface, var_100, 0x11);
      }
      // 0x42501f..0x425026: lea eax, [edi+0xc]; mov ecx, [eax]; test ecx, ecx; js 0x425098
      if (this.hoveredButton >= 0) {
        var_100.field_0x0 = ro_i32(0x480cec + (this.hoveredButton << 5));   // 0x425028..0x425031: shl ecx, 5; mov ecx, [ecx+0x480cec]
        var_100.field_0x4 = ro_i32(0x480cf0 + (this.hoveredButton << 5));   // 0x425037..0x425042: shl ecx, 5; mov ecx, [ecx+0x480cf0]
        var_100.field_0x8 = ro_i32(0x480cf4 + (this.hoveredButton << 5));   // 0x425048..0x425053: shl ecx, 5; mov ecx, [ecx+0x480cf4]
        var_100.field_0xc = ro_i32(0x480cf8 + (this.hoveredButton << 5));   // 0x425059..0x425064: shl ecx, 5; mov ecx, [ecx+0x480cf8]
        // 0x42506a..0x425095: push 0x11; push &rect; push [edi+0x4]; eax = [edi+0xc] << 4; push [eax+0x480c50];
        //                     push [eax+0x480c4c]; push [ebp-0xf0]; call [[ebp-0xf0]+0x1c] (BltFast; result unused)
        const off = this.hoveredButton << 4;
        var_f0.bltFast(ro_i32(0x480c4c + off), ro_i32(0x480c50 + off), this.buttonSurface, var_100, 0x11);
      }
      const var_20 = this.newGameOptionSpinner;                      // 0x425098..0x4250a0: lea ecx, [edi+0xb0]; mov [ebp-0x20], ecx
      var_20.draw();                         // 0x42509e..0x4250a3: mov eax, [ecx]; call [eax] (CTextWidget2 slot 0)
      const w_10 = this.maxPlayersSpinner;
      w_10.draw();                             // 0x4250a5..0x4250ab: lea ecx, [edi+0x10]; call [[edi+0x10]]
      const w_290 = this.playerInfoTextInput;
      w_290.draw();                           // 0x4250ad..0x4250b9: lea ecx, [edi+0x290]; call [[edi+0x290]] (CTextWidget slot 0)
      const w_4c0 = this.gameDescriptionInput;
      w_4c0.draw();                           // 0x4250bb..0x4250c7: lea ecx, [edi+0x4c0]; call [[edi+0x4c0]]
      const w_1f0 = this.mapListScrollBar;
      w_1f0.draw();                           // 0x4250c9..0x4250d5: lea ecx, [edi+0x1f0]; call [[edi+0x1f0]]
      const w_150 = this.playerListScrollBar;
      w_150.draw();                           // 0x4250d7..0x4250e3: lea ecx, [edi+0x150]; call [[edi+0x150]]
      const w_2d8 = this.startingMoneySpinner;
      w_2d8.draw();                           // 0x4250e5..0x4250f1: lea ecx, [edi+0x2d8]; call [[edi+0x2d8]]
      const var_ec = localRef(0);                         // [ebp-0xec] HDC out-param (written by GetDC before any read)
      // [ebp-0xe8] char buffer: 0x54 bytes up to the next local [ebp-0x94] (stack frame layout of sub_424c51).
      const var_e8 = new Int8Array(0x54);
      // 0x4250f3..0x425108: lea eax, [ebp-0xec]; push eax; push [ebp-0xf0]; call [[ebp-0xf0]+0x44] (GetDC)
      const eax_dc = var_f0.getDC(var_ec);
      if (eax_dc === 0) {                                 // 0x42510b..0x42510d: test eax, eax; jne 0x42545d
        // 0x425113..0x425147: push 2; push 2; push ([0x480c84] - [0x480c7c]); push [0x480c80]; push [0x480c7c];
        //                     ecx = [ebp-0x88]; call sub_414e20; push eax; push [ebp-0xec]; ecx = [0x477994];
        //                     call sub_41a648
        const w_c = (ro_i32(0x480c84) - ro_i32(0x480c7c)) | 0;
        const eax_n = var_88.getPlayerName();
        drawShadowedTextAligned(var_ec.get(), eax_n, ro_i32(0x480c7c), ro_i32(0x480c80), w_c, 2, 2);
        const eax_p = var_88.getNewGameOption();                 // 0x42514c..0x425152: ecx = [ebp-0x88]; call sub_4268d0
        // 0x425157..0x425165: push eax; ecx = [ebp-0x20]; call sub_419060; mov edx, eax; pop eax; cmp eax, edx; je 0x425189
        const edx_p = var_20.getValue();
        if (eax_p !== edx_p) {
          // 0x425167: call sub_419060 — ecx is still [ebp-0x20] (sub_419060 never writes ecx)
          const eax_v = var_20.getValue();
          var_88.setNewGameOption(eax_v);                      // 0x42516c..0x425173: push eax; ecx = [ebp-0x88]; call sub_405fa8
          // 0x425178..0x425184: push [0x4779ac] (ro pointer constant 0x47799c, _globals.md 0x4779ac); ecx = [ebp-0x88];
          //                     call sub_405d95
          var_88.saveConfigFile(ro_u32(0x4779ac));
        }
        if (lo16u(G.data_476970) !== 0) {                 // 0x425189..0x425191: cmp word [0x476970], 0x0; je 0x4251bf
          // 0x425193..0x4251b8: push 2; push 2; push 0xd2; push 0x142; push 0xa9; push [0x488c24]; push [ebp-0xec];
          //                     ecx = [0x477994]; call sub_41a648
          drawShadowedTextAligned(var_ec.get(), G.data_488c10[5], 0xa9, 0x142, 0xd2, 2, 2);   // [0x488c24] = data_488c10[5]
          // 0x4251bd: jmp 0x4251f5
        } else {
          // 0x4251bf..0x4251f0: push 2; push 2; push 0xd2; push 0x142; push 0xa9; lea ecx, [edi+0xb0]; call sub_419060;
          //                     push [4*eax+0x488c10]; push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
          const eax_i = this.newGameOptionSpinner.getValue();
          drawShadowedTextAligned(var_ec.get(), G.data_488c10[eax_i], 0xa9, 0x142, 0xd2, 2, 2);
        }
        // 0x4251f5..0x42520a: lea ecx, [edi+0x10]; call sub_419060; push eax; push 0x480e06 ("%ld"); push &buf;
        //                     call sub_46956c (sprintf; its 3 slots are popped by the add esp, 0x18 @0x4252b9)
        sprintf(var_e8, 0x480e06, this.maxPlayersSpinner.getValue());
        // 0x42520f..0x425232: push 2; push 2; push 0x3b; push 0x17c; push 0x148; push &buf; push [ebp-0xec];
        //                     ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(var_ec.get(), var_e8, 0x148, 0x17c, 0x3b, 2, 2);
        // 0x425237..0x42524e: lea ecx, [edi+0x2d8]; call sub_419060; imul ecx, eax, 0xc350; push ecx; call sub_408ad0;
        //                     add esp, 0x4
        const eax_f = formatNumberWithSpaces(Math.imul(this.startingMoneySpinner.getValue(), 0xc350));
        // 0x425251..0x42525e: push eax; push 0x480e03 ("%s"); push &buf; call sub_46956c (3 slots, popped @0x4252b9)
        sprintf(var_e8, 0x480e03, eax_f);
        // 0x425263..0x425286: push 2; push 2; push 0x64; push 0x19c; push 0x125; push &buf; push [ebp-0xec];
        //                     ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(var_ec.get(), var_e8, 0x125, 0x19c, 0x64, 2, 2);
        let esi: any = ro_i32(0x480cc0);                       // 0x42528b: mov esi, [0x480cc0]
        const var_80 = CreateSolidBrush(0x2000000);       // 0x425291..0x42529c: push 0x2000000; call [0x401f58] CreateSolidBrush; mov [ebp-0x80], eax
        const var_1c = this.playerEntries;                   // 0x4252a1..0x4252a7: lea ecx, [edi+0x480]; mov [ebp-0x1c], ecx
        ebx = var_1c.getFirstOrNextItem(1);                      // 0x42529f..0x4252af: push 0x1; call sub_444a70; mov ebx, eax
        var_94 = 0;                                       // 0x4252b1..0x4252b3: xor ecx, ecx; mov [ebp-0x94], ecx
        // 0x4252b9: add esp, 0x18 (pops the two sprintf calls @0x42520a / 0x42525e)
        // 0x4252bc..0x4252cf: lea ecx, [edi+0x150]; call sub_419060; xor edx, edx; cmp eax, edx; jle 0x425300 (signed);
        //                     test ebx, ebx; je 0x425300
        if ((this.playerListScrollBar.getValue() | 0) > 0 && ebx !== 0) {
          const var_7c = var_1c;                          // 0x4252d1..0x4252d4: edx = [ebp-0x1c]; mov [ebp-0x7c], edx
          const var_78 = this.playerListScrollBar;                 // 0x4252d7: mov [ebp-0x78], ecx (ecx still edi+0x150 after sub_419060)
          do {
            ebx = var_7c.getFirstOrNextItem(0);                  // 0x4252da..0x4252e4: push 0x0; ecx = [ebp-0x7c]; call sub_444a70; mov ebx, eax
            var_94 = (var_94 + 1) | 0;                    // 0x4252e6: inc dword [ebp-0x94]
            // 0x4252ec..0x4252fa: ecx = [ebp-0x78]; call sub_419060; cmp eax, [ebp-0x94]; jle 0x425300 (signed)
            if ((var_78.getValue() | 0) <= var_94) break;
          } while (ebx !== 0);                            // 0x4252fc..0x4252fe: test ebx, ebx; jne 0x4252da
        }
        // 0x425300..0x42530f: test ebx, ebx; je 0x425315; ecx = [0x480cc8] + -0xe; cmp ecx, esi; jg 0x4254bd (signed)
        if (ebx !== 0 && ((ro_i32(0x480cc8) + -0xe) | 0) > esi) {
          // 0x4254bd
          const var_70 = this.playerEntries;                 // 0x4254c6..0x4254cc: lea ecx, [edi+0x480]; mov [ebp-0x70], ecx
          for (;;) {
            // 0x4254cf..0x4254dc: mov ecx, ebx; call sub_419080; ecx = [ebp-0x74]; cmp ax, word [ecx]; je 0x4256fa
            if (lo16u(ebx.getPlayerId()) === lo16u(this.localPlayerId)) {
              // 0x4256fa..0x425710: push 5; push 0xc; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
              //                     call sub_46956c (its 2 slots are popped by the add esp, 0x8 @0x425743)
              sprintf(var_e8, G.data_4a0cc0.getString(0xc, 5));
              // 0x425715..0x42573e: push 2; push 2; push 0x5e; push [0x480c80]; push [0x480c84]+0x3; push &buf;
              //                     push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(var_ec.get(), var_e8, (ro_i32(0x480c84) + 0x3) | 0, ro_i32(0x480c80), 0x5e, 2, 2);
              // 0x425743: add esp, 0x8
            } else {
              let var_90: any;
              // 0x4254e2..0x4254eb: mov ecx, ebx; call sub_408e60; test eax, eax; je 0x4254f9
              if (isPlayerSlotStatusNegative(ebx) !== 0) {
                var_90 = 1;                               // 0x4254ed: mov dword [ebp-0x90], 0x1
              } else {
                var_90 = 2;                               // 0x4254f9: mov dword [ebp-0x90], 0x2
              }
              // 0x425503..0x42550c: mov ecx, ebx; call sub_426990; test eax, eax; je 0x42554b
              if (isPlayerEntrySelected(ebx) !== 0) {
                var_100.field_0x0 = ro_i32(0x480cbc);     // 0x42550e..0x425514: mov ecx, [0x480cbc]; mov [ebp-0x100], ecx
                var_100.field_0x4 = esi;                  // 0x42551a: mov [ebp-0xfc], esi
                var_100.field_0x8 = ro_i32(0x480cc4);     // 0x425520..0x425526: mov ecx, [0x480cc4]; mov [ebp-0xf8], ecx
                var_100.field_0xc = (esi + 0xf) | 0;      // 0x42552c..0x42552f: lea ecx, [esi+0xf]; mov [ebp-0xf4], ecx
                // 0x425535..0x425545: push [ebp-0x80]; push &rect; push [ebp-0xec]; call [0x401fdc] FillRect
                FillRect(var_ec.get(), var_100, var_80);
              }
              // 0x42554b..0x425555: mov ecx, ebx; call sub_4190a0; cmp byte [eax], 0x0; jne 0x42592c
              if (cbyte(getPlayerEntryName(ebx), 0) !== 0) {
                // 0x42592c..0x425935: mov ecx, ebx; call sub_408e60; test eax, eax; je 0x425962
                if (isPlayerSlotStatusNegative(ebx) !== 0) {
                  // 0x425937..0x42595a: mov ecx, ebx; call sub_4190a0; push eax; push 2; push 0xc; ecx = 0x4a0cc0;
                  //                     call sub_467000 (pops 2); push eax; push &buf; call sub_46956c; add esp, 0xc
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0xe8] here (decision X8:
                  // unbounded sprintf of an entry string)
                  const eax_q = getPlayerEntryName(ebx);
                  sprintf(var_e8, G.data_4a0cc0.getString(0xc, 2), eax_q);
                } else {
                  // 0x425962..0x42597b: mov ecx, ebx; call sub_4190a0; push eax; push 0x480e03 ("%s"); push &buf;
                  //                     call sub_46956c; add esp, 0xc
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0xe8] here (decision X8)
                  sprintf(var_e8, 0x480e03, getPlayerEntryName(ebx));
                }
                // 0x42595d / 0x42597e: jmp 0x425579
              } else {
                // 0x42555b..0x425576: push 3; push 0xc; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
                //                     call sub_46956c; add esp, 0x8
                sprintf(var_e8, G.data_4a0cc0.getString(0xc, 3));
              }
              // 0x425579..0x4255a8: push [ebp-0x90]; push 1; push ([0x480c84] - [0x480c7c]); push esi; push [0x480c7c];
              //                     push &buf; push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(var_ec.get(), var_e8, ro_i32(0x480c7c), esi, (ro_i32(0x480c84) - ro_i32(0x480c7c)) | 0, 1, var_90);
              let var_8c: any = 0;                             // 0x4255ad: mov dword [ebp-0x8c], 0x0
              if (var_84 === 0) {                         // 0x4255b7..0x4255be: cmp dword [ebp-0x84], 0x0; jne 0x4255e0
                // 0x4255c0..0x4255db: push 4; push 0xc; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
                //                     call sub_46956c; add esp, 0x8
                sprintf(var_e8, G.data_4a0cc0.getString(0xc, 4));
              } else {
                // 0x4255e0..0x4255f0: mov ecx, ebx; call sub_419080; push eax; ecx = [ebp-0x84]; call [[ecx]+0x8]
                const eax_k = ebx.getPlayerId();
                var_8c = var_84.getPlayerPing(eax_k);   // 0x4255f3: mov [ebp-0x8c], eax
                // 0x4255f9..0x42560b: push eax; push 0x480e06 ("%ld"); push &buf; call sub_46956c; add esp, 0xc
                sprintf(var_e8, 0x480e06, var_8c);
              }
              if ((var_8c | 0) <= 0x3e8) {                // 0x42560e..0x425618: cmp dword [ebp-0x8c], 0x3e8; jg 0x425645 (signed)
                // 0x42561a..0x42563e: push 0; push 1; push 0x5e; push esi; push [0x480c84]+0x3; push &buf;
                //                     push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_ec.get(), var_e8, (ro_i32(0x480c84) + 0x3) | 0, esi, 0x5e, 1, 0);
              } else if ((var_8c | 0) <= 0x5dc) {         // 0x425645..0x42564f: cmp dword [ebp-0x8c], 0x5dc; jg 0x42567c (signed)
                // 0x425651..0x425675: push 2; push 1; push 0x5e; push esi; push [0x480c84]+0x3; push &buf;
                //                     push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_ec.get(), var_e8, (ro_i32(0x480c84) + 0x3) | 0, esi, 0x5e, 1, 2);
              } else {
                // 0x42567c..0x4256a0: push 1; push 1; push 0x5e; push esi; push [0x480c84]+0x3; push &buf;
                //                     push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_ec.get(), var_e8, (ro_i32(0x480c84) + 0x3) | 0, esi, 0x5e, 1, 1);
              }
              // 0x4256a5..0x4256af: mov ecx, ebx; call sub_4190c0; cmp byte [eax], 0x0; je 0x4256f5
              if (cbyte(getPlayerEntryInfoText(ebx), 0) !== 0) {
                // 0x4256b1..0x4256c5: mov ecx, ebx; call sub_4190c0; push eax; push 0x480e03 ("%s"); push &buf;
                //                     call sub_46956c (its 3 slots are popped by the add esp, 0xc @0x4256f2)
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0xe8] here (decision X8)
                sprintf(var_e8, 0x480e03, getPlayerEntryInfoText(ebx));
                // 0x4256ca..0x4256ed: push 2; push 1; push 0x154; push esi; push [0x480cac]; push &buf;
                //                     push [ebp-0xec]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_ec.get(), var_e8, ro_i32(0x480cac), esi, 0x154, 1, 2);
                // 0x4256f2: add esp, 0xc
              }
              esi = (esi + 0xf) | 0;                      // 0x4256f5: add esi, 0xf
              // 0x4256f8: jmp 0x425746
            }
            // 0x425746..0x425750: push 0x0; ecx = [ebp-0x70]; call sub_444a70; mov ebx, eax
            ebx = var_70.getFirstOrNextItem(0);
            if (ebx === 0) break;                         // 0x425752..0x425754: test ebx, ebx; je 0x425315
            // 0x42575a..0x42576b: ecx = [0x480cc8] + -0xe; cmp ecx, esi; jg 0x4254cf (signed); jmp 0x425315
            if (!(((ro_i32(0x480cc8) + -0xe) | 0) > esi)) break;
          }
        }
        // 0x425315
        const var_14 = this.mapList;                   // 0x425317..0x42531d: lea ecx, [edi+0x49c]; mov [ebp-0x14], ecx
        ebx = var_14.iterateMaps(1);                      // 0x425315..0x425325: push 0x1; call sub_448393; mov ebx, eax
        var_94 = 0;                                       // 0x425327..0x425329: xor ecx, ecx; mov [ebp-0x94], ecx
        // 0x42532f..0x425342: lea ecx, [edi+0x1f0]; call sub_419060; xor edx, edx; cmp eax, edx; jle 0x425348 (signed);
        //                     test ebx, ebx; jne 0x425770
        if ((this.mapListScrollBar.getValue() | 0) > 0 && ebx !== 0) {
          // 0x425770
          const esi_l = var_14;                           // 0x425770: mov esi, [ebp-0x14]
          const var_6c = this.mapListScrollBar;                 // 0x425773: mov [ebp-0x6c], ecx (ecx still edi+0x1f0 after sub_419060)
          do {
            ebx = esi_l.iterateMaps(0);                   // 0x425776..0x42577f: push 0x0; mov ecx, esi; call sub_448393; mov ebx, eax
            var_94 = (var_94 + 1) | 0;                    // 0x425781: inc dword [ebp-0x94]
            // 0x425787..0x425795: ecx = [ebp-0x6c]; call sub_419060; cmp eax, [ebp-0x94]; jle 0x425348 (signed)
            if ((var_6c.getValue() | 0) <= var_94) break;
          } while (ebx !== 0);                            // 0x42579b..0x42579f: test ebx, ebx; jne 0x425776; jmp 0x425348
        }
        // 0x425348
        esi = ro_i32(0x480c90);                           // 0x425348: mov esi, [0x480c90]
        // 0x42534e..0x425361: test ebx, ebx; je 0x425367; ecx = [0x480c98] + -0xe; cmp ecx, [0x480c90]; jg 0x4257a4 (signed)
        if (ebx !== 0 && ((ro_i32(0x480c98) + -0xe) | 0) > ro_i32(0x480c90)) {
          // 0x4257a4
          const var_68 = this.mapList;                 // 0x4257a4..0x4257aa: lea ecx, [edi+0x49c]; mov [ebp-0x68], ecx
          do {
            // 0x4257ad..0x4257b6: mov ecx, ebx; call sub_426910; test eax, eax; je 0x4257f5
            if (ebx.isSelected() !== 0) {
              var_100.field_0x0 = ro_i32(0x480c8c);       // 0x4257b8..0x4257be: mov ecx, [0x480c8c]; mov [ebp-0x100], ecx
              var_100.field_0x4 = esi;                    // 0x4257c4: mov [ebp-0xfc], esi
              var_100.field_0x8 = ro_i32(0x480c94);       // 0x4257ca..0x4257d0: mov ecx, [0x480c94]; mov [ebp-0xf8], ecx
              var_100.field_0xc = (esi + 0xf) | 0;        // 0x4257d6..0x4257d9: lea ecx, [esi+0xf]; mov [ebp-0xf4], ecx
              // 0x4257df..0x4257ef: push [ebp-0x80]; push &rect; push [ebp-0xec]; call [0x401fdc] FillRect
              FillRect(var_ec.get(), var_100, var_80);
            }
            // 0x4257f5..0x425821: push 2; push 3; push ([0x480c94] - [0x480c8c]); push esi; push [0x480c8c];
            //                     mov ecx, ebx; call sub_426930; push eax; push [ebp-0xec]; ecx = [0x477994];
            //                     call sub_41a648
            const w_r = (ro_i32(0x480c94) - ro_i32(0x480c8c)) | 0;
            const eax_t = ebx.getDisplayText();
            drawShadowedTextAligned(var_ec.get(), eax_t, ro_i32(0x480c8c), esi, w_r, 3, 2);
            esi = (esi + 0xf) | 0;                        // 0x425826: add esi, 0xf
            // 0x425829..0x425833: push 0x0; ecx = [ebp-0x68]; call sub_448393; mov ebx, eax
            ebx = var_68.iterateMaps(0);
            if (ebx === 0) break;                         // 0x425835..0x425837: test ebx, ebx; je 0x425367
            // 0x42583d..0x42584e: ecx = [0x480c98] + -0xe; cmp ecx, esi; jg 0x4257ad (signed); jmp 0x425367
          } while (((ro_i32(0x480c98) + -0xe) | 0) > esi);
        }
        // 0x425367
        DeleteObject(var_80);                             // 0x425367..0x42536a: push [ebp-0x80]; call [0x401f5c] DeleteObject
        // 0x425370..0x425384: push [ebp-0xec]; push [ebp-0xf0]; call [[ebp-0xf0]+0x68] (ReleaseDC; result unused)
        var_f0.releaseDC(var_ec.get());
        const var_c = this.playerEntries;                    // 0x425389..0x42538f: lea ecx, [edi+0x480]; mov [ebp-0xc], ecx
        ebx = var_c.getFirstOrNextItem(1);                       // 0x425387..0x425397: push 0x1; call sub_444a70; mov ebx, eax
        var_94 = 0;                                       // 0x425399..0x42539b: xor ecx, ecx; mov [ebp-0x94], ecx
        esi = ro_i32(0x480cc0);                           // 0x4253a1: mov esi, [0x480cc0]
        // 0x4253a7..0x4253ba: lea ecx, [edi+0x150]; call sub_419060; xor edx, edx; cmp eax, edx; jle 0x4253eb (signed);
        //                     test ebx, ebx; je 0x4253eb
        if ((this.playerListScrollBar.getValue() | 0) > 0 && ebx !== 0) {
          const var_64 = var_c;                           // 0x4253bc..0x4253bf: edx = [ebp-0xc]; mov [ebp-0x64], edx
          const var_60 = this.playerListScrollBar;                 // 0x4253c2: mov [ebp-0x60], ecx (ecx still edi+0x150 after sub_419060)
          do {
            ebx = var_64.getFirstOrNextItem(0);                  // 0x4253c5..0x4253cf: push 0x0; ecx = [ebp-0x64]; call sub_444a70; mov ebx, eax
            var_94 = (var_94 + 1) | 0;                    // 0x4253d1: inc dword [ebp-0x94]
            // 0x4253d7..0x4253e5: ecx = [ebp-0x60]; call sub_419060; cmp eax, [ebp-0x94]; jle 0x4253eb (signed)
            if ((var_60.getValue() | 0) <= var_94) break;
          } while (ebx !== 0);                            // 0x4253e7..0x4253e9: test ebx, ebx; jne 0x4253c5
        }
        // 0x4253eb..0x4253fa: test ebx, ebx; je 0x425400; ecx = [0x480cc8] + -0xe; cmp ecx, esi; jg 0x425853 (signed)
        if (ebx !== 0 && ((ro_i32(0x480cc8) + -0xe) | 0) > esi) {
          // 0x425853
          const var_54 = this.playerEntries;                 // 0x425862..0x425868: lea ecx, [edi+0x480]; mov [ebp-0x54], ecx
          do {
            // 0x42586b..0x425878: mov ecx, ebx; call sub_419080; ecx = [ebp-0x5c]; cmp ax, word [ecx]; je 0x4258e3
            if (lo16u(ebx.getPlayerId()) !== lo16u(this.localPlayerId)) {
              // 0x42587a..0x425884: mov ecx, ebx; call sub_4190e0; test ax, ax; je 0x4258e0
              if (lo16u(ebx.getReadyFlag()) !== 0) {
                var_100.field_0x0 = ro_i32(0x480d6c);     // 0x425886..0x42588c: mov ecx, [0x480d6c]; mov [ebp-0x100], ecx
                var_100.field_0x4 = ro_i32(0x480d70);     // 0x425892..0x425898: mov ecx, [0x480d70]; mov [ebp-0xfc], ecx
                var_100.field_0x8 = ro_i32(0x480d74);     // 0x42589e..0x4258a4: mov ecx, [0x480d74]; mov [ebp-0xf8], ecx
                var_100.field_0xc = ro_i32(0x480d78);     // 0x4258aa..0x4258b0: mov ecx, [0x480d78]; mov [ebp-0xf4], ecx
                // 0x4258b6..0x4258dd: push 0x11; push &rect; ecx = [ebp-0x58]; push [ecx]; push esi;
                //                     push [0x480cbc]+0xc; push [ebp-0xf0]; call [[ebp-0xf0]+0x1c] (BltFast; result unused)
                var_f0.bltFast((ro_i32(0x480cbc) + 0xc) | 0, esi, this.buttonSurface, var_100, 0x11);
              }
              esi = (esi + 0xf) | 0;                      // 0x4258e0: add esi, 0xf
            }
            // 0x4258e3..0x4258ed: push 0x0; ecx = [ebp-0x54]; call sub_444a70; mov ebx, eax
            ebx = var_54.getFirstOrNextItem(0);
            if (ebx === 0) break;                         // 0x4258ef..0x4258f1: test ebx, ebx; je 0x425400
            // 0x4258f7..0x425908: ecx = [0x480cc8] + -0xe; cmp ecx, esi; jg 0x42586b (signed); jmp 0x425400
          } while (((ro_i32(0x480cc8) + -0xe) | 0) > esi);
        }
        // 0x425400
        if (this.tickBoxState !== 0) {                      // 0x425400..0x425407: cmp dword [edi+0x378], 0x0; je 0x42545d
          var_100.field_0x0 = 0xbb;                       // 0x425409: mov dword [ebp-0x100], 0xbb
          var_100.field_0x4 = 0x166;                      // 0x425413: mov dword [ebp-0xfc], 0x166
          var_100.field_0x8 = 0xc8;                       // 0x42541d: mov dword [ebp-0xf8], 0xc8
          var_100.field_0xc = 0x17c;                      // 0x425427: mov dword [ebp-0xf4], 0x17c
          // 0x425431..0x42545a: push 0x11; push &rect; push [edi+0x4]; push [0x480d90]; push [0x480d8c]+0x4;
          //                     push [ebp-0xf0]; call [[ebp-0xf0]+0x1c] (BltFast; result unused)
          var_f0.bltFast((ro_i32(0x480d8c) + 0x4) | 0, ro_i32(0x480d90), this.buttonSurface, var_100, 0x11);
        }
      }
      // 0x42545d
      const var_4 = this.playerEntries;                      // 0x42545f..0x425465: lea ecx, [edi+0x480]; mov [ebp-0x4], ecx
      ebx = var_4.getFirstOrNextItem(1);                         // 0x42545d..0x42546d: push 0x1; call sub_444a70; mov ebx, eax
      if (ebx === 0) {                                    // 0x42546f..0x425471: test ebx, ebx; je 0x424f0f
        return ebx;                                       // 0x424f0f: eax = ebx = 0
      }
      const esi_e = var_4;                                // 0x425480: mov esi, [ebp-0x4]
      for (;;) {
        // 0x425483..0x425490: mov ecx, ebx; call sub_419080; ecx = [ebp-0x50]; cmp ax, word [ecx]; je 0x4254ad
        if (lo16u(ebx.getPlayerId()) !== lo16u(this.localPlayerId)) {
          // 0x425492..0x4254a2: mov ecx, ebx; call sub_419080; push eax; ecx = [ebp-0x84]; call [[ecx]+0x8]
          // (var_84 is not NULL-checked here in the original)
          const eax_k = ebx.getPlayerId();
          if (var_84.getPlayerPing(eax_k) === 0) {  // 0x4254a5..0x4254a7: test eax, eax; je 0x42590d
            esi_e.deleteFirstItem();                            // 0x42590d..0x42590f: mov ecx, esi; call sub_4449f0
            ebx = esi_e.getFirstOrNextItem(1);                   // 0x425914..0x42591d: push 0x1; mov ecx, esi; call sub_444a70; mov ebx, eax
            if (ebx === 0) {                              // 0x42591f..0x425921: test ebx, ebx; je 0x424f0f
              return ebx;                                 // 0x424f0f: eax = ebx = 0
            }
            continue;                                     // 0x425927: jmp 0x425483
          }
        }
        // 0x4254ad..0x4254b8: push 0x0; mov ecx, esi; call sub_444a70; mov ebx, eax; jmp 0x42591f
        ebx = esi_e.getFirstOrNextItem(0);
        if (ebx === 0) {                                  // 0x42591f..0x425921: test ebx, ebx; je 0x424f0f
          return ebx;                                     // 0x424f0f: eax = ebx = 0
        }
        // 0x425927: jmp 0x425483
      }
    }

    // Port of sub_425983 — PseudoC-result/sub_425983.c; ghidra fcn.00425983.c; disasm 0x425983
    // Click. __thiscall: ecx = this (spilled @0x42598c), two stack slots s0 = x, s1 = y (each read as a word @0x42598f /
    // 0x4259b2 and zero-extended with movzx; compares against the int32 tables are signed jl/jg; ret 8).
    // Returns 0, or (button index + 1) for the buttons 1 and 2 of the 3-entry RECT table 0x480c4c.
    /** Handles a click at (x, y); returns the pressed button index + 1 or 0. */
    handleClick(x: any, y: any): any {
      const si = lo16u(y);                               // 0x42598f: mov si, word [ebp+0xc] (only movzx'ed below)
      let edi: any = G.data_477994.getCommObject();                // 0x425993..0x42599e: ecx = [0x477994]; call sub_408e80; mov edi, eax
      const var_50 = G.data_477994.getPrimarySurface();           // 0x4259a0..0x4259ab: ecx = [0x477994]; call sub_407800; mov [ebp-0x50], eax
      const var_34 = si;                                  // 0x4259ae..0x4259b7: movzx ecx, si; push ecx; mov [ebp-0x34], ecx
      const var_30 = lo16u(x);                           // 0x4259b2..0x4259c3: movzx edx, word [ebp+0x8]; push edx; mov [ebp-0x30], edx
      // 0x4259ba..0x4259cd: ecx = [ebp-0x68] + 0xb0; call sub_406f90; test eax, eax; je 0x4259da
      if (this.newGameOptionSpinner.handleMouseDown(var_30, var_34) !== 0) {
        return 0;                                         // 0x4259cf: xor eax, eax
      }
      // 0x4259da..0x4259ef: push [ebp-0x34]; push [ebp-0x30]; ecx = [ebp-0x68] + 0x10; call sub_406f90; jne 0x4259cf
      if (this.maxPlayersSpinner.handleMouseDown(var_30, var_34) !== 0) {
        return 0;
      }
      // 0x4259f1..0x425a09: ecx = [ebp-0x68] + 0x1f0; call sub_406f90; jne 0x4259cf
      if (this.mapListScrollBar.handleMouseDown(var_30, var_34) !== 0) {
        return 0;
      }
      // 0x425a0b..0x425a23: ecx = [ebp-0x68] + 0x150; call sub_406f90; jne 0x4259cf
      if (this.playerListScrollBar.handleMouseDown(var_30, var_34) !== 0) {
        return 0;
      }
      // 0x425a25..0x425a3d: ecx = [ebp-0x68] + 0x2d8; call sub_406f90; jne 0x4259cf
      if (this.startingMoneySpinner.handleMouseDown(var_30, var_34) !== 0) {
        return 0;
      }
      // 0x425a3f..0x425a57: ecx = [ebp-0x68] + 0x290; call sub_406928; test eax, eax; jne 0x425c47
      if (this.playerInfoTextInput.containsPoint(var_30, var_34) !== 0) {
        // 0x425c47
        const edx = G.data_477994.getFocusedWidget();            // 0x425c47..0x425c52: ecx = [0x477994]; call sub_419020; mov edx, eax
        if (edx !== 0) {                                  // 0x425c54..0x425c56: test edx, edx; je 0x425c61
          edx.setFocused(0);                             // 0x425c58..0x425c5c: push 0x0; mov ecx, edx; call sub_4072e0
        }
        const var_4 = this.playerInfoTextInput;                 // 0x425c61..0x425c70: eax = [ebp-0x68] + 0x290; mov [ebp-0x4], eax
        G.data_477994.setFocusedWidget(var_4);                 // 0x425c69..0x425c73: push eax; ecx = [0x477994]; call sub_4072c0
        var_4.setFocused(1);                             // 0x425c78..0x425c7d: push 0x1; ecx = [ebp-0x4]; call sub_4072e0
        G.data_477994.playSound(0, 0);                  // 0x425c82..0x425c8c: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 0;                                         // 0x425c91: xor eax, eax
      }
      // 0x425a5d..0x425a75: ecx = [ebp-0x68] + 0x4c0; call sub_406928; test eax, eax; jne 0x425c9c
      if (this.gameDescriptionInput.containsPoint(var_30, var_34) !== 0) {
        // 0x425c9c
        const edx = G.data_477994.getFocusedWidget();            // 0x425c9c..0x425ca7: ecx = [0x477994]; call sub_419020; mov edx, eax
        if (edx !== 0) {                                  // 0x425ca9..0x425cab: test edx, edx; je 0x425cb6
          edx.setFocused(0);                             // 0x425cad..0x425cb1: push 0x0; mov ecx, edx; call sub_4072e0
        }
        const var_8 = this.gameDescriptionInput;                 // 0x425cb6..0x425cc5: eax = [ebp-0x68] + 0x4c0; mov [ebp-0x8], eax
        G.data_477994.setFocusedWidget(var_8);                 // 0x425cbe..0x425cc8: push eax; ecx = [0x477994]; call sub_4072c0
        var_8.setFocused(1);                             // 0x425ccd..0x425cd2: push 0x1; ecx = [ebp-0x8]; call sub_4072e0
        G.data_477994.playSound(0, 0);                  // 0x425cd7..0x425ce1: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 0;                                         // 0x425ce6: xor eax, eax
      }
      const eax_x = var_30;                               // 0x425a7b: mov eax, [ebp-0x30]
      // Button RECT table 0x480c4c (3 entries × 16 bytes: left, top, right, bottom); ebx points at each entry's bottom.
      let ebx: any = 0x480c58;                                 // 0x425a7e: mov ebx, 0x480c58
      for (;;) {
        hit: {
          if (ro_i32(ebx - 0xc) > eax_x) break hit;       // 0x425a83..0x425a88: mov ecx, [ebx-0xc]; cmp ecx, eax; jg 0x425b85 (signed)
          if (lo16u(x) > ro_i32(ebx - 0x4)) break hit;   // 0x425a8e..0x425a95: movzx ecx, word [ebp+0x8]; cmp ecx, [ebx-0x4]; jg 0x425b85
          if (si < ro_i32(ebx - 0x8)) break hit;          // 0x425a9b..0x425aa1: movzx ecx, si; cmp ecx, [ebx-0x8]; jl 0x425b85
          if (si > ro_i32(ebx)) break hit;                // 0x425aa7..0x425aa9: cmp ecx, [ebx]; jg 0x425b85
          // 0x425aaf..0x425aba: mov ecx, ebx; sub ecx, 0x480c58; shr ecx, 0x4; mov [ebp-0x64], ecx
          const var_64 = ((ebx - 0x480c58) >>> 0) >>> 4;
          if (var_64 === 1) {                             // 0x425abd..0x425ac4: mov edx, 0x1; cmp ecx, edx; jne 0x425ad6
            if (this.canStartGame === 0) {               // 0x425ac6..0x425ad0: cmp dword [eax+0x4b0], 0x0; je 0x4259cf
              return 0;
            }
          }
          if (var_64 === 0) {                             // 0x425ad6..0x425ad8: test ecx, ecx; jne 0x425aea
            if (this.hasSelectedPlayer === 0) {               // 0x425ada..0x425ae4: cmp dword [eax+0x4b4], 0x0; je 0x4259cf
              return 0;
            }
          }
          G.data_477994.playSound(0, 0);                // 0x425aea..0x425af4: push 0; push 0; ecx = [0x477994]; call sub_41d670
          // [ebp-0x60] RECT: +0x0 left [ebp-0x60], +0x4 top [ebp-0x5c], +0x8 right [ebp-0x58], +0xc bottom [ebp-0x54]
          const var_60 = zeroInit({}, 'W32_RECT');        // stack-local SDK struct (§12d)
          if ((var_64 | 0) <= 0) {                        // 0x425af9..0x425afd: cmp dword [ebp-0x64], 0x0; jle 0x425ebc (signed)
            // 0x425ebc
            const var_24 = this.playerEntries;            // 0x425ebe..0x425ec7: ecx = [ebp-0x68] + 0x480; mov [ebp-0x24], ecx
            let ebx_l: any = var_24.getFirstOrNextItem(1);            // 0x425ebc..0x425ecf: push 0x1; call sub_444a70; mov ebx, eax
            if (ebx_l !== 0) {                            // 0x425ed1..0x425ed3: test ebx, ebx; jne 0x426044
              // 0x426044
              const var_44 = var_24;                      // 0x426044..0x426047: ecx = [ebp-0x24]; mov [ebp-0x44], ecx
              do {
                // 0x42604a..0x426053: mov ecx, ebx; call sub_426990; test eax, eax; je 0x4260a3
                if (isPlayerEntrySelected(ebx_l) !== 0) {
                  // 0x426055..0x426057: push 0x0; call sub_426a10 — ecx is still ebx (sub_426990 @0x426990 never writes ecx)
                  setPlayerEntrySelected(ebx_l, 0);
                  // 0x42605c..0x426069: push 0x10c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
                  let esi: any = crtOperatorNew(0x10c);
                  zeroInit(esi, 'CPacket');               // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
                  if (esi !== 0) {                        // 0x42606b..0x42606d: test esi, esi; je 0x426078
                    esi = esi.initPacket();                // 0x42606f..0x426076: mov ecx, esi; call sub_442b70; mov esi, eax
                  }
                  if (esi !== 0) {                        // 0x426078..0x42607a: test esi, esi; je 0x4260a3
                    const eax_k = ebx_l.getPlayerId();      // 0x42607c..0x42607e: mov ecx, ebx; call sub_419080
                    esi.writeKickPlayerMessage(eax_k);               // 0x426083..0x426086: push eax; mov ecx, esi; call sub_442e77
                    // 0x42608b..0x426095: push esi; mov ecx, edi; call [[edi]+0x28]; test eax, eax; jne 0x4260a3
                    if (edi.sendPacket(esi) === 0) {
                      if (esi !== 0) {                    // 0x426097..0x426099: test esi, esi; je 0x4260a3
                        esi.destroy(1);          // 0x42609b..0x4260a1: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
                      }
                    }
                  }
                }
                ebx_l = var_44.getFirstOrNextItem(0);            // 0x4260a3..0x4260ad: push 0x0; ecx = [ebp-0x44]; call sub_444a70; mov ebx, eax
              } while (ebx_l !== 0);                      // 0x4260af..0x4260b3: test ebx, ebx; jne 0x42604a; jmp 0x425ed9
            }
            // 0x425ed9
            const off32 = var_64 << 5;                    // 0x425ed9..0x425edc: eax = [ebp-0x64]; shl eax, 0x5
            var_60.field_0x0 = ro_i32(0x480cfc + off32);  // 0x425edf..0x425ee5: mov ecx, [eax+0x480cfc]; mov [ebp-0x60], ecx
            var_60.field_0x4 = ro_i32(0x480d00 + off32);  // 0x425ee8..0x425eee: mov ecx, [eax+0x480d00]; mov [ebp-0x5c], ecx
            var_60.field_0x8 = ro_i32(0x480d04 + off32);  // 0x425ef1..0x425ef7: mov ecx, [eax+0x480d04]; mov [ebp-0x58], ecx
            var_60.field_0xc = ro_i32(0x480d08 + off32);  // 0x425efa..0x425f00: mov eax, [eax+0x480d08]; mov [ebp-0x54], eax
            // 0x425f03..0x425f29: push 0x11; push &rect; push [this+0x4]; ecx = [ebp-0x64] << 4; push [ecx+0x480c50];
            //                     push [ecx+0x480c4c]; push [ebp-0x50]; call [[ebp-0x50]+0x1c] (BltFast; result unused)
            const off16 = var_64 << 4;
            var_50.bltFast(ro_i32(0x480c4c + off16), ro_i32(0x480c50 + off16), this.buttonSurface, var_60, 0x11);
            this.hoveredButton = -1;                        // 0x425f2c..0x425f2f: mov dword [eax+0xc], 0xffffffff
            Sleep(0xfa);                                  // 0x425f36..0x425f3b: push 0xfa; call [0x401f14] Sleep
            return 0;                                     // 0x425f41: xor eax, eax
          }
          G.data_477994.setFocusedWidget(0);                   // 0x425b03..0x425b0b: push 0x0; ecx = [0x477994]; call sub_4072c0
          if (var_64 === 2) {                             // 0x425b10..0x425b14: cmp dword [ebp-0x64], 0x2; je 0x425e2b
            // 0x425e2b
            const var_28 = this.playerEntries;            // 0x425e2d..0x425e36: ecx = [ebp-0x68] + 0x480; mov [ebp-0x28], ecx
            let ebx_l: any = var_28.getFirstOrNextItem(1);            // 0x425e2b..0x425e3e: push 0x1; call sub_444a70; mov ebx, eax
            if (ebx_l !== 0) {                            // 0x425e40..0x425e42: test ebx, ebx; jne 0x425fc7
              // 0x425fc7
              const var_48 = var_28;                      // 0x425fd3..0x425fd6: ecx = [ebp-0x28]; mov [ebp-0x48], ecx
              do {
                // 0x425fd9..0x425fe6: mov ecx, ebx; call sub_419080; edx = [ebp-0x4c]; cmp ax, word [edx]; je 0x42602f
                if (lo16u(ebx_l.getPlayerId()) !== lo16u(this.localPlayerId)) {
                  // 0x425fe8..0x425ff5: push 0x10c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
                  let esi: any = crtOperatorNew(0x10c);
                  zeroInit(esi, 'CPacket');               // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
                  if (esi !== 0) {                        // 0x425ff7..0x425ff9: test esi, esi; je 0x426004
                    esi = esi.initPacket();                // 0x425ffb..0x426002: mov ecx, esi; call sub_442b70; mov esi, eax
                  }
                  if (esi !== 0) {                        // 0x426004..0x426006: test esi, esi; je 0x42602f
                    const eax_k = ebx_l.getPlayerId();      // 0x426008..0x42600a: mov ecx, ebx; call sub_419080
                    esi.writeKickPlayerMessage(eax_k);               // 0x42600f..0x426012: push eax; mov ecx, esi; call sub_442e77
                    // 0x426017..0x426021: push esi; mov ecx, edi; call [[edi]+0x28]; test eax, eax; jne 0x42602f
                    if (edi.sendPacket(esi) === 0) {
                      if (esi !== 0) {                    // 0x426023..0x426025: test esi, esi; je 0x42602f
                        esi.destroy(1);          // 0x426027..0x42602d: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
                      }
                    }
                  }
                }
                ebx_l = var_48.getFirstOrNextItem(0);            // 0x42602f..0x426039: push 0x0; ecx = [ebp-0x48]; call sub_444a70; mov ebx, eax
              } while (ebx_l !== 0);                      // 0x42603b..0x42603f: test ebx, ebx; jne 0x425fd9; jmp 0x425e48
            }
            // 0x425e48..0x425e55: push 0x10c; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
            ebx_l = crtOperatorNew(0x10c);
            zeroInit(ebx_l, 'CPacket');                   // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
            if (ebx_l !== 0) {                            // 0x425e57..0x425e59: test ebx, ebx; je 0x425e64
              ebx_l = ebx_l.initPacket();                  // 0x425e5b..0x425e62: mov ecx, ebx; call sub_442b70; mov ebx, eax
            }
            if (ebx_l !== 0) {                            // 0x425e64..0x425e66: test ebx, ebx; je 0x425b1a
              // 0x425e6c..0x425e77: push 0x0 (s2 of sub_442d60); push 6; push 0xc; ecx = 0x4a0cc0; call sub_467000 (pops 2)
              const eax_s = G.data_4a0cc0.getString(0xc, 6);
              // 0x425e7c..0x425e92: push eax; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414e20; push eax;
              //                     mov ecx, ebx; call sub_442d60 (pops 3: s0 = name, s1 = str, s2 = 0)
              const eax_n = G.data_477994.getConfig().getPlayerName();
              ebx_l.writeNoticeMessage(eax_n, eax_s, 0);
              // 0x425e97..0x425ea1: push ebx; mov ecx, edi; call [[edi]+0x28]; test eax, eax; jne 0x425b1a
              if (edi.sendPacket(ebx_l) === 0) {
                if (ebx_l !== 0) {                        // 0x425ea7..0x425ea9: test ebx, ebx; je 0x425b1a
                  ebx_l.destroy(1);            // 0x425eaf..0x425eb5: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
                }
              }
            }
            // 0x425eb7: jmp 0x425b1a
          }
          // 0x425b1a
          const off32 = var_64 << 5;                      // 0x425b1a..0x425b1d: eax = [ebp-0x64]; shl eax, 0x5
          var_60.field_0x0 = ro_i32(0x480cfc + off32);    // 0x425b20..0x425b26: mov ecx, [eax+0x480cfc]; mov [ebp-0x60], ecx
          var_60.field_0x4 = ro_i32(0x480d00 + off32);    // 0x425b29..0x425b2f: mov ecx, [eax+0x480d00]; mov [ebp-0x5c], ecx
          var_60.field_0x8 = ro_i32(0x480d04 + off32);    // 0x425b32..0x425b38: mov ecx, [eax+0x480d04]; mov [ebp-0x58], ecx
          var_60.field_0xc = ro_i32(0x480d08 + off32);    // 0x425b3b..0x425b41: mov eax, [eax+0x480d08]; mov [ebp-0x54], eax
          // 0x425b44..0x425b6a: push 0x11; push &rect; push [this+0x4]; eax = [ebp-0x64] << 4; push [eax+0x480c50];
          //                     push [eax+0x480c4c]; push [ebp-0x50]; call [[ebp-0x50]+0x1c] (BltFast; result unused)
          const off16 = var_64 << 4;
          var_50.bltFast(ro_i32(0x480c4c + off16), ro_i32(0x480c50 + off16), this.buttonSurface, var_60, 0x11);
          Sleep(0x1f4);                                   // 0x425b6d..0x425b72: push 0x1f4; call [0x401f14] Sleep
          return (var_64 + 1) | 0;                        // 0x425b78..0x425b7b: eax = [ebp-0x64]; inc eax
        }
        ebx = (ebx + 0x10) | 0;                           // 0x425b85: add ebx, 0x10
        if (!ult(ebx, 0x480c88)) break;                   // 0x425b88..0x425b8e: cmp ebx, 0x480c88; jb 0x425a83 (unsigned)
      }
      const eax = lo16u(x);                              // 0x425b94: movzx eax, word [ebp+0x8]
      // 0x425b98..0x425bb9: cmp eax, [0x480c8c]; jl 0x425bbf; cmp eax, [0x480c94]; jg 0x425bbf; movzx ecx, si;
      //                     cmp ecx, [0x480c90]; jl 0x425bbf; cmp ecx, [0x480c98]; jle 0x425cf1 (all signed)
      if (eax >= ro_i32(0x480c8c) && eax <= ro_i32(0x480c94) && si >= ro_i32(0x480c90) && si <= ro_i32(0x480c98)) {
        // 0x425cf1
        const eax_v = this.mapListScrollBar.getValue();     // 0x425cf1..0x425cfa: ecx = [ebp-0x68] + 0x1f0; call sub_419060
        // 0x425cff..0x425d16: push eax; movzx eax, si; sub eax, [0x480c90]; mov ecx, 0xf; cdq; idiv ecx; mov ecx, eax;
        //                     pop eax; add eax, ecx; mov [ebp-0x64], eax
        const var_64 = (eax_v + ((((si - ro_i32(0x480c90)) | 0) / 0xf) | 0)) | 0;
        const var_c = this.mapList;                 // 0x425d19..0x425d22: ecx = [ebp-0x68] + 0x49c; mov [ebp-0xc], ecx
        // 0x425d25..0x425d2d: call sub_4269b0; cmp eax, [ebp-0x64]; jle 0x4259cf (signed)
        if ((var_c.getMapCount() | 0) <= var_64) {
          return 0;
        }
        let esi: any = 0;                                      // 0x425d33: xor esi, esi
        let ebx_l: any = var_c.iterateMaps(1);                 // 0x425d35..0x425d3f: push 0x1; ecx = [ebp-0xc]; call sub_448393; mov ebx, eax
        if (ebx_l === 0) {                                // 0x425d41..0x425d43: test ebx, ebx; je 0x4259cf
          return 0;
        }
        edi = this.maxPlayersSpinner;                          // 0x425d55..0x425d58: edi = [ebp-0x68]; add edi, 0x10
        const var_38 = var_c;                             // 0x425d5b..0x425d5e: ecx = [ebp-0xc]; mov [ebp-0x38], ecx
        for (;;) {
          // 0x425d61..0x425d66: ecx = [ebp-0x64]; cmp ecx, esi; je 0x425f4c
          if (var_64 === esi) {
            // 0x425f4c..0x425f55: mov ecx, ebx; call sub_426910; test eax, eax; jne 0x425d75
            if (ebx_l.isSelected() === 0) {
              G.data_477994.playSound(0, 0);            // 0x425f5b..0x425f65: push 0; push 0; ecx = [0x477994]; call sub_41d670
              this.isAnnounceDirty = 1;                     // 0x425f6a..0x425f72: mov ecx, 0x1; edx = [ebp-0x3c]; mov [edx], ecx
              ebx_l.setSelected(1);                       // 0x425f74..0x425f77: push ecx(1); mov ecx, ebx; call sub_426a30
              const eax_d = ebx_l.getMapPlayerCount();            // 0x425f7c..0x425f7e: mov ecx, ebx; call sub_4269d0
              edi.setMaxValue(eax_d);                     // 0x425f83..0x425f86: push eax; mov ecx, edi; call sub_418f40
              const eax_m = edi.getMaxValue();              // 0x425f8b..0x425f8d: mov ecx, edi; call sub_4269f0
              // 0x425f92..0x425f93: push eax; call sub_418f60 — ecx is still edi (sub_4269f0 @0x4269f0 never writes ecx)
              edi.setValue(eax_m);
            }
            // 0x425f98: jmp 0x425d75
          } else {
            ebx_l.setSelected(0);                         // 0x425d6c..0x425d70: push 0x0; mov ecx, ebx; call sub_426a30
          }
          // 0x425d75
          esi = (esi + 1) | 0;                            // 0x425d75: inc esi
          ebx_l = var_38.iterateMaps(0);                  // 0x425d76..0x425d80: push 0x0; ecx = [ebp-0x38]; call sub_448393; mov ebx, eax
          if (ebx_l === 0) {                              // 0x425d82..0x425d84: test ebx, ebx; je 0x4259cf
            return 0;
          }
          // 0x425d8a: jmp 0x425d61
        }
      }
      // 0x425bbf..0x425be0: cmp eax, [0x480cbc]; jl 0x425be6; cmp eax, [0x480cc4]; jg 0x425be6; movzx ecx, si;
      //                     cmp ecx, [0x480cc0]; jl 0x425be6; cmp ecx, [0x480cc8]; jle 0x425d8c (all signed)
      if (eax >= ro_i32(0x480cbc) && eax <= ro_i32(0x480cc4) && si >= ro_i32(0x480cc0) && si <= ro_i32(0x480cc8)) {
        // 0x425d8c
        const eax_v = this.playerListScrollBar.getValue();     // 0x425d8c..0x425d95: ecx = [ebp-0x68] + 0x150; call sub_419060
        // 0x425d9a..0x425db1: push eax; movzx eax, si; sub eax, [0x480cc0]; mov ecx, 0xf; cdq; idiv ecx; mov ecx, eax;
        //                     pop eax; add eax, ecx; mov [ebp-0x64], eax
        const var_64 = (eax_v + ((((si - ro_i32(0x480cc0)) | 0) / 0xf) | 0)) | 0;
        const var_10 = this.playerEntries;                // 0x425db4..0x425dbd: ecx = [ebp-0x68] + 0x480; mov [ebp-0x10], ecx
        // 0x425dc0..0x425dc9: call sub_419040; dec eax; cmp eax, [ebp-0x64]; jle 0x4259cf (signed)
        // X5: var_10 = &this+0x480 (CObjList444920); sub_419040 is CList-typed → field_0x0
        if (((getListCountSigned(var_10.field_0x0) - 1) | 0) <= var_64) {
          return 0;
        }
        let esi: any = 0;                                      // 0x425dcf: xor esi, esi
        let ebx_l: any = var_10.getFirstOrNextItem(1);                // 0x425dd1..0x425ddb: push 0x1; ecx = [ebp-0x10]; call sub_444a70; mov ebx, eax
        if (ebx_l === 0) {                                // 0x425ddd..0x425ddf: test ebx, ebx; je 0x4259cf
          return 0;
        }
        edi = this;                                     // 0x425de5..0x425de8: edi = [ebp-0x68]; add edi, 0x47c (&this->field_0x47c)
        const var_40 = var_10;                            // 0x425dee..0x425df1: ecx = [ebp-0x10]; mov [ebp-0x40], ecx
        for (;;) {
          // 0x425df4..0x425dfe: mov ecx, ebx; call sub_419080; cmp ax, word [edi]; je 0x425e15
          if (lo16u(ebx_l.getPlayerId()) !== lo16u(edi.field_0x47c)) {
            // 0x425e00..0x425e05: edx = [ebp-0x64]; cmp edx, esi; je 0x425f9d
            if (var_64 === esi) {
              // 0x425f9d
              G.data_477994.playSound(0, 0);            // 0x425f9d..0x425fa7: push 0; push 0; ecx = [0x477994]; call sub_41d670
              // 0x425fac..0x425fb5: mov ecx, ebx; call sub_426990; test eax, eax; jne 0x425e0b
              if (isPlayerEntrySelected(ebx_l) !== 0) {
                setPlayerEntrySelected(ebx_l, 0);                     // 0x425e0b..0x425e0f: push 0x0; mov ecx, ebx; call sub_426a10
              } else {
                // 0x425fbb..0x425fbd: push 0x1; call sub_426a10 — ecx is still ebx (sub_426990 never writes ecx);
                // 0x425fc2: jmp 0x425e14
                setPlayerEntrySelected(ebx_l, 1);
              }
            } else {
              setPlayerEntrySelected(ebx_l, 0);                       // 0x425e0b..0x425e0f: push 0x0; mov ecx, ebx; call sub_426a10
            }
            esi = (esi + 1) | 0;                          // 0x425e14: inc esi
          }
          // 0x425e15..0x425e1f: push 0x0; ecx = [ebp-0x40]; call sub_444a70; mov ebx, eax
          ebx_l = var_40.getFirstOrNextItem(0);
          if (ebx_l === 0) {                              // 0x425e21..0x425e23: test ebx, ebx; je 0x4259cf
            return 0;
          }
          // 0x425e29: jmp 0x425df4
        }
      }
      // 0x425be6..0x425bf8: cmp eax, [0x480d8c]; jl 0x4259cf; cmp eax, [0x480d94]; jg 0x4259cf (signed)
      if (eax < ro_i32(0x480d8c) || eax > ro_i32(0x480d94)) {
        return 0;
      }
      // 0x425bfe..0x425c13: movzx eax, si; cmp eax, [0x480d90]; jl 0x4259cf; cmp eax, [0x480d98]; jg 0x4259cf (signed)
      if (si < ro_i32(0x480d90) || si > ro_i32(0x480d98)) {
        return 0;
      }
      // 0x425c19..0x425c27: mov eax, 0x1; ecx = [ebp-0x68]; sub eax, [ecx+0x378]; mov [ecx+0x378], eax
      this.tickBoxState = (1 - this.tickBoxState) | 0;
      G.data_477994.playSound(0, 0);                    // 0x425c2d..0x425c37: push 0; push 0; ecx = [0x477994]; call sub_41d670
      return 0;                                           // 0x425c3c: xor eax, eax
    }

    // Port of sub_4260b8 — PseudoC-result/sub_4260b8.c; ghidra fcn.004260b8.c; disasm 0x4260b8
    // __thiscall: ecx = this (@0x4260c1), two stack slots (ret 8 @0x426147); only the low words are read
    // (mov bx, [ebp+0x8] @0x4260c3; mov di, [ebp+0xc] @0x4260c7). Sets +0x4ac = 1 and forwards the point (movzx) with
    // flag 1 to sub_406c00 of the five CTextWidget2 widgets. Returns the last sub_406c00 result.
    /** Marks the announcement dirty and forwards a mouse-up at (x, y) to the five widgets. */
    handleMouseUp(x: any, y: any): any {
      const bx = lo16u(x);                               // 0x4260c3: mov bx, word ptr [ebp+0x8]
      const di = lo16u(y);                               // 0x4260c7: mov di, word ptr [ebp+0xc]
      const ecx = 1;                                      // 0x4260cb: mov ecx, 0x1
      this.isAnnounceDirty = ecx;                              // 0x4260d0: mov [esi+0x4ac], ecx
      const var_4 = di;                                   // 0x4260d7 / 0x4260e8: movzx edx, di; mov [ebp-0x4], edx
      const var_8 = bx;                                   // 0x4260db / 0x4260e5: movzx eax, bx; mov [ebp-0x8], eax
      // 0x4260d6..0x4260eb: push ecx(1); push edx; push eax; lea ecx, [esi+0xb0]; call sub_406c00
      this.newGameOptionSpinner.dragThumb(var_8, var_4, ecx);
      // 0x4260f0..0x4260fd: push 1; push [ebp-0x4]; push [ebp-0x8]; lea ecx, [esi+0x10]; call sub_406c00
      this.maxPlayersSpinner.dragThumb(var_8, var_4, 1);
      // 0x426102..0x426112: push 1; push [ebp-0x4]; push [ebp-0x8]; lea ecx, [esi+0x1f0]; call sub_406c00
      this.mapListScrollBar.dragThumb(var_8, var_4, 1);
      // 0x426117..0x426127: push 1; push [ebp-0x4]; push [ebp-0x8]; lea ecx, [esi+0x150]; call sub_406c00
      this.playerListScrollBar.dragThumb(var_8, var_4, 1);
      // 0x42612c..0x42613c: push 1; push [ebp-0x4]; push [ebp-0x8]; lea ecx, [esi+0x2d8]; call sub_406c00
      return this.startingMoneySpinner.dragThumb(var_8, var_4, 1); // 0x426141..0x426147: eax = last sub_406c00 result; ret 0x8
    }

    // Port of sub_426150 — PseudoC-result/sub_426150.c; ghidra fcn.00426150.c; disasm 0x426150
    // __thiscall: ecx = this (spilled @0x426159), two stack slots (ret 8 @0x426233); only the low words are read
    // (mov si, [ebp+0x8] @0x42615c; mov bx, [ebp+0xc] @0x426160). Hit-tests the point against the three rectangles
    // at 0x480c4c (x0,y0,x1,y1 per 16-byte entry): entry 0 counts only when +0x4b4 != 0, entry 1 only when +0x4b0 != 0,
    // entry 2 always; the last hit index (or -1) becomes +0xc, with sound/notification sub_41d670(APP, 9, 0) when it
    // is a hit that differs from the old +0xc. Then forwards the point with flag 0 to sub_406c00 of the five widgets.
    // Returns the last sub_406c00 result.
    /** Updates the hovered button (with sound) and forwards the mouse move to the widgets. */
    handleMouseMove(x: any, y: any): any {
      const si = lo16u(x);                               // 0x42615c: mov si, word ptr [ebp+0x8]
      const bx = lo16u(y);                               // 0x426160: mov bx, word ptr [ebp+0xc]
      let edi: any = -1;                                       // 0x426164: mov edi, 0xffffffff
      let ecx: any = 0;                                        // 0x426169: xor ecx, ecx
      const var_18 = si;                                  // 0x42616b..0x42616e: movzx eax, si; mov [ebp-0x18], eax
      // 0x426171..0x426179: var_14 = &this->field_0x4b0; 0x42617c..0x426184: var_10 = &this->field_0x4b4
      // (both only dereferenced for reads below, so the fields are read directly).
      let edx: any = 0x480c58;                                 // 0x426187: mov edx, 0x480c58 (_globals.json 0x480c58)
      // 0x42618c: jmp 0x426236
      do {
        // 0x426236..0x42623c: mov eax, [edx-0xc]; cmp eax, [ebp-0x18]; jg 0x426267 (signed)
        // 0x42623e..0x426244: movzx eax, si; cmp eax, [edx-0x4]; jg 0x426267 (signed)
        // 0x426246..0x42624c: movzx eax, bx; cmp eax, [edx-0x8]; jl 0x426267 (signed)
        // 0x42624e..0x426250: cmp eax, [edx]; jg 0x426267 (signed)
        if (!(ro_i32(edx - 0xc) > var_18) && !(si > ro_i32(edx - 0x4)) &&
            !(bx < ro_i32(edx - 0x8)) && !(bx > ro_i32(edx))) {
          if (ecx === 0) {                                // 0x426252..0x426254: test ecx, ecx; je 0x42625d
            if (this.hasSelectedPlayer !== 0) {               // 0x42625d..0x426263: eax = [ebp-0x10]; cmp dword [eax], 0x0; je 0x426267
              edi = ecx;                                  // 0x426265: mov edi, ecx
            }
          } else if (ecx === 1) {                         // 0x426256..0x426259: cmp ecx, 0x1; je 0x426275
            if (this.canStartGame !== 0) {               // 0x426275..0x42627b: eax = [ebp-0x14]; cmp dword [eax], 0x0; je 0x426267
              edi = ecx;                                  // 0x42627d → 0x426265: mov edi, ecx
            }
          } else {
            edi = ecx;                                    // 0x42625b → 0x426265: mov edi, ecx
          }
        }
        edx = edx + 0x10;                                 // 0x426267: add edx, 0x10
        ecx = ecx + 1;                                    // 0x42626a: inc ecx
      } while (ult(ecx, 3));                              // 0x42626b..0x42626e: cmp ecx, 0x3; jb 0x426236
      // 0x426270: jmp 0x426191
      if (edi !== -1) {                                   // 0x426191..0x426194: cmp edi, -0x1; je 0x4261af
        if (this.hoveredButton !== edi) {                   // 0x426196..0x42619e: ecx = [this+0xc]; cmp ecx, edi; je 0x4261af
          G.data_477994.playSound(9, 0);                // 0x4261a0..0x4261aa: push 0x0; push 0x9; ecx = [0x477994]; call sub_41d670
        }
      }
      this.hoveredButton = edi;                             // 0x4261af..0x4261b2: ecx = [ebp-0x1c]; mov [ecx+0xc], edi
      const var_4 = bx;                                   // 0x4261b7 / 0x4261c8: movzx edx, bx; mov [ebp-0x4], edx
      const var_8 = si;                                   // 0x4261bb / 0x4261c5: movzx eax, si; mov [ebp-0x8], eax
      // 0x4261b5..0x4261cb: push 0; push edx; push eax; add ecx, 0xb0; call sub_406c00
      this.newGameOptionSpinner.dragThumb(var_8, var_4, 0);
      // 0x4261d0..0x4261e0: push 0; push [ebp-0x4]; push [ebp-0x8]; ecx = this + 0x10; call sub_406c00
      this.maxPlayersSpinner.dragThumb(var_8, var_4, 0);
      // 0x4261e5..0x4261f8: push 0; push [ebp-0x4]; push [ebp-0x8]; ecx = this + 0x1f0; call sub_406c00
      this.mapListScrollBar.dragThumb(var_8, var_4, 0);
      // 0x4261fd..0x426210: push 0; push [ebp-0x4]; push [ebp-0x8]; ecx = this + 0x150; call sub_406c00
      this.playerListScrollBar.dragThumb(var_8, var_4, 0);
      // 0x426215..0x426228: push 0; push [ebp-0x4]; push [ebp-0x8]; ecx = this + 0x2d8; call sub_406c00
      return this.startingMoneySpinner.dragThumb(var_8, var_4, 0); // 0x42622d..0x426233: eax = last sub_406c00 result; ret 0x8
    }

    // Port of sub_426280 — PseudoC-result/sub_426280.c; ghidra fcn.00426280.c; disasm 0x426280
    // Network message handler. __thiscall: ecx = this (spilled @0x426285), one stack slot s0 = message (ret 4).
    // The `push eax` @0x426283 only reserves the local [ebp-0x4]; eax is not a param.
    // Type 2 → sub_4431c0(msg, &this->field_0x47c), then the message is deleted. Types 7/4 → the message is added to
    // list +0x480 (not deleted). Other types → the message is deleted. Returns the last eax.
    /** Handles a control packet: type 2 sets +0x47c, types 7/4 join the player list. */
    handleControlMessage(message: any): any {
      let eax: any = message.getControlMessageType();                          // 0x42628b..0x42628d: mov ecx, ebx; call sub_443fd0
      if (eax === 2) {                                    // 0x426292..0x426295: cmp eax, 0x2; je 0x4262a3
        // 0x4262a3..0x4262ae: eax = [ebp-0x4]; add eax, 0x47c; push eax; mov ecx, ebx; call sub_4431c0
        eax = parsePlayerIdMessage(message, ref(this, 'field_0x47c'));
        // falls through to 0x4262b3
      } else if (eax === 7 || eax === 4) {                // 0x426297..0x42629f: cmp eax, 0x7; je 0x4262c6; cmp eax, 0x4; je 0x4262c6
        // 0x4262c6..0x4262d0: push ebx; ecx = [ebp-0x4]; add ecx, 0x480; call sub_444aa0
        return this.playerEntries.applyPlayerPacket(message);        // 0x4262d5..0x4262d9: pop ebx; ret 0x4
      }
      // 0x4262a1: jmp 0x4262b3
      if (message !== 0) {                                    // 0x4262b3..0x4262b5: test ebx, ebx; je 0x4262bf
        eax = message.destroy(1);                    // 0x4262b7..0x4262bd: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
      }
      return eax;                                         // 0x4262bf..0x4262c3: pop ebx; ret 0x4
    }

    // Port of sub_426325 — PseudoC-result/sub_426325.c; ghidra fcn.00426325.c; disasm 0x426325
    // Periodic update. __thiscall/fastcall: ecx = this (@0x42632e), plain `ret` (0x426406). Returns the last eax.
    // Without a connection (sub_41ef30 == 0) and data_4779b0 == 0: unless sub_414e70(APP) is set, opens a CInfoWindow
    // (string table 0xc / 7, 8, 9) and returns. Otherwise: re-sends the game announcement packet (CBuffer256) when the
    // text of +0x4c0 changed and 5 s passed, or every 30 s; once per second sends a CPacket (status / join request,
    // retrying list +0x480 reset after 16 sends); then copies the name (sub_426a70) of the entry of APP's list
    // (sub_419120) whose sub_4191a0 value equals +0x494 into +0x37c.
    /** Periodically re-announces the game, sends status/join packets and refreshes the title. */
    updateNetworkAnnouncements(): any {
      let eax: any;
      const var_1c = G.data_477994.getCommObject();           // 0x426330..0x42633b: ecx = [0x477994]; call sub_408e80; mov [ebp-0x1c], eax
      const var_18 = G.data_477994.getConfig();           // 0x42633e..0x426349: ecx = [0x477994]; call sub_414b40; mov [ebp-0x18], eax
      const var_14 = G.data_477994.getPacketQueue();           // 0x42634c..0x426357: ecx = [0x477994]; call sub_426a50; mov [ebp-0x14], eax
      const var_10 = G.data_477994.getListCommunication();           // 0x42635a..0x426365: ecx = [0x477994]; call sub_419160; mov [ebp-0x10], eax
      let esi: any = G.data_477994.getConfig();                // 0x426368..0x426373: ecx = [0x477994]; call sub_414b40; mov esi, eax
      eax = G.data_477994.hasServerReply();                    // 0x426375..0x42637b: ecx = [0x477994]; call sub_41ef30
      if (eax === 0 && G.data_4779b0 === 0) {             // 0x426380..0x42638f: test eax, eax; jne 0x426495; cmp dword [0x4779b0], 0x0; jne 0x426495
        eax = G.data_477994.hasInfoWindow();                  // 0x426395..0x42639b: ecx = [0x477994]; call sub_414e70
        if (eax !== 0) {                                  // 0x4263a0..0x4263a2: test eax, eax; jne 0x426400
          return eax;                                     // 0x426400..0x426406: ret
        }
        // 0x4263a4..0x4263b1: push 0x6c4; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax (this is overwritten)
        let ebx_1: any = zeroInit(crtOperatorNew(0x6c4), 'CInfoWindow'); // decision X2: new memory is zero-filled
        if (ebx_1 !== 0) {                                // 0x4263b3..0x4263b5: test ebx, ebx; je 0x4263d1
          // 0x4263b7..0x4263c2: push 0x1; push 0x7; push 0xc; mov ecx, 0x4a0cc0; call sub_467000 (pops 0xc, 7)
          const eax_1 = G.data_4a0cc0.getString(0xc, 7);
          // 0x4263c7..0x4263ca: push eax; mov ecx, ebx; call sub_447a41 — s1 = the 1 pushed @0x4263b7 (stack-sharing,
          // _abi.md §8 sub_426325 @0x4263ca)
          ebx_1 = ebx_1.initInfoWindow(eax_1, 1);            // 0x4263cf: mov ebx, eax
        }
        if (ebx_1 === 0) {                                // 0x4263d1..0x4263d3: test ebx, ebx; je 0x426400
          return 0;                                       // eax = 0 (operator new or sub_447a41 returned 0); ret
        }
        eax = G.data_477994.getDirectDraw();                  // 0x4263d5..0x4263db: ecx = [0x477994]; call sub_407820
        eax = ebx_1.openInfoWindow(eax);                     // 0x4263e0..0x4263e3: push eax; mov ecx, ebx; call sub_447c10
        if (eax === 0) {                                  // 0x4263e8..0x4263ea: test eax, eax; jne 0x426407
          if (ebx_1 === 0) {                              // 0x4263ec..0x4263ee: test ebx, ebx; je 0x426400
            return eax;                                   // eax = 0; ret
          }
          ebx_1.releaseSurface();                              // 0x4263f0..0x4263f2: mov ecx, ebx; call sub_447bf4
          eax = crtOperatorDelete(ebx_1);                        // 0x4263f7..0x4263fd: push ebx; call sub_46af0c (operator delete); add esp, 0x4
          return eax;                                     // 0x426400..0x426406: ret
        }
        // 0x426407..0x426410: push 0x8; push 0xc; mov ecx, 0x4a0cc0; call sub_467000
        eax = G.data_4a0cc0.getString(0xc, 8);
        ebx_1.setBodyLine(0, eax);                        // 0x426415..0x42641a: push eax; push 0x0; mov ecx, ebx; call sub_4481a5
        // 0x42641f..0x426428: push 0x9; push 0xc; mov ecx, 0x4a0cc0; call sub_467000
        eax = G.data_4a0cc0.getString(0xc, 9);
        ebx_1.setBodyLine(2, eax);                        // 0x42642d..0x426432: push eax; push 0x2; mov ecx, ebx; call sub_4481a5
        G.data_477994.replaceInfoWindow(ebx_1, 2);              // 0x426437..0x426440: push 0x2; push ebx; ecx = [0x477994]; call sub_41ea00
        eax = G.data_477994.setFocusedWidget(0);               // 0x426445..0x42644d: push 0x0; ecx = [0x477994]; call sub_4072c0
        return eax;                                       // 0x426452: jmp 0x426400 → ret
      }

      // 0x426495..0x42649b: lea ecx, [ebx+0x4c0]; mov [ebp-0x4], ecx
      const var_4 = this.gameDescriptionInput;
      eax = var_4.getText();                            // 0x42649e: call sub_414e00
      eax = strlen(eax);                              // 0x4264a3..0x4264a9: push eax; call sub_469274 (strlen); add esp, 0x4
      if (eax !== this.lastDescriptionLength) {                      // 0x4264ac..0x4264b2: cmp eax, [ebx+0x508]; je 0x4264d5
        this.isAnnounceDirty = 1;                              // 0x4264b4: mov dword [ebx+0x4ac], 0x1
        eax = var_4.getText();                          // 0x4264be..0x4264c1: ecx = [ebp-0x4]; call sub_414e00
        eax = strlen(eax);                            // 0x4264c6..0x4264c7: push eax; call sub_469274 (strlen)
        this.lastDescriptionLength = eax | 0;                        // 0x4264cc: mov [ebx+0x508], eax
        // 0x4264d2: add esp, 0x4
      }
      // 0x4264d5..0x4264f1: cmp dword [ebx+0x4ac], 0x0; je 0x4264f3; call sub_408b87; ecx = [ebx+0x4b8] + 0x1388;
      //                     cmp eax, ecx; jg 0x42650c (signed)
      // 0x4264f3..0x426506: call sub_408b87; ecx = [ebx+0x4b8] + 0x7530; cmp eax, ecx; jle 0x426682 (signed)
      if ((this.isAnnounceDirty !== 0 && ((eax = readTickCount()) | 0) > ((this.lastAnnounceTick + 0x1388) | 0)) ||
          ((eax = readTickCount()) | 0) > ((this.lastAnnounceTick + 0x7530) | 0)) {
        // 0x42650c..0x426519: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov edi, eax
        let edi: any = zeroInit(crtOperatorNew(0x11c), 'CBuffer256'); // decision X2: new memory is zero-filled
        if (edi !== 0) {                                  // 0x42651b..0x42651d: test edi, edi; je 0x426528
          edi = edi.initBuffer256();                          // 0x42651f..0x426526: mov ecx, edi; call sub_43e618 (ctor); mov edi, eax
        }
        if (edi === 0) {                                  // 0x426528..0x42652a: test edi, edi; je 0x426400
          return 0;                                       // eax = edi = 0; ret
        }
        if (lo16u(G.data_476970) !== 0) {                 // 0x426530..0x426538: cmp word [0x476970], 0x0; je 0x426593
          // Stack-sharing (_abi.md §8 sub_426325 @0x426589): the pushes below accumulate the 10 slots of sub_43ee63.
          const a9 = this.gameDescriptionInput.getText();         // 0x42653a..0x426545: lea ecx, [ebx+0x4c0]; call sub_414e00; push eax
          const a8 = this.getSelectedMapName(0);                  // 0x426546..0x42654f: push 0x0; mov ecx, ebx; call sub_4249e7; push eax
          // 0x426550: push 0x5 (slot s7 of sub_43ee63; sub_41eeb0 reads no stack slot)
          const a6 = esi.getLocationName();                     // 0x426552..0x426559: mov ecx, esi; call sub_41eeb0; push eax
          const a5 = this.getFirstSpinnerValue();                     // 0x42655a..0x426561: mov ecx, ebx; call sub_424aa0; push eax
          const a4 = this.getPlayerEntryCount();                     // 0x426562..0x426569: mov ecx, ebx; call sub_424a68; push eax
          const a3 = esi.getPlayerName();                     // 0x42656a..0x426571: mov ecx, esi; call sub_414e20; push eax
          const a2 = this.registeredGameKey;                     // 0x426572: push dword [ebx+0x498]
          const a1 = this.registeredPeerId;                     // 0x426578: push dword [ebx+0x494]
          const a0 = var_10.getClientId();                  // 0x42657e..0x426586: ecx = [ebp-0x10]; call sub_419180; push eax
          edi.buildMsg7dGameAnnounce(a0, a1, a2, a3, a4, a5, a6, 5, a8, a9); // 0x426587..0x426589: mov ecx, edi; call sub_43ee63
          // 0x42658e: jmp 0x426664
        } else if (G.data_477994.shouldUseServerComm() !== 0) {     // 0x426593..0x4265a0: ecx = [0x477994]; call sub_41c916; test eax, eax; je 0x42660c
          // Stack-sharing (_abi.md §8 sub_426325 @0x426605): the pushes below accumulate the 12 slots of sub_43f020.
          const a11 = esi.getServerPort();                    // 0x4265a2..0x4265a9: mov ecx, esi; call sub_41efb0; push eax
          const a10 = esi.getHostAddress();                    // 0x4265aa..0x4265b1: mov ecx, esi; call sub_41efd0; push eax
          const a9 = this.gameDescriptionInput.getText();         // 0x4265b2..0x4265bd: lea ecx, [ebx+0x4c0]; call sub_414e00; push eax
          const a8 = this.getSelectedMapName(0);                  // 0x4265be..0x4265c7: push 0x0; mov ecx, ebx; call sub_4249e7; push eax
          const a7 = esi.getNewGameOption();                     // 0x4265c8..0x4265cf: mov ecx, esi; call sub_4268d0; push eax
          // 0x4265d0: call sub_41eeb0 without reloading ecx: sub_4268d0 (0x4268d0..0x4268e0) does not modify ecx, so
          // ecx is still esi.
          const a6 = esi.getLocationName();                     // 0x4265d0..0x4265d5: call sub_41eeb0; push eax
          const a5 = this.getFirstSpinnerValue();                     // 0x4265d6..0x4265dd: mov ecx, ebx; call sub_424aa0; push eax
          const a4 = this.getPlayerEntryCount();                     // 0x4265de..0x4265e5: mov ecx, ebx; call sub_424a68; push eax
          const a3 = esi.getPlayerName();                     // 0x4265e6..0x4265ed: mov ecx, esi; call sub_414e20; push eax
          const a2 = this.registeredGameKey;                     // 0x4265ee: push dword [ebx+0x498]
          const a1 = this.registeredPeerId;                     // 0x4265f4: push dword [ebx+0x494]
          const a0 = var_10.getClientId();                  // 0x4265fa..0x426602: ecx = [ebp-0x10]; call sub_419180; push eax
          edi.buildMsg7fGameAnnounce(a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11); // 0x426603..0x426605: mov ecx, edi; call sub_43f020
          // 0x42660a: jmp 0x426664
        } else {
          // Stack-sharing (_abi.md §8 sub_426325 @0x42665f): the pushes below accumulate the 10 slots of sub_43ee63.
          const a9 = this.gameDescriptionInput.getText();         // 0x42660c..0x426617: lea ecx, [ebx+0x4c0]; call sub_414e00; push eax
          const a8 = this.getSelectedMapName(0);                  // 0x426618..0x426621: push 0x0; mov ecx, ebx; call sub_4249e7; push eax
          const a7 = esi.getNewGameOption();                     // 0x426622..0x426629: mov ecx, esi; call sub_4268d0; push eax
          // 0x42662a: call sub_41eeb0 without reloading ecx: sub_4268d0 does not modify ecx, so ecx is still esi.
          const a6 = esi.getLocationName();                     // 0x42662a..0x42662f: call sub_41eeb0; push eax
          const a5 = this.getFirstSpinnerValue();                     // 0x426630..0x426637: mov ecx, ebx; call sub_424aa0; push eax
          const a4 = this.getPlayerEntryCount();                     // 0x426638..0x42663f: mov ecx, ebx; call sub_424a68; push eax
          const a3 = esi.getPlayerName();                     // 0x426640..0x426647: mov ecx, esi; call sub_414e20; push eax
          const a2 = this.registeredGameKey;                     // 0x426648: push dword [ebx+0x498]
          const a1 = this.registeredPeerId;                     // 0x42664e: push dword [ebx+0x494]
          const a0 = var_10.getClientId();                  // 0x426654..0x42665c: ecx = [ebp-0x10]; call sub_419180; push eax
          edi.buildMsg7dGameAnnounce(a0, a1, a2, a3, a4, a5, a6, a7, a8, a9); // 0x42665d..0x42665f: mov ecx, edi; call sub_43ee63
        }
        var_14.enqueuePacket(edi);                          // 0x426664..0x426668: push edi; ecx = [ebp-0x14]; call sub_4611f3
        this.lastAnnounceTick = readTickCount() | 0;               // 0x42666d..0x426672: call sub_408b87; mov [ebx+0x4b8], eax
        this.isAnnounceDirty = 0;                              // 0x426678: mov dword [ebx+0x4ac], 0x0
      }
      // 0x426682..0x426695: call sub_408b87; ecx = [ebx+0x4bc] + 0x3e8; cmp eax, ecx; jle 0x426400 (signed)
      eax = readTickCount();
      if ((eax | 0) <= ((this.lastStatusTick + 0x3e8) | 0)) {
        return eax;                                       // 0x426400..0x426406: ret
      }
      this.lastStatusTick = readTickCount() | 0;                 // 0x42669b..0x4266a0: call sub_408b87; mov [ebx+0x4bc], eax
      // 0x4266a6..0x4266b3: push 0x10c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
      esi = zeroInit(crtOperatorNew(0x10c), 'CPacket');       // decision X2: new memory is zero-filled
      if (esi !== 0) {                                    // 0x4266b5..0x4266b7: test esi, esi; je 0x4266c2
        esi = esi.initPacket();                            // 0x4266b9..0x4266c0: mov ecx, esi; call sub_442b70 (ctor); mov esi, eax
      }
      if (esi === 0) {                                    // 0x4266c2..0x4266c4: test esi, esi; je 0x426400
        return 0;                                         // eax = esi = 0; ret
      }
      if (this.localPlayerId < 1) {                          // 0x4266ca..0x4266d2: cmp word [ebx+0x47c], 0x1; jge 0x4266f6 (signed)
        L4266e1: {
          if (this.isJoinRequestSent === 0) {                    // 0x4266d4..0x4266db: cmp dword [ebx+0x50c], 0x0; je 0x426454
            esi.writeJoinRequestMessage();                              // 0x426454..0x426456: mov ecx, esi; call sub_443068
            // 0x42645b..0x426461: push esi; ecx = [ebp-0x1c]; mov edx, [ecx]; call [edx+0x28]
            eax = var_1c.sendPacket(esi);
            if (eax !== 0) {                              // 0x426464..0x426466: test eax, eax; je 0x4266e1
              this.isJoinRequestSent = 1;                        // 0x42646c: mov dword [ebx+0x50c], 0x1
              break L4266e1;                              // 0x426476: jmp 0x426824
            }
          }
          if (esi !== 0) {                                // 0x4266e1..0x4266e3: test esi, esi; je 0x426824
            eax = esi.destroy(1);                // 0x4266e9..0x4266ef: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
          }
          // 0x4266f1: jmp 0x426824
        }
      } else {
        // 0x4266f6..0x426720: the pushes build the 6 slots of sub_442ce0 (stack-sharing, _abi.md §8 sub_426325 @0x426720)
        const b5 = var_10.getClientId();                    // 0x4266f6..0x4266fe: ecx = [ebp-0x10]; call sub_419180; push eax
        // 0x4266ff: push 0x1 (slot s4)
        const b3 = this.playerInfoTextInput.getText();           // 0x426701..0x42670c: lea ecx, [ebx+0x290]; call sub_414e00; push eax
        // 0x42670d: push 0x0 (slot s2)
        const b1 = var_18.getPlayerName();                    // 0x42670f..0x426717: ecx = [ebp-0x18]; call sub_414e20; push eax
        // 0x426718: push dword ptr [ebx+0x47c] — the callee reads only the low word (movsx @0x442d20; X1 narrow read,
        // _layouts.json 0x47c "i32-arg16"), so the int16 field is passed.
        esi.writePlayerInfoMessage(this.localPlayerId, b1, 0, b3, 1, b5); // 0x42671e..0x426720: mov ecx, esi; call sub_442ce0
        // 0x426725..0x42672b: push esi; ecx = [ebp-0x1c]; mov edx, [ecx]; call [edx+0x28]
        eax = var_1c.sendPacket(esi);
        if (eax === 0) {                                  // 0x42672e..0x426730: test eax, eax; jne 0x42673e
          if (esi !== 0) {                                // 0x426732..0x426734: test esi, esi; je 0x42673e
            eax = esi.destroy(1);                // 0x426736..0x42673c: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
          }
        }
        // 0x42673e..0x42674b: push 0x10c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
        esi = zeroInit(crtOperatorNew(0x10c), 'CPacket');     // decision X2: new memory is zero-filled
        if (esi !== 0) {                                  // 0x42674d..0x42674f: test esi, esi; je 0x42675a
          esi = esi.initPacket();                          // 0x426751..0x426758: mov ecx, esi; call sub_442b70 (ctor); mov esi, eax
        }
        if (esi === 0) {                                  // 0x42675a..0x42675c: test esi, esi; je 0x426400
          return 0;                                       // eax = esi = 0; ret
        }
        if (lo16u(G.data_476970) !== 0) {                 // 0x426762..0x42676a: cmp word [0x476970], 0x0; je 0x4267ae
          // Stack-sharing (_abi.md §8 sub_426325 @0x4267a7): the pushes below build the 6 slots of sub_442f34.
          const c5 = this.tickBoxState;                     // 0x42676c: push dword [ebx+0x378]
          eax = this.startingMoneySpinner.getValue();              // 0x426772..0x426778: lea ecx, [ebx+0x2d8]; call sub_419060
          const c4 = Math.imul(eax, 0xc350);              // 0x42677d..0x426783: imul ecx, eax, 0xc350; push ecx
          const c3 = this.gameDescriptionInput.getText();         // 0x426784..0x42678f: lea ecx, [ebx+0x4c0]; call sub_414e00; push eax
          const c2 = this.getSelectedMapName(1);                  // 0x426790..0x426799: push 0x1; mov ecx, ebx; call sub_4249e7; push eax
          const c1 = this.maxPlayersSpinner.getValue();          // 0x42679a..0x4267a2: lea ecx, [ebx+0x10]; call sub_419060; push eax
          // 0x4267a3: push 0x5 (slot s0)
          esi.writeGameSettingsMessage(5, c1, c2, c3, c4, c5);         // 0x4267a5..0x4267a7: mov ecx, esi; call sub_442f34
          // 0x4267ac: jmp 0x4267f8
        } else {
          // Stack-sharing (_abi.md §8 sub_426325 @0x4267f3): the pushes below build the 6 slots of sub_442f34.
          const c5 = this.tickBoxState;                     // 0x4267ae: push dword [ebx+0x378]
          eax = this.startingMoneySpinner.getValue();              // 0x4267b4..0x4267ba: lea ecx, [ebx+0x2d8]; call sub_419060
          const c4 = Math.imul(eax, 0xc350);              // 0x4267bf..0x4267c5: imul ecx, eax, 0xc350; push ecx
          const c3 = this.gameDescriptionInput.getText();         // 0x4267c6..0x4267d1: lea ecx, [ebx+0x4c0]; call sub_414e00; push eax
          const c2 = this.getSelectedMapName(1);                  // 0x4267d2..0x4267db: push 0x1; mov ecx, ebx; call sub_4249e7; push eax
          const c1 = this.maxPlayersSpinner.getValue();          // 0x4267dc..0x4267e4: lea ecx, [ebx+0x10]; call sub_419060; push eax
          const c0 = this.newGameOptionSpinner.getValue();          // 0x4267e5..0x4267f0: lea ecx, [ebx+0xb0]; call sub_419060; push eax
          esi.writeGameSettingsMessage(c0, c1, c2, c3, c4, c5);        // 0x4267f1..0x4267f3: mov ecx, esi; call sub_442f34
        }
        // 0x4267f8..0x4267fe: push esi; ecx = [ebp-0x1c]; mov edx, [ecx]; call [edx+0x28]
        eax = var_1c.sendPacket(esi);
        if (eax === 0) {                                  // 0x426801..0x426803: test eax, eax; jne 0x426811
          if (esi !== 0) {                                // 0x426805..0x426807: test esi, esi; je 0x426811
            eax = esi.destroy(1);                // 0x426809..0x42680f: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
          }
        }
        if (this.pruneCounter > 0xf) {                      // 0x426811..0x426818: cmp dword [ebx+0x490], 0xf; jg 0x42647b (signed)
          eax = pruneStalePlayerItems(this.playerEntries);              // 0x42647b..0x426481: lea ecx, [ebx+0x480]; call sub_444c75
          this.pruneCounter = 0;                            // 0x426486: mov dword [ebx+0x490], 0x0
          // 0x426490: jmp 0x426824
        } else {
          this.pruneCounter = (this.pruneCounter + 1) | 0;    // 0x42681e: inc dword [ebx+0x490]
        }
      }
      // 0x426824
      const edi_1 = G.data_477994.getPeerList();            // 0x426824..0x42682f: ecx = [0x477994]; call sub_419120; mov edi, eax
      if (edi_1 === 0) {                                  // 0x426831..0x426833: test edi, edi; je 0x426400
        return 0;                                         // eax = edi = 0; ret
      }
      esi = edi_1.getFirstOrNextItem(1);                         // 0x426839..0x426842: push 0x1; mov ecx, edi; call sub_43e305; mov esi, eax
      if (esi === 0) {                                    // 0x426844..0x426846: test esi, esi; je 0x426400
        return 0;                                         // eax = esi = 0; ret
      }
      // 0x42684c..0x42685b: var_c = &ebx->field_0x494; var_8 = &ebx->field_0x37c (the field is read through var_c on
      // every iteration; ebx->field_0x37c is passed as the strcpy destination)
      const var_8 = this.titleText;
      do {
        eax = getGameRecordId(esi);                            // 0x42685e..0x426860: mov ecx, esi; call sub_4191a0
        if (eax === this.registeredPeerId) {                    // 0x426865..0x42686a: ecx = [ebp-0xc]; cmp eax, [ecx]; jne 0x42687f
          eax = esi.getSessionComment();                          // 0x42686c..0x42686e: mov ecx, esi; call sub_426a70
          // 0x426873..0x42687c: push eax; push [ebp-0x8]; call sub_469210 (strcpy); add esp, 0x8
          // UNVERIFIED: original can overflow +0x37c (char[0x100]) here (X8: unbounded strcpy)
          strcpy(var_8, eax);
        }
        esi = edi_1.getFirstOrNextItem(0);                       // 0x42687f..0x426888: push 0x0; mov ecx, edi; call sub_43e305; mov esi, eax
      } while (esi !== 0);                                // 0x42688a..0x426892: test esi, esi; je 0x426400; jmp 0x42685e
      return 0;                                           // eax = esi = 0; 0x426400..0x426406: ret
    }

    // Port of sub_426894 — PseudoC-result/sub_426894.c; ghidra fcn.00426894.c; disasm 0x426894
    // Restore surfaces. __thiscall/fastcall: ecx = this (@0x426899), plain `ret` (0x4268c4). Calls Restore on surface
    // +0x0; if it returns 0 (DD_OK), calls Restore on +0x4; if that also returns 0, reloads the bitmaps (sub_424ab6).
    // Returns the last Restore result. No NULL checks on the surfaces.
    /** Restores both lost DirectDraw surfaces and reloads the screen bitmaps. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x42689b: mov ecx, [ebx]
      // 0x42689d..0x4268a0: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
      let esi: any = ecx.restore();                    // 0x4268a3: mov esi, eax
      if (esi === 0) {                                    // 0x4268a5..0x4268a7: test esi, esi; jne 0x4268bf
        ecx = this.buttonSurface;                              // 0x4268a9: mov ecx, [ebx+0x4]
        // 0x4268ac..0x4268af: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
        esi = ecx.restore();                      // 0x4268b2: mov esi, eax
        if (esi === 0) {                                  // 0x4268b4..0x4268b6: test esi, esi; jne 0x4268bf
          this.loadScreenBitmaps();                                // 0x4268b8..0x4268ba: mov ecx, ebx; call sub_424ab6
        }
      }
      return esi;                                         // 0x4268bf: mov eax, esi
    }
}

// Port of sub_4262e0 — PseudoC-result/sub_4262e0.c; ghidra fcn.004262e0.c; disasm 0x4262e0
// Network message handler. __thiscall: ecx = this (spilled @0x4262e5), one stack slot s0 = message (ret 4).
// The `push eax` @0x4262e3 only reserves the local [ebp-0x4]; eax is not a param.
// Message 0x7c → sub_43fe85(msg, &this->field_0x494, &this->field_0x498). The message is always deleted.
// Returns the last eax.
/** Reads message 0x7c into the new-game screen's fields, then deletes the message. */
export function handleNewGameScreenMessage(screen: any, s0: any) {
  const var_4 = screen;                                 // 0x4262e5: mov [ebp-0x4], ecx
  const ebx = s0;                                     // 0x4262e8: mov ebx, [ebp+0x8]
  let eax: any = ebx.getMessageType();                          // 0x4262eb..0x4262ed: mov ecx, ebx; call sub_41f040
  if (eax === 0x7c) {                                 // 0x4262f2..0x4262f5: cmp eax, 0x7c; je 0x4262f9 (else jmp 0x426312)
    // 0x4262f9..0x42630d: push &this->field_0x498; push &this->field_0x494; mov ecx, ebx; call sub_43fe85
    eax = ebx.readMsg7c(ref(var_4, 'field_0x494'), ref(var_4, 'field_0x498'));
  }
  if (ebx !== 0) {                                    // 0x426312..0x426314: test ebx, ebx; je 0x42631e
    eax = ebx.destroy(1);                    // 0x426316..0x42631c: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
  }
  return eax;                                         // 0x42631e..0x426322: pop ebx; ret 0x4
}

