// Named game ids: the numbers the original uses for object kinds, unit types, business categories, favour actions,
// command/control factory ids, world lists, the message box buttons and the widget kinds. Each value is exactly the
// number the code compares or passes; a constant only names it. Sound ids are in soundIds.ts, string table groups in
// textGroups.ts.
// Timer event codes belong to the class that handles them and stay in that class's file.

// ---- Object kinds ----
/**
 * getKind() values: what kind of game object this is.
 *
 * Source of truth: the getKind() overrides (CMapObject declares it; CPlayer and CTurnSyncTimer also have one).
 * Subclasses inherit their base's kind: CCadillac is a CHARACTER, CResidentialBuilding2 RESIDENTIAL, CRoad_S ROAD,
 * CEmptyLot_G / CEmptyLot_I / CEmptyLotSprite and CCityBlock EMPTY_LOT. Kinds 4 and 0xa are never returned.
 */
export const KIND = {
    /** CBusinessBuilding: a business (legal or racket). */
    BUSINESS: 0,
    /** CResidentialBuilding and CResidentialBuilding2. */
    RESIDENTIAL: 1,
    /** CRoad and CRoad_S. */
    ROAD: 2,
    /** CEmptyLot and its subclasses. CBlockBase (city blocks) returns it too; no code tests a block's kind for 3. */
    EMPTY_LOT: 3,
    /** CCharacter and CCadillac: a gang unit. */
    CHARACTER: 5,
    /** CPlayer and its subclasses. */
    PLAYER: 6,
    /** CFactoryObject: every command and control. */
    FACTORY_OBJECT: 7,
    /** CTurnSyncTimer. */
    TURN_SYNC_TIMER: 8,
    /** CHotelHQ: a player headquarters. */
    HQ: 9,
    /** CPoliceStation. */
    POLICE_STATION: 0xb,
    /** CCop and CPoliceCar (a host of this kind is a police car the unit rides in). */
    COP: 0xc,
} as const;

// ---- Structure kinds ----
/**
 * getStructureKind() values of static map objects.
 *
 * Source of truth: the getStructureKind() overrides of the CStaticObject subclasses.
 */
export const STRUCTURE_KIND = {
    /** CStaticObject's default: empty lots and CResidentialBuilding. */
    OTHER: 0,
    /** CRoad and CRoad_S. */
    ROAD: 1,
    /** CResidentialBuilding2 (CResidentialBuilding itself keeps OTHER). */
    RESIDENTIAL_2: 2,
    /** CHotelHQ. */
    HQ: 3,
    /** CBusinessBuilding. */
    BUSINESS: 4,
    /** CPoliceStation. */
    POLICE_STATION: 5,
} as const;

// ---- Unit types ----
/**
 * Unit types: indices into UNIT_TYPES (getUnitType(), unitType).
 *
 * Source of truth: the indices of UNIT_TYPES (gameData.ts) and the unit names the info panel shows for each type
 * (UNIT_NAME_TEXT in gameScreen/selectionInfo.ts -> GAME_TEXT group 5, messages 1..11 and 0x57). Types 6 and 10 show
 * "Unknown" and are left out.
 */
export const UNIT_TYPE = {
    /** "Thug". */
    THUG: 0,
    /** "Pistol man" (the recruit menu calls him "gun man"). */
    PISTOL_MAN: 1,
    /** "Thompson man". */
    THOMPSON_MAN: 2,
    /** "Terrorist" (the bomb man; his voices are the Bombman*.wav files). */
    TERRORIST: 3,
    /** "Sniper". */
    SNIPER: 4,
    /** "Cadillac": the gang car; a unit of this type is always a CCadillac. */
    CADILLAC: 5,
    /** "Collector": the money collector, not counted as a gangster. */
    COLLECTOR: 7,
    /** "Shotgun man". */
    SHOTGUN_MAN: 8,
    /** "Hit man". */
    HITMAN: 9,
    /** "Thief". */
    THIEF: 11,
    /** "Godfather". */
    GODFATHER: 12,
} as const;

// ---- Businesses ----
/**
 * Illegal kinds: BUSINESS_TYPES illegalKind, getIllegalKind(); also the indices of the per-kind market arrays.
 *
 * Source of truth: BUSINESS_TYPES (gameData.ts) and the kind names of GAME_TEXT group 0x14 (messages 3..8).
 */
