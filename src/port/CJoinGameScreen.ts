// CJoinGameScreen_part1.js — CJoinGameScreen (no vtable, 0x29c bytes; ctor sub_417860), batch B_417860.
// Layout: docs/specs/structs/_layouts.json "CJoinGameScreen"; spec UIObjectsBig.md §CJoinGameScreen (lines 633-717).
// Strict port of: sub_417860, sub_417a32, sub_417ac0, sub_417ae6, sub_417b13, sub_417c90, sub_418500,
// sub_418741, sub_418765, sub_4187d7.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x10 is a nested CTextWidget2 object, +0xb0 a nested CTextWidget object, +0xfc a nested CList object
//    (zeroInit'ed by the allocation site, X2). `lea ecx,[this+off]` → `this.field_0xoff`.
//  - +0x110 (char[0x32]) and +0x174 (char[0x100]) are Int8Array (strings rule §11).
//  - +0xf8 and +0x27c are int16 fields (X1: their dword pushes / the dword `sub` are narrow uses).
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x7c SetPalette.
//    IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_488c10 = char*[6] (_globals.md 0x488c10, written by sub_433db0).
//  - Read-only image data (_globals.md §B.1 numeric tables 0x477890..0x4778ec, §B.4 strings) is read with ro_i32 /
//    passed as its VA. The 0x477890 table is RECT[5] (left, top, right, bottom; stride 16).
//  - Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CJoinGameScreen (part 2) — no vtable, size 0x29c (UIObjectsBig.md "CJoinGameScreen"; _layouts.json "CJoinGameScreen").
// Fields used here: +0x0/+0x4 ptr IDirectDrawSurface (COM), +0xb0 embedded CTextWidget, +0xf8 int16,
// +0xfc embedded CList, +0x10c int32, +0x27c int16, +0x280 uint32 tick, +0x284 int32, +0x298 int32.
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§12d).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, lo16s, lo16u, localRef, ref, ugt, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { strcpy, sprintf, crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { formatNumberWithSpaces, readTickCount, isPlayerSlotStatusNegative } from "./free_407e51.js";
import { getListCountSigned, getPlayerEntryName, getPlayerEntryInfoText, getGameRecordId, getGameRecordAddress, restoreAppSurfaces, drawShadowedTextAligned } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { parsePlayerIdMessage, parseKickPlayerMessage } from "./free_4431c0.js";
import { parseGameSetupPacket, pruneStalePlayerItems } from "./free_443ae4.js";
// </imports>

// CJoinGameScreen has no vtable; its member functions are methods of this class. zeroInit(obj, 'CJoinGameScreen') gives an object its prototype.
export class CJoinGameScreen {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_417860 — PseudoC-result/sub_417860.c; ghidra fcn.00417860.c; disasm 0x417860
    // ctor. __thiscall/fastcall: ecx = this (@0x417867), plain `ret` (0x417a31). Returns this (0x417a2b).
    /** Ctor: builds scroll bar, chat input and player list; resets game info and timers. */
    initJoinGameScreen(): any {
      this.playerListScrollBar.initTextWidget2();                         // 0x417869..0x41786c: lea ecx, [ebx+0x10]; call sub_406996 (CTextWidget2 ctor)
      this.nameInput.initTextWidget();                         // 0x417871..0x417877: lea ecx, [ebx+0xb0]; call sub_4060a1 (CTextWidget ctor)
      this.playerList.initObjList();                         // 0x41787c..0x417882: lea ecx, [ebx+0xfc]; call sub_444920 (list init)
      this.backgroundSurface = 0;                                  // 0x417887..0x417889: xor eax, eax; mov [ebx], eax
      this.buttonSurface = 0;                                  // 0x41788b: mov [ebx+0x4], eax
      this.palette = 0;                                  // 0x41788e: mov [ebx+0x8], eax
      this.isReady = 0;                                // 0x417891: mov word [ebx+0x27c], ax
      this.hoveredButton = -1;                                 // 0x417898: mov dword [ebx+0xc], 0xffffffff
      const var_8 = this.playerListScrollBar;                       // 0x4178a0..0x4178a3: lea ecx, [ebx+0x10]; mov [ebp-0x8], ecx
      var_8.setMaxValue(0);                               // 0x41789f..0x4178a6: push eax(0); call sub_418f40
      var_8.setValue(0);                               // 0x4178ab..0x4178b0: push 0x0; ecx = [ebp-0x8]; call sub_418f60
      var_8.setStep(6);                               // 0x4178b5..0x4178ba: push 0x6; call sub_418f80
      var_8.setVertical(1);                               // 0x4178bf..0x4178c4: push 0x1; call sub_418fa0
      // 0x4178c9..0x4178e2: push 1; push 0x116; push 0x304; push 0x93; push 0x2f0; ecx = [ebp-0x8]; call sub_406d24
      var_8.setBarRect(0x2f0, 0x93, 0x304, 0x116, 1);
      // 0x4178e7..0x4178f2: push 0x6c; push 0x3c; push 0x54; push 0x28; call sub_406db0
      var_8.setThumbSrcRect(0x28, 0x54, 0x3c, 0x6c);
      // 0x4178f7..0x417904: push 0x14; push 0x6c; push 0x14; push 0x54; push 0; call sub_406e32
      var_8.setDecButtonSrcRects(0, 0x54, 0x14, 0x6c, 0x14);
      // 0x417909..0x417916: push 0x14; push 0x68; push 0x50; push 0x54; push 0x3c; call sub_406ed0
      var_8.setIncButtonSrcRects(0x3c, 0x54, 0x50, 0x68, 0x14);
      // 0x41791b..0x41794c: push ([0x4778dc] - [0x4778d4]); push 2; push ([0x4778d8] - [0x4778d0]); push [0x4778d4];
      //                     push [0x4778d0]; push 0x28; ecx = this+0xb0 ([ebp-0x4]); call sub_4068a6
      const var_4 = this.nameInput;                       // 0x417943..0x417949: lea ecx, [ebx+0xb0]; mov [ebp-0x4], ecx
      var_4.initLayout(0x28, ro_i32(0x4778d0), ro_i32(0x4778d4), (ro_i32(0x4778d8) - ro_i32(0x4778d0)) | 0, 2,
        (ro_i32(0x4778dc) - ro_i32(0x4778d4)) | 0);
      var_4.setScrollWhenFull(1);                               // 0x417951..0x417956: push 0x1; ecx = [ebp-0x4]; call sub_418fc0
      var_4.setText(0x4778f2);                        // 0x41795b..0x417963: push 0x4778f2 ("" , _globals.md 0x4778f2); call sub_406960
      var_4.setFocused(1);                               // 0x417968..0x41796d: push 0x1; call sub_4072e0
      var_4.setNextWidget(var_4);                           // 0x417972..0x417978: push eax(this+0xb0); ecx = eax; call sub_418fe0
      var_4.setPrevWidget(var_4);                           // 0x41797d..0x417983: push eax(this+0xb0); ecx = eax; call sub_419000
      G.data_477994.setFocusedWidget(var_4);                   // 0x417988..0x417992: push this+0xb0; ecx = [0x477994]; call sub_4072c0
      this.pruneCounter = 0;                                // 0x417997: mov dword [ebx+0x10c], 0x0
      // 0x4179a1..0x4179ad: push 0x4778f0 (_globals.md B.4 0x4778f0); push this+0x110; call sub_469210 (strcpy)
      strcpy(this.mapName, 0x4778f0);
      // 0x4179b2..0x4179be: push 0x4778f0; push this+0x174; call sub_469210 (strcpy)
      strcpy(this.gameDescription, 0x4778f0);
      this.gameMode = 0;                                // 0x4179c3: mov dword [ebx+0x278], 0x0
      this.maxPlayers = 2;                                // 0x4179cd: mov dword [ebx+0x274], 0x2
      this.playerSlotId = 0;                                 // 0x4179d7: mov word [ebx+0xf8], 0x0
      this.lastPollTick = readTickCount() >>> 0;               // 0x4179e0..0x4179e5: call sub_408b87; mov [ebx+0x280], eax
      this.pollAttempts = 0;                                // 0x4179eb: mov dword [ebx+0x284], 0x0
      this.blinkState = 1;                                // 0x4179f5: mov dword [ebx+0x288], 0x1
      this.blinkTick = readTickCount() >>> 0;               // 0x4179ff..0x417a04: call sub_408b87; mov [ebx+0x28c], eax
      this.hostOptionFlag = 1;                                // 0x417a0a: mov dword [ebx+0x294], 0x1
      this.startingCash = 0x30d40;                          // 0x417a14: mov dword [ebx+0x290], 0x30d40
      this.joinRequestSent = 0;                                // 0x417a1e: mov dword [ebx+0x298], 0x0
      // 0x417a28: add esp, 0x10 (pops the two strcpy calls' arguments)
      return this;                                         // 0x417a2b: mov eax, ebx
    }

    // Port of sub_417a32 — PseudoC-result/sub_417a32.c; ghidra fcn.00417a32.c; disasm 0x417a32
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x417a37), plain `ret` (0x417abc). Releases both surfaces and the
    // palette, then destroys the embedded list and widgets. Returns sub_406a34's eax.
    /** Dtor: releases surfaces and palette, destroys the player list and both widgets. */
    destroyJoinGameScreen(): any {
      const esi = G.data_477994.getPrimarySurface();              // 0x417a39..0x417a44: ecx = [0x477994]; call sub_407800; mov esi, eax
      G.data_477994.setFocusedWidget(0);                       // 0x417a46..0x417a4e: push 0x0; ecx = [0x477994]; call sub_4072c0
      let ecx: any = this.backgroundSurface;                            // 0x417a53: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x417a55..0x417a57: test ecx, ecx; je 0x417a65
        ecx.release();                             // 0x417a59..0x417a5c: push ecx; call [[ecx]+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x417a5f: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x417a65: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x417a68..0x417a6a: test ecx, ecx; je 0x417a79
        ecx.release();                             // 0x417a6c..0x417a6f: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x417a72: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x417a79..0x417a7d: cmp dword [ebx+0x8], 0x0; je 0x417a9b
        if (esi !== 0) {                                  // 0x417a7f..0x417a81: test esi, esi; je 0x417a8b
          esi.setPalette(0);                       // 0x417a83..0x417a88: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x417a8b: mov eax, [ebx+0x8]
        eax.release();                             // 0x417a8e..0x417a91: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x417a94: mov dword [ebx+0x8], 0x0
      }
      this.playerList.destroyObjList();                         // 0x417a9b..0x417aa1: lea ecx, [ebx+0xfc]; call sub_444936 (list destroy)
      this.nameInput.destructTextBox();                         // 0x417aa6..0x417aac: lea ecx, [ebx+0xb0]; call sub_406114 (CTextWidget dtor)
      return this.playerListScrollBar.destructSlider();                  // 0x417ab1..0x417ab4: lea ecx, [ebx+0x10]; call sub_406a34 (CTextWidget2 dtor)
    }

    // Port of sub_417ae6 — PseudoC-result/sub_417ae6.c; ghidra fcn.00417ae6.c; disasm 0x417ae6
    // __thiscall: ecx = this (spilled @0x417aea), plain `ret` (0x417b12). If the focused widget is this+0xb0, clears
    // its text. Returns sub_419020's result, or sub_406960's result when the text is cleared.
    /** Clears the chat input (+0xb0) if it currently has keyboard focus. */
    clearFocusedChatInput(): any {
      const eax = G.data_477994.getFocusedWidget();              // 0x417aed..0x417af3: ecx = [0x477994]; call sub_419020
      const ecx = this.nameInput;                       // 0x417af8..0x417afb: ecx = [ebp-0x4]; add ecx, 0xb0
      if (eax === ecx) {                                  // 0x417b01..0x417b03: cmp eax, ecx; jne 0x417b0f
        return ecx.setText(0x4778f2);                 // 0x417b05..0x417b0a: push 0x4778f2 (""); call sub_406960 (ecx = this+0xb0)
      }
      return eax;                                         // 0x417b0f: eax = sub_419020 result
    }

    // Port of sub_417b13 — PseudoC-result/sub_417b13.c; ghidra fcn.00417b13.c; disasm 0x417b13
    // Loader. __thiscall: ecx = this (@0x417b1b), plain `ret` (0x417b8a/0x417c3b/0x417c62/0x417c89).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\JoinGame.bmp into +0x0 and
    // Pics\JoinGaBu.bmp into +0x4, sets the buttons' colour key to -1 and hands +0x4 to the scroll widget.
    // Returns 1, or 0 on failure.
    /** Loads JoinGame.bmp and JoinGaBu.bmp surfaces and hands buttons to the scroll bar; 1 on success. */
    loadScreenSurfaces(): any {
      const var_1c = zeroInit({}, 'CDib');                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      var_1c.initDib();                                 // 0x417b1d..0x417b20: lea ecx, [ebp-0x1c]; call sub_407d50 (CDib ctor)
      const var_14 = zeroInit({}, 'CDib');                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      var_14.initDib();                                 // 0x417b25..0x417b28: lea ecx, [ebp-0x14]; call sub_407d50 (CDib ctor)
      const var_c = G.data_477994.getPrimarySurface();            // 0x417b2d..0x417b38: ecx = [0x477994]; call sub_407800; mov [ebp-0xc], eax
      const var_4 = G.data_477994.getDirectDraw();            // 0x417b3b..0x417b46: ecx = [0x477994]; call sub_407820; mov [ebp-0x4], eax
      const eax = this.palette;                          // 0x417b49: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x417b4c..0x417b4e: test eax, eax; je 0x417bd6
        var_c.setPalette(eax);                   // 0x417b54..0x417b5d: push eax; push [ebp-0xc]; call [[ecx]+0x7c] (SetPalette)
        // 0x417b60..0x417b6d: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x417b65). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x417b6f..0x417b71: test esi, esi; jne 0x417b8b
          var_14.destructDib();                             // 0x417b73..0x417b76: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x417b7b..0x417b7e: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x417b83: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x417b8b: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x417b90: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x417ba3: mov ecx, [ebx+0x8]
        // 0x417b96..0x417ba9: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
        const var_8 = CreatePalette(esi);                 // 0x417bac..0x417bb3: push esi; call [0x401f50] CreatePalette; mov [ebp-0x8], eax
        crtOperatorDelete(esi);                                  // 0x417bb6..0x417bb7: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_8, 0x24a374f);         // 0x417bbc..0x417bc4: push 0x24a374f; push [ebp-0x8]; call [0x401f54] (result unused)
        DeleteObject(var_8);                              // 0x417bca..0x417bcd: push [ebp-0x8]; call [0x401f5c] DeleteObject
        // 0x417bd3: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x417bd6..0x417be7: push 0; push 0; push 0x4778f3 ("Pics\JoinGame.bmp", _globals.md B.4); push [ebp-0x4];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, passed literally per _abi.json s0..s3)
      let eax_6: any = ddLoadBitmap(var_4, 0x4778f3, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x417bea: mov [ebx], eax
      if (eax_6 === 0) {                                  // 0x417bec..0x417bee: test eax, eax; je 0x417c3c
        // 0x417c3c..0x417c43: push 0; push 0x477917 ("Couldn't load Pics\JoinGame.bmp", _globals.md B.4); call sub_437280
        appendErrorLog(0x477917, 0);
        var_14.destructDib();                               // 0x417c48..0x417c4b: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
        var_1c.destructDib();                               // 0x417c50..0x417c53: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
        // 0x417c58: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x417c5b: xor eax, eax
      }
      // 0x417bf0..0x417c01: push 0; push 0; push 0x477905 ("Pics\JoinGaBu.bmp", _globals.md B.4); push [ebp-0x4];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
      eax_6 = ddLoadBitmap(var_4, 0x477905, 0, 0);
      this.buttonSurface = eax_6;                              // 0x417c04: mov [ebx+0x4], eax
      if (eax_6 === 0) {                                  // 0x417c07..0x417c09: test eax, eax; je 0x417c63
        // 0x417c63..0x417c6a: push 0; push 0x477937 ("Couldn't load Pics\JoinGaBu.bmp", _globals.md B.4); call sub_437280
        appendErrorLog(0x477937, 0);
        var_14.destructDib();                               // 0x417c6f..0x417c72: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
        var_1c.destructDib();                               // 0x417c77..0x417c7a: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
        // 0x417c7f: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x417c82: xor eax, eax
      }
      ddSetColorKey(eax_6, -1);                              // 0x417c0b..0x417c0e: push -0x1; push eax; call sub_407ce7
      this.playerListScrollBar.setSourceSurface(this.buttonSurface);          // 0x417c13..0x417c19: push [ebx+0x4]; lea ecx, [ebx+0x10]; call sub_406f74
      var_14.destructDib();                                 // 0x417c1e..0x417c21: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
      var_1c.destructDib();                                 // 0x417c26..0x417c29: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
      // 0x417c2e: add esp, 0x8 (pops the sub_407ce7 arguments)
      return 1;                                           // 0x417c31: mov eax, 0x1
    }

    // Port of sub_417c90 — PseudoC-result/sub_417c90.c; ghidra fcn.00417c90.c; disasm 0x417c90
    // Draw. __thiscall: ecx = this (@0x417c9c), plain `ret` (0x417d50, the only exit; eax = 0 on every path to it).
    // Updates the scroll range from the list count, blits the background, the hovered button (only when +0xc == 0),
    // the blinking button, draws both widgets, then (inside a GetDC/ReleaseDC pair) the game info texts and the visible
    // list rows; after ReleaseDC blits a marker per visible row, and finally queries every list entry that is not the
    // selected one through var_38->vtable[0x8], removing it from the list when that returns 0.
    /** Draws background, buttons, game info and player rows; drops players that stopped responding. */
    drawFrame(): any {
      const var_a0 = G.data_477994.getBackBuffer();           // 0x417c9e..0x417ca9: ecx = [0x477994]; call sub_41ab62; mov [ebp-0xa0], eax (back buffer)
      const var_38 = G.data_477994.getCommObject();           // 0x417caf..0x417cba: ecx = [0x477994]; call sub_408e80; mov [ebp-0x38], eax
      // 0x417cbd..0x417cc8: lea ecx, [edi+0xfc]; call sub_419040; add eax, -0x8
      // X5: +0xfc is a CObjList444920 and sub_419040 is CList-typed (ecx straight to sub_414d80) → pass its field_0x0
      let eax: any = (getListCountSigned(this.playerList.field_0x0) + -0x8) | 0;
      let var_44: any = eax;                                   // 0x417ccb: mov [ebp-0x44], eax
      if (eax > 0) {                                      // 0x417cce..0x417cd0: test eax, eax; jle 0x417cf8 (signed)
        const var_14 = this.playerListScrollBar;                    // 0x417cd3..0x417cd6: lea ecx, [edi+0x10]; mov [ebp-0x14], ecx
        var_14.setMaxValue(eax);                          // 0x417cd2..0x417cd9: push eax; call sub_418f40
        // 0x417cde..0x417ce9: ecx = [ebp-0x14]; call sub_419060; cmp eax, [ebp-0x44]; jle 0x417d0f (signed)
        if ((var_14.getValue() | 0) > var_44) {
          var_14.setValue(var_44);                     // 0x417ceb..0x417cf1: push [ebp-0x44]; ecx = [ebp-0x14]; call sub_418f60
        }
      } else {
        const var_10 = this.playerListScrollBar;                    // 0x417cfa..0x417cfd: lea ecx, [edi+0x10]; mov [ebp-0x10], ecx
        var_10.setMaxValue(0);                            // 0x417cf8..0x417d00: push 0x0; call sub_418f40
        var_10.setValue(0);                            // 0x417d05..0x417d0a: push 0x0; ecx = [ebp-0x10]; call sub_418f60
      }
      this.playerListScrollBar.autoRepeatPressedButton();                         // 0x417d0f..0x417d12: lea ecx, [edi+0x10]; call sub_407228
      // [ebp-0xb0] RECT: +0x0 left [ebp-0xb0], +0x4 top [ebp-0xac], +0x8 right [ebp-0xa8], +0xc bottom [ebp-0xa4]
      const var_b0 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_b0.field_0x0 = 0;                               // 0x417d17..0x417d19: xor eax, eax; mov [ebp-0xb0], eax
      var_b0.field_0x4 = 0;                               // 0x417d1f: mov [ebp-0xac], eax
      var_b0.field_0x8 = 0x320;                           // 0x417d25: mov dword [ebp-0xa8], 0x320
      var_b0.field_0xc = 0x258;                           // 0x417d2f: mov dword [ebp-0xa4], 0x258
      if (var_a0 === 0) {                                 // 0x417d39..0x417d3f: cmp [ebp-0xa0], eax(0); je 0x417d4a
        return 0;                                         // 0x417d4a: eax = 0
      }
      if (this.backgroundSurface === 0) {                          // 0x417d41..0x417d43: cmp dword [edi], eax(0); je 0x417d4a
        return 0;
      }
      if (this.buttonSurface === 0) {                          // 0x417d45..0x417d48: cmp dword [edi+0x4], eax(0); jne 0x417d59 (else 0x417d4a)
        return 0;
      }
      let ebx: any;
      for (;;) {
        // 0x417d59..0x417d76: push 0; push &rect; push dword [edi]; push 0; push 0; push [ebp-0xa0];
        //                     call [[ebp-0xa0]+0x1c] (BltFast)
        ebx = var_a0.bltFast(0, 0, this.backgroundSurface, var_b0, 0);   // 0x417d79: mov ebx, eax
        if (ebx === 0) break;                             // 0x417d7b..0x417d7d: test ebx, ebx; je 0x417d92
        // 0x417d7f..0x417d85: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x417d51
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x417d87..0x417d8c: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x417d8e..0x417d90: test ebx, ebx; je 0x417d51 (else fall to 0x417d92)
        }
        // 0x417d51..0x417d57: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); jne 0x417d92 (else loop to 0x417d59)
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x417d92
      if (this.hoveredButton === 0) {                          // 0x417d92..0x417d96: cmp dword [edi+0xc], 0x0; jne 0x417de9
        var_b0.field_0x0 = 0;                             // 0x417d98..0x417d9a: xor eax, eax; mov [ebp-0xb0], eax
        var_b0.field_0x4 = 0;                             // 0x417da0: mov [ebp-0xac], eax
        var_b0.field_0x8 = 0xc8;                          // 0x417da6: mov dword [ebp-0xa8], 0xc8
        var_b0.field_0xc = 0x2a;                          // 0x417db0: mov dword [ebp-0xa4], 0x2a
        const off = this.hoveredButton << 4;                   // 0x417dc6..0x417dc9: eax = [edi+0xc]; shl eax, 0x4
        // 0x417dba..0x417de6: push 0x11; push &rect; push [edi+0x4]; push [eax+0x477894]; push [eax+0x477890];
        //                     push [ebp-0xa0]; call [[ebp-0xa0]+0x1c] (BltFast; result unused)
        var_a0.bltFast(ro_i32(0x477890 + off), ro_i32(0x477894 + off), this.buttonSurface, var_b0, 0x11);
      }
      // 0x417de9..0x417dfa: cmp word [edi+0x27c], 0x1; je 0x417dfc; cmp dword [edi+0x288], 0x0; je 0x417e57
      if (lo16u(this.isReady) === 1 || this.blinkState !== 0) {
        var_b0.field_0x0 = ro_i32(0x4778a0);              // 0x417dfc..0x417e01: mov eax, [0x4778a0]; mov [ebp-0xb0], eax
        var_b0.field_0x4 = ro_i32(0x4778a4);              // 0x417e07..0x417e0c: mov eax, [0x4778a4]; mov [ebp-0xac], eax
        var_b0.field_0x8 = ro_i32(0x4778a8);              // 0x417e12..0x417e17: mov eax, [0x4778a8]; mov [ebp-0xa8], eax
        var_b0.field_0xc = ro_i32(0x4778ac);              // 0x417e1d..0x417e22: mov eax, [0x4778ac]; mov [ebp-0xa4], eax
        // 0x417e28..0x417e54: push 0x11; push &rect; push [edi+0x4]; push [0x4778c4]+0x4; push [0x4778c0]+0xc;
        //                     push [ebp-0xa0]; call [[ebp-0xa0]+0x1c] (BltFast; result unused)
        var_a0.bltFast((ro_i32(0x4778c0) + 0xc) | 0, (ro_i32(0x4778c4) + 0x4) | 0, this.buttonSurface, var_b0,
          0x11);
      }
      // 0x417e57..0x417e6a: call sub_408b87; ecx = [edi+0x28c] + 0xfa; cmp eax, ecx; jle 0x417e88 (signed)
      if ((readTickCount() | 0) > ((this.blinkTick + 0xfa) | 0)) {
        this.blinkTick = readTickCount() >>> 0;             // 0x417e6c..0x417e71: call sub_408b87; mov [edi+0x28c], eax
        this.blinkState = (1 - this.blinkState) | 0;      // 0x417e77..0x417e82: mov eax, 1; sub eax, [edi+0x288]; mov [edi+0x288], eax
      }
      const w_b0 = this.nameInput;
      w_b0.draw();                             // 0x417e88..0x417e94: lea ecx, [edi+0xb0]; call [[edi+0xb0]] (CTextWidget slot 0)
      const w_10 = this.playerListScrollBar;
      w_10.draw();                             // 0x417e96..0x417e9c: lea ecx, [edi+0x10]; call [[edi+0x10]] (CTextWidget2 slot 0)
      const var_9c = localRef(0);                         // [ebp-0x9c] HDC out-param (written by GetDC before any read)
      // [ebp-0x98] char buffer: 0x54 bytes up to the next local [ebp-0x44] (stack frame layout of sub_417c90).
      const var_98 = new Int8Array(0x54);
      // 0x417e9e..0x417eb3: lea eax, [ebp-0x9c]; push eax; push [ebp-0xa0]; call [[ebp-0xa0]+0x44] (GetDC)
      eax = var_a0.getDC(var_9c);
      if (eax === 0) {                                    // 0x417eb6..0x417eb8: test eax, eax; jne 0x4181f6
        // 0x417ebe..0x417eea: push 2; push 2; push 0xc8; push 0x155; push 0x147; eax = [edi+0x278];
        //                     push [4*eax+0x488c10]; push [ebp-0x9c]; ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(var_9c.get(), G.data_488c10[this.gameMode], 0x147, 0x155, 0xc8, 2, 2);
        // 0x417eef..0x417f15: push 2; push 2; push 0x24a; push 0x133; push 0x147; push this+0x110; push [ebp-0x9c];
        //                     call sub_41a648
        drawShadowedTextAligned(var_9c.get(), this.mapName, 0x147, 0x133, 0x24a, 2, 2);
        // 0x417f1a..0x417f2c: push [edi+0x274]; push 0x477957 ("%ld", _globals.md B.4); push &buf; call sub_46956c
        // (sprintf; its 3 slots are popped by the add esp, 0xc @0x417f8c)
        sprintf(var_98, 0x477957, this.maxPlayers);
        // 0x417f31..0x417f54: push 2; push 2; push 0x64; push 0x177; push 0x147; push &buf; push [ebp-0x9c]; call sub_41a648
        drawShadowedTextAligned(var_9c.get(), var_98, 0x147, 0x177, 0x64, 2, 2);
        // 0x417f59..0x417f87: push 2; push 2; push 0xc8; push 0x199; push 0x147; push [edi+0x290]; call sub_408ad0;
        //                     add esp, 0x4; push eax; push [ebp-0x9c]; call sub_41a648
        const eax_s = formatNumberWithSpaces(this.startingCash);
        drawShadowedTextAligned(var_9c.get(), eax_s, 0x147, 0x199, 0xc8, 2, 2);
        // 0x417f8c: add esp, 0xc (pops the sprintf @0x417f2c)
        if (this.hostOptionFlag !== 0) {                      // 0x417f8f..0x417f96: cmp dword [edi+0x294], 0x0; je 0x417fb8
          // 0x417f98..0x417fb3: push 0; push 8; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf; call sub_46956c;
          //                     add esp, 0x8 (sprintf with the table string as format, no further arguments)
          sprintf(var_98, G.data_4a0cc0.getString(8, 0));
        } else {
          // 0x417fb8..0x417fd3: push 1; push 8; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf; call sub_46956c;
          //                     add esp, 0x8
          sprintf(var_98, G.data_4a0cc0.getString(8, 1));
        }
        // 0x417fd6..0x417ff9: push 2; push 2; push 0x64; push 0x1bb; push 0x147; push &buf; push [ebp-0x9c]; call sub_41a648
        drawShadowedTextAligned(var_9c.get(), var_98, 0x147, 0x1bb, 0x64, 2, 2);
        // 0x417ffe..0x418024: push 2; push 2; push 0x1bd; push 0x1de; push 0x148; push this+0x174; push [ebp-0x9c];
        //                     call sub_41a648
        drawShadowedTextAligned(var_9c.get(), this.gameDescription, 0x148, 0x1de, 0x1bd, 2, 2);
        // 0x418029..0x418055: push 2; push 2; push 0xdc; push 0x73; push 0x4f; ecx = [0x477994]; call sub_414b40;
        //                     ecx = eax; call sub_414e20; push eax; push [ebp-0x9c]; call sub_41a648
        const eax_n = G.data_477994.getConfig().getPlayerName();
        drawShadowedTextAligned(var_9c.get(), eax_n, 0x4f, 0x73, 0xdc, 2, 2);
        let esi: any = ro_i32(0x4778e4);                       // 0x41805a: mov esi, [0x4778e4]
        var_44 = 0;                                       // 0x418060..0x418062: xor ecx, ecx; mov [ebp-0x44], ecx
        const var_c = this.playerList;                     // 0x418067..0x41806d: lea ecx, [edi+0xfc]; mov [ebp-0xc], ecx
        ebx = var_c.getFirstOrNextItem(1);                       // 0x418065..0x418075: push 0x1; call sub_444a70; mov ebx, eax
        // 0x418077..0x418085: test ebx, ebx; je 0x4180ad; lea ecx, [edi+0x10]; call sub_419060; test eax, eax; jle 0x4180ad
        if (ebx !== 0 && (this.playerListScrollBar.getValue() | 0) > 0) {
          const var_34 = var_c;                           // 0x418087..0x41808a: ecx = [ebp-0xc]; mov [ebp-0x34], ecx
          do {
            var_44 = (var_44 + 1) | 0;                    // 0x41808d: inc dword [ebp-0x44]
            ebx = var_34.getFirstOrNextItem(0);                  // 0x418090..0x41809a: push 0x0; ecx = [ebp-0x34]; call sub_444a70; mov ebx, eax
            if (ebx === 0) break;                         // 0x41809c..0x41809e: test ebx, ebx; je 0x4180ad
            // 0x4180a0..0x4180ab: lea ecx, [edi+0x10]; call sub_419060; cmp eax, [ebp-0x44]; jg 0x41808d (signed)
          } while ((this.playerListScrollBar.getValue() | 0) > var_44);
        }
        // 0x4180ad..0x4180bc: test ebx, ebx; je 0x4180c2; ecx = [0x4778ec] + -0xe; cmp ecx, esi; jg 0x418253 (signed)
        if (ebx !== 0 && ((ro_i32(0x4778ec) + -0xe) | 0) > esi) {
          // 0x418253
          const var_2c = this.playerList;                  // 0x41825c..0x418262: lea ecx, [edi+0xfc]; mov [ebp-0x2c], ecx
          for (;;) {
            // 0x418265..0x418272: mov ecx, ebx; call sub_419080; ecx = [ebp-0x30]; cmp ax, word [ecx]; je 0x41841a
            if (lo16u(ebx.getPlayerId()) === lo16u(this.playerSlotId)) {
              // 0x41841a..0x418430: push 5; push 8; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf; call sub_46956c
              // (its 2 slots are popped by the add esp, 0x8 @0x41845a)
              sprintf(var_98, G.data_4a0cc0.getString(8, 5));
              // 0x418435..0x418455: push 2; push 2; push 0x5f; push 0x73; push 0x12b; push &buf; push [ebp-0x9c];
              //                     call sub_41a648
              drawShadowedTextAligned(var_9c.get(), var_98, 0x12b, 0x73, 0x5f, 2, 2);
              // 0x41845a: add esp, 0x8
            } else {
              let var_40: any;
              // 0x418278..0x418281: mov ecx, ebx; call sub_408e60; test eax, eax; je 0x41828c
              if (isPlayerSlotStatusNegative(ebx) !== 0) {
                var_40 = 1;                               // 0x418283: mov dword [ebp-0x40], 0x1
              } else {
                var_40 = 2;                               // 0x41828c: mov dword [ebp-0x40], 0x2
              }
              // 0x418293..0x41829d: mov ecx, ebx; call sub_4190a0; cmp byte [eax], 0x0; jne 0x4184a6
              if (cbyte(getPlayerEntryName(ebx), 0) !== 0) {
                // 0x4184a6..0x4184af: mov ecx, ebx; call sub_408e60; test eax, eax; je 0x4184dc
                if (isPlayerSlotStatusNegative(ebx) !== 0) {
                  // 0x4184b1..0x4184d4: mov ecx, ebx; call sub_4190a0; push eax; push 2; push 8; ecx = 0x4a0cc0;
                  //                     call sub_467000 (pops 2); push eax; push &buf; call sub_46956c; add esp, 0xc
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0x98] here (decision X8:
                  // unbounded sprintf of a packet string)
                  const eax_p = getPlayerEntryName(ebx);
                  sprintf(var_98, G.data_4a0cc0.getString(8, 2), eax_p);
                } else {
                  // 0x4184dc..0x4184f5: mov ecx, ebx; call sub_4190a0; push eax; push 0x47795b ("%s", _globals.md B.4);
                  //                     push &buf; call sub_46956c; add esp, 0xc
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0x98] here (decision X8)
                  sprintf(var_98, 0x47795b, getPlayerEntryName(ebx));
                }
                // 0x4184d7 / 0x4184f8: jmp 0x4182c1
              } else {
                // 0x4182a3..0x4182be: push 3; push 8; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
                //                     call sub_46956c; add esp, 0x8
                sprintf(var_98, G.data_4a0cc0.getString(8, 3));
              }
              // 0x4182c1..0x4182e1: push [ebp-0x40]; push 1; push 0xdc; push esi; push 0x4f; push &buf; push [ebp-0x9c];
              //                     call sub_41a648
              drawShadowedTextAligned(var_9c.get(), var_98, 0x4f, esi, 0xdc, 1, var_40);
              let var_3c: any = 0;                             // 0x4182e6: mov dword [ebp-0x3c], 0x0
              if (var_38 === 0) {                         // 0x4182ed..0x4182f1: cmp dword [ebp-0x38], 0x0; jne 0x418313
                // 0x4182f3..0x41830e: push 4; push 8; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
                //                     call sub_46956c; add esp, 0x8
                sprintf(var_98, G.data_4a0cc0.getString(8, 4));
              } else {
                // 0x418313..0x418320: mov ecx, ebx; call sub_419080; push eax; ecx = [ebp-0x38]; call [[ecx]+0x8]
                const eax_k = ebx.getPlayerId();
                var_3c = var_38.getPlayerPing(eax_k);   // 0x418323: mov [ebp-0x3c], eax
                // 0x418326..0x418338: push eax; push 0x477957 ("%ld"); push &buf; call sub_46956c; add esp, 0xc
                sprintf(var_98, 0x477957, var_3c);
              }
              if ((var_3c | 0) <= 0x3e8) {                // 0x41833b..0x418342: cmp dword [ebp-0x3c], 0x3e8; jg 0x41836a (signed)
                // 0x418344..0x418363: push 0; push 1; push 0x5f; push esi; push 0x12b; push &buf; push [ebp-0x9c];
                //                     call sub_41a648
                drawShadowedTextAligned(var_9c.get(), var_98, 0x12b, esi, 0x5f, 1, 0);
              } else if ((var_3c | 0) <= 0x5dc) {         // 0x41836a..0x418371: cmp dword [ebp-0x3c], 0x5dc; jg 0x418399 (signed)
                // 0x418373..0x418392: push 2; push 1; push 0x5f; push esi; push 0x12b; push &buf; push [ebp-0x9c];
                //                     call sub_41a648
                drawShadowedTextAligned(var_9c.get(), var_98, 0x12b, esi, 0x5f, 1, 2);
              } else {
                // 0x418399..0x4183b8: push 1; push 1; push 0x5f; push esi; push 0x12b; push &buf; push [ebp-0x9c];
                //                     call sub_41a648
                drawShadowedTextAligned(var_9c.get(), var_98, 0x12b, esi, 0x5f, 1, 1);
              }
              // 0x4183bd..0x4183c7: mov ecx, ebx; call sub_4190c0; cmp byte [eax], 0x0; je 0x418415
              if (cbyte(getPlayerEntryInfoText(ebx), 0) !== 0) {
                // 0x4183c9..0x4183dd: mov ecx, ebx; call sub_4190c0; push eax; push 0x47795b ("%s"); push &buf;
                //                     call sub_46956c (its 3 slots are popped by the add esp, 0xc @0x418412)
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0x98] here (decision X8)
                sprintf(var_98, 0x47795b, getPlayerEntryInfoText(ebx));
                // 0x4183e2..0x41840d: push 2; push 1; push ([0x4778d8] - [0x4778d0]); push esi; push [0x4778d0];
                //                     push &buf; push [ebp-0x9c]; call sub_41a648
                drawShadowedTextAligned(var_9c.get(), var_98, ro_i32(0x4778d0), esi, (ro_i32(0x4778d8) - ro_i32(0x4778d0)) | 0, 1, 2);
                // 0x418412: add esp, 0xc
              }
              esi = (esi + 0xf) | 0;                      // 0x418415: add esi, 0xf
              // 0x418418: jmp 0x41845d
            }
            // 0x41845d..0x418467: push 0x0; ecx = [ebp-0x2c]; call sub_444a70; mov ebx, eax
            ebx = var_2c.getFirstOrNextItem(0);
            if (ebx === 0) break;                         // 0x418469..0x41846b: test ebx, ebx; je 0x4180c2
            // 0x418471..0x41847c: ecx = [0x4778ec] + -0xe; cmp ecx, esi; jg 0x418265 (signed); jmp 0x4180c2
            if (!(((ro_i32(0x4778ec) + -0xe) | 0) > esi)) break;
          }
        }
        // 0x4180c2..0x4180d6: push [ebp-0x9c]; push [ebp-0xa0]; call [[ebp-0xa0]+0x68] (ReleaseDC; result unused)
        var_a0.releaseDC(var_9c.get());
        esi = ro_i32(0x4778e4);                           // 0x4180d9: mov esi, [0x4778e4]
        var_44 = 0;                                       // 0x4180df..0x4180e1: xor ecx, ecx; mov [ebp-0x44], ecx
        const var_8 = this.playerList;                     // 0x4180e6..0x4180ec: lea ecx, [edi+0xfc]; mov [ebp-0x8], ecx
        ebx = var_8.getFirstOrNextItem(1);                       // 0x4180e4..0x4180f4: push 0x1; call sub_444a70; mov ebx, eax
        // 0x4180f6..0x418104: test ebx, ebx; je 0x41812c; lea ecx, [edi+0x10]; call sub_419060; test eax, eax; jle 0x41812c
        if (ebx !== 0 && (this.playerListScrollBar.getValue() | 0) > 0) {
          const var_28 = var_8;                           // 0x418106..0x418109: ecx = [ebp-0x8]; mov [ebp-0x28], ecx
          do {
            var_44 = (var_44 + 1) | 0;                    // 0x41810c: inc dword [ebp-0x44]
            ebx = var_28.getFirstOrNextItem(0);                  // 0x41810f..0x418119: push 0x0; ecx = [ebp-0x28]; call sub_444a70; mov ebx, eax
            if (ebx === 0) break;                         // 0x41811b..0x41811d: test ebx, ebx; je 0x41812c
            // 0x41811f..0x41812a: lea ecx, [edi+0x10]; call sub_419060; cmp eax, [ebp-0x44]; jg 0x41810c (signed)
          } while ((this.playerListScrollBar.getValue() | 0) > var_44);
        }
        // 0x41812c..0x41813f: test ebx, ebx; je 0x4181f6; ecx = [0x4778ec] + -0xe; cmp ecx, esi; jle 0x4181f6 (signed)
        if (ebx !== 0 && ((ro_i32(0x4778ec) + -0xe) | 0) > esi) {
          const var_1c = this.playerList;                  // 0x418154..0x41815a: lea ecx, [edi+0xfc]; mov [ebp-0x1c], ecx
          do {
            // 0x41815d..0x41816a: mov ecx, ebx; call sub_419080; ecx = [ebp-0x24]; cmp ax, word [ecx]; je 0x4181d5
            if (lo16u(ebx.getPlayerId()) !== lo16u(this.playerSlotId)) {
              // 0x41816c..0x418176: mov ecx, ebx; call sub_4190e0; test ax, ax; je 0x4181d2
              if (lo16u(ebx.getReadyFlag()) !== 0) {
                var_b0.field_0x0 = ro_i32(0x4778b0);      // 0x418178..0x41817e: mov ecx, [0x4778b0]; mov [ebp-0xb0], ecx
                var_b0.field_0x4 = ro_i32(0x4778b4);      // 0x418184..0x41818a: mov ecx, [0x4778b4]; mov [ebp-0xac], ecx
                var_b0.field_0x8 = ro_i32(0x4778b8);      // 0x418190..0x418196: mov ecx, [0x4778b8]; mov [ebp-0xa8], ecx
                var_b0.field_0xc = ro_i32(0x4778bc);      // 0x41819c..0x4181a2: mov ecx, [0x4778bc]; mov [ebp-0xa4], ecx
                // 0x4181a8..0x4181cf: push 0x11; push &rect; ecx = [ebp-0x20]; push [ecx]; push esi;
                //                     push [0x4778c0]+0xc; push [ebp-0xa0]; call [[ebp-0xa0]+0x1c] (BltFast; result unused)
                var_a0.bltFast((ro_i32(0x4778c0) + 0xc) | 0, esi, this.buttonSurface, var_b0, 0x11);
              }
              esi = (esi + 0xf) | 0;                      // 0x4181d2: add esi, 0xf
            }
            // 0x4181d5..0x4181df: push 0x0; ecx = [ebp-0x1c]; call sub_444a70; mov ebx, eax
            ebx = var_1c.getFirstOrNextItem(0);
            if (ebx === 0) break;                         // 0x4181e1..0x4181e3: test ebx, ebx; je 0x4181f6
            // 0x4181e5..0x4181f0: ecx = [0x4778ec] + -0xe; cmp ecx, esi; jg 0x41815d (signed)
          } while (((ro_i32(0x4778ec) + -0xe) | 0) > esi);
        }
      }
      // 0x4181f6
      const var_4 = this.playerList;                       // 0x4181f8..0x4181fe: lea ecx, [edi+0xfc]; mov [ebp-0x4], ecx
      ebx = var_4.getFirstOrNextItem(1);                         // 0x4181f6..0x418206: push 0x1; call sub_444a70; mov ebx, eax
      if (ebx === 0) {                                    // 0x418208..0x41820a: test ebx, ebx; je 0x417d4a
        return 0;                                         // 0x417d4a: eax = ebx = 0
      }
      const esi_l = var_4;                                // 0x418219: mov esi, [ebp-0x4]
      for (;;) {
        // 0x41821c..0x418229: mov ecx, ebx; call sub_419080; ecx = [ebp-0x18]; cmp ax, word [ecx]; je 0x418243
        if (lo16u(ebx.getPlayerId()) !== lo16u(this.playerSlotId)) {
          // 0x41822b..0x418238: mov ecx, ebx; call sub_419080; push eax; ecx = [ebp-0x38]; call [[ecx]+0x8]
          const eax_k = ebx.getPlayerId();
          if (var_38.getPlayerPing(eax_k) === 0) {  // 0x41823b..0x41823d: test eax, eax; je 0x418487
            esi_l.deleteFirstItem();                            // 0x418487..0x418489: mov ecx, esi; call sub_4449f0
            ebx = esi_l.getFirstOrNextItem(1);                   // 0x41848e..0x418497: push 0x1; mov ecx, esi; call sub_444a70; mov ebx, eax
            if (ebx === 0) {                              // 0x418499..0x41849b: test ebx, ebx; je 0x417d4a
              return 0;                                   // 0x417d4a: eax = ebx = 0
            }
            continue;                                     // 0x4184a1: jmp 0x41821c
          }
        }
        // 0x418243..0x41824c: push 0x0; mov ecx, esi; call sub_444a70; mov ebx, eax; jmp 0x418499
        ebx = esi_l.getFirstOrNextItem(0);
        if (ebx === 0) {                                  // 0x418499..0x41849b: test ebx, ebx; je 0x417d4a
          return 0;                                       // 0x417d4a: eax = ebx = 0
        }
        // 0x4184a1: jmp 0x41821c
      }
    }

    // Port of sub_418500 — PseudoC-result/sub_418500.c; ghidra fcn.00418500.c; disasm 0x418500
    // Click. __thiscall: ecx = this (@0x418509), two stack slots s0 = x, s1 = y (each read as a word @0x41850b /
    // 0x41850f and zero-extended with movzx; compares against the int32 RECT table are signed jl/jg; ret 8).
    // Returns 0, or 1 after the "join" button (RECT 0x477890) was pressed.
    /** Click: focuses chat, scrolls, toggles flag +0x27c, or leaves (sends notice, returns 1). */
    handleMouseDown(x: any, y: any): any {
      const bx = lo16u(x);                               // 0x41850b: mov bx, word [ebp+0x8]
      const di = lo16u(y);                               // 0x41850f: mov di, word [ebp+0xc]
      const var_14 = G.data_477994.getPrimarySurface();           // 0x418513..0x41851e: ecx = [0x477994]; call sub_407800; mov [ebp-0x14], eax
      const var_10 = G.data_477994.getCommObject();           // 0x418521..0x41852c: ecx = [0x477994]; call sub_408e80; mov [ebp-0x10], eax
      // 0x41852f..0x41853d: movzx ecx, di; push ecx; movzx ecx, bx; push ecx; lea ecx, [esi+0xb0]; call sub_406928
      if (this.nameInput.containsPoint(bx, di) !== 0) {     // 0x418542..0x418544: test eax, eax; je 0x418599
        const edx = G.data_477994.getFocusedWidget();            // 0x418546..0x418551: ecx = [0x477994]; call sub_419020; mov edx, eax
        if (edx !== 0) {                                  // 0x418553..0x418555: test edx, edx; je 0x418560
          edx.setFocused(0);                             // 0x418557..0x41855b: push 0x0; mov ecx, edx; call sub_4072e0
        }
        const var_c = this.nameInput;                     // 0x418560..0x41856d: lea eax, [esi+0xb0]; mov [ebp-0xc], eax
        G.data_477994.setFocusedWidget(var_c);                 // 0x418566..0x418570: push eax; ecx = [0x477994]; call sub_4072c0
        var_c.setFocused(1);                             // 0x418575..0x41857a: push 0x1; ecx = [ebp-0xc]; call sub_4072e0
        G.data_477994.playSound(0, 0);                  // 0x41857f..0x418589: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 0;                                         // 0x41858e: xor eax, eax
      }
      // 0x418599..0x4185aa: movzx ecx, di; push ecx; movzx edx, bx; push edx; [ebp-0x8] = ecx; lea ecx, [esi+0x10];
      //                     [ebp-0x4] = edx; call sub_406f90
      const var_8 = di;
      const var_4 = bx;
      if (this.playerListScrollBar.handleMouseDown(var_4, var_8) !== 0) {   // 0x4185af..0x4185b1: test eax, eax; jne 0x418600
        return 0;                                         // 0x418600: xor eax, eax
      }
      const ecx = var_4;                                  // 0x4185b3: mov ecx, [ebp-0x4]
      // 0x4185b6..0x4185d7: cmp ecx, [0x477890]; jl; cmp ecx, [0x477898]; jg; edx = [ebp-0x8]; cmp edx, [0x477894]; jl;
      //                     cmp edx, [0x47789c]; jle 0x41860b (all signed)
      if (ecx >= ro_i32(0x477890) && ecx <= ro_i32(0x477898) && var_8 >= ro_i32(0x477894) && var_8 <= ro_i32(0x47789c)) {
        // 0x41860b
        G.data_477994.playSound(0, 0);                  // 0x41860b..0x418615: push 0; push 0; ecx = [0x477994]; call sub_41d670
        // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
        const var_24 = zeroInit({}, 'W32_RECT');          // stack-local SDK struct (§12d)
        var_24.field_0x0 = 0;                             // 0x41861a: mov dword [ebp-0x24], 0x0
        var_24.field_0x4 = 0x2a;                          // 0x418621: mov dword [ebp-0x20], 0x2a
        var_24.field_0x8 = 0xc8;                          // 0x418628: mov dword [ebp-0x1c], 0xc8
        var_24.field_0xc = 0x54;                          // 0x41862f: mov dword [ebp-0x18], 0x54
        // 0x418636..0x418653: push 0x11; push &rect; push [esi+0x4]; push [0x477894]; push [0x477890]; push [ebp-0x14];
        //                     call [[ebp-0x14]+0x1c] (BltFast; result unused)
        var_14.bltFast(ro_i32(0x477890), ro_i32(0x477894), this.buttonSurface, var_24, 0x11);
        if (var_10 !== 0) {                               // 0x418656..0x41865a: cmp dword [ebp-0x10], 0x0; je 0x4186fc
          // 0x418660..0x41866d: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          let ebx: any = crtOperatorNew(0x10c);
          zeroInit(ebx, 'CPacket');                       // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
          if (ebx !== 0) {                                // 0x41866f..0x418671: test ebx, ebx; je 0x41867c
            ebx = ebx.initPacket();                        // 0x418673..0x41867a: mov ecx, ebx; call sub_442b70; mov ebx, eax
          }
          if (ebx !== 0) {                                // 0x41867c..0x41867e: test ebx, ebx; je 0x4186fc
            const cx = lo16s(this.playerSlotId);             // 0x418680: mov cx, word [esi+0xf8] (signed 16-bit test below)
            if (cx > 0) {                                 // 0x418687..0x41868a: test cx, cx; jle 0x4186b8 (signed 16-bit)
              // 0x41868c: push ecx — leftover slot for sub_442d60 (s2). The upper 16 bits of ecx are whatever
              // sub_442b70 left there; sub_442d60 reads only `movsx eax, word [ebp+0x10]` (@0x442d77), so the low word
              // (+0xf8) is passed.
              // 0x41868d..0x418696: push 0x6; push 0x8; ecx = 0x4a0cc0; call sub_467000 (pops 2)
              const str = G.data_4a0cc0.getString(8, 6);
              // 0x41869b..0x4186b1: push eax; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414e20; push eax;
              //                     mov ecx, ebx; call sub_442d60 (pops 3: s0 = name, s1 = str, s2 = cx)
              const eax_n = G.data_477994.getConfig().getPlayerName();
              ebx.writeNoticeMessage(eax_n, str, cx);
            } else {
              // 0x4186b8..0x4186c3: push 0x0; push 0x7; push 0x8; ecx = 0x4a0cc0; call sub_467000 (pops 2)
              const str = G.data_4a0cc0.getString(8, 7);
              // 0x4186c8..0x4186de: push eax; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414e20; push eax;
              //                     mov ecx, ebx; call sub_442d60 (s0 = name, s1 = str, s2 = 0 pushed @0x4186b8)
              const eax_n = G.data_477994.getConfig().getPlayerName();
              ebx.writeNoticeMessage(eax_n, str, 0);
            }
            // 0x4186e3..0x4186ee: push ebx; ecx = [ebp-0x10]; call [[ecx]+0x28]; test eax, eax; jne 0x4186fc
            if (var_10.sendPacket(ebx) === 0) {
              if (ebx !== 0) {                            // 0x4186f0..0x4186f2: test ebx, ebx; je 0x4186fc
                ebx.destroy(1);                  // 0x4186f4..0x4186fa: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
              }
            }
          }
        }
        Sleep(0xfa);                                      // 0x4186fc..0x418701: push 0xfa; call [0x401f14] Sleep
        return 1;                                         // 0x418707: mov eax, 0x1
      }
      // 0x4185d9..0x4185fa: cmp ecx, [0x4778c0]; jl 0x418600; cmp ecx, [0x4778c8]; jg 0x418600; ecx = [ebp-0x8];
      //                     cmp ecx, [0x4778c4]; jl 0x418600; cmp ecx, [0x4778cc]; jle 0x418715 (all signed)
      if (ecx >= ro_i32(0x4778c0) && ecx <= ro_i32(0x4778c8) && var_8 >= ro_i32(0x4778c4) && var_8 <= ro_i32(0x4778cc)) {
        // 0x418715
        G.data_477994.playSound(0, 0);                  // 0x418715..0x41871f: push 0; push 0; ecx = [0x477994]; call sub_41d670
        // 0x418724..0x41872f: mov eax, 1; sub eax, dword [esi+0x27c]; mov word [esi+0x27c], ax
        // (X1: the dword read is a narrow use; only the low word of the result is stored)
        this.isReady = ((1 - this.isReady) << 16) >> 16;
        return 0;                                         // 0x418736: xor eax, eax
      }
      return 0;                                           // 0x418600: xor eax, eax
    }

    // Port of sub_418741 — PseudoC-result/sub_418741.c; ghidra fcn.00418741.c; disasm 0x418741
    // __thiscall: ecx = this (spilled @0x418745), s0 = x, s1 = y (words, movzx), ret 8. The `push eax` @0x418744 only
    // reserves the local. Forwards to the scroll widget with mode 1; returns its eax.
    /** Mouse release: forwards (x, y, released) to the scroll bar widget. */
    handleMouseUp(x: any, y: any): any {
      // 0x418748..0x41875a: push 0x1; movzx eax, word [ebp+0xc]; push eax; movzx eax, word [ebp+0x8]; push eax;
      //                     ecx = [ebp-0x4] + 0x10; call sub_406c00
      return this.playerListScrollBar.dragThumb(lo16u(x), lo16u(y), 1);
    }

    // Port of sub_418765 — PseudoC-result/sub_418765.c; ghidra fcn.00418765.c; disasm 0x418765
    // Mouse move. __thiscall: ecx = this (@0x41876b), s0 = x, s1 = y (words, movzx), ret 8. Sets the hovered button
    // (+0xc: 0 inside RECT 0x477890, else -1; plays sound 9 on entering), then forwards to the scroll widget with
    // mode 0 and returns its eax.
    /** Mouse move: tracks the hovered leave button (hover sound) and drags the scroll bar. */
    handleMouseMove(x: any, y: any): any {
      const di = lo16u(x);                               // 0x41876d: mov di, word [ebp+0x8]
      let ebx: any = -1;                                       // 0x418771: mov ebx, 0xffffffff
      const ecx = di;                                     // 0x418776: movzx ecx, di
      // 0x418779..0x41879b: cmp ecx, [0x477890]; jl; cmp ecx, [0x477898]; jg; movzx ecx, word [ebp+0xc];
      //                     cmp ecx, [0x477894]; jl; cmp ecx, [0x47789c]; jg 0x41879f (all signed)
      if (ecx >= ro_i32(0x477890) && ecx <= ro_i32(0x477898) && lo16u(y) >= ro_i32(0x477894) &&
          lo16u(y) <= ro_i32(0x47789c)) {
        ebx = 0;                                          // 0x41879d: xor ebx, ebx
      }
      // 0x41879f..0x4187a9: cmp ebx, -0x1; je 0x4187ba; ecx = [esi+0xc]; cmp ecx, ebx; je 0x4187ba
      if (ebx !== -1 && (this.hoveredButton | 0) !== ebx) {
        G.data_477994.playSound(9, 0);                  // 0x4187ab..0x4187b5: push 0; push 9; ecx = [0x477994]; call sub_41d670
      }
      this.hoveredButton = ebx;                                // 0x4187ba: mov [esi+0xc], ebx
      // 0x4187bd..0x4187cb: push 0; movzx ecx, word [ebp+0xc]; push ecx; movzx ecx, di; push ecx; lea ecx, [esi+0x10];
      //                     call sub_406c00
      return this.playerListScrollBar.dragThumb(di, lo16u(y), 0);
    }

    // Port of sub_4187d7 — PseudoC-result/sub_4187d7.c (fragmentary: only the 0x418853 case); ghidra fcn.004187d7.c;
    // disasm 0x4187d7
    // Network message handler. __thiscall: ecx = this (@0x4187e0), s0 = message (CPacket*), ret 4.
    // Dispatches on sub_443fd0(msg) through the jump table at 0x477960 (9 entries, index = type - 2; _globals.md B.2:
    // 418828 418853 41883c 418af8 4188b1 41883c 418af8 418af8 418a57). Except for types 4 and 7 (the message is
    // handed to the game list), the message is deleted through its virtual slot 0 at the end.
    /** Dispatches a host control packet (slot id, game info, player list, kick, abort); frees it. */
    handleNetworkPacket(packet: any): any {
      const var_c = G.data_477994.getCommObject();            // 0x4187e2..0x4187ed: ecx = [0x477994]; call sub_408e80; mov [ebp-0xc], eax
      const var_4 = G.data_477994.getMessageHistory();            // 0x4187f0..0x4187fb: ecx = [0x477994]; call sub_419100; mov [ebp-0x4], eax
      const edi = G.data_477994.getPeerList();              // 0x4187fe..0x418809: ecx = [0x477994]; call sub_419120; mov edi, eax
      let eax: any = packet.getControlMessageType();                           // 0x41880b..0x41880e: ecx = [ebp+0x8]; call sub_443fd0
      let ebx: any = (eax - 0x2) | 0;                          // 0x418813..0x418815: mov ebx, eax; sub ebx, 0x2
      let var_10: any = 0;                                     // [ebp-0x10]; written before every read (0x418903 / 0x418a84)
      // 0x418818..0x418821: cmp ebx, 0x8; ja 0x418af8 (unsigned); jmp [4*ebx + 0x477960]
      let target: any = 0x418af8;
      if (!ugt(ebx, 0x8)) {
        target = ro_u32(0x477960 + ebx * 4);              // jump table 0x477960 (_globals.md B.2)
      }
      switch (target) {
        case 0x418828: {                                  // type 2
          // 0x418828..0x418832: lea eax, [esi+0xf8]; push eax; ecx = [ebp+0x8]; call sub_4431c0 (writes a word to +0xf8)
          eax = parsePlayerIdMessage(packet, ref(this, 'field_0xf8'));
          break;                                          // 0x418837: jmp 0x418af8
        }
        case 0x41883c: {                                  // types 4 and 7
          // 0x41883c..0x418845: push [ebp+0x8]; lea ecx, [esi+0xfc]; call sub_444aa0
          return this.playerList.applyPlayerPacket(packet);          // 0x41884a..0x418850: ret 4 (the message is kept by the list)
        }
        case 0x418853: {                                  // type 3
          // [ebp-0x8] out-int; UNVERIFIED: stack-uninitialised in the original if sub_443ae4 does not write it
          const var_8 = localRef(0);
          // 0x418853..0x41887d: push &[ebp-0x8]; push &+0x290; push +0x174; push +0x110; push &+0x274; push &+0x278;
          //                     ecx = [ebp+0x8]; call sub_443ae4
          eax = parseGameSetupPacket(packet, ref(this, 'field_0x278'), ref(this, 'field_0x274'), this.mapName, this.gameDescription,
            ref(this, 'field_0x290'), var_8);
          if (var_8.get() !== 0) {                        // 0x418882..0x418886: cmp dword [ebp-0x8], 0x0; je 0x418894
            this.hostOptionFlag = 1;                          // 0x418888: mov dword [esi+0x294], 0x1
          } else {
            this.hostOptionFlag = 0;                          // 0x418894: mov dword [esi+0x294], 0x0
          }
          eax = 0;                                        // 0x41889e: xor eax, eax
          this.mapName[0x31] = 0;                      // 0x4188a0: mov byte [esi+0x141], al (+0x110 + 0x31)
          this.gameDescription[0xff] = 0;                      // 0x4188a6: mov byte [esi+0x273], al (+0x174 + 0xff)
          break;                                          // 0x4188ac: jmp 0x418af8
        }
        case 0x4188b1: {                                  // type 6
          // [ebp-0x14] out-word (sub_4438d6 writes `mov word [ecx], ax` @0x443934); upper bytes never compared
          const var_14 = localRef(0);
          // 0x4188b1..0x4188b8: lea ecx, [ebp-0x14]; push ecx; ecx = [ebp+0x8]; call sub_4438d6
          eax = parseKickPlayerMessage(packet, var_14);
          if (eax === 0) break;                           // 0x4188bd..0x4188bf: test eax, eax; je 0x418af8
          // 0x4188c5..0x4188d0: mov cx, word [esi+0xf8]; cmp cx, word [ebp-0x14]; jne 0x418af8
          if (lo16u(this.playerSlotId) !== lo16u(var_14.get())) break;
          // 0x4188d6..0x4188e3: push 0x6c4; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          ebx = crtOperatorNew(0x6c4);
          zeroInit(ebx, 'CInfoWindow');                   // decision X2: new memory is zero-filled (ctor sub_447a41)
          eax = ebx;
          if (ebx !== 0) {                                // 0x4188e5..0x4188e7: test ebx, ebx; je 0x418903
            // 0x4188e9..0x4188f4: push 0x1; push 0x8; push 0x8; ecx = 0x4a0cc0; call sub_467000 (pops 2)
            const str = G.data_4a0cc0.getString(8, 8);
            // 0x4188f9..0x418901: push eax; mov ecx, ebx; call sub_447a41 (s0 = str, s1 = 1 pushed @0x4188e9); mov ebx, eax
            ebx = ebx.initInfoWindow(str, 1);
            eax = ebx;
          }
          var_10 = ebx;                                   // 0x418903: mov [ebp-0x10], ebx
          if (ebx === 0) break;                           // 0x418906..0x418908: test ebx, ebx; je 0x418af8
          // 0x41890e..0x41891c: ecx = [0x477994]; call sub_407820; push eax; mov ecx, ebx; call sub_447c10
          eax = ebx.openInfoWindow(G.data_477994.getDirectDraw());
          if (eax === 0) {                                // 0x418921..0x418923: test eax, eax; je 0x418b10
            eax = cleanupInfoWindow_418b10(var_10, eax);
            break;
          }
          // 0x418929..0x41893c: push 0x9; push 0x8; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x0; mov ecx, ebx;
          //                     call sub_4481a5
          ebx.setBodyLine(0, G.data_4a0cc0.getString(8, 9));
          // 0x418941..0x418954: push 0xa; push 0x8; call sub_467000; push eax; push 0x2; mov ecx, ebx; call sub_4481a5
          ebx.setBodyLine(2, G.data_4a0cc0.getString(8, 0xa));
          // 0x418959..0x418962: push 0x2; push ebx; ecx = [0x477994]; call sub_41ea00
          eax = G.data_477994.replaceInfoWindow(ebx, 2);
          if (var_c !== 0) {                              // 0x418967..0x41896b: cmp dword [ebp-0xc], 0x0; je 0x418a0d
            // 0x418971..0x41897e: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
            ebx = crtOperatorNew(0x10c);
            zeroInit(ebx, 'CPacket');                     // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
            eax = ebx;
            if (ebx !== 0) {                              // 0x418980..0x418982: test ebx, ebx; je 0x41898d
              ebx = ebx.initPacket();                      // 0x418984..0x41898b: mov ecx, ebx; call sub_442b70; mov ebx, eax
              eax = ebx;
            }
            if (ebx !== 0) {                              // 0x41898d..0x41898f: test ebx, ebx; je 0x418a0d
              const cx = lo16s(this.playerSlotId);           // 0x418991: mov cx, word [esi+0xf8] (signed 16-bit test below)
              if (cx > 0) {                               // 0x418998..0x41899b: test cx, cx; jle 0x4189c9 (signed 16-bit)
                // 0x41899d: push ecx — leftover slot for sub_442d60 (s2). The upper 16 bits of ecx are whatever
                // sub_442b70 left there; sub_442d60 reads only `movsx eax, word [ebp+0x10]` (@0x442d77), so the low
                // word (+0xf8) is passed.
                // 0x41899e..0x4189a7: push 0xb; push 0x8; ecx = 0x4a0cc0; call sub_467000 (pops 2)
                const str = G.data_4a0cc0.getString(8, 0xb);
                // 0x4189ac..0x4189c2: push eax; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414e20; push eax;
                //                     mov ecx, ebx; call sub_442d60
                const eax_n = G.data_477994.getConfig().getPlayerName();
                eax = ebx.writeNoticeMessage(eax_n, str, cx);
              } else {
                // 0x4189c9..0x4189d4: push 0x0; push 0xc; push 0x8; ecx = 0x4a0cc0; call sub_467000 (pops 2)
                const str = G.data_4a0cc0.getString(8, 0xc);
                // 0x4189d9..0x4189ef: push eax; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414e20; push eax;
                //                     mov ecx, ebx; call sub_442d60 (s2 = 0 pushed @0x4189c9)
                const eax_n = G.data_477994.getConfig().getPlayerName();
                eax = ebx.writeNoticeMessage(eax_n, str, 0);
              }
              // 0x4189f4..0x4189ff: push ebx; ecx = [ebp-0xc]; call [[ecx]+0x28]; test eax, eax; jne 0x418a0d
              eax = var_c.sendPacket(ebx);
              if (eax === 0) {
                if (ebx !== 0) {                          // 0x418a01..0x418a03: test ebx, ebx; je 0x418a0d
                  eax = ebx.destroy(1);          // 0x418a05..0x418a0b: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
                }
              }
            }
          }
          // 0x418a0d..0x418a16: push 0x1; mov ecx, edi; call sub_43e305; mov ebx, eax
          ebx = edi.getFirstOrNextItem(1);
          eax = ebx;
          if (ebx !== 0) {                                // 0x418a18..0x418a1a: test ebx, ebx; je 0x418a41
            eax = ebx.isSessionChosen();                        // 0x418a1c..0x418a1e: mov ecx, ebx; call sub_419140
            if (eax === 0) {                              // 0x418a23..0x418a25: test eax, eax; jne 0x418a41
              do {
                ebx = edi.getFirstOrNextItem(0);                 // 0x418a27..0x418a30: push 0x0; mov ecx, edi; call sub_43e305; mov ebx, eax
                eax = ebx;
                if (ebx === 0) break;                     // 0x418a32..0x418a34: test ebx, ebx; je 0x418a41
                eax = ebx.isSessionChosen();                    // 0x418a36..0x418a38: mov ecx, ebx; call sub_419140
              } while (eax === 0);                        // 0x418a3d..0x418a3f: test eax, eax; je 0x418a27
            }
          }
          if (ebx === 0) break;                           // 0x418a41..0x418a43: test ebx, ebx; je 0x418af8
          eax = var_4.recordMessage(ebx);                   // 0x418a49..0x418a4d: push ebx; ecx = [ebp-0x4]; call sub_464213
          break;                                          // 0x418a52: jmp 0x418af8
        }
        case 0x418a57: {                                  // type 10
          // 0x418a57..0x418a64: push 0x6c4; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
          ebx = crtOperatorNew(0x6c4);
          zeroInit(ebx, 'CInfoWindow');                   // decision X2: new memory is zero-filled (ctor sub_447a41)
          eax = ebx;
          if (ebx !== 0) {                                // 0x418a66..0x418a68: test ebx, ebx; je 0x418a84
            // 0x418a6a..0x418a75: push 0x1; push 0xd; push 0x8; ecx = 0x4a0cc0; call sub_467000 (pops 2)
            const str = G.data_4a0cc0.getString(8, 0xd);
            // 0x418a7a..0x418a82: push eax; mov ecx, ebx; call sub_447a41 (s0 = str, s1 = 1 pushed @0x418a6a); mov ebx, eax
            ebx = ebx.initInfoWindow(str, 1);
            eax = ebx;
          }
          var_10 = ebx;                                   // 0x418a84: mov [ebp-0x10], ebx
          if (ebx === 0) break;                           // 0x418a87..0x418a89: test ebx, ebx; je 0x418af8
          // 0x418a8b..0x418a99: ecx = [0x477994]; call sub_407820; push eax; mov ecx, ebx; call sub_447c10
          eax = ebx.openInfoWindow(G.data_477994.getDirectDraw());
          if (eax === 0) {                                // 0x418a9e..0x418aa0: test eax, eax; je 0x418b10
            eax = cleanupInfoWindow_418b10(var_10, eax);
            break;
          }
          // 0x418aa2..0x418ab5: push 0xe; push 0x8; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x0; mov ecx, ebx;
          //                     call sub_4481a5
          ebx.setBodyLine(0, G.data_4a0cc0.getString(8, 0xe));
          // 0x418aba..0x418acd: push 0xf; push 0x8; call sub_467000; push eax; push 0x1; mov ecx, ebx; call sub_4481a5
          ebx.setBodyLine(1, G.data_4a0cc0.getString(8, 0xf));
          // 0x418ad2..0x418ae5: push 0x10; push 0x8; call sub_467000; push eax; push 0x3; mov ecx, ebx; call sub_4481a5
          ebx.setBodyLine(3, G.data_4a0cc0.getString(8, 0x10));
          // 0x418aea..0x418af3: push 0x2; push ebx; ecx = [0x477994]; call sub_41ea00
          eax = G.data_477994.replaceInfoWindow(ebx, 2);
          break;                                          // falls through to 0x418af8
        }
        default:                                          // 0x418af8 (types 5, 8, 9 and out-of-range): eax = type
          break;
      }
      // 0x418af8..0x418b05: cmp dword [ebp+0x8], 0x0; je 0x418b07; push 0x1; ecx = [ebp+0x8]; call [[ecx]] (deleting dtor)
      if (packet !== 0) {
        eax = packet.destroy(1);
      }
      return eax;                                         // 0x418b07..0x418b0d: ret 4 (eax = last value; no caller reads it)
    }

    // Port of sub_418b30 — PseudoC-result/sub_418b30.c; ghidra fcn.00418b30.c; disasm 0x418b30
    // Join-game poll step. __thiscall: ecx = this (@0x418b39 mov esi, ecx), plain `ret` (0x418d4a / 0x418f06).
    // Returns eax (the last value left in eax on each path; _abi.json returns "eax", the one caller 0x419ab7 ignores it).
    /** Polls joining: resends connect/join requests on timers, shows timeout info windows. */
    updateJoinHandshake(): any {
      let esi: any = this;                                       // 0x418b39: mov esi, ecx
      let eax: any;
      let ebx: any;
      let edi: any;
      const var_c = G.data_477994.getCommObject();              // 0x418b3b..0x418b46: ecx = [0x477994]; call sub_408e80; mov [ebp-0xc], eax
      const var_8 = G.data_477994.getConfig();              // 0x418b49..0x418b54: ecx = [0x477994]; call sub_414b40; mov [ebp-0x8], eax
      const var_4 = G.data_477994.getListCommunication();              // 0x418b57..0x418b62: ecx = [0x477994]; call sub_419160; mov [ebp-0x4], eax
      eax = G.data_477994.getPeerList();                      // 0x418b65..0x418b6b: ecx = [0x477994]; call sub_419120
      edi = eax;                                            // 0x418b70: mov edi, eax
      if (var_c === 0) {                                    // 0x418b72..0x418b76: cmp dword [ebp-0xc], 0; jne 0x418c52
        if (esi.field_0x284 > 0x5) {                        // 0x418b7c..0x418b83: cmp dword [esi+0x284], 5; jg 0x418d4b (signed)
          // ---- 0x418d4b ----
          eax = G.data_477994.hasInfoWindow();                  // 0x418d4b..0x418d51: ecx = [0x477994]; call sub_414e70
          if (eax !== 0) {                                  // 0x418d56..0x418d58: test eax, eax; jne 0x418d44
            return eax;                                     // 0x418d44..0x418d4a
          }
          eax = crtOperatorNew(0x6c4);                          // 0x418d5a..0x418d64: push 0x6c4; call operator new; add esp, 4
          zeroInit(eax, 'CInfoWindow');                     // decision X2: new memory is zero-filled
          ebx = eax;                                        // 0x418d67: mov ebx, eax
          if (ebx) {                                        // 0x418d69..0x418d6b: test ebx, ebx; je 0x418d87
            // 0x418d6d: push 1 — left on the stack by sub_467000 (callee pops 2 slots), becomes s1 of sub_447a41 (§7a stack sharing)
            // 0x418d6f..0x418d78: push 0x11; push 8; mov ecx, 0x4a0cc0; call sub_467000
            eax = G.data_4a0cc0.getString(8, 0x11);
            // 0x418d7d..0x418d80: push eax; mov ecx, ebx; call sub_447a41 (CInfoWindow ctor)
            eax = ebx.initInfoWindow(eax, 1);
            ebx = eax;                                      // 0x418d85: mov ebx, eax
          }
          esi = ebx;                                        // 0x418d87: mov esi, ebx (this is no longer kept)
          if (ebx === 0) {                                  // 0x418d89..0x418d8b: test ebx, ebx; je 0x418d44
            return eax;                                     // 0x418d44..0x418d4a
          }
          eax = G.data_477994.getDirectDraw();                  // 0x418d8d..0x418d93: ecx = [0x477994]; call sub_407820
          eax = ebx.openInfoWindow(eax);                       // 0x418d98..0x418d9b: push eax; mov ecx, ebx; call sub_447c10
          if (eax === 0) {                                  // 0x418da0..0x418da2: test eax, eax; je 0x418eec
            return cleanupInfoWindow_418eec(esi, eax);
          }
          eax = G.data_4a0cc0.getString(8, 0x12);         // 0x418da8..0x418db1: push 0x12; push 8; mov ecx, 0x4a0cc0; call sub_467000
          eax = ebx.setBodyLine(0, eax);                    // 0x418db6..0x418dbb: push eax; push 0; mov ecx, ebx; call sub_4481a5
          eax = G.data_4a0cc0.getString(8, 0x13);         // 0x418dc0..0x418dc9: push 0x13; push 8; mov ecx, 0x4a0cc0; call sub_467000
          eax = ebx.setBodyLine(1, eax);                    // 0x418dce..0x418dd3: push eax; push 1; mov ecx, ebx; call sub_4481a5
          eax = G.data_4a0cc0.getString(8, 0x14);         // 0x418dd8..0x418de1: push 0x14; push 8; mov ecx, 0x4a0cc0; call sub_467000
          eax = ebx.setBodyLine(3, eax);                    // 0x418de6..0x418deb: push eax; push 3; mov ecx, ebx; call sub_4481a5
          eax = G.data_477994.replaceInfoWindow(ebx, 2);          // 0x418df0..0x418df9: push 2; push ebx; ecx = [0x477994]; call sub_41ea00
          return eax;                                       // 0x418dfe: jmp 0x418d44
        }
        eax = readTickCount();                                 // 0x418b89: call sub_408b87
        let ecx: any = (esi.field_0x280 + 0x1388) | 0;           // 0x418b8e..0x418b94: mov ecx, [esi+0x280]; add ecx, 0x1388
        if ((eax | 0) <= ecx) {                             // 0x418b9a..0x418b9c: cmp eax, ecx; jle 0x418d44 (signed)
          return eax;                                       // 0x418d44..0x418d4a
        }
        eax = readTickCount();                                 // 0x418ba2: call sub_408b87
        esi.field_0x280 = eax >>> 0;                        // 0x418ba7: mov [esi+0x280], eax
        if (var_4 === 0) {                                  // 0x418bad..0x418bb1: cmp dword [ebp-0x4], 0; je 0x418d44
          return eax;                                       // 0x418d44..0x418d4a
        }
        eax = edi.getFirstOrNextItem(1);                           // 0x418bb7..0x418bbb: push 1; mov ecx, edi; call sub_43e305
        ebx = eax;                                          // 0x418bc0: mov ebx, eax
        if (ebx !== 0) {                                    // 0x418bc2..0x418bc4: test ebx, ebx; je 0x418beb
          eax = ebx.isSessionChosen();                            // 0x418bc6..0x418bc8: mov ecx, ebx; call sub_419140
          if (eax === 0) {                                  // 0x418bcd..0x418bcf: test eax, eax; jne 0x418beb
            for (;;) {
              eax = edi.getFirstOrNextItem(0);                     // 0x418bd1..0x418bd5: push 0; mov ecx, edi; call sub_43e305
              ebx = eax;                                    // 0x418bda: mov ebx, eax
              if (ebx === 0) {                              // 0x418bdc..0x418bde: test ebx, ebx; je 0x418beb
                break;
              }
              eax = ebx.isSessionChosen();                        // 0x418be0..0x418be2: mov ecx, ebx; call sub_419140
              if (eax !== 0) {                              // 0x418be7..0x418be9: test eax, eax; je 0x418bd1
                break;
              }
            }
          }
        }
        // ---- 0x418beb ----
        if (ebx === 0) {                                    // 0x418beb..0x418bed: test ebx, ebx; je 0x418d44
          return eax;                                       // 0x418d44..0x418d4a
        }
        eax = crtOperatorNew(0x11c);                            // 0x418bf3..0x418bfd: push 0x11c; call operator new; add esp, 4
        zeroInit(eax, 'CBuffer256');                        // decision X2: new memory is zero-filled
        edi = eax;                                          // 0x418c00: mov edi, eax
        if (edi) {                                          // 0x418c02..0x418c04: test edi, edi; je 0x418c0f
          eax = edi.initBuffer256();                            // 0x418c06..0x418c08: mov ecx, edi; call sub_43e618 (CBuffer256 ctor)
          edi = eax;                                        // 0x418c0d: mov edi, eax
        }
        if (edi === 0) {                                    // 0x418c0f..0x418c11: test edi, edi; je 0x418d44
          return eax;                                       // 0x418d44..0x418d4a
        }
        const eax_4 = var_4.getClientId();                    // 0x418c17..0x418c1a: mov ecx, [ebp-0x4]; call sub_419180 (pushed @0x418c1f)
        eax = getGameRecordId(ebx);                              // 0x418c20..0x418c22: mov ecx, ebx; call sub_4191a0 (pushed @0x418c27)
        edi.buildMsg01(eax, eax_4);                        // 0x418c28..0x418c2a: mov ecx, edi; call sub_43edc7
        // eax not set by sub_43edc7 (_abi.json returns "none"): eax still holds the sub_4191a0 result
        eax = getGameRecordAddress(ebx);                              // 0x418c2f..0x418c31: mov ecx, ebx; call sub_4191c0
        eax = edi.setPeerAddress(eax);                         // 0x418c36..0x418c39: push eax; mov ecx, edi; call sub_4191e0
        eax = var_4.queueOutgoingMessage(edi);                       // 0x418c3e..0x418c42: push edi; mov ecx, [ebp-0x4]; call sub_4420a5
        esi.field_0x284 = (esi.field_0x284 + 1) | 0;        // 0x418c47: inc dword [esi+0x284]
        return eax;                                         // 0x418c4d: jmp 0x418d44
      }
      // ---- 0x418c52 ----
      eax = G.data_477994.hasInfoWindow();                      // 0x418c52..0x418c58: ecx = [0x477994]; call sub_414e70
      if (eax !== 0) {                                      // 0x418c5d..0x418c5f: test eax, eax; jne 0x418d44
        return eax;                                         // 0x418d44..0x418d4a
      }
      eax = readTickCount();                                   // 0x418c65: call sub_408b87
      let ecx: any = (esi.field_0x280 + 0x3e8) | 0;              // 0x418c6a..0x418c70: mov ecx, [esi+0x280]; add ecx, 0x3e8
      if ((eax | 0) <= ecx) {                               // 0x418c76..0x418c78: cmp eax, ecx; jle 0x418d44 (signed)
        return eax;                                         // 0x418d44..0x418d4a
      }
      eax = readTickCount();                                   // 0x418c7e: call sub_408b87
      esi.field_0x280 = eax >>> 0;                          // 0x418c83: mov [esi+0x280], eax
      eax = crtOperatorNew(0x10c);                              // 0x418c89..0x418c93: push 0x10c; call operator new; add esp, 4
      zeroInit(eax, 'CPacket');                             // decision X2: new memory is zero-filled
      ebx = eax;                                            // 0x418c96: mov ebx, eax
      if (ebx) {                                            // 0x418c98..0x418c9a: test ebx, ebx; je 0x418ca5
        eax = ebx.initPacket();                              // 0x418c9c..0x418c9e: mov ecx, ebx; call sub_442b70 (CPacket ctor)
        ebx = eax;                                          // 0x418ca3: mov ebx, eax
      }
      if (ebx === 0) {                                      // 0x418ca5..0x418ca7: test ebx, ebx; je 0x418d44
        return eax;                                         // 0x418d44..0x418d4a
      }
      if (esi.field_0xf8 >= 1) {                            // 0x418cad..0x418cb5: cmp word [esi+0xf8], 1; jge 0x418ce5 (signed 16-bit)
        // ---- 0x418ce5 ----
        const eax_9 = var_4.getClientId();                    // 0x418ce5..0x418ce8: mov ecx, [ebp-0x4]; call sub_419180 (pushed @0x418ced, s5)
        // 0x418cee: push dword [esi+0x27c] (s4) — callee reads movsx word [ebp+0x18] @0x442d1b (X1: narrow read)
        const var_27c = esi.field_0x27c;
        const eax_10 = esi.field_0xb0.getText();          // 0x418cf4..0x418cfa: lea ecx, [esi+0xb0]; call sub_414e00 (pushed @0x418cff, s3)
        // 0x418d00: push 0 (s2)
        const eax_11 = var_8.getPlayerName();                   // 0x418d02..0x418d05: mov ecx, [ebp-0x8]; call sub_414e20 (pushed @0x418d0a, s1)
        // 0x418d0b: push dword [esi+0xf8] (s0) — callee reads movsx word [ebp+8] @0x442d20 (X1: narrow read)
        eax = ebx.writePlayerInfoMessage(esi.field_0xf8, eax_11, 0, eax_10, var_27c, eax_9); // 0x418d11..0x418d13: mov ecx, ebx; call sub_442ce0
        eax = var_c.sendPacket(ebx);               // 0x418d18..0x418d1e: push ebx; mov ecx, [ebp-0xc]; mov edx, [ecx]; call [edx+0x28]
        if (eax === 0) {                                    // 0x418d21..0x418d23: test eax, eax; jne 0x418d31
          if (ebx !== 0) {                                  // 0x418d25..0x418d27: test ebx, ebx; je 0x418d31
            eax = ebx.destroy(1);                  // 0x418d29..0x418d2f: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx] (deleting dtor)
          }
        }
        // ---- 0x418d31 ----
        if (esi.field_0x10c > 0xf) {                        // 0x418d31..0x418d38: cmp dword [esi+0x10c], 0xf; jg 0x418ed2 (signed)
          eax = pruneStalePlayerItems(esi.field_0xfc);                 // 0x418ed2..0x418ed8: lea ecx, [esi+0xfc]; call sub_444c75
          esi.field_0x10c = 0;                              // 0x418edd: mov dword [esi+0x10c], 0
          return eax;                                       // 0x418ee7: jmp 0x418d44
        }
        esi.field_0x10c = (esi.field_0x10c + 1) | 0;        // 0x418d3e: inc dword [esi+0x10c]
        return eax;                                         // 0x418d44..0x418d4a
      }
      if (esi.field_0x284 > 0x19) {                         // 0x418cb7..0x418cbe: cmp dword [esi+0x284], 0x19; jg 0x418e03 (signed)
        // ---- 0x418e03 ----
        eax = G.data_477994.hasInfoWindow();                    // 0x418e03..0x418e09: ecx = [0x477994]; call sub_414e70
        if (eax !== 0) {                                    // 0x418e0e..0x418e10: test eax, eax; jne 0x418d44
          return eax;                                       // 0x418d44..0x418d4a
        }
        eax = crtOperatorNew(0x6c4);                            // 0x418e16..0x418e20: push 0x6c4; call operator new; add esp, 4
        zeroInit(eax, 'CInfoWindow');                       // decision X2: new memory is zero-filled
        ebx = eax;                                          // 0x418e23: mov ebx, eax
        if (ebx) {                                          // 0x418e25..0x418e27: test ebx, ebx; je 0x418e43
          // 0x418e29: push 1 — left on the stack by sub_467000 (callee pops 2 slots), becomes s1 of sub_447a41 (§7a stack sharing)
          // 0x418e2b..0x418e34: push 0x15; push 8; mov ecx, 0x4a0cc0; call sub_467000
          eax = G.data_4a0cc0.getString(8, 0x15);
          // 0x418e39..0x418e3c: push eax; mov ecx, ebx; call sub_447a41 (CInfoWindow ctor)
          eax = ebx.initInfoWindow(eax, 1);
          ebx = eax;                                        // 0x418e41: mov ebx, eax
        }
        esi = ebx;                                          // 0x418e43: mov esi, ebx (this is no longer kept)
        if (ebx === 0) {                                    // 0x418e45..0x418e47: test ebx, ebx; je 0x418d44
          return eax;                                       // 0x418d44..0x418d4a
        }
        eax = G.data_477994.getDirectDraw();                    // 0x418e4d..0x418e53: ecx = [0x477994]; call sub_407820
        eax = ebx.openInfoWindow(eax);                         // 0x418e58..0x418e5b: push eax; mov ecx, ebx; call sub_447c10
        if (eax === 0) {                                    // 0x418e60..0x418e62: test eax, eax; je 0x418eec
          return cleanupInfoWindow_418eec(esi, eax);
        }
        eax = G.data_4a0cc0.getString(8, 0x16);           // 0x418e68..0x418e71: push 0x16; push 8; mov ecx, 0x4a0cc0; call sub_467000
        eax = ebx.setBodyLine(0, eax);                      // 0x418e76..0x418e7b: push eax; push 0; mov ecx, ebx; call sub_4481a5
        eax = G.data_4a0cc0.getString(8, 0x17);           // 0x418e80..0x418e89: push 0x17; push 8; mov ecx, 0x4a0cc0; call sub_467000
        eax = ebx.setBodyLine(2, eax);                      // 0x418e8e..0x418e93: push eax; push 2; mov ecx, ebx; call sub_4481a5
        eax = G.data_477994.replaceInfoWindow(ebx, 2);            // 0x418e98..0x418ea1: push 2; push ebx; ecx = [0x477994]; call sub_41ea00
        return eax;                                         // 0x418ea6: jmp 0x418d44
      }
      esi.field_0x284 = (esi.field_0x284 + 1) | 0;          // 0x418cc4: inc dword [esi+0x284]
      if (esi.field_0x298 === 0) {                          // 0x418cca..0x418cd1: cmp dword [esi+0x298], 0; je 0x418eab
        // ---- 0x418eab ----
        eax = ebx.writeJoinRequestMessage();                              // 0x418eab..0x418ead: mov ecx, ebx; call sub_443068
        eax = var_c.sendPacket(ebx);               // 0x418eb2..0x418eb8: push ebx; mov ecx, [ebp-0xc]; mov edx, [ecx]; call [edx+0x28]
        if (eax !== 0) {                                    // 0x418ebb..0x418ebd: test eax, eax; je 0x418cd7
          esi.field_0x298 = 1;                              // 0x418ec3: mov dword [esi+0x298], 1
          return eax;                                       // 0x418ecd: jmp 0x418d44
        }
      }
      // ---- 0x418cd7 ----
      if (ebx === 0) {                                      // 0x418cd7..0x418cd9: test ebx, ebx; je 0x418d44
        return eax;                                         // 0x418d44..0x418d4a
      }
      eax = ebx.destroy(1);                        // 0x418cdb..0x418ce1: push 1; mov ecx, ebx; mov eax, [ebx]; call [eax] (deleting dtor)
      return eax;                                           // 0x418ce3: jmp 0x418d44
    }

    // Port of sub_418f07 — PseudoC-result/sub_418f07.c; ghidra fcn.00418f07.c; disasm 0x418f07
    // Restore surfaces. __thiscall: ecx = this (@0x418f0c mov ebx, ecx), plain `ret` (0x418f37). No NULL checks on the surfaces.
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps when both succeed. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                              // 0x418f0e: mov ecx, [ebx]
      // 0x418f10..0x418f13: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore, slot 27)
      let esi: any = ecx.restore();                      // 0x418f16: mov esi, eax
      if (esi === 0) {                                      // 0x418f18..0x418f1a: test esi, esi; jne 0x418f32
        ecx = this.buttonSurface;                                // 0x418f1c: mov ecx, [ebx+0x4]
        esi = ecx.restore();                        // 0x418f1f..0x418f25: push ecx; mov ecx, [ecx]; call [ecx+0x6c]; mov esi, eax
        if (esi === 0) {                                    // 0x418f27..0x418f29: test esi, esi; jne 0x418f32
          this.loadScreenSurfaces();                                  // 0x418f2b..0x418f2d: mov ecx, ebx; call sub_417b13
        }
      }
      return esi;                                           // 0x418f32: mov eax, esi
    }

    // Port of sub_41f160 — PseudoC-result/sub_41f160.c; ghidra fcn.0041f160.c; disasm 0x41f160
    // __thiscall: ecx = this (@0x41f164), plain `ret` (0x41f172). Returns &this->+0xfc (embedded CObjList444920,
    // §4: the nested wrapper object; its CList is field_0x0, decision X5).
    /** Returns the embedded player list object (+0xfc). */
    getPlayerSlotList(): any {
      return this.playerList;                              // 0x41f167..0x41f16a: mov eax, [ebp-0x4]; add eax, 0xfc
    }

    // Port of sub_417ac0 — PseudoC-result/sub_417ac0.c; ghidra fcn.00417ac0.c; disasm 0x417ac0
    // __thiscall: ecx = this (spilled @0x417ac4), one stack slot s0 (ret 4 @0x417ae3), never read.
    // The `push eax` @0x417ac3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Touches the primary surface and loads screen surfaces; returns 1 on success, else 0. */
    prepareSurfaces(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x417ac7..0x417acd: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadScreenSurfaces();                      // 0x417ad2..0x417ad5: ecx = [ebp-0x4]; call sub_417b13
      // 0x417ada..0x417adf: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }
}

