// C437693.js — C437693 "CTileSet" (sprite and tile manager; 0x2c bytes, no vtable).
// Layout: docs/specs/structs/_layouts.json "C437693"; spec UIObjectsSmall.md §5.
// Strict port of: sub_414ca0, sub_414d10, sub_414e30, sub_437693, sub_4376c3, sub_437780, sub_437910,
// sub_437950, sub_438085.
//
// Fields: imageSurfaces (+0x0) image surfaces (ptr → array of IDirectDrawSurface* × imageCount (+0x4)), imageCount (+0x4) image count,
// tiles (+0x8) tiles (ptr → array of CTile* × tileCount (+0xc)), tileCount (+0xc) tile count, globalFrame (+0x10) global animation frame,
// maxFrameCount (+0x14) max frame count, clipLeft (+0x18)/0x1c/0x20/0x24 clip left/top/right/bottom, colorKey (+0x28) colour key (u8).
//
// Representations used in this file:
//  - The two pointer arrays (`operator new(count*4)` @0x437a11 / @0x437aa1) are raw buffers of pointers;
//    as in CScheduler.js / CWorld_part1.js they are JS Arrays of `count` slots filled with 0 (NULL, X2). Byte
//    offsets used by the original loops (`[base + ebx]`, ebx += 4) are kept as `ebx >> 2` element indices.
//  - Stack text buffers: [ebp-0x530]/[ebp-0x520] line buffer (0x400 bytes) and [ebp-0x130]/[ebp-0x120] file
//    name buffer (0x100 bytes) are Int8Array (§11 Strings). `lea [ebp-0x12b]` / `lea [ebp-0x11b]` (name + 5,
//    right after "Pics\") is `name.subarray(5)`.
//  - Image-section string literals are passed as their VA.
//  - IDirectDrawSurface methods (§12d, DirectX 5 SDK slot order): +0x8 Release, +0x1c BltFast, +0x44 GetDC,
//    +0x68 ReleaseDC, +0x6c Restore, +0x74 SetColorKey.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { idiv32, irem32, localRef, ult } from "../runtime/mem.js";
import { CDib, CTile } from "./classes.ts";
import { atoi, atol, crtOperatorDelete, fclose, fgets, fopen, sprintf, strlen } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { appendErrorLog, readNextToken } from "./free_433b20.js";
// </imports>

