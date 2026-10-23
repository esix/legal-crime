// CGameScreen_part1.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_408df0.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen (lines 145-341).
// Strict port of: sub_408df0, sub_408e20, sub_4094b0, sub_409855, sub_409b84, sub_409c23, sub_409c60,
// sub_409fe7, sub_40a118, sub_40a160.
//
// Representations used in this file:
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g): C this+0x20+i*0x78 is
//    hudButtons (+0x20)[i]; &this->+0x2f0 (= 0x20 + 6*0x78) is elemPtr(this.hudButtons (+0x20), 6, 0x78).
//  - +0x948 (CObList[10]) is a JS Array of zeroInit'ed CObList elements; +0x8b8 is a nested CObList object.
//  - +0x894 is the int32[5] slider array; +0x8e8 the uint16[10] colour array; +0xa44 / +0xa94 are char[0x50].
//  - x87 stack values are X87 objects; float32 memory values are JS numbers.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994); string table = G.data_4a0cc0.
// Read-only image data (_globals.json "mutable": false) is read with ro_i32 / ro_f32.
//
// CGameScreen (no vtable, size 0xaf4; UIObjectsBig.md "CGameScreen", _layouts.json "CGameScreen") — part 2:
// the three HUD panel painters called once per frame from sub_410110 (0x41028f, 0x41029a, 0x4102dd).
// Fields used: +0x4 GameButt.bmp surface, +0x14 Blood.bmp surface, +0x1c Chicago.tile sprite set (CTileSet),
// +0x20 CHudButton[18] (one array, _conventions.md §12g: the 6 large buttons are hudButtons (+0x20)[0..5], the 12 small
// buttons at +0x2f0 are hudButtons (+0x20)[6..17]; UIObjectsBig.md "Quirk"), +0x890 tooltip button index, +0x894 int32[5] slider values,
// +0x8b4 CWorld*, +0x8b8 embedded CObList (selection; CList at +0x8bc = selectionList (+0x8b8).buttonSurface (+0x4)), +0x8e0 int16,
// +0x930/+0x934/+0x938, +0xa2c tick, +0xa30 counter.
// Read-only image data (_globals.json "mutable": false): HUD layout dwords 0x476bb8..0x476be4, the slider table
// 0x476bf8 (5 × 16 bytes {x, y, +8, +0xc}), the button table 0x476b48 (8 bytes {x, y}), the doubles 0x476d70[4]
// (40.0 each), "%s" 0x476d90, "%sK" 0x476d93, float32 210.0 @0x476d98, double 100.0 @0x476d9c, float32 -1.0
// @0x476da4, float32 50.0 @0x476da8, float32 252.0 @0x476dac, and the jump tables 0x476db0[5], 0x476dc4[13],
// 0x476df8[5], 0x476e0c[4], 0x476e1c[6], 0x476e34[6] (targets read with ro_u32).
// DirectDraw surfaces are host COM objects: vt+0x1c BltFast, vt+0x44 GetDC, vt+0x68 ReleaseDC.
// Win32 imports (crt-library.md import table): 0x401f58 CreateSolidBrush, 0x401f5c DeleteObject,
// 0x401fd8 GetKeyState, 0x401fdc FillRect.
//
// CGameScreen_part3 — CGameScreen (ctor sub_4094b0, 0xaf4 bytes, no vtable; UIObjectsBig.md "CGameScreen").
// Map/HUD drawing methods: sub_40b914 (map view + objects + selection box), sub_40c103 (menu buttons),
// sub_40c2c2 (message log, HUD tooltips, object hover text; includes the jump-table fragments
// 0x40c433/0x40c512/0x40c5f1/0x40c6d0/0x40cb00/0x40cbbb/0x40ce4a/0x40cf3d listed as separate
// "functions" in the function list — _abi.json marks them fragment_of sub_40c2c2) and sub_40dd60
// (minimap surfaces).
// The 18 CHudButton elements are one array at CGameScreen+0x20+0x78*idx = hudButtons (+0x20)[idx].
// Helper (not an original function): the two stack dwords of a double pushed with
// `sub esp,8; fstp qword [esp]` (s0 = low dword, s1 = high dword), for callees whose _abi.json
// params take the halves separately (sub_46ba5c).
//
// CGameScreen (part 4) — minimap renderers called from sub_40dd60 (UIObjectsBig.md, CGameScreen field table).
// s0 = W32_DDSURFACEDESC filled by IDirectDrawSurface::Lock (+0x10 lPitch, +0x24 lpSurface);
// s1 = W32_RECT (+0x0 left, +0x4 top, +0x8 right, +0xc bottom).
// lpSurface is raw surface memory (a Uint8Array supplied by the host Lock shim); a C pixel pointer
// `lpSurface + off` is kept as the byte offset `off` and written with wr16.
// CGameScreen +0x8e8 is u16[10] (colour words): +0x8ea = colorTable (+0x8e8)[1], +0x8ec = [2], +0x8ee = [3],
// +0x8f0 = [4], +0x8f2 = [5], +0x8f4 = [6], +0x8f6 = [7], +0x8f8 = [8], +0x8fa = [9].
//
// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0.
// Part 5: minimap draw (sub_40ebd0), sync-window release/load (sub_40f290, sub_40ff60), chat/text-entry
// commit (sub_40f2b7), map hit test (sub_40f701) and the surface/colour loader (sub_40fa16).
//
// Representation notes:
//   colorTable (+0x8e8) is the u16[10] colour table (_layouts.json CGameScreen +0x8e8): C `this+0x8e8+2*k` is
//     colorTable (+0x8e8)[k] (+0x8ec = [2], +0x8ee = [3], +0x8f0 = [4], +0x8f4 = [6], +0x8f6 = [7], +0x8f8 = [8],
//     +0x8fa = [9]).
//   The DDSURFACEDESC passed to sub_40ebd0 is a W32_DDSURFACEDESC; its lpSurface (+0x24) is the raw surface
//     memory, a Uint8Array supplied by the host Lock shim (as in sub_407c20, free_402000.js). A C pointer
//     `lpSurface + n` is kept as the byte offset n into it; 16-bit pixel stores go through wr16.
//   The RECT passed to sub_40ebd0 is a W32_RECT (+0 left, +4 top, +8 right, +0xc bottom).
//
// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0.
// Part 6 (batch B_40ffd0): message-log append (sub_40ffd0), chat-packet message (sub_410080), the per-frame
// game-screen update/draw (sub_410110) and the text-entry widget opener (sub_410ae5).
//
// Representation notes:
//   +0x8b8 is a nested CObList object; +0x948 is a JS Array of 10 zeroInit'ed CObList elements (C
//     `this+0x948+k*0x14` is unitGroups (+0x948)[k]); +0x914 is a nested CList; +0xa44 / +0xa94 are char[0x50] (Int8Array).
//   The list iterator CObList vt+0x0 (sub_4169b0, params (ecx, s0, s1)) after sub_43aef0 (ret 4, pops 1 slot)
//     takes the two leftover pushes of the sub_43aef0 call as its stack args (§7a stack-sharing; _abi.md §8).
//   DirectDraw surfaces are host COM objects: vt+0x14 Blt, vt+0x1c BltFast, vt+0x44 GetDC, vt+0x68 ReleaseDC.
//   Stack RECT / DDBLTFX locals are zeroInit({}, 'W32_RECT') / zeroInit({}, 'W32_DDBLTFX'); the HDC out-param of
//     GetDC and the double out-param of CPlayer vt+0xf8 (sub_432691) are localRef cells.
//   x87 values are X87 objects. APP = G.data_477994; string table = G.data_4a0cc0.
//
// CGameScreen_part7.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_410ec3.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen.
// Strict port of: sub_410ec3 (keyboard command handler).
//
// Representations used in this file:
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g):
//    this+0x20+i*0x78 → hudButtons (+0x20)[i] (+0x98 = [1], +0x110 = [2], +0x200 = [4], +0x278 = [5], +0x2f0 = [6],
//    +0x368 = [7], +0x3e0 = [8], +0x458 = [9], +0x4d0 = [10], +0x548 = [11], +0x5c0 = [12], +0x638 = [13],
//    +0x6b0 = [14]) (UIObjectsBig.md lines 174-175, 296).
//  - +0x8b8 is a nested CObList (vtable 0x475910: +0x0 sub_4169b0 iterate(mode, 0), +0x4 sub_4169e4
//    (mode, item), +0xc sub_416a62 remove-current); +0x8bc is its CList (selectionList (+0x8b8).buttonSurface (+0x4)), whose
//    word at +0xc is read by sub_414d80 (UIObjectsBig.md / WorldScheduler.md §F, as in CGameScreen_part2.js).
//  - +0x948 (CObList[10]) is a JS Array: this+0x948+k*0x14 → unitGroups (+0x948)[k]; this+0x94c+k*0x14 → unitGroups (+0x948)[k].buttonSurface (+0x4).
//  - The address of a pointer slot kept in a frame local ([ebp-0x10] = &this->+0xa14, ...) is ref(arg1, key).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994).
//  - sub_414dc0 returns ax only; its result is pushed as a dword to [vt+0xf4] (CPlayer sub_4323f0: movsx word
//    [ebp+0x8] @0x432425) and [vt+0xbc] (sub_42f0e0 / sub_42c0c0 / sub_421cf5: mov di, word [ebp+0x8]), which read
//    only the low word, so the stale upper half is not observable.
//  - sub_408a92 returns "none": eax is not updated by those calls.
//  - Jump table 0x4770d4 (69 entries, keys 0x30..0x74; _globals.md line 1640) is read with ro_u32.
//
// CGameScreen_part8.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_411f84.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen.
// Strict port of: sub_411f84 (left-button-down handler of the game screen; caller sub_41ab30 @0x41ab43).
//
// Representations used in this file:
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g): C this+0x20+i*0x78 is
//    hudButtons (+0x20)[i]; this+0x2f0+k*0x78 (= 0x20 + (6+k)*0x78) is hudButtons (+0x20)[6 + k] (UIObjectsBig.md "Quirk").
//  - +0x8b8 is a nested CObList object (iterated with vt+0x0 (4,0) = first / (5,0) = next); +0x914 a nested CList.
//  - The stack dword [ebp-0x150] is a packed (x | y<<16) word pair: word [ebp-0x150] = lo16, word [ebp-0x14e]
//    = hi16 (setLo16/setHi16 on one int32 local, §3).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994); string table = G.data_4a0cc0.
// Read-only image data (_globals.json "mutable": false): HUD hit boxes {x0, y0, x1, y1} at 0x476ba8, 0x476bb8,
// 0x476bc8, 0x476bd8, 0x476be8, 0x476c48..0x476ca8; the slider table 0x476bf8 (16-byte entries, scanned
// 0x476bf8..0x476c63 = 6 entries); jump table 0x4771e8[6] (targets read with ro_u32).
//
// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0.
// Part 9: map-view mouse handlers and view scrolling, all called from sub_41adb0 (window procedure):
//   sub_413350 (mouse button up, 0x41b928), sub_413725 (scroll by half a view, 0x41b2ed etc.),
//   sub_4138a6 (view zoom keys 0x21..0x24, 0x41b36a), sub_413a04 (mouse move, 0x41b9e7),
//   sub_413ea2 (mouse button down, 0x41b9bb).
//
// Representation notes:
//   world (+0x8b4) is the CWorld*; selectionList (+0x8b8) is the embedded CObList (selection list) whose vtable slot 0
//     is the iterator call (s0 = 4 first / 5 next, s1 = 0), as in CGameScreen_part1.js.
//   hudButtons (+0x20) is one CHudButton[18] (stride 0x78; _conventions.md §12g); C `this+0x20+0x78*k` is
//     hudButtons (+0x20)[k], `this+0x2f0+0x78*(k-6)` is hudButtons (+0x20)[k] as well.
//   Window-message coordinates arrive as dword stack slots whose low word is the coordinate; the
//   functions load them with `mov di, word [ebp+8]` / `movzx r, word [ebp+0xc]`. Where the original
//   pushes the whole edi (`push edi`, upper 16 bits = the caller's stale edi), every callee reads only
//   the low word (`mov bx/dx/si, word [ebp+8]` at 0x45bf11, 0x45d847, 0x463434, 0x4480c9, 0x45c0ab,
//   0x45da28, 0x460415, 0x46345b), so the port passes lo16u(s0).
//
// CGameScreen_part10.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_4143e8.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen.
// Strict port of: sub_4143e8, sub_4144e2, sub_414580, sub_414683, sub_4146e0, sub_414760, sub_414855,
// sub_414a30, sub_414a94, sub_414be0, sub_414c00, sub_414c20.
//
// Representations used in this file:
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g): C this+0x20+i*0x78 is
//    hudButtons (+0x20)[i]; &this->+0x2f0 (= 0x20 + 6*0x78) is elemPtr(this.hudButtons (+0x20), 6, 0x78).
//  - +0x948 (CObList[10]) is a JS Array of zeroInit'ed CObList elements; +0x8b8 is a nested CObList object
//    (its CList at +0x8bc is selectionList (+0x8b8).buttonSurface (+0x4)).
//  - Out-params of sub_414a30 / sub_414a94 are mem.js refs (.get/.set), as the callers pass them.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994); string table = G.data_4a0cc0.
// Read-only image data (_globals.json "mutable": false) is read with ro_i32.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { byteN, cbyte, elemPtr, fieldPtr, highInt16, highUint16, idiv32, int16, irem32, localRef, pack16, ref, setByteN, setHi16, setLo16, udiv32, uge, ugt, uint16, ult, wr16 } from "../runtime/mem.js";
import { CreateSolidBrush, DeleteObject, FillRect, FrameRect, GetCursorPos, GetKeyState } from "../runtime/win32.js";
import { add, div, fcomSW, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { handleRankWindowCloseClick, playGameSound, restoreAppSurfaces, setCdMusicMode } from "./app.js";
import { ddColorMatch, ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CAllyWindow, CDib, CInfoWindow, CMessageSendWindow, CMoneyWindow, CObList, CObjectActionCommand, CPacket, CRankWindow, CTextWidget, CTileSet, setClass } from "./classes.ts";
import { crtFloor, crtFtol, crtOperatorDelete, crtVecCtor, crtVecDtor, sprintf, strcat, strcpy } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { drawShadowedText, formatNumberWithSpaces } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { CCharacter, CMapObject } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";
import type { IDirectDraw } from "../host/comtypes.ts";

// CGameScreen has no vtable; its member functions are methods of this class (create one with new CGameScreen()).
export class CGameScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_408e20 at 0x408e20
    // __thiscall (ecx = this), plain ret (0x408e37). Clears the banner flag +0xa40.
    /** Clears the banner-visible flag +0xa40. */
    hideBanner() {
      this.isBannerShown = 0;
      return this;
    }

    // Original: sub_4094b0 at 0x4094b0
    // ctor. __thiscall/fastcall: ecx = this (@0x4094b9), plain ret (0x409830). Returns this.
    /** Constructor: builds HUD buttons, lists, colour table, view rect and default state; returns this. */
    initGameScreen(): any {
      // CHudButton ctor
      // (elements 0..5 of the 18-button array, §12g)
      crtVecCtor(this.hudButtons, 0x78, 6, 0x402010, 0);
      // (this+0x2f0 = elements 6..17 of the 18-button array, §12g)
      crtVecCtor(elemPtr(this.hudButtons, 6, 0x78), 0x78, 0xc, 0x402010, 0);
      // CList init of +0x8bc
      const selList = this.selectionList;
      selList.items.initList();
      setClass(selList, CObList);                           // CObList vptr
      this.messageLog.initMsgLog();
      // CObList ctor
      crtVecCtor(this.unitGroups, 0x14, 0xa, 0x414bc0, 0);
      this.backSurface = 0;
      this.buttonSurface = 0;
      this.minimapSurface = 0;
      this.palette = 0;
      this.syncSurface = 0;
      this.bloodSurface = 0;
      this.menuSurface = 0;
      this.sprites = 0;
      this.tooltipButtonIndex = -1;
      // table of {int32 x, int32 y}, 8 bytes
      // pops the three sub_46b8e8 calls' 15 slots
      let i = 0;
      let posTable = 0x476b18;
      do {
        this.hudButtons[i].setIdAndRect(i, ro_i32(posTable), ro_i32(posTable + 4), 0x2b, 0x2b);
        posTable = posTable + 8;
        i = i + 1;
      } while (ult(i, 6));
      i = 6;
      // = this+0x20+ebx*0x78, element ebx of the 18-button array, §12g
      posTable = 0x476b48;                                     // table of {int32 x, int32 y}
      do {
        this.hudButtons[i].setIdAndRect(i, ro_i32(posTable), ro_i32(posTable + 4), 0x1e, 0x1e);
        posTable = posTable + 8;
        i = i + 1;
      } while (ult(i, 0x12));
      this.sliderValues[0] = (ro_i32(0x476c00) - ro_i32(0x476bf8)) | 0;
      this.sliderValues[1] = 0;
      this.sliderValues[2] = 0;
      this.sliderValues[3] = 0;
      this.sliderValues[4] = 0;
      this.activeSlider = -1;
      this.scrollX = 0;
      this.scrollY = 0;
      // APP->+0xd878, CWorld
      this.world = G.data_477994.getWorld();
      this.rubberBandState = 0;
      this.armedButtonIndex = -1;
      this.lastAnimTick = readTickCount() >>> 0;
      this.colorTable[0] = 0xf2;
      this.colorTable[1] = 7;
      this.colorTable[2] = 0xf9;
      this.colorTable[3] = 0xfa;
      this.colorTable[4] = 0xfc;
      this.colorTable[5] = 0xf8;
      this.colorTable[6] = 0xfe;
      this.colorTable[7] = 0;
      this.colorTable[8] = 0xfb;
      this.colorTable[9] = 0xfd;
      this.isMinimapTerrainReady = 0;
      let value = G.data_477994.getConfig().getViewInset();
      this.mapViewLeft = value | 0;
      this.mapViewTop = ((value | 0) / 2) | 0;
      this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
      this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
      if (this.mapViewWidth < 0x190) {
        this.mapViewWidth = 0x190;
      }
      if (this.mapViewHeight < 0xc8) {
        this.mapViewHeight = 0xc8;
      }
      if (this.mapViewHeight > 0x17c) {
        this.mapViewHeight = 0x17c;
      }
      this.notifyFlag910 = 0;
      this.edgeScrollDirX = -1;
      this.edgeScrollDirY = -1;
      this.isAnimFrameDue = 0;
      this.recruitButtonSlot = -1;
      this.recruitIconSprite = -1;
      this.textEntryWidget = 0;
      this.hoveredMenuButton = -1;
      this.allyWindow = 0;
      this.selectedGroupNumber = -1;
      this.messageSendWindow = 0;
      this.textEntryMode = -1;
      this.createTick = readTickCount() >>> 0;
      this.isRecruitInProgress = 0;
      this.rankWindow = 0;
      this.markerAnimFrame = 0;
      this.markedObject = 0;
      G.data_477994.resetStats();
      this.recruitOrderTick = 0;
      this.bloodAnimFrame = 0;
      this.syncPhaseSnapshot = this.world.getSyncPhase() & 0xff;
      this.syncWaitStartTick = readTickCount() >>> 0;
      this.isSyncWindowShown = 1;
      value = G.data_4a0cc0.getString(5, 0);
      // UNVERIFIED: original can overflow +0xa94 (char[0x50]) here (unbounded strcpy)
      strcpy(this.syncWindowText, value);
      this.isBannerShown = 0;
      G.data_477994.loadSoundSlots(1);
      this.moneyWindow = 0;
      this.lastEdgeScrollTick = -350;
      this.edgeScrollSpeed = 0x32;
      this.infoWindow = 0;
      // pops the sub_469210 args
      return this;
    }

    // Original: sub_409855 at 0x409855
    // Cleanup before delete. __thiscall (ecx = this, spilled @0x40985e), plain ret (0x409b43). No return value
    // (_abi.json returns "none").
    /** Cleanup before delete: clears selection/groups, deletes dialogs, releases surfaces and sprite set. */
    destroyGameScreen() {
      const primarySurface = G.data_477994.getPrimarySurface();
      this.selectOnly(0);
      // jmp 0x409b44. ebx walks the elements
      let k = 0;                                          // element index of ebx in +0x948
      do {
        const group = this.unitGroups[k];
        // CObList vt+0x0
        let item = group.seek(4, 0);
        if (item !== 0) {
          do {
            group.removeCurrent();                         // CObList vt+0xc
            item = group.seek(4, 0);
          } while (item !== 0);
        }
        k = k + 1;
      } while (k < 10);                                   // cmp [ebp-0x54] (this+0xa10), ebx
      G.data_477994.setCursor(0);
      G.data_477994.loadSoundSlots(0);
      let soundId = 0;
      do {
        G.data_477994.stopSound(soundId);
        soundId = soundId + 1;
      } while (ult(soundId, 0xcd));
      G.data_477994.setFocusedWidget(0);
      let obj = this.infoWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.releaseSurface();                                // CInfoWindow cleanup
          crtOperatorDelete(this.infoWindow);
        }
        this.infoWindow = 0;
      }
      obj = this.allyWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyAllyWin();
          crtOperatorDelete(this.allyWindow);
        }
        this.allyWindow = 0;
      }
      obj = this.messageSendWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyMessSend();
          crtOperatorDelete(this.messageSendWindow);
        }
        this.messageSendWindow = 0;
      }
      obj = this.rankWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.releaseSurface();
          crtOperatorDelete(this.rankWindow);
        }
        this.rankWindow = 0;
      }
      obj = this.moneyWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyMoneyWin();
          crtOperatorDelete(this.moneyWindow);
        }
        this.moneyWindow = 0;
      }
      obj = this.textEntryWidget;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destructTextBox();                                // CTextWidget dtor
          crtOperatorDelete(this.textEntryWidget);
        }
        this.textEntryWidget = 0;
      }
      obj = this.bloodSurface;
      if (obj !== 0) {
        obj.release();
        this.bloodSurface = 0;
      }
      obj = this.menuSurface;
      if (obj !== 0) {
        obj.release();
        this.menuSurface = 0;
      }
      obj = this.syncSurface;
      if (obj !== 0) {
        obj.release();
        this.syncSurface = 0;
      }
      obj = this.backSurface;
      if (obj !== 0) {
        obj.release();
        this.backSurface = 0;
      }
      obj = this.buttonSurface;
      if (obj !== 0) {
        obj.release();
        this.buttonSurface = 0;
      }
      obj = this.minimapSurface;
      if (obj !== 0) {
        obj.release();
        this.minimapSurface = 0;
      }
      if (this.palette !== 0) {
        if (primarySurface !== 0) {
          primarySurface.setPalette(0);
        }
        obj = this.palette;
        obj.release();
        this.palette = 0;
      }
      obj = this.sprites;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyTileSet();                                // sprite set cleanup
          crtOperatorDelete(this.sprites);
        }
        this.sprites = 0;
      }
      destroyUnitGroupLists(this.unitGroups);
      this.messageLog.clearMessages();
      // CObList vptr
      const selList = this.selectionList;
      setClass(selList, CObList);
      selList.items.destroyList();
      destroySmallHudButtons(elemPtr(this.hudButtons, 6, 0x78));
      destroyLargeHudButtons(this.hudButtons);
      return; // eax not set: original returns caller's stale eax (0x409b43; sub_414c20 returns "none")
    }

    // Original: sub_409b84 at 0x409b84
    // __thiscall (ecx = this, s0 = game object), ret 4 (0x409c20). Toggles s0's membership in the selection list +0x8b8.
    /** Adds the object to the selection list or removes it if already selected. */
    toggleObjectSelection(object: CCharacter) {
      // CObList vt+0x0
      const selection = this.selectionList;
      let obj = selection.seek(4, 0);
      if (obj !== 0 && object !== obj) {
        do {
          obj = selection.seek(5, 0);
        } while (obj !== 0 && object !== obj);
      }
      if (obj === 0) {
        object.setSelected(1);
        // CObList vt+0x4
        this.selectionList.insert(8, object);
      } else {
        object.setSelected(0);
        // CObList vt+0xc
        this.selectionList.removeCurrent();
      }
      this.selectedGroupNumber = -1;
      return this;
    }

    // Original: sub_409c23 at 0x409c23
    // __thiscall (ecx = this), plain ret (0x409c5c). Every 0xfa ms: sets the redraw flag +0x92c and advances the
    // sprite set's animation counter (sub_414ca0).
    /** Every 250 ms sets the redraw flag and advances the sprite set's animation counter. */
    tickSpriteAnimation() {
      let retVal = readTickCount();
      const now = retVal;
      if (((this.lastAnimTick + 0xfa) | 0) < (now | 0)) {
        this.isAnimFrameDue = 1;
        retVal = this.sprites.advanceGlobalFrame();
        this.lastAnimTick = now >>> 0;
      }
      return retVal;
    }

    // Original: sub_409c60 at 0x409c60
    // __thiscall (ecx = this, s0 = index of the slider that was changed, s1 = push-to-world flag), ret 8 (0x409e4b).
    // Converts the five slider values +0x894[0..4] to percentages (piecewise-linear, tables 0x476d0c.. / 0x476d1c..),
    // rescales the other four so the total is 100, converts them back, and (if s1) stores the percentages in the world
    // (sub_414cb0). All float32 temporaries are frame slots: [ebp-0x28] sum, [ebp-0x24..-0x14] float[5],
    // [ebp-0x10] remainder, [ebp-0xc] / [ebp-0x8] fill values.
    // UNVERIFIED: s0 outside 0..4 makes the original read/write other frame slots through [ebp+4*s0-0x24] /
    // [ebp+4*s0-0x20]; that cannot be represented here (callers pass the +0x8a8 slot index).
    /** Rescales the five budget sliders to total 100% around the changed one; optionally stores them. */
    rebalanceSliders(changedIndex: any, pushToWorld: any) {
      let retVal = 0;                                        // eax tracked for the return value only
      let sw;
      let st;
      let total = toFloat32(fromInt32(0));
      const percents = [0, 0, 0, 0, 0];                     // float[5] at [ebp-0x24]; every entry is written by the first loop
      let remaining = 0;                                     // [ebp-0x10]
      let shareBefore = 0;                                      // [ebp-0xc]
      let shareAfter = 0;                                      // [ebp-0x8]
      let i = 0;
      do {
        retVal = this.sliderValues[i] | 0;
        if (retVal < ro_i32(0x476d0c)) {
          st = fromInt32(this.sliderValues[i] | 0);
          st = mul(st, fromDouble(ro_f32(0x476d40)));
          st = div(st, fromDouble(ro_f32(0x476d1c)));
          percents[i] = toFloat32(st);
        } else if (retVal < ro_i32(0x476d10)) {
          st = fromInt32(this.sliderValues[i] | 0);
          st = sub(st, fromDouble(ro_f32(0x476d30)));
          st = mul(st, fromDouble(ro_f32(0x476d40)));
          st = div(st, fromDouble(ro_f32(0x476d20)));
          st = add(st, fromDouble(ro_f32(0x476d40)));
          percents[i] = toFloat32(st);
        } else if (retVal < ro_i32(0x476d14)) {
          st = fromInt32(this.sliderValues[i] | 0);
          st = sub(st, fromDouble(ro_f32(0x476d34)));
          st = mul(st, fromDouble(ro_f32(0x476d40)));
          st = div(st, fromDouble(ro_f32(0x476d24)));
          st = add(st, fromDouble(ro_f32(0x476d4c)));
          percents[i] = toFloat32(st);
        } else if (retVal < ro_i32(0x476d18)) {
          const rawValue = retVal;
          st = fromInt32(rawValue);
          st = sub(st, fromDouble(ro_f32(0x476d38)));
          st = mul(st, fromDouble(ro_f32(0x476d40)));
          st = div(st, fromDouble(ro_f32(0x476d28)));
          st = add(st, fromDouble(ro_f32(0x476d44)));
          percents[i] = toFloat32(st);
        } else {
          st = fromInt32(this.sliderValues[i] | 0);
          st = sub(st, fromDouble(ro_f32(0x476d3c)));
          st = mul(st, fromDouble(ro_f32(0x476d40)));
          st = div(st, fromDouble(ro_f32(0x476d2c)));
          st = add(st, fromDouble(ro_f32(0x476d48)));
          percents[i] = toFloat32(st);
        }
        if (i !== (changedIndex | 0)) {
          total = toFloat32(add(fromDouble(percents[i]), fromDouble(total)));
        }
        retVal = 4;
        i = i + 1;
      } while (ult(i, 5));
      retVal = changedIndex | 0;
      remaining = toFloat32(sub(fromDouble(ro_f32(0x476d50)), fromDouble(percents[retVal])));
      sw = fcomSW(fromDouble(total), fromInt32(0));
      if ((sw & 0x4100) === 0) {                          // ja: sum > 0
        i = 0;
        if ((changedIndex | 0) > i) {
          do {
            st = mul(fromDouble(percents[i]), fromDouble(remaining));
            st = div(st, fromDouble(total));
            percents[i] = toFloat32(st);
            i = i + 1;
          } while (i < (changedIndex | 0));
        }
        i = ((changedIndex | 0) + 1) | 0;
        if (i < 5) {
          do {
            st = mul(fromDouble(percents[i]), fromDouble(remaining));
            st = div(st, fromDouble(total));
            percents[i] = toFloat32(st);
            i = i + 1;
          } while (i < 5);
        }
      } else {
        i = 0;
        if ((changedIndex | 0) > i) {
          shareBefore = toFloat32(div(fromDouble(remaining), fromDouble(ro_f32(0x476d54))));
          do {
            percents[i] = shareBefore;
            i = i + 1;
          } while (i < (changedIndex | 0));
        }
        i = ((changedIndex | 0) + 1) | 0;
        if (i < 5) {
          shareAfter = toFloat32(div(fromDouble(remaining), fromDouble(ro_f32(0x476d54))));
          do {
            percents[i] = shareAfter;
            i = i + 1;
          } while (i < 5);
        }
      }
      total = toFloat32(fromInt32(0));
      // loop while ebx < &[ebp-0x10] (unsigned jb) → entries 0..4
      for (let k = 0; k < 5; k++) {
        total = toFloat32(add(fromDouble(percents[k]), fromDouble(total)));
      }
      retVal = 4;
      sw = fcomSW(fromDouble(total), fromDouble(ro_f32(0x476d50)));
      if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {     // CF = 1 (below) and PF = 0 (ordered)
        retVal = changedIndex | 0;
        if (retVal < 4) {
          st = sub(fromDouble(ro_f32(0x476d50)), fromDouble(total));
          st = add(st, fromDouble(percents[retVal + 1]));
          percents[retVal + 1] = toFloat32(st);
        } else {
          st = sub(fromDouble(ro_f32(0x476d50)), fromDouble(total));
          st = add(st, fromDouble(percents[0]));
          percents[0] = toFloat32(st);
        }
      }
      const values = this.sliderValues;
      i = 0;
      do {
        if (i !== (changedIndex | 0)) {
          sw = fcomSW(fromDouble(percents[i]), fromDouble(ro_f32(0x476d58)));
          if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
            st = fromDouble(percents[i]);
            st = mul(st, fromDouble(ro_f32(0x476d1c)));
            st = div(st, fromDouble(ro_f32(0x476d40)));
            retVal = crtFtol(st);                         // ST0 -> int32, chop
            values[i] = retVal | 0;
          } else {
            sw = fcomSW(fromDouble(percents[i]), fromDouble(ro_f32(0x476d5c)));
            if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
              st = fromDouble(percents[i]);
              st = sub(st, fromDouble(ro_f32(0x476d40)));
              st = mul(st, fromDouble(ro_f32(0x476d20)));
              st = div(st, fromDouble(ro_f32(0x476d40)));
              st = add(st, fromDouble(ro_f32(0x476d30)));
              retVal = crtFtol(st);
              values[i] = retVal | 0;
            } else {
              sw = fcomSW(fromDouble(percents[i]), fromDouble(ro_f32(0x476d60)));
              if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
                st = fromDouble(percents[i]);
                st = sub(st, fromDouble(ro_f32(0x476d4c)));
                st = mul(st, fromDouble(ro_f32(0x476d24)));
                st = div(st, fromDouble(ro_f32(0x476d40)));
                st = add(st, fromDouble(ro_f32(0x476d34)));
                retVal = crtFtol(st);
                values[i] = retVal | 0;
              } else {
                sw = fcomSW(fromDouble(percents[i]), fromDouble(ro_f32(0x476d64)));
                if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
                  st = fromDouble(percents[i]);
                  st = sub(st, fromDouble(ro_f32(0x476d44)));
                  st = mul(st, fromDouble(ro_f32(0x476d28)));
                  st = div(st, fromDouble(ro_f32(0x476d40)));
                  st = add(st, fromDouble(ro_f32(0x476d38)));
                  retVal = crtFtol(st);
                  values[i] = retVal | 0;
                } else {
                  st = fromDouble(percents[i]);
                  st = sub(st, fromDouble(ro_f32(0x476d48)));
                  st = mul(st, fromDouble(ro_f32(0x476d2c)));
                  st = div(st, fromDouble(ro_f32(0x476d40)));
                  st = add(st, fromDouble(ro_f32(0x476d3c)));
                  retVal = crtFtol(st);
                  values[i] = retVal | 0;
                }
              }
            }
          }
        }
        i = i + 1;
      } while (ult(i, 5));
      if (pushToWorld !== 0) {
        i = 0;
        do {
          retVal = this.world.setCategoryFactor(i, percents[i]);
          i = i + 1;
        } while (ult(i, 5));
      }
      // ret 0x8. eax = the last sub_414cb0 result (s1 != 0) or the last sub_469efb result.
      return retVal;
    }

    // Original: sub_409fe7 at 0x409fe7
    // __thiscall (ecx = this, s0 = packed map cell (lo16 x, hi16 y), passed through to sub_414a30), ret 4 (0x40a115).
    // Centres the view on the cell: computes the cell's screen position, subtracts half the viewport and clamps the
    // scroll to [0, (W+H)*data_476b10 - +0x908] x [-data_476b04, (W+H)*data_476b14 - +0x90c]. Returns the new scroll Y.
    /** Scrolls the view so the packed map cell is centred, clamped to the map; returns new scroll Y. */
    centerViewOnCell(cell: number) {
      const screenY = localRef(0);                         // [ebp-0x10]; written by sub_414a30
      const screenX = localRef(0);                         // [ebp-0x14]; written by sub_414a30
      this.cellToScreen(cell, screenX, screenY);
      screenX.set((screenX.get() - ((this.mapViewWidth / 2) | 0)) | 0);
      screenY.set((screenY.get() - ((this.mapViewHeight / 2) | 0)) | 0);
      if (screenX.get() < 0) {
        screenX.set(0);
      }
      // map W, ax
      let limit = int16(this.world.getMapWidth());
      // map H, ax
      limit = (limit + int16(this.world.getMapHeight())) | 0;
      limit = Math.imul(limit, ro_i32(0x476b10));
      limit = (limit - this.mapViewWidth) | 0;
      if (limit < screenX.get()) {
        // the same expression is recomputed (both getters called again) and stored to [ebp-0x14]
        limit = int16(this.world.getMapWidth());
        limit = (limit + int16(this.world.getMapHeight())) | 0;
        limit = Math.imul(limit, ro_i32(0x476b10));
        limit = (limit - this.mapViewWidth) | 0;
        screenX.set(limit);
      }
      limit = (-ro_i32(0x476b04)) | 0;
      if (limit > screenY.get()) {
        screenY.set(limit);
      }
      limit = int16(this.world.getMapWidth());
      limit = (limit + int16(this.world.getMapHeight())) | 0;
      limit = Math.imul(limit, ro_i32(0x476b14));
      limit = (limit - this.mapViewHeight) | 0;
      if (limit < screenY.get()) {
        limit = int16(this.world.getMapWidth());
        limit = (limit + int16(this.world.getMapHeight())) | 0;
        limit = Math.imul(limit, ro_i32(0x476b14));
        limit = (limit - this.mapViewHeight) | 0;
        screenY.set(limit);
      }
      this.scrollX = screenX.get() | 0;
      limit = screenY.get() | 0;
      this.scrollY = limit;
      return limit;
    }

    // Original: sub_40a118 at 0x40a118
    // __thiscall (ecx = this, s0 = button index 0..17), ret 4 (0x40a156). Clears HUD button s0 (sub_402050), addressing
    // the 18-button array at +0x20 (§12g; UIObjectsBig.md "Quirk"). No return value (_abi.json returns "none").
    /** Clears HUD button buttonIndex (0..17) of the 18-button array. */
    clearHudButton(buttonIndex: number) {
      const idx = buttonIndex | 0;
      if (idx < 6) {
        // UNVERIFIED: a negative index addresses memory before +0x20 in the original (not representable; the element
        // lookup below yields undefined and the call throws).
        this.hudButtons[idx].clearCommand();
      }
      if (idx > 5 && idx < 0x12) {
        // element ebx of the 18-button array, §12g
        this.hudButtons[idx].clearCommand();
      }
      return; // eax not set: original returns caller's stale eax (0x40a152..0x40a156 when neither call is made)
    }

    // Original: sub_40a160 at 0x40a160
    // __thiscall (ecx = this, s0 = IDirectDraw*), ret 4 (0x40a237/0x40a242). Creates the 0xc8x0xc8 off-screen surface
    // +0x8, loads the screen (sub_40fa16), selects the first object of list 4 (or list 3) of the world, centres the
    // view on it and starts the game. Returns 1, or 0 on failure.
    /** Creates the minimap surface, loads resources, selects and centres on a first object; returns 1/0. */
    startScreen(directDraw: IDirectDraw) {
      // DDSURFACEDESC at [ebp-0x6c] (0x6c bytes, §12d)
      // UNVERIFIED: the fields not written below are stack-uninitialised in the original (zero here).
      const surfDesc = zeroInit({}, 'W32_DDSURFACEDESC');
      surfDesc.field_0x0 = 0x6c;
      surfDesc.field_0x4 = 7;
      surfDesc.field_0x68 = 0x40;
      surfDesc.field_0x8 = 0xc8;
      surfDesc.field_0xc = 0xc8;
      let retVal = directDraw.createSurface(surfDesc, ref(this, 'field_0x8'), 0);
      if (retVal !== 0) {
        return 0;
      }
      retVal = this.loadScreenResources();
      if (retVal === 0) {
        return 0;
      }
      // pops 1 slot: the 4 @0x40a1bb
      let list = this.world.getCategoryList(4);
      // call [[edi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, sim): its two
      // arguments are the leftover pushes 0x40a1b9 (4) and 0x40a1b7 (0).
      let first = list.seek(4, 0);
      if (first === 0) {
        // pops the 3 @0x40a1da
        list = this.world.getCategoryList(3);
        // stack-sharing (_abi.md §8, proven): leftover pushes
        // 0x40a1d8 (4) and 0x40a1d6 (0) are its arguments.
        first = list.seek(4, 0);
      }
      this.selectOnly(first);
      retVal = first.getPosition();
      this.centerViewOnCell(retVal);
      setCdMusicMode(2, 1);
      retVal = G.data_477994.getCommObject();
      if (retVal === 0) {
        this.openInfoWindow(1);
      }
      return 1;
    }

    // Original: sub_40a245 at 0x40a245
    // __thiscall: ecx = this (spilled [ebp-0x98] @0x40a251), plain `ret` (0x40a65d). Draws the five slider bars
    // (+0x894[0..4]) from GameButt.bmp, the local player's income and cash as text, and four green FillRect bars
    // whose length comes from the player's vt+0xc0 values (sqrt(v)/40 × width, or 20 + sqrt(sqrt(v − 1600))).
    /** Draws the five slider bars, local player's income and cash, and the four green stat bars. */
    drawBudgetPanel() {
      const backBuffer = G.data_477994.getBackBuffer();
      const localPlayer = this.world.getLocalPlayer();
      const netIncome = localPlayer.getNetIncome();
      let tmp = localPlayer.getCash();
      // [ebp-0x38] RECT: +0x0 left [ebp-0x38], +0x4 top [ebp-0x34], +0x8 right [ebp-0x30], +0xc bottom [ebp-0x2c]
      const barRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      barRect.field_0x4 = 0x2b;
      barRect.field_0x8 = 0x94;
      barRect.field_0x0 = 0x10;
      barRect.field_0xc = 0x3f;
      this.sprites.setClipRect(ro_i32(0x476bc8), ro_i32(0x476bcc), ro_i32(0x476bd0), ro_i32(0x476bd4));
      let barWidth = this.sliderValues[0];
      if (barWidth > 0) {
        barRect.field_0x8 = (barRect.field_0x0 + barWidth) | 0;
        if (barRect.field_0x8 > 0x94) {
          barRect.field_0x8 = 0x94;
        }
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x476bf8), ro_i32(0x476bfc), this.buttonSurface, barRect, 0x11);
      }
      barWidth = this.sliderValues[1];
      if (barWidth > 0) {
        barRect.field_0x8 = (barRect.field_0x0 + barWidth) | 0;
        if (barRect.field_0x8 > 0x94) {
          barRect.field_0x8 = 0x94;
        }
        // BltFast(surface, [0x476c08], [0x476c0c], this->+0x4, &rect, 0x11)
        backBuffer.bltFast(ro_i32(0x476c08), ro_i32(0x476c0c), this.buttonSurface, barRect, 0x11);
      }
      barWidth = this.sliderValues[2];
      if (barWidth > 0) {
        barRect.field_0x8 = (barRect.field_0x0 + barWidth) | 0;
        if (barRect.field_0x8 > 0x94) {
          barRect.field_0x8 = 0x94;
        }
        // BltFast(surface, [0x476c18], [0x476c1c], this->+0x4, &rect, 0x11)
        backBuffer.bltFast(ro_i32(0x476c18), ro_i32(0x476c1c), this.buttonSurface, barRect, 0x11);
      }
      barWidth = this.sliderValues[3];
      if (barWidth > 0) {
        barRect.field_0x8 = (barRect.field_0x0 + barWidth) | 0;
        if (barRect.field_0x8 > 0x94) {
          barRect.field_0x8 = 0x94;
        }
        // BltFast(surface, [0x476c28], [0x476c2c], this->+0x4, &rect, 0x11)
        backBuffer.bltFast(ro_i32(0x476c28), ro_i32(0x476c2c), this.buttonSurface, barRect, 0x11);
      }
      barWidth = this.sliderValues[4];
      if (barWidth > 0) {
        barRect.field_0x8 = (barRect.field_0x0 + barWidth) | 0;
        if (barRect.field_0x8 > 0x94) {
          barRect.field_0x8 = 0x94;
        }
        // BltFast(surface, [0x476c38], [0x476c3c], this->+0x4, &rect, 0x11)
        backBuffer.bltFast(ro_i32(0x476c38), ro_i32(0x476c3c), this.buttonSurface, barRect, 0x11);
      }
      // [ebp-0x90] HDC: stack-uninitialised in the original, but read only after GetDC returned DD_OK (0x40a47c test eax,eax;
      // jne 0x40a657 returns), which stores the HDC through it.
      const hdcRef = localRef(0);
      let res = backBuffer.getDC(hdcRef);
      if (res !== 0) {
        return res;
      }
      const textBuf = new Int8Array(0x54);                 // stack char[0x54] at [ebp-0x8c..ebp-0x39]; written by sprintf
      // sprintf; its 3 slots are popped by `add esp, 0xc` @0x40a4c9
      res = formatNumberWithSpaces(netIncome);
      sprintf(textBuf, 0x476d90, res);
      drawShadowedText(hdcRef.get(), textBuf, 0x258, 0x1a9, 0x69, 3, 2);
      if (tmp >= 0x1312d00) {
        // truncating signed division
        res = formatNumberWithSpaces((tmp / 0x3e8) | 0);
        sprintf(textBuf, 0x476d93, res);
      } else {
        res = formatNumberWithSpaces(tmp);
        sprintf(textBuf, 0x476d90, res);
      }
      drawShadowedText(hdcRef.get(), textBuf, 0x258, 0x18a, 0x69, 2, 2);
      const brush = CreateSolidBrush(0x200ff00);
      let i = 1;
      tmp = 0x476c14;                                     // +0xc dword of slider table entry 1
      let scalePtr = 0x476d70;
      const favourOut = localRef(0);                         // [ebp-0x10] float out-param of vt+0xc0
      const favourOut2 = localRef(0);                          // [ebp-0xc] float out-param of vt+0xc0
      let excess = 0;                                     // [ebp-0x18] double
      let maxWidth;                                         // [ebp-0x24] int32 bar width
      do {
        barRect.field_0x0 = (ro_i32(tmp - 0xc) + 1) | 0;
        barRect.field_0x4 = (ro_i32(tmp) + -3) | 0;
        maxWidth = ((ro_i32(tmp - 4) - ro_i32(tmp - 0xc)) + -0x16) | 0;
        // returns the out-param pointer
        let r = localPlayer.getFavourPoints(favourOut, i);
        // DE F9: st1 = st1 / st0
        let st0 = mul(div(sqrt(fromDouble(r.get())), fromDouble(ro_f64(scalePtr))), fromInt32(maxWidth));
        barWidth = crtFtol(st0);                            // ST0 → int32, chop
        if (barWidth > maxWidth) {
          r = localPlayer.getFavourPoints(favourOut2, i);
          // DE C9; DE E9: st1 = st1 - st0
          st0 = sub(fromDouble(r.get()), mul(fromDouble(ro_f64(scalePtr)), fromDouble(ro_f64(scalePtr))));
          excess = toDouble(st0);
          // st0 = 1 vs st1 = value; CF or ZF
          const sw = fcomSW(fromInt32(1), st0);
          if ((sw & 0x4100) === 0) {
            excess = toDouble(fromInt32(0));
          } else {
            excess = toDouble(sqrt(sqrt(fromDouble(excess))));
          }
          const cap = (maxWidth + 0x14) | 0;                // sub_469efb keeps ecx
          barWidth = (crtFtol(fromDouble(excess)) + maxWidth) | 0;
          // dead store: [ebp-0x4] is never read
          if (cap < barWidth) {
            barWidth = cap;
          }
        }
        barRect.field_0x8 = (barRect.field_0x0 + barWidth) | 0;
        barRect.field_0xc = (ro_i32(tmp) - 1) | 0;
        FillRect(hdcRef.get(), barRect, brush);
        tmp = (tmp + 0x10) | 0;
        scalePtr = (scalePtr + 8) | 0;
        i = (i + 1) | 0;
      } while (ult(i, 5));
      DeleteObject(brush);
      return backBuffer.releaseDC(hdcRef.get());
    }

    // Original: sub_40a660 at 0x40a660
    // __thiscall: ecx = this (edi @0x40a669), plain `ret` (0x40a96b). Draws the local player's report (vt+0xec) and
    // the Blood.bmp meter (from vt+0xf0, × 210), the pending +0x930/+0x934 sprite, the 12 small buttons and their
    // tooltip; with a non-empty selection also the selection frame, the 6 large buttons and their tooltip.
    /** Draws player report, blood meter, small buttons, and with a selection the frame and large buttons. */
    drawCommandPanel() {
      const backBuffer = G.data_477994.getBackBuffer();
      let shiftHeld = 0;
      let tmp = this.world.getLocalPlayer();
      let res = GetKeyState(0x10);
      res = int16(res) >>> 16;
      if (uint16(res) !== 0) {
        shiftHeld = 1;
      }
      this.sprites.setClipRect(ro_i32(0x476bd8), ro_i32(0x476bdc), ro_i32(0x476be0), ro_i32(0x476be4));
      if (tmp !== 0) {
        tmp.fillRecruitMenu(this.sprites, shiftHeld);
        const progressOut = localRef(0);                        // [ebp-0xc] float out-param of vt+0xf0
        // returns the out-param pointer
        const r = tmp.getRecruitProgress(progressOut);
        const st0 = fromDouble(r.get());
        const progress = toFloat32(st0);
        // CF = C0: st0 < 0
        const sw = fcomSW(st0, fromInt32(0));
        if ((sw & 0x100) === 0) {
          // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
          const srcRect = zeroInit({}, 'W32_RECT');        // stack-local SDK struct
          srcRect.field_0x0 = Math.imul(this.bloodAnimFrame, 0x3c);
          srcRect.field_0x8 = (srcRect.field_0x0 + 0x3c) | 0;
          tmp = crtFtol(mul(fromDouble(progress), fromDouble(ro_f32(0x476d98))));
          if (tmp > 0xc8) {
            tmp = (tmp - 0xc8) | 0;
            srcRect.field_0x4 = tmp;
            srcRect.field_0xc = (tmp + 0xc8) | 0;
            tmp = 0;
          } else {
            srcRect.field_0x4 = 0;
            srcRect.field_0xc = tmp;
            tmp = (0xc8 - tmp) | 0;                       // sub ecx(0xc8), ebx
          }
          // BltFast; result unused
          backBuffer.bltFast((ro_i32(0x476bd8) + 2) | 0, (ro_i32(0x476bdc) + tmp) | 0, this.bloodSurface, srcRect, 0x11);
          if (this.recruitIconSprite > -1 && this.recruitButtonSlot > -1) {
            this.isRecruitInProgress = 1;
            const iconOff = this.recruitButtonSlot << 3;
            this.sprites.drawSprite(this.recruitIconSprite, (ro_i32(iconOff + 0x476b48) + 0xf) | 0,
              (ro_i32(iconOff + 0x476b4c) + 0x1e) | 0, -1);
          }
        } else {
          if (this.isRecruitInProgress !== 0) {
            this.isRecruitInProgress = 0;
            this.recruitButtonSlot = -1;
          }
          res = this.recruitIconSprite;
          if (res > -1 && this.recruitButtonSlot > -1) {
            const slotOff = this.recruitButtonSlot << 3;
            this.sprites.drawSprite(res, (ro_i32(slotOff + 0x476b48) + 0xf) | 0, (ro_i32(slotOff + 0x476b4c) + 0x1e) | 0, -1);
            if (this.isRecruitInProgress === 0) {
              if ((readTickCount() | 0) > ((this.recruitOrderTick + 0x2710) | 0)) {
                this.recruitButtonSlot = -1;
              }
            }
          } else {
            //   loop: push dword [esi]; ecx = ebx; call sub_402070; add ebx, 0x78; cmp [ebp-0x8], ebx; jbe 0x40a84c
            //   (12 elements from +0x2f0 = hudButtons (+0x20)[6..17]; this->+0x1c is re-read every pass)
            let k = 0;
            do {
              this.hudButtons[6 + k].drawIcon(this.sprites);
              k = k + 1;
            } while (k < 12);
          }
          res = this.tooltipButtonIndex;
          if (res > 5 && res < 0x12) {
            // element eax of the 18-button array
            res = this.hudButtons[res].hasCommand();
            if (res !== 0) {
              this.hudButtons[this.tooltipButtonIndex].drawTooltipText();
            } else {
              this.tooltipButtonIndex = -1;
            }
          }
        }
      }
      //   loop: push 0; ecx = ebx; call sub_414d60; add ebx, 0x78; cmp esi, ebx; ja 0x40a898 (12 elements from +0x2f0 = hudButtons (+0x20)[6..17])
      let k = 0;
      do {
        res = this.hudButtons[6 + k].setPressed(0);
        k = k + 1;
      } while (k < 12);
      // CList inside the +0x8b8 CObList
      res = this.selectionList.items.getCount();
      if (uint16(res) === 0) {
        return res;
      }
      this.sprites.setClipRect(ro_i32(0x476bb8), (ro_i32(0x476bc4) + -0x35) | 0, ro_i32(0x476bc0), ro_i32(0x476bc4));
      //   loop: push dword [esi]; ecx = ebx; call sub_402070; add ebx, 0x78; cmp [ebp-0x4], ebx; ja 0x40a8ef (6 elements)
      k = 0;
      do {
        this.hudButtons[k].drawIcon(this.sprites);
        k = k + 1;
      } while (k < 6);
      res = this.tooltipButtonIndex;
      if (res > -1 && res < 6) {
        res = this.hudButtons[res].hasCommand();
        if (res !== 0) {
          res = this.hudButtons[this.tooltipButtonIndex].drawTooltipText();
        } else {
          this.tooltipButtonIndex = -1;
        }
      }
      if (this.armedButtonIndex === -1) {
        //   loop: push 0; ecx = ebx; call sub_414d60; add ebx, 0x78; cmp esi, ebx; ja 0x40a955 (6 elements)
        k = 0;
        do {
          res = this.hudButtons[k].setPressed(0);
          k = k + 1;
        } while (k < 6);
      }
      return res;
    }

    // Original: sub_40a997 at 0x40a997
    // __thiscall: ecx = this (edi @0x40a9a3), plain `ret` (0x40b050 / 0x40b07e). Draws the info panel of the first
    // selected object (CObList +0x8b8 vt+0: (4, 0)): with more than one selected object only a sprite and the object's
    // vt+0xb0; otherwise portrait (vt+0x10), name and status lines, a health bar (vt+0xf4 / vt+0xf8) and, for the local
    // player's own objects, the per-kind detail lines and the GameButt.bmp gauge.
    // The original's goto-heavy flow (shared tails and six jump tables) is mirrored as a state machine whose states
    // are the original block addresses; jump-table targets are read from the image with ro_u32.
    /** Draws the info panel (portrait, name, status, health, details) of the first selected object. */
    drawSelectionInfo() {
      const backBuf = G.data_477994.getBackBuffer();
      let ebx: any = 0;
      const localPlayer = this.world.getLocalPlayer();
      // CList inside the +0x8b8 CObList
      let eax: any = this.selectionList.items.getCount();
      if (uint16(eax) === 0) {
        return eax;
      }
      eax = GetKeyState(0x10);
      eax = int16(eax) >>> 16;
      if (uint16(eax) !== 0) {
        ebx = 1;
      }
      // CObList vt+0
      const obj = this.selectionList.seek(4, 0);
      this.sprites.setClipRect(ro_i32(0x476bb8), ro_i32(0x476bbc), ro_i32(0x476bc0), ro_i32(0x476bc4));
      eax = this.selectionList.items.getCount();
      if (int16(eax) > 1) {
        this.sprites.drawSprite(0xdba, 0x113, 0x1e8, -1);
        return obj.drawGroupPanel(this.sprites, ebx);
      }
      obj.drawInfoPanel(this.sprites, ebx);
      // [ebp-0x90] HDC: stack-uninitialised in the original, but read only after GetDC returned DD_OK (0x40aa5c test eax,eax;
      // jne 0x40b04a returns), which stores the HDC through it.
      const hdc = localRef(0);
      eax = backBuf.getDC(hdc);
      if (eax !== 0) {
        return eax;
      }
      const textBuf = new Int8Array(0x54);                 // stack char[0x54] at [ebp-0x8c..ebp-0x39]; written below before any read
      eax = obj.getTypeName();
      sprintf(textBuf, 0x476d90, eax);
      ebx = obj.getRelation();
      // [ebp-0x38] RECT: +0x0 left [ebp-0x38], +0x4 top [ebp-0x34], +0x8 right [ebp-0x30], +0xc bottom [ebp-0x2c]
      const boxRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      const shareOut1 = localRef(0);                         // [ebp-0x1c] float out-param of the local player's vt+0xa4
      const shareOut2 = localRef(0);                         // [ebp-0x18] float out-param of vt+0xa4
      const shareOut3 = localRef(0);                         // [ebp-0x14] float out-param of vt+0xa4
      const shareOut4 = localRef(0);                         // [ebp-0x10] float out-param of vt+0xa4
      const shareOut = localRef(0);                          // [ebp-0xc] float out-param of vt+0xa4
      const progressOut = localRef(0);                          // [ebp-0x4] float out-param of vt+0x80
      let bgBrush: any = 0;                                     // [ebp-0x28] HBRUSH
      let barBrush: any = 0;                                     // [ebp-0x24] HBRUSH
      let progress = 0;                                      // [ebp-0x8] float32
      let ecx: any = 0;
      let fmt = 0;
      let r: any = 0;
      let d: any = 0;
      // (image: 0x40b07f, 0x40b0ab, 0x40b0d7, 0x40aa98, 0x40b07f)
      let pc = ugt(ebx, 4) ? 0x40aa98 : ro_u32(0x476db0 + Math.imul(ebx, 4));
      for (;;) {
        switch (pc) {
          case 0x40aa98:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x18b, 0xa5, 2, 3);
            pc = 0x40aabf;
            continue;
          case 0x40b07f:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x18b, 0xa5, 2, 0);
            pc = 0x40aabf;
            continue;
          case 0x40b0ab:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x18b, 0xa5, 2, 1);
            pc = 0x40aabf;
            continue;
          case 0x40b0d7:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x18b, 0xa5, 2, 2);
            pc = 0x40aabf;
            continue;
          case 0x40aabf:
            eax = obj.isMobileObject();
            if (eax !== 0) {
              pc = 0x40b103;
              continue;
            }
            eax = obj.getKind();
            if (eax === 0) {
              pc = 0x40b5fd;
              continue;
            }
            eax = obj.getKind();
            if (eax !== 9) {
              pc = 0x40ad3e;
              continue;
            }
            eax = obj.getOwner();
            ecx = this.world.getLocalPlayer();
            if (eax !== ecx) {
              pc = 0x40acc8;
              continue;
            }
            eax = G.data_4a0cc0.getString(5, 0x19);
            drawShadowedText(hdc.get(), eax, 0x140, 0x1a3, 0xa5, 3, 0);
            r = localPlayer.getMarketShare(shareOut1, 1);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(5, 0x1b);
            // call sub_46956c (sprintf: buf, fmt, double; the 4 slots of each
            // of the four sprintf calls are popped together by `add esp, 0x40` @0x40acc3)
            sprintf(textBuf, fmt, d);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1b2, 0xa5, 1, 0);
            r = localPlayer.getMarketShare(shareOut2, 2);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(5, 0x1c);
            sprintf(textBuf, fmt, d);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1c1, 0xa5, 1, 0);
            r = localPlayer.getMarketShare(shareOut3, 3);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(5, 0x1d);
            sprintf(textBuf, fmt, d);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1d0, 0xa5, 1, 0);
            r = localPlayer.getMarketShare(shareOut4, 4);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(5, 0x1e);
            sprintf(textBuf, fmt, d);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1df, 0xa5, 1, 0);
            pc = 0x40ad3e;
            continue;
          case 0x40acc8:
            eax = obj.getRelation();
            if (eax === 1) {
              // sub_467000(5, 0x1f)
              eax = G.data_4a0cc0.getString(5, 0x1f);
              drawShadowedText(hdc.get(), eax, 0x140, 0x1a3, 0xa5, 3, 1);
            } else if (eax === 2) {
              // sub_467000(5, 0x20)
              eax = G.data_4a0cc0.getString(5, 0x20);
              drawShadowedText(hdc.get(), eax, 0x140, 0x1a3, 0xa5, 3, 2);
            }
            pc = 0x40ad3e;
            continue;
          case 0x40ad3e:
            eax = obj.getMaxHitPoints();
            if (eax === 0) {
              ebx = 0x64;
            } else {
              eax = Math.imul(obj.getHitPoints(), 0x64);
              ecx = obj.getMaxHitPoints();
              ebx = udiv32(eax, ecx, 0x40ad70);
            }
            bgBrush = CreateSolidBrush(0x2000000);
            if (ugt(ebx, 0x32)) {
              barBrush = CreateSolidBrush(0x200ff00);
            } else if (ugt(ebx, 0x19)) {
              barBrush = CreateSolidBrush(0x200ffff);
            } else {
              barBrush = CreateSolidBrush(0x20000ff);
            }
            boxRect.field_0x0 = 0xe9;
            boxRect.field_0x4 = 0x1ed;
            boxRect.field_0x8 = 0x13e;
            boxRect.field_0xc = 0x1f6;
            FillRect(hdc.get(), boxRect, bgBrush);
            boxRect.field_0x0 = 0xeb;
            boxRect.field_0x4 = 0x1ef;
            boxRect.field_0xc = 0x1f4;
            boxRect.field_0x8 = (Math.floor((Math.imul(ebx, 0x51) >>> 0) / 0x64) + boxRect.field_0x0) | 0;
            FillRect(hdc.get(), boxRect, barBrush);
            DeleteObject(bgBrush);
            DeleteObject(barBrush);
            eax = obj.getOwner();
            ecx = this.world.getLocalPlayer();
            if (eax === ecx) {
              pc = 0x40b37b;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 5) {
              pc = 0x40af11;
              continue;
            }
            ebx = obj.getOwner();
            if (ebx === 0) {
              pc = 0x40af11;
              continue;
            }
            eax = ebx.getName();
            fmt = G.data_4a0cc0.getString(5, 0x27);
            sprintf(textBuf, fmt, eax);
            // (stack sharing, _abi.md §8 proven: the `push ebx` @0x40aea3 is vt+0xe0's argument)
            ecx = this.world.getLocalPlayer();
            eax = ecx.getRelation(ebx);
            if (eax === 2) {
              drawShadowedText(hdc.get(), textBuf, 0x140, 0x1b5, 0xa5, 1, 2);
            } else {
              drawShadowedText(hdc.get(), textBuf, 0x140, 0x1b5, 0xa5, 1, 1);
            }
            pc = 0x40af11;
            continue;
          case 0x40af11: {
            backBuf.releaseDC(hdc.get());
            eax = obj.getKind();
            if (eax !== 0) {
              return eax;
            }
            eax = obj.getOwner();
            ecx = this.world.getLocalPlayer();
            if (eax !== ecx) {
              return eax;
            }
            eax = obj.getCurrentCommand();
            if (eax === 0) {
              return eax;
            }
            ebx = obj.getCurrentCommand();
            eax = ebx.getFactoryId();
            if ((eax & 0xff) === 0x16) {
              return eax;
            }
            // Stack sharing: vt+0xa0 takes no stack argument (its calls @0x40af58 / 0x40af6a push nothing), so
            // the &[ebp-0x4] pushed @0x40af84 is the argument of ebx's vt+0x80 (returns the out-param pointer).
            // Proven by the callees: esi is a selected map object, and every map-object / player slot +0xa0 (sub_402a00,
            // sub_416710, sub_4239c0, sub_4240c0, sub_42fa30, sub_432c80) is a plain `ret` popping no stack slot (_abi.json
            // stack_slots 0). The only slot +0xa0 that pops one (sub_45b6c0) belongs to CNetPlayerSlot (0x48df50, 44 slots),
            // whose vtable ends at +0xac, while selection-list elements are called through higher slots (e.g. [vt+0x12c] @0x410a81).
            ebx = obj.getCurrentCommand();
            r = ebx.getProgress(progressOut);
            const st0 = fromDouble(r.get());
            progress = toFloat32(st0);
            const sw = fcomSW(fromDouble(ro_f32(0x476da4)), st0);
            if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
              progress = toFloat32(fromDouble(ro_f32(0x476da8)));
            }
            boxRect.field_0x0 = 0;
            boxRect.field_0x4 = 0;
            boxRect.field_0x8 = 0x102;
            boxRect.field_0xc = 0x2b;
            // BltFast; result unused
            backBuf.bltFast(ro_i32(0x476bb8), (ro_i32(0x476bc4) + -0x31) | 0, this.buttonSurface, boxRect, 0x11);
            boxRect.field_0x0 = 0;
            boxRect.field_0x4 = 0x3f;
            boxRect.field_0x8 = crtFtol(mul(fromDouble(progress), fromDouble(ro_f32(0x476dac))));
            boxRect.field_0xc = 0x64;
            return backBuf.bltFast((ro_i32(0x476bb8) + 3) | 0, (ro_i32(0x476bc4) + -0x2e) | 0,
              this.buttonSurface, boxRect, 0x11);
          }
          case 0x40b103:
            eax = obj.getKind();
            if (eax === 5) {
              ebx = obj.getUnitType();
              // (image: 0x40b138, 0x40b15b, 0x40b17e, 0x40b1a1, 0x40b1c4, 0x40b20a, 0x40b2ad, 0x40b1e7, 0x40b22d,
              //  0x40b24d, 0x40b2ad, 0x40b26d, 0x40b28d)
              pc = ugt(ebx, 0xc) ? 0x40b2ad : ro_u32(0x476dc4 + Math.imul(ebx, 4));
              continue;
            }
            if (eax === 0xc) {
              pc = 0x40b2f9;
              continue;
            }
            pc = 0x40b319;
            continue;
          case 0x40b138:
            // sprintf with the string as format, no arguments
            fmt = G.data_4a0cc0.getString(5, 1);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b15b:
            fmt = G.data_4a0cc0.getString(5, 2);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b17e:
            fmt = G.data_4a0cc0.getString(5, 3);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b1a1:
            fmt = G.data_4a0cc0.getString(5, 4);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b1c4:
            fmt = G.data_4a0cc0.getString(5, 5);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b1e7:
            fmt = G.data_4a0cc0.getString(5, 6);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b20a:
            fmt = G.data_4a0cc0.getString(5, 7);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b22d:
            fmt = G.data_4a0cc0.getString(5, 8);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b24d:
            fmt = G.data_4a0cc0.getString(5, 9);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b26d:
            fmt = G.data_4a0cc0.getString(5, 0xa);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b28d:
            fmt = G.data_4a0cc0.getString(5, 0x57);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b2ad:
            fmt = G.data_4a0cc0.getString(5, 0xb);
            sprintf(textBuf, fmt);                      // 0x40b2bb..0x40b2c8 (falls into 0x40b2cb)
            pc = 0x40b2cb;
            continue;
          case 0x40b2cb:
            eax = obj.isDisguised();
            if (eax !== 0) {
              eax = G.data_4a0cc0.getString(5, 0xc);
              strcat(textBuf, eax);
            }
            pc = 0x40b337;
            continue;
          case 0x40b2f9:
            fmt = G.data_4a0cc0.getString(5, 0xd);
            sprintf(textBuf, fmt);
            pc = 0x40b337;
            continue;
          case 0x40b319:
            fmt = G.data_4a0cc0.getString(5, 0xe);
            sprintf(textBuf, fmt);                      // 0x40b327..0x40b334 (falls into 0x40b337)
            pc = 0x40b337;
            continue;
          case 0x40b337:
            ebx = obj.getRelation();
            // (image: 0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8)
            pc = ugt(ebx, 4) ? 0x40b34f : ro_u32(0x476df8 + Math.imul(ebx, 4));
            continue;
          case 0x40b34f:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1a3, 0xa5, 3, 3);
            pc = 0x40ad3e;
            continue;
          case 0x40b37b:
            eax = obj.isMobileObject();
            if (eax !== 0) {
              pc = 0x40b6d8;
              continue;
            }
            eax = obj.getKind();
            if (eax !== 9) {
              eax = obj.computeIncome();
              eax = formatNumberWithSpaces(eax);
              fmt = G.data_4a0cc0.getString(5, 0x22);
              sprintf(textBuf, fmt, eax);
              drawShadowedText(hdc.get(), textBuf, 0x140, 0x1b5, 0xa5, 1, 0);
            }
            pc = 0x40b3f1;
            continue;
          case 0x40b3f1:
            eax = obj.getKind();
            if (eax !== 0) {
              pc = 0x40b4f0;
              continue;
            }
            eax = obj.getAccumulatedIncome();
            eax = formatNumberWithSpaces(eax);
            fmt = G.data_4a0cc0.getString(5, 0x23);
            sprintf(textBuf, fmt, eax);
            eax = obj.getIllegalKind();
            if (eax !== 5) {
              drawShadowedText(hdc.get(), textBuf, 0x140, 0x1c7, 0xa5, 1, 0);
            }
            ebx = (obj.getIllegalKind() - 1) | 0;
            if (ugt(ebx, 3)) {
              pc = 0x40b4f0;
              continue;
            }
            pc = ro_u32(0x476e0c + Math.imul(ebx, 4));
            continue;
          case 0x40b482:
            eax = obj.getIllegalKind();
            r = localPlayer.getMarketShare(shareOut, eax);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(5, 0x24);
            sprintf(textBuf, fmt, d);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1d6, 0xa5, 1, 0);
            pc = 0x40b4f0;
            continue;
          case 0x40b4f0:
            eax = obj.getKind();
            if (eax === 5) {
              eax = obj.getUnitType();
              if (eax === 7) {
                eax = obj.getCarriedMoney();
                eax = formatNumberWithSpaces(eax);
                fmt = G.data_4a0cc0.getString(5, 0x25);
                sprintf(textBuf, fmt, eax);
                drawShadowedText(hdc.get(), textBuf, 0x140, 0x1c7, 0xa5, 1, 0);
              }
            }
            pc = 0x40b567;
            continue;
          case 0x40b567:
            eax = obj.getKind();
            if (eax !== 5) {
              pc = 0x40af11;
              continue;
            }
            eax = obj.getUnitType();
            if (eax !== 0xb) {
              pc = 0x40af11;
              continue;
            }
            eax = obj.getCarriedMoney();
            if (eax <= 0) {
              pc = 0x40af11;
              continue;
            }
            eax = obj.getCarriedMoney();
            eax = formatNumberWithSpaces(eax);
            fmt = G.data_4a0cc0.getString(5, 0x26);
            sprintf(textBuf, fmt, eax);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1c7, 0xa5, 1, 0);
            pc = 0x40af11;
            continue;
          case 0x40b5fd:
            eax = obj.getRelation();
            if (eax === 0) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 4) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 1) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 3) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getTypeName();
            sprintf(textBuf, 0x476d90, eax);
            pc = 0x40b664;
            continue;
          case 0x40b664:
            ebx = obj.getRelation();
            // (image: 0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8, 0x40ad3e)
            pc = ugt(ebx, 5) ? 0x40b34f : ro_u32(0x476e1c + Math.imul(ebx, 4));
            continue;
          case 0x40b680:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1a3, 0xa5, 3, 1);
            pc = 0x40ad3e;
            continue;
          case 0x40b6ac:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1a3, 0xa5, 3, 2);
            pc = 0x40ad3e;
            continue;
          case 0x40b6d8:
            eax = obj.getSalary();
            if (eax === 0) {
              pc = 0x40b3f1;
              continue;
            }
            eax = obj.getSalary();
            eax = formatNumberWithSpaces(eax);
            fmt = G.data_4a0cc0.getString(5, 0x21);
            sprintf(textBuf, fmt, eax);
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1b5, 0xa5, 1, 0);
            pc = 0x40b3f1;
            continue;
          case 0x40b748:
            ebx = obj.getIllegalKind();
            // (image: 0x40b764, 0x40b816, 0x40b839, 0x40b85c, 0x40b87f, 0x40b8a2)
            pc = ugt(ebx, 5) ? 0x40b8c5 : ro_u32(0x476e34 + Math.imul(ebx, 4));
            continue;
          case 0x40b764:
            ebx = obj.getParentBlock();
            eax = ebx.getDistrictClass();
            if (eax === 0) {
              eax = G.data_4a0cc0.getString(5, 0xf);
              strcpy(textBuf, eax);
            } else if (eax === 1) {
              eax = G.data_4a0cc0.getString(5, 0x10);
              strcpy(textBuf, eax);
            } else if (eax === 2) {
              eax = G.data_4a0cc0.getString(5, 0x11);
              strcpy(textBuf, eax);
            } else {
              eax = G.data_4a0cc0.getString(5, 0x12);  // 0x40b7f3..0x40b7fc (0x40b788: jmp 0x40b7f3)
              strcpy(textBuf, eax);
            }
            pc = 0x40b664;
            continue;
          case 0x40b816:
            eax = G.data_4a0cc0.getString(5, 0x13);
            strcpy(textBuf, eax);                      // strcpy
            pc = 0x40b664;
            continue;
          case 0x40b839:
            eax = G.data_4a0cc0.getString(5, 0x14);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b85c:
            eax = G.data_4a0cc0.getString(5, 0x15);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b87f:
            eax = G.data_4a0cc0.getString(5, 0x16);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b8a2:
            eax = G.data_4a0cc0.getString(5, 0x17);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b8c5:
            eax = G.data_4a0cc0.getString(5, 0x18);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b8e8:
            drawShadowedText(hdc.get(), textBuf, 0x140, 0x1a3, 0xa5, 3, 0);
            pc = 0x40ad3e;
            continue;
          default:
            // Every state above is a block address of the original; jump-table entries were checked against the image.
            throw new Error('sub_40a997: no block at 0x' + (pc >>> 0).toString(16));
        }
      }
    }

    // Original: sub_40b914 at 0x40b914
    // ABI: ecx = this; plain `ret` (0x40be26). Returns eax = the GetDC result (failure) or ReleaseDC result.
    // Draws the visible map blocks (CWorld objects, diagonal walk), the selection-list objects, the
    // 0xad3 marker animation, the group number above selected units and the rubber-band rectangle.
    /** Draws visible map blocks, selected objects, marker animation, group numbers and rubber band. */
    drawMapView() {
      const backBuf = G.data_477994.getBackBuffer();
      let edx = this.mapViewTop;
      const clipTop = edx;
      const clipBottom = (edx + this.mapViewHeight) | 0;
      edx = this.mapViewLeft;
      const clipLeft = edx;
      const clipRight = (edx + this.mapViewWidth) | 0;
      this.sprites.setClipRect(clipLeft, clipTop, clipRight, clipBottom);
      let stepX = 0;
      edx = this.scrollY;
      const viewTopY = edx;
      edx = (edx + this.mapViewHeight) | 0;
      let eax = (ro_i32(0x476b14) - irem32(edx, ro_i32(0x476b14), 0x40b996)) | 0;
      edx = (edx + eax) | 0;
      edx = (edx + ro_i32(0x476b04)) | 0;
      const endY = edx;
      let esi = this.scrollX;
      const viewLeftX = esi;
      esi = (esi + this.mapViewWidth) | 0;
      eax = ro_i32(0x476b00);
      eax = (eax - (eax >> 31)) >> 1;
      const halfTileW = eax;
      eax = (halfTileW - irem32(esi, halfTileW, 0x40b9d1)) | 0;
      esi = (esi + eax) | 0;
      edx = viewLeftX;
      eax = irem32(edx, ro_i32(0x476b08), 0x40b9df);
      edx = (edx - eax) | 0;
      edx = (edx - ro_i32(0x476b08)) | 0;
      const endX = edx;
      let edi = viewTopY;
      edi = (edi - irem32(edi, ro_i32(0x476b14), 0x40b9fc)) | 0;
      edi = (edi - ro_i32(0x476b0c)) | 0;
      const posY = localRef(edi);
      const posX = localRef(0);   // [ebp-0x98]: always written by sub_414a30 before it is read
      // [ebp-0xac]: packed (x | y<<16) map coordinate; both words are written by sub_414a94 (word stores
      // at +0x2 and +0x0, 0x414acd / 0x414b07) before any read.
      const rowCell = localRef(0);
      this.screenToCell(esi, edi, rowCell);
      if (posY.get() <= endY) {
        // read through below
        do {
          let cell = rowCell.get();
          if (stepX === 0) {
            rowCell.set(setLo16(rowCell.get(), uint16(rowCell.get()) + 1));
          } else {
            rowCell.set(setHi16(rowCell.get(), highUint16(rowCell.get()) + 1));
          }
          // the dword only ever holds 0/1, so the low-byte xor is the dword xor
          stepX = setByteN(stepX, 0, byteN(stepX, 0) ^ 1);
          this.cellToScreen(cell, posX, posY);
          let drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
          edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
          if (posX.get() >= endX) {
            do {
              eax = this.world.isCellInMapBounds(cell);
              if (eax !== 0) {
                eax = this.world.getCellObjectId(cell);
                // CWorld object lookup
                const world = this.world;
                const obj = world.getObjectById(eax);
                obj.draw(this.sprites, edi, drawY, cell, this.isAnimFrameDue);
              }
              const tileStepX = ro_i32(0x476b08);
              posX.set((posX.get() - tileStepX) | 0);
              edi = (edi - tileStepX) | 0;
              cell = setLo16(cell, uint16(cell) - 1);
              cell = setHi16(cell, highUint16(cell) + 1);
            } while (posX.get() >= endX);
          }
          posY.set((posY.get() + ro_i32(0x476b14)) | 0);
        } while (posY.get() <= endY);
      }
      // CObList get: 4 = first
      const selList = this.selectionList;
      let obj = selList.seek(4, 0);
      if (obj !== 0) {
        do {
          // no stack args
          //                     push eax; ecx = this; call 0x414a30 (stack-sharing §7a: the two pushes
          //                     before vt+0x60 are sub_414a30's 2nd/3rd args)
          eax = obj.getPosition();
          this.cellToScreen(eax, posX, posY);
          const drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
          edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
          posX.set(0);
          posY.set(0);
          if (obj.isMobileObject() !== 0) {
            obj.getDrawOffset(posX, posY, 1);
            posY.set((posY.get() - 1) | 0);
          } else {
            posY.set((posY.get() + 2) | 0);
          }
          obj.drawSelectionMarker(this.sprites, (edi + posX.get()) | 0, (drawY + posY.get()) | 0,
            this.isAnimFrameDue);
          // CObList get: 5 = next
          obj = selList.seek(5, 0);
        } while (obj !== 0);
      }
      const marked = this.markedObject;
      if (marked !== 0) {
        eax = marked.getPosition();
        this.cellToScreen(eax, posX, posY);
        const drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
        edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
        posX.set(0);
        posY.set(0);
        const a28 = this.markedObject;
        if (a28.isMobileObject() !== 0) {
          const a28b = this.markedObject;
          a28b.getDrawOffset(posX, posY, 1);
          posY.set((posY.get() + -2) | 0);
        } else {
          posY.set((posY.get() + 1) | 0);
        }
        this.sprites.drawSprite(0xad3, (edi + posX.get()) | 0, (drawY + posY.get()) | 0, this.markerAnimFrame);
        this.markerAnimFrame = (this.markerAnimFrame + 1) | 0;
        eax = this.sprites.getTileFrameCount(0xad3);
        if (!(eax > this.markerAnimFrame)) {
          this.markerAnimFrame = 0;
          this.markedObject = 0;
        }
      }
      const hdc = localRef(0);   // [ebp-0xb8] HDC out-param
      eax = backBuf.getDC(hdc);
      if (eax !== 0) {
        return eax;
      }
      // [ebp-0x90]: char buffer for "%ld" (0xc bytes up to [ebp-0x84])
      const numBuf = new Int8Array(0xc);
      const groupNum = this.selectedGroupNumber;
      if (!(groupNum < 0)) {
        sprintf(numBuf, 0x476e4c, groupNum);
        const groupList = this.selectionList;
        obj = groupList.seek(4, 0);
        if (obj !== 0) {
          do {
            eax = obj.getPosition();
            this.cellToScreen(eax, posX, posY);
            const drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
            edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
            posX.set(0);
            posY.set(0);
            if (obj.isMobileObject() !== 0) {
              obj.getDrawOffset(posX, posY, 1);
              posY.set((posY.get() + -8) | 0);
            }
            const labelX = (edi + posX.get()) | 0;
            if (((labelX + -0xf) | 0) > this.mapViewLeft &&
                ((labelX + 0xf) | 0) < ((this.mapViewLeft + this.mapViewWidth) | 0)) {
              const labelY = (drawY + posY.get()) | 0;
              const viewTop = this.mapViewTop;
              if (((labelY + -0x1e) | 0) > viewTop && labelY < ((viewTop + this.mapViewHeight) | 0)) {
                drawShadowedText(hdc.get(), numBuf, labelX, (((drawY + posY.get()) | 0) + -0x14) | 0, 0x19, 3, 0x64);
              }
            }
            obj = groupList.seek(5, 0);
          } while (obj !== 0);
        }
      }
      if (this.rubberBandState === 2) {
        const lightBrush = CreateSolidBrush(0x2ffffff);
        const darkBrush = CreateSolidBrush(0x2000000);
        // [ebp-0x84..-0x78]: RECT (left, top, right, bottom)
        const rect = zeroInit({}, 'W32_RECT');
        if (this.rubberBandStartX > this.rubberBandEndX) {
          rect.field_0x8 = this.rubberBandStartX;
          rect.field_0x0 = this.rubberBandEndX;
        } else {
          rect.field_0x0 = this.rubberBandStartX;
          rect.field_0x8 = this.rubberBandEndX;
        }
        if (this.rubberBandStartY > this.rubberBandEndY) {
          rect.field_0xc = this.rubberBandStartY;
          rect.field_0x4 = this.rubberBandEndY;
        } else {
          rect.field_0x4 = this.rubberBandStartY;
          rect.field_0xc = this.rubberBandEndY;
        }
        FrameRect(hdc.get(), rect, lightBrush);
        rect.field_0x0 = (rect.field_0x0 + 1) | 0;
        rect.field_0x4 = (rect.field_0x4 + 1) | 0;
        rect.field_0x8 = (rect.field_0x8 - 1) | 0;
        rect.field_0xc = (rect.field_0xc - 1) | 0;
        FrameRect(hdc.get(), rect, darkBrush);
        DeleteObject(lightBrush);
        DeleteObject(darkBrush);
      }
      return backBuf.releaseDC(hdc.get());
    }

    // Original: sub_40c103 at 0x40c103
    // ABI: ecx = this; plain `ret`. Returns eax = the last BltFast result.
    // Blits the menu button strip (GameButt.bmp +0x4) and, if a menu button is hovered (+0x940 >= 0),
    // its highlight cell from Menu.bmp (+0x18).
    /** Blits the menu button strip and the highlight of the hovered menu button. */
    drawMenuStrip() {
      const backBuf = G.data_477994.getBackBuffer();
      // [ebp-0x10..-0x4]: RECT
      const srcRect = zeroInit({}, 'W32_RECT');
      if (this.hoveredMenuButton < 0) {
        srcRect.field_0x0 = 0x9e;
        srcRect.field_0x4 = 0x2b;
        srcRect.field_0x8 = 0xd0;
        srcRect.field_0xc = 0x38;
        return backBuf.bltFast(ro_i32(0x476be8), ro_i32(0x476bec), this.buttonSurface, srcRect, 0x11);
      }
      srcRect.field_0x0 = 0xd0;
      srcRect.field_0x4 = 0x2b;
      srcRect.field_0x8 = 0x102;
      srcRect.field_0xc = 0x38;
      backBuf.bltFast(ro_i32(0x476be8), ro_i32(0x476bec), this.buttonSurface, srcRect, 0x11);
      const buttonIdx = this.hoveredMenuButton;
      // jump table 0x476e50 = [0x40c1af, 0x40c1ca, 0x40c1eb, 0x40c20c, 0x40c22a, 0x40c248, 0x40c266, 0x40c284]
      if (!ugt(buttonIdx, 7)) {
        switch (buttonIdx) {
          case 0:
            srcRect.field_0x0 = 0;
            srcRect.field_0x4 = 0;
            srcRect.field_0x8 = 0x5c;
            srcRect.field_0xc = 0x6c;
            break;
          case 1:
            srcRect.field_0x0 = 0x5c;
            srcRect.field_0x4 = 0;
            srcRect.field_0x8 = 0xb8;
            srcRect.field_0xc = 0x6c;
            break;
          case 2:
            srcRect.field_0x0 = 0xb8;
            srcRect.field_0x4 = 0;
            srcRect.field_0x8 = 0x114;
            srcRect.field_0xc = 0x6c;
            break;
          case 3:
            srcRect.field_0x0 = 0x114;
            srcRect.field_0x4 = 0;
            srcRect.field_0x8 = 0x170;
            srcRect.field_0xc = 0x6c;
            break;
          case 4:
            srcRect.field_0x0 = 0;
            srcRect.field_0x4 = 0x6c;
            srcRect.field_0x8 = 0x5c;
            srcRect.field_0xc = 0xd8;
            break;
          case 5:
            srcRect.field_0x0 = 0x5c;
            srcRect.field_0x4 = 0x6c;
            srcRect.field_0x8 = 0xb8;
            srcRect.field_0xc = 0xd8;
            break;
          case 6:
            srcRect.field_0x0 = 0xb8;
            srcRect.field_0x4 = 0x6c;
            srcRect.field_0x8 = 0x114;
            srcRect.field_0xc = 0xd8;
            break;
          case 7:                                                     // 0x40c284 (falls into 0x40c2a0)
            srcRect.field_0x0 = 0x114;
            srcRect.field_0x4 = 0x6c;
            srcRect.field_0x8 = 0x170;
            srcRect.field_0xc = 0xd8;
            break;
        }
      }
      return backBuf.bltFast(ro_i32(0x476be8), ro_i32(0x476bf4), this.menuSurface, srcRect, 0x11);
    }

    // Original: sub_40c2c2 at 0x40c2c2
    // including the jump-table fragments 0x40c433, 0x40c512, 0x40c5f1, 0x40c6d0, 0x40cb00, 0x40cbbb, 0x40ce4a, 0x40cf3d)
    // ABI: ecx = this; plain `ret` (0x40c946). Returns eax: 0, or the result of [this+0x93c]->vt[0]().
    // Draws the message log, the HUD tooltip values under the cursor (y >= 0x17c) or the hover text of the
    // map object under the cursor, the text-entry prompt, then blits one icon per message.
    /** Draws the message log, HUD/map hover texts, the text-entry prompt and message icons. */
    drawMessagesAndTooltips() {
      const backBuf = G.data_477994.getBackBuffer();
      let edi: any = ro_i32(0x476bf4);
      const msgCursor = localRef(0);
      const dc = localRef(0);   // [ebp-0xe4] HDC out-param
      // [ebp-0xb8]: text buffer (0x54 bytes up to [ebp-0x64])
      const textBuf = new Int8Array(0x54);
      let eax: any = backBuf.getDC(dc);
      if (eax === 0) {
        const msgLog = this.messageLog;
        let msgText = this.messageLog.iterateMessages(msgCursor, 1);
        if (msgText !== 0) {
          do {
            const ebx = (msgCursor.get() - 2) | 0;
            // jump table 0x476e8c = [0x40c989, 0x40c989, 0x40c968, 0x40c989]
            if (ugt(ebx, 3)) {
              drawShadowedText(dc.get(), msgText, 0x19, edi, 0x2bc, 3, 2);
            } else {
              switch (ebx) {
                case 2:
                  drawShadowedText(dc.get(), msgText, 0x19, edi, 0x2bc, 3, 0);
                  break;
                case 0: case 1: case 3:
                  if (this.world.isCommandRelayEnabled() !== 0) {
                    drawShadowedText(dc.get(), msgText, 0x19, edi, 0x2bc, 3, 1);
                  }
                  break;
              }
            }
            edi = (edi + 0x10) | 0;
            msgText = msgLog.iterateMessages(msgCursor, 0);
          } while (msgText !== 0);
        }
        const cursor = zeroInit({}, 'W32_POINT');   // [ebp-0xcc] x, [ebp-0xc8] y
        GetCursorPos(cursor);
        const labelX = localRef(0);   // [ebp-0xc4]: written by sub_414a30 before it is read
        const labelY = localRef(0);   // [ebp-0xc0]: written by sub_414a30 before it is read
        L_c7e5: {
          if (cursor.field_0x4 < 0x17c) {
            edi = this.findObjectAtScreen(cursor.field_0x0, cursor.field_0x4, 0);
            if (edi === 0) break L_c7e5;
            // Tail selector: -1 = go to 0x40c7e5 directly; otherwise the last argument of the shared tail
            // `sub_40f126(hdc, buf, [ebp-0xc4], [ebp-0xc0], 0x96, 3, k)`: k = 0x64 @0x40d2ca, 0x65 @0x40cf0f,
            // 0x66 @0x40d002, 0x67 @0x40d29c (each then jumps to 0x40c7e5).
            let tail = -1;
            L_tail: {
              if (edi.getKind() === 0 || edi.getKind() === 9) {
                eax = edi.getPosition();
                this.cellToScreen(eax, labelX, labelY);
                labelX.set((((labelX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                labelY.set((((labelY.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                // UNVERIFIED: original can overflow the 0x54-byte buffer [ebp-0xb8] here (X8).
                sprintf(textBuf, 0x476d90, edi.getTypeName());
                if (this.mapViewLeft >= labelX.get()) break L_tail;
                if (((this.mapViewLeft + this.mapViewWidth) | 0) <= labelX.get()) break L_tail;
                if (this.mapViewTop >= labelY.get()) break L_tail;
                if (((this.mapViewTop + this.mapViewHeight) | 0) <= labelY.get()) break L_tail;
                const ebx = edi.getRelation();
                // jump table 0x476e9c = [0x40d2ca, 0x40cb00, 0x40cbbb, 0x40cc76, 0x40d2ca]
                if (ugt(ebx, 4)) break L_tail;
                switch (ebx) {
                  case 0: case 4:
                    tail = 0x64;
                    break;
                  case 1: {
                    tail = 0x65;                                      // every exit of this case goes to 0x40cf0f
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);
                    if (b === 0) break;
                    if (b.isMobileObject() === 0) break;
                    if (this.armedButtonIndex <= -1) break;
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                    // jump table 0x476eb0 = [0x40d072, 0x40d0d3, 0x40cb65, 0x40cf0f, 0x40cb90, 0x40d072, 0x40d0d3]
                    if (ugt(t, 6)) break;
                    switch (t) {
                      case 0: case 5:
                        if (edi.getKind() === 9) {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x28), name);
                        } else {
                          // same with string (5, 0x29)
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x29), name);
                        }
                        break;
                      case 1: case 6: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2a), name);
                        break;
                      }
                      case 2: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2b), name);
                        break;
                      }
                      case 3:
                        break;
                      case 4: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2c), name);
                        break;
                      }
                    }
                    break;
                  }
                  case 2: {
                    tail = 0x66;                                      // every exit of this case goes to 0x40d002
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);
                    if (b === 0) break;
                    if (b.isMobileObject() === 0) break;
                    if (this.armedButtonIndex <= -1) break;
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                    // jump table 0x476ecc = [0x40d0fe, 0x40d15f, 0x40cc20, 0x40d002, 0x40cc4b, 0x40d0fe, 0x40d15f]
                    if (ugt(t, 6)) break;
                    switch (t) {
                      case 0: case 5:
                        if (edi.getKind() === 9) {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2d), name);
                        } else {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2e), name);
                        }
                        break;
                      case 1: case 6: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2f), name);
                        break;
                      }
                      case 2: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x30), name);
                        break;
                      }
                      case 3:
                        break;
                      case 4: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x31), name);
                        break;
                      }
                    }
                    break;
                  }
                  case 3: {
                    tail = 0x67;                                      // every exit of this case goes to 0x40d29c
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);
                    if (b === 0) break;
                    if (b.isMobileObject() === 0) break;
                    if (this.armedButtonIndex <= -1) break;
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                    // jump table 0x476ee8 = [0x40d18a, 0x40d29c, 0x40cd06, 0x40d29c, 0x40cd31, 0x40d18a, 0x40ccdb]
                    if (ugt(t, 6)) break;
                    switch (t) {
                      case 0: case 5:
                        if (edi.getKind() === 9) {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x32), name);
                        } else {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x33), name);
                        }
                        break;
                      case 1: case 3:
                        break;
                      case 2: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x35), name);
                        break;
                      }
                      case 4: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x36), name);
                        break;
                      }
                      case 6: {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x34), name);
                        break;
                      }
                    }
                    break;
                  }
                }
              } else {
                if (edi.getKind() === 0xb) {
                  eax = edi.getPosition();
                  this.cellToScreen(eax, labelX, labelY);
                  labelX.set((((labelX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                  labelY.set((((labelY.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                  // UNVERIFIED: original can overflow the 0x54-byte buffer [ebp-0xb8] here (X8).
                  sprintf(textBuf, 0x476d90, edi.getTypeName());
                  if (this.mapViewLeft >= labelX.get()) break L_tail;
                  if (((this.mapViewLeft + this.mapViewWidth) | 0) <= labelX.get()) break L_tail;
                  if (this.mapViewTop >= labelY.get()) break L_tail;
                  if (((this.mapViewTop + this.mapViewHeight) | 0) <= labelY.get()) break L_tail;
                  tail = 0x67;                                        // falls into 0x40d29c
                  break L_tail;
                }
                if (edi.isMobileObject() === 0) break L_tail;
                eax = edi.getPosition();
                this.cellToScreen(eax, labelX, labelY);
                labelX.set((((labelX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                labelY.set((((labelY.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                // UNVERIFIED: original can overflow the 0x54-byte buffer [ebp-0xb8] here (X8).
                sprintf(textBuf, 0x476d90, edi.getTypeName());
                if (this.mapViewLeft >= labelX.get()) break L_tail;
                if (((this.mapViewLeft + this.mapViewWidth) | 0) <= labelX.get()) break L_tail;
                if (this.mapViewTop >= labelY.get()) break L_tail;
                if (((this.mapViewTop + this.mapViewHeight) | 0) <= labelY.get()) break L_tail;
                const ebx = edi.getRelation();
                // jump table 0x476f04 = [0x40d2ca, 0x40ce4a, 0x40cf3d, 0x40d29c, 0x40d2ca]
                if (ugt(ebx, 4)) break L_tail;
                switch (ebx) {
                  case 0: case 4:
                    tail = 0x64;
                    break;
                  case 3:
                    tail = 0x67;
                    break;
                  case 1: {
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);
                    if (b !== 0 && b.isMobileObject() !== 0 && this.armedButtonIndex > -1) {
                      // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                      if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                      const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                      // jump table 0x476f18 = [0x40d2f8, 0x40d323, 0x40cea3, 0x40cef1, 0x40cecb, 0x40d2f8, 0x40d323]
                      if (!ugt(t, 6)) {
                        switch (t) {
                          case 0: case 5: {
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x37), name);
                            break;
                          }
                          case 1: case 6: {
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x38), name);
                            break;
                          }
                          case 2: {
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x39), name);
                            break;
                          }
                          case 3:
                            break;
                          case 4: {                                   // 0x40cecb (falls into 0x40cef1)
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3a), name);
                            break;
                          }
                        }
                      }
                    }
                    const owner = edi.getHostObject();
                    if (owner.isVisible() === 0) break L_tail;
                    tail = 0x65;
                    break;
                  }
                  case 2: {
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);
                    if (b !== 0 && b.isMobileObject() !== 0 && this.armedButtonIndex > -1) {
                      // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                      if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                      const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                      // jump table 0x476f34 = [0x40d34e, 0x40d379, 0x40cf96, 0x40cfe4, 0x40cfbe, 0x40d34e, 0x40d379]
                      if (!ugt(t, 6)) {
                        switch (t) {
                          case 0: case 5: {
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3b), name);
                            break;
                          }
                          case 1: case 6: {
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3c), name);
                            break;
                          }
                          case 2: {
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3d), name);
                            break;
                          }
                          case 3:
                            break;
                          case 4: {                                   // 0x40cfbe (falls into 0x40cfe4)
                            const name = edi.getTypeName();
                            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3e), name);
                            break;
                          }
                        }
                      }
                    }
                    const owner = edi.getHostObject();
                    if (owner.isVisible() === 0) break L_tail;
                    tail = 0x66;
                    break;
                  }
                }
              }
            }
            if (tail !== -1) {
              drawShadowedText(dc.get(), textBuf, labelX.get(), labelY.get(), 0x96, 3, tail);
            }
            break L_c7e5;
          }
          if (this.tooltipButtonIndex !== -1) break L_c7e5;
          edi = this.world.getLocalPlayer();
          let category = 5;
          // read through below
          let rectPtr = 0x476c04;
          // [ebp-0x58..-0x38]: float out-params of sub_414de0 / player vt+0xc0
          const factorOut0 = localRef(0), factorOut1 = localRef(0), favourOut1 = localRef(0), factorOut2 = localRef(0);
          const favourOut2 = localRef(0), factorOut3 = localRef(0), favourOut3 = localRef(0), factorOut4 = localRef(0);
          const favourOut4 = localRef(0);
          do {
            // HUD value rectangles, 16-byte records {left, top, right, bottom}
            // ending at 0x476c04 + 0x10*(var_bc-5) (read-only table 0x476bf8.., UIObjectsBig.md/_globals.md)
            if (ro_i32(rectPtr - 0xc) < cursor.field_0x0 &&
                ((ro_i32(rectPtr - 4) + 0x28) | 0) > cursor.field_0x0 &&
                ro_i32(rectPtr - 8) < cursor.field_0x4 &&
                ro_i32(rectPtr) > cursor.field_0x4) {
              const ebx = (category - 5) | 0;
              // jump table 0x476e78 = [0x40c3d0, 0x40c433, 0x40c512, 0x40c5f1, 0x40c6d0]
              if (!ugt(ebx, 4)) {
                // Per case: [world float out, player float out, string ids (first line, > 1.5, <= 1.5)]
                let sw;
                let st0;
                let lo, hi;
                let favour;
                switch (ebx) {
                  case 0: {
                    const p = this.world.getCategoryFactor(factorOut0, 0);
                    const d = toDouble(fromDouble(p.get()));
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3f), d);
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x22b, 0xf8, 1, 2);
                    break;
                  }
                  case 1: {
                    const p = this.world.getCategoryFactor(factorOut1, 1);
                    const d = toDouble(fromDouble(p.get()));
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x40), d);
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c467..0x40c489; 0x40c48e: add esp, 0x10
                    const q = edi.getFavourPoints(favourOut1, 1);
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                    st0 = crtFloor(lo, hi);
                    favour = toDouble(st0);
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));
                    if ((sw & 0x4100) === 0) {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x41), favour);
                    } else {
                      // same with string (5, 0x42)
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x42), favour);
                    }
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                    break;
                  }
                  case 2: {
                    const p = this.world.getCategoryFactor(factorOut2, 2);
                    const d = toDouble(fromDouble(p.get()));
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x43), d);
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c546..0x40c568; 0x40c56d: add esp, 0x10
                    const q = edi.getFavourPoints(favourOut2, 2);
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                    st0 = crtFloor(lo, hi);
                    favour = toDouble(st0);
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));
                    if ((sw & 0x4100) === 0) {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x44), favour);
                    } else {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x45), favour);
                    }
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                    break;
                  }
                  case 3: {
                    const p = this.world.getCategoryFactor(factorOut3, 3);
                    const d = toDouble(fromDouble(p.get()));
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x46), d);
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c625..0x40c647; 0x40c64c: add esp, 0x10
                    const q = edi.getFavourPoints(favourOut3, 3);
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                    st0 = crtFloor(lo, hi);
                    favour = toDouble(st0);
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));
                    if ((sw & 0x4100) === 0) {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x47), favour);
                    } else {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x48), favour);
                    }
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                    break;
                  }
                  case 4: {
                    const p = this.world.getCategoryFactor(factorOut4, 4);
                    const d = toDouble(fromDouble(p.get()));
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x49), d);
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c704..0x40c726; 0x40c72b: add esp, 0x10
                    const q = edi.getFavourPoints(favourOut4, 4);
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                    st0 = crtFloor(lo, hi);
                    favour = toDouble(st0);
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));
                    if ((sw & 0x4100) === 0) {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4a), favour);
                    } else {
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4b), favour);
                    }
                    drawShadowedText(dc.get(), textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                    break;
                  }
                }
              }
            }
            rectPtr = (rectPtr + 0x10) | 0;
            category = (category + 1) | 0;
          } while (ult(category, 0xa));
        }
        if (this.textEntryWidget !== 0) {
          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4c));
          eax = this.textEntryMode;
          if (eax === 0) {
            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4d));
          } else if (eax === 9) {
            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4e));
          } else if (eax === 0xb) {
            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4f));
          } else if (eax === 0xc) {
            sprintf(textBuf, G.data_4a0cc0.getString(5, 0x50));
          }
          drawShadowedText(dc.get(), textBuf, 5, (ro_i32(0x476bac) + -0x1e) | 0, 0x60, 3, 2);
        }
        backBuf.releaseDC(dc.get());
      }
      edi = ro_i32(0x476bf4);
      const iconRect = zeroInit({}, 'W32_RECT');   // [ebp-0xdc..-0xd0]
      iconRect.field_0x0 = 0;
      iconRect.field_0x4 = 0x2b;
      iconRect.field_0x8 = 0x10;
      iconRect.field_0xc = 0x3b;
      const iconLog = this.messageLog;
      if (this.messageLog.iterateMessages(msgCursor, 1) !== 0) {
        do {
          backBuf.bltFast(5, edi, this.buttonSurface, iconRect, 0x10);
          edi = (edi + 0x10) | 0;
        } while (iconLog.iterateMessages(msgCursor, 0) !== 0);
      }
      eax = this.textEntryWidget;
      if (eax !== 0) {
        // +0x93c is only ever 0 (0x40972e, and after delete at 0x40f4ea / 0x40f682 / 0x40f6e3 / 0x4099f1) or a CTextWidget built by
        // sub_4060a1 (vtable 0x476650) and stored at 0x40f318 / 0x410c0c / 0x410d3e / 0x410e6c, so vt+0x0 is
        // sub_406133. UNVERIFIED: on its early exits (0x406148 / 0x406155 je 0x40642a) eax is never written, so the
        // original returns 0x476650 (the vtable pointer loaded at 0x40c93c); sub_406133 returns undefined there and that is returned
        // instead. The sole caller (0x4102e8 in sub_410110) ignores eax.
        eax = eax.draw();
      }
      return eax;
    }

    // Original: sub_40dd60 at 0x40dd60
    // ABI: ecx = this; plain `ret` (0x40df1d). Returns eax = the new value of data_476f50 (0x40df07..0x40df12).
    // Renders the minimap into the off-screen surface (+0x8) once, blits it, then draws the live minimap
    // layer straight into the back buffer.
    /** Renders the minimap terrain once into +0x8, blits it, then plots live objects and the viewport. */
    drawMinimap() {
      const backBuf = G.data_477994.getBackBuffer();
      this.sprites.setClipRect(ro_i32(0x476ba8), ro_i32(0x476bac), ro_i32(0x476bb0), ro_i32(0x476bb4));
      // [ebp-0x10..-0x4]: RECT
      const rect = zeroInit({}, 'W32_RECT');
      rect.field_0x0 = 0;
      rect.field_0x4 = 0;
      rect.field_0x8 = 0xc8;
      rect.field_0xc = 0xc8;
      // [ebp-0x7c]: DDSURFACEDESC (0x6c bytes); +0x24 lpSurface = [ebp-0x58]. Members other than
      // dwSize/dwFlags are stack garbage until Lock fills them (UNVERIFIED: 0 here).
      const surfDesc = zeroInit({}, 'W32_DDSURFACEDESC');
      let mapSpan;
      if (this.isMinimapTerrainReady === 0) {
        surfDesc.field_0x0 = 0x6c;
        surfDesc.field_0x4 = 0;
        const minimapSurf = this.minimapSurface;
        if (minimapSurf.lock(rect, surfDesc, 0x21, 0) === 0) {
          mapSpan = int16(this.world.getMapWidth());
          mapSpan = (mapSpan + int16(this.world.getMapHeight())) | 0;
          const rectW = rect.field_0x8;
          if (mapSpan > rectW || mapSpan > rect.field_0xc) {
            const value = (mapSpan - (mapSpan >> 31)) >> 1;
            if (!(value > rectW) && !(value > rect.field_0xc)) {
              this.renderMinimapTerrainHalfScale(surfDesc, rect);
            }
          } else {
            this.renderMinimapTerrain(surfDesc, rect);
          }
          const s8b = this.minimapSurface;
          s8b.unlock(surfDesc.field_0x24);
          this.isMinimapTerrainReady = 1;
        }
      }
      backBuf.bltFast(ro_i32(0x476ba8), ro_i32(0x476bac), this.minimapSurface, rect, 0x11);
      rect.field_0x0 = ro_i32(0x476ba8);
      rect.field_0x4 = ro_i32(0x476bac);
      rect.field_0x8 = ro_i32(0x476bb0);
      rect.field_0xc = ro_i32(0x476bb4);
      surfDesc.field_0x0 = 0x6c;
      surfDesc.field_0x4 = 0;
      if (backBuf.lock(rect, surfDesc, 0x21, 0) === 0) {
        mapSpan = int16(this.world.getMapWidth());
        mapSpan = (mapSpan + int16(this.world.getMapHeight())) | 0;
        const rectW = (rect.field_0x8 - rect.field_0x0) | 0;
        if (rectW < mapSpan || ((rect.field_0xc - rect.field_0x4) | 0) < mapSpan) {
          const value = (mapSpan - (mapSpan >> 31)) >> 1;
          if (!(value > rectW) && !(value > ((rect.field_0xc - rect.field_0x4) | 0))) {
            this.plotMinimapObjectsHalfScale(surfDesc, rect);
          }
        } else {
          this.plotMinimapObjects(surfDesc, rect);
        }
        backBuf.unlock(surfDesc.field_0x24);
      }
      const value = (1 - G.data_476f50) | 0;
      G.data_476f50 = value;
      return value;
    }

    // Original: sub_40df43 at 0x40df43
    // thiscall (this = CGameScreen, s0 = DDSURFACEDESC, s1 = RECT), ret 8 (0x40e30d).
    // Called from sub_40dd60 0x40de24. Draws the map cells (two cells per pixel, diamond layout) into s0.
    /** Draws map cells into the locked minimap surface at half scale (two cells per pixel). */
    renderMinimapTerrainHalfScale(surfaceDesc: any, rect: any) {
      const w = int16(this.world.getMapWidth());
      const h = int16(this.world.getMapHeight());
      const mapSpan = ((w + h) / 2) | 0;               // [ebp-0x50]
      const originX = (((rect.field_0x8 - mapSpan) | 0) / 2) | 0;  // (rc.right - [ebp-0x50]) / 2
      const originY = (((rect.field_0xc - mapSpan) | 0) / 2) | 0; // (rc.bottom - [ebp-0x50]) / 2
      let row = 0;
      if (!(mapSpan > 0)) {
        return originY;                                      // last value in eax
      }
      const colBase = (originX + originX) | 0;                       // [ebp-0x20]
      const halfSpan = (mapSpan / 2) | 0;                      // [ebp-0x50] / 2 (cdq; sub; sar)
      let row2 = ((row & 0xffff) * 2) & 0xffff;         // word [ebp-0xc]
      let stepLimit = 0;
      do {
        let pixelOffset = (Math.imul((row + originY) | 0, surfaceDesc.field_0x10) + colBase) | 0;
        if (((int16(this.world.getMapHeight()) / 2) | 0) > row) {
          pixelOffset = (pixelOffset + (((halfSpan - row) | 0) * 2)) | 0; // add [ebp-0x60], ([ebp-0x10] - [ebp-0x5c]) * 2
          let cellX = 0;
          let cellY = row2;
          let step = -1;
          if (!(stepLimit < -1)) {
            do {
              let obj;
              let kind;
              if (this.world.isCellInMapBounds(pack16(cellX, cellY)) !== 0) {
                // CWorld object lookup
                obj = this.world.getObjectById(this.world.getCellObjectId(pack16(cellX, cellY)));
                kind = obj.getKind();
              } else {
                obj = 0;
                kind = 2;
              }
              const nextX = (cellX + 1) & 0xffff;         // word [ebp-0x48]
              const nextY = cellY;
              if (this.world.isCellInMapBounds(pack16(nextX, nextY)) !== 0) {
                const nextObj = this.world.getObjectById(this.world.getCellObjectId(pack16(nextX, nextY)));
                if (!obj) {
                  obj = nextObj;
                }
                if (nextObj.getKind() !== 2 && kind !== 0xb) {
                  kind = nextObj.getKind();
                  obj = nextObj;
                }
              }
              if (obj) {
                if (kind === 2) {
                  // [ebp-0x58] % 2 (cdq/xor/and/add)
                  if (obj.isVisible() !== 0 || (step % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[5]); // word [[ebp-0x60]] = word [this+0x8f2]
                  } else {
                    wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dc8); // word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                } else if (kind === 0xb) {
                  wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[4]); // word [[ebp-0x60]] = word [this+0x8f0]
                } else {
                  // [ebp-0x58] % 2
                  if (obj.isVisible() !== 0 || (step % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[1]); // word [[ebp-0x60]] = word [this+0x8ea]
                  } else {
                    wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dc8); // word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                }
              }
              cellX = (cellX + 1) & 0xffff;
              cellY = (cellY - 1) & 0xffff;
              pixelOffset = (pixelOffset + 2) | 0;
              step = (step + 1) | 0;
            } while (!(stepLimit < step));
          }
        } else {
          // /2
          const halfHMinus1 = (((int16(this.world.getMapHeight()) / 2) | 0) - 1) | 0;
          pixelOffset = (pixelOffset + (((row - halfHMinus1) | 0) * 2)) | 0;
          // only the low 16 bits are kept
          let cellX = (row2 - ((this.world.getMapHeight() + 0xffff) | 0)) & 0xffff;
          let cellY = (this.world.getMapWidth() + 0xffff) & 0xffff;
          let step = 0;
          const rowLen = (((mapSpan - row) | 0) * 2) | 0;
          if (rowLen > 0) {
            do {
              let obj;
              let kind;
              if (this.world.isCellInMapBounds(pack16(cellX, cellY)) !== 0) {
                obj = this.world.getObjectById(this.world.getCellObjectId(pack16(cellX, cellY)));
                kind = obj.getKind();
              } else {
                obj = 0;
                kind = 2;
              }
              const nextX = (cellX + 1) & 0xffff;
              const nextY = cellY;
              if (this.world.isCellInMapBounds(pack16(nextX, nextY)) !== 0) {
                const nextObj = this.world.getObjectById(this.world.getCellObjectId(pack16(nextX, nextY)));
                if (!obj) {
                  obj = nextObj;
                }
                if (nextObj.getKind() !== 2 && kind !== 0xb) {
                  kind = nextObj.getKind();
                  obj = nextObj;
                }
              }
              if (obj) {
                if (kind === 2) {
                  // [ebp-0x58] % 2
                  if (obj.isVisible() !== 0 || (step % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[5]); // word [[ebp-0x60]] = word [this+0x8f2]
                  } else {
                    wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dc8); // word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                } else if (kind === 0xb) {
                  wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[4]); // word [[ebp-0x60]] = word [this+0x8f0]
                } else {
                  // [ebp-0x58] % 2
                  if (obj.isVisible() !== 0 || (step % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[1]); // word [[ebp-0x60]] = word [this+0x8ea]
                  } else {
                    wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dc8); // word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                }
              }
              cellX = (cellX + 1) & 0xffff;
              cellY = (cellY - 1) & 0xffff;
              pixelOffset = (pixelOffset + 2) | 0;
              step = (step + 1) | 0;
            } while (rowLen > step);
          }
        }
        row2 = (row2 + 2) & 0xffff;
        stepLimit = (stepLimit + 2) | 0;
        row = (row + 1) | 0;
      } while (row < mapSpan);
      return row;                                        // loaded at 0x40e2fb
    }

    // Original: sub_40e378 at 0x40e378
    // thiscall (this = CGameScreen, s0 = DDSURFACEDESC, s1 = RECT), ret 8 (0x40e615).
    // Called from sub_40dd60 0x40df28. Draws the map with one cell per two horizontal pixels (dword stores as two words).
    /** Draws map cells into the locked minimap surface at full scale (map fits the rect). */
    renderMinimapTerrain(surfaceDesc: any, rect: any) {
      const w = int16(this.world.getMapWidth());
      const h = int16(this.world.getMapHeight());
      const mapSpan = w + h;                           // [ebp-0x44]
      let ebx: any = (((rect.field_0x8 - mapSpan) | 0) / 2) | 0;    // (rc.right - [ebp-0x44]) / 2
      const originY = (((rect.field_0xc - mapSpan) | 0) / 2) | 0; // (rc.bottom - [ebp-0x44]) / 2
      let row = 0;
      if (!(mapSpan > 0)) {
        return 0;                                           // xor eax, eax at 0x40e3cb
      }
      const colBase = (ebx + ebx) | 0;                       // [ebp-0x18]
      const halfSpan = (mapSpan / 2) | 0;                       // [ebp-0x44] / 2 (cdq; sub; sar)
      do {
        let pixelOffset = (Math.imul((row + originY) | 0, surfaceDesc.field_0x10) + colBase) | 0;
        if (int16(this.world.getMapHeight()) > row) {
          pixelOffset = (pixelOffset + (((halfSpan - row) | 0) * 2)) | 0;
          let cellX = 0;
          let cellY = row & 0xffff;
          let step = 0;
          do {
            // CWorld object lookup
            ebx = this.world.getObjectById(this.world.getCellObjectId(pack16(cellX, cellY)));
            const kind = ebx.getKind();
            if (kind === 2) {
              wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[5]);
              if (ebx.isVisible() !== 0) {
                wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, this.colorTable[5]);
              } else {
                wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, G.data_4e4dc8);
              }
            } else if (kind === 0xb) {
              wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[4]);
              wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, this.colorTable[4]);
            } else {
              wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[1]);
              if (ebx.isVisible() !== 0) {
                wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, this.colorTable[1]);
              } else {
                wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, G.data_4e4dc8);
              }
            }
            cellX = (cellX + 1) & 0xffff;
            cellY = (cellY - 1) & 0xffff;
            pixelOffset = (pixelOffset + 4) | 0;
            step = (step + 1) | 0;
          } while (!(step > row));
        } else {
          const hMinus2 = int16(this.world.getMapHeight()) + -2;
          pixelOffset = (pixelOffset + (((row - hMinus2) | 0) * 2)) | 0;
          // only the low 16 bits are kept
          let cellX = (row - ((this.world.getMapHeight() + 0xffff) | 0)) & 0xffff;
          let cellY = (this.world.getMapWidth() + 0xffff) & 0xffff;
          let step = 0;
          const rowLen = (mapSpan - ((row + 1) | 0)) | 0;
          if (rowLen > step) {
            do {
              ebx = this.world.getObjectById(this.world.getCellObjectId(pack16(cellX, cellY)));
              const kind = ebx.getKind();
              if (kind === 2) {
                wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[5]);
                if (ebx.isVisible() !== 0) {
                  wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, this.colorTable[5]);
                } else {
                  wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, G.data_4e4dc8);
                }
              } else if (kind === 0xb) {
                wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[4]);
                wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, this.colorTable[4]);
              } else {
                wr16(surfaceDesc.field_0x24, pixelOffset, this.colorTable[1]);
                if (ebx.isVisible() !== 0) {
                  wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, this.colorTable[1]);
                } else {
                  wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, G.data_4e4dc8);
                }
              }
              cellX = (cellX + 1) & 0xffff;
              cellY = (cellY - 1) & 0xffff;
              pixelOffset = (pixelOffset + 4) | 0;
              step = (step + 1) | 0;
            } while (rowLen > step);
          }
        }
        row = (row + 1) | 0;
      } while (row < mapSpan);
      return row;                                        // loaded at 0x40e603
    }

    // Original: sub_40e665 at 0x40e665
    // thiscall (this = CGameScreen, s0 = DDSURFACEDESC, s1 = RECT), ret 8 (0x40e7f3).
    // Called from sub_40dd60 0x40def6. Plots the objects of CWorld lists 0 and 1 as pixels, then turns s1
    // into the viewport rectangle (scroll / divisors 0x476b08, 0x476b0c) and draws its outline with colour 0x4e4dca.
    /** Plots world list 0/1 objects at half scale and draws the viewport frame into the minimap. */
    plotMinimapObjectsHalfScale(surfaceDesc: any, rect: any) {
      const w = int16(this.world.getMapWidth());
      const h = int16(this.world.getMapHeight());
      const mapSpan = ((w + h) / 2) | 0;               // [ebp-0x74]
      const originX = (((((rect.field_0x8 - rect.field_0x0) | 0) - mapSpan) | 0) / 2) | 0;
      const originY = (((((rect.field_0xc - rect.field_0x4) | 0) - mapSpan) | 0) / 2) | 0;
      let objList = this.world.getCategoryList(0);
      // consumes the slots pushed at 0x40e6c6/0x40e6c8
      // (stack-sharing, _abi.md §8 "unproven" entry 0x40e704); mov esi, eax
      let building = objList.seek(4, 0);
      if (building !== 0) {
        const colBase = (originX + originX) | 0;
        const halfSpan = (mapSpan / 2) | 0;                    // [ebp-0x74] / 2 (cdq; sub; sar)
        do {
          const pos = building.getPosition();
          let pixelOffset = (highInt16(pos) / 2) | 0;
          let xTerm = (int16(pos) / 2) | 0;
          const halfY = pixelOffset;
          pixelOffset = (((pixelOffset + xTerm) | 0) + originY) | 0;
          pixelOffset = (Math.imul(pixelOffset, surfaceDesc.field_0x10) + colBase) | 0; // imul edi, lPitch
          // add edi, lpSurface (kept as the byte offset into s0.field_0x24)
          const skew = (halfSpan - halfY) | 0;
          xTerm = (((xTerm + skew) | 0) * 2) | 0;
          pixelOffset = (pixelOffset + xTerm) | 0;
          const ebx = building.getRelation();
          let color;
          let store = 1;
          if ((ebx >>> 0) > 4) {
            store = 0;
          } else {
            // jump table (reko Capone_CRT_XIA_0000.asm 0x476f54):
            switch (ebx) {
              case 1:
                if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                  color = this.colorTable[7];
                } else {
                  color = this.colorTable[2];
                }
                break;
              case 2:
                if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                  color = this.colorTable[7];
                } else {
                  color = this.colorTable[8];
                }
                break;
              case 3:
                if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                  color = this.colorTable[7];
                } else {
                  color = this.colorTable[4];
                }
                break;
              default:                                      // cases 0 and 4: 0x40eb03
                if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                  color = this.colorTable[7];
                } else {
                  color = this.colorTable[3];
                }
                break;
            }
          }
          if (store) {
            wr16(surfaceDesc.field_0x24, pixelOffset, color);
          }
          building = objList.seek(5, 0);
        } while (building !== 0);
      }
      objList = this.world.getCategoryList(1);
      // consumes the slots pushed at 0x40e6e9/0x40e6eb
      // (stack-sharing, _abi.md §8 "unproven" entry 0x40e704); mov ebx, eax
      let ebx = objList.seek(4, 0);
      if (ebx !== 0) {
        const unitColBase = (originX + originX) | 0;
        const unitHalfSpan = (mapSpan / 2) | 0;                    // [ebp-0x74] / 2 (cdq; sub; sar)
        do {
          const pos = ebx.getPosition();
          let pixelOffset = (highInt16(pos) / 2) | 0;
          let xTerm = (int16(pos) / 2) | 0;
          const unitHalfY = pixelOffset;
          pixelOffset = (((pixelOffset + xTerm) | 0) + originY) | 0;
          pixelOffset = (Math.imul(pixelOffset, surfaceDesc.field_0x10) + unitColBase) | 0; // imul edi, lPitch
          // add edi, lpSurface (kept as the byte offset into s0.field_0x24)
          const skew = (unitHalfSpan - unitHalfY) | 0;
          xTerm = (((xTerm + skew) | 0) * 2) | 0;
          pixelOffset = (pixelOffset + xTerm) | 0;
          let color;
          let store = 1;
          // Labels of the colour selection: 'a28' = 0x40ea28, 'a20' = 0x40ea20, 'bbf' = 0x40ebbf.
          let lbl;
          if (ebx.isVisible() !== 0) {
            const owner = ebx.getOwner();
            if (owner === this.world.getLocalPlayer()) {
              lbl = 'a28';
            } else if (ebx.getOwner() === 0) {
              if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                lbl = 'bbf';
              } else {
                lbl = 'a20';
              }
            } else {
              if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                lbl = 'bbf';
              } else {
                const otherOwner = ebx.getOwner();
                // local player, no stack params
                // mov ecx, eax; call [vt+0xe0] — consumes the slot pushed at 0x40eb73 (stack-sharing, _abi.md §8
                // "unproven" entry 0x40eb7f; player slot +0xe0 = sub_4311c3(ecx, s0))
                const player = this.world.getLocalPlayer();
                if (player.getRelation(otherOwner) === 2) {
                  color = this.colorTable[8];
                } else {
                  color = this.colorTable[2];
                }
                lbl = 'store';
              }
            }
          } else if (ebx.getKind() !== 0xc) {
            store = 0;
            lbl = 'none';
          } else {
            if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
              lbl = 'bbf';
            } else {
              lbl = 'a20';
            }
          }
          if (lbl === 'a28') {
            if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
              lbl = 'bbf';
            } else {
              if (ebx.getUnitType() === 7) {
                color = this.colorTable[9];
              } else {
                color = this.colorTable[3];
              }
              lbl = 'store';
            }
          }
          if (lbl === 'a20') {
            color = this.colorTable[6];
          } else if (lbl === 'bbf') {
            color = this.colorTable[7];
          }
          if (store) {
            wr16(surfaceDesc.field_0x24, pixelOffset, color);
          }
          ebx = objList.seek(5, 0);
        } while (ebx !== 0);
      }
      // rc.left = this->+0x8ac / [0x476b08] (idiv, signed) + [ebp-0x7c]
      rect.field_0x0 = (idiv32(this.scrollX, ro_i32(0x476b08), 0x40e71a) + originX) | 0;
      // rc.top = this->+0x8b0 / [0x476b0c] (idiv) + [ebp-0x78]
      rect.field_0x4 = (idiv32(this.scrollY, ro_i32(0x476b0c), 0x40e732) + originY) | 0;
      // rc.right = this->+0x908 / [0x476b08] (idiv) + rc.left
      rect.field_0x8 = (idiv32(this.mapViewWidth, ro_i32(0x476b08), 0x40e74a) + rect.field_0x0) | 0;
      // rc.bottom = this->+0x90c / [0x476b0c] (idiv) + rc.top
      rect.field_0xc = (idiv32(this.mapViewHeight, ro_i32(0x476b0c), 0x40e762) + rect.field_0x4) | 0;
      if (rect.field_0x4 < 0) {
        rect.field_0x4 = 0;
      }
      let pixelOffset = (Math.imul(rect.field_0x4, surfaceDesc.field_0x10) + ((rect.field_0x0 * 2) | 0)) | 0;
      let rightEdge = (rect.field_0x8 + 2) | 0;
      let i = rect.field_0x0;
      if (rightEdge > i) {
        do {
          wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dca);
          pixelOffset = (pixelOffset + 2) | 0;
          i = (i + 1) | 0;
          rightEdge = (rect.field_0x8 + 2) | 0;
        } while (rightEdge > i);
      }
      i = (rect.field_0x4 + 1) | 0;
      if (i < rect.field_0xc) {                           // cmp esi, rc.bottom
        do {
          pixelOffset = (Math.imul(surfaceDesc.field_0x10, i) + ((rect.field_0x0 * 2) | 0)) | 0;
          wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dca);
          wr16(surfaceDesc.field_0x24, (((pixelOffset + ((((rect.field_0x8 - rect.field_0x0) | 0) * 2) | 0)) | 0) + 2) | 0, G.data_4e4dca);
          i = (i + 1) | 0;
        } while (rect.field_0xc > i);
      }
      pixelOffset = (Math.imul(rect.field_0xc, surfaceDesc.field_0x10) + ((rect.field_0x0 * 2) | 0)) | 0;
      rightEdge = (rect.field_0x8 + 2) | 0;
      i = rect.field_0x0;
      if (!(rightEdge > i)) {
        return surfaceDesc;                                          // mov eax, [ebp+8] at 0x40e7b3; the caller ignores it
      }
      do {
        wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dca);
        pixelOffset = (pixelOffset + 2) | 0;
        i = (i + 1) | 0;
        rightEdge = (rect.field_0x8 + 2) | 0;
      } while (rightEdge > i);
      return fieldPtr(rect, 8);                             // the caller ignores it
    }

    // Original: sub_40ebd0 at 0x40ebd0
    // thiscall (this, s0 = DDSURFACEDESC* of the locked minimap surface, s1 = RECT*), ret 8 (0x40ed5f).
    // Plots two pixels per object of list 0 and list 1 of the world into the locked surface, then computes the
    // viewport rectangle into *s1 and draws its frame with colour data_4e4dca.
    /** Plots world list 0/1 objects at full scale and draws the viewport frame into the minimap. */
    plotMinimapObjects(surfaceDesc: any, rect: any) {
        // var_c = &this->+0x8b4
        const t0 = int16(this.world.getMapWidth());
        const t1 = int16(this.world.getMapHeight());
        const mapSpan = t0 + t1;
        const originX = (((rect.field_0x8 - rect.field_0x0 - mapSpan) | 0) / 2) | 0;
        const originY = (((rect.field_0xc - rect.field_0x4 - mapSpan) | 0) / 2) | 0;
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [eax] (§7a stack-sharing).
        let objList = this.world.getCategoryList(0);
        let building = objList.seek(4, 0);
        if (building !== 0) {
            // loop invariants
            const colBase = (originX + originX) | 0;
            // var_64 = &s0->lPitch (+0x10), var_60 = &s0->lpSurface (+0x24): re-read below at each use
            const halfSpan = ((mapSpan) / 2) | 0;
            // var_58 = &this->+0x8f0, var_54 = +0x8f8, var_50 = +0x8ec, var_4c = +0x8f6, var_48 = +0x8ee
            do {
                // two words: x at -0x70, y at -0x6e
                const pos = building.getPosition();
                const cellX = int16(pos);
                const cellY = highInt16(pos);
                const pixelOffset = (Math.imul((cellX + originY + cellY) | 0, surfaceDesc.field_0x10) + colBase
                    + (((halfSpan - cellY + cellX) | 0) * 2)) | 0;  // byte offset into lpSurface
                const ebx = building.getRelation();
                if (!((ebx >>> 0) > 4)) {
                    let color;
                    // table (image bytes 0x476f68..0x476f7b):
                    //   0 -> 0x40f05f, 1 -> 0x40ee0c, 2 -> 0x40ee2f, 3 -> 0x40ee52, 4 -> 0x40f05f
                    switch (ebx) {
                    case 0:
                    case 4:
                        if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];
                        } else {
                            color = this.colorTable[3];
                        }
                        break;
                    case 1:
                        if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];           // 0x40f076..0x40f079 (+0x8f6)
                        } else {
                            color = this.colorTable[2];
                        }
                        break;
                    case 2:
                        // same test
                        if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];           // 0x40f076..0x40f079 (+0x8f6)
                        } else {
                            color = this.colorTable[8];
                        }
                        break;
                    case 3:
                        // same test
                        if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];           // 0x40f076..0x40f079 (+0x8f6)
                        } else {
                            color = this.colorTable[4];
                        }
                        break;
                    }
                    wr16(surfaceDesc.field_0x24, pixelOffset, color);
                    wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, color);
                }
                building = objList.seek(5, 0);
            } while (building !== 0);
        }
        objList = this.world.getCategoryList(1);
        let ebx = objList.seek(4, 0);
        if (ebx !== 0) {
            // loop invariants
            const unitColBase = (originX + originX) | 0;
            const unitHalfSpan = ((mapSpan) / 2) | 0;
            // edi2 = &this->+0x8b4 (0x40eeb9); var_34 = +0x8f8, var_30 = +0x8ec, var_2c = +0x8f4, var_28 = +0x8fa,
            // var_24 = +0x8ee, var_20 = +0x8f6
            do {
                const pos = ebx.getPosition();
                const unitCellX = int16(pos);
                const cellY = highInt16(pos);
                const pixelOffset = (Math.imul((unitCellX + originY + cellY) | 0, surfaceDesc.field_0x10) + unitColBase
                    + (((unitHalfSpan - cellY + unitCellX) | 0) * 2)) | 0;  // byte offset into lpSurface
                let color;
                let store = 0;                                  // 1 = reach the store at 0x40efb8
                if (ebx.isVisible() !== 0) {
                    const e78 = ebx.getOwner();
                    if (e78 === this.world.getLocalPlayer()) {
                        if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];
                        } else if ((ebx.getUnitType() | 0) === 7) {
                            color = this.colorTable[9];
                        } else {
                            color = this.colorTable[3];
                        }
                        store = 1;
                    } else if (ebx.getOwner() === 0) {
                        if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];           // 0x40f11b..0x40f11e (+0x8f6)
                        } else {
                            color = this.colorTable[6];
                        }
                        store = 1;
                    } else {
                        if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                            color = this.colorTable[7];           // 0x40f11b..0x40f11e (+0x8f6)
                        } else {
                            // push eax. 0x40f0d0..0x40f0d2: ecx = [edi2]
                            // (no stack args): the pushed eax is the stack arg of [vt+0xe0] (§7a stack-sharing, 0x40f0cf).
                            const e78b = ebx.getOwner();
                            const pl = this.world.getLocalPlayer();
                            if ((pl.getRelation(e78b) | 0) === 2) {
                                color = this.colorTable[8];
                            } else {
                                color = this.colorTable[2];
                            }
                        }
                        store = 1;
                    }
                } else if ((ebx.getKind() | 0) === 0xc) {
                    if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                        color = this.colorTable[7];               // 0x40f11b..0x40f11e (+0x8f6)
                    } else {
                        color = this.colorTable[6];               // 0x40ef78..0x40ef7b (+0x8f4)
                    }
                    store = 1;
                }
                if (store) {
                    wr16(surfaceDesc.field_0x24, pixelOffset, color);
                    wr16(surfaceDesc.field_0x24, (pixelOffset + 2) | 0, color);
                }
                ebx = objList.seek(5, 0);
            } while (ebx !== 0);
        }
        // s1->left = var_7c + 2 * (this->+0x8ac / data_476b08)  (cdq; idiv: signed)
        rect.field_0x0 = (originX + 2 * idiv32(this.scrollX, ro_i32(0x476b08), 0x40ec80)) | 0;
        // s1->top = this->+0x8b0 / data_476b14 + var_78
        rect.field_0x4 = (idiv32(this.scrollY, ro_i32(0x476b14), 0x40ec9b) + originY) | 0;
        // s1->right = s1->left + 2 * (this->+0x908 / data_476b08)
        rect.field_0x8 = (rect.field_0x0 + 2 * idiv32(this.mapViewWidth, ro_i32(0x476b08), 0x40ecb3)) | 0;
        // s1->bottom = this->+0x90c / data_476b14 + s1->top
        rect.field_0xc = (idiv32(this.mapViewHeight, ro_i32(0x476b14), 0x40ecce) + rect.field_0x4) | 0;
        if (rect.field_0x4 < 0) {
            rect.field_0x4 = 0;
        }
        let pixelOffset = (Math.imul(rect.field_0x4, surfaceDesc.field_0x10) + 2 * rect.field_0x0) | 0;
        let edi2 = rect.field_0x0;
        if (((rect.field_0x8 + 2) | 0) > edi2) {
            do {
                wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dca);
                pixelOffset = (pixelOffset + 2) | 0;
                edi2 = (edi2 + 1) | 0;
            } while (((rect.field_0x8 + 2) | 0) > edi2);
        }
        edi2 = (rect.field_0x4 + 1) | 0;
        if (edi2 < rect.field_0xc) {
            do {
                pixelOffset = (Math.imul(surfaceDesc.field_0x10, edi2) + 2 * rect.field_0x0) | 0;
                wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dca);
                const rectWidth = (rect.field_0x8 - rect.field_0x0) | 0;
                wr16(surfaceDesc.field_0x24, (pixelOffset + 2 * rectWidth + 2) | 0, G.data_4e4dca);
                edi2 = (edi2 + 1) | 0;
            } while (rect.field_0xc > edi2);
        }
        pixelOffset = (Math.imul(rect.field_0xc, surfaceDesc.field_0x10) + 2 * rect.field_0x0) | 0;
        edi2 = rect.field_0x0;
        if (!(((rect.field_0x8 + 2) | 0) <= edi2)) {
            do {
                wr16(surfaceDesc.field_0x24, pixelOffset, G.data_4e4dca);
                pixelOffset = (pixelOffset + 2) | 0;
                edi2 = (edi2 + 1) | 0;
            } while (((rect.field_0x8 + 2) | 0) > edi2);
            return fieldPtr(rect, 8);
        }
        return surfaceDesc;
    }

    // Original: sub_40f290 at 0x40f290
    // thiscall (this), plain ret (0x40f2b6). Releases the SyncWin surface (+0x10) and clears +0xa3c.
    /** Releases the SyncWin surface +0x10 and clears +0xa3c. */
    releaseSyncWindow() {
        let surface = this.syncSurface;
        if (surface !== 0) {
            surface = surface.release();
            this.syncSurface = 0;
        }
        this.isSyncWindowShown = 0;
        return surface;
    }

    // Original: sub_40f701 at 0x40f701
    // thiscall (this, s0 = screen x, s1 = screen y, s2 = flag), ret 0xc (0x40f9b8). Returns the map object under
    // the screen point (s2 == 0 also considers the objects contained in the cells), or 0.
    // var_18 is the 4-byte stack slot [ebp-0x18] holding a packed cell coordinate (word x at -0x18, word y at
    // -0x16): it is passed by address to sub_414a94, which writes both words, and pushed as one dword to
    // sub_43ab00 / sub_43bfb0 / sub_414a30. It is a localRef holding the packed int32.
    /** Returns the map object under the screen point (contents too when skipContents is 0), or 0. */
    findObjectAtScreen(screenX: number, screenY: number, skipContents: number) {
        let cellObj = 0;
        let candidate = 0;
        let step = 0;
        // [ebp-0x18] is uninitialised in the original, but nothing reads it before sub_414a94 overwrites both words
        // unconditionally (0x414acd: mov word [esi+0x2], ax; 0x414b07: mov word [esi], ax), so the 0 here is never observed.
        const cell = localRef(0);
        const worldY = (screenY - this.mapViewTop + this.scrollY) | 0;
        const worldX = (screenX - this.mapViewLeft + this.scrollX) | 0;
        this.screenToCell(worldX, worldY, cell);
        if (int16(cell.get()) < 0) {
            return cellObj;
        }
        if (highInt16(cell.get()) < 0) {
            return cellObj;
        }
        if (int16(this.world.getMapWidth()) <= int16(cell.get())) {
            return cellObj;
        }
        if (int16(this.world.getMapHeight()) <= highInt16(cell.get())) {
            return cellObj;
        }
        let obj = this.world.getObjectById(this.world.getCellObjectId(cell.get()));
        if ((obj.getKind() | 0) === 9 && (obj.getRelation() | 0) !== 5) {
            candidate = obj;
        }
        if (obj.getKind() === 0 && (obj.getRelation() | 0) !== 5) {
            candidate = obj;
        }
        cellObj = obj;
        if (skipContents === 0) {
            // mov esi, eax. Slot +0x88 takes no stack
            // args (_abi.json: (ecx)); 4 and 0 are the stack args of the list call [edx] (§7a stack-sharing, 0x40f7f1/0x40f7f3).
            const occupants = obj.getOccupantList();
            obj = occupants.seek(4, 0);
            while (obj !== 0) {
                if ((obj.getRelation() | 0) !== 5) {
                    if ((obj.getKind() | 0) === 5) {
                        if ((obj.getUnitType() | 0) !== 7) {
                            return obj;
                        }
                        candidate = obj;
                    }
                }
                obj = occupants.seek(5, 0);
            }
        }
        // [ebp-0x24]/[ebp-0x20] are uninitialised in the original, but sub_414a30 writes both unconditionally before any
        // read (0x414a72: mov [ecx], eax via [ebp+0xc]; 0x414a8c: via [ebp+0x10]), so the 0 here is never observed.
        const cellScreenX = localRef(0);
        const cellScreenY = localRef(0);
        this.cellToScreen(cell.get(), cellScreenX, cellScreenY);
        const yOffset = (cellScreenY.get() - worldY) | 0;
        let stepX;
        if (worldX >= cellScreenX.get()) {
            stepX = 1;
        } else {
            stepX = 0;
        }
        // var_4 = &this->+0x8b4
        let edi2;                                               // edi in the loop (0x40f949)
        do {
            // inc word [ebp-0x18] / 0x40f898: inc word [ebp-0x16]
            if (stepX !== 0) {
                cell.set(setLo16(cell.get(), int16(cell.get()) + 1));
            } else {
                cell.set(setHi16(cell.get(), highInt16(cell.get()) + 1));
            }
            stepX = (1 - stepX) | 0;
            if (this.world.isCellInMapBounds(cell.get()) !== 0) {
                obj = this.world.getObjectById(this.world.getCellObjectId(cell.get()));
                this.cellToScreen(cell.get(), cellScreenX, cellScreenY);
                if ((obj.getPickHeight() | 0) > ((Math.imul(step, ro_i32(0x476b14)) + yOffset) | 0)) {
                    if ((obj.getKind() | 0) === 9 && (obj.getRelation() | 0) !== 5 && candidate === 0) {
                        candidate = obj;
                    }
                    if (obj.getKind() === 0 && (obj.getRelation() | 0) !== 5 && candidate === 0) {
                        candidate = obj;
                    }
                }
                edi2 = obj;
                if (skipContents === 0) {
                    // mov esi, eax (4 and 0 are the
                    // stack args of the list call [edx], §7a stack-sharing, 0x40f951/0x40f953)
                    const occupants = obj.getOccupantList();
                    obj = occupants.seek(4, 0);
                    while (obj !== 0) {
                        if ((obj.getPickHeight() | 0) > ((Math.imul(step, ro_i32(0x476b14)) + yOffset) | 0)
                            && (obj.getRelation() | 0) !== 5
                            && edi2.isVisible() !== 0) {
                            if ((obj.getKind() | 0) !== 5) {
                                return obj;
                            }
                            if ((obj.getUnitType() | 0) !== 7) {
                                return obj;
                            }
                            candidate = obj;
                        }
                        obj = occupants.seek(5, 0);
                    }
                }
            }
            step = (step + 1) | 0;
        } while ((step >>> 0) < 5);
        if (candidate !== 0) {
            return candidate;
        }
        return cellObj;
    }

    // Original: sub_40fa16 at 0x40fa16
    // thiscall (this), plain ret. Game-screen loader: loads GameBack/GameButt/Blood/Menu surfaces, clears the +0x8
    // surface, loads Chicago.tile and builds the colour table +0x8e8 and data_4e4dca/data_4e4dc8. Returns 1, or 0.
    /** Loads HUD bitmaps and Chicago.tile, clears the minimap surface, builds colours; returns 1/0. */
    loadScreenResources() {
        const primarySurf = G.data_477994.getPrimarySurface();
        // Four CDib locals at [ebp-0xb0], [ebp-0xa8], [ebp-0xa0], [ebp-0x98] (8 bytes each)
        const dib0 = new CDib();                    // stack-local struct
        dib0.initDib();
        const dib1 = new CDib();
        dib1.initDib();
        const dib2 = new CDib();
        dib2.initDib();
        const dib3 = new CDib();
        dib3.initDib();
        const ddraw = G.data_477994.getDirectDraw();
        const eax0 = this.palette;
        if (eax0 !== 0) {
            primarySurf.setPalette(eax0);
            this.colorTable[0] = 0xfe0a;
            this.colorTable[1] = 0x30c0;
            this.colorTable[2] = 0xf000;
            this.colorTable[3] = 0x3fc0;
            this.colorTable[4] = 0xff;
            this.colorTable[5] = 0x2080;
            this.colorTable[6] = 0x40bf;
            this.colorTable[7] = 0;
            this.colorTable[8] = 0x2fc0;
            this.colorTable[9] = 0x2000;
        }
        let loadedSurf = ddLoadBitmap(ddraw, 0x476f9a, 0, 0);
        this.backSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x477002, 0);                            // push 0x477002 "Couldn't load surface Pics\GameBack.bmp"
            dib3.destructDib();
            dib2.destructDib();
            dib1.destructDib();
            dib0.destructDib();
            return 0;
        }
        loadedSurf = ddLoadBitmap(ddraw, 0x476fac, 0, 0);
        this.buttonSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x47702a, 0);                            // push 0x47702a "Couldn't load surface Pics\GameButt.bmp"
            dib3.destructDib();
            dib2.destructDib();
            dib1.destructDib();
            dib0.destructDib();
            return 0;
        }
        ddSetColorKey(loadedSurf, -1);
        loadedSurf = ddLoadBitmap(ddraw, 0x476fbe, 0, 0);
        this.bloodSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x477052, 0);                            // push 0x477052 "Couldn't load surface Pics\Blood.bmp"
            dib3.destructDib();
            dib2.destructDib();
            dib1.destructDib();
            dib0.destructDib();
            return 0;
        }
        ddSetColorKey(loadedSurf, -1);
        loadedSurf = ddLoadBitmap(ddraw, 0x476fcd, 0, 0);
        this.menuSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x477077, 0);                            // push 0x477077 "Couldn't load surface Pics\Menu.bmp"
            dib3.destructDib();
            dib2.destructDib();
            dib1.destructDib();
            dib0.destructDib();
            return 0;
        }
        ddSetColorKey(loadedSurf, -1);
        let surf = this.minimapSurface;
        surf.restore();
        // DDCOLORKEY at [ebp-0x90]: +0x0 low, +0x4 high
        const colorKey = zeroInit({}, 'W32_DDCOLORKEY');         // §12d
        colorKey.field_0x0 = this.colorTable[0];                  // var_8 = &ebx->+0x8e8
        colorKey.field_0x4 = this.colorTable[0];
        surf = this.minimapSurface;
        surf.setColorKey(8, colorKey);
        // DDBLTFX at [ebp-0x88] (0x64 bytes). Members other than dwSize and dwFillColor are stack garbage in the original
        // (0 here) and never read: the Blt flags are DDBLT_COLORFILL|DDBLT_WAIT only (push 0x1000400 @0x40fbcc..0x40fbe6),
        // for which DirectDraw reads only dwSize and dwFillColor (host-layer.md §4.4).
        const bltFx = zeroInit({}, 'W32_DDBLTFX');            // §12d
        bltFx.field_0x0 = 0x64;
        bltFx.field_0x50 = this.colorTable[0];
        surf = this.minimapSurface;
        surf.blt(0, 0, 0, 0x1000400, bltFx);
        // deferred cleanup of the sub_407ce7 args pushed at 0x40fb71/0x40fb73
        if (this.sprites === 0) {
            let tileSet = new CTileSet().initTileSet();
            this.sprites = tileSet;
            if (tileSet === 0) {
                dib3.destructDib();
                dib2.destructDib();
                dib1.destructDib();
                dib0.destructDib();
                return 0;
            }
            // call sub_414e30. The dword push covers
            // +0x8e8..+0x8eb; the callee reads its low byte (layout tag i32-arg8, narrow value).
            this.sprites.setColorKey(this.colorTable[0]);
            if (this.sprites.loadTileFile(0x476fdb) !== 0) {
                appendErrorLog(0x476fe8, 0xbd8);                    // push 0x476fe8 "Can't load game pictures!"
                dib3.destructDib();
                dib2.destructDib();
                dib1.destructDib();
                dib0.destructDib();
                return 0;
            }
        } else {
            // i32-arg8, X1 narrow value
            this.sprites.setColorKey(this.colorTable[0]);
            if (this.sprites.reloadTileImages(0x476fdb) !== 0) {
                appendErrorLog(0x476fe8, 0xbe1);                    // push 0x476fe8 "Can't load game pictures!"
                dib3.destructDib();
                dib2.destructDib();
                dib1.destructDib();
                dib0.destructDib();
                return 0;
            }
        }
        // var_4 = &ebx->+0x8
        this.colorTable[0] = ddColorMatch(this.minimapSurface, 0x4a374f) & 0xffff;
        this.colorTable[1] = ddColorMatch(this.minimapSurface, 0xc0c0c0) & 0xffff;
        this.colorTable[2] = ddColorMatch(this.minimapSurface, 0xff) & 0xffff;
        this.colorTable[3] = ddColorMatch(this.minimapSurface, 0xff00) & 0xffff;
        this.colorTable[4] = ddColorMatch(this.minimapSurface, 0xff0000) & 0xffff;
        this.colorTable[5] = ddColorMatch(this.minimapSurface, 0x808080) & 0xffff;
        this.colorTable[6] = ddColorMatch(this.minimapSurface, 0xffff00) & 0xffff;
        this.colorTable[7] = ddColorMatch(this.minimapSurface, 0) & 0xffff;
        this.colorTable[8] = ddColorMatch(this.minimapSurface, 0xffff) & 0xffff;
        this.colorTable[9] = ddColorMatch(this.minimapSurface, 0x8000) & 0xffff;
        G.data_4e4dca = (ddColorMatch(this.minimapSurface, 0xffffff) << 16) >> 16;
        G.data_4e4dc8 = (ddColorMatch(this.minimapSurface, 0) << 16) >> 16;
        dib3.destructDib();
        dib2.destructDib();
        dib1.destructDib();
        dib0.destructDib();
        return 1;
    }

    // Original: sub_40ff60 at 0x40ff60
    // thiscall (this), plain ret. Loads Pics\SyncWin.bmp into +0x10. Returns 1, or 0 after an error message.
    /** Loads Pics\SyncWin.bmp into +0x10; returns 1, or 0 after an error message. */
    loadSyncWindow() {
        const ddraw = G.data_477994.getDirectDraw();
        const dib = new CDib();                     // [ebp-0x8] CDib local (stack-local struct)
        dib.initDib();
        const loadedSurf = ddLoadBitmap(ddraw, 0x47709b, 0, 0);
        this.syncSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x4770ac, 0);                            // push 0x4770ac "Couldn't load surface"
            dib.destructDib();
            return 0;
        }
        dib.destructDib();
        return 1;
    }

    // Original: sub_40ffd0 at 0x40ffd0
    // __thiscall (ecx = this, s0 = message kind, s1 = text, s2 = packed position lo16/hi16), ret 0xc (0x410076).
    // If the position is negative it takes the position (vt+0x60) of the first kind-9 object of world list 4;
    // kind 4 plays sound 0x42. Appends the message to the +0x914 log list (sub_43c563) and returns its result.
    /** Appends a message to the log, defaulting position to the HQ and playing a sound for kind 4. */
    addMessage(kind: number, text: any, position: number) {
      let zero = 0;
      if (int16(position) < 0 || highInt16(position) < 0) {
        const list = this.world.getCategoryList(4);
        // call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x40ffe8 (4) and 0x40ffe7 (0).
        let object = list.seek(4, zero);
        if (object !== 0 && object.getKind() !== 9) {
          do {
            object = list.seek(5, 0);
            if (object === 0) break;
          } while (object.getKind() !== 9);
        }
        if (object !== 0) {
          position = object.getPosition();
        } else {
          zero = 0;
          position = setLo16(position, zero);
          position = setHi16(position, zero);
        }
      }
      if (kind === 4) {
        playGameSound(0x42, 0);
      }
      return this.messageLog.addMessage(text, position, kind);
    }

    // Original: sub_410110 at 0x410110
    // __thiscall (ecx = this, s0 = clear-flag), ret 4 (0x4109f9). Per-frame update and draw of the game screen:
    // clears/blits the back buffer, prunes the selection and group lists, draws the panels, ticks the dialogs, scrolls
    // the map, updates list-1 objects, draws the sync/banner windows and handles the sync-timeout banner.
    /** Per-frame update and draw: prunes lists, draws panels, ticks dialogs, scrolls, handles sync banner. */
    runFrame(clearFlag: number) {
      const backBuffer = G.data_477994.getBackBuffer();
      if (clearFlag !== 0) {
        this.isMinimapTerrainReady = 0;
      }
      // [ebp-0x64] RECT: +0x0 left [ebp-0x64], +0x4 top [ebp-0x60], +0x8 right [ebp-0x5c], +0xc bottom [ebp-0x58]
      const blitRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      // [ebp-0xcc] DDBLTFX (0x64 bytes): dwSize at [ebp-0xcc], dwFillColor (+0x50) at [ebp-0x7c]
      // UNVERIFIED: the DDBLTFX fields not written below are stack-uninitialised in the original (zero here).
      const bltFx = zeroInit({}, 'W32_DDBLTFX');
      let retVal: any = 0;
      blitRect.field_0x0 = retVal;
      blitRect.field_0x4 = retVal;
      blitRect.field_0x8 = 0x320;
      blitRect.field_0xc = 0x17d;
      bltFx.field_0x0 = 0x64;
      bltFx.field_0x50 = retVal;
      // Blt; result unused
      backBuffer.blt(blitRect, retVal, retVal, 0x1000400, bltFx);
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0;
      blitRect.field_0x8 = 0x320;
      blitRect.field_0xc = 0xdc;
      let ebx;
      for (;;) {
        ebx = backBuffer.bltFast(0, 0x17c, this.backSurface, blitRect, 0);
        if (ebx === 0) break;
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();
          // je 0x4109fc. Nonzero falls straight to 0x4101e4 (no WASSTILLDRAWING
          // retest); zero goes to 0x4109fc, where cmp 0, 0x8876021c fails and jmp 0x4101e4. Both paths leave the loop.
          break;
        }
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // CObList vt+0x0
      const selection = this.selectionList;
      ebx = selection.seek(4, 0);
      if (ebx !== 0) {
        for (;;) {
          let removeIt = false;
          if (ebx.isMobileObject() !== 0) {
            // The call site pushes no args. Every vtable whose slot +0x12c is the ret-4 sub_439320 (CStaticObject family,
            // _vtables.json) has slot +0x94 = sub_4029d0, which returns 0 (0x4029d3: xor eax, eax), so this call is never
            // reached for them; every other vtable with a slot +0x12c has a ret-0 (ecx)-only target there: sub_424120
            // (CCop / CMobileObject / CCharacter / CCadillac / CPoliceCar) or sub_461c40 (CAIPlayer) (_abi.json ret_n 0).
            const edi = ebx.getHostObject();
            if (edi.isVisible() === 0 || ebx.isAlive() === 0) {
              removeIt = true;
            }
          }
          if (removeIt) {
            selection.removeCurrent();
            ebx = selection.seek(4, 0);
          } else {
            ebx = selection.seek(5, 0);
          }
          if (ebx === 0) break;
        }
      }
      // CObList[10] base
      const groups = this.unitGroups;
      let groupOfs = 0;
      do {
        // CObList vt+0x0
        const group = groups[groupOfs / 0x14];
        ebx = group.seek(4, 0);
        if (ebx !== 0) {
          do {
            if (ebx.isMobileObject() !== 0 && ebx.isAlive() === 0) {
              group.removeCurrent();
              ebx = group.seek(4, 0);
            } else {
              ebx = group.seek(5, 0);
            }
          } while (ebx !== 0);
        }
        groupOfs = (groupOfs + 0x14) | 0;
      } while (ult(groupOfs, 0xc8));
      this.drawSelectionInfo();
      this.drawCommandPanel();
      this.drawMapView();
      this.drawMinimap();
      ebx = this.world.getLocalPlayer();
      if ((ebx.isBribePanelEnabled() & 0xffff) !== 0) {
        this.drawBudgetPanel();
      }
      this.drawMessagesAndTooltips();
      this.drawMenuStrip();
      retVal = this.allyWindow;
      if (retVal !== 0) {
        retVal.drawWindow();
      }
      retVal = this.messageSendWindow;
      if (retVal !== 0) {
        retVal.drawWindow();
      }
      retVal = this.rankWindow;
      if (retVal !== 0) {
        retVal.drawScreen();
      }
      retVal = this.moneyWindow;
      if (retVal !== 0) {
        retVal.drawWindow();
      }
      retVal = this.infoWindow;
      if (retVal !== 0) {
        retVal.drawInfoWindow();
      }
      this.isAnimFrameDue = 0;
      this.tickSpriteAnimation();
      this.bloodAnimFrame = (this.bloodAnimFrame + 1) | 0;
      this.bloodAnimFrame = (this.bloodAnimFrame % 6) | 0;
      this.messageLog.expireOldMessages();
      retVal = readTickCount();
      // The idiv divisors below are sub_408d80 results, never 0: sub_408d80 returns 0xa when [app+0xe89c] <= 0, else
      // 0x3f3 / [app+0xe89c]; that field's only writers are 0x419465 (0x7e), 0x41998d (0x64) and 0x41997e
      // (0x3f3 / esi with 3 <= esi <= 10 by 0x41996b..0x419974 and the >= 0x65 store @0x419957, i.e. 0x65..0x151;
      // 0x419948 / 0x419957 are overwritten at 0x41997e with no call in between, only the local idiv @0x419963 reads
      // them), so 0x3f3 / field is >= 3 and every divisor is >= 3.
      if (!((retVal | 0) <= ((this.lastEdgeScrollTick + 0x15e) | 0))) {
        const d0 = G.data_477994.getTicksPerSecond();
        this.edgeScrollSpeed = idiv32(0xc8, d0, 0x4103db);
      } else {
        const d1 = G.data_477994.getTicksPerSecond();
        retVal = idiv32(0xc8, d1, 0x4103fa);
        this.edgeScrollSpeed = (this.edgeScrollSpeed + retVal) | 0;
        const d2 = G.data_477994.getTicksPerSecond();
        retVal = idiv32(0x3e8, d2, 0x410422);
        if (!(retVal >= this.edgeScrollSpeed)) {
          const d3 = G.data_477994.getTicksPerSecond();
          this.edgeScrollSpeed = idiv32(0x3e8, d3, 0x410440);
        }
      }
      if (this.edgeScrollDirX >= 0 || this.edgeScrollDirY >= 0) {
        this.lastEdgeScrollTick = readTickCount() | 0;
      }
      let ecx = this.edgeScrollDirX;
      if (ecx === 0) {
        this.scrollX = (this.scrollX - this.edgeScrollSpeed) | 0;
        if (this.scrollX < 0) {
          this.scrollX = 0;
        }
      } else if (ecx === 1) {
        this.scrollX = (this.scrollX + this.edgeScrollSpeed) | 0;
        let t0 = int16(this.world.getMapWidth());
        let t1 = int16(this.world.getMapHeight());
        retVal = (Math.imul(t0 + t1, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
        if (!(retVal >= this.scrollX)) {
          t0 = int16(this.world.getMapWidth());
          t1 = int16(this.world.getMapHeight());
          this.scrollX = (Math.imul(t0 + t1, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
        }
      }
      ecx = this.edgeScrollDirY;
      if (ecx === 0) {
        this.scrollY = (this.scrollY - this.edgeScrollSpeed) | 0;
        const minScrollY = (-ro_i32(0x476b04)) | 0;
        if (this.scrollY < minScrollY) {
          this.scrollY = minScrollY;
        }
      } else if (ecx === 1) {
        this.scrollY = (this.scrollY + this.edgeScrollSpeed) | 0;
        let t0 = int16(this.world.getMapWidth());
        let t1 = int16(this.world.getMapHeight());
        retVal = (Math.imul(t0 + t1, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
        if (!(retVal >= this.scrollY)) {
          t0 = int16(this.world.getMapWidth());
          t1 = int16(this.world.getMapHeight());
          this.scrollY = (Math.imul(t0 + t1, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
        }
      }
      const chars = this.world.getCategoryList(1);
      // call [[esi]] (CObList vt+0x0). Stack-sharing: its two arguments are the
      // leftover pushes 0x410614 (4) and 0x410612 (0) (same pattern as the proven sites of _abi.md §8; this site is not
      // listed there because sub_410110 has indirect pops; those are settled at 0x410a8b and 0x410a56 below).
      ebx = chars.seek(4, 0);
      if (ebx !== 0) {
        do {
          // World list 1 holds only CCharacter / CCadillac: its only insertion is sub_43ae61(world, this, 1) @0x42a4f1..0x42a4f9
          // in sub_42a477, which is slot +0x24 of exactly those two vtables (0x485320, 0x48563c) and has no direct call;
          // the other variable-index insert (0x402f87..0x402f91) uses k = 7..11 and every other sub_43aef0(.., 1) site
          // only iterates. Their slot +0x150 targets sub_42e660 / sub_42f494 both take (ecx, s0, s1) and `ret 8`, so both
          // pushes are consumed.
          ebx.advanceAnimation(this.sprites, this.isAnimFrameDue);
          ebx = chars.seek(5, 0);
        } while (ebx !== 0);
      }
      G.data_477994.getStats().recordSamples(this.world);
      // [ebp-0x50] HDC out-param of GetDC
      const hdc = localRef(0);
      L_410981: {
        if (this.isSyncWindowShown !== 0) {
          if ((this.world.getSyncPhase() & 0xff) !== this.syncPhaseSnapshot || G.data_477994.hasInfoWindow() !== 0) {
            if (this.syncSurface === 0) {
              this.isSyncWindowShown = 0;
            } else {
              this.releaseSyncWindow();
            }
            break L_410981;
          }
          if (this.syncSurface === 0) {
            this.loadSyncWindow();
          }
          blitRect.field_0x0 = 0;
          blitRect.field_0x4 = 0;
          blitRect.field_0x8 = 0x190;
          blitRect.field_0xc = 0xf4;
          // BltFast; result unused
          backBuffer.bltFast(0xc8, 0x64, this.syncSurface, blitRect, 0x10);
          let edi = (readTickCount() - this.syncWaitStartTick) | 0;
          ebx = (((edi / 0xea60) | 0) + 1) | 0;
          retVal = idiv32(Math.imul(edi, 0x64), Math.imul(ebx, 0xea60), 0x410737);
          edi = retVal;
          if (retVal > 0x64) {
            edi = 0x64;
          }
          if (edi < 0) {
            edi = 0;
          }
          ecx = Math.imul(this.bloodAnimFrame, 0x3c);
          blitRect.field_0x0 = ecx;
          blitRect.field_0x8 = (ecx + 0x3c) | 0;
          blitRect.field_0x4 = 0;
          retVal = (Math.imul(edi, 0xd2) / 0x64) | 0;
          let barTop = retVal;
          blitRect.field_0xc = retVal;
          // BltFast; result unused
          barTop = (0xd2 - retVal) | 0;
          backBuffer.bltFast(0xd0, (barTop + 0x7f) | 0, this.bloodSurface, blitRect, 0x11);
          // BltFast; result unused
          backBuffer.bltFast(0x214, (barTop + 0x7f) | 0, this.bloodSurface, blitRect, 0x11);
          retVal = backBuffer.getDC(hdc);
          if (retVal !== 0) {
            return retVal;
          }
          drawShadowedText(hdc.get(), this.syncWindowText, 0x190, 0xd7, 0xfa, 2, 0x64);
          retVal = backBuffer.releaseDC(hdc.get());
          return retVal;
        }
        ecx = this.isBannerShown;
        if (ecx === 0 && this.isSyncWindowShown === 0 && this.syncSurface !== 0) {
          this.releaseSyncWindow();
        } else if (ecx !== 0) {
          if (this.syncSurface === 0) {
            this.loadSyncWindow();
          }
          blitRect.field_0x0 = 0;
          blitRect.field_0x4 = 0;
          blitRect.field_0x8 = 0x190;
          blitRect.field_0xc = 0xf4;
          // BltFast; result unused
          backBuffer.bltFast(0xc8, 0x64, this.syncSurface, blitRect, 0x10);
          // [ebp-0x4c] double out-param of CPlayer vt+0xf8 (sub_432691 stores a qword there and returns the pointer)
          const progressOut = localRef(0);
          const plr = this.world.getLocalPlayer();
          const p = plr.getFbiRaidProgress(progressOut);
          const st0 = mul(fromDouble(p.get()), fromDouble(ro_f64(0x4770cc)));
          retVal = crtFtol(st0);                          // ST0 -> int32, chop
          let barTop = retVal;
          ecx = Math.imul(this.bloodAnimFrame, 0x3c);
          blitRect.field_0x0 = ecx;
          blitRect.field_0x8 = (ecx + 0x3c) | 0;
          blitRect.field_0x4 = 0;
          blitRect.field_0xc = retVal;
          // BltFast; result unused
          barTop = (0xd2 - retVal) | 0;
          backBuffer.bltFast(0xd0, (barTop + 0x7f) | 0, this.bloodSurface, blitRect, 0x11);
          // BltFast; result unused
          backBuffer.bltFast(0x214, (barTop + 0x7f) | 0, this.bloodSurface, blitRect, 0x11);
          if (backBuffer.getDC(hdc) === 0) {
            drawShadowedText(hdc.get(), this.bannerText, 0x190, 0xd7, 0xfa, 2, 0x64);
            // ReleaseDC; result overwritten below
            backBuffer.releaseDC(hdc.get());
          }
        }
        if ((this.world.getSyncPhase() & 0xff) !== this.syncPhaseSnapshot || G.data_477994.hasInfoWindow() !== 0) {
          break L_410981;
        }
        retVal = readTickCount();
        if ((retVal | 0) <= ((this.syncWaitStartTick + 0x1388) | 0)) {
          return retVal;
        }
        this.isSyncWindowShown = 1;
        retVal = G.data_4a0cc0.getString(5, 0x51);
        // UNVERIFIED: original can overflow +0xa94 (char[0x50]) here (unbounded strcpy)
        retVal = strcpy(this.syncWindowText, retVal);
        return retVal;
      }
      this.syncWaitStartTick = readTickCount() >>> 0;
      retVal = this.world.getSyncPhase();
      this.syncPhaseSnapshot = retVal & 0xff;
      return retVal;
    }

    // Original: sub_411f84 at 0x411f84
    // __thiscall (ecx = this CGameScreen, s0 = mouse x dword, s1 = mouse y dword; only the low words are read with
    // movzx), ret 8. Returns 0, or 1 when the CInfoWindow could not be created/initialised (0x412439).
    /** Left-click handler for HUD, minimap and map; returns 1 if the info window failed, else 0. */
    onLeftButtonDown(mouseX: number, mouseY: number) {
      const localPlayer = this.world.getLocalPlayer();
      let shouldDisarm = 1;
      const menuHover = this.hoveredMenuButton;

      // Shared tail 0x412421: esi = CInfoWindow (or 0); delete it and return 1.
      const tail_412421 = (esi: any) => {
        if (esi) {
          if (esi) {
            esi.releaseSurface();
            crtOperatorDelete(esi);
          }
        }
        return 1;
      };

      // Shared tail 0x412884: no command selected (+0x8e0 == -1) — scroll the map view to the clicked cell.
      const tail_412884 = (clickCell: any) => {
        playGameSound(0, 0);
        this.centerViewOnCell(clickCell);
        return 0;
      };

      // Shared tail 0x412ee7: clear the pending command and look up the object at the target cell.
      const tail_412ee7 = (clickCell: any) => {
        this.armedButtonIndex = -1;
        const eax = this.world.getCellObjectId(clickCell);
        this.markedObject = this.world.getObjectById(eax);
        this.markerAnimFrame = 0;
        return 0;
      };

      if (this.infoWindow) {
        if (this.infoWindow.handleClick(mouseX, mouseY) !== 0) {
          if (this.infoWindow) {
            this.infoWindow.releaseSurface();
            crtOperatorDelete(this.infoWindow);
          }
          this.infoWindow = 0;
        }
        return 0;
      }
      if (this.allyWindow !== 0) {
        if (this.allyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.allyWindow) {
            this.allyWindow.destroyAllyWin();
            crtOperatorDelete(this.allyWindow);
          }
          this.allyWindow = 0;
        }
        return 0;
      }
      if (this.messageSendWindow !== 0) {
        if (this.messageSendWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.messageSendWindow) {
            this.messageSendWindow.destroyMessSend();
            crtOperatorDelete(this.messageSendWindow);
          }
          this.messageSendWindow = 0;
        }
        return 0;
      }
      if (this.rankWindow !== 0) {
        // not read by the callee, _abi.json params (s0, s1)
        if (handleRankWindowCloseClick(mouseX, mouseY) !== 0) {
          if (this.rankWindow) {
            this.rankWindow.releaseSurface();
            crtOperatorDelete(this.rankWindow);
          }
          this.rankWindow = 0;
        }
        return 0;
      }
      if (this.moneyWindow !== 0) {
        if (this.moneyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.moneyWindow) {
            this.moneyWindow.destroyMoneyWin();
            crtOperatorDelete(this.moneyWindow);
          }
          this.moneyWindow = 0;
        }
        return 0;
      }

      const x = uint16(mouseX);                                                // 0x412f56 and later
      const y = uint16(mouseY);                                                // 0x412f6a and later
      // box 0x476be8 {5, 0, 55, 13} (signed compares jl/jg/jl/jle)
      if (x >= ro_i32(0x476be8) && x <= ro_i32(0x476bf0) && y >= ro_i32(0x476bec) && y <= ro_i32(0x476bf4)) {
        if (menuHover >= 0) {
          return 0;
        }
        this.hoveredMenuButton = 0;
        return 0;
      }

      const noButton = -1;
      const menuOpen = (menuHover > noButton) ? 1 : 0;
      // flags of cmp esi, edx; 0x412f94..0x412fb6: box 0x476c58 {5, 18, 96, 32}
      if (menuHover > noButton && x >= ro_i32(0x476c58) && x <= ro_i32(0x476c60) && y >= ro_i32(0x476c5c) && y <= ro_i32(0x476c64)) {
        this.hoveredMenuButton = noButton;
        if (this.allyWindow) {
          if (this.allyWindow) {
            this.allyWindow.destroyAllyWin();
            crtOperatorDelete(this.allyWindow);
          }
          this.allyWindow = 0;
        }
        let ebx = new CAllyWindow().initAllyWin(this.world);
        this.allyWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.allyWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.allyWindow) {
          this.allyWindow.destroyAllyWin();
          crtOperatorDelete(this.allyWindow);
        }
        this.allyWindow = 0;
        return 0;
      }
      // box 0x476c78 {5, 48, 96, 62}
      if (menuOpen !== 0 && x >= ro_i32(0x476c78) && x <= ro_i32(0x476c80) && y >= ro_i32(0x476c7c) && y <= ro_i32(0x476c84)) {
        this.hoveredMenuButton = noButton;
        if (this.rankWindow) {
          if (this.rankWindow) {
            this.rankWindow.releaseSurface();
            crtOperatorDelete(this.rankWindow);
          }
          this.rankWindow = 0;
        }
        let ebx = new CRankWindow().initGameRank(this.world);
        this.rankWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.rankWindow.openScreen(eax) !== 0) {
          return 0;
        }
        if (this.rankWindow) {
          this.rankWindow.releaseSurface();
          crtOperatorDelete(this.rankWindow);
        }
        this.rankWindow = 0;
        return 0;
      }
      // box 0x476c68 {5, 33, 96, 47}
      if (menuOpen !== 0 && x >= ro_i32(0x476c68) && x <= ro_i32(0x476c70) && y >= ro_i32(0x476c6c) && y <= ro_i32(0x476c74)) {
        this.hoveredMenuButton = noButton;
        if (this.messageSendWindow) {
          if (this.messageSendWindow) {
            this.messageSendWindow.destroyMessSend();
            crtOperatorDelete(this.messageSendWindow);
          }
          this.messageSendWindow = 0;
        }
        let ebx = new CMessageSendWindow().initMessSend(this.world);
        this.messageSendWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.messageSendWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.messageSendWindow) {
          this.messageSendWindow.destroyMessSend();
          crtOperatorDelete(this.messageSendWindow);
        }
        this.messageSendWindow = 0;
        return 0;
      }
      // box 0x476c88 {5, 63, 96, 77}
      if (menuOpen !== 0 && x >= ro_i32(0x476c88) && x <= ro_i32(0x476c90) && y >= ro_i32(0x476c8c) && y <= ro_i32(0x476c94)) {
        this.hoveredMenuButton = noButton;
        if (this.moneyWindow) {
          if (this.moneyWindow) {
            this.moneyWindow.destroyMoneyWin();
            crtOperatorDelete(this.moneyWindow);
          }
          this.moneyWindow = 0;
        }
        let ebx = new CMoneyWindow().initMoneyWin(this.world);
        this.moneyWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.moneyWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.moneyWindow) {
          this.moneyWindow.destroyMoneyWin();
          crtOperatorDelete(this.moneyWindow);
        }
        this.moneyWindow = 0;
        return 0;
      }
      // box 0x476c98 {5, 78, 96, 92}
      if (menuOpen !== 0 && x >= ro_i32(0x476c98) && x <= ro_i32(0x476ca0) && y >= ro_i32(0x476c9c) && y <= ro_i32(0x476ca4)) {
        this.hoveredMenuButton = noButton;
        this.openInfoWindow(1);
        return 0;
      }
      // box 0x476c48 {5, 93, 96, 107}
      if (menuOpen !== 0 && x >= ro_i32(0x476c48) && x <= ro_i32(0x476c50) && y >= ro_i32(0x476c4c) && y <= ro_i32(0x476c54)) {
        // (sub_414da0 0x414da0..0x414db3 does not touch edx: edx stays -1)
        if (this.world.isCommandRelayEnabled() === 0) {
          this.hoveredMenuButton = noButton;
          let ebx = new CInfoWindow();
          const eax = G.data_4a0cc0.getString(5, 0x52);
          // its s1 is the 0x2 pushed at 0x4130d4
          ebx = ebx.initInfoWindow(eax, 2);
          const esi = ebx;
          if (!ebx) {
            return tail_412421(esi);
          }
          const eax2 = G.data_477994.getDirectDraw();
          if (ebx.openInfoWindow(eax2) === 0) {
            return tail_412421(esi);
          }
          ebx.setBodyLine(0, G.data_4a0cc0.getString(5, 0x53));
          ebx.setBodyLine(4, G.data_4a0cc0.getString(5, 0x54));
          G.data_477994.replaceInfoWindow(ebx, 8);
          return 0;
        }
      }
      // box 0x476ca8 {5, 108, 96, 122}
      if (menuHover > noButton && x >= ro_i32(0x476ca8) && x <= ro_i32(0x476cb0) && y >= ro_i32(0x476cac) && y <= ro_i32(0x476cb4)) {
        this.hoveredMenuButton = noButton;
        let ebx = new CInfoWindow();
        const eax = G.data_4a0cc0.getString(5, 0x52);
        // its s1 is the 0x2 pushed at 0x412b41
        ebx = ebx.initInfoWindow(eax, 2);
        const esi = ebx;
        if (!ebx) {
          return tail_412421(esi);
        }
        const eax2 = G.data_477994.getDirectDraw();
        if (ebx.openInfoWindow(eax2) === 0) {
          return tail_412421(esi);
        }
        ebx.setBodyLine(0, G.data_4a0cc0.getString(5, 0x53));
        ebx.setBodyLine(4, G.data_4a0cc0.getString(5, 0x54));
        G.data_477994.replaceInfoWindow(ebx, 5);
        return 0;
      }
      if (this.isSyncWindowShown !== 0) {
        return 0;
      }
      if (this.isBannerShown !== 0) {
        return 0;
      }
      this.hoveredMenuButton = noButton;

      if (y > ro_i32(0x476bac)) {
        // ---- 0x412bc9: lower HUD panel / map view ----
        // box 0x476bd8 {728, 390, 789, 589} -> 0x412447 (small buttons +0x2f0)
        if (x >= ro_i32(0x476bd8) && x <= ro_i32(0x476be0) && y >= ro_i32(0x476bdc) && y <= ro_i32(0x476be4)) {
          const eax = this.recruitButtonSlot;
          if (!(eax < 0)) {
            if (this.hudButtons[6 + eax].containsPoint(this.sprites, x, y, 1) !== 0) {
              if (!localPlayer) {
                return 0;
              }
              if (localPlayer.findHeadquarters() === 0) {
                return 0;
              }
              this.recruitButtonSlot = -1;
              this.recruitIconSprite = -1;
              let ebx = new CObjectActionCommand();
              const hq = localPlayer.findHeadquarters();
              // its s2 is the 0xd pushed
              // at 0x412964 (_abi.md §8 stack-sharing list)
              ebx = ebx.initObjectActionCommand(this.world, hq, 0xd);
              this.world.issueCommand(ebx);
              playGameSound(0, 0);
              return 0;
            }
          }
          let slot = 0;
          // button k = hudButtons (+0x20)[6 + k], §12g
          // inc ecx -> 1 if the player pointer is non-NULL
          const hasPlayer = (localPlayer !== 0) ? 1 : 0;
          let k = 0;
          do {
            const slotBtn = this.hudButtons[6 + k];
            if (slotBtn.containsPoint(this.sprites, x, y, 0) !== 0) {
              if (hasPlayer !== 0) {
                this.recruitButtonSlot = slot;
                this.recruitIconSprite = (this.hudButtons[6 + k].getSpriteIndex() + 1) | 0;
                // ecx is still the button (sub_414e90 0x414e90..0x414ea0 preserves ecx)
                const eax = this.hudButtons[6 + k].getCommandCode();
                // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read: the callee is
                // the local player's vt+0xf4 = sub_4323f0 (CPlayer/CLocalPlayer/CAIPlayer), which reads only movsx word [ebp+8] @0x432425.
                localPlayer.orderRecruit(eax);
                this.recruitOrderTick = readTickCount() >>> 0;
              }
              playGameSound(0, 0);
              this.hudButtons[6 + k].setPressed(1);
            } else {
              slotBtn.setPressed(0);
            }
            k = k + 1;
            slot = (slot + 1) | 0;
          } while (!uge(slot, 0xc));
          return 0;
        }
        // box 0x476bc8 {507, 390, 707, 589} -> 0x412529 (sliders)
        if (x >= ro_i32(0x476bc8) && x <= ro_i32(0x476bd0) && y >= ro_i32(0x476bcc) && y <= ro_i32(0x476bd4)) {
          let ebx = 0x476c04;                                             // slider table 0x476bf8 + 0xc
          for (;;) {
            // [ebx-0xc] > x | x > [ebx-0x4] | y < [ebx-0x8] | y > [ebx] -> 0x41259a (signed)
            if (!(ro_i32(ebx - 0xc) > x) && !(x > ro_i32(ebx - 4)) && !(y < ro_i32(ebx - 8)) && !(y > ro_i32(ebx))) {
              const ecx = (ebx - 0x476c04) >>> 4;
              this.activeSlider = ecx;
              const edx2 = (x - ro_i32((ecx << 4) + 0x476bf8)) | 0;
              // UNVERIFIED: original writes past the end of sliderValues (+0x894) (int32[5]) when ecx == 5 (table entry 5 =
              // 0x476c48 {5, 93, 96, 107}); that store lands on +0x8a8. Not reachable from box 0x476bc8 (x >= 507).
              this.sliderValues[ecx] = edx2;
              this.rebalanceSliders(this.activeSlider, 1);
              return 0;
            }
            ebx = ebx + 0x10;
            if (uge(ebx, 0x476c64)) {
              return 0;
            }
          }
        }
        // box 0x476bb8 {230, 390, 486, 553} -> 0x4125ab (big command buttons +0x20)
        if (x >= ro_i32(0x476bb8) && x <= ro_i32(0x476bc0) && y >= ro_i32(0x476bbc) && y <= ro_i32(0x476bc4)) {
          const esi = this.selectionList;
          let btnOffset = 0;                                                // byte offset k*0x78
          let k = 0;
          do {
            const cmdBtn = this.hudButtons[k];                             // [ebp-0x70]
            if (cmdBtn.containsPoint(this.sprites, x, y, 0) !== 0) {
              let ebx = this.selectionList.seek(4, 0);
              if (!ebx) {
                return 0;
              }
              const btn = this.hudButtons[k];
              const eax = btn.getCommandCode();
              // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read by any selectable
              // object's vt+0xac: sub_402a10 (no read), sub_42d890 (movsx word @0x42d8aa; forwards the dword to vt+0x1c0 =
              // sub_42caf0 mov si, word @0x42caf8 / sub_42f1d3 cmp word @0x42f1f1, 0x42f1f8). The players' sub_432ce0 (reads the
              // dword @0x432cf4) is unreachable: players are only in world list 2 (sub_430980 0x430989) and their vt+0xc
              // (sub_404ab0) returns 0, so sub_43a990 never puts them in the grid; +0x8b8 is filled (sub_4146e0/sub_409b84)
              // only from world lists 3/4, grid hits and the +0x948 groups, which are copied from +0x8b8.
              if (ebx.isCommandEnabled(eax) !== 0) {
                playGameSound(0, 0);
                btn.setPressed(1);
                const ax = btn.getCommandCode();
                this.armedButtonIndex = int16(ax);
                ebx = int16(ax) - 1;
                const target = ugt(ebx, 5) ? 0x412a7d : ro_u32(0x4771e8 + 4 * ebx);
                switch (target) {
                  case 0x412a7d:                                          // table: id 3, 5 and default
                    G.data_477994.setCursor(1);
                    break;
                  case 0x412acd:                                          // table: id 1, 4, 6
                    G.data_477994.setCursor(2);
                    break;
                  case 0x412adc:                                          // table: id 2
                    G.data_477994.setCursor(3);
                    break;
                  default:
                    throw new Error('sub_411f84: unexpected jump-table target 0x' + target.toString(16) + ' (table 0x4771e8)');
                }
                shouldDisarm = 0;
              } else {
                if (ebx !== 0) {
                  const issueBtn = this.hudButtons[k];
                  do {
                    // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read by any selectable
                    // object's vt+0xbc: sub_402a40/sub_4027d6/sub_429d94 (no read), sub_421cf5 @0x421cfd, sub_42c0c0 @0x42c0c8,
                    // sub_42f0e0 @0x42f0e8 (word), sub_415d24 (movsx word @0x415d45; forwards the dword to sub_428752 which reads
                    // movsx word [ebp+0x10] @0x428783). The players' sub_4310f6 (dword @0x4310fd) is unreachable: players are
                    // never in +0x8b8 (see the vt+0xac note at 0x412a30).
                    ebx.issueCommand(issueBtn.getCommandCode());
                    ebx = esi.seek(5, 0);
                  } while (ebx);
                }
                this.armedButtonIndex = -1;
                G.data_477994.setCursor(0);
                this.hudButtons[k].setPressed(1);
              }
            } else {
              cmdBtn.setPressed(0);
            }
            btnOffset = (btnOffset + 0x78) | 0;
            k = k + 1;
          } while (ult(btnOffset, 0x2d0));
          if (shouldDisarm === 0) {
            return 0;
          }
          this.armedButtonIndex = -1;
          G.data_477994.setCursor(0);
          return 0;
        }
        // box 0x476ba8 {10, 390, 210, 590} (the map view); outside -> 0x412007
        if (x < ro_i32(0x476ba8)) {
          return 0;
        }
        if (x > ro_i32(0x476bb0)) {
          return 0;
        }
        if (y < ro_i32(0x476bac)) {
          return 0;
        }
        if (y > ro_i32(0x476bb4)) {
          return 0;
        }
        const minimapLeft = ro_i32(0x476ba8);
        const minimapTop = ro_i32(0x476bac);
        const minimapRight = ro_i32(0x476bb0);
        const minimapBottom = ro_i32(0x476bb4);
        let clickCell = 0;                                                  // [ebp-0x150]: both words are written below before any read
        if (!(int16(this.world.getMapWidth()) > 0x64)) {
          // ---- 0x412cc9: map width <= 100 ----
          const p_eax = (minimapRight - minimapLeft) | 0;
          // sub_414cd0/cf0 preserve edx
          let ebx = int16(this.world.getMapWidth());
          ebx = (ebx + int16(this.world.getMapHeight())) | 0;
          let margin = (((p_eax - ebx) | 0) / 2) | 0;                    // [ebp-0x154]
          let esi = y;
          const t_eax = (((((((minimapBottom - minimapTop) | 0) - ebx) | 0) / 2) | 0) + minimapTop) | 0;
          esi = (esi - t_eax) | 0;
          let localX = (x - ((margin + minimapLeft) | 0)) | 0;
          if (localX >= ebx) {
            return 0;
          }
          if (esi >= ebx) {
            return 0;
          }
          if (int16(this.world.getMapHeight()) > esi) {
            let ecx = (int16(this.world.getMapHeight()) - esi) | 0;
            ecx = (((localX - ecx) | 0) / 2) | 0;
            const ax = (esi - ecx) | 0;
            clickCell = setHi16(clickCell, ax);
            clickCell = setLo16(clickCell, (esi - ax) | 0);
          } else {
            // [ebp-0x154]
            margin = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
            // only its low word reaches the stores below
            const p = this.world.getMapHeight();
            const ecx = (((localX - margin) | 0) / 2) | 0;              // ([ebp-0x158] - [ebp-0x154]) / 2
            const ax = (p - ecx) | 0;
            clickCell = setHi16(clickCell, ax);
            clickCell = setLo16(clickCell, (esi - ax) | 0);
          }
          // clamp negative words to 0 (cmp word, 0; jns)
          if (int16(clickCell) < 0) {
            clickCell = setLo16(clickCell, 0);
          }
          if (highInt16(clickCell) < 0) {
            clickCell = setHi16(clickCell, 0);
          }
          if (!(int16(this.world.getMapWidth()) > int16(clickCell))) {
            clickCell = setLo16(clickCell, (this.world.getMapWidth() + 0xffff) | 0);
          }
          if (!(int16(this.world.getMapHeight()) > highInt16(clickCell))) {
            clickCell = setHi16(clickCell, (this.world.getMapHeight() + 0xffff) | 0);
          }
          const ax = int16(clickCell);
          if (ax < 0) {
            return 0;
          }
          const cellY = highInt16(clickCell);
          if (cellY < 0) {
            return 0;
          }
          if (int16(this.world.getMapWidth()) <= int16(clickCell)) {
            return 0;
          }
          // dx preserved by sub_414cd0/sub_414cf0
          if (int16(this.world.getMapHeight()) <= cellY) {
            return 0;
          }
          if (this.armedButtonIndex === -1) {
            return tail_412884(clickCell);
          }
          G.data_477994.setCursor(0);
          const selList = this.selectionList;
          let unit = selList.seek(4, 0);
          while (unit) {
            // push dword [+0x8e0] (i32-arg16 per _layouts.json overlap: the
            // low word is the int16 field); ecx = ebx; call [vt+0xc0]
            unit.issueCommandAtCell(this.armedButtonIndex, clickCell);
            unit = selList.seek(5, 0);
          }
          return tail_412ee7(clickCell);
        }
        // ---- 0x412695: map width > 100 ----
        const p_eax = (minimapRight - minimapLeft) | 0;
        const ebx = int16(this.world.getMapWidth());
        const margin = (((p_eax - ebx) | 0) / 2) | 0;                    // [ebp-0x154]
        let esi = y;
        const t_eax = (((((((minimapBottom - minimapTop) | 0) - ebx) | 0) / 2) | 0) + minimapTop) | 0;
        esi = (esi - t_eax) | 0;
        let localX = (x - ((margin + minimapLeft) | 0)) | 0;
        if (localX >= ebx) {
          return 0;
        }
        if (esi >= ebx) {
          return 0;
        }
        localX = (localX + localX) | 0;
        esi = (esi + esi) | 0;
        if (int16(this.world.getMapHeight()) > esi) {
          let ecx = (int16(this.world.getMapHeight()) - esi) | 0;
          ecx = (((localX - ecx) | 0) / 2) | 0;
          const ax = (esi - ecx) | 0;
          clickCell = setHi16(clickCell, ax);
          clickCell = setLo16(clickCell, (esi - ax) | 0);
        } else {
          // [ebp-0x154]
          const overflow = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
          // only its low word reaches the stores below
          const p = this.world.getMapHeight();
          const ecx = (((localX - overflow) | 0) / 2) | 0;               // ([ebp-0x158] - [ebp-0x154]) / 2
          const ax = (p - ecx) | 0;
          clickCell = setHi16(clickCell, ax);
          clickCell = setLo16(clickCell, (esi - ax) | 0);
        }
        // clamp negative words to 0 (cmp word, 0; jns)
        if (int16(clickCell) < 0) {
          clickCell = setLo16(clickCell, 0);
        }
        if (highInt16(clickCell) < 0) {
          clickCell = setHi16(clickCell, 0);
        }
        if (!(int16(this.world.getMapWidth()) > int16(clickCell))) {
          clickCell = setLo16(clickCell, (this.world.getMapWidth() + 0xffff) | 0);
        }
        if (!(int16(this.world.getMapHeight()) > highInt16(clickCell))) {
          clickCell = setHi16(clickCell, (this.world.getMapHeight() + 0xffff) | 0);
        }
        const ax = int16(clickCell);
        if (ax < 0) {
          return 0;
        }
        const cellY = highInt16(clickCell);
        if (cellY < 0) {
          return 0;
        }
        if (int16(this.world.getMapWidth()) <= int16(clickCell)) {
          return 0;
        }
        // dx preserved by sub_414cd0/sub_414cf0
        if (int16(this.world.getMapHeight()) <= cellY) {
          return 0;
        }
        if (this.armedButtonIndex === -1) {
          return tail_412884(clickCell);
        }
        G.data_477994.setCursor(0);
        const selList = this.selectionList;
        let unit = selList.seek(4, 0);
        if (!unit) {
          return tail_412ee7(clickCell);
        }
        do {
          // survives sub_414dc0, _abi.md §8: second arg of vt+0xc0
          const bi = int16(this.armedButtonIndex);
          // UNVERIFIED: an index outside 0..17 addresses memory outside the 18 CHudButton elements in the original.
          if (bi < 0 || bi >= 18) throw new Error('hudButtonAt: button index ' + bi + ' is outside the 18 CHudButton elements');
          const eax = this.hudButtons[bi].getCommandCode();
          // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read by any selectable
          // object's vt+0xc0: sub_402a50 (no read), sub_42c1f6 (movsx word @0x42c244; dword forwarded to vt+0x1c0 =
          // sub_42caf0, word @0x42caf8), sub_42f138 (movsx word @0x42f16f; dword forwarded to vt+0x1c0 = sub_42f1d3, word).
          // The players' sub_432d20 (dword @0x432d34) is unreachable: players are never in +0x8b8 (vt+0xac note at 0x412a30).
          unit.issueCommandAtCell(eax, clickCell);
          unit = selList.seek(5, 0);
        } while (unit);
        return tail_412ee7(clickCell);
      }

      // cmp eax (y), [0x476bf4]; jle 0x413240
      if (!(x <= 5) && !(x >= 0x15) && !(y <= ro_i32(0x476bf4))) {
        // cdq; idiv ecx
        const q = (((y - ro_i32(0x476bf4)) | 0) / 0x10) | 0;
        const eax = this.messageLog.getMessageCell(q);
        if (!(int16(eax) < 0) && !(highInt16(eax) < 0)) {
          this.centerViewOnCell(eax);
          const eax2 = this.world.getCellObjectId(eax);
          const eax3 = this.world.getObjectById(eax2);
          this.selectOnly(eax3);
          return 0;
        }
      }
      if (x < this.mapViewLeft) {
        return 0;
      }
      if (((this.mapViewLeft + this.mapViewWidth) | 0) <= x) {
        return 0;
      }
      if (y < this.mapViewTop) {
        return 0;
      }
      if (((this.mapViewTop + this.mapViewHeight) | 0) <= y) {
        return 0;
      }
      if (this.armedButtonIndex === -1) {
        this.rubberBandState = 1;
        this.rubberBandStartX = x;
        this.rubberBandStartY = y;
        this.rubberBandEndX = x;
        this.rubberBandEndY = y;
        return 0;
      }
      const ebx = this.findObjectAtScreen(x, y, 1);
      if (!ebx) {
        return 0;
      }
      G.data_477994.setCursor(0);
      const clickCell = ebx.getPosition();
      const selList = this.selectionList;
      let unit = selList.seek(4, 0);
      if (!unit) {
        return tail_412ee7(clickCell);
      }
      do {
        // push dword [+0x8e0] (i32-arg16 per _layouts.json overlap: the low word
        // is the int16 field); ecx = ebx; call [vt+0xc0]
        unit.issueCommandAtCell(this.armedButtonIndex, clickCell);
        unit = selList.seek(5, 0);
      } while (unit);
      return tail_412ee7(clickCell);
    }

    // Original: sub_413350 at 0x413350
    // thiscall (this = CGameScreen, s0 = x (low word), s1 = y (low word), s2 = key flags), ret 0xc.
    // Mouse button up: forwards to an open sub-window, or ends a rubber-band selection (rubberBandState (+0x8cc) == 2)
    // or a click (rubberBandState (+0x8cc) == 1). Returns 0 on every path.
    /** Mouse-up: forwards to a sub-window or finishes a rubber-band selection or click; returns 0. */
    onMouseButtonUp(mouseX: number, mouseY: number, keyFlags: number) {
      const mx = uint16(mouseX);
      let selectedAny = 0;
      const edx0 = this.allyWindow;
      if (edx0 !== 0) {
        // reads both as words
        edx0.handleMouseUp(mx, mouseY);
        return 0;
      }
      if (this.messageSendWindow !== 0) {
        this.messageSendWindow.handleMouseUp(mx, mouseY);
        return 0;
      }
      if (this.rankWindow !== 0) {
        return 0;
      }
      if (this.infoWindow !== 0) {
        return 0;
      }
      if (this.moneyWindow !== 0) {
        this.moneyWindow.handleMouseUp(mx, mouseY);
        return 0;
      }
      if (this.isSyncWindowShown !== 0) {
        return 0;
      }
      if (this.isBannerShown !== 0) {
        return 0;
      }
      if (this.activeSlider > -1) {
        let ebx = (mx - ro_i32(0x476bf8)) | 0;
        if (ebx < 0) {
          ebx = 0;
        }
        const sliderMax = (ro_i32(0x476c00) - ro_i32(0x476bf8)) | 0;
        if (sliderMax < ebx) {
          ebx = sliderMax;
        }
        this.sliderValues[this.activeSlider] = ebx;
        this.rebalanceSliders(this.activeSlider, 1);
        this.activeSlider = -1;
      }
      let edx = this.mapViewLeft;
      // inside the view rectangle?
      let inView = false;
      if (!(mx < edx)) {
        edx = (edx + this.mapViewWidth) | 0;
        if (!(edx <= mx)) {
          const y = uint16(mouseY);
          let eax = this.mapViewTop;
          if (!(y < eax)) {
            eax = (eax + this.mapViewHeight) | 0;
            if (eax > y) {
              inView = true;
            }
          }
        }
      }
      if (!inView) {
        if (this.rubberBandState !== 2) {
          this.rubberBandState = 0;
          return 0;
        }
      }
      const state = this.rubberBandState;
      if (state === 1) {
        let ebx = this.findObjectAtScreen(mx, uint16(mouseY), 0);
        if (ebx !== 0) {
          let edi = 0;
          // CObList vt+0x0
          const firstSel = this.selectionList.seek(4, 0);
          if (firstSel === 0) {
            edi = 1;
          } else if (firstSel.isMobileObject() !== 0) {
            const t = firstSel.getOwner();
            if (t === this.world.getLocalPlayer()) {
              edi = 1;
            }
          }
          if (edi !== 0 && ebx.isMobileObject() !== 0) {
            const t = ebx.getOwner();
            if (t === this.world.getLocalPlayer()) {
              edi = 1;
            } else {
              edi = 0;
            }
          } else {
            edi = 0;
          }
          if (ebx.getKind() === 2 || ebx.getKind() === 3) {
            edi = 0;
            ebx = 0;
          }
          if ((keyFlags & 4) !== 0 && edi !== 0) {
            this.toggleObjectSelection(ebx);
          } else {
            this.selectOnly(ebx);
          }
        }
        this.rubberBandState = 0;
        return 0;
      }
      if (state !== 2) {
        this.rubberBandState = 0;
        return 0;
      }
      // rubber-band end point, clamped to the view rectangle
      this.rubberBandEndX = mx;
      if (mx < this.mapViewLeft) {
        this.rubberBandEndX = this.mapViewLeft;
      }
      {
        const eax = (this.mapViewLeft + this.mapViewWidth) | 0;
        if (eax < this.rubberBandEndX) {
          this.rubberBandEndX = eax;
        }
      }
      {
        const eax = uint16(mouseY);
        this.rubberBandEndY = eax;
        if (eax < this.mapViewTop) {
          this.rubberBandEndY = this.mapViewTop;
        }
      }
      {
        const eax = (this.mapViewTop + this.mapViewHeight) | 0;
        if (eax < this.rubberBandEndY) {
          this.rubberBandEndY = eax;
        }
      }
      {
        const eax = this.rubberBandStartX;
        const c = this.rubberBandEndX;
        if (eax > c) {
          this.rubberBandStartX = c;
          this.rubberBandEndX = eax;
        }
      }
      {
        const eax = this.rubberBandStartY;
        const c = this.rubberBandEndY;
        if (eax > c) {
          this.rubberBandStartY = c;
          this.rubberBandEndY = eax;
        }
      }
      // convert from screen to map coordinates (+ scroll - view origin)
      this.rubberBandStartX = (this.rubberBandStartX + ((this.scrollX - this.mapViewLeft) | 0)) | 0;
      this.rubberBandEndX = (this.rubberBandEndX + ((this.scrollX - this.mapViewLeft) | 0)) | 0;
      this.rubberBandStartY = (this.rubberBandStartY + ((this.scrollY - this.mapViewTop) | 0)) | 0;
      this.rubberBandEndY = (this.rubberBandEndY + ((this.scrollY - this.mapViewTop) | 0)) | 0;
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // _abi.md §8 proven: sub_413350 0x41356a, pushes 0x413553/0x413555).
      const edi = this.world.getCategoryList(3);
      let ebx = edi.seek(4, 0);
      if (ebx !== 0) {
        // var_10 = &this->+0x8d0 (0x413576..0x41357c); [var_10] is re-read at each use below
        const screenY = localRef(0);                       // [ebp-0x1c]: written by sub_414a30 before it is read
        const screenX = localRef(0);                       // [ebp-0x20]: written by sub_414a30 before it is read
        do {
          // call sub_414a30. The two pointers pushed before vt+0x60 are
          // sub_414a30's 2nd/3rd args (_abi.md §8 proven: sub_413350 0x413591, pushes 0x413582/0x413586).
          const eax = ebx.getPosition();
          this.cellToScreen(eax, screenX, screenY);
          if (this.rubberBandStartX < screenX.get()
              && this.rubberBandEndX > screenX.get()
              && this.rubberBandStartY < screenY.get()
              && ((ebx.getPickHeight() + this.rubberBandEndY) | 0) > screenY.get()
              && ebx.getUnitType() !== 7) {
            if (selectedAny !== 0) {
              this.toggleObjectSelection(ebx);
            } else {
              selectedAny = 1;
              this.selectOnly(ebx);
            }
          }
          ebx = edi.seek(5, 0);
        } while (ebx !== 0);
      }
      this.rubberBandState = 0;
      return 0;
    }

    // Original: sub_413a04 at 0x413a04
    // thiscall (this = CGameScreen, s0 = x (low word), s1 = y (low word)), ret 8.
    // Mouse move: forwards to an open sub-window, else updates the cursor zone (+0x940), the hovered HUD
    // button (+0x890), the rubber band (+0x8cc/+0x8d8/+0x8dc) and the edge-scroll flags (+0x924/+0x928).
    // The only caller (sub_41adb0 0x41b9e7) ignores eax; the port returns the eax value the original leaves.
    /** Mouse move: updates cursor zone, hovered button, rubber band and edge-scroll flags. */
    onMouseMove(mouseX: number, mouseY: number) {
      const mx = uint16(mouseX);
      const ecx0 = this.infoWindow;
      if (ecx0 !== 0) {
        return ecx0.updateHoveredButton(mx, mouseY);
      }
      if (this.allyWindow !== 0) {
        return this.allyWindow.handleMouseMove(mx, mouseY);
      }
      if (this.messageSendWindow !== 0) {
        return this.messageSendWindow.handleMouseMove(mx, mouseY);
      }
      if (this.rankWindow !== 0) {
        return this.rankWindow.handleMouseMove(mx, mouseY);
      }
      if (this.moneyWindow !== 0) {
        return this.moneyWindow.handleMouseMove(mx, mouseY);
      }
      if (this.hoveredMenuButton > -1) {
        this.hoveredMenuButton = 0;
        const y = uint16(mouseY);                              // movzx edx/ecx, word [ebp+0xc] (re-read at each test)
        // zone 1 = rect [0x476c58] x1, [0x476c5c] y1, [0x476c60] x2, [0x476c64] y2
        //   (cmp jl / jg: inclusive bounds, signed)
        if (!(mx < ro_i32(0x476c58)) && !(mx > ro_i32(0x476c60))
            && !(y < ro_i32(0x476c5c)) && !(y > ro_i32(0x476c64))) {
          this.hoveredMenuButton = 1;
        }
        // zone 2 = rect [0x476c68], [0x476c6c], [0x476c70], [0x476c74]
        if (!(mx < ro_i32(0x476c68)) && !(mx > ro_i32(0x476c70))
            && !(y < ro_i32(0x476c6c)) && !(y > ro_i32(0x476c74))) {
          this.hoveredMenuButton = 2;
        }
        // zone 3 = rect [0x476c78], [0x476c7c], [0x476c80], [0x476c84]
        if (!(mx < ro_i32(0x476c78)) && !(mx > ro_i32(0x476c80))
            && !(y < ro_i32(0x476c7c)) && !(y > ro_i32(0x476c84))) {
          this.hoveredMenuButton = 3;
        }
        // zone 4 = rect [0x476c88], [0x476c8c], [0x476c90], [0x476c94]
        if (!(mx < ro_i32(0x476c88)) && !(mx > ro_i32(0x476c90))
            && !(y < ro_i32(0x476c8c)) && !(y > ro_i32(0x476c94))) {
          this.hoveredMenuButton = 4;
        }
        // zone 5 = rect [0x476c98], [0x476c9c], [0x476ca0], [0x476ca4]
        if (!(mx < ro_i32(0x476c98)) && !(mx > ro_i32(0x476ca0))
            && !(y < ro_i32(0x476c9c)) && !(y > ro_i32(0x476ca4))) {
          this.hoveredMenuButton = 5;
        }
        // zone 6 = rect [0x476c48], [0x476c4c], [0x476c50], [0x476c54]
        if (!(mx < ro_i32(0x476c48)) && !(mx > ro_i32(0x476c50))
            && !(y < ro_i32(0x476c4c)) && !(y > ro_i32(0x476c54))) {
          this.hoveredMenuButton = 6;
        }
        // zone 7 = rect [0x476ca8], [0x476cac], [0x476cb0], [0x476cb4]
        if (!(mx < ro_i32(0x476ca8)) && !(mx > ro_i32(0x476cb0))
            && !(y < ro_i32(0x476cac)) && !(y > ro_i32(0x476cb4))) {
          this.hoveredMenuButton = 7;
        }
      }
      if (this.isSyncWindowShown !== 0 || this.isBannerShown !== 0) {
        return; // eax not set: original returns caller's stale eax (0x413dc9..0x413dcf; no eax write since entry)
      }
      let eax;
      this.tooltipButtonIndex = -1;
      const cursorY = uint16(mouseY);
      let ebx = 0;
      do {
        eax = this.hudButtons[ebx].containsPoint(this.sprites, mx, cursorY, 0);
        if (eax !== 0) {
          this.tooltipButtonIndex = ebx;
        }
        ebx = (ebx + 1) | 0;
      } while (ult(ebx, 6));
      ebx = 6;
      // hudButtons (+0x20)[6], §12g
      const cursorY2 = uint16(mouseY);
      do {
        eax = this.hudButtons[ebx].containsPoint(this.sprites, mx, cursorY2, 0);
        if (eax !== 0) {
          this.tooltipButtonIndex = ebx;
        }
        ebx = (ebx + 1) | 0;
      } while (ult(ebx, 0x12));
      if (this.activeSlider > -1) {
        ebx = (mx - ro_i32(0x476bf8)) | 0;
        if (ebx < 0) {
          ebx = 0;
        }
        const c = (ro_i32(0x476c00) - ro_i32(0x476bf8)) | 0;
        if (c < ebx) {
          ebx = c;
        }
        this.sliderValues[this.activeSlider] = ebx;
        eax = this.rebalanceSliders(this.activeSlider, 1);
      }
      let edx = this.mapViewLeft;
      // inside the view rectangle?
      let inView = false;
      if (!(mx < edx)) {
        edx = (edx + this.mapViewWidth) | 0;
        if (!(edx <= mx)) {
          edx = uint16(mouseY);
          eax = this.mapViewTop;
          if (!(edx < eax)) {
            eax = (eax + this.mapViewHeight) | 0;
            if (!(eax <= edx)) {
              inView = true;
            }
          }
        }
      }
      if (inView) {
        // (the original subtracts y from the x end point +0x8d8 here; ported as written)
        ebx = (this.rubberBandEndX - uint16(mouseY)) | 0;
        eax = (this.rubberBandStartX - mx) | 0;
        if (eax < 0) {
          eax = (-eax) | 0;
        }
        if (ebx < 0) {
          ebx = (-ebx) | 0;
        }
        if (this.rubberBandState > 0 && eax > 5 && ebx > 5) {
          this.rubberBandState = 2;
          this.rubberBandEndX = mx;
          this.rubberBandEndY = uint16(mouseY);
        }
      } else {
        if (this.rubberBandState === 2) {
          this.rubberBandEndX = mx;
          if (mx < this.mapViewLeft) {
            this.rubberBandEndX = this.mapViewLeft;
          }
          {
            const c = (this.mapViewLeft + this.mapViewWidth) | 0;
            if (c < this.rubberBandEndX) {
              this.rubberBandEndX = c;
            }
          }
          {
            const c = uint16(mouseY);
            this.rubberBandEndY = c;
            if (c < this.mapViewTop) {
              this.rubberBandEndY = this.mapViewTop;
            }
          }
          {
            const c = (this.mapViewTop + this.mapViewHeight) | 0;
            if (c < this.rubberBandEndY) {
              this.rubberBandEndY = c;
            }
          }
        } else {
          this.rubberBandState = 0;
        }
      }
      this.edgeScrollDirX = -1;
      this.edgeScrollDirY = -1;
      if (!(mx > 1)) {
        this.edgeScrollDirX = 0;
      } else if (!(mx < 0x31e)) {
        this.edgeScrollDirX = 1;
      }
      if (!(uint16(mouseY) > 1)) {
        this.edgeScrollDirY = 0;
      } else if (!(uint16(mouseY) < 0x256)) {
        this.edgeScrollDirY = 1;
      }
      return eax;
    }

    // Original: sub_413ea2 at 0x413ea2
    // thiscall (this = CGameScreen, s0 = x (low word), s1 = y (low word)), ret 8 (0x414018).
    // Right-button press: when no sub-window is open, orders the selected units to the clicked target
    // (an object hit in the map view, or a map cell clicked on the minimap rectangle [0x476ba8..0x476bb4]).
    // The only caller (sub_41adb0 0x41b9bb) ignores eax; the port returns the eax value the original leaves.
    /** Right-click: orders the selected units to the clicked map object or minimap cell. */
    onRightButtonDown(mouseX: number, mouseY: number) {
      let shiftHeld = 0;
      let retVal = GetKeyState(0x10);
      retVal = int16(retVal) >>> 16;
      if (uint16(retVal) !== 0) {
        shiftHeld = 1;
      }
      // any sub-window open -> 0x414012
      if (this.infoWindow !== 0) return retVal;
      if (this.allyWindow !== 0) return retVal;
      if (this.messageSendWindow !== 0) return retVal;
      if (this.rankWindow !== 0) return retVal;
      if (this.isSyncWindowShown !== 0) return retVal;
      if (this.isBannerShown !== 0) return retVal;
      if (this.moneyWindow !== 0) return retVal;
      retVal = uint16(mouseX);
      if (!(retVal < ro_i32(0x476ba8)) && !(retVal > ro_i32(0x476bb0))
          && !(uint16(mouseY) < ro_i32(0x476bac)) && uint16(mouseY) <= ro_i32(0x476bb4)) {
        // click on the minimap rectangle [0x476ba8 left, 0x476bac top, 0x476bb0 right, 0x476bb4 bottom]
        // copy the rectangle to locals
        const rectLeft = ro_i32(0x476ba8);
        const rectTop = ro_i32(0x476bac);
        const rectRight = ro_i32(0x476bb0);
        const rectBottom = ro_i32(0x476bb4);
        const big = int16(this.world.getMapWidth()) > 0x64;
        let cellX;                                         // word [ebp-0x40]: target cell x
        let cellY;                                         // word [ebp-0x3e]: target cell y
        let esi;
        let mapSpan;
        if (!big) {
          mapSpan = int16(this.world.getMapWidth());
          mapSpan = (mapSpan + int16(this.world.getMapHeight())) | 0;
          const marginX = ((((rectRight - rectLeft) | 0) - mapSpan) | 0) / 2 | 0;
          esi = uint16(mouseY);
          // add eax, var_34
          retVal = ((((((rectBottom - rectTop) | 0) - mapSpan) | 0) / 2 | 0) + rectTop) | 0;
          esi = (esi - retVal) | 0;
          const relX = (uint16(mouseX) - ((marginX + rectLeft) | 0)) | 0;
          if (relX >= mapSpan) return retVal;
          if (esi >= mapSpan) return retVal;
          if (int16(this.world.getMapHeight()) > esi) {
            let c = (int16(this.world.getMapHeight()) - esi) | 0;
            c = (((relX - c) | 0) / 2) | 0;
            retVal = (esi - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          } else {
            const overflow = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
            const t = this.world.getMapHeight();
            const c = (((relX - overflow) | 0) / 2) | 0;
            // sub_414cf0's full eax
            // UNVERIFIED: the upper 16 bits of sub_414cf0's eax are the high half of the CWorld pointer
            // (0x414cd4..0x414cfa only load ax); only the low word is stored below, but the value left in eax
            // (returned at 0x414012 on the following early exits) has unrepresentable upper bits.
            retVal = (t - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          }
          // shared tail below (ebp-0x24 holds this+0x8b8 there)
        } else {
          mapSpan = int16(this.world.getMapWidth());
          const marginX = ((((rectRight - rectLeft) | 0) - mapSpan) | 0) / 2 | 0;
          esi = uint16(mouseY);
          // add eax, var_34
          retVal = ((((((rectBottom - rectTop) | 0) - mapSpan) | 0) / 2 | 0) + rectTop) | 0;
          esi = (esi - retVal) | 0;
          let relX = (uint16(mouseX) - ((marginX + rectLeft) | 0)) | 0;
          if (relX >= mapSpan) return retVal;
          if (esi >= mapSpan) return retVal;
          relX = (relX + relX) | 0;
          esi = (esi + esi) | 0;
          if (int16(this.world.getMapHeight()) > esi) {
            let c = (int16(this.world.getMapHeight()) - esi) | 0;
            c = (((relX - c) | 0) / 2) | 0;
            retVal = (esi - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          } else {
            const overflow = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
            const t = this.world.getMapHeight();
            const c = (((relX - overflow) | 0) / 2) | 0;
            // sub_414cf0's full eax
            // UNVERIFIED: upper 16 bits of sub_414cf0's eax are the high half of the CWorld pointer (see above);
            // only the low word is stored, but eax returned on the following early exits has wrong upper bits.
            retVal = (t - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          }
          // same tail as 0x414139..0x414178 (ebp-0x20 holds this+0x8b8 there)
        }
        retVal = setLo16(retVal, cellX);
        if (cellX < 0) return retVal;
        if (cellY < 0) return retVal;
        retVal = this.world.getMapWidth();
        // UNVERIFIED: on this exit the original's eax upper 16 bits are the high half of the CWorld pointer.
        if (int16(retVal) <= cellX) return retVal;
        retVal = this.world.getMapHeight();
        // UNVERIFIED: on this exit the original's eax upper 16 bits are the high half of the CWorld pointer.
        if (int16(retVal) <= cellY) return retVal;
        // CObList vt+0x0
        esi = this.selectionList.seek(4, 0);
        if (esi !== 0) {
          if (esi.isMobileObject() !== 0) {
            // word x at -0x40, word y at -0x3e
            const cell = this.world.getCellObjectId(pack16(cellX, cellY));
            this.markedObject = this.world.getObjectById(cell);
            this.markerAnimFrame = 0;
          }
        }
        if (esi === 0) {
          return 0;
        }
        // [ebp-0x24]/[ebp-0x20] = this+0x8b8
        do {
          // stays on the stack through sub_43ab00 (ret 4) and the
          // world vt+0x4 call (ret 4) and becomes vt+0xc8's 2nd arg (_abi.md §8 proven: sub_413ea2 0x4141ff, 0x4143cb).
          const cell = this.world.getCellObjectId(pack16(cellX, cellY));
          const target = this.world.getObjectById(cell);
          esi.issueOrderOnTarget(target, shiftHeld);
          // CObList vt+0x0
          esi = this.selectionList.seek(5, 0);
        } while (esi !== 0);
        return 0;
      }
      // inside the view rectangle? (cmp jl / jle, signed)
      let ecx = this.mapViewLeft;
      if (retVal < ecx) return retVal;
      ecx = (ecx + this.mapViewWidth) | 0;
      if (ecx <= retVal) return retVal;
      ecx = uint16(mouseY);
      let edx = this.mapViewTop;
      if (ecx < edx) return retVal;
      edx = (edx + this.mapViewHeight) | 0;
      if (edx <= ecx) return retVal;
      if (int16(this.armedButtonIndex) !== -1) return retVal;
      const clickedObj = this.findObjectAtScreen(retVal, uint16(mouseY), 0);
      if (clickedObj === 0) {
        return 0;
      }
      // CObList vt+0x0
      let esi = this.selectionList.seek(4, 0);
      if (esi !== 0) {
        if (esi.isMobileObject() !== 0) {
          this.markedObject = clickedObj;
          this.markerAnimFrame = 0;
        }
      }
      if (esi === 0) {
        return 0;
      }
      do {
        esi.issueOrderOnTarget(clickedObj, shiftHeld);
        // CObList vt+0x0
        esi = this.selectionList.seek(5, 0);
      } while (esi !== 0);
      return 0;
    }

    // Original: sub_4143e8 at 0x4143e8
    // __thiscall (ecx = this, s0 = flags dword (tested as al and as byte +1), s1 = game object), ret 8 (0x4144a9/0x4144df).
    /** On object-change message: drops it from selection/groups by flags and may notify the network. */
    handleObjectNotification(flags: any, object: any) {
      let retVal = flags;
      if ((retVal & 0x48) !== 0) {
        this.deselectObject(object);
        retVal = flags;
        if ((retVal & 8) !== 0) {
          let groupOffset = 0;                                  // byte offset into +0x948
          do {
            // same element, index var_c/0x14
            const group = this.unitGroups[(groupOffset / 0x14) | 0];
            let obj = group.seek(4, 0);     // CObList vt+0x0
            retVal = obj;
            if (obj !== 0) {
              do {
                if (obj === object) {
                  const groupIdx = (groupOffset / 0x14) | 0;
                  // CObList vt+0xc
                  const hitGroup = this.unitGroups[groupIdx];
                  return hitGroup.removeCurrent();
                }
                // CObList vt+0x0
                obj = group.seek(5, 0);
                retVal = obj;
              } while (obj !== 0);
            }
            groupOffset = groupOffset + 0x14;
          } while (ult(groupOffset, 0xc8));
        }
      }
      if ((byteN(flags, 1) & 0x10) !== 0) {
        this.notifyFlag910 = 1;
        retVal = G.data_477994.getCommObject();
        const obj = retVal;
        if (obj !== 0) {
          const r = object.getPlayerNumber();
          retVal = obj.vt3c(r);
        }
      }
      return retVal;
    }

    // Original: sub_4144e2 at 0x4144e2
    // __thiscall (ecx = this, s0 = game object), ret 4 (0x41457b). Removes s0 from the selection list +0x8b8 if present.
    /** Removes the object from the selection list if present, resetting state when it becomes empty. */
    deselectObject(object: CCharacter) {
      const selList = this.selectionList;
      let item = selList.seek(4, 0);           // CObList vt+0x0
      if (item !== 0 && object !== item) {
        do {
          item = selList.seek(5, 0);
        } while (item !== 0 && object !== item);
      }
      if (item === 0) {
        return 0;                                         // last list call result
      }
      object.setSelected(0);
      // CObList vt+0xc
      this.selectionList.removeCurrent();
      // CList of +0x8b8
      const count = this.selectionList.field_0x4.getCount();
      if (int16(count) >= 1) {
        return count;
      }
      this.armedButtonIndex = -1;
      return G.data_477994.setCursor(0);
    }

    // Original: sub_414683 at 0x414683
    // __thiscall (ecx = this, s0, s1 = button index 0..17, s2, s3, s4), ret 0x14 (0x4146d9). Forwards s0, s2, s3, s4 to
    // sub_402374 on HUD button s1, addressing the 18-button array at +0x20 (§12g; UIObjectsBig.md "Quirk").
    /** Sets command, sprite, tooltip text and hotkey of HUD button buttonIndex (0..17). */
    setHudButton(commandCode: number, buttonIndex: number, spriteIndex: number, text: any, hotkey: number) {
      const btnIndex = buttonIndex | 0;
      if (btnIndex < 6) {
        // UNVERIFIED: a negative index addresses memory before +0x20 in the original (not representable; the element
        // lookup below yields undefined and the call throws).
        this.hudButtons[btnIndex].setCommand(commandCode, spriteIndex, text, hotkey);
      }
      if (btnIndex > 5 && btnIndex < 0x12) {
        // same pushes; element ebx of the 18-button array
        this.hudButtons[btnIndex].setCommand(commandCode, spriteIndex, text, hotkey);
      }
      return; // eax not set: original returns caller's stale eax (0x4146d5..0x4146d9; _abi.json returns "none")
    }

    // Original: sub_4146e0 at 0x4146e0
    // __thiscall (ecx = this, s0 = game object or 0), ret 4 (0x414734). Empties the selection list +0x8b8 (deselecting
    // each object), then selects s0 alone if non-null; sets +0xa10 = -1.
    /** Empties the selection list (deselecting each object), then selects the object alone if non-null. */
    selectOnly(object: CMapObject | 0) {
      const selection = this.selectionList;
      let retVal = selection.seek(4, 0);           // CObList vt+0x0
      let obj = retVal;
      if (obj !== 0) {
        do {
          obj.setSelected(0);
          selection.removeCurrent();                           // CObList vt+0xc
          retVal = selection.seek(4, 0);
          obj = retVal;
        } while (obj !== 0);
      }
      if (object !== 0) {
        object.setSelected(1);
        // CObList vt+0x4
        retVal = this.selectionList.insert(8, object);
      }
      this.selectedGroupNumber = -1;
      return retVal;
    }

    // Original: sub_414760 at 0x414760
    // __thiscall (ecx = this, s0 = mode flag), ret 4 (0x414852). Creates the info window +0xaf0 (CInfoWindow, 0x6c4)
    // unless one exists; deletes it again if its init (sub_447c10) fails. No return value (_abi.json returns "none").
    /** Creates and initialises the info window +0xaf0 unless one exists; deletes it if init fails. */
    openInfoWindow(mode: number) {
      if (this.infoWindow !== 0) {
        return; // eax not set: original returns caller's stale eax (0x41484d..0x414852)
      }
      if (mode !== 0) {
        let wnd = new CInfoWindow();
        const t = G.data_477994.getConfig();
        const episode = t.getCurrentEpisode();
        // read-only int32 table, _globals.json 0x476cb8; stored to CInfoWindow+0x6c0
        const s_a0 = ro_i32((0x476cb8 + Math.imul(episode, 4)) | 0);
        // pops 5, 0x55; ret 8
        const str = G.data_4a0cc0.getString(5, 0x55);
        // stack-sharing: its s1 = 1 (push @0x4147a7),
        // s2 = table value (push @0x4147a0) are the slots left over from the sub_467000 call.
        wnd = wnd.initTipWindow(str, 1, s_a0);
        this.infoWindow = wnd;
      } else {
        let wnd = new CInfoWindow();
        const str = G.data_4a0cc0.getString(5, 0x55);
        // stack-sharing: its s1 = 1 (push @0x4147dc)
        // is the slot left over from the sub_467000 call.
        wnd = wnd.initInfoWindow(str, 1);
        this.infoWindow = wnd;
      }
      if (this.infoWindow !== 0) {
        const s = G.data_477994.getDirectDraw();
        if (this.infoWindow.openInfoWindow(s) !== 0) {
          return; // eax not set by this function's epilogue: stale eax (0x41484d..0x414852; _abi.json returns "none")
        }
      }
      const oldWnd = this.infoWindow;
      if (oldWnd !== 0) {
        if (oldWnd !== 0) {
          oldWnd.releaseSurface();                                // CInfoWindow cleanup
          crtOperatorDelete(this.infoWindow);
        }
      }
      this.infoWindow = 0;
      return; // eax not set: original returns caller's stale eax (0x41484d..0x414852; _abi.json returns "none")
    }

    // Original: sub_414a30 at 0x414a30
    // __thiscall (ecx = this, s0 = packed cell (x = lo16, y = hi16), s1 = out screen x, s2 = out screen y), ret 0xc
    // (0x414a91). Cell -> screen projection. s1/s2 are mem.js refs.
    /** Projects a packed map cell to screen coordinates written into outX/outY. */
    cellToScreen(cell: number, outX: Ref, outY: Ref) {
      let coord = int16(this.world.getHalfMapWidth());
      coord = Math.imul(coord, ro_i32(0x476b08));             // ro int32, init 40
      const cellX = int16(cell);
      let term = Math.imul(cellX, ro_i32(0x476b10));
      coord = (coord + term) | 0;
      const cellY = highInt16(cell);
      term = Math.imul(cellY, ro_i32(0x476b10));
      coord = (coord - term) | 0;
      outX.set(coord);
      coord = cellX + cellY;
      coord = Math.imul(coord, ro_i32(0x476b14));             // ro int32, init 10
      coord = (coord + ro_i32(0x476b0c)) | 0;                 // ro int32, init 20
      outY.set(coord);
      return coord;
    }

    // Original: sub_414a94 at 0x414a94
    // __thiscall (ecx = this, s0 = screen x, s1 = screen y, s2 = out packed cell), ret 0xc (0x414b0e). Screen -> cell
    // projection. s2 is a mem.js ref to a dword whose word +0 is x and word +2 is y.
    /** Projects a screen point to a packed map cell written into outCell. */
    screenToCell(screenX: number, screenY: number, outCell: Ref) {
      let acc = int16(this.world.getHalfMapWidth());
      acc = Math.imul(acc, ro_i32(0x476b0c));             // ro int32, init 20
      const push1 = acc;
      let diff = screenY;
      acc = screenX;
      // signed s0 / 2, truncating toward zero
      acc = ((acc - (acc >> 31)) | 0) >> 1;
      diff = (diff - acc) | 0;
      acc = push1;
      acc = (acc + diff) | 0;
      acc = idiv32(acc, ro_i32(0x476b0c), 0x414ac7);
      outCell.set(setHi16(outCell.get(), acc));
      acc = int16(acc);
      acc = Math.imul(acc, ro_i32(0x476b0c));
      const push2 = acc;
      acc = int16(this.world.getHalfMapWidth());
      acc = Math.imul(acc, ro_i32(0x476b08));             // ro int32, init 40
      diff = screenX;
      diff = (diff - acc) | 0;
      acc = push2;
      acc = (acc + diff) | 0;
      acc = (acc + ro_i32(0x476b14)) | 0;                 // ro int32, init 10
      acc = idiv32(acc, ro_i32(0x476b0c), 0x414b01);
      outCell.set(setLo16(outCell.get(), acc));
      return acc;
    }

    // Original: sub_408df0 at 0x408df0
    // __thiscall (ecx = this, s0 = text), ret 4 (0x408e1b). Copies the banner text to +0xa44 and sets +0xa40 = 1.
    /** Copies the banner text into +0xa44 and sets the banner-visible flag +0xa40. */
    setBannerText(text: any) {
      // UNVERIFIED: original can overflow +0xa44 (char[0x50]) here (unbounded strcpy)
      strcpy(this.bannerText, text);
      this.isBannerShown = 1;
      return this;
    }

    // Original: sub_40f2b7 at 0x40f2b7
    // thiscall (this, s0), ret 4 (0x40f505). With no text widget (+0x93c) and s0 == 0 it creates and shows the
    // text-entry CTextWidget; otherwise it closes the widget and, when s0 == 0 and the text is not empty, sends the
    // text as CPacket(s) through the object returned by sub_408e80 (vt+0x28). +0xa18 is the text-entry mode.
    /** Opens the chat widget, or closes it and sends the typed text as chat packet(s) unless cancelled. */
    toggleChatEntry(cancel: any) {
        const comm = G.data_477994.getCommObject();
        if (comm === 0) {
            return 0;
        }

        if (this.textEntryWidget === 0) {
            if (cancel !== 0) {
                return fieldPtr(this, 0x93c);
            }
            let ebx = new CTextWidget().initTextWidget();
            this.textEntryWidget = ebx;
            if (ebx === 0) {
                return fieldPtr(this, 0x93c);
            }
            ebx.initLayout(0x65, 0x56, (ro_i32(0x476bac) - 0x1e) | 0, 0x26c, 3, 0xa);
            this.textEntryWidget.setFocused(1);
            G.data_477994.setFocusedWidget(this.textEntryWidget);
            this.textEntryMode = 0;
            return this;                                      // 0x40f36b -> 0x40f4ff: eax = this (0x40f35c)
        }

        G.data_477994.setFocusedWidget(0);
        const text = this.textEntryWidget.getText();
        // [ebp-0xa4] char buffer for sprintf; its extent ends at the next local [ebp-0x2c] (0x78 bytes, frame layout)
        const msgBuffer = new Int8Array(0x78);
        let packet: any = 0;                                            // edi: set on every path below before it is read
        if (cancel === 0 && cbyte(text, 0) !== 0) {
            if (!(int16(this.textEntryMode) > 0)) {
                let ebx = new CPacket().initPacket();
                packet = ebx;
                if (ebx !== 0) {
                    ebx.writeChatMessage(G.data_477994.getConfig().getPlayerName(), text);
                    if (comm.sendPacket(ebx) === 0) {
                        // 0x40f40e -> 0x40f4b5: test edi, edi; je 0x40f4c1
                        if (packet !== 0) {
                            packet.destroy(1);
                        }
                    }
                }
            } else {
                // sprintf; cdecl, cleaned by add esp, 0x10 at 0x40f456
                sprintf(msgBuffer, 0x476f90, int16(this.textEntryMode), text);
                let chatPacket = new CPacket().initPacket();
                packet = chatPacket;
                if (chatPacket !== 0) {
                    chatPacket.writeTargetedChatMessage(G.data_477994.getConfig().getPlayerName(), msgBuffer);
                    // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
                    const players = this.world.getCategoryList(2);
                    let ebx: any = players.seek(4, 0);
                    if (ebx !== 0) {
                        // var_24 = &this->+0xa18; var_20 = &this->+0x8b4
                        do {
                            let esi2: any = 0;
                            const mode = int16(this.textEntryMode);
                            if (mode === 0) {
                                if ((ebx.getMessageGroup() & 0xffff) === 0) {
                                    esi2 = 1;
                                }
                            } else if (mode === 9) {
                                if ((ebx.getMessageGroup() & 0xffff) === 1 && ebx.isAlive() !== 0) {
                                    esi2 = 1;
                                }
                            } else if (mode === 0xb) {
                                if ((ebx.getMessageGroup() & 0xffff) === 2 && ebx.isAlive() !== 0) {
                                    esi2 = 1;
                                }
                            } else if (mode === 0xc) {
                                if ((ebx.getMessageGroup() & 0xffff) === 3 && ebx.isAlive() !== 0) {
                                    esi2 = 1;
                                }
                            }
                            if (this.world.getLocalPlayer() === ebx) {
                                esi2 = 1;
                            }
                            if (esi2 !== 0 && packet.appendChatRecipientId(ebx.getPlayerNumber()) === 0) {
                                let cont = 0;                   // 1 = go on at 0x40f6a0
                                if (comm.sendPacket(packet) !== 0) {
                                    let esi3 = new CPacket().initPacket();
                                    packet = esi3;
                                    if (packet === 0) {
                                        // same cleanup as 0x40f4c1
                                        const p = this.textEntryWidget;
                                        if (p !== 0) {
                                            p.destructTextBox();
                                            crtOperatorDelete(this.textEntryWidget);
                                        }
                                        this.textEntryWidget = 0;
                                        this.textEntryMode = -1;
                                        return this;
                                    }
                                    esi3.writeTargetedChatMessage(G.data_477994.getConfig().getPlayerName(), msgBuffer);
                                    if (esi3.appendChatRecipientId(ebx.getPlayerNumber()) !== 0) {
                                        cont = 1;
                                    }
                                }
                                if (!cont) {
                                    if (packet !== 0) {
                                        packet.destroy(1);
                                    }
                                    const p = this.textEntryWidget;
                                    if (p !== 0) {
                                        p.destructTextBox();
                                        crtOperatorDelete(this.textEntryWidget);
                                    }
                                    this.textEntryWidget = 0;
                                    this.textEntryMode = -1;
                                    return this;
                                }
                            }
                            ebx = players.seek(5, 0);
                        } while (ebx !== 0);
                    }
                    if (packet !== 0 && comm.sendPacket(packet) === 0) {
                        if (packet !== 0) {
                            packet.destroy(1);
                        }
                    }
                }
            }
        }

        const p = this.textEntryWidget;
        if (p !== 0) {
            p.destructTextBox();
            crtOperatorDelete(this.textEntryWidget);
        }
        this.textEntryWidget = 0;
        this.textEntryMode = -1;
        return this;
    }

    // Original: sub_410080 at 0x410080
    // __thiscall (ecx = this, s0 = message object used as ecx of sub_443dc2), ret 4 (0x41010c).
    // Splits the message into two strings (sub_443dc2); on success formats "%s: %s" and appends it as a kind-4
    // message with position (-1,-1) via sub_40ffd0. Returns sub_443dc2's 0 or sub_40ffd0's result.
    /** Parses a chat packet into sender and text and appends "sender: text" to the message log. */
    addChatPacketMessage(packet: any) {
      // Stack char buffers (§12b raw byte buffers): [ebp-0xa4] up to the next local [ebp-0x70] (0x34 bytes),
      // [ebp-0x70] up to [ebp-0x4] (0x6c bytes), [ebp-0x13c] up to [ebp-0xa4] (0x98 bytes).
      const sender = new Int8Array(0x34);
      const chatText = new Int8Array(0x6c);
      const msgBuffer = new Int8Array(0x98);
      const localPlayer = this.world.getLocalPlayer();
      let res = localPlayer.getPlayerNumber();
      // call sub_443dc2. Stack-sharing (_abi.md §8, proven): its s1/s2 are the
      // pushes 0x41009a (&[ebp-0xa4]) and 0x410093 (&[ebp-0x70]) made before sub_43c184 / vt+0x88.
      // UNVERIFIED: sub_443dc2 copies unbounded substrings into the two buffers (can overflow them).
      res = packet.readTargetedChatMessage(res, sender, chatText);
      if (res === 0) {
        return res;
      }
      res = -1;
      const posLo = res & 0xffff;
      const posHi = res & 0xffff;
      // (sprintf; its 4 slots are cleaned by the add esp, 0x10 @0x410105)
      // UNVERIFIED: original can overflow [ebp-0x13c] here (unbounded sprintf)
      sprintf(msgBuffer, 0x4770c2, sender, chatText);
      // packed var_4 | var_2<<16
      res = this.addMessage(4, msgBuffer, pack16(posLo, posHi));
      return res;
    }

    // Original: sub_410ae5 at 0x410ae5
    // __thiscall (ecx = this, s0 = key code, read as int16), ret 4 (0x410ec0). In network games with no text entry
    // active (+0xa18 < 0), keys 9 / 0xb / 0xc open the CTextWidget +0x93c addressed to the first other active
    // player of kind 1 / 2 / 3 (world list 2), and store the key in +0xa18.
    /** In network games opens the chat widget addressed to a player chosen by key 9/0xb/0xc. */
    openPrivateChatEntry(keyCode: any) {
      let retVal = G.data_477994.getCommObject();
      if (retVal === 0) {
        return retVal;
      }
      if (!(int16(this.textEntryMode) < 0)) {
        return retVal;
      }
      retVal = int16(keyCode);
      if (retVal === 9) {
        // case 0x9: 0x410b31: cmp dword [edi+0x93c], 0x0; jne 0x410eba
        if (this.textEntryWidget !== 0) {
          return retVal;
        }

        const players = this.world.getCategoryList(2);
        // call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x410b40 (4) and 0x410b3e (0).
        let obj = players.seek(4, 0);
        retVal = obj;
        if (obj !== 0) {
          let found = false;
          retVal = obj.getMessageGroup();
          if ((retVal & 0xffff) === 1) {
            retVal = obj.isAlive();
            if (retVal !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              obj = players.seek(5, 0);
              retVal = obj;
              if (obj === 0) break;
              retVal = obj.getMessageGroup();
              if ((retVal & 0xffff) !== 1) continue;
              retVal = obj.isAlive();
              if (retVal !== 0) break;
            }
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        retVal = this.world.getLocalPlayer();
        if (retVal === obj) {
          for (;;) {
            obj = players.seek(5, 0);
            retVal = obj;
            if (obj === 0) break;
            retVal = obj.getMessageGroup();
            if ((retVal & 0xffff) !== 1) continue;
            retVal = obj.isAlive();
            if (retVal !== 0) break;
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        obj = new CTextWidget().initTextWidget();
        retVal = obj;
        this.textEntryWidget = obj;
        if (obj === 0) {
          return retVal;                                       // operator new / ctor result
        }

        obj.initLayout(0x5f, 0x64, (ro_i32(0x476bac) + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);
        retVal = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 9;
        return retVal;
      } else if (retVal === 0xb) {
        // case 0xb: 0x410c63: cmp dword [edi+0x93c], 0x0; jne 0x410eba
        if (this.textEntryWidget !== 0) {
          return retVal;
        }

        const players = this.world.getCategoryList(2);
        // call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x410c72 (4) and 0x410c70 (0).
        let obj = players.seek(4, 0);
        retVal = obj;
        if (obj !== 0) {
          let found = false;
          retVal = obj.getMessageGroup();
          if ((retVal & 0xffff) === 2) {
            retVal = obj.isAlive();
            if (retVal !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              obj = players.seek(5, 0);
              retVal = obj;
              if (obj === 0) break;
              retVal = obj.getMessageGroup();
              if ((retVal & 0xffff) !== 2) continue;
              retVal = obj.isAlive();
              if (retVal !== 0) break;
            }
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        retVal = this.world.getLocalPlayer();
        if (retVal === obj) {
          for (;;) {
            obj = players.seek(5, 0);
            retVal = obj;
            if (obj === 0) break;
            retVal = obj.getMessageGroup();
            if ((retVal & 0xffff) !== 2) continue;
            retVal = obj.isAlive();
            if (retVal !== 0) break;
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        obj = new CTextWidget().initTextWidget();
        retVal = obj;
        this.textEntryWidget = obj;
        if (obj === 0) {
          return retVal;                                       // operator new / ctor result
        }

        obj.initLayout(0x5f, 0x69, (ro_i32(0x476bac) + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);
        retVal = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0xb;
        return retVal;
      } else if (retVal === 0xc) {
        // case 0xc: 0x410d95: cmp dword [edi+0x93c], 0x0; jne 0x410eba
        if (this.textEntryWidget !== 0) {
          return retVal;
        }

        const players = this.world.getCategoryList(2);
        // call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x410da4 (4) and 0x410da2 (0).
        let obj = players.seek(4, 0);
        retVal = obj;
        if (obj !== 0) {
          let found = false;
          retVal = obj.getMessageGroup();
          if ((retVal & 0xffff) === 3) {
            retVal = obj.isAlive();
            if (retVal !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              obj = players.seek(5, 0);
              retVal = obj;
              if (obj === 0) break;
              retVal = obj.getMessageGroup();
              if ((retVal & 0xffff) !== 3) continue;
              retVal = obj.isAlive();
              if (retVal !== 0) break;
            }
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        retVal = this.world.getLocalPlayer();
        if (retVal === obj) {
          for (;;) {
            obj = players.seek(5, 0);
            retVal = obj;
            if (obj === 0) break;
            retVal = obj.getMessageGroup();
            if ((retVal & 0xffff) !== 3) continue;
            retVal = obj.isAlive();
            if (retVal !== 0) break;
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        obj = new CTextWidget().initTextWidget();
        retVal = obj;
        this.textEntryWidget = obj;
        if (obj === 0) {
          return retVal;                                       // operator new / ctor result
        }

        obj.initLayout(0x5f, 0x69, (ro_i32(0x476bac) + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);
        retVal = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0xc;
        return retVal;                                         // fall through (eax = sub_4072c0 result)
      }
      return retVal;                                         // no case matched
    }

    // Original: sub_410ec3 at 0x410ec3
    // __thiscall (ecx = this, s0 = key code (low word, movzx), s1 never read), ret 8 (0x411b5a / 0x411be5 / 0x411c7c).
    // Only caller: sub_41adb0 0x41b6ff (result ignored). Returns the eax value the original leaves at each exit.
    /** Keyboard command handler for the game screen (hotkeys, groups, scrolling, chat). */
    onKeyDown(keyCode: any, unused1: any) {
      // s1 ([ebp+0xc]) is never read.
      let eax;
      let ecx;
      let obj;
      let ebx;
      const localPlayer = this.world.getLocalPlayer();
      eax = this;
      if (this.infoWindow !== 0) {
        return eax;
      }
      if (this.allyWindow !== 0) {
        return eax;
      }
      if (this.messageSendWindow !== 0) {
        return eax;
      }
      if (this.textEntryWidget !== 0) {
        return eax;
      }
      if (this.moneyWindow !== 0) {
        return eax;
      }
      if (this.isSyncWindowShown !== 0) {
        return eax;
      }
      if (this.isBannerShown !== 0) {
        return eax;
      }
      ebx = (keyCode & 0xffff) - 0x30;
      if (ugt(ebx, 0x44)) {
        return eax;
      }
      switch (ro_u32(0x4770d4 + Math.imul(ebx, 4))) {
        case 0x410f60: {                                    // 'H' / 'h'
          // push 4. sub_43aef0 (ret 4) pops only the push at 0x410f64; the pushes
          // at 0x410f62 (4) and 0x410f60 (0) stay on the stack and are the two arguments of the [vt+0] call at
          // 0x410f7d (stack-sharing, _abi.md §8 row sub_410ec3 0x410f7d).
          // CWorld object list 4
          ebx = this.world.getCategoryList(4);
          obj = ebx.seek(4, 0);                 // s0 = 4, s1 = 0 leftover
          eax = obj;
          if (obj !== 0) {
            eax = obj.getKind();
            if (eax !== 9) {
              do {
                obj = ebx.seek(5, 0);
                eax = obj;
                if (obj === 0) {
                  break;
                }
                eax = obj.getKind();
              } while (eax !== 9);
            }
          }
          if (obj === 0) {
            return eax;
          }
          eax = obj.getPosition();
          eax = this.centerViewOnCell(eax);
          playGameSound(0, 0);
          return eax;
        }
        case 0x410fd7: {                                    // 'T' / 't': +0x930 = 0
          // cmp below is against ecx = 0
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[6].hasCommand();
          const btnT = this.hudButtons[6];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 0;
            // call sub_414e90 with ecx still = this+0x2f0 (unchanged since 0x410feb)
            eax = this.hudButtons[6].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnT.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[6].setPressed(1);
          return eax;
        }
        case 0x411060: {                                    // 'P' / 'p': +0x930 = 1
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[7].hasCommand();
          const btnP = this.hudButtons[7];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 1;
            // call sub_414e90 with ecx still = this+0x368 (unchanged since 0x411073)
            eax = this.hudButtons[7].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnP.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[7].setPressed(1);
          return eax;
        }
        case 0x4110e9: {                                    // 'M' / 'm': Ctrl → dialog +0xa14, else +0x930 = 2
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const msgSlot = ref(this, 'field_0xa14');
            eax = msgSlot;                                       // the slot address
            if (msgSlot.get() !== 0) {
              return eax;
            }
            let newWin = new CMessageSendWindow().initMessSend(this.world);
            msgSlot.set(newWin);
            eax = msgSlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = msgSlot.get().openWindow(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldMsgWin = msgSlot.get();
            eax = msgSlot;
            if (oldMsgWin !== 0) {
              oldMsgWin.destroyMessSend();
              eax = crtOperatorDelete(msgSlot.get());
            }
            msgSlot.set(0);
            eax = msgSlot;
            return eax;
          }
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[8].hasCommand();
          const btnM = this.hudButtons[8];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 2;
            // call sub_414e90 with ecx still = this+0x3e0 (unchanged since 0x411111)
            eax = this.hudButtons[8].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnM.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[8].setPressed(1);
          return eax;
        }
        case 0x411186: {                                    // 'S' / 's': +0x930 = 4
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[10].hasCommand();
          const btnS = this.hudButtons[10];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 4;
            // call sub_414e90 with ecx still = this+0x4d0 (unchanged since 0x411199)
            eax = this.hudButtons[10].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnS.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[10].setPressed(1);
          return eax;
        }
        case 0x41120e: {                                    // 'B' / 'b': +0x930 = 3
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[9].hasCommand();
          const btnB = this.hudButtons[9];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 3;
            // call sub_414e90 with ecx still = this+0x458 (unchanged since 0x411221)
            eax = this.hudButtons[9].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnB.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[9].setPressed(1);
          return eax;
        }
        case 0x411296: {                                    // 'K' / 'k': +0x930 = 6
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[12].hasCommand();
          const btnK = this.hudButtons[12];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 6;
            // call sub_414e90 with ecx still = this+0x5c0 (unchanged since 0x4112a9)
            eax = this.hudButtons[12].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnK.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[12].setPressed(1);
          return eax;
        }
        case 0x41131e: {                                    // 'L' / 'l': +0x930 = 5
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[11].hasCommand();
          const btnL = this.hudButtons[11];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 5;
            // call sub_414e90 with ecx still = this+0x548 (unchanged since 0x411331)
            eax = this.hudButtons[11].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnL.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[11].setPressed(1);
          return eax;
        }
        case 0x4113a6: {                                    // 'C' / 'c': +0x930 = 7
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[13].hasCommand();
          const btnC = this.hudButtons[13];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 7;
            // call sub_414e90 with ecx still = this+0x638 (unchanged since 0x4113b9)
            eax = this.hudButtons[13].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnC.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[13].setPressed(1);
          return eax;
        }
        case 0x41142e: {                                    // 'I' / 'i': Ctrl → dialog +0xa20, else +0x930 = 8
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const rankSlot = ref(this, 'field_0xa20');
            eax = rankSlot;                                       // the slot address
            if (rankSlot.get() !== 0) {
              return eax;
            }
            let newWin = new CRankWindow().initGameRank(this.world);
            rankSlot.set(newWin);
            eax = rankSlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = rankSlot.get().openScreen(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldRankWin = rankSlot.get();
            eax = rankSlot;
            if (oldRankWin !== 0) {
              oldRankWin.releaseSurface();
              eax = crtOperatorDelete(rankSlot.get());
            }
            rankSlot.set(0);
            eax = rankSlot;
            return eax;
          }
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[14].hasCommand();
          const btnI = this.hudButtons[14];           // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 8;
            // call sub_414e90 with ecx still = this+0x6b0 (unchanged since 0x411456)
            eax = this.hudButtons[14].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnI.getCommandCode();
            // as sub_414dc0 returns it
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          eax = this.hudButtons[14].setPressed(1);
          return eax;
        }
        case 0x4114cb: {                                    // 'G' / 'g': Ctrl → dialog +0xae4, else button +0x20[0]
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const moneySlot = ref(this, 'field_0xae4');
            eax = moneySlot;                                       // the slot address
            if (moneySlot.get() !== 0) {
              return eax;
            }
            let newWin = new CMoneyWindow().initMoneyWin(this.world);
            moneySlot.set(newWin);
            eax = moneySlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = moneySlot.get().openWindow(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldMoneyWin = moneySlot.get();
            eax = moneySlot;
            if (oldMoneyWin !== 0) {
              oldMoneyWin.destroyMoneyWin();
              eax = crtOperatorDelete(moneySlot.get());
            }
            moneySlot.set(0);
            eax = moneySlot;
            return eax;
          }
          // sub_4169b0 iterate: first
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[0].hasCommand();
          const btnG = this.hudButtons[0];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          btnG.setPressed(1);
          eax = btnG.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(1);
          return eax;
        }
        case 0x411594: {                                    // 'A' / 'a': Ctrl → dialog +0x944, else button +0x20[1]
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const allySlot = ref(this, 'field_0x944');
            eax = allySlot;                                       // the slot address
            if (allySlot.get() !== 0) {
              return eax;
            }
            let newWin = new CAllyWindow().initAllyWin(this.world);
            allySlot.set(newWin);
            eax = allySlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = allySlot.get().openWindow(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldAllyWin = allySlot.get();
            eax = allySlot;
            if (oldAllyWin !== 0) {
              oldAllyWin.destroyAllyWin();
              eax = crtOperatorDelete(allySlot.get());
            }
            allySlot.set(0);
            eax = allySlot;
            return eax;
          }
          // sub_4169b0 iterate: first
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[1].hasCommand();
          const btnA = this.hudButtons[1];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          btnA.setPressed(1);
          eax = btnA.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(2);
          return eax;
        }
        case 0x411660: {                                    // 'E' / 'e': button +0x20[2]
          // sub_4169b0 iterate: first
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[2].hasCommand();
          const btnE = this.hudButtons[2];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          btnE.setPressed(1);
          eax = btnE.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(3);
          return eax;
        }
        case 0x411717: {                                    // 'O' / 'o': button +0x20[5]
          // sub_4169b0 iterate: first
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[5].hasCommand();
          const btnO = this.hudButtons[5];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          btnO.setPressed(1);
          eax = btnO.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(1);
          return eax;
        }
        case 0x4117ce: {                                    // 'D' / 'd': button +0x20[4], unit [vt+0xbc]
          // sub_4169b0 iterate: first
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[4].hasCommand();
          const btnD = this.hudButtons[4];            // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);                                   // cdecl, popped below
          btnD.setPressed(1);
          eax = btnD.getCommandCode();
          eax = obj.issueCommand(eax);
          eax = G.data_477994.setCursor(0);
          return eax;
        }
        case 0x411883: {                                    // 'R' / 'r'
          // CList of the +0x8b8 CObList
          eax = this.selectionList.field_0x4.getCount();
          if (uint16(eax) !== 1) {
            return eax;
          }
          // sub_4169b0 iterate: first
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.getKind();
          if (eax !== 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = obj.getCurrentCommand();
          if (eax !== 0) {
            return eax;
          }
          eax = this.hudButtons[5].hasCommand();
          const btnR = this.hudButtons[5];                // sub_414d40 preserves ecx
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);                                 // popped at 0x411942
          eax = btnR.getCommandCode();
          eax = obj.issueCommand(eax);
          return eax;
        }
        case 0x41194a: {                                    // '0'..'9': unit groups +0x948[k]
          const groupIdx = (keyCode & 0xffff) + -0x30;       // [ebp-0xa0]
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            // Ctrl held: assign the selection to group var_a0.
            // sub_4169b0 iterate: first
            obj = this.selectionList.seek(4, 0);
            eax = obj;
            if (obj === 0) {
              return eax;
            }
            eax = obj.isMobileObject();
            if (eax !== 0) {
              eax = obj.getOwner();
              ecx = this.world.getLocalPlayer();
              if (eax === ecx) {
                eax = obj.getUnitType();
                if (eax !== 7) {
                  playGameSound(0, 0);
                  const grp = this.unitGroups[groupIdx];
                  eax = grp.seek(4, 0);
                  if (eax !== 0) {
                    ebx = grp;
                    do {
                      // sub_416a62 remove current
                      grp.removeCurrent();
                      eax = ebx.seek(4, 0);
                    } while (eax !== 0);
                  }
                  if (obj !== 0) {
                    const groupRef = this.unitGroups[groupIdx];
                    const targetGroup = this.unitGroups[groupIdx];
                    // element base; element k is at [ebp-0x88]+k*0x14
                    const allGroups = this.unitGroups;
                    const selList = this.selectionList;
                    for (;;) {
                      targetGroup.insert(8, obj);
                      let gi = 0;
                      let groupOffset = 0;                       // byte offset var_9c*0x14
                      do {
                        if (gi !== groupIdx) {
                          // (both = element var_84/0x14 of +0x948)
                          const otherGroup = allGroups[(groupOffset / 0x14) | 0];
                          const otherGroup2 = this.unitGroups[(groupOffset / 0x14) | 0];
                          ebx = otherGroup.seek(4, 0);
                          if (ebx !== 0) {
                            for (;;) {
                              if (ebx === obj) {
                                // sub_416a62 remove current
                                otherGroup.removeCurrent();
                                ebx = 0;
                              } else {
                                ebx = otherGroup.seek(5, 0);
                              }
                              if (ebx === 0) {
                                break;
                              }
                            }
                          }
                        }
                        groupOffset = (groupOffset + 0x14) | 0;
                        gi = (gi + 1) | 0;
                      } while (ult(gi, 0xa));
                      // sub_4169b0 iterate: next
                      obj = selList.seek(5, 0);
                      if (obj === 0) {
                        break;
                      }
                    }
                  }
                  eax = groupIdx;
                  this.selectedGroupNumber = eax;
                  return eax;
                }
              }
            }
            eax = obj.isStaticObject();
            if (eax === 0) {
              return eax;
            }
            playGameSound(0, 0);
            const staticGroup = this.unitGroups[groupIdx];
            eax = staticGroup.seek(4, 0);
            if (eax !== 0) {
              ebx = staticGroup;
              do {
                // sub_416a62 remove current
                staticGroup.removeCurrent();
                eax = ebx.seek(4, 0);
              } while (eax !== 0);
            }
            eax = this.unitGroups[groupIdx].insert(8, obj);
            eax = this;
            this.selectedGroupNumber = -1;
            return eax;
          }
          // no Ctrl; select group var_a0.
          // CList of +0x948[var_a0]
          eax = this.unitGroups[groupIdx].field_0x4.getCount();
          if (int16(eax) <= 0) {
            return eax;
          }
          playGameSound(0, 0);
          const curSel = this.selectionList;
          obj = curSel.seek(4, 0);
          if (obj !== 0) {
            ebx = curSel;
            do {
              obj.setSelected(0);
              ebx.removeCurrent();
              obj = ebx.seek(4, 0);
            } while (obj !== 0);
          }
          obj = this.unitGroups[groupIdx].seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isStaticObject();
          if (eax !== 0) {
            eax = obj.getPosition();
            eax = this.centerViewOnCell(eax);
            eax = this;
            this.selectedGroupNumber = -1;
            return eax;
          }
          eax = GetKeyState(0x10);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            eax = obj.getPosition();
            eax = this.centerViewOnCell(eax);
          }
          if (obj !== 0) {
            ebx = this.unitGroups[groupIdx];
            const recallGroup = ebx;
            do {
              eax = this.toggleObjectSelection(obj);
              obj = recallGroup.seek(5, 0);
            } while (obj !== 0);
          }
          eax = groupIdx;
          this.selectedGroupNumber = eax;
          return eax;
        }
        case 0x411b54:                                      // keys 0x3a..0x40, 'F', 'J', 'N', 'Q', 0x55..0x60, 'f', 'j', 'n', 'q'
          return eax;
      }
    }

    // Original: sub_413725 at 0x413725
    // thiscall (this = CGameScreen, s0 = direction 0..3), ret 4 (0x4138a3).
    // Scrolls the view by half its size: 0 = up, 1 = right, 2 = down, 3 = left, clamped to the map.
    /** Scrolls the map view by half its size in direction 0..3 (up/right/down/left), clamped. */
    scrollViewHalfPage(direction: any) {
      if (ugt(direction, 3)) {
        return; // eax not set: original returns caller's stale eax (0x41389e..0x4138a3)
      }
      // table (image bytes 0x477200..0x47720f, reko Capone_CRT_XIA_0000.asm:1065):
      //   0 -> 0x413742, 1 -> 0x413774, 2 -> 0x4137fb, 3 -> 0x41387b
      switch (direction) {
        case 0: {
          const halfPage = (this.mapViewHeight / 2) | 0;
          this.scrollY = (this.scrollY - halfPage) | 0;
          const minY = (-ro_i32(0x476b04)) | 0;
          if (this.scrollY < minY) {
            this.scrollY = minY;
          }
          break;
        }
        case 1: {
          // cdq; sub; sar
          const halfPage = (this.mapViewWidth / 2) | 0;
          this.scrollX = (this.scrollX + halfPage) | 0;
          let w = int16(this.world.getMapWidth());
          let h = int16(this.world.getMapHeight());
          let lim = (Math.imul(w + h, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
          if (lim < this.scrollX) {
            w = int16(this.world.getMapWidth());
            h = int16(this.world.getMapHeight());
            lim = (Math.imul(w + h, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
            this.scrollX = lim;
          }
          break;
        }
        case 2: {
          const halfPage = (this.mapViewHeight / 2) | 0;
          this.scrollY = (this.scrollY + halfPage) | 0;
          let w = int16(this.world.getMapWidth());
          let h = int16(this.world.getMapHeight());
          let lim = (Math.imul(w + h, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
          if (lim < this.scrollY) {
            w = int16(this.world.getMapWidth());
            h = int16(this.world.getMapHeight());
            lim = (Math.imul(w + h, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
            this.scrollY = lim;
          }
          break;
        }
        case 3: {
          const halfPage = (this.mapViewWidth / 2) | 0;
          this.scrollX = (this.scrollX - halfPage) | 0;
          if (this.scrollX < 0) {
            this.scrollX = 0;
          }
          break;
        }
      }
      return; // eax not set: original returns caller's stale eax (0x41389e..0x4138a3)
    }

    // Original: sub_4138a6 at 0x4138a6
    // thiscall (this = CGameScreen, s0 = key code (low word)), ret 4 (0x413a01).
    // Sets the map view rectangle (+0x900 x, +0x904 y, +0x908 w, +0x90c h) for keys 0x21..0x24.
    /** Resizes the map view rectangle (+0x900..+0x90c) for view-size keys 0x21..0x24. */
    zoomViewByKey(keyCode: any) {
      const keyIndex = uint16(keyCode) - 0x21;
      if (ugt(keyIndex, 3)) {
        return; // eax not set: original returns caller's stale eax (0x4139fe..0x413a01)
      }
      // table (image bytes 0x477210..0x47721f, reko Capone_CRT_XIA_0000.asm:1066):
      //   0 -> 0x41398c, 1 -> 0x413915, 2 -> 0x4138eb, 3 -> 0x4138c4
      switch (keyIndex) {
        case 0: {
          this.mapViewLeft = (this.mapViewLeft + -0x28) | 0;
          this.mapViewTop = (this.mapViewTop + -0x14) | 0;
          this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
          this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
          if (this.mapViewLeft < 0) {
            this.mapViewLeft = 0;
          }
          if (this.mapViewTop < 0) {
            this.mapViewTop = 0;
          }
          if (this.mapViewWidth > 0x320) {
            this.mapViewWidth = 0x320;
          }
          if (this.mapViewHeight > 0x17c) {
            this.mapViewHeight = 0x17c;
          }
          break;
        }
        case 1: {
          this.mapViewLeft = (this.mapViewLeft + 0x28) | 0;
          this.mapViewTop = (this.mapViewTop + 0x14) | 0;
          this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
          this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
          if (this.mapViewLeft > 0xc8) {
            this.mapViewLeft = 0xc8;
          }
          if (this.mapViewTop > 0x64) {
            this.mapViewTop = 0x64;
          }
          if (this.mapViewWidth < 0x190) {
            this.mapViewWidth = 0x190;
          }
          if (this.mapViewHeight < 0xc8) {
            this.mapViewHeight = 0xc8;
          }
          break;
        }
        case 2: {
          this.mapViewLeft = 0xc8;
          this.mapViewTop = 0x64;
          this.mapViewWidth = 0x190;
          this.mapViewHeight = 0xc8;
          break;
        }
        case 3: {
          this.mapViewLeft = 0;
          this.mapViewTop = 0;
          this.mapViewWidth = 0x320;
          this.mapViewHeight = 0x17c;
          break;
        }
      }
      return; // eax not set: original returns caller's stale eax (0x4139fe..0x413a01)
    }

    // Original: sub_414580 at 0x414580
    // __thiscall (ecx = this), plain ret (0x414682). Releases the screen surfaces, deletes the sprite set, reloads the
    // resources (sub_40fa16) and notifies the open dialogs. Returns 0.
    /** Releases surfaces and sprite set, reloads screen resources and notifies the open dialogs. */
    reloadScreenResources() {
      this.isMinimapTerrainReady = 0;
      let res = this.bloodSurface;
      if (res !== 0) {
        res.release();
        this.bloodSurface = 0;
      }
      res = this.menuSurface;
      if (res !== 0) {
        res.release();
        this.menuSurface = 0;
      }
      res = this.syncSurface;
      if (res !== 0) {
        res.release();
        this.syncSurface = 0;
      }
      res = this.backSurface;
      if (res !== 0) {
        res.release();
        this.backSurface = 0;
      }
      res = this.buttonSurface;
      if (res !== 0) {
        res.release();
        this.buttonSurface = 0;
      }
      const tileSet = this.sprites;
      if (tileSet !== 0) {
        if (tileSet !== 0) {
          tileSet.destroyTileSet();                                // sprite set cleanup
          crtOperatorDelete(this.sprites);
        }
        this.sprites = 0;
      }
      this.loadScreenResources();
      res = this.infoWindow;
      if (res !== 0) {
        res.restoreSurface();
      }
      res = this.allyWindow;
      if (res !== 0) {
        res.restoreSurface();
      }
      res = this.messageSendWindow;
      if (res !== 0) {
        res.restoreSurface();
      }
      res = this.rankWindow;
      if (res !== 0) {
        res.restoreSurface();
      }
      res = this.moneyWindow;
      if (res !== 0) {
        res.restoreSurface();
      }
      return 0;
    }

    // Original: sub_414855 at 0x414855
    // __thiscall (ecx = this), plain ret (0x414943). Selects the next eligible object of world list 3 (sub_43aef0)
    // after the current selection (wrapping around once), and centres on it (sub_409fe7).
    /** Selects the next eligible object after the current selection (wrapping) and centres on it. */
    selectNextObject() {
      let passedCurrent = 0;
      let wrapped = 0;
      let found = 0;
      if (this.isSyncWindowShown !== 0) {
        return this;
      }
      if (this.isBannerShown !== 0) {
        return this;
      }
      // CObList vt+0x0
      let current = this.selectionList.seek(4, 0);
      if (current !== 0) {
        let keep = false;
        if (current.isMobileObject() !== 0) {
          const t = current.getOwner();
          const w = this.world.getLocalPlayer();
          if (t === w) {
            if (current.isAlive() !== 0) {
              keep = true;
            }
          }
        }
        if (!keep) {
          current = 0;
          passedCurrent = 1;
        }
      } else {
        passedCurrent = 1;
      }
      // pops the 3; ret 4
      const list = this.world.getCategoryList(3);
      // stack-sharing: its args 4 (push @0x4148f4)
      // and 0 (push @0x4148f2) are the slots left over from the sub_43aef0 call.
      let candidate = list.seek(4, 0);
      if (candidate !== 0 && passedCurrent === 0) {
        for (;;) {
          if (current !== 0 && candidate === current) {
            passedCurrent = 1;
          }
          candidate = list.seek(5, 0);
          if (candidate === 0 && wrapped === 0) {
            wrapped = 1;
            candidate = list.seek(4, 0);
          }
          if (candidate === 0) break;
          if (passedCurrent !== 0) break;
        }
      }
      wrapped = 0;
      if (candidate !== 0) {
        for (;;) {
          if (candidate.getUnitType() === 7) {
            candidate = list.seek(5, 0);
            if (candidate === 0 && wrapped === 0) {
              // "Next search Courier! Roll over", _globals.md
              appendErrorLog(0x477220, 0x13f3);
              wrapped = 1;
              candidate = list.seek(4, 0);
              // pops sub_437280's two slots
            }
          } else {
            if (candidate.isAlive() !== 0 && candidate.getOwner() !== 0) {
              found = 1;
            } else {
              candidate = list.seek(5, 0);
              if (candidate === 0 && wrapped === 0) {
                wrapped = 1;
                candidate = list.seek(4, 0);
              }
            }
          }
          if (candidate === 0) break;
          if (found !== 0) break;
        }
      }
      if (candidate === 0) {
        return 0;                                         // every path here last did mov ebx, eax
      }
      this.selectOnly(candidate);
      const r = candidate.getPosition();
      return this.centerViewOnCell(r);
    }

    // Original: sub_40d3a4 at 0x40d3a4
    // arg1 = ecx (this, [ebp-0xc0]). Scroll step: adjusts scroll speed +0xaec from the tick delta, shifts the
    // back buffer by BltFast, moves the scroll origin +0x8ac/+0x8b0 and redraws the exposed strips.
    // Returns eax of sub_41ea50 (tail at 0x40dc0f).
    /** Accelerates scrolling, shifts the back buffer and redraws the exposed map strips. */
    stepEdgeScroll() {
        let edi, esi, eax, edx;
        // DirectDraw surface; BltFast target
        const backBuffer = G.data_477994.getBackBuffer();
        // BltFast source surface
        const primary = G.data_477994.getPrimarySurface();
        edi = 0;
        let stripY = edi;
        let blitX = this.mapViewLeft;
        esi = this.mapViewTop;
        // 0x40d3ff..0x40d40d: cmp eax,[this+0xae8]+0x15e
        if ((readTickCount() | 0) > ((this.lastEdgeScrollTick + 0x15e) | 0)) {   // signed compare (jle)
            this.edgeScrollSpeed = 0xa;
        } else {
            this.edgeScrollSpeed = (this.edgeScrollSpeed + 0xa) | 0;
            if (this.edgeScrollSpeed > 0x32) {
                this.edgeScrollSpeed = 0x32;
            }
        }
        this.lastEdgeScrollTick = readTickCount() | 0;                   // 0x40d43d..0x40d448 (i32 field, §2 truncation)
        // [ebp-0x98] RECT
        const rect = zeroInit({}, 'W32_RECT');
        rect.field_0x0 = edi;                                // left = 0
        edx = 0x17c;
        rect.field_0x4 = edx;                                // top = 0x17c
        rect.field_0x8 = 0x320;                              // right = 0x320
        rect.field_0xc = 0x258;                              // bottom = 0x258
        // IDirectDrawSurface::BltFast; DDBLTFAST_WAIT = 0x10; result unused
        backBuffer.bltFast(edi, edx, primary, rect, 0x10);
        rect.field_0x0 = this.mapViewLeft;
        rect.field_0x4 = this.mapViewTop;
        rect.field_0x8 = (this.mapViewLeft + this.mapViewWidth) | 0;
        edx = (this.mapViewTop + this.mapViewHeight) | 0;
        rect.field_0xc = edx;
        if (edx > 0x17c) {
            rect.field_0xc = 0x17c;
        }
        // switch on [this+0x924]
        edx = this.edgeScrollDirX;
        if (edx === edi) {
            this.scrollX = (this.scrollX - this.edgeScrollSpeed) | 0;
            if (this.scrollX < edi) {
                this.scrollX = edi;
            }
            edi = this.mapViewLeft;
            rect.field_0x8 = ((edi + this.mapViewWidth) | 0) - this.edgeScrollSpeed | 0;
            blitX = (this.mapViewLeft + this.edgeScrollSpeed) | 0;
        } else if (edx === 1) {
            this.scrollX = (this.scrollX + this.edgeScrollSpeed) | 0;
            // (cwde sub_414cd0(world) + movsx cx sub_414cf0(world)) * [0x476b10] - [this+0x908]
            //   (edx = &this+0x8b4 survives both calls: neither callee writes edx)
            eax = int16(this.world.getMapWidth());
            eax = (eax + int16(this.world.getMapHeight())) | 0;
            eax = Math.imul(eax, ro_i32(0x476b10));
            eax = (eax - this.mapViewWidth) | 0;
            if (eax < this.scrollX) {
                eax = int16(this.world.getMapWidth());     // 0x40d5a9; 0x40d5ae: cwde
                eax = (eax + int16(this.world.getMapHeight())) | 0;   // 0x40d5b2; 0x40d5b9: movsx ecx,cx; 0x40d5bd
                eax = Math.imul(eax, ro_i32(0x476b10));
                eax = (eax - this.mapViewWidth) | 0;
                this.scrollX = eax;
            }
            edi = this.mapViewLeft;                            // 0x40d5da ([ebp-0x48])
            const viewX = edi;
            edi = (edi + this.mapViewWidth) | 0;
            edx = this.edgeScrollSpeed;
            edi = (edi - edx) | 0;
            rect.field_0x0 = (viewX + edx) | 0;
            blitX = this.mapViewLeft;
        }
        // switch on [this+0x928]
        edx = this.edgeScrollDirY;
        if (edx === 0) {
            this.scrollY = (this.scrollY - this.edgeScrollSpeed) | 0;
            eax = (-ro_i32(0x476b04)) | 0;
            if (this.scrollY < eax) {
                this.scrollY = eax;
            }
            edx = this.mapViewTop;
            stripY = edx;
            edx = ((edx + this.mapViewHeight) | 0) - this.edgeScrollSpeed | 0;
            rect.field_0xc = edx;
            if (edx > 0x14a) {
                rect.field_0xc = 0x14a;
            }
            esi = (this.mapViewTop + this.edgeScrollSpeed) | 0;
        } else if (edx === 1) {
            this.scrollY = (this.scrollY + this.edgeScrollSpeed) | 0;
            eax = int16(this.world.getMapWidth());         // 0x40d6b7; 0x40d6bc: cwde
            eax = (eax + int16(this.world.getMapHeight())) | 0;   // 0x40d6c0; 0x40d6c7: movsx ecx,cx; 0x40d6cb
            eax = Math.imul(eax, ro_i32(0x476b14));
            eax = (eax - this.mapViewHeight) | 0;
            if (eax < this.scrollY) {
                eax = int16(this.world.getMapWidth());     // 0x40d6e9; 0x40d6ee: cwde
                eax = (eax + int16(this.world.getMapHeight())) | 0;   // 0x40d6f2; 0x40d6f9; 0x40d6fd
                eax = Math.imul(eax, ro_i32(0x476b14));
                eax = (eax - this.mapViewHeight) | 0;
                this.scrollY = eax;
            }
            edx = ((this.mapViewTop + this.mapViewHeight) | 0) - this.edgeScrollSpeed | 0;
            stripY = edx;
            if (edx > 0x14a) {
                stripY = 0x14a;
            }
            rect.field_0x4 = (this.mapViewTop + this.edgeScrollSpeed) | 0;
            esi = this.mapViewTop;
        }
        // IDirectDrawSurface::BltFast; result unused
        backBuffer.bltFast(blitX, esi, primary, rect, 0x10);

        // Locals shared by both redraw passes
        let toggle;                                            // [ebp-0xa8] toggle (dword compared, low byte xor'ed)
        let rowLimit;                                            // [ebp-0xac] row loop limit
        let colLimit;                                            // [ebp-0xb0] column loop limit
        let cell;                                            // [ebp-0xb8] packed cell (lo16 / hi16 at -0xb6)
        let drawY;                                            // [ebp-0x9c] screen y of the current row
        const cellScreenX = localRef(0);                            // [ebp-0xa0] out-param of sub_414a30 (screen x); written before read
        const cellScreenY = localRef(0);                            // [ebp-0xa4] row coordinate / out-param of sub_414a30
        const nextCell = localRef(0);                            // [ebp-0xb4] packed cell out-param of sub_414a94 (both words written)

        // ---- horizontal strip (column) redraw ----
        if (!(this.edgeScrollDirX < 0)) {
            eax = this.mapViewTop;                            // 0x40d78f ([ebp-0x34])
            this.sprites.setClipRect(edi, eax, (this.edgeScrollSpeed + edi) | 0, (eax + this.mapViewHeight) | 0);
            toggle = 0;
            esi = this.scrollY;
            const colScrollY = esi;
            esi = ((esi - irem32(esi, ro_i32(0x476b14), 0x40d7ce)) | 0) - ro_i32(0x476b0c) | 0;
            edx = (colScrollY + this.mapViewHeight) | 0;
            eax = (ro_i32(0x476b14) - irem32(edx, ro_i32(0x476b14), 0x40d7f2)) | 0;
            edx = (edx + eax) | 0;
            edx = (edx + ro_i32(0x476b04)) | 0;
            rowLimit = edx;
            if (this.edgeScrollDirX === 1) {
                edi = this.scrollX;                        // 0x40d813 ([ebp-0x2c])
                const rScrollX = edi;
                edi = (edi + this.mapViewWidth) | 0;
                // sar eax → signed /2 ([ebp-0x28], ebx)
                const rHalfW = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
                const rRight = edi;
                edi = (edi + ((rHalfW - irem32(edi, rHalfW, 0x40d836)) | 0)) | 0;
                edx = (rRight - this.edgeScrollSpeed) | 0;
                // idiv [0x476b08] of [ebp-0x2c]; sub edx,rem
                edx = ((edx - irem32(rScrollX, ro_i32(0x476b08), 0x40d84e)) | 0) - ro_i32(0x476b08) | 0;
                colLimit = edx;
            } else {
                edi = this.scrollX;                        // 0x40d86d ([ebp-0x20])
                const lScrollX = edi;
                edi = (edi + this.edgeScrollSpeed) | 0;
                // signed [0x476b00] / 2 ([ebp-0x1c])
                const lHalfW = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
                eax = (lScrollX + this.mapViewWidth) | 0;
                edi = (edi + ((lHalfW - irem32(eax, lHalfW, 0x40d897)) | 0)) | 0;
                colLimit = ((lScrollX - irem32(lScrollX, ro_i32(0x476b08), 0x40d8a4)) | 0) - ro_i32(0x476b08) | 0;
            }
            cellScreenY.set(esi);
            this.screenToCell(edi, esi, nextCell);
            if (!(cellScreenY.get() > rowLimit)) {
                for (;;) {
                    cell = nextCell.get();
                    if (toggle === 0) {
                        nextCell.set(setLo16(nextCell.get(), int16(nextCell.get()) + 1));
                    } else {
                        nextCell.set(setHi16(nextCell.get(), highInt16(nextCell.get()) + 1));
                    }
                    toggle = setByteN(toggle, 0, byteN(toggle, 0) ^ 1);
                    // mov ecx,this
                    this.cellToScreen(cell, cellScreenX, cellScreenY);
                    drawY = ((cellScreenY.get() - this.scrollY) | 0) + this.mapViewTop | 0;
                    esi = ((cellScreenX.get() - this.scrollX) | 0) + this.mapViewLeft | 0;
                    if (cellScreenX.get() >= colLimit) {
                        do {
                            if (this.world.isCellInMapBounds(cell) !== 0) {
                                eax = this.world.getCellObjectId(cell);
                                const obj = this.world.getObjectById(eax);
                                // Draw; result unused
                                obj.draw(this.sprites, esi, drawY, cell, this.isAnimFrameDue);
                            }
                            cellScreenX.set((cellScreenX.get() - ro_i32(0x476b08)) | 0);
                            esi = (esi - ro_i32(0x476b08)) | 0;
                            cell = setLo16(cell, int16(cell) - 1);
                            cell = setHi16(cell, highInt16(cell) + 1);
                        } while (cellScreenX.get() >= colLimit);
                    }
                    cellScreenY.set((cellScreenY.get() + ro_i32(0x476b14)) | 0);
                    if (!(cellScreenY.get() <= rowLimit)) break;
                }
            }
        }

        // ---- vertical strip (row) redraw ----
        if (!(this.edgeScrollDirY < 0)) {
            edx = this.mapViewLeft;                            // 0x40d9dd ([ebp-0x18])
            this.sprites.setClipRect(edx, stripY, (edx + this.mapViewWidth) | 0, (this.edgeScrollSpeed + stripY) | 0);
            toggle = 0;
            if (this.edgeScrollDirY === 0) {
                esi = this.scrollY;
                const upScrollY = esi;
                esi = ((esi - irem32(esi, ro_i32(0x476b14), 0x40da21)) | 0) - ro_i32(0x476b0c) | 0;
                //                     pop edx; sub edx,rem; pop eax; add eax,edx; add eax,[0x476b04]
                eax = (upScrollY + this.edgeScrollSpeed) | 0;
                edx = (ro_i32(0x476b14) - irem32((upScrollY + this.mapViewHeight) | 0, ro_i32(0x476b14), 0x40da53)) | 0;
                eax = (eax + edx) | 0;
                eax = (eax + ro_i32(0x476b04)) | 0;
                rowLimit = eax;
            } else {
                esi = this.scrollY;                        // 0x40da75 ([ebp-0x10])
                const downScrollY = esi;
                esi = (esi + this.mapViewHeight) | 0;
                const downBottom = esi;
                esi = (esi - this.edgeScrollSpeed) | 0;
                esi = (esi - irem32(downScrollY, ro_i32(0x476b14), 0x40da91)) | 0;
                esi = (esi - ro_i32(0x476b0c)) | 0;
                eax = (downBottom + ((ro_i32(0x476b14) - irem32(downBottom, ro_i32(0x476b14), 0x40daaa)) | 0)) | 0;
                eax = (eax + ro_i32(0x476b04)) | 0;
                rowLimit = eax;
            }
            edi = this.scrollX;                            // 0x40dac3 ([ebp-0x8])
            const rowScrollX = edi;
            edi = (edi + this.mapViewWidth) | 0;
            // signed [0x476b00] / 2 ([ebp-0x4], ebx)
            const rowHalfW = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
            edi = (edi + ((rowHalfW - irem32(edi, rowHalfW, 0x40dae6)) | 0)) | 0;
            // sub edx,rem
            colLimit = ((rowScrollX - irem32(rowScrollX, ro_i32(0x476b08), 0x40daf4)) | 0) - ro_i32(0x476b08) | 0;
            cellScreenY.set(esi);
            this.screenToCell(edi, esi, nextCell);
            if (!(cellScreenY.get() > rowLimit)) {
                for (;;) {
                    cell = nextCell.get();
                    if (toggle === 0) {
                        nextCell.set(setLo16(nextCell.get(), int16(nextCell.get()) + 1));
                    } else {
                        nextCell.set(setHi16(nextCell.get(), highInt16(nextCell.get()) + 1));
                    }
                    toggle = setByteN(toggle, 0, byteN(toggle, 0) ^ 1);
                    // mov ecx,this
                    this.cellToScreen(cell, cellScreenX, cellScreenY);
                    drawY = ((cellScreenY.get() - this.scrollY) | 0) + this.mapViewTop | 0;
                    esi = ((cellScreenX.get() - this.scrollX) | 0) + this.mapViewLeft | 0;
                    if (cellScreenX.get() >= colLimit) {
                        do {
                            if (this.world.isCellInMapBounds(cell) !== 0) {
                                eax = this.world.getCellObjectId(cell);
                                const obj = this.world.getObjectById(eax);
                                // Draw; result unused
                                obj.draw(this.sprites, esi, drawY, cell, this.isAnimFrameDue);
                            }
                            cellScreenX.set((cellScreenX.get() - ro_i32(0x476b08)) | 0);
                            esi = (esi - ro_i32(0x476b08)) | 0;
                            cell = setLo16(cell, int16(cell) - 1);
                            cell = setHi16(cell, highInt16(cell) + 1);
                        } while (cellScreenX.get() >= colLimit);
                    }
                    cellScreenY.set((cellScreenY.get() + ro_i32(0x476b14)) | 0);
                    if (!(cellScreenY.get() <= rowLimit)) break;
                }
            }
        }
        // eax returned
        return G.data_477994.flipPrimarySurface();
    }
}

const qwordView = new DataView(new ArrayBuffer(8));
function qwordSlots(x: number) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getInt32(0, true), qwordView.getInt32(4, true)];
}

// Original: sub_414be0 at 0x414be0
// __thiscall (ecx = &this->+0x948, CObList[10]), plain ret (0x414bfe). Array destructor of the 10 unit-group lists.
/** Destroys the game screen's 10 unit-group CObList elements. */
export function destroyUnitGroupLists(groupLists: any) {
  // CObList element dtor
  crtVecDtor(groupLists, 0x14, 0xa, 0x414c40);
  return; // eax not set: original returns caller's stale eax (0x414bfb..0x414bfe; sub_46b7c4 returns "none")
}

// Original: sub_414c00 at 0x414c00
// __thiscall (ecx = &this->+0x2f0 = elemPtr(this.hudButtons (+0x20), 6, 0x78), §12g), plain ret (0x414c1e). Array destructor
// of the 12 small buttons (elements 6..17 of the 18-button array).
/** Destroys the 12 small HUD buttons (elements 6..17 of the button array). */
export function destroySmallHudButtons(buttons: any) {
  // CHudButton element dtor
  crtVecDtor(buttons, 0x78, 0xc, 0x414c70);
  return; // eax not set: original returns caller's stale eax (0x414c1b..0x414c1e; sub_46b7c4 returns "none")
}

// Original: sub_414c20 at 0x414c20
// __thiscall (ecx = &this->+0x20, the 18-button array), plain ret (0x414c3e). Array destructor of the 6 large buttons
// (elements 0..5).
/** Destroys the 6 large HUD buttons (elements 0..5 of the button array). */
export function destroyLargeHudButtons(buttons: any) {
  // CHudButton element dtor
  crtVecDtor(buttons, 0x78, 6, 0x414c70);
  return; // eax not set: original returns caller's stale eax (0x414c3b..0x414c3e; sub_46b7c4 returns "none")
}
