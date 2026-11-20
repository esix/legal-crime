// Application sound: the sound-effect slots (loading the game or menu sound set, playing, stopping, volume) and
// starting / stopping the audio system.
// <imports>
import { AudioSystem } from "../../host/audio.ts";
import { int16 } from "../../runtime/mem.ts";
import { format } from "../crt.ts";
import { MENU_SOUND } from "../soundIds.ts";
import { appendErrorLog } from "../textLog.ts";
// </imports>
import type { CApp } from "../classes.ts";

// The number of CApp sound slots (CApp.soundSlots).
export const SOUND_SLOT_COUNT = 205;
// The highest sound / music volume level (CApp.soundVolume, musicVolume and the config's volumes are 0..15).
export const MAX_VOLUME_LEVEL = 15;

// Sound file names (0 = no sound) for the SOUND_SLOT_COUNT sound slots. GAME_SOUND_FILES (pointer table at
// 0x478700) is loaded for the game (mode 1): "Click.wav", "Crash.wav", 0, "Bang.wav", ...
const GAME_SOUND_FILES: (string | 0)[] = [
    "Click.wav", "Crash.wav", 0, "Bang.wav", "Business.wav", "Gun.wav", "Hit.wav", "Machgun.wav",
    "Police_s.wav", "select.wav", "Message7.wav", "Message1.wav", "Message2.wav", "Message3.wav", "Message4.wav", "Message5.wav",
    "Message6.wav", 0, 0, 0, 0, "FBIInforms.wav", "Message8.wav", 0,
    "OutOfFunds.wav", 0, "PoliceRaid.wav", "PoliceArrest1.wav", "PoliceArrest2.wav", 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    "BusinessRefuse1.wav", "BusinessRefuse2.wav", "BusinessRefuse3.wav", "BusinessRefuse4.wav", "BusinessRefuse5.wav", "ThiefSteal.wav", "CarClick.wav", "CarGo.wav",
    "NewCar.wav", "Bootlegging.wav", "CollectionCenter.wav", "Entertainment.wav", "Gambling.wav", "TroubleShooting.wav", "Shotgun.wav", "Hitman.wav",
    "Rifle.wav", "Permit.wav", "Message.wav", "HQ.wav", "TraningCenter.wav", "BusinessPay1.wav", "BusinessPay2.wav", "BusinessPay3.wav",
    "BusinessPay4.wav", "BusinessPay5.wav", "BusinessPay6.wav", 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, "BombmanArrive.wav", "BombmanClick.wav", "BombmanClickEnemy.wav", "BombmanDie.wav",
    "BombmanIdle1.wav", "BombmanIdle2.wav", "BombmanIdle3.wav", "BombmanIdle4.wav", "BombmanIdle5.wav", "BombmanOrder.wav", "BombmanOrder.wav", "BombmanOrderHurry.wav",
    "BombmanResign.wav", "CollectorHit1.wav", "CollectorHit2.wav", "CollectorHit3.wav", "GodfatherClick.wav", "GodfatherClickEnemy.wav", "GodfatherDie.wav", "GodfatherOrder.wav",
    "HitmanArrive.wav", "HitmanClick.wav", "HitmanClickEnemy.wav", "HitmanDie.wav", "HitmanIdle1.wav", "HitmanIdle2.wav", "HitmanIdle3.wav", "HitmanIdle4.wav",
    "HitmanIdle5.wav", "HitmanOrder.wav", "HitmanOrderHurry.wav", "HitmanResign.wav", "PistolArrive.wav", "PistolClick.wav", "PistolClickEnemy.wav", "PistolDie.wav",
    "PistolIdle1.wav", "PistolIdle2.wav", "PistolIdle3.wav", 0, 0, 0, 0, 0,
    0, 0, 0, 0, "PistolIdle4.wav", "PistolIdle5.wav", "PistolOrder.wav", "PistolOrderHurry.wav",
    "PistolResign.wav", "ShotgunArrive.wav", "ShotgunClick.wav", "ShotgunClickEnemy.wav", "ShotgunDie.wav", "ShotgunIdle1.wav", "ShotgunIdle2.wav", "ShotgunIdle3.wav",
    "ShotgunIdle4.wav", "ShotgunIdle5.wav", "ShotgunOrder.wav", "ShotgunOrderHurry.wav", "ShotgunResign.wav", "SniperArrive.wav", "SniperClick.wav", "SniperClickEnemy.wav",
    "SniperDie.wav", "SniperIdle1.wav", "SniperIdle2.wav", "SniperIdle3.wav", "SniperIdle4.wav", "SniperIdle5.wav", "SniperOrder.wav", "SniperOrderHurry.wav",
    "SniperResign.wav", "ThiefArrive.wav", "ThiefClick.wav", "ThiefClickEnemy.wav", "ThiefDie.wav", "ThiefIdle1.wav", "ThiefIdle2.wav", "ThiefIdle3.wav",
    "ThiefIdle4.wav", "ThiefIdle5.wav", "ThiefOrder.wav", "ThiefOrderHurry.wav", "ThiefResign.wav", "ThompsonArrive.wav", "ThompsonClick.wav", "ThompsonClickEnemy.wav",
    "ThompsonDie.wav", "ThompsonIdle1.wav", "ThompsonIdle2.wav", "ThompsonIdle3.wav", "ThompsonIdle4.wav", "ThompsonIdle5.wav", "ThompsonOrder.wav", "ThompsonOrderHurry.wav",
    "ThompsonResign.wav", "ThugArrive.wav", "ThugClick.wav", "ThugClickEnemy.wav", "ThugDie.wav", "ThugIdle1.wav", "ThugIdle2.wav", "ThugIdle3.wav",
    "ThugIdle4.wav", "ThugIdle5.wav", "ThugOrder.wav", "ThugOrderHurry.wav", "ThugResign.wav",
];
// MENU_SOUND_FILES (pointer table at 0x477a1c) is loaded for the menus (SOUND_SET.MENU or any mode other than GAME
// / RELEASE); only 7 slots used.
const MENU_SOUND_FILES = (() => {
    const t = new Array(SOUND_SLOT_COUNT).fill(0);
    t[MENU_SOUND.BUTTON_CLICK] = "ButtonClick.wav";
    t[MENU_SOUND.OVER_BUTTON] = "OverButton.wav";
    t[MENU_SOUND.WELCOME] = "Welcome.wav";
    t[MENU_SOUND.NEW_GAME] = "NewGame.wav";
    t[MENU_SOUND.NEW_GAMER] = "NewGamer.wav";
    t[MENU_SOUND.WIN_EFFECT] = "WinEffect.wav";
    t[MENU_SOUND.LOSE_EFFECT] = "LoseEffect.wav";
    return t;
})();

