// free_40cb00.js — free functions (no owning class per _owners_final.json), batch B_40cb00.
// Strict port of: sub_40cb00, sub_40cbbb, sub_40ce4a, sub_40cf3d, sub_40d3a4.
//
// sub_40cb00 / sub_40cbbb / sub_40ce4a / sub_40cf3d are NOT functions: they are switch-case bodies inside
// CGameScreen::sub_40c2c2 (0x40c2c2..0x40d39f), reached only through its jump tables
//   0x476e9c = [0x40d2ca, 0x40cb00, 0x40cbbb, 0x40cc76, 0x40d2ca]   (jmp [4*ebx+0x476e9c] @0x40caf9)
//   0x476f04 = [0x40d2ca, 0x40ce4a, 0x40cf3d, 0x40d29c, 0x40d2ca]   (jmp [4*ebx+0x476f04] @0x40ce43)
// (table contents read from the Capone.EXE image). They have no prologue, use the parent's frame
// ([ebp-0xb8], [ebp-0xe4], ...) and its esi/edi registers, and no call or data pointer refers to them other
// than those two jump tables. _abi.json marks them `fragment_of: ["sub_40c2c2"]`, params null ("not a
// function, no ABI"). Their code is ported inline in sub_40c2c2 (CGameScreen_part3.js). They are exported
// here only as throwing stubs so that no "not yet ported" stub is generated for them.
//
// sub_40d3a4 is a real function (push ebp / mov ebp,esp prologue, ret at 0x40dc1a) with no direct call
// site and no code pointer in the image (byte search of Capone.EXE for 0x0040d3a4 finds nothing). It reads
// ecx as `this` (CGameScreen-shaped: +0x8ac/+0x8b0 scroll, +0x8b4 CWorld*, +0x900..+0x90c view rect,
// +0x924/+0x928 scroll direction, +0xae8/+0xaec scroll timing/speed) → ecx param per _abi.md Q10.
//
// Representations:
//  - [ebp-0x98..-0x8c] is a stack RECT passed to IDirectDrawSurface::BltFast → zeroInit({}, 'W32_RECT').
//  - [ebp-0xb4] / [ebp-0xb8] are 32-bit locals holding a packed pair of 16-bit cell coordinates; word
//    accesses go through lo16s/hi16s/setLo16/setHi16. [ebp-0xb4] is an out-param of sub_414a94 → localRef.
//  - [ebp-0xa0] / [ebp-0xa4] are out-params of sub_414a30 → localRef.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { byteN, highInt16, int16, irem32, localRef, setByteN, setHi16, setLo16, unported } from "../runtime/mem.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// Original: sub_40cb00 at 0x40cb00
// Jump-table case body of sub_40c2c2 (table 0x476e9c index 1); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40cb00 = unported('sub_40cb00'); // not a function: case body of sub_40c2c2, ported inline there

// Original: sub_40cbbb at 0x40cbbb
// Jump-table case body of sub_40c2c2 (table 0x476e9c index 2); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40cbbb = unported('sub_40cbbb'); // not a function: case body of sub_40c2c2, ported inline there

// Original: sub_40ce4a at 0x40ce4a
// Jump-table case body of sub_40c2c2 (table 0x476f04 index 1); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40ce4a = unported('sub_40ce4a'); // not a function: case body of sub_40c2c2, ported inline there

// Original: sub_40cf3d at 0x40cf3d
// Jump-table case body of sub_40c2c2 (table 0x476f04 index 2); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40cf3d = unported('sub_40cf3d'); // not a function: case body of sub_40c2c2, ported inline there

