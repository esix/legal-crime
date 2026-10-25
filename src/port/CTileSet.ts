// Sprite and tile manager: loads the tile file (Chicago.tile) and its images into Display surfaces, and
// draws clipped sprite frames. The image and tile arrays are JS Arrays of pointers (0 = NULL); loops that
// stepped by byte offsets in the original index them with `offset >> 2`.
// Original: size 0x2c, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.js";
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { idiv32, irem32 } from "../runtime/mem.js";
import { CTile } from "./classes.ts";
import { atoi, atol, crtOperatorDelete, format } from "./crt.js";
import { TextFile } from "./gameFiles.ts";
import { nextToken } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// CTileSet has no vtable; its member functions are methods of this class (create one with new CTileSet()).
export class CTileSet {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_414ca0 at 0x414ca0
    /** Advances the global animation frame modulo the max frame count; returns the wrap quotient. */
    advanceGlobalFrame() {
      let eax = this.globalFrame;
      eax = (eax + 1) | 0;
      // signed quotient and remainder (maxFrameCount is never 0: the constructor sets 1 and loadTileFile only
      // raises it)
      const wrapped = irem32(eax, this.maxFrameCount, 0x414ca8);
      eax = idiv32(eax, this.maxFrameCount, 0x414ca8);
      this.globalFrame = wrapped;
      return eax;
    }

    // Original: sub_414d10 at 0x414d10
    // Returns bottom.
    /** Sets the sprite clipping rectangle (left, top, right, bottom). */
    setClipRect(left: number, top: number, right: number, bottom: number) {
      this.clipLeft = left | 0;
      this.clipTop = top | 0;
      this.clipRight = right | 0;
      this.clipBottom = bottom | 0;
      return bottom;
    }

    // Original: sub_414e30 at 0x414e30
    /** Sets the colour-key palette index byte used for transparency. */
    setColorKey(colorKey: number) {
      const keyByte = colorKey & 0xff;
      this.colorKey = keyByte;
      return keyByte;
    }

    // Original: sub_437693 at 0x437693
    /** Constructor: zeroes the tile set, frame max 1, colour key 0xf2; returns this. */
    initTileSet(): any {
      const zero = 0;
      this.imageSurfaces = zero;
      this.imageCount = zero;
      this.tiles = zero;
      this.tileCount = zero;
      this.globalFrame = zero;
      this.maxFrameCount = 1;
      this.clipLeft = zero;
      this.clipTop = zero;
      this.clipRight = zero;
      this.clipBottom = zero;
      this.colorKey = 0xf2;
      return this;
    }

    // Original: sub_4376c3 at 0x4376c3
    // The result is whatever the last call left (no caller reads it). operator delete is a no-op shim and the freed
    // pointers stay in the object.
    /** Destroys all tiles and frees the tile and image-surface pointer arrays. */
    destroyTileSet() {
      let res = this.tiles;
      if (res !== 0) {
        const tiles = res;
        let ebx = 0;                      // element index into `tiles`
        let esi = 0;
        if (this.tileCount > esi) {
          do {
            const tileObj = tiles[ebx];
            if (tileObj !== 0) {
              if (tileObj !== 0) {            // redundant second test
                tileObj.destroyTile();
                res = crtOperatorDelete(tiles[ebx]);
              }
            }
            ebx = ebx + 1;
            esi = (esi + 1) | 0;
          } while (this.tileCount > esi);
        }
        res = crtOperatorDelete(this.tiles);
      }
      if (this.imageSurfaces !== 0) {
        res = crtOperatorDelete(this.imageSurfaces);
      }
      return res;
    }

