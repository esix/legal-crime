// The in-game screen: its state (the fields below), creation and destruction, screen resources and the per-frame
// update (runFrame). Its parts are functions over the screen in gameScreen/: layout (HUD geometry), mapView,
// minimap, hudPanels, selectionInfo, budget, messages, chatEntry, selection, subWindows, keyboard and mouse. The
// methods that other classes call delegate to those functions.
// hudButtons is one array of 18 CHudButton: [0..5] are the large buttons, [6..17] the small ones (the
// original constructs and destroys the two ranges separately; this.hudButtons.slice(6) is the small ones).
// unitGroups is an array of 10 CObList; selectionList is an embedded CObList iterated with seek(LIST_OP.FIRST, 0)
// and seek(LIST_OP.NEXT, 0). Both hold map objects; their users test isMobileObject / isStaticObject / getKind before
// calling a subclass method. colorTable is the u16[10] colour table.
// Window-message coordinates are dwords whose low 16 bits are the coordinate; callees read only the low word.
// G.app is the application object, G.stringTable the string table.
// Original: size 0xaf4, no vtable.
//
// How it fits in: createGameScreen (application/gameSession.ts) creates it (new CGameScreen().initGameScreen(), then
// startScreen) once the world reports it is loaded; it keeps a pointer to the world but does not own it. The
// constructor switches the app's sound slots to the game sounds, destroyGameScreen switches them back.
// CApp.windowProc's message handlers (application/windowMessages.ts) drive it: runFrame on each WM_TIMER while the app
// is active and the game has not ended (draws the whole frame into the back buffer; CApp flips it), the mouse and key
// handlers (onLeftButtonDown, onMouseMove, onKeyDown, ...), and handleObjectNotification for world notifications
// (WM_WORLD_NOTIFY). Orders from the HUD go to the selected map objects
// (issueHudCommand, issueHudCommandAtCell), which build commands for CWorld.issueCommand. The screen itself issues only
// the cancel-recruit command (a CObjectActionCommand to the HQ, BUILDING_COMMAND.CANCEL_RECRUIT); CAllyWindow and
// CMoneyWindow issue their own. The command ids and the HUD sprites are named in hudIds.ts.
// <imports>
import { rgb565 } from "../host/colors.ts";
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { showSyncPanelText } from "../ui/screenMessages.ts";
import { G } from "../runtime/globals.ts";
import { NULL, idiv32, int16 } from "../runtime/mem.ts";
import { fromDouble, mul } from "../runtime/x87.ts";
import { setCdMusicMode } from "./app.ts";
import { SOUND_SET, SOUND_SLOT_COUNT } from "./application/sound.ts";
import {
    CAllyWindow, CHudButton, CInfoWindow, CMessageSendWindow, CMoneyWindow, CMsgLog, CObList, CPacket, CRankWindow,
    CTextWidget, CTileSet, MUSIC_MODE, Rect, setClass
} from "./classes.ts";
import { cString, crtFtol, crtOperatorDelete, crtVecCtor, crtVecDtor } from "./crt.ts";
import { drawBudgetPanel } from "./gameScreen/budget.ts";
import * as chatEntry from "./gameScreen/chatEntry.ts";
import { drawCommandPanel, drawMenuStrip } from "./gameScreen/hudPanels.ts";
import * as keyboard from "./gameScreen/keyboard.ts";
import { LARGE_BUTTONS, MAP_VIEW, MENU_HOVER, SLIDERS, SMALL_BUTTONS, TILE } from "./gameScreen/layout.ts";
import * as mapView from "./gameScreen/mapView.ts";
import * as messages from "./gameScreen/messages.ts";
import { drawMinimap } from "./gameScreen/minimap.ts";
import * as mouse from "./gameScreen/mouse.ts";
import * as selectionOps from "./gameScreen/selection.ts";
import { drawSelectionInfo } from "./gameScreen/selectionInfo.ts";
import { SUB_WINDOW_FIELDS, closeSubWindow } from "./gameScreen/subWindows.ts";
import { readTickCount } from "./gameTime.ts";
import { CURSOR } from "./hudIds.ts";
import { INFO_BUTTONS, LIST_OP, WORLD_LIST } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CGameObject, CLocalPlayer, CMapObject, CMobileObject, CWorld } from "./classes.ts";
import type { Display, Surface } from "../host/display.ts";
import type { CText } from "../runtime/mem.ts";

// ---- Constants (read-only data of the original executable; the HUD layout is in gameScreen/layout.ts) ----

// TIPTEXT row shown by the help menu item, per episode 0..20. Table at 0x476cb8.
const EPISODE_TIP_INDEX = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

const FBI_RAID_METER_SCALE = 210;           // FBI raid progress (0..1) to meter pixels
// The sync window appears after SYNC_WINDOW_DELAY_MS without a new sync phase; its meter's scale is the minutes
// waited so far (it fills within each minute).
const SYNC_WINDOW_DELAY_MS = 5000;
const SYNC_METER_PERIOD_MS = 60000;
// Edge scrolling, in pixels per second (divided by the ticks per second for a per-frame step): the start step and the
// growth per frame, and the top speed; a pause longer than EDGE_SCROLL_PAUSE_MS restarts at the start step.
const EDGE_SCROLL_STEP_PER_SECOND = 200;
const EDGE_SCROLL_MAX_PER_SECOND = 1000;
const EDGE_SCROLL_PAUSE_MS = 350;

