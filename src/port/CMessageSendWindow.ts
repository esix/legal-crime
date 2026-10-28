// The send-message window ("CMessSend"): the other living players appear as icons (CMessageSendIcon) that are
// dragged into one of four zones; OK gives each player the message group of the zone its icon is in.
// Button boxes and the zone rectangles (indexed by message group) are the constant tables below.
// Original: size 0x20, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, uint16, ult } from "../runtime/mem.ts";
import { CMessageSendIcon, Rect } from "./classes.ts";
import { LIST_INSERT, LIST_OP, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned } from "./text.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, ALIGN_CENTER, FONT } from "./textStyle.ts";
import type { Surface } from "../host/display.ts";
// </imports>
import type { CList, CPlayer, CWorld } from "./classes.ts";

// OK / Cancel button boxes { x, y, x2, y2 } (compared exclusively).
const OK_BUTTON = { x: 250, y: 468, x2: 350, y2: 493 };
const CANCEL_BUTTON = { x: 450, y: 468, x2: 550, y2: 493 };
// The four message zones { x, y, x2, y2 }, indexed by message group 0..3 (table at 0x48e31c, 16-byte rows).
// x2 of a zone is the x of the next one.
const ZONES = [
  { x: 106, y: 150, x2: 251, y2: 400 },
  { x: 251, y: 150, x2: 396, y2: 400 },
  { x: 396, y: 150, x2: 541, y2: 400 },
  { x: 541, y: 150, x2: 686, y2: 400 },
];

// CMessageSendWindow has no vtable; its member functions are methods of this class (create one with new CMessageSendWindow()).
export class CMessageSendWindow {
    // Fields in layout order (runtime/layouts.ts "CMessageSendWindow").
    declare surface: Surface | 0;
    declare hoveredButton: number;
    declare world: CWorld;                         // set by the constructor
    declare draggedItem: CMessageSendIcon | 0;
    declare playerItems: CList<CMessageSendIcon>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45d146 at 0x45d146
    // For every living player except the local one, creates a CMessageSendIcon, appends it to playerItems and
    // positions it from the zone-origin table of the player's message group and a per-group running counter.
    /** Constructor: builds a draggable icon per other living player, placed by its message zone. */
    initMessSend(world: CWorld): this {
      this.playerItems.initList();
      this.surface = 0;
      this.hoveredButton = -1;
      this.world = world;
      this.draggedItem = 0;
      const localPlayer = this.world.getLocalPlayer();
      // Icons placed so far per message group.
      const zoneCounters = new Int32Array(4);
      let k = 0;
      do {
        zoneCounters[k] = 0;
        k = k + 1;
      } while (k < 4);
      const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
      let otherPlayer = playerList.seek(LIST_OP.FIRST, 0);
      if (otherPlayer !== 0) {
        const items = this.playerItems;
        do {
          if (otherPlayer !== localPlayer && otherPlayer.isAlive() !== 0) {
            let item = new CMessageSendIcon().initMessageSendIcon(otherPlayer, this.world);
            if ((item as CMessageSendIcon | 0) !== 0) {
              if (uint16(items.insertItem(LIST_INSERT.BACK, item)) === 1) {
                let group = int16(otherPlayer.getMessageGroup());
                // A player's message group is always 0..3 (only ever set to 0 or by handleMouseDown).
                let t = zoneCounters[group];
                // two columns per zone: row = (t / 2) % 6, column = t % 2 (signed, truncating)
                let pos = Math.imul(((t - (t >> 31)) >> 1) % 6, 0x32);
                group = int16(otherPlayer.getMessageGroup());
                const iconY = (pos + ZONES[group].y) | 0;
                group = int16(otherPlayer.getMessageGroup());
                t = zoneCounters[group];
                const sgn = t >> 31;
                pos = (sgn + ((t ^ sgn) & 1)) * 0x49;
                group = int16(otherPlayer.getMessageGroup());
                pos = (((pos + ZONES[group].x) | 0) + 0x16) | 0;
                item.setIconPosition(pos, iconY);
                group = int16(otherPlayer.getMessageGroup());
                const nextCount = ((zoneCounters[group] + 1) | 0) % 12;
                group = int16(otherPlayer.getMessageGroup());
                zoneCounters[group] = nextCount;
              } else if ((item as CMessageSendIcon | 0) !== 0) {
                item.destroy(1);
              }
            }
          }
          otherPlayer = playerList.seek(LIST_OP.NEXT, 0);
        } while (otherPlayer !== 0);
      }
      return this;
    }

