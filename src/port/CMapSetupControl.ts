// Map setup control (base CControl): parses the map text file, then builds the city blocks and start points.
// The block records and start points are sent to the world in chunks (CMapBlockChunkControl /
// CMapStartPointChunkControl) and collected back here before the city is built.
// Original: vtable 0x475e3c, size 0x7878, factory id 1.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { getBlockTypeCount, getBlockTypeHeight, getBlockTypeWidth, stampBlockTypeGrid } from "./cityMap.ts";
import { CCityBlock, CControl, CMapBlockChunkControl, CMapStartPointChunkControl, setClass } from "./classes.ts";
import { clock, srand } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
import { FACTORY_ID, WORLD_LIST } from "./ids.ts";
import { packPos } from "./world/pos.ts";
// </imports>
import type { CGameInput, CGameObject, CGameOutput, CWorld } from "./classes.ts";

/**
 * One block of the map: the block type placed with its top-left corner at cell (x, y). An element of the record arrays
 * of CMapSetupControl and CMapBlockChunkControl (no vtable, size 0x6).
 */
export class MapBlockRecord {
    x = 0;           // +0x00 int16
    y = 0;           // +0x02 int16
    blockType = 0;   // +0x04 int16
}

/**
 * One start point of the map (cell x, y). An element of the arrays of CMapSetupControl and CMapStartPointChunkControl
 * (no vtable, size 0x4).
 */
export class MapStartPoint {
    x = 0;   // +0x00 int16
    y = 0;   // +0x02 int16
}

/**
 * Copies count records, dst[dstIndex...] = src[srcIndex...], as the original's memmove does.
 *
 * The two arrays are never the same one. A negative count is a huge unsigned size in the original, and running off
 * either array has no memory to reach: both throw (the latter as a TypeError at the first missing element).
 *
 * Helper (not an original function). The original calls memmove at each place.
 */
export function copyBlockRecords(dst: MapBlockRecord[], dstIndex: number, src: MapBlockRecord[], srcIndex: number, count: number) {
    if (count < 0) throw new Error("copyBlockRecords: negative count " + count);
    for (let k = 0; k < count; k++) {
        const to = dst[dstIndex + k], from = src[srcIndex + k];
        to.x = from.x;
        to.y = from.y;
        to.blockType = from.blockType;
    }
}

/**
 * Copies count start points, as copyBlockRecords copies block records.
 *
 * Helper (not an original function). The original calls memmove at each place.
 */
export function copyStartPoints(dst: MapStartPoint[], dstIndex: number, src: MapStartPoint[], srcIndex: number, count: number) {
    if (count < 0) throw new Error("copyStartPoints: negative count " + count);
    for (let k = 0; k < count; k++) {
        const to = dst[dstIndex + k], from = src[srcIndex + k];
        to.x = from.x;
        to.y = from.y;
    }
}

// Block records per CMapBlockChunkControl, and start points per CMapStartPointChunkControl.
const BLOCK_CHUNK_SIZE = 20;
const START_POINT_CHUNK_SIZE = 30;
// Capacities of blockRecords and startPoints: loadMapFile fails when a map reaches them.
const MAX_BLOCK_RECORDS = 5000;
const MAX_START_POINTS = 200;
// The map side (XDIM = YDIM) a map file may have.
const MIN_MAP_SIZE = 32;
const MAX_MAP_SIZE = 200;

/**
 * Calls issueChunk(first, count) for consecutive chunks of at most chunkSize of the getCount() items, in order.
 *
 * The item count is read again at each test, as the original does.
 *
 * Split from: CMapSetupControl.onAfterIssue (sub_403480), which has two copies of this loop.
 */
function issueInChunks(getCount: () => number, chunkSize: number, issueChunk: (first: number, count: number) => void) {
    let start = 0;
    if (getCount() <= start) {
        return;
    }
    do {
        const remaining = getCount() - start;
        if (remaining > chunkSize) {
            issueChunk(start, chunkSize);
            start = int16(start + chunkSize);
        } else {
            issueChunk(start, int16(getCount() - start));
            start = getCount();
        }
    } while (getCount() > start);
}

