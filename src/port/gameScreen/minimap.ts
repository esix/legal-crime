// Game screen minimap: the terrain is rendered once into minimapSurface (at full or half scale, depending on
// the map size) and blitted; the live objects and the viewport frame are plotted over it every frame.
// The minimap is drawn pixel by pixel into an RGBA copy of the surface rectangle (PixelRect) with x/y coordinates.
// <imports>
import { rgbaFromRgb565 } from "../../host/colors.ts";
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
import { CTileSet, Rect } from "../classes.ts";
import { KIND, LIST_OP, RELATION, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { packPos, posX, posY } from "../world/pos.ts";
import { HUD, TILE } from "./layout.ts";
// </imports>
import type { CCharacter, CGameScreen, CLocalPlayer, CMapObject, CStaticObject, CWorld } from "../classes.ts";
import type { PixelRect, Surface } from "../../host/display.ts";

// Original: sub_40dd60 at 0x40dd60
/**
 * Renders the minimap terrain once into minimapSurface, blits it, then plots live objects and the viewport.
 *
 * Toggles G.blinkPhase each call; it makes flashing objects blink. The terrain is rendered into the off-screen surface
 * once; the live layer is drawn straight into the back buffer. A map whose diamond (width + height pixels across) does
 * not fit the 200 x 200 minimap is drawn at half scale, or not at all when even the half-scale diamond does not fit.
 */
export function drawMinimap(screen: CGameScreen) {
    const backBuf = G.app.getBackBuffer() as Surface;
    (screen.sprites as CTileSet).setClipRect(HUD.minimap.left, HUD.minimap.top, HUD.minimap.right, HUD.minimap.bottom);
    const mapWidth = int16(screen.world.getMapWidth());
    const mapHeight = int16(screen.world.getMapHeight());
    const mapSpan = mapWidth + mapHeight;
    const halfMapSpan = Math.trunc(mapSpan / 2);
    if (screen.isMinimapTerrainReady === 0) {
        const terrain = (screen.minimapSurface as Surface).readPixels(0, 0, 200, 200);
        if (mapSpan > terrain.width || mapSpan > terrain.height) {
            if (halfMapSpan <= terrain.width && halfMapSpan <= terrain.height) {
                renderMinimapTerrainHalfScale(screen, terrain);
            }
        } else {
            renderMinimapTerrain(screen, terrain);
        }
        terrain.commit();
        screen.isMinimapTerrainReady = 1;
    }
    const srcRect = new Rect();
    srcRect.left = 0;
    srcRect.top = 0;
    srcRect.right = 200;
    srcRect.bottom = 200;
    backBuf.drawSurface(screen.minimapSurface, srcRect, HUD.minimap.left, HUD.minimap.top);
    // the minimap area of the back buffer
    const left = HUD.minimap.left;
    const top = HUD.minimap.top;
    const live = backBuf.readPixels(left, top, (HUD.minimap.right - left) | 0, (HUD.minimap.bottom - top) | 0);
    if (live.width < mapSpan || live.height < mapSpan) {
        if (halfMapSpan <= live.width && halfMapSpan <= live.height) {
            plotMinimapObjectsHalfScale(screen, live);
        }
    } else {
        plotMinimapObjects(screen, live);
    }
    live.commit();
    const value = (1 - G.blinkPhase) | 0;
    G.blinkPhase = value;
}

// Original: sub_40df43 at 0x40df43
/**
 * Draws map cells into the minimap pixels at half scale (two cells per pixel).
 *
 * The map is drawn as a diamond: each pixel covers a pair of cells (cellX, cellY) and (cellX + 1, cellY). Grey =
 * KIND.ROAD, blue = KIND.POLICE_STATION, silver = everything else; a cell that is not visible (fogged) gets every other
 * pixel of its row in the fog colour G.fogColor. Row `row` of the diamond is pixel row originY + row. The upper rows
 * (row < mapHeight / 2) walk the diagonal starting at cell (0, 2 * row); the lower rows start at cell (2 * row -
 * (mapHeight - 1), mapWidth - 1).
 */
export function renderMinimapTerrainHalfScale(screen: CGameScreen, pixels: PixelRect) {
    const colors = Array.from(screen.colorTable, rgbaFromRgb565);
    const fogColor = rgbaFromRgb565(G.fogColor);
    const mapWidth = int16(screen.world.getMapWidth());
    const mapHeight = int16(screen.world.getMapHeight());
    const mapSpan = Math.trunc((mapWidth + mapHeight) / 2);
    const originX = Math.trunc((pixels.width - mapSpan) / 2);
    const originY = Math.trunc((pixels.height - mapSpan) / 2);
    const halfSpan = Math.trunc(mapSpan / 2);
    const halfHeight = Math.trunc(mapHeight / 2);
    // Plots the pixel for the cell pair at (cellX, cellY); oddStep is the row-position parity the fog pattern uses.
    const plotCellPair = (x: number, y: number, cellX: number, cellY: number, oddStep: boolean) => {
        let cellObj: CStaticObject | 0;
        let kind;
        if (screen.world.isCellInMapBounds(packPos(cellX, cellY))) {
            cellObj = screen.world.getStaticObjectAt(packPos(cellX, cellY));
            kind = cellObj.getKind();
        } else {
            cellObj = 0;
            kind = KIND.ROAD;
        }
        const nextX = (cellX + 1) & 0xffff;
        if (screen.world.isCellInMapBounds(packPos(nextX, cellY))) {
            const nextObj = screen.world.getStaticObjectAt(packPos(nextX, cellY));
            if (!cellObj) {
                cellObj = nextObj;
            }
            if (nextObj.getKind() !== KIND.ROAD && kind !== KIND.POLICE_STATION) {
                kind = nextObj.getKind();
                cellObj = nextObj;
            }
        }
        if (!cellObj) {
            return;
        }
        if (kind === KIND.ROAD) {
            pixels.set(x, y, cellObj.isVisible() || oddStep ? colors[5] : fogColor);
        } else if (kind === KIND.POLICE_STATION) {
            pixels.set(x, y, colors[4]);
        } else {
            pixels.set(x, y, cellObj.isVisible() || oddStep ? colors[1] : fogColor);
        }
    };
    for (let row = 0; row < mapSpan; row++) {
        const y = originY + row;
        if (halfHeight > row) {
            // steps -1 .. 2 * row
            let x = originX + halfSpan - row;
            let cellX = 0;
            let cellY = (row * 2) & 0xffff;
            for (let step = -1; step <= row * 2; step++) {
                plotCellPair(x, y, cellX, cellY, step % 2 !== 0);
                cellX = (cellX + 1) & 0xffff;
                cellY = (cellY - 1) & 0xffff;
                x++;
            }
        } else {
            let x = originX + row - (halfHeight - 1);
            let cellX = (row * 2 - (mapHeight - 1)) & 0xffff;      // only the low 16 bits are kept
            let cellY = (mapWidth - 1) & 0xffff;
            const rowLength = (mapSpan - row) * 2;
            for (let step = 0; step < rowLength; step++) {
                plotCellPair(x, y, cellX, cellY, step % 2 !== 0);
                cellX = (cellX + 1) & 0xffff;
                cellY = (cellY - 1) & 0xffff;
                x++;
            }
        }
    }
}

// Original: sub_40e378 at 0x40e378
/**
 * Draws map cells into the minimap pixels at full scale (map fits the rect).
 *
 * The map is drawn as a diamond, one cell per two horizontal pixels. Grey = KIND.ROAD, blue = KIND.POLICE_STATION,
 * silver = everything else; the right pixel of a cell that is not visible (fogged) is the fog colour G.fogColor (police
 * station cells are never fogged). Row `row` of the diamond is pixel row originY + row. The upper rows (row <
 * mapHeight) walk the diagonal starting at cell (0, row); the lower rows start at cell (row - (mapHeight - 1), mapWidth
 * - 1).
 */
export function renderMinimapTerrain(screen: CGameScreen, pixels: PixelRect) {
    const colors = Array.from(screen.colorTable, rgbaFromRgb565);
    const fogColor = rgbaFromRgb565(G.fogColor);
    const mapWidth = int16(screen.world.getMapWidth());
    const mapHeight = int16(screen.world.getMapHeight());
    const mapSpan = mapWidth + mapHeight;
    const originX = Math.trunc((pixels.width - mapSpan) / 2);
    const originY = Math.trunc((pixels.height - mapSpan) / 2);
    const halfSpan = Math.trunc(mapSpan / 2);
    const plotCell = (x: number, y: number, cellX: number, cellY: number) => {
        const cellObject = screen.world.getStaticObjectAt(packPos(cellX, cellY));
        const kind = cellObject.getKind();
        if (kind === KIND.ROAD) {
            pixels.set(x, y, colors[5]);
            pixels.set(x + 1, y, cellObject.isVisible() ? colors[5] : fogColor);
        } else if (kind === KIND.POLICE_STATION) {
            pixels.set(x, y, colors[4]);
            pixels.set(x + 1, y, colors[4]);
        } else {
            pixels.set(x, y, colors[1]);
            pixels.set(x + 1, y, cellObject.isVisible() ? colors[1] : fogColor);
        }
    };
    for (let row = 0; row < mapSpan; row++) {
        const y = originY + row;
        if (mapHeight > row) {
            let x = originX + halfSpan - row;
            let cellX = 0;
            let cellY = row & 0xffff;
            for (let step = 0; step <= row; step++) {
                plotCell(x, y, cellX, cellY);
                cellX = (cellX + 1) & 0xffff;
                cellY = (cellY - 1) & 0xffff;
                x += 2;
            }
        } else {
            let x = originX + row - (mapHeight - 2);
            let cellX = (row - (mapHeight - 1)) & 0xffff;          // only the low 16 bits are kept
            let cellY = (mapWidth - 1) & 0xffff;
            const rowLength = mapSpan - (row + 1);
            for (let step = 0; step < rowLength; step++) {
                plotCell(x, y, cellX, cellY);
                cellX = (cellX + 1) & 0xffff;
                cellY = (cellY - 1) & 0xffff;
                x += 2;
            }
        }
    }
}

// Original: sub_40e665 at 0x40e665
/**
 * Plots the buildings and characters at half scale and draws the viewport frame into the minimap.
 *
 * One pixel per object of WORLD_LIST.BUILDINGS and CHARACTERS; the viewport frame is the scroll position and view size
 * divided by TILE.stepX, TILE.height, in colour G.minimapFrameColor.
 */
export function plotMinimapObjectsHalfScale(screen: CGameScreen, pixels: PixelRect) {
    const colors = Array.from(screen.colorTable, rgbaFromRgb565);
    const mapWidth = int16(screen.world.getMapWidth());
    const mapHeight = int16(screen.world.getMapHeight());
    const mapSpan = Math.trunc((mapWidth + mapHeight) / 2);
    const originX = Math.trunc((pixels.width - mapSpan) / 2);
    const originY = Math.trunc((pixels.height - mapSpan) / 2);
    const halfSpan = Math.trunc(mapSpan / 2);
    for (const list of [WORLD_LIST.BUILDINGS, WORLD_LIST.CHARACTERS]) {
        const objList = screen.world.getCategoryList(list);
        for (let mapObject = objList.seek(LIST_OP.FIRST, 0); mapObject !== 0;
            mapObject = objList.seek(LIST_OP.NEXT, 0)) {
            const pos = mapObject.getPosition();
            const halfCellY = Math.trunc(posY(pos) / 2);
            const halfCellX = Math.trunc(posX(pos) / 2);
            const color = list === WORLD_LIST.BUILDINGS ? minimapBuildingColor(mapObject, colors) : minimapUnitColor(mapObject as CCharacter, screen.world, colors);
            if (color !== null) {
                pixels.set(originX + halfSpan + halfCellX - halfCellY, originY + halfCellX + halfCellY, color);
            }
        }
    }
    // viewport rectangle: scroll position and view size divided by the tile step (signed division)
    const left = (((screen.scrollX / TILE.stepX) | 0) + originX) | 0;
    const top = (((screen.scrollY / TILE.height) | 0) + originY) | 0;
    const right = (((screen.mapViewWidth / TILE.stepX) | 0) + left) | 0;
    const bottom = (((screen.mapViewHeight / TILE.height) | 0) + top) | 0;
    drawMinimapViewportFrame(pixels, left, Math.max(top, 0), right, bottom, rgbaFromRgb565(G.minimapFrameColor));
}

// Original: sub_40ebd0 at 0x40ebd0
/**
 * Plots the buildings and characters at full scale and draws the viewport frame into the minimap.
 *
 * Two horizontal pixels per object of WORLD_LIST.BUILDINGS and CHARACTERS; the viewport frame is the scroll position
 * and view size divided by TILE.stepX, TILE.halfHeight (the horizontal ones doubled), in colour G.minimapFrameColor.
 */
export function plotMinimapObjects(screen: CGameScreen, pixels: PixelRect) {
    const colors = Array.from(screen.colorTable, rgbaFromRgb565);
    const mapWidth = int16(screen.world.getMapWidth());
    const mapHeight = int16(screen.world.getMapHeight());
    const mapSpan = mapWidth + mapHeight;
    const originX = Math.trunc((pixels.width - mapSpan) / 2);
    const originY = Math.trunc((pixels.height - mapSpan) / 2);
    const halfSpan = Math.trunc(mapSpan / 2);
    for (const list of [WORLD_LIST.BUILDINGS, WORLD_LIST.CHARACTERS]) {
        const objList = screen.world.getCategoryList(list);
        for (let mapObject = objList.seek(LIST_OP.FIRST, 0); mapObject !== 0;
            mapObject = objList.seek(LIST_OP.NEXT, 0)) {
            const pos = mapObject.getPosition();
            const cellX = posX(pos);
            const cellY = posY(pos);
            const color = list === WORLD_LIST.BUILDINGS ? minimapBuildingColor(mapObject, colors) : minimapUnitColor(mapObject as CCharacter, screen.world, colors);
            if (color !== null) {
                const x = originX + halfSpan - cellY + cellX;
                const y = originY + cellX + cellY;
                pixels.set(x, y, color);
                pixels.set(x + 1, y, color);
            }
        }
    }
    // viewport rectangle: scroll position and view size divided by the tile steps (signed division)
    const left = (originX + 2 * ((screen.scrollX / TILE.stepX) | 0)) | 0;
    const top = (((screen.scrollY / TILE.halfHeight) | 0) + originY) | 0;
    const right = (left + 2 * ((screen.mapViewWidth / TILE.stepX) | 0)) | 0;
    const bottom = (((screen.mapViewHeight / TILE.halfHeight) | 0) + top) | 0;
    drawMinimapViewportFrame(pixels, left, Math.max(top, 0), right, bottom, rgbaFromRgb565(G.minimapFrameColor));
}

/**
 * Minimap colour of a building (WORLD_LIST.BUILDINGS) by its relation: 0 and 4 green (4 is tested by the original but
 * never stored), 1 red, 2 yellow, 3 blue; flashing buildings are black on alternate frames (G.blinkPhase).
 *
 * null (not drawn) for relations above 4. colors is colorTable as RGBA words.
 *
 * Split from: plotMinimapObjectsHalfScale (sub_40e665) and plotMinimapObjects (sub_40ebd0), which each have a copy.
 */
function minimapBuildingColor(building: CMapObject, colors: number[]) {
    const relation = building.getLocalRelation();
    if ((relation >>> 0) > 4) {
        return null;
    }
    if (G.blinkPhase !== 0 && building.shouldFlashOnMinimap() !== 0) {
        return colors[7];
    }
    switch (relation) {
        case RELATION.ENEMY:
            return colors[2];
        case RELATION.ALLY:
            return colors[8];
        case RELATION.NO_OWNER:
            return colors[4];
        default:                                                // 0 and 4
            return colors[3];
    }
}

/**
 * Minimap colour of a unit (WORLD_LIST.CHARACTERS): visible units are coloured by owner (local player: green, or dark
 * green for a collector; nobody: cyan; another player: yellow for relation 2, red otherwise); an invisible unit is
 * drawn only when it is a cop (KIND.COP, cyan).
 *
 * Flashing units are black on alternate frames (G.blinkPhase). null = not drawn.
 *
 * Split from: plotMinimapObjectsHalfScale (sub_40e665) and plotMinimapObjects (sub_40ebd0), which each have a copy.
 */
function minimapUnitColor(unit: CCharacter, world: CWorld, colors: number[]) {
    const flashing = () => G.blinkPhase !== 0 && unit.shouldFlashOnMinimap() !== 0;
    if (unit.isVisible()) {
        if (unit.getOwner() === world.getLocalPlayer()) {
            if (flashing()) {
                return colors[7];
            }
            return unit.getUnitType() === UNIT_TYPE.COLLECTOR ? colors[9] : colors[3];
        }
        if (unit.getOwner() === 0) {
            return flashing() ? colors[7] : colors[6];
        }
        if (flashing()) {
            return colors[7];
        }
        const owner = unit.getOwner();
        return (world.getLocalPlayer() as CLocalPlayer).getRelation(owner) === RELATION.ALLY ? colors[8] : colors[2];
    }
    if (unit.getKind() !== KIND.COP) {
        return null;
    }
    return flashing() ? colors[7] : colors[6];
}

/**
 * The minimap viewport frame: top row y = top and bottom row y = bottom from x = left to right + 1, and the side
 * columns x = left and x = right + 1 for the rows in between.
 *
 * Split from: plotMinimapObjectsHalfScale (sub_40e665) and plotMinimapObjects (sub_40ebd0), which each have a copy.
 */
function drawMinimapViewportFrame(pixels: PixelRect, left: number, top: number, right: number, bottom: number, color: number) {
    for (let x = left; x < right + 2; x++) {
        pixels.set(x, top, color);
    }
    for (let y = top + 1; y < bottom; y++) {
        pixels.set(left, y, color);
        pixels.set(right + 1, y, color);
    }
    for (let x = left; x < right + 2; x++) {
        pixels.set(x, bottom, color);
    }
}
