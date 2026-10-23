// DirectDraw for the browser: DirectDrawCreate and the DirectDraw, surface and palette methods the game calls.
// Each surface is a canvas (RGBA with real transparency); blits are drawImage calls and Flip shows the new front
// surface on the page canvas immediately. Lock hands the game a 16-bit RGB565 copy of the locked rectangle and
// Unlock writes it back (the minimap code writes pixels directly). Methods return DirectDraw HRESULTs (0 = DD_OK)
// because the game checks them.
//
// H keys owned here: H.ctx2d (canvas 2D context, created lazily from H.canvas at the first Flip) and H.primary
// (primary surface, set by CreateSurface). H.canvas is read only.
import { H } from './state.js';
import { ElemPtr, FieldPtr } from '../runtime/mem.js';
import { createSurfaceDC } from './dc.js';
import { findPicture } from './pictures.ts';
import { cstrToJs } from './text.js';
import { PIXEL_BITS, R_MASK, G_MASK, B_MASK, RGBA_FROM_PIXEL, cssFromPixel, pixelFromBGR } from './color16.js';

// ---- HRESULTs (DirectX SDK ddraw.h: MAKE_DDHRESULT(code) = 0x88760000 | code) ----
const DD_OK = 0;
const DDERR_INVALIDRECT = 0x88760096 | 0;      // MAKE_DDHRESULT(150); Blt/BltFast
const DDERR_INVALIDPARAMS = 0x80070057 | 0;    // E_INVALIDARG; CreateSurface with width or height 0
const DDERR_DCALREADYCREATED = 0x8876026c | 0; // MAKE_DDHRESULT(620); GetDC while a DC is outstanding
const DDERR_INVALIDMODE = 0x88760078 | 0;      // MAKE_DDHRESULT(120); UNVERIFIED: only 800x600x16 is ever requested
const DDERR_NOTFOUND = 0x887600ff | 0;         // MAKE_DDHRESULT(255); UNVERIFIED: GetAttachedSurface miss is not reached

// ---- flags (DirectX SDK ddraw.h) ----
const DDSD_CAPS = 0x1;
const DDSD_HEIGHT = 0x2;
const DDSD_WIDTH = 0x4;
const DDSD_PITCH = 0x8;
const DDSD_BACKBUFFERCOUNT = 0x20;
const DDSD_LPSURFACE = 0x800;
const DDSD_PIXELFORMAT = 0x1000;
const DDSCAPS_BACKBUFFER = 0x4;
const DDSCAPS_COMPLEX = 0x8;
const DDSCAPS_FLIP = 0x10;
const DDSCAPS_OFFSCREENPLAIN = 0x40;
const DDSCAPS_PRIMARYSURFACE = 0x200;
const DDPF_RGB = 0x40;
const DDBLT_COLORFILL = 0x400;
const DDBLT_WAIT = 0x1000000;
const DDCKEY_SRCBLT = 0x8;
const DDPCAPS_8BIT = 0x4;

// dwFlags reported by GetSurfaceDesc and Lock.
// UNVERIFIED: the exact flag set real DirectDraw reports is unknown; the game never reads dwFlags back.
const DESC_FLAGS = DDSD_CAPS | DDSD_HEIGHT | DDSD_WIDTH | DDSD_PITCH | DDSD_PIXELFORMAT;

// ---- rectangles (W32_RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom) ----
// SDK semantics, no clipping: a rect that is not fully inside the surface is invalid.
// UNVERIFIED: an empty rect (right <= left or bottom <= top) is also treated as invalid (DirectDraw rejects
// inverted rects; whether it rejects zero-size ones was not verified).
function rectInside(l, t, r, b, w, h) {
    return l >= 0 && t >= 0 && r <= w && b <= h && l < r && t < b;
}

// ======================================================================================================
// Surfaces
// ======================================================================================================

// A canvas plus its 2D context (Flip swaps them between the primary and its back buffer).
export class Surface {
    constructor(w, h, caps, isPrimary) {
        this.w = w;
        this.h = h;
        this.pitch = w * 2;                // lPitch of the 16-bit copy that Lock hands out
        this.canvas = new OffscreenCanvas(w, h);
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.fillStyle = '#000000';    // new video memory: black
        this.ctx.fillRect(0, 0, w, h);
        this.ck = null;                    // source colour key (RGB565), used only by the Lock copy and colour fills
        this.caps = caps;
        this.isPrimary = isPrimary;
        this.back = 0;                     // the primary's back buffer
        this.dcOut = 0;                    // outstanding HDC
        this.locked = null;
        this.palette = 0;
    }