export class CGameScreen {
    backSurface: Surface | 0 = 0;                         // +0x00
    buttonSurface: Surface | 0 = 0;                       // +0x04
    minimapSurface: Surface | 0 = 0;                      // +0x08
    palette = 0;                                          // +0x0c never set
    syncSurface: Surface | 0 = 0;                         // +0x10
    bloodSurface: Surface | 0 = 0;                        // +0x14
    menuSurface: Surface | 0 = 0;                         // +0x18
    sprites: CTileSet | 0 = 0;                            // +0x1c
    hudButtons = Array.from({ length: 18 }, () => new CHudButton());   // +0x20 CHudButton[18]
    tooltipButtonIndex = 0;                               // +0x890
    sliderValues = new Int32Array(5);                     // +0x894 int32[5]
    activeSlider = 0;                                     // +0x8a8
    scrollX = 0;                                          // +0x8ac
    scrollY = 0;                                          // +0x8b0
    // Set by the constructor (the world exists before the game screen)
    world: CWorld = NULL;                                 // +0x8b4
    selectionList: CObList<CMapObject> = new CObList();   // +0x8b8 CObList
    rubberBandState = 0;                                  // +0x8cc
    rubberBandStartX = 0;                                 // +0x8d0
    rubberBandStartY = 0;                                 // +0x8d4
    rubberBandEndX = 0;                                   // +0x8d8
    rubberBandEndY = 0;                                   // +0x8dc
    // The command id of the armed large HUD button (getCommandCode() of the button clicked or hotkeyed), -1 = none.
    // Some readers index hudButtons with it, as the original does, and so read the wrong button for most ids: see the
    // `Original bug:` notes in gameScreen/mouse.ts (clickMinimap) and gameScreen/messages.ts (formatArmedCommandText).
    armedCommand = 0;                                     // +0x8e0 int16
    lastAnimTick = 0;                                     // +0x8e4
    colorTable = new Uint16Array(10);                     // +0x8e8 uint16[10]
    isMinimapTerrainReady = 0;                            // +0x8fc
    mapViewLeft = 0;                                      // +0x900
    mapViewTop = 0;                                       // +0x904
    mapViewWidth = 0;                                     // +0x908
    mapViewHeight = 0;                                    // +0x90c
    // Set to 1 by handleObjectNotification on NOTIFY.PLAYER_ELIMINATED; never read
    unused910 = 0;                                        // +0x910
    messageLog = new CMsgLog();                           // +0x914 CMsgLog
    edgeScrollDirX = 0;                                   // +0x924
    edgeScrollDirY = 0;                                   // +0x928
    isAnimFrameDue = 0;                                   // +0x92c
    recruitButtonSlot = 0;                                // +0x930
    recruitIconSprite = 0;                                // +0x934
    isRecruitInProgress = 0;                              // +0x938
    textEntryWidget: CTextWidget | 0 = 0;                 // +0x93c
    hoveredMenuButton = 0;                                // +0x940 MENU_HOVER
    allyWindow: CAllyWindow | 0 = 0;                      // +0x944
    unitGroups: CObList<CMapObject>[] = Array.from({ length: 10 }, () => new CObList());   // +0x948 CObList[10]
    selectedGroupNumber = 0;                              // +0xa10
    messageSendWindow: CMessageSendWindow | 0 = 0;        // +0xa14
    textEntryMode = 0;                                    // +0xa18 int16, CHAT_TARGET (-1: no entry open)
    createTick = 0;                                       // +0xa1c
    rankWindow: CRankWindow | 0 = 0;                      // +0xa20
    markerAnimFrame = 0;                                  // +0xa24
    markedObject: CMapObject | 0 = 0;                     // +0xa28
    recruitOrderTick = 0;                                 // +0xa2c
    bloodAnimFrame = 0;                                   // +0xa30
    syncPhaseSnapshot = 0;                                // +0xa34 uint8
    syncWaitStartTick = 0;                                // +0xa38
    isSyncWindowShown = 0;                                // +0xa3c
    isBannerShown = 0;                                    // +0xa40 the FBI raid lockout
    bannerText = "";                                      // +0xa44 int8[80]
    syncWindowText = "";                                  // +0xa94 int8[80]
    moneyWindow: CMoneyWindow | 0 = 0;                    // +0xae4
    lastEdgeScrollTick = 0;                               // +0xae8
    edgeScrollSpeed = 0;                                  // +0xaec
    infoWindow: CInfoWindow | 0 = 0;                      // +0xaf0

