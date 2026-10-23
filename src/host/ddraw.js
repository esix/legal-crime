// DirectDraw host layer: DirectDrawCreate and the IDirectDraw / IDirectDrawSurface / IDirectDrawPalette methods
// the game calls, on 16-bit RGB565 surfaces presented to a canvas. Flip presents immediately.
//
// COM objects are built by comObject: each implementation takes the interface object first, slots follow the
// DirectX 3/5 SDK ddraw.h order (IUnknown first), and a slot the game never calls is bound to a throwing stub.
// SDK structs are zeroInit'ed W32_* objects; Lock's lpSurface is a byte view starting at the rect origin.
//
// H keys owned here: H.ctx2d (canvas 2D context, created lazily from H.canvas at the first Flip) and H.primary
// (primary surface, set by CreateSurface). H.canvas is read only.
import { comObject } from './com.ts';
import { H } from './state.js';
import { unported, ElemPtr, FieldPtr } from '../runtime/mem.js';
import { createSurfaceDC } from './dc.js';
import { PIXEL_BITS, R_MASK, G_MASK, B_MASK, RGBA_FROM_PIXEL } from './color16.js';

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
const DDSCAPS_PRIMARYSURFACE = 0x200;
const DDPF_RGB = 0x40;
const DDBLT_COLORFILL = 0x400;
const DDBLT_WAIT = 0x1000000;
const DDBLTFAST_SRCCOLORKEY = 0x1;
const DDBLTFAST_WAIT = 0x10;
const DDCKEY_SRCBLT = 0x8;
const DDPCAPS_8BIT = 0x4;

// dwFlags reported by GetSurfaceDesc and Lock.
// UNVERIFIED: the exact flag set real DirectDraw reports is unknown; the game never reads dwFlags back.
const DESC_FLAGS = DDSD_CAPS | DDSD_HEIGHT | DDSD_WIDTH | DDSD_PITCH | DDSD_PIXELFORMAT;

function buildVtable(iface, slotNames, impl) {
    const vt = {};
    for (let i = 0; i < slotNames.length; i++) {
        const name = slotNames[i];
        vt[i * 4] = Object.prototype.hasOwnProperty.call(impl, name) ? impl[name] : unported(iface + '::' + name);
    }
    return Object.freeze(vt);
}

// ---- rectangles (W32_RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom) ----
// SDK semantics, no clipping: a rect that is not fully inside the surface is invalid.
// UNVERIFIED: an empty rect (right <= left or bottom <= top) is also treated as invalid (DirectDraw rejects
// inverted rects; whether it rejects zero-size ones was not verified).
function rectInside(l, t, r, b, w, h) {
    return l >= 0 && t >= 0 && r <= w && b <= h && l < r && t < b;
}

// ======================================================================================================
// IDirectDrawSurface
// ======================================================================================================

// Surface: mem holds little-endian 16-bit pixels and px is a Uint16Array view of it (Flip swaps both);
// ck is null or the {lo, hi} source colour key; dcOut is the outstanding HDC or 0.
function makeSurface(w, h, caps, isPrimary) {
    const pitch = w * 2;                   // host choice; the game uses the lPitch from Lock
    const mem = new Uint8Array(pitch * h); // initial contents zero (UNVERIFIED: real video memory is undefined)
    return comObject(VT_IDirectDrawSurface, SURFACE_SLOTS, {
        w, h, pitch, mem,
        px: new Uint16Array(mem.buffer, mem.byteOffset, mem.length >> 1),
        ck: null,
        caps,
        isPrimary,
        back: 0,
        dcOut: 0,
        locked: false,
        palette: 0,
    });
}

// 0x08 Release: no-op, returns the new refcount 0; never invalidates the object.
function Surface_Release(surf) {
    return 0;
}

