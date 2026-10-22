// free_440430.js — free functions (no owning class per _owners_final.json), batch B_440430.
// Strict port of: sub_440430, sub_440462, sub_440fc6, sub_4420f2, sub_442210, sub_442250, sub_442275,
// sub_4422a4, sub_4422e0, sub_442310, sub_442344, sub_442380, sub_4423c0, sub_442423, sub_442450,
// sub_4424e0, sub_442520, sub_442538, sub_442593, sub_4425f6, sub_442634, sub_442660, sub_4426d0,
// sub_442716, sub_442750.
//
// Representations used in this file (_conventions.md §12):
//  - `char*` byte pointers (Pascal-style message buffers: length byte at [0], text from [1]) are typed-array
//    views (Uint8Array/Int8Array, §12b); `p + 1` is cadd(p, 1); byte reads go through cbyte/csbyte.
//  - The `this` of sub_442450..sub_442750 is an element of the global array G.data_4a1978 (Pool8C_4a1978,
//    1000 × 0x8c, _globals.md 0x4a1978). _layouts.json lists no fields for Pool8C_4a1978 (Q6, "fields out of
//    scope"), so the fields below are named field_0xNN by byte offset (§1) with the widths the instructions use:
//    +0x64 FILE* (CRT stream object or 0), +0x68/+0x6c Pool80 element pointers (list head/tail, object or 0),
//    +0x70/+0x72/+0x74/+0x78 int16 (word inc/dec, signed jl at 0x442764), +0x76 int8 (movsx at 0x44276c),
//    +0x7c/+0x80/+0x84/+0x88 int32.
//  - Scalar out-params (`lea r,[ebp-x]; push r`) are localRef() (§4); x86 64-bit helper results are arrays
//    ([eax, edx] for sub_46caf0, [eax, edx, ebx, ecx] for sub_46cbc4 per crt.js).
//  - WSOCK32 import thunk sub_472c4a (`jmp [0x401dd4]`, crt-library.md import table: Ordinal_WSOCK32_6 =
//    getsockname) has no owner and is called by import name (as CCListCommunication_part1.js does).
// <imports>
import { G } from "../runtime/globals.js";
import { cadd, cbyte, csbyte, lo16s, localRef, ult } from "../runtime/mem.js";
import { Ordinal_WSOCK32_6 } from "../runtime/win32.js";
import { sub_442a90 } from "./Pool80_4c3c58.js";
import { sub_4427e7 } from "./Pool8C_4a1978.js";
import { sub_469274, sub_46956c, sub_46a404, sub_46ae64, sub_46af58, sub_46b05c, sub_46b174, sub_46b614, sub_46ca50, sub_46caf0, sub_46cbc4, sub_46cdc4, sub_46cdd8 } from "./crt.js";
import { sub_4403f2 } from "./free_43d879.js";
import { sub_442800, sub_442870, sub_442890, sub_4428b0, sub_4428d0, sub_442945, sub_4429e0, sub_442a30, sub_442ab2 } from "./free_4427a0.js";
// </imports>

// Port of sub_440430 — PseudoC-result/sub_440430.c; ghidra fcn.00440430.c; disasm 0x440430
// cdecl (s0 = byte buffer, s1 = count; only the low word is read @0x440438). Returns 1 if any of the first
// (int16)s1 bytes is nonzero, else 0.
export function sub_440430(s0, s1) {
  const esi = s0;                                   // 0x440435: mov esi, [ebp+8]
  const bx = lo16s(s1);                             // 0x440438: mov bx, word [ebp+0xc]
  let dx = 0;                                       // 0x44043c: xor edx, edx
  if (bx > dx) {                                    // 0x44043e..0x440441: cmp bx, dx; jle 0x44045c (signed)
    do {
      // 0x440443..0x44044a: movsx ecx, dx; cmp byte [ecx+esi], 0; je 0x440455
      if (cbyte(esi, dx) !== 0) {
        return 1;                                   // 0x44044c: mov eax, 1
      }
      dx = ((dx + 1) << 16) >> 16;                  // 0x440455: inc dx
    } while (dx < bx);                              // 0x440457..0x44045a: cmp dx, bx; jl 0x440443 (signed)
  }
  return 0;                                         // 0x44045c: xor eax, eax
}