    // Original: sub_45d2c8 at 0x45d2c8
    /** Deletes all player icon items, clears the surface field and destroys the item list. */
    destroyMessSend() {
      const items = this.playerItems;
      let item = items.moveFirst();
      if (item !== 0) {
        do {
          items.removeCurrent();
          if ((item as CMessageSendIcon | 0) !== 0) {
            item.destroy(1);
          }
          item = items.moveFirst();
        } while (item !== 0);
      }
      this.surface = 0;
      this.playerItems.destroyList();
      return;
      // the original returns a stale value here
    }

    // Original: sub_45d330 at 0x45d330
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow() {
      const loaded = this.loadSurface();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45d356 at 0x45d356
    /** Loads Pics\MessSend.bmp; returns 1, or 0 on failure. */
    loadSurface() {
      // "Pics\MessSend.bmp"
      const surf = loadPictureSurface("Pics\\MessSend.bmp");
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\MessSend.bmp"
        appendErrorLog("Couldn't load Pics\\MessSend.bmp", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_45d3e0 at 0x45d3e0
    // Pass 1 drops icons of players who left; pass 2 blits each icon (the dragged one with the alternate source
    // rect); pass 3 draws each player's name. Returns the back buffer (0 when there is none, or the window has no
    // surface) or 0 once drawn.
    /** Draws the background, hovered button, player icons and their names; drops dead players. */
    drawWindow() {
      const backBuffer = G.app.getBackBuffer();
      // Win32 RECT {left, top, right, bottom}, passed to drawSurface.
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x258;
      srcRect.bottom = 0x190;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;
      }
      backBuffer.drawSurface(this.surface, srcRect, 0x64, 0x64);
      const hovered = this.hoveredButton;
      if (hovered === 0) {
        srcRect.left = 0;
        srcRect.top = 0x190;
        srcRect.right = 0x64;
        srcRect.bottom = 0x1a9;
        backBuffer.drawSurface(this.surface, srcRect, 0xfa, 0x1d4);
      } else if (hovered === 1) {
        srcRect.left = 0x64;
        srcRect.top = 0x190;
        srcRect.right = 0xc8;
        srcRect.bottom = 0x1a9;
        backBuffer.drawSurface(this.surface, srcRect, 0x1c2, 0x1d4);
      }
      const pruneList = this.playerItems;
      let item = pruneList.moveFirst();
      if (item !== 0) {
        do {
          if (item.getPlayerNameIfPresent() !== 0) {
            item = pruneList.moveNext();
          } else {
            pruneList.removeCurrent();
            if ((item as CMessageSendIcon | 0) !== 0) {
              item.destroy(1);
            }
            item = pruneList.moveFirst();
          }
        } while (item !== 0);
      }
      srcRect.left = 0xc8;
      srcRect.top = 0x190;
      srcRect.right = 0xe6;
      srcRect.bottom = 0x1ae;
      const iconList = this.playerItems;
      item = iconList.moveFirst();
      if (item !== 0) {
        do {
          if (this.draggedItem === item) {
            srcRect.left = 0xe6;
            srcRect.right = 0x104;
            const iconY = item.getIconY();
            const iconX = item.getIconX();
            backBuffer.drawSurface(this.surface, srcRect, iconX, iconY);
            srcRect.left = 0xc8;
            srcRect.right = 0xe6;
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

    // Original: sub_45d686 at 0x45d686
    // x and y are read as 16 bits. Returns 2 (Cancel), 1 (OK: every icon's player gets the message group 0..3 of its
    // zone), or 0 (an icon under the cursor becomes the dragged item, or nothing was hit).
    /** OK stores each player's zone (1), Cancel returns 2, else starts dragging the clicked icon (0). */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      let coord = clickY;
      let okClicked = false;
      if (coord > OK_BUTTON.y && coord < OK_BUTTON.y2) {
        coord = clickX;
        if (coord > OK_BUTTON.x && coord < OK_BUTTON.x2) {
          okClicked = true;
        } else if (coord > CANCEL_BUTTON.x && coord < CANCEL_BUTTON.x2) {
          G.app.playSound(SOUND.CLICK, 0);
          return 2;
        }
      }
      if (okClicked) {
        G.app.playSound(SOUND.CLICK, 0);
        const okList = this.playerItems;
        let item = okList.moveFirst();
        if (item !== 0) {
          do {
            let recipient;                                     // (every icon was made for a player)
            if ((item.getIconX() | 0) < ZONES[0].x2) {
              recipient = item.getDraggedRecipientPlayer() as CPlayer;
              recipient.setMessageGroup(0);
            } else if ((item.getIconX() | 0) < ZONES[1].x2) {
              recipient = item.getDraggedRecipientPlayer() as CPlayer;
              recipient.setMessageGroup(1);
            } else if ((item.getIconX() | 0) < ZONES[2].x2) {
              recipient = item.getDraggedRecipientPlayer() as CPlayer;
              recipient.setMessageGroup(2);
            } else {
              recipient = item.getDraggedRecipientPlayer() as CPlayer;
              recipient.setMessageGroup(3);
            }
            item = okList.moveNext();
          } while (item !== 0);
        }
        return 1;
      }
      const hitList = this.playerItems;
      let item = hitList.moveFirst();
      if (item !== 0) {
        do {
          if ((item.getIconX() | 0) < clickX
              && ((item.getIconX() + 0x1e) | 0) > clickX
              && (item.getIconY() | 0) < clickY
              && ((item.getIconY() + 0x1e) | 0) > clickY) {
            this.draggedItem = item;
            return 0;
          }
          item = hitList.moveNext();
        } while (item !== 0);
      }
      return 0;
    }

    // Original: sub_45d840 at 0x45d840
    // x and y are read as 16 bits. If an icon is being dragged, clamps (x-0xf, y-0xf) into the zone that x falls
    // in, moves the icon there and ends the drag.
    /** Drops the dragged icon clamped into the zone under x and clears the drag. */
    handleMouseUp(x: number, y: number) {
      let dropX = uint16(x);
      let dropY = uint16(y);
      if (this.draggedItem === 0) {
        return;
        // the original returns a stale value here
      }
      dropY = (dropY - 0xf) & 0xffff;
      dropX = (dropX - 0xf) & 0xffff;
      const zoneX = dropX;
      if (zoneX < ZONES[0].x2) {
        // zone 0
        if (dropY < ZONES[0].y) {
          dropY = ZONES[0].y;
        }
        if (dropY > ZONES[0].y2) {
          dropY = ZONES[0].y2;
        }
        if (((ZONES[0].x + 0x16) | 0) > dropX) {
          dropX = (ZONES[0].x + 0x16) & 0xffff;
        }
        if (((ZONES[0].x2 - 0x34) | 0) < dropX) {
          dropX = (ZONES[0].x2 - 0x34) & 0xffff;
        }
      } else if (zoneX < ZONES[1].x2) {
        // zone 1
        if (dropY < ZONES[0].y) {
          dropY = ZONES[0].y;
        }
        if (dropY > ZONES[0].y2) {
          dropY = ZONES[0].y2;
        }
        if (((ZONES[1].x + 0x16) | 0) > dropX) {
          dropX = (ZONES[1].x + 0x16) & 0xffff;
        }
        if (((ZONES[1].x2 - 0x34) | 0) < dropX) {
          dropX = (ZONES[1].x2 - 0x34) & 0xffff;
        }
      } else if (zoneX < ZONES[2].x2) {
        // zone 2
        if (dropY < ZONES[0].y) {
          dropY = ZONES[0].y;
        }
        if (dropY > ZONES[0].y2) {
          dropY = ZONES[0].y2;
        }
        if (((ZONES[2].x + 0x16) | 0) > dropX) {
          dropX = (ZONES[2].x + 0x16) & 0xffff;
        }
        if (((ZONES[2].x2 - 0x34) | 0) < dropX) {
          dropX = (ZONES[2].x2 - 0x34) & 0xffff;
        }
      } else {
        // zone 3
        if (dropY < ZONES[0].y) {
          dropY = ZONES[0].y;
        }
        if (dropY > ZONES[0].y2) {
          dropY = ZONES[0].y2;
        }
        if (((ZONES[3].x + 0x16) | 0) > dropX) {
          dropX = (ZONES[3].x + 0x16) & 0xffff;
        }
        if (((ZONES[3].x2 - 0x34) | 0) < dropX) {
          dropX = (ZONES[3].x2 - 0x34) & 0xffff;
        }
      }
      this.draggedItem.setIconPosition(dropX, dropY);
      this.draggedItem = 0;
      return;
      // the original returns a stale value here
    }

    // Original: sub_45da20 at 0x45da20
    // x and y are read as 16 bits. While dragging: clamps (x-0xf, y-0xf) into the zone of x and moves the icon.
    // Otherwise updates hoveredButton and plays select.wav when it changes to a button.
    /** Moves the dragged icon within its zone, or updates the hovered button with a sound. */
    handleMouseMove(x: number, y: number) {
      let moveX = uint16(x);
      let moveY = uint16(y);
      const oldHover = this.hoveredButton;
      this.hoveredButton = -1;
      if (this.draggedItem !== 0) {
        moveX = (moveX - 0xf) & 0xffff;
        moveY = (moveY - 0xf) & 0xffff;
        const zoneX = moveX;
        if (zoneX < ZONES[0].x2) {
          // zone 0
          if (moveY < ZONES[0].y) {
            moveY = ZONES[0].y;
          }
          if (moveY > ZONES[0].y2) {
            moveY = ZONES[0].y2;
          }
          if (((ZONES[0].x + 0x16) | 0) > moveX) {
            moveX = (ZONES[0].x + 0x16) & 0xffff;
          }
          if (((ZONES[0].x2 - 0x34) | 0) < moveX) {
            moveX = (ZONES[0].x2 - 0x34) & 0xffff;
          }
        } else if (zoneX < ZONES[1].x2) {
          // zone 1
          if (moveY < ZONES[0].y) {
            moveY = ZONES[0].y;
          }
          if (moveY > ZONES[0].y2) {
            moveY = ZONES[0].y2;
          }
          if (((ZONES[1].x + 0x16) | 0) > moveX) {
            moveX = (ZONES[1].x + 0x16) & 0xffff;
          }
          if (((ZONES[1].x2 - 0x34) | 0) < moveX) {
            moveX = (ZONES[1].x2 - 0x34) & 0xffff;
          }
        } else if (zoneX < ZONES[2].x2) {
          // zone 2
          if (moveY < ZONES[0].y) {
            moveY = ZONES[0].y;
          }
          if (moveY > ZONES[0].y2) {
            moveY = ZONES[0].y2;
          }
          if (((ZONES[2].x + 0x16) | 0) > moveX) {
            moveX = (ZONES[2].x + 0x16) & 0xffff;
          }
          if (((ZONES[2].x2 - 0x34) | 0) < moveX) {
            moveX = (ZONES[2].x2 - 0x34) & 0xffff;
          }
        } else {
          // zone 3
          if (moveY < ZONES[0].y) {
            moveY = ZONES[0].y;
          }
          if (moveY > ZONES[0].y2) {
            moveY = ZONES[0].y2;
          }
          if (((ZONES[3].x + 0x16) | 0) > moveX) {
            moveX = (ZONES[3].x + 0x16) & 0xffff;
          }
          if (((ZONES[3].x2 - 0x34) | 0) < moveX) {
            moveX = (ZONES[3].x2 - 0x34) & 0xffff;
          }
        }
        return this.draggedItem.setIconPosition(moveX, moveY);
      }
      let coordY = moveY;
      if (coordY > OK_BUTTON.y && coordY < OK_BUTTON.y2) {
        let coordX = moveX;
        if (coordX > OK_BUTTON.x && coordX < OK_BUTTON.x2) {
          this.hoveredButton = 0;
        }
        coordX = moveX;
        if (coordX > CANCEL_BUTTON.x && coordX < CANCEL_BUTTON.x2) {
          this.hoveredButton = 1;
        }
      }
      const hover = this.hoveredButton;
      if ((hover | 0) > -1 && hover !== oldHover) {
        return G.app.playSound(SOUND.SELECT, 0);
      }
      return hover;
    }

}