    // Surfaces are never lost or freed explicitly in the browser.
    release() { return 0; }
    restore() { return DD_OK; }

    // Used only as a colour fill (DDBLT_WAIT|DDBLT_COLORFILL, no source). Fills the dest rect (NULL = whole surface)
    // with fx.dwFillColor (RGB565); filling with the surface's colour key makes the rect transparent. A rect not
    // inside the surface → DDERR_INVALIDRECT, no change.
    blt(destRect, srcSurf, srcRect, flags, fx) {
        if ((flags & ~DDBLT_WAIT) !== DDBLT_COLORFILL || srcSurf !== 0 || srcRect !== 0) {
            throw new Error('Surface.blt: flags 0x' + (flags >>> 0).toString(16) +
                ' not used by the game (DDBLT_WAIT|DDBLT_COLORFILL only)');
        }
        let l = 0, t = 0, r = this.w, b = this.h;
        if (destRect !== 0) {
            l = destRect.field_0x0 | 0; t = destRect.field_0x4 | 0;
            r = destRect.field_0x8 | 0; b = destRect.field_0xc | 0;
        }
        if (!rectInside(l, t, r, b, this.w, this.h)) return DDERR_INVALIDRECT;
        const color = fx.field_0x50 & 0xffff;  // DDBLTFX.dwFillColor (+0x50)
        if (this.ck !== null && color === this.ck) {
            this.ctx.clearRect(l, t, r - l, b - t);
        } else {
            this.ctx.fillStyle = cssFromPixel(color);
            this.ctx.fillRect(l, t, r - l, b - t);
        }
        return DD_OK;
    }

    // Draws srcRect of src (NULL = whole source) at (x, y); transparent pixels are skipped. No clipping: a dest rect
    // not fully inside this surface or a srcRect not inside src → DDERR_INVALIDRECT, nothing drawn (DirectDraw
    // BltFast semantics; the game checks the result).
    drawSurface(src, srcRect, x, y) {
        if (src === 0) {
            // UNVERIFIED: a NULL source surface (a bitmap that failed to load) is rejected as invalid parameters
            // (DirectX SDK lists DDERR_INVALIDPARAMS for BltFast); not reached with the complete asset set.
            return DDERR_INVALIDPARAMS;
        }
        let sl = 0, st = 0, sr = src.w, sb = src.h;
        if (srcRect !== 0) {
            sl = srcRect.field_0x0 | 0; st = srcRect.field_0x4 | 0;
            sr = srcRect.field_0x8 | 0; sb = srcRect.field_0xc | 0;
        }
        if (!rectInside(sl, st, sr, sb, src.w, src.h)) return DDERR_INVALIDRECT;
        const w = sr - sl, h = sb - st;
        // dwX/dwY are DWORDs: a negative JS value is a huge unsigned coordinate (outside the surface).
        const dx = x >>> 0, dy = y >>> 0;
        if (dx + w > this.w || dy + h > this.h) return DDERR_INVALIDRECT;
        this.ctx.drawImage(src.canvas, sl, st, w, h, dx, dy, w, h);
        return DD_OK;
    }

    // Swaps the canvases of the primary and its back buffer (a true page flip: the back buffer then holds the
    // previous front image) and shows the new front image right away; the browser paints when the task yields.
    flip(override, flags) {
        if (!this.isPrimary || this.back === 0 || override !== 0) {
            throw new Error('Surface.flip: only Flip(primary, NULL, ...) is used by the game');
        }
        const back = this.back;
        const canvas = this.canvas, ctx = this.ctx;
        this.canvas = back.canvas; this.ctx = back.ctx;
        back.canvas = canvas; back.ctx = ctx;
        presentPrimary(this);
        return DD_OK;
    }

    // The game only asks the primary for its back buffer (caps.field_0x0 = dwCaps).
    getAttachedSurface(caps, lplpAttached) {
        if ((caps.field_0x0 & DDSCAPS_BACKBUFFER) === 0 || this.back === 0) {
            return DDERR_NOTFOUND;         // UNVERIFIED: not reached (only the back-buffer request exists)
        }
        lplpAttached.set(this.back);
        return DD_OK;
    }

