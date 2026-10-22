// free_45dff0.js — free functions (no owning class per _owners_final.json), batch B_45dff0.
// Strict port of: sub_45dff0, sub_45e0b0, sub_45e0d0, sub_45e240, sub_45e326, sub_45e340, sub_45e733, sub_45e870,
// sub_45e894, sub_45e906, sub_45eab1, sub_45ec08, sub_45ec60, sub_45ee60, sub_45f0b6, sub_45f0e3, sub_45f1e3,
// sub_45f400, sub_45f416.
//
// Representations used in this file (_conventions.md §4, §11 X2/X4/X5, §12):
//  - sub_45dff0..sub_45ec60 (except sub_45ee60) are methods of an unnamed "chat" screen object (bitmaps
//    "Pics\ChatDisp.bmp" / "Pics\ChatDiBu.bmp", strings 0x48e409/0x48e41b). It has NO entry in _layouts.json, and its
//    methods have no direct call site and no dword reference in the image (searched for every address of this batch);
//    _abi.json takes ecx as `this` by decision Q10. Its ctor sub_45dd50 / dtor sub_45df10 are in free_457d79.js.
//    The offsets used here mirror CStartNetScreen (ctor sub_45dd50 calls the same member ctors as sub_433db0):
//      +0x0 / +0x4  IDirectDrawSurface* (ChatDisp / ChatDiBu), +0x8 IDirectDrawPalette*, +0xc int32 hover state,
//      +0x10  embedded CTextWidget2 (sub_418f40/sub_419060/sub_418f60/sub_407228/sub_406c00/sub_406f90, vtable slot 0),
//      +0xb0  embedded CTextWidget (sub_414e00/sub_406960/sub_406928/sub_4072e0, vtable slot 0),
//      +0xf8  int16 (movsx / `cmp word ..., 0; jns`), +0xfc / +0x104 int32 counters,
//      +0x108 embedded CList (sub_45f730 init @0x45dd72; sub_45f860/sub_45f8f4/sub_45f935/sub_45f790),
//      +0x118 embedded SOCKADDR_IN (decision X4; passed by address to sub_4191e0),
//      +0x128 embedded CList (sub_45fab8 init @0x45dd7d; sub_436cf0/sub_45fbb5/sub_45fbe2/sub_45fc61),
//      +0x138 int32 sequence counter, +0x13c embedded CList (sub_45f400 init @0x45dd88; sub_45f460/sub_45f540/
//      sub_436c90/sub_45f4d0). Embedded members are nested objects: `lea ecx, [this+0xNN]` → this.field_0xNN.
//  - sub_45ee60: ecx = CRefItem_48e48c (only call 0x45f13f in sub_45f0f8); +0xbc is its SOCKADDR_IN (X4):
//    +0xbe = field_0xbc.field_0x2 (sin_port), +0xc0 = field_0xbc.field_0x4 (sin_addr).
//  - sub_45f0b6 / sub_45f0e3: ecx = CAppSub10810 (every call site loads [CStartNetScreen+0xe4]); its CList is
//    field_0x0 (decision X5, as in CAppSub10810.js).
//  - sub_45f400 / sub_45f416: ecx = a CList itself (callers pass &CStartNetScreen+0x2bc / &chat+0x13c, both CList
//    members per _layouts.json CStartNetScreen 0x2bc).
//  - WSOCK32 / GDI / KERNEL32 imports are called by their import names (crt-library.md import table): thunk
//    0x472c68 = #52 gethostbyname, 0x472c50 = #10 inet_addr, 0x472c6e = #9 htons; 0x401f50 CreatePalette,
//    0x401f54 GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep.
//  - DirectDraw COM calls: IDirectDrawSurface +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore,
//    +0x7c SetPalette; IDirectDrawPalette +0x10 GetEntries.
//  - Read-only image data (_globals.json "mutable": false) is read with ro_i32: 0x48e3a8..0x48e3b4 (table, stride 16)
//    and 0x48e3b8..0x48e3d4 (layout coordinates).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, i16, localRef } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CBuffer256, CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, sprintf } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog, countLobbyPlayers, countPendingPackets, getPlayerInfoText, getWrappedLineCount, getWrappedLineText } from "./free_433b20.js";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, hasChatMessageId, iterateChatLines, iteratePlayerList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets, sumChatLineCounts } from "./free_45f460.js";
// </imports>

// Original: sub_45dff0 at 0x45dff0
// Send the text of the +0xb0 edit widget as a chat message, then clear the widget. ecx = this, plain `ret`.
// Returns sub_406960's eax.
/** Queues the chat edit-box text as a chat message to all players, then clears the edit box. */
export function sendChatInputMessage(chatScreen) {
  const esi = chatScreen;                                    // 0x45dff9: mov esi, ecx
  const edi = esi.field_0xb0.getText();             // 0x45dffb..0x45e006: lea ecx, [esi+0xb0]; call sub_414e00; mov edi, eax
  const var_8 = G.data_477994.getConfig();            // 0x45e008..0x45e013: ecx = [0x477994]; call sub_414b40; mov [ebp-0x8], eax
  G.data_477994.getListCommunication();                          // 0x45e016..0x45e01c: ecx = [0x477994]; call sub_419160 (result unused)
  if (cbyte(edi, 0) !== 0) {                          // 0x45e021..0x45e024: cmp byte [edi], 0x0; je 0x45e092
    // 0x45e026..0x45e033: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
    let ebx = new CBuffer256().initBuffer256(); // 0x45e039..0x45e040: ecx = ebx; call sub_43e618; mov ebx, eax
    if (ebx !== 0) {                                  // 0x45e042..0x45e044: test ebx, ebx; je 0x45e092
      const var_4 = nextChatSequenceNumber(esi);                  // 0x45e046..0x45e04d: ecx = esi; call sub_45e0b0; mov [ebp-0x4], eax
      // 0x45e050: push edi — sub_41eeb0 and sub_414e20 read no stack slot, so this push and the push of sub_41eeb0's
      // result (0x45e059) stay on the stack and become the 5th / 4th stack arguments of sub_43eae0 (stack-sharing,
      // §7a; _abi.md §8 row sub_45dff0 0x45e070).
      const r_eeb0 = var_8.getLocationName();               // 0x45e051..0x45e054: ecx = [ebp-0x8]; call sub_41eeb0
      const r_4e20 = var_8.getPlayerName();               // 0x45e059..0x45e05d: push eax; ecx = [ebp-0x8]; call sub_414e20
      // 0x45e062..0x45e070: push eax; movsx ecx, word [esi+0xf8]; push ecx; push [ebp-0x4]; ecx = ebx; call sub_43eae0
      ebx.buildMsg3fPlayerInfo(var_4, i16(esi.field_0xf8), r_4e20, r_eeb0, edi);
      ebx.setPeerAddress(esi.field_0x118);               // 0x45e075..0x45e07e: lea ecx, [esi+0x118]; push ecx; ecx = ebx; call sub_4191e0
      // 0x45e083..0x45e08d: push [ebp-0x4]; push ebx; lea ecx, [esi+0x13c]; call sub_45f460
      addPendingPacket(esi.field_0x13c, ebx, var_4);
    }
  }
  // 0x45e092..0x45e09d: push 0x48e408 (empty string, _globals.md 0x48e408); lea ecx, [esi+0xb0]; call sub_406960
  return esi.field_0xb0.setText(0x48e408);        // 0x45e0a8: ret
}

// Original: sub_45e0b0 at 0x45e0b0
// Post-increment of the int32 sequence counter at +0x138. __thiscall (ecx = this), plain `ret`.
/** Returns the chat screen's message sequence counter and post-increments it. */
export function nextChatSequenceNumber(chatScreen) {
  const eax = chatScreen;                                    // 0x45e0b4..0x45e0b7: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]
  const edx = eax.field_0x138;                        // 0x45e0ba: mov edx, [eax+0x138]
  eax.field_0x138 = (eax.field_0x138 + 1) | 0;        // 0x45e0c0: inc dword [eax+0x138]
  return edx;                                         // 0x45e0c6: mov eax, edx
}

