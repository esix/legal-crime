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
// Representations (_conventions.md §12):
//  - [ebp-0x98..-0x8c] is a stack RECT passed to IDirectDrawSurface::BltFast → zeroInit({}, 'W32_RECT') (§12d).
//  - [ebp-0xb4] / [ebp-0xb8] are 32-bit locals holding a packed pair of 16-bit cell coordinates; word
//    accesses go through lo16s/hi16s/setLo16/setHi16 (§3). [ebp-0xb4] is an out-param of sub_414a94 → localRef.
//  - [ebp-0xa0] / [ebp-0xa4] are out-params of sub_414a30 → localRef (§4).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { byteN, hi16s, irem32, lo16s, localRef, setByteN, setHi16, setLo16, unported } from "../runtime/mem.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// Port of sub_40cb00 — PseudoC-result/sub_40cb00.c; ghidra (absent, inside fcn.0040c2c2.c); disasm 0x40cb00
// Jump-table case body of sub_40c2c2 (table 0x476e9c index 1); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40cb00 = unported('sub_40cb00'); // not a function: case body of sub_40c2c2, ported inline there

// Port of sub_40cbbb — PseudoC-result/sub_40cbbb.c; ghidra (absent, inside fcn.0040c2c2.c); disasm 0x40cbbb
// Jump-table case body of sub_40c2c2 (table 0x476e9c index 2); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40cbbb = unported('sub_40cbbb'); // not a function: case body of sub_40c2c2, ported inline there

// Port of sub_40ce4a — PseudoC-result/sub_40ce4a.c; ghidra (absent, inside fcn.0040c2c2.c); disasm 0x40ce4a
// Jump-table case body of sub_40c2c2 (table 0x476f04 index 1); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40ce4a = unported('sub_40ce4a'); // not a function: case body of sub_40c2c2, ported inline there

// Port of sub_40cf3d — PseudoC-result/sub_40cf3d.c; ghidra (absent, inside fcn.0040c2c2.c); disasm 0x40cf3d
// Jump-table case body of sub_40c2c2 (table 0x476f04 index 2); not a function (_abi.json fragment_of sub_40c2c2).
export const sub_40cf3d = unported('sub_40cf3d'); // not a function: case body of sub_40c2c2, ported inline there