// Port of sub_440462 — PseudoC-result/sub_440462.c; ghidra fcn.00440462.c; disasm 0x440462
// cdecl (s0 = base, s1 = pointer to five int32 exponent words, s2 = modulus). Square-and-multiply modular
// exponentiation: the 160-bit exponent is copied big-endian into a 20-byte local, its bits are recorded LSB
// first into the OPBUF byte array G.data_4a1878 (1 = multiply, 2 = square), then replayed from the last entry
// with the CRT 64-bit multiply sub_46caf0 and signed 64-bit div/mod sub_46cbc4. Returns the low dword.
// s1 is the caller's Int32Array (CCListCommunication_part1.js sub_4405f8: var_58 = new Int32Array(6)); element i
// is C ((int*)s1)[i].
export function sub_440462(s0, s1, s2) {
  const esi = s1;                                   // 0x44046b: mov esi, [ebp+0xc]
  let bx = 0;                                       // 0x44046e: xor ebx, ebx
  // [ebp-0x38..ebp-0x25]: 20-byte local exponent buffer (ebp-0x38 + 4*i + k).
  const var_38 = new Uint8Array(0x14);
  let var_24 = bx;                                  // 0x440470: mov word [ebp-0x24], bx
  do {
    const var_8 = var_24;                           // 0x440474..0x440478: movsx ecx, word [ebp-0x24]; mov [ebp-8], ecx
    const var_4 = var_8 << 2;                       // 0x44047b..0x44047e: shl ecx, 2; mov [ebp-4], ecx
    const dw = esi[var_8] | 0;                      // 0x440481..0x440483: ecx = esi + 4*i; dword [ecx]
    var_38[(var_8 << 2) + 3] = dw & 0xff;           // 0x440483..0x44048b: mov dl, [ecx]; mov [ebp+eax-0x35], dl
    var_38[(var_8 << 2) + 2] = (dw & 0xff00) >>> 8; // 0x44048f..0x44049a: and 0xff00; shr 8; [ebp+eax-0x36]
    var_38[(var_8 << 2) + 1] = (dw & 0xff0000) >>> 16; // 0x44049e..0x4404a9: and 0xff0000; shr 0x10; [ebp+eax-0x37]
    var_38[var_4] = ((dw & 0xff000000) >>> 24) & 0xff; // 0x4404ad..0x4404bb: and 0xff000000; shr 0x18; [ebp+edx-0x38]
    var_24 = ((var_24 + 1) << 16) >> 16;            // 0x4404bf: inc word [ebp-0x24]
  } while (ult(var_24 & 0xffff, 5));                // 0x4404c3..0x4404c8: cmp word [ebp-0x24], 5; jb (unsigned)
  // 0x4404ca..0x4404db: push 0x14; push &[ebp-0x38]; call sub_440430; add esp, 8; test ax, ax; jne 0x440518
  let ax = sub_440430(var_38, 0x14);
  while ((ax & 0xffff) !== 0) {
    // 0x440518: test byte [ebp-0x25], 1 (last byte of the buffer = exponent LSB)
    if ((var_38[0x13] & 0x1) !== 0) {
      G.data_4a1878[bx] = 0x1;                      // 0x44051e..0x440521: movsx eax, bx; mov byte [eax+0x4a1878], 1
      bx = ((bx + 1) << 16) >> 16;                  // 0x440528: inc bx
      var_38[0x13] = var_38[0x13] & 0xfe;           // 0x44052a: and byte [ebp-0x25], -2
    } else {
      G.data_4a1878[bx] = 0x2;                      // 0x440530..0x440533: mov byte [eax+0x4a1878], 2
      bx = ((bx + 1) << 16) >> 16;                  // 0x44053a: inc bx
      sub_4403f2(var_38, 0x14);                     // 0x44053c..0x440547: push 0x14; push &[ebp-0x38]; call sub_4403f2
    }
    if (bx >= 0x100) {                              // 0x44054a..0x44054f: cmp bx, 0x100; jl 0x440565 (signed)
      sub_46cdc4(0x48d638);                         // 0x440551..0x440556: push 0x48d638 ("OPBUF exceeded.\n"); call printf
      sub_46ca50(1);                                // 0x44055b..0x440562: push 1; call exit; add esp, 8
    }
    // 0x440565..0x440576: push 0x14; push &[ebp-0x38]; call sub_440430; add esp, 8; test ax, ax; jne 0x440518
    ax = sub_440430(var_38, 0x14);
  }
  // 0x4404dd..0x4404fe: 64-bit locals result = 1, base = (uint32)s0, modulus = (uint32)s2
  let var_20 = 0x1;                                 // 0x4404dd: mov dword [ebp-0x20], 1
  let var_1c = 0x0;                                 // 0x4404e4: mov dword [ebp-0x1c], 0
  const var_18 = s0 | 0;                            // 0x4404eb..0x4404f0: mov eax, [ebp+8]; mov [ebp-0x18], eax
  const var_14 = 0;                                 // 0x4404ee..0x4404f3: xor ecx, ecx; mov [ebp-0x14], ecx
  const var_10 = s2 | 0;                            // 0x4404f6..0x4404fb: mov eax, [ebp+0x10]; mov [ebp-0x10], eax
  const var_c = 0;                                  // 0x4404f9..0x4404fe: xor ecx, ecx; mov [ebp-0xc], ecx
  // 0x440501..0x44050c: mov eax, ebx; dec ax; mov word [ebp-0x24], ax; cmp ax, cx; jns 0x44057d
  var_24 = ((bx - 1) << 16) >> 16;
  if (var_24 >= 0) {
    do {
      // 0x44057d..0x440588: movsx eax, word [ebp-0x24]; cmp byte [eax+0x4a1878], 1; jne 0x4405ba
      if (G.data_4a1878[var_24] === 0x1) {
        // 0x44058a..0x44059e: ecx = [ebp-0x14]; ebx = [ebp-0x18]; eax = [ebp-0x20]; edx = [ebp-0x1c];
        // call __LMUL (result * base); [ebp-0x20] = eax; [ebp-0x1c] = edx
        const m = sub_46caf0(var_14, var_1c, var_20, var_18);
        var_20 = m[0];
        var_1c = m[1];
        // 0x4405a1..0x4405b5: ecx = [ebp-0xc]; ebx = [ebp-0x10]; eax = [ebp-0x20]; edx = [ebp-0x1c];
        // call __LDIV; [ebp-0x20] = ebx (remainder lo); [ebp-0x1c] = ecx (remainder hi)
        const d = sub_46cbc4(var_c, var_1c, var_20, var_10);
        var_20 = d[2];
        var_1c = d[3];
      } else {
        // 0x4405ba..0x4405ce: ecx = [ebp-0x1c]; ebx = [ebp-0x20]; eax = [ebp-0x20]; edx = [ebp-0x1c];
        // call __LMUL (result * result); [ebp-0x20] = eax; [ebp-0x1c] = edx
        const m = sub_46caf0(var_1c, var_1c, var_20, var_20);
        var_20 = m[0];
        var_1c = m[1];
        // 0x4405d1..0x4405e5: ecx = [ebp-0xc]; ebx = [ebp-0x10]; eax/edx = result; call __LDIV;
        // [ebp-0x20] = ebx; [ebp-0x1c] = ecx
        const d = sub_46cbc4(var_c, var_1c, var_20, var_10);
        var_20 = d[2];
        var_1c = d[3];
      }
      var_24 = ((var_24 - 1) << 16) >> 16;          // 0x4405e8: dec word [ebp-0x24]
    } while (var_24 >= 0);                          // 0x4405ec..0x4405f1: cmp word [ebp-0x24], 0; jns 0x44057d
  }
  return var_20;                                    // 0x44050e: mov eax, [ebp-0x20]
}