// C437693 has no vtable; its member functions are methods of this class (create one with new C437693()).
export class C437693 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_414ca0 at 0x414ca0
    // ABI: ecx = this; plain `ret`; returns eax (the idiv quotient left in eax). Advances the global frame.
    /** Advances the global animation frame modulo the max frame count; returns the wrap quotient. */
    advanceGlobalFrame(): any {
      let eax: any = this.globalFrame;
      eax = (eax + 1) | 0;
      // idiv dword [ecx+0x14] -> eax = quotient, edx = signed remainder
      // (maxFrameCount (+0x14): the ctor sets 1 and sub_437950 only raises it.)
      const wrapped = irem32(eax, this.maxFrameCount, 0x414ca8);
      eax = idiv32(eax, this.maxFrameCount, 0x414ca8);
      this.globalFrame = wrapped;
      return eax;
    }

    // Original: sub_414d10 at 0x414d10
    // ABI: ecx = this; s0..s3 = clip left/top/right/bottom; ret 0x10. Returns eax = s3 (last value loaded).
    /** Sets the sprite clipping rectangle (left, top, right, bottom). */
    setClipRect(left: any, top: any, right: any, bottom: any): any {
      this.clipLeft = left | 0;
      this.clipTop = top | 0;
      this.clipRight = right | 0;
      this.clipBottom = bottom | 0;
      return bottom;
    }

    // Original: sub_414e30 at 0x414e30
    // ABI: ecx = this; s0 = colour key index (byte read); ret 0x4; returns al-only.
    /** Sets the colour-key palette index byte used for transparency. */
    setColorKey(colorKey: any): any {
      const keyByte = colorKey & 0xff;
      this.colorKey = keyByte;
      return keyByte;
    }

    // Original: sub_437693 at 0x437693
    // CTileSet ctor. ABI: ecx = this; plain `ret`; returns this (0x4376bf: mov eax, edx).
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
    // CTileSet cleanup. ABI: ecx = this; plain `ret`; eax is whatever the last load / operator delete left
    // (no caller reads it: _abi.json "0 used" at 0x409ad6 and 0x414605). X7: operator delete is a no-op shim and
    // the freed pointers stay in the object.
    /** Destroys all tiles and releases all image surfaces, freeing both pointer arrays. */
    destroyTileSet(): any {
      let res: any = this.tiles;
      if (res !== 0) {
        const tiles = res;                // element pointer into the tile array loaded @0x4376ce
        let ebx: any = 0;                      // ebx kept as an element index into `tiles`
        let esi: any = 0;
        if (this.tileCount > esi) {
          // local pointer to the tile count
          do {
            const tileObj = tiles[ebx];
            if (tileObj !== 0) {
              if (tileObj !== 0) {            // redundant second test
                tileObj.destroyTile();          // CTile dtor body, ecx = tile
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
          // local pointer to the image count
          let ebx: any = res;                  // byte offset into the image array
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
    // Draw sprite. ABI: ecx = this; s0 = tile index, s1 = x (centre), s2 = y (bottom), s3 = frame (-1 → global
    // frame globalFrame (+0x10)); ret 0x10. Clips against clipLeft (+0x18)..clipBottom (+0x24) and BltFasts onto the surface returned by
    // sub_41ab62(APP). The CTile getters leave ecx unchanged, so every getter call without a reload of ecx
    // (0x4377d7, 0x4377e1 ... 0x437868) still receives the tile (ebx).
    /** Blits a tile frame (-1 = global frame) centred at x, bottom at y, clipped to the clip rect. */
    drawSprite(tileIndex: any, centerX: any, bottomY: any, frame: any): any {
      let destX: any = centerX | 0;
      let arg_y: any = bottomY | 0;                 // [ebp+0x10] (written below)
      let arg_frame: any = frame | 0;             // [ebp+0x14] (written below)
      // [ebp-0x10] left, [ebp-0xc] top, [ebp-0x8] right, [ebp-0x4] bottom: a RECT (its address is pushed @0x4378c7)
      const rect = zeroInit({}, 'W32_RECT'); // §12d; every field is written before the BltFast reads it
      const backBuffer = G.data_477994.getBackBuffer();
      const tileObj = this.tiles[tileIndex];
      let eax: any = tileObj.getImageIndex();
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
      eax = tileObj.getHeight();              // height; ecx still = ebx
      arg_y = (arg_y - eax) | 0;
      let edx: any = this.clipRight;
      if (edx < destX) {
        return eax;
      }
      eax = tileObj.getWidth();              // ecx still = ebx
      eax = (eax + destX) | 0;
      if (eax < this.clipLeft) {
        return eax;
      }
      edx = this.clipBottom;
      if (edx < arg_y) {
        return eax;
      }
      eax = tileObj.getHeight();              // ecx still = ebx
      eax = (eax + arg_y) | 0;
      if (eax < this.clipTop) {
        return eax;
      }
      let ecx: any = this.clipLeft;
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
    // Frame count of a tile. ABI: ecx = this; s0 = tile index; ret 0x4; returns sub_437342's eax.
    /** Returns a tile's frame count, logging and using tile 0 if the index is out of range. */
    getTileFrameCount(tileIndex: any): any {
      let index: any = tileIndex | 0;
      const count = this.tileCount;
      if (!(count > index)) {
        appendErrorLog(0x488d56, index);        // push 0x488d56 "Too big icon number"
        appendErrorLog(0x488d46, this.tileCount); // push 0x488d46 "Max icon number"
        index = 0;
      }
      return this.tiles[index].getFrameCount();
    }

    // Original: sub_437950 at 0x437950
    // Load the tile file. ABI: ecx = this; s0 = file name (char*); ret 0x4. Returns 0 on success or an error code
    // (1..0xf). Error messages go to lc.err through sub_437280(text, lineNo).
    /** Loads the tile definition file and its images; returns 0 on success or an error code. */
    loadTileFile(fileName: any): any {
      let edi: any = this;
      const dib = new CDib(); // [ebp-0x24] stack CDib (decision X2 for stack-local structs)
      const lineBuf = new Int8Array(0x400); // char [ebp-0x530..ebp-0x131] line buffer (stack, uninitialised)
      const pathBuf = new Int8Array(0x100); // char [ebp-0x130..ebp-0x31] file name buffer (stack, uninitialised)
      dib.initDib();                 // CDib ctor
      const directDraw = G.data_477994.getDirectDraw();
      const fp = fopen(fileName, 0x488d6a);
      if (!fp) {
        // push 0x488d6c "File %s do not open!"
        sprintf(lineBuf, 0x488d6c, fileName);
        appendErrorLog(lineBuf, 0);
        dib.destructDib();               // CDib dtor
        return 1;
      }
      if (!fgets(lineBuf, 0x3e8, fp)) {
        fclose(fp);
        sprintf(lineBuf, 0x488d81);    // push 0x488d81 "Can't read first line (image count)!"
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 2;
      }
      let eax: any = atol(lineBuf);
      edi.imageCount = eax | 0;
      if (eax < 1) {
        fclose(fp);
        // push 0x488da6 "Image count is wrong (%ld)!"
        sprintf(lineBuf, 0x488da6, edi.field_0x4);
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 3;
      }
      // operator new(n) @0x437a11: raw buffer of imageCount (+0x4) surface pointers; zero-filled (X2).
      // UNVERIFIED: an image count whose `count << 2` overflows is not modelled (new Array of the count is used).
      const imageArr = new Array(edi.imageCount).fill(0);
      if (!imageArr) {
        fclose(fp);
        sprintf(lineBuf, 0x488dc2);    // push 0x488dc2 "Can't allocate memory to images!"
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 4;
      }
      edi.imageSurfaces = imageArr;
      let ebx: any = 0;
      if (edi.imageCount > ebx) {
        let j: any = 0;                      // element pointer; kept as index
        do {
          imageArr[j] = 0;
          j = j + 1;
          ebx = (ebx + 1) | 0;
        } while (edi.imageCount > ebx);
      }
      let lineNo: any = 1;                     // line number for lc.err
      ebx = 0;
      if (edi.imageCount > ebx) {
        let slotIdx: any = 0;                   // slot pointer; kept as index
        do {
          if (!fgets(lineBuf, 0x3e8, fp)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e37); // push 0x488e37 "Can't read line!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 5;
          }
          eax = strlen(lineBuf);
          if (ult(eax, 7)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e48); // push 0x488e48 "Line is too short!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 6;
          }
          sprintf(pathBuf, 0x488de3);
          // copy file-name token
          if (!readNextToken(lineBuf, pathBuf.subarray(5))) {
            fclose(fp);
            sprintf(lineBuf, 0x488e5b); // push 0x488e5b "Can't find file name!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 7;
          }
          // load bitmap surface
          const esi = ddLoadBitmap(directDraw, pathBuf, 0, 0);
          if (!esi) {
            // (no fclose on this path in the original)
            appendErrorLog(0x488e71, 0);      // push 0x488e71 "Couldn't load surface"
            dib.destructDib();
            return 9;
          }
          if (ebx === 0x34) {
            ddSetColorKey(esi, 0x4a374f);    // immediate COLORREF, _globals.md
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
        sprintf(lineBuf, 0x488de9);    // push 0x488de9 "Can't read tile count!"
        appendErrorLog(lineBuf, lineNo);
        dib.destructDib();
        return 2;
      }
      eax = atoi(lineBuf);
      edi.tileCount = eax | 0;
      if (eax < 2) {
        fclose(fp);
        // push 0x488e00 "Tile count is wrong (%ld)!"
        sprintf(lineBuf, 0x488e00, edi.field_0xc);
        appendErrorLog(lineBuf, lineNo);
        dib.destructDib();
        return 0xa;
      }
      // operator new(n) @0x437aa1: raw buffer of tileCount (+0xc) CTile pointers; zero-filled (X2).
      // UNVERIFIED: a tile count whose `count << 2` overflows is not modelled (new Array of the count is used).
      edi.tiles = new Array(edi.tileCount).fill(0);
      if (!edi.tiles) {
        fclose(fp);
        sprintf(lineBuf, 0x488e1b);    // push 0x488e1b "Can't allocate memory tile!"
        appendErrorLog(lineBuf, lineNo);
        dib.destructDib();
        return 0xb;
      }
      let ecx: any = 0;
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
        const tileSet = edi;             // ebx -> this->tiles (+0x8)
        // -> this->maxFrameCount (+0x14)
        // edi is reused for the new tile below; the CTileSet is reached only through these three pointers.
        let esi: any = eax;                    // byte offset into the tile array
        do {
          if (!fgets(lineBuf, 0x3e8, fp)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e87); // push 0x488e87 "Can't read tile line!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xc;
          }
          eax = strlen(lineBuf);
          if (ult(eax, 0xc)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e9d); // push 0x488e9d "Tile line is too short!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xd;
          }
          edi = new CTile().initTile();
          tileSet.tiles[esi >> 2] = edi;
          if (edi === 0) {
            fclose(fp);
            sprintf(lineBuf, 0x488eb5); // push 0x488eb5 "Memory allocation to tile failed!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 0xe;
          }
          // parse tile line
          const parseErr = edi.parseTileLine(lineBuf);
          if (parseErr !== 0) {
            fclose(fp);
            // push 0x488ed7 "Tile loading failed (%ld)!"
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
    // Reload the image bitmaps into the existing surfaces. ABI: ecx = this; s0 = tile file name (char*); ret 0x4.
    // Returns 0 on success or an error code (1, 2, 5..8). The first line (image count) is read but not parsed.
    /** Re-reads the tile file's image list and redraws each bitmap into its existing surface. */
    reloadTileImages(fileName: any): any {
      let ebx: any = this;
      const dib = new CDib(); // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      const lineBuf = new Int8Array(0x400); // char [ebp-0x520..ebp-0x121] line buffer (stack, uninitialised)
      const nameBuf = new Int8Array(0x100); // char [ebp-0x120..ebp-0x21] file name buffer (stack, uninitialised)
      dib.initDib();                 // CDib ctor
      G.data_477994.getDirectDraw();
      const fp = fopen(fileName, 0x488ef2);
      if (!fp) {
        // push 0x488ef4 "File %s do not open!"
        sprintf(lineBuf, 0x488ef4, fileName);
        appendErrorLog(lineBuf, 0);
        dib.destructDib();               // CDib dtor
        return 1;
      }
      if (!fgets(lineBuf, 0x3e8, fp)) {
        fclose(fp);
        sprintf(lineBuf, 0x488f09);    // push 0x488f09 "Can't read first line (image count)!"
        appendErrorLog(lineBuf, 0);
        dib.destructDib();
        return 2;
      }
      let lineNo: any = 1;                     // line number for lc.err
      const images = ebx.field_0x0;
      let i: any = 0;
      if (ebx.field_0x4 > i) {
        // ebx is reused for the surface below; the CTileSet is reached only through edi (+0x28) and [ebp-0x8] (+0x4).
        let imageIdx: any = 0;                    // pointer into the image array eax; kept as index
        do {
          if (!fgets(lineBuf, 0x3e8, fp)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e37); // push 0x488e37 "Can't read line!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 5;
          }
          if (ult(strlen(lineBuf), 7)) {
            fclose(fp);
            sprintf(lineBuf, 0x488e48); // push 0x488e48 "Line is too short!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 6;
          }
          sprintf(nameBuf, 0x488de3);
          // copy file-name token
          if (!readNextToken(lineBuf, nameBuf.subarray(5))) {
            fclose(fp);
            sprintf(lineBuf, 0x488e5b); // push 0x488e5b "Can't find file name!"
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 7;
          }
          // CDib load .bmp
          if (!CDib.prototype.loadBmp.call(dib, nameBuf)) {
            fclose(fp);
            // push 0x488f2e "Image load failed (%s)!"
            sprintf(lineBuf, 0x488f2e, nameBuf);
            appendErrorLog(lineBuf, lineNo);
            dib.destructDib();
            return 8;
          }
          ebx = images[imageIdx];               // array pointer loaded @0x438120
          ebx.restore();
          // DDCOLORKEY at [ebp-0x10]: +0x0 dwColorSpaceLowValue, +0x4 dwColorSpaceHighValue
          const ckey = zeroInit({}, 'W32_DDCOLORKEY'); // §12d
          ckey.field_0x0 = this.colorKey & 0xff;
          ckey.field_0x4 = this.colorKey & 0xff;
          ebx.setColorKey(8, ckey);
          const hdcRef = localRef(0);     // [ebp-0x14] HDC out-param; UNVERIFIED: stack-uninitialised in the original (0 here)
          if (ebx.getDC(hdcRef) === 0) {
            const h = CDib.prototype.getHeight.call(dib);
            const w = CDib.prototype.getWidth.call(dib);
            // draw DIB into hdc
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