// Original: sub_40d3a4 at 0x40d3a4
// arg1 = ecx (this, [ebp-0xc0]). Scroll step: adjusts scroll speed +0xaec from the tick delta, shifts the
// back buffer by BltFast, moves the scroll origin +0x8ac/+0x8b0 and redraws the exposed strips.
// Returns eax of sub_41ea50 (tail at 0x40dc0f).
/** Accelerates scrolling, shifts the back buffer and redraws the exposed map strips. */
export function scrollMapViewStep(screen) {
    let edi, esi, eax, edx;
    // DirectDraw surface; BltFast target
    const backBuffer = G.data_477994.getBackBuffer();
    // BltFast source surface
    const primary = G.data_477994.getPrimarySurface();
    edi = 0;
    let stripY = edi;
    let blitX = screen.field_0x900;
    esi = screen.field_0x904;
    // 0x40d3ff..0x40d40d: cmp eax,[this+0xae8]+0x15e
    if ((readTickCount() | 0) > ((screen.field_0xae8 + 0x15e) | 0)) {   // signed compare (jle)
        screen.field_0xaec = 0xa;
    } else {
        screen.field_0xaec = (screen.field_0xaec + 0xa) | 0;
        if (screen.field_0xaec > 0x32) {
            screen.field_0xaec = 0x32;
        }
    }
    screen.field_0xae8 = readTickCount() | 0;                   // 0x40d43d..0x40d448 (i32 field, §2 truncation)
    // [ebp-0x98] RECT
    const rect = zeroInit({}, 'W32_RECT');
    rect.field_0x0 = edi;                                // left = 0
    edx = 0x17c;
    rect.field_0x4 = edx;                                // top = 0x17c
    rect.field_0x8 = 0x320;                              // right = 0x320
    rect.field_0xc = 0x258;                              // bottom = 0x258
    // IDirectDrawSurface::BltFast; DDBLTFAST_WAIT = 0x10; result unused
    backBuffer.bltFast(edi, edx, primary, rect, 0x10);
    rect.field_0x0 = screen.field_0x900;
    rect.field_0x4 = screen.field_0x904;
    rect.field_0x8 = (screen.field_0x900 + screen.field_0x908) | 0;
    edx = (screen.field_0x904 + screen.field_0x90c) | 0;
    rect.field_0xc = edx;
    if (edx > 0x17c) {
        rect.field_0xc = 0x17c;
    }
    // switch on [this+0x924]
    edx = screen.field_0x924;
    if (edx === edi) {
        screen.field_0x8ac = (screen.field_0x8ac - screen.field_0xaec) | 0;
        if (screen.field_0x8ac < edi) {
            screen.field_0x8ac = edi;
        }
        edi = screen.field_0x900;
        rect.field_0x8 = ((edi + screen.field_0x908) | 0) - screen.field_0xaec | 0;
        blitX = (screen.field_0x900 + screen.field_0xaec) | 0;
    } else if (edx === 1) {
        screen.field_0x8ac = (screen.field_0x8ac + screen.field_0xaec) | 0;
        // (cwde sub_414cd0(world) + movsx cx sub_414cf0(world)) * [0x476b10] - [this+0x908]
        //   (edx = &this+0x8b4 survives both calls: neither callee writes edx)
        eax = int16(screen.field_0x8b4.getMapWidth());
        eax = (eax + int16(screen.field_0x8b4.getMapHeight())) | 0;
        eax = Math.imul(eax, ro_i32(0x476b10));
        eax = (eax - screen.field_0x908) | 0;
        if (eax < screen.field_0x8ac) {
            eax = int16(screen.field_0x8b4.getMapWidth());     // 0x40d5a9; 0x40d5ae: cwde
            eax = (eax + int16(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d5b2; 0x40d5b9: movsx ecx,cx; 0x40d5bd
            eax = Math.imul(eax, ro_i32(0x476b10));
            eax = (eax - screen.field_0x908) | 0;
            screen.field_0x8ac = eax;
        }
        edi = screen.field_0x900;                            // 0x40d5da ([ebp-0x48])
        const viewX = edi;
        edi = (edi + screen.field_0x908) | 0;
        edx = screen.field_0xaec;
        edi = (edi - edx) | 0;
        rect.field_0x0 = (viewX + edx) | 0;
        blitX = screen.field_0x900;
    }
    // switch on [this+0x928]
    edx = screen.field_0x928;
    if (edx === 0) {
        screen.field_0x8b0 = (screen.field_0x8b0 - screen.field_0xaec) | 0;
        eax = (-ro_i32(0x476b04)) | 0;
        if (screen.field_0x8b0 < eax) {
            screen.field_0x8b0 = eax;
        }
        edx = screen.field_0x904;
        stripY = edx;
        edx = ((edx + screen.field_0x90c) | 0) - screen.field_0xaec | 0;
        rect.field_0xc = edx;
        if (edx > 0x14a) {
            rect.field_0xc = 0x14a;
        }
        esi = (screen.field_0x904 + screen.field_0xaec) | 0;
    } else if (edx === 1) {
        screen.field_0x8b0 = (screen.field_0x8b0 + screen.field_0xaec) | 0;
        eax = int16(screen.field_0x8b4.getMapWidth());         // 0x40d6b7; 0x40d6bc: cwde
        eax = (eax + int16(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d6c0; 0x40d6c7: movsx ecx,cx; 0x40d6cb
        eax = Math.imul(eax, ro_i32(0x476b14));
        eax = (eax - screen.field_0x90c) | 0;
        if (eax < screen.field_0x8b0) {
            eax = int16(screen.field_0x8b4.getMapWidth());     // 0x40d6e9; 0x40d6ee: cwde
            eax = (eax + int16(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d6f2; 0x40d6f9; 0x40d6fd
            eax = Math.imul(eax, ro_i32(0x476b14));
            eax = (eax - screen.field_0x90c) | 0;
            screen.field_0x8b0 = eax;
        }
        edx = ((screen.field_0x904 + screen.field_0x90c) | 0) - screen.field_0xaec | 0;
        stripY = edx;
        if (edx > 0x14a) {
            stripY = 0x14a;
        }
        rect.field_0x4 = (screen.field_0x904 + screen.field_0xaec) | 0;
        esi = screen.field_0x904;
    }
    // IDirectDrawSurface::BltFast; result unused
    backBuffer.bltFast(blitX, esi, primary, rect, 0x10);

    // Locals shared by both redraw passes
    let toggle;                                            // [ebp-0xa8] toggle (dword compared, low byte xor'ed)
    let rowLimit;                                            // [ebp-0xac] row loop limit
    let colLimit;                                            // [ebp-0xb0] column loop limit
    let cell;                                            // [ebp-0xb8] packed cell (lo16 / hi16 at -0xb6)
    let drawY;                                            // [ebp-0x9c] screen y of the current row
    const cellScreenX = localRef(0);                            // [ebp-0xa0] out-param of sub_414a30 (screen x); written before read
    const cellScreenY = localRef(0);                            // [ebp-0xa4] row coordinate / out-param of sub_414a30
    const nextCell = localRef(0);                            // [ebp-0xb4] packed cell out-param of sub_414a94 (both words written)

    // ---- horizontal strip (column) redraw ----
    if (!(screen.field_0x924 < 0)) {
        eax = screen.field_0x904;                            // 0x40d78f ([ebp-0x34])
        screen.field_0x1c.setClipRect(edi, eax, (screen.field_0xaec + edi) | 0, (eax + screen.field_0x90c) | 0);
        toggle = 0;
        esi = screen.field_0x8b0;
        const colScrollY = esi;
        esi = ((esi - irem32(esi, ro_i32(0x476b14), 0x40d7ce)) | 0) - ro_i32(0x476b0c) | 0;
        edx = (colScrollY + screen.field_0x90c) | 0;
        eax = (ro_i32(0x476b14) - irem32(edx, ro_i32(0x476b14), 0x40d7f2)) | 0;
        edx = (edx + eax) | 0;
        edx = (edx + ro_i32(0x476b04)) | 0;
        rowLimit = edx;
        if (screen.field_0x924 === 1) {
            edi = screen.field_0x8ac;                        // 0x40d813 ([ebp-0x2c])
            const rScrollX = edi;
            edi = (edi + screen.field_0x908) | 0;
            // sar eax → signed /2 ([ebp-0x28], ebx)
            const rHalfW = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
            const rRight = edi;
            edi = (edi + ((rHalfW - irem32(edi, rHalfW, 0x40d836)) | 0)) | 0;
            edx = (rRight - screen.field_0xaec) | 0;
            // idiv [0x476b08] of [ebp-0x2c]; sub edx,rem
            edx = ((edx - irem32(rScrollX, ro_i32(0x476b08), 0x40d84e)) | 0) - ro_i32(0x476b08) | 0;
            colLimit = edx;
        } else {
            edi = screen.field_0x8ac;                        // 0x40d86d ([ebp-0x20])
            const lScrollX = edi;
            edi = (edi + screen.field_0xaec) | 0;
            // signed [0x476b00] / 2 ([ebp-0x1c])
            const lHalfW = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
            eax = (lScrollX + screen.field_0x908) | 0;
            edi = (edi + ((lHalfW - irem32(eax, lHalfW, 0x40d897)) | 0)) | 0;
            colLimit = ((lScrollX - irem32(lScrollX, ro_i32(0x476b08), 0x40d8a4)) | 0) - ro_i32(0x476b08) | 0;
        }
        cellScreenY.set(esi);
        screen.screenToCell(edi, esi, nextCell);
        if (!(cellScreenY.get() > rowLimit)) {
            for (;;) {
                cell = nextCell.get();
                if (toggle === 0) {
                    nextCell.set(setLo16(nextCell.get(), int16(nextCell.get()) + 1));
                } else {
                    nextCell.set(setHi16(nextCell.get(), highInt16(nextCell.get()) + 1));
                }
                toggle = setByteN(toggle, 0, byteN(toggle, 0) ^ 1);
                // mov ecx,this
                screen.cellToScreen(cell, cellScreenX, cellScreenY);
                drawY = ((cellScreenY.get() - screen.field_0x8b0) | 0) + screen.field_0x904 | 0;
                esi = ((cellScreenX.get() - screen.field_0x8ac) | 0) + screen.field_0x900 | 0;
                if (cellScreenX.get() >= colLimit) {
                    do {
                        if (screen.field_0x8b4.isCellInMapBounds(cell) !== 0) {
                            eax = screen.field_0x8b4.getCellObjectId(cell);
                            const obj = screen.field_0x8b4.getObjectById(eax);
                            // Draw; result unused
                            obj.draw(screen.field_0x1c, esi, drawY, cell, screen.field_0x92c);
                        }
                        cellScreenX.set((cellScreenX.get() - ro_i32(0x476b08)) | 0);
                        esi = (esi - ro_i32(0x476b08)) | 0;
                        cell = setLo16(cell, int16(cell) - 1);
                        cell = setHi16(cell, highInt16(cell) + 1);
                    } while (cellScreenX.get() >= colLimit);
                }
                cellScreenY.set((cellScreenY.get() + ro_i32(0x476b14)) | 0);
                if (!(cellScreenY.get() <= rowLimit)) break;
            }
        }
    }

    // ---- vertical strip (row) redraw ----
    if (!(screen.field_0x928 < 0)) {
        edx = screen.field_0x900;                            // 0x40d9dd ([ebp-0x18])
        screen.field_0x1c.setClipRect(edx, stripY, (edx + screen.field_0x908) | 0, (screen.field_0xaec + stripY) | 0);
        toggle = 0;
        if (screen.field_0x928 === 0) {
            esi = screen.field_0x8b0;
            const upScrollY = esi;
            esi = ((esi - irem32(esi, ro_i32(0x476b14), 0x40da21)) | 0) - ro_i32(0x476b0c) | 0;
            //                     pop edx; sub edx,rem; pop eax; add eax,edx; add eax,[0x476b04]
            eax = (upScrollY + screen.field_0xaec) | 0;
            edx = (ro_i32(0x476b14) - irem32((upScrollY + screen.field_0x90c) | 0, ro_i32(0x476b14), 0x40da53)) | 0;
            eax = (eax + edx) | 0;
            eax = (eax + ro_i32(0x476b04)) | 0;
            rowLimit = eax;
        } else {
            esi = screen.field_0x8b0;                        // 0x40da75 ([ebp-0x10])
            const downScrollY = esi;
            esi = (esi + screen.field_0x90c) | 0;
            const downBottom = esi;
            esi = (esi - screen.field_0xaec) | 0;
            esi = (esi - irem32(downScrollY, ro_i32(0x476b14), 0x40da91)) | 0;
            esi = (esi - ro_i32(0x476b0c)) | 0;
            eax = (downBottom + ((ro_i32(0x476b14) - irem32(downBottom, ro_i32(0x476b14), 0x40daaa)) | 0)) | 0;
            eax = (eax + ro_i32(0x476b04)) | 0;
            rowLimit = eax;
        }
        edi = screen.field_0x8ac;                            // 0x40dac3 ([ebp-0x8])
        const rowScrollX = edi;
        edi = (edi + screen.field_0x908) | 0;
        // signed [0x476b00] / 2 ([ebp-0x4], ebx)
        const rowHalfW = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
        edi = (edi + ((rowHalfW - irem32(edi, rowHalfW, 0x40dae6)) | 0)) | 0;
        // sub edx,rem
        colLimit = ((rowScrollX - irem32(rowScrollX, ro_i32(0x476b08), 0x40daf4)) | 0) - ro_i32(0x476b08) | 0;
        cellScreenY.set(esi);
        screen.screenToCell(edi, esi, nextCell);
        if (!(cellScreenY.get() > rowLimit)) {
            for (;;) {
                cell = nextCell.get();
                if (toggle === 0) {
                    nextCell.set(setLo16(nextCell.get(), int16(nextCell.get()) + 1));
                } else {
                    nextCell.set(setHi16(nextCell.get(), highInt16(nextCell.get()) + 1));
                }
                toggle = setByteN(toggle, 0, byteN(toggle, 0) ^ 1);
                // mov ecx,this
                screen.cellToScreen(cell, cellScreenX, cellScreenY);
                drawY = ((cellScreenY.get() - screen.field_0x8b0) | 0) + screen.field_0x904 | 0;
                esi = ((cellScreenX.get() - screen.field_0x8ac) | 0) + screen.field_0x900 | 0;
                if (cellScreenX.get() >= colLimit) {
                    do {
                        if (screen.field_0x8b4.isCellInMapBounds(cell) !== 0) {
                            eax = screen.field_0x8b4.getCellObjectId(cell);
                            const obj = screen.field_0x8b4.getObjectById(eax);
                            // Draw; result unused
                            obj.draw(screen.field_0x1c, esi, drawY, cell, screen.field_0x92c);
                        }
                        cellScreenX.set((cellScreenX.get() - ro_i32(0x476b08)) | 0);
                        esi = (esi - ro_i32(0x476b08)) | 0;
                        cell = setLo16(cell, int16(cell) - 1);
                        cell = setHi16(cell, highInt16(cell) + 1);
                    } while (cellScreenX.get() >= colLimit);
                }
                cellScreenY.set((cellScreenY.get() + ro_i32(0x476b14)) | 0);
                if (!(cellScreenY.get() <= rowLimit)) break;
            }
        }
    }
    // eax returned
    return G.data_477994.flipPrimarySurface();
}
