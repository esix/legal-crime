// CTile.js — one Chicago.tile sprite definition (0x18 bytes, no vtable).
// Layout: docs/specs/structs/_layouts.json "CTile"; spec UIObjectsSmall.md §6.
// field_0x0 width, field_0x4 height, field_0x8 frame count, field_0xc image index,
// field_0x10 / field_0x14 = heap int32[frames] (per-frame source X / Y) — raw scalar buffers
// from operator new, held as Int32Array (§7b).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { irem32 } from "../runtime/mem.js";
import { atoi, crtOperatorDelete, strlen } from "./crt.js";
import { readNextToken } from "./free_433b20.js";
// </imports>

// CTile has no vtable; its member functions are methods of this class (create one with new CTile()).
export class CTile {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_4372c0 — PseudoC-result/sub_4372c0.c; ghidra fcn.004372c0.c; disasm 0x4372c0
    // ABI: ecx = this; plain `ret`; returns this (0x4372d8: mov eax, edx).
    /** Constructor: zeroes size, frame count, image index and frame arrays; returns this. */
    initTile(): any {
      const eax = 0;                    // 0x4372c5: xor eax, eax
      this.width = eax;              // 0x4372c7: mov [edx], eax
      this.height = eax;              // 0x4372c9: mov [edx+0x4], eax
      this.frameCount = eax;              // 0x4372cc: mov [edx+0x8], eax
      this.imageIndex = eax;              // 0x4372cf: mov [edx+0xc], eax
      this.frameX = eax;             // 0x4372d2: mov [edx+0x10], eax
      this.frameY = eax;             // 0x4372d5: mov [edx+0x14], eax
      return this;                       // 0x4372d8: mov eax, edx; 0x4372db: ret
    }

    // Port of sub_4372e0 — PseudoC-result/sub_4372e0.c; ghidra fcn.004372e0.c; disasm 0x4372e0
    // ABI: ecx = this; plain `ret`. Frees the two per-frame arrays (X7: operator delete is a no-op shim;
    // the pointers stay dangling, as in the original).
    /** Frees the per-frame X and Y offset arrays. */
    destroyTile(): any {
      let eax: any = this.frameX;         // 0x4372e6: mov eax, [ebx+0x10]
      if (eax !== 0) {                  // 0x4372e9: test eax, eax; je 0x4372f6
        eax = crtOperatorDelete(eax);          // 0x4372ed..0x4372ee: push eax; call 0x46af0c (operator delete)
      }
      eax = this.frameY;             // 0x4372f6: mov eax, [ebx+0x14]
      if (eax !== 0) {                  // 0x4372f9: test eax, eax; je 0x437306
        eax = crtOperatorDelete(eax);          // 0x4372fd..0x4372fe: push eax; call 0x46af0c (operator delete)
      }
      // eax is not deliberately set: it is 0 (field_0x14 was NULL) or whatever operator delete left.
      return eax;                       // 0x437308: ret
    }

    // Port of sub_437310 — PseudoC-result/sub_437310.c; ghidra fcn.00437310.c; disasm 0x437310
    // ABI: ecx = this; plain `ret`.
    /** Returns the sprite width. */
    getWidth(): any {
      return this.width;            // 0x437317..0x43731a: mov eax, [ebp-4]; mov eax, [eax]
    }

    // Port of sub_437320 — PseudoC-result/sub_437320.c; ghidra fcn.00437320.c; disasm 0x437320
    // ABI: ecx = this; plain `ret`.
    /** Returns the sprite height. */
    getHeight(): any {
      return this.height;            // 0x43732a: mov eax, [eax+0x4]
    }

    // Port of sub_437331 — PseudoC-result/sub_437331.c; ghidra fcn.00437331.c; disasm 0x437331
    // ABI: ecx = this; plain `ret`.
    /** Returns the source image index. */
    getImageIndex(): any {
      return this.imageIndex;            // 0x43733b: mov eax, [eax+0xc]
    }