// Port of sub_440fc6 — PseudoC-result/sub_440fc6.c; ghidra fcn.00440fc6.c (absent); disasm 0x440fc6
// No direct call site; ecx read before write -> ecx param (_abi.md Q10). Class of ecx unknown (unreferenced
// function located between CCListCommunication methods); field named by offset (§1).
export function sub_440fc6(ecx) {
  const var_4 = ecx;                                // 0x440fca: mov [ebp-4], ecx
  // 0x440fd0..0x440fd9: cmp dword [eax+0x118], 1; sbb eax, eax; inc eax  ->  field != 0 ? 1 : 0
  // CF = 1 only for 0; +0x118 is a ptr/HANDLE (_layouts.json CCListCommunication 0x118), so no >>> 0 coercion (§4)
  const cf = var_4.field_0x118 === 0 ? 1 : 0;
  return (-cf + 1) | 0;
}

// Port of sub_4420f2 — PseudoC-result/sub_4420f2.c; ghidra fcn.004420f2.c (absent); disasm 0x4420f2
// No direct call site; ecx read before write -> ecx param (_abi.md Q10). `ret 8`. Calls the WSOCK32 #6
// (getsockname) import thunk sub_472c4a with (this->field_0x0, s0, &s1) — the third argument is the address
// of this function's own second stack argument (lea eax, [ebp+0xc]).
export function sub_4420f2(ecx, s0, s1) {
  const var_4 = ecx;                                // 0x4420f6: mov [ebp-4], ecx
  const var_s1 = localRef(s1);                      // 0x4420f9: lea eax, [ebp+0xc] (address of the s1 slot)
  // 0x4420fc..0x442105: push eax; push [ebp+8]; push [this]; call sub_472c4a (thunk → WSOCK32 #6 getsockname)
  Ordinal_WSOCK32_6(var_4.field_0x0, s0, var_s1);
  // _abi.json returns "none"; in the instructions eax still holds the getsockname result here (abi_notes).
  return; // eax not set: original returns caller's stale eax
}

// Port of sub_442210 — PseudoC-result/sub_442210.c; ghidra fcn.00442210.c; disasm 0x442210
// cdecl (s0 = Pascal string). NUL-terminates the text at s0[1 + (signed)s0[0]], sscanf("%d") it; returns the
// low word (zero-extended) on success, else 0.
export function sub_442210(s0) {
  // 0x442213..0x442217: push eax (local dword [ebp-4]); xor eax, eax; mov word [ebp-4], ax.
  // The upper word of the local is the caller's stale eax; "%d" overwrites the whole dword on success, and the
  // local is only read on success, so the stale half is never observed.
  const var_4 = localRef(0);
  const ebx = cadd(s0, 1);                          // 0x44221b..0x44221e: ebx = s0; inc ebx
  const ecx = csbyte(s0, 0);                        // 0x44221f..0x442222: movsx ecx, byte [s0]
  // 0x442225: mov byte [ebx+ecx], al (al = 0). ebx = s0 + 1, so the target is byte (1 + ecx) of s0.
  // A length byte of 0xff (ecx = -1) hits s0[0] itself. A length byte in 0x80..0xfe is sign-extended, so
  // the original writes before s0, which a byte view cannot represent (§12b).
  if (ecx < -1) {
    throw new Error('sub_442210: write before the start of s0 (UNVERIFIED, §12b)');
  }
  // Here ecx is -1..0x7f, so the target is s0[0..0x80]. Both callers pass 0x100-byte stack receive buffers
  // (sub_444de7 [ebp-0x118] @0x444e2a; sub_442960 @0x44296b, whose only caller 0x44528b passes sub_445098's
  // [ebp-0x108]), so this store is always inside the buffer.
  cadd(s0, 0)[1 + ecx] = 0;
  // 0x442228..0x442237: lea ecx, [ebp-4]; push ecx; push 0x48d6c0 ("%d"); push ebx; call sscanf; add esp, 0xc
  const eax = sub_46a404(ebx, 0x48d6c0, var_4);
  if (eax !== 0x1) {                                // 0x44223a..0x442242: cmp eax, 1; mov eax, 0; jne 0x442248
    return 0;
  }
  return var_4.get() & 0xffff;                      // 0x442244: mov ax, word [ebp-4] (upper eax = 0)
}

