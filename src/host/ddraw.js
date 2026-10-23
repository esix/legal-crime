// DirectDraw for the browser: DirectDrawCreate and the DirectDraw and surface methods the game calls.
// Each surface is a canvas (RGBA with real transparency); blits are drawImage calls and Flip shows the new front
// surface on the page canvas immediately; the minimap is drawn pixel by pixel through readPixels. Methods return
// DirectDraw HRESULTs (0 = DD_OK) because the game checks them.
//
// H keys owned here: H.ctx2d (canvas 2D context, created lazily from H.canvas at the first Flip) and H.primary
// (primary surface, set by CreateSurface). H.canvas is read only.
import { H } from './state.js';
import { createSurfaceDC } from './dc.js';
import { findPicture } from './pictures.ts';
import { cstrToJs } from './text.js';
import { cssFromPixel } from './colors.js';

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
const DDSD_BACKBUFFERCOUNT = 0x20;
const DDSCAPS_BACKBUFFER = 0x4;
const DDSCAPS_COMPLEX = 0x8;
const DDSCAPS_FLIP = 0x10;
const DDSCAPS_OFFSCREENPLAIN = 0x40;
const DDSCAPS_PRIMARYSURFACE = 0x200;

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
        this.canvas = new OffscreenCanvas(w, h);
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.fillStyle = '#000000';    // new video memory: black
        this.ctx.fillRect(0, 0, w, h);
        this.caps = caps;
        this.isPrimary = isPrimary;
        this.back = 0;                     // the primary's back buffer
        this.dcOut = 0;                    // outstanding HDC
    }

    // Fills rect (a W32_RECT, 0 = whole surface) with an RGB565 colour. A rect not inside the surface →
    // DDERR_INVALIDRECT, no change.
    fill(rect, color) {
        let l = 0, t = 0, r = this.w, b = this.h;
        if (rect !== 0) {
            l = rect.field_0x0 | 0; t = rect.field_0x4 | 0; r = rect.field_0x8 | 0; b = rect.field_0xc | 0;
        }
        if (!rectInside(l, t, r, b, this.w, this.h)) return DDERR_INVALIDRECT;
        this.ctx.fillStyle = cssFromPixel(color & 0xffff);
        this.ctx.fillRect(l, t, r - l, b - t);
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

    // An RGBA copy of [left, left + width) x [top, top + height) for pixel drawing (see PixelRect).
    readPixels(left, top, width, height) {
        return new PixelRect(this, left, top, width, height);
    }

    // Makes the whole surface transparent.
    clear() {
        this.ctx.clearRect(0, 0, this.w, this.h);
    }

    // Drops the HDC. The game ignores the result.
    releaseDC(hdc) {
        this.dcOut = 0;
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

// Direct pixel access to a rectangle of a surface (the minimap is drawn pixel by pixel): an RGBA copy of the
// rectangle; set() pixels with coordinates relative to its top-left corner, then commit() writes it back.
export class PixelRect {
    constructor(surface, left, top, width, height) {
        this.surface = surface;
        this.left = left;
        this.top = top;
        this.width = width;
        this.height = height;
        this.image = surface.ctx.getImageData(left, top, width, height);
        this.pixels = new Uint32Array(this.image.data.buffer, this.image.data.byteOffset, width * height);
    }

    // color: an RGBA word as rgbaFromRgb565 returns it. Pixels outside the rectangle are ignored (e.g. the parts of
    // the minimap viewport frame that stick out).
    set(x, y, color) {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
        this.pixels[y * this.width + x] = color;
    }

    commit() {
        this.surface.ctx.putImageData(this.image, this.left, this.top);
    }
}

// ======================================================================================================
// DirectDraw
// ======================================================================================================

export class DirectDraw {
    constructor() {
        this.hwnd = 0;
        this.coopFlags = 0;
        this.modeW = 0;
        this.modeH = 0;
        this.modeBpp = 0;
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