    // Port of sub_437342 — PseudoC-result/sub_437342.c; ghidra fcn.00437342.c; disasm 0x437342
    // ABI: ecx = this; plain `ret`.
    /** Returns the number of animation frames. */
    getFrameCount(): any {
      return this.frameCount;            // 0x43734c: mov eax, [eax+0x8]
    }

    // Port of sub_437353 — PseudoC-result/sub_437353.c; ghidra fcn.00437353.c; disasm 0x437353
    // ABI: ecx = this; s0 = frame ([ebp+8]); ret 0x4.
    /** Returns the source X of frame (frame modulo frame count). */
    getFrameX(frame: any): any {
      // 0x43735a..0x437361: mov eax, [ebp+8]; cdq; idiv dword [ecx+0x8] -> edx = signed remainder
      // (sub_437450 rejects frames < 1.)
      const edx = irem32(frame, this.frameCount, 0x437361);
      const eax = this.frameX;       // 0x437364: mov eax, [ecx+0x10]
      return eax[edx];                  // 0x437367: mov eax, [eax+4*edx]
    }

    // Port of sub_437370 — PseudoC-result/sub_437370.c; ghidra fcn.00437370.c; disasm 0x437370
    // ABI: ecx = this; s0 = frame ([ebp+8]); ret 0x4.
    /** Returns the source Y of frame (frame modulo frame count). */
    getFrameY(frame: any): any {
      // 0x437377..0x43737e: mov eax, [ebp+8]; cdq; idiv dword [ecx+0x8] -> edx = signed remainder
      const edx = irem32(frame, this.frameCount, 0x43737e);
      const eax = this.frameY;       // 0x437381: mov eax, [ecx+0x14]
      return eax[edx];                  // 0x437384: mov eax, [eax+4*edx]
    }