// Port of sub_442250 — PseudoC-result/sub_442250.c; ghidra fcn.00442250.c (absent); disasm 0x442250
// cdecl (s0 = char buffer, s1 = int16 value). sprintf(s0, "%d", (int16)s1); returns strlen(s0).
export function sub_442250(s0, s1) {
  // 0x442253..0x442265: movsx eax, word [ebp+0xc]; push eax; push 0x48d6c0 ("%d"); push [ebp+8]; call sprintf
  sub_46956c(s0, 0x48d6c0, lo16s(s1));
  // 0x442268..0x442270: push [ebp+8]; call strlen; add esp, 4
  return sub_469274(s0);                            // eax = strlen result
}

// Port of sub_442275 — PseudoC-result/sub_442275.c; ghidra fcn.00442275.c; disasm 0x442275
// cdecl (s0 = Pascal string). sscanf(s0 + 1, "%*d %*d %d", &local); returns the low byte (zero-extended) on
// success, else 0.
export function sub_442275(s0) {
  // 0x442278: push eax (local dword [ebp-4], uninitialised; only read after sscanf assigned it)
  const var_4 = localRef(0);
  // 0x442279..0x44228c: lea eax, [ebp-4]; push eax; push 0x48d6c3 ("%*d %*d %d"); eax = s0 + 1; push eax;
  // call sscanf; add esp, 0xc
  const eax = sub_46a404(cadd(s0, 1), 0x48d6c3, var_4);
  if (eax !== 0x1) {                                // 0x44228f..0x44229b: mov ecx, 1; cmp eax, ecx; mov eax, 0; jne
    return 0;
  }
  return var_4.get() & 0xff;                        // 0x44229d: mov al, byte [ebp-4] (upper eax = 0)
}

// Port of sub_4422a4 — PseudoC-result/sub_4422a4.c; ghidra fcn.004422a4.c; disasm 0x4422a4
// cdecl (s0 = Pascal buffer, s1 = int32, s2 = int16). sprintf(s0 + 1, "%d %ld %d\n", 7, s1, (int16)s2);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
export function sub_4422a4(s0, s1, s2) {
  const ebx = s0;                                   // 0x4422a9: mov ebx, [ebp+8]
  const var_4 = cadd(ebx, 1);                       // 0x4422bb..0x4422bf: lea eax, [ebx+1]; mov [ebp-4], eax
  // 0x4422ac..0x4422c2: push (int16)s2; push s1; push 7; push 0x48d6ce ("%d %ld %d\n"); push eax; call sprintf
  sub_46956c(var_4, 0x48d6ce, 0x7, s1, lo16s(s2));
  const eax = sub_469274(var_4);                    // 0x4422c7..0x4422cb: push [ebp-4]; call strlen
  ebx[0] = eax & 0xff;                              // 0x4422d0: mov byte [ebx], al
  return eax;                                       // 0x4422d2..0x4422d9: add esp, 0x18; eax = strlen result
}

// Port of sub_4422e0 — PseudoC-result/sub_4422e0.c; ghidra fcn.004422e0.c; disasm 0x4422e0
// cdecl (s0 = Pascal string, s1/s2 = out-pointers from the caller). sscanf(s0 + 1, "%*d %d %ld", s1, s2);
// returns 0 if both were assigned, else -1.
export function sub_4422e0(s0, s1, s2) {
  // 0x4422e3..0x4422f8: push [ebp+0x10]; push [ebp+0xc]; push 0x48d6d9 ("%*d %d %ld"); eax = s0 + 1; push eax;
  // call sscanf; add esp, 0x10
  const eax = sub_46a404(cadd(s0, 1), 0x48d6d9, s1, s2);
  if (eax !== 0x2) {                                // 0x4422fb..0x442303: cmp eax, 2; mov eax, -1; jne 0x442307
    return -1;
  }
  return 0;                                         // 0x442305: xor eax, eax
}

// Port of sub_442310 — PseudoC-result/sub_442310.c; ghidra fcn.00442310.c; disasm 0x442310
// cdecl (s0 = Pascal buffer, s1 = int8 value). sprintf(s0 + 1, "%d %d\n", 5, (int8)s1);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
export function sub_442310(s0, s1) {
  const ebx = s0;                                   // 0x442315: mov ebx, [ebp+8]
  const eax_1 = (((s1 << 24) >> 24) << 16) >> 16;   // 0x442318..0x44231c: movsx eax, byte [ebp+0xc]; cwde
  const var_4 = cadd(ebx, 1);                       // 0x442325..0x442329: lea eax, [ebx+1]; mov [ebp-4], eax
  // 0x44231d..0x44232c: push eax_1; push 5; push 0x48d6e4 ("%d %d\n"); push ebx+1; call sprintf
  sub_46956c(var_4, 0x48d6e4, 0x5, eax_1);
  const eax = sub_469274(var_4);                    // 0x442331..0x442335: push [ebp-4]; call strlen
  ebx[0] = eax & 0xff;                              // 0x44233a: mov byte [ebx], al
  return eax;                                       // 0x44233c..0x442343: add esp, 0x14; eax = strlen result
}