export const ILLEGAL_KIND = {
    /** A legal business. */
    LEGAL: 0,
    /** "Bootlegging". */
    BOOTLEGGING: 1,
    /** "Entertainment". */
    ENTERTAINMENT: 2,
    /** "Gambling". */
    GAMBLING: 3,
    /** "Troubleshooting". */
    TROUBLESHOOTING: 4,
    /** "Support": the special buildings (collection centres, training centres, fortifications). */
    SUPPORT: 5,
} as const;

/**
 * Business categories: BUSINESS_TYPES category, getBusinessCategory().
 *
 * No business type has category 1, 5 or 6.
 */
export const BUSINESS_CATEGORY = {
    /** Legal businesses. */
    LEGAL: 0,
    /** Rackets: illegal kinds 1..4. */
    RACKET: 2,
    /** "Обналичивание денег": the collection centre where collectors deliver money (CollectionCenter.wav). */
    COLLECTION_CENTER: 3,
    /** "Тренировочный центр": the training centre (TraningCenter.wav). */
    TRAINING_CENTER: 4,
    /** "Укрепление": a fortification, which shoots like unit type 1. No English name in the game text. */
    FORTIFICATION: 7,
} as const;

/**
 * District wealth classes: BUSINESS_TYPES districtClass, getDistrictClass().
 *
 * Source of truth: BUSINESS_TYPES districtClass and the info panel labels of GAME_TEXT group 5 (messages 15..17).
 */
export const DISTRICT_CLASS = {
    /** "Slum". */
    SLUM: 0,
    /** "Middle class". */
    MIDDLE_CLASS: 1,
    /** "Center". */
    CENTER: 2,
    /**
     * A business type that fits any district (BUSINESS_TYPES only); no permit rung, so only legal and SUPPORT rows use
     * it.
     */
    ANY: 3,
} as const;

/**
 * Business size tiers: BUSINESS_TYPES tier. A block cell asks for one when it creates a business (CCityBlock: a B cell
 * SMALL, a C cell MEDIUM, an M or H cell LARGE), a building keeps its tier (a conversion needs an equal one, a re-roll
 * asks for the same), and the info panel portrait depends on it (CBusinessBuilding.getSpriteId).
 *
 * Source of truth: BUSINESS_TYPES (gameData.ts), CCityBlock.initCityBlock and pickRandomBusinessType, getSpriteId.
 */
export const BUSINESS_TIER = {
    /** Matches any size in pickRandomBusinessType (the menu and the AI test equality); no row has it. */
    ANY: 0,
    SMALL: 1,
    MEDIUM: 2,
    LARGE: 3,
    /** Rows 157, 159 and 160. No cell asks for it, so no building has it. */
    EXTRA_LARGE: 4,
} as const;

/**
 * BUSINESS_TYPES announcedOnConversion values: what the local player learns when another player converts a building
 * to the type (CBusinessBuilding.setBusinessType).
 */
export const CONVERSION_NOTICE = {
    /** Nothing: the old type stays displayed until the building is next seen (displayedBusinessType). */
    SILENT: 1,
    /** A "%s founds a %s." message, and the new type is displayed at once (rows 151 and 156..159). */
    ANNOUNCED: 2,
} as const;

/**
 * Number of market share kinds: the length of CPlayer's per-kind arrays (kindIncome, ...).
 *
 * The market share arrays cover the illegal kinds LEGAL..TROUBLESHOOTING; SUPPORT has no market share.
 */
export const MARKET_KIND_COUNT = 5;
/** 100 (float32 where it is loaded): bribe shares, market shares and the AI's salary limit are percentages. */
export const PERCENT = 100;

// ---- Bribes ----
/**
 * Bribed bodies: indices into CPlayer's bribeShares, bribeTotals and favourPoints, and FAVOUR_ACTIONS' body.
 *
 * Source of truth: CPlayer.addIncome (the bribe pool is split over bodies 1..4), FAVOUR_POINT_PRICE (gameData.ts,
 * indexed by body), the body column of FAVOUR_ACTIONS (1..4) and the bribe panel (gameScreen/budget.ts,
 * gameScreen/messages.ts), which draws the four bodies in this order.
 */
