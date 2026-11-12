// Sound slot ids: the first argument of playGameSound (app.ts) and CApp.playSound.
// The 0xcd sound slots are loaded from one of two name tables in application/sound.ts: GAME_SOUND_FILES while the game screen
// is open (CGameScreen loads it on entry and switches back on exit), MENU_SOUND_FILES in the menus. The same id
// therefore plays a different file in the menus: use MENU_SOUND there. Only the ids the code plays are named.
// Ids the code plays that have no file in the loaded table (so they are silent) are not named either: 2 (CCop),
// 0x1d (CPoliceRaidCommand), 0x2c and 0x2d (CPlayer).

/** Sound ids while the game screen is open: indices into GAME_SOUND_FILES, named after their wave file. */
export const SOUND = {
    /** Click.wav: also MENU_SOUND.BUTTON_CLICK in the menus. */
    CLICK: 0x0,
    /** Crash.wav: a cadillac, business or HQ is destroyed. */
    CRASH: 0x1,
    /** Bang.wav. */
    BANG: 0x3,
    /** Business.wav. */
    BUSINESS: 0x4,
    /** Gun.wav. */
    GUN: 0x5,
    /** Hit.wav. */
    HIT: 0x6,
    /** Machgun.wav. */
    MACHGUN: 0x7,
    /** Police_s.wav. */
    POLICE_S: 0x8,
    /** select.wav: a map object is selected. */
    SELECT: 0x9,
    /** Message7.wav: also MENU_SOUND.WELCOME in the menus. */
    MESSAGE7: 0xa,
    /** Message1.wav. */
    MESSAGE1: 0xb,
    /** Message2.wav. */
    MESSAGE2: 0xc,
    /** Message3.wav. */
    MESSAGE3: 0xd,
    /** Message4.wav. */
    MESSAGE4: 0xe,
    /** Message5.wav. */
    MESSAGE5: 0xf,
    /** Message6.wav. */
    MESSAGE6: 0x10,
    /** FBIInforms.wav. */
    FBI_INFORMS: 0x15,
    /** Message8.wav: also MENU_SOUND.NEW_GAME in the menus. */
    MESSAGE8: 0x16,
    /** OutOfFunds.wav: also MENU_SOUND.WIN_EFFECT in the menus. */
    OUT_OF_FUNDS: 0x18,
    /** PoliceRaid.wav. */
    POLICE_RAID: 0x1a,
    /** PoliceArrest1.wav. */
    POLICE_ARREST1: 0x1b,
    /** PoliceArrest2.wav. */
    POLICE_ARREST2: 0x1c,
    /** BusinessRefuse1.wav. */
    BUSINESS_REFUSE1: 0x30,
    /** BusinessRefuse2.wav. */
    BUSINESS_REFUSE2: 0x31,
    /** BusinessRefuse3.wav. */
    BUSINESS_REFUSE3: 0x32,
    /** BusinessRefuse4.wav. */
    BUSINESS_REFUSE4: 0x33,
    /** BusinessRefuse5.wav. */
    BUSINESS_REFUSE5: 0x34,
    /** ThiefSteal.wav. */
    THIEF_STEAL: 0x35,
    /** CarClick.wav. */
    CAR_CLICK: 0x36,
    /** CarGo.wav. */
    CAR_GO: 0x37,
    /** NewCar.wav. */
    NEW_CAR: 0x38,
    /** Bootlegging.wav. */
    BOOTLEGGING: 0x39,
    /** CollectionCenter.wav. */
    COLLECTION_CENTER: 0x3a,
    /** Entertainment.wav. */
    ENTERTAINMENT: 0x3b,
    /** Gambling.wav. */
    GAMBLING: 0x3c,
    /** TroubleShooting.wav. */
    TROUBLE_SHOOTING: 0x3d,
    /** Shotgun.wav. */
    SHOTGUN: 0x3e,
    /** Hitman.wav. */
    HITMAN: 0x3f,
    /** Rifle.wav. */
    RIFLE: 0x40,
    /** Message.wav. */
    MESSAGE: 0x42,
    /** HQ.wav. */
    HQ: 0x43,
    /** TraningCenter.wav. */
    TRAINING_CENTER: 0x44,
    /** BusinessPay1.wav. */
    BUSINESS_PAY1: 0x45,
    /** BusinessPay2.wav. */
    BUSINESS_PAY2: 0x46,
    /** BusinessPay3.wav. */
    BUSINESS_PAY3: 0x47,
    /** BusinessPay4.wav. */
    BUSINESS_PAY4: 0x48,
    /** BusinessPay5.wav. */
    BUSINESS_PAY5: 0x49,
    /** BusinessPay6.wav. */
    BUSINESS_PAY6: 0x4a,
    /** BombmanArrive.wav. */
    BOMBMAN_ARRIVE: 0x5c,
    /** BombmanClick.wav. */
    BOMBMAN_CLICK: 0x5d,
    /** BombmanClickEnemy.wav. */
    BOMBMAN_CLICK_ENEMY: 0x5e,
    /** BombmanDie.wav. */
    BOMBMAN_DIE: 0x5f,
    /** BombmanIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    BOMBMAN_IDLE1: 0x60,
    /** BombmanOrder.wav. */
    BOMBMAN_ORDER: 0x66,
    /** BombmanOrderHurry.wav. */
    BOMBMAN_ORDER_HURRY: 0x67,
    /** BombmanResign.wav. */
    BOMBMAN_RESIGN: 0x68,
    /** CollectorHit1.wav. */
    COLLECTOR_HIT1: 0x69,
    /** CollectorHit2.wav. */
    COLLECTOR_HIT2: 0x6a,
    /** CollectorHit3.wav. */
    COLLECTOR_HIT3: 0x6b,
    /** GodfatherClick.wav. */
    GODFATHER_CLICK: 0x6c,
    /** GodfatherClickEnemy.wav. */
    GODFATHER_CLICK_ENEMY: 0x6d,
    /** GodfatherDie.wav. */
    GODFATHER_DIE: 0x6e,
    /** GodfatherOrder.wav. */
    GODFATHER_ORDER: 0x6f,
    /** HitmanArrive.wav. */
    HITMAN_ARRIVE: 0x70,
    /** HitmanClick.wav. */
    HITMAN_CLICK: 0x71,
    /** HitmanDie.wav. */
    HITMAN_DIE: 0x73,
    /** HitmanIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    HITMAN_IDLE1: 0x74,
    /** HitmanOrder.wav. */
    HITMAN_ORDER: 0x79,
    /** HitmanOrderHurry.wav. */
    HITMAN_ORDER_HURRY: 0x7a,
    /** HitmanResign.wav. */
    HITMAN_RESIGN: 0x7b,
    /** PistolArrive.wav. */
    PISTOL_ARRIVE: 0x7c,
    /** PistolClick.wav. */
    PISTOL_CLICK: 0x7d,
    /** PistolClickEnemy.wav. */
    PISTOL_CLICK_ENEMY: 0x7e,
    /** PistolDie.wav. */
    PISTOL_DIE: 0x7f,
    /**
     * PistolIdle1.wav: the first of five idle lines; the code adds (tick count % 5) (slots 0x83 and 0x84 are empty, so
     * two of the five are silent).
     */
    PISTOL_IDLE1: 0x80,
    /** PistolOrder.wav. */
    PISTOL_ORDER: 0x8e,
    /** PistolOrderHurry.wav. */
    PISTOL_ORDER_HURRY: 0x8f,
    /** PistolResign.wav. */
    PISTOL_RESIGN: 0x90,
    /** ShotgunArrive.wav. */
    SHOTGUN_ARRIVE: 0x91,
    /** ShotgunClick.wav. */
    SHOTGUN_CLICK: 0x92,
    /** ShotgunClickEnemy.wav. */
    SHOTGUN_CLICK_ENEMY: 0x93,
    /** ShotgunDie.wav. */
    SHOTGUN_DIE: 0x94,
    /** ShotgunIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    SHOTGUN_IDLE1: 0x95,
    /** ShotgunOrder.wav. */
    SHOTGUN_ORDER: 0x9a,
    /** ShotgunOrderHurry.wav. */
    SHOTGUN_ORDER_HURRY: 0x9b,
    /** ShotgunResign.wav. */
    SHOTGUN_RESIGN: 0x9c,
    /** SniperArrive.wav. */
    SNIPER_ARRIVE: 0x9d,
    /** SniperClick.wav. */
    SNIPER_CLICK: 0x9e,
    /** SniperClickEnemy.wav. */
    SNIPER_CLICK_ENEMY: 0x9f,
    /** SniperDie.wav. */
    SNIPER_DIE: 0xa0,
    /** SniperIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    SNIPER_IDLE1: 0xa1,
    /** SniperOrder.wav. */
    SNIPER_ORDER: 0xa6,
    /** SniperOrderHurry.wav. */
    SNIPER_ORDER_HURRY: 0xa7,
    /** SniperResign.wav. */
    SNIPER_RESIGN: 0xa8,
    /** ThiefClick.wav. */
    THIEF_CLICK: 0xaa,
    /** ThiefClickEnemy.wav. */
    THIEF_CLICK_ENEMY: 0xab,
    /** ThiefDie.wav. */
    THIEF_DIE: 0xac,
    /** ThiefIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    THIEF_IDLE1: 0xad,
    /** ThiefOrder.wav. */
    THIEF_ORDER: 0xb2,
    /** ThiefOrderHurry.wav. */
    THIEF_ORDER_HURRY: 0xb3,
    /** ThiefResign.wav. */
    THIEF_RESIGN: 0xb4,
    /** ThompsonArrive.wav. */
    THOMPSON_ARRIVE: 0xb5,
    /** ThompsonClick.wav. */
    THOMPSON_CLICK: 0xb6,
    /** ThompsonClickEnemy.wav. */
    THOMPSON_CLICK_ENEMY: 0xb7,
    /** ThompsonDie.wav. */
    THOMPSON_DIE: 0xb8,
    /** ThompsonIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    THOMPSON_IDLE1: 0xb9,
    /** ThompsonOrder.wav. */
    THOMPSON_ORDER: 0xbe,
    /** ThompsonOrderHurry.wav. */
    THOMPSON_ORDER_HURRY: 0xbf,
    /** ThompsonResign.wav. */
    THOMPSON_RESIGN: 0xc0,
    /** ThugArrive.wav. */
    THUG_ARRIVE: 0xc1,
    /** ThugClick.wav. */
    THUG_CLICK: 0xc2,
    /** ThugClickEnemy.wav. */
    THUG_CLICK_ENEMY: 0xc3,
    /** ThugDie.wav. */
    THUG_DIE: 0xc4,
    /** ThugIdle1.wav: the first of five idle lines; the code adds (tick count % 5). */
    THUG_IDLE1: 0xc5,
    /** ThugOrder.wav. */
    THUG_ORDER: 0xca,
    /** ThugOrderHurry.wav. */
    THUG_ORDER_HURRY: 0xcb,
    /** ThugResign.wav. */
    THUG_RESIGN: 0xcc,
} as const;

/** Sound ids in the menus and the game end screen: indices into MENU_SOUND_FILES, named after their wave file. */
export const MENU_SOUND = {
    /** ButtonClick.wav. */
    BUTTON_CLICK: 0,
    /** OverButton.wav: the mouse moves onto a button. */
    OVER_BUTTON: 9,
    /** Welcome.wav. */
    WELCOME: 0xa,
    /** NewGame.wav: a game is added to or updated in the game list. */
    NEW_GAME: 0x16,
    /** NewGamer.wav: a player joins the lobby. */
    NEW_GAMER: 0x17,
    /** WinEffect.wav: the game end screen after a win. */
    WIN_EFFECT: 0x18,
    /** LoseEffect.wav: the game end screen after a loss. */
    LOSE_EFFECT: 0x19,
} as const;
