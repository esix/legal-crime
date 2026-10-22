// CInfoWindow — no vtable, no base, size 0x6c4 (UIObjectsBig.md §CInfoWindow; _layouts.json "CInfoWindow").
// Fields: +0x0 ptr IDirectDrawSurface (Pics\InfoWin.bmp), +0x4 int32 button layout (1 = OK, 2 = two buttons),
// +0x8 char[0x100] title, +0x108 char[10][0x51] body lines, +0x6bc int32 hovered button, +0x6c0 int32 tip index.
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// The TIPTEXT table G.data_4e341c is char*[21][18] (_globals.md 0x4e341c); row r, column j is
// G.data_4e341c[r][j], i.e. C address 0x4e341c + r*0x48 + j*4.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, lo16u, localRef, uge, ugt, ult } from "../runtime/mem.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, strcpy } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { copyLine } from "./free_447a00.js";
import { readEpisodeSection } from "./free_4670a5.js";
// </imports>

// CInfoWindow has no vtable; its member functions are methods of this class (create one with new CInfoWindow()).
export class CInfoWindow {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_447a41 at 0x447a41
    // ctor. __thiscall: ecx = this (edi @0x447a47), s0 = title char* ([ebp+0x8]), s1 = mode ([ebp+0xc]); ret 8.
    // Returns this.
    /** Constructor: sets title and button layout, clears body lines, no tip; returns this. */
    initInfoWindow(title: any, buttonMode: any): any {
      this.surface = 0;                                  // 0x447a49: mov dword [edi], 0x0
      this.buttonMode = buttonMode | 0;                             // 0x447a4f..0x447a52: mov ecx, [ebp+0xc]; mov [edi+0x4], ecx
      this.hoveredButton = 0;                                // 0x447a55: mov dword [edi+0x6bc], 0x0
      // 0x447a5f..0x447a66: push [ebp+0x8]; lea ecx, [edi+0x8]; push ecx; call sub_469210 (strcpy); add esp, 8 @0x447a77
      // UNVERIFIED: original can overflow title (+0x8) (char[0x100]) here (unbounded strcpy; X8)
      strcpy(this.title, title);
      // 0x447a6b..0x447a82: ebx = edi+0x108; esi = edi+0x432;
      //   do { byte [ebx] = 0; ebx += 0x51; } while (esi > ebx)  (unsigned ja) → lines 0..9, byte 0 of each
      let lineIdx: any = 0;                                        // line index k: ebx = edi + 0x108 + k*0x51
      do {
        this.bodyLines[lineIdx][0] = 0;                      // 0x447a7a: mov byte [ebx], 0x0
        lineIdx = lineIdx + 1;                                    // 0x447a7d: add ebx, 0x51
      } while (0x432 > 0x108 + lineIdx * 0x51);               // 0x447a80..0x447a82: cmp esi, ebx; ja 0x447a7a
      this.tipIndex = -1;                               // 0x447a84: mov dword [edi+0x6c0], 0xffffffff
      return this;                                         // 0x447a8e: mov eax, edi
    }