    // Original: sub_4094b0 at 0x4094b0
    /**
     * Constructor (CGameScreen): builds HUD buttons, lists, colour table, view rect and default state.
     *
     * Constructs the members, then sets the fields, mostly in field order; the HUD button layout comes after the
     * tooltip index, the colour table and the map view rectangle at their fields' places.
     */
    initGameScreen(): this {
        this.constructMembers();
        this.backSurface = 0;
        this.buttonSurface = 0;
        this.minimapSurface = 0;
        this.palette = 0;
        this.syncSurface = 0;
        this.bloodSurface = 0;
        this.menuSurface = 0;
        this.sprites = 0;
        this.tooltipButtonIndex = -1;
        this.layOutHudButtons();
        this.sliderValues[0] = (SLIDERS[0].right - SLIDERS[0].left) | 0;
        this.sliderValues[1] = 0;
        this.sliderValues[2] = 0;
        this.sliderValues[3] = 0;
        this.sliderValues[4] = 0;
        this.activeSlider = -1;
        this.scrollX = 0;
        this.scrollY = 0;
        this.world = G.app.getWorld() as CWorld;
        this.rubberBandState = 0;
        this.armedCommand = -1;
        this.lastAnimTick = readTickCount() >>> 0;
        this.fillColorTable();
        this.isMinimapTerrainReady = 0;
        this.initMapViewRect();
        this.unused910 = 0;
        this.edgeScrollDirX = -1;
        this.edgeScrollDirY = -1;
        this.isAnimFrameDue = 0;
        this.recruitButtonSlot = -1;
        this.recruitIconSprite = -1;
        this.textEntryWidget = 0;
        this.hoveredMenuButton = MENU_HOVER.CLOSED;
        this.allyWindow = 0;
        this.selectedGroupNumber = -1;
        this.messageSendWindow = 0;
        this.textEntryMode = -1;
        this.createTick = readTickCount() >>> 0;
        this.isRecruitInProgress = 0;
        this.rankWindow = 0;
        this.markerAnimFrame = 0;
        this.markedObject = 0;
        G.app.resetStats();
        this.recruitOrderTick = 0;
        this.bloodAnimFrame = 0;
        this.syncPhaseSnapshot = this.world.getSyncPhase() & 0xff;
        this.syncWaitStartTick = readTickCount() >>> 0;
        this.isSyncWindowShown = 1;
        const syncText = G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0);   // "Game initializing!"
        this.syncWindowText = cString(syncText);
        this.isBannerShown = 0;
        G.app.loadSoundSlots(SOUND_SET.GAME);
        this.moneyWindow = 0;
        this.lastEdgeScrollTick = -350;
        this.edgeScrollSpeed = 50;
        this.infoWindow = 0;
        return this;
    }

    // Original: sub_409855 at 0x409855
    /**
     * Destructor (CGameScreen): the cleanup before delete; clears selection/groups, deletes dialogs, clears the surface
     * fields, releases the sprite set.
     */
    destroyGameScreen() {
        selectionOps.selectOnly(this, 0);
        let k = 0;                                          // index into unitGroups
        do {
            const group = this.unitGroups[k];
            let item = group.seek(LIST_OP.FIRST, 0);
            while (item !== 0) {
                group.removeCurrent();
                item = group.seek(LIST_OP.FIRST, 0);
            }
            k = k + 1;
        } while (k < selectionOps.UNIT_GROUP_COUNT);
        G.app.setCursor(CURSOR.ARROW);
        G.app.loadSoundSlots(SOUND_SET.MENU);
        let soundId = 0;
        do {
            G.app.stopSound(soundId);
            soundId = soundId + 1;
        } while (soundId < SOUND_SLOT_COUNT);
        G.app.setFocusedWidget(0);
        if (this.infoWindow !== 0) {
            this.infoWindow.destroyInfoWindow();
            crtOperatorDelete(this.infoWindow);
            this.infoWindow = 0;
        }
        for (const field of SUB_WINDOW_FIELDS) {
            closeSubWindow(this, field);
        }
        if (this.textEntryWidget !== 0) {
            this.textEntryWidget.destructTextBox();
            crtOperatorDelete(this.textEntryWidget);
            this.textEntryWidget = 0;
        }
        this.bloodSurface = 0;
        this.menuSurface = 0;
        this.syncSurface = 0;
        this.backSurface = 0;
        this.buttonSurface = 0;
        this.minimapSurface = 0;
        if (this.sprites !== 0) {
            this.sprites.destroyTileSet();
            crtOperatorDelete(this.sprites);
            this.sprites = 0;
        }
        destroyUnitGroupLists(this.unitGroups);
        this.messageLog.clearMessages();
        const selList = this.selectionList;
        setClass(selList, CObList);
        selList.items.destroyList();
        destroySmallHudButtons(this.hudButtons.slice(6));
        destroyLargeHudButtons(this.hudButtons);
    }

    // Original: sub_408e20 at 0x408e20
    /** Clears the banner-visible flag. */
    hideBanner() {
        this.isBannerShown = 0;
    }

    /**
     * Constructs the embedded members (the HUD buttons, the selection list, the message log and the unit groups).
     *
     * Split from: CGameScreen.initGameScreen (sub_4094b0).
     */
    private constructMembers() {
        // Construct the 6 large buttons (elements 0..5).
        crtVecCtor(this.hudButtons, 0x78, 6, (button: CHudButton) => button.initHudButton(), 0);
        // Construct the 12 small buttons (elements 6..17).
        crtVecCtor(this.hudButtons.slice(6), 0x78, 12, (button: CHudButton) => button.initHudButton(), 0);
        // Construct the embedded selection list.
        const selList = this.selectionList;
        selList.items.initList();
        setClass(selList, CObList);
        this.messageLog.initMsgLog();
        // Construct the 10 unit-group lists.
        crtVecCtor(this.unitGroups, 0x14, selectionOps.UNIT_GROUP_COUNT, (list: CObList<CMapObject>) => list.initObList(), 0);
    }

    /**
     * Gives each HUD button its id (its index) and rectangle: 43 square for the large ones, 30 for the small ones.
     *
     * Split from: CGameScreen.initGameScreen (sub_4094b0).
     */
    private layOutHudButtons() {
        // Large buttons.
        let i = 0;
        do {
            this.hudButtons[i].setIdAndRect(i, LARGE_BUTTONS[i].x, LARGE_BUTTONS[i].y, 43, 43);
            i = i + 1;
        } while (i < 6);
        i = 6;
        // Small buttons.
        do {
            this.hudButtons[i].setIdAndRect(i, SMALL_BUTTONS[i - 6].x, SMALL_BUTTONS[i - 6].y, 30, 30);
            i = i + 1;
        } while (i < 18);
    }

    /**
     * Fills the colour table's ten entries.
     *
     * Split from: CGameScreen.initGameScreen (sub_4094b0).
     */
    private fillColorTable() {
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
    }

    /**
     * Sets the map view rectangle, inset by the config's viewInset at the left and right and by half of it at the top
     * and bottom; the width is at least MAP_VIEW.MIN_WIDTH, the height MIN_HEIGHT..FULL_HEIGHT.
     *
     * Split from: CGameScreen.initGameScreen (sub_4094b0).
     */
    private initMapViewRect() {
        const viewInset = G.app.getConfig().getViewInset();
        this.mapViewLeft = viewInset | 0;
        this.mapViewTop = ((viewInset | 0) / 2) | 0;
        this.mapViewWidth = (MAP_VIEW.MARGIN_BASE_WIDTH - ((this.mapViewLeft + this.mapViewLeft) | 0)) | 0;
        this.mapViewHeight = (MAP_VIEW.MARGIN_BASE_HEIGHT - ((this.mapViewTop + this.mapViewTop) | 0)) | 0;
        if (this.mapViewWidth < MAP_VIEW.MIN_WIDTH) {
            this.mapViewWidth = MAP_VIEW.MIN_WIDTH;
        }
        if (this.mapViewHeight < MAP_VIEW.MIN_HEIGHT) {
            this.mapViewHeight = MAP_VIEW.MIN_HEIGHT;
        }
        if (this.mapViewHeight > MAP_VIEW.FULL_HEIGHT) {
            this.mapViewHeight = MAP_VIEW.FULL_HEIGHT;
        }
    }

    // Original: sub_409c23 at 0x409c23
    /** Every 250 ms sets the redraw flag and advances the sprite set's animation counter. */
    tickSpriteAnimation() {
        const now = readTickCount();
        if (((this.lastAnimTick + 250) | 0) < (now | 0)) {
            this.isAnimFrameDue = 1;
            (this.sprites as CTileSet).advanceGlobalFrame();
            this.lastAnimTick = now >>> 0;
        }
    }

    // Original: sub_40a118 at 0x40a118
    /**
     * Clears HUD button buttonIndex (0..17) of the 18-button array.
     *
     * Only its command is cleared.
     */
    clearHudButton(buttonIndex: number) {
        const idx = buttonIndex | 0;
        if (idx < 6) {
            // Original bug: a negative index addresses memory before hudButtons in the original. That is not
            // representable: here the element lookup below yields undefined and the call throws.
            this.hudButtons[idx].clearCommand();
        }
        if (idx > 5 && idx < 18) {
            this.hudButtons[idx].clearCommand();
        }
    }

    // Original: sub_40a160 at 0x40a160
    /**
     * Creates the minimap surface, loads resources, selects and centres on a first object; returns 1/0.
     *
     * The surface is 200 x 200 (minimapSurface); the first object is the first of WORLD_LIST.LOCAL_BUILDINGS (or of
     * LOCAL_CHARACTERS); it also starts the game. 0 means failure.
     */
    startScreen(display: Display): 0 | 1 {
        this.minimapSurface = display.createSurface(200, 200);
        if (!this.loadScreenResources()) {
            return 0;
        }
        let list: CObList<CMapObject> = this.world.getCategoryList(WORLD_LIST.LOCAL_BUILDINGS);
        let first = list.seek(LIST_OP.FIRST, 0);
        if (first === 0) {
            list = this.world.getCategoryList(WORLD_LIST.LOCAL_CHARACTERS);
            first = list.seek(LIST_OP.FIRST, 0);
        }
        selectionOps.selectOnly(this, first);
        mapView.centerViewOnCell(this, (first as CMapObject).getPosition());     // the original assumes one of the lists is not empty
        setCdMusicMode(MUSIC_MODE.GAME, 1);
        if (G.app.getCommObject() === 0) {
            this.openInfoWindow(1);
        }
        return 1;
    }

    // Original: sub_40f290 at 0x40f290
    /** Clears the SyncWin surface field and isSyncWindowShown. */
    releaseSyncWindow() {
        this.syncSurface = 0;
        this.isSyncWindowShown = 0;
    }

    // Original: sub_40fa16 at 0x40fa16
    /**
     * Loads HUD bitmaps and Chicago.tile, clears the minimap surface, builds colours; returns 1/0.
     *
     * Game-screen loader: loads the GameBack/GameButt/Blood/Menu surfaces, clears the minimap surface, loads
     * Chicago.tile and builds colorTable and G.minimapFrameColor/G.fogColor.
     */
    loadScreenResources(): 0 | 1 {
        let loadedSurf = loadPictureSurface("Pics\\GameBack.bmp");
        this.backSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog("Couldn't load surface Pics\\GameBack.bmp", 0);
            return 0;
        }
        loadedSurf = loadPictureSurface("Pics\\GameButt.bmp");
        this.buttonSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog("Couldn't load surface Pics\\GameButt.bmp", 0);
            return 0;
        }
        loadedSurf = loadPictureSurface("Pics\\Blood.bmp");
        this.bloodSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog("Couldn't load surface Pics\\Blood.bmp", 0);
            return 0;
        }
        loadedSurf = loadPictureSurface("Pics\\Menu.bmp");
        this.menuSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog("Couldn't load surface Pics\\Menu.bmp", 0);
            return 0;
        }
        // The minimap terrain is drawn opaque over a transparent background.
        (this.minimapSurface as Surface).clear();
        if (this.sprites === 0) {
            this.sprites = new CTileSet().initTileSet();
            // setColorKey reads only the low byte of the colour.
            (this.sprites as CTileSet).setColorKey(this.colorTable[0]);
            if ((this.sprites as CTileSet).loadTileFile("Chicago.tile") !== 0) {
                appendErrorLog("Can't load game pictures!", 3032);
                return 0;
            }
        } else {
            this.sprites.setColorKey(this.colorTable[0]);
            if (this.sprites.reloadTileImages("Chicago.tile") !== 0) {
                appendErrorLog("Can't load game pictures!", 3041);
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
        G.minimapFrameColor = int16(rgb565(0xffffff));
        G.fogColor = int16(rgb565(0));
        return 1;
    }

    // Original: sub_40ff60 at 0x40ff60
    /** Loads Pics\SyncWin.bmp into syncSurface; logs an error when it fails. */
    loadSyncWindow() {
        const loadedSurf = loadPictureSurface("Pics\\SyncWin.bmp");
        this.syncSurface = loadedSurf;
        if (loadedSurf === 0) {
            appendErrorLog("Couldn't load surface", 0);
        }
    }

    /** Appends a message to the log, defaulting position to the HQ and playing a sound for MESSAGE_KIND.CHAT. */
    addMessage(kind: number, text: CText | 0, position: PackedPos) { messages.addMessage(this, kind, text, position); }

    // Original: sub_410110 at 0x410110
    /**
     * Per-frame update and draw: prunes lists, draws panels, ticks dialogs, scrolls, handles sync banner.
     *
     * It also clears/blits the back buffer first, advances the animation of every character (WORLD_LIST.CHARACTERS) and
     * draws the sync/banner windows; the lists pruned are the selection and the groups. Called once per frame.
     * phaseChanged: the sync phase (the turn) changed since the last frame; the minimap terrain is then redrawn.
     */
    runFrame(phaseChanged: number) {
        const backBuffer = G.app.getBackBuffer() as Surface;
        if (phaseChanged !== 0) {
            this.isMinimapTerrainReady = 0;
        }
        const blitRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
        // clear the map view to black
        blitRect.left = 0;
        blitRect.top = 0;
        blitRect.right = 800;
        blitRect.bottom = 381;
        backBuffer.fill(blitRect, 0);
        blitRect.left = 0;
        blitRect.top = 0;
        blitRect.right = 800;
        blitRect.bottom = 220;
        backBuffer.drawSurface(this.backSurface, blitRect, 0, 380);
        pruneSelection(this);
        pruneUnitGroups(this);
        drawSelectionInfo(this);
        drawCommandPanel(this);
        mapView.drawMapView(this);
        drawMinimap(this);
        if ((this.world.getLocalPlayer() as CLocalPlayer).isRacketEconomyEnabled() !== 0) {
            drawBudgetPanel(this);
        }
        messages.drawMessagesAndTooltips(this);
        drawMenuStrip(this);
        for (const field of SUB_WINDOW_FIELDS) {
            const win = this[field];
            if (win !== 0) {
                win.drawWindow();
            }
        }
        if (this.infoWindow !== 0) {
            this.infoWindow.drawWindow();
        }
        this.isAnimFrameDue = 0;
        this.tickSpriteAnimation();
        this.bloodAnimFrame = (this.bloodAnimFrame + 1) | 0;
        this.bloodAnimFrame = (this.bloodAnimFrame % 6) | 0;
        this.messageLog.expireOldMessages();
        updateEdgeScroll(this);
        advanceCharacterAnimations(this);
        G.app.getStats().recordSamples(this.world);
        updateSyncWait(this, backBuffer, blitRect);
    }

    /** Left-click handler for HUD, minimap and map; returns 1 if the info window failed, else 0. */
    onLeftButtonDown(mouseX: number, mouseY: number) { return mouse.onLeftButtonDown(this, mouseX, mouseY); }

    /** Mouse-up: forwards to a sub-window or finishes a rubber-band selection or click. */
    onMouseButtonUp(mouseX: number, mouseY: number, keyFlags: number) { mouse.onMouseButtonUp(this, mouseX, mouseY, keyFlags); }

    /** Mouse move: updates cursor zone, hovered button, rubber band and edge-scroll flags. */
    onMouseMove(mouseX: number, mouseY: number) { mouse.onMouseMove(this, mouseX, mouseY); }

    /** Right-click: orders the selected units to the clicked map object or minimap cell. */
    onRightButtonDown(mouseX: number, mouseY: number) { mouse.onRightButtonDown(this, mouseX, mouseY); }

    /** On object-change message: drops it from selection/groups by flags and may notify the network. */
    handleObjectNotification(flags: number, object: CGameObject | 0) { selectionOps.handleObjectNotification(this, flags, object); }

    // Original: sub_414683 at 0x414683
    /**
     * Sets command, sprite, tooltip text and hotkey of HUD button buttonIndex (0..17).
     *
     * Forwards commandCode, spriteIndex, text and hotkey to setCommand of the HUD button.
     */
    setHudButton(commandCode: number, buttonIndex: number, spriteIndex: number, text: CText | 0, hotkey: number) {
        const btnIndex = buttonIndex | 0;
        if (btnIndex < 6) {
            // Original bug: a negative index addresses memory before hudButtons in the original. That is not
            // representable: here the element lookup below yields undefined and the call throws.
            this.hudButtons[btnIndex].setCommand(commandCode, spriteIndex, text, hotkey);
        }
        if (btnIndex > 5 && btnIndex < 18) {
            this.hudButtons[btnIndex].setCommand(commandCode, spriteIndex, text, hotkey);
        }
    }

    // Original: sub_414760 at 0x414760
    /**
     * Creates and initialises the info window unless one exists; deletes it if init fails.
     *
     * mode != 0 creates a tip window for the current episode, otherwise a plain info window. No return value.
     */
    openInfoWindow(mode: number) {
        if (this.infoWindow !== 0) {
            return;
        }
        if (mode !== 0) {
            let wnd = new CInfoWindow();
            const config = G.app.getConfig();
            const episode = config.getCurrentEpisode();
            const tipIndex = EPISODE_TIP_INDEX[episode];
            const str = G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x55);   // "Tip of the Lesson"
            wnd = wnd.initTipWindow(str, INFO_BUTTONS.OK, tipIndex);
            this.infoWindow = wnd;
        } else {
            let wnd = new CInfoWindow();
            const str = G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x55);   // "Tip of the Lesson"
            wnd = wnd.initInfoWindow(str, INFO_BUTTONS.OK);
            this.infoWindow = wnd;
        }
        // (the original tests the new window for NULL here and below; it always exists)
        if (this.infoWindow.openWindow()) {
            return;
        }
        this.infoWindow.destroyInfoWindow();
        crtOperatorDelete(this.infoWindow);
        this.infoWindow = 0;
    }

    // Original: sub_408df0 at 0x408df0
    /** Copies the banner text into bannerText and sets the banner-visible flag. */
    setBannerText(text: CText | 0) {
        this.bannerText = cString(text);
        this.isBannerShown = 1;
    }

    /** Opens the chat widget, or closes it and sends the typed text as chat packet(s) unless cancelled. */
    toggleChatEntry(cancel: number): void { chatEntry.toggleChatEntry(this, cancel); }

    /** Parses a chat packet into sender and text and appends "sender: text" to the message log. */
    addChatPacketMessage(packet: CPacket) { messages.addChatPacketMessage(this, packet); }

    /** In network games opens the chat widget addressed to a player chosen by key 9/0xb/0xc. */
    openPrivateChatEntry(keyCode: number): void { chatEntry.openPrivateChatEntry(this, keyCode); }

    /** Keyboard command handler for the game screen (hotkeys, groups, scrolling, chat). */
    onKeyDown(keyCode: number, unused1: number) { keyboard.onKeyDown(this, keyCode, unused1); }

    /** Scrolls the map view by half its size in direction 0..3 (up/right/down/left), clamped. */
    scrollViewHalfPage(direction: number) { mapView.scrollViewHalfPage(this, direction); }

    /** Resizes the map view rectangle for view-size keys 0x21..0x24. */
    zoomViewByKey(keyCode: number) { mapView.zoomViewByKey(this, keyCode); }

    /** Selects the next eligible object after the current selection (wrapping) and centres on it. */
    selectNextObject() { selectionOps.selectNextObject(this); }

}