    // Creates an HDC bound to the surface with the default DC state. A second GetDC while one is outstanding →
    // DDERR_DCALREADYCREATED (not reached).
    getDC(lphDC) {
        if (this.dcOut !== 0) return DDERR_DCALREADYCREATED;
        const hdc = createSurfaceDC(this);
        this.dcOut = hdc;
        lphDC.set(hdc);
        return DD_OK;
    }

    // Drops the HDC. The game ignores the result.
    releaseDC(hdc) {
        this.dcOut = 0;
        return DD_OK;
    }

    getSurfaceDesc(ddsd) {
        this.fillDesc(ddsd, DESC_FLAGS);
        return DD_OK;
    }

    // Fills a W32_DDSURFACEDESC: dwHeight +0x8, dwWidth +0xc, lPitch +0x10, ddpfPixelFormat +0x48
    // (W32_DDPIXELFORMAT: dwSize +0x0, dwFlags +0x4, dwRGBBitCount +0xc, masks +0x10/+0x14/+0x18, alpha mask +0x1c),
    // ddsCaps +0x68. The pixel format is 16-bit RGB565.
    fillDesc(ddsd, flags) {
        ddsd.field_0x4 = flags;
        ddsd.field_0x8 = this.h;
        ddsd.field_0xc = this.w;
        ddsd.field_0x10 = this.pitch;
        const pf = ddsd.field_0x48;
        pf.field_0x0 = 0x20;               // dwSize
        pf.field_0x4 = DDPF_RGB;           // dwFlags
        pf.field_0x8 = 0;                  // dwFourCC
        pf.field_0xc = PIXEL_BITS;         // dwRGBBitCount (read by the game)
        pf.field_0x10 = R_MASK;            // R 0xF800
        pf.field_0x14 = G_MASK;            // G 0x07E0
        pf.field_0x18 = B_MASK;            // B 0x001F
        pf.field_0x1c = 0;                 // no alpha
        // UNVERIFIED: real DirectDraw may report extra caps bits (e.g. VIDEOMEMORY/VISIBLE); the caps the surface
        // was created with are reported. The game never reads ddsCaps back.
        ddsd.field_0x68 = this.caps;
    }

    // Fills the DDSURFACEDESC as getSurfaceDesc plus DDSD_LPSURFACE. lpSurface (+0x24) is a byte view of a 16-bit
    // RGB565 copy of the surface starting at the top-left of the rect (DirectDraw semantics), lPitch (+0x10) =
    // pitch; only the rect is filled in. Transparent pixels read as the colour key. unlock writes the rect back.
    lock(rect, ddsd, flags, hEvent) {
        let l = 0, t = 0, r = this.w, b = this.h;
        if (rect !== 0) {
            l = rect.field_0x0 | 0; t = rect.field_0x4 | 0; r = rect.field_0x8 | 0; b = rect.field_0xc | 0;
            // UNVERIFIED: the SDK lists DDERR_INVALIDPARAMS for a bad Lock rect; not reached (both rects are inside).
            if (!rectInside(l, t, r, b, this.w, this.h)) return DDERR_INVALIDPARAMS;
        }
        this.fillDesc(ddsd, DESC_FLAGS | DDSD_LPSURFACE);
        const mem = new Uint8Array(this.pitch * this.h);
        const px = new Uint16Array(mem.buffer);
        const img = this.ctx.getImageData(l, t, r - l, b - t);
        const d = img.data, w = r - l, stride = this.pitch >> 1, key = this.ck === null ? 0 : this.ck;
        for (let j = 0, o = 0; j < b - t; j++) {
            for (let i = 0, p = (t + j) * stride + l; i < w; i++, o += 4, p++) {
                px[p] = d[o + 3] === 0 ? key : pixelFromBGR(d[o + 2], d[o + 1], d[o]);
            }
        }
        this.locked = { l, t, r, b, px, img };
        ddsd.field_0x24 = mem.subarray(t * this.pitch + l * 2);
        return DD_OK;
    }