// Original: sub_45e0d0 at 0x45e0d0
// (Re)load the screen surfaces "Pics\ChatDisp.bmp" (+0x0) and "Pics\ChatDiBu.bmp" (+0x4), first refreshing the
// palette from +0x8. __thiscall (ecx = this), plain `ret`.
/** Refreshes the palette and loads the ChatDisp.bmp and ChatDiBu.bmp surfaces. */
export function loadChatSurfaces(chatScreen) {
  const ebx = chatScreen;                                    // 0x45e0d8: mov ebx, ecx
  const var_20 = new CDib();                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
  var_20.initDib();                                 // 0x45e0da..0x45e0dd: lea ecx, [ebp-0x20]; call sub_407d50 (CDib ctor)
  const var_18 = new CDib();                // [ebp-0x18] stack CDib (decision X2 for stack-local structs)
  var_18.initDib();                                 // 0x45e0e2..0x45e0e5: lea ecx, [ebp-0x18]; call sub_407d50 (CDib ctor)
  const var_c = G.data_477994.getPrimarySurface();            // 0x45e0ea..0x45e0f5: ecx = [0x477994]; call sub_407800; mov [ebp-0xc], eax
  const var_4 = G.data_477994.getDirectDraw();            // 0x45e0f8..0x45e103: ecx = [0x477994]; call sub_407820; mov [ebp-0x4], eax
  const eax = ebx.field_0x8;                          // 0x45e106: mov eax, [ebx+0x8]
  if (eax !== 0) {                                    // 0x45e109..0x45e10b: test eax, eax; je 0x45e193
    var_c.setPalette(eax);                   // 0x45e111..0x45e11a: push eax; push [ebp-0xc]; call [[ecx]+0x7c] (SetPalette)
    // 0x45e11d..0x45e12a: push 0x408; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax.
    // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE lists site 0x45e11d). The 4 bytes past
    // palPalEntry[255] have no SDK field and are not represented. Every field is written before CreatePalette.
    const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
    if (esi === 0) {                                  // 0x45e12c..0x45e12e: test esi, esi; jne 0x45e148
      var_18.destructDib();                             // 0x45e130..0x45e133: lea ecx, [ebp-0x18]; call sub_407d73 (CDib dtor)
      var_20.destructDib();                             // 0x45e138..0x45e13b: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
      return 0;                                       // 0x45e140: xor eax, eax
    }
    esi.field_0x0 = 0x300;                            // 0x45e148: mov word [esi], 0x300 (palVersion)
    esi.field_0x2 = 0x100;                            // 0x45e14d: mov word [esi+0x2], 0x100 (palNumEntries)
    const ecx_9 = ebx.field_0x8;                      // 0x45e160: mov ecx, [ebx+0x8]
    // 0x45e153..0x45e166: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10]
    // (GetEntries). &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
    ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
    const var_8 = CreatePalette(esi);                 // 0x45e169..0x45e170: push esi; call [0x401f50] CreatePalette; mov [ebp-0x8], eax
    crtOperatorDelete(esi);                                  // 0x45e173..0x45e174: push esi; call sub_46af0c (operator delete)
    GetNearestPaletteIndex(var_8, 0x24a374f);         // 0x45e179..0x45e181: push 0x24a374f; push [ebp-0x8]; call [0x401f54] (result unused)
    DeleteObject(var_8);                              // 0x45e187..0x45e18a: push [ebp-0x8]; call [0x401f5c] DeleteObject
    // 0x45e190: add esp, 0x4 (pops the sub_46af0c argument)
  }
  // 0x45e193..0x45e1a4: push 0; push 0; push 0x48e409 ("Pics\ChatDisp.bmp", _globals.md B.4); push [ebp-0x4];
  //                     call sub_407830; add esp, 0x10
  let eax_6 = ddLoadBitmap(var_4, 0x48e409, 0, 0);
  ebx.field_0x0 = eax_6;                              // 0x45e1a7: mov [ebx], eax
  if (eax_6 === 0) {                                  // 0x45e1a9..0x45e1ab: test eax, eax; je 0x45e1ec
    // 0x45e1ec..0x45e1f3: push 0; push 0x48e42d ("Couldn't load Pics\ChatDisp.bmp"); call sub_437280
    appendErrorLog(0x48e42d, 0);
    var_18.destructDib();                               // 0x45e1f8..0x45e1fb: lea ecx, [ebp-0x18]; call sub_407d73 (CDib dtor)
    var_20.destructDib();                               // 0x45e200..0x45e203: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
    // 0x45e208: add esp, 0x8 (pops the sub_437280 arguments)
    return 0;                                         // 0x45e20b: xor eax, eax
  }
  // 0x45e1ad..0x45e1be: push 0; push 0; push 0x48e41b ("Pics\ChatDiBu.bmp", _globals.md B.4); push [ebp-0x4];
  //                     call sub_407830; add esp, 0x10
  eax_6 = ddLoadBitmap(var_4, 0x48e41b, 0, 0);
  ebx.field_0x4 = eax_6;                              // 0x45e1c1: mov [ebx+0x4], eax
  if (eax_6 === 0) {                                  // 0x45e1c4..0x45e1c6: test eax, eax; je 0x45e213
    // 0x45e213..0x45e21a: push 0; push 0x48e44d ("Couldn't load Pics\ChatDiBu.bmp"); call sub_437280
    appendErrorLog(0x48e44d, 0);
    var_18.destructDib();                               // 0x45e21f..0x45e222: lea ecx, [ebp-0x18]; call sub_407d73 (CDib dtor)
    var_20.destructDib();                               // 0x45e227..0x45e22a: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
    // 0x45e22f: add esp, 0x8 (pops the sub_437280 arguments)
    return 0;                                         // 0x45e232: xor eax, eax
  }
  ddSetColorKey(eax_6, -1);                              // 0x45e1c8..0x45e1cb: push -0x1; push eax; call sub_407ce7 (popped @0x45e1e0)
  var_18.destructDib();                                 // 0x45e1d0..0x45e1d3: lea ecx, [ebp-0x18]; call sub_407d73 (CDib dtor)
  var_20.destructDib();                                 // 0x45e1d8..0x45e1db: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
  // 0x45e1e0: add esp, 0x8
  // 0x45e1e3: mov eax, [ebp-0x10]. UNVERIFIED: [ebp-0x10] is never written in this function (the frame holds
  // CDib [ebp-0x20..-0x19], CDib [ebp-0x18..-0x11], [ebp-0xc], [ebp-0x8], [ebp-0x4]); the original returns stack
  // garbage here (ghidra/PseudoC agree: uninitialised local). Kept as 0 (§12d rule for unwritten stack slots).
  const var_10 = 0;
  return var_10;
}

