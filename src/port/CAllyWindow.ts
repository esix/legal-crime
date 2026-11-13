// The alliance window ("CAllyWin"): one draggable icon per other living player, dropped into zones to set
// alliances; OK issues a CSetAllianceCommand per player.
// The icon start positions (ICON_SLOTS) and the drop-zone bounds (ZONES) are the constant tables below.
// Original: size 0x20, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { G } from "../runtime/globals.ts";
import { NULL, uint16 } from "../runtime/mem.ts";
import { CAllyWindowIcon, CList, CSetAllianceCommand, Rect } from "./classes.ts";
import { LIST_INSERT, LIST_OP, RELATION, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { appendErrorLog } from "./textLog.ts";
import { showIconNames } from "../ui/iconNames.ts";
import type { IconName } from "../ui/iconNames.ts";
import type { Surface } from "../host/display.ts";
// </imports>
import type { CLocalPlayer, CPlayer, CWorld } from "./classes.ts";

// OK / Cancel button boxes { left, top, right, bottom } on the screen (compared exclusively); a hovered button's
// picture is drawn at its left, top.
const OK_BUTTON = { left: 250, top: 498, right: 350, bottom: 523 };
const CANCEL_BUTTON = { left: 450, top: 498, right: 550, bottom: 523 };
// The four drop zones { left, top, right, bottom } (at 0x48e1e8, 16-byte rows), as AllyWin.bmp labels them: top row
// = the player does not cooperate with us (its relation to us is ENEMY), bottom row = it does; left column = we do not
// cooperate (OK sends RELATION.ENEMY), right column = we do (RELATION.ALLY).
const ZONES = [
    { left: 228, top: 197, right: 356, bottom: 304 },   // 0: top left
    { left: 403, top: 197, right: 531, bottom: 304 },   // 1: top right
    { left: 228, top: 345, right: 356, bottom: 452 },   // 2: bottom left
    { left: 403, top: 345, right: 531, bottom: 452 },   // 3: bottom right
];
// The player icons are ICON_SIZE pixels square.
const ICON_SIZE = 30;
// The lines between the zone columns and rows: halfway between the right / bottom edge of an icon at the edge of
// zone 0 and zone 3's left / top. (The original computes them in each mouse handler.)
const SPLIT_X = (((((ZONES[0].right + ICON_SIZE - ZONES[3].left) | 0) / 2) | 0) + ZONES[0].right + ICON_SIZE) | 0;
const SPLIT_Y = (((((ZONES[0].bottom + ICON_SIZE - ZONES[3].top) | 0) / 2) | 0) + ZONES[0].bottom + ICON_SIZE) | 0;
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
    surface: Surface | 0 = 0;                            // +0x00
    hoveredButton = 0;                                   // +0x04 -1 none, else the button index
    world: CWorld = NULL;                                // +0x08 set by the constructor
    draggedItem: CAllyWindowIcon | 0 = 0;                // +0x0c
    playerItems: CList<CAllyWindowIcon> = new CList();   // +0x10 CList

    // Original: sub_45b796 at 0x45b796
    /**
     * Constructor (CAllyWindow): builds a draggable icon per other living player, placed by mutual alliance zone.
     *
     * Builds one list item per WORLD_LIST.PLAYERS entry that is not the local player and is alive; each item gets a
     * start position from one of four 13-entry tables chosen by the two mutual ENEMY tests (one counter per
     * table, each advanced mod 13).
     */
    initAllyWin(world: CWorld): this {
        this.playerItems.initList();
        this.surface = 0;
        this.hoveredButton = -1;
        this.world = world;
        this.draggedItem = 0;
        const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
        const zoneCounters = new Int32Array(4);            // icons placed so far per zone (the original zeroes them)
        const playerList = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let player = playerList.seek(LIST_OP.FIRST, 0);
        if (player === 0) {
            return this;
        }
        const items = this.playerItems;
        do {
            if (player !== localPlayer && player.isAlive()) {
                const item = new CAllyWindowIcon().initAllyWindowIcon(player, this.world);
                items.insertItem(LIST_INSERT.BACK, item);
                // the zone by the two relations: 0 enemies both ways, 1 only they to us, 2 only we to them, 3 neither
                let zone;
                if (player.getRelation(localPlayer) === RELATION.ENEMY) {
                    zone = localPlayer.getRelation(player) === RELATION.ENEMY ? 0 : 1;
                } else {
                    zone = localPlayer.getRelation(player) === RELATION.ENEMY ? 2 : 3;
                }
                item.setIconPosition(ICON_SLOTS[zone][zoneCounters[zone]].x, ICON_SLOTS[zone][zoneCounters[zone]].y);
                zoneCounters[zone] = ((zoneCounters[zone] + 1) | 0) % 13;
            }
            player = playerList.seek(LIST_OP.NEXT, 0);
        } while (player !== 0);
        return this;
    }

    // Original: sub_45b970 at 0x45b970
    /** Destructor (CAllyWindow): deletes all player icon items, clears the surface field and destroys the item list. */
    destroyWindow() {
        this.playerItems.deleteAllItems();             // (inlined in the original)
        this.surface = 0;
        this.playerItems.destroyList();
        return;
    }

    // Original: sub_45b9d4 at 0x45b9d4
    /** Prepares the window by loading its bitmap; returns 1 on success, 0 on failure. */
    openWindow(): 0 | 1 {
        const loaded = this.loadSurface();
        return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_45ba00 at 0x45ba00
    /** Loads Pics\AllyWin.bmp; returns 1, or 0 on failure. */
    loadSurface(): 0 | 1 {
        const surf = loadPictureSurface("Pics\\AllyWin.bmp");
        this.surface = surf;
        if (surf === 0) {
            appendErrorLog("Couldn't load bitmap Pics\\AllyWin.bmp", 0);
            return 0;
        }
        return 1;
    }

    // Original: sub_45ba83 at 0x45ba83
    /**
     * Draws the background, hovered button and player icons, shows their names; drops dead players.
     *
     * Order: the background and the hovered button; then every item whose player is gone is removed and deleted; then
     * each item's icon (the dragged item with a different source rect); then the names.
     */
    drawWindow() {
        const backBuffer = G.app.getBackBuffer();
        const srcRect = new Rect();                          // stack-local SDK struct
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 400;
        srcRect.bottom = 380;
        if (backBuffer === 0) {
            return;
        }
        if (this.surface === 0) {
            return;
        }
        backBuffer.drawSurface(this.surface, srcRect, 200, 150);
        coverBlit(srcRect, 200, 150);   // the window hides HTML text drawn before it
        const hovered = this.hoveredButton;
        if (hovered === 0) {
            srcRect.left = 0;
            srcRect.top = 380;
            srcRect.right = 100;
            srcRect.bottom = 405;
            backBuffer.drawSurface(this.surface, srcRect, OK_BUTTON.left, OK_BUTTON.top);
        } else if (hovered === 1) {
            srcRect.left = 100;
            srcRect.top = 380;
            srcRect.right = 200;
            srcRect.bottom = 405;
            backBuffer.drawSurface(this.surface, srcRect, CANCEL_BUTTON.left, CANCEL_BUTTON.top);
        }
        const pruneList = this.playerItems;
        let item = pruneList.moveFirst();
        while (item !== 0) {
            if (item.getPlayerNameIfPresent() === 0) {
                pruneList.removeCurrent();
                item.destroy(1);
                item = pruneList.moveFirst();
            } else {
                item = pruneList.moveNext();
            }
        }
        srcRect.left = 210;
        srcRect.top = 380;
        srcRect.right = 240;
        srcRect.bottom = 410;
        const iconList = this.playerItems;
        for (item = iconList.moveFirst(); item !== 0; item = iconList.moveNext()) {
            if (this.draggedItem === item) {
                srcRect.left = 240;
                srcRect.right = 270;
                const iconY = item.getIconY();
                const iconX = item.getIconX();
                backBuffer.drawSurface(this.surface, srcRect, iconX, iconY);
                srcRect.left = 210;
                srcRect.right = 240;
            } else {
                const iconY = item.getIconY();
                const iconX = item.getIconX();
                backBuffer.drawSurface(this.surface, srcRect, iconX, iconY);
            }
        }
        // The names go into the HTML layer (ui/iconNames.ts) instead of the frame. The original draws each here with
        // sub_41a648 (showShadowedTextAligned) in ARIAL16 green, centred on the icon's x + 15, at the icon's y +
        // ICON_SIZE, at most 150 wide.
        const names: IconName[] = [];
        const nameList = this.playerItems;
        for (item = nameList.moveFirst(); item !== 0; item = nameList.moveNext()) {
            const name = item.getPlayerNameIfPresent();
            if (name !== 0) {
                const nameY = (item.getIconY() + ICON_SIZE) | 0;
                const nameX = (item.getIconX() + 15) | 0;
                names.push({ name, x: nameX, y: nameY });
            }
        }
        showIconNames("ally", names);
    }

    // Original: sub_45bd30 at 0x45bd30
    /**
     * OK sends alliance commands (1), Cancel returns 2, else starts dragging the clicked icon (0).
     *
     * x and y are read as 16-bit values. Button 1 (x in (250,350)) plays Click.wav and issues a
     * CSetAllianceCommand per item (ENEMY if the item's x < split, else ALLY) to CWorld; returns 1. Button 2
     * plays Click.wav and returns 2. Otherwise starts dragging the item under the cursor and returns 0.
     */
    handleMouseDown(x: number, y: number) {
        const clickX = uint16(x);
        const clickY = uint16(y);
        if (clickY > OK_BUTTON.top && clickY < OK_BUTTON.bottom) {
            if (clickX > OK_BUTTON.left && clickX < OK_BUTTON.right) {
                G.app.playSound(SOUND.CLICK, 0);
                const okList = this.playerItems;
                let item = okList.moveFirst();
                if (item === 0) {
                    return 1;
                }
                while (item !== 0) {
                    // left of the split: enemy, right of it: ally (one copy per side in the original)
                    const relation = (item.getIconX() | 0) < SPLIT_X ? RELATION.ENEMY : RELATION.ALLY;
                    const cmd = new CSetAllianceCommand().initSetAllianceCommand(this.world, item.getPlayer() as CPlayer, relation);
                    this.world.issueCommand(cmd);
                    item = okList.moveNext();
                }
                return 1;
            }
            if (clickX > CANCEL_BUTTON.left && clickX < CANCEL_BUTTON.right) {
                G.app.playSound(SOUND.CLICK, 0);
                return 2;
            }
        }
        const hitList = this.playerItems;
        let item = hitList.moveFirst();
        if (item === 0) {
            return 0;
        }
        while (item !== 0) {
            if ((item.getIconX() | 0) < clickX && ((item.getIconX() + ICON_SIZE) | 0) > clickX &&
                (item.getIconY() | 0) < clickY && ((item.getIconY() + ICON_SIZE) | 0) > clickY) {
                this.draggedItem = item;
                return 0;
            }
            item = hitList.moveNext();
        }
        return 0;
    }

    // Original: sub_45bf06 at 0x45bf06
    /**
     * Drops the dragged icon clamped into its alliance zone and clears the drag.
     *
     * x and y are read as 16-bit values. The item goes to (x-15, y-15), clamped into one of four zones (chosen by the
     * item's current position against the zone split lines). Clamp compares read the bounds as int32; clamp loads read
     * them as 16-bit words.
     */
    handleMouseUp(x: number, y: number) {
        let dropX = uint16(x);
        let dropY = uint16(y);
        const dragged = this.draggedItem;
        if (dragged === 0) {
            return;
        }
        dropY = (dropY - 15) & 0xffff;
        dropX = (dropX - 15) & 0xffff;
        // the row from the icon's current y, then the column from its current x (the original's four copies)
        const bottomRow = (dragged.getIconY() | 0) > SPLIT_Y;
        const rowZone = ZONES[bottomRow ? 3 : 0];
        if (dropY < rowZone.top) {
            dropY = rowZone.top;
        }
        if (dropY > rowZone.bottom) {
            dropY = rowZone.bottom;
        }
        const rightColumn = ((this.draggedItem as CAllyWindowIcon).getIconX() | 0) > SPLIT_X;
        const zone = ZONES[(bottomRow ? 2 : 0) + (rightColumn ? 1 : 0)];
        if (dropX < zone.left) {
            dropX = zone.left;
        }
        if (dropX > zone.right) {
            dropX = zone.right;
        }
        (this.draggedItem as CAllyWindowIcon).setIconPosition(dropX, dropY);
        this.draggedItem = 0;
    }

    // Original: sub_45c0a0 at 0x45c0a0
    /**
     * Moves the dragged icon within the window, or updates the hovered button with a sound.
     *
     * x and y are read as 16-bit values. Resets the hovered button to -1. While dragging, moves the item to
     * (x-15, y-15) clamped to the window; otherwise sets the hovered button to the one under the cursor and plays
     * select.wav when it changed to a button.
     */
    handleMouseMove(x: number, y: number) {
        let moveX = uint16(x);
        let moveY = uint16(y);
        const oldHover = this.hoveredButton;
        this.hoveredButton = -1;
        const dragged = this.draggedItem;
        if (dragged !== 0) {
            moveX = (moveX - 15) & 0xffff;
            moveY = (moveY - 15) & 0xffff;
            if ((dragged.getIconY() | 0) > SPLIT_Y) {
                if (moveY < ZONES[3].top) {
                    moveY = ZONES[3].top;
                }
                if (moveY > ZONES[3].bottom) {
                    moveY = ZONES[3].bottom;
                }
            } else {
                if (moveY < ZONES[0].top) {
                    moveY = ZONES[0].top;
                }
                if (moveY > ZONES[0].bottom) {
                    moveY = ZONES[0].bottom;
                }
            }
            if (moveX > ZONES[3].right) {
                moveX = ZONES[3].right;
            }
            if (moveX < ZONES[0].left) {
                moveX = ZONES[0].left;
            }
            (this.draggedItem as CAllyWindowIcon).setIconPosition(moveX, moveY);
            return;
        }
        if (moveY > OK_BUTTON.top && moveY < OK_BUTTON.bottom) {
            if (moveX > OK_BUTTON.left && moveX < OK_BUTTON.right) {
                this.hoveredButton = 0;
            }
            if (moveX > CANCEL_BUTTON.left && moveX < CANCEL_BUTTON.right) {
                this.hoveredButton = 1;
            }
        }
        const hovered = this.hoveredButton;
        if ((hovered | 0) > -1 && hovered !== oldHover) {
            G.app.playSound(SOUND.SELECT, 0);
        }
    }

}

