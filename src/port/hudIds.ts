// Named ids of the game screen's HUD: the command ids of the HUD buttons, the sprites of the buttons and of the
// info panel, and the info panel's portrait position. Each value is exactly the number the code passes or compares;
// a constant only names it. The HUD rectangles and button positions are in gameScreen/layout.ts.
//
// How a HUD command flows: the selected object's drawInfoPanel / drawGroupPanel fills the large buttons with
// setGameHudButton(command id, button index, sprite, label, hotkey); CPlayer.fillRecruitMenu fills the small recruit
// buttons the same way. A click on a large button arms it when needsTargetCell(command) is nonzero (unit commands that
// need a target: the next map click calls issueHudCommandAtCell(command, cell)); otherwise every selected object gets
// issueHudCommand(command). Both build a command object for CWorld.issueCommand. For many ids that is a
// CObjectActionCommand carrying the id, whose execution calls the target's onObjectAction(id, issuing player);
// so one id appears in drawInfoPanel, issueHudCommand and onObjectAction. A recruit button calls
// CPlayer.orderRecruit(RECRUIT_SLOT).
//
// Hotkeys skip the needsTargetCell test, and the `hotkey` argument above is stored and never read: the keys are
// positional (KEY_ACTIONS, gameScreen/keyboard.ts). G, A, E and O always arm large buttons 0, 1, 2 and 5 of a selected
// own unit, with a cursor fixed per button, so A on a car with passengers arms UNLOAD and a click on the map view then
// does nothing (a big-map minimap click issues hudButtons[9]'s code, see clickLowerHud). D issues button 4 to the first
// selected object only; R issues button 5 to a lone selected business.
// T, P, M, B, S, L, K, C and I order recruit slots 0..8. (Ctrl on G, A, M or I opens a window instead.)
//
// Adding a command:
// - The buttons are rebuilt every frame (CGameScreen.runFrame, drawSelectionInfo). canExecuteCommand and
//   hasCommandButton are UI checks on the issuing machine: they branch on getLocalPlayer and do not run at execution.
// - onObjectAction runs at the next game hour and, in a network game, on every machine. So it must re-validate
//   (cash, alive; validateCommand only checks commands received from the network) and decide only from shared state.
// - CCadillac has its own overrides: a CCharacter change does not reach cars.
// - The large slots are positional (setOwnUnitButtons): 0 go, 1 attack, 2 extort, 3 stand ground (always empty, see
//   UNIT_COMMAND.STAND_GROUND), 4 disguise, 5 patrol. There is no seventh: hudButtons is 6 large and 12 small buttons.
// - COMMAND_BUTTON_SPRITES has rows 0..10 only, so row 0xd throws. needsTargetCell stops at PATROL. A targeted id is
//   also read as a button index (the `Original bug:` notes at armedCommand in gameScreen/mouse.ts and messages.ts).
// - A new class needs an INIT entry in runtime/layouts.ts, or initLayout throws the nameless "class is not registered"
//   (its "never add" is about the fields of an existing layout; LAYOUT_FIELDS is optional), and a base-first
//   `export *` in classes.ts. A new FACTORY_ID and objectFactory case are needed only if the command crosses the
//   network.
// - A new CUnitOrderCommand subclass with its own FACTORY_ID is not steered: steerByCurrentCommand
//   (character/perception.ts) and world/pathfinding.ts list the ids.
// - A new G.commandLabel* field changes the state digest (test/replay.mjs stateDigest); calling
//   G.stringTable.getString at draw time does not.