export const BRIBE_BODY = {
    /** The share the player keeps (bribeShares[0]); not a body, it has no favour points. */
    KEPT: 0,
    /** The army. */
    ARMY: 1,
    /** The FBI. */
    FBI: 2,
    /** The politicians (the mayor). */
    POLITICIAN: 3,
    /** The police. */
    POLICE: 4,
} as const;
/** Length of the per-body arrays: the kept share and the four bodies. */
export const BRIBE_BODY_COUNT = 5;

// Source of truth: CPlayer.isRumourActive / isInvestigationActive (now < start + 2 weeks) and initPlayer, which
// backdates both start times by two weeks and a minute so neither runs at the start.

/** How long the mayor's evil rumour lasts, in weeks of game time. */
export const RUMOUR_WEEKS = 2;
/** How long the mayor's investigation lasts, in weeks of game time. */
export const INVESTIGATION_WEEKS = 2;

// ---- Distances ----
/** The initial "nearest so far" distance of the nearest-object searches (police station, depot, targets). */
export const FAR_DISTANCE = 10000;

// ---- Favour actions ----
/**
 * Favour actions: indices into FAVOUR_ACTIONS, passed to hasFavoursFor / spendFavoursFor.
 *
 * Source of truth: FAVOUR_ACTIONS (gameData.ts; body 1 army, 2 FBI, 3 politician, 4 police) and the menu texts and
 * effects at the hasFavoursFor / spendFavoursFor call sites. "Tier" is getBusinessValueTier() (0..2) and the district
 * names are DISTRICT_CLASS. Actions 0xc, 0x10 and 0x2d have no effect in the code and are left out.
 */