    // Original: sub_447a97 at 0x447a97
    // ctor with tip. __thiscall: ecx = this (spilled [ebp-0x1018] @0x447aa7), s0 = title char* ([ebp+0x8]),
    // s1 = mode ([ebp+0xc]), s2 = tip index ([ebp+0x10]); ret 0xc. Returns this.
    // Does NOT clear the +0x108 line buffers (UIObjectsBig.md quirk). On first use (int16 guard G.data_48dd4c) it
    // builds the TIPTEXT table G.data_4e341c: 21 rows (keys from the read-only char* table 0x48dcf4..0x48dd48),
    // 18 heap 0x100-byte lines per row, parsed from the "TIPTEXT" section by sub_468006; empty lines are freed and
    // set to NULL.
    /** Constructor with tip index; builds the shared TIPTEXT table on first use; returns this. */
    initTipWindow(title: any, buttonMode: any, tipIndex: any): any {
      crtChkstk();                                       // 0x447a9a..0x447a9f: mov eax, 0x1018; call sub_46ca33 (__chkstk)
      this.surface = 0;                                  // 0x447ab3: mov dword [eax], 0x0
      this.buttonMode = buttonMode | 0;                             // 0x447ab9..0x447abc: mov ecx, [ebp+0xc]; mov [eax+0x4], ecx
      this.hoveredButton = 0;                                // 0x447abf..0x447ac1: xor ecx, ecx; mov [eax+0x6bc], ecx
      // 0x447ac7..0x447ace: push [ebp+0x8]; add eax, 0x8; push eax; call sub_469210 (strcpy); add esp, 8 @0x447ae2
      // UNVERIFIED: original can overflow title (+0x8) (char[0x100]) here (unbounded strcpy; X8)
      strcpy(this.title, title);
      this.tipIndex = tipIndex | 0;                      // 0x447ad3..0x447adc: mov eax, [ebp+0x10]; mov [ecx+0x6c0], eax
      if (G.data_48dd4c === 0) {                          // 0x447ae5..0x447aed: cmp word [0x48dd4c], 0x0; jne 0x447be5
        // [ebp-0x1014]: char[0x1000] stack buffer (only byte 0 is written before sub_468006 fills it).
        // UNVERIFIED: the bytes past what sub_468006 writes are stack garbage in the original; zero here.
        const sectionBuf = new Int8Array(0x1000);
        let rowOff: any = 0;                                   // 0x447af3: mov [ebp-0x10], 0x4e341c (row pointer; here: row byte offset)
        let rowBase: any = 0;                                      // 0x447afa: xor esi, esi (row byte offset r*0x48)
        let keyPtr: any = 0x48dcf4;                             // 0x447afc: mov [ebp-0xc], 0x48dcf4 (key char* table, read-only)
        do {
          let pos: any = 0;                                    // 0x447b03: xor ebx, ebx
          do {
            // 0x447b05..0x447b0a: push 0x100; call sub_46a378 (operator new)
            const lineBuf = new Uint8Array(0x100);          // operator new(0x100) @0x447b0a: raw buffer
            // 0x447b0f..0x447b13: ecx = esi + ebx; mov [ecx+0x4e341c], eax
            G.data_4e341c[(rowBase + pos) / 0x48 | 0][((rowBase + pos) % 0x48) >> 2] = lineBuf;
            lineBuf[0] = 0;                                 // 0x447b19..0x447b1b: xor ecx, ecx; mov byte [eax], cl
            pos = (pos + 4) | 0;                          // 0x447b1d: add ebx, 0x4
            // 0x447b20: add esp, 0x4
          } while (ult(pos, 0x48));                       // 0x447b23..0x447b2a: mov edx, 0x48; cmp ebx, edx; jb 0x447b05
          sectionBuf[0] = 0;                                // 0x447b2c: mov byte [ebp-0x1014], cl (cl = 0)
          // 0x447b32..0x447b48: push 0x1000; push &var_1014; push dword [[ebp-0xc]]; push 0x48dd4e ("TIPTEXT");
          //                     call sub_468006; add esp, 0x10 @0x447b5b
          readEpisodeSection(0x48dd4e, ro_u32(keyPtr), sectionBuf, 0x1000);
          pos = 0;                                        // 0x447b4d: xor ebx, ebx
          let cellOff: any = rowOff;                               // 0x447b4f: mov edi, [ebp-0x10] (row pointer)
          const rowEnd = rowOff + 0x48;                    // 0x447b52..0x447b58: ecx = [ebp-0x10] + 0x48; mov [ebp-0x8], ecx
          do {
            // 0x447b5e..0x447b6b: ecx = ebx + &var_1014; push ecx; push dword [edi]; call sub_447a00; add esp, 8 @0x447b72
            const copied = copyLine(G.data_4e341c[cellOff / 0x48 | 0][(cellOff % 0x48) >> 2], cadd(sectionBuf, pos));
            pos = (pos + copied) | 0;                      // 0x447b70: add ebx, eax
            if (cbyte(sectionBuf, pos) === 0xa) {           // 0x447b75..0x447b7d: cmp byte [ebp+ebx-0x1014], 0xa; jne 0x447b80
              pos = (pos + 1) | 0;                        // 0x447b7f: inc ebx
            }
            cellOff = cellOff + 4;                                // 0x447b80: add edi, 0x4
          } while (ugt(rowEnd, cellOff));                      // 0x447b83..0x447b88: mov ecx, [ebp-0x8]; cmp ecx, edi; ja 0x447b5e
          pos = 0;                                        // 0x447b8a: xor ebx, ebx
          do {
            // 0x447b8c..0x447b90: ecx = esi + ebx; mov ecx, [ecx+0x4e341c]
            const cell = G.data_4e341c[(rowBase + pos) / 0x48 | 0][((rowBase + pos) % 0x48) >> 2];
            if (cbyte(cell, 0) === 0) {                  // 0x447b96..0x447b99: cmp byte [ecx], 0x0; jne 0x447bb6
              // 0x447b9b..0x447ba2: ecx = ebx + [ebp-0x10]; push dword [ecx]; mov [ebp-0x4], ecx
              const freeOff = pos + rowOff;
              crtOperatorDelete(G.data_4e341c[freeOff / 0x48 | 0][(freeOff % 0x48) >> 2]);   // 0x447ba5: call sub_46af0c (operator delete)
              G.data_4e341c[freeOff / 0x48 | 0][(freeOff % 0x48) >> 2] = 0;           // 0x447baa..0x447bad: mov dword [ecx], 0x0
              // 0x447bb3: add esp, 0x4
            }
            pos = (pos + 4) | 0;                          // 0x447bb6..0x447bbb: mov ecx, 0x4; add ebx, ecx
          } while (ult(pos, 0x48));                       // 0x447bbd..0x447bc0: cmp ebx, 0x48; jb 0x447b8c
          rowOff = rowOff + 0x48;                         // 0x447bc2..0x447bc7: mov eax, 0x48; add [ebp-0x10], eax
          rowBase = rowBase + 0x48;                               // 0x447bca: add esi, eax
          keyPtr = keyPtr + 4;                              // 0x447bcc: add [ebp-0xc], ecx (ecx = 4)
        } while (ult(keyPtr, 0x48dd48));                   // 0x447bcf..0x447bd6: cmp dword [ebp-0xc], 0x48dd48; jb 0x447b03
        G.data_48dd4c = 1;                                // 0x447bdc: mov word [0x48dd4c], 0x1
      }
      return this;                                    // 0x447be5: mov eax, [ebp-0x1018]
    }