// vtable 0x475e3c
export class CMapSetupControl extends CControl {
    // The world is set before any method that reads it runs: by the constructor, by CWorld.issueCommand, or by the
    // packet reader (CGameInput_Packet.readCommand) right after the factory's default constructor, which stores 0.
    // (CMapListEntry uses a default-constructed one only to read a map file's header.)
    declare world: CWorld;
    mapHeight = 0;                                                             // +0x10 int16
    mapWidth = 0;                                                              // +0x12 int16
    randomSeed = 0;                                                            // +0x14 int16
    blockRecordCount = 0;                                                      // +0x16 int16
    // Next free blockRecords slot while chunks are appended
    blockRecordCursor = 0;                                                     // +0x18 int16
    startPointCount = 0;                                                       // +0x1a int16
    // Next free startPoints slot while chunks are appended
    startPointCursor = 0;                                                      // +0x1c int16
    // MAX_BLOCK_RECORDS (5000) entries
    blockRecords = Array.from({ length: 5000 }, () => new MapBlockRecord());   // +0x1e MapBlockRecord[5000]
    // MAX_START_POINTS (200) entries
    startPoints = Array.from({ length: 200 }, () => new MapStartPoint());      // +0x754e MapStartPoint[200]
    alliedVictoryMode = 0;                                                     // +0x7870
    startingMoney = 0;                                                         // +0x7874

