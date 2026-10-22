// C4644a1 "CScenarioScreen" — no vtable, size 0xc8 (UIObjectsSmall.md §2; _layouts.json "C4644a1").
// Fields: +0x0 ptr surface (Pics\ScenDisp.bmp), +0x4 ptr surface (Pics\ScenDiBu.bmp), +0x8 ptr palette (no
// non-zero writer), +0xc int32 hovered button (-1 none), +0x10 int32 selected scenario index, +0x14 embedded
// CMapList, +0x24 int32 (0, never read), +0x28 embedded CTextWidget2 (vertical scroll bar).
// Mutable static table G.data_4e3a2c: ScenarioText[21] (stride 0x4c; _globals.md 0x4e3a2c; _layouts.json
// "ScenarioText"): +0x0 char* name, +0x4 char*[14] story lines, +0x3c char*[3] objective lines, +0x48 char*.
// Built once by the ctor (guard word G.data_49169c).
// Read-only image data (_globals.json "mutable": false):
//   0x491638 char*[21] episode file names ("episode\ep1.epi".."episode\ep21.epi");
//   0x491458 button table, 2 entries × 16 bytes {+0 left/src x, +4 top/src y, +8 right, +0xc bottom}
//            (entry 0 = 0x98,0x20b,0x160,0x235; entry 1 = 0x1f4,0x20b,0x2bc,0x235; 0x491464 = +0xc of entry 0);
//   0x491478..0x491484 rect {0x2d9,0x63,0x308,0x7c} (index-up area), 0x491488..0x491494 rect {0x2d9,0x1aa,0x308,0x1c3}
//            (index-down area) — values read from Capone.EXE;
//   0x4779ac char* -> 0x47799c "Capone.config".
// Strings (Capone.EXE): 0x49169e "SCENARIONAME", 0x4916ab "", 0x4916ac "STORYTEXT", 0x4916b6 "OBJECTIVETEXT",
//   0x4916c4 "Scenarion map list loading failed!", 0x4916e7 "Panic", 0x4916ed "Pics\ScenDisp.bmp",
//   0x4916ff "Pics\ScenDiBu.bmp", 0x491711 "Couldn't load surface".
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5, §12d). IDirectDrawSurface
// slots: 0x8 Release, 0x1c BltFast, 0x44 GetDC, 0x68 ReleaseDC, 0x6c Restore, 0x7c SetPalette; IDirectDrawPalette
// 0x8 Release, 0x10 GetEntries.
// Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (same IAT slots as C408ea0.js).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, elemPtr, lo16u, localRef, uge, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, crtOperatorNew, strcpy, strlen } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { copyTextLine } from "./free_464460.js";
import { readEpisodeMapName, readEpisodeSection } from "./free_4670a5.js";
// </imports>