/**
 * Drops dead or invisible units from the selection.
 *
 * Split from: CGameScreen.runFrame (sub_410110).
 */
function pruneSelection(screen: CGameScreen) {
    const selection = screen.selectionList;
    let selected = selection.seek(LIST_OP.FIRST, 0);
    if (selected !== 0) {
        for (;;) {
            let removeIt = false;
            if (selected.isMobileObject()) {
                // Only mobile objects reach this call; their getHostObject takes no arguments.
                const host = (selected as CMobileObject).getHostObject();
                if (!host.isVisible() || !selected.isAlive()) {
                    removeIt = true;
                }
            }
            if (removeIt) {
                selection.removeCurrent();
                selected = selection.seek(LIST_OP.FIRST, 0);
            } else {
                selected = selection.seek(LIST_OP.NEXT, 0);
            }
            if (selected === 0) break;
        }
    }
}

/**
 * Drops dead units from the unit groups.
 *
 * Split from: CGameScreen.runFrame (sub_410110).
 */
function pruneUnitGroups(screen: CGameScreen) {
    const groups = screen.unitGroups;
    let gi = 0;
    do {
        const group = groups[gi];
        let member = group.seek(LIST_OP.FIRST, 0);
        while (member !== 0) {
            if (member.isMobileObject() && !member.isAlive()) {
                group.removeCurrent();
                member = group.seek(LIST_OP.FIRST, 0);
            } else {
                member = group.seek(LIST_OP.NEXT, 0);
            }
        }
        gi = (gi + 1) | 0;
    } while (gi < selectionOps.UNIT_GROUP_COUNT);
}

