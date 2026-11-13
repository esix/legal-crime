// The display and its surfaces (DirectDraw in the original).
//
// How the DirectDraw pieces map onto the page:
//   IDirectDraw            Display: the primary surface and the factory for off-screen surfaces.
//   IDirectDrawSurface     Surface: an OffscreenCanvas (RGBA with real transparency instead of the original's 16-bit
//                          pixels and colour key).
//   BltFast / Blt colour   Surface.drawSurface / Surface.fill (drawImage / fillRect).
//   Flip                   Surface.flip: swaps the primary's canvas with its back buffer's and copies the new front
//                          image to the page canvas at once.
//   Lock / Unlock          Surface.readPixels / PixelRect.commit (the minimap is drawn pixel by pixel).
// Methods return DirectDraw HRESULTs (0 = DD_OK) because the game checks them.
//
// H keys owned here: H.ctx2d (canvas 2D context, created lazily from H.canvas at the first Flip) and H.primary
// (primary surface, set by createDisplay). H.canvas is read only.
import { H } from './state.ts';
import { findPicture } from './pictures.ts';
import { presentOverlay } from './overlay.ts';
import { cstrToJs } from './text.ts';
import { cssFromPixel } from './colors.ts';

/** A RECT (the game passes its Rect structs). */
export interface RectLike {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

// ---- HRESULTs (DirectX SDK ddraw.h: MAKE_DDHRESULT(code) = 0x88760000 | code) ----
const DD_OK = 0;
const DDERR_INVALIDRECT = 0x88760096 | 0;      // MAKE_DDHRESULT(150); Blt/BltFast
const DDERR_INVALIDPARAMS = 0x80070057 | 0;    // E_INVALIDARG; CreateSurface with width or height 0

// ---- rectangles (RECT: left, top, right, bottom) ----
/**
 * SDK semantics, no clipping: a rect that is not fully inside the surface is invalid.
 *
 * Assumption: an empty rect (right <= left or bottom <= top) is also treated as invalid (DirectDraw rejects
 * inverted rects; whether it rejects zero-size ones was not verified).
 */
function rectInside(l: number, t: number, r: number, b: number, w: number, h: number): boolean {
    return l >= 0 && t >= 0 && r <= w && b <= h && l < r && t < b;
}

// ======================================================================================================
// Surfaces
// ======================================================================================================

// A canvas plus its 2D context (Flip swaps them between the primary and its back buffer).
export class Surface {
    w: number;
    h: number;
    canvas: OffscreenCanvas;
    ctx: OffscreenCanvasRenderingContext2D;
    isPrimary: boolean;
    back: Surface | 0;

    constructor(w: number, h: number, isPrimary = false) {
        this.w = w;
        this.h = h;
        this.canvas = new OffscreenCanvas(w, h);
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.fillStyle = '#000000';    // new video memory: black
        this.ctx.fillRect(0, 0, w, h);
        this.isPrimary = isPrimary;
        this.back = 0;                     // the primary's back buffer
    }

    /**
     * Fills rect (a RECT, 0 = whole surface) with an RGB565 colour.
     *
     * A rect not inside the surface →
     * DDERR_INVALIDRECT, no change.
     */
    fill(rect: RectLike | 0, color: number): number {
        let l = 0, t = 0, r = this.w, b = this.h;
        if (rect !== 0) {
            l = rect.left | 0; t = rect.top | 0; r = rect.right | 0; b = rect.bottom | 0;
        }
        if (!rectInside(l, t, r, b, this.w, this.h)) return DDERR_INVALIDRECT;
        this.ctx.fillStyle = cssFromPixel(color & 0xffff);
        this.ctx.fillRect(l, t, r - l, b - t);
        return DD_OK;
    }

    /**
     * Draws srcRect of src (NULL = whole source) at (x, y); transparent pixels are skipped.
     *
     * No clipping: a dest rect
     * not fully inside this surface or a srcRect not inside src → DDERR_INVALIDRECT, nothing drawn (DirectDraw
     * BltFast semantics; the game checks the result).
     */
    drawSurface(src: Surface | 0, srcRect: RectLike | 0, x: number, y: number): number {
        if (src === 0) {
            // Assumption: a NULL source surface (a bitmap that failed to load) is rejected as invalid parameters
            // (DirectX SDK lists DDERR_INVALIDPARAMS for BltFast); not reached with the complete asset set.
            return DDERR_INVALIDPARAMS;
        }
        let sl = 0, st = 0, sr = src.w, sb = src.h;
        if (srcRect !== 0) {
            sl = srcRect.left | 0; st = srcRect.top | 0;
            sr = srcRect.right | 0; sb = srcRect.bottom | 0;
        }
        if (!rectInside(sl, st, sr, sb, src.w, src.h)) return DDERR_INVALIDRECT;
        const w = sr - sl, h = sb - st;
        // dwX/dwY are DWORDs: a negative JS value is a huge unsigned coordinate (outside the surface).
        const dx = x >>> 0, dy = y >>> 0;
        if (dx + w > this.w || dy + h > this.h) return DDERR_INVALIDRECT;
        this.ctx.drawImage(src.canvas, sl, st, w, h, dx, dy, w, h);
        return DD_OK;
    }