// Port of sub_442344 — PseudoC-result/sub_442344.c; ghidra fcn.00442344.c; disasm 0x442344
// cdecl (s0 = Pascal buffer, s1/s2 = int16 values). sprintf(s0 + 1, "%d %d %d\n", 2, (int16)s1, (int16)s2);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
export function sub_442344(s0, s1, s2) {
  const ebx = s0;                                   // 0x442349: mov ebx, [ebp+8]
  const var_4 = cadd(ebx, 1);                       // 0x44235d..0x442361: lea eax, [ebx+1]; mov [ebp-4], eax
  // 0x44234c..0x442364: push (int16)s2; push (int16)s1; push 2; push 0x48d6eb ("%d %d %d\n"); push ebx+1;
  // call sprintf
  sub_46956c(var_4, 0x48d6eb, 0x2, lo16s(s1), lo16s(s2));
  const eax = sub_469274(var_4);                    // 0x442369..0x44236d: push [ebp-4]; call strlen
  ebx[0] = eax & 0xff;                              // 0x442372: mov byte [ebx], al
  return eax;                                       // 0x442374..0x44237b: add esp, 0x18; eax = strlen result
}

// Port of sub_442380 — PseudoC-result/sub_442380.c; ghidra fcn.00442380.c; disasm 0x442380
// cdecl (s0 = Pascal buffer, s1 = int32, s2 = int16). sprintf(s0 + 1, "%d %ld %d\n", 0x13, s1, (int16)s2);
// s0[0] = (byte)strlen(s0 + 1); returns the strlen result.
export function sub_442380(s0, s1, s2) {
  const ebx = s0;                                   // 0x442385: mov ebx, [ebp+8]
  const var_4 = cadd(ebx, 1);                       // 0x442397..0x44239b: lea eax, [ebx+1]; mov [ebp-4], eax
  // 0x442388..0x44239e: push (int16)s2; push s1; push 0x13; push 0x48d6ce ("%d %ld %d\n"); push ebx+1;
  // call sprintf
  sub_46956c(var_4, 0x48d6ce, 0x13, s1, lo16s(s2));
  const eax = sub_469274(var_4);                    // 0x4423a3..0x4423a7: push [ebp-4]; call strlen
  ebx[0] = eax & 0xff;                              // 0x4423ac: mov byte [ebx], al
  return eax;                                       // 0x4423ae..0x4423b5: add esp, 0x18; eax = strlen result
}

// Port of sub_4423c0 — PseudoC-result/sub_4423c0.c; ghidra fcn.004423c0.c; disasm 0x4423c0
// cdecl (s0 = int16 index; only the low word is read @0x4423c5). Index -1: returns the first element of
// G.data_4a1978 (Pool8C[1000], stride 0x8c) for which sub_4427e7 returns 0, or 0 if none. Otherwise returns
// &G.data_4a1978[index] for 0 <= index < 1000, else 0.
export function sub_4423c0(s0) {
  const dx = lo16s(s0);                             // 0x4423c5: mov dx, word [ebp+8]
  if (dx === -1) {                                  // 0x4423c9..0x4423cd: cmp dx, -1; jne 0x442404
    let bx = 0;                                     // 0x4423cf: xor ebx, ebx
    do {
      // 0x4423d1..0x4423e0: movsx eax, bx; imul ecx, eax, 0x8c; add ecx, 0x4a1978; mov [ebp-4], ecx
      const var_4 = G.data_4a1978[bx];
      const eax = sub_4427e7(var_4);                // 0x4423e3: call sub_4427e7 (ecx = element)
      if (eax === 0) {                              // 0x4423e8..0x4423ea: test eax, eax; jne 0x4423f4
        return var_4;                               // 0x4423ec: mov eax, [ebp-4]
      }
      bx = (bx + 1) & 0xffff;                       // 0x4423f4: inc bx
    } while (ult(bx, 0x3e8));                       // 0x4423f6..0x4423fb: cmp bx, 0x3e8; jb 0x4423d1 (unsigned)
    return 0;                                       // 0x4423fd: xor eax, eax
  }
  if (dx < 0) {                                     // 0x442404..0x442407: test dx, dx; js 0x4423fd
    return 0;
  }
  if (dx >= 0x3e8) {                                // 0x442409..0x44240e: cmp dx, 0x3e8; jge 0x4423fd (signed)
    return 0;
  }
  // 0x442410..0x442419: movsx eax, dx; imul eax, eax, 0x8c; add eax, 0x4a1978
  return G.data_4a1978[dx];
}

// Port of sub_442423 — PseudoC-result/sub_442423.c; ghidra fcn.00442423.c; disasm 0x442423
// No params. Returns sub_4423c0(-1) (first free Pool8C element or 0).
export function sub_442423() {
  // 0x442426..0x44242d: push -1; call sub_4423c0; add esp, 4
  return sub_4423c0(-1);
}