/** The map's width plus height in cells (its diamond's diagonal), from the two getters in this order. */
function mapDiagonalCells(screen: CGameScreen): number {
    return int16(screen.world.getMapWidth()) + int16(screen.world.getMapHeight());
}

/**
 * Edge scrolling (EDGE_SCROLL_*: edgeScrollSpeed is pixels per frame): scrolls the view in edgeScrollDirX /
 * edgeScrollDirY, clamped to the map.
 *
 * Split from: CGameScreen.runFrame (sub_410110).
 */
function updateEdgeScroll(screen: CGameScreen) {
    const now = readTickCount();
    // The divisors below (getTicksPerSecond) are never 0: given the values the application ever stores, they are
    // always >= 3.
    if ((now | 0) > ((screen.lastEdgeScrollTick + EDGE_SCROLL_PAUSE_MS) | 0)) {
        screen.edgeScrollSpeed = (EDGE_SCROLL_STEP_PER_SECOND / G.app.getTicksPerSecond()) | 0;
    } else {
        const speedStep = (EDGE_SCROLL_STEP_PER_SECOND / G.app.getTicksPerSecond()) | 0;
        screen.edgeScrollSpeed = (screen.edgeScrollSpeed + speedStep) | 0;
        const maxSpeed = (EDGE_SCROLL_MAX_PER_SECOND / G.app.getTicksPerSecond()) | 0;
        if (maxSpeed < screen.edgeScrollSpeed) {
            screen.edgeScrollSpeed = (EDGE_SCROLL_MAX_PER_SECOND / G.app.getTicksPerSecond()) | 0;
        }
    }
    if (screen.edgeScrollDirX >= 0 || screen.edgeScrollDirY >= 0) {
        screen.lastEdgeScrollTick = readTickCount() | 0;
    }
    const dirX = screen.edgeScrollDirX;
    if (dirX === 0) {
        screen.scrollX = (screen.scrollX - screen.edgeScrollSpeed) | 0;
        if (screen.scrollX < 0) {
            screen.scrollX = 0;
        }
    } else if (dirX === 1) {
        screen.scrollX = (screen.scrollX + screen.edgeScrollSpeed) | 0;
        const maxScrollX = (Math.imul(mapDiagonalCells(screen), TILE.halfWidth) - screen.mapViewWidth) | 0;
        if (maxScrollX < screen.scrollX) {
            screen.scrollX = (Math.imul(mapDiagonalCells(screen), TILE.halfWidth) - screen.mapViewWidth) | 0;
        }
    }
    const dirY = screen.edgeScrollDirY;
    if (dirY === 0) {
        screen.scrollY = (screen.scrollY - screen.edgeScrollSpeed) | 0;
        const minScrollY = (-TILE.overhang) | 0;
        if (screen.scrollY < minScrollY) {
            screen.scrollY = minScrollY;
        }
    } else if (dirY === 1) {
        screen.scrollY = (screen.scrollY + screen.edgeScrollSpeed) | 0;
        const maxScrollY = (Math.imul(mapDiagonalCells(screen), TILE.halfHeight) - screen.mapViewHeight) | 0;
        if (maxScrollY < screen.scrollY) {
            screen.scrollY = (Math.imul(mapDiagonalCells(screen), TILE.halfHeight) - screen.mapViewHeight) | 0;
        }
    }
}