    /**
     * Swaps the canvases of the primary and its back buffer (a true page flip: the back buffer then holds the
     * previous front image) and shows the new front image right away, with the HTML parts of the same frame
     * (overlay.ts); the browser paints when the task yields.
     *
     * override is Flip's lpDDSurfaceTargetOverride (always NULL); flags are not read.
     */
    flip(override: Surface | 0, flags: number): number {
        if (!this.isPrimary || this.back === 0 || override !== 0) {
            throw new Error('Surface.flip: only Flip(primary, NULL, ...) is used by the game');
        }
        const back = this.back;
        const canvas = this.canvas, ctx = this.ctx;
        this.canvas = back.canvas; this.ctx = back.ctx;
        back.canvas = canvas; back.ctx = ctx;
        presentOverlay();
        presentPrimary(this);
        return DD_OK;
    }

    /** An RGBA copy of [left, left + width) x [top, top + height) for pixel drawing (see PixelRect). */
    readPixels(left: number, top: number, width: number, height: number): PixelRect {
        return new PixelRect(this, left, top, width, height);
    }

    /** Makes the whole surface transparent. */
    clear(): void {
        this.ctx.clearRect(0, 0, this.w, this.h);
    }
}

/** The page canvas backing store is the surface size (800 x 600). */
function presentPrimary(surf: Surface): void {
    const canvas = H.canvas;
    if (!canvas) throw new Error('display: H.canvas is not set before the first Flip');
    if (canvas.width !== surf.w) canvas.width = surf.w;
    if (canvas.height !== surf.h) canvas.height = surf.h;
    if (!H.ctx2d) {
        H.ctx2d = canvas.getContext('2d')!;
        H.ctx2d.imageSmoothingEnabled = false;
    }
    H.ctx2d.drawImage(surf.canvas, 0, 0);
}

/**
 * A new surface holding the picture `name` ("Pics\\X.bmp", shipped as assets/PICS/X.png, transparency kept), or 0
 * when there is no such picture.
 */
export function loadPictureSurface(name: string): Surface | 0 {
    const pic = findPicture(cstrToJs(name));
    if (!pic) return 0;
    const surf = new Surface(pic.width, pic.height);
    surf.ctx.clearRect(0, 0, pic.width, pic.height);
    surf.ctx.drawImage(pic.image, 0, 0);
    return surf;
}

// Direct pixel access to a rectangle of a surface (the minimap is drawn pixel by pixel): an RGBA copy of the
// rectangle; set() pixels with coordinates relative to its top-left corner, then commit() writes it back.
export class PixelRect {
    surface: Surface;
    left: number;
    top: number;
    width: number;
    height: number;
    image: ImageData;
    pixels: Uint32Array;

    constructor(surface: Surface, left: number, top: number, width: number, height: number) {
        this.surface = surface;
        this.left = left;
        this.top = top;
        this.width = width;
        this.height = height;
        this.image = surface.ctx.getImageData(left, top, width, height);
        this.pixels = new Uint32Array(this.image.data.buffer, this.image.data.byteOffset, width * height);
    }

    /**
     * Sets the pixel at (x, y) to color.
     *
     * color: an RGBA word as rgbaFromRgb565 returns it. Pixels outside the rectangle are ignored (e.g. the parts of
     * the minimap viewport frame that stick out).
     */
    set(x: number, y: number, color: number): void {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
        this.pixels[y * this.width + x] = color;
    }

    /** Writes the pixels back to the surface. */
    commit(): void {
        this.surface.ctx.putImageData(this.image, this.left, this.top);
    }
}

// ======================================================================================================
// Display
// ======================================================================================================

// The game's display: the visible (primary) surface of the page canvas with its back buffer, and the factory for
// off-screen surfaces.
export class Display {
    primary: Surface;

    constructor(w: number, h: number) {
        this.primary = new Surface(w, h, true);
        this.primary.back = new Surface(w, h);
        H.primary = this.primary;
    }

    /** The surface the game draws each frame into; primary.flip() shows it. */
    get back(): Surface {
        return this.primary.back as Surface;
    }

    /** An off-screen surface (opaque black). */
    createSurface(w: number, h: number): Surface {
        return new Surface(w, h);
    }
}

/** The game runs at 800 x 600. */
export function createDisplay(w: number, h: number): Display {
    return new Display(w, h);
}
