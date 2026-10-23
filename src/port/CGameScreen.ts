// The in-game screen: map view and objects, HUD panels and buttons, minimap, message log, selection and
// unit groups, and the mouse/keyboard handlers of the game screen.
// hudButtons is one array of 18 CHudButton: [0..5] are the large buttons, [6..17] the small ones (the
// original constructs and destroys the two ranges separately; elemPtr(this.hudButtons, 6, 0x78) is element 6).
// unitGroups is an array of 10 CObList; selectionList is an embedded CObList iterated with seek(4, 0) = first,
// seek(5, 0) = next. colorTable is the u16[10] colour table.
// The minimap is drawn pixel by pixel into an RGBA copy of the surface rectangle (PixelRect) with x/y coordinates.
// Window-message coordinates are dwords whose low 16 bits are the coordinate; callees read only the low word.
// G.data_477994 is the application object, G.data_4a0cc0 the string table.
// Original: size 0xaf4, no vtable.
// <imports>
import { rgb565, rgbaFromRgb565 } from "../host/colors.js";
import { loadPictureSurface } from "../host/ddraw.js";
import { fillRect, frameRect } from "../host/draw.js";
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { byteN, cbyte, elemPtr, fieldPtr, highInt16, highUint16, idiv32, int16, irem32, localRef, pack16, ref, setByteN, setHi16, setLo16, udiv32, uge, ugt, uint16, ult } from "../runtime/mem.js";
import { GetCursorPos, GetKeyState } from "../runtime/win32.js";
import { add, div, fcomSW, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { handleRankWindowCloseClick, playGameSound, setCdMusicMode } from "./app.js";
import { CAllyWindow, CInfoWindow, CMessageSendWindow, CMoneyWindow, CObList, CObjectActionCommand, CPacket, CRankWindow, CTextWidget, CTileSet, setClass } from "./classes.ts";
import { crtFloor, crtFtol, crtOperatorDelete, crtVecCtor, crtVecDtor, sprintf, strcat, strcpy } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { drawShadowedText, formatNumberWithSpaces } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { CCharacter, CMapObject } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";
import type { DirectDraw, PixelRect } from "../host/ddraw.js";

// ---- HUD layout and constants (read-only data of the original executable) ----

// Isometric tile geometry of the map view, in pixels.
const TILE = {
  width: 40,        // full tile width (half of it is the column phase of the draw walk)
  overhang: 101,    // how far tall objects reach above their cell: scroll Y may go this far above 0 and rows this
                    // far below the view are still drawn
  stepX: 40,        // x step between two cells drawn along one row of the draw walk
  height: 20,       // full tile height
  halfWidth: 20,    // screen x per map cell step
  halfHeight: 10,   // screen y per map cell step
};

// HUD rectangles {left, top, right, bottom} (inclusive bounds in the hit tests).
const HUD = {
  minimap: { left: 10, top: 390, right: 210, bottom: 590 },
  selectionPanel: { left: 230, top: 390, right: 486, bottom: 553 },   // info panel and the large command buttons
  budgetPanel: { left: 507, top: 390, right: 707, bottom: 589 },      // the five budget sliders
  recruitPanel: { left: 728, top: 390, right: 789, bottom: 589 },     // blood meter and the small recruit buttons
  menuButton: { left: 5, top: 0, right: 55, bottom: 13 },             // the menu opens (and the message log starts) below it
};

// Top-left corners of the 6 large command buttons (hudButtons 0..5). Table at 0x476b18.
const LARGE_BUTTONS = [
  { x: 230, y: 504 }, { x: 273, y: 504 }, { x: 316, y: 504 }, { x: 359, y: 504 }, { x: 402, y: 504 }, { x: 445, y: 504 },
];

// Top-left corners of the 12 small recruit buttons (hudButtons 6..17), indexed by recruit slot. Table at 0x476b48.
const SMALL_BUTTONS = [
  { x: 730, y: 392 }, { x: 730, y: 425 }, { x: 730, y: 458 }, { x: 730, y: 491 }, { x: 730, y: 524 }, { x: 730, y: 557 },
  { x: 760, y: 392 }, { x: 760, y: 425 }, { x: 760, y: 458 }, { x: 760, y: 491 }, { x: 760, y: 524 }, { x: 760, y: 557 },
];

// The five budget sliders {left, top, right, bottom}; a slider value is a pixel offset from left. Table at 0x476bf8.
const SLIDERS = [
  { left: 546, top: 447, right: 680, bottom: 471 },
  { left: 546, top: 472, right: 680, bottom: 498 },
  { left: 546, top: 499, right: 680, bottom: 525 },
  { left: 546, top: 526, right: 680, bottom: 553 },
  { left: 546, top: 554, right: 680, bottom: 580 },
];

// Items of the drop-down game menu {left, top, right, bottom}, with the hoveredMenuButton value of each.
// Table at 0x476c48 (in this order: restart, allies, message, rank, money, help, quit).
const MENU_ITEMS = {
  restart: { left: 5, top: 93, right: 96, bottom: 107 },    // hover 6: restart the episode (single player only)
  allies: { left: 5, top: 18, right: 96, bottom: 32 },      // hover 1: ally window
  message: { left: 5, top: 33, right: 96, bottom: 47 },     // hover 2: message window
  rank: { left: 5, top: 48, right: 96, bottom: 62 },        // hover 3: rank window
  money: { left: 5, top: 63, right: 96, bottom: 77 },       // hover 4: money window
  help: { left: 5, top: 78, right: 96, bottom: 92 },        // hover 5: episode tip window
  quit: { left: 5, top: 108, right: 96, bottom: 122 },      // hover 7: quit to the game end screen
};

// The slider hit test runs over six table entries: the original's loop goes one entry past the slider table into
// the first menu item (unreachable from inside the budget panel).
const SLIDER_HIT_RECTS = [...SLIDERS, MENU_ITEMS.restart];

// TIPTEXT row shown by the help menu item, per episode 0..20. Table at 0x476cb8.
const EPISODE_TIP_INDEX = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

// Piecewise-linear mapping between a slider's pixel value and its budget percentage: five segments of 20%
// each, segment k covering pixels [startPx[k], startPx[k] + widthPx[k]).
const SLIDER_CURVE = {
  startPx: [0, 49, 88, 108, 122],
  widthPx: [49, 39, 20, 14, 12],
  segmentPercent: 20,
  startPercent: [0, 20, 40, 60, 80],
  percentBreaks: [21, 41, 61, 81],   // a percentage below percentBreaks[k] maps back into segment k
  totalPercent: 100,
  otherSliders: 4,                   // the sliders that share what the changed one leaves
};

// Divisors of the four favour (green) bars under sliders 1..4: the bar is full at sqrt(points) / scale = 1.
const FAVOUR_BAR_SCALES = [40, 40, 40, 40];
const FAVOUR_TEXT_THRESHOLD = 1.5;          // favour above this selects the second hover text
const BLOOD_METER_SCALE = 210;              // recruit progress (0..1) to blood meter pixels
const FBI_RAID_METER_SCALE = 210;           // FBI raid progress (0..1) to meter pixels
const PERCENT_SCALE = 100;                  // fraction to percent in the info texts
const NO_PROGRESS = -1;                     // command progress value meaning "none"
const DEFAULT_PROGRESS = 50;                // progress shown instead of NO_PROGRESS
const PROGRESS_BAR_WIDTH = 252;             // command progress bar width in pixels at progress 1

// Jump tables of the original's goto-heavy code (block addresses, used as state-machine states).
// drawSelectionInfo: by relation (0..4), table at 0x476db0.
const INFO_NAME_BY_RELATION = [0x40b07f, 0x40b0ab, 0x40b0d7, 0x40aa98, 0x40b07f];
// drawSelectionInfo: by unit type (0..12), table at 0x476dc4.
const INFO_BY_UNIT_TYPE = [
  0x40b138, 0x40b15b, 0x40b17e, 0x40b1a1, 0x40b1c4, 0x40b20a, 0x40b2ad, 0x40b1e7, 0x40b22d, 0x40b24d, 0x40b2ad,
  0x40b26d, 0x40b28d,
];
// drawSelectionInfo: status line by relation (0..4), table at 0x476df8.
const INFO_STATUS_BY_RELATION = [0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8];
// drawSelectionInfo: market share line by illegal kind - 1 (0..3), table at 0x476e0c.
const INFO_SHARE_BY_ILLEGAL_KIND = [0x40b482, 0x40b482, 0x40b482, 0x40b482];
// drawSelectionInfo: building status line by relation (0..5), table at 0x476e1c.
const INFO_BUILDING_STATUS_BY_RELATION = [0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8, 0x40ad3e];
// drawSelectionInfo: detail lines by illegal kind (0..5), table at 0x476e34.
const INFO_DETAIL_BY_ILLEGAL_KIND = [0x40b764, 0x40b816, 0x40b839, 0x40b85c, 0x40b87f, 0x40b8a2];
// Mouse click on a large button: cursor by command id - 1 (0..5), table at 0x4771e8.
const CURSOR_BY_COMMAND = [0x412acd, 0x412adc, 0x412a7d, 0x412acd, 0x412a7d, 0x412acd];
// Key handler by key code - 0x30 ('0'..'t'), table at 0x4770d4.
const KEY_HANDLERS = [
  0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, // '0'..'9'
  0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54,                               // ':'..'@'
  0x411594, 0x41120e, 0x4113a6, 0x4117ce, 0x411660, 0x411b54, 0x4114cb, 0x410f60, 0x41142e, 0x411b54, // 'A'..'J'
  0x411296, 0x41131e, 0x4110e9, 0x411b54, 0x411717, 0x411060, 0x411b54, 0x411883, 0x411186, 0x410fd7, // 'K'..'T'
  0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54,                                         // 'U'..'Z'
  0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54,                                         // '['..'`'
  0x411594, 0x41120e, 0x4113a6, 0x4117ce, 0x411660, 0x411b54, 0x4114cb, 0x410f60, 0x41142e, 0x411b54, // 'a'..'j'
  0x411296, 0x41131e, 0x4110e9, 0x411b54, 0x411717, 0x411060, 0x411b54, 0x411883, 0x411186, 0x410fd7, // 'k'..'t'
];

export class CGameScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_408e20 at 0x408e20
    /** Clears the banner-visible flag. */
    hideBanner() {
      this.isBannerShown = 0;
      return this;
    }

    // Original: sub_4094b0 at 0x4094b0
    /** Constructor: builds HUD buttons, lists, colour table, view rect and default state; returns this. */
    initGameScreen(): any {
      // Construct the 6 large buttons (elements 0..5).
      crtVecCtor(this.hudButtons, 0x78, 6, 0x402010, 0);
      // Construct the 12 small buttons (elements 6..17).
      crtVecCtor(elemPtr(this.hudButtons, 6, 0x78), 0x78, 0xc, 0x402010, 0);
      // Construct the embedded selection list.
      const selList = this.selectionList;
      selList.items.initList();
      setClass(selList, CObList);
      this.messageLog.initMsgLog();
      // Construct the 10 unit-group lists.
      crtVecCtor(this.unitGroups, 0x14, 0xa, 0x414bc0, 0);
      this.backSurface = 0;
      this.buttonSurface = 0;
      this.minimapSurface = 0;
      this.palette = 0;
      this.syncSurface = 0;
      this.bloodSurface = 0;
      this.menuSurface = 0;
      this.sprites = 0;
      this.tooltipButtonIndex = -1;
      // Large buttons.
      let i = 0;
      do {
        this.hudButtons[i].setIdAndRect(i, LARGE_BUTTONS[i].x, LARGE_BUTTONS[i].y, 0x2b, 0x2b);
        i = i + 1;
      } while (ult(i, 6));
      i = 6;
      // Small buttons.
      do {
        this.hudButtons[i].setIdAndRect(i, SMALL_BUTTONS[i - 6].x, SMALL_BUTTONS[i - 6].y, 0x1e, 0x1e);
        i = i + 1;
      } while (ult(i, 0x12));
      this.sliderValues[0] = (SLIDERS[0].right - SLIDERS[0].left) | 0;
      this.sliderValues[1] = 0;
      this.sliderValues[2] = 0;
      this.sliderValues[3] = 0;
      this.sliderValues[4] = 0;
      this.activeSlider = -1;
      this.scrollX = 0;
      this.scrollY = 0;
      this.world = G.data_477994.getWorld();
      this.rubberBandState = 0;
      this.armedButtonIndex = -1;
      this.lastAnimTick = readTickCount() >>> 0;
      this.colorTable[0] = 0xf2;
      this.colorTable[1] = 7;
      this.colorTable[2] = 0xf9;
      this.colorTable[3] = 0xfa;
      this.colorTable[4] = 0xfc;
      this.colorTable[5] = 0xf8;
      this.colorTable[6] = 0xfe;
      this.colorTable[7] = 0;
      this.colorTable[8] = 0xfb;
      this.colorTable[9] = 0xfd;
      this.isMinimapTerrainReady = 0;
      let value = G.data_477994.getConfig().getViewInset();
      this.mapViewLeft = value | 0;
      this.mapViewTop = ((value | 0) / 2) | 0;
      this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
      this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
      if (this.mapViewWidth < 0x190) {
        this.mapViewWidth = 0x190;
      }
      if (this.mapViewHeight < 0xc8) {
        this.mapViewHeight = 0xc8;
      }
      if (this.mapViewHeight > 0x17c) {
        this.mapViewHeight = 0x17c;
      }
      this.notifyFlag910 = 0;
      this.edgeScrollDirX = -1;
      this.edgeScrollDirY = -1;
      this.isAnimFrameDue = 0;
      this.recruitButtonSlot = -1;
      this.recruitIconSprite = -1;
      this.textEntryWidget = 0;
      this.hoveredMenuButton = -1;
      this.allyWindow = 0;
      this.selectedGroupNumber = -1;
      this.messageSendWindow = 0;
      this.textEntryMode = -1;
      this.createTick = readTickCount() >>> 0;
      this.isRecruitInProgress = 0;
      this.rankWindow = 0;
      this.markerAnimFrame = 0;
      this.markedObject = 0;
      G.data_477994.resetStats();
      this.recruitOrderTick = 0;
      this.bloodAnimFrame = 0;
      this.syncPhaseSnapshot = this.world.getSyncPhase() & 0xff;
      this.syncWaitStartTick = readTickCount() >>> 0;
      this.isSyncWindowShown = 1;
      value = G.data_4a0cc0.getString(5, 0);
      // UNVERIFIED: the original can overflow syncWindowText (char[0x50]) here (unbounded strcpy).
      strcpy(this.syncWindowText, value);
      this.isBannerShown = 0;
      G.data_477994.loadSoundSlots(1);
      this.moneyWindow = 0;
      this.lastEdgeScrollTick = -350;
      this.edgeScrollSpeed = 0x32;
      this.infoWindow = 0;
      return this;
    }

    // Original: sub_409855 at 0x409855
    /** Cleanup before delete: clears selection/groups, deletes dialogs, clears the surface fields, releases the sprite set. */
    destroyGameScreen() {
      this.selectOnly(0);
      let k = 0;                                          // index into unitGroups
      do {
        const group = this.unitGroups[k];
        let item = group.seek(4, 0);
        if (item !== 0) {
          do {
            group.removeCurrent();
            item = group.seek(4, 0);
          } while (item !== 0);
        }
        k = k + 1;
      } while (k < 10);
      G.data_477994.setCursor(0);
      G.data_477994.loadSoundSlots(0);
      let soundId = 0;
      do {
        G.data_477994.stopSound(soundId);
        soundId = soundId + 1;
      } while (ult(soundId, 0xcd));
      G.data_477994.setFocusedWidget(0);
      let obj = this.infoWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.releaseSurface();
          crtOperatorDelete(this.infoWindow);
        }
        this.infoWindow = 0;
      }
      obj = this.allyWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyAllyWin();
          crtOperatorDelete(this.allyWindow);
        }
        this.allyWindow = 0;
      }
      obj = this.messageSendWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyMessSend();
          crtOperatorDelete(this.messageSendWindow);
        }
        this.messageSendWindow = 0;
      }
      obj = this.rankWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.releaseSurface();
          crtOperatorDelete(this.rankWindow);
        }
        this.rankWindow = 0;
      }
      obj = this.moneyWindow;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyMoneyWin();
          crtOperatorDelete(this.moneyWindow);
        }
        this.moneyWindow = 0;
      }
      obj = this.textEntryWidget;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destructTextBox();
          crtOperatorDelete(this.textEntryWidget);
        }
        this.textEntryWidget = 0;
      }
      this.bloodSurface = 0;
      this.menuSurface = 0;
      this.syncSurface = 0;
      this.backSurface = 0;
      this.buttonSurface = 0;
      this.minimapSurface = 0;
      obj = this.sprites;
      if (obj !== 0) {
        if (obj !== 0) {
          obj.destroyTileSet();
          crtOperatorDelete(this.sprites);
        }
        this.sprites = 0;
      }
      destroyUnitGroupLists(this.unitGroups);
      this.messageLog.clearMessages();
      const selList = this.selectionList;
      setClass(selList, CObList);
      selList.items.destroyList();
      destroySmallHudButtons(elemPtr(this.hudButtons, 6, 0x78));
      destroyLargeHudButtons(this.hudButtons);
      return; // the original returns a stale value here
    }

    // Original: sub_409b84 at 0x409b84
    // Toggles the object's membership in the selection list.
    /** Adds the object to the selection list or removes it if already selected. */
    toggleObjectSelection(object: CCharacter) {
      const selection = this.selectionList;
      let obj = selection.seek(4, 0);
      if (obj !== 0 && object !== obj) {
        do {
          obj = selection.seek(5, 0);
        } while (obj !== 0 && object !== obj);
      }
      if (obj === 0) {
        object.setSelected(1);
        this.selectionList.insert(8, object);
      } else {
        object.setSelected(0);
        this.selectionList.removeCurrent();
      }
      this.selectedGroupNumber = -1;
      return this;
    }

    // Original: sub_409c23 at 0x409c23
    /** Every 250 ms sets the redraw flag and advances the sprite set's animation counter. */
    tickSpriteAnimation() {
      let retVal = readTickCount();
      const now = retVal;
      if (((this.lastAnimTick + 0xfa) | 0) < (now | 0)) {
        this.isAnimFrameDue = 1;
        retVal = this.sprites.advanceGlobalFrame();
        this.lastAnimTick = now >>> 0;
      }
      return retVal;
    }

    // Original: sub_409c60 at 0x409c60
    // changedIndex is the slider that was changed. Converts the five slider values to percentages (piecewise-linear,
    // SLIDER_CURVE), rescales the other four so the total is 100, converts them back, and (if
    // pushToWorld) stores the percentages in the world.
    // UNVERIFIED: changedIndex outside 0..4 makes the original read/write other stack locals; that cannot be
    // represented here (callers pass activeSlider).
    /** Rescales the five budget sliders to total 100% around the changed one; optionally stores them. */
    rebalanceSliders(changedIndex: any, pushToWorld: any) {
      let retVal = 0;                                        // tracked for the return value only
      let sw;
      let st;
      let total = toFloat32(fromInt32(0));
      const percents = [0, 0, 0, 0, 0];                     // every entry is written by the first loop
      let remaining = 0;
      let shareBefore = 0;
      let shareAfter = 0;
      let i = 0;
      do {
        retVal = this.sliderValues[i] | 0;
        if (retVal < SLIDER_CURVE.startPx[1]) {
          st = fromInt32(this.sliderValues[i] | 0);
          st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
          st = div(st, fromDouble(SLIDER_CURVE.widthPx[0]));
          percents[i] = toFloat32(st);
        } else if (retVal < SLIDER_CURVE.startPx[2]) {
          st = fromInt32(this.sliderValues[i] | 0);
          st = sub(st, fromDouble(SLIDER_CURVE.startPx[1]));
          st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
          st = div(st, fromDouble(SLIDER_CURVE.widthPx[1]));
          st = add(st, fromDouble(SLIDER_CURVE.startPercent[1]));
          percents[i] = toFloat32(st);
        } else if (retVal < SLIDER_CURVE.startPx[3]) {
          st = fromInt32(this.sliderValues[i] | 0);
          st = sub(st, fromDouble(SLIDER_CURVE.startPx[2]));
          st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
          st = div(st, fromDouble(SLIDER_CURVE.widthPx[2]));
          st = add(st, fromDouble(SLIDER_CURVE.startPercent[2]));
          percents[i] = toFloat32(st);
        } else if (retVal < SLIDER_CURVE.startPx[4]) {
          const rawValue = retVal;
          st = fromInt32(rawValue);
          st = sub(st, fromDouble(SLIDER_CURVE.startPx[3]));
          st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
          st = div(st, fromDouble(SLIDER_CURVE.widthPx[3]));
          st = add(st, fromDouble(SLIDER_CURVE.startPercent[3]));
          percents[i] = toFloat32(st);
        } else {
          st = fromInt32(this.sliderValues[i] | 0);
          st = sub(st, fromDouble(SLIDER_CURVE.startPx[4]));
          st = mul(st, fromDouble(SLIDER_CURVE.segmentPercent));
          st = div(st, fromDouble(SLIDER_CURVE.widthPx[4]));
          st = add(st, fromDouble(SLIDER_CURVE.startPercent[4]));
          percents[i] = toFloat32(st);
        }
        if (i !== (changedIndex | 0)) {
          total = toFloat32(add(fromDouble(percents[i]), fromDouble(total)));
        }
        retVal = 4;
        i = i + 1;
      } while (ult(i, 5));
      retVal = changedIndex | 0;
      remaining = toFloat32(sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(percents[retVal])));
      sw = fcomSW(fromDouble(total), fromInt32(0));
      if ((sw & 0x4100) === 0) {                          // total > 0
        i = 0;
        if ((changedIndex | 0) > i) {
          do {
            st = mul(fromDouble(percents[i]), fromDouble(remaining));
            st = div(st, fromDouble(total));
            percents[i] = toFloat32(st);
            i = i + 1;
          } while (i < (changedIndex | 0));
        }
        i = ((changedIndex | 0) + 1) | 0;
        if (i < 5) {
          do {
            st = mul(fromDouble(percents[i]), fromDouble(remaining));
            st = div(st, fromDouble(total));
            percents[i] = toFloat32(st);
            i = i + 1;
          } while (i < 5);
        }
      } else {
        i = 0;
        if ((changedIndex | 0) > i) {
          shareBefore = toFloat32(div(fromDouble(remaining), fromDouble(SLIDER_CURVE.otherSliders)));
          do {
            percents[i] = shareBefore;
            i = i + 1;
          } while (i < (changedIndex | 0));
        }
        i = ((changedIndex | 0) + 1) | 0;
        if (i < 5) {
          shareAfter = toFloat32(div(fromDouble(remaining), fromDouble(SLIDER_CURVE.otherSliders)));
          do {
            percents[i] = shareAfter;
            i = i + 1;
          } while (i < 5);
        }
      }
      total = toFloat32(fromInt32(0));
      for (let k = 0; k < 5; k++) {
        total = toFloat32(add(fromDouble(percents[k]), fromDouble(total)));
      }
      retVal = 4;
      sw = fcomSW(fromDouble(total), fromDouble(SLIDER_CURVE.totalPercent));
      if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {     // total < 100 and ordered
        retVal = changedIndex | 0;
        if (retVal < 4) {
          st = sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(total));
          st = add(st, fromDouble(percents[retVal + 1]));
          percents[retVal + 1] = toFloat32(st);
        } else {
          st = sub(fromDouble(SLIDER_CURVE.totalPercent), fromDouble(total));
          st = add(st, fromDouble(percents[0]));
          percents[0] = toFloat32(st);
        }
      }
      const values = this.sliderValues;
      i = 0;
      do {
        if (i !== (changedIndex | 0)) {
          sw = fcomSW(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[0]));
          if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
            st = fromDouble(percents[i]);
            st = mul(st, fromDouble(SLIDER_CURVE.widthPx[0]));
            st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
            retVal = crtFtol(st);                         // truncate to int32
            values[i] = retVal | 0;
          } else {
            sw = fcomSW(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[1]));
            if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
              st = fromDouble(percents[i]);
              st = sub(st, fromDouble(SLIDER_CURVE.startPercent[1]));
              st = mul(st, fromDouble(SLIDER_CURVE.widthPx[1]));
              st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
              st = add(st, fromDouble(SLIDER_CURVE.startPx[1]));
              retVal = crtFtol(st);
              values[i] = retVal | 0;
            } else {
              sw = fcomSW(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[2]));
              if ((sw & 0x400) === 0 && (sw & 0x100) !== 0) {
                st = fromDouble(percents[i]);
                st = sub(st, fromDouble(SLIDER_CURVE.startPercent[2]));
                st = mul(st, fromDouble(SLIDER_CURVE.widthPx[2]));
                st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
                st = add(st, fromDouble(SLIDER_CURVE.startPx[2]));
                retVal = crtFtol(st);
                values[i] = retVal | 0;
              } else {
                sw = fcomSW(fromDouble(percents[i]), fromDouble(SLIDER_CURVE.percentBreaks[3]));
                if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
                  st = fromDouble(percents[i]);
                  st = sub(st, fromDouble(SLIDER_CURVE.startPercent[3]));
                  st = mul(st, fromDouble(SLIDER_CURVE.widthPx[3]));
                  st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
                  st = add(st, fromDouble(SLIDER_CURVE.startPx[3]));
                  retVal = crtFtol(st);
                  values[i] = retVal | 0;
                } else {
                  st = fromDouble(percents[i]);
                  st = sub(st, fromDouble(SLIDER_CURVE.startPercent[4]));
                  st = mul(st, fromDouble(SLIDER_CURVE.widthPx[4]));
                  st = div(st, fromDouble(SLIDER_CURVE.segmentPercent));
                  st = add(st, fromDouble(SLIDER_CURVE.startPx[4]));
                  retVal = crtFtol(st);
                  values[i] = retVal | 0;
                }
              }
            }
          }
        }
        i = i + 1;
      } while (ult(i, 5));
      if (pushToWorld !== 0) {
        i = 0;
        do {
          retVal = this.world.setCategoryFactor(i, percents[i]);
          i = i + 1;
        } while (ult(i, 5));
      }
      // Returns the last setCategoryFactor result (pushToWorld != 0) or the last crtFtol result.
      return retVal;
    }

    // Original: sub_409fe7 at 0x409fe7
    // cell is packed (low 16 bits x, high 16 bits y).
    // Centres the view on the cell: computes the cell's screen position, subtracts half the viewport and clamps the
    // scroll to [0, (W+H)*TILE.halfWidth - mapViewWidth] x [-TILE.overhang, (W+H)*TILE.halfHeight - mapViewHeight]. Returns the
    // new scroll Y.
    /** Scrolls the view so the packed map cell is centred, clamped to the map; returns new scroll Y. */
    centerViewOnCell(cell: number) {
      const screenY = localRef(0);                         // written by cellToScreen
      const screenX = localRef(0);                         // written by cellToScreen
      this.cellToScreen(cell, screenX, screenY);
      screenX.set((screenX.get() - ((this.mapViewWidth / 2) | 0)) | 0);
      screenY.set((screenY.get() - ((this.mapViewHeight / 2) | 0)) | 0);
      if (screenX.get() < 0) {
        screenX.set(0);
      }
      let limit = int16(this.world.getMapWidth());
      limit = (limit + int16(this.world.getMapHeight())) | 0;
      limit = Math.imul(limit, TILE.halfWidth);
      limit = (limit - this.mapViewWidth) | 0;
      if (limit < screenX.get()) {
        // the same expression is recomputed (both getters called again)
        limit = int16(this.world.getMapWidth());
        limit = (limit + int16(this.world.getMapHeight())) | 0;
        limit = Math.imul(limit, TILE.halfWidth);
        limit = (limit - this.mapViewWidth) | 0;
        screenX.set(limit);
      }
      limit = (-TILE.overhang) | 0;
      if (limit > screenY.get()) {
        screenY.set(limit);
      }
      limit = int16(this.world.getMapWidth());
      limit = (limit + int16(this.world.getMapHeight())) | 0;
      limit = Math.imul(limit, TILE.halfHeight);
      limit = (limit - this.mapViewHeight) | 0;
      if (limit < screenY.get()) {
        limit = int16(this.world.getMapWidth());
        limit = (limit + int16(this.world.getMapHeight())) | 0;
        limit = Math.imul(limit, TILE.halfHeight);
        limit = (limit - this.mapViewHeight) | 0;
        screenY.set(limit);
      }
      this.scrollX = screenX.get() | 0;
      limit = screenY.get() | 0;
      this.scrollY = limit;
      return limit;
    }

    // Original: sub_40a118 at 0x40a118
    // Clears the HUD button's command. No return value.
    /** Clears HUD button buttonIndex (0..17) of the 18-button array. */
    clearHudButton(buttonIndex: number) {
      const idx = buttonIndex | 0;
      if (idx < 6) {
        // UNVERIFIED: a negative index addresses memory before hudButtons in the original (not representable; the
        // element lookup below yields undefined and the call throws).
        this.hudButtons[idx].clearCommand();
      }
      if (idx > 5 && idx < 0x12) {
        this.hudButtons[idx].clearCommand();
      }
      return; // the original returns a stale value when neither call is made
    }

    // Original: sub_40a160 at 0x40a160
    // Creates the 0xc8x0xc8 off-screen surface (field_0x8), loads the screen resources, selects the first object
    // of world list 4 (or list 3), centres the view on it and starts the game. Returns 1, or 0 on failure.
    /** Creates the minimap surface, loads resources, selects and centres on a first object; returns 1/0. */
    startScreen(directDraw: DirectDraw) {
      // UNVERIFIED: the fields not written below are uninitialised stack memory in the original (zero here).
      const surfDesc = zeroInit({}, 'W32_DDSURFACEDESC');
      surfDesc.field_0x0 = 0x6c;
      surfDesc.field_0x4 = 7;
      surfDesc.field_0x68 = 0x40;
      surfDesc.field_0x8 = 0xc8;
      surfDesc.field_0xc = 0xc8;
      let retVal = directDraw.createSurface(surfDesc, ref(this, 'field_0x8'), 0);
      if (retVal !== 0) {
        return 0;
      }
      retVal = this.loadScreenResources();
      if (retVal === 0) {
        return 0;
      }
      let list = this.world.getCategoryList(4);
      let first = list.seek(4, 0);
      if (first === 0) {
        list = this.world.getCategoryList(3);
        first = list.seek(4, 0);
      }
      this.selectOnly(first);
      retVal = first.getPosition();
      this.centerViewOnCell(retVal);
      setCdMusicMode(2, 1);
      retVal = G.data_477994.getCommObject();
      if (retVal === 0) {
        this.openInfoWindow(1);
      }
      return 1;
    }

    // Original: sub_40a245 at 0x40a245
    // Draws the five slider bars from GameButt.bmp, the local player's income and cash as text, and four green
    // bars whose length comes from the player's favour points (sqrt(v)/40 × width, or 20 + sqrt(sqrt(v − 1600))).
    /** Draws the five slider bars, local player's income and cash, and the four green stat bars. */
    drawBudgetPanel() {
      const backBuffer = G.data_477994.getBackBuffer();
      const localPlayer = this.world.getLocalPlayer();
      const netIncome = localPlayer.getNetIncome();
      let tmp = localPlayer.getCash();
      const barRect = zeroInit({}, 'W32_RECT');            // Win32 RECT {left, top, right, bottom}
      barRect.top = 0x2b;
      barRect.right = 0x94;
      barRect.left = 0x10;
      barRect.bottom = 0x3f;
      this.sprites.setClipRect(HUD.budgetPanel.left, HUD.budgetPanel.top, HUD.budgetPanel.right, HUD.budgetPanel.bottom);
      let barWidth = this.sliderValues[0];
      if (barWidth > 0) {
        barRect.right = (barRect.left + barWidth) | 0;
        if (barRect.right > 0x94) {
          barRect.right = 0x94;
        }
        backBuffer.drawSurface(this.buttonSurface, barRect, SLIDERS[0].left, SLIDERS[0].top);
      }
      barWidth = this.sliderValues[1];
      if (barWidth > 0) {
        barRect.right = (barRect.left + barWidth) | 0;
        if (barRect.right > 0x94) {
          barRect.right = 0x94;
        }
        backBuffer.drawSurface(this.buttonSurface, barRect, SLIDERS[1].left, SLIDERS[1].top);
      }
      barWidth = this.sliderValues[2];
      if (barWidth > 0) {
        barRect.right = (barRect.left + barWidth) | 0;
        if (barRect.right > 0x94) {
          barRect.right = 0x94;
        }
        backBuffer.drawSurface(this.buttonSurface, barRect, SLIDERS[2].left, SLIDERS[2].top);
      }
      barWidth = this.sliderValues[3];
      if (barWidth > 0) {
        barRect.right = (barRect.left + barWidth) | 0;
        if (barRect.right > 0x94) {
          barRect.right = 0x94;
        }
        backBuffer.drawSurface(this.buttonSurface, barRect, SLIDERS[3].left, SLIDERS[3].top);
      }
      barWidth = this.sliderValues[4];
      if (barWidth > 0) {
        barRect.right = (barRect.left + barWidth) | 0;
        if (barRect.right > 0x94) {
          barRect.right = 0x94;
        }
        backBuffer.drawSurface(this.buttonSurface, barRect, SLIDERS[4].left, SLIDERS[4].top);
      }
      const textBuf = new Int8Array(0x54);                 // written by sprintf
      let res = formatNumberWithSpaces(netIncome);
      sprintf(textBuf, 0x476d90, res);
      drawShadowedText(backBuffer, textBuf, 0x258, 0x1a9, 0x69, 3, 2);
      if (tmp >= 0x1312d00) {
        // truncating signed division
        res = formatNumberWithSpaces((tmp / 0x3e8) | 0);
        sprintf(textBuf, 0x476d93, res);
      } else {
        res = formatNumberWithSpaces(tmp);
        sprintf(textBuf, 0x476d90, res);
      }
      drawShadowedText(backBuffer, textBuf, 0x258, 0x18a, 0x69, 2, 2);
      let i = 1;                                            // slider index 1..4
      const favourOut = localRef(0);                         // float out-param of getFavourPoints
      const favourOut2 = localRef(0);                          // float out-param of getFavourPoints
      let excess = 0;
      let maxWidth;                                         // int32 bar width
      do {
        const slider = SLIDERS[i];
        const scale = FAVOUR_BAR_SCALES[i - 1];
        barRect.left = (slider.left + 1) | 0;
        barRect.top = (slider.bottom + -3) | 0;
        maxWidth = ((slider.right - slider.left) + -0x16) | 0;
        let r = localPlayer.getFavourPoints(favourOut, i);
        let st0 = mul(div(sqrt(fromDouble(r.get())), fromDouble(scale)), fromInt32(maxWidth));
        barWidth = crtFtol(st0);                            // truncate to int32
        if (barWidth > maxWidth) {
          r = localPlayer.getFavourPoints(favourOut2, i);
          st0 = sub(fromDouble(r.get()), mul(fromDouble(scale), fromDouble(scale)));
          excess = toDouble(st0);
          // compare 1 with the value: 1 > value?
          const sw = fcomSW(fromInt32(1), st0);
          if ((sw & 0x4100) === 0) {
            excess = toDouble(fromInt32(0));
          } else {
            excess = toDouble(sqrt(sqrt(fromDouble(excess))));
          }
          const cap = (maxWidth + 0x14) | 0;
          barWidth = (crtFtol(fromDouble(excess)) + maxWidth) | 0;
          // the original also stores a value here that is never read
          if (cap < barWidth) {
            barWidth = cap;
          }
        }
        barRect.right = (barRect.left + barWidth) | 0;
        barRect.bottom = (slider.bottom - 1) | 0;
        fillRect(backBuffer, barRect.left, barRect.top, barRect.right, barRect.bottom, 0x00ff00);
        i = (i + 1) | 0;
      } while (ult(i, 5));
      return 0;
    }

    // Original: sub_40a660 at 0x40a660
    // Draws the local player's recruit menu and the Blood.bmp meter (recruit progress × 210), the pending recruit
    // sprite, the 12 small buttons and their tooltip; with a non-empty selection also the selection frame, the 6
    // large buttons and their tooltip.
    /** Draws player report, blood meter, small buttons, and with a selection the frame and large buttons. */
    drawCommandPanel() {
      const backBuffer = G.data_477994.getBackBuffer();
      let shiftHeld = 0;
      let tmp = this.world.getLocalPlayer();
      let res = GetKeyState(0x10);
      res = int16(res) >>> 16;
      if (uint16(res) !== 0) {
        shiftHeld = 1;
      }
      this.sprites.setClipRect(HUD.recruitPanel.left, HUD.recruitPanel.top, HUD.recruitPanel.right, HUD.recruitPanel.bottom);
      if (tmp !== 0) {
        tmp.fillRecruitMenu(this.sprites, shiftHeld);
        const progressOut = localRef(0);                        // float out-param of getRecruitProgress
        const r = tmp.getRecruitProgress(progressOut);
        const st0 = fromDouble(r.get());
        const progress = toFloat32(st0);
        // skipped when progress < 0
        const sw = fcomSW(st0, fromInt32(0));
        if ((sw & 0x100) === 0) {
          const srcRect = zeroInit({}, 'W32_RECT');        // Win32 RECT {left, top, right, bottom}
          srcRect.left = Math.imul(this.bloodAnimFrame, 0x3c);
          srcRect.right = (srcRect.left + 0x3c) | 0;
          tmp = crtFtol(mul(fromDouble(progress), fromDouble(BLOOD_METER_SCALE)));
          if (tmp > 0xc8) {
            tmp = (tmp - 0xc8) | 0;
            srcRect.top = tmp;
            srcRect.bottom = (tmp + 0xc8) | 0;
            tmp = 0;
          } else {
            srcRect.top = 0;
            srcRect.bottom = tmp;
            tmp = (0xc8 - tmp) | 0;
          }
          backBuffer.drawSurface(this.bloodSurface, srcRect, (HUD.recruitPanel.left + 2) | 0, (HUD.recruitPanel.top + tmp) | 0);
          if (this.recruitIconSprite > -1 && this.recruitButtonSlot > -1) {
            this.isRecruitInProgress = 1;
            const iconPos = SMALL_BUTTONS[this.recruitButtonSlot];
            this.sprites.drawSprite(this.recruitIconSprite, (iconPos.x + 0xf) | 0,
              (iconPos.y + 0x1e) | 0, -1);
          }
        } else {
          if (this.isRecruitInProgress !== 0) {
            this.isRecruitInProgress = 0;
            this.recruitButtonSlot = -1;
          }
          res = this.recruitIconSprite;
          if (res > -1 && this.recruitButtonSlot > -1) {
            const slotPos = SMALL_BUTTONS[this.recruitButtonSlot];
            this.sprites.drawSprite(res, (slotPos.x + 0xf) | 0, (slotPos.y + 0x1e) | 0, -1);
            if (this.isRecruitInProgress === 0) {
              if ((readTickCount() | 0) > ((this.recruitOrderTick + 0x2710) | 0)) {
                this.recruitButtonSlot = -1;
              }
            }
          } else {
            // the 12 small buttons (elements 6..17)
            let k = 0;
            do {
              this.hudButtons[6 + k].drawIcon(this.sprites);
              k = k + 1;
            } while (k < 12);
          }
          res = this.tooltipButtonIndex;
          if (res > 5 && res < 0x12) {
            res = this.hudButtons[res].hasCommand();
            if (res !== 0) {
              this.hudButtons[this.tooltipButtonIndex].drawTooltipText();
            } else {
              this.tooltipButtonIndex = -1;
            }
          }
        }
      }
      // release the 12 small buttons
      let k = 0;
      do {
        res = this.hudButtons[6 + k].setPressed(0);
        k = k + 1;
      } while (k < 12);
      // selection count
      res = this.selectionList.items.getCount();
      if (uint16(res) === 0) {
        return res;
      }
      this.sprites.setClipRect(HUD.selectionPanel.left, (HUD.selectionPanel.bottom + -0x35) | 0, HUD.selectionPanel.right, HUD.selectionPanel.bottom);
      // the 6 large buttons
      k = 0;
      do {
        this.hudButtons[k].drawIcon(this.sprites);
        k = k + 1;
      } while (k < 6);
      res = this.tooltipButtonIndex;
      if (res > -1 && res < 6) {
        res = this.hudButtons[res].hasCommand();
        if (res !== 0) {
          res = this.hudButtons[this.tooltipButtonIndex].drawTooltipText();
        } else {
          this.tooltipButtonIndex = -1;
        }
      }
      if (this.armedButtonIndex === -1) {
        // release the 6 large buttons
        k = 0;
        do {
          res = this.hudButtons[k].setPressed(0);
          k = k + 1;
        } while (k < 6);
      }
      return res;
    }

    // Original: sub_40a997 at 0x40a997
    // Draws the info panel of the first selected object: with more than one selected object only a sprite and the
    // object's group panel; otherwise portrait, name and status lines, a health bar and, for the local player's own
    // objects, the per-kind detail lines and the GameButt.bmp gauge.
    // The original's goto-heavy flow (shared tails and six jump tables) is mirrored as a state machine whose states
    // are the original block addresses; jump-table targets come from the INFO_* tables.
    /** Draws the info panel (portrait, name, status, health, details) of the first selected object. */
    drawSelectionInfo() {
      const backBuf = G.data_477994.getBackBuffer();
      let ebx: any = 0;
      const localPlayer = this.world.getLocalPlayer();
      // selection count
      let eax: any = this.selectionList.items.getCount();
      if (uint16(eax) === 0) {
        return eax;
      }
      eax = GetKeyState(0x10);
      eax = int16(eax) >>> 16;
      if (uint16(eax) !== 0) {
        ebx = 1;
      }
      const obj = this.selectionList.seek(4, 0);
      this.sprites.setClipRect(HUD.selectionPanel.left, HUD.selectionPanel.top, HUD.selectionPanel.right, HUD.selectionPanel.bottom);
      eax = this.selectionList.items.getCount();
      if (int16(eax) > 1) {
        this.sprites.drawSprite(0xdba, 0x113, 0x1e8, -1);
        return obj.drawGroupPanel(this.sprites, ebx);
      }
      obj.drawInfoPanel(this.sprites, ebx);
      const textBuf = new Int8Array(0x54);                 // written below before any read
      eax = obj.getTypeName();
      sprintf(textBuf, 0x476d90, eax);
      ebx = obj.getRelation();
      const boxRect = zeroInit({}, 'W32_RECT');            // Win32 RECT {left, top, right, bottom}
      const shareOut1 = localRef(0);                         // float out-params of getMarketShare
      const shareOut2 = localRef(0);
      const shareOut3 = localRef(0);
      const shareOut4 = localRef(0);
      const shareOut = localRef(0);
      const progressOut = localRef(0);                          // float out-param of the current command's getProgress
      let barColor = 0;
      let progress = 0;
      let ecx: any = 0;
      let fmt = 0;
      let r: any = 0;
      let d: any = 0;
      let pc = ugt(ebx, 4) ? 0x40aa98 : INFO_NAME_BY_RELATION[ebx];
      for (;;) {
        switch (pc) {
          case 0x40aa98:
            drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, 2, 3);
            pc = 0x40aabf;
            continue;
          case 0x40b07f:
            drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, 2, 0);
            pc = 0x40aabf;
            continue;
          case 0x40b0ab:
            drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, 2, 1);
            pc = 0x40aabf;
            continue;
          case 0x40b0d7:
            drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, 2, 2);
            pc = 0x40aabf;
            continue;
          case 0x40aabf:
            eax = obj.isMobileObject();
            if (eax !== 0) {
              pc = 0x40b103;
              continue;
            }
            eax = obj.getKind();
            if (eax === 0) {
              pc = 0x40b5fd;
              continue;
            }
            eax = obj.getKind();
            if (eax !== 9) {
              pc = 0x40ad3e;
              continue;
            }
            eax = obj.getOwner();
            ecx = this.world.getLocalPlayer();
            if (eax !== ecx) {
              pc = 0x40acc8;
              continue;
            }
            eax = G.data_4a0cc0.getString(5, 0x19);
            drawShadowedText(backBuf, eax, 0x140, 0x1a3, 0xa5, 3, 0);
            r = localPlayer.getMarketShare(shareOut1, 1);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(PERCENT_SCALE)));
            fmt = G.data_4a0cc0.getString(5, 0x1b);
            // sprintf(buf, fmt, double)
            sprintf(textBuf, fmt, d);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1b2, 0xa5, 1, 0);
            r = localPlayer.getMarketShare(shareOut2, 2);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(PERCENT_SCALE)));
            fmt = G.data_4a0cc0.getString(5, 0x1c);
            sprintf(textBuf, fmt, d);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1c1, 0xa5, 1, 0);
            r = localPlayer.getMarketShare(shareOut3, 3);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(PERCENT_SCALE)));
            fmt = G.data_4a0cc0.getString(5, 0x1d);
            sprintf(textBuf, fmt, d);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1d0, 0xa5, 1, 0);
            r = localPlayer.getMarketShare(shareOut4, 4);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(PERCENT_SCALE)));
            fmt = G.data_4a0cc0.getString(5, 0x1e);
            sprintf(textBuf, fmt, d);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1df, 0xa5, 1, 0);
            pc = 0x40ad3e;
            continue;
          case 0x40acc8:
            eax = obj.getRelation();
            if (eax === 1) {
              eax = G.data_4a0cc0.getString(5, 0x1f);
              drawShadowedText(backBuf, eax, 0x140, 0x1a3, 0xa5, 3, 1);
            } else if (eax === 2) {
              eax = G.data_4a0cc0.getString(5, 0x20);
              drawShadowedText(backBuf, eax, 0x140, 0x1a3, 0xa5, 3, 2);
            }
            pc = 0x40ad3e;
            continue;
          case 0x40ad3e:
            eax = obj.getMaxHitPoints();
            if (eax === 0) {
              ebx = 0x64;
            } else {
              eax = Math.imul(obj.getHitPoints(), 0x64);
              ecx = obj.getMaxHitPoints();
              ebx = udiv32(eax, ecx, 0x40ad70);
            }
            // health bar: green above 50 %, yellow above 25 %, else red, on a black box
            if (ugt(ebx, 0x32)) {
              barColor = 0x00ff00;
            } else if (ugt(ebx, 0x19)) {
              barColor = 0x00ffff;
            } else {
              barColor = 0x0000ff;
            }
            boxRect.left = 0xe9;
            boxRect.top = 0x1ed;
            boxRect.right = 0x13e;
            boxRect.bottom = 0x1f6;
            fillRect(backBuf, boxRect.left, boxRect.top, boxRect.right, boxRect.bottom, 0x000000);
            boxRect.left = 0xeb;
            boxRect.top = 0x1ef;
            boxRect.bottom = 0x1f4;
            boxRect.right = (Math.floor((Math.imul(ebx, 0x51) >>> 0) / 0x64) + boxRect.left) | 0;
            fillRect(backBuf, boxRect.left, boxRect.top, boxRect.right, boxRect.bottom, barColor);
            eax = obj.getOwner();
            ecx = this.world.getLocalPlayer();
            if (eax === ecx) {
              pc = 0x40b37b;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 5) {
              pc = 0x40af11;
              continue;
            }
            ebx = obj.getOwner();
            if (ebx === 0) {
              pc = 0x40af11;
              continue;
            }
            eax = ebx.getName();
            fmt = G.data_4a0cc0.getString(5, 0x27);
            sprintf(textBuf, fmt, eax);
            ecx = this.world.getLocalPlayer();
            eax = ecx.getRelation(ebx);
            if (eax === 2) {
              drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, 1, 2);
            } else {
              drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, 1, 1);
            }
            pc = 0x40af11;
            continue;
          case 0x40af11: {
            eax = obj.getKind();
            if (eax !== 0) {
              return eax;
            }
            eax = obj.getOwner();
            ecx = this.world.getLocalPlayer();
            if (eax !== ecx) {
              return eax;
            }
            eax = obj.getCurrentCommand();
            if (eax === 0) {
              return eax;
            }
            ebx = obj.getCurrentCommand();
            eax = ebx.getFactoryId();
            if ((eax & 0xff) === 0x16) {
              return eax;
            }
            ebx = obj.getCurrentCommand();
            r = ebx.getProgress(progressOut);
            const st0 = fromDouble(r.get());
            progress = toFloat32(st0);
            const sw = fcomSW(fromDouble(NO_PROGRESS), st0);
            if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
              progress = toFloat32(fromDouble(DEFAULT_PROGRESS));
            }
            boxRect.left = 0;
            boxRect.top = 0;
            boxRect.right = 0x102;
            boxRect.bottom = 0x2b;
            backBuf.drawSurface(this.buttonSurface, boxRect, HUD.selectionPanel.left, (HUD.selectionPanel.bottom + -0x31) | 0);
            boxRect.left = 0;
            boxRect.top = 0x3f;
            boxRect.right = crtFtol(mul(fromDouble(progress), fromDouble(PROGRESS_BAR_WIDTH)));
            boxRect.bottom = 0x64;
            return backBuf.drawSurface(this.buttonSurface, boxRect, (HUD.selectionPanel.left + 3) | 0, (HUD.selectionPanel.bottom + -0x2e) | 0);
          }
          case 0x40b103:
            eax = obj.getKind();
            if (eax === 5) {
              ebx = obj.getUnitType();
              pc = ugt(ebx, 0xc) ? 0x40b2ad : INFO_BY_UNIT_TYPE[ebx];
              continue;
            }
            if (eax === 0xc) {
              pc = 0x40b2f9;
              continue;
            }
            pc = 0x40b319;
            continue;
          case 0x40b138:
            // sprintf with the string as format, no arguments
            fmt = G.data_4a0cc0.getString(5, 1);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b15b:
            fmt = G.data_4a0cc0.getString(5, 2);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b17e:
            fmt = G.data_4a0cc0.getString(5, 3);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b1a1:
            fmt = G.data_4a0cc0.getString(5, 4);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b1c4:
            fmt = G.data_4a0cc0.getString(5, 5);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b1e7:
            fmt = G.data_4a0cc0.getString(5, 6);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b20a:
            fmt = G.data_4a0cc0.getString(5, 7);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b22d:
            fmt = G.data_4a0cc0.getString(5, 8);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b24d:
            fmt = G.data_4a0cc0.getString(5, 9);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b26d:
            fmt = G.data_4a0cc0.getString(5, 0xa);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b28d:
            fmt = G.data_4a0cc0.getString(5, 0x57);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b2ad:
            fmt = G.data_4a0cc0.getString(5, 0xb);
            sprintf(textBuf, fmt);
            pc = 0x40b2cb;
            continue;
          case 0x40b2cb:
            eax = obj.isDisguised();
            if (eax !== 0) {
              eax = G.data_4a0cc0.getString(5, 0xc);
              strcat(textBuf, eax);
            }
            pc = 0x40b337;
            continue;
          case 0x40b2f9:
            fmt = G.data_4a0cc0.getString(5, 0xd);
            sprintf(textBuf, fmt);
            pc = 0x40b337;
            continue;
          case 0x40b319:
            fmt = G.data_4a0cc0.getString(5, 0xe);
            sprintf(textBuf, fmt);
            pc = 0x40b337;
            continue;
          case 0x40b337:
            ebx = obj.getRelation();
            pc = ugt(ebx, 4) ? 0x40b34f : INFO_STATUS_BY_RELATION[ebx];
            continue;
          case 0x40b34f:
            drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, 3, 3);
            pc = 0x40ad3e;
            continue;
          case 0x40b37b:
            eax = obj.isMobileObject();
            if (eax !== 0) {
              pc = 0x40b6d8;
              continue;
            }
            eax = obj.getKind();
            if (eax !== 9) {
              eax = obj.computeIncome();
              eax = formatNumberWithSpaces(eax);
              fmt = G.data_4a0cc0.getString(5, 0x22);
              sprintf(textBuf, fmt, eax);
              drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, 1, 0);
            }
            pc = 0x40b3f1;
            continue;
          case 0x40b3f1:
            eax = obj.getKind();
            if (eax !== 0) {
              pc = 0x40b4f0;
              continue;
            }
            eax = obj.getAccumulatedIncome();
            eax = formatNumberWithSpaces(eax);
            fmt = G.data_4a0cc0.getString(5, 0x23);
            sprintf(textBuf, fmt, eax);
            eax = obj.getIllegalKind();
            if (eax !== 5) {
              drawShadowedText(backBuf, textBuf, 0x140, 0x1c7, 0xa5, 1, 0);
            }
            ebx = (obj.getIllegalKind() - 1) | 0;
            if (ugt(ebx, 3)) {
              pc = 0x40b4f0;
              continue;
            }
            pc = INFO_SHARE_BY_ILLEGAL_KIND[ebx];
            continue;
          case 0x40b482:
            eax = obj.getIllegalKind();
            r = localPlayer.getMarketShare(shareOut, eax);
            d = toDouble(mul(fromDouble(r.get()), fromDouble(PERCENT_SCALE)));
            fmt = G.data_4a0cc0.getString(5, 0x24);
            sprintf(textBuf, fmt, d);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1d6, 0xa5, 1, 0);
            pc = 0x40b4f0;
            continue;
          case 0x40b4f0:
            eax = obj.getKind();
            if (eax === 5) {
              eax = obj.getUnitType();
              if (eax === 7) {
                eax = obj.getCarriedMoney();
                eax = formatNumberWithSpaces(eax);
                fmt = G.data_4a0cc0.getString(5, 0x25);
                sprintf(textBuf, fmt, eax);
                drawShadowedText(backBuf, textBuf, 0x140, 0x1c7, 0xa5, 1, 0);
              }
            }
            pc = 0x40b567;
            continue;
          case 0x40b567:
            eax = obj.getKind();
            if (eax !== 5) {
              pc = 0x40af11;
              continue;
            }
            eax = obj.getUnitType();
            if (eax !== 0xb) {
              pc = 0x40af11;
              continue;
            }
            eax = obj.getCarriedMoney();
            if (eax <= 0) {
              pc = 0x40af11;
              continue;
            }
            eax = obj.getCarriedMoney();
            eax = formatNumberWithSpaces(eax);
            fmt = G.data_4a0cc0.getString(5, 0x26);
            sprintf(textBuf, fmt, eax);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1c7, 0xa5, 1, 0);
            pc = 0x40af11;
            continue;
          case 0x40b5fd:
            eax = obj.getRelation();
            if (eax === 0) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 4) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 1) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getRelation();
            if (eax === 3) {
              pc = 0x40b748;
              continue;
            }
            eax = obj.getTypeName();
            sprintf(textBuf, 0x476d90, eax);
            pc = 0x40b664;
            continue;
          case 0x40b664:
            ebx = obj.getRelation();
            pc = ugt(ebx, 5) ? 0x40b34f : INFO_BUILDING_STATUS_BY_RELATION[ebx];
            continue;
          case 0x40b680:
            drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, 3, 1);
            pc = 0x40ad3e;
            continue;
          case 0x40b6ac:
            drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, 3, 2);
            pc = 0x40ad3e;
            continue;
          case 0x40b6d8:
            eax = obj.getSalary();
            if (eax === 0) {
              pc = 0x40b3f1;
              continue;
            }
            eax = obj.getSalary();
            eax = formatNumberWithSpaces(eax);
            fmt = G.data_4a0cc0.getString(5, 0x21);
            sprintf(textBuf, fmt, eax);
            drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, 1, 0);
            pc = 0x40b3f1;
            continue;
          case 0x40b748:
            ebx = obj.getIllegalKind();
            pc = ugt(ebx, 5) ? 0x40b8c5 : INFO_DETAIL_BY_ILLEGAL_KIND[ebx];
            continue;
          case 0x40b764:
            ebx = obj.getParentBlock();
            eax = ebx.getDistrictClass();
            if (eax === 0) {
              eax = G.data_4a0cc0.getString(5, 0xf);
              strcpy(textBuf, eax);
            } else if (eax === 1) {
              eax = G.data_4a0cc0.getString(5, 0x10);
              strcpy(textBuf, eax);
            } else if (eax === 2) {
              eax = G.data_4a0cc0.getString(5, 0x11);
              strcpy(textBuf, eax);
            } else {
              eax = G.data_4a0cc0.getString(5, 0x12);
              strcpy(textBuf, eax);
            }
            pc = 0x40b664;
            continue;
          case 0x40b816:
            eax = G.data_4a0cc0.getString(5, 0x13);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b839:
            eax = G.data_4a0cc0.getString(5, 0x14);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b85c:
            eax = G.data_4a0cc0.getString(5, 0x15);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b87f:
            eax = G.data_4a0cc0.getString(5, 0x16);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b8a2:
            eax = G.data_4a0cc0.getString(5, 0x17);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b8c5:
            eax = G.data_4a0cc0.getString(5, 0x18);
            strcpy(textBuf, eax);
            pc = 0x40b664;
            continue;
          case 0x40b8e8:
            drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, 3, 0);
            pc = 0x40ad3e;
            continue;
          default:
            // Every state above is a block address of the original; jump-table entries were checked against the image.
            throw new Error('sub_40a997: no block at 0x' + (pc >>> 0).toString(16));
        }
      }
    }

    // Original: sub_40b914 at 0x40b914
    // Returns 0.
    // Draws the visible map blocks (world objects, diagonal walk), the selection-list objects, the
    // 0xad3 marker animation, the group number above selected units and the rubber-band rectangle.
    /** Draws visible map blocks, selected objects, marker animation, group numbers and rubber band. */
    drawMapView() {
      const backBuf = G.data_477994.getBackBuffer();
      let edx = this.mapViewTop;
      const clipTop = edx;
      const clipBottom = (edx + this.mapViewHeight) | 0;
      edx = this.mapViewLeft;
      const clipLeft = edx;
      const clipRight = (edx + this.mapViewWidth) | 0;
      this.sprites.setClipRect(clipLeft, clipTop, clipRight, clipBottom);
      let stepX = 0;
      edx = this.scrollY;
      const viewTopY = edx;
      edx = (edx + this.mapViewHeight) | 0;
      let eax = (TILE.halfHeight - irem32(edx, TILE.halfHeight, 0x40b996)) | 0;
      edx = (edx + eax) | 0;
      edx = (edx + TILE.overhang) | 0;
      const endY = edx;
      let esi = this.scrollX;
      const viewLeftX = esi;
      esi = (esi + this.mapViewWidth) | 0;
      eax = TILE.width;
      eax = (eax - (eax >> 31)) >> 1;
      const halfTileW = eax;
      eax = (halfTileW - irem32(esi, halfTileW, 0x40b9d1)) | 0;
      esi = (esi + eax) | 0;
      edx = viewLeftX;
      eax = irem32(edx, TILE.stepX, 0x40b9df);
      edx = (edx - eax) | 0;
      edx = (edx - TILE.stepX) | 0;
      const endX = edx;
      let edi = viewTopY;
      edi = (edi - irem32(edi, TILE.halfHeight, 0x40b9fc)) | 0;
      edi = (edi - TILE.height) | 0;
      const posY = localRef(edi);
      const posX = localRef(0);   // always written by cellToScreen before it is read
      // packed map cell (x | y<<16); both halves are written by screenToCell before any read.
      const rowCell = localRef(0);
      this.screenToCell(esi, edi, rowCell);
      if (posY.get() <= endY) {
        do {
          let cell = rowCell.get();
          if (stepX === 0) {
            rowCell.set(setLo16(rowCell.get(), uint16(rowCell.get()) + 1));
          } else {
            rowCell.set(setHi16(rowCell.get(), highUint16(rowCell.get()) + 1));
          }
          // the dword only ever holds 0/1, so the low-byte xor is the dword xor
          stepX = setByteN(stepX, 0, byteN(stepX, 0) ^ 1);
          this.cellToScreen(cell, posX, posY);
          let drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
          edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
          if (posX.get() >= endX) {
            do {
              eax = this.world.isCellInMapBounds(cell);
              if (eax !== 0) {
                eax = this.world.getCellObjectId(cell);
                const world = this.world;
                const obj = world.getObjectById(eax);
                obj.draw(this.sprites, edi, drawY, cell, this.isAnimFrameDue);
              }
              const tileStepX = TILE.stepX;
              posX.set((posX.get() - tileStepX) | 0);
              edi = (edi - tileStepX) | 0;
              cell = setLo16(cell, uint16(cell) - 1);
              cell = setHi16(cell, highUint16(cell) + 1);
            } while (posX.get() >= endX);
          }
          posY.set((posY.get() + TILE.halfHeight) | 0);
        } while (posY.get() <= endY);
      }
      // seek: 4 = first
      const selList = this.selectionList;
      let obj = selList.seek(4, 0);
      if (obj !== 0) {
        do {
          eax = obj.getPosition();
          this.cellToScreen(eax, posX, posY);
          const drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
          edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
          posX.set(0);
          posY.set(0);
          if (obj.isMobileObject() !== 0) {
            obj.getDrawOffset(posX, posY, 1);
            posY.set((posY.get() - 1) | 0);
          } else {
            posY.set((posY.get() + 2) | 0);
          }
          obj.drawSelectionMarker(this.sprites, (edi + posX.get()) | 0, (drawY + posY.get()) | 0,
            this.isAnimFrameDue);
          // seek: 5 = next
          obj = selList.seek(5, 0);
        } while (obj !== 0);
      }
      const marked = this.markedObject;
      if (marked !== 0) {
        eax = marked.getPosition();
        this.cellToScreen(eax, posX, posY);
        const drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
        edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
        posX.set(0);
        posY.set(0);
        const a28 = this.markedObject;
        if (a28.isMobileObject() !== 0) {
          const a28b = this.markedObject;
          a28b.getDrawOffset(posX, posY, 1);
          posY.set((posY.get() + -2) | 0);
        } else {
          posY.set((posY.get() + 1) | 0);
        }
        this.sprites.drawSprite(0xad3, (edi + posX.get()) | 0, (drawY + posY.get()) | 0, this.markerAnimFrame);
        this.markerAnimFrame = (this.markerAnimFrame + 1) | 0;
        eax = this.sprites.getTileFrameCount(0xad3);
        if (!(eax > this.markerAnimFrame)) {
          this.markerAnimFrame = 0;
          this.markedObject = 0;
        }
      }
      // char buffer for "%ld"
      const numBuf = new Int8Array(0xc);
      const groupNum = this.selectedGroupNumber;
      if (!(groupNum < 0)) {
        sprintf(numBuf, 0x476e4c, groupNum);
        const groupList = this.selectionList;
        obj = groupList.seek(4, 0);
        if (obj !== 0) {
          do {
            eax = obj.getPosition();
            this.cellToScreen(eax, posX, posY);
            const drawY = (((posY.get() - this.scrollY) | 0) + this.mapViewTop) | 0;
            edi = (((posX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0;
            posX.set(0);
            posY.set(0);
            if (obj.isMobileObject() !== 0) {
              obj.getDrawOffset(posX, posY, 1);
              posY.set((posY.get() + -8) | 0);
            }
            const labelX = (edi + posX.get()) | 0;
            if (((labelX + -0xf) | 0) > this.mapViewLeft &&
                ((labelX + 0xf) | 0) < ((this.mapViewLeft + this.mapViewWidth) | 0)) {
              const labelY = (drawY + posY.get()) | 0;
              const viewTop = this.mapViewTop;
              if (((labelY + -0x1e) | 0) > viewTop && labelY < ((viewTop + this.mapViewHeight) | 0)) {
                drawShadowedText(backBuf, numBuf, labelX, (((drawY + posY.get()) | 0) + -0x14) | 0, 0x19, 3, 0x64);
              }
            }
            obj = groupList.seek(5, 0);
          } while (obj !== 0);
        }
      }
      if (this.rubberBandState === 2) {
        let left, top, right, bottom;
        if (this.rubberBandStartX > this.rubberBandEndX) {
          right = this.rubberBandStartX;
          left = this.rubberBandEndX;
        } else {
          left = this.rubberBandStartX;
          right = this.rubberBandEndX;
        }
        if (this.rubberBandStartY > this.rubberBandEndY) {
          bottom = this.rubberBandStartY;
          top = this.rubberBandEndY;
        } else {
          top = this.rubberBandStartY;
          bottom = this.rubberBandEndY;
        }
        // white frame with a black frame just inside it
        frameRect(backBuf, left, top, right, bottom, 0xffffff);
        frameRect(backBuf, (left + 1) | 0, (top + 1) | 0, (right - 1) | 0, (bottom - 1) | 0, 0x000000);
      }
      return 0;
    }

    // Original: sub_40c103 at 0x40c103
    // Returns the last drawSurface result.
    // Blits the menu button strip (GameButt.bmp) and, if a menu button is hovered (hoveredMenuButton >= 0),
    // its highlight cell from Menu.bmp.
    /** Blits the menu button strip and the highlight of the hovered menu button. */
    drawMenuStrip() {
      const backBuf = G.data_477994.getBackBuffer();
      const srcRect = zeroInit({}, 'W32_RECT');
      if (this.hoveredMenuButton < 0) {
        srcRect.left = 0x9e;
        srcRect.top = 0x2b;
        srcRect.right = 0xd0;
        srcRect.bottom = 0x38;
        return backBuf.drawSurface(this.buttonSurface, srcRect, HUD.menuButton.left, HUD.menuButton.top);
      }
      srcRect.left = 0xd0;
      srcRect.top = 0x2b;
      srcRect.right = 0x102;
      srcRect.bottom = 0x38;
      backBuf.drawSurface(this.buttonSurface, srcRect, HUD.menuButton.left, HUD.menuButton.top);
      const buttonIdx = this.hoveredMenuButton;
      if (!ugt(buttonIdx, 7)) {
        switch (buttonIdx) {
          case 0:
            srcRect.left = 0;
            srcRect.top = 0;
            srcRect.right = 0x5c;
            srcRect.bottom = 0x6c;
            break;
          case 1:
            srcRect.left = 0x5c;
            srcRect.top = 0;
            srcRect.right = 0xb8;
            srcRect.bottom = 0x6c;
            break;
          case 2:
            srcRect.left = 0xb8;
            srcRect.top = 0;
            srcRect.right = 0x114;
            srcRect.bottom = 0x6c;
            break;
          case 3:
            srcRect.left = 0x114;
            srcRect.top = 0;
            srcRect.right = 0x170;
            srcRect.bottom = 0x6c;
            break;
          case 4:
            srcRect.left = 0;
            srcRect.top = 0x6c;
            srcRect.right = 0x5c;
            srcRect.bottom = 0xd8;
            break;
          case 5:
            srcRect.left = 0x5c;
            srcRect.top = 0x6c;
            srcRect.right = 0xb8;
            srcRect.bottom = 0xd8;
            break;
          case 6:
            srcRect.left = 0xb8;
            srcRect.top = 0x6c;
            srcRect.right = 0x114;
            srcRect.bottom = 0xd8;
            break;
          case 7:
            srcRect.left = 0x114;
            srcRect.top = 0x6c;
            srcRect.right = 0x170;
            srcRect.bottom = 0xd8;
            break;
        }
      }
      return backBuf.drawSurface(this.menuSurface, srcRect, HUD.menuButton.left, HUD.menuButton.bottom);
    }

    // Original: sub_40c2c2 at 0x40c2c2
    // Returns 0, or the result of the text-entry widget's first virtual method.
    // Draws the message log, the HUD tooltip values under the cursor (y >= 0x17c) or the hover text of the
    // map object under the cursor, the text-entry prompt, then blits one icon per message.
    /** Draws the message log, HUD/map hover texts, the text-entry prompt and message icons. */
    drawMessagesAndTooltips() {
      const backBuf = G.data_477994.getBackBuffer();
      let edi: any = HUD.menuButton.bottom;
      const msgCursor = localRef(0);
      const textBuf = new Int8Array(0x54);
      let eax: any = 0;
      const msgLog = this.messageLog;
      let msgText = this.messageLog.iterateMessages(msgCursor, 1);
      if (msgText !== 0) {
        do {
          const ebx = (msgCursor.get() - 2) | 0;
          if (ugt(ebx, 3)) {
            drawShadowedText(backBuf, msgText, 0x19, edi, 0x2bc, 3, 2);
          } else {
            switch (ebx) {
              case 2:
                drawShadowedText(backBuf, msgText, 0x19, edi, 0x2bc, 3, 0);
                break;
              case 0: case 1: case 3:
                if (this.world.isCommandRelayEnabled() !== 0) {
                  drawShadowedText(backBuf, msgText, 0x19, edi, 0x2bc, 3, 1);
                }
                break;
            }
          }
          edi = (edi + 0x10) | 0;
          msgText = msgLog.iterateMessages(msgCursor, 0);
        } while (msgText !== 0);
      }
      const cursor = zeroInit({}, 'W32_POINT');
      GetCursorPos(cursor);
      const labelX = localRef(0);   // written by cellToScreen before it is read
      const labelY = localRef(0);   // written by cellToScreen before it is read
      L_c7e5: {
        if (cursor.y < 0x17c) {
          edi = this.findObjectAtScreen(cursor.x, cursor.y, 0);
          if (edi === 0) break L_c7e5;
          // Tail selector: -1 = no hover label; otherwise the last argument of the shared drawShadowedText
          // call at the end.
          let tail = -1;
          L_tail: {
            if (edi.getKind() === 0 || edi.getKind() === 9) {
              eax = edi.getPosition();
              this.cellToScreen(eax, labelX, labelY);
              labelX.set((((labelX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
              labelY.set((((labelY.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
              // UNVERIFIED: the original can overflow the 0x54-byte textBuf here.
              sprintf(textBuf, 0x476d90, edi.getTypeName());
              if (this.mapViewLeft >= labelX.get()) break L_tail;
              if (((this.mapViewLeft + this.mapViewWidth) | 0) <= labelX.get()) break L_tail;
              if (this.mapViewTop >= labelY.get()) break L_tail;
              if (((this.mapViewTop + this.mapViewHeight) | 0) <= labelY.get()) break L_tail;
              const ebx = edi.getRelation();
              if (ugt(ebx, 4)) break L_tail;
              switch (ebx) {
                case 0: case 4:
                  tail = 0x64;
                  break;
                case 1: {
                  tail = 0x65;
                  const lst = this.selectionList;
                  const b = lst.seek(4, 0);
                  if (b === 0) break;
                  if (b.isMobileObject() === 0) break;
                  if (this.armedButtonIndex <= -1) break;
                  // UNVERIFIED: an index >= 18 addresses memory past the 18 hudButtons elements in the original.
                  if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                  const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                  if (ugt(t, 6)) break;
                  switch (t) {
                    case 0: case 5:
                      if (edi.getKind() === 9) {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x28), name);
                      } else {
                        // same with string (5, 0x29)
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x29), name);
                      }
                      break;
                    case 1: case 6: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2a), name);
                      break;
                    }
                    case 2: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2b), name);
                      break;
                    }
                    case 3:
                      break;
                    case 4: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2c), name);
                      break;
                    }
                  }
                  break;
                }
                case 2: {
                  tail = 0x66;
                  const lst = this.selectionList;
                  const b = lst.seek(4, 0);
                  if (b === 0) break;
                  if (b.isMobileObject() === 0) break;
                  if (this.armedButtonIndex <= -1) break;
                  // UNVERIFIED: an index >= 18 addresses memory past the 18 hudButtons elements in the original.
                  if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                  const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                  if (ugt(t, 6)) break;
                  switch (t) {
                    case 0: case 5:
                      if (edi.getKind() === 9) {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2d), name);
                      } else {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2e), name);
                      }
                      break;
                    case 1: case 6: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x2f), name);
                      break;
                    }
                    case 2: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x30), name);
                      break;
                    }
                    case 3:
                      break;
                    case 4: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x31), name);
                      break;
                    }
                  }
                  break;
                }
                case 3: {
                  tail = 0x67;
                  const lst = this.selectionList;
                  const b = lst.seek(4, 0);
                  if (b === 0) break;
                  if (b.isMobileObject() === 0) break;
                  if (this.armedButtonIndex <= -1) break;
                  // UNVERIFIED: an index >= 18 addresses memory past the 18 hudButtons elements in the original.
                  if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                  const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                  if (ugt(t, 6)) break;
                  switch (t) {
                    case 0: case 5:
                      if (edi.getKind() === 9) {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x32), name);
                      } else {
                        const name = edi.getTypeName();
                        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x33), name);
                      }
                      break;
                    case 1: case 3:
                      break;
                    case 2: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x35), name);
                      break;
                    }
                    case 4: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x36), name);
                      break;
                    }
                    case 6: {
                      const name = edi.getTypeName();
                      sprintf(textBuf, G.data_4a0cc0.getString(5, 0x34), name);
                      break;
                    }
                  }
                  break;
                }
              }
            } else {
              if (edi.getKind() === 0xb) {
                eax = edi.getPosition();
                this.cellToScreen(eax, labelX, labelY);
                labelX.set((((labelX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
                labelY.set((((labelY.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
                // UNVERIFIED: the original can overflow the 0x54-byte textBuf here.
                sprintf(textBuf, 0x476d90, edi.getTypeName());
                if (this.mapViewLeft >= labelX.get()) break L_tail;
                if (((this.mapViewLeft + this.mapViewWidth) | 0) <= labelX.get()) break L_tail;
                if (this.mapViewTop >= labelY.get()) break L_tail;
                if (((this.mapViewTop + this.mapViewHeight) | 0) <= labelY.get()) break L_tail;
                tail = 0x67;
                break L_tail;
              }
              if (edi.isMobileObject() === 0) break L_tail;
              eax = edi.getPosition();
              this.cellToScreen(eax, labelX, labelY);
              labelX.set((((labelX.get() - this.scrollX) | 0) + this.mapViewLeft) | 0);
              labelY.set((((labelY.get() - this.scrollY) | 0) + this.mapViewTop) | 0);
              // UNVERIFIED: the original can overflow the 0x54-byte textBuf here.
              sprintf(textBuf, 0x476d90, edi.getTypeName());
              if (this.mapViewLeft >= labelX.get()) break L_tail;
              if (((this.mapViewLeft + this.mapViewWidth) | 0) <= labelX.get()) break L_tail;
              if (this.mapViewTop >= labelY.get()) break L_tail;
              if (((this.mapViewTop + this.mapViewHeight) | 0) <= labelY.get()) break L_tail;
              const ebx = edi.getRelation();
              if (ugt(ebx, 4)) break L_tail;
              switch (ebx) {
                case 0: case 4:
                  tail = 0x64;
                  break;
                case 3:
                  tail = 0x67;
                  break;
                case 1: {
                  const lst = this.selectionList;
                  const b = lst.seek(4, 0);
                  if (b !== 0 && b.isMobileObject() !== 0 && this.armedButtonIndex > -1) {
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 hudButtons elements in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                    if (!ugt(t, 6)) {
                      switch (t) {
                        case 0: case 5: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x37), name);
                          break;
                        }
                        case 1: case 6: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x38), name);
                          break;
                        }
                        case 2: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x39), name);
                          break;
                        }
                        case 3:
                          break;
                        case 4: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3a), name);
                          break;
                        }
                      }
                    }
                  }
                  const owner = edi.getHostObject();
                  if (owner.isVisible() === 0) break L_tail;
                  tail = 0x65;
                  break;
                }
                case 2: {
                  const lst = this.selectionList;
                  const b = lst.seek(4, 0);
                  if (b !== 0 && b.isMobileObject() !== 0 && this.armedButtonIndex > -1) {
                    // UNVERIFIED: an index >= 18 addresses memory past the 18 hudButtons elements in the original.
                    if (this.armedButtonIndex >= 18) throw new Error('hudButtonAt: button index ' + this.armedButtonIndex + ' is past the 18 CHudButton elements');
                    const t = int16(this.hudButtons[this.armedButtonIndex].getCommandCode());
                    if (!ugt(t, 6)) {
                      switch (t) {
                        case 0: case 5: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3b), name);
                          break;
                        }
                        case 1: case 6: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3c), name);
                          break;
                        }
                        case 2: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3d), name);
                          break;
                        }
                        case 3:
                          break;
                        case 4: {
                          const name = edi.getTypeName();
                          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3e), name);
                          break;
                        }
                      }
                    }
                  }
                  const owner = edi.getHostObject();
                  if (owner.isVisible() === 0) break L_tail;
                  tail = 0x66;
                  break;
                }
              }
            }
          }
          if (tail !== -1) {
            drawShadowedText(backBuf, textBuf, labelX.get(), labelY.get(), 0x96, 3, tail);
          }
          break L_c7e5;
        }
        if (this.tooltipButtonIndex !== -1) break L_c7e5;
        edi = this.world.getLocalPlayer();
        let category = 5;
        // float out-params of getCategoryFactor / getFavourPoints
        const factorOut0 = localRef(0), factorOut1 = localRef(0), favourOut1 = localRef(0), factorOut2 = localRef(0);
        const favourOut2 = localRef(0), factorOut3 = localRef(0), favourOut3 = localRef(0), factorOut4 = localRef(0);
        const favourOut4 = localRef(0);
        do {
          // hover over slider category - 5 (its rectangle widened by 0x28 to the right)
          const slider = SLIDERS[category - 5];
          if (slider.left < cursor.x &&
              ((slider.right + 0x28) | 0) > cursor.x &&
              slider.top < cursor.y &&
              slider.bottom > cursor.y) {
            const ebx = (category - 5) | 0;
            if (!ugt(ebx, 4)) {
              // Per case: [world float out, player float out, string ids (first line, > 1.5, <= 1.5)]
              let sw;
              let st0;
              let lo, hi;
              let favour;
              switch (ebx) {
                case 0: {
                  const p = this.world.getCategoryFactor(factorOut0, 0);
                  const d = toDouble(fromDouble(p.get()));
                  sprintf(textBuf, G.data_4a0cc0.getString(5, 0x3f), d);
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x22b, 0xf8, 1, 2);
                  break;
                }
                case 1: {
                  const p = this.world.getCategoryFactor(factorOut1, 1);
                  const d = toDouble(fromDouble(p.get()));
                  sprintf(textBuf, G.data_4a0cc0.getString(5, 0x40), d);
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x22b, 0xf8, 1, 2);
                  const q = edi.getFavourPoints(favourOut1, 1);
                  [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                  st0 = crtFloor(lo, hi);
                  favour = toDouble(st0);
                  sw = fcomSW(st0, fromDouble(FAVOUR_TEXT_THRESHOLD));
                  if ((sw & 0x4100) === 0) {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x41), favour);
                  } else {
                    // same with string (5, 0x42)
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x42), favour);
                  }
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                  break;
                }
                case 2: {
                  const p = this.world.getCategoryFactor(factorOut2, 2);
                  const d = toDouble(fromDouble(p.get()));
                  sprintf(textBuf, G.data_4a0cc0.getString(5, 0x43), d);
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x22b, 0xf8, 1, 2);
                  const q = edi.getFavourPoints(favourOut2, 2);
                  [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                  st0 = crtFloor(lo, hi);
                  favour = toDouble(st0);
                  sw = fcomSW(st0, fromDouble(FAVOUR_TEXT_THRESHOLD));
                  if ((sw & 0x4100) === 0) {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x44), favour);
                  } else {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x45), favour);
                  }
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                  break;
                }
                case 3: {
                  const p = this.world.getCategoryFactor(factorOut3, 3);
                  const d = toDouble(fromDouble(p.get()));
                  sprintf(textBuf, G.data_4a0cc0.getString(5, 0x46), d);
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x22b, 0xf8, 1, 2);
                  const q = edi.getFavourPoints(favourOut3, 3);
                  [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                  st0 = crtFloor(lo, hi);
                  favour = toDouble(st0);
                  sw = fcomSW(st0, fromDouble(FAVOUR_TEXT_THRESHOLD));
                  if ((sw & 0x4100) === 0) {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x47), favour);
                  } else {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x48), favour);
                  }
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                  break;
                }
                case 4: {
                  const p = this.world.getCategoryFactor(factorOut4, 4);
                  const d = toDouble(fromDouble(p.get()));
                  sprintf(textBuf, G.data_4a0cc0.getString(5, 0x49), d);
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x22b, 0xf8, 1, 2);
                  const q = edi.getFavourPoints(favourOut4, 4);
                  [lo, hi] = qwordSlots(toDouble(fromDouble(q.get())));
                  st0 = crtFloor(lo, hi);
                  favour = toDouble(st0);
                  sw = fcomSW(st0, fromDouble(FAVOUR_TEXT_THRESHOLD));
                  if ((sw & 0x4100) === 0) {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4a), favour);
                  } else {
                    sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4b), favour);
                  }
                  drawShadowedText(backBuf, textBuf, 0xe8, 0x23d, 0xf8, 1, 2);
                  break;
                }
              }
            }
          }
          category = (category + 1) | 0;
        } while (ult(category, 0xa));
      }
      if (this.textEntryWidget !== 0) {
        sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4c));
        eax = this.textEntryMode;
        if (eax === 0) {
          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4d));
        } else if (eax === 9) {
          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4e));
        } else if (eax === 0xb) {
          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x4f));
        } else if (eax === 0xc) {
          sprintf(textBuf, G.data_4a0cc0.getString(5, 0x50));
        }
        drawShadowedText(backBuf, textBuf, 5, (HUD.minimap.top + -0x1e) | 0, 0x60, 3, 2);
      }
      edi = HUD.menuButton.bottom;
      const iconRect = zeroInit({}, 'W32_RECT');
      iconRect.left = 0;
      iconRect.top = 0x2b;
      iconRect.right = 0x10;
      iconRect.bottom = 0x3b;
      const iconLog = this.messageLog;
      if (this.messageLog.iterateMessages(msgCursor, 1) !== 0) {
        do {
          backBuf.drawSurface(this.buttonSurface, iconRect, 5, edi);
          edi = (edi + 0x10) | 0;
        } while (iconLog.iterateMessages(msgCursor, 0) !== 0);
      }
      eax = this.textEntryWidget;
      if (eax !== 0) {
        // textEntryWidget is either 0 or a CTextWidget, so this is CTextWidget.draw. UNVERIFIED: on its early
        // exits draw() returns nothing; the original returns a stale value (the CTextWidget vtable pointer) and here
        // undefined is returned instead. The only caller ignores the result.
        eax = eax.draw();
      }
      return eax;
    }

    // Original: sub_40dd60 at 0x40dd60
    // Returns the new value of data_476f50 (toggled each call; it makes flashing objects blink).
    // Renders the minimap terrain into the off-screen surface (minimapSurface) once, blits it, then draws the live
    // minimap layer (objects and the viewport frame) straight into the back buffer.
    // A map whose diamond (width + height pixels across) does not fit the 200 x 200 minimap is drawn at half scale,
    // or not at all when even the half-scale diamond does not fit.
    /** Renders the minimap terrain once into minimapSurface, blits it, then plots live objects and the viewport. */
    drawMinimap() {
      const backBuf = G.data_477994.getBackBuffer();
      this.sprites.setClipRect(HUD.minimap.left, HUD.minimap.top, HUD.minimap.right, HUD.minimap.bottom);
      const mapWidth = int16(this.world.getMapWidth());
      const mapHeight = int16(this.world.getMapHeight());
      const mapSpan = mapWidth + mapHeight;
      const halfMapSpan = Math.trunc(mapSpan / 2);
      if (this.isMinimapTerrainReady === 0) {
        const terrain = this.minimapSurface.readPixels(0, 0, 0xc8, 0xc8);
        if (mapSpan > terrain.width || mapSpan > terrain.height) {
          if (halfMapSpan <= terrain.width && halfMapSpan <= terrain.height) {
            this.renderMinimapTerrainHalfScale(terrain);
          }
        } else {
          this.renderMinimapTerrain(terrain);
        }
        terrain.commit();
        this.isMinimapTerrainReady = 1;
      }
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0xc8;
      srcRect.bottom = 0xc8;
      backBuf.drawSurface(this.minimapSurface, srcRect, HUD.minimap.left, HUD.minimap.top);
      // the minimap area of the back buffer
      const left = HUD.minimap.left;
      const top = HUD.minimap.top;
      const live = backBuf.readPixels(left, top, (HUD.minimap.right - left) | 0, (HUD.minimap.bottom - top) | 0);
      if (live.width < mapSpan || live.height < mapSpan) {
        if (halfMapSpan <= live.width && halfMapSpan <= live.height) {
          this.plotMinimapObjectsHalfScale(live);
        }
      } else {
        this.plotMinimapObjects(live);
      }
      live.commit();
      const value = (1 - G.data_476f50) | 0;
      G.data_476f50 = value;
      return value;
    }

    // Original: sub_40df43 at 0x40df43
    // Draws the map cells into the minimap pixels as a diamond at half scale: each pixel covers a pair of cells
    // (cellX, cellY) and (cellX + 1, cellY). Grey = kind 2, blue = kind 0xb, silver = everything else; a cell that
    // is not visible (fogged) gets every other pixel of its row in the fog colour G.data_4e4dc8.
    // Row `row` of the diamond is pixel row originY + row. The upper rows (row < mapHeight / 2) walk the diagonal
    // starting at cell (0, 2 * row); the lower rows start at cell (2 * row - (mapHeight - 1), mapWidth - 1).
    /** Draws map cells into the minimap pixels at half scale (two cells per pixel). */
    renderMinimapTerrainHalfScale(pixels: PixelRect) {
      const colors = Array.from(this.colorTable, rgbaFromRgb565);
      const fogColor = rgbaFromRgb565(G.data_4e4dc8);
      const mapWidth = int16(this.world.getMapWidth());
      const mapHeight = int16(this.world.getMapHeight());
      const mapSpan = Math.trunc((mapWidth + mapHeight) / 2);
      const originX = Math.trunc((pixels.width - mapSpan) / 2);
      const originY = Math.trunc((pixels.height - mapSpan) / 2);
      const halfSpan = Math.trunc(mapSpan / 2);
      const halfHeight = Math.trunc(mapHeight / 2);
      // Plots the pixel for the cell pair at (cellX, cellY); oddStep is the row-position parity the fog pattern uses.
      const plotCellPair = (x: number, y: number, cellX: number, cellY: number, oddStep: boolean) => {
        let obj;
        let kind;
        if (this.world.isCellInMapBounds(pack16(cellX, cellY)) !== 0) {
          obj = this.world.getObjectById(this.world.getCellObjectId(pack16(cellX, cellY)));
          kind = obj.getKind();
        } else {
          obj = 0;
          kind = 2;
        }
        const nextX = (cellX + 1) & 0xffff;
        if (this.world.isCellInMapBounds(pack16(nextX, cellY)) !== 0) {
          const nextObj = this.world.getObjectById(this.world.getCellObjectId(pack16(nextX, cellY)));
          if (!obj) {
            obj = nextObj;
          }
          if (nextObj.getKind() !== 2 && kind !== 0xb) {
            kind = nextObj.getKind();
            obj = nextObj;
          }
        }
        if (!obj) {
          return;
        }
        if (kind === 2) {
          pixels.set(x, y, obj.isVisible() !== 0 || oddStep ? colors[5] : fogColor);
        } else if (kind === 0xb) {
          pixels.set(x, y, colors[4]);
        } else {
          pixels.set(x, y, obj.isVisible() !== 0 || oddStep ? colors[1] : fogColor);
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
    // Draws the map cells into the minimap pixels as a diamond at full scale: one cell per two horizontal pixels.
    // Grey = kind 2, blue = kind 0xb, silver = everything else; the right pixel of a cell that is not visible (fogged)
    // is the fog colour G.data_4e4dc8 (kind 0xb cells are never fogged).
    // Row `row` of the diamond is pixel row originY + row. The upper rows (row < mapHeight) walk the diagonal
    // starting at cell (0, row); the lower rows start at cell (row - (mapHeight - 1), mapWidth - 1).
    /** Draws map cells into the minimap pixels at full scale (map fits the rect). */
    renderMinimapTerrain(pixels: PixelRect) {
      const colors = Array.from(this.colorTable, rgbaFromRgb565);
      const fogColor = rgbaFromRgb565(G.data_4e4dc8);
      const mapWidth = int16(this.world.getMapWidth());
      const mapHeight = int16(this.world.getMapHeight());
      const mapSpan = mapWidth + mapHeight;
      const originX = Math.trunc((pixels.width - mapSpan) / 2);
      const originY = Math.trunc((pixels.height - mapSpan) / 2);
      const halfSpan = Math.trunc(mapSpan / 2);
      const plotCell = (x: number, y: number, cellX: number, cellY: number) => {
        const cell = this.world.getObjectById(this.world.getCellObjectId(pack16(cellX, cellY)));
        const kind = cell.getKind();
        if (kind === 2) {
          pixels.set(x, y, colors[5]);
          pixels.set(x + 1, y, cell.isVisible() !== 0 ? colors[5] : fogColor);
        } else if (kind === 0xb) {
          pixels.set(x, y, colors[4]);
          pixels.set(x + 1, y, colors[4]);
        } else {
          pixels.set(x, y, colors[1]);
          pixels.set(x + 1, y, cell.isVisible() !== 0 ? colors[1] : fogColor);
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
    // Plots one pixel per object of world lists 0 (buildings) and 1 (units) into the minimap pixels at half scale,
    // then draws the viewport frame (scroll position and view size divided by TILE.stepX, TILE.height)
    // in colour G.data_4e4dca.
    /** Plots world list 0/1 objects at half scale and draws the viewport frame into the minimap. */
    plotMinimapObjectsHalfScale(pixels: PixelRect) {
      const colors = Array.from(this.colorTable, rgbaFromRgb565);
      const mapWidth = int16(this.world.getMapWidth());
      const mapHeight = int16(this.world.getMapHeight());
      const mapSpan = Math.trunc((mapWidth + mapHeight) / 2);
      const originX = Math.trunc((pixels.width - mapSpan) / 2);
      const originY = Math.trunc((pixels.height - mapSpan) / 2);
      const halfSpan = Math.trunc(mapSpan / 2);
      for (const list of [0, 1]) {
        const objList = this.world.getCategoryList(list);
        for (let obj = objList.seek(4, 0); obj !== 0; obj = objList.seek(5, 0)) {
          const pos = obj.getPosition();
          const halfCellY = Math.trunc(highInt16(pos) / 2);
          const halfCellX = Math.trunc(int16(pos) / 2);
          const color = list === 0 ? minimapBuildingColor(obj, colors) : minimapUnitColor(obj, this.world, colors);
          if (color !== null) {
            pixels.set(originX + halfSpan + halfCellX - halfCellY, originY + halfCellX + halfCellY, color);
          }
        }
      }
      // viewport rectangle: scroll position and view size divided by the tile step (signed division)
      const left = (idiv32(this.scrollX, TILE.stepX, 0x40e71a) + originX) | 0;
      const top = (idiv32(this.scrollY, TILE.height, 0x40e732) + originY) | 0;
      const right = (idiv32(this.mapViewWidth, TILE.stepX, 0x40e74a) + left) | 0;
      const bottom = (idiv32(this.mapViewHeight, TILE.height, 0x40e762) + top) | 0;
      drawMinimapViewportFrame(pixels, left, Math.max(top, 0), right, bottom, rgbaFromRgb565(G.data_4e4dca));
    }

    // Original: sub_40ebd0 at 0x40ebd0
    // Plots two horizontal pixels per object of world lists 0 (buildings) and 1 (units) into the minimap pixels at
    // full scale, then draws the viewport frame (scroll position and view size divided by TILE.stepX,
    // TILE.halfHeight; the horizontal ones doubled) in colour G.data_4e4dca.
    /** Plots world list 0/1 objects at full scale and draws the viewport frame into the minimap. */
    plotMinimapObjects(pixels: PixelRect) {
      const colors = Array.from(this.colorTable, rgbaFromRgb565);
      const mapWidth = int16(this.world.getMapWidth());
      const mapHeight = int16(this.world.getMapHeight());
      const mapSpan = mapWidth + mapHeight;
      const originX = Math.trunc((pixels.width - mapSpan) / 2);
      const originY = Math.trunc((pixels.height - mapSpan) / 2);
      const halfSpan = Math.trunc(mapSpan / 2);
      for (const list of [0, 1]) {
        const objList = this.world.getCategoryList(list);
        for (let obj = objList.seek(4, 0); obj !== 0; obj = objList.seek(5, 0)) {
          const pos = obj.getPosition();
          const cellX = int16(pos);
          const cellY = highInt16(pos);
          const color = list === 0 ? minimapBuildingColor(obj, colors) : minimapUnitColor(obj, this.world, colors);
          if (color !== null) {
            const x = originX + halfSpan - cellY + cellX;
            const y = originY + cellX + cellY;
            pixels.set(x, y, color);
            pixels.set(x + 1, y, color);
          }
        }
      }
      // viewport rectangle: scroll position and view size divided by the tile steps (signed division)
      const left = (originX + 2 * idiv32(this.scrollX, TILE.stepX, 0x40ec80)) | 0;
      const top = (idiv32(this.scrollY, TILE.halfHeight, 0x40ec9b) + originY) | 0;
      const right = (left + 2 * idiv32(this.mapViewWidth, TILE.stepX, 0x40ecb3)) | 0;
      const bottom = (idiv32(this.mapViewHeight, TILE.halfHeight, 0x40ecce) + top) | 0;
      drawMinimapViewportFrame(pixels, left, Math.max(top, 0), right, bottom, rgbaFromRgb565(G.data_4e4dca));
    }

    // Original: sub_40f290 at 0x40f290
    /** Clears the SyncWin surface field and isSyncWindowShown. */
    releaseSyncWindow() {
        this.syncSurface = 0;
        this.isSyncWindowShown = 0;
        return 0;
    }

    // Original: sub_40f701 at 0x40f701
    // Returns the map object under the screen point (skipContents == 0 also considers the objects contained in
    // the cells), or 0.
    // cell holds a packed cell coordinate (x low 16 bits, y high 16 bits).
    /** Returns the map object under the screen point (contents too when skipContents is 0), or 0. */
    findObjectAtScreen(screenX: number, screenY: number, skipContents: number) {
        let cellObj = 0;
        let candidate = 0;
        let step = 0;
        // The original leaves the cell uninitialised, but screenToCell overwrites both halves before any read, so the
        // 0 here is never observed.
        const cell = localRef(0);
        const worldY = (screenY - this.mapViewTop + this.scrollY) | 0;
        const worldX = (screenX - this.mapViewLeft + this.scrollX) | 0;
        this.screenToCell(worldX, worldY, cell);
        if (int16(cell.get()) < 0) {
            return cellObj;
        }
        if (highInt16(cell.get()) < 0) {
            return cellObj;
        }
        if (int16(this.world.getMapWidth()) <= int16(cell.get())) {
            return cellObj;
        }
        if (int16(this.world.getMapHeight()) <= highInt16(cell.get())) {
            return cellObj;
        }
        let obj = this.world.getObjectById(this.world.getCellObjectId(cell.get()));
        if ((obj.getKind() | 0) === 9 && (obj.getRelation() | 0) !== 5) {
            candidate = obj;
        }
        if (obj.getKind() === 0 && (obj.getRelation() | 0) !== 5) {
            candidate = obj;
        }
        cellObj = obj;
        if (skipContents === 0) {
            const occupants = obj.getOccupantList();
            obj = occupants.seek(4, 0);
            while (obj !== 0) {
                if ((obj.getRelation() | 0) !== 5) {
                    if ((obj.getKind() | 0) === 5) {
                        if ((obj.getUnitType() | 0) !== 7) {
                            return obj;
                        }
                        candidate = obj;
                    }
                }
                obj = occupants.seek(5, 0);
            }
        }
        // Uninitialised in the original, but cellToScreen writes both before any read, so the 0 here is never observed.
        const cellScreenX = localRef(0);
        const cellScreenY = localRef(0);
        this.cellToScreen(cell.get(), cellScreenX, cellScreenY);
        const yOffset = (cellScreenY.get() - worldY) | 0;
        let stepX;
        if (worldX >= cellScreenX.get()) {
            stepX = 1;
        } else {
            stepX = 0;
        }
        let edi2;
        do {
            if (stepX !== 0) {
                cell.set(setLo16(cell.get(), int16(cell.get()) + 1));
            } else {
                cell.set(setHi16(cell.get(), highInt16(cell.get()) + 1));
            }
            stepX = (1 - stepX) | 0;
            if (this.world.isCellInMapBounds(cell.get()) !== 0) {
                obj = this.world.getObjectById(this.world.getCellObjectId(cell.get()));
                this.cellToScreen(cell.get(), cellScreenX, cellScreenY);
                if ((obj.getPickHeight() | 0) > ((Math.imul(step, TILE.halfHeight) + yOffset) | 0)) {
                    if ((obj.getKind() | 0) === 9 && (obj.getRelation() | 0) !== 5 && candidate === 0) {
                        candidate = obj;
                    }
                    if (obj.getKind() === 0 && (obj.getRelation() | 0) !== 5 && candidate === 0) {
                        candidate = obj;
                    }
                }
                edi2 = obj;
                if (skipContents === 0) {
                    const occupants = obj.getOccupantList();
                    obj = occupants.seek(4, 0);
                    while (obj !== 0) {
                        if ((obj.getPickHeight() | 0) > ((Math.imul(step, TILE.halfHeight) + yOffset) | 0)
                            && (obj.getRelation() | 0) !== 5
                            && edi2.isVisible() !== 0) {
                            if ((obj.getKind() | 0) !== 5) {
                                return obj;
                            }
                            if ((obj.getUnitType() | 0) !== 7) {
                                return obj;
                            }
                            candidate = obj;
                        }
                        obj = occupants.seek(5, 0);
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

    // Original: sub_40fa16 at 0x40fa16
    // Game-screen loader: loads the GameBack/GameButt/Blood/Menu surfaces, clears the minimap surface, loads
    // Chicago.tile and builds colorTable and data_4e4dca/data_4e4dc8. Returns 1, or 0.
    /** Loads HUD bitmaps and Chicago.tile, clears the minimap surface, builds colours; returns 1/0. */
    loadScreenResources() {
        let loadedSurf = loadPictureSurface(0x476f9a);
        this.backSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x477002, 0);                            // "Couldn't load surface Pics\GameBack.bmp"
            return 0;
        }
        loadedSurf = loadPictureSurface(0x476fac);
        this.buttonSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x47702a, 0);                            // "Couldn't load surface Pics\GameButt.bmp"
            return 0;
        }
        loadedSurf = loadPictureSurface(0x476fbe);
        this.bloodSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x477052, 0);                            // "Couldn't load surface Pics\Blood.bmp"
            return 0;
        }
        loadedSurf = loadPictureSurface(0x476fcd);
        this.menuSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x477077, 0);                            // "Couldn't load surface Pics\Menu.bmp"
            return 0;
        }
        // The minimap terrain is drawn opaque over a transparent background.
        this.minimapSurface.clear();
        if (this.sprites === 0) {
            let tileSet = new CTileSet().initTileSet();
            this.sprites = tileSet;
            if (tileSet === 0) {
                return 0;
            }
            // setColorKey reads only the low byte of the colour.
            this.sprites.setColorKey(this.colorTable[0]);
            if (this.sprites.loadTileFile(0x476fdb) !== 0) {
                appendErrorLog(0x476fe8, 0xbd8);                    // "Can't load game pictures!"
                return 0;
            }
        } else {
            this.sprites.setColorKey(this.colorTable[0]);
            if (this.sprites.reloadTileImages(0x476fdb) !== 0) {
                appendErrorLog(0x476fe8, 0xbe1);                    // "Can't load game pictures!"
                return 0;
            }
        }
        this.colorTable[0] = rgb565(0x4a374f);
        this.colorTable[1] = rgb565(0xc0c0c0);
        this.colorTable[2] = rgb565(0xff);
        this.colorTable[3] = rgb565(0xff00);
        this.colorTable[4] = rgb565(0xff0000);
        this.colorTable[5] = rgb565(0x808080);
        this.colorTable[6] = rgb565(0xffff00);
        this.colorTable[7] = rgb565(0);
        this.colorTable[8] = rgb565(0xffff);
        this.colorTable[9] = rgb565(0x8000);
        G.data_4e4dca = int16(rgb565(0xffffff));
        G.data_4e4dc8 = int16(rgb565(0));
        return 1;
    }

    // Original: sub_40ff60 at 0x40ff60
    // Loads Pics\SyncWin.bmp into syncSurface. Returns 1, or 0 after an error message.
    /** Loads Pics\SyncWin.bmp into syncSurface; returns 1, or 0 after an error message. */
    loadSyncWindow() {
        const loadedSurf = loadPictureSurface(0x47709b);
        this.syncSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog(0x4770ac, 0);                            // "Couldn't load surface"
            return 0;
        }
        return 1;
    }

    // Original: sub_40ffd0 at 0x40ffd0
    // position is packed (low 16 bits x, high 16 bits y). If it is negative, the position of the first kind-9
    // object of world list 4 is used; kind 4 plays sound 0x42. Appends the message to messageLog and returns its
    // result.
    /** Appends a message to the log, defaulting position to the HQ and playing a sound for kind 4. */
    addMessage(kind: number, text: any, position: number) {
      let zero = 0;
      if (int16(position) < 0 || highInt16(position) < 0) {
        const list = this.world.getCategoryList(4);
        let object = list.seek(4, zero);
        if (object !== 0 && object.getKind() !== 9) {
          do {
            object = list.seek(5, 0);
            if (object === 0) break;
          } while (object.getKind() !== 9);
        }
        if (object !== 0) {
          position = object.getPosition();
        } else {
          zero = 0;
          position = setLo16(position, zero);
          position = setHi16(position, zero);
        }
      }
      if (kind === 4) {
        playGameSound(0x42, 0);
      }
      return this.messageLog.addMessage(text, position, kind);
    }

    // Original: sub_410110 at 0x410110
    // Per-frame update and draw of the game screen: clears/blits the back buffer, prunes the selection and group
    // lists, draws the panels, ticks the dialogs, scrolls the map, updates list-1 objects, draws the sync/banner
    // windows and handles the sync-timeout banner. Called once per frame.
    /** Per-frame update and draw: prunes lists, draws panels, ticks dialogs, scrolls, handles sync banner. */
    runFrame(clearFlag: number) {
      const backBuffer = G.data_477994.getBackBuffer();
      if (clearFlag !== 0) {
        this.isMinimapTerrainReady = 0;
      }
      const blitRect = zeroInit({}, 'W32_RECT');            // Win32 RECT {left, top, right, bottom}
      let retVal: any;
      // clear the map view to black
      blitRect.left = 0;
      blitRect.top = 0;
      blitRect.right = 0x320;
      blitRect.bottom = 0x17d;
      backBuffer.fill(blitRect, 0);
      blitRect.left = 0;
      blitRect.top = 0;
      blitRect.right = 0x320;
      blitRect.bottom = 0xdc;
      let ebx;
      ebx = backBuffer.drawSurface(this.backSurface, blitRect, 0, 0x17c);
      const selection = this.selectionList;
      ebx = selection.seek(4, 0);
      if (ebx !== 0) {
        for (;;) {
          let removeIt = false;
          if (ebx.isMobileObject() !== 0) {
            // Only mobile objects reach this call; their getHostObject takes no arguments.
            const edi = ebx.getHostObject();
            if (edi.isVisible() === 0 || ebx.isAlive() === 0) {
              removeIt = true;
            }
          }
          if (removeIt) {
            selection.removeCurrent();
            ebx = selection.seek(4, 0);
          } else {
            ebx = selection.seek(5, 0);
          }
          if (ebx === 0) break;
        }
      }
      const groups = this.unitGroups;
      let groupOfs = 0;
      do {
        const group = groups[groupOfs / 0x14];
        ebx = group.seek(4, 0);
        if (ebx !== 0) {
          do {
            if (ebx.isMobileObject() !== 0 && ebx.isAlive() === 0) {
              group.removeCurrent();
              ebx = group.seek(4, 0);
            } else {
              ebx = group.seek(5, 0);
            }
          } while (ebx !== 0);
        }
        groupOfs = (groupOfs + 0x14) | 0;
      } while (ult(groupOfs, 0xc8));
      this.drawSelectionInfo();
      this.drawCommandPanel();
      this.drawMapView();
      this.drawMinimap();
      ebx = this.world.getLocalPlayer();
      if ((ebx.isBribePanelEnabled() & 0xffff) !== 0) {
        this.drawBudgetPanel();
      }
      this.drawMessagesAndTooltips();
      this.drawMenuStrip();
      retVal = this.allyWindow;
      if (retVal !== 0) {
        retVal.drawWindow();
      }
      retVal = this.messageSendWindow;
      if (retVal !== 0) {
        retVal.drawWindow();
      }
      retVal = this.rankWindow;
      if (retVal !== 0) {
        retVal.drawScreen();
      }
      retVal = this.moneyWindow;
      if (retVal !== 0) {
        retVal.drawWindow();
      }
      retVal = this.infoWindow;
      if (retVal !== 0) {
        retVal.drawInfoWindow();
      }
      this.isAnimFrameDue = 0;
      this.tickSpriteAnimation();
      this.bloodAnimFrame = (this.bloodAnimFrame + 1) | 0;
      this.bloodAnimFrame = (this.bloodAnimFrame % 6) | 0;
      this.messageLog.expireOldMessages();
      retVal = readTickCount();
      // The divisors below (getTicksPerSecond) are never 0: given the values the application ever stores, they are
      // always >= 3.
      if (!((retVal | 0) <= ((this.lastEdgeScrollTick + 0x15e) | 0))) {
        const d0 = G.data_477994.getTicksPerSecond();
        this.edgeScrollSpeed = idiv32(0xc8, d0, 0x4103db);
      } else {
        const d1 = G.data_477994.getTicksPerSecond();
        retVal = idiv32(0xc8, d1, 0x4103fa);
        this.edgeScrollSpeed = (this.edgeScrollSpeed + retVal) | 0;
        const d2 = G.data_477994.getTicksPerSecond();
        retVal = idiv32(0x3e8, d2, 0x410422);
        if (!(retVal >= this.edgeScrollSpeed)) {
          const d3 = G.data_477994.getTicksPerSecond();
          this.edgeScrollSpeed = idiv32(0x3e8, d3, 0x410440);
        }
      }
      if (this.edgeScrollDirX >= 0 || this.edgeScrollDirY >= 0) {
        this.lastEdgeScrollTick = readTickCount() | 0;
      }
      let ecx = this.edgeScrollDirX;
      if (ecx === 0) {
        this.scrollX = (this.scrollX - this.edgeScrollSpeed) | 0;
        if (this.scrollX < 0) {
          this.scrollX = 0;
        }
      } else if (ecx === 1) {
        this.scrollX = (this.scrollX + this.edgeScrollSpeed) | 0;
        let t0 = int16(this.world.getMapWidth());
        let t1 = int16(this.world.getMapHeight());
        retVal = (Math.imul(t0 + t1, TILE.halfWidth) - this.mapViewWidth) | 0;
        if (!(retVal >= this.scrollX)) {
          t0 = int16(this.world.getMapWidth());
          t1 = int16(this.world.getMapHeight());
          this.scrollX = (Math.imul(t0 + t1, TILE.halfWidth) - this.mapViewWidth) | 0;
        }
      }
      ecx = this.edgeScrollDirY;
      if (ecx === 0) {
        this.scrollY = (this.scrollY - this.edgeScrollSpeed) | 0;
        const minScrollY = (-TILE.overhang) | 0;
        if (this.scrollY < minScrollY) {
          this.scrollY = minScrollY;
        }
      } else if (ecx === 1) {
        this.scrollY = (this.scrollY + this.edgeScrollSpeed) | 0;
        let t0 = int16(this.world.getMapWidth());
        let t1 = int16(this.world.getMapHeight());
        retVal = (Math.imul(t0 + t1, TILE.halfHeight) - this.mapViewHeight) | 0;
        if (!(retVal >= this.scrollY)) {
          t0 = int16(this.world.getMapWidth());
          t1 = int16(this.world.getMapHeight());
          this.scrollY = (Math.imul(t0 + t1, TILE.halfHeight) - this.mapViewHeight) | 0;
        }
      }
      const chars = this.world.getCategoryList(1);
      ebx = chars.seek(4, 0);
      if (ebx !== 0) {
        do {
          // World list 1 holds only CCharacter / CCadillac objects; both implement advanceAnimation(sprites, flag).
          ebx.advanceAnimation(this.sprites, this.isAnimFrameDue);
          ebx = chars.seek(5, 0);
        } while (ebx !== 0);
      }
      G.data_477994.getStats().recordSamples(this.world);
      L_410981: {
        if (this.isSyncWindowShown !== 0) {
          if ((this.world.getSyncPhase() & 0xff) !== this.syncPhaseSnapshot || G.data_477994.hasInfoWindow() !== 0) {
            if (this.syncSurface === 0) {
              this.isSyncWindowShown = 0;
            } else {
              this.releaseSyncWindow();
            }
            break L_410981;
          }
          if (this.syncSurface === 0) {
            this.loadSyncWindow();
          }
          blitRect.left = 0;
          blitRect.top = 0;
          blitRect.right = 0x190;
          blitRect.bottom = 0xf4;
          backBuffer.drawSurface(this.syncSurface, blitRect, 0xc8, 0x64);
          let edi = (readTickCount() - this.syncWaitStartTick) | 0;
          ebx = (((edi / 0xea60) | 0) + 1) | 0;
          retVal = idiv32(Math.imul(edi, 0x64), Math.imul(ebx, 0xea60), 0x410737);
          edi = retVal;
          if (retVal > 0x64) {
            edi = 0x64;
          }
          if (edi < 0) {
            edi = 0;
          }
          ecx = Math.imul(this.bloodAnimFrame, 0x3c);
          blitRect.left = ecx;
          blitRect.right = (ecx + 0x3c) | 0;
          blitRect.top = 0;
          retVal = (Math.imul(edi, 0xd2) / 0x64) | 0;
          let barTop = retVal;
          blitRect.bottom = retVal;
          barTop = (0xd2 - retVal) | 0;
          backBuffer.drawSurface(this.bloodSurface, blitRect, 0xd0, (barTop + 0x7f) | 0);
          backBuffer.drawSurface(this.bloodSurface, blitRect, 0x214, (barTop + 0x7f) | 0);
          drawShadowedText(backBuffer, this.syncWindowText, 0x190, 0xd7, 0xfa, 2, 0x64);
          return 0;
        }
        ecx = this.isBannerShown;
        if (ecx === 0 && this.isSyncWindowShown === 0 && this.syncSurface !== 0) {
          this.releaseSyncWindow();
        } else if (ecx !== 0) {
          if (this.syncSurface === 0) {
            this.loadSyncWindow();
          }
          blitRect.left = 0;
          blitRect.top = 0;
          blitRect.right = 0x190;
          blitRect.bottom = 0xf4;
          backBuffer.drawSurface(this.syncSurface, blitRect, 0xc8, 0x64);
          // double out-param of getFbiRaidProgress
          const progressOut = localRef(0);
          const plr = this.world.getLocalPlayer();
          const p = plr.getFbiRaidProgress(progressOut);
          const st0 = mul(fromDouble(p.get()), fromDouble(FBI_RAID_METER_SCALE));
          retVal = crtFtol(st0);                          // truncate to int32
          let barTop = retVal;
          ecx = Math.imul(this.bloodAnimFrame, 0x3c);
          blitRect.left = ecx;
          blitRect.right = (ecx + 0x3c) | 0;
          blitRect.top = 0;
          blitRect.bottom = retVal;
          barTop = (0xd2 - retVal) | 0;
          backBuffer.drawSurface(this.bloodSurface, blitRect, 0xd0, (barTop + 0x7f) | 0);
          backBuffer.drawSurface(this.bloodSurface, blitRect, 0x214, (barTop + 0x7f) | 0);
          drawShadowedText(backBuffer, this.bannerText, 0x190, 0xd7, 0xfa, 2, 0x64);
        }
        if ((this.world.getSyncPhase() & 0xff) !== this.syncPhaseSnapshot || G.data_477994.hasInfoWindow() !== 0) {
          break L_410981;
        }
        retVal = readTickCount();
        if ((retVal | 0) <= ((this.syncWaitStartTick + 0x1388) | 0)) {
          return retVal;
        }
        this.isSyncWindowShown = 1;
        retVal = G.data_4a0cc0.getString(5, 0x51);
        // UNVERIFIED: the original can overflow syncWindowText (char[0x50]) here (unbounded strcpy).
        retVal = strcpy(this.syncWindowText, retVal);
        return retVal;
      }
      this.syncWaitStartTick = readTickCount() >>> 0;
      retVal = this.world.getSyncPhase();
      this.syncPhaseSnapshot = retVal & 0xff;
      return retVal;
    }

    // Original: sub_411f84 at 0x411f84
    // Only the low 16 bits of mouseX/mouseY are used. Returns 0, or 1 when the CInfoWindow could not be
    // created/initialised.
    /** Left-click handler for HUD, minimap and map; returns 1 if the info window failed, else 0. */
    onLeftButtonDown(mouseX: number, mouseY: number) {
      const localPlayer = this.world.getLocalPlayer();
      let shouldDisarm = 1;
      const menuHover = this.hoveredMenuButton;

      // Shared tail 0x412421: delete the CInfoWindow (or 0) and return 1.
      const tail_412421 = (esi: any) => {
        if (esi) {
          if (esi) {
            esi.releaseSurface();
            crtOperatorDelete(esi);
          }
        }
        return 1;
      };

      // Shared tail 0x412884: no command selected — scroll the map view to the clicked cell.
      const tail_412884 = (clickCell: any) => {
        playGameSound(0, 0);
        this.centerViewOnCell(clickCell);
        return 0;
      };

      // Shared tail 0x412ee7: clear the pending command and look up the object at the target cell.
      const tail_412ee7 = (clickCell: any) => {
        this.armedButtonIndex = -1;
        const eax = this.world.getCellObjectId(clickCell);
        this.markedObject = this.world.getObjectById(eax);
        this.markerAnimFrame = 0;
        return 0;
      };

      if (this.infoWindow) {
        if (this.infoWindow.handleClick(mouseX, mouseY) !== 0) {
          if (this.infoWindow) {
            this.infoWindow.releaseSurface();
            crtOperatorDelete(this.infoWindow);
          }
          this.infoWindow = 0;
        }
        return 0;
      }
      if (this.allyWindow !== 0) {
        if (this.allyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.allyWindow) {
            this.allyWindow.destroyAllyWin();
            crtOperatorDelete(this.allyWindow);
          }
          this.allyWindow = 0;
        }
        return 0;
      }
      if (this.messageSendWindow !== 0) {
        if (this.messageSendWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.messageSendWindow) {
            this.messageSendWindow.destroyMessSend();
            crtOperatorDelete(this.messageSendWindow);
          }
          this.messageSendWindow = 0;
        }
        return 0;
      }
      if (this.rankWindow !== 0) {
        // the coordinates are not read by the callee
        if (handleRankWindowCloseClick(mouseX, mouseY) !== 0) {
          if (this.rankWindow) {
            this.rankWindow.releaseSurface();
            crtOperatorDelete(this.rankWindow);
          }
          this.rankWindow = 0;
        }
        return 0;
      }
      if (this.moneyWindow !== 0) {
        if (this.moneyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
          if (this.moneyWindow) {
            this.moneyWindow.destroyMoneyWin();
            crtOperatorDelete(this.moneyWindow);
          }
          this.moneyWindow = 0;
        }
        return 0;
      }

      const x = uint16(mouseX);
      const y = uint16(mouseY);
      // the menu button (signed compares)
      if (x >= HUD.menuButton.left && x <= HUD.menuButton.right && y >= HUD.menuButton.top && y <= HUD.menuButton.bottom) {
        if (menuHover >= 0) {
          return 0;
        }
        this.hoveredMenuButton = 0;
        return 0;
      }

      const noButton = -1;
      const menuOpen = (menuHover > noButton) ? 1 : 0;
      // menu item: allies
      if (menuHover > noButton && x >= MENU_ITEMS.allies.left && x <= MENU_ITEMS.allies.right && y >= MENU_ITEMS.allies.top && y <= MENU_ITEMS.allies.bottom) {
        this.hoveredMenuButton = noButton;
        if (this.allyWindow) {
          if (this.allyWindow) {
            this.allyWindow.destroyAllyWin();
            crtOperatorDelete(this.allyWindow);
          }
          this.allyWindow = 0;
        }
        let ebx = new CAllyWindow().initAllyWin(this.world);
        this.allyWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.allyWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.allyWindow) {
          this.allyWindow.destroyAllyWin();
          crtOperatorDelete(this.allyWindow);
        }
        this.allyWindow = 0;
        return 0;
      }
      // menu item: rank
      if (menuOpen !== 0 && x >= MENU_ITEMS.rank.left && x <= MENU_ITEMS.rank.right && y >= MENU_ITEMS.rank.top && y <= MENU_ITEMS.rank.bottom) {
        this.hoveredMenuButton = noButton;
        if (this.rankWindow) {
          if (this.rankWindow) {
            this.rankWindow.releaseSurface();
            crtOperatorDelete(this.rankWindow);
          }
          this.rankWindow = 0;
        }
        let ebx = new CRankWindow().initGameRank(this.world);
        this.rankWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.rankWindow.openScreen(eax) !== 0) {
          return 0;
        }
        if (this.rankWindow) {
          this.rankWindow.releaseSurface();
          crtOperatorDelete(this.rankWindow);
        }
        this.rankWindow = 0;
        return 0;
      }
      // menu item: message
      if (menuOpen !== 0 && x >= MENU_ITEMS.message.left && x <= MENU_ITEMS.message.right && y >= MENU_ITEMS.message.top && y <= MENU_ITEMS.message.bottom) {
        this.hoveredMenuButton = noButton;
        if (this.messageSendWindow) {
          if (this.messageSendWindow) {
            this.messageSendWindow.destroyMessSend();
            crtOperatorDelete(this.messageSendWindow);
          }
          this.messageSendWindow = 0;
        }
        let ebx = new CMessageSendWindow().initMessSend(this.world);
        this.messageSendWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.messageSendWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.messageSendWindow) {
          this.messageSendWindow.destroyMessSend();
          crtOperatorDelete(this.messageSendWindow);
        }
        this.messageSendWindow = 0;
        return 0;
      }
      // menu item: money
      if (menuOpen !== 0 && x >= MENU_ITEMS.money.left && x <= MENU_ITEMS.money.right && y >= MENU_ITEMS.money.top && y <= MENU_ITEMS.money.bottom) {
        this.hoveredMenuButton = noButton;
        if (this.moneyWindow) {
          if (this.moneyWindow) {
            this.moneyWindow.destroyMoneyWin();
            crtOperatorDelete(this.moneyWindow);
          }
          this.moneyWindow = 0;
        }
        let ebx = new CMoneyWindow().initMoneyWin(this.world);
        this.moneyWindow = ebx;
        if (!ebx) {
          return 0;
        }
        const eax = G.data_477994.getDirectDraw();
        if (this.moneyWindow.openWindow(eax) !== 0) {
          return 0;
        }
        if (this.moneyWindow) {
          this.moneyWindow.destroyMoneyWin();
          crtOperatorDelete(this.moneyWindow);
        }
        this.moneyWindow = 0;
        return 0;
      }
      // menu item: help
      if (menuOpen !== 0 && x >= MENU_ITEMS.help.left && x <= MENU_ITEMS.help.right && y >= MENU_ITEMS.help.top && y <= MENU_ITEMS.help.bottom) {
        this.hoveredMenuButton = noButton;
        this.openInfoWindow(1);
        return 0;
      }
      // menu item: restart
      if (menuOpen !== 0 && x >= MENU_ITEMS.restart.left && x <= MENU_ITEMS.restart.right && y >= MENU_ITEMS.restart.top && y <= MENU_ITEMS.restart.bottom) {
        if (this.world.isCommandRelayEnabled() === 0) {
          this.hoveredMenuButton = noButton;
          let ebx = new CInfoWindow();
          const eax = G.data_4a0cc0.getString(5, 0x52);
          ebx = ebx.initInfoWindow(eax, 2);
          const esi = ebx;
          if (!ebx) {
            return tail_412421(esi);
          }
          const eax2 = G.data_477994.getDirectDraw();
          if (ebx.openInfoWindow(eax2) === 0) {
            return tail_412421(esi);
          }
          ebx.setBodyLine(0, G.data_4a0cc0.getString(5, 0x53));
          ebx.setBodyLine(4, G.data_4a0cc0.getString(5, 0x54));
          G.data_477994.replaceInfoWindow(ebx, 8);
          return 0;
        }
      }
      // menu item: quit
      if (menuHover > noButton && x >= MENU_ITEMS.quit.left && x <= MENU_ITEMS.quit.right && y >= MENU_ITEMS.quit.top && y <= MENU_ITEMS.quit.bottom) {
        this.hoveredMenuButton = noButton;
        let ebx = new CInfoWindow();
        const eax = G.data_4a0cc0.getString(5, 0x52);
        ebx = ebx.initInfoWindow(eax, 2);
        const esi = ebx;
        if (!ebx) {
          return tail_412421(esi);
        }
        const eax2 = G.data_477994.getDirectDraw();
        if (ebx.openInfoWindow(eax2) === 0) {
          return tail_412421(esi);
        }
        ebx.setBodyLine(0, G.data_4a0cc0.getString(5, 0x53));
        ebx.setBodyLine(4, G.data_4a0cc0.getString(5, 0x54));
        G.data_477994.replaceInfoWindow(ebx, 5);
        return 0;
      }
      if (this.isSyncWindowShown !== 0) {
        return 0;
      }
      if (this.isBannerShown !== 0) {
        return 0;
      }
      this.hoveredMenuButton = noButton;

      if (y > HUD.minimap.top) {
        // ---- lower HUD panel / minimap ----
        // the recruit panel: the small (recruit) buttons
        if (x >= HUD.recruitPanel.left && x <= HUD.recruitPanel.right && y >= HUD.recruitPanel.top && y <= HUD.recruitPanel.bottom) {
          const eax = this.recruitButtonSlot;
          if (!(eax < 0)) {
            if (this.hudButtons[6 + eax].containsPoint(this.sprites, x, y, 1) !== 0) {
              if (!localPlayer) {
                return 0;
              }
              if (localPlayer.findHeadquarters() === 0) {
                return 0;
              }
              this.recruitButtonSlot = -1;
              this.recruitIconSprite = -1;
              let ebx = new CObjectActionCommand();
              const hq = localPlayer.findHeadquarters();
              ebx = ebx.initObjectActionCommand(this.world, hq, 0xd);
              this.world.issueCommand(ebx);
              playGameSound(0, 0);
              return 0;
            }
          }
          let slot = 0;
          const hasPlayer = (localPlayer !== 0) ? 1 : 0;
          let k = 0;
          do {
            const slotBtn = this.hudButtons[6 + k];
            if (slotBtn.containsPoint(this.sprites, x, y, 0) !== 0) {
              if (hasPlayer !== 0) {
                this.recruitButtonSlot = slot;
                this.recruitIconSprite = (this.hudButtons[6 + k].getSpriteIndex() + 1) | 0;
                const eax = this.hudButtons[6 + k].getCommandCode();
                // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
                // the low 16 bits.
                localPlayer.orderRecruit(eax);
                this.recruitOrderTick = readTickCount() >>> 0;
              }
              playGameSound(0, 0);
              this.hudButtons[6 + k].setPressed(1);
            } else {
              slotBtn.setPressed(0);
            }
            k = k + 1;
            slot = (slot + 1) | 0;
          } while (!uge(slot, 0xc));
          return 0;
        }
        // the budget panel: the sliders
        if (x >= HUD.budgetPanel.left && x <= HUD.budgetPanel.right && y >= HUD.budgetPanel.top && y <= HUD.budgetPanel.bottom) {
          let ecx = 0;                                                    // index into SLIDER_HIT_RECTS
          for (;;) {
            // hit test against slider entry {left, top, right, bottom} (signed)
            const rect = SLIDER_HIT_RECTS[ecx];
            if (!(rect.left > x) && !(x > rect.right) && !(y < rect.top) && !(y > rect.bottom)) {
              this.activeSlider = ecx;
              const edx2 = (x - rect.left) | 0;
              // UNVERIFIED: the original writes past the end of sliderValues (int32[5]) for table entry 5
              // (MENU_ITEMS.restart {5, 93, 96, 107}). Not reachable from the budget panel (x >= 507).
              this.sliderValues[ecx] = edx2;
              this.rebalanceSliders(this.activeSlider, 1);
              return 0;
            }
            ecx = ecx + 1;
            if (ecx >= SLIDER_HIT_RECTS.length) {
              return 0;
            }
          }
        }
        // the selection panel: the large command buttons
        if (x >= HUD.selectionPanel.left && x <= HUD.selectionPanel.right && y >= HUD.selectionPanel.top && y <= HUD.selectionPanel.bottom) {
          const esi = this.selectionList;
          let btnOffset = 0;                                                // byte offset k*0x78
          let k = 0;
          do {
            const cmdBtn = this.hudButtons[k];
            if (cmdBtn.containsPoint(this.sprites, x, y, 0) !== 0) {
              let ebx = this.selectionList.seek(4, 0);
              if (!ebx) {
                return 0;
              }
              const btn = this.hudButtons[k];
              const eax = btn.getCommandCode();
              // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
              // the low 16 bits.
              if (ebx.isCommandEnabled(eax) !== 0) {
                playGameSound(0, 0);
                btn.setPressed(1);
                const ax = btn.getCommandCode();
                this.armedButtonIndex = int16(ax);
                ebx = int16(ax) - 1;
                const target = ugt(ebx, 5) ? 0x412a7d : CURSOR_BY_COMMAND[ebx];
                switch (target) {
                  case 0x412a7d:                                          // ids 3, 5 and default
                    G.data_477994.setCursor(1);
                    break;
                  case 0x412acd:                                          // ids 1, 4, 6
                    G.data_477994.setCursor(2);
                    break;
                  case 0x412adc:                                          // id 2
                    G.data_477994.setCursor(3);
                    break;
                  default:
                    throw new Error('sub_411f84: unexpected jump-table target 0x' + target.toString(16) + ' (CURSOR_BY_COMMAND)');
                }
                shouldDisarm = 0;
              } else {
                if (ebx !== 0) {
                  const issueBtn = this.hudButtons[k];
                  do {
                    // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
                    // the low 16 bits.
                    ebx.issueCommand(issueBtn.getCommandCode());
                    ebx = esi.seek(5, 0);
                  } while (ebx);
                }
                this.armedButtonIndex = -1;
                G.data_477994.setCursor(0);
                this.hudButtons[k].setPressed(1);
              }
            } else {
              cmdBtn.setPressed(0);
            }
            btnOffset = (btnOffset + 0x78) | 0;
            k = k + 1;
          } while (ult(btnOffset, 0x2d0));
          if (shouldDisarm === 0) {
            return 0;
          }
          this.armedButtonIndex = -1;
          G.data_477994.setCursor(0);
          return 0;
        }
        // the minimap
        if (x < HUD.minimap.left) {
          return 0;
        }
        if (x > HUD.minimap.right) {
          return 0;
        }
        if (y < HUD.minimap.top) {
          return 0;
        }
        if (y > HUD.minimap.bottom) {
          return 0;
        }
        const minimapLeft = HUD.minimap.left;
        const minimapTop = HUD.minimap.top;
        const minimapRight = HUD.minimap.right;
        const minimapBottom = HUD.minimap.bottom;
        let clickCell = 0;                                                  // both halves are written below before any read
        if (!(int16(this.world.getMapWidth()) > 0x64)) {
          // ---- map width <= 100 ----
          const p_eax = (minimapRight - minimapLeft) | 0;
          let ebx = int16(this.world.getMapWidth());
          ebx = (ebx + int16(this.world.getMapHeight())) | 0;
          let margin = (((p_eax - ebx) | 0) / 2) | 0;
          let esi = y;
          const t_eax = (((((((minimapBottom - minimapTop) | 0) - ebx) | 0) / 2) | 0) + minimapTop) | 0;
          esi = (esi - t_eax) | 0;
          let localX = (x - ((margin + minimapLeft) | 0)) | 0;
          if (localX >= ebx) {
            return 0;
          }
          if (esi >= ebx) {
            return 0;
          }
          if (int16(this.world.getMapHeight()) > esi) {
            let ecx = (int16(this.world.getMapHeight()) - esi) | 0;
            ecx = (((localX - ecx) | 0) / 2) | 0;
            const ax = (esi - ecx) | 0;
            clickCell = setHi16(clickCell, ax);
            clickCell = setLo16(clickCell, (esi - ax) | 0);
          } else {
            margin = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
            // only its low 16 bits reach the stores below
            const p = this.world.getMapHeight();
            const ecx = (((localX - margin) | 0) / 2) | 0;
            const ax = (p - ecx) | 0;
            clickCell = setHi16(clickCell, ax);
            clickCell = setLo16(clickCell, (esi - ax) | 0);
          }
          // clamp negative halves to 0
          if (int16(clickCell) < 0) {
            clickCell = setLo16(clickCell, 0);
          }
          if (highInt16(clickCell) < 0) {
            clickCell = setHi16(clickCell, 0);
          }
          if (!(int16(this.world.getMapWidth()) > int16(clickCell))) {
            clickCell = setLo16(clickCell, (this.world.getMapWidth() + 0xffff) | 0);
          }
          if (!(int16(this.world.getMapHeight()) > highInt16(clickCell))) {
            clickCell = setHi16(clickCell, (this.world.getMapHeight() + 0xffff) | 0);
          }
          const ax = int16(clickCell);
          if (ax < 0) {
            return 0;
          }
          const cellY = highInt16(clickCell);
          if (cellY < 0) {
            return 0;
          }
          if (int16(this.world.getMapWidth()) <= int16(clickCell)) {
            return 0;
          }
          if (int16(this.world.getMapHeight()) <= cellY) {
            return 0;
          }
          if (this.armedButtonIndex === -1) {
            return tail_412884(clickCell);
          }
          G.data_477994.setCursor(0);
          const selList = this.selectionList;
          let unit = selList.seek(4, 0);
          while (unit) {
            // the original passes armedButtonIndex itself here, not the armed button's command code
            unit.issueCommandAtCell(this.armedButtonIndex, clickCell);
            unit = selList.seek(5, 0);
          }
          return tail_412ee7(clickCell);
        }
        // ---- map width > 100 ----
        const p_eax = (minimapRight - minimapLeft) | 0;
        const ebx = int16(this.world.getMapWidth());
        const margin = (((p_eax - ebx) | 0) / 2) | 0;
        let esi = y;
        const t_eax = (((((((minimapBottom - minimapTop) | 0) - ebx) | 0) / 2) | 0) + minimapTop) | 0;
        esi = (esi - t_eax) | 0;
        let localX = (x - ((margin + minimapLeft) | 0)) | 0;
        if (localX >= ebx) {
          return 0;
        }
        if (esi >= ebx) {
          return 0;
        }
        localX = (localX + localX) | 0;
        esi = (esi + esi) | 0;
        if (int16(this.world.getMapHeight()) > esi) {
          let ecx = (int16(this.world.getMapHeight()) - esi) | 0;
          ecx = (((localX - ecx) | 0) / 2) | 0;
          const ax = (esi - ecx) | 0;
          clickCell = setHi16(clickCell, ax);
          clickCell = setLo16(clickCell, (esi - ax) | 0);
        } else {
          const overflow = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
          // only its low 16 bits reach the stores below
          const p = this.world.getMapHeight();
          const ecx = (((localX - overflow) | 0) / 2) | 0;
          const ax = (p - ecx) | 0;
          clickCell = setHi16(clickCell, ax);
          clickCell = setLo16(clickCell, (esi - ax) | 0);
        }
        // clamp negative halves to 0
        if (int16(clickCell) < 0) {
          clickCell = setLo16(clickCell, 0);
        }
        if (highInt16(clickCell) < 0) {
          clickCell = setHi16(clickCell, 0);
        }
        if (!(int16(this.world.getMapWidth()) > int16(clickCell))) {
          clickCell = setLo16(clickCell, (this.world.getMapWidth() + 0xffff) | 0);
        }
        if (!(int16(this.world.getMapHeight()) > highInt16(clickCell))) {
          clickCell = setHi16(clickCell, (this.world.getMapHeight() + 0xffff) | 0);
        }
        const ax = int16(clickCell);
        if (ax < 0) {
          return 0;
        }
        const cellY = highInt16(clickCell);
        if (cellY < 0) {
          return 0;
        }
        if (int16(this.world.getMapWidth()) <= int16(clickCell)) {
          return 0;
        }
        if (int16(this.world.getMapHeight()) <= cellY) {
          return 0;
        }
        if (this.armedButtonIndex === -1) {
          return tail_412884(clickCell);
        }
        G.data_477994.setCursor(0);
        const selList = this.selectionList;
        let unit = selList.seek(4, 0);
        if (!unit) {
          return tail_412ee7(clickCell);
        }
        do {
          const bi = int16(this.armedButtonIndex);
          // UNVERIFIED: an index outside 0..17 addresses memory outside the 18 hudButtons elements in the original.
          if (bi < 0 || bi >= 18) throw new Error('hudButtonAt: button index ' + bi + ' is outside the 18 CHudButton elements');
          const eax = this.hudButtons[bi].getCommandCode();
          // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
          // the low 16 bits.
          unit.issueCommandAtCell(eax, clickCell);
          unit = selList.seek(5, 0);
        } while (unit);
        return tail_412ee7(clickCell);
      }

      // click on a message icon
      if (!(x <= 5) && !(x >= 0x15) && !(y <= HUD.menuButton.bottom)) {
        const q = (((y - HUD.menuButton.bottom) | 0) / 0x10) | 0;
        const eax = this.messageLog.getMessageCell(q);
        if (!(int16(eax) < 0) && !(highInt16(eax) < 0)) {
          this.centerViewOnCell(eax);
          const eax2 = this.world.getCellObjectId(eax);
          const eax3 = this.world.getObjectById(eax2);
          this.selectOnly(eax3);
          return 0;
        }
      }
      if (x < this.mapViewLeft) {
        return 0;
      }
      if (((this.mapViewLeft + this.mapViewWidth) | 0) <= x) {
        return 0;
      }
      if (y < this.mapViewTop) {
        return 0;
      }
      if (((this.mapViewTop + this.mapViewHeight) | 0) <= y) {
        return 0;
      }
      if (this.armedButtonIndex === -1) {
        this.rubberBandState = 1;
        this.rubberBandStartX = x;
        this.rubberBandStartY = y;
        this.rubberBandEndX = x;
        this.rubberBandEndY = y;
        return 0;
      }
      const ebx = this.findObjectAtScreen(x, y, 1);
      if (!ebx) {
        return 0;
      }
      G.data_477994.setCursor(0);
      const clickCell = ebx.getPosition();
      const selList = this.selectionList;
      let unit = selList.seek(4, 0);
      if (!unit) {
        return tail_412ee7(clickCell);
      }
      do {
        // the original passes armedButtonIndex itself here, not the armed button's command code
        unit.issueCommandAtCell(this.armedButtonIndex, clickCell);
        unit = selList.seek(5, 0);
      } while (unit);
      return tail_412ee7(clickCell);
    }

    // Original: sub_413350 at 0x413350
    // Only the low 16 bits of mouseX/mouseY are used.
    // Mouse button up: forwards to an open sub-window, or ends a rubber-band selection (rubberBandState == 2)
    // or a click (rubberBandState == 1). Returns 0 on every path.
    /** Mouse-up: forwards to a sub-window or finishes a rubber-band selection or click; returns 0. */
    onMouseButtonUp(mouseX: number, mouseY: number, keyFlags: number) {
      const mx = uint16(mouseX);
      let selectedAny = 0;
      const edx0 = this.allyWindow;
      if (edx0 !== 0) {
        // reads only the low 16 bits of both
        edx0.handleMouseUp(mx, mouseY);
        return 0;
      }
      if (this.messageSendWindow !== 0) {
        this.messageSendWindow.handleMouseUp(mx, mouseY);
        return 0;
      }
      if (this.rankWindow !== 0) {
        return 0;
      }
      if (this.infoWindow !== 0) {
        return 0;
      }
      if (this.moneyWindow !== 0) {
        this.moneyWindow.handleMouseUp(mx, mouseY);
        return 0;
      }
      if (this.isSyncWindowShown !== 0) {
        return 0;
      }
      if (this.isBannerShown !== 0) {
        return 0;
      }
      if (this.activeSlider > -1) {
        let ebx = (mx - SLIDERS[0].left) | 0;
        if (ebx < 0) {
          ebx = 0;
        }
        const sliderMax = (SLIDERS[0].right - SLIDERS[0].left) | 0;
        if (sliderMax < ebx) {
          ebx = sliderMax;
        }
        this.sliderValues[this.activeSlider] = ebx;
        this.rebalanceSliders(this.activeSlider, 1);
        this.activeSlider = -1;
      }
      let edx = this.mapViewLeft;
      // inside the view rectangle?
      let inView = false;
      if (!(mx < edx)) {
        edx = (edx + this.mapViewWidth) | 0;
        if (!(edx <= mx)) {
          const y = uint16(mouseY);
          let eax = this.mapViewTop;
          if (!(y < eax)) {
            eax = (eax + this.mapViewHeight) | 0;
            if (eax > y) {
              inView = true;
            }
          }
        }
      }
      if (!inView) {
        if (this.rubberBandState !== 2) {
          this.rubberBandState = 0;
          return 0;
        }
      }
      const state = this.rubberBandState;
      if (state === 1) {
        let ebx = this.findObjectAtScreen(mx, uint16(mouseY), 0);
        if (ebx !== 0) {
          let edi = 0;
          const firstSel = this.selectionList.seek(4, 0);
          if (firstSel === 0) {
            edi = 1;
          } else if (firstSel.isMobileObject() !== 0) {
            const t = firstSel.getOwner();
            if (t === this.world.getLocalPlayer()) {
              edi = 1;
            }
          }
          if (edi !== 0 && ebx.isMobileObject() !== 0) {
            const t = ebx.getOwner();
            if (t === this.world.getLocalPlayer()) {
              edi = 1;
            } else {
              edi = 0;
            }
          } else {
            edi = 0;
          }
          if (ebx.getKind() === 2 || ebx.getKind() === 3) {
            edi = 0;
            ebx = 0;
          }
          if ((keyFlags & 4) !== 0 && edi !== 0) {
            this.toggleObjectSelection(ebx);
          } else {
            this.selectOnly(ebx);
          }
        }
        this.rubberBandState = 0;
        return 0;
      }
      if (state !== 2) {
        this.rubberBandState = 0;
        return 0;
      }
      // rubber-band end point, clamped to the view rectangle
      this.rubberBandEndX = mx;
      if (mx < this.mapViewLeft) {
        this.rubberBandEndX = this.mapViewLeft;
      }
      {
        const eax = (this.mapViewLeft + this.mapViewWidth) | 0;
        if (eax < this.rubberBandEndX) {
          this.rubberBandEndX = eax;
        }
      }
      {
        const eax = uint16(mouseY);
        this.rubberBandEndY = eax;
        if (eax < this.mapViewTop) {
          this.rubberBandEndY = this.mapViewTop;
        }
      }
      {
        const eax = (this.mapViewTop + this.mapViewHeight) | 0;
        if (eax < this.rubberBandEndY) {
          this.rubberBandEndY = eax;
        }
      }
      {
        const eax = this.rubberBandStartX;
        const c = this.rubberBandEndX;
        if (eax > c) {
          this.rubberBandStartX = c;
          this.rubberBandEndX = eax;
        }
      }
      {
        const eax = this.rubberBandStartY;
        const c = this.rubberBandEndY;
        if (eax > c) {
          this.rubberBandStartY = c;
          this.rubberBandEndY = eax;
        }
      }
      // convert from screen to map coordinates (+ scroll - view origin)
      this.rubberBandStartX = (this.rubberBandStartX + ((this.scrollX - this.mapViewLeft) | 0)) | 0;
      this.rubberBandEndX = (this.rubberBandEndX + ((this.scrollX - this.mapViewLeft) | 0)) | 0;
      this.rubberBandStartY = (this.rubberBandStartY + ((this.scrollY - this.mapViewTop) | 0)) | 0;
      this.rubberBandEndY = (this.rubberBandEndY + ((this.scrollY - this.mapViewTop) | 0)) | 0;
      const edi = this.world.getCategoryList(3);
      let ebx = edi.seek(4, 0);
      if (ebx !== 0) {
        const screenY = localRef(0);                       // written by cellToScreen before it is read
        const screenX = localRef(0);                       // written by cellToScreen before it is read
        do {
          const eax = ebx.getPosition();
          this.cellToScreen(eax, screenX, screenY);
          if (this.rubberBandStartX < screenX.get()
              && this.rubberBandEndX > screenX.get()
              && this.rubberBandStartY < screenY.get()
              && ((ebx.getPickHeight() + this.rubberBandEndY) | 0) > screenY.get()
              && ebx.getUnitType() !== 7) {
            if (selectedAny !== 0) {
              this.toggleObjectSelection(ebx);
            } else {
              selectedAny = 1;
              this.selectOnly(ebx);
            }
          }
          ebx = edi.seek(5, 0);
        } while (ebx !== 0);
      }
      this.rubberBandState = 0;
      return 0;
    }

    // Original: sub_413a04 at 0x413a04
    // Only the low 16 bits of mouseX/mouseY are used.
    // Mouse move: forwards to an open sub-window, else updates the menu hover zone (hoveredMenuButton), the hovered
    // HUD button (tooltipButtonIndex), the rubber band and the edge-scroll directions.
    // The only caller ignores the result; the port returns what the original leaves.
    /** Mouse move: updates cursor zone, hovered button, rubber band and edge-scroll flags. */
    onMouseMove(mouseX: number, mouseY: number) {
      const mx = uint16(mouseX);
      const ecx0 = this.infoWindow;
      if (ecx0 !== 0) {
        return ecx0.updateHoveredButton(mx, mouseY);
      }
      if (this.allyWindow !== 0) {
        return this.allyWindow.handleMouseMove(mx, mouseY);
      }
      if (this.messageSendWindow !== 0) {
        return this.messageSendWindow.handleMouseMove(mx, mouseY);
      }
      if (this.rankWindow !== 0) {
        return this.rankWindow.handleMouseMove(mx, mouseY);
      }
      if (this.moneyWindow !== 0) {
        return this.moneyWindow.handleMouseMove(mx, mouseY);
      }
      if (this.hoveredMenuButton > -1) {
        this.hoveredMenuButton = 0;
        const y = uint16(mouseY);
        // zone 1 = allies (inclusive bounds, signed)
        if (!(mx < MENU_ITEMS.allies.left) && !(mx > MENU_ITEMS.allies.right)
            && !(y < MENU_ITEMS.allies.top) && !(y > MENU_ITEMS.allies.bottom)) {
          this.hoveredMenuButton = 1;
        }
        // zone 2 = message
        if (!(mx < MENU_ITEMS.message.left) && !(mx > MENU_ITEMS.message.right)
            && !(y < MENU_ITEMS.message.top) && !(y > MENU_ITEMS.message.bottom)) {
          this.hoveredMenuButton = 2;
        }
        // zone 3 = rank
        if (!(mx < MENU_ITEMS.rank.left) && !(mx > MENU_ITEMS.rank.right)
            && !(y < MENU_ITEMS.rank.top) && !(y > MENU_ITEMS.rank.bottom)) {
          this.hoveredMenuButton = 3;
        }
        // zone 4 = money
        if (!(mx < MENU_ITEMS.money.left) && !(mx > MENU_ITEMS.money.right)
            && !(y < MENU_ITEMS.money.top) && !(y > MENU_ITEMS.money.bottom)) {
          this.hoveredMenuButton = 4;
        }
        // zone 5 = help
        if (!(mx < MENU_ITEMS.help.left) && !(mx > MENU_ITEMS.help.right)
            && !(y < MENU_ITEMS.help.top) && !(y > MENU_ITEMS.help.bottom)) {
          this.hoveredMenuButton = 5;
        }
        // zone 6 = restart
        if (!(mx < MENU_ITEMS.restart.left) && !(mx > MENU_ITEMS.restart.right)
            && !(y < MENU_ITEMS.restart.top) && !(y > MENU_ITEMS.restart.bottom)) {
          this.hoveredMenuButton = 6;
        }
        // zone 7 = quit
        if (!(mx < MENU_ITEMS.quit.left) && !(mx > MENU_ITEMS.quit.right)
            && !(y < MENU_ITEMS.quit.top) && !(y > MENU_ITEMS.quit.bottom)) {
          this.hoveredMenuButton = 7;
        }
      }
      if (this.isSyncWindowShown !== 0 || this.isBannerShown !== 0) {
        return; // the original returns a stale value here
      }
      let eax;
      this.tooltipButtonIndex = -1;
      const cursorY = uint16(mouseY);
      let ebx = 0;
      do {
        eax = this.hudButtons[ebx].containsPoint(this.sprites, mx, cursorY, 0);
        if (eax !== 0) {
          this.tooltipButtonIndex = ebx;
        }
        ebx = (ebx + 1) | 0;
      } while (ult(ebx, 6));
      ebx = 6;
      // the small buttons, elements 6..17
      const cursorY2 = uint16(mouseY);
      do {
        eax = this.hudButtons[ebx].containsPoint(this.sprites, mx, cursorY2, 0);
        if (eax !== 0) {
          this.tooltipButtonIndex = ebx;
        }
        ebx = (ebx + 1) | 0;
      } while (ult(ebx, 0x12));
      if (this.activeSlider > -1) {
        ebx = (mx - SLIDERS[0].left) | 0;
        if (ebx < 0) {
          ebx = 0;
        }
        const c = (SLIDERS[0].right - SLIDERS[0].left) | 0;
        if (c < ebx) {
          ebx = c;
        }
        this.sliderValues[this.activeSlider] = ebx;
        eax = this.rebalanceSliders(this.activeSlider, 1);
      }
      let edx = this.mapViewLeft;
      // inside the view rectangle?
      let inView = false;
      if (!(mx < edx)) {
        edx = (edx + this.mapViewWidth) | 0;
        if (!(edx <= mx)) {
          edx = uint16(mouseY);
          eax = this.mapViewTop;
          if (!(edx < eax)) {
            eax = (eax + this.mapViewHeight) | 0;
            if (!(eax <= edx)) {
              inView = true;
            }
          }
        }
      }
      if (inView) {
        // (the original subtracts y from the x end point here; ported as written)
        ebx = (this.rubberBandEndX - uint16(mouseY)) | 0;
        eax = (this.rubberBandStartX - mx) | 0;
        if (eax < 0) {
          eax = (-eax) | 0;
        }
        if (ebx < 0) {
          ebx = (-ebx) | 0;
        }
        if (this.rubberBandState > 0 && eax > 5 && ebx > 5) {
          this.rubberBandState = 2;
          this.rubberBandEndX = mx;
          this.rubberBandEndY = uint16(mouseY);
        }
      } else {
        if (this.rubberBandState === 2) {
          this.rubberBandEndX = mx;
          if (mx < this.mapViewLeft) {
            this.rubberBandEndX = this.mapViewLeft;
          }
          {
            const c = (this.mapViewLeft + this.mapViewWidth) | 0;
            if (c < this.rubberBandEndX) {
              this.rubberBandEndX = c;
            }
          }
          {
            const c = uint16(mouseY);
            this.rubberBandEndY = c;
            if (c < this.mapViewTop) {
              this.rubberBandEndY = this.mapViewTop;
            }
          }
          {
            const c = (this.mapViewTop + this.mapViewHeight) | 0;
            if (c < this.rubberBandEndY) {
              this.rubberBandEndY = c;
            }
          }
        } else {
          this.rubberBandState = 0;
        }
      }
      this.edgeScrollDirX = -1;
      this.edgeScrollDirY = -1;
      if (!(mx > 1)) {
        this.edgeScrollDirX = 0;
      } else if (!(mx < 0x31e)) {
        this.edgeScrollDirX = 1;
      }
      if (!(uint16(mouseY) > 1)) {
        this.edgeScrollDirY = 0;
      } else if (!(uint16(mouseY) < 0x256)) {
        this.edgeScrollDirY = 1;
      }
      return eax;
    }

    // Original: sub_413ea2 at 0x413ea2
    // Only the low 16 bits of mouseX/mouseY are used.
    // Right-button press: when no sub-window is open, orders the selected units to the clicked target (an object
    // hit in the map view, or a map cell clicked on the minimap rectangle).
    // The only caller ignores the result; the port returns what the original leaves.
    /** Right-click: orders the selected units to the clicked map object or minimap cell. */
    onRightButtonDown(mouseX: number, mouseY: number) {
      let shiftHeld = 0;
      let retVal = GetKeyState(0x10);
      retVal = int16(retVal) >>> 16;
      if (uint16(retVal) !== 0) {
        shiftHeld = 1;
      }
      // any sub-window open: return
      if (this.infoWindow !== 0) return retVal;
      if (this.allyWindow !== 0) return retVal;
      if (this.messageSendWindow !== 0) return retVal;
      if (this.rankWindow !== 0) return retVal;
      if (this.isSyncWindowShown !== 0) return retVal;
      if (this.isBannerShown !== 0) return retVal;
      if (this.moneyWindow !== 0) return retVal;
      retVal = uint16(mouseX);
      if (!(retVal < HUD.minimap.left) && !(retVal > HUD.minimap.right)
          && !(uint16(mouseY) < HUD.minimap.top) && uint16(mouseY) <= HUD.minimap.bottom) {
        // click on the minimap rectangle
        const rectLeft = HUD.minimap.left;
        const rectTop = HUD.minimap.top;
        const rectRight = HUD.minimap.right;
        const rectBottom = HUD.minimap.bottom;
        const big = int16(this.world.getMapWidth()) > 0x64;
        let cellX;                                         // target cell x
        let cellY;                                         // target cell y
        let esi;
        let mapSpan;
        if (!big) {
          mapSpan = int16(this.world.getMapWidth());
          mapSpan = (mapSpan + int16(this.world.getMapHeight())) | 0;
          const marginX = ((((rectRight - rectLeft) | 0) - mapSpan) | 0) / 2 | 0;
          esi = uint16(mouseY);
          retVal = ((((((rectBottom - rectTop) | 0) - mapSpan) | 0) / 2 | 0) + rectTop) | 0;
          esi = (esi - retVal) | 0;
          const relX = (uint16(mouseX) - ((marginX + rectLeft) | 0)) | 0;
          if (relX >= mapSpan) return retVal;
          if (esi >= mapSpan) return retVal;
          if (int16(this.world.getMapHeight()) > esi) {
            let c = (int16(this.world.getMapHeight()) - esi) | 0;
            c = (((relX - c) | 0) / 2) | 0;
            retVal = (esi - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          } else {
            const overflow = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
            const t = this.world.getMapHeight();
            const c = (((relX - overflow) | 0) / 2) | 0;
            // UNVERIFIED: in the original the upper 16 bits of the getMapHeight result are garbage (half of the world
            // pointer); only the low 16 bits are stored below, but the value returned on the following early exits keeps
            // those upper bits, which cannot be represented.
            retVal = (t - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          }
        } else {
          mapSpan = int16(this.world.getMapWidth());
          const marginX = ((((rectRight - rectLeft) | 0) - mapSpan) | 0) / 2 | 0;
          esi = uint16(mouseY);
          retVal = ((((((rectBottom - rectTop) | 0) - mapSpan) | 0) / 2 | 0) + rectTop) | 0;
          esi = (esi - retVal) | 0;
          let relX = (uint16(mouseX) - ((marginX + rectLeft) | 0)) | 0;
          if (relX >= mapSpan) return retVal;
          if (esi >= mapSpan) return retVal;
          relX = (relX + relX) | 0;
          esi = (esi + esi) | 0;
          if (int16(this.world.getMapHeight()) > esi) {
            let c = (int16(this.world.getMapHeight()) - esi) | 0;
            c = (((relX - c) | 0) / 2) | 0;
            retVal = (esi - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          } else {
            const overflow = (esi - (int16(this.world.getMapHeight()) - 1)) | 0;
            const t = this.world.getMapHeight();
            const c = (((relX - overflow) | 0) / 2) | 0;
            // UNVERIFIED: same upper-16-bit garbage as above.
            retVal = (t - c) | 0;
            cellY = int16(retVal);
            cellX = int16((esi - retVal) | 0);
          }
        }
        retVal = setLo16(retVal, cellX);
        if (cellX < 0) return retVal;
        if (cellY < 0) return retVal;
        retVal = this.world.getMapWidth();
        // UNVERIFIED: on this exit the upper 16 bits of the original's return value are garbage.
        if (int16(retVal) <= cellX) return retVal;
        retVal = this.world.getMapHeight();
        // UNVERIFIED: on this exit the upper 16 bits of the original's return value are garbage.
        if (int16(retVal) <= cellY) return retVal;
        esi = this.selectionList.seek(4, 0);
        if (esi !== 0) {
          if (esi.isMobileObject() !== 0) {
            const cell = this.world.getCellObjectId(pack16(cellX, cellY));
            this.markedObject = this.world.getObjectById(cell);
            this.markerAnimFrame = 0;
          }
        }
        if (esi === 0) {
          return 0;
        }
        do {
          const cell = this.world.getCellObjectId(pack16(cellX, cellY));
          const target = this.world.getObjectById(cell);
          esi.issueOrderOnTarget(target, shiftHeld);
          esi = this.selectionList.seek(5, 0);
        } while (esi !== 0);
        return 0;
      }
      // inside the view rectangle? (signed)
      let ecx = this.mapViewLeft;
      if (retVal < ecx) return retVal;
      ecx = (ecx + this.mapViewWidth) | 0;
      if (ecx <= retVal) return retVal;
      ecx = uint16(mouseY);
      let edx = this.mapViewTop;
      if (ecx < edx) return retVal;
      edx = (edx + this.mapViewHeight) | 0;
      if (edx <= ecx) return retVal;
      if (int16(this.armedButtonIndex) !== -1) return retVal;
      const clickedObj = this.findObjectAtScreen(retVal, uint16(mouseY), 0);
      if (clickedObj === 0) {
        return 0;
      }
      let esi = this.selectionList.seek(4, 0);
      if (esi !== 0) {
        if (esi.isMobileObject() !== 0) {
          this.markedObject = clickedObj;
          this.markerAnimFrame = 0;
        }
      }
      if (esi === 0) {
        return 0;
      }
      do {
        esi.issueOrderOnTarget(clickedObj, shiftHeld);
        esi = this.selectionList.seek(5, 0);
      } while (esi !== 0);
      return 0;
    }

    // Original: sub_4143e8 at 0x4143e8
    // flags is tested in its low byte and in its second byte.
    /** On object-change message: drops it from selection/groups by flags and may notify the network. */
    handleObjectNotification(flags: any, object: any) {
      let retVal = flags;
      if ((retVal & 0x48) !== 0) {
        this.deselectObject(object);
        retVal = flags;
        if ((retVal & 8) !== 0) {
          let groupOffset = 0;                                  // byte offset into unitGroups
          do {
            const group = this.unitGroups[(groupOffset / 0x14) | 0];
            let obj = group.seek(4, 0);
            retVal = obj;
            if (obj !== 0) {
              do {
                if (obj === object) {
                  const groupIdx = (groupOffset / 0x14) | 0;
                  const hitGroup = this.unitGroups[groupIdx];
                  return hitGroup.removeCurrent();
                }
                obj = group.seek(5, 0);
                retVal = obj;
              } while (obj !== 0);
            }
            groupOffset = groupOffset + 0x14;
          } while (ult(groupOffset, 0xc8));
        }
      }
      if ((byteN(flags, 1) & 0x10) !== 0) {
        this.notifyFlag910 = 1;
        retVal = G.data_477994.getCommObject();
        const obj = retVal;
        if (obj !== 0) {
          const r = object.getPlayerNumber();
          retVal = obj.vt3c(r);
        }
      }
      return retVal;
    }

    // Original: sub_4144e2 at 0x4144e2
    /** Removes the object from the selection list if present, resetting state when it becomes empty. */
    deselectObject(object: CCharacter) {
      const selList = this.selectionList;
      let item = selList.seek(4, 0);
      if (item !== 0 && object !== item) {
        do {
          item = selList.seek(5, 0);
        } while (item !== 0 && object !== item);
      }
      if (item === 0) {
        return 0;                                         // the last list call's result
      }
      object.setSelected(0);
      this.selectionList.removeCurrent();
      // selection count
      const count = this.selectionList.field_0x4.getCount();
      if (int16(count) >= 1) {
        return count;
      }
      this.armedButtonIndex = -1;
      return G.data_477994.setCursor(0);
    }

    // Original: sub_414683 at 0x414683
    // Forwards commandCode, spriteIndex, text and hotkey to setCommand of the HUD button.
    /** Sets command, sprite, tooltip text and hotkey of HUD button buttonIndex (0..17). */
    setHudButton(commandCode: number, buttonIndex: number, spriteIndex: number, text: any, hotkey: number) {
      const btnIndex = buttonIndex | 0;
      if (btnIndex < 6) {
        // UNVERIFIED: a negative index addresses memory before hudButtons in the original (not representable; the
        // element lookup below yields undefined and the call throws).
        this.hudButtons[btnIndex].setCommand(commandCode, spriteIndex, text, hotkey);
      }
      if (btnIndex > 5 && btnIndex < 0x12) {
        this.hudButtons[btnIndex].setCommand(commandCode, spriteIndex, text, hotkey);
      }
      return; // the original returns a stale value here
    }

    // Original: sub_4146e0 at 0x4146e0
    // Also resets selectedGroupNumber to -1.
    /** Empties the selection list (deselecting each object), then selects the object alone if non-null. */
    selectOnly(object: CMapObject | 0) {
      const selection = this.selectionList;
      let retVal = selection.seek(4, 0);
      let obj = retVal;
      if (obj !== 0) {
        do {
          obj.setSelected(0);
          selection.removeCurrent();
          retVal = selection.seek(4, 0);
          obj = retVal;
        } while (obj !== 0);
      }
      if (object !== 0) {
        object.setSelected(1);
        retVal = this.selectionList.insert(8, object);
      }
      this.selectedGroupNumber = -1;
      return retVal;
    }

    // Original: sub_414760 at 0x414760
    // mode != 0 creates a tip window for the current episode, otherwise a plain info window. Deletes the window
    // again if opening it fails. No return value.
    /** Creates and initialises the info window unless one exists; deletes it if init fails. */
    openInfoWindow(mode: number) {
      if (this.infoWindow !== 0) {
        return; // the original returns a stale value here
      }
      if (mode !== 0) {
        let wnd = new CInfoWindow();
        const t = G.data_477994.getConfig();
        const episode = t.getCurrentEpisode();
        const s_a0 = EPISODE_TIP_INDEX[episode];
        const str = G.data_4a0cc0.getString(5, 0x55);
        wnd = wnd.initTipWindow(str, 1, s_a0);
        this.infoWindow = wnd;
      } else {
        let wnd = new CInfoWindow();
        const str = G.data_4a0cc0.getString(5, 0x55);
        wnd = wnd.initInfoWindow(str, 1);
        this.infoWindow = wnd;
      }
      if (this.infoWindow !== 0) {
        const s = G.data_477994.getDirectDraw();
        if (this.infoWindow.openInfoWindow(s) !== 0) {
          return; // the original returns a stale value here
        }
      }
      const oldWnd = this.infoWindow;
      if (oldWnd !== 0) {
        if (oldWnd !== 0) {
          oldWnd.releaseSurface();
          crtOperatorDelete(this.infoWindow);
        }
      }
      this.infoWindow = 0;
      return; // the original returns a stale value here
    }

    // Original: sub_414a30 at 0x414a30
    // cell is packed (x low 16 bits, y high 16 bits). Cell -> screen projection.
    /** Projects a packed map cell to screen coordinates written into outX/outY. */
    cellToScreen(cell: number, outX: Ref, outY: Ref) {
      let coord = int16(this.world.getHalfMapWidth());
      coord = Math.imul(coord, TILE.stepX);
      const cellX = int16(cell);
      let term = Math.imul(cellX, TILE.halfWidth);
      coord = (coord + term) | 0;
      const cellY = highInt16(cell);
      term = Math.imul(cellY, TILE.halfWidth);
      coord = (coord - term) | 0;
      outX.set(coord);
      coord = cellX + cellY;
      coord = Math.imul(coord, TILE.halfHeight);
      coord = (coord + TILE.height) | 0;
      outY.set(coord);
      return coord;
    }

    // Original: sub_414a94 at 0x414a94
    // Screen -> cell projection. outCell receives a packed cell (x low 16 bits, y high 16 bits).
    /** Projects a screen point to a packed map cell written into outCell. */
    screenToCell(screenX: number, screenY: number, outCell: Ref) {
      let acc = int16(this.world.getHalfMapWidth());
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
      outCell.set(setHi16(outCell.get(), acc));
      acc = int16(acc);
      acc = Math.imul(acc, TILE.height);
      const push2 = acc;
      acc = int16(this.world.getHalfMapWidth());
      acc = Math.imul(acc, TILE.stepX);
      diff = screenX;
      diff = (diff - acc) | 0;
      acc = push2;
      acc = (acc + diff) | 0;
      acc = (acc + TILE.halfHeight) | 0;
      acc = idiv32(acc, TILE.height, 0x414b01);
      outCell.set(setLo16(outCell.get(), acc));
      return acc;
    }

    // Original: sub_408df0 at 0x408df0
    /** Copies the banner text into bannerText and sets the banner-visible flag. */
    setBannerText(text: any) {
      // UNVERIFIED: the original can overflow bannerText (char[0x50]) here (unbounded strcpy).
      strcpy(this.bannerText, text);
      this.isBannerShown = 1;
      return this;
    }

    // Original: sub_40f2b7 at 0x40f2b7
    // With no textEntryWidget and cancel == 0 it creates and shows the text-entry CTextWidget; otherwise it closes
    // the widget and, when cancel == 0 and the text is not empty, sends the text as CPacket(s) through the comm
    // object. textEntryMode selects the recipients.
    /** Opens the chat widget, or closes it and sends the typed text as chat packet(s) unless cancelled. */
    toggleChatEntry(cancel: any) {
        const comm = G.data_477994.getCommObject();
        if (comm === 0) {
            return 0;
        }

        if (this.textEntryWidget === 0) {
            if (cancel !== 0) {
                return fieldPtr(this, 0x93c);
            }
            let ebx = new CTextWidget().initTextWidget();
            this.textEntryWidget = ebx;
            if (ebx === 0) {
                return fieldPtr(this, 0x93c);
            }
            ebx.initLayout(0x65, 0x56, (HUD.minimap.top - 0x1e) | 0, 0x26c, 3, 0xa);
            this.textEntryWidget.setFocused(1);
            G.data_477994.setFocusedWidget(this.textEntryWidget);
            this.textEntryMode = 0;
            return this;
        }

        G.data_477994.setFocusedWidget(0);
        const text = this.textEntryWidget.getText();
        // char buffer for sprintf (0x78 bytes in the original stack frame)
        const msgBuffer = new Int8Array(0x78);
        let packet: any = 0;                                            // set on every path below before it is read
        if (cancel === 0 && cbyte(text, 0) !== 0) {
            if (!(int16(this.textEntryMode) > 0)) {
                let ebx = new CPacket().initPacket();
                packet = ebx;
                if (ebx !== 0) {
                    ebx.writeChatMessage(G.data_477994.getConfig().getPlayerName(), text);
                    if (comm.sendPacket(ebx) === 0) {
                        if (packet !== 0) {
                            packet.destroy(1);
                        }
                    }
                }
            } else {
                sprintf(msgBuffer, 0x476f90, int16(this.textEntryMode), text);
                let chatPacket = new CPacket().initPacket();
                packet = chatPacket;
                if (chatPacket !== 0) {
                    chatPacket.writeTargetedChatMessage(G.data_477994.getConfig().getPlayerName(), msgBuffer);
                    const players = this.world.getCategoryList(2);
                    let ebx: any = players.seek(4, 0);
                    if (ebx !== 0) {
                        do {
                            let esi2: any = 0;
                            const mode = int16(this.textEntryMode);
                            if (mode === 0) {
                                if ((ebx.getMessageGroup() & 0xffff) === 0) {
                                    esi2 = 1;
                                }
                            } else if (mode === 9) {
                                if ((ebx.getMessageGroup() & 0xffff) === 1 && ebx.isAlive() !== 0) {
                                    esi2 = 1;
                                }
                            } else if (mode === 0xb) {
                                if ((ebx.getMessageGroup() & 0xffff) === 2 && ebx.isAlive() !== 0) {
                                    esi2 = 1;
                                }
                            } else if (mode === 0xc) {
                                if ((ebx.getMessageGroup() & 0xffff) === 3 && ebx.isAlive() !== 0) {
                                    esi2 = 1;
                                }
                            }
                            if (this.world.getLocalPlayer() === ebx) {
                                esi2 = 1;
                            }
                            if (esi2 !== 0 && packet.appendChatRecipientId(ebx.getPlayerNumber()) === 0) {
                                let cont = 0;                   // 1 = continue with the next player
                                if (comm.sendPacket(packet) !== 0) {
                                    let esi3 = new CPacket().initPacket();
                                    packet = esi3;
                                    if (packet === 0) {
                                        // same cleanup as at the end
                                        const p = this.textEntryWidget;
                                        if (p !== 0) {
                                            p.destructTextBox();
                                            crtOperatorDelete(this.textEntryWidget);
                                        }
                                        this.textEntryWidget = 0;
                                        this.textEntryMode = -1;
                                        return this;
                                    }
                                    esi3.writeTargetedChatMessage(G.data_477994.getConfig().getPlayerName(), msgBuffer);
                                    if (esi3.appendChatRecipientId(ebx.getPlayerNumber()) !== 0) {
                                        cont = 1;
                                    }
                                }
                                if (!cont) {
                                    if (packet !== 0) {
                                        packet.destroy(1);
                                    }
                                    const p = this.textEntryWidget;
                                    if (p !== 0) {
                                        p.destructTextBox();
                                        crtOperatorDelete(this.textEntryWidget);
                                    }
                                    this.textEntryWidget = 0;
                                    this.textEntryMode = -1;
                                    return this;
                                }
                            }
                            ebx = players.seek(5, 0);
                        } while (ebx !== 0);
                    }
                    if (packet !== 0 && comm.sendPacket(packet) === 0) {
                        if (packet !== 0) {
                            packet.destroy(1);
                        }
                    }
                }
            }
        }

        const p = this.textEntryWidget;
        if (p !== 0) {
            p.destructTextBox();
            crtOperatorDelete(this.textEntryWidget);
        }
        this.textEntryWidget = 0;
        this.textEntryMode = -1;
        return this;
    }

    // Original: sub_410080 at 0x410080
    // Splits the message into sender and text; on success formats "%s: %s" and appends it as a kind-4
    // message with position (-1,-1) via addMessage. Returns 0 on failure or addMessage's result.
    /** Parses a chat packet into sender and text and appends "sender: text" to the message log. */
    addChatPacketMessage(packet: any) {
      // Stack char buffers, sized as in the original frame.
      const sender = new Int8Array(0x34);
      const chatText = new Int8Array(0x6c);
      const msgBuffer = new Int8Array(0x98);
      const localPlayer = this.world.getLocalPlayer();
      let res = localPlayer.getPlayerNumber();
      // UNVERIFIED: readTargetedChatMessage copies unbounded substrings into the two buffers (can overflow them).
      res = packet.readTargetedChatMessage(res, sender, chatText);
      if (res === 0) {
        return res;
      }
      res = -1;
      const posLo = res & 0xffff;
      const posHi = res & 0xffff;
      // UNVERIFIED: the original can overflow msgBuffer here (unbounded sprintf)
      sprintf(msgBuffer, 0x4770c2, sender, chatText);
      // packed posLo | posHi<<16
      res = this.addMessage(4, msgBuffer, pack16(posLo, posHi));
      return res;
    }

    // Original: sub_410ae5 at 0x410ae5
    // In network games with no text entry active (textEntryMode < 0), keys 9 / 0xb / 0xc open the text-entry
    // CTextWidget addressed to the first other live player of message group 1 / 2 / 3 (world list 2), and store
    // the key in textEntryMode.
    /** In network games opens the chat widget addressed to a player chosen by key 9/0xb/0xc. */
    openPrivateChatEntry(keyCode: any) {
      let retVal = G.data_477994.getCommObject();
      if (retVal === 0) {
        return retVal;
      }
      if (!(int16(this.textEntryMode) < 0)) {
        return retVal;
      }
      retVal = int16(keyCode);
      if (retVal === 9) {
        if (this.textEntryWidget !== 0) {
          return retVal;
        }

        const players = this.world.getCategoryList(2);
        let obj = players.seek(4, 0);
        retVal = obj;
        if (obj !== 0) {
          let found = false;
          retVal = obj.getMessageGroup();
          if ((retVal & 0xffff) === 1) {
            retVal = obj.isAlive();
            if (retVal !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              obj = players.seek(5, 0);
              retVal = obj;
              if (obj === 0) break;
              retVal = obj.getMessageGroup();
              if ((retVal & 0xffff) !== 1) continue;
              retVal = obj.isAlive();
              if (retVal !== 0) break;
            }
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        retVal = this.world.getLocalPlayer();
        if (retVal === obj) {
          for (;;) {
            obj = players.seek(5, 0);
            retVal = obj;
            if (obj === 0) break;
            retVal = obj.getMessageGroup();
            if ((retVal & 0xffff) !== 1) continue;
            retVal = obj.isAlive();
            if (retVal !== 0) break;
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        obj = new CTextWidget().initTextWidget();
        retVal = obj;
        this.textEntryWidget = obj;
        if (obj === 0) {
          return retVal;                                       // operator new / ctor result
        }

        obj.initLayout(0x5f, 0x64, (HUD.minimap.top + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);
        retVal = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 9;
        return retVal;
      } else if (retVal === 0xb) {
        if (this.textEntryWidget !== 0) {
          return retVal;
        }

        const players = this.world.getCategoryList(2);
        let obj = players.seek(4, 0);
        retVal = obj;
        if (obj !== 0) {
          let found = false;
          retVal = obj.getMessageGroup();
          if ((retVal & 0xffff) === 2) {
            retVal = obj.isAlive();
            if (retVal !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              obj = players.seek(5, 0);
              retVal = obj;
              if (obj === 0) break;
              retVal = obj.getMessageGroup();
              if ((retVal & 0xffff) !== 2) continue;
              retVal = obj.isAlive();
              if (retVal !== 0) break;
            }
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        retVal = this.world.getLocalPlayer();
        if (retVal === obj) {
          for (;;) {
            obj = players.seek(5, 0);
            retVal = obj;
            if (obj === 0) break;
            retVal = obj.getMessageGroup();
            if ((retVal & 0xffff) !== 2) continue;
            retVal = obj.isAlive();
            if (retVal !== 0) break;
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        obj = new CTextWidget().initTextWidget();
        retVal = obj;
        this.textEntryWidget = obj;
        if (obj === 0) {
          return retVal;                                       // operator new / ctor result
        }

        obj.initLayout(0x5f, 0x69, (HUD.minimap.top + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);
        retVal = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0xb;
        return retVal;
      } else if (retVal === 0xc) {
        if (this.textEntryWidget !== 0) {
          return retVal;
        }

        const players = this.world.getCategoryList(2);
        let obj = players.seek(4, 0);
        retVal = obj;
        if (obj !== 0) {
          let found = false;
          retVal = obj.getMessageGroup();
          if ((retVal & 0xffff) === 3) {
            retVal = obj.isAlive();
            if (retVal !== 0) found = true;
          }
          if (!found) {
            for (;;) {
              obj = players.seek(5, 0);
              retVal = obj;
              if (obj === 0) break;
              retVal = obj.getMessageGroup();
              if ((retVal & 0xffff) !== 3) continue;
              retVal = obj.isAlive();
              if (retVal !== 0) break;
            }
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        retVal = this.world.getLocalPlayer();
        if (retVal === obj) {
          for (;;) {
            obj = players.seek(5, 0);
            retVal = obj;
            if (obj === 0) break;
            retVal = obj.getMessageGroup();
            if ((retVal & 0xffff) !== 3) continue;
            retVal = obj.isAlive();
            if (retVal !== 0) break;
          }
        }
        if (obj === 0) {
          return retVal;                                       // the list call result
        }

        obj = new CTextWidget().initTextWidget();
        retVal = obj;
        this.textEntryWidget = obj;
        if (obj === 0) {
          return retVal;                                       // operator new / ctor result
        }

        obj.initLayout(0x5f, 0x69, (HUD.minimap.top + -0x1e) | 0, 0x26c, 3, 0xa);
        this.textEntryWidget.setFocused(1);
        retVal = G.data_477994.setFocusedWidget(this.textEntryWidget);
        this.textEntryMode = 0xc;
        return retVal;                                         // the setFocusedWidget result
      }
      return retVal;                                         // no case matched
    }

    // Original: sub_410ec3 at 0x410ec3
    // Only the low 16 bits of keyCode are used; unused1 is never read. The only caller ignores the result; the
    // port returns what the original leaves at each exit.
    /** Keyboard command handler for the game screen (hotkeys, groups, scrolling, chat). */
    onKeyDown(keyCode: any, unused1: any) {
      let eax;
      let ecx;
      let obj;
      let ebx;
      const localPlayer = this.world.getLocalPlayer();
      eax = this;
      if (this.infoWindow !== 0) {
        return eax;
      }
      if (this.allyWindow !== 0) {
        return eax;
      }
      if (this.messageSendWindow !== 0) {
        return eax;
      }
      if (this.textEntryWidget !== 0) {
        return eax;
      }
      if (this.moneyWindow !== 0) {
        return eax;
      }
      if (this.isSyncWindowShown !== 0) {
        return eax;
      }
      if (this.isBannerShown !== 0) {
        return eax;
      }
      ebx = (keyCode & 0xffff) - 0x30;
      if (ugt(ebx, 0x44)) {
        return eax;
      }
      switch (KEY_HANDLERS[ebx]) {
        case 0x410f60: {                                    // 'H' / 'h'
          // world list 4
          ebx = this.world.getCategoryList(4);
          obj = ebx.seek(4, 0);
          eax = obj;
          if (obj !== 0) {
            eax = obj.getKind();
            if (eax !== 9) {
              do {
                obj = ebx.seek(5, 0);
                eax = obj;
                if (obj === 0) {
                  break;
                }
                eax = obj.getKind();
              } while (eax !== 9);
            }
          }
          if (obj === 0) {
            return eax;
          }
          eax = obj.getPosition();
          eax = this.centerViewOnCell(eax);
          playGameSound(0, 0);
          return eax;
        }
        case 0x410fd7: {                                    // 'T' / 't': recruit slot 0
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[6].hasCommand();
          const btnT = this.hudButtons[6];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 0;
            eax = this.hudButtons[6].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnT.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[6].setPressed(1);
          return eax;
        }
        case 0x411060: {                                    // 'P' / 'p': recruit slot 1
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[7].hasCommand();
          const btnP = this.hudButtons[7];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 1;
            eax = this.hudButtons[7].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnP.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[7].setPressed(1);
          return eax;
        }
        case 0x4110e9: {                                    // 'M' / 'm': Ctrl → message window, else recruit slot 2
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const msgSlot = ref(this, 'field_0xa14');
            eax = msgSlot;                                       // the slot address
            if (msgSlot.get() !== 0) {
              return eax;
            }
            let newWin = new CMessageSendWindow().initMessSend(this.world);
            msgSlot.set(newWin);
            eax = msgSlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = msgSlot.get().openWindow(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldMsgWin = msgSlot.get();
            eax = msgSlot;
            if (oldMsgWin !== 0) {
              oldMsgWin.destroyMessSend();
              eax = crtOperatorDelete(msgSlot.get());
            }
            msgSlot.set(0);
            eax = msgSlot;
            return eax;
          }
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[8].hasCommand();
          const btnM = this.hudButtons[8];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 2;
            eax = this.hudButtons[8].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnM.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[8].setPressed(1);
          return eax;
        }
        case 0x411186: {                                    // 'S' / 's': recruit slot 4
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[10].hasCommand();
          const btnS = this.hudButtons[10];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 4;
            eax = this.hudButtons[10].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnS.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[10].setPressed(1);
          return eax;
        }
        case 0x41120e: {                                    // 'B' / 'b': recruit slot 3
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[9].hasCommand();
          const btnB = this.hudButtons[9];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 3;
            eax = this.hudButtons[9].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnB.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[9].setPressed(1);
          return eax;
        }
        case 0x411296: {                                    // 'K' / 'k': recruit slot 6
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[12].hasCommand();
          const btnK = this.hudButtons[12];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 6;
            eax = this.hudButtons[12].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnK.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[12].setPressed(1);
          return eax;
        }
        case 0x41131e: {                                    // 'L' / 'l': recruit slot 5
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[11].hasCommand();
          const btnL = this.hudButtons[11];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 5;
            eax = this.hudButtons[11].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnL.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[11].setPressed(1);
          return eax;
        }
        case 0x4113a6: {                                    // 'C' / 'c': recruit slot 7
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[13].hasCommand();
          const btnC = this.hudButtons[13];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 7;
            eax = this.hudButtons[13].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnC.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[13].setPressed(1);
          return eax;
        }
        case 0x41142e: {                                    // 'I' / 'i': Ctrl → rank window, else recruit slot 8
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const rankSlot = ref(this, 'field_0xa20');
            eax = rankSlot;                                       // the slot address
            if (rankSlot.get() !== 0) {
              return eax;
            }
            let newWin = new CRankWindow().initGameRank(this.world);
            rankSlot.set(newWin);
            eax = rankSlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = rankSlot.get().openScreen(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldRankWin = rankSlot.get();
            eax = rankSlot;
            if (oldRankWin !== 0) {
              oldRankWin.releaseSurface();
              eax = crtOperatorDelete(rankSlot.get());
            }
            rankSlot.set(0);
            eax = rankSlot;
            return eax;
          }
          eax = this;
          if (!(this.recruitButtonSlot < 0)) {
            return eax;
          }
          eax = this.hudButtons[14].hasCommand();
          const btnI = this.hudButtons[14];
          if (eax === 0) {
            return eax;
          }
          if (localPlayer !== 0) {
            this.recruitButtonSlot = 8;
            eax = this.hudButtons[14].getSpriteIndex();
            eax = (eax + 1) | 0;
            this.recruitIconSprite = eax;
            eax = btnI.getCommandCode();
            eax = localPlayer.orderRecruit(eax);
          }
          playGameSound(0, 0);
          eax = this.hudButtons[14].setPressed(1);
          return eax;
        }
        case 0x4114cb: {                                    // 'G' / 'g': Ctrl → money window, else large button 0
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const moneySlot = ref(this, 'field_0xae4');
            eax = moneySlot;                                       // the slot address
            if (moneySlot.get() !== 0) {
              return eax;
            }
            let newWin = new CMoneyWindow().initMoneyWin(this.world);
            moneySlot.set(newWin);
            eax = moneySlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = moneySlot.get().openWindow(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldMoneyWin = moneySlot.get();
            eax = moneySlot;
            if (oldMoneyWin !== 0) {
              oldMoneyWin.destroyMoneyWin();
              eax = crtOperatorDelete(moneySlot.get());
            }
            moneySlot.set(0);
            eax = moneySlot;
            return eax;
          }
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[0].hasCommand();
          const btnG = this.hudButtons[0];
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);
          btnG.setPressed(1);
          eax = btnG.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(1);
          return eax;
        }
        case 0x411594: {                                    // 'A' / 'a': Ctrl → ally window, else large button 1
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            const allySlot = ref(this, 'field_0x944');
            eax = allySlot;                                       // the slot address
            if (allySlot.get() !== 0) {
              return eax;
            }
            let newWin = new CAllyWindow().initAllyWin(this.world);
            allySlot.set(newWin);
            eax = allySlot;
            if (newWin === 0) {
              return eax;
            }
            eax = G.data_477994.getDirectDraw();
            eax = allySlot.get().openWindow(eax);
            if (eax !== 0) {
              return eax;
            }
            const oldAllyWin = allySlot.get();
            eax = allySlot;
            if (oldAllyWin !== 0) {
              oldAllyWin.destroyAllyWin();
              eax = crtOperatorDelete(allySlot.get());
            }
            allySlot.set(0);
            eax = allySlot;
            return eax;
          }
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[1].hasCommand();
          const btnA = this.hudButtons[1];
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);
          btnA.setPressed(1);
          eax = btnA.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(2);
          return eax;
        }
        case 0x411660: {                                    // 'E' / 'e': large button 2
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[2].hasCommand();
          const btnE = this.hudButtons[2];
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);
          btnE.setPressed(1);
          eax = btnE.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(3);
          return eax;
        }
        case 0x411717: {                                    // 'O' / 'o': large button 5
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[5].hasCommand();
          const btnO = this.hudButtons[5];
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);
          btnO.setPressed(1);
          eax = btnO.getCommandCode();
          this.armedButtonIndex = (eax << 16) >> 16;
          eax = G.data_477994.setCursor(1);
          return eax;
        }
        case 0x4117ce: {                                    // 'D' / 'd': large button 4, issued to the unit directly
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isMobileObject();
          if (eax === 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = this.hudButtons[4].hasCommand();
          const btnD = this.hudButtons[4];
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);
          btnD.setPressed(1);
          eax = btnD.getCommandCode();
          eax = obj.issueCommand(eax);
          eax = G.data_477994.setCursor(0);
          return eax;
        }
        case 0x411883: {                                    // 'R' / 'r'
          // selection count
          eax = this.selectionList.field_0x4.getCount();
          if (uint16(eax) !== 1) {
            return eax;
          }
          obj = this.selectionList.seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.getKind();
          if (eax !== 0) {
            return eax;
          }
          eax = obj.getOwner();
          ecx = this.world.getLocalPlayer();
          if (eax !== ecx) {
            return eax;
          }
          eax = obj.getCurrentCommand();
          if (eax !== 0) {
            return eax;
          }
          eax = this.hudButtons[5].hasCommand();
          const btnR = this.hudButtons[5];
          if (eax === 0) {
            return eax;
          }
          playGameSound(0, 0);
          eax = btnR.getCommandCode();
          eax = obj.issueCommand(eax);
          return eax;
        }
        case 0x41194a: {                                    // '0'..'9': unit groups
          const groupIdx = (keyCode & 0xffff) + -0x30;
          eax = GetKeyState(0x11);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            // Ctrl held: assign the selection to group groupIdx.
            obj = this.selectionList.seek(4, 0);
            eax = obj;
            if (obj === 0) {
              return eax;
            }
            eax = obj.isMobileObject();
            if (eax !== 0) {
              eax = obj.getOwner();
              ecx = this.world.getLocalPlayer();
              if (eax === ecx) {
                eax = obj.getUnitType();
                if (eax !== 7) {
                  playGameSound(0, 0);
                  const grp = this.unitGroups[groupIdx];
                  eax = grp.seek(4, 0);
                  if (eax !== 0) {
                    ebx = grp;
                    do {
                      grp.removeCurrent();
                      eax = ebx.seek(4, 0);
                    } while (eax !== 0);
                  }
                  if (obj !== 0) {
                    const groupRef = this.unitGroups[groupIdx];
                    const targetGroup = this.unitGroups[groupIdx];
                    const allGroups = this.unitGroups;
                    const selList = this.selectionList;
                    for (;;) {
                      targetGroup.insert(8, obj);
                      let gi = 0;
                      let groupOffset = 0;                       // byte offset gi*0x14
                      do {
                        if (gi !== groupIdx) {
                          const otherGroup = allGroups[(groupOffset / 0x14) | 0];
                          const otherGroup2 = this.unitGroups[(groupOffset / 0x14) | 0];
                          ebx = otherGroup.seek(4, 0);
                          if (ebx !== 0) {
                            for (;;) {
                              if (ebx === obj) {
                                otherGroup.removeCurrent();
                                ebx = 0;
                              } else {
                                ebx = otherGroup.seek(5, 0);
                              }
                              if (ebx === 0) {
                                break;
                              }
                            }
                          }
                        }
                        groupOffset = (groupOffset + 0x14) | 0;
                        gi = (gi + 1) | 0;
                      } while (ult(gi, 0xa));
                      obj = selList.seek(5, 0);
                      if (obj === 0) {
                        break;
                      }
                    }
                  }
                  eax = groupIdx;
                  this.selectedGroupNumber = eax;
                  return eax;
                }
              }
            }
            eax = obj.isStaticObject();
            if (eax === 0) {
              return eax;
            }
            playGameSound(0, 0);
            const staticGroup = this.unitGroups[groupIdx];
            eax = staticGroup.seek(4, 0);
            if (eax !== 0) {
              ebx = staticGroup;
              do {
                staticGroup.removeCurrent();
                eax = ebx.seek(4, 0);
              } while (eax !== 0);
            }
            eax = this.unitGroups[groupIdx].insert(8, obj);
            eax = this;
            this.selectedGroupNumber = -1;
            return eax;
          }
          // no Ctrl: select group groupIdx.
          eax = this.unitGroups[groupIdx].field_0x4.getCount();
          if (int16(eax) <= 0) {
            return eax;
          }
          playGameSound(0, 0);
          const curSel = this.selectionList;
          obj = curSel.seek(4, 0);
          if (obj !== 0) {
            ebx = curSel;
            do {
              obj.setSelected(0);
              ebx.removeCurrent();
              obj = ebx.seek(4, 0);
            } while (obj !== 0);
          }
          obj = this.unitGroups[groupIdx].seek(4, 0);
          eax = obj;
          if (obj === 0) {
            return eax;
          }
          eax = obj.isStaticObject();
          if (eax !== 0) {
            eax = obj.getPosition();
            eax = this.centerViewOnCell(eax);
            eax = this;
            this.selectedGroupNumber = -1;
            return eax;
          }
          eax = GetKeyState(0x10);
          eax = int16(eax) >>> 16;
          if (uint16(eax) !== 0) {
            eax = obj.getPosition();
            eax = this.centerViewOnCell(eax);
          }
          if (obj !== 0) {
            ebx = this.unitGroups[groupIdx];
            const recallGroup = ebx;
            do {
              eax = this.toggleObjectSelection(obj);
              obj = recallGroup.seek(5, 0);
            } while (obj !== 0);
          }
          eax = groupIdx;
          this.selectedGroupNumber = eax;
          return eax;
        }
        case 0x411b54:                                      // keys 0x3a..0x40, 'F', 'J', 'N', 'Q', 0x55..0x60, 'f', 'j', 'n', 'q'
          return eax;
      }
    }

    // Original: sub_413725 at 0x413725
    // Scrolls the view by half its size: 0 = up, 1 = right, 2 = down, 3 = left, clamped to the map.
    /** Scrolls the map view by half its size in direction 0..3 (up/right/down/left), clamped. */
    scrollViewHalfPage(direction: any) {
      if (ugt(direction, 3)) {
        return; // the original returns a stale value here
      }
      switch (direction) {
        case 0: {
          const halfPage = (this.mapViewHeight / 2) | 0;
          this.scrollY = (this.scrollY - halfPage) | 0;
          const minY = (-TILE.overhang) | 0;
          if (this.scrollY < minY) {
            this.scrollY = minY;
          }
          break;
        }
        case 1: {
          const halfPage = (this.mapViewWidth / 2) | 0;
          this.scrollX = (this.scrollX + halfPage) | 0;
          let w = int16(this.world.getMapWidth());
          let h = int16(this.world.getMapHeight());
          let lim = (Math.imul(w + h, TILE.halfWidth) - this.mapViewWidth) | 0;
          if (lim < this.scrollX) {
            w = int16(this.world.getMapWidth());
            h = int16(this.world.getMapHeight());
            lim = (Math.imul(w + h, TILE.halfWidth) - this.mapViewWidth) | 0;
            this.scrollX = lim;
          }
          break;
        }
        case 2: {
          const halfPage = (this.mapViewHeight / 2) | 0;
          this.scrollY = (this.scrollY + halfPage) | 0;
          let w = int16(this.world.getMapWidth());
          let h = int16(this.world.getMapHeight());
          let lim = (Math.imul(w + h, TILE.halfHeight) - this.mapViewHeight) | 0;
          if (lim < this.scrollY) {
            w = int16(this.world.getMapWidth());
            h = int16(this.world.getMapHeight());
            lim = (Math.imul(w + h, TILE.halfHeight) - this.mapViewHeight) | 0;
            this.scrollY = lim;
          }
          break;
        }
        case 3: {
          const halfPage = (this.mapViewWidth / 2) | 0;
          this.scrollX = (this.scrollX - halfPage) | 0;
          if (this.scrollX < 0) {
            this.scrollX = 0;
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
    zoomViewByKey(keyCode: any) {
      const keyIndex = uint16(keyCode) - 0x21;
      if (ugt(keyIndex, 3)) {
        return; // the original returns a stale value here
      }
      switch (keyIndex) {
        case 0: {
          this.mapViewLeft = (this.mapViewLeft + -0x28) | 0;
          this.mapViewTop = (this.mapViewTop + -0x14) | 0;
          this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
          this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
          if (this.mapViewLeft < 0) {
            this.mapViewLeft = 0;
          }
          if (this.mapViewTop < 0) {
            this.mapViewTop = 0;
          }
          if (this.mapViewWidth > 0x320) {
            this.mapViewWidth = 0x320;
          }
          if (this.mapViewHeight > 0x17c) {
            this.mapViewHeight = 0x17c;
          }
          break;
        }
        case 1: {
          this.mapViewLeft = (this.mapViewLeft + 0x28) | 0;
          this.mapViewTop = (this.mapViewTop + 0x14) | 0;
          this.mapViewWidth = (0x320 - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
          this.mapViewHeight = (0x190 - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
          if (this.mapViewLeft > 0xc8) {
            this.mapViewLeft = 0xc8;
          }
          if (this.mapViewTop > 0x64) {
            this.mapViewTop = 0x64;
          }
          if (this.mapViewWidth < 0x190) {
            this.mapViewWidth = 0x190;
          }
          if (this.mapViewHeight < 0xc8) {
            this.mapViewHeight = 0xc8;
          }
          break;
        }
        case 2: {
          this.mapViewLeft = 0xc8;
          this.mapViewTop = 0x64;
          this.mapViewWidth = 0x190;
          this.mapViewHeight = 0xc8;
          break;
        }
        case 3: {
          this.mapViewLeft = 0;
          this.mapViewTop = 0;
          this.mapViewWidth = 0x320;
          this.mapViewHeight = 0x17c;
          break;
        }
      }
      return; // the original returns a stale value here
    }

    // Original: sub_414855 at 0x414855
    // Selects the next eligible object of world list 3 after the current selection (wrapping around once), and
    // centres the view on it.
    /** Selects the next eligible object after the current selection (wrapping) and centres on it. */
    selectNextObject() {
      let passedCurrent = 0;
      let wrapped = 0;
      let found = 0;
      if (this.isSyncWindowShown !== 0) {
        return this;
      }
      if (this.isBannerShown !== 0) {
        return this;
      }
      let current = this.selectionList.seek(4, 0);
      if (current !== 0) {
        let keep = false;
        if (current.isMobileObject() !== 0) {
          const t = current.getOwner();
          const w = this.world.getLocalPlayer();
          if (t === w) {
            if (current.isAlive() !== 0) {
              keep = true;
            }
          }
        }
        if (!keep) {
          current = 0;
          passedCurrent = 1;
        }
      } else {
        passedCurrent = 1;
      }
      const list = this.world.getCategoryList(3);
      let candidate = list.seek(4, 0);
      if (candidate !== 0 && passedCurrent === 0) {
        for (;;) {
          if (current !== 0 && candidate === current) {
            passedCurrent = 1;
          }
          candidate = list.seek(5, 0);
          if (candidate === 0 && wrapped === 0) {
            wrapped = 1;
            candidate = list.seek(4, 0);
          }
          if (candidate === 0) break;
          if (passedCurrent !== 0) break;
        }
      }
      wrapped = 0;
      if (candidate !== 0) {
        for (;;) {
          if (candidate.getUnitType() === 7) {
            candidate = list.seek(5, 0);
            if (candidate === 0 && wrapped === 0) {
              // 0x477220 = "Next search Courier! Roll over"
              appendErrorLog(0x477220, 0x13f3);
              wrapped = 1;
              candidate = list.seek(4, 0);
            }
          } else {
            if (candidate.isAlive() !== 0 && candidate.getOwner() !== 0) {
              found = 1;
            } else {
              candidate = list.seek(5, 0);
              if (candidate === 0 && wrapped === 0) {
                wrapped = 1;
                candidate = list.seek(4, 0);
              }
            }
          }
          if (candidate === 0) break;
          if (found !== 0) break;
        }
      }
      if (candidate === 0) {
        return 0;
      }
      this.selectOnly(candidate);
      const r = candidate.getPosition();
      return this.centerViewOnCell(r);
    }

    // Original: sub_40d3a4 at 0x40d3a4
    // Scroll step: adjusts edgeScrollSpeed from the tick delta, shifts the back buffer by drawSurface, moves the
    // scroll origin and redraws the exposed strips. Returns the flipPrimarySurface result.
    /** Accelerates scrolling, shifts the back buffer and redraws the exposed map strips. */
    stepEdgeScroll() {
        let edi, esi, eax, edx;
        // drawSurface target
        const backBuffer = G.data_477994.getBackBuffer();
        // drawSurface source
        const primary = G.data_477994.getPrimarySurface();
        edi = 0;
        let stripY = edi;
        let blitX = this.mapViewLeft;
        esi = this.mapViewTop;
        if ((readTickCount() | 0) > ((this.lastEdgeScrollTick + 0x15e) | 0)) {   // signed compare
            this.edgeScrollSpeed = 0xa;
        } else {
            this.edgeScrollSpeed = (this.edgeScrollSpeed + 0xa) | 0;
            if (this.edgeScrollSpeed > 0x32) {
                this.edgeScrollSpeed = 0x32;
            }
        }
        this.lastEdgeScrollTick = readTickCount() | 0;
        const rect = zeroInit({}, 'W32_RECT');
        rect.left = edi;                                // left = 0
        edx = 0x17c;
        rect.top = edx;                                // top = 0x17c
        rect.right = 0x320;                              // right = 0x320
        rect.bottom = 0x258;                              // bottom = 0x258
        // drawSurface with DDBLTFAST_WAIT (0x10); result unused
        backBuffer.drawSurface(primary, rect, edi, edx);
        rect.left = this.mapViewLeft;
        rect.top = this.mapViewTop;
        rect.right = (this.mapViewLeft + this.mapViewWidth) | 0;
        edx = (this.mapViewTop + this.mapViewHeight) | 0;
        rect.bottom = edx;
        if (edx > 0x17c) {
            rect.bottom = 0x17c;
        }
        // horizontal edge-scroll direction
        edx = this.edgeScrollDirX;
        if (edx === edi) {
            this.scrollX = (this.scrollX - this.edgeScrollSpeed) | 0;
            if (this.scrollX < edi) {
                this.scrollX = edi;
            }
            edi = this.mapViewLeft;
            rect.right = ((edi + this.mapViewWidth) | 0) - this.edgeScrollSpeed | 0;
            blitX = (this.mapViewLeft + this.edgeScrollSpeed) | 0;
        } else if (edx === 1) {
            this.scrollX = (this.scrollX + this.edgeScrollSpeed) | 0;
            // max scrollX = (map width + map height) * TILE.halfWidth - mapViewWidth
            eax = int16(this.world.getMapWidth());
            eax = (eax + int16(this.world.getMapHeight())) | 0;
            eax = Math.imul(eax, TILE.halfWidth);
            eax = (eax - this.mapViewWidth) | 0;
            if (eax < this.scrollX) {
                eax = int16(this.world.getMapWidth());
                eax = (eax + int16(this.world.getMapHeight())) | 0;
                eax = Math.imul(eax, TILE.halfWidth);
                eax = (eax - this.mapViewWidth) | 0;
                this.scrollX = eax;
            }
            edi = this.mapViewLeft;
            const viewX = edi;
            edi = (edi + this.mapViewWidth) | 0;
            edx = this.edgeScrollSpeed;
            edi = (edi - edx) | 0;
            rect.left = (viewX + edx) | 0;
            blitX = this.mapViewLeft;
        }
        // vertical edge-scroll direction
        edx = this.edgeScrollDirY;
        if (edx === 0) {
            this.scrollY = (this.scrollY - this.edgeScrollSpeed) | 0;
            eax = (-TILE.overhang) | 0;
            if (this.scrollY < eax) {
                this.scrollY = eax;
            }
            edx = this.mapViewTop;
            stripY = edx;
            edx = ((edx + this.mapViewHeight) | 0) - this.edgeScrollSpeed | 0;
            rect.bottom = edx;
            if (edx > 0x14a) {
                rect.bottom = 0x14a;
            }
            esi = (this.mapViewTop + this.edgeScrollSpeed) | 0;
        } else if (edx === 1) {
            this.scrollY = (this.scrollY + this.edgeScrollSpeed) | 0;
            eax = int16(this.world.getMapWidth());
            eax = (eax + int16(this.world.getMapHeight())) | 0;
            eax = Math.imul(eax, TILE.halfHeight);
            eax = (eax - this.mapViewHeight) | 0;
            if (eax < this.scrollY) {
                eax = int16(this.world.getMapWidth());
                eax = (eax + int16(this.world.getMapHeight())) | 0;
                eax = Math.imul(eax, TILE.halfHeight);
                eax = (eax - this.mapViewHeight) | 0;
                this.scrollY = eax;
            }
            edx = ((this.mapViewTop + this.mapViewHeight) | 0) - this.edgeScrollSpeed | 0;
            stripY = edx;
            if (edx > 0x14a) {
                stripY = 0x14a;
            }
            rect.top = (this.mapViewTop + this.edgeScrollSpeed) | 0;
            esi = this.mapViewTop;
        }
        backBuffer.drawSurface(primary, rect, blitX, esi);

        // Locals shared by both redraw passes
        let toggle;                                            // toggles between 0 and 1 (only the low byte is flipped)
        let rowLimit;                                            // row loop limit
        let colLimit;                                            // column loop limit
        let cell;                                            // packed cell (x low 16 bits, y high 16 bits)
        let drawY;                                            // screen y of the current row
        const cellScreenX = localRef(0);                            // screen x out-param of cellToScreen; written before read
        const cellScreenY = localRef(0);                            // row coordinate / screen y out-param of cellToScreen
        const nextCell = localRef(0);                            // packed cell out-param of screenToCell (both halves written)

        // ---- horizontal strip (column) redraw ----
        if (!(this.edgeScrollDirX < 0)) {
            eax = this.mapViewTop;
            this.sprites.setClipRect(edi, eax, (this.edgeScrollSpeed + edi) | 0, (eax + this.mapViewHeight) | 0);
            toggle = 0;
            esi = this.scrollY;
            const colScrollY = esi;
            esi = ((esi - irem32(esi, TILE.halfHeight, 0x40d7ce)) | 0) - TILE.height | 0;
            edx = (colScrollY + this.mapViewHeight) | 0;
            eax = (TILE.halfHeight - irem32(edx, TILE.halfHeight, 0x40d7f2)) | 0;
            edx = (edx + eax) | 0;
            edx = (edx + TILE.overhang) | 0;
            rowLimit = edx;
            if (this.edgeScrollDirX === 1) {
                edi = this.scrollX;
                const rScrollX = edi;
                edi = (edi + this.mapViewWidth) | 0;
                // signed TILE.width / 2
                const rHalfW = (TILE.width - (TILE.width < 0 ? -1 : 0)) >> 1;
                const rRight = edi;
                edi = (edi + ((rHalfW - irem32(edi, rHalfW, 0x40d836)) | 0)) | 0;
                edx = (rRight - this.edgeScrollSpeed) | 0;
                edx = ((edx - irem32(rScrollX, TILE.stepX, 0x40d84e)) | 0) - TILE.stepX | 0;
                colLimit = edx;
            } else {
                edi = this.scrollX;
                const lScrollX = edi;
                edi = (edi + this.edgeScrollSpeed) | 0;
                // signed TILE.width / 2
                const lHalfW = (TILE.width - (TILE.width < 0 ? -1 : 0)) >> 1;
                eax = (lScrollX + this.mapViewWidth) | 0;
                edi = (edi + ((lHalfW - irem32(eax, lHalfW, 0x40d897)) | 0)) | 0;
                colLimit = ((lScrollX - irem32(lScrollX, TILE.stepX, 0x40d8a4)) | 0) - TILE.stepX | 0;
            }
            cellScreenY.set(esi);
            this.screenToCell(edi, esi, nextCell);
            if (!(cellScreenY.get() > rowLimit)) {
                for (;;) {
                    cell = nextCell.get();
                    if (toggle === 0) {
                        nextCell.set(setLo16(nextCell.get(), int16(nextCell.get()) + 1));
                    } else {
                        nextCell.set(setHi16(nextCell.get(), highInt16(nextCell.get()) + 1));
                    }
                    toggle = setByteN(toggle, 0, byteN(toggle, 0) ^ 1);
                    this.cellToScreen(cell, cellScreenX, cellScreenY);
                    drawY = ((cellScreenY.get() - this.scrollY) | 0) + this.mapViewTop | 0;
                    esi = ((cellScreenX.get() - this.scrollX) | 0) + this.mapViewLeft | 0;
                    if (cellScreenX.get() >= colLimit) {
                        do {
                            if (this.world.isCellInMapBounds(cell) !== 0) {
                                eax = this.world.getCellObjectId(cell);
                                const obj = this.world.getObjectById(eax);
                                obj.draw(this.sprites, esi, drawY, cell, this.isAnimFrameDue);
                            }
                            cellScreenX.set((cellScreenX.get() - TILE.stepX) | 0);
                            esi = (esi - TILE.stepX) | 0;
                            cell = setLo16(cell, int16(cell) - 1);
                            cell = setHi16(cell, highInt16(cell) + 1);
                        } while (cellScreenX.get() >= colLimit);
                    }
                    cellScreenY.set((cellScreenY.get() + TILE.halfHeight) | 0);
                    if (!(cellScreenY.get() <= rowLimit)) break;
                }
            }
        }

        // ---- vertical strip (row) redraw ----
        if (!(this.edgeScrollDirY < 0)) {
            edx = this.mapViewLeft;
            this.sprites.setClipRect(edx, stripY, (edx + this.mapViewWidth) | 0, (this.edgeScrollSpeed + stripY) | 0);
            toggle = 0;
            if (this.edgeScrollDirY === 0) {
                esi = this.scrollY;
                const upScrollY = esi;
                esi = ((esi - irem32(esi, TILE.halfHeight, 0x40da21)) | 0) - TILE.height | 0;
                eax = (upScrollY + this.edgeScrollSpeed) | 0;
                edx = (TILE.halfHeight - irem32((upScrollY + this.mapViewHeight) | 0, TILE.halfHeight, 0x40da53)) | 0;
                eax = (eax + edx) | 0;
                eax = (eax + TILE.overhang) | 0;
                rowLimit = eax;
            } else {
                esi = this.scrollY;
                const downScrollY = esi;
                esi = (esi + this.mapViewHeight) | 0;
                const downBottom = esi;
                esi = (esi - this.edgeScrollSpeed) | 0;
                esi = (esi - irem32(downScrollY, TILE.halfHeight, 0x40da91)) | 0;
                esi = (esi - TILE.height) | 0;
                eax = (downBottom + ((TILE.halfHeight - irem32(downBottom, TILE.halfHeight, 0x40daaa)) | 0)) | 0;
                eax = (eax + TILE.overhang) | 0;
                rowLimit = eax;
            }
            edi = this.scrollX;
            const rowScrollX = edi;
            edi = (edi + this.mapViewWidth) | 0;
            // signed TILE.width / 2
            const rowHalfW = (TILE.width - (TILE.width < 0 ? -1 : 0)) >> 1;
            edi = (edi + ((rowHalfW - irem32(edi, rowHalfW, 0x40dae6)) | 0)) | 0;
            colLimit = ((rowScrollX - irem32(rowScrollX, TILE.stepX, 0x40daf4)) | 0) - TILE.stepX | 0;
            cellScreenY.set(esi);
            this.screenToCell(edi, esi, nextCell);
            if (!(cellScreenY.get() > rowLimit)) {
                for (;;) {
                    cell = nextCell.get();
                    if (toggle === 0) {
                        nextCell.set(setLo16(nextCell.get(), int16(nextCell.get()) + 1));
                    } else {
                        nextCell.set(setHi16(nextCell.get(), highInt16(nextCell.get()) + 1));
                    }
                    toggle = setByteN(toggle, 0, byteN(toggle, 0) ^ 1);
                    this.cellToScreen(cell, cellScreenX, cellScreenY);
                    drawY = ((cellScreenY.get() - this.scrollY) | 0) + this.mapViewTop | 0;
                    esi = ((cellScreenX.get() - this.scrollX) | 0) + this.mapViewLeft | 0;
                    if (cellScreenX.get() >= colLimit) {
                        do {
                            if (this.world.isCellInMapBounds(cell) !== 0) {
                                eax = this.world.getCellObjectId(cell);
                                const obj = this.world.getObjectById(eax);
                                obj.draw(this.sprites, esi, drawY, cell, this.isAnimFrameDue);
                            }
                            cellScreenX.set((cellScreenX.get() - TILE.stepX) | 0);
                            esi = (esi - TILE.stepX) | 0;
                            cell = setLo16(cell, int16(cell) - 1);
                            cell = setHi16(cell, highInt16(cell) + 1);
                        } while (cellScreenX.get() >= colLimit);
                    }
                    cellScreenY.set((cellScreenY.get() + TILE.halfHeight) | 0);
                    if (!(cellScreenY.get() <= rowLimit)) break;
                }
            }
        }
        return G.data_477994.flipPrimarySurface();
    }
}

// Minimap colour of a building (world list 0) by its relation: 0 and 4 green, 1 red, 2 yellow, 3 blue; flashing
// buildings are black on alternate frames (G.data_476f50). null (not drawn) for relations above 4. colors is colorTable as RGBA words. Shared by sub_40e665 and sub_40ebd0.
function minimapBuildingColor(building: any, colors: number[]) {
    const relation = building.getRelation();
    if ((relation >>> 0) > 4) {
        return null;
    }
    if (G.data_476f50 !== 0 && building.shouldFlashOnMinimap() !== 0) {
        return colors[7];
    }
    switch (relation) {
    case 1:
        return colors[2];
    case 2:
        return colors[8];
    case 3:
        return colors[4];
    default:                                                // 0 and 4
        return colors[3];
    }
}

// Minimap colour of a unit (world list 1): visible units are coloured by owner (local player: green, or dark green
// for unit type 7; nobody: cyan; another player: yellow for relation 2, red otherwise); an invisible unit is drawn
// only when it is kind 0xc (cyan). Flashing units are black on alternate frames (G.data_476f50). null = not
// drawn. Shared by sub_40e665 and sub_40ebd0.
function minimapUnitColor(unit: any, world: any, colors: number[]) {
    const flashing = () => G.data_476f50 !== 0 && unit.shouldFlashOnMinimap() !== 0;
    if (unit.isVisible() !== 0) {
        if (unit.getOwner() === world.getLocalPlayer()) {
            if (flashing()) {
                return colors[7];
            }
            return unit.getUnitType() === 7 ? colors[9] : colors[3];
        }
        if (unit.getOwner() === 0) {
            return flashing() ? colors[7] : colors[6];
        }
        if (flashing()) {
            return colors[7];
        }
        const owner = unit.getOwner();
        return world.getLocalPlayer().getRelation(owner) === 2 ? colors[8] : colors[2];
    }
    if (unit.getKind() !== 0xc) {
        return null;
    }
    return flashing() ? colors[7] : colors[6];
}

// The minimap viewport frame: top row y = top and bottom row y = bottom from x = left to right + 1, and the side
// columns x = left and x = right + 1 for the rows in between. Shared by sub_40e665 and sub_40ebd0.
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

// The two 32-bit halves (low, high) of a double, for crtFloor, which takes them as separate arguments.
const qwordView = new DataView(new ArrayBuffer(8));
function qwordSlots(x: number) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getInt32(0, true), qwordView.getInt32(4, true)];
}

// Original: sub_414be0 at 0x414be0
// Array destructor of the game screen's 10 unit-group lists.
/** Destroys the game screen's 10 unit-group CObList elements. */
export function destroyUnitGroupLists(groupLists: any) {
  crtVecDtor(groupLists, 0x14, 0xa, 0x414c40);
  return; // the original returns a stale value here
}

// Original: sub_414c00 at 0x414c00
// Array destructor of the 12 small buttons (elements 6..17 of the button array).
/** Destroys the 12 small HUD buttons (elements 6..17 of the button array). */
export function destroySmallHudButtons(buttons: any) {
  crtVecDtor(buttons, 0x78, 0xc, 0x414c70);
  return; // the original returns a stale value here
}

// Original: sub_414c20 at 0x414c20
// Array destructor of the 6 large buttons (elements 0..5).
/** Destroys the 6 large HUD buttons (elements 0..5 of the button array). */
export function destroyLargeHudButtons(buttons: any) {
  crtVecDtor(buttons, 0x78, 6, 0x414c70);
  return; // the original returns a stale value here
}