export const FAVOUR = {
    // army
    /** Recruit a pistol man. */
    RECRUIT_PISTOL_MAN: 0x0,
    /** Recruit a sniper. */
    RECRUIT_SNIPER: 0x1,
    /** Recruit a shotgun man. */
    RECRUIT_SHOTGUN_MAN: 0x2,
    /** Recruit a hit man. */
    RECRUIT_HITMAN: 0x3,
    /** Recruit a terrorist. */
    RECRUIT_TERRORIST: 0x4,
    /** Recruit a cadillac. */
    RECRUIT_CADILLAC: 0x5,
    /** Recruit a thompson man. */
    RECRUIT_THOMPSON_MAN: 0x6,
    // FBI: 7..0xb, 0xd and 0xf are the timed reports (TIMED_EFFECT_ACTIONS in player/fbiReports.ts: every 28 days for
    // 7, weekly for the others); 0xe and 0x11 are HQ menu actions, 0x12 a unit command
    /** Report: "%s has a business at ..." (a rival's racket is revealed). */
    REVEAL_BUSINESS: 0x7,
    /** Report: "%s's funds are %s". */
    REPORT_FUNDS: 0x8,
    /** Report: "%s's income is %s". */
    REPORT_INCOME: 0x9,
    /** Report: "%s has %d gangsters." */
    REPORT_GANG_SIZE: 0xa,
    /** Report: "%s: %s имеет долю в %3.0f %%" (<kind>: <name> has a share of <percent> %). */
    REPORT_MARKET_SHARE: 0xb,
    /** Report: "%s has a gangster at ...". */
    REVEAL_GANGSTER: 0xd,
    /** HQ menu: "Ask FBI for snitch". */
    FBI_SNITCH: 0xe,
    /** Report: "Enemy Hq location ...". */
    REVEAL_HQ: 0xf,
    /** HQ menu: "Ask FBI to "talk" to boss". */
    FBI_TALK_TO_BOSS: 0x11,
    /** Unit command: "Disguise". */
    DISGUISE: 0x12,
    // politician
    /** Recruit a thief (the menu text says "Army favour point", but the table entry is a politician favour). */
    RECRUIT_THIEF: 0x13,
    /** Business menu: "Ask Mayor to demolish the building", slum, tier 0. */
    DEMOLISH_SLUM_TIER0: 0x14,
    /**
     * Business menu: "Ask Mayor to arrange brownout": a 3.5-day brownout of the block (its businesses earn nothing).
     */
    BROWNOUT_HALF_WEEK: 0x15,
    /** HQ menu: "Ask Mayor to start investigations". */
    INVESTIGATION: 0x16,
    /** HQ menu: "Ask Mayor to start bribing investigations". */
    BRIBING_INVESTIGATION: 0x17,
    /** Demolish, slum, tier 1. */
    DEMOLISH_SLUM_TIER1: 0x18,
    /** A one-week brownout (tried before BROWNOUT_HALF_WEEK). */
    BROWNOUT_ONE_WEEK: 0x19,
    /** HQ menu: "Ask Mayor to start an evil rumour". */
    EVIL_RUMOUR: 0x1a,
    /** HQ menu: legalize the first level (beer, dirty magazines or lottery). */
    LEGALIZE_LEVEL1: 0x1b,
    /** A two-week brownout (tried first). */
    BROWNOUT_TWO_WEEKS: 0x1c,
    /** Demolish, slum, tier 2. */
    DEMOLISH_SLUM_TIER2: 0x1d,
    /** HQ menu: legalize the second level (wines, peep shows or bookmaking). */
    LEGALIZE_LEVEL2: 0x1e,
    /** Permit for a center tier 2 business; also the favour of BUSINESS_TYPES needsFavour. */
    PERMIT_CENTER_TIER2: 0x1f,
    /** HQ menu: "Ask Mayor to start a snitch rumour". */
    SNITCH_RUMOUR: 0x20,
    /** HQ menu: legalize the third level (spirits, bordellos or gambling). */
    LEGALIZE_LEVEL3: 0x21,
    /** HQ menu: "Ask Mayor to announce player death". */
    ANNOUNCE_DEATH: 0x22,
    // police
    /** Permit for a slum tier 1 business (canOpenBusiness, upgrade). */
    PERMIT_SLUM_TIER1: 0x23,
    /** An arrest: the cops release the gangster on a roll of 0..30 out of 100. */
    ARREST_RELEASE_LOW: 0x24,
    /** Permit, middle class, tier 0. */
    PERMIT_MIDDLE_TIER0: 0x25,
    /** Business menu: "Ask Cops to raid the business", slum, tier 0. */
    RAID_SLUM_TIER0: 0x26,
    /** Arrest release on a roll of 0..50 out of 100. */
    ARREST_RELEASE_MID: 0x27,
    /** Permit, slum, tier 2. */
    PERMIT_SLUM_TIER2: 0x28,
    /** Arrest release on a roll of 0..70 out of 100 (tried first). */
    ARREST_RELEASE_HIGH: 0x29,
    /** Permit, middle class, tier 1. */
    PERMIT_MIDDLE_TIER1: 0x2a,
    /** Raid, slum, tier 1. */
    RAID_SLUM_TIER1: 0x2b,
    /** "Ask cops to arrest gangster": a thug or pistol man. */
    ARREST_LOW: 0x2c,
    /** Permit, center, tier 0. */
    PERMIT_CENTER_TIER0: 0x2e,
    /** Raid, slum, tier 2. */
    RAID_SLUM_TIER2: 0x2f,
    /** Permit, middle class, tier 2. */
    PERMIT_MIDDLE_TIER2: 0x30,
    /** Arrest a shotgun man, terrorist or thompson man. */
    ARREST_MID: 0x31,
    /** Raid, middle class, tier 0. */
    RAID_MIDDLE_TIER0: 0x32,
    /** Permit, center, tier 1. */
    PERMIT_CENTER_TIER1: 0x33,
    /** Arrest any other unit type, and the fallback when the cheaper arrest favour is short. */
    ARREST_HIGH: 0x34,
    /** Raid, middle class, tier 1. */
    RAID_MIDDLE_TIER1: 0x35,
    /** One past the table: "no favour needed" in CRecruitCommand's RECRUIT_FAVOURS. */
    NONE: 0x36,
} as const;

// ---- Factory ids ----
/**
 * Command and control type ids: getFactoryId(), createObjectByTypeId().
 *
 * Source of truth: the getFactoryId() overrides and createObjectByTypeId (objectFactory.ts). Two pairs of classes share
 * an id: CUnitOrderCommand and CCollectorCommand (0x17), CPoliceRaidCommand and CPoliceArrestCommand (0x21); the
 * factory builds the first of each pair. COP_MOVE has no factory case.
 */