    // Original: sub_447bf4 at 0x447bf4
    // Cleanup. __thiscall: ecx = this (ebx @0x447bf8), plain `ret`. Releases the surface at +0x0 and zeroes it.
    /** Releases the window's bitmap surface and clears it. */
    releaseSurface(): any {
      let res: any = this.surface;                            // 0x447bfa: mov eax, [ebx]
      if (res !== 0) {                                    // 0x447bfc..0x447bfe: test eax, eax; je 0x447c0c
        res = res.release();                       // 0x447c00..0x447c03: push eax; mov eax, [eax]; call [eax+0x8] (Release)
        this.surface = 0;                                // 0x447c06: mov dword [ebx], 0x0
      }
      return res;                                         // 0x447c0c: eax = 0 or Release result
    }

    // Original: sub_447c10 at 0x447c10
    // __thiscall: ecx = this (spilled [ebp-0x4] @0x447c14), s0 = one stack slot never read (ret 4 @0x447c33).
    // Loads the bitmap (sub_447c36) and returns 1 on success, 0 on failure.
    /** Loads the window bitmap; returns 1 on success, 0 on failure. */
    openInfoWindow(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x447c17..0x447c1d: mov ecx, [0x477994]; call sub_407800 (result unused)
      let loaded: any = this.loadWindowBitmap();                        // 0x447c22..0x447c25: mov ecx, [ebp-0x4]; call sub_447c36
      // 0x447c2a..0x447c2f: cmp eax, 0x1; sbb eax, eax; inc eax  → CF = (eax == 0); eax = 1 - CF
      loaded = (loaded === 0) ? 0 : 1;
      return loaded;
    }