// Original: sub_45e240 at 0x45e240
// Queue a "leave" message (sub_43ee10) in the +0x13c list; if that fails, pump the list for up to 10000 ms.
// ecx = this, plain `ret`. Returns the eax left by the path taken.
/** Queues a chat leave message; on failure pumps the pending queue for up to 10 seconds. */
export function sendChatLeaveMessage(chatScreen) {
  const ebx = chatScreen;                                    // 0x45e249: mov ebx, ecx
  const var_8 = readTickCount();                         // 0x45e24b..0x45e250: call sub_408b87; mov [ebp-0x8], eax
  // 0x45e253..0x45e260: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
  let esi = new CBuffer256();
  let eax = esi;
  eax = esi.initBuffer256();                            // 0x45e266..0x45e268: ecx = esi; call sub_43e618
  esi = eax;                                        // 0x45e26d: mov esi, eax
  if (esi === 0) {                                    // 0x45e26f..0x45e271: test esi, esi; je 0x45e31f
    return eax;                                       // 0x45e31f..0x45e325: ret (eax = 0)
  }
  const edi = nextChatSequenceNumber(ebx);                        // 0x45e277..0x45e27e: ecx = ebx; call sub_45e0b0; mov edi, eax
  // 0x45e280: call sub_45ec60 — ecx is still ebx (sub_45e0b0 only spills ecx @0x45e0b4, never writes it)
  eax = getChatPlayerId(ebx);
  esi.buildMsg3d(edi, eax);                          // 0x45e285..0x45e289: push eax; push edi; ecx = esi; call sub_43ee10 (returns none)
  esi.setPeerAddress(ebx.field_0x118);                   // 0x45e28e..0x45e297: lea ecx, [ebx+0x118]; push ecx; ecx = esi; call sub_4191e0
  // 0x45e29c..0x45e2a4: push edi; push esi; lea ecx, [ebx+0x13c]; call sub_45f460
  eax = addPendingPacket(ebx.field_0x13c, esi, edi);
  if (eax !== 0) {                                    // 0x45e2a9..0x45e2ab: test eax, eax; je 0x45e2c0
    if (esi !== 0) {                                  // 0x45e2ad..0x45e2af: test esi, esi; je 0x45e2b9
      eax = esi.destroy(0x1);                // 0x45e2b1..0x45e2b7: push 0x1; ecx = esi; eax = [esi]; call [eax] (deleting dtor)
    }
    return eax;                                       // 0x45e2b9..0x45e2bf: ret
  }
  eax = readTickCount();                                 // 0x45e2c0: call sub_408b87
  const var_4 = (var_8 + 0x2710) | 0;                 // 0x45e2c5..0x45e2d0: ecx = [ebp-0x8]; add ecx, 0x2710; mov [ebp-0x4], ecx
  if ((eax | 0) >= var_4) {                           // 0x45e2ce / 0x45e2d3: cmp eax, ecx; jge 0x45e31f (signed)
    return eax;
  }
  eax = countPendingPackets(ebx.field_0x13c);                  // 0x45e2d5..0x45e2db: lea ecx, [ebx+0x13c]; call sub_436c90
  if ((eax | 0) <= 0) {                               // 0x45e2e0..0x45e2e2: test eax, eax; jle 0x45e31f (signed)
    return eax;
  }
  // 0x45e2e4: lea esi, [ebx+0x13c]; 0x45e2ea: mov edi, [ebp-0x4]
  do {
    resendDuePackets(ebx.field_0x13c);                      // 0x45e2ed..0x45e2ef: ecx = esi; call sub_45f540
    G.data_477994.dispatchListCommPackets();                        // 0x45e2f4..0x45e2fa: ecx = [0x477994]; call sub_41d8f0
    Sleep(0x64);                                      // 0x45e2ff..0x45e301: push 0x64; call [0x401f14] Sleep
    eax = readTickCount();                               // 0x45e307: call sub_408b87
    if ((eax | 0) >= var_4) {                         // 0x45e30c..0x45e30e: cmp eax, edi; jge 0x45e31f (signed)
      return eax;
    }
    eax = countPendingPackets(ebx.field_0x13c);                // 0x45e310..0x45e316: lea ecx, [ebx+0x13c]; call sub_436c90
  } while ((eax | 0) > 0);                            // 0x45e31b..0x45e31d: test eax, eax; jg 0x45e2ed (signed)
  return eax;                                         // 0x45e31f..0x45e325: ret
}

// Original: sub_45e326 at 0x45e326
// ecx = this, plain `ret`. Returns sub_45f540's eax.
/** Resends every pending reliable chat message whose resend timeout has elapsed. */
export function resendDueChatMessages(chatScreen) {
  // 0x45e32a..0x45e336: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]; add ecx, 0x13c; call sub_45f540
  return resendDuePackets(chatScreen.field_0x13c);
}