    // Writes the locked rect of the 16-bit copy back to the canvas; pixels equal to the colour key become
    // transparent.
    unlock(lpRect) {
        const lk = this.locked;
        if (lk === null) return DD_OK;
        this.locked = null;
        const d = lk.img.data, w = lk.r - lk.l, stride = this.pitch >> 1;
        const d32 = new Uint32Array(d.buffer, d.byteOffset, d.length >> 2);
        for (let j = 0, o = 0; j < lk.b - lk.t; j++) {
            for (let i = 0, p = (lk.t + j) * stride + lk.l; i < w; i++, o++, p++) {
                const v = lk.px[p];
                d32[o] = this.ck !== null && v === this.ck ? 0 : RGBA_FROM_PIXEL[v];
            }
        }
        this.ctx.putImageData(lk.img, lk.l, lk.t);
        return DD_OK;
    }

    // Always DDCKEY_SRCBLT with a W32_DDCOLORKEY {low +0x0, high +0x4}; only the minimap surface gets one.
    setColorKey(flags, ck) {
        if (flags !== DDCKEY_SRCBLT) {
            throw new Error('Surface.setColorKey: flags 0x' + (flags >>> 0).toString(16) + ' not used by the game');
        }
        if (ck === 0) {
            this.ck = null;                // DirectX SDK: a NULL DDCOLORKEY removes the key (not reached)
            return DD_OK;
        }
        if ((ck.field_0x0 & 0xffff) !== (ck.field_0x4 & 0xffff)) {
            throw new Error('Surface.setColorKey: colour key ranges are not used by the game');
        }
        this.ck = ck.field_0x0 & 0xffff;
        return DD_OK;
    }

    // The game clears the palette on deactivate and in screen destructors; a real palette is set only in
    // unreachable branches. Stored only; no visual effect.
    setPalette(pal) {
        this.palette = pal;
        return DD_OK;
    }
}

// The page canvas backing store is the surface size (800 x 600).
function presentPrimary(surf) {
    const canvas = H.canvas;
    if (!canvas) throw new Error('ddraw: H.canvas is not set before the first Flip');
    if (canvas.width !== surf.w) canvas.width = surf.w;
    if (canvas.height !== surf.h) canvas.height = surf.h;
    if (!H.ctx2d) {
        H.ctx2d = canvas.getContext('2d');
        H.ctx2d.imageSmoothingEnabled = false;
    }
    H.ctx2d.drawImage(surf.canvas, 0, 0);
}

// A new surface holding the picture `name` ("Pics\\X.bmp", shipped as assets/PICS/X.png, transparency kept), or 0
// when there is no such picture.
export function loadPictureSurface(name) {
    const pic = findPicture(cstrToJs(name));
    if (!pic) return 0;
    const surf = new Surface(pic.width, pic.height, DDSCAPS_OFFSCREENPLAIN, false);
    surf.ctx.clearRect(0, 0, pic.width, pic.height);
    surf.ctx.drawImage(pic.image, 0, 0);
    return surf;
}

// ======================================================================================================
// Palettes (reached only through unreachable branches)
// ======================================================================================================

// Resolves a PALETTEENTRY* argument: an ElemPtr into a JS Array of W32_PALETTEENTRY (main menu), a FieldPtr to the
// palPalEntry member of a W32_LOGPALETTE (credits screen), or the array itself.
function paletteEntryArray(p) {
    if (p instanceof ElemPtr) return [p.arr, p.i];
    if (p instanceof FieldPtr) {
        const a = p.obj['field_0x' + p.off.toString(16)];
        if (Array.isArray(a)) return [a, 0];
    }
    if (Array.isArray(p)) return [p, 0];
    throw new Error('ddraw: PALETTEENTRY pointer is neither an ElemPtr, a FieldPtr to an array, nor an array');
}

class Palette {
    constructor(entries) {
        this.entries = entries;
    }

    release() { return 0; }

    // Copies the entries into W32_PALETTEENTRY elements (+0x0 peRed, +0x1 peGreen, +0x2 peBlue, +0x3 peFlags).
    getEntries(flags, base, count, lpEntries) {
        const [arr, i0] = paletteEntryArray(lpEntries);
        for (let k = 0; k < count; k++) {
            const e = this.entries[base + k];
            const d = arr[i0 + k];
            d.field_0x0 = e.r; d.field_0x1 = e.g; d.field_0x2 = e.b; d.field_0x3 = e.f;
        }
        return DD_OK;
    }
}

// ======================================================================================================
// DirectDraw
// ======================================================================================================

class DirectDraw {
    constructor() {
        this.hwnd = 0;
        this.coopFlags = 0;
        this.modeW = 0;
        this.modeH = 0;
        this.modeBpp = 0;
    }

