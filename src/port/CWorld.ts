// The game world: the map cell grid, the object table (object ids up to 60000), the per-category object lists,
// the scheduler, players, game time, episode loading and the end-of-game checks.
// The cell grid is an Array of rows; each row is a Uint16Array of object ids (0xea60 = empty).
// Cell positions are packed in one dword: low int16 x (column), high int16 y (row), built with pack16.
// notifyCallback is a code address called with callAddr.
// Original: vtable 0x48d2f0, size 0x50c.
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { cbyte, highInt16, highUint16, idiv32, int16, int8, irem32, localRef, pack16, rd16s, rd32, setHi16, setLo16, ugt, uint16, wr16, wr32 } from "../runtime/mem.js";
import { abs, add, fcomSW, fromDouble, fromInt32, sqrt, toDouble, toFloat32 } from "../runtime/x87.js";
import { isNetPlayerStatusNegative, postGameMessage, queryCommError } from "./app.js";
import { CAddEpisodePlayerControl, CAddPlayerControl, CAssignPlayerNumberControl, CBusinessCountCondition, CBusinessesInAreaCondition, CCadillac, CCaptureInDistrictCondition, CCharacter, CCoarseScheduler, CDemoTimeoutCommand, CEmptyLot, CGameInput_Packet, CGameOutput_Text, CJoinConfirmedControl, CLastPlayerStandingCondition, CLocalPlayerDeadCondition, CMapSetupControl, CMarketShareCondition, CNetIncomeCondition, CNoOpControl, CPtr, CReachLocationCondition, CRecruitUnitTypeCondition, CScheduler, CTurnBeginControl, CTurnSyncTimer, CUnitTypeBelowCountCondition, CUnitTypeEliminatedCondition, setClass } from "./classes.ts";
import { crtChkstk, crtExit, crtOperatorDelete, crtSleep, crtVecCtor, crtVecDtor, fclose, feof, fopen, fscanf, memmove, pow, rand, sprintf, strcmp } from "./crt.js";
import { EPISODE_FRAME_SIZE, readEpisodeSection, stackDwordRef, stackFloatRef } from "./episode.js";
import { EPISODE_FILE_NAMES } from "./gameData.js";
import { addGameTime, getAppTicksPerSecond, getBaseTimeInterval, readTickCount } from "./gameTime.js";
import { isUnsignedLess, pointToLineDistance, stepCellInDirection } from "./math.js";
import { appendErrorLog } from "./textLog.js";
import { propagateVisibilityRadius4, spreadVisibilityRadius3, spreadVisibilityRadius8, spreadVisibilityRadius9 } from "./visibility.js";
// </imports>
import type { CAIPlayer, CApp, CFactoryObject, CGameObject, CHotelHQ, CLocalPlayer, CMapObject, CVictoryCondition, CPlayer } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";

// Initial contents of findDetourWaypoint's first 16 frame bytes (4 dwords, all zero).
const DETOUR_FRAME_INIT = [0, 0, 0, 0];
// Random name tables of pickUniqueRandomName (char* tables at 0x48c590, 0x48c95c,
// 0x48c9f0, 0x48cb68, 0x48cc84, 0x48c8ec), by name kind 1..6.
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
    // kind 2 ("Лавка Джека", "Клуб Драго", ...)
    kind2: ["Лавка Джека", "Клуб Драго", "Неудачника", "Тихая заводь", "Двадцать два", "Четыре двойки", "Салон 21", "У Люси"],
    // kind 3 ("Ваш выбор", "Подкова", ...)
    kind3: ["Ваш выбор", "Подкова", "Счастливчик", "Две шестерки", "Удача", "Птица-тройка", "Достоевский", "Тихий приют", "Колесо фортуны", "Золотая мечта"],
    // kind 4 ("Две комнаты", "Эксклюзив", ...)
    kind4: [
        "Две комнаты", "Эксклюзив", "Восемнадцать", "Волшебник Го", "Три друга", "Сундучок", "Дева Мария", "Ника", "Семь гномов", "1001 ночь", "Sex machine", "Satisfaction guaranteed",
        "Playmate", "Sadist's", "Masquerade", "As you like it", "Foxy Lady", "Leather Goddess", "Whip-o-matic", "One night stand", "Grooming grove", "Little Bankok", "Cockpit", "Dickinson",
        "Harness heaven", "Hard Core", "Hardware", "Whoopie Boobs"
    ],
    // kind 5 ("Карусель", "Джеймс Бонд", ...)
    kind5: [
        "Карусель", "Джеймс Бонд", "Монако", "Континентал", "Беверли Хиллз", "Блэк Джэк", "Клондайк", "Мост на небо", "Седьмое чудо", "Эльдорадо", "Лихорадка", "Каскада",
        "Вегас Прайм", "Чикаго", "Манхэттен", "Двадцать одно"
    ],
    // kind 6: bosses ("Витто Грандо", "Дон Лучано", ...)
    bosses: ["Витто Грандо", "Дон Лучано", "Антонио Рьяцци", "Витторио Драго", "Дон Престо"],
};
// Jump table of pickUniqueRandomName's switch (code addresses of the case blocks), indexed by name kind - 1 (0..5).
const NAME_KIND_JUMP_TABLE = [0x43b027, 0x43b064, 0x43b0a1, 0x43b0de, 0x43b117, 0x43b14c];
// Message position "none".
const NO_MESSAGE_POS = -1;
// Initial HQ position of the local player before the scan (0).
const NO_HQ_POS = 0;
// categoryFactorTable[0] (float32 100).
const CATEGORY0_FACTOR = 100;

// vtable 0x48d2f0
export class CWorld {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43ab22 at 0x43ab22
    // The id is read as an unsigned 16-bit value.
    /** Return world object for id from the object table, or 0 if out of range */
    getObjectById(id: number) {
        if (uint16(this.objectCount) > uint16(id)) {
            return this.objectTable[uint16(id)];
        }
        return 0;
    }