// 0x14 Blt: used only as a colour fill (DDBLT_WAIT|DDBLT_COLORFILL, no source). Fills the dest rect (NULL = whole
// surface) with fx.dwFillColor & 0xffff; a rect not inside the surface → DDERR_INVALIDRECT, no change.
function Surface_Blt(dst, destRect, srcSurf, srcRect, flags, fx) {
    if ((flags & ~DDBLT_WAIT) !== DDBLT_COLORFILL || srcSurf !== 0 || srcRect !== 0) {
        throw new Error('IDirectDrawSurface::Blt: flags 0x' + (flags >>> 0).toString(16) +
            ' not used by the game (host-layer.md §4.4: DDBLT_WAIT|DDBLT_COLORFILL only)');
    }
    let l = 0, t = 0, r = dst.w, b = dst.h;
    if (destRect !== 0) {
        l = destRect.field_0x0 | 0; t = destRect.field_0x4 | 0;
        r = destRect.field_0x8 | 0; b = destRect.field_0xc | 0;
    }
    if (!rectInside(l, t, r, b, dst.w, dst.h)) return DDERR_INVALIDRECT;
    const color = fx.field_0x50 & 0xffff;  // DDBLTFX.dwFillColor (+0x50)
    const px = dst.px, stride = dst.pitch >> 1;
    for (let y = t; y < b; y++) px.fill(color, y * stride + l, y * stride + r);
    return DD_OK;
}

// 0x1c BltFast: dwTrans is a combination of DDBLTFAST_WAIT and DDBLTFAST_SRCCOLORKEY. srcRect NULL = whole source.
// No clipping: a dest rect not fully inside dst or a srcRect not inside src → DDERR_INVALIDRECT, nothing drawn.
// With SRCCOLORKEY, source pixels p with ck.lo <= p <= ck.hi are skipped.
function Surface_BltFast(dst, x, y, src, srcRect, trans) {
    if ((trans & ~(DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT)) !== 0) {
        throw new Error('IDirectDrawSurface::BltFast: dwTrans 0x' + (trans >>> 0).toString(16) +
            ' not used by the game (host-layer.md §4.4)');
    }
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
    if (dx + w > dst.w || dy + h > dst.h) return DDERR_INVALIDRECT;

    // UNVERIFIED (no live case): SRCCOLORKEY on a source without a colour key copies unkeyed.
    const keyed = (trans & DDBLTFAST_SRCCOLORKEY) !== 0 && src.ck !== null;
    const sStride = src.pitch >> 1, dStride = dst.pitch >> 1;
    let spx = src.px, sBase = st * sStride + sl, sRowStride = sStride;
    if (src === dst) {
        // UNVERIFIED: no call site blits a surface onto itself; an overlapping copy is done through a temporary
        // so the result equals a copy from the unmodified source.
        const tmp = new Uint16Array(w * h);
        for (let j = 0; j < h; j++) tmp.set(src.px.subarray(sBase + j * sStride, sBase + j * sStride + w), j * w);
        spx = tmp; sBase = 0; sRowStride = w;
    }
    const dpx = dst.px;
    if (!keyed) {
        for (let j = 0; j < h; j++) {
            const so = sBase + j * sRowStride;
            dpx.set(spx.subarray(so, so + w), (dy + j) * dStride + dx);
        }
    } else {
        const lo = src.ck.lo, hi = src.ck.hi;
        for (let j = 0; j < h; j++) {
            const so = sBase + j * sRowStride;
            const doff = (dy + j) * dStride + dx;
            for (let i = 0; i < w; i++) {
                const p = spx[so + i];
                if (p < lo || p > hi) dpx[doff + i] = p;
            }
        }
    }
    return DD_OK;
}

// 0x2c Flip: swaps mem between the primary and its back buffer (true page flip: the back buffer then holds the
// previous front image) and presents the new primary image with putImageData right away; the browser paints when
// the task yields. Never returns DDERR_WASSTILLDRAWING / DDERR_SURFACELOST.
function Surface_Flip(surf, override, flags) {
    if (!surf.isPrimary || surf.back === 0 || override !== 0) {
        throw new Error('IDirectDrawSurface::Flip: only Flip(primary, NULL, ...) is used by the game (host-layer.md §4.4)');
    }
    const back = surf.back;
    const mem = surf.mem, px = surf.px;
    surf.mem = back.mem; surf.px = back.px;
    back.mem = mem; back.px = px;
    presentPrimary(surf);
    return DD_OK;
}