    // Original: sub_447c36 at 0x447c36
    // Load Pics\InfoWin.bmp. __thiscall: ecx = this (spilled [ebp-0xc] @0x447c3c), plain `ret`. Returns 1 / 0.
    /** Loads Pics\InfoWin.bmp into a surface with a colour key; returns 1 or 0. */
    loadWindowBitmap(): any {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // 0x447c3f..0x447c42: lea ecx, [ebp-0x8]; call sub_407d50 (CDib ctor)
      // 0x447c47..0x447c5c: push 0; push 0; push 0x48dd56 ("Pics\InfoWin.bmp", _globals.md); ecx = [0x477994];
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10 @0x447c61
      // The caller pushes 4 slots (_abi.json sub_407830 params s0..s3, §7a).
      const directDraw = G.data_477994.getDirectDraw();
      const surf = ddLoadBitmap(directDraw, 0x48dd56, 0, 0);
      this.surface = surf;                              // 0x447c64..0x447c67: mov ecx, [ebp-0xc]; mov [ecx], eax
      if (surf === 0) {                                    // 0x447c69..0x447c6b: test eax, eax; jne 0x447c8a
        // 0x447c6d..0x447c74: push 0; push 0x48dd67 ("Couldn't load bitmap Pics\InfoWin.bmp", _globals.md); call sub_437280
        appendErrorLog(0x48dd67, 0);
        dib.destructDib();                                // 0x447c79..0x447c7c: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
        // 0x447c81: add esp, 0x8
        return 0;                                         // 0x447c84: xor eax, eax
      }
      // 0x447c8a..0x447c91: push -1; mov eax, [ebp-0xc]; push dword [eax]; call sub_407ce7
      ddSetColorKey(this.surface, -1);
      dib.destructDib();                                  // 0x447c96..0x447c99: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
      // 0x447c9e: add esp, 0x8
      return 1;                                           // 0x447ca1: mov eax, 0x1
    }