    // Original: sub_437780 at 0x437780
    // Clips against the clip rectangle and draws onto the app's back buffer.
    /** Blits a tile frame (-1 = global frame) centred at x, bottom at y, clipped to the clip rect. */
    drawSprite(tileIndex: number, centerX: number, bottomY: number, frame: number) {
      let destX = centerX | 0;
      let arg_y = bottomY | 0;
      let arg_frame = frame | 0;
      // source RECT: left, top, right, bottom
      const rect = zeroInit({}, 'W32_RECT'); // every field is written before drawSurface reads it
      const backBuffer = G.data_477994.getBackBuffer();
      const tileObj = this.tiles[tileIndex];
      let eax = tileObj.getImageIndex();
      const srcSurface = this.imageSurfaces[eax];
      if (arg_frame === -1) {
        rect.left = tileObj.getFrameX(this.globalFrame);
        eax = tileObj.getWidth();
        rect.right = (eax + rect.left) | 0;
        rect.top = tileObj.getFrameY(this.globalFrame);
        eax = tileObj.getHeight();
        rect.bottom = (eax + rect.top) | 0;
      } else {
        eax = tileObj.getFrameCount();
        if (!(eax > arg_frame)) {
          arg_frame = 0;
        }
        rect.left = tileObj.getFrameX(arg_frame);
        eax = tileObj.getWidth();
        rect.right = (eax + rect.left) | 0;
        rect.top = tileObj.getFrameY(arg_frame);
        eax = tileObj.getHeight();
        rect.bottom = (eax + rect.top) | 0;
      }
      eax = tileObj.getWidth();
      // x -= width / 2, signed, toward zero
      eax = (eax - (eax >> 31)) >> 1;
      destX = (destX - eax) | 0;
      eax = tileObj.getHeight();
      arg_y = (arg_y - eax) | 0;
      let edx = this.clipRight;
      if (edx < destX) {
        return eax;
      }
      eax = tileObj.getWidth();
      eax = (eax + destX) | 0;
      if (eax < this.clipLeft) {
        return eax;
      }
      edx = this.clipBottom;
      if (edx < arg_y) {
        return eax;
      }
      eax = tileObj.getHeight();
      eax = (eax + arg_y) | 0;
      if (eax < this.clipTop) {
        return eax;
      }
      let ecx = this.clipLeft;
      if (ecx > destX) {
        eax = (ecx - destX) | 0;
        destX = (destX + eax) | 0;
        rect.left = (rect.left + eax) | 0;
      }
      eax = rect.right;
      eax = (eax - rect.left) | 0;
      eax = (eax + destX) | 0;
      ecx = this.clipRight;
      if (eax > ecx) {
        edx = (eax - ecx) | 0;
        rect.right = (rect.right - edx) | 0;
      }
      ecx = this.clipTop;
      if (ecx > arg_y) {
        eax = (ecx - arg_y) | 0;
        arg_y = (arg_y + eax) | 0;
        rect.top = (rect.top + eax) | 0;
      }
      eax = rect.bottom;
      eax = (eax - rect.top) | 0;
      eax = (eax + arg_y) | 0;
      ecx = this.clipBottom;
      if (eax > ecx) {
        edx = (eax - ecx) | 0;
        rect.bottom = (rect.bottom - edx) | 0;
      }
      eax = backBuffer.drawSurface(srcSurface, rect, destX, arg_y);
      return eax;
    }

    // Original: sub_437910 at 0x437910
    /** Returns a tile's frame count, logging and using tile 0 if the index is out of range. */
    getTileFrameCount(tileIndex: number) {
      let index = tileIndex | 0;
      const count = this.tileCount;
      if (!(count > index)) {
        appendErrorLog("Too big icon number", index);
        appendErrorLog("Max icon number", this.tileCount);
        index = 0;
      }
      return this.tiles[index].getFrameCount();
    }