// 0x30 GetAttachedSurface: the game only asks the primary for its back buffer (caps.field_0x0 = dwCaps).
function Surface_GetAttachedSurface(surf, caps, lplpAttached) {
    if ((caps.field_0x0 & DDSCAPS_BACKBUFFER) === 0 || surf.back === 0) {
        return DDERR_NOTFOUND;             // UNVERIFIED: not reached (only the back-buffer request exists)
    }
    lplpAttached.set(surf.back);
    return DD_OK;
}

// 0x44 GetDC: creates an HDC bound to the surface with the default DC state. A second GetDC while one is
// outstanding → DDERR_DCALREADYCREATED (not reached).
function Surface_GetDC(surf, lphDC) {
    if (surf.dcOut !== 0) return DDERR_DCALREADYCREATED;
    const hdc = createSurfaceDC(surf);
    surf.dcOut = hdc;
    lphDC.set(hdc);
    return DD_OK;
}

// Fills a W32_DDSURFACEDESC for GetSurfaceDesc / Lock: dwHeight +0x8, dwWidth +0xc, lPitch +0x10,
// ddpfPixelFormat +0x48 (W32_DDPIXELFORMAT: dwSize +0x0, dwFlags +0x4, dwRGBBitCount +0xc, masks +0x10/+0x14/+0x18,
// alpha mask +0x1c), ddsCaps +0x68. The pixel format is 16-bit RGB565.
function fillDesc(surf, ddsd, flags) {
    ddsd.field_0x4 = flags;
    ddsd.field_0x8 = surf.h;
    ddsd.field_0xc = surf.w;
    ddsd.field_0x10 = surf.pitch;
    const pf = ddsd.field_0x48;
    pf.field_0x0 = 0x20;                   // dwSize
    pf.field_0x4 = DDPF_RGB;               // dwFlags
    pf.field_0x8 = 0;                      // dwFourCC
    pf.field_0xc = PIXEL_BITS;             // dwRGBBitCount (read by the game)
    pf.field_0x10 = R_MASK;                // R 0xF800
    pf.field_0x14 = G_MASK;                // G 0x07E0
    pf.field_0x18 = B_MASK;                // B 0x001F
    pf.field_0x1c = 0;                     // no alpha
    // UNVERIFIED: real DirectDraw may report extra caps bits (e.g. VIDEOMEMORY/VISIBLE); the host reports the caps
    // the surface was created with. The game never reads ddsCaps back.
    ddsd.field_0x68 = surf.caps;
}

// 0x58 GetSurfaceDesc
function Surface_GetSurfaceDesc(surf, ddsd) {
    fillDesc(surf, ddsd, DESC_FLAGS);
    return DD_OK;
}

// 0x64 Lock: fills the DDSURFACEDESC as GetSurfaceDesc plus DDSD_LPSURFACE; lpSurface (+0x24) is a byte view
// starting at the top-left of the rect (DirectDraw semantics), lPitch (+0x10) = pitch.
function Surface_Lock(surf, rect, ddsd, flags, hEvent) {
    let l = 0, t = 0;
    if (rect !== 0) {
        l = rect.field_0x0 | 0; t = rect.field_0x4 | 0;
        // UNVERIFIED: the SDK lists DDERR_INVALIDPARAMS for a bad Lock rect; not reached (both rects are inside).
        if (!rectInside(l, t, rect.field_0x8 | 0, rect.field_0xc | 0, surf.w, surf.h)) return DDERR_INVALIDPARAMS;
    }
    fillDesc(surf, ddsd, DESC_FLAGS | DDSD_LPSURFACE);
    ddsd.field_0x24 = surf.mem.subarray(t * surf.pitch + l * 2);
    surf.locked = true;
    return DD_OK;
}

// 0x68 ReleaseDC: drops the HDC. The game ignores the result.
function Surface_ReleaseDC(surf, hdc) {
    surf.dcOut = 0;
    return DD_OK;
}