// Original: sub_45e340 at 0x45e340
// Draw the chat screen: scroll the +0x10 text widget, blit the background (+0x0) and, if +0xc == 0, the
// highlighted button part of +0x4, draw both widgets, then text-out the message lines (+0x108) and the player
// list (+0x128). ecx = this, plain `ret`. Returns the eax left by the path taken.
/** Draws the chat screen: background, button, widgets, message lines and the player list. */
export function drawChatScreen(chatScreen) {
  const var_40 = chatScreen;                                 // 0x45e349: mov [ebp-0x40], ecx
  const var_2c = G.data_477994.getBackBuffer();           // 0x45e34c..0x45e357: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x2c], eax
  // 0x45e35a..0x45e363: mov ecx, [ebp-0x40]; add ecx, 0x128; call sub_436cf0
  let eax = countLobbyPlayers(var_40.field_0x128);
  let esi = (eax - 0x17) | 0;                         // 0x45e368: lea esi, [eax-0x17]
  if (esi > 0) {                                      // 0x45e36b..0x45e36d: test esi, esi; jle 0x45e395 (signed)
    const var_14 = var_40.field_0x10;                 // 0x45e370..0x45e376: mov ecx, [ebp-0x40]; add ecx, 0x10; mov [ebp-0x14], ecx
    var_14.setMaxValue(esi);                          // 0x45e36f / 0x45e379: push esi; call sub_418f40
    eax = var_14.getValue();                         // 0x45e37e..0x45e381: mov ecx, [ebp-0x14]; call sub_419060
    if ((eax | 0) > esi) {                            // 0x45e386..0x45e388: cmp eax, esi; jle 0x45e3af (signed)
      var_14.setValue(esi);                        // 0x45e38a..0x45e38e: push esi; mov ecx, [ebp-0x14]; call sub_418f60
    }
  } else {
    const var_10 = var_40.field_0x10;                 // 0x45e397..0x45e39d: mov ecx, [ebp-0x40]; add ecx, 0x10; mov [ebp-0x10], ecx
    var_10.setMaxValue(0x0);                          // 0x45e395 / 0x45e3a0: push 0x0; call sub_418f40
    var_10.setValue(0x0);                          // 0x45e3a5..0x45e3aa: push 0x0; mov ecx, [ebp-0x10]; call sub_418f60
  }
  var_40.field_0x10.autoRepeatPressedButton();                      // 0x45e3af..0x45e3b5: mov ecx, [ebp-0x40]; add ecx, 0x10; call sub_407228
  eax = 0;                                            // 0x45e3ba: xor eax, eax
  const var_3c = zeroInit({}, 'W32_RECT');            // [ebp-0x3c] RECT (stack-local SDK struct, §12d)
  var_3c.field_0x0 = eax;                             // 0x45e3bc: mov [ebp-0x3c], eax (left)
  var_3c.field_0x4 = eax;                             // 0x45e3bf: mov [ebp-0x38], eax (top)
  var_3c.field_0x8 = 0x320;                           // 0x45e3c2: mov dword [ebp-0x34], 0x320 (right)
  var_3c.field_0xc = 0x258;                           // 0x45e3c9: mov dword [ebp-0x30], 0x258 (bottom)
  if (var_2c === 0) {                                 // 0x45e3d0..0x45e3d3: cmp [ebp-0x2c], eax; je 0x45e543
    return eax;                                       // 0x45e543..0x45e549: ret (eax = 0)
  }
  eax = var_40;                                       // 0x45e3d9: mov eax, [ebp-0x40]
  if (eax.field_0x0 === 0) {                          // 0x45e3dc..0x45e3df: cmp dword [eax], 0x0; je 0x45e543
    return eax;                                       // 0x45e543..0x45e549: ret (eax = this)
  }
  if (eax.field_0x4 === 0) {                          // 0x45e3e5..0x45e3e9: cmp dword [eax+0x4], 0x0; je 0x45e543
    return eax;                                       // 0x45e543..0x45e549: ret (eax = this)
  }
  let ebx;
  for (;;) {
    // 0x45e3ef..0x45e406: push 0; lea eax, [ebp-0x3c]; push eax; push dword [this]; push 0; push 0; push [ebp-0x2c];
    //                     call [[ebp-0x2c]+0x1c] (IDirectDrawSurface::BltFast)
    ebx = var_2c.bltFast(0, 0, var_40.field_0x0, var_3c, 0);
    if (ebx === 0) break;                             // 0x45e409..0x45e40d: mov ebx, eax; test ebx, ebx; je 0x45e42a
    if ((ebx >>> 0) === 0x887601c2) {                 // 0x45e40f..0x45e415: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x45e54a
      ebx = restoreAppSurfaces();                             // 0x45e41b..0x45e420: call sub_419290; mov ebx, eax
      // 0x45e422..0x45e424: test ebx, ebx; je 0x45e54a. ebx != 0 falls through to 0x45e42a; ebx == 0 reaches the
      // 0x8876021c test at 0x45e54a, which fails for 0 and jumps to 0x45e42a. Either way the retry loop ends.
      break;
    }
    // 0x45e54a..0x45e556: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x45e3ef; jmp 0x45e42a
    if ((ebx >>> 0) !== 0x8876021c) break;
  }
  eax = var_40;                                       // 0x45e42a: mov eax, [ebp-0x40]
  if (eax.field_0xc === 0) {                          // 0x45e42d..0x45e431: cmp dword [eax+0xc], 0x0; jne 0x45e46f
    var_3c.field_0x0 = 0;                             // 0x45e433..0x45e435: xor ecx, ecx; mov [ebp-0x3c], ecx
    var_3c.field_0x4 = 0;                             // 0x45e438: mov [ebp-0x38], ecx
    var_3c.field_0x8 = 0xc8;                          // 0x45e43b: mov dword [ebp-0x34], 0xc8
    var_3c.field_0xc = 0x2a;                          // 0x45e442: mov dword [ebp-0x30], 0x2a
    const idx = eax.field_0xc << 4;                   // 0x45e452..0x45e455: mov eax, [eax+0xc]; shl eax, 0x4
    // 0x45e449..0x45e46c: push 0x11; lea ecx, [ebp-0x3c]; push ecx; push dword [this+0x4];
    //                     push dword [eax+0x48e3ac]; push dword [eax+0x48e3a8]; push [ebp-0x2c];
    //                     call [[ebp-0x2c]+0x1c] (BltFast; 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT).
    // 0x48e3a8 / 0x48e3ac: read-only int32 table, stride 16 (_globals.json "mutable": false).
    var_2c.bltFast(ro_i32(0x48e3a8 + idx), ro_i32(0x48e3ac + idx), var_40.field_0x4, var_3c, 0x11);
  }
  // 0x45e46f..0x45e481: mov ecx, [ebp-0x40]; add ecx, 0xb0; edx = [this+0xb0]; call [edx] (CTextWidget slot 0x0)
  var_40.field_0xb0.draw();
  // 0x45e483..0x45e48f: mov ecx, [ebp-0x40]; add ecx, 0x10; edx = [this+0x10]; call [edx] (CTextWidget2 slot 0x0)
  var_40.field_0x10.draw();
  const var_28 = localRef(0);                         // [ebp-0x28] HDC (out-param of GetDC)
  // 0x45e491..0x45e49d: lea eax, [ebp-0x28]; push eax; push [ebp-0x2c]; call [[ebp-0x2c]+0x44] (IDirectDrawSurface::GetDC)
  eax = var_2c.getDC(var_28);
  if (eax !== 0) {                                    // 0x45e4a0..0x45e4a2: test eax, eax; jne 0x45e543
    return eax;
  }
  const var_c = var_40.field_0x108;                   // 0x45e4aa..0x45e4b3: mov ecx, [ebp-0x40]; add ecx, 0x108; mov [ebp-0xc], ecx
  const var_20 = sumChatLineCounts(var_c, 0x0);              // 0x45e4a8 / 0x45e4b6..0x45e4bb: push 0x0; call sub_45f860; mov [ebp-0x20], eax
  esi = 0;                                            // 0x45e4be: xor esi, esi
  ebx = ro_i32(0x48e3bc);                             // 0x45e4c0: mov ebx, [0x48e3bc] (read-only, _globals.json)
  let var_1c;
  let edi;
  if ((var_20 | 0) > 0x17) {                          // 0x45e4c6..0x45e4c9: cmp eax, 0x17; jg 0x45e55b (signed)
    // 0x45e55b..0x45e56b: push 0x1; mov ecx, [ebp-0x40]; add ecx, 0x108; call sub_45f8f4; mov [ebp-0x1c], eax
    var_1c = iterateChatLines(var_40.field_0x108, 0x1);
    eax = getWrappedLineCount(var_1c);                         // 0x45e56e..0x45e570: mov ecx, eax; call sub_436dd0
    esi = (var_20 - 0x17) | 0;                        // 0x45e575..0x45e578: mov esi, [ebp-0x20]; add esi, -0x17
    if ((eax | 0) > esi) {                            // 0x45e57b..0x45e57d: cmp eax, esi; jg 0x45e658 (signed)
      do {
        edi = getWrappedLineText(var_1c, esi);                // 0x45e658..0x45e661: push esi; mov ecx, [ebp-0x1c]; call sub_436df0; mov edi, eax
        // 0x45e663..0x45e685: push 0; push 1; ecx = [0x48e3c0]; edx = [0x48e3b8] + 0x14; ecx -= edx; push ecx;
        //                     push ebx; push edx; push edi; push [ebp-0x28]; ecx = [0x477994]; call sub_41a648
        const edx = (ro_i32(0x48e3b8) + 0x14) | 0;
        drawShadowedTextAligned(var_28.get(), edi, edx, ebx, (ro_i32(0x48e3c0) - edx) | 0, 0x1, 0x0);
        esi = (esi + 1) | 0;                          // 0x45e68a: inc esi
        ebx = (ebx + 0xf) | 0;                        // 0x45e68b: add ebx, 0xf
        eax = getWrappedLineCount(var_1c);                     // 0x45e68e..0x45e691: mov ecx, [ebp-0x1c]; call sub_436dd0
      } while ((eax | 0) > esi);                      // 0x45e696..0x45e698: cmp eax, esi; jg 0x45e658 (signed); jmp 0x45e583
    }
    // 0x45e583..0x45e593: push 0x0; mov ecx, [ebp-0x40]; add ecx, 0x108; call sub_45f8f4; mov [ebp-0x1c], eax
    var_1c = iterateChatLines(var_40.field_0x108, 0x0);
    // 0x45e596: jmp 0x45e4dc
  } else {
    var_1c = iterateChatLines(var_c, 0x1);                  // 0x45e4cf..0x45e4d9: push 0x1; mov ecx, [ebp-0xc]; call sub_45f8f4; mov [ebp-0x1c], eax
  }
  // 0x45e4dc..0x45e4df: cmp esi, [ebp-0x20]; jl 0x45e69f (signed)
  while (esi < (var_20 | 0)) {
    let var_24 = 0;                                   // 0x45e69f..0x45e6a1: xor ecx, ecx; mov [ebp-0x24], ecx
    eax = getWrappedLineCount(var_1c);                         // 0x45e6a4..0x45e6a7: mov ecx, [ebp-0x1c]; call sub_436dd0
    if ((eax | 0) > 0) {                              // 0x45e6ac..0x45e6b0: xor ecx, ecx; cmp eax, ecx; jle 0x45e583 (signed)
      do {
        edi = getWrappedLineText(var_1c, var_24);             // 0x45e6b6..0x45e6c1: push [ebp-0x24]; mov ecx, [ebp-0x1c]; call sub_436df0; mov edi, eax
        if (var_24 !== 0) {                           // 0x45e6c3..0x45e6c7: cmp dword [ebp-0x24], 0x0; je 0x45e6f2
          // 0x45e6c9..0x45e6eb: push 0; push 1; ecx = [0x48e3c0]; edx = [0x48e3b8] + 0x14; ecx -= edx; push ecx;
          //                     push ebx; push edx; push edi; push [ebp-0x28]; ecx = [0x477994]; call sub_41a648
          const edx = (ro_i32(0x48e3b8) + 0x14) | 0;
          drawShadowedTextAligned(var_28.get(), edi, edx, ebx, (ro_i32(0x48e3c0) - edx) | 0, 0x1, 0x0);
          // 0x45e6f0: jmp 0x45e719
        } else {
          // 0x45e6f2..0x45e714: push 0; push 1; ecx = [0x48e3c0] - [0x48e3b8]; push ecx; push ebx;
          //                     push [0x48e3b8]; push edi; push [ebp-0x28]; ecx = [0x477994]; call sub_41a648
          drawShadowedTextAligned(var_28.get(), edi, ro_i32(0x48e3b8), ebx, (ro_i32(0x48e3c0) - ro_i32(0x48e3b8)) | 0, 0x1, 0x0);
        }
        esi = (esi + 1) | 0;                          // 0x45e719: inc esi
        var_24 = (var_24 + 1) | 0;                    // 0x45e71a: inc dword [ebp-0x24]
        ebx = (ebx + 0xf) | 0;                        // 0x45e71d: add ebx, 0xf
        eax = getWrappedLineCount(var_1c);                     // 0x45e720..0x45e723: mov ecx, [ebp-0x1c]; call sub_436dd0
      } while ((eax | 0) > var_24);                   // 0x45e728..0x45e731: cmp eax, [ebp-0x24]; jle 0x45e583; jmp 0x45e6b6 (signed)
    }
    // 0x45e583..0x45e593: push 0x0; mov ecx, [ebp-0x40]; add ecx, 0x108; call sub_45f8f4; mov [ebp-0x1c], eax
    var_1c = iterateChatLines(var_40.field_0x108, 0x0);
    // 0x45e596: jmp 0x45e4dc
  }
  const var_8 = var_40.field_0x128;                   // 0x45e4e7..0x45e4f0: mov ecx, [ebp-0x40]; add ecx, 0x128; mov [ebp-0x8], ecx
  edi = iteratePlayerList(var_8, 0x1);                       // 0x45e4e5 / 0x45e4f3..0x45e4f8: push 0x1; call sub_45fbb5; mov edi, eax
  esi = 0;                                            // 0x45e4fa: xor esi, esi
  const var_4 = var_40.field_0x10;                    // 0x45e4fc..0x45e502: mov ecx, [ebp-0x40]; add ecx, 0x10; mov [ebp-0x4], ecx
  eax = var_4.getValue();                            // 0x45e505: call sub_419060
  // 0x45e50a..0x45e510: cmp eax, esi; jle 0x45e516 (signed); test edi, edi; jne 0x45e59b
  if ((eax | 0) > esi && edi !== 0) {
    // 0x45e59b..0x45e5a1: mov ebx, [ebp-0x8]; mov ecx, [ebp-0x4]; mov [ebp-0x18], ecx
    const var_18 = var_4;
    do {
      esi = (esi + 1) | 0;                            // 0x45e5a4: inc esi
      edi = iteratePlayerList(var_8, 0x0);                   // 0x45e5a5..0x45e5ae: push 0x0; ecx = ebx; call sub_45fbb5; mov edi, eax
      eax = var_18.getValue();                       // 0x45e5b0..0x45e5b3: mov ecx, [ebp-0x18]; call sub_419060
      if ((eax | 0) <= esi) break;                    // 0x45e5b8..0x45e5ba: cmp eax, esi; jle 0x45e516 (signed)
    } while (edi !== 0);                              // 0x45e5c0..0x45e5c4: test edi, edi; jne 0x45e5a4; jmp 0x45e516
  }
  ebx = ro_i32(0x48e3cc);                             // 0x45e516: mov ebx, [0x48e3cc]
  // 0x45e51c..0x45e52f: test edi, edi; je 0x45e535; ecx = [0x48e3d4] + -0xe; cmp ecx, [0x48e3cc]; jg 0x45e5c9 (signed)
  if (edi !== 0 && ((ro_i32(0x48e3d4) + -0xe) | 0) > ro_i32(0x48e3cc)) {
    // 0x45e5c9..0x45e5cc: mov esi, [ebp-0x40]; add esi, 0x128
    const esi_2 = var_40.field_0x128;
    for (;;) {
      // 0x45e5d2..0x45e600: push 0; push 3; ecx = [0x48e3d0] - ([0x48e3c8] + 0x69); push ecx; push ebx;
      //                     push [0x48e3c8]; ecx = edi; call sub_436db0; push eax; push [ebp-0x28];
      //                     ecx = [0x477994]; call sub_41a648
      const ecx_1 = (ro_i32(0x48e3d0) - ((ro_i32(0x48e3c8) + 0x69) | 0)) | 0;
      const s_1 = edi.getName();
      drawShadowedTextAligned(var_28.get(), s_1, ro_i32(0x48e3c8), ebx, ecx_1, 0x3, 0x0);
      // 0x45e605..0x45e627: push 0; push 3; push 0x64; push ebx; ecx = [0x48e3d0] + -0x64; push ecx; ecx = edi;
      //                     call sub_436d90; push eax; push [ebp-0x28]; ecx = [0x477994]; call sub_41a648
      const ecx_2 = (ro_i32(0x48e3d0) + -0x64) | 0;
      const s_2 = getPlayerInfoText(edi);
      drawShadowedTextAligned(var_28.get(), s_2, ecx_2, ebx, 0x64, 0x3, 0x0);
      ebx = (ebx + 0xf) | 0;                          // 0x45e62c: add ebx, 0xf
      edi = iteratePlayerList(esi_2, 0x0);                   // 0x45e62f..0x45e638: push 0x0; ecx = esi; call sub_45fbb5; mov edi, eax
      if (edi === 0) break;                           // 0x45e63a..0x45e63c: test edi, edi; je 0x45e535
      // 0x45e642..0x45e653: ecx = [0x48e3d4] + -0xe; cmp ecx, ebx; jg 0x45e5d2 (signed); jmp 0x45e535
      if (!(((ro_i32(0x48e3d4) + -0xe) | 0) > ebx)) break;
    }
  }
  // 0x45e535..0x45e540: push [ebp-0x28]; push [ebp-0x2c]; call [[ebp-0x2c]+0x68] (IDirectDrawSurface::ReleaseDC)
  eax = var_2c.releaseDC(var_28.get());
  return eax;                                         // 0x45e543..0x45e549: ret
}