// ---- Unit commands ----
// Source of truth: CCharacter (issueHudCommand, issueHudCommandAtCell, canExecuteCommand, hasCommandButton,
// onObjectAction, drawInfoPanel) and CCadillac; the labels are GAME_TEXT group 0x1d (TEXT_GROUP.CHARACTER)
// assigned in initCharacter. COMMAND_BUTTON_SPRITES and COMMAND_HOTKEYS (gameData.ts) are indexed by these ids. Id 7
// (EMPTY) has an empty label; canExecuteCommand and hasCommandButton return 0 for it, so no unit shows or runs it.
/** HUD command ids of units (CCharacter, CCadillac): issueHudCommand, issueHudCommandAtCell, onObjectAction. */
export const UNIT_COMMAND = {
    /** "Go To": move (board a cadillac, steal, extort or move-and-engage, by the target). */
    GO_TO: 0,
    /** "Attack". */
    ATTACK: 1,
    /** "Extort Business". */
    EXTORT: 2,
    /**
     * "Stand Ground": onObjectAction cancels the current command. Never issued: hasCommandButton returns 0 for it,
     * so large button 3 is always empty on a unit.
     */
    STAND_GROUND: 3,
    /**
     * "Frency" (frenzy): on the way, attack the nearest enemy unit, or else the nearest enemy building. No button is
     * filled with it; only a code left behind on a cleared button can issue it, from a big-map minimap click.
     */
    FRENZY: 4,
    /** "Force Go To": move without engaging. */
    FORCE_GO_TO: 5,
    /** "Force Attack": attack the target only. */
    FORCE_ATTACK: 6,
    /** The empty label: no unit gets a button for it, and canExecuteCommand refuses it. */
    EMPTY: 7,
    /** "Patrol". */
    PATROL: 8,
    /** "Unload": a cadillac drops its passengers (CCadillac). */
    UNLOAD: 9,
    /** "Disguise": costs FAVOUR.DISGUISE. */
    DISGUISE: 0xa,
    /** "Ask cops to arrest gangster": on a rival unit. */
    ASK_COPS_TO_ARREST: 0xb,
    /** "Pay snitch to switch sides ($200.000)": on a rival informant. */
    PAY_SNITCH: 0xc,
} as const;

// ---- Building commands ----
// Source of truth: CBusinessBuilding (drawInfoPanel, issueHudCommand, onObjectAction) and CHotelHQ (the same three);
// the labels are GAME_TEXT groups 0x1e (TEXT_GROUP.BUSINESS) and 0x11 (TEXT_GROUP.HQ). The two classes share one id
// space: REPAIR, SET_TRAINING_CENTER and CANCEL_RECRUIT mean the same on both. Ids 0xa and 0xf..0x13 are unused.
/** HUD command ids of businesses and HQs: issueHudCommand, onObjectAction. */
export const BUILDING_COMMAND = {
    /** "Repair". */
    REPAIR: 1,
    /** "Ask Cops to raid the business" (a rival's business). */
    POLICE_RAID: 2,
    /** "Upgrade to Bootlegging biz": opens the business type menu of illegal kind 1 (ids 3..7 open kinds 1..5). */
    MENU_BOOTLEGGING: 3,
    /** "Upgrade to Entertainment biz": opens the menu of illegal kind 2. */
    MENU_ENTERTAINMENT: 4,
    /** "Upgrade to Gambling biz": opens the menu of illegal kind 3. */
    MENU_GAMBLING: 5,
    /** "Upgrade to Troubleshooting biz": opens the menu of illegal kind 4. */
    MENU_TROUBLESHOOTING: 6,
    /** "Upgrade to Supporting biz": opens the menu of illegal kind 5. */
    MENU_SUPPORT: 7,
    /** "Back": closes the business type menu. */
    MENU_BACK: 8,
    /** "Ask Mayor to arrange brownout": sends BLOCK_COMMAND.BROWNOUT to the city block. */
    BROWNOUT: 9,
    /** "Sell for $%ld": the owner gets half the price. */
    SELL: 0xb,
    /** "Set as primary training center". */
    SET_TRAINING_CENTER: 0xc,
    /** Cancels the running recruit command: sent when the pressed recruit button is clicked again. */
    CANCEL_RECRUIT: 0xd,
    /** "Ask Mayor to demolish the building". */
    DEMOLISH: 0xe,
    /** HQ: "Ask FBI to "talk" to boss" (FAVOUR.FBI_TALK_TO_BOSS). */
    FBI_TALK_TO_BOSS: 0x14,
    /** HQ: "Ask Mayor to start investigations". */
    INVESTIGATION: 0x15,
    /** HQ: "Ask Mayor to start an evil rumour". */
    EVIL_RUMOUR: 0x16,
    /** HQ: "Ask Mayor to start a snitch rumour". */
    SNITCH_RUMOUR: 0x17,
    /** HQ: "Ask Mayor to announce player death". */
    ANNOUNCE_DEATH: 0x18,
    /** HQ: "Ask Mayor to start bribing investigations". */
    BRIBING_INVESTIGATION: 0x19,
    /** HQ: legalize the next level of bootlegging (beer, wines, spirits). */
    LEGALIZE_BOOTLEGGING: 0x1a,
    /** HQ: legalize the next level of entertainment (dirty magazines, peep shows, bordellos). */
    LEGALIZE_ENTERTAINMENT: 0x1b,
    /** HQ: legalize the next level of gambling (lottery, bookmaking, gambling). */
    LEGALIZE_GAMBLING: 0x1c,
    /** HQ: "Ask FBI for snitch". */
    FBI_SNITCH: 0x1d,
    /** "Upgrade to %s": UPGRADE_FIRST + n converts the business to BUSINESS_TYPES entry n. */
    UPGRADE_FIRST: 0x1e,
} as const;

