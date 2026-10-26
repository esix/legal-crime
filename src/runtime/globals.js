// Mutable global variables of the original executable, keyed by their original address, with their initial values.
import { zeroInit } from './layouts.js';

export const G = /** @type {any} */ ({});

export function initGlobals() {
    // Credits lines (char*[32], 0 separates the sections); the section titles are replaced from the string table.
    G.data_476744 = ["Music", 0, "Miikka Soini", 0, 0, "Voices", 0, "David Doerr", "Mike Nolan", "Keith Pillow", 0, 0,
        "Sound Effects", 0, "Olli Huhtanen", 0, 0, "Graphics Assistant", 0, "Ari Lindblad", 0, 0, "Quality Assurance", 0,
        "Aleksi Alku", "Tapio Laakso", "Giorgi Siradze", 0, 0, "Spanish Version", 0, "Cronis On-Line"];
    G.data_476970 = 0x190000; // int32 property: lo16 = word flag 0x476970, hi16 = word 0x476972 (never written, file value 0x19)
    G.data_476f50 = 0; // scalar int32 toggle
    G.data_477994 = 0; // ptr -> the app object (CApp, 0x10844 bytes)
    G.data_477998 = 0; // HWND
    G.data_4779b0 = 0; // scalar int32 flag
    G.data_4779b4 = 0; // scalar int32 flag
    G.data_478a34 = 0; // scalar int32 counter
    G.data_47ca94 = 0x18e5; // scalar uint32 LCG state
    G.data_48029c = 0; // ptr -> CBusinessBuilding
    G.data_4802a0 = 0; // scalar int16
    // array struct{char* tag; int(*fn)();}[4] (last = {0,0} terminator); filled in by initMapObjectTagTable
    G.data_485858 = [{ field_0x0: 0, field_0x4: 0 }, { field_0x0: 0, field_0x4: 0 }, { field_0x0: 0, field_0x4: 0 }, { field_0x0: 0, field_0x4: 0 }];
    G.data_488c10 = ["Newbie", "Intermediate", "Any", "Professional", "Ranked", "Demo game"]; // game type names (char*[6])
    G.data_488c64 = 0; // scalar int32 cycle counter
    G.data_48d280 = 0; // scalar int32 tick timestamp
    G.data_48d284 = 0; // scalar int32 tick timestamp
    G.data_48d288 = 0; // scalar int32 accumulator
    G.data_48d6f8 = 0; // scalar int32 counter
    G.data_48d8cc = 0; // scalar int32 flag
    G.data_48dd4c = 0; // scalar int16 one-time-init flag
    G.data_48e230 = 0; // scalar int32 round-robin index
    G.data_491178 = 0x18e5; // scalar uint32 LCG state
    G.data_49169c = 0; // scalar int16 one-time-init flag
    G.data_491738 = 0x18e5; // scalar uint32 LCG state
    G.data_4919f0 = 0; // scalar int16 one-time-init flag
    G.data_49f11c = 0; // scalar int32 lock
    G.data_49f424 = 1; // scalar uint32 LCG state (runtime rand)
    G.data_49f560 = 0;
    G.data_49f564 = 0x10000;
    G.data_49f9f8 = 0;
    G.data_49f9fc = 0;
    G.data_49fa00 = 0;
    G.data_49fa04 = 0;
    G.data_49fa58 = 0;
    G.data_4a03fc = 0;
    G.data_4a0400 = 0;
    G.data_4a0404 = 0;
    G.data_4a042c = 0;
    G.data_4a0434 = 0;
    G.data_4a0478 = 0;
    G.data_4a0488 = 0;
    G.data_4a048c = 0;
    G.data_4a0492 = 0;
    G.data_4a0496 = 0;
    G.data_4a049a = 0;
    G.data_4a04c9 = 0;
    G.data_4a04cd = 0;
    G.data_4a04d1 = 0;
    G.data_4a04f7 = 0;
    G.data_4a0527 = 0;
    G.data_4a0570 = 0;
    G.data_4a062c = 0;
    G.data_4a0660 = 0;
    G.data_4a0664 = 0;
    G.data_4a0ab0 = 0;
    G.data_4a0ab4 = 0;
    G.data_4a0ab8 = 0;
    G.data_4a0bbc = ""; // text of the last residential building description
    G.data_4a0cbc = 0; // ptr -> the current CMapSetupControl (receives the appended block records / start points)
    G.data_4a0cc0 = zeroInit({}, 'CStringTable'); // embedded object CStringTable (0x12c)
    G.data_4a0dec = ""; // the last formatNumberWithSpaces result
    G.data_4a0e4c = 0; // scalar int32 countdown
    G.data_4a0e54 = zeroInit({}, 'CCDAudio'); // embedded object CCDAudio (vtable 0x48e7c8)
    G.data_4a0e74 = 0; // scalar int32
    G.data_4a0e78 = ""; // map path "Maps\<name>.map" of the chosen scenario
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
    G.data_4a13b4 = ""; // the scrolling ticker text of the net screen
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
    G.data_4e4dcc = ""; // char[0x1e] in the original (player name from "-name")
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
