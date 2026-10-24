// Mutable global variables of the original executable, keyed by their original address and initialized
// from the image. Call initGlobals() after initImage().
import { ro_u8, ro_i16, ro_i32 } from './image.js';
import { zeroInit } from './layouts.js';

export const G = /** @type {any} */ ({});

export function initGlobals() {
    // Credits lines (char*[32], 0 separates the sections); the section titles are replaced from the string table.
    G.data_476744 = ["Music", 0, "Miikka Soini", 0, 0, "Voices", 0, "David Doerr", "Mike Nolan", "Keith Pillow", 0, 0,
        "Sound Effects", 0, "Olli Huhtanen", 0, 0, "Graphics Assistant", 0, "Ari Lindblad", 0, 0, "Quality Assurance", 0,
        "Aleksi Alku", "Tapio Laakso", "Giorgi Siradze", 0, 0, "Spanish Version", 0, "Cronis On-Line"];
    G.data_476970 = ro_i32(0x476970); // int32 property: lo16 = word flag 0x476970, hi16 = word 0x476972 (never written, file value 0x19)
    G.data_476f50 = ro_i32(0x476f50); // scalar int32 toggle
    G.data_477994 = ro_i32(0x477994); // ptr -> the app object (CApp, 0x10844 bytes)
    G.data_477998 = ro_i32(0x477998); // HWND
    G.data_4779b0 = ro_i32(0x4779b0); // scalar int32 flag
    G.data_4779b4 = ro_i32(0x4779b4); // scalar int32 flag
    G.data_478a34 = ro_i32(0x478a34); // scalar int32 counter
    G.data_47ca94 = ro_i32(0x47ca94); // scalar uint32 LCG state
    G.data_48029c = ro_i32(0x48029c); // ptr -> CBusinessBuilding
    G.data_4802a0 = ro_i16(0x4802a0); // scalar int16
    G.data_485858 = Array.from({ length: 4 }, (_, i) => ({ field_0x0: ro_i32(0x485858 + i * 8), field_0x4: ro_i32(0x485858 + i * 8 + 4) })); // array struct{char* tag; int(*fn)();}[4] (last = {0,0} terminator)
    G.data_488c10 = ["Newbie", "Intermediate", "Any", "Professional", "Ranked", "Demo game"]; // game type names (char*[6])
    G.data_488c64 = ro_i32(0x488c64); // scalar int32 cycle counter
    G.data_48d280 = ro_i32(0x48d280); // scalar int32 tick timestamp
    G.data_48d284 = ro_i32(0x48d284); // scalar int32 tick timestamp
    G.data_48d288 = ro_i32(0x48d288); // scalar int32 accumulator
    G.data_48d6f8 = ro_i32(0x48d6f8); // scalar int32 counter
    G.data_48d8cc = ro_i32(0x48d8cc); // scalar int32 flag
    G.data_48dd4c = ro_i16(0x48dd4c); // scalar int16 one-time-init flag
    G.data_48e230 = ro_i32(0x48e230); // scalar int32 round-robin index
    G.data_491178 = ro_i32(0x491178); // scalar uint32 LCG state
    G.data_49169c = ro_i16(0x49169c); // scalar int16 one-time-init flag
    G.data_491738 = ro_i32(0x491738); // scalar uint32 LCG state
    G.data_4919f0 = ro_i16(0x4919f0); // scalar int16 one-time-init flag
    G.data_49f11c = ro_i32(0x49f11c); // scalar int32 lock
    G.data_49f424 = ro_i32(0x49f424); // scalar uint32 LCG state (runtime rand)
    G.data_49f560 = ro_i32(0x49f560);
    G.data_49f564 = ro_i32(0x49f564);
    G.data_49f9f8 = ro_i32(0x49f9f8);
    G.data_49f9fc = ro_i32(0x49f9fc);
    G.data_49fa00 = ro_i32(0x49fa00);
    G.data_49fa04 = ro_i32(0x49fa04);
    G.data_49fa58 = ro_i32(0x49fa58);
    G.data_4a03fc = ro_i32(0x4a03fc);
    G.data_4a0400 = ro_i32(0x4a0400);
    G.data_4a0404 = ro_i32(0x4a0404);
    G.data_4a042c = ro_i32(0x4a042c);
    G.data_4a0434 = ro_i32(0x4a0434);
    G.data_4a0478 = ro_i32(0x4a0478);
    G.data_4a0488 = ro_i32(0x4a0488);
    G.data_4a048c = ro_i16(0x4a048c);
    G.data_4a0492 = ro_i32(0x4a0492);
    G.data_4a0496 = ro_i16(0x4a0496);
    G.data_4a049a = ro_i16(0x4a049a);
    G.data_4a04c9 = ro_i32(0x4a04c9);
    G.data_4a04cd = ro_i32(0x4a04cd);
    G.data_4a04d1 = ro_i32(0x4a04d1);
    G.data_4a04f7 = ro_i32(0x4a04f7);
    G.data_4a0527 = ro_i16(0x4a0527);
    G.data_4a0570 = ro_i32(0x4a0570);
    G.data_4a062c = ro_i32(0x4a062c);
    G.data_4a0660 = ro_i32(0x4a0660);
    G.data_4a0664 = ro_i32(0x4a0664);
    G.data_4a0ab0 = ro_i32(0x4a0ab0);
    G.data_4a0ab4 = ro_i32(0x4a0ab4);
    G.data_4a0ab8 = ro_i32(0x4a0ab8);
    G.data_4a0bbc = Uint8Array.from({ length: 256 }, (_, i) => ro_u8(0x4a0bbc + i * 1)); // char[0x100] buffer (straddles end of file data at 0x4a0c00)
    G.data_4a0cbc = 0; // ptr -> the current CMapSetupControl (receives the appended block records / start points)
    G.data_4a0cc0 = zeroInit({}, 'CStringTable'); // embedded object CStringTable (0x12c)
    G.data_4a0dec = new Uint8Array(96); // char[0x60] buffer (formatted-number result)
    G.data_4a0e4c = 0; // scalar int32 countdown
    G.data_4a0e54 = zeroInit({}, 'CCDAudio'); // embedded object CCDAudio (vtable 0x48e7c8)
    G.data_4a0e74 = 0; // scalar int32
    G.data_4a0e78 = new Uint8Array(256); // char[0x100] buffer (map path "Maps\%s.map")
    G.data_4a0fa4 = new Uint8Array(964); // uint8[31*31] scratch grid
    G.data_4a1368 = 0; // ptr -> char (string-table entry)
    G.data_4a136c = 0; // ptr -> char (string-table entry)
    G.data_4a1370 = 0; // ptr -> char (string-table entry)
    G.data_4a1374 = 0; // ptr -> char (string-table entry)
    G.data_4a1378 = 0; // ptr -> char (string-table entry)
    G.data_4a137c = 0; // ptr -> char (string-table entry)
    G.data_4a1380 = 0; // ptr -> char (string-table entry)
    G.data_4a1384 = 0; // ptr -> "" (0x484588)
    G.data_4a1388 = 0; // ptr -> char (string-table entry)
    G.data_4a138c = 0; // ptr -> char (string-table entry)
    G.data_4a1390 = 0; // ptr -> char (string-table entry)
    G.data_4a1394 = 0; // ptr -> char (string-table entry)
    G.data_4a1398 = 0; // ptr -> char (string-table entry)
    G.data_4a139c = Array.from({ length: 6 }, (_, i) => 0); // array char*[6]
    G.data_4a13b4 = new Uint8Array(256); // char[0x100] buffer
    G.data_4a14b4 = new Uint8Array(964); // uint8[31*31] scratch grid
    G.data_4a1878 = new Uint8Array(256); // uint8[0x100] ("OPBUF")
    G.data_4a1978 = Array.from({ length: 1000 }, () => zeroInit({}, 'CRelayGame')); // array struct CRelayGame[1000] (0x8c each, no vtable)
    G.data_4c3c58 = Array.from({ length: 1000 }, () => zeroInit({}, 'CRelayPlayer')); // array struct CRelayPlayer[1000] (0x80 each, no vtable)
    G.data_4e3058 = new Uint8Array(964); // uint8[31*31] scratch grid
    G.data_4e341c = Array.from({ length: 21 }, () => new Array(18).fill(0)); // array char*[21][18]
    G.data_4e3a04 = 0; // ptr -> CCUDPGameCommunication
    G.data_4e3a08 = Array.from({ length: 8 }, (_, i) => 0); // array char*[8]
    G.data_4e3a2c = Array.from({ length: 21 }, () => zeroInit({}, 'ScenarioText')); // array struct ScenarioText[21] (0x4c each)
    G.data_4e4068 = Array.from({ length: 22 }, () => new Array(18).fill(0)); // array char*[22][18]
    G.data_4e469c = 0; // scalar uint32 tick base
    G.data_4e46e0 = 0;
    G.data_4e48ac = 0;
    G.data_4e48b4 = 0;
    G.data_4e48b8 = 0;
    G.data_4e48bc = 0; // scalar (never written)
    G.data_4e48c0 = 0; // scalar (never written)
    G.data_4e49d0 = 0; // HINSTANCE
    G.data_4e49d4 = 0;
    G.data_4e49d8 = 0;
    G.data_4e49dc = 0; // scalar (never written)
    G.data_4e49e0 = new Int16Array(70); // int16[70] (memset 0xff)
    G.data_4e4a6c = new Int32Array(70); // dword[70]
    G.data_4e4b84 = new Int32Array(70); // int32[70]
    G.data_4e4c9c = new Int32Array(70); // dword[70]
    G.data_4e4db5 = 0; // scalar (never written)
    G.data_4e4db8 = 0; // scalar (never written)
    G.data_4e4dbc = 0;
    G.data_4e4dc0 = 0; // scalar (never written)
    G.data_4e4dc4 = 0; // scalar (never written)
    G.data_4e4dc8 = 0; // scalar int16 (colour value)
    G.data_4e4dca = 0; // scalar int16 (colour value)
    G.data_4e4dcc = new Uint8Array(30); // char[0x1e] buffer (player name from "-name")
    G.data_4e4dea = new Uint8Array(22); // char buffer
}

// Not in G: runtime-library (CRT) internal state, owned by the host CRT shims:
//   0x49f568 (array of 8-byte records (runtime library))
//   0x49fb0c (array uint8[0x3c] (flag bytes, runtime library))
//   0x49fb48 (array dword[0x3c] (handles, runtime library))
//   0x49fc38 (array of 0x20-byte stream records (runtime library FILE-like))
//   0x4a03bc (array dword[8] (runtime library))
//   0x4a0bb0 (array code-ptr[3] (runtime library, zeroed after call))
//   0x4e46a4 (runtime-library buffer/object)
//   0x4e471c (array of 0x28-byte records [10] (runtime library pool))
//   0x4e48c8 (code-ptr stack (onexit-style table) indexed by pointer 0x4a0488)
//   0x4e4e00 (runtime-library buffer)
