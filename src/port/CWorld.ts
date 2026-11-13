// The game world: the map cell grid, the object table (object ids up to 60000), the per-category object lists,
// the scheduler, players, game time, episode loading and the end-of-game checks.
// The cell grid is an Array of rows; each row is a Uint16Array of object ids (EMPTY_CELL_ID = empty).
// Cell positions are packed in one dword: low int16 x (column), high int16 y (row), built with packPos (world/pos.ts).
// notifyCallback is a WorldNotifyCallback fn(notifyContext, value, code), or 0.
// The path search is in world/pathfinding.ts, the line of sight in world/vision.ts, the episode file parser in
// world/episodeFile.ts and the random names in world/names.ts.
// Original: vtable 0x48d2f0, size 0x50c.
//
// How it fits in: CApp creates the world (initSinglePlayerWorld for a single-player episode; in a network game
// initHostWorld on the hosting machine and initJoiningWorld on a joining one) and deletes it when the session ends.
// Each WM_TIMER, CApp calls runSchedulerTick, the simulation step: it fires events from the scheduler cursor in time
// order, setting gameTime to each event's time and calling target.onTimerEvent(code). It works in passes of at most
// timeBudget ms each, until the current game hour has no pending events, a handler returns 0, or the per-tick quota is
// reached. The quota (eventsPerTickBudget) is the hour's events spread over one second of ticks, recomputed when the
// sync phase changes, which also advances the scheduler one hour (except on the first change, while
// lastAppliedSyncPhase still holds its initial -1). The scheduler is always a CScheduler (one event list per game
// minute) in the port: CCoarseScheduler (10-minute buckets) needs a non-zero queryCommError() at construction
// (initTablesAndTimer), and no comm returns one.
// Creators add new map objects and players with registerObject (object table, and cell grid for static objects);
// objects join the category lists (WORLD_LIST) and schedule their own events with scheduleEvent.
// Commands and controls mostly enter through issueCommand and, in a network game (isNetworkGame), go out through
// commandOutput and come back through receiveNetworkCommand, called by timerObject (CTurnSyncTimer), which also runs
// the victory checks. The command lifecycle, with the six paths that schedule a command themselves (scheduleDemoTimeout
// is one), is in the CCommand.ts header.
// The world reports to CApp through notifyCallback (NOTIFY.WORLD_LOADED: map, episode and local player all ready); it
// clears the callback when the episode ends or the game is decided.
//
// The game clock: game time moves on only when the sync phase changes. In single player (initSinglePlayerWorld with
// startsOwnTurns set and isNetworkGame off) the world starts its own turns:
//   1. CTurnSyncTimer's PERIOD event issues the local CTurnAckControl, which acknowledgeSyncPhase counts, and once
//      syncIntervalMs (1000) real milliseconds have passed since the period began it calls
//      markLocalTurnDoneAndBroadcastNext;
//   2. when every player has acknowledged, that issues CTurnBeginControl(syncPhase + 1 mod 0x80), which runs at once
//      and calls beginLockstepTurn;
//   3. the next runSchedulerTick sees the new phase and advances the scheduler one hour.
// So a game hour takes about one real second. In a network game startsOwnTurns is 0 on every machine: the TURN_BEGIN
// control comes from the comm (built by CCUDPGameCommunication.advanceTurnIfAllReady, or sent by the game server to
// a server comm; "Turns" in CGameCommunication.ts) and arrives through receiveNetworkCommand.
// <imports>
import { G } from "../runtime/globals.ts";
import { NULL, int16, int8, uint16 } from "../runtime/mem.ts";
import { GAME_TITLE, isNetPlayerDemo, NO_MESSAGE_POS, postGameMessage, queryCommError } from "./app.ts";
import { CAddPlayerControl, CAssignPlayerNumberControl, CCharacter, CCoarseScheduler, CDemoTimeoutCommand, CEmptyLot, CGameInput_Packet, CGameOutput_Text, CGameTimeValue, CJoinConfirmedControl, CNoOpControl, CObList, CScheduler, CTurnBeginControl, CTurnSyncTimer, FACTORY_EVENT, TURN_SYNC_EVENT, setClass } from "./classes.ts";
import { crtExit, crtOperatorDelete, crtSleep, crtVecCtor, crtVecDtor, format } from "./crt.ts";
import { readEpisodeSection } from "./episode.ts";
import { EPISODE_FILE_NAMES } from "./gameData.ts";
import { getAppTicksPerSecond, getMinutesPerHour, readTickCount, roundUpToNextPeriod } from "./gameTime.ts";
import { KIND, LIST_INSERT, LIST_OP, MESSAGE_KIND, NOTIFY, PLACEMENT_KIND, RELATION, STRUCTURE_KIND, WORLD_LIST } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import * as episodeFile from "./world/episodeFile.ts";
import * as names from "./world/names.ts";
import * as pathfinding from "./world/pathfinding.ts";
import { packPos, posX, posY, withPosX, withPosY } from "./world/pos.ts";
import * as vision from "./world/vision.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CApp, CBusinessBuilding, CCityBlock, CFactoryObject, CGameObject, CHotelHQ, CLocalPlayer, CMapObject, CMobileObject, CMovementCommand, CPlayer, CPoliceStation, CRoad, CScheduledEvent, CStaticObject, CVictoryCondition, GameCommunication, MapStartPoint } from "./classes.ts";

/**
 * The world's notification callback fn(context, value, code): code is a NOTIFY code, value the object it concerns (or
 * 0).
 */
export type WorldNotifyCallback = (context: CApp, value: CGameObject | 0, code: number) => void;

/**
 * The element type of each category list, by WORLD_LIST index (from the addToCategoryList calls: the buildings lists
 * are filled by CBusinessBuilding and CHotelHQ, the character lists by CCharacter, the delete queue by commands,
 * controls, characters and police cars). Lists 5..0xc are never filled.
 */
export interface WorldListItems {
    [WORLD_LIST.BUILDINGS]: CBusinessBuilding | CHotelHQ;
    [WORLD_LIST.CHARACTERS]: CCharacter;
    [WORLD_LIST.PLAYERS]: CPlayer;
    [WORLD_LIST.LOCAL_CHARACTERS]: CCharacter;
    [WORLD_LIST.LOCAL_BUILDINGS]: CBusinessBuilding | CHotelHQ;
    [WORLD_LIST.POLICE_STATIONS]: CPoliceStation;
    [WORLD_LIST.VICTORY_CONDITIONS]: CVictoryCondition;
    [WORLD_LIST.DELETE_QUEUE]: CGameObject;
}

// NAME_KIND (world/names.ts) is exported through this module.
export { NAME_KIND } from "./world/names.ts";
// Initial HQ position of the local player before the scan (0). It is cell (0,0): without an HQ the welcome message
// points at the map corner, as in the original.
const NO_HQ_POS = 0;
// The initial bribeSharePercents[0]: the local player keeps 100% of the income (the other shares start at 0).
const INITIAL_KEPT_SHARE_PERCENT = 100;
// Object id of an empty map cell (no static object): one past the last id, so getObjectById returns 0 for it.
const EMPTY_CELL_ID = 60000;
// Size of the object table: object ids are 0..MAX_OBJECTS - 1.
const MAX_OBJECTS = 60000;
// Game hours from time 0 after which a demo player's time runs out (CDemoTimeoutCommand).
const DEMO_TIME_LIMIT_HOURS = 900;
// Length of the window over which runSchedulerTick sums the event processing time (G.eventProcessingTime), in
// GetTickCount milliseconds.
const EVENT_TIMING_WINDOW_MS = 1100;

