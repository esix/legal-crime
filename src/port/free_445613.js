// free_445613.js — free functions (no owning class per _owners_final.json), batch B_445613.
// Strict port of: sub_445613, sub_445820, sub_4458d0, sub_445930, sub_445950, sub_445970, sub_445990,
// sub_4459b0, sub_446d40, sub_4470d0, sub_4471d0, sub_447660, sub_447743, sub_447870, sub_4479e0 (fragment).
//
// Representations used in this file:
//  - TCP server object (ctor sub_445470: +0x0 SOCKET = -1, +0x4 CList, +0x14 CList, +0x24 int32, +0x28 int16).
//    It has no entry in _layouts.json (spec gap); its fields are accessed as field_0x0 / field_0x24 and its two
//    embedded CLists as the nested objects field_0x4 / field_0x14 (§4: `this+4` → arg1.field_0x4).
//  - Items of the CList at +0x4 are CTcpClientConnection objects (Network.md: field_0x8 error code, field_0xc SOCKET).
//  - WSOCK32 import thunks are called by import name (crt-library.md import table): sub_472c1a = jmp [0x401db4]
//    WSOCK32 #18 select; sub_472c32 = jmp [0x401dc4] #115 WSAStartup; sub_472c38 = jmp [0x401dc8] #116 WSACleanup.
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
import { cadd, highInt16, int16, pack16, rd16u, rd32, uge, ugt, ule, ult, unported, wr32 } from "../runtime/mem.js";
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
  // [ebp-0x124..ebp-0x21]: fd_set (fd_count + fd_array[64]); [ebp-0x20..ebp-0x19]: timeval {tv_sec, tv_usec}
  const fdSet = new Int32Array(0x41);                // stack fd_set: raw dword buffer (§12c; no W32_FD_SET layout)
  const timeout = new Int32Array(2);                    // stack timeval (§12c; no W32_TIMEVAL layout)
  let conn = 0;
  let nfds = 0;
  if (G.data_48d8cc === 0) {
    return; // eax not set: original returns caller's stale eax
  }
  const connList = server.field_0x4;
  // pointer to the int32 field; only written through @0x4456a7
  const deadList = server.field_0x14;
  do {
    acceptServerConnection(server);
    conn = connList.navigate(4);
    if (conn !== 0) {
      do {
        conn.processReceive();
        conn = connList.navigate(5);
      } while (conn !== 0);
    }
    conn = connList.navigate(4);
    if (conn !== 0) {
      do {
        conn.processSend();
        conn = connList.navigate(5);
      } while (conn !== 0);
    }
    conn = connList.navigate(4);
    if (conn === 0) {
      server.field_0x24 = 0;
    }
    if (conn !== 0) {
      do {
        if (getConnectionError(conn) !== 0) {
          connList.removeCurrent();
          if (conn !== 0) {
            conn.destroy(1);
          }
          conn = connList.navigate(4);
        } else {
          conn = connList.navigate(5);
        }
      } while (conn !== 0);
    }
    conn = deadList.navigate(4);
    if (conn !== 0) {
      do {
        deadList.removeCurrent();
        if (conn !== 0) {
          conn.destroy(1);
        }
        conn = deadList.navigate(4);
      } while (conn !== 0);
    }
    const zero = 0;
    fdSet[0] = zero;
    nfds = 1;
    if (zero < 0x40) {
      // fd_count++; fd_array[edx] = ecx
      const slot = fdSet[0];
      fdSet[0] = (fdSet[0] + 1) | 0;
      fdSet[1 + slot] = server.field_0x0 | 0;
    }
    conn = connList.navigate(4);
    if (conn !== 0) {
      // The loop never advances ebx (original behaviour): it re-adds the first item's socket until edi reaches 0x40.
      do {
        if (ult(fdSet[0], 0x40)) {
          const eax = getConnectionSocket(conn);
          // fd_count++; fd_array[ecx] = eax
          const idx = fdSet[0];
          fdSet[0] = (fdSet[0] + 1) | 0;
          fdSet[1 + idx] = eax | 0;
        }
        nfds = (nfds + 1) | 0;
        if (uge(nfds, 0x40)) break;
      } while (conn !== 0);                             // else jmp 0x44570a
    }
    timeout[0] = 0;
    timeout[1] = 0x186a0;
    const eax = Ordinal_WSOCK32_18(nfds, fdSet, 0, 0, timeout);
    if ((eax | 0) < 0) {
      G.data_48d8cc = 0;
    }
  } while (G.data_48d8cc !== 0);
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Original: sub_445820 at 0x445820
// service: WSAStartup(1.1), listening socket from sub_433b20(0x9c5) into +0x0, sets the run flag 0x48d8cc and starts
// the service thread sub_4455f2 (_beginthread). Returns 0 on success, 1..4 on the failure points.
/** Starts WinSock, opens the listening socket and the server thread; returns 0 or error 1..4. */
export function startTcpServer(server) {
  const wsaData = new Uint8Array(0x190);               // [ebp-0x190..ebp-0x1]: WSADATA (no W32_WSADATA layout; §12c)
  let rc = Ordinal_WSOCK32_115(0x101, wsaData);
  if (rc !== 0) {
    return 1;
  }
  // wVersion low byte
  if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
    Ordinal_WSOCK32_116();
    return 2;
  }
  rc = createListenSocket(0x9c5);                             // add esp, 4 @0x445879
  server.field_0x0 = rc | 0;
  if ((rc | 0) === -1) {
    return 3;
  }
  G.data_48d8cc = 1;
  rc = crtBeginThread(0x4455f2, 0, server);
  if ((rc | 0) === -1) {
    return 4;
  }
  return 0;
}