/**
 * Advances the animation of every character (WORLD_LIST.CHARACTERS).
 *
 * Split from: CGameScreen.runFrame (sub_410110).
 */
function advanceCharacterAnimations(screen: CGameScreen) {
    const chars = screen.world.getCategoryList(WORLD_LIST.CHARACTERS);
    for (let character = chars.seek(LIST_OP.FIRST, 0); character !== 0; character = chars.seek(LIST_OP.NEXT, 0)) {
        // WORLD_LIST.CHARACTERS holds only CCharacter / CCadillac objects; both implement advanceAnimation(sprites,
        // flag).
        character.advanceAnimation(screen.sprites as CTileSet, screen.isAnimFrameDue);
    }
}

/**
 * Draws the sync window's panel (SyncWin.bmp, loaded on first use).
 *
 * Split from: CGameScreen.runFrame (sub_410110), by way of updateSyncWait; the original has copies for the sync window
 * and the FBI raid banner.
 */
function drawSyncPanel(screen: CGameScreen, backBuffer: Surface, blitRect: Rect) {
    if (screen.syncSurface === 0) {
        screen.loadSyncWindow();
    }
    blitRect.left = 0;
    blitRect.top = 0;
    blitRect.right = 400;
    blitRect.bottom = 244;
    // ui.css .sync-panel places the text over the panel at this position: move both together
    if (backBuffer.drawSurface(screen.syncSurface, blitRect, 200, 100) === 0) {
        coverBlit(blitRect, 200, 100);   // it hides the text of a message box drawn before it
    }
}