// Source of truth: CBlockBase.onObjectAction and its one sender, CBusinessBuilding.issueHudCommand
// (BUILDING_COMMAND.BROWNOUT).
/** Action codes of a city block (CBlockBase.onObjectAction), sent by a CObjectActionCommand. */
export const BLOCK_COMMAND = {
    /** Arrange a brownout: spends a brownout favour; the block's businesses earn nothing until it ends. */
    BROWNOUT: 1,
} as const;

// ---- Recruit slots ----
// Source of truth: CPlayer.fillRecruitMenu (buttons 6..14) and CPlayer.orderRecruit.
/** Command ids of the recruit buttons: the slot passed to CPlayer.orderRecruit; each recruits one unit type. */
export const RECRUIT_SLOT = {
    THUG: 0,
    PISTOL_MAN: 1,
    THOMPSON_MAN: 2,
    TERRORIST: 3,
    SNIPER: 4,
    SHOTGUN_MAN: 5,
    HITMAN: 6,
    CADILLAC: 7,
    THIEF: 8,
} as const;

// ---- Sprites ----
// Source of truth: the setGameHudButton calls (the button that shows each sprite) and the info panel drawing. Sprite
// ids index the Chicago.tile sprite table (CTileSet). A recruit button's pressed icon is its sprite + 1.
/** HUD sprites: command button icons and the multi-selection portrait. */
export const HUD_SPRITE = {
    /** "Upgrade to %s" (the business type menu entries). */
    UPGRADE: 0xad4,
    /** "Repair". */
    REPAIR: 0xad6,
    /** The police: "Ask Cops to raid the business" and "Ask cops to arrest gangster". */
    POLICE: 0xad8,
    /** Troubleshooting: its business type menu. */
    TROUBLESHOOTING: 0xada,
    /** Bootlegging: its business type menu and its legalization. */
    BOOTLEGGING: 0xadc,
    /** "Back" (closes the business type menu). */
    BACK: 0xade,
    /** Gambling: its business type menu and its legalization. */
    GAMBLING: 0xae0,
    /** Entertainment: its business type menu and its legalization. */
    ENTERTAINMENT: 0xae2,
    /** Support: its business type menu. */
    SUPPORT: 0xae4,
    /** "Ask Mayor to arrange brownout". */
    BROWNOUT: 0xd43,
    /** "Set as primary training center". */
    TRAINING_CENTER: 0xd45,
    /** "Sell for $%ld". */
    SELL: 0xd47,
    /** "Ask Mayor to demolish the building". */
    DEMOLISH: 0xdb3,
    /** The FBI: "Ask FBI to "talk" to boss" and "Ask FBI for snitch". */
    FBI: 0xdb5,
    /** The mayor: investigations, bribing investigations, the rumours and "announce player death". */
    MAYOR: 0xdb7,
    /** The info panel portrait when more than one object is selected. */
    GROUP_PORTRAIT: 0xdba,
    // recruit buttons
    RECRUIT_TERRORIST: 0x34,
    RECRUIT_THUG: 0x3a,
    RECRUIT_PISTOL_MAN: 0x3c,
    RECRUIT_THOMPSON_MAN: 0x3e,
    RECRUIT_SNIPER: 0x40,
    RECRUIT_SHOTGUN_MAN: 0x9b6,
    RECRUIT_HITMAN: 0xab2,
    RECRUIT_CADILLAC: 0xae7,
    RECRUIT_THIEF: 0xd8b,
} as const;