    // Original: sub_447cb0 at 0x447cb0
    // Draw. __thiscall: ecx = this (esi @0x447cb9), plain `ret`.
    // Blits the window, the button strip (by +0x4) and the hovered button (by +0x6bc), then draws the title,
    // the button labels (string table section 7) and either the 10 body lines (+0x6c0 == -1) or the 17 tip lines
    // of TIPTEXT row +0x6c0.
    /** Draws the window, buttons, title and either the body lines or the selected tip text. */
    drawInfoWindow(): any {
      // 0x447cbb..0x447cc6: ecx = [0x477994]; call sub_41ab62; mov edi, eax (back-buffer surface)
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;                               // 0x447cc8..0x447cca: xor ecx, ecx; mov [ebp-0x24], ecx
      srcRect.field_0x4 = 0;                               // 0x447ccd: mov [ebp-0x20], ecx
      srcRect.field_0x8 = 0x190;                           // 0x447cd0: mov dword [ebp-0x1c], 0x190
      srcRect.field_0xc = 0x12c;                           // 0x447cd7: mov dword [ebp-0x18], 0x12c
      if (backBuffer === 0) {                                    // 0x447cde..0x447ce0: test edi, edi; je 0x447ff3
        return backBuffer;                                       // 0x447ff3: eax = sub_41ab62 result (0)
      }
      if (this.surface === 0) {                          // 0x447ce6..0x447ce8: cmp dword [esi], ecx(0); je 0x447ff3
        return backBuffer;                                       // 0x447ff3: eax = sub_41ab62 result
      }
      let hr: any;
      for (;;) {
        // 0x447cee..0x447d03: push 0; push &rect; push dword [esi]; push 0x96; push 0xc8; push edi;
        //                     call [[edi]+0x1c] (BltFast)
        hr = backBuffer.bltFast(0xc8, 0x96, this.surface, srcRect, 0);   // 0x447d06: mov ebx, eax
        if (hr === 0) break;                             // 0x447d08..0x447d0a: test ebx, ebx; je 0x447d27
        // 0x447d0c..0x447d12: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x447ffa
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();                             // 0x447d18..0x447d1d: call sub_419290; mov ebx, eax
          if (hr !== 0) break;                           // 0x447d1f..0x447d21: test ebx, ebx; je 0x447ffa (else fall to 0x447d27)
        }
        // 0x447ffa..0x448006: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x447cee; jmp 0x447d27
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      // 0x447d27
      const mode = this.buttonMode;                        // 0x447d27: mov ecx, [esi+0x4]
      if (mode === 1) {                                  // 0x447d2a..0x447d2d: cmp ecx, 0x1; je 0x447d36
        srcRect.field_0x0 = 0;                             // 0x447d36: mov dword [ebp-0x24], 0x0
        srcRect.field_0x4 = 0x12c;                         // 0x447d3d: mov dword [ebp-0x20], 0x12c
        srcRect.field_0x8 = 0x190;                         // 0x447d44: mov dword [ebp-0x1c], 0x190
        srcRect.field_0xc = 0x154;                         // 0x447d4b: mov dword [ebp-0x18], 0x154
        // 0x447d52..0x447d67: push 0x10; push &rect; push dword [esi]; push 0x19a; push 0xc8; push edi;
        //                     call [[edi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0xc8, 0x19a, this.surface, srcRect, 0x10);
      } else if (mode === 2) {                           // 0x447d2f..0x447d32: cmp ecx, 0x2; je 0x447d6c
        srcRect.field_0x0 = 0;                             // 0x447d6c: mov dword [ebp-0x24], 0x0
        srcRect.field_0x4 = 0x154;                         // 0x447d73: mov dword [ebp-0x20], 0x154
        srcRect.field_0x8 = 0x190;                         // 0x447d7a: mov dword [ebp-0x1c], 0x190
        srcRect.field_0xc = 0x17c;                         // 0x447d81: mov dword [ebp-0x18], 0x17c
        // 0x447d88..0x447d9d: push 0x10; push &rect; push dword [esi]; push 0x19a; push 0xc8; push edi;
        //                     call [[edi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0xc8, 0x19a, this.surface, srcRect, 0x10);
      }
      // 0x447d34: jmp 0x447da0 (other values)
      const hovered = this.hoveredButton;                      // 0x447da0: mov ecx, [esi+0x6bc]
      if (hovered === 1) {                                  // 0x447da6..0x447da9: cmp ecx, 0x1; je 0x447dba
        srcRect.field_0x0 = 0;                             // 0x447dba: mov dword [ebp-0x24], 0x0
        srcRect.field_0x4 = 0x17c;                         // 0x447dc1: mov dword [ebp-0x20], 0x17c
        srcRect.field_0x8 = 0x64;                          // 0x447dc8: mov dword [ebp-0x1c], 0x64
        srcRect.field_0xc = 0x195;                         // 0x447dcf: mov dword [ebp-0x18], 0x195
        // 0x447dd6..0x447deb: push 0x10; push &rect; push dword [esi]; push 0x1a2; push 0x15e; push edi;
        //                     call [[edi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0x15e, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 2) {                           // 0x447dab..0x447dae: cmp ecx, 0x2; je 0x447df0
        srcRect.field_0x0 = 0;                             // 0x447df0: mov dword [ebp-0x24], 0x0
        srcRect.field_0x4 = 0x17c;                         // 0x447df7: mov dword [ebp-0x20], 0x17c
        srcRect.field_0x8 = 0x64;                          // 0x447dfe: mov dword [ebp-0x1c], 0x64
        srcRect.field_0xc = 0x195;                         // 0x447e05: mov dword [ebp-0x18], 0x195
        // 0x447e0c..0x447e21: push 0x10; push &rect; push dword [esi]; push 0x1a2; push 0xfa; push edi;
        //                     call [[edi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0xfa, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 3) {                           // 0x447db0..0x447db3: cmp ecx, 0x3; je 0x447e26
        srcRect.field_0x0 = 0;                             // 0x447e26: mov dword [ebp-0x24], 0x0
        srcRect.field_0x4 = 0x17c;                         // 0x447e2d: mov dword [ebp-0x20], 0x17c
        srcRect.field_0x8 = 0x64;                          // 0x447e34: mov dword [ebp-0x1c], 0x64
        srcRect.field_0xc = 0x195;                         // 0x447e3b: mov dword [ebp-0x18], 0x195
        // 0x447e42..0x447e57: push 0x10; push &rect; push dword [esi]; push 0x1a2; push 0x1c2; push edi;
        //                     call [[edi]+0x1c] (BltFast; result unused)
        backBuffer.bltFast(0x1c2, 0x1a2, this.surface, srcRect, 0x10);
      }
      // 0x447db5: jmp 0x447e5a (other values)
      const hdcRef = localRef(0);                         // [ebp-0x14] HDC; UNVERIFIED: stack-uninitialised in original
      // 0x447e5a..0x447e61: lea ecx, [ebp-0x14]; push ecx; push edi; call [[edi]+0x44] (GetDC)
      const dcResult = backBuffer.getDC(hdcRef);
      if (dcResult !== 0) {                                    // 0x447e64..0x447e66: test eax, eax; jne 0x447ff3
        return dcResult;                                       // 0x447ff3: eax = GetDC result
      }
      // 0x447e6c..0x447e8c: push 2; push 2; push 0x122; push 0x98; push 0xcd; push esi+0x8; push [ebp-0x14];
      //                     ecx = [0x477994]; call sub_41a648 (title)
      drawShadowedTextAligned(hdcRef.get(), this.title, 0xcd, 0x98, 0x122, 2, 2);
      if (this.buttonMode === 1) {                          // 0x447e91..0x447e95: cmp dword [esi+0x4], 0x1; jne 0x447ec4
        // 0x447ea7..0x447eb0: push 0; push 7; mov ecx, 0x4a0cc0; call sub_467000
        const okLabel = G.data_4a0cc0.getString(7, 0);
        // 0x447e97..0x447ebf: push 2; push 2; push 0x28; push 0x1a2; push 0x17c; push eax; push [ebp-0x14];
        //                     ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(hdcRef.get(), okLabel, 0x17c, 0x1a2, 0x28, 2, 2);
      }
      // 0x447ec4..0x447ecc: mov ecx, 0x2; cmp dword [esi+0x4], ecx; jne 0x447f27
      if (this.buttonMode === 2) {
        // 0x447edd..0x447ee6: push 1; push 7; mov ecx, 0x4a0cc0; call sub_467000
        const leftLabel = G.data_4a0cc0.getString(7, 1);
        // 0x447ece..0x447ef5: push ecx(2); push 1; push 0x28; push 0x1a6; push 0x118; push eax; push [ebp-0x14];
        //                     ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(hdcRef.get(), leftLabel, 0x118, 0x1a6, 0x28, 1, 2);
        // 0x447f0a..0x447f13: push 2; push 7; mov ecx, 0x4a0cc0; call sub_467000
        const rightLabel = G.data_4a0cc0.getString(7, 2);
        // 0x447efa..0x447f22: push 2; push 1; push 0x46; push 0x1a6; push 0x1d1; push eax; push [ebp-0x14];
        //                     ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(hdcRef.get(), rightLabel, 0x1d1, 0x1a6, 0x46, 1, 2);
      }
      if (this.tipIndex === -1) {                       // 0x447f27..0x447f2e: cmp dword [esi+0x6c0], -0x1; jne 0x447f82
        // 0x447f30..0x447f36: [ebp-0x10] = esi + 0x108 (line k at ebx = k*0x51)
        let lineIdx: any = 0;                                    // 0x447f39: xor ebx, ebx (line index k; C offset k*0x51)
        let lineY: any = 0xb4;                                 // 0x447f3b: mov dword [ebp-0xc], 0xb4 (y)
        for (;;) {
          if (this.bodyLines[lineIdx][0] !== 0) {          // 0x447f42..0x447f4a: cmp byte [ebx+esi+0x108], 0x0; je 0x447f71
            // 0x447f4c..0x447f6c: push 0; push 3; push 0x17c; push [ebp-0xc]; push 0xd2; push ebx+[ebp-0x10];
            //                     push [ebp-0x14]; ecx = [0x477994]; call sub_41a648
            drawShadowedTextAligned(hdcRef.get(), this.bodyLines[lineIdx], 0xd2, lineY, 0x17c, 3, 0);
          }
          lineIdx = lineIdx + 1;                              // 0x447f71: add ebx, 0x51
          lineY = (lineY + 0xf) | 0;                      // 0x447f74: add dword [ebp-0xc], 0xf
          if (uge(lineIdx * 0x51, 0x32a)) break;            // 0x447f78..0x447f7e: cmp ebx, 0x32a; jae 0x447fea
          // 0x447f80: jmp 0x447f42
        }
      } else {
        // 0x447f82..0x447f88: [ebp-0x8] = &esi->tipIndex (+0x6c0) (local alias)
        let colOff: any = 0;                                    // 0x447f8b: xor ebx, ebx (column byte offset j*4)
        let tipY: any = 0xb4;                                 // 0x447f8d: mov dword [ebp-0x4], 0xb4 (y)
        do {
          // 0x447f94..0x447f9e: ecx = [[ebp-0x8]] * 0x48 + ebx; mov ecx, [ecx+0x4e341c]
          // UNVERIFIED: a tip index outside 0..20 reads outside the TIPTEXT table in the original (no range check).
          const tipLine = G.data_4e341c[this.tipIndex][colOff >> 2];
          if (tipLine !== 0) {                              // 0x447fa4..0x447fa6: test ecx, ecx; je 0x447fde
            // 0x447fa8..0x447fb3: edx = [esi+0x6c0] * 0x48 + ebx; mov edx, [edx+0x4e341c]
            const tipText = G.data_4e341c[this.tipIndex][colOff >> 2];
            if (cbyte(tipText, 0) !== 0) {                    // 0x447fb9..0x447fbc: cmp byte [edx], 0x0; je 0x447fde
              // 0x447fbe..0x447fd9: push 0; push 3; push 0x17c; push [ebp-0x4]; push 0xd2; push ecx; push [ebp-0x14];
              //                     ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(hdcRef.get(), tipLine, 0xd2, tipY, 0x17c, 3, 0);
            }
          }
          colOff = (colOff + 4) | 0;                        // 0x447fde: add ebx, 0x4
          tipY = (tipY + 0xf) | 0;                      // 0x447fe1: add dword [ebp-0x4], 0xf
        } while (ult(colOff, 0x44));                       // 0x447fe5..0x447fe8: cmp ebx, 0x44; jb 0x447f94 (17 lines)
      }
      // 0x447fea..0x447ff0: push [ebp-0x14]; push edi; call [[edi]+0x68] (ReleaseDC)
      return backBuffer.releaseDC(hdcRef.get());         // 0x447ff3: eax = ReleaseDC result
    }

