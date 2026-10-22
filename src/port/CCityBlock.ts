// CCityBlock — vtable 0x47cf28, base CBlockBase, size 0x68 (docs/specs/structs/StaticBuildings.md "CCityBlock").
// field_0x64 = int16 block type (index into the static block table 0x47c830, stride 0x10);
// field_0x66 = int16 (only written, = 0). Inherited CBlockBase: field_0x44 / field_0x48 are int32
// containers of two int16 halves (overlap groups A/B), field_0x4c = CObList_Block, field_0x60 = CPtr.
// Static tables read here are all read-only (_globals.json mutable: false) → ro_* image reads:
//   0x4796c0 / 0x4796c4 / 0x4796d8 (business pool, stride 0x30), 0x47c830 / 0x47c832 (word w/h),
//   0x47c834 / 0x47c838 (dword), 0x47c83c (ptr → row-pointer array, file fixup) — stride 0x10.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ro_i16, ro_i32, ro_u16, ro_u32, ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, hi16u, i16, lo16s, pack16, setHi16, setLo16 } from "../runtime/mem.js";
import { CBlockBase, setClass, randomBelow } from "./classes.ts";
import { crtOperatorNew } from "./crt.js";
// </imports>

// Port of sub_420312 — PseudoC-result/sub_420312.c; ghidra fcn.00420312.c; disasm 0x420312
// Ctor, __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = world, s1 = packed pos {int16 x (lo),
// int16 y (hi)}, s2 = block type (low word read). Builds the CBlockBase part (sub_420b30), sets the
// CCityBlock vtable, the bounds (overlap groups A/B), then creates one static object per cell from the
// block's character grid (row pointers at *(0x47c83c + type*0x10)) and registers it with the world.
/** Constructs a city block and creates a static object for every cell of its grid. */
export function initCityBlock(block: any, world: any, packedPos: any, blockType: any) {
    const var_30 = block;                // 0x42031b: mov [ebp-0x30], ecx
    const var_28 = zeroInit({}, 'CPtr');    // [ebp-0x28] stack CPtr temporary (decision X2 / X3)
    const var_24 = zeroInit({}, 'CPtr');    // [ebp-0x24] stack CPtr temporary (decision X2 / X3)
    // 0x42031e..0x420327: push dword [ebp+0xc]; push dword [ebp+8]; mov ecx, [ebp-0x30]; call sub_420b30
    var_30.initBlockBase(world, packedPos);
    let eax: any = var_30;                   // 0x42032c: mov eax, [ebp-0x30]
    setClass(eax, CCityBlock);             // 0x42032f: mov dword [eax], 0x47cf28
    eax.field_0x64 = i16(blockType);         // 0x420335..0x420339: mov cx, word [ebp+0x10]; mov word [eax+0x64], cx
    // 0x42033d..0x420342: push 0; lea ecx, [ebp-0x28]; call sub_402cb0
    const eax_1 = var_28.setValue(0);
    // 0x420347..0x420353: push dword [eax]; lea eax, [ebp-0x24]; push eax; ecx = [ebp-0x30] + 0x60; call sub_420a90
    var_30.field_0x60.setValueAndCopyTo(var_24, eax_1.field_0x0);
    // 0x420358: mov ax, word [ebp+0xc] — low word = pos.x (upper half of eax is sub_420a90's result,
    // only the low 16 bits of the following sums are stored)
    const ax = lo16s(packedPos);
    let ecx: any = var_30;                   // 0x42035c: mov ecx, [ebp-0x30]
    ecx.field_0x44 = setLo16(ecx.field_0x44, ax);   // 0x42035f: mov word [ecx+0x44], ax (group A lo16)
    const dx = hi16s(packedPos);             // 0x420363: mov dx, word [ebp+0xe] (pos.y)
    ecx.field_0x48 = setLo16(ecx.field_0x48, dx);   // 0x420367: mov word [ecx+0x48], dx (group B lo16)
    let ebx: any = i16(blockType) << 4;           // 0x42036b..0x42036f: movsx ebx, word [ebp+0x10]; shl ebx, 4
    let esi: any = (ebx + 0x47c830) | 0;     // 0x420372: lea esi, [ebx+0x47c830]
    // 0x420378..0x42037d: mov di, word [esi]; add edi, eax; add edi, 0xffff  (low 16 = w + x - 1)
    let edi: any = (ro_u16(esi) + ax + 0xffff) | 0;
    ecx.field_0x44 = setHi16(ecx.field_0x44, edi);  // 0x420383: mov word [ecx+0x46], di (group A hi16)
    edi = (ebx + 0x47c832) | 0;         // 0x420387: lea edi, [ebx+0x47c832]
    // 0x42038d..0x420392: mov ax, word [edi]; add eax, edx; add eax, 0xffff  (low 16 = h + y - 1)
    eax = (ro_u16(edi) + dx + 0xffff) | 0;
    ecx.field_0x48 = setHi16(ecx.field_0x48, eax);  // 0x420397: mov word [ecx+0x4a], ax (group B hi16)
    eax = 0;                            // 0x42039b: xor eax, eax
    ecx.field_0x66 = 0;                 // 0x42039d: mov word [ecx+0x66], ax
    ecx.field_0x14 = 0;                 // 0x4203a1: mov dword [ecx+0x14], eax
    let var_2c: any = 0;                     // 0x4203a4: mov word [ebp-0x2c], ax (int16 column counter)
    // var_1c ([ebp-0x1c]) is never initialised by the original, but it is never read uninitialised: every cell of
    // all 38 grids of the 0x47c830 table (block types 0..37; w at +0, h at +2, row pointers at +0xc; image bytes) is one of
    // R/S/F/B/C/P/M/H/D/G/I, so each pass stores var_1c before 0x420499 reads it. 0 is only a placeholder.
    let var_1c: any = 0;
    // 0x4203a8..0x4203ab: cmp word [esi], ax; jle 0x4204d9  (signed: width <= 0 → no cells)
    if (ro_i16(esi) > 0) {
        const var_8 = edi;              // 0x4203b1: mov [ebp-8], edi (&h of this type)
        const var_14 = (ebx + 0x47c83c) | 0;    // 0x4203b4..0x4203ba: add ebx, 0x47c83c; mov [ebp-0x14], ebx
        const var_4 = esi;              // 0x4203bd: mov [ebp-4], esi (&w of this type)
        do {
            ebx = 0;                    // 0x4203c0: xor ebx, ebx (bx = int16 row counter)
            // 0x4203c2..0x4203c8: mov eax, [ebp-8]; cmp word [eax], bx; jle 0x4204c5 (signed)
            if (ro_i16(var_8) > i16(ebx)) {
                // 0x4203ce..0x4203d5: mov cx, word [ebp-0x2c]; add ecx, dword [ebp+0xc]; mov word [ebp-0x18], cx
                const var_18 = i16(var_2c + packedPos);
                esi = i16(var_2c);      // 0x4203d9: movsx esi, word [ebp-0x2c]
                const var_10 = var_30;  // 0x4203dd..0x4203e3: ecx = [ebp-0x30] + 8; mov [ebp-0x10], ecx (&this->field_0x8)
                // 0x4203e6..0x4203f3: movsx ecx, word [ebp+0x10]; shl ecx, 4; add ecx, 0x47c832; mov [ebp-0xc], ecx
                const var_c = ((i16(blockType) << 4) + 0x47c832) | 0;
                do {
                    // 0x4203f6..0x4203fa: mov cx, word [ebp-0x18]; mov word [ebp-0x20], cx
                    // 0x4203fe..0x420403: mov ecx, ebx; add ecx, dword [ebp+0xe]; mov word [ebp-0x1e], cx
                    //   (dword [ebp+0xe] = hi16(pos) | lo16(type) << 16; only the low word = row + pos.y is stored)
                    // [ebp-0x20] dword = {int16 x = var_18 (lo), int16 y = row + pos.y (hi)}
                    const var_20 = pack16(var_18, ebx + hi16s(packedPos));
                    // 0x420407..0x420412: movsx ecx, bx; edx = [[ebp-0x14]]; ecx = [edx + 4*ecx]; mov cl, byte [ecx+esi]
                    const rows = ro_u32(var_14);
                    const row = ro_u32((rows + Math.imul(i16(ebx), 4)) >>> 0);
                    const cl = ro_u8((row + esi) >>> 0);
                    if (cl === 0x52) {          // 0x420415..0x420418: cmp cl, 0x52 ('R'); je 0x4204e5
                        // 0x4204e5..0x4204ef: push 0x44; call operator new; add esp, 4; mov edi, eax
                        edi = zeroInit(crtOperatorNew(0x44), 'CRoad');  // decision X2 (ctor sub_420b70 = CRoad)
                        if (edi) {              // 0x4204f1..0x4204f3: test edi, edi; je 0x420507
                            // 0x4204f5..0x420500: push dword [ebp-0x20]; ecx = [ebp-0x30]; push dword [ecx+8]; mov ecx, edi; call sub_420b70
                            edi = edi.initRoad(var_30.field_0x8, var_20);   // 0x420505: mov edi, eax
                        }
                        var_1c = edi;           // 0x420507: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x53) {   // 0x42041e..0x420421: cmp cl, 0x53 ('S'); je 0x42050c
                        edi = zeroInit(crtOperatorNew(0x44), 'CRoad_S');    // 0x42050c..0x420516: operator new(0x44); decision X2 (ctor sub_420b90 = CRoad_S)
                        if (edi) {              // 0x420518..0x42051a: test edi, edi; je 0x42052e
                            // 0x42051c..0x420527: push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420b90
                            edi = edi.initRoadS(var_30.field_0x8, var_20);   // 0x42052c: mov edi, eax
                        }
                        var_1c = edi;           // 0x42052e: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x46) {   // 0x420427..0x42042a: cmp cl, 0x46 ('F'); je 0x420536
                        edi = zeroInit(crtOperatorNew(0x44), 'CEmptyLot');  // 0x420536..0x420540: operator new(0x44); decision X2 (ctor sub_420940 = CEmptyLot)
                        if (edi) {              // 0x420542..0x420544: test edi, edi; je 0x420558
                            // 0x420546..0x420551: push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420940
                            edi = edi.initEmptyLot(var_30.field_0x8, var_20);   // 0x420556: mov edi, eax
                        }
                        var_1c = edi;           // 0x420558: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x42) {   // 0x420430..0x420433: cmp cl, 0x42 ('B'); je 0x420560
                        // 0x420560..0x420567: push 4; mov ecx, [ebp-0x10]; mov ecx, [ecx] (world; not read); call sub_43b187
                        // 0x42056c..0x42056f: test ax, ax; je 0x4205b4
                        if ((randomBelow(4) & 0xffff) !== 0) {
                            edi = zeroInit(crtOperatorNew(0xd8), 'CBusinessBuilding');  // 0x420571..0x42057e: operator new(0xd8); decision X2 (ctor sub_420c90 = CBusinessBuilding)
                            if (edi) {          // 0x420580..0x420582: test edi, edi; je 0x4205ac
                                // 0x420584..0x420589: push 1; mov ecx, [ebp-0x30]; call sub_4208d0 (0 slots; the pushed 1
                                // stays on the stack and becomes s1 of sub_4202a0 — stack-sharing, §7a)
                                const eax_2 = CCityBlock.prototype.getDistrictClass.call(var_30);
                                // 0x42058e..0x420592: push eax; mov ecx, [ebp-0x30]; call sub_4202a0 (ret 8 pops eax and 1)
                                const eax_3 = var_30.pickRandomBusinessType(eax_2, 1);   // s1 = push 1 @0x420584
                                // 0x420597..0x4205a5: push eax; push 0; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420c90
                                edi = edi.initBusinessBuilding(var_30.field_0x8, var_20, 0, eax_3); // 0x4205aa: mov edi, eax
                            }
                            var_1c = edi;       // 0x4205ac: mov [ebp-0x1c], edi; jmp 0x420499
                        } else {
                            edi = zeroInit(crtOperatorNew(0x48), 'CResidentialBuilding2');  // 0x4205b4..0x4205be: operator new(0x48); decision X2 (ctor sub_402753 = CResidentialBuilding2)
                            if (edi) {          // 0x4205c0..0x4205c2: test edi, edi; je 0x4205d8
                                // 0x4205c4..0x4205d1: push 3; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_402753
                                edi = edi.initResidentialBuilding2(var_30.field_0x8, var_20, 3);    // 0x4205d6: mov edi, eax
                            }
                            var_1c = edi;       // 0x4205d8: mov [ebp-0x1c], edi; jmp 0x420499
                        }
                    } else if (cl === 0x43) {   // 0x420439..0x42043c: cmp cl, 0x43 ('C'); je 0x4205e0
                        // 0x4205e0..0x4205e7: push 4; mov ecx, [ebp-0x10]; mov ecx, [ecx] (world; not read); call sub_43b187
                        // 0x4205ec..0x4205ef: test ax, ax; je 0x420634
                        if ((randomBelow(4) & 0xffff) !== 0) {
                            edi = zeroInit(crtOperatorNew(0xd8), 'CBusinessBuilding');  // 0x4205f1..0x4205fe: operator new(0xd8); decision X2
                            if (edi) {          // 0x420600..0x420602: test edi, edi; je 0x42062c
                                // 0x420604..0x420609: push 2; mov ecx, [ebp-0x30]; call sub_4208d0 (pushed 2 → s1 of sub_4202a0, §7a)
                                const eax_2 = CCityBlock.prototype.getDistrictClass.call(var_30);
                                // 0x42060e..0x420612: push eax; mov ecx, [ebp-0x30]; call sub_4202a0
                                const eax_3 = var_30.pickRandomBusinessType(eax_2, 2);   // s1 = push 2 @0x420604
                                // 0x420617..0x420625: push eax; push 0; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420c90
                                edi = edi.initBusinessBuilding(var_30.field_0x8, var_20, 0, eax_3); // 0x42062a: mov edi, eax
                            }
                            var_1c = edi;       // 0x42062c: mov [ebp-0x1c], edi; jmp 0x420499
                        } else {
                            edi = zeroInit(crtOperatorNew(0x48), 'CResidentialBuilding2');  // 0x420634..0x42063e: operator new(0x48); decision X2
                            if (edi) {          // 0x420640..0x420642: test edi, edi; je 0x420658
                                // 0x420644..0x420651: push 3; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_402753
                                edi = edi.initResidentialBuilding2(var_30.field_0x8, var_20, 3);    // 0x420656: mov edi, eax
                            }
                            var_1c = edi;       // 0x420658: mov [ebp-0x1c], edi; jmp 0x420499
                        }
                    } else if (cl === 0x50) {   // 0x420442..0x420445: cmp cl, 0x50 ('P'); je 0x420660
                        edi = zeroInit(crtOperatorNew(0x48), 'CPoliceStation');     // 0x420660..0x42066a: operator new(0x48); decision X2 (ctor sub_420910 = CPoliceStation)
                        if (edi) {              // 0x42066c..0x42066e: test edi, edi; je 0x420682
                            // 0x420670..0x42067b: push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420910
                            edi = edi.initPoliceStation(var_30.field_0x8, var_20);   // 0x420680: mov edi, eax
                        }
                        var_1c = edi;           // 0x420682: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x4d) {   // 0x42044b..0x42044e: cmp cl, 0x4d ('M'); je 0x42068a
                        edi = zeroInit(crtOperatorNew(0xd8), 'CBusinessBuilding');  // 0x42068a..0x420697: operator new(0xd8); decision X2
                        if (edi) {              // 0x420699..0x42069b: test edi, edi; je 0x4206c5
                            // 0x42069d..0x4206a2: push 3; mov ecx, [ebp-0x30]; call sub_4208d0 (pushed 3 → s1 of sub_4202a0, §7a)
                            const eax_2 = CCityBlock.prototype.getDistrictClass.call(var_30);
                            // 0x4206a7..0x4206ab: push eax; mov ecx, [ebp-0x30]; call sub_4202a0
                            const eax_3 = var_30.pickRandomBusinessType(eax_2, 3);   // s1 = push 3 @0x42069d
                            // 0x4206b0..0x4206be: push eax; push 0; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420c90
                            edi = edi.initBusinessBuilding(var_30.field_0x8, var_20, 0, eax_3); // 0x4206c3: mov edi, eax
                        }
                        var_1c = edi;           // 0x4206c5: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x48) {   // 0x420454..0x420457: cmp cl, 0x48 ('H'); je 0x4206cd
                        edi = zeroInit(crtOperatorNew(0xd8), 'CBusinessBuilding');  // 0x4206cd..0x4206da: operator new(0xd8); decision X2
                        if (edi) {              // 0x4206dc..0x4206de: test edi, edi; je 0x420708
                            // 0x4206e0..0x4206e5: push 3; mov ecx, [ebp-0x30]; call sub_4208d0 (pushed 3 → s1 of sub_4202a0, §7a)
                            const eax_2 = CCityBlock.prototype.getDistrictClass.call(var_30);
                            // 0x4206ea..0x4206ee: push eax; mov ecx, [ebp-0x30]; call sub_4202a0
                            const eax_3 = var_30.pickRandomBusinessType(eax_2, 3);   // s1 = push 3 @0x4206e0
                            // 0x4206f3..0x420701: push eax; push 0; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420c90
                            edi = edi.initBusinessBuilding(var_30.field_0x8, var_20, 0, eax_3); // 0x420706: mov edi, eax
                        }
                        var_1c = edi;           // 0x420708: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x44) {   // 0x42045d..0x420460: cmp cl, 0x44 ('D'); je 0x420710
                        edi = zeroInit(crtOperatorNew(0x48), 'CResidentialBuilding2');  // 0x420710..0x42071a: operator new(0x48); decision X2
                        if (edi) {              // 0x42071c..0x42071e: test edi, edi; je 0x420734
                            // 0x420720..0x42072d: push 3; push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_402753
                            edi = edi.initResidentialBuilding2(var_30.field_0x8, var_20, 3);    // 0x420732: mov edi, eax
                        }
                        var_1c = edi;           // 0x420734: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x47) {   // 0x420466..0x420469: cmp cl, 0x47 ('G'); je 0x42073c
                        edi = zeroInit(crtOperatorNew(0x44), 'CEmptyLot_G');    // 0x42073c..0x420746: operator new(0x44); decision X2 (ctor sub_420bb0 = CEmptyLot_G)
                        if (edi) {              // 0x420748..0x42074a: test edi, edi; je 0x42075e
                            // 0x42074c..0x420757: push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420bb0
                            edi = edi.initEmptyLotG(var_30.field_0x8, var_20);   // 0x42075c: mov edi, eax
                        }
                        var_1c = edi;           // 0x42075e: mov [ebp-0x1c], edi; jmp 0x420499
                    } else if (cl === 0x49) {   // 0x42046f..0x420472: cmp cl, 0x49 ('I'); jne 0x420499
                        edi = zeroInit(crtOperatorNew(0x44), 'CEmptyLot_I');    // 0x420474..0x42047e: operator new(0x44); decision X2 (ctor sub_420bd0 = CEmptyLot_I)
                        if (edi) {              // 0x420480..0x420482: test edi, edi; je 0x420496
                            // 0x420484..0x42048f: push dword [ebp-0x20]; push dword [this+8]; mov ecx, edi; call sub_420bd0
                            edi = edi.initEmptyLotI(var_30.field_0x8, var_20);   // 0x420494: mov edi, eax
                        }
                        var_1c = edi;           // 0x420496: mov [ebp-0x1c], edi
                    }
                    // (any other character: 0x420472 jne 0x420499 — var_1c keeps its previous value)
                    // 0x420499..0x4204a1: push dword [ebp-0x1c]; mov ecx, [ebp-0x10]; mov ecx, [ecx]; call sub_43a990
                    var_10.field_0x8.registerObject(var_1c);
                    // 0x4204a6..0x4204ae: push dword [ebp-0x30]; mov ecx, [ebp-0x1c]; mov edx, [ecx]; call [edx+0x13c]
                    var_1c.setParentBlock(var_30);
                    ebx = i16(ebx + 1);         // 0x4204b4: inc bx
                    // 0x4204b6..0x4204bf: mov ecx, [ebp-0xc]; mov cx, word [ecx]; cmp cx, bx; jg 0x4203f6 (signed)
                } while (ro_i16(var_c) > ebx);
            }
            var_2c = i16(var_2c + 1);   // 0x4204c5: inc word [ebp-0x2c]
            // 0x4204c9..0x4204d3: mov eax, [ebp-4]; mov ax, word [eax]; cmp ax, word [ebp-0x2c]; jg 0x4203c0 (signed)
        } while (ro_i16(var_4) > var_2c);
    }
    return var_30;                      // 0x4204d9..0x4204e2: mov eax, [ebp-0x30]; ret 0xc
}

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
    // Port of sub_420790 — PseudoC-result/sub_420790.c; ghidra (absent); disasm 0x420790
    // Slot +0x174. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packed cell {int16 x (lo), int16 y (hi)}.
    // eax = (x - field_0x44) * h + data_47c834[type] + h - (y - field_0x48) + 0xffff (sprite index of the cell).
    getCellSpriteIndex(packedCell: any): any {
        // 0x420797: mov ax, word [ebp+8]
        // UNVERIFIED: the upper half of eax is the caller's stale eax; the port uses 0. Only the low 16 bits
        // of the result are fully defined (StaticBuildings.md note on sub_420790).
        let eax: any = packedCell & 0xffff;
        eax = (eax - this.field_0x44) | 0;   // 0x42079b: sub eax, dword [esi+0x44] (whole dword, group A)
        let ecx: any = i16(this.field_0x64) << 4; // 0x42079e..0x4207a2: movsx ecx, word [esi+0x64]; shl ecx, 4
        // 0x4207a5: mov bx, word [ecx+0x47c832]
        // UNVERIFIED: the upper half of ebx is the caller's ebx (pushed at 0x420793); the port uses 0.
        const ebx = ro_u16((ecx + 0x47c832) | 0);
        eax = Math.imul(eax, ebx);          // 0x4207ac: imul ebx (one-operand; low 32 bits in eax, edx clobbered)
        eax = (eax + ro_i32((ecx + 0x47c834) | 0)) | 0; // 0x4207ae: add eax, dword [ecx+0x47c834]
        eax = (eax + ebx) | 0;              // 0x4207b4: add eax, ebx
        ecx = setLo16(ecx, hi16u(packedCell));    // 0x4207b6: mov cx, word [ebp+0xa] (upper half of ecx = type<<4 upper half)
        ecx = (ecx - this.field_0x48) | 0;   // 0x4207ba: sub ecx, dword [esi+0x48] (whole dword, group B)
        eax = (eax - ecx) | 0;              // 0x4207bd: sub eax, ecx
        eax = (eax + 0xffff) | 0;           // 0x4207bf: add eax, 0xffff
        return eax;                         // 0x4207c4..0x4207c7: ret 4
    }

    // Port of sub_4208d0 — PseudoC-result/sub_4208d0.c; ghidra fcn.004208d0.c; disasm 0x4208d0
    // Slot +0x16c. __thiscall (ecx = this), plain ret. Returns dword data_47c838[type * 0x10].
    getDistrictClass(): any {
        // 0x4208d7..0x4208de: mov eax, [ebp-4]; movsx eax, word [eax+0x64]; shl eax, 4
        const eax = i16(this.field_0x64) << 4;
        return ro_i32((eax + 0x47c838) | 0);    // 0x4208e1: mov eax, dword [eax+0x47c838]; ret
    }

    // Port of sub_420bf0 — PseudoC-result/sub_420bf0.c; ghidra fcn.00420bf0.c; disasm 0x420bf0
    // Slot +0x190. __thiscall (ecx = this), plain ret. Returns the block type (field_0x64).
    getBlockType(): any {
        // 0x420bf7..0x420bfa: mov eax, [ebp-4]; mov ax, word [eax+0x64]; ret
        // UNVERIFIED: only ax is loaded; the upper 16 bits of the returned eax are the high half of the
        // `this` pointer in the original (JS: the int16 value only). Callers using the upper bits must be marked there.
        return this.field_0x64;
    }

    // Port of sub_4202a0 — PseudoC-result/sub_4202a0.c; ghidra fcn.004202a0.c; disasm 0x4202a0
    // Non-slot method, __thiscall (ecx = this), 2 stack slots (ret 8): s0 = key compared with pool dword
    // +0x18 (callers pass sub_4208d0 = data_47c838[type]), s1 = key compared with pool dword +0x0 (1/2/3). Draws random pool entries
    // (sub_43b187(0xa1)) until one matches and has pool dword +0x4 == 0; returns its index (sign-extended).
    /** Draws random business-pool entries until one matches the district/size keys and is free. */
    pickRandomBusinessType(districtKey: any, sizeKey: any): any {
        // 0x4202a9: mov [ebp-8], ecx (this; only used for &this->field_0x8 below)
        let esi: any = 0;                        // 0x4202ac: xor esi, esi
        let edi: any;                            // edi: written at 0x420303 before the only return path reads it
        // 0x4202ae: je 0x4202bb — always taken (ZF=1 from the xor), so the 0x4202b0 return is reached
        // only from the loop exit at 0x420310 (the abi edi read on the fall-through path is dead).
        // 0x4202bb..0x4202c1: ecx = [ebp-8] + 8; mov [ebp-4], ecx (&this->field_0x8; only used to load the
        // world into ecx before sub_43b187, which does not read ecx)
        do {
            // 0x4202c4..0x4202ce: push 0xa1; mov ecx, [ebp-4]; mov ecx, [ecx] (world; not read by sub_43b187); call sub_43b187
            const ebx = randomBelow(0xa1);   // 0x4202d3: mov ebx, eax
            const ecx = Math.imul((ebx << 16) >> 16, 0x30);   // 0x4202d5..0x4202d8: movsx ecx, bx; imul ecx, ecx, 0x30
            let edx: any = ro_i32(0x4796d8 + ecx);   // 0x4202db: mov edx, [ecx+0x4796d8]
            // 0x4202e1..0x4202e9: cmp edx, 3; je 0x4202eb; cmp edx, [ebp+8]; jne 0x42030b
            if (edx === 3 || edx === (districtKey | 0)) {
                edx = ro_i32(0x4796c0 + ecx);   // 0x4202eb: mov edx, [ecx+0x4796c0]
                // 0x4202f1..0x4202f8: test edx, edx; je 0x4202fa; cmp edx, [ebp+0xc]; jne 0x42030b
                if (edx === 0 || edx === (sizeKey | 0)) {
                    // 0x4202fa..0x420301: cmp dword [ecx+0x4796c4], 0; jne 0x42030b
                    if (ro_i32(0x4796c4 + ecx) === 0) {
                        edi = (ebx << 16) >> 16;    // 0x420303: movsx edi, bx
                        esi = 1;                    // 0x420306: mov esi, 1
                    }
                }
            }
        } while ((esi & 0xffff) === 0);     // 0x42030b..0x42030e: test si, si; je 0x4202c4
        return edi;                         // 0x420310 → 0x4202b0: mov eax, edi; ret 8
    }
}