// Port of sub_442450 — PseudoC-result/sub_442450.c; ghidra fcn.00442450.c; disasm 0x442450
// thiscall (ecx = Pool8C element), plain ret. Marks the element in use, opens the next "gam%05ld" file with
// mode "wb+" into +0x64 and resets the list/counter fields. Returns -1 if fopen fails, else 0.
export function sub_442450(ecx) {
  const var_100 = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442453)
  const ebx = ecx;                                  // 0x44245a: mov ebx, ecx
  let eax = 0x1;                                    // 0x44245c: mov eax, 1
  ebx.field_0x88 = eax;                             // 0x442461: mov [ebx+0x88], eax
  G.data_48d6f8 = (G.data_48d6f8 + 1) | 0;          // 0x442467: inc dword [0x48d6f8]
  // 0x44246d..0x442484: push [0x48d6f8]; push 0x48d700 ("gam%05ld"); push &[ebp-0x100]; call sprintf
  sub_46956c(var_100, 0x48d700, G.data_48d6f8);
  // 0x442487..0x44249b: push 0x48d6fc ("wb+"); push &[ebp-0x100]; call fopen; mov [ebx+0x64], eax
  eax = sub_46af58(var_100, 0x48d6fc);
  ebx.field_0x64 = eax;
  if (!eax) {                                       // 0x44249e..0x4424a0: test eax, eax; jne 0x4424ac
    return -1;                                      // 0x4424a2: mov eax, 0xffffffff
  }
  eax = 0;                                          // 0x4424ac: xor eax, eax
  ebx.field_0x68 = eax;                             // 0x4424ae: mov [ebx+0x68], eax (NULL)
  ebx.field_0x6c = eax;                             // 0x4424b1: mov [ebx+0x6c], eax (NULL)
  ebx.field_0x70 = 0;                               // 0x4424b4: mov word [ebx+0x70], ax
  ebx.field_0x72 = 0;                               // 0x4424b8: mov word [ebx+0x72], ax
  ebx.field_0x74 = 0;                               // 0x4424bc: mov word [ebx+0x74], ax
  ebx.field_0x76 = 0;                               // 0x4424c0: mov byte [ebx+0x76], al
  ebx.field_0x7c = eax;                             // 0x4424c3: mov [ebx+0x7c], eax
  ebx.field_0x80 = eax;                             // 0x4424c6: mov [ebx+0x80], eax
  ebx.field_0x84 = eax;                             // 0x4424cc: mov [ebx+0x84], eax
  ebx.field_0x78 = 0x2;                             // 0x4424d2: mov word [ebx+0x78], 2
  return eax;                                       // 0x4424d8..0x4424dc: eax = 0
}

// Port of sub_4424e0 — PseudoC-result/sub_4424e0.c; ghidra fcn.004424e0.c; disasm 0x4424e0
// thiscall (ecx = Pool8C element), plain ret. Marks the element free, unlinks every node from the list head
// +0x68 with sub_442538, closes the +0x64 stream. Returns 0.
export function sub_4424e0(ecx) {
  const esi = ecx;                                  // 0x4424e5: mov esi, ecx
  esi.field_0x88 = 0x0;                             // 0x4424e7: mov dword [esi+0x88], 0
  if (esi.field_0x68) {                             // 0x4424f1..0x4424f5: cmp dword [esi+0x68], 0; je 0x442508
    // 0x4424f7: lea ebx, [esi+0x68]
    do {
      sub_442538(esi, esi.field_0x68);              // 0x4424fa..0x4424fe: push [ebx]; mov ecx, esi; call sub_442538
    } while (esi.field_0x68);                       // 0x442503..0x442506: cmp dword [ebx], 0; jne 0x4424fa
  }
  sub_46ae64(esi.field_0x64);                       // 0x442508..0x442510: push [esi+0x64]; call fclose; add esp, 4
  return 0;                                         // 0x442513: xor eax, eax
}

// Port of sub_442520 — PseudoC-result/sub_442520.c; ghidra fcn.00442520.c; disasm 0x442520
// thiscall (ecx = Pool8C element), plain ret. Sets +0x88 = 2; eax is left = this (0x442527).
export function sub_442520(ecx) {
  const var_4 = ecx;                                // 0x442524: mov [ebp-4], ecx
  const eax = var_4;                                // 0x442527: mov eax, [ebp-4]
  eax.field_0x88 = 0x2;                             // 0x44252a: mov dword [eax+0x88], 2
  return eax;                                       // 0x442534..0x442537: eax = this
}

// Port of sub_442538 — PseudoC-result/sub_442538.c; ghidra fcn.00442538.c; disasm 0x442538
// thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Unlinks node s0 from the doubly linked list
// (+0x68 head, +0x6c tail) using the node accessors sub_442870 / sub_442890 / sub_4428b0 / sub_4428d0, then
// calls sub_442945 on the node and returns its eax.
export function sub_442538(ecx, s0) {
  const var_4 = ecx;                                // 0x44253f: mov [ebp-4], ecx
  const edi = s0;                                   // 0x442542: mov edi, [ebp+8]
  const ebx = sub_442870(edi);                      // 0x442545..0x44254c: mov ecx, edi; call sub_442870; mov ebx, eax
  const esi = sub_442890(edi);                      // 0x44254e..0x442555: mov ecx, edi; call sub_442890; mov esi, eax
  if (ebx) {                                        // 0x442557..0x442559: test ebx, ebx; je 0x442563
    sub_4428b0(ebx, esi);                           // 0x44255b..0x44255e: push esi; mov ecx, ebx; call sub_4428b0
  }
  if (esi) {                                        // 0x442563..0x442565: test esi, esi; je 0x44256f
    sub_4428d0(esi, ebx);                           // 0x442567..0x44256a: push ebx; mov ecx, esi; call sub_4428d0
  }
  if (!ebx) {                                       // 0x44256f..0x442571: test ebx, ebx; jne 0x442579
    var_4.field_0x68 = esi;                         // 0x442573..0x442576: mov [ecx+0x68], esi
  }
  if (!esi) {                                       // 0x442579..0x44257b: test esi, esi; jne 0x442583
    var_4.field_0x6c = ebx;                         // 0x44257d..0x442580: mov [ecx+0x6c], ebx
  }
  return sub_442945(edi);                           // 0x442583..0x442585: mov ecx, edi; call sub_442945 (eax kept)
}

