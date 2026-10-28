// The alliance window ("CAllyWin"): one draggable icon per other living player, dropped into zones to set
// alliances; OK issues a CSetAllianceCommand per player.
// The icon start positions (ICON_SLOTS) and the drop-zone bounds (ZONES) are the constant tables below.
// Original: size 0x20, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { uint16, ult } from "../runtime/mem.ts";
import { CAllyWindowIcon, CSetAllianceCommand, Rect } from "./classes.ts";
import { LIST_INSERT, LIST_OP, RELATION, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned } from "./text.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, ALIGN_CENTER, FONT } from "./textStyle.ts";
import type { Surface } from "../host/display.ts";
// </imports>
import type { CList, CLocalPlayer, CPlayer, CWorld } from "./classes.ts";

// The four drop zones { x, y, x2, y2 } (at 0x48e1e8, 16-byte rows), as AllyWin.bmp labels them: top row = the player
// does not cooperate with us (its relation to us is ENEMY), bottom row = it does; left column = we do not cooperate
// (OK sends RELATION.ENEMY), right column = we do (RELATION.ALLY).
const ZONES = [
  { x: 228, y: 197, x2: 356, y2: 304 },   // 0: top left
  { x: 403, y: 197, x2: 531, y2: 304 },   // 1: top right
  { x: 228, y: 345, x2: 356, y2: 452 },   // 2: bottom left
  { x: 403, y: 345, x2: 531, y2: 452 },   // 3: bottom right
];
// Start positions { x, y } of the icons, 13 per zone, used in turn (table at 0x48e010, 4 x 13 entries of 8 bytes).
const ICON_SLOTS = [
  [ // 0: neither cooperates (top left)
    { x: 238, y: 197 }, { x: 238, y: 247 }, { x: 238, y: 297 }, { x: 288, y: 197 }, { x: 288, y: 247 },
    { x: 288, y: 297 }, { x: 338, y: 197 }, { x: 338, y: 247 }, { x: 338, y: 297 }, { x: 263, y: 223 },
    { x: 263, y: 273 }, { x: 313, y: 223 }, { x: 313, y: 273 },
  ],
  [ // 1: we cooperate only (top right)
    { x: 413, y: 197 }, { x: 413, y: 247 }, { x: 413, y: 297 }, { x: 463, y: 197 }, { x: 463, y: 247 },
    { x: 463, y: 297 }, { x: 513, y: 197 }, { x: 513, y: 247 }, { x: 513, y: 297 }, { x: 438, y: 223 },
    { x: 438, y: 273 }, { x: 488, y: 223 }, { x: 488, y: 273 },
  ],
  [ // 2: they cooperate only (bottom left)
    { x: 238, y: 345 }, { x: 238, y: 395 }, { x: 238, y: 445 }, { x: 288, y: 345 }, { x: 288, y: 395 },
    { x: 288, y: 445 }, { x: 338, y: 345 }, { x: 338, y: 395 }, { x: 338, y: 445 }, { x: 263, y: 370 },
    { x: 263, y: 420 }, { x: 313, y: 370 }, { x: 313, y: 420 },
  ],
  [ // 3: both cooperate (bottom right)
    { x: 413, y: 345 }, { x: 413, y: 395 }, { x: 413, y: 445 }, { x: 463, y: 345 }, { x: 463, y: 395 },
    { x: 463, y: 445 }, { x: 513, y: 345 }, { x: 513, y: 395 }, { x: 513, y: 445 }, { x: 438, y: 370 },
    { x: 438, y: 420 }, { x: 488, y: 370 }, { x: 488, y: 420 },
  ],
];

