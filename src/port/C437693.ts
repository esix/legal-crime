// C437693.js — C437693 "CTileSet" (sprite and tile manager; 0x2c bytes, no vtable).
// Layout: docs/specs/structs/_layouts.json "C437693"; spec UIObjectsSmall.md §5.
// Strict port of: sub_414ca0, sub_414d10, sub_414e30, sub_437693, sub_4376c3, sub_437780, sub_437910,
// sub_437950, sub_438085.
//
// Fields: field_0x0 image surfaces (ptr → array of IDirectDrawSurface* × field_0x4), field_0x4 image count,
// field_0x8 tiles (ptr → array of CTile* × field_0xc), field_0xc tile count, field_0x10 global animation frame,
// field_0x14 max frame count, field_0x18/0x1c/0x20/0x24 clip left/top/right/bottom, field_0x28 colour key (u8).
//
// Representations used in this file:
//  - The two pointer arrays (`operator new(count*4)` @0x437a11 / @0x437aa1) are raw buffers of pointers (§12c);
//    as in CScheduler.js / CWorld_part1.js they are JS Arrays of `count` slots filled with 0 (NULL, X2). Byte
//    offsets used by the original loops (`[base + ebx]`, ebx += 4) are kept as `ebx >> 2` element indices.
//  - Stack text buffers: [ebp-0x530]/[ebp-0x520] line buffer (0x400 bytes) and [ebp-0x130]/[ebp-0x120] file
//    name buffer (0x100 bytes) are Int8Array (§11 Strings). `lea [ebp-0x12b]` / `lea [ebp-0x11b]` (name + 5,
//    right after "Pics\") is `name.subarray(5)` (§12b).
//  - Image-section string literals are passed as their VA (§4).
//  - IDirectDrawSurface methods (§12d, DirectX 5 SDK slot order): +0x8 Release, +0x1c BltFast, +0x44 GetDC,
//    +0x68 ReleaseDC, +0x6c Restore, +0x74 SetColorKey.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { idiv32, irem32, localRef, ult } from "../runtime/mem.js";
import { CDib } from "./classes.ts";
import { sub_469274, sub_46956c, sub_46a378, sub_46ae64, sub_46af0c, sub_46af58, sub_46b2c8, sub_46b340, sub_46c9dc } from "./crt.js";
import { sub_407830, sub_407ce7, sub_407d14 } from "./free_402000.js";
import { sub_437280, sub_437390 } from "./free_433b20.js";
// </imports>

// C437693 has no vtable; its member functions are methods of this class. zeroInit(obj, 'C437693') gives an object its prototype.
export class C437693 {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_414ca0 — PseudoC-result/sub_414ca0.c; ghidra fcn.00414ca0.c; disasm 0x414ca0
    // ABI: ecx = this; plain `ret`; returns eax (the idiv quotient left in eax). Advances the global frame.
    /** Advances the global animation frame modulo the max frame count; returns the wrap quotient. */
    advanceGlobalFrame(): any {
      let eax: any = this.field_0x10;          // 0x414ca3: mov eax, [ecx+0x10]
      eax = (eax + 1) | 0;                // 0x414ca6: inc eax
      // 0x414ca7..0x414ca8: cdq; idiv dword [ecx+0x14] -> eax = quotient, edx = signed remainder
      // (field_0x14: the ctor sets 1 and sub_437950 only raises it.)
      const edx = irem32(eax, this.field_0x14, 0x414ca8);
      eax = idiv32(eax, this.field_0x14, 0x414ca8);
      this.field_0x10 = edx;              // 0x414cab: mov [ecx+0x10], edx
      return eax;                         // 0x414caf: ret
    }

    // Port of sub_414d10 — PseudoC-result/sub_414d10.c; ghidra fcn.00414d10.c; disasm 0x414d10
    // ABI: ecx = this; s0..s3 = clip left/top/right/bottom; ret 0x10. Returns eax = s3 (last value loaded).
    /** Sets the sprite clipping rectangle (left, top, right, bottom). */
    setClipRect(left: any, top: any, right: any, bottom: any): any {
      this.field_0x18 = left | 0;            // 0x414d15..0x414d18: mov eax, [ebp+8]; mov [edx+0x18], eax
      this.field_0x1c = top | 0;            // 0x414d1b..0x414d1e: mov eax, [ebp+0xc]; mov [edx+0x1c], eax
      this.field_0x20 = right | 0;            // 0x414d21..0x414d24: mov eax, [ebp+0x10]; mov [edx+0x20], eax
      this.field_0x24 = bottom | 0;            // 0x414d27..0x414d2a: mov eax, [ebp+0x14]; mov [edx+0x24], eax
      return bottom;                          // 0x414d2e: ret 0x10 (eax = [ebp+0x14])
    }

    // Port of sub_414e30 — PseudoC-result/sub_414e30.c; ghidra fcn.00414e30.c; disasm 0x414e30
    // ABI: ecx = this; s0 = colour key index (byte read); ret 0x4; returns al-only.
    /** Sets the colour-key palette index byte used for transparency. */
    setColorKey(colorKey: any): any {
      const al = colorKey & 0xff;               // 0x414e37: mov al, byte [ebp+8]
      this.field_0x28 = al;               // 0x414e3a..0x414e3d: mov ecx, [ebp-4]; mov byte [ecx+0x28], al
      return al;                          // 0x414e43: ret 0x4 (al = s0 low byte; upper eax bits are stale)
    }

    // Port of sub_437693 — PseudoC-result/sub_437693.c; ghidra fcn.00437693.c; disasm 0x437693
    // CTileSet ctor. ABI: ecx = this; plain `ret`; returns this (0x4376bf: mov eax, edx).
    /** Constructor: zeroes the tile set, frame max 1, colour key 0xf2; returns this. */
    initTileSet(): any {
      const eax = 0;                      // 0x437698: xor eax, eax
      this.field_0x0 = eax;                // 0x43769a: mov [edx], eax
      this.field_0x4 = eax;                // 0x43769c: mov [edx+0x4], eax
      this.field_0x8 = eax;                // 0x43769f: mov [edx+0x8], eax
      this.field_0xc = eax;                // 0x4376a2: mov [edx+0xc], eax
      this.field_0x10 = eax;               // 0x4376a5: mov [edx+0x10], eax
      this.field_0x14 = 1;                 // 0x4376a8: mov dword [edx+0x14], 0x1
      this.field_0x18 = eax;               // 0x4376af: mov [edx+0x18], eax
      this.field_0x1c = eax;               // 0x4376b2: mov [edx+0x1c], eax
      this.field_0x20 = eax;               // 0x4376b5: mov [edx+0x20], eax
      this.field_0x24 = eax;               // 0x4376b8: mov [edx+0x24], eax
      this.field_0x28 = 0xf2;              // 0x4376bb: mov byte [edx+0x28], -0xe (0xf2)
      return this;                         // 0x4376bf: mov eax, edx
    }