// Port of sub_442593 — PseudoC-result/sub_442593.c; ghidra fcn.00442593.c; disasm 0x442593
// thiscall (ecx = Pool8C element, s0 = Pool80 node, s1 = int32 flag), `ret 8`. Returns ax-only per _abi.json:
// eax at the ret is the last callee's eax (printf on the finish path, sub_442750 otherwise); no caller uses it
// (0x44519f, 0x4452a5).
export function sub_442593(ecx, s0, s1) {
  const ebx = ecx;                                  // 0x442597: mov ebx, ecx
  if (s1 !== 0x1) {                                 // 0x442599..0x44259d: cmp dword [ebp+0xc], 1; je 0x4425af
    sub_442538(ebx, s0);                            // 0x44259f..0x4425a4: push [ebp+8]; mov ecx, ebx; call sub_442538
    ebx.field_0x70 = ((ebx.field_0x70 - 1) << 16) >> 16; // 0x4425a9: dec word [ebx+0x70]
  } else {
    sub_442ab2(s0, 0x3);                            // 0x4425af..0x4425b4: push 3; mov ecx, [ebp+8]; call sub_442ab2
  }
  ebx.field_0x72 = ((ebx.field_0x72 - 1) << 16) >> 16; // 0x4425b9: dec word [ebx+0x72]
  const ax = ebx.field_0x72;                        // 0x4425bd: mov ax, word [ebx+0x72]
  // 0x4425c1..0x4425cb: cmp word [ebx+0x70], 0; je 0x4425cd; test ax, ax; jne 0x4425e3
  if (ebx.field_0x70 === 0 || ax === 0) {
    sub_4424e0(ebx);                                // 0x4425cd..0x4425cf: mov ecx, ebx; call sub_4424e0
    // 0x4425d4..0x4425de: push 0x48d709 ("Game finished.\n"); call printf; add esp, 4
    return sub_46cdc4(0x48d709);                    // ax-only: eax = printf result
  }
  sub_442800(ebx);                                  // 0x4425e3..0x4425e5: mov ecx, ebx; call sub_442800
  return sub_442750(ebx);                           // 0x4425ea..0x4425ec: mov ecx, ebx; call sub_442750 (ax-only)
}

// Port of sub_4425f6 — PseudoC-result/sub_4425f6.c; ghidra fcn.004425f6.c; disasm 0x4425f6
// thiscall (ecx = Pool8C element), plain ret. Returns the first node from the head +0x68 whose sub_442a90
// value is 3, or 0.
export function sub_4425f6(ecx) {
  const var_4 = ecx;                                // 0x4425fb: mov [ebp-4], ecx
  let ebx = var_4.field_0x68;                       // 0x4425fe..0x442601: mov ebx, [eax+0x68]
  if (ebx) {                                        // 0x442604..0x442606: test ebx, ebx; je 0x44262d
    if (sub_442a90(ebx) !== 0x3) {                  // 0x442608..0x442612: mov ecx, ebx; call sub_442a90; cmp eax, 3; je
      do {
        ebx = sub_442890(ebx);                      // 0x442614..0x44261b: mov ecx, ebx; call sub_442890; mov ebx, eax
        if (!ebx) {                                 // 0x44261d..0x44261f: test ebx, ebx; je 0x44262d
          break;
        }
      } while (sub_442a90(ebx) !== 0x3);            // 0x442621..0x44262b: call sub_442a90; cmp eax, 3; jne 0x442614
    }
  }
  return ebx;                                       // 0x44262d: mov eax, ebx
}

// Port of sub_442634 — PseudoC-result/sub_442634.c; ghidra fcn.00442634.c; disasm 0x442634
// thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Returns ax-only per _abi.json: eax at the ret is
// sub_442a30's eax.
export function sub_442634(ecx, s0) {
  const var_4 = ecx;                                // 0x442638: mov [ebp-4], ecx
  var_4.field_0x72 = ((var_4.field_0x72 + 1) << 16) >> 16; // 0x44263e: inc word [eax+0x72]
  sub_442ab2(s0, 0x1);                              // 0x442642..0x442647: push 1; mov ecx, [ebp+8]; call sub_442ab2
  return sub_442a30(s0, 0x0);                       // 0x44264c..0x442651: push 0; mov ecx, [ebp+8]; call sub_442a30
}