export const FACTORY_ID = {
    /** CMapSetupControl. */
    MAP_SETUP: 1,
    /** CAddPlayerControl and CAddEpisodePlayerControl. */
    ADD_PLAYER: 2,
    /** CStartGameControl. */
    START_GAME: 3,
    /** CTurnAckControl. */
    TURN_ACK: 4,
    /** CTurnBeginControl. */
    TURN_BEGIN: 5,
    /** CJoinRequestControl: nothing issues it (the joins are DATAGRAM_TYPE and LINK_CONTROL_MSG.JOIN_REQUEST). */
    JOIN_REQUEST: 6,
    /** CAssignPlayerNumberControl. */
    ASSIGN_PLAYER_NUMBER: 7,
    /** CJoinConfirmedControl. */
    JOIN_CONFIRMED: 0x13,
    /** CBuyBusinessCommand. */
    BUY_BUSINESS: 0x14,
    /** CUpgradeBusinessCommand. */
    UPGRADE_BUSINESS: 0x15,
    /** CRecruitCommand. */
    RECRUIT: 0x16,
    /** CUnitOrderCommand and CCollectorCommand. */
    UNIT_ORDER: 0x17,
    /** CObjectActionCommand. */
    OBJECT_ACTION: 0x18,
    /** CBribeAllocationCommand. */
    BRIBE_ALLOCATION: 0x1a,
    /** CBuildHQCommand. */
    BUILD_HQ: 0x1b,
    /** CCopMoveCommand. */
    COP_MOVE: 0x1c,
    /** CRepairCommand. */
    REPAIR: 0x1e,
    /** CMapBlockChunkControl. */
    MAP_BLOCK_CHUNK: 0x1f,
    /** CMapStartPointChunkControl. */
    MAP_START_POINT_CHUNK: 0x20,
    /** CPoliceRaidCommand and CPoliceArrestCommand. */
    POLICE_RAID: 0x21,
    /** CExtortCommand. */
    EXTORT: 0x22,
    /** CVoiceMessageCommand. */
    VOICE_MESSAGE: 0x24,
    /** CSetAllianceCommand. */
    SET_ALLIANCE: 0x25,
    /** CBoardCarCommand. */
    BOARD_CAR: 0x26,
    /** CPatrolCommand. */
    PATROL: 0x27,
    /** CStealCommand. */
    STEAL: 0x28,
    /** CGiveMoneyCommand. */
    GIVE_MONEY: 0x29,
    /** CDemoTimeoutCommand. */
    DEMO_TIMEOUT: 0x2a,
    /** CNoOpControl. */
    NO_OP: 0x32,
} as const;

// ---- World category lists ----
/**
 * Indices of CWorld's category lists: addToCategoryList / getCategoryList / removeFromCategoryList.
 *
 * Source of truth: the addToCategoryList calls (CWorld keeps 16 lists of 0x14 bytes each; the others are never used).
 */
export const WORLD_LIST = {
    /** Every business and HQ. */
    BUILDINGS: 0,
    /** Every character. */
    CHARACTERS: 1,
    /** Every player. */
    PLAYERS: 2,
    /** The local player's characters. */
    LOCAL_CHARACTERS: 3,
    /** The local player's businesses and HQs. */
    LOCAL_BUILDINGS: 4,
    /** Every police station. */
    POLICE_STATIONS: 0xd,
    /** The episode's victory conditions. */
    VICTORY_CONDITIONS: 0xe,
    /** Finished commands and removed objects waiting to be deleted (CTurnSyncTimer deletes one per period). */
    DELETE_QUEUE: 0xf,
} as const;

// ---- Relations ----
/**
 * Relations: CPlayer.getRelation(other) and CMapObject.localRelation (the local player's view of the owner).
 *
 * Source of truth: CPlayer.getRelation (0 for itself, 3 for no player, the stored value, else 1), its setRelation
 * callers and CMapObject.localRelation. CAllyWindow's OK sends 1 for an icon in AllyWin.bmp's "Не сотрудничаем" ("we do
 * not cooperate") column and 2 for one in its "Сотрудничаем" ("we cooperate") column; an episode's ALLIANCE line stores
 * 2 both ways. localRelation holds 5 until the local player has seen the object. The info panel draws names in text
 * colour = relation (0 green, 1 red, 2 yellow, 3 light blue; 5 and above are drawn like 3); the minimap uses the same
 * colours.
 *
 * Relation 4 is tested together with 0 everywhere (same name colour, minimap colour and hover text), but nothing
 * stores it: setRelation only ever receives 1 or 2. It is left unnamed.
 */
