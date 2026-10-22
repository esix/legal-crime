// free_464460.js — free functions (no owning class per _owners_final.json), batch B_464460.
// Strict port of: sub_464460, sub_465130, sub_465160, sub_465174, sub_465186, sub_4651b0, sub_466288,
// sub_466450, sub_466491, sub_466620, sub_466640, sub_466666, sub_4666d0 (with its jump-table fragment
// sub_46681e ported inline), sub_466a74, sub_466c21, sub_466d42, sub_466d64, sub_467050.
//
// sub_466491 .. sub_466d64 are the methods of an unnamed "help window" object (Pics\HelpWin.bmp + TIPTEXT tips)
// that has no class in _layouts.json and no direct call site (_abi.md Q10: ecx taken as the first param).
// Its fields are named by byte offset exactly as the instructions access them:
//   +0x0   ptr    IDirectDrawSurface (Pics\HelpWin.bmp)          (sub_466666 0x466697, sub_466620, sub_466d42)
//   +0x4   int32  page mode 0/1/2 (sub_466d64 0x466d78/0x466d89/0x466d98; read sub_4666d0 0x466747/0x46686d)
//   +0x8   char[0x100] title text (strcpy target sub_466491 0x466603; sub_41a648 text sub_4666d0 0x46685b)
//   +0x108 int32  hovered button 0..5 (sub_466c21 0x466c37..0x466d13; jump index sub_4666d0 0x46679d)
//   +0x10c int32  tip index 0..0x15 (sub_466d64 0x466d72/0x466d83/0x466d92; row of G.data_4e4068)
// UNVERIFIED: no allocation site exists in the binary, so the object's JS form cannot be zeroInit'ed from a
// layout; field_0x8 must be a byte array (Int8Array(0x100)) for the strcpy at 0x466603.
//
// Mutable static table G.data_4e4068: char*[22][18] (_globals.md 0x4e4068, stride 0x48), rows are JS Arrays of 18
// entries, each a Uint8Array(0x100) raw buffer or 0. Built once (guard word G.data_4919f0) by sub_466491.
// Read-only image data (_globals.json "mutable": false):
//   0x49198c char*[22] episode file names ("episode\ep1.epi" .. "episode\ep22.epi"); loop end 0x4919e4;
//   0x491a34 jump table [0x4667b6, 0x4667d0, 0x4667ea, 0x466804, 0x46681e] (sub_4666d0, read from Capone.EXE).
// Strings (Capone.EXE): 0x4919f2 "TIPTEXT", 0x4919fa "Pics\HelpWin.bmp", 0x491a0b "Couldn't load bitmap Pics\HelpWin.bmp".
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`. IDirectDrawSurface
// slots: 0x8 Release, 0x1c BltFast, 0x44 GetDC, 0x68 ReleaseDC, 0x6c Restore.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, hi16u, lo16u, localRef, ule, ult, unported } from "../runtime/mem.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, strcpy } from "./crt.js";
import { ddLoadBitmap } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { readEpisodeSection } from "./free_4670a5.js";
// </imports>

// Original: sub_464460 at 0x464460
// cdecl (s0 = dest char*, s1 = src char*), plain `ret`. Copies src up to (not including) the first NUL or '\n'
// into dest, NUL-terminates dest and returns the number of characters copied.
// Called by sub_4644a1 with dest = a 0x100-byte raw buffer (Uint8Array) and src = a view into a 0x1000-byte buffer.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTextLine(dest, src) {
  const esi = src;                                     // 0x464466: mov esi, [ebp+0xc]
  let edi = 0;                                        // 0x464469: xor edi, edi
  let cl = cbyte(esi, 0);                             // 0x46446b: mov cl, byte [esi]
  // 0x46446d..0x464474: test cl, cl; je 0x464476; cmp cl, 0xa; jne 0x464484
  if (cl !== 0 && cl !== 0xa) {
    let ebx = 0;                                      // 0x464484: mov ebx, esi (kept as the offset ebx - esi)
    for (;;) {
      cl = cbyte(esi, ebx);                           // 0x464486: mov cl, byte [ebx]
      const edx = ebx;                                // 0x464488..0x46448a: mov edx, ebx; sub edx, esi
      // 0x46448c..0x46448f: eax = [ebp+8]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow dest here (X8): no capacity check; a typed-array store past the end is dropped.
      dest[edx] = cl;
      ebx = (ebx + 1) | 0;                            // 0x464492: inc ebx
      edi = (edi + 1) | 0;                            // 0x464493: inc edi
      cl = cbyte(esi, ebx);                           // 0x464494: mov cl, byte [ebx]
      if (cl === 0) break;                            // 0x464496..0x464498: test cl, cl; je 0x464476
      if (cl === 0xa) break;                          // 0x46449a..0x46449f: cmp cl, 0xa; jne 0x464486; jmp 0x464476
    }
  }
  // 0x464476..0x464479: eax = [ebp+8]; mov byte [eax+edi], 0x0
  // UNVERIFIED: original can overflow dest here (X8).
  dest[edi] = 0;
  return edi;                                         // 0x46447d: mov eax, edi
}

// Original: sub_465130 at 0x465130
// LCG on G.data_491738 (_globals.md Group 26): seed = seed * 0x41c64e6d + 0x3039; returns word [0x49173a] & 0x7fff.
/** Advances the LCG seed at 0x491738 and returns a 15-bit random value. */
export function nextLcgRandom() {
  // 0x465133..0x46513d: imul eax, dword [0x491738], 0x41c64e6d; mov [0x491738], eax
  G.data_491738 = Math.imul(G.data_491738, 0x41c64e6d);
  G.data_491738 = (G.data_491738 + 0x3039) | 0;       // 0x465142: add dword [0x491738], 0x3039
  // 0x46514c..0x465152: mov ax, word [0x49173a]; and eax, 0x7fff (clears the stale upper bits)
  return hi16u(G.data_491738) & 0x7fff;
}

// Original: sub_465160 at 0x465160
// cdecl (s0, s1): returns 1 when s0 <= s1 (unsigned, jbe), else 0.
/** Returns 1 when sequence <= reference (unsigned), else 0. */
export function isSequenceAtOrBefore(sequence, reference) {
  // 0x465163..0x465170: eax = [ebp+8]; cmp eax, [ebp+0xc]; mov eax, 1; jbe 0x465172; xor eax, eax
  let eax = 1;
  if (!ule(sequence, reference)) {
    eax = 0;
  }
  return eax;
}

// Original: sub_465174 at 0x465174
// cdecl (s0, s1): returns 1 when s0 < s1 (unsigned), else 0.
/** Returns 1 when sequence < reference (unsigned), else 0. */
export function isSequenceBefore(sequence, reference) {
  // 0x465177..0x46517f: eax = [ebp+8]; cmp eax, [ebp+0xc]; sbb eax, eax (-1 if CF); and eax, 1
  return ult(sequence, reference) ? 1 : 0;
}

// Original: sub_465186 at 0x465186
// cdecl (s0, s1): returns 1 when (s0 == 0 && s1 == -2) or s1 + 1 == s0, else 0.
/** Returns 1 when sequence == previous + 1 (or 0 after -2), else 0. */
export function isSequenceSuccessor(sequence, previous) {
  // 0x465189..0x465193: cmp dword [ebp+8], 0; jne 0x465195; cmp dword [ebp+0xc], -2; je 0x46519e
  if (sequence === 0 && (previous | 0) === -2) {
    return 1;                                         // 0x46519e: mov eax, 1
  }
  // 0x465195..0x46519c: eax = [ebp+0xc]; inc eax; cmp eax, [ebp+8]; jne 0x4651a5
  if (((previous + 1) | 0) === (sequence | 0)) {
    return 1;                                         // 0x46519e: mov eax, 1
  }
  return 0;                                           // 0x4651a5: xor eax, eax
}

// Original: sub_4651b0 at 0x4651b0
// cdecl (s0 = string object). Returns 1 when its length (sub_405230) is >= 3 and its buffer (sub_405250) has
// '5' (0x35) at [1] and ' ' (0x20) at [2], else 0.
/** Returns 1 if the packet's payload text starts with message type "5 ", else 0. */
export function isTurnSequencePacket(packet) {
  const ebx = packet.getPayloadBuffer();                         // 0x4651b4..0x4651bc: ecx = [ebp+8]; call sub_405250; mov ebx, eax
  const eax = packet.getPayloadLength();                         // 0x4651be..0x4651c1: ecx = [ebp+8]; call sub_405230
  // 0x4651c6..0x4651d5: cmp eax, 3; jl 0x4651df (signed); cmp byte [ebx+1], 0x35; jne; cmp byte [ebx+2], 0x20; jne
  if ((eax | 0) >= 3 && cbyte(ebx, 1) === 0x35 && cbyte(ebx, 2) === 0x20) {
    return 1;                                         // 0x4651d7: mov eax, 1
  }
  return 0;                                           // 0x4651df: xor eax, eax
}

// Original: sub_466288 at 0x466288
// Empty body (push ebp; mov ebp, esp; pop ebp; ret).
/** Empty function with no effect. */
export function doNothing() {
  return;                                             // eax not set: original returns caller's stale eax
}

// Original: sub_466450 at 0x466450
// cdecl (s0 = dest char*, s1 = src char*), plain `ret`. Byte-identical copy of sub_464460: copies src up to the
// first NUL or '\n' into dest, NUL-terminates dest, returns the number of characters copied.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTipTextLine(dest, src) {
  const esi = src;                                     // 0x466456: mov esi, [ebp+0xc]
  let edi = 0;                                        // 0x466459: xor edi, edi
  let cl = cbyte(esi, 0);                             // 0x46645b: mov cl, byte [esi]
  // 0x46645d..0x466464: test cl, cl; je 0x466466; cmp cl, 0xa; jne 0x466474
  if (cl !== 0 && cl !== 0xa) {
    let ebx = 0;                                      // 0x466474: mov ebx, esi (kept as the offset ebx - esi)
    for (;;) {
      cl = cbyte(esi, ebx);                           // 0x466476: mov cl, byte [ebx]
      const edx = ebx;                                // 0x466478..0x46647a: mov edx, ebx; sub edx, esi
      // 0x46647c..0x46647f: eax = [ebp+8]; mov byte [edx+eax], cl
      // UNVERIFIED: original can overflow dest here (X8): no capacity check; a typed-array store past the end is dropped.
      dest[edx] = cl;
      ebx = (ebx + 1) | 0;                            // 0x466482: inc ebx
      edi = (edi + 1) | 0;                            // 0x466483: inc edi
      cl = cbyte(esi, ebx);                           // 0x466484: mov cl, byte [ebx]
      if (cl === 0) break;                            // 0x466486..0x466488: test cl, cl; je 0x466466
      if (cl === 0xa) break;                          // 0x46648a..0x46648f: cmp cl, 0xa; jne 0x466476; jmp 0x466466
    }
  }
  // 0x466466..0x466469: eax = [ebp+8]; mov byte [eax+edi], 0x0
  // UNVERIFIED: original can overflow dest here (X8).
  dest[edi] = 0;
  return edi;                                         // 0x46646d: mov eax, edi
}

// Original: sub_466491 at 0x466491
// Help-window ctor. __thiscall: ecx = this (spilled [ebp-0x1018] @0x4664a1; _abi.json Q10), s0 = title char*,
// s1 = tip index (< 0 → GetTickCount % 22); ret 8 (0x466617). Returns this.
// On the first construction (word G.data_4919f0 == 0) it fills G.data_4e4068[22][18] with the TIPTEXT lines of
// the 22 episode files (0x49198c[i]) through sub_468006 / sub_466450, freeing the empty lines.
/** Constructs the help window, loading all episode TIPTEXT lines on first use. */
export function initHelpWindow(helpWin, title, tipIndex) {
  crtChkstk();                                       // 0x466494..0x466499: mov eax, 0x1018; call sub_46ca33 (stack probe)
  const var_1018 = helpWin;                               // 0x4664a1: mov [ebp-0x1018], ecx
  if (G.data_4919f0 === 0) {                          // 0x4664a7..0x4664af: cmp word [0x4919f0], 0x0; jne 0x4665a7
    // [ebp-0x1014] char[0x1000] stack buffer (0x1014 - 0x14); raw byte buffer.
    // UNVERIFIED: stack-uninitialised in the original; every use below first writes byte 0 and lets the callee fill it.
    const buf = new Uint8Array(0x1000);
    // 0x4664b5: [ebp-0x10] = 0x4e4068 (row pointer, advanced by 0x48); kept as the row index esi / 0x48.
    let esi = 0;                                      // 0x4664bc: xor esi, esi (byte offset of the row, stride 0x48)
    let var_c = 0x49198c;                             // 0x4664be: [ebp-0xc] = 0x49198c (image char*[22] file names)
    do {
      const row = G.data_4e4068[(esi / 0x48) | 0];    // row at 0x4e4068 + esi; [ebp-0x10] = &row[0]
      let ebx = 0;                                    // 0x4664c5: xor ebx, ebx
      do {
        // 0x4664c7..0x4664cc: push 0x100; call sub_46a378 (operator new)
        const eax_1 = new Uint8Array(0x100);          // operator new(0x100) @0x4664cc: raw buffer
        row[ebx >> 2] = eax_1;                        // 0x4664d1..0x4664d5: mov [esi+ebx+0x4e4068], eax
        eax_1[0] = 0;                                 // 0x4664db..0x4664dd: xor ecx, ecx; mov byte [eax], cl
        ebx = (ebx + 4) | 0;                          // 0x4664df: add ebx, 0x4
      } while (ult(ebx, 0x48));                       // 0x4664e5..0x4664ec: mov edx, 0x48; cmp ebx, edx; jb 0x4664c7 (unsigned)
      buf[0] = 0;                                     // 0x4664ee: mov byte [ebp-0x1014], cl (0)
      // 0x4664f4..0x46650a: push 0x1000; push buf; push dword [[ebp-0xc]]; push 0x4919f2 ("TIPTEXT"); call sub_468006
      readEpisodeSection(0x4919f2, ro_u32(var_c), buf, 0x1000);
      ebx = 0;                                        // 0x46650f: xor ebx, ebx (offset into buf)
      // 0x466511..0x46651a: edi = [ebp-0x10] (= &row[0]); [ebp-0x8] = [ebp-0x10] + 0x48 (one past the end). Kept as indices.
      let edi = 0;                                    // index into row
      const var_8 = 18;                               // [ebp-0x8] as an index (0x48 / 4)
      // 0x46651d: add esp, 0x10 (pops the sub_468006 slots)
      do {
        // 0x466520..0x46652d: ecx = buf + ebx; push ecx; push dword [edi]; call sub_466450; 0x466532: add ebx, eax
        ebx = (ebx + copyTipTextLine(row[edi], buf.subarray(ebx))) | 0;
        // 0x466537..0x466541: cmp byte [ebp+ebx-0x1014], 0xa; jne 0x466542; inc ebx
        // UNVERIFIED: if ebx reaches 0x1000 the original reads past the end of the stack buffer here.
        if (buf[ebx] === 0xa) {
          ebx = (ebx + 1) | 0;
        }
        edi = edi + 1;                                // 0x466542: add edi, 0x4
      } while (var_8 > edi);                          // 0x466545..0x46654a: cmp [ebp-0x8], edi; ja 0x466520 (unsigned)
      ebx = 0;                                        // 0x46654c: xor ebx, ebx
      do {
        // 0x46654e..0x46655b: ecx = [esi+ebx+0x4e4068]; cmp byte [ecx], 0x0; jne 0x466578
        if (cbyte(row[ebx >> 2], 0) === 0) {
          // 0x46655d..0x466567: ecx = ebx + [ebp-0x10]; push dword [ecx]; [ebp-0x4] = ecx; call sub_46af0c (operator delete)
          crtOperatorDelete(row[ebx >> 2]);
          row[ebx >> 2] = 0;                          // 0x46656c..0x46656f: ecx = [ebp-0x4]; mov dword [ecx], 0x0
          // 0x466575: add esp, 0x4
        }
        ebx = (ebx + 4) | 0;                          // 0x466578..0x46657d: mov ecx, 0x4; add ebx, ecx
      } while (ult(ebx, 0x48));                       // 0x46657f..0x466582: cmp ebx, 0x48; jb 0x46654e (unsigned)
      // 0x466584..0x466589: mov eax, 0x48; add dword [ebp-0x10], eax (next row; implicit in row = table[esi / 0x48])
      esi = (esi + 0x48) | 0;                         // 0x46658c: add esi, eax
      var_c = (var_c + 4) | 0;                        // 0x46658e: add dword [ebp-0xc], ecx (4)
    } while (ult(var_c, 0x4919e4));                   // 0x466591..0x466598: cmp dword [ebp-0xc], 0x4919e4; jb 0x4664c5 (unsigned)
    G.data_4919f0 = 1;                                // 0x46659e: mov word [0x4919f0], 0x1
  }
  const eax = var_1018;                               // 0x4665a7: mov eax, [ebp-0x1018]
  eax.field_0x0 = 0;                                  // 0x4665ad: mov dword [eax], 0x0
  eax.field_0x4 = 0;                                  // 0x4665b3..0x4665b5: xor ecx, ecx; mov [eax+0x4], ecx
  eax.field_0x10c = 0;                                // 0x4665b8: mov [eax+0x10c], ecx
  if ((tipIndex | 0) < 0) {                                 // 0x4665be..0x4665c1: cmp [ebp+0xc], ecx(0); jns 0x4665de
    // 0x4665c3..0x4665ce: call sub_408b87 (GetTickCount); mov ecx, 0x16; cdq; idiv ecx (edx = signed remainder)
    const edx = (readTickCount() | 0) % 0x16;
    setHelpWindowTip(var_1018, edx);                        // 0x4665d0..0x4665d7: push edx; ecx = [ebp-0x1018]; call sub_466d64 (ret 4)
    // 0x4665dc: jmp 0x4665ec
  } else {
    setHelpWindowTip(var_1018, tipIndex);                         // 0x4665de..0x4665e7: push [ebp+0xc]; ecx = [ebp-0x1018]; call sub_466d64
  }
  const eax_2 = var_1018;                             // 0x4665ec: mov eax, [ebp-0x1018]
  eax_2.field_0x108 = 0;                              // 0x4665f2: mov dword [eax+0x108], 0x0
  // 0x4665fc..0x466603: push [ebp+8]; add eax, 0x8; push eax; call sub_469210 (strcpy); add esp, 0x8
  // UNVERIFIED: original can overflow field_0x8 (char[0x100]) here (X8): unbounded strcpy.
  strcpy(eax_2.field_0x8, title);
  return var_1018;                                    // 0x46660b: mov eax, [ebp-0x1018]; ret 0x8
}

// Original: sub_466620 at 0x466620
// __thiscall: ecx = this (mov ebx, ecx @0x466624; _abi.json Q10), plain `ret`. Releases the +0x0 surface.
// Returns Release's result, or 0 when no surface is held.
/** Releases the help window's HelpWin.bmp surface if held. */
export function releaseHelpWindowSurface(helpWin) {
  const ebx = helpWin;                                    // 0x466624: mov ebx, ecx
  let eax = ebx.field_0x0;                            // 0x466626: mov eax, [ebx]
  if (eax !== 0) {                                    // 0x466628..0x46662a: test eax, eax; je 0x466638
    eax = eax.release();                       // 0x46662c..0x46662f: push eax; eax = [eax]; call [eax+0x8] (Release)
    ebx.field_0x0 = 0;                                // 0x466632: mov dword [ebx], 0x0
  }
  return eax;                                         // 0x466638: eax = Release's result, or 0 (je path)
}

// Original: sub_466640 at 0x466640
// __thiscall: ecx = this (spilled [ebp-0x4] @0x466644; _abi.json Q10), one stack slot s0 (never read), ret 4.
// Loads the surface (sub_466666); returns 1 on success, 0 on failure.
/** Loads the help window bitmap; returns 1 on success, else 0. */
export function createHelpWindowSurface(helpWin, unused1) {
  const var_4 = helpWin;                                  // 0x466644: mov [ebp-0x4], ecx
  G.data_477994.getPrimarySurface();                          // 0x466647..0x46664d: ecx = [0x477994]; call sub_407800 (result unused)
  const eax = loadHelpWindowBitmap(var_4);                      // 0x466652..0x466655: ecx = [ebp-0x4]; call sub_466666
  // 0x46665a..0x46665f: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
  return ult(eax, 1) ? 0 : 1;
}

// Original: sub_466666 at 0x466666
// __thiscall: ecx = this (spilled [ebp-0xc] @0x46666c), plain `ret`. Loads Pics\HelpWin.bmp into +0x0.
// Returns 1, or 0 (after the error message box) when the bitmap cannot be loaded.
/** Loads Pics\HelpWin.bmp into the help window surface; shows an error and returns 0 on failure. */
export function loadHelpWindowBitmap(helpWin) {
  const var_c = helpWin;                                  // 0x46666c: mov [ebp-0xc], ecx
  const var_8 = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
  var_8.initDib();                                  // 0x46666f..0x466672: lea ecx, [ebp-0x8]; call sub_407d50 (CDib ctor)
  // 0x466677..0x46667b: push 0x0; push 0x0; push 0x4919fa ("Pics\HelpWin.bmp")
  // 0x466680..0x46668c: ecx = [0x477994]; call sub_407820; push eax; call sub_407830; add esp, 0x10.
  // The caller pushes 4 slots (sub_407830 reads only the first two); all pushed values are passed.
  const eax_1 = G.data_477994.getDirectDraw();
  const eax = ddLoadBitmap(eax_1, 0x4919fa, 0, 0);
  var_c.field_0x0 = eax;                              // 0x466694..0x466697: ecx = [ebp-0xc]; mov [ecx], eax
  if (eax === 0) {                                    // 0x466699..0x46669b: test eax, eax; jne 0x4666ba
    // 0x46669d..0x4666a4: push 0x0; push 0x491a0b ("Couldn't load bitmap Pics\HelpWin.bmp"); call sub_437280
    appendErrorLog(0x491a0b, 0);
    var_8.destructDib();                                // 0x4666a9..0x4666ac: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
    // 0x4666b1: add esp, 0x8
    return 0;                                         // 0x4666b4: xor eax, eax
  }
  var_8.destructDib();                                  // 0x4666ba..0x4666bd: lea ecx, [ebp-0x8]; call sub_407d73 (CDib dtor)
  return 1;                                           // 0x4666c2: mov eax, 0x1
}

// Original: sub_4666d0 at 0x4666d0..0x466a73
// Draw. __thiscall: ecx = this (mov edi, ecx @0x4666d9; _abi.json Q10), plain `ret` (0x466a62).
// Blits HelpWin.bmp, the mode-1 button strip, the hovered button (jump table 0x491a34 on +0x108 - 1), then in one
// GetDC/ReleaseDC pair draws the title (+0x8), the mode's button labels (string table group 0x10) and the 18
// TIPTEXT lines of row +0x10c of G.data_4e4068. The jump-table fragment sub_46681e (entry 4) is ported inline.
/** Draws the help window background, hovered button, title, button labels and tip lines. */
export function drawHelpWindow(helpWin) {
  const edi = helpWin;                                    // 0x4666d9: mov edi, ecx
  // 0x4666db..0x4666e6: ecx = [0x477994]; call sub_41ab62; mov esi, eax (back-buffer surface)
  const esi = G.data_477994.getBackBuffer();
  // [ebp-0x1c] RECT: +0x0 left [ebp-0x1c], +0x4 top [ebp-0x18], +0x8 right [ebp-0x14], +0xc bottom [ebp-0x10]
  const var_1c = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
  var_1c.field_0x0 = 0;                               // 0x4666e8..0x4666ea: xor ecx, ecx; mov [ebp-0x1c], ecx
  var_1c.field_0x4 = 0;                               // 0x4666ed: mov [ebp-0x18], ecx
  var_1c.field_0x8 = 0x190;                           // 0x4666f0: mov dword [ebp-0x14], 0x190
  var_1c.field_0xc = 0x14a;                           // 0x4666f7: mov dword [ebp-0x10], 0x14a
  if (esi === 0) {                                    // 0x4666fe..0x466700: test esi, esi; je 0x466a5c
    return esi;                                       // 0x466a5c: eax = esi (0)
  }
  if (edi.field_0x0 === 0) {                          // 0x466706..0x466708: cmp dword [edi], ecx(0); je 0x466a5c
    return esi;                                       // 0x466a5c: eax = sub_41ab62's result (esi)
  }
  let ebx;
  for (;;) {
    // 0x46670e..0x466723: push 0; push &rect; push dword [edi]; push 0x87; push 0xc8; push esi; call [[esi]+0x1c] (BltFast)
    ebx = esi.bltFast(0xc8, 0x87, edi.field_0x0, var_1c, 0);   // 0x466726: mov ebx, eax
    if (ebx === 0) break;                             // 0x466728..0x46672a: test ebx, ebx; je 0x466747
    // 0x46672c..0x466732: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x466a63
    if ((ebx | 0) === (0x887601c2 | 0)) {
      ebx = restoreAppSurfaces();                             // 0x466738..0x46673d: call sub_419290; mov ebx, eax
      if (ebx !== 0) break;                           // 0x46673f..0x466741: test ebx, ebx; je 0x466a63 (else fall to 0x466747)
    }
    // 0x466a63..0x466a6f: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x46670e; jmp 0x466747
    if ((ebx | 0) !== (0x8876021c | 0)) break;
  }
  // 0x466747
  if (edi.field_0x4 === 1) {                          // 0x466747..0x46674b: cmp dword [edi+0x4], 0x1; jne 0x466781
    var_1c.field_0x0 = 0;                             // 0x46674d: mov dword [ebp-0x1c], 0x0
    var_1c.field_0x4 = 0x14a;                         // 0x466754: mov dword [ebp-0x18], 0x14a
    var_1c.field_0x8 = 0x190;                         // 0x46675b: mov dword [ebp-0x14], 0x190
    var_1c.field_0xc = 0x172;                         // 0x466762: mov dword [ebp-0x10], 0x172
    // 0x466769..0x46677e: push 0x10; push &rect; push dword [edi]; push 0x1a9; push 0xc8; push esi;
    //                     call [[esi]+0x1c] (BltFast; result unused)
    esi.bltFast(0xc8, 0x1a9, edi.field_0x0, var_1c, 0x10);
  }
  // 0x466781
  var_1c.field_0x0 = 0;                               // 0x466781: mov dword [ebp-0x1c], 0x0
  var_1c.field_0x4 = 0x172;                           // 0x466788: mov dword [ebp-0x18], 0x172
  var_1c.field_0x8 = 0x64;                            // 0x46678f: mov dword [ebp-0x14], 0x64
  var_1c.field_0xc = 0x18b;                           // 0x466796: mov dword [ebp-0x10], 0x18b
  ebx = (edi.field_0x108 - 1) | 0;                    // 0x46679d..0x4667a3: mov ebx, [edi+0x108]; sub ebx, 0x1
  if (ule(ebx, 4)) {                                  // 0x4667a6..0x4667a9: cmp ebx, 0x4; ja 0x466836 (unsigned)
    // 0x4667af: jmp dword [4*ebx + 0x491a34]
    // Table 0x491a34 = [0x4667b6, 0x4667d0, 0x4667ea, 0x466804, 0x46681e]
    switch (ro_u32(0x491a34 + Math.imul(ebx, 4))) {
      case 0x4667b6:
        // 0x4667b6..0x4667cb: push 0x10; push &rect; push dword [edi]; push 0x1b1; push 0xe1; push esi; call [[esi]+0x1c]
        esi.bltFast(0xe1, 0x1b1, edi.field_0x0, var_1c, 0x10);
        break;                                        // 0x4667ce: jmp 0x466836
      case 0x4667d0:
        // 0x4667d0..0x4667e5: push 0x10; push &rect; push dword [edi]; push 0x1b1; push 0xfa; push esi; call [[esi]+0x1c]
        esi.bltFast(0xfa, 0x1b1, edi.field_0x0, var_1c, 0x10);
        break;                                        // 0x4667e8: jmp 0x466836
      case 0x4667ea:
        // 0x4667ea..0x4667ff: push 0x10; push &rect; push dword [edi]; push 0x1b1; push 0x15e; push esi; call [[esi]+0x1c]
        esi.bltFast(0x15e, 0x1b1, edi.field_0x0, var_1c, 0x10);
        break;                                        // 0x466802: jmp 0x466836
      case 0x466804:
        // 0x466804..0x466819: push 0x10; push &rect; push dword [edi]; push 0x1b1; push 0x1c2; push esi; call [[esi]+0x1c]
        esi.bltFast(0x1c2, 0x1b1, edi.field_0x0, var_1c, 0x10);
        break;                                        // 0x46681c: jmp 0x466836
      case 0x46681e:
        // ---- 0x46681e (fragment sub_46681e) ----
        // 0x46681e..0x466833: push 0x10; push &rect; push dword [edi]; push 0x1b1; push 0x1db; push esi; call [[esi]+0x1c]
        esi.bltFast(0x1db, 0x1b1, edi.field_0x0, var_1c, 0x10);
        break;                                        // falls into 0x466836
    }
  }
  // 0x466836
  const var_c = localRef(0);                          // [ebp-0xc] HDC; UNVERIFIED: stack-uninitialised in original
  // 0x466836..0x46683d: lea ecx, [ebp-0xc]; push ecx; push esi; call [[esi]+0x44] (GetDC)
  let eax = esi.getDC(var_c);
  if (eax !== 0) {                                    // 0x466840..0x466842: test eax, eax; jne 0x466a5c
    return eax;                                       // 0x466a5c: eax = GetDC result
  }
  // 0x466848..0x466868: push 0x2; push 0x2; push 0x122; push 0x87; push 0xcd; lea ecx, [edi+0x8]; push ecx;
  //                     push [ebp-0xc]; ecx = [0x477994]; call sub_41a648
  drawShadowedTextAligned(var_c.get(), edi.field_0x8, 0xcd, 0x87, 0x122, 2, 2);
  const ecx_4 = edi.field_0x4;                        // 0x46686d: mov ecx, [edi+0x4]
  if (ecx_4 === 0) {                                  // 0x466870..0x466872: test ecx, ecx; je 0x466887
    // 0x466887..0x4668af: push 0x2; push 0x66; push 0x64; push 0x1b1; push 0x12c;
    //                     push 0x48; push 0x10; ecx = 0x4a0cc0; call sub_467000; push eax; push [ebp-0xc];
    //                     ecx = [0x477994]; call sub_41a648
    const t0 = G.data_4a0cc0.getString(0x10, 0x48);
    drawShadowedTextAligned(var_c.get(), t0, 0x12c, 0x1b1, 0x64, 0x66, 2);
    // 0x4668b4..0x4668dc: same with string 0x49 at x 0x1f4
    const t1 = G.data_4a0cc0.getString(0x10, 0x49);
    drawShadowedTextAligned(var_c.get(), t1, 0x1f4, 0x1b1, 0x64, 0x66, 2);
    // 0x4668e1: jmp 0x4669c9
  } else if (ecx_4 === 1) {                           // 0x466874..0x466877: cmp ecx, 0x1; je 0x4668e6
    // 0x4668e6..0x46690e: string 0x4a at x 0x113 (push 0x2; push 0x66; push 0x64; push 0x1b1; push 0x113; ...)
    const t0 = G.data_4a0cc0.getString(0x10, 0x4a);
    drawShadowedTextAligned(var_c.get(), t0, 0x113, 0x1b1, 0x64, 0x66, 2);
    // 0x466913..0x46693b: string 0x4b at x 0x190
    const t1 = G.data_4a0cc0.getString(0x10, 0x4b);
    drawShadowedTextAligned(var_c.get(), t1, 0x190, 0x1b1, 0x64, 0x66, 2);
    // 0x466940..0x466968: string 0x4c at x 0x20d
    const t2 = G.data_4a0cc0.getString(0x10, 0x4c);
    drawShadowedTextAligned(var_c.get(), t2, 0x20d, 0x1b1, 0x64, 0x66, 2);
    // 0x46696d: jmp 0x4669c9
  } else if (ecx_4 === 2) {                           // 0x466879..0x46687c: cmp ecx, 0x2; je 0x46696f (else jmp 0x4669c9)
    // 0x46696f..0x466997: string 0x4d at x 0x12c
    const t0 = G.data_4a0cc0.getString(0x10, 0x4d);
    drawShadowedTextAligned(var_c.get(), t0, 0x12c, 0x1b1, 0x64, 0x66, 2);
    // 0x46699c..0x4669c4: string 0x4e at x 0x1f4
    const t1 = G.data_4a0cc0.getString(0x10, 0x4e);
    drawShadowedTextAligned(var_c.get(), t1, 0x1f4, 0x1b1, 0x64, 0x66, 2);
  }
  // 0x4669c9..0x4669cf: lea ecx, [edi+0x10c]; [ebp-0x8] = ecx (re-read per pass as [[ebp-0x8]])
  ebx = 0;                                            // 0x4669d2: xor ebx, ebx (byte offset into the row)
  let var_4 = 0xa5;                                   // 0x4669d4: mov dword [ebp-0x4], 0xa5 (y)
  do {
    // 0x4669db..0x4669e5: ecx = [[ebp-0x8]] * 0x48 + ebx; mov ecx, [ecx+0x4e4068]
    const ecx_5 = G.data_4e4068[edi.field_0x10c][ebx >> 2];
    if (ecx_5 !== 0) {                                // 0x4669eb..0x4669ed: test ecx, ecx; je 0x466a0f
      // 0x4669ef..0x466a0a: push 0; push 3; push 0x17c; push [ebp-0x4]; push 0xd2; push ecx; push [ebp-0xc];
      //                     ecx = [0x477994]; call sub_41a648
      drawShadowedTextAligned(var_c.get(), ecx_5, 0xd2, var_4, 0x17c, 3, 0);
    }
    ebx = (ebx + 4) | 0;                              // 0x466a0f: add ebx, 0x4
    var_4 = (var_4 + 0xf) | 0;                        // 0x466a12: add dword [ebp-0x4], 0xf
  } while (ult(ebx, 0x44));                           // 0x466a16..0x466a19: cmp ebx, 0x44; jb 0x4669db (unsigned)
  // 0x466a1b..0x466a24: ecx = [edi+0x10c] * 0x48; mov ecx, [ecx+0x4e40ac] (row element 17, +0x44)
  const ecx_6 = G.data_4e4068[edi.field_0x10c][17];
  if (ecx_6 !== 0) {                                  // 0x466a2a..0x466a2c: test ecx, ecx; je 0x466a53
    // 0x466a2e..0x466a4e: push 0; push 0xcb; push 0x17c; push 0x195; push 0x24e; push ecx; push [ebp-0xc];
    //                     ecx = [0x477994]; call sub_41a648
    drawShadowedTextAligned(var_c.get(), ecx_6, 0x24e, 0x195, 0x17c, 0xcb, 0);
  }
  // 0x466a53..0x466a59: push [ebp-0xc]; push esi; call [[esi]+0x68] (ReleaseDC)
  eax = esi.releaseDC(var_c.get());
  return eax;                                         // 0x466a5c: eax = ReleaseDC result
}

// Original: sub_46681e at 0x46681e
// Not a function: _abi.json "fragment_of": ["sub_4666d0"]; entry 4 of the jump table at 0x491a34
// (dispatch 0x4667af `jmp dword [4*ebx + 0x491a34]`). Its code is ported inline in sub_4666d0 above.
export const sub_46681e = unported('sub_46681e'); // fragment of sub_4666d0 (jump-table case 4), not an entry point

// Original: sub_466a74 at 0x466a74
// Click. __thiscall: ecx = this (mov edi, ecx @0x466a7a; _abi.json Q10), s0 = x, s1 = y (each read as a word;
// compares are unsigned 16-bit), ret 8. Per mode (+0x4) hit-tests the buttons on the row y in (0x1b1, 0x1ca):
// "previous" (dec +0x10c), "next" (inc +0x10c) or "close" (returns 1). Each hit plays sound 0 (sub_41d670).
/** Hit-tests prev/next/close buttons; pages tips or returns 1 to close. */
export function handleHelpWindowClick(helpWin, x, y) {
  const edi = helpWin;                                    // 0x466a7a: mov edi, ecx
  const bx = lo16u(x);                               // 0x466a7c: mov bx, word [ebp+0x8]
  const si = lo16u(y);                               // 0x466a80: mov si, word [ebp+0xc]
  let target;                                         // 0x466ae8 (prev), 0x466b85 (next), 0x466c06 (close), 0 (none)
  const ecx_1 = edi.field_0x4;                        // 0x466a84: mov ecx, [edi+0x4]
  if (ecx_1 === 0) {                                  // 0x466a87..0x466a89: test ecx, ecx; je 0x466a9f
    // 0x466a9f..0x466ab9: cmp bx, 0xfa; jbe; cmp bx, 0x15e; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jb 0x466c06
    if (bx > 0xfa && bx < 0x15e && si > 0x1b1 && si < 0x1ca) {
      target = 0x466c06;
    // 0x466abf..0x466ad9: cmp bx, 0x1c2; jbe; cmp bx, 0x226; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jb 0x466b85
    } else if (bx > 0x1c2 && bx < 0x226 && si > 0x1b1 && si < 0x1ca) {
      target = 0x466b85;
    } else {
      target = 0;                                     // 0x466adf
    }
  } else if (ecx_1 === 1) {                           // 0x466a8b..0x466a8e: cmp ecx, 0x1; je 0x466b1d
    // 0x466b1d..0x466b37: cmp bx, 0xe1; jbe; cmp bx, 0x145; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jb 0x466ae8
    if (bx > 0xe1 && bx < 0x145 && si > 0x1b1 && si < 0x1ca) {
      target = 0x466ae8;
    // 0x466b39..0x466b53: cmp bx, 0x15e; jbe; cmp bx, 0x1c2; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jb 0x466c06
    } else if (bx > 0x15e && bx < 0x1c2 && si > 0x1b1 && si < 0x1ca) {
      target = 0x466c06;
    // 0x466b59..0x466b7f: cmp bx, 0x1db; jbe 0x466adf; cmp bx, 0x23f; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466adf
    } else if (bx > 0x1db && bx < 0x23f && si > 0x1b1 && si < 0x1ca) {
      target = 0x466b85;
    } else {
      target = 0;                                     // 0x466adf
    }
  } else if (ecx_1 === 2) {                           // 0x466a94..0x466a97: cmp ecx, 0x2; je 0x466bba
    // 0x466bba..0x466bd4: cmp bx, 0xfa; jbe; cmp bx, 0x15e; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jb 0x466ae8
    if (bx > 0xfa && bx < 0x15e && si > 0x1b1 && si < 0x1ca) {
      target = 0x466ae8;
    // 0x466bda..0x466c00: cmp bx, 0x1c2; jbe 0x466adf; cmp bx, 0x226; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466adf
    } else if (bx > 0x1c2 && bx < 0x226 && si > 0x1b1 && si < 0x1ca) {
      target = 0x466c06;
    } else {
      target = 0;                                     // 0x466adf
    }
  } else {
    target = 0;                                       // 0x466a9d: jmp 0x466adf
  }
  if (target === 0x466ae8) {
    G.data_477994.playSound(0, 0);                  // 0x466ae8..0x466af2: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
    edi.field_0x10c = (edi.field_0x10c - 1) | 0;      // 0x466af7: dec dword [edi+0x10c]
    // 0x466afd..0x466b06: ecx = [edi+0x10c]; push ecx; ecx = edi; call sub_466d64 (ret 4)
    setHelpWindowTip(edi, edi.field_0x10c);
    // 0x466b0b..0x466b0f: push esi; push ebx; ecx = edi; call sub_466c21 (ret 8). The upper 16 bits of esi/ebx are
    // the caller's stale registers; sub_466c21 reads both slots only as words (0x466c29, 0x466c2d), so si/bx are passed.
    updateHelpWindowHover(edi, bx, si);
    return 0;                                         // 0x466b14: xor eax, eax
  }
  if (target === 0x466b85) {
    G.data_477994.playSound(0, 0);                  // 0x466b85..0x466b8f: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
    edi.field_0x10c = (edi.field_0x10c + 1) | 0;      // 0x466b94: inc dword [edi+0x10c]
    // 0x466b9a..0x466ba3: ecx = [edi+0x10c]; push ecx; ecx = edi; call sub_466d64 (ret 4)
    setHelpWindowTip(edi, edi.field_0x10c);
    // 0x466ba8..0x466bac: push esi; push ebx; ecx = edi; call sub_466c21 (word reads, see above)
    updateHelpWindowHover(edi, bx, si);
    return 0;                                         // 0x466bb1: xor eax, eax
  }
  if (target === 0x466c06) {
    G.data_477994.playSound(0, 0);                  // 0x466c06..0x466c10: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
    return 1;                                         // 0x466c15: mov eax, 0x1
  }
  return 0;                                           // 0x466adf: xor eax, eax
}

// Original: sub_466c21 at 0x466c21
// Hover. __thiscall: ecx = this (mov edx, ecx @0x466c27), s0 = x, s1 = y (each read as a word; compares are
// unsigned 16-bit), ret 8. Sets +0x108 to the hovered button (0 none; mode 0/2: 2 or 4; mode 1: 1, 3 or 5) and
// plays sound 9 (sub_41d670) when it changes to a nonzero button.
/** Sets the hovered help window button and plays a sound when it changes. */
export function updateHelpWindowHover(helpWin, x, y) {
  const edx = helpWin;                                    // 0x466c27: mov edx, ecx
  const bx = lo16u(x);                               // 0x466c29: mov bx, word [ebp+0x8]
  const si = lo16u(y);                               // 0x466c2d: mov si, word [ebp+0xc]
  // 0x466c31: lea ecx, [edx+0x108]
  const edi = edx.field_0x108;                        // 0x466c37: mov edi, [ecx]
  edx.field_0x108 = 0;                                // 0x466c39: mov dword [ecx], 0x0
  let eax = edx.field_0x4;                            // 0x466c3f: mov eax, [edx+0x4]
  // 0x466c42..0x466c50: test eax, eax; je 0x466c55; cmp eax, 0x2; je 0x466c55; cmp eax, 0x1; je 0x466caf; jmp 0x466d1d
  if (eax === 0 || eax === 2) {
    // 0x466c55..0x466c6f: cmp bx, 0xfa; jbe; cmp bx, 0x15e; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466c7b
    if (bx > 0xfa && bx < 0x15e && si > 0x1b1 && si < 0x1ca) {
      edx.field_0x108 = 2;                            // 0x466c71: mov dword [edx+0x108], 0x2
    }
    // 0x466c7b..0x466ca1: cmp bx, 0x1c2; jbe; cmp bx, 0x226; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466d1d
    if (bx > 0x1c2 && bx < 0x226 && si > 0x1b1 && si < 0x1ca) {
      edx.field_0x108 = 4;                            // 0x466ca3: mov dword [edx+0x108], 0x4
    }
    // 0x466cad: jmp 0x466d1d
  } else if (eax === 1) {
    // 0x466caf..0x466cc9: cmp bx, 0xe1; jbe; cmp bx, 0x145; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466cd1
    if (bx > 0xe1 && bx < 0x145 && si > 0x1b1 && si < 0x1ca) {
      edx.field_0x108 = 1;                            // 0x466ccb: mov dword [ecx], 0x1 (ecx = edx+0x108)
    }
    // 0x466cd1..0x466ceb: cmp bx, 0x15e; jbe; cmp bx, 0x1c2; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466cf7
    if (bx > 0x15e && bx < 0x1c2 && si > 0x1b1 && si < 0x1ca) {
      edx.field_0x108 = 3;                            // 0x466ced: mov dword [edx+0x108], 0x3
    }
    // 0x466cf7..0x466d11: cmp bx, 0x1db; jbe; cmp bx, 0x23f; jae; cmp si, 0x1b1; jbe; cmp si, 0x1ca; jae 0x466d1d
    if (bx > 0x1db && bx < 0x23f && si > 0x1b1 && si < 0x1ca) {
      edx.field_0x108 = 5;                            // 0x466d13: mov dword [edx+0x108], 0x5
    }
  }
  // 0x466d1d
  eax = edx.field_0x108;                              // 0x466d1d: mov eax, [edx+0x108]
  // 0x466d23..0x466d2b: xor ecx, ecx; cmp eax, ecx; jle 0x466d3b (signed); cmp eax, edi; je 0x466d3b
  if ((eax | 0) > 0 && eax !== edi) {
    // 0x466d2d..0x466d36: push ecx (0); push 0x9; ecx = [0x477994]; call sub_41d670 (ret 8)
    eax = G.data_477994.playSound(9, 0);
  }
  return eax;                                         // 0x466d3b: eax = [edx+0x108] or sub_41d670's result
}

// Original: sub_466d42 at 0x466d42
// __thiscall: ecx = this (mov ebx, ecx @0x466d47; _abi.json Q10), plain `ret`. Restores the +0x0 surface; when
// Restore returns 0 the bitmap is reloaded (sub_466666, result unused). Returns Restore's result.
/** Restores the help window surface, reloading the bitmap when Restore succeeds. */
export function restoreHelpWindowSurface(helpWin) {
  const ebx = helpWin;                                    // 0x466d47: mov ebx, ecx
  const ecx_1 = ebx.field_0x0;                        // 0x466d49: mov ecx, [ebx]
  const esi = ecx_1.restore();              // 0x466d4b..0x466d51: push ecx; ecx = [ecx]; call [ecx+0x6c] (Restore); mov esi, eax
  if (esi === 0) {                                    // 0x466d53..0x466d55: test esi, esi; jne 0x466d5e
    loadHelpWindowBitmap(ebx);                                  // 0x466d57..0x466d59: ecx = ebx; call sub_466666
  }
  return esi;                                         // 0x466d5e: mov eax, esi
}

// Original: sub_466d64 at 0x466d64
// __thiscall: ecx = this (mov edx, ecx @0x466d67), s0 = tip index, ret 4. Clamps the index into +0x10c and sets
// the page mode +0x4: s0 <= 0 → (0, mode 0); s0 >= 0x15 → (0x15, mode 2); else (s0, mode 1).
// Returns eax: 0 on the first path, 0x15 on the other two (mov al, 0x15 over eax = 0).
/** Clamps the tip index to 0..0x15 and sets the page mode (first, middle, last). */
export function setHelpWindowTip(helpWin, tipIndex) {
  const edx = helpWin;                                    // 0x466d67: mov edx, ecx
  const ecx_1 = tipIndex;                                   // 0x466d69: mov ecx, [ebp+0x8]
  let eax = 0;                                        // 0x466d6c: xor eax, eax
  if ((ecx_1 | 0) <= eax) {                           // 0x466d6e..0x466d70: cmp ecx, eax; jg 0x466d7d (signed)
    edx.field_0x10c = eax;                            // 0x466d72: mov [edx+0x10c], eax
    edx.field_0x4 = eax;                              // 0x466d78: mov [edx+0x4], eax
    return eax;                                       // 0x466d7b: jmp 0x466d9f
  }
  eax = 0x15;                                         // 0x466d7d: mov al, 0x15 (eax was 0)
  if ((ecx_1 | 0) >= eax) {                           // 0x466d7f..0x466d81: cmp ecx, eax; jl 0x466d92 (signed)
    edx.field_0x10c = eax;                            // 0x466d83: mov [edx+0x10c], eax
    edx.field_0x4 = 2;                                // 0x466d89: mov dword [edx+0x4], 0x2
    return eax;                                       // 0x466d90: jmp 0x466d9f
  }
  edx.field_0x10c = ecx_1 | 0;                        // 0x466d92: mov [edx+0x10c], ecx
  edx.field_0x4 = 1;                                  // 0x466d98: mov dword [edx+0x4], 0x1
  return eax;                                         // 0x466d9f: eax = 0x15
}