// Helper (not an original function): the shared tail at 0x418b10 of sub_4187d7, reached from 0x418923 and 0x418aa0
// when sub_447c10 failed. Returns the eax value the original carries to 0x418af8.
function cleanupInfoWindow_418b10(var_10: any, eax: any) {
  if (var_10 === 0) {                                 // 0x418b10..0x418b14: cmp dword [ebp-0x10], 0x0; je 0x418af8
    return eax;                                       // eax = sub_447c10 result (0)
  }
  var_10.releaseSurface();                                 // 0x418b16..0x418b19: ecx = [ebp-0x10]; call sub_447bf4
  crtOperatorDelete(var_10);                                 // 0x418b1e..0x418b21: push [ebp-0x10]; call sub_46af0c (operator delete)
  // 0x418b26: add esp, 0x4; jmp 0x418af8
  // UNVERIFIED: the original carries operator delete's eax (p - 4, crt.js sub_46af0c note) to 0x418af8; the port
  // returns 0 here. No caller reads sub_4187d7's result.
  return 0;
}

// Helper (not an original function): the shared tail at 0x418eec of sub_418b30, reached from 0x418da2 and 0x418e62
// when sub_447c10 failed. esi = the CInfoWindow, eax = the sub_447c10 result (0).
function cleanupInfoWindow_418eec(esi: any, eax: any) {
  if (esi) {                                            // 0x418eec..0x418eee: test esi, esi; je 0x418f00
    eax = esi.releaseSurface();                              // 0x418ef0..0x418ef2: mov ecx, esi; call sub_447bf4
    crtOperatorDelete(esi);                                    // 0x418ef7..0x418efd: push esi; call operator delete; add esp, 4
    // UNVERIFIED: the original returns operator delete's eax (p - 4, crt.js sub_46af0c note), which cannot be
    // represented; the port returns 0 here. The only caller (0x419ab7) ignores sub_418b30's result.
    return 0;                                           // 0x418f00..0x418f06
  }
  return eax;                                           // 0x418f00..0x418f06
}