// vtable 0x48d2f0
export class CWorld {
    mapWidth = 0;                                                                                                  // +0x06 int16
    mapHeight = 0;                                                                                                 // +0x08 int16
    halfMapWidth = 0;                                                                                              // +0x0a int16
    halfMapHeight = 0;                                                                                             // +0x0c int16
    cellGridRows: (Uint16Array | 0)[] | 0 = 0;                                                                     // +0x0e per map row: the object id in each cell
    objectTable: (CGameObject | 0)[] | 0 = 0;                                                                      // +0x12 by object id
    objectCount = 0;                                                                                               // +0x16 uint16
    categoryLists: CObList<CGameObject | CVictoryCondition>[] = Array.from({ length: 16 }, () => new CObList());   // +0x1a CObList[16], by WORLD_LIST index, see WorldListItems
    // scheduler, timerObject: set by every constructor, never cleared
    scheduler: CScheduler = NULL;                                                                                  // +0x15a
    unused15e = 0;                                                                                                 // +0x15e int16, never read or written (only has its initial 0)
    localPlayer: CLocalPlayer | 0 = 0;                                                                             // +0x162
    gameTime = new CGameTimeValue();                                                                               // +0x166 CGameTimeValue
    syncIntervalMs = 0;                                                                                            // +0x16a real milliseconds after which CTurnSyncTimer ends the local turn (1000)
    gameRunning: 0 | 1 = 0;                                                                                        // +0x16e set by showWelcomeMessageAtLocalHq, cleared when the game ends
    timerObject: CTurnSyncTimer = NULL;                                                                            // +0x172
    notifyCallback: WorldNotifyCallback | 0 = 0;                                                                   // +0x17a
    notifyContext: CApp | 0 = 0;                                                                                   // +0x17e
    // Set only by initSinglePlayerWorld (single player, from the 1 the caller passes); 0 in both network constructors.
    // While set, the world starts its own turns (acknowledgeSyncPhase, markLocalTurnDoneAndBroadcastNext) and adds
    // network players (addNetworkPlayer); while clear, assignLocalPlayerNumber accepts a number. Not CApp.isHost.
    startsOwnTurns = 0;                                                                                            // +0x182
    isNetworkGame: 0 | 1 = 0;                                                                                      // +0x186 issued commands go to commandOutput, see issueCommand
    localPlayerNumber = 0;                                                                                         // +0x18a int16
    playerCount = 0;                                                                                               // +0x18c int16, players taking part in the turns: the acks a turn waits for
    phaseAckCount = 0;                                                                                             // +0x18e int16, CTurnAckControls counted for the current sync phase
    isLocalTurnDone = 0;                                                                                           // +0x192 the local turn of the current sync phase has ended (CTurnSyncTimer)
    localSessionId = 0;                                                                                            // +0x196 compared with a CAssignPlayerNumberControl's session id; never set to anything but 0
    isEpisodeLoaded = 0;                                                                                           // +0x19a
    isLocalPlayerJoined = 0;                                                                                       // +0x19e
    isMapLoaded = 0;                                                                                               // +0x1a2
    syncPhase = 0;                                                                                                 // +0x1a6 int8, the current turn number (int8, wraps at 0x80), see "The game clock" above
    startPositions = new Uint32Array(200);                                                                         // +0x1a8 uint32[200], packed cells of the map's start positions (setStartPositions)
    startPositionCount = 0;                                                                                        // +0x4c8 int16
    isRandomStart = 0;                                                                                             // +0x4ca int16
    // commandOutput, commandInput: set by initHostWorld and initJoiningWorld (the only classes they create);
    // initSinglePlayerWorld leaves them 0
    commandOutput: CGameOutput_Text | 0 = 0;                                                                       // +0x4ce
    commandInput: CGameInput_Packet | 0 = 0;                                                                       // +0x4d2
    // The local player's income split in percent (float32), indexed by bribe body: 0 kept (savings), 1 army, 2 FBI,
    // 3 politicians, 4 police. Set from the budget sliders (gameScreen/budget.ts), sent with CBribeAllocationCommand.
    bribeSharePercents = new Float32Array(5);                                                                      // +0x4d6 float[5]
    isAlliedVictory = 0;                                                                                           // +0x4ea
    initError = 0;                                                                                                 // +0x4ee
    // The world-wide legalization level (0..3) of each illegal kind, by ILLEGAL_KIND: raised by the HQ's LEGALIZE
    // commands (CHotelHQ.legalizeNextLevel), read by the income multipliers (player/economy.ts).
    legalizationLevels = new Int16Array(6);                                                                        // +0x4f2 int16[6]
    startingMoney = 0;                                                                                             // +0x4fe
    lastAppliedSyncPhase = 0;                                                                                      // +0x502 int8, the sync phase runSchedulerTick last advanced to (-1 before the first)
    eventsPerTickBudget = 0;                                                                                       // +0x506 runSchedulerTick's per-tick event quota
    episodeIndex = 0;                                                                                              // +0x50a int16, index into EPISODE_FILE_NAMES of the loaded episode

    // ---- Construction ----

    // Original: sub_43a100 at 0x43a100
    /**
     * Constructor (CWorld): a network game, on the hosting machine.
     *
     * comm is the app's communication object (0 only outside network games, which never create this world).
     */
    initHostWorld(comm: GameCommunication | 0): this {
        this.initCoreState(0);
        this.initError = 0;
        this.initTablesAndTimer();
        this.localPlayerNumber = 1;
        this.initTurnState();
        this.createCommandStreams(comm);
        const control = new CNoOpControl().initNoOpControl();
        this.issueCommand(control);
        return this;
    }

    // Original: sub_43a365 at 0x43a365
    /**
     * Constructor (CWorld): a network game, on a joining machine.
     *
     * The second argument is never read (the only caller passes 0).
     * comm is the app's communication object (0 only outside network games, which never create this world).
     */
    initJoiningWorld(comm: GameCommunication | 0, unused: number): this {
        this.initCoreState(0);
        this.initError = 0;
        this.initTablesAndTimer();
        this.localPlayerNumber = 0;
        this.initTurnState();
        this.createCommandStreams(comm);
        // A second's pause (the original's; its reason is not known).
        crtSleep(1);
        return this;
    }

    // Original: sub_43a5a7 at 0x43a5a7
    /**
     * Constructor (CWorld): a single-player episode.
     *
     * The second argument is never read. The only caller passes (1, 0, 0), so the path with keepNetworkFlag set, which
     * leaves isNetworkGame on, never runs.
     */
    initSinglePlayerWorld(startsOwnTurns: number, unused: number, keepNetworkFlag: number): this {
        this.initCoreState(startsOwnTurns | 0);
        this.initTablesAndTimer();
        if (keepNetworkFlag === 0) {
            this.isNetworkGame = 0;
            if (this.startsOwnTurns !== 0) {
                this.localPlayerNumber = 1;
            } else {
                this.localPlayerNumber = 0;
            }
            this.initTurnState();
            this.isLocalPlayerJoined = 1;
        }
        return this;
    }

    // Original: sub_43a7c0 at 0x43a7c0
    /**
     * Destructor (CWorld): frees all objects, object table, map grid, scheduler and category lists.
     *
     * Does not free the object.
     */
    destroy() {
        setClass(this, CWorld);
        for (let i = 0; i < this.objectCount; i++) {
            // raw operator delete, no virtual destructor call
            crtOperatorDelete((this.objectTable as (CGameObject | 0)[])[i]);
        }
        this.objectCount = 0;
        const table = this.objectTable;
        if (table) {
            crtOperatorDelete(table);
        }
        if (this.cellGridRows !== 0) {
            for (let i = 0; i < this.mapHeight; i++) {
                // free one grid row
                crtOperatorDelete(this.cellGridRows[i]);
            }
            crtOperatorDelete(this.cellGridRows);
        }
        // plain delete, no virtual destructor call
        crtOperatorDelete(this.scheduler);
        // destroys the 16 embedded CObLists
        return destroyWorldObListArray(this.categoryLists);
    }

