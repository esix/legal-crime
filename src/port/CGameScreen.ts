// CGameScreen_part1.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_408df0.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen (lines 145-341).
// Strict port of: sub_408df0, sub_408e20, sub_4094b0, sub_409855, sub_409b84, sub_409c23, sub_409c60,
// sub_409fe7, sub_40a118, sub_40a160.
//
// Representations used in this file (_conventions.md §4, §7b, §12):
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g): C this+0x20+i*0x78 is
//    field_0x20[i]; &this->+0x2f0 (= 0x20 + 6*0x78) is elemPtr(this.field_0x20, 6, 0x78) (§12b).
//  - +0x948 (CObList[10]) is a JS Array of zeroInit'ed CObList elements; +0x8b8 is a nested CObList object.
//  - +0x894 is the int32[5] slider array; +0x8e8 the uint16[10] colour array; +0xa44 / +0xa94 are char[0x50].
//  - x87 stack values are X87 objects (§12a); float32 memory values are JS numbers.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994); string table = G.data_4a0cc0.
// Read-only image data (_globals.json "mutable": false) is read with ro_i32 / ro_f32.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen (no vtable, size 0xaf4; UIObjectsBig.md "CGameScreen", _layouts.json "CGameScreen") — part 2:
// the three HUD panel painters called once per frame from sub_410110 (0x41028f, 0x41029a, 0x4102dd).
// Fields used: +0x4 GameButt.bmp surface, +0x14 Blood.bmp surface, +0x1c Chicago.tile sprite set (C437693),
// +0x20 CHudButton[18] (one array, _conventions.md §12g: the 6 large buttons are field_0x20[0..5], the 12 small
// buttons at +0x2f0 are field_0x20[6..17]; UIObjectsBig.md "Quirk"), +0x890 tooltip button index, +0x894 int32[5] slider values,
// +0x8b4 CWorld*, +0x8b8 embedded CObList (selection; CList at +0x8bc = field_0x8b8.field_0x4), +0x8e0 int16,
// +0x930/+0x934/+0x938, +0xa2c tick, +0xa30 counter.
// Read-only image data (_globals.json "mutable": false): HUD layout dwords 0x476bb8..0x476be4, the slider table
// 0x476bf8 (5 × 16 bytes {x, y, +8, +0xc}), the button table 0x476b48 (8 bytes {x, y}), the doubles 0x476d70[4]
// (40.0 each), "%s" 0x476d90, "%sK" 0x476d93, float32 210.0 @0x476d98, double 100.0 @0x476d9c, float32 -1.0
// @0x476da4, float32 50.0 @0x476da8, float32 252.0 @0x476dac, and the jump tables 0x476db0[5], 0x476dc4[13],
// 0x476df8[5], 0x476e0c[4], 0x476e1c[6], 0x476e34[6] (targets read with ro_u32).
// DirectDraw surfaces are host COM objects: vt+0x1c BltFast, vt+0x44 GetDC, vt+0x68 ReleaseDC (§12d).
// Win32 imports (crt-library.md import table): 0x401f58 CreateSolidBrush, 0x401f5c DeleteObject,
// 0x401fd8 GetKeyState, 0x401fdc FillRect.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen_part3 — CGameScreen (ctor sub_4094b0, 0xaf4 bytes, no vtable; UIObjectsBig.md "CGameScreen").
// Map/HUD drawing methods: sub_40b914 (map view + objects + selection box), sub_40c103 (menu buttons),
// sub_40c2c2 (message log, HUD tooltips, object hover text; includes the jump-table fragments
// 0x40c433/0x40c512/0x40c5f1/0x40c6d0/0x40cb00/0x40cbbb/0x40ce4a/0x40cf3d listed as separate
// "functions" in the function list — _abi.json marks them fragment_of sub_40c2c2) and sub_40dd60
// (minimap surfaces).
// Faithful port; see docs/specs/structs/_conventions.md.
// The 18 CHudButton elements are one array at CGameScreen+0x20+0x78*idx = field_0x20[idx] (_conventions.md §12g).
// Helper (not an original function): the two stack dwords of a double pushed with
// `sub esp,8; fstp qword [esp]` (s0 = low dword, s1 = high dword), for callees whose _abi.json
// params take the halves separately (sub_46ba5c).
//
// CGameScreen (part 4) — minimap renderers called from sub_40dd60 (UIObjectsBig.md, CGameScreen field table).
// s0 = W32_DDSURFACEDESC filled by IDirectDrawSurface::Lock (+0x10 lPitch, +0x24 lpSurface);
// s1 = W32_RECT (+0x0 left, +0x4 top, +0x8 right, +0xc bottom).
// lpSurface is raw surface memory (a Uint8Array supplied by the host Lock shim); a C pixel pointer
// `lpSurface + off` is kept as the byte offset `off` and written with wr16 (§12b).
// CGameScreen +0x8e8 is u16[10] (colour words): +0x8ea = field_0x8e8[1], +0x8ec = [2], +0x8ee = [3],
// +0x8f0 = [4], +0x8f2 = [5], +0x8f4 = [6], +0x8f6 = [7], +0x8f8 = [8], +0x8fa = [9].
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0 (docs/specs/structs/UIObjectsBig.md "CGameScreen").
// Part 5: minimap draw (sub_40ebd0), sync-window release/load (sub_40f290, sub_40ff60), chat/text-entry
// commit (sub_40f2b7), map hit test (sub_40f701) and the surface/colour loader (sub_40fa16).
//
// Representation notes:
//   field_0x8e8 is the u16[10] colour table (_layouts.json CGameScreen +0x8e8): C `this+0x8e8+2*k` is
//     field_0x8e8[k] (+0x8ec = [2], +0x8ee = [3], +0x8f0 = [4], +0x8f4 = [6], +0x8f6 = [7], +0x8f8 = [8],
//     +0x8fa = [9]).
//   The DDSURFACEDESC passed to sub_40ebd0 is a W32_DDSURFACEDESC; its lpSurface (+0x24) is the raw surface
//     memory, a Uint8Array supplied by the host Lock shim (as in sub_407c20, free_402000.js). A C pointer
//     `lpSurface + n` is kept as the byte offset n into it; 16-bit pixel stores go through wr16 (§12b).
//   The RECT passed to sub_40ebd0 is a W32_RECT (+0 left, +4 top, +8 right, +0xc bottom).
//
// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0 (docs/specs/structs/UIObjectsBig.md "CGameScreen").
// Part 6 (batch B_40ffd0): message-log append (sub_40ffd0), chat-packet message (sub_410080), the per-frame
// game-screen update/draw (sub_410110) and the text-entry widget opener (sub_410ae5).
//
// Representation notes (_conventions.md §4, §7a, §7b, §12):
//   +0x8b8 is a nested CObList object; +0x948 is a JS Array of 10 zeroInit'ed CObList elements (C
//     `this+0x948+k*0x14` is field_0x948[k]); +0x914 is a nested CList; +0xa44 / +0xa94 are char[0x50] (Int8Array).
//   The list iterator CObList vt+0x0 (sub_4169b0, params (ecx, s0, s1)) after sub_43aef0 (ret 4, pops 1 slot)
//     takes the two leftover pushes of the sub_43aef0 call as its stack args (§7a stack-sharing; _abi.md §8).
//   DirectDraw surfaces are host COM objects: vt+0x14 Blt, vt+0x1c BltFast, vt+0x44 GetDC, vt+0x68 ReleaseDC (§12d).
//   Stack RECT / DDBLTFX locals are zeroInit({}, 'W32_RECT') / zeroInit({}, 'W32_DDBLTFX'); the HDC out-param of
//     GetDC and the double out-param of CPlayer vt+0xf8 (sub_432691) are localRef cells (§4).
//   x87 values are X87 objects (§12a). APP = G.data_477994; string table = G.data_4a0cc0.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen_part7.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_410ec3.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen.
// Strict port of: sub_410ec3 (keyboard command handler).
//
// Representations used in this file (_conventions.md §4, §7b, §12):
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g):
//    this+0x20+i*0x78 → field_0x20[i] (+0x98 = [1], +0x110 = [2], +0x200 = [4], +0x278 = [5], +0x2f0 = [6],
//    +0x368 = [7], +0x3e0 = [8], +0x458 = [9], +0x4d0 = [10], +0x548 = [11], +0x5c0 = [12], +0x638 = [13],
//    +0x6b0 = [14]) (UIObjectsBig.md lines 174-175, 296).
//  - +0x8b8 is a nested CObList (vtable 0x475910: +0x0 sub_4169b0 iterate(mode, 0), +0x4 sub_4169e4
//    (mode, item), +0xc sub_416a62 remove-current); +0x8bc is its CList (field_0x8b8.field_0x4), whose
//    word at +0xc is read by sub_414d80 (UIObjectsBig.md / WorldScheduler.md §F, as in CGameScreen_part2.js).
//  - +0x948 (CObList[10]) is a JS Array: this+0x948+k*0x14 → field_0x948[k]; this+0x94c+k*0x14 → field_0x948[k].field_0x4.
//  - The address of a pointer slot kept in a frame local ([ebp-0x10] = &this->+0xa14, ...) is ref(arg1, key) (§4).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994).
//  - sub_414dc0 returns ax only; its result is pushed as a dword to [vt+0xf4] (CPlayer sub_4323f0: movsx word
//    [ebp+0x8] @0x432425) and [vt+0xbc] (sub_42f0e0 / sub_42c0c0 / sub_421cf5: mov di, word [ebp+0x8]), which read
//    only the low word, so the stale upper half is not observable.
//  - sub_408a92 returns "none" (_abi.json): eax is not updated by those calls.
//  - Jump table 0x4770d4 (69 entries, keys 0x30..0x74; _globals.md line 1640) is read with ro_u32.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen_part8.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_411f84.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen.
// Strict port of: sub_411f84 (left-button-down handler of the game screen; caller sub_41ab30 @0x41ab43).
//
// Representations used in this file (_conventions.md §4, §7b, §12):
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g): C this+0x20+i*0x78 is
//    field_0x20[i]; this+0x2f0+k*0x78 (= 0x20 + (6+k)*0x78) is field_0x20[6 + k] (UIObjectsBig.md "Quirk").
//  - +0x8b8 is a nested CObList object (iterated with vt+0x0 (4,0) = first / (5,0) = next); +0x914 a nested CList.
//  - The stack dword [ebp-0x150] is a packed (x | y<<16) word pair: word [ebp-0x150] = lo16, word [ebp-0x14e]
//    = hi16 (setLo16/setHi16 on one int32 local, §3).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994); string table = G.data_4a0cc0.
// Read-only image data (_globals.json "mutable": false): HUD hit boxes {x0, y0, x1, y1} at 0x476ba8, 0x476bb8,
// 0x476bc8, 0x476bd8, 0x476be8, 0x476c48..0x476ca8; the slider table 0x476bf8 (16-byte entries, scanned
// 0x476bf8..0x476c63 = 6 entries); jump table 0x4771e8[6] (targets read with ro_u32).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen — no vtable, size 0xaf4, ctor sub_4094b0 (docs/specs/structs/UIObjectsBig.md "CGameScreen").
// Part 9: map-view mouse handlers and view scrolling, all called from sub_41adb0 (window procedure):
//   sub_413350 (mouse button up, 0x41b928), sub_413725 (scroll by half a view, 0x41b2ed etc.),
//   sub_4138a6 (view zoom keys 0x21..0x24, 0x41b36a), sub_413a04 (mouse move, 0x41b9e7),
//   sub_413ea2 (mouse button down, 0x41b9bb).
//
// Representation notes:
//   field_0x8b4 is the CWorld*; field_0x8b8 is the embedded CObList (selection list) whose vtable slot 0
//     is the iterator call (s0 = 4 first / 5 next, s1 = 0), as in CGameScreen_part1.js.
//   field_0x20 is one CHudButton[18] (stride 0x78; _conventions.md §12g); C `this+0x20+0x78*k` is
//     field_0x20[k], `this+0x2f0+0x78*(k-6)` is field_0x20[k] as well.
//   Window-message coordinates arrive as dword stack slots whose low word is the coordinate; the
//   functions load them with `mov di, word [ebp+8]` / `movzx r, word [ebp+0xc]`. Where the original
//   pushes the whole edi (`push edi`, upper 16 bits = the caller's stale edi), every callee reads only
//   the low word (`mov bx/dx/si, word [ebp+8]` at 0x45bf11, 0x45d847, 0x463434, 0x4480c9, 0x45c0ab,
//   0x45da28, 0x460415, 0x46345b), so the port passes lo16u(s0).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CGameScreen_part10.js — CGameScreen (no vtable, 0xaf4 bytes; ctor sub_4094b0), batch B_4143e8.
// Layout: docs/specs/structs/_layouts.json "CGameScreen"; spec UIObjectsBig.md §CGameScreen.
// Strict port of: sub_4143e8, sub_4144e2, sub_414580, sub_414683, sub_4146e0, sub_414760, sub_414855,
// sub_414a30, sub_414a94, sub_414be0, sub_414c00, sub_414c20.
//
// Representations used in this file (_conventions.md §4, §7b, §12):
//  - +0x20 is one JS Array of 18 zeroInit'ed CHudButton (stride 0x78; _conventions.md §12g): C this+0x20+i*0x78 is
//    field_0x20[i]; &this->+0x2f0 (= 0x20 + 6*0x78) is elemPtr(this.field_0x20, 6, 0x78) (§12b).
//  - +0x948 (CObList[10]) is a JS Array of zeroInit'ed CObList elements; +0x8b8 is a nested CObList object
//    (its CList at +0x8bc is field_0x8b8.field_0x4).
//  - Out-params of sub_414a30 / sub_414a94 are mem.js refs (.get/.set), as the callers pass them.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d).
//  - APP = G.data_477994 (mutable global ptr, _globals.json 0x477994); string table = G.data_4a0cc0.
// Read-only image data (_globals.json "mutable": false) is read with ro_i32.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_f64, ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { byteN, cbyte, elemPtr, fieldPtr, hi16s, hi16u, i16, idiv32, irem32, lo16s, lo16u, localRef, pack16, ref, setByteN, setHi16, setLo16, udiv32, uge, ugt, ult, wr16 } from "../runtime/mem.js";
import { CreateSolidBrush, DeleteObject, FillRect, FrameRect, GetCursorPos, GetKeyState } from "../runtime/win32.js";
import { add, div, fcomSW, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { CObList, setClass } from "./classes.ts";
import { strcpy, sprintf, crtFtol, crtOperatorNew, crtOperatorDelete, crtVecDtor, crtVecCtor, crtFloor, strcat } from "./crt.js";
import { ddLoadBitmap, ddColorMatch, ddSetColorKey } from "./free_402000.js";
import { playGameSound, formatNumberWithSpaces, readTickCount, setCdMusicMode } from "./free_407e51.js";
import { drawShadowedText } from "./free_40f126.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { parseChatPacket } from "./free_443ae4.js";
import { handleGameRankClick } from "./free_45f460.js";
// </imports>

// CGameScreen has no vtable; its member functions are methods of this class. zeroInit(obj, 'CGameScreen') gives an object its prototype.
export class CGameScreen {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_408e20 — PseudoC-result/sub_408e20.c; ghidra fcn.00408e20.c; disasm 0x408e20
    // __thiscall (ecx = this), plain ret (0x408e37). Clears the banner flag +0xa40.
    /** Clears the banner-visible flag +0xa40. */
    hideBanner(): any {
      this.isBannerShown = 0;                              // 0x408e27..0x408e2a: mov dword [eax+0xa40], 0x0
      return this;                                       // 0x408e27: eax = [ebp-0x4] (this)
    }

    // Port of sub_4094b0 — PseudoC-result/sub_4094b0.c; ghidra fcn.004094b0.c; disasm 0x4094b0
    // ctor. __thiscall/fastcall: ecx = this (@0x4094b9), plain ret (0x409830). Returns this.
    /** Constructor: builds HUD buttons, lists, colour table, view rect and default state; returns this. */
    initGameScreen(): any {
      // 0x4094bb..0x4094cb: push 0; push 0x402010 (CHudButton ctor); push 6; push 0x78; push this+0x20; call sub_46b8e8
      // (elements 0..5 of the 18-button array, §12g)
      crtVecCtor(this.hudButtons, 0x78, 6, 0x402010, 0);
      // 0x4094d0..0x4094e3: push 0; push 0x402010; push 0xc; push 0x78; push this+0x2f0; call sub_46b8e8
      // (this+0x2f0 = elements 6..17 of the 18-button array, §12g)
      crtVecCtor(elemPtr(this.hudButtons, 6, 0x78), 0x78, 0xc, 0x402010, 0);
      // 0x4094e8..0x4094f4: ecx = this+0x8b8; [ebp-0xc] = ecx; ecx += 4; call sub_41f2b0 (CList init of +0x8bc)
      const var_c = this.selectionList;
      var_c.field_0x4.initList();
      setClass(var_c, CObList);                           // 0x4094f9..0x4094fc: mov dword [ecx], 0x475910 (CObList vptr)
      this.messageLog.initMsgLog();                        // 0x409502..0x409508: lea ecx, [esi+0x914]; call sub_43c505
      // 0x40950d..0x40951f: push 0; push 0x414bc0 (CObList ctor); push 0xa; push 0x14; push this+0x948; call sub_46b8e8
      crtVecCtor(this.unitGroups, 0x14, 0xa, 0x414bc0, 0);
      this.backSurface = 0;                                  // 0x409524: mov dword [esi], 0x0
      this.buttonSurface = 0;                                  // 0x40952a: mov dword [esi+0x4], 0x0
      this.minimapSurface = 0;                                  // 0x409531: mov dword [esi+0x8], 0x0
      this.palette = 0;                                  // 0x409538: mov dword [esi+0xc], 0x0
      this.syncSurface = 0;                                 // 0x40953f: mov dword [esi+0x10], 0x0
      this.bloodSurface = 0;                                 // 0x409546: mov dword [esi+0x14], 0x0
      this.menuSurface = 0;                                 // 0x40954d: mov dword [esi+0x18], 0x0
      this.sprites = 0;                                 // 0x409554: mov dword [esi+0x1c], 0x0
      this.tooltipButtonIndex = -1;                               // 0x40955b: mov dword [esi+0x890], 0xffffffff
      // 0x409565..0x40956d: ebx = 0; [ebp-0x8] = this+0x20; edi = 0x476b18 (table of {int32 x, int32 y}, 8 bytes)
      // 0x409572: add esp, 0x3c (pops the three sub_46b8e8 calls' 15 slots); 0x409575: jmp 0x409831
      let ebx: any = 0;
      let edi: any = 0x476b18;
      do {
        // 0x409831..0x40983e: push 0x2b; push 0x2b; push [edi+0x4]; push [edi]; push ebx; ecx = [ebp-0x8]; call sub_4022e0
        this.hudButtons[ebx].setIdAndRect(ebx, ro_i32(edi), ro_i32(edi + 4), 0x2b, 0x2b);
        // 0x409843: add [ebp-0x8], 0x78 (next element)
        edi = edi + 8;                                    // 0x409847: add edi, 0x8
        ebx = ebx + 1;                                    // 0x40984a: inc ebx
      } while (ult(ebx, 6));                              // 0x40984b..0x40984e: cmp ebx, 0x6; jb 0x409831
      // 0x409850: jmp 0x40957a
      ebx = 6;                                            // 0x40957a: mov ebx, 0x6
      // 0x40957f..0x409585: [ebp-0x4] = this+0x2f0 (= this+0x20+ebx*0x78, element ebx of the 18-button array, §12g)
      edi = 0x476b48;                                     // 0x409588: mov edi, 0x476b48 (table of {int32 x, int32 y})
      do {
        // 0x40958d..0x40959a: push 0x1e; push 0x1e; push [edi+0x4]; push [edi]; push ebx; ecx = [ebp-0x4]; call sub_4022e0
        this.hudButtons[ebx].setIdAndRect(ebx, ro_i32(edi), ro_i32(edi + 4), 0x1e, 0x1e);
        // 0x40959f: add [ebp-0x4], 0x78 (next element)
        edi = edi + 8;                                    // 0x4095a3: add edi, 0x8
        ebx = ebx + 1;                                    // 0x4095a6: inc ebx
      } while (ult(ebx, 0x12));                           // 0x4095a7..0x4095aa: cmp ebx, 0x12; jb 0x40958d
      // 0x4095ac..0x4095b7: eax = [0x476c00] - [0x476bf8]; mov [esi+0x894], eax
      this.sliderValues[0] = (ro_i32(0x476c00) - ro_i32(0x476bf8)) | 0;
      this.sliderValues[1] = 0;                             // 0x4095bd..0x4095bf: xor eax, eax; mov [esi+0x898], eax
      this.sliderValues[2] = 0;                             // 0x4095c5: mov [esi+0x89c], eax
      this.sliderValues[3] = 0;                             // 0x4095cb: mov [esi+0x8a0], eax
      this.sliderValues[4] = 0;                             // 0x4095d1: mov [esi+0x8a4], eax
      this.activeSlider = -1;                               // 0x4095d7: mov dword [esi+0x8a8], 0xffffffff
      this.scrollX = 0;                                // 0x4095e1: mov [esi+0x8ac], eax
      this.scrollY = 0;                                // 0x4095e7: mov [esi+0x8b0], eax
      // 0x4095ed..0x4095f8: ecx = [0x477994]; call sub_414b20 (APP->+0xd878, CWorld); mov [esi+0x8b4], eax
      this.world = G.data_477994.getWorld();
      this.rubberBandState = 0;                                // 0x4095fe: mov dword [esi+0x8cc], 0x0
      this.armedButtonIndex = -1;                               // 0x409608: mov word [esi+0x8e0], 0xffff (int16)
      this.lastAnimTick = readTickCount() >>> 0;               // 0x409611..0x409616: call sub_408b87; mov [esi+0x8e4], eax
      this.colorTable[0] = 0xf2;                          // 0x40961c: mov word [esi+0x8e8], 0xf2
      this.colorTable[1] = 0x7;                           // 0x409625: mov word [esi+0x8ea], 0x7
      this.colorTable[2] = 0xf9;                          // 0x40962e: mov word [esi+0x8ec], 0xf9
      this.colorTable[3] = 0xfa;                          // 0x409637: mov word [esi+0x8ee], 0xfa
      this.colorTable[4] = 0xfc;                          // 0x409640: mov word [esi+0x8f0], 0xfc
      this.colorTable[5] = 0xf8;                          // 0x409649: mov word [esi+0x8f2], 0xf8
      this.colorTable[6] = 0xfe;                          // 0x409652: mov word [esi+0x8f4], 0xfe
      this.colorTable[7] = 0x0;                           // 0x40965b: mov word [esi+0x8f6], 0x0
      this.colorTable[8] = 0xfb;                          // 0x409664: mov word [esi+0x8f8], 0xfb
      this.colorTable[9] = 0xfd;                          // 0x40966d: mov word [esi+0x8fa], 0xfd
      this.isMinimapTerrainReady = 0;                                // 0x409676: mov dword [esi+0x8fc], 0x0
      // 0x409680..0x409692: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414b60; mov [esi+0x900], eax
      let eax: any = G.data_477994.getConfig().getViewInset();
      this.mapViewLeft = eax | 0;
      // 0x409698..0x40969d: cdq; sub eax, edx; sar eax (signed /2, truncating); mov [esi+0x904], eax
      this.mapViewTop = ((eax | 0) / 2) | 0;
      // 0x4096a3..0x4096b8: eax = 0x320 - 2*[esi+0x900]; ecx = &this->+0x908; mov [ecx], eax
      this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
      // 0x4096ba..0x4096c9: eax = 0x190 - 2*[esi+0x904]; mov [esi+0x90c], eax
      this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
      if (this.mapViewWidth < 0x190) {                      // 0x4096cf..0x4096d5: cmp dword [ecx], 0x190; jge 0x4096dd
        this.mapViewWidth = 0x190;                          // 0x4096d7: mov dword [ecx], 0x190
      }
      if (this.mapViewHeight < 0xc8) {                       // 0x4096dd..0x4096e8: cmp [esi+0x90c], 0xc8; jge 0x4096f0
        this.mapViewHeight = 0xc8;                           // 0x4096ea: mov [esi+0x90c], eax
      }
      if (this.mapViewHeight > 0x17c) {                      // 0x4096f0..0x4096fb: cmp [esi+0x90c], 0x17c; jle 0x409703
        this.mapViewHeight = 0x17c;                          // 0x4096fd: mov [esi+0x90c], eax
      }
      this.notifyFlag910 = 0;                                // 0x409703..0x409705: xor eax, eax; mov [esi+0x910], eax
      this.edgeScrollDirX = -1;                               // 0x40970b..0x409710: ecx = 0xffffffff; mov [esi+0x924], ecx
      this.edgeScrollDirY = -1;                               // 0x409716: mov [esi+0x928], ecx
      this.isAnimFrameDue = 0;                                // 0x40971c: mov [esi+0x92c], eax
      this.recruitButtonSlot = -1;                               // 0x409722: mov [esi+0x930], ecx
      this.recruitIconSprite = -1;                               // 0x409728: mov [esi+0x934], ecx
      this.textEntryWidget = 0;                                // 0x40972e: mov [esi+0x93c], eax
      this.hoveredMenuButton = -1;                               // 0x409734: mov [esi+0x940], ecx
      this.allyWindow = 0;                                // 0x40973a: mov [esi+0x944], eax
      this.selectedGroupNumber = -1;                               // 0x409740: mov [esi+0xa10], ecx
      this.messageSendWindow = 0;                                // 0x409746: mov [esi+0xa14], eax
      this.textEntryMode = -1;                               // 0x40974c: mov word [esi+0xa18], cx (0xffff, int16)
      this.createTick = readTickCount() >>> 0;               // 0x409753..0x409758: call sub_408b87; mov [esi+0xa1c], eax
      this.isRecruitInProgress = 0;                                // 0x40975e: mov dword [esi+0x938], 0x0
      this.rankWindow = 0;                                // 0x409768: mov dword [esi+0xa20], 0x0
      this.markerAnimFrame = 0;                                // 0x409772: mov dword [esi+0xa24], 0x0
      this.markedObject = 0;                                // 0x40977c: mov dword [esi+0xa28], 0x0
      G.data_477994.resetStats();                          // 0x409786..0x40978c: ecx = [0x477994]; call sub_414b80 (result unused)
      this.recruitOrderTick = 0;                                // 0x409791: mov dword [esi+0xa2c], 0x0
      this.bloodAnimFrame = 0;                                // 0x40979b: mov dword [esi+0xa30], 0x0
      // 0x4097a5..0x4097b0: ecx = [esi+0x8b4]; call sub_414ba0; mov byte [esi+0xa34], al
      this.syncPhaseSnapshot = this.world.getSyncPhase() & 0xff;
      this.syncWaitStartTick = readTickCount() >>> 0;               // 0x4097b6..0x4097bb: call sub_408b87; mov [esi+0xa38], eax
      this.isSyncWindowShown = 1;                                // 0x4097c1: mov dword [esi+0xa3c], 0x1
      // 0x4097cb..0x4097d4: push 0; push 5; ecx = 0x4a0cc0 (string table); call sub_467000
      eax = G.data_4a0cc0.getString(5, 0);
      // 0x4097d9..0x4097e1: push eax; push this+0xa94; call sub_469210 (strcpy)
      // UNVERIFIED: original can overflow +0xa94 (char[0x50]) here (decision X8: unbounded strcpy)
      strcpy(this.syncWindowText, eax);
      this.isBannerShown = 0;                                // 0x4097e6: mov dword [esi+0xa40], 0x0
      G.data_477994.loadSoundSlots(1);                       // 0x4097f0..0x4097f8: push 1; ecx = [0x477994]; call sub_41d255
      this.moneyWindow = 0;                                // 0x4097fd: mov dword [esi+0xae4], 0x0
      this.lastEdgeScrollTick = -350;                             // 0x409807: mov dword [esi+0xae8], 0xfffffea2
      this.edgeScrollSpeed = 0x32;                             // 0x409811: mov dword [esi+0xaec], 0x32
      this.infoWindow = 0;                                // 0x40981b: mov dword [esi+0xaf0], 0x0
      // 0x409825: add esp, 0x8 (pops the sub_469210 args)
      return this;                                         // 0x409828: mov eax, esi
    }

    // Port of sub_409855 — PseudoC-result/sub_409855.c; ghidra fcn.00409855.c; disasm 0x409855
    // Cleanup before delete. __thiscall (ecx = this, spilled @0x40985e), plain ret (0x409b43). No return value
    // (_abi.json returns "none").
    /** Cleanup before delete: clears selection/groups, deletes dialogs, releases surfaces and sprite set. */
    destroyGameScreen(): any {
      // 0x409861..0x40986c: ecx = [0x477994]; call sub_407800 (primary surface); mov [ebp-0x60], eax
      const var_60 = G.data_477994.getPrimarySurface();
      this.selectOnly(0);                              // 0x40986f..0x409874: push 0; ecx = [ebp-0x64]; call sub_4146e0
      // 0x409879..0x409891: [ebp-0x5c] = [ebp-0x58] = ebx = this+0x948 (CObList[10]); [ebp-0x54] = this+0xa10 (end)
      // 0x409894: jmp 0x409b44. ebx walks the elements; esi = ebx - [ebp-0x58] + [ebp-0x5c] is the same element.
      let k: any = 0;                                          // element index of ebx in +0x948
      do {
        const ebx = this.unitGroups[k];
        // 0x409b44..0x409b4c: push 0; push 4; ecx = ebx; call [[ebx]] (CObList vt+0x0)
        let eax: any = ebx.seek(4, 0);
        if (eax !== 0) {                                  // 0x409b4e..0x409b50: test eax, eax; je 0x409b75
          // 0x409b52..0x409b5d: esi = ebx - [ebp-0x58] + [ebp-0x5c]; edi = esi (same element)
          const edi = ebx;
          do {
            edi.removeCurrent();                         // 0x409b60..0x409b64: ecx = edi; call [[esi]+0xc] (CObList vt+0xc)
            eax = ebx.seek(4, 0);             // 0x409b67..0x409b6f: push 0; push 4; ecx = ebx; call [[ebx]]
          } while (eax !== 0);                            // 0x409b71..0x409b73: test eax, eax; jne 0x409b60
        }
        k = k + 1;                                        // 0x409b75: add ebx, 0x14
      } while (k < 10);                                   // 0x409b78..0x409b7d: cmp [ebp-0x54] (this+0xa10), ebx; ja 0x409b44
      // 0x409b7f: jmp 0x409899
      G.data_477994.setCursor(0);                       // 0x409899..0x4098a1: push 0; ecx = [0x477994]; call sub_41e970
      G.data_477994.loadSoundSlots(0);                       // 0x4098a6..0x4098ae: push 0; ecx = [0x477994]; call sub_41d255
      let ebx_2: any = 0;                                      // 0x4098b3: xor ebx, ebx
      do {
        G.data_477994.stopSound(ebx_2);                 // 0x4098b5..0x4098bc: push ebx; ecx = [0x477994]; call sub_41eaa0
        ebx_2 = ebx_2 + 1;                                // 0x4098c1: inc ebx
      } while (ult(ebx_2, 0xcd));                         // 0x4098c2..0x4098c8: cmp ebx, 0xcd; jb 0x4098b5
      G.data_477994.setFocusedWidget(0);                       // 0x4098ca..0x4098d2: push 0; ecx = [0x477994]; call sub_4072c0
      // 0x4098d7..0x4098e6: eax = this+0xaf0; ecx = [eax]; test ecx, ecx; [ebp-0x4c] = eax; je 0x409907
      let ecx: any = this.infoWindow;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x4098e8..0x4098ea: test ecx, ecx; je 0x4098fe
          ecx.releaseSurface();                                // 0x4098ec: call sub_447bf4 (CInfoWindow cleanup)
          crtOperatorDelete(this.infoWindow);                 // 0x4098f1..0x4098f6: push [eax]; call sub_46af0c (operator delete)
          // 0x4098fb: add esp, 0x4
        }
        this.infoWindow = 0;                           // 0x4098fe..0x409901: mov dword [eax], 0x0
      }
      // 0x409907..0x409916: eax = this+0x944; ecx = [eax]; test ecx, ecx; [ebp-0x44] = eax; je 0x409937
      ecx = this.allyWindow;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x409918..0x40991a: test ecx, ecx; je 0x40992e
          ecx.destroyAllyWin();                                // 0x40991c: call sub_45b970
          crtOperatorDelete(this.allyWindow);                 // 0x409921..0x409926: push [eax]; call sub_46af0c
          // 0x40992b: add esp, 0x4
        }
        this.allyWindow = 0;                           // 0x40992e..0x409931: mov dword [eax], 0x0
      }
      // 0x409937..0x409946: eax = this+0xa14; ecx = [eax]; test ecx, ecx; [ebp-0x3c] = eax; je 0x409967
      ecx = this.messageSendWindow;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x409948..0x40994a: test ecx, ecx; je 0x40995e
          ecx.destroyMessSend();                                // 0x40994c: call sub_45d2c8
          crtOperatorDelete(this.messageSendWindow);                 // 0x409951..0x409956: push [eax]; call sub_46af0c
          // 0x40995b: add esp, 0x4
        }
        this.messageSendWindow = 0;                           // 0x40995e..0x409961: mov dword [eax], 0x0
      }
      // 0x409967..0x409976: eax = this+0xa20; ecx = [eax]; test ecx, ecx; [ebp-0x34] = eax; je 0x409997
      ecx = this.rankWindow;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x409978..0x40997a: test ecx, ecx; je 0x40998e
          ecx.releaseSurface();                                // 0x40997c: call sub_4601c5
          crtOperatorDelete(this.rankWindow);                 // 0x409981..0x409986: push [eax]; call sub_46af0c
          // 0x40998b: add esp, 0x4
        }
        this.rankWindow = 0;                           // 0x40998e..0x409991: mov dword [eax], 0x0
      }
      // 0x409997..0x4099a6: eax = this+0xae4; ecx = [eax]; test ecx, ecx; [ebp-0x2c] = eax; je 0x4099c7
      ecx = this.moneyWindow;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x4099a8..0x4099aa: test ecx, ecx; je 0x4099be
          ecx.destroyMoneyWin();                                // 0x4099ac: call sub_462b30
          crtOperatorDelete(this.moneyWindow);                 // 0x4099b1..0x4099b6: push [eax]; call sub_46af0c
          // 0x4099bb: add esp, 0x4
        }
        this.moneyWindow = 0;                           // 0x4099be..0x4099c1: mov dword [eax], 0x0
      }
      // 0x4099c7..0x4099d6: eax = this+0x93c; ecx = [eax]; test ecx, ecx; [ebp-0x24] = eax; je 0x4099f7
      ecx = this.textEntryWidget;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x4099d8..0x4099da: test ecx, ecx; je 0x4099ee
          ecx.destructTextBox();                                // 0x4099dc: call sub_406114 (CTextWidget dtor)
          crtOperatorDelete(this.textEntryWidget);                 // 0x4099e1..0x4099e6: push [eax]; call sub_46af0c
          // 0x4099eb: add esp, 0x4
        }
        this.textEntryWidget = 0;                           // 0x4099ee..0x4099f1: mov dword [eax], 0x0
      }
      ecx = this.bloodSurface;                            // 0x4099f7..0x4099fa: mov ecx, [eax+0x14]
      if (ecx !== 0) {                                    // 0x4099fd..0x4099ff: test ecx, ecx; je 0x409a11
        ecx.release();                             // 0x409a01..0x409a04: push ecx; call [[ecx]+0x8] (Release)
        this.bloodSurface = 0;                            // 0x409a07..0x409a0a: mov dword [eax+0x14], 0x0
      }
      ecx = this.menuSurface;                            // 0x409a11..0x409a14: mov ecx, [eax+0x18]
      if (ecx !== 0) {                                    // 0x409a17..0x409a19: test ecx, ecx; je 0x409a2b
        ecx.release();                             // 0x409a1b..0x409a1e: push ecx; call [[ecx]+0x8] (Release)
        this.menuSurface = 0;                            // 0x409a21..0x409a24: mov dword [eax+0x18], 0x0
      }
      ecx = this.syncSurface;                            // 0x409a2b..0x409a2e: mov ecx, [eax+0x10]
      if (ecx !== 0) {                                    // 0x409a31..0x409a33: test ecx, ecx; je 0x409a45
        ecx.release();                             // 0x409a35..0x409a38: push ecx; call [[ecx]+0x8] (Release)
        this.syncSurface = 0;                            // 0x409a3b..0x409a3e: mov dword [eax+0x10], 0x0
      }
      ecx = this.backSurface;                             // 0x409a45..0x409a48: mov ecx, [eax]
      if (ecx !== 0) {                                    // 0x409a4a..0x409a4c: test ecx, ecx; je 0x409a5d
        ecx.release();                             // 0x409a4e..0x409a51: push ecx; call [[ecx]+0x8] (Release)
        this.backSurface = 0;                             // 0x409a54..0x409a57: mov dword [eax], 0x0
      }
      ecx = this.buttonSurface;                             // 0x409a5d..0x409a60: mov ecx, [eax+0x4]
      if (ecx !== 0) {                                    // 0x409a63..0x409a65: test ecx, ecx; je 0x409a77
        ecx.release();                             // 0x409a67..0x409a6a: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                             // 0x409a6d..0x409a70: mov dword [eax+0x4], 0x0
      }
      ecx = this.minimapSurface;                             // 0x409a77..0x409a7a: mov ecx, [eax+0x8]
      if (ecx !== 0) {                                    // 0x409a7d..0x409a7f: test ecx, ecx; je 0x409a91
        ecx.release();                             // 0x409a81..0x409a84: push ecx; call [[ecx]+0x8] (Release)
        this.minimapSurface = 0;                             // 0x409a87..0x409a8a: mov dword [eax+0x8], 0x0
      }
      if (this.palette !== 0) {                       // 0x409a91..0x409a98: cmp dword [eax+0xc], 0x0; je 0x409ac3
        if (var_60 !== 0) {                               // 0x409a9a..0x409a9e: cmp dword [ebp-0x60], 0x0; je 0x409aad
          var_60.setPalette(0);                 // 0x409aa0..0x409aaa: push 0; push [ebp-0x60]; call [[eax]+0x7c] (SetPalette)
        }
        ecx = this.palette;                           // 0x409aad..0x409ab0: mov ecx, [eax+0xc]
        ecx.release();                             // 0x409ab3..0x409ab6: push ecx; call [[ecx]+0x8] (Release)
        this.palette = 0;                             // 0x409ab9..0x409abc: mov dword [eax+0xc], 0x0
      }
      // 0x409ac3..0x409ad0: eax = this+0x1c; ecx = [eax]; test ecx, ecx; [ebp-0x4] = eax; je 0x409af1
      ecx = this.sprites;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x409ad2..0x409ad4: test ecx, ecx; je 0x409ae8
          ecx.destroyTileSet();                                // 0x409ad6: call sub_4376c3 (sprite set cleanup)
          crtOperatorDelete(this.sprites);                  // 0x409adb..0x409ae0: push [eax]; call sub_46af0c
          // 0x409ae5: add esp, 0x4
        }
        this.sprites = 0;                            // 0x409ae8..0x409aeb: mov dword [eax], 0x0
      }
      destroyUnitGroupLists(this.unitGroups);                     // 0x409af1..0x409afa: ecx = this+0x948; call sub_414be0
      this.messageLog.clearMessages();                     // 0x409aff..0x409b08: ecx = this+0x914; call sub_43c520
      // 0x409b0d..0x409b16: ebx = this+0x8b8; mov dword [ebx], 0x475910 (CObList vptr)
      const ebx_3 = this.selectionList;
      setClass(ebx_3, CObList);
      ebx_3.field_0x4.destroyList();                        // 0x409b1c..0x409b1f: lea ecx, [ebx+0x4]; call sub_41f2c7
      destroySmallHudButtons(elemPtr(this.hudButtons, 6, 0x78));   // 0x409b24..0x409b2d: ecx = this+0x2f0 (§12g); call sub_414c00
      destroyLargeHudButtons(this.hudButtons);                      // 0x409b32..0x409b38: ecx = this+0x20; call sub_414c20
      return; // eax not set: original returns caller's stale eax (0x409b43; sub_414c20 returns "none")
    }

    // Port of sub_409b84 — PseudoC-result/sub_409b84.c; ghidra fcn.00409b84.c; disasm 0x409b84
    // __thiscall (ecx = this, s0 = game object), ret 4 (0x409c20). Toggles s0's membership in the selection list +0x8b8.
    /** Adds the object to the selection list or removes it if already selected. */
    toggleObjectSelection(object: any): any {
      // 0x409b93..0x409ba5: push 0; push 4; ecx = this+0x8b8; [ebp-0x4] = ecx; call [[ecx]] (CObList vt+0x0)
      const var_4 = this.selectionList;
      let ebx: any = var_4.seek(4, 0);
      if (ebx !== 0 && object !== ebx) {                     // 0x409ba9..0x409baf: test ebx, ebx; je 0x409bc8; cmp edi, ebx; je 0x409bc8
        const esi = var_4;                                // 0x409bb1: mov esi, [ebp-0x4]
        do {
          ebx = esi.seek(5, 0);               // 0x409bb4..0x409bbe: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
        } while (ebx !== 0 && object !== ebx);               // 0x409bc0..0x409bc6: test ebx, ebx; je 0x409bc8; cmp edi, ebx; jne 0x409bb4
      }
      if (ebx === 0) {                                    // 0x409bc8..0x409bca: test ebx, ebx; jne 0x409bef
        object.setSelected(1);                         // 0x409bcc..0x409bd2: push 1; ecx = edi; call [[edi]+0x70]
        // 0x409bd5..0x409bea: push edi; push 8; ecx = this+0x8b8; call [[this+0x8b8]+0x4] (CObList vt+0x4)
        this.selectionList.insert(8, object);
      } else {
        object.setSelected(0);                         // 0x409bef..0x409bf5: push 0; ecx = edi; call [[edi]+0x70]
        // 0x409bf8..0x409c0a: ecx = this+0x8b8; call [[this+0x8b8]+0xc] (CObList vt+0xc)
        this.selectionList.removeCurrent();
      }
      this.selectedGroupNumber = -1;                             // 0x409c0d..0x409c10: mov dword [eax+0xa10], 0xffffffff
      return this;                                       // 0x409c0d: eax = [ebp-0x8] (this)
    }

    // Port of sub_409c23 — PseudoC-result/sub_409c23.c; ghidra fcn.00409c23.c; disasm 0x409c23
    // __thiscall (ecx = this), plain ret (0x409c5c). Every 0xfa ms: sets the redraw flag +0x92c and advances the
    // sprite set's animation counter (sub_414ca0).
    /** Every 250 ms sets the redraw flag and advances the sprite set's animation counter. */
    tickSpriteAnimation(): any {
      let eax: any = readTickCount();                             // 0x409c2a: call sub_408b87
      const esi = eax;                                    // 0x409c2f: mov esi, eax
      // 0x409c31..0x409c3f: ecx = [ebx+0x8e4] + 0xfa; cmp ecx, esi; jge 0x409c59 (signed)
      if (((this.lastAnimTick + 0xfa) | 0) < (esi | 0)) {
        this.isAnimFrameDue = 1;                              // 0x409c41: mov dword [ebx+0x92c], 0x1
        eax = this.sprites.advanceGlobalFrame();                 // 0x409c4b..0x409c4e: ecx = [ebx+0x1c]; call sub_414ca0
        this.lastAnimTick = esi >>> 0;                      // 0x409c53: mov [ebx+0x8e4], esi
      }
      return eax;                                         // 0x409c59..0x409c5c: eax = sub_414ca0 result or the tick
    }

    // Port of sub_409c60 — PseudoC-result/sub_409c60.c; ghidra fcn.00409c60.c; disasm 0x409c60
    // __thiscall (ecx = this, s0 = index of the slider that was changed, s1 = push-to-world flag), ret 8 (0x409e4b).
    // Converts the five slider values +0x894[0..4] to percentages (piecewise-linear, tables 0x476d0c.. / 0x476d1c..),
    // rescales the other four so the total is 100, converts them back, and (if s1) stores the percentages in the world
    // (sub_414cb0). All float32 temporaries are frame slots: [ebp-0x28] sum, [ebp-0x24..-0x14] float[5],
    // [ebp-0x10] remainder, [ebp-0xc] / [ebp-0x8] fill values.
    // UNVERIFIED: s0 outside 0..4 makes the original read/write other frame slots through [ebp+4*s0-0x24] /
    // [ebp+4*s0-0x20]; that cannot be represented here (callers pass the +0x8a8 slot index).
    /** Rescales the five budget sliders to total 100% around the changed one; optionally stores them. */
    rebalanceSliders(changedIndex: any, pushToWorld: any): any {
      let eax: any = 0;                                        // eax tracked for the return value only
      let sw: any;
      let st: any;
      let var_28: any = toFloat32(fromInt32(0));               // 0x409c6c..0x409c6e: fldz; fstp dword [ebp-0x28]
      const var_24 = [0, 0, 0, 0, 0];                     // float[5] at [ebp-0x24]; every entry is written by the first loop
      let var_10: any = 0;                                     // [ebp-0x10]
      let var_c: any = 0;                                      // [ebp-0xc]
      let var_8: any = 0;                                      // [ebp-0x8]
      // 0x409c71..0x409c7f: ebx = 0; ecx = this+0x894; esi = &var_24[0]; edx = 0; 0x409c81: jmp 0x409e4e
      let ebx: any = 0;
      do {
        eax = this.sliderValues[ebx] | 0;                // 0x409e4e: mov eax, [edx+ecx]
        if (eax < ro_i32(0x476d0c)) {                     // 0x409e51..0x409e57: cmp eax, [0x476d0c] (49); jl 0x409f1e
          st = fromInt32(this.sliderValues[ebx] | 0);    // 0x409f1e: fild dword [edx+ecx]
          st = mul(st, fromDouble(ro_f32(0x476d40)));     // 0x409f21: fmul dword [0x476d40] (20.0)
          st = div(st, fromDouble(ro_f32(0x476d1c)));     // 0x409f27: fdiv dword [0x476d1c] (49.0)
          var_24[ebx] = toFloat32(st);                    // 0x409f2d: fstp dword [esi]
        } else if (eax < ro_i32(0x476d10)) {              // 0x409e5d..0x409e63: cmp eax, [0x476d10] (88); jl 0x409f31
          st = fromInt32(this.sliderValues[ebx] | 0);    // 0x409f31: fild dword [edx+ecx]
          st = sub(st, fromDouble(ro_f32(0x476d30)));     // 0x409f34: fsub dword [0x476d30] (49.0)
          st = mul(st, fromDouble(ro_f32(0x476d40)));     // 0x409f3a: fmul dword [0x476d40] (20.0)
          st = div(st, fromDouble(ro_f32(0x476d20)));     // 0x409f40: fdiv dword [0x476d20] (39.0)
          st = add(st, fromDouble(ro_f32(0x476d40)));     // 0x409f46: fadd dword [0x476d40] (20.0)
          var_24[ebx] = toFloat32(st);                    // 0x409f4c: fstp dword [esi]
        } else if (eax < ro_i32(0x476d14)) {              // 0x409e69..0x409e6f: cmp eax, [0x476d14] (108); jl 0x409f53
          st = fromInt32(this.sliderValues[ebx] | 0);    // 0x409f53: fild dword [edx+ecx]
          st = sub(st, fromDouble(ro_f32(0x476d34)));     // 0x409f56: fsub dword [0x476d34] (88.0)
          st = mul(st, fromDouble(ro_f32(0x476d40)));     // 0x409f5c: fmul dword [0x476d40] (20.0)
          st = div(st, fromDouble(ro_f32(0x476d24)));     // 0x409f62: fdiv dword [0x476d24] (20.0)
          st = add(st, fromDouble(ro_f32(0x476d4c)));     // 0x409f68: fadd dword [0x476d4c] (40.0)
          var_24[ebx] = toFloat32(st);                    // 0x409f6e: fstp dword [esi]
        } else if (eax < ro_i32(0x476d18)) {              // 0x409e75..0x409e7b: cmp eax, [0x476d18] (122); jge 0x409e9f
          const var_34 = eax;                             // 0x409e7d: mov [ebp-0x34], eax
          st = fromInt32(var_34);                         // 0x409e80: fild dword [ebp-0x34]
          st = sub(st, fromDouble(ro_f32(0x476d38)));     // 0x409e83: fsub dword [0x476d38] (108.0)
          st = mul(st, fromDouble(ro_f32(0x476d40)));     // 0x409e89: fmul dword [0x476d40] (20.0)
          st = div(st, fromDouble(ro_f32(0x476d28)));     // 0x409e8f: fdiv dword [0x476d28] (14.0)
          st = add(st, fromDouble(ro_f32(0x476d44)));     // 0x409e95: fadd dword [0x476d44] (60.0)
          var_24[ebx] = toFloat32(st);                    // 0x409e9b: fstp dword [esi]
        } else {
          st = fromInt32(this.sliderValues[ebx] | 0);    // 0x409e9f: fild dword [edx+ecx]
          st = sub(st, fromDouble(ro_f32(0x476d3c)));     // 0x409ea2: fsub dword [0x476d3c] (122.0)
          st = mul(st, fromDouble(ro_f32(0x476d40)));     // 0x409ea8: fmul dword [0x476d40] (20.0)
          st = div(st, fromDouble(ro_f32(0x476d2c)));     // 0x409eae: fdiv dword [0x476d2c] (12.0)
          st = add(st, fromDouble(ro_f32(0x476d48)));     // 0x409eb4: fadd dword [0x476d48] (80.0)
          var_24[ebx] = toFloat32(st);                    // 0x409eba: fstp dword [esi]
        }
        if (ebx !== (changedIndex | 0)) {                         // 0x409ebc..0x409ebf: cmp ebx, [ebp+0x8]; je 0x409ec9
          // 0x409ec1..0x409ec6: fld dword [esi]; fadd dword [ebp-0x28]; fstp dword [ebp-0x28]
          var_28 = toFloat32(add(fromDouble(var_24[ebx]), fromDouble(var_28)));
        }
        eax = 4;                                          // 0x409ec9: mov eax, 0x4 (esi += 4; edx += 4)
        ebx = ebx + 1;                                    // 0x409ed2: inc ebx
      } while (ult(ebx, 5));                              // 0x409ed3..0x409ed6: cmp ebx, 0x5; jb 0x409e4e
      // 0x409edc: jmp 0x409c86
      eax = changedIndex | 0;                                     // 0x409c8c: mov eax, [ebp+0x8]
      // 0x409c86..0x409c95: fld dword [0x476d50] (100.0); fld dword [ebp+4*eax-0x24]; fsubp st(1), st; fstp [ebp-0x10]
      var_10 = toFloat32(sub(fromDouble(ro_f32(0x476d50)), fromDouble(var_24[eax])));
      // 0x409c98..0x409ca2: fld dword [ebp-0x28]; ftst; fnstsw ax; sahf; fstp st(0); jbe 0x409cd1
      sw = fcomSW(fromDouble(var_28), fromInt32(0));
      if ((sw & 0x4100) === 0) {                          // ja: sum > 0
        ebx = 0;                                          // 0x409ca4: xor ebx, ebx
        if ((changedIndex | 0) > ebx) {                           // 0x409ca6..0x409ca9: cmp [ebp+0x8], ebx; jg 0x409ee1
          // 0x409ee1: ecx = &var_24[0]
          do {
            // 0x409ee4..0x409eec: fld dword [ecx]; fmul dword [ebp-0x10]; fdiv dword [ebp-0x28]; fstp dword [ecx]
            st = mul(fromDouble(var_24[ebx]), fromDouble(var_10));
            st = div(st, fromDouble(var_28));
            var_24[ebx] = toFloat32(st);
            ebx = ebx + 1;                                // 0x409eee..0x409ef1: add ecx, 0x4; inc ebx
          } while (ebx < (changedIndex | 0));                     // 0x409ef2..0x409ef5: cmp ebx, [ebp+0x8]; jl 0x409ee4
          // 0x409ef7: jmp 0x409caf
        }
        ebx = ((changedIndex | 0) + 1) | 0;                       // 0x409caf..0x409cb2: mov ebx, [ebp+0x8]; inc ebx
        if (ebx < 5) {                                    // 0x409cb3..0x409cb6: cmp ebx, 0x5; jge 0x409d03
          // 0x409cb8: lea ecx, [ebp+4*ebx-0x24]
          do {
            // 0x409cbc..0x409cc4: fld dword [ecx]; fmul dword [ebp-0x10]; fdiv dword [ebp-0x28]; fstp dword [ecx]
            st = mul(fromDouble(var_24[ebx]), fromDouble(var_10));
            st = div(st, fromDouble(var_28));
            var_24[ebx] = toFloat32(st);
            ebx = ebx + 1;                                // 0x409cc6..0x409cc9: add ecx, 0x4; inc ebx
          } while (ebx < 5);                              // 0x409cca..0x409ccf: cmp ebx, 0x5; jge 0x409d03; jmp 0x409cbc
        }
      } else {
        ebx = 0;                                          // 0x409cd1: xor ebx, ebx
        if ((changedIndex | 0) > ebx) {                           // 0x409cd3..0x409cd6: cmp [ebp+0x8], ebx; jg 0x409efc
          // 0x409efc..0x409f05: fld dword [ebp-0x10]; fdiv dword [0x476d54] (4.0); fstp dword [ebp-0xc]
          var_c = toFloat32(div(fromDouble(var_10), fromDouble(ro_f32(0x476d54))));
          // 0x409f08: ecx = &var_24[0]
          do {
            var_24[ebx] = var_c;                          // 0x409f0b..0x409f0e: fld dword [ebp-0xc]; fstp dword [ecx] (exact)
            ebx = ebx + 1;                                // 0x409f10..0x409f13: add ecx, 0x4; inc ebx
          } while (ebx < (changedIndex | 0));                     // 0x409f14..0x409f17: cmp ebx, [ebp+0x8]; jl 0x409f0b
          // 0x409f19: jmp 0x409cdc
        }
        ebx = ((changedIndex | 0) + 1) | 0;                       // 0x409cdc..0x409cdf: mov ebx, [ebp+0x8]; inc ebx
        if (ebx < 5) {                                    // 0x409ce0..0x409ce3: cmp ebx, 0x5; jge 0x409d03
          // 0x409ce5..0x409cee: fld dword [ebp-0x10]; fdiv dword [0x476d54] (4.0); fstp dword [ebp-0x8]
          var_8 = toFloat32(div(fromDouble(var_10), fromDouble(ro_f32(0x476d54))));
          // 0x409cf1: lea ecx, [ebp+4*ebx-0x24]
          do {
            var_24[ebx] = var_8;                          // 0x409cf5..0x409cf8: fld dword [ebp-0x8]; fstp dword [ecx] (exact)
            ebx = ebx + 1;                                // 0x409cfa..0x409cfd: add ecx, 0x4; inc ebx
          } while (ebx < 5);                              // 0x409cfe..0x409d01: cmp ebx, 0x5; jl 0x409cf5
        }
      }
      var_28 = toFloat32(fromInt32(0));                   // 0x409d03..0x409d05: fldz; fstp dword [ebp-0x28]
      // 0x409d08: lea ebx, [ebp-0x24]; loop while ebx < &[ebp-0x10] (unsigned jb) → entries 0..4
      for (let k: any = 0; k < 5; k++) {
        // 0x409d0b..0x409d10: fld dword [ebx]; fadd dword [ebp-0x28]; fstp dword [ebp-0x28]
        var_28 = toFloat32(add(fromDouble(var_24[k]), fromDouble(var_28)));
        // 0x409d13..0x409d1f: mov eax, 0x4; add ebx, eax; lea ecx, [ebp-0x10]; cmp ebx, ecx; jb 0x409d0b
      }
      eax = 4;                                            // 0x409d13: mov eax, 0x4
      // 0x409d21..0x409d2f: fld dword [ebp-0x28]; fcomp dword [0x476d50] (100.0); fnstsw ax; sahf; jae 0x409d5b; jp 0x409d5b
      sw = fcomSW(fromDouble(var_28), fromDouble(ro_f32(0x476d50)));
      if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {     // CF = 1 (below) and PF = 0 (ordered)
        eax = changedIndex | 0;                                   // 0x409d31: mov eax, [ebp+0x8]
        if (eax < 4) {                                    // 0x409d34..0x409d37: cmp eax, 0x4; jge 0x409d4c
          // 0x409d39..0x409d46: fld dword [0x476d50]; fsub dword [ebp-0x28]; fadd dword [ebp+4*eax-0x20];
          //                     fstp dword [ebp+4*eax-0x20] (entry eax+1)
          st = sub(fromDouble(ro_f32(0x476d50)), fromDouble(var_28));
          st = add(st, fromDouble(var_24[eax + 1]));
          var_24[eax + 1] = toFloat32(st);
        } else {
          // 0x409d4c..0x409d58: fld dword [0x476d50]; fsub dword [ebp-0x28]; fadd dword [ebp-0x24]; fstp dword [ebp-0x24]
          st = sub(fromDouble(ro_f32(0x476d50)), fromDouble(var_28));
          st = add(st, fromDouble(var_24[0]));
          var_24[0] = toFloat32(st);
        }
      }
      // 0x409d5b..0x409d6c: ebx = 0; ecx = this+0x894; [ebp-0x4] = ecx; esi = &var_24[0]; edi = 0
      const var_4 = this.sliderValues;
      ebx = 0;
      do {
        if (ebx !== (changedIndex | 0)) {                         // 0x409d6e..0x409d71: cmp ebx, [ebp+0x8]; je 0x409e0b
          // 0x409d77..0x409d84: fld dword [esi]; fcomp dword [0x476d58] (21.0); fnstsw ax; sahf; jp 0x409d8a; jb 0x409f75
          sw = fcomSW(fromDouble(var_24[ebx]), fromDouble(ro_f32(0x476d58)));
          if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
            st = fromDouble(var_24[ebx]);                 // 0x409f75: fld dword [esi]
            st = mul(st, fromDouble(ro_f32(0x476d1c)));   // 0x409f77: fmul dword [0x476d1c] (49.0)
            st = div(st, fromDouble(ro_f32(0x476d40)));   // 0x409f7d: fdiv dword [0x476d40] (20.0)
            eax = crtFtol(st);                         // 0x409f83: call sub_469efb (ST0 -> int32, chop)
            var_4[ebx] = eax | 0;                         // 0x409f88..0x409f8b: ecx = [ebp-0x4]; mov [edi+ecx], eax
          } else {
            // 0x409d8a..0x409d97: fld dword [esi]; fcomp dword [0x476d5c] (41.0); fnstsw ax; sahf; jp 0x409d9d; jb 0x409f93
            sw = fcomSW(fromDouble(var_24[ebx]), fromDouble(ro_f32(0x476d5c)));
            if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
              st = fromDouble(var_24[ebx]);               // 0x409f93: fld dword [esi]
              st = sub(st, fromDouble(ro_f32(0x476d40))); // 0x409f95: fsub dword [0x476d40] (20.0)
              st = mul(st, fromDouble(ro_f32(0x476d20))); // 0x409f9b: fmul dword [0x476d20] (39.0)
              st = div(st, fromDouble(ro_f32(0x476d40))); // 0x409fa1: fdiv dword [0x476d40] (20.0)
              st = add(st, fromDouble(ro_f32(0x476d30))); // 0x409fa7: fadd dword [0x476d30] (49.0)
              eax = crtFtol(st);                       // 0x409fad: call sub_469efb
              var_4[ebx] = eax | 0;                       // 0x409fb2..0x409fb5: mov [edi+ecx], eax
            } else {
              // 0x409d9d..0x409daa: fld dword [esi]; fcomp dword [0x476d60] (61.0); fnstsw ax; sahf; jp 0x409db0; jb 0x409fbd
              sw = fcomSW(fromDouble(var_24[ebx]), fromDouble(ro_f32(0x476d60)));
              if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
                st = fromDouble(var_24[ebx]);               // 0x409fbd: fld dword [esi]
                st = sub(st, fromDouble(ro_f32(0x476d4c))); // 0x409fbf: fsub dword [0x476d4c] (40.0)
                st = mul(st, fromDouble(ro_f32(0x476d24))); // 0x409fc5: fmul dword [0x476d24] (20.0)
                st = div(st, fromDouble(ro_f32(0x476d40))); // 0x409fcb: fdiv dword [0x476d40] (20.0)
                st = add(st, fromDouble(ro_f32(0x476d34))); // 0x409fd1: fadd dword [0x476d34] (88.0)
                eax = crtFtol(st);                       // 0x409fd7: call sub_469efb
                var_4[ebx] = eax | 0;                       // 0x409fdc..0x409fdf: mov [edi+ecx], eax
              } else {
                // 0x409db0..0x409dbd: fld dword [esi]; fcomp dword [0x476d64] (81.0); fnstsw ax; sahf; jae 0x409de6; jp 0x409de6
                sw = fcomSW(fromDouble(var_24[ebx]), fromDouble(ro_f32(0x476d64)));
                if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
                  st = fromDouble(var_24[ebx]);               // 0x409dbf: fld dword [esi]
                  st = sub(st, fromDouble(ro_f32(0x476d44))); // 0x409dc1: fsub dword [0x476d44] (60.0)
                  st = mul(st, fromDouble(ro_f32(0x476d28))); // 0x409dc7: fmul dword [0x476d28] (14.0)
                  st = div(st, fromDouble(ro_f32(0x476d40))); // 0x409dcd: fdiv dword [0x476d40] (20.0)
                  st = add(st, fromDouble(ro_f32(0x476d38))); // 0x409dd3: fadd dword [0x476d38] (108.0)
                  eax = crtFtol(st);                       // 0x409dd9: call sub_469efb
                  var_4[ebx] = eax | 0;                       // 0x409dde..0x409de1: mov [edi+ecx], eax
                } else {
                  st = fromDouble(var_24[ebx]);               // 0x409de6: fld dword [esi]
                  st = sub(st, fromDouble(ro_f32(0x476d48))); // 0x409de8: fsub dword [0x476d48] (80.0)
                  st = mul(st, fromDouble(ro_f32(0x476d2c))); // 0x409dee: fmul dword [0x476d2c] (12.0)
                  st = div(st, fromDouble(ro_f32(0x476d40))); // 0x409df4: fdiv dword [0x476d40] (20.0)
                  st = add(st, fromDouble(ro_f32(0x476d3c))); // 0x409dfa: fadd dword [0x476d3c] (122.0)
                  eax = crtFtol(st);                       // 0x409e00: call sub_469efb
                  var_4[ebx] = eax | 0;                       // 0x409e05..0x409e08: mov [edi+ecx], eax
                }
              }
            }
          }
        }
        // 0x409e0b..0x409e12: ecx = 4; esi += 4; edi += 4
        ebx = ebx + 1;                                    // 0x409e14: inc ebx
      } while (ult(ebx, 5));                              // 0x409e15..0x409e18: cmp ebx, 0x5; jb 0x409d6e
      if (pushToWorld !== 0) {                                   // 0x409e1e..0x409e22: cmp dword [ebp+0xc], 0x0; je 0x409e45
        // 0x409e24..0x409e2f: ebx = 0; edi = this+0x8b4; esi = &var_24[0]
        ebx = 0;
        do {
          // 0x409e32..0x409e37: push dword [esi] (float32 bits); push ebx; ecx = [edi]; call sub_414cb0
          eax = this.world.setCategoryFactor(ebx, var_24[ebx]);
          ebx = ebx + 1;                                  // 0x409e3c..0x409e3f: add esi, 0x4; inc ebx
        } while (ult(ebx, 5));                            // 0x409e40..0x409e43: cmp ebx, 0x5; jb 0x409e32
      }
      // 0x409e45..0x409e4b: ret 0x8. eax = the last sub_414cb0 result (s1 != 0) or the last sub_469efb result.
      return eax;
    }

    // Port of sub_409fe7 — PseudoC-result/sub_409fe7.c; ghidra fcn.00409fe7.c; disasm 0x409fe7
    // __thiscall (ecx = this, s0 = packed map cell (lo16 x, hi16 y), passed through to sub_414a30), ret 4 (0x40a115).
    // Centres the view on the cell: computes the cell's screen position, subtracts half the viewport and clamps the
    // scroll to [0, (W+H)*data_476b10 - +0x908] x [-data_476b04, (W+H)*data_476b14 - +0x90c]. Returns the new scroll Y.
    /** Scrolls the view so the packed map cell is centred, clamped to the map; returns new scroll Y. */
    centerViewOnCell(cell: any): any {
      const var_10 = localRef(0);                         // [ebp-0x10]; written by sub_414a30
      const var_14 = localRef(0);                         // [ebp-0x14]; written by sub_414a30
      // 0x409ff0..0x409ffd: push &[ebp-0x10]; push &[ebp-0x14]; push [ebp+0x8]; ecx = ebx; call sub_414a30
      this.cellToScreen(cell, var_14, var_10);
      // 0x40a002..0x40a00d: eax = [ebx+0x908]; cdq; sub eax, edx; sar eax; sub [ebp-0x14], eax
      var_14.set((var_14.get() - ((this.mapViewWidth / 2) | 0)) | 0);
      // 0x40a010..0x40a01b: eax = [ebx+0x90c]; cdq; sub eax, edx; sar eax; sub [ebp-0x10], eax
      var_10.set((var_10.get() - ((this.mapViewHeight / 2) | 0)) | 0);
      if (var_14.get() < 0) {                             // 0x40a01e..0x40a023: xor eax, eax; cmp [ebp-0x14], eax; jns 0x40a028
        var_14.set(0);                                    // 0x40a025: mov [ebp-0x14], eax
      }
      // 0x40a028..0x40a030: eax = &this->+0x8b4; ecx = [eax]; [ebp-0xc] = eax
      // 0x40a033..0x40a038: call sub_414cd0 (map W, ax); cwde; push eax
      let eax: any = i16(this.world.getMapWidth());
      // 0x40a03a..0x40a04a: ecx = [[ebp-0xc]]; call sub_414cf0 (map H, ax); movsx ecx, cx; pop eax; add eax, ecx
      eax = (eax + i16(this.world.getMapHeight())) | 0;
      eax = Math.imul(eax, ro_i32(0x476b10));             // 0x40a04c: imul eax, [0x476b10]
      eax = (eax - this.mapViewWidth) | 0;                  // 0x40a053: sub eax, [ebx+0x908]
      if (eax < var_14.get()) {                           // 0x40a059..0x40a05c: cmp eax, [ebp-0x14]; jge 0x40a08c
        // 0x40a05e..0x40a089: the same expression is recomputed (both getters called again) and stored to [ebp-0x14]
        eax = i16(this.world.getMapWidth());           // 0x40a061..0x40a068: call sub_414cd0; cwde
        eax = (eax + i16(this.world.getMapHeight())) | 0; // 0x40a06d..0x40a07a: call sub_414cf0; movsx ecx, cx; add eax, ecx
        eax = Math.imul(eax, ro_i32(0x476b10));           // 0x40a07c: imul eax, [0x476b10]
        eax = (eax - this.mapViewWidth) | 0;                // 0x40a083: sub eax, [ebx+0x908]
        var_14.set(eax);                                  // 0x40a089: mov [ebp-0x14], eax
      }
      eax = (-ro_i32(0x476b04)) | 0;                      // 0x40a08c..0x40a091: mov eax, [0x476b04]; neg eax
      if (eax > var_10.get()) {                           // 0x40a093..0x40a096: cmp eax, [ebp-0x10]; jle 0x40a09b
        var_10.set(eax);                                  // 0x40a098: mov [ebp-0x10], eax
      }
      // 0x40a09b..0x40a0a3: eax = &this->+0x8b4; ecx = [eax]; [ebp-0x4] = eax
      eax = i16(this.world.getMapWidth());             // 0x40a0a6..0x40a0ab: call sub_414cd0; cwde
      eax = (eax + i16(this.world.getMapHeight())) | 0; // 0x40a0ad..0x40a0bd: call sub_414cf0; movsx ecx, cx; add eax, ecx
      eax = Math.imul(eax, ro_i32(0x476b14));             // 0x40a0bf: imul eax, [0x476b14]
      eax = (eax - this.mapViewHeight) | 0;                  // 0x40a0c6: sub eax, [ebx+0x90c]
      if (eax < var_10.get()) {                           // 0x40a0cc..0x40a0cf: cmp eax, [ebp-0x10]; jge 0x40a0ff
        eax = i16(this.world.getMapWidth());           // 0x40a0d4..0x40a0db: call sub_414cd0; cwde
        eax = (eax + i16(this.world.getMapHeight())) | 0; // 0x40a0e0..0x40a0ed: call sub_414cf0; movsx ecx, cx; add eax, ecx
        eax = Math.imul(eax, ro_i32(0x476b14));           // 0x40a0ef: imul eax, [0x476b14]
        eax = (eax - this.mapViewHeight) | 0;                // 0x40a0f6: sub eax, [ebx+0x90c]
        var_10.set(eax);                                  // 0x40a0fc: mov [ebp-0x10], eax
      }
      this.scrollX = var_14.get() | 0;                 // 0x40a0ff..0x40a102: mov eax, [ebp-0x14]; mov [ebx+0x8ac], eax
      eax = var_10.get() | 0;                             // 0x40a108: mov eax, [ebp-0x10]
      this.scrollY = eax;                              // 0x40a10b: mov [ebx+0x8b0], eax
      return eax;                                         // 0x40a111..0x40a115: ret 0x4 (eax = new scroll Y)
    }

    // Port of sub_40a118 — PseudoC-result/sub_40a118.c; ghidra fcn.0040a118.c; disasm 0x40a118
    // __thiscall (ecx = this, s0 = button index 0..17), ret 4 (0x40a156). Clears HUD button s0 (sub_402050), addressing
    // the 18-button array at +0x20 (§12g; UIObjectsBig.md "Quirk"). No return value (_abi.json returns "none").
    /** Clears HUD button buttonIndex (0..17) of the 18-button array. */
    clearHudButton(buttonIndex: any): any {
      const ebx = buttonIndex | 0;                               // 0x40a120: mov ebx, [ebp+0x8]
      if (ebx < 6) {                                      // 0x40a123..0x40a126: cmp ebx, 0x6; jge 0x40a138
        // 0x40a128..0x40a133: ecx = ebx*0x78 + this + 0x20; call sub_402050
        // UNVERIFIED: a negative index addresses memory before +0x20 in the original (not representable; the element
        // lookup below yields undefined and the call throws).
        this.hudButtons[ebx].clearCommand();
      }
      if (ebx > 5 && ebx < 0x12) {                        // 0x40a138..0x40a140: cmp ebx, 0x5; jle; cmp ebx, 0x12; jge 0x40a152
        // 0x40a142..0x40a14d: ecx = ebx*0x78 + this + 0x20 (element ebx of the 18-button array, §12g); call sub_402050
        this.hudButtons[ebx].clearCommand();
      }
      return; // eax not set: original returns caller's stale eax (0x40a152..0x40a156 when neither call is made)
    }

    // Port of sub_40a160 — PseudoC-result/sub_40a160.c; ghidra fcn.0040a160.c; disasm 0x40a160
    // __thiscall (ecx = this, s0 = IDirectDraw*), ret 4 (0x40a237/0x40a242). Creates the 0xc8x0xc8 off-screen surface
    // +0x8, loads the screen (sub_40fa16), selects the first object of list 4 (or list 3) of the world, centres the
    // view on it and starts the game. Returns 1, or 0 on failure.
    /** Creates the minimap surface, loads resources, selects and centres on a first object; returns 1/0. */
    startScreen(directDraw: any): any {
      // DDSURFACEDESC at [ebp-0x6c] (0x6c bytes, §12d)
      // UNVERIFIED: the fields not written below are stack-uninitialised in the original (zero here).
      const var_6c = zeroInit({}, 'W32_DDSURFACEDESC');
      var_6c.field_0x0 = 0x6c;                            // 0x40a16b: mov dword [ebp-0x6c], 0x6c (dwSize)
      var_6c.field_0x4 = 0x7;                             // 0x40a172: mov dword [ebp-0x68], 0x7 (dwFlags)
      var_6c.field_0x68 = 0x40;                           // 0x40a179: mov dword [ebp-0x4], 0x40 (ddsCaps.dwCaps)
      var_6c.field_0x8 = 0xc8;                            // 0x40a180..0x40a185: mov [ebp-0x64], eax (dwHeight = 0xc8)
      var_6c.field_0xc = 0xc8;                            // 0x40a188: mov [ebp-0x60], eax (dwWidth = 0xc8)
      // 0x40a18b..0x40a19d: push 0; push &this->+0x8; push &[ebp-0x6c]; push s0; call [[s0]+0x18] (CreateSurface)
      let eax: any = directDraw.createSurface(var_6c, ref(this, 'field_0x8'), 0);
      if (eax !== 0) {                                    // 0x40a1a0..0x40a1a2: test eax, eax; jne 0x40a23a
        return 0;                                         // 0x40a23a: xor eax, eax
      }
      eax = this.loadScreenResources();                              // 0x40a1a8..0x40a1aa: ecx = ebx; call sub_40fa16
      if (eax === 0) {                                    // 0x40a1af..0x40a1b1: test eax, eax; je 0x40a23a
        return 0;                                         // 0x40a23a: xor eax, eax
      }
      // 0x40a1b7..0x40a1c3: push 0; push 4; push 4; ecx = [ebx+0x8b4]; call sub_43aef0 (pops 1 slot: the 4 @0x40a1bb)
      let edi: any = this.world.getCategoryList(4);
      // 0x40a1c8..0x40a1ce: ecx = edi; call [[edi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, sim): its two
      // arguments are the leftover pushes 0x40a1b9 (4) and 0x40a1b7 (0).
      let esi: any = edi.seek(4, 0);
      if (esi === 0) {                                    // 0x40a1d2..0x40a1d4: test esi, esi; jne 0x40a1f1
        // 0x40a1d6..0x40a1e2: push 0; push 4; push 3; ecx = [ebx+0x8b4]; call sub_43aef0 (pops the 3 @0x40a1da)
        edi = this.world.getCategoryList(3);
        // 0x40a1e7..0x40a1ed: ecx = edi; call [[edi]]; stack-sharing (_abi.md §8, proven): leftover pushes
        // 0x40a1d8 (4) and 0x40a1d6 (0) are its arguments.
        esi = edi.seek(4, 0);
      }
      this.selectOnly(esi);                               // 0x40a1f1..0x40a1f4: push esi; ecx = ebx; call sub_4146e0
      eax = esi.getPosition();                        // 0x40a1f9..0x40a1fd: ecx = esi; call [[esi]+0x60]
      this.centerViewOnCell(eax);                               // 0x40a200..0x40a203: push eax; ecx = ebx; call sub_409fe7
      setCdMusicMode(2, 1);                                   // 0x40a208..0x40a20c: push 1; push 2; call sub_408be2
      // 0x40a211: add esp, 0x8
      eax = G.data_477994.getCommObject();                    // 0x40a214..0x40a21a: ecx = [0x477994]; call sub_408e80
      if (eax === 0) {                                    // 0x40a21f..0x40a221: test eax, eax; jne 0x40a22c
        this.openInfoWindow(1);                               // 0x40a223..0x40a227: push 1; ecx = ebx; call sub_414760
      }
      return 1;                                           // 0x40a22c: mov eax, 0x1
    }

    // Port of sub_40a245 — PseudoC-result/sub_40a245.c; ghidra fcn.0040a245.c; disasm 0x40a245
    // __thiscall: ecx = this (spilled [ebp-0x98] @0x40a251), plain `ret` (0x40a65d). Draws the five slider bars
    // (+0x894[0..4]) from GameButt.bmp, the local player's income and cash as text, and four green FillRect bars
    // whose length comes from the player's vt+0xc0 values (sqrt(v)/40 × width, or 20 + sqrt(sqrt(v − 1600))).
    /** Draws the five slider bars, local player's income and cash, and the four green stat bars. */
    drawBudgetPanel(): any {
      // 0x40a257..0x40a262: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x94], eax (back-buffer surface)
      const var_94 = G.data_477994.getBackBuffer();
      // 0x40a268..0x40a279: ecx = this->+0x8b4; call sub_43c184; mov edi, eax (local player)
      const edi = this.world.getLocalPlayer();
      const var_28 = edi.getNetIncome();               // 0x40a27b..0x40a282: call [vt+0x64]; mov [ebp-0x28], eax
      let ebx: any = edi.getCash();                    // 0x40a285..0x40a28c: call [vt+0x60]; mov ebx, eax
      // [ebp-0x38] RECT: +0x0 left [ebp-0x38], +0x4 top [ebp-0x34], +0x8 right [ebp-0x30], +0xc bottom [ebp-0x2c]
      const var_38 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_38.field_0x4 = 0x2b;                            // 0x40a28e: mov dword [ebp-0x34], 0x2b
      var_38.field_0x8 = 0x94;                            // 0x40a295..0x40a29a: mov ecx, 0x94; mov [ebp-0x30], ecx
      var_38.field_0x0 = 0x10;                            // 0x40a29d: mov dword [ebp-0x38], 0x10
      var_38.field_0xc = 0x3f;                            // 0x40a2a4: mov dword [ebp-0x2c], 0x3f
      // 0x40a2ab..0x40a2cc: push [0x476bd4]; push [0x476bd0]; push [0x476bcc]; push [0x476bc8];
      //                     ecx = this->+0x1c; call sub_414d10
      this.sprites.setClipRect(ro_i32(0x476bc8), ro_i32(0x476bcc), ro_i32(0x476bd0), ro_i32(0x476bd4));
      let esi: any = this.sliderValues[0];                    // 0x40a2d1..0x40a2d7: mov esi, [ecx+0x894]
      if (esi > 0) {                                      // 0x40a2dd..0x40a2df: test esi, esi; jle 0x40a324 (signed)
        var_38.field_0x8 = (var_38.field_0x0 + esi) | 0;  // 0x40a2e1..0x40a2e6: ecx = [ebp-0x38] + esi; mov [ebp-0x30], ecx
        if (var_38.field_0x8 > 0x94) {                    // 0x40a2e9..0x40a2ef: cmp ecx, 0x94; jle 0x40a2f8 (signed)
          var_38.field_0x8 = 0x94;                        // 0x40a2f1: mov dword [ebp-0x30], 0x94
        }
        // 0x40a2f8..0x40a321: push 0x11; push &rect; push [this+0x4]; push [0x476bfc]; push [0x476bf8];
        //                     push [ebp-0x94]; call [vt+0x1c] (BltFast; result unused)
        var_94.bltFast(ro_i32(0x476bf8), ro_i32(0x476bfc), this.buttonSurface, var_38, 0x11);
      }
      esi = this.sliderValues[1];                        // 0x40a324..0x40a32a: mov esi, [ecx+0x898]
      if (esi > 0) {                                      // 0x40a330..0x40a332: test esi, esi; jle 0x40a374 (signed)
        var_38.field_0x8 = (var_38.field_0x0 + esi) | 0;  // 0x40a334..0x40a339: ecx = [ebp-0x38] + esi; mov [ebp-0x30], ecx
        if (var_38.field_0x8 > 0x94) {                    // 0x40a33c..0x40a343: mov edx, 0x94; cmp ecx, edx; jle 0x40a348
          var_38.field_0x8 = 0x94;                        // 0x40a345: mov [ebp-0x30], edx
        }
        // 0x40a348..0x40a371: BltFast(surface, [0x476c08], [0x476c0c], this->+0x4, &rect, 0x11)
        var_94.bltFast(ro_i32(0x476c08), ro_i32(0x476c0c), this.buttonSurface, var_38, 0x11);
      }
      esi = this.sliderValues[2];                        // 0x40a374..0x40a37a: mov esi, [ecx+0x89c]
      if (esi > 0) {                                      // 0x40a380..0x40a382: test esi, esi; jle 0x40a3c4 (signed)
        var_38.field_0x8 = (var_38.field_0x0 + esi) | 0;  // 0x40a384..0x40a389
        if (var_38.field_0x8 > 0x94) {                    // 0x40a38c..0x40a393: cmp ecx, 0x94; jle 0x40a398
          var_38.field_0x8 = 0x94;                        // 0x40a395: mov [ebp-0x30], edx
        }
        // 0x40a398..0x40a3c1: BltFast(surface, [0x476c18], [0x476c1c], this->+0x4, &rect, 0x11)
        var_94.bltFast(ro_i32(0x476c18), ro_i32(0x476c1c), this.buttonSurface, var_38, 0x11);
      }
      esi = this.sliderValues[3];                        // 0x40a3c4..0x40a3ca: mov esi, [ecx+0x8a0]
      if (esi > 0) {                                      // 0x40a3d0..0x40a3d2: test esi, esi; jle 0x40a414 (signed)
        var_38.field_0x8 = (var_38.field_0x0 + esi) | 0;  // 0x40a3d4..0x40a3d9
        if (var_38.field_0x8 > 0x94) {                    // 0x40a3dc..0x40a3e3: cmp ecx, 0x94; jle 0x40a3e8
          var_38.field_0x8 = 0x94;                        // 0x40a3e5: mov [ebp-0x30], edx
        }
        // 0x40a3e8..0x40a411: BltFast(surface, [0x476c28], [0x476c2c], this->+0x4, &rect, 0x11)
        var_94.bltFast(ro_i32(0x476c28), ro_i32(0x476c2c), this.buttonSurface, var_38, 0x11);
      }
      esi = this.sliderValues[4];                        // 0x40a414..0x40a41a: mov esi, [ecx+0x8a4]
      if (esi > 0) {                                      // 0x40a420..0x40a422: test esi, esi; jle 0x40a464 (signed)
        var_38.field_0x8 = (var_38.field_0x0 + esi) | 0;  // 0x40a424..0x40a429
        if (var_38.field_0x8 > 0x94) {                    // 0x40a42c..0x40a433: cmp ecx, 0x94; jle 0x40a438
          var_38.field_0x8 = 0x94;                        // 0x40a435: mov [ebp-0x30], edx
        }
        // 0x40a438..0x40a461: BltFast(surface, [0x476c38], [0x476c3c], this->+0x4, &rect, 0x11)
        var_94.bltFast(ro_i32(0x476c38), ro_i32(0x476c3c), this.buttonSurface, var_38, 0x11);
      }
      // [ebp-0x90] HDC: stack-uninitialised in the original, but read only after GetDC returned DD_OK (0x40a47c test eax,eax;
      // jne 0x40a657 returns), which stores the HDC through it.
      const var_90 = localRef(0);
      // 0x40a464..0x40a479: lea ecx, [ebp-0x90]; push ecx; push [ebp-0x94]; call [vt+0x44] (GetDC)
      let eax: any = var_94.getDC(var_90);
      if (eax !== 0) {                                    // 0x40a47c..0x40a47e: test eax, eax; jne 0x40a657
        return eax;                                       // 0x40a657: eax = GetDC result
      }
      const var_8c = new Int8Array(0x54);                 // stack char[0x54] at [ebp-0x8c..ebp-0x39]; written by sprintf
      // 0x40a484..0x40a49c: push [ebp-0x28]; call sub_408ad0; add esp, 4; push eax; push 0x476d90 ("%s");
      //                     push &buf; call sub_46956c (sprintf; its 3 slots are popped by `add esp, 0xc` @0x40a4c9)
      eax = formatNumberWithSpaces(var_28);
      sprintf(var_8c, 0x476d90, eax);
      // 0x40a4a1..0x40a4c4: push 2; push 3; push 0x69; push 0x1a9; push 0x258; push &buf; push [ebp-0x90];
      //                     call sub_40f126 (ecx = this is loaded but not a param per _abi.json)
      drawShadowedText(var_90.get(), var_8c, 0x258, 0x1a9, 0x69, 3, 2);
      if (ebx >= 0x1312d00) {                             // 0x40a4cc..0x40a4d2: cmp ebx, 0x1312d00; jl 0x40a4fe (signed)
        // 0x40a4d4..0x40a4dc: eax = ebx; ecx = 0x3e8; cdq; idiv ecx (truncating signed division)
        eax = formatNumberWithSpaces((ebx / 0x3e8) | 0);              // 0x40a4de..0x40a4e4: push eax; call sub_408ad0; add esp, 4
        sprintf(var_8c, 0x476d93, eax);                // 0x40a4e7..0x40a4f9: push eax; push 0x476d93 ("%sK"); push &buf; call; add esp, 0xc
      } else {
        eax = formatNumberWithSpaces(ebx);                            // 0x40a4fe..0x40a504: push ebx; call sub_408ad0; add esp, 4
        sprintf(var_8c, 0x476d90, eax);                // 0x40a507..0x40a519: push eax; push 0x476d90 ("%s"); push &buf; call; add esp, 0xc
      }
      // 0x40a51c..0x40a53f: push 2; push 2; push 0x69; push 0x18a; push 0x258; push &buf; push [ebp-0x90]; call sub_40f126
      drawShadowedText(var_90.get(), var_8c, 0x258, 0x18a, 0x69, 2, 2);
      const var_1c = CreateSolidBrush(0x200ff00);         // 0x40a544..0x40a54f: push 0x200ff00; call [0x401f58]; mov [ebp-0x1c], eax
      let var_20: any = 1;                                     // 0x40a552: mov dword [ebp-0x20], 0x1
      ebx = 0x476c14;                                     // 0x40a559: mov ebx, 0x476c14 (+0xc dword of slider table entry 1)
      let var_8: any = 0x476d70;                               // 0x40a55e: mov dword [ebp-0x8], 0x476d70 (double table)
      const var_10 = localRef(0);                         // [ebp-0x10] float out-param of vt+0xc0
      const var_c = localRef(0);                          // [ebp-0xc] float out-param of vt+0xc0
      let var_18: any = 0;                                     // [ebp-0x18] double
      let var_24: any;                                         // [ebp-0x24] int32 bar width
      do {
        var_38.field_0x0 = (ro_i32(ebx - 0xc) + 1) | 0;   // 0x40a565..0x40a569: ecx = [ebx-0xc]; inc ecx; mov [ebp-0x38], ecx
        var_38.field_0x4 = (ro_i32(ebx) + -0x3) | 0;      // 0x40a56c..0x40a571: ecx = [ebx]; add ecx, -3; mov [ebp-0x34], ecx
        // 0x40a574..0x40a57d: ecx = [ebx-0x4] - [ebx-0xc] + -0x16; mov [ebp-0x24], ecx
        var_24 = ((ro_i32(ebx - 0x4) - ro_i32(ebx - 0xc)) + -0x16) | 0;
        // 0x40a580..0x40a58b: push [ebp-0x20]; lea edx, [ebp-0x10]; push edx; call [vt+0xc0] (returns the out-param pointer)
        let r: any = edi.getFavourPoints(var_10, var_20);
        // 0x40a591..0x40a59c: fld dword [eax]; fsqrt; fld qword [[ebp-0x8]]; fdivp st(1), st (DE F9: st1 = st1 / st0);
        //                     fimul dword [ebp-0x24]
        let st0: any = mul(div(sqrt(fromDouble(r.get())), fromDouble(ro_f64(var_8))), fromInt32(var_24));
        esi = crtFtol(st0);                            // 0x40a59f..0x40a5a4: call sub_469efb (ST0 → int32, chop); mov esi, eax
        if (esi > var_24) {                               // 0x40a5a6..0x40a5a9: cmp esi, [ebp-0x24]; jle 0x40a602 (signed)
          // 0x40a5ab..0x40a5b6: push [ebp-0x20]; lea edx, [ebp-0xc]; push edx; call [vt+0xc0]
          r = edi.getFavourPoints(var_c, var_20);
          // 0x40a5bc..0x40a5c7: fld dword [eax]; ecx = [ebp-0x8]; fld qword [ecx]; fld qword [ecx];
          //                     fmulp st(1), st (DE C9); fsubp st(1), st (DE E9: st1 = st1 - st0)
          st0 = sub(fromDouble(r.get()), mul(fromDouble(ro_f64(var_8)), fromDouble(ro_f64(var_8))));
          var_18 = toDouble(st0);                         // 0x40a5c9: fst qword [ebp-0x18]
          // 0x40a5cc..0x40a5d3: fld1; fcompp (st0 = 1 vs st1 = value); fnstsw ax; sahf; jbe 0x40a5dc (CF or ZF)
          const sw = fcomSW(fromInt32(1), st0);
          if ((sw & 0x4100) === 0) {
            var_18 = toDouble(fromInt32(0));              // 0x40a5d5..0x40a5d7: fldz; fstp qword [ebp-0x18]
          } else {
            // 0x40a5dc..0x40a5e3: fld qword [ebp-0x18]; fsqrt; fsqrt; fstp qword [ebp-0x18]
            var_18 = toDouble(sqrt(sqrt(fromDouble(var_18))));
          }
          const ecx = (var_24 + 0x14) | 0;                // 0x40a5e6..0x40a5e9: ecx = [ebp-0x24]; add ecx, 0x14 (sub_469efb keeps ecx)
          // 0x40a5ec..0x40a5f6: fld qword [ebp-0x18]; call sub_469efb; mov esi, eax; add esi, [ebp-0x24]
          esi = (crtFtol(fromDouble(var_18)) + var_24) | 0;
          // 0x40a5fb: mov [ebp-0x4], ecx (dead store: [ebp-0x4] is never read)
          if (ecx < esi) {                                // 0x40a5f9 / 0x40a5fe: cmp ecx, esi; jge 0x40a602 (signed)
            esi = ecx;                                    // 0x40a600: mov esi, ecx
          }
        }
        var_38.field_0x8 = (var_38.field_0x0 + esi) | 0;  // 0x40a602..0x40a607: ecx = [ebp-0x38] + esi; mov [ebp-0x30], ecx
        var_38.field_0xc = (ro_i32(ebx) - 1) | 0;         // 0x40a60a..0x40a60d: ecx = [ebx]; dec ecx; mov [ebp-0x2c], ecx
        // 0x40a610..0x40a61d: push [ebp-0x1c]; push &rect; push [ebp-0x90]; call [0x401fdc] FillRect
        FillRect(var_90.get(), var_38, var_1c);
        ebx = (ebx + 0x10) | 0;                           // 0x40a623: add ebx, 0x10
        var_8 = (var_8 + 0x8) | 0;                        // 0x40a626: add dword [ebp-0x8], 0x8
        var_20 = (var_20 + 1) | 0;                        // 0x40a62a: inc dword [ebp-0x20]
      } while (ult(var_20, 0x5));                         // 0x40a62d..0x40a631: cmp dword [ebp-0x20], 0x5; jb 0x40a565
      DeleteObject(var_1c);                               // 0x40a637..0x40a63a: push [ebp-0x1c]; call [0x401f5c] DeleteObject
      // 0x40a640..0x40a654: push [ebp-0x90]; push [ebp-0x94]; call [vt+0x68] (ReleaseDC)
      return var_94.releaseDC(var_90.get());   // 0x40a657: eax = ReleaseDC result
    }

    // Port of sub_40a660 — PseudoC-result/sub_40a660.c; ghidra fcn.0040a660.c; disasm 0x40a660
    // __thiscall: ecx = this (edi @0x40a669), plain `ret` (0x40a96b). Draws the local player's report (vt+0xec) and
    // the Blood.bmp meter (from vt+0xf0, × 210), the pending +0x930/+0x934 sprite, the 12 small buttons and their
    // tooltip; with a non-empty selection also the selection frame, the 6 large buttons and their tooltip.
    /** Draws player report, blood meter, small buttons, and with a selection the frame and large buttons. */
    drawCommandPanel(): any {
      // 0x40a66b..0x40a676: ecx = [0x477994]; call sub_41ab62; mov esi, eax (back-buffer surface)
      const esi = G.data_477994.getBackBuffer();
      let var_14: any = 0;                                   // 0x40a678: mov dword [ebp-0x14], 0x0
      // 0x40a67f..0x40a68a: ecx = this->+0x8b4; call sub_43c184; mov ebx, eax (local player)
      let ebx: any = this.world.getLocalPlayer();
      let eax: any = GetKeyState(0x10);                        // 0x40a68c..0x40a68e: push 0x10 (VK_SHIFT); call [0x401fd8]
      eax = lo16s(eax) >>> 16;                            // 0x40a694..0x40a695: cwde; shr eax, 0x10
      if (lo16u(eax) !== 0) {                             // 0x40a698..0x40a69b: test ax, ax; je 0x40a6a4
        var_14 = 1;                                       // 0x40a69d: mov dword [ebp-0x14], 0x1
      }
      // 0x40a6a4..0x40a6bf: push [0x476be4]; push [0x476be0]; push [0x476bdc]; push [0x476bd8];
      //                     ecx = this->+0x1c; call sub_414d10
      this.sprites.setClipRect(ro_i32(0x476bd8), ro_i32(0x476bdc), ro_i32(0x476be0), ro_i32(0x476be4));
      if (ebx !== 0) {                                    // 0x40a6c4..0x40a6c6: test ebx, ebx; je 0x40a88c
        // 0x40a6cc..0x40a6d6: push [ebp-0x14]; push [this+0x1c]; ecx = ebx; call [vt+0xec]
        ebx.fillRecruitMenu(this.sprites, var_14);
        const var_c = localRef(0);                        // [ebp-0xc] float out-param of vt+0xf0
        // 0x40a6dc..0x40a6e4: lea ecx, [ebp-0xc]; push ecx; ecx = ebx; call [vt+0xf0] (returns the out-param pointer)
        const r = ebx.getRecruitProgress(var_c);
        const st0 = fromDouble(r.get());                  // 0x40a6ea: fld dword [eax]
        const var_10 = toFloat32(st0);                    // 0x40a6ec: fst dword [ebp-0x10]
        // 0x40a6ef..0x40a6f6: ftst; fnstsw ax; sahf; fstp st(0); jb 0x40a7c1 (CF = C0: st0 < 0)
        const sw = fcomSW(st0, fromInt32(0));
        if ((sw & 0x100) === 0) {
          // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
          const var_24 = zeroInit({}, 'W32_RECT');        // stack-local SDK struct (§12d)
          // 0x40a6fc..0x40a705: ecx = this->+0xa30; imul ecx, ecx, 0x3c; mov [ebp-0x24], ecx
          var_24.field_0x0 = Math.imul(this.bloodAnimFrame, 0x3c);
          var_24.field_0x8 = (var_24.field_0x0 + 0x3c) | 0;  // 0x40a708..0x40a70b: add ecx, 0x3c; mov [ebp-0x1c], ecx
          // 0x40a70e..0x40a71c: fld dword [ebp-0x10]; fmul dword [0x476d98] (210.0f); call sub_469efb; mov ebx, eax
          ebx = crtFtol(mul(fromDouble(var_10), fromDouble(ro_f32(0x476d98))));
          if (ebx > 0xc8) {                               // 0x40a71e..0x40a725: mov ecx, 0xc8; cmp ebx, ecx; jle 0x40a739 (signed)
            ebx = (ebx - 0xc8) | 0;                       // 0x40a727: sub ebx, ecx
            var_24.field_0x4 = ebx;                       // 0x40a729: mov [ebp-0x20], ebx
            var_24.field_0xc = (ebx + 0xc8) | 0;          // 0x40a72c..0x40a732: lea ecx, [ebx+0xc8]; mov [ebp-0x18], ecx
            ebx = 0;                                      // 0x40a735: xor ebx, ebx
          } else {
            var_24.field_0x4 = 0;                         // 0x40a739: mov dword [ebp-0x20], 0x0
            var_24.field_0xc = ebx;                       // 0x40a740: mov [ebp-0x18], ebx
            ebx = (0xc8 - ebx) | 0;                       // 0x40a743..0x40a745: sub ecx(0xc8), ebx; mov ebx, ecx
          }
          // 0x40a747..0x40a766: push 0x11; push &rect; push [this+0x14]; push [0x476bdc] + ebx; push [0x476bd8] + 2;
          //                     push esi; call [vt+0x1c] (BltFast; result unused)
          esi.bltFast((ro_i32(0x476bd8) + 0x2) | 0, (ro_i32(0x476bdc) + ebx) | 0, this.bloodSurface, var_24, 0x11);
          // 0x40a769..0x40a780: mov ecx, -1; cmp [this+0x934], ecx; jle 0x40a88c; cmp [this+0x930], ecx; jle 0x40a88c (signed)
          if (this.recruitIconSprite > -1 && this.recruitButtonSlot > -1) {
            this.isRecruitInProgress = 1;                          // 0x40a786: mov dword [edi+0x938], 0x1
            // 0x40a790..0x40a7b7: push ecx (-1); eax = this->+0x930 << 3; push [eax+0x476b4c] + 0x1e;
            //                     push [eax+0x476b48] + 0xf; push [this+0x934]; ecx = this->+0x1c; call sub_437780
            const eax_1 = this.recruitButtonSlot << 3;
            this.sprites.drawSprite(this.recruitIconSprite, (ro_i32(eax_1 + 0x476b48) + 0xf) | 0,
              (ro_i32(eax_1 + 0x476b4c) + 0x1e) | 0, -1);
          }
          // 0x40a7bc: jmp 0x40a88c
        } else {
          // 0x40a7c1
          if (this.isRecruitInProgress !== 0) {                    // 0x40a7c1..0x40a7c8: cmp dword [edi+0x938], 0x0; je 0x40a7de
            this.isRecruitInProgress = 0;                          // 0x40a7ca: mov dword [edi+0x938], 0x0
            this.recruitButtonSlot = -1;                         // 0x40a7d4: mov dword [edi+0x930], 0xffffffff
          }
          eax = this.recruitIconSprite;                          // 0x40a7de: mov eax, [edi+0x934]
          // 0x40a7e4..0x40a7f7: mov ecx, -1; cmp eax, ecx; jle 0x40a96c; cmp [edi+0x930], ecx; jle 0x40a96c (signed)
          if (eax > -1 && this.recruitButtonSlot > -1) {
            // 0x40a7fd..0x40a81f: push ecx (-1); edx = this->+0x930 << 3; push [edx+0x476b4c] + 0x1e;
            //                     push [edx+0x476b48] + 0xf; push eax; ecx = this->+0x1c; call sub_437780
            const edx = this.recruitButtonSlot << 3;
            this.sprites.drawSprite(eax, (ro_i32(edx + 0x476b48) + 0xf) | 0, (ro_i32(edx + 0x476b4c) + 0x1e) | 0, -1);
            if (this.isRecruitInProgress === 0) {                  // 0x40a824..0x40a82b: cmp dword [edi+0x938], 0x0; jne 0x40a84c
              // 0x40a82d..0x40a840: call sub_408b87; ecx = this->+0xa2c + 0x2710; cmp eax, ecx; jle 0x40a84c (signed)
              if ((readTickCount() | 0) > ((this.recruitOrderTick + 0x2710) | 0)) {
                this.recruitButtonSlot = -1;                     // 0x40a842: mov dword [edi+0x930], 0xffffffff
              }
            }
          } else {
            // 0x40a96c..0x40a995: esi = &this->+0x1c; ebx = &this->+0x2f0; [ebp-0x8] = &this->+0x890;
            //   loop: push dword [esi]; ecx = ebx; call sub_402070; add ebx, 0x78; cmp [ebp-0x8], ebx; jbe 0x40a84c
            //   (12 elements from +0x2f0 = field_0x20[6..17]; this->+0x1c is re-read every pass)
            let k: any = 0;
            do {
              this.hudButtons[6 + k].drawIcon(this.sprites);
              k = k + 1;                                  // 0x40a987: add ebx, 0x78
            } while (k < 12);                             // 0x40a98a..0x40a995: cmp ecx, ebx; jbe 0x40a84c; jmp 0x40a97e
          }
          // 0x40a84c
          eax = this.tooltipButtonIndex;                          // 0x40a84c: mov eax, [edi+0x890]
          if (eax > 5 && eax < 0x12) {                    // 0x40a852..0x40a85a: cmp eax, 5; jle; cmp eax, 0x12; jge 0x40a88c (signed)
            // 0x40a85c..0x40a864: ecx = eax*0x78 + this + 0x20 (element eax of the 18-button array);
            //                     call sub_414d40
            eax = this.hudButtons[eax].hasCommand();
            if (eax !== 0) {                              // 0x40a869..0x40a86b: test eax, eax; je 0x40a882
              // 0x40a86d..0x40a87b: eax = this->+0x890; ecx = eax*0x78 + this + 0x20; call sub_4020b2
              this.hudButtons[this.tooltipButtonIndex].drawTooltipText();
            } else {
              this.tooltipButtonIndex = -1;                       // 0x40a882: mov dword [edi+0x890], 0xffffffff
            }
          }
        }
      }
      // 0x40a88c..0x40a8a6: ebx = &this->+0x2f0; esi = &this->+0x890;
      //   loop: push 0; ecx = ebx; call sub_414d60; add ebx, 0x78; cmp esi, ebx; ja 0x40a898 (12 elements from +0x2f0 = field_0x20[6..17])
      let k: any = 0;
      do {
        eax = this.hudButtons[6 + k].setPressed(0);
        k = k + 1;                                        // 0x40a8a1: add ebx, 0x78
      } while (k < 12);                                   // 0x40a8a4..0x40a8a6: cmp esi, ebx; ja 0x40a898 (unsigned)
      // 0x40a8a8..0x40a8b3: lea ecx, [edi+0x8bc] (CList inside the +0x8b8 CObList); call sub_414d80
      eax = this.selectionList.field_0x4.getCount();
      if (lo16u(eax) === 0) {                             // 0x40a8b3..0x40a8b6: test ax, ax; je 0x40a965
        return eax;                                       // 0x40a965: eax = sub_414d80 result
      }
      // 0x40a8bc..0x40a8db: push [0x476bc4]; push [0x476bc0]; push [0x476bc4] + -0x35; push [0x476bb8];
      //                     ecx = this->+0x1c; call sub_414d10
      this.sprites.setClipRect(ro_i32(0x476bb8), (ro_i32(0x476bc4) + -0x35) | 0, ro_i32(0x476bc0), ro_i32(0x476bc4));
      // 0x40a8e0..0x40a900: esi = &this->+0x1c; ebx = &this->+0x20; [ebp-0x4] = &this->+0x2f0;
      //   loop: push dword [esi]; ecx = ebx; call sub_402070; add ebx, 0x78; cmp [ebp-0x4], ebx; ja 0x40a8ef (6 elements)
      k = 0;
      do {
        this.hudButtons[k].drawIcon(this.sprites);
        k = k + 1;                                        // 0x40a8f8: add ebx, 0x78
      } while (k < 6);                                    // 0x40a8fb..0x40a900: cmp ecx, ebx; ja 0x40a8ef (unsigned)
      eax = this.tooltipButtonIndex;                              // 0x40a902: mov eax, [edi+0x890]
      if (eax > -1 && eax < 0x6) {                        // 0x40a908..0x40a910: cmp eax, -1; jle; cmp eax, 6; jge 0x40a942 (signed)
        // 0x40a912..0x40a91a: ecx = eax*0x78 + this + 0x20; call sub_414d40
        eax = this.hudButtons[eax].hasCommand();
        if (eax !== 0) {                                  // 0x40a91f..0x40a921: test eax, eax; je 0x40a938
          // 0x40a923..0x40a931: eax = this->+0x890; ecx = eax*0x78 + this + 0x20; call sub_4020b2
          eax = this.hudButtons[this.tooltipButtonIndex].drawTooltipText();
        } else {
          this.tooltipButtonIndex = -1;                           // 0x40a938: mov dword [edi+0x890], 0xffffffff
        }
      }
      if (this.armedButtonIndex === -1) {                       // 0x40a942..0x40a94a: cmp word [edi+0x8e0], -1; jne 0x40a965
        // 0x40a94c..0x40a963: ebx = &this->+0x20; esi = &this->+0x2f0;
        //   loop: push 0; ecx = ebx; call sub_414d60; add ebx, 0x78; cmp esi, ebx; ja 0x40a955 (6 elements)
        k = 0;
        do {
          eax = this.hudButtons[k].setPressed(0);
          k = k + 1;                                      // 0x40a95e: add ebx, 0x78
        } while (k < 6);                                  // 0x40a961..0x40a963: cmp esi, ebx; ja 0x40a955 (unsigned)
      }
      return eax;                                         // 0x40a965: eax = last value computed above
    }

    // Port of sub_40a997 — PseudoC-result/sub_40a997.c; ghidra fcn.0040a997.c; disasm 0x40a997
    // __thiscall: ecx = this (edi @0x40a9a3), plain `ret` (0x40b050 / 0x40b07e). Draws the info panel of the first
    // selected object (CObList +0x8b8 vt+0: (4, 0)): with more than one selected object only a sprite and the object's
    // vt+0xb0; otherwise portrait (vt+0x10), name and status lines, a health bar (vt+0xf4 / vt+0xf8) and, for the local
    // player's own objects, the per-kind detail lines and the GameButt.bmp gauge.
    // The original's goto-heavy flow (shared tails and six jump tables) is mirrored as a state machine whose states
    // are the original block addresses; jump-table targets are read from the image with ro_u32.
    /** Draws the info panel (portrait, name, status, health, details) of the first selected object. */
    drawSelectionInfo(): any {
      // 0x40a9a5..0x40a9b0: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x94], eax (back-buffer surface)
      const var_94 = G.data_477994.getBackBuffer();
      let ebx: any = 0;                                        // 0x40a9b6: xor ebx, ebx
      // 0x40a9b8..0x40a9c3: ecx = this->+0x8b4; call sub_43c184; mov [ebp-0x20], eax (local player)
      const var_20 = this.world.getLocalPlayer();
      // 0x40a9c6..0x40a9cc: lea ecx, [edi+0x8bc] (CList inside the +0x8b8 CObList); call sub_414d80
      let eax: any = this.selectionList.field_0x4.getCount();
      if (lo16u(eax) === 0) {                             // 0x40a9d1..0x40a9d4: test ax, ax; je 0x40b04a
        return eax;                                       // 0x40b04a: eax = sub_414d80 result
      }
      eax = GetKeyState(0x10);                            // 0x40a9da..0x40a9dc: push 0x10 (VK_SHIFT); call [0x401fd8]
      eax = lo16s(eax) >>> 16;                            // 0x40a9e2..0x40a9e3: cwde; shr eax, 0x10
      if (lo16u(eax) !== 0) {                             // 0x40a9e6..0x40a9e9: test ax, ax; je 0x40a9f0
        ebx = 1;                                          // 0x40a9eb: mov ebx, 0x1
      }
      // 0x40a9f0..0x40aa02: push 0; push 4; lea ecx, [edi+0x8b8]; call [[edi+0x8b8]] (CObList vt+0); mov esi, eax
      const esi = this.selectionList.seek(4, 0);
      // 0x40aa04..0x40aa1f: push [0x476bc4]; push [0x476bc0]; push [0x476bbc]; push [0x476bb8];
      //                     ecx = this->+0x1c; call sub_414d10
      this.sprites.setClipRect(ro_i32(0x476bb8), ro_i32(0x476bbc), ro_i32(0x476bc0), ro_i32(0x476bc4));
      eax = this.selectionList.field_0x4.getCount();        // 0x40aa24..0x40aa2a: lea ecx, [edi+0x8bc]; call sub_414d80
      if (lo16s(eax) > 0x1) {                             // 0x40aa2f..0x40aa33: cmp ax, 0x1; jg 0x40b051 (signed word)
        // 0x40b051..0x40b065: push -1; push 0x1e8; push 0x113; push 0xdba; ecx = this->+0x1c; call sub_437780
        this.sprites.drawSprite(0xdba, 0x113, 0x1e8, -1);
        // 0x40b06a..0x40b072: push ebx; push [this+0x1c]; ecx = esi; call [vt+0xb0]
        return esi.drawGroupPanel(this.sprites, ebx);  // 0x40b078: eax = vt+0xb0 result
      }
      // 0x40aa39..0x40aa41: push ebx; push [this+0x1c]; ecx = esi; call [vt+0x10]
      esi.drawInfoPanel(this.sprites, ebx);
      // [ebp-0x90] HDC: stack-uninitialised in the original, but read only after GetDC returned DD_OK (0x40aa5c test eax,eax;
      // jne 0x40b04a returns), which stores the HDC through it.
      const var_90 = localRef(0);
      // 0x40aa44..0x40aa59: lea ecx, [ebp-0x90]; push ecx; push [ebp-0x94]; call [vt+0x44] (GetDC)
      eax = var_94.getDC(var_90);
      if (eax !== 0) {                                    // 0x40aa5c..0x40aa5e: test eax, eax; jne 0x40b04a
        return eax;                                       // 0x40b04a: eax = GetDC result
      }
      const var_8c = new Int8Array(0x54);                 // stack char[0x54] at [ebp-0x8c..ebp-0x39]; written below before any read
      eax = esi.getTypeName();                        // 0x40aa64..0x40aa68: ecx = esi; call [vt+0x18]
      // 0x40aa6b..0x40aa7d: push eax; push 0x476d90 ("%s"); push &buf; call sub_46956c (sprintf); add esp, 0xc
      sprintf(var_8c, 0x476d90, eax);
      ebx = esi.getRelation();                        // 0x40aa80..0x40aa8a: call [vt+0xe4]; mov ebx, eax
      // [ebp-0x38] RECT: +0x0 left [ebp-0x38], +0x4 top [ebp-0x34], +0x8 right [ebp-0x30], +0xc bottom [ebp-0x2c]
      const var_38 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      const var_1c = localRef(0);                         // [ebp-0x1c] float out-param of the local player's vt+0xa4
      const var_18 = localRef(0);                         // [ebp-0x18] float out-param of vt+0xa4
      const var_14 = localRef(0);                         // [ebp-0x14] float out-param of vt+0xa4
      const var_10 = localRef(0);                         // [ebp-0x10] float out-param of vt+0xa4
      const var_c = localRef(0);                          // [ebp-0xc] float out-param of vt+0xa4
      const var_4 = localRef(0);                          // [ebp-0x4] float out-param of vt+0x80
      let var_28: any = 0;                                     // [ebp-0x28] HBRUSH
      let var_24: any = 0;                                     // [ebp-0x24] HBRUSH
      let var_8: any = 0;                                      // [ebp-0x8] float32
      let ecx: any = 0;
      let fmt: any = 0;
      let r: any = 0;
      let d: any = 0;
      // 0x40aa8c..0x40aa91: cmp ebx, 0x4; ja 0x40aa98 (unsigned); jmp dword [4*ebx + 0x476db0]
      // (image: 0x40b07f, 0x40b0ab, 0x40b0d7, 0x40aa98, 0x40b07f)
      let pc: any = ugt(ebx, 0x4) ? 0x40aa98 : ro_u32(0x476db0 + Math.imul(ebx, 4));
      for (;;) {
        switch (pc) {
          case 0x40aa98:
            // 0x40aa98..0x40aaba: push 3; push 2; push 0xa5; push 0x18b; push 0x140; push &buf; push [ebp-0x90];
            //                     call sub_40f126 (ecx = this is loaded but not a param per _abi.json)
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x18b, 0xa5, 2, 3);
            pc = 0x40aabf;
            continue;
          case 0x40b07f:
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x18b, 0xa5, 2, 0);  // 0x40b07f..0x40b0a1: push 0; push 2; ...
            pc = 0x40aabf;                                // 0x40b0a6: jmp 0x40aabf
            continue;
          case 0x40b0ab:
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x18b, 0xa5, 2, 1);  // 0x40b0ab..0x40b0cd: push 1; push 2; ...
            pc = 0x40aabf;                                // 0x40b0d2: jmp 0x40aabf
            continue;
          case 0x40b0d7:
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x18b, 0xa5, 2, 2);  // 0x40b0d7..0x40b0f9: push 2; push 2; ...
            pc = 0x40aabf;                                // 0x40b0fe: jmp 0x40aabf
            continue;
          case 0x40aabf:
            eax = esi.isMobileObject();                  // 0x40aabf..0x40aac3: ecx = esi; call [vt+0x94]
            if (eax !== 0) {                              // 0x40aac9..0x40aacb: test eax, eax; jne 0x40b103
              pc = 0x40b103;
              continue;
            }
            eax = esi.getKind();                   // 0x40aad1..0x40aad5: call [vt+0x0]
            if (eax === 0) {                              // 0x40aad7..0x40aad9: test eax, eax; je 0x40b5fd
              pc = 0x40b5fd;
              continue;
            }
            eax = esi.getKind();                   // 0x40aadf..0x40aae3: call [vt+0x0]
            if (eax !== 0x9) {                            // 0x40aae5..0x40aae8: cmp eax, 0x9; jne 0x40ad3e
              pc = 0x40ad3e;
              continue;
            }
            eax = esi.getOwner();                  // 0x40aaee..0x40aaf2: call [vt+0x78]; push eax
            ecx = this.world.getLocalPlayer();            // 0x40aaf6..0x40ab01: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax
            if (eax !== ecx) {                            // 0x40ab03..0x40ab06: pop eax; cmp eax, ecx; jne 0x40acc8
              pc = 0x40acc8;
              continue;
            }
            // 0x40ab0c..0x40ab36: push 0; push 3; push 0xa5; push 0x1a3; push 0x140; push 0x19; push 0x5;
            //                     ecx = 0x4a0cc0; call sub_467000; push eax; push [ebp-0x90]; call sub_40f126
            eax = G.data_4a0cc0.getString(0x5, 0x19);
            drawShadowedText(var_90.get(), eax, 0x140, 0x1a3, 0xa5, 3, 0);
            // 0x40ab3b..0x40ab46: push 1; lea ecx, [ebp-0x1c]; push ecx; ecx = [ebp-0x20]; call [vt+0xa4]
            r = var_20.getMarketShare(var_1c, 1);
            // 0x40ab4c..0x40ab57: fld dword [eax]; fmul qword [0x476d9c] (100.0); sub esp, 8; fstp qword [esp]
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(0x5, 0x1b);   // 0x40ab5b..0x40ab64: push 0x1b; push 5; ecx = 0x4a0cc0; call sub_467000
            // 0x40ab69..0x40ab71: push eax; push &buf; call sub_46956c (sprintf: buf, fmt, double; the 4 slots of each
            // of the four sprintf calls are popped together by `add esp, 0x40` @0x40acc3)
            sprintf(var_8c, fmt, d);
            // 0x40ab76..0x40ab98: push 0; push 1; push 0xa5; push 0x1b2; push 0x140; push &buf; push [ebp-0x90]; call sub_40f126
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1b2, 0xa5, 1, 0);
            // 0x40ab9d..0x40aba8: push 2; lea ecx, [ebp-0x18]; push ecx; ecx = [ebp-0x20]; call [vt+0xa4]
            r = var_20.getMarketShare(var_18, 2);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));  // 0x40abae..0x40abb9
            fmt = G.data_4a0cc0.getString(0x5, 0x1c);   // 0x40abbd..0x40abc6
            sprintf(var_8c, fmt, d);                   // 0x40abcb..0x40abd3
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1c1, 0xa5, 1, 0);  // 0x40abd8..0x40abfa
            // 0x40abff..0x40ac0a: push 3; lea ecx, [ebp-0x14]; push ecx; ecx = [ebp-0x20]; call [vt+0xa4]
            r = var_20.getMarketShare(var_14, 3);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));  // 0x40ac10..0x40ac1b
            fmt = G.data_4a0cc0.getString(0x5, 0x1d);   // 0x40ac1f..0x40ac28
            sprintf(var_8c, fmt, d);                   // 0x40ac2d..0x40ac35
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1d0, 0xa5, 1, 0);  // 0x40ac3a..0x40ac5c
            // 0x40ac61..0x40ac6c: push 4; lea ecx, [ebp-0x10]; push ecx; ecx = [ebp-0x20]; call [vt+0xa4]
            r = var_20.getMarketShare(var_10, 4);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));  // 0x40ac72..0x40ac7d
            fmt = G.data_4a0cc0.getString(0x5, 0x1e);   // 0x40ac81..0x40ac8a
            sprintf(var_8c, fmt, d);                   // 0x40ac8f..0x40ac97
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1df, 0xa5, 1, 0);  // 0x40ac9c..0x40acbe
            pc = 0x40ad3e;                                // 0x40acc3..0x40acc6: add esp, 0x40; jmp 0x40ad3e
            continue;
          case 0x40acc8:
            eax = esi.getRelation();                  // 0x40acc8..0x40accc: call [vt+0xe4]
            if (eax === 0x1) {                            // 0x40acd2..0x40acd5: cmp eax, 0x1; je 0x40acde
              // 0x40acde..0x40ad08: push 1; push 3; push 0xa5; push 0x1a3; push 0x140; sub_467000(5, 0x1f); push eax;
              //                     push [ebp-0x90]; call sub_40f126
              eax = G.data_4a0cc0.getString(0x5, 0x1f);
              drawShadowedText(var_90.get(), eax, 0x140, 0x1a3, 0xa5, 3, 1);
            } else if (eax === 0x2) {                     // 0x40acd7..0x40acda: cmp eax, 0x2; je 0x40ad0f
              // 0x40ad0f..0x40ad39: push 2; push 3; push 0xa5; push 0x1a3; push 0x140; sub_467000(5, 0x20); ...
              eax = G.data_4a0cc0.getString(0x5, 0x20);
              drawShadowedText(var_90.get(), eax, 0x140, 0x1a3, 0xa5, 3, 2);
            }
            pc = 0x40ad3e;                                // 0x40acdc / 0x40ad0d: jmp 0x40ad3e
            continue;
          case 0x40ad3e:
            eax = esi.getMaxHitPoints();                  // 0x40ad3e..0x40ad42: call [vt+0xf8]
            if (eax === 0) {                              // 0x40ad48..0x40ad4a: test eax, eax; jne 0x40ad53
              ebx = 0x64;                                 // 0x40ad4c: mov ebx, 0x64
            } else {
              // 0x40ad53..0x40ad5d: call [vt+0xf4]; imul eax, eax, 0x64; push eax
              eax = Math.imul(esi.getHitPoints(), 0x64);
              ecx = esi.getMaxHitPoints();                // 0x40ad61..0x40ad6b: call [vt+0xf8]; mov ecx, eax
              // 0x40ad6d..0x40ad72: pop eax; xor edx, edx; div ecx (unsigned); mov ebx, eax
              ebx = udiv32(eax, ecx, 0x40ad70);
            }
            var_28 = CreateSolidBrush(0x2000000);         // 0x40ad74..0x40ad7f: push 0x2000000; call [0x401f58]; mov [ebp-0x28], eax
            if (ugt(ebx, 0x32)) {                         // 0x40ad82..0x40ad85: cmp ebx, 0x32; jbe 0x40ad97 (unsigned)
              var_24 = CreateSolidBrush(0x200ff00);       // 0x40ad87..0x40ad92: push 0x200ff00; call [0x401f58]; mov [ebp-0x24], eax
            } else if (ugt(ebx, 0x19)) {                  // 0x40ad97..0x40ad9a: cmp ebx, 0x19; jbe 0x40adac (unsigned)
              var_24 = CreateSolidBrush(0x200ffff);       // 0x40ad9c..0x40ada7
            } else {
              var_24 = CreateSolidBrush(0x20000ff);       // 0x40adac..0x40adb7
            }
            var_38.field_0x0 = 0xe9;                      // 0x40adba: mov dword [ebp-0x38], 0xe9
            var_38.field_0x4 = 0x1ed;                     // 0x40adc1: mov dword [ebp-0x34], 0x1ed
            var_38.field_0x8 = 0x13e;                     // 0x40adc8: mov dword [ebp-0x30], 0x13e
            var_38.field_0xc = 0x1f6;                     // 0x40adcf: mov dword [ebp-0x2c], 0x1f6
            FillRect(var_90.get(), var_38, var_28);       // 0x40add6..0x40ade3: push [ebp-0x28]; push &rect; push [ebp-0x90]; call [0x401fdc]
            var_38.field_0x0 = 0xeb;                      // 0x40ade9: mov dword [ebp-0x38], 0xeb
            var_38.field_0x4 = 0x1ef;                     // 0x40adf0: mov dword [ebp-0x34], 0x1ef
            var_38.field_0xc = 0x1f4;                     // 0x40adf7: mov dword [ebp-0x2c], 0x1f4
            // 0x40adfe..0x40ae0f: imul eax, ebx, 0x51; ecx = 0x64; xor edx, edx; div ecx (unsigned); add eax, [ebp-0x38];
            //                     mov [ebp-0x30], eax
            var_38.field_0x8 = (Math.floor((Math.imul(ebx, 0x51) >>> 0) / 0x64) + var_38.field_0x0) | 0;
            FillRect(var_90.get(), var_38, var_24);       // 0x40ae12..0x40ae1f: push [ebp-0x24]; push &rect; push [ebp-0x90]; call [0x401fdc]
            DeleteObject(var_28);                         // 0x40ae25..0x40ae28: push [ebp-0x28]; call [0x401f5c]
            DeleteObject(var_24);                         // 0x40ae2e..0x40ae31: push [ebp-0x24]; call [0x401f5c]
            eax = esi.getOwner();                  // 0x40ae37..0x40ae3e: call [vt+0x78]; push eax
            ecx = this.world.getLocalPlayer();            // 0x40ae3f..0x40ae4a: call sub_43c184; mov ecx, eax
            if (eax === ecx) {                            // 0x40ae4c..0x40ae4f: pop eax; cmp eax, ecx; je 0x40b37b
              pc = 0x40b37b;
              continue;
            }
            eax = esi.getRelation();                  // 0x40ae55..0x40ae59: call [vt+0xe4]
            if (eax === 0x5) {                            // 0x40ae5f..0x40ae66: mov ecx, 5; cmp eax, ecx; je 0x40af11
              pc = 0x40af11;
              continue;
            }
            ebx = esi.getOwner();                  // 0x40ae6c..0x40ae73: call [vt+0x78]; mov ebx, eax
            if (ebx === 0) {                              // 0x40ae75..0x40ae77: test ebx, ebx; je 0x40af11
              pc = 0x40af11;
              continue;
            }
            eax = ebx.getName();                  // 0x40ae7d..0x40ae84: ecx = ebx; call [vt+0x74]; push eax
            fmt = G.data_4a0cc0.getString(0x5, 0x27);   // 0x40ae85..0x40ae8e: push 0x27; push 5; ecx = 0x4a0cc0; call sub_467000
            sprintf(var_8c, fmt, eax);                 // 0x40ae93..0x40aea0: push eax; push &buf; call sub_46956c; add esp, 0xc
            // 0x40aea3..0x40aeb3: push ebx; ecx = this->+0x8b4; call sub_43c184; ecx = eax; call [vt+0xe0]
            // (stack sharing, _abi.md §8 proven: the `push ebx` @0x40aea3 is vt+0xe0's argument)
            ecx = this.world.getLocalPlayer();
            eax = ecx.getRelation(ebx);
            if (eax === 0x2) {                            // 0x40aeb9..0x40aec0: mov ecx, 2; cmp eax, ecx; jne 0x40aeea
              // 0x40aec2..0x40aee3: push ecx (2); push 1; push 0xa5; push 0x1b5; push 0x140; push &buf; push [ebp-0x90]
              drawShadowedText(var_90.get(), var_8c, 0x140, 0x1b5, 0xa5, 1, 2);
            } else {
              // 0x40aeea..0x40af0c: push 1; push 1; push 0xa5; push 0x1b5; push 0x140; push &buf; push [ebp-0x90]
              drawShadowedText(var_90.get(), var_8c, 0x140, 0x1b5, 0xa5, 1, 1);
            }
            pc = 0x40af11;
            continue;
          case 0x40af11: {
            // 0x40af11..0x40af25: push [ebp-0x90]; push [ebp-0x94]; call [vt+0x68] (ReleaseDC)
            var_94.releaseDC(var_90.get());
            eax = esi.getKind();                   // 0x40af28..0x40af2c: call [vt+0x0]
            if (eax !== 0) {                              // 0x40af2e..0x40af30: test eax, eax; jne 0x40b04a
              return eax;
            }
            eax = esi.getOwner();                  // 0x40af36..0x40af3d: call [vt+0x78]; push eax
            ecx = this.world.getLocalPlayer();            // 0x40af3e..0x40af49: call sub_43c184; mov ecx, eax
            if (eax !== ecx) {                            // 0x40af4b..0x40af4e: pop eax; cmp eax, ecx; jne 0x40b04a
              return eax;
            }
            eax = esi.getCurrentCommand();                  // 0x40af54..0x40af58: call [vt+0xa0]
            if (eax === 0) {                              // 0x40af5e..0x40af60: test eax, eax; je 0x40b04a
              return eax;
            }
            ebx = esi.getCurrentCommand();                  // 0x40af66..0x40af70: call [vt+0xa0]; mov ebx, eax
            eax = ebx.getFactoryId();                  // 0x40af72..0x40af76: ecx = ebx; call [vt+0x50]
            if ((eax & 0xff) === 0x16) {                  // 0x40af79..0x40af7b: cmp al, 0x16; je 0x40b04a
              return eax;
            }
            // 0x40af81..0x40af95: lea ecx, [ebp-0x4]; push ecx; ecx = esi; call [vt+0xa0]; mov ebx, eax; ecx = ebx;
            //                     call [vt+0x80]
            // Stack sharing (§7a): vt+0xa0 takes no stack argument (its calls @0x40af58 / 0x40af6a push nothing), so
            // the &[ebp-0x4] pushed @0x40af84 is the argument of ebx's vt+0x80 (returns the out-param pointer).
            // Proven by the callees: esi is a selected map object, and every map-object / player slot +0xa0 (sub_402a00,
            // sub_416710, sub_4239c0, sub_4240c0, sub_42fa30, sub_432c80) is a plain `ret` popping no stack slot (_abi.json
            // stack_slots 0). The only slot +0xa0 that pops one (sub_45b6c0) belongs to CNetPlayerSlot (0x48df50, 44 slots),
            // whose vtable ends at +0xac, while selection-list elements are called through higher slots (e.g. [vt+0x12c] @0x410a81).
            ebx = esi.getCurrentCommand();
            r = ebx.getProgress(var_4);
            const st0 = fromDouble(r.get());              // 0x40af9b: fld dword [eax]
            var_8 = toFloat32(st0);                       // 0x40af9d: fst dword [ebp-0x8]
            // 0x40afa0..0x40afad: fld dword [0x476da4] (-1.0f); fucompp; fnstsw ax; sahf; jne 0x40afb8; jp 0x40afb8
            const sw = fcomSW(fromDouble(ro_f32(0x476da4)), st0);
            if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
              var_8 = toFloat32(fromDouble(ro_f32(0x476da8)));  // 0x40afaf..0x40afb5: fld dword [0x476da8] (50.0f); fstp dword [ebp-0x8]
            }
            var_38.field_0x0 = 0;                         // 0x40afb8..0x40afba: xor eax, eax; mov [ebp-0x38], eax
            var_38.field_0x4 = 0;                         // 0x40afbd: mov [ebp-0x34], eax
            var_38.field_0x8 = 0x102;                     // 0x40afc0: mov dword [ebp-0x30], 0x102
            var_38.field_0xc = 0x2b;                      // 0x40afc7: mov dword [ebp-0x2c], 0x2b
            // 0x40afce..0x40aff5: push 0x11; push &rect; push [this+0x4]; push [0x476bc4] + -0x31; push [0x476bb8];
            //                     push [ebp-0x94]; call [vt+0x1c] (BltFast; result unused)
            var_94.bltFast(ro_i32(0x476bb8), (ro_i32(0x476bc4) + -0x31) | 0, this.buttonSurface, var_38, 0x11);
            var_38.field_0x0 = 0;                         // 0x40aff8: mov dword [ebp-0x38], 0x0
            var_38.field_0x4 = 0x3f;                      // 0x40afff: mov dword [ebp-0x34], 0x3f
            // 0x40b006..0x40b014: fld dword [ebp-0x8]; fmul dword [0x476dac] (252.0f); call sub_469efb; mov [ebp-0x30], eax
            var_38.field_0x8 = crtFtol(mul(fromDouble(var_8), fromDouble(ro_f32(0x476dac))));
            var_38.field_0xc = 0x64;                      // 0x40b017: mov dword [ebp-0x2c], 0x64
            // 0x40b01e..0x40b047: push 0x11; push &rect; push [this+0x4]; push [0x476bc4] + -0x2e; push [0x476bb8] + 3;
            //                     push [ebp-0x94]; call [vt+0x1c] (BltFast)
            return var_94.bltFast((ro_i32(0x476bb8) + 0x3) | 0, (ro_i32(0x476bc4) + -0x2e) | 0,
              this.buttonSurface, var_38, 0x11);               // 0x40b04a: eax = BltFast result
          }
          case 0x40b103:
            eax = esi.getKind();                   // 0x40b103..0x40b107: call [vt+0x0]
            if (eax === 0x5) {                            // 0x40b109..0x40b10c: cmp eax, 0x5; je 0x40b11c
              ebx = esi.getUnitType();               // 0x40b11c..0x40b126: call [vt+0x18c]; mov ebx, eax
              // 0x40b128..0x40b131: cmp ebx, 0xc; ja 0x40b2ad (unsigned); jmp dword [4*ebx + 0x476dc4]
              // (image: 0x40b138, 0x40b15b, 0x40b17e, 0x40b1a1, 0x40b1c4, 0x40b20a, 0x40b2ad, 0x40b1e7, 0x40b22d,
              //  0x40b24d, 0x40b2ad, 0x40b26d, 0x40b28d)
              pc = ugt(ebx, 0xc) ? 0x40b2ad : ro_u32(0x476dc4 + Math.imul(ebx, 4));
              continue;
            }
            if (eax === 0xc) {                            // 0x40b10e..0x40b111: cmp eax, 0xc; je 0x40b2f9
              pc = 0x40b2f9;
              continue;
            }
            pc = 0x40b319;                                // 0x40b117: jmp 0x40b319
            continue;
          case 0x40b138:
            // 0x40b138..0x40b153: push 1; push 5; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
            //                     call sub_46956c (sprintf with the string as format, no arguments); add esp, 8
            fmt = G.data_4a0cc0.getString(0x5, 0x1);
            sprintf(var_8c, fmt);
            pc = 0x40b2cb;                                // 0x40b156: jmp 0x40b2cb
            continue;
          case 0x40b15b:
            fmt = G.data_4a0cc0.getString(0x5, 0x2);    // 0x40b15b..0x40b164
            sprintf(var_8c, fmt);                      // 0x40b169..0x40b176
            pc = 0x40b2cb;                                // 0x40b179
            continue;
          case 0x40b17e:
            fmt = G.data_4a0cc0.getString(0x5, 0x3);    // 0x40b17e..0x40b187
            sprintf(var_8c, fmt);                      // 0x40b18c..0x40b199
            pc = 0x40b2cb;                                // 0x40b19c
            continue;
          case 0x40b1a1:
            fmt = G.data_4a0cc0.getString(0x5, 0x4);    // 0x40b1a1..0x40b1aa
            sprintf(var_8c, fmt);                      // 0x40b1af..0x40b1bc
            pc = 0x40b2cb;                                // 0x40b1bf
            continue;
          case 0x40b1c4:
            fmt = G.data_4a0cc0.getString(0x5, 0x5);    // 0x40b1c4..0x40b1cd
            sprintf(var_8c, fmt);                      // 0x40b1d2..0x40b1df
            pc = 0x40b2cb;                                // 0x40b1e2
            continue;
          case 0x40b1e7:
            fmt = G.data_4a0cc0.getString(0x5, 0x6);    // 0x40b1e7..0x40b1f0
            sprintf(var_8c, fmt);                      // 0x40b1f5..0x40b202
            pc = 0x40b2cb;                                // 0x40b205
            continue;
          case 0x40b20a:
            fmt = G.data_4a0cc0.getString(0x5, 0x7);    // 0x40b20a..0x40b213
            sprintf(var_8c, fmt);                      // 0x40b218..0x40b225
            pc = 0x40b2cb;                                // 0x40b228
            continue;
          case 0x40b22d:
            fmt = G.data_4a0cc0.getString(0x5, 0x8);    // 0x40b22d..0x40b236
            sprintf(var_8c, fmt);                      // 0x40b23b..0x40b248
            pc = 0x40b2cb;                                // 0x40b24b
            continue;
          case 0x40b24d:
            fmt = G.data_4a0cc0.getString(0x5, 0x9);    // 0x40b24d..0x40b256
            sprintf(var_8c, fmt);                      // 0x40b25b..0x40b268
            pc = 0x40b2cb;                                // 0x40b26b
            continue;
          case 0x40b26d:
            fmt = G.data_4a0cc0.getString(0x5, 0xa);    // 0x40b26d..0x40b276
            sprintf(var_8c, fmt);                      // 0x40b27b..0x40b288
            pc = 0x40b2cb;                                // 0x40b28b
            continue;
          case 0x40b28d:
            fmt = G.data_4a0cc0.getString(0x5, 0x57);   // 0x40b28d..0x40b296
            sprintf(var_8c, fmt);                      // 0x40b29b..0x40b2a8
            pc = 0x40b2cb;                                // 0x40b2ab
            continue;
          case 0x40b2ad:
            fmt = G.data_4a0cc0.getString(0x5, 0xb);    // 0x40b2ad..0x40b2b6
            sprintf(var_8c, fmt);                      // 0x40b2bb..0x40b2c8 (falls into 0x40b2cb)
            pc = 0x40b2cb;
            continue;
          case 0x40b2cb:
            eax = esi.isDisguised();                 // 0x40b2cb..0x40b2cf: call [vt+0x1d8]
            if (eax !== 0) {                              // 0x40b2d5..0x40b2d7: test eax, eax; je 0x40b337
              // 0x40b2d9..0x40b2f4: push 0xc; push 5; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
              //                     call sub_46bf80 (strcat); add esp, 8
              eax = G.data_4a0cc0.getString(0x5, 0xc);
              strcat(var_8c, eax);
            }
            pc = 0x40b337;                                // 0x40b2f7: jmp 0x40b337
            continue;
          case 0x40b2f9:
            fmt = G.data_4a0cc0.getString(0x5, 0xd);    // 0x40b2f9..0x40b302
            sprintf(var_8c, fmt);                      // 0x40b307..0x40b314
            pc = 0x40b337;                                // 0x40b317: jmp 0x40b337
            continue;
          case 0x40b319:
            fmt = G.data_4a0cc0.getString(0x5, 0xe);    // 0x40b319..0x40b322
            sprintf(var_8c, fmt);                      // 0x40b327..0x40b334 (falls into 0x40b337)
            pc = 0x40b337;
            continue;
          case 0x40b337:
            ebx = esi.getRelation();                  // 0x40b337..0x40b341: call [vt+0xe4]; mov ebx, eax
            // 0x40b343..0x40b348: cmp ebx, 0x4; ja 0x40b34f (unsigned); jmp dword [4*ebx + 0x476df8]
            // (image: 0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8)
            pc = ugt(ebx, 0x4) ? 0x40b34f : ro_u32(0x476df8 + Math.imul(ebx, 4));
            continue;
          case 0x40b34f:
            // 0x40b34f..0x40b371: push 3; push 3; push 0xa5; push 0x1a3; push 0x140; push &buf; push [ebp-0x90]; call sub_40f126
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1a3, 0xa5, 3, 3);
            pc = 0x40ad3e;                                // 0x40b376: jmp 0x40ad3e
            continue;
          case 0x40b37b:
            eax = esi.isMobileObject();                  // 0x40b37b..0x40b37f: call [vt+0x94]
            if (eax !== 0) {                              // 0x40b385..0x40b387: test eax, eax; jne 0x40b6d8
              pc = 0x40b6d8;
              continue;
            }
            eax = esi.getKind();                   // 0x40b38d..0x40b391: call [vt+0x0]
            if (eax !== 0x9) {                            // 0x40b393..0x40b396: cmp eax, 0x9; je 0x40b3f1
              eax = esi.computeIncome();                 // 0x40b398..0x40b39c: call [vt+0x188]
              eax = formatNumberWithSpaces(eax);                      // 0x40b3a2..0x40b3a8: push eax; call sub_408ad0; add esp, 4
              fmt = G.data_4a0cc0.getString(0x5, 0x22); // 0x40b3ab..0x40b3b5: push eax; push 0x22; push 5; call sub_467000
              sprintf(var_8c, fmt, eax);               // 0x40b3ba..0x40b3c2: push eax; push &buf; call sub_46956c
              // 0x40b3c7..0x40b3e9: push 0; push 1; push 0xa5; push 0x1b5; push 0x140; push &buf; push [ebp-0x90];
              //                     call sub_40f126; 0x40b3ee: add esp, 0xc (sprintf's slots)
              drawShadowedText(var_90.get(), var_8c, 0x140, 0x1b5, 0xa5, 1, 0);
            }
            pc = 0x40b3f1;
            continue;
          case 0x40b3f1:
            eax = esi.getKind();                   // 0x40b3f1..0x40b3f5: call [vt+0x0]
            if (eax !== 0) {                              // 0x40b3f7..0x40b3f9: test eax, eax; jne 0x40b4f0
              pc = 0x40b4f0;
              continue;
            }
            eax = esi.getAccumulatedIncome();                 // 0x40b3ff..0x40b403: call [vt+0x1c8]
            eax = formatNumberWithSpaces(eax);                        // 0x40b409..0x40b40f: push eax; call sub_408ad0; add esp, 4
            fmt = G.data_4a0cc0.getString(0x5, 0x23);   // 0x40b412..0x40b41c
            sprintf(var_8c, fmt, eax);                 // 0x40b421..0x40b42e: push eax; push &buf; call sub_46956c; add esp, 0xc
            eax = esi.getIllegalKind();                 // 0x40b431..0x40b435: call [vt+0x190]
            if (eax !== 0x5) {                            // 0x40b43b..0x40b43e: cmp eax, 0x5; je 0x40b467
              // 0x40b440..0x40b462: push 0; push 1; push 0xa5; push 0x1c7; push 0x140; push &buf; push [ebp-0x90]; call sub_40f126
              drawShadowedText(var_90.get(), var_8c, 0x140, 0x1c7, 0xa5, 1, 0);
            }
            // 0x40b467..0x40b473: call [vt+0x190]; mov ebx, eax; sub ebx, 0x1
            ebx = (esi.getIllegalKind() - 0x1) | 0;
            if (ugt(ebx, 0x3)) {                          // 0x40b476..0x40b479: cmp ebx, 0x3; ja 0x40b4f0 (unsigned)
              pc = 0x40b4f0;
              continue;
            }
            // 0x40b47b: jmp dword [4*ebx + 0x476e0c] (image: 0x40b482 ×4)
            pc = ro_u32(0x476e0c + Math.imul(ebx, 4));
            continue;
          case 0x40b482:
            eax = esi.getIllegalKind();                 // 0x40b482..0x40b48c: call [vt+0x190]; push eax
            // 0x40b48d..0x40b496: lea ecx, [ebp-0xc]; push ecx; ecx = [ebp-0x20]; call [vt+0xa4]
            r = var_20.getMarketShare(var_c, eax);
            // 0x40b49c..0x40b4a7: fld dword [eax]; fmul qword [0x476d9c] (100.0); sub esp, 8; fstp qword [esp]
            d = toDouble(mul(fromDouble(r.get()), fromDouble(ro_f64(0x476d9c))));
            fmt = G.data_4a0cc0.getString(0x5, 0x24);   // 0x40b4ab..0x40b4b4
            sprintf(var_8c, fmt, d);                   // 0x40b4b9..0x40b4c1: push eax; push &buf; call sub_46956c
            // 0x40b4c6..0x40b4e8: push 0; push 1; push 0xa5; push 0x1d6; push 0x140; push &buf; push [ebp-0x90];
            //                     call sub_40f126; 0x40b4ed: add esp, 0x10 (sprintf's 4 slots)
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1d6, 0xa5, 1, 0);
            pc = 0x40b4f0;
            continue;
          case 0x40b4f0:
            eax = esi.getKind();                   // 0x40b4f0..0x40b4f4: call [vt+0x0]
            if (eax === 0x5) {                            // 0x40b4f6..0x40b4fd: mov ecx, 5; cmp eax, ecx; jne 0x40b567
              eax = esi.getUnitType();               // 0x40b4ff..0x40b503: call [vt+0x18c]
              if (eax === 0x7) {                          // 0x40b509..0x40b50c: cmp eax, 0x7; jne 0x40b567
                eax = esi.getCarriedMoney();             // 0x40b50e..0x40b512: call [vt+0x1cc]
                eax = formatNumberWithSpaces(eax);                    // 0x40b518..0x40b51e: push eax; call sub_408ad0; add esp, 4
                fmt = G.data_4a0cc0.getString(0x5, 0x25);  // 0x40b521..0x40b52b
                sprintf(var_8c, fmt, eax);             // 0x40b530..0x40b538
                // 0x40b53d..0x40b55f: push 0; push 1; push 0xa5; push 0x1c7; push 0x140; push &buf; push [ebp-0x90];
                //                     call sub_40f126; 0x40b564: add esp, 0xc
                drawShadowedText(var_90.get(), var_8c, 0x140, 0x1c7, 0xa5, 1, 0);
              }
            }
            pc = 0x40b567;
            continue;
          case 0x40b567:
            eax = esi.getKind();                   // 0x40b567..0x40b56b: call [vt+0x0]
            if (eax !== 0x5) {                            // 0x40b56d..0x40b574: mov ecx, 5; cmp eax, ecx; jne 0x40af11
              pc = 0x40af11;
              continue;
            }
            eax = esi.getUnitType();                 // 0x40b57a..0x40b57e: call [vt+0x18c]
            if (eax !== 0xb) {                            // 0x40b584..0x40b587: cmp eax, 0xb; jne 0x40af11
              pc = 0x40af11;
              continue;
            }
            eax = esi.getCarriedMoney();                 // 0x40b58d..0x40b591: call [vt+0x1cc]
            if (eax <= 0) {                               // 0x40b597..0x40b599: test eax, eax; jle 0x40af11 (signed)
              pc = 0x40af11;
              continue;
            }
            eax = esi.getCarriedMoney();                 // 0x40b59f..0x40b5a3: call [vt+0x1cc]
            eax = formatNumberWithSpaces(eax);                        // 0x40b5a9..0x40b5af: push eax; call sub_408ad0; add esp, 4
            fmt = G.data_4a0cc0.getString(0x5, 0x26);   // 0x40b5b2..0x40b5bc
            sprintf(var_8c, fmt, eax);                 // 0x40b5c1..0x40b5c9
            // 0x40b5ce..0x40b5f0: push 0; push 1; push 0xa5; push 0x1c7; push 0x140; push &buf; push [ebp-0x90];
            //                     call sub_40f126; 0x40b5f5: add esp, 0xc
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1c7, 0xa5, 1, 0);
            pc = 0x40af11;                                // 0x40b5f8: jmp 0x40af11
            continue;
          case 0x40b5fd:
            eax = esi.getRelation();                  // 0x40b5fd..0x40b601: call [vt+0xe4]
            if (eax === 0) {                              // 0x40b607..0x40b609: test eax, eax; je 0x40b748
              pc = 0x40b748;
              continue;
            }
            eax = esi.getRelation();                  // 0x40b60f..0x40b613: call [vt+0xe4]
            if (eax === 0x4) {                            // 0x40b619..0x40b61c: cmp eax, 0x4; je 0x40b748
              pc = 0x40b748;
              continue;
            }
            eax = esi.getRelation();                  // 0x40b622..0x40b626: call [vt+0xe4]
            if (eax === 0x1) {                            // 0x40b62c..0x40b62f: cmp eax, 0x1; je 0x40b748
              pc = 0x40b748;
              continue;
            }
            eax = esi.getRelation();                  // 0x40b635..0x40b639: call [vt+0xe4]
            if (eax === 0x3) {                            // 0x40b63f..0x40b642: cmp eax, 0x3; je 0x40b748
              pc = 0x40b748;
              continue;
            }
            eax = esi.getTypeName();                  // 0x40b648..0x40b64c: call [vt+0x18]
            // 0x40b64f..0x40b661: push eax; push 0x476d90 ("%s"); push &buf; call sub_46956c; add esp, 0xc
            sprintf(var_8c, 0x476d90, eax);
            pc = 0x40b664;
            continue;
          case 0x40b664:
            ebx = esi.getRelation();                  // 0x40b664..0x40b66e: call [vt+0xe4]; mov ebx, eax
            // 0x40b670..0x40b679: cmp ebx, 0x5; ja 0x40b34f (unsigned); jmp dword [4*ebx + 0x476e1c]
            // (image: 0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8, 0x40ad3e)
            pc = ugt(ebx, 0x5) ? 0x40b34f : ro_u32(0x476e1c + Math.imul(ebx, 4));
            continue;
          case 0x40b680:
            // 0x40b680..0x40b6a2: push 1; push 3; push 0xa5; push 0x1a3; push 0x140; push &buf; push [ebp-0x90]; call sub_40f126
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1a3, 0xa5, 3, 1);
            pc = 0x40ad3e;                                // 0x40b6a7: jmp 0x40ad3e
            continue;
          case 0x40b6ac:
            // 0x40b6ac..0x40b6ce: push 2; push 3; push 0xa5; push 0x1a3; push 0x140; push &buf; push [ebp-0x90]; call sub_40f126
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1a3, 0xa5, 3, 2);
            pc = 0x40ad3e;                                // 0x40b6d3: jmp 0x40ad3e
            continue;
          case 0x40b6d8:
            eax = esi.getSalary();                 // 0x40b6d8..0x40b6dc: call [vt+0x170]
            if (eax === 0) {                              // 0x40b6e2..0x40b6e4: test eax, eax; je 0x40b3f1
              pc = 0x40b3f1;
              continue;
            }
            eax = esi.getSalary();                 // 0x40b6ea..0x40b6ee: call [vt+0x170]
            eax = formatNumberWithSpaces(eax);                        // 0x40b6f4..0x40b6fa: push eax; call sub_408ad0; add esp, 4
            fmt = G.data_4a0cc0.getString(0x5, 0x21);   // 0x40b6fd..0x40b707
            sprintf(var_8c, fmt, eax);                 // 0x40b70c..0x40b714
            // 0x40b719..0x40b73b: push 0; push 1; push 0xa5; push 0x1b5; push 0x140; push &buf; push [ebp-0x90];
            //                     call sub_40f126; 0x40b740: add esp, 0xc
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1b5, 0xa5, 1, 0);
            pc = 0x40b3f1;                                // 0x40b743: jmp 0x40b3f1
            continue;
          case 0x40b748:
            ebx = esi.getIllegalKind();                 // 0x40b748..0x40b752: call [vt+0x190]; mov ebx, eax
            // 0x40b754..0x40b75d: cmp ebx, 0x5; ja 0x40b8c5 (unsigned); jmp dword [4*ebx + 0x476e34]
            // (image: 0x40b764, 0x40b816, 0x40b839, 0x40b85c, 0x40b87f, 0x40b8a2)
            pc = ugt(ebx, 0x5) ? 0x40b8c5 : ro_u32(0x476e34 + Math.imul(ebx, 4));
            continue;
          case 0x40b764:
            ebx = esi.getParentBlock();                  // 0x40b764..0x40b76e: call [vt+0x8c]; mov ebx, eax
            eax = ebx.getDistrictClass();                 // 0x40b770..0x40b774: ecx = ebx; call [vt+0x16c]
            if (eax === 0) {                              // 0x40b77a..0x40b77c: test eax, eax; je 0x40b78a
              // 0x40b78a..0x40b7a5: push 0xf; push 5; ecx = 0x4a0cc0; call sub_467000; push eax; push &buf;
              //                     call sub_469210 (strcpy); add esp, 8
              eax = G.data_4a0cc0.getString(0x5, 0xf);
              strcpy(var_8c, eax);
            } else if (eax === 0x1) {                     // 0x40b77e..0x40b781: cmp eax, 0x1; je 0x40b7ad
              eax = G.data_4a0cc0.getString(0x5, 0x10);  // 0x40b7ad..0x40b7b6
              strcpy(var_8c, eax);                    // 0x40b7bb..0x40b7c8
            } else if (eax === 0x2) {                     // 0x40b783..0x40b786: cmp eax, 0x2; je 0x40b7d0
              eax = G.data_4a0cc0.getString(0x5, 0x11);  // 0x40b7d0..0x40b7d9
              strcpy(var_8c, eax);                    // 0x40b7de..0x40b7eb
            } else {
              eax = G.data_4a0cc0.getString(0x5, 0x12);  // 0x40b7f3..0x40b7fc (0x40b788: jmp 0x40b7f3)
              strcpy(var_8c, eax);                    // 0x40b801..0x40b80e
            }
            pc = 0x40b664;                                // 0x40b7a8 / 0x40b7cb / 0x40b7ee / 0x40b811: jmp 0x40b664
            continue;
          case 0x40b816:
            eax = G.data_4a0cc0.getString(0x5, 0x13);   // 0x40b816..0x40b81f
            strcpy(var_8c, eax);                      // 0x40b824..0x40b831: strcpy
            pc = 0x40b664;                                // 0x40b834
            continue;
          case 0x40b839:
            eax = G.data_4a0cc0.getString(0x5, 0x14);   // 0x40b839..0x40b842
            strcpy(var_8c, eax);                      // 0x40b847..0x40b854
            pc = 0x40b664;                                // 0x40b857
            continue;
          case 0x40b85c:
            eax = G.data_4a0cc0.getString(0x5, 0x15);   // 0x40b85c..0x40b865
            strcpy(var_8c, eax);                      // 0x40b86a..0x40b877
            pc = 0x40b664;                                // 0x40b87a
            continue;
          case 0x40b87f:
            eax = G.data_4a0cc0.getString(0x5, 0x16);   // 0x40b87f..0x40b888
            strcpy(var_8c, eax);                      // 0x40b88d..0x40b89a
            pc = 0x40b664;                                // 0x40b89d
            continue;
          case 0x40b8a2:
            eax = G.data_4a0cc0.getString(0x5, 0x17);   // 0x40b8a2..0x40b8ab
            strcpy(var_8c, eax);                      // 0x40b8b0..0x40b8bd
            pc = 0x40b664;                                // 0x40b8c0
            continue;
          case 0x40b8c5:
            eax = G.data_4a0cc0.getString(0x5, 0x18);   // 0x40b8c5..0x40b8ce
            strcpy(var_8c, eax);                      // 0x40b8d3..0x40b8e0
            pc = 0x40b664;                                // 0x40b8e3
            continue;
          case 0x40b8e8:
            // 0x40b8e8..0x40b90a: push 0; push 3; push 0xa5; push 0x1a3; push 0x140; push &buf; push [ebp-0x90]; call sub_40f126
            drawShadowedText(var_90.get(), var_8c, 0x140, 0x1a3, 0xa5, 3, 0);
            pc = 0x40ad3e;                                // 0x40b90f: jmp 0x40ad3e
            continue;
          default:
            // Every state above is a block address of the original; jump-table entries were checked against the image.
            throw new Error('sub_40a997: no block at 0x' + (pc >>> 0).toString(16));
        }
      }
    }

    // Port of sub_40b914 — PseudoC-result/sub_40b914.c; ghidra fcn.0040b914.c; disasm 0x40b914
    // ABI: ecx = this; plain `ret` (0x40be26). Returns eax = the GetDC result (failure) or ReleaseDC result.
    // Draws the visible map blocks (CWorld objects, diagonal walk), the selection-list objects, the
    // 0xad3 marker animation, the group number above selected units and the rubber-band rectangle.
    /** Draws visible map blocks, selected objects, marker animation, group numbers and rubber band. */
    drawMapView(): any {
      // 0x40b926..0x40b92c: mov ecx, [0x477994]; call 0x41ab62 (back-buffer surface)
      const var_b4 = G.data_477994.getBackBuffer();                       // 0x40b931: mov [ebp-0xb4], eax
      let edx: any = this.mapViewTop;                                   // 0x40b93d: mov edx, [ecx+0x904]
      const var_34 = edx;                                             // 0x40b943: mov [ebp-0x34], edx
      const s3 = (edx + this.mapViewHeight) | 0;                      // 0x40b946: add edx, [ecx+0x90c]; push edx
      edx = this.mapViewLeft;                                       // 0x40b94d: mov edx, [ecx+0x900]
      const var_30 = edx;                                             // 0x40b953: mov [ebp-0x30], edx
      const s2 = (edx + this.mapViewWidth) | 0;                      // 0x40b956: add edx, [ecx+0x908]; push edx
      // 0x40b95d..0x40b968: push [ebp-0x34]; push [ebp-0x30]; mov ecx, [ecx+0x1c]; call 0x414d10 (ret 0x10)
      this.sprites.setClipRect(var_30, var_34, s2, s3);
      let var_a0: any = 0;                                                 // 0x40b96d: mov dword [ebp-0xa0], 0
      edx = this.scrollY;                                       // 0x40b97d: mov edx, [ecx+0x8b0]
      const var_2c = edx;                                             // 0x40b983: mov [ebp-0x2c], edx
      edx = (edx + this.mapViewHeight) | 0;                           // 0x40b986: add edx, [ecx+0x90c]
      // 0x40b98c..0x40b9a2: push edx; push [0x476b14]; eax = edx; cdq; idiv [0x476b14]; pop eax; sub eax, edx;
      //                     pop edx; add edx, eax; add edx, [0x476b04]
      let eax: any = (ro_i32(0x476b14) - irem32(edx, ro_i32(0x476b14), 0x40b996)) | 0;
      edx = (edx + eax) | 0;
      edx = (edx + ro_i32(0x476b04)) | 0;
      const var_a4 = edx;                                             // 0x40b9a8: mov [ebp-0xa4], edx
      let esi: any = this.scrollX;                                   // 0x40b9ae: mov esi, [ecx+0x8ac]
      const var_28 = esi;                                             // 0x40b9b4: mov [ebp-0x28], esi
      esi = (esi + this.mapViewWidth) | 0;                           // 0x40b9b7: add esi, [ecx+0x908]
      eax = ro_i32(0x476b00);                                         // 0x40b9bd: mov eax, [0x476b00]
      eax = (eax - (eax >> 31)) >> 1;                                 // 0x40b9c2..0x40b9c5: cdq; sub eax, edx; sar eax
      const var_24 = eax;                                             // 0x40b9c8: push eax; mov [ebp-0x24], eax
      // 0x40b9cb..0x40b9d6: eax = esi; ebx = [ebp-0x24]; cdq; idiv ebx; pop eax; sub eax, edx; add esi, eax
      eax = (var_24 - irem32(esi, var_24, 0x40b9d1)) | 0;
      esi = (esi + eax) | 0;
      edx = var_28;                                                   // 0x40b9d8: mov edx, [ebp-0x28]
      // 0x40b9db..0x40b9ea: push edx; eax = edx; cdq; idiv [0x476b08]; eax = edx(rem); pop edx; sub edx, eax;
      //                     sub edx, [0x476b08]
      eax = irem32(edx, ro_i32(0x476b08), 0x40b9df);
      edx = (edx - eax) | 0;
      edx = (edx - ro_i32(0x476b08)) | 0;
      const var_a8 = edx;                                             // 0x40b9f0: mov [ebp-0xa8], edx
      let edi: any = var_2c;                                               // 0x40b9f6: mov edi, [ebp-0x2c]
      // 0x40b9f9..0x40ba04: eax = edi; cdq; idiv [0x476b14]; sub edi, edx; sub edi, [0x476b0c]
      edi = (edi - irem32(edi, ro_i32(0x476b14), 0x40b9fc)) | 0;
      edi = (edi - ro_i32(0x476b0c)) | 0;
      const var_9c = localRef(edi);                                   // 0x40ba0a: mov [ebp-0x9c], edi
      const var_98 = localRef(0);   // [ebp-0x98]: always written by sub_414a30 before it is read
      // [ebp-0xac]: packed (x | y<<16) map coordinate; both words are written by sub_414a94 (word stores
      // at +0x2 and +0x0, 0x414acd / 0x414b07) before any read.
      const var_ac = localRef(0);
      // 0x40ba10..0x40ba19: lea edx, [ebp-0xac]; push edx; push edi; push esi; call 0x414a94 (ecx = this, ret 0xc)
      this.screenToCell(esi, edi, var_ac);
      // 0x40ba1e..0x40ba2a: mov ecx, [ebp-0x9c]; cmp ecx, [ebp-0xa4]; jle 0x40be27
      if (var_9c.get() <= var_a4) {
        // 0x40be27..0x40be5c: [ebp-0x6c..-0x60] = &this->+0x8b0 / +0x904 / +0x8ac / +0x900 (read through below)
        do {
          // 0x40be5f
          let var_b0: any = var_ac.get();                                  // 0x40be5f..0x40be65: mov [ebp-0xb0], [ebp-0xac]
          if (var_a0 === 0) {                                         // 0x40be6b: cmp dword [ebp-0xa0], 0; jne 0x40be7d
            var_ac.set(setLo16(var_ac.get(), lo16u(var_ac.get()) + 1)); // 0x40be74: inc word [ebp-0xac]
          } else {
            var_ac.set(setHi16(var_ac.get(), hi16u(var_ac.get()) + 1)); // 0x40be7d: inc word [ebp-0xaa]
          }
          // 0x40be84: xor byte [ebp-0xa0], 1 (the dword only ever holds 0/1, so the low-byte xor is the dword xor)
          var_a0 = setByteN(var_a0, 0, byteN(var_a0, 0) ^ 1);
          // 0x40be8b..0x40bea5: push &[ebp-0x9c]; push &[ebp-0x98]; push [ebp-0xb0]; ecx = this; call 0x414a30
          this.cellToScreen(var_b0, var_98, var_9c);
          // 0x40beaa..0x40beba: eax = [ebp-0x9c] - [this+0x8b0] + [this+0x904]
          let var_94: any = (((var_9c.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
          // 0x40bec0..0x40bece: edi = [ebp-0x98] - [this+0x8ac] + [this+0x900]
          edi = (((var_98.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
          // 0x40bed0..0x40bedc: mov eax, [ebp-0x98]; cmp eax, [ebp-0xa8]; jge 0x40c03f
          if (var_98.get() >= var_a8) {
            // 0x40c03f..0x40c063: esi = &this->+0x8b4; [ebp-0x74] = &this->+0x92c; [ebp-0x70] = &this->+0x1c
            do {
              // 0x40c066..0x40c06e: push [ebp-0xb0]; mov ecx, [esi]; call 0x43bfb0 (ret 4)
              eax = this.world.isCellInMapBounds(var_b0);
              if (eax !== 0) {                                        // 0x40c073: test eax, eax; je 0x40c0af
                // 0x40c077..0x40c07f: push [ebp-0xb0]; mov ecx, [esi]; call 0x43ab00 (ret 4; ax-only)
                eax = this.world.getCellObjectId(var_b0);
                // 0x40c084..0x40c089: push eax; mov ecx, [esi]; mov edx, [ecx]; call [edx+0x4] (CWorld object lookup)
                const world = this.world;
                const ebx = world.getObjectById(eax);            // 0x40c08c: mov ebx, eax
                // 0x40c08e..0x40c0a9: push [this+0x92c]; push [ebp-0xb0]; push [ebp-0x94]; push edi;
                //                     push [this+0x1c]; ecx = ebx; call [vt+0xa4] (draw)
                ebx.draw(this.sprites, edi, var_94, var_b0, this.isAnimFrameDue);
              }
              const ecx = ro_i32(0x476b08);                           // 0x40c0af: mov ecx, [0x476b08]
              var_98.set((var_98.get() - ecx) | 0);                   // 0x40c0b5: sub [ebp-0x98], ecx
              edi = (edi - ecx) | 0;                                  // 0x40c0bb: sub edi, ecx
              var_b0 = setLo16(var_b0, lo16u(var_b0) - 1);            // 0x40c0bd: dec word [ebp-0xb0]
              var_b0 = setHi16(var_b0, hi16u(var_b0) + 1);            // 0x40c0c4: inc word [ebp-0xae]
              // 0x40c0cb..0x40c0d7: mov ecx, [ebp-0x98]; cmp ecx, [ebp-0xa8]; jge 0x40c066; jmp 0x40bee2
            } while (var_98.get() >= var_a8);
          }
          // 0x40bee2..0x40bee7: mov eax, [0x476b14]; add [ebp-0x9c], eax
          var_9c.set((var_9c.get() + ro_i32(0x476b14)) | 0);
          // 0x40beed..0x40bef9: mov eax, [ebp-0x9c]; cmp eax, [ebp-0xa4]; jle 0x40be5f; jmp 0x40ba30
        } while (var_9c.get() <= var_a4);
      }
      // 0x40ba30..0x40ba45: push 0; push 4; ecx = this+0x8b8; [ebp-0x20] = ecx; call [[ecx]] (CObList get: 4 = first)
      const var_20 = this.selectionList;
      let ebx: any = var_20.seek(4, 0);                     // 0x40ba47: mov ebx, eax
      if (ebx !== 0) {                                                // 0x40ba49: test ebx, ebx; jne 0x40bf04
        // 0x40bf04..0x40bf58: [ebp-0x5c..-0x48] = &this->+0x8b0/+0x904/+0x8ac/+0x900/+0x92c/+0x1c
        const esi_l = var_20;                                         // 0x40bf5b: mov esi, [ebp-0x20]
        do {
          // 0x40bf5e..0x40bf7a: push &[ebp-0x9c]; push &[ebp-0x98]; ecx = ebx; call [vt+0x60] (no stack args);
          //                     push eax; ecx = this; call 0x414a30 (stack-sharing §7a: the two pushes
          //                     before vt+0x60 are sub_414a30's 2nd/3rd args)
          eax = ebx.getPosition();
          this.cellToScreen(eax, var_98, var_9c);
          // 0x40bf7f..0x40bf8f: ecx = [ebp-0x9c] - [this+0x8b0] + [this+0x904]; [ebp-0x94] = ecx
          const var_94 = (((var_9c.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
          // 0x40bf95..0x40bfa3: edi = [ebp-0x98] - [this+0x8ac] + [this+0x900]
          edi = (((var_98.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
          var_98.set(0);                                              // 0x40bfa5..0x40bfa7: xor ecx, ecx; mov [ebp-0x98], ecx
          var_9c.set(0);                                              // 0x40bfad: mov [ebp-0x9c], ecx
          // 0x40bfb3..0x40bfbf: ecx = ebx; call [vt+0x94]; test eax, eax; jne 0x40c0de
          if (ebx.isMobileObject() !== 0) {
            // 0x40c0de..0x40c0f2: push 1; push &[ebp-0x9c]; push &[ebp-0x98]; ecx = ebx; call [vt+0x154]
            ebx.getDrawOffset(var_98, var_9c, 1);
            var_9c.set((var_9c.get() - 1) | 0);                       // 0x40c0f8: dec dword [ebp-0x9c]; jmp 0x40bfcc
          } else {
            var_9c.set((var_9c.get() + 2) | 0);                       // 0x40bfc5: add dword [ebp-0x9c], 2
          }
          // 0x40bfcc..0x40bff0: push [this+0x92c]; push [ebp-0x94]+[ebp-0x9c]; push edi+[ebp-0x98];
          //                     push [this+0x1c]; ecx = ebx; call [vt+0xb4] (draw)
          ebx.drawSelectionMarker(this.sprites, (edi + var_98.get()) | 0, (var_94 + var_9c.get()) | 0,
            this.isAnimFrameDue);
          // 0x40bff6..0x40bffe: push 0; push 5; ecx = esi; call [[esi]] (CObList get: 5 = next)
          ebx = esi_l.seek(5, 0);                       // 0x40c000: mov ebx, eax
          // 0x40c002..0x40c00a: test ebx, ebx; jne 0x40bf5e; jmp 0x40ba51
        } while (ebx !== 0);
      }
      // 0x40ba51..0x40ba62: ecx = [this+0xa28]; [ebp-0x1c] = ecx; test ecx, ecx; je 0x40bb4f
      const var_1c = this.markedObject;
      if (var_1c !== 0) {
        // 0x40ba68..0x40ba82: push &[ebp-0x9c]; push &[ebp-0x98]; call [vt+0x60]; push eax; ecx = this;
        //                     call 0x414a30 (stack-sharing §7a)
        eax = var_1c.getPosition();
        this.cellToScreen(eax, var_98, var_9c);
        // 0x40ba87..0x40ba9f: eax = [ebp-0x9c] - [this+0x8b0] + [this+0x904]; [ebp-0x94] = eax
        const var_94 = (((var_9c.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
        // 0x40baa5..0x40bab1: edi = [ebp-0x98] - [this+0x8ac] + [this+0x900]
        edi = (((var_98.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
        var_98.set(0);                                                // 0x40bab7..0x40bab9: xor eax, eax; mov [ebp-0x98], eax
        var_9c.set(0);                                                // 0x40babf: mov [ebp-0x9c], eax
        // 0x40bac5..0x40bad5: ecx = [this+0xa28]; call [vt+0x94]; test eax, eax; jne 0x40c00f
        const a28 = this.markedObject;
        if (a28.isMobileObject() !== 0) {
          // 0x40c00f..0x40c02d: push 1; push &[ebp-0x9c]; push &[ebp-0x98]; ecx = [this+0xa28]; call [vt+0x154]
          const a28b = this.markedObject;
          a28b.getDrawOffset(var_98, var_9c, 1);
          var_9c.set((var_9c.get() + -2) | 0);                        // 0x40c033: add dword [ebp-0x9c], -2; jmp 0x40bae1
        } else {
          var_9c.set((var_9c.get() + 1) | 0);                         // 0x40badb: inc dword [ebp-0x9c]
        }
        // 0x40bae1..0x40bb15: eax = &this->+0xa24 ([ebp-0x18]); push [eax]; push [ebp-0x94]+[ebp-0x9c];
        //                     push edi+[ebp-0x98]; push 0xad3; ecx = [this+0x1c]; call 0x437780 (ret 0x10)
        this.sprites.drawSprite(0xad3, (edi + var_98.get()) | 0, (var_94 + var_9c.get()) | 0, this.markerAnimFrame);
        this.markerAnimFrame = (this.markerAnimFrame + 1) | 0;            // 0x40bb1a..0x40bb1d: inc dword [eax]
        // 0x40bb1f..0x40bb2d: push 0xad3; ecx = [this+0x1c]; call 0x437910 (frame count)
        eax = this.sprites.getTileFrameCount(0xad3);
        // 0x40bb32..0x40bb37: mov ecx, [ebp-0x18]; cmp eax, [ecx]; jg 0x40bb4f
        if (!(eax > this.markerAnimFrame)) {
          this.markerAnimFrame = 0;                                     // 0x40bb39: mov dword [ecx], 0
          this.markedObject = 0;                                     // 0x40bb3f..0x40bb45: mov dword [this+0xa28], 0
        }
      }
      // 0x40bb4f
      const var_b8 = localRef(0);   // [ebp-0xb8] HDC out-param
      // 0x40bb4f..0x40bb64: lea eax, [ebp-0xb8]; push eax; push [ebp-0xb4]; call [vt+0x44] (IDirectDrawSurface::GetDC)
      eax = var_b4.getDC(var_b8);
      if (eax !== 0) {                                                // 0x40bb67: test eax, eax; jne 0x40be20
        return eax;                                                   // 0x40be20..0x40be26
      }
      // [ebp-0x90]: char buffer for "%ld" (0xc bytes up to [ebp-0x84])
      const var_90 = new Int8Array(0xc);
      const ecx_a10 = this.selectedGroupNumber;                             // 0x40bb6f..0x40bb7d: ecx = [this+0xa10]; [ebp-0x14] = ecx
      if (!(ecx_a10 < 0)) {                                           // 0x40bb7b: test ecx, ecx; js 0x40bd1d
        // 0x40bb86..0x40bb98: push ecx; push 0x476e4c ("%ld"); push &[ebp-0x90]; call 0x46956c (sprintf); add esp, 0xc
        sprintf(var_90, 0x476e4c, ecx_a10);
        // 0x40bb9b..0x40bbb0: push 0; push 4; ecx = this+0x8b8; [ebp-0x10] = ecx; call [[ecx]] (first)
        const var_10 = this.selectionList;
        ebx = var_10.seek(4, 0);                       // 0x40bbb2: mov ebx, eax
        if (ebx !== 0) {                                              // 0x40bbb4: test ebx, ebx; je 0x40bd1d
          // 0x40bbbc..0x40bbf8: [ebp-0x44] = &+0x8b0; [ebp-0x40] = &+0x904; [ebp-0x3c] = &+0x8ac; esi = &+0x900;
          //                     [ebp-0x38] = [ebp-0x10]
          const var_38 = var_10;
          do {
            // 0x40bbfb..0x40bc17: push &[ebp-0x9c]; push &[ebp-0x98]; ecx = ebx; call [vt+0x60]; push eax;
            //                     ecx = this; call 0x414a30 (stack-sharing §7a)
            eax = ebx.getPosition();
            this.cellToScreen(eax, var_98, var_9c);
            // 0x40bc1c..0x40bc2c: ecx = [ebp-0x9c] - [this+0x8b0] + [this+0x904]; [ebp-0x94] = ecx
            const var_94 = (((var_9c.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
            // 0x40bc32..0x40bc3d: edi = [ebp-0x98] - [this+0x8ac] + [esi] ([this+0x900])
            edi = (((var_98.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
            var_98.set(0);                                            // 0x40bc3f..0x40bc41: xor ecx, ecx; mov [ebp-0x98], ecx
            var_9c.set(0);                                            // 0x40bc47: mov [ebp-0x9c], ecx
            // 0x40bc4d..0x40bc59: ecx = ebx; call [vt+0x94]; test eax, eax; je 0x40bc7c
            if (ebx.isMobileObject() !== 0) {
              // 0x40bc5b..0x40bc6f: push 1; push &[ebp-0x9c]; push &[ebp-0x98]; ecx = ebx; call [vt+0x154]
              ebx.getDrawOffset(var_98, var_9c, 1);
              var_9c.set((var_9c.get() + -8) | 0);                    // 0x40bc75: add dword [ebp-0x9c], -8
            }
            // 0x40bc7c..0x40bc84: ecx = edi + [ebp-0x98]; [ebp-0xc] = ecx
            const var_c = (edi + var_98.get()) | 0;
            // 0x40bc87..0x40bc8c: add ecx, -0xf; cmp ecx, [esi]; jle 0x40bd08
            // 0x40bc8e..0x40bca8: ecx = [ebp-0xc] + 0xf; cmp ecx, [this+0x900] + [this+0x908]; jge 0x40bd08
            if (((var_c + -0xf) | 0) > this.mapViewLeft &&
                ((var_c + 0xf) | 0) < ((this.mapViewLeft + this.mapViewWidth) | 0)) {
              const var_8 = (var_94 + var_9c.get()) | 0;              // 0x40bcaa..0x40bcb6: [ebp-0x8] = [ebp-0x94] + [ebp-0x9c]
              const var_4 = this.mapViewTop;                       // 0x40bcbc..0x40bcc4: eax = [this+0x904]; [ebp-0x4] = eax
              // 0x40bcb9..0x40bcc7: add ecx, -0x1e; cmp ecx, eax; jle 0x40bd08
              // 0x40bcc9..0x40bcd4: ecx = [ebp-0x8]; add eax, [this+0x90c]; cmp ecx, eax; jge 0x40bd08
              if (((var_8 + -0x1e) | 0) > var_4 && var_8 < ((var_4 + this.mapViewHeight) | 0)) {
                // 0x40bcd6..0x40bd03: push 0x64; push 3; push 0x19; push [ebp-0x94]+[ebp-0x9c]-0x14;
                //                     push [ebp-0xc]; push &[ebp-0x90]; push [ebp-0xb8]; call 0x40f126 (ret 0x1c)
                drawShadowedText(var_b8.get(), var_90, var_c, (((var_94 + var_9c.get()) | 0) + -0x14) | 0, 0x19, 3, 0x64);
              }
            }
            // 0x40bd08..0x40bd11: push 0; push 5; ecx = [ebp-0x38]; call [[ecx]] (next)
            ebx = var_38.seek(5, 0);                   // 0x40bd13: mov ebx, eax
            // 0x40bd15..0x40bd17: test ebx, ebx; jne 0x40bbfb
          } while (ebx !== 0);
        }
      }
      // 0x40bd1d..0x40bd2a: cmp dword [this+0x8cc], 2; jne 0x40be09
      if (this.rubberBandState === 2) {
        // 0x40bd30..0x40bd3b: push 0x2ffffff; call [0x401f58] (CreateSolidBrush); mov ebx, eax
        const ebx_b = CreateSolidBrush(0x2ffffff);
        // 0x40bd3d..0x40bd48: push 0x2000000; call [0x401f58] (CreateSolidBrush); mov esi, eax
        const esi_b = CreateSolidBrush(0x2000000);
        // [ebp-0x84..-0x78]: RECT (left, top, right, bottom) (§12d)
        const var_84 = zeroInit({}, 'W32_RECT');
        // 0x40bd4a..0x40bd5c: edx = [this+0x8d0]; cmp edx, [this+0x8d8]; jle 0x40bd6f
        if (this.rubberBandStartX > this.rubberBandEndX) {
          var_84.field_0x8 = this.rubberBandStartX;                      // 0x40bd5e: mov [ebp-0x7c], edx
          var_84.field_0x0 = this.rubberBandEndX;                      // 0x40bd61..0x40bd67: mov [ebp-0x84], [this+0x8d8]
        } else {
          var_84.field_0x0 = this.rubberBandStartX;                      // 0x40bd6f..0x40bd7b: mov [ebp-0x84], [this+0x8d0]
          var_84.field_0x8 = this.rubberBandEndX;                      // 0x40bd81..0x40bd87: mov [ebp-0x7c], [this+0x8d8]
        }
        // 0x40bd8a..0x40bd9c: edx = [this+0x8d4]; cmp edx, [this+0x8dc]; jle 0x40bdac
        if (this.rubberBandStartY > this.rubberBandEndY) {
          var_84.field_0xc = this.rubberBandStartY;                      // 0x40bd9e: mov [ebp-0x78], edx
          var_84.field_0x4 = this.rubberBandEndY;                      // 0x40bda1..0x40bda7: mov [ebp-0x80], [this+0x8dc]
        } else {
          var_84.field_0x4 = this.rubberBandStartY;                      // 0x40bdac..0x40bdb8: mov [ebp-0x80], [this+0x8d4]
          var_84.field_0xc = this.rubberBandEndY;                      // 0x40bdbb..0x40bdc1: mov [ebp-0x78], [this+0x8dc]
        }
        // 0x40bdc4..0x40bdd2: push ebx; push &[ebp-0x84]; push [ebp-0xb8]; call [0x401fd0] (FrameRect)
        FrameRect(var_b8.get(), var_84, ebx_b);
        var_84.field_0x0 = (var_84.field_0x0 + 1) | 0;                // 0x40bdd8: inc dword [ebp-0x84]
        var_84.field_0x4 = (var_84.field_0x4 + 1) | 0;                // 0x40bdde: inc dword [ebp-0x80]
        var_84.field_0x8 = (var_84.field_0x8 - 1) | 0;                // 0x40bde1: dec dword [ebp-0x7c]
        var_84.field_0xc = (var_84.field_0xc - 1) | 0;                // 0x40bde4: dec dword [ebp-0x78]
        // 0x40bde7..0x40bdf5: push esi; push &[ebp-0x84]; push [ebp-0xb8]; call [0x401fd0] (FrameRect)
        FrameRect(var_b8.get(), var_84, esi_b);
        DeleteObject(ebx_b);                                          // 0x40bdfb..0x40bdfc: push ebx; call [0x401f5c]
        DeleteObject(esi_b);                                          // 0x40be02..0x40be03: push esi; call [0x401f5c]
      }
      // 0x40be09..0x40be1d: push [ebp-0xb8]; push [ebp-0xb4]; call [vt+0x68] (IDirectDrawSurface::ReleaseDC)
      return var_b4.releaseDC(var_b8.get());               // 0x40be20..0x40be26: eax = ReleaseDC result
    }

    // Port of sub_40c103 — PseudoC-result/sub_40c103.c; ghidra fcn.0040c103.c; disasm 0x40c103
    // ABI: ecx = this; plain `ret`. Returns eax = the last BltFast result.
    // Blits the menu button strip (GameButt.bmp +0x4) and, if a menu button is hovered (+0x940 >= 0),
    // its highlight cell from Menu.bmp (+0x18).
    /** Blits the menu button strip and the highlight of the hovered menu button. */
    drawMenuStrip(): any {
      // 0x40c10e..0x40c114: mov ecx, [0x477994]; call 0x41ab62
      const esi = G.data_477994.getBackBuffer();                          // 0x40c119: mov esi, eax
      // [ebp-0x10..-0x4]: RECT (§12d)
      const var_10 = zeroInit({}, 'W32_RECT');
      if (this.hoveredMenuButton < 0) {                                      // 0x40c11b..0x40c122: cmp dword [edi+0x940], 0; jns 0x40c162
        var_10.field_0x0 = 0x9e;                                      // 0x40c124: mov dword [ebp-0x10], 0x9e
        var_10.field_0x4 = 0x2b;                                      // 0x40c12b: mov dword [ebp-0xc], 0x2b
        var_10.field_0x8 = 0xd0;                                      // 0x40c132: mov dword [ebp-0x8], 0xd0
        var_10.field_0xc = 0x38;                                      // 0x40c139: mov dword [ebp-0x4], 0x38
        // 0x40c140..0x40c158: push 0x11; push &rect; push [edi+0x4]; push [0x476bec]; push [0x476be8]; push esi;
        //                     call [vt+0x1c] (IDirectDrawSurface::BltFast)
        return esi.bltFast(ro_i32(0x476be8), ro_i32(0x476bec), this.buttonSurface, var_10, 0x11);
      }
      var_10.field_0x0 = 0xd0;                                        // 0x40c162: mov dword [ebp-0x10], 0xd0
      var_10.field_0x4 = 0x2b;                                        // 0x40c169: mov dword [ebp-0xc], 0x2b
      var_10.field_0x8 = 0x102;                                       // 0x40c170: mov dword [ebp-0x8], 0x102
      var_10.field_0xc = 0x38;                                        // 0x40c177: mov dword [ebp-0x4], 0x38
      // 0x40c17e..0x40c196: push 0x11; push &rect; push [edi+0x4]; push [0x476bec]; push [0x476be8]; push esi;
      //                     call [vt+0x1c] (BltFast)
      esi.bltFast(ro_i32(0x476be8), ro_i32(0x476bec), this.buttonSurface, var_10, 0x11);
      const ebx = this.hoveredMenuButton;                                    // 0x40c199: mov ebx, [edi+0x940]
      // 0x40c19f..0x40c1a8: cmp ebx, 7; ja 0x40c2a0; jmp [4*ebx + 0x476e50]
      // jump table 0x476e50 = [0x40c1af, 0x40c1ca, 0x40c1eb, 0x40c20c, 0x40c22a, 0x40c248, 0x40c266, 0x40c284]
      if (!ugt(ebx, 7)) {
        switch (ebx) {
          case 0:                                                     // 0x40c1af
            var_10.field_0x0 = 0;                                     // 0x40c1af..0x40c1b1: xor ecx, ecx; mov [ebp-0x10], ecx
            var_10.field_0x4 = 0;                                     // 0x40c1b4: mov [ebp-0xc], ecx
            var_10.field_0x8 = 0x5c;                                  // 0x40c1b7: mov dword [ebp-0x8], 0x5c
            var_10.field_0xc = 0x6c;                                  // 0x40c1be: mov dword [ebp-0x4], 0x6c
            break;                                                    // 0x40c1c5: jmp 0x40c2a0
          case 1:                                                     // 0x40c1ca
            var_10.field_0x0 = 0x5c;
            var_10.field_0x4 = 0;
            var_10.field_0x8 = 0xb8;
            var_10.field_0xc = 0x6c;
            break;                                                    // 0x40c1e6: jmp 0x40c2a0
          case 2:                                                     // 0x40c1eb
            var_10.field_0x0 = 0xb8;
            var_10.field_0x4 = 0;
            var_10.field_0x8 = 0x114;
            var_10.field_0xc = 0x6c;
            break;                                                    // 0x40c207: jmp 0x40c2a0
          case 3:                                                     // 0x40c20c
            var_10.field_0x0 = 0x114;
            var_10.field_0x4 = 0;
            var_10.field_0x8 = 0x170;
            var_10.field_0xc = 0x6c;
            break;                                                    // 0x40c228: jmp 0x40c2a0
          case 4:                                                     // 0x40c22a
            var_10.field_0x0 = 0;
            var_10.field_0x4 = 0x6c;
            var_10.field_0x8 = 0x5c;
            var_10.field_0xc = 0xd8;
            break;                                                    // 0x40c246: jmp 0x40c2a0
          case 5:                                                     // 0x40c248
            var_10.field_0x0 = 0x5c;
            var_10.field_0x4 = 0x6c;
            var_10.field_0x8 = 0xb8;
            var_10.field_0xc = 0xd8;
            break;                                                    // 0x40c264: jmp 0x40c2a0
          case 6:                                                     // 0x40c266
            var_10.field_0x0 = 0xb8;
            var_10.field_0x4 = 0x6c;
            var_10.field_0x8 = 0x114;
            var_10.field_0xc = 0xd8;
            break;                                                    // 0x40c282: jmp 0x40c2a0
          case 7:                                                     // 0x40c284 (falls into 0x40c2a0)
            var_10.field_0x0 = 0x114;
            var_10.field_0x4 = 0x6c;
            var_10.field_0x8 = 0x170;
            var_10.field_0xc = 0xd8;
            break;
        }
      }
      // 0x40c2a0..0x40c2b8: push 0x11; push &rect; push [edi+0x18]; push [0x476bf4]; push [0x476be8]; push esi;
      //                     call [vt+0x1c] (BltFast)
      return esi.bltFast(ro_i32(0x476be8), ro_i32(0x476bf4), this.menuSurface, var_10, 0x11);
    }

    // Port of sub_40c2c2 — PseudoC-result/sub_40c2c2.c; ghidra fcn.0040c2c2.c; disasm 0x40c2c2 (body 0x40c2c2..0x40d39f,
    // including the jump-table fragments 0x40c433, 0x40c512, 0x40c5f1, 0x40c6d0, 0x40cb00, 0x40cbbb, 0x40ce4a, 0x40cf3d)
    // ABI: ecx = this; plain `ret` (0x40c946). Returns eax: 0, or the result of [this+0x93c]->vt[0]().
    // Draws the message log, the HUD tooltip values under the cursor (y >= 0x17c) or the hover text of the
    // map object under the cursor, the text-entry prompt, then blits one icon per message.
    /** Draws the message log, HUD/map hover texts, the text-entry prompt and message icons. */
    drawMessagesAndTooltips(): any {
      // 0x40c2d0..0x40c2d6: mov ecx, [0x477994]; call 0x41ab62
      const var_e8 = G.data_477994.getBackBuffer();                       // 0x40c2db: mov [ebp-0xe8], eax
      let edi: any = ro_i32(0x476bf4);                                     // 0x40c2e1: mov edi, [0x476bf4]
      const var_5c = localRef(0);                                     // 0x40c2e7: mov dword [ebp-0x5c], 0
      const var_e4 = localRef(0);   // [ebp-0xe4] HDC out-param
      // [ebp-0xb8]: text buffer (0x54 bytes up to [ebp-0x64])
      const var_b8 = new Int8Array(0x54);
      // 0x40c2ee..0x40c2f8: lea ecx, [ebp-0xe4]; push ecx; push eax; call [vt+0x44] (IDirectDrawSurface::GetDC)
      let eax: any = var_e8.getDC(var_e4);
      if (eax === 0) {                                                // 0x40c2fb: test eax, eax; jne 0x40c8e6
        // 0x40c303..0x40c312: push 1; push &[ebp-0x5c]; ecx = this+0x914 ([ebp-0x20]); call 0x43c688 (ret 8)
        const var_20 = this.messageLog;
        let var_e0: any = this.messageLog.iterateMessages(var_5c, 1);          // 0x40c319: mov [ebp-0xe0], eax
        if (var_e0 !== 0) {                                           // 0x40c317: test eax, eax; jne 0x40c947
          // 0x40c947..0x40c953: [ebp-0x34] = &this->+0x8b4; [ebp-0x30] = [ebp-0x20]
          const var_30 = var_20;
          do {
            // 0x40c956
            const ebx = (var_5c.get() - 2) | 0;                       // 0x40c956..0x40c959: mov ebx, [ebp-0x5c]; sub ebx, 2
            // 0x40c95c..0x40c961: cmp ebx, 3; ja 0x40c9b8; jmp [4*ebx + 0x476e8c]
            // jump table 0x476e8c = [0x40c989, 0x40c989, 0x40c968, 0x40c989]
            if (ugt(ebx, 3)) {
              // 0x40c9b8..0x40c9d2: push 2; push 3; push 0x2bc; push edi; push 0x19; push [ebp-0xe0];
              //                     push [ebp-0xe4]; call 0x40f126
              drawShadowedText(var_e4.get(), var_e0, 0x19, edi, 0x2bc, 3, 2);
            } else {
              switch (ebx) {
                case 2:                                               // 0x40c968
                  // 0x40c968..0x40c982: push 0; push 3; push 0x2bc; push edi; push 0x19; push [ebp-0xe0];
                  //                     push [ebp-0xe4]; call 0x40f126; jmp 0x40c9d7
                  drawShadowedText(var_e4.get(), var_e0, 0x19, edi, 0x2bc, 3, 0);
                  break;
                case 0: case 1: case 3:                               // 0x40c989
                  // 0x40c989..0x40c995: ecx = [[ebp-0x34]] (this->+0x8b4); call 0x414da0; test eax, eax; je 0x40c9d7
                  if (this.world.isCommandRelayEnabled() !== 0) {
                    // 0x40c997..0x40c9b1: push 1; push 3; push 0x2bc; push edi; push 0x19; push [ebp-0xe0];
                    //                     push [ebp-0xe4]; call 0x40f126; jmp 0x40c9d7
                    drawShadowedText(var_e4.get(), var_e0, 0x19, edi, 0x2bc, 3, 1);
                  }
                  break;
              }
            }
            // 0x40c9d7
            edi = (edi + 0x10) | 0;                                   // 0x40c9d7: add edi, 0x10
            // 0x40c9da..0x40c9e3: push 0; push &[ebp-0x5c]; ecx = [ebp-0x30]; call 0x43c688
            var_e0 = var_30.iterateMessages(var_5c, 0);                   // 0x40c9ea: mov [ebp-0xe0], eax
            // 0x40c9e8..0x40c9f6: test eax, eax; jne 0x40c956; jmp 0x40c325
          } while (var_e0 !== 0);
        }
        // 0x40c325
        const var_cc = zeroInit({}, 'W32_POINT');   // [ebp-0xcc] x, [ebp-0xc8] y (§12d)
        GetCursorPos(var_cc);                                         // 0x40c325..0x40c32c: push &[ebp-0xcc]; call [0x401fd4]
        const var_c4 = localRef(0);   // [ebp-0xc4]: written by sub_414a30 before it is read
        const var_c0 = localRef(0);   // [ebp-0xc0]: written by sub_414a30 before it is read
        L_c7e5: {
          // 0x40c332..0x40c33c: cmp dword [ebp-0xc8], 0x17c; jl 0x40c9fb
          if (var_cc.field_0x4 < 0x17c) {
            // 0x40c9fb..0x40ca0b: push 0; push [ebp-0xc8]; push [ebp-0xcc]; ecx = esi; call 0x40f701 (ret 0xc)
            edi = this.findObjectAtScreen(var_cc.field_0x0, var_cc.field_0x4, 0); // 0x40ca10: mov edi, eax
            if (edi === 0) break L_c7e5;                              // 0x40ca12..0x40ca14: test edi, edi; je 0x40c7e5
            // Tail selector: -1 = go to 0x40c7e5 directly; otherwise the last argument of the shared tail
            // `sub_40f126(hdc, buf, [ebp-0xc4], [ebp-0xc0], 0x96, 3, k)`: k = 0x64 @0x40d2ca, 0x65 @0x40cf0f,
            // 0x66 @0x40d002, 0x67 @0x40d29c (each then jumps to 0x40c7e5).
            let tail: any = -1;
            L_tail: {
              // 0x40ca1a..0x40ca2d: ecx = edi; call [vt+0x0]; test eax, eax; je 0x40ca33;
              //                     ecx = edi; call [vt+0x0]; cmp eax, 9; jne 0x40cd5c
              if (edi.getKind() === 0 || edi.getKind() === 9) {
                // 0x40ca33..0x40ca4b: push &[ebp-0xc0]; push &[ebp-0xc4]; ecx = edi; call [vt+0x60]; push eax;
                //                     ecx = esi; call 0x414a30 (stack-sharing §7a)
                eax = edi.getPosition();
                this.cellToScreen(eax, var_c4, var_c0);
                // 0x40ca50..0x40ca62: [ebp-0xc4] = [ebp-0xc4] - [esi+0x8ac] + [esi+0x900]
                var_c4.set((((var_c4.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                // 0x40ca68..0x40ca7a: [ebp-0xc0] = [ebp-0xc0] - [esi+0x8b0] + [esi+0x904]
                var_c0.set((((var_c0.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                // 0x40ca80..0x40ca99: ecx = edi; call [vt+0x18] (name); push eax; push 0x476d90 ("%s");
                //                     push &[ebp-0xb8]; call 0x46956c (sprintf); add esp, 0xc
                // UNVERIFIED: original can overflow the 0x54-byte buffer [ebp-0xb8] here (X8).
                sprintf(var_b8, 0x476d90, edi.getTypeName());
                // 0x40ca9c..0x40caa8: ecx = [esi+0x900]; cmp ecx, [ebp-0xc4]; jge 0x40c7e5
                if (this.mapViewLeft >= var_c4.get()) break L_tail;
                // 0x40caae..0x40caba: add ecx, [esi+0x908]; cmp ecx, [ebp-0xc4]; jle 0x40c7e5
                if (((this.mapViewLeft + this.mapViewWidth) | 0) <= var_c4.get()) break L_tail;
                // 0x40cac0..0x40cacc: ecx = [esi+0x904]; cmp ecx, [ebp-0xc0]; jge 0x40c7e5
                if (this.mapViewTop >= var_c0.get()) break L_tail;
                // 0x40cad2..0x40cade: add ecx, [esi+0x90c]; cmp ecx, [ebp-0xc0]; jle 0x40c7e5
                if (((this.mapViewTop + this.mapViewHeight) | 0) <= var_c0.get()) break L_tail;
                // 0x40cae4..0x40cae8: ecx = edi; call [vt+0xe4]
                const ebx = edi.getRelation();                    // 0x40caee: mov ebx, eax
                // 0x40caf0..0x40caf9: cmp ebx, 4; ja 0x40c7e5; jmp [4*ebx + 0x476e9c]
                // jump table 0x476e9c = [0x40d2ca, 0x40cb00, 0x40cbbb, 0x40cc76, 0x40d2ca]
                if (ugt(ebx, 4)) break L_tail;
                switch (ebx) {
                  case 0: case 4:                                     // 0x40d2ca
                    tail = 0x64;
                    break;
                  case 1: {                                           // 0x40cb00
                    tail = 0x65;                                      // every exit of this case goes to 0x40cf0f
                    // 0x40cb00..0x40cb10: push 0; push 4; ecx = esi+0x8b8; call [[esi+0x8b8]] (first)
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);             // 0x40cb12: mov ebx, eax
                    if (b === 0) break;                               // 0x40cb14..0x40cb16: test ebx, ebx; je 0x40cf0f
                    if (b.isMobileObject() === 0) break;               // 0x40cb1c..0x40cb28: call [vt+0x94]; test; je 0x40cf0f
                    if (this.armedButtonIndex <= -1) break;                 // 0x40cb2e..0x40cb36: cmp word [esi+0x8e0], -1; jle 0x40cf0f
                    // 0x40cb3c..0x40cb4b: movsx ecx, word [esi+0x8e0]; imul ecx, 0x78; add ecx, esi; add ecx, 0x20;
                    //                     call 0x414dc0 (ax-only)
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = i16(this.hudButtons[this.armedButtonIndex].getCommandCode()); // 0x40cb50..0x40cb52: mov ebx, eax; movsx ebx, bx
                    // 0x40cb55..0x40cb5e: cmp ebx, 6; ja 0x40cf0f; jmp [4*ebx + 0x476eb0]
                    // jump table 0x476eb0 = [0x40d072, 0x40d0d3, 0x40cb65, 0x40cf0f, 0x40cb90, 0x40d072, 0x40d0d3]
                    if (ugt(t, 6)) break;
                    switch (t) {
                      case 0: case 5:                                 // 0x40d072
                        // 0x40d072..0x40d07b: ecx = edi; call [vt+0x0]; cmp eax, 9; jne 0x40d0a8
                        if (edi.getKind() === 9) {
                          // 0x40d07d..0x40d09b: call [vt+0x18]; push eax; push 0x28; push 5; ecx = 0x4a0cc0;
                          //                     call 0x467000; push eax; push &buf; call 0x46956c; add esp, 0xc
                          const name = edi.getTypeName();
                          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x28), name);
                        } else {
                          // 0x40d0a8..0x40d0c6: same with string (5, 0x29)
                          const name = edi.getTypeName();
                          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x29), name);
                        }
                        break;                                        // 0x40d0a3 / 0x40d0ce: jmp 0x40cf0f
                      case 1: case 6: {                               // 0x40d0d3
                        const name = edi.getTypeName();           // 0x40d0d3..0x40d0d7: call [vt+0x18]
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x2a), name); // 0x40d0da..0x40d0f1
                        break;                                        // 0x40d0f9: jmp 0x40cf0f
                      }
                      case 2: {                                       // 0x40cb65
                        const name = edi.getTypeName();           // 0x40cb65..0x40cb69: call [vt+0x18]
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x2b), name); // 0x40cb6c..0x40cb83
                        break;                                        // 0x40cb8b: jmp 0x40cf0f
                      }
                      case 3:                                         // 0x40cf0f
                        break;
                      case 4: {                                       // 0x40cb90
                        const name = edi.getTypeName();           // 0x40cb90..0x40cb94: call [vt+0x18]
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x2c), name); // 0x40cb97..0x40cbae
                        break;                                        // 0x40cbb6: jmp 0x40cf0f
                      }
                    }
                    break;
                  }
                  case 2: {                                           // 0x40cbbb
                    tail = 0x66;                                      // every exit of this case goes to 0x40d002
                    // 0x40cbbb..0x40cbcb: push 0; push 4; ecx = esi+0x8b8; call [[esi+0x8b8]] (first)
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);             // 0x40cbcd: mov ebx, eax
                    if (b === 0) break;                               // 0x40cbcf..0x40cbd1: je 0x40d002
                    if (b.isMobileObject() === 0) break;               // 0x40cbd7..0x40cbe3: call [vt+0x94]; je 0x40d002
                    if (this.armedButtonIndex <= -1) break;                 // 0x40cbe9..0x40cbf1: cmp word [esi+0x8e0], -1; jle 0x40d002
                    // 0x40cbf7..0x40cc06: movsx ecx, word [esi+0x8e0]; imul ecx, 0x78; add ecx, esi; add ecx, 0x20;
                    //                     call 0x414dc0
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = i16(this.hudButtons[this.armedButtonIndex].getCommandCode()); // 0x40cc0b..0x40cc0d: movsx ebx, bx
                    // 0x40cc10..0x40cc19: cmp ebx, 6; ja 0x40d002; jmp [4*ebx + 0x476ecc]
                    // jump table 0x476ecc = [0x40d0fe, 0x40d15f, 0x40cc20, 0x40d002, 0x40cc4b, 0x40d0fe, 0x40d15f]
                    if (ugt(t, 6)) break;
                    switch (t) {
                      case 0: case 5:                                 // 0x40d0fe
                        // 0x40d0fe..0x40d107: ecx = edi; call [vt+0x0]; cmp eax, 9; jne 0x40d134
                        if (edi.getKind() === 9) {
                          const name = edi.getTypeName();         // 0x40d109..0x40d10d
                          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x2d), name); // 0x40d110..0x40d127
                        } else {
                          const name = edi.getTypeName();         // 0x40d134..0x40d138
                          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x2e), name); // 0x40d13b..0x40d152
                        }
                        break;                                        // 0x40d12f / 0x40d15a: jmp 0x40d002
                      case 1: case 6: {                               // 0x40d15f
                        const name = edi.getTypeName();           // 0x40d15f..0x40d163
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x2f), name); // 0x40d166..0x40d17d
                        break;                                        // 0x40d185: jmp 0x40d002
                      }
                      case 2: {                                       // 0x40cc20
                        const name = edi.getTypeName();           // 0x40cc20..0x40cc24
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x30), name); // 0x40cc27..0x40cc3e
                        break;                                        // 0x40cc46: jmp 0x40d002
                      }
                      case 3:                                         // 0x40d002
                        break;
                      case 4: {                                       // 0x40cc4b
                        const name = edi.getTypeName();           // 0x40cc4b..0x40cc4f
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x31), name); // 0x40cc52..0x40cc69
                        break;                                        // 0x40cc71: jmp 0x40d002
                      }
                    }
                    break;
                  }
                  case 3: {                                           // 0x40cc76
                    tail = 0x67;                                      // every exit of this case goes to 0x40d29c
                    // 0x40cc76..0x40cc86: push 0; push 4; ecx = esi+0x8b8; call [[esi+0x8b8]] (first)
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);             // 0x40cc88: mov ebx, eax
                    if (b === 0) break;                               // 0x40cc8a..0x40cc8c: je 0x40d29c
                    if (b.isMobileObject() === 0) break;               // 0x40cc92..0x40cc9e: call [vt+0x94]; je 0x40d29c
                    if (this.armedButtonIndex <= -1) break;                 // 0x40cca4..0x40ccac: cmp word [esi+0x8e0], -1; jle 0x40d29c
                    // 0x40ccb2..0x40ccc1: movsx ecx, word [esi+0x8e0]; imul ecx, 0x78; add ecx, esi; add ecx, 0x20;
                    //                     call 0x414dc0
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = i16(this.hudButtons[this.armedButtonIndex].getCommandCode()); // 0x40ccc6..0x40ccc8: movsx ebx, bx
                    // 0x40cccb..0x40ccd4: cmp ebx, 6; ja 0x40d29c; jmp [4*ebx + 0x476ee8]
                    // jump table 0x476ee8 = [0x40d18a, 0x40d29c, 0x40cd06, 0x40d29c, 0x40cd31, 0x40d18a, 0x40ccdb]
                    if (ugt(t, 6)) break;
                    switch (t) {
                      case 0: case 5:                                 // 0x40d18a
                        // 0x40d18a..0x40d193: ecx = edi; call [vt+0x0]; cmp eax, 9; jne 0x40d1c0
                        if (edi.getKind() === 9) {
                          const name = edi.getTypeName();         // 0x40d195..0x40d199
                          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x32), name); // 0x40d19c..0x40d1b3
                        } else {
                          const name = edi.getTypeName();         // 0x40d1c0..0x40d1c4
                          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x33), name); // 0x40d1c7..0x40d1de
                        }
                        break;                                        // 0x40d1bb / 0x40d1e6: jmp 0x40d29c
                      case 1: case 3:                                 // 0x40d29c
                        break;
                      case 2: {                                       // 0x40cd06
                        const name = edi.getTypeName();           // 0x40cd06..0x40cd0a
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x35), name); // 0x40cd0d..0x40cd24
                        break;                                        // 0x40cd2c: jmp 0x40d29c
                      }
                      case 4: {                                       // 0x40cd31
                        const name = edi.getTypeName();           // 0x40cd31..0x40cd35
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x36), name); // 0x40cd38..0x40cd4f
                        break;                                        // 0x40cd57: jmp 0x40d29c
                      }
                      case 6: {                                       // 0x40ccdb
                        const name = edi.getTypeName();           // 0x40ccdb..0x40ccdf
                        sprintf(var_b8, G.data_4a0cc0.getString(5, 0x34), name); // 0x40cce2..0x40ccf9
                        break;                                        // 0x40cd01: jmp 0x40d29c
                      }
                    }
                    break;
                  }
                }
              } else {
                // 0x40cd5c..0x40cd65: ecx = edi; call [vt+0x0]; cmp eax, 0xb; je 0x40d1eb
                if (edi.getKind() === 0xb) {
                  // 0x40d1eb..0x40d203: push &[ebp-0xc0]; push &[ebp-0xc4]; ecx = edi; call [vt+0x60]; push eax;
                  //                     ecx = esi; call 0x414a30 (stack-sharing §7a)
                  eax = edi.getPosition();
                  this.cellToScreen(eax, var_c4, var_c0);
                  // 0x40d208..0x40d21a: [ebp-0xc4] = [ebp-0xc4] - [esi+0x8ac] + [esi+0x900]
                  var_c4.set((((var_c4.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                  // 0x40d220..0x40d232: [ebp-0xc0] = [ebp-0xc0] - [esi+0x8b0] + [esi+0x904]
                  var_c0.set((((var_c0.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                  // 0x40d238..0x40d251: call [vt+0x18]; push eax; push 0x476d90 ("%s"); push &buf; call 0x46956c
                  // UNVERIFIED: original can overflow the 0x54-byte buffer [ebp-0xb8] here (X8).
                  sprintf(var_b8, 0x476d90, edi.getTypeName());
                  if (this.mapViewLeft >= var_c4.get()) break L_tail;  // 0x40d254..0x40d260: jge 0x40c7e5
                  if (((this.mapViewLeft + this.mapViewWidth) | 0) <= var_c4.get()) break L_tail; // 0x40d266..0x40d272: jle
                  if (this.mapViewTop >= var_c0.get()) break L_tail;  // 0x40d278..0x40d284: jge 0x40c7e5
                  if (((this.mapViewTop + this.mapViewHeight) | 0) <= var_c0.get()) break L_tail; // 0x40d28a..0x40d296: jle
                  tail = 0x67;                                        // falls into 0x40d29c
                  break L_tail;
                }
                // 0x40cd6b..0x40cd77: ecx = edi; call [vt+0x94]; test eax, eax; je 0x40c7e5
                if (edi.isMobileObject() === 0) break L_tail;
                // 0x40cd7d..0x40cd95: push &[ebp-0xc0]; push &[ebp-0xc4]; ecx = edi; call [vt+0x60]; push eax;
                //                     ecx = esi; call 0x414a30 (stack-sharing §7a)
                eax = edi.getPosition();
                this.cellToScreen(eax, var_c4, var_c0);
                // 0x40cd9a..0x40cdac: [ebp-0xc4] = [ebp-0xc4] - [esi+0x8ac] + [esi+0x900]
                var_c4.set((((var_c4.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                // 0x40cdb2..0x40cdc4: [ebp-0xc0] = [ebp-0xc0] - [esi+0x8b0] + [esi+0x904]
                var_c0.set((((var_c0.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                // 0x40cdca..0x40cde3: call [vt+0x18]; push eax; push 0x476d90 ("%s"); push &buf; call 0x46956c
                // UNVERIFIED: original can overflow the 0x54-byte buffer [ebp-0xb8] here (X8).
                sprintf(var_b8, 0x476d90, edi.getTypeName());
                if (this.mapViewLeft >= var_c4.get()) break L_tail;    // 0x40cde6..0x40cdf2: jge 0x40c7e5
                if (((this.mapViewLeft + this.mapViewWidth) | 0) <= var_c4.get()) break L_tail; // 0x40cdf8..0x40ce04: jle
                if (this.mapViewTop >= var_c0.get()) break L_tail;    // 0x40ce0a..0x40ce16: jge 0x40c7e5
                if (((this.mapViewTop + this.mapViewHeight) | 0) <= var_c0.get()) break L_tail; // 0x40ce1c..0x40ce28: jle
                const ebx = edi.getRelation();                    // 0x40ce2e..0x40ce38: call [vt+0xe4]; mov ebx, eax
                // 0x40ce3a..0x40ce43: cmp ebx, 4; ja 0x40c7e5; jmp [4*ebx + 0x476f04]
                // jump table 0x476f04 = [0x40d2ca, 0x40ce4a, 0x40cf3d, 0x40d29c, 0x40d2ca]
                if (ugt(ebx, 4)) break L_tail;
                switch (ebx) {
                  case 0: case 4:                                     // 0x40d2ca
                    tail = 0x64;
                    break;
                  case 3:                                             // 0x40d29c
                    tail = 0x67;
                    break;
                  case 1: {                                           // 0x40ce4a
                    // 0x40ce4a..0x40ce5a: push 0; push 4; ecx = esi+0x8b8; call [[esi+0x8b8]] (first)
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);             // 0x40ce5c: mov ebx, eax
                    // 0x40ce5e..0x40ce7c: test ebx, ebx; je 0x40cef1; call [vt+0x94]; je 0x40cef1;
                    //                     cmp word [esi+0x8e0], -1; jle 0x40cef1
                    if (b !== 0 && b.isMobileObject() !== 0 && this.armedButtonIndex > -1) {
                      // 0x40ce7e..0x40ce8d: movsx ecx, word [esi+0x8e0]; imul ecx, 0x78; add ecx, esi; add ecx, 0x20;
                      //                     call 0x414dc0
                      // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                      if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                      const t = i16(this.hudButtons[this.armedButtonIndex].getCommandCode()); // 0x40ce92..0x40ce94: movsx ebx, bx
                      // 0x40ce97..0x40ce9c: cmp ebx, 6; ja 0x40cef1; jmp [4*ebx + 0x476f18]
                      // jump table 0x476f18 = [0x40d2f8, 0x40d323, 0x40cea3, 0x40cef1, 0x40cecb, 0x40d2f8, 0x40d323]
                      if (!ugt(t, 6)) {
                        switch (t) {
                          case 0: case 5: {                           // 0x40d2f8
                            const name = edi.getTypeName();       // 0x40d2f8..0x40d2fc
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x37), name); // 0x40d2ff..0x40d316
                            break;                                    // 0x40d31e: jmp 0x40cef1
                          }
                          case 1: case 6: {                           // 0x40d323
                            const name = edi.getTypeName();       // 0x40d323..0x40d327
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x38), name); // 0x40d32a..0x40d341
                            break;                                    // 0x40d349: jmp 0x40cef1
                          }
                          case 2: {                                   // 0x40cea3
                            const name = edi.getTypeName();       // 0x40cea3..0x40cea7
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x39), name); // 0x40ceaa..0x40cec1
                            break;                                    // 0x40cec9: jmp 0x40cef1
                          }
                          case 3:                                     // 0x40cef1
                            break;
                          case 4: {                                   // 0x40cecb (falls into 0x40cef1)
                            const name = edi.getTypeName();       // 0x40cecb..0x40cecf
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x3a), name); // 0x40ced2..0x40cee9
                            break;
                          }
                        }
                      }
                    }
                    // 0x40cef1..0x40cefb: ecx = edi; call [vt+0x12c]; mov ebx, eax
                    const owner = edi.getHostObject();
                    // 0x40cefd..0x40cf09: ecx = ebx; call [vt+0xdc]; test eax, eax; je 0x40c7e5
                    if (owner.isVisible() === 0) break L_tail;
                    tail = 0x65;                                      // 0x40cf0f
                    break;
                  }
                  case 2: {                                           // 0x40cf3d
                    // 0x40cf3d..0x40cf4d: push 0; push 4; ecx = esi+0x8b8; call [[esi+0x8b8]] (first)
                    const lst = this.selectionList;
                    const b = lst.seek(4, 0);             // 0x40cf4f: mov ebx, eax
                    // 0x40cf51..0x40cf6f: test ebx, ebx; je 0x40cfe4; call [vt+0x94]; je 0x40cfe4;
                    //                     cmp word [esi+0x8e0], -1; jle 0x40cfe4
                    if (b !== 0 && b.isMobileObject() !== 0 && this.armedButtonIndex > -1) {
                      // 0x40cf71..0x40cf80: movsx ecx, word [esi+0x8e0]; imul ecx, 0x78; add ecx, esi; add ecx, 0x20;
                      //                     call 0x414dc0
                      // UNVERIFIED: an index >= 18 addresses memory past the 18 CHudButton elements (+0x890..) in the original.
                      if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                      const t = i16(this.hudButtons[this.armedButtonIndex].getCommandCode()); // 0x40cf85..0x40cf87: movsx ebx, bx
                      // 0x40cf8a..0x40cf8f: cmp ebx, 6; ja 0x40cfe4; jmp [4*ebx + 0x476f34]
                      // jump table 0x476f34 = [0x40d34e, 0x40d379, 0x40cf96, 0x40cfe4, 0x40cfbe, 0x40d34e, 0x40d379]
                      if (!ugt(t, 6)) {
                        switch (t) {
                          case 0: case 5: {                           // 0x40d34e
                            const name = edi.getTypeName();       // 0x40d34e..0x40d352
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x3b), name); // 0x40d355..0x40d36c
                            break;                                    // 0x40d374: jmp 0x40cfe4
                          }
                          case 1: case 6: {                           // 0x40d379
                            const name = edi.getTypeName();       // 0x40d379..0x40d37d
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x3c), name); // 0x40d380..0x40d397
                            break;                                    // 0x40d39f: jmp 0x40cfe4
                          }
                          case 2: {                                   // 0x40cf96
                            const name = edi.getTypeName();       // 0x40cf96..0x40cf9a
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x3d), name); // 0x40cf9d..0x40cfb4
                            break;                                    // 0x40cfbc: jmp 0x40cfe4
                          }
                          case 3:                                     // 0x40cfe4
                            break;
                          case 4: {                                   // 0x40cfbe (falls into 0x40cfe4)
                            const name = edi.getTypeName();       // 0x40cfbe..0x40cfc2
                            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x3e), name); // 0x40cfc5..0x40cfdc
                            break;
                          }
                        }
                      }
                    }
                    // 0x40cfe4..0x40cfee: ecx = edi; call [vt+0x12c]; mov ebx, eax
                    const owner = edi.getHostObject();
                    // 0x40cff0..0x40cffc: ecx = ebx; call [vt+0xdc]; test eax, eax; je 0x40c7e5
                    if (owner.isVisible() === 0) break L_tail;
                    tail = 0x66;                                      // 0x40d002
                    break;
                  }
                }
              }
            }
            if (tail !== -1) {
              // 0x40d2ca / 0x40cf0f / 0x40d002 / 0x40d29c: push k; push 3; push 0x96; push [ebp-0xc0];
              //   push [ebp-0xc4]; push &[ebp-0xb8]; push [ebp-0xe4]; ecx = esi; call 0x40f126; jmp 0x40c7e5
              drawShadowedText(var_e4.get(), var_b8, var_c4.get(), var_c0.get(), 0x96, 3, tail);
            }
            break L_c7e5;
          }
          // 0x40c342..0x40c349: cmp dword [esi+0x890], -1; jne 0x40c7e5
          if (this.tooltipButtonIndex !== -1) break L_c7e5;
          // 0x40c34f..0x40c355: ecx = [esi+0x8b4]; call 0x43c184 (local player)
          edi = this.world.getLocalPlayer();                          // 0x40c35a: mov edi, eax
          let var_bc: any = 5;                                             // 0x40c35c: mov dword [ebp-0xbc], 5
          // 0x40c366..0x40c36c: [ebp-0x2c] = &esi->+0x8b4 (read through below)
          let var_28: any = 0x476c04;                                      // 0x40c36f: mov dword [ebp-0x28], 0x476c04
          // [ebp-0x58..-0x38]: float out-params of sub_414de0 / player vt+0xc0
          const var_58 = localRef(0), var_54 = localRef(0), var_50 = localRef(0), var_4c = localRef(0);
          const var_48 = localRef(0), var_44 = localRef(0), var_40 = localRef(0), var_3c = localRef(0);
          const var_38 = localRef(0);
          do {
            // 0x40c376: mov ecx, [ebp-0x28] — HUD value rectangles, 16-byte records {left, top, right, bottom}
            // ending at 0x476c04 + 0x10*(var_bc-5) (read-only table 0x476bf8.., UIObjectsBig.md/_globals.md)
            // 0x40c379..0x40c382: edx = [ecx-0xc]; cmp edx, [ebp-0xcc]; jge 0x40c7ce
            // 0x40c388..0x40c394: edx = [ecx-0x4] + 0x28; cmp edx, [ebp-0xcc]; jle 0x40c7ce
            // 0x40c39a..0x40c3a3: edx = [ecx-0x8]; cmp edx, [ebp-0xc8]; jge 0x40c7ce
            // 0x40c3a9..0x40c3b1: ecx = [ecx]; cmp ecx, [ebp-0xc8]; jle 0x40c7ce
            if (ro_i32(var_28 - 0xc) < var_cc.field_0x0 &&
                ((ro_i32(var_28 - 0x4) + 0x28) | 0) > var_cc.field_0x0 &&
                ro_i32(var_28 - 0x8) < var_cc.field_0x4 &&
                ro_i32(var_28) > var_cc.field_0x4) {
              const ebx = (var_bc - 5) | 0;                           // 0x40c3b7..0x40c3bd: mov ebx, [ebp-0xbc]; sub ebx, 5
              // 0x40c3c0..0x40c3c9: cmp ebx, 4; ja 0x40c7ce; jmp [4*ebx + 0x476e78]
              // jump table 0x476e78 = [0x40c3d0, 0x40c433, 0x40c512, 0x40c5f1, 0x40c6d0]
              if (!ugt(ebx, 4)) {
                // Per case: [world float out, player float out, string ids (first line, > 1.5, <= 1.5)]
                let sw: any;
                let st0: any;
                let lo: any, hi: any;
                let var_64: any;
                switch (ebx) {
                  case 0: {                                           // 0x40c3d0
                    // 0x40c3d0..0x40c3db: push 0; push &[ebp-0x58]; ecx = [[ebp-0x2c]]; call 0x414de0 (ret 8)
                    const p = this.world.getCategoryFactor(var_58, 0);
                    // 0x40c3e0..0x40c3e5: fld dword [eax]; sub esp, 8; fstp qword [esp]
                    const d = toDouble(fromDouble(p.get()));
                    // 0x40c3e9..0x40c3ff: push 0x3f; push 5; ecx = 0x4a0cc0; call 0x467000; push eax;
                    //                     push &[ebp-0xb8]; call 0x46956c (sprintf)
                    sprintf(var_b8, G.data_4a0cc0.getString(5, 0x3f), d);
                    // 0x40c404..0x40c426: push 2; push 1; push 0xf8; push 0x22b; push 0xe8; push &buf; push [ebp-0xe4];
                    //                     ecx = esi; call 0x40f126 (ret 0x1c); 0x40c42b: add esp, 0x10 (sprintf args)
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x22b, 0xf8, 1, 2);
                    break;                                            // 0x40c42e: jmp 0x40c7ce
                  }
                  case 1: {                                           // 0x40c433
                    // 0x40c433..0x40c43e: push 1; push &[ebp-0x54]; ecx = [[ebp-0x2c]]; call 0x414de0
                    const p = this.world.getCategoryFactor(var_54, 1);
                    const d = toDouble(fromDouble(p.get()));          // 0x40c443..0x40c448: fld dword [eax]; fstp qword [esp]
                    // 0x40c44c..0x40c462: push 0x40; push 5; call 0x467000; push eax; push &buf; call 0x46956c
                    sprintf(var_b8, G.data_4a0cc0.getString(5, 0x40), d);
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c467..0x40c489; 0x40c48e: add esp, 0x10
                    // 0x40c491..0x40c49b: push 1; push &[ebp-0x50]; ecx = edi; call [vt+0xc0]
                    const q = edi.getFavourPoints(var_50, 1);
                    // 0x40c4a1..0x40c4a6: fld dword [eax]; sub esp, 8; fstp qword [esp]
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                    st0 = crtFloor(lo, hi);                         // 0x40c4aa: call 0x46ba5c (floor); add esp, 8
                    var_64 = toDouble(st0);                           // 0x40c4b2: fst qword [ebp-0x64]
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));   // 0x40c4b5..0x40c4bb: fcomp qword [0x476e70] (1.5); fnstsw ax
                    if ((sw & 0x4100) === 0) {                        // 0x40c4bd..0x40c4be: sahf; jbe 0x40c4e9
                      // 0x40c4c0..0x40c4dc: push [ebp-0x60]; push [ebp-0x64]; push 0x41; push 5; call 0x467000;
                      //                     push eax; push &buf; call 0x46956c; add esp, 0x10
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x41), var_64);
                    } else {
                      // 0x40c4e9..0x40c505: same with string (5, 0x42)
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x42), var_64);
                    }
                    // 0x40c7a7..0x40c7c9: push 2; push 1; push 0xf8; push 0x23d; push 0xe8; push &buf; push [ebp-0xe4];
                    //                     ecx = esi; call 0x40f126
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x23d, 0xf8, 1, 2);
                    break;
                  }
                  case 2: {                                           // 0x40c512
                    const p = this.world.getCategoryFactor(var_4c, 2); // 0x40c512..0x40c51d: push 2; push &[ebp-0x4c]
                    const d = toDouble(fromDouble(p.get()));          // 0x40c522..0x40c527
                    sprintf(var_b8, G.data_4a0cc0.getString(5, 0x43), d); // 0x40c52b..0x40c541
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c546..0x40c568; 0x40c56d: add esp, 0x10
                    const q = edi.getFavourPoints(var_48, 2);       // 0x40c570..0x40c57a: push 2; push &[ebp-0x48]
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get()))); // 0x40c580..0x40c585
                    st0 = crtFloor(lo, hi);                         // 0x40c589
                    var_64 = toDouble(st0);                           // 0x40c591: fst qword [ebp-0x64]
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));   // 0x40c594..0x40c59a: fcomp qword [0x476e70]
                    if ((sw & 0x4100) === 0) {                        // 0x40c59c..0x40c59d: sahf; jbe 0x40c5c8
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x44), var_64); // 0x40c59f..0x40c5bb
                    } else {
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x45), var_64); // 0x40c5c8..0x40c5e4
                    }
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x23d, 0xf8, 1, 2); // 0x40c7a7..0x40c7c9
                    break;
                  }
                  case 3: {                                           // 0x40c5f1
                    const p = this.world.getCategoryFactor(var_44, 3); // 0x40c5f1..0x40c5fc: push 3; push &[ebp-0x44]
                    const d = toDouble(fromDouble(p.get()));          // 0x40c601..0x40c606
                    sprintf(var_b8, G.data_4a0cc0.getString(5, 0x46), d); // 0x40c60a..0x40c620
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c625..0x40c647; 0x40c64c: add esp, 0x10
                    const q = edi.getFavourPoints(var_40, 3);       // 0x40c64f..0x40c659: push 3; push &[ebp-0x40]
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get()))); // 0x40c65f..0x40c664
                    st0 = crtFloor(lo, hi);                         // 0x40c668
                    var_64 = toDouble(st0);                           // 0x40c670: fst qword [ebp-0x64]
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));   // 0x40c673..0x40c679: fcomp qword [0x476e70]
                    if ((sw & 0x4100) === 0) {                        // 0x40c67b..0x40c67c: sahf; jbe 0x40c6a7
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x47), var_64); // 0x40c67e..0x40c69a
                    } else {
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x48), var_64); // 0x40c6a7..0x40c6c3
                    }
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x23d, 0xf8, 1, 2); // 0x40c7a7..0x40c7c9
                    break;
                  }
                  case 4: {                                           // 0x40c6d0
                    const p = this.world.getCategoryFactor(var_3c, 4); // 0x40c6d0..0x40c6db: push 4; push &[ebp-0x3c]
                    const d = toDouble(fromDouble(p.get()));          // 0x40c6e0..0x40c6e5
                    sprintf(var_b8, G.data_4a0cc0.getString(5, 0x49), d); // 0x40c6e9..0x40c6ff
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x22b, 0xf8, 1, 2); // 0x40c704..0x40c726; 0x40c72b: add esp, 0x10
                    const q = edi.getFavourPoints(var_38, 4);       // 0x40c72e..0x40c738: push 4; push &[ebp-0x38]
                    [lo, hi] = qwordSlots(toDouble(fromDouble(q.get()))); // 0x40c73e..0x40c743
                    st0 = crtFloor(lo, hi);                         // 0x40c747
                    var_64 = toDouble(st0);                           // 0x40c74f: fst qword [ebp-0x64]
                    sw = fcomSW(st0, fromDouble(ro_f64(0x476e70)));   // 0x40c752..0x40c758: fcomp qword [0x476e70]
                    if ((sw & 0x4100) === 0) {                        // 0x40c75a..0x40c75b: sahf; jbe 0x40c783
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x4a), var_64); // 0x40c75d..0x40c779
                    } else {
                      sprintf(var_b8, G.data_4a0cc0.getString(5, 0x4b), var_64); // 0x40c783..0x40c79f
                    }
                    drawShadowedText(var_e4.get(), var_b8, 0xe8, 0x23d, 0xf8, 1, 2); // 0x40c7a7..0x40c7c9
                    break;
                  }
                }
              }
            }
            // 0x40c7ce
            var_28 = (var_28 + 0x10) | 0;                             // 0x40c7ce: add dword [ebp-0x28], 0x10
            var_bc = (var_bc + 1) | 0;                                // 0x40c7d2: inc dword [ebp-0xbc]
            // 0x40c7d8..0x40c7df: cmp dword [ebp-0xbc], 0xa; jb 0x40c376
          } while (ult(var_bc, 0xa));
        }
        // 0x40c7e5..0x40c7ec: cmp dword [esi+0x93c], 0; je 0x40c8cf
        if (this.textEntryWidget !== 0) {
          // 0x40c7f2..0x40c80d: push 0x4c; push 5; ecx = 0x4a0cc0; call 0x467000; push eax; push &buf;
          //                     call 0x46956c; add esp, 8
          sprintf(var_b8, G.data_4a0cc0.getString(5, 0x4c));
          eax = this.textEntryMode;                                      // 0x40c810: movsx eax, word [esi+0xa18]
          // 0x40c817..0x40c82a: test eax, eax; je 0x40c82c; cmp eax, 9; je 0x40c84c; cmp eax, 0xb; je 0x40c86c;
          //                     cmp eax, 0xc; je 0x40c88c; jmp 0x40c8aa
          if (eax === 0) {
            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x4d)); // 0x40c82c..0x40c847
          } else if (eax === 9) {
            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x4e)); // 0x40c84c..0x40c867
          } else if (eax === 0xb) {
            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x4f)); // 0x40c86c..0x40c887
          } else if (eax === 0xc) {
            sprintf(var_b8, G.data_4a0cc0.getString(5, 0x50)); // 0x40c88c..0x40c8a7
          }
          // 0x40c8aa..0x40c8ca: push 2; push 3; push 0x60; push [0x476bac]-0x1e; push 5; push &buf;
          //                     push [ebp-0xe4]; ecx = esi; call 0x40f126
          drawShadowedText(var_e4.get(), var_b8, 5, (ro_i32(0x476bac) + -0x1e) | 0, 0x60, 3, 2);
        }
        // 0x40c8cf..0x40c8e3: push [ebp-0xe4]; push [ebp-0xe8]; call [vt+0x68] (IDirectDrawSurface::ReleaseDC)
        var_e8.releaseDC(var_e4.get());
      }
      // 0x40c8e6
      edi = ro_i32(0x476bf4);                                         // 0x40c8e6: mov edi, [0x476bf4]
      const var_dc = zeroInit({}, 'W32_RECT');   // [ebp-0xdc..-0xd0] (§12d)
      var_dc.field_0x0 = 0;                                           // 0x40c8ec: mov dword [ebp-0xdc], 0
      var_dc.field_0x4 = 0x2b;                                        // 0x40c8f6: mov dword [ebp-0xd8], 0x2b
      var_dc.field_0x8 = 0x10;                                        // 0x40c900: mov dword [ebp-0xd4], 0x10
      var_dc.field_0xc = 0x3b;                                        // 0x40c90a: mov dword [ebp-0xd0], 0x3b
      // 0x40c914..0x40c923: push 1; push &[ebp-0x5c]; ecx = this+0x914 ([ebp-0x4]); call 0x43c688
      const var_4 = this.messageLog;
      if (this.messageLog.iterateMessages(var_5c, 1) !== 0) {             // 0x40c928..0x40c92a: test eax, eax; jne 0x40d030
        // 0x40d030..0x40d036: ebx = &esi->+0x4; [ebp-0x24] = [ebp-0x4]
        const var_24 = var_4;
        do {
          // 0x40d039..0x40d055: push 0x10; push &[ebp-0xdc]; push [ebx] ([esi+0x4]); push edi; push 5;
          //                     push [ebp-0xe8]; call [vt+0x1c] (IDirectDrawSurface::BltFast)
          var_e8.bltFast(5, edi, this.buttonSurface, var_dc, 0x10);
          edi = (edi + 0x10) | 0;                                     // 0x40d058: add edi, 0x10
          // 0x40d05b..0x40d06b: push 0; push &[ebp-0x5c]; ecx = [ebp-0x24]; call 0x43c688; test eax, eax; jne 0x40d039
        } while (var_24.iterateMessages(var_5c, 0) !== 0);
        // 0x40d06d: jmp 0x40c930
      }
      // 0x40c930..0x40c938: eax = [esi+0x93c]; test eax, eax; je 0x40c940
      eax = this.textEntryWidget;
      if (eax !== 0) {
        // 0x40c93a..0x40c93e: ecx = eax; call [vt+0x0]
        // +0x93c is only ever 0 (0x40972e, and after delete at 0x40f4ea / 0x40f682 / 0x40f6e3 / 0x4099f1) or a CTextWidget built by
        // sub_4060a1 (vtable 0x476650) and stored at 0x40f318 / 0x410c0c / 0x410d3e / 0x410e6c, so vt+0x0 is
        // sub_406133. UNVERIFIED: on its early exits (0x406148 / 0x406155 je 0x40642a) eax is never written, so the
        // original returns 0x476650 (the vtable pointer loaded at 0x40c93c); sub_406133 returns undefined there and that is returned
        // instead. The sole caller (0x4102e8 in sub_410110) ignores eax.
        eax = eax.draw();
      }
      return eax;                                                     // 0x40c940..0x40c946
    }

    // Port of sub_40dd60 — PseudoC-result/sub_40dd60.c; ghidra fcn.0040dd60.c; disasm 0x40dd60
    // ABI: ecx = this; plain `ret` (0x40df1d). Returns eax = the new value of data_476f50 (0x40df07..0x40df12).
    // Renders the minimap into the off-screen surface (+0x8) once, blits it, then draws the live minimap
    // layer straight into the back buffer.
    /** Renders the minimap terrain once into +0x8, blits it, then plots live objects and the viewport. */
    drawMinimap(): any {
      // 0x40dd6b..0x40dd71: mov ecx, [0x477994]; call 0x41ab62
      const edi = G.data_477994.getBackBuffer();                          // 0x40dd76: mov edi, eax
      // 0x40dd78..0x40dd93: push [0x476bb4]; push [0x476bb0]; push [0x476bac]; push [0x476ba8];
      //                     ecx = [esi+0x1c]; call 0x414d10 (ret 0x10)
      this.sprites.setClipRect(ro_i32(0x476ba8), ro_i32(0x476bac), ro_i32(0x476bb0), ro_i32(0x476bb4));
      // [ebp-0x10..-0x4]: RECT (§12d)
      const var_10 = zeroInit({}, 'W32_RECT');
      var_10.field_0x0 = 0;                                           // 0x40dd98..0x40dd9a: xor ecx, ecx; mov [ebp-0x10], ecx
      var_10.field_0x4 = 0;                                           // 0x40dd9d: mov [ebp-0xc], ecx
      var_10.field_0x8 = 0xc8;                                        // 0x40dda0..0x40dda2: mov cl, -0x38 (ecx = 0xc8); mov [ebp-0x8], ecx
      var_10.field_0xc = 0xc8;                                        // 0x40dda5: mov [ebp-0x4], ecx
      // [ebp-0x7c]: DDSURFACEDESC (0x6c bytes) (§12d); +0x24 lpSurface = [ebp-0x58]. Members other than
      // dwSize/dwFlags are stack garbage until Lock fills them (UNVERIFIED: 0 here).
      const var_7c = zeroInit({}, 'W32_DDSURFACEDESC');
      let ebx: any;
      // 0x40dda8..0x40ddaf: cmp dword [esi+0x8fc], 0; jne 0x40de42
      if (this.isMinimapTerrainReady === 0) {
        var_7c.field_0x0 = 0x6c;                                      // 0x40ddb5: mov dword [ebp-0x7c], 0x6c (dwSize)
        var_7c.field_0x4 = 0;                                         // 0x40ddbc: mov dword [ebp-0x78], 0 (dwFlags)
        // 0x40ddc3..0x40ddd5: push 0; push 0x21; push &[ebp-0x7c]; push &[ebp-0x10]; push [esi+0x8];
        //                     call [vt+0x64] (IDirectDrawSurface::Lock)
        const s8 = this.minimapSurface;
        if (s8.lock(var_10, var_7c, 0x21, 0) === 0) {     // 0x40ddd8..0x40ddda: test eax, eax; jne 0x40de42
          // 0x40dddc..0x40dde9: ecx = [esi+0x8b4]; call 0x414cd0; mov ebx, eax; movsx ebx, bx
          ebx = i16(this.world.getMapWidth());
          // 0x40ddec..0x40ddf8: ecx = [esi+0x8b4]; call 0x414cf0; cwde; add ebx, eax
          ebx = (ebx + i16(this.world.getMapHeight())) | 0;
          const ecx = var_10.field_0x8;                               // 0x40ddfa: mov ecx, [ebp-0x8]
          // 0x40ddfd..0x40de04: cmp ebx, ecx; jg 0x40de0a; cmp ebx, [ebp-0x4]; jle 0x40df1e
          if (ebx > ecx || ebx > var_10.field_0xc) {
            const eax = (ebx - (ebx >> 31)) >> 1;                     // 0x40de0a..0x40de0f: mov eax, ebx; cdq; sub eax, edx; sar eax
            // 0x40de11..0x40de18: cmp eax, ecx; jg 0x40de29; cmp eax, [ebp-0x4]; jg 0x40de29
            if (!(eax > ecx) && !(eax > var_10.field_0xc)) {
              // 0x40de1a..0x40de24: push &[ebp-0x10]; push &[ebp-0x7c]; ecx = esi; call 0x40df43 (ret 8)
              this.renderMinimapTerrainHalfScale(var_7c, var_10);
            }
          } else {
            // 0x40df1e..0x40df28: push &[ebp-0x10]; push &[ebp-0x7c]; ecx = esi; call 0x40e378; jmp 0x40de29
            this.renderMinimapTerrain(var_7c, var_10);
          }
          // 0x40de29..0x40de32: push [ebp-0x58]; ecx = [esi+0x8]; push ecx; call [vt+0x80] (IDirectDrawSurface::Unlock)
          const s8b = this.minimapSurface;
          s8b.unlock(var_7c.field_0x24);
          this.isMinimapTerrainReady = 1;                                        // 0x40de38: mov dword [esi+0x8fc], 1
        }
      }
      // 0x40de42..0x40de5a: push 0x11; push &[ebp-0x10]; push [esi+0x8]; push [0x476bac]; push [0x476ba8];
      //                     push edi; call [vt+0x1c] (IDirectDrawSurface::BltFast)
      edi.bltFast(ro_i32(0x476ba8), ro_i32(0x476bac), this.minimapSurface, var_10, 0x11);
      var_10.field_0x0 = ro_i32(0x476ba8);                            // 0x40de5d..0x40de63
      var_10.field_0x4 = ro_i32(0x476bac);                            // 0x40de66..0x40de6c
      var_10.field_0x8 = ro_i32(0x476bb0);                            // 0x40de6f..0x40de75
      var_10.field_0xc = ro_i32(0x476bb4);                            // 0x40de78..0x40de7e
      var_7c.field_0x0 = 0x6c;                                        // 0x40de81: mov dword [ebp-0x7c], 0x6c
      var_7c.field_0x4 = 0;                                           // 0x40de88: mov dword [ebp-0x78], 0
      // 0x40de8f..0x40de9e: push 0; push 0x21; push &[ebp-0x7c]; push &[ebp-0x10]; push edi; call [vt+0x64] (Lock)
      if (edi.lock(var_10, var_7c, 0x21, 0) === 0) {     // 0x40dea1..0x40dea3: test eax, eax; jne 0x40df07
        // 0x40dea5..0x40deb2: ecx = [esi+0x8b4]; call 0x414cd0; mov ebx, eax; movsx ebx, bx
        ebx = i16(this.world.getMapWidth());
        // 0x40deb5..0x40dec1: ecx = [esi+0x8b4]; call 0x414cf0; cwde; add ebx, eax
        ebx = (ebx + i16(this.world.getMapHeight())) | 0;
        const ecx = (var_10.field_0x8 - var_10.field_0x0) | 0;        // 0x40dec3..0x40dec6: mov ecx, [ebp-0x8]; sub ecx, [ebp-0x10]
        // 0x40dec9..0x40ded5: cmp ecx, ebx; jl 0x40ded7; edx = [ebp-0x4] - [ebp-0xc]; cmp edx, ebx; jge 0x40df32
        if (ecx < ebx || ((var_10.field_0xc - var_10.field_0x4) | 0) < ebx) {
          const eax = (ebx - (ebx >> 31)) >> 1;                       // 0x40ded7..0x40dedc: mov eax, ebx; cdq; sub eax, edx; sar eax
          // 0x40dede..0x40deea: cmp eax, ecx; jg 0x40defb; ecx = [ebp-0x4] - [ebp-0xc]; cmp eax, ecx; jg 0x40defb
          if (!(eax > ecx) && !(eax > ((var_10.field_0xc - var_10.field_0x4) | 0))) {
            // 0x40deec..0x40def6: push &[ebp-0x10]; push &[ebp-0x7c]; ecx = esi; call 0x40e665
            this.plotMinimapObjectsHalfScale(var_7c, var_10);
          }
        } else {
          // 0x40df32..0x40df3c: push &[ebp-0x10]; push &[ebp-0x7c]; ecx = esi; call 0x40ebd0; jmp 0x40defb
          this.plotMinimapObjects(var_7c, var_10);
        }
        // 0x40defb..0x40df01: push [ebp-0x58]; push edi; call [vt+0x80] (Unlock)
        edi.unlock(var_7c.field_0x24);
      }
      // 0x40df07..0x40df12: mov eax, 1; sub eax, [0x476f50]; mov [0x476f50], eax
      const eax = (1 - G.data_476f50) | 0;
      G.data_476f50 = eax;
      return eax;                                                     // 0x40df17..0x40df1d
    }

    // Port of sub_40df43 — PseudoC-result/sub_40df43.c; ghidra fcn.0040df43.c; disasm 0x40df43
    // thiscall (this = CGameScreen, s0 = DDSURFACEDESC, s1 = RECT), ret 8 (0x40e30d).
    // Called from sub_40dd60 0x40de24. Draws the map cells (two cells per pixel, diamond layout) into s0.
    /** Draws map cells into the locked minimap surface at half scale (two cells per pixel). */
    renderMinimapTerrainHalfScale(surfaceDesc: any, rect: any): any {
      // 0x40df4c..0x40df5f: esi = this; [ebp-4] = &this->+0x8b4; call sub_414cd0; cwde; push eax
      const w = lo16s(this.world.getMapWidth());
      // 0x40df60..0x40df6c: call sub_414cf0; mov ecx, eax; movsx ecx, cx
      const h = lo16s(this.world.getMapHeight());
      const var_50 = (((w + h) | 0) / 2) | 0;               // 0x40df6f..0x40df77: pop eax; add; cdq; sub; sar; [ebp-0x50]
      const edi = (((rect.field_0x8 - var_50) | 0) / 2) | 0;  // 0x40df7a..0x40df88: (rc.right - [ebp-0x50]) / 2
      const var_54 = (((rect.field_0xc - var_50) | 0) / 2) | 0; // 0x40df8a..0x40df95: (rc.bottom - [ebp-0x50]) / 2
      let var_5c: any = 0;                                       // 0x40df98..0x40df9a: xor ecx, ecx; [ebp-0x5c] = 0
      if (!(var_50 > 0)) {                                  // 0x40df9d..0x40dfa0: cmp [ebp-0x50], 0; jle 0x40e307 (signed)
        return var_54;                                      // 0x40e307: eax = [ebp-0x54] (last value in eax)
      }
      const var_20 = (edi + edi) | 0;                       // 0x40dfa6..0x40dfaa: edx = edi + edi; [ebp-0x20]
      // 0x40dfad..0x40dfbc: [ebp-0x1c] = &s0->+0x10 (lPitch); [ebp-0x18] = &s0->+0x24 (lpSurface)
      // 0x40dfbf..0x40dfc2: [ebp-0x14] = &this->+0x8b4
      const var_10 = (var_50 / 2) | 0;                      // 0x40dfc5..0x40dfcd: [ebp-0x50] / 2 (cdq; sub; sar)
      // 0x40dfd0..0x40dffa: [ebp-0x44] = [ebp-0x34] = &this->+0x8b4; [ebp-0x40] = [ebp-0x30] = &this->+0x8f0;
      // [ebp-0x3c] = [ebp-0x2c] = &this->+0x8ea; [ebp-0x38] = [ebp-0x28] = &this->+0x8f2
      let var_c: any = ((var_5c & 0xffff) * 2) & 0xffff;         // 0x40dffd..0x40e003: mov cx, word [ebp-0x5c]; add ecx, ecx; word [ebp-0xc]
      let var_8: any = 0;                                        // 0x40e007: [ebp-0x8] = 0
      do {
        // 0x40e00e..0x40e022: [ebp-0x60] = ([ebp-0x5c] + [ebp-0x54]) * lPitch + [ebp-0x20] + lpSurface
        let var_60: any = (Math.imul((var_5c + var_54) | 0, surfaceDesc.field_0x10) + var_20) | 0;
        // 0x40e025..0x40e038: call sub_414cf0; cwde; cdq; sub; sar; cmp eax, [ebp-0x5c]; jle 0x40e17a (signed)
        if (((lo16s(this.world.getMapHeight()) / 2) | 0) > var_5c) {
          var_60 = (var_60 + (((var_10 - var_5c) | 0) * 2)) | 0; // 0x40e03e..0x40e046: add [ebp-0x60], ([ebp-0x10] - [ebp-0x5c]) * 2
          let var_4c: any = 0;                                   // 0x40e049: word [ebp-0x4c] = 0
          let var_4a: any = var_c;                               // 0x40e04f..0x40e053: word [ebp-0x4a] = word [ebp-0xc]
          let var_58: any = -1;                                  // 0x40e057..0x40e05c: [ebp-0x58] = 0xffffffff
          if (!(var_8 < -1)) {                              // 0x40e05f..0x40e062: cmp [ebp-0x8], eax(-1); jl 0x40e2ef (signed)
            do {
              let ebx: any;
              let edi_1: any;
              // 0x40e068..0x40e077: push dword [ebp-0x4c] (x | y<<16); ecx = this->+0x8b4; call sub_43bfb0; test; je 0x40e09d
              if (this.world.isCellInMapBounds(pack16(var_4c, var_4a)) !== 0) {
                // 0x40e079..0x40e081: push dword [ebp-0x4c]; call sub_43ab00
                // 0x40e086..0x40e08e: push eax; ecx = this->+0x8b4; call [vt+0x4] (CWorld object lookup)
                ebx = this.world.getObjectById(this.world.getCellObjectId(pack16(var_4c, var_4a)));
                edi_1 = ebx.getKind();               // 0x40e093..0x40e099: ecx = ebx; call [vt+0x0]; mov edi, eax
              } else {
                ebx = 0;                                    // 0x40e09d: xor ebx, ebx
                edi_1 = 2;                                  // 0x40e09f: mov edi, 2
              }
              const var_48 = (var_4c + 1) & 0xffff;         // 0x40e0a4..0x40e0aa: cx = word [ebp-0x4c]; inc cx; word [ebp-0x48]
              const var_46 = var_4a;                        // 0x40e0ae..0x40e0b2: word [ebp-0x46] = word [ebp-0x4a]
              // 0x40e0b6..0x40e0c5: push dword [ebp-0x48]; call sub_43bfb0; test; je 0x40e101
              if (this.world.isCellInMapBounds(pack16(var_48, var_46)) !== 0) {
                // 0x40e0c7..0x40e0df: push dword [ebp-0x48]; call sub_43ab00; push eax; call [vt+0x4]; mov esi, eax
                const esi = this.world.getObjectById(this.world.getCellObjectId(pack16(var_48, var_46)));
                if (!ebx) {                                 // 0x40e0e1..0x40e0e3: test ebx, ebx; jne 0x40e0e7
                  ebx = esi;                                // 0x40e0e5: mov ebx, esi
                }
                // 0x40e0e7..0x40e0f5: call [esi vt+0x0]; cmp eax, 2; je 0x40e101; cmp edi, 0xb; je 0x40e101
                if (esi.getKind() !== 2 && edi_1 !== 0xb) {
                  edi_1 = esi.getKind();             // 0x40e0f7..0x40e0fd: call [esi vt+0x0]; mov edi, eax
                  ebx = esi;                                // 0x40e0ff: mov ebx, esi
                }
              }
              if (ebx) {                                    // 0x40e101..0x40e103: test ebx, ebx; je 0x40e15a
                if (edi_1 === 2) {                          // 0x40e105..0x40e108: cmp edi, 2; je 0x40e310
                  // 0x40e310..0x40e32d: call [ebx vt+0xdc]; test; jne 0x40e333; [ebp-0x58] % 2 (cdq/xor/and/add); je 0x40e14e
                  if (ebx.isVisible() !== 0 || (var_58 % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, var_60, this.colorTable[5]); // 0x40e333..0x40e33c: word [[ebp-0x60]] = word [this+0x8f2]
                  } else {
                    wr16(surfaceDesc.field_0x24, var_60, G.data_4e4dc8); // 0x40e14e..0x40e157: word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                } else if (edi_1 === 0xb) {                 // 0x40e10e..0x40e111: cmp edi, 0xb; jne 0x40e121
                  wr16(surfaceDesc.field_0x24, var_60, this.colorTable[4]); // 0x40e113..0x40e11c: word [[ebp-0x60]] = word [this+0x8f0]
                } else {
                  // 0x40e121..0x40e13e: call [ebx vt+0xdc]; test; jne 0x40e140; [ebp-0x58] % 2; je 0x40e14e
                  if (ebx.isVisible() !== 0 || (var_58 % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, var_60, this.colorTable[1]); // 0x40e140..0x40e149: word [[ebp-0x60]] = word [this+0x8ea]
                  } else {
                    wr16(surfaceDesc.field_0x24, var_60, G.data_4e4dc8); // 0x40e14e..0x40e157: word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                }
              }
              var_4c = (var_4c + 1) & 0xffff;               // 0x40e15a: inc word [ebp-0x4c]
              var_4a = (var_4a - 1) & 0xffff;               // 0x40e15e: dec word [ebp-0x4a]
              var_60 = (var_60 + 2) | 0;                    // 0x40e162: add [ebp-0x60], 2
              var_58 = (var_58 + 1) | 0;                    // 0x40e166: inc [ebp-0x58]
              // 0x40e169..0x40e175: cmp [ebp-0x8], [ebp-0x58]; jl 0x40e2ef; jmp 0x40e068 (signed)
            } while (!(var_8 < var_58));
          }
        } else {
          // 0x40e17a..0x40e196: push [ebp-0x5c]; call sub_414cf0; cwde; /2; dec; pop; sub; add eax, eax; add [ebp-0x60], eax
          const ecx_1 = (((lo16s(this.world.getMapHeight()) / 2) | 0) - 1) | 0;
          var_60 = (var_60 + (((var_5c - ecx_1) | 0) * 2)) | 0;
          // 0x40e199..0x40e1b3: ax = word [ebp-0xc]; push eax; call sub_414cf0; ecx = eax + 0xffff; pop eax; sub eax, ecx;
          // word [ebp-0x4c] = ax (only the low 16 bits are kept)
          let var_4c: any = (var_c - ((this.world.getMapHeight() + 0xffff) | 0)) & 0xffff;
          // 0x40e1b7..0x40e1c6: call sub_414cd0; add eax, 0xffff; word [ebp-0x4a] = ax
          let var_4a: any = (this.world.getMapWidth() + 0xffff) & 0xffff;
          let var_58: any = 0;                                   // 0x40e1ca..0x40e1cc: xor eax, eax; [ebp-0x58] = 0
          const ecx_2 = (((var_50 - var_5c) | 0) * 2) | 0;  // 0x40e1cf..0x40e1d5: ecx = ([ebp-0x50] - [ebp-0x5c]) * 2
          if (ecx_2 > 0) {                                  // 0x40e1d7..0x40e1d9: cmp ecx, eax; jle 0x40e2ef (signed)
            const var_24 = ecx_2;                           // 0x40e1df: [ebp-0x24] = ecx
            do {
              let ebx: any;
              let edi_1: any;
              // 0x40e1e2..0x40e1f1: push dword [ebp-0x4c]; ecx = [[ebp-0x34]] (this->+0x8b4); call sub_43bfb0; je 0x40e217
              if (this.world.isCellInMapBounds(pack16(var_4c, var_4a)) !== 0) {
                // 0x40e1f3..0x40e208: push dword [ebp-0x4c]; call sub_43ab00; push eax; call [vt+0x4]; mov ebx, eax
                ebx = this.world.getObjectById(this.world.getCellObjectId(pack16(var_4c, var_4a)));
                edi_1 = ebx.getKind();               // 0x40e20d..0x40e213: call [ebx vt+0x0]; mov edi, eax
              } else {
                ebx = 0;                                    // 0x40e217: xor ebx, ebx
                edi_1 = 2;                                  // 0x40e219: mov edi, 2
              }
              const var_48 = (var_4c + 1) & 0xffff;         // 0x40e21e..0x40e224: word [ebp-0x48] = word [ebp-0x4c] + 1
              const var_46 = var_4a;                        // 0x40e228..0x40e22c: word [ebp-0x46] = word [ebp-0x4a]
              // 0x40e230..0x40e23f: push dword [ebp-0x48]; call sub_43bfb0; test; je 0x40e27b
              if (this.world.isCellInMapBounds(pack16(var_48, var_46)) !== 0) {
                // 0x40e241..0x40e259: push dword [ebp-0x48]; call sub_43ab00; push eax; call [vt+0x4]; mov esi, eax
                const esi = this.world.getObjectById(this.world.getCellObjectId(pack16(var_48, var_46)));
                if (!ebx) {                                 // 0x40e25b..0x40e25d: test ebx, ebx; jne 0x40e261
                  ebx = esi;                                // 0x40e25f: mov ebx, esi
                }
                // 0x40e261..0x40e26f: call [esi vt+0x0]; cmp eax, 2; je 0x40e27b; cmp edi, 0xb; je 0x40e27b
                if (esi.getKind() !== 2 && edi_1 !== 0xb) {
                  edi_1 = esi.getKind();             // 0x40e271..0x40e277: call [esi vt+0x0]; mov edi, eax
                  ebx = esi;                                // 0x40e279: mov ebx, esi
                }
              }
              if (ebx) {                                    // 0x40e27b..0x40e27d: test ebx, ebx; je 0x40e2d4
                if (edi_1 === 2) {                          // 0x40e27f..0x40e282: cmp edi, 2; je 0x40e344
                  // 0x40e344..0x40e361: call [ebx vt+0xdc]; test; jne 0x40e367; [ebp-0x58] % 2; je 0x40e2c8
                  if (ebx.isVisible() !== 0 || (var_58 % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, var_60, this.colorTable[5]); // 0x40e367..0x40e370: word [[ebp-0x60]] = word [this+0x8f2]
                  } else {
                    wr16(surfaceDesc.field_0x24, var_60, G.data_4e4dc8); // 0x40e2c8..0x40e2d1: word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                } else if (edi_1 === 0xb) {                 // 0x40e288..0x40e28b: cmp edi, 0xb; jne 0x40e29b
                  wr16(surfaceDesc.field_0x24, var_60, this.colorTable[4]); // 0x40e28d..0x40e296: word [[ebp-0x60]] = word [this+0x8f0]
                } else {
                  // 0x40e29b..0x40e2b8: call [ebx vt+0xdc]; test; jne 0x40e2ba; [ebp-0x58] % 2; je 0x40e2c8
                  if (ebx.isVisible() !== 0 || (var_58 % 2) !== 0) {
                    wr16(surfaceDesc.field_0x24, var_60, this.colorTable[1]); // 0x40e2ba..0x40e2c3: word [[ebp-0x60]] = word [this+0x8ea]
                  } else {
                    wr16(surfaceDesc.field_0x24, var_60, G.data_4e4dc8); // 0x40e2c8..0x40e2d1: word [[ebp-0x60]] = word [0x4e4dc8]
                  }
                }
              }
              var_4c = (var_4c + 1) & 0xffff;               // 0x40e2d4: inc word [ebp-0x4c]
              var_4a = (var_4a - 1) & 0xffff;               // 0x40e2d8: dec word [ebp-0x4a]
              var_60 = (var_60 + 2) | 0;                    // 0x40e2dc: add [ebp-0x60], 2
              var_58 = (var_58 + 1) | 0;                    // 0x40e2e0: inc [ebp-0x58]
            } while (var_24 > var_58);                      // 0x40e2e3..0x40e2e9: cmp [ebp-0x24], [ebp-0x58]; jg 0x40e1e2 (signed)
          }
        }
        var_c = (var_c + 2) & 0xffff;                       // 0x40e2ef: add word [ebp-0xc], 2
        var_8 = (var_8 + 2) | 0;                            // 0x40e2f4: add [ebp-0x8], 2
        var_5c = (var_5c + 1) | 0;                          // 0x40e2f8: inc [ebp-0x5c]
      } while (var_5c < var_50);                            // 0x40e2fb..0x40e301: cmp [ebp-0x5c], [ebp-0x50]; jl 0x40e00e (signed)
      return var_5c;                                        // 0x40e307: eax = [ebp-0x5c] (loaded at 0x40e2fb)
    }

    // Port of sub_40e378 — PseudoC-result/sub_40e378.c; ghidra fcn.0040e378.c; disasm 0x40e378
    // thiscall (this = CGameScreen, s0 = DDSURFACEDESC, s1 = RECT), ret 8 (0x40e615).
    // Called from sub_40dd60 0x40df28. Draws the map with one cell per two horizontal pixels (dword stores as two words).
    /** Draws map cells into the locked minimap surface at full scale (map fits the rect). */
    renderMinimapTerrain(surfaceDesc: any, rect: any): any {
      // 0x40e381..0x40e396: [ebp-0x50] = this; [ebp-0x4] = &this->+0x8b4; call sub_414cd0; cwde; push eax
      const w = lo16s(this.world.getMapWidth());
      // 0x40e398..0x40e3a4: call sub_414cf0; mov ecx, eax; movsx ecx, cx
      const h = lo16s(this.world.getMapHeight());
      const var_44 = (w + h) | 0;                           // 0x40e3a7..0x40e3aa: pop eax; add eax, ecx; [ebp-0x44]
      let ebx: any = (((rect.field_0x8 - var_44) | 0) / 2) | 0;    // 0x40e3ad..0x40e3bb: (rc.right - [ebp-0x44]) / 2; mov ebx, eax
      const var_48 = (((rect.field_0xc - var_44) | 0) / 2) | 0; // 0x40e3bd..0x40e3c8: (rc.bottom - [ebp-0x44]) / 2
      let var_4c: any = 0;                                       // 0x40e3cb..0x40e3cd: xor eax, eax; [ebp-0x4c] = 0
      if (!(var_44 > 0)) {                                  // 0x40e3d0..0x40e3d3: cmp [ebp-0x44], eax; jle 0x40e60f (signed)
        return 0;                                           // 0x40e60f: eax = 0 (xor eax, eax at 0x40e3cb)
      }
      const var_18 = (ebx + ebx) | 0;                       // 0x40e3d9..0x40e3dd: eax = ebx + ebx; [ebp-0x18]
      // 0x40e3e0..0x40e3f5: [ebp-0x14] = &s0->+0x10 (lPitch); [ebp-0x10] = &s0->+0x24 (lpSurface); [ebp-0xc] = &this->+0x8b4
      const var_8 = (var_44 / 2) | 0;                       // 0x40e3f8..0x40e400: [ebp-0x44] / 2 (cdq; sub; sar)
      // 0x40e403..0x40e427: [ebp-0x2c] = &this->+0x8b4; [ebp-0x28] = &this->+0x8f0; [ebp-0x24] = &this->+0x8ea;
      // [ebp-0x20] = &this->+0x8f2
      do {
        // 0x40e42a..0x40e43c: esi = ([ebp-0x4c] + [ebp-0x48]) * lPitch + [ebp-0x18] + lpSurface
        let esi: any = (Math.imul((var_4c + var_48) | 0, surfaceDesc.field_0x10) + var_18) | 0;
        // 0x40e43e..0x40e44c: ecx = [[ebp-0xc]]; call sub_414cf0; cwde; cmp eax, [ebp-0x4c]; jle 0x40e524 (signed)
        if (lo16s(this.world.getMapHeight()) > var_4c) {
          esi = (esi + (((var_8 - var_4c) | 0) * 2)) | 0;   // 0x40e452..0x40e45a: esi += ([ebp-0x8] - [ebp-0x4c]) * 2
          let var_40: any = 0;                                   // 0x40e45c: word [ebp-0x40] = 0
          let var_3e: any = var_4c & 0xffff;                     // 0x40e462..0x40e466: cx = word [ebp-0x4c]; word [ebp-0x3e] = cx
          let edi: any = 0;                                      // 0x40e46a: xor edi, edi
          // 0x40e46c..0x40e499: [ebp-0x3c] = &this->+0x8b4; [ebp-0x38] = &this->+0x8f0; [ebp-0x34] = &this->+0x8ea;
          // [ebp-0x30] = &this->+0x8f2
          do {
            // 0x40e49c..0x40e4b1: push dword [ebp-0x40] (x | y<<16); ecx = this->+0x8b4; call sub_43ab00;
            // push eax; call [vt+0x4] (CWorld object lookup); mov ebx, eax
            ebx = this.world.getObjectById(this.world.getCellObjectId(pack16(var_40, var_3e)));
            const eax = ebx.getKind();               // 0x40e4b6..0x40e4ba: ecx = ebx; call [vt+0x0]
            if (eax === 2) {                                // 0x40e4bc..0x40e4bf: cmp eax, 2; je 0x40e618
              wr16(surfaceDesc.field_0x24, esi, this.colorTable[5]); // 0x40e618..0x40e61e: word [esi] = word [this+0x8f2]
              // 0x40e621..0x40e62d: call [ebx vt+0xdc]; test eax, eax; je 0x40e4ff
              if (ebx.isVisible() !== 0) {
                wr16(surfaceDesc.field_0x24, (esi + 2) | 0, this.colorTable[5]); // 0x40e633..0x40e639: word [esi+2] = word [this+0x8f2]
              } else {
                wr16(surfaceDesc.field_0x24, (esi + 2) | 0, G.data_4e4dc8); // 0x40e4ff..0x40e506: word [esi+2] = word [0x4e4dc8]
              }
            } else if (eax === 0xb) {                       // 0x40e4c5..0x40e4c8: cmp eax, 0xb; jne 0x40e4dc
              wr16(surfaceDesc.field_0x24, esi, this.colorTable[4]); // 0x40e4ca..0x40e4d0: word [esi] = word [this+0x8f0]
              wr16(surfaceDesc.field_0x24, (esi + 2) | 0, this.colorTable[4]); // 0x40e4d3..0x40e4d6: word [esi+2] = word [this+0x8f0]
            } else {
              wr16(surfaceDesc.field_0x24, esi, this.colorTable[1]); // 0x40e4dc..0x40e4e2: word [esi] = word [this+0x8ea]
              // 0x40e4e5..0x40e4f1: call [ebx vt+0xdc]; test eax, eax; je 0x40e4ff
              if (ebx.isVisible() !== 0) {
                wr16(surfaceDesc.field_0x24, (esi + 2) | 0, this.colorTable[1]); // 0x40e4f3..0x40e4f9: word [esi+2] = word [this+0x8ea]
              } else {
                wr16(surfaceDesc.field_0x24, (esi + 2) | 0, G.data_4e4dc8); // 0x40e4ff..0x40e506: word [esi+2] = word [0x4e4dc8]
              }
            }
            var_40 = (var_40 + 1) & 0xffff;                 // 0x40e50a: inc word [ebp-0x40]
            var_3e = (var_3e - 1) & 0xffff;                 // 0x40e50e: dec word [ebp-0x3e]
            esi = (esi + 4) | 0;                            // 0x40e512: add esi, 4
            edi = (edi + 1) | 0;                            // 0x40e515: inc edi
          } while (!(edi > var_4c));                        // 0x40e516..0x40e51f: cmp edi, [ebp-0x4c]; jg 0x40e600; jmp 0x40e49c (signed)
        } else {
          // 0x40e524..0x40e53b: push [ebp-0x4c]; edx = [ebp-0xc]; call sub_414cf0; cwde; add eax, -2; pop ecx;
          // sub ecx, eax; add ecx, ecx; add esi, ecx
          const eax_1 = (lo16s(this.world.getMapHeight()) + -2) | 0;
          esi = (esi + (((var_4c - eax_1) | 0) * 2)) | 0;
          // 0x40e53d..0x40e551: cx = word [ebp-0x4c]; push ecx; call sub_414cf0; add eax, 0xffff; pop ecx; sub ecx, eax;
          // word [ebp-0x40] = cx (only the low 16 bits are kept)
          let var_40: any = (var_4c - ((this.world.getMapHeight() + 0xffff) | 0)) & 0xffff;
          // 0x40e555..0x40e561: call sub_414cd0; add eax, 0xffff; word [ebp-0x3e] = ax
          let var_3e: any = (this.world.getMapWidth() + 0xffff) & 0xffff;
          let edi: any = 0;                                      // 0x40e565: xor edi, edi
          const ecx_1 = (var_44 - ((var_4c + 1) | 0)) | 0;  // 0x40e567..0x40e56e: ecx = [ebp-0x44] - ([ebp-0x4c] + 1)
          if (ecx_1 > edi) {                                // 0x40e570..0x40e572: cmp ecx, edi; jle 0x40e600 (signed)
            const var_1c = ecx_1;                           // 0x40e578: [ebp-0x1c] = ecx
            do {
              // 0x40e57b..0x40e590: push dword [ebp-0x40]; ecx = [[ebp-0x2c]] (this->+0x8b4); call sub_43ab00;
              // push eax; call [vt+0x4]; mov ebx, eax
              ebx = this.world.getObjectById(this.world.getCellObjectId(pack16(var_40, var_3e)));
              const eax = ebx.getKind();             // 0x40e595..0x40e599: ecx = ebx; call [vt+0x0]
              if (eax === 2) {                              // 0x40e59b..0x40e59e: cmp eax, 2; je 0x40e642
                wr16(surfaceDesc.field_0x24, esi, this.colorTable[5]); // 0x40e642..0x40e648: word [esi] = word [this+0x8f2]
                // 0x40e64b..0x40e657: call [ebx vt+0xdc]; test eax, eax; je 0x40e5de
                if (ebx.isVisible() !== 0) {
                  wr16(surfaceDesc.field_0x24, (esi + 2) | 0, this.colorTable[5]); // 0x40e659..0x40e65f: word [esi+2] = word [this+0x8f2]
                } else {
                  wr16(surfaceDesc.field_0x24, (esi + 2) | 0, G.data_4e4dc8); // 0x40e5de..0x40e5e5: word [esi+2] = word [0x4e4dc8]
                }
              } else if (eax === 0xb) {                     // 0x40e5a4..0x40e5a7: cmp eax, 0xb; jne 0x40e5bb
                wr16(surfaceDesc.field_0x24, esi, this.colorTable[4]); // 0x40e5a9..0x40e5af: word [esi] = word [this+0x8f0]
                wr16(surfaceDesc.field_0x24, (esi + 2) | 0, this.colorTable[4]); // 0x40e5b2..0x40e5b5: word [esi+2] = word [this+0x8f0]
              } else {
                wr16(surfaceDesc.field_0x24, esi, this.colorTable[1]); // 0x40e5bb..0x40e5c1: word [esi] = word [this+0x8ea]
                // 0x40e5c4..0x40e5d0: call [ebx vt+0xdc]; test eax, eax; je 0x40e5de
                if (ebx.isVisible() !== 0) {
                  wr16(surfaceDesc.field_0x24, (esi + 2) | 0, this.colorTable[1]); // 0x40e5d2..0x40e5d8: word [esi+2] = word [this+0x8ea]
                } else {
                  wr16(surfaceDesc.field_0x24, (esi + 2) | 0, G.data_4e4dc8); // 0x40e5de..0x40e5e5: word [esi+2] = word [0x4e4dc8]
                }
              }
              var_40 = (var_40 + 1) & 0xffff;               // 0x40e5e9: inc word [ebp-0x40]
              var_3e = (var_3e - 1) & 0xffff;               // 0x40e5ed: dec word [ebp-0x3e]
              esi = (esi + 4) | 0;                          // 0x40e5f1: add esi, 4
              edi = (edi + 1) | 0;                          // 0x40e5f4: inc edi
            } while (var_1c > edi);                         // 0x40e5f5..0x40e5fa: cmp [ebp-0x1c], edi; jg 0x40e57b (signed)
          }
        }
        var_4c = (var_4c + 1) | 0;                          // 0x40e600: inc [ebp-0x4c]
      } while (var_4c < var_44);                            // 0x40e603..0x40e609: cmp [ebp-0x4c], [ebp-0x44]; jl 0x40e42a (signed)
      return var_4c;                                        // 0x40e60f: eax = [ebp-0x4c] (loaded at 0x40e603)
    }

    // Port of sub_40e665 — PseudoC-result/sub_40e665.c; ghidra fcn.0040e665.c; disasm 0x40e665
    // thiscall (this = CGameScreen, s0 = DDSURFACEDESC, s1 = RECT), ret 8 (0x40e7f3).
    // Called from sub_40dd60 0x40def6. Plots the objects of CWorld lists 0 and 1 as pixels, then turns s1
    // into the viewport rectangle (scroll / divisors 0x476b08, 0x476b0c) and draws its outline with colour 0x4e4dca.
    /** Plots world list 0/1 objects at half scale and draws the viewport frame into the minimap. */
    plotMinimapObjectsHalfScale(surfaceDesc: any, rect: any): any {
      // 0x40e671..0x40e686: [ebp-0x80] = this; [ebp-0xc] = &this->+0x8b4; call sub_414cd0; cwde; push eax
      const w = lo16s(this.world.getMapWidth());
      // 0x40e688..0x40e694: call sub_414cf0; mov ecx, eax; movsx ecx, cx
      const h = lo16s(this.world.getMapHeight());
      const var_74 = (((w + h) | 0) / 2) | 0;               // 0x40e697..0x40e69f: pop eax; add; cdq; sub; sar; [ebp-0x74]
      // 0x40e6a2..0x40e6b2: [ebp-0x7c] = (rc.right - rc.left - [ebp-0x74]) / 2
      const var_7c = (((((rect.field_0x8 - rect.field_0x0) | 0) - var_74) | 0) / 2) | 0;
      // 0x40e6b5..0x40e6c3: [ebp-0x78] = (rc.bottom - rc.top - [ebp-0x74]) / 2
      const var_78 = (((((rect.field_0xc - rect.field_0x4) | 0) - var_74) | 0) / 2) | 0;
      // 0x40e6c6..0x40e6d1: push 0; push 4; push 0; ecx = this->+0x8b4; call sub_43aef0 (ret 4: pops only the last push)
      let var_6c: any = this.world.getCategoryList(0);
      // 0x40e6d6..0x40e6df: mov ecx, eax; [ebp-0x6c] = ecx; call [vt+0x0] — consumes the slots pushed at 0x40e6c6/0x40e6c8
      // (stack-sharing, _abi.md §8 "unproven" entry 0x40e704); mov esi, eax
      let esi: any = var_6c.seek(4, 0);
      if (esi !== 0) {                                      // 0x40e6e1..0x40e6e3: test esi, esi; jne 0x40e7f6
        const var_68 = (var_7c + var_7c) | 0;               // 0x40e7f6..0x40e7fb: [ebp-0x68] = [ebp-0x7c] * 2
        // 0x40e7fe..0x40e80d: [ebp-0x64] = &s0->+0x10 (lPitch); [ebp-0x60] = &s0->+0x24 (lpSurface)
        const var_5c = (var_74 / 2) | 0;                    // 0x40e810..0x40e818: [ebp-0x74] / 2 (cdq; sub; sar)
        // 0x40e81b..0x40e84f: [ebp-0x58] = &this->+0x8f0; [ebp-0x54] = &this->+0x8f8; [ebp-0x50] = &this->+0x8ec;
        // [ebp-0x4c] = &this->+0x8f6; [ebp-0x48] = &this->+0x8ee
        do {
          const var_70 = esi.getPosition();             // 0x40e852..0x40e859: call [esi vt+0x60]; [ebp-0x70] = eax (x | y<<16)
          let edi: any = (hi16s(var_70) / 2) | 0;                // 0x40e85c..0x40e865: movsx eax, word [ebp-0x6e]; cdq; sub; sar; mov edi, eax
          let eax: any = (lo16s(var_70) / 2) | 0;                // 0x40e867..0x40e86e: movsx eax, word [ebp-0x70]; cdq; sub; sar
          const var_8 = edi;                                // 0x40e870: [ebp-0x8] = edi
          edi = (((edi + eax) | 0) + var_78) | 0;           // 0x40e873..0x40e875: edi += eax; edi += [ebp-0x78]
          edi = (Math.imul(edi, surfaceDesc.field_0x10) + var_68) | 0; // 0x40e878..0x40e87e: imul edi, lPitch; add edi, [ebp-0x68]
          // 0x40e881..0x40e884: add edi, lpSurface (kept as the byte offset into s0.field_0x24)
          const ecx = (var_5c - var_8) | 0;                 // 0x40e886..0x40e88c: ecx = [ebp-0x5c] - [ebp-0x8]
          eax = (((eax + ecx) | 0) * 2) | 0;                // 0x40e88e..0x40e890: add eax, ecx; add eax, eax
          edi = (edi + eax) | 0;                            // 0x40e892: add edi, eax
          const ebx = esi.getRelation();                // 0x40e894..0x40e89e: call [esi vt+0xe4]; mov ebx, eax
          let dx: any;
          let store: any = 1;
          if ((ebx >>> 0) > 4) {                            // 0x40e8a0..0x40e8a3: cmp ebx, 4; ja 0x40e916 (unsigned)
            store = 0;
          } else {
            // 0x40e8a5: jmp [4*ebx + 0x476f54] — jump table (reko Capone_CRT_XIA_0000.asm 0x476f54):
            // [0] = 0x40eb03, [1] = 0x40e8ac, [2] = 0x40e8cf, [3] = 0x40e8f2, [4] = 0x40eb03
            switch (ebx) {
              case 1:                                       // 0x40e8ac
                // 0x40e8ac..0x40e8c1: cmp [0x476f50], 0; je 0x40e8c7; call [esi vt+0xd4]; test; jne 0x40eb1a
                if (G.data_476f50 !== 0 && esi.shouldFlashOnMinimap() !== 0) {
                  dx = this.colorTable[7];                 // 0x40eb1a..0x40eb1d: dx = word [this+0x8f6]
                } else {
                  dx = this.colorTable[2];                 // 0x40e8c7..0x40e8ca: dx = word [this+0x8ec]
                }
                break;
              case 2:                                       // 0x40e8cf
                // 0x40e8cf..0x40e8e4: cmp [0x476f50], 0; je 0x40e8ea; call [esi vt+0xd4]; test; jne 0x40eb1a
                if (G.data_476f50 !== 0 && esi.shouldFlashOnMinimap() !== 0) {
                  dx = this.colorTable[7];                 // 0x40eb1a..0x40eb1d: dx = word [this+0x8f6]
                } else {
                  dx = this.colorTable[8];                 // 0x40e8ea..0x40e8ed: dx = word [this+0x8f8]
                }
                break;
              case 3:                                       // 0x40e8f2
                // 0x40e8f2..0x40e907: cmp [0x476f50], 0; je 0x40e90d; call [esi vt+0xd4]; test; jne 0x40eb1a
                if (G.data_476f50 !== 0 && esi.shouldFlashOnMinimap() !== 0) {
                  dx = this.colorTable[7];                 // 0x40eb1a..0x40eb1d: dx = word [this+0x8f6]
                } else {
                  dx = this.colorTable[4];                 // 0x40e90d..0x40e910: dx = word [this+0x8f0]
                }
                break;
              default:                                      // cases 0 and 4: 0x40eb03
                // 0x40eb03..0x40eb18: cmp [0x476f50], 0; je 0x40eb25; call [esi vt+0xd4]; test; je 0x40eb25
                if (G.data_476f50 !== 0 && esi.shouldFlashOnMinimap() !== 0) {
                  dx = this.colorTable[7];                 // 0x40eb1a..0x40eb1d: dx = word [this+0x8f6]
                } else {
                  dx = this.colorTable[3];                 // 0x40eb25..0x40eb28: dx = word [this+0x8ee]
                }
                break;
            }
          }
          if (store) {
            wr16(surfaceDesc.field_0x24, edi, dx);                   // 0x40e913: word [edi] = dx
          }
          // 0x40e916..0x40e91f: push 0; push 5; ecx = [ebp-0x6c]; call [vt+0x0]; mov esi, eax
          esi = var_6c.seek(5, 0);
        } while (esi !== 0);                                // 0x40e923..0x40e925: test esi, esi; jne 0x40e852
      }
      // 0x40e6e9..0x40e6f8: push 0; push 4; push 1; ecx = this->+0x8b4; call sub_43aef0 (ret 4)
      var_6c = this.world.getCategoryList(1);
      // 0x40e6fd..0x40e706: mov ecx, eax; [ebp-0x6c] = ecx; call [vt+0x0] — consumes the slots pushed at 0x40e6e9/0x40e6eb
      // (stack-sharing, _abi.md §8 "unproven" entry 0x40e704); mov ebx, eax
      let ebx: any = var_6c.seek(4, 0);
      if (ebx !== 0) {                                      // 0x40e708..0x40e70a: test ebx, ebx; jne 0x40e930
        const var_44 = (var_7c + var_7c) | 0;               // 0x40e930..0x40e935: [ebp-0x44] = [ebp-0x7c] * 2
        // 0x40e938..0x40e947: [ebp-0x40] = &s0->+0x10 (lPitch); [ebp-0x3c] = &s0->+0x24 (lpSurface)
        const var_38 = (var_74 / 2) | 0;                    // 0x40e94a..0x40e952: [ebp-0x74] / 2 (cdq; sub; sar)
        // 0x40e955..0x40e95e: esi = &this->+0x8b4
        // 0x40e95e..0x40e9a3: [ebp-0x34] = &this->+0x8f8; [ebp-0x30] = &this->+0x8ec; [ebp-0x2c] = &this->+0x8f4;
        // [ebp-0x28] = &this->+0x8fa; [ebp-0x24] = &this->+0x8ee; [ebp-0x20] = &this->+0x8f6
        do {
          const var_70 = ebx.getPosition();             // 0x40e9a6..0x40e9ad: call [ebx vt+0x60]; [ebp-0x70] = eax (x | y<<16)
          let edi: any = (hi16s(var_70) / 2) | 0;                // 0x40e9b0..0x40e9b9: movsx eax, word [ebp-0x6e]; cdq; sub; sar; mov edi, eax
          let eax: any = (lo16s(var_70) / 2) | 0;                // 0x40e9bb..0x40e9c2: movsx eax, word [ebp-0x70]; cdq; sub; sar
          const var_4 = edi;                                // 0x40e9c4: [ebp-0x4] = edi
          edi = (((edi + eax) | 0) + var_78) | 0;           // 0x40e9c7..0x40e9c9: edi += eax; edi += [ebp-0x78]
          edi = (Math.imul(edi, surfaceDesc.field_0x10) + var_44) | 0; // 0x40e9cc..0x40e9d2: imul edi, lPitch; add edi, [ebp-0x44]
          // 0x40e9d5..0x40e9d8: add edi, lpSurface (kept as the byte offset into s0.field_0x24)
          const ecx = (var_38 - var_4) | 0;                 // 0x40e9da..0x40e9e0: ecx = [ebp-0x38] - [ebp-0x4]
          eax = (((eax + ecx) | 0) * 2) | 0;                // 0x40e9e2..0x40e9e4: add eax, ecx; add eax, eax
          edi = (edi + eax) | 0;                            // 0x40e9e6: add edi, eax
          let dx: any;
          let store: any = 1;
          // Labels of the colour selection: 'a28' = 0x40ea28, 'a20' = 0x40ea20, 'bbf' = 0x40ebbf.
          let lbl: any;
          if (ebx.isVisible() !== 0) {                // 0x40e9e8..0x40e9f4: call [ebx vt+0xdc]; test; jne 0x40eb30
            // 0x40eb30..0x40eb44: call [ebx vt+0x78]; push eax; ecx = [esi] (this->+0x8b4); call sub_43c184;
            // mov ecx, eax; pop eax; cmp eax, ecx; je 0x40ea28
            const eax_78 = ebx.getOwner();
            if (eax_78 === this.world.getLocalPlayer()) {
              lbl = 'a28';
            } else if (ebx.getOwner() === 0) {       // 0x40eb4a..0x40eb53: call [ebx vt+0x78]; test eax, eax; je 0x40eba0
              // 0x40eba0..0x40ebb9: cmp [0x476f50], 0; je 0x40ea20; call [ebx vt+0xd4]; test; je 0x40ea20
              if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                lbl = 'bbf';
              } else {
                lbl = 'a20';
              }
            } else {
              // 0x40eb55..0x40eb6a: cmp [0x476f50], 0; je 0x40eb6c; call [ebx vt+0xd4]; test; jne 0x40ebbf
              if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                lbl = 'bbf';
              } else {
                // 0x40eb6c..0x40eb73: call [ebx vt+0x78]; push eax
                const eax_6c = ebx.getOwner();
                // 0x40eb74..0x40eb7f: ecx = [esi] (this->+0x8b4); call sub_43c184 (local player, no stack params);
                // mov ecx, eax; call [vt+0xe0] — consumes the slot pushed at 0x40eb73 (stack-sharing, _abi.md §8
                // "unproven" entry 0x40eb7f; player slot +0xe0 = sub_4311c3(ecx, s0))
                const player = this.world.getLocalPlayer();
                if (player.getRelation(eax_6c) === 2) { // 0x40eb85..0x40eb88: cmp eax, 2; jne 0x40eb95
                  dx = this.colorTable[8];                 // 0x40eb8a..0x40eb8d: dx = word [this+0x8f8]
                } else {
                  dx = this.colorTable[2];                 // 0x40eb95..0x40eb98: dx = word [this+0x8ec]
                }
                lbl = 'store';
              }
            }
          } else if (ebx.getKind() !== 0xc) {        // 0x40e9fa..0x40ea03: call [ebx vt+0x0]; cmp eax, 0xc; jne 0x40ea63
            store = 0;
            lbl = 'none';
          } else {
            // 0x40ea05..0x40ea1a: cmp [0x476f50], 0; je 0x40ea20; call [ebx vt+0xd4]; test; jne 0x40ebbf
            if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
              lbl = 'bbf';
            } else {
              lbl = 'a20';
            }
          }
          if (lbl === 'a28') {
            // 0x40ea28..0x40ea3d: cmp [0x476f50], 0; je 0x40ea43; call [ebx vt+0xd4]; test; jne 0x40ebbf
            if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
              lbl = 'bbf';
            } else {
              // 0x40ea43..0x40ea50: call [ebx vt+0x18c]; cmp eax, 7; jne 0x40ea5a
              if (ebx.getUnitType() === 7) {
                dx = this.colorTable[9];                   // 0x40ea52..0x40ea55: dx = word [this+0x8fa]
              } else {
                dx = this.colorTable[3];                   // 0x40ea5a..0x40ea5d: dx = word [this+0x8ee]
              }
              lbl = 'store';
            }
          }
          if (lbl === 'a20') {
            dx = this.colorTable[6];                       // 0x40ea20..0x40ea23: dx = word [this+0x8f4]
          } else if (lbl === 'bbf') {
            dx = this.colorTable[7];                       // 0x40ebbf..0x40ebc2: dx = word [this+0x8f6]
          }
          if (store) {
            wr16(surfaceDesc.field_0x24, edi, dx);                   // 0x40ea60: word [edi] = dx
          }
          // 0x40ea63..0x40ea6e: push 0; push 5; ecx = [ebp-0x6c]; call [vt+0x0]; mov ebx, eax
          ebx = var_6c.seek(5, 0);
        } while (ebx !== 0);                                // 0x40ea70..0x40ea72: test ebx, ebx; jne 0x40e9a6
      }
      // 0x40e710..0x40e726: rc.left = this->+0x8ac / [0x476b08] (idiv, signed) + [ebp-0x7c]
      rect.field_0x0 = (idiv32(this.scrollX, ro_i32(0x476b08), 0x40e71a) + var_7c) | 0;
      // 0x40e728..0x40e73e: rc.top = this->+0x8b0 / [0x476b0c] (idiv) + [ebp-0x78]; ecx = &rc.top
      rect.field_0x4 = (idiv32(this.scrollY, ro_i32(0x476b0c), 0x40e732) + var_78) | 0;
      // 0x40e740..0x40e755: rc.right = this->+0x908 / [0x476b08] (idiv) + rc.left
      rect.field_0x8 = (idiv32(this.mapViewWidth, ro_i32(0x476b08), 0x40e74a) + rect.field_0x0) | 0;
      // 0x40e758..0x40e76d: rc.bottom = this->+0x90c / [0x476b0c] (idiv) + rc.top
      rect.field_0xc = (idiv32(this.mapViewHeight, ro_i32(0x476b0c), 0x40e762) + rect.field_0x4) | 0;
      if (rect.field_0x4 < 0) {                               // 0x40e770..0x40e774: xor eax, eax; cmp [ecx], eax; jns 0x40e778
        rect.field_0x4 = 0;                                   // 0x40e776: mov [ecx], eax
      }
      // 0x40e778..0x40e78a: edi = rc.top * lPitch + 2 * rc.left + lpSurface (lea edi, [edx + 2*ebx])
      let edi: any = (Math.imul(rect.field_0x4, surfaceDesc.field_0x10) + ((rect.field_0x0 * 2) | 0)) | 0;
      let edx: any = (rect.field_0x8 + 2) | 0;                     // 0x40e78d..0x40e790: edx = rc.right + 2
      let esi_1: any = rect.field_0x0;                             // 0x40e793: mov esi, ebx (rc.left)
      if (edx > esi_1) {                                    // 0x40e795..0x40e797: cmp edx, esi; jg 0x40ea7d (signed)
        // 0x40ea7d..0x40ea7f: eax = &rc.right
        do {
          wr16(surfaceDesc.field_0x24, edi, G.data_4e4dca);          // 0x40ea82..0x40ea89: word [edi] = word [0x4e4dca]
          edi = (edi + 2) | 0;                              // 0x40ea8c..0x40ea91: ecx = 2; add edi, ecx
          esi_1 = (esi_1 + 1) | 0;                          // 0x40ea93: inc esi
          edx = (rect.field_0x8 + 2) | 0;                     // 0x40ea94..0x40ea96: edx = [eax] + 2
        } while (edx > esi_1);                              // 0x40ea98..0x40ea9a: cmp edx, esi; jg 0x40ea82 (signed)
        // 0x40ea9c: jmp 0x40e79d
      }
      esi_1 = (rect.field_0x4 + 1) | 0;                       // 0x40e79d..0x40e7a3: esi = rc.top + 1
      if (esi_1 < rect.field_0xc) {                           // 0x40e7a4..0x40e7a7: cmp esi, rc.bottom; jl 0x40eaa1 (signed)
        // 0x40eaa1..0x40eabf: [ebp-0x1c] = &s0->+0x10; [ebp-0x18] = &s0->+0x24; [ebp-0x14] = &rc.right; [ebp-0x10] = &rc.bottom
        do {
          // 0x40eac2..0x40eade: cx = word [0x4e4dca]; edi = lPitch * esi + 2 * rc.left + lpSurface; word [edi] = cx
          edi = (Math.imul(surfaceDesc.field_0x10, esi_1) + ((rect.field_0x0 * 2) | 0)) | 0;
          wr16(surfaceDesc.field_0x24, edi, G.data_4e4dca);
          // 0x40eae1..0x40eaef: cx = word [0x4e4dca]; edx = rc.right - rc.left; word [edi + 2*edx + 2] = cx
          wr16(surfaceDesc.field_0x24, (((edi + ((((rect.field_0x8 - rect.field_0x0) | 0) * 2) | 0)) | 0) + 2) | 0, G.data_4e4dca);
          esi_1 = (esi_1 + 1) | 0;                          // 0x40eaf4: inc esi
        } while (rect.field_0xc > esi_1);                     // 0x40eaf5..0x40eafc: ecx = rc.bottom; cmp ecx, esi; jg 0x40eac2 (signed)
        // 0x40eafe: jmp 0x40e7ad
      }
      // 0x40e7ad..0x40e7bf: edi = rc.bottom * lPitch + 2 * rc.left + lpSurface
      edi = (Math.imul(rect.field_0xc, surfaceDesc.field_0x10) + ((rect.field_0x0 * 2) | 0)) | 0;
      edx = (rect.field_0x8 + 2) | 0;                         // 0x40e7c2..0x40e7c5: edx = rc.right + 2
      esi_1 = rect.field_0x0;                                 // 0x40e7c8: mov esi, ebx (rc.left)
      if (!(edx > esi_1)) {                                 // 0x40e7ca..0x40e7cc: cmp edx, esi; jle 0x40e7ed (signed)
        return surfaceDesc;                                          // 0x40e7ed: eax = s0 (mov eax, [ebp+8] at 0x40e7b3); the caller ignores it
      }
      do {
        wr16(surfaceDesc.field_0x24, edi, G.data_4e4dca);            // 0x40e7d3..0x40e7da: word [edi] = word [0x4e4dca]
        edi = (edi + 2) | 0;                                // 0x40e7dd..0x40e7e2: ecx = 2; add edi, ecx
        esi_1 = (esi_1 + 1) | 0;                            // 0x40e7e4: inc esi
        edx = (rect.field_0x8 + 2) | 0;                       // 0x40e7e5..0x40e7e7: edx = [eax] + 2
      } while (edx > esi_1);                                // 0x40e7e9..0x40e7eb: cmp edx, esi; jg 0x40e7d3 (signed)
      return fieldPtr(rect, 0x8);                             // 0x40e7ed: eax = &rc.right (0x40e7ce..0x40e7d0); the caller ignores it
    }

    // Port of sub_40ebd0 — PseudoC-result/sub_40ebd0.c; ghidra fcn.0040ebd0.c; disasm 0x40ebd0
    // thiscall (this, s0 = DDSURFACEDESC* of the locked minimap surface, s1 = RECT*), ret 8 (0x40ed5f).
    // Plots two pixels per object of list 0 and list 1 of the world into the locked surface, then computes the
    // viewport rectangle into *s1 and draws its frame with colour data_4e4dca.
    /** Plots world list 0/1 objects at full scale and draws the viewport frame into the minimap. */
    plotMinimapObjects(surfaceDesc: any, rect: any): any {
        // 0x40ebdf..0x40ebec: var_c = &this->+0x8b4; ecx = [var_c]; call sub_414cd0; 0x40ebf1: cwde
        const t0 = lo16s(this.world.getMapWidth());
        // 0x40ebf3..0x40ebff: ecx = [var_c]; call sub_414cf0; movsx ecx, cx
        const t1 = lo16s(this.world.getMapHeight());
        const var_74 = (t0 + t1) | 0;                           // 0x40ec02..0x40ec05: pop eax; add eax, ecx; mov [ebp-0x74], eax
        // 0x40ec08..0x40ec18: eax = s1->right - s1->left - var_74; cdq; sub eax, edx; sar eax (signed /2)
        const var_7c = (((rect.field_0x8 - rect.field_0x0 - var_74) | 0) / 2) | 0;
        // 0x40ec1b..0x40ec29: eax = s1->bottom - s1->top - var_74; cdq; sub eax, edx; sar eax
        const var_78 = (((rect.field_0xc - rect.field_0x4 - var_74) | 0) / 2) | 0;
        // 0x40ec2c..0x40ec37: push 0; push 4; push 0; ecx = [var_c]; call sub_43aef0 (ret 4: pops only the 0).
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [eax] (§7a stack-sharing).
        let var_6c: any = this.world.getCategoryList(0);         // 0x40ec3c..0x40ec3e: mov ecx, eax; mov [ebp-0x6c], ecx
        let edi: any = var_6c.seek(4, 0);             // 0x40ec41..0x40ec45: call [eax]; mov edi, eax
        if (edi !== 0) {                                        // 0x40ec47..0x40ec49: test edi, edi; jne 0x40ed62
            // 0x40ed62..0x40edbb: loop invariants
            const var_68 = (var_7c + var_7c) | 0;               // 0x40ed62..0x40ed67: add eax, eax
            // var_64 = &s0->lPitch (+0x10), var_60 = &s0->lpSurface (+0x24): re-read below at each use
            const var_5c = ((var_74 | 0) / 2) | 0;              // 0x40ed7c..0x40ed84: cdq; sub eax, edx; sar eax
            // var_58 = &this->+0x8f0, var_54 = +0x8f8, var_50 = +0x8ec, var_4c = +0x8f6, var_48 = +0x8ee
            do {
                // 0x40edbe..0x40edc5: ecx = edi; call [vt+0x60]; mov [ebp-0x70], eax (two words: x at -0x70, y at -0x6e)
                const var_70 = edi.getPosition();
                const var_8 = lo16s(var_70);                    // 0x40edc8..0x40edcc: movsx esi, word [ebp-0x70]; mov [ebp-0x8], esi
                const ecx = hi16s(var_70);                      // 0x40edd2: movsx ecx, word [ebp-0x6e]
                // 0x40edcf..0x40ede4: esi = (var_8 + var_78 + ecx) * [var_64] + var_68 + [var_60]
                // 0x40ede6..0x40edf2: edx = (var_5c - ecx + var_8) * 2; esi += edx
                const esi = (Math.imul((var_8 + var_78 + ecx) | 0, surfaceDesc.field_0x10) + var_68
                    + (((var_5c - ecx + var_8) | 0) * 2)) | 0;  // byte offset into lpSurface
                // 0x40edf4..0x40edfe: ecx = edi; call [vt+0xe4]; mov ebx, eax
                const ebx = edi.getRelation();
                if (!((ebx >>> 0) > 4)) {                       // 0x40ee00..0x40ee03: cmp ebx, 4; ja 0x40ee7a (unsigned)
                    let dx: any;
                    // 0x40ee05: jmp [4*ebx + 0x476f68]; table (image bytes 0x476f68..0x476f7b):
                    //   0 -> 0x40f05f, 1 -> 0x40ee0c, 2 -> 0x40ee2f, 3 -> 0x40ee52, 4 -> 0x40f05f
                    switch (ebx) {
                    case 0:
                    case 4:
                        // 0x40f05f..0x40f074: cmp [0x476f50], 0; je 0x40f081; call [vt+0xd4]; test eax, eax; je 0x40f081
                        if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f076..0x40f079: eax = var_4c; mov dx, word [eax] (+0x8f6)
                        } else {
                            dx = this.colorTable[3];           // 0x40f081..0x40f084: eax = var_48; mov dx, word [eax] (+0x8ee)
                        }
                        break;
                    case 1:
                        // 0x40ee0c..0x40ee21: cmp [0x476f50], 0; je 0x40ee27; call [vt+0xd4]; test; jne 0x40f076
                        if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f076..0x40f079 (+0x8f6)
                        } else {
                            dx = this.colorTable[2];           // 0x40ee27..0x40ee2a: eax = var_50; mov dx, word [eax] (+0x8ec)
                        }
                        break;
                    case 2:
                        // 0x40ee2f..0x40ee44: same test; jne 0x40f076
                        if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f076..0x40f079 (+0x8f6)
                        } else {
                            dx = this.colorTable[8];           // 0x40ee4a..0x40ee4d: eax = var_54; mov dx, word [eax] (+0x8f8)
                        }
                        break;
                    case 3:
                        // 0x40ee52..0x40ee67: same test; jne 0x40f076
                        if (G.data_476f50 !== 0 && edi.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f076..0x40f079 (+0x8f6)
                        } else {
                            dx = this.colorTable[4];           // 0x40ee6d..0x40ee70: eax = var_58; mov dx, word [eax] (+0x8f0)
                        }
                        break;
                    }
                    wr16(surfaceDesc.field_0x24, esi, dx);             // 0x40ee73: mov word [esi], dx
                    wr16(surfaceDesc.field_0x24, (esi + 2) | 0, dx);   // 0x40ee76: mov word [esi+0x2], dx
                }
                // 0x40ee7a..0x40ee85: push 0; push 5; ecx = [ebp-0x6c]; call [[ecx]]; mov edi, eax
                edi = var_6c.seek(5, 0);
            } while (edi !== 0);                                // 0x40ee87..0x40ee89: test edi, edi; jne 0x40edbe
            // 0x40ee8f: jmp 0x40ec4f
        }
        // 0x40ec4f..0x40ec5e: push 0; push 4; push 1; ecx = this->+0x8b4; call sub_43aef0 (ret 4; 4 and 0 stay for [eax])
        var_6c = this.world.getCategoryList(1);             // 0x40ec63..0x40ec65: mov ecx, eax; mov [ebp-0x6c], ecx
        let ebx: any = var_6c.seek(4, 0);             // 0x40ec68..0x40ec6c: call [eax]; mov ebx, eax
        if (ebx !== 0) {                                        // 0x40ec6e..0x40ec70: test ebx, ebx; jne 0x40ee94
            // 0x40ee94..0x40ef07: loop invariants
            const var_44 = (var_7c + var_7c) | 0;               // 0x40ee94..0x40ee99: add ecx, ecx
            const var_38 = ((var_74 | 0) / 2) | 0;              // 0x40eeae..0x40eeb6: cdq; sub eax, edx; sar eax
            // edi2 = &this->+0x8b4 (0x40eeb9); var_34 = +0x8f8, var_30 = +0x8ec, var_2c = +0x8f4, var_28 = +0x8fa,
            // var_24 = +0x8ee, var_20 = +0x8f6
            do {
                // 0x40ef0a..0x40ef11: ecx = ebx; call [vt+0x60]; mov [ebp-0x70], eax
                const var_70 = ebx.getPosition();
                const var_4 = lo16s(var_70);                    // 0x40ef14..0x40ef18: movsx esi, word [ebp-0x70]; mov [ebp-0x4], esi
                const ecx = hi16s(var_70);                      // 0x40ef1e: movsx ecx, word [ebp-0x6e]
                // 0x40ef1b..0x40ef3e: esi = (var_4 + var_78 + ecx) * [var_40] + var_44 + [var_3c] + (var_38 - ecx + var_4) * 2
                const esi = (Math.imul((var_4 + var_78 + ecx) | 0, surfaceDesc.field_0x10) + var_44
                    + (((var_38 - ecx + var_4) | 0) * 2)) | 0;  // byte offset into lpSurface
                let dx: any;
                let store: any = 0;                                  // 1 = reach the store at 0x40efb8
                // 0x40ef40..0x40ef4c: ecx = ebx; call [vt+0xdc]; test eax, eax; jne 0x40f08c
                if (ebx.isVisible() !== 0) {
                    // 0x40f08c..0x40f0a0: call [vt+0x78]; push eax; ecx = [edi2]; call sub_43c184; pop eax; cmp eax, ecx; je 0x40ef80
                    const e78 = ebx.getOwner();
                    if (e78 === this.world.getLocalPlayer()) {
                        // 0x40ef80..0x40ef95: cmp [0x476f50], 0; je 0x40ef9b; call [vt+0xd4]; test; jne 0x40f11b
                        if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f11b..0x40f11e: ecx = var_20; mov dx, word [ecx] (+0x8f6)
                        } else if ((ebx.getUnitType() | 0) === 7) { // 0x40ef9b..0x40efa8: call [vt+0x18c]; cmp eax, 7; jne 0x40efb2
                            dx = this.colorTable[9];           // 0x40efaa..0x40efad: ecx = var_28; mov dx, word [ecx] (+0x8fa)
                        } else {
                            dx = this.colorTable[3];           // 0x40efb2..0x40efb5: ecx = var_24; mov dx, word [ecx] (+0x8ee)
                        }
                        store = 1;
                    } else if (ebx.getOwner() === 0) {   // 0x40f0a6..0x40f0af: call [vt+0x78]; test eax, eax; je 0x40f0fc
                        // 0x40f0fc..0x40f115: cmp [0x476f50], 0; je 0x40ef78; call [vt+0xd4]; test; je 0x40ef78
                        if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f11b..0x40f11e (+0x8f6)
                        } else {
                            dx = this.colorTable[6];           // 0x40ef78..0x40ef7b: ecx = var_2c; mov dx, word [ecx] (+0x8f4)
                        }
                        store = 1;
                    } else {
                        // 0x40f0b1..0x40f0c6: cmp [0x476f50], 0; je 0x40f0c8; call [vt+0xd4]; test; jne 0x40f11b
                        if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                            dx = this.colorTable[7];           // 0x40f11b..0x40f11e (+0x8f6)
                        } else {
                            // 0x40f0c8..0x40f0cf: call [vt+0x78]; push eax. 0x40f0d0..0x40f0d2: ecx = [edi2]; call sub_43c184
                            // (no stack args): the pushed eax is the stack arg of [vt+0xe0] (§7a stack-sharing, 0x40f0cf).
                            const e78b = ebx.getOwner();
                            const pl = this.world.getLocalPlayer();
                            // 0x40f0d7..0x40f0e4: mov ecx, eax; call [vt+0xe0]; cmp eax, 2; jne 0x40f0f1
                            if ((pl.getRelation(e78b) | 0) === 2) {
                                dx = this.colorTable[8];       // 0x40f0e6..0x40f0e9: ecx = var_34; mov dx, word [ecx] (+0x8f8)
                            } else {
                                dx = this.colorTable[2];       // 0x40f0f1..0x40f0f4: ecx = var_30; mov dx, word [ecx] (+0x8ec)
                            }
                        }
                        store = 1;
                    }
                } else if ((ebx.getKind() | 0) === 0xc) { // 0x40ef52..0x40ef5b: call [vt+0]; cmp eax, 0xc; jne 0x40efbf
                    // 0x40ef5d..0x40ef72: cmp [0x476f50], 0; je 0x40ef78; call [vt+0xd4]; test; jne 0x40f11b
                    if (G.data_476f50 !== 0 && ebx.shouldFlashOnMinimap() !== 0) {
                        dx = this.colorTable[7];               // 0x40f11b..0x40f11e (+0x8f6)
                    } else {
                        dx = this.colorTable[6];               // 0x40ef78..0x40ef7b (+0x8f4)
                    }
                    store = 1;
                }
                if (store) {
                    wr16(surfaceDesc.field_0x24, esi, dx);             // 0x40efb8: mov word [esi], dx
                    wr16(surfaceDesc.field_0x24, (esi + 2) | 0, dx);   // 0x40efbb: mov word [esi+0x2], dx
                }
                // 0x40efbf..0x40efca: push 0; push 5; ecx = [ebp-0x6c]; call [[ecx]]; mov ebx, eax
                ebx = var_6c.seek(5, 0);
            } while (ebx !== 0);                                // 0x40efcc..0x40efce: test ebx, ebx; jne 0x40ef0a
            // 0x40efd4: jmp 0x40ec76
        }
        // 0x40ec76..0x40ec8f: s1->left = var_7c + 2 * (this->+0x8ac / data_476b08)  (cdq; idiv: signed)
        rect.field_0x0 = (var_7c + 2 * idiv32(this.scrollX, ro_i32(0x476b08), 0x40ec80)) | 0;
        // 0x40ec91..0x40eca7: s1->top = this->+0x8b0 / data_476b14 + var_78
        rect.field_0x4 = (idiv32(this.scrollY, ro_i32(0x476b14), 0x40ec9b) + var_78) | 0;
        // 0x40eca9..0x40ecc1: s1->right = s1->left + 2 * (this->+0x908 / data_476b08)
        rect.field_0x8 = (rect.field_0x0 + 2 * idiv32(this.mapViewWidth, ro_i32(0x476b08), 0x40ecb3)) | 0;
        // 0x40ecc4..0x40ecd9: s1->bottom = this->+0x90c / data_476b14 + s1->top
        rect.field_0xc = (idiv32(this.mapViewHeight, ro_i32(0x476b14), 0x40ecce) + rect.field_0x4) | 0;
        if (rect.field_0x4 < 0) {                               // 0x40ecdc..0x40ece0: xor eax, eax; cmp [ecx], eax; jns 0x40ece4
            rect.field_0x4 = 0;                                 // 0x40ece2: mov [ecx], eax
        }
        // 0x40ece4..0x40ecf6: esi = s1->top * s0->lPitch + 2 * s1->left + s0->lpSurface
        let esi: any = (Math.imul(rect.field_0x4, surfaceDesc.field_0x10) + 2 * rect.field_0x0) | 0;
        let edi2: any = rect.field_0x0;                              // 0x40ecff: mov edi, ebx
        // 0x40ecf9..0x40ed03: edx = s1->right + 2; cmp edx, edi; jg 0x40efd9 (signed)
        if (((rect.field_0x8 + 2) | 0) > edi2) {
            do {
                wr16(surfaceDesc.field_0x24, esi, G.data_4e4dca);      // 0x40efde..0x40efe5: mov cx, word [0x4e4dca]; mov word [esi], cx
                esi = (esi + 2) | 0;                            // 0x40efe8..0x40efed: add esi, 2
                edi2 = (edi2 + 1) | 0;                          // 0x40efef: inc edi
            } while (((rect.field_0x8 + 2) | 0) > edi2);        // 0x40eff0..0x40eff6: edx = [eax] + 2; cmp edx, edi; jg 0x40efde
            // 0x40eff8: jmp 0x40ed09
        }
        edi2 = (rect.field_0x4 + 1) | 0;                        // 0x40ed09..0x40ed0f: mov edi, [eax+0x4]; inc edi
        if (edi2 < rect.field_0xc) {                            // 0x40ed10..0x40ed13: cmp edi, [eax+0xc]; jl 0x40effd
            do {
                // 0x40f01e..0x40f03a: cx = [0x4e4dca]; esi = s0->lPitch * edi + 2 * s1->left + s0->lpSurface; mov word [esi], cx
                esi = (Math.imul(surfaceDesc.field_0x10, edi2) + 2 * rect.field_0x0) | 0;
                wr16(surfaceDesc.field_0x24, esi, G.data_4e4dca);
                // 0x40f03d..0x40f04b: cx = [0x4e4dca]; edx = s1->right - s1->left; mov word [esi + 2*edx + 0x2], cx
                const edx = (rect.field_0x8 - rect.field_0x0) | 0;
                wr16(surfaceDesc.field_0x24, (esi + 2 * edx + 2) | 0, G.data_4e4dca);
                edi2 = (edi2 + 1) | 0;                          // 0x40f050: inc edi
            } while (rect.field_0xc > edi2);                    // 0x40f051..0x40f058: ecx = s1->bottom; cmp ecx, edi; jg 0x40f01e
            // 0x40f05a: jmp 0x40ed19
        }
        // 0x40ed19..0x40ed2b: esi = s1->bottom * s0->lPitch + 2 * s1->left + s0->lpSurface (eax = s0 from 0x40ed1f)
        esi = (Math.imul(rect.field_0xc, surfaceDesc.field_0x10) + 2 * rect.field_0x0) | 0;
        edi2 = rect.field_0x0;                                  // 0x40ed34: mov edi, ebx
        // 0x40ed2e..0x40ed38: edx = s1->right + 2; cmp edx, edi; jle 0x40ed59
        if (!(((rect.field_0x8 + 2) | 0) <= edi2)) {
            // 0x40ed3a..0x40ed3c: mov eax, ecx; add eax, 8 (eax = &s1->right)
            do {
                wr16(surfaceDesc.field_0x24, esi, G.data_4e4dca);      // 0x40ed3f..0x40ed46: mov cx, word [0x4e4dca]; mov word [esi], cx
                esi = (esi + 2) | 0;                            // 0x40ed49..0x40ed4e
                edi2 = (edi2 + 1) | 0;                          // 0x40ed50: inc edi
            } while (((rect.field_0x8 + 2) | 0) > edi2);        // 0x40ed51..0x40ed57: edx = [eax] + 2; cmp edx, edi; jg 0x40ed3f
            return fieldPtr(rect, 0x8);                         // 0x40ed59..0x40ed5f: eax = s1 + 8
        }
        return surfaceDesc;                                            // 0x40ed59..0x40ed5f: eax = s0 (0x40ed1f: mov eax, [ebp+8])
    }

    // Port of sub_40f290 — PseudoC-result/sub_40f290.c; ghidra fcn.0040f290.c; disasm 0x40f290
    // thiscall (this), plain ret (0x40f2b6). Releases the SyncWin surface (+0x10) and clears +0xa3c.
    /** Releases the SyncWin surface +0x10 and clears +0xa3c. */
    releaseSyncWindow(): any {
        let eax: any = this.syncSurface;                               // 0x40f296: mov eax, [ebx+0x10]
        if (eax !== 0) {                                        // 0x40f299..0x40f29b: test eax, eax; je 0x40f2aa
            // 0x40f29d..0x40f2a0: push eax; mov eax, [eax]; call [eax+0x8] (IDirectDrawSurface::Release)
            eax = eax.release();
            this.syncSurface = 0;                                 // 0x40f2a3: mov dword [ebx+0x10], 0
        }
        this.isSyncWindowShown = 0;                                    // 0x40f2aa: mov dword [ebx+0xa3c], 0
        return eax;                                             // 0x40f2b4..0x40f2b6: eax = Release result, or 0
    }

    // Port of sub_40f701 — PseudoC-result/sub_40f701.c; ghidra fcn.0040f701.c; disasm 0x40f701
    // thiscall (this, s0 = screen x, s1 = screen y, s2 = flag), ret 0xc (0x40f9b8). Returns the map object under
    // the screen point (s2 == 0 also considers the objects contained in the cells), or 0.
    // var_18 is the 4-byte stack slot [ebp-0x18] holding a packed cell coordinate (word x at -0x18, word y at
    // -0x16): it is passed by address to sub_414a94, which writes both words, and pushed as one dword to
    // sub_43ab00 / sub_43bfb0 / sub_414a30. It is a localRef holding the packed int32.
    /** Returns the map object under the screen point (contents too when skipContents is 0), or 0. */
    findObjectAtScreen(screenX: any, screenY: any, skipContents: any): any {
        let var_14: any = 0;                                         // 0x40f70d..0x40f70f: xor eax, eax; mov [ebp-0x14], eax
        let var_10: any = 0;                                         // 0x40f712: mov [ebp-0x10], eax
        let var_8: any = 0;                                          // 0x40f715: mov [ebp-0x8], eax
        // [ebp-0x18] is uninitialised in the original, but nothing reads it before sub_414a94 overwrites both words
        // unconditionally (0x414acd: mov word [esi+0x2], ax; 0x414b07: mov word [esi], ax), so the 0 here is never observed.
        const var_18 = localRef(0);
        // 0x40f71c..0x40f72e: eax = s1 - this->+0x904 + this->+0x8b0; mov [ebp-0x28], eax
        const var_28 = (screenY - this.mapViewTop + this.scrollY) | 0;
        // 0x40f732..0x40f73b: edi = s0 - this->+0x900 + this->+0x8ac
        const edi = (screenX - this.mapViewLeft + this.scrollX) | 0;
        // 0x40f718..0x40f742: push &var_18; push eax; push edi; ecx = this; call sub_414a94
        this.screenToCell(edi, var_28, var_18);
        // 0x40f747..0x40f74d: xor eax, eax; cmp word [ebp-0x18], ax; js 0x40f9ea
        if (lo16s(var_18.get()) < 0) {
            return var_14;                                      // 0x40f9ea: mov eax, [ebp-0x14]
        }
        // 0x40f753..0x40f757: cmp word [ebp-0x16], ax; js 0x40f9ea
        if (hi16s(var_18.get()) < 0) {
            return var_14;
        }
        // 0x40f75d..0x40f76f: ecx = this->+0x8b4; call sub_414cd0; cmp ax, word [ebp-0x18]; jle 0x40f9ea (signed 16-bit)
        if (lo16s(this.world.getMapWidth()) <= lo16s(var_18.get())) {
            return var_14;
        }
        // 0x40f775..0x40f787: ecx = this->+0x8b4; call sub_414cf0; cmp ax, word [ebp-0x16]; jle 0x40f9ea
        if (lo16s(this.world.getMapHeight()) <= hi16s(var_18.get())) {
            return var_14;
        }
        // 0x40f78d..0x40f799: push [ebp-0x18]; ecx = this->+0x8b4; call sub_43ab00
        // 0x40f79e..0x40f7ad: push eax; ecx = this->+0x8b4; call [vt+0x4]; mov ebx, eax
        let ebx: any = this.world.getObjectById(this.world.getCellObjectId(var_18.get()));
        // 0x40f7af..0x40f7c9: call [vt+0]; cmp eax, 9; jne 0x40f7cc; call [vt+0xe4]; cmp eax, 5; je 0x40f7cc; mov [ebp-0x10], ebx
        if ((ebx.getKind() | 0) === 9 && (ebx.getRelation() | 0) !== 5) {
            var_10 = ebx;
        }
        // 0x40f7cc..0x40f7e5: call [vt+0]; test eax, eax; jne 0x40f7e8; call [vt+0xe4]; cmp eax, 5; je 0x40f7e8; mov [ebp-0x10], ebx
        if (ebx.getKind() === 0 && (ebx.getRelation() | 0) !== 5) {
            var_10 = ebx;
        }
        var_14 = ebx;                                           // 0x40f7e8: mov [ebp-0x14], ebx
        if (skipContents === 0) {                                       // 0x40f7eb..0x40f7ef: cmp [ebp+0x10], 0; jne 0x40f855
            // 0x40f7f1..0x40f7ff: push 0; push 4; ecx = ebx; call [vt+0x88]; mov esi, eax. Slot +0x88 takes no stack
            // args (_abi.json: (ecx)); 4 and 0 are the stack args of the list call [edx] (§7a stack-sharing, 0x40f7f1/0x40f7f3).
            const esi = ebx.getOccupantList();
            ebx = esi.seek(4, 0);                   // 0x40f801..0x40f807: ecx = esi; call [[esi]]; mov ebx, eax
            while (ebx !== 0) {                                 // 0x40f809..0x40f80b: test ebx, ebx; je 0x40f855
                // 0x40f80d..0x40f81e: call [vt+0xe4]; mov ecx, 5; cmp eax, ecx; je 0x40f845
                if ((ebx.getRelation() | 0) !== 5) {
                    // 0x40f820..0x40f82d: call [vt+0]; mov ecx, 5; cmp eax, ecx; jne 0x40f845
                    if ((ebx.getKind() | 0) === 5) {
                        // 0x40f82f..0x40f83c: call [vt+0x18c]; cmp eax, 7; jne 0x40f9b0
                        if ((ebx.getUnitType() | 0) !== 7) {
                            return ebx;                         // 0x40f9b0: mov eax, ebx
                        }
                        var_10 = ebx;                           // 0x40f842: mov [ebp-0x10], ebx
                    }
                }
                // 0x40f845..0x40f84f: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
                ebx = esi.seek(5, 0);
            }                                                   // 0x40f851..0x40f853: test ebx, ebx; jne 0x40f80d
        }
        // 0x40f855..0x40f863: push &var_20; push &var_24; push [ebp-0x18]; ecx = this; call sub_414a30
        // [ebp-0x24]/[ebp-0x20] are uninitialised in the original, but sub_414a30 writes both unconditionally before any
        // read (0x414a72: mov [ecx], eax via [ebp+0xc]; 0x414a8c: via [ebp+0x10]), so the 0 here is never observed.
        const var_24 = localRef(0);
        const var_20 = localRef(0);
        this.cellToScreen(var_18.get(), var_24, var_20);
        const var_1c = (var_20.get() - var_28) | 0;             // 0x40f868..0x40f86e: eax = var_20 - var_28; mov [ebp-0x1c], eax
        let var_c: any;
        // 0x40f871..0x40f874: cmp edi, [ebp-0x24]; jge 0x40fa0a (signed)
        if (edi >= var_24.get()) {
            var_c = 1;                                          // 0x40fa0a: mov dword [ebp-0xc], 1; jmp 0x40f881
        } else {
            var_c = 0;                                          // 0x40f87a: mov dword [ebp-0xc], 0
        }
        // 0x40f881..0x40f889: var_4 = &this->+0x8b4
        let edi2: any;                                               // edi in the loop (0x40f949)
        do {
            // 0x40f88c..0x40f898: cmp [ebp-0xc], 0; je 0x40f898; inc word [ebp-0x18] / 0x40f898: inc word [ebp-0x16]
            if (var_c !== 0) {
                var_18.set(setLo16(var_18.get(), lo16s(var_18.get()) + 1));
            } else {
                var_18.set(setHi16(var_18.get(), hi16s(var_18.get()) + 1));
            }
            var_c = (1 - var_c) | 0;                            // 0x40f89c..0x40f8a4: mov eax, 1; sub eax, [ebp-0xc]; mov [ebp-0xc], eax
            // 0x40f8a7..0x40f8b6: push [ebp-0x18]; ecx = [var_4]; call sub_43bfb0; test eax, eax; je 0x40f9cb
            if (this.world.isCellInMapBounds(var_18.get()) !== 0) {
                // 0x40f8bc..0x40f8c4: push [ebp-0x18]; ecx = [var_4]; call sub_43ab00
                // 0x40f8c9..0x40f8d4: push eax; ecx = [var_4]; call [vt+0x4]; mov ebx, eax
                ebx = this.world.getObjectById(this.world.getCellObjectId(var_18.get()));
                // 0x40f8d6..0x40f8e4: push &var_20; push &var_24; push [ebp-0x18]; ecx = this; call sub_414a30
                this.cellToScreen(var_18.get(), var_24, var_20);
                // 0x40f8e9..0x40f902: call [vt+0xb8]; ecx = var_8 * data_476b14 + var_1c; cmp eax, ecx; jle 0x40f949 (signed)
                if ((ebx.getPickHeight() | 0) > ((Math.imul(var_8, ro_i32(0x476b14)) + var_1c) | 0)) {
                    // 0x40f904..0x40f924: call [vt+0]; cmp eax, 9; jne; call [vt+0xe4]; cmp eax, 5; je; cmp [ebp-0x10], 0; jne
                    if ((ebx.getKind() | 0) === 9 && (ebx.getRelation() | 0) !== 5 && var_10 === 0) {
                        var_10 = ebx;                           // 0x40f924: mov [ebp-0x10], ebx
                    }
                    // 0x40f927..0x40f946: call [vt+0]; test eax, eax; jne; call [vt+0xe4]; cmp eax, 5; je; cmp [ebp-0x10], 0; jne
                    if (ebx.getKind() === 0 && (ebx.getRelation() | 0) !== 5 && var_10 === 0) {
                        var_10 = ebx;                           // 0x40f946: mov [ebp-0x10], ebx
                    }
                }
                edi2 = ebx;                                     // 0x40f949: mov edi, ebx
                if (skipContents === 0) {                               // 0x40f94b..0x40f94f: cmp [ebp+0x10], 0; jne 0x40f9cb
                    // 0x40f951..0x40f95f: push 0; push 4; ecx = ebx; call [vt+0x88]; mov esi, eax (4 and 0 are the
                    // stack args of the list call [edx], §7a stack-sharing, 0x40f951/0x40f953)
                    const esi = ebx.getOccupantList();
                    ebx = esi.seek(4, 0);           // 0x40f961..0x40f967: ecx = esi; call [[esi]]; mov ebx, eax
                    while (ebx !== 0) {                         // 0x40f969..0x40f96b: test ebx, ebx; je 0x40f9cb
                        // 0x40f96d..0x40f986: call [vt+0xb8]; ecx = var_8 * data_476b14 + var_1c; cmp eax, ecx; jle 0x40f9bb
                        // 0x40f988..0x40f995: call [vt+0xe4]; cmp eax, 5; je 0x40f9bb
                        // 0x40f997..0x40f9a3: ecx = edi; call [vt+0xdc]; test eax, eax; je 0x40f9bb
                        if ((ebx.getPickHeight() | 0) > ((Math.imul(var_8, ro_i32(0x476b14)) + var_1c) | 0)
                            && (ebx.getRelation() | 0) !== 5
                            && edi2.isVisible() !== 0) {
                            // 0x40f9a5..0x40f9ae: call [vt+0]; cmp eax, 5; je 0x40f9f6
                            if ((ebx.getKind() | 0) !== 5) {
                                return ebx;                     // 0x40f9b0: mov eax, ebx
                            }
                            // 0x40f9f6..0x40fa03: call [vt+0x18c]; cmp eax, 7; jne 0x40f9b0
                            if ((ebx.getUnitType() | 0) !== 7) {
                                return ebx;                     // 0x40f9b0
                            }
                            var_10 = ebx;                       // 0x40fa05: mov [ebp-0x10], ebx; jmp 0x40f9bb
                        }
                        // 0x40f9bb..0x40f9c5: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
                        ebx = esi.seek(5, 0);
                    }                                           // 0x40f9c7..0x40f9c9: test ebx, ebx; jne 0x40f96d
                }
            }
            var_8 = (var_8 + 1) | 0;                            // 0x40f9cb: inc dword [ebp-0x8]
        } while ((var_8 >>> 0) < 5);                            // 0x40f9ce..0x40f9d2: cmp [ebp-0x8], 5; jb 0x40f88c (unsigned)
        if (var_10 !== 0) {                                     // 0x40f9d8..0x40f9dc: cmp [ebp-0x10], 0; je 0x40f9ea
            return var_10;                                      // 0x40f9de: mov eax, [ebp-0x10]
        }
        return var_14;                                          // 0x40f9ea: mov eax, [ebp-0x14]
    }

    // Port of sub_40fa16 — PseudoC-result/sub_40fa16.c; ghidra fcn.0040fa16.c; disasm 0x40fa16
    // thiscall (this), plain ret. Game-screen loader: loads GameBack/GameButt/Blood/Menu surfaces, clears the +0x8
    // surface, loads Chicago.tile and builds the colour table +0x8e8 and data_4e4dca/data_4e4dc8. Returns 1, or 0.
    /** Loads HUD bitmaps and Chicago.tile, clears the minimap surface, builds colours; returns 1/0. */
    loadScreenResources(): any {
        const var_b4 = G.data_477994.getPrimarySurface();               // 0x40fa22..0x40fa2d: ecx = [0x477994]; call sub_407800; mov [ebp-0xb4], eax
        // Four CDib locals at [ebp-0xb0], [ebp-0xa8], [ebp-0xa0], [ebp-0x98] (8 bytes each)
        const var_b0 = zeroInit({}, 'CDib');                    // decision X2: stack-local struct
        var_b0.initDib();                                     // 0x40fa33..0x40fa39: lea ecx, [ebp-0xb0]; call sub_407d50
        const var_a8 = zeroInit({}, 'CDib');
        var_a8.initDib();                                     // 0x40fa3e..0x40fa44: lea ecx, [ebp-0xa8]; call sub_407d50
        const var_a0 = zeroInit({}, 'CDib');
        var_a0.initDib();                                     // 0x40fa49..0x40fa4f: lea ecx, [ebp-0xa0]; call sub_407d50
        const var_98 = zeroInit({}, 'CDib');
        var_98.initDib();                                     // 0x40fa54..0x40fa5a: lea ecx, [ebp-0x98]; call sub_407d50
        const var_24 = G.data_477994.getDirectDraw();               // 0x40fa5f..0x40fa6a: ecx = [0x477994]; call sub_407820; mov [ebp-0x24], eax
        const eax0 = this.palette;                             // 0x40fa6d: mov eax, [ebx+0xc]
        if (eax0 !== 0) {                                       // 0x40fa70..0x40fa72: test eax, eax; je 0x40fae0
            // 0x40fa74..0x40fa83: push eax; push var_b4; call [[var_b4]+0x7c] (IDirectDrawSurface::SetPalette)
            var_b4.setPalette(eax0);
            this.colorTable[0] = 0xfe0a;                        // 0x40fa86: mov word [ebx+0x8e8], 0xfe0a
            this.colorTable[1] = 0x30c0;                        // 0x40fa8f: mov word [ebx+0x8ea], 0x30c0
            this.colorTable[2] = 0xf000;                        // 0x40fa98: mov word [ebx+0x8ec], 0xf000
            this.colorTable[3] = 0x3fc0;                        // 0x40faa1: mov word [ebx+0x8ee], 0x3fc0
            this.colorTable[4] = 0xff;                          // 0x40faaa: mov word [ebx+0x8f0], 0xff
            this.colorTable[5] = 0x2080;                        // 0x40fab3: mov word [ebx+0x8f2], 0x2080
            this.colorTable[6] = 0x40bf;                        // 0x40fabc: mov word [ebx+0x8f4], 0x40bf
            this.colorTable[7] = 0x0;                           // 0x40fac5: mov word [ebx+0x8f6], 0
            this.colorTable[8] = 0x2fc0;                        // 0x40face: mov word [ebx+0x8f8], 0x2fc0
            this.colorTable[9] = 0x2000;                        // 0x40fad7: mov word [ebx+0x8fa], 0x2000
        }
        // 0x40fae0..0x40faf4: push 0; push 0; push 0x476f9a "Pics\GameBack.bmp"; push var_24; call sub_407830; add esp, 0x10
        let eax: any = ddLoadBitmap(var_24, 0x476f9a, 0, 0);
        this.backSurface = eax;                                    // 0x40faf4: mov [ebx], eax
        if (eax === 0) {                                        // 0x40faf6..0x40faf8: test eax, eax; je 0x40fe56
            appendErrorLog(0x477002, 0);                            // 0x40fe56..0x40fe5d: push 0; push 0x477002 "Couldn't load surface Pics\GameBack.bmp"
            var_98.destructDib();                                 // 0x40fe62..0x40fe68
            var_a0.destructDib();                                 // 0x40fe6d..0x40fe73
            var_a8.destructDib();                                 // 0x40fe78..0x40fe7e
            var_b0.destructDib();                                 // 0x40fe83..0x40fe89
            return 0;                                           // 0x40fe91: xor eax, eax
        }
        // 0x40fafe..0x40fb12: push 0; push 0; push 0x476fac "Pics\GameButt.bmp"; push var_24; call sub_407830
        eax = ddLoadBitmap(var_24, 0x476fac, 0, 0);
        this.buttonSurface = eax;                                    // 0x40fb12: mov [ebx+0x4], eax
        if (eax === 0) {                                        // 0x40fb15..0x40fb17: test eax, eax; je 0x40fe98
            appendErrorLog(0x47702a, 0);                            // 0x40fe98..0x40fe9f: push 0; push 0x47702a "Couldn't load surface Pics\GameButt.bmp"
            var_98.destructDib();                                 // 0x40fea4..0x40feaa
            var_a0.destructDib();                                 // 0x40feaf..0x40feb5
            var_a8.destructDib();                                 // 0x40feba..0x40fec0
            var_b0.destructDib();                                 // 0x40fec5..0x40fecb
            return 0;                                           // 0x40fed3: xor eax, eax
        }
        ddSetColorKey(eax, -1);                                    // 0x40fb1d..0x40fb20: push -1; push eax; call sub_407ce7
        // 0x40fb28..0x40fb3c: push 0; push 0; push 0x476fbe "Pics\Blood.bmp"; push var_24; call sub_407830
        eax = ddLoadBitmap(var_24, 0x476fbe, 0, 0);
        this.bloodSurface = eax;                                   // 0x40fb3c: mov [ebx+0x14], eax
        if (eax === 0) {                                        // 0x40fb3f..0x40fb41: test eax, eax; je 0x40feda
            appendErrorLog(0x477052, 0);                            // 0x40feda..0x40fee1: push 0; push 0x477052 "Couldn't load surface Pics\Blood.bmp"
            var_98.destructDib();                                 // 0x40fee6..0x40feec
            var_a0.destructDib();                                 // 0x40fef1..0x40fef7
            var_a8.destructDib();                                 // 0x40fefc..0x40ff02
            var_b0.destructDib();                                 // 0x40ff07..0x40ff0d
            return 0;                                           // 0x40ff15: xor eax, eax
        }
        ddSetColorKey(eax, -1);                                    // 0x40fb47..0x40fb4a: push -1; push eax; call sub_407ce7
        // 0x40fb52..0x40fb66: push 0; push 0; push 0x476fcd "Pics\Menu.bmp"; push var_24; call sub_407830
        eax = ddLoadBitmap(var_24, 0x476fcd, 0, 0);
        this.menuSurface = eax;                                   // 0x40fb66: mov [ebx+0x18], eax
        if (eax === 0) {                                        // 0x40fb69..0x40fb6b: test eax, eax; je 0x40ff1c
            appendErrorLog(0x477077, 0);                            // 0x40ff1c..0x40ff23: push 0; push 0x477077 "Couldn't load surface Pics\Menu.bmp"
            var_98.destructDib();                                 // 0x40ff28..0x40ff2e
            var_a0.destructDib();                                 // 0x40ff33..0x40ff39
            var_a8.destructDib();                                 // 0x40ff3e..0x40ff44
            var_b0.destructDib();                                 // 0x40ff49..0x40ff4f
            return 0;                                           // 0x40ff57: xor eax, eax
        }
        ddSetColorKey(eax, -1);                                    // 0x40fb71..0x40fb74: push -1; push eax; call sub_407ce7
        // 0x40fb79..0x40fb84: eax = &ebx->+0x8 (var_c); ecx = [eax]; push ecx; call [[ecx]+0x6c] (IDirectDrawSurface::Restore)
        let surf: any = this.minimapSurface;
        surf.restore();
        // DDCOLORKEY at [ebp-0x90]: +0x0 low, +0x4 high
        const var_90 = zeroInit({}, 'W32_DDCOLORKEY');         // §12d
        var_90.field_0x0 = this.colorTable[0];                  // 0x40fb87..0x40fb93: var_8 = &ebx->+0x8e8; movzx eax, word [eax]; mov [ebp-0x90], eax
        var_90.field_0x4 = this.colorTable[0];                  // 0x40fb99..0x40fb9f: movzx eax, word [var_8]; mov [ebp-0x8c], eax
        // 0x40fba5..0x40fbb6: push &ck; push 8 (DDCKEY_SRCBLT); ecx = [var_c]; push ecx; call [[ecx]+0x74] (SetColorKey)
        surf = this.minimapSurface;
        surf.setColorKey(8, var_90);
        // DDBLTFX at [ebp-0x88] (0x64 bytes). Members other than dwSize and dwFillColor are stack garbage in the original
        // (0 here) and never read: the Blt flags are DDBLT_COLORFILL|DDBLT_WAIT only (push 0x1000400 @0x40fbcc..0x40fbe6),
        // for which DirectDraw reads only dwSize and dwFillColor (host-layer.md §4.4).
        const var_88 = zeroInit({}, 'W32_DDBLTFX');            // §12d
        var_88.field_0x0 = 0x64;                                // 0x40fbb9: mov dword [ebp-0x88], 0x64 (dwSize)
        var_88.field_0x50 = this.colorTable[0];                 // 0x40fbc3..0x40fbc9: movzx eax, word [var_8]; mov [ebp-0x38], eax (dwFillColor)
        // 0x40fbcc..0x40fbe6: push &fx; push 0x1000400 (DDBLT_COLORFILL|DDBLT_WAIT); push 0; push 0; push 0;
        // eax = [var_c]; push eax; call [[eax]+0x14] (IDirectDrawSurface::Blt)
        surf = this.minimapSurface;
        surf.blt(0, 0, 0, 0x1000400, var_88);
        // 0x40fbe9: add esp, 8 (deferred cleanup of the sub_407ce7 args pushed at 0x40fb71/0x40fb73)
        if (this.sprites === 0) {                             // 0x40fbec..0x40fbf0: cmp [ebx+0x1c], 0; jne 0x40fcb6
            let var_20: any = crtOperatorNew(0x2c);                      // 0x40fbf6..0x40fc02: push 0x2c; call operator new; add esp, 4; mov [ebp-0x20], eax
            if (var_20) {                                       // 0x40fc00..0x40fc05: test eax, eax; je 0x40fc11
                zeroInit(var_20, 'C437693');                    // decision X2: new memory is zero-filled
                var_20 = var_20.initTileSet();                    // 0x40fc07..0x40fc0e: mov ecx, eax; call sub_437693; mov [ebp-0x20], eax
            }
            this.sprites = var_20;                            // 0x40fc11..0x40fc14: mov eax, [ebp-0x20]; mov [ebx+0x1c], eax
            if (var_20 === 0) {                                 // 0x40fc17..0x40fc19: test eax, eax; jne 0x40fc4e
                var_98.destructDib();                             // 0x40fc1b..0x40fc21
                var_a0.destructDib();                             // 0x40fc26..0x40fc2c
                var_a8.destructDib();                             // 0x40fc31..0x40fc37
                var_b0.destructDib();                             // 0x40fc3c..0x40fc42
                return 0;                                       // 0x40fc47: xor eax, eax
            }
            // 0x40fc4e..0x40fc57: push dword [ebx+0x8e8]; ecx = [ebx+0x1c]; call sub_414e30. The dword push covers
            // +0x8e8..+0x8eb; the callee reads its low byte (layout tag i32-arg8, decision X1: narrow value).
            this.sprites.setColorKey(this.colorTable[0]);
            // 0x40fc5c..0x40fc69: push 0x476fdb "Chicago.tile"; ecx = [ebx+0x1c]; call sub_437950; test eax, eax; je 0x40fd1a
            if (this.sprites.loadTileFile(0x476fdb) !== 0) {
                appendErrorLog(0x476fe8, 0xbd8);                    // 0x40fc71..0x40fc7b: push 0xbd8; push 0x476fe8 "Can't load game pictures!"
                var_98.destructDib();                             // 0x40fc80..0x40fc86
                var_a0.destructDib();                             // 0x40fc8b..0x40fc91
                var_a8.destructDib();                             // 0x40fc96..0x40fc9c
                var_b0.destructDib();                             // 0x40fca1..0x40fca7
                return 0;                                       // 0x40fcaf: xor eax, eax
            }
        } else {
            // 0x40fcb6..0x40fcbf: push dword [ebx+0x8e8]; ecx = [ebx+0x1c]; call sub_414e30 (i32-arg8, X1 narrow value)
            this.sprites.setColorKey(this.colorTable[0]);
            // 0x40fcc4..0x40fcd1: push 0x476fdb "Chicago.tile"; ecx = [ebx+0x1c]; call sub_438085; test eax, eax; je 0x40fd1a
            if (this.sprites.reloadTileImages(0x476fdb) !== 0) {
                appendErrorLog(0x476fe8, 0xbe1);                    // 0x40fcd5..0x40fcdf: push 0xbe1; push 0x476fe8 "Can't load game pictures!"
                var_98.destructDib();                             // 0x40fce4..0x40fcea
                var_a0.destructDib();                             // 0x40fcef..0x40fcf5
                var_a8.destructDib();                             // 0x40fcfa..0x40fd00
                var_b0.destructDib();                             // 0x40fd05..0x40fd0b
                return 0;                                       // 0x40fd13: xor eax, eax
            }
        }
        // 0x40fd1a..0x40fd2c: push 0x4a374f; var_4 = &ebx->+0x8; push [var_4]; call sub_407c20; mov word [ebx+0x8e8], ax
        this.colorTable[0] = ddColorMatch(this.minimapSurface, 0x4a374f) & 0xffff;
        this.colorTable[1] = ddColorMatch(this.minimapSurface, 0xc0c0c0) & 0xffff; // 0x40fd33..0x40fd42: mov word [ebx+0x8ea], ax
        this.colorTable[2] = ddColorMatch(this.minimapSurface, 0xff) & 0xffff;     // 0x40fd49..0x40fd58: mov word [ebx+0x8ec], ax
        this.colorTable[3] = ddColorMatch(this.minimapSurface, 0xff00) & 0xffff;   // 0x40fd5f..0x40fd6e: mov word [ebx+0x8ee], ax
        this.colorTable[4] = ddColorMatch(this.minimapSurface, 0xff0000) & 0xffff; // 0x40fd75..0x40fd84: mov word [ebx+0x8f0], ax
        this.colorTable[5] = ddColorMatch(this.minimapSurface, 0x808080) & 0xffff; // 0x40fd8b..0x40fd9a: mov word [ebx+0x8f2], ax
        this.colorTable[6] = ddColorMatch(this.minimapSurface, 0xffff00) & 0xffff; // 0x40fda1..0x40fdb0: mov word [ebx+0x8f4], ax
        this.colorTable[7] = ddColorMatch(this.minimapSurface, 0) & 0xffff;        // 0x40fdb7..0x40fdc3: mov word [ebx+0x8f6], ax
        this.colorTable[8] = ddColorMatch(this.minimapSurface, 0xffff) & 0xffff;   // 0x40fdca..0x40fdd9: mov word [ebx+0x8f8], ax
        this.colorTable[9] = ddColorMatch(this.minimapSurface, 0x8000) & 0xffff;   // 0x40fde0..0x40fdef: mov word [ebx+0x8fa], ax
        // 0x40fdf6..0x40fe05: push 0xffffff; push [var_4]; call sub_407c20; mov word [0x4e4dca], ax (int16 global)
        G.data_4e4dca = (ddColorMatch(this.minimapSurface, 0xffffff) << 16) >> 16;
        // 0x40fe0b..0x40fe17: push 0; push [var_4]; call sub_407c20; mov word [0x4e4dc8], ax (int16 global)
        G.data_4e4dc8 = (ddColorMatch(this.minimapSurface, 0) << 16) >> 16;
        var_98.destructDib();                                     // 0x40fe1d..0x40fe23
        var_a0.destructDib();                                     // 0x40fe28..0x40fe2e
        var_a8.destructDib();                                     // 0x40fe33..0x40fe39
        var_b0.destructDib();                                     // 0x40fe3e..0x40fe44
        return 1;                                               // 0x40fe49..0x40fe4c: add esp, 0x60; mov eax, 1
    }

    // Port of sub_40ff60 — PseudoC-result/sub_40ff60.c; ghidra fcn.0040ff60.c; disasm 0x40ff60
    // thiscall (this), plain ret. Loads Pics\SyncWin.bmp into +0x10. Returns 1, or 0 after an error message.
    /** Loads Pics\SyncWin.bmp into +0x10; returns 1, or 0 after an error message. */
    loadSyncWindow(): any {
        const var_c = G.data_477994.getDirectDraw();                // 0x40ff69..0x40ff74: ecx = [0x477994]; call sub_407820; mov [ebp-0xc], eax
        const var_8 = zeroInit({}, 'CDib');                     // [ebp-0x8] CDib local (decision X2: stack-local struct)
        var_8.initDib();                                      // 0x40ff77..0x40ff7a: lea ecx, [ebp-0x8]; call sub_407d50
        // 0x40ff7f..0x40ff90: push 0; push 0; push 0x47709b "Pics\SyncWin.bmp"; push var_c; call sub_407830; add esp, 0x10
        const eax = ddLoadBitmap(var_c, 0x47709b, 0, 0);
        this.syncSurface = eax;                                // 0x40ff93..0x40ff96: ecx = [ebp-0x10]; mov [ecx+0x10], eax
        if (eax === 0) {                                        // 0x40ff99..0x40ff9b: test eax, eax; jne 0x40ffba
            appendErrorLog(0x4770ac, 0);                            // 0x40ff9d..0x40ffa4: push 0; push 0x4770ac "Couldn't load surface"
            var_8.destructDib();                                  // 0x40ffa9..0x40ffac: lea ecx, [ebp-0x8]; call sub_407d73
            return 0;                                           // 0x40ffb4: xor eax, eax
        }
        var_8.destructDib();                                      // 0x40ffba..0x40ffbd: lea ecx, [ebp-0x8]; call sub_407d73
        return 1;                                               // 0x40ffc2: mov eax, 1
    }

    // Port of sub_40ffd0 — PseudoC-result/sub_40ffd0.c; ghidra fcn.0040ffd0.c; disasm 0x40ffd0
    // __thiscall (ecx = this, s0 = message kind, s1 = text, s2 = packed position lo16/hi16), ret 0xc (0x410076).
    // If the position is negative it takes the position (vt+0x60) of the first kind-9 object of world list 4;
    // kind 4 plays sound 0x42. Appends the message to the +0x914 log list (sub_43c563) and returns its result.
    /** Appends a message to the log, defaulting position to the HQ and playing a sound for kind 4. */
    addMessage(kind: any, text: any, position: any): any {
      let eax: any = 0;                                        // 0x40ffd9: xor eax, eax
      // 0x40ffdb..0x40ffe5: cmp word [ebp+0x10], ax; js 0x40ffe7; cmp word [ebp+0x12], ax; jns 0x410048
      if (lo16s(position) < 0 || hi16s(position) < 0) {
        // 0x40ffe7..0x40fff5: push eax(0); push 4; push 4; ecx = this->+0x8b4; call sub_43aef0 (ret 4: pops the 4 @0x40ffea)
        const esi = this.world.getCategoryList(4);    // 0x40fffa: mov esi, eax
        // 0x40fffc..0x410000: ecx = esi; call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x40ffe8 (4) and 0x40ffe7 (0).
        let ebx: any = esi.seek(4, eax);           // 0x410002: mov ebx, eax
        // 0x410004..0x410011: test ebx, ebx; je 0x41002e; ecx = ebx; call [[ebx]]; cmp eax, 0x9; je 0x41002e
        if (ebx !== 0 && ebx.getKind() !== 9) {
          do {
            ebx = esi.seek(5, 0);             // 0x410013..0x41001d: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
            if (ebx === 0) break;                         // 0x41001f..0x410021: test ebx, ebx; je 0x41002e
          } while (ebx.getKind() !== 9);           // 0x410023..0x41002c: call [[ebx]]; cmp eax, 0x9; jne 0x410013
        }
        if (ebx !== 0) {                                  // 0x41002e..0x410030: test ebx, ebx; je 0x41003e
          position = ebx.getPosition();                   // 0x410032..0x410039: call [[ebx]+0x60]; mov [ebp+0x10], eax (dword)
        } else {
          eax = 0;                                        // 0x41003e: xor eax, eax
          position = setLo16(position, eax);                      // 0x410040: mov word [ebp+0x10], ax
          position = setHi16(position, eax);                      // 0x410044: mov word [ebp+0x12], ax
        }
      }
      if (kind === 4) {                                   // 0x410048..0x41004c: cmp dword [ebp+0x8], 0x4; jne 0x41005a
        playGameSound(0x42, 0);                              // 0x41004e..0x410057: push 0; push 0x42; call sub_408a92; add esp, 0x8
      }
      // 0x41005a..0x41006c: push [ebp+0x8]; push [ebp+0x10]; push [ebp+0xc]; ecx = this+0x914; call sub_43c563
      return this.messageLog.addMessage(text, position, kind);
    }

    // Port of sub_410110 — PseudoC-result/sub_410110.c; ghidra fcn.00410110.c; disasm 0x410110
    // __thiscall (ecx = this, s0 = clear-flag), ret 4 (0x4109f9). Per-frame update and draw of the game screen:
    // clears/blits the back buffer, prunes the selection and group lists, draws the panels, ticks the dialogs, scrolls
    // the map, updates list-1 objects, draws the sync/banner windows and handles the sync-timeout banner.
    /** Per-frame update and draw: prunes lists, draws panels, ticks dialogs, scrolls, handles sync banner. */
    runFrame(clearFlag: any): any {
      // 0x410122..0x41012d: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x68], eax (back-buffer surface)
      const var_68 = G.data_477994.getBackBuffer();
      if (clearFlag !== 0) {                                   // 0x410130..0x410134: cmp dword [ebp+0x8], 0x0; je 0x410146
        this.isMinimapTerrainReady = 0;                           // 0x410136..0x41013c: mov dword [eax+0x8fc], 0x0
      }
      // [ebp-0x64] RECT: +0x0 left [ebp-0x64], +0x4 top [ebp-0x60], +0x8 right [ebp-0x5c], +0xc bottom [ebp-0x58]
      const var_64 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      // [ebp-0xcc] DDBLTFX (0x64 bytes): dwSize at [ebp-0xcc], dwFillColor (+0x50) at [ebp-0x7c]
      // UNVERIFIED: the DDBLTFX fields not written below are stack-uninitialised in the original (zero here).
      const var_cc = zeroInit({}, 'W32_DDBLTFX');
      let eax: any = 0;                                        // 0x410146: xor eax, eax
      var_64.field_0x0 = eax;                             // 0x410148: mov [ebp-0x64], eax
      var_64.field_0x4 = eax;                             // 0x41014b: mov [ebp-0x60], eax
      var_64.field_0x8 = 0x320;                           // 0x41014e..0x410153: mov ecx, 0x320; mov [ebp-0x5c], ecx
      var_64.field_0xc = 0x17d;                           // 0x410156: mov dword [ebp-0x58], 0x17d
      var_cc.field_0x0 = 0x64;                            // 0x41015d: mov dword [ebp-0xcc], 0x64 (dwSize)
      var_cc.field_0x50 = eax;                            // 0x410167: mov [ebp-0x7c], eax (dwFillColor = 0)
      // 0x41016a..0x410184: push &bltfx; push 0x1000400 (DDBLT_COLORFILL|DDBLT_WAIT); push 0; push 0; push &rect;
      // push [ebp-0x68]; call [[ebp-0x68]+0x14] (Blt; result unused)
      var_68.blt(var_64, eax, eax, 0x1000400, var_cc);
      var_64.field_0x0 = 0;                               // 0x410187: mov dword [ebp-0x64], 0x0
      var_64.field_0x4 = 0;                               // 0x41018e: mov dword [ebp-0x60], 0x0
      var_64.field_0x8 = 0x320;                           // 0x410195: mov dword [ebp-0x5c], 0x320
      var_64.field_0xc = 0xdc;                            // 0x41019c: mov dword [ebp-0x58], 0xdc
      let ebx: any;
      for (;;) {
        // 0x4101a3..0x4101c0: push 0; push &rect; push dword [this]; push 0x17c; push 0; push [ebp-0x68];
        //                     call [[ebp-0x68]+0x1c] (BltFast)
        ebx = var_68.bltFast(0, 0x17c, this.backSurface, var_64, 0); // 0x4101c3: mov ebx, eax
        if (ebx === 0) break;                             // 0x4101c5..0x4101c7: test ebx, ebx; je 0x4101e4
        // 0x4101c9..0x4101cf: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x4109fc
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x4101d5..0x4101da: call sub_419290; mov ebx, eax
          // 0x4101dc..0x4101de: test ebx, ebx; je 0x4109fc. Nonzero falls straight to 0x4101e4 (no WASSTILLDRAWING
          // retest); zero goes to 0x4109fc, where cmp 0, 0x8876021c fails and jmp 0x4101e4. Both paths leave the loop.
          break;
        }
        // 0x4109fc..0x410a08: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x4101a3; jmp 0x4101e4
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x4101e4..0x4101f9: push 0; push 4; ecx = this+0x8b8; [ebp-0x34] = ecx; call [[ecx]] (CObList vt+0x0)
      const var_34 = this.selectionList;
      ebx = var_34.seek(4, 0);             // 0x4101fb: mov ebx, eax
      if (ebx !== 0) {                                    // 0x4101fd..0x4101ff: test ebx, ebx; jne 0x410a0d
        const esi = var_34;                               // 0x410a0d: mov esi, [ebp-0x34]
        for (;;) {
          // 0x410a10..0x410a1c: ecx = ebx; call [[ebx]+0x94]; test eax, eax; jne 0x410a81
          let removeIt: any = false;
          if (ebx.isMobileObject() !== 0) {
            // The call site pushes no args. Every vtable whose slot +0x12c is the ret-4 sub_439320 (CStaticObject family,
            // _vtables.json) has slot +0x94 = sub_4029d0, which returns 0 (0x4029d3: xor eax, eax), so this call is never
            // reached for them; every other vtable with a slot +0x12c has a ret-0 (ecx)-only target there: sub_424120
            // (CCop / CMobileObject / CCharacter / CCadillac / CCop2) or sub_461c40 (CAIPlayer) (_abi.json ret_n 0).
            const edi = ebx.getHostObject();           // 0x410a81..0x410a8b: call [[ebx]+0x12c]; mov edi, eax
            // 0x410a8d..0x410a99: ecx = edi; call [[edi]+0xdc]; test eax, eax; je 0x410aaa
            // 0x410a9b..0x410aa4: ecx = ebx; call [[ebx]+0x54]; test eax, eax; jne 0x410a1e
            if (edi.isVisible() === 0 || ebx.isAlive() === 0) {
              removeIt = true;
            }
          }
          if (removeIt) {
            esi.removeCurrent();                         // 0x410aaa..0x410aae: ecx = esi; call [[esi]+0xc]
            ebx = esi.seek(4, 0);             // 0x410ab1..0x410abb: push 0; push 4; ecx = esi; call [[esi]]; mov ebx, eax
          } else {
            ebx = esi.seek(5, 0);             // 0x410a1e..0x410a28: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
          }
          if (ebx === 0) break;                           // 0x410a2a..0x410a2e: test ebx, ebx; jne 0x410a10; jmp 0x410205
        }
      }
      // 0x410205..0x410213: [ebp-0x40] = this+0x948 (CObList[10] base); [ebp-0x3c] = 0 (byte offset)
      const var_40 = this.unitGroups;
      let var_3c: any = 0;
      do {
        // 0x41021a..0x41023a: push 0; push 4; ecx = [ebp-0x40] + [ebp-0x3c]; eax = this + [ebp-0x3c] + 0x948 (same element);
        // [ebp-0x30] = eax; [ebp-0x2c] = ecx; call [[eax]] (CObList vt+0x0)
        const var_2c = var_40[var_3c / 0x14];
        const var_30 = var_2c;
        ebx = var_2c.seek(4, 0);           // 0x41023c: mov ebx, eax
        if (ebx !== 0) {                                  // 0x41023e..0x410240: test ebx, ebx; je 0x41027c
          const edi = var_30;                             // 0x410242: mov edi, [ebp-0x30]
          const esi = var_2c;                             // 0x410245: mov esi, [ebp-0x2c]
          const var_44 = var_2c;                          // 0x410248..0x41024b: mov [ebp-0x44], ecx
          do {
            // 0x41024e..0x41025a: ecx = ebx; call [[ebx]+0x94]; test eax, eax; je 0x41026b
            // 0x41025c..0x410265: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410ac2
            if (ebx.isMobileObject() !== 0 && ebx.isAlive() === 0) {
              esi.removeCurrent();                    // 0x410ac2..0x410ac9: ecx = esi; edx = [[ebp-0x44]]; call [edx+0xc]
              ebx = esi.seek(4, 0);           // 0x410acc..0x410ad6: push 0; push 4; ecx = esi; call [[edi]]; mov ebx, eax
            } else {
              ebx = esi.seek(5, 0);           // 0x41026b..0x410275: push 0; push 5; ecx = esi; call [[edi]]; mov ebx, eax
            }
          } while (ebx !== 0);                            // 0x410ad8..0x410ae0: test ebx, ebx; je 0x41027c; jmp 0x41024e
        }
        var_3c = (var_3c + 0x14) | 0;                     // 0x41027c: add dword [ebp-0x3c], 0x14
      } while (ult(var_3c, 0xc8));                        // 0x410280..0x410287: cmp dword [ebp-0x3c], 0xc8; jb 0x41021a
      this.drawSelectionInfo();                                 // 0x410289..0x41028f: ecx = this; call sub_40a997
      this.drawCommandPanel();                                 // 0x410294..0x41029a: ecx = this; call sub_40a660
      this.drawMapView();                                 // 0x41029f..0x4102a5: ecx = this; call sub_40b914
      this.drawMinimap();                                 // 0x4102aa..0x4102b0: ecx = this; call sub_40dd60
      ebx = this.world.getLocalPlayer();              // 0x4102b5..0x4102c6: ecx = this->+0x8b4; call sub_43c184; mov ebx, eax
      // 0x4102c8..0x4102d5: ecx = ebx; call [[ebx]+0xa0]; test ax, ax; je 0x4102e2
      if ((ebx.isBribePanelEnabled() & 0xffff) !== 0) {
        this.drawBudgetPanel();                               // 0x4102d7..0x4102dd: ecx = this; call sub_40a245
      }
      this.drawMessagesAndTooltips();                                 // 0x4102e2..0x4102e8: ecx = this; call sub_40c2c2
      this.drawMenuStrip();                                 // 0x4102ed..0x4102f3: ecx = this; call sub_40c103
      eax = this.allyWindow;                           // 0x4102f8..0x4102fe: mov eax, [eax+0x944]
      if (eax !== 0) {                                    // 0x410304..0x410306: test eax, eax; je 0x41030f
        eax.drawWindow();                                  // 0x410308..0x41030a: ecx = eax; call sub_45ba83
      }
      eax = this.messageSendWindow;                           // 0x41030f..0x410315: mov eax, [eax+0xa14]
      if (eax !== 0) {                                    // 0x41031b..0x41031d: test eax, eax; je 0x410326
        eax.drawWindow();                                  // 0x41031f..0x410321: ecx = eax; call sub_45d3e0
      }
      eax = this.rankWindow;                           // 0x410326..0x41032c: mov eax, [eax+0xa20]
      if (eax !== 0) {                                    // 0x410332..0x410334: test eax, eax; je 0x41033d
        eax.drawScreen();                                  // 0x410336..0x410338: ecx = eax; call sub_460290
      }
      eax = this.moneyWindow;                           // 0x41033d..0x410343: mov eax, [eax+0xae4]
      if (eax !== 0) {                                    // 0x410349..0x41034b: test eax, eax; je 0x410354
        eax.drawWindow();                                  // 0x41034d..0x41034f: ecx = eax; call sub_462c13
      }
      eax = this.infoWindow;                           // 0x410354..0x41035a: mov eax, [eax+0xaf0]
      if (eax !== 0) {                                    // 0x410360..0x410362: test eax, eax; je 0x41036b
        eax.drawInfoWindow();                                  // 0x410364..0x410366: ecx = eax; call sub_447cb0
      }
      this.isAnimFrameDue = 0;                             // 0x41036b..0x410371: mov dword [eax+0x92c], 0x0
      this.tickSpriteAnimation();                                 // 0x41037b..0x41037d: ecx = this; call sub_409c23
      this.bloodAnimFrame = (this.bloodAnimFrame + 1) | 0;  // 0x410388: inc dword [eax+0xa30]
      // 0x41038e..0x41039e: ecx = 6; ebx = this; eax = [ebx+0xa30]; cdq; idiv ecx; mov [ebx+0xa30], edx (signed remainder)
      this.bloodAnimFrame = (this.bloodAnimFrame % 6) | 0;
      this.messageLog.expireOldMessages();                     // 0x4103a4..0x4103ac: ecx = ebx+0x914; call sub_43c6e0
      eax = readTickCount();                                 // 0x4103b1: call sub_408b87
      // 0x4103b6..0x4103c4: ecx = [ebx+0xae8] + 0x15e; cmp eax, ecx; jle 0x4103e5 (signed)
      // The idiv divisors below are sub_408d80 results, never 0: sub_408d80 returns 0xa when [app+0xe89c] <= 0, else
      // 0x3f3 / [app+0xe89c]; that field's only writers are 0x419465 (0x7e), 0x41998d (0x64) and 0x41997e
      // (0x3f3 / esi with 3 <= esi <= 10 by 0x41996b..0x419974 and the >= 0x65 store @0x419957, i.e. 0x65..0x151;
      // 0x419948 / 0x419957 are overwritten at 0x41997e with no call in between, only the local idiv @0x419963 reads
      // them), so 0x3f3 / field is >= 3 and every divisor is >= 3.
      if (!((eax | 0) <= ((this.lastEdgeScrollTick + 0x15e) | 0))) {
        // 0x4103c6..0x4103dd: push 0xc8; ecx = [0x477994]; call sub_408d80; ecx = eax; pop eax; cdq; idiv ecx;
        // mov [ebx+0xaec], eax
        const d0 = G.data_477994.getTicksPerSecond();
        this.edgeScrollSpeed = idiv32(0xc8, d0, 0x4103db);
        // 0x4103e3: jmp 0x410447
      } else {
        // 0x4103e5..0x4103fa: push 0xc8; ecx = [0x477994]; call sub_408d80; ecx = eax; pop eax; cdq; idiv ecx
        const d1 = G.data_477994.getTicksPerSecond();
        eax = idiv32(0xc8, d1, 0x4103fa);
        // 0x4103fc..0x410408: ecx = this+0xaec; add [ecx], eax
        this.edgeScrollSpeed = (this.edgeScrollSpeed + eax) | 0;
        // 0x41040a..0x410422: push 0x3e8; [ebp-0x14] = ecx; ecx = [0x477994]; call sub_408d80; ecx = eax; pop eax; cdq; idiv ecx
        const d2 = G.data_477994.getTicksPerSecond();
        eax = idiv32(0x3e8, d2, 0x410422);
        // 0x410424..0x410429: ecx = [ebp-0x14]; cmp eax, [ecx]; jge 0x410447 (signed)
        if (!(eax >= this.edgeScrollSpeed)) {
          // 0x41042b..0x410445: push 0x3e8; ecx = [0x477994]; call sub_408d80; ecx = eax; pop eax; cdq; idiv ecx;
          // ecx = [ebp-0x14]; mov [ecx], eax
          const d3 = G.data_477994.getTicksPerSecond();
          this.edgeScrollSpeed = idiv32(0x3e8, d3, 0x410440);
        }
      }
      // 0x410447..0x41045d: xor ecx, ecx; cmp dword [eax+0x924], ecx; jns 0x41045f; cmp dword [eax+0x928], ecx; js 0x410470
      if (this.edgeScrollDirX >= 0 || this.edgeScrollDirY >= 0) {
        this.lastEdgeScrollTick = readTickCount() | 0;            // 0x41045f..0x41046a: call sub_408b87; mov [ecx+0xae8], eax
      }
      // 0x410470..0x410485: ecx = [eax+0x924]; test ecx, ecx; je 0x41048a; cmp ecx, 0x1; je 0x4104b7; jmp 0x41053e
      let ecx: any = this.edgeScrollDirX;
      if (ecx === 0) {
        // 0x41048a..0x410496: ecx = [eax+0xaec]; sub [eax+0x8ac], ecx
        this.scrollX = (this.scrollX - this.edgeScrollSpeed) | 0;
        // 0x41049c..0x4104a6: ecx = [eax+0x8ac]; xor edx, edx; cmp ecx, edx; jns 0x41053e
        if (this.scrollX < 0) {
          this.scrollX = 0;                         // 0x4104ac: mov [eax+0x8ac], edx
        }
      } else if (ecx === 1) {
        // 0x4104b7..0x4104c2: ecx = [eax+0xaec]; eax = this+0x8ac; add [eax], ecx
        this.scrollX = (this.scrollX + this.edgeScrollSpeed) | 0;
        // 0x4104c4..0x4104d5: [ebp-0x10] = &this->+0x8b4; [ebp-0xc] = &this->+0x8ac (local aliases)
        // 0x4104d8..0x4104dd: ecx = this->+0x8b4; call sub_414cd0; cwde
        let t0: any = lo16s(this.world.getMapWidth());
        // 0x4104df..0x4104eb: ecx = this->+0x8b4; call sub_414cf0; mov ecx, eax; movsx ecx, cx
        let t1: any = lo16s(this.world.getMapHeight());
        // 0x4104ee..0x4104fe: pop eax; add eax, ecx; imul eax, [0x476b10]; sub eax, [this+0x908]
        eax = (Math.imul((t0 + t1) | 0, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
        // 0x410504..0x410509: edx = [ebp-0xc]; cmp eax, [edx]; jge 0x41053e (signed)
        if (!(eax >= this.scrollX)) {
          t0 = lo16s(this.world.getMapWidth());    // 0x41050b..0x410515: ecx = this->+0x8b4; call sub_414cd0; cwde
          t1 = lo16s(this.world.getMapHeight());    // 0x410517..0x410523: call sub_414cf0; movsx ecx, cx
          // 0x410526..0x41053c: add eax, ecx; imul eax, [0x476b10]; sub eax, [this+0x908]; mov [edx], eax
          this.scrollX = (Math.imul((t0 + t1) | 0, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
        }
      }
      // 0x41053e..0x410553: ecx = [eax+0x928]; test ecx, ecx; je 0x410558; cmp ecx, 0x1; je 0x41058b; jmp 0x410612
      ecx = this.edgeScrollDirY;
      if (ecx === 0) {
        // 0x410558..0x410564: ecx = [eax+0xaec]; sub [eax+0x8b0], ecx
        this.scrollY = (this.scrollY - this.edgeScrollSpeed) | 0;
        // 0x41056a..0x41057a: ecx = [eax+0x8b0]; edx = [0x476b04]; neg edx; cmp ecx, edx; jge 0x410612 (signed)
        const edx = (-ro_i32(0x476b04)) | 0;
        if (this.scrollY < edx) {
          this.scrollY = edx;                       // 0x410580: mov [eax+0x8b0], edx
        }
      } else if (ecx === 1) {
        // 0x41058b..0x410596: ecx = [eax+0xaec]; eax = this+0x8b0; add [eax], ecx
        this.scrollY = (this.scrollY + this.edgeScrollSpeed) | 0;
        // 0x410598..0x4105a9: [ebp-0x8] = &this->+0x8b4; [ebp-0x4] = &this->+0x8b0 (local aliases)
        // 0x4105ac..0x4105b1: ecx = this->+0x8b4; call sub_414cd0; cwde
        let t0: any = lo16s(this.world.getMapWidth());
        // 0x4105b3..0x4105bf: call sub_414cf0; mov ecx, eax; movsx ecx, cx
        let t1: any = lo16s(this.world.getMapHeight());
        // 0x4105c2..0x4105d2: pop eax; add eax, ecx; imul eax, [0x476b14]; sub eax, [this+0x90c]
        eax = (Math.imul((t0 + t1) | 0, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
        // 0x4105d8..0x4105dd: edx = [ebp-0x4]; cmp eax, [edx]; jge 0x410612 (signed)
        if (!(eax >= this.scrollY)) {
          t0 = lo16s(this.world.getMapWidth());    // 0x4105df..0x4105e9: call sub_414cd0; cwde
          t1 = lo16s(this.world.getMapHeight());    // 0x4105eb..0x4105f7: call sub_414cf0; movsx ecx, cx
          // 0x4105fa..0x410610: add eax, ecx; imul eax, [0x476b14]; sub eax, [this+0x90c]; mov [edx], eax
          this.scrollY = (Math.imul((t0 + t1) | 0, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
        }
      }
      // 0x410612..0x410624: push 0; push 4; push 1; ecx = this->+0x8b4; call sub_43aef0 (ret 4: pops the 1 @0x410616)
      const esi = this.world.getCategoryList(1);     // 0x410629: mov esi, eax
      // 0x41062b..0x41062f: ecx = esi; call [[esi]] (CObList vt+0x0). Stack-sharing (§7a): its two arguments are the
      // leftover pushes 0x410614 (4) and 0x410612 (0) (same pattern as the proven sites of _abi.md §8; this site is not
      // listed there because sub_410110 has indirect pops; those are settled at 0x410a8b and 0x410a56 below).
      ebx = esi.seek(4, 0);                   // 0x410631: mov ebx, eax
      if (ebx !== 0) {                                    // 0x410633..0x410635: test ebx, ebx; jne 0x410a33
        // 0x410a33..0x410a48: edi = &this->+0x92c; [ebp-0x38] = &this->+0x1c (local aliases)
        do {
          // 0x410a4b..0x410a56: push [this+0x92c]; push [this+0x1c]; ecx = ebx; call [[ebx]+0x150]
          // World list 1 holds only CCharacter / CCadillac: its only insertion is sub_43ae61(world, this, 1) @0x42a4f1..0x42a4f9
          // in sub_42a477, which is slot +0x24 of exactly those two vtables (0x485320, 0x48563c) and has no direct call;
          // the other variable-index insert (0x402f87..0x402f91) uses k = 7..11 and every other sub_43aef0(.., 1) site
          // only iterates. Their slot +0x150 targets sub_42e660 / sub_42f494 both take (ecx, s0, s1) and `ret 8`, so both
          // pushes are consumed.
          ebx.advanceAnimation(this.sprites, this.isAnimFrameDue);
          ebx = esi.seek(5, 0);               // 0x410a5c..0x410a66: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
        } while (ebx !== 0);                              // 0x410a68..0x410a6c: test ebx, ebx; jne 0x410a4b; jmp 0x41063b
      }
      // 0x41063b..0x410654: push this->+0x8b4; ecx = [0x477994]; call sub_414e50; ecx = eax; call sub_460be4
      G.data_477994.getStats().recordSamples(this.world);
      // [ebp-0x50] HDC out-param of GetDC (§4)
      const var_50 = localRef(0);
      L_410981: {
        // 0x410659..0x410666: cmp dword [eax+0xa3c], 0x0; je 0x410822
        if (this.isSyncWindowShown !== 0) {
          // 0x41066c..0x410683: ecx = this->+0x8b4; call sub_414ba0; cmp al, byte [this+0xa34]; jne 0x410694
          // 0x410685..0x410692: ecx = [0x477994]; call sub_414e70; test eax, eax; je 0x4106bf
          if ((this.world.getSyncPhase() & 0xff) !== this.syncPhaseSnapshot || G.data_477994.hasInfoWindow() !== 0) {
            // 0x410694..0x41069e: cmp dword [eax+0x10], 0x0; jne 0x4106af
            if (this.syncSurface === 0) {
              this.isSyncWindowShown = 0;                     // 0x4106a0: mov dword [eax+0xa3c], 0x0
            } else {
              this.releaseSyncWindow();                         // 0x4106af..0x4106b5: ecx = this; call sub_40f290
            }
            break L_410981;                               // 0x4106aa / 0x4106ba: jmp 0x410981
          }
          // 0x4106bf..0x4106c9: cmp dword [eax+0x10], 0x0; jne 0x4106d2
          if (this.syncSurface === 0) {
            this.loadSyncWindow();                           // 0x4106cb..0x4106cd: ecx = eax; call sub_40ff60
          }
          var_64.field_0x0 = 0;                           // 0x4106d2..0x4106d4: xor ecx, ecx; mov [ebp-0x64], ecx
          var_64.field_0x4 = 0;                           // 0x4106d7: mov [ebp-0x60], ecx
          var_64.field_0x8 = 0x190;                       // 0x4106da: mov dword [ebp-0x5c], 0x190
          var_64.field_0xc = 0xf4;                        // 0x4106e1: mov dword [ebp-0x58], 0xf4
          // 0x4106e8..0x410706: push 0x10; push &rect; push [this+0x10]; push 0x64; push 0xc8; push [ebp-0x68];
          //                     call [[ebp-0x68]+0x1c] (BltFast; result unused)
          var_68.bltFast(0xc8, 0x64, this.syncSurface, var_64, 0x10);
          // 0x410709..0x410716: call sub_408b87; mov edi, eax; sub edi, [this+0xa38]
          let edi: any = (readTickCount() - this.syncWaitStartTick) | 0;
          // 0x41071c..0x410728: eax = edi; ecx = 0xea60; cdq; idiv ecx; ebx = eax + 1
          ebx = (((edi / 0xea60) | 0) + 1) | 0;
          // 0x410729..0x410737: edx = edi; eax = edx*0x64; ecx = ebx*0xea60; cdq; idiv ecx
          eax = idiv32(Math.imul(edi, 0x64), Math.imul(ebx, 0xea60), 0x410737);
          edi = eax;                                      // 0x410739: mov edi, eax
          if (eax > 0x64) {                               // 0x41073b..0x410742: ecx = 0x64; cmp eax, ecx; jle 0x410746
            edi = 0x64;                                   // 0x410744: mov edi, ecx
          }
          if (edi < 0) {                                  // 0x410746..0x41074a: xor eax, eax; cmp edi, eax; jns 0x41074e
            edi = 0;                                      // 0x41074c: mov edi, eax
          }
          // 0x41074e..0x41075d: ecx = [this+0xa30] * 0x3c; mov [ebp-0x64], ecx
          ecx = Math.imul(this.bloodAnimFrame, 0x3c);
          var_64.field_0x0 = ecx;
          var_64.field_0x8 = (ecx + 0x3c) | 0;            // 0x410760..0x410763: add ecx, 0x3c; mov [ebp-0x5c], ecx
          var_64.field_0x4 = 0;                           // 0x410766: mov dword [ebp-0x60], 0x0
          // 0x41076d..0x41077b: eax = edi*0xd2; ecx = 0x64; cdq; idiv ecx
          eax = (Math.imul(edi, 0xd2) / 0x64) | 0;
          let var_54: any = eax;                               // 0x41077d: mov [ebp-0x54], eax
          var_64.field_0xc = eax;                         // 0x410780: mov [ebp-0x58], eax
          // 0x410783..0x41079f: push 0x11; push &rect; ebx = this; push [ebx+0x14]; esi = 0xd2 - eax; [ebp-0x54] = esi;
          // esi += 0x7f; push esi; push 0xd0; push [ebp-0x68]; call [[ebp-0x68]+0x1c] (BltFast; result unused)
          var_54 = (0xd2 - eax) | 0;
          var_68.bltFast(0xd0, (var_54 + 0x7f) | 0, this.bloodSurface, var_64, 0x11);
          // 0x4107b0..0x4107cd: push 0x11; push &rect; push [ebx+0x14]; push [ebp-0x54] + 0x7f; push 0x214;
          // push [ebp-0x68]; call [[ebp-0x68]+0x1c] (BltFast; result unused)
          var_68.bltFast(0x214, (var_54 + 0x7f) | 0, this.bloodSurface, var_64, 0x11);
          // 0x4107d0..0x4107e1: push &[ebp-0x50]; push [ebp-0x68]; call [[ebp-0x68]+0x44] (GetDC); test eax, eax; jne 0x4109f3
          eax = var_68.getDC(var_50);
          if (eax !== 0) {
            return eax;                                   // 0x4109f3: eax = GetDC result
          }
          // 0x4107e7..0x41080a: push 0x64; push 2; push 0xfa; push 0xd7; push 0x190; push this+0xa94; push [ebp-0x50];
          // ecx = this; call sub_40f126 (ret 0x1c; ecx not read)
          drawShadowedText(var_50.get(), this.syncWindowText, 0x190, 0xd7, 0xfa, 2, 0x64);
          // 0x41080f..0x41081a: push [ebp-0x50]; push [ebp-0x68]; call [[ebp-0x68]+0x68] (ReleaseDC)
          eax = var_68.releaseDC(var_50.get());
          return eax;                                     // 0x41081d: jmp 0x4109f3 (eax = ReleaseDC result)
        }
        // 0x410822..0x41083f: ecx = [this+0xa40]; test ecx, ecx; jne 0x410845; cmp dword [this+0xa3c], 0x0; jne 0x410845;
        // cmp dword [this+0x10], 0x0; jne 0x410a71
        ecx = this.isBannerShown;
        if (ecx === 0 && this.isSyncWindowShown === 0 && this.syncSurface !== 0) {
          this.releaseSyncWindow();                             // 0x410a71..0x410a77: ecx = this; call sub_40f290; jmp 0x410953
        } else if (ecx !== 0) {                           // 0x410845..0x410847: test ecx, ecx; je 0x410953
          // 0x41084d..0x410851: cmp dword [eax+0x10], 0x0; jne 0x41085a
          if (this.syncSurface === 0) {
            this.loadSyncWindow();                           // 0x410853..0x410855: ecx = eax; call sub_40ff60
          }
          var_64.field_0x0 = 0;                           // 0x41085a..0x41085c: xor eax, eax; mov [ebp-0x64], eax
          var_64.field_0x4 = 0;                           // 0x41085f: mov [ebp-0x60], eax
          var_64.field_0x8 = 0x190;                       // 0x410862..0x410867: mov ecx, 0x190; mov [ebp-0x5c], ecx
          var_64.field_0xc = 0xf4;                        // 0x41086a: mov dword [ebp-0x58], 0xf4
          // 0x410871..0x41088f: push 0x10; push &rect; ebx = this; push [ebx+0x10]; push 0x64; push 0xc8; push [ebp-0x68];
          // esi = [ebp-0x68]; call [[esi]+0x1c] (BltFast; result unused)
          const esi2 = var_68;
          esi2.bltFast(0xc8, 0x64, this.syncSurface, var_64, 0x10);
          // [ebp-0x4c] double out-param of CPlayer vt+0xf8 (sub_432691 stores a qword there and returns the pointer)
          const var_4c = localRef(0);
          // 0x410892..0x41089c: push &[ebp-0x4c]; ecx = [ebx+0x8b4]; call sub_43c184
          const plr = this.world.getLocalPlayer();
          const p = plr.getFbiRaidProgress(var_4c);        // 0x4108a1..0x4108a5: ecx = eax; call [[ecx]+0xf8]
          // 0x4108ab..0x4108ad: fld qword [eax]; fmul qword [0x4770cc] (210.0)
          const st0 = mul(fromDouble(p.get()), fromDouble(ro_f64(0x4770cc)));
          eax = crtFtol(st0);                          // 0x4108b3: call sub_469efb (ST0 -> int32, chop)
          let var_54: any = eax;                               // 0x4108b8: mov [ebp-0x54], eax
          // 0x4108bb..0x4108c4: ecx = [ebx+0xa30] * 0x3c; mov [ebp-0x64], ecx
          ecx = Math.imul(this.bloodAnimFrame, 0x3c);
          var_64.field_0x0 = ecx;
          var_64.field_0x8 = (ecx + 0x3c) | 0;            // 0x4108c7..0x4108ca: add ecx, 0x3c; mov [ebp-0x5c], ecx
          var_64.field_0x4 = 0;                           // 0x4108cd: mov dword [ebp-0x60], 0x0
          var_64.field_0xc = eax;                         // 0x4108d4: mov [ebp-0x58], eax
          // 0x4108d7..0x4108f6: push 0x11; push &rect; push [ebx+0x14]; edx = 0xd2 - eax; [ebp-0x54] = edx; edx += 0x7f;
          // push edx; push 0xd0; push esi; call [[esi]+0x1c] (BltFast; result unused)
          var_54 = (0xd2 - eax) | 0;
          esi2.bltFast(0xd0, (var_54 + 0x7f) | 0, this.bloodSurface, var_64, 0x11);
          // 0x4108f9..0x410911: push 0x11; push &rect; push [ebx+0x14]; push [ebp-0x54] + 0x7f; push 0x214; push esi;
          // call [[esi]+0x1c] (BltFast; result unused)
          esi2.bltFast(0x214, (var_54 + 0x7f) | 0, this.bloodSurface, var_64, 0x11);
          // 0x410914..0x410920: push &[ebp-0x50]; push esi; call [[esi]+0x44] (GetDC); test eax, eax; jne 0x410953
          if (esi2.getDC(var_50) === 0) {
            // 0x410922..0x410945: push 0x64; push 2; push 0xfa; push 0xd7; push 0x190; push this+0xa44; push [ebp-0x50];
            // ecx = this; call sub_40f126 (ret 0x1c; ecx not read)
            drawShadowedText(var_50.get(), this.bannerText, 0x190, 0xd7, 0xfa, 2, 0x64);
            // 0x41094a..0x410950: push [ebp-0x50]; push esi; call [[esi]+0x68] (ReleaseDC; result overwritten below)
            esi2.releaseDC(var_50.get());
          }
        }
        // 0x410953..0x410970: ecx = this->+0x8b4; call sub_414ba0; cmp al, byte [this+0xa34]; jne 0x410981
        // 0x410972..0x41097f: ecx = [0x477994]; call sub_414e70; test eax, eax; je 0x4109ab
        if ((this.world.getSyncPhase() & 0xff) !== this.syncPhaseSnapshot || G.data_477994.hasInfoWindow() !== 0) {
          break L_410981;
        }
        eax = readTickCount();                               // 0x4109ab: call sub_408b87
        // 0x4109b0..0x4109c4: edx = [this+0xa38] + 0x1388; cmp eax, edx; jle 0x4109f3 (signed)
        if ((eax | 0) <= ((this.syncWaitStartTick + 0x1388) | 0)) {
          return eax;                                     // 0x4109f3: eax = sub_408b87 result
        }
        this.isSyncWindowShown = 1;                           // 0x4109c6: mov dword [ecx+0xa3c], 0x1
        // 0x4109d0..0x4109d9: push 0x51; push 5; ecx = 0x4a0cc0 (string table); call sub_467000
        eax = G.data_4a0cc0.getString(5, 0x51);
        // 0x4109de..0x4109f0: push eax; push this+0xa94; call sub_469210 (strcpy); add esp, 0x8
        // UNVERIFIED: original can overflow +0xa94 (char[0x50]) here (decision X8: unbounded strcpy)
        eax = strcpy(this.syncWindowText, eax);
        return eax;                                       // 0x4109f3: eax = strcpy result (this+0xa94)
      }
      // 0x410981..0x41098c: call sub_408b87; mov [ecx+0xa38], eax
      this.syncWaitStartTick = readTickCount() >>> 0;
      // 0x410992..0x410998: ecx = this->+0x8b4; call sub_414ba0
      eax = this.world.getSyncPhase();
      this.syncPhaseSnapshot = eax & 0xff;                    // 0x41099d..0x4109a3: mov byte [ecx+0xa34], al
      return eax;                                         // 0x4109a9: jmp 0x4109f3 (eax = sub_414ba0 result)
    }

    // Port of sub_411f84 — PseudoC-result/sub_411f84.c; ghidra fcn.00411f84.c; disasm 0x411f84
    // __thiscall (ecx = this CGameScreen, s0 = mouse x dword, s1 = mouse y dword; only the low words are read with
    // movzx), ret 8. Returns 0, or 1 when the CInfoWindow could not be created/initialised (0x412439).
    /** Left-click handler for HUD, minimap and map; returns 1 if the info window failed, else 0. */
    onLeftButtonDown(mouseX: any, mouseY: any): any {
      const var_14c = this.world.getLocalPlayer();                        // 0x411f92..0x411f9d: ecx = this->+0x8b4; call sub_43c184
      let var_138: any = 1;                                                    // 0x411fa3: mov [ebp-0x138], 0x1
      const esi_940 = this.hoveredMenuButton;                                    // 0x411fad: mov esi, [edi+0x940]

      // Shared tail 0x412421: esi = CInfoWindow (or 0); delete it and return 1.
      const tail_412421 = (esi: any) => {
        if (esi) {                                                        // 0x412421..0x412423: test esi, esi; je 0x412439
          if (esi) {                                                      // 0x412425..0x412427: test esi, esi; je 0x412439
            esi.releaseSurface();                                              // 0x412429..0x41242b: ecx = esi; call sub_447bf4
            crtOperatorDelete(esi);                                              // 0x412430..0x412436: push esi; call sub_46af0c (operator delete)
          }
        }
        return 1;                                                         // 0x412439: mov eax, 0x1
      };

      // Shared tail 0x412884: no command selected (+0x8e0 == -1) — scroll the map view to the clicked cell.
      const tail_412884 = (var_150: any) => {
        playGameSound(0, 0);                                                 // 0x412884..0x412888: push 0; push 0; call sub_408a92
        this.centerViewOnCell(var_150);                                         // 0x41288d..0x412895: push [ebp-0x150]; ecx = edi; call sub_409fe7
        // 0x41289a: add esp, 0x8 (sub_408a92 args)
        return 0;                                                         // 0x41289d: jmp 0x412007 (xor eax, eax)
      };

      // Shared tail 0x412ee7: clear the pending command and look up the object at the target cell.
      const tail_412ee7 = (var_150: any) => {
        this.armedButtonIndex = -1;                                             // 0x412ee7: mov word [edi+0x8e0], 0xffff
        // 0x412ef0..0x412efc: push [ebp-0x150]; ecx = this->+0x8b4; call sub_43ab00
        const eax = this.world.getCellObjectId(var_150);
        // 0x412f01..0x412f0d: push eax; ecx = this->+0x8b4; call [vt+0x4]; mov [edi+0xa28], eax
        this.markedObject = this.world.getObjectById(eax);
        this.markerAnimFrame = 0;                                              // 0x412f13: mov dword [edi+0xa24], 0x0
        return 0;                                                         // 0x412f1d: jmp 0x412007
      };

      // 0x411fb3..0x411fc3: ecx = &this->+0xaf0; edx = [ecx]; test edx, edx; je 0x412f22
      if (this.infoWindow) {
        // 0x411fc9..0x411fd8: push s1; push s0; ecx = edx; call sub_448010; test eax, eax; je 0x412007
        if (this.infoWindow.handleClick(mouseX, mouseY) !== 0) {
          if (this.infoWindow) {                                          // 0x411fda..0x411fe4: ecx = [eax]; test ecx, ecx; je 0x411ffb
            this.infoWindow.releaseSurface();                                  // 0x411fe6: call sub_447bf4
            crtOperatorDelete(this.infoWindow);                                  // 0x411feb..0x411ff8: push dword [eax]; call sub_46af0c
          }
          this.infoWindow = 0;                                            // 0x411ffb..0x412001: mov dword [eax], 0x0
        }
        return 0;                                                         // 0x412007: xor eax, eax
      }
      // 0x412f22..0x412f29: cmp dword [edi+0x944], 0x0; jne 0x412012
      if (this.allyWindow !== 0) {
        // 0x412012..0x41202a: push s1; push s0; ecx = [edi+0x944]; call sub_45bd30; test eax, eax; je 0x412007
        if (this.allyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.allyWindow) {                                          // 0x41202c..0x412033: test ecx, ecx; je 0x412047
            this.allyWindow.destroyAllyWin();                                  // 0x412035: call sub_45b970
            crtOperatorDelete(this.allyWindow);                                  // 0x41203a..0x412044: push dword [eax]; call sub_46af0c
          }
          this.allyWindow = 0;                                            // 0x412047..0x41204a: mov dword [eax], 0x0
        }
        return 0;                                                         // 0x412050: jmp 0x412007
      }
      // 0x412f2f..0x412f36: cmp dword [edi+0xa14], 0x0; jne 0x412052
      if (this.messageSendWindow !== 0) {
        // 0x412052..0x41206a: push s1; push s0; ecx = [edi+0xa14]; call sub_45d686; test eax, eax; je 0x412007
        if (this.messageSendWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.messageSendWindow) {                                          // 0x41206c..0x412073: test ecx, ecx; je 0x412087
            this.messageSendWindow.destroyMessSend();                                  // 0x412075: call sub_45d2c8
            crtOperatorDelete(this.messageSendWindow);                                  // 0x41207a..0x412084: push dword [eax]; call sub_46af0c
          }
          this.messageSendWindow = 0;                                            // 0x412087..0x41208a: mov dword [eax], 0x0
        }
        return 0;                                                         // 0x412090: jmp 0x412007
      }
      // 0x412f3c..0x412f43: cmp dword [edi+0xa20], 0x0; jne 0x412095
      if (this.rankWindow !== 0) {
        // 0x412095..0x4120ad: push s1; push s0; ecx = [edi+0xa20] (not read by the callee, _abi.json params (s0, s1));
        // call sub_4603a2; test eax, eax; je 0x412007
        if (handleGameRankClick(mouseX, mouseY) !== 0) {
          if (this.rankWindow) {                                          // 0x4120b3..0x4120ba: test ecx, ecx; je 0x4120ce
            this.rankWindow.releaseSurface();                                  // 0x4120bc: call sub_4601c5
            crtOperatorDelete(this.rankWindow);                                  // 0x4120c1..0x4120cb: push dword [eax]; call sub_46af0c
          }
          this.rankWindow = 0;                                            // 0x4120ce..0x4120d1: mov dword [eax], 0x0
        }
        return 0;                                                         // 0x4120d7: jmp 0x412007
      }
      // 0x412f49..0x412f50: cmp dword [edi+0xae4], 0x0; jne 0x4120dc
      if (this.moneyWindow !== 0) {
        // 0x4120dc..0x4120f4: push s1; push s0; ecx = [edi+0xae4]; call sub_4630a8; test eax, eax; je 0x412007
        if (this.moneyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.moneyWindow) {                                          // 0x4120fa..0x412101: test ecx, ecx; je 0x412115
            this.moneyWindow.destroyMoneyWin();                                  // 0x412103: call sub_462b30
            crtOperatorDelete(this.moneyWindow);                                  // 0x412108..0x412112: push dword [eax]; call sub_46af0c
          }
          this.moneyWindow = 0;                                            // 0x412115..0x412118: mov dword [eax], 0x0
        }
        return 0;                                                         // 0x41211e: jmp 0x412007
      }

      const x = lo16u(mouseX);                                                // movzx word [ebp+0x8] (0x412f56 and later)
      const y = lo16u(mouseY);                                                // movzx word [ebp+0xc] (0x412f6a and later)
      // 0x412f56..0x412f7c: box 0x476be8 {5, 0, 55, 13} (signed compares jl/jg/jl/jle)
      if (x >= ro_i32(0x476be8) && x <= ro_i32(0x476bf0) && y >= ro_i32(0x476bec) && y <= ro_i32(0x476bf4)) {
        // 0x412123..0x412127: xor ecx, ecx; cmp esi, ecx; jns 0x412007
        if (esi_940 >= 0) {
          return 0;
        }
        this.hoveredMenuButton = 0;                                              // 0x41212d: mov dword [edi+0x940], ecx (0)
        return 0;                                                         // 0x412133: jmp 0x412007
      }

      const edx = -1;                                                     // 0x412f82: mov edx, 0xffffffff
      // 0x412f87..0x412f90: cmp esi, edx; mov eax, 0x1; jg 0x412f92; mov al, ah (eax = 0)
      const eax_flag = (esi_940 > edx) ? 1 : 0;
      // 0x412f92: jle 0x412fbc (flags of cmp esi, edx); 0x412f94..0x412fb6: box 0x476c58 {5, 18, 96, 32}
      if (esi_940 > edx && x >= ro_i32(0x476c58) && x <= ro_i32(0x476c60) && y >= ro_i32(0x476c5c) && y <= ro_i32(0x476c64)) {
        // 0x412138
        this.hoveredMenuButton = edx;                                            // 0x412138: mov [edi+0x940], edx
        if (this.allyWindow) {                                            // 0x41213e..0x41214b: test ecx, ecx; je 0x41216c
          if (this.allyWindow) {                                          // 0x41214d..0x41214f: test ecx, ecx; je 0x412163
            this.allyWindow.destroyAllyWin();                                  // 0x412151: call sub_45b970
            crtOperatorDelete(this.allyWindow);                                  // 0x412156..0x412160: push dword [eax]; call sub_46af0c
          }
          this.allyWindow = 0;                                            // 0x412163..0x412166: mov dword [eax], 0x0
        }
        let ebx: any = zeroInit(crtOperatorNew(0x20), 'C45b796');                  // 0x41216c..0x412176: push 0x20; call sub_46a378 (X2)
        if (ebx) {                                                        // 0x412178..0x41217a: test ebx, ebx; je 0x41218b
          ebx = ebx.initAllyWin(this.world);                         // 0x41217c..0x412189: push [edi+0x8b4]; ecx = ebx; call sub_45b796
        }
        this.allyWindow = ebx;                                            // 0x41218b..0x412191: mov [ecx], ebx
        if (!ebx) {                                                       // 0x412193..0x412198: test ebx, ebx; je 0x412007
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();                            // 0x41219e..0x4121a4: ecx = [0x477994]; call sub_407820
        // 0x4121a9..0x4121b6: push eax; ecx = [edi+0x944]; call sub_45b9d4; test eax, eax; jne 0x412007
        if (this.allyWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.allyWindow) {                                            // 0x4121bc..0x4121c3: test ecx, ecx; je 0x4121d7
          this.allyWindow.destroyAllyWin();                                    // 0x4121c5: call sub_45b970
          crtOperatorDelete(this.allyWindow);                                    // 0x4121ca..0x4121d4: push dword [eax]; call sub_46af0c
        }
        this.allyWindow = 0;                                              // 0x4121d7..0x4121da: mov dword [eax], 0x0
        return 0;                                                         // 0x4121e0: xor eax, eax
      }
      // 0x412fbc..0x412fe2: test eax, eax; je; box 0x476c78 {5, 48, 96, 62}
      if (eax_flag !== 0 && x >= ro_i32(0x476c78) && x <= ro_i32(0x476c80) && y >= ro_i32(0x476c7c) && y <= ro_i32(0x476c84)) {
        // 0x4121eb
        this.hoveredMenuButton = edx;                                            // 0x4121eb: mov [edi+0x940], edx
        if (this.rankWindow) {                                            // 0x4121f1..0x4121fe: test ecx, ecx; je 0x41221f
          if (this.rankWindow) {                                          // 0x412200..0x412202: test ecx, ecx; je 0x412216
            this.rankWindow.releaseSurface();                                  // 0x412204: call sub_4601c5
            crtOperatorDelete(this.rankWindow);                                  // 0x412209..0x412213: push dword [eax]; call sub_46af0c
          }
          this.rankWindow = 0;                                            // 0x412216..0x412219: mov dword [eax], 0x0
        }
        let ebx: any = zeroInit(crtOperatorNew(0x1c), 'C45fd50');                  // 0x41221f..0x412229: push 0x1c; call sub_46a378 (X2)
        if (ebx) {                                                        // 0x41222b..0x41222d: test ebx, ebx; je 0x41223e
          ebx = ebx.initGameRank(this.world);                         // 0x41222f..0x41223c: push [edi+0x8b4]; ecx = ebx; call sub_45fd50
        }
        this.rankWindow = ebx;                                            // 0x41223e..0x412244: mov [ecx], ebx
        if (!ebx) {                                                       // 0x412246..0x41224b: test ebx, ebx; je 0x412007
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();                            // 0x412251..0x412257: ecx = [0x477994]; call sub_407820
        // 0x41225c..0x412269: push eax; ecx = [edi+0xa20]; call sub_4601e0; test eax, eax; jne 0x412007
        if (this.rankWindow.openScreen(eax) !== 0) {
          return 0;
        }
        if (this.rankWindow) {                                            // 0x41226f..0x412276: test ecx, ecx; je 0x41228a
          this.rankWindow.releaseSurface();                                    // 0x412278: call sub_4601c5
          crtOperatorDelete(this.rankWindow);                                    // 0x41227d..0x412287: push dword [eax]; call sub_46af0c
        }
        this.rankWindow = 0;                                              // 0x41228a..0x41228d: mov dword [eax], 0x0
        return 0;                                                         // 0x412293: xor eax, eax
      }
      // 0x412fe8..0x41300e: test eax, eax; je; box 0x476c68 {5, 33, 96, 47}
      if (eax_flag !== 0 && x >= ro_i32(0x476c68) && x <= ro_i32(0x476c70) && y >= ro_i32(0x476c6c) && y <= ro_i32(0x476c74)) {
        // 0x41229e
        this.hoveredMenuButton = edx;                                            // 0x41229e: mov [edi+0x940], edx
        if (this.messageSendWindow) {                                            // 0x4122a4..0x4122b1: test ecx, ecx; je 0x4122d2
          if (this.messageSendWindow) {                                          // 0x4122b3..0x4122b5: test ecx, ecx; je 0x4122c9
            this.messageSendWindow.destroyMessSend();                                  // 0x4122b7: call sub_45d2c8
            crtOperatorDelete(this.messageSendWindow);                                  // 0x4122bc..0x4122c6: push dword [eax]; call sub_46af0c
          }
          this.messageSendWindow = 0;                                            // 0x4122c9..0x4122cc: mov dword [eax], 0x0
        }
        let ebx: any = zeroInit(crtOperatorNew(0x20), 'C45d146');                  // 0x4122d2..0x4122dc: push 0x20; call sub_46a378 (X2)
        if (ebx) {                                                        // 0x4122de..0x4122e0: test ebx, ebx; je 0x4122f1
          ebx = ebx.initMessSend(this.world);                         // 0x4122e2..0x4122ef: push [edi+0x8b4]; ecx = ebx; call sub_45d146
        }
        this.messageSendWindow = ebx;                                            // 0x4122f1..0x4122f7: mov [ecx], ebx
        if (!ebx) {                                                       // 0x4122f9..0x4122fe: test ebx, ebx; je 0x412007
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();                            // 0x412304..0x41230a: ecx = [0x477994]; call sub_407820
        // 0x41230f..0x41231c: push eax; ecx = [edi+0xa14]; call sub_45d330; test eax, eax; jne 0x412007
        if (this.messageSendWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.messageSendWindow) {                                            // 0x412322..0x412329: test ecx, ecx; je 0x41233d
          this.messageSendWindow.destroyMessSend();                                    // 0x41232b: call sub_45d2c8
          crtOperatorDelete(this.messageSendWindow);                                    // 0x412330..0x41233a: push dword [eax]; call sub_46af0c
        }
        this.messageSendWindow = 0;                                              // 0x41233d..0x412340: mov dword [eax], 0x0
        return 0;                                                         // 0x412346: xor eax, eax
      }
      // 0x413014..0x41303a: test eax, eax; je; box 0x476c88 {5, 63, 96, 77}
      if (eax_flag !== 0 && x >= ro_i32(0x476c88) && x <= ro_i32(0x476c90) && y >= ro_i32(0x476c8c) && y <= ro_i32(0x476c94)) {
        // 0x412351
        this.hoveredMenuButton = edx;                                            // 0x412351: mov [edi+0x940], edx
        if (this.moneyWindow) {                                            // 0x412357..0x412364: test ecx, ecx; je 0x412385
          if (this.moneyWindow) {                                          // 0x412366..0x412368: test ecx, ecx; je 0x41237c
            this.moneyWindow.destroyMoneyWin();                                  // 0x41236a: call sub_462b30
            crtOperatorDelete(this.moneyWindow);                                  // 0x41236f..0x412379: push dword [eax]; call sub_46af0c
          }
          this.moneyWindow = 0;                                            // 0x41237c..0x41237f: mov dword [eax], 0x0
        }
        let ebx: any = zeroInit(crtOperatorNew(0xbc), 'C4629a6');                  // 0x412385..0x412392: push 0xbc; call sub_46a378 (X2)
        if (ebx) {                                                        // 0x412394..0x412396: test ebx, ebx; je 0x4123a7
          ebx = ebx.initMoneyWin(this.world);                         // 0x412398..0x4123a5: push [edi+0x8b4]; ecx = ebx; call sub_4629a6
        }
        this.moneyWindow = ebx;                                            // 0x4123a7..0x4123ad: mov [ecx], ebx
        if (!ebx) {                                                       // 0x4123af..0x4123b4: test ebx, ebx; je 0x412007
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();                            // 0x4123ba..0x4123c0: ecx = [0x477994]; call sub_407820
        // 0x4123c5..0x4123d2: push eax; ecx = [edi+0xae4]; call sub_462b60; test eax, eax; jne 0x412007
        if (this.moneyWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.moneyWindow) {                                            // 0x4123d8..0x4123df: test ecx, ecx; je 0x4123f3
          this.moneyWindow.destroyMoneyWin();                                    // 0x4123e1: call sub_462b30
          crtOperatorDelete(this.moneyWindow);                                    // 0x4123e6..0x4123f0: push dword [eax]; call sub_46af0c
        }
        this.moneyWindow = 0;                                              // 0x4123f3..0x4123f6: mov dword [eax], 0x0
        return 0;                                                         // 0x4123fc: xor eax, eax
      }
      // 0x413040..0x413066: test eax, eax; je; box 0x476c98 {5, 78, 96, 92}
      if (eax_flag !== 0 && x >= ro_i32(0x476c98) && x <= ro_i32(0x476ca0) && y >= ro_i32(0x476c9c) && y <= ro_i32(0x476ca4)) {
        this.hoveredMenuButton = edx;                                            // 0x412407: mov [edi+0x940], edx
        this.openInfoWindow(1);                                               // 0x41240d..0x412411: push 0x1; ecx = edi; call sub_414760
        return 0;                                                         // 0x412416: xor eax, eax
      }
      // 0x41306c..0x4130a2: test eax, eax; je 0x41315c; box 0x476c48 {5, 93, 96, 107}
      if (eax_flag !== 0 && x >= ro_i32(0x476c48) && x <= ro_i32(0x476c50) && y >= ro_i32(0x476c4c) && y <= ro_i32(0x476c54)) {
        // 0x4130a8..0x4130b5: ecx = this->+0x8b4; call sub_414da0; test eax, eax; jne 0x41315c
        // (sub_414da0 0x414da0..0x414db3 does not touch edx: edx stays -1)
        if (this.world.isCommandRelayEnabled() === 0) {
          this.hoveredMenuButton = edx;                                          // 0x4130bb: mov [edi+0x940], edx
          let ebx: any = zeroInit(crtOperatorNew(0x6c4), 'CInfoWindow');           // 0x4130c1..0x4130ce: push 0x6c4; call sub_46a378 (X2)
          if (ebx) {                                                      // 0x4130d0..0x4130d2: test ebx, ebx; je 0x4130ee
            // 0x4130d4..0x4130df: push 0x2; push 0x52; push 0x5; ecx = 0x4a0cc0; call sub_467000 (ret 8: the 0x2 stays)
            const eax = G.data_4a0cc0.getString(5, 0x52);
            // 0x4130e4..0x4130ec: push eax; ecx = ebx; call sub_447a41 — its s1 is the 0x2 pushed at 0x4130d4 (_abi.md §8)
            ebx = ebx.initInfoWindow(eax, 2);
          }
          const esi = ebx;                                                // 0x4130ee: mov esi, ebx
          if (!ebx) {                                                     // 0x4130f0..0x4130f2: test ebx, ebx; je 0x412421
            return tail_412421(esi);
          }
          const eax2 = G.data_477994.getDirectDraw();                         // 0x4130f8..0x4130fe: ecx = [0x477994]; call sub_407820
          // 0x413103..0x41310d: push eax; ecx = ebx; call sub_447c10; test eax, eax; je 0x412421
          if (ebx.openInfoWindow(eax2) === 0) {
            return tail_412421(esi);
          }
          // 0x413113..0x413126: push 0x53; push 0x5; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x0; ecx = ebx; call sub_4481a5
          ebx.setBodyLine(0, G.data_4a0cc0.getString(5, 0x53));
          // 0x41312b..0x41313e: push 0x54; push 0x5; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x4; ecx = ebx; call sub_4481a5
          ebx.setBodyLine(4, G.data_4a0cc0.getString(5, 0x54));
          // 0x413143..0x41314c: push 0x8; push ebx; ecx = [0x477994]; call sub_41ea00
          G.data_477994.replaceInfoWindow(ebx, 8);
          return 0;                                                       // 0x413151: xor eax, eax
        }
      }
      // 0x41315c..0x413186: cmp esi, edx; jle 0x41318c; box 0x476ca8 {5, 108, 96, 122}
      if (esi_940 > edx && x >= ro_i32(0x476ca8) && x <= ro_i32(0x476cb0) && y >= ro_i32(0x476cac) && y <= ro_i32(0x476cb4)) {
        this.hoveredMenuButton = edx;                                            // 0x412b28: mov [edi+0x940], edx
        let ebx: any = zeroInit(crtOperatorNew(0x6c4), 'CInfoWindow');             // 0x412b2e..0x412b3b: push 0x6c4; call sub_46a378 (X2)
        if (ebx) {                                                        // 0x412b3d..0x412b3f: test ebx, ebx; je 0x412b5b
          // 0x412b41..0x412b4c: push 0x2; push 0x52; push 0x5; ecx = 0x4a0cc0; call sub_467000 (ret 8: the 0x2 stays)
          const eax = G.data_4a0cc0.getString(5, 0x52);
          // 0x412b51..0x412b59: push eax; ecx = ebx; call sub_447a41 — its s1 is the 0x2 pushed at 0x412b41 (_abi.md §8)
          ebx = ebx.initInfoWindow(eax, 2);
        }
        const esi = ebx;                                                  // 0x412b5b: mov esi, ebx
        if (!ebx) {                                                       // 0x412b5d..0x412b5f: test ebx, ebx; je 0x412421
          return tail_412421(esi);
        }
        const eax2 = G.data_477994.getDirectDraw();                           // 0x412b65..0x412b6b: ecx = [0x477994]; call sub_407820
        // 0x412b70..0x412b7a: push eax; ecx = ebx; call sub_447c10; test eax, eax; je 0x412421
        if (ebx.openInfoWindow(eax2) === 0) {
          return tail_412421(esi);
        }
        // 0x412b80..0x412b93: push 0x53; push 0x5; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x0; ecx = ebx; call sub_4481a5
        ebx.setBodyLine(0, G.data_4a0cc0.getString(5, 0x53));
        // 0x412b98..0x412bab: push 0x54; push 0x5; ecx = 0x4a0cc0; call sub_467000; push eax; push 0x4; ecx = ebx; call sub_4481a5
        ebx.setBodyLine(4, G.data_4a0cc0.getString(5, 0x54));
        // 0x412bb0..0x412bb9: push 0x5; push ebx; ecx = [0x477994]; call sub_41ea00
        G.data_477994.replaceInfoWindow(ebx, 5);
        return 0;                                                         // 0x412bbe: xor eax, eax
      }
      // 0x41318c..0x4131a0: cmp dword [edi+0xa3c], 0; jne 0x412007; cmp dword [edi+0xa40], 0; jne 0x412007
      if (this.isSyncWindowShown !== 0) {
        return 0;
      }
      if (this.isBannerShown !== 0) {
        return 0;
      }
      this.hoveredMenuButton = edx;                                              // 0x4131a6: mov [edi+0x940], edx (-1)

      // 0x4131ac..0x4131b6: eax = movzx word [ebp+0xc]; cmp eax, [0x476bac]; jg 0x412bc9
      if (y > ro_i32(0x476bac)) {
        // ---- 0x412bc9: lower HUD panel / map view ----
        const var_94 = x;                                                 // 0x412bc9..0x412bd3: eax = movzx word [ebp+0x8]; mov [ebp-0x94], eax
        // 0x412bcd..0x412bf5: box 0x476bd8 {728, 390, 789, 589} -> 0x412447 (small buttons +0x2f0)
        if (x >= ro_i32(0x476bd8) && x <= ro_i32(0x476be0) && y >= ro_i32(0x476bdc) && y <= ro_i32(0x476be4)) {
          // 0x412447..0x412451: eax = [edi+0x930]; xor ecx, ecx; cmp eax, ecx; js 0x41247a
          const eax = this.recruitButtonSlot;
          if (!(eax < 0)) {
            // 0x412453..0x41246d: push 1; push y; push x; push [edi+0x1c]; ecx = eax*0x78 + edi + 0x2f0; call sub_402306
            if (this.hudButtons[6 + eax].containsPoint(this.sprites, x, y, 1) !== 0) {
              // 0x412920
              if (!var_14c) {                                             // 0x412920..0x412927: cmp [ebp-0x14c], 0; je 0x412007
                return 0;
              }
              // 0x41292d..0x41293d: ecx = [ebp-0x14c]; call [vt+0x8c]; test eax, eax; je 0x412007
              if (var_14c.findHeadquarters() === 0) {
                return 0;
              }
              this.recruitButtonSlot = -1;                                       // 0x412943..0x412948: ecx = 0xffffffff; mov [edi+0x930], ecx
              this.recruitIconSprite = -1;                                       // 0x41294e: mov [edi+0x934], ecx
              let ebx: any = zeroInit(crtOperatorNew(0x28), 'CCommand_Id24');      // 0x412954..0x41295e: push 0x28; call sub_46a378 (X2)
              if (ebx) {                                                  // 0x412960..0x412962: test ebx, ebx; je 0x412984
                // 0x412964..0x41296e: push 0xd; ecx = [ebp-0x14c]; call [vt+0x8c] (takes no stack arg: the 0xd stays)
                const eax_8c = var_14c.findHeadquarters();
                // 0x412974..0x412982: push eax; push [edi+0x8b4]; ecx = ebx; call sub_428752 — its s2 is the 0xd pushed
                // at 0x412964 (_abi.md §8 stack-sharing list)
                ebx = ebx.initCommandId24(this.world, eax_8c, 0xd);
              }
              this.world.issueCommand(ebx);                           // 0x412984..0x41298b: push ebx; ecx = this->+0x8b4; call sub_43b297
              playGameSound(0, 0);                                           // 0x412990..0x412994: push 0; push 0; call sub_408a92
              // 0x412999: add esp, 0x8
              return 0;                                                   // 0x41299c: jmp 0x412007
            }
          }
          // 0x41247a
          let var_15c: any = 0;                                                // 0x41247a: mov [ebp-0x15c], 0x0
          const var_100 = y;                                              // 0x412484..0x412488: movzx word [ebp+0xc]
          const var_fc = x;                                               // 0x41248e..0x412492: movzx word [ebp+0x8]
          // 0x412498: [ebp-0xf8] = &this->+0x1c; 0x4124a1: esi = &this->+0x2f0 (button k = field_0x20[6 + k], §12g)
          // 0x4124a7..0x4124b1: cmp [ebp-0x14c], 1; sbb ecx, ecx; inc ecx -> 1 if the player pointer is non-NULL
          const var_f4 = (var_14c !== 0) ? 1 : 0;
          // 0x4124b7..0x4124d5: [ebp-0xf0] = &+0x930; [ebp-0xec] = &+0x934; [ebp-0xe8] = &+0xa2c
          let k: any = 0;                                                      // 0x4124db: xor ebx, ebx (ebx = k*0x78)
          do {
            const var_60 = this.hudButtons[6 + k];                            // 0x4124f3..0x4124f7: ecx = ebx + esi; mov [ebp-0x60], ecx
            // 0x4124dd..0x412501: push 0; push [ebp-0x100]; push [ebp-0xfc]; push [edi+0x1c]; call sub_402306; jne 0x4129a1
            if (var_60.containsPoint(this.sprites, var_fc, var_100, 0) !== 0) {
              // 0x4129a1
              if (var_f4 !== 0) {                                         // 0x4129a1..0x4129a8: cmp [ebp-0xf4], 0; je 0x4129eb
                this.recruitButtonSlot = var_15c;                                // 0x4129aa..0x4129b6: mov [edx], ecx ([ebp-0x15c])
                // 0x4129b8..0x4129c8: ecx = ebx + esi; call sub_414e90; inc eax; mov [edx], eax (+0x934)
                this.recruitIconSprite = (this.hudButtons[6 + k].getSpriteIndex() + 1) | 0;
                // 0x4129ca: call sub_414dc0 — ecx is still the button (sub_414e90 0x414e90..0x414ea0 preserves ecx)
                const eax = this.hudButtons[6 + k].getCommandCode();
                // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read: the callee is
                // the local player's vt+0xf4 = sub_4323f0 (CPlayer/CLocalPlayer/CAIPlayer), which reads only movsx word [ebp+8] @0x432425.
                var_14c.orderRecruit(eax);                       // 0x4129cf..0x4129d8: push eax; ecx = [ebp-0x14c]; call [vt+0xf4]
                this.recruitOrderTick = readTickCount() >>> 0;                     // 0x4129de..0x4129e9: call sub_408b87; mov [ecx], eax (+0xa2c)
              }
              playGameSound(0, 0);                                           // 0x4129eb..0x4129ef: push 0; push 0; call sub_408a92
              this.hudButtons[6 + k].setPressed(1);                       // 0x4129f4..0x4129fa: push 1; ecx = ebx + esi; call sub_414d60
              // 0x4129ff: add esp, 0x8; 0x412a02: jmp 0x412511
            } else {
              var_60.setPressed(0);                                      // 0x412507..0x41250c: push 0; ecx = [ebp-0x60]; call sub_414d60
            }
            k = k + 1;                                                    // 0x412511: add ebx, 0x78
            var_15c = (var_15c + 1) | 0;                                  // 0x412514: inc dword [ebp-0x15c]
          } while (!uge(var_15c, 0xc));                                   // 0x41251a..0x412527: cmp [ebp-0x15c], 0xc; jae 0x412007; jmp 0x4124dd
          return 0;
        }
        // 0x412bfb..0x412c1d: box 0x476bc8 {507, 390, 707, 589} -> 0x412529 (sliders)
        if (x >= ro_i32(0x476bc8) && x <= ro_i32(0x476bd0) && y >= ro_i32(0x476bcc) && y <= ro_i32(0x476bd4)) {
          let ebx: any = 0x476c04;                                             // 0x41252d: mov ebx, 0x476c04 (slider table 0x476bf8 + 0xc)
          for (;;) {
            const eax = x;                                                // 0x412529: movzx eax, word [ebp+0x8]
            // 0x412532..0x41254d: [ebx-0xc] > x | x > [ebx-0x4] | y < [ebx-0x8] | y > [ebx] -> 0x41259a (signed)
            if (!(ro_i32(ebx - 0xc) > eax) && !(x > ro_i32(ebx - 0x4)) && !(y < ro_i32(ebx - 0x8)) && !(y > ro_i32(ebx))) {
              const ecx = (ebx - 0x476c04) >>> 4;                         // 0x41254f..0x412557: sub ecx, 0x476c04; shr ecx, 0x4
              const var_15c = ecx;                                        // 0x41255a: mov [ebp-0x15c], ecx
              this.activeSlider = ecx;                                      // 0x412560: mov [edi+0x8a8], ecx
              // 0x412566..0x412573: edx = x - [([ebp-0x15c] << 4) + 0x476bf8]
              const edx2 = (x - ro_i32((var_15c << 4) + 0x476bf8)) | 0;
              // 0x412579: mov [edi+4*ecx+0x894], edx
              // UNVERIFIED: original writes past the end of field_0x894 (int32[5]) when ecx == 5 (table entry 5 =
              // 0x476c48 {5, 93, 96, 107}); that store lands on +0x8a8. Not reachable from box 0x476bc8 (x >= 507).
              this.sliderValues[ecx] = edx2;
              this.rebalanceSliders(this.activeSlider, 1);                        // 0x412580..0x41258a: push 1; push [edi+0x8a8]; ecx = edi; call sub_409c60
              return 0;                                                   // 0x41258f: xor eax, eax
            }
            ebx = ebx + 0x10;                                             // 0x41259a: add ebx, 0x10
            if (uge(ebx, 0x476c64)) {                                     // 0x41259d..0x4125a3: cmp ebx, 0x476c64; jae 0x412007
              return 0;
            }
          }                                                               // 0x4125a9: jmp 0x412532
        }
        // 0x412c23..0x412c45: box 0x476bb8 {230, 390, 486, 553} -> 0x4125ab (big command buttons +0x20)
        if (x >= ro_i32(0x476bb8) && x <= ro_i32(0x476bc0) && y >= ro_i32(0x476bbc) && y <= ro_i32(0x476bc4)) {
          const var_11c = y;                                              // 0x4125ab..0x4125af: movzx word [ebp+0xc]
          const var_118 = x;                                              // 0x4125b5..0x4125b9: movzx word [ebp+0x8]
          // 0x4125bf..0x4125e3: [ebp-0x114] = &+0x1c; [ebp-0x110] = &+0x20; [ebp-0x10c] = &+0x8b8; [ebp-0x108] = &+0x8e0
          const esi = this.selectionList;                                    // 0x4125e9: mov esi, ecx (&this->+0x8b8)
          let var_104: any = 0;                                                // 0x4125eb: mov [ebp-0x104], 0x0 (byte offset k*0x78)
          let k: any = 0;
          do {
            const var_70 = this.hudButtons[k];                             // 0x41260b..0x412617: ecx = [ebp-0x104] + [ebp-0x110]; [ebp-0x70]
            // 0x4125f5..0x412621: push 0; push [ebp-0x11c]; push [ebp-0x118]; push [edi+0x1c]; call sub_402306; jne 0x412a07
            if (var_70.containsPoint(this.sprites, var_118, var_11c, 0) !== 0) {
              // 0x412a07..0x412a19: push 0; push 4; ecx = &+0x8b8; call [vt+0x0]; mov ebx, eax; test ebx, ebx; je 0x412007
              let ebx: any = this.selectionList.seek(4, 0);
              if (!ebx) {
                return 0;
              }
              const btn = this.hudButtons[k];                              // 0x412a1f..0x412a25: ecx = [ebp-0x104] + [ebp-0x110]
              const eax = btn.getCommandCode();                                // 0x412a2b: call sub_414dc0
              const var_6c = btn;                                         // 0x412a31: mov [ebp-0x6c], ecx (sub_414dc0 preserves ecx)
              // 0x412a30..0x412a40: push eax; ecx = ebx; call [vt+0xac]; test eax, eax; je 0x412a99
              // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read by any selectable
              // object's vt+0xac: sub_402a10 (no read), sub_42d890 (movsx word @0x42d8aa; forwards the dword to vt+0x1c0 =
              // sub_42caf0 mov si, word @0x42caf8 / sub_42f1d3 cmp word @0x42f1f1, 0x42f1f8). The players' sub_432ce0 (reads the
              // dword @0x432cf4) is unreachable: players are only in world list 2 (sub_430980 0x430989) and their vt+0xc
              // (sub_404ab0) returns 0, so sub_43a990 never puts them in the grid; +0x8b8 is filled (sub_4146e0/sub_409b84)
              // only from world lists 3/4, grid hits and the +0x948 groups, which are copied from +0x8b8.
              if (ebx.isCommandEnabled(eax) !== 0) {
                playGameSound(0, 0);                                         // 0x412a42..0x412a46: push 0; push 0; call sub_408a92
                var_6c.setPressed(1);                                    // 0x412a4b..0x412a50: push 1; ecx = [ebp-0x6c]; call sub_414d60
                const ax = var_6c.getCommandCode();                            // 0x412a55..0x412a58: ecx = [ebp-0x6c]; call sub_414dc0
                this.armedButtonIndex = lo16s(ax);                              // 0x412a5d..0x412a63: mov word [ecx], ax (+0x8e0)
                // 0x412a66: add esp, 0x8
                ebx = (lo16s(ax) - 1) | 0;                                // 0x412a69..0x412a6e: mov ebx, eax; movsx ebx, bx; sub ebx, 0x1
                // 0x412a71..0x412a76: cmp ebx, 0x5; ja 0x412a7d; jmp [4*ebx + 0x4771e8]
                const target = ugt(ebx, 5) ? 0x412a7d : ro_u32(0x4771e8 + 4 * ebx);
                switch (target) {
                  case 0x412a7d:                                          // table: id 3, 5 and default
                    G.data_477994.setCursor(1);                         // 0x412a7d..0x412a85: push 1; ecx = [0x477994]; call sub_41e970
                    break;
                  case 0x412acd:                                          // table: id 1, 4, 6
                    G.data_477994.setCursor(2);                         // 0x412acd..0x412ad5: push 2; ecx = [0x477994]; call sub_41e970
                    break;                                                // 0x412ada: jmp 0x412a8a
                  case 0x412adc:                                          // table: id 2
                    G.data_477994.setCursor(3);                         // 0x412adc..0x412ae4: push 3; ecx = [0x477994]; call sub_41e970
                    break;                                                // 0x412ae9: jmp 0x412a8a
                  default:
                    throw new Error('sub_411f84: unexpected jump-table target 0x' + target.toString(16) + ' (table 0x4771e8)');
                }
                var_138 = 0;                                              // 0x412a8a: mov [ebp-0x138], 0x0
                // 0x412a94: jmp 0x412631
              } else {
                // 0x412a99..0x412a9b: test ebx, ebx; jne 0x412aeb
                if (ebx !== 0) {
                  const var_120 = this.hudButtons[k];                      // 0x412aeb..0x412af7: [ebp-0x120] = [ebp-0x104] + [ebp-0x110]
                  do {
                    // 0x412afd..0x412b0d: ecx = [ebp-0x120]; call sub_414dc0; push eax; ecx = ebx; call [vt+0xbc]
                    // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read by any selectable
                    // object's vt+0xbc: sub_402a40/sub_4027d6/sub_429d94 (no read), sub_421cf5 @0x421cfd, sub_42c0c0 @0x42c0c8,
                    // sub_42f0e0 @0x42f0e8 (word), sub_415d24 (movsx word @0x415d45; forwards the dword to sub_428752 which reads
                    // movsx word [ebp+0x10] @0x428783). The players' sub_4310f6 (dword @0x4310fd) is unreachable: players are
                    // never in +0x8b8 (see the vt+0xac note at 0x412a30).
                    ebx.issueCommand(var_120.getCommandCode());
                    ebx = esi.seek(5, 0);                     // 0x412b13..0x412b1d: push 0; push 5; ecx = esi; call [vt+0x0]
                  } while (ebx);                                          // 0x412b1f..0x412b21: test ebx, ebx; jne 0x412afd
                  // 0x412b23: jmp 0x412a9d
                }
                this.armedButtonIndex = -1;                                     // 0x412a9d..0x412aa3: mov word [ecx], 0xffff (+0x8e0)
                G.data_477994.setCursor(0);                             // 0x412aa8..0x412ab0: push 0; ecx = [0x477994]; call sub_41e970
                this.hudButtons[k].setPressed(1);                         // 0x412ab5..0x412ac3: push 1; ecx = [ebp-0x104] + [ebp-0x110]; call sub_414d60
                // 0x412ac8: jmp 0x412631
              }
            } else {
              var_70.setPressed(0);                                      // 0x412627..0x41262c: push 0; ecx = [ebp-0x70]; call sub_414d60
            }
            var_104 = (var_104 + 0x78) | 0;                               // 0x412631: add [ebp-0x104], 0x78
            k = k + 1;
          } while (ult(var_104, 0x2d0));                                  // 0x412638..0x412642: cmp [ebp-0x104], 0x2d0; jb 0x4125f5
          if (var_138 === 0) {                                            // 0x412644..0x41264b: cmp [ebp-0x138], 0; je 0x412007
            return 0;
          }
          this.armedButtonIndex = -1;                                           // 0x412651: mov word [edi+0x8e0], 0xffff
          G.data_477994.setCursor(0);                                   // 0x41265a..0x412662: push 0; ecx = [0x477994]; call sub_41e970
          return 0;                                                       // 0x412667: jmp 0x412007
        }
        // 0x412c4b..0x412c79: box 0x476ba8 {10, 390, 210, 590} (the map view); outside -> 0x412007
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
        const var_148 = ro_i32(0x476ba8);                                 // 0x412c7f..0x412c85
        const var_144 = ro_i32(0x476bac);                                 // 0x412c8b..0x412c91
        const var_140 = ro_i32(0x476bb0);                                 // 0x412c97..0x412c9d
        const var_13c = ro_i32(0x476bb4);                                 // 0x412ca3..0x412ca9
        let var_150: any = 0;                                                  // [ebp-0x150]: both words are written below before any read
        // 0x412caf..0x412cc3: edx = &this->+0x8b4; ecx = [edx]; call sub_414cd0; cmp ax, 0x64; [ebp-0x80] = edx; jg 0x412695
        if (!(lo16s(this.world.getMapWidth()) > 0x64)) {
          // ---- 0x412cc9: map width <= 100 ----
          const p_eax = (var_140 - var_148) | 0;                          // 0x412cc9..0x412cd5: eax = [ebp-0x140] - [ebp-0x148]; push eax
          // 0x412cd6..0x412cea: ebx = movsx(sub_414cd0()) + cwde(sub_414cf0()) (sub_414cd0/cf0 preserve edx)
          let ebx: any = lo16s(this.world.getMapWidth());
          ebx = (ebx + lo16s(this.world.getMapHeight())) | 0;
          let var_154: any = (((p_eax - ebx) | 0) / 2) | 0;                    // 0x412cec..0x412cf4: pop eax; sub eax, ebx; cdq; sub; sar; [ebp-0x154]
          let esi: any = y;                                                    // 0x412cfa: movzx esi, word [ebp+0xc]
          // 0x412cfe..0x412d17: eax = ([ebp-0x13c] - [ebp-0x144] - ebx) / 2 + [ebp-0x144]; sub esi, eax
          const t_eax = (((((((var_13c - var_144) | 0) - ebx) | 0) / 2) | 0) + var_144) | 0;
          esi = (esi - t_eax) | 0;
          // 0x412d19..0x412d2d: ecx = [ebp-0x94] - ([ebp-0x154] + [ebp-0x148]); mov [ebp-0x158], ecx
          let var_158: any = (var_94 - ((var_154 + var_148) | 0)) | 0;
          if (var_158 >= ebx) {                                           // 0x412d33..0x412d35: cmp ecx, ebx; jge 0x412007
            return 0;
          }
          if (esi >= ebx) {                                               // 0x412d3b..0x412d3d: cmp esi, ebx; jge 0x412007
            return 0;
          }
          // 0x412d43..0x412d50: edx = [ebp-0x80]; ecx = [edx]; call sub_414cf0; cwde; cmp eax, esi; jle 0x412d8d
          if (lo16s(this.world.getMapHeight()) > esi) {
            // 0x412d52..0x412d5e: push esi; push esi; push [ebp-0x158]
            // 0x412d5f..0x412d6b: call sub_414cf0; movsx ecx, cx; sub ecx, esi
            let ecx: any = (lo16s(this.world.getMapHeight()) - esi) | 0;
            ecx = (((var_158 - ecx) | 0) / 2) | 0;                        // 0x412d6d..0x412d75: pop eax; sub eax, ecx; cdq; sub; sar; mov ecx, eax
            const ax = (esi - ecx) | 0;                                   // 0x412d77..0x412d78: pop eax (esi); sub eax, ecx
            var_150 = setHi16(var_150, ax);                               // 0x412d7a: mov word [ebp-0x14e], ax
            var_150 = setLo16(var_150, (esi - ax) | 0);                   // 0x412d81..0x412d84: pop ecx (esi); sub ecx, eax; mov word [ebp-0x150], cx
            // 0x412d8b: jmp 0x412ddc
          } else {
            // 0x412d8d..0x412da0: push esi; call sub_414cf0; cwde; dec eax; pop ecx; sub ecx, eax; [ebp-0x154]
            var_154 = (esi - ((lo16s(this.world.getMapHeight()) - 1) | 0)) | 0;
            // 0x412da6..0x412db4: push esi; call sub_414cf0; push eax (only its low word reaches the stores below)
            const p = this.world.getMapHeight();
            const ecx = (((var_158 - var_154) | 0) / 2) | 0;              // 0x412db5..0x412dc6: ([ebp-0x158] - [ebp-0x154]) / 2
            const ax = (p - ecx) | 0;                                     // 0x412dc8..0x412dc9: pop eax; sub eax, ecx
            var_150 = setHi16(var_150, ax);                               // 0x412dcb: mov word [ebp-0x14e], ax
            var_150 = setLo16(var_150, (esi - ax) | 0);                   // 0x412dd2..0x412dd5: pop edx (esi); sub edx, eax; mov word [ebp-0x150], dx
          }
          // 0x412ddc..0x412df7: clamp negative words to 0 (cmp word, 0; jns)
          if (lo16s(var_150) < 0) {
            var_150 = setLo16(var_150, 0);                                // 0x412de7: mov word [ebp-0x150], ax (0)
          }
          if (hi16s(var_150) < 0) {
            var_150 = setHi16(var_150, 0);                                // 0x412df7: mov word [ebp-0x14e], ax (0)
          }
          // 0x412dfe..0x412e10: call sub_414cd0; cmp ax, word [ebp-0x150]; jg 0x412e29
          if (!(lo16s(this.world.getMapWidth()) > lo16s(var_150))) {
            // 0x412e12..0x412e22: call sub_414cd0; add eax, 0xffff; mov word [ebp-0x150], ax
            var_150 = setLo16(var_150, (this.world.getMapWidth() + 0xffff) | 0);
          }
          // 0x412e29..0x412e3b: call sub_414cf0; cmp ax, word [ebp-0x14e]; jg 0x412e54
          if (!(lo16s(this.world.getMapHeight()) > hi16s(var_150))) {
            // 0x412e3d..0x412e4d: call sub_414cf0; add eax, 0xffff; mov word [ebp-0x14e], ax
            var_150 = setHi16(var_150, (this.world.getMapHeight() + 0xffff) | 0);
          }
          const ax = lo16s(var_150);                                      // 0x412e54: mov ax, word [ebp-0x150]
          if (ax < 0) {                                                   // 0x412e5b..0x412e60: xor ecx, ecx; cmp ax, cx; js 0x412007
            return 0;
          }
          const dx = hi16s(var_150);                                      // 0x412e66: mov dx, word [ebp-0x14e]
          if (dx < 0) {                                                   // 0x412e6d..0x412e70: cmp dx, cx; js 0x412007
            return 0;
          }
          // 0x412e76..0x412e88: call sub_414cd0; cmp ax, word [ebp-0x150]; jle 0x412007
          if (lo16s(this.world.getMapWidth()) <= lo16s(var_150)) {
            return 0;
          }
          // 0x412e8e..0x412e9c: call sub_414cf0; cmp ax, dx; jle 0x412007 (dx preserved by sub_414cd0/sub_414cf0)
          if (lo16s(this.world.getMapHeight()) <= dx) {
            return 0;
          }
          if (this.armedButtonIndex === -1) {                                   // 0x412ea2..0x412eaa: cmp word [edi+0x8e0], -0x1; je 0x412884
            return tail_412884(var_150);
          }
          G.data_477994.setCursor(0);                                   // 0x412eb0..0x412eb8: push 0; ecx = [0x477994]; call sub_41e970
          // 0x412ebd..0x412ece: push 0; push 4; ecx = &this->+0x8b8; call [vt+0x0]; mov ebx, eax
          const esi_list = this.selectionList;                               // 0x412ec9 / 0x412edc: [ebp-0x7c] = esi = &this->+0x8b8
          let ebx_obj: any = esi_list.seek(4, 0);
          // 0x412ed0..0x412ed6: [ebp-0x12c] = &this->+0x8e0
          while (ebx_obj) {                                               // 0x412edf..0x412ee1: test ebx, ebx; jne 0x41266c
            // 0x41266c..0x41267e: push [ebp-0x150]; push dword [+0x8e0] (i32-arg16 per _layouts.json overlap: the
            // low word is the int16 field; decision X1); ecx = ebx; call [vt+0xc0]
            ebx_obj.issueCommandAtCell(this.armedButtonIndex, var_150);
            ebx_obj = esi_list.seek(5, 0);               // 0x412684..0x41268e: push 0; push 5; ecx = esi; call [vt+0x0]; mov ebx, eax
          }                                                               // 0x412690: jmp 0x412edf
          return tail_412ee7(var_150);                                    // 0x412ee7
        }
        // ---- 0x412695: map width > 100 ----
        const p_eax = (var_140 - var_148) | 0;                            // 0x412695..0x4126a1: eax = [ebp-0x140] - [ebp-0x148]; push eax
        // 0x4126a2..0x4126b4: [ebp-0x78] = &this->+0x8b4; call sub_414cd0; mov ebx, eax; movsx ebx, bx
        const ebx = lo16s(this.world.getMapWidth());
        const var_154 = (((p_eax - ebx) | 0) / 2) | 0;                    // 0x4126b7..0x4126bf: pop eax; sub eax, ebx; cdq; sub; sar; [ebp-0x154]
        let esi: any = y;                                                      // 0x4126c5: movzx esi, word [ebp+0xc]
        // 0x4126c9..0x4126e2: eax = ([ebp-0x13c] - [ebp-0x144] - ebx) / 2 + [ebp-0x144]; sub esi, eax
        const t_eax = (((((((var_13c - var_144) | 0) - ebx) | 0) / 2) | 0) + var_144) | 0;
        esi = (esi - t_eax) | 0;
        // 0x4126e4..0x4126f6: ecx = movzx word [ebp+0x8] - ([ebp-0x154] + [ebp-0x148]); mov [ebp-0x158], ecx
        let var_158: any = (x - ((var_154 + var_148) | 0)) | 0;
        if (var_158 >= ebx) {                                             // 0x4126fc..0x4126fe: cmp ecx, ebx; jge 0x412007
          return 0;
        }
        if (esi >= ebx) {                                                 // 0x412704..0x412706: cmp esi, ebx; jge 0x412007
          return 0;
        }
        var_158 = (var_158 + var_158) | 0;                                // 0x41270c..0x412714: edx = [ebp-0x158]; add edx, edx; [ebp-0x158] = edx
        esi = (esi + esi) | 0;                                            // 0x41271a: add esi, esi
        // 0x41271c..0x412729: ecx = [[ebp-0x78]]; call sub_414cf0; cwde; cmp eax, esi; jle 0x412765
        if (lo16s(this.world.getMapHeight()) > esi) {
          // 0x41272b..0x412733: push esi; push esi; eax = edx ([ebp-0x158]); push eax
          // 0x412734..0x412743: call sub_414cf0; mov ecx, eax; movsx ecx, cx; sub ecx, esi
          let ecx: any = (lo16s(this.world.getMapHeight()) - esi) | 0;
          ecx = (((var_158 - ecx) | 0) / 2) | 0;                          // 0x412745..0x41274d: pop eax; sub eax, ecx; cdq; sub; sar; mov ecx, eax
          const ax = (esi - ecx) | 0;                                     // 0x41274f..0x412750: pop eax (esi); sub eax, ecx
          var_150 = setHi16(var_150, ax);                                 // 0x412752: mov word [ebp-0x14e], ax
          var_150 = setLo16(var_150, (esi - ax) | 0);                     // 0x412759..0x41275c: pop ecx (esi); sub ecx, eax; mov word [ebp-0x150], cx
          // 0x412763: jmp 0x4127b4
        } else {
          // 0x412765..0x412778: push esi; call sub_414cf0; cwde; dec eax; pop ecx; sub ecx, eax; [ebp-0x154]
          const var_154b = (esi - ((lo16s(this.world.getMapHeight()) - 1) | 0)) | 0;
          // 0x41277e..0x41278c: push esi; call sub_414cf0; push eax (only its low word reaches the stores below)
          const p = this.world.getMapHeight();
          const ecx = (((var_158 - var_154b) | 0) / 2) | 0;               // 0x41278d..0x41279e: ([ebp-0x158] - [ebp-0x154]) / 2
          const ax = (p - ecx) | 0;                                       // 0x4127a0..0x4127a1: pop eax; sub eax, ecx
          var_150 = setHi16(var_150, ax);                                 // 0x4127a3: mov word [ebp-0x14e], ax
          var_150 = setLo16(var_150, (esi - ax) | 0);                     // 0x4127aa..0x4127ad: pop edx (esi); sub edx, eax; mov word [ebp-0x150], dx
        }
        // 0x4127b4..0x4127cf: clamp negative words to 0 (cmp word, 0; jns)
        if (lo16s(var_150) < 0) {
          var_150 = setLo16(var_150, 0);                                  // 0x4127bf: mov word [ebp-0x150], ax (0)
        }
        if (hi16s(var_150) < 0) {
          var_150 = setHi16(var_150, 0);                                  // 0x4127cf: mov word [ebp-0x14e], ax (0)
        }
        // 0x4127d6..0x4127e8: call sub_414cd0; cmp ax, word [ebp-0x150]; jg 0x412801
        if (!(lo16s(this.world.getMapWidth()) > lo16s(var_150))) {
          // 0x4127ea..0x4127fa: call sub_414cd0; add eax, 0xffff; mov word [ebp-0x150], ax
          var_150 = setLo16(var_150, (this.world.getMapWidth() + 0xffff) | 0);
        }
        // 0x412801..0x412813: call sub_414cf0; cmp ax, word [ebp-0x14e]; jg 0x41282c
        if (!(lo16s(this.world.getMapHeight()) > hi16s(var_150))) {
          // 0x412815..0x412825: call sub_414cf0; add eax, 0xffff; mov word [ebp-0x14e], ax
          var_150 = setHi16(var_150, (this.world.getMapHeight() + 0xffff) | 0);
        }
        const ax = lo16s(var_150);                                        // 0x41282c: mov ax, word [ebp-0x150]
        if (ax < 0) {                                                     // 0x412833..0x412838: xor ecx, ecx; cmp ax, cx; js 0x412007
          return 0;
        }
        const dx = hi16s(var_150);                                        // 0x41283e: mov dx, word [ebp-0x14e]
        if (dx < 0) {                                                     // 0x412845..0x412848: cmp dx, cx; js 0x412007
          return 0;
        }
        // 0x41284e..0x412860: call sub_414cd0; cmp ax, word [ebp-0x150]; jle 0x412007
        if (lo16s(this.world.getMapWidth()) <= lo16s(var_150)) {
          return 0;
        }
        // 0x412866..0x412874: call sub_414cf0; cmp ax, dx; jle 0x412007 (dx preserved by sub_414cd0/sub_414cf0)
        if (lo16s(this.world.getMapHeight()) <= dx) {
          return 0;
        }
        if (this.armedButtonIndex === -1) {                                     // 0x41287a..0x412882: cmp word [edi+0x8e0], -0x1; jne 0x4128a2
          return tail_412884(var_150);
        }
        G.data_477994.setCursor(0);                                     // 0x4128a2..0x4128aa: push 0; ecx = [0x477994]; call sub_41e970
        // 0x4128af..0x4128c4: push 0; push 4; ecx = &this->+0x8b8; [ebp-0x74] = ecx; call [vt+0x0]; mov ebx, eax; je 0x412ee7
        const esi_list = this.selectionList;                                 // 0x4128df: esi = [ebp-0x74]
        let ebx_obj: any = esi_list.seek(4, 0);
        if (!ebx_obj) {
          return tail_412ee7(var_150);
        }
        // 0x4128ca..0x4128d9: [ebp-0x128] = &this->+0x8e0; [ebp-0x124] = &this->+0x20
        do {
          // 0x4128e2: push [ebp-0x150] (survives sub_414dc0, _abi.md §8: second arg of vt+0xc0)
          // 0x4128e8..0x4128fa: ecx = movsx(word [+0x8e0]) * 0x78 + &this->+0x20; call sub_414dc0
          const bi = lo16s(this.armedButtonIndex);
          // UNVERIFIED: an index outside 0..17 addresses memory outside the 18 CHudButton elements in the original.
          if (bi < 0 || bi >= 18) throw new Error('hudButtonAt: button index ' + bi + ' is outside the 18 CHudButton elements');
          const eax = this.hudButtons[bi].getCommandCode();
          // sub_414dc0 sets only ax; the pushed upper word (half of the button pointer) is never read by any selectable
          // object's vt+0xc0: sub_402a50 (no read), sub_42c1f6 (movsx word @0x42c244; dword forwarded to vt+0x1c0 =
          // sub_42caf0, word @0x42caf8), sub_42f138 (movsx word @0x42f16f; dword forwarded to vt+0x1c0 = sub_42f1d3, word).
          // The players' sub_432d20 (dword @0x432d34) is unreachable: players are never in +0x8b8 (vt+0xac note at 0x412a30).
          ebx_obj.issueCommandAtCell(eax, var_150);                    // 0x4128ff..0x412904: push eax; ecx = ebx; call [vt+0xc0]
          ebx_obj = esi_list.seek(5, 0);                 // 0x41290a..0x412914: push 0; push 5; ecx = esi; call [vt+0x0]; mov ebx, eax
        } while (ebx_obj);                                                // 0x412916..0x41291e: test ebx, ebx; je 0x412ee7; jmp 0x4128e2
        return tail_412ee7(var_150);                                      // 0x412ee7
      }

      // 0x4131bc..0x4131d2: cx = word [ebp+0x8]; cmp cx, 5; jbe 0x413240; cmp cx, 0x15; jae 0x413240;
      // cmp eax (y), [0x476bf4]; jle 0x413240
      if (!(x <= 5) && !(x >= 0x15) && !(y <= ro_i32(0x476bf4))) {
        // 0x4131d4..0x4131e0: eax = (y - [0x476bf4]) / 0x10 (cdq; idiv ecx)
        const q = (((y - ro_i32(0x476bf4)) | 0) / 0x10) | 0;
        // 0x4131e2..0x4131ee: push eax; ecx = &this->+0x914 (CList); call sub_43c620; mov [ebp-0x134], eax
        const eax = this.messageLog.getMessageCell(q);
        const var_134 = eax;
        // 0x4131f4..0x413206: cmp word [ebp-0x134], 0; js 0x413240; cmp word [ebp-0x132], 0; js 0x413240
        if (!(lo16s(var_134) < 0) && !(hi16s(var_134) < 0)) {
          this.centerViewOnCell(eax);                                           // 0x413208..0x41320b: push eax; ecx = edi; call sub_409fe7
          // 0x413210..0x41321c: push [ebp-0x134]; ecx = this->+0x8b4; call sub_43ab00
          const eax2 = this.world.getCellObjectId(var_134);
          // 0x413221..0x41322a: push eax; ecx = this->+0x8b4; call [vt+0x4]
          const eax3 = this.world.getObjectById(eax2);
          this.selectOnly(eax3);                                          // 0x41322d..0x413230: push eax; ecx = edi; call sub_4146e0
          return 0;                                                       // 0x413235: xor eax, eax
        }
      }
      // 0x413240..0x41325a: eax = x; ecx = [edi+0x900]; cmp eax, ecx; jl 0x412007; add ecx, [edi+0x908]; cmp ecx, eax; jle 0x412007
      if (x < this.mapViewLeft) {
        return 0;
      }
      if (((this.mapViewLeft + this.mapViewWidth) | 0) <= x) {
        return 0;
      }
      // 0x413260..0x41327a: ecx = y; edx = [edi+0x904]; cmp ecx, edx; jl 0x412007; add edx, [edi+0x90c]; cmp edx, ecx; jle 0x412007
      if (y < this.mapViewTop) {
        return 0;
      }
      if (((this.mapViewTop + this.mapViewHeight) | 0) <= y) {
        return 0;
      }
      if (this.armedButtonIndex === -1) {                                       // 0x413280..0x413288: cmp word [edi+0x8e0], -0x1; jne 0x4132b5
        this.rubberBandState = 1;                                              // 0x41328a: mov dword [edi+0x8cc], 0x1
        this.rubberBandStartX = x;                                              // 0x413294: mov [edi+0x8d0], eax
        this.rubberBandStartY = y;                                              // 0x41329a..0x41329e: movzx ecx, word [ebp+0xc]; mov [edi+0x8d4], ecx
        this.rubberBandEndX = x;                                              // 0x4132a4: mov [edi+0x8d8], eax
        this.rubberBandEndY = y;                                              // 0x4132aa: mov [edi+0x8dc], ecx
        return 0;                                                         // 0x4132b0: jmp 0x412007
      }
      // 0x4132b5..0x4132cc: push 1; push y; push x; ecx = edi; call sub_40f701; mov ebx, eax; test ebx, ebx; je 0x412007
      const ebx = this.findObjectAtScreen(x, y, 1);
      if (!ebx) {
        return 0;
      }
      G.data_477994.setCursor(0);                                       // 0x4132d2..0x4132da: push 0; ecx = [0x477994]; call sub_41e970
      const var_150 = ebx.getPosition();                              // 0x4132df..0x4132e6: ecx = ebx; call [vt+0x60]; mov [ebp-0x150], eax
      // 0x4132ec..0x413304: push 0; push 4; ecx = &this->+0x8b8; [ebp-0x98] = ecx; call [vt+0x0]; mov ebx, eax; je 0x412ee7
      const esi_list = this.selectionList;                                   // 0x413316: esi = [ebp-0x98]
      let ebx_obj: any = esi_list.seek(4, 0);
      if (!ebx_obj) {
        return tail_412ee7(var_150);
      }
      // 0x41330a..0x413310: [ebp-0x130] = &this->+0x8e0
      do {
        // 0x41331c..0x41332e: push [ebp-0x150]; push dword [+0x8e0] (i32-arg16 per _layouts.json overlap: the low word
        // is the int16 field; decision X1); ecx = ebx; call [vt+0xc0]
        ebx_obj.issueCommandAtCell(this.armedButtonIndex, var_150);
        ebx_obj = esi_list.seek(5, 0);                   // 0x413334..0x41333e: push 0; push 5; ecx = esi; call [vt+0x0]; mov ebx, eax
      } while (ebx_obj);                                                  // 0x413340..0x413348: test ebx, ebx; je 0x412ee7; jmp 0x41331c
      return tail_412ee7(var_150);                                        // 0x412ee7
    }

    // Port of sub_413350 — PseudoC-result/sub_413350.c; ghidra fcn.00413350.c; disasm 0x413350
    // thiscall (this = CGameScreen, s0 = x (low word), s1 = y (low word), s2 = key flags), ret 0xc.
    // Mouse button up: forwards to an open sub-window, or ends a rubber-band selection (field_0x8cc == 2)
    // or a click (field_0x8cc == 1). Returns 0 on every path.
    /** Mouse-up: forwards to a sub-window or finishes a rubber-band selection or click; returns 0. */
    onMouseButtonUp(mouseX: any, mouseY: any, keyFlags: any): any {
      const di = lo16u(mouseX);                               // 0x41335b: mov di, word [ebp+0x8]
      let var_14: any = 0;                                     // 0x41335f..0x413361: xor ecx, ecx; mov [ebp-0x14], ecx
      const edx0 = this.allyWindow;                       // 0x413364: mov edx, [esi+0x944]
      if (edx0 !== 0) {                                   // 0x41336a..0x41336c: test edx, edx; je 0x413384
        // 0x41336e..0x413374: push [ebp+0xc]; push edi; ecx = edx; call sub_45bf06 (reads both as words)
        edx0.handleMouseUp(di, mouseY);
        return 0;                                         // 0x413379..0x413381: xor eax, eax; ret 0xc
      }
      if (this.messageSendWindow !== 0) {                        // 0x413384..0x41338a: cmp [esi+0xa14], ecx; jne 0x41361e
        // 0x41361e..0x413628: push [ebp+0xc]; push edi; ecx = [esi+0xa14]; call sub_45d840
        this.messageSendWindow.handleMouseUp(di, mouseY);
        return 0;                                         // 0x41362d..0x413635: xor eax, eax; ret 0xc
      }
      if (this.rankWindow !== 0) {                        // 0x413390..0x413396: cmp [esi+0xa20], ecx; jne 0x4133bc
        return 0;                                         // 0x4133bc..0x4133c4: xor eax, eax; ret 0xc
      }
      if (this.infoWindow !== 0) {                        // 0x413398..0x41339e: cmp [esi+0xaf0], ecx; jne 0x4133bc
        return 0;                                         // 0x4133bc
      }
      if (this.moneyWindow !== 0) {                        // 0x4133a0..0x4133a6: cmp [esi+0xae4], ecx; jne 0x413638
        // 0x413638..0x413642: push [ebp+0xc]; push edi; ecx = [esi+0xae4]; call sub_463426
        this.moneyWindow.handleMouseUp(di, mouseY);
        return 0;                                         // 0x413647..0x41364f: xor eax, eax; ret 0xc
      }
      if (this.isSyncWindowShown !== 0) {                        // 0x4133ac..0x4133b2: cmp [esi+0xa3c], ecx; jne 0x4133bc
        return 0;                                         // 0x4133bc
      }
      if (this.isBannerShown !== 0) {                        // 0x4133b4..0x4133ba: cmp [esi+0xa40], ecx; je 0x4133c7
        return 0;                                         // 0x4133bc
      }
      // 0x4133c7
      if (this.activeSlider > -1) {                         // 0x4133c7..0x4133ce: cmp [esi+0x8a8], -1; jle 0x413417 (signed)
        // 0x4133d0..0x4133d3: movzx ebx, di; sub ebx, [0x476bf8]
        let ebx: any = (di - ro_i32(0x476bf8)) | 0;
        if (ebx < 0) {                                    // 0x4133d9..0x4133db: cmp ebx, ecx(0); jns 0x4133df
          ebx = 0;                                        // 0x4133dd: mov ebx, ecx
        }
        // 0x4133df..0x4133e5: ecx = [0x476c00] - [0x476bf8]
        const ecx = (ro_i32(0x476c00) - ro_i32(0x476bf8)) | 0;
        if (ecx < ebx) {                                  // 0x4133eb..0x4133ed: cmp ecx, ebx; jge 0x4133f1 (signed)
          ebx = ecx;                                      // 0x4133ef: mov ebx, ecx
        }
        // 0x4133f1..0x4133f9: ecx = &this->+0x8a8; edx = [ecx]; mov [esi+4*edx+0x894], ebx
        this.sliderValues[this.activeSlider] = ebx | 0;
        // 0x413400..0x413409: push 1; push [ecx]; ecx = esi; call sub_409c60
        this.rebalanceSliders(this.activeSlider, 1);
        this.activeSlider = -1;                             // 0x41340e..0x413411: mov dword [ecx], 0xffffffff
      }
      // 0x413417
      const ecx = di;                                     // 0x413417: movzx ecx, di
      let edx: any = this.mapViewLeft;                          // 0x41341a: mov edx, [esi+0x900]
      // 0x413420..0x413444: inside the view rectangle?
      //   cmp ecx, edx; jl 0x413446; edx += [esi+0x908]; cmp edx, ecx; jle 0x413446;
      //   movzx edx, word [ebp+0xc]; eax = [esi+0x904]; cmp edx, eax; jl 0x413446;
      //   eax += [esi+0x90c]; cmp eax, edx; jg 0x413453
      let inView: any = false;
      if (!(ecx < edx)) {
        edx = (edx + this.mapViewWidth) | 0;
        if (!(edx <= ecx)) {
          const y = lo16u(mouseY);
          let eax: any = this.mapViewTop;
          if (!(y < eax)) {
            eax = (eax + this.mapViewHeight) | 0;
            if (eax > y) {
              inView = true;
            }
          }
        }
      }
      if (!inView) {
        // 0x413446..0x41344d: cmp [esi+0x8cc], 2; jne 0x41360d
        if (this.rubberBandState !== 2) {
          this.rubberBandState = 0;                            // 0x41360d..0x41360f: xor eax, eax; mov [esi+0x8cc], eax
          return 0;                                       // 0x413615..0x41361b: ret 0xc (eax = 0)
        }
      }
      // 0x413453
      const state = this.rubberBandState;                      // 0x413453: mov edx, [esi+0x8cc]
      if (state === 1) {                                  // 0x413459..0x41345c: cmp edx, 1; je 0x413652
        // 0x413652..0x41365f: push 0; movzx ecx, word [ebp+0xc]; push ecx; movzx ecx, di; push ecx;
        //                     ecx = esi; call sub_40f701
        let ebx: any = this.findObjectAtScreen(di, lo16u(mouseY), 0);
        if (ebx !== 0) {                                  // 0x413664..0x413668: mov ebx, eax; test ebx, ebx; je 0x41360d
          let edi: any = 0;                                    // 0x41366a: xor edi, edi
          // 0x41366c..0x41367b: push edi(0); push 4; ecx = this+0x8b8; call [[this+0x8b8]] (CObList vt+0x0)
          const var_18 = this.selectionList.seek(4, 0);
          if (var_18 === 0) {                             // 0x41367d..0x413682: test eax, eax; mov [ebp-0x18], eax; je 0x4136ad
            edi = 1;                                      // 0x4136ad: mov edi, 0x1
          } else if (var_18.isMobileObject() !== 0) { // 0x413684..0x413690: ecx = eax; call [vt+0x94]; test eax, eax; je 0x4136b2
            // 0x413692..0x4136a9: ecx = [ebp-0x18]; call [vt+0x78]; push eax; ecx = [esi+0x8b4];
            //                     call sub_43c184; mov ecx, eax; pop eax; cmp eax, ecx; jne 0x4136b2
            const t = var_18.getOwner();
            if (t === this.world.getLocalPlayer()) {
              edi = 1;                                    // 0x4136ad: mov edi, 0x1
            }
          }
          // 0x4136b2
          if (edi !== 0 && ebx.isMobileObject() !== 0) { // 0x4136b2..0x4136c2: test edi, edi; je 0x4136e5; call [vt+0x94]; je 0x4136e5
            // 0x4136c4..0x4136dc: call [ebx vt+0x78]; push eax; ecx = [esi+0x8b4]; call sub_43c184;
            //                     mov ecx, eax; pop eax; cmp eax, ecx; jne 0x4136e5
            const t = ebx.getOwner();
            if (t === this.world.getLocalPlayer()) {
              edi = 1;                                    // 0x4136de: mov edi, 0x1
            } else {
              edi = 0;                                    // 0x4136e5: xor edi, edi
            }
          } else {
            edi = 0;                                      // 0x4136e5: xor edi, edi
          }
          // 0x4136e7..0x4136fb: ecx = ebx; call [vt+0x0]; cmp eax, 2; je 0x4136fd;
          //                     call [vt+0x0]; cmp eax, 3; jne 0x413701
          if (ebx.getKind() === 2 || ebx.getKind() === 3) {
            edi = 0;                                      // 0x4136fd: xor edi, edi
            ebx = 0;                                      // 0x4136ff: xor ebx, ebx
          }
          // 0x413701..0x413709: test byte [ebp+0x10], 4; je 0x413718; test edi, edi; je 0x413718
          if ((keyFlags & 4) !== 0 && edi !== 0) {
            this.toggleObjectSelection(ebx);                         // 0x41370b..0x41370e: push ebx; ecx = esi; call sub_409b84
          } else {
            this.selectOnly(ebx);                         // 0x413718..0x41371b: push ebx; ecx = esi; call sub_4146e0
          }
        }
        this.rubberBandState = 0;                              // 0x41360d..0x41360f: xor eax, eax; mov [esi+0x8cc], eax
        return 0;                                         // 0x413615..0x41361b: ret 0xc
      }
      if (state !== 2) {                                  // 0x413462..0x413465: cmp edx, 2; jne 0x41360d
        this.rubberBandState = 0;                              // 0x41360d..0x41360f
        return 0;                                         // 0x41361b
      }
      // 0x41346b: rubber-band end point, clamped to the view rectangle
      this.rubberBandEndX = ecx;                              // 0x41346b: mov [esi+0x8d8], ecx
      if (ecx < this.mapViewLeft) {                        // 0x413471..0x413479: cmp ecx, edx; jge 0x413481 (signed)
        this.rubberBandEndX = this.mapViewLeft;                // 0x41347b: mov [esi+0x8d8], edx
      }
      {
        const eax = (this.mapViewLeft + this.mapViewWidth) | 0; // 0x413481..0x413487: eax = [esi+0x900] + [esi+0x908]
        if (eax < this.rubberBandEndX) {                      // 0x41348d..0x413493: cmp eax, [esi+0x8d8]; jge 0x41349b
          this.rubberBandEndX = eax;                          // 0x413495: mov [esi+0x8d8], eax
        }
      }
      {
        const eax = lo16u(mouseY);                            // 0x41349b: movzx eax, word [ebp+0xc]
        this.rubberBandEndY = eax;                            // 0x41349f: mov [esi+0x8dc], eax
        if (eax < this.mapViewTop) {                      // 0x4134a5..0x4134ad: cmp eax, ecx; jge 0x4134b5
          this.rubberBandEndY = this.mapViewTop;              // 0x4134af: mov [esi+0x8dc], ecx
        }
      }
      {
        const eax = (this.mapViewTop + this.mapViewHeight) | 0; // 0x4134b5..0x4134bb: eax = [esi+0x904] + [esi+0x90c]
        if (eax < this.rubberBandEndY) {                      // 0x4134c1..0x4134c7: cmp eax, [esi+0x8dc]; jge 0x4134cf
          this.rubberBandEndY = eax;                          // 0x4134c9: mov [esi+0x8dc], eax
        }
      }
      {
        const eax = this.rubberBandStartX;                      // 0x4134cf: mov eax, [esi+0x8d0]
        const c = this.rubberBandEndX;                        // 0x4134d5: mov ecx, [esi+0x8d8]
        if (eax > c) {                                    // 0x4134db..0x4134dd: cmp eax, ecx; jle 0x4134ed (signed)
          this.rubberBandStartX = c;                            // 0x4134e1: mov [esi+0x8d0], ecx
          this.rubberBandEndX = eax;                          // 0x4134e7: mov [esi+0x8d8], edx (= eax)
        }
      }
      {
        const eax = this.rubberBandStartY;                      // 0x4134ed: mov eax, [esi+0x8d4]
        const c = this.rubberBandEndY;                        // 0x4134f3: mov ecx, [esi+0x8dc]
        if (eax > c) {                                    // 0x4134f9..0x4134fb: cmp eax, ecx; jle 0x41350b (signed)
          this.rubberBandStartY = c;                            // 0x4134ff: mov [esi+0x8d4], ecx
          this.rubberBandEndY = eax;                          // 0x413505: mov [esi+0x8dc], edx (= eax)
        }
      }
      // 0x41350b..0x41354d: convert from screen to map coordinates (+ scroll - view origin)
      this.rubberBandStartX = (this.rubberBandStartX + ((this.scrollX - this.mapViewLeft) | 0)) | 0; // 0x41350b..0x413517
      this.rubberBandEndX = (this.rubberBandEndX + ((this.scrollX - this.mapViewLeft) | 0)) | 0; // 0x41351d..0x413529
      this.rubberBandStartY = (this.rubberBandStartY + ((this.scrollY - this.mapViewTop) | 0)) | 0; // 0x41352f..0x41353b
      this.rubberBandEndY = (this.rubberBandEndY + ((this.scrollY - this.mapViewTop) | 0)) | 0; // 0x413541..0x41354d
      // 0x413553..0x41355f: push 0; push 4; push 3; ecx = [esi+0x8b4]; call sub_43aef0 (ret 4: pops only the 3).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing,
      // _abi.md §8 proven: sub_413350 0x41356a, pushes 0x413553/0x413555).
      const edi = this.world.getCategoryList(3);         // 0x413564: mov edi, eax
      let ebx: any = edi.seek(4, 0);               // 0x413566..0x41356c: ecx = edi; call [edx]; mov ebx, eax
      if (ebx !== 0) {                                    // 0x41356e..0x413570: test ebx, ebx; je 0x41360d
        // var_10 = &this->+0x8d0 (0x413576..0x41357c); [var_10] is re-read at each use below
        const var_1c = localRef(0);                       // [ebp-0x1c]: written by sub_414a30 before it is read
        const var_20 = localRef(0);                       // [ebp-0x20]: written by sub_414a30 before it is read
        do {
          // 0x41357f..0x41358b: lea ecx, [ebp-0x1c]; push ecx; lea ecx, [ebp-0x20]; push ecx; ecx = ebx; call [vt+0x60]
          // 0x41358e..0x413591: push eax; ecx = esi; call sub_414a30. The two pointers pushed before vt+0x60 are
          // sub_414a30's 2nd/3rd args (_abi.md §8 proven: sub_413350 0x413591, pushes 0x413582/0x413586).
          const eax = ebx.getPosition();
          this.cellToScreen(eax, var_20, var_1c);
          // 0x413596..0x41359e: ecx = [[ebp-0x10]]; cmp ecx, [ebp-0x20]; jge 0x4135f9 (signed)
          // 0x4135a0..0x4135a9: cmp [esi+0x8d8], [ebp-0x20]; jle 0x4135f9
          // 0x4135ab..0x4135b4: cmp [esi+0x8d4], [ebp-0x1c]; jge 0x4135f9
          // 0x4135b6..0x4135c9: call [ebx vt+0xb8]; add eax, [esi+0x8dc]; cmp eax, [ebp-0x1c]; jle 0x4135f9
          // 0x4135cb..0x4135d8: call [ebx vt+0x18c]; cmp eax, 7; je 0x4135f9
          if (this.rubberBandStartX < var_20.get()
              && this.rubberBandEndX > var_20.get()
              && this.rubberBandStartY < var_1c.get()
              && ((ebx.getPickHeight() + this.rubberBandEndY) | 0) > var_1c.get()
              && ebx.getUnitType() !== 7) {
            if (var_14 !== 0) {                           // 0x4135da..0x4135de: cmp [ebp-0x14], 0; je 0x4135ea
              this.toggleObjectSelection(ebx);                       // 0x4135e0..0x4135e3: push ebx; ecx = esi; call sub_409b84
            } else {
              var_14 = 1;                                 // 0x4135ea: mov dword [ebp-0x14], 0x1
              this.selectOnly(ebx);                       // 0x4135f1..0x4135f4: push ebx; ecx = esi; call sub_4146e0
            }
          }
          // 0x4135f9..0x413607: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax; test ebx, ebx; jne 0x41357f
          ebx = edi.seek(5, 0);
        } while (ebx !== 0);
      }
      this.rubberBandState = 0;                                // 0x41360d..0x41360f: xor eax, eax; mov [esi+0x8cc], eax
      return 0;                                           // 0x413615..0x41361b: ret 0xc
    }

    // Port of sub_413a04 — PseudoC-result/sub_413a04.c; ghidra fcn.00413a04.c; disasm 0x413a04
    // thiscall (this = CGameScreen, s0 = x (low word), s1 = y (low word)), ret 8.
    // Mouse move: forwards to an open sub-window, else updates the cursor zone (+0x940), the hovered HUD
    // button (+0x890), the rubber band (+0x8cc/+0x8d8/+0x8dc) and the edge-scroll flags (+0x924/+0x928).
    // The only caller (sub_41adb0 0x41b9e7) ignores eax; the port returns the eax value the original leaves.
    /** Mouse move: updates cursor zone, hovered button, rubber band and edge-scroll flags. */
    onMouseMove(mouseX: any, mouseY: any): any {
      const di = lo16u(mouseX);                               // 0x413a0f: mov di, word [ebp+0x8]
      const ecx0 = this.infoWindow;                       // 0x413a13: mov ecx, [esi+0xaf0]
      if (ecx0 !== 0) {                                   // 0x413a19..0x413a1b: test ecx, ecx; je 0x413a2f
        // 0x413a1d..0x413a21: push [ebp+0xc]; push edi; call sub_4480c1 (ecx = [esi+0xaf0])
        return ecx0.updateHoveredButton(di, mouseY);                  // 0x413a26..0x413a2c: ret 8 (eax = sub_4480c1's result)
      }
      if (this.allyWindow !== 0) {                        // 0x413a2f..0x413a36: cmp [esi+0x944], 0; jne 0x413dd2
        // 0x413dd2..0x413ddc: push [ebp+0xc]; push edi; ecx = [esi+0x944]; call sub_45c0a0
        return this.allyWindow.handleMouseMove(di, mouseY);       // 0x413de1..0x413de7: ret 8
      }
      if (this.messageSendWindow !== 0) {                        // 0x413a3c..0x413a43: cmp [esi+0xa14], 0; jne 0x413dea
        // 0x413dea..0x413df4: push [ebp+0xc]; push edi; ecx = [esi+0xa14]; call sub_45da20
        return this.messageSendWindow.handleMouseMove(di, mouseY);       // 0x413df9..0x413dff: ret 8
      }
      if (this.rankWindow !== 0) {                        // 0x413a49..0x413a50: cmp [esi+0xa20], 0; jne 0x413e02
        // 0x413e02..0x413e0c: push [ebp+0xc]; push edi; ecx = [esi+0xa20]; call sub_4603f0
        return this.rankWindow.handleMouseMove(di, mouseY);       // 0x413e11..0x413e17: ret 8
      }
      if (this.moneyWindow !== 0) {                        // 0x413a56..0x413a5d: cmp [esi+0xae4], 0; jne 0x413e1a
        // 0x413e1a..0x413e24: push [ebp+0xc]; push edi; ecx = [esi+0xae4]; call sub_463450
        return this.moneyWindow.handleMouseMove(di, mouseY);       // 0x413e29..0x413e2f: ret 8
      }
      // 0x413a63: ecx = &this->+0x940
      if (this.hoveredMenuButton > -1) {                         // 0x413a69..0x413a6c: cmp [ecx], -1; jle 0x413bcb (signed)
        this.hoveredMenuButton = 0;                              // 0x413a72: mov dword [ecx], 0x0
        const y = lo16u(mouseY);                              // movzx edx/ecx, word [ebp+0xc] (re-read at each test)
        // 0x413a78..0x413a9f: zone 1 = rect [0x476c58] x1, [0x476c5c] y1, [0x476c60] x2, [0x476c64] y2
        //   (cmp jl / jg: inclusive bounds, signed)
        if (!(di < ro_i32(0x476c58)) && !(di > ro_i32(0x476c60))
            && !(y < ro_i32(0x476c5c)) && !(y > ro_i32(0x476c64))) {
          this.hoveredMenuButton = 1;                            // 0x413a9f: mov dword [ecx], 0x1
        }
        // 0x413aa5..0x413acc: zone 2 = rect [0x476c68], [0x476c6c], [0x476c70], [0x476c74]
        if (!(di < ro_i32(0x476c68)) && !(di > ro_i32(0x476c70))
            && !(y < ro_i32(0x476c6c)) && !(y > ro_i32(0x476c74))) {
          this.hoveredMenuButton = 2;                            // 0x413acc: mov dword [esi+0x940], 0x2
        }
        // 0x413ad6..0x413afd: zone 3 = rect [0x476c78], [0x476c7c], [0x476c80], [0x476c84]
        if (!(di < ro_i32(0x476c78)) && !(di > ro_i32(0x476c80))
            && !(y < ro_i32(0x476c7c)) && !(y > ro_i32(0x476c84))) {
          this.hoveredMenuButton = 3;                            // 0x413afd: mov dword [esi+0x940], 0x3
        }
        // 0x413b07..0x413b2e: zone 4 = rect [0x476c88], [0x476c8c], [0x476c90], [0x476c94]
        if (!(di < ro_i32(0x476c88)) && !(di > ro_i32(0x476c90))
            && !(y < ro_i32(0x476c8c)) && !(y > ro_i32(0x476c94))) {
          this.hoveredMenuButton = 4;                            // 0x413b2e: mov dword [esi+0x940], 0x4
        }
        // 0x413b38..0x413b5f: zone 5 = rect [0x476c98], [0x476c9c], [0x476ca0], [0x476ca4]
        if (!(di < ro_i32(0x476c98)) && !(di > ro_i32(0x476ca0))
            && !(y < ro_i32(0x476c9c)) && !(y > ro_i32(0x476ca4))) {
          this.hoveredMenuButton = 5;                            // 0x413b5f: mov dword [esi+0x940], 0x5
        }
        // 0x413b69..0x413b90: zone 6 = rect [0x476c48], [0x476c4c], [0x476c50], [0x476c54]
        if (!(di < ro_i32(0x476c48)) && !(di > ro_i32(0x476c50))
            && !(y < ro_i32(0x476c4c)) && !(y > ro_i32(0x476c54))) {
          this.hoveredMenuButton = 6;                            // 0x413b90: mov dword [esi+0x940], 0x6
        }
        // 0x413b9a..0x413bc1: zone 7 = rect [0x476ca8], [0x476cac], [0x476cb0], [0x476cb4]
        if (!(di < ro_i32(0x476ca8)) && !(di > ro_i32(0x476cb0))
            && !(y < ro_i32(0x476cac)) && !(y > ro_i32(0x476cb4))) {
          this.hoveredMenuButton = 7;                            // 0x413bc1: mov dword [esi+0x940], 0x7
        }
      }
      // 0x413bcb
      if (this.isSyncWindowShown !== 0 || this.isBannerShown !== 0) { // 0x413bcb..0x413bdf: cmp [esi+0xa3c], 0; jne; cmp [esi+0xa40], 0; jne 0x413dc9
        return; // eax not set: original returns caller's stale eax (0x413dc9..0x413dcf; no eax write since entry)
      }
      let eax: any;
      this.tooltipButtonIndex = -1;                               // 0x413be5: mov dword [esi+0x890], 0xffffffff
      // 0x413bef..0x413c10: ebx = 0; [ebp-0x28] = movzx y; [ebp-0x24] = movzx x; [ebp-0x20] = &this->+0x1c;
      //                     [ebp-0x1c] = &this->+0x890; [ebp-0x8] = this+0x20 (CHudButton[0])
      const var_28 = lo16u(mouseY);
      const var_24 = di;
      let ebx: any = 0;
      do {
        // 0x413c13..0x413c23: push 0; push [ebp-0x28]; push [ebp-0x24]; push [[ebp-0x20]]; ecx = [ebp-0x8]; call sub_402306
        eax = this.hudButtons[ebx].containsPoint(this.sprites, var_24, var_28, 0);
        if (eax !== 0) {                                  // 0x413c28..0x413c2a: test eax, eax; je 0x413c31
          this.tooltipButtonIndex = ebx;                          // 0x413c2c..0x413c2f: ecx = [ebp-0x1c]; mov [ecx], ebx
        }
        ebx = (ebx + 1) | 0;                              // 0x413c31..0x413c35: add [ebp-0x8], 0x78; inc ebx
      } while (ult(ebx, 6));                              // 0x413c36..0x413c39: cmp ebx, 6; jb 0x413c13 (unsigned)
      ebx = 6;                                            // 0x413c3b: mov ebx, 0x6
      // 0x413c40..0x413c62: [ebp-0x18] = movzx y; [ebp-0x14] = movzx x; [ebp-0x10] = &this->+0x1c;
      //                     [ebp-0xc] = &this->+0x890; [ebp-0x4] = this+0x2f0 (field_0x20[6], §12g)
      const var_18 = lo16u(mouseY);
      const var_14 = di;
      do {
        // 0x413c65..0x413c75: push 0; push [ebp-0x18]; push [ebp-0x14]; push [[ebp-0x10]]; ecx = [ebp-0x4]; call sub_402306
        eax = this.hudButtons[ebx].containsPoint(this.sprites, var_14, var_18, 0);
        if (eax !== 0) {                                  // 0x413c7a..0x413c7c: test eax, eax; je 0x413c83
          this.tooltipButtonIndex = ebx;                          // 0x413c7e..0x413c81: ecx = [ebp-0xc]; mov [ecx], ebx
        }
        ebx = (ebx + 1) | 0;                              // 0x413c83..0x413c87: add [ebp-0x4], 0x78; inc ebx
      } while (ult(ebx, 0x12));                           // 0x413c88..0x413c8b: cmp ebx, 0x12; jb 0x413c65 (unsigned)
      if (this.activeSlider > -1) {                         // 0x413c8d..0x413c94: cmp [esi+0x8a8], -1; jle 0x413cd5 (signed)
        // 0x413c96..0x413c99: movzx ebx, di; sub ebx, [0x476bf8]
        ebx = (di - ro_i32(0x476bf8)) | 0;
        if (ebx < 0) {                                    // 0x413c9f..0x413ca3: xor ecx, ecx; cmp ebx, ecx; jns 0x413ca7
          ebx = 0;                                        // 0x413ca5: mov ebx, ecx
        }
        const c = (ro_i32(0x476c00) - ro_i32(0x476bf8)) | 0; // 0x413ca7..0x413cad: ecx = [0x476c00] - [0x476bf8]
        if (c < ebx) {                                    // 0x413cb3..0x413cb5: cmp ecx, ebx; jge 0x413cb9 (signed)
          ebx = c;                                        // 0x413cb7: mov ebx, ecx
        }
        // 0x413cb9..0x413cbf: ecx = [esi+0x8a8]; mov [esi+4*ecx+0x894], ebx
        this.sliderValues[this.activeSlider] = ebx | 0;
        // 0x413cc6..0x413cd0: push 1; push [esi+0x8a8]; ecx = esi; call sub_409c60
        eax = this.rebalanceSliders(this.activeSlider, 1);
      }
      // 0x413cd5
      const ecx = di;                                     // 0x413cd5: movzx ecx, di
      let edx: any = this.mapViewLeft;                          // 0x413cd8: mov edx, [esi+0x900]
      // 0x413cde..0x413d02: inside the view rectangle?
      //   cmp ecx, edx; jl 0x413d59; edx += [esi+0x908]; cmp edx, ecx; jle 0x413d59;
      //   movzx edx, word [ebp+0xc]; eax = [esi+0x904]; cmp edx, eax; jl 0x413d59;
      //   eax += [esi+0x90c]; cmp eax, edx; jle 0x413d59
      let inView: any = false;
      if (!(ecx < edx)) {
        edx = (edx + this.mapViewWidth) | 0;
        if (!(edx <= ecx)) {
          edx = lo16u(mouseY);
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
        // 0x413d04..0x413d0e: ebx = [esi+0x8d8]; movzx edx, word [ebp+0xc]; sub ebx, edx
        // (the original subtracts y from the x end point +0x8d8 here; ported as written)
        ebx = (this.rubberBandEndX - lo16u(mouseY)) | 0;
        eax = (this.rubberBandStartX - ecx) | 0;                // 0x413d10..0x413d16: eax = [esi+0x8d0]; sub eax, ecx
        if (eax < 0) {                                    // 0x413d18..0x413d1a: test eax, eax; jns 0x413d1e
          eax = (-eax) | 0;                               // 0x413d1c: neg eax
        }
        if (ebx < 0) {                                    // 0x413d1e..0x413d20: test ebx, ebx; jns 0x413d24
          ebx = (-ebx) | 0;                               // 0x413d22: neg ebx
        }
        // 0x413d24..0x413d38: cmp [esi+0x8cc], 0; jle 0x413d70; ecx = 5; cmp eax, ecx; jle 0x413d70; cmp ebx, ecx; jle 0x413d70
        if (this.rubberBandState > 0 && eax > 5 && ebx > 5) {
          this.rubberBandState = 2;                            // 0x413d3a: mov dword [esi+0x8cc], 0x2
          this.rubberBandEndX = di;                           // 0x413d44..0x413d47: movzx ecx, di; mov [esi+0x8d8], ecx
          this.rubberBandEndY = lo16u(mouseY);                    // 0x413d4d..0x413d51: movzx ecx, word [ebp+0xc]; mov [esi+0x8dc], ecx
        }
      } else {
        // 0x413d59
        if (this.rubberBandState === 2) {                      // 0x413d59..0x413d60: cmp [esi+0x8cc], 2; je 0x413e32
          // 0x413e32..0x413e35: movzx ecx, di; mov [esi+0x8d8], ecx
          this.rubberBandEndX = di;
          if (di < this.mapViewLeft) {                     // 0x413e3b..0x413e43: cmp ecx, edx; jge 0x413e4b (signed)
            this.rubberBandEndX = this.mapViewLeft;            // 0x413e45: mov [esi+0x8d8], edx
          }
          {
            const c = (this.mapViewLeft + this.mapViewWidth) | 0; // 0x413e4b..0x413e51: ecx = [esi+0x900] + [esi+0x908]
            if (c < this.rubberBandEndX) {                    // 0x413e57..0x413e5d: cmp ecx, [esi+0x8d8]; jge 0x413e65
              this.rubberBandEndX = c;                        // 0x413e5f: mov [esi+0x8d8], ecx
            }
          }
          {
            const c = lo16u(mouseY);                          // 0x413e65: movzx ecx, word [ebp+0xc]
            this.rubberBandEndY = c;                          // 0x413e69: mov [esi+0x8dc], ecx
            if (c < this.mapViewTop) {                    // 0x413e6f..0x413e77: cmp ecx, edx; jge 0x413e7f
              this.rubberBandEndY = this.mapViewTop;          // 0x413e79: mov [esi+0x8dc], edx
            }
          }
          {
            const c = (this.mapViewTop + this.mapViewHeight) | 0; // 0x413e7f..0x413e85: ecx = [esi+0x904] + [esi+0x90c]
            if (c < this.rubberBandEndY) {                    // 0x413e8b..0x413e91: cmp ecx, [esi+0x8dc]; jge 0x413d70
              this.rubberBandEndY = c;                        // 0x413e97: mov [esi+0x8dc], ecx
            }
          }
          // 0x413e9d: jmp 0x413d70
        } else {
          this.rubberBandState = 0;                            // 0x413d66: mov dword [esi+0x8cc], 0x0
        }
      }
      // 0x413d70..0x413d7b: ecx = -1; mov [esi+0x924], ecx; mov [esi+0x928], ecx
      this.edgeScrollDirX = -1;
      this.edgeScrollDirY = -1;
      if (!ugt(di, 1)) {                                  // 0x413d81..0x413d85: cmp di, 1; ja 0x413d93 (unsigned 16)
        this.edgeScrollDirX = 0;                              // 0x413d87: mov dword [esi+0x924], 0x0
      } else if (!ult(di, 0x31e)) {                       // 0x413d93..0x413d98: cmp di, 0x31e; jb 0x413da4 (unsigned 16)
        this.edgeScrollDirX = 1;                              // 0x413d9a: mov dword [esi+0x924], 0x1
      }
      if (!ugt(lo16u(mouseY), 1)) {                           // 0x413da4..0x413da9: cmp word [ebp+0xc], 1; ja 0x413db7 (unsigned 16)
        this.edgeScrollDirY = 0;                              // 0x413dab: mov dword [esi+0x928], 0x0
      } else if (!ult(lo16u(mouseY), 0x256)) {                // 0x413db7..0x413dbd: cmp word [ebp+0xc], 0x256; jb 0x413dc9 (unsigned 16)
        this.edgeScrollDirY = 1;                              // 0x413dbf: mov dword [esi+0x928], 0x1
      }
      return eax;                                         // 0x413dc9..0x413dcf: ret 8 (eax = last value written above)
    }

    // Port of sub_413ea2 — PseudoC-result/sub_413ea2.c; ghidra fcn.00413ea2.c; disasm 0x413ea2
    // thiscall (this = CGameScreen, s0 = x (low word), s1 = y (low word)), ret 8 (0x414018).
    // Right-button press: when no sub-window is open, orders the selected units to the clicked target
    // (an object hit in the map view, or a map cell clicked on the minimap rectangle [0x476ba8..0x476bb4]).
    // The only caller (sub_41adb0 0x41b9bb) ignores eax; the port returns the eax value the original leaves.
    /** Right-click: orders the selected units to the clicked map object or minimap cell. */
    onRightButtonDown(mouseX: any, mouseY: any): any {
      let var_28: any = 0;                                     // 0x413ead: mov dword [ebp-0x28], 0x0
      let eax: any = GetKeyState(0x10);                        // 0x413eb4..0x413eb6: push 0x10 (VK_SHIFT); call [0x401fd8]
      eax = lo16s(eax) >>> 16;                            // 0x413ebc..0x413ebd: cwde; shr eax, 0x10
      if (lo16u(eax) !== 0) {                             // 0x413ec0..0x413ec3: test ax, ax; je 0x413ecc
        var_28 = 1;                                       // 0x413ec5: mov dword [ebp-0x28], 0x1
      }
      // 0x413ecc..0x413f21: any sub-window open -> 0x414012
      if (this.infoWindow !== 0) return eax;              // 0x413ecc..0x413ed3: cmp [edi+0xaf0], 0; jne 0x414012
      if (this.allyWindow !== 0) return eax;              // 0x413ed9..0x413ee0: cmp [edi+0x944], 0; jne 0x414012
      if (this.messageSendWindow !== 0) return eax;              // 0x413ee6..0x413eed: cmp [edi+0xa14], 0; jne 0x414012
      if (this.rankWindow !== 0) return eax;              // 0x413ef3..0x413efa: cmp [edi+0xa20], 0; jne 0x414012
      if (this.isSyncWindowShown !== 0) return eax;              // 0x413f00..0x413f07: cmp [edi+0xa3c], 0; jne 0x414012
      if (this.isBannerShown !== 0) return eax;              // 0x413f0d..0x413f14: cmp [edi+0xa40], 0; jne 0x414012
      if (this.moneyWindow !== 0) return eax;              // 0x413f1a..0x413f21: cmp [edi+0xae4], 0; jne 0x414012
      eax = lo16u(mouseX);                                    // 0x413f27: movzx eax, word [ebp+0x8]
      // 0x413f2b..0x413f4d: cmp eax, [0x476ba8]; jl 0x413f53; cmp eax, [0x476bb0]; jg 0x413f53;
      //   movzx ecx, word [ebp+0xc]; cmp ecx, [0x476bac]; jl 0x413f53; cmp ecx, [0x476bb4]; jle 0x41401b
      if (!(eax < ro_i32(0x476ba8)) && !(eax > ro_i32(0x476bb0))
          && !(lo16u(mouseY) < ro_i32(0x476bac)) && lo16u(mouseY) <= ro_i32(0x476bb4)) {
        // 0x41401b: click on the minimap rectangle [0x476ba8 left, 0x476bac top, 0x476bb0 right, 0x476bb4 bottom]
        // 0x41401b..0x414038: copy the rectangle to locals
        const var_38 = ro_i32(0x476ba8);                    // 0x41401b..0x414020
        const var_34 = ro_i32(0x476bac);                    // 0x414023..0x414028
        const var_30 = ro_i32(0x476bb0);                    // 0x41402b..0x414030
        const var_2c = ro_i32(0x476bb4);                    // 0x414033..0x414038
        // 0x41403b..0x414046: [ebp-0x8] = &this->+0x8b4; ecx = [ecx]; call sub_414cd0
        // 0x41404b..0x41404f: cmp ax, 0x64; jg 0x41421c (signed 16)
        const big = lo16s(this.world.getMapWidth()) > 0x64;
        let var_40: any;                                         // word [ebp-0x40]: target cell x
        let var_3e: any;                                         // word [ebp-0x3e]: target cell y
        let esi: any;
        let ebx: any;
        if (!big) {
          // 0x414055..0x41405b: eax = var_30 - var_38; push eax
          // 0x41405c..0x414068: ecx = [[ebp-0x8]]; call sub_414cd0; mov ebx, eax; movsx ebx, bx
          ebx = lo16s(this.world.getMapWidth());
          // 0x41406b..0x414076: ecx = [[ebp-0x8]]; call sub_414cf0; cwde; add ebx, eax
          ebx = (ebx + lo16s(this.world.getMapHeight())) | 0;
          // 0x414078..0x414080: pop eax; sub eax, ebx; cdq; sub eax, edx; sar eax; mov [ebp-0x44], eax
          const var_44 = ((((var_30 - var_38) | 0) - ebx) | 0) / 2 | 0;
          esi = lo16u(mouseY);                                  // 0x414083: movzx esi, word [ebp+0xc]
          // 0x414087..0x414094: eax = var_2c - var_34 - ebx; cdq; sub eax, edx; sar eax; add eax, var_34
          eax = ((((((var_2c - var_34) | 0) - ebx) | 0) / 2 | 0) + var_34) | 0;
          esi = (esi - eax) | 0;                            // 0x414097: sub esi, eax
          // 0x414099..0x4140a5: movzx ecx, word [ebp+0x8]; edx = var_44 + var_38; sub ecx, edx; mov [ebp-0x48], ecx
          const var_48 = (lo16u(mouseX) - ((var_44 + var_38) | 0)) | 0;
          if (var_48 >= ebx) return eax;                    // 0x4140a8..0x4140aa: cmp ecx, ebx; jge 0x414012 (signed)
          if (esi >= ebx) return eax;                       // 0x4140b0..0x4140b2: cmp esi, ebx; jge 0x414012
          // 0x4140b8..0x4140c5: edx = [ebp-0x8]; ecx = [edx]; call sub_414cf0; cwde; cmp eax, esi; jle 0x4140f9
          if (lo16s(this.world.getMapHeight()) > esi) {
            // 0x4140c7..0x4140d0: ecx = esi; push ecx; eax = ecx; push eax; eax = var_48; push eax
            // 0x4140d1..0x4140dd: ecx = [edx]; call sub_414cf0; mov ecx, eax; movsx ecx, cx; sub ecx, esi
            let c: any = (lo16s(this.world.getMapHeight()) - esi) | 0;
            // 0x4140df..0x4140e7: pop eax (var_48); sub eax, ecx; cdq; sub eax, edx; sar eax; mov ecx, eax
            c = (((var_48 - c) | 0) / 2) | 0;
            eax = (esi - c) | 0;                            // 0x4140e9..0x4140ea: pop eax (esi); sub eax, ecx
            var_3e = lo16s(eax);                            // 0x4140ec: mov word [ebp-0x3e], ax
            var_40 = lo16s((esi - eax) | 0);                // 0x4140f0..0x4140f3: pop ecx (esi); sub ecx, eax; mov word [ebp-0x40], cx
          } else {
            // 0x4140f9..0x41410c: ecx = esi; push ecx; ecx = [edi+0x8b4]; call sub_414cf0; cwde; dec eax;
            //                     pop ecx; sub ecx, eax; mov [ebp-0x44], ecx
            const var_44b = (esi - ((lo16s(this.world.getMapHeight()) - 1) | 0)) | 0;
            // 0x41410f..0x41411d: edx = esi; push edx; ecx = [edi+0x8b4]; call sub_414cf0; push eax (full eax)
            const t = this.world.getMapHeight();
            // 0x41411e..0x414129: eax = var_48 - var_44; cdq; sub eax, edx; sar eax; mov ecx, eax
            const c = (((var_48 - var_44b) | 0) / 2) | 0;
            // 0x41412b..0x41412c: pop eax (sub_414cf0's full eax); sub eax, ecx
            // UNVERIFIED: the upper 16 bits of sub_414cf0's eax are the high half of the CWorld pointer
            // (0x414cd4..0x414cfa only load ax); only the low word is stored below, but the value left in eax
            // (returned at 0x414012 on the following early exits) has unrepresentable upper bits.
            eax = (t - c) | 0;
            var_3e = lo16s(eax);                            // 0x41412e: mov word [ebp-0x3e], ax
            var_40 = lo16s((esi - eax) | 0);                // 0x414132..0x414135: pop edx (esi); sub edx, eax; mov word [ebp-0x40], dx
          }
          // 0x414139..0x414178: shared tail below (ebp-0x24 holds this+0x8b8 there)
        } else {
          // 0x41421c..0x414222: eax = var_30 - var_38; push eax
          // 0x414223..0x414235: [ebp-0x4] = &this->+0x8b4; ecx = [ecx]; call sub_414cd0; mov ebx, eax; movsx ebx, bx
          ebx = lo16s(this.world.getMapWidth());
          // 0x414238..0x414240: pop eax; sub eax, ebx; cdq; sub eax, edx; sar eax; mov [ebp-0x44], eax
          const var_44 = ((((var_30 - var_38) | 0) - ebx) | 0) / 2 | 0;
          esi = lo16u(mouseY);                                  // 0x414243: movzx esi, word [ebp+0xc]
          // 0x414247..0x414254: eax = var_2c - var_34 - ebx; cdq; sub eax, edx; sar eax; add eax, var_34
          eax = ((((((var_2c - var_34) | 0) - ebx) | 0) / 2 | 0) + var_34) | 0;
          esi = (esi - eax) | 0;                            // 0x414257: sub esi, eax
          // 0x414259..0x414265: movzx ecx, word [ebp+0x8]; edx = var_44 + var_38; sub ecx, edx; mov [ebp-0x48], ecx
          let var_48: any = (lo16u(mouseX) - ((var_44 + var_38) | 0)) | 0;
          if (var_48 >= ebx) return eax;                    // 0x414268..0x41426a: cmp ecx, ebx; jge 0x414012 (signed)
          if (esi >= ebx) return eax;                       // 0x414270..0x414272: cmp esi, ebx; jge 0x414012
          var_48 = (var_48 + var_48) | 0;                   // 0x414278..0x41427d: edx = var_48; add edx, edx; mov [ebp-0x48], edx
          esi = (esi + esi) | 0;                            // 0x414280: add esi, esi
          // 0x414282..0x41428f: ecx = [[ebp-0x4]]; call sub_414cf0; cwde; cmp eax, esi; jle 0x4142c5
          if (lo16s(this.world.getMapHeight()) > esi) {
            // 0x414291..0x414299: ecx = esi; push ecx; eax = ecx; push eax; eax = edx (var_48); push eax
            // 0x41429a..0x4142a9: edx = [ebp-0x4]; ecx = [edx]; call sub_414cf0; mov ecx, eax; movsx ecx, cx; sub ecx, esi
            let c: any = (lo16s(this.world.getMapHeight()) - esi) | 0;
            // 0x4142ab..0x4142b3: pop eax (var_48); sub eax, ecx; cdq; sub eax, edx; sar eax; mov ecx, eax
            c = (((var_48 - c) | 0) / 2) | 0;
            eax = (esi - c) | 0;                            // 0x4142b5..0x4142b6: pop eax (esi); sub eax, ecx
            var_3e = lo16s(eax);                            // 0x4142b8: mov word [ebp-0x3e], ax
            var_40 = lo16s((esi - eax) | 0);                // 0x4142bc..0x4142bf: pop ecx (esi); sub ecx, eax; mov word [ebp-0x40], cx
          } else {
            // 0x4142c5..0x4142d8: ecx = esi; push ecx; ecx = [edi+0x8b4]; call sub_414cf0; cwde; dec eax;
            //                     pop ecx; sub ecx, eax; mov [ebp-0x44], ecx
            const var_44b = (esi - ((lo16s(this.world.getMapHeight()) - 1) | 0)) | 0;
            // 0x4142db..0x4142e9: edx = esi; push edx; ecx = [edi+0x8b4]; call sub_414cf0; push eax (full eax)
            const t = this.world.getMapHeight();
            // 0x4142ea..0x4142f5: eax = var_48 - var_44; cdq; sub eax, edx; sar eax; mov ecx, eax
            const c = (((var_48 - var_44b) | 0) / 2) | 0;
            // 0x4142f7..0x4142f8: pop eax (sub_414cf0's full eax); sub eax, ecx
            // UNVERIFIED: upper 16 bits of sub_414cf0's eax are the high half of the CWorld pointer (see above);
            // only the low word is stored, but eax returned on the following early exits has wrong upper bits.
            eax = (t - c) | 0;
            var_3e = lo16s(eax);                            // 0x4142fa: mov word [ebp-0x3e], ax
            var_40 = lo16s((esi - eax) | 0);                // 0x4142fe..0x414301: pop edx (esi); sub edx, eax; mov word [ebp-0x40], dx
          }
          // 0x414305..0x414344: same tail as 0x414139..0x414178 (ebp-0x20 holds this+0x8b8 there)
        }
        // 0x414139 / 0x414305: mov ax, word [ebp-0x40]; xor ecx, ecx; cmp ax, cx; js 0x414012
        eax = setLo16(eax, var_40);
        if (var_40 < 0) return eax;
        // 0x414148 / 0x414314: mov dx, word [ebp-0x3e]; cmp dx, cx; js 0x414012
        if (var_3e < 0) return eax;
        // 0x414155..0x414164 / 0x414321..0x414330: ecx = [edi+0x8b4]; call sub_414cd0; cmp ax, word [ebp-0x40]; jle 0x414012
        eax = this.world.getMapWidth();
        // UNVERIFIED: on this exit the original's eax upper 16 bits are the high half of the CWorld pointer.
        if (lo16s(eax) <= var_40) return eax;
        // 0x41416a..0x414178 / 0x414336..0x414344: ecx = [edi+0x8b4]; call sub_414cf0; cmp ax, dx; jle 0x414012
        eax = this.world.getMapHeight();
        // UNVERIFIED: on this exit the original's eax upper 16 bits are the high half of the CWorld pointer.
        if (lo16s(eax) <= var_3e) return eax;
        // 0x41417e..0x41418e / 0x41434a..0x41435a: push 0; push 4; ecx = edi+0x8b8; call [[edi+0x8b8]] (CObList vt+0x0)
        esi = this.selectionList.seek(4, 0);
        if (esi !== 0) {                                    // 0x414190..0x414194 / 0x41435c..0x414360: mov esi, eax; test esi, esi; je
          if (esi.isMobileObject() !== 0) {                // 0x414196..0x4141a2 / 0x414362..0x41436e: call [vt+0x94]; test eax, eax; je
            // 0x4141a4..0x4141ad / 0x414370..0x414379: push dword [ebp-0x40] (word x at -0x40, word y at -0x3e);
            //                     ecx = [edi+0x8b4]; call sub_43ab00
            // 0x4141b2..0x4141bb / 0x41437e..0x414387: push eax; ecx = [edi+0x8b4]; call [vt+0x4]
            const cell = this.world.getCellObjectId(pack16(var_40, var_3e));
            this.markedObject = this.world.getObjectById(cell); // 0x4141be / 0x41438a: mov [edi+0xa28], eax
            this.markerAnimFrame = 0;                            // 0x4141c4 / 0x414390: mov dword [edi+0xa24], 0x0
          }
        }
        if (esi === 0) {                                    // 0x4141ce..0x4141d0 / 0x41439a..0x41439c: test esi, esi; je 0x414012
          return 0;                                         // 0x414012: eax = esi = 0
        }
        // 0x4141d6..0x4141e2 / 0x4143a2..0x4143ae: ebx = &this->+0x8b4; [ebp-0x24]/[ebp-0x20] = this+0x8b8
        do {
          // 0x4141e5 / 0x4143b1: push [ebp-0x28] — stays on the stack through sub_43ab00 (ret 4) and the
          // world vt+0x4 call (ret 4) and becomes vt+0xc8's 2nd arg (_abi.md §8 proven: sub_413ea2 0x4141ff, 0x4143cb).
          // 0x4141e8..0x4141f2 / 0x4143b4..0x4143be: push dword [ebp-0x40]; ecx = [ebx]; call sub_43ab00; push eax
          const cell = this.world.getCellObjectId(pack16(var_40, var_3e));
          // 0x4141f3..0x4141fa / 0x4143bf..0x4143c6: ecx = [ebx]; call [vt+0x4]; push eax
          const target = this.world.getObjectById(cell);
          // 0x4141fb..0x4141ff / 0x4143c7..0x4143cb: ecx = esi; call [vt+0xc8]
          esi.issueOrderOnTarget(target, var_28);
          // 0x414205..0x41420e / 0x4143d1..0x4143da: push 0; push 5; ecx = [ebp-0x24]; call [[ecx]] (CObList vt+0x0)
          esi = this.selectionList.seek(5, 0);
        } while (esi !== 0);                                // 0x414210..0x41421a / 0x4143dc..0x4143e6: test esi, esi; je 0x414012; jmp
        return 0;                                           // 0x414012..0x414018: ret 8 (eax = esi = 0)
      }
      // 0x413f53..0x413f89: inside the view rectangle? (cmp jl / jle, signed)
      let ecx: any = this.mapViewLeft;                          // 0x413f53: mov ecx, [edi+0x900]
      if (eax < ecx) return eax;                          // 0x413f59..0x413f5b: cmp eax, ecx; jl 0x414012
      ecx = (ecx + this.mapViewWidth) | 0;                  // 0x413f61: add ecx, [edi+0x908]
      if (ecx <= eax) return eax;                         // 0x413f67..0x413f69: cmp ecx, eax; jle 0x414012
      ecx = lo16u(mouseY);                                    // 0x413f6f: movzx ecx, word [ebp+0xc]
      let edx: any = this.mapViewTop;                          // 0x413f73: mov edx, [edi+0x904]
      if (ecx < edx) return eax;                          // 0x413f79..0x413f7b: cmp ecx, edx; jl 0x414012
      edx = (edx + this.mapViewHeight) | 0;                  // 0x413f81: add edx, [edi+0x90c]
      if (edx <= ecx) return eax;                         // 0x413f87..0x413f89: cmp edx, ecx; jle 0x414012
      if (lo16s(this.armedButtonIndex) !== -1) return eax;      // 0x413f8f..0x413f97: cmp word [edi+0x8e0], -1; jne 0x414012
      // 0x413f99..0x413fa3: push 0; movzx ecx, word [ebp+0xc]; push ecx; push eax; ecx = edi; call sub_40f701
      const var_3c = this.findObjectAtScreen(eax, lo16u(mouseY), 0);
      if (var_3c === 0) {                                 // 0x413fa8..0x413fad: test eax, eax; mov [ebp-0x3c], eax; je 0x414012
        return 0;                                         // 0x414012..0x414018: ret 8 (eax = 0)
      }
      // 0x413faf..0x413fbf: push 0; push 4; ecx = edi+0x8b8; call [[edi+0x8b8]] (CObList vt+0x0)
      let esi: any = this.selectionList.seek(4, 0);
      if (esi !== 0) {                                    // 0x413fc1..0x413fc5: mov esi, eax; test esi, esi; je 0x413fe8
        if (esi.isMobileObject() !== 0) {                // 0x413fc7..0x413fd3: ecx = esi; call [vt+0x94]; test eax, eax; je 0x413fe8
          this.markedObject = var_3c;                       // 0x413fd5..0x413fd8: ecx = [ebp-0x3c]; mov [edi+0xa28], ecx
          this.markerAnimFrame = 0;                            // 0x413fde: mov dword [edi+0xa24], 0x0
        }
      }
      if (esi === 0) {                                    // 0x413fe8..0x413fea: test esi, esi; je 0x414012
        return 0;                                         // 0x414012: eax = esi = 0
      }
      // 0x413fec: ebx = edi+0x8b8
      do {
        // 0x413ff2..0x413ffc: push [ebp-0x28]; push [ebp-0x3c]; ecx = esi; call [vt+0xc8]
        esi.issueOrderOnTarget(var_3c, var_28);
        // 0x414002..0x41400a: push 0; push 5; ecx = ebx; call [[ebx]] (CObList vt+0x0)
        esi = this.selectionList.seek(5, 0);
      } while (esi !== 0);                                // 0x41400c..0x414010: mov esi, eax; test esi, esi; jne 0x413ff2
      return 0;                                           // 0x414012..0x414018: ret 8 (eax = esi = 0)
    }

    // Port of sub_4143e8 — PseudoC-result/sub_4143e8.c; ghidra fcn.004143e8.c; disasm 0x4143e8
    // __thiscall (ecx = this, s0 = flags dword (tested as al and as byte +1), s1 = game object), ret 8 (0x4144a9/0x4144df).
    /** On object-change message: drops it from selection/groups by flags and may notify the network. */
    handleObjectNotification(flags: any, object: any): any {
      let eax: any = flags;                                     // 0x4143f4: mov eax, [ebp+0x8]
      if ((eax & 0x48) !== 0) {                           // 0x4143f7..0x4143f9: test al, 0x48; je 0x41446c
        this.deselectObject(object);                         // 0x4143fb..0x414401: push [ebp+0xc]; ecx = [ebp-0x14]; call sub_4144e2
        eax = flags;                                       // 0x414406: mov eax, [ebp+0x8]
        if ((eax & 0x8) !== 0) {                          // 0x414409..0x41440b: test al, 0x8; je 0x41446c
          // 0x41440d..0x414415: [ebp-0x10] = this+0x948 (CObList[10])
          let var_c: any = 0;                                  // 0x414418: mov dword [ebp-0xc], 0x0 (byte offset into +0x948)
          do {
            // 0x41441f..0x414439: push 0; push 4; [ebp-0x4] = ecx = [ebp-0x10]+[ebp-0xc];
            //                     [ebp-0x8] = eax = this+[ebp-0xc]+0x948 (same element, index var_c/0x14)
            const var_8 = this.unitGroups[(var_c / 0x14) | 0];
            let ebx: any = var_8.seek(4, 0);     // 0x41443c..0x41443e: call [[eax]] (CObList vt+0x0); mov ebx, eax
            eax = ebx;
            if (ebx !== 0) {                              // 0x414440..0x414442: test ebx, ebx; je 0x41445f
              // 0x414444..0x414447: esi = [ebp-0x8]; edi = [ebp-0x4]
              do {
                if (ebx === object) {                       // 0x41444a..0x41444d: cmp ebx, [ebp+0xc]; je 0x4144ac
                  // 0x4144ac..0x4144b7: eax = [ebp-0xc]; ecx = 0x14; cdq; idiv ecx; mov ebx, eax
                  const ebx_2 = (var_c / 0x14) | 0;
                  // 0x4144b9..0x4144d6: ecx = this+ebx*0x14+0x948; eax = [ecx]; call [eax+0xc] (CObList vt+0xc)
                  const ecx = this.unitGroups[ebx_2];
                  return ecx.removeCurrent();            // 0x4144d9..0x4144df: ret 0x8 (eax = vt+0xc result)
                }
                // 0x41444f..0x414459: push 0; push 5; ecx = edi; call [[esi]] (CObList vt+0x0); mov ebx, eax
                ebx = var_8.seek(5, 0);
                eax = ebx;
              } while (ebx !== 0);                        // 0x41445b..0x41445d: test ebx, ebx; jne 0x41444a
            }
            var_c = var_c + 0x14;                         // 0x41445f: add dword [ebp-0xc], 0x14
          } while (ult(var_c, 0xc8));                     // 0x414463..0x41446a: cmp [ebp-0xc], 0xc8; jb 0x41441f
        }
      }
      if ((byteN(flags, 1) & 0x10) !== 0) {                // 0x41446c..0x414470: test byte [ebp+0x9], 0x10; je 0x4144a3
        this.notifyFlag910 = 1;                           // 0x414472..0x414475: mov dword [eax+0x910], 0x1
        eax = G.data_477994.getCommObject();                  // 0x41447f..0x414485: ecx = [0x477994]; call sub_408e80
        const ebx = eax;                                  // 0x41448a: mov ebx, eax
        if (ebx !== 0) {                                  // 0x41448c..0x41448e: test ebx, ebx; je 0x4144a3
          const r = object.getPlayerNumber();              // 0x414490..0x414495: ecx = [ebp+0xc]; call [[ecx]+0x88]
          eax = ebx.vt3c(r);                 // 0x41449b..0x4144a0: push eax; ecx = ebx; call [[ebx]+0x3c]
        }
      }
      return eax;                                         // 0x4144a3..0x4144a9: ret 0x8
    }

    // Port of sub_4144e2 — PseudoC-result/sub_4144e2.c; ghidra fcn.004144e2.c; disasm 0x4144e2
    // __thiscall (ecx = this, s0 = game object), ret 4 (0x41457b). Removes s0 from the selection list +0x8b8 if present.
    /** Removes the object from the selection list if present, resetting state when it becomes empty. */
    deselectObject(object: any): any {
      // 0x4144f1..0x414500: push 0; push 4; ecx = this+0x8b8; [ebp-0x4] = ecx
      const var_4 = this.selectionList;
      let ebx: any = var_4.seek(4, 0);           // 0x414503..0x414505: call [[ecx]] (CObList vt+0x0); mov ebx, eax
      if (ebx !== 0 && object !== ebx) {                     // 0x414507..0x41450d: test ebx, ebx; je 0x414526; cmp edi, ebx; je 0x414526
        const esi = var_4;                                // 0x41450f: mov esi, [ebp-0x4]
        do {
          ebx = esi.seek(5, 0);               // 0x414512..0x41451c: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
        } while (ebx !== 0 && object !== ebx);               // 0x41451e..0x414524: test ebx, ebx; je 0x414526; cmp edi, ebx; jne 0x414512
      }
      if (ebx === 0) {                                    // 0x414526..0x414528: test ebx, ebx; je 0x414575
        return 0;                                         // 0x414575..0x41457b: eax = ebx = 0 (last list call result)
      }
      object.setSelected(0);                           // 0x41452a..0x414530: push 0; ecx = edi; call [[edi]+0x70]
      // 0x414533..0x414545: ecx = this+0x8b8; call [[this+0x8b8]+0xc] (CObList vt+0xc)
      this.selectionList.removeCurrent();
      // 0x414548..0x414551: ecx = this+0x8bc (CList of +0x8b8); call sub_414d80
      const eax = this.selectionList.field_0x4.getCount();
      if (lo16s(eax) >= 1) {                              // 0x414556..0x41455a: cmp ax, 0x1; jge 0x414575 (signed 16-bit)
        return eax;                                       // 0x414575..0x41457b: eax = sub_414d80 result
      }
      this.armedButtonIndex = -1;                             // 0x41455c..0x41455f: mov word [eax+0x8e0], 0xffff
      return G.data_477994.setCursor(0);                // 0x414568..0x414570: push 0; ecx = [0x477994]; call sub_41e970
    }

    // Port of sub_414683 — PseudoC-result/sub_414683.c; ghidra fcn.00414683.c; disasm 0x414683
    // __thiscall (ecx = this, s0, s1 = button index 0..17, s2, s3, s4), ret 0x14 (0x4146d9). Forwards s0, s2, s3, s4 to
    // sub_402374 on HUD button s1, addressing the 18-button array at +0x20 (§12g; UIObjectsBig.md "Quirk").
    /** Sets command, sprite, tooltip text and hotkey of HUD button buttonIndex (0..17). */
    setHudButton(commandCode: any, buttonIndex: any, spriteIndex: any, text: any, hotkey: any): any {
      const ebx = buttonIndex | 0;                               // 0x41468b: mov ebx, [ebp+0xc]
      if (ebx < 6) {                                      // 0x41468e..0x414691: cmp ebx, 0x6; jge 0x4146af (signed)
        // 0x414693..0x4146aa: push [ebp+0x18]; push [ebp+0x14]; push [ebp+0x10]; push [ebp+0x8];
        //                     ecx = ebx*0x78 + this + 0x20; call sub_402374
        // UNVERIFIED: a negative index addresses memory before +0x20 in the original (not representable; the element
        // lookup below yields undefined and the call throws).
        this.hudButtons[ebx].setCommand(commandCode, spriteIndex, text, hotkey);
      }
      if (ebx > 5 && ebx < 0x12) {                        // 0x4146af..0x4146b7: cmp ebx, 0x5; jle 0x4146d5; cmp ebx, 0x12; jge 0x4146d5
        // 0x4146b9..0x4146d0: same pushes; ecx = ebx*0x78 + this + 0x20 (element ebx of the 18-button array); call sub_402374
        this.hudButtons[ebx].setCommand(commandCode, spriteIndex, text, hotkey);
      }
      return; // eax not set: original returns caller's stale eax (0x4146d5..0x4146d9; _abi.json returns "none")
    }

    // Port of sub_4146e0 — PseudoC-result/sub_4146e0.c; ghidra fcn.004146e0.c; disasm 0x4146e0
    // __thiscall (ecx = this, s0 = game object or 0), ret 4 (0x414734). Empties the selection list +0x8b8 (deselecting
    // each object), then selects s0 alone if non-null; sets +0xa10 = -1.
    /** Empties the selection list (deselecting each object), then selects the object alone if non-null. */
    selectOnly(object: any): any {
      // 0x4146e9..0x4146f5: push 0; push 4; ecx = edi+0x8b8; [ebp-0x4] = ecx
      const var_4 = this.selectionList;
      let eax: any = var_4.seek(4, 0);           // 0x4146f8: call [[ecx]] (CObList vt+0x0)
      let esi: any = eax;                                      // 0x4146fa: mov esi, eax
      if (esi !== 0) {                                    // 0x4146fc..0x4146fe: test esi, esi; jne 0x414737
        const ebx = var_4;                                // 0x414737: mov ebx, [ebp-0x4]
        do {
          esi.setSelected(0);                       // 0x41473a..0x414740: push 0; ecx = esi; call [[esi]+0x70]
          ebx.removeCurrent();                           // 0x414743..0x414747: ecx = ebx; call [[ebx]+0xc] (CObList vt+0xc)
          eax = ebx.seek(4, 0);               // 0x41474a..0x414752: push 0; push 4; ecx = ebx; call [[ebx]]
          esi = eax;                                      // 0x414754: mov esi, eax
        } while (esi !== 0);                              // 0x414756..0x414758: test esi, esi; jne 0x41473a
        // 0x41475a: jmp 0x414700
      }
      if (object !== 0) {                                   // 0x414700..0x414704: cmp dword [ebp+0x8], 0x0; je 0x414724
        object.setSelected(1);                       // 0x414706..0x41470d: push 1; ecx = [ebp+0x8]; call [[ecx]+0x70]
        // 0x414710..0x414721: push [ebp+0x8]; push 8; ecx = edi+0x8b8; call [[edi+0x8b8]+0x4] (CObList vt+0x4)
        eax = this.selectionList.insert(8, object);
      }
      this.selectedGroupNumber = -1;                               // 0x414724: mov dword [edi+0xa10], 0xffffffff
      return eax;                                         // 0x41472e..0x414734: ret 0x4 (eax = last call result; 0 if s0 == 0)
    }

    // Port of sub_414760 — PseudoC-result/sub_414760.c; ghidra fcn.00414760.c; disasm 0x414760
    // __thiscall (ecx = this, s0 = mode flag), ret 4 (0x414852). Creates the info window +0xaf0 (CInfoWindow, 0x6c4)
    // unless one exists; deletes it again if its init (sub_447c10) fails. No return value (_abi.json returns "none").
    /** Creates and initialises the info window +0xaf0 unless one exists; deletes it if init fails. */
    openInfoWindow(mode: any): any {
      if (this.infoWindow !== 0) {                        // 0x414768..0x41476f: cmp dword [ebx+0xaf0], 0x0; jne 0x41484d
        return; // eax not set: original returns caller's stale eax (0x41484d..0x414852)
      }
      if (mode !== 0) {                                   // 0x414775..0x414779: cmp dword [ebp+0x8], 0x0; je 0x4147c9
        let esi: any = crtOperatorNew(0x6c4);                      // 0x41477b..0x414788: push 0x6c4; call operator new; add esp, 4; mov esi, eax
        zeroInit(esi, 'CInfoWindow');                     // decision X2: new memory is zero-filled
        if (esi !== 0) {                                  // 0x41478a..0x41478c: test esi, esi; je 0x4147c1
          const t = G.data_477994.getConfig();            // 0x41478e..0x414794: ecx = [0x477994]; call sub_414b40
          const eax = t.getCurrentEpisode();                      // 0x414799..0x41479b: ecx = eax; call sub_414eb0
          // 0x4147a0: push dword [4*eax + 0x476cb8] (read-only int32 table, _globals.json 0x476cb8; stored to CInfoWindow+0x6c0)
          const s_a0 = ro_i32((0x476cb8 + Math.imul(eax, 4)) | 0);
          // 0x4147a7..0x4147b2: push 1; push 0x55; push 5; ecx = 0x4a0cc0; call sub_467000 (pops 5, 0x55; ret 8)
          const str = G.data_4a0cc0.getString(5, 0x55);
          // 0x4147b7..0x4147ba: push eax; ecx = esi; call sub_447a97 — stack-sharing (§7a): its s1 = 1 (push @0x4147a7),
          // s2 = table value (push @0x4147a0) are the slots left over from the sub_467000 call.
          esi = esi.initTipWindow(str, 1, s_a0);
          // 0x4147bf: mov esi, eax
        }
        this.infoWindow = esi;                            // 0x4147c1: mov [ebx+0xaf0], esi
        // 0x4147c7: jmp 0x4147fc
      } else {
        let esi: any = crtOperatorNew(0x6c4);                      // 0x4147c9..0x4147d6: push 0x6c4; call operator new; add esp, 4; mov esi, eax
        zeroInit(esi, 'CInfoWindow');                     // decision X2: new memory is zero-filled
        if (esi !== 0) {                                  // 0x4147d8..0x4147da: test esi, esi; je 0x4147f6
          // 0x4147dc..0x4147e7: push 1; push 0x55; push 5; ecx = 0x4a0cc0; call sub_467000 (pops 5, 0x55; ret 8)
          const str = G.data_4a0cc0.getString(5, 0x55);
          // 0x4147ec..0x4147ef: push eax; ecx = esi; call sub_447a41 — stack-sharing (§7a): its s1 = 1 (push @0x4147dc)
          // is the slot left over from the sub_467000 call.
          esi = esi.initInfoWindow(str, 1);
          // 0x4147f4: mov esi, eax
        }
        this.infoWindow = esi;                            // 0x4147f6: mov [ebx+0xaf0], esi
      }
      // 0x4147fc..0x414808: eax = ebx+0xaf0; cmp dword [eax], 0x0; [ebp-0x4] = eax; je 0x414824
      if (this.infoWindow !== 0) {
        const s = G.data_477994.getDirectDraw();              // 0x41480a..0x414810: ecx = [0x477994]; call sub_407820
        // 0x414815..0x41481b: push eax; ecx = [ebx+0xaf0]; call sub_447c10
        if (this.infoWindow.openInfoWindow(s) !== 0) {       // 0x414820..0x414822: test eax, eax; jne 0x41484d
          return; // eax not set by this function's epilogue: stale eax (0x41484d..0x414852; _abi.json returns "none")
        }
      }
      // 0x414824..0x41482b: eax = ebx+0xaf0; ecx = [eax]; test ecx, ecx; je 0x414843
      const ecx = this.infoWindow;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x41482d..0x41482f: test ecx, ecx; je 0x414843
          ecx.releaseSurface();                                // 0x414831: call sub_447bf4 (CInfoWindow cleanup)
          crtOperatorDelete(this.infoWindow);                    // 0x414836..0x41483b: push [eax]; call sub_46af0c (operator delete)
          // 0x414840: add esp, 0x4
        }
      }
      this.infoWindow = 0;                                // 0x414843: mov dword [ebx+0xaf0], 0x0
      return; // eax not set: original returns caller's stale eax (0x41484d..0x414852; _abi.json returns "none")
    }

    // Port of sub_414a30 — PseudoC-result/sub_414a30.c; ghidra fcn.00414a30.c; disasm 0x414a30
    // __thiscall (ecx = this, s0 = packed cell (x = lo16, y = hi16), s1 = out screen x, s2 = out screen y), ret 0xc
    // (0x414a91). Cell -> screen projection. s1/s2 are mem.js refs.
    /** Projects a packed map cell to screen coordinates written into outX/outY. */
    cellToScreen(cell: any, outX: any, outY: any): any {
      // 0x414a39..0x414a42: ecx = [this+0x8b4]; call sub_414ed0; 0x414a47: cwde
      let eax: any = lo16s(this.world.getHalfMapWidth());
      eax = Math.imul(eax, ro_i32(0x476b08));             // 0x414a48: imul eax, [0x476b08] (ro int32, init 40)
      const var_8 = lo16s(cell);                          // 0x414a4f..0x414a53: movsx ecx, word [ebp+0x8]; mov [ebp-0x8], ecx
      let ecx: any = Math.imul(var_8, ro_i32(0x476b10));       // 0x414a56: imul ecx, [0x476b10] (ro, init 20)
      eax = (eax + ecx) | 0;                              // 0x414a5d: add eax, ecx
      const var_4 = hi16s(cell);                          // 0x414a5f..0x414a63: movsx ecx, word [ebp+0xa]; mov [ebp-0x4], ecx
      ecx = Math.imul(var_4, ro_i32(0x476b10));           // 0x414a66: imul ecx, [0x476b10]
      eax = (eax - ecx) | 0;                              // 0x414a6d: sub eax, ecx
      outX.set(eax);                                      // 0x414a6f..0x414a72: ecx = [ebp+0xc]; mov [ecx], eax
      eax = (var_8 + var_4) | 0;                          // 0x414a74..0x414a7a: eax = [ebp-0x8]; ecx = [ebp-0x4]; add eax, ecx
      eax = Math.imul(eax, ro_i32(0x476b14));             // 0x414a7c: imul eax, [0x476b14] (ro int32, init 10)
      eax = (eax + ro_i32(0x476b0c)) | 0;                 // 0x414a83: add eax, [0x476b0c] (ro int32, init 20)
      outY.set(eax);                                      // 0x414a89..0x414a8c: ecx = [ebp+0x10]; mov [ecx], eax
      return eax;                                         // 0x414a8e..0x414a91: ret 0xc (eax = screen y)
    }

    // Port of sub_414a94 — PseudoC-result/sub_414a94.c; ghidra fcn.00414a94.c; disasm 0x414a94
    // __thiscall (ecx = this, s0 = screen x, s1 = screen y, s2 = out packed cell), ret 0xc (0x414b0e). Screen -> cell
    // projection. s2 is a mem.js ref to a dword whose word +0 is x and word +2 is y.
    /** Projects a screen point to a packed map cell written into outCell. */
    screenToCell(screenX: any, screenY: any, outCell: any): any {
      // 0x414a9f..0x414aa8: ecx = [this+0x8b4]; call sub_414ed0; 0x414aad: cwde
      let eax: any = lo16s(this.world.getHalfMapWidth());
      eax = Math.imul(eax, ro_i32(0x476b0c));             // 0x414aae: imul eax, [0x476b0c] (ro int32, init 20)
      const push1 = eax;                                  // 0x414ab5: push eax
      let ecx: any = screenY;                                     // 0x414ab6: mov ecx, [ebp+0xc]
      eax = screenX;                                         // 0x414ab9: mov eax, [ebp+0x8]
      // 0x414abc..0x414abf: cdq; sub eax, edx; sar eax (signed s0 / 2, truncating toward zero)
      eax = ((eax - (eax >> 31)) | 0) >> 1;
      ecx = (ecx - eax) | 0;                              // 0x414ac1: sub ecx, eax
      eax = push1;                                        // 0x414ac3: pop eax
      eax = (eax + ecx) | 0;                              // 0x414ac4: add eax, ecx
      eax = idiv32(eax, ro_i32(0x476b0c), 0x414ac7);       // 0x414ac6..0x414ac7: cdq; idiv dword [0x476b0c]
      outCell.set(setHi16(outCell.get(), eax));                   // 0x414acd: mov word [esi+0x2], ax
      eax = lo16s(eax);                                   // 0x414ad1: cwde
      eax = Math.imul(eax, ro_i32(0x476b0c));             // 0x414ad2: imul eax, [0x476b0c]
      const push2 = eax;                                  // 0x414ad9: push eax
      // 0x414ade..0x414ae7: ecx = [this+0x8b4]; call sub_414ed0; 0x414aec: cwde
      eax = lo16s(this.world.getHalfMapWidth());
      eax = Math.imul(eax, ro_i32(0x476b08));             // 0x414aed: imul eax, [0x476b08] (ro int32, init 40)
      ecx = screenX;                                        // 0x414af4: pop ecx
      ecx = (ecx - eax) | 0;                              // 0x414af5: sub ecx, eax
      eax = push2;                                        // 0x414af7: pop eax
      eax = (eax + ecx) | 0;                              // 0x414af8: add eax, ecx
      eax = (eax + ro_i32(0x476b14)) | 0;                 // 0x414afa: add eax, [0x476b14] (ro int32, init 10)
      eax = idiv32(eax, ro_i32(0x476b0c), 0x414b01);       // 0x414b00..0x414b01: cdq; idiv dword [0x476b0c]
      outCell.set(setLo16(outCell.get(), eax));                   // 0x414b07: mov word [esi], ax
      return eax;                                         // 0x414b0a..0x414b0e: ret 0xc (eax = x quotient)
    }

    // Port of sub_408df0 — PseudoC-result/sub_408df0.c; ghidra fcn.00408df0.c; disasm 0x408df0
    // __thiscall (ecx = this, s0 = text), ret 4 (0x408e1b). Copies the banner text to +0xa44 and sets +0xa40 = 1.
    /** Copies the banner text into +0xa44 and sets the banner-visible flag +0xa40. */
    setBannerText(text: any): any {
      // 0x408df7..0x408e03: push [ebp+0x8]; eax = this+0xa44; push eax; call sub_469210 (strcpy)
      // UNVERIFIED: original can overflow +0xa44 (char[0x50]) here (decision X8: unbounded strcpy)
      strcpy(this.bannerText, text);
      this.isBannerShown = 1;                              // 0x408e08..0x408e0b: mov dword [eax+0xa40], 0x1
      // 0x408e15: add esp, 0x8
      return this;                                       // 0x408e08: eax = [ebp-0x4] (this)
    }

    // Port of sub_40f2b7 — PseudoC-result/sub_40f2b7.c; ghidra fcn.0040f2b7.c; disasm 0x40f2b7
    // thiscall (this, s0), ret 4 (0x40f505). With no text widget (+0x93c) and s0 == 0 it creates and shows the
    // text-entry CTextWidget; otherwise it closes the widget and, when s0 == 0 and the text is not empty, sends the
    // text as CPacket(s) through the object returned by sub_408e80 (vt+0x28). +0xa18 is the text-entry mode.
    /** Opens the chat widget, or closes it and sends the typed text as chat packet(s) unless cancelled. */
    toggleChatEntry(cancel: any): any {
        const var_2c = G.data_477994.getCommObject();               // 0x40f2c9..0x40f2d6: ecx = [0x477994]; call sub_408e80; mov [ebp-0x2c], eax
        if (var_2c === 0) {                                     // 0x40f2d4..0x40f2d9: test eax, eax; je 0x40f4ff
            return 0;                                           // 0x40f4ff..0x40f505: eax = 0
        }

        // 0x40f2df..0x40f2f0: eax = &this->+0x93c; cmp [eax], 0; mov [ebp-0x1c], eax; jne 0x40f370
        if (this.textEntryWidget === 0) {
            if (cancel !== 0) {                                   // 0x40f2f2..0x40f2f6: cmp [ebp+8], 0; jne 0x40f4ff
                return fieldPtr(this, 0x93c);                 // 0x40f4ff: eax = &this->+0x93c (var_1c)
            }
            let ebx: any = crtOperatorNew(0x48);                         // 0x40f2fc..0x40f306: push 0x48; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                          // 0x40f308..0x40f30a: test ebx, ebx; je 0x40f315
                zeroInit(ebx, 'CTextWidget');                   // decision X2: new memory is zero-filled
                ebx = ebx.initTextWidget();                          // 0x40f30c..0x40f313: mov ecx, ebx; call sub_4060a1; mov ebx, eax
            }
            this.textEntryWidget = ebx;                           // 0x40f315..0x40f318: eax = var_1c; mov [eax], ebx
            if (ebx === 0) {                                    // 0x40f31a..0x40f31c: test ebx, ebx; je 0x40f4ff
                return fieldPtr(this, 0x93c);                 // 0x40f4ff: eax = var_1c
            }
            // 0x40f322..0x40f33b: push 0xa; push 3; push 0x26c; push data_476bac - 0x1e; push 0x56; push 0x65; ecx = ebx
            ebx.initLayout(0x65, 0x56, (ro_i32(0x476bac) - 0x1e) | 0, 0x26c, 3, 0xa);
            this.textEntryWidget.setFocused(1);                  // 0x40f340..0x40f347: push 1; ecx = [var_1c]; call sub_4072e0
            G.data_477994.setFocusedWidget(this.textEntryWidget);      // 0x40f34c..0x40f357: push [var_1c]; ecx = [0x477994]; call sub_4072c0
            this.textEntryMode = 0;                             // 0x40f35c..0x40f362: mov word [eax+0xa18], 0
            return this;                                      // 0x40f36b -> 0x40f4ff: eax = this (0x40f35c)
        }

        // 0x40f370
        G.data_477994.setFocusedWidget(0);                           // 0x40f370..0x40f378: push 0; ecx = [0x477994]; call sub_4072c0
        const var_a8 = this.textEntryWidget.getText();          // 0x40f37d..0x40f38e: ecx = this->+0x93c; call sub_414e00; mov [ebp-0xa8], eax
        // [ebp-0xa4] char buffer for sprintf; its extent ends at the next local [ebp-0x2c] (0x78 bytes, frame layout)
        const var_a4 = new Int8Array(0x78);
        let edi: any = 0;                                            // edi: set on every path below before it is read
        // 0x40f394..0x40f3a1: cmp [ebp+8], 0; jne 0x40f4c1; cmp byte [eax], 0; je 0x40f4c1
        if (cancel === 0 && cbyte(var_a8, 0) !== 0) {
            // 0x40f3a7..0x40f3b5: cmp word [ecx+0xa18], 0; jg 0x40f413 (signed 16-bit)
            if (!(i16(this.textEntryMode) > 0)) {
                let ebx: any = crtOperatorNew(0x10c);                    // 0x40f3b7..0x40f3c4: push 0x10c; call operator new; add esp, 4; mov ebx, eax
                if (ebx) {                                      // 0x40f3c6..0x40f3c8: test ebx, ebx; je 0x40f3d3
                    zeroInit(ebx, 'CPacket');                   // decision X2: new memory is zero-filled
                    ebx = ebx.initPacket();                      // 0x40f3ca..0x40f3d1: mov ecx, ebx; call sub_442b70; mov ebx, eax
                }
                edi = ebx;                                      // 0x40f3d3: mov edi, ebx
                if (ebx !== 0) {                                // 0x40f3d5..0x40f3d7: test ebx, ebx; je 0x40f4c1
                    // 0x40f3dd: push [ebp-0xa8]; 0x40f3e3..0x40f3f0: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_414e20
                    // 0x40f3f5..0x40f3f8: push eax; mov ecx, ebx; call sub_442ec6
                    ebx.writeChatMessage(G.data_477994.getConfig().getPlayerName(), var_a8);
                    // 0x40f3fd..0x40f408: push ebx; ecx = var_2c; call [vt+0x28]; test eax, eax; jne 0x40f4c1
                    if (var_2c.sendPacket(ebx) === 0) {
                        // 0x40f40e -> 0x40f4b5: test edi, edi; je 0x40f4c1
                        if (edi !== 0) {
                            edi.destroy(1);            // 0x40f4b9..0x40f4bf: push 1; ecx = edi; call [[edi]] (deleting dtor)
                        }
                    }
                }
            } else {
                // 0x40f413..0x40f433: push [ebp-0xa8]; push (int)(short)this->+0xa18; push 0x476f90 "(F%ld) %s"; push &buf;
                // call sub_46956c (sprintf; cdecl, cleaned by add esp, 0x10 at 0x40f456)
                sprintf(var_a4, 0x476f90, i16(this.textEntryMode), var_a8);
                let esi: any = crtOperatorNew(0x10c);                    // 0x40f438..0x40f445: push 0x10c; call operator new; add esp, 4; mov esi, eax
                if (esi) {                                      // 0x40f447..0x40f449: test esi, esi; je 0x40f454
                    zeroInit(esi, 'CPacket');                   // decision X2: new memory is zero-filled
                    esi = esi.initPacket();                      // 0x40f44b..0x40f452: mov ecx, esi; call sub_442b70; mov esi, eax
                }
                edi = esi;                                      // 0x40f454: mov edi, esi
                if (esi !== 0) {                                // 0x40f459..0x40f45b: test esi, esi; je 0x40f4c1
                    // 0x40f45d..0x40f463: push &buf; 0x40f464..0x40f471: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_414e20
                    // 0x40f476..0x40f479: push eax; mov ecx, esi; call sub_442fb0
                    esi.writeTargetedChatMessage(G.data_477994.getConfig().getPlayerName(), var_a4);
                    // 0x40f47e..0x40f490: push 0; push 4; push 2; ecx = this->+0x8b4; call sub_43aef0 (ret 4: pops only the 2).
                    // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
                    const var_28 = this.world.getCategoryList(2); // 0x40f495..0x40f497: mov ecx, eax; mov [ebp-0x28], ecx
                    let ebx: any = var_28.seek(4, 0); // 0x40f49a..0x40f49e: call [edx]; mov ebx, eax
                    if (ebx !== 0) {                            // 0x40f4a0..0x40f4a2: test ebx, ebx; jne 0x40f508
                        // 0x40f508..0x40f523: var_24 = &this->+0xa18; var_20 = &this->+0x8b4
                        do {
                            let esi2: any = 0;                       // 0x40f526: xor esi, esi
                            const eax = i16(this.textEntryMode); // 0x40f528..0x40f52b: ecx = var_24; movsx eax, word [ecx]
                            if (eax === 0) {                    // 0x40f52e..0x40f530: cmp eax, esi; je 0x40f543
                                // 0x40f543..0x40f552: call [vt+0xe4]; test ax, ax; jne 0x40f5ae; jmp 0x40f5a9
                                if ((ebx.getMessageGroup() & 0xffff) === 0) {
                                    esi2 = 1;                   // 0x40f5a9: mov esi, 1
                                }
                            } else if (eax === 9) {             // 0x40f532..0x40f535: cmp eax, 9; je 0x40f554
                                // 0x40f554..0x40f56f: call [vt+0xe4]; cmp ax, 1; jne 0x40f5ae; call [vt+0x54]; test eax, eax; je 0x40f5ae
                                if ((ebx.getMessageGroup() & 0xffff) === 1 && ebx.isAlive() !== 0) {
                                    esi2 = 1;                   // 0x40f5a9
                                }
                            } else if (eax === 0xb) {           // 0x40f537..0x40f53a: cmp eax, 0xb; je 0x40f571
                                // 0x40f571..0x40f58c: call [vt+0xe4]; cmp ax, 2; jne; call [vt+0x54]; test; je 0x40f5ae
                                if ((ebx.getMessageGroup() & 0xffff) === 2 && ebx.isAlive() !== 0) {
                                    esi2 = 1;                   // 0x40f5a9
                                }
                            } else if (eax === 0xc) {           // 0x40f53c..0x40f53f: cmp eax, 0xc; je 0x40f58e
                                // 0x40f58e..0x40f5a7: call [vt+0xe4]; cmp ax, 3; jne; call [vt+0x54]; test; je 0x40f5ae
                                if ((ebx.getMessageGroup() & 0xffff) === 3 && ebx.isAlive() !== 0) {
                                    esi2 = 1;                   // 0x40f5a9
                                }
                            }                                   // 0x40f541: jmp 0x40f5ae
                            // 0x40f5ae..0x40f5ba: ecx = [var_20]; call sub_43c184; cmp eax, ebx; jne 0x40f5c1
                            if (this.world.getLocalPlayer() === ebx) {
                                esi2 = 1;                       // 0x40f5bc: mov esi, 1
                            }
                            // 0x40f5c1..0x40f5c3: test esi, esi; je 0x40f6a0
                            // 0x40f5c9..0x40f5dd: call [vt+0x88]; push eax; ecx = edi; call sub_442bc0; test eax, eax; jne 0x40f6a0
                            if (esi2 !== 0 && edi.appendChatRecipientId(ebx.getPlayerNumber()) === 0) {
                                let cont: any = 0;                   // 1 = go on at 0x40f6a0
                                // 0x40f5e3..0x40f5ee: push edi; ecx = var_2c; call [vt+0x28]; test eax, eax; je 0x40f64d
                                if (var_2c.sendPacket(edi) !== 0) {
                                    let esi3: any = crtOperatorNew(0x10c); // 0x40f5f0..0x40f5fd: push 0x10c; call operator new; add esp, 4; mov esi, eax
                                    if (esi3) {                 // 0x40f5ff..0x40f601: test esi, esi; je 0x40f60c
                                        zeroInit(esi3, 'CPacket'); // decision X2: new memory is zero-filled
                                        esi3 = esi3.initPacket(); // 0x40f603..0x40f60a: mov ecx, esi; call sub_442b70; mov esi, eax
                                    }
                                    edi = esi3;                 // 0x40f60c: mov edi, esi
                                    if (edi === 0) {            // 0x40f60e..0x40f610: test edi, edi; je 0x40f6ba
                                        // 0x40f6ba..0x40f6ef: same cleanup as 0x40f4c1
                                        const p = this.textEntryWidget; // 0x40f6ba..0x40f6c9: eax = &this->+0x93c; ecx = [eax]; mov [ebp-0x14], eax
                                        if (p !== 0) {          // 0x40f6c7..0x40f6cc: test ecx, ecx; je 0x40f6e0
                                            p.destructTextBox();      // 0x40f6ce: call sub_406114
                                            crtOperatorDelete(this.textEntryWidget); // 0x40f6d3..0x40f6dd: push [eax]; call operator delete; add esp, 4
                                        }
                                        this.textEntryWidget = 0; // 0x40f6e0..0x40f6e3: mov dword [eax], 0
                                        this.textEntryMode = -1; // 0x40f6e9..0x40f6ef: mov word [eax+0xa18], 0xffff
                                        return this;          // 0x40f6f8..0x40f6fe: eax = this (0x40f6e9)
                                    }
                                    // 0x40f616..0x40f61c: push &buf; 0x40f61d..0x40f62a: ecx = [0x477994]; call sub_414b40; mov ecx, eax;
                                    // call sub_414e20; 0x40f62f..0x40f632: push eax; mov ecx, esi; call sub_442fb0
                                    esi3.writeTargetedChatMessage(G.data_477994.getConfig().getPlayerName(), var_a4);
                                    // 0x40f637..0x40f64b: call [vt+0x88]; push eax; ecx = esi; call sub_442bc0; test eax, eax; jne 0x40f6a0
                                    if (esi3.appendChatRecipientId(ebx.getPlayerNumber()) !== 0) {
                                        cont = 1;
                                    }
                                }
                                if (!cont) {
                                    // 0x40f64d..0x40f657: test edi, edi; je 0x40f659; push 1; ecx = edi; call [[edi]]
                                    if (edi !== 0) {
                                        edi.destroy(1);
                                    }
                                    const p = this.textEntryWidget; // 0x40f659..0x40f66b: eax = &this->+0x93c; ecx = [eax]; mov [ebp-0xc], eax
                                    if (p !== 0) {              // 0x40f666..0x40f66b: test ecx, ecx; je 0x40f67f
                                        p.destructTextBox();          // 0x40f66d: call sub_406114
                                        crtOperatorDelete(this.textEntryWidget); // 0x40f672..0x40f67c: push [eax]; call operator delete; add esp, 4
                                    }
                                    this.textEntryWidget = 0;     // 0x40f67f..0x40f682: mov dword [eax], 0
                                    this.textEntryMode = -1;    // 0x40f688..0x40f68e: mov word [eax+0xa18], 0xffff
                                    return this;              // 0x40f697..0x40f69d: eax = this (0x40f688)
                                }
                            }
                            // 0x40f6a0..0x40f6ab: push 0; push 5; ecx = var_28; call [[ecx]]; mov ebx, eax
                            ebx = var_28.seek(5, 0);
                        } while (ebx !== 0);                    // 0x40f6ad..0x40f6af: test ebx, ebx; jne 0x40f526
                        // 0x40f6b5: jmp 0x40f4a4
                    }
                    // 0x40f4a4..0x40f4b3: test edi, edi; je 0x40f4c1; push edi; ecx = var_2c; call [vt+0x28]; test eax, eax; jne 0x40f4c1
                    if (edi !== 0 && var_2c.sendPacket(edi) === 0) {
                        // 0x40f4b5..0x40f4bf: test edi, edi; je 0x40f4c1; push 1; ecx = edi; call [[edi]]
                        if (edi !== 0) {
                            edi.destroy(1);
                        }
                    }
                }
            }
        }

        // 0x40f4c1..0x40f4d3: eax = &this->+0x93c; ecx = [eax]; test ecx, ecx; mov [ebp-0x4], eax; je 0x40f4e7
        const p = this.textEntryWidget;
        if (p !== 0) {
            p.destructTextBox();                                      // 0x40f4d5: call sub_406114
            crtOperatorDelete(this.textEntryWidget);                     // 0x40f4da..0x40f4e4: push [eax]; call operator delete; add esp, 4
        }
        this.textEntryWidget = 0;                                 // 0x40f4e7..0x40f4ea: mov dword [eax], 0
        this.textEntryMode = -1;                                // 0x40f4f0..0x40f4f6: mov word [eax+0xa18], 0xffff
        return this;                                          // 0x40f4ff..0x40f505: eax = this (0x40f4f0)
    }

    // Port of sub_410080 — PseudoC-result/sub_410080.c; ghidra fcn.00410080.c; disasm 0x410080
    // __thiscall (ecx = this, s0 = message object used as ecx of sub_443dc2), ret 4 (0x41010c).
    // Splits the message into two strings (sub_443dc2); on success formats "%s: %s" and appends it as a kind-4
    // message with position (-1,-1) via sub_40ffd0. Returns sub_443dc2's 0 or sub_40ffd0's result.
    /** Parses a chat packet into sender and text and appends "sender: text" to the message log. */
    addChatPacketMessage(packet: any): any {
      // Stack char buffers (§12b raw byte buffers): [ebp-0xa4] up to the next local [ebp-0x70] (0x34 bytes),
      // [ebp-0x70] up to [ebp-0x4] (0x6c bytes), [ebp-0x13c] up to [ebp-0xa4] (0x98 bytes).
      const var_a4 = new Int8Array(0x34);
      const var_70 = new Int8Array(0x6c);
      const var_13c = new Int8Array(0x98);
      // 0x410090..0x41009a: push &[ebp-0x70]; push &[ebp-0xa4]
      // 0x41009b..0x4100a7: ecx = this->+0x8b4; call sub_43c184 (local player)
      const ebx = this.world.getLocalPlayer();       // 0x4100ac: mov ebx, eax
      let eax: any = ebx.getPlayerNumber();                    // 0x4100ae..0x4100b2: ecx = ebx; call [[ebx]+0x88]
      // 0x4100b8..0x4100bc: push eax; ecx = s0; call sub_443dc2. Stack-sharing (_abi.md §8, proven): its s1/s2 are the
      // pushes 0x41009a (&[ebp-0xa4]) and 0x410093 (&[ebp-0x70]) made before sub_43c184 / vt+0x88.
      // UNVERIFIED: sub_443dc2 copies unbounded substrings into the two buffers (decision X8: can overflow them).
      eax = parseChatPacket(packet, eax, var_a4, var_70);
      if (eax === 0) {                                    // 0x4100c1..0x4100c3: test eax, eax; je 0x410108
        return eax;                                       // 0x410108: eax = 0
      }
      eax = -1;                                           // 0x4100c5: mov eax, 0xffffffff
      const var_4 = eax & 0xffff;                         // 0x4100ca: mov word [ebp-0x4], ax
      const var_2 = eax & 0xffff;                         // 0x4100ce: mov word [ebp-0x2], ax
      // 0x4100d2..0x4100e9: push &[ebp-0x70]; push &[ebp-0xa4]; push 0x4770c2 ("%s: %s"); push &[ebp-0x13c]; call sub_46956c
      // (sprintf; its 4 slots are cleaned by the add esp, 0x10 @0x410105)
      // UNVERIFIED: original can overflow [ebp-0x13c] here (decision X8: unbounded sprintf)
      sprintf(var_13c, 0x4770c2, var_a4, var_70);
      // 0x4100ee..0x410100: push dword [ebp-0x4] (packed var_4 | var_2<<16); push &[ebp-0x13c]; push 4; ecx = this;
      // call sub_40ffd0
      eax = this.addMessage(4, var_13c, pack16(var_4, var_2));
      return eax;                                         // 0x410105..0x41010c: add esp, 0x10; ret 4 (eax = sub_40ffd0 result)
    }

    // Port of sub_410ae5 — PseudoC-result/sub_410ae5.c; ghidra fcn.00410ae5.c; disasm 0x410ae5
    // __thiscall (ecx = this, s0 = key code, read as int16), ret 4 (0x410ec0). In network games with no text entry
    // active (+0xa18 < 0), keys 9 / 0xb / 0xc open the CTextWidget +0x93c addressed to the first other active
    // player of kind 1 / 2 / 3 (world list 2), and store the key in +0xa18.
    /** In network games opens the chat widget addressed to a player chosen by key 9/0xb/0xc. */
    openPrivateChatEntry(keyCode: any): any {
      let eax: any = G.data_477994.getCommObject();                // 0x410af0..0x410af6: ecx = [0x477994]; call sub_408e80
      if (eax === 0) {                                    // 0x410afb..0x410afd: test eax, eax; je 0x410eba
        return eax;                                       // 0x410eba: eax = 0
      }
      // 0x410b03..0x410b0b: cmp word [edi+0xa18], 0x0; jns 0x410eba (signed 16-bit)
      if (!(i16(this.textEntryMode) < 0)) {
        return eax;                                       // 0x410eba: eax = sub_408e80 result
      }
      eax = lo16s(keyCode);                                  // 0x410b11: movsx eax, word [ebp+0x8]
      // 0x410b15..0x410b2c: cmp eax, 0x9; je 0x410b31; cmp eax, 0xb; je 0x410c63; cmp eax, 0xc; je 0x410d95; jmp 0x410eba
      if (eax === 0x9) {
        // case 0x9: 0x410b31: cmp dword [edi+0x93c], 0x0; jne 0x410eba
        if (this.textEntryWidget !== 0) {
          return eax;                                       // 0x410eba: eax = (int)(short)s0 (unchanged)
        }

        // 0x410b3e..0x410b4a: push 0; push 4; push 2; ecx = [edi+0x8b4]; call sub_43aef0 (ret 4: pops the 2 @0x410b42)
        const esi = this.world.getCategoryList(2);        // 0x410b4f: mov esi, eax
        // 0x410b51..0x410b55: ecx = esi; call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x410b40 (4) and 0x410b3e (0).
        let ebx: any = esi.seek(4, 0);
        eax = ebx;                                          // 0x410b57: mov ebx, eax
        if (ebx !== 0) {                                    // 0x410b59..0x410b5b: test ebx, ebx; je 0x410ba3
          // 0x410b5d..0x410b6b: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 1; jne 0x410b78
          // 0x410b6d..0x410b76: ecx = ebx; call [[ebx]+0x54]; test eax, eax; jne 0x410ba3
          let found: any = false;
          eax = ebx.getMessageGroup();
          if ((eax & 0xffff) === 1) {
            eax = ebx.isAlive();
            if (eax !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              // 0x410b78..0x410b82: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
              ebx = esi.seek(5, 0);
              eax = ebx;
              if (ebx === 0) break;                         // 0x410b84..0x410b86: test ebx, ebx; je 0x410ba3
              // 0x410b88..0x410b96: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 1; jne 0x410b78
              eax = ebx.getMessageGroup();
              if ((eax & 0xffff) !== 1) continue;
              // 0x410b98..0x410ba1: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410b78
              eax = ebx.isAlive();
              if (eax !== 0) break;
            }
          }
        }
        if (ebx === 0) {                                    // 0x410ba3..0x410ba5: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (the list call result)
        }

        // 0x410bab..0x410bb8: ecx = [edi+0x8b4]; call sub_43c184; cmp eax, ebx; jne 0x410be5
        eax = this.world.getLocalPlayer();
        if (eax === ebx) {
          for (;;) {
            // 0x410bba..0x410bc4: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
            ebx = esi.seek(5, 0);
            eax = ebx;
            if (ebx === 0) break;                           // 0x410bc6..0x410bc8: test ebx, ebx; je 0x410be5
            // 0x410bca..0x410bd8: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 1; jne 0x410bba
            eax = ebx.getMessageGroup();
            if ((eax & 0xffff) !== 1) continue;
            // 0x410bda..0x410be3: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410bba
            eax = ebx.isAlive();
            if (eax !== 0) break;
          }
        }
        if (ebx === 0) {                                    // 0x410be5..0x410be7: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (the list call result)
        }

        // 0x410bed..0x410bf7: push 0x48; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
        ebx = crtOperatorNew(0x48);
        if (ebx) {                                          // 0x410bf9..0x410bfb: test ebx, ebx; je 0x410c06
          zeroInit(ebx, 'CTextWidget');                     // decision X2: new memory is zero-filled
          ebx = ebx.initTextWidget();                            // 0x410bfd..0x410c04: mov ecx, ebx; call sub_4060a1; mov ebx, eax
        }
        eax = ebx;
        // 0x410c06..0x410c13: ecx = &edi->+0x93c; mov [ecx], ebx; [ebp-0x8] = ecx; [ebp-0x4] = ebx
        this.textEntryWidget = ebx;
        if (ebx === 0) {                                    // 0x410c0e / 0x410c16: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (operator new / ctor result)
        }

        // 0x410c1c..0x410c34: push 0xa; push 3; push 0x26c; push [0x476bac] - 0x1e; push 0x64; push 0x5f; ecx = ebx;
        // call sub_4068a6
        ebx.initLayout(0x5f, 0x64, (ro_i32(0x476bac) + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);                     // 0x410c39..0x410c40: push 1; ecx = [[ebp-0x8]]; call sub_4072e0
        // 0x410c45..0x410c50: push [[ebp-0x8]]; ecx = [0x477994]; call sub_4072c0
        eax = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0x9;                             // 0x410c55: mov word [edi+0xa18], 0x9 (int16)
        return eax;                                         // 0x410c5e: jmp 0x410eba (eax = sub_4072c0 result)
      } else if (eax === 0xb) {
        // case 0xb: 0x410c63: cmp dword [edi+0x93c], 0x0; jne 0x410eba
        if (this.textEntryWidget !== 0) {
          return eax;                                       // 0x410eba: eax = (int)(short)s0 (unchanged)
        }

        // 0x410c70..0x410c7c: push 0; push 4; push 2; ecx = [edi+0x8b4]; call sub_43aef0 (ret 4: pops the 2 @0x410c74)
        const esi = this.world.getCategoryList(2);        // 0x410c81: mov esi, eax
        // 0x410c83..0x410c87: ecx = esi; call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x410c72 (4) and 0x410c70 (0).
        let ebx: any = esi.seek(4, 0);
        eax = ebx;                                          // 0x410c89: mov ebx, eax
        if (ebx !== 0) {                                    // 0x410c8b..0x410c8d: test ebx, ebx; je 0x410cd5
          // 0x410c8f..0x410c9d: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 2; jne 0x410caa
          // 0x410c9f..0x410ca8: ecx = ebx; call [[ebx]+0x54]; test eax, eax; jne 0x410cd5
          let found: any = false;
          eax = ebx.getMessageGroup();
          if ((eax & 0xffff) === 2) {
            eax = ebx.isAlive();
            if (eax !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              // 0x410caa..0x410cb4: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
              ebx = esi.seek(5, 0);
              eax = ebx;
              if (ebx === 0) break;                         // 0x410cb6..0x410cb8: test ebx, ebx; je 0x410cd5
              // 0x410cba..0x410cc8: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 2; jne 0x410caa
              eax = ebx.getMessageGroup();
              if ((eax & 0xffff) !== 2) continue;
              // 0x410cca..0x410cd3: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410caa
              eax = ebx.isAlive();
              if (eax !== 0) break;
            }
          }
        }
        if (ebx === 0) {                                    // 0x410cd5..0x410cd7: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (the list call result)
        }

        // 0x410cdd..0x410cea: ecx = [edi+0x8b4]; call sub_43c184; cmp eax, ebx; jne 0x410d17
        eax = this.world.getLocalPlayer();
        if (eax === ebx) {
          for (;;) {
            // 0x410cec..0x410cf6: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
            ebx = esi.seek(5, 0);
            eax = ebx;
            if (ebx === 0) break;                           // 0x410cf8..0x410cfa: test ebx, ebx; je 0x410d17
            // 0x410cfc..0x410d0a: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 2; jne 0x410cec
            eax = ebx.getMessageGroup();
            if ((eax & 0xffff) !== 2) continue;
            // 0x410d0c..0x410d15: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410cec
            eax = ebx.isAlive();
            if (eax !== 0) break;
          }
        }
        if (ebx === 0) {                                    // 0x410d17..0x410d19: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (the list call result)
        }

        // 0x410d1f..0x410d29: push 0x48; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
        ebx = crtOperatorNew(0x48);
        if (ebx) {                                          // 0x410d2b..0x410d2d: test ebx, ebx; je 0x410d38
          zeroInit(ebx, 'CTextWidget');                     // decision X2: new memory is zero-filled
          ebx = ebx.initTextWidget();                            // 0x410d2f..0x410d36: mov ecx, ebx; call sub_4060a1; mov ebx, eax
        }
        eax = ebx;
        // 0x410d38..0x410d45: ecx = &edi->+0x93c; mov [ecx], ebx; [ebp-0x10] = ecx; [ebp-0xc] = ebx
        this.textEntryWidget = ebx;
        if (ebx === 0) {                                    // 0x410d40 / 0x410d48: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (operator new / ctor result)
        }

        // 0x410d4e..0x410d66: push 0xa; push 3; push 0x26c; push [0x476bac] - 0x1e; push 0x69; push 0x5f; ecx = ebx;
        // call sub_4068a6
        ebx.initLayout(0x5f, 0x69, (ro_i32(0x476bac) + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);                     // 0x410d6b..0x410d72: push 1; ecx = [[ebp-0x10]]; call sub_4072e0
        // 0x410d77..0x410d82: push [[ebp-0x10]]; ecx = [0x477994]; call sub_4072c0
        eax = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0xb;                             // 0x410d87: mov word [edi+0xa18], 0xb (int16)
        return eax;                                         // 0x410d90: jmp 0x410eba (eax = sub_4072c0 result)
      } else if (eax === 0xc) {
        // case 0xc: 0x410d95: cmp dword [edi+0x93c], 0x0; jne 0x410eba
        if (this.textEntryWidget !== 0) {
          return eax;                                       // 0x410eba: eax = (int)(short)s0 (unchanged)
        }

        // 0x410da2..0x410dae: push 0; push 4; push 2; ecx = [edi+0x8b4]; call sub_43aef0 (ret 4: pops the 2 @0x410da6)
        const esi = this.world.getCategoryList(2);        // 0x410db3: mov esi, eax
        // 0x410db5..0x410db9: ecx = esi; call [[esi]] (CObList vt+0x0). Stack-sharing (_abi.md §8, proven): its two
        // arguments are the leftover pushes 0x410da4 (4) and 0x410da2 (0).
        let ebx: any = esi.seek(4, 0);
        eax = ebx;                                          // 0x410dbb: mov ebx, eax
        if (ebx !== 0) {                                    // 0x410dbd..0x410dbf: test ebx, ebx; je 0x410e07
          // 0x410dc1..0x410dcf: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 3; jne 0x410ddc
          // 0x410dd1..0x410dda: ecx = ebx; call [[ebx]+0x54]; test eax, eax; jne 0x410e07
          let found: any = false;
          eax = ebx.getMessageGroup();
          if ((eax & 0xffff) === 3) {
            eax = ebx.isAlive();
            if (eax !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              // 0x410ddc..0x410de6: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
              ebx = esi.seek(5, 0);
              eax = ebx;
              if (ebx === 0) break;                         // 0x410de8..0x410dea: test ebx, ebx; je 0x410e07
              // 0x410dec..0x410dfa: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 3; jne 0x410ddc
              eax = ebx.getMessageGroup();
              if ((eax & 0xffff) !== 3) continue;
              // 0x410dfc..0x410e05: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410ddc
              eax = ebx.isAlive();
              if (eax !== 0) break;
            }
          }
        }
        if (ebx === 0) {                                    // 0x410e07..0x410e09: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (the list call result)
        }

        // 0x410e0f..0x410e1c: ecx = [edi+0x8b4]; call sub_43c184; cmp eax, ebx; jne 0x410e49
        eax = this.world.getLocalPlayer();
        if (eax === ebx) {
          for (;;) {
            // 0x410e1e..0x410e28: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
            ebx = esi.seek(5, 0);
            eax = ebx;
            if (ebx === 0) break;                           // 0x410e2a..0x410e2c: test ebx, ebx; je 0x410e49
            // 0x410e2e..0x410e3c: ecx = ebx; call [[ebx]+0xe4]; cmp ax, 3; jne 0x410e1e
            eax = ebx.getMessageGroup();
            if ((eax & 0xffff) !== 3) continue;
            // 0x410e3e..0x410e47: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x410e1e
            eax = ebx.isAlive();
            if (eax !== 0) break;
          }
        }
        if (ebx === 0) {                                    // 0x410e49..0x410e4b: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (the list call result)
        }

        // 0x410e4d..0x410e57: push 0x48; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
        ebx = crtOperatorNew(0x48);
        if (ebx) {                                          // 0x410e59..0x410e5b: test ebx, ebx; je 0x410e66
          zeroInit(ebx, 'CTextWidget');                     // decision X2: new memory is zero-filled
          ebx = ebx.initTextWidget();                            // 0x410e5d..0x410e64: mov ecx, ebx; call sub_4060a1; mov ebx, eax
        }
        eax = ebx;
        // 0x410e66..0x410e73: ecx = &edi->+0x93c; mov [ecx], ebx; [ebp-0x18] = ecx; [ebp-0x14] = ebx
        this.textEntryWidget = ebx;
        if (ebx === 0) {                                    // 0x410e6e / 0x410e76: test ebx, ebx; je 0x410eba
          return eax;                                       // 0x410eba: eax = 0 (operator new / ctor result)
        }

        // 0x410e78..0x410e90: push 0xa; push 3; push 0x26c; push [0x476bac] - 0x1e; push 0x69; push 0x5f; ecx = ebx;
        // call sub_4068a6
        ebx.initLayout(0x5f, 0x69, (ro_i32(0x476bac) + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);                     // 0x410e95..0x410e9c: push 1; ecx = [[ebp-0x18]]; call sub_4072e0
        // 0x410ea1..0x410eac: push [[ebp-0x18]]; ecx = [0x477994]; call sub_4072c0
        eax = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0xc;                             // 0x410eb1: mov word [edi+0xa18], 0xc (int16)
        return eax;                                         // 0x410eba: fall through (eax = sub_4072c0 result)
      }
      return eax;                                         // 0x410eba: eax = (int)(short)s0 (no case matched)
    }

    // Port of sub_410ec3 — PseudoC-result/sub_410ec3.c (split into sub_4114cb etc.); ghidra fcn.00410ec3.c; disasm 0x410ec3
    // __thiscall (ecx = this, s0 = key code (low word, movzx), s1 never read), ret 8 (0x411b5a / 0x411be5 / 0x411c7c).
    // Only caller: sub_41adb0 0x41b6ff (result ignored). Returns the eax value the original leaves at each exit.
    /** Keyboard command handler for the game screen (hotkeys, groups, scrolling, chat). */
    onKeyDown(keyCode: any, unused1: any): any {
      // s1 ([ebp+0xc]) is never read.
      let eax: any;
      let ecx: any;
      let edi: any;
      let ebx: any;
      // 0x410ecf: mov [ebp-0xa4], ecx (this)
      // 0x410ed5..0x410ee6: ecx = this->+0x8b4 (CWorld); call sub_43c184; mov esi, eax (local player)
      const esi = this.world.getLocalPlayer();
      eax = this;                                           // 0x410ee8: mov eax, [ebp-0xa4]
      if (this.infoWindow !== 0) {                         // 0x410eee: cmp dword [eax+0xaf0], 0; jne 0x411b54
        return eax;
      }
      if (this.allyWindow !== 0) {                         // 0x410efb: cmp dword [eax+0x944], 0; jne 0x411b54
        return eax;
      }
      if (this.messageSendWindow !== 0) {                         // 0x410f08: cmp dword [eax+0xa14], 0; jne 0x411b54
        return eax;
      }
      if (this.textEntryWidget !== 0) {                         // 0x410f15: cmp dword [eax+0x93c], 0; jne 0x411b54
        return eax;
      }
      if (this.moneyWindow !== 0) {                         // 0x410f22: cmp dword [eax+0xae4], 0; jne 0x411b54
        return eax;
      }
      if (this.isSyncWindowShown !== 0) {                         // 0x410f2f: cmp dword [eax+0xa3c], 0; jne 0x411b54
        return eax;
      }
      if (this.isBannerShown !== 0) {                         // 0x410f3c: cmp dword [eax+0xa40], 0; jne 0x411b54
        return eax;
      }
      ebx = ((keyCode & 0xffff) - 0x30) | 0;                     // 0x410f49..0x410f4d: movzx ebx, word [ebp+0x8]; sub ebx, 0x30
      if (ugt(ebx, 0x44)) {                                 // 0x410f50..0x410f53: cmp ebx, 0x44; ja 0x411b54 (unsigned)
        return eax;
      }
      // 0x410f59: jmp [4*ebx + 0x4770d4]
      switch (ro_u32(0x4770d4 + Math.imul(ebx, 4))) {
        case 0x410f60: {                                    // 'H' / 'h'
          // 0x410f60..0x410f64: push 0; push 4; push 4. sub_43aef0 (ret 4) pops only the push at 0x410f64; the pushes
          // at 0x410f62 (4) and 0x410f60 (0) stay on the stack and are the two arguments of the [vt+0] call at
          // 0x410f7d (stack-sharing, _abi.md §8 row sub_410ec3 0x410f7d).
          // 0x410f66..0x410f72: ecx = this->+0x8b4; call sub_43aef0 (CWorld object list 4); 0x410f77: mov ebx, eax
          ebx = this.world.getCategoryList(4);
          edi = ebx.seek(4, 0);                 // 0x410f79..0x410f7d: ecx = ebx; call [vt+0] (s0 = 4, s1 = 0 leftover)
          eax = edi;                                        // 0x410f7f: mov edi, eax
          if (edi !== 0) {                                  // 0x410f81..0x410f83: test edi, edi; je 0x410fab
            eax = edi.getKind();                     // 0x410f85..0x410f89: ecx = edi; call [vt+0]
            if (eax !== 9) {                                // 0x410f8b..0x410f8e: cmp eax, 9; je 0x410fab
              do {
                edi = ebx.seek(5, 0);           // 0x410f90..0x410f98: push 0; push 5; ecx = ebx; call [vt+0]
                eax = edi;                                  // 0x410f9a: mov edi, eax
                if (edi === 0) {                            // 0x410f9c..0x410f9e: test edi, edi; je 0x410fab
                  break;
                }
                eax = edi.getKind();                 // 0x410fa0..0x410fa4: ecx = edi; call [vt+0]
              } while (eax !== 9);                          // 0x410fa6..0x410fa9: cmp eax, 9; jne 0x410f90
            }
          }
          if (edi === 0) {                                  // 0x410fab..0x410fad: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.getPosition();                      // 0x410fb3..0x410fb7: ecx = edi; call [vt+0x60]
          eax = this.centerViewOnCell(eax);                      // 0x410fba..0x410fc1: push eax; ecx = this; call sub_409fe7
          playGameSound(0, 0);                                 // 0x410fc6..0x410fcf: push 0; push 0; call sub_408a92; add esp, 8
          return eax;                                       // 0x410fd2: jmp 0x411b54 (eax = sub_409fe7 result)
        }
        case 0x410fd7: {                                    // 'T' / 't': +0x930 = 0
          // 0x410fdd: xor ecx, ecx (cmp below is against ecx = 0)
          eax = this;                                         // 0x410fd7: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x410fdf: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x410feb..0x410ff3: ecx = this+0x2f0 (= field_0x20[6]); call sub_414d40
          eax = this.hudButtons[6].hasCommand();
          const var_4 = this.hudButtons[6];            // 0x410ffa: mov [ebp-0x4], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x410ffd: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x411003: test esi, esi; je 0x41103c
            this.recruitButtonSlot = 0;                             // 0x41100d: mov dword [this+0x930], 0
            // 0x411017: call sub_414e90 with ecx still = this+0x2f0 (unchanged since 0x410feb)
            eax = this.hudButtons[6].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x41101c: inc eax
            this.recruitIconSprite = eax;                           // 0x411023: mov [this+0x934], eax
            eax = var_4.getCommandCode();                      // 0x41102c: ecx = [ebp-0x4]; call sub_414dc0 (ax)
            // 0x411031..0x411036: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x41103c..0x411040: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x411045..0x411053: push 1; ecx = this+0x2f0; call sub_414d60; 0x411058: add esp, 8
          eax = this.hudButtons[6].setPressed(1);
          return eax;                                         // 0x41105b: jmp 0x411b54
        }
        case 0x411060: {                                    // 'P' / 'p': +0x930 = 1
          // 0x41108f..0x41109a: mov eax, 1; mov edx, [ebp-0xa4]; mov [edx+0x930], eax
          eax = this;                                         // 0x411060: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x411066: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x411073..0x41107b: ecx = this+0x368 (= field_0x20[7]); call sub_414d40
          eax = this.hudButtons[7].hasCommand();
          const var_8 = this.hudButtons[7];            // 0x411082: mov [ebp-0x8], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411085: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x41108b: test esi, esi; je 0x4110c5
            this.recruitButtonSlot = 1;                             // 0x41109a: mov dword [this+0x930], 1
            // 0x4110a0: call sub_414e90 with ecx still = this+0x368 (unchanged since 0x411073)
            eax = this.hudButtons[7].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x4110a5: inc eax
            this.recruitIconSprite = eax;                           // 0x4110ac: mov [this+0x934], eax
            eax = var_8.getCommandCode();                      // 0x4110b5: ecx = [ebp-0x8]; call sub_414dc0 (ax)
            // 0x4110ba..0x4110bf: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x4110c5..0x4110c9: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x4110ce..0x4110dc: push 1; ecx = this+0x368; call sub_414d60; 0x4110e1: add esp, 8
          eax = this.hudButtons[7].setPressed(1);
          return eax;                                         // 0x4110e4: jmp 0x411b54
        }
        case 0x4110e9: {                                    // 'M' / 'm': Ctrl → dialog +0xa14, else +0x930 = 2
          eax = GetKeyState(0x11);                            // 0x4110e9..0x4110eb: push 0x11 (VK_CONTROL); call [0x401fd8]
          eax = lo16s(eax) >>> 16;                            // 0x4110f1..0x4110f2: cwde; shr eax, 0x10
          if (lo16u(eax) !== 0) {                             // 0x4110f5..0x4110f8: test ax, ax; jne 0x411b5d
            // 0x411b5d..0x411b6b: eax = this+0xa14; cmp dword [eax], 0; mov [ebp-0x10], eax
            const var_10 = ref(this, 'field_0xa14');
            eax = var_10;                                       // eax = &this->+0xa14 (the slot address)
            if (var_10.get() !== 0) {                           // 0x411b6e: jne 0x411b54
              return eax;
            }
            let ebx_1: any = crtOperatorNew(0x20);                   // 0x411b70..0x411b72: push 0x20; call operator new; add esp, 4; mov ebx, eax
            if (ebx_1 !== 0) {                                // 0x411b7c: test ebx, ebx; je 0x411b95
              zeroInit(ebx_1, 'C45d146');                      // decision X2: new memory is zero-filled
              // 0x411b86..0x411b8e: push [this+0x8b4]; ecx = ebx; call sub_45d146; mov ebx, eax
              ebx_1 = ebx_1.initMessSend(this.world);
            }
            var_10.set(ebx_1);                                  // 0x411b95..0x411b98: eax = [ebp-0x10]; mov [eax], ebx
            eax = var_10;
            if (ebx_1 === 0) {                                // 0x411b9a: test ebx, ebx; je 0x411b54
              return eax;
            }
            eax = G.data_477994.getDirectDraw();                  // 0x411b9e..0x411ba9: ecx = [0x477994] (APP); call sub_407820; push eax
            // 0x411baa..0x411baf: ecx = [[ebp-0x10]]; call sub_45d330
            eax = var_10.get().openWindow(eax);
            if (eax !== 0) {                                  // 0x411bb4: test eax, eax; jne 0x411b54
              return eax;
            }
            const var_c = var_10.get();                          // 0x411bb8..0x411bbf: ecx = [[ebp-0x10]]; test ecx, ecx; mov [ebp-0xc], ecx
            eax = var_10;
            if (var_c !== 0) {                               // 0x411bc2: je 0x411bd6
              var_c.destroyMessSend();                                 // 0x411bc4: call sub_45d2c8 (ecx = [ebp-0xc] value)
              eax = crtOperatorDelete(var_10.get());                    // 0x411bcc..0x411bce: push [[ebp-0x10]]; call sub_46af0c (operator delete); add esp, 4
            }
            var_10.set(0);                                       // 0x411bd6..0x411bd9: eax = [ebp-0x10]; mov dword [eax], 0
            eax = var_10;
            return eax;                                       // 0x411bdf..0x411be5: ret 8
          }
          eax = this;                                         // 0x4110fe: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x411104: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x411111..0x411119: ecx = this+0x3e0 (= field_0x20[8]); call sub_414d40
          eax = this.hudButtons[8].hasCommand();
          const var_14 = this.hudButtons[8];           // 0x411120: mov [ebp-0x14], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411123: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x411129: test esi, esi; je 0x411162
            this.recruitButtonSlot = 2;                             // 0x411133: mov dword [this+0x930], 2
            // 0x41113d: call sub_414e90 with ecx still = this+0x3e0 (unchanged since 0x411111)
            eax = this.hudButtons[8].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x411142: inc eax
            this.recruitIconSprite = eax;                           // 0x411149: mov [this+0x934], eax
            eax = var_14.getCommandCode();                     // 0x411152: ecx = [ebp-0x14]; call sub_414dc0 (ax)
            // 0x411157..0x41115c: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x411162..0x411166: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x41116b..0x411179: push 1; ecx = this+0x3e0; call sub_414d60; 0x41117e: add esp, 8
          eax = this.hudButtons[8].setPressed(1);
          return eax;                                         // 0x411181: jmp 0x411b54
        }
        case 0x411186: {                                    // 'S' / 's': +0x930 = 4
          eax = this;                                         // 0x411186: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x41118c: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x411199..0x4111a1: ecx = this+0x4d0 (= field_0x20[10]); call sub_414d40
          eax = this.hudButtons[10].hasCommand();
          const var_18 = this.hudButtons[10];           // 0x4111a8: mov [ebp-0x18], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x4111ab: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x4111b1: test esi, esi; je 0x4111ea
            this.recruitButtonSlot = 4;                             // 0x4111bb: mov dword [this+0x930], 4
            // 0x4111c5: call sub_414e90 with ecx still = this+0x4d0 (unchanged since 0x411199)
            eax = this.hudButtons[10].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x4111ca: inc eax
            this.recruitIconSprite = eax;                           // 0x4111d1: mov [this+0x934], eax
            eax = var_18.getCommandCode();                     // 0x4111da: ecx = [ebp-0x18]; call sub_414dc0 (ax)
            // 0x4111df..0x4111e4: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x4111ea..0x4111ee: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x4111f3..0x411201: push 1; ecx = this+0x4d0; call sub_414d60; 0x411206: add esp, 8
          eax = this.hudButtons[10].setPressed(1);
          return eax;                                         // 0x411209: jmp 0x411b54
        }
        case 0x41120e: {                                    // 'B' / 'b': +0x930 = 3
          eax = this;                                         // 0x41120e: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x411214: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x411221..0x411229: ecx = this+0x458 (= field_0x20[9]); call sub_414d40
          eax = this.hudButtons[9].hasCommand();
          const var_1c = this.hudButtons[9];           // 0x411230: mov [ebp-0x1c], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411233: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x411239: test esi, esi; je 0x411272
            this.recruitButtonSlot = 3;                             // 0x411243: mov dword [this+0x930], 3
            // 0x41124d: call sub_414e90 with ecx still = this+0x458 (unchanged since 0x411221)
            eax = this.hudButtons[9].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x411252: inc eax
            this.recruitIconSprite = eax;                           // 0x411259: mov [this+0x934], eax
            eax = var_1c.getCommandCode();                     // 0x411262: ecx = [ebp-0x1c]; call sub_414dc0 (ax)
            // 0x411267..0x41126c: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x411272..0x411276: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x41127b..0x411289: push 1; ecx = this+0x458; call sub_414d60; 0x41128e: add esp, 8
          eax = this.hudButtons[9].setPressed(1);
          return eax;                                         // 0x411291: jmp 0x411b54
        }
        case 0x411296: {                                    // 'K' / 'k': +0x930 = 6
          eax = this;                                         // 0x411296: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x41129c: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x4112a9..0x4112b1: ecx = this+0x5c0 (= field_0x20[12]); call sub_414d40
          eax = this.hudButtons[12].hasCommand();
          const var_20 = this.hudButtons[12];           // 0x4112b8: mov [ebp-0x20], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x4112bb: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x4112c1: test esi, esi; je 0x4112fa
            this.recruitButtonSlot = 6;                             // 0x4112cb: mov dword [this+0x930], 6
            // 0x4112d5: call sub_414e90 with ecx still = this+0x5c0 (unchanged since 0x4112a9)
            eax = this.hudButtons[12].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x4112da: inc eax
            this.recruitIconSprite = eax;                           // 0x4112e1: mov [this+0x934], eax
            eax = var_20.getCommandCode();                     // 0x4112ea: ecx = [ebp-0x20]; call sub_414dc0 (ax)
            // 0x4112ef..0x4112f4: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x4112fa..0x4112fe: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x411303..0x411311: push 1; ecx = this+0x5c0; call sub_414d60; 0x411316: add esp, 8
          eax = this.hudButtons[12].setPressed(1);
          return eax;                                         // 0x411319: jmp 0x411b54
        }
        case 0x41131e: {                                    // 'L' / 'l': +0x930 = 5
          eax = this;                                         // 0x41131e: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x411324: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x411331..0x411339: ecx = this+0x548 (= field_0x20[11]); call sub_414d40
          eax = this.hudButtons[11].hasCommand();
          const var_24 = this.hudButtons[11];           // 0x411340: mov [ebp-0x24], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411343: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x411349: test esi, esi; je 0x411382
            this.recruitButtonSlot = 5;                             // 0x411353: mov dword [this+0x930], 5
            // 0x41135d: call sub_414e90 with ecx still = this+0x548 (unchanged since 0x411331)
            eax = this.hudButtons[11].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x411362: inc eax
            this.recruitIconSprite = eax;                           // 0x411369: mov [this+0x934], eax
            eax = var_24.getCommandCode();                     // 0x411372: ecx = [ebp-0x24]; call sub_414dc0 (ax)
            // 0x411377..0x41137c: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x411382..0x411386: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x41138b..0x411399: push 1; ecx = this+0x548; call sub_414d60; 0x41139e: add esp, 8
          eax = this.hudButtons[11].setPressed(1);
          return eax;                                         // 0x4113a1: jmp 0x411b54
        }
        case 0x4113a6: {                                    // 'C' / 'c': +0x930 = 7
          eax = this;                                         // 0x4113a6: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x4113ac: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x4113b9..0x4113c1: ecx = this+0x638 (= field_0x20[13]); call sub_414d40
          eax = this.hudButtons[13].hasCommand();
          const var_28 = this.hudButtons[13];           // 0x4113c8: mov [ebp-0x28], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x4113cb: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x4113d1: test esi, esi; je 0x41140a
            this.recruitButtonSlot = 7;                             // 0x4113db: mov dword [this+0x930], 7
            // 0x4113e5: call sub_414e90 with ecx still = this+0x638 (unchanged since 0x4113b9)
            eax = this.hudButtons[13].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x4113ea: inc eax
            this.recruitIconSprite = eax;                           // 0x4113f1: mov [this+0x934], eax
            eax = var_28.getCommandCode();                     // 0x4113fa: ecx = [ebp-0x28]; call sub_414dc0 (ax)
            // 0x4113ff..0x411404: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x41140a..0x41140e: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x411413..0x411421: push 1; ecx = this+0x638; call sub_414d60; 0x411426: add esp, 8
          eax = this.hudButtons[13].setPressed(1);
          return eax;                                         // 0x411429: jmp 0x411b54
        }
        case 0x41142e: {                                    // 'I' / 'i': Ctrl → dialog +0xa20, else +0x930 = 8
          eax = GetKeyState(0x11);                            // 0x41142e..0x411430: push 0x11 (VK_CONTROL); call [0x401fd8]
          eax = lo16s(eax) >>> 16;                            // 0x411436..0x411437: cwde; shr eax, 0x10
          if (lo16u(eax) !== 0) {                             // 0x41143a..0x41143d: test ax, ax; jne 0x411be8
            // 0x411be8..0x411bf6: eax = this+0xa20; cmp dword [eax], 0; mov [ebp-0x30], eax
            const var_30 = ref(this, 'field_0xa20');
            eax = var_30;                                       // eax = &this->+0xa20 (the slot address)
            if (var_30.get() !== 0) {                           // 0x411bf9: jne 0x411b54
              return eax;
            }
            let ebx_1: any = crtOperatorNew(0x1c);                   // 0x411bff..0x411c01: push 0x1c; call operator new; add esp, 4; mov ebx, eax
            if (ebx_1 !== 0) {                                // 0x411c0b: test ebx, ebx; je 0x411c24
              zeroInit(ebx_1, 'C45fd50');                      // decision X2: new memory is zero-filled
              // 0x411c15..0x411c1d: push [this+0x8b4]; ecx = ebx; call sub_45fd50; mov ebx, eax
              ebx_1 = ebx_1.initGameRank(this.world);
            }
            var_30.set(ebx_1);                                  // 0x411c24..0x411c27: eax = [ebp-0x30]; mov [eax], ebx
            eax = var_30;
            if (ebx_1 === 0) {                                // 0x411c29: test ebx, ebx; je 0x411b54
              return eax;
            }
            eax = G.data_477994.getDirectDraw();                  // 0x411c31..0x411c3c: ecx = [0x477994] (APP); call sub_407820; push eax
            // 0x411c3d..0x411c42: ecx = [[ebp-0x30]]; call sub_4601e0
            eax = var_30.get().openScreen(eax);
            if (eax !== 0) {                                  // 0x411c47: test eax, eax; jne 0x411b54
              return eax;
            }
            const var_2c = var_30.get();                          // 0x411c4f..0x411c56: ecx = [[ebp-0x30]]; test ecx, ecx; mov [ebp-0x2c], ecx
            eax = var_30;
            if (var_2c !== 0) {                               // 0x411c59: je 0x411c6d
              var_2c.releaseSurface();                                 // 0x411c5b: call sub_4601c5 (ecx = [ebp-0x2c] value)
              eax = crtOperatorDelete(var_30.get());                    // 0x411c63..0x411c65: push [[ebp-0x30]]; call sub_46af0c (operator delete); add esp, 4
            }
            var_30.set(0);                                       // 0x411c6d..0x411c70: eax = [ebp-0x30]; mov dword [eax], 0
            eax = var_30;
            return eax;                                       // 0x411c76..0x411c7c: ret 8
          }
          eax = this;                                         // 0x411443: mov eax, [ebp-0xa4]
          if (!(this.recruitButtonSlot < 0)) {                      // 0x411449: cmp dword [eax+0x930], 0; jns 0x411b54
            return eax;                                       // 0x411b54: eax = this
          }
          // 0x411456..0x41145e: ecx = this+0x6b0 (= field_0x20[14]); call sub_414d40
          eax = this.hudButtons[14].hasCommand();
          const var_34 = this.hudButtons[14];           // 0x411465: mov [ebp-0x34], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411468: test eax, eax; je 0x411b54
            return eax;
          }
          if (esi !== 0) {                                    // 0x41146e: test esi, esi; je 0x4114a7
            this.recruitButtonSlot = 8;                             // 0x411478: mov dword [this+0x930], 8
            // 0x411482: call sub_414e90 with ecx still = this+0x6b0 (unchanged since 0x411456)
            eax = this.hudButtons[14].getSpriteIndex();
            eax = (eax + 1) | 0;                              // 0x411487: inc eax
            this.recruitIconSprite = eax;                           // 0x41148e: mov [this+0x934], eax
            eax = var_34.getCommandCode();                     // 0x411497: ecx = [ebp-0x34]; call sub_414dc0 (ax)
            // 0x41149c..0x4114a1: push eax (as sub_414dc0 returns it); ecx = esi; call [vt+0xf4]
            eax = esi.orderRecruit(eax);
          }
          playGameSound(0, 0);                                   // 0x4114a7..0x4114ab: push 0; push 0; call sub_408a92 (cdecl, popped below)
          // 0x4114b0..0x4114be: push 1; ecx = this+0x6b0; call sub_414d60; 0x4114c3: add esp, 8
          eax = this.hudButtons[14].setPressed(1);
          return eax;                                         // 0x4114c6: jmp 0x411b54
        }
        case 0x4114cb: {                                    // 'G' / 'g': Ctrl → dialog +0xae4, else button +0x20[0]
          eax = GetKeyState(0x11);                            // 0x4114cb..0x4114cd: push 0x11 (VK_CONTROL); call [0x401fd8]
          eax = lo16s(eax) >>> 16;                            // 0x4114d3..0x4114d4: cwde; shr eax, 0x10
          if (lo16u(eax) !== 0) {                             // 0x4114d7..0x4114da: test ax, ax; jne 0x411c7f
            // 0x411c7f..0x411c8d: eax = this+0xae4; cmp dword [eax], 0; mov [ebp-0x3c], eax
            const var_3c = ref(this, 'field_0xae4');
            eax = var_3c;                                       // eax = &this->+0xae4 (the slot address)
            if (var_3c.get() !== 0) {                           // 0x411c90: jne 0x411b54
              return eax;
            }
            let ebx_1: any = crtOperatorNew(0xbc);                   // 0x411c96..0x411c9b: push 0xbc; call operator new; add esp, 4; mov ebx, eax
            if (ebx_1 !== 0) {                                // 0x411ca5: test ebx, ebx; je 0x411cbe
              zeroInit(ebx_1, 'C4629a6');                      // decision X2: new memory is zero-filled
              // 0x411caf..0x411cb7: push [this+0x8b4]; ecx = ebx; call sub_4629a6; mov ebx, eax
              ebx_1 = ebx_1.initMoneyWin(this.world);
            }
            var_3c.set(ebx_1);                                  // 0x411cbe..0x411cc1: eax = [ebp-0x3c]; mov [eax], ebx
            eax = var_3c;
            if (ebx_1 === 0) {                                // 0x411cc3: test ebx, ebx; je 0x411b54
              return eax;
            }
            eax = G.data_477994.getDirectDraw();                  // 0x411ccb..0x411cd6: ecx = [0x477994] (APP); call sub_407820; push eax
            // 0x411cd7..0x411cdc: ecx = [[ebp-0x3c]]; call sub_462b60
            eax = var_3c.get().openWindow(eax);
            if (eax !== 0) {                                  // 0x411ce1: test eax, eax; jne 0x411b54
              return eax;
            }
            const var_38 = var_3c.get();                          // 0x411ce9..0x411cf0: ecx = [[ebp-0x3c]]; test ecx, ecx; mov [ebp-0x38], ecx
            eax = var_3c;
            if (var_38 !== 0) {                               // 0x411cf3: je 0x411d07
              var_38.destroyMoneyWin();                                 // 0x411cf5: call sub_462b30 (ecx = [ebp-0x38] value)
              eax = crtOperatorDelete(var_3c.get());                    // 0x411cfd..0x411cff: push [[ebp-0x3c]]; call sub_46af0c (operator delete); add esp, 4
            }
            var_3c.set(0);                                       // 0x411d07..0x411d0a: eax = [ebp-0x3c]; mov dword [eax], 0
            eax = var_3c;
            return eax;                                       // 0x411d10: jmp 0x411b54
          }
          // 0x4114e0..0x4114fc: push 0; push 4; ecx = this+0x8b8 (CObList); call [vt+0] (sub_4169b0 iterate: first)
          edi = this.selectionList.seek(4, 0);
          eax = edi;                                          // 0x4114fe: mov edi, eax
          if (edi === 0) {                                    // 0x411500: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.isMobileObject();                        // 0x41150c: ecx = edi; call [vt+0x94]
          if (eax === 0) {                                    // 0x411512: test eax, eax; je 0x411b54
            return eax;
          }
          eax = edi.getOwner();                        // 0x41151e: call [vt+0x78]; 0x411521: push eax
          ecx = this.world.getLocalPlayer();                 // 0x411522..0x41152e: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
          if (eax !== ecx) {                                  // 0x411536: cmp eax, ecx; jne 0x411b54
            return eax;
          }
          // 0x41153e..0x411547: ecx = this+0x20 (= +0x20 element 0); call sub_414d40
          eax = this.hudButtons[0].hasCommand();
          const var_40 = this.hudButtons[0];            // 0x41154e: mov [ebp-0x40], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411551: test eax, eax; je 0x411b54
            return eax;
          }
          playGameSound(0, 0);                                   // 0x411557..0x41155b: push 0; push 0; call sub_408a92 (cdecl, popped below)
          var_40.setPressed(1);                        // 0x411560..0x411565: push 1; ecx = [ebp-0x40]; call sub_414d60
          eax = var_40.getCommandCode();                       // 0x41156a..0x41156d: ecx = [ebp-0x40]; call sub_414dc0 (ax)
          this.armedButtonIndex = (eax << 16) >> 16;               // 0x411578: mov word [this+0x8e0], ax
          // 0x41157f..0x411587: push 1; ecx = [0x477994] (APP); call sub_41e970; 0x41158c: add esp, 8
          eax = G.data_477994.setCursor(1);
          return eax;                                         // 0x41158f: jmp 0x411b54
        }
        case 0x411594: {                                    // 'A' / 'a': Ctrl → dialog +0x944, else button +0x20[1]
          eax = GetKeyState(0x11);                            // 0x411594..0x411596: push 0x11 (VK_CONTROL); call [0x401fd8]
          eax = lo16s(eax) >>> 16;                            // 0x41159c..0x41159d: cwde; shr eax, 0x10
          if (lo16u(eax) !== 0) {                             // 0x4115a0..0x4115a3: test ax, ax; jne 0x411d15
            // 0x411d15..0x411d23: eax = this+0x944; cmp dword [eax], 0; mov [ebp-0x48], eax
            const var_48 = ref(this, 'field_0x944');
            eax = var_48;                                       // eax = &this->+0x944 (the slot address)
            if (var_48.get() !== 0) {                           // 0x411d26: jne 0x411b54
              return eax;
            }
            let ebx_1: any = crtOperatorNew(0x20);                   // 0x411d2c..0x411d2e: push 0x20; call operator new; add esp, 4; mov ebx, eax
            if (ebx_1 !== 0) {                                // 0x411d38: test ebx, ebx; je 0x411d51
              zeroInit(ebx_1, 'C45b796');                      // decision X2: new memory is zero-filled
              // 0x411d42..0x411d4a: push [this+0x8b4]; ecx = ebx; call sub_45b796; mov ebx, eax
              ebx_1 = ebx_1.initAllyWin(this.world);
            }
            var_48.set(ebx_1);                                  // 0x411d51..0x411d54: eax = [ebp-0x48]; mov [eax], ebx
            eax = var_48;
            if (ebx_1 === 0) {                                // 0x411d56: test ebx, ebx; je 0x411b54
              return eax;
            }
            eax = G.data_477994.getDirectDraw();                  // 0x411d5e..0x411d69: ecx = [0x477994] (APP); call sub_407820; push eax
            // 0x411d6a..0x411d6f: ecx = [[ebp-0x48]]; call sub_45b9d4
            eax = var_48.get().openWindow(eax);
            if (eax !== 0) {                                  // 0x411d74: test eax, eax; jne 0x411b54
              return eax;
            }
            const var_44 = var_48.get();                          // 0x411d7c..0x411d83: ecx = [[ebp-0x48]]; test ecx, ecx; mov [ebp-0x44], ecx
            eax = var_48;
            if (var_44 !== 0) {                               // 0x411d86: je 0x411d9a
              var_44.destroyAllyWin();                                 // 0x411d88: call sub_45b970 (ecx = [ebp-0x44] value)
              eax = crtOperatorDelete(var_48.get());                    // 0x411d90..0x411d92: push [[ebp-0x48]]; call sub_46af0c (operator delete); add esp, 4
            }
            var_48.set(0);                                       // 0x411d9a..0x411d9d: eax = [ebp-0x48]; mov dword [eax], 0
            eax = var_48;
            return eax;                                       // 0x411da3: jmp 0x411b54
          }
          // 0x4115a9..0x4115c5: push 0; push 4; ecx = this+0x8b8 (CObList); call [vt+0] (sub_4169b0 iterate: first)
          edi = this.selectionList.seek(4, 0);
          eax = edi;                                          // 0x4115c7: mov edi, eax
          if (edi === 0) {                                    // 0x4115c9: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.isMobileObject();                        // 0x4115d5: ecx = edi; call [vt+0x94]
          if (eax === 0) {                                    // 0x4115db: test eax, eax; je 0x411b54
            return eax;
          }
          eax = edi.getOwner();                        // 0x4115e7: call [vt+0x78]; 0x4115ea: push eax
          ecx = this.world.getLocalPlayer();                 // 0x4115eb..0x4115f7: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
          if (eax !== ecx) {                                  // 0x4115ff: cmp eax, ecx; jne 0x411b54
            return eax;
          }
          // 0x411607..0x411613: ecx = this+0x98 (= +0x20 element 1); call sub_414d40
          eax = this.hudButtons[1].hasCommand();
          const var_4c = this.hudButtons[1];            // 0x41161a: mov [ebp-0x4c], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x41161d: test eax, eax; je 0x411b54
            return eax;
          }
          playGameSound(0, 0);                                   // 0x411623..0x411627: push 0; push 0; call sub_408a92 (cdecl, popped below)
          var_4c.setPressed(1);                        // 0x41162c..0x411631: push 1; ecx = [ebp-0x4c]; call sub_414d60
          eax = var_4c.getCommandCode();                       // 0x411636..0x411639: ecx = [ebp-0x4c]; call sub_414dc0 (ax)
          this.armedButtonIndex = (eax << 16) >> 16;               // 0x411644: mov word [this+0x8e0], ax
          // 0x41164b..0x411653: push 2; ecx = [0x477994] (APP); call sub_41e970; 0x411658: add esp, 8
          eax = G.data_477994.setCursor(2);
          return eax;                                         // 0x41165b: jmp 0x411b54
        }
        case 0x411660: {                                    // 'E' / 'e': button +0x20[2]
          // 0x411660..0x41167c: push 0; push 4; ecx = this+0x8b8 (CObList); call [vt+0] (sub_4169b0 iterate: first)
          edi = this.selectionList.seek(4, 0);
          eax = edi;                                          // 0x41167e: mov edi, eax
          if (edi === 0) {                                    // 0x411680: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.isMobileObject();                        // 0x41168c: ecx = edi; call [vt+0x94]
          if (eax === 0) {                                    // 0x411692: test eax, eax; je 0x411b54
            return eax;
          }
          eax = edi.getOwner();                        // 0x41169e: call [vt+0x78]; 0x4116a1: push eax
          ecx = this.world.getLocalPlayer();                 // 0x4116a2..0x4116ae: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
          if (eax !== ecx) {                                  // 0x4116b6: cmp eax, ecx; jne 0x411b54
            return eax;
          }
          // 0x4116be..0x4116ca: ecx = this+0x110 (= +0x20 element 2); call sub_414d40
          eax = this.hudButtons[2].hasCommand();
          const var_50 = this.hudButtons[2];            // 0x4116d1: mov [ebp-0x50], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x4116d4: test eax, eax; je 0x411b54
            return eax;
          }
          playGameSound(0, 0);                                   // 0x4116da..0x4116de: push 0; push 0; call sub_408a92 (cdecl, popped below)
          var_50.setPressed(1);                        // 0x4116e3..0x4116e8: push 1; ecx = [ebp-0x50]; call sub_414d60
          eax = var_50.getCommandCode();                       // 0x4116ed..0x4116f0: ecx = [ebp-0x50]; call sub_414dc0 (ax)
          this.armedButtonIndex = (eax << 16) >> 16;               // 0x4116fb: mov word [this+0x8e0], ax
          // 0x411702..0x41170a: push 3; ecx = [0x477994] (APP); call sub_41e970; 0x41170f: add esp, 8
          eax = G.data_477994.setCursor(3);
          return eax;                                         // 0x411712: jmp 0x411b54
        }
        case 0x411717: {                                    // 'O' / 'o': button +0x20[5]
          // 0x411717..0x411733: push 0; push 4; ecx = this+0x8b8 (CObList); call [vt+0] (sub_4169b0 iterate: first)
          edi = this.selectionList.seek(4, 0);
          eax = edi;                                          // 0x411735: mov edi, eax
          if (edi === 0) {                                    // 0x411737: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.isMobileObject();                        // 0x411743: ecx = edi; call [vt+0x94]
          if (eax === 0) {                                    // 0x411749: test eax, eax; je 0x411b54
            return eax;
          }
          eax = edi.getOwner();                        // 0x411755: call [vt+0x78]; 0x411758: push eax
          ecx = this.world.getLocalPlayer();                 // 0x411759..0x411765: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
          if (eax !== ecx) {                                  // 0x41176d: cmp eax, ecx; jne 0x411b54
            return eax;
          }
          // 0x411775..0x411781: ecx = this+0x278 (= +0x20 element 5); call sub_414d40
          eax = this.hudButtons[5].hasCommand();
          const var_54 = this.hudButtons[5];            // 0x411788: mov [ebp-0x54], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x41178b: test eax, eax; je 0x411b54
            return eax;
          }
          playGameSound(0, 0);                                   // 0x411791..0x411795: push 0; push 0; call sub_408a92 (cdecl, popped below)
          var_54.setPressed(1);                        // 0x41179a..0x41179f: push 1; ecx = [ebp-0x54]; call sub_414d60
          eax = var_54.getCommandCode();                       // 0x4117a4..0x4117a7: ecx = [ebp-0x54]; call sub_414dc0 (ax)
          this.armedButtonIndex = (eax << 16) >> 16;               // 0x4117b2: mov word [this+0x8e0], ax
          // 0x4117b9..0x4117c1: push 1; ecx = [0x477994] (APP); call sub_41e970; 0x4117c6: add esp, 8
          eax = G.data_477994.setCursor(1);
          return eax;                                         // 0x4117c9: jmp 0x411b54
        }
        case 0x4117ce: {                                    // 'D' / 'd': button +0x20[4], unit [vt+0xbc]
          // 0x4117ce..0x4117ea: push 0; push 4; ecx = this+0x8b8 (CObList); call [vt+0] (sub_4169b0 iterate: first)
          edi = this.selectionList.seek(4, 0);
          eax = edi;                                          // 0x4117ec: mov edi, eax
          if (edi === 0) {                                    // 0x4117ee: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.isMobileObject();                        // 0x4117fa: ecx = edi; call [vt+0x94]
          if (eax === 0) {                                    // 0x411800: test eax, eax; je 0x411b54
            return eax;
          }
          eax = edi.getOwner();                        // 0x41180c: call [vt+0x78]; 0x41180f: push eax
          ecx = this.world.getLocalPlayer();                 // 0x411810..0x41181c: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
          if (eax !== ecx) {                                  // 0x411824: cmp eax, ecx; jne 0x411b54
            return eax;
          }
          // 0x41182c..0x411838: ecx = this+0x200 (= +0x20 element 4); call sub_414d40
          eax = this.hudButtons[4].hasCommand();
          const var_58 = this.hudButtons[4];            // 0x41183f: mov [ebp-0x58], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                    // 0x411842: test eax, eax; je 0x411b54
            return eax;
          }
          playGameSound(0, 0);                                   // 0x411848..0x41184c: push 0; push 0; call sub_408a92 (cdecl, popped below)
          var_58.setPressed(1);                        // 0x411851..0x411856: push 1; ecx = [ebp-0x58]; call sub_414d60
          eax = var_58.getCommandCode();                       // 0x41185b..0x41185e: ecx = [ebp-0x58]; call sub_414dc0 (ax)
          // 0x411863..0x411868: push eax; ecx = edi; call [vt+0xbc]
          eax = edi.issueCommand(eax);
          // 0x41186e..0x411876: push 0; ecx = [0x477994] (APP); call sub_41e970; 0x41187b: add esp, 8
          eax = G.data_477994.setCursor(0);
          return eax;                                         // 0x41187e: jmp 0x411b54
        }
        case 0x411883: {                                    // 'R' / 'r'
          // 0x411883..0x41188f: ecx = this+0x8bc (CList of the +0x8b8 CObList); call sub_414d80 (ax)
          eax = this.selectionList.field_0x4.getCount();
          if (lo16u(eax) !== 1) {                           // 0x411894..0x411898: cmp ax, 1; jne 0x411b54 (16-bit)
            return eax;
          }
          // 0x41189e..0x4118ba: push 0; push 4; ecx = this+0x8b8; call [vt+0] (sub_4169b0 iterate: first)
          edi = this.selectionList.seek(4, 0);
          eax = edi;                                        // 0x4118bc: mov edi, eax
          if (edi === 0) {                                  // 0x4118be..0x4118c0: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.getKind();                       // 0x4118c6..0x4118ca: ecx = edi; call [vt+0]
          if (eax !== 0) {                                  // 0x4118cc..0x4118ce: test eax, eax; jne 0x411b54
            return eax;
          }
          eax = edi.getOwner();                      // 0x4118d4..0x4118d8: call [vt+0x78]; 0x4118db: push eax
          ecx = this.world.getLocalPlayer();               // 0x4118dc..0x4118ef: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
          if (eax !== ecx) {                                // 0x4118f0..0x4118f2: cmp eax, ecx; jne 0x411b54
            return eax;
          }
          eax = edi.getCurrentCommand();                      // 0x4118f8..0x4118fc: ecx = edi; call [vt+0xa0]
          if (eax !== 0) {                                  // 0x411902..0x411904: test eax, eax; jne 0x411b54
            return eax;
          }
          // 0x41190a..0x411916: ecx = this+0x278 (= +0x20 element 5); call sub_414d40
          eax = this.hudButtons[5].hasCommand();
          const var_5c = this.hudButtons[5];                // 0x41191d: mov [ebp-0x5c], ecx (sub_414d40 preserves ecx)
          if (eax === 0) {                                  // 0x41191b / 0x411920: test eax, eax; je 0x411b54
            return eax;
          }
          playGameSound(0, 0);                                 // 0x411926..0x41192a: push 0; push 0; call sub_408a92 (popped at 0x411942)
          eax = var_5c.getCommandCode();                         // 0x41192f..0x411932: ecx = [ebp-0x5c]; call sub_414dc0 (ax)
          // 0x411937..0x41193c: push eax; ecx = edi; call [vt+0xbc]; 0x411942: add esp, 8
          eax = edi.issueCommand(eax);
          return eax;                                       // 0x411945: jmp 0x411b54
        }
        case 0x41194a: {                                    // '0'..'9': unit groups +0x948[k]
          const var_a0 = ((keyCode & 0xffff) + -0x30) | 0;       // 0x41194a..0x411951: movzx eax, word [ebp+0x8]; add eax, -0x30; [ebp-0xa0]
          eax = GetKeyState(0x11);                          // 0x411957..0x411959: push 0x11 (VK_CONTROL); call [0x401fd8]
          eax = lo16s(eax) >>> 16;                          // 0x41195f..0x411960: cwde; shr eax, 0x10
          if (lo16u(eax) !== 0) {                           // 0x411963..0x411966: test ax, ax; je 0x411a70
            // Ctrl held: assign the selection to group var_a0.
            // 0x41196c..0x411988: push 0; push 4; ecx = this+0x8b8; call [vt+0] (sub_4169b0 iterate: first)
            edi = this.selectionList.seek(4, 0);
            eax = edi;                                      // 0x41198a: mov edi, eax
            if (edi === 0) {                                // 0x41198c..0x41198e: test edi, edi; je 0x411b54
              return eax;
            }
            eax = edi.isMobileObject();                    // 0x411994..0x411998: ecx = edi; call [vt+0x94]
            if (eax !== 0) {                                // 0x41199e..0x4119a0: test eax, eax; je 0x4119d5
              eax = edi.getOwner();                  // 0x4119a2..0x4119a6: call [vt+0x78]; 0x4119a9: push eax
              ecx = this.world.getLocalPlayer();           // 0x4119aa..0x4119bd: ecx = this->+0x8b4; call sub_43c184; mov ecx, eax; pop eax
              if (eax === ecx) {                            // 0x4119be..0x4119c0: cmp eax, ecx; jne 0x4119d5
                eax = edi.getUnitType();               // 0x4119c2..0x4119c6: ecx = edi; call [vt+0x18c]
                if (eax !== 7) {                            // 0x4119cc..0x4119cf: cmp eax, 7; jne 0x411da8
                  // 0x411da8
                  playGameSound(0, 0);                         // 0x411da8..0x411db1: push 0; push 0; call sub_408a92; add esp, 8
                  // 0x411db4..0x411dd2: push 0; push 4; ecx = this+0x948+var_a0*0x14; [ebp-0x70] = ecx; call [vt+0]
                  const var_70 = this.unitGroups[var_a0];
                  eax = var_70.seek(4, 0);
                  if (eax !== 0) {                          // 0x411dd4..0x411dd6: test eax, eax; je 0x411dff
                    const esi_1 = var_70;                   // 0x411dd8: mov esi, [ebp-0x70]
                    const var_94 = var_70;                  // 0x411ddb..0x411dde: [ebp-0x94] = [ebp-0x70]
                    ebx = var_70;                           // 0x411de4: mov ebx, ecx
                    do {
                      // 0x411de6..0x411dee: ecx = [ebp-0x94]; edx = [esi]; call [edx+0xc] (sub_416a62 remove current)
                      var_94.removeCurrent();
                      eax = ebx.seek(4, 0);     // 0x411df1..0x411df9: push 0; push 4; ecx = ebx; call [vt+0]
                    } while (eax !== 0);                    // 0x411dfb..0x411dfd: test eax, eax; jne 0x411de6
                  }
                  if (edi !== 0) {                          // 0x411dff..0x411e01: test edi, edi; je 0x411b42
                    // 0x411e07..0x411e1e: [ebp-0x80] = [ebp-0x7c] = this+0x948+var_a0*0x14
                    const var_80 = this.unitGroups[var_a0];
                    const var_7c = this.unitGroups[var_a0];
                    // 0x411e21..0x411e2c: [ebp-0x88] = this+0x948 (element base; element k is at [ebp-0x88]+k*0x14)
                    const var_88 = this.unitGroups;
                    const var_78 = this.selectionList;        // 0x411e32..0x411e3d: [ebp-0x78] = this+0x8b8
                    for (;;) {
                      // 0x411e40
                      // 0x411e40..0x411e4b: push edi; push 8; ecx = [ebp-0x7c]; eax = [[ebp-0x80]]; call [eax+4] (sub_4169e4)
                      var_7c.insert(8, edi);
                      let var_9c: any = 0;                       // 0x411e4e..0x411e50: xor eax, eax; [ebp-0x9c] = 0
                      let var_84: any = 0;                       // 0x411e56: [ebp-0x84] = 0 (byte offset var_9c*0x14)
                      do {
                        // 0x411e5c
                        if (var_9c !== var_a0) {            // 0x411e5c..0x411e68: cmp eax, [ebp-0xa0]; je 0x411ed0
                          // 0x411e6a..0x411e86: push 0; push 4; ecx = [ebp-0x84] + [ebp-0x88]; edx = [ebp-0x84] + this + 0x948
                          // (both = element var_84/0x14 of +0x948)
                          const var_6c = var_88[(var_84 / 0x14) | 0];
                          const var_68 = this.unitGroups[(var_84 / 0x14) | 0];
                          // 0x411e8c..0x411e94: eax = [edx]; [ebp-0x6c] = ecx; [ebp-0x68] = edx; call [eax] (sub_4169b0)
                          ebx = var_6c.seek(4, 0);
                          if (ebx !== 0) {                  // 0x411e96..0x411e9a: mov ebx, eax; test ebx, ebx; je 0x411ed0
                            const var_90 = var_68;          // 0x411e9c..0x411e9f: [ebp-0x90] = [ebp-0x68]
                            const esi_2 = var_6c;           // 0x411ea5: mov esi, [ebp-0x6c]
                            const var_8c = var_6c;          // 0x411ea8..0x411eab: [ebp-0x8c] = [ebp-0x6c]
                            for (;;) {
                              // 0x411eb1
                              if (ebx === edi) {            // 0x411eb1..0x411eb3: cmp ebx, edi; je 0x411f68
                                // 0x411f68..0x411f72: ecx = esi; edx = [[ebp-0x8c]]; call [edx+0xc] (sub_416a62 remove current)
                                esi_2.removeCurrent();
                                ebx = 0;                    // 0x411f75: xor ebx, ebx
                              } else {
                                // 0x411eb9..0x411ec9: push 0; push 5; ecx = esi; edx = [[ebp-0x90]]; call [edx]; mov ebx, eax
                                ebx = esi_2.seek(5, 0);
                                // 0x411ecb: jmp 0x411f77
                              }
                              if (ebx === 0) {              // 0x411f77..0x411f79: test ebx, ebx; je 0x411ed0
                                break;
                              }
                              // 0x411f7f: jmp 0x411eb1
                            }
                          }
                        }
                        // 0x411ed0
                        var_84 = (var_84 + 0x14) | 0;       // 0x411ed0: add dword [ebp-0x84], 0x14
                        var_9c = (var_9c + 1) | 0;          // 0x411ed7: inc dword [ebp-0x9c]
                      } while (ult(var_9c, 0xa));           // 0x411edd..0x411ee4: cmp dword [ebp-0x9c], 0xa; jb 0x411e5c
                      // 0x411eea..0x411ef3: push 0; push 5; ecx = [ebp-0x78]; call [vt+0] (sub_4169b0 iterate: next)
                      edi = var_78.seek(5, 0);
                      if (edi === 0) {                      // 0x411ef5..0x411ef9: mov edi, eax; test edi, edi; je 0x411b42
                        break;
                      }
                      // 0x411eff: jmp 0x411e40
                    }
                  }
                  // 0x411b42
                  eax = var_a0;                             // 0x411b42: mov eax, [ebp-0xa0]
                  this.selectedGroupNumber = eax;                   // 0x411b48..0x411b4e: mov [this+0xa10], eax
                  return eax;                               // 0x411b54
                }
              }
            }
            // 0x4119d5
            eax = edi.isStaticObject();                    // 0x4119d5..0x4119d9: ecx = edi; call [vt+0x90]
            if (eax === 0) {                                // 0x4119df..0x4119e1: test eax, eax; je 0x411b54
              return eax;
            }
            playGameSound(0, 0);                               // 0x4119e7..0x4119f0: push 0; push 0; call sub_408a92; add esp, 8
            // 0x4119f3..0x411a11: push 0; push 4; ecx = this+0x948+var_a0*0x14; [ebp-0x74] = ecx; call [vt+0]
            const var_74 = this.unitGroups[var_a0];
            eax = var_74.seek(4, 0);
            if (eax !== 0) {                                // 0x411a13..0x411a15: test eax, eax; je 0x411a3e
              const esi_3 = var_74;                         // 0x411a17: mov esi, [ebp-0x74]
              const var_98 = var_74;                        // 0x411a1a..0x411a1d: [ebp-0x98] = [ebp-0x74]
              ebx = var_74;                                 // 0x411a23: mov ebx, ecx
              do {
                // 0x411a25..0x411a2d: ecx = [ebp-0x98]; edx = [esi]; call [edx+0xc] (sub_416a62 remove current)
                var_98.removeCurrent();
                eax = ebx.seek(4, 0);           // 0x411a30..0x411a38: push 0; push 4; ecx = ebx; call [vt+0]
              } while (eax !== 0);                          // 0x411a3a..0x411a3c: test eax, eax; jne 0x411a25
            }
            // 0x411a3e..0x411a58: push edi; push 8; ecx = this+0x948+var_a0*0x14; call [vt+4] (sub_4169e4)
            eax = this.unitGroups[var_a0].insert(8, edi);
            eax = this;                                     // 0x411a5b: mov eax, [ebp-0xa4]
            this.selectedGroupNumber = -1;                          // 0x411a61: mov dword [eax+0xa10], 0xffffffff
            return eax;                                     // 0x411a6b: jmp 0x411b54
          }
          // 0x411a70: no Ctrl — select group var_a0.
          // 0x411a70..0x411a85: ecx = this+0x94c+var_a0*0x14 (CList of +0x948[var_a0]); call sub_414d80 (ax)
          eax = this.unitGroups[var_a0].field_0x4.getCount();
          if (lo16s(eax) <= 0) {                            // 0x411a8a..0x411a8f: xor ecx, ecx; cmp ax, cx; jle 0x411b54 (signed 16)
            return eax;
          }
          playGameSound(0, 0);                                 // 0x411a95..0x411a9c: push ecx; push ecx (ecx = 0); call sub_408a92; add esp, 8
          // 0x411a9f..0x411ab4: push 0; push 4; ecx = this+0x8b8; [ebp-0x64] = ecx; call [vt+0]
          const var_64 = this.selectionList;
          edi = var_64.seek(4, 0);
          if (edi !== 0) {                                  // 0x411ab6..0x411aba: mov edi, eax; test edi, edi; jne 0x411f04
            ebx = var_64;                                   // 0x411f04: mov ebx, [ebp-0x64]
            do {
              edi.setSelected(0);                     // 0x411f07..0x411f0d: push 0; ecx = edi; call [vt+0x70]
              ebx.removeCurrent();                         // 0x411f10..0x411f14: ecx = ebx; call [vt+0xc] (sub_416a62)
              edi = ebx.seek(4, 0);             // 0x411f17..0x411f21: push 0; push 4; ecx = ebx; call [vt+0]; mov edi, eax
            } while (edi !== 0);                            // 0x411f23..0x411f25: test edi, edi; jne 0x411f07
            // 0x411f27: jmp 0x411ac0
          }
          // 0x411ac0..0x411adb: push 0; push 4; ecx = this+0x948+var_a0*0x14; call [vt+0]
          edi = this.unitGroups[var_a0].seek(4, 0);
          eax = edi;                                        // 0x411add: mov edi, eax
          if (edi === 0) {                                  // 0x411adf..0x411ae1: test edi, edi; je 0x411b54
            return eax;
          }
          eax = edi.isStaticObject();                      // 0x411ae3..0x411ae7: ecx = edi; call [vt+0x90]
          if (eax !== 0) {                                  // 0x411aed..0x411aef: test eax, eax; je 0x411b16
            eax = edi.getPosition();                    // 0x411af1..0x411af5: ecx = edi; call [vt+0x60]
            eax = this.centerViewOnCell(eax);                    // 0x411af8..0x411aff: push eax; ecx = this; call sub_409fe7
            eax = this;                                     // 0x411b04: mov eax, [ebp-0xa4]
            this.selectedGroupNumber = -1;                          // 0x411b0a: mov dword [eax+0xa10], 0xffffffff
            return eax;                                     // 0x411b14: jmp 0x411b54
          }
          // 0x411b16
          eax = GetKeyState(0x10);                          // 0x411b16..0x411b18: push 0x10 (VK_SHIFT); call [0x401fd8]
          eax = lo16s(eax) >>> 16;                          // 0x411b1e..0x411b1f: cwde; shr eax, 0x10
          if (lo16u(eax) !== 0) {                           // 0x411b22..0x411b25: test ax, ax; je 0x411b3a
            eax = edi.getPosition();                    // 0x411b27..0x411b2b: ecx = edi; call [vt+0x60]
            eax = this.centerViewOnCell(eax);                    // 0x411b2e..0x411b35: push eax; ecx = this; call sub_409fe7
          }
          if (edi !== 0) {                                  // 0x411b3a..0x411b3c: test edi, edi; jne 0x411f2c
            // 0x411f2c..0x411f44: ebx = this+0x948+var_a0*0x14; [ebp-0x60] = ebx; esi = [ebp-0x60]
            ebx = this.unitGroups[var_a0];
            const var_60 = ebx;
            const esi_4 = var_60;
            do {
              eax = this.toggleObjectSelection(edi);                  // 0x411f47..0x411f4e: push edi; ecx = this; call sub_409b84
              // 0x411f53..0x411f5b: push 0; push 5; ecx = esi; edx = [ebx]; call [edx]; mov edi, eax
              edi = esi_4.seek(5, 0);
            } while (edi !== 0);                            // 0x411f5f..0x411f61: test edi, edi; jne 0x411f47
            // 0x411f63: jmp 0x411b42
          }
          // 0x411b42
          eax = var_a0;                                     // 0x411b42: mov eax, [ebp-0xa0]
          this.selectedGroupNumber = eax;                           // 0x411b48..0x411b4e: mov [this+0xa10], eax
          return eax;                                       // 0x411b54
        }
        case 0x411b54:                                      // keys 0x3a..0x40, 'F', 'J', 'N', 'Q', 0x55..0x60, 'f', 'j', 'n', 'q'
          return eax;                                       // 0x411b54..0x411b5a: ret 8 (eax = this from 0x410ee8)
      }
    }

    // Port of sub_413725 — PseudoC-result/sub_413725.c; ghidra fcn.00413725.c; disasm 0x413725
    // thiscall (this = CGameScreen, s0 = direction 0..3), ret 4 (0x4138a3).
    // Scrolls the view by half its size: 0 = up, 1 = right, 2 = down, 3 = left, clamped to the map.
    /** Scrolls the map view by half its size in direction 0..3 (up/right/down/left), clamped. */
    scrollViewHalfPage(direction: any): any {
      if (ugt(direction, 3)) {                                  // 0x413732..0x413735: cmp ebx, 3; ja 0x41389e (unsigned)
        return; // eax not set: original returns caller's stale eax (0x41389e..0x4138a3)
      }
      // 0x41373b: jmp [4*ebx + 0x477200]; table (image bytes 0x477200..0x47720f, reko Capone_CRT_XIA_0000.asm:1065):
      //   0 -> 0x413742, 1 -> 0x413774, 2 -> 0x4137fb, 3 -> 0x41387b
      switch (direction) {
        case 0: {
          // 0x413742..0x41374d: eax = [esi+0x90c]; cdq; sub eax, edx; sar eax; sub [esi+0x8b0], eax
          const eax = (this.mapViewHeight / 2) | 0;
          this.scrollY = (this.scrollY - eax) | 0;
          const ecx = (-ro_i32(0x476b04)) | 0;            // 0x413759..0x41375f: mov ecx, [0x476b04]; neg ecx
          if (this.scrollY < ecx) {                    // 0x413753..0x413763: cmp eax, ecx; jge 0x41389e (signed)
            this.scrollY = ecx;                        // 0x413769: mov [esi+0x8b0], ecx
          }
          break;                                          // 0x41376f: jmp 0x41389e
        }
        case 1: {
          // 0x413774..0x41378a: [ebp-0xc] = &this->+0x908; eax = [eax]/2 (cdq; sub; sar); add [esi+0x8ac], eax
          const eax = (this.mapViewWidth / 2) | 0;
          this.scrollX = (this.scrollX + eax) | 0;
          // 0x41378c..0x41379f: [ebp-0x4] = &this->+0x8b4; ecx = [eax]; call sub_414cd0; cwde; push eax
          let w: any = lo16s(this.world.getMapWidth());
          // 0x4137a1..0x4137ad: ecx = [[ebp-0x4]]; call sub_414cf0; mov ecx, eax; movsx ecx, cx
          let h: any = lo16s(this.world.getMapHeight());
          // 0x4137b0..0x4137bd: pop eax; add eax, ecx; imul eax, [0x476b10]; sub eax, [[ebp-0xc]]
          let lim: any = (Math.imul((w + h) | 0, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
          if (lim < this.scrollX) {                    // 0x4137bf..0x4137c4: cmp eax, [edx]; jge 0x41389e (signed)
            // 0x4137ca..0x4137d4: ecx = [[ebp-0x4]]; call sub_414cd0; cwde; push eax
            w = lo16s(this.world.getMapWidth());
            // 0x4137d6..0x4137e2: ecx = [[ebp-0x4]]; call sub_414cf0; movsx ecx, cx
            h = lo16s(this.world.getMapHeight());
            // 0x4137e5..0x4137f4: pop eax; add eax, ecx; imul eax, [0x476b10]; sub eax, [[ebp-0xc]]; mov [edx], eax
            lim = (Math.imul((w + h) | 0, ro_i32(0x476b10)) - this.mapViewWidth) | 0;
            this.scrollX = lim;
          }
          break;                                          // 0x4137f6: jmp 0x41389e
        }
        case 2: {
          // 0x4137fb..0x413811: [ebp-0x18] = &this->+0x90c; eax = [eax]/2; add [esi+0x8b0], eax
          const eax = (this.mapViewHeight / 2) | 0;
          this.scrollY = (this.scrollY + eax) | 0;
          // 0x413813..0x413826: [ebp-0x10] = &this->+0x8b4; ecx = [eax]; call sub_414cd0; cwde; push eax
          let w: any = lo16s(this.world.getMapWidth());
          // 0x413828..0x413834: call sub_414cf0; mov ecx, eax; movsx ecx, cx
          let h: any = lo16s(this.world.getMapHeight());
          // 0x413837..0x413844: pop eax; add eax, ecx; imul eax, [0x476b14]; sub eax, [[ebp-0x18]]
          let lim: any = (Math.imul((w + h) | 0, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
          if (lim < this.scrollY) {                    // 0x413846..0x41384b: cmp eax, [edx]; jge 0x41389e (signed)
            // 0x41384d..0x413857: call sub_414cd0; cwde; push eax
            w = lo16s(this.world.getMapWidth());
            // 0x413859..0x413865: call sub_414cf0; movsx ecx, cx
            h = lo16s(this.world.getMapHeight());
            // 0x413868..0x413877: pop eax; add eax, ecx; imul eax, [0x476b14]; sub eax, [[ebp-0x18]]; mov [edx], eax
            lim = (Math.imul((w + h) | 0, ro_i32(0x476b14)) - this.mapViewHeight) | 0;
            this.scrollY = lim;
          }
          break;                                          // 0x413879: jmp 0x41389e
        }
        case 3: {
          // 0x41387b..0x413886: eax = [esi+0x908]; cdq; sub eax, edx; sar eax; sub [esi+0x8ac], eax
          const eax = (this.mapViewWidth / 2) | 0;
          this.scrollX = (this.scrollX - eax) | 0;
          if (this.scrollX < 0) {                      // 0x41388c..0x413896: xor ecx, ecx; cmp eax, ecx; jns 0x41389e
            this.scrollX = 0;                          // 0x413898: mov [esi+0x8ac], ecx
          }
          break;
        }
      }
      return; // eax not set: original returns caller's stale eax (0x41389e..0x4138a3)
    }

    // Port of sub_4138a6 — PseudoC-result/sub_4138a6.c; ghidra fcn.004138a6.c; disasm 0x4138a6
    // thiscall (this = CGameScreen, s0 = key code (low word)), ret 4 (0x413a01).
    // Sets the map view rectangle (+0x900 x, +0x904 y, +0x908 w, +0x90c h) for keys 0x21..0x24.
    /** Resizes the map view rectangle (+0x900..+0x90c) for view-size keys 0x21..0x24. */
    zoomViewByKey(keyCode: any): any {
      const ebx = (lo16u(keyCode) - 0x21) | 0;                 // 0x4138ad..0x4138b1: movzx ebx, word [ebp+0x8]; sub ebx, 0x21
      if (ugt(ebx, 3)) {                                  // 0x4138b4..0x4138b7: cmp ebx, 3; ja 0x4139fe (unsigned)
        return; // eax not set: original returns caller's stale eax (0x4139fe..0x413a01)
      }
      // 0x4138bd: jmp [4*ebx + 0x477210]; table (image bytes 0x477210..0x47721f, reko Capone_CRT_XIA_0000.asm:1066):
      //   0 -> 0x41398c, 1 -> 0x413915, 2 -> 0x4138eb, 3 -> 0x4138c4
      switch (ebx) {
        case 0: {
          // 0x41398c..0x413995: eax = &this->+0x900; add [eax], -0x28; add [esi+0x904], -0x14
          this.mapViewLeft = (this.mapViewLeft + -0x28) | 0;
          this.mapViewTop = (this.mapViewTop + -0x14) | 0;
          // 0x41399c..0x4139a7: ecx = 0x320; edx = [eax]; edx += edx; ecx -= edx; mov [esi+0x908], ecx
          this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
          // 0x4139ad..0x4139bc: ecx = 0x190; edx = [esi+0x904]; edx += edx; ecx -= edx; mov [esi+0x90c], ecx
          this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
          if (this.mapViewLeft < 0) {                      // 0x4139c2..0x4139c6: xor ecx, ecx; cmp [eax], ecx; jns 0x4139ca
            this.mapViewLeft = 0;                          // 0x4139c8: mov [eax], ecx
          }
          if (this.mapViewTop < 0) {                      // 0x4139ca..0x4139d0: cmp [esi+0x904], ecx; jns 0x4139d8
            this.mapViewTop = 0;                          // 0x4139d2: mov [esi+0x904], ecx
          }
          if (this.mapViewWidth > 0x320) {                  // 0x4139d8..0x4139e3: eax = 0x320; cmp [esi+0x908], eax; jle 0x4139eb
            this.mapViewWidth = 0x320;                      // 0x4139e5: mov [esi+0x908], eax
          }
          if (this.mapViewHeight > 0x17c) {                  // 0x4139eb..0x4139f6: eax = 0x17c; cmp [esi+0x90c], eax; jle 0x4139fe
            this.mapViewHeight = 0x17c;                      // 0x4139f8: mov [esi+0x90c], eax
          }
          break;
        }
        case 1: {
          // 0x413915..0x41391e: eax = &this->+0x900; add [eax], 0x28; add [esi+0x904], 0x14
          this.mapViewLeft = (this.mapViewLeft + 0x28) | 0;
          this.mapViewTop = (this.mapViewTop + 0x14) | 0;
          // 0x413925..0x413930: ecx = 0x320; edx = [eax]; edx += edx; ecx -= edx; mov [esi+0x908], ecx
          this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
          // 0x413936..0x413945: ecx = 0x190; edx = [esi+0x904]; edx += edx; ecx -= edx; mov [esi+0x90c], ecx
          this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
          if (this.mapViewLeft > 0xc8) {                   // 0x41394b..0x413952: ecx = 0xc8; cmp [eax], ecx; jle 0x413956
            this.mapViewLeft = 0xc8;                       // 0x413954: mov [eax], ecx
          }
          if (this.mapViewTop > 0x64) {                   // 0x413956..0x413961: eax = 0x64; cmp [esi+0x904], eax; jle 0x413969
            this.mapViewTop = 0x64;                       // 0x413963: mov [esi+0x904], eax
          }
          if (this.mapViewWidth < 0x190) {                  // 0x413969..0x413974: eax = 0x190; cmp [esi+0x908], eax; jge 0x41397c
            this.mapViewWidth = 0x190;                      // 0x413976: mov [esi+0x908], eax
          }
          if (this.mapViewHeight < 0xc8) {                   // 0x41397c..0x413982: cmp [esi+0x90c], ecx(0xc8); jge 0x4139fe
            this.mapViewHeight = 0xc8;                       // 0x413984: mov [esi+0x90c], ecx
          }
          break;                                          // 0x41398a: jmp 0x4139fe
        }
        case 2: {
          this.mapViewLeft = 0xc8;                         // 0x4138eb..0x4138f0: eax = 0xc8; mov [esi+0x900], eax
          this.mapViewTop = 0x64;                         // 0x4138f6: mov dword [esi+0x904], 0x64
          this.mapViewWidth = 0x190;                        // 0x413900: mov dword [esi+0x908], 0x190
          this.mapViewHeight = 0xc8;                         // 0x41390a: mov [esi+0x90c], eax
          break;                                          // 0x413910: jmp 0x4139fe
        }
        case 3: {
          this.mapViewLeft = 0;                            // 0x4138c4..0x4138c6: xor eax, eax; mov [esi+0x900], eax
          this.mapViewTop = 0;                            // 0x4138cc: mov [esi+0x904], eax
          this.mapViewWidth = 0x320;                        // 0x4138d2: mov dword [esi+0x908], 0x320
          this.mapViewHeight = 0x17c;                        // 0x4138dc: mov dword [esi+0x90c], 0x17c
          break;                                          // 0x4138e6: jmp 0x4139fe
        }
      }
      return; // eax not set: original returns caller's stale eax (0x4139fe..0x413a01)
    }

    // Port of sub_414580 — PseudoC-result/sub_414580.c; ghidra fcn.00414580.c; disasm 0x414580
    // __thiscall (ecx = this), plain ret (0x414682). Releases the screen surfaces, deletes the sprite set, reloads the
    // resources (sub_40fa16) and notifies the open dialogs. Returns 0.
    /** Releases surfaces and sprite set, reloads screen resources and notifies the open dialogs. */
    reloadScreenResources(): any {
      this.isMinimapTerrainReady = 0;                                // 0x414589: mov dword [ebx+0x8fc], 0x0
      let eax: any = this.bloodSurface;                           // 0x414593: mov eax, [ebx+0x14]
      if (eax !== 0) {                                    // 0x414596..0x414598: test eax, eax; je 0x4145a7
        eax.release();                             // 0x41459a..0x41459d: push eax; call [[eax]+0x8] (Release)
        this.bloodSurface = 0;                               // 0x4145a0: mov dword [ebx+0x14], 0x0
      }
      eax = this.menuSurface;                               // 0x4145a7: mov eax, [ebx+0x18]
      if (eax !== 0) {                                    // 0x4145aa..0x4145ac: test eax, eax; je 0x4145bb
        eax.release();                             // 0x4145ae..0x4145b1: push eax; call [[eax]+0x8] (Release)
        this.menuSurface = 0;                               // 0x4145b4: mov dword [ebx+0x18], 0x0
      }
      eax = this.syncSurface;                               // 0x4145bb: mov eax, [ebx+0x10]
      if (eax !== 0) {                                    // 0x4145be..0x4145c0: test eax, eax; je 0x4145cf
        eax.release();                             // 0x4145c2..0x4145c5: push eax; call [[eax]+0x8] (Release)
        this.syncSurface = 0;                               // 0x4145c8: mov dword [ebx+0x10], 0x0
      }
      eax = this.backSurface;                                // 0x4145cf: mov eax, [ebx]
      if (eax !== 0) {                                    // 0x4145d1..0x4145d3: test eax, eax; je 0x4145e1
        eax.release();                             // 0x4145d5..0x4145d8: push eax; call [[eax]+0x8] (Release)
        this.backSurface = 0;                                // 0x4145db: mov dword [ebx], 0x0
      }
      eax = this.buttonSurface;                                // 0x4145e1: mov eax, [ebx+0x4]
      if (eax !== 0) {                                    // 0x4145e4..0x4145e6: test eax, eax; je 0x4145f5
        eax.release();                             // 0x4145e8..0x4145eb: push eax; call [[eax]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x4145ee: mov dword [ebx+0x4], 0x0
      }
      // 0x4145f5..0x4145ff: eax = ebx+0x1c; ecx = [eax]; test ecx, ecx; [ebp-0x4] = eax; je 0x414620
      const ecx = this.sprites;
      if (ecx !== 0) {
        if (ecx !== 0) {                                  // 0x414601..0x414603: test ecx, ecx; je 0x414617
          ecx.destroyTileSet();                                // 0x414605: call sub_4376c3 (sprite set cleanup)
          crtOperatorDelete(this.sprites);                     // 0x41460a..0x41460f: push [eax]; call sub_46af0c (operator delete)
          // 0x414614: add esp, 0x4
        }
        this.sprites = 0;                               // 0x414617..0x41461a: mov dword [eax], 0x0
      }
      this.loadScreenResources();                                    // 0x414620..0x414622: ecx = ebx; call sub_40fa16
      eax = this.infoWindow;                              // 0x414627: mov eax, [ebx+0xaf0]
      if (eax !== 0) {                                    // 0x41462d..0x41462f: test eax, eax; je 0x414638
        eax.restoreSurface();                                  // 0x414631..0x414633: ecx = eax; call sub_448183
      }
      eax = this.allyWindow;                              // 0x414638: mov eax, [ebx+0x944]
      if (eax !== 0) {                                    // 0x41463e..0x414640: test eax, eax; je 0x414649
        eax.restoreSurface();                                  // 0x414642..0x414644: ecx = eax; call sub_45c1e3
      }
      eax = this.messageSendWindow;                              // 0x414649: mov eax, [ebx+0xa14]
      if (eax !== 0) {                                    // 0x41464f..0x414651: test eax, eax; je 0x41465a
        eax.restoreSurface();                                  // 0x414653..0x414655: ecx = eax; call sub_45dc74
      }
      eax = this.rankWindow;                              // 0x41465a: mov eax, [ebx+0xa20]
      if (eax !== 0) {                                    // 0x414660..0x414662: test eax, eax; je 0x41466b
        eax.restoreSurface();                                  // 0x414664..0x414666: ecx = eax; call sub_460450
      }
      eax = this.moneyWindow;                              // 0x41466b: mov eax, [ebx+0xae4]
      if (eax !== 0) {                                    // 0x414671..0x414673: test eax, eax; je 0x41467c
        eax.restoreSurface();                                  // 0x414675..0x414677: ecx = eax; call sub_4634f3
      }
      return 0;                                           // 0x41467c: xor eax, eax; 0x414682: ret
    }

    // Port of sub_414855 — PseudoC-result/sub_414855.c; ghidra fcn.00414855.c; disasm 0x414855
    // __thiscall (ecx = this), plain ret (0x414943). Selects the next eligible object of world list 3 (sub_43aef0)
    // after the current selection (wrapping around once), and centres on it (sub_409fe7).
    /** Selects the next eligible object after the current selection (wrapping) and centres on it. */
    selectNextObject(): any {
      let var_8: any = 0;                                      // 0x414861..0x414863: xor eax, eax; mov [ebp-0x8], eax
      let edi: any = 0;                                        // 0x414866: mov edi, eax
      let var_4: any = 0;                                      // 0x414868: mov [ebp-0x4], eax
      if (this.isSyncWindowShown !== 0) {                       // 0x41486e..0x414875: cmp dword [eax+0xa3c], 0x0; jne 0x41493d
        return this;                                      // 0x41493d..0x414943: eax = this
      }
      if (this.isBannerShown !== 0) {                       // 0x41487b..0x414882: cmp dword [eax+0xa40], 0x0; jne 0x41493d
        return this;                                      // 0x41493d..0x414943: eax = this
      }
      // 0x414888..0x41489a: push 0; push 4; ecx = this+0x8b8; call [[this+0x8b8]] (CObList vt+0x0)
      let var_c: any = this.selectionList.seek(4, 0);
      // 0x41489e: mov [ebp-0xc], eax
      if (var_c !== 0) {                                  // 0x41489c..0x4148a1: test eax, eax; je 0x4148eb
        let keep: any = false;
        // 0x4148a3..0x4148a7: ecx = eax; call [[eax]+0x94]
        if (var_c.isMobileObject() !== 0) {            // 0x4148ad..0x4148af: test eax, eax; je 0x4148db
          const t = var_c.getOwner();            // 0x4148b1..0x4148b6: ecx = [ebp-0xc]; call [[ecx]+0x78]
          // 0x4148b9: push eax (saved); 0x4148ba..0x4148c3: ecx = [this+0x8b4]; call sub_43c184
          const w = this.world.getLocalPlayer();
          // 0x4148c8..0x4148ca: mov ecx, eax; pop eax
          if (t === w) {                                  // 0x4148cb..0x4148cd: cmp eax, ecx; jne 0x4148db
            // 0x4148cf..0x4148d4: ecx = [ebp-0xc]; call [[ecx]+0x54]
            if (var_c.isAlive() !== 0) {        // 0x4148d7..0x4148d9: test eax, eax; jne 0x4148f2
              keep = true;
            }
          }
        }
        if (!keep) {
          var_c = 0;                                      // 0x4148db: mov dword [ebp-0xc], 0x0
          var_8 = 1;                                      // 0x4148e2: mov dword [ebp-0x8], 0x1
          // 0x4148e9: jmp 0x4148f2
        }
      } else {
        var_8 = 1;                                        // 0x4148eb: mov dword [ebp-0x8], 0x1
      }
      // 0x4148f2..0x414901: push 0; push 4; push 3; ecx = [this+0x8b4]; call sub_43aef0 (pops the 3; ret 4)
      const esi = this.world.getCategoryList(3);
      // 0x414906..0x41490c: mov esi, eax; ecx = esi; call [[esi]] — stack-sharing (§7a): its args 4 (push @0x4148f4)
      // and 0 (push @0x4148f2) are the slots left over from the sub_43aef0 call.
      let ebx: any = esi.seek(4, 0);
      // 0x41490e: mov ebx, eax
      if (ebx !== 0 && var_8 === 0) {                     // 0x414910..0x414918: test ebx, ebx; je 0x41491a; cmp [ebp-0x8], 0; je 0x414944
        for (;;) {
          if (var_c !== 0 && ebx === var_c) {             // 0x414944..0x41494d: cmp [ebp-0xc], 0; je 0x414956; cmp ebx, [ebp-0xc]; jne 0x414956
            var_8 = 1;                                    // 0x41494f: mov dword [ebp-0x8], 0x1
          }
          ebx = esi.seek(5, 0);               // 0x414956..0x414960: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
          if (ebx === 0 && edi === 0) {                   // 0x414962..0x414968: test ebx, ebx; jne 0x41497b; test edi, edi; jne 0x41497b
            edi = 1;                                      // 0x41496a: mov edi, 0x1
            ebx = esi.seek(4, 0);             // 0x41496f..0x414979: push 0; push 4; ecx = esi; call [[esi]]; mov ebx, eax
          }
          if (ebx === 0) break;                           // 0x41497b..0x41497d: test ebx, ebx; je 0x41491a
          if (var_8 !== 0) break;                         // 0x41497f..0x414985: cmp [ebp-0x8], 0; je 0x414944; jmp 0x41491a
        }
      }
      edi = 0;                                            // 0x41491a: xor edi, edi
      if (ebx !== 0) {                                    // 0x41491c..0x41491e: test ebx, ebx; jne 0x414987
        for (;;) {
          // 0x414987..0x41498b: ecx = ebx; call [[ebx]+0x18c]
          if (ebx.getUnitType() === 7) {             // 0x414991..0x414994: cmp eax, 0x7; jne 0x4149cf
            ebx = esi.seek(5, 0);             // 0x414996..0x4149a0: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
            if (ebx === 0 && edi === 0) {                 // 0x4149a2..0x4149a8: test ebx, ebx; jne 0x414a13; test edi, edi; jne 0x414a13
              // 0x4149aa..0x4149b4: push 0x13f3; push 0x477220 ("Next search Courier! Roll over", _globals.md); call sub_437280
              appendErrorLog(0x477220, 0x13f3);
              edi = 1;                                    // 0x4149b9: mov edi, 0x1
              ebx = esi.seek(4, 0);           // 0x4149be..0x4149c8: push 0; push 4; ecx = esi; call [[esi]]; mov ebx, eax
              // 0x4149ca: add esp, 0x8 (pops sub_437280's two slots); 0x4149cd: jmp 0x414a13
            }
          } else {
            // 0x4149cf..0x4149d8: ecx = ebx; call [[ebx]+0x54]; test eax, eax; je 0x4149ee
            // 0x4149da..0x4149e3: ecx = ebx; call [[ebx]+0x78]; test eax, eax; je 0x4149ee
            if (ebx.isAlive() !== 0 && ebx.getOwner() !== 0) {
              var_4 = 1;                                  // 0x4149e5: mov dword [ebp-0x4], 0x1
              // 0x4149ec: jmp 0x414a13
            } else {
              ebx = esi.seek(5, 0);           // 0x4149ee..0x4149f8: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
              if (ebx === 0 && edi === 0) {               // 0x4149fa..0x414a00: test ebx, ebx; jne 0x414a13; test edi, edi; jne 0x414a13
                edi = 1;                                  // 0x414a02: mov edi, 0x1
                ebx = esi.seek(4, 0);         // 0x414a07..0x414a11: push 0; push 4; ecx = esi; call [[esi]]; mov ebx, eax
              }
            }
          }
          if (ebx === 0) break;                           // 0x414a13..0x414a15: test ebx, ebx; je 0x414920
          if (var_4 !== 0) break;                         // 0x414a1b..0x414a25: cmp [ebp-0x4], 0; je 0x414987; jmp 0x414920
        }
      }
      if (ebx === 0) {                                    // 0x414920..0x414922: test ebx, ebx; je 0x41493d
        return 0;                                         // 0x41493d..0x414943: eax = ebx = 0 (every path here last did mov ebx, eax)
      }
      this.selectOnly(ebx);                            // 0x414924..0x414928: push ebx; ecx = [ebp-0x10]; call sub_4146e0
      const r = ebx.getPosition();                    // 0x41492d..0x414931: ecx = ebx; call [[ebx]+0x60]
      return this.centerViewOnCell(r);                       // 0x414934..0x414938: push eax; ecx = [ebp-0x10]; call sub_409fe7
    }
}

const qwordView = new DataView(new ArrayBuffer(8));
function qwordSlots(x: any) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getInt32(0, true), qwordView.getInt32(4, true)];
}

// Port of sub_414be0 — PseudoC-result/sub_414be0.c; ghidra fcn.00414be0.c; disasm 0x414be0
// __thiscall (ecx = &this->+0x948, CObList[10]), plain ret (0x414bfe). Array destructor of the 10 unit-group lists.
/** Destroys the game screen's 10 unit-group CObList elements. */
export function destroyUnitGroupLists(groupLists: any) {
  const var_4 = groupLists;                                 // 0x414be4: mov [ebp-0x4], ecx
  // 0x414be7..0x414bf3: push 0x414c40 (CObList element dtor); push 0xa; push 0x14; push [ebp-0x4]; call sub_46b7c4
  crtVecDtor(var_4, 0x14, 0xa, 0x414c40);
  // 0x414bf8: add esp, 0x10
  return; // eax not set: original returns caller's stale eax (0x414bfb..0x414bfe; sub_46b7c4 returns "none")
}

// Port of sub_414c00 — PseudoC-result/sub_414c00.c; ghidra fcn.00414c00.c; disasm 0x414c00
// __thiscall (ecx = &this->+0x2f0 = elemPtr(this.field_0x20, 6, 0x78), §12g), plain ret (0x414c1e). Array destructor
// of the 12 small buttons (elements 6..17 of the 18-button array).
/** Destroys the 12 small HUD buttons (elements 6..17 of the button array). */
export function destroySmallHudButtons(buttons: any) {
  const var_4 = buttons;                                 // 0x414c04: mov [ebp-0x4], ecx
  // 0x414c07..0x414c13: push 0x414c70 (CHudButton element dtor); push 0xc; push 0x78; push [ebp-0x4]; call sub_46b7c4
  crtVecDtor(var_4, 0x78, 0xc, 0x414c70);
  // 0x414c18: add esp, 0x10
  return; // eax not set: original returns caller's stale eax (0x414c1b..0x414c1e; sub_46b7c4 returns "none")
}

// Port of sub_414c20 — PseudoC-result/sub_414c20.c; ghidra fcn.00414c20.c; disasm 0x414c20
// __thiscall (ecx = &this->+0x20, the 18-button array), plain ret (0x414c3e). Array destructor of the 6 large buttons
// (elements 0..5).
/** Destroys the 6 large HUD buttons (elements 0..5 of the button array). */
export function destroyLargeHudButtons(buttons: any) {
  const var_4 = buttons;                                 // 0x414c24: mov [ebp-0x4], ecx
  // 0x414c27..0x414c33: push 0x414c70 (CHudButton element dtor); push 0x6; push 0x78; push [ebp-0x4]; call sub_46b7c4
  crtVecDtor(var_4, 0x78, 6, 0x414c70);
  // 0x414c38: add esp, 0x10
  return; // eax not set: original returns caller's stale eax (0x414c3b..0x414c3e; sub_46b7c4 returns "none")
}