    // Port of sub_4376c3 — PseudoC-result/sub_4376c3.c; ghidra fcn.004376c3.c; disasm 0x4376c3
    // CTileSet cleanup. ABI: ecx = this; plain `ret`; eax is whatever the last load / operator delete left
    // (no caller reads it: _abi.json "0 used" at 0x409ad6 and 0x414605). X7: operator delete is a no-op shim and
    // the freed pointers stay in the object.
    /** Destroys all tiles and releases all image surfaces, freeing both pointer arrays. */
    destroyTileSet(): any {
      let eax: any = this.field_0x8;            // 0x4376ce: mov eax, [edi+0x8]
      if (eax !== 0) {                    // 0x4376d1..0x4376d3: test eax, eax; je 0x4376e9
        const tiles = eax;                // 0x4376d5: mov ebx, eax (element pointer into the tile array loaded @0x4376ce)
        let ebx: any = 0;                      // ebx kept as an element index into `tiles`
        let esi: any = 0;                      // 0x4376d7: xor esi, esi
        if (this.field_0xc > esi) {        // 0x4376d9..0x4376dc: cmp [edi+0xc], esi; jg 0x437706 (signed)
          // 0x437706..0x437709: lea ecx, [edi+0xc]; mov [ebp-0x8], ecx (local pointer to the tile count)
          do {
            const ecx = tiles[ebx];       // 0x43770c: mov ecx, [ebx]
            if (ecx !== 0) {              // 0x43770e..0x437710: test ecx, ecx; je 0x437725
              if (ecx !== 0) {            // 0x437712..0x437714: test ecx, ecx; je 0x437725 (redundant second test)
                ecx.destroyTile();          // 0x437716: call 0x4372e0 (CTile dtor body, ecx = tile)
                eax = sub_46af0c(tiles[ebx]); // 0x43771b..0x43771d: push [ebx]; call 0x46af0c (operator delete)
              }
            }
            ebx = ebx + 1;                // 0x437725: add ebx, 0x4
            esi = (esi + 1) | 0;          // 0x437728: inc esi
            // 0x437729..0x437730: mov ecx, [ebp-0x8]; mov ecx, [ecx]; cmp ecx, esi; jg 0x43770c (signed)
          } while (this.field_0xc > esi);
          // 0x437732: jmp 0x4376de
        }
        eax = sub_46af0c(this.field_0x8);  // 0x4376de..0x4376e1: push [edi+0x8]; call 0x46af0c (operator delete)
      }
      if (this.field_0x0 !== 0) {          // 0x4376e9..0x4376ec: cmp dword [edi], 0x0; je 0x4376ff
        eax = 0;                          // 0x4376ee: xor eax, eax
        if (this.field_0x4 > eax) {        // 0x4376f0..0x4376f3: cmp [edi+0x4], eax; jg 0x437734 (signed)
          // 0x437734..0x437737: lea ecx, [edi+0x4]; mov [ebp-0x4], ecx (local pointer to the image count)
          let ebx: any = eax;                  // 0x43773a: mov ebx, eax (byte offset into the image array)
          do {
            const esi = this.field_0x0[ebx >> 2]; // 0x43773c..0x43773e: mov ecx, [edi]; mov esi, [ecx+ebx]
            if (esi !== 0) {              // 0x437741..0x437743: test esi, esi; je 0x43774b
              // 0x437745..0x437748: push esi; mov ecx, [esi]; call [ecx+0x8] (IDirectDrawSurface::Release)
              eax = esi.release();
            }
            ebx = (ebx + 4) | 0;          // 0x43774b: add ebx, 0x4
            // 0x43774e..0x437758: mov ecx, [ebp-0x4]; mov ecx, [ecx]; shl ecx, 0x2; cmp ecx, ebx; jg 0x43773c (signed)
          } while ((this.field_0x4 << 2) > ebx);
          // 0x43775a: jmp 0x4376f5
        }
        eax = sub_46af0c(this.field_0x0);  // 0x4376f5..0x4376f7: push [edi]; call 0x46af0c (operator delete)
      }
      return eax;                         // 0x437705: ret
    }