// Source of truth: every drawInfoPanel (and drawSelectionInfo for a group) draws its portrait at this point.
/** Screen position of the info panel's portrait sprite (inside HUD.selectionPanel). */
export const HUD_PORTRAIT = {
    X: 0x113,
    Y: 0x1e8,
} as const;

// ---- Map sprites ----
// Source of truth: the drawSprite calls of the map drawing (CStaticObject.draw, the drawSelectionMarker methods,
// CHotelHQ.draw, gameScreen/mapView.ts) and CCop.getSpriteId. The business building sprites are tables in
// business/drawing.ts.
/** Sprites drawn on the map view. */
export const MAP_SPRITE = {
    /** The animated marker under a selected object (the drawSelectionMarker methods). */
    SELECTION_MARKER: 0xad2,
    /** The animation played once on the object a unit order targets (gameScreen/mapView.ts, markedObject). */
    ORDER_TARGET_MARKER: 0xad3,
    /** A road cell the local player cannot see (CStaticObject.draw). */
    HIDDEN_ROAD: 0x49,
    /** A cop (CCop.getSpriteId; also its info panel portrait). */
    COP: 0x9dc,
    /** The local player's HQ (CHotelHQ.draw). */
    HQ_OWN: 0xdc9,
    /** A rival's HQ. */
    HQ_ENEMY: 0xdca,
    /** An ally's HQ. */
    HQ_ALLY: 0xdcb,
    /** Any seen HQ while its block's brownout runs. */
    HQ_BROWNOUT: 0xdcc,
} as const;

// Source of truth: the getSpriteId overrides of the buildings, roads and lots; drawInfoPanel draws it at HUD_PORTRAIT.
// CBusinessBuilding picks a sprite per value tier for a seen business in a middle-class or center block.
/** Info panel portraits of static map objects (getSpriteId). */
export const BUILDING_PORTRAIT = {
    /** An HQ without a city block, or in a block of no known district class (a business shows
     *  BUSINESS_PORTRAIT.NO_DISTRICT there). */
    DEFAULT: 0xc19,
    /** A building in a slum block. */
    SLUM: 0xc1e,
    /** A building in a middle-class block (for a business: one not seen yet, or of a tier other than 1..3). */
    MIDDLE_CLASS: 0xc1d,
    /** A building in a center block (for a business: one not seen yet, or of tier 4). */
    CENTER: 0xc1b,
    /** A seen HQ (relation SELF, ENEMY or ALLY). */
    HQ: 0xd8d,
    /** A police station. */
    POLICE_STATION: 0xc18,
    /** A road or an empty lot. */
    GROUND: 0xc1f,
} as const;

// Source of truth: CBusinessBuilding.getSpriteId. A business not seen yet shows BUILDING_PORTRAIT.MIDDLE_CLASS or
// CENTER, and a slum business BUILDING_PORTRAIT.SLUM.
/** Info panel portraits of a seen business in a middle-class or center block, by its tier (BUSINESS_TYPES tier). */
export const BUSINESS_PORTRAIT = {
    /** A business without a city block, or in a block of no known district class. */
    NO_DISTRICT: 0xc14,
    /** Middle class, tier 1. */
    MIDDLE_TIER1: 0xc1c,
    /** Middle class, tier 2; also center, tier 1 (and any tier but 2..4). */
    MIDDLE_TIER2: 0xc16,
    /** Middle class, tier 3. */
    MIDDLE_TIER3: 0xc13,
    /** Center, tier 2. */
    CENTER_TIER2: 0xc15,
    /** Center, tier 3. */
    CENTER_TIER3: 0xc17,
} as const;

/** CApp.cursorIndex and the argument of setCursor: the mouse cursor shown. An index past EXTORT shows ARROW. */
export const CURSOR = {
    ARROW: 0,
    /** A move command is armed. */
    GOTO: 1,
    /** An attack command is armed. */
    ATTACK: 2,
    /** UNIT_COMMAND.EXTORT is armed (key E, CURSOR_BY_COMMAND in gameScreen/mouse.ts). PATROL shows GOTO. The exe
     *  calls this cursor resource "ProtectCu". */
    EXTORT: 3,
};