// Original: sub_45e733 at 0x45e733
// Mouse click at (s0, s1) (low words, read with `mov si/di, word [ebp+8/0xc]`). ecx = this, ret 0x8.
// Click in the +0xb0 edit widget: focus it, return 0. Click in the +0x10 widget or outside the button rectangle
// 0x48e3a8..0x48e3b4: return 0. Click on the button: blit its pressed image, Sleep(250), return 1.
/** Handles a chat screen click: focuses the edit box, scrolls, or presses the button. */
export function handleChatMouseDown(chatScreen, x, y) {
  const ebx = chatScreen;                                    // 0x45e73c: mov ebx, ecx
  const si = x & 0xffff;                             // 0x45e73e: mov si, word [ebp+0x8]
  const di = y & 0xffff;                             // 0x45e742: mov di, word [ebp+0xc]
  const var_10 = G.data_477994.getPrimarySurface();           // 0x45e746..0x45e751: ecx = [0x477994]; call sub_407800; mov [ebp-0x10], eax
  // 0x45e754..0x45e762: movzx ecx, di; push ecx; movzx ecx, si; push ecx; lea ecx, [ebx+0xb0]; call sub_406928
  let eax = ebx.field_0xb0.containsPoint(si, di);
  if (eax !== 0) {                                    // 0x45e767..0x45e769: test eax, eax; je 0x45e7be
    const esi = G.data_477994.getFocusedWidget();            // 0x45e76b..0x45e776: ecx = [0x477994]; call sub_419020; mov esi, eax
    if (esi !== 0) {                                  // 0x45e778..0x45e77a: test esi, esi; je 0x45e785
      esi.setFocused(0x0);                           // 0x45e77c..0x45e780: push 0x0; ecx = esi; call sub_4072e0
    }
    // 0x45e785..0x45e795: lea eax, [ebx+0xb0]; push eax; ecx = [0x477994]; mov [ebp-0xc], eax; call sub_4072c0
    const var_c = ebx.field_0xb0;
    G.data_477994.setFocusedWidget(var_c);
    var_c.setFocused(0x1);                           // 0x45e79a..0x45e79f: push 0x1; mov ecx, [ebp-0xc]; call sub_4072e0
    G.data_477994.playSound(0x0, 0x0);              // 0x45e7a4..0x45e7ae: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
    return 0;                                         // 0x45e7b3: xor eax, eax; 0x45e7bb: ret 0x8
  }
  const var_8 = di;                                   // 0x45e7be / 0x45e7c6: movzx ecx, di; mov [ebp-0x8], ecx
  const var_4 = si;                                   // 0x45e7c2 / 0x45e7cc: movzx edx, si; mov [ebp-0x4], edx
  // 0x45e7c1..0x45e7cf: push ecx; push edx; lea ecx, [ebx+0x10]; call sub_406f90
  eax = ebx.field_0x10.handleMouseDown(var_4, var_8);
  if (eax !== 0) {                                    // 0x45e7d4..0x45e7d6: test eax, eax; jne 0x45e7fe
    return 0;                                         // 0x45e7fe: xor eax, eax; 0x45e806: ret 0x8
  }
  // 0x45e7d8..0x45e7fc: [ebp-0x4] < [0x48e3a8] / > [0x48e3b0], [ebp-0x8] < [0x48e3ac] / > [0x48e3b4] → 0x45e7fe
  // (jl / jg / jl / jle: signed; 0x48e3a8..0x48e3b4 are read-only, _globals.json)
  if (var_4 < ro_i32(0x48e3a8) || var_4 > ro_i32(0x48e3b0)
      || var_8 < ro_i32(0x48e3ac) || var_8 > ro_i32(0x48e3b4)) {
    return 0;                                         // 0x45e7fe: xor eax, eax; 0x45e806: ret 0x8
  }
  G.data_477994.playSound(0x0, 0x0);                // 0x45e809..0x45e813: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
  const var_20 = zeroInit({}, 'W32_RECT');            // [ebp-0x20] RECT (stack-local SDK struct, §12d)
  var_20.field_0x0 = 0x0;                             // 0x45e818: mov dword [ebp-0x20], 0x0 (left)
  var_20.field_0x4 = 0x2a;                            // 0x45e81f: mov dword [ebp-0x1c], 0x2a (top)
  var_20.field_0x8 = 0xc8;                            // 0x45e826: mov dword [ebp-0x18], 0xc8 (right)
  var_20.field_0xc = 0x54;                            // 0x45e82d: mov dword [ebp-0x14], 0x54 (bottom)
  // 0x45e834..0x45e851: push 0x11; lea eax, [ebp-0x20]; push eax; push [ebx+0x4]; push [0x48e3ac]; push [0x48e3a8];
  //                     push [ebp-0x10]; call [[ebp-0x10]+0x1c] (IDirectDrawSurface::BltFast)
  var_10.bltFast(ro_i32(0x48e3a8), ro_i32(0x48e3ac), ebx.field_0x4, var_20, 0x11);
  Sleep(0xfa);                                        // 0x45e854..0x45e859: push 0xfa; call [0x401f14] Sleep
  return 1;                                           // 0x45e85f: mov eax, 0x1; 0x45e86a: ret 0x8
}

