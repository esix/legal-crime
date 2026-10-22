// CStartNetScreen_part1.js — CStartNetScreen (no vtable, 0x2dc bytes; ctor sub_433db0), batch B_41f070.
// Layout: docs/specs/structs/_layouts.json "CStartNetScreen"; spec UIObjectsBig.md §CStartNetScreen (lines 534-627).
// Strict port of: sub_41f070, sub_433db0, sub_434260, sub_434322, sub_434340, sub_434366, sub_434420, sub_434440,
// sub_434460, sub_4345f1, sub_434700.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x20, +0xe8, +0x194 are nested CTextWidget2 objects, +0x234 a nested CTextWidget, +0xc8 a nested
//    CNameList_45c350, +0x288/+0x2a8/+0x2bc nested CList objects, +0x298 a nested SOCKADDR_IN (decision X4)
//    (all created by zeroInit at the allocation site, X2). `lea ecx,[this+off]` → `this.field_0xoff`.
//    The word at +0x29a is SOCKADDR_IN +0x2 (sin_port) → `this.field_0x298.field_0x2`.
//  - +0x190 and +0x27c are int16 fields (every access is 16-bit, UIObjectsBig.md "Overlapping access groups: None").
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_488c10 = char*[6] (_globals.md 0x488c10); G.data_4a13b4 = char[0x100] (_globals.md 0x4a13b4).
//  - 0x488a7c/0x488a80/0x488a84/0x488b50/0x488b9c/0x488ba0/0x488ba4 are read-only int32 image data (_globals.md
//    numeric table, no writer) → ro_i32. 0x488c28 (""), 0x488c29 ("Pics\StartNet.bmp"), 0x488c3b
//    ("Pics\StartNBu.bmp"), 0x488c4d ("Couldn't load surface") are image strings passed by VA (_globals.md B.4).
//  - Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject. sub_472c6e is the WSOCK32 #9 (htons) import thunk.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CStartNetScreen_part2.js — CStartNetScreen (no vtable, 0x2dc bytes; ctor sub_433db0), batch B_434720.
// Layout: docs/specs/structs/_layouts.json "CStartNetScreen"; spec UIObjectsBig.md §CStartNetScreen (lines 534-627).
// Strict port of: sub_434720.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x20, +0xe8, +0x194 are nested CTextWidget2 objects, +0x234 a nested CTextWidget, +0xc8 a nested
//    CNameList_45c350, +0x288/+0x2a8 nested CList objects (zeroInit'ed at the allocation site, X2).
//    `lea ecx,[this+off]` → `this.field_0xoff`. Local aliases of such addresses ([ebp-0x50], [ebp-0x2c], ...) are
//    the same nested object; `mov ecx,[alias]` of a scalar field alias re-reads the field.
//  - +0x190 is int16 (every access 16-bit; read here with movsx @0x4353df). +0xc4 / +0xe0 / +0x2d8 are uint32
//    fields (_layouts.json); the compares this function does on +0xe0 / +0x2d8 are signed (jle/jl/jge) and are
//    ported as `| 0` compares at those sites (§2 "Mixed signedness").
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_488c10 = char*[6] (_globals.md 0x488c10; [0x488c24] = G.data_488c10[5]);
//    G.data_4a13b4 = char[0x100] Uint8Array (_globals.md 0x4a13b4); G.data_488c64 = int32 cycle counter
//    (_globals.md 0x488c64, written only here). The word 0x476972 is the high half of the int32 property
//    G.data_476970 (_globals.md 0x476970: hi16 = word 0x476972) → hi16u / hi16s.
//  - 0x488a48..0x488bc0 are read-only int32 image data (_globals.json "mutable": false) → ro_i32. 0x488a48 is a
//    RECT-like table with stride 16 (_globals.json 0x488a48 "stride": 16). 0x488c68 ("%s/%s"), 0x488c6e
//    ("(%ld/%ld) %s"), 0x488c7b ("%s"), 0x488c7e ("%s (S)"), 0x488c85 ("%ld") are image strings passed by VA
//    (_globals.md B.4 rows 1898-1902).
//  - Win32 imports are host shims named after the import (§8; crt-library.md import table): IAT 0x401f58
//    CreateSolidBrush, 0x401f5c DeleteObject, 0x401f70 SelectObject, 0x401f74 GetTextExtentPoint32A,
//    0x401fdc FillRect.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CStartNetScreen_part3.js — CStartNetScreen (no vtable, 0x2dc bytes; ctor sub_433db0), batch B_435f75.
// Layout: docs/specs/structs/_layouts.json "CStartNetScreen"; spec UIObjectsBig.md §CStartNetScreen (lines 534-627).
// Strict port of: sub_435f75, sub_436502, sub_436560, sub_436674, sub_4366a5, sub_4368a0, sub_436ae2.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x20, +0xe8, +0x194 are nested CTextWidget2 objects, +0xc8 a nested CNameList_45c350, +0x288/+0x2a8/+0x2bc
//    nested CList objects, +0x298 a nested SOCKADDR_IN (decision X4). `lea ecx,[this+off]` → `this.field_0xoff`.
//    The word at +0x29a is SOCKADDR_IN +0x2 (sin_port) → `this.field_0x298.field_0x2`.
//  - +0x190 and +0x27c are int16 fields (UIObjectsBig.md "Overlapping access groups: None").
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0.
//  - 0x488a48.. (16-byte rows {x, y, x2, y2}, stride 0x10) and the scalars 0x488a78..0x488ba4 are read-only
//    image data (_globals.json "mutable": false) → ro_i32. Every compare on them is signed (jl/jg/jle).
//    0x488ca0 is the image string "%s: %s" (_globals.md line 1903), passed by VA.
//  - IAT 0x401f14 = KERNEL32 Sleep (crt-library.md import table) → Sleep host shim.
//  - sub_472c6e is the WSOCK32 #9 (htons) import thunk (_abi.json note).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, fieldPtr, hi16s, hi16u, i16, lo16u, localRef, ref, u16, ugt, ule, ult } from "../runtime/mem.js";
import { CreatePalette, CreateSolidBrush, DeleteObject, FillRect, GetNearestPaletteIndex, GetTextExtentPoint32A, SelectObject, Sleep } from "../runtime/win32.js";
import { sub_472c6e } from "./_stubs.js";
import { strcpy, strlen, memmove, sprintf, crtOperatorNew, crtOperatorDelete, memset } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { restoreAppSurfaces, drawShadowedTextAligned } from "./free_4167a0.js";
import { getGameRecordVersion, copyPacketPeerAddress } from "./free_41bf1c.js";
import { countPendingPackets, countLobbyPlayers, isServerEntrySelected, getPlayerInfoText, getWrappedLineCount, getWrappedLineText, getServerEntrySockAddr, setServerEntrySelected, appendErrorLog } from "./free_433b20.js";
import { initReliableMessageList, destroyReliableMessageList } from "./free_45dff0.js";
import { addPendingPacket, removeAckedPacket, resendDuePackets, initChatLineList, destroyChatLineList, addChatLine, sumChatLineCounts, iterateChatLines, hasChatMessageId, initPlayerList, destroyPlayerList, iteratePlayerList, addOrUpdatePlayer, pruneAbsentPlayers } from "./free_45f460.js";
// </imports>

// CStartNetScreen has no vtable; its member functions are methods of this class. zeroInit(obj, 'CStartNetScreen') gives an object its prototype.
export class CStartNetScreen {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_41f070 — PseudoC-result/sub_41f070.c; ghidra fcn.0041f070.c; disasm 0x41f070
    // Setter of +0x18c. __thiscall: ecx = this (spilled @0x41f074), one stack slot (ret 4 @0x41f086).
    // Returns s0 (eax = [ebp+0x8] @0x41f077).
    /** Stores the server-reported player count (+0x18c) shown on the screen; returns it. */
    setOnlinePlayerCount(playerCount: any): any {
      this.onlinePlayerCount = playerCount | 0;                          // 0x41f07d: mov [ecx+0x18c], eax
      return playerCount;                                         // 0x41f086: ret 0x4 (eax = s0)
    }

    // Port of sub_433db0 — PseudoC-result/sub_433db0.c; ghidra fcn.00433db0.c; disasm 0x433db0
    // ctor. __thiscall/fastcall: ecx = this (@0x433db9), plain `ret` (0x434223). Returns this (0x43421b).
    // Also fills the globals data_488c10..data_488c24 with strings group 0xe, idx 0..5.
    /** Ctor: builds widgets/lists, loads string table 0xe, sets scroll bars and default sockaddr port. */
    initStartNetScreen(): any {
      this.peerScrollBar.initTextWidget2();                         // 0x433dbb..0x433dbe: lea ecx, [ebx+0x20]; call sub_406996 (CTextWidget2 ctor)
      this.tickerNames.initNameList();                         // 0x433dc3..0x433dc9: lea ecx, [ebx+0xc8]; call sub_45c350
      this.serverScrollBar.initTextWidget2();                         // 0x433dce..0x433dd4: lea ecx, [ebx+0xe8]; call sub_406996
      this.lobbyScrollBar.initTextWidget2();                        // 0x433dd9..0x433ddf: lea ecx, [ebx+0x194]; call sub_406996
      this.chatInput.initTextWidget();                        // 0x433de4..0x433dea: lea ecx, [ebx+0x234]; call sub_4060a1 (CTextWidget ctor)
      initChatLineList(this.chatLines);                        // 0x433def..0x433df5: lea ecx, [ebx+0x288]; call sub_45f730 (CList init)
      initPlayerList(this.lobbyPlayers);                        // 0x433dfa..0x433e00: lea ecx, [ebx+0x2a8]; call sub_45fab8 (CList init)
      initReliableMessageList(this.pendingMessages);                        // 0x433e05..0x433e0b: lea ecx, [ebx+0x2bc]; call sub_45f400 (CList init)
      const edi = G.data_477994.getPeerList();              // 0x433e10..0x433e1b: ecx = [0x477994]; call sub_419120; mov edi, eax
      // 0x433e1d..0x433e8a: push idx; push 0xe; ecx = 0x4a0cc0; call sub_467000; mov [0x488c10 + 4*idx], eax (idx 0..5)
      G.data_488c10[0] = G.data_4a0cc0.getString(0xe, 0); // 0x433e1d..0x433e2b → [0x488c10]
      G.data_488c10[1] = G.data_4a0cc0.getString(0xe, 1); // 0x433e30..0x433e3e → [0x488c14]
      G.data_488c10[2] = G.data_4a0cc0.getString(0xe, 2); // 0x433e43..0x433e51 → [0x488c18]
      G.data_488c10[3] = G.data_4a0cc0.getString(0xe, 3); // 0x433e56..0x433e64 → [0x488c1c]
      G.data_488c10[4] = G.data_4a0cc0.getString(0xe, 4); // 0x433e69..0x433e77 → [0x488c20]
      G.data_488c10[5] = G.data_4a0cc0.getString(0xe, 5); // 0x433e7c..0x433e8a → [0x488c24]
      this.backgroundSurface = 0;                                  // 0x433e8f..0x433e91: xor ecx, ecx; mov [ebx], ecx
      this.buttonsSurface = 0;                                  // 0x433e93: mov [ebx+0x4], ecx
      this.palette = 0;                                  // 0x433e96: mov [ebx+0x8], ecx
      this.hoveredButton = -1;                                 // 0x433e99..0x433e9a: dec ecx; mov [ebx+0xc], ecx
      // 0x433e9d: lea edx, [ebx+0x10] (saved to [ebp-0x14] @0x433ec9; a local alias of &this->field_0x10)
      this.hasChosenSession = 0;                                 // 0x433ea0: mov dword [edx], 0x0
      this.isServerListOpen = 0;                                // 0x433ea6: mov dword [ebx+0x188], 0x0
      this.serverStatus = 0;                                // 0x433eb0: mov word [ebx+0x190], 0x0
      this.leaveState = -1;                               // 0x433eb9: mov [ebx+0x2d0], ecx (ecx = -1)
      this.chosenButton = -1;                               // 0x433ebf: mov [ebx+0x2d4], ecx (ecx = -1)
      let esi: any = edi.getFirstOrNextItem(1);                       // 0x433ec5..0x433ed1: push 0x1; ecx = edi; call sub_43e305; mov esi, eax
      // 0x433ed3..0x433edd: test esi, esi; je 0x433ee3; ecx = [ebp-0x14]; cmp dword [ecx], 0x0; je 0x434224
      if (esi !== 0 && this.hasChosenSession === 0) {
        // 0x434224..0x434227: mov ecx, [ebp-0x14]; mov [ebp-0x18], ecx (another alias of &this->field_0x10)
        for (;;) {
          // 0x43422a..0x434233: ecx = esi; call sub_419140; test eax, eax; je 0x43423e
          if (esi.isSessionChosen() !== 0) {
            this.hasChosenSession = 1;                           // 0x434235..0x434238: ecx = [ebp-0x18]; mov dword [ecx], 0x1
          }
          esi = edi.getFirstOrNextItem(0);                       // 0x43423e..0x434247: push 0x0; ecx = edi; call sub_43e305; mov esi, eax
          if (esi === 0) break;                           // 0x434249..0x43424b: test esi, esi; je 0x433ee3
          if (this.hasChosenSession !== 0) break;                // 0x434251..0x434257: cmp dword [ebx+0x10], 0x0; je 0x43422a; jmp 0x433ee3
        }
      }
      // 0x433ee3
      this.serverList = G.data_477994.getSessionList();         // 0x433ee3..0x433eee: ecx = [0x477994]; call sub_436c30; mov [ebx+0xe4], eax
      // 0x433ef4..0x433f01: ecx = [0x477994]; call sub_41ef30; test eax, eax; je 0x433f0c
      if (G.data_477994.hasServerReply() !== 0) {
        this.hasServerReply = 1;                               // 0x433f03: mov dword [ebx+0x14], 0x1
      } else {
        this.hasServerReply = 0;                               // 0x433f0c: mov dword [ebx+0x14], 0x0
      }
      this.silentTickCount = 0;                                 // 0x433f13..0x433f15: xor eax, eax; mov [ebx+0x18], eax
      this.isUnreachableWindowShown = 0;                                 // 0x433f18: mov [ebx+0x1c], eax
      const var_10 = this.peerScrollBar;                      // 0x433f1c..0x433f1f: lea ecx, [ebx+0x20]; mov [ebp-0x10], ecx
      var_10.setMaxValue(0);                              // 0x433f1b..0x433f22: push eax(0); call sub_418f40
      var_10.setValue(0);                              // 0x433f27..0x433f2c: push 0x0; ecx = [ebp-0x10]; call sub_418f60
      var_10.setStep(7);                              // 0x433f31..0x433f36: push 0x7; call sub_418f80
      var_10.setVertical(1);                              // 0x433f3b..0x433f40: push 0x1; call sub_418fa0
      // 0x433f45..0x433f6b: push 1; push [0x488a84]+0x8; push [0x488a80]+0x19; push [0x488a7c]; push [0x488a80]+0x5;
      //                     ecx = [ebp-0x10]; call sub_406d24
      var_10.setBarRect((ro_i32(0x488a80) + 0x5) | 0, ro_i32(0x488a7c), (ro_i32(0x488a80) + 0x19) | 0,
        (ro_i32(0x488a84) + 0x8) | 0, 1);
      // 0x433f70..0x433f81: push 0x14; push 0x136; push 0x0; push 0x122; call sub_406db0
      var_10.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      // 0x433f86..0x433f99: push 0x14; push 0x14; push 0x10e; push 0x0; push 0xfa; call sub_406e32
      var_10.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      // 0x433f9e..0x433fb1: push 0x14; push 0x14; push 0x14a; push 0x0; push 0x136; call sub_406ed0
      var_10.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.tickerX = ro_i32(0x488b50);                  // 0x433fb6..0x433fbb: mov eax, [0x488b50]; mov [ebx+0xc0], eax
      this.tickerCharIndex = 0;                                 // 0x433fc1: mov dword [ebx+0xc4], 0x0
      // 0x433fcb..0x433fd8: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_436c50
      const eax_cfg = G.data_477994.getConfig().getLocalAddress();
      if (cbyte(eax_cfg, 0) !== 0) {                      // 0x433fdd..0x433fe0: cmp byte [eax], 0x0; je 0x434000
        // 0x433fe2..0x433ffb: push 0x6; push 0xe; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x4a13b4;
        //                     call sub_469210 (strcpy); add esp, 0x8
        // UNVERIFIED: original can overflow 0x4a13b4 (char[0x100]) here (decision X8: unbounded strcpy)
        strcpy(G.data_4a13b4, G.data_4a0cc0.getString(0xe, 6));
      } else {
        // 0x434000..0x434016: lea ecx, [ebx+0xc8]; call sub_45c472; push eax; push 0x4a13b4; call sub_469210 (strcpy);
        //                     add esp, 0x8
        // UNVERIFIED: original can overflow 0x4a13b4 (char[0x100]) here (decision X8: unbounded strcpy)
        strcpy(G.data_4a13b4, this.tickerNames.getCurrentName());
      }
      this.animFrame = 0;                                 // 0x434019..0x43401b: xor eax, eax; mov [ebx+0xdc], eax
      this.lastAnimTick = readTickCount() >>> 0;                // 0x434021..0x434026: call sub_408b87; mov [ebx+0xe0], eax
      const var_c = this.serverScrollBar;                       // 0x43402e..0x434034: lea ecx, [ebx+0xe8]; mov [ebp-0xc], ecx
      var_c.setMaxValue(0);                               // 0x43402c..0x434037: push 0x0; call sub_418f40
      var_c.setValue(0);                               // 0x43403c..0x434041: push 0x0; ecx = [ebp-0xc]; call sub_418f60
      var_c.setStep(7);                               // 0x434046..0x43404b: push 0x7; call sub_418f80
      var_c.setVertical(1);                               // 0x434050..0x434055: push 0x1; call sub_418fa0
      // 0x43405a..0x43407d: push 1; push [0x488ba4]; push [0x488ba0]+0x17; push [0x488b9c]; push [0x488ba0]+0x3;
      //                     ecx = [ebp-0xc]; call sub_406d24
      var_c.setBarRect((ro_i32(0x488ba0) + 0x3) | 0, ro_i32(0x488b9c), (ro_i32(0x488ba0) + 0x17) | 0, ro_i32(0x488ba4),
        1);
      // 0x434082..0x434093: push 0x14; push 0x136; push 0x0; push 0x122; call sub_406db0
      var_c.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      // 0x434098..0x4340ab: push 0x14; push 0x14; push 0x10e; push 0x0; push 0xfa; call sub_406e32
      var_c.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      // 0x4340b0..0x4340c3: push 0x14; push 0x14; push 0x14a; push 0x0; push 0x136; call sub_406ed0
      var_c.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.onlinePlayerCount = 0;                                // 0x4340c8: mov dword [ebx+0x18c], 0x0
      // 0x4340d2..0x4340dd: push 0x10; push 0x0; lea eax, [ebx+0x298]; push eax; call sub_46b37c (memset; popped @0x434218)
      memset(this.hostSockAddr, 0, 0x10);
      // 0x4340e2..0x4340ec: push 0x31df; call sub_472c6e (htons); mov word [ebx+0x29a], ax (SOCKADDR_IN sin_port)
      this.hostSockAddr.field_0x2 = sub_472c6e(0x31df) & 0xffff;
      const var_8 = this.lobbyScrollBar;                      // 0x4340f5..0x4340fb: lea ecx, [ebx+0x194]; mov [ebp-0x8], ecx
      var_8.setMaxValue(0);                               // 0x4340f3..0x4340fe: push 0x0; call sub_418f40
      var_8.setValue(0);                               // 0x434103..0x434108: push 0x0; ecx = [ebp-0x8]; call sub_418f60
      var_8.setStep(6);                               // 0x43410d..0x434112: push 0x6; call sub_418f80
      var_8.setVertical(1);                               // 0x434117..0x43411c: push 0x1; call sub_418fa0
      // 0x434121..0x434137: push 1; push 0x138; push 0xed; push 0x6d; push 0xd9; ecx = [ebp-0x8]; call sub_406d24
      var_8.setBarRect(0xd9, 0x6d, 0xed, 0x138, 1);
      // 0x43413c..0x43414d: push 0x14; push 0x136; push 0x0; push 0x122; call sub_406db0
      var_8.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      // 0x434152..0x434165: push 0x14; push 0x14; push 0x10e; push 0x0; push 0xfa; call sub_406e32
      var_8.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      // 0x43416a..0x43417d: push 0x14; push 0x14; push 0x14a; push 0x0; push 0x136; call sub_406ed0
      var_8.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      const var_4 = this.chatInput;                      // 0x434197..0x43419d: lea ecx, [ebx+0x234]; mov [ebp-0x4], ecx
      // 0x434182..0x4341a0: push 0x18; push 0x66; push 0x209; push 0x11b; push 0xf3; push 0x4f; call sub_4068a6
      var_4.initLayout(0x4f, 0xf3, 0x11b, 0x209, 0x66, 0x18);
      var_4.setScrollWhenFull(0);                               // 0x4341a5..0x4341aa: push 0x0; ecx = [ebp-0x4]; call sub_418fc0
      var_4.setText(0x488c28);                        // 0x4341af..0x4341b7: push 0x488c28 ("", _globals.md 0x488c28); call sub_406960
      var_4.setFocused(0);                               // 0x4341bc..0x4341c1: push 0x0; call sub_4072e0 (al result unused)
      var_4.setNextWidget(var_4);                           // 0x4341c6..0x4341cc: eax = [ebp-0x4]; push eax; ecx = eax; call sub_418fe0
      var_4.setPrevWidget(var_4);                           // 0x4341d1..0x4341d7: eax = [ebp-0x4]; push eax; ecx = eax; call sub_419000
      this.keepaliveCounter = 0;                                // 0x4341dc: mov dword [ebx+0x280], 0x0
      this.joinedSlot = -1;                               // 0x4341e6: mov word [ebx+0x27c], 0xffff (int16 −1)
      this.pruneCounter = 0;                                // 0x4341ef: mov dword [ebx+0x284], 0x0
      this.messageSequence = 0;                                // 0x4341f9: mov dword [ebx+0x2b8], 0x0
      this.lastKeepaliveTick = 0;                                // 0x434203: mov dword [ebx+0x2cc], 0x0
      this.serverSelectTick = readTickCount() >>> 0;               // 0x43420d..0x434212: call sub_408b87; mov [ebx+0x2d8], eax
      // 0x434218: add esp, 0xc (pops the memset arguments pushed @0x4340d2..0x4340dc)
      return this;                                         // 0x43421b: mov eax, ebx
    }

