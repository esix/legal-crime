// Mutable global variables of the original executable with their initial values; each comment ends with the
// original address. They all live in the one object G, which the replay digest walks (in property order) as the
// root of the game state, so initGlobals must assign them in a fixed order. Unlike a field name, a global's name
// matters to the replay harness: test/replay.mjs names globals in its SKIP_GLOBALS, UNUSED_GLOBALS, TEXT_GLOBALS and
// STRING_POINTER_GLOBALS sets, so renaming one listed there means renaming it in those sets too.
// New state has a price: the digest hashes values, not names, so one more member of G changes every state checkpoint
// of every scenario, and one more field of a game class every checkpoint that reaches an object of that class, even
// while nothing uses them. A setting that must leave the game unchanged while it is off (a speed or pause switch)
// belongs in a module variable or in host state (H, host/state.ts), which the digest does not walk (except H.files,
// the saved files, hashed with each checkpoint). Real new game state means re-recording the goldens, and the failure
// seen before that does not show what else changed: compare() (test/replay.mjs) checks the error, the frames and the
// cursor first (with --logic only the frame count), then stops at the first state difference, before it reaches the
// audio events.
import type { HostModule, MainWindow } from '../host/state.ts';
import type * as Classes from '../port/classes.ts';
import type { CApp, CBusinessBuilding, CCDAudio, CCUDPGameCommunication, CMapObject, CMapSetupControl, CRelayGame,
    CRelayPlayer, CStringTable } from '../port/classes.ts';

/** A C string pointer: a string-table entry or another text, or 0 (NULL). Narrower than CText | 0 (runtime/mem.ts):
 *  these globals hold JS strings, never byte views. */
type TextPtr = string | 0;

/**
 * One episode's texts for the scenario screen (from the episode files). An element of scenarioTexts (no vtable, size
 * 0x4c).
 */
export class ScenarioText {
    name: TextPtr = 0;                                  // +0x00
    storyLines: TextPtr[] = new Array(14).fill(0);      // +0x04 ptr[14]
    objectiveLines: TextPtr[] = new Array(3).fill(0);   // +0x3c ptr[3]
    mapName: TextPtr = 0;                               // +0x48
}

/** The globals; initGlobals gives each its initial value. */
export interface Globals {
    creditLines: TextPtr[];
    versionAndUnlicensedFlag: number;
    blinkPhase: number;
    /**
     * The app object: 0 until WinMain creates it (before any game code runs) and again after destroyGlobalApp
     * (port/app.ts) at shutdown. Typed as always present; a function that can run while it is 0 tests it with
     * `(G.app as CApp | 0) !== 0`.
     */
    app: CApp;
    mainWindow: MainWindow | 0;
    networkFromCommandLine: number;
    playerNameFromCommandLine: number;
    housekeepingCounter: number;
    businessMenuBuilding: CBusinessBuilding | 0;
    businessMenuKind: number;
    mapObjectTagTable: { tag: TextPtr; factory: (() => CMapObject) | 0 }[];
    gameTypeNames: TextPtr[];
    serverStatusBlinkCounter: number;
    eventTimingWindowStart: number;
    eventProcessingStart: number;
    eventProcessingTime: number;
    tipTableLoaded: number;
    tickerMessageIndex: number;
    aiRandomState: number;
    scenarioTextsLoaded: number;
    crtRandomState: number;
    currentMapSetupControl: CMapSetupControl | 0;
    stringTable: CStringTable;
    lastFormattedNumber: string;
    randomCountdown: number;
    cdAudio: CCDAudio;
    selectedScenario: number;
    selectedMapPath: string;
    businessVisionGrid: Uint8Array;
    commandLabelGoTo: TextPtr;
    commandLabelAttack: TextPtr;
    commandLabelExtort: TextPtr;
    commandLabelStandGround: TextPtr;
    commandLabelFrenzy: TextPtr;
    commandLabelForceGoTo: TextPtr;
    commandLabelForceAttack: TextPtr;
    commandLabelEmpty: TextPtr;
    commandLabelPatrol: TextPtr;
    commandLabelUnload: TextPtr;
    commandLabelDisguise: TextPtr;
    commandLabelAskCopsToArrest: TextPtr;
    commandLabelPaySnitch: TextPtr;
    illegalKindNames: TextPtr[];
    netTickerText: string;
    staticObjectVisionGrid: Uint8Array;
    bigNumberOpBuffer: Uint8Array;
    relayGamePool: CRelayGame[];
    relayPlayerPool: CRelayPlayer[];
    visibilityShapeGrid: Uint8Array;
    infoTipLines: TextPtr[][];
    udpGameComm: CCUDPGameCommunication | 0;
    tickerMessages: TextPtr[];
    scenarioTexts: ScenarioText[];
    helpTipLines: TextPtr[][];
    crtClockBase: number;
    hInstance: HostModule | 0;
    fogColor: number;
    minimapFrameColor: number;
    commandLinePlayerName: string;
}