export const RELATION = {
    /** The player itself (getRelation(this)); also the local player's own objects. */
    SELF: 0,
    /**
     * Not cooperating: the default for a player with no stored entry.
     *
     * Units target the units and buildings of such players, the FBI reports their businesses and HQ, and an allied
     * victory needs no living player to have it toward another.
     */
    ENEMY: 1,
    /**
     * Cooperating (allied): set from the alliance window or an episode's ALLIANCE line.
     *
     * Such units use the "ally" sprites. An AI does not extort such a player's businesses (tryTargetBusinessAt) or
     * attack such a local player's recruit base (assignUnitOrder), but it does order attacks on such units near its own
     * recruit base: CAIPlayer.findForeignUnitNearBase has no relation test.
     */
    ALLY: 2,
    /** No player: getRelation(0), the relation to an ownerless object. */
    NO_OWNER: 3,
    /**
     * localRelation only: the local player has not seen the object yet (the CMapObject constructors' value, and every
     * object but the local player's own units on entering the world).
     *
     * Its business type and owner stay hidden and the minimap does not draw it (buildings; unit minimap colours depend
     * on isVisible).
     */
    UNSEEN: 5,
} as const;

// ---- List cursor ops and insert modes ----
/**
 * Cursor ops of CList.navigate and the seek wrappers: which item to return.
 *
 * Source of truth: CList.navigate and CList.insertItem (the original dispatches both through tables at 0x478f30 and
 * 0x478f5c). The wrappers pass the op or mode through: CObList, CCollectorList and the scheduler buckets (seek,
 * seekRecord, insert). The second argument of seek is never read.
 */
export const LIST_OP = {
    /** The item at the cursor (the cursor does not move). */
    CURRENT: 3,
    /** Move the cursor to the head. */
    FIRST: 4,
    /** Step the cursor forward; 0 at the end (the cursor stays). */
    NEXT: 5,
    /** Step the cursor back; 0 at the start (the cursor stays). */
    PREV: 6,
    /** Move the cursor to the tail. */
    LAST: 8,
} as const;

/**
 * Insert modes of CList.insertItem and the insert wrappers: where the new item goes.
 *
 * The same numbers as LIST_OP, with a different meaning. Every mode puts the cursor on the new node.
 */
export const LIST_INSERT = {
    /** Before the head. */
    FRONT: 4,
    /** After the cursor. */
    AFTER: 5,
    /** Before the cursor. */
    BEFORE: 6,
    /** Sorted by the items' sort keys (no caller uses it). */
    ORDERED: 7,
    /** After the tail. */
    BACK: 8,
} as const;

// ---- World notifications ----
/**
 * Codes of the world's notify callback: CWorld.invokeNotifyCallback, CGameObject.notifyChange.
 *
 * Source of truth: the invokeNotifyCallback and notifyChange calls, the CApp callbacks that receive them
 * (onWorldLoadNotify, forwardWorldNotify) and the game screen's handleObjectNotification, which tests them as flags.
 */
export const NOTIFY = {
    /** A unit is gone (its death animation ended, or it was arrested): it leaves the selection and the unit groups. */
    UNIT_REMOVED: 8,
    /** A business was destroyed: it leaves the selection. */
    BUILDING_DESTROYED: 0x40,
    /** The map and the episode are loaded and the local player has joined: CApp creates the game screen. */
    WORLD_LOADED: 0x400,
    /** A selected object was removed from the world. CApp does not forward this one to the game screen. */
    SELECTION_REMOVED: 0x800,
    /** A player was eliminated (or ran out of demo time): a network game deactivates the player's slot. */
    PLAYER_ELIMINATED: 0x1000,
} as const;