    // Original: sub_448010 at 0x448010
    // Click. __thiscall: ecx = this (spilled [ebp-0x4] @0x448014), s0 = x, s1 = y (each read as `mov r16, word`;
    // unsigned 16-bit compares jbe/jae/jb; ret 8). Returns 1 (OK / first button), 2 (second button) or 0.
    // Plays sound 0 on a hit.
    /** Hit-tests the buttons for a click, plays click sound; returns 1, 2 or 0. */
    handleClick(x: any, y: any): any {
      const mx = lo16u(x);                               // 0x448017: mov dx, word [ebp+0x8]
      const my = lo16u(y);                               // 0x44801b: mov cx, word [ebp+0xc]
      const mode = this.buttonMode;                        // 0x44801f..0x448022: mov eax, [ebp-0x4]; mov eax, [eax+0x4]
      if (mode === 1) {                                    // 0x448025..0x448028: cmp eax, 0x1; je 0x448031
        // 0x448031..0x44804b: cmp dx, 0x15e; jbe 0x44804d; cmp dx, 0x1c2; jae 0x44804d;
        //                     cmp cx, 0x1a2; jbe 0x44804d; cmp cx, 0x1bb; jb 0x448055
        if (mx > 0x15e && mx < 0x1c2 && my > 0x1a2 && my < 0x1bb) {
          G.data_477994.playSound(0, 0);                // 0x448055..0x44805f: push 0; push 0; ecx = [0x477994]; call sub_41d670
          return 1;                                       // 0x448064: mov eax, 0x1
        }
        return 0;                                         // 0x44804d: xor eax, eax
      }
      if (mode === 2) {                                    // 0x44802a..0x44802d: cmp eax, 0x2; je 0x44806f
        // 0x44806f..0x448089: cmp dx, 0xfa; jbe 0x44808b; cmp dx, 0x15e; jae 0x44808b;
        //                     cmp cx, 0x1a2; jbe 0x44808b; cmp cx, 0x1bb; jb 0x448055
        if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
          G.data_477994.playSound(0, 0);                // 0x448055..0x44805f: push 0; push 0; ecx = [0x477994]; call sub_41d670
          return 1;                                       // 0x448064: mov eax, 0x1
        }
        // 0x44808b..0x4480a5: cmp dx, 0x1c2; jbe 0x44804d; cmp dx, 0x226; jae 0x44804d;
        //                     cmp cx, 0x1a2; jbe 0x44804d; cmp cx, 0x1bb; jae 0x44804d
        if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
          G.data_477994.playSound(0, 0);                // 0x4480a7..0x4480b1: push 0; push 0; ecx = [0x477994]; call sub_41d670
          return 2;                                       // 0x4480b6: mov eax, 0x2
        }
        return 0;                                         // 0x44804d: xor eax, eax
      }
      return 0;                                           // 0x44802f: jmp 0x44804d; xor eax, eax
    }

    // Original: sub_4480c1 at 0x4480c1
    // Hover. __thiscall: ecx = this (edx @0x4480c7), s0 = x, s1 = y (each read as `mov r16, word`; unsigned 16-bit
    // compares; ret 8). Sets +0x6bc to the hovered button (0..3); plays sound 9 when it becomes a different
    // non-zero value. Returns eax: sub_41d670's result when the sound is played, else +0x6bc.
    /** Sets the hovered button (+0x6bc) from the mouse position, playing a sound when it changes. */
    updateHoveredButton(x: any, y: any): any {
      const mx = lo16u(x);                               // 0x4480c9: mov bx, word [ebp+0x8]
      const my = lo16u(y);                               // 0x4480cd: mov si, word [ebp+0xc]
      // 0x4480d1: lea ecx, [edx+0x6bc] (local alias of hoveredButton (+0x6bc))
      const prevHover = this.hoveredButton;                        // 0x4480d7: mov edi, [ecx]
      this.hoveredButton = 0;                                // 0x4480d9: mov dword [ecx], 0x0
      const mode = this.buttonMode;                          // 0x4480df: mov eax, [edx+0x4]
      if (mode === 1) {                                    // 0x4480e2..0x4480e5: cmp eax, 0x1; je 0x4480ee
        // 0x4480ee..0x448108: cmp bx, 0x15e; jbe; cmp bx, 0x1c2; jae; cmp si, 0x1a2; jbe; cmp si, 0x1bb; jae → 0x44815e
        if (mx > 0x15e && mx < 0x1c2 && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 1;                            // 0x44810a: mov dword [edx+0x6bc], 0x1
        }
      } else if (mode === 2) {                             // 0x4480e7..0x4480ea: cmp eax, 0x2; je 0x448116
        // 0x448116..0x448130: cmp bx, 0xfa; jbe; cmp bx, 0x15e; jae; cmp si, 0x1a2; jbe; cmp si, 0x1bb; jae → 0x448138
        if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 2;                            // 0x448132: mov dword [ecx], 0x2
        }
        // 0x448138..0x448152: cmp bx, 0x1c2; jbe; cmp bx, 0x226; jae; cmp si, 0x1a2; jbe; cmp si, 0x1bb; jae → 0x44815e
        if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 3;                            // 0x448154: mov dword [edx+0x6bc], 0x3
        }
      }
      // 0x4480ec: jmp 0x44815e (other values)
      const hover = this.hoveredButton;                      // 0x44815e: mov eax, [edx+0x6bc]
      // 0x448164..0x44816c: xor ecx, ecx; cmp eax, ecx; jle 0x44817c (signed); cmp eax, edi; je 0x44817c
      if (hover > 0 && hover !== prevHover) {
        // 0x44816e..0x448177: push ecx(0); push 9; ecx = [0x477994]; call sub_41d670
        return G.data_477994.playSound(9, 0);           // 0x44817c: eax = sub_41d670 result
      }
      return hover;                                       // 0x44817c: eax = hoveredButton (+0x6bc)
    }

    // Original: sub_4481a5 at 0x4481a5
    // Set body line. __thiscall: ecx = this (spilled [ebp-0x4] @0x4481a9), s0 = line index (int32, signed jge),
    // s1 = text char*; ret 8. Returns eax: strcpy's dst when copied, else s0.
    /** Copies text into body line lineIndex if it is below 10. */
    setBodyLine(lineIndex: any, text: any): any {
      const lineIdx = lineIndex | 0;                                 // 0x4481ac: mov eax, [ebp+0x8]
      if (lineIdx < 10) {                                     // 0x4481af..0x4481b2: cmp eax, 0xa; jge 0x4481cb (signed)
        // 0x4481b4..0x4481c3: push [ebp+0xc]; eax = eax*0x51 + this + 0x108; push eax; call sub_469210 (strcpy);
        //                     add esp, 8 @0x4481c8
        // UNVERIFIED: a negative line index writes before bodyLines (+0x108) in the original (only `>= 10` is rejected);
        // not representable (JS array index -> undefined).
        // UNVERIFIED: original can overflow the 0x51-byte line here (unbounded strcpy; X8)
        return strcpy(this.bodyLines[lineIdx], text);    // 0x4481cb: eax = strcpy result (dst)
      }
      return lineIdx;                                         // 0x4481cb: eax = s0
    }

    // Original: sub_448183 at 0x448183
    // Restore surface. __thiscall: ecx = this (ebx @0x448188), plain `ret`. No NULL check on +0x0.
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface(): any {
      const surf = this.surface;                        // 0x44818a: mov ecx, [ebx]
      // 0x44818c..0x44818f: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::IsLost)
      const hr = surf.restore();              // 0x448192: mov esi, eax
      if (hr === 0) {                                    // 0x448194..0x448196: test esi, esi; jne 0x44819f
        this.loadWindowBitmap();                                  // 0x448198..0x44819a: mov ecx, ebx; call sub_447c36 (result unused)
      }
      return hr;                                         // 0x44819f: mov eax, esi
    }
}

