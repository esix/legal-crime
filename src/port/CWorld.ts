// The game world: the map cell grid, the object table (object ids up to 60000), the per-category object lists,
// the scheduler, players, game time, episode loading and the end-of-game checks.
// The cell grid is an Array of rows; each row is a Uint16Array of object ids (EMPTY_CELL_ID = empty).
// Cell positions are packed in one dword: low int16 x (column), high int16 y (row), built with pack16.
// notifyCallback is a WorldNotifyCallback fn(notifyContext, value, code), or 0.
// Original: vtable 0x48d2f0, size 0x50c.
//
// How it fits in: CApp creates the world (initWorldC for a single-player episode, initWorld / initWorldB for a
// network game) and deletes it when the session ends. Each WM_TIMER, CApp calls runSchedulerTick, the simulation
// step: it fires events from the scheduler cursor in time order, setting gameTime to each event's time and calling
// target.onTimerEvent(code). It works in passes of at most timeBudget ms each, until the current game hour has no
// pending events, a handler returns 0, or the per-tick quota is reached. The quota (eventsPerTickBudget) is the
// hour's events spread over one second of ticks, recomputed when the sync phase changes, which also advances the
// scheduler one hour (except on the first change, while lastAppliedSyncPhase still holds its initial -1). The
// scheduler is a CScheduler, or a CCoarseScheduler when queryCommError() is non-zero at construction. Creators add
// new map objects and players with registerObject (object table, and cell grid for static objects); objects join
// the category lists (WORLD_LIST) and schedule their own events with scheduleEvent.
// Commands and controls enter through issueCommand: run at once or scheduled for the next game hour, or, in relay
// mode (network games), written to commandOutput; received ones come back through receiveRelayedCommand, called by
// timerObject (CTurnSyncTimer), which also runs the victory checks.
// The world reports to CApp through notifyCallback (NOTIFY.WORLD_LOADED: map, episode and local player all ready); it
// clears the callback when the episode ends or the game is decided.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, highInt16, highUint16, idiv32, int16, int8, irem32, pack16, setHi16, setLo16, ugt, uint16 } from "../runtime/mem.ts";
import { abs, add, fcomSW, fromDouble, fromInt32, sqrt, toDouble, toFloat32, x87Eq, x87Gt, x87Le, x87Lt } from "../runtime/x87.ts";
import { isNetPlayerStatusNegative, postGameMessage, queryCommError } from "./app.ts";
import { CAddEpisodePlayerControl, CAddPlayerControl, CAssignPlayerNumberControl, CBusinessCountCondition, CBusinessesInAreaCondition, CCadillac, CCaptureInDistrictCondition, CCharacter, CCoarseScheduler, CDemoTimeoutCommand, CEmptyLot, CGameInput_Packet, CGameOutput_Text, CJoinConfirmedControl, CLastPlayerStandingCondition, CLocalPlayerDeadCondition, CMapSetupControl, CMarketShareCondition, CNetIncomeCondition, CNoOpControl, CReachLocationCondition, CRecruitUnitTypeCondition, CScheduler, CTurnBeginControl, CTurnSyncTimer, CUnitTypeBelowCountCondition, CUnitTypeEliminatedCondition, FACTORY_EVENT, TURN_SYNC_EVENT, setClass } from "./classes.ts";
import { crtChkstk, crtExit, crtOperatorDelete, crtSleep, crtVecCtor, crtVecDtor, format, memmove, pow, rand } from "./crt.ts";
import { readEpisodeSection } from "./episode.ts";
import { EPISODE_FILE_NAMES } from "./gameData.ts";
import { TextFile } from "./gameFiles.ts";
import { addGameTime, getAppTicksPerSecond, getBaseTimeInterval, readTickCount, roundUpToNextPeriod } from "./gameTime.ts";
import { FACTORY_ID, KIND, LIST_INSERT, LIST_OP, MESSAGE_KIND, NOTIFY, PLACEMENT_KIND, RELATION, STRUCTURE_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { isUnsignedLess, pointToLineDistance, stepCellInDirection } from "./math.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { spreadVisibility } from "./visibility.ts";
// </imports>
import type { CApp, CBusinessBuilding, CCityBlock, CFactoryObject, CGameObject, CHotelHQ, CLocalPlayer, CMapObject, CMobileObject, CMovementCommand, CObList, CPlayer, CPoliceStation, CPtr, CRoad, CScheduledEvent, CStaticObject, CVictoryCondition, GameCommunication } from "./classes.ts";
import type { ElemPtr } from "../runtime/mem.ts";

/**
 * The world's notification callback fn(context, value, code): code is a NOTIFY code, value the object it concerns (or
 * 0). Its result is returned by invokeNotifyCallback; no caller uses it.
 */
export type WorldNotifyCallback = (context: CApp, value: CGameObject | 0, code: number) => number | void;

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

// Random name tables of pickUniqueRandomName (char* tables at 0x48c590, 0x48c95c,
// 0x48c9f0, 0x48cb68, 0x48cc84, 0x48c8ec), by name kind 1..6. Only kinds 1, 2 and 6 are ever requested (NAME_KIND);
// the tables of kinds 3..5 are unused.
const NAME_TABLES = {
    // kind 1: gangsters ("Джон Гамбино", "Боб Джиновечи", ...)
    gangsters: [
        "Джон Гамбино", "Боб Джиновечи", "Фил Бонанто", "Тим Лукессо", "Фрэнк Коломбо", "Ник Травиченте", "Слим Ланордо", "Гарри Пирелла", "Рой Меллино", "Мэк Риманоа", "Лимпи Полацци", "Док Скелизо",
        "Багз Локаволла", "Моуз Тренолано", "Бао Энтонорио", "Лонджи Ломио", "Чак ЛаСкольза", "Дион Коломизо", "Тони Террио", "Майк Чепино", "Витторио Натта", "Нейл Рикко", "Джулиус Акердо", "Пол Гончано",
        "Витто Баттельо", "Грэг Мэттовече", "Анджело Карро", "Чарльз Гьюппе", "Сэмми Фезьоли", "Бобби Гроното", "Вилли Ренторио", "Тед Мальоцци", "Джонни Колонна", "Джо Ваковетта", "Ральф Бруно", "Джон Бонна",
        "Боб Персеццо", "Фил Рейнато", "Тим Пенцалла", "Фрэнк Гальязо", "Ник Лакоцца", "Слим Трабуцци", "Гарри Гордаро", "Рой Амосси", "Вито Корлеонэ", "Шон Лиз", "Майк Галанца", "Серж Рестолла",
        "Али Амораменте", "Моуз Маттерио", "Бао Лучьянца", "Джим Костенца", "Чак Дженосоно", "Дион Боноцца", "Тони Салермо", "Брэд Лиманти", "Витторио Минто", "Нейл Скаркозэ", "Джулиус Оттимо", "Пол Анастоцци",
        "Вито Гантони", "Чарли Джонка", "Анджело Гентуа", "Чарли Деллано", "Сэмми Джерони", "Бобби Матто", "Билли Гамбини", "Тед Вито", "Джонни Бонанто", "Джордж Лукезэ", "Ральф Коламбо", "Джон Травенте",
        "Боб Ланордо", "Фил Пирелья", "Тим Меллино", "Фрэнк Риманоа", "Ник Полацци", "Пол Скелизо", "Джо Лочаволла", "Лока Бочарони", "Луис Энтонорио", "Альберт Мио", "Джек ЛаСкольца", "Рон Сальваторе",
        "Сальваторе Рио", "Майер Чепино", "Лаки Натта", "Джузеппе Рико", "Фелице Керда", "Майк Гончано", "Джим Баттельо", "Джозеф Альтари", "Тони Карони", "Джон Гай", "Альфред Фецци", "Игнацио Крио",
        "Джон Ромеро", "Датч Мальоци", "Майлз Колоццио", "Ниг Ваковетта", "Эдди Бренчано", "Джэк Готти", "Д.Макклауд", "Ральф Рейнато", "Джон Пенцалла", "Джек Гальяццо", "Джим Лекоцца", "Майк Трабунци",
        "Тим Кордарро", "Фрэнк Амосси", "Билл Марантани", "Билл Бонанди", "Дюк Лянге", "Гарри Ступофф", "Серж Маццино", "Джо Маттерио", "Аль Лучьянцо", "Аль Костенцо", "Аль Дженосоно", "Витто Нуццо",
        "Слим Салерма", "Ник Джиманти", "Винченцо Митто", "Бэн Скаркозио", "Витто Ментимо", "Майк Анастоцци", "Тим Джантони", "Сантос Костено", "Игнацио Дженто", "Винни Деллано", "Анджело Джеджи", "Игнацио Матто",
        "Ник Джембино", "Бобби Престо", "Скар Лукаверче", "Джонни Ларсен", "Витто Колумбо", "Том Травиченте", "Аль Ланорда", "Пол Пирелла", "Аль Меллино", "Винцент Римано", "Джо Полацци", "Дион О'Хара",
        "Тревис Лаволле", "Док Тренолано", "Док Энтонорио", "Джеки О'Брайен", "Тед Кеннеди", "Рой Чепино", "Рой Террио", "Док Чепино", "Док Натто", "Кармин Рикко", "Багз Аккерда", "Рик Валентино",
        "Тони Армани", "Эд Армани", "Эдди Кариоли", "Мэтт Колиземо", "Винченцо Рио", "Ник Кристо", "Нейл Мальоцци", "Люк Мальоцци", "Тим Дигонцо", "Мак Ваковетто", "Ник Бургуччо", "Джек Дисперцио",
        "Бобби Перзеццо", "Боб Цальяно", "Бэн Пенцалло", "Слим Гальяццо", "Рой Лекоцца", "Фрэнк Трабуцци", "Джек Кордаро", "Дюк Амосси", "Джек Марантани", "Тони Бонаддио", "Тони Галанцио", "Брэд Рестолла",
        "Брэдфорт Мацио", "Гарри Маттерио", "Гарри Лучьянцо", "Гарри Костенца", "Пит Диносоно", "Питер Джантоци", "Пит Воченте", "Фил Джимантико", "Дэн Мелизо", "Фил Витторио", "Майк Ментимо", "Джон Анастоцо",
        "Фред Джантони", "Фредди Костели", "Бенджамин Грей", "Тим Делланьи", "Нейл Грандо", "Тори Дженко"
    ],
    // kind 2: businesses ("Лавка Джека", "Клуб Драго", ...)
    businesses: ["Лавка Джека", "Клуб Драго", "Неудачника", "Тихая заводь", "Двадцать два", "Четыре двойки", "Салон 21", "У Люси"],
    // kind 3, never requested ("Ваш выбор", "Подкова", ...)
    unusedKind3: ["Ваш выбор", "Подкова", "Счастливчик", "Две шестерки", "Удача", "Птица-тройка", "Достоевский", "Тихий приют", "Колесо фортуны", "Золотая мечта"],
    // kind 4, never requested ("Две комнаты", "Эксклюзив", ...)
    unusedKind4: [
        "Две комнаты", "Эксклюзив", "Восемнадцать", "Волшебник Го", "Три друга", "Сундучок", "Дева Мария", "Ника", "Семь гномов", "1001 ночь", "Sex machine", "Satisfaction guaranteed",
        "Playmate", "Sadist's", "Masquerade", "As you like it", "Foxy Lady", "Leather Goddess", "Whip-o-matic", "One night stand", "Grooming grove", "Little Bankok", "Cockpit", "Dickinson",
        "Harness heaven", "Hard Core", "Hardware", "Whoopie Boobs"
    ],
    // kind 5, never requested ("Карусель", "Джеймс Бонд", ...)
    unusedKind5: [
        "Карусель", "Джеймс Бонд", "Монако", "Континентал", "Беверли Хиллз", "Блэк Джэк", "Клондайк", "Мост на небо", "Седьмое чудо", "Эльдорадо", "Лихорадка", "Каскада",
        "Вегас Прайм", "Чикаго", "Манхэттен", "Двадцать одно"
    ],
    // kind 6: bosses ("Витто Грандо", "Дон Лучано", ...)
    bosses: ["Витто Грандо", "Дон Лучано", "Антонио Рьяцци", "Витторио Драго", "Дон Престо"],
};
/** The name kinds that pickUniqueRandomName is asked for. */
export const NAME_KIND = {
    /** A gangster's name (CCharacter). */
    GANGSTER: 1,
    /** A business name (CBusinessBuilding). */
    BUSINESS: 2,
    /** A boss's name, for an AI player (CAddPlayerControl). */
    BOSS: 6,
} as const;
// Jump table of pickUniqueRandomName's switch (code addresses of the case blocks), indexed by name kind - 1 (0..5).
const NAME_KIND_JUMP_TABLE = [0x43b027, 0x43b064, 0x43b0a1, 0x43b0de, 0x43b117, 0x43b14c];
// Message position "none".
const NO_MESSAGE_POS = -1;
// Initial HQ position of the local player before the scan (0).
const NO_HQ_POS = 0;
// categoryFactorTable[0] (float32 100).
const CATEGORY0_FACTOR = 100;
// Object id of an empty map cell (no static object): one past the last id, so getObjectById returns 0 for it.
const EMPTY_CELL_ID = 0xea60;
// Size of the object table: object ids are 0..MAX_OBJECTS - 1.
const MAX_OBJECTS = 0xea60;
// Game hours from time 0 after which a demo player's time runs out (CDemoTimeoutCommand).
const DEMO_TIME_LIMIT_HOURS = 0x384;
// Length of the window over which runSchedulerTick sums the event processing time (G.eventProcessingTime), in
// GetTickCount milliseconds.
const EVENT_TIMING_WINDOW_MS = 0x44c;
// The victory condition types of the episode file's VCOND lines (parseEpisodeFile).
const VCOND_TYPE = {
    NET_INCOME: 1,                  // CNetIncomeCondition
    BUSINESS_COUNT: 2,              // CBusinessCountCondition
    UNIT_TYPE_ELIMINATED: 3,        // CUnitTypeEliminatedCondition
    RECRUIT_UNIT_TYPE: 4,           // CRecruitUnitTypeCondition
    MARKET_SHARE: 5,                // CMarketShareCondition
    CAPTURE_IN_DISTRICT: 6,         // CCaptureInDistrictCondition
    REACH_LOCATION: 7,              // CReachLocationCondition
    BUSINESSES_IN_AREA: 8,          // CBusinessesInAreaCondition
    UNIT_TYPE_BELOW_COUNT: 9,       // CUnitTypeBelowCountCondition
} as const;

// vtable 0x48d2f0
export class CWorld {
    // Fields in layout order (runtime/layouts.ts "CWorld").
    declare mapWidth: number;
    declare mapHeight: number;
    declare halfMapWidth: number;
    declare halfMapHeight: number;
    declare cellGridRows: (Uint16Array | 0)[] | 0;  // per map row: the object id in each cell
    declare objectTable: (CGameObject | 0)[] | 0;   // by object id
    declare objectCount: number;
    declare categoryLists: CObList<CGameObject | CVictoryCondition>[];   // by WORLD_LIST index, see WorldListItems
    // scheduler, timerObject: set by every constructor (initWorld*), never cleared
    declare scheduler: CScheduler;
    declare unused15e: number;          // never read or written (only zeroed by the layout)
    declare localPlayer: CLocalPlayer | 0;
    declare gameTime: CPtr;
    declare syncIntervalMs: number;
    declare gameRunning: number;
    declare timerObject: CTurnSyncTimer;
    declare notifyCallback: WorldNotifyCallback | 0;
    declare notifyContext: CApp | 0;
    declare isHost: number;
    declare isRelayMode: number;
    declare localPlayerNumber: number;
    declare playerCount: number;
    declare phaseAckCount: number;
    declare isLocalTurnDone: number;
    declare localSessionId: number;
    declare isEpisodeLoaded: number;
    declare isLocalPlayerJoined: number;
    declare isMapLoaded: number;
    declare syncPhase: number;
    declare startPositions: Uint32Array;
    declare startPositionCount: number;
    declare isRandomStart: number;
    // commandOutput, commandInput: set by initWorld and initWorldB (the only classes they create); initWorldC
    // leaves them 0
    declare commandOutput: CGameOutput_Text | 0;
    declare commandInput: CGameInput_Packet | 0;
    declare categoryFactorTable: Float32Array;
    declare isAlliedVictory: number;
    declare initError: number;
    declare categoryLevels: Int16Array;
    declare startingMoney: number;
    declare lastAppliedSyncPhase: number;
    declare eventsPerTickBudget: number;
    declare episodeIndex: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43ab22 at 0x43ab22
    // The id is read as an unsigned 16-bit value.
    /**
     * Return world object for id from the object table, or 0 if out of range. The table holds objects of every
     * class; callers cast to the class they know the id refers to (the original casts too). A cell grid id other
     * than EMPTY_CELL_ID names a CStaticObject (a removed object's cells are overwritten before they are read).
     */
    getObjectById(id: number): CGameObject | 0 {
        if (uint16(this.objectCount) > uint16(id)) {
            return (this.objectTable as (CGameObject | 0)[])[uint16(id)];
        }
        return 0;
    }

    // Original: sub_43c2b1 at 0x43c2b1
    // The second argument is never read. The episode file names are EPISODE_FILE_NAMES.
    /** Store episode index and load its episode\epN.epi file */
    loadEpisode(episode: number, unused: string | 0) {
        this.isRandomStart = 0;
        const epIndex = int16(episode);
        this.episodeIndex = epIndex;
        return this.parseEpisodeFile(EPISODE_FILE_NAMES[epIndex]);
    }

    // Original: sub_404b50 at 0x404b50
    /** Stores the allied-victory flag checked by the end-of-game test */
    setAlliedVictoryMode(enabled: number) {
        this.isAlliedVictory = enabled | 0;
        return enabled;
    }

    // Original: sub_404b70 at 0x404b70
    /** Stores the starting money amount given to newly created players */
    setStartingMoney(amount: number) {
        this.startingMoney = amount | 0;
        return amount;
    }

    // Original: sub_404c00 at 0x404c00
    // The original returns only 16 bits; the upper half of the return register is stale.
    /** Returns the local player's number */
    getLocalPlayerNumber() {
        return this.localPlayerNumber;
    }

    // Original: sub_404c20 at 0x404c20
    /** Returns the starting money amount */
    getStartingMoney() {
        return this.startingMoney;
    }

    // Original: sub_404c40 at 0x404c40
    /** Stores the local player object */
    setLocalPlayer(player: CLocalPlayer) {
        this.localPlayer = player;
        return player;
    }

    // Original: sub_414ba0 at 0x414ba0
    // The original returns only the low byte; the upper bytes of the return register are stale.
    /** Returns the current lockstep sync phase byte */
    getSyncPhase() {
        return this.syncPhase;
    }

    // Original: sub_414cd0 at 0x414cd0
    /** Returns the map width in cells */
    getMapWidth() {
        return this.mapWidth;              // 16 bits only in the original; the upper half is stale
    }

    // Original: sub_414cf0 at 0x414cf0
    /** Returns the map height in cells */
    getMapHeight() {
        return this.mapHeight;              // 16 bits only in the original; the upper half is stale
    }

    // Original: sub_414da0 at 0x414da0
    /** Returns the flag that makes issued commands go to the output channel */
    isCommandRelayEnabled() {
        return this.isRelayMode;
    }

    // Original: sub_414de0 at 0x414de0
    /** Returns the per-category float factor [index]. */
    getCategoryFactor(index: number): number {
        const st0 = fromDouble(this.categoryFactorTable[int16(index)]);
        return toFloat32(st0);
    }

    // Original: sub_414ed0 at 0x414ed0
    // Every caller sign-extends the 16-bit result.
    /** Returns the int16 half map width (W/2). */
    getHalfMapWidth() {
        // UNVERIFIED: the original writes only the low 16 bits of the return register; the upper half holds
        // pointer bits. All callers use only the low 16 bits.
        return this.halfMapWidth;
    }

    // Original: sub_427be3 at 0x427be3
    /** Returns 1 if the cell is in bounds and its grid object lets mover enter, else 0. */
    canObjectEnterCell(mover: CMobileObject, packedCell: number) {
        if (this.isCellInMapBounds(packedCell) !== 0) {
            const objectId = this.getCellObjectId(packedCell);
            const cellObj = this.getObjectById(objectId) as CStaticObject;
            if (cellObj.canBeEnteredBy(mover) !== 0) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_427c58 at 0x427c58
    /** Returns whether mover can enter the cell one step from its position in direction. */
    canObjectStepInDirection(mover: CMobileObject, direction: number) {
        const pos = mover.getPosition();
        const nextCell = stepCellInDirection(pos, direction);
        return this.canObjectEnterCell(mover, nextCell);
    }

    // Original: sub_427cc0 at 0x427cc0
    /** Classifies a path cell: 0 blocked, 1..5 occupancy classes, 6 when the cell is the goal. */
    classifyPathCellForMover(mover: CMobileObject, packedCell: number, packedGoal: number) {
        if (this.isCellInMapBounds(packedCell) === 0) {
            return 0;
        }
        const objectId = this.getCellObjectId(packedCell);
        const cellObj = this.getObjectById(objectId) as CStaticObject;
        if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
            return 6;
        }
        if (this.canObjectEnterCell(mover, packedCell) === 0) {
            return 0;
        }
        const occupantCount = uint16(cellObj.countLiveOccupants());
        if (occupantCount === 0) {
            if (cellObj.getKind() === KIND.ROAD) {
                return 5;
            }
            return 4;
        }
        if (occupantCount !== 1) {
            return 1;
        }
        const occupant = cellObj.getFirstOccupant();
        const command = occupant.getCurrentCommand();
        if (!command) {
            return 2;
        }
        if ((command.getFactoryId() & 0xff) === FACTORY_ID.UNIT_ORDER) {
            const nextPeriod = roundUpToNextPeriod(this.getGameTimeValue());
            const interval = getBaseTimeInterval() >>> 0;
            const deadline = addGameTime(command.getTimestamp(), interval) >>> 0;
            if (isUnsignedLess(deadline, nextPeriod) !== 0) {
                return 4;
            }
        }
        return 3;
    }

    // Original: sub_427df6 at 0x427df6
    // Returns the first perpendicular direction whose step is passable and whose further step in the original
    // direction is valid, else 5.
    /** Tries both perpendicular directions (random order) to get around; returns one, or 5 if none. */
    findSidestepDirection(mover: CMobileObject, packedCell: number, packedGoal: number, direction: number) {
        const dir = int16(direction);
        let turn = randomBelow(2);
        turn = (turn + turn) | 0;
        turn = (turn + 1) | 0;
        const sideDir = ((dir + int16(turn)) % 4) | 0;     // signed remainder; | 0 avoids -0
        const sideCell = stepCellInDirection(packedCell, sideDir);
        const sideClass = this.classifyPathCellForMover(mover, sideCell, packedGoal);
        if (int16(sideClass) > 3) {
            const sideCell2 = stepCellInDirection(packedCell, sideDir);
            const sideNext = stepCellInDirection(sideCell2, dir);
            if (this.canObjectEnterCell(mover, sideNext) !== 0) {
                return sideDir;
            }
        }
        const altDir = (((dir + int16(turn)) + 2) % 4) | 0; // signed remainder; | 0 avoids -0
        const altCell = stepCellInDirection(packedCell, altDir);
        const altClass = this.classifyPathCellForMover(mover, altCell, packedGoal);
        if (int16(altClass) > 3) {
            const altCell2 = stepCellInDirection(packedCell, altDir);
            const altNext = stepCellInDirection(altCell2, dir);
            if (this.canObjectEnterCell(mover, altNext) !== 0) {
                return altDir;
            }
        }
        return 5;
    }

    // Original: sub_427ef5 at 0x427ef5
    // Some paths of the original return only a 16-bit value with stale upper bits; they are returned as the
    // 16-bit value here.
    /** Picks next step direction 0..3 toward goal (4 at goal/blocked, 5 no move), tie-broken by route line. */
    chooseStepDirectionTowardGoal(mover: CMobileObject, packedCell: number, packedGoal: number, packedLineStart: number, packedLineEnd: number) {
        let dirCount = 0;                                          // 16-bit counter
        const w = new Int16Array(4);
        if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
            return 4;
        }
        w[0] = 5;
        w[1] = 5;
        if (int16(packedCell) < int16(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 2;
        }
        if (int16(packedCell) > int16(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 0;
        }
        if (highInt16(packedCell) < highInt16(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 1;
        }
        if (highInt16(packedCell) > highInt16(packedGoal)) {
            const i = dirCount; dirCount = (dirCount + 1) & 0xffff; w[int16(i)] = 3;
        }
        w[2] = 0;
        w[3] = 0;
        let j = 0;
        if (int16(dirCount) > 0) {
            do {
                // stepCellInDirection reads only the low word (the direction w[slot])
                const slot = int16(j);
                const nextCell = stepCellInDirection(packedCell, pack16(w[slot], w[slot + 1]));
                const cellClass = this.classifyPathCellForMover(mover, nextCell, packedGoal);
                w[2 + slot] = cellClass;
                j = (j + 1) & 0xffff;
            } while (int16(j) < int16(dirCount));
        }
        if (w[2] < w[3]) {
            const savedClass = w[2];
            const savedDir = w[0];
            w[2] = w[3];
            w[0] = w[1];
            w[3] = savedClass;
            w[1] = savedDir;
        }
        if (w[2] === 6) {
            if (this.canObjectStepInDirection(mover, pack16(w[0], w[1])) !== 0) {
                return w[0];
            }
            return 4;
        }
        if (w[2] === 0) {
            return 5;
        }
        if (w[2] !== w[3]) {
            if (w[3] === 0 && w[2] < 4) {
                const phaseMod = int8(this.getSyncPhase()) % 3;
                if (phaseMod !== 0) {
                    const sidestep = this.findSidestepDirection(mover, packedCell, packedGoal, pack16(w[0], w[1]));
                    if (int16(sidestep) !== 5) {
                        return sidestep;
                    }
                }
            }
            return w[0];
        }
        const pos = mover.getPosition();
        const cellA = stepCellInDirection(pos, pack16(w[0], w[1]));
        const cellB = stepCellInDirection(pos, pack16(w[1], w[2]));
        const distA = toFloat32(pointToLineDistance(packedLineStart, packedLineEnd, cellA));
        const distBUnrounded = pointToLineDistance(packedLineStart, packedLineEnd, cellB);
        const distB = toFloat32(distBUnrounded);
        // compares the rounded first distance with the unrounded second result
        if (x87Eq(fromDouble(distA), distBUnrounded)) {
            const pick = randomBelow(2);                 // 0 or 1
            return w[int16(pick)];
        }
        if (x87Lt(fromDouble(distA), fromDouble(distB))) {
            return w[0];
        }
        return w[1];
    }

    // Original: sub_428244 at 0x428244
    // historyOwner is the CMovementCommand whose position history is checked, or 0.
    // Up to four probes walk out from startPos, one per direction (0..3, as stepCellInDirection) that has a
    // neighbouring direction leading toward the goal. Each round, every probe that has not stopped steps one cell;
    // from an enterable cell it tries a sidestep in each neighbouring direction that leads toward the goal, and the
    // first enterable sidestep cell the mover has not visited is the waypoint. A probe stops on a blocked cell, or
    // when a sidestep it found was already visited. There are as many rounds as the map is wide.
    // (The original keeps the three arrays in one stack area, stores the waypoint through a pointer and returns 1,
    // or 0 when there is none.)
    /** Searches a detour step around an obstacle from start toward goal: the waypoint, or null. */
    findDetourWaypoint(actor: CMobileObject, startPos: number, goalPos: number, historyOwner: CMovementCommand | 0): number | null {
        const towardGoal = [0, 0, 0, 0];                      // per direction: it leads toward the goal
        const stopped = [0, 0, 0, 0];                         // per probe
        const probe = new Int32Array(4).fill(startPos | 0);   // per probe: its packed cell
        if (highInt16(startPos) < highInt16(goalPos)) {
            towardGoal[1] = 1;
        }
        if (highInt16(startPos) > highInt16(goalPos)) {
            towardGoal[3] = 1;
        }
        if (int16(startPos) < int16(goalPos)) {
            towardGoal[2] = 1;
        }
        if (int16(startPos) > int16(goalPos)) {
            towardGoal[0] = 1;
        }
        const notVisited = (cell: number) => historyOwner === 0 || (historyOwner.countPositionInHistory(cell) & 0xffff) === 0;
        for (let radius = 0; radius < int16(this.getMapWidth()); radius++) {
            for (let dir = 0; dir < 4; dir++) {
                if (stopped[dir] !== 0) {
                    continue;
                }
                const sideA = (dir + 1) % 4;
                const sideB = (dir + 3) % 4;
                if (towardGoal[sideA] === 0 && towardGoal[sideB] === 0) {
                    continue;
                }
                const next = stepCellInDirection(probe[dir], dir);
                probe[dir] = next;
                if (this.canObjectEnterCell(actor, next) === 0) {
                    stopped[dir] = 1;
                    continue;
                }
                if (towardGoal[sideA] !== 0) {
                    const cell = stepCellInDirection(probe[dir], sideA);
                    if (this.canObjectEnterCell(actor, cell) !== 0) {
                        if (notVisited(cell)) {
                            return cell;
                        }
                        stopped[dir] = 1;
                    }
                }
                if (towardGoal[sideB] === 0) {
                    continue;
                }
                const cell = stepCellInDirection(probe[dir], sideB);
                if (this.canObjectEnterCell(actor, cell) === 0) {
                    continue;
                }
                if (notVisited(cell)) {
                    return cell;
                }
                stopped[dir] = 1;
            }
        }
        return null;
    }

    // Original: sub_437260 at 0x437260
    /** Returns the sync phase interval in ms (initially 1000) */
    getSyncIntervalMs() {
        return this.syncIntervalMs;
    }

    // Original: sub_438540 at 0x438540
    /** Returns the embedded array of 5 per-category float factors */
    getCategoryFactors() {
        return this.categoryFactorTable;
    }

    // Original: sub_43a7c0 at 0x43a7c0
    // Non-deleting destructor.
    /** Destructor: frees all objects, object table, map grid, scheduler and category lists */
    destroy() {
        setClass(this, CWorld);
        let i = 0;
        if (uint16(this.objectCount) !== 0) {
            do {
                // raw operator delete, no virtual destructor call
                crtOperatorDelete((this.objectTable as (CGameObject | 0)[])[uint16(i)]);
                i = int16(i + 1);
            } while (uint16(this.objectCount) > uint16(i));
        }
        this.objectCount = 0;
        const table = this.objectTable;
        if (table) {
            crtOperatorDelete(table);
        }
        if (this.cellGridRows !== 0) {
            i = 0;
            if (int16(this.mapHeight) > 0) {
                do {
                    // free one grid row
                    crtOperatorDelete(this.cellGridRows[uint16(i)]);
                    i = int16(i + 1);
                } while (uint16(i) < int16(this.mapHeight));
            }
            crtOperatorDelete(this.cellGridRows);
        }
        // plain delete, no virtual destructor call
        crtOperatorDelete(this.scheduler);
        // destroys the 16 embedded CObLists
        return destroyWorldObListArray(this.categoryLists);
    }

    // Original: sub_43a873 at 0x43a873
    /** Allocates the width x height map grid and fills every cell with the empty id */
    initMapGrid(width: number, height: number): number {
        const h = int16(height);
        const w = int16(width);
        this.mapWidth = w;
        this.mapHeight = h;
        this.halfMapWidth = (w - (w >> 31)) >> 1;
        this.halfMapHeight = (h - (h >> 31)) >> 1;
        // UNVERIFIED: a negative height (operator new of a huge unsigned size) is not modelled; new Array throws.
        this.cellGridRows = new Array(h).fill(0);
        let rowIdx = 0;
        if (h > rowIdx) {
            const rowBytes = int16(width) + int16(width);
            do {
                // UNVERIFIED: a negative width (operator new of a huge unsigned size) is not modelled; Uint16Array throws.
                this.cellGridRows[rowIdx] = new Uint16Array(rowBytes >> 1);
                rowIdx = int16(rowIdx + 1);
            } while (rowIdx < h);
        }
        let result = 0;
        let cellX = 0;
        if (int16(this.mapWidth) > 0) {
            do {
                let cellY = 0;
                if (int16(this.mapHeight) > 0) {
                    do {
                        result = this.setCellObjectId(pack16(cellX, cellY), EMPTY_CELL_ID);
                        cellY = int16(cellY + 1);
                    } while (int16(this.mapHeight) > cellY);
                }
                cellX = int16(cellX + 1);
            } while (int16(this.mapWidth) > cellX);
        }
        // no caller uses the result
        return result;
    }

    // Original: sub_43a946 at 0x43a946
    /** Activates the timer object and seeks the scheduler to its first event */
    startWorldTimers() {
        this.timerObject.onAddedToWorld();
        return this.scheduler.seekFirstEvent();
    }

    // Original: sub_43a965 at 0x43a965
    /** Writes an object id into the map cell at packed (x,y) */
    setCellObjectId(packedPos: number, objectId: number) {
        const id = uint16(objectId);
        const x = int16(packedPos);
        const y = highInt16(packedPos);
        (this.cellGridRows as Uint16Array[])[y][x] = id;
        return id;
    }

    // Original: sub_43a990 at 0x43a990
    // Objects of PLACEMENT_KIND.STATIC have their id stamped over their map footprint.
    /** Assigns the next object id, stores it in the table, stamps static footprints; returns id */
    registerObject(object: CGameObject) {
        if (!(uint16(this.objectCount) < MAX_OBJECTS)) {
            appendErrorLog("Maximum number of objects exceeded.", 0x525);
            crtExit(1);
        }
        object.setObjectId(this.objectCount);
        let newId = this.objectCount;
        this.objectCount = uint16(this.objectCount + 1);
        newId = newId & 0xffff;
        (this.objectTable as (CGameObject | 0)[])[newId] = object;
        object.onAddedToWorld();
        if (uint16(object.getPlacementKind()) === PLACEMENT_KIND.STATIC) {
            const placed = object as CStaticObject;     // PLACEMENT_KIND.STATIC: a static object
            let block: CCityBlock | 0 = 0;
            const footSize = int16(placed.getFootprintSize());
            const pos = placed.getPosition();
            let cellX = int16(pos);
            const originY = highInt16(pos);
            const originX = cellX;
            const minX = originX - footSize;
            if (minX < originX) {
                const hasRows = ((originY - footSize) < originY) ? 1 : 0;
                do {
                    let cellY = originY;
                    if (hasRows !== 0) {
                        const minY = originY - footSize;
                        do {
                            const cellId = this.getCellObjectId(pack16(cellX, cellY));
                            if (uint16(cellId) !== EMPTY_CELL_ID) {
                                const occupant = this.getObjectById(cellId) as CStaticObject;
                                block = occupant.getParentBlock();
                                if (block) {
                                    block.removeOccupant(occupant);
                                }
                            }
                            this.setCellObjectId(pack16(cellX, cellY), uint16(this.objectCount - 1));
                            cellY = int16(cellY - 1);
                        } while (cellY > minY);
                    }
                    cellX = int16(cellX - 1);
                } while (cellX > minX);
            }
            placed.setParentBlock(block);
            if (block) {
                block.addOccupant(placed);
            }
        }
        return uint16(this.objectCount - 1);
    }

    // Original: sub_43ab00 at 0x43ab00
    /** Returns the object id stored in the map cell at packed (x,y) */
    getCellObjectId(packedPos: number) {
        const cellX = int16(packedPos);
        const cellY = highInt16(packedPos);
        return (this.cellGridRows as Uint16Array[])[cellY][cellX];
    }

    // Original: sub_43ab50 at 0x43ab50
    /** Clears the object's table slot, detaches it from its host and removes its events */
    unregisterObject(object: CGameObject) {
        if (uint16(object.getObjectId()) !== 0) {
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
                mobile.getHostObject();
                // the first getHostObject result is discarded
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
        return this.scheduler.removeEventsFor(object);
    }

    // Original: sub_43abd0 at 0x43abd0
    // The time budget is in GetTickCount ticks.
    /** Dispatches due scheduler events until the tick time or per-tick event budget runs out */
    runSchedulerTick(timeBudget: number) {
        let keepGoing = 1;
        const lastPhase = this.lastAppliedSyncPhase;
        if ((lastPhase & 0xff) !== (this.syncPhase & 0xff)) {
            if ((lastPhase & 0xff) !== 0xff) {
                this.scheduler.advanceCursorHour();
            }
            this.lastAppliedSyncPhase = int8(this.syncPhase);
            const pending = this.scheduler.countPendingEventsInHour();
            const numer = (((getAppTicksPerSecond() + pending) | 0) - 1) | 0;
            const ticksPerSec = getAppTicksPerSecond();
            this.eventsPerTickBudget = idiv32(numer, ticksPerSec, 0x43ac2a);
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
                    // UNVERIFIED: if a CNetPlayerSlot is ever a timer target, the original compares the stale
                    // upper 16 bits too.
                    const handlerResult = eventTarget.onTimerEvent(eventCode);
                    handled = handlerResult;
                    if (handlerResult !== 0) {
                        if (this.scheduler.getCurrentEvent() === curEvent) {
                            // delete current event
                            this.scheduler.removeCurrentEvent();
                        }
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
                keepGoing = 0;
            }
            const pendingNow = this.scheduler.countPendingEventsInHour();
            processed = (pendingAtStart - pendingNow) | 0;
            if (!(processed < (this.eventsPerTickBudget | 0))) {
                keepGoing = 0;
            }
        } while (keepGoing !== 0);
        return processed;
    }

    // Original: sub_43ae61 at 0x43ae61
    /** Appends the object to per-category object list listIndex */
    addToCategoryList(object: CGameObject | CVictoryCondition, listIndex: number) {
        const list = this.categoryLists[listIndex];
        // CObList insert, mode 8 = append
        return list.insert(LIST_INSERT.BACK, object);
    }

    // Original: sub_43ae84 at 0x43ae84
    /** Finds and removes the object from per-category object list listIndex */
    removeFromCategoryList(object: CGameObject, listIndex: number) {
        const list = this.categoryLists[listIndex];
        let cur = list.seek(LIST_OP.FIRST, 0);
        if (cur !== object && cur !== 0) {
            do {
                cur = list.seek(LIST_OP.NEXT, 0);  // same CObList
            } while (cur !== object && cur !== 0);
        }
        if (cur !== 0) {
            const listRef = this.categoryLists[listIndex];
            return listRef.removeCurrent();
        }
        return cur;
    }

    // Original: sub_43aef0 at 0x43aef0
    /**
     * Returns the per-category object list (a CObList) at listIndex. With a WORLD_LIST constant the list is typed by
     * WorldListItems; with a computed index it is untyped.
     */
    getCategoryList<K extends keyof WorldListItems>(listIndex: K): CObList<WorldListItems[K]>;
    getCategoryList(listIndex: number): CObList;
    getCategoryList(listIndex: number): CObList {
        return this.categoryLists[listIndex];
    }

    // Original: sub_43af10 at 0x43af10
    /** Schedules a timer event with code for target at the given game time */
    scheduleEvent(target: CGameObject, eventCode: number, time: number) {
        return this.scheduler.scheduleEvent(target, eventCode, time);
    }

    // Original: sub_43af34 at 0x43af34
    /** Stores the notification callback fn(context, value, code) and its context */
    setNotifyCallback(callback: WorldNotifyCallback, context: CApp) {
        this.notifyCallback = callback;
        this.notifyContext = context;
        return context;
    }

    // Original: sub_43b000 at 0x43b000
    // The names come from NAME_TABLES. The 5th pick is returned untested. Returns the
    // string address (0 for a kind outside 1..6).
    /** Picks a random name of kind 1..6 not already used by owner's objects (max 5 tries) */
    pickUniqueRandomName(nameKind: number, owner: CPlayer | 0) {
        let name: string | 0 = 0;
        let tries = 5;
        const kindIdx = int16(nameKind) - 1;
        if (!ugt(kindIdx, 5)) {
            switch (NAME_KIND_JUMP_TABLE[kindIdx]) {
                case 0x43b027:
                    for (;;) {
                        name = NAME_TABLES.gangsters[(rand() % 0xc6) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(WORLD_LIST.CHARACTERS).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b064:
                    for (;;) {
                        name = NAME_TABLES.businesses[(rand() % 8) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(WORLD_LIST.BUILDINGS).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b0a1:
                    for (;;) {
                        name = NAME_TABLES.unusedKind3[(rand() % 0xa) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(WORLD_LIST.BUILDINGS).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b0de:
                    for (;;) {
                        name = NAME_TABLES.unusedKind4[(rand() % 0x1c) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(WORLD_LIST.BUILDINGS).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b117:
                    for (;;) {
                        name = NAME_TABLES.unusedKind5[(rand() % 0x10) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(WORLD_LIST.BUILDINGS).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b14c:
                    for (;;) {
                        name = NAME_TABLES.bosses[(rand() % 5) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(WORLD_LIST.PLAYERS).containsTypeName(name);
                        if (taken === 0) break;
                    }
                    break;
            }
        }
        return name;
    }

    // Original: sub_43b1d8 at 0x43b1d8
    /** Sets isEpisodeLoaded; if isLocalPlayerJoined and isMapLoaded are set too, notifies callback(0, NOTIFY.WORLD_LOADED). */
    markEpisodeLoaded() {
        this.isEpisodeLoaded = 1;
        if (this.isLocalPlayerJoined !== 0 && this.isMapLoaded !== 0) {
            this.invokeNotifyCallback(0, NOTIFY.WORLD_LOADED);
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b210 at 0x43b210
    /** Sets isMapLoaded; if isEpisodeLoaded and isLocalPlayerJoined are set too, notifies callback(0, NOTIFY.WORLD_LOADED). */
    markMapLoaded() {
        this.isMapLoaded = 1;
        let result: number | void = 1;
        if (this.isEpisodeLoaded !== 0 && this.isLocalPlayerJoined !== 0) {
            result = this.invokeNotifyCallback(0, NOTIFY.WORLD_LOADED);
        }
        return result;
    }

    // Original: sub_43b248 at 0x43b248
    /** Returns 1 if isEpisodeLoaded and isLocalPlayerJoined are both set, else 0 */
    isEpisodeLoadedAndJoined() {
        if (this.isLocalPlayerJoined !== 0 && this.isEpisodeLoaded !== 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43b271 at 0x43b271
    /** Calls the notification callback fn(context, param, code) if one is set */
    invokeNotifyCallback(param: CGameObject | 0, eventCode: number) {
        const callback = this.notifyCallback;
        if (callback === 0) {
            return callback;
        }
        return callback(this.notifyContext as CApp, param, eventCode);   // the context is set with the callback
    }

    // Original: sub_43b297 at 0x43b297
    // A scheduled command gets FACTORY_EVENT.EXECUTE.
    /** Relays the command to the output channel or executes it now / schedules it next hour */
    issueCommand(command: CFactoryObject) {
        if (this.isRelayMode !== 0) {
            command.onBeforeIssue();
            (this.commandOutput as CGameOutput_Text).writeCommand(command);
            command.onAfterIssue();
            // no caller reads the result
            return crtOperatorDelete(command);
        }
        command.setWorld(this);
        command.onBeforeIssue();
        if (command.executesImmediately() !== 0) {
            const eventResult = command.onTimerEvent(FACTORY_EVENT.EXECUTE);
            // onAfterIssue returns nothing, so the result is onTimerEvent's
            command.onAfterIssue();
            if (eventResult !== 0) {
                return crtOperatorDelete(command);
            }
            return eventResult;
        }
        const gameTime = this.getGameTimeValue();
        // next whole hour
        const nextPeriod = roundUpToNextPeriod(gameTime);
        const result = this.scheduleEvent(command, FACTORY_EVENT.EXECUTE, nextPeriod);
        command.onAfterIssue();
        return result;
    }

    // Original: sub_43b340 at 0x43b340
    /** Returns 1 while a game is running: set when the welcome message is shown, cleared when the game ends. */
    isGameRunning() {
        return this.gameRunning;
    }

    // Original: sub_43b354 at 0x43b354
    // Does nothing unless relay mode is on.
    /** Reads one command from the input channel and executes or schedules it; 1 if read */
    receiveRelayedCommand() {
        if (this.isRelayMode === 0) {
            return 0;
        }
        const cmd = (this.commandInput as CGameInput_Packet).readCommand();
        if (cmd === 0) {
            return 0;
        }
        if (cmd.executesImmediately() !== 0) {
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

    // Original: sub_43b3e1 at 0x43b3e1
    // The first argument is never read.
    /** Counts a player ack of phase; when all acked and ready, issues next-phase command */
    acknowledgeSyncPhase(unused1: number, phase: number) {
        if (this.isHost !== 0) {
            if ((this.syncPhase & 0xff) === (phase & 0xff)) {
                this.phaseAckCount = int16(this.phaseAckCount + 1);
                if (uint16(this.phaseAckCount) === uint16(this.playerCount)) {
                    if (this.isLocalTurnDone !== 0) {
                        const nextPhase = int8((int8(this.syncPhase) + 1) % 0x80);
                        const cmd = new CTurnBeginControl().initTurnBeginControl(nextPhase);
                        this.issueCommand(cmd);
                    }
                }
            }
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b460 at 0x43b460
    /** If turnIndex differs from the current sync turn, adopts it and resets ack count/ready flag. */
    beginLockstepTurn(turnIndex: number) {
        let phase = this.syncPhase;
        if ((phase & 0xff) !== (turnIndex & 0xff)) {
            phase = int8(turnIndex);
            this.syncPhase = phase;
            this.phaseAckCount = 0;
            this.isLocalTurnDone = 0;
        }
        return phase;                // only the low byte is meaningful in the original
    }

    // Original: sub_43b490 at 0x43b490
    /** In net mode sets local-ready; if all players acked, issues CTurnBeginControl with the next turn index. */
    markLocalTurnDoneAndBroadcastNext() {
        if (this.isHost !== 0) {
            this.isLocalTurnDone = 1;
            if (uint16(this.phaseAckCount) === uint16(this.playerCount)) {
                const nextPhase = int8((int8(this.syncPhase) + 1) % 0x80);
                const control = new CTurnBeginControl().initTurnBeginControl(nextPhase);
                this.issueCommand(control);
            }
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b677 at 0x43b677
    // The callback gets NOTIFY.PLAYER_ELIMINATED; messages are posted only in relay mode.
    /** Notifies callback, posts defeat (local) or 'X was destroyed' message, then removes the player. */
    eliminatePlayerWithMessage(player: CPlayer) {
        const msgPos = NO_MESSAGE_POS;
        this.invokeNotifyCallback(player, NOTIFY.PLAYER_ELIMINATED);
        if (this.isRelayMode !== 0) {
            if (this.getLocalPlayer() === player) {
                postGameMessage(MESSAGE_KIND.DEFEAT, msgPos, G.stringTable.getString(TEXT_GROUP.WORLD, 1));   // "Game over. You have been defeated!"
            } else {
                const playerName = player.getName();
                const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 2);   // "%s has been eliminated."
                const message = format(fmt, playerName);
                postGameMessage(MESSAGE_KIND.ELIMINATED, msgPos, message);
            }
        }
        return this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43b711 at 0x43b711
    // In relay mode it then checks the remaining players (WORLD_LIST.PLAYERS) for the end of the game (messages
    // TEXT_GROUP.WORLD 3 and 4).
    /** Removes the player; if <2 alive or all survivors allied, posts victory text and clears callbacks. */
    removePlayerAndCheckVictory(player: CPlayer) {
        const msgPos = NO_MESSAGE_POS;
        this.unregisterObject(player);
        if (this.isRelayMode === 0) {
            return this;
        }
        let n = 0;                         // 16-bit counter
        const players = this.getCategoryList(WORLD_LIST.PLAYERS);
        let cand = players.seek(LIST_OP.FIRST, 0);
        if (cand !== 0) {
            do {
                if (cand.isAlive() !== 0) {
                    n = uint16(n + 1);
                }
                cand = players.seek(LIST_OP.NEXT, 0);
            } while (cand !== 0);
        }
        if (uint16(n) < 2) {
            if ((this.localPlayer as CLocalPlayer).isAlive() !== 0) {
                const playerNum = (this.localPlayer as CLocalPlayer).getPlayerNumber();
                let print = 1;
                if (uint16(isNetPlayerStatusNegative(playerNum)) !== 0) {
                    const gameTime = this.getGameTimeValue();
                    const endTime = Math.imul(getBaseTimeInterval(), DEMO_TIME_LIMIT_HOURS);
                    if ((gameTime | 0) === endTime) {
                        print = 0;
                    }
                }
                if (print) {
                    postGameMessage(MESSAGE_KIND.VICTORY, msgPos, G.stringTable.getString(TEXT_GROUP.WORLD, 3));   // "You have won ! ... your gang !"
                }
            }
            this.gameRunning = 0;
            this.notifyCallback = 0;
            return this;
        }
        if (this.isAlliedVictory === 0) {
            return this;
        }
        n = 0;
        let enemiesFound = 0;               // some living player is an ENEMY of another
        let hasMore = 1;
        let index = 0;                      // 16-bit
        for (;;) {
            index = 0;
            cand = players.seek(LIST_OP.FIRST, 0);
            if (cand !== 0) {
                if (int16(n) > 0 || cand.isAlive() === 0) {
                    for (;;) {
                        index = int16(index + 1);
                        cand = players.seek(LIST_OP.NEXT, 0);
                        if (cand === 0) {
                            break;
                        }
                        if (index < int16(n)) {
                            continue;
                        }
                        if (cand.isAlive() === 0) {
                            continue;
                        }
                        break;
                    }
                }
            }
            if (cand !== 0) {
                let other = players.seek(LIST_OP.FIRST, 0);
                while (other !== 0) {
                    if (other.isAlive() !== 0) {
                        if ((other.getRelation(cand) | 0) === RELATION.ENEMY) {
                            enemiesFound = 1;
                        } else if ((cand.getRelation(other) | 0) === RELATION.ENEMY) {
                            enemiesFound = 1;
                        }
                    }
                    other = players.seek(LIST_OP.NEXT, 0);
                }
            } else {
                hasMore = 0;
            }
            n = int16(index + 1);
            if (hasMore === 0 || enemiesFound !== 0) {
                break;
            }
        }
        if (enemiesFound !== 0) {
            // the original returns the 0 left by the last list call
            return 0;
        }
        if ((this.localPlayer as CLocalPlayer).isAlive() !== 0) {
            postGameMessage(MESSAGE_KIND.VICTORY, msgPos, G.stringTable.getString(TEXT_GROUP.WORLD, 4));   // "You have won ! ... your alliance !"
        }
        this.gameRunning = 0;
        this.notifyCallback = 0;
        return this;
    }

    // Original: sub_43b955 at 0x43b955
    // The loop has no other exit (the ring counters are int16 and wrap).
    /** Spiral search from the object's cell for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearObject(object: CMapObject) {
        const origin = object.getPosition();
        let radius = 1;
        let negRadius = -1;
        for (;;) {
            if (!(negRadius > radius)) {
                const maxY = int16(radius + highInt16(origin));
                let cellX = int16(negRadius + int16(origin));
                const minY = int16(negRadius + highInt16(origin));
                const maxX = int16(radius + int16(origin));
                do {
                    if (!(negRadius > radius)) {
                        let cellY = minY;
                        do {
                            const cell = pack16(cellX, cellY);
                            if (this.isCellInMapBounds(cell) !== 0) {
                                const road = this.getObjectById(this.getCellObjectId(cell)) as CStaticObject;
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return STRUCTURE_KIND.ROAD.
                                if ((road.getStructureKind() | 0) === STRUCTURE_KIND.ROAD && road.getFirstOccupant() === 0) {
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

    // Original: sub_43ba34 at 0x43ba34
    // Same spiral search as findFreeRoadCellNearObject, also skipping restricted roads.
    /** Spiral search from the object's cell for an unoccupied, unrestricted road cell; returns it. */
    findFreeUnrestrictedRoadCellNearObject(object: CMapObject) {
        const origin = object.getPosition();
        let radius = 1;
        let negRadius = -1;
        for (;;) {
            if (!(negRadius > radius)) {
                const maxY = int16(radius + highInt16(origin));
                let cellX = int16(negRadius + int16(origin));
                const minY = int16(negRadius + highInt16(origin));
                const maxX = int16(radius + int16(origin));
                do {
                    if (!(negRadius > radius)) {
                        let cellY = minY;
                        do {
                            const cell = pack16(cellX, cellY);
                            if (this.isCellInMapBounds(cell) !== 0) {
                                const road = this.getObjectById(this.getCellObjectId(cell)) as CStaticObject;
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return STRUCTURE_KIND.ROAD.
                                if ((road.getStructureKind() | 0) === STRUCTURE_KIND.ROAD && road.getFirstOccupant() === 0 &&
                                    (road as CRoad).isRestrictedRoad() === 0) {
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

    // Original: sub_43bc06 at 0x43bc06
    // Same spiral search as findFreeRoadCellNearObject. Only the low words of x and y are used.
    /** Spiral search outward from (x, y) for an unoccupied road cell; returns that road object. */
    findFreeRoadCellNearXY(x: number, y: number) {
        let radius = 1;
        let negRadius = -1;
        for (;;) {
            if (!(negRadius > radius)) {
                const maxY = int16(radius + int16(y));
                let cellX = int16(negRadius + int16(x));
                const minY = int16(negRadius + int16(y));
                const maxX = int16(radius + int16(x));
                do {
                    if (!(negRadius > radius)) {
                        let cellY = minY;
                        do {
                            const cell = pack16(cellX, cellY);
                            if (this.isCellInMapBounds(cell) !== 0) {
                                const road = this.getObjectById(this.getCellObjectId(cell)) as CStaticObject;
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return STRUCTURE_KIND.ROAD.
                                if ((road.getStructureKind() | 0) === STRUCTURE_KIND.ROAD && road.getFirstOccupant() === 0) {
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

    // Original: sub_43bce0 at 0x43bce0
    // The footprint is anchored at the object's position and extends to lower x/y.
    /** Fills the building's square footprint with new CEmptyLot objects, then removes the building. */
    replaceBuildingWithEmptyLots(building: CStaticObject) {
        let offX = 0;
        if (int16(building.getFootprintSize()) > 0) {
            do {
                let offY = 0;
                if (int16(building.getFootprintSize()) > offY) {
                    do {
                        let lotPos = building.getPosition();
                        lotPos = setLo16(lotPos, int16(lotPos) - offX);
                        lotPos = setHi16(lotPos, highInt16(lotPos) - offY);
                        const lot = new CEmptyLot().initEmptyLot(this, lotPos);
                        this.registerObject(lot);
                        offY = int16(offY + 1);
                    } while (int16(building.getFootprintSize()) > offY);
                }
                offX = int16(offX + 1);
            } while (int16(building.getFootprintSize()) > offX);
        }
        return this.unregisterObject(building);
    }

    // Original: sub_43bd80 at 0x43bd80
    // There is no bound check against the 200 entries.
    /** Copies count packed start positions and stores the count. */
    setStartPositions(packedPositions: ElemPtr, count: number) {
        const byteCount = int16(count) << 2;
        // UNVERIFIED: the original can overflow startPositions here when count > 200.
        // The only caller passes the CMapSetupControl's array of {int16, int16} records; memmove serializes them into
        // the Uint32Array.
        memmove(this.startPositions, packedPositions, byteCount);
        const count16 = int16(count);
        this.startPositionCount = count16;
        // The original's upper half holds pointer bits; no caller uses the result.
        return count16;
    }

    // Original: sub_43bdb7 at 0x43bdb7
    // A position is free when its cell object has no owner. Picks randomly when isRandomStart is set.
    // (The original stores the position through a pointer and returns 1, or 0 when there is none.)
    /** Picks an unowned start position (random or first): its packed cell, or null if none is free. */
    pickFreeStartPosition(): number | null {
        let freeCount = 0;
        let idx = 0;
        if (int16(this.startPositionCount) > 0) {
            do {
                const cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[int16(idx)] | 0)) as CStaticObject;
                if (cellObj.getOwner() === 0) {
                    freeCount = int16(freeCount + 1);
                }
                idx = int16(idx + 1);
            } while (int16(this.startPositionCount) > idx);
        }
        if (freeCount === 0) {
            return null;
        }
        if (int16(this.isRandomStart) !== 0) {
            let cellObj;
            do {
                idx = randomBelow(this.startPositionCount);
                cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[int16(idx)] | 0)) as CStaticObject;
            } while (cellObj.getOwner() !== 0);
        } else {
            idx = 0;
            if (!(int16(this.startPositionCount) > 0)) {
                return null;
            }
            for (;;) {
                const cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[int16(idx)] | 0)) as CStaticObject;
                if (cellObj.getOwner() === 0) {
                    break;
                }
                idx = int16(idx + 1);
                if (!(int16(this.startPositionCount) > idx)) {
                    return null;
                }
            }
        }
        return this.startPositions[int16(idx)];
    }

    // Original: sub_43bee0 at 0x43bee0
    // The message is string TEXT_GROUP.WORLD 5 with the local player's name, shown at the local player's HQ.
    /** Sets game-started flag and posts 'Welcome to Chicago' at the local player's HQ position. */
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
        const message = format(fmt, "«Чикаго, 1932: Дон Капоне»", playerName);
        postGameMessage(MESSAGE_KIND.INFO, hqPos, message);
        return; // the original returns a stale value here
    }

    // Original: sub_43bfb0 at 0x43bfb0
    /** Returns 1 if packed (x, y) satisfies 0 <= x < width and 0 <= y < height, else 0. */
    isCellInMapBounds(packedCell: number) {
        const x = int16(packedCell);
        if (x < 0) {
            return 0;
        }
        const y = highInt16(packedCell);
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

    // Original: sub_43c113 at 0x43c113
    /** Returns the per-category level word for categoryIndex. */
    getCategoryLevel(categoryIndex: number) {
        // The original keeps the upper half of the index in the result; callers use only the low 16 bits.
        return (categoryIndex & 0xffff0000) | uint16(this.categoryLevels[categoryIndex]);
    }

    // Original: sub_43c170 at 0x43c170
    /** Returns the current game time value in minutes. */
    getGameTimeValue() {
        return this.gameTime.value;
    }

    // Original: sub_43c184 at 0x43c184
    /** Returns the local player object. */
    getLocalPlayer() {
        return this.localPlayer;
    }

    // Original: sub_43c198 at 0x43c198
    /** Inserts a victory-condition object into WORLD_LIST.VICTORY_CONDITIONS. */
    addVictoryCondition(condition: CVictoryCondition) {
        return this.addToCategoryList(condition, WORLD_LIST.VICTORY_CONDITIONS);
    }

    // Original: sub_43c1b2 at 0x43c1b2
    // Walks the victory conditions (WORLD_LIST.VICTORY_CONDITIONS) until one reports the episode end; whether it is
    // a victory for the local player selects SUCCESSTEXT (message type 3) or FAILURETEXT (type 2) from the current
    // episode file.
    /** On the first met victory condition posts episode SUCCESSTEXT/FAILURETEXT and clears callbacks. */
    checkVictoryConditionsAndEndEpisode() {
        crtChkstk();
        const list = this.getCategoryList(WORLD_LIST.VICTORY_CONDITIONS);
        let cond = list.seek(LIST_OP.FIRST, 0);
        if (cond === 0) {
            return cond;
        }
        for (;;) {
            // The list holds only victory conditions (added by addVictoryCondition).
            const met = cond.isEpisodeEndMet(this);
            if (met !== 0) break;
            cond = list.seek(LIST_OP.NEXT, 0);
            if (cond === 0) {
                return cond;
            }
        }
        const msgParam = NO_MESSAGE_POS;
        if (cond.isVictoryFor(this.localPlayer) !== 0) {
            // UNVERIFIED: without a SUCCESSTEXT the original shows its uninitialised buffer (stack garbage); empty here.
            const fileName = EPISODE_FILE_NAMES[int16(this.episodeIndex)];
            postGameMessage(MESSAGE_KIND.VICTORY, msgParam, readEpisodeSection("SUCCESSTEXT", fileName, 0x1000));
        } else {
            // UNVERIFIED: likewise without a FAILURETEXT.
            const fileName = EPISODE_FILE_NAMES[int16(this.episodeIndex)];
            postGameMessage(MESSAGE_KIND.DEFEAT, msgParam, readEpisodeSection("FAILURETEXT", fileName, 0x1000));
        }
        this.gameRunning = 0;
        this.notifyCallback = 0;
        return; // the original returns a stale value here
    }

    // Original: sub_43c2e3 at 0x43c2e3
    // The original returns only 16 bits; the upper half of the return register is stale.
    /** Stores the episode RANDOM flag selecting random vs first-free start positions. */
    setRandomStartPositions(randomFlag: number) {
        const flag = int16(randomFlag);
        this.isRandomStart = flag;
        return flag;
    }

    // Original: sub_4470d0 at 0x4470d0
    // The visibility buffer is (2r+1)^2 bytes; cell (dx, dy) is at (dy+r)*(2r+1) + dx + r.
    /** Returns 1 if buffer cell (dx,dy) is set, in bounds, see-through and within radius, else 0. */
    isVisibilityCellLit(visBuffer: Uint8Array, packedCenter: number, dx: number, dy: number, radius: number) {
        const rad = int16(radius);
        let bufIdx = int16(dy);
        bufIdx = (bufIdx + rad) | 0;
        const rowStride = 2 * rad + 1;
        bufIdx = Math.imul(bufIdx, rowStride);
        bufIdx = (bufIdx + int16(dx)) | 0;
        if (cbyte(visBuffer, (bufIdx + rad) | 0) !== 1) {
            return 0;
        }
        const cellX = (int16(packedCenter) + dx) & 0xffff;
        const cellY = (highInt16(packedCenter) + dy) & 0xffff;
        const pos = pack16(cellX, cellY);
        if (this.isCellInMapBounds(pos) === 0) {
            return 0;
        }
        const cellId = this.getCellObjectId(pos);
        const cell = this.getObjectById(cellId) as CStaticObject;
        if (cell.isSeeThrough() === 0) {
            return 0;
        }
        const dxSquared = pow(toDouble(fromInt32(int16(cellX) - int16(packedCenter))), 2.0);
        const dySquared = pow(toDouble(fromInt32(int16(cellY) - highInt16(packedCenter))), 2.0);
        const distance = sqrt(add(dySquared, dxSquared));
        if (!x87Le(distance, fromInt32(rad))) {       // farther than the radius, or unordered
            return 0;
        }
        return 1;
    }

    // Original: sub_4471d0 at 0x4471d0
    // No caller reads the result: the lit neighbour's result, the x87 status word on the early exits, or the buffer
    // offset after the clear.
    /** Clears buffer cell (dx,dy) unless a neighbour one step closer to the centre is visible. */
    occludeVisibilityCell(visBuffer: Uint8Array, packedCenter: number, dx_: number, dy_: number, radius: number) {
        const rad = int16(radius);
        const rowStride = int16(2 * rad + 1);
        const dx = int16(dx_);
        const dy = int16(dy_);
        let r = 0;
        clear: {
            if (dx === 0) {
                if (dy > 0) {
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, int16(dy - 1), rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, int16(dy + 1), rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (dy === 0) {
                if (dx > 0) {
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx - 1), dy_, rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx + 1), dy_, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (x87Eq(abs(fromInt32(dy)), abs(fromInt32(dx)))) {
                // ---- diagonal ----
                if (dx < 0 && dy < 0) {
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx + 1), int16(dy + 1), rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                if (dx > 0 && dy > 0) {
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx - 1), int16(dy - 1), rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                if (dx > 0 && dy < 0) {
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx - 1), int16(dy + 1), rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                if (dx >= 0 || dy <= 0) {
                    // UNVERIFIED: the original returns the x87 status word of the compare above, 0x4000 (C3: equal); only its
                    // low 16 bits are defined.
                    return 0x4000;
                }
                r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx + 1), int16(dy - 1), rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (x87Gt(abs(fromInt32(dy)), abs(fromInt32(dx)))) {
                if (dx > 0) {
                    if (dy > 0) {
                        const yDec1 = int16(dy - 1);
                        r = this.isVisibilityCellLit(visBuffer, packedCenter, dx, yDec1, rad);
                        if (int16(r) !== 0) return r;
                        r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx - 1), yDec1, rad);
                        if (int16(r) !== 0) return r;
                        break clear;
                    }
                    const yInc1 = int16(dy + 1);
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, yInc1, rad);
                    if (int16(r) !== 0) return r;
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx - 1), yInc1, rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                if (dy > 0) {
                    const yDec2 = int16(dy - 1);
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, yDec2, rad);
                    if (int16(r) !== 0) return r;
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx + 1), yDec2, rad);
                    if (int16(r) !== 0) return r;
                    break clear;
                }
                const yInc2 = int16(dy + 1);
                r = this.isVisibilityCellLit(visBuffer, packedCenter, dx_, yInc2, rad);
                if (int16(r) !== 0) return r;
                r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx + 1), yInc2, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            const sw = fcomSW(abs(fromInt32(dx)), abs(fromInt32(dy)));
            if ((sw & 0x4100) !== 0) {                    // C3 or C0 set: |dx| <= |dy|
                // UNVERIFIED: the original returns the x87 status word; only its low 16 bits are defined.
                return sw;
            }
            // ---- |dx| > |dy| ----
            if (dy > 0) {
                if (dx > 0) {
                    const xDec1 = int16(dx - 1);
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec1, int16(dy - 1), rad);
                    if (int16(r) !== 0) return r;
                    r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec1, dy_, rad);
                    if (int16(r) === 0) break clear;
                    return r;
                }
                const xInc1 = int16(dx + 1);
                r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc1, int16(dy - 1), rad);
                if (int16(r) !== 0) return r;
                r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc1, dy_, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            if (dx > 0) {
                const xDec2 = int16(dx - 1);
                r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec2, int16(dy + 1), rad);
                if (int16(r) !== 0) return r;
                r = this.isVisibilityCellLit(visBuffer, packedCenter, xDec2, dy_, rad);
                if (int16(r) !== 0) return r;
                break clear;
            }
            const xInc2 = int16(dx + 1);
            r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc2, int16(dy + 1), rad);
            if (int16(r) !== 0) return r;
            r = this.isVisibilityCellLit(visBuffer, packedCenter, xInc2, dy_, rad);
            if (int16(r) !== 0) return r;
        }
        let idx = Math.imul(dy + rad, rowStride);
        idx = (idx + dx) | 0;
        visBuffer[(idx + rad) | 0] = 0;
        // UNVERIFIED: the original returns a pointer into the buffer; no caller reads it, the byte offset from the
        // buffer start is returned instead.
        return idx;
    }

    // Original: sub_447660 at 0x447660
    // Walks the square rings 2..r. Returns (2r+1)^2 when r < 2, else the last occludeVisibilityCell result (no
    // caller reads it).
    /** Fills a (2r+1)^2 visibility buffer, then clears occluded cells ring by ring outward. */
    computeVisibilityByRings(visBuffer: Uint8Array, packedCenter: number, radius: number) {
        const r = int16(radius);
        const side = int16(2 * r + 1);
        let ring = 0;
        let result = side * side;
        if (result > ring) {
            const cellCount = result;
            do {
                visBuffer[ring] = 1;
                ring = int16(ring + 1);
            } while (ring < cellCount);
        }
        ring = 2;
        if (r < ring) {
            return result;
        }
        let minOff = int16(0xfffe);
        do {
            let dy = minOff;
            if (dy <= ring) {
                do {
                    this.occludeVisibilityCell(visBuffer, packedCenter, minOff, dy, r);
                    result = this.occludeVisibilityCell(visBuffer, packedCenter, ring, dy, r);
                    dy = int16(dy + 1);
                } while (dy <= ring);
            }
            let dx = minOff;
            if (dx <= ring) {
                do {
                    this.occludeVisibilityCell(visBuffer, packedCenter, dx, minOff, r);
                    result = this.occludeVisibilityCell(visBuffer, packedCenter, dx, ring, r);
                    dx = int16(dx + 1);
                } while (dx <= ring);
            }
            minOff = int16(minOff - 1);
            ring = int16(ring + 1);
        } while (ring <= r);
        return result;
    }

    // Original: sub_447870 at 0x447870
    // The shape routines work on the scratch grid G.visibilityShapeGrid (uint8[31*31]); any other radius uses
    // computeVisibilityByRings.
    /** Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9. */
    computeVisibilityArea(visBuffer: Uint8Array, packedCenter: number, radius: number) {
        const r = int16(radius);
        if (r === 8 || r === 4 || r === 3 || r === 9) {
            this.computeVisibilityShape(G.visibilityShapeGrid, packedCenter, r);
            spreadVisibility(visBuffer, G.visibilityShapeGrid, r);
            return;                                       // (the original returns a value nobody reads)
        }
        return this.computeVisibilityByRings(visBuffer, packedCenter, r);
    }

    // Original: sub_4565be at 0x4565be (radius 3), sub_456f8c at 0x456f8c (radius 4), sub_448640 at 0x448640 (radius 8), sub_44e2ec at 0x44e2ec (radius 9)
    // Fills the (2r+1)x(2r+1) grid around packedCenter, cell (dx, dy) at index (dy + r) * (2r + 1) + dx + r: 1 where
    // dx*dx + dy*dy < r*r and the cell is on the map and see-through, else 0. (The original has one fully unrolled
    // function per radius, probing the cells in its own order; the probes have no side effects.)
    /** Visibility shape of see-through cells within radius r (3, 4, 8 or 9) around the centre. */
    computeVisibilityShape(grid: Uint8Array, packedCenter: number, radius: number) {
        const size = 2 * radius + 1;
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                let seeThrough = 0;
                if (dx * dx + dy * dy < radius * radius) {
                    const cell = pack16(uint16(packedCenter) + dx, highUint16(packedCenter) + dy);
                    if (this.isCellInMapBounds(cell) !== 0 && (this.getObjectById(this.getCellObjectId(cell)) as CStaticObject).isSeeThrough() !== 0) {
                        seeThrough = 1;
                    }
                }
                grid[(dy + radius) * size + dx + radius] = seeThrough;
            }
        }
    }

    // Original: sub_467050 at 0x467050
    /** Returns the first player in WORLD_LIST.PLAYERS whose episode-file id equals episodeId, or 0. */
    findPlayerByEpisodeId(episodeId: number) {
        const wantedId = uint16(episodeId);
        const players = this.getCategoryList(WORLD_LIST.PLAYERS);
        let player = players.seek(LIST_OP.FIRST, 0);
        for (;;) {
            if (player === 0) {
                return 0;
            }
            if (uint16(player.getEpisodeId()) === wantedId) {
                return player;
            }
            player = players.seek(LIST_OP.NEXT, 0);
        }
    }

    // Original: sub_4670a5 at 0x4670a5
    // Sections: EPI_VER10, FUNDS, MAP, RANDOM, PLAYER*, VCOND*, UNIT*, ALLIANCE*, BRIBEADVANCE*. Errors are written
    // to the error log; "Add player failed!" leaves the file open, as the original does.
    // The original reads each "%d" field into a 16-bit stack variable, so its high half spills into the next
    // variable; the values its callees see are the low words, and point arguments are two of them packed.
    // UNVERIFIED: a field a scan leaves unassigned reads as 0 here (stack garbage in the original); every scan of
    // every shipped episode file assigns all its fields.
    /** Parses an .epi episode file (funds, map, players, vconds, units, alliances); 1 on success. */
    parseEpisodeFile(fileName: string) {
        const epFile = TextFile.open(fileName);
        if (epFile === null) {
            appendErrorLog("Couldn't open episode file.", 0x26);
            return 0;
        }
        const fail = (message: string, lineNumber: number) => {
            appendErrorLog(message, lineNumber);
            epFile.close();
            return 0;
        };
        // The section label last read (kept when a read finds none: that only happens at the end of the file).
        let word = "";
        const readWord = (format: string): string => epFile.scanValues(format).values[0] ?? word;

        word = readWord(" %s \n ");
        if (word !== "EPI_VER10") {
            return fail("Unknown episode file version.", 0x2e);
        }
        let fields = epFile.scanValues(" %s %ld \n ").values;
        word = fields[0] ?? word;
        const funds = fields[1] ?? 0;
        if (word !== "FUNDS") {
            return fail("Funds label missing.", 0x37);
        }
        fields = epFile.scanValues(" %s %s \n ").values;
        word = fields[0] ?? word;
        const mapName = fields[1] ?? "";
        if (word !== "MAP") {
            return fail("Map label missing.", 0x40);
        }
        const mapControl = new CMapSetupControl().initMapSetupControl(this, funds, 0);
        if ((mapControl as CMapSetupControl | 0) === 0 || mapControl.loadMapFile(format("Maps\\%s", mapName)) === 0) {
            return fail("World creation failed! Episode map!", 0x49);
        }
        this.issueCommand(mapControl);
        fields = epFile.scanValues(" %s %d \n ").values;
        word = fields[0] ?? word;
        const randomStart = fields[1] ?? 0;
        if (word !== "RANDOM") {
            return fail("Random label missing.", 0x53);
        }
        this.setRandomStartPositions(randomStart);
        word = readWord(" %s ");

        // PLAYER <episode id> <AI level, 0 = human> <starts with an HQ> <name>
        while (word === "PLAYER" && !epFile.eof) {
            const player = epFile.scanValues(" %d %d %d %[^\n] \n");
            if (player.count !== 4) {
                return fail("Syntax error in player desc.", 0x61);
            }
            const [episodeId, aiLevel, startsWithHq, name] = player.values;
            const kind = int16(aiLevel) === 0 ? 0 : 1;
            const control = new CAddEpisodePlayerControl().initAddEpisodePlayerControl(1, kind, name, int16(startsWithHq), aiLevel, episodeId);
            if ((control as CAddEpisodePlayerControl | 0) === 0) {
                appendErrorLog("Add player failed!", 0x6d);
                return 0;
            }
            this.issueCommand(control);
            word = readWord("%s ");
        }

        // VCOND <type> <player id> <type-specific fields>
        while (word === "VCOND" && !epFile.eof) {
            const condType = int16(epFile.scanValues(" %d ").values[0] ?? 0);
            if (condType === VCOND_TYPE.NET_INCOME) {
                const [playerId = 0, income = 0] = epFile.scanValues(" %d %ld ").values;
                const condition = new CNetIncomeCondition();
                this.addVictoryCondition(condition.initNetIncomeCondition(this.findPlayerByEpisodeId(playerId), income));
            } else if (condType === VCOND_TYPE.BUSINESS_COUNT) {
                const [playerId = 0, count = 0, kind = 0] = epFile.scanValues(" %d %d %d ").values;
                const condition = new CBusinessCountCondition();
                this.addVictoryCondition(condition.initBusinessCountCondition(this.findPlayerByEpisodeId(playerId), count, int16(kind)));
            } else if (condType === VCOND_TYPE.UNIT_TYPE_ELIMINATED) {
                const [playerId = 0, unitType = 0] = epFile.scanValues(" %d %d ").values;
                const condition = new CUnitTypeEliminatedCondition();
                this.addVictoryCondition(condition.initUnitTypeEliminatedCondition(this.findPlayerByEpisodeId(playerId), int16(unitType)));
            } else if (condType === VCOND_TYPE.RECRUIT_UNIT_TYPE) {
                const [playerId = 0, unitType = 0] = epFile.scanValues(" %d %d ").values;
                const condition = new CRecruitUnitTypeCondition();
                this.addVictoryCondition(condition.initRecruitUnitTypeCondition(this.findPlayerByEpisodeId(playerId), int16(unitType)));
            } else if (condType === VCOND_TYPE.MARKET_SHARE) {
                const vcond = epFile.scanValues(" %d %f %d ");
                if (vcond.count !== 3) {
                    return fail("Syntax error in vcond 5", 0x99);
                }
                const [playerId, share, kind] = vcond.values;
                const condition = new CMarketShareCondition();
                this.addVictoryCondition(condition.initMarketShareCondition(this.findPlayerByEpisodeId(playerId), share, int16(kind)));
            } else if (condType === VCOND_TYPE.CAPTURE_IN_DISTRICT) {
                const vcond = epFile.scanValues(" %d %d ");
                if (vcond.count !== 2) {
                    return fail("Syntax error in vcond 6", 0xa5);
                }
                const [playerId, district] = vcond.values;
                const condition = new CCaptureInDistrictCondition();
                this.addVictoryCondition(condition.initCaptureInDistrictCondition(this.findPlayerByEpisodeId(playerId), int16(district)));
            } else if (condType === VCOND_TYPE.REACH_LOCATION) {
                const vcond = epFile.scanValues(" %d %d %d %d %d ");
                if (vcond.count !== 5) {
                    return fail("Syntax error in vcond 7", 0xb0);
                }
                const [playerId, x, y, maxDistance, unitType] = vcond.values;
                const condition = new CReachLocationCondition();
                this.addVictoryCondition(condition.initReachLocationCondition(this.findPlayerByEpisodeId(playerId), pack16(x, y),
                    toFloat32(fromInt32(int16(maxDistance))), int16(unitType)));
            } else if (condType === VCOND_TYPE.BUSINESSES_IN_AREA) {
                const vcond = epFile.scanValues(" %d %d %d %d %d %d %d ");
                if (vcond.count !== 7) {
                    return fail("Syntax error in vcond 8", 0xbf);
                }
                const [playerId, minX, minY, maxX, maxY, kind, count] = vcond.values;
                const condition = new CBusinessesInAreaCondition();
                this.addVictoryCondition(condition.initBusinessesInAreaCondition(this.findPlayerByEpisodeId(playerId), pack16(minX, minY),
                    pack16(maxX, maxY), int16(kind), count));
            } else if (condType === VCOND_TYPE.UNIT_TYPE_BELOW_COUNT) {
                const vcond = epFile.scanValues(" %d %d %d ");
                if (vcond.count !== 3) {
                    return fail("Syntax error in vcond 9", 0xcf);
                }
                const [playerId, unitType, count] = vcond.values;
                const condition = new CUnitTypeBelowCountCondition();
                this.addVictoryCondition(condition.initUnitTypeBelowCountCondition(this.findPlayerByEpisodeId(playerId), int16(unitType), count));
            }
            word = readWord(" %s ");
        }

        // UNIT <type> <player id> <x> <y> <paid> <AI control disabled> [name]; a Cadillac comes with four
        // thompson men as passengers.
        while (word === "UNIT" && !epFile.eof) {
            const unit = epFile.scanValues(" %d %d %d %d %d %d");
            if (unit.count !== 6) {
                return fail("Syntax error in unit desc.", 0xe1);
            }
            const [unitType, playerId, x, y, paid, aiControlDisabled] = unit.values;
            let created;
            if (int16(unitType) === UNIT_TYPE.CADILLAC) {
                const car = new CCadillac();
                const owner = this.findPlayerByEpisodeId(playerId) as CPlayer;   // the episode file names an existing player
                car.initCadillac(this, this.findFreeRoadCellNearXY(x, y), owner);
                if (int16(paid) === 0) {
                    car.setSalary(0);
                }
                car.setAiControlDisabled(aiControlDisabled);
                this.registerObject(car);
                for (let i = 0; i < 4; i++) {
                    const passenger = new CCharacter();
                    const owner = this.findPlayerByEpisodeId(playerId) as CPlayer;   // the episode file names an existing player
                    passenger.initCharacter(this, this.findFreeRoadCellNearXY(x, y), UNIT_TYPE.THOMPSON_MAN, owner);
                    if (int16(paid) === 0) {
                        passenger.setSalary(0);
                    }
                    passenger.setAiControlDisabled(1);
                    this.registerObject(passenger);
                    car.boardPassenger(passenger);
                }
                created = car;
            } else {
                const character = new CCharacter();
                const owner = this.findPlayerByEpisodeId(playerId) as CPlayer;   // the episode file names an existing player
                character.initCharacter(this, this.findFreeRoadCellNearXY(x, y), int16(unitType), owner);
                if (int16(paid) === 0) {
                    character.setSalary(0);
                }
                character.setAiControlDisabled(aiControlDisabled);
                this.registerObject(character);
                created = character;
            }
            // UNVERIFIED: the original reads the name into a 0x100-byte buffer, which a longer name overflows.
            const name = epFile.scanValues("%*[ ]%[^\n] \n");
            if (name.count > 0) {
                created.setUnitName(name.values[0]);
            }
            word = readWord(" %s ");
        }

        // ALLIANCE <player id> <player id>
        while (word === "ALLIANCE" && !epFile.eof) {
            const alliance = epFile.scanValues(" %d %d ");
            if (alliance.count !== 2) {
                return fail("Syntax error in alliance desc.", 0x10b);
            }
            const first = this.findPlayerByEpisodeId(alliance.values[0]);
            const second = this.findPlayerByEpisodeId(alliance.values[1]);
            if (first === 0 || second === 0) {
                return fail("Syntax error in alliance desc.", 0x116);
            }
            first.setRelation(second, RELATION.ALLY);
            second.setRelation(first, RELATION.ALLY);
            word = readWord(" %s ");
        }

        // BRIBEADVANCE <player id> <body> <favour points> <bribe total> (body: the bribed body, an index of favourPoints
        // and bribeTotals)
        while (word === "BRIBEADVANCE" && !epFile.eof) {
            const bribe = epFile.scanValues(" %d %d %f %ld ");
            if (bribe.count !== 4) {
                return fail("Syntax error in bribeadvance desc.", 0x128);
            }
            const [playerId, body, favourPoints, bribeTotal] = bribe.values;
            const player = this.findPlayerByEpisodeId(playerId);
            if (player === 0) {
                return fail("Invalid player id in bribeadvance desc.", 0x132);
            }
            player.setFavourPoints(int16(body), favourPoints);
            player.setBribeTotal(int16(body), bribeTotal);
            word = readWord(" %s ");
        }

        epFile.close();
        this.addVictoryCondition(new CLastPlayerStandingCondition().initLastPlayerStandingCondition());
        this.addVictoryCondition(new CLocalPlayerDeadCondition().initLocalPlayerDeadCondition());
        this.markEpisodeLoaded();
        return 1;
    }

    // Original: sub_43a100 at 0x43a100
    /** Constructor (CWorld). */
    // comm is the app's communication object (0 only outside network games, which never create this world).
    initWorld(comm: GameCommunication | 0): this {
        // 16 CObLists, constructor at 0x414bc0
        crtVecCtor(this.categoryLists, 0x14, 0x10, (list: CObList) => list.initObList(), 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = 0;
        this.gameTime.setValue(zeroRef);
        this.syncIntervalMs = 0x3e8;
        this.isHost = 0;
        this.gameRunning = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
        this.initError = 0;
        this.isRelayMode = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        let i = 0;
        do {
            this.categoryFactorTable[i] = toFloat32(fromInt32(0));
            i = int16(i + 1);
        } while (uint16(i) < 5);
        this.categoryFactorTable[0] = toFloat32(fromDouble(CATEGORY0_FACTOR));
        let j = 0;
        do {
            this.categoryLevels[j] = 0;
            j = int16(j + 1);
        } while (uint16(j) < 6);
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
        const startRef = 0;
        this.scheduleEvent(this.timerObject, TURN_SYNC_EVENT.RELAY_COMMAND, startRef);
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 1;
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
        const input = new CGameInput_Packet().initGameInputPacket(this, comm as GameCommunication);
        this.commandInput = input;
        const output = new CGameOutput_Text().initGameOutputText(comm as GameCommunication);
        this.commandOutput = output;
        const control = new CNoOpControl().initNoOpControl();
        this.issueCommand(control);
        return this;
    }

    // Original: sub_43a365 at 0x43a365
    // The second argument is never read (the only caller passes 0).
    /** Constructor (CWorld). */
    // comm is the app's communication object (0 only outside network games, which never create this world).
    initWorldB(comm: GameCommunication | 0, unused: number): this {
        crtVecCtor(this.categoryLists, 0x14, 0x10, (list: CObList) => list.initObList(), 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = 0;
        this.gameTime.setValue(zeroRef);
        this.syncIntervalMs = 0x3e8;
        this.isHost = 0;
        this.gameRunning = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
        this.initError = 0;
        this.isRelayMode = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        let i = 0;
        do {
            this.categoryFactorTable[i] = toFloat32(fromInt32(0));
            i = int16(i + 1);
        } while (uint16(i) < 5);
        this.categoryFactorTable[0] = toFloat32(fromDouble(CATEGORY0_FACTOR));
        let j = 0;
        do {
            this.categoryLevels[j] = 0;
            j = int16(j + 1);
        } while (uint16(j) < 6);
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
        const startRef = 0;
        this.scheduleEvent(this.timerObject, TURN_SYNC_EVENT.RELAY_COMMAND, startRef);
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 0;
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
        const input = new CGameInput_Packet().initGameInputPacket(this, comm as GameCommunication);
        this.commandInput = input;
        const output = new CGameOutput_Text().initGameOutputText(comm as GameCommunication);
        this.commandOutput = output;
        // sleep one second
        crtSleep(1);
        return this;
    }

    // Original: sub_43a5a7 at 0x43a5a7
    // The second argument is never read.
    /** Constructor (CWorld). */
    initWorldC(hostFlag: number, unused: number, relayFlag: number): this {
        crtVecCtor(this.categoryLists, 0x14, 0x10, (list: CObList) => list.initObList(), 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = 0;
        this.gameTime.setValue(zeroRef);
        this.syncIntervalMs = 0x3e8;
        this.isHost = hostFlag | 0;
        this.gameRunning = 0;
        this.isEpisodeLoaded = 0;
        this.isLocalPlayerJoined = 0;
        this.isMapLoaded = 0;
        this.isRelayMode = 1;
        this.startingMoney = 0;
        this.lastAppliedSyncPhase = -1;
        this.eventsPerTickBudget = 1;
        this.isRandomStart = 1;
        this.episodeIndex = 0;
        let i = 0;
        do {
            this.categoryFactorTable[i] = toFloat32(fromInt32(0));
            i = int16(i + 1);
        } while (uint16(i) < 5);
        this.categoryFactorTable[0] = toFloat32(fromDouble(CATEGORY0_FACTOR));
        let j = 0;
        do {
            this.categoryLevels[j] = 0;
            j = int16(j + 1);
        } while (uint16(j) < 6);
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
        const startRef = 0;
        this.scheduleEvent(this.timerObject, TURN_SYNC_EVENT.RELAY_COMMAND, startRef);
        this.scheduler.seekFirstEvent();
        if (relayFlag === 0) {
            this.isRelayMode = 0;
            if (this.isHost !== 0) {
                this.localPlayerNumber = 1;
            } else {
                this.localPlayerNumber = 0;
            }
            this.syncPhase = 0;
            this.playerCount = 1;
            this.phaseAckCount = 0;
            this.isLocalTurnDone = 0;
            this.localSessionId = 0;
            this.isLocalPlayerJoined = 1;
        }
        return this;
    }

    // Original: sub_404c80 at 0x404c80
    /** Returns the local session id. */
    getLocalSessionId() {
        return this.localSessionId;
    }

    // Original: sub_414cb0 at 0x414cb0
    /** Stores a float32 factor into the per-category factor array. */
    setCategoryFactor(category: number, factor: number) {
        const st0 = fromDouble(factor);       // factor holds a float32 value; exact
        this.categoryFactorTable[int16(category)] = toFloat32(st0);
        // no caller uses the result
        return int16(category);
    }

    // Original: sub_41f140 at 0x41f140
    /** Returns the init error value checked right after construction. */
    getInitError() {
        return this.initError;
    }

    // Original: sub_43b1a0 at 0x43b1a0
    /** Sets isLocalPlayerJoined; if isEpisodeLoaded and isMapLoaded are set too, notifies callback(0, NOTIFY.WORLD_LOADED). */
    markLocalPlayerJoined() {
        this.isLocalPlayerJoined = 1;
        let result: number | void = 1;
        if (this.isEpisodeLoaded !== 0 && this.isMapLoaded !== 0) {
            result = this.invokeNotifyCallback(0, NOTIFY.WORLD_LOADED);
        }
        return result;
    }

    // Original: sub_43b500 at 0x43b500
    // Issues CAssignPlayerNumberControl, CAddPlayerControl ("Player") and CJoinConfirmedControl with the
    // incremented player counter.
    /** Host only: issues player-creation commands with the next player number for a session. */
    addNetworkPlayer(sessionId: number) {
        if (this.isHost !== 0) {
            const assignNumber = new CAssignPlayerNumberControl();
            this.playerCount = int16(this.playerCount + 1);
            assignNumber.initAssignPlayerNumberControl(sessionId, this.playerCount);
            this.issueCommand(assignNumber);
            const addPlayer = new CAddPlayerControl().initAddPlayerControl(this.playerCount, 0, "Player");
            this.issueCommand(addPlayer);
            const confirmJoin = new CJoinConfirmedControl().initJoinConfirmedControl(sessionId, this.playerCount);
            this.issueCommand(confirmJoin);
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b5b0 at 0x43b5b0
    /** Client only: stores the player number when the session id matches the local one. */
    assignLocalPlayerNumber(sessionId: number, playerNumber: number) {
        if (this.isHost === 0) {
            if ((this.localSessionId | 0) === (sessionId | 0)) {
                this.localPlayerNumber = int16(playerNumber);
            }
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b626 at 0x43b626
    // The command is scheduled with FACTORY_EVENT.EXECUTE at DEMO_TIME_LIMIT_HOURS from time 0.
    /** Schedules a CDemoTimeoutCommand for the player DEMO_TIME_LIMIT_HOURS (54000 game minutes) from time 0. */
    schedulePlayerTimeoutCommand(player: CPlayer) {
        const command = new CDemoTimeoutCommand().initDemoTimeoutCommand(this, player);

        const ticks = Math.imul(getBaseTimeInterval(), DEMO_TIME_LIMIT_HOURS);
        const delay = ticks >>> 0;
        return this.scheduleEvent(command, FACTORY_EVENT.EXECUTE, delay);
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

    // Original: sub_43c052 at 0x43c052
    // The message is TEXT_GROUP.WORLD 6 when reasonFlag is set, else 7.
    /** Prints a left/dropped message for a live player with that id and removes it. */
    dropPlayerById(playerId: number, reasonFlag: number) {
        const player = this.findPlayerById(playerId);
        const msgParam = NO_MESSAGE_POS;
        if (player === 0) {
            return player;
        }

        const alive = player.isAlive();
        if (alive === 0) {
            return alive;
        }

        if (uint16(reasonFlag) !== 0) {
            const name = player.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 6);   // "%s has quit the game."
            const kickMsg = format(fmt, name);
            postGameMessage(MESSAGE_KIND.WARNING, msgParam, kickMsg);
        } else {
            const name = player.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.WORLD, 7);   // "%s has been dropped."
            const leaveMsg = format(fmt, name);
            postGameMessage(MESSAGE_KIND.WARNING, msgParam, leaveMsg);
        }

        return this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43c130 at 0x43c130
    /** Stores a 16-bit level into the per-category level array. */
    setCategoryLevel(category: number, level: number) {
        const level16 = int16(level);
        this.categoryLevels[category] = level16;
        return uint16(level16);
    }

}

// Original: sub_43ad83 at 0x43ad83
/** Returns rand() / 0x3fff, used as a random tie-break (mostly 0 or 1). */
export function randomCoinFlip() {
    const r = rand();
    // signed, truncating
    return (r / 0x3fff) | 0;
}

// Original: sub_43b187 at 0x43b187
/** Returns rand() modulo the int16 limit. */
export function randomBelow(limit: number) {
    const r = rand();
    const n = int16(limit);
    return irem32(r, n, 0x43b194);
}

// Original: sub_43c300 at 0x43c300
// Called only from the CWorld destructor. Uses the CObList deleting destructor at 0x414c40.
/** Destroys the world's 16 embedded CObList elements. */
export function destroyWorldObListArray(obLists: CObList[]) {
    crtVecDtor(obLists, 0x14, 0x10, (list: CObList, flags: number) => list.destroyList(flags));
    return; // the original returns a stale value here
}
