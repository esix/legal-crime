// Game screen map view: cell <-> screen projection, hit testing, scrolling and zooming the view, and drawing the
// visible map blocks, selected objects, marker animation, group numbers and rubber band.
// <imports>
import { frameRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { int16, uint16 } from "../../runtime/mem.ts";
import { VK_PRIOR } from "../../runtime/winsdk.ts";
import { CTileSet } from "../classes.ts";
import { format } from "../crt.ts";
import { MAP_SPRITE } from "../hudIds.ts";
import { KIND, LIST_OP, RELATION, UNIT_TYPE } from "../ids.ts";
import { packPos, posX, posXu, posY, posYu, withPosX, withPosY } from "../world/pos.ts";
import { MAP_VIEW, TILE } from "./layout.ts";
import { ALIGN_CENTER, FONT, TEXT_COLOR, showShadowedText } from "../textStyle.ts";
import type { PackedPos } from "../world/pos.ts";
// </imports>
import type { CCharacter, CGameScreen, CMapObject, CMobileObject, CStaticObject } from "../classes.ts";
import type { Surface } from "../../host/display.ts";

// Original: sub_414a30 at 0x414a30
/**
 * Projects a packed map cell to map-space screen coordinates.
 *
 * pos is packed (x low 16 bits, y high 16 bits). (The original stores x and y through pointers and returns y.)
 */
export function cellToScreen(screen: CGameScreen, pos: PackedPos): { x: number; y: number } {
    let coord = int16(screen.world.getHalfMapWidth());
    coord = Math.imul(coord, TILE.stepX);
    const cellX = posX(pos);
    let term = Math.imul(cellX, TILE.halfWidth);
    coord = (coord + term) | 0;
    const cellY = posY(pos);
    term = Math.imul(cellY, TILE.halfWidth);
    const x = (coord - term) | 0;
    let y = cellX + cellY;
    y = Math.imul(y, TILE.halfHeight);
    y = (y + TILE.height) | 0;
    return { x, y };
}

/** Map-space (scrolled) screen coordinates to coordinates in the map view on the back buffer. */
export function viewX(screen: CGameScreen, x: number): number {
    return (((x - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
}

export function viewY(screen: CGameScreen, y: number): number {
    return (((y - screen.scrollY) | 0) + screen.mapViewTop) | 0;
}

// Original: sub_414a94 at 0x414a94
/**
 * Projects a map-space screen point to a packed map cell (x low 16 bits, y high 16 bits).
 *
 * (The original stores the cell through a pointer and returns the x quotient.)
 */
export function screenToCell(screen: CGameScreen, screenX: number, screenY: number): PackedPos {
    const halfX = (screenX / 2) | 0;
    const rowOrigin = Math.imul(int16(screen.world.getHalfMapWidth()), TILE.height);
    const cellY = (((rowOrigin + ((screenY - halfX) | 0)) | 0) / TILE.height) | 0;
    const rowStart = Math.imul(int16(cellY), TILE.height);
    const columnOrigin = Math.imul(int16(screen.world.getHalfMapWidth()), TILE.stepX);
    const cellX = (((((rowStart + ((screenX - columnOrigin) | 0)) | 0) + TILE.halfHeight) | 0) / TILE.height) | 0;
    return packPos(cellX, cellY);
}

// Original: sub_40f701 at 0x40f701
/**
 * Returns the map object under the screen point (contents too when skipContents is 0), or 0.
 *
 * Its local pos holds a packed cell coordinate (x low 16 bits, y high 16 bits).
 */
export function findObjectAtScreen(screen: CGameScreen, screenX: number, screenY: number, skipContents: number): CMapObject | 0 {
    let cellObj: CStaticObject | 0 = 0;
    let candidate: CMapObject | 0 = 0;
    let step = 0;
    const worldY = (screenY - screen.mapViewTop + screen.scrollY) | 0;
    const worldX = (screenX - screen.mapViewLeft + screen.scrollX) | 0;
    let pos = screenToCell(screen, worldX, worldY);
    if (posX(pos) < 0) {
        return cellObj;
    }
    if (posY(pos) < 0) {
        return cellObj;
    }
    if (int16(screen.world.getMapWidth()) <= posX(pos)) {
        return cellObj;
    }
    if (int16(screen.world.getMapHeight()) <= posY(pos)) {
        return cellObj;
    }
    // a cell's static object, then the mobiles in it
    let obj: CStaticObject | CMobileObject | 0 = screen.world.getStaticObjectAt(pos);
    if ((obj.getKind() | 0) === KIND.HQ && (obj.getLocalRelation() | 0) !== RELATION.UNSEEN) {
        candidate = obj;
    }
    if (obj.getKind() === KIND.BUSINESS && (obj.getLocalRelation() | 0) !== RELATION.UNSEEN) {
        candidate = obj;
    }
    cellObj = obj;
    if (skipContents === 0) {
        const occupants = obj.getOccupantList();
        obj = occupants.seek(LIST_OP.FIRST, 0);
        while (obj !== 0) {
            if ((obj.getLocalRelation() | 0) !== RELATION.UNSEEN && (obj.getKind() | 0) === KIND.CHARACTER) {
                if (((obj as CCharacter).getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
                    return obj;
                }
                candidate = obj;
            }
            obj = occupants.seek(LIST_OP.NEXT, 0);
        }
    }
    let { x: cellScreenX, y: cellScreenY } = cellToScreen(screen, pos);
    const yOffset = (cellScreenY - worldY) | 0;
    let stepX;
    if (worldX >= cellScreenX) {
        stepX = 1;
    } else {
        stepX = 0;
    }
    let stepCellObj;
    do {
        if (stepX !== 0) {
            pos = withPosX(pos, posX(pos) + 1);
        } else {
            pos = withPosY(pos, posY(pos) + 1);
        }
        stepX = (1 - stepX) | 0;
        if (screen.world.isCellInMapBounds(pos)) {
            obj = screen.world.getStaticObjectAt(pos);
            ({ x: cellScreenX, y: cellScreenY } = cellToScreen(screen, pos));
            if ((obj.getPickHeight() | 0) > ((Math.imul(step, TILE.halfHeight) + yOffset) | 0)) {
                if ((obj.getKind() | 0) === KIND.HQ && (obj.getLocalRelation() | 0) !== RELATION.UNSEEN && candidate === 0) {
                    candidate = obj;
                }
                if (obj.getKind() === KIND.BUSINESS && (obj.getLocalRelation() | 0) !== RELATION.UNSEEN && candidate === 0) {
                    candidate = obj;
                }
            }
            stepCellObj = obj;
            if (skipContents === 0) {
                const occupants = obj.getOccupantList();
                obj = occupants.seek(LIST_OP.FIRST, 0);
                while (obj !== 0) {
                    if ((obj.getPickHeight() | 0) > ((Math.imul(step, TILE.halfHeight) + yOffset) | 0)
                        && (obj.getLocalRelation() | 0) !== RELATION.UNSEEN
                        && stepCellObj.isVisible()) {
                        if ((obj.getKind() | 0) !== KIND.CHARACTER) {
                            return obj;
                        }
                        if (((obj as CCharacter).getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
                            return obj;
                        }
                        candidate = obj;
                    }
                    obj = occupants.seek(LIST_OP.NEXT, 0);
                }
            }
        }
        step = (step + 1) | 0;
    } while ((step >>> 0) < 5);
    if (candidate !== 0) {
        return candidate;
    }
    return cellObj;
}

// Original: sub_409fe7 at 0x409fe7
/**
 * Scrolls the view so the packed map cell is centred, clamped to the map.
 *
 * pos is packed (low 16 bits x, high 16 bits y). The scroll is the cell's screen position minus half the viewport,
 * clamped to [0, (W+H)*TILE.halfWidth - mapViewWidth] x [-TILE.overhang, (W+H)*TILE.halfHeight - mapViewHeight].
 */
export function centerViewOnCell(screen: CGameScreen, pos: PackedPos) {
    let { x: screenX, y: screenY } = cellToScreen(screen, pos);
    screenX = (screenX - ((screen.mapViewWidth / 2) | 0)) | 0;
    screenY = (screenY - ((screen.mapViewHeight / 2) | 0)) | 0;
    if (screenX < 0) {
        screenX = 0;
    }
    let limit = int16(screen.world.getMapWidth());
    limit = (limit + int16(screen.world.getMapHeight())) | 0;
    limit = Math.imul(limit, TILE.halfWidth);
    limit = (limit - screen.mapViewWidth) | 0;
    if (limit < screenX) {
        // the same expression is recomputed (both getters called again)
        limit = int16(screen.world.getMapWidth());
        limit = (limit + int16(screen.world.getMapHeight())) | 0;
        limit = Math.imul(limit, TILE.halfWidth);
        limit = (limit - screen.mapViewWidth) | 0;
        screenX = limit;
    }
    limit = (-TILE.overhang) | 0;
    if (limit > screenY) {
        screenY = limit;
    }
    limit = int16(screen.world.getMapWidth());
    limit = (limit + int16(screen.world.getMapHeight())) | 0;
    limit = Math.imul(limit, TILE.halfHeight);
    limit = (limit - screen.mapViewHeight) | 0;
    if (limit < screenY) {
        limit = int16(screen.world.getMapWidth());
        limit = (limit + int16(screen.world.getMapHeight())) | 0;
        limit = Math.imul(limit, TILE.halfHeight);
        limit = (limit - screen.mapViewHeight) | 0;
        screenY = limit;
    }
    screen.scrollX = screenX | 0;
    limit = screenY | 0;
    screen.scrollY = limit;
}

// Original: sub_413725 at 0x413725
/** Scrolls the map view by half its size in direction 0..3 (up/right/down/left), clamped. */
export function scrollViewHalfPage(screen: CGameScreen, direction: number) {
    if (direction > 3) {
        return;
    }
    switch (direction) {
        case 0: {
            const halfPage = (screen.mapViewHeight / 2) | 0;
            screen.scrollY = (screen.scrollY - halfPage) | 0;
            const minY = (-TILE.overhang) | 0;
            if (screen.scrollY < minY) {
                screen.scrollY = minY;
            }
            break;
        }
        case 1: {
            const halfPage = (screen.mapViewWidth / 2) | 0;
            screen.scrollX = (screen.scrollX + halfPage) | 0;
            let w = int16(screen.world.getMapWidth());
            let h = int16(screen.world.getMapHeight());
            let lim = (Math.imul(w + h, TILE.halfWidth) - screen.mapViewWidth) | 0;
            if (lim < screen.scrollX) {
                w = int16(screen.world.getMapWidth());
                h = int16(screen.world.getMapHeight());
                lim = (Math.imul(w + h, TILE.halfWidth) - screen.mapViewWidth) | 0;
                screen.scrollX = lim;
            }
            break;
        }
        case 2: {
            const halfPage = (screen.mapViewHeight / 2) | 0;
            screen.scrollY = (screen.scrollY + halfPage) | 0;
            let w = int16(screen.world.getMapWidth());
            let h = int16(screen.world.getMapHeight());
            let lim = (Math.imul(w + h, TILE.halfHeight) - screen.mapViewHeight) | 0;
            if (lim < screen.scrollY) {
                w = int16(screen.world.getMapWidth());
                h = int16(screen.world.getMapHeight());
                lim = (Math.imul(w + h, TILE.halfHeight) - screen.mapViewHeight) | 0;
                screen.scrollY = lim;
            }
            break;
        }
        case 3: {
            const halfPage = (screen.mapViewWidth / 2) | 0;
            screen.scrollX = (screen.scrollX - halfPage) | 0;
            if (screen.scrollX < 0) {
                screen.scrollX = 0;
            }
            break;
        }
    }
}

// Original: sub_4138a6 at 0x4138a6
/**
 * Resizes the map view rectangle for the view-size keys VK_PRIOR..VK_HOME.
 *
 * Only the low 16 bits of keyCode are used. The rectangle is mapViewLeft/Top/Width/Height: VK_PRIOR gives smaller
 * margins, VK_NEXT larger margins, VK_END the smallest view and VK_HOME the full view.
 */
export function zoomViewByKey(screen: CGameScreen, keyCode: number) {
    const keyIndex = uint16(keyCode) - VK_PRIOR;
    if (keyIndex > 3) {
        return;
    }
    switch (keyIndex) {
        case 0: {
            screen.mapViewLeft = (screen.mapViewLeft - MAP_VIEW.ZOOM_STEP_X) | 0;
            screen.mapViewTop = (screen.mapViewTop - MAP_VIEW.ZOOM_STEP_Y) | 0;
            screen.mapViewWidth = (MAP_VIEW.MARGIN_BASE_WIDTH - ((screen.mapViewLeft + screen.mapViewLeft) | 0)) | 0;
            screen.mapViewHeight = (MAP_VIEW.MARGIN_BASE_HEIGHT - ((screen.mapViewTop + screen.mapViewTop) | 0)) | 0;
            if (screen.mapViewLeft < 0) {
                screen.mapViewLeft = 0;
            }
            if (screen.mapViewTop < 0) {
                screen.mapViewTop = 0;
            }
            if (screen.mapViewWidth > MAP_VIEW.FULL_WIDTH) {
                screen.mapViewWidth = MAP_VIEW.FULL_WIDTH;
            }
            if (screen.mapViewHeight > MAP_VIEW.FULL_HEIGHT) {
                screen.mapViewHeight = MAP_VIEW.FULL_HEIGHT;
            }
            break;
        }
        case 1: {
            screen.mapViewLeft = (screen.mapViewLeft + MAP_VIEW.ZOOM_STEP_X) | 0;
            screen.mapViewTop = (screen.mapViewTop + MAP_VIEW.ZOOM_STEP_Y) | 0;
            screen.mapViewWidth = (MAP_VIEW.MARGIN_BASE_WIDTH - ((screen.mapViewLeft + screen.mapViewLeft) | 0)) | 0;
            screen.mapViewHeight = (MAP_VIEW.MARGIN_BASE_HEIGHT - ((screen.mapViewTop + screen.mapViewTop) | 0)) | 0;
            if (screen.mapViewLeft > MAP_VIEW.MAX_LEFT) {
                screen.mapViewLeft = MAP_VIEW.MAX_LEFT;
            }
            if (screen.mapViewTop > MAP_VIEW.MAX_TOP) {
                screen.mapViewTop = MAP_VIEW.MAX_TOP;
            }
            if (screen.mapViewWidth < MAP_VIEW.MIN_WIDTH) {
                screen.mapViewWidth = MAP_VIEW.MIN_WIDTH;
            }
            if (screen.mapViewHeight < MAP_VIEW.MIN_HEIGHT) {
                screen.mapViewHeight = MAP_VIEW.MIN_HEIGHT;
            }
            break;
        }
        case 2: {
            screen.mapViewLeft = MAP_VIEW.MAX_LEFT;
            screen.mapViewTop = MAP_VIEW.MAX_TOP;
            screen.mapViewWidth = MAP_VIEW.MIN_WIDTH;
            screen.mapViewHeight = MAP_VIEW.MIN_HEIGHT;
            break;
        }
        case 3: {
            screen.mapViewLeft = 0;
            screen.mapViewTop = 0;
            screen.mapViewWidth = MAP_VIEW.FULL_WIDTH;
            screen.mapViewHeight = MAP_VIEW.FULL_HEIGHT;
            break;
        }
    }
}

/**
 * Where to draw on a map object: its cell's point in the map view, moved by the object's offset inside the cell and by
 * mobileDy (a mobile object) or staticDy (any other object).
 */
function objectDrawPoint(screen: CGameScreen, object: CMapObject, mobileDy: number, staticDy: number) {
    const { x, y } = cellToScreen(screen, object.getPosition());
    const drawY = viewY(screen, y);
    const drawX = viewX(screen, x);
    let dx = 0;
    let dy = staticDy;
    if (object.isMobileObject()) {
        const offset = (object as CMobileObject).getDrawOffset(1);
        dx = offset.dx;
        dy = (offset.dy + mobileDy) | 0;
    }
    return { x: (drawX + dx) | 0, y: (drawY + dy) | 0 };
}

/**
 * Draws the visible map blocks, walking the cells diagonally from the top right.
 *
 * Split from: drawMapView (sub_40b914), part 1.
 */
function drawMapCells(screen: CGameScreen) {
    let stepX = 0;
    const viewTopY = screen.scrollY;
    const viewBottomY = (viewTopY + screen.mapViewHeight) | 0;
    const bottomRowY = (viewBottomY + ((TILE.halfHeight - (viewBottomY % TILE.halfHeight)) | 0)) | 0;
    const endY = (bottomRowY + TILE.overhang) | 0;
    const viewLeftX = screen.scrollX;
    const viewRightX = (viewLeftX + screen.mapViewWidth) | 0;
    const halfTileW = (TILE.width / 2) | 0;
    const startX = (viewRightX + ((halfTileW - (viewRightX % halfTileW)) | 0)) | 0;
    const endX = (((viewLeftX - (viewLeftX % TILE.stepX)) | 0) - TILE.stepX) | 0;
    const startY = (((viewTopY - (viewTopY % TILE.halfHeight)) | 0) - TILE.height) | 0;
    let cellScreenY = startY;
    let cellScreenX = 0;
    // packed map cell (x | y<<16)
    let rowPos = 0;
    rowPos = screenToCell(screen, startX, startY);
    while (cellScreenY <= endY) {
        let pos = rowPos;
        if (stepX === 0) {
            rowPos = withPosX(rowPos, posXu(rowPos) + 1);
        } else {
            rowPos = withPosY(rowPos, posYu(rowPos) + 1);
        }
        stepX ^= 1;
        ({ x: cellScreenX, y: cellScreenY } = cellToScreen(screen, pos));
        let drawY = viewY(screen, cellScreenY);
        let drawX = viewX(screen, cellScreenX);
        while (cellScreenX >= endX) {
            if (screen.world.isCellInMapBounds(pos)) {
                const cellObj = screen.world.getStaticObjectAt(pos);
                cellObj.draw(screen.sprites as CTileSet, drawX, drawY, pos, screen.isAnimFrameDue);
            }
            const tileStepX = TILE.stepX;
            cellScreenX = (cellScreenX - tileStepX) | 0;
            drawX = (drawX - tileStepX) | 0;
            pos = withPosX(pos, posXu(pos) - 1);
            pos = withPosY(pos, posYu(pos) + 1);
        }
        cellScreenY = (cellScreenY + TILE.halfHeight) | 0;
    }
}

/**
 * Draws the markers of the selected objects.
 *
 * Split from: drawMapView (sub_40b914), part 2.
 */
function drawSelectionMarkers(screen: CGameScreen) {
    const selList = screen.selectionList;
    for (let selected = selList.seek(LIST_OP.FIRST, 0); selected !== 0; selected = selList.seek(LIST_OP.NEXT, 0)) {
        const point = objectDrawPoint(screen, selected, -1, 2);
        selected.drawSelectionMarker(screen.sprites as CTileSet, point.x, point.y, screen.isAnimFrameDue);
    }
}

/**
 * Draws one frame of the animation on the order's target, until it has played once.
 *
 * Split from: drawMapView (sub_40b914), part 3.
 */
function drawOrderTargetMarker(screen: CGameScreen) {
    const marked = screen.markedObject;
    if (marked !== 0) {
        const point = objectDrawPoint(screen, marked, -2, 1);
        (screen.sprites as CTileSet).drawSprite(MAP_SPRITE.ORDER_TARGET_MARKER, point.x, point.y,
            screen.markerAnimFrame);
        screen.markerAnimFrame = (screen.markerAnimFrame + 1) | 0;
        if (!((screen.sprites as CTileSet).getTileFrameCount(MAP_SPRITE.ORDER_TARGET_MARKER) >
            screen.markerAnimFrame)) {
            screen.markerAnimFrame = 0;
            screen.markedObject = 0;
        }
    }
}

/**
 * Draws the selected group's number above each of its objects that is well inside the view.
 *
 * Split from: drawMapView (sub_40b914), part 4.
 */
function drawGroupNumbers(screen: CGameScreen) {
    const groupNum = screen.selectedGroupNumber;
    if (groupNum >= 0) {
        const numText = format("%ld", groupNum);
        const groupList = screen.selectionList;
        for (let selected = groupList.seek(LIST_OP.FIRST, 0); selected !== 0;
            selected = groupList.seek(LIST_OP.NEXT, 0)) {
            const label = objectDrawPoint(screen, selected, -8, 0);
            if (((label.x - 15) | 0) > screen.mapViewLeft &&
                ((label.x + 15) | 0) < ((screen.mapViewLeft + screen.mapViewWidth) | 0)) {
                const viewTop = screen.mapViewTop;
                if (((label.y - 30) | 0) > viewTop && label.y < ((viewTop + screen.mapViewHeight) | 0)) {
                    showShadowedText(numText, label.x, (label.y - 20) | 0, 25,
                        FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN + ALIGN_CENTER);
                }
            }
        }
    }
}

/**
 * Draws the rubber-band rectangle while it is dragged.
 *
 * Split from: drawMapView (sub_40b914), part 5.
 */
function drawRubberBand(screen: CGameScreen, backBuf: Surface) {
    if (screen.rubberBandState === 2) {
        let left, top, right, bottom;
        if (screen.rubberBandStartX > screen.rubberBandEndX) {
            right = screen.rubberBandStartX;
            left = screen.rubberBandEndX;
        } else {
            left = screen.rubberBandStartX;
            right = screen.rubberBandEndX;
        }
        if (screen.rubberBandStartY > screen.rubberBandEndY) {
            bottom = screen.rubberBandStartY;
            top = screen.rubberBandEndY;
        } else {
            top = screen.rubberBandStartY;
            bottom = screen.rubberBandEndY;
        }
        // white frame with a black frame just inside it
        frameRect(backBuf, left, top, right, bottom, 0xffffff);
        frameRect(backBuf, (left + 1) | 0, (top + 1) | 0, (right - 1) | 0, (bottom - 1) | 0, 0x000000);
    }
}

// Original: sub_40b914 at 0x40b914
/**
 * Draws visible map blocks, selected objects, marker animation, group numbers and rubber band.
 *
 * The blocks are drawn with their world objects, in a diagonal walk; the selected objects are those of the selection
 * list; the marker is MAP_SPRITE.ORDER_TARGET_MARKER; a group number is drawn above a selected unit.
 */
export function drawMapView(screen: CGameScreen) {
    const backBuf = G.app.getBackBuffer() as Surface;
    const clipTop = screen.mapViewTop;
    const clipBottom = (clipTop + screen.mapViewHeight) | 0;
    const clipLeft = screen.mapViewLeft;
    const clipRight = (clipLeft + screen.mapViewWidth) | 0;
    (screen.sprites as CTileSet).setClipRect(clipLeft, clipTop, clipRight, clipBottom);
    drawMapCells(screen);
    drawSelectionMarkers(screen);
    drawOrderTargetMarker(screen);
    drawGroupNumbers(screen);
    drawRubberBand(screen, backBuf);
}