    // Original: sub_43c2b1 at 0x43c2b1
    // The second argument is never read. The episode file names are EPISODE_FILE_NAMES.
    /** Store episode index and load its episode\epN.epi file */
    loadEpisode(episode: number, unused: number) {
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
    // The callers pass a float out-parameter and read the result back through the returned ref.
    /** Writes per-category float factor [index] to outValue and returns it */
    getCategoryFactor(outValue: Ref, index: number) {
        const st0 = fromDouble(this.categoryFactorTable[int16(index)]);
        outValue.set(toFloat32(st0));
        return outValue;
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
    canObjectEnterCell(mover: CCharacter, packedCell: number) {
        if (this.isCellInMapBounds(packedCell) !== 0) {
            const eax1 = this.getCellObjectId(packedCell);
            const blk = this.getObjectById(eax1);
            if (blk.canBeEnteredBy(mover) !== 0) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_427c58 at 0x427c58
    /** Returns whether mover can enter the cell one step from its position in direction. */
    canObjectStepInDirection(mover: CCharacter, direction: number) {
        const pos = mover.getPosition();
        const nextCell = stepCellInDirection(pos, direction);
        return this.canObjectEnterCell(mover, nextCell);
    }

    // Original: sub_427cc0 at 0x427cc0
    /** Classifies a path cell: 0 blocked, 1..5 occupancy classes, 6 when the cell is the goal. */
    classifyPathCellForMover(mover: CCharacter, packedCell: number, packedGoal: number) {
        const intervalPtr = new CPtr();
        const timestampPtr = new CPtr();
        const gameTimePtr = new CPtr();
        const periodPtr = new CPtr();
        const deadlinePtr = new CPtr();
        if (this.isCellInMapBounds(packedCell) === 0) {
            return 0;
        }
        const objectId = this.getCellObjectId(packedCell);
        const cellObj = this.getObjectById(objectId);
        if (int16(packedCell) === int16(packedGoal) && highInt16(packedCell) === highInt16(packedGoal)) {
            return 6;
        }
        if (this.canObjectEnterCell(mover, packedCell) === 0) {
            return 0;
        }
        const occupantCount = uint16(cellObj.countLiveOccupants());
        if (occupantCount === 0) {
            if (cellObj.getKind() === 2) {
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
        if ((command.getFactoryId() & 0xff) === 0x17) {
            const gameTime = this.copyGameTimeTo(gameTimePtr);
            const periodEnd = gameTime.roundUpToNextPeriod(periodPtr);
            const push_d90 = periodEnd.value;
            const baseInterval = getBaseTimeInterval();
            const intervalRef = intervalPtr.setValue(baseInterval);
            const push_da0 = intervalRef.value;
            const timestamp = command.getTimestamp(timestampPtr);
            const deadlineValue = addGameTime(timestamp.value, push_da0);
            const deadline = deadlinePtr.setValue(deadlineValue);
            if (isUnsignedLess(deadline.value, push_d90) !== 0) {
                return 4;
            }
        }
        return 3;
    }

    // Original: sub_427df6 at 0x427df6
    // Returns the first perpendicular direction whose step is passable and whose further step in the original
    // direction is valid, else 5.
    /** Tries both perpendicular directions (random order) to get around; returns one, or 5 if none. */
    findSidestepDirection(mover: CCharacter, packedCell: number, packedGoal: number, direction: number) {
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
    chooseStepDirectionTowardGoal(mover: CCharacter, packedCell: number, packedGoal: number, packedLineStart: number, packedLineEnd: number) {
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
        const st0 = pointToLineDistance(packedLineStart, packedLineEnd, cellB);
        const distB = toFloat32(st0);
        // compares the rounded first distance with the unrounded second result
        const sw = fcomSW(fromDouble(distA), st0);
        if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
            const pick = randomBelow(2);                 // 0 or 1
            return w[int16(pick)];
        }
        const sw_2 = fcomSW(fromDouble(distA), fromDouble(distB));
        if ((sw_2 & 0x400) === 0) {
            if ((sw_2 & 0x100) !== 0) {                      // C0
                return w[0];
            }
        }
        return w[1];
    }

    // Original: sub_428244 at 0x428244
    // historyOwner is the CMovementCommand whose position history is checked, or 0.
    // The locals live in one byte buffer: +0x00 int16 dirFlag[4], +0x08 int16 done[4], +0x10 int32 point[4]
    // (each packed {int16 x, int16 y}).
    /** Searches a detour step around an obstacle from start toward goal; stores waypoint, returns 1 or 0 */
    findDetourWaypoint(actor: CCharacter, startPos: number, goalPos: number, outWaypoint: Ref, historyOwner: any) {
      const fr = new Uint8Array(0x20);
      wr32(fr, 0, DETOUR_FRAME_INIT[0]);
      wr32(fr, 4, DETOUR_FRAME_INIT[1]);
      wr32(fr, 8, DETOUR_FRAME_INIT[2]);
      wr32(fr, 0xc, DETOUR_FRAME_INIT[3]);
      let radius = 0;
      let i = 0;
      do {
        const slotOff = ((i << 16) >> 16) << 2;
        wr16(fr, 0x10 + slotOff, int16(startPos));
        wr16(fr, 0x12 + slotOff, highInt16(startPos));
        i = (i + 1) & 0xffff;
      } while (i < 4);
      if (highInt16(startPos) < highInt16(goalPos)) {
        wr16(fr, 2, 1);
      }
      if (highInt16(startPos) > highInt16(goalPos)) {
        wr16(fr, 6, 1);
      }
      if (int16(startPos) < int16(goalPos)) {
        wr16(fr, 4, 1);
      }
      if (int16(startPos) > int16(goalPos)) {
        wr16(fr, 0, 1);
      }
      if (!(((this.getMapWidth() << 16) >> 16) > 0)) {
        return 0;
      }
      let sideDir = 0;                         // int16 direction temp
      let candA = 0;                         // candidate (always written before it is read)
      let candB = 0;                         // candidate (always written before it is read)
      let curDir = 0;
      let dirCopy = 0;
      do {
        let dir = 0;
        do {
          L_42841d: {
            const dirIdx = (dir << 16) >> 16;
            const ebxOff = 8 + 2 * dirIdx;
            curDir = dirIdx;
            if (rd16s(fr, ebxOff) !== 0) {
              break L_42841d;
            }
            let neighDir = ((dirIdx + 1) % 4) | 0;
            if (rd16s(fr, 2 * neighDir) === 0) {
              neighDir = ((curDir + 3) % 4) | 0;
              if (rd16s(fr, 2 * neighDir) === 0) {
                break L_42841d;
              }
            }
            const esiOff = 0x10 + 4 * curDir;
            const nextPos = stepCellInDirection(rd32(fr, esiOff), dir);
            wr32(fr, esiOff, nextPos);
            if (this.canObjectEnterCell(actor, nextPos) !== 0) {
              sideDir = ((((curDir + 1) % 4) | 0) << 16) >> 16;
              if (rd16s(fr, 2 * sideDir) !== 0) {
                candA = stepCellInDirection(rd32(fr, esiOff), sideDir);
                if (this.canObjectEnterCell(actor, candA) !== 0) {
                  if (historyOwner === 0) {
                    outWaypoint.set(candA);
                    return 1;
                  }
                  if ((historyOwner.countPositionInHistory(candA) & 0xffff) === 0) {
                    outWaypoint.set(candA);
                    return 1;
                  }
                  wr16(fr, ebxOff, 1);
                }
              }
              dirCopy = (dir << 16) >> 16;
              sideDir = ((((dirCopy + 3) % 4) | 0) << 16) >> 16;
              if (rd16s(fr, 2 * sideDir) === 0) {
                break L_42841d;
              }
              candB = stepCellInDirection(rd32(fr, 0x10 + 4 * dirCopy), sideDir);
              if (this.canObjectEnterCell(actor, candB) === 0) {
                break L_42841d;
              }
              if (historyOwner === 0) {
                outWaypoint.set(candB);
                return 1;
              }
              if ((historyOwner.countPositionInHistory(candB) & 0xffff) === 0) {
                outWaypoint.set(candB);
                return 1;
              }
            }
            wr16(fr, 8 + 2 * ((dir << 16) >> 16), 1);
          }
          dir = (dir + 1) & 0xffff;
        } while (dir < 4);
        radius = ((radius + 1) << 16) >> 16;
      } while (((this.getMapWidth() << 16) >> 16) > radius);
      return 0;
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
                crtOperatorDelete(this.objectTable[uint16(i)]);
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
    initMapGrid(width: number, height: number): any {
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
                        result = this.setCellObjectId(pack16(cellX, cellY), 0xea60);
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
        this.cellGridRows[y][x] = id;
        return id;
    }

    // Original: sub_43a990 at 0x43a990
    // Objects with placement kind 1 have their id stamped over their map footprint.
    /** Assigns the next object id, stores it in the table, stamps static footprints; returns id */
    registerObject(object: CGameObject) {
        if (!(uint16(this.objectCount) < 0xea60)) {
            // "Maximum number of objects exceeded."
            appendErrorLog("Maximum number of objects exceeded.", 0x525);
            crtExit(1);
        }
        object.setObjectId(this.objectCount);
        let newId = this.objectCount;
        this.objectCount = uint16(this.objectCount + 1);
        newId = newId & 0xffff;
        this.objectTable[newId] = object;
        object.onAddedToWorld();
        if (uint16(object.getPlacementKind()) === 1) {
            let block: any = 0;
            const footSize = int16(object.getFootprintSize());
            const pos = object.getPosition();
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
                            if (uint16(cellId) !== 0xea60) {
                                const occupant = this.getObjectById(cellId);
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
            object.setParentBlock(block);
            if (block) {
                block.addOccupant(object);
            }
        }
        return uint16(this.objectCount - 1);
    }

    // Original: sub_43ab00 at 0x43ab00
    /** Returns the object id stored in the map cell at packed (x,y) */
    getCellObjectId(packedPos: number) {
        const cellX = int16(packedPos);
        const cellY = highInt16(packedPos);
        return this.cellGridRows[cellY][cellX];
    }

    // Original: sub_43ab50 at 0x43ab50
    /** Clears the object's table slot, detaches it from its host and removes its events */
    unregisterObject(object: CGameObject) {
        if (uint16(object.getObjectId()) !== 0) {
            const id = object.getObjectId() & 0xffff;
            this.objectTable[id] = 0;
        }
        object.onRemovedFromWorld();
        const placement = int16(object.getPlacementKind());
        switch (placement) {
            case 1:
                break;
            case 2: {
                object.getHostObject();
                // the first getHostObject result is discarded
                const host = object.getHostObject();
                host.removeOccupant(object);
                break;
            }
            case 0:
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
        const timeTmp = new CPtr();
        const timeCopy = new CPtr();
        let processed = 0;
        do {
            const deadline = (readTickCount() + timeBudget) | 0;
            let handled = 1;
            G.data_48d284 = readTickCount() | 0;
            if ((readTickCount() | 0) < deadline) {
                for (;;) {
                    const curEvent = this.scheduler.getCurrentEvent();
                    const eventTime = curEvent.getEventTime(timeTmp);
                    // gameTime = event time
                    this.gameTime.setValueAndCopyTo(timeCopy, eventTime.value);
                    const eventCode = curEvent.getEventCode();
                    const eventTarget = curEvent.getEventTarget();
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
            G.data_48d288 = (G.data_48d288 + ((readTickCount() - G.data_48d284) | 0)) | 0;
            const now = readTickCount() | 0;
            if (now > ((G.data_48d280 + 0x44c) | 0)) {
                G.data_48d288 = 0;
                G.data_48d280 = readTickCount() | 0;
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
    addToCategoryList(object: any, listIndex: number) {
        const list = this.categoryLists[listIndex];
        // CObList insert, mode 8 = append
        return list.insert(8, object);
    }

    // Original: sub_43ae84 at 0x43ae84
    /** Finds and removes the object from per-category object list listIndex */
    removeFromCategoryList(object: CGameObject, listIndex: number) {
        const list = this.categoryLists[listIndex];
        let cur = list.seek(4, 0);
        if (cur !== object && cur !== 0) {
            do {
                cur = list.seek(5, 0);  // same CObList
            } while (cur !== object && cur !== 0);
        }
        if (cur !== 0) {
            const listRef = this.categoryLists[listIndex];
            return listRef.removeCurrent();
        }
        return cur;
    }

    // Original: sub_43aef0 at 0x43aef0
    /** Returns the per-category object list (a CObList) at listIndex */
    getCategoryList(listIndex: number) {
        return this.categoryLists[listIndex];
    }

    // Original: sub_43af10 at 0x43af10
    /** Schedules a timer event with code for target at the given game time */
    scheduleEvent(target: CGameObject, eventCode: number, time: number) {
        return this.scheduler.scheduleEvent(target, eventCode, time);
    }

    // Original: sub_43af34 at 0x43af34
    /** Stores the notification callback code pointer and its context */
    setNotifyCallback(callbackAddr: number, context: CApp) {
        this.notifyCallback = callbackAddr;             // code address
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
                        const taken = this.getCategoryList(1).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b064:
                    for (;;) {
                        name = NAME_TABLES.kind2[(rand() % 8) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b0a1:
                    for (;;) {
                        name = NAME_TABLES.kind3[(rand() % 0xa) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b0de:
                    for (;;) {
                        name = NAME_TABLES.kind4[(rand() % 0x1c) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b117:
                    for (;;) {
                        name = NAME_TABLES.kind5[(rand() % 0x10) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(0).containsNamedObjectOfOwner(name, owner);
                        if (taken === 0) break;
                    }
                    break;
                case 0x43b14c:
                    for (;;) {
                        name = NAME_TABLES.bosses[(rand() % 5) | 0];
                        tries = (tries - 1) & 0xffff;
                        if (tries === 0) break;
                        const taken = this.getCategoryList(2).containsTypeName(name);
                        if (taken === 0) break;
                    }
                    break;
            }
        }
        return name;
    }

    // Original: sub_43b1d8 at 0x43b1d8
    /** Sets ready flag A; notifies callback(0,0x400) when all three ready flags are set */
    markEpisodeLoaded() {
        this.isEpisodeLoaded = 1;
        if (this.isLocalPlayerJoined !== 0 && this.isMapLoaded !== 0) {
            this.invokeNotifyCallback(0, 0x400);
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b210 at 0x43b210
    /** Sets ready flag C; notifies callback(0,0x400) when all three ready flags are set */
    markMapLoaded() {
        let result = 1;
        this.isMapLoaded = result;
        if (this.isEpisodeLoaded !== 0 && this.isLocalPlayerJoined !== 0 && result !== 0) {
            result = this.invokeNotifyCallback(0, 0x400);
        }
        return result;
    }

    // Original: sub_43b248 at 0x43b248
    /** Returns 1 if ready flags A and B are both set, else 0 */
    isEpisodeLoadedAndJoined() {
        if (this.isLocalPlayerJoined !== 0 && this.isEpisodeLoaded !== 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43b271 at 0x43b271
    /** Calls the notification callback fn(context, param, code) if one is set */
    invokeNotifyCallback(param: CGameObject | 0, eventCode: number) {
        let result = this.notifyCallback;
        if (result !== 0) {
            result = callAddr(result, this.notifyContext, param, eventCode);
        }
        return result;
    }

    // Original: sub_43b297 at 0x43b297
    // A scheduled command gets event code 1.
    /** Relays the command to the output channel or executes it now / schedules it next hour */
    issueCommand(command: CFactoryObject) {
        let esi: any = this;
        const nowTime = new CPtr();
        const nextHour = new CPtr();
        if (esi.isRelayMode !== 0) {
            command.onBeforeIssue();
            esi.field_0x4ce.writeCommand(command);
            command.onAfterIssue();
            // no caller reads the result
            return crtOperatorDelete(command);
        }
        command.setWorld(esi);
        command.onBeforeIssue();
        if (command.executesImmediately() !== 0) {
            esi = command.onTimerEvent(1);
            // onAfterIssue returns nothing, so the result is onTimerEvent's
            command.onAfterIssue();
            if (esi !== 0) {
                return crtOperatorDelete(command);
            }
            return esi;
        }
        const gameTime = esi.copyGameTimeTo(nowTime);
        // next whole hour
        const nextPeriod = gameTime.roundUpToNextPeriod(nextHour);
        const result = esi.scheduleEvent(command, 1, nextPeriod.field_0x0);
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
        const nowTime = new CPtr();
        const nextHour = new CPtr();
        if (this.isRelayMode === 0) {
            return 0;
        }
        let gotCommand = 0;
        const cmdRef = localRef(gotCommand);        // CCommand* out-param
        this.commandInput.readCommand(cmdRef);
        if (cmdRef.get() !== gotCommand) {
            gotCommand = 1;
            let cmd = cmdRef.get();
            if (cmd.executesImmediately() !== 0) {
                cmd = cmdRef.get();
                if (cmd.onTimerEvent(gotCommand) !== 0) {
                    crtOperatorDelete(cmdRef.get());
                }
            } else {
                const gameTime = this.copyGameTimeTo(nowTime);
                const nextPeriod = gameTime.roundUpToNextPeriod(nextHour);
                this.scheduleEvent(cmdRef.get(), gotCommand, nextPeriod.field_0x0);
            }
        }
        return gotCommand;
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
                        let cmd = new CTurnBeginControl().initTurnBeginControl(nextPhase);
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
            const doneFlag: number = 1;
            this.isLocalTurnDone = doneFlag;
            if (uint16(this.phaseAckCount) === uint16(this.playerCount) && doneFlag !== 0) {
                const nextPhase = int8((int8(this.syncPhase) + 1) % 0x80);
                let control = new CTurnBeginControl().initTurnBeginControl(nextPhase);
                this.issueCommand(control);
            }
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b677 at 0x43b677
    // The callback gets code 0x1000; messages are posted only in relay mode.
    /** Notifies callback, posts defeat (local) or 'X was destroyed' message, then removes the player. */
    eliminatePlayerWithMessage(player: CAIPlayer) {
        const msgBuffer = new Int8Array(0x100);
        const msgPos = NO_MESSAGE_POS;
        this.invokeNotifyCallback(player, 0x1000);
        if (this.isRelayMode !== 0) {
            if (this.getLocalPlayer() === player) {
                postGameMessage(2, msgPos, G.data_4a0cc0.getString(0x13, 1));
            } else {
                const playerName = player.getName();
                const fmt = G.data_4a0cc0.getString(0x13, 2);
                sprintf(msgBuffer, fmt, playerName);
                postGameMessage(5, msgPos, msgBuffer);
            }
        }
        return this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43b711 at 0x43b711
    // In relay mode it then checks the remaining players (list 2) for the end of the game (messages 0x13/3 and
    // 0x13/4).
    /** Removes the player; if <2 alive or all survivors allied, posts victory text and clears callbacks. */
    removePlayerAndCheckVictory(player: CAIPlayer) {
        const msgPos = NO_MESSAGE_POS;
        const timeTmp = new CPtr();
        this.unregisterObject(player);
        if (this.isRelayMode === 0) {
            return this;
        }
        let n = 0;                         // 16-bit counter
        const players = this.getCategoryList(2);
        let cand = players.seek(4, 0);
        if (cand !== 0) {
            do {
                if (cand.isAlive() !== 0) {
                    n = uint16(n + 1);
                }
                cand = players.seek(5, 0);
            } while (cand !== 0);
        }
        if (uint16(n) < 2) {
            if (this.localPlayer.isAlive() !== 0) {
                const playerNum = this.localPlayer.getPlayerNumber();
                let print = 1;
                if (uint16(isNetPlayerStatusNegative(playerNum)) !== 0) {
                    const gameTime = this.copyGameTimeTo(timeTmp).getValue();
                    const endTime = Math.imul(getBaseTimeInterval(), 0x384);
                    if ((gameTime | 0) === (endTime)) {
                        print = 0;
                    }
                }
                if (print) {
                    postGameMessage(3, msgPos, G.data_4a0cc0.getString(0x13, 3));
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
        let alliedFound = 0;
        let hasMore = 1;
        let index = 0;                      // 16-bit
        for (;;) {
            index = 0;
            cand = players.seek(4, 0);
            if (cand !== 0) {
                if (int16(n) > 0 || cand.isAlive() === 0) {
                    for (;;) {
                        index = int16(index + 1);
                        cand = players.seek(5, 0);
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
                let other = players.seek(4, 0);
                while (other !== 0) {
                    if (other.isAlive() !== 0) {
                        if ((other.getRelation(cand) | 0) === 1) {
                            alliedFound = 1;
                        } else if ((cand.getRelation(other) | 0) === 1) {
                            alliedFound = 1;
                        }
                    }
                    other = players.seek(5, 0);
                }
            } else {
                hasMore = 0;
            }
            n = int16(index + 1);
            if (hasMore === 0 || alliedFound !== 0) {
                break;
            }
        }
        if (alliedFound !== 0) {
            // the original returns the 0 left by the last list call
            return 0;
        }
        if (this.localPlayer.isAlive() !== 0) {
            postGameMessage(3, msgPos, G.data_4a0cc0.getString(0x13, 4));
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
                                const road = this.getObjectById(this.getCellObjectId(cell));
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return structure kind 1.
                                if ((road.getStructureKind() | 0) === 1 && road.getFirstOccupant() === 0) {
                                    return road;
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
    findFreeUnrestrictedRoadCellNearObject(object: CCharacter) {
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
                                const road = this.getObjectById(this.getCellObjectId(cell));
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return structure kind 1.
                                if ((road.getStructureKind() | 0) === 1 && road.getFirstOccupant() === 0 &&
                                    road.isRestrictedRoad() === 0) {
                                    return road;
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
                                const road = this.getObjectById(this.getCellObjectId(cell));
                                // The grid holds only static map objects, and of those only CRoad / CRoad_S return structure kind 1.
                                if ((road.getStructureKind() | 0) === 1 && road.getFirstOccupant() === 0) {
                                    return road;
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
    replaceBuildingWithEmptyLots(building: CHotelHQ) {
        let offX = 0;
        if (int16(building.getFootprintSize()) > 0) {
            do {
                let offY = 0;
                if (int16(building.getFootprintSize()) > offY) {
                    do {
                        let lotPos = building.getPosition();
                        lotPos = setLo16(lotPos, int16(lotPos) - offX);
                        lotPos = setHi16(lotPos, highInt16(lotPos) - offY);
                        let lot = new CEmptyLot().initEmptyLot(this, lotPos);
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
    setStartPositions(packedPositions: any, count: number) {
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
    /** Picks an unowned start position (random or first); writes it to out, returns 1, or 0 if none. */
    pickFreeStartPosition(outPackedPos: Ref) {
        let freeCount = 0;
        let idx = 0;
        if (int16(this.startPositionCount) > 0) {
            do {
                const cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[int16(idx)] | 0));
                if (cellObj.getOwner() === 0) {
                    freeCount = int16(freeCount + 1);
                }
                idx = int16(idx + 1);
            } while (int16(this.startPositionCount) > idx);
        }
        if (freeCount === 0) {
            return 0;
        }
        if (int16(this.isRandomStart) !== 0) {
            let cellObj;
            do {
                idx = randomBelow(this.startPositionCount);
                cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[int16(idx)] | 0));
            } while (cellObj.getOwner() !== 0);
        } else {
            idx = 0;
            if (!(int16(this.startPositionCount) > 0)) {
                return 0;
            }
            for (;;) {
                const cellObj = this.getObjectById(this.getCellObjectId(this.startPositions[int16(idx)] | 0));
                if (cellObj.getOwner() === 0) {
                    break;
                }
                idx = int16(idx + 1);
                if (!(int16(this.startPositionCount) > idx)) {
                    return 0;
                }
            }
        }
        outPackedPos.set(this.startPositions[int16(idx)]);
        return 1;
    }

    // Original: sub_43bee0 at 0x43bee0
    // The message is string 0x13/5 with the local player's name, shown at the local player's kind-9 object.
    /** Sets game-started flag and posts 'Welcome to Chicago' at the local player's HQ position. */
    showWelcomeMessageAtLocalHq() {
        const msgBuffer = new Int8Array(0x100);
        this.gameRunning = 1;
        let hqPos = NO_HQ_POS;
        if (this.getLocalPlayer() !== 0) {
            const list = this.getCategoryList(0);
            let object = list.seek(4, 0);
            while (object !== 0) {
                if ((object.getKind() | 0) === 9) {
                    const owner = object.getOwner();
                    if (owner === this.getLocalPlayer()) {
                        hqPos = object.getPosition();
                    }
                }
                object = list.seek(5, 0);
            }
        }
        const localPlayer = this.getLocalPlayer();
        const playerName = localPlayer.getName();
        // 0x476950: "«Чикаго, 1932: ..." in cp1251
        const format = G.data_4a0cc0.getString(0x13, 5);
        sprintf(msgBuffer, format, "«Чикаго, 1932: Дон Капоне»", playerName);
        postGameMessage(0, hqPos, msgBuffer);
        return; // the original returns a stale value here
    }

    // Original: sub_43bfb0 at 0x43bfb0
    /** Returns 1 if packed (x, y) satisfies 0 <= x < width and 0 <= y < height, else 0. */
    isCellInMapBounds(packedCell: number) {
        let ax = int16(packedCell);
        if (ax < 0) {
            return 0;
        }
        const y = highInt16(packedCell);
        if (y < 0) {
            return 0;
        }
        const width = int16(this.mapWidth);
        if (width <= ax) {
            return 0;
        }
        ax = int16(this.mapHeight);
        if (ax > y) {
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

    // Original: sub_43c150 at 0x43c150
    /** Copies the current game time into the out CPtr and returns it. */
    copyGameTimeTo(outTime: CPtr) {
        const time = this.gameTime.value;
        outTime.value = time;
        return outTime;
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
    /** Inserts a victory-condition object into object list 0xe. */
    addVictoryCondition(condition: CVictoryCondition) {
        return this.addToCategoryList(condition, 0xe);
    }

    // Original: sub_43c1b2 at 0x43c1b2
    // Walks the victory conditions (list 0xe) until one reports the episode end; whether it is a victory for the
    // local player selects SUCCESSTEXT (message type 3) or FAILURETEXT (type 2) from the current episode file.
    /** On the first met victory condition posts episode SUCCESSTEXT/FAILURETEXT and clears callbacks. */
    checkVictoryConditionsAndEndEpisode() {
        crtChkstk();
        const list = this.getCategoryList(0xe);
        let cond = list.seek(4, 0);
        if (cond === 0) {
            return cond;
        }
        for (;;) {
            // List 0xe holds only victory conditions (added by addVictoryCondition).
            const met = cond.isEpisodeEndMet(this);
            if (met !== 0) break;
            cond = list.seek(5, 0);
            if (cond === 0) {
                return cond;
            }
        }
        const msgParam = NO_MESSAGE_POS;
        if (cond.isVictoryFor(this.localPlayer) !== 0) {
            // UNVERIFIED: uninitialised in the original. readEpisodeSection leaves it unwritten when the episode file
            // cannot be opened or has no SUCCESSTEXT token (the result is unchecked), and the message then shows stack
            // garbage; zero-filled here.
            const successText = new Uint8Array(0x1000);
            const fileName = EPISODE_FILE_NAMES[int16(this.episodeIndex)];
            readEpisodeSection("SUCCESSTEXT", fileName, successText, 0x1000);
            // the extra arguments are the previous call's arguments, still on the stack in the original
            postGameMessage(3, msgParam, successText, "SUCCESSTEXT", fileName, successText, 0x1000);
        } else {
            // UNVERIFIED: uninitialised in the original (see above); zero-filled here.
            const failureText = new Uint8Array(0x1000);
            const fileName = EPISODE_FILE_NAMES[int16(this.episodeIndex)];
            readEpisodeSection("FAILURETEXT", fileName, failureText, 0x1000);
            postGameMessage(2, msgParam, failureText, "FAILURETEXT", fileName, failureText, 0x1000);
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
      let idx = int16(dy);
      idx = (idx + rad) | 0;
      const rowStride = 2 * rad + 1;
      idx = Math.imul(idx, rowStride);
      idx = (idx + int16(dx)) | 0;
      if (cbyte(visBuffer, (idx + rad) | 0) !== 1) {
        return 0;
      }
      const cellX = (int16(packedCenter) + dx) & 0xffff;
      const cellY = (highInt16(packedCenter) + dy) & 0xffff;
      const pos = pack16(cellX, cellY);
      if (this.isCellInMapBounds(pos) === 0) {
        return 0;
      }
      idx = this.getCellObjectId(pos);
      const cell = this.getObjectById(idx);
      if (cell.isSeeThrough() === 0) {
        return 0;
      }
      const st0_1 = pow(toDouble(fromInt32(int16(cellX) - int16(packedCenter))), 2.0);
      const st0_2 = pow(toDouble(fromInt32(int16(cellY) - highInt16(packedCenter))), 2.0);
      const st = sqrt(add(st0_2, st0_1));
      const sw = fcomSW(st, fromInt32(rad));
      if ((sw & 0x4100) === 0) {
        return 0;
      }
      if ((sw & 0x400) !== 0) {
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
      let sw = 0;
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
        sw = fcomSW(abs(fromInt32(dy)), abs(fromInt32(dx)));
        if ((sw & 0x400) === 0 && (sw & 0x4000) !== 0) {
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
            // UNVERIFIED: the original returns the x87 status word; only its low 16 bits are defined.
            return sw;
          }
          r = this.isVisibilityCellLit(visBuffer, packedCenter, int16(dx + 1), int16(dy - 1), rad);
          if (int16(r) !== 0) return r;
          break clear;
        }
        sw = fcomSW(abs(fromInt32(dy)), abs(fromInt32(dx)));
        if ((sw & 0x4100) === 0) {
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
        sw = fcomSW(abs(fromInt32(dx)), abs(fromInt32(dy)));
        if ((sw & 0x4100) !== 0) {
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
    // The shape routines work on the scratch grid G.data_4e3058 (uint8[31*31]); any other radius uses
    // computeVisibilityByRings.
    /** Computes the visibility mask around a cell, using precomputed shapes for radius 3/4/8/9. */
    computeVisibilityArea(visBuffer: Uint8Array, packedCenter: number, radius: number) {
      if (int16(radius) === 8) {
        this.computeVisibilityShapeRadius8(G.data_4e3058, packedCenter);
        return spreadVisibilityRadius8(visBuffer, G.data_4e3058);
      }
      const r = int16(radius);
      if (r === 4) {
        this.computeVisibilityShapeRadius4(G.data_4e3058, packedCenter);
        return propagateVisibilityRadius4(visBuffer, G.data_4e3058);
      }
      if (r === 3) {
        this.computeVisibilityShapeRadius3(G.data_4e3058, packedCenter);
        return spreadVisibilityRadius3(visBuffer, G.data_4e3058);
      }
      if (r === 9) {
        this.computeVisibilityShapeRadius9(G.data_4e3058, packedCenter);
        return spreadVisibilityRadius9(visBuffer, G.data_4e3058);
      }
      return this.computeVisibilityByRings(visBuffer, packedCenter, r);
    }

    // Original: sub_448640 at 0x448640..0x44c236
    // Fully unrolled as in the original: 193 cell probes + 96 constant-zero cells = 289 bytes (17x17, stride 0x11).
    // Returns the result of the last probe.
    /** Unrolled 17x17 visibility shape probe (radius 8) of see-through cells around the centre. */
    computeVisibilityShapeRadius8(grid: Uint8Array, packedCenter: number) {
        let seen = 0, ax = 0, yM3 = 0, cx = 0, dx = 0;
        let cellX = 0, cellY = 0;
        let xM7 = 0, yM2 = 0, yM1 = 0, yP1 = 0, yP2 = 0, yP3 = 0, xM6 = 0, yM5 = 0,
            yM4 = 0, yP4 = 0, yP5 = 0, xM5 = 0, yM6 = 0, yP6 = 0, xM4 = 0, xM3 = 0,
            yM7 = 0, yP7 = 0, xM2 = 0, xM1 = 0, xP1 = 0, xP2 = 0, xP3 = 0, xP4 = 0,
            xP5 = 0, xP6 = 0, xP7 = 0;
        seen = 0;
        grid[0] = seen;
        grid[0x11] = seen;
        grid[0x22] = seen;
        grid[0x33] = seen;
        grid[0x44] = seen;
        grid[0x55] = seen;
        grid[0x66] = seen;
        grid[0x77] = seen;
        grid[0x88] = seen;
        grid[0x99] = seen;
        grid[0xaa] = seen;
        grid[0xbb] = seen;
        grid[0xcc] = seen;
        grid[0xdd] = seen;
        grid[0xee] = seen;
        grid[0xff] = seen;
        grid[0x110] = seen;
        grid[1] = seen;
        grid[0x12] = seen;
        grid[0x23] = seen;
        grid[0x34] = seen;
        grid[0x45] = seen;
        dx = int16(packedCenter);
        dx = int16(dx + -7);
        cellX = dx;
        yM3 = highInt16(packedCenter);
        yM3 = int16(yM3 + -3);
        cellY = yM3;
        xM7 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x56] = seen;
        ax = xM7;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -2);
        cellY = dx;
        yM2 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x67] = seen;
        ax = xM7;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -1);
        cellY = dx;
        yM1 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x78] = seen;
        ax = xM7;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x89] = seen;
        ax = xM7;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + 1);
        cellY = dx;
        yP1 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x9a] = seen;
        ax = xM7;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + 2);
        cellY = dx;
        yP2 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xab] = seen;
        ax = xM7;
        cellX = ax;
        ax = highInt16(packedCenter);
        ax = int16(ax + 3);
        cellY = ax;
        yP3 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xbc] = seen;
        grid[0xcd] = 0;
        grid[0xde] = 0;
        grid[0xef] = 0;
        grid[0x100] = 0;
        grid[0x111] = 0;
        grid[2] = 0;
        grid[0x13] = 0;
        grid[0x24] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -6);
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -5);
        cellY = dx;
        xM6 = ax;
        yM5 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x35] = seen;
        ax = xM6;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -4);
        cellY = dx;
        yM4 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x46] = seen;
        ax = xM6;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x57] = seen;
        ax = xM6;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x68] = seen;
        ax = xM6;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x79] = seen;
        ax = xM6;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x8a] = seen;
        ax = xM6;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x9b] = seen;
        ax = xM6;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xac] = seen;
        ax = xM6;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xbd] = seen;
        ax = xM6;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + 4);
        cellY = dx;
        yP4 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xce] = seen;
        ax = xM6;
        cellX = ax;
        ax = highInt16(packedCenter);
        ax = int16(ax + 5);
        cellY = ax;
        yP5 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xdf] = seen;
        grid[0xf0] = 0;
        grid[0x101] = 0;
        grid[0x112] = 0;
        grid[3] = 0;
        grid[0x14] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -5);
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -6);
        cellY = dx;
        xM5 = ax;
        yM6 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x25] = seen;
        ax = xM5;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x36] = seen;
        ax = xM5;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x47] = seen;
        ax = xM5;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x58] = seen;
        ax = xM5;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x69] = seen;
        ax = xM5;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x7a] = seen;
        ax = xM5;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x8b] = seen;
        ax = xM5;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x9c] = seen;
        ax = xM5;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xad] = seen;
        ax = xM5;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xbe] = seen;
        ax = xM5;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xcf] = seen;
        ax = xM5;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe0] = seen;
        ax = xM5;
        cellX = ax;
        ax = highInt16(packedCenter);
        ax = int16(ax + 6);
        cellY = ax;
        yP6 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf1] = seen;
        grid[0x102] = 0;
        grid[0x113] = 0;
        grid[4] = 0;
        grid[0x15] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -4);
        cellX = ax;
        dx = yM6;
        cellY = dx;
        xM4 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x26] = seen;
        ax = xM4;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x37] = seen;
        ax = xM4;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x48] = seen;
        ax = xM4;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x59] = seen;
        ax = xM4;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x6a] = seen;
        ax = xM4;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x7b] = seen;
        ax = xM4;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x8c] = seen;
        ax = xM4;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x9d] = seen;
        ax = xM4;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xae] = seen;
        ax = xM4;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xbf] = seen;
        ax = xM4;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd0] = seen;
        ax = xM4;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe1] = seen;
        ax = xM4;
        cellX = ax;
        ax = yP6;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf2] = seen;
        grid[0x103] = 0;
        grid[0x114] = 0;
        grid[5] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -3);
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -7);
        cellY = dx;
        xM3 = ax;
        yM7 = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x16] = seen;
        ax = xM3;
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x27] = seen;
        ax = xM3;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x38] = seen;
        ax = xM3;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x49] = seen;
        ax = xM3;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x5a] = seen;
        ax = xM3;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x6b] = seen;
        ax = xM3;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x7c] = seen;
        ax = xM3;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x8d] = seen;
        ax = xM3;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x9e] = seen;
        ax = xM3;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xaf] = seen;
        ax = xM3;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc0] = seen;
        ax = xM3;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd1] = seen;
        ax = xM3;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe2] = seen;
        ax = xM3;
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf3] = seen;
        ax = xM3;
        cellX = ax;
        ax = highInt16(packedCenter);
        ax = int16(ax + 7);
        cellY = ax;
        yP7 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x104] = seen;
        grid[0x115] = 0;
        grid[6] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -2);
        cellX = ax;
        dx = yM7;
        cellY = dx;
        xM2 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x17] = seen;
        ax = xM2;
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x28] = seen;
        ax = xM2;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x39] = seen;
        ax = xM2;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x4a] = seen;
        ax = xM2;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x5b] = seen;
        ax = xM2;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x6c] = seen;
        ax = xM2;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x7d] = seen;
        ax = xM2;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x8e] = seen;
        ax = xM2;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x9f] = seen;
        ax = xM2;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb0] = seen;
        ax = xM2;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc1] = seen;
        ax = xM2;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd2] = seen;
        ax = xM2;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe3] = seen;
        ax = xM2;
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf4] = seen;
        ax = xM2;
        cellX = ax;
        ax = yP7;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x105] = seen;
        grid[0x116] = 0;
        grid[7] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -1);
        cellX = ax;
        dx = yM7;
        cellY = dx;
        xM1 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x18] = seen;
        ax = xM1;
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x29] = seen;
        ax = xM1;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x3a] = seen;
        ax = xM1;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x4b] = seen;
        ax = xM1;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x5c] = seen;
        ax = xM1;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x6d] = seen;
        ax = xM1;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x7e] = seen;
        ax = xM1;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x8f] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa0] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb1] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc2] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd3] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe4] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf5] = seen;
        ax = xM1;
        cellX = ax;
        ax = yP7;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x106] = seen;
        grid[0x117] = 0;
        grid[8] = 0;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM7;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x19] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x2a] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x3b] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x4c] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x5d] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x6e] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x7f] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x90] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa1] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb2] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc3] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd4] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe5] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf6] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP7;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x107] = seen;
        grid[0x118] = 0;
        grid[9] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 1);
        cellX = ax;
        dx = yM7;
        cellY = dx;
        xP1 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x1a] = seen;
        ax = xP1;
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x2b] = seen;
        ax = xP1;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x3c] = seen;
        ax = xP1;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x4d] = seen;
        ax = xP1;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x5e] = seen;
        ax = xP1;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x6f] = seen;
        ax = xP1;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x80] = seen;
        ax = xP1;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x91] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa2] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb3] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc4] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd5] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe6] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf7] = seen;
        ax = xP1;
        cellX = ax;
        ax = yP7;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x108] = seen;
        grid[0x119] = 0;
        grid[0xa] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 2);
        cellX = ax;
        dx = yM7;
        cellY = dx;
        xP2 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x1b] = seen;
        ax = xP2;
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x2c] = seen;
        ax = xP2;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x3d] = seen;
        ax = xP2;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x4e] = seen;
        ax = xP2;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x5f] = seen;
        ax = xP2;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x70] = seen;
        ax = xP2;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x81] = seen;
        ax = xP2;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x92] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa3] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb4] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc5] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd6] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe7] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf8] = seen;
        ax = xP2;
        cellX = ax;
        ax = yP7;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x109] = seen;
        grid[0x11a] = 0;
        grid[0xb] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 3);
        cellX = ax;
        dx = yM7;
        cellY = dx;
        xP3 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x1c] = seen;
        ax = xP3;
        cellX = ax;
        dx = yM6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x2d] = seen;
        ax = xP3;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x3e] = seen;
        ax = xP3;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x4f] = seen;
        ax = xP3;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x60] = seen;
        ax = xP3;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x71] = seen;
        ax = xP3;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x82] = seen;
        ax = xP3;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x93] = seen;
        ax = xP3;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa4] = seen;
        ax = xP3;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb5] = seen;
        ax = xP3;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc6] = seen;
        ax = xP3;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd7] = seen;
        ax = xP3;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe8] = seen;
        ax = xP3;
        cellX = ax;
        dx = yP6;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xf9] = seen;
        ax = xP3;
        cellX = ax;
        ax = yP7;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x10a] = seen;
        grid[0x11b] = 0;
        grid[0xc] = 0;
        grid[0x1d] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 4);
        cellX = ax;
        dx = yM6;
        cellY = dx;
        xP4 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x2e] = seen;
        ax = xP4;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x3f] = seen;
        ax = xP4;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x50] = seen;
        ax = xP4;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x61] = seen;
        ax = xP4;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x72] = seen;
        ax = xP4;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x83] = seen;
        ax = xP4;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x94] = seen;
        ax = xP4;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa5] = seen;
        ax = xP4;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb6] = seen;
        ax = xP4;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc7] = seen;
        ax = xP4;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd8] = seen;
        ax = xP4;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xe9] = seen;
        ax = xP4;
        cellX = ax;
        ax = yP6;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xfa] = seen;
        grid[0x10b] = 0;
        grid[0x11c] = 0;
        grid[0xd] = 0;
        grid[0x1e] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 5);
        cellX = ax;
        dx = yM6;
        cellY = dx;
        xP5 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x2f] = seen;
        ax = xP5;
        cellX = ax;
        dx = yM5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x40] = seen;
        ax = xP5;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x51] = seen;
        ax = xP5;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x62] = seen;
        ax = xP5;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x73] = seen;
        ax = xP5;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x84] = seen;
        ax = xP5;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x95] = seen;
        ax = xP5;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa6] = seen;
        ax = xP5;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb7] = seen;
        ax = xP5;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc8] = seen;
        ax = xP5;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xd9] = seen;
        ax = xP5;
        cellX = ax;
        dx = yP5;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xea] = seen;
        ax = xP5;
        cellX = ax;
        ax = yP6;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xfb] = seen;
        grid[0x10c] = 0;
        grid[0x11d] = 0;
        grid[0xe] = 0;
        grid[0x1f] = 0;
        grid[0x30] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 6);
        cellX = ax;
        dx = yM5;
        cellY = dx;
        xP6 = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x41] = seen;
        ax = xP6;
        cellX = ax;
        dx = yM4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x52] = seen;
        ax = xP6;
        cellX = ax;
        cellY = yM3;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x63] = seen;
        ax = xP6;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x74] = seen;
        ax = xP6;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x85] = seen;
        ax = xP6;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x96] = seen;
        ax = xP6;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa7] = seen;
        ax = xP6;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb8] = seen;
        ax = xP6;
        cellX = ax;
        dx = yP3;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xc9] = seen;
        ax = xP6;
        cellX = ax;
        dx = yP4;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xda] = seen;
        ax = xP6;
        cellX = ax;
        ax = yP5;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xeb] = seen;
        grid[0xfc] = 0;
        grid[0x10d] = 0;
        grid[0x11e] = 0;
        grid[0xf] = 0;
        grid[0x20] = 0;
        grid[0x31] = 0;
        grid[0x42] = 0;
        grid[0x53] = 0;
        cx = int16(packedCenter);
        cx = int16(cx + 7);
        cellX = cx;
        cellY = yM3;
        xP7 = cx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x64] = seen;
        ax = xP7;
        cellX = ax;
        dx = yM2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x75] = seen;
        ax = xP7;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x86] = seen;
        ax = xP7;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0x97] = seen;
        ax = xP7;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xa8] = seen;
        ax = xP7;
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xb9] = seen;
        ax = xP7;
        cellX = ax;
        ax = yP3;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius8(pack16(cellX, cellY));
        grid[0xca] = seen;
        grid[0xdb] = 0;
        grid[0xec] = 0;
        grid[0xfd] = 0;
        grid[0x10e] = 0;
        grid[0x11f] = 0;
        grid[0x10] = 0;
        grid[0x21] = 0;
        grid[0x32] = 0;
        grid[0x43] = 0;
        grid[0x54] = 0;
        grid[0x65] = 0;
        grid[0x76] = 0;
        grid[0x87] = 0;
        grid[0x98] = 0;
        grid[0xa9] = 0;
        grid[0xba] = 0;
        grid[0xcb] = 0;
        grid[0xdc] = 0;
        grid[0xed] = 0;
        grid[0xfe] = 0;
        grid[0x10f] = 0;
        grid[0x120] = 0;
        return seen;
    }

    // Original: sub_44e2ec at 0x44e2ec
    // Fully unrolled as in the original.
    /** Unrolled 19x19 visibility shape probe (radius 9) of see-through cells around the centre. */
    computeVisibilityShapeRadius9(grid: Uint8Array, packedCenter: number) {
      let eax: any = 0, yM4 = 0, ecx = 0, edx = 0;   // every read follows a write
      let obj: any = 0;                              // the cell object
      let cellX = 0, cellY = 0;
      let xM8 = 0, yM3 = 0, yM2 = 0, yM1 = 0, yP1 = 0, yP2 = 0, yP3 = 0, yP4 = 0, xM7 = 0, yM5 = 0, yP5 = 0, xM6 = 0, yM6 = 0, yP6 = 0, xM5 = 0, yM7 = 0, yP7 = 0, xM4 = 0, yM8 = 0, yP8 = 0, xM3 = 0, xM2 = 0, xM1 = 0, xP1 = 0, xP2 = 0, xP3 = 0, xP4 = 0, xP5 = 0, xP6 = 0, xP7 = 0, xP8 = 0;   // low 16 bits used
      eax = 0;
      grid[0] = eax & 0xff;
      grid[0x13] = eax & 0xff;
      grid[0x26] = eax & 0xff;
      grid[0x39] = eax & 0xff;
      grid[0x4c] = eax & 0xff;
      grid[0x5f] = eax & 0xff;
      grid[0x72] = eax & 0xff;
      grid[0x85] = eax & 0xff;
      grid[0x98] = eax & 0xff;
      grid[0xab] = eax & 0xff;
      grid[0xbe] = eax & 0xff;
      grid[0xd1] = eax & 0xff;
      grid[0xe4] = eax & 0xff;
      grid[0xf7] = eax & 0xff;
      grid[0x10a] = eax & 0xff;
      grid[0x11d] = eax & 0xff;
      grid[0x130] = eax & 0xff;
      grid[0x143] = eax & 0xff;
      grid[0x156] = eax & 0xff;
      grid[1] = eax & 0xff;
      grid[0x14] = eax & 0xff;
      grid[0x27] = eax & 0xff;
      grid[0x3a] = eax & 0xff;
      grid[0x4d] = eax & 0xff;
      edx = (uint16(packedCenter) - 8) & 0xffff;
      cellX = edx;
      yM4 = (highUint16(packedCenter) - 4) & 0xffff;
      cellY = yM4;
      xM8 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x60] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (highUint16(packedCenter) - 3) & 0xffff;
      cellY = edx;
      yM3 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x73] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (highUint16(packedCenter) - 2) & 0xffff;
      cellY = edx;
      yM2 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x86] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (highUint16(packedCenter) - 1) & 0xffff;
      cellY = edx;
      yM1 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x99] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xac] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (highUint16(packedCenter) + 1) & 0xffff;
      cellY = edx;
      yP1 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xbf] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (highUint16(packedCenter) + 2) & 0xffff;
      cellY = edx;
      yP2 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd2] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      edx = (highUint16(packedCenter) + 3) & 0xffff;
      cellY = edx;
      yP3 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe5] = eax & 0xff;
      eax = xM8;
      cellX = eax;
      eax = (highUint16(packedCenter) + 4) & 0xffff;
      cellY = eax;
      yP4 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf8] = eax & 0xff;
      grid[0x10b] = 0;
      grid[0x11e] = 0;
      grid[0x131] = 0;
      grid[0x144] = 0;
      grid[0x157] = 0;
      grid[2] = 0;
      grid[0x15] = 0;
      grid[0x28] = 0;
      grid[0x3b] = 0;
      eax = (uint16(packedCenter) - 7) & 0xffff;
      cellX = eax;
      edx = (highUint16(packedCenter) - 5) & 0xffff;
      cellY = edx;
      xM7 = eax;
      yM5 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x4e] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x61] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x74] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x87] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9a] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xad] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc0] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd3] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe6] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf9] = eax & 0xff;
      eax = xM7;
      cellX = eax;
      eax = (highUint16(packedCenter) + 5) & 0xffff;
      cellY = eax;
      yP5 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10c] = eax & 0xff;
      grid[0x11f] = 0;
      grid[0x132] = 0;
      grid[0x145] = 0;
      grid[0x158] = 0;
      grid[3] = 0;
      grid[0x16] = 0;
      grid[0x29] = 0;
      eax = (uint16(packedCenter) - 6) & 0xffff;
      cellX = eax;
      edx = (highUint16(packedCenter) - 6) & 0xffff;
      cellY = edx;
      xM6 = eax;
      yM6 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3c] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x4f] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x62] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x75] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x88] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9b] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xae] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc1] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd4] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe7] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfa] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10d] = eax & 0xff;
      eax = xM6;
      cellX = eax;
      eax = (highUint16(packedCenter) + 6) & 0xffff;
      cellY = eax;
      yP6 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x120] = eax & 0xff;
      grid[0x133] = 0;
      grid[0x146] = 0;
      grid[0x159] = 0;
      grid[4] = 0;
      grid[0x17] = 0;
      eax = (uint16(packedCenter) - 5) & 0xffff;
      cellX = eax;
      edx = (highUint16(packedCenter) - 7) & 0xffff;
      cellY = edx;
      xM5 = eax;
      yM7 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2a] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3d] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x50] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x63] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x76] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x89] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9c] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xaf] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc2] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd5] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe8] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfb] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10e] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x121] = eax & 0xff;
      eax = xM5;
      cellX = eax;
      eax = (highUint16(packedCenter) + 7) & 0xffff;
      cellY = eax;
      yP7 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x134] = eax & 0xff;
      grid[0x147] = 0;
      grid[0x15a] = 0;
      grid[5] = 0;
      eax = (uint16(packedCenter) - 4) & 0xffff;
      cellX = eax;
      edx = (highUint16(packedCenter) - 8) & 0xffff;
      cellY = edx;
      xM4 = eax;
      yM8 = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x18] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2b] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3e] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x51] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x64] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x77] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8a] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9d] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb0] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc3] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd6] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe9] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfc] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x10f] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x122] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x135] = eax & 0xff;
      eax = xM4;
      cellX = eax;
      eax = (highUint16(packedCenter) + 8) & 0xffff;
      cellY = eax;
      yP8 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x148] = eax & 0xff;
      grid[0x15b] = 0;
      grid[6] = 0;
      eax = (uint16(packedCenter) - 3) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xM3 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x19] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2c] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x3f] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x52] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x65] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x78] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8b] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9e] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb1] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc4] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd7] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xea] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfd] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x110] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x123] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x136] = eax & 0xff;
      eax = xM3;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x149] = eax & 0xff;
      grid[0x15c] = 0;
      grid[7] = 0;
      eax = (uint16(packedCenter) - 2) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xM2 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1a] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2d] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x40] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x53] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x66] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x79] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8c] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x9f] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb2] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc5] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd8] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xeb] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xfe] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x111] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x124] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x137] = eax & 0xff;
      eax = xM2;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14a] = eax & 0xff;
      grid[0x15d] = 0;
      grid[8] = 0;
      eax = (uint16(packedCenter) - 1) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xM1 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1b] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2e] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x41] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x54] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x67] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7a] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8d] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa0] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb3] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc6] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xd9] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xec] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xff] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x112] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x125] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x138] = eax & 0xff;
      eax = xM1;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14b] = eax & 0xff;
      grid[0x15e] = 0;
      grid[9] = 0;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM8;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1c] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x2f] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x42] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x55] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x68] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7b] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8e] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa1] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb4] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc7] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xda] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xed] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x100] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x113] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x126] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x139] = eax & 0xff;
      eax = uint16(packedCenter);
      cellX = eax;
      edx = yP8;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14c] = eax & 0xff;
      grid[0x15f] = 0;
      grid[0xa] = 0;
      eax = (uint16(packedCenter) + 1) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP1 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1d] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x30] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x43] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x56] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x69] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7c] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x8f] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa2] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb5] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc8] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdb] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xee] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x101] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x114] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x127] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13a] = eax & 0xff;
      eax = xP1;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14d] = eax & 0xff;
      grid[0x160] = 0;
      grid[0xb] = 0;
      eax = (uint16(packedCenter) + 2) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP2 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1e] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x31] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x44] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x57] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6a] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7d] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x90] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa3] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb6] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xc9] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdc] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xef] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x102] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x115] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x128] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13b] = eax & 0xff;
      eax = xP2;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14e] = eax & 0xff;
      grid[0x161] = 0;
      grid[0xc] = 0;
      eax = (uint16(packedCenter) + 3) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP3 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x1f] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x32] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x45] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x58] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6b] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7e] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x91] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa4] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb7] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xca] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdd] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf0] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x103] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x116] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x129] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13c] = eax & 0xff;
      eax = xP3;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x14f] = eax & 0xff;
      grid[0x162] = 0;
      grid[0xd] = 0;
      eax = (uint16(packedCenter) + 4) & 0xffff;
      cellX = eax;
      edx = yM8;
      cellY = edx;
      xP4 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x20] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x33] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x46] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x59] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6c] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x7f] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x92] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa5] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      ecx = highUint16(packedCenter);
      cellY = ecx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb8] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcb] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xde] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf1] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x104] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x117] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x12a] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      edx = yP7;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13d] = eax & 0xff;
      eax = xP4;
      cellX = eax;
      eax = yP8;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x150] = eax & 0xff;
      grid[0x163] = 0;
      grid[0xe] = 0;
      grid[0x21] = 0;
      eax = (uint16(packedCenter) + 5) & 0xffff;
      cellX = eax;
      edx = yM7;
      cellY = edx;
      xP5 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x34] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x47] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x5a] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6d] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x80] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x93] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa6] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xb9] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcc] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xdf] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf2] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x105] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x118] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      edx = yP6;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x12b] = eax & 0xff;
      eax = xP5;
      cellX = eax;
      eax = yP7;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x13e] = eax & 0xff;
      grid[0x151] = 0;
      grid[0x164] = 0;
      grid[0xf] = 0;
      grid[0x22] = 0;
      grid[0x35] = 0;
      eax = (uint16(packedCenter) + 6) & 0xffff;
      cellX = eax;
      edx = yM6;
      cellY = edx;
      xP6 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x48] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x5b] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6e] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x81] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x94] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa7] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xba] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcd] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe0] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf3] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x106] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      edx = yP5;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x119] = eax & 0xff;
      eax = xP6;
      cellX = eax;
      eax = yP6;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x12c] = eax & 0xff;
      grid[0x13f] = 0;
      grid[0x152] = 0;
      grid[0x165] = 0;
      grid[0x10] = 0;
      grid[0x23] = 0;
      grid[0x36] = 0;
      grid[0x49] = 0;
      eax = (uint16(packedCenter) + 7) & 0xffff;
      cellX = eax;
      edx = yM5;
      cellY = edx;
      xP7 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x5c] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      cellY = yM4;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x6f] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x82] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x95] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa8] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xbb] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xce] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe1] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf4] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      edx = yP4;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x107] = eax & 0xff;
      eax = xP7;
      cellX = eax;
      eax = yP5;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x11a] = eax & 0xff;
      grid[0x12d] = 0;
      grid[0x140] = 0;
      grid[0x153] = 0;
      grid[0x166] = 0;
      grid[0x11] = 0;
      grid[0x24] = 0;
      grid[0x37] = 0;
      grid[0x4a] = 0;
      grid[0x5d] = 0;
      eax = (uint16(packedCenter) + 8) & 0xffff;
      cellX = eax;
      cellY = yM4;
      xP8 = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x70] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yM3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x83] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yM2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x96] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yM1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xa9] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = highUint16(packedCenter);
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xbc] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yP1;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xcf] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yP2;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xe2] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      edx = yP3;
      cellY = edx;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0xf5] = eax & 0xff;
      eax = xP8;
      cellX = eax;
      eax = yP4;
      cellY = eax;
      eax = this.isCellInMapBounds(pack16(cellX, cellY));
      if (eax !== 0) {
        eax = this.getCellObjectId(pack16(cellX, cellY));
        obj = this.getObjectById(eax);
        eax = obj.isSeeThrough();
      }
      eax = eax !== 0 ? 1 : 0;
      grid[0x108] = eax & 0xff;
      grid[0x11b] = 0;
      grid[0x12e] = 0;
      grid[0x141] = 0;
      grid[0x154] = 0;
      grid[0x167] = 0;
      grid[0x12] = 0;
      grid[0x25] = 0;
      grid[0x38] = 0;
      grid[0x4b] = 0;
      grid[0x5e] = 0;
      grid[0x71] = 0;
      grid[0x84] = 0;
      grid[0x97] = 0;
      grid[0xaa] = 0;
      grid[0xbd] = 0;
      grid[0xd0] = 0;
      grid[0xe3] = 0;
      grid[0xf6] = 0;
      grid[0x109] = 0;
      grid[0x11c] = 0;
      grid[0x12f] = 0;
      grid[0x142] = 0;
      grid[0x155] = 0;
      grid[0x168] = 0;
      return eax;
    }

    // Original: sub_4565be at 0x4565be..0x456d97
    // Fully unrolled as in the original: 25 cell probes (x-2..x+2 by y-2..y+2) + 24 constant-zero border cells
    // = 49 bytes (7x7, stride 7). Returns the result of the last probe.
    /** Unrolled 7x7 visibility shape probe (radius 3) of see-through cells around the centre. */
    computeVisibilityShapeRadius3(grid: Uint8Array, packedCenter: number) {
        let seen = 0, ax = 0, yM2 = 0, dx = 0;
        let cellX = 0, cellY = 0;
        let xM2 = 0, yM1 = 0, yP1 = 0, yP2 = 0, xM1 = 0, xP1 = 0, xP2 = 0;
        seen = 0;
        grid[0] = seen;
        grid[7] = seen;
        grid[0xe] = seen;
        grid[0x15] = seen;
        grid[0x1c] = seen;
        grid[0x23] = seen;
        grid[0x2a] = seen;
        grid[1] = seen;
        dx = int16(packedCenter);
        dx = int16(dx + -2);
        cellX = dx;
        yM2 = highInt16(packedCenter);
        yM2 = int16(yM2 + -2);
        cellY = yM2;
        xM2 = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[8] = seen;
        ax = xM2;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + -1);
        cellY = dx;
        yM1 = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0xf] = seen;
        ax = xM2;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x16] = seen;
        ax = xM2;
        cellX = ax;
        dx = highInt16(packedCenter);
        dx = int16(dx + 1);
        cellY = dx;
        yP1 = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x1d] = seen;
        ax = xM2;
        cellX = ax;
        ax = highInt16(packedCenter);
        ax = int16(ax + 2);
        cellY = ax;
        yP2 = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x24] = seen;
        grid[0x2b] = 0;
        grid[2] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + -1);
        cellX = ax;
        cellY = yM2;
        xM1 = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[9] = seen;
        ax = xM1;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x10] = seen;
        ax = xM1;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x17] = seen;
        ax = xM1;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x1e] = seen;
        ax = xM1;
        cellX = ax;
        ax = yP2;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x25] = seen;
        grid[0x2c] = 0;
        grid[3] = 0;
        ax = int16(packedCenter);
        cellX = ax;
        cellY = yM2;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0xa] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x11] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x18] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x1f] = seen;
        ax = int16(packedCenter);
        cellX = ax;
        dx = yP2;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x26] = seen;
        grid[0x2d] = 0;
        grid[4] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 1);
        cellX = ax;
        cellY = yM2;
        xP1 = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0xb] = seen;
        ax = xP1;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x12] = seen;
        ax = xP1;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x19] = seen;
        ax = xP1;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x20] = seen;
        ax = xP1;
        cellX = ax;
        ax = yP2;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x27] = seen;
        grid[0x2e] = 0;
        grid[5] = 0;
        ax = int16(packedCenter);
        ax = int16(ax + 2);
        cellX = ax;
        cellY = yM2;
        xP2 = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0xc] = seen;
        ax = xP2;
        cellX = ax;
        dx = yM1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x13] = seen;
        ax = xP2;
        cellX = ax;
        dx = highInt16(packedCenter);
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x1a] = seen;
        ax = xP2;
        cellX = ax;
        dx = yP1;
        cellY = dx;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x21] = seen;
        ax = xP2;
        cellX = ax;
        ax = yP2;
        cellY = ax;
        seen = this.probeCellSeeThroughRadius3(pack16(cellX, cellY));
        grid[0x28] = seen;
        grid[0x2f] = 0;
        grid[6] = 0;
        grid[0xd] = 0;
        grid[0x14] = 0;
        grid[0x1b] = 0;
        grid[0x22] = 0;
        grid[0x29] = 0;
        grid[0x30] = 0;
        return seen;
    }

    // Original: sub_456f8c at 0x456f8c
    /** Unrolled 9x9 visibility shape probe (radius 4) of see-through cells around the centre. */
    computeVisibilityShapeRadius4(grid: Uint8Array, packedCenter: number) {
      const x = int16(packedCenter);
      const y = highInt16(packedCenter);
      let cell = 0; // both words are written before its first use
      let result;
      let obj;
      result = 0;
      grid[0] = result;
      grid[9] = result;
      grid[0x12] = result;
      grid[0x1b] = result;
      grid[0x24] = result;
      grid[0x2d] = result;
      grid[0x36] = result;
      grid[0x3f] = result;
      grid[0x48] = result;
      grid[1] = result;
      grid[0xa] = result;
      cell = pack16(x - 3, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x13] = result;
      cell = pack16(x - 3, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x1c] = result;
      cell = pack16(x - 3, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x25] = result;
      cell = pack16(x - 3, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x2e] = result;
      cell = pack16(x - 3, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x37] = result;
      grid[0x40] = 0;
      grid[0x49] = 0;
      grid[2] = 0;
      cell = pack16(x - 2, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0xb] = result;
      cell = pack16(x - 2, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x14] = result;
      cell = pack16(x - 2, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x1d] = result;
      cell = pack16(x - 2, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x26] = result;
      cell = pack16(x - 2, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x2f] = result;
      cell = pack16(x - 2, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x38] = result;
      cell = pack16(x - 2, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x41] = result;
      grid[0x4a] = 0;
      grid[3] = 0;
      cell = pack16(x - 1, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0xc] = result;
      cell = pack16(x - 1, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x15] = result;
      cell = pack16(x - 1, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x1e] = result;
      cell = pack16(x - 1, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x27] = result;
      cell = pack16(x - 1, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x30] = result;
      cell = pack16(x - 1, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x39] = result;
      cell = pack16(x - 1, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x42] = result;
      grid[0x4b] = 0;
      grid[4] = 0;
      cell = pack16(x, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0xd] = result;
      cell = pack16(x, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x16] = result;
      cell = pack16(x, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x1f] = result;
      cell = pack16(x, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x28] = result;
      cell = pack16(x, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x31] = result;
      cell = pack16(x, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x3a] = result;
      cell = pack16(x, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x43] = result;
      grid[0x4c] = 0;
      grid[5] = 0;
      cell = pack16(x + 1, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0xe] = result;
      cell = pack16(x + 1, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x17] = result;
      cell = pack16(x + 1, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x20] = result;
      cell = pack16(x + 1, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x29] = result;
      cell = pack16(x + 1, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x32] = result;
      cell = pack16(x + 1, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x3b] = result;
      cell = pack16(x + 1, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x44] = result;
      grid[0x4d] = 0;
      grid[6] = 0;
      cell = pack16(x + 2, y - 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0xf] = result;
      cell = pack16(x + 2, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x18] = result;
      cell = pack16(x + 2, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x21] = result;
      cell = pack16(x + 2, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x2a] = result;
      cell = pack16(x + 2, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x33] = result;
      cell = pack16(x + 2, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x3c] = result;
      cell = pack16(x + 2, y + 3);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x45] = result;
      grid[0x4e] = 0;
      grid[7] = 0;
      grid[0x10] = 0;
      cell = pack16(x + 3, y - 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x19] = result;
      cell = pack16(x + 3, y - 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x22] = result;
      cell = pack16(x + 3, y);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x2b] = result;
      cell = pack16(x + 3, y + 1);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x34] = result;
      cell = pack16(x + 3, y + 2);
      result = this.isCellInMapBounds(cell);
      if (result !== 0) {
        result = this.getCellObjectId(cell);
        obj = this.getObjectById(result);
        result = obj.isSeeThrough();
        result = result !== 0 ? 1 : 0;
      } else {
        result = 0;
      }
      grid[0x3d] = result;
      grid[0x46] = 0;
      grid[0x4f] = 0;
      grid[8] = 0;
      grid[0x11] = 0;
      grid[0x1a] = 0;
      grid[0x23] = 0;
      grid[0x2c] = 0;
      grid[0x35] = 0;
      grid[0x3e] = 0;
      grid[0x47] = 0;
      grid[0x50] = 0;
      return result;
    }

    // Original: sub_467050 at 0x467050
    /** Returns the first player in list 2 whose episode-file id equals episodeId, or 0. */
    findPlayerByEpisodeId(episodeId: number) {
      const wantedId = uint16(episodeId);
      const players = this.getCategoryList(2);
      let player = players.seek(4, 0);
      for (;;) {
        if (player === 0) {
          return 0;
        }
        if (uint16(player.getEpisodeId()) === wantedId) {
          return player;
        }
        player = players.seek(5, 0);
      }
    }

    // Original: sub_4670a5 at 0x4670a5
    // Sections: EPI_VER10, FUNDS, MAP, RANDOM, PLAYER*, VCOND*, UNIT*, ALLIANCE*, BRIBEADVANCE*.
    // Errors are written to the error log. The locals live in one byte buffer addressed by their original frame
    // offsets.
    /** Parses an .epi episode file (funds, map, players, vconds, units, alliances); 1 on success. */
    parseEpisodeFile(fileName: string) {
        // UNVERIFIED: the original locals are uninitialised stack garbage; zero-filled here. They matter only where a
        // value is used that no fscanf assigned in this call (VCOND cases 1..4 and the FUNDS / RANDOM reads do not
        // check the count; only the low word of the RANDOM value is preset to 0).
        const frame = new Uint8Array(EPISODE_FRAME_SIZE);
        let obj: any = 0;
        let obj2: any = 0;
        let res: any = 0;
        let lastUnit: any = 0;                                                  // last unit created
        wr16(frame, EPISODE_FRAME_SIZE - 0x284, 0);
        res = fopen(fileName, "r");
        const epFile = res;
        if (res === 0) {
            appendErrorLog("Couldn't open episode file.", 0x26);
            return 0;
        }
        const buf = frame.subarray(EPISODE_FRAME_SIZE - 0x488);                          // token buffer (0x100 bytes)
        // " %s \n "
        fscanf(epFile, " %s \n ", buf);
        // "EPI_VER10"
        if (strcmp(buf, "EPI_VER10") !== 0) {
            // "Unknown episode file version."
            appendErrorLog("Unknown episode file version.", 0x2e);
            fclose(epFile);
            return 0;
        }
        // " %s %ld \n "
        fscanf(epFile, " %s %ld \n ", buf, stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x288));
        // "FUNDS"
        if (strcmp(buf, "FUNDS") !== 0) {
            appendErrorLog("Funds label missing.", 0x37);
            fclose(epFile);
            return 0;
        }
        const map388 = frame.subarray(EPISODE_FRAME_SIZE - 0x388);                       // map name (0x100 bytes)
        // " %s %s \n "
        // UNVERIFIED: the original can overflow buf / map388 here (unbounded %s)
        fscanf(epFile, " %s %s \n ", buf, map388);
        // "MAP"
        if (strcmp(buf, "MAP") !== 0) {
            appendErrorLog("Map label missing.", 0x40);
            fclose(epFile);
            return 0;
        }
        // "Maps\\%s"
        sprintf(buf, "Maps\\%s", map388);
        obj = new CMapSetupControl().initMapSetupControl(this, rd32(frame, EPISODE_FRAME_SIZE - 0x288), 0);
        if (obj === 0 || obj.loadMapFile(buf) === 0) {
            appendErrorLog("World creation failed! Episode map!", 0x49);
            fclose(epFile);
            return 0;
        }
        this.issueCommand(obj);
        // " %s %d \n "
        fscanf(epFile, " %s %d \n ", buf, stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x284));
        // "RANDOM"
        if (strcmp(buf, "RANDOM") !== 0) {
            appendErrorLog("Random label missing.", 0x53);
            fclose(epFile);
            return 0;
        }
        this.setRandomStartPositions(rd32(frame, EPISODE_FRAME_SIZE - 0x284));
        // " %s "
        fscanf(epFile, " %s ", buf);

        // ---- PLAYER section ----
        if (strcmp(buf, "PLAYER") === 0 && feof(epFile) === 0) {
            do {
                // " %d %d %d %[^\n] \n"
                // UNVERIFIED: the original can overflow the 0x100-byte name here (unbounded %[)
                res = fscanf(epFile, " %d %d %d %[^\n] \n", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x280), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x27e),
                    stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x27c), frame.subarray(EPISODE_FRAME_SIZE - 0x278));
                if (res !== 4) {
                    appendErrorLog("Syntax error in player desc.", 0x61);
                    fclose(epFile);
                    return 0;
                }
                if (rd16s(frame, EPISODE_FRAME_SIZE - 0x27e) === 0) {
                    obj2 = new CAddEpisodePlayerControl().initAddEpisodePlayerControl(1, 0, frame.subarray(EPISODE_FRAME_SIZE - 0x278), rd16s(frame, EPISODE_FRAME_SIZE - 0x27c),
                        rd32(frame, EPISODE_FRAME_SIZE - 0x27e), rd32(frame, EPISODE_FRAME_SIZE - 0x280));
                    obj = obj2;
                } else {
                    obj2 = new CAddEpisodePlayerControl().initAddEpisodePlayerControl(1, 1, frame.subarray(EPISODE_FRAME_SIZE - 0x278), rd16s(frame, EPISODE_FRAME_SIZE - 0x27c),
                        rd32(frame, EPISODE_FRAME_SIZE - 0x27e), rd32(frame, EPISODE_FRAME_SIZE - 0x280));
                    obj = obj2;
                }
                if (obj === 0) {
                    appendErrorLog("Add player failed!", 0x6d);                          // "Add player failed!" (no fclose)
                    return 0;
                }
                this.issueCommand(obj);
                // "%s "
                fscanf(epFile, "%s ", buf);
            } while (strcmp(buf, "PLAYER") === 0 && feof(epFile) === 0);
        }

        // ---- VCOND section ----
        if (strcmp(buf, "VCOND") === 0 && feof(epFile) === 0) {
            do {
                // " %d "
                fscanf(epFile, " %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x178));
                const condType = rd16s(frame, EPISODE_FRAME_SIZE - 0x178);
                if (condType === 1) {
                    // " %d %ld "
                    fscanf(epFile, " %d %ld ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x176), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x174));
                    obj = new CNetIncomeCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x176));
                    obj = obj.initNetIncomeCondition(res, rd32(frame, EPISODE_FRAME_SIZE - 0x174));
                    this.addVictoryCondition(obj);
                } else if (condType === 2) {
                    // " %d %d %d "
                    fscanf(epFile, " %d %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x170), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x16e),
                        stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x16c));
                    obj = new CBusinessCountCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x170));
                    obj = obj.initBusinessCountCondition(res, rd32(frame, EPISODE_FRAME_SIZE - 0x16e), rd16s(frame, EPISODE_FRAME_SIZE - 0x16c));
                    this.addVictoryCondition(obj);
                } else if (condType === 3) {
                    // " %d %d "
                    fscanf(epFile, " %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x168), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x166));
                    obj = new CUnitTypeEliminatedCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x168));
                    obj = obj.initUnitTypeEliminatedCondition(res, rd16s(frame, EPISODE_FRAME_SIZE - 0x166));
                    this.addVictoryCondition(obj);
                } else if (condType === 4) {
                    // " %d %d "
                    fscanf(epFile, " %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x164), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x162));
                    obj = new CRecruitUnitTypeCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x164));
                    obj = obj.initRecruitUnitTypeCondition(res, rd16s(frame, EPISODE_FRAME_SIZE - 0x162));
                    this.addVictoryCondition(obj);
                } else if (condType === 5) {
                    // " %d %f %d "
                    res = fscanf(epFile, " %d %f %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x15c), stackFloatRef(frame, EPISODE_FRAME_SIZE - 0x160),
                        stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x15a));
                    if (res !== 3) {
                        appendErrorLog("Syntax error in vcond 5", 0x99);
                        fclose(epFile);
                        return 0;
                    }
                    obj = new CMarketShareCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x15c));
                    obj = obj.initMarketShareCondition(res, stackFloatRef(frame, EPISODE_FRAME_SIZE - 0x160).get(), rd16s(frame, EPISODE_FRAME_SIZE - 0x15a));
                    this.addVictoryCondition(obj);
                } else if (condType === 6) {
                    // " %d %d "
                    res = fscanf(epFile, " %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x158), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x156));
                    if (res !== 2) {
                        appendErrorLog("Syntax error in vcond 6", 0xa5);
                        fclose(epFile);
                        return 0;
                    }
                    obj = new CCaptureInDistrictCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x158));
                    obj = obj.initCaptureInDistrictCondition(res, rd16s(frame, EPISODE_FRAME_SIZE - 0x156));
                    this.addVictoryCondition(obj);
                } else if (condType === 7) {
                    // " %d %d %d %d %d "
                    res = fscanf(epFile, " %d %d %d %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x154), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x152),
                        stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x150), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x14e), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x14c));
                    if (res !== 5) {
                        appendErrorLog("Syntax error in vcond 7", 0xb0);
                        fclose(epFile);
                        return 0;
                    }
                    wr16(frame, EPISODE_FRAME_SIZE - 0x148, rd16s(frame, EPISODE_FRAME_SIZE - 0x152));
                    wr16(frame, EPISODE_FRAME_SIZE - 0x146, rd16s(frame, EPISODE_FRAME_SIZE - 0x150));
                    obj = new CReachLocationCondition();
                    const wordArg = rd16s(frame, EPISODE_FRAME_SIZE - 0x14c);
                    const floatArg = toFloat32(fromInt32(rd16s(frame, EPISODE_FRAME_SIZE - 0x14e)));
                    const s1v = rd32(frame, EPISODE_FRAME_SIZE - 0x148);
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x154));
                    obj = obj.initReachLocationCondition(res, s1v, floatArg, wordArg);
                    this.addVictoryCondition(obj);
                } else if (condType === 8) {
                    // " %d %d %d %d %d %d %d "
                    res = fscanf(epFile, " %d %d %d %d %d %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x144), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x142),
                        stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x140), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x13e), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x13c),
                        stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x13a), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x138));
                    if (res !== 7) {
                        appendErrorLog("Syntax error in vcond 8", 0xbf);
                        fclose(epFile);
                        return 0;
                    }
                    wr16(frame, EPISODE_FRAME_SIZE - 0x134, rd16s(frame, EPISODE_FRAME_SIZE - 0x142));
                    wr16(frame, EPISODE_FRAME_SIZE - 0x132, rd16s(frame, EPISODE_FRAME_SIZE - 0x140));
                    wr16(frame, EPISODE_FRAME_SIZE - 0x130, rd16s(frame, EPISODE_FRAME_SIZE - 0x13e));
                    wr16(frame, EPISODE_FRAME_SIZE - 0x12e, rd16s(frame, EPISODE_FRAME_SIZE - 0x13c));
                    obj = new CBusinessesInAreaCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x144));
                    obj = obj.initBusinessesInAreaCondition(res, rd32(frame, EPISODE_FRAME_SIZE - 0x134), rd32(frame, EPISODE_FRAME_SIZE - 0x130), rd16s(frame, EPISODE_FRAME_SIZE - 0x13a),
                        rd32(frame, EPISODE_FRAME_SIZE - 0x138));
                    this.addVictoryCondition(obj);
                } else if (condType === 9) {
                    // " %d %d %d "
                    res = fscanf(epFile, " %d %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x12c), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x12a),
                        stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x128));
                    if (res !== 3) {
                        appendErrorLog("Syntax error in vcond 9", 0xcf);
                        fclose(epFile);
                        return 0;
                    }
                    obj = new CUnitTypeBelowCountCondition();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x12c));
                    obj = obj.initUnitTypeBelowCountCondition(res, rd16s(frame, EPISODE_FRAME_SIZE - 0x12a), rd32(frame, EPISODE_FRAME_SIZE - 0x128));
                    this.addVictoryCondition(obj);
                }
                // " %s "
                fscanf(epFile, " %s ", buf);
            } while (strcmp(buf, "VCOND") === 0 && feof(epFile) === 0);
        }

        // ---- UNIT section ----
        if (strcmp(buf, "UNIT") === 0 && feof(epFile) === 0) {
            do {
                // " %d %d %d %d %d %d"
                res = fscanf(epFile, " %d %d %d %d %d %d", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x124), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x122),
                    stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x120), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x11e), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x11c),
                    stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x11a));
                if (res !== 6) {
                    appendErrorLog("Syntax error in unit desc.", 0xe1);
                    fclose(epFile);
                    return 0;
                }
                if (rd16s(frame, EPISODE_FRAME_SIZE - 0x124) === 5) {
                    obj2 = new CCadillac();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x122));
                    const owner = res;
                    res = this.findFreeRoadCellNearXY(rd32(frame, EPISODE_FRAME_SIZE - 0x120), rd32(frame, EPISODE_FRAME_SIZE - 0x11e));
                    obj2 = obj2.initCadillac(this, res, owner);
                    lastUnit = obj2;
                    if (rd16s(frame, EPISODE_FRAME_SIZE - 0x11c) === 0) {
                        obj2.setSalary(0);
                    }
                    obj2.setAiControlDisabled(rd32(frame, EPISODE_FRAME_SIZE - 0x11a));
                    this.registerObject(obj2);
                    let passengerIdx = 0;
                    do {
                        obj = new CCharacter();
                        res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x122));
                        const owner = res;
                        res = this.findFreeRoadCellNearXY(rd32(frame, EPISODE_FRAME_SIZE - 0x120), rd32(frame, EPISODE_FRAME_SIZE - 0x11e));
                        obj = obj.initCharacter(this, res, 2, owner);
                        if (rd16s(frame, EPISODE_FRAME_SIZE - 0x11c) === 0) {
                            obj.setSalary(0);
                        }
                        obj.setAiControlDisabled(1);
                        this.registerObject(obj);
                        obj2.boardPassenger(obj);
                        passengerIdx = (passengerIdx + 1) & 0xffff;
                    } while (!(passengerIdx >= 4));
                } else {
                    obj = new CCharacter();
                    res = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x122));
                    const owner = res;
                    const unitType = rd16s(frame, EPISODE_FRAME_SIZE - 0x124);
                    res = this.findFreeRoadCellNearXY(rd32(frame, EPISODE_FRAME_SIZE - 0x120), rd32(frame, EPISODE_FRAME_SIZE - 0x11e));
                    obj = obj.initCharacter(this, res, unitType, owner);
                    lastUnit = obj;
                    if (rd16s(frame, EPISODE_FRAME_SIZE - 0x11c) === 0) {
                        obj.setSalary(0);
                    }
                    obj.setAiControlDisabled(rd32(frame, EPISODE_FRAME_SIZE - 0x11a));
                    this.registerObject(obj);
                }
                // "%*[ ]%[^\n] \n"
                // UNVERIFIED: the original can overflow the 0x100-byte name into lastUnit here (unbounded %[)
                res = fscanf(epFile, "%*[ ]%[^\n] \n", frame.subarray(EPISODE_FRAME_SIZE - 0x118));
                if (res > 0) {
                    lastUnit.setUnitName(frame.subarray(EPISODE_FRAME_SIZE - 0x118));
                }
                // " %s "
                fscanf(epFile, " %s ", buf);
            } while (strcmp(buf, "UNIT") === 0 && feof(epFile) === 0);
        }

        // ---- ALLIANCE section ----
        if (strcmp(buf, "ALLIANCE") === 0 && feof(epFile) === 0) {
            do {
                // " %d %d "
                res = fscanf(epFile, " %d %d ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0x10), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0xe));
                if (res !== 2) {
                    appendErrorLog("Syntax error in alliance desc.", 0x10b);
                    fclose(epFile);
                    return 0;
                }
                obj = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0x10));
                obj2 = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0xe));
                if (obj === 0 || obj2 === 0) {
                    appendErrorLog("Syntax error in alliance desc.", 0x116);
                    fclose(epFile);
                    return 0;
                }
                obj.setRelation(obj2, 2);
                obj2.setRelation(obj, 2);
                // " %s "
                fscanf(epFile, " %s ", buf);
            } while (strcmp(buf, "ALLIANCE") === 0 && feof(epFile) === 0);
        }

        // ---- BRIBEADVANCE section ----
        if (strcmp(buf, "BRIBEADVANCE") === 0 && feof(epFile) === 0) {
            do {
                // " %d %d %f %ld "
                res = fscanf(epFile, " %d %d %f %ld ", stackDwordRef(frame, EPISODE_FRAME_SIZE - 0xc), stackDwordRef(frame, EPISODE_FRAME_SIZE - 0xa),
                    stackFloatRef(frame, EPISODE_FRAME_SIZE - 4), stackDwordRef(frame, EPISODE_FRAME_SIZE - 8));
                if (res !== 4) {
                    appendErrorLog("Syntax error in bribeadvance desc.", 0x128);
                    fclose(epFile);
                    return 0;
                }
                obj = this.findPlayerByEpisodeId(rd32(frame, EPISODE_FRAME_SIZE - 0xc));
                if (obj === 0) {
                    appendErrorLog("Invalid player id in bribeadvance desc.", 0x132);
                    fclose(epFile);
                    return 0;
                }
                obj.setFavourPoints(rd16s(frame, EPISODE_FRAME_SIZE - 0xa), stackFloatRef(frame, EPISODE_FRAME_SIZE - 4).get());
                obj.setBribeTotal(rd16s(frame, EPISODE_FRAME_SIZE - 0xa), rd32(frame, EPISODE_FRAME_SIZE - 8));
                // " %s "
                fscanf(epFile, " %s ", buf);
            } while (strcmp(buf, "BRIBEADVANCE") === 0 && feof(epFile) === 0);
        }

        fclose(epFile);
        obj = new CLastPlayerStandingCondition().initLastPlayerStandingCondition();
        this.addVictoryCondition(obj);
        obj2 = new CLocalPlayerDeadCondition().initLocalPlayerDeadCondition();
        this.addVictoryCondition(obj2);
        this.markEpisodeLoaded();
        return 1;
    }

    // Original: sub_43a100 at 0x43a100
    /** Constructor (CWorld). */
    initWorld(comm: any): any {
        const zeroTime = new CPtr();
        const timeCopy = new CPtr();
        const startTime = new CPtr();
        // 16 CObLists, constructor at 0x414bc0
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = zeroTime.setValue(0);
        this.gameTime.setValueAndCopyTo(timeCopy, zeroRef.field_0x0);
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
            let sched = new CScheduler().initScheduler();
            this.scheduler = sched;
        } else {
            let sched = new CCoarseScheduler().initCoarseScheduler();
            this.scheduler = sched;
        }
        // object table: 60000 object pointers, not initialised in the original
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;
        let timer = new CTurnSyncTimer().initTurnSyncTimer(this);
        this.timerObject = timer;
        const startRef = startTime.setValue(0);
        this.scheduleEvent(this.timerObject, 1, startRef.field_0x0);
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 1;
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
        let input = new CGameInput_Packet().initGameInputPacket(this, comm);
        this.commandInput = input;
        let output = new CGameOutput_Text().initGameOutputText(comm);
        this.commandOutput = output;
        let control = new CNoOpControl().initNoOpControl();
        this.issueCommand(control);
        return this;
    }

    // Original: sub_43a365 at 0x43a365
    // The second argument is never read (the only caller passes 0).
    /** Constructor (CWorld). */
    initWorldB(comm: any, unused: any): any {
        const zeroTime = new CPtr();
        const timeCopy = new CPtr();
        const startTime = new CPtr();
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = zeroTime.setValue(0);
        this.gameTime.setValueAndCopyTo(timeCopy, zeroRef.field_0x0);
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
            let sched = new CScheduler().initScheduler();
            this.scheduler = sched;
        } else {
            let sched = new CCoarseScheduler().initCoarseScheduler();
            this.scheduler = sched;
        }
        // object table: 60000 object pointers, not initialised in the original
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;
        let timer = new CTurnSyncTimer().initTurnSyncTimer(this);
        this.timerObject = timer;
        const startRef = startTime.setValue(0);
        this.scheduleEvent(this.timerObject, 1, startRef.field_0x0);
        this.scheduler.seekFirstEvent();
        this.localPlayerNumber = 0;
        this.syncPhase = 0;
        this.playerCount = 1;
        this.phaseAckCount = 0;
        this.isLocalTurnDone = 0;
        this.localSessionId = 0;
        let input = new CGameInput_Packet().initGameInputPacket(this, comm);
        this.commandInput = input;
        let output = new CGameOutput_Text().initGameOutputText(comm);
        this.commandOutput = output;
        // sleep one second
        crtSleep(1);
        return this;
    }

    // Original: sub_43a5a7 at 0x43a5a7
    // The second argument is never read.
    /** Constructor (CWorld). */
    initWorldC(hostFlag: number, unused: number, relayFlag: number): any {
        const zeroTime = new CPtr();
        const timeCopy = new CPtr();
        const startTime = new CPtr();
        crtVecCtor(this.categoryLists, 0x14, 0x10, 0x414bc0, 0);
        this.gameTime.clearValue();
        setClass(this, CWorld);
        this.cellGridRows = 0;
        this.objectTable = 0;
        this.objectCount = 0;
        this.notifyContext = 0;
        this.notifyCallback = 0;
        const zeroRef = zeroTime.setValue(0);
        this.gameTime.setValueAndCopyTo(timeCopy, zeroRef.value);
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
            let sched = new CScheduler().initScheduler();
            this.scheduler = sched;
        } else {
            let sched = new CCoarseScheduler().initCoarseScheduler();
            this.scheduler = sched;
        }
        // object table: 60000 object pointers, not initialised in the original
        this.objectTable = new Array(0xea60).fill(0);
        this.localPlayer = 0;
        let timer = new CTurnSyncTimer().initTurnSyncTimer(this);
        this.timerObject = timer;
        const startRef = startTime.setValue(0);
        this.scheduleEvent(this.timerObject, 1, startRef.value);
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
    setCategoryFactor(category: any, factor: any) {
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
    /** Sets ready flag B; notifies callback(0, 0x400) when all three ready flags are set. */
    markLocalPlayerJoined() {
        let result = 1;
        this.isLocalPlayerJoined = result;
        if (this.isEpisodeLoaded !== 0 && result !== 0 && this.isMapLoaded !== 0) {
            result = this.invokeNotifyCallback(0, 0x400);
        }
        return result;
    }

    // Original: sub_43b500 at 0x43b500
    // Issues CAssignPlayerNumberControl, CAddPlayerControl ("Player") and CJoinConfirmedControl with the
    // incremented player counter.
    /** Host only: issues player-creation commands with the next player number for a session. */
    addNetworkPlayer(sessionId: any) {
        if (this.isHost !== 0) {
            let cmd07 = new CAssignPlayerNumberControl();
            this.playerCount = int16(this.playerCount + 1);
            cmd07 = cmd07.initAssignPlayerNumberControl(sessionId, this.playerCount);
            this.issueCommand(cmd07);
            let cmd02 = new CAddPlayerControl().initAddPlayerControl(this.playerCount, 0, "Player");
            this.issueCommand(cmd02);
            let cmd19 = new CJoinConfirmedControl().initJoinConfirmedControl(sessionId, this.playerCount);
            this.issueCommand(cmd19);
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b5b0 at 0x43b5b0
    /** Client only: stores the player number when the session id matches the local one. */
    assignLocalPlayerNumber(sessionId: any, playerNumber: any) {
        if (this.isHost === 0) {
            if ((this.localSessionId | 0) === (sessionId | 0)) {
                this.localPlayerNumber = int16(playerNumber);
            }
        }
        return; // the original returns a stale value here
    }

    // Original: sub_43b626 at 0x43b626
    // The command is scheduled with event code 1 at getBaseTimeInterval() * 0x384 from time 0.
    /** Schedules a CDemoTimeoutCommand for the player 0x3c*0x384 time units from time 0. */
    schedulePlayerTimeoutCommand(player: any) {
        const delay = new CPtr();
        let command = new CDemoTimeoutCommand().initDemoTimeoutCommand(this, player);

        const ticks = Math.imul(getBaseTimeInterval(), 0x384);
        const delayRef = delay.setValue(ticks);
        return this.scheduleEvent(command, 1, delayRef.field_0x0);
    }

    // Original: sub_43bff1 at 0x43bff1
    /** Returns the first list-2 object whose player number matches (16-bit), or 0. */
    findPlayerById(playerId: any) {
        const wantedId = uint16(playerId);
        const players = this.getCategoryList(2);
        let player = players.seek(4, 0);
        while (player !== 0) {
            if (uint16(player.getPlayerNumber()) === wantedId) {
                return player;
            }
            player = players.seek(5, 0);
        }
        return 0;
    }

    // Original: sub_43c052 at 0x43c052
    // The message is 0x13/6 when reasonFlag is set, else 0x13/7.
    /** Prints a left/dropped message for a live player with that id and removes it. */
    dropPlayerById(playerId: any, reasonFlag: any) {
        const kickMsg = new Int8Array(0x100);
        const leaveMsg = new Int8Array(0x100);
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
            const fmt = G.data_4a0cc0.getString(0x13, 6);
            sprintf(kickMsg, fmt, name);
            postGameMessage(1, msgParam, kickMsg);
        } else {
            const name = player.getName();
            const fmt = G.data_4a0cc0.getString(0x13, 7);
            sprintf(leaveMsg, fmt, name);
            postGameMessage(1, msgParam, leaveMsg);
        }

        return this.removePlayerAndCheckVictory(player);
    }

    // Original: sub_43c130 at 0x43c130
    /** Stores a 16-bit level into the per-category level array. */
    setCategoryLevel(category: any, level: any) {
        const level16 = int16(level);
        this.categoryLevels[category] = level16;
        return uint16(level16);
    }

    probeCellSeeThroughRadius8(xy: any) {
        if (this.isCellInMapBounds(xy) === 0) {
            return 0;
        }
        const idx = this.getCellObjectId(xy);
        const cell = this.getObjectById(idx);
        if (cell.isSeeThrough() !== 0) {
            return 1;
        }
        return 0;
    }

    probeCellSeeThroughRadius3(xy: any) {
        if (this.isCellInMapBounds(xy) === 0) {
            return 0;
        }
        const idx = this.getCellObjectId(xy);
        const cell = this.getObjectById(idx);
        if (cell.isSeeThrough() !== 0) {
            return 1;
        }
        return 0;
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

// Original: sub_43b5d8 at 0x43b5d8
// No direct call site.
/** Notifies, posts the local defeat message and removes the local player, checking victory. */
export function eliminateLocalPlayer(world: any) {
    const noPos = NO_MESSAGE_POS;
    const player = world.getLocalPlayer();
    world.invokeNotifyCallback(player, 0x1000);
    const message = G.data_4a0cc0.getString(0x13, 0);
    postGameMessage(2, noPos, message);
    const localPlayer = world.getLocalPlayer();
    return world.removePlayerAndCheckVictory(localPlayer);
}

// Original: sub_43bb25 at 0x43bb25
// No direct call site. Same spiral search as CWorld.findFreeRoadCellNearObject, with canBeEnteredBy as the
// condition.
/** Spiral search from an object for an unoccupied grid object the mobile may enter. */
export function findEnterableFreeCellNearObject(world: any, object: any, mobile: any) {
    const center = object.getPosition();
    let radius = 1;
    let negRadius = -1;
    for (;;) {
        if (!(negRadius > radius)) {
            const maxY = int16(radius + highInt16(center));
            let cellX = int16(negRadius + int16(center));
            const minY = int16(negRadius + highInt16(center));
            const maxX = int16(radius + int16(center));
            do {
                if (!(negRadius > radius)) {
                    let cellY = minY;
                    do {
                        const cell = pack16(cellX, cellY);
                        if (world.isCellInMapBounds(cell) !== 0) {
                            const candidate = world.getObjectById(world.getCellObjectId(cell));
                            if (candidate.canBeEnteredBy(mobile) !== 0 && candidate.getFirstOccupant() === 0) {
                                return candidate;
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

// Original: sub_43c300 at 0x43c300
// Called only from the CWorld destructor. Uses the CObList deleting destructor at 0x414c40.
/** Destroys the world's 16 embedded CObList elements. */
export function destroyWorldObListArray(obLists: any) {
    crtVecDtor(obLists, 0x14, 0x10, 0x414c40);
    return; // the original returns a stale value here
}