// Original: sub_45e870 at 0x45e870
// Mouse-button event at (s0, s1) for the +0x10 widget. ecx = this, ret 0x8. Returns sub_406c00's eax.
/** Forwards a mouse release at (x, y) to the chat screen's scroll bar widget. */
export function handleChatMouseUp(chatScreen, x, y) {
  // 0x45e874..0x45e889: mov [ebp-0x4], ecx; push 0x1; movzx eax, word [ebp+0xc]; push eax; movzx eax, word [ebp+0x8];
  //                     push eax; mov ecx, [ebp-0x4]; add ecx, 0x10; call sub_406c00
  return chatScreen.field_0x10.dragThumb(x & 0xffff, y & 0xffff, 0x1);
}

// Original: sub_45e894 at 0x45e894
// Mouse move at (s0, s1): +0xc = 0 inside the button rectangle 0x48e3a8..0x48e3b4, else -1 (sound 9 on entering),
// then forward to the +0x10 widget. ecx = this, ret 0x8. Returns sub_406c00's eax.
/** Updates the chat button hover state (with sound) and forwards the move to the scroll bar. */
export function handleChatMouseMove(chatScreen, x, y) {
  const esi = chatScreen;                                    // 0x45e89a: mov esi, ecx
  const di = x & 0xffff;                             // 0x45e89c: mov di, word [ebp+0x8]
  let ebx = -1;                                       // 0x45e8a0: mov ebx, 0xffffffff
  const ecx_1 = di;                                   // 0x45e8a5: movzx ecx, di
  // 0x45e8a8..0x45e8ca: cmp ecx, [0x48e3a8]; jl; cmp ecx, [0x48e3b0]; jg; movzx ecx, word [ebp+0xc];
  //                     cmp ecx, [0x48e3ac]; jl; cmp ecx, [0x48e3b4]; jg → 0x45e8ce (signed; read-only table)
  if (ecx_1 >= ro_i32(0x48e3a8) && ecx_1 <= ro_i32(0x48e3b0)
      && (y & 0xffff) >= ro_i32(0x48e3ac) && (y & 0xffff) <= ro_i32(0x48e3b4)) {
    ebx = 0;                                          // 0x45e8cc: xor ebx, ebx
  }
  if (ebx !== -1) {                                   // 0x45e8ce..0x45e8d1: cmp ebx, -0x1; je 0x45e8e9
    if (esi.field_0xc !== ebx) {                      // 0x45e8d3..0x45e8d8: mov ecx, [esi+0xc]; cmp ecx, ebx; je 0x45e8e9
      G.data_477994.playSound(0x9, 0x0);            // 0x45e8da..0x45e8e4: push 0x0; push 0x9; ecx = [0x477994]; call sub_41d670
    }
  }
  esi.field_0xc = ebx;                                // 0x45e8e9: mov [esi+0xc], ebx
  // 0x45e8ec..0x45e8fa: push 0x0; movzx ecx, word [ebp+0xc]; push ecx; movzx ecx, di; push ecx; lea ecx, [esi+0x10];
  //                     call sub_406c00
  return esi.field_0x10.dragThumb(di, y & 0xffff, 0x0);
}

