// CTile.js — one Chicago.tile sprite definition (0x18 bytes, no vtable).
// Layout: docs/specs/structs/_layouts.json "CTile"; spec UIObjectsSmall.md §6.
// width (+0x0) width, height (+0x4) height, frameCount (+0x8) frame count, imageIndex (+0xc) image index,
// frameX (+0x10) / frameY (+0x14) = heap int32[frames] (per-frame source X / Y) — raw scalar buffers
// from operator new, held as Int32Array.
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


    // Original: sub_4372c0 at 0x4372c0
    // ABI: ecx = this; plain `ret`; returns this (0x4372d8: mov eax, edx).
    /** Constructor: zeroes size, frame count, image index and frame arrays; returns this. */
    initTile(): any {
      const zero = 0;
      this.width = zero;
      this.height = zero;
      this.frameCount = zero;
      this.imageIndex = zero;
      this.frameX = zero;
      this.frameY = zero;
      return this;
    }

    // Original: sub_4372e0 at 0x4372e0
    // ABI: ecx = this; plain `ret`. Frees the two per-frame arrays (X7: operator delete is a no-op shim;
    // the pointers stay dangling, as in the original).
    /** Frees the per-frame X and Y offset arrays. */
    destroyTile(): any {
      let ptr: any = this.frameX;
      if (ptr !== 0) {
        ptr = crtOperatorDelete(ptr);
      }
      ptr = this.frameY;
      if (ptr !== 0) {
        ptr = crtOperatorDelete(ptr);
      }
      // eax is not deliberately set: it is 0 (frameY (+0x14) was NULL) or whatever operator delete left.
      return ptr;
    }

    // Original: sub_437310 at 0x437310
    // ABI: ecx = this; plain `ret`.
    /** Returns the sprite width. */
    getWidth(): any {
      return this.width;
    }

    // Original: sub_437320 at 0x437320
    // ABI: ecx = this; plain `ret`.
    /** Returns the sprite height. */
    getHeight(): any {
      return this.height;
    }

    // Original: sub_437331 at 0x437331
    // ABI: ecx = this; plain `ret`.
    /** Returns the source image index. */
    getImageIndex(): any {
      return this.imageIndex;
    }

    // Original: sub_437342 at 0x437342
    // ABI: ecx = this; plain `ret`.
    /** Returns the number of animation frames. */
    getFrameCount(): any {
      return this.frameCount;
    }

    // Original: sub_437353 at 0x437353
    // ABI: ecx = this; s0 = frame ([ebp+8]); ret 0x4.
    /** Returns the source X of frame (frame modulo frame count). */
    getFrameX(frame: any): any {
      // idiv dword [ecx+0x8] -> edx = signed remainder
      // (sub_437450 rejects frames < 1.)
      const index = irem32(frame, this.frameCount, 0x437361);
      const frames = this.frameX;
      return frames[index];
    }

    // Original: sub_437370 at 0x437370
    // ABI: ecx = this; s0 = frame ([ebp+8]); ret 0x4.
    /** Returns the source Y of frame (frame modulo frame count). */
    getFrameY(frame: any): any {
      // idiv dword [ecx+0x8] -> edx = signed remainder
      const index = irem32(frame, this.frameCount, 0x43737e);
      const frames = this.frameY;
      return frames[index];
    }

    // Original: sub_437450 at 0x437450
    // ABI: ecx = this; s0 = line (char*, [ebp+8]); ret 0x4.
    // Parses "imageIdx width height frames x0 y0 x1 y1 ..." with the tokenizer sub_437390(src, dst)
    // (cdecl, returns the advanced src pointer or 0) and atoi (sub_46c9dc).
    // Returns 0 on success, or error code 1..8.
    /** Parses "image w h frames x0 y0 ..." text into the tile; returns 0 or error 1..8. */
    parseTileLine(line: any): any {
      const token = new Int8Array(0x100); // char [ebp-0x108..ebp-0x9] token buffer (stack, uninitialised)
      let value: any = strlen(line);
      if (value < 0xc) {
        return 1;
      }
      let cursor: any = readNextToken(line, token);
      if (cursor === 0) {
        return 2;
      }
      this.imageIndex = atoi(token) | 0; // atoi(token)
      cursor = readNextToken(cursor, token);
      if (cursor === 0) {
        return 3;
      }
      this.width = atoi(token) | 0; // atoi(token)
      cursor = readNextToken(cursor, token);
      if (cursor === 0) {
        return 3;
      }
      this.height = atoi(token) | 0; // atoi(token)
      cursor = readNextToken(cursor, token);
      if (cursor === 0) {
        return 3;
      }
      value = atoi(token) | 0;    // atoi(token)
      this.frameCount = value;
      if (value < 1) {
        return 4;
      }
      // operator new(n) @0x437575: raw buffer, only accessed as dwords -> Int32Array(n >> 2).
      this.frameX = new Int32Array(((this.frameCount << 2) >>> 0) >>> 2);
      if (!this.frameX) {
        return 5;
      }
      // operator new(n) @0x4375a5: raw buffer, only accessed as dwords -> Int32Array(n >> 2).
      this.frameY = new Int32Array(((this.frameCount << 2) >>> 0) >>> 2);
      if (!this.frameY) {
        return 6;
      }
      if (!(this.frameCount > 0)) {
        return 0;
      }
      let byteOff: any = 0;                      // mov ebx, ecx (ecx = 0): byte offset into the arrays
      do {
        this.frameX[byteOff >> 2] = 0;
        this.frameY[byteOff >> 2] = 0;
        cursor = readNextToken(cursor, token);
        if (cursor === 0) {
          return 7;
        }
        this.frameX[byteOff >> 2] = atoi(token) | 0; // atoi(token)
        cursor = readNextToken(cursor, token);
        if (cursor === 0) {
          return 8;
        }
        this.frameY[byteOff >> 2] = atoi(token) | 0; // atoi(token)
        byteOff = (byteOff + 4) | 0;
      } while ((this.frameCount << 2) > byteOff);
      return 0;                         // jmp 0x4375d5 -> xor eax, eax
    }
}

