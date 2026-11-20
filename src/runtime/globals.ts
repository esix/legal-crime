// Mutable global variables of the original executable with their initial values; each member's description in
// Globals ends with its original address.
// They all live in the one object G, which the replay digest walks (in property order) as the root of the game state,
// so initGlobals must assign them in a fixed order. Unlike a field name, a global's name matters to the replay harness:
// test/replay.mjs names globals in its SKIP_GLOBALS, UNUSED_GLOBALS, TEXT_GLOBALS and STRING_POINTER_GLOBALS sets, so
// renaming one listed there means renaming it in those sets too.
// New state has a price: the digest hashes values, not names, so one more member of G changes every state checkpoint
// of every scenario, and one more field of a game class every checkpoint that reaches an object of that class, even
// while nothing uses them. A setting that must leave the game unchanged while it is off (a speed or pause switch)
// belongs in a module variable or in host state (H, host/state.ts), which the digest does not walk (except H.files,
// the saved files, hashed with each checkpoint). Real new game state means re-recording the goldens, and the failure
// seen before that does not show what else changed: compare() (test/replay.mjs) checks the error, the frames and the
// cursor first (with --logic only the frame count), then stops at the first state difference, before it reaches the
// audio events.
// What the digest sees: numbers, strings, booleans, code pointers (runtime/codePointer.ts), arrays, typed arrays and
// instances of a class that port/classes.ts exports, except the Windows SDK structs (Rect, Point, WinMsg, WndClass).
// A plain object ({ ... }, class Object) counts as a host object: it is hashed as "host" and its contents are never
// compared (the entries of mapObjectTagTable are such objects). So new state must be a class instance, an array, a
// typed array or a primitive, never a plain {}. A typed array is not always hashed whole: one longer than 0x10000
// hashes only as "big", and an Int8Array (or a Uint8Array in one of the harness's text globals) as a C string, up to
// its first zero byte.
import type { HostModule, MainWindow } from "../host/state.ts";
import type * as Classes from "../port/classes.ts";
import type {
    CApp, CBusinessBuilding, CCDAudio, CCUDPGameCommunication, CMapObject, CMapSetupControl, CRelayGame, CRelayPlayer,
    CStringTable
} from "../port/classes.ts";

/**
 * A C string pointer: a string-table entry or another text, or 0 (NULL).
 *
 * Narrower than CText | 0 (runtime/mem.ts): these globals hold JS strings, never byte views.
 */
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

/** The globals; initGlobals gives each its initial value. Each description ends with the original's address. */
export interface Globals {
    /**
     * Credits lines (char*[32], 0 separates the sections); the section titles are replaced from the string table
     * (0x476744).
     */
    creditLines: TextPtr[];
    /**
     * hi16 = network protocol version (0x19); lo16 = 1 when there is no licence (no LCData.bin, or the licence screen
     * was cancelled): new games are limited to option 0 and the list server is not used (0x476970).
     */
    versionAndUnlicensedFlag: number;
    /** Toggled every frame; flashing objects are drawn on one phase only (0x476f50). */
    blinkPhase: number;
    /**
     * The app object (CApp, 0x10844 bytes): 0 until WinMain creates it (before any game code runs) and again after
     * destroyGlobalApp (port/app.ts) at shutdown. Typed as always present; a function that can run while it is 0 tests
     * it with `(G.app as CApp | 0) !== 0` (0x477994).
     */
    app: CApp;
    /** The main window (HWND) (0x477998). */
    mainWindow: MainWindow | 0;
    /** 1 when -host or -client was given: start the network game directly (0x4779b0). */
    networkFromCommandLine: number;
    /** 1 when -name was given (the name is commandLinePlayerName) (0x4779b4). */
    playerNameFromCommandLine: number;
    /** Cycles 1..5 with the 5-second lobby housekeeping; nothing reads it (0x478a34). */
    housekeepingCounter: number;
    /** The building whose change-business submenu is open, or 0 (0x48029c). */
    businessMenuBuilding: CBusinessBuilding | 0;
    /** Which submenu is open (illegal business kind 1..5, int16) (0x4802a0). */
    businessMenuKind: number;
    /**
     * Array struct{char* tag; int(*fn)();}[4] (last = {0,0} terminator); filled in by initMapObjectTagTable
     * (0x485858).
     */
    mapObjectTagTable: { tag: TextPtr; factory: (() => CMapObject) | 0 }[];
    /** Game type names (char*[6]) (0x488c10). */
    gameTypeNames: TextPtr[];
    /** 0..5 blink cycle of the server status light on the net screen (0x488c64). */
    serverStatusBlinkCounter: number;
    /** Tick when the current 1.1-second event timing window started (0x48d280). */
    eventTimingWindowStart: number;
    /** Tick when this round of event processing started (0x48d284). */
    eventProcessingStart: number;
    /** Ticks spent processing events in the current timing window (0x48d288). */
    eventProcessingTime: number;
    /** 1 once infoTipLines has been filled from the episode files (int16) (0x48dd4c). */
    tipTableLoaded: number;
    /** Next tickerMessages entry to show (round robin 0..7) (0x48e230). */
    tickerMessageIndex: number;
    /** LCG state of the AI random numbers (uint32) (0x491178). */
    aiRandomState: number;
    /** 1 once scenarioTexts has been filled from the episode files (int16) (0x49169c). */
    scenarioTextsLoaded: number;
    /** LCG state of the C library rand() (uint32) (0x49f424). */
    crtRandomState: number;
    /** The current CMapSetupControl (receives the appended block records / start points) (0x4a0cbc). */
    currentMapSetupControl: CMapSetupControl | 0;
    /** Embedded object CStringTable (0x12c bytes) (0x4a0cc0). */
    stringTable: CStringTable;
    /** The last formatNumberWithSpaces result (0x4a0dec). */
    lastFormattedNumber: string;
    /** Calls left until the random countdown re-seeds from the tick count (0x4a0e4c). */
    randomCountdown: number;
    /** Embedded object CCDAudio (vtable 0x48e7c8) (0x4a0e54). */
    cdAudio: CCDAudio;
    /** The scenario chosen on the scenario screen (0xa: a single map, see selectedMapPath) (0x4a0e74). */
    selectedScenario: number;
    /** Map path "Maps\<name>.map" of the chosen scenario (0x4a0e78). */
    selectedMapPath: string;
    /** uint8[0x3c4]: the 31*31 (961 of its 964 bytes) vision scratch grid of the business buildings (0x4a0fa4). */
    businessVisionGrid: Uint8Array;
    // The labels of the unit command buttons: char* string-table entries (TEXT_GROUP.CHARACTER, 0x1d; the English
    // text quoted), set by every CCharacter constructor.