    // Port of sub_434260 — PseudoC-result/sub_434260.c; ghidra fcn.00434260.c; disasm 0x434260
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x434265), plain `ret` (0x434321). Releases both surfaces and the
    // palette, then destroys the embedded lists, widgets and the name list. Returns sub_406a34's eax.
    /** Dtor: releases surfaces and palette, destroys embedded lists, widgets and the name list. */
    destroyStartNetScreen(): any {
      const esi = G.data_477994.getPrimarySurface();              // 0x434267..0x434272: ecx = [0x477994]; call sub_407800; mov esi, eax
      G.data_477994.setFocusedWidget(0);                       // 0x434274..0x43427c: push 0x0; ecx = [0x477994]; call sub_4072c0
      let ecx: any = this.backgroundSurface;                            // 0x434281: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x434283..0x434285: test ecx, ecx; je 0x434293
        ecx.release();                             // 0x434287..0x43428a: push ecx; call [[ecx]+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x43428d: mov dword [ebx], 0x0
      }
      ecx = this.buttonsSurface;                                // 0x434293: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x434296..0x434298: test ecx, ecx; je 0x4342a7
        ecx.release();                             // 0x43429a..0x43429d: push ecx; call [[ecx]+0x8] (Release)
        this.buttonsSurface = 0;                                // 0x4342a0: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x4342a7..0x4342ab: cmp dword [ebx+0x8], 0x0; je 0x4342c9
        if (esi !== 0) {                                  // 0x4342ad..0x4342af: test esi, esi; je 0x4342b9
          esi.setPalette(0);                       // 0x4342b1..0x4342b6: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x4342b9: mov eax, [ebx+0x8]
        eax.release();                             // 0x4342bc..0x4342bf: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x4342c2: mov dword [ebx+0x8], 0x0
      }
      destroyReliableMessageList(this.pendingMessages);                        // 0x4342c9..0x4342cf: lea ecx, [ebx+0x2bc]; call sub_45f416 (list destroy)
      destroyPlayerList(this.lobbyPlayers);                        // 0x4342d4..0x4342da: lea ecx, [ebx+0x2a8]; call sub_45fad0 (list destroy)
      destroyChatLineList(this.chatLines);                        // 0x4342df..0x4342e5: lea ecx, [ebx+0x288]; call sub_45f746 (list destroy)
      this.chatInput.destructTextBox();                        // 0x4342ea..0x4342f0: lea ecx, [ebx+0x234]; call sub_406114 (CTextWidget dtor)
      this.lobbyScrollBar.destructSlider();                        // 0x4342f5..0x4342fb: lea ecx, [ebx+0x194]; call sub_406a34 (CTextWidget2 dtor)
      this.serverScrollBar.destructSlider();                         // 0x434300..0x434306: lea ecx, [ebx+0xe8]; call sub_406a34
      this.tickerNames.destroyNameList();                         // 0x43430b..0x434311: lea ecx, [ebx+0xc8]; call sub_45c400 (name list destroy)
      return this.peerScrollBar.destructSlider();                  // 0x434316..0x434319: lea ecx, [ebx+0x20]; call sub_406a34 (eax = its result)
    }

    // Port of sub_434322 — PseudoC-result/sub_434322.c; ghidra fcn.00434322.c; disasm 0x434322
    // __thiscall: ecx = this (spilled @0x434326), plain `ret` (0x434339). Sets +0x2d4 = −1. Returns this
    // (eax = [ebp-0x4] @0x434329).
    /** Resets the chosen menu button (+0x2d4) to -1; returns this. */
    clearChosenButton(): any {
      this.chosenButton = -1;                               // 0x43432c: mov dword [eax+0x2d4], 0xffffffff
      return this;
    }

    // Port of sub_434366 — PseudoC-result/sub_434366.c; ghidra fcn.00434366.c; disasm 0x434366
    // __thiscall: ecx = this (@0x43436f), plain `ret` (0x43441e). If the text input (+0x234) holds a non-empty string,
    // builds a CBuffer256 message from it and queues it in +0x2bc; then clears the text input. Returns sub_406960's eax.
    /** Queues the typed chat text as a reliable msg 0x3f to the joined host, then clears the input. */
    sendChatInput(): any {
      const edi = this.chatInput.getText();            // 0x434371..0x43437c: lea ecx, [esi+0x234]; call sub_414e00; mov edi, eax
      const var_8 = G.data_477994.getConfig();            // 0x43437e..0x434389: ecx = [0x477994]; call sub_414b40; mov [ebp-0x8], eax
      G.data_477994.getListCommunication();                          // 0x43438c..0x434392: ecx = [0x477994]; call sub_419160 (result unused)
      if (cbyte(edi, 0) !== 0) {                          // 0x434397..0x43439a: cmp byte [edi], 0x0; je 0x434408
        // 0x43439c..0x4343a9: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
        let ebx: any = zeroInit(crtOperatorNew(0x11c), 'CBuffer256'); // decision X2: new memory is zero-filled
        if (ebx !== 0) {                                  // 0x4343ab..0x4343ad: test ebx, ebx; je 0x4343b8
          ebx = ebx.initBuffer256();                          // 0x4343af..0x4343b6: ecx = ebx; call sub_43e618 (CBuffer256 ctor); mov ebx, eax
        }
        if (ebx !== 0) {                                  // 0x4343b8..0x4343ba: test ebx, ebx; je 0x434408
          const var_4 = this.nextMessageSequence();                  // 0x4343bc..0x4343c3: ecx = esi; call sub_434440; mov [ebp-0x4], eax
          // Stack sharing (_abi.md §8 row sub_434366 @0x4343e6): `push edi` @0x4343c6 and `push eax` @0x4343cf stay on
          // the stack across sub_41eeb0 / sub_414e20 (both take ecx only) and become slots s4 / s3 of sub_43eae0.
          const eax_41eeb0 = var_8.getLocationName();           // 0x4343c6..0x4343ca: push edi; ecx = [ebp-0x8]; call sub_41eeb0
          const eax_414e20 = var_8.getPlayerName();           // 0x4343cf..0x4343d3: push eax; ecx = [ebp-0x8]; call sub_414e20
          // 0x4343d8..0x4343e6: push eax; movsx ecx, word [esi+0x27c]; push ecx; push [ebp-0x4]; ecx = ebx; call sub_43eae0
          ebx.buildMsg3fPlayerInfo(var_4, i16(this.joinedSlot), eax_414e20, eax_41eeb0, edi);
          ebx.setPeerAddress(this.hostSockAddr);               // 0x4343eb..0x4343f4: lea ecx, [esi+0x298]; push ecx; ecx = ebx; call sub_4191e0
          // 0x4343f9..0x434403: push [ebp-0x4]; push ebx; lea ecx, [esi+0x2bc]; call sub_45f460
          addPendingPacket(this.pendingMessages, ebx, var_4);
        }
      }
      // 0x434408..0x434413: push 0x488c28 ("", _globals.md 0x488c28); lea ecx, [esi+0x234]; call sub_406960
      return this.chatInput.setText(0x488c28);
    }

    // Port of sub_434420 — PseudoC-result/sub_434420.c; ghidra fcn.00434420.c; disasm 0x434420
    // __thiscall: ecx = this (spilled @0x434424), plain `ret` (0x43443d). Clears the text input (+0x234).
    // Returns sub_406960's eax.
    /** Clears the chat text input widget (+0x234). */
    clearChatInput(): any {
      // 0x434427..0x434435: push 0x488c28 ("", _globals.md 0x488c28); ecx = [ebp-0x4] + 0x234; call sub_406960
      return this.chatInput.setText(0x488c28);
    }

    // Port of sub_434440 — PseudoC-result/sub_434440.c; ghidra fcn.00434440.c; disasm 0x434440
    // __thiscall: ecx = this (spilled @0x434444), plain `ret` (0x43445b). Returns +0x2b8, then increments it.
    /** Returns the outgoing message sequence counter (+0x2b8) and post-increments it. */
    nextMessageSequence(): any {
      const edx = this.messageSequence;                        // 0x43444a: mov edx, [eax+0x2b8]
      this.messageSequence = (this.messageSequence + 1) | 0;        // 0x434450: inc dword [eax+0x2b8]
      return edx;                                         // 0x434456: mov eax, edx
    }

    // Port of sub_434460 — PseudoC-result/sub_434460.c; ghidra fcn.00434460.c; disasm 0x434460
    // Loader. __thiscall: ecx = this (@0x434468), plain `ret` (0x4344d7/0x4345c9/0x4345f0).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\StartNet.bmp into +0x0 and
    // Pics\StartNBu.bmp into +0x4, sets the buttons' colour key and hands +0x4 to the three scroll widgets.
    // Returns 1, or 0 on failure.
    /** Loads StartNet.bmp and StartNBu.bmp surfaces and hands buttons to scroll bars; 1 on success. */
    loadScreenSurfaces(): any {
      const var_28 = zeroInit({}, 'CDib');                // [ebp-0x28] stack CDib (decision X2 for stack-local structs)
      var_28.initDib();                                 // 0x43446a..0x43446d: lea ecx, [ebp-0x28]; call sub_407d50 (CDib ctor)
      const var_20 = zeroInit({}, 'CDib');                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
      var_20.initDib();                                 // 0x434472..0x434475: lea ecx, [ebp-0x20]; call sub_407d50 (CDib ctor)
      const var_18 = G.data_477994.getPrimarySurface();           // 0x43447a..0x434485: ecx = [0x477994]; call sub_407800; mov [ebp-0x18], eax
      const var_10 = G.data_477994.getDirectDraw();           // 0x434488..0x434493: ecx = [0x477994]; call sub_407820; mov [ebp-0x10], eax
      const eax = this.palette;                          // 0x434496: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x434499..0x43449b: test eax, eax; je 0x434523
        var_18.setPalette(eax);                 // 0x4344a1..0x4344aa: push eax; push [ebp-0x18]; call [[ecx]+0x7c] (SetPalette)
        // 0x4344ad..0x4344ba: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x4344b2). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x4344bc..0x4344be: test esi, esi; jne 0x4344d8
          var_20.destructDib();                             // 0x4344c0..0x4344c3: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
          var_28.destructDib();                             // 0x4344c8..0x4344cb: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x4344d0: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x4344d8: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x4344dd: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x4344f0: mov ecx, [ebx+0x8]
        // 0x4344e3..0x4344f6: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
        const var_14 = CreatePalette(esi);                // 0x4344f9..0x434500: push esi; call [0x401f50] CreatePalette; mov [ebp-0x14], eax
        crtOperatorDelete(esi);                                  // 0x434503..0x434504: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_14, 0x24a374f);        // 0x434509..0x434511: push 0x24a374f; push [ebp-0x14]; call [0x401f54] (result unused)
        DeleteObject(var_14);                             // 0x434517..0x43451a: push [ebp-0x14]; call [0x401f5c] DeleteObject
        // 0x434520: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x434523..0x434534: push 0; push 0; push 0x488c29 ("Pics\StartNet.bmp", _globals.md B.4); push [ebp-0x10];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, passed literally per _abi.json s0..s3)
      let eax_6: any = ddLoadBitmap(var_10, 0x488c29, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x434537: mov [ebx], eax
      if (eax_6 !== 0) {                                  // 0x434539..0x43453b: test eax, eax; je 0x4345ca
        // 0x434541..0x434552: push 0; push 0; push 0x488c3b ("Pics\StartNBu.bmp", _globals.md B.4); push [ebp-0x10];
        //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
        eax_6 = ddLoadBitmap(var_10, 0x488c3b, 0, 0);
        // 0x434555..0x43455c: lea ecx, [ebx+0x4]; mov [ecx], eax; mov [ebp-0x4], ecx ([ebp-0x4] = &this->field_0x4)
        this.buttonsSurface = eax_6;
        if (eax_6 !== 0) {                                // 0x43455a / 0x43455f: test eax, eax; je 0x4345ca
          // 0x434561..0x434571: push 0x121; push 0x18c; push eax; call sub_407d14; add esp, 0xc
          const eax_7 = getSurfacePixel(eax_6, 0x18c, 0x121);
          // 0x434574..0x43457a: push eax; eax = [ebp-0x4]; push dword [eax] (+0x4); call sub_407ce7 (popped @0x4345bc)
          ddSetColorKey(this.buttonsSurface, eax_7);
          this.peerScrollBar.setSourceSurface(this.buttonsSurface);      // 0x43457f..0x434587: push [[ebp-0x4]]; lea ecx, [ebx+0x20]; call sub_406f74
          this.serverScrollBar.setSourceSurface(this.buttonsSurface);      // 0x43458c..0x434597: push [[ebp-0x4]]; lea ecx, [ebx+0xe8]; call sub_406f74
          this.lobbyScrollBar.setSourceSurface(this.buttonsSurface);     // 0x43459c..0x4345a7: push [[ebp-0x4]]; lea ecx, [ebx+0x194]; call sub_406f74
          var_20.destructDib();                             // 0x4345ac..0x4345af: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
          var_28.destructDib();                             // 0x4345b4..0x4345b7: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
          // 0x4345bc: add esp, 0x8 (pops the sub_407ce7 arguments)
          return 1;                                       // 0x4345bf: mov eax, 0x1
        }
      }
      // 0x4345ca..0x4345d1: push 0; push 0x488c4d ("Couldn't load surface", _globals.md B.4); call sub_437280
      appendErrorLog(0x488c4d, 0);
      var_20.destructDib();                                 // 0x4345d6..0x4345d9: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
      var_28.destructDib();                                 // 0x4345de..0x4345e1: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
      // 0x4345e6: add esp, 0x8 (pops the sub_437280 arguments)
      return 0;                                           // 0x4345e9: xor eax, eax
    }

    // Port of sub_4345f1 — PseudoC-result/sub_4345f1.c; ghidra fcn.004345f1.c; disasm 0x4345f1
    // __thiscall: ecx = this (@0x4345f7), plain `ret` (0x434617/0x43467d/0x4346ea/0x4346fa).
    // State machine on +0x2d0 (−1/0/1) while +0x27c >= 0: state 0 queues a new CBuffer256 message in +0x2bc (state 1 if
    // that fails); state 1 waits until +0x2bc has entries, then resets +0x288, +0x27c, the sockaddr +0x298 and the state.
    // Returns the eax left by the last instruction on each path (_abi.json returns_detail):
    //  0x434617: sub_408b87's result; 0x43467d: +0x2d0 value / sub_436c90's result / sub_472c6e's result;
    //  0x4346ea: the virtual call's result (or sub_45f460's when esi == 0); 0x4346fa: 0.
    /** Leave state machine: queues msg 0x3d, then once acked resets chat, slot and host sockaddr. */
    stepLeaveGameHandshake(): any {
      let eax: any = readTickCount();                             // 0x4345f9: call sub_408b87
      // 0x4345fe..0x434606: cmp word [ebx+0x27c], 0x0; jns 0x434618 (sign of the 16-bit value)
      if (i16(this.joinedSlot) < 0) {
        this.leaveState = -1;                             // 0x434608: mov dword [ebx+0x2d0], 0xffffffff
        return eax;                                       // 0x434617: ret (eax = sub_408b87 result)
      }
      eax = this.leaveState;                              // 0x434618: mov eax, [ebx+0x2d0]
      if (eax !== 0) {                                    // 0x43461e..0x434620: test eax, eax; je 0x43467e
        if (eax !== 1) {                                  // 0x434622..0x434625: cmp eax, 0x1; jne 0x434678
          return eax;                                     // 0x43467d: ret
        }
        eax = countPendingPackets(this.pendingMessages);                // 0x434627..0x43462d: lea ecx, [ebx+0x2bc]; call sub_436c90
        if ((eax | 0) <= 0) {                             // 0x434632..0x434634: test eax, eax; jle 0x434678 (signed)
          return eax;                                     // 0x43467d: ret
        }
        this.chatLines.deleteAllItems();                      // 0x434636..0x43463c: lea ecx, [ebx+0x288]; call sub_45f8b8
        this.joinedSlot = -1;                             // 0x434641: mov word [ebx+0x27c], 0xffff (int16 −1)
        // 0x43464a..0x434655: push 0x10; push 0x0; lea eax, [ebx+0x298]; push eax; call sub_46b37c (memset; popped @0x434675)
        memset(this.hostSockAddr, 0, 0x10);
        eax = sub_472c6e(0x31df);                         // 0x43465a..0x43465f: push 0x31df; call sub_472c6e (htons)
        this.hostSockAddr.field_0x2 = eax & 0xffff;         // 0x434664: mov word [ebx+0x29a], ax (SOCKADDR_IN sin_port)
        this.leaveState = -1;                             // 0x43466b: mov dword [ebx+0x2d0], 0xffffffff
        // 0x434675: add esp, 0xc (pops the memset arguments)
        return eax;                                       // 0x43467d: ret (eax = sub_472c6e result)
      }
      // 0x43467e..0x43468b: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
      let esi: any = zeroInit(crtOperatorNew(0x11c), 'CBuffer256'); // decision X2: new memory is zero-filled
      eax = esi;
      if (esi !== 0) {                                    // 0x43468d..0x43468f: test esi, esi; je 0x43469a
        eax = esi.initBuffer256();                            // 0x434691..0x434693: ecx = esi; call sub_43e618 (CBuffer256 ctor)
        esi = eax;                                        // 0x434698: mov esi, eax
      }
      if (esi !== 0) {                                    // 0x43469a..0x43469c: test esi, esi; je 0x4346eb
        const var_4 = this.nextMessageSequence();                    // 0x43469e..0x4346a5: ecx = ebx; call sub_434440; mov [ebp-0x4], eax
        // 0x4346a8: call sub_436c70 — ecx is still ebx: sub_434440 only spills ecx to its frame (0x434444) and never
        // writes it, so the ecx this call receives is the ecx set @0x43469e.
        const eax_c70 = this.getJoinedSlot();
        // 0x4346ad..0x4346b3: push eax; push [ebp-0x4]; ecx = esi; call sub_43ee10 (returns none; eax not used)
        esi.buildMsg3d(var_4, eax_c70);
        esi.setPeerAddress(this.hostSockAddr);                 // 0x4346b8..0x4346c1: lea ecx, [ebx+0x298]; push ecx; ecx = esi; call sub_4191e0
        // 0x4346c6..0x4346d0: push [ebp-0x4]; push esi; lea ecx, [ebx+0x2bc]; call sub_45f460
        eax = addPendingPacket(this.pendingMessages, esi, var_4);
        if (eax !== 0) {                                  // 0x4346d5..0x4346d7: test eax, eax; je 0x4346eb
          if (esi !== 0) {                                // 0x4346d9..0x4346db: test esi, esi; je 0x4346e5
            // 0x4346dd..0x4346e3: push 0x1; ecx = esi; eax = [esi]; call [eax] (CBuffer256 vtable slot 0x0)
            eax = esi.destroy(1);
          }
          return eax;                                     // 0x4346ea: ret
        }
      }
      this.leaveState = 1;                                // 0x4346eb: mov dword [ebx+0x2d0], 0x1
      return eax;                                         // 0x4346fa: ret (eax = 0 on both paths here)
    }

    // Port of sub_434700 — PseudoC-result/sub_434700.c; ghidra fcn.00434700.c; disasm 0x434700
    // __thiscall: ecx = this (spilled @0x434704), plain `ret` (0x434718). Returns sub_45f540(+0x2bc)'s eax.
    /** Runs the resend check on every queued reliable outgoing message (+0x2bc). */
    resendPendingMessages(): any {
      return resendDuePackets(this.pendingMessages);               // 0x434707..0x434710: ecx = [ebp-0x4] + 0x2bc; call sub_45f540
    }

    // Port of sub_434720 — PseudoC-result/sub_434720.c; ghidra fcn.00434720.c; disasm 0x434720
    // Per-frame draw/update of the "start network game" screen. __thiscall/fastcall: ecx = this (@0x43472c, mov edi, ecx),
    // plain `ret` (0x434906 / 0x43554f / 0x435558). Returns 3 when the back buffer or a surface is missing (al = 3 with
    // eax zeroed @0x4348cb), else +0x2d4 when +0x2d0 < 0 after sub_4345f1, else 0.
    /** Per-frame draw of session list, players, chat and buttons; returns chosen button or 0/3. */
    updateAndDraw(): any {
      const var_1ac = G.data_477994.getBackBuffer();          // 0x43472e..0x434739: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x1ac], eax (back buffer)
      const var_7c = G.data_477994.getPeerList();           // 0x43473f..0x43474a: ecx = [0x477994]; call sub_419120; mov [ebp-0x7c], eax
      const var_70 = G.data_477994.getPacketQueue();           // 0x43474d..0x434758: ecx = [0x477994]; call sub_426a50; mov [ebp-0x70], eax
      let var_1a0: any;                                        // [ebp-0x1a0] int32 scratch
      let eax: any;

      // ---- scroll bar #1 (+0x20) range from sub_436cb0(var_7c) ----
      // 0x43475b..0x434766: ecx = [ebp-0x7c]; call sub_436cb0; cmp eax, 0x8; jle 0x4347a5 (signed)
      if ((var_7c.getItemCount() | 0) > 8) {
        eax = (var_7c.getItemCount() + -0x8) | 0;            // 0x434768..0x434770: ecx = [ebp-0x7c]; call sub_436cb0; add eax, -0x8
        var_1a0 = eax;                                    // 0x434773: mov [ebp-0x1a0], eax
        const var_50 = this.peerScrollBar;                    // 0x43477a..0x43477d: lea ecx, [edi+0x20]; mov [ebp-0x50], ecx
        var_50.setMaxValue(eax);                          // 0x434779..0x434780: push eax; call sub_418f40
        // 0x434785..0x434793: ecx = [ebp-0x50]; call sub_419060; cmp eax, [ebp-0x1a0]; jle 0x4347bc (signed)
        if ((var_50.getValue() | 0) > var_1a0) {
          var_50.setValue(var_1a0);                    // 0x434795..0x43479e: push [ebp-0x1a0]; ecx = [ebp-0x50]; call sub_418f60
        }
      } else {
        const var_4c = this.peerScrollBar;                    // 0x4347a7..0x4347aa: lea ecx, [edi+0x20]; mov [ebp-0x4c], ecx
        var_4c.setValue(0);                            // 0x4347a5..0x4347ad: push 0x0; call sub_418f60
        var_4c.setMaxValue(0);                            // 0x4347b2..0x4347b7: push 0x0; ecx = [ebp-0x4c]; call sub_418f40
      }
      this.peerScrollBar.autoRepeatPressedButton();                         // 0x4347bc..0x4347bf: lea ecx, [edi+0x20]; call sub_407228

      // ---- scroll bar #2 (+0xe8) range from sub_436cd0(+0xe4) ----
      // 0x4347c4..0x4347d2: ecx = [edi+0xe4]; call sub_436cd0; cmp eax, 0xd; jle 0x434817 (signed)
      // X5: +0xe4 points to CAppSub10810 (CList at +0, held as field_0x0); sub_436cd0 is CList-typed → field_0x0
      if ((this.serverList.field_0x0.getCountSigned() | 0) > 0xd) {
        eax = (this.serverList.field_0x0.getCountSigned() + -0xd) | 0; // 0x4347d4..0x4347df: ecx = [edi+0xe4]; call sub_436cd0; add eax, -0xd
        var_1a0 = eax;                                    // 0x4347e2: mov [ebp-0x1a0], eax
        const var_48 = this.serverScrollBar;                    // 0x4347e9..0x4347ef: lea ecx, [edi+0xe8]; mov [ebp-0x48], ecx
        var_48.setMaxValue(eax);                          // 0x4347e8..0x4347f2: push eax; call sub_418f40
        // 0x4347f7..0x434805: ecx = [ebp-0x48]; call sub_419060; cmp eax, [ebp-0x1a0]; jle 0x434831 (signed)
        if ((var_48.getValue() | 0) > var_1a0) {
          var_48.setValue(var_1a0);                    // 0x434807..0x434810: push [ebp-0x1a0]; ecx = [ebp-0x48]; call sub_418f60
        }
      } else {
        const var_44 = this.serverScrollBar;                    // 0x434819..0x434822: lea ecx, [edi+0xe8]; mov [ebp-0x44], ecx
        var_44.setValue(0);                            // 0x434817..0x434822: push 0x0; call sub_418f60
        var_44.setMaxValue(0);                            // 0x434827..0x43482c: push 0x0; ecx = [ebp-0x44]; call sub_418f40
      }
      this.serverScrollBar.autoRepeatPressedButton();                         // 0x434831..0x434837: lea ecx, [edi+0xe8]; call sub_407228

      // ---- scroll bar #3 (+0x194) range from sub_436cf0(+0x2a8) ----
      eax = (countLobbyPlayers(this.lobbyPlayers) + -0xc) | 0;     // 0x43483c..0x434847: lea ecx, [edi+0x2a8]; call sub_436cf0; add eax, -0xc
      var_1a0 = eax;                                      // 0x43484a: mov [ebp-0x1a0], eax
      if (eax > 0) {                                      // 0x434850..0x434852: test eax, eax; jle 0x434883 (signed)
        const var_40 = this.lobbyScrollBar;                   // 0x434855..0x43485b: lea ecx, [edi+0x194]; mov [ebp-0x40], ecx
        var_40.setMaxValue(eax);                          // 0x434854..0x43485e: push eax; call sub_418f40
        // 0x434863..0x434871: ecx = [ebp-0x40]; call sub_419060; cmp eax, [ebp-0x1a0]; jle 0x43489d (signed)
        if ((var_40.getValue() | 0) > var_1a0) {
          var_40.setValue(var_1a0);                    // 0x434873..0x43487c: push [ebp-0x1a0]; ecx = [ebp-0x40]; call sub_418f60
        }
      } else {
        const var_3c = this.lobbyScrollBar;                   // 0x434885..0x43488b: lea ecx, [edi+0x194]; mov [ebp-0x3c], ecx
        var_3c.setMaxValue(0);                            // 0x434883..0x43488e: push 0x0; call sub_418f40
        var_3c.setValue(0);                            // 0x434893..0x434898: push 0x0; ecx = [ebp-0x3c]; call sub_418f60
      }
      this.lobbyScrollBar.autoRepeatPressedButton();                        // 0x43489d..0x4348a3: lea ecx, [edi+0x194]; call sub_407228

      // ---- blink cycle counter data_488c64 ----
      // 0x4348a8..0x4348bb: call sub_408b87; ecx = [edi+0x2d8] + 0x2710; cmp eax, ecx; jl 0x435559 (signed)
      if ((readTickCount() | 0) < ((this.serverSelectTick + 0x2710) | 0)) {
        // 0x435559..0x43556b: lea ecx, [edi+0x2a8]; call sub_436cf0; mov ecx, 0x1; cmp eax, ecx; jl 0x435582 (signed)
        // 0x43556d..0x435580: call sub_408b87; ecx = [edi+0x2d8] + 0x3e8; cmp eax, ecx; jge 0x4355a0 (signed)
        if ((countLobbyPlayers(this.lobbyPlayers) | 0) >= 1 && (readTickCount() | 0) >= ((this.serverSelectTick + 0x3e8) | 0)) {
          G.data_488c64 = 0;                              // 0x4355a0: mov dword [0x488c64], 0x0
          this.serverSelectTick = 0xffffd8f0;                   // 0x4355aa: mov dword [edi+0x2d8], 0xffffd8f0 (uint32; −10000)
        } else {
          G.data_488c64 = (G.data_488c64 + 1) | 0;        // 0x435582: inc dword [0x488c64]
          // 0x435588..0x435595: mov ecx, 0x6; mov eax, [0x488c64]; cdq; idiv ecx; mov [0x488c64], edx (signed remainder)
          G.data_488c64 = (G.data_488c64 % 6) | 0;
        }
        // 0x43559b / 0x4355b4: jmp 0x4348cb
      } else {
        G.data_488c64 = 0;                                // 0x4348c1: mov dword [0x488c64], 0x0
      }

      // 0x4348cb
      // [ebp-0x1bc] RECT: +0x0 left [ebp-0x1bc], +0x4 top [ebp-0x1b8], +0x8 right [ebp-0x1b4], +0xc bottom [ebp-0x1b0]
      const var_1bc = zeroInit({}, 'W32_RECT');           // stack-local SDK struct (§12d)
      var_1bc.field_0x0 = 0;                              // 0x4348cb..0x4348cd: xor eax, eax; mov [ebp-0x1bc], eax
      var_1bc.field_0x4 = 0;                              // 0x4348d3: mov [ebp-0x1b8], eax
      var_1bc.field_0x8 = 0x320;                          // 0x4348d9: mov dword [ebp-0x1b4], 0x320
      var_1bc.field_0xc = 0x258;                          // 0x4348e3: mov dword [ebp-0x1b0], 0x258
      // 0x4348ed..0x4348fc: cmp [ebp-0x1ac], eax(0); je 0x4348fe; cmp dword [edi], eax; je 0x4348fe; cmp [edi+0x4], eax;
      //                     jne 0x434907
      if (var_1ac === 0 || this.backgroundSurface === 0 || this.buttonsSurface === 0) {
        return 3;                                         // 0x4348fe..0x434906: mov al, 0x3 (eax = 0 since 0x4348cb → eax = 3); ret
      }

      // ---- +0x10 = any entry of the var_7c list satisfies sub_419140 ----
      // 0x434907..0x43490e: lea ecx, [edi+0x10]; mov [ecx], eax(0); mov [ebp-0x38], ecx ([ebp-0x38] = &this->field_0x10)
      this.hasChosenSession = 0;
      let ebx: any = var_7c.getFirstOrNextItem(1);                    // 0x43490c..0x434919: push 0x1; ecx = [ebp-0x7c]; call sub_43e305; mov ebx, eax
      // 0x43491b..0x434925: test ebx, ebx; je 0x434951; ecx = [ebp-0x38]; cmp dword [ecx], 0x0; jne 0x434951
      if (ebx !== 0 && this.hasChosenSession === 0) {
        // 0x434927: mov esi, [ebp-0x38]
        for (;;) {
          // 0x43492a..0x434933: ecx = ebx; call sub_419140; test eax, eax; je 0x43493b
          if (ebx.isSessionChosen() !== 0) {
            this.hasChosenSession = 1;                           // 0x434935: mov dword [esi], 0x1
          }
          ebx = var_7c.getFirstOrNextItem(0);                    // 0x43493b..0x434945: push 0x0; ecx = [ebp-0x7c]; call sub_43e305; mov ebx, eax
          if (ebx === 0) break;                           // 0x434947..0x434949: test ebx, ebx; je 0x434951
          if (this.hasChosenSession !== 0) break;                // 0x43494b..0x43494f: cmp dword [edi+0x10], 0x0; je 0x43492a
        }
      }

      // ---- background blit, retried while the surface is lost / still drawing ----
      for (;;) {
        // 0x434951..0x43496e: push 0; push &rect; push dword [edi]; push 0; push 0; push [ebp-0x1ac];
        //                     call [[ebp-0x1ac]+0x1c] (BltFast)
        ebx = var_1ac.bltFast(0, 0, this.backgroundSurface, var_1bc, 0);   // 0x434971: mov ebx, eax
        if (ebx === 0) break;                             // 0x434973..0x434975: test ebx, ebx; je 0x434992
        // 0x434977..0x43497d: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x4355b9
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x434983..0x434988: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x43498a..0x43498c: test ebx, ebx; je 0x4355b9 (else fall to 0x434992)
        }
        // 0x4355b9..0x4355c5: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x434951; jmp 0x434992
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }

      // 0x434992 — button highlight blits
      // [ebp-0x1a8] / [ebp-0x1a4]: indices into the 0x488a48 table (stride 16).
      // Both are uninitialized stack slots, but they are always written before 0x434aef / 0x434b28 read them: +0xc is
      // written only by the ctor (-1, 0x433e9a) and sub_436560 (0x4365cb: -1 or the loop index 0..2, 0x436659), so when
      // 0x434a93 (+0xc >= 0 or 1) passes, +0xc is 0, 1 or 2 and 0x434aaf / 0x434ac5 / 0x434adb set both. The initial 0
      // is never read.
      let var_1a8: any = 0;
      let var_1a4: any = 0;
      // 0x434992..0x43499c: cmp dword [edi+0x10], 0x0; je 0x434a07; cmp dword [edi+0xc], 0x0; je 0x434a07
      if (this.hasChosenSession !== 0 && this.hoveredButton !== 0) {
        var_1a8 = 0xa;                                    // 0x43499e: mov dword [ebp-0x1a8], 0xa
        var_1a4 = 0;                                      // 0x4349a8: mov dword [ebp-0x1a4], 0x0
        var_1bc.field_0x0 = ro_i32(0x488ae8);             // 0x4349b2..0x4349b7: mov eax, [0x488ae8]; mov [ebp-0x1bc], eax
        var_1bc.field_0x4 = ro_i32(0x488aec);             // 0x4349bd..0x4349c2: mov eax, [0x488aec]; mov [ebp-0x1b8], eax
        var_1bc.field_0x8 = ro_i32(0x488af0);             // 0x4349c8..0x4349cd: mov eax, [0x488af0]; mov [ebp-0x1b4], eax
        var_1bc.field_0xc = ro_i32(0x488af4);             // 0x4349d3..0x4349d8: mov eax, [0x488af4]; mov [ebp-0x1b0], eax
        // 0x4349de..0x434a04: push 0x11; push &rect; push [edi+0x4]; push [0x488a4c]; push [0x488a48];
        //                     push [ebp-0x1ac]; call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(ro_i32(0x488a48), ro_i32(0x488a4c), this.buttonsSurface, var_1bc, 0x11);
      }
      if (this.hasServerReply !== 0) {                         // 0x434a07..0x434a0b: cmp dword [edi+0x14], 0x0; je 0x434a76
        var_1a8 = 0x11;                                   // 0x434a0d: mov dword [ebp-0x1a8], 0x11
        var_1a4 = 1;                                      // 0x434a17: mov dword [ebp-0x1a4], 0x1
        var_1bc.field_0x0 = ro_i32(0x488b58);             // 0x434a21..0x434a26: mov eax, [0x488b58]; mov [ebp-0x1bc], eax
        var_1bc.field_0x4 = ro_i32(0x488b5c);             // 0x434a2c..0x434a31: mov eax, [0x488b5c]; mov [ebp-0x1b8], eax
        var_1bc.field_0x8 = ro_i32(0x488b60);             // 0x434a37..0x434a3c: mov eax, [0x488b60]; mov [ebp-0x1b4], eax
        var_1bc.field_0xc = ro_i32(0x488b64);             // 0x434a42..0x434a47: mov eax, [0x488b64]; mov [ebp-0x1b0], eax
        // 0x434a4d..0x434a73: push 0x11; push &rect; push [edi+0x4]; push [0x488a5c]; push [0x488a58];
        //                     push [ebp-0x1ac]; call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(ro_i32(0x488a58), ro_i32(0x488a5c), this.buttonsSurface, var_1bc, 0x11);
      }
      var_1a0 = 1;                                        // 0x434a76: mov dword [ebp-0x1a0], 0x1
      if (this.hasChosenSession !== 0) {                         // 0x434a80..0x434a84: cmp dword [edi+0x10], 0x0; je 0x434a90
        var_1a0 = 0;                                      // 0x434a86: mov dword [ebp-0x1a0], 0x0
      }
      eax = this.hoveredButton;                                // 0x434a90: mov eax, [edi+0xc]
      if (eax >= var_1a0) {                               // 0x434a93..0x434a99: cmp eax, [ebp-0x1a0]; jl 0x434b66 (signed)
        if (eax === 0) {                                  // 0x434a9f..0x434aa1: test eax, eax; je 0x434aaf
          var_1a8 = 4;                                    // 0x434aaf: mov dword [ebp-0x1a8], 0x4
          var_1a4 = 0;                                    // 0x434ab9: mov dword [ebp-0x1a4], 0x0
        } else if (eax === 1) {                           // 0x434aa3..0x434aa6: cmp eax, 0x1; je 0x434ac5
          var_1a8 = 6;                                    // 0x434ac5: mov dword [ebp-0x1a8], 0x6
          var_1a4 = 1;                                    // 0x434acf: mov dword [ebp-0x1a4], 0x1
        } else if (eax === 2) {                           // 0x434aa8..0x434aab: cmp eax, 0x2; je 0x434adb (else jmp 0x434aef)
          var_1a8 = 8;                                    // 0x434adb: mov dword [ebp-0x1a8], 0x8
          var_1a4 = 2;                                    // 0x434ae5: mov dword [ebp-0x1a4], 0x2
        }
        // 0x434aef..0x434b22: ecx = [ebp-0x1a8] << 4; rect = dwords [ecx+0x488a48 .. ecx+0x488a54]
        let ecx: any = var_1a8 << 4;
        var_1bc.field_0x0 = ro_i32(0x488a48 + ecx);       // 0x434af8..0x434afe
        var_1bc.field_0x4 = ro_i32(0x488a4c + ecx);       // 0x434b04..0x434b0a
        var_1bc.field_0x8 = ro_i32(0x488a50 + ecx);       // 0x434b10..0x434b16
        var_1bc.field_0xc = ro_i32(0x488a54 + ecx);       // 0x434b1c..0x434b22
        ecx = var_1a4 << 4;                               // 0x434b28..0x434b2e: ecx = [ebp-0x1a4]; shl ecx, 0x4
        ebx = ro_i32(0x488a48 + ecx);                     // 0x434b31: mov ebx, [ecx+0x488a48]
        const esi_x = ro_i32(0x488a4c + ecx);             // 0x434b37: mov esi, [ecx+0x488a4c]
        // 0x434b3d..0x434b41: cmp dword [edi+0xc], 0x1; je 0x4355ca → 0x4355ca..0x4355d4: cmp dword [edi+0x14], 0x0;
        //                     je 0x434b66; jmp 0x434b47
        if (this.hoveredButton !== 1 || this.hasServerReply !== 0) {
          // 0x434b47..0x434b63: push 0x11; push &rect; push [edi+0x4]; push esi; push ebx; push [ebp-0x1ac];
          //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
          var_1ac.bltFast(ebx, esi_x, this.buttonsSurface, var_1bc, 0x11);
        }
      }

      // 0x434b66 — animation frame (+0xdc)
      if (this.hasServerReply === 0) {                         // 0x434b66..0x434b6a: cmp dword [edi+0x14], 0x0; jne 0x434cd2
        if (this.animFrame > 0x11) {                      // 0x434b70..0x434b77: cmp dword [edi+0xdc], 0x11; jle 0x434b83 (signed)
          this.animFrame = 0;                             // 0x434b79: mov dword [edi+0xdc], 0x0
        }
        eax = this.animFrame;                             // 0x434b83: mov eax, [edi+0xdc]
        if (eax < 6) {                                    // 0x434b89..0x434b8c: cmp eax, 0x6; jl 0x4355d9 (signed)
          var_1bc.field_0x0 = (Math.imul(this.animFrame, 0x24) + 0x180) | 0;   // 0x4355d9..0x4355e7: imul eax, eax, 0x24; add eax, 0x180
          var_1bc.field_0x4 = 0xd2;                       // 0x4355ed: mov dword [ebp-0x1b8], 0xd2
          var_1bc.field_0x8 = (var_1bc.field_0x0 + 0x24) | 0;   // 0x4355f7..0x435600: eax = [ebp-0x1bc] + 0x24; mov [ebp-0x1b4], eax
          var_1bc.field_0xc = 0x24;                       // 0x435606: mov dword [ebp-0x1b0], 0x24
          // 0x435610..0x435631: push 0x11; push &rect; push [edi+0x4]; push 0x13; push 0xab; push [ebp-0x1ac];
          //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused); jmp 0x434dd0
          var_1ac.bltFast(0xab, 0x13, this.buttonsSurface, var_1bc, 0x11);
        } else if (eax >= 0xc) {                          // 0x434b92..0x434b95: cmp eax, 0xc; jge 0x434c74 (signed)
          var_1bc.field_0x0 = (Math.imul(this.animFrame, 0x24) + -0x30) | 0;   // 0x434c74..0x434c80: imul eax, eax, 0x24; add eax, -0x30
          var_1bc.field_0x4 = 0xd2;                       // 0x434c86: mov dword [ebp-0x1b8], 0xd2
          var_1bc.field_0x8 = (var_1bc.field_0x0 + 0x24) | 0;   // 0x434c90..0x434c99: eax = [ebp-0x1bc] + 0x24; mov [ebp-0x1b4], eax
          var_1bc.field_0xc = 0x24;                       // 0x434c9f: mov dword [ebp-0x1b0], 0x24
          // 0x434ca9..0x434cca: push 0x11; push &rect; push [edi+0x4]; push 0x13; push 0x254; push [ebp-0x1ac];
          //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused); jmp 0x434dd0
          var_1ac.bltFast(0x254, 0x13, this.buttonsSurface, var_1bc, 0x11);
        } else {
          var_1bc.field_0x0 = 0;                          // 0x434b9b: mov dword [ebp-0x1bc], 0x0
          ebx = (this.animFrame - 7) | 0;                 // 0x434ba5..0x434bab: mov ebx, [edi+0xdc]; sub ebx, 0x7
          // 0x434bae..0x434bb3: cmp ebx, 0x4; ja 0x434c28 (unsigned); jmp [4*ebx + 0x488c8c]
          // jump table 0x488c8c = {0x434bba, 0x434bd0, 0x434be6, 0x434bfc, 0x434c12} (reko Capone_CRT_XIA_0000.asm
          // l.5564-5565; _globals.md row 1709)
          switch (ugt(ebx, 4) ? -1 : ebx) {
          case 0:                                         // → 0x434bba
            var_1bc.field_0x4 = 0x42;                     // 0x434bba: mov dword [ebp-0x1b8], 0x42
            var_1bc.field_0x8 = 0x91;                     // 0x434bc4: mov dword [ebp-0x1b4], 0x91
            break;                                        // 0x434bce: jmp 0x434c3c
          case 1:                                         // → 0x434bd0
            var_1bc.field_0x4 = 0x84;                     // 0x434bd0: mov dword [ebp-0x1b8], 0x84
            var_1bc.field_0x8 = 0xd1;                     // 0x434bda: mov dword [ebp-0x1b4], 0xd1
            break;                                        // 0x434be4: jmp 0x434c3c
          case 2:                                         // → 0x434be6
            var_1bc.field_0x4 = 0xc6;                     // 0x434be6: mov dword [ebp-0x1b8], 0xc6
            var_1bc.field_0x8 = 0x114;                    // 0x434bf0: mov dword [ebp-0x1b4], 0x114
            break;                                        // 0x434bfa: jmp 0x434c3c
          case 3:                                         // → 0x434bfc
            var_1bc.field_0x4 = 0x108;                    // 0x434bfc: mov dword [ebp-0x1b8], 0x108
            var_1bc.field_0x8 = 0x14f;                    // 0x434c06: mov dword [ebp-0x1b4], 0x14f
            break;                                        // 0x434c10: jmp 0x434c3c
          case 4:                                         // → 0x434c12
            var_1bc.field_0x4 = 0x14a;                    // 0x434c12: mov dword [ebp-0x1b8], 0x14a
            var_1bc.field_0x8 = 0x185;                    // 0x434c1c: mov dword [ebp-0x1b4], 0x185
            break;                                        // 0x434c26: jmp 0x434c3c
          default:                                        // → 0x434c28 (ebx >u 4, i.e. +0xdc == 6)
            var_1bc.field_0x4 = 0;                        // 0x434c28: mov dword [ebp-0x1b8], 0x0
            var_1bc.field_0x8 = 0x49;                     // 0x434c32: mov dword [ebp-0x1b4], 0x49
            break;
          }
          var_1bc.field_0xc = (var_1bc.field_0x4 + 0x42) | 0;   // 0x434c3c..0x434c45: eax = [ebp-0x1b8] + 0x42; mov [ebp-0x1b0], eax
          // 0x434c4b..0x434c6c: push 0x11; push &rect; push [edi+0x4]; push 0x5; push 0xcf; push [ebp-0x1ac];
          //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused); jmp 0x434dd0
          var_1ac.bltFast(0xcf, 5, this.buttonsSurface, var_1bc, 0x11);
        }
      } else {
        if (this.animFrame > 5) {                         // 0x434cd2..0x434cd9: cmp dword [edi+0xdc], 0x5; jle 0x434ce5 (signed)
          this.animFrame = 0;                             // 0x434cdb: mov dword [edi+0xdc], 0x0
        }
        var_1bc.field_0x0 = 0;                            // 0x434ce5: mov dword [ebp-0x1bc], 0x0
        // 0x434cef..0x434d00: eax = [edi+0xdc]; ecx = 3; cdq; idiv ecx; imul eax, edx, 0x42; add eax, 0x18c (signed remainder)
        var_1bc.field_0x4 = (Math.imul((this.animFrame % 3) | 0, 0x42) + 0x18c) | 0;   // 0x434d05: mov [ebp-0x1b8], eax
        var_1bc.field_0x8 = 0x185;                        // 0x434d0b: mov dword [ebp-0x1b4], 0x185
        var_1bc.field_0xc = (var_1bc.field_0x4 + 0x42) | 0;   // 0x434d15..0x434d1e: eax = [ebp-0x1b8] + 0x42; mov [ebp-0x1b0], eax
        // 0x434d24..0x434d4a: push 0x11; push &rect; lea ecx, [edi+0x4]; push dword [ecx]; push 0x5; push 0xcf;
        //                     push [ebp-0x1ac]; mov [ebp-0x2c], ecx ([ebp-0x2c] = &this->field_0x4);
        //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(0xcf, 5, this.buttonsSurface, var_1bc, 0x11);
        var_1bc.field_0x0 = (Math.imul(this.animFrame, 0x24) + 0x180) | 0;   // 0x434d4d..0x434d5b: imul eax, eax, 0x24; add eax, 0x180
        var_1bc.field_0x4 = 0xd2;                         // 0x434d61: mov dword [ebp-0x1b8], 0xd2
        var_1bc.field_0x8 = (var_1bc.field_0x0 + 0x24) | 0;   // 0x434d6b..0x434d74: eax = [ebp-0x1bc] + 0x24; mov [ebp-0x1b4], eax
        var_1bc.field_0xc = 0x24;                         // 0x434d7a: mov dword [ebp-0x1b0], 0x24
        // 0x434d84..0x434da7: push 0x11; push &rect; ecx = [ebp-0x2c]; push dword [ecx]; push 0x13; push 0xab;
        //                     push [ebp-0x1ac]; call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(0xab, 0x13, this.buttonsSurface, var_1bc, 0x11);
        // 0x434daa..0x434dcd: push 0x11; push &rect; eax = [ebp-0x2c]; push dword [eax]; push 0x13; push 0x254;
        //                     push [ebp-0x1ac]; call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(0x254, 0x13, this.buttonsSurface, var_1bc, 0x11);
      }

      // 0x434dd0..0x434de3: call sub_408b87; ecx = [edi+0xe0] + 0xc7; cmp eax, ecx; jle 0x434df6 (signed)
      if ((readTickCount() | 0) > ((this.lastAnimTick + 0xc7) | 0)) {
        this.lastAnimTick = readTickCount() >>> 0;              // 0x434de5..0x434dea: call sub_408b87; mov [edi+0xe0], eax
        this.animFrame = (this.animFrame + 1) | 0;        // 0x434df0: inc dword [edi+0xdc]
      }
      const w_20 = this.peerScrollBar;
      w_20.draw();                             // 0x434df6..0x434dfc: lea ecx, [edi+0x20]; call [[edi+0x20]] (CTextWidget2 slot 0)
      const w_234 = this.chatInput;
      w_234.draw();                           // 0x434dfe..0x434e0a: lea ecx, [edi+0x234]; call [[edi+0x234]] (CTextWidget slot 0)
      const w_194 = this.lobbyScrollBar;
      w_194.draw();                           // 0x434e0c..0x434e18: lea ecx, [edi+0x194]; call [[edi+0x194]] (CTextWidget2 slot 0)

      const var_184 = localRef(0);                        // [ebp-0x184] HDC out-param (written by GetDC before any read)
      // [ebp-0x180] char buffer: 0x100 bytes up to the next local [ebp-0x80] (stack frame layout of sub_434720).
      const var_180 = new Int8Array(0x100);
      let esi: any;

      // 0x434e1a..0x434e34: lea eax, [ebp-0x184]; push eax; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x44] (GetDC);
      //                     test eax, eax; jne 0x435218
      if (var_1ac.getDC(var_184) === 0) {
        // ---- status line of the +0xe4 list entry that matches sub_436d10 ----
        ebx = this.serverList.iterateEntries(1);              // 0x434e3a..0x434e47: push 0x1; ecx = [edi+0xe4]; call sub_45f0b6; mov ebx, eax
        if (ebx !== 0) {                                  // 0x434e49..0x434e4b: test ebx, ebx; jne 0x435639
          // 0x435639: lea esi, [edi+0xe4] (alias of &this->field_0xe4; `mov ecx,[esi]` re-reads the field)
          do {
            // 0x43563f..0x435648: ecx = ebx; call sub_436d10; test eax, eax; jne 0x435c87
            if (isServerEntrySelected(ebx) !== 0) {
              // 0x435c87..0x435c92: mov ecx, 0x3; cmp [0x488c64], ecx; jge 0x435d39 (signed)
              if (G.data_488c64 < 3) {
                // 0x435c98..0x435cac: ecx = ebx; call sub_436d30; push eax; push 0x488c7b ("%s"); push &buf; call sub_46956c
                sprintf(var_180, 0x488c7b, ebx.getEntryName());
                // 0x435cb1..0x435ce8: push 0x5; push 0x3; push [0x488ba0] - ([0x488b98] + 0x28); push [0x488b8c] + 1;
                //                     push [0x488b98]; push &buf; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_184.get(), var_180, ro_i32(0x488b98), (ro_i32(0x488b8c) + 1) | 0,
                  (ro_i32(0x488ba0) - ((ro_i32(0x488b98) + 0x28) | 0)) | 0, 3, 5);
                // 0x435ced..0x435d01: ecx = ebx; call sub_436d50; push eax; push 0x488c85 ("%ld"); push &buf; call sub_46956c
                sprintf(var_180, 0x488c85, ebx.getEntryNumber());
                // 0x435d06..0x435d31: push 0x5; push 0x67; push 0x28; push [0x488b8c] + 1; push [0x488ba0] - 0x14;
                //                     push &buf; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_184.get(), var_180, (ro_i32(0x488ba0) + -0x14) | 0, (ro_i32(0x488b8c) + 1) | 0, 0x28, 0x67,
                  5);
                // 0x435d36: add esp, 0x18 (pops both sprintf calls)
              }
              // 0x435d39..0x435d4d: ecx = ebx; call sub_436d70; push eax; push 0x488c7b ("%s"); push &buf; call sub_46956c
              sprintf(var_180, 0x488c7b, ebx.getEntryComment());
              // 0x435d52..0x435d80: push 0x0; push 0x3; push 0x190; push [0x488b8c] + 1; push [0x488b90] + 0x8;
              //                     push &buf; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(var_184.get(), var_180, (ro_i32(0x488b90) + 0x8) | 0, (ro_i32(0x488b8c) + 1) | 0, 0x190, 3, 0);
              ebx = 0;                                    // 0x435d85: xor ebx, ebx (0x435d87: add esp, 0xc)
            } else {
              ebx = this.serverList.iterateEntries(0);        // 0x43564e..0x435657: push 0x0; ecx = [esi]; call sub_45f0b6; mov ebx, eax
            }
          } while (ebx !== 0);                            // 0x435d8a..0x435d92: test ebx, ebx; jne 0x43563f; jmp 0x434e51
        }

        // 0x434e51 — skip the first sub_419060(+0x194) entries of +0x2a8
        // 0x434e51..0x434e61: push 0x1; lea ecx, [edi+0x2a8]; mov [ebp-0x28], ecx; call sub_45fbb5; mov ebx, eax
        ebx = iteratePlayerList(this.lobbyPlayers, 1);
        var_1a0 = 0;                                      // 0x434e63..0x434e65: xor ecx, ecx; mov [ebp-0x1a0], ecx
        // 0x434e6b..0x434e81: lea ecx, [edi+0x194]; mov [ebp-0x24], ecx; call sub_419060; xor ecx, ecx; cmp eax, ecx;
        //                     jle 0x434e87 (signed); test ebx, ebx; jne 0x43565e
        if ((this.lobbyScrollBar.getValue() | 0) > 0 && ebx !== 0) {
          // 0x43565e..0x435664: esi = [ebp-0x28] (&+0x2a8); [ebp-0x6c] = [ebp-0x24] (&+0x194)
          for (;;) {
            var_1a0 = (var_1a0 + 1) | 0;                  // 0x435667: inc dword [ebp-0x1a0]
            ebx = iteratePlayerList(this.lobbyPlayers, 0);         // 0x43566d..0x435676: push 0x0; ecx = esi; call sub_45fbb5; mov ebx, eax
            // 0x435678..0x435686: ecx = [ebp-0x6c]; call sub_419060; cmp eax, [ebp-0x1a0]; jle 0x434e87 (signed)
            if ((this.lobbyScrollBar.getValue() | 0) <= var_1a0) break;
            if (ebx === 0) break;                         // 0x43568c..0x435690: test ebx, ebx; jne 0x435667; jmp 0x434e87
          }
        }
        // 0x434e87..0x434e8d: ecx = [0x488bac]; mov [ebp-0x198], ecx
        let var_198: any = ro_i32(0x488bac);
        // 0x434e93..0x434ea2: test ebx, ebx; je 0x434ea8; edx = [0x488bb4] + -0xe; cmp edx, ecx; jg 0x435695 (signed)
        if (ebx !== 0 && ((ro_i32(0x488bb4) + -0xe) | 0) > var_198) {
          // 0x435695: lea esi, [edi+0x2a8]
          for (;;) {
            // 0x43569b..0x4356b7: ecx = ebx; call sub_436d90; push eax; ecx = ebx; call sub_436db0; push eax;
            //                     push 0x488c68 ("%s/%s"); push &buf; call sub_46956c (popped @0x4356f8)
            const eax_d90 = getPlayerInfoText(ebx);
            const eax_db0 = ebx.getName();
            sprintf(var_180, 0x488c68, eax_db0, eax_d90);
            // 0x4356bc..0x4356ec: push 0x0; push 0x3; push [0x488bb0] - [0x488ba8]; push [ebp-0x198]; push [0x488ba8];
            //                     push &buf; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_184.get(), var_180, ro_i32(0x488ba8), var_198, (ro_i32(0x488bb0) - ro_i32(0x488ba8)) | 0, 3, 0);
            var_198 = (var_198 + 0xf) | 0;                // 0x4356f1: add dword [ebp-0x198], 0xf
            ebx = iteratePlayerList(this.lobbyPlayers, 0);         // 0x4356fb..0x435704: push 0x0; ecx = esi; call sub_45fbb5; mov ebx, eax
            if (ebx === 0) break;                         // 0x435706..0x435708: test ebx, ebx; je 0x434ea8
            // 0x43570e..0x43571d: ecx = [0x488bb4] + -0xe; cmp ecx, [ebp-0x198]; jg 0x43569b (signed); jmp 0x434ea8
            if (!(((ro_i32(0x488bb4) + -0xe) | 0) > var_198)) break;
          }
        }

        // 0x434ea8 — chat text lines (+0x288 list of line groups)
        // 0x434ea8..0x434eb8: push 0x0; lea ecx, [edi+0x288]; mov [ebp-0x20], ecx; call sub_45f860; mov [ebp-0x190], eax
        const var_190 = sumChatLineCounts(this.chatLines, 0);
        var_1a0 = 0;                                      // 0x434ebe: mov dword [ebp-0x1a0], 0x0
        var_198 = ro_i32(0x488bbc);                       // 0x434ec8..0x434ece: ecx = [0x488bbc]; mov [ebp-0x198], ecx
        let var_188: any;                                      // [ebp-0x188] current line group
        if ((var_190 | 0) > 0xa) {                        // 0x434ed4..0x434ed7: cmp eax, 0xa; jg 0x435728 (signed)
          var_188 = iterateChatLines(this.chatLines, 1);       // 0x435728..0x435735: push 0x1; lea ecx, [edi+0x288]; call sub_45f8f4; mov [ebp-0x188], eax
          eax = getWrappedLineCount(var_188);                      // 0x43573b..0x43573d: ecx = eax; call sub_436dd0
          var_1a0 = ((var_190 | 0) + -0xa) | 0;           // 0x435742..0x43574b: ecx = [ebp-0x190] + -0xa; mov [ebp-0x1a0], ecx
          if ((eax | 0) > var_1a0) {                      // 0x435751..0x435753: cmp eax, ecx; jg 0x435d97 (signed)
            do {
              // 0x435d97..0x435da8: push [ebp-0x1a0]; ecx = [ebp-0x188]; call sub_436df0; mov esi, eax
              esi = getWrappedLineText(var_188, var_1a0);
              // 0x435daa..0x435dd4: push 0x0; push 0x1; edx = [0x488bb8] + 0x14; push [0x488bc0] - edx; push [ebp-0x198];
              //                     push edx; push esi; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
              const edx_l = (ro_i32(0x488bb8) + 0x14) | 0;
              drawShadowedTextAligned(var_184.get(), esi, edx_l, var_198, (ro_i32(0x488bc0) - edx_l) | 0, 1, 0);
              var_1a0 = (var_1a0 + 1) | 0;                // 0x435dd9: inc dword [ebp-0x1a0]
              var_198 = (var_198 + 0xf) | 0;              // 0x435ddf: add dword [ebp-0x198], 0xf
              // 0x435de6..0x435df7: ecx = [ebp-0x188]; call sub_436dd0; cmp eax, [ebp-0x1a0]; jg 0x435d97 (signed)
            } while ((getWrappedLineCount(var_188) | 0) > var_1a0);
          }
          // 0x435df9 / 0x435753 fallthrough: jmp 0x435759
          var_188 = iterateChatLines(this.chatLines, 0);       // 0x435759..0x435766: push 0x0; lea ecx, [edi+0x288]; call sub_45f8f4; mov [ebp-0x188], eax
          // 0x43576c: jmp 0x434eed
        } else {
          // 0x434edd..0x434ee7: push 0x1; ecx = [ebp-0x20]; call sub_45f8f4; mov [ebp-0x188], eax
          var_188 = iterateChatLines(this.chatLines, 1);
        }
        // 0x434eed..0x434ef9: eax = [ebp-0x1a0]; cmp eax, [ebp-0x190]; jl 0x435dfe (signed)
        while (var_1a0 < (var_190 | 0)) {
          let var_194: any = 0;                                // 0x435dfe..0x435e00: xor eax, eax; mov [ebp-0x194], eax
          // 0x435e06..0x435e15: ecx = [ebp-0x188]; call sub_436dd0; xor ecx, ecx; cmp eax, ecx; jle 0x435759 (signed)
          if ((getWrappedLineCount(var_188) | 0) > 0) {
            do {
              // 0x435e1b..0x435e2c: push [ebp-0x194]; ecx = [ebp-0x188]; call sub_436df0; mov esi, eax
              esi = getWrappedLineText(var_188, var_194);
              if (var_194 !== 0) {                        // 0x435e2e..0x435e35: cmp dword [ebp-0x194], 0x0; je 0x435e6b
                // 0x435e37..0x435e61: push 0x0; push 0x1; edx = [0x488bb8] + 0x14; push [0x488bc0] - edx;
                //                     push [ebp-0x198]; push edx; push esi; push [ebp-0x184]; ecx = [0x477994];
                //                     call sub_41a648; jmp 0x435f13
                const edx_m = (ro_i32(0x488bb8) + 0x14) | 0;
                drawShadowedTextAligned(var_184.get(), esi, edx_m, var_198, (ro_i32(0x488bc0) - edx_m) | 0, 1, 0);
              } else {
                // 0x435e6b..0x435e95: push 0x0; push 0x1; push [0x488bc0] - [0x488bb8]; push [ebp-0x198];
                //                     push [0x488bb8]; push esi; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_184.get(), esi, ro_i32(0x488bb8), var_198, (ro_i32(0x488bc0) - ro_i32(0x488bb8)) | 0, 1,
                  0);
                let var_18c: any = 0;                          // 0x435e9a: mov dword [ebp-0x18c], 0x0
                // 0x435ea4..0x435eb4: push esi; call sub_469274 (strlen); add esp, 0x4; test eax, eax; je 0x435eba;
                //                     cmp byte [esi], 0x3a (':'); jne 0x435f42
                if (strlen(esi) !== 0 && cbyte(esi, 0) !== 0x3a) {
                  // 0x435f42..0x435f64: copy the prefix up to the first ':' (ebx = esi + k)
                  // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x180] here (decision X8:
                  // the copy is bounded only by strlen(esi)).
                  let k: any = 0;                              // 0x435f42: mov ebx, esi
                  for (;;) {
                    // 0x435f44..0x435f4a: mov cl, [ebx]; edx = ebx - esi; mov [ebp+edx-0x180], cl
                    var_180[k] = cbyte(esi, k);
                    k = (k + 1) | 0;                      // 0x435f51: inc ebx
                    // 0x435f52..0x435f5f: push esi; call sub_469274; add esp, 0x4; add eax, esi; cmp eax, ebx;
                    //                     jbe 0x435f66 (unsigned)
                    if (ule(strlen(esi), k)) break;
                    if (cbyte(esi, k) === 0x3a) break;    // 0x435f61..0x435f64: cmp byte [ebx], 0x3a; jne 0x435f44
                  }
                  var_18c = k;                            // 0x435f66..0x435f6a: ecx = ebx - esi; mov [ebp-0x18c], ecx
                  // 0x435f70: jmp 0x435eba
                }
                // 0x435eba..0x435ec3: ecx = [ebp-0x18c]; mov dl, [esi+ecx]; mov [ebp+ecx-0x180], dl
                var_180[var_18c] = cbyte(esi, var_18c);
                var_18c = (var_18c + 1) | 0;              // 0x435eca: inc dword [ebp-0x18c]
                var_180[var_18c] = 0;                     // 0x435ed0..0x435ed6: ecx = [ebp-0x18c]; mov byte [ebp+ecx-0x180], 0x0
                // 0x435ede..0x435f0e: push 0x2; push 0x1; push [0x488bc0] - [0x488bb8]; push [ebp-0x198];
                //                     push [0x488bb8]; push &buf; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_184.get(), var_180, ro_i32(0x488bb8), var_198,
                  (ro_i32(0x488bc0) - ro_i32(0x488bb8)) | 0, 1, 2);
              }
              var_1a0 = (var_1a0 + 1) | 0;                // 0x435f13: inc dword [ebp-0x1a0]
              var_194 = (var_194 + 1) | 0;                // 0x435f19: inc dword [ebp-0x194]
              var_198 = (var_198 + 0xf) | 0;              // 0x435f1f: add dword [ebp-0x198], 0xf
              // 0x435f26..0x435f3d: ecx = [ebp-0x188]; call sub_436dd0; cmp eax, [ebp-0x194]; jle 0x435759 (signed);
              //                     jmp 0x435e1b
            } while ((getWrappedLineCount(var_188) | 0) > var_194);
          }
          var_188 = iterateChatLines(this.chatLines, 0);       // 0x435759..0x435766: push 0x0; lea ecx, [edi+0x288]; call sub_45f8f4; mov [ebp-0x188], eax
          // 0x43576c: jmp 0x434eed
        }

        // 0x434eff — player rows of the var_7c list
        const var_80 = CreateSolidBrush(0x2000000);       // 0x434eff..0x434f0a: push 0x2000000; call [0x401f58] CreateSolidBrush; mov [ebp-0x80], eax
        esi = ro_i32(0x488a7c);                           // 0x434f0d: mov esi, [0x488a7c]
        ebx = var_7c.getFirstOrNextItem(1);                      // 0x434f13..0x434f1d: push 0x1; ecx = [ebp-0x7c]; call sub_43e305; mov ebx, eax
        var_1a0 = 0;                                      // 0x434f1f..0x434f21: xor ecx, ecx; mov [ebp-0x1a0], ecx
        // 0x434f27..0x434f3a: lea ecx, [edi+0x20]; mov [ebp-0x1c], ecx; call sub_419060; xor ecx, ecx; cmp eax, ecx;
        //                     jle 0x434f68 (signed); test ebx, ebx; je 0x434f68
        if ((this.peerScrollBar.getValue() | 0) > 0 && ebx !== 0) {
          // 0x434f3c..0x434f3f: [ebp-0x68] = [ebp-0x1c] (&+0x20)
          do {
            ebx = var_7c.getFirstOrNextItem(0);                  // 0x434f42..0x434f4c: push 0x0; ecx = [ebp-0x7c]; call sub_43e305; mov ebx, eax
            var_1a0 = (var_1a0 + 1) | 0;                  // 0x434f4e: inc dword [ebp-0x1a0]
            // 0x434f54..0x434f66: ecx = [ebp-0x68]; call sub_419060; cmp eax, [ebp-0x1a0]; jle 0x434f68 (signed);
            //                     test ebx, ebx; jne 0x434f42
          } while ((this.peerScrollBar.getValue() | 0) > var_1a0 && ebx !== 0);
        }
        // 0x434f68..0x434f77: test ebx, ebx; je 0x434f7d; ecx = [0x488a84] + -0xe; cmp ecx, esi; jg 0x435771 (signed)
        if (ebx !== 0 && ((ro_i32(0x488a84) + -0xe) | 0) > esi) {
          for (;;) {
            // 0x435771..0x43577a: ecx = ebx; call sub_419140; test eax, eax; je 0x4357b9
            if (ebx.isSessionChosen() !== 0) {
              var_1bc.field_0x0 = ro_i32(0x488a78);       // 0x43577c..0x435782: ecx = [0x488a78]; mov [ebp-0x1bc], ecx
              var_1bc.field_0x4 = esi;                    // 0x435788: mov [ebp-0x1b8], esi
              var_1bc.field_0x8 = ro_i32(0x488a80);       // 0x43578e..0x435794: ecx = [0x488a80]; mov [ebp-0x1b4], ecx
              var_1bc.field_0xc = (esi + 0xf) | 0;        // 0x43579a..0x43579d: lea ecx, [esi+0xf]; mov [ebp-0x1b0], ecx
              // 0x4357a3..0x4357b3: push [ebp-0x80]; push &rect; push [ebp-0x184]; call [0x401fdc] FillRect
              FillRect(var_184.get(), var_1bc, var_80);
            }
            // [ebp-0x19c] text colour/style for this row
            let var_19c: any;
            // 0x4357b9..0x4357c7: ecx = ebx; call sub_41eff0; cmp ax, word [0x476972]; jne 0x4357d5 (16-bit compare)
            if (u16(getGameRecordVersion(ebx)) === hi16u(G.data_476970)) {
              var_19c = 0;                                // 0x4357c9: mov dword [ebp-0x19c], 0x0
            } else {
              // 0x4357d5..0x4357e9: movsx ecx, word [0x476972]; inc ecx; push ecx; ecx = ebx; call sub_41eff0; cwde;
              //                     pop ecx; cmp ecx, eax; jne 0x43580d
              const ecx_v = (hi16s(G.data_476970) + 1) | 0;
              if (ecx_v === i16(getGameRecordVersion(ebx))) {
                // 0x4357eb..0x4357ff: ecx = ebx; call sub_41eff0; cwde; cdq; xor eax, edx; and eax, 0x1; add edx, eax;
                //                     test edx, edx; jne 0x43580d (zero iff the value is even)
                const v = i16(getGameRecordVersion(ebx));
                const edx_s = v >> 31;
                if (((edx_s + ((v ^ edx_s) & 1)) | 0) !== 0) {
                  var_19c = 1;                            // 0x43580d: mov dword [ebp-0x19c], 0x1
                } else {
                  var_19c = 2;                            // 0x435801: mov dword [ebp-0x19c], 0x2
                }
              } else {
                var_19c = 1;                              // 0x43580d: mov dword [ebp-0x19c], 0x1
              }
            }
            // 0x435817..0x435821: ecx = [ebp-0x7c]; call sub_436e20; test eax, eax; jne 0x435849
            if (var_7c.getSortMode() === 0) {
              // 0x435823..0x43583f: ecx = ebx; call sub_436e40; push eax; ecx = ebx; call sub_436e60; push eax;
              //                     push 0x488c68 ("%s/%s"); push &buf; call sub_46956c; add esp, 0x10
              const eax_e40 = ebx.getHostPlayerName();
              const eax_e60 = ebx.getHostLocation();
              sprintf(var_180, 0x488c68, eax_e60, eax_e40);
            } else {
              // 0x435849..0x435865: ecx = ebx; call sub_436e60; push eax; ecx = ebx; call sub_436e40; push eax;
              //                     push 0x488c68 ("%s/%s"); push &buf; call sub_46956c; add esp, 0x10
              const eax_e60 = ebx.getHostLocation();
              const eax_e40 = ebx.getHostPlayerName();
              sprintf(var_180, 0x488c68, eax_e40, eax_e60);
            }
            // 0x43586d..0x435890: push [ebp-0x19c]; push 0x1; push 0x96; push esi; push 0x26; push &buf;
            //                     push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_184.get(), var_180, 0x26, esi, 0x96, 1, var_19c);
            // 0x435895..0x4358bb: ecx = ebx; call sub_436e80; push eax; ecx = ebx; call sub_436ea0; cwde; push eax;
            //                     ecx = ebx; call sub_436ec0; cwde; push eax; push 0x488c6e ("(%ld/%ld) %s"); push &buf;
            //                     call sub_46956c (popped @0x4358eb)
            const eax_e80 = ebx.getSessionDescription();
            const eax_ea0 = i16(ebx.getSessionMaxPlayers());
            const eax_ec0 = i16(ebx.getSessionPlayerCount());
            sprintf(var_180, 0x488c6e, eax_ec0, eax_ea0, eax_e80);
            // 0x4358c0..0x4358e6: push [ebp-0x19c]; push 0x1; push 0x82; push esi; push 0xbd; push &buf;
            //                     push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_184.get(), var_180, 0xbd, esi, 0x82, 1, var_19c);
            // 0x4358ee..0x4358fc: ecx = ebx; call sub_41eff0; cmp ax, word [0x476972]; jne 0x43595b (16-bit compare)
            if (u16(getGameRecordVersion(ebx)) === hi16u(G.data_476970)) {
              // 0x4358fe..0x435908: ecx = ebx; call sub_436ee0; test ax, ax; js 0x43593f
              // 0x43590a..0x435915: ecx = ebx; call sub_436ee0; cmp ax, 0x5; jge 0x43593f (signed 16-bit)
              if (i16(ebx.getSessionGameOption()) >= 0 && i16(ebx.getSessionGameOption()) < 5) {
                // 0x435917..0x435932: ecx = ebx; call sub_436ee0; cwde; push [4*eax+0x488c10]; push 0x488c7b ("%s");
                //                     push &buf; call sub_46956c; add esp, 0xc
                sprintf(var_180, 0x488c7b, G.data_488c10[i16(ebx.getSessionGameOption())]);
              } else {
                // 0x43593f..0x435951: push [0x488c24]; push 0x488c7b ("%s"); push &buf; call sub_46956c; add esp, 0xc
                sprintf(var_180, 0x488c7b, G.data_488c10[5]);
              }
            } else {
              // 0x43595b..0x43596f: movsx ecx, word [0x476972]; inc ecx; push ecx; ecx = ebx; call sub_41eff0; cwde;
              //                     pop ecx; cmp ecx, eax; jne 0x4359ac
              let isEven: any = false;
              const ecx_w = (hi16s(G.data_476970) + 1) | 0;
              if (ecx_w === i16(getGameRecordVersion(ebx))) {
                // 0x435971..0x435985: ecx = ebx; call sub_41eff0; cwde; cdq; xor eax, edx; and eax, 0x1; add edx, eax;
                //                     test edx, edx; jne 0x4359ac
                const v = i16(getGameRecordVersion(ebx));
                const edx_s = v >> 31;
                isEven = ((edx_s + ((v ^ edx_s) & 1)) | 0) === 0;
              }
              if (isEven) {
                // 0x435987..0x4359a2: ecx = ebx; call sub_436ee0; cwde; push [4*eax+0x488c10]; push 0x488c7e ("%s (S)");
                //                     push &buf; call sub_46956c; add esp, 0xc
                // UNVERIFIED: the index is not range-checked here; outside 0..5 the original reads past data_488c10[6].
                sprintf(var_180, 0x488c7e, G.data_488c10[i16(ebx.getSessionGameOption())]);
              } else {
                // 0x4359ac..0x4359c0: ecx = ebx; call sub_436f00; push eax; push 0x488c7b ("%s"); push &buf;
                //                     call sub_46956c; add esp, 0xc
                sprintf(var_180, 0x488c7b, ebx.getSessionVersionText());
              }
            }
            // 0x4359c8..0x4359eb: push [ebp-0x19c]; push 0x1; push 0x50; push esi; push 0x144; push &buf;
            //                     push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_184.get(), var_180, 0x144, esi, 0x50, 1, var_19c);
            // 0x4359f0..0x435a04: ecx = ebx; call sub_426a70; push eax; push 0x488c7b ("%s"); push &buf; call sub_46956c
            //                     (popped @0x435a37)
            sprintf(var_180, 0x488c7b, ebx.getSessionComment());
            // 0x435a09..0x435a2f: push [ebp-0x19c]; push 0x1; push 0x14f; push esi; push 0x199; push &buf;
            //                     push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_184.get(), var_180, 0x199, esi, 0x14f, 1, var_19c);
            esi = (esi + 0xf) | 0;                        // 0x435a34: add esi, 0xf
            ebx = var_7c.getFirstOrNextItem(0);                  // 0x435a3a..0x435a44: push 0x0; ecx = [ebp-0x7c]; call sub_43e305; mov ebx, eax
            if (ebx === 0) break;                         // 0x435a46..0x435a48: test ebx, ebx; je 0x434f7d
            // 0x435a4e..0x435a5f: ecx = [0x488a84] + -0xe; cmp ecx, esi; jg 0x435771 (signed); jmp 0x434f7d
            if (!(((ro_i32(0x488a84) + -0xe) | 0) > esi)) break;
          }
        }
        DeleteObject(var_80);                             // 0x434f7d..0x434f80: push [ebp-0x80]; call [0x401f5c] DeleteObject

        // ---- scrolling ticker text (global char[0x100] 0x4a13b4, index +0xc4, x offset +0xc0) ----
        // 0x434f86..0x434fc3: push 0x0; push 0x0; lea ecx, [edi+0xc0]; edx = [ecx]; push 0x320 - edx; push [0x488b4c];
        //                     push edx; lea eax, [edi+0xc4]; push [eax] + 0x4a13b4; push [ebp-0x184];
        //                     mov [ebp-0x18], ecx; ecx = [0x477994]; mov [ebp-0x14], eax; call sub_41a648
        const edx_c0 = this.tickerX;
        drawShadowedTextAligned(var_184.get(), cadd(G.data_4a13b4, this.tickerCharIndex), edx_c0, ro_i32(0x488b4c), (0x320 - edx_c0) | 0, 0,
          0);
        this.tickerX = (this.tickerX + -0x3) | 0;     // 0x434fc8..0x434fcb: eax = [ebp-0x18]; add dword [eax], -0x3
        // 0x434fce..0x434fd2: mov ecx, [eax]; test ecx, ecx; jns 0x43507f
        if (this.tickerX < 0) {
          // 0x434fd8..0x434fec: push 0x0; ecx = [0x477994]; call sub_41ab73; push eax; push [ebp-0x184];
          //                     call [0x401f70] SelectObject; mov esi, eax
          esi = SelectObject(var_184.get(), G.data_477994.getFont(0));
          // [ebp-0x78] SIZE (8 bytes up to [ebp-0x70])
          const var_78 = zeroInit({}, 'W32_SIZE');        // stack-local SDK struct (§12d)
          // 0x434ff4..0x435008: lea ecx, [ebp-0x78]; push ecx; push 0x1; ecx = [ebp-0x14]; push [ecx] + 0x4a13b4;
          //                     push [ebp-0x184]; call [0x401f74] GetTextExtentPoint32A
          GetTextExtentPoint32A(var_184.get(), cadd(G.data_4a13b4, this.tickerCharIndex), 1, var_78);
          SelectObject(var_184.get(), esi);               // 0x43500e..0x435015: push esi; push [ebp-0x184]; call [0x401f70] SelectObject
          // 0x43501b..0x435021: ecx = [ebp-0x78]; edx = [ebp-0x18]; add [edx], ecx
          this.tickerX = (this.tickerX + var_78.field_0x0) | 0;
          this.tickerCharIndex = (this.tickerCharIndex + 1) >>> 0;    // 0x435023..0x435026: ecx = [ebp-0x14]; inc dword [ecx]
          // 0x435028..0x435036: push ebx(0x4a13b4); call sub_469274 (strlen); add esp, 0x4; ecx = [ebp-0x14];
          //                     cmp eax, [ecx]; ja 0x43507f (unsigned)
          if (!ugt(strlen(G.data_4a13b4), this.tickerCharIndex)) {
            this.tickerX = ro_i32(0x488b50);            // 0x435038..0x435040: eax = [0x488b50]; edx = [ebp-0x18]; mov [edx], eax
            this.tickerCharIndex = 0;                           // 0x435042: mov dword [ecx], 0x0
            // 0x435048..0x43505d: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_436c50; cmp byte [eax], 0x0;
            //                     jne 0x43507f
            if (cbyte(G.data_477994.getConfig().getLocalAddress(), 0) === 0) {
              // 0x43505f..0x435068: lea ecx, [edi+0xc8]; mov [ebp-0x10], ecx; call sub_45c563
              this.tickerNames.advanceSelection();
              // 0x43506d..0x43507c: ecx = [ebp-0x10]; call sub_45c472; push eax; push ebx(0x4a13b4); call sub_469210
              //                     (strcpy); add esp, 0x8
              // UNVERIFIED: original can overflow 0x4a13b4 (char[0x100]) here (decision X8: unbounded strcpy)
              strcpy(G.data_4a13b4, this.tickerNames.getCurrentName());
            }
          }
        }

        // 0x43507f — highlight the +0xe4 entry whose +0xbc block matches var_70's +0x20 block (dword +0x4)
        if (var_70 !== 0) {                               // 0x43507f..0x435083: cmp dword [ebp-0x70], 0x0; je 0x4350db
          esi = var_70.getServerAddress();                       // 0x435085..0x43508d: ecx = [ebp-0x70]; call sub_41ee90; mov esi, eax
          ebx = this.serverList.iterateEntries(1);            // 0x43508f..0x43509c: push 0x1; ecx = [edi+0xe4]; call sub_45f0b6; mov ebx, eax
          if (ebx !== 0) {                                // 0x43509e..0x4350a0: test ebx, ebx; je 0x4350db
            // 0x4350a2..0x4350ae: [ebp-0x64] = esi + 0x4 (&esi->field_0x4, re-read each pass); [ebp-0x60] = &this->field_0xe4
            const var_64 = esi;
            do {
              const esi_b = getServerEntrySockAddr(ebx);              // 0x4350b1..0x4350b8: ecx = ebx; call sub_436f20; mov esi, eax
              // 0x4350ba..0x4350c2: ecx = [ebp-0x64]; mov ecx, [ecx]; cmp ecx, [esi+0x4]; je 0x435a64
              if (var_64.field_0x4 === esi_b.field_0x4) {
                // 0x435a64..0x435a88: push 0x0; push 0x3; push 0x2bc; push 0x202; push 0x1e; ecx = ebx; call sub_436d70;
                //                     push eax; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
                drawShadowedTextAligned(var_184.get(), ebx.getEntryComment(), 0x1e, 0x202, 0x2bc, 3, 0);
                ebx = 0;                                  // 0x435a8d: xor ebx, ebx
              } else {
                // 0x4350c8..0x4350d6: push 0x0; ecx = [ebp-0x60]; mov ecx, [ecx]; call sub_45f0b6; mov ebx, eax; jmp 0x435a8f
                ebx = this.serverList.iterateEntries(0);
              }
            } while (ebx !== 0);                          // 0x435a8f..0x435a97: test ebx, ebx; je 0x4350db; jmp 0x4350b1
          }
        }

        // 0x4350db — player count text (+0x18c)
        eax = this.onlinePlayerCount;                            // 0x4350db: mov eax, [edi+0x18c]
        if (eax > 1) {                                    // 0x4350e1..0x4350e4: cmp eax, 0x1; jle 0x435107 (signed)
          // 0x4350e6..0x435102: push eax; push 0x7; push 0xe; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
          //                     call sub_46956c; add esp, 0xc
          sprintf(var_180, G.data_4a0cc0.getString(0xe, 7), eax);
        } else {
          // 0x435107..0x435128: push [edi+0x18c]; push 0x8; push 0xe; ecx = 0x4a0cc0; call sub_467000; push eax;
          //                     push &buf; call sub_46956c; add esp, 0xc
          const s_18c = this.onlinePlayerCount;
          sprintf(var_180, G.data_4a0cc0.getString(0xe, 8), s_18c);
        }
        if (this.onlinePlayerCount > 0) {                        // 0x43512b..0x435132: cmp dword [edi+0x18c], 0x0; jle 0x43515f (signed)
          // 0x435134..0x43515a: push 0x2; push 0x3; push 0x12c; push 0x142; push 0x258; push &buf; push [ebp-0x184];
          //                     ecx = [0x477994]; call sub_41a648
          drawShadowedTextAligned(var_184.get(), var_180, 0x258, 0x142, 0x12c, 3, 2);
        }
        // 0x43515f..0x435173: push [ebp-0x184]; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x68] (ReleaseDC; result unused)
        var_1ac.releaseDC(var_184.get());
        var_1bc.field_0x0 = 0;                            // 0x435176: mov dword [ebp-0x1bc], 0x0
        var_1bc.field_0x4 = ro_i32(0x488b4c);             // 0x435180..0x435185: eax = [0x488b4c]; mov [ebp-0x1b8], eax
        var_1bc.field_0x8 = ro_i32(0x488b48);             // 0x43518b..0x435190: eax = [0x488b48]; mov [ebp-0x1b4], eax
        var_1bc.field_0xc = ro_i32(0x488b54);             // 0x435196..0x43519b: eax = [0x488b54]; mov [ebp-0x1b0], eax
        // 0x4351a1..0x4351c2: push 0x10; push &rect; push dword [edi]; push [0x488b4c]; push 0x0; push [ebp-0x1ac];
        //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(0, ro_i32(0x488b4c), this.backgroundSurface, var_1bc, 0x10);
        var_1bc.field_0x0 = ro_i32(0x488b50);             // 0x4351c5..0x4351ca: eax = [0x488b50]; mov [ebp-0x1bc], eax
        var_1bc.field_0x4 = ro_i32(0x488b4c);             // 0x4351d0..0x4351d5: eax = [0x488b4c]; mov [ebp-0x1b8], eax
        var_1bc.field_0x8 = 0x320;                        // 0x4351db: mov dword [ebp-0x1b4], 0x320
        var_1bc.field_0xc = ro_i32(0x488b54);             // 0x4351e5..0x4351ea: eax = [0x488b54]; mov [ebp-0x1b0], eax
        // 0x4351f0..0x435215: push 0x10; push &rect; push dword [edi]; push [0x488b4c]; push [0x488b50];
        //                     push [ebp-0x1ac]; call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(ro_i32(0x488b50), ro_i32(0x488b4c), this.backgroundSurface, var_1bc, 0x10);
      }

      // 0x435218 — second panel (+0x188)
      if (this.isServerListOpen !== 0) {                        // 0x435218..0x43521f: cmp dword [edi+0x188], 0x0; je 0x435339
        var_1bc.field_0x0 = ro_i32(0x488b78);             // 0x435225..0x43522a: eax = [0x488b78]; mov [ebp-0x1bc], eax
        var_1bc.field_0x4 = ro_i32(0x488b7c);             // 0x435230..0x435235: eax = [0x488b7c]; mov [ebp-0x1b8], eax
        var_1bc.field_0x8 = ro_i32(0x488b80);             // 0x43523b..0x435240: eax = [0x488b80]; mov [ebp-0x1b4], eax
        var_1bc.field_0xc = ro_i32(0x488b84);             // 0x435246..0x43524b: eax = [0x488b84]; mov [ebp-0x1b0], eax
        // 0x435251..0x435277: push 0x10; push &rect; push [edi+0x4]; push [0x488b94]; push [0x488b88];
        //                     push [ebp-0x1ac]; call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(ro_i32(0x488b88), ro_i32(0x488b94), this.buttonsSurface, var_1bc, 0x10);
        // 0x43527a..0x435285: lea ecx, [edi+0xe8]; eax = [ecx]; mov [ebp-0x8], ecx; call [eax] (CTextWidget2 slot 0)
        const var_8 = this.serverScrollBar;
        var_8.draw();
        // 0x435287..0x4352a1: lea eax, [ebp-0x184]; push eax; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x44] (GetDC);
        //                     test eax, eax; jne 0x435339
        if (var_1ac.getDC(var_184) === 0) {
          esi = ro_i32(0x488b9c);                         // 0x4352a7: mov esi, [0x488b9c]
          ebx = this.serverList.iterateEntries(1);            // 0x4352ad..0x4352ba: push 0x1; ecx = [edi+0xe4]; call sub_45f0b6; mov ebx, eax
          var_1a0 = 0;                                    // 0x4352bc..0x4352be: xor ecx, ecx; mov [ebp-0x1a0], ecx
          // 0x4352c4..0x4352d4: ecx = [ebp-0x8]; call sub_419060; xor ecx, ecx; cmp eax, ecx; jle 0x43530d (signed);
          //                     test ebx, ebx; je 0x43530d
          if ((var_8.getValue() | 0) > 0 && ebx !== 0) {
            // 0x4352d6..0x4352e2: [ebp-0x5c] = &this->field_0xe4; [ebp-0x58] = [ebp-0x8]
            do {
              // 0x4352e5..0x4352f1: push 0x0; ecx = [ebp-0x5c]; mov ecx, [ecx]; call sub_45f0b6; mov ebx, eax
              ebx = this.serverList.iterateEntries(0);
              var_1a0 = (var_1a0 + 1) | 0;                // 0x4352f3: inc dword [ebp-0x1a0]
              // 0x4352f9..0x43530b: ecx = [ebp-0x58]; call sub_419060; cmp eax, [ebp-0x1a0]; jle 0x43530d (signed);
              //                     test ebx, ebx; jne 0x4352e5
            } while ((var_8.getValue() | 0) > var_1a0 && ebx !== 0);
          }
          // 0x43530d..0x43531c: test ebx, ebx; je 0x435322; ecx = [0x488ba4] + -0xe; cmp ecx, esi; jg 0x435a9c (signed)
          if (ebx !== 0 && ((ro_i32(0x488ba4) + -0xe) | 0) > esi) {
            // 0x435a9c..0x435aa2: lea ecx, [edi+0xe4]; mov [ebp-0x54], ecx
            for (;;) {
              // 0x435aa5..0x435ab9: ecx = ebx; call sub_436d30; push eax; push 0x488c7b ("%s"); push &buf; call sub_46956c
              sprintf(var_180, 0x488c7b, ebx.getEntryName());
              // 0x435abe..0x435aee: push 0x0; push 0x1; push [0x488ba0] - ([0x488b98] + 0x28); push esi;
              //                     push [0x488b98]; push &buf; push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(var_184.get(), var_180, ro_i32(0x488b98), esi,
                (ro_i32(0x488ba0) - ((ro_i32(0x488b98) + 0x28) | 0)) | 0, 1, 0);
              // 0x435af3..0x435b07: ecx = ebx; call sub_436d50; push eax; push 0x488c85 ("%ld"); push &buf; call sub_46956c
              sprintf(var_180, 0x488c85, ebx.getEntryNumber());
              // 0x435b0c..0x435b30: push 0x0; push 0x65; push 0x28; push esi; push [0x488ba0] + -0x14; push &buf;
              //                     push [ebp-0x184]; ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(var_184.get(), var_180, (ro_i32(0x488ba0) + -0x14) | 0, esi, 0x28, 0x65, 0);
              esi = (esi + 0xf) | 0;                      // 0x435b35: add esi, 0xf (0x435b38: add esp, 0x18)
              // 0x435b3b..0x435b47: push 0x0; ecx = [ebp-0x54]; mov ecx, [ecx]; call sub_45f0b6; mov ebx, eax
              ebx = this.serverList.iterateEntries(0);
              if (ebx === 0) break;                       // 0x435b49..0x435b4b: test ebx, ebx; je 0x435322
              // 0x435b51..0x435b62: ecx = [0x488ba4] + -0xe; cmp ecx, esi; jg 0x435aa5 (signed); jmp 0x435322
              if (!(((ro_i32(0x488ba4) + -0xe) | 0) > esi)) break;
            }
          }
          // 0x435322..0x435336: push [ebp-0x184]; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x68] (ReleaseDC; result unused)
          var_1ac.releaseDC(var_184.get());
        }
      }

      // 0x435339 — bottom message panel when sub_41ef30(APP) == 0
      // 0x435339..0x435346: ecx = [0x477994]; call sub_41ef30; test eax, eax; jne 0x4354e6
      if (G.data_477994.hasServerReply() === 0) {
        // 0x43534c..0x435359: ecx = [0x477994]; call sub_419020; test eax, eax; je 0x435375
        if (G.data_477994.getFocusedWidget() !== 0) {
          G.data_477994.setFocusedWidget(0);                   // 0x43535b..0x435363: push 0x0; ecx = [0x477994]; call sub_4072c0
          this.chatInput.setFocused(0);                 // 0x435368..0x435370: push 0x0; lea ecx, [edi+0x234]; call sub_4072e0 (al result unused)
        }
        var_1bc.field_0x0 = 0;                            // 0x435375..0x435377: xor eax, eax; mov [ebp-0x1bc], eax
        var_1bc.field_0x4 = 0x252;                        // 0x43537d: mov dword [ebp-0x1b8], 0x252
        var_1bc.field_0x8 = 0x258;                        // 0x435387: mov dword [ebp-0x1b4], 0x258
        var_1bc.field_0xc = 0x2b6;                        // 0x435391: mov dword [ebp-0x1b0], 0x2b6
        // 0x43539b..0x4353bc: push 0x10; push &rect; push [edi+0x4]; push 0xfa; push 0x64; push [ebp-0x1ac];
        //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(0x64, 0xfa, this.buttonsSurface, var_1bc, 0x10);
        // 0x4353bf..0x4353d9: lea eax, [ebp-0x184]; push eax; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x44] (GetDC);
        //                     test eax, eax; jne 0x4354e6
        if (var_1ac.getDC(var_184) === 0) {
          eax = i16(this.serverStatus);                     // 0x4353df: movsx eax, word [edi+0x190]
          // 0x4353e6..0x4353f5: cmp eax, 1; je 0x4353fa; cmp eax, 2; je 0x435432; cmp eax, 3; je 0x435467; jmp 0x43549c
          let idx: any;
          if (eax === 1) {
            idx = 9;                                      // 0x43540d: push 0x9
          } else if (eax === 2) {
            idx = 0xa;                                    // 0x435445: push 0xa
          } else if (eax === 3) {
            idx = 0xb;                                    // 0x43547a: push 0xb
          } else {
            idx = 0xc;                                    // 0x4354af: push 0xc
          }
          // 0x4353fa..0x435428 (and the three sibling blocks): push 0x0; push 0x68; push 0x244; push 0x118; push 0x190;
          //   push idx; push 0xe; ecx = 0x4a0cc0; call sub_467000; push eax; push [ebp-0x184]; ecx = [0x477994];
          //   call sub_41a648 (the five leading pushes are slots s2..s6 of sub_41a648, _abi.md §8 rows 1527-1530)
          drawShadowedTextAligned(var_184.get(), G.data_4a0cc0.getString(0xe, idx), 0x190, 0x118, 0x244, 0x68, 0);
          // 0x4354cf..0x4354e3: push [ebp-0x184]; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x68] (ReleaseDC; result unused)
          var_1ac.releaseDC(var_184.get());
        }
      }

      // 0x4354e6..0x4354ee: xor eax, eax; cmp [edi+0x2d0], eax; jns 0x435b67 (sign of +0x2d0)
      if (this.leaveState >= 0) {
        // 0x435b67..0x435b74: ecx = [0x477994]; call sub_419020; test eax, eax; je 0x435b90
        if (G.data_477994.getFocusedWidget() !== 0) {
          G.data_477994.setFocusedWidget(0);                   // 0x435b76..0x435b7e: push 0x0; ecx = [0x477994]; call sub_4072c0
          this.chatInput.setFocused(0);                 // 0x435b83..0x435b8b: push 0x0; lea ecx, [edi+0x234]; call sub_4072e0 (al result unused)
        }
        var_1bc.field_0x0 = 0;                            // 0x435b90..0x435b92: xor eax, eax; mov [ebp-0x1bc], eax
        var_1bc.field_0x4 = 0x252;                        // 0x435b98: mov dword [ebp-0x1b8], 0x252
        var_1bc.field_0x8 = 0x258;                        // 0x435ba2: mov dword [ebp-0x1b4], 0x258
        var_1bc.field_0xc = 0x2b6;                        // 0x435bac: mov dword [ebp-0x1b0], 0x2b6
        // 0x435bb6..0x435bd7: push 0x10; push &rect; push [edi+0x4]; push 0xfa; push 0x64; push [ebp-0x1ac];
        //                     call [[ebp-0x1ac]+0x1c] (BltFast; result unused)
        var_1ac.bltFast(0x64, 0xfa, this.buttonsSurface, var_1bc, 0x10);
        // 0x435bda..0x435bf4: lea eax, [ebp-0x184]; push eax; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x44] (GetDC);
        //                     test eax, eax; jne 0x435533
        if (var_1ac.getDC(var_184) === 0) {
          // 0x435bfa..0x435c01: cmp dword [edi+0x2d4], 0x0; jns 0x435c38 (sign of +0x2d4)
          // 0x435c03..0x435c31 / 0x435c38..0x435c66: push 0x0; push 0x68; push 0x244; push 0x118; push 0x190;
          //   push 0xd / 0xe; push 0xe; ecx = 0x4a0cc0; call sub_467000; push eax; push [ebp-0x184];
          //   ecx = [0x477994]; call sub_41a648 (_abi.md §8 rows 1536-1537)
          if (this.chosenButton < 0) {
            drawShadowedTextAligned(var_184.get(), G.data_4a0cc0.getString(0xe, 0xd), 0x190, 0x118, 0x244, 0x68, 0);
          } else {
            drawShadowedTextAligned(var_184.get(), G.data_4a0cc0.getString(0xe, 0xe), 0x190, 0x118, 0x244, 0x68, 0);
          }
          // 0x435c6b..0x435c7f: push [ebp-0x184]; push [ebp-0x1ac]; call [[ebp-0x1ac]+0x68] (ReleaseDC; result unused)
          var_1ac.releaseDC(var_184.get());
        }
        // 0x435c82: jmp 0x435533
      } else {
        // 0x4354f4..0x435503: lea ecx, [edi+0x2a8]; call sub_436cf0; xor ecx, ecx; cmp eax, ecx; jle 0x435533 (signed)
        // 0x435505..0x435512: ecx = [0x477994]; call sub_419020; test eax, eax; jne 0x435533
        if ((countLobbyPlayers(this.lobbyPlayers) | 0) > 0 && G.data_477994.getFocusedWidget() === 0) {
          // 0x435514..0x435524: lea eax, [edi+0x234]; push eax; ecx = [0x477994]; mov [ebp-0x4], eax; call sub_4072c0
          G.data_477994.setFocusedWidget(this.chatInput);
          this.chatInput.setFocused(1);                 // 0x435529..0x43552e: push 0x1; ecx = [ebp-0x4]; call sub_4072e0 (al result unused)
        }
      }

      // 0x435533
      this.stepLeaveGameHandshake();                                    // 0x435533..0x435535: ecx = edi; call sub_4345f1 (result unused)
      if (this.leaveState < 0) {                          // 0x43553a..0x435541: cmp dword [edi+0x2d0], 0x0; jns 0x435550
        return this.chosenButton;                           // 0x435543..0x43554f: mov eax, [edi+0x2d4]; ret
      }
      return 0;                                           // 0x435550..0x435558: xor eax, eax; ret
    }

    // Port of sub_435f75 — PseudoC-result/sub_435f75.c; ghidra fcn.00435f75.c; disasm 0x435f75
    // Mouse click. __thiscall: ecx = this (spilled to [ebp-0x68] @0x435f7e), 2 stack slots (ret 0x8):
    // s0 = x (word [ebp+0x8], read movzx), s1 = y (word [ebp+0xc] → si @0x435f81). Every exit returns eax = 0.
    /** Mouse click: selects session/player rows, toggles lists, presses buttons, sets sort mode. */
    handleMouseDown(x: any, y: any): any {
      const si = lo16u(y);                               // 0x435f81: mov si, word [ebp+0xc]
      const var_64 = G.data_477994.getPeerList();           // 0x435f85..0x435f90: ecx = [0x477994]; call sub_419120; mov [ebp-0x64], eax
      const var_50 = G.data_477994.getPrimarySurface();           // 0x435f93..0x435f9e: ecx = [0x477994]; call sub_407800; mov [ebp-0x50], eax
      // 0x435fa4..0x435fab: cmp dword [eax+0x2d4], 0x0; jns 0x435ffb
      if ((this.chosenButton | 0) >= 0) {
        return 0;                                         // 0x435ffb: xor eax, eax; ret 0x8
      }
      // 0x435fad..0x435fb4: cmp dword [eax+0x188], 0x0; je 0x4360a8
      if (this.isServerListOpen !== 0) {
        const ecx = lo16u(x);                            // 0x435fba: movzx ecx, word [ebp+0x8]
        // 0x435fbe..0x435fdf: cmp ecx, [0x488b98]; jl; cmp ecx, [0x488ba0]; jg; movzx edx, si; cmp edx, [0x488b9c]; jl;
        //                     cmp edx, [0x488ba4]; jle 0x436006
        if (ecx >= ro_i32(0x488b98) && ecx <= ro_i32(0x488ba0) && si >= ro_i32(0x488b9c) && si <= ro_i32(0x488ba4)) {
          // 0x436006
          let edi: any = this.serverScrollBar.getValue();        // 0x436006..0x436014: lea ecx, [this+0xe8]; call sub_419060; mov edi, eax
          // 0x436016..0x436025: movzx eax, si; sub eax, [0x488b9c]; mov ecx, 0xf; cdq; idiv ecx
          const eax = ((si - ro_i32(0x488b9c)) | 0) / 0xf | 0;
          edi = (edi + eax) | 0;                          // 0x436027: add edi, eax
          // 0x436029..0x436032: lea ecx, [this+0xe4]; mov [ebp-0x30], ecx (local alias of &this->field_0xe4)
          // 0x436035..0x43603e: mov ecx, [ecx]; call sub_436cd0; cmp eax, edi; jle 0x435ffb (signed)
          // X5: [this+0xe4] = CAppSub10810 (CList at +0, held as field_0x0); sub_436cd0 is CList-typed → field_0x0
          if ((this.serverList.field_0x0.getCountSigned() | 0) <= edi) {
            return 0;                                     // 0x435ffb
          }
          let ebx: any = 0;                                    // 0x436040: xor ebx, ebx
          let esi: any = this.serverList.iterateEntries(1);     // 0x436042..0x43604e: push 0x1; ecx = [[ebp-0x30]]; call sub_45f0b6; mov esi, eax
          if (esi === 0) {                                // 0x436050..0x436052: test esi, esi; je 0x435ffb
            return 0;
          }
          // 0x436054..0x43607b: [ebp-0x4c] = &this->field_0x2d8, [ebp-0x48] = &this->field_0x2d0,
          //                     [ebp-0x44] = &this->field_0x188, [ebp-0x40] = [ebp-0x30] (local aliases)
          for (;;) {
            // 0x43607e..0x436080: cmp ebx, edi; je 0x436231
            if (ebx === edi) {
              // 0x436231..0x43623b: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
              G.data_477994.playSound(0, 0);
              // 0x436240..0x436249: ecx = esi; call sub_436d10; test eax, eax; jne 0x43626b
              // 0x43624b..0x436256: cmp word [this+0x27c], 0x0; js 0x43626b (sign of the 16-bit value)
              if (isServerEntrySelected(esi) === 0 && i16(this.joinedSlot) >= 0) {
                this.serverSelectTick = readTickCount() >>> 0;  // 0x436258..0x436260: call sub_408b87; mov [[ebp-0x4c]], eax
                this.leaveState = 0;                   // 0x436262..0x436265: mov dword [[ebp-0x48]], 0x0
              }
              setServerEntrySelected(esi, 1);                         // 0x43626b..0x43626f: push 0x1; ecx = esi; call sub_436f40
              this.isServerListOpen = 0;                     // 0x436274..0x436277: mov dword [[ebp-0x44]], 0x0
              // 0x43627d: jmp 0x43608f
            } else {
              setServerEntrySelected(esi, 0);                         // 0x436086..0x43608a: push 0x0; ecx = esi; call sub_436f40
            }
            // 0x43608f
            ebx = (ebx + 1) | 0;                          // 0x43608f: inc ebx
            esi = this.serverList.iterateEntries(0);       // 0x436090..0x43609c: push 0x0; ecx = [[ebp-0x40]]; call sub_45f0b6; mov esi, eax
            if (esi === 0) {                              // 0x43609e..0x4360a0: test esi, esi; je 0x435ffb
              return 0;
            }
            // 0x4360a6: jmp 0x43607e
          }
        }
        // 0x435fe1..0x435fee: movzx edx, si; push edx; push ecx; ecx = this + 0xe8; call sub_406f90
        if (this.serverScrollBar.handleMouseDown(ecx, si) !== 0) { // 0x435ff3..0x435ff5: test eax, eax; je 0x4360a8
          return 0;                                       // 0x435ffb
        }
      }
      // 0x4360a8
      const eax = lo16u(x);                              // 0x4360a8: movzx eax, word [ebp+0x8]
      const var_2c = eax;                                 // 0x4360b2: mov [ebp-0x2c], eax
      // 0x4360ac..0x4360dc: cmp eax, [0x488b88]; jl; cmp eax, [0x488b90]; jg; movzx ecx, si; cmp ecx, [0x488b8c]; jl;
      //                     cmp ecx, [0x488b94]; jg; cmp dword [this+0x2d0], 0x0; js 0x436282
      if (eax >= ro_i32(0x488b88) && eax <= ro_i32(0x488b90) && si >= ro_i32(0x488b8c) && si <= ro_i32(0x488b94) &&
          (this.leaveState | 0) < 0) {
        // 0x436282..0x43628d: lea eax, [this+0x188]; cmp dword [eax], 0x0; mov [ebp-0x4], eax (local alias)
        if (this.isServerListOpen === 0) {                   // 0x436290: jne 0x4362ae
          const eax_t = readTickCount();                     // 0x436292: call sub_408b87
          // 0x436297..0x4362a8: ecx = [this+0x2d8]; add ecx, 0x2710; cmp eax, ecx; jl 0x435ffb (signed)
          if ((eax_t | 0) < ((this.serverSelectTick + 0x2710) | 0)) {
            return 0;                                     // 0x435ffb
          }
        }
        // 0x4362ae..0x4362b8: mov eax, 0x1; ecx = [ebp-0x4]; sub eax, [ecx]; mov [ecx], eax
        this.isServerListOpen = (1 - this.isServerListOpen) | 0;
        G.data_477994.playSound(0, 0);                  // 0x4362ba..0x4362c4: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
        return 0;                                         // 0x4362c9: xor eax, eax; ret 0x8
      }
      // 0x4360e2..0x4360e7: xor ecx, ecx; mov [this+0x188], ecx
      this.isServerListOpen = 0;
      // 0x4360ed..0x43610e: cmp eax, [0x488a78]; jl; cmp eax, [0x488a80]; jg; movzx ebx, si; cmp ebx, [0x488a7c]; jl;
      //                     cmp ebx, [0x488a84]; jle 0x4362d4
      if (eax >= ro_i32(0x488a78) && eax <= ro_i32(0x488a80) && si >= ro_i32(0x488a7c) && si <= ro_i32(0x488a84)) {
        // 0x4362d4
        let edi: any = this.peerScrollBar.getValue();          // 0x4362d4..0x4362df: lea ecx, [this+0x20]; call sub_419060; mov edi, eax
        // 0x4362e1..0x4362f0: movzx eax, si; sub eax, [0x488a7c]; mov ecx, 0xf; cdq; idiv ecx
        const q = ((si - ro_i32(0x488a7c)) | 0) / 0xf | 0;
        edi = (edi + q) | 0;                              // 0x4362f2: add edi, eax
        // 0x4362f4..0x4362fe: ecx = [ebp-0x64]; call sub_436cb0; cmp eax, edi; jle 0x435ffb (signed)
        if ((var_64.getItemCount() | 0) <= edi) {
          return 0;                                       // 0x435ffb
        }
        let esi: any = var_64.getFirstOrNextItem(1);                  // 0x436304..0x43630e: push 0x1; ecx = [ebp-0x64]; call sub_43e305; mov esi, eax
        let ebx: any = 0;                                      // 0x436310: xor ebx, ebx
        this.hasChosenSession = ebx;                          // 0x436312..0x436315: mov [this+0x10], ebx
        // 0x436318..0x43631a: test esi, esi; jne 0x4364c5
        if (esi !== 0) {
          // 0x4364c5..0x4364c8: add ecx, 0x10; mov [ebp-0x3c], ecx (local alias of &this->field_0x10)
          for (;;) {
            // 0x4364cb..0x4364cd: cmp ebx, edi; je 0x4364ee
            if (ebx === edi) {
              // 0x4364ee..0x4364f6: mov ecx, 0x1; edx = [ebp-0x3c]; mov [edx], ecx
              this.hasChosenSession = 1;
              esi.setSessionChosen(1);                         // 0x4364f8..0x4364fb: push ecx (1); ecx = esi; call sub_436f60
              // 0x436500: jmp 0x4364d8
            } else {
              esi.setSessionChosen(0);                         // 0x4364cf..0x4364d3: push 0x0; ecx = esi; call sub_436f60
            }
            // 0x4364d8
            ebx = (ebx + 1) | 0;                          // 0x4364d8: inc ebx
            esi = var_64.getFirstOrNextItem(0);                  // 0x4364d9..0x4364e3: push 0x0; ecx = [ebp-0x64]; call sub_43e305; mov esi, eax
            if (esi === 0) break;                         // 0x4364e5..0x4364e9: test esi, esi; jne 0x4364cb; jmp 0x436320
          }
        }
        // 0x436320..0x43632a: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
        G.data_477994.playSound(0, 0);
        return 0;                                         // 0x43632f: jmp 0x435ffb
      }
      // 0x436114..0x436121: movzx ebx, si; push ebx; push eax; ecx = this + 0x194; call sub_406f90
      if (this.lobbyScrollBar.handleMouseDown(eax, si) !== 0) { // 0x436126..0x436128: test eax, eax; jne 0x435ffb
        return 0;
      }
      // 0x43612e..0x436139: push ebx; push [ebp-0x2c]; ecx = this + 0x20; call sub_406f90
      if (this.peerScrollBar.handleMouseDown(var_2c, si) !== 0) { // 0x43613e..0x436140: test eax, eax; jne 0x435ffb
        return 0;
      }
      let edi: any = 1;                                        // 0x436146: mov edi, 0x1
      if (this.hasChosenSession !== 0) {                      // 0x43614b..0x436152: cmp dword [this+0x10], 0x0; je 0x436156
        edi = 0;                                          // 0x436154: xor edi, edi
      }
      let ebx: any = edi;                                      // 0x436156: mov ebx, edi
      // 0x436158..0x43615b: cmp edi, 0x3; jl 0x436334
      if (edi < 3) {
        const ax = lo16u(x);                             // 0x436334: movzx eax, word [ebp+0x8]
        // 0x436338..0x43633d: mov edx, edi; shl edx, 0x4; add edx, 0x488a54 (row pointer: {x, y, x2, y2} ends at edx)
        let edx: any = ((edi << 4) + 0x488a54) | 0;
        do {
          // 0x436343..0x436369: ecx = [edx-0xc]; cmp ecx, eax; jg; movzx ecx, word [ebp+0x8]; cmp ecx, [edx-0x4]; jg;
          //                     movzx ecx, si; cmp ecx, [edx-0x8]; jl; cmp ecx, [edx]; jg 0x436433
          if (!(ro_i32(edx - 0xc) > ax) && !(lo16u(x) > ro_i32(edx - 0x4)) && !(si < ro_i32(edx - 0x8)) &&
              !(si > ro_i32(edx))) {
            // 0x43636f
            let edi_6: any = 9;                                // 0x43636f: mov edi, 0x9
            if (ebx === 0) {                              // 0x436374..0x436376: test ebx, ebx; je 0x436384
              edi_6 = 5;                                  // 0x436384: mov edi, 0x5
            } else if (ebx === 1) {                       // 0x436378..0x43637b: cmp ebx, 0x1; je 0x43638b
              // 0x43638b..0x436392: cmp dword [this+0x14], 0x0; je 0x435ffb
              if (this.hasServerReply === 0) {
                return 0;                                 // 0x435ffb
              }
              edi_6 = 7;                                  // 0x436398: mov edi, 0x7
            } else if (ebx === 2) {                       // 0x43637d..0x436380: cmp ebx, 0x2; je 0x43639f
              edi_6 = 9;                                  // 0x43639f: mov edi, 0x9
            }
            // 0x4363a4..0x4363ae: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
            G.data_477994.playSound(0, 0);
            // 0x4363b3..0x4363d9: ecx = edi << 4; [ebp-0x60..-0x54] = rows 0x488a48/4c/50/54 + ecx (source RECT)
            const var_60 = zeroInit({}, 'W32_RECT');      // stack-local SDK struct (§12d)
            var_60.field_0x0 = ro_i32(0x488a48 + (edi_6 << 4)); // 0x4363b8..0x4363be: mov [ebp-0x60], edx
            var_60.field_0x4 = ro_i32(0x488a4c + (edi_6 << 4)); // 0x4363c1..0x4363c7: mov [ebp-0x5c], edx
            var_60.field_0x8 = ro_i32(0x488a50 + (edi_6 << 4)); // 0x4363ca..0x4363d0: mov [ebp-0x58], edx
            var_60.field_0xc = ro_i32(0x488a54 + (edi_6 << 4)); // 0x4363d3..0x4363d9: mov [ebp-0x54], ecx
            // 0x4363dc..0x436401: push 0x11; push &rect; push [this+0x4]; push [0x488a4c + ebx*16]; push [0x488a48 + ebx*16];
            //                     push [ebp-0x50]; call [[ebp-0x50]+0x1c] (IDirectDrawSurface::BltFast; result unused)
            var_50.bltFast(ro_i32(0x488a48 + (ebx << 4)), ro_i32(0x488a4c + (ebx << 4)), this.buttonsSurface,
              var_60, 0x11);
            this.leaveState = 0;                       // 0x436404..0x436407: mov dword [this+0x2d0], 0x0
            Sleep(0xfa);                                  // 0x436411..0x436416: push 0xfa; call [0x401f14] (Sleep)
            this.chosenButton = (ebx + 1) | 0;           // 0x43641c..0x436422: lea ecx, [ebx+0x1]; mov [this+0x2d4], ecx
            return 0;                                     // 0x436428: xor eax, eax; ret 0x8
          }
          // 0x436433..0x43643a: add edx, 0x10; inc ebx; cmp ebx, 0x3; jl 0x436343
          edx = (edx + 0x10) | 0;
          ebx = (ebx + 1) | 0;
        } while (ebx < 3);
        // 0x436440: jmp 0x436161
      }
      // 0x436161
      const eax2 = lo16u(x);                             // 0x436161: movzx eax, word [ebp+0x8]
      // 0x436165..0x436186: [0x488af8] <= x <= [0x488b00] && [0x488afc] <= y <= [0x488b04] → 0x436445
      if (eax2 >= ro_i32(0x488af8) && eax2 <= ro_i32(0x488b00) && si >= ro_i32(0x488afc) && si <= ro_i32(0x488b04)) {
        // 0x436445..0x43644f: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
        G.data_477994.playSound(0, 0);
        // 0x436454..0x43645e: ecx = [ebp-0x64]; call sub_436e20; test eax, eax; je 0x436462
        if (var_64.getSortMode() !== 0) {
          var_64.setSortMode(0);                          // 0x43646e..0x436473: push 0x0; ecx = [ebp-0x64]; call sub_43e465
        } else {
          // 0x436462..0x436464: push 0x2; call sub_43e465 — ecx is not reloaded: it is still [ebp-0x64], because
          // sub_436e20 only spills ecx to its frame (0x436e24) and never writes it.
          var_64.setSortMode(2);
        }
        return 0;                                         // 0x436469 / 0x436478: jmp 0x435ffb
      }
      // 0x43618c..0x4361ad: [0x488b18] <= x <= [0x488b20] && [0x488b1c] <= y <= [0x488b24] → 0x43647d
      if (eax2 >= ro_i32(0x488b18) && eax2 <= ro_i32(0x488b20) && si >= ro_i32(0x488b1c) && si <= ro_i32(0x488b24)) {
        G.data_477994.playSound(0, 0);                  // 0x43647d..0x436487: push 0x0; push 0x0; call sub_41d670
        var_64.setSortMode(3);                            // 0x43648c..0x436491: push 0x3; ecx = [ebp-0x64]; call sub_43e465
        return 0;                                         // 0x436496: xor eax, eax; ret 0x8
      }
      // 0x4361b3..0x4361d4: [0x488b28] <= x <= [0x488b30] && [0x488b2c] <= y <= [0x488b34] → 0x4364a1
      if (eax2 >= ro_i32(0x488b28) && eax2 <= ro_i32(0x488b30) && si >= ro_i32(0x488b2c) && si <= ro_i32(0x488b34)) {
        G.data_477994.playSound(0, 0);                  // 0x4364a1..0x4364ab: push 0x0; push 0x0; call sub_41d670
        var_64.setSortMode(5);                            // 0x4364b0..0x4364b5: push 0x5; ecx = [ebp-0x64]; call sub_43e465
        return 0;                                         // 0x4364ba: xor eax, eax; ret 0x8
      }
      // 0x4361da..0x436207: x < [0x488b38] || x > [0x488b40] || y < [0x488b3c] || y > [0x488b44] → 0x435ffb
      if (eax2 < ro_i32(0x488b38) || eax2 > ro_i32(0x488b40) || si < ro_i32(0x488b3c) || si > ro_i32(0x488b44)) {
        return 0;
      }
      G.data_477994.playSound(0, 0);                    // 0x43620d..0x436217: push 0x0; push 0x0; call sub_41d670
      var_64.setSortMode(4);                              // 0x43621c..0x436221: push 0x4; ecx = [ebp-0x64]; call sub_43e465
      return 0;                                           // 0x436226: xor eax, eax; ret 0x8
    }

    // Port of sub_436502 — PseudoC-result/sub_436502.c; ghidra fcn.00436502.c; disasm 0x436502
    // __thiscall: ecx = this (ebx @0x43650b), 2 stack slots (ret 0x8): s0 = x (word, si), s1 = y (word, di).
    // Forwards (x, y, 1) to sub_406c00 of the three CTextWidget2 members. Returns the last sub_406c00 result.
    /** Mouse release: forwards (x, y, released) to the three scroll bar widgets. */
    handleMouseUp(x: any, y: any): any {
      const si = lo16u(x);                               // 0x43650d: mov si, word [ebp+0x8]
      const di = lo16u(y);                               // 0x436511: mov di, word [ebp+0xc]
      // 0x436515..0x436528: push 0x1; movzx ecx, di; push ecx; movzx edx, si; push edx; [ebp-0x8] = ecx; [ebp-0x4] = edx;
      //                     lea ecx, [ebx+0x20]; call sub_406c00
      const var_8 = di;
      const var_4 = si;
      this.peerScrollBar.dragThumb(var_4, var_8, 1);
      // 0x43652d..0x43653d: push 0x1; push [ebp-0x8]; push [ebp-0x4]; lea ecx, [ebx+0xe8]; call sub_406c00
      this.serverScrollBar.dragThumb(var_4, var_8, 1);
      // 0x436542..0x436552: push 0x1; push [ebp-0x8]; push [ebp-0x4]; lea ecx, [ebx+0x194]; call sub_406c00
      return this.lobbyScrollBar.dragThumb(var_4, var_8, 1); // 0x43655d: ret 0x8 (eax = sub_406c00 result)
    }

    // Port of sub_436560 — PseudoC-result/sub_436560.c; ghidra fcn.00436560.c; disasm 0x436560
    // Mouse move. __thiscall: ecx = this (spilled to [ebp-0x1c] @0x436569), 2 stack slots (ret 0x8):
    // s0 = x (word, di), s1 = y (word, si). _abi.json returns: none.
    /** Mouse move: tracks hovered button (hover sound) and drags the three scroll bars. */
    handleMouseMove(x: any, y: any): any {
      const di = lo16u(x);                               // 0x43656c: mov di, word [ebp+0x8]
      const si = lo16u(y);                               // 0x436570: mov si, word [ebp+0xc]
      let var_18: any = -1;                                    // 0x436574: mov dword [ebp-0x18], 0xffffffff
      let var_14: any = 1;                                     // 0x43657b: mov dword [ebp-0x14], 0x1
      // 0x436582..0x43658d: ecx = [ebp-0x1c]; xor edx, edx; cmp [ecx+0x2d4], edx; jns 0x436618
      if ((this.chosenButton | 0) >= 0) {
        return;                                           // 0x43661e: ret 0x8 — returns: none (_abi.json); eax not set for the caller
      }
      if (this.hasChosenSession !== 0) {                      // 0x436593..0x436596: cmp [ecx+0x10], edx; je 0x43659b
        var_14 = 0;                                       // 0x436598: mov [ebp-0x14], edx
      }
      let ebx: any = var_14;                                   // 0x43659b: mov ebx, [ebp-0x14]
      // 0x43659e..0x4365a2: cmp dword [ebp-0x14], 0x3; jl 0x436621
      if (var_14 < 3) {
        const eax = di;                                   // 0x436621: movzx eax, di
        // 0x436624..0x43662a: lea ecx, [this+0x14]; mov [ebp-0x10], ecx (local alias of &this->field_0x14)
        // 0x43662d..0x436633: edx = [ebp-0x14] << 4; add edx, 0x488a54 (row pointer)
        let edx: any = ((var_14 << 4) + 0x488a54) | 0;
        do {
          // 0x436639..0x436652: ecx = [edx-0xc]; cmp ecx, eax; jg; movzx ecx, di; cmp ecx, [edx-0x4]; jg;
          //                     movzx ecx, si; cmp ecx, [edx-0x8]; jl; cmp ecx, [edx]; jg 0x43665c
          if (!(ro_i32(edx - 0xc) > eax) && !(di > ro_i32(edx - 0x4)) && !(si < ro_i32(edx - 0x8)) &&
              !(si > ro_i32(edx))) {
            // 0x436654..0x436657: cmp ebx, 0x1; je 0x43666a
            // 0x43666a..0x436670: ecx = [ebp-0x10]; cmp dword [ecx], 0x0; je 0x43665c; jmp 0x436659
            if (ebx !== 1 || this.hasServerReply !== 0) {
              var_18 = ebx;                               // 0x436659: mov [ebp-0x18], ebx
            }
          }
          // 0x43665c..0x436663: add edx, 0x10; inc ebx; cmp ebx, 0x3; jl 0x436639
          edx = (edx + 0x10) | 0;
          ebx = (ebx + 1) | 0;
        } while (ebx < 3);
        // 0x436665: jmp 0x4365a4
      }
      // 0x4365a4
      const ecx = var_18;                                 // 0x4365a4: mov ecx, [ebp-0x18]
      // 0x4365a7..0x4365b4: cmp ecx, -0x1; je 0x4365c5; edx = [this+0xc]; cmp edx, ecx; je 0x4365c5
      if (ecx !== -1 && (this.hoveredButton | 0) !== ecx) {
        // 0x4365b6..0x4365c0: push 0x0; push 0x9; ecx = [0x477994]; call sub_41d670
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = var_18 | 0;                      // 0x4365c5..0x4365cb: ecx = [ebp-0x18]; mov [edx+0xc], ecx
      // 0x4365ce..0x4365e3: push 0x0; movzx ecx, si; push ecx; movzx eax, di; push eax; [ebp-0x8] = ecx; [ebp-0x4] = eax;
      //                     ecx = this + 0x20; call sub_406c00
      const var_8 = si;
      const var_4 = di;
      this.peerScrollBar.dragThumb(var_4, var_8, 0);
      // 0x4365e8..0x4365fb: push 0x0; push [ebp-0x8]; push [ebp-0x4]; ecx = this + 0xe8; call sub_406c00
      this.serverScrollBar.dragThumb(var_4, var_8, 0);
      // 0x436600..0x436613: push 0x0; push [ebp-0x8]; push [ebp-0x4]; ecx = this + 0x194; call sub_406c00
      this.lobbyScrollBar.dragThumb(var_4, var_8, 0);
      return;                                             // 0x43661e: ret 0x8 — returns: none (_abi.json); eax not set for the caller
    }

    // Port of sub_436674 — PseudoC-result/sub_436674.c; ghidra fcn.00436674.c; disasm 0x436674
    // Surface restore. __thiscall: ecx = this (ebx @0x436679), plain `ret` (0x4366a4). Calls Restore (vt+0x6c) on
    // both surfaces; when both return 0 the loader sub_434460 reloads them. Returns the last Restore result (esi).
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps when both succeed. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x43667b: mov ecx, [ebx]
      // 0x43667d..0x436680: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
      let esi: any = ecx.restore();                    // 0x436683: mov esi, eax
      if (esi === 0) {                                    // 0x436685..0x436687: test esi, esi; jne 0x43669f
        ecx = this.buttonsSurface;                              // 0x436689: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x43668c..0x436692: push ecx; call [[ecx]+0x6c]; mov esi, eax
        if (esi === 0) {                                  // 0x436694..0x436696: test esi, esi; jne 0x43669f
          this.loadScreenSurfaces();                                // 0x436698..0x43669a: mov ecx, ebx; call sub_434460
        }
      }
      return esi;                                         // 0x43669f: mov eax, esi; ret
    }

    // Port of sub_4366a5 — PseudoC-result/sub_4366a5.c; ghidra fcn.004366a5.c; disasm 0x4366a5
    // Network message handler. __thiscall: ecx = this (edi @0x4366b1), 1 stack slot (ret 0x4): s0 = message
    // (CBuffer256 packet, ebx @0x4366b3). Returns eax as left by the path taken.
    /** Handles a lobby packet: acks 0x3c-0x3f, chat lines, player list, names, acks; frees it. */
    handleNetworkPacket(packet: any): any {
      const var_110 = G.data_477994.getBackBuffer();          // 0x4366b6..0x4366c1: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x110], eax
      const var_18 = G.data_477994.getListCommunication();           // 0x4366c7..0x4366d2: ecx = [0x477994]; call sub_419160; mov [ebp-0x18], eax
      // Stack locals shared by both blocks below ([ebp-0x20] is written by sub_43ff54 and by sub_43f7b0).
      // [ebp-0x20] / [ebp-0x1c] / [ebp-0x114] are uninitialised stack slots until a callee writes them; they start as 0.
      // [ebp-0x114] is read only after GetDC returned DD_OK (0x4367f5), [ebp-0x1c] is never read here, and in the 0x3f
      // path [ebp-0x20] is read only after sub_43f7b0 returned 1 (it stores it at 0x43f7dd first).
      // UNVERIFIED: in the first block sub_43ff54 leaves [ebp-0x20] unwritten when [ebx+0x108] < 4 (0x43ff5a..0x43ff61,
      // returns 0), and 0x436723 then pushes the original's stack garbage; 0 is passed here.
      const var_20 = localRef(0);                         // [ebp-0x20] int32 (out-param)
      const var_14 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x14..-0x5] 16-byte sockaddr_in (decision X4)
      // 0x4366d5..0x4366eb: ecx = ebx; call sub_41f040; cmp eax, 0x3c; jl 0x436751; ecx = ebx; call sub_41f040;
      //                     cmp eax, 0x40; jge 0x436751 (signed)
      if ((packet.getMessageType() | 0) >= 0x3c && (packet.getMessageType() | 0) < 0x40) {
        // 0x4366ed..0x4366fa: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
        let esi: any = crtOperatorNew(0x11c);
        zeroInit(esi, 'CBuffer256');                      // decision X2: new memory is zero-filled (ctor sub_43e618)
        if (esi !== 0) {                                  // 0x4366fc..0x4366fe: test esi, esi; je 0x436709
          esi = esi.initBuffer256();                          // 0x436700..0x436707: ecx = esi; call sub_43e618; mov esi, eax
        }
        if (esi !== 0) {                                  // 0x436709..0x43670b: test esi, esi; je 0x436751
          packet.readMsg3cTo40PlayerId(var_20);                        // 0x43670d..0x436713: lea ecx, [ebp-0x20]; push ecx; ecx = ebx; call sub_43ff54
          copyPacketPeerAddress(packet, var_14);                        // 0x436718..0x43671e: lea ecx, [ebp-0x14]; push ecx; ecx = ebx; call sub_41f0b0
          esi.buildMsg40(var_20.get());                  // 0x436723..0x436728: push [ebp-0x20]; ecx = esi; call sub_43eaa0 (returns none)
          esi.setPeerAddress(var_14);                        // 0x43672d..0x436733: lea ecx, [ebp-0x14]; push ecx; ecx = esi; call sub_4191e0
          // 0x436738..0x436743: push esi; ecx = [ebp-0x18]; call sub_4420a5; test eax, eax; jne 0x436751
          if (var_18.queueOutgoingMessage(esi) === 0) {
            if (esi !== 0) {                              // 0x436745..0x436747: test esi, esi; je 0x436751
              // 0x436749..0x43674f: push 0x1; ecx = esi; edx = [esi]; call [edx] (CBuffer256 vtable slot 0x0)
              esi.destroy(1);
            }
          }
        }
      }
      // 0x436751..0x436753: ecx = ebx; call sub_41f040
      let eax: any = packet.getMessageType();
      // 0x436758..0x436781: compare chain on eax (0x100, 0xb, 0x7a, 0x7b, 0x3e, 0x3f, 0x40; default → 0x43679e)
      if (eax === 0x100) {
        // 0x436783..0x436787: cmp dword [edi+0x14], 0x0; jne 0x436790
        if (this.hasServerReply === 0) {
          this.silentTickCount = 0;                             // 0x436789: mov dword [edi+0x18], 0x0
        }
        // 0x436790..0x436799: lea ecx, [edi+0x190]; push ecx; ecx = ebx; call sub_43ff18 (out int16* → +0x190)
        eax = packet.readMsg100Word(ref(this, 'field_0x190'));
      } else if (eax === 0xb) {
        // 0x4367b3..0x4367ba: push ebx; lea ecx, [edi+0xc8]; call sub_45c4e4
        return this.tickerNames.addItemIfAbsent(packet);           // 0x4367c5: ret 0x4 (eax = sub_45c4e4 result)
      } else if (eax === 0x7a || eax === 0x7b) {
        return eax;                                       // 0x4367aa: ret 0x4 (eax = sub_41f040 result)
      } else if (eax === 0x3e) {
        // 0x4367c8..0x4367cf: push ebx; lea ecx, [edi+0x2a8]; call sub_45fbe2
        return addOrUpdatePlayer(this.lobbyPlayers, packet);          // 0x4367da: ret 0x4
      } else if (eax === 0x3f) {
        // 0x4367dd
        const var_114 = localRef(0);                      // [ebp-0x114] HDC (out-param of GetDC)
        // 0x4367dd..0x4367f2: lea ecx, [ebp-0x114]; push ecx; push [ebp-0x110]; call [[ebp-0x110]+0x44]
        //                     (IDirectDrawSurface::GetDC)
        eax = var_110.getDC(var_114);
        if (eax === 0) {                                  // 0x4367f5..0x4367f7: test eax, eax; jne 0x43679e
          const var_1c = localRef(0);                     // [ebp-0x1c] int32 (out-param)
          const var_10c = new Int8Array(0x1c);            // [ebp-0x10c..-0xf1] char buffer (frame layout)
          const var_2c = new Int8Array(0xc);              // [ebp-0x2c..-0x21] char buffer (frame layout)
          const var_f0 = new Int8Array(0x54);             // [ebp-0xf0..-0x9d] char buffer (frame layout)
          // 0x4367f9..0x436815: push &[ebp-0xf0]; push &[ebp-0x2c]; push &[ebp-0x10c]; push &[ebp-0x1c]; push &[ebp-0x20];
          //                     ecx = ebx; call sub_43f7b0
          eax = packet.readMsg3fPlayerInfo(var_20, var_1c, var_10c, var_2c, var_f0);
          if (eax !== 0) {                                // 0x43681a..0x43681c: test eax, eax; je 0x43686d
            // 0x43681e..0x43682a: push [ebp-0x20]; lea ecx, [edi+0x288]; mov [ebp-0x4], ecx; call sub_45f935
            const var_4 = this.chatLines;
            eax = hasChatMessageId(var_4, var_20.get());
            if (eax === 0) {                              // 0x43682f..0x436831: test eax, eax; jne 0x43686d
              const var_9c = new Int8Array(0x70);         // [ebp-0x9c..-0x2d] char buffer (frame layout)
              // 0x436833..0x43684d: push &[ebp-0xf0]; push &[ebp-0x10c]; push 0x488ca0 ("%s: %s"); push &[ebp-0x9c];
              //                     call sub_46956c (sprintf; its 4 slots are popped @0x43686a)
              sprintf(var_9c, 0x488ca0, var_10c, var_f0);
              // 0x436852..0x436865: push [ebp-0x20]; push [ebp-0x114]; push &[ebp-0x9c]; ecx = [ebp-0x4]; call sub_45f790
              eax = addChatLine(var_4, var_9c, var_114.get(), var_20.get());
              // 0x43686a: add esp, 0x10
            }
          }
          // 0x43686d..0x436881: push [ebp-0x114]; push [ebp-0x110]; call [[ebp-0x110]+0x68] (IDirectDrawSurface::ReleaseDC)
          eax = var_110.releaseDC(var_114.get());
        }
        // 0x436884: jmp 0x43679e
      } else if (eax === 0x40) {
        // 0x436889..0x436890: push ebx; lea ecx, [edi+0x2bc]; call sub_45f4d0
        return removeAckedPacket(this.pendingMessages, packet);          // 0x43689b: ret 0x4
      }
      // 0x43679e..0x4367a0: test ebx, ebx; je 0x4367aa
      if (packet !== 0) {
        // 0x4367a2..0x4367a8: push 0x1; ecx = ebx; eax = [ebx]; call [eax] (CBuffer256 vtable slot 0x0)
        eax = packet.destroy(1);
      }
      return eax;                                         // 0x4367aa..0x4367b0: ret 0x4
    }

    // Port of sub_4368a0 — PseudoC-result/sub_4368a0.c; ghidra fcn.004368a0.c; disasm 0x4368a0
    // Periodic connect/retry step. __thiscall: ecx = this (ebx @0x4368a9), plain `ret`. Returns eax as left by the
    // path taken.
    /** Joins the chosen session (msg 0x3c) or every 5 s sends keepalive 0x3e and prunes players. */
    updateGameConnection(): any {
      const var_c = G.data_477994.getConfig();            // 0x4368ab..0x4368b6: ecx = [0x477994]; call sub_414b40; mov [ebp-0xc], eax
      G.data_477994.getListCommunication();                          // 0x4368b9..0x4368bf: ecx = [0x477994]; call sub_419160 (result unused)
      // 0x4368c4..0x4368cb: cmp dword [ebx+0x2d0], 0x0; js 0x4368df
      if ((this.leaveState | 0) >= 0) {
        // 0x4368cd..0x4368d3: lea ecx, [ebx+0x2a8]; call sub_45fc61
        return pruneAbsentPlayers(this.lobbyPlayers);               // 0x4368de: ret (eax = sub_45fc61 result)
      }
      let eax: any;
      // 0x4368df..0x4368e7: cmp word [ebx+0x27c], 0x0; js 0x436936 (sign of the 16-bit value)
      if (i16(this.joinedSlot) >= 0) {
        eax = readTickCount();                               // 0x4368e9: call sub_408b87
        // 0x4368ee..0x4368fc: ecx = [ebx+0x2cc]; add ecx, 0x1388; cmp eax, ecx; jle 0x43692f (signed)
        if ((eax | 0) <= ((this.lastKeepaliveTick + 0x1388) | 0)) {
          return eax;                                     // 0x43692f: ret
        }
        eax = readTickCount();                               // 0x4368fe: call sub_408b87
        this.lastKeepaliveTick = eax | 0;                        // 0x436903: mov [ebx+0x2cc], eax
        // 0x436909..0x436910: cmp dword [ebx+0x280], 0x2; jg 0x436a4d (signed)
        if ((this.keepaliveCounter | 0) > 2) {
          // 0x436a4d
          this.keepaliveCounter = 0;                            // 0x436a4d: mov dword [ebx+0x280], 0x0
          // 0x436a57..0x436a64: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
          let esi: any = crtOperatorNew(0x11c);
          zeroInit(esi, 'CBuffer256');                    // decision X2: new memory is zero-filled (ctor sub_43e618)
          eax = esi;
          if (esi !== 0) {                                // 0x436a66..0x436a68: test esi, esi; je 0x436a73
            eax = esi.initBuffer256();                        // 0x436a6a..0x436a6c: ecx = esi; call sub_43e618
            esi = eax;                                    // 0x436a71: mov esi, eax
          }
          if (esi !== 0) {                                // 0x436a73..0x436a75: test esi, esi; je 0x43691c
            const var_8 = this.nextMessageSequence();                // 0x436a7b..0x436a82: ecx = ebx; call sub_434440; mov [ebp-0x8], eax
            const r_eeb0 = var_c.getLocationName();             // 0x436a85..0x436a88: ecx = [ebp-0xc]; call sub_41eeb0
            // 0x436a8d: push eax (sub_41eeb0 result) — sub_414e20 reads no stack slot, so this push stays on the stack
            // and becomes the 4th stack argument of sub_43e9e6 below (stack-sharing, §7a).
            // 0x436a8e: call sub_414e20 — ecx is still [ebp-0xc]: sub_41eeb0 only spills ecx (0x41eeb4), never writes it.
            const r_4e20 = var_c.getPlayerName();
            // 0x436a93..0x436aa1: push eax; movsx ecx, word [ebx+0x27c]; push ecx; push [ebp-0x8]; ecx = esi; call sub_43e9e6
            esi.buildMsg3ePlayerInfo(var_8, i16(this.joinedSlot), r_4e20, r_eeb0);
            esi.setPeerAddress(this.hostSockAddr);             // 0x436aa6..0x436aaf: lea ecx, [ebx+0x298]; push ecx; ecx = esi; call sub_4191e0
            // 0x436ab4..0x436abe: push [ebp-0x8]; push esi; lea ecx, [ebx+0x2bc]; call sub_45f460
            eax = addPendingPacket(this.pendingMessages, esi, var_8);
          }
          // 0x436ac3: jmp 0x43691c
        } else {
          this.keepaliveCounter = (this.keepaliveCounter + 1) | 0;    // 0x436916: inc dword [ebx+0x280]
        }
        // 0x43691c..0x436923: cmp dword [ebx+0x284], 0x3; jg 0x436ac8 (signed)
        if ((this.pruneCounter | 0) > 3) {
          this.pruneCounter = 0;                            // 0x436ac8: mov dword [ebx+0x284], 0x0
          // 0x436ad2..0x436ad8: lea ecx, [ebx+0x2a8]; call sub_45fc61
          eax = pruneAbsentPlayers(this.lobbyPlayers);
          return eax;                                     // 0x436add: jmp 0x43692f (ret)
        }
        this.pruneCounter = (this.pruneCounter + 1) | 0;      // 0x436929: inc dword [ebx+0x284]
        return eax;                                       // 0x43692f: ret
      }
      // 0x436936
      let esi: any = this.serverList.iterateEntries(1);            // 0x436936..0x436943: push 0x1; ecx = [ebx+0xe4]; call sub_45f0b6; mov esi, eax
      // 0x436945..0x436952: test esi, esi; je 0x436974; ecx = esi; call sub_436d10; test eax, eax; jne 0x436974
      if (esi !== 0 && isServerEntrySelected(esi) === 0) {
        // 0x436954: lea edi, [ebx+0xe4] (local alias)
        for (;;) {
          esi = this.serverList.iterateEntries(0);            // 0x43695a..0x436963: push 0x0; ecx = [edi]; call sub_45f0b6; mov esi, eax
          if (esi === 0) break;                           // 0x436965..0x436967: test esi, esi; je 0x436974
          if (isServerEntrySelected(esi) !== 0) break;               // 0x436969..0x436972: ecx = esi; call sub_436d10; test eax, eax; je 0x43695a
        }
      }
      // 0x436974..0x436976: test esi, esi; je 0x436a2a
      if (esi === 0) {
        // 0x436a2a..0x436a35: ecx = [ebx+0xe4]; call sub_45f0e3; mov esi, eax
        esi = this.serverList.getLastEntry();
        eax = esi;
        if (esi !== 0) {                                  // 0x436a37..0x436a39: test esi, esi; je 0x43692f
          eax = setServerEntrySelected(esi, 1);                       // 0x436a3f..0x436a43: push 0x1; ecx = esi; call sub_436f40
        }
        return eax;                                       // 0x436a48: jmp 0x43692f (ret)
      }
      // 0x43697c..0x436990: push 0x10; ecx = esi; call sub_436f20; push eax; lea ecx, [ebx+0x298]; push ecx;
      //                     mov [ebp-0x4], ecx; call sub_469380 (memcpy; its 3 slots are popped @0x4369cb)
      const r_6f20 = getServerEntrySockAddr(esi);
      const var_4 = this.hostSockAddr;
      memmove(var_4, r_6f20, 0x10);
      eax = sub_472c6e(0x31df);                           // 0x436995..0x43699a: push 0x31df; call sub_472c6e (htons)
      this.hostSockAddr.field_0x2 = eax & 0xffff;           // 0x43699f: mov word [ebx+0x29a], ax (SOCKADDR_IN sin_port)
      this.joinedSlot = 0;                                // 0x4369a6: mov word [ebx+0x27c], 0x0
      // 0x4369af..0x4369bc: push 0x11c; call sub_46a378 (operator new); add esp, 0x4; mov edi, eax
      let edi: any = crtOperatorNew(0x11c);
      zeroInit(edi, 'CBuffer256');                        // decision X2: new memory is zero-filled (ctor sub_43e618)
      eax = edi;
      if (edi !== 0) {                                    // 0x4369be..0x4369c0: test edi, edi; je 0x4369cb
        eax = edi.initBuffer256();                            // 0x4369c2..0x4369c4: ecx = edi; call sub_43e618
        edi = eax;                                        // 0x4369c9: mov edi, eax
      }
      // 0x4369cb: add esp, 0xc (pops the memcpy arguments)
      if (edi !== 0) {                                    // 0x4369ce..0x4369d0: test edi, edi; je 0x436a0f
        const var_8 = this.nextMessageSequence();                    // 0x4369d2..0x4369d9: ecx = ebx; call sub_434440; mov [ebp-0x8], eax
        const r_eeb0 = var_c.getLocationName();                 // 0x4369dc..0x4369df: ecx = [ebp-0xc]; call sub_41eeb0
        // 0x4369e4: push eax (sub_41eeb0 result) — sub_414e20 reads no stack slot, so this push stays on the stack
        // and becomes the 3rd stack argument of sub_43ed50 below (stack-sharing, §7a).
        // 0x4369e5: call sub_414e20 — ecx is still [ebp-0xc]: sub_41eeb0 only spills ecx (0x41eeb4), never writes it.
        const r_4e20 = var_c.getPlayerName();
        // 0x4369ea..0x4369f0: push eax; push [ebp-0x8]; ecx = edi; call sub_43ed50
        edi.buildMsg3cPlayerInfo(var_8, r_4e20, r_eeb0);
        edi.setPeerAddress(var_4);                           // 0x4369f5..0x4369fb: push [ebp-0x4]; ecx = edi; call sub_4191e0
        // 0x436a00..0x436a0a: push [ebp-0x8]; push edi; lea ecx, [ebx+0x2bc]; call sub_45f460
        eax = addPendingPacket(this.pendingMessages, edi, var_8);
      }
      this.keepaliveCounter = 3;                                // 0x436a0f: mov dword [ebx+0x280], 0x3
      this.pruneCounter = 0;                                // 0x436a19: mov dword [ebx+0x284], 0x0
      return eax;                                         // 0x436a29: ret
    }

    // Port of sub_436ae2 — PseudoC-result/sub_436ae2.c; ghidra fcn.00436ae2.c; disasm 0x436ae2
    // Periodic state check. __thiscall: ecx = this (ebx @0x436aea), plain `ret`. Returns eax as left by the path taken.
    /** Tracks server replies; after 5 silent ticks shows a 'server unreachable' info window. */
    checkServerReachable(): any {
      G.data_477994.getListCommunication();                          // 0x436aec..0x436af2: ecx = [0x477994]; call sub_419160 (result unused)
      G.data_477994.getPeerList();                          // 0x436af7..0x436afd: ecx = [0x477994]; call sub_419120 (result unused)
      // 0x436b02..0x436b0f: ecx = [0x477994]; call sub_41ef30; test eax, eax; je 0x436b21
      if (G.data_477994.hasServerReply() !== 0) {
        this.silentTickCount = 0;                               // 0x436b11: mov dword [ebx+0x18], 0x0
        this.hasServerReply = 1;                               // 0x436b18: mov dword [ebx+0x14], 0x1
      } else {
        this.hasServerReply = 0;                               // 0x436b21: mov dword [ebx+0x14], 0x0
      }
      this.silentTickCount = (this.silentTickCount + 1) | 0;          // 0x436b28: inc dword [ebx+0x18]
      let eax: any = this.silentTickCount;                           // 0x436b2b: mov eax, [ebx+0x18]
      // 0x436b2e..0x436b3d: cmp eax, 0x5; jle 0x436b3f (signed); cmp dword [ebx+0x14], 0x0; jne 0x436b3f;
      //                     cmp dword [ebx+0x1c], 0x0; je 0x436b76
      if (!((eax | 0) > 5 && this.hasServerReply === 0 && this.isUnreachableWindowShown === 0)) {
        // 0x436b3f..0x436b4c: ecx = [0x477994]; call sub_414e70; test eax, eax; je 0x436b70
        eax = G.data_477994.hasInfoWindow();
        // 0x436b4e..0x436b58: cmp dword [ebx+0x14], 0x0; je 0x436b70; cmp dword [ebx+0x1c], 0x1; jne 0x436b70
        if (eax !== 0 && this.hasServerReply !== 0 && this.isUnreachableWindowShown === 1) {
          // 0x436b5a..0x436b64: push 0x0; push 0x0; ecx = [0x477994]; call sub_41ea00
          eax = G.data_477994.replaceInfoWindow(0, 0);
          this.isUnreachableWindowShown = 0;                             // 0x436b69: mov dword [ebx+0x1c], 0x0
        }
        return eax;                                       // 0x436b70..0x436b75: ret
      }
      // 0x436b76
      this.isUnreachableWindowShown = 1;                                 // 0x436b76..0x436b7b: mov ecx, 0x1; mov [ebx+0x1c], ecx
      // 0x436b7e..0x436b8b: push 0x6c4; call sub_46a378 (operator new); add esp, 0x4; mov esi, eax
      let esi: any = crtOperatorNew(0x6c4);
      zeroInit(esi, 'CInfoWindow');                       // decision X2: new memory is zero-filled (ctor sub_447a41)
      eax = esi;
      if (esi !== 0) {                                    // 0x436b8d..0x436b8f: test esi, esi; je 0x436bab
        // 0x436b91: push 0x1; 0x436b93..0x436b9c: push 0xf; push 0xe; ecx = 0x4a0cc0; call sub_467000
        const s_f = G.data_4a0cc0.getString(0xe, 0xf);
        // 0x436ba1..0x436ba4: push eax; ecx = esi; call sub_447a41 (CInfoWindow ctor)
        eax = esi.initInfoWindow(s_f, 1);
        esi = eax;                                        // 0x436ba9: mov esi, eax
      }
      if (esi === 0) {                                    // 0x436bab..0x436bad: test esi, esi; je 0x436b70
        return eax;                                       // 0x436b75: ret (eax = 0)
      }
      // 0x436baf..0x436bbd: ecx = [0x477994]; call sub_407820; push eax; ecx = esi; call sub_447c10
      eax = esi.openInfoWindow(G.data_477994.getDirectDraw());
      if (eax === 0) {                                    // 0x436bc2..0x436bc4: test eax, eax; jne 0x436bdc
        if (esi === 0) {                                  // 0x436bc6..0x436bc8: test esi, esi; je 0x436b70
          return eax;
        }
        esi.releaseSurface();                                  // 0x436bca..0x436bcc: ecx = esi; call sub_447bf4 (cleanup)
        eax = crtOperatorDelete(esi);                            // 0x436bd1..0x436bd7: push esi; call sub_46af0c (operator delete); add esp, 0x4
        return eax;                                       // 0x436bda: jmp 0x436b70 (ret)
      }
      // 0x436bdc..0x436be5: push 0x10; push 0xe; ecx = 0x4a0cc0; call sub_467000
      const s_10 = G.data_4a0cc0.getString(0xe, 0x10);
      const var_54 = new Int8Array(0x54);                 // [ebp-0x54..-0x1] char buffer (frame: sub esp, 0x54)
      // 0x436bea..0x436bef: push eax; lea eax, [ebp-0x54]; push eax; call sub_46956c (sprintf, no extra args;
      //                     its 2 slots are popped @0x436c27)
      sprintf(var_54, s_10);
      // 0x436bf4..0x436bfc: lea eax, [ebp-0x54]; push eax; push 0x0; ecx = esi; call sub_4481a5
      esi.setBodyLine(0, var_54);
      // 0x436c01..0x436c0a: push 0x11; push 0xe; ecx = 0x4a0cc0; call sub_467000
      const s_11 = G.data_4a0cc0.getString(0xe, 0x11);
      // 0x436c0f..0x436c14: push eax; push 0x2; ecx = esi; call sub_4481a5
      esi.setBodyLine(2, s_11);
      // 0x436c19..0x436c22: push 0x1; push esi; ecx = [0x477994]; call sub_41ea00
      eax = G.data_477994.replaceInfoWindow(esi, 1);
      // 0x436c27: add esp, 0x8 (pops the sprintf arguments)
      return eax;                                         // 0x436c2a: jmp 0x436b70 (ret)
    }

    // Port of sub_436c70 — PseudoC-result/sub_436c70.c; ghidra fcn.00436c70.c; disasm 0x436c70
    // ecx = CStartNetScreen (only caller 0x4346a8 in sub_4345f1; ecx = ebx survives sub_434440). Returns the
    // sign-extended int16 at +0x27c.
    /** Returns the int16 joined-game slot at +0x27c (-1 when not in a game). */
    getJoinedSlot(): any {
        // 0x436c74..0x436c7a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; movsx eax, word [eax+0x27c]
        return i16(this.joinedSlot);                        // 0x436c84: ret
    }
}

// Port of sub_434340 — PseudoC-result/sub_434340.c; ghidra fcn.00434340.c; disasm 0x434340
// Init. __thiscall: ecx = this (spilled @0x434344), one stack slot s0 (ret 4 @0x434363), never read.
// The `push eax` @0x434343 only reserves the local [ebp-0x4]; eax is not a param. Returns 1 if the loader
// sub_434460 returned nonzero, else 0.
/** Loads the start-net screen surfaces; returns 1 on success, else 0. */
export function prepareStartNetScreen(screen: any, unused1: any) {
  const var_4 = screen;                                 // 0x434344: mov [ebp-0x4], ecx
  G.data_477994.getPrimarySurface();                          // 0x434347..0x43434d: ecx = [0x477994]; call sub_407800 (result unused)
  const eax = var_4.loadScreenSurfaces();                      // 0x434352..0x434355: ecx = [ebp-0x4]; call sub_434460
  // 0x43435a..0x43435f: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
  return ult(eax, 1) ? 0 : 1;
}