/** The original's global variables; empty until initGlobals runs. */
export const G = {} as Globals;

/**
 * Gives every global its initial value (the original's static data). It gets the classes from its caller because a
 * value import of port/classes.ts here would change the order in which the modules run: from port_main.ts, the class
 * modules would run before this one.
 */
export function initGlobals({ CStringTable, CCDAudio, CRelayGame, CRelayPlayer }: typeof Classes): void {
    // Credits lines (char*[32], 0 separates the sections); the section titles are replaced from the string table.
    G.creditLines = ["Music", 0, "Miikka Soini", 0, 0, "Voices", 0, "David Doerr", "Mike Nolan", "Keith Pillow", 0, 0,
        "Sound Effects", 0, "Olli Huhtanen", 0, 0, "Graphics Assistant", 0, "Ari Lindblad", 0, 0, "Quality Assurance", 0,
        "Aleksi Alku", "Tapio Laakso", "Giorgi Siradze", 0, 0, "Spanish Version", 0, "Cronis On-Line"]; // 0x476744
    G.versionAndUnlicensedFlag = 0x190000; // hi16 = network protocol version (0x19); lo16 = 1 when there is no licence (no LCData.bin, or the licence screen was cancelled): new games are limited to option 0 and the list server is not used (0x476970)
    G.blinkPhase = 0; // toggled every frame; flashing objects are drawn on one phase only (0x476f50)
    G.app = 0 as unknown as CApp; // ptr -> the app object (CApp, 0x10844 bytes) (0x477994)
    G.mainWindow = 0; // the main window (HWND) (0x477998)
    G.networkFromCommandLine = 0; // 1 when -host or -client was given: start the network game directly (0x4779b0)
    G.playerNameFromCommandLine = 0; // 1 when -name was given (the name is commandLinePlayerName) (0x4779b4)
    G.housekeepingCounter = 0; // cycles 1..5 with the 5-second lobby housekeeping; nothing reads it (0x478a34)
    G.businessMenuBuilding = 0; // the building whose change-business submenu is open, or 0 (0x48029c)
    G.businessMenuKind = 0; // which submenu is open (illegal business kind 1..5, int16) (0x4802a0)
    // array struct{char* tag; int(*fn)();}[4] (last = {0,0} terminator); filled in by initMapObjectTagTable
    G.mapObjectTagTable = [{ tag: 0, factory: 0 }, { tag: 0, factory: 0 }, { tag: 0, factory: 0 }, { tag: 0, factory: 0 }]; // 0x485858
    G.gameTypeNames = ["Newbie", "Intermediate", "Any", "Professional", "Ranked", "Demo game"]; // game type names (char*[6]) (0x488c10)
    G.serverStatusBlinkCounter = 0; // 0..5 blink cycle of the server status light on the net screen (0x488c64)
    G.eventTimingWindowStart = 0; // tick when the current 1.1-second event timing window started (0x48d280)
    G.eventProcessingStart = 0; // tick when this round of event processing started (0x48d284)
    G.eventProcessingTime = 0; // ticks spent processing events in the current timing window (0x48d288)
    G.tipTableLoaded = 0; // 1 once infoTipLines has been filled from the episode files (int16) (0x48dd4c)
    G.tickerMessageIndex = 0; // next tickerMessages entry to show (round robin 0..7) (0x48e230)
    G.aiRandomState = 0x18e5; // LCG state of the AI random numbers (uint32) (0x491178)
    G.scenarioTextsLoaded = 0; // 1 once scenarioTexts has been filled from the episode files (int16) (0x49169c)
    G.crtRandomState = 1; // LCG state of the C library rand() (uint32) (0x49f424)
    G.currentMapSetupControl = 0; // ptr -> the current CMapSetupControl (receives the appended block records / start points) (0x4a0cbc)
    G.stringTable = new CStringTable(); // embedded object CStringTable (0x12c) (0x4a0cc0)
    G.lastFormattedNumber = ""; // the last formatNumberWithSpaces result (0x4a0dec)
    G.randomCountdown = 0; // calls left until the random countdown re-seeds from the tick count (0x4a0e4c)
    G.cdAudio = new CCDAudio(); // embedded object CCDAudio (vtable 0x48e7c8) (0x4a0e54)
    G.selectedScenario = 0; // the scenario chosen on the scenario screen (0xa: a single map, see selectedMapPath) (0x4a0e74)
    G.selectedMapPath = ""; // map path "Maps\<name>.map" of the chosen scenario (0x4a0e78)
    G.businessVisionGrid = new Uint8Array(964); // uint8[0x3c4]: the 31*31 (961 of its 964 bytes) vision scratch grid of the business buildings (0x4a0fa4)
    // Labels of the unit command buttons (string-table group 0x1d, set when the HUD is first filled).
    G.commandLabelGoTo = 0; // ptr -> char (string-table entry) (0x4a1368)
    G.commandLabelAttack = 0; // ptr -> char (string-table entry) (0x4a136c)
    G.commandLabelExtort = 0; // ptr -> char (string-table entry) (0x4a1370)
    G.commandLabelStandGround = 0; // ptr -> char (string-table entry) (0x4a1374)
    G.commandLabelFrenzy = 0; // ptr -> char (string-table entry) (0x4a1378)
    G.commandLabelForceGoTo = 0; // ptr -> char (string-table entry) (0x4a137c)
    G.commandLabelForceAttack = 0; // ptr -> char (string-table entry) (0x4a1380)
    G.commandLabelEmpty = 0; // ptr -> "" (0x484588) (0x4a1384)
    G.commandLabelPatrol = 0; // ptr -> char (string-table entry) (0x4a1388)
    G.commandLabelUnload = 0; // ptr -> char (string-table entry) (0x4a138c)
    G.commandLabelDisguise = 0; // ptr -> char (string-table entry) (0x4a1390)
    G.commandLabelAskCopsToArrest = 0; // ptr -> char (string-table entry) (0x4a1394)
    G.commandLabelPaySnitch = 0; // ptr -> char (string-table entry) (0x4a1398)
    G.illegalKindNames = Array.from({ length: 6 }, () => 0); // the six illegal kind names (char*[6], from the string table) (0x4a139c)
    G.netTickerText = ""; // the scrolling ticker text of the net screen (0x4a13b4)
    G.staticObjectVisionGrid = new Uint8Array(964); // uint8[0x3c4]: the 31*31 (961 of its 964 bytes) vision scratch grid of the static objects (0x4a14b4)
    G.bigNumberOpBuffer = new Uint8Array(256); // uint8[0x100] ("OPBUF") (0x4a1878)
    G.relayGamePool = Array.from({ length: 1000 }, () => new CRelayGame()); // array struct CRelayGame[1000] (0x8c each, no vtable) (0x4a1978)
    G.relayPlayerPool = Array.from({ length: 1000 }, () => new CRelayPlayer()); // array struct CRelayPlayer[1000] (0x80 each, no vtable) (0x4c3c58)
    G.visibilityShapeGrid = new Uint8Array(964); // uint8[0x3c4]: the 31*31 (961 of its 964 bytes) scratch grid of computeVisibilityShape (0x4e3058)
    G.infoTipLines = Array.from({ length: 21 }, () => new Array(18).fill(0)); // TIPTEXT of the 21 episodes for the info window (char*[21][18]) (0x4e341c)
    G.udpGameComm = 0; // the UDP game communication object (CCUDPGameCommunication), or 0 (0x4e3a04)
    G.tickerMessages = Array.from({ length: 8 }, () => 0); // the eight default messages of the net-screen ticker (char*[8], from the string table) (0x4e3a08)
    G.scenarioTexts = Array.from({ length: 21 }, () => new ScenarioText()); // array struct ScenarioText[21] (0x4c each) (0x4e3a2c)
    G.helpTipLines = Array.from({ length: 22 }, () => new Array(18).fill(0)); // TIPTEXT of the 22 episodes for the in-game help window, which is not ported: no code reads it (char*[22][18]) (0x4e4068)
    G.crtClockBase = 0; // tick count at startup, the base of clock() (uint32) (0x4e469c)
    G.hInstance = 0; // HINSTANCE (0x4e49d0)
    G.fogColor = 0; // colour of the fogged minimap cells (RGB565, int16) (0x4e4dc8)
    G.minimapFrameColor = 0; // colour of the viewport frame on the minimap (RGB565, int16) (0x4e4dca)
    G.commandLinePlayerName = ""; // char[0x1e] in the original (player name from "-name") (0x4e4dcc)
}

// Not in G: runtime-library (CRT) internal state; port/crt.ts keeps what it needs of it as module state:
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
