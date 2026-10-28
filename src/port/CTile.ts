// One Chicago.tile sprite definition: size, source image index and per-frame source X / Y (Int32Array each).
// Original: size 0x18, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { irem32 } from "../runtime/mem.ts";
import { atoi, crtOperatorDelete } from "./crt.ts";
import { nextToken } from "./text.ts";
// </imports>

// CTile has no vtable; its member functions are methods of this class (create one with new CTile()).
export class CTile {
    declare width: number;
    declare height: number;
    declare frameCount: number;
    declare imageIndex: number;
    declare frameX: Int32Array | 0;   // per-frame source X
    declare frameY: Int32Array | 0;   // per-frame source Y
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4372c0 at 0x4372c0
    /** Constructor: zeroes size, frame count, image index and frame arrays; returns this. */
    initTile(): this {
      this.width = 0;
      this.height = 0;
      this.frameCount = 0;
      this.imageIndex = 0;
      this.frameX = 0;
      this.frameY = 0;
      return this;
    }

    // Original: sub_4372e0 at 0x4372e0
    // Frees the two per-frame arrays (operator delete is a no-op shim here; the pointers stay dangling, as in
    // the original).
    /** Frees the per-frame X and Y offset arrays. */
    destroyTile() {
      let ptr: any = this.frameX;   // any: each array, then operator delete's result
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
      const frames = this.frameX as Int32Array;
      return frames[index];
    }

    // Original: sub_437370 at 0x437370
    /** Returns the source Y of frame (frame modulo frame count). */
    getFrameY(frame: number) {
      // signed remainder
      const index = irem32(frame, this.frameCount, 0x43737e);
      const frames = this.frameY as Int32Array;
      return frames[index];
    }

    // Original: sub_437450 at 0x437450
    // Parses "imageIdx width height frames x0 y0 x1 y1 ..." (tokens as nextToken reads them, values by atoi).
    // Returns 0 on success, or error code 1..8 (5 and 6 were allocation failures).
    /** Parses "image w h frames x0 y0 ..." text into the tile; returns 0 or error 1..8. */
    parseTileLine(line: string) {
      if (line.length < 0xc) {
        return 1;
      }
      let pos = 0;
      const next = () => {
        const found = nextToken(line, pos);
        if (found === null) return null;
        pos = found.end;
        return atoi(found.token) | 0;
      };
      const imageIndex = next();
      if (imageIndex === null) {
        return 2;
      }
      this.imageIndex = imageIndex;
      const width = next();
      if (width === null) {
        return 3;
      }
      this.width = width;
      const height = next();
      if (height === null) {
        return 3;
      }
      this.height = height;
      const frameCount = next();
      if (frameCount === null) {
        return 3;
      }
      this.frameCount = frameCount;
      if (frameCount < 1) {
        return 4;
      }
      this.frameX = new Int32Array(frameCount);
      this.frameY = new Int32Array(frameCount);
      for (let i = 0; i < frameCount; i++) {
        const x = next();
        if (x === null) {
          return 7;
        }
        this.frameX[i] = x;
        const y = next();
        if (y === null) {
          return 8;
        }
        this.frameY[i] = y;
      }
      return 0;
    }
}