/**
 * Draws the sync panel's two blood meters, barHeight (0..210) pixels high, in the current blood animation frame, and
 * its text (as HTML).
 *
 * Split from: CGameScreen.runFrame (sub_410110), by way of updateSyncWait; the original has copies for the sync window
 * and the FBI raid banner.
 */
function drawBloodMeter(screen: CGameScreen, backBuffer: Surface, blitRect: Rect, barHeight: number, text: CText) {
    const frameLeft = Math.imul(screen.bloodAnimFrame, 60);
    blitRect.left = frameLeft;
    blitRect.right = (frameLeft + 60) | 0;
    blitRect.top = 0;
    blitRect.bottom = barHeight;
    const barTop = (210 - barHeight) | 0;
    backBuffer.drawSurface(screen.bloodSurface, blitRect, 208, (barTop + 127) | 0);
    backBuffer.drawSurface(screen.bloodSurface, blitRect, 532, (barTop + 127) | 0);
    // The text goes into the HTML layer (ui/screenMessages.ts). The original draws it here with sub_40f126
    // (showShadowedText) in ARIAL24_BOLD green, centred on x 400 at y 215, at most 250 wide.
    showSyncPanelText(cString(text));
}

/**
 * Shows the network sync window ("Waiting player!", after 5 s without a new sync phase) or the FBI raid banner, each
 * with the blood meter; a new sync phase or an open info window restarts the wait.
 *
 * Split from: CGameScreen.runFrame (sub_410110), its tail.
 */
