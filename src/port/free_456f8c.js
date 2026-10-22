// free_456f8c.js — free functions (no owning class per _owners_final.json), batch B_456f8c.
// Strict port of: sub_456f8c.
//
// Representations used in this file (_conventions.md §12b):
//  - s1 is a uint8 grid passed as a byte typed array (Uint8Array or a subarray of one); `s1[k]` is C `s1[k]`.
//    Only caller: sub_447870 @0x4478cb..0x4478d3 (push edi; push 0x4e3058; push ebx; call; add esp later at
//    0x4478e4), so s0 = sub_447870's arg1 (ebx), s1 = G.data_4e3058 (_globals.md 0x4e3058: uint8[31*31] scratch
//    grid) and s2 = sub_447870's arg3 (edi), a packed (x | y << 16) cell coordinate.
//  - The function fills s1[0..0x50] as a 9x9 window centred on (x, y): s1[(dy + 4) * 9 + (dx + 4)].
// cdecl (plain `ret` at 0x457d78, caller cleanup; _abi.json params [s0, s1, s2], s2 packed): s0 = world object
// ([ebp+8] → esi), s1 = byte grid ([ebp+0xc] → edi), s2 = packed cell (word [ebp+0x10] = x, word [ebp+0x12] = y).
// Straight-line code: 36 constant-zero byte stores and 45 identical probe blocks. Each probe block builds the
// dword local [ebp-0x34] from two word stores (low word = x + dx, high word = y + dy; every block writes both
// words, checked mechanically over 0x456f8c..0x457d78), then:
//   eax = sub_43bfb0(esi, [ebp-0x34]); if eax == 0 → al = 0, else
//   eax = sub_43ab00(esi, [ebp-0x34]); obj = esi->vtable[0x4](esi, eax); al = obj->vtable[0x168](obj) != 0,
// and stores al to s1[(dy + 4) * 9 + (dx + 4)]. The 16-bit coordinate arithmetic (add/inc/dec on ax/dx/bx) is
// truncated by pack16. The x ± k / y ± k values below were traced mechanically through the cached-register
// temporaries [ebp-0x30], [ebp-0x28], [ebp-0x24], [ebp-0x20], [ebp-0x1c], [ebp-0x18], [ebp-0x14], [ebp-0x10],
// [ebp-0xc], [ebp-0x8], [ebp-0x4] and bx (= y - 2, 0x456fc9..0x456fcd); only their low words are ever used.
// Returns eax as left by the last block (0 or 1, the value stored to s1[0x3d]).
// <imports>
import { hi16s, lo16s, pack16 } from "../runtime/mem.js";
import { sub_43ab00, sub_43bfb0 } from "./classes.ts";
// </imports>