    // Port of sub_437780 — PseudoC-result/sub_437780.c; ghidra fcn.00437780.c; disasm 0x437780
    // Draw sprite. ABI: ecx = this; s0 = tile index, s1 = x (centre), s2 = y (bottom), s3 = frame (-1 → global
    // frame field_0x10); ret 0x10. Clips against field_0x18..field_0x24 and BltFasts onto the surface returned by
    // sub_41ab62(APP). The CTile getters leave ecx unchanged, so every getter call without a reload of ecx
    // (0x4377d7, 0x4377e1 ... 0x437868) still receives the tile (ebx).
    /** Blits a tile frame (-1 = global frame) centred at x, bottom at y, clipped to the clip rect. */
    drawSprite(tileIndex: any, centerX: any, bottomY: any, frame: any): any {
      let edi: any = centerX | 0;                   // 0x43778b: mov edi, [ebp+0xc]
      let arg_y: any = bottomY | 0;                 // [ebp+0x10] (written below)
      let arg_frame: any = frame | 0;             // [ebp+0x14] (written below)
      // [ebp-0x10] left, [ebp-0xc] top, [ebp-0x8] right, [ebp-0x4] bottom: a RECT (its address is pushed @0x4378c7)
      const rect = zeroInit({}, 'W32_RECT'); // §12d; every field is written before the BltFast reads it
      // 0x43778e..0x437799: mov ecx, [0x477994]; call 0x41ab62; mov [ebp-0x18], eax
      const var_18 = G.data_477994.getBackBuffer();
      // 0x43779c..0x4377a2: mov ecx, [ebp+8]; mov edx, [esi+0x8]; mov ebx, [edx+4*ecx]
      const ebx = this.field_0x8[tileIndex];
      let eax: any = ebx.getImageIndex();          // 0x4377a5..0x4377a7: mov ecx, ebx; call 0x437331 (image index)
      const var_14 = this.field_0x0[eax];  // 0x4377ac..0x4377b1: mov ecx, [esi]; mov ecx, [ecx+4*eax]; mov [ebp-0x14], ecx
      if (arg_frame === -1) {             // 0x4377b4..0x4377b8: cmp dword [ebp+0x14], -0x1; jne 0x4377ee
        rect.field_0x0 = ebx.getFrameX(this.field_0x10); // 0x4377ba..0x4377c4: push [esi+0x10]; mov ecx, ebx; call 0x437353
        eax = ebx.getWidth();            // 0x4377c7..0x4377c9: mov ecx, ebx; call 0x437310
        rect.field_0x8 = (eax + rect.field_0x0) | 0; // 0x4377ce..0x4377d1: add eax, [ebp-0x10]; mov [ebp-0x8], eax
        rect.field_0x4 = ebx.getFrameY(this.field_0x10); // 0x4377d4..0x4377dc: push [esi+0x10]; call 0x437370
        eax = ebx.getHeight();            // 0x4377df..0x4377e1: mov ecx, ebx; call 0x437320
        rect.field_0xc = (eax + rect.field_0x4) | 0; // 0x4377e6..0x4377e9: add eax, [ebp-0xc]; mov [ebp-0x4], eax
        // 0x4377ec: jmp 0x437833
      } else {
        eax = ebx.getFrameCount();            // 0x4377ee..0x4377f0: mov ecx, ebx; call 0x437342 (frame count)
        if (!(eax > arg_frame)) {         // 0x4377f5..0x4377f8: cmp eax, [ebp+0x14]; jg 0x437801 (signed)
          arg_frame = 0;                  // 0x4377fa: mov dword [ebp+0x14], 0x0
        }
        rect.field_0x0 = ebx.getFrameX(arg_frame); // 0x437801..0x437806: push [ebp+0x14]; mov ecx, ebx; call 0x437353
        eax = ebx.getWidth();            // 0x43780e..0x437810: mov ecx, ebx; call 0x437310
        rect.field_0x8 = (eax + rect.field_0x0) | 0; // 0x437815..0x437818: add eax, [ebp-0x10]; mov [ebp-0x8], eax
        rect.field_0x4 = ebx.getFrameY(arg_frame); // 0x43781b..0x437823: push [ebp+0x14]; call 0x437370
        eax = ebx.getHeight();            // 0x437826..0x437828: mov ecx, ebx; call 0x437320
        rect.field_0xc = (eax + rect.field_0x4) | 0; // 0x43782d..0x437830: add eax, [ebp-0xc]; mov [ebp-0x4], eax
      }
      eax = ebx.getWidth();              // 0x437833..0x437835: mov ecx, ebx; call 0x437310 (width)
      // 0x43783a..0x43783f: cdq; sub eax, edx; sar eax; sub edi, eax  (x -= width / 2, signed, toward zero)
      eax = (eax - (eax >> 31)) >> 1;
      edi = (edi - eax) | 0;
      eax = ebx.getHeight();              // 0x437841: call 0x437320 (height; ecx still = ebx)
      arg_y = (arg_y - eax) | 0;          // 0x437846: sub dword [ebp+0x10], eax
      let edx: any = this.field_0x20;           // 0x437849: mov edx, [esi+0x20]
      if (edx < edi) {                    // 0x43784c..0x43784e: cmp edx, edi; jl 0x4378dd (signed)
        return eax;                       // 0x4378dd..0x4378e3: ret 0x10 (eax = height)
      }
      eax = ebx.getWidth();              // 0x437854: call 0x437310 (ecx still = ebx)
      eax = (eax + edi) | 0;              // 0x437859: add eax, edi
      if (eax < this.field_0x18) {         // 0x43785b..0x43785e: cmp eax, [esi+0x18]; jl 0x4378dd (signed)
        return eax;                       // 0x4378dd..0x4378e3: ret 0x10
      }
      edx = this.field_0x24;               // 0x437860: mov edx, [esi+0x24]
      if (edx < arg_y) {                  // 0x437863..0x437866: cmp edx, [ebp+0x10]; jl 0x4378dd (signed)
        return eax;                       // 0x4378dd..0x4378e3: ret 0x10
      }
      eax = ebx.getHeight();              // 0x437868: call 0x437320 (ecx still = ebx)
      eax = (eax + arg_y) | 0;            // 0x43786d: add eax, [ebp+0x10]
      if (eax < this.field_0x1c) {         // 0x437870..0x437873: cmp eax, [esi+0x1c]; jl 0x4378dd (signed)
        return eax;                       // 0x4378dd..0x4378e3: ret 0x10
      }
      let ecx: any = this.field_0x18;           // 0x437875: mov ecx, [esi+0x18]
      if (ecx > edi) {                    // 0x437878..0x43787a: cmp ecx, edi; jle 0x437885 (signed)
        eax = (ecx - edi) | 0;            // 0x43787c..0x43787e: mov eax, ecx; sub eax, edi
        edi = (edi + eax) | 0;            // 0x437880: add edi, eax
        rect.field_0x0 = (rect.field_0x0 + eax) | 0; // 0x437882: add [ebp-0x10], eax
      }
      eax = rect.field_0x8;               // 0x437885: mov eax, [ebp-0x8]
      eax = (eax - rect.field_0x0) | 0;   // 0x437888: sub eax, [ebp-0x10]
      eax = (eax + edi) | 0;              // 0x43788b: add eax, edi
      ecx = this.field_0x20;               // 0x43788d: mov ecx, [esi+0x20]
      if (eax > ecx) {                    // 0x437890..0x437892: cmp eax, ecx; jle 0x43789b (signed)
        edx = (eax - ecx) | 0;            // 0x437894..0x437896: mov edx, eax; sub edx, ecx
        rect.field_0x8 = (rect.field_0x8 - edx) | 0; // 0x437898: sub [ebp-0x8], edx
      }
      ecx = this.field_0x1c;               // 0x43789b: mov ecx, [esi+0x1c]
      if (ecx > arg_y) {                  // 0x43789e..0x4378a1: cmp ecx, [ebp+0x10]; jle 0x4378ae (signed)
        eax = (ecx - arg_y) | 0;          // 0x4378a3..0x4378a5: mov eax, ecx; sub eax, [ebp+0x10]
        arg_y = (arg_y + eax) | 0;        // 0x4378a8: add [ebp+0x10], eax
        rect.field_0x4 = (rect.field_0x4 + eax) | 0; // 0x4378ab: add [ebp-0xc], eax
      }
      eax = rect.field_0xc;               // 0x4378ae: mov eax, [ebp-0x4]
      eax = (eax - rect.field_0x4) | 0;   // 0x4378b1: sub eax, [ebp-0xc]
      eax = (eax + arg_y) | 0;            // 0x4378b4: add eax, [ebp+0x10]
      ecx = this.field_0x24;               // 0x4378b7: mov ecx, [esi+0x24]
      if (eax > ecx) {                    // 0x4378ba..0x4378bc: cmp eax, ecx; jle 0x4378c5 (signed)
        edx = (eax - ecx) | 0;            // 0x4378be..0x4378c0: mov edx, eax; sub edx, ecx
        rect.field_0xc = (rect.field_0xc - edx) | 0; // 0x4378c2: sub [ebp-0x4], edx
      }
      // 0x4378c5..0x4378da: push 0x11 (DDBLTFAST_SRCCOLORKEY|DDBLTFAST_WAIT); push &rect; push [ebp-0x14];
      // push [ebp+0x10]; push edi; push [ebp-0x18]; call [[ebp-0x18]+0x1c] (IDirectDrawSurface::BltFast)
      eax = var_18.bltFast(edi, arg_y, var_14, rect, 0x11);
      return eax;                         // 0x4378dd..0x4378e3: ret 0x10
    }