// CAllyWindow has no vtable; its member functions are methods of this class (create one with new CAllyWindow()).
export class CAllyWindow {
    // Fields in layout order (runtime/layouts.ts "CAllyWindow").
    declare surface: Surface | 0;
    declare hoveredButton: number;
    declare world: CWorld;                         // set by the constructor
    declare draggedItem: CAllyWindowIcon | 0;
    declare playerItems: CList<CAllyWindowIcon>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45b796 at 0x45b796
    // Builds one list item per WORLD_LIST.PLAYERS entry that is not the local player and is alive; each item gets a
    // start position from one of four 13-entry tables chosen by the two mutual ENEMY tests (one counter per
    // table, each advanced mod 13). Returns this.
    /** Constructor: builds a draggable icon per other living player, placed by mutual alliance zone. */
    initAllyWin(world: CWorld): this {
      this.playerItems.initList();
      this.surface = 0;
      this.hoveredButton = -1;
      this.world = world;
      this.draggedItem = 0;
      const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
      const zoneCounters = new Int32Array(4);
      let i = 0;
      do {
        zoneCounters[i] = 0;
        i = i + 1;
      } while (i < 4);
      const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
      let player = playerList.seek(LIST_OP.FIRST, 0);
      if (player === 0) {
        return this;
      }
      const items = this.playerItems;
      do {
        if (player !== localPlayer) {
          if (player.isAlive() !== 0) {
            let item = new CAllyWindowIcon().initAllyWindowIcon(player, this.world);
            if ((item as CAllyWindowIcon | 0) !== 0) {
              if (uint16(items.insertItem(LIST_INSERT.BACK, item)) === 1) {
                if (player.getRelation(localPlayer) === RELATION.ENEMY) {
                  if (localPlayer.getRelation(player) === RELATION.ENEMY) {
                    item.setIconPosition(ICON_SLOTS[0][zoneCounters[0]].x, ICON_SLOTS[0][zoneCounters[0]].y);
                    zoneCounters[0] = ((zoneCounters[0] + 1) | 0) % 0xd;
                  } else {
                    item.setIconPosition(ICON_SLOTS[1][zoneCounters[1]].x, ICON_SLOTS[1][zoneCounters[1]].y);
                    zoneCounters[1] = ((zoneCounters[1] + 1) | 0) % 0xd;
                  }
                } else {
                  if (localPlayer.getRelation(player) === RELATION.ENEMY) {
                    item.setIconPosition(ICON_SLOTS[2][zoneCounters[2]].x, ICON_SLOTS[2][zoneCounters[2]].y);
                    zoneCounters[2] = ((zoneCounters[2] + 1) | 0) % 0xd;
                  } else {
                    item.setIconPosition(ICON_SLOTS[3][zoneCounters[3]].x, ICON_SLOTS[3][zoneCounters[3]].y);
                    zoneCounters[3] = ((zoneCounters[3] + 1) | 0) % 0xd;
                  }
                }
              } else {
                if ((item as CAllyWindowIcon | 0) !== 0) {
                  item.destroy(1);
                }
              }
            }
          }
        }
        player = playerList.seek(LIST_OP.NEXT, 0);
      } while (player !== 0);
      return this;
    }

    // Original: sub_45b970 at 0x45b970
    /** Deletes all player icon items, clears the surface field and destroys the item list. */
    destroyAllyWin() {
      const items = this.playerItems;
      let item = items.moveFirst();
      if (item !== 0) {
        do {
          items.removeCurrent();
          if ((item as CAllyWindowIcon | 0) !== 0) {
            item.destroy(1);
          }
          item = items.moveFirst();
        } while (item !== 0);
      }
      this.surface = 0;
      this.playerItems.destroyList();
      // the original returns no value
      return;
    }

    // Original: sub_45b9d4 at 0x45b9d4
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow() {
      const loaded = this.loadSurface();
      // 0 if loaded == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45ba00 at 0x45ba00
    /** Loads Pics\AllyWin.bmp; returns 1, or 0 on failure. */
    loadSurface() {
      // "Pics\AllyWin.bmp"
      const surf = loadPictureSurface("Pics\\AllyWin.bmp");
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load bitmap Pics\AllyWin.bmp"
        appendErrorLog("Couldn't load bitmap Pics\\AllyWin.bmp", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_45ba83 at 0x45ba83
    // Blits the background and the hovered button, removes and deletes every item whose player is gone, blits each
    // item's icon (the dragged item with a different source rect), then draws each item's name. Returns the back
    // buffer (0 when there is none, or the window has no surface) or 0 once drawn.
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow() {
      const backBuffer = G.app.getBackBuffer();
      const srcRect = new Rect();                          // stack-local SDK struct
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x190;
      srcRect.bottom = 0x17c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;
      }
      backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x96);
      const hovered = this.hoveredButton;
      if (hovered === 0) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        backBuffer.drawSurface(this.surface, srcRect, 0xfa, 0x1f2);
      } else if (hovered === 1) {
        srcRect.left = 0x64;
        srcRect.top = 0x17c;
        srcRect.right = 0xc8;
        srcRect.bottom = 0x195;
        backBuffer.drawSurface(this.surface, srcRect, 0x1c2, 0x1f2);
      }
      const pruneList = this.playerItems;
      let item = pruneList.moveFirst();
      if (item !== 0) {
        do {
          if (item.getPlayerNameIfPresent() === 0) {
            pruneList.removeCurrent();
            if ((item as CAllyWindowIcon | 0) !== 0) {
              item.destroy(1);
            }
            item = pruneList.moveFirst();
          } else {
            item = pruneList.moveNext();
          }
        } while (item !== 0);
      }
      srcRect.left = 0xd2;
      srcRect.top = 0x17c;
      srcRect.right = 0xf0;
      srcRect.bottom = 0x19a;
      const iconList = this.playerItems;
      item = iconList.moveFirst();
      if (item !== 0) {
        do {
          if (this.draggedItem === item) {
            srcRect.left = 0xf0;
            srcRect.right = 0x10e;
            const iconY = item.getIconY();
            const iconX = item.getIconX();
            backBuffer.drawSurface(this.surface, srcRect, iconX, iconY);
            srcRect.left = 0xd2;
            srcRect.right = 0xf0;
          } else {
            const iconY = item.getIconY();
            const iconX = item.getIconX();
            backBuffer.drawSurface(this.surface, srcRect, iconX, iconY);
          }
          item = iconList.moveNext();
        } while (item !== 0);
      }
      const nameList = this.playerItems;
      item = nameList.moveFirst();
      if (item !== 0) {
        do {
          const name = item.getPlayerNameIfPresent();
          if (name !== 0) {
            const nameY = (item.getIconY() + 0x1e) | 0;
            const nameX = (item.getIconX() + 0xf) | 0;
            drawShadowedTextAligned(backBuffer, name, nameX, nameY, 0x96, FONT.ARIAL16 + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);
          }
          item = nameList.moveNext();
        } while (item !== 0);
      }
      return 0;
    }

