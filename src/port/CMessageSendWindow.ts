// The send-message window ("CMessSend"): the other living players appear as icons (CMessageSendIcon) that are
// dragged into one of four zones; OK gives each player the message group of the zone its icon is in.
// Button boxes and the zone rectangles (indexed by message group) are the constant tables below.
// Original: size 0x20, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { G } from "../runtime/globals.ts";
import { NULL, int16, uint16 } from "../runtime/mem.ts";
import { CList, CMessageSendIcon, Rect } from "./classes.ts";
import { LIST_INSERT, LIST_OP, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { appendErrorLog } from "./textLog.ts";
import { showIconNames } from "../ui/iconNames.ts";
import type { IconName } from "../ui/iconNames.ts";
import type { Surface } from "../host/display.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// OK / Cancel button boxes { left, top, right, bottom } (compared exclusively).
const OK_BUTTON = { left: 250, top: 468, right: 350, bottom: 493 };
const CANCEL_BUTTON = { left: 450, top: 468, right: 550, bottom: 493 };
// The four message zones { left, top, right, bottom }, indexed by message group 0..3 (table at 0x48e31c, 16-byte rows).
// The right of a zone is the left of the next one.
const ZONES = [
  { left: 106, top: 150, right: 251, bottom: 400 },
  { left: 251, top: 150, right: 396, bottom: 400 },
  { left: 396, top: 150, right: 541, bottom: 400 },
  { left: 541, top: 150, right: 686, bottom: 400 },
];

// The index of the zone that x falls in.
function zoneIndexOf(x: number): number {
  return x < ZONES[0].right ? 0 : x < ZONES[1].right ? 1 : x < ZONES[2].right ? 2 : 3;
}

// A dragged icon's top-left (x, y) clamped into the zone that x falls in: y to the zone rows (the same for every zone),
// x to [zone.left + 0x16, zone.right - 0x34], as 16-bit values. (The original has one copy per zone in handleMouseUp and
// handleMouseMove.)
function clampIconIntoZone(x: number, y: number): { x: number; y: number } {
  const zone = ZONES[zoneIndexOf(x)];
  if (y < ZONES[0].top) {
    y = ZONES[0].top;
  }
  if (y > ZONES[0].bottom) {
    y = ZONES[0].bottom;
  }
  if (((zone.left + 0x16) | 0) > x) {
    x = (zone.left + 0x16) & 0xffff;
  }
  if (((zone.right - 0x34) | 0) < x) {
    x = (zone.right - 0x34) & 0xffff;
  }
  return { x, y };
}

// CMessageSendWindow has no vtable; its member functions are methods of this class (create one with new CMessageSendWindow()).
export class CMessageSendWindow {
    surface: Surface | 0 = 0;                             // +0x00
    hoveredButton = 0;                                    // +0x04 -1 none, else the button index
    world: CWorld = NULL;                                 // +0x08 set by the constructor
    draggedItem: CMessageSendIcon | 0 = 0;                // +0x0c
    playerItems: CList<CMessageSendIcon> = new CList();   // +0x10 CList

    // Original: sub_45d146 at 0x45d146
    /**
     * Constructor: builds a draggable icon per other living player, placed by its message zone.
     *
     * For every living player except the local one, creates a CMessageSendIcon, appends it to playerItems and
     * positions it from the zone-origin table of the player's message group and a per-group running counter.
     */
    initMessSend(world: CWorld): this {
      this.playerItems.initList();
      this.surface = 0;
      this.hoveredButton = -1;
      this.world = world;
      this.draggedItem = 0;
      const localPlayer = this.world.getLocalPlayer();
      // Icons placed so far per message group.
      const zoneCounters = new Int32Array(4);            // (the original zeroes them)
      const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
      let otherPlayer = playerList.seek(LIST_OP.FIRST, 0);
      if (otherPlayer !== 0) {
        const items = this.playerItems;
        do {
          if (otherPlayer !== localPlayer && otherPlayer.isAlive() !== 0) {
            const item = new CMessageSendIcon().initMessageSendIcon(otherPlayer, this.world);
            items.insertItem(LIST_INSERT.BACK, item);
            // A player's message group is always 0..3 (only ever set to 0 or by handleMouseDown). The original
            // calls getMessageGroup again for each use of it, as here.
            // Two columns per zone: row = (count / 2) % 6, column = count % 2 (signed, truncating).
            const rowCount = zoneCounters[int16(otherPlayer.getMessageGroup())];
            const iconY = (Math.imul(((rowCount / 2) | 0) % 6, 0x32) + ZONES[int16(otherPlayer.getMessageGroup())].top) | 0;
            const columnCount = zoneCounters[int16(otherPlayer.getMessageGroup())];
            const iconX = ((((columnCount % 2) * 0x49 + ZONES[int16(otherPlayer.getMessageGroup())].left) | 0) + 0x16) | 0;
            item.setIconPosition(iconX, iconY);
            const nextCount = ((zoneCounters[int16(otherPlayer.getMessageGroup())] + 1) | 0) % 12;
            zoneCounters[int16(otherPlayer.getMessageGroup())] = nextCount;
          }
          otherPlayer = playerList.seek(LIST_OP.NEXT, 0);
        } while (otherPlayer !== 0);
      }
      return this;
    }

    // Original: sub_45d2c8 at 0x45d2c8
    /** Deletes all player icon items, clears the surface field and destroys the item list. */
    destroyWindow() {
      this.playerItems.deleteAllItems();             // (inlined in the original)
      this.surface = 0;
      this.playerItems.destroyList();
      return;
    }

    // Original: sub_45d330 at 0x45d330
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow() {
      const loaded = this.loadSurface();
      return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_45d356 at 0x45d356
    /** Loads Pics\MessSend.bmp; returns 1, or 0 on failure. */
    loadSurface() {
      const surf = loadPictureSurface("Pics\\MessSend.bmp");
      this.surface = surf;
      if (surf === 0) {
        appendErrorLog("Couldn't load Pics\\MessSend.bmp", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_45d3e0 at 0x45d3e0
    /**
     * Draws the background, hovered button and player icons, shows their names; drops dead players.
     *
     * Pass 1 drops icons of players who left; pass 2 blits each icon (the dragged one with the alternate source
     * rect); pass 3 shows each player's name. In order: the background, the hovered button (drawHoveredButton), then
     * the passes (dropLeftPlayers, drawIcons, showPlayerNames).
     */
    drawWindow() {
      const backBuffer = G.app.getBackBuffer();
      // Win32 RECT {left, top, right, bottom}, passed to drawSurface.
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x258;
      srcRect.bottom = 0x190;
      if (backBuffer === 0) {
        return;
      }
      if (this.surface === 0) {
        return;
      }
      backBuffer.drawSurface(this.surface, srcRect, 0x64, 0x64);
      coverBlit(srcRect, 0x64, 0x64);   // the window hides HTML text drawn before it
      this.drawHoveredButton(backBuffer, srcRect);
      this.dropLeftPlayers();
      this.drawIcons(backBuffer, srcRect);
      this.showPlayerNames();
    }

    // drawWindow: blits the OK (hoveredButton 0) or Cancel (1) button in its hovered state.
    private drawHoveredButton(backBuffer: Surface, srcRect: Rect) {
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
    }

    // drawWindow, pass 1: removes and destroys the icons whose player has left (getPlayerNameIfPresent gives 0),
    // starting over from the first icon after each removal.
    private dropLeftPlayers() {
      const pruneList = this.playerItems;
      let item = pruneList.moveFirst();
      if (item !== 0) {
        do {
          if (item.getPlayerNameIfPresent() !== 0) {
            item = pruneList.moveNext();
          } else {
            pruneList.removeCurrent();
            item.destroy(1);
            item = pruneList.moveFirst();
          }
        } while (item !== 0);
      }
    }

    // drawWindow, pass 2: blits each icon at its position, the dragged one from the alternate source rect.
    private drawIcons(backBuffer: Surface, srcRect: Rect) {
      srcRect.left = 0xc8;
      srcRect.top = 0x190;
      srcRect.right = 0xe6;
      srcRect.bottom = 0x1ae;
      const iconList = this.playerItems;
      let item = iconList.moveFirst();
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
    }

    // drawWindow, pass 3: shows each player's name under its icon.
    private showPlayerNames() {
      // The names go into the HTML layer (ui/iconNames.ts) instead of the frame. The original draws each here with
      // sub_41a648 (showShadowedTextAligned) in ARIAL16 green, centred on the icon's x + 0xf, at the icon's y +
      // 0x1e, at most 0x96 wide.
      const names: IconName[] = [];
      const nameList = this.playerItems;
      let item = nameList.moveFirst();
      if (item !== 0) {
        do {
          const name = item.getPlayerNameIfPresent();
          if (name !== 0) {
            const nameY = (item.getIconY() + 0x1e) | 0;
            const nameX = (item.getIconX() + 0xf) | 0;
            names.push({ name, x: nameX, y: nameY });
          }
          item = nameList.moveNext();
        } while (item !== 0);
      }
      showIconNames("message", names);
    }

    // Original: sub_45d686 at 0x45d686
    /**
     * OK stores each player's zone (1), Cancel returns 2, else starts dragging the clicked icon (0).
     *
     * x and y are read as 16 bits. Returns 2 (Cancel), 1 (OK: every icon's player gets the message group 0..3 of its
     * zone), or 0 (an icon under the cursor becomes the dragged item, or nothing was hit).
     */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      let coord = clickY;
      let okClicked = false;
      if (coord > OK_BUTTON.top && coord < OK_BUTTON.bottom) {
        coord = clickX;
        if (coord > OK_BUTTON.left && coord < OK_BUTTON.right) {
          okClicked = true;
        } else if (coord > CANCEL_BUTTON.left && coord < CANCEL_BUTTON.right) {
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
            // the zone of the icon's x (the original reads the x once per zone it tests)
            let group = 0;
            while (group < 3 && !((item.getIconX() | 0) < ZONES[group].right)) {
              group++;
            }
            const recipient = item.getPlayer() as CPlayer;     // (every icon was made for a player)
            recipient.setMessageGroup(group);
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
    /**
     * Drops the dragged icon clamped into the zone under x and clears the drag.
     *
     * x and y are read as 16 bits. If an icon is being dragged, clamps (x-0xf, y-0xf) into the zone that x falls
     * in, moves the icon there and ends the drag.
     */
    handleMouseUp(x: number, y: number) {
      let dropX = uint16(x);
      let dropY = uint16(y);
      if (this.draggedItem === 0) {
        return;
      }
      dropY = (dropY - 0xf) & 0xffff;
      dropX = (dropX - 0xf) & 0xffff;
      ({ x: dropX, y: dropY } = clampIconIntoZone(dropX, dropY));
      this.draggedItem.setIconPosition(dropX, dropY);
      this.draggedItem = 0;
      return;
    }

    // Original: sub_45da20 at 0x45da20
    /**
     * Moves the dragged icon within its zone, or updates the hovered button with a sound.
     *
     * x and y are read as 16 bits. While dragging: clamps (x-0xf, y-0xf) into the zone of x and moves the icon.
     * Otherwise updates hoveredButton and plays select.wav when it changes to a button.
     */
    handleMouseMove(x: number, y: number) {
      let moveX = uint16(x);
      let moveY = uint16(y);
      const oldHover = this.hoveredButton;
      this.hoveredButton = -1;
      if (this.draggedItem !== 0) {
        moveX = (moveX - 0xf) & 0xffff;
        moveY = (moveY - 0xf) & 0xffff;
        ({ x: moveX, y: moveY } = clampIconIntoZone(moveX, moveY));
        this.draggedItem.setIconPosition(moveX, moveY);
        return;
      }
      let coordY = moveY;
      if (coordY > OK_BUTTON.top && coordY < OK_BUTTON.bottom) {
        let coordX = moveX;
        if (coordX > OK_BUTTON.left && coordX < OK_BUTTON.right) {
          this.hoveredButton = 0;
        }
        coordX = moveX;
        if (coordX > CANCEL_BUTTON.left && coordX < CANCEL_BUTTON.right) {
          this.hoveredButton = 1;
        }
      }
      const hover = this.hoveredButton;
      if ((hover | 0) > -1 && hover !== oldHover) {
        G.app.playSound(SOUND.SELECT, 0);
      }
    }

}

