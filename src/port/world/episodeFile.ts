// CWorld's episode loading: parsing an .epi file into the map, players, victory conditions, units and
// alliances of a single-player episode. The braced text sections of the same file (SUCCESSTEXT, ...) are read by
// episode.ts.
// <imports>
import { int16, uint16 } from "../../runtime/mem.ts";
import {
    CAddEpisodePlayerControl, CBusinessCountCondition, CBusinessesInAreaCondition, CCadillac,
    CCaptureInDistrictCondition, CCharacter, CLastPlayerStandingCondition, CLocalPlayerDeadCondition, CMapSetupControl,
    CMarketShareCondition, CNetIncomeCondition, CReachLocationCondition, CRecruitUnitTypeCondition,
    CUnitTypeBelowCountCondition, CUnitTypeEliminatedCondition, PLAYER_KIND
} from "../classes.ts";
import { format } from "../crt.ts";
import { EPISODE_FILE_NAMES } from "../gameData.ts";
import { TextFile } from "../gameFiles.ts";
import { LIST_OP, RELATION, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { appendErrorLog } from "../textLog.ts";
import { packPos } from "./pos.ts";
// </imports>
import type { CPlayer, CWorld } from "../classes.ts";
import type { ScanResult } from "../crt.ts";

/**
 * The victory condition types of the episode file's VCOND lines (parseEpisodeFile).
 *
 * A new type needs a case in parseVictoryConditionLines: an unknown type reads no fields, so the line's next field is
 * read as the next label. No section matches it, so the rest of the file is skipped without an error and the episode
 * loads without its later VCOND, UNIT, ALLIANCE and BRIBEADVANCE lines. A line with an extra field does the same.
 */
const VCOND_TYPE = {
    /** CNetIncomeCondition. */
    NET_INCOME: 1,
    /** CBusinessCountCondition. */
    BUSINESS_COUNT: 2,
    /** CUnitTypeEliminatedCondition. */
    UNIT_TYPE_ELIMINATED: 3,
    /** CRecruitUnitTypeCondition. */
    RECRUIT_UNIT_TYPE: 4,
    /** CMarketShareCondition. */
    MARKET_SHARE: 5,
    /** CCaptureInDistrictCondition. */
    CAPTURE_IN_DISTRICT: 6,
    /** CReachLocationCondition. */
    REACH_LOCATION: 7,
    /** CBusinessesInAreaCondition. */
    BUSINESSES_IN_AREA: 8,
    /** CUnitTypeBelowCountCondition. */
    UNIT_TYPE_BELOW_COUNT: 9,
} as const;

// Original: sub_43c2b1 at 0x43c2b1
/**
 * Stores episode index and loads its episode\epN.epi file.
 *
 * The second argument is never read. The episode file names are EPISODE_FILE_NAMES.
 */
export function loadEpisode(world: CWorld, episode: number, unused: string | 0): 0 | 1 {
    world.isRandomStart = 0;
    const epIndex = int16(episode);
    world.episodeIndex = epIndex;
    return parseEpisodeFile(world, EPISODE_FILE_NAMES[epIndex]);
}

// Original: sub_43c2e3 at 0x43c2e3
/** Stores the episode RANDOM flag selecting random vs first-free start positions. */
function setRandomStartPositions(world: CWorld, randomFlag: number) {
    const flag = int16(randomFlag);
    world.isRandomStart = flag;
}

// Original: sub_467050 at 0x467050
/** Returns the first player in WORLD_LIST.PLAYERS whose episode-file id equals episodeId, or 0. */
function findPlayerByEpisodeId(world: CWorld, episodeId: number) {
    const wantedId = uint16(episodeId);
    const players = world.getCategoryList(WORLD_LIST.PLAYERS);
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

// The episode file being parsed and the section label last read (kept when a read finds none: that only happens at the
// end of the file). parseEpisodeFile and its section parsers share it.
interface EpisodeReader {
    file: TextFile;
    word: string;
}

/** Reads the next word with format; the last label when the read finds none. */
function readWord(reader: EpisodeReader, format: " %s \n " | " %s " | "%s "): string {
    return reader.file.scanValues(format).values[0] ?? reader.word;
}

/** A parse error: logs it and closes the file. */
function failParse(reader: EpisodeReader, message: string, lineNumber: number) {
    appendErrorLog(message, lineNumber);
    reader.file.close();
}

// Original: sub_4670a5 at 0x4670a5
/**
 * Parses an .epi episode file (funds, map, players, vconds, units, alliances); 1 on success.
 *
 * Sections: EPI_VER10, FUNDS, MAP, RANDOM, PLAYER*, VCOND*, UNIT*, ALLIANCE*, BRIBEADVANCE*, each read by its own
 * parser below, in this order; a parser returns false after an error. Errors are written to the error log.
 * The original reads each "%d" field into a 16-bit stack variable, so its high half spills into the next
 * variable; the values its callees see are the low words, and point arguments are two of them packed.
 * Original bug: a field a scan leaves unassigned is stack garbage in the original; it reads as 0 here. Every scan of
 * every shipped episode file assigns all its fields.
 */
function parseEpisodeFile(world: CWorld, fileName: string): 0 | 1 {
    const epFile = TextFile.open(fileName);
    if (epFile === null) {
        appendErrorLog("Couldn't open episode file.", 38);
        return 0;
    }
    const reader: EpisodeReader = { file: epFile, word: "" };
    if (!parseEpisodeHeader(world, reader)) {
        return 0;
    }
    if (!parsePlayerLines(world, reader)) {
        return 0;
    }
    if (!parseVictoryConditionLines(world, reader)) {
        return 0;
    }
    if (!parseUnitLines(world, reader)) {
        return 0;
    }
    if (!parseAllianceLines(world, reader)) {
        return 0;
    }
    if (!parseBribeAdvanceLines(world, reader)) {
        return 0;
    }
    epFile.close();
    world.addVictoryCondition(new CLastPlayerStandingCondition().initLastPlayerStandingCondition());
    world.addVictoryCondition(new CLocalPlayerDeadCondition().initLocalPlayerDeadCondition());
    world.markEpisodeLoaded();
    return 1;
}

/**
 * Parses EPI_VER10, FUNDS <money>, MAP <map file> (issues the CMapSetupControl), RANDOM <flag>; then reads the next
 * label.
 *
 * Split from: parseEpisodeFile (sub_4670a5).
 */
function parseEpisodeHeader(world: CWorld, reader: EpisodeReader): boolean {
    const epFile = reader.file;
    reader.word = readWord(reader, " %s \n ");
    if (reader.word !== "EPI_VER10") {
        failParse(reader, "Unknown episode file version.", 46);
        return false;
    }
    // Each assignment narrows fields to the values of its format.
    let fields: ScanResult<" %s %ld \n " | " %s %s \n " | " %s %d \n ">["values"] = epFile.scanValues(" %s %ld \n ").values;
    reader.word = fields[0] ?? reader.word;
    const funds = fields[1] ?? 0;
    if (reader.word !== "FUNDS") {
        failParse(reader, "Funds label missing.", 55);
        return false;
    }
    fields = epFile.scanValues(" %s %s \n ").values;
    reader.word = fields[0] ?? reader.word;
    const mapName = fields[1] ?? "";
    if (reader.word !== "MAP") {
        failParse(reader, "Map label missing.", 64);
        return false;
    }
    const mapControl = new CMapSetupControl().initMapSetupControl(world, funds, 0);
    if (!mapControl.loadMapFile(format("Maps\\%s", mapName))) {
        failParse(reader, "World creation failed! Episode map!", 73);
        return false;
    }
    world.issueCommand(mapControl);
    fields = epFile.scanValues(" %s %d \n ").values;
    reader.word = fields[0] ?? reader.word;
    const randomStart = fields[1] ?? 0;
    if (reader.word !== "RANDOM") {
        failParse(reader, "Random label missing.", 83);
        return false;
    }
    setRandomStartPositions(world, randomStart);
    reader.word = readWord(reader, " %s ");
    return true;
}

/**
 * Parses the PLAYER <episode id> <AI level, 0 = human> <starts with an HQ> <name> lines.
 *
 * Split from: parseEpisodeFile (sub_4670a5).
 */
function parsePlayerLines(world: CWorld, reader: EpisodeReader): boolean {
    const epFile = reader.file;
    while (reader.word === "PLAYER" && !epFile.eof) {
        const player = epFile.scanValues(" %d %d %d %[^\n] \n");
        if (player.count !== 4) {
            failParse(reader, "Syntax error in player desc.", 97);
            return false;
        }
        const [episodeId, aiLevel, startsWithHq, name] = player.values;
        const kind = int16(aiLevel) === 0 ? PLAYER_KIND.LOCAL_HUMAN : PLAYER_KIND.AI;
        // Every episode player gets player id 1, as in the original, and carries its episode id (setEpisodeId). So
        // CAddEpisodePlayerControl.onTimerEvent makes every line this machine's player (CLocalPlayer or CAIPlayer)
        // when the local player number is 1, and a plain CPlayer otherwise; its Original bug note covers an AI line
        // in that second case.
        const control = new CAddEpisodePlayerControl().initAddEpisodePlayerControl(1, kind, name, int16(startsWithHq), aiLevel, episodeId);
        world.issueCommand(control);
        // (The original's format here lacks the leading space of the other section reads.)
        reader.word = readWord(reader, "%s ");
    }
    return true;
}

/**
 * Parses the VCOND <type> <player id> <type-specific fields> lines: one victory condition each (VCOND_TYPE).
 *
 * Split from: parseEpisodeFile (sub_4670a5), where it is an if / else-if chain on the type.
 */
function parseVictoryConditionLines(world: CWorld, reader: EpisodeReader): boolean {
    const epFile = reader.file;
    while (reader.word === "VCOND" && !epFile.eof) {
        const condType = int16(epFile.scanValues(" %d ").values[0] ?? 0);
        // No default, as in the original: an unknown type skips the rest of the file (see VCOND_TYPE).
        switch (condType) {
            case VCOND_TYPE.NET_INCOME: {
                const [playerId = 0, income = 0] = epFile.scanValues(" %d %ld ").values;
                const condition = new CNetIncomeCondition();
                world.addVictoryCondition(condition.initNetIncomeCondition(findPlayerByEpisodeId(world, playerId), income));
                break;
            }
            case VCOND_TYPE.BUSINESS_COUNT: {
                const [playerId = 0, count = 0, kind = 0] = epFile.scanValues(" %d %d %d ").values;
                const condition = new CBusinessCountCondition();
                world.addVictoryCondition(condition.initBusinessCountCondition(findPlayerByEpisodeId(world, playerId), count, int16(kind)));
                break;
            }
            case VCOND_TYPE.UNIT_TYPE_ELIMINATED: {
                const [playerId = 0, unitType = 0] = epFile.scanValues(" %d %d ").values;
                const condition = new CUnitTypeEliminatedCondition();
                world.addVictoryCondition(condition.initUnitTypeEliminatedCondition(findPlayerByEpisodeId(world, playerId), int16(unitType)));
                break;
            }
            case VCOND_TYPE.RECRUIT_UNIT_TYPE: {
                const [playerId = 0, unitType = 0] = epFile.scanValues(" %d %d ").values;
                const condition = new CRecruitUnitTypeCondition();
                world.addVictoryCondition(condition.initRecruitUnitTypeCondition(findPlayerByEpisodeId(world, playerId), int16(unitType)));
                break;
            }
            case VCOND_TYPE.MARKET_SHARE: {
                const vcond = epFile.scanValues(" %d %f %d ");
                if (vcond.count !== 3) {
                    failParse(reader, "Syntax error in vcond 5", 153);
                    return false;
                }
                const [playerId, share, kind] = vcond.values;
                const condition = new CMarketShareCondition();
                world.addVictoryCondition(condition.initMarketShareCondition(findPlayerByEpisodeId(world, playerId), share, int16(kind)));
                break;
            }
            case VCOND_TYPE.CAPTURE_IN_DISTRICT: {
                const vcond = epFile.scanValues(" %d %d ");
                if (vcond.count !== 2) {
                    failParse(reader, "Syntax error in vcond 6", 165);
                    return false;
                }
                const [playerId, district] = vcond.values;
                const condition = new CCaptureInDistrictCondition();
                world.addVictoryCondition(condition.initCaptureInDistrictCondition(findPlayerByEpisodeId(world, playerId), int16(district)));
                break;
            }
            case VCOND_TYPE.REACH_LOCATION: {
                const vcond = epFile.scanValues(" %d %d %d %d %d ");
                if (vcond.count !== 5) {
                    failParse(reader, "Syntax error in vcond 7", 176);
                    return false;
                }
                const [playerId, x, y, maxDistance, unitType] = vcond.values;
                const condition = new CReachLocationCondition();
                world.addVictoryCondition(condition.initReachLocationCondition(findPlayerByEpisodeId(world, playerId), packPos(x, y),
                    int16(maxDistance), int16(unitType)));
                break;
            }
            case VCOND_TYPE.BUSINESSES_IN_AREA: {
                const vcond = epFile.scanValues(" %d %d %d %d %d %d %d ");
                if (vcond.count !== 7) {
                    failParse(reader, "Syntax error in vcond 8", 191);
                    return false;
                }
                const [playerId, minX, minY, maxX, maxY, kind, count] = vcond.values;
                const condition = new CBusinessesInAreaCondition();
                world.addVictoryCondition(condition.initBusinessesInAreaCondition(findPlayerByEpisodeId(world, playerId), packPos(minX, minY),
                    packPos(maxX, maxY), int16(kind), count));
                break;
            }
            case VCOND_TYPE.UNIT_TYPE_BELOW_COUNT: {
                const vcond = epFile.scanValues(" %d %d %d ");
                if (vcond.count !== 3) {
                    failParse(reader, "Syntax error in vcond 9", 207);
                    return false;
                }
                const [playerId, unitType, count] = vcond.values;
                const condition = new CUnitTypeBelowCountCondition();
                world.addVictoryCondition(condition.initUnitTypeBelowCountCondition(findPlayerByEpisodeId(world, playerId), int16(unitType), count));
                break;
            }
        }
        reader.word = readWord(reader, " %s ");
    }
    return true;
}

/**
 * Parses the UNIT <type> <player id> <x> <y> <paid> <AI control disabled> [name] lines; a Cadillac comes with four
 * thompson men as passengers.
 *
 * Split from: parseEpisodeFile (sub_4670a5).
 */
function parseUnitLines(world: CWorld, reader: EpisodeReader): boolean {
    const epFile = reader.file;
    while (reader.word === "UNIT" && !epFile.eof) {
        const unit = epFile.scanValues(" %d %d %d %d %d %d");
        if (unit.count !== 6) {
            failParse(reader, "Syntax error in unit desc.", 225);
            return false;
        }
        const [unitType, playerId, x, y, paid, aiControlDisabled] = unit.values;
        let created;
        if (int16(unitType) === UNIT_TYPE.CADILLAC) {
            const car = new CCadillac();
            const owner = findPlayerByEpisodeId(world, playerId) as CPlayer;   // the episode file names an existing player
            car.initCadillac(world, world.findFreeRoadCellNearXY(x, y), owner);
            if (int16(paid) === 0) {
                car.setSalary(0);
            }
            car.setAiControlDisabled(aiControlDisabled);
            world.registerObject(car);
            for (let i = 0; i < 4; i++) {
                const passenger = new CCharacter();
                const owner = findPlayerByEpisodeId(world, playerId) as CPlayer;   // the episode file names an existing player
                passenger.initCharacter(world, world.findFreeRoadCellNearXY(x, y), UNIT_TYPE.THOMPSON_MAN, owner);
                if (int16(paid) === 0) {
                    passenger.setSalary(0);
                }
                passenger.setAiControlDisabled(1);
                world.registerObject(passenger);
                car.boardPassenger(passenger);
            }
            created = car;
        } else {
            const character = new CCharacter();
            const owner = findPlayerByEpisodeId(world, playerId) as CPlayer;   // the episode file names an existing player
            character.initCharacter(world, world.findFreeRoadCellNearXY(x, y), int16(unitType), owner);
            if (int16(paid) === 0) {
                character.setSalary(0);
            }
            character.setAiControlDisabled(aiControlDisabled);
            world.registerObject(character);
            created = character;
        }
        // Original bug: the original reads the name into a 0x100-byte buffer, which a longer name overflows.
        const name = epFile.scanValues("%*[ ]%[^\n] \n");
        if (name.count > 0) {
            created.setUnitName(name.values[0]!);   // count 1: the name was read
        }
        reader.word = readWord(reader, " %s ");
    }
    return true;
}

/**
 * Parses the ALLIANCE <player id> <player id> lines.
 *
 * Split from: parseEpisodeFile (sub_4670a5).
 */
function parseAllianceLines(world: CWorld, reader: EpisodeReader): boolean {
    const epFile = reader.file;
    while (reader.word === "ALLIANCE" && !epFile.eof) {
        const alliance = epFile.scanValues(" %d %d ");
        if (alliance.count !== 2) {
            failParse(reader, "Syntax error in alliance desc.", 267);
            return false;
        }
        const first = findPlayerByEpisodeId(world, alliance.values[0]);
        const second = findPlayerByEpisodeId(world, alliance.values[1]);
        if (first === 0 || second === 0) {
            failParse(reader, "Syntax error in alliance desc.", 278);
            return false;
        }
        first.setRelation(second, RELATION.ALLY);
        second.setRelation(first, RELATION.ALLY);
        reader.word = readWord(reader, " %s ");
    }
    return true;
}

/**
 * Parses the BRIBEADVANCE <player id> <body> <favour points> <bribe total> lines (body: the bribed body, an index of
 * favourPoints and bribeTotals).
 *
 * Split from: parseEpisodeFile (sub_4670a5).
 */
function parseBribeAdvanceLines(world: CWorld, reader: EpisodeReader): boolean {
    const epFile = reader.file;
    while (reader.word === "BRIBEADVANCE" && !epFile.eof) {
        const bribe = epFile.scanValues(" %d %d %f %ld ");
        if (bribe.count !== 4) {
            failParse(reader, "Syntax error in bribeadvance desc.", 296);
            return false;
        }
        const [playerId, body, favourPoints, bribeTotal] = bribe.values;
        const player = findPlayerByEpisodeId(world, playerId);
        if (player === 0) {
            failParse(reader, "Invalid player id in bribeadvance desc.", 306);
            return false;
        }
        player.setFavourPoints(int16(body), favourPoints);
        player.setBribeTotal(int16(body), bribeTotal);
        reader.word = readWord(reader, " %s ");
    }
    return true;
}
