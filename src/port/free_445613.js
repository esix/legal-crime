// free_445613.js — free functions (no owning class per _owners_final.json), batch B_445613.
// Strict port of: sub_445613, sub_445820, sub_4458d0, sub_445930, sub_445950, sub_445970, sub_445990,
// sub_4459b0, sub_446d40, sub_4470d0, sub_4471d0, sub_447660, sub_447743, sub_447870, sub_4479e0 (fragment).
//
// Representations used in this file:
//  - TCP server object (ctor sub_445470: +0x0 SOCKET = -1, +0x4 CList, +0x14 CList, +0x24 int32, +0x28 int16).
//    It has no entry in _layouts.json (spec gap); its fields are accessed as field_0x0 / field_0x24 and its two
//    embedded CLists as the nested objects field_0x4 / field_0x14 (§4: `this+4` → arg1.field_0x4).
//  - Items of the CList at +0x4 are CRefItem_48d8d0 objects (Network.md: field_0x8 error code, field_0xc SOCKET).
//  - WSOCK32 import thunks are called by import name (crt-library.md import table): sub_472c1a = jmp [0x401db4]
//    WSOCK32 #18 select; sub_472c32 = jmp [0x401dc4] #115 WSAStartup; sub_472c38 = jmp [0x401dc8] #116 WSACleanup.
//    [0x401f14] = Sleep.
//  - fd_set / timeval / WSADATA stack locals have no W32_* layout (spec gap): raw buffers, fd_set as an
//    Int32Array(0x41) (only ever accessed as dwords: [0] fd_count, [1 + i] fd_array[i]), timeval as Int32Array(2),
//    WSADATA as Uint8Array(0x190) (same choice as CCListCommunication_part2.js sub_440c90).
//  - MIDIHDR record (sub_446d40 s0) is a 'MIDIHDR_block' struct object (Audio.md §7.2); its field_0x0 (lpData)
//    is a byte view of the record's data area. The source descriptor (sub_446d40 s1, a 3-dword local of
//    sub_446b70 at [ebp-0x4c]) has no layout (spec gap): field_0x0 = byte view of the source data, field_0x8 =
//    remaining byte count. Byte pointers advanced inside sub_446d40 are kept as integer offsets from those views;
//    dword accesses go through rd32 / wr32.
//  - The visibility grid (sub_4470d0..sub_447870 buf) is a byte buffer (G.data_4a0fa4 / G.data_4a14b4 /
//    CCharacter field_0xe4, §12c). Packed cell positions are one int32 slot (lo16 x, hi16 y; pack16 / lo16s / hi16s).
//  - Word stack slots pushed as `push ecx` / `push esi` (16-bit value in the low word, stale caller bits in the
//    high word) are passed as the 16-bit value: every callee reads those slots only as words, or (sub_4470d0
//    0x44710c / 0x447117 `add edx, dword`) keeps only the low 16 bits of the sum.
//  - x87 values are X87 objects.
// <imports>
import { G } from "../runtime/globals.js";
import { cadd, hi16s, lo16s, pack16, rd16u, rd32, uge, ugt, ule, ult, unported, wr32 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_18, Sleep } from "../runtime/win32.js";
import { add, fcomSW, fromInt32, sqrt, toDouble } from "../runtime/x87.js";
import { crtBeginThread, memmove, pow } from "./crt.js";
import { createListenSocket } from "./free_433b20.js";
import { acceptServerConnection } from "./free_443ae4.js";
// </imports>