// Port of sub_442660 — PseudoC-result/sub_442660.c; ghidra fcn.00442660.c; disasm 0x442660
// thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Appends node s0 at the tail +0x6c (or makes it
// the only node), calls sub_4429e0(node, this), increments the word counters +0x70 and +0x72.
export function sub_442660(ecx, s0) {
  const ebx = ecx;                                  // 0x442666: mov ebx, ecx
  const esi = s0;                                   // 0x442668: mov esi, [ebp+8]
  // 0x44266b..0x442675: lea ecx, [ebx+0x6c]; mov edx, [ecx]; test edx, edx; mov [ebp-4], ecx; je 0x44269b
  const edx = ebx.field_0x6c;
  if (edx) {
    sub_4428b0(edx, esi);                           // 0x442677..0x44267a: push esi; mov ecx, edx; call sub_4428b0
    sub_4428d0(esi, ebx.field_0x6c);                // 0x44267f..0x442686: push [ebx+0x6c]; mov ecx, esi; call sub_4428d0
    sub_4428b0(esi, 0x0);                           // 0x44268b..0x44268f: push 0; mov ecx, esi; call sub_4428b0
    ebx.field_0x6c = esi;                           // 0x442694..0x442697: mov [ecx], esi (ecx = &this->+0x6c)
  } else {
    sub_4428d0(esi, 0x0);                           // 0x44269b..0x44269f: push 0; mov ecx, esi; call sub_4428d0
    sub_4428b0(esi, 0x0);                           // 0x4426a4..0x4426a8: push 0; mov ecx, esi; call sub_4428b0
    ebx.field_0x68 = esi;                           // 0x4426ad: mov [ebx+0x68], esi
    ebx.field_0x6c = esi;                           // 0x4426b0: mov [ebx+0x6c], esi
  }
  sub_4429e0(esi, ebx);                             // 0x4426b3..0x4426b6: push ebx; mov ecx, esi; call sub_4429e0
  ebx.field_0x70 = ((ebx.field_0x70 + 1) << 16) >> 16; // 0x4426bb: inc word [ebx+0x70]
  ebx.field_0x72 = ((ebx.field_0x72 + 1) << 16) >> 16; // 0x4426bf: inc word [ebx+0x72]
  return; // eax not set: original returns caller's stale eax
}

// Port of sub_4426d0 — PseudoC-result/sub_4426d0.c; ghidra fcn.004426d0.c; disasm 0x4426d0
// thiscall (ecx = Pool8C element, s0 = Pascal buffer), `ret 4`. Writes the s0[0] + 1 bytes of s0 at file
// offset +0x7c of the +0x64 stream and stores the new ftell position in +0x7c (returned).
export function sub_4426d0(ecx, s0) {
  const ebx = ecx;                                  // 0x4426d5: mov ebx, ecx
  // 0x4426d7..0x4426e4: push 0; push [ebx+0x7c]; lea eax, [ebx+0x64]; push [eax]; mov [ebp-4], eax; call fseek
  sub_46b05c(ebx.field_0x64, ebx.field_0x7c, 0x0);
  // 0x4426e9..0x4426fa: push [ebx+0x64]; xor ecx, ecx; edx = s0; mov cl, byte [edx]; inc ecx; push ecx;
  // push 1; push edx; call fwrite
  const ecx_1 = (cbyte(s0, 0) + 1) | 0;
  sub_46cdd8(s0, 0x1, ecx_1, ebx.field_0x64);
  // 0x4426ff..0x442709: push [ebx+0x64]; call ftell; mov [ebx+0x7c], eax
  const eax = sub_46b174(ebx.field_0x64);
  ebx.field_0x7c = eax;
  return eax;                                       // 0x44270c..0x442713: add esp, 0x20; eax = ftell result
}

// Port of sub_442716 — PseudoC-result/sub_442716.c; ghidra fcn.00442716.c; disasm 0x442716
// thiscall (ecx = Pool8C element, s0 = destination buffer, s1 = byte count, s2 = file offset), `ret 0xc`.
// fseek(+0x64, s2, SEEK_SET); returns fread(s0, 1, s1, +0x64).
export function sub_442716(ecx, s0, s1, s2) {
  const var_4 = ecx;                                // 0x44271a: mov [ebp-4], ecx
  // 0x44271d..0x44272d: push 0; push [ebp+0x10]; push [this+0x64]; call fseek; add esp, 0xc
  sub_46b05c(var_4.field_0x64, s2, 0x0);
  // 0x442730..0x442743: push [this+0x64]; push [ebp+0xc]; push 1; push [ebp+8]; call fread; add esp, 0x10
  return sub_46b614(s0, 0x1, s1, var_4.field_0x64);
}

// Port of sub_442750 — PseudoC-result/sub_442750.c; ghidra fcn.00442750.c; disasm 0x442750
// thiscall (ecx = Pool8C element), plain ret. When the word +0x74 has reached the word +0x72, resets +0x74,
// advances the byte +0x76 modulo 0x80, formats it with sub_442310 into a local buffer and appends that to the
// file with sub_4426d0. Returns ax-only per _abi.json: ax = word +0x74 on the early exit (upper eax stale),
// else eax = sub_4426d0's result.
export function sub_442750(ecx) {
  const var_100 = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442753)
  const ebx = ecx;                                  // 0x44275a: mov ebx, ecx
  const ax = ebx.field_0x74;                        // 0x44275c: mov ax, word [ebx+0x74]
  if (ax < ebx.field_0x72) {                        // 0x442760..0x442764: cmp ax, word [ebx+0x72]; jl 0x44279a
    return ax;                                      // ax-only result
  }
  ebx.field_0x74 = 0x0;                             // 0x442766: mov word [ebx+0x74], 0
  // 0x44276c..0x442777: movsx eax, byte [ebx+0x76]; inc eax; mov ecx, 0x80; cdq; idiv ecx
  const eax_1 = (ebx.field_0x76 + 1) | 0;
  const edx = (eax_1 % 0x80) | 0;
  ebx.field_0x76 = (edx << 24) >> 24;               // 0x442779: mov byte [ebx+0x76], dl
  sub_442310(var_100, edx);                         // 0x44277c..0x442784: push edx; push &[ebp-0x100]; call sub_442310
  // 0x442789..0x442792: push &[ebp-0x100]; mov ecx, ebx; call sub_4426d0; 0x442797: add esp, 8 (sub_442310's slots)
  return sub_4426d0(ebx, var_100);
}