    // Original: sub_45bd30 at 0x45bd30
    // x and y are read as 16-bit values. Button 1 (x in (0xfa,0x15e)) plays Click.wav and issues a
    // CSetAllianceCommand per item (ENEMY if the item's x < split, else ALLY) to CWorld; returns 1. Button 2
    // plays Click.wav and returns 2. Otherwise starts dragging the item under the cursor and returns 0.
    /** OK sends alliance commands (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      const t = (ZONES[0].x2 + 0x1e - ZONES[3].x) | 0;
      const splitX = (((t / 2) | 0) + ZONES[0].x2 + 0x1e) | 0;
      if (clickY > 0x1f2 && clickY < 0x20b) {
        if (clickX > 0xfa && clickX < 0x15e) {
          G.app.playSound(SOUND.CLICK, 0);
          const okList = this.playerItems;
          let item = okList.moveFirst();
          if (item === 0) {
            return 1;
          }
          do {
            let cmd: any;
            if ((item.getIconX() | 0) < splitX) {
              let newCmd = new CSetAllianceCommand();
              const iconPlayer = item.getAllianceIconPlayer() as CPlayer;
              newCmd = newCmd.initSetAllianceCommand(this.world, iconPlayer, RELATION.ENEMY);
              cmd = newCmd;
            } else {
              let newCmd = new CSetAllianceCommand();
              const iconPlayer2 = item.getAllianceIconPlayer() as CPlayer;
              newCmd = newCmd.initSetAllianceCommand(this.world, iconPlayer2, RELATION.ALLY);
              cmd = newCmd;
            }
            if (cmd !== 0) {
              this.world.issueCommand(cmd);
            }
            item = okList.moveNext();
          } while (item !== 0);
          return 1;
        }
        if (clickX > 0x1c2 && clickX < 0x226) {
          G.app.playSound(SOUND.CLICK, 0);
          return 2;
        }
      }
      const hitList = this.playerItems;
      let item = hitList.moveFirst();
      if (item === 0) {
        return 0;
      }
      do {
        if ((item.getIconX() | 0) < clickX) {
          if (((item.getIconX() + 0x1e) | 0) > clickX) {
            if ((item.getIconY() | 0) < clickY) {
              if (((item.getIconY() + 0x1e) | 0) > clickY) {
                this.draggedItem = item;
                return 0;
              }
            }
          }
        }
        item = hitList.moveNext();
      } while (item !== 0);
      return 0;
    }

    // Original: sub_45bf06 at 0x45bf06
    // x and y are read as 16-bit values. Drops the dragged item at (x-15, y-15) clamped into one of four zones
    // (chosen by the item's current position against the zone split lines), then clears the drag.
    // Clamp compares read the bounds as int32; clamp loads read them as 16-bit words.
    /** Drops the dragged icon clamped into its alliance zone and clears the drag. */
    handleMouseUp(x: number, y: number) {
      let dropX = uint16(x);
      let dropY = uint16(y);
      const gapY = (ZONES[0].y2 + 0x1e - ZONES[3].y) | 0;
      const splitY = (((gapY / 2) | 0) + ZONES[0].y2 + 0x1e) | 0;
      const gapX = (ZONES[0].x2 + 0x1e - ZONES[3].x) | 0;
      const splitX = (((gapX / 2) | 0) + ZONES[0].x2 + 0x1e) | 0;
      const dragged = this.draggedItem;
      if (dragged === 0) {
        return splitX;                                     // the last value computed
      }
      dropY = (dropY - 0xf) & 0xffff;
      dropX = (dropX - 0xf) & 0xffff;
      if ((dragged.getIconY() | 0) > splitY) {
        if (dropY < ZONES[3].y) {
          dropY = ZONES[3].y;
        }
        if (dropY > ZONES[3].y2) {
          dropY = ZONES[3].y2;
        }
        if (((this.draggedItem as CAllyWindowIcon).getIconX() | 0) > splitX) {
          if (dropX < ZONES[3].x) {
            dropX = ZONES[3].x;
          }
          if (dropX > ZONES[3].x2) {
            dropX = ZONES[3].x2;
          }
        } else {
          if (dropX < ZONES[2].x) {
            dropX = ZONES[2].x;
          }
          if (dropX > ZONES[2].x2) {
            dropX = ZONES[2].x2;
          }
        }
      } else {
        if (dropY < ZONES[0].y) {
          dropY = ZONES[0].y;
        }
        if (dropY > ZONES[0].y2) {
          dropY = ZONES[0].y2;
        }
        if (((this.draggedItem as CAllyWindowIcon).getIconX() | 0) > splitX) {
          if (dropX < ZONES[1].x) {
            dropX = ZONES[1].x;
          }
          if (dropX > ZONES[1].x2) {
            dropX = ZONES[1].x2;
          }
        } else {
          if (dropX < ZONES[0].x) {
            dropX = ZONES[0].x;
          }
          if (dropX > ZONES[0].x2) {
            dropX = ZONES[0].x2;
          }
        }
      }
      const retVal = (this.draggedItem as CAllyWindowIcon).setIconPosition(dropX, dropY);
      this.draggedItem = 0;
      return retVal;
    }