// Original: sub_445613 at 0x445613
// __fastcall (ecx = server object, called from the thread entry sub_4455f2 @0x445607). Network service loop:
// accept (sub_445558), receive/send state machines on every connection item, purge failed items, then select()
// with a 100 ms timeout; repeats while G.data_48d8cc != 0.
/** Network service loop: accept, receive/send on connections, purge failed ones, select(). */
export function runTcpServerLoop(server) {
  const var_128 = server;                                // 0x44561f: mov [ebp-0x128], ecx
  // [ebp-0x124..ebp-0x21]: fd_set (fd_count + fd_array[64]); [ebp-0x20..ebp-0x19]: timeval {tv_sec, tv_usec}
  const var_124 = new Int32Array(0x41);                // stack fd_set: raw dword buffer (§12c; no W32_FD_SET layout)
  const var_20 = new Int32Array(2);                    // stack timeval (§12c; no W32_TIMEVAL layout)
  let ebx = 0;
  let edi = 0;
  if (G.data_48d8cc === 0) {                           // 0x445625..0x44562c: cmp dword [0x48d8cc], 0; je 0x445741
    return; // eax not set: original returns caller's stale eax
  }
  // 0x445632..0x445641: eax = this+4; [ebp-0xc] = [ebp-0x18] = [ebp-0x14] = eax
  const var_c = var_128.field_0x4;
  const var_18 = var_c;
  const var_14 = var_c;
  // 0x445644..0x44564d: [ebp-0x8] = this+0x24 (pointer to the int32 field; only written through @0x4456a7)
  const esi = var_c;                                   // 0x445650: mov esi, eax
  // 0x445652..0x44565e: eax = this+0x14; [ebp-0x4] = [ebp-0x10] = eax
  const var_4 = var_128.field_0x14;
  const var_10 = var_4;
  do {
    acceptServerConnection(var_128);                               // 0x445661..0x445667: mov ecx, [ebp-0x128]; call sub_445558
    // 0x44566c..0x445676: push 4; mov ecx, [ebp-0xc]; call sub_41f3c2; mov ebx, eax
    ebx = var_c.navigate(4);
    if (ebx !== 0) {                                   // 0x445678..0x44567a: test ebx, ebx; jne 0x445748
      do {
        ebx.processReceive();                               // 0x445748..0x44574a: mov ecx, ebx; call sub_445098
        ebx = var_18.navigate(5);                   // 0x44574f..0x445759: push 5; mov ecx, [ebp-0x18]; call; mov ebx, eax
      } while (ebx !== 0);                             // 0x44575b..0x44575d: test ebx, ebx; jne 0x445748
      // 0x44575f: jmp 0x445680
    }
    ebx = var_c.navigate(4);                        // 0x445680..0x44568a: push 4; mov ecx, [ebp-0xc]; call; mov ebx, eax
    if (ebx !== 0) {                                   // 0x44568c..0x44568e: test ebx, ebx; jne 0x445764
      do {
        ebx.processSend();                               // 0x445764..0x445766: mov ecx, ebx; call sub_4452e0
        ebx = var_14.navigate(5);                   // 0x44576b..0x445775: push 5; mov ecx, [ebp-0x14]; call; mov ebx, eax
      } while (ebx !== 0);                             // 0x445777..0x445779: test ebx, ebx; jne 0x445764
      // 0x44577b: jmp 0x445694
    }
    ebx = var_c.navigate(4);                        // 0x445694..0x44569e: push 4; mov ecx, [ebp-0xc]; call; mov ebx, eax
    if (ebx === 0) {                                   // 0x4456a0..0x4456a2: test ebx, ebx; jne 0x4456ad
      var_128.field_0x24 = 0;                          // 0x4456a4..0x4456a7: mov ecx, [ebp-0x8]; mov dword [ecx], 0
    }
    if (ebx !== 0) {                                   // 0x4456ad..0x4456af: test ebx, ebx; jne 0x4457a6
      do {
        // 0x4457a6..0x4457af: mov ecx, ebx; call sub_445990; test eax, eax; jne 0x445780
        if (getConnectionError(ebx) !== 0) {
          esi.removeCurrent();                             // 0x445780..0x445782: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                             // 0x445787..0x445789: test ebx, ebx; je 0x445793
            ebx.destroy(1);                   // 0x44578b..0x445791: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = esi.navigate(4);                    // 0x445793..0x44579c: push 4; mov ecx, esi; call; mov ebx, eax
        } else {
          ebx = esi.navigate(5);                    // 0x4457b1..0x4457ba: push 5; mov ecx, esi; call; mov ebx, eax
          // 0x4457bc: jmp 0x44579e
        }
      } while (ebx !== 0);                             // 0x44579e..0x4457a0: test ebx, ebx; je 0x4456b5 (else 0x4457a6)
    }
    ebx = var_4.navigate(4);                        // 0x4456b5..0x4456bf: push 4; mov ecx, [ebp-0x4]; call; mov ebx, eax
    if (ebx !== 0) {                                   // 0x4456c1..0x4456c3: test ebx, ebx; jne 0x4457be
      do {
        var_10.removeCurrent();                            // 0x4457be..0x4457c1: mov ecx, [ebp-0x10]; call sub_41f670
        if (ebx !== 0) {                               // 0x4457c6..0x4457c8: test ebx, ebx; je 0x4457d2
          ebx.destroy(1);                     // 0x4457ca..0x4457d0: push 1; mov ecx, ebx; call [[ebx]]
        }
        ebx = var_10.navigate(4);                   // 0x4457d2..0x4457dc: push 4; mov ecx, [ebp-0x10]; call; mov ebx, eax
      } while (ebx !== 0);                             // 0x4457de..0x4457e0: test ebx, ebx; jne 0x4457be
      // 0x4457e2: jmp 0x4456c9
    }
    const ecx = 0;                                     // 0x4456c9: xor ecx, ecx
    var_124[0] = ecx;                                  // 0x4456cb: mov [ebp-0x124], ecx (fd_count)
    edi = 1;                                           // 0x4456d1: mov edi, 0x1
    if (ult(ecx, 0x40)) {                              // 0x4456d6..0x4456d9: cmp ecx, 0x40; jae 0x4456f6
      // 0x4456db..0x4456ef: ecx = [this]; edx = fd_count; fd_count++; fd_array[edx] = ecx
      const edx = var_124[0];
      var_124[0] = (var_124[0] + 1) | 0;
      var_124[1 + edx] = var_128.field_0x0 | 0;
    }
    ebx = var_c.navigate(4);                        // 0x4456f6..0x445700: push 4; mov ecx, [ebp-0xc]; call; mov ebx, eax
    if (ebx !== 0) {                                   // 0x445702..0x445704: test ebx, ebx; jne 0x4457e7
      // The loop never advances ebx (original behaviour): it re-adds the first item's socket until edi reaches 0x40.
      do {
        if (ult(var_124[0], 0x40)) {                   // 0x4457e7..0x4457ee: cmp dword [ebp-0x124], 0x40; jae 0x44580a
          const eax = getConnectionSocket(ebx);                 // 0x4457f0..0x4457f2: mov ecx, ebx; call sub_4459b0
          // 0x4457f7..0x445803: ecx = fd_count; fd_count++; fd_array[ecx] = eax
          const idx = var_124[0];
          var_124[0] = (var_124[0] + 1) | 0;
          var_124[1 + idx] = eax | 0;
        }
        edi = (edi + 1) | 0;                           // 0x44580a: inc edi
        if (uge(edi, 0x40)) break;                     // 0x44580b..0x44580e: cmp edi, 0x40; jae 0x44570a
      } while (ebx !== 0);                             // 0x445814..0x445816: test ebx, ebx; jne 0x4457e7 (else jmp 0x44570a)
    }
    // 0x44570a..0x44570f: xor ecx, ecx; [ebp-0x20] = 0 (tv_sec); [ebp-0x1c] = 0x186a0 (tv_usec = 100000)
    var_20[0] = 0;
    var_20[1] = 0x186a0;
    // 0x445716..0x445724: push &timeval; push 0; push 0; push &fd_set; push edi; call sub_472c1a (select)
    const eax = Ordinal_WSOCK32_18(edi, var_124, 0, 0, var_20);
    if ((eax | 0) < 0) {                               // 0x445729..0x44572d: xor ecx, ecx; cmp eax, ecx; jns 0x445735
      G.data_48d8cc = 0;                               // 0x44572f: mov [0x48d8cc], ecx
    }
  } while (G.data_48d8cc !== 0);                       // 0x445735..0x44573b: cmp [0x48d8cc], ecx; jne 0x445661
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Original: sub_445820 at 0x445820
// ecx = server object (_abi.json Q10: no direct call site, ecx read before write @0x445877). Starts the network
// service: WSAStartup(1.1), listening socket from sub_433b20(0x9c5) into +0x0, sets the run flag 0x48d8cc and starts
// the service thread sub_4455f2 (_beginthread). Returns 0 on success, 1..4 on the failure points.
/** Starts WinSock, opens the listening socket and the server thread; returns 0 or error 1..4. */
export function startTcpServer(server) {
  const var_194 = server;                                // 0x445829: mov [ebp-0x194], ecx
  const var_190 = new Uint8Array(0x190);               // [ebp-0x190..ebp-0x1]: WSADATA (no W32_WSADATA layout; §12c)
  // 0x44582f..0x44583b: lea eax, [ebp-0x190]; push eax; push 0x101; call sub_472c32 (WSAStartup)
  let eax = Ordinal_WSOCK32_115(0x101, var_190);
  if (eax !== 0) {                                     // 0x445840..0x445842: test eax, eax; je 0x44584d
    return 1;                                          // 0x445844: mov eax, 0x1
  }
  // 0x44584d..0x445855: mov al, 1; cmp byte [ebp-0x190], al; jne 0x4458b3 (wVersion low byte)
  // 0x445857..0x445865: movzx eax, word [ebp-0x190]; sar eax, 8; mov cl, 1; cmp al, cl; jne 0x4458b3 (high byte)
  if (var_190[0] !== 1 || ((rd16u(var_190, 0) >> 8) & 0xff) !== 1) {
    Ordinal_WSOCK32_116();                             // 0x4458b3: call sub_472c38 (WSACleanup)
    return 2;                                          // 0x4458b8: mov eax, 0x2
  }
  eax = createListenSocket(0x9c5);                             // 0x445867..0x44586c: push 0x9c5; call sub_433b20 (add esp, 4 @0x445879)
  var_194.field_0x0 = eax | 0;                         // 0x445871..0x445877: mov ecx, [ebp-0x194]; mov [ecx], eax
  if ((eax | 0) === -1) {                              // 0x44587c..0x445883: mov edx, 0xffffffff; cmp eax, edx; je 0x4458c1
    return 3;                                          // 0x4458c1: mov eax, 0x3
  }
  G.data_48d8cc = 1;                                   // 0x445885: mov dword [0x48d8cc], 0x1
  // 0x44588f..0x445897: push ecx (this); push 0; push 0x4455f2; call sub_46cc10 (_beginthread); add esp, 0xc
  eax = crtBeginThread(0x4455f2, 0, var_194);
  // 0x44589f..0x4458ad: mov ecx, 0xffffffff; cmp eax, ecx; mov eax, 0x4; je 0x4458af; xor eax, eax
  if ((eax | 0) === -1) {
    return 4;
  }
  return 0;
}

// Original: sub_4458d0 at 0x4458d0
// Stop request: clears the run flag 0x48d8cc and, if it was set, waits 500 ms. No params.
/** Clears the server run flag and waits 500 ms if it was running. */
export function stopTcpServer() {
  const ecx = G.data_48d8cc;                           // 0x4458d3: mov ecx, [0x48d8cc]
  G.data_48d8cc = 0;                                   // 0x4458d9: mov dword [0x48d8cc], 0x0
  if (ecx !== 0) {                                     // 0x4458e3..0x4458e5: test ecx, ecx; je 0x4458f2
    Sleep(0x1f4);                                      // 0x4458e7..0x4458ec: push 0x1f4; call [0x401f14] (Sleep)
  }
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Original: sub_445930 at 0x445930
// __fastcall (ecx = server object; callers sub_445098 @0x4450d1, sub_4452e0 @0x44531b pass item.field_0x14).
// Returns this+0x14 = the embedded CList (§12b: a pointer to offset 0 of a nested struct is the object itself).
/** Returns the server's embedded broadcast packet CList at +0x14. */
export function getServerBroadcastList(server) {
  return server.field_0x14;                              // 0x445934..0x44593a: mov [ebp-4], ecx; mov eax, [ebp-4]; add eax, 0x14
}

// Original: sub_445950 at 0x445950
// __thiscall (ecx = server object), ret 4. Setter of +0x24; eax = the argument.
/** Stores value into the server's start flag at +0x24 and returns it. */
export function setServerStartFlag(server, value) {
  const eax = value;                                      // 0x445957: mov eax, [ebp+0x8]
  server.field_0x24 = eax | 0;                           // 0x44595a..0x44595d: mov ecx, [ebp-4]; mov [ecx+0x24], eax
  return eax;                                          // 0x445963: ret 0x4 (eax = argument)
}

// Original: sub_445970 at 0x445970
// __fastcall (ecx = server object). Getter of +0x24.
/** Returns the server's start flag at +0x24. */
export function getServerStartFlag(server) {
  return server.field_0x24;                              // 0x445977..0x44597a: mov eax, [ebp-4]; mov eax, [eax+0x24]
}

// Original: sub_445990 at 0x445990
// __fastcall (ecx = CRefItem_48d8d0 connection item, caller sub_445613 @0x4457a8). Getter of +0x8 (error code).
/** Returns a server connection item's error code at +0x8. */
export function getConnectionError(connection) {
  return connection.field_0x8;                               // 0x445997..0x44599a: mov eax, [ebp-4]; mov eax, [eax+0x8]
}

// Original: sub_4459b0 at 0x4459b0
// __fastcall (ecx = CRefItem_48d8d0 connection item, caller sub_445613 @0x4457f2). Getter of +0xc (SOCKET).
/** Returns a server connection item's SOCKET at +0xc. */
export function getConnectionSocket(connection) {
  return connection.field_0xc;                               // 0x4459b7..0x4459ba: mov eax, [ebp-4]; mov eax, [eax+0xc]
}

// Original: sub_446d40 at 0x446d40
// stdcall, ret 8 (Audio.md: compressed-MIDS expander; the caller's ecx is not read). s0 = MIDIHDR record
// (MIDIHDR_block), s1 = source descriptor {+0 src ptr, +8 byte count}. Expands {delta, event[, params]} triples into
// MIDIEVENT {delta, streamID = 0, event[, params]} at lpData; sets s0.field_0x8 (dwBytesRecorded). Returns 1 / 0.
/** Expands compressed MIDS events into MIDIEVENTs in the MIDIHDR buffer; returns 1 or 0. */
export function expandMidiStreamBlock(midiHeader, source) {
  const ecx = source;                                      // 0x446d49: mov ecx, [ebp+0xc]
  const src = ecx.field_0x0;                           // 0x446d4c: mov edi, [ecx] (src pointer; byte view)
  let edi = 0;                                         // edi kept as a byte offset into src
  const edx = midiHeader;                                      // 0x446d4e: mov edx, [ebp+0x8]
  const dst = edx.field_0x0;                           // 0x446d51..0x446d53: mov eax, [edx]; mov [ebp-8], eax (lpData)
  let var_8 = 0;                                       // [ebp-0x8] kept as a byte offset into dst
  let var_4 = edx.field_0x4 >>> 0;                     // 0x446d56..0x446d59: mov edx, [edx+4]; mov [ebp-4], edx
  let esi = ecx.field_0x8 >>> 0;                       // 0x446d5c: mov esi, [ecx+0x8]
  if ((esi & 0x3) !== 0) {                             // 0x446d5f..0x446d65: test esi, 0x3; jne 0x446dfa
    return 0;                                          // 0x446dfa: xor eax, eax; ret 0x8
  }
  if (esi !== 0) {                                     // 0x446d6b..0x446d6d: test esi, esi; jne 0x446d88
    do {
      if (ult(var_4, 0xc)) {                           // 0x446d88..0x446d8c: cmp dword [ebp-4], 0xc; jb 0x446dfa
        return 0;
      }
      // 0x446d8e..0x446d9c: ecx = [edi]; edi += 4; [var_8] = ecx; var_8 += 4 (dwDeltaTime)
      wr32(dst, var_8, rd32(src, edi));
      edi = edi + 4;
      var_8 = var_8 + 4;
      esi = (esi - 4) >>> 0;                           // 0x446d9e..0x446da3: mov ecx, 0x4; sub esi, ecx
      var_4 = (var_4 - 4) >>> 0;                       // 0x446da5: sub dword [ebp-4], ecx
      // 0x446da8..0x446db0: xor edx, edx; eax = var_8; var_8 += 4; [eax] = 0 (dwStreamID)
      wr32(dst, var_8, 0);
      var_8 = var_8 + 4;
      var_4 = (var_4 - 4) >>> 0;                       // 0x446db2: sub dword [ebp-4], ecx
      if (esi === 0) {                                 // 0x446db5..0x446db7: test esi, esi; je 0x446dfa
        return 0;
      }
      let ebx = 0;                                     // 0x446db9: mov ebx, edx (0)
      const ev = rd32(src, edi);                       // 0x446dbb: mov ecx, [edi]
      if ((ev & 0x80000000) !== 0) {                   // 0x446dbd..0x446dc3: test ecx, 0x80000000; je 0x446dcd
        ebx = ev & 0xffffff;                           // 0x446dc5..0x446dc7: mov ebx, ecx; and ebx, 0xffffff
      }
      // 0x446dcd..0x446dd0: add ebx, 0x3; and bl, 0xfc (clears the two low bits of ebx)
      ebx = ((ebx + 3) & 0xfffffffc) >>> 0;
      // 0x446dd3..0x446de1: ecx = [edi]; edi += 4; [var_8] = ecx; var_8 += 4 (dwEvent)
      wr32(dst, var_8, rd32(src, edi));
      edi = edi + 4;
      var_8 = var_8 + 4;
      esi = (esi - 4) >>> 0;                           // 0x446de3..0x446de8: mov ecx, 0x4; sub esi, ecx
      var_4 = (var_4 - 4) >>> 0;                       // 0x446dea: sub dword [ebp-4], ecx
      if (ebx !== 0) {                                 // 0x446ded..0x446def: test ebx, ebx; je 0x446e12
        if (ugt(ebx, esi)) {                           // 0x446df1..0x446df3: cmp ebx, esi; ja 0x446dfa
          return 0;
        }
        if (!ule(ebx, var_4)) {                        // 0x446df5..0x446df8: cmp ebx, [ebp-4]; jbe 0x446e05
          return 0;                                    // 0x446dfa: xor eax, eax
        }
        // 0x446e05..0x446e0f: push ebx; push edi; push [ebp-8]; call sub_469380 (memmove); add esp, 0xc
        memmove(cadd(dst, var_8), cadd(src, edi), ebx);
      }
      const step = ((ebx >>> 2) << 2) >>> 0;           // 0x446e12..0x446e17: mov ecx, ebx; shr ecx, 2; shl ecx, 2
      var_8 = var_8 + step;                            // 0x446e1a: add [ebp-8], ecx
      edi = edi + step;                                // 0x446e1d: add edi, ecx
      esi = (esi - ebx) >>> 0;                         // 0x446e1f: sub esi, ebx
      var_4 = (var_4 - ebx) >>> 0;                     // 0x446e21: sub [ebp-4], ebx
    } while (esi !== 0);                               // 0x446e24..0x446e26: test esi, esi; jne 0x446d88 (else jmp 0x446d6f)
  }
  // 0x446d6f..0x446d77: eax = [ebp-8]; ecx = [ebp+8]; sub eax, [ecx]; mov [ecx+8], eax
  // ([ebp-8] - lpData = the byte offset var_8, s0.field_0x0 being the same view read @0x446d51)
  midiHeader.field_0x8 = var_8 >>> 0;
  return 1;                                            // 0x446d7a: mov eax, 0x1; ret 0x8
}

// Original: sub_447743 at 0x447743
// cdecl, 4 slots: s0 = world, s1 = visibility buffer, s2 = packed centre cell, s3 = r (word). No direct call site
// in capone_text.dis. Plain-disc visibility: for every (dx, dy) in [-r, r]^2 clears the buffer byte, then sets it to 1
// when the cell is valid, its object answers vtable +0x168 nonzero and sqrt(dx^2 + dy^2) < r.
/** Marks see-through cells within radius of the centre in a (2r+1)^2 visibility buffer. */
export function computeDiscVisibility(world, visBuffer, packedCenter, radius) {
  const esi = world;                                      // 0x44774c: mov esi, [ebp+0x8]
  const di = lo16s(radius);                                // 0x44774f: mov di, word [ebp+0x14]
  // 0x447753..0x447757: mov eax, edi; add eax, eax; inc eax (only ax is used, @0x447770 movsx ecx, ax)
  let eax = (2 * di + 1) | 0;
  // 0x447758..0x44775c: mov ecx, edi; neg ecx; mov word [ebp-0x28], cx
  let var_28 = lo16s(-di);
  if (var_28 > di) {                                   // 0x447760..0x447763: cmp cx, di; jg 0x447866
    // UNVERIFIED: eax = 2*edi + 1 with the caller's upper edi bits; the 16-bit-derived value is returned.
    return eax;
  }
  const var_16 = var_28;                               // 0x447769: mov word [ebp-0x16], cx
  const ebx = di;                                      // 0x44776d: movsx ebx, di
  const var_20 = lo16s(eax);                           // 0x447770..0x447773: movsx ecx, ax; mov [ebp-0x20], ecx
  do {
    let var_26 = var_16;                               // 0x447776..0x44777a: mov cx, word [ebp-0x16]; mov word [ebp-0x26], cx
    if (var_26 <= di) {                                // 0x44777e..0x447781: cmp cx, di; jg 0x447855
      const var_1c = var_28;                           // 0x447787..0x44778b: movsx ecx, word [ebp-0x28]; mov [ebp-0x1c], ecx
      // 0x44778e..0x447795: mov cx, word [ebp-0x28]; add ecx, [ebp+0x10]; mov word [ebp-0x18], cx
      const var_18 = (var_28 + packedCenter) & 0xffff;
      do {
        // 0x447799..0x4477a9: movsx ecx, word [ebp-0x26]; add ecx, ebx; imul ecx, [ebp-0x20]; add ecx, [ebp+0xc];
        // add ecx, [ebp-0x1c]; add ecx, ebx
        const var_4 = (Math.imul((var_26 + ebx) | 0, var_20) + var_1c + ebx) | 0;   // [ebp-0x4] = ecx @0x4477c4
        visBuffer[var_4] = 0;                                 // 0x4477ab: mov byte [ecx], 0x0
        const var_24 = var_18;                         // 0x4477ae..0x4477b2: mov dx, word [ebp-0x18]; mov word [ebp-0x24], dx
        // 0x4477b6..0x4477bd: mov dx, word [ebp-0x26]; add edx, [ebp+0x12]; mov word [ebp-0x22], dx
        const var_22 = (var_26 + hi16s(packedCenter)) & 0xffff;
        const pos = pack16(var_24, var_22);            // dword [ebp-0x24]
        // 0x4477c1..0x4477c9: push dword [ebp-0x24]; mov ecx, esi; call sub_43bfb0
        eax = esi.isCellInMapBounds(pos);
        if (eax !== 0) {                               // 0x4477ce..0x4477d0: test eax, eax; je 0x447844
          eax = esi.getCellObjectId(pos);                  // 0x4477d2..0x4477d7: push dword [ebp-0x24]; mov ecx, esi; call sub_43ab00
          const cell = esi.getObjectById(eax);      // 0x4477dc..0x4477e1: push eax; mov ecx, esi; call [vt+0x4]
          eax = cell.isSeeThrough();              // 0x4477e4..0x4477e8: mov ecx, eax; call [vt+0x168]
          if (eax !== 0) {                             // 0x4477ee..0x4477f0: test eax, eax; je 0x447844
            // 0x4477f2..0x447803: push 0x40000000; push 0; fild word [ebp-0x28]; sub esp, 8; fstp qword [esp];
            // call sub_469fd4 (pow); add esp, 0x10 @0x447808
            const st0_1 = pow(toDouble(fromInt32(var_28)), 2.0);
            // 0x44780b..0x44781f: push 0x40000000; push 0; fild word [ebp-0x26]; fstp qword [esp];
            // fstp tbyte [ebp-0x14] (first result kept); call sub_469fd4
            const st0_2 = pow(toDouble(fromInt32(var_26)), 2.0);
            // 0x447827..0x44782c: fld tbyte [ebp-0x14]; faddp st(1), st; fsqrt
            const st = sqrt(add(st0_2, st0_1));
            // 0x44782e..0x447839: movsx ecx, di; mov [ebp-0x30], ecx; ficomp dword [ebp-0x30]; fnstsw ax; sahf
            const sw = fcomSW(st, fromInt32(di));
            // UNVERIFIED: eax = fnstsw result; only ax is defined (upper 16 bits = previous eax).
            eax = sw;
            // 0x44783a: jae 0x447844; 0x44783c: jp 0x447844
            if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
              visBuffer[var_4] = 1;                           // 0x44783e..0x447841: mov ecx, [ebp-0x4]; mov byte [ecx], 0x1
            }
          }
        }
        var_26 = lo16s(var_26 + 1);                    // 0x447844: inc word [ebp-0x26]
      } while (var_26 <= di);                          // 0x447848..0x44784f: mov cx, word [ebp-0x26]; cmp cx, di; jle 0x447799
    }
    var_28 = lo16s(var_28 + 1);                        // 0x447855: inc word [ebp-0x28]
  } while (var_28 <= di);                              // 0x447859..0x447860: mov cx, word [ebp-0x28]; cmp cx, di; jle 0x447776
  return eax;                                          // 0x447866..0x44786c: ret
}

// Original: sub_4479e0 at 0x4479e0
// Not a function: _abi.json "fragment_of": ["sub_447962"]; entry 7 of the jump table at 0x48db54 (_globals.md:
// targets 44797e 44798c 44799a 4479a8 4479b6 4479c4 4479d2 4479e0; dispatch 0x447977 `jmp dword [4*ebx + 0x48db54]`).
// Its code (push 0; push 0x16; call sub_408a92; add esp, 8; then the common tail 0x4479ec) is ported inline in
// sub_447962 (CCommand_Id36.js).
export const sub_4479e0 = unported('sub_4479e0'); // fragment of sub_447962 (jump-table case 7), not an entry point