    // Port of sub_437910 — PseudoC-result/sub_437910.c; ghidra fcn.00437910.c; disasm 0x437910
    // Frame count of a tile. ABI: ecx = this; s0 = tile index; ret 0x4; returns sub_437342's eax.
    /** Returns a tile's frame count, logging and using tile 0 if the index is out of range. */
    getTileFrameCount(tileIndex: any): any {
      let ebx: any = tileIndex | 0;                   // 0x437917: mov ebx, [ebp+8]
      const ecx = this.field_0xc;          // 0x43791a: mov ecx, [esi+0xc]
      if (!(ecx > ebx)) {                 // 0x43791d..0x43791f: cmp ecx, ebx; jg 0x43793e (signed)
        sub_437280(0x488d56, ebx);        // 0x437921..0x437927: push ebx; push 0x488d56 "Too big icon number"; call 0x437280
        sub_437280(0x488d46, this.field_0xc); // 0x43792c..0x437934: push [esi+0xc]; push 0x488d46 "Max icon number"; call 0x437280
        ebx = 0;                          // 0x437939: xor ebx, ebx
      }
      // 0x43793e..0x437944: mov ecx, [esi+0x8]; mov ecx, [ecx+4*ebx]; call 0x437342
      return this.field_0x8[ebx].getFrameCount();
    }