// Port of sub_40d3a4 — PseudoC-result/sub_40d3a4.c; ghidra fcn.0040d3a4.c (absent); disasm 0x40d3a4
// arg1 = ecx (this, [ebp-0xc0]). Scroll step: adjusts scroll speed +0xaec from the tick delta, shifts the
// back buffer by BltFast, moves the scroll origin +0x8ac/+0x8b0 and redraws the exposed strips.
// Returns eax of sub_41ea50 (tail at 0x40dc0f).
/** Accelerates scrolling, shifts the back buffer and redraws the exposed map strips. */
export function scrollMapViewStep(screen) {
    let edi, esi, eax, edx;
    // 0x40d3b6: mov ecx,[0x477994]; call 0x41ab62 → ebx (DirectDraw surface; BltFast target)
    const ebx = G.data_477994.getBackBuffer();
    // 0x40d3c3: mov ecx,[0x477994]; call 0x407800 → [ebp-0xbc] (BltFast source surface)
    const var_bc = G.data_477994.getPrimarySurface();
    edi = 0;                                               // 0x40d3d4: xor edi,edi
    let var_88 = edi;                                      // 0x40d3d6: mov [ebp-0x88],edi
    let var_84 = screen.field_0x900;                         // 0x40d3e2..0x40d3e8: [ebp-0x84] = [this+0x900]
    esi = screen.field_0x904;                                // 0x40d3ee: mov esi,[ecx+0x904]
    // 0x40d3f4: call 0x408b87 (ecx = this, not read); 0x40d3ff..0x40d40d: cmp eax,[this+0xae8]+0x15e; jle
    if ((readTickCount() | 0) > ((screen.field_0xae8 + 0x15e) | 0)) {   // signed compare (jle)
        screen.field_0xaec = 0xa;                            // 0x40d40f: mov dword [ecx+0xaec],0xa
    } else {
        screen.field_0xaec = (screen.field_0xaec + 0xa) | 0;   // 0x40d421: add dword [ecx+0xaec],0xa
        if (screen.field_0xaec > 0x32) {                     // 0x40d42e..0x40d435: cmp edx,0x32; jle
            screen.field_0xaec = 0x32;                       // 0x40d437
        }
    }
    screen.field_0xae8 = readTickCount() | 0;                   // 0x40d43d..0x40d448 (i32 field, §2 truncation)
    // [ebp-0x98] RECT (§12d)
    const var_98 = zeroInit({}, 'W32_RECT');
    var_98.field_0x0 = edi;                                // 0x40d44e: left = 0
    edx = 0x17c;                                           // 0x40d454
    var_98.field_0x4 = edx;                                // 0x40d459: top = 0x17c
    var_98.field_0x8 = 0x320;                              // 0x40d45f: right = 0x320
    var_98.field_0xc = 0x258;                              // 0x40d469: bottom = 0x258
    // 0x40d473..0x40d487: push 0x10; push &rect; push [ebp-0xbc]; push edx; push edi; push ebx;
    //                     call [[ebx]+0x1c] (IDirectDrawSurface::BltFast; DDBLTFAST_WAIT = 0x10; result unused)
    ebx.bltFast(edi, edx, var_bc, var_98, 0x10);
    var_98.field_0x0 = screen.field_0x900;                   // 0x40d490..0x40d496
    var_98.field_0x4 = screen.field_0x904;                   // 0x40d49c..0x40d4a2
    var_98.field_0x8 = (screen.field_0x900 + screen.field_0x908) | 0;   // 0x40d4a8..0x40d4b4
    edx = (screen.field_0x904 + screen.field_0x90c) | 0;      // 0x40d4ba..0x40d4c0
    var_98.field_0xc = edx;                                // 0x40d4c6
    if (edx > 0x17c) {                                     // 0x40d4cc: cmp edx,0x17c; jle
        var_98.field_0xc = 0x17c;                          // 0x40d4d4
    }
    // 0x40d4e4..0x40d4f3: switch on [this+0x924]
    edx = screen.field_0x924;
    if (edx === edi) {                                     // 0x40d4ea: cmp edx,edi (0); je 0x40d4f8
        // 0x40d4f8
        screen.field_0x8ac = (screen.field_0x8ac - screen.field_0xaec) | 0;   // 0x40d504: sub [ecx+0x8ac],edx
        if (screen.field_0x8ac < edi) {                      // 0x40d510: cmp edx,edi; jns (edi = 0 → sign test)
            screen.field_0x8ac = edi;                        // 0x40d514
        }
        edi = screen.field_0x900;                            // 0x40d520: mov edi,[ecx+0x900] ([ebp-0x44])
        var_98.field_0x8 = ((edi + screen.field_0x908) | 0) - screen.field_0xaec | 0;   // 0x40d529..0x40d538
        var_84 = (screen.field_0x900 + screen.field_0xaec) | 0;   // 0x40d53e..0x40d54a
    } else if (edx === 1) {                                // 0x40d4ee: cmp edx,1; je 0x40d555
        // 0x40d555..0x40d561: add [this+0x8ac],[this+0xaec]; [ebp-0x50] = &this+0x8ac; edx = &this+0x8b4
        screen.field_0x8ac = (screen.field_0x8ac + screen.field_0xaec) | 0;
        // 0x40d572..0x40d597: (cwde sub_414cd0(world) + movsx cx sub_414cf0(world)) * [0x476b10] - [this+0x908]
        //   (edx = &this+0x8b4 survives both calls: neither callee writes edx)
        eax = lo16s(screen.field_0x8b4.getMapWidth());         // 0x40d574: call; 0x40d579: cwde
        eax = (eax + lo16s(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d57d: call; 0x40d584: movsx ecx,cx; 0x40d588
        eax = Math.imul(eax, ro_i32(0x476b10));            // 0x40d58a: imul eax,[0x476b10]
        eax = (eax - screen.field_0x908) | 0;                // 0x40d597
        if (eax < screen.field_0x8ac) {                      // 0x40d5a0: cmp eax,[edi]; jge 0x40d5d4
            eax = lo16s(screen.field_0x8b4.getMapWidth());     // 0x40d5a9; 0x40d5ae: cwde
            eax = (eax + lo16s(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d5b2; 0x40d5b9: movsx ecx,cx; 0x40d5bd
            eax = Math.imul(eax, ro_i32(0x476b10));        // 0x40d5bf
            eax = (eax - screen.field_0x908) | 0;            // 0x40d5cc
            screen.field_0x8ac = eax;                        // 0x40d5d2: mov [edi],eax
        }
        edi = screen.field_0x900;                            // 0x40d5da ([ebp-0x48])
        const var_48 = edi;
        edi = (edi + screen.field_0x908) | 0;                // 0x40d5e3
        edx = screen.field_0xaec;                            // 0x40d5e9
        edi = (edi - edx) | 0;                             // 0x40d5ef
        var_98.field_0x0 = (var_48 + edx) | 0;             // 0x40d5f1..0x40d5f6
        var_84 = screen.field_0x900;                         // 0x40d5fc..0x40d602
    }
    // 0x40d608..0x40d61d: switch on [this+0x928]
    edx = screen.field_0x928;
    if (edx === 0) {                                       // 0x40d614: test edx,edx; je 0x40d622
        // 0x40d622
        screen.field_0x8b0 = (screen.field_0x8b0 - screen.field_0xaec) | 0;   // 0x40d62e
        eax = (-ro_i32(0x476b04)) | 0;                     // 0x40d63a: mov eax,[0x476b04]; 0x40d63f: neg eax ([ebp-0x38])
        if (screen.field_0x8b0 < eax) {                      // 0x40d641: cmp edx,eax; jge 0x40d64e
            screen.field_0x8b0 = eax;                        // 0x40d648
        }
        edx = screen.field_0x904;                            // 0x40d654
        var_88 = edx;                                      // 0x40d65a
        edx = ((edx + screen.field_0x90c) | 0) - screen.field_0xaec | 0;   // 0x40d660..0x40d666
        var_98.field_0xc = edx;                            // 0x40d66c
        if (edx > 0x14a) {                                 // 0x40d672..0x40d679: cmp edx,0x14a; jle
            var_98.field_0xc = 0x14a;                      // 0x40d67b
        }
        esi = (screen.field_0x904 + screen.field_0xaec) | 0;   // 0x40d687..0x40d68d
    } else if (edx === 1) {                                // 0x40d618: cmp edx,1; je 0x40d698
        // 0x40d698..0x40d6a4: add [this+0x8b0],[this+0xaec]; [ebp-0x40] = &this+0x8b0; edx = &this+0x8b4
        screen.field_0x8b0 = (screen.field_0x8b0 + screen.field_0xaec) | 0;
        eax = lo16s(screen.field_0x8b4.getMapWidth());         // 0x40d6b7; 0x40d6bc: cwde
        eax = (eax + lo16s(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d6c0; 0x40d6c7: movsx ecx,cx; 0x40d6cb
        eax = Math.imul(eax, ro_i32(0x476b14));            // 0x40d6cd: imul eax,[0x476b14]
        eax = (eax - screen.field_0x90c) | 0;                // 0x40d6da
        if (eax < screen.field_0x8b0) {                      // 0x40d6e3: cmp eax,[esi]; jge 0x40d714
            eax = lo16s(screen.field_0x8b4.getMapWidth());     // 0x40d6e9; 0x40d6ee: cwde
            eax = (eax + lo16s(screen.field_0x8b4.getMapHeight())) | 0;   // 0x40d6f2; 0x40d6f9; 0x40d6fd
            eax = Math.imul(eax, ro_i32(0x476b14));        // 0x40d6ff
            eax = (eax - screen.field_0x90c) | 0;            // 0x40d70c
            screen.field_0x8b0 = eax;                        // 0x40d712: mov [esi],eax
        }
        edx = ((screen.field_0x904 + screen.field_0x90c) | 0) - screen.field_0xaec | 0;   // 0x40d71a..0x40d726
        var_88 = edx;                                      // 0x40d72c
        if (edx > 0x14a) {                                 // 0x40d732..0x40d739: cmp edx,0x14a; jle
            var_88 = 0x14a;                                // 0x40d73b
        }
        var_98.field_0x4 = (screen.field_0x904 + screen.field_0xaec) | 0;   // 0x40d747..0x40d753
        esi = screen.field_0x904;                            // 0x40d759
    }
    // 0x40d75f..0x40d778: push 0x10; push &rect; push [ebp-0xbc]; push esi; push [ebp-0x84]; push ebx;
    //                     call [[ebx]+0x1c] (IDirectDrawSurface::BltFast; result unused)
    ebx.bltFast(var_84, esi, var_bc, var_98, 0x10);

    // Locals shared by both redraw passes
    let var_a8;                                            // [ebp-0xa8] toggle (dword compared, low byte xor'ed)
    let var_ac;                                            // [ebp-0xac] row loop limit
    let var_b0;                                            // [ebp-0xb0] column loop limit
    let var_b8;                                            // [ebp-0xb8] packed cell (lo16 / hi16 at -0xb6)
    let var_9c;                                            // [ebp-0x9c] screen y of the current row
    const var_a0 = localRef(0);                            // [ebp-0xa0] out-param of sub_414a30 (screen x); written before read
    const var_a4 = localRef(0);                            // [ebp-0xa4] row coordinate / out-param of sub_414a30
    const var_b4 = localRef(0);                            // [ebp-0xb4] packed cell out-param of sub_414a94 (both words written)

    // ---- horizontal strip (column) redraw ----
    if (!(screen.field_0x924 < 0)) {                         // 0x40d783: cmp [ecx+0x924],0; js 0x40d9bc
        eax = screen.field_0x904;                            // 0x40d78f ([ebp-0x34])
        // 0x40d798..0x40d7b0: push eax+[this+0x90c]; push [this+0xaec]+edi; push [this+0x904]; push edi;
        //                     mov ecx,[this+0x1c]; call 0x414d10
        screen.field_0x1c.setClipRect(edi, eax, (screen.field_0xaec + edi) | 0, (eax + screen.field_0x90c) | 0);
        var_a8 = 0;                                        // 0x40d7b5
        esi = screen.field_0x8b0;                            // 0x40d7c5
        const var_30 = esi;                                // 0x40d7d4
        esi = ((esi - irem32(esi, ro_i32(0x476b14), 0x40d7ce)) | 0) - ro_i32(0x476b0c) | 0;   // 0x40d7cb..0x40d7d9: idiv; sub esi,edx; sub esi,[0x476b0c]
        edx = (var_30 + screen.field_0x90c) | 0;             // 0x40d7df..0x40d7e2
        // 0x40d7e8..0x40d7fe: push edx; push [0x476b14]; idiv; pop eax; sub eax,edx; pop edx; add edx,eax; add edx,[0x476b04]
        eax = (ro_i32(0x476b14) - irem32(edx, ro_i32(0x476b14), 0x40d7f2)) | 0;
        edx = (edx + eax) | 0;
        edx = (edx + ro_i32(0x476b04)) | 0;
        var_ac = edx;                                      // 0x40d804
        if (screen.field_0x924 === 1) {                      // 0x40d80a: cmp [ecx+0x924],1; jne 0x40d867
            edi = screen.field_0x8ac;                        // 0x40d813 ([ebp-0x2c])
            const var_2c = edi;
            edi = (edi + screen.field_0x908) | 0;            // 0x40d81c
            // 0x40d822..0x40d82a: mov eax,[0x476b00]; cdq; sub eax,edx; sar eax → signed /2 ([ebp-0x28], ebx)
            const var_28 = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
            const var_24 = edi;                            // 0x40d83b
            edi = (edi + ((var_28 - irem32(edi, var_28, 0x40d836)) | 0)) | 0;   // 0x40d830..0x40d83e: idiv ebx; pop eax; sub eax,edx; add edi,eax
            edx = (var_24 - screen.field_0xaec) | 0;         // 0x40d840..0x40d843
            // 0x40d849..0x40d859: push edx; idiv [0x476b08] of [ebp-0x2c]; pop edx; sub edx,rem; sub edx,[0x476b08]
            edx = ((edx - irem32(var_2c, ro_i32(0x476b08), 0x40d84e)) | 0) - ro_i32(0x476b08) | 0;
            var_b0 = edx;                                  // 0x40d85f
        } else {
            // 0x40d867
            edi = screen.field_0x8ac;                        // 0x40d86d ([ebp-0x20])
            const var_20 = edi;
            edi = (edi + screen.field_0xaec) | 0;            // 0x40d876
            // 0x40d87c..0x40d884: signed [0x476b00] / 2 ([ebp-0x1c])
            const var_1c = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
            eax = (var_20 + screen.field_0x908) | 0;         // 0x40d88a..0x40d88d
            edi = (edi + ((var_1c - irem32(eax, var_1c, 0x40d897)) | 0)) | 0;   // 0x40d893..0x40d89c: idiv ecx; pop eax; sub eax,edx; add edi,eax
            // 0x40d89e..0x40d8ac: ecx = [ebp-0x20]; idiv [0x476b08]; sub ecx,edx; sub ecx,[0x476b08]
            var_b0 = ((var_20 - irem32(var_20, ro_i32(0x476b08), 0x40d8a4)) | 0) - ro_i32(0x476b08) | 0;   // 0x40d8b2
        }
        var_a4.set(esi);                                   // 0x40d8b8: mov [ebp-0xa4],esi
        // 0x40d8be..0x40d8cd: push &[ebp-0xb4]; push esi; push edi; mov ecx,[ebp-0xc0]; call 0x414a94
        screen.screenToCell(edi, esi, var_b4);
        if (!(var_a4.get() > var_ac)) {                    // 0x40d8d2..0x40d8de: cmp; jg 0x40d9bc
            // 0x40d8e4..0x40d919: [ebp-0x78..-0x6c] = &this+0x8b0, &this+0x904, &this+0x8ac, &this+0x900
            for (;;) {
                // 0x40d91c
                var_b8 = var_b4.get();                     // 0x40d91c..0x40d922: [ebp-0xb8] = [ebp-0xb4]
                if (var_a8 === 0) {                        // 0x40d928: cmp dword [ebp-0xa8],0; jne 0x40d93a
                    var_b4.set(setLo16(var_b4.get(), lo16s(var_b4.get()) + 1));   // 0x40d931: inc word [ebp-0xb4]
                } else {
                    var_b4.set(setHi16(var_b4.get(), hi16s(var_b4.get()) + 1));   // 0x40d93a: inc word [ebp-0xb2]
                }
                var_a8 = setByteN(var_a8, 0, byteN(var_a8, 0) ^ 1);   // 0x40d941: xor byte [ebp-0xa8],1
                // 0x40d948..0x40d962: push &[ebp-0xa4]; push &[ebp-0xa0]; push [ebp-0xb8]; mov ecx,this; call 0x414a30
                screen.cellToScreen(var_b8, var_a0, var_a4);
                // 0x40d967..0x40d977: [ebp-0x9c] = [ebp-0xa4] - [this+0x8b0] + [this+0x904]
                var_9c = ((var_a4.get() - screen.field_0x8b0) | 0) + screen.field_0x904 | 0;
                // 0x40d97d..0x40d98b: esi = [ebp-0xa0] - [this+0x8ac] + [this+0x900]
                esi = ((var_a0.get() - screen.field_0x8ac) | 0) + screen.field_0x900 | 0;
                if (var_a0.get() >= var_b0) {              // 0x40d98d..0x40d999: cmp eax,[ebp-0xb0]; jge 0x40dc1b
                    // 0x40dc1b..0x40dc3f: edi = &this+0x8b4; [ebp-0x80] = &this+0x92c; [ebp-0x7c] = &this+0x1c
                    do {
                        // 0x40dc42..0x40dc4a: push [ebp-0xb8]; mov ecx,[edi]; call 0x43bfb0
                        if (screen.field_0x8b4.isCellInMapBounds(var_b8) !== 0) {   // 0x40dc4f: test eax,eax; je 0x40dc8b
                            // 0x40dc53..0x40dc5b: push [ebp-0xb8]; mov ecx,[edi]; call 0x43ab00
                            eax = screen.field_0x8b4.getCellObjectId(var_b8);
                            // 0x40dc60..0x40dc65: push eax; mov ecx,[edi]; call [[ecx]+0x4]
                            const obj = screen.field_0x8b4.getObjectById(eax);   // 0x40dc68: mov ebx,eax
                            // 0x40dc6a..0x40dc85: push [this+0x92c]; push [ebp-0xb8]; push [ebp-0x9c]; push esi;
                            //                     push [this+0x1c]; mov ecx,ebx; call [[ebx]+0xa4] (Draw; result unused)
                            obj.draw(screen.field_0x1c, esi, var_9c, var_b8, screen.field_0x92c);
                        }
                        // 0x40dc8b..0x40dc97: ecx = [0x476b08]; sub [ebp-0xa0],ecx; sub esi,ecx
                        var_a0.set((var_a0.get() - ro_i32(0x476b08)) | 0);
                        esi = (esi - ro_i32(0x476b08)) | 0;
                        var_b8 = setLo16(var_b8, lo16s(var_b8) - 1);   // 0x40dc99: dec word [ebp-0xb8]
                        var_b8 = setHi16(var_b8, hi16s(var_b8) + 1);   // 0x40dca0: inc word [ebp-0xb6]
                    } while (var_a0.get() >= var_b0);      // 0x40dca7..0x40dcb3: cmp; jge 0x40dc42
                    // 0x40dcb5: jmp 0x40d99f
                }
                // 0x40d99f..0x40d9a4: add [ebp-0xa4],[0x476b14]
                var_a4.set((var_a4.get() + ro_i32(0x476b14)) | 0);
                if (!(var_a4.get() <= var_ac)) break;      // 0x40d9aa..0x40d9b6: cmp; jle 0x40d91c
            }
        }
    }

    // ---- vertical strip (row) redraw ----
    // 0x40d9bc
    if (!(screen.field_0x928 < 0)) {                         // 0x40d9c4: cmp [eax+0x928],0; js 0x40dc09
        // 0x40d9d0..0x40d9fa: push [this+0xaec]+[ebp-0x88]; push [this+0x900]+[this+0x908]; push [ebp-0x88];
        //                     push [this+0x900]; mov ecx,[this+0x1c]; call 0x414d10
        edx = screen.field_0x900;                            // 0x40d9dd ([ebp-0x18])
        screen.field_0x1c.setClipRect(edx, var_88, (edx + screen.field_0x908) | 0, (screen.field_0xaec + var_88) | 0);
        var_a8 = 0;                                        // 0x40d9ff
        if (screen.field_0x928 === 0) {                      // 0x40da0f: cmp [eax+0x928],0; jne 0x40da6f
            esi = screen.field_0x8b0;                        // 0x40da18
            const var_14 = esi;                            // 0x40da27
            esi = ((esi - irem32(esi, ro_i32(0x476b14), 0x40da21)) | 0) - ro_i32(0x476b0c) | 0;   // 0x40da1e..0x40da2c
            // 0x40da32..0x40da61: push [ebp-0x14]+[this+0xaec]; push [0x476b14]; idiv ([ebp-0x14]+[this+0x90c]);
            //                     pop edx; sub edx,rem; pop eax; add eax,edx; add eax,[0x476b04]
            eax = (var_14 + screen.field_0xaec) | 0;
            edx = (ro_i32(0x476b14) - irem32((var_14 + screen.field_0x90c) | 0, ro_i32(0x476b14), 0x40da53)) | 0;
            eax = (eax + edx) | 0;
            eax = (eax + ro_i32(0x476b04)) | 0;
            var_ac = eax;                                  // 0x40da67
        } else {
            // 0x40da6f
            esi = screen.field_0x8b0;                        // 0x40da75 ([ebp-0x10])
            const var_10 = esi;
            esi = (esi + screen.field_0x90c) | 0;            // 0x40da7e
            const var_c = esi;                             // 0x40da84
            esi = (esi - screen.field_0xaec) | 0;            // 0x40da87
            esi = (esi - irem32(var_10, ro_i32(0x476b14), 0x40da91)) | 0;   // 0x40da8d..0x40da97: idiv; sub esi,edx
            esi = (esi - ro_i32(0x476b0c)) | 0;            // 0x40da99
            // 0x40da9f..0x40dab1: push [ebp-0xc]; ecx = [0x476b14]; idiv ecx; sub ecx,edx; pop eax; add eax,ecx; add eax,[0x476b04]
            eax = (var_c + ((ro_i32(0x476b14) - irem32(var_c, ro_i32(0x476b14), 0x40daaa)) | 0)) | 0;
            eax = (eax + ro_i32(0x476b04)) | 0;
            var_ac = eax;                                  // 0x40dab7
        }
        // 0x40dabd
        edi = screen.field_0x8ac;                            // 0x40dac3 ([ebp-0x8])
        const var_8 = edi;
        edi = (edi + screen.field_0x908) | 0;                // 0x40dacc
        // 0x40dad2..0x40dada: signed [0x476b00] / 2 ([ebp-0x4], ebx)
        const var_4 = (ro_i32(0x476b00) - (ro_i32(0x476b00) < 0 ? -1 : 0)) >> 1;
        edi = (edi + ((var_4 - irem32(edi, var_4, 0x40dae6)) | 0)) | 0;   // 0x40dae0..0x40daeb: idiv ebx; pop eax; sub eax,edx; add edi,eax
        // 0x40daed..0x40daff: push [ebp-0x8]; idiv [0x476b08]; pop edx; sub edx,rem; sub edx,[0x476b08]
        var_b0 = ((var_8 - irem32(var_8, ro_i32(0x476b08), 0x40daf4)) | 0) - ro_i32(0x476b08) | 0;   // 0x40db05
        var_a4.set(esi);                                   // 0x40db0b
        // 0x40db11..0x40db1a: push &[ebp-0xb4]; push esi; push edi; call 0x414a94 (ecx = this from 0x40dabd)
        screen.screenToCell(edi, esi, var_b4);
        if (!(var_a4.get() > var_ac)) {                    // 0x40db1f..0x40db2b: cmp; jg 0x40dc09
            // 0x40db31..0x40db66: [ebp-0x60..-0x54] = &this+0x8b0, &this+0x904, &this+0x8ac, &this+0x900
            for (;;) {
                // 0x40db69
                var_b8 = var_b4.get();                     // 0x40db69..0x40db6f
                if (var_a8 === 0) {                        // 0x40db75: cmp dword [ebp-0xa8],0; jne 0x40db87
                    var_b4.set(setLo16(var_b4.get(), lo16s(var_b4.get()) + 1));   // 0x40db7e: inc word [ebp-0xb4]
                } else {
                    var_b4.set(setHi16(var_b4.get(), hi16s(var_b4.get()) + 1));   // 0x40db87: inc word [ebp-0xb2]
                }
                var_a8 = setByteN(var_a8, 0, byteN(var_a8, 0) ^ 1);   // 0x40db8e: xor byte [ebp-0xa8],1
                // 0x40db95..0x40dbaf: push &[ebp-0xa4]; push &[ebp-0xa0]; push [ebp-0xb8]; mov ecx,this; call 0x414a30
                screen.cellToScreen(var_b8, var_a0, var_a4);
                var_9c = ((var_a4.get() - screen.field_0x8b0) | 0) + screen.field_0x904 | 0;   // 0x40dbb4..0x40dbc4
                esi = ((var_a0.get() - screen.field_0x8ac) | 0) + screen.field_0x900 | 0;      // 0x40dbca..0x40dbd8
                if (var_a0.get() >= var_b0) {              // 0x40dbda..0x40dbe6: cmp eax,[ebp-0xb0]; jge 0x40dcba
                    // 0x40dcba..0x40dcde: edi = &this+0x8b4; [ebp-0x68] = &this+0x92c; [ebp-0x64] = &this+0x1c
                    do {
                        // 0x40dce1..0x40dce9: push [ebp-0xb8]; mov ecx,[edi]; call 0x43bfb0
                        if (screen.field_0x8b4.isCellInMapBounds(var_b8) !== 0) {   // 0x40dcee: test eax,eax; je 0x40dd2a
                            eax = screen.field_0x8b4.getCellObjectId(var_b8);   // 0x40dcf2..0x40dcfa
                            // 0x40dcff..0x40dd04: push eax; mov ecx,[edi]; call [[ecx]+0x4]
                            const obj = screen.field_0x8b4.getObjectById(eax);   // 0x40dd07: mov ebx,eax
                            // 0x40dd09..0x40dd24: push [this+0x92c]; push [ebp-0xb8]; push [ebp-0x9c]; push esi;
                            //                     push [this+0x1c]; mov ecx,ebx; call [[ebx]+0xa4] (Draw; result unused)
                            obj.draw(screen.field_0x1c, esi, var_9c, var_b8, screen.field_0x92c);
                        }
                        // 0x40dd2a..0x40dd36: ecx = [0x476b08]; sub [ebp-0xa0],ecx; sub esi,ecx
                        var_a0.set((var_a0.get() - ro_i32(0x476b08)) | 0);
                        esi = (esi - ro_i32(0x476b08)) | 0;
                        var_b8 = setLo16(var_b8, lo16s(var_b8) - 1);   // 0x40dd38: dec word [ebp-0xb8]
                        var_b8 = setHi16(var_b8, hi16s(var_b8) + 1);   // 0x40dd3f: inc word [ebp-0xb6]
                    } while (var_a0.get() >= var_b0);      // 0x40dd46..0x40dd52: cmp; jge 0x40dce1
                    // 0x40dd54: jmp 0x40dbec
                }
                // 0x40dbec..0x40dbf1: add [ebp-0xa4],[0x476b14]
                var_a4.set((var_a4.get() + ro_i32(0x476b14)) | 0);
                if (!(var_a4.get() <= var_ac)) break;      // 0x40dbf7..0x40dc03: cmp; jle 0x40db69
            }
        }
    }
    // 0x40dc09..0x40dc0f: mov ecx,[0x477994]; call 0x41ea50; eax returned
    return G.data_477994.flipPrimarySurface();
}