    /** Message 0, "Go To" (0x4a1368). */
    commandLabelGoTo: TextPtr;
    /** Message 1, "Attack" (0x4a136c). */
    commandLabelAttack: TextPtr;
    /** Message 3, "Extort Business" (0x4a1370). */
    commandLabelExtort: TextPtr;
    /** Message 4, "Stand Ground" (0x4a1374). */
    commandLabelStandGround: TextPtr;
    /** Message 5, "Frency" (0x4a1378). */
    commandLabelFrenzy: TextPtr;
    /** Message 6, "Force Go To" (0x4a137c). */
    commandLabelForceGoTo: TextPtr;
    /** Message 7, "Force Attack" (0x4a1380). */
    commandLabelForceAttack: TextPtr;
    /** Not a string-table entry: the empty string at 0x484588 (0x4a1384). */
    commandLabelEmpty: TextPtr;
    /** Message 8, "Patrol" (0x4a1388). */
    commandLabelPatrol: TextPtr;
    /** Message 9, "Unload" (0x4a138c). */
    commandLabelUnload: TextPtr;
    /** Message 0xa, "Disguise" (0x4a1390). */
    commandLabelDisguise: TextPtr;
    /** Message 0xb, "Ask cops to arrest gangster" (0x4a1394). */
    commandLabelAskCopsToArrest: TextPtr;
    /** Message 0xc, "Pay snitch to switch sides ($200.000)" (0x4a1398). */
    commandLabelPaySnitch: TextPtr;
    /** The six illegal kind names (char*[6], from the string table) (0x4a139c). */
    illegalKindNames: TextPtr[];
    /** The scrolling ticker text of the net screen (0x4a13b4). */
    netTickerText: string;
    /** uint8[0x3c4]: the 31*31 (961 of its 964 bytes) vision scratch grid of the static objects (0x4a14b4). */
    staticObjectVisionGrid: Uint8Array;
    /** uint8[0x100] ("OPBUF") (0x4a1878). */
    bigNumberOpBuffer: Uint8Array;
    /** Array struct CRelayGame[1000] (0x8c each, no vtable) (0x4a1978). */
    relayGamePool: CRelayGame[];
    /** Array struct CRelayPlayer[1000] (0x80 each, no vtable) (0x4c3c58). */
    relayPlayerPool: CRelayPlayer[];
    /** uint8[0x3c4]: the 31*31 (961 of its 964 bytes) scratch grid of computeVisibilityShape (0x4e3058). */
    visibilityShapeGrid: Uint8Array;
    /** TIPTEXT of the 21 episodes for the info window (char*[21][18]) (0x4e341c). */
    infoTipLines: TextPtr[][];
    /** The UDP game communication object (CCUDPGameCommunication), or 0 (0x4e3a04). */
    udpGameComm: CCUDPGameCommunication | 0;
    /** The eight default messages of the net-screen ticker (char*[8], from the string table) (0x4e3a08). */
    tickerMessages: TextPtr[];
    /** Array struct ScenarioText[21] (0x4c each) (0x4e3a2c). */
    scenarioTexts: ScenarioText[];
    /**
     * TIPTEXT of the 22 episodes for the in-game help window, which is not ported: no code reads it (char*[22][18])
     * (0x4e4068).
     */
    helpTipLines: TextPtr[][];
    /** Tick count at startup, the base of clock() (uint32) (0x4e469c). */
    crtClockBase: number;
    /** HINSTANCE (0x4e49d0). */
    hInstance: HostModule | 0;
    /** Colour of the fogged minimap cells (RGB565, int16) (0x4e4dc8). */
    fogColor: number;
    /** Colour of the viewport frame on the minimap (RGB565, int16) (0x4e4dca). */
    minimapFrameColor: number;
    /** The player name from "-name" (char[0x1e] in the original) (0x4e4dcc). */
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
    G.creditLines = ["Music", 0, "Miikka Soini", 0, 0, "Voices", 0, "David Doerr", "Mike Nolan", "Keith Pillow", 0, 0,
        "Sound Effects", 0, "Olli Huhtanen", 0, 0, "Graphics Assistant", 0, "Ari Lindblad", 0, 0, "Quality Assurance", 0,
        "Aleksi Alku", "Tapio Laakso", "Giorgi Siradze", 0, 0, "Spanish Version", 0, "Cronis On-Line"];
    G.versionAndUnlicensedFlag = 0x190000; // protocol version 0x19, licensed
    G.blinkPhase = 0;
    G.app = 0 as unknown as CApp;
    G.mainWindow = 0;
    G.networkFromCommandLine = 0;
    G.playerNameFromCommandLine = 0;
    G.housekeepingCounter = 0;
    G.businessMenuBuilding = 0;
    G.businessMenuKind = 0;
    G.mapObjectTagTable = [{ tag: 0, factory: 0 }, { tag: 0, factory: 0 }, { tag: 0, factory: 0 }, { tag: 0, factory: 0 }];
    G.gameTypeNames = ["Newbie", "Intermediate", "Any", "Professional", "Ranked", "Demo game"];
    G.serverStatusBlinkCounter = 0;
    G.eventTimingWindowStart = 0;
    G.eventProcessingStart = 0;
    G.eventProcessingTime = 0;
    G.tipTableLoaded = 0;
    G.tickerMessageIndex = 0;
    G.aiRandomState = 0x18e5;
    G.scenarioTextsLoaded = 0;
    G.crtRandomState = 1;
    G.currentMapSetupControl = 0;
    G.stringTable = new CStringTable();
    G.lastFormattedNumber = "";
    G.randomCountdown = 0;
    G.cdAudio = new CCDAudio();
    G.selectedScenario = 0;
    G.selectedMapPath = "";
    G.businessVisionGrid = new Uint8Array(964);
    G.commandLabelGoTo = 0;
    G.commandLabelAttack = 0;
    G.commandLabelExtort = 0;
    G.commandLabelStandGround = 0;
    G.commandLabelFrenzy = 0;
    G.commandLabelForceGoTo = 0;
    G.commandLabelForceAttack = 0;
    G.commandLabelEmpty = 0;
    G.commandLabelPatrol = 0;
    G.commandLabelUnload = 0;
    G.commandLabelDisguise = 0;
    G.commandLabelAskCopsToArrest = 0;
    G.commandLabelPaySnitch = 0;
    G.illegalKindNames = Array.from({ length: 6 }, () => 0);
    G.netTickerText = "";
    G.staticObjectVisionGrid = new Uint8Array(964);
    G.bigNumberOpBuffer = new Uint8Array(256);
    G.relayGamePool = Array.from({ length: 1000 }, () => new CRelayGame());
    G.relayPlayerPool = Array.from({ length: 1000 }, () => new CRelayPlayer());
    G.visibilityShapeGrid = new Uint8Array(964);
    G.infoTipLines = Array.from({ length: 21 }, () => new Array(18).fill(0));
    G.udpGameComm = 0;
    G.tickerMessages = Array.from({ length: 8 }, () => 0);
    G.scenarioTexts = Array.from({ length: 21 }, () => new ScenarioText());
    G.helpTipLines = Array.from({ length: 22 }, () => new Array(18).fill(0));
    G.crtClockBase = 0;
    G.hInstance = 0;
    G.fogColor = 0;
    G.minimapFrameColor = 0;
    G.commandLinePlayerName = "";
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