    // Port of sub_437950 — PseudoC-result/sub_437950.c; ghidra fcn.00437950.c; disasm 0x437950
    // Load the tile file. ABI: ecx = this; s0 = file name (char*); ret 0x4. Returns 0 on success or an error code
    // (1..0xf). Error messages go to lc.err through sub_437280(text, lineNo).
    /** Loads the tile definition file and its images; returns 0 on success or an error code. */
    loadTileFile(fileName: any): any {
      let edi: any = this;                     // 0x43795c: mov edi, ecx
      const var_24 = zeroInit({}, 'CDib'); // [ebp-0x24] stack CDib (decision X2 for stack-local structs)
      const var_530 = new Int8Array(0x400); // char [ebp-0x530..ebp-0x131] line buffer (stack, uninitialised)
      const var_130 = new Int8Array(0x100); // char [ebp-0x130..ebp-0x31] file name buffer (stack, uninitialised)
      var_24.initDib();                 // 0x43795e..0x437961: lea ecx, [ebp-0x24]; call 0x407d50 (CDib ctor)
      // 0x437966..0x437971: mov ecx, [0x477994]; call 0x407820; mov [ebp-0x1c], eax (IDirectDraw*)
      const var_1c = G.data_477994.getDirectDraw();
      // 0x437974..0x43797c: push 0x488d6a "r"; push [ebp+8]; call 0x46af58 (fopen)
      const var_534 = sub_46af58(fileName, 0x488d6a);
      if (!var_534) {                     // 0x437984..0x43798c: test eax, eax; mov [ebp-0x534], eax; jne 0x4379c9
        // 0x43798e..0x43799d: push [ebp+8]; push 0x488d6c "File %s do not open!"; push &buf; call 0x46956c (sprintf)
        sub_46956c(var_530, 0x488d6c, fileName);
        sub_437280(var_530, 0);           // 0x4379a2..0x4379ab: push 0; push &buf; call 0x437280
        var_24.destructDib();               // 0x4379b0..0x4379b3: lea ecx, [ebp-0x24]; call 0x407d73 (CDib dtor)
        return 1;                         // 0x4379bb: mov eax, 0x1
      }
      // 0x4379c9..0x4379db: push [ebp-0x534]; push 0x3e8; push &buf; call 0x46b2c8 (fgets)
      if (!sub_46b2c8(var_530, 0x3e8, var_534)) { // 0x4379e3..0x4379e5: test eax, eax; je 0x437b08
        sub_46ae64(var_534);              // 0x437b08..0x437b0e: push [ebp-0x534]; call 0x46ae64 (fclose)
        sub_46956c(var_530, 0x488d81);    // 0x437b13..0x437b1f: push 0x488d81 "Can't read first line (image count)!"; push &buf; call 0x46956c
        sub_437280(var_530, 0);           // 0x437b24..0x437b2d: push 0; push &buf; call 0x437280
        var_24.destructDib();               // 0x437b32..0x437b35: lea ecx, [ebp-0x24]; call 0x407d73
        return 2;                         // 0x437b3d: mov eax, 0x2
      }
      let eax: any = sub_46b340(var_530);      // 0x4379eb..0x4379f2: push &buf; call 0x46b340 (atol)
      // 0x4379f7..0x4379fa: lea ecx, [edi+0x4]; mov [ecx], eax; 0x437a02: mov [ebp-0x8], ecx
      edi.field_0x4 = eax | 0;
      if (eax < 1) {                      // 0x4379ff..0x437a05: cmp eax, 0x1; jl 0x437b4b (signed)
        sub_46ae64(var_534);              // 0x437b4b..0x437b51: push [ebp-0x534]; call 0x46ae64 (fclose)
        // 0x437b56..0x437b65: push [edi+0x4]; push 0x488da6 "Image count is wrong (%ld)!"; push &buf; call 0x46956c
        sub_46956c(var_530, 0x488da6, edi.field_0x4);
        sub_437280(var_530, 0);           // 0x437b6a..0x437b73: push 0; push &buf; call 0x437280
        var_24.destructDib();               // 0x437b78..0x437b7b: lea ecx, [ebp-0x24]; call 0x407d73
        return 3;                         // 0x437b83: mov eax, 0x3
      }
      // 0x437a0b..0x437a11: mov eax, [ecx]; shl eax, 0x2; push eax; call 0x46a378 (operator new)
      // operator new(n) @0x437a11: raw buffer (§12c) of field_0x4 surface pointers; zero-filled (X2).
      // UNVERIFIED: an image count whose `count << 2` overflows is not modelled (new Array of the count is used).
      const var_28 = new Array(edi.field_0x4).fill(0); // 0x437a1b: mov [ebp-0x28], eax
      if (!var_28) {                      // 0x437a19..0x437a1e: test eax, eax; je 0x437b91
        sub_46ae64(var_534);              // 0x437b91..0x437b97: push [ebp-0x534]; call 0x46ae64 (fclose)
        sub_46956c(var_530, 0x488dc2);    // 0x437b9c..0x437ba8: push 0x488dc2 "Can't allocate memory to images!"; push &buf; call 0x46956c
        sub_437280(var_530, 0);           // 0x437bad..0x437bb6: push 0; push &buf; call 0x437280
        var_24.destructDib();               // 0x437bbb..0x437bbe: lea ecx, [ebp-0x24]; call 0x407d73
        return 4;                         // 0x437bc6: mov eax, 0x4
      }
      edi.field_0x0 = var_28;             // 0x437a24: mov [edi], eax
      let ebx: any = 0;                        // 0x437a26: xor ebx, ebx
      if (edi.field_0x4 > ebx) {          // 0x437a28..0x437a2d: mov ecx, [ebp-0x8]; cmp [ecx], ebx; jle 0x437a43 (signed)
        let edx: any = 0;                      // 0x437a2f..0x437a31: mov esi, ecx; mov edx, eax (element pointer; kept as index)
        do {
          var_28[edx] = 0;                // 0x437a33: mov dword [edx], 0x0
          edx = edx + 1;                  // 0x437a39: add edx, 0x4
          ebx = (ebx + 1) | 0;            // 0x437a3c: inc ebx
          // 0x437a3d..0x437a41: mov ecx, [esi]; cmp ecx, ebx; jg 0x437a33 (signed)
        } while (edi.field_0x4 > ebx);
      }
      let var_30: any = 1;                     // 0x437a43: mov dword [ebp-0x30], 0x1 (line number for lc.err)
      ebx = 0;                            // 0x437a4a: xor ebx, ebx
      if (edi.field_0x4 > ebx) {          // 0x437a4c..0x437a4f: cmp [edi+0x4], ebx; jg 0x437bd4 (signed)
        // 0x437bd4..0x437bd7: lea ecx, [edi+0x4]; mov [ebp-0x18], ecx
        let var_14: any = 0;                   // 0x437bda..0x437bdd: mov ecx, [ebp-0x28]; mov [ebp-0x14], ecx (slot pointer; kept as index)
        do {
          // 0x437be0..0x437bf2: push [ebp-0x534]; push 0x3e8; push &buf; call 0x46b2c8 (fgets)
          if (!sub_46b2c8(var_530, 0x3e8, var_534)) { // 0x437bfa..0x437bfc: test eax, eax; je 0x437e52
            sub_46ae64(var_534);          // 0x437e52..0x437e58: push [ebp-0x534]; call 0x46ae64 (fclose)
            sub_46956c(var_530, 0x488e37); // 0x437e5d..0x437e69: push 0x488e37 "Can't read line!"; push &buf; call 0x46956c
            sub_437280(var_530, var_30);  // 0x437e6e..0x437e78: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x437e7d..0x437e80: lea ecx, [ebp-0x24]; call 0x407d73
            return 5;                     // 0x437e88: mov eax, 0x5
          }
          eax = sub_469274(var_530);      // 0x437c02..0x437c09: push &buf; call 0x469274 (strlen)
          if (ult(eax, 7)) {              // 0x437c11..0x437c14: cmp eax, 0x7; jb 0x437e96 (unsigned)
            sub_46ae64(var_534);          // 0x437e96..0x437e9c: push [ebp-0x534]; call 0x46ae64 (fclose)
            sub_46956c(var_530, 0x488e48); // 0x437ea1..0x437ead: push 0x488e48 "Line is too short!"; push &buf; call 0x46956c
            sub_437280(var_530, var_30);  // 0x437eb2..0x437ebc: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x437ec1..0x437ec4: lea ecx, [ebp-0x24]; call 0x407d73
            return 6;                     // 0x437ecc: mov eax, 0x6
          }
          sub_46956c(var_130, 0x488de3);  // 0x437c1a..0x437c26: push 0x488de3 "Pics\"; push &name; call 0x46956c
          // 0x437c2e..0x437c3c: push &[ebp-0x12b] (name + 5); push &buf; call 0x437390 (copy file-name token)
          if (!sub_437390(var_530, var_130.subarray(5))) { // 0x437c44..0x437c46: test eax, eax; je 0x437eda
            sub_46ae64(var_534);          // 0x437eda..0x437ee0: push [ebp-0x534]; call 0x46ae64 (fclose)
            sub_46956c(var_530, 0x488e5b); // 0x437ee5..0x437ef1: push 0x488e5b "Can't find file name!"; push &buf; call 0x46956c
            sub_437280(var_530, var_30);  // 0x437ef6..0x437f00: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x437f05..0x437f08: lea ecx, [ebp-0x24]; call 0x407d73
            return 7;                     // 0x437f10: mov eax, 0x7
          }
          // 0x437c4c..0x437c5a: push 0; push 0; push &name; push [ebp-0x1c]; call 0x407830 (load bitmap surface)
          const esi = sub_407830(var_1c, var_130, 0, 0);
          if (!esi) {                     // 0x437c62..0x437c66: mov esi, eax; test esi, esi; je 0x437f1e
            // (no fclose on this path in the original)
            sub_437280(0x488e71, 0);      // 0x437f1e..0x437f25: push 0; push 0x488e71 "Couldn't load surface"; call 0x437280
            var_24.destructDib();           // 0x437f2a..0x437f2d: lea ecx, [ebp-0x24]; call 0x407d73
            return 9;                     // 0x437f35: mov eax, 0x9
          }
          if (ebx === 0x34) {             // 0x437c6c..0x437c6f: cmp ebx, 0x34; je 0x437f5f
            sub_407ce7(esi, 0x4a374f);    // 0x437f5f..0x437f65: push 0x4a374f (immediate COLORREF, _globals.md); push esi; call 0x407ce7
          } else if (ebx === 0x35) {      // 0x437c75..0x437c78: cmp ebx, 0x35; je 0x437c94
            sub_407ce7(esi, -1);          // 0x437c94..0x437c97: push -0x1; push esi; call 0x407ce7
          } else if (ebx === 0x14) {      // 0x437c7a..0x437c7d: cmp ebx, 0x14; je 0x437f43
            eax = sub_407d14(esi, 4, 0);  // 0x437f43..0x437f48: push 0; push 0x4; push esi; call 0x407d14 (GetPixel(4,0))
            sub_407ce7(esi, eax);         // 0x437f50..0x437f52: push eax; push esi; call 0x407ce7
          } else if (ebx === 0) {         // 0x437c83..0x437c85: test ebx, ebx; je 0x437f5f
            sub_407ce7(esi, 0x4a374f);    // 0x437f5f..0x437f65: push 0x4a374f; push esi; call 0x407ce7
          } else if (ebx === 0x24) {      // 0x437c8b..0x437c8e: cmp ebx, 0x24; je 0x437f5f
            sub_407ce7(esi, 0x4a374f);    // 0x437f5f..0x437f65: push 0x4a374f; push esi; call 0x407ce7
          } else {
            sub_407ce7(esi, -1);          // 0x437c94..0x437c97: push -0x1; push esi; call 0x407ce7
          }
          var_28[var_14] = esi;           // 0x437c9f..0x437ca2: mov ecx, [ebp-0x14]; mov [ecx], esi
          var_30 = (var_30 + 1) | 0;      // 0x437ca4: inc dword [ebp-0x30]
          var_14 = var_14 + 1;            // 0x437ca7: add dword [ebp-0x14], 0x4
          ebx = (ebx + 1) | 0;            // 0x437cab: inc ebx
          // 0x437cac..0x437cb3: mov ecx, [ebp-0x18]; mov ecx, [ecx]; cmp ecx, ebx; jg 0x437be0 (signed)
        } while (edi.field_0x4 > ebx);
        // 0x437cb9: jmp 0x437a55
      }
      // 0x437a55..0x437a67: push [ebp-0x534]; push 0x3e8; push &buf; call 0x46b2c8 (fgets)
      if (!sub_46b2c8(var_530, 0x3e8, var_534)) { // 0x437a6f..0x437a71: test eax, eax; je 0x437cbe
        sub_46ae64(var_534);              // 0x437cbe..0x437cc4: push [ebp-0x534]; call 0x46ae64 (fclose)
        sub_46956c(var_530, 0x488de9);    // 0x437cc9..0x437cd5: push 0x488de9 "Can't read tile count!"; push &buf; call 0x46956c
        sub_437280(var_530, var_30);      // 0x437cda..0x437ce4: push [ebp-0x30]; push &buf; call 0x437280
        var_24.destructDib();               // 0x437ce9..0x437cec: lea ecx, [ebp-0x24]; call 0x407d73
        return 2;                         // 0x437cf4: mov eax, 0x2
      }
      eax = sub_46c9dc(var_530);          // 0x437a77..0x437a7e: push &buf; call 0x46c9dc (atoi)
      // 0x437a83..0x437a86: lea ecx, [edi+0xc]; mov [ecx], eax; 0x437a92: mov [ebp-0x4], ecx
      edi.field_0xc = eax | 0;
      if (eax < 2) {                      // 0x437a8b..0x437a95: mov edx, 0x2; cmp eax, edx; jl 0x437d02 (signed)
        sub_46ae64(var_534);              // 0x437d02..0x437d08: push [ebp-0x534]; call 0x46ae64 (fclose)
        // 0x437d0d..0x437d1c: push [edi+0xc]; push 0x488e00 "Tile count is wrong (%ld)!"; push &buf; call 0x46956c
        sub_46956c(var_530, 0x488e00, edi.field_0xc);
        sub_437280(var_530, var_30);      // 0x437d21..0x437d2b: push [ebp-0x30]; push &buf; call 0x437280
        var_24.destructDib();               // 0x437d30..0x437d33: lea ecx, [ebp-0x24]; call 0x407d73
        return 0xa;                       // 0x437d3b: mov eax, 0xa
      }
      // 0x437a9b..0x437aa9: mov eax, [ecx]; shl eax, 0x2; push eax; call 0x46a378 (operator new); mov [edi+0x8], eax
      // operator new(n) @0x437aa1: raw buffer (§12c) of field_0xc CTile pointers; zero-filled (X2).
      // UNVERIFIED: a tile count whose `count << 2` overflows is not modelled (new Array of the count is used).
      edi.field_0x8 = new Array(edi.field_0xc).fill(0);
      if (!edi.field_0x8) {               // 0x437aac..0x437aae: test eax, eax; je 0x437d49
        sub_46ae64(var_534);              // 0x437d49..0x437d4f: push [ebp-0x534]; call 0x46ae64 (fclose)
        sub_46956c(var_530, 0x488e1b);    // 0x437d54..0x437d60: push 0x488e1b "Can't allocate memory tile!"; push &buf; call 0x46956c
        sub_437280(var_530, var_30);      // 0x437d65..0x437d6f: push [ebp-0x30]; push &buf; call 0x437280
        var_24.destructDib();               // 0x437d74..0x437d77: lea ecx, [ebp-0x24]; call 0x407d73
        return 0xb;                       // 0x437d7f: mov eax, 0xb
      }
      let ecx: any = 0;                        // 0x437ab4..0x437ab7: mov eax, [ebp-0x4]; xor ecx, ecx
      if (edi.field_0xc > ecx) {          // 0x437ab9..0x437abb: cmp [eax], ecx; jle 0x437ad9 (signed)
        // 0x437abd..0x437ac0: lea esi, [edi+0x8]; mov edx, eax
        ebx = ecx;                        // 0x437ac2: mov ebx, ecx (byte offset into the tile array)
        do {
          edi.field_0x8[ebx >> 2] = 0;    // 0x437ac4..0x437ac6: mov ecx, [esi]; mov dword [ecx+ebx], 0x0
          ebx = (ebx + 4) | 0;            // 0x437acd: add ebx, 0x4
          // 0x437ad0..0x437ad7: mov ecx, [edx]; shl ecx, 0x2; cmp ecx, ebx; jg 0x437ac4 (signed)
        } while ((edi.field_0xc << 2) > ebx);
      }
      var_30 = (var_30 + 1) | 0;          // 0x437ad9: inc dword [ebp-0x30]
      eax = 0;                            // 0x437adc: xor eax, eax
      if (edi.field_0xc > eax) {          // 0x437ade..0x437ae1: cmp [edi+0xc], eax; jg 0x437d8d (signed)
        const ebx_this = edi;             // 0x437d8d: lea ebx, [edi+0x8] (ebx -> this->field_0x8)
        // 0x437d90..0x437d93: lea ecx, [edi+0x14]; mov [ebp-0x10], ecx (-> this->field_0x14)
        // 0x437d96..0x437d99: lea ecx, [edi+0xc]; mov [ebp-0xc], ecx (-> this->field_0xc)
        // edi is reused for the new tile below; the CTileSet is reached only through these three pointers.
        let esi: any = eax;                    // 0x437d9c: mov esi, eax (byte offset into the tile array)
        do {
          // 0x437d9e..0x437db0: push [ebp-0x534]; push 0x3e8; push &buf; call 0x46b2c8 (fgets)
          if (!sub_46b2c8(var_530, 0x3e8, var_534)) { // 0x437db8..0x437dba: test eax, eax; je 0x437f72
            sub_46ae64(var_534);          // 0x437f72..0x437f78: push [ebp-0x534]; call 0x46ae64 (fclose)
            sub_46956c(var_530, 0x488e87); // 0x437f7d..0x437f89: push 0x488e87 "Can't read tile line!"; push &buf; call 0x46956c
            sub_437280(var_530, var_30);  // 0x437f8e..0x437f98: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x437f9d..0x437fa0: lea ecx, [ebp-0x24]; call 0x407d73
            return 0xc;                   // 0x437fa8: mov eax, 0xc
          }
          eax = sub_469274(var_530);      // 0x437dc0..0x437dc7: push &buf; call 0x469274 (strlen)
          if (ult(eax, 0xc)) {            // 0x437dcf..0x437dd2: cmp eax, 0xc; jb 0x437fb6 (unsigned)
            sub_46ae64(var_534);          // 0x437fb6..0x437fbc: push [ebp-0x534]; call 0x46ae64 (fclose)
            sub_46956c(var_530, 0x488e9d); // 0x437fc1..0x437fcd: push 0x488e9d "Tile line is too short!"; push &buf; call 0x46956c
            sub_437280(var_530, var_30);  // 0x437fd2..0x437fdc: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x437fe1..0x437fe4: lea ecx, [ebp-0x24]; call 0x407d73
            return 0xd;                   // 0x437fec: mov eax, 0xd
          }
          edi = sub_46a378(0x18);         // 0x437dd8..0x437de2: push 0x18; call 0x46a378 (operator new); mov edi, eax
          zeroInit(edi, 'CTile');         // decision X2: new memory is zero-filled
          if (edi !== 0) {                // 0x437de4..0x437de6: test edi, edi; je 0x437df1
            edi = edi.initTile();        // 0x437de8..0x437def: mov ecx, edi; call 0x4372c0 (CTile ctor); mov edi, eax
          }
          ebx_this.field_0x8[esi >> 2] = edi; // 0x437df1..0x437df3: mov ecx, [ebx]; mov [ecx+esi], edi
          if (edi === 0) {                // 0x437df6..0x437df8: test edi, edi; je 0x437ffa
            sub_46ae64(var_534);          // 0x437ffa..0x438000: push [ebp-0x534]; call 0x46ae64 (fclose)
            sub_46956c(var_530, 0x488eb5); // 0x438005..0x438011: push 0x488eb5 "Memory allocation to tile failed!"; push &buf; call 0x46956c
            sub_437280(var_530, var_30);  // 0x438016..0x438020: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x438025..0x438028: lea ecx, [ebp-0x24]; call 0x407d73
            return 0xe;                   // 0x438030: mov eax, 0xe
          }
          // 0x437dfe..0x437e07: push &buf; mov ecx, edi; call 0x437450 (parse tile line)
          const var_2c = edi.parseTileLine(var_530); // 0x437e0e: mov [ebp-0x2c], eax
          if (var_2c !== 0) {             // 0x437e0c..0x437e11: test eax, eax; jne 0x43803e
            sub_46ae64(var_534);          // 0x43803e..0x438044: push [ebp-0x534]; call 0x46ae64 (fclose)
            // 0x438049..0x438058: push [ebp-0x2c]; push 0x488ed7 "Tile loading failed (%ld)!"; push &buf; call 0x46956c
            sub_46956c(var_530, 0x488ed7, var_2c);
            sub_437280(var_530, var_30);  // 0x43805d..0x438067: push [ebp-0x30]; push &buf; call 0x437280
            var_24.destructDib();           // 0x43806c..0x43806f: lea ecx, [ebp-0x24]; call 0x407d73
            return 0xf;                   // 0x438077: mov eax, 0xf
          }
          // 0x437e17..0x437e1c: mov ecx, [ebx]; mov ecx, [ecx+esi]; call 0x437342 (frame count)
          eax = ebx_this.field_0x8[esi >> 2].getFrameCount();
          if (eax > ebx_this.field_0x14) { // 0x437e21..0x437e26: mov ecx, [ebp-0x10]; cmp eax, [ecx]; jle 0x437e37 (signed)
            // 0x437e28..0x437e35: mov edx, [ebx]; mov ecx, [edx+esi]; call 0x437342; mov ecx, [ebp-0x10]; mov [ecx], eax
            ebx_this.field_0x14 = ebx_this.field_0x8[esi >> 2].getFrameCount();
          }
          var_30 = (var_30 + 1) | 0;      // 0x437e37: inc dword [ebp-0x30]
          esi = (esi + 4) | 0;            // 0x437e3a: add esi, 0x4
          // 0x437e3d..0x437e47: mov ecx, [ebp-0xc]; mov ecx, [ecx]; shl ecx, 0x2; cmp ecx, esi; jg 0x437d9e (signed)
        } while ((ebx_this.field_0xc << 2) > esi);
        // 0x437e4d: jmp 0x437ae7
      }
      sub_46ae64(var_534);                // 0x437ae7..0x437aed: push [ebp-0x534]; call 0x46ae64 (fclose)
      var_24.destructDib();                 // 0x437af2..0x437af5: lea ecx, [ebp-0x24]; call 0x407d73
      return 0;                           // 0x437afd: xor eax, eax
    }