    release() { return 0; }

    // Called only from dead code, with DDPCAPS_8BIT and an Array of 256 W32_PALETTEENTRY.
    createPalette(flags, lpEntries, lplpPal, pUnkOuter) {
        if ((flags & DDPCAPS_8BIT) === 0) {
            throw new Error('DirectDraw.createPalette: only DDPCAPS_8BIT is used');
        }
        const [arr, i0] = paletteEntryArray(lpEntries);
        const entries = [];
        for (let k = 0; k < 256; k++) {
            const s = arr[i0 + k];
            entries.push({ r: s.field_0x0 & 0xff, g: s.field_0x1 & 0xff, b: s.field_0x2 & 0xff, f: s.field_0x3 & 0xff });
        }
        lplpPal.set(new Palette(entries));
        return DD_OK;
    }

    // The game creates two kinds of surface:
    //   primary   dwFlags CAPS|BACKBUFFERCOUNT, dwBackBufferCount 1, ddsCaps PRIMARYSURFACE|FLIP|COMPLEX; sized by
    //             the display mode.
    //   offscreen dwFlags CAPS|HEIGHT|WIDTH, ddsCaps OFFSCREENPLAIN. Width or height 0 (a missing bitmap file)
    //             → DDERR_INVALIDPARAMS.
    createSurface(ddsd, lplpSurface, pUnkOuter) {
        const flags = ddsd.field_0x4 >>> 0;
        const caps = (flags & DDSD_CAPS) !== 0 ? (ddsd.field_0x68 >>> 0) : 0;
        let surf;
        if ((caps & DDSCAPS_PRIMARYSURFACE) !== 0) {
            if (this.modeW === 0) {
                throw new Error('DirectDraw.createSurface: primary requested before SetDisplayMode (not reached)');
            }
            surf = new Surface(this.modeW, this.modeH, caps, true);
            if ((flags & DDSD_BACKBUFFERCOUNT) !== 0 && ddsd.field_0x14 !== 0) {
                if (ddsd.field_0x14 !== 1) {
                    throw new Error('DirectDraw.createSurface: only dwBackBufferCount 1 is used');
                }
                // UNVERIFIED: the caps DirectDraw reports for the implicit back buffer; BACKBUFFER|FLIP|COMPLEX.
                surf.back = new Surface(this.modeW, this.modeH, DDSCAPS_BACKBUFFER | DDSCAPS_FLIP | DDSCAPS_COMPLEX, false);
            }
            H.primary = surf;
        } else {
            if ((flags & (DDSD_WIDTH | DDSD_HEIGHT)) !== (DDSD_WIDTH | DDSD_HEIGHT)) {
                throw new Error('DirectDraw.createSurface: offscreen surface without DDSD_WIDTH|DDSD_HEIGHT is not used');
            }
            const w = ddsd.field_0xc | 0;  // dwWidth (+0xc)
            const h = ddsd.field_0x8 | 0;  // dwHeight (+0x8)
            // Width or height 0 must fail with DDERR_INVALIDPARAMS. UNVERIFIED: a "negative" (huge unsigned) size is
            // also rejected here (DirectDraw would fail with an out-of-memory or invalid-params error).
            if (w <= 0 || h <= 0) return DDERR_INVALIDPARAMS;
            surf = new Surface(w, h, caps, false);
        }
        lplpSurface.set(surf);
        return DD_OK;
    }

    // The game asks for DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN.
    setCooperativeLevel(hwnd, flags) {
        this.hwnd = hwnd;
        this.coopFlags = flags;
        return DD_OK;
    }

    // The game asks for 800 x 600 x 16 bpp.
    setDisplayMode(w, h, bpp) {
        if (w !== 0x320 || h !== 0x258 || bpp !== 0x10) {
            return DDERR_INVALIDMODE;      // UNVERIFIED: no other mode is ever requested
        }
        this.modeW = w;
        this.modeH = h;
        this.modeBpp = bpp;
        return DD_OK;
    }
}

// DDRAW.DLL import: creates the DirectDraw object and stores it through lplpDD. The game passes lpGUID = 0,
// pUnkOuter = 0.
export function DirectDrawCreate(lpGUID, lplpDD, pUnkOuter) {
    lplpDD.set(new DirectDraw());
    return DD_OK;
}
