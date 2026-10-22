// free_44e2ec.js — free functions (no owning class per _owners_final.json), batch B_44e2ec.
// Strict port of: sub_44e2ec.
//
// Representations used in this file (_conventions.md §12b):
//  - s1 is a uint8 grid passed as a byte typed array (Uint8Array or a subarray of one); `s1[k]` is C `s1[k]`.
//    Only caller: sub_447870 @0x44790f (push edi; push 0x4e3058; push ebx), so s1 = G.data_4e3058
//    (_globals.md 0x4e3058: uint8[31*31] scratch grid). The function writes s1[0..0x168] (19*19 bytes) once each.
//  - s0 is the CWorld (ecx of sub_43bfb0 / sub_43ab00, both CWorld per _owners_final.json; s0.vtable[0x4] is
//    CWorld slot 0x48d2f0+0x4 = sub_43ab22).
//  - s2 is ONE packed slot (_abi.json packed_slots [2]): lo16 read as word [ebp+0x10], hi16 as word [ebp+0x12].
//
// sub_44e2ec notes:
// cdecl (caller cleanup, 3 slots; _abi.json params [s0, s1, s2]); returns eax.
// Straight-line unrolled code (0x44e2ec..0x453bf0): 249 identical test sequences, each building the packed point
// [ebp-0x84] (word x at -0x84, word y at -0x82), then
//   eax = sub_43bfb0(world, pt) ? (world->vtbl[0x4](world, sub_43ab00(world, pt)))->vtbl[0x168]() : 0
// and storing (eax != 0) as a byte into s1; plus 112 constant zero byte stores. Every test stores at
// s1[(y - hi16(s2) + 9) * 19 + (x - lo16(s2) + 9)] (checked mechanically over all 249 tests).
// Register model: the variables eax/ebx/ecx/edx hold only the low 16 bits that the code ever reads from them
// (every load from the dword locals [ebp-0x4..-0x80] is consumed only as ax/dx by a `mov word ptr` store; the
// upper halves left by `mov dx, word ptr [...]` are stale and never observed). The dword locals var_N likewise
// keep only their low 16 bits. ebx is callee-saved across the calls (bx is set once at 0x44e377 and reused).
// The dword-local stores that the compiler scheduled between `push [ebp-0x84]` and `call 0x43bfb0` are written
// just before that call statement (pure stack stores; no observable reordering). Each line carries its address.
// Return value: eax = the 0/1 flag of the last test (stored at s1[0x108], 0x453b50); the trailing zero stores do
// not touch eax.
// <imports>
import { hi16u, lo16u, pack16 } from "../runtime/mem.js";
import { sub_43ab00, sub_43bfb0 } from "./classes.ts";
// </imports>