// Original: sub_45e906 at 0x45e906
// Network message handler. ecx = this, 1 stack slot (ret 0x4): s0 = message (CBuffer256 packet).
// Returns the eax left by the path taken.
/** Handles a received chat network message (join, presence, chat text, acknowledgement). */
export function handleChatNetMessage(chatScreen, message) {
  const edi = chatScreen;                                    // 0x45e912: mov edi, ecx
  const ebx = message;                                     // 0x45e914: mov ebx, [ebp+0x8]
  const var_100 = G.data_477994.getBackBuffer();          // 0x45e917..0x45e922: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x100], eax
  const var_8 = G.data_477994.getListCommunication();            // 0x45e928..0x45e933: ecx = [0x477994]; call sub_419160; mov [ebp-0x8], eax
  // UNVERIFIED: [ebp-0x10] / [ebp-0xc] / [ebp-0x104] are uninitialised stack slots until a callee writes them
  // (sub_43ff54 / sub_43f7b0 / GetDC write them only on success); they start as 0 here.
  const var_10 = localRef(0);                         // [ebp-0x10] int32 (out-param)
  // 0x45e936..0x45e94c: ecx = ebx; call sub_41f040; cmp eax, 0x3c; jl 0x45e9aa; ecx = ebx; call sub_41f040;
  //                     cmp eax, 0x40; jge 0x45e9aa (signed)
  if ((ebx.getMessageType() | 0) >= 0x3c && (ebx.getMessageType() | 0) < 0x40) {
    // 0x45e94e..0x45e95b: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
    let esi = new CBuffer256().initBuffer256(); // 0x45e961..0x45e968: ecx = esi; call sub_43e618; mov esi, eax
    if (esi !== 0) {                                  // 0x45e96a..0x45e96c: test esi, esi; je 0x45e9aa
      ebx.readMsg3cTo40PlayerId(var_10);                        // 0x45e96e..0x45e974: lea ecx, [ebp-0x10]; push ecx; ecx = ebx; call sub_43ff54
      esi.buildMsg40(var_10.get());                  // 0x45e979..0x45e97e: push [ebp-0x10]; ecx = esi; call sub_43eaa0 (returns none)
      esi.setPeerAddress(edi.field_0x118);               // 0x45e983..0x45e98c: lea ecx, [edi+0x118]; push ecx; ecx = esi; call sub_4191e0
      // 0x45e991..0x45e99c: push esi; ecx = [ebp-0x8]; call sub_4420a5; test eax, eax; jne 0x45e9aa
      if (var_8.queueOutgoingMessage(esi) === 0) {
        if (esi !== 0) {                              // 0x45e99e..0x45e9a0: test esi, esi; je 0x45e9aa
          esi.destroy(0x1);                  // 0x45e9a2..0x45e9a8: push 0x1; ecx = esi; edx = [esi]; call [edx] (deleting dtor)
        }
      }
    }
  }
  let eax = ebx.getMessageType();                          // 0x45e9aa..0x45e9ac: ecx = ebx; call sub_41f040
  if (eax === 0x3e) {                                 // 0x45e9b1..0x45e9b4: cmp eax, 0x3e; je 0x45e9c6
    // 0x45e9c6..0x45e9cd: push ebx; lea ecx, [edi+0x128]; call sub_45fbe2
    return addOrUpdatePlayer(edi.field_0x128, ebx);          // 0x45e9d8: ret 0x4
  } else if (eax === 0x3f) {                          // 0x45e9b6..0x45e9b9: cmp eax, 0x3f; je 0x45e9db
    const var_104 = localRef(0);                      // [ebp-0x104] HDC (out-param of GetDC)
    // 0x45e9db..0x45e9f0: lea ecx, [ebp-0x104]; push ecx; push [ebp-0x100]; call [[ebp-0x100]+0x44]
    //                     (IDirectDrawSurface::GetDC)
    eax = var_100.getDC(var_104);
    if (eax === 0) {                                  // 0x45e9f3..0x45e9f5: test eax, eax; je 0x45ea0c
      const var_c = localRef(0);                      // [ebp-0xc] int32 (out-param)
      const var_fc = new Int8Array(0x1c);             // [ebp-0xfc..-0xe1] char buffer (frame layout)
      const var_1c = new Int8Array(0xc);              // [ebp-0x1c..-0x11] char buffer (frame layout)
      const var_e0 = new Int8Array(0x54);             // [ebp-0xe0..-0x8d] char buffer (frame layout)
      // 0x45ea0c..0x45ea28: push &[ebp-0xe0]; push &[ebp-0x1c]; push &[ebp-0xfc]; push &[ebp-0xc]; push &[ebp-0x10];
      //                     ecx = ebx; call sub_43f7b0
      eax = ebx.readMsg3fPlayerInfo(var_10, var_c, var_fc, var_1c, var_e0);
      if (eax !== 0) {                                // 0x45ea2d..0x45ea2f: test eax, eax; je 0x45ea80
        // 0x45ea31..0x45ea3d: push [ebp-0x10]; lea ecx, [edi+0x108]; mov [ebp-0x4], ecx; call sub_45f935
        const var_4 = edi.field_0x108;
        eax = hasChatMessageId(var_4, var_10.get());
        if (eax === 0) {                              // 0x45ea42..0x45ea44: test eax, eax; jne 0x45ea80
          const var_8c = new Int8Array(0x70);         // [ebp-0x8c..-0x1d] char buffer (frame layout)
          // 0x45ea46..0x45ea60: push &[ebp-0xe0]; push &[ebp-0xfc]; push 0x48e46d ("%s: %s", _globals.md B.4);
          //                     push &[ebp-0x8c]; call sub_46956c (sprintf; its 4 slots are popped @0x45ea7d)
          sprintf(var_8c, 0x48e46d, var_fc, var_e0);
          // 0x45ea65..0x45ea78: push [ebp-0x10]; push [ebp-0x104]; push &[ebp-0x8c]; ecx = [ebp-0x4]; call sub_45f790
          eax = addChatLine(var_4, var_8c, var_104.get(), var_10.get());
          // 0x45ea7d: add esp, 0x10
        }
      }
      // 0x45ea80..0x45ea94: push [ebp-0x104]; push [ebp-0x100]; call [[ebp-0x100]+0x68] (IDirectDrawSurface::ReleaseDC)
      eax = var_100.releaseDC(var_104.get());
      // 0x45ea97: jmp 0x45e9f7
    }
  } else if (eax === 0x40) {                          // 0x45e9bb..0x45e9be: cmp eax, 0x40; je 0x45ea9c
    // 0x45ea9c..0x45eaa3: push ebx; lea ecx, [edi+0x13c]; call sub_45f4d0
    return removeAckedPacket(edi.field_0x13c, ebx);          // 0x45eaae: ret 0x4
  }
  // 0x45e9c4: jmp 0x45e9f7 (other message types)
  if (ebx !== 0) {                                    // 0x45e9f7..0x45e9f9: test ebx, ebx; je 0x45ea03
    eax = ebx.destroy(0x1);                  // 0x45e9fb..0x45ea01: push 0x1; ecx = ebx; eax = [ebx]; call [eax] (deleting dtor)
  }
  return eax;                                         // 0x45ea03..0x45ea09: ret 0x4
}