    // Port of sub_437450 — PseudoC-result/sub_437450.c; ghidra fcn.00437450.c; disasm 0x437450
    // ABI: ecx = this; s0 = line (char*, [ebp+8]); ret 0x4.
    // Parses "imageIdx width height frames x0 y0 x1 y1 ..." with the tokenizer sub_437390(src, dst)
    // (cdecl, returns the advanced src pointer or 0) and atoi (sub_46c9dc).
    // Returns 0 on success, or error code 1..8.
    /** Parses "image w h frames x0 y0 ..." text into the tile; returns 0 or error 1..8. */
    parseTileLine(line: any): any {
      const var_108 = new Int8Array(0x100); // char [ebp-0x108..ebp-0x9] token buffer (stack, uninitialised)
      let eax: any = strlen(line);       // 0x437462..0x437465: push [ebp+8]; call 0x469274 (strlen)
      if (eax < 0xc) {                  // 0x43746d: cmp eax, 0xc; jge 0x437480 (signed)
        return 1;                       // 0x437472: mov eax, 1
      }
      let esi: any = readNextToken(line, var_108); // 0x437480..0x43748a: push &[ebp-0x108]; push [ebp+8]; call 0x437390
      if (esi === 0) {                  // 0x437494: test esi, esi; jne 0x4374a6
        return 2;                       // 0x437498: mov eax, 2
      }
      this.imageIndex = atoi(var_108) | 0; // 0x4374a6..0x4374b8: atoi(token); mov [ecx+0xc], eax
      esi = readNextToken(esi, var_108);   // 0x4374be..0x4374c6: push &[ebp-0x108]; push esi; call 0x437390
      if (esi === 0) {                  // 0x4374d0: test esi, esi; je 0x43752f
        return 3;                       // 0x43752f: mov eax, 3
      }
      this.width = atoi(var_108) | 0; // 0x4374d4..0x4374e6: atoi(token); mov [ecx], eax
      esi = readNextToken(esi, var_108);   // 0x4374eb..0x4374f3: call 0x437390
      if (esi === 0) {                  // 0x4374fd: test esi, esi; je 0x43752f
        return 3;                       // 0x43752f: mov eax, 3
      }
      this.height = atoi(var_108) | 0; // 0x437501..0x437513: atoi(token); mov [ecx+0x4], eax
      esi = readNextToken(esi, var_108);   // 0x437519..0x437521: call 0x437390
      if (esi === 0) {                  // 0x43752b: test esi, esi; jne 0x43753d
        return 3;                       // 0x43752f: mov eax, 3
      }
      eax = atoi(var_108) | 0;    // 0x43753d..0x437544: atoi(token)
      this.frameCount = eax;          // 0x43754f: mov [ecx+0x8], eax
      if (eax < 1) {                    // 0x437555: cmp eax, 1; jge 0x437568 (signed)
        return 4;                       // 0x43755a: mov eax, 4
      }
      // 0x437568..0x437583: push ([eax+0x8] << 2); call 0x46a378 (operator new); mov [ecx+0x10], eax
      // operator new(n) @0x437575: raw buffer (§12c), only accessed as dwords -> Int32Array(n >> 2).
      this.frameX = new Int32Array(((this.frameCount << 2) >>> 0) >>> 2);
      if (!this.frameX) {        // 0x437586: test eax, eax; jne 0x437598
        return 5;                       // 0x43758a: mov eax, 5
      }
      // 0x437598..0x4375b3: push ([eax+0x8] << 2); call 0x46a378 (operator new); mov [ecx+0x14], eax
      // operator new(n) @0x4375a5: raw buffer (§12c), only accessed as dwords -> Int32Array(n >> 2).
      this.frameY = new Int32Array(((this.frameCount << 2) >>> 0) >>> 2);
      if (!this.frameY) {        // 0x4375b6: test eax, eax; jne 0x4375c8
        return 6;                       // 0x4375ba: mov eax, 6
      }
      if (!(this.frameCount > 0)) {     // 0x4375ce..0x4375d3: xor ecx, ecx; cmp [eax+0x8], ecx; jg 0x4375e0 (signed)
        return 0;                       // 0x4375d5: xor eax, eax
      }
      // 0x4375e0..0x4375f4: edi = &this->field_0x10; [ebp-8] = &this->field_0x14; [ebp-4] = &this->field_0x8
      let ebx: any = 0;                      // 0x4375f7: mov ebx, ecx (ecx = 0): byte offset into the arrays
      do {
        // 0x4375f9: xor ecx, ecx
        this.frameX[ebx >> 2] = 0; // 0x4375fb..0x4375fd: mov edx, [edi]; mov [edx+ebx], ecx
        this.frameY[ebx >> 2] = 0; // 0x437600..0x437605: mov edx, [[ebp-8]]; mov [edx+ebx], ecx
        esi = readNextToken(esi, var_108); // 0x437608..0x437610: push &[ebp-0x108]; push esi; call 0x437390
        if (esi === 0) {                // 0x43761a: test esi, esi; jne 0x43762c
          return 7;                     // 0x43761e: mov eax, 7
        }
        this.frameX[ebx >> 2] = atoi(var_108) | 0; // 0x43762c..0x43763a: atoi(token); mov ecx, [edi]; mov [ecx+ebx], eax
        esi = readNextToken(esi, var_108); // 0x437640..0x437648: call 0x437390
        if (esi === 0) {                // 0x437652: test esi, esi; jne 0x437664
          return 8;                     // 0x437656: mov eax, 8
        }
        this.frameY[ebx >> 2] = atoi(var_108) | 0; // 0x437664..0x437675: atoi(token); mov ecx, [[ebp-8]]; mov [ecx+ebx], eax
        ebx = (ebx + 4) | 0;            // 0x437678: add ebx, 4
        // 0x43767e..0x437688: mov ecx, [[ebp-4]]; shl ecx, 2; cmp ecx, ebx; jg 0x4375f9 (signed)
      } while ((this.frameCount << 2) > ebx);
      return 0;                         // 0x43768e: jmp 0x4375d5 -> xor eax, eax
    }
}