// 0x6c Restore: surfaces are never lost in the browser.
function Surface_Restore(surf) {
    return DD_OK;
}

// 0x74 SetColorKey: always DDCKEY_SRCBLT with a W32_DDCOLORKEY {low +0x0, high +0x4}.
function Surface_SetColorKey(surf, flags, ck) {
    if (flags !== DDCKEY_SRCBLT) {
        throw new Error('IDirectDrawSurface::SetColorKey: flags 0x' + (flags >>> 0).toString(16) +
            ' not used by the game (host-layer.md §4.4)');
    }
    if (ck === 0) {
        surf.ck = null;                    // DirectX SDK: a NULL DDCOLORKEY removes the key (not reached)
        return DD_OK;
    }
    surf.ck = { lo: ck.field_0x0 & 0xffff, hi: ck.field_0x4 & 0xffff };
    return DD_OK;
}

// 0x7c SetPalette: the game clears the palette on deactivate and in screen destructors; a real palette is set only
// in unreachable branches. Stored only; no visual effect at 16 bpp.
function Surface_SetPalette(surf, pal) {
    surf.palette = pal;
    return DD_OK;
}

// 0x80 Unlock
function Surface_Unlock(surf, lpRect) {
    surf.locked = false;
    return DD_OK;
}

// IDirectDrawSurface (v1) slot order, DirectX SDK ddraw.h.
const SURFACE_SLOTS = [
    'QueryInterface', 'AddRef', 'Release', 'AddAttachedSurface', 'AddOverlayDirtyRect', 'Blt', 'BltBatch', 'BltFast',
    'DeleteAttachedSurface', 'EnumAttachedSurfaces', 'EnumOverlayZOrders', 'Flip', 'GetAttachedSurface',
    'GetBltStatus', 'GetCaps', 'GetClipper', 'GetColorKey', 'GetDC', 'GetFlipStatus', 'GetOverlayPosition',
    'GetPalette', 'GetPixelFormat', 'GetSurfaceDesc', 'Initialize', 'IsLost', 'Lock', 'ReleaseDC', 'Restore',
    'SetClipper', 'SetColorKey', 'SetOverlayPosition', 'SetPalette', 'Unlock', 'UpdateOverlay',
    'UpdateOverlayDisplay', 'UpdateOverlayZOrder',
];
// Only the slots below are called by the game; IsLost and GetColorKey are never called and stay throwing stubs.
const VT_IDirectDrawSurface = buildVtable('IDirectDrawSurface', SURFACE_SLOTS, {
    Release: Surface_Release,                       // 0x08
    Blt: Surface_Blt,                               // 0x14
    BltFast: Surface_BltFast,                       // 0x1c
    Flip: Surface_Flip,                             // 0x2c
    GetAttachedSurface: Surface_GetAttachedSurface, // 0x30
    GetDC: Surface_GetDC,                           // 0x44
    GetSurfaceDesc: Surface_GetSurfaceDesc,         // 0x58
    Lock: Surface_Lock,                             // 0x64
    ReleaseDC: Surface_ReleaseDC,                   // 0x68
    Restore: Surface_Restore,                       // 0x6c
    SetColorKey: Surface_SetColorKey,               // 0x74
    SetPalette: Surface_SetPalette,                 // 0x7c
    Unlock: Surface_Unlock,                         // 0x80
});

// ======================================================================================================
// Frame presentation: canvas backing store = surface size (800 x 600), 565 → RGBA by bit replication.
// ======================================================================================================
let frame = null;      // ImageData reused across frames
let frame32 = null;    // Uint32Array view of frame.data

