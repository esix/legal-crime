// Sprite and tile manager: loads the tile file (Chicago.tile) and its images into DirectDraw surfaces, and
// draws clipped sprite frames. The image and tile arrays are JS Arrays of pointers (0 = NULL); loops that
// stepped by byte offsets in the original index them with `offset >> 2`. Image-section string literals are
// passed as their VA.
// Original: size 0x2c, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { idiv32, irem32, localRef, ult } from "../runtime/mem.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CDib, CTile } from "./classes.ts";
import { atoi, atol, crtOperatorDelete, fclose, fgets, fopen, sprintf, strlen } from "./crt.js";
import { readNextToken } from "./text.js";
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
    /** Destroys all tiles and releases all image surfaces, freeing both pointer arrays. */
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
        res = 0;
        if (this.imageCount > res) {
          let ebx = res;                  // byte offset into the image array
          do {
            const esi = this.imageSurfaces[ebx >> 2];
            if (esi !== 0) {
              res = esi.release();
            }
            ebx = (ebx + 4) | 0;
          } while ((this.imageCount << 2) > ebx);
        }
        res = crtOperatorDelete(this.imageSurfaces);
      }
      return res;
    }

    // Original: sub_437780 at 0x437780
    // Clips against the clip rectangle and BltFasts onto the app's back buffer.
    /** Blits a tile frame (-1 = global frame) centred at x, bottom at y, clipped to the clip rect. */
    drawSprite(tileIndex: number, centerX: number, bottomY: number, frame: number) {
      let destX = centerX | 0;
      let arg_y = bottomY | 0;
      let arg_frame = frame | 0;
      // source RECT: left, top, right, bottom
      const rect = zeroInit({}, 'W32_RECT'); // every field is written before the BltFast reads it
      const backBuffer = G.data_477994.getBackBuffer();
      const tileObj = this.tiles[tileIndex];
      let eax = tileObj.getImageIndex();
      const srcSurface = this.imageSurfaces[eax];
      if (arg_frame === -1) {
        rect.field_0x0 = tileObj.getFrameX(this.globalFrame);
        eax = tileObj.getWidth();
        rect.field_0x8 = (eax + rect.field_0x0) | 0;
        rect.field_0x4 = tileObj.getFrameY(this.globalFrame);
        eax = tileObj.getHeight();
        rect.field_0xc = (eax + rect.field_0x4) | 0;
      } else {
        eax = tileObj.getFrameCount();
        if (!(eax > arg_frame)) {
          arg_frame = 0;
        }
        rect.field_0x0 = tileObj.getFrameX(arg_frame);
        eax = tileObj.getWidth();
        rect.field_0x8 = (eax + rect.field_0x0) | 0;
        rect.field_0x4 = tileObj.getFrameY(arg_frame);
        eax = tileObj.getHeight();
        rect.field_0xc = (eax + rect.field_0x4) | 0;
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
        rect.field_0x0 = (rect.field_0x0 + eax) | 0;
      }
      eax = rect.field_0x8;
      eax = (eax - rect.field_0x0) | 0;
      eax = (eax + destX) | 0;
      ecx = this.clipRight;
      if (eax > ecx) {
        edx = (eax - ecx) | 0;
        rect.field_0x8 = (rect.field_0x8 - edx) | 0;
      }
      ecx = this.clipTop;
      if (ecx > arg_y) {
        eax = (ecx - arg_y) | 0;
        arg_y = (arg_y + eax) | 0;
        rect.field_0x4 = (rect.field_0x4 + eax) | 0;
      }
      eax = rect.field_0xc;
      eax = (eax - rect.field_0x4) | 0;
      eax = (eax + arg_y) | 0;
      ecx = this.clipBottom;
      if (eax > ecx) {
        edx = (eax - ecx) | 0;
        rect.field_0xc = (rect.field_0xc - edx) | 0;
      }
      eax = backBuffer.bltFast(destX, arg_y, srcSurface, rect, 0x11);
      return eax;
    }

    // Original: sub_437910 at 0x437910
    /** Returns a tile's frame count, logging and using tile 0 if the index is out of range. */
    getTileFrameCount(tileIndex: number) {
      let index = tileIndex | 0;
      const count = this.tileCount;
      if (!(count > index)) {
        appendErrorLog(0x488d56, index);        // "Too big icon number"
        appendErrorLog(0x488d46, this.tileCount); // "Max icon number"
        index = 0;
      }
      return this.tiles[index].getFrameCount();
    }

    // Original: sub_437950 at 0x437950
    // Returns 0 on success or an error code (1..0xf). Error messages go to lc.err through appendErrorLog(text,
    // lineNo).
    /** Loads the tile definition file and its images; returns 0 on success or an error code. */
    loadTileFile(fileName: number) {
      let edi: any = this;
      const dib = new CDib(); // stack-local CDib in the original
      const lineBuf = new Int8Array(0x400); // line buffer (stack, uninitialised)
      const pathBuf = new Int8Array(0x100); // file name buffer (stack, uninitialised)
      dib.initDib();
      const directDraw = G.data_477994.getDirectDraw();
      const fp = fopen(fileName, 0x488d6a);
      if (!fp) {
        // "File %s do not open!"
        sprintf(lineBuf, 0x488d6c, fileName);
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 1;
      }
      if (!fgets(lineBuf, 0x3e8, fp)) {
        fclose(fp);
        sprintf(lineBuf, 0x488d81);    // "Can't read first line (image count)!"
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 2;
      }
      let eax = atol(lineBuf);
      edi.imageCount = eax | 0;
      if (eax < 1) {
        fclose(fp);
        // "Image count is wrong (%ld)!"
        sprintf(lineBuf, 0x488da6, edi.field_0x4);
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 3;
      }
      // raw buffer of imageCount surface pointers, zero-filled
      // UNVERIFIED: an image count whose `count << 2` overflows is not modelled (new Array of the count is used).
      const imageArr = new Array(edi.imageCount).fill(0);
      if (!imageArr) {
        fclose(fp);
        sprintf(lineBuf, 0x488dc2);    // "Can't allocate memory to images!"
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 4;
      }
      edi.imageSurfaces = imageArr;
      let ebx = 0;
      if (edi.imageCount > ebx) {
        let j = 0;
        do {
          imageArr[j] = 0;
          j = j + 1;
          ebx = (ebx + 1) | 0;
        } while (edi.imageCount > ebx);
      }
      let lineNo = 1;                     // line number for lc.err
      ebx = 0;
      if (edi.imageCount > ebx) {
        let slotIdx = 0;
        do {
          if (!fgets(lineBuf, 0x3e8, fp)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e37); // "Can't read line!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 5;
          }
          eax = strlen(lineBuf);
          if (ult(eax, 7)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e48); // "Line is too short!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 6;
          }
          sprintf(pathBuf, 0x488de3);
          // copy the file-name token right after "Pics\"
          if (!readNextToken(lineBuf, pathBuf.subarray(5))) {
            fclose(fp);
            sprintf(lineBuf, 0x488e5b); // "Can't find file name!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 7;
          }
          const esi = ddLoadBitmap(directDraw, pathBuf, 0, 0);
          if (!esi) {
            // (no fclose on this path in the original)
            appendErrorLog(0x488e71, 0);      // "Couldn't load surface"
            dib.destructDib();
            return 9;
          }
          if (ebx === 0x34) {
            ddSetColorKey(esi, 0x4a374f);    // immediate COLORREF
          } else if (ebx === 0x35) {
            ddSetColorKey(esi, -1);
          } else if (ebx === 0x14) {
            eax = getSurfacePixel(esi, 4, 0);
            ddSetColorKey(esi, eax);
          } else if (ebx === 0) {
            ddSetColorKey(esi, 0x4a374f);
          } else if (ebx === 0x24) {
            ddSetColorKey(esi, 0x4a374f);
          } else {
            ddSetColorKey(esi, -1);
          }
          imageArr[slotIdx] = esi;
          lineNo = (lineNo + 1) | 0;
          slotIdx = slotIdx + 1;
          ebx = (ebx + 1) | 0;
        } while (edi.imageCount > ebx);
      }
      if (!fgets(lineBuf, 0x3e8, fp)) {
        fclose(fp);
        sprintf(lineBuf, 0x488de9);    // "Can't read tile count!"
        appendErrorLog(lineBuf, lineNo);
        dib.destructDib();
        return 2;
      }
      eax = atoi(lineBuf);
      edi.tileCount = eax | 0;
      if (eax < 2) {
        fclose(fp);
        // "Tile count is wrong (%ld)!"
        sprintf(lineBuf, 0x488e00, edi.field_0xc);
        appendErrorLog(lineBuf, lineNo);
        dib.destructDib();
        return 0xa;
      }
      // raw buffer of tileCount CTile pointers, zero-filled
      // UNVERIFIED: a tile count whose `count << 2` overflows is not modelled (new Array of the count is used).
      edi.tiles = new Array(edi.tileCount).fill(0);
      if (!edi.tiles) {
        fclose(fp);
        sprintf(lineBuf, 0x488e1b);    // "Can't allocate memory tile!"
        appendErrorLog(lineBuf, lineNo);
        dib.destructDib();
        return 0xb;
      }
      let ecx = 0;
      if (edi.tileCount > ecx) {
        ebx = ecx;                        // byte offset into the tile array
        do {
          edi.tiles[ebx >> 2] = 0;
          ebx = (ebx + 4) | 0;
        } while ((edi.tileCount << 2) > ebx);
      }
      lineNo = (lineNo + 1) | 0;
      eax = 0;
      if (edi.tileCount > eax) {
        const tileSet = edi;             // edi is reused for the new tile below
        let esi = eax;                    // byte offset into the tile array
        do {
          if (!fgets(lineBuf, 0x3e8, fp)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e87); // "Can't read tile line!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xc;
          }
          eax = strlen(lineBuf);
          if (ult(eax, 0xc)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e9d); // "Tile line is too short!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xd;
          }
          edi = new CTile().initTile();
          tileSet.tiles[esi >> 2] = edi;
          if (edi === 0) {
            fclose(fp);
            sprintf(lineBuf, 0x488eb5); // "Memory allocation to tile failed!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xe;
          }
          const parseErr = edi.parseTileLine(lineBuf);
          if (parseErr !== 0) {
            fclose(fp);
            // "Tile loading failed (%ld)!"
            sprintf(lineBuf, 0x488ed7, parseErr);
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xf;
          }
          eax = tileSet.tiles[esi >> 2].getFrameCount();
          if (eax > tileSet.maxFrameCount) {
            tileSet.maxFrameCount = tileSet.tiles[esi >> 2].getFrameCount();
          }
          lineNo = (lineNo + 1) | 0;
          esi = (esi + 4) | 0;
        } while ((tileSet.tileCount << 2) > esi);
      }
      fclose(fp);
      dib.destructDib();
      return 0;
    }

    // Original: sub_438085 at 0x438085
    // Returns 0 on success or an error code (1, 2, 5..8). The first line (image count) is read but not parsed.
    /** Re-reads the tile file's image list and redraws each bitmap into its existing surface. */
    reloadTileImages(fileName: any) {
      let ebx: any = this;
      const dib = new CDib(); // stack-local CDib in the original
      const lineBuf = new Int8Array(0x400); // line buffer (stack, uninitialised)
      const nameBuf = new Int8Array(0x100); // file name buffer (stack, uninitialised)
      dib.initDib();
      G.data_477994.getDirectDraw();
      const fp = fopen(fileName, 0x488ef2);
      if (!fp) {
        // "File %s do not open!"
        sprintf(lineBuf, 0x488ef4, fileName);
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 1;
      }
      if (!fgets(lineBuf, 0x3e8, fp)) {
        fclose(fp);
        sprintf(lineBuf, 0x488f09);    // "Can't read first line (image count)!"
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 2;
      }
      let lineNo = 1;                     // line number for lc.err
      const images = ebx.field_0x0;
      let i = 0;
      if (ebx.field_0x4 > i) {
        let imageIdx = 0;
        do {
          if (!fgets(lineBuf, 0x3e8, fp)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e37); // "Can't read line!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 5;
          }
          if (ult(strlen(lineBuf), 7)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e48); // "Line is too short!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 6;
          }
          sprintf(nameBuf, 0x488de3);
          // copy the file-name token right after "Pics\"
          if (!readNextToken(lineBuf, nameBuf.subarray(5))) {
            fclose(fp);
            sprintf(lineBuf, 0x488e5b); // "Can't find file name!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 7;
          }
          if (!CDib.prototype.loadBmp.call(dib, nameBuf)) {
            fclose(fp);
            // "Image load failed (%s)!"
            sprintf(lineBuf, 0x488f2e, nameBuf);
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 8;
          }
          ebx = images[imageIdx];
          ebx.restore();
          // DDCOLORKEY: +0x0 dwColorSpaceLowValue, +0x4 dwColorSpaceHighValue
          const ckey = zeroInit({}, 'W32_DDCOLORKEY');
          ckey.field_0x0 = this.colorKey & 0xff;
          ckey.field_0x4 = this.colorKey & 0xff;
          ebx.setColorKey(8, ckey);
          const hdcRef = localRef(0);     // HDC out-param; UNVERIFIED: stack-uninitialised in the original (0 here)
          if (ebx.getDC(hdcRef) === 0) {
            const h = CDib.prototype.getHeight.call(dib);
            const w = CDib.prototype.getWidth.call(dib);
            CDib.prototype.stretchToDc.call(dib, hdcRef.get(), 0, 0, w, h);
            ebx.releaseDC(hdcRef.get());
          }
          lineNo = (lineNo + 1) | 0;
          imageIdx = imageIdx + 1;
          i = (i + 1) | 0;
        } while (this.imageCount > i);

      }
      fclose(fp);
      dib.destructDib();
      return 0;
    }
}