// The modes of loadSoundSlots: the menu sounds (MENU_SOUND_FILES; any mode other than GAME and RELEASE), the game
// sounds (GAME_SOUND_FILES), or release every slot.
export const SOUND_SET = { MENU: 0, GAME: 1, RELEASE: 2 };

// Original: sub_41d255 at 0x41d255
/**
 * Loads all sound slots from a name table (GAME, or MENU / any other mode) or releases them (RELEASE).
 *
 * mode (a SOUND_SET) is read as a signed 16-bit value. GAME: (re)load every slot from GAME_SOUND_FILES; RELEASE:
 * release every slot; any other mode: load from MENU_SOUND_FILES (slots whose name pointer is 0 are released
 * instead).
 */
export function loadSoundSlots(app: CApp, mode: number) {
    let msgBuf = "";
    if (app.audio === 0) {
        return;
    }
    const kind = int16(mode);
    if (kind === SOUND_SET.GAME) {
        let i = 0;
        for (;;) {
            const slot = app.soundSlots[i];
            slot.unloadSound();
            const name = GAME_SOUND_FILES[i];
            if (name !== 0) {
                if (slot.loadSound(name) !== 0) {
                    msgBuf = format("%s (%ld) sound effect loading failed!", GAME_SOUND_FILES[i], i);
                    appendErrorLog(msgBuf, 2982);
                }
                const vol = app.config.getSoundVolume();
                app.soundSlots[i].setVolumeLevel(vol);
            }
            i = i + 1;
            if (i >= SOUND_SLOT_COUNT) {
                break;
            }
        }
        return;
    }
    if (kind === SOUND_SET.RELEASE) {
        let i = 0;
        for (;;) {
            app.soundSlots[i].unloadSound();
            i = i + 1;
            if (i >= SOUND_SLOT_COUNT) {
                break;
            }
        }
        return;
    }
    // every other mode
    let i = 0;
    for (;;) {
        if (MENU_SOUND_FILES[i] !== 0) {
            if (app.soundSlots[i].loadSound(MENU_SOUND_FILES[i]) !== 0) {
                msgBuf = format("%s (%ld) sound effect loading failed!", MENU_SOUND_FILES[i], i);
                appendErrorLog(msgBuf, 3002);
            }
            const vol = app.config.getSoundVolume();
            app.soundSlots[i].setVolumeLevel(vol);
        } else {                                             // the branch above rejoins after the release
            app.soundSlots[i].unloadSound();
        }
        i = i + 1;
        if (i >= SOUND_SLOT_COUNT) {
            break;
        }
    }
    return;
}