function presentPrimary(surf) {
    const canvas = H.canvas;
    if (!canvas) throw new Error('ddraw: H.canvas is not set before the first Flip (host-layer.md §4.6)');
    if (canvas.width !== surf.w) canvas.width = surf.w;     // canvas backing store 800 x 600
    if (canvas.height !== surf.h) canvas.height = surf.h;
    if (!H.ctx2d) H.ctx2d = canvas.getContext('2d');
    if (frame === null || frame.width !== surf.w || frame.height !== surf.h) {
        frame = H.ctx2d.createImageData(surf.w, surf.h);
        frame32 = new Uint32Array(frame.data.buffer, frame.data.byteOffset, surf.w * surf.h);
    }
    const px = surf.px, n = surf.w * surf.h;   // pitch == w*2, so pixels are contiguous
    for (let i = 0; i < n; i++) frame32[i] = RGBA_FROM_PIXEL[px[i]];
    H.ctx2d.putImageData(frame, 0, 0);
}

// ======================================================================================================
// IDirectDrawPalette (reached only through unreachable branches)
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

// 0x08 Release
function Palette_Release(pal) {
    return 0;
}

// 0x10 GetEntries: copies the entries into W32_PALETTEENTRY elements (+0x0 peRed, +0x1 peGreen, +0x2 peBlue,
// +0x3 peFlags).
function Palette_GetEntries(pal, flags, base, count, lpEntries) {
    const [arr, i0] = paletteEntryArray(lpEntries);
    for (let k = 0; k < count; k++) {
        const e = pal.entries[base + k];
        const d = arr[i0 + k];
        d.field_0x0 = e.r; d.field_0x1 = e.g; d.field_0x2 = e.b; d.field_0x3 = e.f;
    }
    return DD_OK;
}

// IDirectDrawPalette slot order, DirectX SDK ddraw.h. Only Release and GetEntries are called.
const PALETTE_SLOTS = ['QueryInterface', 'AddRef', 'Release', 'GetCaps', 'GetEntries', 'Initialize', 'SetEntries'];
const VT_IDirectDrawPalette = buildVtable('IDirectDrawPalette', PALETTE_SLOTS, {
    Release: Palette_Release,               // 0x08
    GetEntries: Palette_GetEntries,         // 0x10
});

// ======================================================================================================
// IDirectDraw
// ======================================================================================================

// 0x08 Release
function DD_Release(dd) {
    return 0;
}

// 0x14 CreatePalette: called only from dead code, with DDPCAPS_8BIT and an Array of 256 W32_PALETTEENTRY.
// Returns a palette object holding the entries.
function DD_CreatePalette(dd, flags, lpEntries, lplpPal, pUnkOuter) {
    if ((flags & DDPCAPS_8BIT) === 0) {
        throw new Error('IDirectDraw::CreatePalette: only DDPCAPS_8BIT is used (sub_407a35 0x407b06)');
    }
    const [arr, i0] = paletteEntryArray(lpEntries);
    const entries = [];
    for (let k = 0; k < 256; k++) {
        const s = arr[i0 + k];
        entries.push({ r: s.field_0x0 & 0xff, g: s.field_0x1 & 0xff, b: s.field_0x2 & 0xff, f: s.field_0x3 & 0xff });
    }
    lplpPal.set(comObject(VT_IDirectDrawPalette, PALETTE_SLOTS, { entries }));
    return DD_OK;
}