    /**
     * Constructs the 16 category lists and clears the tables, the callback, game time and the ready flags.
     *
     * Split from: CWorld.initHostWorld (sub_43a100), initJoiningWorld (sub_43a365) and initSinglePlayerWorld
     * (sub_43a5a7), which each have a copy at their start.
     */
    private initCoreState(startsOwnTurns: number) {
        // 16 CObLists, constructor at 0x414bc0
        crtVecCtor(this.categoryLists, 0x14, 16, (list: CObList<CGameObject | CVictoryCondition>) => list.initObList(), 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        this.gameTime.setValue(0);
        this.syncIntervalMs = 1000;
        this.startsOwnTurns = startsOwnTurns;
        this.gameRunning = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
    }

    /**
     * Sets isNetworkGame and the defaults, creates the scheduler, the object table and the timer object, whose first
     * event is at time 0.
     *
     * Split from: CWorld.initHostWorld (sub_43a100), initJoiningWorld (sub_43a365) and initSinglePlayerWorld
     * (sub_43a5a7), which each have a copy in their middle part, after initCoreState (and initHostWorld /
     * initJoiningWorld's initError = 0).
     */
    private initTablesAndTimer() {
        this.isNetworkGame = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        for (let i = 0; i < 5; i++) {
            this.bribeSharePercents[i] = 0;
        }
        this.bribeSharePercents[0] = INITIAL_KEPT_SHARE_PERCENT;
        for (let i = 0; i < 6; i++) {
            this.legalizationLevels[i] = 0;
        }
        // No comm returns a non-zero error, so the else is unreachable; a new comm that did would swap the game's
        // scheduler.
        if (uint16(queryCommError()) === 0) {
            const sched = new CScheduler().initScheduler();
            this.scheduler = sched;
        } else {
            const sched = new CCoarseScheduler().initCoarseScheduler();
            this.scheduler = sched;
        }
        // object table: 60000 object pointers, not initialised in the original
        this.objectTable = new Array(MAX_OBJECTS).fill(0);
        this.localPlayer = 0;
        const timer = new CTurnSyncTimer().initTurnSyncTimer(this);
        this.timerObject = timer;
        this.scheduleEvent(this.timerObject, TURN_SYNC_EVENT.RECEIVE_COMMAND, 0);
        this.scheduler.seekFirstEvent();
    }

    /**
     * Starts the turn bookkeeping: sync phase 0, one player, no acks, local turn not done, session id 0.
     *
     * Split from: CWorld.initHostWorld (sub_43a100), initJoiningWorld (sub_43a365) and initSinglePlayerWorld
     * (sub_43a5a7): every constructor repeats the code, after localPlayerNumber.
     */
    private initTurnState() {
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
    }

    /**
     * Creates the command streams of a network game on the comm: commandInput, then commandOutput.
     *
     * Split from: CWorld.initHostWorld (sub_43a100) and initJoiningWorld (sub_43a365), which each have a copy.
     */
    private createCommandStreams(comm: GameCommunication | 0) {
        const input = new CGameInput_Packet().initGameInputPacket(this, comm as GameCommunication);
        this.commandInput = input;
        const output = new CGameOutput_Text().initGameOutputText(comm as GameCommunication);
        this.commandOutput = output;
    }

    // Original: sub_41f140 at 0x41f140
    /** Returns the init error value checked right after construction. */
    getInitError() {
        return this.initError;
    }

    // ---- Episode and map setup ----

    /** Stores episode index and loads its episode\epN.epi file (world/episodeFile.ts). */
    loadEpisode(episode: number, unused: string | 0): 0 | 1 { return episodeFile.loadEpisode(this, episode, unused); }

    // Original: sub_404b50 at 0x404b50
    /** Stores the allied-victory flag checked by the end-of-game test. */
    setAlliedVictoryMode(enabled: number) {
        this.isAlliedVictory = enabled | 0;
    }

    // Original: sub_404b70 at 0x404b70
    /** Stores the starting money amount given to newly created players. */
    setStartingMoney(amount: number) {
        this.startingMoney = amount | 0;
    }

    // Original: sub_404c20 at 0x404c20
    /** Returns the starting money amount. */
    getStartingMoney() {
        return this.startingMoney;
    }

    // Original: sub_43a873 at 0x43a873
    /** Allocates the width x height map grid and fills every cell with the empty id. */
    initMapGrid(width: number, height: number) {
        const h = int16(height);
        const w = int16(width);
        this.mapWidth = w;
        this.mapHeight = h;
        this.halfMapWidth = (w / 2) | 0;
        this.halfMapHeight = (h / 2) | 0;
        // Original bug: a negative height makes the original call operator new with a huge unsigned size; not
        // modelled: here new Array throws.
        this.cellGridRows = new Array(h).fill(0);
        const rowBytes = int16(width) + int16(width);
        for (let rowIdx = 0; rowIdx < h; rowIdx++) {
            // Original bug: a negative width makes the original call operator new with a huge unsigned size; not
            // modelled: here new Uint16Array throws.
            this.cellGridRows[rowIdx] = new Uint16Array(rowBytes >> 1);
        }
        for (let cellX = 0; cellX < this.mapWidth; cellX++) {
            for (let cellY = 0; cellY < this.mapHeight; cellY++) {
                this.setCellObjectId(packPos(cellX, cellY), EMPTY_CELL_ID);
            }
        }
    }

    // Original: sub_43bd80 at 0x43bd80
    /** Copies count packed start positions and stores the count. */
    setStartPositions(points: MapStartPoint[], count: number) {
        const count16 = int16(count);
        // Original bug: the original can overflow startPositions here when count > 200; the port has no memory past the
        // array, so the overwrite is not reproduced: it throws, before storing anything.
        if (count16 < 0 || count16 > points.length) throw new Error('setStartPositions: count ' + count16);
        // The only caller passes the CMapSetupControl's array of {int16, int16} records: each one's 4 bytes are one
        // packed position.
        for (let i = 0; i < count16; i++) this.startPositions[i] = packPos(points[i].x, points[i].y);
        this.startPositionCount = count16;
    }

    // Original: sub_43bdb7 at 0x43bdb7
    /**
     * Picks an unowned start position (random or first): its packed cell, or null if none is free.
     *
     * A position is free when its cell object has no owner. Picks randomly when isRandomStart is set.
     * (The original stores the position through a pointer and returns 1, or 0 when there is none.)
     */
    pickFreeStartPosition(): PackedPos | null {
        let freeCount = 0;
        for (let i = 0; i < this.startPositionCount; i++) {
            const cellObj = this.getStaticObjectAt(this.startPositions[i] | 0);
            if (cellObj.getOwner() === 0) {
                freeCount++;
            }
        }
        if (freeCount === 0) {
            return null;
        }
        let idx;
        if (int16(this.isRandomStart) !== 0) {
            let cellObj;
            do {
                idx = randomBelow(this.startPositionCount);
                cellObj = this.getStaticObjectAt(this.startPositions[idx] | 0);
            } while (cellObj.getOwner() !== 0);
        } else {
            idx = 0;
            if (this.startPositionCount <= 0) {
                return null;
            }
            for (;;) {
                const cellObj = this.getStaticObjectAt(this.startPositions[idx] | 0);
                if (cellObj.getOwner() === 0) {
                    break;
                }
                idx++;
                if (!(this.startPositionCount > idx)) {
                    return null;
                }
            }
        }
        return this.startPositions[idx];
    }

    // Original: sub_43a946 at 0x43a946
    /** Activates the timer object and seeks the scheduler to its first event. */
    startWorldTimers() {
        this.timerObject.onAddedToWorld();
        this.scheduler.seekFirstEvent();
    }

    // Original: sub_43b1d8 at 0x43b1d8
    /**
     * Sets isEpisodeLoaded; if isLocalPlayerJoined and isMapLoaded are set too, notifies callback(0,
     * NOTIFY.WORLD_LOADED).
     */
    markEpisodeLoaded() {
        this.isEpisodeLoaded = 1;
        if (this.isLocalPlayerJoined !== 0 && this.isMapLoaded !== 0) {
            this.invokeNotifyCallback(0, NOTIFY.WORLD_LOADED);
        }
        return;
    }

    // Original: sub_43b210 at 0x43b210
    /**
     * Sets isMapLoaded; if isEpisodeLoaded and isLocalPlayerJoined are set too, notifies callback(0,
     * NOTIFY.WORLD_LOADED).
     */
    markMapLoaded(): void {
        this.isMapLoaded = 1;
        if (this.isEpisodeLoaded !== 0 && this.isLocalPlayerJoined !== 0) {
            this.invokeNotifyCallback(0, NOTIFY.WORLD_LOADED);
        }
    }

    // Original: sub_43b1a0 at 0x43b1a0
    /**
     * Sets isLocalPlayerJoined; if isEpisodeLoaded and isMapLoaded are set too, notifies callback(0,
     * NOTIFY.WORLD_LOADED).
     */
    markLocalPlayerJoined(): void {
        this.isLocalPlayerJoined = 1;
        if (this.isEpisodeLoaded !== 0 && this.isMapLoaded !== 0) {
            this.invokeNotifyCallback(0, NOTIFY.WORLD_LOADED);
        }
    }

    // Original: sub_43b248 at 0x43b248
    /** Returns 1 if isEpisodeLoaded and isLocalPlayerJoined are both set, else 0. */
    isEpisodeLoadedAndJoined(): 0 | 1 {
        if (this.isLocalPlayerJoined !== 0 && this.isEpisodeLoaded !== 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43af34 at 0x43af34
    /** Stores the notification callback fn(context, value, code) and its context. */
    setNotifyCallback(callback: WorldNotifyCallback, context: CApp) {
        this.notifyCallback = callback;
        this.notifyContext = context;
    }

    // Original: sub_43b271 at 0x43b271
    /** Calls the notification callback fn(context, param, code) if one is set. */
    invokeNotifyCallback(param: CGameObject | 0, code: number) {
        const callback = this.notifyCallback;
        if (callback === 0) {
            return;
        }
        callback(this.notifyContext as CApp, param, code);   // the context is set with the callback
    }

    // Original: sub_43bee0 at 0x43bee0
    /**
     * Sets game-started flag and posts 'Welcome to Chicago' at the local player's HQ position.
     *
     * The message is string TEXT_GROUP.WORLD 5 with the local player's name, shown at the local player's HQ.
     */
    showWelcomeMessageAtLocalHq() {
        this.gameRunning = 1;
        let hqPos = NO_HQ_POS;
        if (this.getLocalPlayer() !== 0) {
            const list = this.getCategoryList(WORLD_LIST.BUILDINGS);
            let object = list.seek(LIST_OP.FIRST, 0);
            while (object !== 0) {
                if ((object.getKind() | 0) === KIND.HQ) {
                    const owner = object.getOwner();
                    if (owner === this.getLocalPlayer()) {
                        hqPos = object.getPosition();
                    }
                }
                object = list.seek(LIST_OP.NEXT, 0);
            }
        }
        const localPlayer = this.getLocalPlayer();
        const playerName = (localPlayer as CLocalPlayer).getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 5);   // "Welcome to %s, %s !"
        const message = format(fmt, GAME_TITLE, playerName);
        postGameMessage(MESSAGE_KIND.INFO, hqPos, message);
        return;
    }

    // Original: sub_43b340 at 0x43b340
    /** Returns 1 while a game is running: set when the welcome message is shown, cleared when the game ends. */
    isGameRunning(): 0 | 1 {
        return this.gameRunning;
    }

    // Original: sub_43b626 at 0x43b626
    /**
     * Schedules a CDemoTimeoutCommand for the player DEMO_TIME_LIMIT_HOURS (54000 game minutes) from time 0.
     *
     * The command is scheduled with FACTORY_EVENT.EXECUTE at DEMO_TIME_LIMIT_HOURS from time 0.
     */
    scheduleDemoTimeout(player: CPlayer) {
        const command = new CDemoTimeoutCommand().initDemoTimeoutCommand(this, player);

        const ticks = Math.imul(getMinutesPerHour(), DEMO_TIME_LIMIT_HOURS);
        this.scheduleEvent(command, FACTORY_EVENT.EXECUTE, ticks);
    }

    // ---- Players ----

    // Original: sub_404c40 at 0x404c40
    /** Stores the local player object. */
    setLocalPlayer(player: CLocalPlayer) {
        this.localPlayer = player;
    }

    // Original: sub_43c184 at 0x43c184
    /** Returns the local player object. */
    getLocalPlayer() {
        return this.localPlayer;
    }

    // Original: sub_404c00 at 0x404c00
    /**
     * Returns the local player's number.
     *
     * Divergence: the original returns only the low 16 bits; the upper half of its return register is stale.
     */
    getLocalPlayerNumber() {
        return this.localPlayerNumber;
    }

    // Original: sub_43bff1 at 0x43bff1
    /** Returns the first WORLD_LIST.PLAYERS object whose player number matches (16-bit), or 0. */
    findPlayerById(playerId: number) {
        const wantedId = uint16(playerId);
        const players = this.getCategoryList(WORLD_LIST.PLAYERS);
        let player = players.seek(LIST_OP.FIRST, 0);
        while (player !== 0) {
            if (uint16(player.getPlayerNumber()) === wantedId) {
                return player;
            }
            player = players.seek(LIST_OP.NEXT, 0);
        }
        return 0;
    }

    // Original: sub_43b500 at 0x43b500
    /**
     * Only while startsOwnTurns is set, that is never in a network game: issues player-creation commands with the next
     * player number for a session.
     *
     * Issues CAssignPlayerNumberControl, CAddPlayerControl ("Player") and CJoinConfirmedControl with the
     * incremented player counter.
     */
    addNetworkPlayer(sessionId: number) {
        if (this.startsOwnTurns !== 0) {
            const assignNumber = new CAssignPlayerNumberControl();
            this.playerCount = int16(this.playerCount + 1);
            assignNumber.initAssignPlayerNumberControl(sessionId, this.playerCount);
            this.issueCommand(assignNumber);
            const addPlayer = new CAddPlayerControl().initAddPlayerControl(this.playerCount, 0, "Player");
            this.issueCommand(addPlayer);
            const confirmJoin = new CJoinConfirmedControl().initJoinConfirmedControl(sessionId, this.playerCount);
            this.issueCommand(confirmJoin);
        }
        return;
    }

    // Original: sub_43b5b0 at 0x43b5b0
    /** Only while startsOwnTurns is clear (network games): stores the player number for the local session id. */
    assignLocalPlayerNumber(sessionId: number, playerNumber: number) {
        if (this.startsOwnTurns === 0 && (this.localSessionId | 0) === (sessionId | 0)) {
            this.localPlayerNumber = int16(playerNumber);
        }
        return;
    }

    // Original: sub_43c052 at 0x43c052
    /**
     * Prints a left/dropped message for a live player with that id and removes it.
     *
     * The message is TEXT_GROUP.WORLD 6 when reasonFlag is set, else 7.
     */
    dropPlayerById(playerId: number, reasonFlag: number) {
        const player = this.findPlayerById(playerId);
        if (player === 0) {
            return;
        }

        const alive = player.isAlive();
        if (!alive) {
            return;
        }

        if (uint16(reasonFlag) !== 0) {
            const name = player.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 6);   // "%s has quit the game."
            const kickMsg = format(fmt, name);
            postGameMessage(MESSAGE_KIND.WARNING, NO_MESSAGE_POS, kickMsg);
        } else {
            const name = player.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 7);   // "%s has been dropped."
            const leaveMsg = format(fmt, name);
            postGameMessage(MESSAGE_KIND.WARNING, NO_MESSAGE_POS, leaveMsg);
        }

        this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_414de0 at 0x414de0
    /** Returns the local player's income share in percent for a bribe body (bribeSharePercents). */
    getBribeSharePercent(body: number): number {
        // (The original loads the float32 onto the x87 and stores it back as a float32: the same value.)
        return this.bribeSharePercents[int16(body)];
    }

    // Original: sub_414cb0 at 0x414cb0
    /** Stores the local player's income share in percent (a float32 value) for a bribe body. */
    setBribeSharePercent(body: number, percent: number) {
        // The Float32Array store rounds like the original's x87 store to a float32 (percent already holds a float32).
        this.bribeSharePercents[int16(body)] = percent;
    }

    // Original: sub_438540 at 0x438540
    /** Returns the embedded array of the 5 income shares in percent (bribeSharePercents). */
    getBribeSharePercents() {
        return this.bribeSharePercents;
    }

    // Original: sub_43c113 at 0x43c113
    /**
     * Returns the legalization level of an illegal kind (legalizationLevels).
     *
     * Divergence: the original keeps the upper half of the index in the upper half of the result; its callers
     * truncate the result to 16 bits, so the port returns the 16-bit value.
     */
    getLegalizationLevel(illegalKind: number) {
        return uint16(this.legalizationLevels[illegalKind]);
    }

    // Original: sub_43c130 at 0x43c130
    /** Stores the legalization level of an illegal kind (legalizationLevels). */
    setLegalizationLevel(illegalKind: number, level: number) {
        const level16 = int16(level);
        this.legalizationLevels[illegalKind] = level16;
    }

    // ---- Victory and elimination ----

    // Original: sub_43c198 at 0x43c198
    /** Inserts a victory-condition object into WORLD_LIST.VICTORY_CONDITIONS. */
    addVictoryCondition(condition: CVictoryCondition) {
        this.addToCategoryList(condition, WORLD_LIST.VICTORY_CONDITIONS);
    }

    // Original: sub_43c1b2 at 0x43c1b2
    /**
     * On the first met victory condition posts episode SUCCESSTEXT/FAILURETEXT and clears callbacks.
     *
     * Walks the victory conditions (WORLD_LIST.VICTORY_CONDITIONS) until one reports the episode end; whether it is
     * a victory for the local player selects SUCCESSTEXT or FAILURETEXT from the current episode file.
     */
    checkVictoryConditionsAndEndEpisode() {
        const list = this.getCategoryList(WORLD_LIST.VICTORY_CONDITIONS);
        let cond = list.seek(LIST_OP.FIRST, 0);
        if (cond === 0) {
            return;
        }
        for (;;) {
            // The list holds only victory conditions (added by addVictoryCondition).
            const met = cond.isEpisodeEndMet(this);
            if (met) break;
            cond = list.seek(LIST_OP.NEXT, 0);
            if (cond === 0) {
                return;
            }
        }
        if (cond.isVictoryFor(this.localPlayer)) {
            // Original bug: without a SUCCESSTEXT the original shows its uninitialised buffer (stack garbage); the
            // port shows an empty text.
            const fileName = EPISODE_FILE_NAMES[int16(this.episodeIndex)];
            postGameMessage(MESSAGE_KIND.VICTORY, NO_MESSAGE_POS, readEpisodeSection("SUCCESSTEXT", fileName, 0x1000));
        } else {
            // Original bug: likewise without a FAILURETEXT.
            const fileName = EPISODE_FILE_NAMES[int16(this.episodeIndex)];
            postGameMessage(MESSAGE_KIND.DEFEAT, NO_MESSAGE_POS, readEpisodeSection("FAILURETEXT", fileName, 0x1000));
        }
        this.gameRunning = 0;
        this.notifyCallback = 0;
    }

    // Original: sub_43b677 at 0x43b677
    /**
     * Notifies callback, posts defeat (local) or 'X was destroyed' message, then removes the player.
     *
     * The callback gets NOTIFY.PLAYER_ELIMINATED; messages are posted only in a network game.
     */
    eliminatePlayerWithMessage(player: CPlayer) {
        this.invokeNotifyCallback(player, NOTIFY.PLAYER_ELIMINATED);
        if (this.isNetworkGame !== 0) {
            if (this.getLocalPlayer() === player) {
                postGameMessage(MESSAGE_KIND.DEFEAT, NO_MESSAGE_POS, G.stringTable.getString(TEXT_GROUP.WORLD, 1));   // "Game over. You have been defeated!"
            } else {
                const playerName = player.getName();
                const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 2);   // "%s has been eliminated."
                const message = format(fmt, playerName);
                postGameMessage(MESSAGE_KIND.ELIMINATED, NO_MESSAGE_POS, message);
            }
        }
        this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43b711 at 0x43b711
    /**
     * Removes the player; if <2 alive or all survivors allied, posts victory text and clears callbacks.
     *
     * In a network game it then checks the remaining players (WORLD_LIST.PLAYERS) for the end of the game (messages
     * TEXT_GROUP.WORLD 3 and 4).
     */
    removePlayerAndCheckVictory(player: CPlayer) {
        this.unregisterObject(player);
        if (this.isNetworkGame === 0) {
            return;
        }
        const players = this.getCategoryList(WORLD_LIST.PLAYERS);
        if (countLivingPlayers(players) < 2) {
            if ((this.localPlayer as CLocalPlayer).isAlive()) {
                const playerNum = (this.localPlayer as CLocalPlayer).getPlayerNumber();
                let announceVictory = true;
                if (isNetPlayerDemo(playerNum)) {
                    const gameTime = this.getGameTimeValue();
                    const endTime = Math.imul(getMinutesPerHour(), DEMO_TIME_LIMIT_HOURS);
                    if ((gameTime | 0) === endTime) {
                        announceVictory = false;
                    }
                }
                if (announceVictory) {
                    postGameMessage(MESSAGE_KIND.VICTORY, NO_MESSAGE_POS, G.stringTable.getString(TEXT_GROUP.WORLD, 3));   // "You have won ! ... your gang !"
                }
            }
            this.gameRunning = 0;
            this.notifyCallback = 0;
            return;
        }
        if (this.isAlliedVictory === 0) {
            return;
        }
        if (anyLivingEnemies(players)) {
            return;
        }
        if ((this.localPlayer as CLocalPlayer).isAlive()) {
            postGameMessage(MESSAGE_KIND.VICTORY, NO_MESSAGE_POS, G.stringTable.getString(TEXT_GROUP.WORLD, 4));   // "You have won ! ... your alliance !"
        }
        this.gameRunning = 0;
        this.notifyCallback = 0;
    }

    // ---- Objects and the map grid ----

    // Original: sub_43ab22 at 0x43ab22
    /**
     * Returns world object for id from the object table, or 0 if out of range. The table holds objects of every
     * class; callers cast to the class they know the id refers to (the original casts too). A cell grid id other
     * than EMPTY_CELL_ID names a CStaticObject (a removed object's cells are overwritten before they are read).
     *
     * The id is read as an unsigned 16-bit value.
     */
    getObjectById(id: number): CGameObject | 0 {
        if (uint16(this.objectCount) > uint16(id)) {
            return (this.objectTable as (CGameObject | 0)[])[uint16(id)];
        }
        return 0;
    }

    // Original: sub_43a990 at 0x43a990
    /**
     * Assigns the next object id, stores it in the table, stamps static footprints.
     *
     * Objects of PLACEMENT_KIND.STATIC have their id stamped over their map footprint.
     */
    registerObject(object: CGameObject) {
        if (uint16(this.objectCount) >= MAX_OBJECTS) {
            appendErrorLog("Maximum number of objects exceeded.", 1317);
            crtExit(1);
        }
        object.setObjectId(this.objectCount);
        let newId = this.objectCount;
        this.objectCount = uint16(this.objectCount + 1);
        newId = newId & 0xffff;
        (this.objectTable as (CGameObject | 0)[])[newId] = object;
        object.onAddedToWorld();
        if (object.getPlacementKind() === PLACEMENT_KIND.STATIC) {
            this.stampFootprint(object as CStaticObject);     // PLACEMENT_KIND.STATIC: a static object
        }
    }

    /**
     * Stamps the new static object's id (objectCount - 1) over its footprint: the cells (x - size, x] x (y - size, y]
     * from its position, column by column from x down. The object found in each covered cell is removed from its
     * parent block, if it has one. The new object then gets the parent block of the last object found (or none,
     * setParentBlock) and joins it (addOccupant).
     *
     * Split from: CWorld.registerObject (sub_43a990).
     */
    private stampFootprint(placed: CStaticObject) {
        let block: CCityBlock | 0 = 0;
        const footSize = int16(placed.getFootprintSize());
        const pos = placed.getPosition();
        let cellX = posX(pos);
        const originY = posY(pos);
        const originX = cellX;
        const minX = originX - footSize;
        if (minX < originX) {
            const hasRows = (originY - footSize) < originY;
            do {
                let cellY = originY;
                if (hasRows) {
                    const minY = originY - footSize;
                    do {
                        const objectId = this.getCellObjectId(packPos(cellX, cellY));
                        if (objectId !== EMPTY_CELL_ID) {
                            const occupant = this.getObjectById(objectId) as CStaticObject;
                            block = occupant.getParentBlock();
                            if (block !== 0) {
                                block.removeOccupant(occupant);
                            }
                        }
                        this.setCellObjectId(packPos(cellX, cellY), uint16(this.objectCount - 1));
                        cellY = int16(cellY - 1);
                    } while (cellY > minY);
                }
                cellX = int16(cellX - 1);
            } while (cellX > minX);
        }
        placed.setParentBlock(block);
        if (block !== 0) {
            block.addOccupant(placed);
        }
    }

    // Original: sub_43ab50 at 0x43ab50
    /** Clears the object's table slot, detaches it from its host and removes its events. */
    unregisterObject(object: CGameObject) {
        // Original bug: id 0 counts as "not registered", so the first registered object keeps its table slot after it
        // is removed (getObjectById(0) still returns it).
        if (object.getObjectId() !== 0) {
            const id = object.getObjectId() & 0xffff;
            (this.objectTable as (CGameObject | 0)[])[id] = 0;
        }
        object.onRemovedFromWorld();
        const placement = int16(object.getPlacementKind());
        switch (placement) {
            case PLACEMENT_KIND.STATIC:
                break;
            case PLACEMENT_KIND.MOBILE: {
                const mobile = object as CMobileObject;
                // (The original calls getHostObject twice and discards the first result; it only returns a field.)
                const host = mobile.getHostObject();
                host.removeOccupant(object);
                break;
            }
            case PLACEMENT_KIND.NONE:
                break;
            default:
                break;
        }
        // removes every scheduled event of this target
        this.scheduler.removeEventsFor(object);
    }

    // Original: sub_414cd0 at 0x414cd0
    /**
     * Returns the map width in cells.
     *
     * Divergence: the original returns only the low 16 bits; the upper half of its return register is stale.
     */
    getMapWidth() {
        return this.mapWidth;
    }

    // Original: sub_414cf0 at 0x414cf0
    /**
     * Returns the map height in cells.
     *
     * Divergence: the original returns only the low 16 bits; the upper half of its return register is stale.
     */
    getMapHeight() {
        return this.mapHeight;
    }

    // Original: sub_414ed0 at 0x414ed0
    /**
     * Returns the int16 half map width (W/2).
     *
     * Divergence: the original returns only the low 16 bits; the upper half of its return register is stale. Every
     * caller sign-extends the low 16 bits.
     */
    getHalfMapWidth() {
        return this.halfMapWidth;
    }

    // Original: sub_43bfb0 at 0x43bfb0
    /** Returns 1 if packed (x, y) satisfies 0 <= x < width and 0 <= y < height, else 0. */
    isCellInMapBounds(packedCell: PackedPos): 0 | 1 {
        const x = posX(packedCell);
        if (x < 0) {
            return 0;
        }
        const y = posY(packedCell);
        if (y < 0) {
            return 0;
        }
        const width = int16(this.mapWidth);
        if (width <= x) {
            return 0;
        }
        const height = int16(this.mapHeight);
        if (height > y) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43a965 at 0x43a965
    /** Writes an object id into the map cell at packed (x,y). */
    setCellObjectId(packedPos: PackedPos, objectId: number) {
        const id = uint16(objectId);
        const x = posX(packedPos);
        const y = posY(packedPos);
        (this.cellGridRows as Uint16Array[])[y][x] = id;
    }

    // Original: sub_43ab00 at 0x43ab00
    /** Returns the object id stored in the map cell at packed (x,y). */
    getCellObjectId(packedPos: PackedPos) {
        const cellX = posX(packedPos);
        const cellY = posY(packedPos);
        return (this.cellGridRows as Uint16Array[])[cellY][cellX];
    }

    /**
     * Returns the static object in the map cell at pos: getObjectById(getCellObjectId(pos)), cast to CStaticObject.
     *
     * For an empty cell (EMPTY_CELL_ID) it returns 0 under that cast: getObjectById returns 0 for an id not below
     * objectCount, and objectCount is at most MAX_OBJECTS = EMPTY_CELL_ID.
     *
     * Helper (not an original function). The original makes the same two calls at each site.
     */
    getStaticObjectAt(pos: PackedPos) {
        return this.getObjectById(this.getCellObjectId(pos)) as CStaticObject;
    }

    // Original: sub_43ae61 at 0x43ae61
    /** Appends the object to per-category object list listIndex. */
    addToCategoryList(object: CGameObject | CVictoryCondition, listIndex: number) {
        const list = this.categoryLists[listIndex];
        // CObList insert, mode 8 = append
        list.insert(LIST_INSERT.BACK, object);
    }

    // Original: sub_43ae84 at 0x43ae84
    /** Finds and removes the object from per-category object list listIndex. */
    removeFromCategoryList(object: CGameObject, listIndex: number) {
        const list = this.categoryLists[listIndex];
        let cur = list.seek(LIST_OP.FIRST, 0);
        while (cur !== object && cur !== 0) {
            cur = list.seek(LIST_OP.NEXT, 0);  // same CObList
        }
        if (cur !== 0) {
            const sameList = this.categoryLists[listIndex];
            sameList.removeCurrent();
        }
    }

    // Original: sub_43aef0 at 0x43aef0
    /**
     * Returns the per-category object list (a CObList) at listIndex. With a WORLD_LIST constant the list is typed by
     * WorldListItems; with a computed index it holds any of the categories' items.
     */
    getCategoryList<K extends keyof WorldListItems>(listIndex: K): CObList<WorldListItems[K]>;
    getCategoryList(listIndex: number): CObList<CGameObject | CVictoryCondition>;
    getCategoryList(listIndex: number): CObList<CGameObject | CVictoryCondition> {
        return this.categoryLists[listIndex];
    }

    // Original: sub_43bce0 at 0x43bce0
    /**
     * Fills the building's square footprint with new CEmptyLot objects, then removes the building.
     *
     * The footprint is anchored at the object's position and extends to lower x/y.
     */
    replaceBuildingWithEmptyLots(building: CStaticObject) {
        for (let offX = 0; offX < building.getFootprintSize(); offX++) {
            for (let offY = 0; offY < building.getFootprintSize(); offY++) {
                let lotPos = building.getPosition();
                lotPos = withPosX(lotPos, posX(lotPos) - offX);
                lotPos = withPosY(lotPos, posY(lotPos) - offY);
                const lot = new CEmptyLot().initEmptyLot(this, lotPos);
                this.registerObject(lot);
            }
        }
        this.unregisterObject(building);
    }

    /**
     * Picks a random name of kind 1..6 not already used by owner's objects, or for NAME_KIND.BOSS by any player
     * (max 5 tries) (world/names.ts).
     */
    pickUniqueRandomName(nameKind: number, owner: CPlayer | 0) { return names.pickUniqueRandomName(this, nameKind, owner); }

    // ---- Roads, paths and vision ----

    // Original: sub_43b955 at 0x43b955
    /** Searches growing squares around the object's cell for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearObject(object: CMapObject) {
        const origin = object.getPosition();
        return this.findFreeRoadCellNear(posX(origin), posY(origin), false);
    }

    // Original: sub_43ba34 at 0x43ba34
    /** Searches growing squares around the object's cell for an unoccupied, unrestricted road cell; returns it. */
    findFreeUnrestrictedRoadCellNearObject(object: CMapObject) {
        const origin = object.getPosition();
        return this.findFreeRoadCellNear(posX(origin), posY(origin), true);
    }

    // Original: sub_43bc06 at 0x43bc06
    /**
     * Searches growing squares around (x, y) for an unoccupied road cell; returns that road object.
     *
     * Only the low words of x and y are used.
     */
    findFreeRoadCellNearXY(x: number, y: number) {
        return this.findFreeRoadCellNear(int16(x), int16(y), false);
    }

    /**
     * Searches growing squares around (originX, originY) for an unoccupied road, also unrestricted if unrestrictedOnly.
     *
     * Each pass scans the whole filled square from origin - radius to origin + radius, column by column, so inner cells
     * are tested again and the found cell follows that order. It has no other exit (the counters are int16 and wrap;
     * only after that wrap can negRadius > radius skip a pass).
     *
     * Split from: CWorld.findFreeRoadCellNearObject (sub_43b955), findFreeUnrestrictedRoadCellNearObject (sub_43ba34)
     * and findFreeRoadCellNearXY (sub_43bc06), which each have a copy of this search loop.
     */
    private findFreeRoadCellNear(originX: number, originY: number, unrestrictedOnly: boolean): CRoad {
        let radius = 1;
        let negRadius = -1;
        for (;;) {
            if (negRadius <= radius) {
                const maxY = int16(radius + originY);
                let cellX = int16(negRadius + originX);
                const minY = int16(negRadius + originY);
                const maxX = int16(radius + originX);
                do {
                    if (negRadius <= radius) {
                        let cellY = minY;
                        do {
                            const pos = packPos(cellX, cellY);
                            if (this.isCellInMapBounds(pos)) {
                                const road = this.getStaticObjectAt(pos);
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return
                                // STRUCTURE_KIND.ROAD.
                                if ((road.getStructureKind() | 0) === STRUCTURE_KIND.ROAD && road.getFirstOccupant() === 0 &&
                                    (!unrestrictedOnly || !(road as CRoad).isRestrictedRoad())) {
                                    return road as CRoad;
                                }
                            }
                            cellY = int16(cellY + 1);
                        } while (cellY <= maxY);
                    }
                    cellX = int16(cellX + 1);
                } while (maxX >= cellX);
            }
            negRadius = int16(negRadius - 1);
            radius = int16(radius + 1);
        }
    }

    /**
     * The next step toward the goal: a DIRECTION, STEP_RESULT.AT_GOAL or STEP_RESULT.BLOCKED (world/pathfinding.ts).
     */
    chooseStepDirectionTowardGoal(mover: CMobileObject, packedCell: PackedPos, packedGoal: PackedPos, packedLineStart: PackedPos, packedLineEnd: PackedPos) { return pathfinding.chooseStepDirectionTowardGoal(this, mover, packedCell, packedGoal, packedLineStart, packedLineEnd); }

    /**
     * Searches a detour step around an obstacle from start toward goal: the waypoint, or null (world/pathfinding.ts).
     */
    findDetourWaypoint(actor: CMobileObject, startPos: PackedPos, goalPos: PackedPos, historyOwner: CMovementCommand | 0): PackedPos | null { return pathfinding.findDetourWaypoint(this, actor, startPos, goalPos, historyOwner); }

    /** Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9 (world/vision.ts). */
    computeVisibilityArea(visBuffer: Uint8Array, packedCenter: PackedPos, radius: number) { return vision.computeVisibilityArea(this, visBuffer, packedCenter, radius); }

    // ---- Game time and scheduler ----

    // Original: sub_43c170 at 0x43c170
    /** Returns the current game time value in minutes. */
    getGameTimeValue() {
        return this.gameTime.value;
    }

    // Original: sub_43af10 at 0x43af10
    /** Schedules a timer event with code for target at the given game time. */
    scheduleEvent(target: CGameObject, eventCode: number, time: number) {
        this.scheduler.scheduleEvent(target, eventCode, time);
    }

    // Original: sub_43abd0 at 0x43abd0
    /**
     * Dispatches due scheduler events until the tick time or per-tick event budget runs out.
     *
     * The time budget is in GetTickCount ticks.
     */
    runSchedulerTick(timeBudget: number) {
        let keepGoing = true;
        const lastPhase = this.lastAppliedSyncPhase;
        if (lastPhase !== this.syncPhase) {
            if (lastPhase !== -1) {
                this.scheduler.advanceCursorHour();
            }
            this.lastAppliedSyncPhase = int8(this.syncPhase);
            const pending = this.scheduler.countPendingEventsInHour();
            const numer = (((getAppTicksPerSecond() + pending) | 0) - 1) | 0;
            const ticksPerSec = getAppTicksPerSecond();
            this.eventsPerTickBudget = (numer / ticksPerSec) | 0;
        }
        const pendingAtStart = this.scheduler.countPendingEventsInHour();
        let processed = 0;
        do {
            const deadline = (readTickCount() + timeBudget) | 0;
            let handled = 1;
            G.eventProcessingStart = readTickCount() | 0;
            if ((readTickCount() | 0) < deadline) {
                for (;;) {
                    // The code below assumes the scheduler is not empty (the original has no NULL test).
                    const curEvent = this.scheduler.getCurrentEvent() as CScheduledEvent;
                    const eventTime = curEvent.getEventTime();
                    // gameTime = event time
                    this.gameTime.setValue(eventTime);
                    const eventCode = curEvent.getEventCode();
                    const eventTarget = curEvent.getEventTarget() as CGameObject;   // scheduler targets are game objects
                    // The original passes the 16-bit event code with stale upper bits (the high word of the event
                    // pointer). Every onTimerEvent handler reads only the low word, or nothing, except
                    // CNetPlayerSlot, which compares the full dword.
                    // Divergence: the port passes only the 16-bit code. If a CNetPlayerSlot is ever a timer target,
                    // the original compares the stale upper 16 bits too.
                    const handlerResult = eventTarget.onTimerEvent(eventCode);
                    handled = handlerResult;
                    if (handlerResult !== 0 && this.scheduler.getCurrentEvent() === curEvent) {
                        // delete current event
                        this.scheduler.removeCurrentEvent();
                    }
                    if ((readTickCount() | 0) >= deadline) {
                        break;
                    }
                    if (handled !== 1) {
                        break;
                    }
                }
            }
            G.eventProcessingTime = (G.eventProcessingTime + ((readTickCount() - G.eventProcessingStart) | 0)) | 0;
            const now = readTickCount() | 0;
            if (now > ((G.eventTimingWindowStart + EVENT_TIMING_WINDOW_MS) | 0)) {
                G.eventProcessingTime = 0;
                G.eventTimingWindowStart = readTickCount() | 0;
            }
            if (((this.scheduler.countPendingEventsInHour() | 0) < 1) || handled === 0) {
                keepGoing = false;
            }
            const pendingNow = this.scheduler.countPendingEventsInHour();
            processed = (pendingAtStart - pendingNow) | 0;
            if (processed >= (this.eventsPerTickBudget | 0)) {
                keepGoing = false;
            }
        } while (keepGoing);
    }

    // ---- Commands and lockstep turns ----

    // Original: sub_414da0 at 0x414da0
    /** Returns 1 if this is a network game, where issued commands go to the output channel. */
    isInNetworkGame(): 0 | 1 {
        return this.isNetworkGame;
    }

    // Original: sub_43b297 at 0x43b297
    /**
     * Sends the command to the output channel (network game) or executes it now / schedules it next hour.
     *
     * A scheduled command gets FACTORY_EVENT.EXECUTE.
     */
    issueCommand(command: CFactoryObject) {
        if (this.isNetworkGame !== 0) {
            command.onBeforeIssue();
            (this.commandOutput as CGameOutput_Text).writeCommand(command);
            command.onAfterIssue();
            crtOperatorDelete(command);
            return;
        }
        command.setWorld(this);
        command.onBeforeIssue();
        if (command.executesImmediately()) {
            const eventResult = command.onTimerEvent(FACTORY_EVENT.EXECUTE);
            command.onAfterIssue();
            if (eventResult !== 0) {
                crtOperatorDelete(command);
            }
            return;
        }
        const gameTime = this.getGameTimeValue();
        // next whole hour
        const nextPeriod = roundUpToNextPeriod(gameTime);
        this.scheduleEvent(command, FACTORY_EVENT.EXECUTE, nextPeriod);
        command.onAfterIssue();
    }

    // Original: sub_43b354 at 0x43b354
    /**
     * Reads one command from the input channel and executes or schedules it; 1 if read.
     *
     * Does nothing outside a network game.
     */
    receiveNetworkCommand(): 0 | 1 {
        if (this.isNetworkGame === 0) {
            return 0;
        }
        const cmd = (this.commandInput as CGameInput_Packet).readCommand();
        if (cmd === 0) {
            return 0;
        }
        if (cmd.executesImmediately()) {
            if (cmd.onTimerEvent(FACTORY_EVENT.EXECUTE) !== 0) {
                crtOperatorDelete(cmd);
            }
        } else {
            const gameTime = this.getGameTimeValue();
            const nextPeriod = roundUpToNextPeriod(gameTime);
            this.scheduleEvent(cmd, FACTORY_EVENT.EXECUTE, nextPeriod);
        }
        return 1;
    }

    // Original: sub_404c80 at 0x404c80
    /** Returns the local session id. */
    getLocalSessionId() {
        return this.localSessionId;
    }

    // Original: sub_414ba0 at 0x414ba0
    /**
     * Returns the current lockstep sync phase byte.
     *
     * Divergence: the original returns only the low byte; the upper bytes of its return register are stale.
     */
    getSyncPhase() {
        return this.syncPhase;
    }

    // Original: sub_437260 at 0x437260
    /** Returns the sync phase interval in ms (initially 1000). */
    getSyncIntervalMs() {
        return this.syncIntervalMs;
    }

    // Original: sub_43b3e1 at 0x43b3e1
    /**
     * Single player only (startsOwnTurns): counts an ack of the current phase; when every player has acked and the
     * local turn is done, issues CTurnBeginControl for the next phase.
     *
     * The first argument is never read.
     */
    acknowledgeSyncPhase(unused1: number, phase: number) {
        if (this.startsOwnTurns !== 0 && this.syncPhase === phase) {
            this.phaseAckCount = int16(this.phaseAckCount + 1);
            if (this.phaseAckCount === this.playerCount && this.isLocalTurnDone !== 0) {
                const nextPhase = int8((int8(this.syncPhase) + 1) % 0x80);
                const cmd = new CTurnBeginControl().initTurnBeginControl(nextPhase);
                this.issueCommand(cmd);
            }
        }
        return;
    }

    // Original: sub_43b460 at 0x43b460
    /** If turnIndex differs from the current sync phase, adopts it and resets phaseAckCount and isLocalTurnDone. */
    beginLockstepTurn(turnIndex: number) {
        let phase = this.syncPhase;
        if (phase !== turnIndex) {
            phase = int8(turnIndex);
            this.syncPhase = phase;
            this.phaseAckCount = 0;
            this.isLocalTurnDone = 0;
        }
    }

    // Original: sub_43b490 at 0x43b490
    /**
     * Single player only (startsOwnTurns): sets isLocalTurnDone; if every player has acked, issues CTurnBeginControl
     * with the next phase.
     */
    markLocalTurnDoneAndBroadcastNext() {
        if (this.startsOwnTurns !== 0) {
            this.isLocalTurnDone = 1;
            if (this.phaseAckCount === this.playerCount) {
                const nextPhase = int8((int8(this.syncPhase) + 1) % 0x80);
                const control = new CTurnBeginControl().initTurnBeginControl(nextPhase);
                this.issueCommand(control);
            }
        }
        return;
    }

}

// Original: sub_43c300 at 0x43c300
/**
 * Destroys the world's 16 embedded CObList elements.
 *
 * Called only from the CWorld destructor. Uses the CObList deleting destructor at 0x414c40.
 */
export function destroyWorldObListArray(obLists: CObList<CGameObject | CVictoryCondition>[]) {
    crtVecDtor(obLists, 0x14, 16, (list: CObList<CGameObject | CVictoryCondition>, flags: number) => list.destroyList(flags));
    return;
}

/**
 * Counts the living players (a 16-bit counter).
 *
 * Split from: CWorld.removePlayerAndCheckVictory (sub_43b711).
 */
function countLivingPlayers(players: CObList<CPlayer>) {
    let count = 0;
    let player = players.seek(LIST_OP.FIRST, 0);
    while (player !== 0) {
        if (player.isAlive()) {
            count = uint16(count + 1);
        }
        player = players.seek(LIST_OP.NEXT, 0);
    }
    return count;
}

/**
 * Returns whether a living player is an ENEMY of another (in either direction).
 *
 * Each pass tests the next living candidate against every living player. The inner loop moves the same list cursor, so
 * each pass seeks the candidate again from the start of the list.
 *
 * Split from: CWorld.removePlayerAndCheckVictory (sub_43b711).
 */
function anyLivingEnemies(players: CObList<CPlayer>) {
    let firstIndex = 0;
    for (;;) {
        const [cand, index] = seekLivingPlayerFrom(players, firstIndex);
        if (cand === 0) {
            return false;
        }
        let enemiesFound = false;
        let other = players.seek(LIST_OP.FIRST, 0);
        while (other !== 0) {
            if (other.isAlive() &&
                ((other.getRelation(cand) | 0) === RELATION.ENEMY || (cand.getRelation(other) | 0) === RELATION.ENEMY)) {
                enemiesFound = true;
            }
            other = players.seek(LIST_OP.NEXT, 0);
        }
        if (enemiesFound) {
            return true;
        }
        firstIndex = int16(index + 1);
    }
}

/**
 * Returns the first living player at or after list index firstIndex (or 0), and its index.
 *
 * Split from: CWorld.removePlayerAndCheckVictory (sub_43b711).
 */
function seekLivingPlayerFrom(players: CObList<CPlayer>, firstIndex: number): [CPlayer | 0, number] {
    let index = 0;                      // 16-bit list index
    let cand = players.seek(LIST_OP.FIRST, 0);
    if (cand !== 0 && (firstIndex > 0 || !cand.isAlive())) {
        for (;;) {
            index = int16(index + 1);
            cand = players.seek(LIST_OP.NEXT, 0);
            if (cand === 0 || (index >= firstIndex && cand.isAlive())) {
                break;
            }
        }
    }
    return [cand, index];
}