    // Original: sub_437950 at 0x437950
    // The file holds the image count, one line per image (its file name in Pics\), the tile count and one line per
    // tile (see CTile.parseTileLine). Returns 0 on success or an error code (1..0xf); errors go to lc.err with the
    // line number.
    /** Loads the tile definition file and its images; returns 0 on success or an error code. */
    loadTileFile(fileName: string) {
      const file = TextFile.open(fileName);
      if (!file) {
        appendErrorLog(format("File %s do not open!", fileName), 0);
        return 1;
      }
      const fail = (code: number, message: string, lineNo: number) => {
        file.close();
        appendErrorLog(message, lineNo);
        return code;
      };
      let line = file.readLine(0x3e8);
      if (line === null) {
        return fail(2, "Can't read first line (image count)!", 0);
      }
      this.imageCount = atol(line) | 0;
      if (this.imageCount < 1) {
        return fail(3, format("Image count is wrong (%ld)!", this.imageCount), 0);
      }
      this.imageSurfaces = new Array(this.imageCount).fill(0);
      let lineNo = 1;
      for (let i = 0; i < this.imageCount; i++) {
        line = file.readLine(0x3e8);
        if (line === null) {
          return fail(5, "Can't read line!", lineNo);
        }
        if (line.length < 7) {
          return fail(6, "Line is too short!", lineNo);
        }
        const name = nextToken(line, 0);
        if (name === null) {
          return fail(7, "Can't find file name!", lineNo);
        }
        const surface = loadPictureSurface("Pics\\" + name.token);
        if (!surface) {
          appendErrorLog("Couldn't load surface", 0);   // the file is left open, as in the original
          return 9;
        }
        this.imageSurfaces[i] = surface;
        lineNo++;
      }
      line = file.readLine(0x3e8);
      if (line === null) {
        return fail(2, "Can't read tile count!", lineNo);
      }
      this.tileCount = atoi(line) | 0;
      if (this.tileCount < 2) {
        return fail(0xa, format("Tile count is wrong (%ld)!", this.tileCount), lineNo);
      }
      this.tiles = new Array(this.tileCount).fill(0);
      lineNo++;
      for (let i = 0; i < this.tileCount; i++) {
        line = file.readLine(0x3e8);
        if (line === null) {
          return fail(0xc, "Can't read tile line!", lineNo);
        }
        if (line.length < 0xc) {
          return fail(0xd, "Tile line is too short!", lineNo);
        }
        const tile = new CTile().initTile();
        this.tiles[i] = tile;
        const parseErr = tile.parseTileLine(line);
        if (parseErr !== 0) {
          return fail(0xf, format("Tile loading failed (%ld)!", parseErr), lineNo);
        }
        if (tile.getFrameCount() > this.maxFrameCount) {
          this.maxFrameCount = tile.getFrameCount();
        }
        lineNo++;
      }
      file.close();
      return 0;
    }

    // Original: sub_438085 at 0x438085
    // Reloads the images of a tile set that is already loaded (the original redrew each bitmap into its existing
    // surface; here each surface is replaced). The first line (image count) is read but not parsed. Returns 0 on
    // success or an error code (1, 2, 5..8).
    /** Re-reads the tile file's image list and reloads each picture. */
    reloadTileImages(fileName: string) {
      const file = TextFile.open(fileName);
      if (!file) {
        appendErrorLog(format("File %s do not open!", fileName), 0);
        return 1;
      }
      const fail = (code: number, message: string, lineNo: number) => {
        file.close();
        appendErrorLog(message, lineNo);
        return code;
      };
      if (file.readLine(0x3e8) === null) {
        return fail(2, "Can't read first line (image count)!", 0);
      }
      let lineNo = 1;
      for (let i = 0; i < this.imageCount; i++) {
        const line = file.readLine(0x3e8);
        if (line === null) {
          return fail(5, "Can't read line!", lineNo);
        }
        if (line.length < 7) {
          return fail(6, "Line is too short!", lineNo);
        }
        const name = nextToken(line, 0);
        if (name === null) {
          return fail(7, "Can't find file name!", lineNo);
        }
        const path = "Pics\\" + name.token;
        const surface = loadPictureSurface(path);
        if (!surface) {
          return fail(8, format("Image load failed (%s)!", path), lineNo);
        }
        this.imageSurfaces[i] = surface;
        lineNo++;
      }
      file.close();
      return 0;
    }
}

