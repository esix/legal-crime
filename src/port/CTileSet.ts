// Sprite and tile manager: loads the tile file (Chicago.tile) and its images into Display surfaces, and
// draws clipped sprite frames. The image and tile arrays are JS Arrays of pointers (0 = NULL); loops that
// stepped by byte offsets in the original index them with `offset >> 2`.
// Original: size 0x2c, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { idiv32, irem32 } from "../runtime/mem.ts";
import { CTile, Rect } from "./classes.ts";
import { atoi, atol, crtOperatorDelete, format } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
import { nextToken } from "./text.ts";
import { appendErrorLog } from "./textLog.ts";
import type { Surface } from "../host/display.ts";
// </imports>

// CTileSet has no vtable; its member functions are methods of this class (create one with new CTileSet()).
export class CTileSet {
    declare imageSurfaces: (Surface | 0)[] | 0;
    declare imageCount: number;
    declare tiles: (CTile | 0)[] | 0;
    declare tileCount: number;
    declare globalFrame: number;
    declare maxFrameCount: number;
    declare clipLeft: number;
    declare clipTop: number;
    declare clipRight: number;
    declare clipBottom: number;
    declare colorKey: number;   // palette index byte
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_414ca0 at 0x414ca0
    /** Advances the global animation frame modulo the max frame count; returns the wrap quotient. */
    advanceGlobalFrame() {
      const next = (this.globalFrame + 1) | 0;
      // signed quotient and remainder (maxFrameCount is never 0: the constructor sets 1 and loadTileFile only
      // raises it)
      const wrapped = irem32(next, this.maxFrameCount, 0x414ca8);
      const wraps = idiv32(next, this.maxFrameCount, 0x414ca8);
      this.globalFrame = wrapped;
      return wraps;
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
    initTileSet(): any {   // any: CGameScreen tests the result against 0
      this.imageSurfaces = 0;
      this.imageCount = 0;
      this.tiles = 0;
      this.tileCount = 0;
      this.globalFrame = 0;
      this.maxFrameCount = 1;
      this.clipLeft = 0;
      this.clipTop = 0;
      this.clipRight = 0;
      this.clipBottom = 0;
      this.colorKey = 0xf2;
      return this;
    }

    // Original: sub_4376c3 at 0x4376c3
    // The result is whatever the last call left (no caller reads it). operator delete is a no-op shim and the freed
    // pointers stay in the object.
    /** Destroys all tiles and frees the tile and image-surface pointer arrays. */
    destroyTileSet() {
      let result: any = this.tiles;
      if (result !== 0) {
        const tiles = result as (CTile | 0)[];
        for (let i = 0; this.tileCount > i; i = (i + 1) | 0) {
          const tile = tiles[i];
          if (tile !== 0) {
            if ((tile as CTile | 0) !== 0) {            // redundant second test
              tile.destroyTile();
              result = crtOperatorDelete(tiles[i]);
            }
          }
        }
        result = crtOperatorDelete(this.tiles);
      }
      if (this.imageSurfaces !== 0) {
        result = crtOperatorDelete(this.imageSurfaces);
      }
      return result;
    }

    // Original: sub_437780 at 0x437780
    // Clips against the clip rectangle and draws onto the app's back buffer.
    /** Blits a tile frame (-1 = global frame) centred at x, bottom at y, clipped to the clip rect. */
    drawSprite(tileIndex: number, centerX: number, bottomY: number, frame: number) {
      let destX = centerX | 0;
      let destY = bottomY | 0;
      let frameIndex = frame | 0;
      // source RECT: left, top, right, bottom
      const rect = new Rect();               // every field is written before drawSurface reads it
      const backBuffer = G.app.getBackBuffer() as Surface;
      const tileObj = (this.tiles as (CTile | 0)[])[tileIndex] as CTile;
      const srcSurface = (this.imageSurfaces as (Surface | 0)[])[tileObj.getImageIndex()];
      if (frameIndex === -1) {
        rect.left = tileObj.getFrameX(this.globalFrame);
        rect.right = (tileObj.getWidth() + rect.left) | 0;
        rect.top = tileObj.getFrameY(this.globalFrame);
        rect.bottom = (tileObj.getHeight() + rect.top) | 0;
      } else {
        if (!(tileObj.getFrameCount() > frameIndex)) {
          frameIndex = 0;
        }
        rect.left = tileObj.getFrameX(frameIndex);
        rect.right = (tileObj.getWidth() + rect.left) | 0;
        rect.top = tileObj.getFrameY(frameIndex);
        rect.bottom = (tileObj.getHeight() + rect.top) | 0;
      }
      const width = tileObj.getWidth();
      // x -= width / 2, signed, toward zero
      destX = (destX - ((width - (width >> 31)) >> 1)) | 0;
      const height = tileObj.getHeight();
      destY = (destY - height) | 0;
      // The early exits return the last value the original computed.
      if (this.clipRight < destX) {
        return height;
      }
      const spriteRight = (tileObj.getWidth() + destX) | 0;
      if (spriteRight < this.clipLeft) {
        return spriteRight;
      }
      if (this.clipBottom < destY) {
        return spriteRight;
      }
      const spriteBottom = (tileObj.getHeight() + destY) | 0;
      if (spriteBottom < this.clipTop) {
        return spriteBottom;
      }
      const clipLeft = this.clipLeft;
      if (clipLeft > destX) {
        const cut = (clipLeft - destX) | 0;
        destX = (destX + cut) | 0;
        rect.left = (rect.left + cut) | 0;
      }
      const drawRight = (((rect.right - rect.left) | 0) + destX) | 0;
      const clipRight = this.clipRight;
      if (drawRight > clipRight) {
        rect.right = (rect.right - ((drawRight - clipRight) | 0)) | 0;
      }
      const clipTop = this.clipTop;
      if (clipTop > destY) {
        const cut = (clipTop - destY) | 0;
        destY = (destY + cut) | 0;
        rect.top = (rect.top + cut) | 0;
      }
      const drawBottom = (((rect.bottom - rect.top) | 0) + destY) | 0;
      const clipBottom = this.clipBottom;
      if (drawBottom > clipBottom) {
        rect.bottom = (rect.bottom - ((drawBottom - clipBottom) | 0)) | 0;
      }
      return backBuffer.drawSurface(srcSurface, rect, destX, destY);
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
      return ((this.tiles as (CTile | 0)[])[index] as CTile).getFrameCount();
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
        (this.imageSurfaces as (Surface | 0)[])[i] = surface;   // the array of the first load
        lineNo++;
      }
      file.close();
      return 0;
    }
}

