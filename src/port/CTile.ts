// One Chicago.tile sprite definition: size, source image index and per-frame source X / Y (Int32Array each).
// Original: size 0x18, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { irem32 } from "../runtime/mem.js";
import { atoi, crtOperatorDelete, strlen } from "./crt.js";
import { readNextToken } from "./text.js";
// </imports>

// CTile has no vtable; its member functions are methods of this class (create one with new CTile()).
export class CTile {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4372c0 at 0x4372c0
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
    // Frees the two per-frame arrays (operator delete is a no-op shim here; the pointers stay dangling, as in
    // the original).
    /** Frees the per-frame X and Y offset arrays. */
    destroyTile() {
      let ptr = this.frameX;
      if (ptr !== 0) {
        ptr = crtOperatorDelete(ptr);
      }
      ptr = this.frameY;
      if (ptr !== 0) {
        ptr = crtOperatorDelete(ptr);
      }
      // The original's return value is incidental: 0 (frameY was NULL) or whatever operator delete left.
      return ptr;
    }

    // Original: sub_437310 at 0x437310
    /** Returns the sprite width. */
    getWidth() {
      return this.width;
    }

    // Original: sub_437320 at 0x437320
    /** Returns the sprite height. */
    getHeight() {
      return this.height;
    }

    // Original: sub_437331 at 0x437331
    /** Returns the source image index. */
    getImageIndex() {
      return this.imageIndex;
    }

    // Original: sub_437342 at 0x437342
    /** Returns the number of animation frames. */
    getFrameCount() {
      return this.frameCount;
    }

    // Original: sub_437353 at 0x437353
    /** Returns the source X of frame (frame modulo frame count). */
    getFrameX(frame: number) {
      // signed remainder
      // (parseTileLine rejects frame counts < 1.)
      const index = irem32(frame, this.frameCount, 0x437361);
      const frames = this.frameX;
      return frames[index];
    }

    // Original: sub_437370 at 0x437370
    /** Returns the source Y of frame (frame modulo frame count). */
    getFrameY(frame: number) {
      // signed remainder
      const index = irem32(frame, this.frameCount, 0x43737e);
      const frames = this.frameY;
      return frames[index];
    }

    // Original: sub_437450 at 0x437450
    // Parses "imageIdx width height frames x0 y0 x1 y1 ..." with readNextToken (returns the advanced pointer or 0)
    // and atoi. Returns 0 on success, or error code 1..8.
    /** Parses "image w h frames x0 y0 ..." text into the tile; returns 0 or error 1..8. */
    parseTileLine(line: Int8Array) {
      const token = new Int8Array(0x100); // token buffer (a stack array in the original, uninitialised)
      let value = strlen(line);
      if (value < 0xc) {
        return 1;
      }
      let cursor = readNextToken(line, token);
      if (cursor === 0) {
        return 2;
      }
      this.imageIndex = atoi(token) | 0;
      cursor = readNextToken(cursor, token);
      if (cursor === 0) {
        return 3;
      }
      this.width = atoi(token) | 0;
      cursor = readNextToken(cursor, token);
      if (cursor === 0) {
        return 3;
      }
      this.height = atoi(token) | 0;
      cursor = readNextToken(cursor, token);
      if (cursor === 0) {
        return 3;
      }
      value = atoi(token) | 0;
      this.frameCount = value;
      if (value < 1) {
        return 4;
      }
      // operator new(n): raw buffer, only accessed as dwords -> Int32Array(n >> 2).
      this.frameX = new Int32Array(((this.frameCount << 2) >>> 0) >>> 2);
      if (!this.frameX) {
        return 5;
      }
      // operator new(n): raw buffer, only accessed as dwords -> Int32Array(n >> 2).
      this.frameY = new Int32Array(((this.frameCount << 2) >>> 0) >>> 2);
      if (!this.frameY) {
        return 6;
      }
      if (!(this.frameCount > 0)) {
        return 0;
      }
      let byteOff = 0;                      // byte offset into the arrays
      do {
        this.frameX[byteOff >> 2] = 0;
        this.frameY[byteOff >> 2] = 0;
        cursor = readNextToken(cursor, token);
        if (cursor === 0) {
          return 7;
        }
        this.frameX[byteOff >> 2] = atoi(token) | 0;
        cursor = readNextToken(cursor, token);
        if (cursor === 0) {
          return 8;
        }
        this.frameY[byteOff >> 2] = atoi(token) | 0;
        byteOff = (byteOff + 4) | 0;
      } while ((this.frameCount << 2) > byteOff);
      return 0;
    }
}