// C4644a1 has no vtable; its member functions are methods of this class (create one with new C4644a1()).
export class C4644a1 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_41f180 — PseudoC-result/sub_41f180.c; ghidra fcn.0041f180.c; disasm 0x41f180
    // Getter of +0x10 (selected scenario index). __thiscall: ecx = this (spilled @0x41f184), plain `ret` (0x41f190).
    // The `push eax` @0x41f183 only reserves the local [ebp-0x4].
    /** Returns the selected scenario index (+0x10). */
    getSelectedScenario(): any {
      return this.selectedScenario;                            // 0x41f187..0x41f18a: eax = [ebp-0x4]; mov eax, [eax+0x10]
    }

    // Port of sub_4644a1 — PseudoC-result/sub_4644a1.c; ghidra fcn.004644a1.c; disasm 0x4644a1
    // ctor. __thiscall: ecx = this (spilled [ebp-0x1028] @0x4644b1), plain `ret` (0x464816). Returns this.
    // PseudoC renders `result = sub_46ca33(0x1028)`; sub_46ca33 is the stack probe (eax = frame size) and `this`
    // stays in ecx (UIObjectsSmall.md §2).
    // On the first construction (word G.data_49169c == 0) it fills the 21 ScenarioText records from the episode
    // files 0x491638[i] through sub_468006 (keys SCENARIONAME / STORYTEXT / OBJECTIVETEXT) and sub_468120.
    /** Constructor: builds map list and scroll bar, and loads scenario texts from episode files once. */
    initScenarioScreen(): any {
      crtChkstk();                                       // 0x4644a4..0x4644a9: mov eax, 0x1028; call sub_46ca33 (stack probe)
      this.mapList.initMapList();                    // 0x4644b7..0x4644c0: ecx = this+0x14; call sub_448336 (CMapList ctor)
      this.scrollBar.initTextWidget2();                    // 0x4644c5..0x4644ce: ecx = this+0x28; call sub_406996 (CTextWidget2 ctor)
      if (G.data_49169c === 0) {                          // 0x4644d3..0x4644db: cmp word [0x49169c], 0x0; jne 0x464743
        // [ebp-0x1024] char[0x1000] stack buffer (0x1024 - 0x24); raw byte buffer (§12b/§12c).
        // UNVERIFIED: stack-uninitialised in the original; every use below first writes byte 0 and lets the callee fill it.
        const buf = new Uint8Array(0x1000);
        // 0x4644e1: [ebp-0x18] = 0x4e3a74 (= &G.data_4e3a2c[0].field_0x48); kept here as the record index ebx / 0x4c.
        let var_14: any = 0x491638;                            // 0x4644e8: [ebp-0x14] = 0x491638 (image char*[21] file names)
        let ebx: any = 0;                                      // 0x4644ef: xor ebx, ebx (byte offset of the record, stride 0x4c)
        do {
          const rec = G.data_4e3a2c[(ebx / 0x4c) | 0];    // record at 0x4e3a2c + ebx; [ebp-0x18] = &rec.field_0x48
          buf[0] = 0;                                     // 0x4644f1: mov byte [ebp-0x1024], 0x0
          // 0x4644f8..0x464513: push 0x1000; push buf; push dword [[ebp-0x14]]; push 0x49169e ("SCENARIONAME");
          //                     call sub_468006; add esp, 0x10
          readEpisodeSection(0x49169e, ro_u32(var_14), buf, 0x1000);
          if (buf[0] !== 0) {                             // 0x464516..0x46451d: cmp byte [ebp-0x1024], 0x0; jne 0x464817
            // 0x464817..0x464823: push buf; call sub_469274 (strlen); add esp, 4; inc eax
            // 0x464827..0x464828: push eax; call sub_46a378 (operator new)
            const eax_16 = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1) @0x464828: raw buffer (§12c)
            rec.field_0x0 = eax_16;                       // 0x46482d..0x464830: ecx = [ebp-0x18]; mov [ecx-0x48], eax
            strcpy(eax_16, buf);                      // 0x464833..0x46483b: push buf; push eax; call sub_469210 (strcpy)
            // 0x464840..0x464843: add esp, 0xc; jmp 0x46452d
          } else {
            rec.field_0x0 = 0x4916ab;                     // 0x464523..0x464526: eax = [ebp-0x18]; mov dword [eax-0x48], 0x4916ab ("")
          }
          // 0x46452d: xor esi, esi (byte offset into rec.field_0x4)
          let esi: any = 0;
          do {
            // 0x46452f..0x464534: push 0x100; call sub_46a378 (operator new)
            const eax_3 = new Uint8Array(0x100);          // operator new(0x100) @0x464534: raw buffer (§12c)
            rec.field_0x4[esi >> 2] = eax_3;              // 0x464539..0x46453d: mov [ebx+esi+0x4e3a30], eax
            eax_3[0] = 0;                                 // 0x464543..0x464545: xor ecx, ecx; mov byte [eax], cl
            esi = (esi + 4) | 0;                          // 0x464547: add esi, 0x4
          } while (ult(esi, 0x38));                       // 0x46454d..0x464554: cmp esi, 0x38; jb 0x46452f (unsigned)
          buf[0] = 0;                                     // 0x464556: mov byte [ebp-0x1024], cl (0)
          // 0x46455c..0x464572: push 0x1000; push buf; push dword [[ebp-0x14]]; push 0x4916ac ("STORYTEXT"); call sub_468006
          readEpisodeSection(0x4916ac, ro_u32(var_14), buf, 0x1000);
          let edi: any = 0;                                    // 0x464577: xor edi, edi (offset into buf)
          // 0x464579..0x464588: esi = [ebp-0x18] - 0x44 (= &rec.field_0x4[0]); [ebp-0x20] = esi;
          //                     [ebp-0x10] = esi + 0x38 (= &rec.field_0x4[14], one past the end). Kept as indices.
          let esi_2: any = 0;                                  // index into rec.field_0x4
          const var_10 = 14;                              // [ebp-0x10] as an index (0x38 / 4)
          do {
            // 0x46458e..0x46459b: ecx = buf + edi; push ecx; push dword [esi]; call sub_464460; add edi, eax
            edi = (edi + copyTextLine(rec.field_0x4[esi_2], buf.subarray(edi))) | 0;
            // 0x4645a5..0x4645af: cmp byte [ebp+edi-0x1024], 0xa; jne 0x4645b0; inc edi
            // UNVERIFIED: if edi reaches 0x1000 the original reads past the end of the stack buffer here.
            if (buf[edi] === 0xa) {
              edi = (edi + 1) | 0;
            }
            esi_2 = esi_2 + 1;                            // 0x4645b0: add esi, 0x4
          } while (var_10 > esi_2);                       // 0x4645b3..0x4645b8: cmp [ebp-0x10], esi; ja 0x46458e (unsigned)
          // 0x4645ba..0x4645bd: edi = [ebp-0x18] - 0x44 (= &rec.field_0x4[0])
          esi = 0;                                        // 0x4645c0: xor esi, esi
          do {
            // 0x4645c2..0x4645cf: ecx = [ebx+esi+0x4e3a30]; cmp byte [ecx], 0x0; jne 0x4645eb
            if (cbyte(rec.field_0x4[esi >> 2], 0) === 0) {
              // 0x4645d1..0x4645da: ecx = esi + edi; push dword [ecx]; [ebp-0xc] = ecx; call sub_46af0c (operator delete)
              crtOperatorDelete(rec.field_0x4[esi >> 2]);
              rec.field_0x4[esi >> 2] = 0;                // 0x4645df..0x4645e2: ecx = [ebp-0xc]; mov dword [ecx], 0x0
            }
            esi = (esi + 4) | 0;                          // 0x4645eb: add esi, 0x4
          } while (ult(esi, 0x38));                       // 0x4645ee..0x4645f1: cmp esi, 0x38; jb 0x4645c2 (unsigned)
          esi = 0;                                        // 0x4645f3: xor esi, esi (byte offset into rec.field_0x3c)
          do {
            // 0x4645f5..0x4645fa: push 0x100; call sub_46a378 (operator new)
            const eax_5 = new Uint8Array(0x100);          // operator new(0x100) @0x4645fa: raw buffer (§12c)
            rec.field_0x3c[esi >> 2] = eax_5;             // 0x4645ff..0x464603: mov [ebx+esi+0x4e3a68], eax
            eax_5[0] = 0;                                 // 0x464609..0x46460b: xor ecx, ecx; mov byte [eax], cl
            esi = (esi + 4) | 0;                          // 0x46460d: add esi, 0x4
          } while (ult(esi, 0xc));                        // 0x464613..0x464616: cmp esi, 0xc; jb 0x4645f5 (unsigned)
          buf[0] = 0;                                     // 0x464618: mov byte [ebp-0x1024], cl (0)
          // 0x46461e..0x464634: push 0x1000; push buf; push dword [[ebp-0x14]]; push 0x4916b6 ("OBJECTIVETEXT"); call sub_468006
          readEpisodeSection(0x4916b6, ro_u32(var_14), buf, 0x1000);
          // 0x464639..0x46464b: push buf; edx = [ebp-0x18]; push dword [edx-0xc] (rec.field_0x3c[0]); call sub_464460;
          //                     mov edi, eax; add esp, 0x18 (pops the sub_468006 and sub_464460 slots)
          edi = copyTextLine(rec.field_0x3c[0], buf);
          // 0x464650..0x46465a: cmp byte [ebp+edi-0x1024], 0xa; jne 0x46465b; inc edi
          if (buf[edi] === 0xa) {
            edi = (edi + 1) | 0;
          }
          // 0x46465b..0x46466c: ecx = buf + edi; push ecx; push dword [[ebp-0x18]-0x8] (rec.field_0x3c[1]); call sub_464460
          edi = (edi + copyTextLine(rec.field_0x3c[1], buf.subarray(edi))) | 0;   // 0x464671: add edi, eax
          // 0x464676..0x464680: cmp byte [ebp+edi-0x1024], 0xa; jne 0x464681; inc edi
          if (buf[edi] === 0xa) {
            edi = (edi + 1) | 0;
          }
          // 0x464681..0x46468f: lea ecx, [ebp+edi-0x1024]; push ecx; push dword [[ebp-0x18]-0x4] (rec.field_0x3c[2]);
          //                     call sub_464460 (result unused)
          copyTextLine(rec.field_0x3c[2], buf.subarray(edi));
          // 0x464694..0x46469a: [ebp-0x1c] = [ebp-0x18] - 0xc (= &rec.field_0x3c[0])
          esi = 0;                                        // 0x46469d: xor esi, esi
          do {
            // 0x4646a2..0x4646af: ecx = [ebx+esi+0x4e3a68]; cmp byte [ecx], 0x0; jne 0x4646cc
            if (cbyte(rec.field_0x3c[esi >> 2], 0) === 0) {
              // 0x4646b1..0x4646bb: ecx = esi + [ebp-0x1c]; push dword [ecx]; [ebp-0x8] = ecx; call sub_46af0c (operator delete)
              crtOperatorDelete(rec.field_0x3c[esi >> 2]);
              rec.field_0x3c[esi >> 2] = 0;               // 0x4646c0..0x4646c3: ecx = [ebp-0x8]; mov dword [ecx], 0x0
            }
            esi = (esi + 4) | 0;                          // 0x4646cc..0x4646d1: mov ecx, 0x4; add esi, ecx
          } while (ult(esi, 0xc));                        // 0x4646d3..0x4646d6: cmp esi, 0xc; jb 0x4646a2 (unsigned)
          buf[0] = 0;                                     // 0x4646d8: mov byte [ebp-0x1024], 0x0
          // 0x4646df..0x4646f0: push 0x1000; push buf; push dword [[ebp-0x14]]; call sub_468120
          // (3 slots, cleaned by the add esp, 0x18 @0x46472b; _abi.json sub_468120 params s0..s2)
          readEpisodeMapName(ro_u32(var_14), buf, 0x1000);
          // 0x4646f5..0x464704: push buf; call sub_469274 (strlen); add esp, 4; inc eax
          // 0x464705..0x464706: push eax; call sub_46a378 (operator new)
          const eax_10 = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1) @0x464706: raw buffer (§12c)
          rec.field_0x48 = eax_10;                        // 0x46470b..0x46470e: ecx = [ebp-0x18]; mov [ecx], eax
          strcpy(eax_10, buf);                        // 0x464710..0x464718: push buf; push eax; call sub_469210 (strcpy)
          // 0x46471d..0x464722: add dword [ebp-0x18], 0x4c (next record; implicit in rec = table[ebx / 0x4c])
          var_14 = (var_14 + 4) | 0;                      // 0x464725: add dword [ebp-0x14], 0x4
          ebx = (ebx + 0x4c) | 0;                         // 0x464729: add ebx, eax (0x4c)
        } while (ult(ebx, 0x63c));                        // 0x46472e..0x464734: cmp ebx, 0x63c; jb 0x4644f1 (unsigned)
        G.data_49169c = 1;                                // 0x46473a: mov word [0x49169c], 0x1
      }
      // 0x464743..0x464745: xor eax, eax; ecx = [ebp-0x1028]
      this.backgroundSurface = 0;                             // 0x46474b: mov [ecx], eax
      this.buttonSurface = 0;                             // 0x46474d: mov [ecx+0x4], eax
      this.palette = 0;                             // 0x464750: mov [ecx+0x8], eax
      this.hoveredButton = -1;                            // 0x464753: mov dword [ecx+0xc], 0xffffffff
      this.unknown24 = 0;                            // 0x46475a: mov [ecx+0x24], eax
      // 0x46475d..0x46476a: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414eb0
      const eax_1 = G.data_477994.getConfig().getCurrentEpisode();
      this.selectedScenario = eax_1 | 0;                    // 0x46476f..0x464775: ecx = [ebp-0x1028]; mov [ecx+0x10], eax
      const var_4 = this.scrollBar;                  // 0x46477a..0x46477d: ecx += 0x28; mov [ebp-0x4], ecx
      var_4.setMaxValue(0);                               // 0x464778..0x464780: push 0x0; call sub_418f40 (max)
      var_4.setValue(0);                               // 0x464785..0x46478a: push 0x0; ecx = [ebp-0x4]; call sub_418f60 (value)
      var_4.setStep(7);                               // 0x46478f..0x464794: push 0x7; call sub_418f80 (step)
      var_4.setVertical(1);                               // 0x464799..0x46479e: push 0x1; call sub_418fa0 (orientation)
      // 0x4647a3..0x4647bc: push 0x1; push 0x19c; push 0x2d1; push 0xd3; push 0x2bd; call sub_406d24
      var_4.setBarRect(0x2bd, 0xd3, 0x2d1, 0x19c, 1);
      // 0x4647c1..0x4647d2: push 0xe6; push 0x74; push 0xd2; push 0x60; call sub_406db0
      var_4.setThumbSrcRect(0x60, 0xd2, 0x74, 0xe6);
      // 0x4647d7..0x4647ea: push 0x14; push 0xe6; push 0x4c; push 0xd2; push 0x38; call sub_406e32
      var_4.setDecButtonSrcRects(0x38, 0xd2, 0x4c, 0xe6, 0x14);
      // 0x4647ef..0x464805: push 0x14; push 0xe6; push 0x88; push 0xd2; push 0x74; call sub_406ed0
      var_4.setIncButtonSrcRects(0x74, 0xd2, 0x88, 0xe6, 0x14);
      return this;                                    // 0x46480a: mov eax, [ebp-0x1028]
    }

    // Port of sub_464848 — PseudoC-result/sub_464848.c; ghidra fcn.00464848.c; disasm 0x464848
    // Cleanup. __thiscall: ecx = this (mov ebx, ecx @0x46484d), plain `ret` (0x4648c4).
    // Clears the APP focus pointer (sub_4072c0(APP, 0)), releases both surfaces and the palette (detaching it from the
    // primary surface first), then destroys the embedded scroll bar and map list.
    /** Releases surfaces and palette, then destroys the scroll bar and map list. */
    destroyScenarioScreen(): any {
      // 0x46484f..0x46485a: ecx = [0x477994]; call sub_407800; mov esi, eax (primary surface)
      const esi = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);                       // 0x46485c..0x464864: push 0x0; ecx = [0x477994]; call sub_4072c0
      let ecx: any = this.backgroundSurface;                            // 0x464869: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x46486b..0x46486d: test ecx, ecx; je 0x46487b
        ecx.release();                             // 0x46486f..0x464872: push ecx; call [[ecx]+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x464875: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x46487b: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x46487e..0x464880: test ecx, ecx; je 0x46488f
        ecx.release();                             // 0x464882..0x464885: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x464888: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x46488f..0x464893: cmp dword [ebx+0x8], 0x0; je 0x4648b1
        if (esi !== 0) {                                  // 0x464895..0x464897: test esi, esi; je 0x4648a1
          esi.setPalette(0);                       // 0x464899..0x46489e: push 0x0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x4648a1: mov eax, [ebx+0x8]
        eax.release();                             // 0x4648a4..0x4648a7: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x4648aa: mov dword [ebx+0x8], 0x0
      }
      this.scrollBar.destructSlider();                         // 0x4648b1..0x4648b4: lea ecx, [ebx+0x28]; call sub_406a34 (CTextWidget2 dtor)
      this.mapList.clearMaps();                         // 0x4648b9..0x4648bc: lea ecx, [ebx+0x14]; call sub_448350 (CMapList dtor)
      return; // eax not set: original returns caller's stale eax (sub_448350 is `returns: none` in _abi.json)
    }

    // Port of sub_4648c5 — PseudoC-result/sub_4648c5.c; ghidra fcn.004648c5.c; disasm 0x4648c5
    // Init. __thiscall: ecx = this (mov ebx, ecx @0x4648c9), one stack slot s0 (ret 4 @0x4648f8/0x464915), never read.
    // Fills the map list from Maps\*.map, hands the buttons surface to the scroll bar and loads the surfaces.
    // Returns 1 on success, 0 on failure.
    /** Fills the map list, attaches the button surface to the scroll bar, loads bitmaps; returns 1/0. */
    openScenarioScreen(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x4648cb..0x4648d1: ecx = [0x477994]; call sub_407800 (result unused)
      let eax: any = this.mapList.scanMapFiles();               // 0x4648d6..0x4648d9: lea ecx, [ebx+0x14]; call sub_4483d4
      if (eax === 0) {                                    // 0x4648de..0x4648e0: test eax, eax; jne 0x4648fb
        // 0x4648e2..0x4648f1: push 0x1e0; push 0x4916c4 ("Scenarion map list loading failed!"); call sub_437280; add esp, 8
        appendErrorLog(0x4916c4, 0x1e0);
        return 0;                                         // 0x4648f4: xor eax, eax
      }
      this.scrollBar.setSourceSurface(this.buttonSurface);          // 0x4648fb..0x464901: push [ebx+0x4]; lea ecx, [ebx+0x28]; call sub_406f74
      eax = this.loadScenarioSurfaces();                              // 0x464906..0x464908: ecx = ebx; call sub_464996
      // 0x46490d..0x464912: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_464918 — PseudoC-result/sub_464918.c; ghidra fcn.00464918.c; disasm 0x464918
    // __thiscall: ecx = this (spilled [ebp-0x8] @0x464920), one stack slot s0 = selector (ret 4).
    // Walks the map list from the first item until sub_426910(item) != 0. Returns "Panic" (0x4916e7) when no such
    // item exists, else sub_426930(item) when s0 != 0, or sub_426950(item) (the item's name buffer) when s0 == 0.
    /** Returns the selected map's display text or name, or "Panic" if nothing is selected. */
    getSelectedMapText(wantDisplayText: any): any {
      const var_4 = this.mapList;                     // 0x464925..0x46492b: ecx = this+0x14; mov [ebp-0x4], ecx
      let ebx: any = var_4.iterateMaps(1);                     // 0x464923..0x464933: push 0x1; call sub_448393 (first); mov ebx, eax
      if (ebx !== 0) {                                    // 0x464935..0x464937: test ebx, ebx; je 0x464961
        if (ebx.isSelected() === 0) {                      // 0x464939..0x464942: ecx = ebx; call sub_426910; test eax, eax; jne 0x464961
          const esi = var_4;                              // 0x464944: mov esi, [ebp-0x4]
          for (;;) {
            ebx = esi.iterateMaps(0);                     // 0x464947..0x464950: push 0x0; ecx = esi; call sub_448393 (next); mov ebx, eax
            if (ebx === 0) break;                         // 0x464952..0x464954: test ebx, ebx; je 0x464961
            // 0x464956..0x46495f: ecx = ebx; call sub_426910; test eax, eax; je 0x464947
            if (ebx.isSelected() !== 0) break;
          }
        }
      }
      if (ebx === 0) {                                    // 0x464961..0x464963: test ebx, ebx; jne 0x464972
        return 0x4916e7;                                  // 0x464965: mov eax, 0x4916e7 ("Panic")
      }
      if (wantDisplayText !== 0) {                                     // 0x464972..0x464976: cmp dword [ebp+0x8], 0x0; je 0x464987
        return ebx.getDisplayText();                           // 0x464978..0x46497a: ecx = ebx; call sub_426930
      }
      return ebx.getMapName();                             // 0x464987..0x464989: ecx = ebx; call sub_426950
    }

    // Port of sub_464996 — PseudoC-result/sub_464996.c; ghidra fcn.00464996.c; disasm 0x464996
    // Load surfaces. __thiscall: ecx = this (mov ebx, ecx @0x46499e), plain `ret` (0x464a0d/0x464ab3/0x464ada).
    // If a palette is held (+0x8), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\ScenDisp.bmp into +0x0 and
    // Pics\ScenDiBu.bmp into +0x4 and sets the buttons' colour key with COLORREF -1. Returns 1, or 0 on failure.
    /** Applies the palette and loads ScenDisp/ScenDiBu bitmaps into surfaces; returns 1 or 0. */
    loadScenarioSurfaces(): any {
      const var_1c = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      var_1c.initDib();                                 // 0x4649a0..0x4649a3: lea ecx, [ebp-0x1c]; call sub_407d50 (CDib ctor)
      const var_14 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      var_14.initDib();                                 // 0x4649a8..0x4649ab: lea ecx, [ebp-0x14]; call sub_407d50 (CDib ctor)
      const var_c = G.data_477994.getPrimarySurface();            // 0x4649b0..0x4649bb: ecx = [0x477994]; call sub_407800; mov [ebp-0xc], eax
      const var_4 = G.data_477994.getDirectDraw();            // 0x4649be..0x4649c9: ecx = [0x477994]; call sub_407820; mov [ebp-0x4], eax
      const eax = this.palette;                          // 0x4649cc: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x4649cf..0x4649d1: test eax, eax; je 0x464a59
        var_c.setPalette(eax);                   // 0x4649d7..0x4649e0: push eax; push [ebp-0xc]; call [[ecx]+0x7c] (SetPalette)
        // 0x4649e3..0x4649f0: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax
        // Heap LOGPALETTE (§12d): W32_LOGPALETTE (palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4).
        // The 4 bytes 0x404..0x407 of the 0x408-byte block have no SDK field and are never accessed here.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x4649f2..0x4649f4: test esi, esi; jne 0x464a0e
          var_14.destructDib();                             // 0x4649f6..0x4649f9: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x4649fe..0x464a01: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x464a06: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x464a0e: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x464a13: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x464a26: mov ecx, [ebx+0x8]
        // 0x464a19..0x464a2c: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // lpEntries = &esi->palPalEntry[0] (§12b: element 0 of the PALETTEENTRY array at +0x4).
        ecx_9.getEntries(0, 0, 0x100, elemPtr(esi.field_0x4, 0, 4));
        const var_8 = CreatePalette(esi);                 // 0x464a2f..0x464a36: push esi; call [0x401f50] CreatePalette; mov [ebp-0x8], eax
        crtOperatorDelete(esi);                                  // 0x464a39..0x464a3a: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_8, 0x24a374f);         // 0x464a3f..0x464a47: push 0x24a374f; push [ebp-0x8]; call [0x401f54] (result unused)
        DeleteObject(var_8);                              // 0x464a4d..0x464a50: push [ebp-0x8]; call [0x401f5c] DeleteObject
        // 0x464a56: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x464a59..0x464a6a: push 0; push 0; push 0x4916ed ("Pics\ScenDisp.bmp"); push [ebp-0x4]; call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (sub_407830 reads only the first two); all pushed values are passed (§7a, _abi.json).
      let eax_6: any = ddLoadBitmap(var_4, 0x4916ed, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x464a6d: mov [ebx], eax
      if (eax_6 !== 0) {                                  // 0x464a6f..0x464a71: test eax, eax; je 0x464ab4
        // 0x464a73..0x464a84: push 0; push 0; push 0x4916ff ("Pics\ScenDiBu.bmp"); push [ebp-0x4]; call sub_407830; add esp, 0x10
        eax_6 = ddLoadBitmap(var_4, 0x4916ff, 0, 0);
        this.buttonSurface = eax_6;                            // 0x464a87: mov [ebx+0x4], eax
        if (eax_6 !== 0) {                                // 0x464a8a..0x464a8c: test eax, eax; je 0x464ab4
          ddSetColorKey(eax_6, -1);                          // 0x464a8e..0x464a91: push -0x1; push eax; call sub_407ce7
          var_14.destructDib();                             // 0x464a96..0x464a99: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x464a9e..0x464aa1: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          // 0x464aa6: add esp, 0x8 (pops the sub_407ce7 arguments)
          return 1;                                       // 0x464aa9: mov eax, 0x1
        }
      }
      // 0x464ab4..0x464abb: push 0; push 0x491711 ("Couldn't load surface"); call sub_437280
      appendErrorLog(0x491711, 0);
      var_14.destructDib();                                 // 0x464ac0..0x464ac3: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
      var_1c.destructDib();                                 // 0x464ac8..0x464acb: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
      // 0x464ad0: add esp, 0x8
      return 0;                                           // 0x464ad3: xor eax, eax
    }

    // Port of sub_464ae0 — PseudoC-result/sub_464ae0.c; ghidra fcn.00464ae0.c; disasm 0x464ae0
    // Draw. __thiscall: ecx = this (spilled [ebp-0x28] @0x464ae9), plain `ret` (0x464e34).
    // Sets the scroll bar's range from the map count (max = count - 13 when count > 13, clamping the value), runs the
    // scroll bar's auto-repeat, blits ScenDisp.bmp, the static button strip and the hovered button from ScenDiBu.bmp,
    // a column of 7-pixel steps for the selected index, then draws the selected ScenarioText record's name, story
    // and objective lines, and finally its +0x48 text, each inside its own GetDC/ReleaseDC pair.
    /** Draws the scenario screen: background, buttons, scroll bar and selected scenario's texts. */
    drawScenarioScreen(): any {
      // 0x464aec..0x464af7: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x14], eax (back-buffer surface)
      const var_14 = G.data_477994.getBackBuffer();
      const var_c = this.mapList;                    // 0x464afa..0x464b00: ecx = this+0x14; mov [ebp-0xc], ecx
      if ((var_c.getMapCount() | 0) > 0xd) {                // 0x464b03..0x464b0b: call sub_4269b0; cmp eax, 0xd; jle 0x464b3e (signed)
        const ebx = (var_c.getMapCount() - 0xd) | 0;        // 0x464b0d..0x464b15: ecx = [ebp-0xc]; call sub_4269b0; lea ebx, [eax-0xd]
        const var_8 = this.scrollBar;                  // 0x464b19..0x464b1f: ecx = this+0x28; mov [ebp-0x8], ecx
        var_8.setMaxValue(ebx);                           // 0x464b18..0x464b22: push ebx; call sub_418f40 (max)
        // 0x464b27..0x464b31: ecx = [ebp-0x8]; call sub_419060; cmp eax, ebx; jle 0x464b58 (signed)
        if ((var_8.getValue() | 0) > ebx) {
          var_8.setValue(ebx);                         // 0x464b33..0x464b37: push ebx; ecx = [ebp-0x8]; call sub_418f60 (value)
        }
        // 0x464b3c: jmp 0x464b58
      } else {
        const var_4 = this.scrollBar;                  // 0x464b40..0x464b46: ecx = this+0x28; mov [ebp-0x4], ecx
        var_4.setValue(0);                             // 0x464b3e..0x464b49: push 0x0; call sub_418f60 (value)
        var_4.setMaxValue(0);                             // 0x464b4e..0x464b53: push 0x0; ecx = [ebp-0x4]; call sub_418f40 (max)
      }
      this.scrollBar.autoRepeatPressedButton();                      // 0x464b58..0x464b5e: ecx = this+0x28; call sub_407228
      // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
      const var_24 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      let eax: any = 0;                                        // 0x464b63: xor eax, eax
      var_24.field_0x0 = 0;                               // 0x464b65: mov [ebp-0x24], eax
      var_24.field_0x4 = 0;                               // 0x464b68: mov [ebp-0x20], eax
      var_24.field_0x8 = 0x320;                           // 0x464b6b: mov dword [ebp-0x1c], 0x320
      var_24.field_0xc = 0x258;                           // 0x464b72: mov dword [ebp-0x18], 0x258
      if (var_14 === 0) {                                 // 0x464b79..0x464b7c: cmp [ebp-0x14], eax(0); je 0x464e2e
        return eax;                                       // 0x464e2e: eax = 0
      }
      eax = this;                                       // 0x464b82: mov eax, [ebp-0x28]
      if (eax.backgroundSurface === 0) {                          // 0x464b85..0x464b88: cmp dword [eax], 0x0; je 0x464e2e
        return eax;                                       // 0x464e2e: eax = this
      }
      if (eax.buttonSurface === 0) {                          // 0x464b8e..0x464b92: cmp dword [eax+0x4], 0x0; je 0x464e2e
        return eax;                                       // 0x464e2e: eax = this
      }
      let ebx: any;
      for (;;) {
        // 0x464b98..0x464baf: push 0; push &rect; push dword [this]; push 0; push 0; push [ebp-0x14];
        //                     call [[ebp-0x14]+0x1c] (BltFast)
        ebx = var_14.bltFast(0, 0, this.backgroundSurface, var_24, 0);   // 0x464bb2: mov ebx, eax
        if (ebx === 0) break;                             // 0x464bb4..0x464bb6: test ebx, ebx; je 0x464bd3
        // 0x464bb8..0x464bbe: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x464e35
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x464bc4..0x464bc9: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x464bcb..0x464bcd: test ebx, ebx; je 0x464e35 (else fall to 0x464bd3)
        }
        // 0x464e35..0x464e41: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x464b98; jmp 0x464bd3
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x464bd3
      var_24.field_0x0 = 0;                               // 0x464bd3..0x464bd5: xor eax, eax; mov [ebp-0x24], eax
      var_24.field_0x4 = 0xa8;                            // 0x464bd8: mov dword [ebp-0x20], 0xa8
      var_24.field_0x8 = 0xc8;                            // 0x464bdf..0x464be4: mov ecx, 0xc8; mov [ebp-0x1c], ecx
      var_24.field_0xc = 0xd2;                            // 0x464be7: mov dword [ebp-0x18], 0xd2
      ebx = this;                                       // 0x464bf4: mov ebx, [ebp-0x28]
      // 0x464bee..0x464c0e: push 0x11; push &rect; push dword [ebx+0x4]; push dword [0x49145c]; push dword [0x491458];
      //                     push [ebp-0x14]; esi = [ebp-0x14]; edi = [esi]; call [edi+0x1c] (BltFast; result unused)
      const esi = var_14;
      esi.bltFast(ro_i32(0x491458), ro_i32(0x49145c), ebx.buttonSurface, var_24, 0x11);
      eax = ebx.hoveredButton;                                // 0x464c11: mov eax, [ebx+0xc]
      if (eax === 0) {                                    // 0x464c14..0x464c16: test eax, eax; je 0x464c1f
        var_24.field_0x0 = 0;                             // 0x464c1f..0x464c21: xor eax, eax; mov [ebp-0x24], eax
        var_24.field_0x4 = 0;                             // 0x464c24: mov [ebp-0x20], eax
        var_24.field_0x8 = 0xc8;                          // 0x464c27: mov dword [ebp-0x1c], 0xc8
        var_24.field_0xc = 0x2a;                          // 0x464c2e: mov dword [ebp-0x18], 0x2a
        // 0x464c35..0x464c5b: push 0x11; push &rect; eax = [ebp-0x28]; push dword [eax+0x4]; eax = [eax+0xc]; shl eax, 4;
        //                     push dword [eax+0x49145c]; push dword [eax+0x491458]; push [ebp-0x14]; call [[ebp-0x14]+0x1c]
        const off_c = this.hoveredButton << 4;
        var_14.bltFast(ro_i32(0x491458 + off_c), ro_i32(0x49145c + off_c), this.buttonSurface, var_24, 0x11);
        // 0x464c5e: jmp 0x464c9d
      } else if (eax === 1) {                             // 0x464c18..0x464c1b: cmp eax, 0x1; je 0x464c60 (else jmp 0x464c9d)
        var_24.field_0x0 = 0;                             // 0x464c60: mov dword [ebp-0x24], 0x0
        var_24.field_0x4 = 0x54;                          // 0x464c67: mov dword [ebp-0x20], 0x54
        var_24.field_0x8 = 0xc8;                          // 0x464c6e: mov dword [ebp-0x1c], 0xc8
        var_24.field_0xc = 0x7e;                          // 0x464c75: mov dword [ebp-0x18], 0x7e
        // 0x464c7c..0x464c9a: push 0x11; push &rect; push dword [ebx+0x4]; eax = [ebx+0xc]; shl eax, 4;
        //                     push dword [eax+0x49145c]; push dword [eax+0x491458]; push esi; call [[esi]+0x1c] (BltFast)
        const off_c = ebx.field_0xc << 4;
        esi.bltFast(ro_i32(0x491458 + off_c), ro_i32(0x49145c + off_c), ebx.field_0x4, var_24, 0x11);
      }
      // 0x464c9d
      var_24.field_0x0 = 0x2de;                           // 0x464c9d: mov dword [ebp-0x24], 0x2de
      var_24.field_0x4 = 0x19c;                           // 0x464ca4: mov dword [ebp-0x20], 0x19c
      var_24.field_0x8 = 0x303;                           // 0x464cab: mov dword [ebp-0x1c], 0x303
      var_24.field_0xc = 0x1a3;                           // 0x464cb2: mov dword [ebp-0x18], 0x1a3
      eax = this;                                       // 0x464cb9: mov eax, [ebp-0x28]
      if ((eax.selectedScenario | 0) > 0) {                     // 0x464cbc..0x464cc1: xor ecx, ecx; cmp [eax+0x10], ecx; jle 0x464cfd (signed)
        // 0x464cc3..0x464cc5: esi = this+0x10 (re-read per pass as [esi])
        let ebx_1: any = 0;                                    // 0x464cc8: mov ebx, ecx (0)
        let ecx: any;
        do {
          // 0x464cca..0x464cea: push 0x10; push &rect; push dword [this]; ecx = 0x195 - ebx; push ecx; push 0x2de;
          //                     push [ebp-0x14]; call [[ebp-0x14]+0x1c] (BltFast; result unused)
          var_14.bltFast(0x2de, (0x195 - ebx_1) | 0, this.backgroundSurface, var_24, 0x10);
          ebx_1 = (ebx_1 + 7) | 0;                        // 0x464ced..0x464cf2: mov ecx, 0x7; add ebx, ecx
          ecx = Math.imul(eax.selectedScenario, 7);             // 0x464cf4..0x464cf6: ecx = [esi]; imul ecx, ecx, 0x7
        } while (ecx > ebx_1);                            // 0x464cf9..0x464cfb: cmp ecx, ebx; jg 0x464cca (signed)
      }
      // 0x464cfd
      // [ebp-0x10] HDC: stack garbage until GetDC fills it; read only on the eax == 0 (DD_OK) paths after the GetDC calls
      // at 0x464d09 / 0x464de9, where IDirectDrawSurface::GetDC has stored the HDC, so the initial value is never observed.
      const var_10 = localRef(0);
      // 0x464cfd..0x464d09: lea eax, [ebp-0x10]; push eax; push [ebp-0x14]; call [[ebp-0x14]+0x44] (GetDC)
      eax = var_14.getDC(var_10);
      if (eax === 0) {                                    // 0x464d0c..0x464d0e: test eax, eax; jne 0x464ddd
        // 0x464d14..0x464d3c: push 0x2; push 0x68; push 0x2bc; push 0x46; push 0x19a; edx = [this+0x10] * 0x4c;
        //                     push dword [edx+0x4e3a2c] (record name); push [ebp-0x10]; ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(var_10.get(), G.data_4e3a2c[this.selectedScenario].field_0x0, 0x19a, 0x46, 0x2bc, 0x68, 2);
        // 0x464d41..0x464d44: esi = this+0x10 (re-read per pass as [esi])
        let ebx_2: any = 0;                                    // 0x464d47: xor ebx, ebx (byte offset into the record's +0x4 array)
        let edi: any = 0x6d;                                   // 0x464d49: mov edi, 0x6d (y)
        do {
          // 0x464d4e..0x464d55: ecx = [esi] * 0x4c + ebx; mov ecx, [ecx+0x4e3a30]
          const ecx_1 = G.data_4e3a2c[this.selectedScenario].field_0x4[ebx_2 >> 2];
          if (ecx_1 !== 0) {                              // 0x464d5b..0x464d5d: test ecx, ecx; je 0x464d7d
            // 0x464d5f..0x464d78: push 0; push 3; push 0x20d; push edi; push 0xb7; push ecx; push [ebp-0x10];
            //                     ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_10.get(), ecx_1, 0xb7, edi, 0x20d, 3, 0);
          }
          ebx_2 = (ebx_2 + 4) | 0;                        // 0x464d7d: add ebx, 0x4
          edi = (edi + 0xf) | 0;                          // 0x464d80: add edi, 0xf
        } while (ult(ebx_2, 0x38));                       // 0x464d83..0x464d86: cmp ebx, 0x38; jb 0x464d4e (unsigned)
        // 0x464d88..0x464d8b: esi = this+0x10
        ebx_2 = 0;                                        // 0x464d8e: xor ebx, ebx (byte offset into the record's +0x3c array)
        edi = 0x165;                                      // 0x464d90: mov edi, 0x165 (y)
        do {
          // 0x464d95..0x464d9c: ecx = [esi] * 0x4c + ebx; mov ecx, [ecx+0x4e3a68]
          const ecx_2 = G.data_4e3a2c[this.selectedScenario].field_0x3c[ebx_2 >> 2];
          if (ecx_2 !== 0) {                              // 0x464da2..0x464da4: test ecx, ecx; je 0x464dc4
            // 0x464da6..0x464dbf: push 0; push 3; push 0x20d; push edi; push 0xb7; push ecx; push [ebp-0x10];
            //                     ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(var_10.get(), ecx_2, 0xb7, edi, 0x20d, 3, 0);
          }
          ebx_2 = (ebx_2 + 4) | 0;                        // 0x464dc4: add ebx, 0x4
          edi = (edi + 0xf) | 0;                          // 0x464dc7: add edi, 0xf
        } while (ult(ebx_2, 0xc));                        // 0x464dca..0x464dcd: cmp ebx, 0xc; jb 0x464d95 (unsigned)
        // 0x464dcf..0x464dda: push [ebp-0x10]; push [ebp-0x14]; call [[ebp-0x14]+0x68] (ReleaseDC; result unused)
        var_14.releaseDC(var_10.get());
      }
      // 0x464ddd..0x464de9: lea eax, [ebp-0x10]; push eax; push [ebp-0x14]; call [[ebp-0x14]+0x44] (GetDC)
      eax = var_14.getDC(var_10);
      if (eax !== 0) {                                    // 0x464dec..0x464dee: test eax, eax; jne 0x464e2e
        return eax;                                       // 0x464e2e: eax = GetDC result
      }
      // 0x464df0..0x464e1b: push 0; push 2; push 0x20d; push 0x1a5; push 0xb3; eax = [this+0x10] * 0x4c;
      //                     push dword [eax+0x4e3a74] (record +0x48); push [ebp-0x10]; ecx = [0x477994]; call sub_41a648
      drawShadowedTextAligned(var_10.get(), G.data_4e3a2c[this.selectedScenario].field_0x48, 0xb3, 0x1a5, 0x20d, 2, 0);
      // 0x464e20..0x464e2b: push [ebp-0x10]; push [ebp-0x14]; call [[ebp-0x14]+0x68] (ReleaseDC)
      return var_14.releaseDC(var_10.get());   // 0x464e2e: eax = ReleaseDC result
    }

    // Port of sub_464e46 — PseudoC-result/sub_464e46.c; ghidra fcn.00464e46.c; disasm 0x464e46
    // Click. __thiscall: ecx = this (spilled [ebp-0x24] @0x464e4f), two stack slots s0 = x, s1 = y (each read as a word,
    // zero-extended with movzx where compared; compares against the int32 tables are signed; ret 8).
    // Up area (0x491478 rect): increments +0x10 while it is < 0x14 and below sub_43dd90(config). Down area (0x491488
    // rect): decrements +0x10 while > 0. Button areas (0x491458 table, 2 entries): blits the pressed button; button 0
    // also stores +0x10 into the config (sub_406010) and writes "Capone.config" (sub_405d95). Then sleeps 250 ms and
    // returns button index + 1. Otherwise returns 0.
    /** Handles a click: steps scenario index up/down or presses a button; returns button index + 1. */
    handleClick(x: any, y: any): any {
      const si = lo16u(x);                               // 0x464e52: mov si, word [ebp+0x8]
      const dx = lo16u(y);                               // 0x464e56: mov dx, word [ebp+0xc] (edx is not touched by sub_407800)
      // 0x464e5a..0x464e65: ecx = [0x477994]; call sub_407800; mov [ebp-0x10], eax (primary surface)
      const var_10 = G.data_477994.getPrimarySurface();
      let eax: any = si;                                       // 0x464e68: movzx eax, si
      // 0x464e6b..0x464e8c: x in [ [0x491478], [0x491480] ] and y in [ [0x49147c], [0x491484] ] (jl/jg, signed)
      if (!(eax < ro_i32(0x491478)) && !(eax > ro_i32(0x491480))) {
        eax = dx;                                         // 0x464e7b: movzx eax, dx
        if (!(eax < ro_i32(0x49147c)) && !(eax > ro_i32(0x491484))) {
          // 0x464e8e..0x464e97: eax = this+0x10; cmp dword [eax], 0x14; [ebp-0x4] = eax; jge 0x464eb5 (signed)
          if ((this.selectedScenario | 0) < 0x14) {
            // 0x464e9c..0x464eae: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_43dd90
            eax = G.data_477994.getConfig().getHighestEpisode();
            // 0x464eae..0x464eb3: ecx = [ebp-0x4]; cmp eax, [ecx]; jg 0x464ec0 (signed)
            if ((eax | 0) > (this.selectedScenario | 0)) {
              this.selectedScenario = (this.selectedScenario + 1) | 0;   // 0x464ec0..0x464ec3: eax = [ebp-0x4]; inc dword [eax]
              G.data_477994.playSound(0, 0);            // 0x464ec5..0x464ecf: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
              // 0x464ed4: jmp 0x464eb5
            }
          }
          return 0;                                       // 0x464eb5: xor eax, eax
        }
      }
      // 0x464ed6
      eax = si;                                           // 0x464ed6: movzx eax, si
      // 0x464ed9..0x464efa: x in [ [0x491488], [0x491490] ] and y in [ [0x49148c], [0x491494] ] (jl/jg/jle, signed)
      if (!(eax < ro_i32(0x491488)) && !(eax > ro_i32(0x491490))) {
        const ecx = dx;                                   // 0x464ee9: movzx ecx, dx
        if (!(ecx < ro_i32(0x49148c)) && ecx <= ro_i32(0x491494)) {
          // 0x464ff5..0x464ffd: eax = [ebp-0x24]; xor ecx, ecx; cmp [eax+0x10], ecx; jle 0x464eb5 (signed)
          if ((this.selectedScenario | 0) > 0) {
            this.selectedScenario = (this.selectedScenario - 1) | 0;     // 0x465003: dec dword [eax+0x10]
            G.data_477994.playSound(0, 0);              // 0x465006..0x46500e: push ecx(0); push ecx(0); ecx = [0x477994]; call sub_41d670
            // 0x465013: jmp 0x464eb5
          }
          return 0;                                       // 0x464eb5: xor eax, eax
        }
      }
      // 0x464f00
      const edi = eax;                                    // 0x464f00: mov edi, eax (x)
      let ebx: any = 0x491464;                                 // 0x464f02: mov ebx, 0x491464 (+0xc of button entry 0)
      for (;;) {
        // 0x464f07..0x464f2c: [ebx-0xc] <= x, x <= [ebx-0x4], y >= [ebx-0x8], y <= [ebx] (jg/jl/jg, signed)
        if (!(ro_i32(ebx - 0xc) > edi) && !(si > ro_i32(ebx - 0x4)) && !(dx < ro_i32(ebx - 0x8)) &&
            !(dx > ro_i32(ebx))) {
          G.data_477994.playSound(0, 0);                // 0x464f32..0x464f3c: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
          // [ebp-0x20] RECT: +0x0 left [ebp-0x20], +0x4 top [ebp-0x1c], +0x8 right [ebp-0x18], +0xc bottom [ebp-0x14]
          const var_20 = zeroInit({}, 'W32_RECT');        // stack-local SDK struct (§12d)
          var_20.field_0x0 = 0;                           // 0x464f41: mov dword [ebp-0x20], 0x0
          const esi = (ebx - 0x491464) >>> 4;             // 0x464f48..0x464f50: esi = ebx - 0x491464; shr esi, 0x4
          // 0x464f53..0x464f5b: ecx = esi; imul ecx, ecx, 0x54; add ecx, 0x2a; mov [ebp-0x1c], ecx
          var_20.field_0x4 = (Math.imul(esi, 0x54) + 0x2a) | 0;
          var_20.field_0x8 = 0xc8;                        // 0x464f5e: mov dword [ebp-0x18], 0xc8
          var_20.field_0xc = (var_20.field_0x4 + 0x2a) | 0;  // 0x464f65..0x464f6b: ecx = [ebp-0x1c] + 0x2a; mov [ebp-0x14], ecx
          // 0x464f6e..0x464f93: push 0x11; push &rect; push dword [this+0x4]; edx = esi << 4; push dword [edx+0x49145c];
          //                     push dword [edx+0x491458]; push [ebp-0x10]; call [[ebp-0x10]+0x1c] (BltFast; result unused)
          var_10.bltFast(ro_i32(0x491458 + (esi << 4)), ro_i32(0x49145c + (esi << 4)), this.buttonSurface,
            var_20, 0x11);
          if (esi === 0) {                                // 0x464f96..0x464f98: test esi, esi; jne 0x464fca
            // 0x464f9a..0x464fad: push dword [this+0x10]; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_406010
            G.data_477994.getConfig().setCurrentEpisode(this.selectedScenario);
            // 0x464fb2..0x464fc5: push dword [0x4779ac] (-> "Capone.config"); ecx = [0x477994]; call sub_414b40;
            //                     ecx = eax; call sub_405d95
            G.data_477994.getConfig().saveConfigFile(ro_u32(0x4779ac));
          }
          Sleep(0xfa);                                    // 0x464fca..0x464fcf: push 0xfa; call [0x401f14] Sleep
          return (esi + 1) | 0;                           // 0x464fd5: lea eax, [esi+0x1]
        }
        ebx = (ebx + 0x10) | 0;                           // 0x464fe1: add ebx, 0x10
        if (uge(ebx, 0x491484)) {                         // 0x464fe4..0x464fea: cmp ebx, 0x491484; jae 0x464eb5 (unsigned)
          return 0;                                       // 0x464eb5: xor eax, eax
        }
        // 0x464ff0: jmp 0x464f07
      }
    }

    // Port of sub_465018 — PseudoC-result/sub_465018.c; ghidra fcn.00465018.c; disasm 0x465018
    // Mouse button release forwarded to the scroll bar. __thiscall: ecx = this (spilled [ebp-0x4] @0x46501c), two
    // stack slots s0 = x, s1 = y (words, zero-extended); ret 8. Returns sub_406c00's result.
    // The `push eax` @0x46501b only reserves the local [ebp-0x4].
    /** Forwards a mouse button release to the scroll bar and returns its result. */
    handleMouseRelease(x: any, y: any): any {
      // 0x46501f..0x465031: push 0x1; push movzx word [ebp+0xc]; push movzx word [ebp+0x8]; ecx = this+0x28;
      //                     call sub_406c00
      return this.scrollBar.dragThumb(lo16u(x), lo16u(y), 1);
    }

    // Port of sub_465040 — PseudoC-result/sub_465040.c; ghidra fcn.00465040.c; disasm 0x465040
    // Mouse move. __thiscall: ecx = this (spilled [ebp-0x10] @0x465049), two stack slots s0 = x, s1 = y (words,
    // zero-extended; compares against the int32 button table are signed); ret 8.
    // Forwards the move to the scroll bar, finds the hovered button (last match of the 2 entries at 0x491458, -1 none),
    // plays sound 9 via sub_41d670 when it changes to a button, stores it in +0xc and returns it.
    /** Forwards mouse move to scroll bar, finds hovered button (-1 none), plays hover sound; returns it. */
    updateHoveredButton(x: any, y: any): any {
      const di = lo16u(y);                               // 0x46504c: mov di, word [ebp+0xc]
      let var_c: any = -1;                                     // 0x465050: mov dword [ebp-0xc], 0xffffffff
      const var_4 = lo16u(x);                            // 0x46505d..0x465062: movzx ecx, word [ebp+0x8]; mov [ebp-0x4], ecx
      // 0x465057..0x46506b: push 0x0; push movzx di; push ecx; ecx = this+0x28; call sub_406c00 (result unused)
      this.scrollBar.dragThumb(var_4, di, 0);
      let esi: any = 0;                                        // 0x465070: xor esi, esi
      const var_8 = var_4;                                // 0x465072..0x465075: ecx = [ebp-0x4]; mov [ebp-0x8], ecx
      let ebx: any = 0x491464;                                 // 0x465078: mov ebx, 0x491464 (+0xc of button entry 0)
      // 0x46507d: jmp 0x4650b2
      do {
        // 0x4650b2..0x4650cd: [ebx-0xc] <= x ([ebp-0x8]), movzx x <= [ebx-0x4], y >= [ebx-0x8], y <= [ebx] (signed)
        if (!(ro_i32(ebx - 0xc) > var_8) && !(lo16u(x) > ro_i32(ebx - 0x4)) && !(di < ro_i32(ebx - 0x8)) &&
            !(di > ro_i32(ebx))) {
          var_c = esi;                                    // 0x4650cf: mov [ebp-0xc], esi
        }
        ebx = (ebx + 0x10) | 0;                           // 0x4650d2: add ebx, 0x10
        esi = (esi + 1) | 0;                              // 0x4650d5: inc esi
      } while (ult(esi, 2));                              // 0x4650d6..0x4650d9: cmp esi, 0x2; jb 0x4650b2 (unsigned)
      // 0x4650db: jmp 0x46507f
      const eax = var_c;                                  // 0x46507f: mov eax, [ebp-0xc]
      if (eax !== -1) {                                   // 0x465082..0x465085: cmp eax, -0x1; je 0x4650a0
        // 0x465087..0x46508f: ecx = [this+0xc]; cmp ecx, eax; je 0x4650a0
        if (this.hoveredButton !== eax) {
          G.data_477994.playSound(9, 0);                // 0x465091..0x46509b: push 0x0; push 0x9; ecx = [0x477994]; call sub_41d670
        }
      }
      this.hoveredButton = var_c;                           // 0x4650a0..0x4650a6: eax = [ebp-0xc]; ecx = [ebp-0x10]; mov [ecx+0xc], eax
      return var_c;                                       // 0x4650af: eax = [ebp-0xc]
    }

    // Port of sub_4650e0 — PseudoC-result/sub_4650e0.c; ghidra fcn.004650e0.c; disasm 0x4650e0
    // Restore surfaces. __thiscall: ecx = this (mov ebx, ecx @0x4650e5), plain `ret` (0x465129).
    // Detaches the palette from the primary surface, restores +0x0 and +0x4 (IDirectDrawSurface::Restore) and reloads
    // the bitmaps (sub_464996, result unused) when both restores succeeded. Returns the first non-zero Restore result, or 0.
    /** Detaches the palette, restores both surfaces and reloads the bitmaps on success. */
    restoreScenarioSurfaces(): any {
      // 0x4650e7..0x4650f2: ecx = [0x477994]; call sub_407800; mov esi, eax (primary surface)
      let esi: any = G.data_477994.getPrimarySurface();
      if (esi !== 0) {                                    // 0x4650f4..0x4650f6: test esi, esi; je 0x465100
        esi.setPalette(0);                         // 0x4650f8..0x4650fd: push 0x0; push esi; call [[esi]+0x7c] (SetPalette)
      }
      let ecx: any = this.backgroundSurface;                            // 0x465100: mov ecx, [ebx]
      esi = ecx.restore();                        // 0x465102..0x465108: push ecx; call [[ecx]+0x6c] (Restore); mov esi, eax
      if (esi === 0) {                                    // 0x46510a..0x46510c: test esi, esi; jne 0x465124
        ecx = this.buttonSurface;                              // 0x46510e: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x465111..0x465117: push ecx; call [[ecx]+0x6c] (Restore); mov esi, eax
        if (esi === 0) {                                  // 0x465119..0x46511b: test esi, esi; jne 0x465124
          this.loadScenarioSurfaces();                                // 0x46511d..0x46511f: ecx = ebx; call sub_464996 (result unused)
        }
      }
      return esi;                                         // 0x465124: mov eax, esi
    }
}