// Original: sub_45eab1 at 0x45eab1
// Periodic step. __thiscall (ecx = this; only call 0x45dfe1 in sub_45dfb1), plain `ret`.
// Returns the eax left by the path taken.
/** Periodic chat step: sends join/heartbeat messages and expires stale players. */
export function updateChatPresence(chatScreen) {
  const ebx = chatScreen;                                    // 0x45eab8: mov ebx, ecx
  const var_4 = G.data_477994.getConfig();            // 0x45eaba..0x45eac5: ecx = [0x477994]; call sub_414b40; mov [ebp-0x4], eax
  G.data_477994.getListCommunication();                          // 0x45eac8..0x45eace: ecx = [0x477994]; call sub_419160 (result unused)
  let eax = 0;                                        // 0x45ead3: xor eax, eax
  let esi;
  let edi;
  // 0x45ead5..0x45eadc: cmp word [ebx+0xf8], ax; jns 0x45eb5b (sign of the 16-bit value)
  if (i16(ebx.field_0xf8) < 0) {
    ebx.field_0xf8 = eax;                             // 0x45eade: mov word [ebx+0xf8], ax (= 0)
    // 0x45eae5..0x45eaf2: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
    esi = new CBuffer256();
    eax = esi;
    eax = esi.initBuffer256();                          // 0x45eaf8..0x45eafa: ecx = esi; call sub_43e618
    esi = eax;                                      // 0x45eaff: mov esi, eax
    if (esi !== 0) {                                  // 0x45eb01..0x45eb03: test esi, esi; je 0x45eb40
      edi = nextChatSequenceNumber(ebx);                          // 0x45eb05..0x45eb0c: ecx = ebx; call sub_45e0b0; mov edi, eax
      const r_eeb0 = var_4.getLocationName();               // 0x45eb0e..0x45eb11: ecx = [ebp-0x4]; call sub_41eeb0
      // 0x45eb16: push eax (sub_41eeb0 result) — sub_414e20 reads no stack slot, so this push stays on the stack and
      // becomes the 3rd stack argument of sub_43ed50 below (stack-sharing, §7a; _abi.md §8 row sub_45eab1 0x45eb20).
      // 0x45eb17: call sub_414e20 — ecx is still [ebp-0x4]: sub_41eeb0 only spills ecx (0x41eeb4), never writes it.
      const r_4e20 = var_4.getPlayerName();
      // 0x45eb1c..0x45eb20: push eax; push edi; ecx = esi; call sub_43ed50
      esi.buildMsg3cPlayerInfo(edi, r_4e20, r_eeb0);
      esi.setPeerAddress(ebx.field_0x118);               // 0x45eb25..0x45eb2e: lea ecx, [ebx+0x118]; push ecx; ecx = esi; call sub_4191e0
      // 0x45eb33..0x45eb3b: push edi; push esi; lea ecx, [ebx+0x13c]; call sub_45f460
      eax = addPendingPacket(ebx.field_0x13c, esi, edi);
    }
    ebx.field_0xfc = 0x3;                             // 0x45eb40: mov dword [ebx+0xfc], 0x3
    ebx.field_0x104 = 0x0;                            // 0x45eb4a: mov dword [ebx+0x104], 0x0
    return eax;                                       // 0x45eb54..0x45eb5a: ret
  }
  // 0x45eb5b..0x45eb62: cmp dword [ebx+0xfc], 0x2; jg 0x45eb80 (signed)
  if ((ebx.field_0xfc | 0) > 0x2) {
    ebx.field_0xfc = eax;                             // 0x45eb80: mov [ebx+0xfc], eax (= 0)
    // 0x45eb86..0x45eb93: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
    esi = new CBuffer256();
    eax = esi;
    eax = esi.initBuffer256();                          // 0x45eb99..0x45eb9b: ecx = esi; call sub_43e618
    esi = eax;                                      // 0x45eba0: mov esi, eax
    if (esi !== 0) {                                  // 0x45eba2..0x45eba4: test esi, esi; je 0x45eb6a
      edi = nextChatSequenceNumber(ebx);                          // 0x45eba6..0x45ebad: ecx = ebx; call sub_45e0b0; mov edi, eax
      const r_eeb0 = var_4.getLocationName();               // 0x45ebaf..0x45ebb2: ecx = [ebp-0x4]; call sub_41eeb0
      // 0x45ebb7: push eax (sub_41eeb0 result) — sub_414e20 reads no stack slot, so this push stays on the stack and
      // becomes the 4th stack argument of sub_43e9e6 below (stack-sharing, §7a; _abi.md §8 row sub_45eab1 0x45ebc9).
      // 0x45ebb8: call sub_414e20 — ecx is still [ebp-0x4] (sub_41eeb0 never writes ecx).
      const r_4e20 = var_4.getPlayerName();
      // 0x45ebbd..0x45ebc9: push eax; movsx ecx, word [ebx+0xf8]; push ecx; push edi; ecx = esi; call sub_43e9e6
      esi.buildMsg3ePlayerInfo(edi, i16(ebx.field_0xf8), r_4e20, r_eeb0);
      esi.setPeerAddress(ebx.field_0x118);               // 0x45ebce..0x45ebd7: lea ecx, [ebx+0x118]; push ecx; ecx = esi; call sub_4191e0
      // 0x45ebdc..0x45ebe4: push edi; push esi; lea ecx, [ebx+0x13c]; call sub_45f460
      eax = addPendingPacket(ebx.field_0x13c, esi, edi);
    }
    // 0x45ebe9: jmp 0x45eb6a
  } else {
    ebx.field_0xfc = (ebx.field_0xfc + 1) | 0;        // 0x45eb64: inc dword [ebx+0xfc]
  }
  // 0x45eb6a..0x45eb71: cmp dword [ebx+0x104], 0x3; jg 0x45ebee (signed)
  if ((ebx.field_0x104 | 0) > 0x3) {
    ebx.field_0x104 = 0x0;                            // 0x45ebee: mov dword [ebx+0x104], 0x0
    eax = pruneAbsentPlayers(ebx.field_0x128);                // 0x45ebf8..0x45ebfe: lea ecx, [ebx+0x128]; call sub_45fc61
    return eax;                                       // 0x45ec03: jmp 0x45eb79 (ret)
  }
  ebx.field_0x104 = (ebx.field_0x104 + 1) | 0;        // 0x45eb73: inc dword [ebx+0x104]
  return eax;                                         // 0x45eb79..0x45eb7f: ret
}

// Original: sub_45ec08 at 0x45ec08
// Restore lost surfaces: clear the primary palette, Restore +0x0 then +0x4; if both succeed, reload them
// (sub_45e0d0). ecx = this, plain `ret`. Returns the last Restore result.
/** Restores the lost chat surfaces and reloads their bitmaps if both restores succeed. */
export function restoreChatSurfaces(chatScreen) {
  const ebx = chatScreen;                                    // 0x45ec0d: mov ebx, ecx
  let esi = G.data_477994.getPrimarySurface();                // 0x45ec0f..0x45ec1a: ecx = [0x477994]; call sub_407800; mov esi, eax
  if (esi !== 0) {                                    // 0x45ec1c..0x45ec1e: test esi, esi; je 0x45ec28
    esi.setPalette(0x0);                       // 0x45ec20..0x45ec25: push 0x0; push esi; call [[esi]+0x7c] (SetPalette)
  }
  const s_0 = ebx.field_0x0;                          // 0x45ec28: mov ecx, [ebx]
  esi = s_0.restore();                        // 0x45ec2a..0x45ec30: push ecx; call [[ecx]+0x6c] (IDirectDrawSurface::Restore); mov esi, eax
  if (esi === 0) {                                    // 0x45ec32..0x45ec34: test esi, esi; jne 0x45ec4c
    const s_4 = ebx.field_0x4;                        // 0x45ec36: mov ecx, [ebx+0x4]
    esi = s_4.restore();                      // 0x45ec39..0x45ec3f: push ecx; call [[ecx]+0x6c] (Restore); mov esi, eax
    if (esi === 0) {                                  // 0x45ec41..0x45ec43: test esi, esi; jne 0x45ec4c
      loadChatSurfaces(ebx);                                // 0x45ec45..0x45ec47: ecx = ebx; call sub_45e0d0 (result unused)
    }
  }
  return esi;                                         // 0x45ec4c: mov eax, esi
}

// Original: sub_45ec60 at 0x45ec60
// __thiscall (ecx = this), plain `ret`. Returns the int16 at +0xf8 sign-extended.
/** Returns the chat screen's sign-extended 16-bit player id. */
export function getChatPlayerId(chatScreen) {
  return i16(chatScreen.field_0xf8);                         // 0x45ec64..0x45ec6a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; movsx eax, word [eax+0xf8]
}

// Original: sub_45f1e3 at 0x45f1e3
// Empty function (push ebp; mov ebp, esp; pop ebp; ret).
/** Empty function that does nothing. */
export function emptyStub45f1e3() {
  return; // 0x45f1e7: ret — eax not set: original returns caller's stale eax
}

// Original: sub_45f400 at 0x45f400
// Ctor: CList init on this. __fastcall (ecx = CList member, see header), plain `ret`. Returns this.
/** Initializes a list of pending reliable network messages and returns it. */
export function initReliableMessageList(list) {
  list.initList();                                    // 0x45f404..0x45f40a: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]; call sub_41f2b0
  return list;                                         // 0x45f40f: mov eax, [ebp-0x4]
}

// Original: sub_45f416 at 0x45f416
// Dtor: pop every item (deleting dtor on each), then CList destroy. __fastcall (ecx = CList member), plain `ret`.
/** Deletes every pending reliable message in the list, then destroys the list. */
export function destroyReliableMessageList(list) {
  const esi = list;                                    // 0x45f41b: mov esi, ecx
  let ebx = esi.navigate(0x4);                     // 0x45f41d..0x45f426: push 0x4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
  if (ebx !== 0) {                                    // 0x45f428..0x45f42a: test ebx, ebx; je 0x45f44e
    do {
      esi.removeCurrent();                                // 0x45f42c..0x45f42e: mov ecx, esi; call sub_41f670
      if (ebx !== 0) {                                // 0x45f433..0x45f435: test ebx, ebx; je 0x45f43f
        ebx.destroy(0x1);                    // 0x45f437..0x45f43d: push 0x1; mov ecx, ebx; edx = [ebx]; call [edx] (deleting dtor)
      }
      ebx = esi.navigate(0x4);                     // 0x45f43f..0x45f448: push 0x4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
    } while (ebx !== 0);                              // 0x45f44a..0x45f44c: test ebx, ebx; jne 0x45f42c
  }
  esi.destroyList();                                    // 0x45f44e..0x45f450: mov ecx, esi; call sub_41f2c7
  return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
}