function updateSyncWait(screen: CGameScreen, backBuffer: Surface, blitRect: Rect) {
    L_restartSyncWait: {
        if (screen.isSyncWindowShown !== 0) {
            if ((screen.world.getSyncPhase() & 0xff) !== screen.syncPhaseSnapshot || G.app.hasInfoWindow()) {
                if (screen.syncSurface === 0) {
                    screen.isSyncWindowShown = 0;
                } else {
                    screen.releaseSyncWindow();
                }
                break L_restartSyncWait;
            }
            drawSyncPanel(screen, backBuffer, blitRect);
            const waited = (readTickCount() - screen.syncWaitStartTick) | 0;
            const minutes = (((waited / SYNC_METER_PERIOD_MS) | 0) + 1) | 0;
            // Original bug: divides by 0 after about 49.7 days of waiting (waited wraps to -119999..-60000, so
            // minutes is 0).
            let percent = idiv32(Math.imul(waited, 100), Math.imul(minutes, SYNC_METER_PERIOD_MS), 0x410737);
            if (percent > 100) {
                percent = 100;
            }
            if (percent < 0) {
                percent = 0;
            }
            // (the original computes the bar height after the meter's first rectangle writes; it reads none of them)
            const barHeight = (Math.imul(percent, 210) / 100) | 0;
            drawBloodMeter(screen, backBuffer, blitRect, barHeight, screen.syncWindowText);
            return;
        }
        const bannerShown = screen.isBannerShown;
        if (bannerShown === 0 && screen.isSyncWindowShown === 0 && screen.syncSurface !== 0) {
            screen.releaseSyncWindow();
        } else if (bannerShown !== 0) {
            drawSyncPanel(screen, backBuffer, blitRect);
            const localPlayer = screen.world.getLocalPlayer();
            const raidProgress = (localPlayer as CLocalPlayer).getFbiRaidProgress();
            // truncate to int32
            const barHeight = crtFtol(mul(fromDouble(raidProgress), fromDouble(FBI_RAID_METER_SCALE)));
            drawBloodMeter(screen, backBuffer, blitRect, barHeight, screen.bannerText);
        }
        if ((screen.world.getSyncPhase() & 0xff) !== screen.syncPhaseSnapshot || G.app.hasInfoWindow()) {
            break L_restartSyncWait;
        }
        if ((readTickCount() | 0) <= ((screen.syncWaitStartTick + SYNC_WINDOW_DELAY_MS) | 0)) {
            return;
        }
        screen.isSyncWindowShown = 1;
        screen.syncWindowText = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x51));   // "Waiting player!"
        return;
    }
    screen.syncWaitStartTick = readTickCount() >>> 0;
    screen.syncPhaseSnapshot = screen.world.getSyncPhase() & 0xff;
}

// Original: sub_414be0 at 0x414be0
/**
 * Destroys the game screen's 10 unit-group CObList elements.
 *
 * The original's array destructor.
 */
export function destroyUnitGroupLists(groupLists: CObList<CMapObject>[]) {
    crtVecDtor(groupLists, 0x14, selectionOps.UNIT_GROUP_COUNT, (list: CObList<CMapObject>, flags: number) => list.destroyList(flags));
}

// Original: sub_414c00 at 0x414c00
/**
 * Destroys the 12 small HUD buttons (elements 6..17 of the button array).
 *
 * The original's array destructor.
 */
export function destroySmallHudButtons(buttons: CHudButton[]) {
    crtVecDtor(buttons, 0x78, 12, (button: CHudButton, flags: number) => button.destroyHudButton(flags));
}

// Original: sub_414c20 at 0x414c20
/**
 * Destroys the 6 large HUD buttons (elements 0..5 of the button array).
 *
 * The original's array destructor.
 */
export function destroyLargeHudButtons(buttons: CHudButton[]) {
    crtVecDtor(buttons, 0x78, 6, (button: CHudButton, flags: number) => button.destroyHudButton(flags));
}