// Original: sub_4458d0 at 0x4458d0
// Stop request: clears the run flag 0x48d8cc and, if it was set, waits 500 ms. No params.
/** Clears the server run flag and waits 500 ms if it was running. */
export function stopTcpServer() {
  const wasRunning = G.data_48d8cc;
  G.data_48d8cc = 0;
  if (wasRunning !== 0) {
    Sleep(0x1f4);
  }
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Original: sub_445930 at 0x445930
// __fastcall (ecx = server object; callers sub_445098 @0x4450d1, sub_4452e0 @0x44531b pass item.field_0x14).
// Returns this+0x14 = the embedded CList (§12b: a pointer to offset 0 of a nested struct is the object itself).
/** Returns the server's embedded broadcast packet CList at +0x14. */
export function getServerBroadcastList(server) {
  return server.field_0x14;
}

// Original: sub_445950 at 0x445950
// __thiscall (ecx = server object), ret 4. Setter of +0x24; eax = the argument.
/** Stores value into the server's start flag at +0x24 and returns it. */
export function setServerStartFlag(server, value) {
  server.field_0x24 = value | 0;
  return value;
}

// Original: sub_445970 at 0x445970
// __fastcall (ecx = server object). Getter of +0x24.
/** Returns the server's start flag at +0x24. */
export function getServerStartFlag(server) {
  return server.field_0x24;
}

// Original: sub_445990 at 0x445990
// __fastcall (ecx = CTcpClientConnection connection item, caller sub_445613 @0x4457a8). Getter of +0x8 (error code).
/** Returns a server connection item's error code at +0x8. */
export function getConnectionError(connection) {
  return connection.field_0x8;
}

// Original: sub_4459b0 at 0x4459b0
// __fastcall (ecx = CTcpClientConnection connection item, caller sub_445613 @0x4457f2). Getter of +0xc (SOCKET).
/** Returns a server connection item's SOCKET at +0xc. */
export function getConnectionSocket(connection) {
  return connection.field_0xc;
}

// Original: sub_446d40 at 0x446d40
// stdcall, ret 8 (Audio.md: compressed-MIDS expander; the caller's ecx is not read). s0 = MIDIHDR record
// (MIDIHDR_block), s1 = source descriptor {+0 src ptr, +8 byte count}. Expands {delta, event[, params]} triples into
// MIDIEVENT {delta, streamID = 0, event[, params]} at lpData; sets s0.field_0x8 (dwBytesRecorded). Returns 1 / 0.
/** Expands compressed MIDS events into MIDIEVENTs in the MIDIHDR buffer; returns 1 or 0. */
export function expandMidiStreamBlock(midiHeader, source) {
  const src = source.field_0x0;                           // src pointer; byte view
  let srcOffs = 0;                                         // edi kept as a byte offset into src
  const dst = midiHeader.field_0x0;
  let dstOffs = 0;                                       // [ebp-0x8] kept as a byte offset into dst
  let dstLeft = midiHeader.field_0x4 >>> 0;
  let srcLeft = source.field_0x8 >>> 0;
  if ((srcLeft & 3) !== 0) {
    return 0;
  }
  if (srcLeft !== 0) {
    do {
      if (dstLeft < 0xc) {
        return 0;
      }
      // var_8 += 4 (dwDeltaTime)
      wr32(dst, dstOffs, rd32(src, srcOffs));
      srcOffs = srcOffs + 4;
      dstOffs = dstOffs + 4;
      srcLeft = (srcLeft - 4) >>> 0;
      dstLeft = (dstLeft - 4) >>> 0;
      // var_8 += 4
      wr32(dst, dstOffs, 0);
      dstOffs = dstOffs + 4;
      dstLeft = (dstLeft - 4) >>> 0;
      if (srcLeft === 0) {
        return 0;
      }
      let paramLen = 0;
      const ev = rd32(src, srcOffs);
      if ((ev & 0x80000000) !== 0) {
        paramLen = ev & 0xffffff;
      }
      // clears the two low bits of ebx
      paramLen = ((paramLen + 3) & 0xfffffffc) >>> 0;
      // var_8 += 4 (dwEvent)
      wr32(dst, dstOffs, rd32(src, srcOffs));
      srcOffs = srcOffs + 4;
      dstOffs = dstOffs + 4;
      srcLeft = (srcLeft - 4) >>> 0;
      dstLeft = (dstLeft - 4) >>> 0;
      if (paramLen !== 0) {
        if (paramLen > srcLeft) {
          return 0;
        }
        if (!(paramLen <= dstLeft)) {
          return 0;
        }
        memmove(cadd(dst, dstOffs), cadd(src, srcOffs), paramLen);
      }
      const step = ((paramLen >>> 2) << 2) >>> 0;
      dstOffs = dstOffs + step;
      srcOffs = srcOffs + step;
      srcLeft = (srcLeft - paramLen) >>> 0;
      dstLeft = (dstLeft - paramLen) >>> 0;
    } while (srcLeft !== 0);                               // else jmp 0x446d6f
  }
  // ([ebp-8] - lpData = the byte offset var_8, s0.field_0x0 being the same view read @0x446d51)
  midiHeader.field_0x8 = dstOffs >>> 0;
  return 1;
}

// Original: sub_447743 at 0x447743
// cdecl, 4 slots: s0 = world, s1 = visibility buffer, s2 = packed centre cell, s3 = r (word). No direct call site
// in capone_text.dis. Plain-disc visibility: for every (dx, dy) in [-r, r]^2 clears the buffer byte, then sets it to 1
// when the cell is valid, its object answers vtable +0x168 nonzero and sqrt(dx^2 + dy^2) < r.
/** Marks see-through cells within radius of the centre in a (2r+1)^2 visibility buffer. */
export function computeDiscVisibility(world, visBuffer, packedCenter, radius) {
  const r = int16(radius);
  // only ax is used, @0x447770 movsx ecx, ax
  let result = 2 * r + 1;
  let offX = int16(-r);
  if (offX > r) {
    // UNVERIFIED: eax = 2*edi + 1 with the caller's upper edi bits; the 16-bit-derived value is returned.
    return result;
  }
  const startY = offX;
  const stride = int16(result);
  do {
    let offY = startY;
    if (offY <= r) {
      const colOffset = offX;
      const cellX = (offX + packedCenter) & 0xffff;
      do {
        const visIdx = (Math.imul(offY + r, stride) + colOffset + r) | 0;
        visBuffer[visIdx] = 0;
        const cellY = (offY + highInt16(packedCenter)) & 0xffff;
        const pos = pack16(cellX, cellY);            // dword [ebp-0x24]
        result = world.isCellInMapBounds(pos);
        if (result !== 0) {
          result = world.getCellObjectId(pos);
          const cell = world.getObjectById(result);
          result = cell.isSeeThrough();
          if (result !== 0) {
            // call sub_469fd4 (pow); add esp, 0x10 @0x447808
            const st0_1 = pow(toDouble(fromInt32(offX)), 2.0);
            // fstp tbyte [ebp-0x14] (first result kept); call sub_469fd4
            const st0_2 = pow(toDouble(fromInt32(offY)), 2.0);
            // fld tbyte [ebp-0x14]
            const st = sqrt(add(st0_2, st0_1));
            // ficomp dword [ebp-0x30]
            const sw = fcomSW(st, fromInt32(r));
            // UNVERIFIED: eax = fnstsw result; only ax is defined (upper 16 bits = previous eax).
            result = sw;
            if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
              visBuffer[visIdx] = 1;
            }
          }
        }
        offY = int16(offY + 1);
      } while (offY <= r);
    }
    offX = int16(offX + 1);
  } while (offX <= r);
  return result;
}

// Original: sub_4479e0 at 0x4479e0
// Not a function: _abi.json "fragment_of": ["sub_447962"]; entry 7 of the jump table at 0x48db54 (_globals.md:
// targets 44797e 44798c 44799a 4479a8 4479b6 4479c4 4479d2 4479e0; dispatch 0x447977 `jmp dword [4*ebx + 0x48db54]`).
// Its code (push 0; push 0x16; call sub_408a92; add esp, 8; then the common tail 0x4479ec) is ported inline in
// sub_447962 (CVoiceMessageCommand.js).
export const sub_4479e0 = unported('sub_4479e0'); // fragment of sub_447962 (jump-table case 7), not an entry point