// Port of sub_456f8c — PseudoC-result/sub_456f8c.c; ghidra fcn.00456f8c.c; disasm 0x456f8c
export function sub_456f8c(s0, s1, s2) {
  const esi = s0; // 0x456f93: mov esi, [ebp+8]
  // 0x456f96: mov edi, [ebp+0xc] (edi = s1)
  const x = lo16s(s2); // word [ebp+0x10]
  const y = hi16s(s2); // word [ebp+0x12]
  let var_34 = 0; // dword [ebp-0x34]; both words are written before its first use
  let eax;
  let obj;
  eax = 0; // 0x456f99: xor eax, eax
  s1[0x0] = eax; // 0x456f9d: mov byte ptr [edi + 0x0], al
  s1[0x9] = eax; // 0x456f9f: mov byte ptr [edi + 0x9], al
  s1[0x12] = eax; // 0x456fa2: mov byte ptr [edi + 0x12], al
  s1[0x1b] = eax; // 0x456fa5: mov byte ptr [edi + 0x1b], al
  s1[0x24] = eax; // 0x456fa8: mov byte ptr [edi + 0x24], al
  s1[0x2d] = eax; // 0x456fab: mov byte ptr [edi + 0x2d], al
  s1[0x36] = eax; // 0x456fae: mov byte ptr [edi + 0x36], al
  s1[0x3f] = eax; // 0x456fb1: mov byte ptr [edi + 0x3f], al
  s1[0x48] = eax; // 0x456fb4: mov byte ptr [edi + 0x48], al
  s1[0x1] = eax; // 0x456fb7: mov byte ptr [edi + 0x1], al
  s1[0xa] = eax; // 0x456fba: mov byte ptr [edi + 0xa], al
  var_34 = pack16(x - 3, y - 2); // 0x456fc5: word [ebp-0x34] = x - 3; 0x456fd1: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x456fd5..0x456fdd: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x456fe2: test eax, eax; je 0x457006
    eax = sub_43ab00(esi, var_34); // 0x456fe6..0x456feb: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x456ff0..0x456ff5: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x456ff8..0x456ffc: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457002..0x45700a: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457006: xor eax, eax
  }
  s1[0x13] = eax; // 0x457011: mov byte ptr [edi + 0x13], al
  var_34 = pack16(x - 3, y - 1); // 0x457017: word [ebp-0x34] = x - 3; 0x457021: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x457025..0x45702d: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457032: test eax, eax; je 0x457056
    eax = sub_43ab00(esi, var_34); // 0x457036..0x45703b: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457040..0x457045: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457048..0x45704c: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457052..0x45705a: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457056: xor eax, eax
  }
  s1[0x1c] = eax; // 0x457061: mov byte ptr [edi + 0x1c], al
  var_34 = pack16(x - 3, y); // 0x457067: word [ebp-0x34] = x - 3; 0x45706f: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457073..0x457078: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45707d: test eax, eax; je 0x4570a1
    eax = sub_43ab00(esi, var_34); // 0x457081..0x457086: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45708b..0x457090: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457093..0x457097: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45709d..0x4570a5: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4570a1: xor eax, eax
  }
  s1[0x25] = eax; // 0x4570ac: mov byte ptr [edi + 0x25], al
  var_34 = pack16(x - 3, y + 1); // 0x4570b2: word [ebp-0x34] = x - 3; 0x4570bc: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x4570c0..0x4570c8: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4570cd: test eax, eax; je 0x4570f1
    eax = sub_43ab00(esi, var_34); // 0x4570d1..0x4570d6: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4570db..0x4570e0: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4570e3..0x4570e7: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4570ed..0x4570f5: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4570f1: xor eax, eax
  }
  s1[0x2e] = eax; // 0x4570fc: mov byte ptr [edi + 0x2e], al
  var_34 = pack16(x - 3, y + 2); // 0x457102: word [ebp-0x34] = x - 3; 0x45710e: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x457112..0x45711a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45711f: test eax, eax; je 0x457143
    eax = sub_43ab00(esi, var_34); // 0x457123..0x457128: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45712d..0x457132: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457135..0x457139: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45713f..0x457147: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457143: xor eax, eax
  }
  s1[0x37] = eax; // 0x45714e: mov byte ptr [edi + 0x37], al
  s1[0x40] = 0; // 0x457151: mov byte ptr [edi + 0x40], 0x0
  s1[0x49] = 0; // 0x457155: mov byte ptr [edi + 0x49], 0x0
  s1[0x2] = 0; // 0x457159: mov byte ptr [edi + 0x2], 0x0
  var_34 = pack16(x - 2, y - 3); // 0x457165: word [ebp-0x34] = x - 2; 0x457171: word [ebp-0x32] = y - 3
  eax = sub_43bfb0(esi, var_34); // 0x457175..0x457180: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457185: test eax, eax; je 0x4571a9
    eax = sub_43ab00(esi, var_34); // 0x457189..0x45718e: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457193..0x457198: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45719b..0x45719f: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4571a5..0x4571ad: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4571a9: xor eax, eax
  }
  s1[0xb] = eax; // 0x4571b4: mov byte ptr [edi + 0xb], al
  var_34 = pack16(x - 2, y - 2); // 0x4571ba: word [ebp-0x34] = x - 2; 0x4571be: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x4571c2..0x4571c7: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4571cc: test eax, eax; je 0x4571f0
    eax = sub_43ab00(esi, var_34); // 0x4571d0..0x4571d5: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4571da..0x4571df: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4571e2..0x4571e6: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4571ec..0x4571f4: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4571f0: xor eax, eax
  }
  s1[0x14] = eax; // 0x4571fb: mov byte ptr [edi + 0x14], al
  var_34 = pack16(x - 2, y - 1); // 0x457201: word [ebp-0x34] = x - 2; 0x457208: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x45720c..0x457211: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457216: test eax, eax; je 0x45723a
    eax = sub_43ab00(esi, var_34); // 0x45721a..0x45721f: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457224..0x457229: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45722c..0x457230: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457236..0x45723e: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45723a: xor eax, eax
  }
  s1[0x1d] = eax; // 0x457245: mov byte ptr [edi + 0x1d], al
  var_34 = pack16(x - 2, y); // 0x45724b: word [ebp-0x34] = x - 2; 0x457253: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457257..0x45725c: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457261: test eax, eax; je 0x457285
    eax = sub_43ab00(esi, var_34); // 0x457265..0x45726a: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45726f..0x457274: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457277..0x45727b: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457281..0x457289: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457285: xor eax, eax
  }
  s1[0x26] = eax; // 0x457290: mov byte ptr [edi + 0x26], al
  var_34 = pack16(x - 2, y + 1); // 0x457296: word [ebp-0x34] = x - 2; 0x45729d: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x4572a1..0x4572a6: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4572ab: test eax, eax; je 0x4572cf
    eax = sub_43ab00(esi, var_34); // 0x4572af..0x4572b4: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4572b9..0x4572be: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4572c1..0x4572c5: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4572cb..0x4572d3: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4572cf: xor eax, eax
  }
  s1[0x2f] = eax; // 0x4572da: mov byte ptr [edi + 0x2f], al
  var_34 = pack16(x - 2, y + 2); // 0x4572e0: word [ebp-0x34] = x - 2; 0x4572e7: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x4572eb..0x4572f0: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4572f5: test eax, eax; je 0x457319
    eax = sub_43ab00(esi, var_34); // 0x4572f9..0x4572fe: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457303..0x457308: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45730b..0x45730f: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457315..0x45731d: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457319: xor eax, eax
  }
  s1[0x38] = eax; // 0x457324: mov byte ptr [edi + 0x38], al
  var_34 = pack16(x - 2, y + 3); // 0x45732a: word [ebp-0x34] = x - 2; 0x457336: word [ebp-0x32] = y + 3
  eax = sub_43bfb0(esi, var_34); // 0x45733a..0x457342: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457347: test eax, eax; je 0x45736b
    eax = sub_43ab00(esi, var_34); // 0x45734b..0x457350: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457355..0x45735a: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45735d..0x457361: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457367..0x45736f: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45736b: xor eax, eax
  }
  s1[0x41] = eax; // 0x457376: mov byte ptr [edi + 0x41], al
  s1[0x4a] = 0; // 0x457379: mov byte ptr [edi + 0x4a], 0x0
  s1[0x3] = 0; // 0x45737d: mov byte ptr [edi + 0x3], 0x0
  var_34 = pack16(x - 1, y - 3); // 0x457387: word [ebp-0x34] = x - 1; 0x45738e: word [ebp-0x32] = y - 3
  eax = sub_43bfb0(esi, var_34); // 0x457392..0x45739a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45739f: test eax, eax; je 0x4573c3
    eax = sub_43ab00(esi, var_34); // 0x4573a3..0x4573a8: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4573ad..0x4573b2: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4573b5..0x4573b9: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4573bf..0x4573c7: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4573c3: xor eax, eax
  }
  s1[0xc] = eax; // 0x4573ce: mov byte ptr [edi + 0xc], al
  var_34 = pack16(x - 1, y - 2); // 0x4573d4: word [ebp-0x34] = x - 1; 0x4573d8: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x4573dc..0x4573e1: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4573e6: test eax, eax; je 0x45740a
    eax = sub_43ab00(esi, var_34); // 0x4573ea..0x4573ef: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4573f4..0x4573f9: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4573fc..0x457400: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457406..0x45740e: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45740a: xor eax, eax
  }
  s1[0x15] = eax; // 0x457415: mov byte ptr [edi + 0x15], al
  var_34 = pack16(x - 1, y - 1); // 0x45741b: word [ebp-0x34] = x - 1; 0x457422: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x457426..0x45742b: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457430: test eax, eax; je 0x457454
    eax = sub_43ab00(esi, var_34); // 0x457434..0x457439: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45743e..0x457443: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457446..0x45744a: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457450..0x457458: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457454: xor eax, eax
  }
  s1[0x1e] = eax; // 0x45745f: mov byte ptr [edi + 0x1e], al
  var_34 = pack16(x - 1, y); // 0x457465: word [ebp-0x34] = x - 1; 0x45746d: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457471..0x457476: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45747b: test eax, eax; je 0x45749f
    eax = sub_43ab00(esi, var_34); // 0x45747f..0x457484: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457489..0x45748e: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457491..0x457495: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45749b..0x4574a3: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45749f: xor eax, eax
  }
  s1[0x27] = eax; // 0x4574aa: mov byte ptr [edi + 0x27], al
  var_34 = pack16(x - 1, y + 1); // 0x4574b0: word [ebp-0x34] = x - 1; 0x4574b7: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x4574bb..0x4574c0: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4574c5: test eax, eax; je 0x4574e9
    eax = sub_43ab00(esi, var_34); // 0x4574c9..0x4574ce: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4574d3..0x4574d8: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4574db..0x4574df: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4574e5..0x4574ed: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4574e9: xor eax, eax
  }
  s1[0x30] = eax; // 0x4574f4: mov byte ptr [edi + 0x30], al
  var_34 = pack16(x - 1, y + 2); // 0x4574fa: word [ebp-0x34] = x - 1; 0x457501: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x457505..0x45750a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45750f: test eax, eax; je 0x457533
    eax = sub_43ab00(esi, var_34); // 0x457513..0x457518: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45751d..0x457522: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457525..0x457529: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45752f..0x457537: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457533: xor eax, eax
  }
  s1[0x39] = eax; // 0x45753e: mov byte ptr [edi + 0x39], al
  var_34 = pack16(x - 1, y + 3); // 0x457544: word [ebp-0x34] = x - 1; 0x45754b: word [ebp-0x32] = y + 3
  eax = sub_43bfb0(esi, var_34); // 0x45754f..0x457554: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457559: test eax, eax; je 0x45757d
    eax = sub_43ab00(esi, var_34); // 0x45755d..0x457562: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457567..0x45756c: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45756f..0x457573: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457579..0x457581: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45757d: xor eax, eax
  }
  s1[0x42] = eax; // 0x457588: mov byte ptr [edi + 0x42], al
  s1[0x4b] = 0; // 0x45758b: mov byte ptr [edi + 0x4b], 0x0
  s1[0x4] = 0; // 0x45758f: mov byte ptr [edi + 0x4], 0x0
  var_34 = pack16(x, y - 3); // 0x457597: word [ebp-0x34] = x; 0x45759e: word [ebp-0x32] = y - 3
  eax = sub_43bfb0(esi, var_34); // 0x4575a2..0x4575a7: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4575ac: test eax, eax; je 0x4575d0
    eax = sub_43ab00(esi, var_34); // 0x4575b0..0x4575b5: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4575ba..0x4575bf: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4575c2..0x4575c6: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4575cc..0x4575d4: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4575d0: xor eax, eax
  }
  s1[0xd] = eax; // 0x4575db: mov byte ptr [edi + 0xd], al
  var_34 = pack16(x, y - 2); // 0x4575e2: word [ebp-0x34] = x; 0x4575e6: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x4575ea..0x4575ef: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4575f4: test eax, eax; je 0x457618
    eax = sub_43ab00(esi, var_34); // 0x4575f8..0x4575fd: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457602..0x457607: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45760a..0x45760e: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457614..0x45761c: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457618: xor eax, eax
  }
  s1[0x16] = eax; // 0x457623: mov byte ptr [edi + 0x16], al
  var_34 = pack16(x, y - 1); // 0x45762a: word [ebp-0x34] = x; 0x457631: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x457635..0x45763a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45763f: test eax, eax; je 0x457663
    eax = sub_43ab00(esi, var_34); // 0x457643..0x457648: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45764d..0x457652: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457655..0x457659: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45765f..0x457667: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457663: xor eax, eax
  }
  s1[0x1f] = eax; // 0x45766e: mov byte ptr [edi + 0x1f], al
  var_34 = pack16(x, y); // 0x457675: word [ebp-0x34] = x; 0x45767d: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457681..0x457686: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45768b: test eax, eax; je 0x4576af
    eax = sub_43ab00(esi, var_34); // 0x45768f..0x457694: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457699..0x45769e: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4576a1..0x4576a5: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4576ab..0x4576b3: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4576af: xor eax, eax
  }
  s1[0x28] = eax; // 0x4576ba: mov byte ptr [edi + 0x28], al
  var_34 = pack16(x, y + 1); // 0x4576c1: word [ebp-0x34] = x; 0x4576c8: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x4576cc..0x4576d1: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4576d6: test eax, eax; je 0x4576fa
    eax = sub_43ab00(esi, var_34); // 0x4576da..0x4576df: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4576e4..0x4576e9: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4576ec..0x4576f0: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4576f6..0x4576fe: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4576fa: xor eax, eax
  }
  s1[0x31] = eax; // 0x457705: mov byte ptr [edi + 0x31], al
  var_34 = pack16(x, y + 2); // 0x45770c: word [ebp-0x34] = x; 0x457713: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x457717..0x45771c: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457721: test eax, eax; je 0x457745
    eax = sub_43ab00(esi, var_34); // 0x457725..0x45772a: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45772f..0x457734: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457737..0x45773b: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457741..0x457749: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457745: xor eax, eax
  }
  s1[0x3a] = eax; // 0x457750: mov byte ptr [edi + 0x3a], al
  var_34 = pack16(x, y + 3); // 0x457757: word [ebp-0x34] = x; 0x45775e: word [ebp-0x32] = y + 3
  eax = sub_43bfb0(esi, var_34); // 0x457762..0x457767: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45776c: test eax, eax; je 0x457790
    eax = sub_43ab00(esi, var_34); // 0x457770..0x457775: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45777a..0x45777f: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457782..0x457786: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45778c..0x457794: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457790: xor eax, eax
  }
  s1[0x43] = eax; // 0x45779b: mov byte ptr [edi + 0x43], al
  s1[0x4c] = 0; // 0x45779e: mov byte ptr [edi + 0x4c], 0x0
  s1[0x5] = 0; // 0x4577a2: mov byte ptr [edi + 0x5], 0x0
  var_34 = pack16(x + 1, y - 3); // 0x4577ac: word [ebp-0x34] = x + 1; 0x4577b3: word [ebp-0x32] = y - 3
  eax = sub_43bfb0(esi, var_34); // 0x4577b7..0x4577bf: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4577c4: test eax, eax; je 0x4577e8
    eax = sub_43ab00(esi, var_34); // 0x4577c8..0x4577cd: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4577d2..0x4577d7: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4577da..0x4577de: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4577e4..0x4577ec: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4577e8: xor eax, eax
  }
  s1[0xe] = eax; // 0x4577f3: mov byte ptr [edi + 0xe], al
  var_34 = pack16(x + 1, y - 2); // 0x4577f9: word [ebp-0x34] = x + 1; 0x4577fd: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x457801..0x457806: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45780b: test eax, eax; je 0x45782f
    eax = sub_43ab00(esi, var_34); // 0x45780f..0x457814: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457819..0x45781e: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457821..0x457825: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45782b..0x457833: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45782f: xor eax, eax
  }
  s1[0x17] = eax; // 0x45783a: mov byte ptr [edi + 0x17], al
  var_34 = pack16(x + 1, y - 1); // 0x457840: word [ebp-0x34] = x + 1; 0x457847: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x45784b..0x457850: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457855: test eax, eax; je 0x457879
    eax = sub_43ab00(esi, var_34); // 0x457859..0x45785e: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457863..0x457868: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45786b..0x45786f: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457875..0x45787d: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457879: xor eax, eax
  }
  s1[0x20] = eax; // 0x457884: mov byte ptr [edi + 0x20], al
  var_34 = pack16(x + 1, y); // 0x45788a: word [ebp-0x34] = x + 1; 0x457892: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457896..0x45789b: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4578a0: test eax, eax; je 0x4578c4
    eax = sub_43ab00(esi, var_34); // 0x4578a4..0x4578a9: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4578ae..0x4578b3: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4578b6..0x4578ba: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4578c0..0x4578c8: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4578c4: xor eax, eax
  }
  s1[0x29] = eax; // 0x4578cf: mov byte ptr [edi + 0x29], al
  var_34 = pack16(x + 1, y + 1); // 0x4578d5: word [ebp-0x34] = x + 1; 0x4578dc: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x4578e0..0x4578e5: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4578ea: test eax, eax; je 0x45790e
    eax = sub_43ab00(esi, var_34); // 0x4578ee..0x4578f3: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4578f8..0x4578fd: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457900..0x457904: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45790a..0x457912: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x45790e: xor eax, eax
  }
  s1[0x32] = eax; // 0x457919: mov byte ptr [edi + 0x32], al
  var_34 = pack16(x + 1, y + 2); // 0x45791f: word [ebp-0x34] = x + 1; 0x457926: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x45792a..0x45792f: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457934: test eax, eax; je 0x457958
    eax = sub_43ab00(esi, var_34); // 0x457938..0x45793d: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457942..0x457947: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x45794a..0x45794e: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457954..0x45795c: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457958: xor eax, eax
  }
  s1[0x3b] = eax; // 0x457963: mov byte ptr [edi + 0x3b], al
  var_34 = pack16(x + 1, y + 3); // 0x457969: word [ebp-0x34] = x + 1; 0x457970: word [ebp-0x32] = y + 3
  eax = sub_43bfb0(esi, var_34); // 0x457974..0x457979: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x45797e: test eax, eax; je 0x4579a2
    eax = sub_43ab00(esi, var_34); // 0x457982..0x457987: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x45798c..0x457991: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457994..0x457998: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x45799e..0x4579a6: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4579a2: xor eax, eax
  }
  s1[0x44] = eax; // 0x4579ad: mov byte ptr [edi + 0x44], al
  s1[0x4d] = 0; // 0x4579b0: mov byte ptr [edi + 0x4d], 0x0
  s1[0x6] = 0; // 0x4579b4: mov byte ptr [edi + 0x6], 0x0
  var_34 = pack16(x + 2, y - 3); // 0x4579c0: word [ebp-0x34] = x + 2; 0x4579c7: word [ebp-0x32] = y - 3
  eax = sub_43bfb0(esi, var_34); // 0x4579cb..0x4579d3: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x4579d8: test eax, eax; je 0x4579fc
    eax = sub_43ab00(esi, var_34); // 0x4579dc..0x4579e1: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x4579e6..0x4579eb: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x4579ee..0x4579f2: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x4579f8..0x457a00: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x4579fc: xor eax, eax
  }
  s1[0xf] = eax; // 0x457a07: mov byte ptr [edi + 0xf], al
  var_34 = pack16(x + 2, y - 2); // 0x457a0d: word [ebp-0x34] = x + 2; 0x457a11: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x457a15..0x457a1a: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457a1f: test eax, eax; je 0x457a43
    eax = sub_43ab00(esi, var_34); // 0x457a23..0x457a28: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457a2d..0x457a32: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457a35..0x457a39: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457a3f..0x457a47: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457a43: xor eax, eax
  }
  s1[0x18] = eax; // 0x457a4e: mov byte ptr [edi + 0x18], al
  var_34 = pack16(x + 2, y - 1); // 0x457a54: word [ebp-0x34] = x + 2; 0x457a5b: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x457a5f..0x457a64: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457a69: test eax, eax; je 0x457a8d
    eax = sub_43ab00(esi, var_34); // 0x457a6d..0x457a72: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457a77..0x457a7c: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457a7f..0x457a83: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457a89..0x457a91: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457a8d: xor eax, eax
  }
  s1[0x21] = eax; // 0x457a98: mov byte ptr [edi + 0x21], al
  var_34 = pack16(x + 2, y); // 0x457a9e: word [ebp-0x34] = x + 2; 0x457aa6: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457aaa..0x457aaf: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457ab4: test eax, eax; je 0x457ad8
    eax = sub_43ab00(esi, var_34); // 0x457ab8..0x457abd: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457ac2..0x457ac7: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457aca..0x457ace: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457ad4..0x457adc: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457ad8: xor eax, eax
  }
  s1[0x2a] = eax; // 0x457ae3: mov byte ptr [edi + 0x2a], al
  var_34 = pack16(x + 2, y + 1); // 0x457ae9: word [ebp-0x34] = x + 2; 0x457af0: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x457af4..0x457af9: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457afe: test eax, eax; je 0x457b22
    eax = sub_43ab00(esi, var_34); // 0x457b02..0x457b07: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457b0c..0x457b11: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457b14..0x457b18: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457b1e..0x457b26: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457b22: xor eax, eax
  }
  s1[0x33] = eax; // 0x457b2d: mov byte ptr [edi + 0x33], al
  var_34 = pack16(x + 2, y + 2); // 0x457b33: word [ebp-0x34] = x + 2; 0x457b3a: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x457b3e..0x457b43: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457b48: test eax, eax; je 0x457b6c
    eax = sub_43ab00(esi, var_34); // 0x457b4c..0x457b51: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457b56..0x457b5b: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457b5e..0x457b62: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457b68..0x457b70: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457b6c: xor eax, eax
  }
  s1[0x3c] = eax; // 0x457b77: mov byte ptr [edi + 0x3c], al
  var_34 = pack16(x + 2, y + 3); // 0x457b7d: word [ebp-0x34] = x + 2; 0x457b84: word [ebp-0x32] = y + 3
  eax = sub_43bfb0(esi, var_34); // 0x457b88..0x457b8d: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457b92: test eax, eax; je 0x457bb6
    eax = sub_43ab00(esi, var_34); // 0x457b96..0x457b9b: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457ba0..0x457ba5: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457ba8..0x457bac: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457bb2..0x457bba: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457bb6: xor eax, eax
  }
  s1[0x45] = eax; // 0x457bc1: mov byte ptr [edi + 0x45], al
  s1[0x4e] = 0; // 0x457bc4: mov byte ptr [edi + 0x4e], 0x0
  s1[0x7] = 0; // 0x457bc8: mov byte ptr [edi + 0x7], 0x0
  s1[0x10] = 0; // 0x457bcc: mov byte ptr [edi + 0x10], 0x0
  var_34 = pack16(x + 3, y - 2); // 0x457bd8: word [ebp-0x34] = x + 3; 0x457bdc: word [ebp-0x32] = y - 2
  eax = sub_43bfb0(esi, var_34); // 0x457be0..0x457be8: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457bed: test eax, eax; je 0x457c11
    eax = sub_43ab00(esi, var_34); // 0x457bf1..0x457bf6: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457bfb..0x457c00: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457c03..0x457c07: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457c0d..0x457c15: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457c11: xor eax, eax
  }
  s1[0x19] = eax; // 0x457c1c: mov byte ptr [edi + 0x19], al
  var_34 = pack16(x + 3, y - 1); // 0x457c22: word [ebp-0x34] = x + 3; 0x457c29: word [ebp-0x32] = y - 1
  eax = sub_43bfb0(esi, var_34); // 0x457c2d..0x457c32: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457c37: test eax, eax; je 0x457c5b
    eax = sub_43ab00(esi, var_34); // 0x457c3b..0x457c40: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457c45..0x457c4a: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457c4d..0x457c51: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457c57..0x457c5f: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457c5b: xor eax, eax
  }
  s1[0x22] = eax; // 0x457c66: mov byte ptr [edi + 0x22], al
  var_34 = pack16(x + 3, y); // 0x457c6c: word [ebp-0x34] = x + 3; 0x457c74: word [ebp-0x32] = y
  eax = sub_43bfb0(esi, var_34); // 0x457c78..0x457c7d: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457c82: test eax, eax; je 0x457ca6
    eax = sub_43ab00(esi, var_34); // 0x457c86..0x457c8b: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457c90..0x457c95: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457c98..0x457c9c: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457ca2..0x457caa: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457ca6: xor eax, eax
  }
  s1[0x2b] = eax; // 0x457cb1: mov byte ptr [edi + 0x2b], al
  var_34 = pack16(x + 3, y + 1); // 0x457cb7: word [ebp-0x34] = x + 3; 0x457cbe: word [ebp-0x32] = y + 1
  eax = sub_43bfb0(esi, var_34); // 0x457cc2..0x457cc7: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457ccc: test eax, eax; je 0x457cf0
    eax = sub_43ab00(esi, var_34); // 0x457cd0..0x457cd5: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457cda..0x457cdf: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457ce2..0x457ce6: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457cec..0x457cf4: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457cf0: xor eax, eax
  }
  s1[0x34] = eax; // 0x457cfb: mov byte ptr [edi + 0x34], al
  var_34 = pack16(x + 3, y + 2); // 0x457d01: word [ebp-0x34] = x + 3; 0x457d08: word [ebp-0x32] = y + 2
  eax = sub_43bfb0(esi, var_34); // 0x457d0c..0x457d11: push dword [ebp-0x34]; ecx = esi; call 0x43bfb0 (ret 4)
  if (eax !== 0) { // 0x457d16: test eax, eax; je 0x457d3a
    eax = sub_43ab00(esi, var_34); // 0x457d1a..0x457d1f: push dword [ebp-0x34]; ecx = esi; call 0x43ab00 (ret 4)
    obj = esi.getObjectById(eax); // 0x457d24..0x457d29: push eax; ecx = esi; call [vtable + 0x4]
    eax = obj.isSeeThrough(); // 0x457d2c..0x457d30: ecx = eax; call [vtable + 0x168]
    eax = eax !== 0 ? 1 : 0; // 0x457d36..0x457d3e: test eax, eax; jne -> mov eax, 0x1; else xor eax, eax
  } else {
    eax = 0; // 0x457d3a: xor eax, eax
  }
  s1[0x3d] = eax; // 0x457d45: mov byte ptr [edi + 0x3d], al
  s1[0x46] = 0; // 0x457d48: mov byte ptr [edi + 0x46], 0x0
  s1[0x4f] = 0; // 0x457d4c: mov byte ptr [edi + 0x4f], 0x0
  s1[0x8] = 0; // 0x457d50: mov byte ptr [edi + 0x8], 0x0
  s1[0x11] = 0; // 0x457d54: mov byte ptr [edi + 0x11], 0x0
  s1[0x1a] = 0; // 0x457d58: mov byte ptr [edi + 0x1a], 0x0
  s1[0x23] = 0; // 0x457d5c: mov byte ptr [edi + 0x23], 0x0
  s1[0x2c] = 0; // 0x457d60: mov byte ptr [edi + 0x2c], 0x0
  s1[0x35] = 0; // 0x457d64: mov byte ptr [edi + 0x35], 0x0
  s1[0x3e] = 0; // 0x457d68: mov byte ptr [edi + 0x3e], 0x0
  s1[0x47] = 0; // 0x457d6c: mov byte ptr [edi + 0x47], 0x0
  s1[0x50] = 0; // 0x457d70: mov byte ptr [edi + 0x50], 0x0
  return eax; // 0x457d74..0x457d78: pop edi/esi/ebx; leave; ret (eax = last probe result)
}