// Port of sub_44e2ec — PseudoC-result/sub_44e2ec.c; ghidra fcn.0044e2ec.c; disasm 0x44e2ec
// cdecl (caller cleanup, 3 slots; _abi.json params [s0, s1, s2]); returns eax (see file header for the model).
export function sub_44e2ec(s0, s1, s2) {
  let eax = 0, ebx = 0, ecx = 0, edx = 0;   // register low halves (see header); every read follows a write
  let obj = 0;                              // eax after `call [vtbl+0x4]` (object whose vtbl+0x168 is called)
  let var_84 = 0, var_82 = 0;               // [ebp-0x84] word x / [ebp-0x82] word y of the packed point
  let var_80 = 0, var_78 = 0, var_74 = 0, var_70 = 0, var_6c = 0, var_68 = 0, var_64 = 0, var_60 = 0, var_5c = 0, var_58 = 0, var_54 = 0, var_50 = 0, var_4c = 0, var_48 = 0, var_44 = 0, var_40 = 0, var_3c = 0, var_38 = 0, var_34 = 0, var_30 = 0, var_2c = 0, var_28 = 0, var_24 = 0, var_20 = 0, var_1c = 0, var_18 = 0, var_14 = 0, var_10 = 0, var_c = 0, var_8 = 0, var_4 = 0;   // dword locals [ebp-0x80..-0x4] (low 16 bits used)
  // 0x44e2ec: enter 0x84,0 / push ebx / push esi / push edi
  // 0x44e2f3: mov esi, [ebp+0x8] (esi = s0, CWorld)
  // 0x44e2f6: mov edi, [ebp+0xc] (edi = s1, byte grid)
  eax = 0;                                                    // 0x44e2f9: xor eax, eax
  // 0x44e2fb: mov ecx, edi (ecx = s1)
  s1[0x0] = eax & 0xff;                                       // 0x44e2fd: mov byte [ecx], al
  s1[0x13] = eax & 0xff;                                      // 0x44e2ff: mov byte [ecx + 0x13], al
  s1[0x26] = eax & 0xff;                                      // 0x44e302: mov byte [ecx + 0x26], al
  s1[0x39] = eax & 0xff;                                      // 0x44e305: mov byte [ecx + 0x39], al
  s1[0x4c] = eax & 0xff;                                      // 0x44e308: mov byte [ecx + 0x4c], al
  s1[0x5f] = eax & 0xff;                                      // 0x44e30b: mov byte [ecx + 0x5f], al
  s1[0x72] = eax & 0xff;                                      // 0x44e30e: mov byte [ecx + 0x72], al
  s1[0x85] = eax & 0xff;                                      // 0x44e311: mov byte [ecx + 0x85], al
  s1[0x98] = eax & 0xff;                                      // 0x44e317: mov byte [ecx + 0x98], al
  s1[0xab] = eax & 0xff;                                      // 0x44e31d: mov byte [ecx + 0xab], al
  s1[0xbe] = eax & 0xff;                                      // 0x44e323: mov byte [ecx + 0xbe], al
  s1[0xd1] = eax & 0xff;                                      // 0x44e329: mov byte [ecx + 0xd1], al
  s1[0xe4] = eax & 0xff;                                      // 0x44e32f: mov byte [ecx + 0xe4], al
  s1[0xf7] = eax & 0xff;                                      // 0x44e335: mov byte [ecx + 0xf7], al
  s1[0x10a] = eax & 0xff;                                     // 0x44e33b: mov byte [ecx + 0x10a], al
  s1[0x11d] = eax & 0xff;                                     // 0x44e341: mov byte [ecx + 0x11d], al
  s1[0x130] = eax & 0xff;                                     // 0x44e347: mov byte [ecx + 0x130], al
  s1[0x143] = eax & 0xff;                                     // 0x44e34d: mov byte [ecx + 0x143], al
  s1[0x156] = eax & 0xff;                                     // 0x44e353: mov byte [ecx + 0x156], al
  s1[0x1] = eax & 0xff;                                       // 0x44e359: mov byte [ecx + 0x1], al
  s1[0x14] = eax & 0xff;                                      // 0x44e35c: mov byte [ecx + 0x14], al
  s1[0x27] = eax & 0xff;                                      // 0x44e35f: mov byte [ecx + 0x27], al
  s1[0x3a] = eax & 0xff;                                      // 0x44e362: mov byte [ecx + 0x3a], al
  s1[0x4d] = eax & 0xff;                                      // 0x44e365: mov byte [ecx + 0x4d], al
  edx = (lo16u(s2) - 0x8) & 0xffff;                           // 0x44e368: mov dx, word [ebp+0x10]; 0x44e36c: add dx, -0x8
  var_84 = edx;                                               // 0x44e370: mov word [ebp-0x84], dx
  ebx = (hi16u(s2) - 0x4) & 0xffff;                           // 0x44e377: mov bx, word [ebp+0x12]; 0x44e37b: add bx, -0x4
  var_82 = ebx;                                               // 0x44e37f: mov word [ebp-0x82], bx
  var_80 = edx;                                               // 0x44e38e: mov dword [ebp-0x80], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e386: push dword [ebp-0x84]; 0x44e38c: mov ecx,esi; 0x44e391: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e396: test eax,eax; 0x44e398: je 0x44e3bd
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e39a: push dword [ebp-0x84]; 0x44e3a0: mov ecx,esi; 0x44e3a2: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e3a7: push eax; 0x44e3a8..0x44e3ac: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e3af: mov ecx,eax; 0x44e3b1..0x44e3b3: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e3b9: test eax,eax; 0x44e3bb: jne 0x44e3c1; 0x44e3bd: xor eax,eax; 0x44e3bf: jmp; 0x44e3c1: mov eax,1
  // 0x44e3c6: mov ecx, edi (ecx = s1)
  s1[0x60] = eax & 0xff;                                      // 0x44e3c8: mov byte [ecx + 0x60], al
  eax = var_80;                                               // 0x44e3cb: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e3ce: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 0x3) & 0xffff;                           // 0x44e3d5: mov dx, word [ebp+0x12]; 0x44e3d9: add dx, -0x3
  var_82 = edx;                                               // 0x44e3dd: mov word [ebp-0x82], dx
  var_78 = edx;                                               // 0x44e3ec: mov dword [ebp-0x78], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e3e4: push dword [ebp-0x84]; 0x44e3ea: mov ecx,esi; 0x44e3ef: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e3f4: test eax,eax; 0x44e3f6: je 0x44e41b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e3f8: push dword [ebp-0x84]; 0x44e3fe: mov ecx,esi; 0x44e400: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e405: push eax; 0x44e406..0x44e40a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e40d: mov ecx,eax; 0x44e40f..0x44e411: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e417: test eax,eax; 0x44e419: jne 0x44e41f; 0x44e41b: xor eax,eax; 0x44e41d: jmp; 0x44e41f: mov eax,1
  // 0x44e424: mov ecx, edi (ecx = s1)
  s1[0x73] = eax & 0xff;                                      // 0x44e426: mov byte [ecx + 0x73], al
  eax = var_80;                                               // 0x44e429: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e42c: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 0x2) & 0xffff;                           // 0x44e433: mov dx, word [ebp+0x12]; 0x44e437: add dx, -0x2
  var_82 = edx;                                               // 0x44e43b: mov word [ebp-0x82], dx
  var_74 = edx;                                               // 0x44e44a: mov dword [ebp-0x74], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e442: push dword [ebp-0x84]; 0x44e448: mov ecx,esi; 0x44e44d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e452: test eax,eax; 0x44e454: je 0x44e479
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e456: push dword [ebp-0x84]; 0x44e45c: mov ecx,esi; 0x44e45e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e463: push eax; 0x44e464..0x44e468: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e46b: mov ecx,eax; 0x44e46d..0x44e46f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e475: test eax,eax; 0x44e477: jne 0x44e47d; 0x44e479: xor eax,eax; 0x44e47b: jmp; 0x44e47d: mov eax,1
  // 0x44e482: mov ecx, edi (ecx = s1)
  s1[0x86] = eax & 0xff;                                      // 0x44e484: mov byte [ecx + 0x86], al
  eax = var_80;                                               // 0x44e48a: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e48d: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 1) & 0xffff;                             // 0x44e494: mov dx, word [ebp+0x12]; 0x44e498: dec dx
  var_82 = edx;                                               // 0x44e49a: mov word [ebp-0x82], dx
  var_70 = edx;                                               // 0x44e4a9: mov dword [ebp-0x70], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e4a1: push dword [ebp-0x84]; 0x44e4a7: mov ecx,esi; 0x44e4ac: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e4b1: test eax,eax; 0x44e4b3: je 0x44e4d8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e4b5: push dword [ebp-0x84]; 0x44e4bb: mov ecx,esi; 0x44e4bd: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e4c2: push eax; 0x44e4c3..0x44e4c7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e4ca: mov ecx,eax; 0x44e4cc..0x44e4ce: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e4d4: test eax,eax; 0x44e4d6: jne 0x44e4dc; 0x44e4d8: xor eax,eax; 0x44e4da: jmp; 0x44e4dc: mov eax,1
  // 0x44e4e1: mov ecx, edi (ecx = s1)
  s1[0x99] = eax & 0xff;                                      // 0x44e4e3: mov byte [ecx + 0x99], al
  eax = var_80;                                               // 0x44e4e9: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e4ec: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x44e4f3: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x44e4f7: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e4fe: push dword [ebp-0x84]; 0x44e504: mov ecx,esi; 0x44e506: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e50b: test eax,eax; 0x44e50d: je 0x44e532
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e50f: push dword [ebp-0x84]; 0x44e515: mov ecx,esi; 0x44e517: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e51c: push eax; 0x44e51d..0x44e521: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e524: mov ecx,eax; 0x44e526..0x44e528: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e52e: test eax,eax; 0x44e530: jne 0x44e536; 0x44e532: xor eax,eax; 0x44e534: jmp; 0x44e536: mov eax,1
  // 0x44e53b: mov ecx, edi (ecx = s1)
  s1[0xac] = eax & 0xff;                                      // 0x44e53d: mov byte [ecx + 0xac], al
  eax = var_80;                                               // 0x44e543: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e546: mov word [ebp-0x84], ax
  edx = (hi16u(s2) + 1) & 0xffff;                             // 0x44e54d: mov dx, word [ebp+0x12]; 0x44e551: inc dx
  var_82 = edx;                                               // 0x44e553: mov word [ebp-0x82], dx
  var_6c = edx;                                               // 0x44e562: mov dword [ebp-0x6c], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e55a: push dword [ebp-0x84]; 0x44e560: mov ecx,esi; 0x44e565: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e56a: test eax,eax; 0x44e56c: je 0x44e591
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e56e: push dword [ebp-0x84]; 0x44e574: mov ecx,esi; 0x44e576: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e57b: push eax; 0x44e57c..0x44e580: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e583: mov ecx,eax; 0x44e585..0x44e587: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e58d: test eax,eax; 0x44e58f: jne 0x44e595; 0x44e591: xor eax,eax; 0x44e593: jmp; 0x44e595: mov eax,1
  // 0x44e59a: mov ecx, edi (ecx = s1)
  s1[0xbf] = eax & 0xff;                                      // 0x44e59c: mov byte [ecx + 0xbf], al
  eax = var_80;                                               // 0x44e5a2: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e5a5: mov word [ebp-0x84], ax
  edx = (hi16u(s2) + 0x2) & 0xffff;                           // 0x44e5ac: mov dx, word [ebp+0x12]; 0x44e5b0: add dx, 0x2
  var_82 = edx;                                               // 0x44e5b4: mov word [ebp-0x82], dx
  var_68 = edx;                                               // 0x44e5c3: mov dword [ebp-0x68], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e5bb: push dword [ebp-0x84]; 0x44e5c1: mov ecx,esi; 0x44e5c6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e5cb: test eax,eax; 0x44e5cd: je 0x44e5f2
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e5cf: push dword [ebp-0x84]; 0x44e5d5: mov ecx,esi; 0x44e5d7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e5dc: push eax; 0x44e5dd..0x44e5e1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e5e4: mov ecx,eax; 0x44e5e6..0x44e5e8: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e5ee: test eax,eax; 0x44e5f0: jne 0x44e5f6; 0x44e5f2: xor eax,eax; 0x44e5f4: jmp; 0x44e5f6: mov eax,1
  // 0x44e5fb: mov ecx, edi (ecx = s1)
  s1[0xd2] = eax & 0xff;                                      // 0x44e5fd: mov byte [ecx + 0xd2], al
  eax = var_80;                                               // 0x44e603: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e606: mov word [ebp-0x84], ax
  edx = (hi16u(s2) + 0x3) & 0xffff;                           // 0x44e60d: mov dx, word [ebp+0x12]; 0x44e611: add dx, 0x3
  var_82 = edx;                                               // 0x44e615: mov word [ebp-0x82], dx
  var_64 = edx;                                               // 0x44e624: mov dword [ebp-0x64], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e61c: push dword [ebp-0x84]; 0x44e622: mov ecx,esi; 0x44e627: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e62c: test eax,eax; 0x44e62e: je 0x44e653
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e630: push dword [ebp-0x84]; 0x44e636: mov ecx,esi; 0x44e638: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e63d: push eax; 0x44e63e..0x44e642: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e645: mov ecx,eax; 0x44e647..0x44e649: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e64f: test eax,eax; 0x44e651: jne 0x44e657; 0x44e653: xor eax,eax; 0x44e655: jmp; 0x44e657: mov eax,1
  // 0x44e65c: mov ecx, edi (ecx = s1)
  s1[0xe5] = eax & 0xff;                                      // 0x44e65e: mov byte [ecx + 0xe5], al
  eax = var_80;                                               // 0x44e664: mov eax, dword [ebp-0x80]
  var_84 = eax;                                               // 0x44e667: mov word [ebp-0x84], ax
  eax = (hi16u(s2) + 0x4) & 0xffff;                           // 0x44e66e: mov ax, word [ebp+0x12]; 0x44e672: add ax, 0x4
  var_82 = eax;                                               // 0x44e676: mov word [ebp-0x82], ax
  var_60 = eax;                                               // 0x44e685: mov dword [ebp-0x60], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e67d: push dword [ebp-0x84]; 0x44e683: mov ecx,esi; 0x44e688: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e68d: test eax,eax; 0x44e68f: je 0x44e6b4
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e691: push dword [ebp-0x84]; 0x44e697: mov ecx,esi; 0x44e699: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e69e: push eax; 0x44e69f..0x44e6a3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e6a6: mov ecx,eax; 0x44e6a8..0x44e6aa: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e6b0: test eax,eax; 0x44e6b2: jne 0x44e6b8; 0x44e6b4: xor eax,eax; 0x44e6b6: jmp; 0x44e6b8: mov eax,1
  // 0x44e6bd: mov ecx, edi (ecx = s1)
  s1[0xf8] = eax & 0xff;                                      // 0x44e6bf: mov byte [ecx + 0xf8], al
  s1[0x10b] = 0;                                              // 0x44e6c5: mov byte [ecx + 0x10b], 0x0
  s1[0x11e] = 0;                                              // 0x44e6cc: mov byte [ecx + 0x11e], 0x0
  s1[0x131] = 0;                                              // 0x44e6d3: mov byte [ecx + 0x131], 0x0
  s1[0x144] = 0;                                              // 0x44e6da: mov byte [ecx + 0x144], 0x0
  s1[0x157] = 0;                                              // 0x44e6e1: mov byte [ecx + 0x157], 0x0
  s1[0x2] = 0;                                                // 0x44e6e8: mov byte [ecx + 0x2], 0x0
  s1[0x15] = 0;                                               // 0x44e6ec: mov byte [ecx + 0x15], 0x0
  s1[0x28] = 0;                                               // 0x44e6f0: mov byte [ecx + 0x28], 0x0
  s1[0x3b] = 0;                                               // 0x44e6f4: mov byte [ecx + 0x3b], 0x0
  eax = (lo16u(s2) - 0x7) & 0xffff;                           // 0x44e6f8: mov ax, word [ebp+0x10]; 0x44e6fc: add ax, -0x7
  var_84 = eax;                                               // 0x44e700: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 0x5) & 0xffff;                           // 0x44e707: mov dx, word [ebp+0x12]; 0x44e70b: add dx, -0x5
  var_82 = edx;                                               // 0x44e70f: mov word [ebp-0x82], dx
  var_5c = eax;                                               // 0x44e71e: mov dword [ebp-0x5c], eax (between the push and the call; only the low 16 bits are ever read back)
  var_58 = edx;                                               // 0x44e721: mov dword [ebp-0x58], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e716: push dword [ebp-0x84]; 0x44e71c: mov ecx,esi; 0x44e724: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e729: test eax,eax; 0x44e72b: je 0x44e750
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e72d: push dword [ebp-0x84]; 0x44e733: mov ecx,esi; 0x44e735: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e73a: push eax; 0x44e73b..0x44e73f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e742: mov ecx,eax; 0x44e744..0x44e746: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e74c: test eax,eax; 0x44e74e: jne 0x44e754; 0x44e750: xor eax,eax; 0x44e752: jmp; 0x44e754: mov eax,1
  // 0x44e759: mov ecx, edi (ecx = s1)
  s1[0x4e] = eax & 0xff;                                      // 0x44e75b: mov byte [ecx + 0x4e], al
  eax = var_5c;                                               // 0x44e75e: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e761: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x44e768: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e76f: push dword [ebp-0x84]; 0x44e775: mov ecx,esi; 0x44e777: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e77c: test eax,eax; 0x44e77e: je 0x44e7a3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e780: push dword [ebp-0x84]; 0x44e786: mov ecx,esi; 0x44e788: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e78d: push eax; 0x44e78e..0x44e792: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e795: mov ecx,eax; 0x44e797..0x44e799: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e79f: test eax,eax; 0x44e7a1: jne 0x44e7a7; 0x44e7a3: xor eax,eax; 0x44e7a5: jmp; 0x44e7a7: mov eax,1
  // 0x44e7ac: mov ecx, edi (ecx = s1)
  s1[0x61] = eax & 0xff;                                      // 0x44e7ae: mov byte [ecx + 0x61], al
  eax = var_5c;                                               // 0x44e7b1: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e7b4: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x44e7bb: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x44e7be: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e7c5: push dword [ebp-0x84]; 0x44e7cb: mov ecx,esi; 0x44e7cd: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e7d2: test eax,eax; 0x44e7d4: je 0x44e7f9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e7d6: push dword [ebp-0x84]; 0x44e7dc: mov ecx,esi; 0x44e7de: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e7e3: push eax; 0x44e7e4..0x44e7e8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e7eb: mov ecx,eax; 0x44e7ed..0x44e7ef: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e7f5: test eax,eax; 0x44e7f7: jne 0x44e7fd; 0x44e7f9: xor eax,eax; 0x44e7fb: jmp; 0x44e7fd: mov eax,1
  // 0x44e802: mov ecx, edi (ecx = s1)
  s1[0x74] = eax & 0xff;                                      // 0x44e804: mov byte [ecx + 0x74], al
  eax = var_5c;                                               // 0x44e807: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e80a: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x44e811: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x44e814: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e81b: push dword [ebp-0x84]; 0x44e821: mov ecx,esi; 0x44e823: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e828: test eax,eax; 0x44e82a: je 0x44e84f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e82c: push dword [ebp-0x84]; 0x44e832: mov ecx,esi; 0x44e834: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e839: push eax; 0x44e83a..0x44e83e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e841: mov ecx,eax; 0x44e843..0x44e845: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e84b: test eax,eax; 0x44e84d: jne 0x44e853; 0x44e84f: xor eax,eax; 0x44e851: jmp; 0x44e853: mov eax,1
  // 0x44e858: mov ecx, edi (ecx = s1)
  s1[0x87] = eax & 0xff;                                      // 0x44e85a: mov byte [ecx + 0x87], al
  eax = var_5c;                                               // 0x44e860: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e863: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x44e86a: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x44e86d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e874: push dword [ebp-0x84]; 0x44e87a: mov ecx,esi; 0x44e87c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e881: test eax,eax; 0x44e883: je 0x44e8a8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e885: push dword [ebp-0x84]; 0x44e88b: mov ecx,esi; 0x44e88d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e892: push eax; 0x44e893..0x44e897: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e89a: mov ecx,eax; 0x44e89c..0x44e89e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e8a4: test eax,eax; 0x44e8a6: jne 0x44e8ac; 0x44e8a8: xor eax,eax; 0x44e8aa: jmp; 0x44e8ac: mov eax,1
  // 0x44e8b1: mov ecx, edi (ecx = s1)
  s1[0x9a] = eax & 0xff;                                      // 0x44e8b3: mov byte [ecx + 0x9a], al
  eax = var_5c;                                               // 0x44e8b9: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e8bc: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x44e8c3: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x44e8c7: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e8ce: push dword [ebp-0x84]; 0x44e8d4: mov ecx,esi; 0x44e8d6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e8db: test eax,eax; 0x44e8dd: je 0x44e902
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e8df: push dword [ebp-0x84]; 0x44e8e5: mov ecx,esi; 0x44e8e7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e8ec: push eax; 0x44e8ed..0x44e8f1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e8f4: mov ecx,eax; 0x44e8f6..0x44e8f8: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e8fe: test eax,eax; 0x44e900: jne 0x44e906; 0x44e902: xor eax,eax; 0x44e904: jmp; 0x44e906: mov eax,1
  // 0x44e90b: mov ecx, edi (ecx = s1)
  s1[0xad] = eax & 0xff;                                      // 0x44e90d: mov byte [ecx + 0xad], al
  eax = var_5c;                                               // 0x44e913: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e916: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x44e91d: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x44e920: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e927: push dword [ebp-0x84]; 0x44e92d: mov ecx,esi; 0x44e92f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e934: test eax,eax; 0x44e936: je 0x44e95b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e938: push dword [ebp-0x84]; 0x44e93e: mov ecx,esi; 0x44e940: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e945: push eax; 0x44e946..0x44e94a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e94d: mov ecx,eax; 0x44e94f..0x44e951: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e957: test eax,eax; 0x44e959: jne 0x44e95f; 0x44e95b: xor eax,eax; 0x44e95d: jmp; 0x44e95f: mov eax,1
  // 0x44e964: mov ecx, edi (ecx = s1)
  s1[0xc0] = eax & 0xff;                                      // 0x44e966: mov byte [ecx + 0xc0], al
  eax = var_5c;                                               // 0x44e96c: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e96f: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x44e976: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x44e979: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e980: push dword [ebp-0x84]; 0x44e986: mov ecx,esi; 0x44e988: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e98d: test eax,eax; 0x44e98f: je 0x44e9b4
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e991: push dword [ebp-0x84]; 0x44e997: mov ecx,esi; 0x44e999: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e99e: push eax; 0x44e99f..0x44e9a3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e9a6: mov ecx,eax; 0x44e9a8..0x44e9aa: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44e9b0: test eax,eax; 0x44e9b2: jne 0x44e9b8; 0x44e9b4: xor eax,eax; 0x44e9b6: jmp; 0x44e9b8: mov eax,1
  // 0x44e9bd: mov ecx, edi (ecx = s1)
  s1[0xd3] = eax & 0xff;                                      // 0x44e9bf: mov byte [ecx + 0xd3], al
  eax = var_5c;                                               // 0x44e9c5: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44e9c8: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x44e9cf: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x44e9d2: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44e9d9: push dword [ebp-0x84]; 0x44e9df: mov ecx,esi; 0x44e9e1: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44e9e6: test eax,eax; 0x44e9e8: je 0x44ea0d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44e9ea: push dword [ebp-0x84]; 0x44e9f0: mov ecx,esi; 0x44e9f2: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44e9f7: push eax; 0x44e9f8..0x44e9fc: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44e9ff: mov ecx,eax; 0x44ea01..0x44ea03: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ea09: test eax,eax; 0x44ea0b: jne 0x44ea11; 0x44ea0d: xor eax,eax; 0x44ea0f: jmp; 0x44ea11: mov eax,1
  // 0x44ea16: mov ecx, edi (ecx = s1)
  s1[0xe6] = eax & 0xff;                                      // 0x44ea18: mov byte [ecx + 0xe6], al
  eax = var_5c;                                               // 0x44ea1e: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44ea21: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x44ea28: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x44ea2b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ea32: push dword [ebp-0x84]; 0x44ea38: mov ecx,esi; 0x44ea3a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ea3f: test eax,eax; 0x44ea41: je 0x44ea66
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ea43: push dword [ebp-0x84]; 0x44ea49: mov ecx,esi; 0x44ea4b: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ea50: push eax; 0x44ea51..0x44ea55: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ea58: mov ecx,eax; 0x44ea5a..0x44ea5c: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ea62: test eax,eax; 0x44ea64: jne 0x44ea6a; 0x44ea66: xor eax,eax; 0x44ea68: jmp; 0x44ea6a: mov eax,1
  // 0x44ea6f: mov ecx, edi (ecx = s1)
  s1[0xf9] = eax & 0xff;                                      // 0x44ea71: mov byte [ecx + 0xf9], al
  eax = var_5c;                                               // 0x44ea77: mov eax, dword [ebp-0x5c]
  var_84 = eax;                                               // 0x44ea7a: mov word [ebp-0x84], ax
  eax = (hi16u(s2) + 0x5) & 0xffff;                           // 0x44ea81: mov ax, word [ebp+0x12]; 0x44ea85: add ax, 0x5
  var_82 = eax;                                               // 0x44ea89: mov word [ebp-0x82], ax
  var_54 = eax;                                               // 0x44ea98: mov dword [ebp-0x54], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ea90: push dword [ebp-0x84]; 0x44ea96: mov ecx,esi; 0x44ea9b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44eaa0: test eax,eax; 0x44eaa2: je 0x44eac7
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44eaa4: push dword [ebp-0x84]; 0x44eaaa: mov ecx,esi; 0x44eaac: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44eab1: push eax; 0x44eab2..0x44eab6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44eab9: mov ecx,eax; 0x44eabb..0x44eabd: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44eac3: test eax,eax; 0x44eac5: jne 0x44eacb; 0x44eac7: xor eax,eax; 0x44eac9: jmp; 0x44eacb: mov eax,1
  // 0x44ead0: mov ecx, edi (ecx = s1)
  s1[0x10c] = eax & 0xff;                                     // 0x44ead2: mov byte [ecx + 0x10c], al
  s1[0x11f] = 0;                                              // 0x44ead8: mov byte [ecx + 0x11f], 0x0
  s1[0x132] = 0;                                              // 0x44eadf: mov byte [ecx + 0x132], 0x0
  s1[0x145] = 0;                                              // 0x44eae6: mov byte [ecx + 0x145], 0x0
  s1[0x158] = 0;                                              // 0x44eaed: mov byte [ecx + 0x158], 0x0
  s1[0x3] = 0;                                                // 0x44eaf4: mov byte [ecx + 0x3], 0x0
  s1[0x16] = 0;                                               // 0x44eaf8: mov byte [ecx + 0x16], 0x0
  s1[0x29] = 0;                                               // 0x44eafc: mov byte [ecx + 0x29], 0x0
  eax = (lo16u(s2) - 0x6) & 0xffff;                           // 0x44eb00: mov ax, word [ebp+0x10]; 0x44eb04: add ax, -0x6
  var_84 = eax;                                               // 0x44eb08: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 0x6) & 0xffff;                           // 0x44eb0f: mov dx, word [ebp+0x12]; 0x44eb13: add dx, -0x6
  var_82 = edx;                                               // 0x44eb17: mov word [ebp-0x82], dx
  var_50 = eax;                                               // 0x44eb26: mov dword [ebp-0x50], eax (between the push and the call; only the low 16 bits are ever read back)
  var_4c = edx;                                               // 0x44eb29: mov dword [ebp-0x4c], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44eb1e: push dword [ebp-0x84]; 0x44eb24: mov ecx,esi; 0x44eb2c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44eb31: test eax,eax; 0x44eb33: je 0x44eb58
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44eb35: push dword [ebp-0x84]; 0x44eb3b: mov ecx,esi; 0x44eb3d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44eb42: push eax; 0x44eb43..0x44eb47: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44eb4a: mov ecx,eax; 0x44eb4c..0x44eb4e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44eb54: test eax,eax; 0x44eb56: jne 0x44eb5c; 0x44eb58: xor eax,eax; 0x44eb5a: jmp; 0x44eb5c: mov eax,1
  // 0x44eb61: mov ecx, edi (ecx = s1)
  s1[0x3c] = eax & 0xff;                                      // 0x44eb63: mov byte [ecx + 0x3c], al
  eax = var_50;                                               // 0x44eb66: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44eb69: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x44eb70: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x44eb73: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44eb7a: push dword [ebp-0x84]; 0x44eb80: mov ecx,esi; 0x44eb82: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44eb87: test eax,eax; 0x44eb89: je 0x44ebae
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44eb8b: push dword [ebp-0x84]; 0x44eb91: mov ecx,esi; 0x44eb93: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44eb98: push eax; 0x44eb99..0x44eb9d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44eba0: mov ecx,eax; 0x44eba2..0x44eba4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ebaa: test eax,eax; 0x44ebac: jne 0x44ebb2; 0x44ebae: xor eax,eax; 0x44ebb0: jmp; 0x44ebb2: mov eax,1
  // 0x44ebb7: mov ecx, edi (ecx = s1)
  s1[0x4f] = eax & 0xff;                                      // 0x44ebb9: mov byte [ecx + 0x4f], al
  eax = var_50;                                               // 0x44ebbc: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ebbf: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x44ebc6: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ebcd: push dword [ebp-0x84]; 0x44ebd3: mov ecx,esi; 0x44ebd5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ebda: test eax,eax; 0x44ebdc: je 0x44ec01
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ebde: push dword [ebp-0x84]; 0x44ebe4: mov ecx,esi; 0x44ebe6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ebeb: push eax; 0x44ebec..0x44ebf0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ebf3: mov ecx,eax; 0x44ebf5..0x44ebf7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ebfd: test eax,eax; 0x44ebff: jne 0x44ec05; 0x44ec01: xor eax,eax; 0x44ec03: jmp; 0x44ec05: mov eax,1
  // 0x44ec0a: mov ecx, edi (ecx = s1)
  s1[0x62] = eax & 0xff;                                      // 0x44ec0c: mov byte [ecx + 0x62], al
  eax = var_50;                                               // 0x44ec0f: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ec12: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x44ec19: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x44ec1c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ec23: push dword [ebp-0x84]; 0x44ec29: mov ecx,esi; 0x44ec2b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ec30: test eax,eax; 0x44ec32: je 0x44ec57
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ec34: push dword [ebp-0x84]; 0x44ec3a: mov ecx,esi; 0x44ec3c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ec41: push eax; 0x44ec42..0x44ec46: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ec49: mov ecx,eax; 0x44ec4b..0x44ec4d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ec53: test eax,eax; 0x44ec55: jne 0x44ec5b; 0x44ec57: xor eax,eax; 0x44ec59: jmp; 0x44ec5b: mov eax,1
  // 0x44ec60: mov ecx, edi (ecx = s1)
  s1[0x75] = eax & 0xff;                                      // 0x44ec62: mov byte [ecx + 0x75], al
  eax = var_50;                                               // 0x44ec65: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ec68: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x44ec6f: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x44ec72: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ec79: push dword [ebp-0x84]; 0x44ec7f: mov ecx,esi; 0x44ec81: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ec86: test eax,eax; 0x44ec88: je 0x44ecad
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ec8a: push dword [ebp-0x84]; 0x44ec90: mov ecx,esi; 0x44ec92: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ec97: push eax; 0x44ec98..0x44ec9c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ec9f: mov ecx,eax; 0x44eca1..0x44eca3: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44eca9: test eax,eax; 0x44ecab: jne 0x44ecb1; 0x44ecad: xor eax,eax; 0x44ecaf: jmp; 0x44ecb1: mov eax,1
  // 0x44ecb6: mov ecx, edi (ecx = s1)
  s1[0x88] = eax & 0xff;                                      // 0x44ecb8: mov byte [ecx + 0x88], al
  eax = var_50;                                               // 0x44ecbe: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ecc1: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x44ecc8: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x44eccb: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ecd2: push dword [ebp-0x84]; 0x44ecd8: mov ecx,esi; 0x44ecda: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ecdf: test eax,eax; 0x44ece1: je 0x44ed06
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ece3: push dword [ebp-0x84]; 0x44ece9: mov ecx,esi; 0x44eceb: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ecf0: push eax; 0x44ecf1..0x44ecf5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ecf8: mov ecx,eax; 0x44ecfa..0x44ecfc: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ed02: test eax,eax; 0x44ed04: jne 0x44ed0a; 0x44ed06: xor eax,eax; 0x44ed08: jmp; 0x44ed0a: mov eax,1
  // 0x44ed0f: mov ecx, edi (ecx = s1)
  s1[0x9b] = eax & 0xff;                                      // 0x44ed11: mov byte [ecx + 0x9b], al
  eax = var_50;                                               // 0x44ed17: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ed1a: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x44ed21: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x44ed25: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ed2c: push dword [ebp-0x84]; 0x44ed32: mov ecx,esi; 0x44ed34: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ed39: test eax,eax; 0x44ed3b: je 0x44ed60
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ed3d: push dword [ebp-0x84]; 0x44ed43: mov ecx,esi; 0x44ed45: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ed4a: push eax; 0x44ed4b..0x44ed4f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ed52: mov ecx,eax; 0x44ed54..0x44ed56: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ed5c: test eax,eax; 0x44ed5e: jne 0x44ed64; 0x44ed60: xor eax,eax; 0x44ed62: jmp; 0x44ed64: mov eax,1
  // 0x44ed69: mov ecx, edi (ecx = s1)
  s1[0xae] = eax & 0xff;                                      // 0x44ed6b: mov byte [ecx + 0xae], al
  eax = var_50;                                               // 0x44ed71: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ed74: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x44ed7b: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x44ed7e: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ed85: push dword [ebp-0x84]; 0x44ed8b: mov ecx,esi; 0x44ed8d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ed92: test eax,eax; 0x44ed94: je 0x44edb9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ed96: push dword [ebp-0x84]; 0x44ed9c: mov ecx,esi; 0x44ed9e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44eda3: push eax; 0x44eda4..0x44eda8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44edab: mov ecx,eax; 0x44edad..0x44edaf: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44edb5: test eax,eax; 0x44edb7: jne 0x44edbd; 0x44edb9: xor eax,eax; 0x44edbb: jmp; 0x44edbd: mov eax,1
  // 0x44edc2: mov ecx, edi (ecx = s1)
  s1[0xc1] = eax & 0xff;                                      // 0x44edc4: mov byte [ecx + 0xc1], al
  eax = var_50;                                               // 0x44edca: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44edcd: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x44edd4: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x44edd7: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44edde: push dword [ebp-0x84]; 0x44ede4: mov ecx,esi; 0x44ede6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44edeb: test eax,eax; 0x44eded: je 0x44ee12
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44edef: push dword [ebp-0x84]; 0x44edf5: mov ecx,esi; 0x44edf7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44edfc: push eax; 0x44edfd..0x44ee01: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ee04: mov ecx,eax; 0x44ee06..0x44ee08: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ee0e: test eax,eax; 0x44ee10: jne 0x44ee16; 0x44ee12: xor eax,eax; 0x44ee14: jmp; 0x44ee16: mov eax,1
  // 0x44ee1b: mov ecx, edi (ecx = s1)
  s1[0xd4] = eax & 0xff;                                      // 0x44ee1d: mov byte [ecx + 0xd4], al
  eax = var_50;                                               // 0x44ee23: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ee26: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x44ee2d: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x44ee30: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ee37: push dword [ebp-0x84]; 0x44ee3d: mov ecx,esi; 0x44ee3f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ee44: test eax,eax; 0x44ee46: je 0x44ee6b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ee48: push dword [ebp-0x84]; 0x44ee4e: mov ecx,esi; 0x44ee50: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ee55: push eax; 0x44ee56..0x44ee5a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ee5d: mov ecx,eax; 0x44ee5f..0x44ee61: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ee67: test eax,eax; 0x44ee69: jne 0x44ee6f; 0x44ee6b: xor eax,eax; 0x44ee6d: jmp; 0x44ee6f: mov eax,1
  // 0x44ee74: mov ecx, edi (ecx = s1)
  s1[0xe7] = eax & 0xff;                                      // 0x44ee76: mov byte [ecx + 0xe7], al
  eax = var_50;                                               // 0x44ee7c: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ee7f: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x44ee86: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x44ee89: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ee90: push dword [ebp-0x84]; 0x44ee96: mov ecx,esi; 0x44ee98: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ee9d: test eax,eax; 0x44ee9f: je 0x44eec4
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44eea1: push dword [ebp-0x84]; 0x44eea7: mov ecx,esi; 0x44eea9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44eeae: push eax; 0x44eeaf..0x44eeb3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44eeb6: mov ecx,eax; 0x44eeb8..0x44eeba: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44eec0: test eax,eax; 0x44eec2: jne 0x44eec8; 0x44eec4: xor eax,eax; 0x44eec6: jmp; 0x44eec8: mov eax,1
  // 0x44eecd: mov ecx, edi (ecx = s1)
  s1[0xfa] = eax & 0xff;                                      // 0x44eecf: mov byte [ecx + 0xfa], al
  eax = var_50;                                               // 0x44eed5: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44eed8: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x44eedf: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x44eee2: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44eee9: push dword [ebp-0x84]; 0x44eeef: mov ecx,esi; 0x44eef1: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44eef6: test eax,eax; 0x44eef8: je 0x44ef1d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44eefa: push dword [ebp-0x84]; 0x44ef00: mov ecx,esi; 0x44ef02: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ef07: push eax; 0x44ef08..0x44ef0c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ef0f: mov ecx,eax; 0x44ef11..0x44ef13: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ef19: test eax,eax; 0x44ef1b: jne 0x44ef21; 0x44ef1d: xor eax,eax; 0x44ef1f: jmp; 0x44ef21: mov eax,1
  // 0x44ef26: mov ecx, edi (ecx = s1)
  s1[0x10d] = eax & 0xff;                                     // 0x44ef28: mov byte [ecx + 0x10d], al
  eax = var_50;                                               // 0x44ef2e: mov eax, dword [ebp-0x50]
  var_84 = eax;                                               // 0x44ef31: mov word [ebp-0x84], ax
  eax = (hi16u(s2) + 0x6) & 0xffff;                           // 0x44ef38: mov ax, word [ebp+0x12]; 0x44ef3c: add ax, 0x6
  var_82 = eax;                                               // 0x44ef40: mov word [ebp-0x82], ax
  var_48 = eax;                                               // 0x44ef4f: mov dword [ebp-0x48], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ef47: push dword [ebp-0x84]; 0x44ef4d: mov ecx,esi; 0x44ef52: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ef57: test eax,eax; 0x44ef59: je 0x44ef7e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ef5b: push dword [ebp-0x84]; 0x44ef61: mov ecx,esi; 0x44ef63: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ef68: push eax; 0x44ef69..0x44ef6d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ef70: mov ecx,eax; 0x44ef72..0x44ef74: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ef7a: test eax,eax; 0x44ef7c: jne 0x44ef82; 0x44ef7e: xor eax,eax; 0x44ef80: jmp; 0x44ef82: mov eax,1
  // 0x44ef87: mov ecx, edi (ecx = s1)
  s1[0x120] = eax & 0xff;                                     // 0x44ef89: mov byte [ecx + 0x120], al
  s1[0x133] = 0;                                              // 0x44ef8f: mov byte [ecx + 0x133], 0x0
  s1[0x146] = 0;                                              // 0x44ef96: mov byte [ecx + 0x146], 0x0
  s1[0x159] = 0;                                              // 0x44ef9d: mov byte [ecx + 0x159], 0x0
  s1[0x4] = 0;                                                // 0x44efa4: mov byte [ecx + 0x4], 0x0
  s1[0x17] = 0;                                               // 0x44efa8: mov byte [ecx + 0x17], 0x0
  eax = (lo16u(s2) - 0x5) & 0xffff;                           // 0x44efac: mov ax, word [ebp+0x10]; 0x44efb0: add ax, -0x5
  var_84 = eax;                                               // 0x44efb4: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 0x7) & 0xffff;                           // 0x44efbb: mov dx, word [ebp+0x12]; 0x44efbf: add dx, -0x7
  var_82 = edx;                                               // 0x44efc3: mov word [ebp-0x82], dx
  var_44 = eax;                                               // 0x44efd2: mov dword [ebp-0x44], eax (between the push and the call; only the low 16 bits are ever read back)
  var_40 = edx;                                               // 0x44efd5: mov dword [ebp-0x40], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44efca: push dword [ebp-0x84]; 0x44efd0: mov ecx,esi; 0x44efd8: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44efdd: test eax,eax; 0x44efdf: je 0x44f004
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44efe1: push dword [ebp-0x84]; 0x44efe7: mov ecx,esi; 0x44efe9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44efee: push eax; 0x44efef..0x44eff3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44eff6: mov ecx,eax; 0x44eff8..0x44effa: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f000: test eax,eax; 0x44f002: jne 0x44f008; 0x44f004: xor eax,eax; 0x44f006: jmp; 0x44f008: mov eax,1
  // 0x44f00d: mov ecx, edi (ecx = s1)
  s1[0x2a] = eax & 0xff;                                      // 0x44f00f: mov byte [ecx + 0x2a], al
  eax = var_44;                                               // 0x44f012: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f015: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x44f01c: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x44f01f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f026: push dword [ebp-0x84]; 0x44f02c: mov ecx,esi; 0x44f02e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f033: test eax,eax; 0x44f035: je 0x44f05a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f037: push dword [ebp-0x84]; 0x44f03d: mov ecx,esi; 0x44f03f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f044: push eax; 0x44f045..0x44f049: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f04c: mov ecx,eax; 0x44f04e..0x44f050: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f056: test eax,eax; 0x44f058: jne 0x44f05e; 0x44f05a: xor eax,eax; 0x44f05c: jmp; 0x44f05e: mov eax,1
  // 0x44f063: mov ecx, edi (ecx = s1)
  s1[0x3d] = eax & 0xff;                                      // 0x44f065: mov byte [ecx + 0x3d], al
  eax = var_44;                                               // 0x44f068: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f06b: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x44f072: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x44f075: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f07c: push dword [ebp-0x84]; 0x44f082: mov ecx,esi; 0x44f084: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f089: test eax,eax; 0x44f08b: je 0x44f0b0
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f08d: push dword [ebp-0x84]; 0x44f093: mov ecx,esi; 0x44f095: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f09a: push eax; 0x44f09b..0x44f09f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f0a2: mov ecx,eax; 0x44f0a4..0x44f0a6: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f0ac: test eax,eax; 0x44f0ae: jne 0x44f0b4; 0x44f0b0: xor eax,eax; 0x44f0b2: jmp; 0x44f0b4: mov eax,1
  // 0x44f0b9: mov ecx, edi (ecx = s1)
  s1[0x50] = eax & 0xff;                                      // 0x44f0bb: mov byte [ecx + 0x50], al
  eax = var_44;                                               // 0x44f0be: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f0c1: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x44f0c8: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f0cf: push dword [ebp-0x84]; 0x44f0d5: mov ecx,esi; 0x44f0d7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f0dc: test eax,eax; 0x44f0de: je 0x44f103
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f0e0: push dword [ebp-0x84]; 0x44f0e6: mov ecx,esi; 0x44f0e8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f0ed: push eax; 0x44f0ee..0x44f0f2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f0f5: mov ecx,eax; 0x44f0f7..0x44f0f9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f0ff: test eax,eax; 0x44f101: jne 0x44f107; 0x44f103: xor eax,eax; 0x44f105: jmp; 0x44f107: mov eax,1
  // 0x44f10c: mov ecx, edi (ecx = s1)
  s1[0x63] = eax & 0xff;                                      // 0x44f10e: mov byte [ecx + 0x63], al
  eax = var_44;                                               // 0x44f111: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f114: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x44f11b: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x44f11e: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f125: push dword [ebp-0x84]; 0x44f12b: mov ecx,esi; 0x44f12d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f132: test eax,eax; 0x44f134: je 0x44f159
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f136: push dword [ebp-0x84]; 0x44f13c: mov ecx,esi; 0x44f13e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f143: push eax; 0x44f144..0x44f148: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f14b: mov ecx,eax; 0x44f14d..0x44f14f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f155: test eax,eax; 0x44f157: jne 0x44f15d; 0x44f159: xor eax,eax; 0x44f15b: jmp; 0x44f15d: mov eax,1
  // 0x44f162: mov ecx, edi (ecx = s1)
  s1[0x76] = eax & 0xff;                                      // 0x44f164: mov byte [ecx + 0x76], al
  eax = var_44;                                               // 0x44f167: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f16a: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x44f171: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x44f174: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f17b: push dword [ebp-0x84]; 0x44f181: mov ecx,esi; 0x44f183: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f188: test eax,eax; 0x44f18a: je 0x44f1af
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f18c: push dword [ebp-0x84]; 0x44f192: mov ecx,esi; 0x44f194: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f199: push eax; 0x44f19a..0x44f19e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f1a1: mov ecx,eax; 0x44f1a3..0x44f1a5: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f1ab: test eax,eax; 0x44f1ad: jne 0x44f1b3; 0x44f1af: xor eax,eax; 0x44f1b1: jmp; 0x44f1b3: mov eax,1
  // 0x44f1b8: mov ecx, edi (ecx = s1)
  s1[0x89] = eax & 0xff;                                      // 0x44f1ba: mov byte [ecx + 0x89], al
  eax = var_44;                                               // 0x44f1c0: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f1c3: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x44f1ca: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x44f1cd: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f1d4: push dword [ebp-0x84]; 0x44f1da: mov ecx,esi; 0x44f1dc: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f1e1: test eax,eax; 0x44f1e3: je 0x44f208
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f1e5: push dword [ebp-0x84]; 0x44f1eb: mov ecx,esi; 0x44f1ed: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f1f2: push eax; 0x44f1f3..0x44f1f7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f1fa: mov ecx,eax; 0x44f1fc..0x44f1fe: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f204: test eax,eax; 0x44f206: jne 0x44f20c; 0x44f208: xor eax,eax; 0x44f20a: jmp; 0x44f20c: mov eax,1
  // 0x44f211: mov ecx, edi (ecx = s1)
  s1[0x9c] = eax & 0xff;                                      // 0x44f213: mov byte [ecx + 0x9c], al
  eax = var_44;                                               // 0x44f219: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f21c: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x44f223: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x44f227: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f22e: push dword [ebp-0x84]; 0x44f234: mov ecx,esi; 0x44f236: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f23b: test eax,eax; 0x44f23d: je 0x44f262
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f23f: push dword [ebp-0x84]; 0x44f245: mov ecx,esi; 0x44f247: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f24c: push eax; 0x44f24d..0x44f251: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f254: mov ecx,eax; 0x44f256..0x44f258: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f25e: test eax,eax; 0x44f260: jne 0x44f266; 0x44f262: xor eax,eax; 0x44f264: jmp; 0x44f266: mov eax,1
  // 0x44f26b: mov ecx, edi (ecx = s1)
  s1[0xaf] = eax & 0xff;                                      // 0x44f26d: mov byte [ecx + 0xaf], al
  eax = var_44;                                               // 0x44f273: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f276: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x44f27d: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x44f280: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f287: push dword [ebp-0x84]; 0x44f28d: mov ecx,esi; 0x44f28f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f294: test eax,eax; 0x44f296: je 0x44f2bb
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f298: push dword [ebp-0x84]; 0x44f29e: mov ecx,esi; 0x44f2a0: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f2a5: push eax; 0x44f2a6..0x44f2aa: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f2ad: mov ecx,eax; 0x44f2af..0x44f2b1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f2b7: test eax,eax; 0x44f2b9: jne 0x44f2bf; 0x44f2bb: xor eax,eax; 0x44f2bd: jmp; 0x44f2bf: mov eax,1
  // 0x44f2c4: mov ecx, edi (ecx = s1)
  s1[0xc2] = eax & 0xff;                                      // 0x44f2c6: mov byte [ecx + 0xc2], al
  eax = var_44;                                               // 0x44f2cc: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f2cf: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x44f2d6: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x44f2d9: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f2e0: push dword [ebp-0x84]; 0x44f2e6: mov ecx,esi; 0x44f2e8: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f2ed: test eax,eax; 0x44f2ef: je 0x44f314
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f2f1: push dword [ebp-0x84]; 0x44f2f7: mov ecx,esi; 0x44f2f9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f2fe: push eax; 0x44f2ff..0x44f303: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f306: mov ecx,eax; 0x44f308..0x44f30a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f310: test eax,eax; 0x44f312: jne 0x44f318; 0x44f314: xor eax,eax; 0x44f316: jmp; 0x44f318: mov eax,1
  // 0x44f31d: mov ecx, edi (ecx = s1)
  s1[0xd5] = eax & 0xff;                                      // 0x44f31f: mov byte [ecx + 0xd5], al
  eax = var_44;                                               // 0x44f325: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f328: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x44f32f: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x44f332: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f339: push dword [ebp-0x84]; 0x44f33f: mov ecx,esi; 0x44f341: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f346: test eax,eax; 0x44f348: je 0x44f36d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f34a: push dword [ebp-0x84]; 0x44f350: mov ecx,esi; 0x44f352: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f357: push eax; 0x44f358..0x44f35c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f35f: mov ecx,eax; 0x44f361..0x44f363: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f369: test eax,eax; 0x44f36b: jne 0x44f371; 0x44f36d: xor eax,eax; 0x44f36f: jmp; 0x44f371: mov eax,1
  // 0x44f376: mov ecx, edi (ecx = s1)
  s1[0xe8] = eax & 0xff;                                      // 0x44f378: mov byte [ecx + 0xe8], al
  eax = var_44;                                               // 0x44f37e: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f381: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x44f388: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x44f38b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f392: push dword [ebp-0x84]; 0x44f398: mov ecx,esi; 0x44f39a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f39f: test eax,eax; 0x44f3a1: je 0x44f3c6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f3a3: push dword [ebp-0x84]; 0x44f3a9: mov ecx,esi; 0x44f3ab: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f3b0: push eax; 0x44f3b1..0x44f3b5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f3b8: mov ecx,eax; 0x44f3ba..0x44f3bc: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f3c2: test eax,eax; 0x44f3c4: jne 0x44f3ca; 0x44f3c6: xor eax,eax; 0x44f3c8: jmp; 0x44f3ca: mov eax,1
  // 0x44f3cf: mov ecx, edi (ecx = s1)
  s1[0xfb] = eax & 0xff;                                      // 0x44f3d1: mov byte [ecx + 0xfb], al
  eax = var_44;                                               // 0x44f3d7: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f3da: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x44f3e1: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x44f3e4: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f3eb: push dword [ebp-0x84]; 0x44f3f1: mov ecx,esi; 0x44f3f3: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f3f8: test eax,eax; 0x44f3fa: je 0x44f41f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f3fc: push dword [ebp-0x84]; 0x44f402: mov ecx,esi; 0x44f404: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f409: push eax; 0x44f40a..0x44f40e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f411: mov ecx,eax; 0x44f413..0x44f415: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f41b: test eax,eax; 0x44f41d: jne 0x44f423; 0x44f41f: xor eax,eax; 0x44f421: jmp; 0x44f423: mov eax,1
  // 0x44f428: mov ecx, edi (ecx = s1)
  s1[0x10e] = eax & 0xff;                                     // 0x44f42a: mov byte [ecx + 0x10e], al
  eax = var_44;                                               // 0x44f430: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f433: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x44f43a: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x44f43d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f444: push dword [ebp-0x84]; 0x44f44a: mov ecx,esi; 0x44f44c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f451: test eax,eax; 0x44f453: je 0x44f478
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f455: push dword [ebp-0x84]; 0x44f45b: mov ecx,esi; 0x44f45d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f462: push eax; 0x44f463..0x44f467: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f46a: mov ecx,eax; 0x44f46c..0x44f46e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f474: test eax,eax; 0x44f476: jne 0x44f47c; 0x44f478: xor eax,eax; 0x44f47a: jmp; 0x44f47c: mov eax,1
  // 0x44f481: mov ecx, edi (ecx = s1)
  s1[0x121] = eax & 0xff;                                     // 0x44f483: mov byte [ecx + 0x121], al
  eax = var_44;                                               // 0x44f489: mov eax, dword [ebp-0x44]
  var_84 = eax;                                               // 0x44f48c: mov word [ebp-0x84], ax
  eax = (hi16u(s2) + 0x7) & 0xffff;                           // 0x44f493: mov ax, word [ebp+0x12]; 0x44f497: add ax, 0x7
  var_82 = eax;                                               // 0x44f49b: mov word [ebp-0x82], ax
  var_3c = eax;                                               // 0x44f4aa: mov dword [ebp-0x3c], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f4a2: push dword [ebp-0x84]; 0x44f4a8: mov ecx,esi; 0x44f4ad: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f4b2: test eax,eax; 0x44f4b4: je 0x44f4d9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f4b6: push dword [ebp-0x84]; 0x44f4bc: mov ecx,esi; 0x44f4be: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f4c3: push eax; 0x44f4c4..0x44f4c8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f4cb: mov ecx,eax; 0x44f4cd..0x44f4cf: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f4d5: test eax,eax; 0x44f4d7: jne 0x44f4dd; 0x44f4d9: xor eax,eax; 0x44f4db: jmp; 0x44f4dd: mov eax,1
  // 0x44f4e2: mov ecx, edi (ecx = s1)
  s1[0x134] = eax & 0xff;                                     // 0x44f4e4: mov byte [ecx + 0x134], al
  s1[0x147] = 0;                                              // 0x44f4ea: mov byte [ecx + 0x147], 0x0
  s1[0x15a] = 0;                                              // 0x44f4f1: mov byte [ecx + 0x15a], 0x0
  s1[0x5] = 0;                                                // 0x44f4f8: mov byte [ecx + 0x5], 0x0
  eax = (lo16u(s2) - 0x4) & 0xffff;                           // 0x44f4fc: mov ax, word [ebp+0x10]; 0x44f500: add ax, -0x4
  var_84 = eax;                                               // 0x44f504: mov word [ebp-0x84], ax
  edx = (hi16u(s2) - 0x8) & 0xffff;                           // 0x44f50b: mov dx, word [ebp+0x12]; 0x44f50f: add dx, -0x8
  var_82 = edx;                                               // 0x44f513: mov word [ebp-0x82], dx
  var_38 = eax;                                               // 0x44f522: mov dword [ebp-0x38], eax (between the push and the call; only the low 16 bits are ever read back)
  var_34 = edx;                                               // 0x44f525: mov dword [ebp-0x34], edx (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f51a: push dword [ebp-0x84]; 0x44f520: mov ecx,esi; 0x44f528: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f52d: test eax,eax; 0x44f52f: je 0x44f554
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f531: push dword [ebp-0x84]; 0x44f537: mov ecx,esi; 0x44f539: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f53e: push eax; 0x44f53f..0x44f543: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f546: mov ecx,eax; 0x44f548..0x44f54a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f550: test eax,eax; 0x44f552: jne 0x44f558; 0x44f554: xor eax,eax; 0x44f556: jmp; 0x44f558: mov eax,1
  // 0x44f55d: mov ecx, edi (ecx = s1)
  s1[0x18] = eax & 0xff;                                      // 0x44f55f: mov byte [ecx + 0x18], al
  eax = var_38;                                               // 0x44f562: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f565: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x44f56c: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x44f56f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f576: push dword [ebp-0x84]; 0x44f57c: mov ecx,esi; 0x44f57e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f583: test eax,eax; 0x44f585: je 0x44f5aa
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f587: push dword [ebp-0x84]; 0x44f58d: mov ecx,esi; 0x44f58f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f594: push eax; 0x44f595..0x44f599: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f59c: mov ecx,eax; 0x44f59e..0x44f5a0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f5a6: test eax,eax; 0x44f5a8: jne 0x44f5ae; 0x44f5aa: xor eax,eax; 0x44f5ac: jmp; 0x44f5ae: mov eax,1
  // 0x44f5b3: mov ecx, edi (ecx = s1)
  s1[0x2b] = eax & 0xff;                                      // 0x44f5b5: mov byte [ecx + 0x2b], al
  eax = var_38;                                               // 0x44f5b8: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f5bb: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x44f5c2: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x44f5c5: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f5cc: push dword [ebp-0x84]; 0x44f5d2: mov ecx,esi; 0x44f5d4: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f5d9: test eax,eax; 0x44f5db: je 0x44f600
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f5dd: push dword [ebp-0x84]; 0x44f5e3: mov ecx,esi; 0x44f5e5: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f5ea: push eax; 0x44f5eb..0x44f5ef: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f5f2: mov ecx,eax; 0x44f5f4..0x44f5f6: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f5fc: test eax,eax; 0x44f5fe: jne 0x44f604; 0x44f600: xor eax,eax; 0x44f602: jmp; 0x44f604: mov eax,1
  // 0x44f609: mov ecx, edi (ecx = s1)
  s1[0x3e] = eax & 0xff;                                      // 0x44f60b: mov byte [ecx + 0x3e], al
  eax = var_38;                                               // 0x44f60e: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f611: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x44f618: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x44f61b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f622: push dword [ebp-0x84]; 0x44f628: mov ecx,esi; 0x44f62a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f62f: test eax,eax; 0x44f631: je 0x44f656
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f633: push dword [ebp-0x84]; 0x44f639: mov ecx,esi; 0x44f63b: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f640: push eax; 0x44f641..0x44f645: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f648: mov ecx,eax; 0x44f64a..0x44f64c: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f652: test eax,eax; 0x44f654: jne 0x44f65a; 0x44f656: xor eax,eax; 0x44f658: jmp; 0x44f65a: mov eax,1
  // 0x44f65f: mov ecx, edi (ecx = s1)
  s1[0x51] = eax & 0xff;                                      // 0x44f661: mov byte [ecx + 0x51], al
  eax = var_38;                                               // 0x44f664: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f667: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x44f66e: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f675: push dword [ebp-0x84]; 0x44f67b: mov ecx,esi; 0x44f67d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f682: test eax,eax; 0x44f684: je 0x44f6a9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f686: push dword [ebp-0x84]; 0x44f68c: mov ecx,esi; 0x44f68e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f693: push eax; 0x44f694..0x44f698: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f69b: mov ecx,eax; 0x44f69d..0x44f69f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f6a5: test eax,eax; 0x44f6a7: jne 0x44f6ad; 0x44f6a9: xor eax,eax; 0x44f6ab: jmp; 0x44f6ad: mov eax,1
  // 0x44f6b2: mov ecx, edi (ecx = s1)
  s1[0x64] = eax & 0xff;                                      // 0x44f6b4: mov byte [ecx + 0x64], al
  eax = var_38;                                               // 0x44f6b7: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f6ba: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x44f6c1: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x44f6c4: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f6cb: push dword [ebp-0x84]; 0x44f6d1: mov ecx,esi; 0x44f6d3: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f6d8: test eax,eax; 0x44f6da: je 0x44f6ff
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f6dc: push dword [ebp-0x84]; 0x44f6e2: mov ecx,esi; 0x44f6e4: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f6e9: push eax; 0x44f6ea..0x44f6ee: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f6f1: mov ecx,eax; 0x44f6f3..0x44f6f5: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f6fb: test eax,eax; 0x44f6fd: jne 0x44f703; 0x44f6ff: xor eax,eax; 0x44f701: jmp; 0x44f703: mov eax,1
  // 0x44f708: mov ecx, edi (ecx = s1)
  s1[0x77] = eax & 0xff;                                      // 0x44f70a: mov byte [ecx + 0x77], al
  eax = var_38;                                               // 0x44f70d: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f710: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x44f717: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x44f71a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f721: push dword [ebp-0x84]; 0x44f727: mov ecx,esi; 0x44f729: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f72e: test eax,eax; 0x44f730: je 0x44f755
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f732: push dword [ebp-0x84]; 0x44f738: mov ecx,esi; 0x44f73a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f73f: push eax; 0x44f740..0x44f744: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f747: mov ecx,eax; 0x44f749..0x44f74b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f751: test eax,eax; 0x44f753: jne 0x44f759; 0x44f755: xor eax,eax; 0x44f757: jmp; 0x44f759: mov eax,1
  // 0x44f75e: mov ecx, edi (ecx = s1)
  s1[0x8a] = eax & 0xff;                                      // 0x44f760: mov byte [ecx + 0x8a], al
  eax = var_38;                                               // 0x44f766: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f769: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x44f770: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x44f773: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f77a: push dword [ebp-0x84]; 0x44f780: mov ecx,esi; 0x44f782: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f787: test eax,eax; 0x44f789: je 0x44f7ae
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f78b: push dword [ebp-0x84]; 0x44f791: mov ecx,esi; 0x44f793: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f798: push eax; 0x44f799..0x44f79d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f7a0: mov ecx,eax; 0x44f7a2..0x44f7a4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f7aa: test eax,eax; 0x44f7ac: jne 0x44f7b2; 0x44f7ae: xor eax,eax; 0x44f7b0: jmp; 0x44f7b2: mov eax,1
  // 0x44f7b7: mov ecx, edi (ecx = s1)
  s1[0x9d] = eax & 0xff;                                      // 0x44f7b9: mov byte [ecx + 0x9d], al
  eax = var_38;                                               // 0x44f7bf: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f7c2: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x44f7c9: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x44f7cd: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f7d4: push dword [ebp-0x84]; 0x44f7da: mov ecx,esi; 0x44f7dc: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f7e1: test eax,eax; 0x44f7e3: je 0x44f808
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f7e5: push dword [ebp-0x84]; 0x44f7eb: mov ecx,esi; 0x44f7ed: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f7f2: push eax; 0x44f7f3..0x44f7f7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f7fa: mov ecx,eax; 0x44f7fc..0x44f7fe: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f804: test eax,eax; 0x44f806: jne 0x44f80c; 0x44f808: xor eax,eax; 0x44f80a: jmp; 0x44f80c: mov eax,1
  // 0x44f811: mov ecx, edi (ecx = s1)
  s1[0xb0] = eax & 0xff;                                      // 0x44f813: mov byte [ecx + 0xb0], al
  eax = var_38;                                               // 0x44f819: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f81c: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x44f823: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x44f826: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f82d: push dword [ebp-0x84]; 0x44f833: mov ecx,esi; 0x44f835: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f83a: test eax,eax; 0x44f83c: je 0x44f861
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f83e: push dword [ebp-0x84]; 0x44f844: mov ecx,esi; 0x44f846: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f84b: push eax; 0x44f84c..0x44f850: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f853: mov ecx,eax; 0x44f855..0x44f857: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f85d: test eax,eax; 0x44f85f: jne 0x44f865; 0x44f861: xor eax,eax; 0x44f863: jmp; 0x44f865: mov eax,1
  // 0x44f86a: mov ecx, edi (ecx = s1)
  s1[0xc3] = eax & 0xff;                                      // 0x44f86c: mov byte [ecx + 0xc3], al
  eax = var_38;                                               // 0x44f872: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f875: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x44f87c: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x44f87f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f886: push dword [ebp-0x84]; 0x44f88c: mov ecx,esi; 0x44f88e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f893: test eax,eax; 0x44f895: je 0x44f8ba
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f897: push dword [ebp-0x84]; 0x44f89d: mov ecx,esi; 0x44f89f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f8a4: push eax; 0x44f8a5..0x44f8a9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f8ac: mov ecx,eax; 0x44f8ae..0x44f8b0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f8b6: test eax,eax; 0x44f8b8: jne 0x44f8be; 0x44f8ba: xor eax,eax; 0x44f8bc: jmp; 0x44f8be: mov eax,1
  // 0x44f8c3: mov ecx, edi (ecx = s1)
  s1[0xd6] = eax & 0xff;                                      // 0x44f8c5: mov byte [ecx + 0xd6], al
  eax = var_38;                                               // 0x44f8cb: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f8ce: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x44f8d5: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x44f8d8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f8df: push dword [ebp-0x84]; 0x44f8e5: mov ecx,esi; 0x44f8e7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f8ec: test eax,eax; 0x44f8ee: je 0x44f913
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f8f0: push dword [ebp-0x84]; 0x44f8f6: mov ecx,esi; 0x44f8f8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f8fd: push eax; 0x44f8fe..0x44f902: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f905: mov ecx,eax; 0x44f907..0x44f909: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f90f: test eax,eax; 0x44f911: jne 0x44f917; 0x44f913: xor eax,eax; 0x44f915: jmp; 0x44f917: mov eax,1
  // 0x44f91c: mov ecx, edi (ecx = s1)
  s1[0xe9] = eax & 0xff;                                      // 0x44f91e: mov byte [ecx + 0xe9], al
  eax = var_38;                                               // 0x44f924: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f927: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x44f92e: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x44f931: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f938: push dword [ebp-0x84]; 0x44f93e: mov ecx,esi; 0x44f940: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f945: test eax,eax; 0x44f947: je 0x44f96c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f949: push dword [ebp-0x84]; 0x44f94f: mov ecx,esi; 0x44f951: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f956: push eax; 0x44f957..0x44f95b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f95e: mov ecx,eax; 0x44f960..0x44f962: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f968: test eax,eax; 0x44f96a: jne 0x44f970; 0x44f96c: xor eax,eax; 0x44f96e: jmp; 0x44f970: mov eax,1
  // 0x44f975: mov ecx, edi (ecx = s1)
  s1[0xfc] = eax & 0xff;                                      // 0x44f977: mov byte [ecx + 0xfc], al
  eax = var_38;                                               // 0x44f97d: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f980: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x44f987: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x44f98a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f991: push dword [ebp-0x84]; 0x44f997: mov ecx,esi; 0x44f999: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f99e: test eax,eax; 0x44f9a0: je 0x44f9c5
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f9a2: push dword [ebp-0x84]; 0x44f9a8: mov ecx,esi; 0x44f9aa: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44f9af: push eax; 0x44f9b0..0x44f9b4: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44f9b7: mov ecx,eax; 0x44f9b9..0x44f9bb: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44f9c1: test eax,eax; 0x44f9c3: jne 0x44f9c9; 0x44f9c5: xor eax,eax; 0x44f9c7: jmp; 0x44f9c9: mov eax,1
  // 0x44f9ce: mov ecx, edi (ecx = s1)
  s1[0x10f] = eax & 0xff;                                     // 0x44f9d0: mov byte [ecx + 0x10f], al
  eax = var_38;                                               // 0x44f9d6: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44f9d9: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x44f9e0: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x44f9e3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44f9ea: push dword [ebp-0x84]; 0x44f9f0: mov ecx,esi; 0x44f9f2: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44f9f7: test eax,eax; 0x44f9f9: je 0x44fa1e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44f9fb: push dword [ebp-0x84]; 0x44fa01: mov ecx,esi; 0x44fa03: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fa08: push eax; 0x44fa09..0x44fa0d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fa10: mov ecx,eax; 0x44fa12..0x44fa14: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fa1a: test eax,eax; 0x44fa1c: jne 0x44fa22; 0x44fa1e: xor eax,eax; 0x44fa20: jmp; 0x44fa22: mov eax,1
  // 0x44fa27: mov ecx, edi (ecx = s1)
  s1[0x122] = eax & 0xff;                                     // 0x44fa29: mov byte [ecx + 0x122], al
  eax = var_38;                                               // 0x44fa2f: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44fa32: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x44fa39: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x44fa3c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fa43: push dword [ebp-0x84]; 0x44fa49: mov ecx,esi; 0x44fa4b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fa50: test eax,eax; 0x44fa52: je 0x44fa77
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fa54: push dword [ebp-0x84]; 0x44fa5a: mov ecx,esi; 0x44fa5c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fa61: push eax; 0x44fa62..0x44fa66: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fa69: mov ecx,eax; 0x44fa6b..0x44fa6d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fa73: test eax,eax; 0x44fa75: jne 0x44fa7b; 0x44fa77: xor eax,eax; 0x44fa79: jmp; 0x44fa7b: mov eax,1
  // 0x44fa80: mov ecx, edi (ecx = s1)
  s1[0x135] = eax & 0xff;                                     // 0x44fa82: mov byte [ecx + 0x135], al
  eax = var_38;                                               // 0x44fa88: mov eax, dword [ebp-0x38]
  var_84 = eax;                                               // 0x44fa8b: mov word [ebp-0x84], ax
  eax = (hi16u(s2) + 0x8) & 0xffff;                           // 0x44fa92: mov ax, word [ebp+0x12]; 0x44fa96: add ax, 0x8
  var_82 = eax;                                               // 0x44fa9a: mov word [ebp-0x82], ax
  var_30 = eax;                                               // 0x44faa9: mov dword [ebp-0x30], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44faa1: push dword [ebp-0x84]; 0x44faa7: mov ecx,esi; 0x44faac: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fab1: test eax,eax; 0x44fab3: je 0x44fad8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fab5: push dword [ebp-0x84]; 0x44fabb: mov ecx,esi; 0x44fabd: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fac2: push eax; 0x44fac3..0x44fac7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44faca: mov ecx,eax; 0x44facc..0x44face: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fad4: test eax,eax; 0x44fad6: jne 0x44fadc; 0x44fad8: xor eax,eax; 0x44fada: jmp; 0x44fadc: mov eax,1
  // 0x44fae1: mov ecx, edi (ecx = s1)
  s1[0x148] = eax & 0xff;                                     // 0x44fae3: mov byte [ecx + 0x148], al
  s1[0x15b] = 0;                                              // 0x44fae9: mov byte [ecx + 0x15b], 0x0
  s1[0x6] = 0;                                                // 0x44faf0: mov byte [ecx + 0x6], 0x0
  eax = (lo16u(s2) - 0x3) & 0xffff;                           // 0x44faf4: mov ax, word [ebp+0x10]; 0x44faf8: add ax, -0x3
  var_84 = eax;                                               // 0x44fafc: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x44fb03: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x44fb06: mov word [ebp-0x82], dx
  var_2c = eax;                                               // 0x44fb15: mov dword [ebp-0x2c], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fb0d: push dword [ebp-0x84]; 0x44fb13: mov ecx,esi; 0x44fb18: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fb1d: test eax,eax; 0x44fb1f: je 0x44fb44
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fb21: push dword [ebp-0x84]; 0x44fb27: mov ecx,esi; 0x44fb29: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fb2e: push eax; 0x44fb2f..0x44fb33: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fb36: mov ecx,eax; 0x44fb38..0x44fb3a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fb40: test eax,eax; 0x44fb42: jne 0x44fb48; 0x44fb44: xor eax,eax; 0x44fb46: jmp; 0x44fb48: mov eax,1
  // 0x44fb4d: mov ecx, edi (ecx = s1)
  s1[0x19] = eax & 0xff;                                      // 0x44fb4f: mov byte [ecx + 0x19], al
  eax = var_2c;                                               // 0x44fb52: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fb55: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x44fb5c: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x44fb5f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fb66: push dword [ebp-0x84]; 0x44fb6c: mov ecx,esi; 0x44fb6e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fb73: test eax,eax; 0x44fb75: je 0x44fb9a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fb77: push dword [ebp-0x84]; 0x44fb7d: mov ecx,esi; 0x44fb7f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fb84: push eax; 0x44fb85..0x44fb89: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fb8c: mov ecx,eax; 0x44fb8e..0x44fb90: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fb96: test eax,eax; 0x44fb98: jne 0x44fb9e; 0x44fb9a: xor eax,eax; 0x44fb9c: jmp; 0x44fb9e: mov eax,1
  // 0x44fba3: mov ecx, edi (ecx = s1)
  s1[0x2c] = eax & 0xff;                                      // 0x44fba5: mov byte [ecx + 0x2c], al
  eax = var_2c;                                               // 0x44fba8: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fbab: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x44fbb2: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x44fbb5: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fbbc: push dword [ebp-0x84]; 0x44fbc2: mov ecx,esi; 0x44fbc4: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fbc9: test eax,eax; 0x44fbcb: je 0x44fbf0
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fbcd: push dword [ebp-0x84]; 0x44fbd3: mov ecx,esi; 0x44fbd5: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fbda: push eax; 0x44fbdb..0x44fbdf: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fbe2: mov ecx,eax; 0x44fbe4..0x44fbe6: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fbec: test eax,eax; 0x44fbee: jne 0x44fbf4; 0x44fbf0: xor eax,eax; 0x44fbf2: jmp; 0x44fbf4: mov eax,1
  // 0x44fbf9: mov ecx, edi (ecx = s1)
  s1[0x3f] = eax & 0xff;                                      // 0x44fbfb: mov byte [ecx + 0x3f], al
  eax = var_2c;                                               // 0x44fbfe: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fc01: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x44fc08: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x44fc0b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fc12: push dword [ebp-0x84]; 0x44fc18: mov ecx,esi; 0x44fc1a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fc1f: test eax,eax; 0x44fc21: je 0x44fc46
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fc23: push dword [ebp-0x84]; 0x44fc29: mov ecx,esi; 0x44fc2b: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fc30: push eax; 0x44fc31..0x44fc35: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fc38: mov ecx,eax; 0x44fc3a..0x44fc3c: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fc42: test eax,eax; 0x44fc44: jne 0x44fc4a; 0x44fc46: xor eax,eax; 0x44fc48: jmp; 0x44fc4a: mov eax,1
  // 0x44fc4f: mov ecx, edi (ecx = s1)
  s1[0x52] = eax & 0xff;                                      // 0x44fc51: mov byte [ecx + 0x52], al
  eax = var_2c;                                               // 0x44fc54: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fc57: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x44fc5e: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fc65: push dword [ebp-0x84]; 0x44fc6b: mov ecx,esi; 0x44fc6d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fc72: test eax,eax; 0x44fc74: je 0x44fc99
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fc76: push dword [ebp-0x84]; 0x44fc7c: mov ecx,esi; 0x44fc7e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fc83: push eax; 0x44fc84..0x44fc88: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fc8b: mov ecx,eax; 0x44fc8d..0x44fc8f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fc95: test eax,eax; 0x44fc97: jne 0x44fc9d; 0x44fc99: xor eax,eax; 0x44fc9b: jmp; 0x44fc9d: mov eax,1
  // 0x44fca2: mov ecx, edi (ecx = s1)
  s1[0x65] = eax & 0xff;                                      // 0x44fca4: mov byte [ecx + 0x65], al
  eax = var_2c;                                               // 0x44fca7: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fcaa: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x44fcb1: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x44fcb4: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fcbb: push dword [ebp-0x84]; 0x44fcc1: mov ecx,esi; 0x44fcc3: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fcc8: test eax,eax; 0x44fcca: je 0x44fcef
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fccc: push dword [ebp-0x84]; 0x44fcd2: mov ecx,esi; 0x44fcd4: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fcd9: push eax; 0x44fcda..0x44fcde: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fce1: mov ecx,eax; 0x44fce3..0x44fce5: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fceb: test eax,eax; 0x44fced: jne 0x44fcf3; 0x44fcef: xor eax,eax; 0x44fcf1: jmp; 0x44fcf3: mov eax,1
  // 0x44fcf8: mov ecx, edi (ecx = s1)
  s1[0x78] = eax & 0xff;                                      // 0x44fcfa: mov byte [ecx + 0x78], al
  eax = var_2c;                                               // 0x44fcfd: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fd00: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x44fd07: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x44fd0a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fd11: push dword [ebp-0x84]; 0x44fd17: mov ecx,esi; 0x44fd19: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fd1e: test eax,eax; 0x44fd20: je 0x44fd45
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fd22: push dword [ebp-0x84]; 0x44fd28: mov ecx,esi; 0x44fd2a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fd2f: push eax; 0x44fd30..0x44fd34: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fd37: mov ecx,eax; 0x44fd39..0x44fd3b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fd41: test eax,eax; 0x44fd43: jne 0x44fd49; 0x44fd45: xor eax,eax; 0x44fd47: jmp; 0x44fd49: mov eax,1
  // 0x44fd4e: mov ecx, edi (ecx = s1)
  s1[0x8b] = eax & 0xff;                                      // 0x44fd50: mov byte [ecx + 0x8b], al
  eax = var_2c;                                               // 0x44fd56: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fd59: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x44fd60: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x44fd63: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fd6a: push dword [ebp-0x84]; 0x44fd70: mov ecx,esi; 0x44fd72: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fd77: test eax,eax; 0x44fd79: je 0x44fd9e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fd7b: push dword [ebp-0x84]; 0x44fd81: mov ecx,esi; 0x44fd83: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fd88: push eax; 0x44fd89..0x44fd8d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fd90: mov ecx,eax; 0x44fd92..0x44fd94: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fd9a: test eax,eax; 0x44fd9c: jne 0x44fda2; 0x44fd9e: xor eax,eax; 0x44fda0: jmp; 0x44fda2: mov eax,1
  // 0x44fda7: mov ecx, edi (ecx = s1)
  s1[0x9e] = eax & 0xff;                                      // 0x44fda9: mov byte [ecx + 0x9e], al
  eax = var_2c;                                               // 0x44fdaf: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fdb2: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x44fdb9: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x44fdbd: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fdc4: push dword [ebp-0x84]; 0x44fdca: mov ecx,esi; 0x44fdcc: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fdd1: test eax,eax; 0x44fdd3: je 0x44fdf8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fdd5: push dword [ebp-0x84]; 0x44fddb: mov ecx,esi; 0x44fddd: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fde2: push eax; 0x44fde3..0x44fde7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fdea: mov ecx,eax; 0x44fdec..0x44fdee: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fdf4: test eax,eax; 0x44fdf6: jne 0x44fdfc; 0x44fdf8: xor eax,eax; 0x44fdfa: jmp; 0x44fdfc: mov eax,1
  // 0x44fe01: mov ecx, edi (ecx = s1)
  s1[0xb1] = eax & 0xff;                                      // 0x44fe03: mov byte [ecx + 0xb1], al
  eax = var_2c;                                               // 0x44fe09: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fe0c: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x44fe13: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x44fe16: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fe1d: push dword [ebp-0x84]; 0x44fe23: mov ecx,esi; 0x44fe25: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fe2a: test eax,eax; 0x44fe2c: je 0x44fe51
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fe2e: push dword [ebp-0x84]; 0x44fe34: mov ecx,esi; 0x44fe36: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fe3b: push eax; 0x44fe3c..0x44fe40: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fe43: mov ecx,eax; 0x44fe45..0x44fe47: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fe4d: test eax,eax; 0x44fe4f: jne 0x44fe55; 0x44fe51: xor eax,eax; 0x44fe53: jmp; 0x44fe55: mov eax,1
  // 0x44fe5a: mov ecx, edi (ecx = s1)
  s1[0xc4] = eax & 0xff;                                      // 0x44fe5c: mov byte [ecx + 0xc4], al
  eax = var_2c;                                               // 0x44fe62: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44fe65: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x44fe6c: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x44fe6f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fe76: push dword [ebp-0x84]; 0x44fe7c: mov ecx,esi; 0x44fe7e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fe83: test eax,eax; 0x44fe85: je 0x44feaa
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fe87: push dword [ebp-0x84]; 0x44fe8d: mov ecx,esi; 0x44fe8f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fe94: push eax; 0x44fe95..0x44fe99: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fe9c: mov ecx,eax; 0x44fe9e..0x44fea0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44fea6: test eax,eax; 0x44fea8: jne 0x44feae; 0x44feaa: xor eax,eax; 0x44feac: jmp; 0x44feae: mov eax,1
  // 0x44feb3: mov ecx, edi (ecx = s1)
  s1[0xd7] = eax & 0xff;                                      // 0x44feb5: mov byte [ecx + 0xd7], al
  eax = var_2c;                                               // 0x44febb: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44febe: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x44fec5: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x44fec8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44fecf: push dword [ebp-0x84]; 0x44fed5: mov ecx,esi; 0x44fed7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44fedc: test eax,eax; 0x44fede: je 0x44ff03
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44fee0: push dword [ebp-0x84]; 0x44fee6: mov ecx,esi; 0x44fee8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44feed: push eax; 0x44feee..0x44fef2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44fef5: mov ecx,eax; 0x44fef7..0x44fef9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44feff: test eax,eax; 0x44ff01: jne 0x44ff07; 0x44ff03: xor eax,eax; 0x44ff05: jmp; 0x44ff07: mov eax,1
  // 0x44ff0c: mov ecx, edi (ecx = s1)
  s1[0xea] = eax & 0xff;                                      // 0x44ff0e: mov byte [ecx + 0xea], al
  eax = var_2c;                                               // 0x44ff14: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44ff17: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x44ff1e: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x44ff21: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ff28: push dword [ebp-0x84]; 0x44ff2e: mov ecx,esi; 0x44ff30: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ff35: test eax,eax; 0x44ff37: je 0x44ff5c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ff39: push dword [ebp-0x84]; 0x44ff3f: mov ecx,esi; 0x44ff41: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ff46: push eax; 0x44ff47..0x44ff4b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ff4e: mov ecx,eax; 0x44ff50..0x44ff52: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ff58: test eax,eax; 0x44ff5a: jne 0x44ff60; 0x44ff5c: xor eax,eax; 0x44ff5e: jmp; 0x44ff60: mov eax,1
  // 0x44ff65: mov ecx, edi (ecx = s1)
  s1[0xfd] = eax & 0xff;                                      // 0x44ff67: mov byte [ecx + 0xfd], al
  eax = var_2c;                                               // 0x44ff6d: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44ff70: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x44ff77: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x44ff7a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ff81: push dword [ebp-0x84]; 0x44ff87: mov ecx,esi; 0x44ff89: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ff8e: test eax,eax; 0x44ff90: je 0x44ffb5
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ff92: push dword [ebp-0x84]; 0x44ff98: mov ecx,esi; 0x44ff9a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44ff9f: push eax; 0x44ffa0..0x44ffa4: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x44ffa7: mov ecx,eax; 0x44ffa9..0x44ffab: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x44ffb1: test eax,eax; 0x44ffb3: jne 0x44ffb9; 0x44ffb5: xor eax,eax; 0x44ffb7: jmp; 0x44ffb9: mov eax,1
  // 0x44ffbe: mov ecx, edi (ecx = s1)
  s1[0x110] = eax & 0xff;                                     // 0x44ffc0: mov byte [ecx + 0x110], al
  eax = var_2c;                                               // 0x44ffc6: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x44ffc9: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x44ffd0: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x44ffd3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x44ffda: push dword [ebp-0x84]; 0x44ffe0: mov ecx,esi; 0x44ffe2: call 0x43bfb0
  if (eax !== 0) {                                            // 0x44ffe7: test eax,eax; 0x44ffe9: je 0x45000e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x44ffeb: push dword [ebp-0x84]; 0x44fff1: mov ecx,esi; 0x44fff3: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x44fff8: push eax; 0x44fff9..0x44fffd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450000: mov ecx,eax; 0x450002..0x450004: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45000a: test eax,eax; 0x45000c: jne 0x450012; 0x45000e: xor eax,eax; 0x450010: jmp; 0x450012: mov eax,1
  // 0x450017: mov ecx, edi (ecx = s1)
  s1[0x123] = eax & 0xff;                                     // 0x450019: mov byte [ecx + 0x123], al
  eax = var_2c;                                               // 0x45001f: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x450022: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x450029: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x45002c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450033: push dword [ebp-0x84]; 0x450039: mov ecx,esi; 0x45003b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450040: test eax,eax; 0x450042: je 0x450067
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450044: push dword [ebp-0x84]; 0x45004a: mov ecx,esi; 0x45004c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450051: push eax; 0x450052..0x450056: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450059: mov ecx,eax; 0x45005b..0x45005d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450063: test eax,eax; 0x450065: jne 0x45006b; 0x450067: xor eax,eax; 0x450069: jmp; 0x45006b: mov eax,1
  // 0x450070: mov ecx, edi (ecx = s1)
  s1[0x136] = eax & 0xff;                                     // 0x450072: mov byte [ecx + 0x136], al
  eax = var_2c;                                               // 0x450078: mov eax, dword [ebp-0x2c]
  var_84 = eax;                                               // 0x45007b: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x450082: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x450085: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45008c: push dword [ebp-0x84]; 0x450092: mov ecx,esi; 0x450094: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450099: test eax,eax; 0x45009b: je 0x4500c0
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45009d: push dword [ebp-0x84]; 0x4500a3: mov ecx,esi; 0x4500a5: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4500aa: push eax; 0x4500ab..0x4500af: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4500b2: mov ecx,eax; 0x4500b4..0x4500b6: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4500bc: test eax,eax; 0x4500be: jne 0x4500c4; 0x4500c0: xor eax,eax; 0x4500c2: jmp; 0x4500c4: mov eax,1
  // 0x4500c9: mov ecx, edi (ecx = s1)
  s1[0x149] = eax & 0xff;                                     // 0x4500cb: mov byte [ecx + 0x149], al
  s1[0x15c] = 0;                                              // 0x4500d1: mov byte [ecx + 0x15c], 0x0
  s1[0x7] = 0;                                                // 0x4500d8: mov byte [ecx + 0x7], 0x0
  eax = (lo16u(s2) - 0x2) & 0xffff;                           // 0x4500dc: mov ax, word [ebp+0x10]; 0x4500e0: add ax, -0x2
  var_84 = eax;                                               // 0x4500e4: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x4500eb: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x4500ee: mov word [ebp-0x82], dx
  var_28 = eax;                                               // 0x4500fd: mov dword [ebp-0x28], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4500f5: push dword [ebp-0x84]; 0x4500fb: mov ecx,esi; 0x450100: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450105: test eax,eax; 0x450107: je 0x45012c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450109: push dword [ebp-0x84]; 0x45010f: mov ecx,esi; 0x450111: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450116: push eax; 0x450117..0x45011b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45011e: mov ecx,eax; 0x450120..0x450122: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450128: test eax,eax; 0x45012a: jne 0x450130; 0x45012c: xor eax,eax; 0x45012e: jmp; 0x450130: mov eax,1
  // 0x450135: mov ecx, edi (ecx = s1)
  s1[0x1a] = eax & 0xff;                                      // 0x450137: mov byte [ecx + 0x1a], al
  eax = var_28;                                               // 0x45013a: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x45013d: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x450144: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x450147: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45014e: push dword [ebp-0x84]; 0x450154: mov ecx,esi; 0x450156: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45015b: test eax,eax; 0x45015d: je 0x450182
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45015f: push dword [ebp-0x84]; 0x450165: mov ecx,esi; 0x450167: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45016c: push eax; 0x45016d..0x450171: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450174: mov ecx,eax; 0x450176..0x450178: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45017e: test eax,eax; 0x450180: jne 0x450186; 0x450182: xor eax,eax; 0x450184: jmp; 0x450186: mov eax,1
  // 0x45018b: mov ecx, edi (ecx = s1)
  s1[0x2d] = eax & 0xff;                                      // 0x45018d: mov byte [ecx + 0x2d], al
  eax = var_28;                                               // 0x450190: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x450193: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x45019a: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x45019d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4501a4: push dword [ebp-0x84]; 0x4501aa: mov ecx,esi; 0x4501ac: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4501b1: test eax,eax; 0x4501b3: je 0x4501d8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4501b5: push dword [ebp-0x84]; 0x4501bb: mov ecx,esi; 0x4501bd: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4501c2: push eax; 0x4501c3..0x4501c7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4501ca: mov ecx,eax; 0x4501cc..0x4501ce: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4501d4: test eax,eax; 0x4501d6: jne 0x4501dc; 0x4501d8: xor eax,eax; 0x4501da: jmp; 0x4501dc: mov eax,1
  // 0x4501e1: mov ecx, edi (ecx = s1)
  s1[0x40] = eax & 0xff;                                      // 0x4501e3: mov byte [ecx + 0x40], al
  eax = var_28;                                               // 0x4501e6: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x4501e9: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x4501f0: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x4501f3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4501fa: push dword [ebp-0x84]; 0x450200: mov ecx,esi; 0x450202: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450207: test eax,eax; 0x450209: je 0x45022e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45020b: push dword [ebp-0x84]; 0x450211: mov ecx,esi; 0x450213: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450218: push eax; 0x450219..0x45021d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450220: mov ecx,eax; 0x450222..0x450224: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45022a: test eax,eax; 0x45022c: jne 0x450232; 0x45022e: xor eax,eax; 0x450230: jmp; 0x450232: mov eax,1
  // 0x450237: mov ecx, edi (ecx = s1)
  s1[0x53] = eax & 0xff;                                      // 0x450239: mov byte [ecx + 0x53], al
  eax = var_28;                                               // 0x45023c: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x45023f: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x450246: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45024d: push dword [ebp-0x84]; 0x450253: mov ecx,esi; 0x450255: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45025a: test eax,eax; 0x45025c: je 0x450281
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45025e: push dword [ebp-0x84]; 0x450264: mov ecx,esi; 0x450266: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45026b: push eax; 0x45026c..0x450270: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450273: mov ecx,eax; 0x450275..0x450277: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45027d: test eax,eax; 0x45027f: jne 0x450285; 0x450281: xor eax,eax; 0x450283: jmp; 0x450285: mov eax,1
  // 0x45028a: mov ecx, edi (ecx = s1)
  s1[0x66] = eax & 0xff;                                      // 0x45028c: mov byte [ecx + 0x66], al
  eax = var_28;                                               // 0x45028f: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x450292: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x450299: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x45029c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4502a3: push dword [ebp-0x84]; 0x4502a9: mov ecx,esi; 0x4502ab: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4502b0: test eax,eax; 0x4502b2: je 0x4502d7
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4502b4: push dword [ebp-0x84]; 0x4502ba: mov ecx,esi; 0x4502bc: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4502c1: push eax; 0x4502c2..0x4502c6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4502c9: mov ecx,eax; 0x4502cb..0x4502cd: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4502d3: test eax,eax; 0x4502d5: jne 0x4502db; 0x4502d7: xor eax,eax; 0x4502d9: jmp; 0x4502db: mov eax,1
  // 0x4502e0: mov ecx, edi (ecx = s1)
  s1[0x79] = eax & 0xff;                                      // 0x4502e2: mov byte [ecx + 0x79], al
  eax = var_28;                                               // 0x4502e5: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x4502e8: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x4502ef: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x4502f2: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4502f9: push dword [ebp-0x84]; 0x4502ff: mov ecx,esi; 0x450301: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450306: test eax,eax; 0x450308: je 0x45032d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45030a: push dword [ebp-0x84]; 0x450310: mov ecx,esi; 0x450312: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450317: push eax; 0x450318..0x45031c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45031f: mov ecx,eax; 0x450321..0x450323: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450329: test eax,eax; 0x45032b: jne 0x450331; 0x45032d: xor eax,eax; 0x45032f: jmp; 0x450331: mov eax,1
  // 0x450336: mov ecx, edi (ecx = s1)
  s1[0x8c] = eax & 0xff;                                      // 0x450338: mov byte [ecx + 0x8c], al
  eax = var_28;                                               // 0x45033e: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x450341: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x450348: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x45034b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450352: push dword [ebp-0x84]; 0x450358: mov ecx,esi; 0x45035a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45035f: test eax,eax; 0x450361: je 0x450386
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450363: push dword [ebp-0x84]; 0x450369: mov ecx,esi; 0x45036b: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450370: push eax; 0x450371..0x450375: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450378: mov ecx,eax; 0x45037a..0x45037c: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450382: test eax,eax; 0x450384: jne 0x45038a; 0x450386: xor eax,eax; 0x450388: jmp; 0x45038a: mov eax,1
  // 0x45038f: mov ecx, edi (ecx = s1)
  s1[0x9f] = eax & 0xff;                                      // 0x450391: mov byte [ecx + 0x9f], al
  eax = var_28;                                               // 0x450397: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x45039a: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x4503a1: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x4503a5: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4503ac: push dword [ebp-0x84]; 0x4503b2: mov ecx,esi; 0x4503b4: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4503b9: test eax,eax; 0x4503bb: je 0x4503e0
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4503bd: push dword [ebp-0x84]; 0x4503c3: mov ecx,esi; 0x4503c5: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4503ca: push eax; 0x4503cb..0x4503cf: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4503d2: mov ecx,eax; 0x4503d4..0x4503d6: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4503dc: test eax,eax; 0x4503de: jne 0x4503e4; 0x4503e0: xor eax,eax; 0x4503e2: jmp; 0x4503e4: mov eax,1
  // 0x4503e9: mov ecx, edi (ecx = s1)
  s1[0xb2] = eax & 0xff;                                      // 0x4503eb: mov byte [ecx + 0xb2], al
  eax = var_28;                                               // 0x4503f1: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x4503f4: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x4503fb: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x4503fe: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450405: push dword [ebp-0x84]; 0x45040b: mov ecx,esi; 0x45040d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450412: test eax,eax; 0x450414: je 0x450439
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450416: push dword [ebp-0x84]; 0x45041c: mov ecx,esi; 0x45041e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450423: push eax; 0x450424..0x450428: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45042b: mov ecx,eax; 0x45042d..0x45042f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450435: test eax,eax; 0x450437: jne 0x45043d; 0x450439: xor eax,eax; 0x45043b: jmp; 0x45043d: mov eax,1
  // 0x450442: mov ecx, edi (ecx = s1)
  s1[0xc5] = eax & 0xff;                                      // 0x450444: mov byte [ecx + 0xc5], al
  eax = var_28;                                               // 0x45044a: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x45044d: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x450454: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x450457: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45045e: push dword [ebp-0x84]; 0x450464: mov ecx,esi; 0x450466: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45046b: test eax,eax; 0x45046d: je 0x450492
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45046f: push dword [ebp-0x84]; 0x450475: mov ecx,esi; 0x450477: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45047c: push eax; 0x45047d..0x450481: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450484: mov ecx,eax; 0x450486..0x450488: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45048e: test eax,eax; 0x450490: jne 0x450496; 0x450492: xor eax,eax; 0x450494: jmp; 0x450496: mov eax,1
  // 0x45049b: mov ecx, edi (ecx = s1)
  s1[0xd8] = eax & 0xff;                                      // 0x45049d: mov byte [ecx + 0xd8], al
  eax = var_28;                                               // 0x4504a3: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x4504a6: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x4504ad: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x4504b0: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4504b7: push dword [ebp-0x84]; 0x4504bd: mov ecx,esi; 0x4504bf: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4504c4: test eax,eax; 0x4504c6: je 0x4504eb
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4504c8: push dword [ebp-0x84]; 0x4504ce: mov ecx,esi; 0x4504d0: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4504d5: push eax; 0x4504d6..0x4504da: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4504dd: mov ecx,eax; 0x4504df..0x4504e1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4504e7: test eax,eax; 0x4504e9: jne 0x4504ef; 0x4504eb: xor eax,eax; 0x4504ed: jmp; 0x4504ef: mov eax,1
  // 0x4504f4: mov ecx, edi (ecx = s1)
  s1[0xeb] = eax & 0xff;                                      // 0x4504f6: mov byte [ecx + 0xeb], al
  eax = var_28;                                               // 0x4504fc: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x4504ff: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x450506: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x450509: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450510: push dword [ebp-0x84]; 0x450516: mov ecx,esi; 0x450518: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45051d: test eax,eax; 0x45051f: je 0x450544
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450521: push dword [ebp-0x84]; 0x450527: mov ecx,esi; 0x450529: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45052e: push eax; 0x45052f..0x450533: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450536: mov ecx,eax; 0x450538..0x45053a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450540: test eax,eax; 0x450542: jne 0x450548; 0x450544: xor eax,eax; 0x450546: jmp; 0x450548: mov eax,1
  // 0x45054d: mov ecx, edi (ecx = s1)
  s1[0xfe] = eax & 0xff;                                      // 0x45054f: mov byte [ecx + 0xfe], al
  eax = var_28;                                               // 0x450555: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x450558: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x45055f: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x450562: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450569: push dword [ebp-0x84]; 0x45056f: mov ecx,esi; 0x450571: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450576: test eax,eax; 0x450578: je 0x45059d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45057a: push dword [ebp-0x84]; 0x450580: mov ecx,esi; 0x450582: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450587: push eax; 0x450588..0x45058c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45058f: mov ecx,eax; 0x450591..0x450593: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450599: test eax,eax; 0x45059b: jne 0x4505a1; 0x45059d: xor eax,eax; 0x45059f: jmp; 0x4505a1: mov eax,1
  // 0x4505a6: mov ecx, edi (ecx = s1)
  s1[0x111] = eax & 0xff;                                     // 0x4505a8: mov byte [ecx + 0x111], al
  eax = var_28;                                               // 0x4505ae: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x4505b1: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x4505b8: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x4505bb: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4505c2: push dword [ebp-0x84]; 0x4505c8: mov ecx,esi; 0x4505ca: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4505cf: test eax,eax; 0x4505d1: je 0x4505f6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4505d3: push dword [ebp-0x84]; 0x4505d9: mov ecx,esi; 0x4505db: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4505e0: push eax; 0x4505e1..0x4505e5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4505e8: mov ecx,eax; 0x4505ea..0x4505ec: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4505f2: test eax,eax; 0x4505f4: jne 0x4505fa; 0x4505f6: xor eax,eax; 0x4505f8: jmp; 0x4505fa: mov eax,1
  // 0x4505ff: mov ecx, edi (ecx = s1)
  s1[0x124] = eax & 0xff;                                     // 0x450601: mov byte [ecx + 0x124], al
  eax = var_28;                                               // 0x450607: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x45060a: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x450611: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x450614: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45061b: push dword [ebp-0x84]; 0x450621: mov ecx,esi; 0x450623: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450628: test eax,eax; 0x45062a: je 0x45064f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45062c: push dword [ebp-0x84]; 0x450632: mov ecx,esi; 0x450634: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450639: push eax; 0x45063a..0x45063e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450641: mov ecx,eax; 0x450643..0x450645: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45064b: test eax,eax; 0x45064d: jne 0x450653; 0x45064f: xor eax,eax; 0x450651: jmp; 0x450653: mov eax,1
  // 0x450658: mov ecx, edi (ecx = s1)
  s1[0x137] = eax & 0xff;                                     // 0x45065a: mov byte [ecx + 0x137], al
  eax = var_28;                                               // 0x450660: mov eax, dword [ebp-0x28]
  var_84 = eax;                                               // 0x450663: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x45066a: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x45066d: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450674: push dword [ebp-0x84]; 0x45067a: mov ecx,esi; 0x45067c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450681: test eax,eax; 0x450683: je 0x4506a8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450685: push dword [ebp-0x84]; 0x45068b: mov ecx,esi; 0x45068d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450692: push eax; 0x450693..0x450697: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45069a: mov ecx,eax; 0x45069c..0x45069e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4506a4: test eax,eax; 0x4506a6: jne 0x4506ac; 0x4506a8: xor eax,eax; 0x4506aa: jmp; 0x4506ac: mov eax,1
  // 0x4506b1: mov ecx, edi (ecx = s1)
  s1[0x14a] = eax & 0xff;                                     // 0x4506b3: mov byte [ecx + 0x14a], al
  s1[0x15d] = 0;                                              // 0x4506b9: mov byte [ecx + 0x15d], 0x0
  s1[0x8] = 0;                                                // 0x4506c0: mov byte [ecx + 0x8], 0x0
  eax = (lo16u(s2) - 1) & 0xffff;                             // 0x4506c4: mov ax, word [ebp+0x10]; 0x4506c8: dec ax
  var_84 = eax;                                               // 0x4506ca: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x4506d1: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x4506d4: mov word [ebp-0x82], dx
  var_24 = eax;                                               // 0x4506e3: mov dword [ebp-0x24], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4506db: push dword [ebp-0x84]; 0x4506e1: mov ecx,esi; 0x4506e6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4506eb: test eax,eax; 0x4506ed: je 0x450712
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4506ef: push dword [ebp-0x84]; 0x4506f5: mov ecx,esi; 0x4506f7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4506fc: push eax; 0x4506fd..0x450701: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450704: mov ecx,eax; 0x450706..0x450708: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45070e: test eax,eax; 0x450710: jne 0x450716; 0x450712: xor eax,eax; 0x450714: jmp; 0x450716: mov eax,1
  // 0x45071b: mov ecx, edi (ecx = s1)
  s1[0x1b] = eax & 0xff;                                      // 0x45071d: mov byte [ecx + 0x1b], al
  eax = var_24;                                               // 0x450720: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450723: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x45072a: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x45072d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450734: push dword [ebp-0x84]; 0x45073a: mov ecx,esi; 0x45073c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450741: test eax,eax; 0x450743: je 0x450768
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450745: push dword [ebp-0x84]; 0x45074b: mov ecx,esi; 0x45074d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450752: push eax; 0x450753..0x450757: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45075a: mov ecx,eax; 0x45075c..0x45075e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450764: test eax,eax; 0x450766: jne 0x45076c; 0x450768: xor eax,eax; 0x45076a: jmp; 0x45076c: mov eax,1
  // 0x450771: mov ecx, edi (ecx = s1)
  s1[0x2e] = eax & 0xff;                                      // 0x450773: mov byte [ecx + 0x2e], al
  eax = var_24;                                               // 0x450776: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450779: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x450780: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x450783: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45078a: push dword [ebp-0x84]; 0x450790: mov ecx,esi; 0x450792: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450797: test eax,eax; 0x450799: je 0x4507be
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45079b: push dword [ebp-0x84]; 0x4507a1: mov ecx,esi; 0x4507a3: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4507a8: push eax; 0x4507a9..0x4507ad: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4507b0: mov ecx,eax; 0x4507b2..0x4507b4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4507ba: test eax,eax; 0x4507bc: jne 0x4507c2; 0x4507be: xor eax,eax; 0x4507c0: jmp; 0x4507c2: mov eax,1
  // 0x4507c7: mov ecx, edi (ecx = s1)
  s1[0x41] = eax & 0xff;                                      // 0x4507c9: mov byte [ecx + 0x41], al
  eax = var_24;                                               // 0x4507cc: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x4507cf: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x4507d6: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x4507d9: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4507e0: push dword [ebp-0x84]; 0x4507e6: mov ecx,esi; 0x4507e8: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4507ed: test eax,eax; 0x4507ef: je 0x450814
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4507f1: push dword [ebp-0x84]; 0x4507f7: mov ecx,esi; 0x4507f9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4507fe: push eax; 0x4507ff..0x450803: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450806: mov ecx,eax; 0x450808..0x45080a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450810: test eax,eax; 0x450812: jne 0x450818; 0x450814: xor eax,eax; 0x450816: jmp; 0x450818: mov eax,1
  // 0x45081d: mov ecx, edi (ecx = s1)
  s1[0x54] = eax & 0xff;                                      // 0x45081f: mov byte [ecx + 0x54], al
  eax = var_24;                                               // 0x450822: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450825: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x45082c: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450833: push dword [ebp-0x84]; 0x450839: mov ecx,esi; 0x45083b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450840: test eax,eax; 0x450842: je 0x450867
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450844: push dword [ebp-0x84]; 0x45084a: mov ecx,esi; 0x45084c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450851: push eax; 0x450852..0x450856: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450859: mov ecx,eax; 0x45085b..0x45085d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450863: test eax,eax; 0x450865: jne 0x45086b; 0x450867: xor eax,eax; 0x450869: jmp; 0x45086b: mov eax,1
  // 0x450870: mov ecx, edi (ecx = s1)
  s1[0x67] = eax & 0xff;                                      // 0x450872: mov byte [ecx + 0x67], al
  eax = var_24;                                               // 0x450875: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450878: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x45087f: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x450882: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450889: push dword [ebp-0x84]; 0x45088f: mov ecx,esi; 0x450891: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450896: test eax,eax; 0x450898: je 0x4508bd
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45089a: push dword [ebp-0x84]; 0x4508a0: mov ecx,esi; 0x4508a2: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4508a7: push eax; 0x4508a8..0x4508ac: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4508af: mov ecx,eax; 0x4508b1..0x4508b3: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4508b9: test eax,eax; 0x4508bb: jne 0x4508c1; 0x4508bd: xor eax,eax; 0x4508bf: jmp; 0x4508c1: mov eax,1
  // 0x4508c6: mov ecx, edi (ecx = s1)
  s1[0x7a] = eax & 0xff;                                      // 0x4508c8: mov byte [ecx + 0x7a], al
  eax = var_24;                                               // 0x4508cb: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x4508ce: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x4508d5: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x4508d8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4508df: push dword [ebp-0x84]; 0x4508e5: mov ecx,esi; 0x4508e7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4508ec: test eax,eax; 0x4508ee: je 0x450913
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4508f0: push dword [ebp-0x84]; 0x4508f6: mov ecx,esi; 0x4508f8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4508fd: push eax; 0x4508fe..0x450902: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450905: mov ecx,eax; 0x450907..0x450909: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45090f: test eax,eax; 0x450911: jne 0x450917; 0x450913: xor eax,eax; 0x450915: jmp; 0x450917: mov eax,1
  // 0x45091c: mov ecx, edi (ecx = s1)
  s1[0x8d] = eax & 0xff;                                      // 0x45091e: mov byte [ecx + 0x8d], al
  eax = var_24;                                               // 0x450924: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450927: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x45092e: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x450931: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450938: push dword [ebp-0x84]; 0x45093e: mov ecx,esi; 0x450940: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450945: test eax,eax; 0x450947: je 0x45096c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450949: push dword [ebp-0x84]; 0x45094f: mov ecx,esi; 0x450951: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450956: push eax; 0x450957..0x45095b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45095e: mov ecx,eax; 0x450960..0x450962: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450968: test eax,eax; 0x45096a: jne 0x450970; 0x45096c: xor eax,eax; 0x45096e: jmp; 0x450970: mov eax,1
  // 0x450975: mov ecx, edi (ecx = s1)
  s1[0xa0] = eax & 0xff;                                      // 0x450977: mov byte [ecx + 0xa0], al
  eax = var_24;                                               // 0x45097d: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450980: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x450987: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x45098b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450992: push dword [ebp-0x84]; 0x450998: mov ecx,esi; 0x45099a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45099f: test eax,eax; 0x4509a1: je 0x4509c6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4509a3: push dword [ebp-0x84]; 0x4509a9: mov ecx,esi; 0x4509ab: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4509b0: push eax; 0x4509b1..0x4509b5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4509b8: mov ecx,eax; 0x4509ba..0x4509bc: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4509c2: test eax,eax; 0x4509c4: jne 0x4509ca; 0x4509c6: xor eax,eax; 0x4509c8: jmp; 0x4509ca: mov eax,1
  // 0x4509cf: mov ecx, edi (ecx = s1)
  s1[0xb3] = eax & 0xff;                                      // 0x4509d1: mov byte [ecx + 0xb3], al
  eax = var_24;                                               // 0x4509d7: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x4509da: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x4509e1: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x4509e4: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4509eb: push dword [ebp-0x84]; 0x4509f1: mov ecx,esi; 0x4509f3: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4509f8: test eax,eax; 0x4509fa: je 0x450a1f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4509fc: push dword [ebp-0x84]; 0x450a02: mov ecx,esi; 0x450a04: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450a09: push eax; 0x450a0a..0x450a0e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450a11: mov ecx,eax; 0x450a13..0x450a15: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450a1b: test eax,eax; 0x450a1d: jne 0x450a23; 0x450a1f: xor eax,eax; 0x450a21: jmp; 0x450a23: mov eax,1
  // 0x450a28: mov ecx, edi (ecx = s1)
  s1[0xc6] = eax & 0xff;                                      // 0x450a2a: mov byte [ecx + 0xc6], al
  eax = var_24;                                               // 0x450a30: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450a33: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x450a3a: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x450a3d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450a44: push dword [ebp-0x84]; 0x450a4a: mov ecx,esi; 0x450a4c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450a51: test eax,eax; 0x450a53: je 0x450a78
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450a55: push dword [ebp-0x84]; 0x450a5b: mov ecx,esi; 0x450a5d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450a62: push eax; 0x450a63..0x450a67: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450a6a: mov ecx,eax; 0x450a6c..0x450a6e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450a74: test eax,eax; 0x450a76: jne 0x450a7c; 0x450a78: xor eax,eax; 0x450a7a: jmp; 0x450a7c: mov eax,1
  // 0x450a81: mov ecx, edi (ecx = s1)
  s1[0xd9] = eax & 0xff;                                      // 0x450a83: mov byte [ecx + 0xd9], al
  eax = var_24;                                               // 0x450a89: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450a8c: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x450a93: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x450a96: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450a9d: push dword [ebp-0x84]; 0x450aa3: mov ecx,esi; 0x450aa5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450aaa: test eax,eax; 0x450aac: je 0x450ad1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450aae: push dword [ebp-0x84]; 0x450ab4: mov ecx,esi; 0x450ab6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450abb: push eax; 0x450abc..0x450ac0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450ac3: mov ecx,eax; 0x450ac5..0x450ac7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450acd: test eax,eax; 0x450acf: jne 0x450ad5; 0x450ad1: xor eax,eax; 0x450ad3: jmp; 0x450ad5: mov eax,1
  // 0x450ada: mov ecx, edi (ecx = s1)
  s1[0xec] = eax & 0xff;                                      // 0x450adc: mov byte [ecx + 0xec], al
  eax = var_24;                                               // 0x450ae2: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450ae5: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x450aec: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x450aef: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450af6: push dword [ebp-0x84]; 0x450afc: mov ecx,esi; 0x450afe: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450b03: test eax,eax; 0x450b05: je 0x450b2a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450b07: push dword [ebp-0x84]; 0x450b0d: mov ecx,esi; 0x450b0f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450b14: push eax; 0x450b15..0x450b19: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450b1c: mov ecx,eax; 0x450b1e..0x450b20: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450b26: test eax,eax; 0x450b28: jne 0x450b2e; 0x450b2a: xor eax,eax; 0x450b2c: jmp; 0x450b2e: mov eax,1
  // 0x450b33: mov ecx, edi (ecx = s1)
  s1[0xff] = eax & 0xff;                                      // 0x450b35: mov byte [ecx + 0xff], al
  eax = var_24;                                               // 0x450b3b: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450b3e: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x450b45: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x450b48: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450b4f: push dword [ebp-0x84]; 0x450b55: mov ecx,esi; 0x450b57: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450b5c: test eax,eax; 0x450b5e: je 0x450b83
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450b60: push dword [ebp-0x84]; 0x450b66: mov ecx,esi; 0x450b68: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450b6d: push eax; 0x450b6e..0x450b72: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450b75: mov ecx,eax; 0x450b77..0x450b79: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450b7f: test eax,eax; 0x450b81: jne 0x450b87; 0x450b83: xor eax,eax; 0x450b85: jmp; 0x450b87: mov eax,1
  // 0x450b8c: mov ecx, edi (ecx = s1)
  s1[0x112] = eax & 0xff;                                     // 0x450b8e: mov byte [ecx + 0x112], al
  eax = var_24;                                               // 0x450b94: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450b97: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x450b9e: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x450ba1: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450ba8: push dword [ebp-0x84]; 0x450bae: mov ecx,esi; 0x450bb0: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450bb5: test eax,eax; 0x450bb7: je 0x450bdc
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450bb9: push dword [ebp-0x84]; 0x450bbf: mov ecx,esi; 0x450bc1: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450bc6: push eax; 0x450bc7..0x450bcb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450bce: mov ecx,eax; 0x450bd0..0x450bd2: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450bd8: test eax,eax; 0x450bda: jne 0x450be0; 0x450bdc: xor eax,eax; 0x450bde: jmp; 0x450be0: mov eax,1
  // 0x450be5: mov ecx, edi (ecx = s1)
  s1[0x125] = eax & 0xff;                                     // 0x450be7: mov byte [ecx + 0x125], al
  eax = var_24;                                               // 0x450bed: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450bf0: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x450bf7: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x450bfa: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450c01: push dword [ebp-0x84]; 0x450c07: mov ecx,esi; 0x450c09: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450c0e: test eax,eax; 0x450c10: je 0x450c35
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450c12: push dword [ebp-0x84]; 0x450c18: mov ecx,esi; 0x450c1a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450c1f: push eax; 0x450c20..0x450c24: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450c27: mov ecx,eax; 0x450c29..0x450c2b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450c31: test eax,eax; 0x450c33: jne 0x450c39; 0x450c35: xor eax,eax; 0x450c37: jmp; 0x450c39: mov eax,1
  // 0x450c3e: mov ecx, edi (ecx = s1)
  s1[0x138] = eax & 0xff;                                     // 0x450c40: mov byte [ecx + 0x138], al
  eax = var_24;                                               // 0x450c46: mov eax, dword [ebp-0x24]
  var_84 = eax;                                               // 0x450c49: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x450c50: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x450c53: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450c5a: push dword [ebp-0x84]; 0x450c60: mov ecx,esi; 0x450c62: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450c67: test eax,eax; 0x450c69: je 0x450c8e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450c6b: push dword [ebp-0x84]; 0x450c71: mov ecx,esi; 0x450c73: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450c78: push eax; 0x450c79..0x450c7d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450c80: mov ecx,eax; 0x450c82..0x450c84: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450c8a: test eax,eax; 0x450c8c: jne 0x450c92; 0x450c8e: xor eax,eax; 0x450c90: jmp; 0x450c92: mov eax,1
  // 0x450c97: mov ecx, edi (ecx = s1)
  s1[0x14b] = eax & 0xff;                                     // 0x450c99: mov byte [ecx + 0x14b], al
  s1[0x15e] = 0;                                              // 0x450c9f: mov byte [ecx + 0x15e], 0x0
  s1[0x9] = 0;                                                // 0x450ca6: mov byte [ecx + 0x9], 0x0
  eax = lo16u(s2);                                            // 0x450caa: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450cae: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x450cb5: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x450cb8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450cbf: push dword [ebp-0x84]; 0x450cc5: mov ecx,esi; 0x450cc7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450ccc: test eax,eax; 0x450cce: je 0x450cf3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450cd0: push dword [ebp-0x84]; 0x450cd6: mov ecx,esi; 0x450cd8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450cdd: push eax; 0x450cde..0x450ce2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450ce5: mov ecx,eax; 0x450ce7..0x450ce9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450cef: test eax,eax; 0x450cf1: jne 0x450cf7; 0x450cf3: xor eax,eax; 0x450cf5: jmp; 0x450cf7: mov eax,1
  // 0x450cfc: mov ecx, edi (ecx = s1)
  s1[0x1c] = eax & 0xff;                                      // 0x450cfe: mov byte [ecx + 0x1c], al
  eax = lo16u(s2);                                            // 0x450d01: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450d05: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x450d0c: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x450d0f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450d16: push dword [ebp-0x84]; 0x450d1c: mov ecx,esi; 0x450d1e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450d23: test eax,eax; 0x450d25: je 0x450d4a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450d27: push dword [ebp-0x84]; 0x450d2d: mov ecx,esi; 0x450d2f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450d34: push eax; 0x450d35..0x450d39: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450d3c: mov ecx,eax; 0x450d3e..0x450d40: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450d46: test eax,eax; 0x450d48: jne 0x450d4e; 0x450d4a: xor eax,eax; 0x450d4c: jmp; 0x450d4e: mov eax,1
  // 0x450d53: mov ecx, edi (ecx = s1)
  s1[0x2f] = eax & 0xff;                                      // 0x450d55: mov byte [ecx + 0x2f], al
  eax = lo16u(s2);                                            // 0x450d58: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450d5c: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x450d63: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x450d66: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450d6d: push dword [ebp-0x84]; 0x450d73: mov ecx,esi; 0x450d75: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450d7a: test eax,eax; 0x450d7c: je 0x450da1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450d7e: push dword [ebp-0x84]; 0x450d84: mov ecx,esi; 0x450d86: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450d8b: push eax; 0x450d8c..0x450d90: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450d93: mov ecx,eax; 0x450d95..0x450d97: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450d9d: test eax,eax; 0x450d9f: jne 0x450da5; 0x450da1: xor eax,eax; 0x450da3: jmp; 0x450da5: mov eax,1
  // 0x450daa: mov ecx, edi (ecx = s1)
  s1[0x42] = eax & 0xff;                                      // 0x450dac: mov byte [ecx + 0x42], al
  eax = lo16u(s2);                                            // 0x450daf: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450db3: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x450dba: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x450dbd: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450dc4: push dword [ebp-0x84]; 0x450dca: mov ecx,esi; 0x450dcc: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450dd1: test eax,eax; 0x450dd3: je 0x450df8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450dd5: push dword [ebp-0x84]; 0x450ddb: mov ecx,esi; 0x450ddd: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450de2: push eax; 0x450de3..0x450de7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450dea: mov ecx,eax; 0x450dec..0x450dee: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450df4: test eax,eax; 0x450df6: jne 0x450dfc; 0x450df8: xor eax,eax; 0x450dfa: jmp; 0x450dfc: mov eax,1
  // 0x450e01: mov ecx, edi (ecx = s1)
  s1[0x55] = eax & 0xff;                                      // 0x450e03: mov byte [ecx + 0x55], al
  eax = lo16u(s2);                                            // 0x450e06: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450e0a: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x450e11: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450e18: push dword [ebp-0x84]; 0x450e1e: mov ecx,esi; 0x450e20: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450e25: test eax,eax; 0x450e27: je 0x450e4c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450e29: push dword [ebp-0x84]; 0x450e2f: mov ecx,esi; 0x450e31: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450e36: push eax; 0x450e37..0x450e3b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450e3e: mov ecx,eax; 0x450e40..0x450e42: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450e48: test eax,eax; 0x450e4a: jne 0x450e50; 0x450e4c: xor eax,eax; 0x450e4e: jmp; 0x450e50: mov eax,1
  // 0x450e55: mov ecx, edi (ecx = s1)
  s1[0x68] = eax & 0xff;                                      // 0x450e57: mov byte [ecx + 0x68], al
  eax = lo16u(s2);                                            // 0x450e5a: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450e5e: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x450e65: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x450e68: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450e6f: push dword [ebp-0x84]; 0x450e75: mov ecx,esi; 0x450e77: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450e7c: test eax,eax; 0x450e7e: je 0x450ea3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450e80: push dword [ebp-0x84]; 0x450e86: mov ecx,esi; 0x450e88: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450e8d: push eax; 0x450e8e..0x450e92: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450e95: mov ecx,eax; 0x450e97..0x450e99: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450e9f: test eax,eax; 0x450ea1: jne 0x450ea7; 0x450ea3: xor eax,eax; 0x450ea5: jmp; 0x450ea7: mov eax,1
  // 0x450eac: mov ecx, edi (ecx = s1)
  s1[0x7b] = eax & 0xff;                                      // 0x450eae: mov byte [ecx + 0x7b], al
  eax = lo16u(s2);                                            // 0x450eb1: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450eb5: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x450ebc: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x450ebf: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450ec6: push dword [ebp-0x84]; 0x450ecc: mov ecx,esi; 0x450ece: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450ed3: test eax,eax; 0x450ed5: je 0x450efa
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450ed7: push dword [ebp-0x84]; 0x450edd: mov ecx,esi; 0x450edf: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450ee4: push eax; 0x450ee5..0x450ee9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450eec: mov ecx,eax; 0x450eee..0x450ef0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450ef6: test eax,eax; 0x450ef8: jne 0x450efe; 0x450efa: xor eax,eax; 0x450efc: jmp; 0x450efe: mov eax,1
  // 0x450f03: mov ecx, edi (ecx = s1)
  s1[0x8e] = eax & 0xff;                                      // 0x450f05: mov byte [ecx + 0x8e], al
  eax = lo16u(s2);                                            // 0x450f0b: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450f0f: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x450f16: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x450f19: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450f20: push dword [ebp-0x84]; 0x450f26: mov ecx,esi; 0x450f28: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450f2d: test eax,eax; 0x450f2f: je 0x450f54
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450f31: push dword [ebp-0x84]; 0x450f37: mov ecx,esi; 0x450f39: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450f3e: push eax; 0x450f3f..0x450f43: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450f46: mov ecx,eax; 0x450f48..0x450f4a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450f50: test eax,eax; 0x450f52: jne 0x450f58; 0x450f54: xor eax,eax; 0x450f56: jmp; 0x450f58: mov eax,1
  // 0x450f5d: mov ecx, edi (ecx = s1)
  s1[0xa1] = eax & 0xff;                                      // 0x450f5f: mov byte [ecx + 0xa1], al
  eax = lo16u(s2);                                            // 0x450f65: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450f69: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x450f70: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x450f74: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450f7b: push dword [ebp-0x84]; 0x450f81: mov ecx,esi; 0x450f83: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450f88: test eax,eax; 0x450f8a: je 0x450faf
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450f8c: push dword [ebp-0x84]; 0x450f92: mov ecx,esi; 0x450f94: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450f99: push eax; 0x450f9a..0x450f9e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450fa1: mov ecx,eax; 0x450fa3..0x450fa5: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x450fab: test eax,eax; 0x450fad: jne 0x450fb3; 0x450faf: xor eax,eax; 0x450fb1: jmp; 0x450fb3: mov eax,1
  // 0x450fb8: mov ecx, edi (ecx = s1)
  s1[0xb4] = eax & 0xff;                                      // 0x450fba: mov byte [ecx + 0xb4], al
  eax = lo16u(s2);                                            // 0x450fc0: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x450fc4: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x450fcb: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x450fce: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x450fd5: push dword [ebp-0x84]; 0x450fdb: mov ecx,esi; 0x450fdd: call 0x43bfb0
  if (eax !== 0) {                                            // 0x450fe2: test eax,eax; 0x450fe4: je 0x451009
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x450fe6: push dword [ebp-0x84]; 0x450fec: mov ecx,esi; 0x450fee: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x450ff3: push eax; 0x450ff4..0x450ff8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x450ffb: mov ecx,eax; 0x450ffd..0x450fff: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451005: test eax,eax; 0x451007: jne 0x45100d; 0x451009: xor eax,eax; 0x45100b: jmp; 0x45100d: mov eax,1
  // 0x451012: mov ecx, edi (ecx = s1)
  s1[0xc7] = eax & 0xff;                                      // 0x451014: mov byte [ecx + 0xc7], al
  eax = lo16u(s2);                                            // 0x45101a: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x45101e: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x451025: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x451028: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45102f: push dword [ebp-0x84]; 0x451035: mov ecx,esi; 0x451037: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45103c: test eax,eax; 0x45103e: je 0x451063
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451040: push dword [ebp-0x84]; 0x451046: mov ecx,esi; 0x451048: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45104d: push eax; 0x45104e..0x451052: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451055: mov ecx,eax; 0x451057..0x451059: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45105f: test eax,eax; 0x451061: jne 0x451067; 0x451063: xor eax,eax; 0x451065: jmp; 0x451067: mov eax,1
  // 0x45106c: mov ecx, edi (ecx = s1)
  s1[0xda] = eax & 0xff;                                      // 0x45106e: mov byte [ecx + 0xda], al
  eax = lo16u(s2);                                            // 0x451074: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x451078: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x45107f: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x451082: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451089: push dword [ebp-0x84]; 0x45108f: mov ecx,esi; 0x451091: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451096: test eax,eax; 0x451098: je 0x4510bd
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45109a: push dword [ebp-0x84]; 0x4510a0: mov ecx,esi; 0x4510a2: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4510a7: push eax; 0x4510a8..0x4510ac: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4510af: mov ecx,eax; 0x4510b1..0x4510b3: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4510b9: test eax,eax; 0x4510bb: jne 0x4510c1; 0x4510bd: xor eax,eax; 0x4510bf: jmp; 0x4510c1: mov eax,1
  // 0x4510c6: mov ecx, edi (ecx = s1)
  s1[0xed] = eax & 0xff;                                      // 0x4510c8: mov byte [ecx + 0xed], al
  eax = lo16u(s2);                                            // 0x4510ce: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x4510d2: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x4510d9: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x4510dc: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4510e3: push dword [ebp-0x84]; 0x4510e9: mov ecx,esi; 0x4510eb: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4510f0: test eax,eax; 0x4510f2: je 0x451117
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4510f4: push dword [ebp-0x84]; 0x4510fa: mov ecx,esi; 0x4510fc: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451101: push eax; 0x451102..0x451106: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451109: mov ecx,eax; 0x45110b..0x45110d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451113: test eax,eax; 0x451115: jne 0x45111b; 0x451117: xor eax,eax; 0x451119: jmp; 0x45111b: mov eax,1
  // 0x451120: mov ecx, edi (ecx = s1)
  s1[0x100] = eax & 0xff;                                     // 0x451122: mov byte [ecx + 0x100], al
  eax = lo16u(s2);                                            // 0x451128: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x45112c: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x451133: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x451136: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45113d: push dword [ebp-0x84]; 0x451143: mov ecx,esi; 0x451145: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45114a: test eax,eax; 0x45114c: je 0x451171
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45114e: push dword [ebp-0x84]; 0x451154: mov ecx,esi; 0x451156: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45115b: push eax; 0x45115c..0x451160: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451163: mov ecx,eax; 0x451165..0x451167: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45116d: test eax,eax; 0x45116f: jne 0x451175; 0x451171: xor eax,eax; 0x451173: jmp; 0x451175: mov eax,1
  // 0x45117a: mov ecx, edi (ecx = s1)
  s1[0x113] = eax & 0xff;                                     // 0x45117c: mov byte [ecx + 0x113], al
  eax = lo16u(s2);                                            // 0x451182: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x451186: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x45118d: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x451190: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451197: push dword [ebp-0x84]; 0x45119d: mov ecx,esi; 0x45119f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4511a4: test eax,eax; 0x4511a6: je 0x4511cb
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4511a8: push dword [ebp-0x84]; 0x4511ae: mov ecx,esi; 0x4511b0: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4511b5: push eax; 0x4511b6..0x4511ba: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4511bd: mov ecx,eax; 0x4511bf..0x4511c1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4511c7: test eax,eax; 0x4511c9: jne 0x4511cf; 0x4511cb: xor eax,eax; 0x4511cd: jmp; 0x4511cf: mov eax,1
  // 0x4511d4: mov ecx, edi (ecx = s1)
  s1[0x126] = eax & 0xff;                                     // 0x4511d6: mov byte [ecx + 0x126], al
  eax = lo16u(s2);                                            // 0x4511dc: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x4511e0: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x4511e7: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x4511ea: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4511f1: push dword [ebp-0x84]; 0x4511f7: mov ecx,esi; 0x4511f9: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4511fe: test eax,eax; 0x451200: je 0x451225
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451202: push dword [ebp-0x84]; 0x451208: mov ecx,esi; 0x45120a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45120f: push eax; 0x451210..0x451214: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451217: mov ecx,eax; 0x451219..0x45121b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451221: test eax,eax; 0x451223: jne 0x451229; 0x451225: xor eax,eax; 0x451227: jmp; 0x451229: mov eax,1
  // 0x45122e: mov ecx, edi (ecx = s1)
  s1[0x139] = eax & 0xff;                                     // 0x451230: mov byte [ecx + 0x139], al
  eax = lo16u(s2);                                            // 0x451236: mov ax, word [ebp+0x10]
  var_84 = eax;                                               // 0x45123a: mov word [ebp-0x84], ax
  edx = var_30;                                               // 0x451241: mov edx, dword [ebp-0x30]
  var_82 = edx;                                               // 0x451244: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45124b: push dword [ebp-0x84]; 0x451251: mov ecx,esi; 0x451253: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451258: test eax,eax; 0x45125a: je 0x45127f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45125c: push dword [ebp-0x84]; 0x451262: mov ecx,esi; 0x451264: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451269: push eax; 0x45126a..0x45126e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451271: mov ecx,eax; 0x451273..0x451275: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45127b: test eax,eax; 0x45127d: jne 0x451283; 0x45127f: xor eax,eax; 0x451281: jmp; 0x451283: mov eax,1
  // 0x451288: mov ecx, edi (ecx = s1)
  s1[0x14c] = eax & 0xff;                                     // 0x45128a: mov byte [ecx + 0x14c], al
  s1[0x15f] = 0;                                              // 0x451290: mov byte [ecx + 0x15f], 0x0
  s1[0xa] = 0;                                                // 0x451297: mov byte [ecx + 0xa], 0x0
  eax = (lo16u(s2) + 1) & 0xffff;                             // 0x45129b: mov ax, word [ebp+0x10]; 0x45129f: inc ax
  var_84 = eax;                                               // 0x4512a1: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x4512a8: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x4512ab: mov word [ebp-0x82], dx
  var_20 = eax;                                               // 0x4512ba: mov dword [ebp-0x20], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4512b2: push dword [ebp-0x84]; 0x4512b8: mov ecx,esi; 0x4512bd: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4512c2: test eax,eax; 0x4512c4: je 0x4512e9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4512c6: push dword [ebp-0x84]; 0x4512cc: mov ecx,esi; 0x4512ce: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4512d3: push eax; 0x4512d4..0x4512d8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4512db: mov ecx,eax; 0x4512dd..0x4512df: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4512e5: test eax,eax; 0x4512e7: jne 0x4512ed; 0x4512e9: xor eax,eax; 0x4512eb: jmp; 0x4512ed: mov eax,1
  // 0x4512f2: mov ecx, edi (ecx = s1)
  s1[0x1d] = eax & 0xff;                                      // 0x4512f4: mov byte [ecx + 0x1d], al
  eax = var_20;                                               // 0x4512f7: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4512fa: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x451301: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x451304: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45130b: push dword [ebp-0x84]; 0x451311: mov ecx,esi; 0x451313: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451318: test eax,eax; 0x45131a: je 0x45133f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45131c: push dword [ebp-0x84]; 0x451322: mov ecx,esi; 0x451324: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451329: push eax; 0x45132a..0x45132e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451331: mov ecx,eax; 0x451333..0x451335: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45133b: test eax,eax; 0x45133d: jne 0x451343; 0x45133f: xor eax,eax; 0x451341: jmp; 0x451343: mov eax,1
  // 0x451348: mov ecx, edi (ecx = s1)
  s1[0x30] = eax & 0xff;                                      // 0x45134a: mov byte [ecx + 0x30], al
  eax = var_20;                                               // 0x45134d: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x451350: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x451357: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x45135a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451361: push dword [ebp-0x84]; 0x451367: mov ecx,esi; 0x451369: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45136e: test eax,eax; 0x451370: je 0x451395
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451372: push dword [ebp-0x84]; 0x451378: mov ecx,esi; 0x45137a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45137f: push eax; 0x451380..0x451384: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451387: mov ecx,eax; 0x451389..0x45138b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451391: test eax,eax; 0x451393: jne 0x451399; 0x451395: xor eax,eax; 0x451397: jmp; 0x451399: mov eax,1
  // 0x45139e: mov ecx, edi (ecx = s1)
  s1[0x43] = eax & 0xff;                                      // 0x4513a0: mov byte [ecx + 0x43], al
  eax = var_20;                                               // 0x4513a3: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4513a6: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x4513ad: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x4513b0: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4513b7: push dword [ebp-0x84]; 0x4513bd: mov ecx,esi; 0x4513bf: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4513c4: test eax,eax; 0x4513c6: je 0x4513eb
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4513c8: push dword [ebp-0x84]; 0x4513ce: mov ecx,esi; 0x4513d0: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4513d5: push eax; 0x4513d6..0x4513da: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4513dd: mov ecx,eax; 0x4513df..0x4513e1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4513e7: test eax,eax; 0x4513e9: jne 0x4513ef; 0x4513eb: xor eax,eax; 0x4513ed: jmp; 0x4513ef: mov eax,1
  // 0x4513f4: mov ecx, edi (ecx = s1)
  s1[0x56] = eax & 0xff;                                      // 0x4513f6: mov byte [ecx + 0x56], al
  eax = var_20;                                               // 0x4513f9: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4513fc: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x451403: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45140a: push dword [ebp-0x84]; 0x451410: mov ecx,esi; 0x451412: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451417: test eax,eax; 0x451419: je 0x45143e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45141b: push dword [ebp-0x84]; 0x451421: mov ecx,esi; 0x451423: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451428: push eax; 0x451429..0x45142d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451430: mov ecx,eax; 0x451432..0x451434: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45143a: test eax,eax; 0x45143c: jne 0x451442; 0x45143e: xor eax,eax; 0x451440: jmp; 0x451442: mov eax,1
  // 0x451447: mov ecx, edi (ecx = s1)
  s1[0x69] = eax & 0xff;                                      // 0x451449: mov byte [ecx + 0x69], al
  eax = var_20;                                               // 0x45144c: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x45144f: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x451456: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x451459: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451460: push dword [ebp-0x84]; 0x451466: mov ecx,esi; 0x451468: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45146d: test eax,eax; 0x45146f: je 0x451494
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451471: push dword [ebp-0x84]; 0x451477: mov ecx,esi; 0x451479: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45147e: push eax; 0x45147f..0x451483: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451486: mov ecx,eax; 0x451488..0x45148a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451490: test eax,eax; 0x451492: jne 0x451498; 0x451494: xor eax,eax; 0x451496: jmp; 0x451498: mov eax,1
  // 0x45149d: mov ecx, edi (ecx = s1)
  s1[0x7c] = eax & 0xff;                                      // 0x45149f: mov byte [ecx + 0x7c], al
  eax = var_20;                                               // 0x4514a2: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4514a5: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x4514ac: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x4514af: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4514b6: push dword [ebp-0x84]; 0x4514bc: mov ecx,esi; 0x4514be: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4514c3: test eax,eax; 0x4514c5: je 0x4514ea
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4514c7: push dword [ebp-0x84]; 0x4514cd: mov ecx,esi; 0x4514cf: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4514d4: push eax; 0x4514d5..0x4514d9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4514dc: mov ecx,eax; 0x4514de..0x4514e0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4514e6: test eax,eax; 0x4514e8: jne 0x4514ee; 0x4514ea: xor eax,eax; 0x4514ec: jmp; 0x4514ee: mov eax,1
  // 0x4514f3: mov ecx, edi (ecx = s1)
  s1[0x8f] = eax & 0xff;                                      // 0x4514f5: mov byte [ecx + 0x8f], al
  eax = var_20;                                               // 0x4514fb: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4514fe: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x451505: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x451508: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45150f: push dword [ebp-0x84]; 0x451515: mov ecx,esi; 0x451517: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45151c: test eax,eax; 0x45151e: je 0x451543
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451520: push dword [ebp-0x84]; 0x451526: mov ecx,esi; 0x451528: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45152d: push eax; 0x45152e..0x451532: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451535: mov ecx,eax; 0x451537..0x451539: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45153f: test eax,eax; 0x451541: jne 0x451547; 0x451543: xor eax,eax; 0x451545: jmp; 0x451547: mov eax,1
  // 0x45154c: mov ecx, edi (ecx = s1)
  s1[0xa2] = eax & 0xff;                                      // 0x45154e: mov byte [ecx + 0xa2], al
  eax = var_20;                                               // 0x451554: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x451557: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x45155e: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x451562: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451569: push dword [ebp-0x84]; 0x45156f: mov ecx,esi; 0x451571: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451576: test eax,eax; 0x451578: je 0x45159d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45157a: push dword [ebp-0x84]; 0x451580: mov ecx,esi; 0x451582: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451587: push eax; 0x451588..0x45158c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45158f: mov ecx,eax; 0x451591..0x451593: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451599: test eax,eax; 0x45159b: jne 0x4515a1; 0x45159d: xor eax,eax; 0x45159f: jmp; 0x4515a1: mov eax,1
  // 0x4515a6: mov ecx, edi (ecx = s1)
  s1[0xb5] = eax & 0xff;                                      // 0x4515a8: mov byte [ecx + 0xb5], al
  eax = var_20;                                               // 0x4515ae: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4515b1: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x4515b8: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x4515bb: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4515c2: push dword [ebp-0x84]; 0x4515c8: mov ecx,esi; 0x4515ca: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4515cf: test eax,eax; 0x4515d1: je 0x4515f6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4515d3: push dword [ebp-0x84]; 0x4515d9: mov ecx,esi; 0x4515db: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4515e0: push eax; 0x4515e1..0x4515e5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4515e8: mov ecx,eax; 0x4515ea..0x4515ec: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4515f2: test eax,eax; 0x4515f4: jne 0x4515fa; 0x4515f6: xor eax,eax; 0x4515f8: jmp; 0x4515fa: mov eax,1
  // 0x4515ff: mov ecx, edi (ecx = s1)
  s1[0xc8] = eax & 0xff;                                      // 0x451601: mov byte [ecx + 0xc8], al
  eax = var_20;                                               // 0x451607: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x45160a: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x451611: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x451614: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45161b: push dword [ebp-0x84]; 0x451621: mov ecx,esi; 0x451623: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451628: test eax,eax; 0x45162a: je 0x45164f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45162c: push dword [ebp-0x84]; 0x451632: mov ecx,esi; 0x451634: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451639: push eax; 0x45163a..0x45163e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451641: mov ecx,eax; 0x451643..0x451645: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45164b: test eax,eax; 0x45164d: jne 0x451653; 0x45164f: xor eax,eax; 0x451651: jmp; 0x451653: mov eax,1
  // 0x451658: mov ecx, edi (ecx = s1)
  s1[0xdb] = eax & 0xff;                                      // 0x45165a: mov byte [ecx + 0xdb], al
  eax = var_20;                                               // 0x451660: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x451663: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x45166a: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x45166d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451674: push dword [ebp-0x84]; 0x45167a: mov ecx,esi; 0x45167c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451681: test eax,eax; 0x451683: je 0x4516a8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451685: push dword [ebp-0x84]; 0x45168b: mov ecx,esi; 0x45168d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451692: push eax; 0x451693..0x451697: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45169a: mov ecx,eax; 0x45169c..0x45169e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4516a4: test eax,eax; 0x4516a6: jne 0x4516ac; 0x4516a8: xor eax,eax; 0x4516aa: jmp; 0x4516ac: mov eax,1
  // 0x4516b1: mov ecx, edi (ecx = s1)
  s1[0xee] = eax & 0xff;                                      // 0x4516b3: mov byte [ecx + 0xee], al
  eax = var_20;                                               // 0x4516b9: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4516bc: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x4516c3: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x4516c6: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4516cd: push dword [ebp-0x84]; 0x4516d3: mov ecx,esi; 0x4516d5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4516da: test eax,eax; 0x4516dc: je 0x451701
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4516de: push dword [ebp-0x84]; 0x4516e4: mov ecx,esi; 0x4516e6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4516eb: push eax; 0x4516ec..0x4516f0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4516f3: mov ecx,eax; 0x4516f5..0x4516f7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4516fd: test eax,eax; 0x4516ff: jne 0x451705; 0x451701: xor eax,eax; 0x451703: jmp; 0x451705: mov eax,1
  // 0x45170a: mov ecx, edi (ecx = s1)
  s1[0x101] = eax & 0xff;                                     // 0x45170c: mov byte [ecx + 0x101], al
  eax = var_20;                                               // 0x451712: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x451715: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x45171c: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x45171f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451726: push dword [ebp-0x84]; 0x45172c: mov ecx,esi; 0x45172e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451733: test eax,eax; 0x451735: je 0x45175a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451737: push dword [ebp-0x84]; 0x45173d: mov ecx,esi; 0x45173f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451744: push eax; 0x451745..0x451749: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45174c: mov ecx,eax; 0x45174e..0x451750: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451756: test eax,eax; 0x451758: jne 0x45175e; 0x45175a: xor eax,eax; 0x45175c: jmp; 0x45175e: mov eax,1
  // 0x451763: mov ecx, edi (ecx = s1)
  s1[0x114] = eax & 0xff;                                     // 0x451765: mov byte [ecx + 0x114], al
  eax = var_20;                                               // 0x45176b: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x45176e: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x451775: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x451778: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45177f: push dword [ebp-0x84]; 0x451785: mov ecx,esi; 0x451787: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45178c: test eax,eax; 0x45178e: je 0x4517b3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451790: push dword [ebp-0x84]; 0x451796: mov ecx,esi; 0x451798: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45179d: push eax; 0x45179e..0x4517a2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4517a5: mov ecx,eax; 0x4517a7..0x4517a9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4517af: test eax,eax; 0x4517b1: jne 0x4517b7; 0x4517b3: xor eax,eax; 0x4517b5: jmp; 0x4517b7: mov eax,1
  // 0x4517bc: mov ecx, edi (ecx = s1)
  s1[0x127] = eax & 0xff;                                     // 0x4517be: mov byte [ecx + 0x127], al
  eax = var_20;                                               // 0x4517c4: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x4517c7: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x4517ce: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x4517d1: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4517d8: push dword [ebp-0x84]; 0x4517de: mov ecx,esi; 0x4517e0: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4517e5: test eax,eax; 0x4517e7: je 0x45180c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4517e9: push dword [ebp-0x84]; 0x4517ef: mov ecx,esi; 0x4517f1: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4517f6: push eax; 0x4517f7..0x4517fb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4517fe: mov ecx,eax; 0x451800..0x451802: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451808: test eax,eax; 0x45180a: jne 0x451810; 0x45180c: xor eax,eax; 0x45180e: jmp; 0x451810: mov eax,1
  // 0x451815: mov ecx, edi (ecx = s1)
  s1[0x13a] = eax & 0xff;                                     // 0x451817: mov byte [ecx + 0x13a], al
  eax = var_20;                                               // 0x45181d: mov eax, dword [ebp-0x20]
  var_84 = eax;                                               // 0x451820: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x451827: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x45182a: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451831: push dword [ebp-0x84]; 0x451837: mov ecx,esi; 0x451839: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45183e: test eax,eax; 0x451840: je 0x451865
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451842: push dword [ebp-0x84]; 0x451848: mov ecx,esi; 0x45184a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45184f: push eax; 0x451850..0x451854: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451857: mov ecx,eax; 0x451859..0x45185b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451861: test eax,eax; 0x451863: jne 0x451869; 0x451865: xor eax,eax; 0x451867: jmp; 0x451869: mov eax,1
  // 0x45186e: mov ecx, edi (ecx = s1)
  s1[0x14d] = eax & 0xff;                                     // 0x451870: mov byte [ecx + 0x14d], al
  s1[0x160] = 0;                                              // 0x451876: mov byte [ecx + 0x160], 0x0
  s1[0xb] = 0;                                                // 0x45187d: mov byte [ecx + 0xb], 0x0
  eax = (lo16u(s2) + 0x2) & 0xffff;                           // 0x451881: mov ax, word [ebp+0x10]; 0x451885: add ax, 0x2
  var_84 = eax;                                               // 0x451889: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x451890: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x451893: mov word [ebp-0x82], dx
  var_1c = eax;                                               // 0x4518a2: mov dword [ebp-0x1c], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45189a: push dword [ebp-0x84]; 0x4518a0: mov ecx,esi; 0x4518a5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4518aa: test eax,eax; 0x4518ac: je 0x4518d1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4518ae: push dword [ebp-0x84]; 0x4518b4: mov ecx,esi; 0x4518b6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4518bb: push eax; 0x4518bc..0x4518c0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4518c3: mov ecx,eax; 0x4518c5..0x4518c7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4518cd: test eax,eax; 0x4518cf: jne 0x4518d5; 0x4518d1: xor eax,eax; 0x4518d3: jmp; 0x4518d5: mov eax,1
  // 0x4518da: mov ecx, edi (ecx = s1)
  s1[0x1e] = eax & 0xff;                                      // 0x4518dc: mov byte [ecx + 0x1e], al
  eax = var_1c;                                               // 0x4518df: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x4518e2: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x4518e9: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x4518ec: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4518f3: push dword [ebp-0x84]; 0x4518f9: mov ecx,esi; 0x4518fb: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451900: test eax,eax; 0x451902: je 0x451927
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451904: push dword [ebp-0x84]; 0x45190a: mov ecx,esi; 0x45190c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451911: push eax; 0x451912..0x451916: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451919: mov ecx,eax; 0x45191b..0x45191d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451923: test eax,eax; 0x451925: jne 0x45192b; 0x451927: xor eax,eax; 0x451929: jmp; 0x45192b: mov eax,1
  // 0x451930: mov ecx, edi (ecx = s1)
  s1[0x31] = eax & 0xff;                                      // 0x451932: mov byte [ecx + 0x31], al
  eax = var_1c;                                               // 0x451935: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451938: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x45193f: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x451942: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451949: push dword [ebp-0x84]; 0x45194f: mov ecx,esi; 0x451951: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451956: test eax,eax; 0x451958: je 0x45197d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45195a: push dword [ebp-0x84]; 0x451960: mov ecx,esi; 0x451962: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451967: push eax; 0x451968..0x45196c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45196f: mov ecx,eax; 0x451971..0x451973: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451979: test eax,eax; 0x45197b: jne 0x451981; 0x45197d: xor eax,eax; 0x45197f: jmp; 0x451981: mov eax,1
  // 0x451986: mov ecx, edi (ecx = s1)
  s1[0x44] = eax & 0xff;                                      // 0x451988: mov byte [ecx + 0x44], al
  eax = var_1c;                                               // 0x45198b: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x45198e: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x451995: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x451998: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45199f: push dword [ebp-0x84]; 0x4519a5: mov ecx,esi; 0x4519a7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4519ac: test eax,eax; 0x4519ae: je 0x4519d3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4519b0: push dword [ebp-0x84]; 0x4519b6: mov ecx,esi; 0x4519b8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4519bd: push eax; 0x4519be..0x4519c2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4519c5: mov ecx,eax; 0x4519c7..0x4519c9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4519cf: test eax,eax; 0x4519d1: jne 0x4519d7; 0x4519d3: xor eax,eax; 0x4519d5: jmp; 0x4519d7: mov eax,1
  // 0x4519dc: mov ecx, edi (ecx = s1)
  s1[0x57] = eax & 0xff;                                      // 0x4519de: mov byte [ecx + 0x57], al
  eax = var_1c;                                               // 0x4519e1: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x4519e4: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x4519eb: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4519f2: push dword [ebp-0x84]; 0x4519f8: mov ecx,esi; 0x4519fa: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4519ff: test eax,eax; 0x451a01: je 0x451a26
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451a03: push dword [ebp-0x84]; 0x451a09: mov ecx,esi; 0x451a0b: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451a10: push eax; 0x451a11..0x451a15: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451a18: mov ecx,eax; 0x451a1a..0x451a1c: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451a22: test eax,eax; 0x451a24: jne 0x451a2a; 0x451a26: xor eax,eax; 0x451a28: jmp; 0x451a2a: mov eax,1
  // 0x451a2f: mov ecx, edi (ecx = s1)
  s1[0x6a] = eax & 0xff;                                      // 0x451a31: mov byte [ecx + 0x6a], al
  eax = var_1c;                                               // 0x451a34: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451a37: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x451a3e: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x451a41: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451a48: push dword [ebp-0x84]; 0x451a4e: mov ecx,esi; 0x451a50: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451a55: test eax,eax; 0x451a57: je 0x451a7c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451a59: push dword [ebp-0x84]; 0x451a5f: mov ecx,esi; 0x451a61: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451a66: push eax; 0x451a67..0x451a6b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451a6e: mov ecx,eax; 0x451a70..0x451a72: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451a78: test eax,eax; 0x451a7a: jne 0x451a80; 0x451a7c: xor eax,eax; 0x451a7e: jmp; 0x451a80: mov eax,1
  // 0x451a85: mov ecx, edi (ecx = s1)
  s1[0x7d] = eax & 0xff;                                      // 0x451a87: mov byte [ecx + 0x7d], al
  eax = var_1c;                                               // 0x451a8a: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451a8d: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x451a94: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x451a97: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451a9e: push dword [ebp-0x84]; 0x451aa4: mov ecx,esi; 0x451aa6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451aab: test eax,eax; 0x451aad: je 0x451ad2
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451aaf: push dword [ebp-0x84]; 0x451ab5: mov ecx,esi; 0x451ab7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451abc: push eax; 0x451abd..0x451ac1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451ac4: mov ecx,eax; 0x451ac6..0x451ac8: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451ace: test eax,eax; 0x451ad0: jne 0x451ad6; 0x451ad2: xor eax,eax; 0x451ad4: jmp; 0x451ad6: mov eax,1
  // 0x451adb: mov ecx, edi (ecx = s1)
  s1[0x90] = eax & 0xff;                                      // 0x451add: mov byte [ecx + 0x90], al
  eax = var_1c;                                               // 0x451ae3: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451ae6: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x451aed: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x451af0: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451af7: push dword [ebp-0x84]; 0x451afd: mov ecx,esi; 0x451aff: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451b04: test eax,eax; 0x451b06: je 0x451b2b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451b08: push dword [ebp-0x84]; 0x451b0e: mov ecx,esi; 0x451b10: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451b15: push eax; 0x451b16..0x451b1a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451b1d: mov ecx,eax; 0x451b1f..0x451b21: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451b27: test eax,eax; 0x451b29: jne 0x451b2f; 0x451b2b: xor eax,eax; 0x451b2d: jmp; 0x451b2f: mov eax,1
  // 0x451b34: mov ecx, edi (ecx = s1)
  s1[0xa3] = eax & 0xff;                                      // 0x451b36: mov byte [ecx + 0xa3], al
  eax = var_1c;                                               // 0x451b3c: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451b3f: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x451b46: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x451b4a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451b51: push dword [ebp-0x84]; 0x451b57: mov ecx,esi; 0x451b59: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451b5e: test eax,eax; 0x451b60: je 0x451b85
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451b62: push dword [ebp-0x84]; 0x451b68: mov ecx,esi; 0x451b6a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451b6f: push eax; 0x451b70..0x451b74: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451b77: mov ecx,eax; 0x451b79..0x451b7b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451b81: test eax,eax; 0x451b83: jne 0x451b89; 0x451b85: xor eax,eax; 0x451b87: jmp; 0x451b89: mov eax,1
  // 0x451b8e: mov ecx, edi (ecx = s1)
  s1[0xb6] = eax & 0xff;                                      // 0x451b90: mov byte [ecx + 0xb6], al
  eax = var_1c;                                               // 0x451b96: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451b99: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x451ba0: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x451ba3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451baa: push dword [ebp-0x84]; 0x451bb0: mov ecx,esi; 0x451bb2: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451bb7: test eax,eax; 0x451bb9: je 0x451bde
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451bbb: push dword [ebp-0x84]; 0x451bc1: mov ecx,esi; 0x451bc3: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451bc8: push eax; 0x451bc9..0x451bcd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451bd0: mov ecx,eax; 0x451bd2..0x451bd4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451bda: test eax,eax; 0x451bdc: jne 0x451be2; 0x451bde: xor eax,eax; 0x451be0: jmp; 0x451be2: mov eax,1
  // 0x451be7: mov ecx, edi (ecx = s1)
  s1[0xc9] = eax & 0xff;                                      // 0x451be9: mov byte [ecx + 0xc9], al
  eax = var_1c;                                               // 0x451bef: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451bf2: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x451bf9: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x451bfc: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451c03: push dword [ebp-0x84]; 0x451c09: mov ecx,esi; 0x451c0b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451c10: test eax,eax; 0x451c12: je 0x451c37
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451c14: push dword [ebp-0x84]; 0x451c1a: mov ecx,esi; 0x451c1c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451c21: push eax; 0x451c22..0x451c26: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451c29: mov ecx,eax; 0x451c2b..0x451c2d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451c33: test eax,eax; 0x451c35: jne 0x451c3b; 0x451c37: xor eax,eax; 0x451c39: jmp; 0x451c3b: mov eax,1
  // 0x451c40: mov ecx, edi (ecx = s1)
  s1[0xdc] = eax & 0xff;                                      // 0x451c42: mov byte [ecx + 0xdc], al
  eax = var_1c;                                               // 0x451c48: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451c4b: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x451c52: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x451c55: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451c5c: push dword [ebp-0x84]; 0x451c62: mov ecx,esi; 0x451c64: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451c69: test eax,eax; 0x451c6b: je 0x451c90
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451c6d: push dword [ebp-0x84]; 0x451c73: mov ecx,esi; 0x451c75: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451c7a: push eax; 0x451c7b..0x451c7f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451c82: mov ecx,eax; 0x451c84..0x451c86: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451c8c: test eax,eax; 0x451c8e: jne 0x451c94; 0x451c90: xor eax,eax; 0x451c92: jmp; 0x451c94: mov eax,1
  // 0x451c99: mov ecx, edi (ecx = s1)
  s1[0xef] = eax & 0xff;                                      // 0x451c9b: mov byte [ecx + 0xef], al
  eax = var_1c;                                               // 0x451ca1: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451ca4: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x451cab: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x451cae: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451cb5: push dword [ebp-0x84]; 0x451cbb: mov ecx,esi; 0x451cbd: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451cc2: test eax,eax; 0x451cc4: je 0x451ce9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451cc6: push dword [ebp-0x84]; 0x451ccc: mov ecx,esi; 0x451cce: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451cd3: push eax; 0x451cd4..0x451cd8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451cdb: mov ecx,eax; 0x451cdd..0x451cdf: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451ce5: test eax,eax; 0x451ce7: jne 0x451ced; 0x451ce9: xor eax,eax; 0x451ceb: jmp; 0x451ced: mov eax,1
  // 0x451cf2: mov ecx, edi (ecx = s1)
  s1[0x102] = eax & 0xff;                                     // 0x451cf4: mov byte [ecx + 0x102], al
  eax = var_1c;                                               // 0x451cfa: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451cfd: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x451d04: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x451d07: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451d0e: push dword [ebp-0x84]; 0x451d14: mov ecx,esi; 0x451d16: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451d1b: test eax,eax; 0x451d1d: je 0x451d42
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451d1f: push dword [ebp-0x84]; 0x451d25: mov ecx,esi; 0x451d27: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451d2c: push eax; 0x451d2d..0x451d31: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451d34: mov ecx,eax; 0x451d36..0x451d38: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451d3e: test eax,eax; 0x451d40: jne 0x451d46; 0x451d42: xor eax,eax; 0x451d44: jmp; 0x451d46: mov eax,1
  // 0x451d4b: mov ecx, edi (ecx = s1)
  s1[0x115] = eax & 0xff;                                     // 0x451d4d: mov byte [ecx + 0x115], al
  eax = var_1c;                                               // 0x451d53: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451d56: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x451d5d: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x451d60: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451d67: push dword [ebp-0x84]; 0x451d6d: mov ecx,esi; 0x451d6f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451d74: test eax,eax; 0x451d76: je 0x451d9b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451d78: push dword [ebp-0x84]; 0x451d7e: mov ecx,esi; 0x451d80: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451d85: push eax; 0x451d86..0x451d8a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451d8d: mov ecx,eax; 0x451d8f..0x451d91: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451d97: test eax,eax; 0x451d99: jne 0x451d9f; 0x451d9b: xor eax,eax; 0x451d9d: jmp; 0x451d9f: mov eax,1
  // 0x451da4: mov ecx, edi (ecx = s1)
  s1[0x128] = eax & 0xff;                                     // 0x451da6: mov byte [ecx + 0x128], al
  eax = var_1c;                                               // 0x451dac: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451daf: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x451db6: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x451db9: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451dc0: push dword [ebp-0x84]; 0x451dc6: mov ecx,esi; 0x451dc8: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451dcd: test eax,eax; 0x451dcf: je 0x451df4
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451dd1: push dword [ebp-0x84]; 0x451dd7: mov ecx,esi; 0x451dd9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451dde: push eax; 0x451ddf..0x451de3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451de6: mov ecx,eax; 0x451de8..0x451dea: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451df0: test eax,eax; 0x451df2: jne 0x451df8; 0x451df4: xor eax,eax; 0x451df6: jmp; 0x451df8: mov eax,1
  // 0x451dfd: mov ecx, edi (ecx = s1)
  s1[0x13b] = eax & 0xff;                                     // 0x451dff: mov byte [ecx + 0x13b], al
  eax = var_1c;                                               // 0x451e05: mov eax, dword [ebp-0x1c]
  var_84 = eax;                                               // 0x451e08: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x451e0f: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x451e12: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451e19: push dword [ebp-0x84]; 0x451e1f: mov ecx,esi; 0x451e21: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451e26: test eax,eax; 0x451e28: je 0x451e4d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451e2a: push dword [ebp-0x84]; 0x451e30: mov ecx,esi; 0x451e32: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451e37: push eax; 0x451e38..0x451e3c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451e3f: mov ecx,eax; 0x451e41..0x451e43: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451e49: test eax,eax; 0x451e4b: jne 0x451e51; 0x451e4d: xor eax,eax; 0x451e4f: jmp; 0x451e51: mov eax,1
  // 0x451e56: mov ecx, edi (ecx = s1)
  s1[0x14e] = eax & 0xff;                                     // 0x451e58: mov byte [ecx + 0x14e], al
  s1[0x161] = 0;                                              // 0x451e5e: mov byte [ecx + 0x161], 0x0
  s1[0xc] = 0;                                                // 0x451e65: mov byte [ecx + 0xc], 0x0
  eax = (lo16u(s2) + 0x3) & 0xffff;                           // 0x451e69: mov ax, word [ebp+0x10]; 0x451e6d: add ax, 0x3
  var_84 = eax;                                               // 0x451e71: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x451e78: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x451e7b: mov word [ebp-0x82], dx
  var_18 = eax;                                               // 0x451e8a: mov dword [ebp-0x18], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451e82: push dword [ebp-0x84]; 0x451e88: mov ecx,esi; 0x451e8d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451e92: test eax,eax; 0x451e94: je 0x451eb9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451e96: push dword [ebp-0x84]; 0x451e9c: mov ecx,esi; 0x451e9e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451ea3: push eax; 0x451ea4..0x451ea8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451eab: mov ecx,eax; 0x451ead..0x451eaf: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451eb5: test eax,eax; 0x451eb7: jne 0x451ebd; 0x451eb9: xor eax,eax; 0x451ebb: jmp; 0x451ebd: mov eax,1
  // 0x451ec2: mov ecx, edi (ecx = s1)
  s1[0x1f] = eax & 0xff;                                      // 0x451ec4: mov byte [ecx + 0x1f], al
  eax = var_18;                                               // 0x451ec7: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x451eca: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x451ed1: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x451ed4: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451edb: push dword [ebp-0x84]; 0x451ee1: mov ecx,esi; 0x451ee3: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451ee8: test eax,eax; 0x451eea: je 0x451f0f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451eec: push dword [ebp-0x84]; 0x451ef2: mov ecx,esi; 0x451ef4: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451ef9: push eax; 0x451efa..0x451efe: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451f01: mov ecx,eax; 0x451f03..0x451f05: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451f0b: test eax,eax; 0x451f0d: jne 0x451f13; 0x451f0f: xor eax,eax; 0x451f11: jmp; 0x451f13: mov eax,1
  // 0x451f18: mov ecx, edi (ecx = s1)
  s1[0x32] = eax & 0xff;                                      // 0x451f1a: mov byte [ecx + 0x32], al
  eax = var_18;                                               // 0x451f1d: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x451f20: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x451f27: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x451f2a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451f31: push dword [ebp-0x84]; 0x451f37: mov ecx,esi; 0x451f39: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451f3e: test eax,eax; 0x451f40: je 0x451f65
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451f42: push dword [ebp-0x84]; 0x451f48: mov ecx,esi; 0x451f4a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451f4f: push eax; 0x451f50..0x451f54: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451f57: mov ecx,eax; 0x451f59..0x451f5b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451f61: test eax,eax; 0x451f63: jne 0x451f69; 0x451f65: xor eax,eax; 0x451f67: jmp; 0x451f69: mov eax,1
  // 0x451f6e: mov ecx, edi (ecx = s1)
  s1[0x45] = eax & 0xff;                                      // 0x451f70: mov byte [ecx + 0x45], al
  eax = var_18;                                               // 0x451f73: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x451f76: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x451f7d: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x451f80: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451f87: push dword [ebp-0x84]; 0x451f8d: mov ecx,esi; 0x451f8f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451f94: test eax,eax; 0x451f96: je 0x451fbb
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451f98: push dword [ebp-0x84]; 0x451f9e: mov ecx,esi; 0x451fa0: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451fa5: push eax; 0x451fa6..0x451faa: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x451fad: mov ecx,eax; 0x451faf..0x451fb1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x451fb7: test eax,eax; 0x451fb9: jne 0x451fbf; 0x451fbb: xor eax,eax; 0x451fbd: jmp; 0x451fbf: mov eax,1
  // 0x451fc4: mov ecx, edi (ecx = s1)
  s1[0x58] = eax & 0xff;                                      // 0x451fc6: mov byte [ecx + 0x58], al
  eax = var_18;                                               // 0x451fc9: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x451fcc: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x451fd3: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x451fda: push dword [ebp-0x84]; 0x451fe0: mov ecx,esi; 0x451fe2: call 0x43bfb0
  if (eax !== 0) {                                            // 0x451fe7: test eax,eax; 0x451fe9: je 0x45200e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x451feb: push dword [ebp-0x84]; 0x451ff1: mov ecx,esi; 0x451ff3: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x451ff8: push eax; 0x451ff9..0x451ffd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452000: mov ecx,eax; 0x452002..0x452004: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45200a: test eax,eax; 0x45200c: jne 0x452012; 0x45200e: xor eax,eax; 0x452010: jmp; 0x452012: mov eax,1
  // 0x452017: mov ecx, edi (ecx = s1)
  s1[0x6b] = eax & 0xff;                                      // 0x452019: mov byte [ecx + 0x6b], al
  eax = var_18;                                               // 0x45201c: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x45201f: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x452026: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x452029: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452030: push dword [ebp-0x84]; 0x452036: mov ecx,esi; 0x452038: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45203d: test eax,eax; 0x45203f: je 0x452064
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452041: push dword [ebp-0x84]; 0x452047: mov ecx,esi; 0x452049: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45204e: push eax; 0x45204f..0x452053: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452056: mov ecx,eax; 0x452058..0x45205a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452060: test eax,eax; 0x452062: jne 0x452068; 0x452064: xor eax,eax; 0x452066: jmp; 0x452068: mov eax,1
  // 0x45206d: mov ecx, edi (ecx = s1)
  s1[0x7e] = eax & 0xff;                                      // 0x45206f: mov byte [ecx + 0x7e], al
  eax = var_18;                                               // 0x452072: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x452075: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x45207c: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x45207f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452086: push dword [ebp-0x84]; 0x45208c: mov ecx,esi; 0x45208e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452093: test eax,eax; 0x452095: je 0x4520ba
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452097: push dword [ebp-0x84]; 0x45209d: mov ecx,esi; 0x45209f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4520a4: push eax; 0x4520a5..0x4520a9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4520ac: mov ecx,eax; 0x4520ae..0x4520b0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4520b6: test eax,eax; 0x4520b8: jne 0x4520be; 0x4520ba: xor eax,eax; 0x4520bc: jmp; 0x4520be: mov eax,1
  // 0x4520c3: mov ecx, edi (ecx = s1)
  s1[0x91] = eax & 0xff;                                      // 0x4520c5: mov byte [ecx + 0x91], al
  eax = var_18;                                               // 0x4520cb: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x4520ce: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x4520d5: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x4520d8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4520df: push dword [ebp-0x84]; 0x4520e5: mov ecx,esi; 0x4520e7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4520ec: test eax,eax; 0x4520ee: je 0x452113
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4520f0: push dword [ebp-0x84]; 0x4520f6: mov ecx,esi; 0x4520f8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4520fd: push eax; 0x4520fe..0x452102: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452105: mov ecx,eax; 0x452107..0x452109: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45210f: test eax,eax; 0x452111: jne 0x452117; 0x452113: xor eax,eax; 0x452115: jmp; 0x452117: mov eax,1
  // 0x45211c: mov ecx, edi (ecx = s1)
  s1[0xa4] = eax & 0xff;                                      // 0x45211e: mov byte [ecx + 0xa4], al
  eax = var_18;                                               // 0x452124: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x452127: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x45212e: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x452132: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452139: push dword [ebp-0x84]; 0x45213f: mov ecx,esi; 0x452141: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452146: test eax,eax; 0x452148: je 0x45216d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45214a: push dword [ebp-0x84]; 0x452150: mov ecx,esi; 0x452152: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452157: push eax; 0x452158..0x45215c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45215f: mov ecx,eax; 0x452161..0x452163: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452169: test eax,eax; 0x45216b: jne 0x452171; 0x45216d: xor eax,eax; 0x45216f: jmp; 0x452171: mov eax,1
  // 0x452176: mov ecx, edi (ecx = s1)
  s1[0xb7] = eax & 0xff;                                      // 0x452178: mov byte [ecx + 0xb7], al
  eax = var_18;                                               // 0x45217e: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x452181: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x452188: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x45218b: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452192: push dword [ebp-0x84]; 0x452198: mov ecx,esi; 0x45219a: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45219f: test eax,eax; 0x4521a1: je 0x4521c6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4521a3: push dword [ebp-0x84]; 0x4521a9: mov ecx,esi; 0x4521ab: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4521b0: push eax; 0x4521b1..0x4521b5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4521b8: mov ecx,eax; 0x4521ba..0x4521bc: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4521c2: test eax,eax; 0x4521c4: jne 0x4521ca; 0x4521c6: xor eax,eax; 0x4521c8: jmp; 0x4521ca: mov eax,1
  // 0x4521cf: mov ecx, edi (ecx = s1)
  s1[0xca] = eax & 0xff;                                      // 0x4521d1: mov byte [ecx + 0xca], al
  eax = var_18;                                               // 0x4521d7: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x4521da: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x4521e1: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x4521e4: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4521eb: push dword [ebp-0x84]; 0x4521f1: mov ecx,esi; 0x4521f3: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4521f8: test eax,eax; 0x4521fa: je 0x45221f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4521fc: push dword [ebp-0x84]; 0x452202: mov ecx,esi; 0x452204: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452209: push eax; 0x45220a..0x45220e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452211: mov ecx,eax; 0x452213..0x452215: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45221b: test eax,eax; 0x45221d: jne 0x452223; 0x45221f: xor eax,eax; 0x452221: jmp; 0x452223: mov eax,1
  // 0x452228: mov ecx, edi (ecx = s1)
  s1[0xdd] = eax & 0xff;                                      // 0x45222a: mov byte [ecx + 0xdd], al
  eax = var_18;                                               // 0x452230: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x452233: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x45223a: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x45223d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452244: push dword [ebp-0x84]; 0x45224a: mov ecx,esi; 0x45224c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452251: test eax,eax; 0x452253: je 0x452278
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452255: push dword [ebp-0x84]; 0x45225b: mov ecx,esi; 0x45225d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452262: push eax; 0x452263..0x452267: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45226a: mov ecx,eax; 0x45226c..0x45226e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452274: test eax,eax; 0x452276: jne 0x45227c; 0x452278: xor eax,eax; 0x45227a: jmp; 0x45227c: mov eax,1
  // 0x452281: mov ecx, edi (ecx = s1)
  s1[0xf0] = eax & 0xff;                                      // 0x452283: mov byte [ecx + 0xf0], al
  eax = var_18;                                               // 0x452289: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x45228c: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x452293: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x452296: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45229d: push dword [ebp-0x84]; 0x4522a3: mov ecx,esi; 0x4522a5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4522aa: test eax,eax; 0x4522ac: je 0x4522d1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4522ae: push dword [ebp-0x84]; 0x4522b4: mov ecx,esi; 0x4522b6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4522bb: push eax; 0x4522bc..0x4522c0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4522c3: mov ecx,eax; 0x4522c5..0x4522c7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4522cd: test eax,eax; 0x4522cf: jne 0x4522d5; 0x4522d1: xor eax,eax; 0x4522d3: jmp; 0x4522d5: mov eax,1
  // 0x4522da: mov ecx, edi (ecx = s1)
  s1[0x103] = eax & 0xff;                                     // 0x4522dc: mov byte [ecx + 0x103], al
  eax = var_18;                                               // 0x4522e2: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x4522e5: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x4522ec: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x4522ef: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4522f6: push dword [ebp-0x84]; 0x4522fc: mov ecx,esi; 0x4522fe: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452303: test eax,eax; 0x452305: je 0x45232a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452307: push dword [ebp-0x84]; 0x45230d: mov ecx,esi; 0x45230f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452314: push eax; 0x452315..0x452319: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45231c: mov ecx,eax; 0x45231e..0x452320: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452326: test eax,eax; 0x452328: jne 0x45232e; 0x45232a: xor eax,eax; 0x45232c: jmp; 0x45232e: mov eax,1
  // 0x452333: mov ecx, edi (ecx = s1)
  s1[0x116] = eax & 0xff;                                     // 0x452335: mov byte [ecx + 0x116], al
  eax = var_18;                                               // 0x45233b: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x45233e: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x452345: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x452348: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45234f: push dword [ebp-0x84]; 0x452355: mov ecx,esi; 0x452357: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45235c: test eax,eax; 0x45235e: je 0x452383
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452360: push dword [ebp-0x84]; 0x452366: mov ecx,esi; 0x452368: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45236d: push eax; 0x45236e..0x452372: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452375: mov ecx,eax; 0x452377..0x452379: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45237f: test eax,eax; 0x452381: jne 0x452387; 0x452383: xor eax,eax; 0x452385: jmp; 0x452387: mov eax,1
  // 0x45238c: mov ecx, edi (ecx = s1)
  s1[0x129] = eax & 0xff;                                     // 0x45238e: mov byte [ecx + 0x129], al
  eax = var_18;                                               // 0x452394: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x452397: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x45239e: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x4523a1: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4523a8: push dword [ebp-0x84]; 0x4523ae: mov ecx,esi; 0x4523b0: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4523b5: test eax,eax; 0x4523b7: je 0x4523dc
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4523b9: push dword [ebp-0x84]; 0x4523bf: mov ecx,esi; 0x4523c1: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4523c6: push eax; 0x4523c7..0x4523cb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4523ce: mov ecx,eax; 0x4523d0..0x4523d2: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4523d8: test eax,eax; 0x4523da: jne 0x4523e0; 0x4523dc: xor eax,eax; 0x4523de: jmp; 0x4523e0: mov eax,1
  // 0x4523e5: mov ecx, edi (ecx = s1)
  s1[0x13c] = eax & 0xff;                                     // 0x4523e7: mov byte [ecx + 0x13c], al
  eax = var_18;                                               // 0x4523ed: mov eax, dword [ebp-0x18]
  var_84 = eax;                                               // 0x4523f0: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x4523f7: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x4523fa: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452401: push dword [ebp-0x84]; 0x452407: mov ecx,esi; 0x452409: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45240e: test eax,eax; 0x452410: je 0x452435
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452412: push dword [ebp-0x84]; 0x452418: mov ecx,esi; 0x45241a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45241f: push eax; 0x452420..0x452424: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452427: mov ecx,eax; 0x452429..0x45242b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452431: test eax,eax; 0x452433: jne 0x452439; 0x452435: xor eax,eax; 0x452437: jmp; 0x452439: mov eax,1
  // 0x45243e: mov ecx, edi (ecx = s1)
  s1[0x14f] = eax & 0xff;                                     // 0x452440: mov byte [ecx + 0x14f], al
  s1[0x162] = 0;                                              // 0x452446: mov byte [ecx + 0x162], 0x0
  s1[0xd] = 0;                                                // 0x45244d: mov byte [ecx + 0xd], 0x0
  eax = (lo16u(s2) + 0x4) & 0xffff;                           // 0x452451: mov ax, word [ebp+0x10]; 0x452455: add ax, 0x4
  var_84 = eax;                                               // 0x452459: mov word [ebp-0x84], ax
  edx = var_34;                                               // 0x452460: mov edx, dword [ebp-0x34]
  var_82 = edx;                                               // 0x452463: mov word [ebp-0x82], dx
  var_14 = eax;                                               // 0x452472: mov dword [ebp-0x14], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45246a: push dword [ebp-0x84]; 0x452470: mov ecx,esi; 0x452475: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45247a: test eax,eax; 0x45247c: je 0x4524a1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45247e: push dword [ebp-0x84]; 0x452484: mov ecx,esi; 0x452486: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45248b: push eax; 0x45248c..0x452490: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452493: mov ecx,eax; 0x452495..0x452497: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45249d: test eax,eax; 0x45249f: jne 0x4524a5; 0x4524a1: xor eax,eax; 0x4524a3: jmp; 0x4524a5: mov eax,1
  // 0x4524aa: mov ecx, edi (ecx = s1)
  s1[0x20] = eax & 0xff;                                      // 0x4524ac: mov byte [ecx + 0x20], al
  eax = var_14;                                               // 0x4524af: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x4524b2: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x4524b9: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x4524bc: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4524c3: push dword [ebp-0x84]; 0x4524c9: mov ecx,esi; 0x4524cb: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4524d0: test eax,eax; 0x4524d2: je 0x4524f7
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4524d4: push dword [ebp-0x84]; 0x4524da: mov ecx,esi; 0x4524dc: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4524e1: push eax; 0x4524e2..0x4524e6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4524e9: mov ecx,eax; 0x4524eb..0x4524ed: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4524f3: test eax,eax; 0x4524f5: jne 0x4524fb; 0x4524f7: xor eax,eax; 0x4524f9: jmp; 0x4524fb: mov eax,1
  // 0x452500: mov ecx, edi (ecx = s1)
  s1[0x33] = eax & 0xff;                                      // 0x452502: mov byte [ecx + 0x33], al
  eax = var_14;                                               // 0x452505: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x452508: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x45250f: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x452512: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452519: push dword [ebp-0x84]; 0x45251f: mov ecx,esi; 0x452521: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452526: test eax,eax; 0x452528: je 0x45254d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45252a: push dword [ebp-0x84]; 0x452530: mov ecx,esi; 0x452532: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452537: push eax; 0x452538..0x45253c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45253f: mov ecx,eax; 0x452541..0x452543: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452549: test eax,eax; 0x45254b: jne 0x452551; 0x45254d: xor eax,eax; 0x45254f: jmp; 0x452551: mov eax,1
  // 0x452556: mov ecx, edi (ecx = s1)
  s1[0x46] = eax & 0xff;                                      // 0x452558: mov byte [ecx + 0x46], al
  eax = var_14;                                               // 0x45255b: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x45255e: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x452565: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x452568: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45256f: push dword [ebp-0x84]; 0x452575: mov ecx,esi; 0x452577: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45257c: test eax,eax; 0x45257e: je 0x4525a3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452580: push dword [ebp-0x84]; 0x452586: mov ecx,esi; 0x452588: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45258d: push eax; 0x45258e..0x452592: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452595: mov ecx,eax; 0x452597..0x452599: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45259f: test eax,eax; 0x4525a1: jne 0x4525a7; 0x4525a3: xor eax,eax; 0x4525a5: jmp; 0x4525a7: mov eax,1
  // 0x4525ac: mov ecx, edi (ecx = s1)
  s1[0x59] = eax & 0xff;                                      // 0x4525ae: mov byte [ecx + 0x59], al
  eax = var_14;                                               // 0x4525b1: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x4525b4: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x4525bb: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4525c2: push dword [ebp-0x84]; 0x4525c8: mov ecx,esi; 0x4525ca: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4525cf: test eax,eax; 0x4525d1: je 0x4525f6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4525d3: push dword [ebp-0x84]; 0x4525d9: mov ecx,esi; 0x4525db: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4525e0: push eax; 0x4525e1..0x4525e5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4525e8: mov ecx,eax; 0x4525ea..0x4525ec: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4525f2: test eax,eax; 0x4525f4: jne 0x4525fa; 0x4525f6: xor eax,eax; 0x4525f8: jmp; 0x4525fa: mov eax,1
  // 0x4525ff: mov ecx, edi (ecx = s1)
  s1[0x6c] = eax & 0xff;                                      // 0x452601: mov byte [ecx + 0x6c], al
  eax = var_14;                                               // 0x452604: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x452607: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x45260e: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x452611: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452618: push dword [ebp-0x84]; 0x45261e: mov ecx,esi; 0x452620: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452625: test eax,eax; 0x452627: je 0x45264c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452629: push dword [ebp-0x84]; 0x45262f: mov ecx,esi; 0x452631: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452636: push eax; 0x452637..0x45263b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45263e: mov ecx,eax; 0x452640..0x452642: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452648: test eax,eax; 0x45264a: jne 0x452650; 0x45264c: xor eax,eax; 0x45264e: jmp; 0x452650: mov eax,1
  // 0x452655: mov ecx, edi (ecx = s1)
  s1[0x7f] = eax & 0xff;                                      // 0x452657: mov byte [ecx + 0x7f], al
  eax = var_14;                                               // 0x45265a: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x45265d: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x452664: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x452667: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45266e: push dword [ebp-0x84]; 0x452674: mov ecx,esi; 0x452676: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45267b: test eax,eax; 0x45267d: je 0x4526a2
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45267f: push dword [ebp-0x84]; 0x452685: mov ecx,esi; 0x452687: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45268c: push eax; 0x45268d..0x452691: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452694: mov ecx,eax; 0x452696..0x452698: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45269e: test eax,eax; 0x4526a0: jne 0x4526a6; 0x4526a2: xor eax,eax; 0x4526a4: jmp; 0x4526a6: mov eax,1
  // 0x4526ab: mov ecx, edi (ecx = s1)
  s1[0x92] = eax & 0xff;                                      // 0x4526ad: mov byte [ecx + 0x92], al
  eax = var_14;                                               // 0x4526b3: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x4526b6: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x4526bd: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x4526c0: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4526c7: push dword [ebp-0x84]; 0x4526cd: mov ecx,esi; 0x4526cf: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4526d4: test eax,eax; 0x4526d6: je 0x4526fb
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4526d8: push dword [ebp-0x84]; 0x4526de: mov ecx,esi; 0x4526e0: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4526e5: push eax; 0x4526e6..0x4526ea: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4526ed: mov ecx,eax; 0x4526ef..0x4526f1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4526f7: test eax,eax; 0x4526f9: jne 0x4526ff; 0x4526fb: xor eax,eax; 0x4526fd: jmp; 0x4526ff: mov eax,1
  // 0x452704: mov ecx, edi (ecx = s1)
  s1[0xa5] = eax & 0xff;                                      // 0x452706: mov byte [ecx + 0xa5], al
  eax = var_14;                                               // 0x45270c: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x45270f: mov word [ebp-0x84], ax
  ecx = hi16u(s2);                                            // 0x452716: mov cx, word [ebp+0x12]
  var_82 = ecx;                                               // 0x45271a: mov word [ebp-0x82], cx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452721: push dword [ebp-0x84]; 0x452727: mov ecx,esi; 0x452729: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45272e: test eax,eax; 0x452730: je 0x452755
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452732: push dword [ebp-0x84]; 0x452738: mov ecx,esi; 0x45273a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45273f: push eax; 0x452740..0x452744: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452747: mov ecx,eax; 0x452749..0x45274b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452751: test eax,eax; 0x452753: jne 0x452759; 0x452755: xor eax,eax; 0x452757: jmp; 0x452759: mov eax,1
  // 0x45275e: mov ecx, edi (ecx = s1)
  s1[0xb8] = eax & 0xff;                                      // 0x452760: mov byte [ecx + 0xb8], al
  eax = var_14;                                               // 0x452766: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x452769: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x452770: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x452773: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45277a: push dword [ebp-0x84]; 0x452780: mov ecx,esi; 0x452782: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452787: test eax,eax; 0x452789: je 0x4527ae
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45278b: push dword [ebp-0x84]; 0x452791: mov ecx,esi; 0x452793: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452798: push eax; 0x452799..0x45279d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4527a0: mov ecx,eax; 0x4527a2..0x4527a4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4527aa: test eax,eax; 0x4527ac: jne 0x4527b2; 0x4527ae: xor eax,eax; 0x4527b0: jmp; 0x4527b2: mov eax,1
  // 0x4527b7: mov ecx, edi (ecx = s1)
  s1[0xcb] = eax & 0xff;                                      // 0x4527b9: mov byte [ecx + 0xcb], al
  eax = var_14;                                               // 0x4527bf: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x4527c2: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x4527c9: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x4527cc: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4527d3: push dword [ebp-0x84]; 0x4527d9: mov ecx,esi; 0x4527db: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4527e0: test eax,eax; 0x4527e2: je 0x452807
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4527e4: push dword [ebp-0x84]; 0x4527ea: mov ecx,esi; 0x4527ec: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4527f1: push eax; 0x4527f2..0x4527f6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4527f9: mov ecx,eax; 0x4527fb..0x4527fd: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452803: test eax,eax; 0x452805: jne 0x45280b; 0x452807: xor eax,eax; 0x452809: jmp; 0x45280b: mov eax,1
  // 0x452810: mov ecx, edi (ecx = s1)
  s1[0xde] = eax & 0xff;                                      // 0x452812: mov byte [ecx + 0xde], al
  eax = var_14;                                               // 0x452818: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x45281b: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x452822: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x452825: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45282c: push dword [ebp-0x84]; 0x452832: mov ecx,esi; 0x452834: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452839: test eax,eax; 0x45283b: je 0x452860
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45283d: push dword [ebp-0x84]; 0x452843: mov ecx,esi; 0x452845: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45284a: push eax; 0x45284b..0x45284f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452852: mov ecx,eax; 0x452854..0x452856: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45285c: test eax,eax; 0x45285e: jne 0x452864; 0x452860: xor eax,eax; 0x452862: jmp; 0x452864: mov eax,1
  // 0x452869: mov ecx, edi (ecx = s1)
  s1[0xf1] = eax & 0xff;                                      // 0x45286b: mov byte [ecx + 0xf1], al
  eax = var_14;                                               // 0x452871: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x452874: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x45287b: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x45287e: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452885: push dword [ebp-0x84]; 0x45288b: mov ecx,esi; 0x45288d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452892: test eax,eax; 0x452894: je 0x4528b9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452896: push dword [ebp-0x84]; 0x45289c: mov ecx,esi; 0x45289e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4528a3: push eax; 0x4528a4..0x4528a8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4528ab: mov ecx,eax; 0x4528ad..0x4528af: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4528b5: test eax,eax; 0x4528b7: jne 0x4528bd; 0x4528b9: xor eax,eax; 0x4528bb: jmp; 0x4528bd: mov eax,1
  // 0x4528c2: mov ecx, edi (ecx = s1)
  s1[0x104] = eax & 0xff;                                     // 0x4528c4: mov byte [ecx + 0x104], al
  eax = var_14;                                               // 0x4528ca: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x4528cd: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x4528d4: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x4528d7: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4528de: push dword [ebp-0x84]; 0x4528e4: mov ecx,esi; 0x4528e6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4528eb: test eax,eax; 0x4528ed: je 0x452912
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4528ef: push dword [ebp-0x84]; 0x4528f5: mov ecx,esi; 0x4528f7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4528fc: push eax; 0x4528fd..0x452901: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452904: mov ecx,eax; 0x452906..0x452908: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45290e: test eax,eax; 0x452910: jne 0x452916; 0x452912: xor eax,eax; 0x452914: jmp; 0x452916: mov eax,1
  // 0x45291b: mov ecx, edi (ecx = s1)
  s1[0x117] = eax & 0xff;                                     // 0x45291d: mov byte [ecx + 0x117], al
  eax = var_14;                                               // 0x452923: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x452926: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x45292d: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x452930: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452937: push dword [ebp-0x84]; 0x45293d: mov ecx,esi; 0x45293f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452944: test eax,eax; 0x452946: je 0x45296b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452948: push dword [ebp-0x84]; 0x45294e: mov ecx,esi; 0x452950: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452955: push eax; 0x452956..0x45295a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45295d: mov ecx,eax; 0x45295f..0x452961: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452967: test eax,eax; 0x452969: jne 0x45296f; 0x45296b: xor eax,eax; 0x45296d: jmp; 0x45296f: mov eax,1
  // 0x452974: mov ecx, edi (ecx = s1)
  s1[0x12a] = eax & 0xff;                                     // 0x452976: mov byte [ecx + 0x12a], al
  eax = var_14;                                               // 0x45297c: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x45297f: mov word [ebp-0x84], ax
  edx = var_3c;                                               // 0x452986: mov edx, dword [ebp-0x3c]
  var_82 = edx;                                               // 0x452989: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452990: push dword [ebp-0x84]; 0x452996: mov ecx,esi; 0x452998: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45299d: test eax,eax; 0x45299f: je 0x4529c4
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4529a1: push dword [ebp-0x84]; 0x4529a7: mov ecx,esi; 0x4529a9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4529ae: push eax; 0x4529af..0x4529b3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4529b6: mov ecx,eax; 0x4529b8..0x4529ba: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4529c0: test eax,eax; 0x4529c2: jne 0x4529c8; 0x4529c4: xor eax,eax; 0x4529c6: jmp; 0x4529c8: mov eax,1
  // 0x4529cd: mov ecx, edi (ecx = s1)
  s1[0x13d] = eax & 0xff;                                     // 0x4529cf: mov byte [ecx + 0x13d], al
  eax = var_14;                                               // 0x4529d5: mov eax, dword [ebp-0x14]
  var_84 = eax;                                               // 0x4529d8: mov word [ebp-0x84], ax
  eax = var_30;                                               // 0x4529df: mov eax, dword [ebp-0x30]
  var_82 = eax;                                               // 0x4529e2: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4529e9: push dword [ebp-0x84]; 0x4529ef: mov ecx,esi; 0x4529f1: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4529f6: test eax,eax; 0x4529f8: je 0x452a1d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4529fa: push dword [ebp-0x84]; 0x452a00: mov ecx,esi; 0x452a02: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452a07: push eax; 0x452a08..0x452a0c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452a0f: mov ecx,eax; 0x452a11..0x452a13: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452a19: test eax,eax; 0x452a1b: jne 0x452a21; 0x452a1d: xor eax,eax; 0x452a1f: jmp; 0x452a21: mov eax,1
  // 0x452a26: mov ecx, edi (ecx = s1)
  s1[0x150] = eax & 0xff;                                     // 0x452a28: mov byte [ecx + 0x150], al
  s1[0x163] = 0;                                              // 0x452a2e: mov byte [ecx + 0x163], 0x0
  s1[0xe] = 0;                                                // 0x452a35: mov byte [ecx + 0xe], 0x0
  s1[0x21] = 0;                                               // 0x452a39: mov byte [ecx + 0x21], 0x0
  eax = (lo16u(s2) + 0x5) & 0xffff;                           // 0x452a3d: mov ax, word [ebp+0x10]; 0x452a41: add ax, 0x5
  var_84 = eax;                                               // 0x452a45: mov word [ebp-0x84], ax
  edx = var_40;                                               // 0x452a4c: mov edx, dword [ebp-0x40]
  var_82 = edx;                                               // 0x452a4f: mov word [ebp-0x82], dx
  var_10 = eax;                                               // 0x452a5e: mov dword [ebp-0x10], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452a56: push dword [ebp-0x84]; 0x452a5c: mov ecx,esi; 0x452a61: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452a66: test eax,eax; 0x452a68: je 0x452a8d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452a6a: push dword [ebp-0x84]; 0x452a70: mov ecx,esi; 0x452a72: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452a77: push eax; 0x452a78..0x452a7c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452a7f: mov ecx,eax; 0x452a81..0x452a83: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452a89: test eax,eax; 0x452a8b: jne 0x452a91; 0x452a8d: xor eax,eax; 0x452a8f: jmp; 0x452a91: mov eax,1
  // 0x452a96: mov ecx, edi (ecx = s1)
  s1[0x34] = eax & 0xff;                                      // 0x452a98: mov byte [ecx + 0x34], al
  eax = var_10;                                               // 0x452a9b: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452a9e: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x452aa5: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x452aa8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452aaf: push dword [ebp-0x84]; 0x452ab5: mov ecx,esi; 0x452ab7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452abc: test eax,eax; 0x452abe: je 0x452ae3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452ac0: push dword [ebp-0x84]; 0x452ac6: mov ecx,esi; 0x452ac8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452acd: push eax; 0x452ace..0x452ad2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452ad5: mov ecx,eax; 0x452ad7..0x452ad9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452adf: test eax,eax; 0x452ae1: jne 0x452ae7; 0x452ae3: xor eax,eax; 0x452ae5: jmp; 0x452ae7: mov eax,1
  // 0x452aec: mov ecx, edi (ecx = s1)
  s1[0x47] = eax & 0xff;                                      // 0x452aee: mov byte [ecx + 0x47], al
  eax = var_10;                                               // 0x452af1: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452af4: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x452afb: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x452afe: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452b05: push dword [ebp-0x84]; 0x452b0b: mov ecx,esi; 0x452b0d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452b12: test eax,eax; 0x452b14: je 0x452b39
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452b16: push dword [ebp-0x84]; 0x452b1c: mov ecx,esi; 0x452b1e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452b23: push eax; 0x452b24..0x452b28: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452b2b: mov ecx,eax; 0x452b2d..0x452b2f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452b35: test eax,eax; 0x452b37: jne 0x452b3d; 0x452b39: xor eax,eax; 0x452b3b: jmp; 0x452b3d: mov eax,1
  // 0x452b42: mov ecx, edi (ecx = s1)
  s1[0x5a] = eax & 0xff;                                      // 0x452b44: mov byte [ecx + 0x5a], al
  eax = var_10;                                               // 0x452b47: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452b4a: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x452b51: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452b58: push dword [ebp-0x84]; 0x452b5e: mov ecx,esi; 0x452b60: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452b65: test eax,eax; 0x452b67: je 0x452b8c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452b69: push dword [ebp-0x84]; 0x452b6f: mov ecx,esi; 0x452b71: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452b76: push eax; 0x452b77..0x452b7b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452b7e: mov ecx,eax; 0x452b80..0x452b82: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452b88: test eax,eax; 0x452b8a: jne 0x452b90; 0x452b8c: xor eax,eax; 0x452b8e: jmp; 0x452b90: mov eax,1
  // 0x452b95: mov ecx, edi (ecx = s1)
  s1[0x6d] = eax & 0xff;                                      // 0x452b97: mov byte [ecx + 0x6d], al
  eax = var_10;                                               // 0x452b9a: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452b9d: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x452ba4: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x452ba7: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452bae: push dword [ebp-0x84]; 0x452bb4: mov ecx,esi; 0x452bb6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452bbb: test eax,eax; 0x452bbd: je 0x452be2
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452bbf: push dword [ebp-0x84]; 0x452bc5: mov ecx,esi; 0x452bc7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452bcc: push eax; 0x452bcd..0x452bd1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452bd4: mov ecx,eax; 0x452bd6..0x452bd8: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452bde: test eax,eax; 0x452be0: jne 0x452be6; 0x452be2: xor eax,eax; 0x452be4: jmp; 0x452be6: mov eax,1
  // 0x452beb: mov ecx, edi (ecx = s1)
  s1[0x80] = eax & 0xff;                                      // 0x452bed: mov byte [ecx + 0x80], al
  eax = var_10;                                               // 0x452bf3: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452bf6: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x452bfd: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x452c00: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452c07: push dword [ebp-0x84]; 0x452c0d: mov ecx,esi; 0x452c0f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452c14: test eax,eax; 0x452c16: je 0x452c3b
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452c18: push dword [ebp-0x84]; 0x452c1e: mov ecx,esi; 0x452c20: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452c25: push eax; 0x452c26..0x452c2a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452c2d: mov ecx,eax; 0x452c2f..0x452c31: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452c37: test eax,eax; 0x452c39: jne 0x452c3f; 0x452c3b: xor eax,eax; 0x452c3d: jmp; 0x452c3f: mov eax,1
  // 0x452c44: mov ecx, edi (ecx = s1)
  s1[0x93] = eax & 0xff;                                      // 0x452c46: mov byte [ecx + 0x93], al
  eax = var_10;                                               // 0x452c4c: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452c4f: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x452c56: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x452c59: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452c60: push dword [ebp-0x84]; 0x452c66: mov ecx,esi; 0x452c68: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452c6d: test eax,eax; 0x452c6f: je 0x452c94
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452c71: push dword [ebp-0x84]; 0x452c77: mov ecx,esi; 0x452c79: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452c7e: push eax; 0x452c7f..0x452c83: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452c86: mov ecx,eax; 0x452c88..0x452c8a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452c90: test eax,eax; 0x452c92: jne 0x452c98; 0x452c94: xor eax,eax; 0x452c96: jmp; 0x452c98: mov eax,1
  // 0x452c9d: mov ecx, edi (ecx = s1)
  s1[0xa6] = eax & 0xff;                                      // 0x452c9f: mov byte [ecx + 0xa6], al
  eax = var_10;                                               // 0x452ca5: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452ca8: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x452caf: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x452cb3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452cba: push dword [ebp-0x84]; 0x452cc0: mov ecx,esi; 0x452cc2: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452cc7: test eax,eax; 0x452cc9: je 0x452cee
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452ccb: push dword [ebp-0x84]; 0x452cd1: mov ecx,esi; 0x452cd3: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452cd8: push eax; 0x452cd9..0x452cdd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452ce0: mov ecx,eax; 0x452ce2..0x452ce4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452cea: test eax,eax; 0x452cec: jne 0x452cf2; 0x452cee: xor eax,eax; 0x452cf0: jmp; 0x452cf2: mov eax,1
  // 0x452cf7: mov ecx, edi (ecx = s1)
  s1[0xb9] = eax & 0xff;                                      // 0x452cf9: mov byte [ecx + 0xb9], al
  eax = var_10;                                               // 0x452cff: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452d02: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x452d09: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x452d0c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452d13: push dword [ebp-0x84]; 0x452d19: mov ecx,esi; 0x452d1b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452d20: test eax,eax; 0x452d22: je 0x452d47
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452d24: push dword [ebp-0x84]; 0x452d2a: mov ecx,esi; 0x452d2c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452d31: push eax; 0x452d32..0x452d36: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452d39: mov ecx,eax; 0x452d3b..0x452d3d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452d43: test eax,eax; 0x452d45: jne 0x452d4b; 0x452d47: xor eax,eax; 0x452d49: jmp; 0x452d4b: mov eax,1
  // 0x452d50: mov ecx, edi (ecx = s1)
  s1[0xcc] = eax & 0xff;                                      // 0x452d52: mov byte [ecx + 0xcc], al
  eax = var_10;                                               // 0x452d58: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452d5b: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x452d62: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x452d65: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452d6c: push dword [ebp-0x84]; 0x452d72: mov ecx,esi; 0x452d74: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452d79: test eax,eax; 0x452d7b: je 0x452da0
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452d7d: push dword [ebp-0x84]; 0x452d83: mov ecx,esi; 0x452d85: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452d8a: push eax; 0x452d8b..0x452d8f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452d92: mov ecx,eax; 0x452d94..0x452d96: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452d9c: test eax,eax; 0x452d9e: jne 0x452da4; 0x452da0: xor eax,eax; 0x452da2: jmp; 0x452da4: mov eax,1
  // 0x452da9: mov ecx, edi (ecx = s1)
  s1[0xdf] = eax & 0xff;                                      // 0x452dab: mov byte [ecx + 0xdf], al
  eax = var_10;                                               // 0x452db1: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452db4: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x452dbb: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x452dbe: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452dc5: push dword [ebp-0x84]; 0x452dcb: mov ecx,esi; 0x452dcd: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452dd2: test eax,eax; 0x452dd4: je 0x452df9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452dd6: push dword [ebp-0x84]; 0x452ddc: mov ecx,esi; 0x452dde: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452de3: push eax; 0x452de4..0x452de8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452deb: mov ecx,eax; 0x452ded..0x452def: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452df5: test eax,eax; 0x452df7: jne 0x452dfd; 0x452df9: xor eax,eax; 0x452dfb: jmp; 0x452dfd: mov eax,1
  // 0x452e02: mov ecx, edi (ecx = s1)
  s1[0xf2] = eax & 0xff;                                      // 0x452e04: mov byte [ecx + 0xf2], al
  eax = var_10;                                               // 0x452e0a: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452e0d: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x452e14: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x452e17: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452e1e: push dword [ebp-0x84]; 0x452e24: mov ecx,esi; 0x452e26: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452e2b: test eax,eax; 0x452e2d: je 0x452e52
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452e2f: push dword [ebp-0x84]; 0x452e35: mov ecx,esi; 0x452e37: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452e3c: push eax; 0x452e3d..0x452e41: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452e44: mov ecx,eax; 0x452e46..0x452e48: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452e4e: test eax,eax; 0x452e50: jne 0x452e56; 0x452e52: xor eax,eax; 0x452e54: jmp; 0x452e56: mov eax,1
  // 0x452e5b: mov ecx, edi (ecx = s1)
  s1[0x105] = eax & 0xff;                                     // 0x452e5d: mov byte [ecx + 0x105], al
  eax = var_10;                                               // 0x452e63: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452e66: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x452e6d: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x452e70: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452e77: push dword [ebp-0x84]; 0x452e7d: mov ecx,esi; 0x452e7f: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452e84: test eax,eax; 0x452e86: je 0x452eab
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452e88: push dword [ebp-0x84]; 0x452e8e: mov ecx,esi; 0x452e90: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452e95: push eax; 0x452e96..0x452e9a: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452e9d: mov ecx,eax; 0x452e9f..0x452ea1: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452ea7: test eax,eax; 0x452ea9: jne 0x452eaf; 0x452eab: xor eax,eax; 0x452ead: jmp; 0x452eaf: mov eax,1
  // 0x452eb4: mov ecx, edi (ecx = s1)
  s1[0x118] = eax & 0xff;                                     // 0x452eb6: mov byte [ecx + 0x118], al
  eax = var_10;                                               // 0x452ebc: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452ebf: mov word [ebp-0x84], ax
  edx = var_48;                                               // 0x452ec6: mov edx, dword [ebp-0x48]
  var_82 = edx;                                               // 0x452ec9: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452ed0: push dword [ebp-0x84]; 0x452ed6: mov ecx,esi; 0x452ed8: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452edd: test eax,eax; 0x452edf: je 0x452f04
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452ee1: push dword [ebp-0x84]; 0x452ee7: mov ecx,esi; 0x452ee9: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452eee: push eax; 0x452eef..0x452ef3: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452ef6: mov ecx,eax; 0x452ef8..0x452efa: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452f00: test eax,eax; 0x452f02: jne 0x452f08; 0x452f04: xor eax,eax; 0x452f06: jmp; 0x452f08: mov eax,1
  // 0x452f0d: mov ecx, edi (ecx = s1)
  s1[0x12b] = eax & 0xff;                                     // 0x452f0f: mov byte [ecx + 0x12b], al
  eax = var_10;                                               // 0x452f15: mov eax, dword [ebp-0x10]
  var_84 = eax;                                               // 0x452f18: mov word [ebp-0x84], ax
  eax = var_3c;                                               // 0x452f1f: mov eax, dword [ebp-0x3c]
  var_82 = eax;                                               // 0x452f22: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452f29: push dword [ebp-0x84]; 0x452f2f: mov ecx,esi; 0x452f31: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452f36: test eax,eax; 0x452f38: je 0x452f5d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452f3a: push dword [ebp-0x84]; 0x452f40: mov ecx,esi; 0x452f42: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452f47: push eax; 0x452f48..0x452f4c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452f4f: mov ecx,eax; 0x452f51..0x452f53: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452f59: test eax,eax; 0x452f5b: jne 0x452f61; 0x452f5d: xor eax,eax; 0x452f5f: jmp; 0x452f61: mov eax,1
  // 0x452f66: mov ecx, edi (ecx = s1)
  s1[0x13e] = eax & 0xff;                                     // 0x452f68: mov byte [ecx + 0x13e], al
  s1[0x151] = 0;                                              // 0x452f6e: mov byte [ecx + 0x151], 0x0
  s1[0x164] = 0;                                              // 0x452f75: mov byte [ecx + 0x164], 0x0
  s1[0xf] = 0;                                                // 0x452f7c: mov byte [ecx + 0xf], 0x0
  s1[0x22] = 0;                                               // 0x452f80: mov byte [ecx + 0x22], 0x0
  s1[0x35] = 0;                                               // 0x452f84: mov byte [ecx + 0x35], 0x0
  eax = (lo16u(s2) + 0x6) & 0xffff;                           // 0x452f88: mov ax, word [ebp+0x10]; 0x452f8c: add ax, 0x6
  var_84 = eax;                                               // 0x452f90: mov word [ebp-0x84], ax
  edx = var_4c;                                               // 0x452f97: mov edx, dword [ebp-0x4c]
  var_82 = edx;                                               // 0x452f9a: mov word [ebp-0x82], dx
  var_c = eax;                                                // 0x452fa9: mov dword [ebp-0xc], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452fa1: push dword [ebp-0x84]; 0x452fa7: mov ecx,esi; 0x452fac: call 0x43bfb0
  if (eax !== 0) {                                            // 0x452fb1: test eax,eax; 0x452fb3: je 0x452fd8
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x452fb5: push dword [ebp-0x84]; 0x452fbb: mov ecx,esi; 0x452fbd: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x452fc2: push eax; 0x452fc3..0x452fc7: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x452fca: mov ecx,eax; 0x452fcc..0x452fce: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x452fd4: test eax,eax; 0x452fd6: jne 0x452fdc; 0x452fd8: xor eax,eax; 0x452fda: jmp; 0x452fdc: mov eax,1
  // 0x452fe1: mov ecx, edi (ecx = s1)
  s1[0x48] = eax & 0xff;                                      // 0x452fe3: mov byte [ecx + 0x48], al
  eax = var_c;                                                // 0x452fe6: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x452fe9: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x452ff0: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x452ff3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x452ffa: push dword [ebp-0x84]; 0x453000: mov ecx,esi; 0x453002: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453007: test eax,eax; 0x453009: je 0x45302e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45300b: push dword [ebp-0x84]; 0x453011: mov ecx,esi; 0x453013: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453018: push eax; 0x453019..0x45301d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453020: mov ecx,eax; 0x453022..0x453024: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45302a: test eax,eax; 0x45302c: jne 0x453032; 0x45302e: xor eax,eax; 0x453030: jmp; 0x453032: mov eax,1
  // 0x453037: mov ecx, edi (ecx = s1)
  s1[0x5b] = eax & 0xff;                                      // 0x453039: mov byte [ecx + 0x5b], al
  eax = var_c;                                                // 0x45303c: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x45303f: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x453046: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45304d: push dword [ebp-0x84]; 0x453053: mov ecx,esi; 0x453055: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45305a: test eax,eax; 0x45305c: je 0x453081
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45305e: push dword [ebp-0x84]; 0x453064: mov ecx,esi; 0x453066: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45306b: push eax; 0x45306c..0x453070: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453073: mov ecx,eax; 0x453075..0x453077: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45307d: test eax,eax; 0x45307f: jne 0x453085; 0x453081: xor eax,eax; 0x453083: jmp; 0x453085: mov eax,1
  // 0x45308a: mov ecx, edi (ecx = s1)
  s1[0x6e] = eax & 0xff;                                      // 0x45308c: mov byte [ecx + 0x6e], al
  eax = var_c;                                                // 0x45308f: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x453092: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x453099: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x45309c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4530a3: push dword [ebp-0x84]; 0x4530a9: mov ecx,esi; 0x4530ab: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4530b0: test eax,eax; 0x4530b2: je 0x4530d7
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4530b4: push dword [ebp-0x84]; 0x4530ba: mov ecx,esi; 0x4530bc: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4530c1: push eax; 0x4530c2..0x4530c6: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4530c9: mov ecx,eax; 0x4530cb..0x4530cd: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4530d3: test eax,eax; 0x4530d5: jne 0x4530db; 0x4530d7: xor eax,eax; 0x4530d9: jmp; 0x4530db: mov eax,1
  // 0x4530e0: mov ecx, edi (ecx = s1)
  s1[0x81] = eax & 0xff;                                      // 0x4530e2: mov byte [ecx + 0x81], al
  eax = var_c;                                                // 0x4530e8: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x4530eb: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x4530f2: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x4530f5: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4530fc: push dword [ebp-0x84]; 0x453102: mov ecx,esi; 0x453104: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453109: test eax,eax; 0x45310b: je 0x453130
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45310d: push dword [ebp-0x84]; 0x453113: mov ecx,esi; 0x453115: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45311a: push eax; 0x45311b..0x45311f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453122: mov ecx,eax; 0x453124..0x453126: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45312c: test eax,eax; 0x45312e: jne 0x453134; 0x453130: xor eax,eax; 0x453132: jmp; 0x453134: mov eax,1
  // 0x453139: mov ecx, edi (ecx = s1)
  s1[0x94] = eax & 0xff;                                      // 0x45313b: mov byte [ecx + 0x94], al
  eax = var_c;                                                // 0x453141: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x453144: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x45314b: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x45314e: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453155: push dword [ebp-0x84]; 0x45315b: mov ecx,esi; 0x45315d: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453162: test eax,eax; 0x453164: je 0x453189
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453166: push dword [ebp-0x84]; 0x45316c: mov ecx,esi; 0x45316e: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453173: push eax; 0x453174..0x453178: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45317b: mov ecx,eax; 0x45317d..0x45317f: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453185: test eax,eax; 0x453187: jne 0x45318d; 0x453189: xor eax,eax; 0x45318b: jmp; 0x45318d: mov eax,1
  // 0x453192: mov ecx, edi (ecx = s1)
  s1[0xa7] = eax & 0xff;                                      // 0x453194: mov byte [ecx + 0xa7], al
  eax = var_c;                                                // 0x45319a: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x45319d: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x4531a4: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x4531a8: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4531af: push dword [ebp-0x84]; 0x4531b5: mov ecx,esi; 0x4531b7: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4531bc: test eax,eax; 0x4531be: je 0x4531e3
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4531c0: push dword [ebp-0x84]; 0x4531c6: mov ecx,esi; 0x4531c8: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4531cd: push eax; 0x4531ce..0x4531d2: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4531d5: mov ecx,eax; 0x4531d7..0x4531d9: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4531df: test eax,eax; 0x4531e1: jne 0x4531e7; 0x4531e3: xor eax,eax; 0x4531e5: jmp; 0x4531e7: mov eax,1
  // 0x4531ec: mov ecx, edi (ecx = s1)
  s1[0xba] = eax & 0xff;                                      // 0x4531ee: mov byte [ecx + 0xba], al
  eax = var_c;                                                // 0x4531f4: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x4531f7: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x4531fe: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x453201: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453208: push dword [ebp-0x84]; 0x45320e: mov ecx,esi; 0x453210: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453215: test eax,eax; 0x453217: je 0x45323c
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453219: push dword [ebp-0x84]; 0x45321f: mov ecx,esi; 0x453221: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453226: push eax; 0x453227..0x45322b: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45322e: mov ecx,eax; 0x453230..0x453232: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453238: test eax,eax; 0x45323a: jne 0x453240; 0x45323c: xor eax,eax; 0x45323e: jmp; 0x453240: mov eax,1
  // 0x453245: mov ecx, edi (ecx = s1)
  s1[0xcd] = eax & 0xff;                                      // 0x453247: mov byte [ecx + 0xcd], al
  eax = var_c;                                                // 0x45324d: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x453250: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x453257: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x45325a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453261: push dword [ebp-0x84]; 0x453267: mov ecx,esi; 0x453269: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45326e: test eax,eax; 0x453270: je 0x453295
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453272: push dword [ebp-0x84]; 0x453278: mov ecx,esi; 0x45327a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45327f: push eax; 0x453280..0x453284: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453287: mov ecx,eax; 0x453289..0x45328b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453291: test eax,eax; 0x453293: jne 0x453299; 0x453295: xor eax,eax; 0x453297: jmp; 0x453299: mov eax,1
  // 0x45329e: mov ecx, edi (ecx = s1)
  s1[0xe0] = eax & 0xff;                                      // 0x4532a0: mov byte [ecx + 0xe0], al
  eax = var_c;                                                // 0x4532a6: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x4532a9: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x4532b0: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x4532b3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4532ba: push dword [ebp-0x84]; 0x4532c0: mov ecx,esi; 0x4532c2: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4532c7: test eax,eax; 0x4532c9: je 0x4532ee
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4532cb: push dword [ebp-0x84]; 0x4532d1: mov ecx,esi; 0x4532d3: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4532d8: push eax; 0x4532d9..0x4532dd: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4532e0: mov ecx,eax; 0x4532e2..0x4532e4: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4532ea: test eax,eax; 0x4532ec: jne 0x4532f2; 0x4532ee: xor eax,eax; 0x4532f0: jmp; 0x4532f2: mov eax,1
  // 0x4532f7: mov ecx, edi (ecx = s1)
  s1[0xf3] = eax & 0xff;                                      // 0x4532f9: mov byte [ecx + 0xf3], al
  eax = var_c;                                                // 0x4532ff: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x453302: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x453309: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x45330c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453313: push dword [ebp-0x84]; 0x453319: mov ecx,esi; 0x45331b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453320: test eax,eax; 0x453322: je 0x453347
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453324: push dword [ebp-0x84]; 0x45332a: mov ecx,esi; 0x45332c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453331: push eax; 0x453332..0x453336: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453339: mov ecx,eax; 0x45333b..0x45333d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453343: test eax,eax; 0x453345: jne 0x45334b; 0x453347: xor eax,eax; 0x453349: jmp; 0x45334b: mov eax,1
  // 0x453350: mov ecx, edi (ecx = s1)
  s1[0x106] = eax & 0xff;                                     // 0x453352: mov byte [ecx + 0x106], al
  eax = var_c;                                                // 0x453358: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x45335b: mov word [ebp-0x84], ax
  edx = var_54;                                               // 0x453362: mov edx, dword [ebp-0x54]
  var_82 = edx;                                               // 0x453365: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45336c: push dword [ebp-0x84]; 0x453372: mov ecx,esi; 0x453374: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453379: test eax,eax; 0x45337b: je 0x4533a0
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45337d: push dword [ebp-0x84]; 0x453383: mov ecx,esi; 0x453385: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45338a: push eax; 0x45338b..0x45338f: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453392: mov ecx,eax; 0x453394..0x453396: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45339c: test eax,eax; 0x45339e: jne 0x4533a4; 0x4533a0: xor eax,eax; 0x4533a2: jmp; 0x4533a4: mov eax,1
  // 0x4533a9: mov ecx, edi (ecx = s1)
  s1[0x119] = eax & 0xff;                                     // 0x4533ab: mov byte [ecx + 0x119], al
  eax = var_c;                                                // 0x4533b1: mov eax, dword [ebp-0xc]
  var_84 = eax;                                               // 0x4533b4: mov word [ebp-0x84], ax
  eax = var_48;                                               // 0x4533bb: mov eax, dword [ebp-0x48]
  var_82 = eax;                                               // 0x4533be: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4533c5: push dword [ebp-0x84]; 0x4533cb: mov ecx,esi; 0x4533cd: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4533d2: test eax,eax; 0x4533d4: je 0x4533f9
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4533d6: push dword [ebp-0x84]; 0x4533dc: mov ecx,esi; 0x4533de: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4533e3: push eax; 0x4533e4..0x4533e8: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4533eb: mov ecx,eax; 0x4533ed..0x4533ef: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4533f5: test eax,eax; 0x4533f7: jne 0x4533fd; 0x4533f9: xor eax,eax; 0x4533fb: jmp; 0x4533fd: mov eax,1
  // 0x453402: mov ecx, edi (ecx = s1)
  s1[0x12c] = eax & 0xff;                                     // 0x453404: mov byte [ecx + 0x12c], al
  s1[0x13f] = 0;                                              // 0x45340a: mov byte [ecx + 0x13f], 0x0
  s1[0x152] = 0;                                              // 0x453411: mov byte [ecx + 0x152], 0x0
  s1[0x165] = 0;                                              // 0x453418: mov byte [ecx + 0x165], 0x0
  s1[0x10] = 0;                                               // 0x45341f: mov byte [ecx + 0x10], 0x0
  s1[0x23] = 0;                                               // 0x453423: mov byte [ecx + 0x23], 0x0
  s1[0x36] = 0;                                               // 0x453427: mov byte [ecx + 0x36], 0x0
  s1[0x49] = 0;                                               // 0x45342b: mov byte [ecx + 0x49], 0x0
  eax = (lo16u(s2) + 0x7) & 0xffff;                           // 0x45342f: mov ax, word [ebp+0x10]; 0x453433: add ax, 0x7
  var_84 = eax;                                               // 0x453437: mov word [ebp-0x84], ax
  edx = var_58;                                               // 0x45343e: mov edx, dword [ebp-0x58]
  var_82 = edx;                                               // 0x453441: mov word [ebp-0x82], dx
  var_8 = eax;                                                // 0x453450: mov dword [ebp-0x8], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453448: push dword [ebp-0x84]; 0x45344e: mov ecx,esi; 0x453453: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453458: test eax,eax; 0x45345a: je 0x45347f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45345c: push dword [ebp-0x84]; 0x453462: mov ecx,esi; 0x453464: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453469: push eax; 0x45346a..0x45346e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453471: mov ecx,eax; 0x453473..0x453475: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45347b: test eax,eax; 0x45347d: jne 0x453483; 0x45347f: xor eax,eax; 0x453481: jmp; 0x453483: mov eax,1
  // 0x453488: mov ecx, edi (ecx = s1)
  s1[0x5c] = eax & 0xff;                                      // 0x45348a: mov byte [ecx + 0x5c], al
  eax = var_8;                                                // 0x45348d: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x453490: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x453497: mov word [ebp-0x82], bx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45349e: push dword [ebp-0x84]; 0x4534a4: mov ecx,esi; 0x4534a6: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4534ab: test eax,eax; 0x4534ad: je 0x4534d2
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4534af: push dword [ebp-0x84]; 0x4534b5: mov ecx,esi; 0x4534b7: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4534bc: push eax; 0x4534bd..0x4534c1: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4534c4: mov ecx,eax; 0x4534c6..0x4534c8: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4534ce: test eax,eax; 0x4534d0: jne 0x4534d6; 0x4534d2: xor eax,eax; 0x4534d4: jmp; 0x4534d6: mov eax,1
  // 0x4534db: mov ecx, edi (ecx = s1)
  s1[0x6f] = eax & 0xff;                                      // 0x4534dd: mov byte [ecx + 0x6f], al
  eax = var_8;                                                // 0x4534e0: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x4534e3: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x4534ea: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x4534ed: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4534f4: push dword [ebp-0x84]; 0x4534fa: mov ecx,esi; 0x4534fc: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453501: test eax,eax; 0x453503: je 0x453528
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453505: push dword [ebp-0x84]; 0x45350b: mov ecx,esi; 0x45350d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453512: push eax; 0x453513..0x453517: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45351a: mov ecx,eax; 0x45351c..0x45351e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453524: test eax,eax; 0x453526: jne 0x45352c; 0x453528: xor eax,eax; 0x45352a: jmp; 0x45352c: mov eax,1
  // 0x453531: mov ecx, edi (ecx = s1)
  s1[0x82] = eax & 0xff;                                      // 0x453533: mov byte [ecx + 0x82], al
  eax = var_8;                                                // 0x453539: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x45353c: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x453543: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x453546: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45354d: push dword [ebp-0x84]; 0x453553: mov ecx,esi; 0x453555: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45355a: test eax,eax; 0x45355c: je 0x453581
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45355e: push dword [ebp-0x84]; 0x453564: mov ecx,esi; 0x453566: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45356b: push eax; 0x45356c..0x453570: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453573: mov ecx,eax; 0x453575..0x453577: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45357d: test eax,eax; 0x45357f: jne 0x453585; 0x453581: xor eax,eax; 0x453583: jmp; 0x453585: mov eax,1
  // 0x45358a: mov ecx, edi (ecx = s1)
  s1[0x95] = eax & 0xff;                                      // 0x45358c: mov byte [ecx + 0x95], al
  eax = var_8;                                                // 0x453592: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x453595: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x45359c: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x45359f: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4535a6: push dword [ebp-0x84]; 0x4535ac: mov ecx,esi; 0x4535ae: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4535b3: test eax,eax; 0x4535b5: je 0x4535da
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4535b7: push dword [ebp-0x84]; 0x4535bd: mov ecx,esi; 0x4535bf: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4535c4: push eax; 0x4535c5..0x4535c9: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4535cc: mov ecx,eax; 0x4535ce..0x4535d0: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4535d6: test eax,eax; 0x4535d8: jne 0x4535de; 0x4535da: xor eax,eax; 0x4535dc: jmp; 0x4535de: mov eax,1
  // 0x4535e3: mov ecx, edi (ecx = s1)
  s1[0xa8] = eax & 0xff;                                      // 0x4535e5: mov byte [ecx + 0xa8], al
  eax = var_8;                                                // 0x4535eb: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x4535ee: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x4535f5: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x4535f9: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453600: push dword [ebp-0x84]; 0x453606: mov ecx,esi; 0x453608: call 0x43bfb0
  if (eax !== 0) {                                            // 0x45360d: test eax,eax; 0x45360f: je 0x453634
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453611: push dword [ebp-0x84]; 0x453617: mov ecx,esi; 0x453619: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x45361e: push eax; 0x45361f..0x453623: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453626: mov ecx,eax; 0x453628..0x45362a: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453630: test eax,eax; 0x453632: jne 0x453638; 0x453634: xor eax,eax; 0x453636: jmp; 0x453638: mov eax,1
  // 0x45363d: mov ecx, edi (ecx = s1)
  s1[0xbb] = eax & 0xff;                                      // 0x45363f: mov byte [ecx + 0xbb], al
  eax = var_8;                                                // 0x453645: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x453648: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x45364f: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x453652: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453659: push dword [ebp-0x84]; 0x45365f: mov ecx,esi; 0x453661: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453666: test eax,eax; 0x453668: je 0x45368d
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45366a: push dword [ebp-0x84]; 0x453670: mov ecx,esi; 0x453672: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453677: push eax; 0x453678..0x45367c: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45367f: mov ecx,eax; 0x453681..0x453683: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453689: test eax,eax; 0x45368b: jne 0x453691; 0x45368d: xor eax,eax; 0x45368f: jmp; 0x453691: mov eax,1
  // 0x453696: mov ecx, edi (ecx = s1)
  s1[0xce] = eax & 0xff;                                      // 0x453698: mov byte [ecx + 0xce], al
  eax = var_8;                                                // 0x45369e: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x4536a1: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x4536a8: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x4536ab: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4536b2: push dword [ebp-0x84]; 0x4536b8: mov ecx,esi; 0x4536ba: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4536bf: test eax,eax; 0x4536c1: je 0x4536e6
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4536c3: push dword [ebp-0x84]; 0x4536c9: mov ecx,esi; 0x4536cb: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4536d0: push eax; 0x4536d1..0x4536d5: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4536d8: mov ecx,eax; 0x4536da..0x4536dc: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4536e2: test eax,eax; 0x4536e4: jne 0x4536ea; 0x4536e6: xor eax,eax; 0x4536e8: jmp; 0x4536ea: mov eax,1
  // 0x4536ef: mov ecx, edi (ecx = s1)
  s1[0xe1] = eax & 0xff;                                      // 0x4536f1: mov byte [ecx + 0xe1], al
  eax = var_8;                                                // 0x4536f7: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x4536fa: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x453701: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x453704: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x45370b: push dword [ebp-0x84]; 0x453711: mov ecx,esi; 0x453713: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453718: test eax,eax; 0x45371a: je 0x45373f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45371c: push dword [ebp-0x84]; 0x453722: mov ecx,esi; 0x453724: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453729: push eax; 0x45372a..0x45372e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453731: mov ecx,eax; 0x453733..0x453735: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45373b: test eax,eax; 0x45373d: jne 0x453743; 0x45373f: xor eax,eax; 0x453741: jmp; 0x453743: mov eax,1
  // 0x453748: mov ecx, edi (ecx = s1)
  s1[0xf4] = eax & 0xff;                                      // 0x45374a: mov byte [ecx + 0xf4], al
  eax = var_8;                                                // 0x453750: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x453753: mov word [ebp-0x84], ax
  edx = var_60;                                               // 0x45375a: mov edx, dword [ebp-0x60]
  var_82 = edx;                                               // 0x45375d: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453764: push dword [ebp-0x84]; 0x45376a: mov ecx,esi; 0x45376c: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453771: test eax,eax; 0x453773: je 0x453798
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453775: push dword [ebp-0x84]; 0x45377b: mov ecx,esi; 0x45377d: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453782: push eax; 0x453783..0x453787: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x45378a: mov ecx,eax; 0x45378c..0x45378e: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453794: test eax,eax; 0x453796: jne 0x45379c; 0x453798: xor eax,eax; 0x45379a: jmp; 0x45379c: mov eax,1
  // 0x4537a1: mov ecx, edi (ecx = s1)
  s1[0x107] = eax & 0xff;                                     // 0x4537a3: mov byte [ecx + 0x107], al
  eax = var_8;                                                // 0x4537a9: mov eax, dword [ebp-0x8]
  var_84 = eax;                                               // 0x4537ac: mov word [ebp-0x84], ax
  eax = var_54;                                               // 0x4537b3: mov eax, dword [ebp-0x54]
  var_82 = eax;                                               // 0x4537b6: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4537bd: push dword [ebp-0x84]; 0x4537c3: mov ecx,esi; 0x4537c5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4537ca: test eax,eax; 0x4537cc: je 0x4537f1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4537ce: push dword [ebp-0x84]; 0x4537d4: mov ecx,esi; 0x4537d6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4537db: push eax; 0x4537dc..0x4537e0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4537e3: mov ecx,eax; 0x4537e5..0x4537e7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4537ed: test eax,eax; 0x4537ef: jne 0x4537f5; 0x4537f1: xor eax,eax; 0x4537f3: jmp; 0x4537f5: mov eax,1
  // 0x4537fa: mov ecx, edi (ecx = s1)
  s1[0x11a] = eax & 0xff;                                     // 0x4537fc: mov byte [ecx + 0x11a], al
  s1[0x12d] = 0;                                              // 0x453802: mov byte [ecx + 0x12d], 0x0
  s1[0x140] = 0;                                              // 0x453809: mov byte [ecx + 0x140], 0x0
  s1[0x153] = 0;                                              // 0x453810: mov byte [ecx + 0x153], 0x0
  s1[0x166] = 0;                                              // 0x453817: mov byte [ecx + 0x166], 0x0
  s1[0x11] = 0;                                               // 0x45381e: mov byte [ecx + 0x11], 0x0
  s1[0x24] = 0;                                               // 0x453822: mov byte [ecx + 0x24], 0x0
  s1[0x37] = 0;                                               // 0x453826: mov byte [ecx + 0x37], 0x0
  s1[0x4a] = 0;                                               // 0x45382a: mov byte [ecx + 0x4a], 0x0
  s1[0x5d] = 0;                                               // 0x45382e: mov byte [ecx + 0x5d], 0x0
  eax = (lo16u(s2) + 0x8) & 0xffff;                           // 0x453832: mov ax, word [ebp+0x10]; 0x453836: add ax, 0x8
  var_84 = eax;                                               // 0x45383a: mov word [ebp-0x84], ax
  var_82 = ebx;                                               // 0x453841: mov word [ebp-0x82], bx
  var_4 = eax;                                                // 0x453850: mov dword [ebp-0x4], eax (between the push and the call; only the low 16 bits are ever read back)
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453848: push dword [ebp-0x84]; 0x45384e: mov ecx,esi; 0x453853: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453858: test eax,eax; 0x45385a: je 0x45387f
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45385c: push dword [ebp-0x84]; 0x453862: mov ecx,esi; 0x453864: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453869: push eax; 0x45386a..0x45386e: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453871: mov ecx,eax; 0x453873..0x453875: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45387b: test eax,eax; 0x45387d: jne 0x453883; 0x45387f: xor eax,eax; 0x453881: jmp; 0x453883: mov eax,1
  // 0x453888: mov ecx, edi (ecx = s1)
  s1[0x70] = eax & 0xff;                                      // 0x45388a: mov byte [ecx + 0x70], al
  eax = var_4;                                                // 0x45388d: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x453890: mov word [ebp-0x84], ax
  edx = var_78;                                               // 0x453897: mov edx, dword [ebp-0x78]
  var_82 = edx;                                               // 0x45389a: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4538a1: push dword [ebp-0x84]; 0x4538a7: mov ecx,esi; 0x4538a9: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4538ae: test eax,eax; 0x4538b0: je 0x4538d5
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4538b2: push dword [ebp-0x84]; 0x4538b8: mov ecx,esi; 0x4538ba: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4538bf: push eax; 0x4538c0..0x4538c4: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4538c7: mov ecx,eax; 0x4538c9..0x4538cb: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4538d1: test eax,eax; 0x4538d3: jne 0x4538d9; 0x4538d5: xor eax,eax; 0x4538d7: jmp; 0x4538d9: mov eax,1
  // 0x4538de: mov ecx, edi (ecx = s1)
  s1[0x83] = eax & 0xff;                                      // 0x4538e0: mov byte [ecx + 0x83], al
  eax = var_4;                                                // 0x4538e6: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x4538e9: mov word [ebp-0x84], ax
  edx = var_74;                                               // 0x4538f0: mov edx, dword [ebp-0x74]
  var_82 = edx;                                               // 0x4538f3: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4538fa: push dword [ebp-0x84]; 0x453900: mov ecx,esi; 0x453902: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453907: test eax,eax; 0x453909: je 0x45392e
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x45390b: push dword [ebp-0x84]; 0x453911: mov ecx,esi; 0x453913: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453918: push eax; 0x453919..0x45391d: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453920: mov ecx,eax; 0x453922..0x453924: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x45392a: test eax,eax; 0x45392c: jne 0x453932; 0x45392e: xor eax,eax; 0x453930: jmp; 0x453932: mov eax,1
  // 0x453937: mov ecx, edi (ecx = s1)
  s1[0x96] = eax & 0xff;                                      // 0x453939: mov byte [ecx + 0x96], al
  eax = var_4;                                                // 0x45393f: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x453942: mov word [ebp-0x84], ax
  edx = var_70;                                               // 0x453949: mov edx, dword [ebp-0x70]
  var_82 = edx;                                               // 0x45394c: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453953: push dword [ebp-0x84]; 0x453959: mov ecx,esi; 0x45395b: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453960: test eax,eax; 0x453962: je 0x453987
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453964: push dword [ebp-0x84]; 0x45396a: mov ecx,esi; 0x45396c: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453971: push eax; 0x453972..0x453976: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453979: mov ecx,eax; 0x45397b..0x45397d: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453983: test eax,eax; 0x453985: jne 0x45398b; 0x453987: xor eax,eax; 0x453989: jmp; 0x45398b: mov eax,1
  // 0x453990: mov ecx, edi (ecx = s1)
  s1[0xa9] = eax & 0xff;                                      // 0x453992: mov byte [ecx + 0xa9], al
  eax = var_4;                                                // 0x453998: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x45399b: mov word [ebp-0x84], ax
  edx = hi16u(s2);                                            // 0x4539a2: mov dx, word [ebp+0x12]
  var_82 = edx;                                               // 0x4539a6: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x4539ad: push dword [ebp-0x84]; 0x4539b3: mov ecx,esi; 0x4539b5: call 0x43bfb0
  if (eax !== 0) {                                            // 0x4539ba: test eax,eax; 0x4539bc: je 0x4539e1
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x4539be: push dword [ebp-0x84]; 0x4539c4: mov ecx,esi; 0x4539c6: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x4539cb: push eax; 0x4539cc..0x4539d0: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x4539d3: mov ecx,eax; 0x4539d5..0x4539d7: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x4539dd: test eax,eax; 0x4539df: jne 0x4539e5; 0x4539e1: xor eax,eax; 0x4539e3: jmp; 0x4539e5: mov eax,1
  // 0x4539ea: mov ecx, edi (ecx = s1)
  s1[0xbc] = eax & 0xff;                                      // 0x4539ec: mov byte [ecx + 0xbc], al
  eax = var_4;                                                // 0x4539f2: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x4539f5: mov word [ebp-0x84], ax
  edx = var_6c;                                               // 0x4539fc: mov edx, dword [ebp-0x6c]
  var_82 = edx;                                               // 0x4539ff: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453a06: push dword [ebp-0x84]; 0x453a0c: mov ecx,esi; 0x453a0e: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453a13: test eax,eax; 0x453a15: je 0x453a3a
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453a17: push dword [ebp-0x84]; 0x453a1d: mov ecx,esi; 0x453a1f: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453a24: push eax; 0x453a25..0x453a29: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453a2c: mov ecx,eax; 0x453a2e..0x453a30: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453a36: test eax,eax; 0x453a38: jne 0x453a3e; 0x453a3a: xor eax,eax; 0x453a3c: jmp; 0x453a3e: mov eax,1
  // 0x453a43: mov ecx, edi (ecx = s1)
  s1[0xcf] = eax & 0xff;                                      // 0x453a45: mov byte [ecx + 0xcf], al
  eax = var_4;                                                // 0x453a4b: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x453a4e: mov word [ebp-0x84], ax
  edx = var_68;                                               // 0x453a55: mov edx, dword [ebp-0x68]
  var_82 = edx;                                               // 0x453a58: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453a5f: push dword [ebp-0x84]; 0x453a65: mov ecx,esi; 0x453a67: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453a6c: test eax,eax; 0x453a6e: je 0x453a93
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453a70: push dword [ebp-0x84]; 0x453a76: mov ecx,esi; 0x453a78: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453a7d: push eax; 0x453a7e..0x453a82: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453a85: mov ecx,eax; 0x453a87..0x453a89: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453a8f: test eax,eax; 0x453a91: jne 0x453a97; 0x453a93: xor eax,eax; 0x453a95: jmp; 0x453a97: mov eax,1
  // 0x453a9c: mov ecx, edi (ecx = s1)
  s1[0xe2] = eax & 0xff;                                      // 0x453a9e: mov byte [ecx + 0xe2], al
  eax = var_4;                                                // 0x453aa4: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x453aa7: mov word [ebp-0x84], ax
  edx = var_64;                                               // 0x453aae: mov edx, dword [ebp-0x64]
  var_82 = edx;                                               // 0x453ab1: mov word [ebp-0x82], dx
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453ab8: push dword [ebp-0x84]; 0x453abe: mov ecx,esi; 0x453ac0: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453ac5: test eax,eax; 0x453ac7: je 0x453aec
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453ac9: push dword [ebp-0x84]; 0x453acf: mov ecx,esi; 0x453ad1: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453ad6: push eax; 0x453ad7..0x453adb: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453ade: mov ecx,eax; 0x453ae0..0x453ae2: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453ae8: test eax,eax; 0x453aea: jne 0x453af0; 0x453aec: xor eax,eax; 0x453aee: jmp; 0x453af0: mov eax,1
  // 0x453af5: mov ecx, edi (ecx = s1)
  s1[0xf5] = eax & 0xff;                                      // 0x453af7: mov byte [ecx + 0xf5], al
  eax = var_4;                                                // 0x453afd: mov eax, dword [ebp-0x4]
  var_84 = eax;                                               // 0x453b00: mov word [ebp-0x84], ax
  eax = var_60;                                               // 0x453b07: mov eax, dword [ebp-0x60]
  var_82 = eax;                                               // 0x453b0a: mov word [ebp-0x82], ax
  eax = sub_43bfb0(s0, pack16(var_84, var_82));               // 0x453b11: push dword [ebp-0x84]; 0x453b17: mov ecx,esi; 0x453b19: call 0x43bfb0
  if (eax !== 0) {                                            // 0x453b1e: test eax,eax; 0x453b20: je 0x453b45
    eax = sub_43ab00(s0, pack16(var_84, var_82));             // 0x453b22: push dword [ebp-0x84]; 0x453b28: mov ecx,esi; 0x453b2a: call 0x43ab00
    obj = s0.getObjectById(eax);                            // 0x453b2f: push eax; 0x453b30..0x453b34: mov ecx,esi; call [vtbl+0x4] (sub_43ab22)
    eax = obj.isSeeThrough();                             // 0x453b37: mov ecx,eax; 0x453b39..0x453b3b: call [vtbl+0x168]
  }
  eax = eax !== 0 ? 1 : 0;                                    // 0x453b41: test eax,eax; 0x453b43: jne 0x453b49; 0x453b45: xor eax,eax; 0x453b47: jmp; 0x453b49: mov eax,1
  // 0x453b4e: mov ecx, edi (ecx = s1)
  s1[0x108] = eax & 0xff;                                     // 0x453b50: mov byte [ecx + 0x108], al
  s1[0x11b] = 0;                                              // 0x453b56: mov byte [ecx + 0x11b], 0x0
  s1[0x12e] = 0;                                              // 0x453b5d: mov byte [ecx + 0x12e], 0x0
  s1[0x141] = 0;                                              // 0x453b64: mov byte [ecx + 0x141], 0x0
  s1[0x154] = 0;                                              // 0x453b6b: mov byte [ecx + 0x154], 0x0
  s1[0x167] = 0;                                              // 0x453b72: mov byte [ecx + 0x167], 0x0
  s1[0x12] = 0;                                               // 0x453b79: mov byte [ecx + 0x12], 0x0
  s1[0x25] = 0;                                               // 0x453b7d: mov byte [ecx + 0x25], 0x0
  s1[0x38] = 0;                                               // 0x453b81: mov byte [ecx + 0x38], 0x0
  s1[0x4b] = 0;                                               // 0x453b85: mov byte [ecx + 0x4b], 0x0
  s1[0x5e] = 0;                                               // 0x453b89: mov byte [ecx + 0x5e], 0x0
  s1[0x71] = 0;                                               // 0x453b8d: mov byte [ecx + 0x71], 0x0
  s1[0x84] = 0;                                               // 0x453b91: mov byte [ecx + 0x84], 0x0
  s1[0x97] = 0;                                               // 0x453b98: mov byte [ecx + 0x97], 0x0
  s1[0xaa] = 0;                                               // 0x453b9f: mov byte [ecx + 0xaa], 0x0
  s1[0xbd] = 0;                                               // 0x453ba6: mov byte [ecx + 0xbd], 0x0
  s1[0xd0] = 0;                                               // 0x453bad: mov byte [ecx + 0xd0], 0x0
  s1[0xe3] = 0;                                               // 0x453bb4: mov byte [ecx + 0xe3], 0x0
  s1[0xf6] = 0;                                               // 0x453bbb: mov byte [ecx + 0xf6], 0x0
  s1[0x109] = 0;                                              // 0x453bc2: mov byte [ecx + 0x109], 0x0
  s1[0x11c] = 0;                                              // 0x453bc9: mov byte [ecx + 0x11c], 0x0
  s1[0x12f] = 0;                                              // 0x453bd0: mov byte [ecx + 0x12f], 0x0
  s1[0x142] = 0;                                              // 0x453bd7: mov byte [ecx + 0x142], 0x0
  s1[0x155] = 0;                                              // 0x453bde: mov byte [ecx + 0x155], 0x0
  s1[0x168] = 0;                                              // 0x453be5: mov byte [ecx + 0x168], 0x0
  return eax;                                                 // 0x453bf0: pop edi/esi/ebx; leave; ret (eax = flag of the last test, stored at s1[0x108])
}