// 0x18 CreateSurface. The game creates two kinds:
//   primary   dwFlags CAPS|BACKBUFFERCOUNT, dwBackBufferCount 1, ddsCaps PRIMARYSURFACE|FLIP|COMPLEX;
//             sized by the display mode.
//   offscreen dwFlags CAPS|HEIGHT|WIDTH, ddsCaps OFFSCREENPLAIN. Width or height 0 (a missing bitmap file)
//             → DDERR_INVALIDPARAMS.
function DD_CreateSurface(dd, ddsd, lplpSurface, pUnkOuter) {
    const flags = ddsd.field_0x4 >>> 0;
    const caps = (flags & DDSD_CAPS) !== 0 ? (ddsd.field_0x68 >>> 0) : 0;
    let surf;
    if ((caps & DDSCAPS_PRIMARYSURFACE) !== 0) {
        if (dd.modeW === 0) {
            throw new Error('IDirectDraw::CreateSurface: primary requested before SetDisplayMode (not reached, §4.1)');
        }
        surf = makeSurface(dd.modeW, dd.modeH, caps, true);
        if ((flags & DDSD_BACKBUFFERCOUNT) !== 0 && ddsd.field_0x14 !== 0) {
            if (ddsd.field_0x14 !== 1) {
                throw new Error('IDirectDraw::CreateSurface: only dwBackBufferCount 1 is used (0x41a212)');
            }
            // UNVERIFIED: the caps DirectDraw reports for the implicit back buffer; BACKBUFFER|FLIP|COMPLEX assumed.
            surf.back = makeSurface(dd.modeW, dd.modeH, DDSCAPS_BACKBUFFER | DDSCAPS_FLIP | DDSCAPS_COMPLEX, false);
        }
        H.primary = surf;
    } else {
        if ((flags & (DDSD_WIDTH | DDSD_HEIGHT)) !== (DDSD_WIDTH | DDSD_HEIGHT)) {
            throw new Error('IDirectDraw::CreateSurface: offscreen surface without DDSD_WIDTH|DDSD_HEIGHT is not used (§4.1)');
        }
        const w = ddsd.field_0xc | 0;      // dwWidth (+0xc)
        const h = ddsd.field_0x8 | 0;      // dwHeight (+0x8)
        // Width or height 0 must fail with DDERR_INVALIDPARAMS. UNVERIFIED: a "negative" (huge unsigned)
        // size is also rejected here (DirectDraw would fail with an out-of-memory or invalid-params error).
        if (w <= 0 || h <= 0) return DDERR_INVALIDPARAMS;
        surf = makeSurface(w, h, caps, false);
    }
    lplpSurface.set(surf);
    return DD_OK;
}

// 0x50 SetCooperativeLevel: the game asks for DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN.
function DD_SetCooperativeLevel(dd, hwnd, flags) {
    dd.hwnd = hwnd;
    dd.coopFlags = flags;
    return DD_OK;
}

// 0x54 SetDisplayMode: the game asks for 800 x 600 x 16 bpp.
function DD_SetDisplayMode(dd, w, h, bpp) {
    if (w !== 0x320 || h !== 0x258 || bpp !== 0x10) {
        return DDERR_INVALIDMODE;          // UNVERIFIED: no other mode is ever requested
    }
    dd.modeW = w;
    dd.modeH = h;
    dd.modeBpp = bpp;
    return DD_OK;
}

// IDirectDraw slot order, DirectX SDK ddraw.h. Only the slots below are called (CreatePalette from dead code).
const DDRAW_SLOTS = [
    'QueryInterface', 'AddRef', 'Release', 'Compact', 'CreateClipper', 'CreatePalette', 'CreateSurface',
    'DuplicateSurface', 'EnumDisplayModes', 'EnumSurfaces', 'FlipToGDISurface', 'GetCaps', 'GetDisplayMode',
    'GetFourCCCodes', 'GetGDISurface', 'GetMonitorFrequency', 'GetScanLine', 'GetVerticalBlankStatus', 'Initialize',
    'RestoreDisplayMode', 'SetCooperativeLevel', 'SetDisplayMode', 'WaitForVerticalBlank',
];
const VT_IDirectDraw = buildVtable('IDirectDraw', DDRAW_SLOTS, {
    Release: DD_Release,                    // 0x08
    CreatePalette: DD_CreatePalette,        // 0x14
    CreateSurface: DD_CreateSurface,        // 0x18
    SetCooperativeLevel: DD_SetCooperativeLevel, // 0x50
    SetDisplayMode: DD_SetDisplayMode,      // 0x54
});

// ======================================================================================================
// DDRAW.DLL import
// ======================================================================================================

// Creates the IDirectDraw host object and stores it through lplpDD. The game passes lpGUID = 0, pUnkOuter = 0.
export function DirectDrawCreate(lpGUID, lplpDD, pUnkOuter) {
    const dd = comObject(VT_IDirectDraw, DDRAW_SLOTS, {
        hwnd: 0,
        coopFlags: 0,
        modeW: 0,
        modeH: 0,
        modeBpp: 0,
    });
    lplpDD.set(dd);
    return DD_OK;
}