    // Port of sub_438085 — PseudoC-result/sub_438085.c; ghidra fcn.00438085.c; disasm 0x438085
    // Reload the image bitmaps into the existing surfaces. ABI: ecx = this; s0 = tile file name (char*); ret 0x4.
    // Returns 0 on success or an error code (1, 2, 5..8). The first line (image count) is read but not parsed.
    /** Re-reads the tile file's image list and redraws each bitmap into its existing surface. */
    reloadTileImages(fileName: any): any {
      let ebx: any = this;                     // 0x438091: mov ebx, ecx
      const var_1c = zeroInit({}, 'CDib'); // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      const var_520 = new Int8Array(0x400); // char [ebp-0x520..ebp-0x121] line buffer (stack, uninitialised)
      const var_120 = new Int8Array(0x100); // char [ebp-0x120..ebp-0x21] file name buffer (stack, uninitialised)
      var_1c.initDib();                 // 0x438093..0x438096: lea ecx, [ebp-0x1c]; call 0x407d50 (CDib ctor)
      G.data_477994.getDirectDraw();          // 0x43809b..0x4380a1: mov ecx, [0x477994]; call 0x407820 (result unused)
      // 0x4380a6..0x4380ae: push 0x488ef2 "r"; push [ebp+8]; call 0x46af58 (fopen)
      const var_524 = sub_46af58(fileName, 0x488ef2);
      if (!var_524) {                     // 0x4380b6..0x4380be: test eax, eax; mov [ebp-0x524], eax; jne 0x4380fb
        // 0x4380c0..0x4380cf: push [ebp+8]; push 0x488ef4 "File %s do not open!"; push &buf; call 0x46956c (sprintf)
        sub_46956c(var_520, 0x488ef4, fileName);
        sub_437280(var_520, 0);           // 0x4380d4..0x4380dd: push 0; push &buf; call 0x437280
        var_1c.destructDib();               // 0x4380e2..0x4380e5: lea ecx, [ebp-0x1c]; call 0x407d73 (CDib dtor)
        return 1;                         // 0x4380ed: mov eax, 0x1
      }
      // 0x4380fb..0x43810d: push [ebp-0x524]; push 0x3e8; push &buf; call 0x46b2c8 (fgets)
      if (!sub_46b2c8(var_520, 0x3e8, var_524)) { // 0x438115..0x438117: test eax, eax; je 0x43814a
        sub_46ae64(var_524);              // 0x43814a..0x438150: push [ebp-0x524]; call 0x46ae64 (fclose)
        sub_46956c(var_520, 0x488f09);    // 0x438155..0x438161: push 0x488f09 "Can't read first line (image count)!"; push &buf; call 0x46956c
        sub_437280(var_520, 0);           // 0x438166..0x43816f: push 0; push &buf; call 0x437280
        var_1c.destructDib();               // 0x438174..0x438177: lea ecx, [ebp-0x1c]; call 0x407d73
        return 2;                         // 0x43817f: mov eax, 0x2
      }
      let var_20: any = 1;                     // 0x438119: mov dword [ebp-0x20], 0x1 (line number for lc.err)
      const eax = ebx.field_0x0;          // 0x438120: mov eax, [ebx]
      let esi: any = 0;                        // 0x438122: xor esi, esi
      if (ebx.field_0x4 > esi) {          // 0x438124..0x438127: cmp [ebx+0x4], esi; jg 0x43818d (signed)
        // ebx is reused for the surface below; the CTileSet is reached only through edi (+0x28) and [ebp-0x8] (+0x4).
        let var_4: any = 0;                    // 0x438196: mov [ebp-0x4], eax (pointer into the image array eax; kept as index)
        do {
          // 0x438199..0x4381ab: push [ebp-0x524]; push 0x3e8; push &buf; call 0x46b2c8 (fgets)
          if (!sub_46b2c8(var_520, 0x3e8, var_524)) { // 0x4381b3..0x4381b5: test eax, eax; je 0x438293
            sub_46ae64(var_524);          // 0x438293..0x438299: push [ebp-0x524]; call 0x46ae64 (fclose)
            sub_46956c(var_520, 0x488e37); // 0x43829e..0x4382aa: push 0x488e37 "Can't read line!"; push &buf; call 0x46956c
            sub_437280(var_520, var_20);  // 0x4382af..0x4382b9: push [ebp-0x20]; push &buf; call 0x437280
            var_1c.destructDib();           // 0x4382be..0x4382c1: lea ecx, [ebp-0x1c]; call 0x407d73
            return 5;                     // 0x4382c9: mov eax, 0x5
          }
          // 0x4381bb..0x4381c2: push &buf; call 0x469274 (strlen)
          if (ult(sub_469274(var_520), 7)) { // 0x4381ca..0x4381cd: cmp eax, 0x7; jb 0x4382d7 (unsigned)
            sub_46ae64(var_524);          // 0x4382d7..0x4382dd: push [ebp-0x524]; call 0x46ae64 (fclose)
            sub_46956c(var_520, 0x488e48); // 0x4382e2..0x4382ee: push 0x488e48 "Line is too short!"; push &buf; call 0x46956c
            sub_437280(var_520, var_20);  // 0x4382f3..0x4382fd: push [ebp-0x20]; push &buf; call 0x437280
            var_1c.destructDib();           // 0x438302..0x438305: lea ecx, [ebp-0x1c]; call 0x407d73
            return 6;                     // 0x43830d: mov eax, 0x6
          }
          sub_46956c(var_120, 0x488de3);  // 0x4381d3..0x4381df: push 0x488de3 "Pics\"; push &name; call 0x46956c
          // 0x4381e7..0x4381f5: push &[ebp-0x11b] (name + 5); push &buf; call 0x437390 (copy file-name token)
          if (!sub_437390(var_520, var_120.subarray(5))) { // 0x4381fd..0x4381ff: test eax, eax; je 0x43831b
            sub_46ae64(var_524);          // 0x43831b..0x438321: push [ebp-0x524]; call 0x46ae64 (fclose)
            sub_46956c(var_520, 0x488e5b); // 0x438326..0x438332: push 0x488e5b "Can't find file name!"; push &buf; call 0x46956c
            sub_437280(var_520, var_20);  // 0x438337..0x438341: push [ebp-0x20]; push &buf; call 0x437280
            var_1c.destructDib();           // 0x438346..0x438349: lea ecx, [ebp-0x1c]; call 0x407d73
            return 7;                     // 0x438351: mov eax, 0x7
          }
          // 0x438205..0x43820f: push &name; lea ecx, [ebp-0x1c]; call 0x407ed0 (CDib load .bmp)
          if (!CDib.prototype.loadBmp.call(var_1c, var_120)) { // 0x438214..0x438216: test eax, eax; je 0x43835f
            sub_46ae64(var_524);          // 0x43835f..0x438365: push [ebp-0x524]; call 0x46ae64 (fclose)
            // 0x43836a..0x43837d: push &name; push 0x488f2e "Image load failed (%s)!"; push &buf; call 0x46956c
            sub_46956c(var_520, 0x488f2e, var_120);
            sub_437280(var_520, var_20);  // 0x438382..0x43838c: push [ebp-0x20]; push &buf; call 0x437280
            var_1c.destructDib();           // 0x438391..0x438394: lea ecx, [ebp-0x1c]; call 0x407d73
            return 8;                     // 0x43839c: mov eax, 0x8
          }
          ebx = eax[var_4];               // 0x43821c..0x43821f: mov ecx, [ebp-0x4]; mov ebx, [ecx] (array pointer loaded @0x438120)
          ebx.restore();          // 0x438221..0x438224: push ebx; mov ecx, [ebx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
          // DDCOLORKEY at [ebp-0x10]: +0x0 dwColorSpaceLowValue, +0x4 dwColorSpaceHighValue
          const var_10 = zeroInit({}, 'W32_DDCOLORKEY'); // §12d
          var_10.field_0x0 = this.field_0x28 & 0xff; // 0x438227..0x43822b: xor ecx, ecx; mov cl, byte [edi]; mov [ebp-0x10], ecx
          var_10.field_0x4 = this.field_0x28 & 0xff; // 0x43822e..0x438232: xor ecx, ecx; mov cl, byte [edi]; mov [ebp-0xc], ecx
          // 0x438235..0x43823e: push &ck; push 0x8 (DDCKEY_SRCBLT); push ebx; call [[ebx]+0x74] (SetColorKey)
          ebx.setColorKey(8, var_10);
          const var_14 = localRef(0);     // [ebp-0x14] HDC out-param; UNVERIFIED: stack-uninitialised in the original (0 here)
          // 0x438241..0x438248: push &hdc; push ebx; call [[ebx]+0x44] (IDirectDrawSurface::GetDC)
          if (ebx.getDC(var_14) === 0) { // 0x43824b..0x43824d: test eax, eax; jne 0x438279
            const h = CDib.prototype.getHeight.call(var_1c); // 0x43824f..0x438252: lea ecx, [ebp-0x1c]; call 0x4084d0; 0x438257: push eax
            const w = CDib.prototype.getWidth.call(var_1c); // 0x438258..0x43825b: lea ecx, [ebp-0x1c]; call 0x4084b0; 0x438260: push eax
            // 0x438261..0x43826b: push 0; push 0; push [ebp-0x14]; lea ecx, [ebp-0x1c]; call 0x408382 (draw DIB into hdc)
            CDib.prototype.stretchToDc.call(var_1c, var_14.get(), 0, 0, w, h);
            // 0x438270..0x438276: push [ebp-0x14]; push ebx; call [[ebx]+0x68] (IDirectDrawSurface::ReleaseDC)
            ebx.releaseDC(var_14.get());
          }
          var_20 = (var_20 + 1) | 0;      // 0x438279: inc dword [ebp-0x20]
          var_4 = var_4 + 1;              // 0x43827c: add dword [ebp-0x4], 0x4
          esi = (esi + 1) | 0;            // 0x438280: inc esi
          // 0x438281..0x438288: mov ecx, [ebp-0x8]; mov ecx, [ecx]; cmp ecx, esi; jg 0x438199 (signed)
        } while (this.field_0x4 > esi);

        // 0x43828e: jmp 0x438129
      }
      sub_46ae64(var_524);                // 0x438129..0x43812f: push [ebp-0x524]; call 0x46ae64 (fclose)
      var_1c.destructDib();                 // 0x438134..0x438137: lea ecx, [ebp-0x1c]; call 0x407d73
      return 0;                           // 0x43813f: xor eax, eax
    }
}