// Original: sub_41a4f0 at 0x41a4f0
/**
 * Starts the sound system, loads the sound slots and sets full master volume.
 *
 * The original also created the DirectSound primary buffer (22050 Hz stereo 16-bit) here.
 */
export function startAudio(app: CApp) {
    app.audio = new AudioSystem();
    loadSoundSlots(app, SOUND_SET.MENU);
    app.audio.setMasterVolume(0);
}

// Original: sub_41a4d0 at 0x41a4d0
/**
 * Shuts the sound system down.
 *
 * No null test.
 */
export function shutdownAudio(app: CApp) {
    (app.audio as AudioSystem).shutdown();
    app.audio = 0;
}

// Original: sub_41d670 at 0x41d670
/**
 * Plays a sound slot (nothing when sound is off or the sound volume is 0).
 *
 * An index >= SOUND_SLOT_COUNT plays slot 0.
 */
export function playSound(app: CApp, slotIndex: number, loop: number) {
    let slotIdx = slotIndex;
    if (app.audio === 0) {
        return;
    }
    if (app.config.getSoundVolume() === 0) {
        return;
    }
    if (!(slotIdx < SOUND_SLOT_COUNT)) {
        slotIdx = 0;
    }
    // slotIdx is never negative: every caller passes a non-negative index.
    app.soundSlots[slotIdx].playSound(loop);
}

// Original: sub_41eaa0 at 0x41eaa0
/** Stops a sound slot and rewinds it to position 0. */
export function stopSound(app: CApp, slotIndex: number) {
    let idx = slotIndex;
    if (app.audio !== 0) {
        if ((idx | 0) >= SOUND_SLOT_COUNT) {
            idx = 0;
        }
        // Original bug: a negative index passes the signed bound check and indexes before the start of the
        // soundSlots array in the original; ported literally.
        const slot = app.soundSlots[idx];
        slot.stopSound();
        slot.rewind();
    }
    return;
}

// Original: sub_41e9c0 at 0x41e9c0
/**
 * Applies a volume level to every sound slot.
 *
 * applySoundVolume (application/windowMessages.ts, the volume keys) is the same loop at a separate site of the
 * original, inside CApp.windowProc; the two are kept apart.
 */
export function setSoundVolume(app: CApp, level: number) {
    let i = 0;
    do {
        app.soundSlots[i].setVolumeLevel(level);
        i = i + 1;
    } while (i < SOUND_SLOT_COUNT);
    return;
}