    // Original: sub_45c0a0 at 0x45c0a0
    // x and y are read as 16-bit values. Resets the hovered button to -1. While dragging, moves the item to
    // (x-15, y-15) clamped to the window; otherwise sets the hovered button to the one under the cursor and plays
    // select.wav when it changed to a button.
    /** Moves the dragged icon within the window, or updates the hovered button with a sound. */
    handleMouseMove(x: number, y: number) {
      let moveX = uint16(x);
      let moveY = uint16(y);
      const oldHover = this.hoveredButton;
      const t = (ZONES[0].y2 + 0x1e - ZONES[3].y) | 0;
      const splitY = (((t / 2) | 0) + ZONES[0].y2 + 0x1e) | 0;
      this.hoveredButton = -1;
      const dragged = this.draggedItem;
      if (dragged !== 0) {
        moveX = (moveX - 0xf) & 0xffff;
        moveY = (moveY - 0xf) & 0xffff;
        if ((dragged.getIconY() | 0) > splitY) {
          if (moveY < ZONES[3].y) {
            moveY = ZONES[3].y;
          }
          if (moveY > ZONES[3].y2) {
            moveY = ZONES[3].y2;
          }
        } else {
          if (moveY < ZONES[0].y) {
            moveY = ZONES[0].y;
          }
          if (moveY > ZONES[0].y2) {
            moveY = ZONES[0].y2;
          }
        }
        if (moveX > ZONES[3].x2) {
          moveX = ZONES[3].x2;
        }
        if (moveX < ZONES[0].x) {
          moveX = ZONES[0].x;
        }
        return (this.draggedItem as CAllyWindowIcon).setIconPosition(moveX, moveY);
      }
      if (moveY > 0x1f2 && moveY < 0x20b) {
        if (moveX > 0xfa && moveX < 0x15e) {
          this.hoveredButton = 0;
        }
        if (moveX > 0x1c2 && moveX < 0x226) {
          this.hoveredButton = 1;
        }
      }
      let retVal = this.hoveredButton;
      if ((retVal | 0) > -1 && retVal !== oldHover) {
        retVal = G.app.playSound(SOUND.SELECT, 0);
      }
      return retVal;
    }

}

