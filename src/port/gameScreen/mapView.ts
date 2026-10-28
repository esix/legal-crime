// Game screen map view: cell <-> screen projection, hit testing, scrolling and zooming the view, and drawing the
// visible map blocks, selected objects, marker animation, group numbers and rubber band.
// <imports>
import { frameRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { byteN, highInt16, highUint16, idiv32, int16, irem32, pack16, setByteN, setHi16, setLo16, ugt, uint16 } from "../../runtime/mem.ts";
import { CTileSet } from "../classes.ts";
import { format } from "../crt.ts";
import { KIND, LIST_OP, RELATION, UNIT_TYPE } from "../ids.ts";
import { drawShadowedText } from "../text.ts";
import { TILE } from "./layout.ts";
import { ALIGN_CENTER, FONT, TEXT_COLOR } from "../textStyle.ts";
// </imports>

// The selection marker sprite (an animation). TODO(r13): use P2's MAP_SPRITE (hudIds.ts).
const SELECTION_MARKER_SPRITE = 0xad3;
import type { CGameScreen, CMapObject, CMobileObject, CStaticObject } from "../classes.ts";
import type { Surface } from "../../host/display.ts";

// Original: sub_414a30 at 0x414a30
// cell is packed (x low 16 bits, y high 16 bits). (The original stores x and y through pointers and returns y.)
/** Projects a packed map cell to map-space screen coordinates. */
export function cellToScreen(screen: CGameScreen, cell: number): { x: number; y: number } {
  let coord = int16(screen.world.getHalfMapWidth());
  coord = Math.imul(coord, TILE.stepX);
  const cellX = int16(cell);
  let term = Math.imul(cellX, TILE.halfWidth);
  coord = (coord + term) | 0;
  const cellY = highInt16(cell);
  term = Math.imul(cellY, TILE.halfWidth);
  const x = (coord - term) | 0;
  let y = cellX + cellY;
  y = Math.imul(y, TILE.halfHeight);
  y = (y + TILE.height) | 0;
  return { x, y };
}

// Original: sub_414a94 at 0x414a94
// (The original stores the cell through a pointer and returns the x quotient.)
/** Projects a map-space screen point to a packed map cell (x low 16 bits, y high 16 bits). */
export function screenToCell(screen: CGameScreen, screenX: number, screenY: number): number {
  let acc = int16(screen.world.getHalfMapWidth());
  acc = Math.imul(acc, TILE.height);
  const push1 = acc;
  let diff = screenY;
  acc = screenX;
  // signed screenX / 2, truncating toward zero
  acc = ((acc - (acc >> 31)) | 0) >> 1;
  diff = (diff - acc) | 0;
  acc = push1;
  acc = (acc + diff) | 0;
  acc = idiv32(acc, TILE.height, 0x414ac7);
  const cellY = acc;
  acc = int16(acc);
  acc = Math.imul(acc, TILE.height);
  const push2 = acc;
  acc = int16(screen.world.getHalfMapWidth());
  acc = Math.imul(acc, TILE.stepX);
  diff = screenX;
  diff = (diff - acc) | 0;
  acc = push2;
  acc = (acc + diff) | 0;
  acc = (acc + TILE.halfHeight) | 0;
  const cellX = idiv32(acc, TILE.height, 0x414b01);
  return pack16(cellX, cellY);
}

// Original: sub_40f701 at 0x40f701
// Returns the map object under the screen point (skipContents == 0 also considers the objects contained in
// the cells), or 0.
// cell holds a packed cell coordinate (x low 16 bits, y high 16 bits).
/** Returns the map object under the screen point (contents too when skipContents is 0), or 0. */
export function findObjectAtScreen(screen: CGameScreen, screenX: number, screenY: number, skipContents: number) {
    let cellObj = 0;
    let candidate = 0;
    let step = 0;
    const worldY = (screenY - screen.mapViewTop + screen.scrollY) | 0;
    const worldX = (screenX - screen.mapViewLeft + screen.scrollX) | 0;
    let cell = screenToCell(screen, worldX, worldY);
    if (int16(cell) < 0) {
        return cellObj;
    }
    if (highInt16(cell) < 0) {
        return cellObj;
    }
    if (int16(screen.world.getMapWidth()) <= int16(cell)) {
        return cellObj;
    }
    if (int16(screen.world.getMapHeight()) <= highInt16(cell)) {
        return cellObj;
    }
    // any: a cell's static object, then the mobiles in it
    let obj: any = screen.world.getObjectById(screen.world.getCellObjectId(cell));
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
            if ((obj.getLocalRelation() | 0) !== RELATION.UNSEEN) {
                if ((obj.getKind() | 0) === KIND.CHARACTER) {
                    if ((obj.getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
                        return obj;
                    }
                    candidate = obj;
                }
            }
            obj = occupants.seek(LIST_OP.NEXT, 0);
        }
    }
    let { x: cellScreenX, y: cellScreenY } = cellToScreen(screen, cell);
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
            cell = setLo16(cell, int16(cell) + 1);
        } else {
            cell = setHi16(cell, highInt16(cell) + 1);
        }
        stepX = (1 - stepX) | 0;
        if (screen.world.isCellInMapBounds(cell) !== 0) {
            obj = screen.world.getObjectById(screen.world.getCellObjectId(cell));
            ({ x: cellScreenX, y: cellScreenY } = cellToScreen(screen, cell));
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
                        && stepCellObj.isVisible() !== 0) {
                        if ((obj.getKind() | 0) !== KIND.CHARACTER) {
                            return obj;
                        }
                        if ((obj.getUnitType() | 0) !== UNIT_TYPE.COLLECTOR) {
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
// cell is packed (low 16 bits x, high 16 bits y).
// Centres the view on the cell: computes the cell's screen position, subtracts half the viewport and clamps the
// scroll to [0, (W+H)*TILE.halfWidth - mapViewWidth] x [-TILE.overhang, (W+H)*TILE.halfHeight - mapViewHeight]. Returns the
// new scroll Y.
/** Scrolls the view so the packed map cell is centred, clamped to the map; returns new scroll Y. */
export function centerViewOnCell(screen: CGameScreen, cell: number) {
  let { x: screenX, y: screenY } = cellToScreen(screen, cell);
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
  return limit;
}

// Original: sub_413725 at 0x413725
// Scrolls the view by half its size: 0 = up, 1 = right, 2 = down, 3 = left, clamped to the map.
/** Scrolls the map view by half its size in direction 0..3 (up/right/down/left), clamped. */
export function scrollViewHalfPage(screen: CGameScreen, direction: number) {
  if (ugt(direction, 3)) {
    return; // the original returns a stale value here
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
  return; // the original returns a stale value here
}

// Original: sub_4138a6 at 0x4138a6
// Only the low 16 bits of keyCode are used.
// Sets the map view rectangle (mapViewLeft/Top/Width/Height) for keys 0x21..0x24.
/** Resizes the map view rectangle for view-size keys 0x21..0x24. */
export function zoomViewByKey(screen: CGameScreen, keyCode: number) {
  const keyIndex = uint16(keyCode) - 0x21;
  if (ugt(keyIndex, 3)) {
    return; // the original returns a stale value here
  }
  switch (keyIndex) {
    case 0: {
      screen.mapViewLeft = (screen.mapViewLeft + -0x28) | 0;
      screen.mapViewTop = (screen.mapViewTop + -0x14) | 0;
      screen.mapViewWidth = (0x320 - ((screen.mapViewLeft + screen.mapViewLeft) | 0)) | 0;
      screen.mapViewHeight = (0x190 - ((screen.mapViewTop + screen.mapViewTop) | 0)) | 0;
      if (screen.mapViewLeft < 0) {
        screen.mapViewLeft = 0;
      }
      if (screen.mapViewTop < 0) {
        screen.mapViewTop = 0;
      }
      if (screen.mapViewWidth > 0x320) {
        screen.mapViewWidth = 0x320;
      }
      if (screen.mapViewHeight > 0x17c) {
        screen.mapViewHeight = 0x17c;
      }
      break;
    }
    case 1: {
      screen.mapViewLeft = (screen.mapViewLeft + 0x28) | 0;
      screen.mapViewTop = (screen.mapViewTop + 0x14) | 0;
      screen.mapViewWidth = (0x320 - ((screen.mapViewLeft + screen.mapViewLeft) | 0)) | 0;
      screen.mapViewHeight = (0x190 - ((screen.mapViewTop + screen.mapViewTop) | 0)) | 0;
      if (screen.mapViewLeft > 0xc8) {
        screen.mapViewLeft = 0xc8;
      }
      if (screen.mapViewTop > 0x64) {
        screen.mapViewTop = 0x64;
      }
      if (screen.mapViewWidth < 0x190) {
        screen.mapViewWidth = 0x190;
      }
      if (screen.mapViewHeight < 0xc8) {
        screen.mapViewHeight = 0xc8;
      }
      break;
    }
    case 2: {
      screen.mapViewLeft = 0xc8;
      screen.mapViewTop = 0x64;
      screen.mapViewWidth = 0x190;
      screen.mapViewHeight = 0xc8;
      break;
    }
    case 3: {
      screen.mapViewLeft = 0;
      screen.mapViewTop = 0;
      screen.mapViewWidth = 0x320;
      screen.mapViewHeight = 0x17c;
      break;
    }
  }
  return; // the original returns a stale value here
}

// Original: sub_40b914 at 0x40b914
// Returns 0.
// Draws the visible map blocks (world objects, diagonal walk), the selection-list objects, the
// SELECTION_MARKER_SPRITE animation, the group number above selected units and the rubber-band rectangle.
/** Draws visible map blocks, selected objects, marker animation, group numbers and rubber band. */
export function drawMapView(screen: CGameScreen) {
  const backBuf = G.app.getBackBuffer() as Surface;
  const clipTop = screen.mapViewTop;
  const clipBottom = (clipTop + screen.mapViewHeight) | 0;
  const clipLeft = screen.mapViewLeft;
  const clipRight = (clipLeft + screen.mapViewWidth) | 0;
  (screen.sprites as CTileSet).setClipRect(clipLeft, clipTop, clipRight, clipBottom);
  let stepX = 0;
  const viewTopY = screen.scrollY;
  const viewBottomY = (viewTopY + screen.mapViewHeight) | 0;
  const bottomRowY = (viewBottomY + ((TILE.halfHeight - irem32(viewBottomY, TILE.halfHeight, 0x40b996)) | 0)) | 0;
  const endY = (bottomRowY + TILE.overhang) | 0;
  const viewLeftX = screen.scrollX;
  const viewRightX = (viewLeftX + screen.mapViewWidth) | 0;
  const halfTileW = (TILE.width - (TILE.width >> 31)) >> 1;
  const startX = (viewRightX + ((halfTileW - irem32(viewRightX, halfTileW, 0x40b9d1)) | 0)) | 0;
  const endX = (((viewLeftX - irem32(viewLeftX, TILE.stepX, 0x40b9df)) | 0) - TILE.stepX) | 0;
  const startY = (((viewTopY - irem32(viewTopY, TILE.halfHeight, 0x40b9fc)) | 0) - TILE.height) | 0;
  let posY = startY;
  let posX = 0;
  // packed map cell (x | y<<16)
  let rowCell = 0;
  rowCell = screenToCell(screen, startX, startY);
  if (posY <= endY) {
    do {
      let cell = rowCell;
      if (stepX === 0) {
        rowCell = setLo16(rowCell, uint16(rowCell) + 1);
      } else {
        rowCell = setHi16(rowCell, highUint16(rowCell) + 1);
      }
      // the dword only ever holds 0/1, so the low-byte xor is the dword xor
      stepX = setByteN(stepX, 0, byteN(stepX, 0) ^ 1);
      ({ x: posX, y: posY } = cellToScreen(screen, cell));
      let drawY = (((posY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
      let drawX = (((posX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
      if (posX >= endX) {
        do {
          if (screen.world.isCellInMapBounds(cell) !== 0) {
            const objectId = screen.world.getCellObjectId(cell);
            const world = screen.world;
            const cellObj = world.getObjectById(objectId) as CStaticObject;
            cellObj.draw(screen.sprites as CTileSet, drawX, drawY, cell, screen.isAnimFrameDue);
          }
          const tileStepX = TILE.stepX;
          posX = (posX - tileStepX) | 0;
          drawX = (drawX - tileStepX) | 0;
          cell = setLo16(cell, uint16(cell) - 1);
          cell = setHi16(cell, highUint16(cell) + 1);
        } while (posX >= endX);
      }
      posY = (posY + TILE.halfHeight) | 0;
    } while (posY <= endY);
  }
  // seek: 4 = first
  const selList = screen.selectionList;
  let selected = selList.seek(LIST_OP.FIRST, 0);
  if (selected !== 0) {
    do {
      ({ x: posX, y: posY } = cellToScreen(screen, selected.getPosition()));
      const drawY = (((posY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
      const drawX = (((posX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
      posX = 0;
      posY = 0;
      if (selected.isMobileObject() !== 0) {
        ({ dx: posX, dy: posY } = selected.getDrawOffset(1));
        posY = (posY - 1) | 0;
      } else {
        posY = (posY + 2) | 0;
      }
      selected.drawSelectionMarker(screen.sprites, (drawX + posX) | 0, (drawY + posY) | 0,
        screen.isAnimFrameDue);
      // seek: 5 = next
      selected = selList.seek(LIST_OP.NEXT, 0);
    } while (selected !== 0);
  }
  const marked = screen.markedObject;
  if (marked !== 0) {
    ({ x: posX, y: posY } = cellToScreen(screen, marked.getPosition()));
    const drawY = (((posY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
    const drawX = (((posX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
    posX = 0;
    posY = 0;
    if ((screen.markedObject as CMapObject).isMobileObject() !== 0) {
      ({ dx: posX, dy: posY } = (screen.markedObject as CMobileObject).getDrawOffset(1));
      posY = (posY + -2) | 0;
    } else {
      posY = (posY + 1) | 0;
    }
    (screen.sprites as CTileSet).drawSprite(SELECTION_MARKER_SPRITE, (drawX + posX) | 0, (drawY + posY) | 0, screen.markerAnimFrame);
    screen.markerAnimFrame = (screen.markerAnimFrame + 1) | 0;
    if (!((screen.sprites as CTileSet).getTileFrameCount(SELECTION_MARKER_SPRITE) > screen.markerAnimFrame)) {
      screen.markerAnimFrame = 0;
      screen.markedObject = 0;
    }
  }
  // char buffer for "%ld"
  let numText = "";
  const groupNum = screen.selectedGroupNumber;
  if (!(groupNum < 0)) {
    numText = format("%ld", groupNum);
    const groupList = screen.selectionList;
    selected = groupList.seek(LIST_OP.FIRST, 0);
    if (selected !== 0) {
      do {
        ({ x: posX, y: posY } = cellToScreen(screen, selected.getPosition()));
        const drawY = (((posY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
        const drawX = (((posX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
        posX = 0;
        posY = 0;
        if (selected.isMobileObject() !== 0) {
          ({ dx: posX, dy: posY } = selected.getDrawOffset(1));
          posY = (posY + -8) | 0;
        }
        const labelX = (drawX + posX) | 0;
        if (((labelX + -0xf) | 0) > screen.mapViewLeft &&
            ((labelX + 0xf) | 0) < ((screen.mapViewLeft + screen.mapViewWidth) | 0)) {
          const labelY = (drawY + posY) | 0;
          const viewTop = screen.mapViewTop;
          if (((labelY + -0x1e) | 0) > viewTop && labelY < ((viewTop + screen.mapViewHeight) | 0)) {
            drawShadowedText(backBuf, numText, labelX, (((drawY + posY) | 0) + -0x14) | 0, 0x19,
                FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN + ALIGN_CENTER);
          }
        }
        selected = groupList.seek(LIST_OP.NEXT, 0);
      } while (selected !== 0);
    }
  }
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
  return 0;
}