    // Original: sub_403cf0 at 0x403cf0
    /**
     * Default constructor (CMapSetupControl).
     *
     * Used by the object factory.
     */
    initMapSetupControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CMapSetupControl);
        (this as CGameObject).world = 0;
        this.blockRecordCount = 0;
        this.blockRecordCursor = 0;
        this.startPointCount = 0;
        this.startPointCursor = 0;
        this.randomSeed = int16((clock() | 0) % 0x8000);
        this.alliedVictoryMode = 0;
        this.startingMoney = 0;
        return this;
    }

    // Original: sub_403d46 at 0x403d46
    /** Constructor (CMapSetupControl). */
    initMapSetupControl(world: CWorld, startingMoney: number, alliedVictoryMode: number): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CMapSetupControl);
        this.world = world;
        this.blockRecordCount = 0;
        this.blockRecordCursor = 0;
        this.startPointCount = 0;
        this.startPointCursor = 0;
        this.randomSeed = int16((clock() | 0) % 0x8000);
        this.alliedVictoryMode = alliedVictoryMode | 0;
        this.startingMoney = startingMoney | 0;
        return this;
    }

    // Original: sub_403450 at 0x403450
    getFactoryId() {
        return FACTORY_ID.MAP_SETUP;
    }

    // Original: sub_403457 at 0x403457
    /**
     * Execute.
     *
     * The event code is never read. The only Execute that returns 0: CWorld.issueCommand deletes an immediate control
     * only on a non-zero result, so this keeps the control alive as G.currentMapSetupControl.
     */
    onTimerEvent(eventCode: number) {
        srand(this.randomSeed);
        G.currentMapSetupControl = this;           // global current map setup control
        return 0;
    }

    // Original: sub_403480 at 0x403480
    /**
     * Splits the block records into CMapBlockChunkControl chunks of <= BLOCK_CHUNK_SIZE and the start points into
     * CMapStartPointChunkControl chunks of <= START_POINT_CHUNK_SIZE, and issues each chunk to the world.
     */
    onAfterIssue() {
        issueInChunks(() => this.blockRecordCount, BLOCK_CHUNK_SIZE, (first, count) => {
            let cmd = new CMapBlockChunkControl().initMapBlockChunkControl(this.blockRecords, first, count);
            this.world.issueCommand(cmd);
        });
        issueInChunks(() => this.startPointCount, START_POINT_CHUNK_SIZE, (first, count) => {
            let cmd = new CMapStartPointChunkControl().initMapStartPointChunkControl(this.startPoints, first, count);
            this.world.issueCommand(cmd);
        });
        return;
    }

    // Original: sub_403607 at 0x403607
    /**
     * Appends 6-byte block records to the block array and advances the cursor.
     *
     * count is read as int16.
     */
    appendBlockRecords(records: MapBlockRecord[], count: number) {
        // Original bug: the original can overflow blockRecords here (no bound check against MAX_BLOCK_RECORDS); the
        // port has no memory past the array, so the overwrite is not reproduced: the copy throws there.
        copyBlockRecords(this.blockRecords, this.blockRecordCursor, records, 0, int16(count));
        this.blockRecordCursor = int16(this.blockRecordCursor + int16(count));
    }

    // Original: sub_403640 at 0x403640
    /**
     * Appends start points; when all received, builds city and queues itself for deletion.
     *
     * count is read as int16.
     */
    appendStartPoints(points: MapStartPoint[], count: number) {
        // Original bug: the original can overflow startPoints here (no bound check against MAX_START_POINTS); the
        // port has no memory past the array, so the overwrite is not reproduced: the copy throws there.
        copyStartPoints(this.startPoints, this.startPointCursor, points, 0, int16(count));
        this.startPointCursor = int16(this.startPointCursor + int16(count));
        if (this.startPointCursor === this.startPointCount) {
            this.buildCity();
            this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
        }
        return;
    }

    // Original: sub_403690 at 0x403690
    /** Allocates the map grid, places start points and creates all city blocks. */
    buildCity() {
        this.world.initMapGrid(this.mapWidth, this.mapHeight);
        this.world.setStartPositions(this.startPoints, this.startPointCount);
        for (let i = 0; i < this.blockRecordCount; i++) {
            // (The original has two identical copies of this code, for i <= 0x7f and for larger i.)
            const rec = this.blockRecords[i];
            const packedPos = packPos(rec.x, rec.y);
            let block = new CCityBlock();
            block = block.initCityBlock(this.world, packedPos, rec.blockType);
            this.world.registerObject(block);
        }
        this.world.setAlliedVictoryMode(this.alliedVictoryMode);
        this.world.setStartingMoney(this.startingMoney);
        this.world.startWorldTimers();
        this.world.markMapLoaded();
        return;
    }

    // Original: sub_4037b6 at 0x4037b6
    /**
     * Parses the map text file (XDIM/YDIM, blocks, start points); returns 1 on success.
     *
     * A map file: a title line, "XDIM <n>", "YDIM <n>" (equal, 32..200), "BLOCKS" with "<x> <y> <block type>" lines
     * up to one starting with -1, then "STARTPOINTS" with "<x> <y>" lines up to one starting with -1. The blocks
     * must cover every cell, and a start point may not be on an R, F, S or G cell. Start points add to those
     * already loaded. Failure paths leave the file open, as the original does.
     * x, y and the block type are 16-bit values; a field a scan leaves unassigned keeps its value.
     * Original bug: the original's "%d" stores 32 bits into each 16-bit variable, so in a partial scan the high half
     * of x or y would land in the next variable. Not observable: every scan of every shipped map assigns all its
     * fields.
     */
    loadMapFile(fileName: string): 0 | 1 {
        const file = TextFile.open(fileName);
        this.blockRecordCount = 0;
        if (!file) {
            return 0;
        }
        file.scanValues("%*[^\n]\n");
        const [xLabel = "", width = 0] = file.scanValues("%20s %d\n").values;
        const [yLabel = "", height = 0] = file.scanValues("%20s %d\n").values;
        let x = int16(width);
        let y = int16(height);
        if (xLabel !== "XDIM" || yLabel !== "YDIM" || x !== y || x < MIN_MAP_SIZE || x > MAX_MAP_SIZE) {
            return 0;
        }
        this.mapWidth = x;
        this.mapHeight = y;
        if (file.scanValues("%20s\n").values[0] !== "BLOCKS") {
            return 0;
        }
        // The block type code of each cell, 0 where no block is.
        const cells = new Uint8Array(Math.imul(this.mapHeight, this.mapWidth) >>> 0);

        let blockType = 0;
        x = 0;
        while (x !== -1 && !file.eof) {
            const fields = file.scanValues("%d %d %d\n").values;
            x = fields[0] === undefined ? x : int16(fields[0]);
            y = fields[1] === undefined ? y : int16(fields[1]);
            blockType = fields[2] === undefined ? blockType : int16(fields[2]);
            if (x === -1) {
                break;
            }
            if (blockType >= int16(getBlockTypeCount()) || x < 0 || y < 0) {
                return 0;
            }
            if (x + int16(getBlockTypeWidth(blockType)) > this.mapWidth || y + int16(getBlockTypeHeight(blockType)) > this.mapHeight) {
                return 0;
            }
            if (!stampBlockTypeGrid(blockType, cells, this.mapWidth, this.mapHeight, x, y)) {
                return 0;
            }
            const record = this.blockRecords[this.blockRecordCount];
            record.x = x;
            record.y = y;
            record.blockType = blockType;
            this.blockRecordCount = int16(this.blockRecordCount + 1);
            if (this.blockRecordCount >= MAX_BLOCK_RECORDS) {
                return 0;
            }
        }

        if (cells.includes(0)) {
            return 0;
        }
        if (file.scanValues("%20s\n").values[0] !== "STARTPOINTS") {
            return 0;
        }

        x = 0;
        while (x !== -1 && !file.eof) {
            const fields = file.scanValues("%d %d\n").values;
            x = fields[0] === undefined ? x : int16(fields[0]);
            y = fields[1] === undefined ? y : int16(fields[1]);
            if (x === -1) {
                break;
            }
            if (x < 0 || y < 0 || x >= this.mapWidth || y >= this.mapHeight) {
                return 0;
            }
            if ("RFSG".includes(String.fromCharCode(cells[y * this.mapWidth + x]))) {
                return 0;
            }
            const point = this.startPoints[this.startPointCount];
            point.x = x;
            point.y = y;
            this.startPointCount = int16(this.startPointCount + 1);
            if (this.startPointCount >= MAX_START_POINTS) {
                return 0;
            }
        }

        if (this.startPointCount < 1) {
            return 0;
        }
        file.close();
        return 1;
    }

    // Original: sub_403c20 at 0x403c20
    /** Serializes the control: six int16 fields (randomSeed .. alliedVictoryMode), then startingMoney (int32). */
    writeToStream(stream: CGameOutput) {
        stream.writeInt16(this.randomSeed);
        stream.writeInt16(this.mapWidth);
        stream.writeInt16(this.mapHeight);
        stream.writeInt16(this.blockRecordCount);
        stream.writeInt16(this.startPointCount);
        stream.writeInt16(this.alliedVictoryMode);
        stream.writeInt32(this.startingMoney);
        return;
    }

    // Original: sub_403c80 at 0x403c80
    /** Deserializes the control (see writeToStream). */
    readFromStream(stream: CGameInput) {
        this.randomSeed = stream.readInt16();
        this.mapWidth = stream.readInt16();
        this.mapHeight = stream.readInt16();
        this.blockRecordCount = stream.readInt16();
        this.startPointCount = stream.readInt16();
        this.alliedVictoryMode = stream.readInt16();
        this.startingMoney = stream.readInt32();
    }

    // Original: sub_404af0 at 0x404af0
    /** Returns the map YDIM. */
    getMapHeight() {
        return this.mapHeight;         // the original returns only 16 defined bits
    }

    // Original: sub_404b10 at 0x404b10
    /** Returns the map XDIM. */
    getMapWidth() {
        return this.mapWidth;
    }

    // Original: sub_404b30 at 0x404b30
    /** Returns the number of start points. */
    getStartPointCount() {
        return this.startPointCount;
    }

}