// ---- Game message kinds ----
/**
 * Kinds of the on-screen game messages: postGameMessage, CApp.showGameMessage, CMsgLog.addMessage.
 *
 * Source of truth: CApp.showGameMessage (DEFEAT and VICTORY open the "Game Over!" window), the game screen's addMessage
 * (CHAT plays Message.wav) and the two message log drawers (the game screen and CGameEndScreen pick the text colour by
 * kind - 2; INFO and WARNING look the same there). The kinds of the senders: postGameMessage calls.
 */
export const MESSAGE_KIND = {
    /** News for everyone or good news ("Beer has been legalized.", FBI reports). */
    INFO: 0,
    /**
     * Notices that concern the local player or another player: "Cops raid your business !", "You're out of funds.", "%s
     * has quit the game.", "%s has been dropped.", a rival's "%s founds a %s.".
     */
    WARNING: 1,
    /** The local player has lost: opens the "Game Over!" window. */
    DEFEAT: 2,
    /** The local player has won: opens the "Game Over!" window. */
    VICTORY: 3,
    /** A chat line ("sender: text"); plays Message.wav. */
    CHAT: 4,
    /**
     * Another player was eliminated ("%s has been eliminated.") or reached the demo limit ("%s's demo limit is up !",
     * CDemoTimeoutCommand).
     */
    ELIMINATED: 5,
} as const;

// ---- Placement kinds ----
/**
 * getPlacementKind() values: how an object sits on the map grid.
 *
 * Source of truth: the getPlacementKind() overrides and their two readers, CWorld.registerObject and unregisterObject.
 */
export const PLACEMENT_KIND = {
    /** Not on the grid: CGameObject's default (players, commands, ...) and the city blocks (CBlockBase). */
    NONE: 0,
    /** CStaticObject: registerObject stamps its id over its footprint cells. */
    STATIC: 1,
    /** CMobileObject: stands in a host object; unregisterObject removes it from the host's occupants. */
    MOBILE: 2,
} as const;

// ---- Message box ----
/**
 * CInfoWindow.buttonMode: the buttons of the message box (the initInfoWindow / initTipWindow argument). Any other value
 * shows no button, and no click closes the window.
 *
 * Source of truth: CInfoWindow.drawWindow (the button strip and the labels, TEXT_GROUP.INFO_WINDOW messages 0..2),
 * handleMouseDown and handleMouseMove.
 */
export const INFO_BUTTONS = {
    /** One button in the middle: "OK". */
    OK: 1,
    /** Two buttons: "OK" on the left, "Cancel" on the right. */
    OK_CANCEL: 2,
} as const;

/**
 * CInfoWindow.hoveredButton: the button under the mouse. NONE is 0, as in CMoneyWindow; the other screens and windows
 * use -1 for none.
 *
 * Source of truth: CInfoWindow.handleMouseMove (the stores) and drawWindow (the hovered button's position).
 */
export const INFO_HOVER = {
    /** No button. */
    NONE: 0,
    /** The middle button (INFO_BUTTONS.OK). */
    MIDDLE: 1,
    /** The left button (INFO_BUTTONS.OK_CANCEL). */
    LEFT: 2,
    /** The right button (INFO_BUTTONS.OK_CANCEL). */
    RIGHT: 3,
} as const;

/**
 * CInfoWindow.handleMouseDown results: the button clicked. Any button closes the window (its callers).
 *
 * Source of truth: CInfoWindow.handleMouseDown, and onInfoWindowClick, where LEAVE_GAME and RESTART_EPISODE act only on
 * OK.
 */
export const INFO_CLICK = {
    /** No button: the window stays open. */
    NONE: 0,
    /** "OK": the middle button (INFO_BUTTONS.OK) or the left one (INFO_BUTTONS.OK_CANCEL). */
    OK: 1,
    /** "Cancel": the right button (INFO_BUTTONS.OK_CANCEL). */
    CANCEL: 2,
} as const;

// ---- Widget kinds ----
/**
 * getWidgetKind() values: the kind tag that the CTextWidgetBase constructor stores.
 *
 * Source of truth: initTextWidget and initScrollBar (the kind each passes to initTextWidgetBase), and the key handlers
 * of application/windowMessages.ts, which send keys to the focused widget only when it is a TEXT_BOX.
 */
export const WIDGET_KIND = {
    /** CTextWidget: a text box. */
    TEXT_BOX: 0,
    /** CScrollBar. */
    SCROLL_BAR: 1,
} as const;
