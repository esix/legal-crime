// WinMM / MSVFW32 host layer: MCI CD audio and the MCIWnd video window.
//
// Host behaviour, with the host media switch H.media on (the browser; state.ts):
//  * CD audio: a CD drive holding the game's CD (media_index.ts: 14 tracks, track 1 data, tracks 2-14 the music).
//    MCI "cdaudio" opens; a played track is heard through media.ts, and its end is a host event at the host tick its
//    length gives (msgqueue.ts hostScheduleAt), which posts MM_MCINOTIFY to the main window.
//    The game's music level sets the volume of the music and the videos (setMediaVolume, a Divergence in
//    CCDAudio.setMusicLevel).
//  * Welcome.avi / Final.avi open as the videos of media_index.ts: MCIWndCreateA gives the window its native size,
//    MCI_PLAY shows the video (media.ts) and the end of its video stream is a host event that posts
//    MCIWNDM_NOTIFYMODE MCI_MODE_STOP to the parent.
// With H.media off (the replay scenarios recorded before the media existed):
//  * CD audio behaves as missing: MCI_OPEN of "cdaudio" fails exactly as with no CD drive (the original then logs
//    "Couldn't initialize CD Audio."), so no music plays: the music volume keys, the preferences' music slider and
//    every music mode change (CCDAudio) do nothing audible.
//  * Welcome.avi / Final.avi cannot be opened. MCIWndCreateA still creates the window, and MCI_PLAY treats the
//    video as zero-length and already finished (see mciWndSendMessage).
//
// Exports (Win32 imports): mciSendCommandA, MCIWndCreateA. Port-only: setMediaVolume (the music level).
// Exports (USER32 imports whose only call sites, in CVideoPlayer.openVideoWindow, take the MCIWnd window):
// GetWindowRect, MoveWindow.
// Helpers: isMciWnd, mciWndGetWindowRect, mciWndMoveWindow, mciWndSendMessage (the window's hostWndProc, reached
// through user32.ts SendMessageA), mciWndDestroyWindow (its hostDestroy, reached through user32.ts DestroyWindow).
import { H } from "./state.ts";
import { PostMessageA, hostRegisterChildWindow } from "./user32.ts";
import { hostCancel, hostScheduleAt } from "./msgqueue.ts";
import { dbToGain } from "./audio.ts";
import { musicPlay, mediaSetVolume, musicStop, videoCreate, videoDestroy, videoMove, videoPlay } from "./media.ts";
import {
    CD_FRAMES_PER_SECOND, CD_LEADOUT, CD_TRACK_AUDIO, CD_TRACK_COUNT, CD_TRACK_START, VIDEOS, cdTrackFile
} from "./media_index.ts";
import { cstrToJs } from "./text.ts";
import { hostTickMs } from "../runtime/hosttime.ts";
import { rd32, wr32 } from "../runtime/mem.ts";
import {
    MCI_CLOSE, MCI_FORMAT_TMSF, MCI_FROM, MCI_MODE_NOT_READY, MCI_MODE_PLAY, MCI_MODE_STOP, MCI_NOTIFY,
    MCI_NOTIFY_ABORTED, MCI_NOTIFY_SUCCESSFUL, MCI_NOTIFY_SUPERSEDED, MCI_OPEN, MCI_OPEN_TYPE, MCI_OPEN_TYPE_ID,
    MCI_PLAY, MCI_SET, MCI_SET_TIME_FORMAT, MCI_STATUS, MCI_STATUS_ITEM, MCI_STATUS_NUMBER_OF_TRACKS, MCI_STOP, MCI_TO,
    MCIWNDM_NOTIFYMODE, MM_MCINOTIFY
} from "../runtime/winsdk.ts";
import type { ChildWindow, HostModule, Hwnd, LParam, MainWindow, WParam } from "./state.ts";
import type { VideoEntry } from "./media_index.ts";
import type { CText } from "../runtime/mem.ts";
import type { Rect } from "../port/structs.ts";

// The host media switch (state.ts H.media): on unless the page set window.hostMedia = false before the game loaded
// (the replay harness does, for the scenarios without "media": true).
H.media = !(typeof window !== "undefined" && (window as Window & { hostMedia?: boolean }).hostMedia === false);

// The MCIWnd host window object (MCIWndCreateA).
export interface MciWindow extends ChildWindow {
    kind: "MCIWnd";
    style: number;
    file: string;
    mode: number;
    x: number;
    y: number;
    w: number;
    h: number;
    video: VideoEntry | null;     // the opened video, null when the file could not be opened
    endEvent: object | null;      // the host event that ends the playing video (hostScheduleAt), null otherwise
}

// ---------------------------------------------------------------------------------------------
// MCI CD audio (CCDAudio)
// ---------------------------------------------------------------------------------------------

// mmsystem.h MCIERR_BASE (256) + n.
// Assumption: the exact MCIERR that Windows returns for "cdaudio" without a CD drive is not
// recorded; any nonzero value is equivalent for the game (every result is only tested for 0).
// MCIERR_INVALID_DEVICE_NAME = MCIERR_BASE (256) + 7 is used.
const MCIERR_INVALID_DEVICE_NAME = 263;
// mmsystem.h MCIERR_INVALID_DEVICE_ID = MCIERR_BASE + 1: any command to a device id that is not open
// (MCI_CLOSE/STOP on an unopened or closed id return nonzero).
const MCIERR_INVALID_DEVICE_ID = 257;
// mmsystem.h MCIERR_HARDWARE = MCIERR_BASE + 6.
const MCIERR_HARDWARE = 262;
// mmsystem.h MCIERR_OUTOFRANGE = MCIERR_BASE + 26.
const MCIERR_OUTOFRANGE = 282;

// Assumption: the device id MCI_OPEN gives the CD device (MCI numbers open devices from 1; the game opens no other).
const CD_DEVICE_ID = 1;
// mmsystem.h MCI_FORMAT_MSF: the time format of a cdaudio device just opened.
const MCI_FORMAT_MSF = 2;

// MCI_OPEN_PARMS as CCDAudio passes it.
interface MciOpenParms {
    deviceId: number;
    deviceType: string;
}

// The open CD device (null when closed or never opened).
interface CdDevice {
    timeFormat: number;
    playing: { endEvent: object } | null;           // a play in progress and the host event that ends it
    notify: { hwnd: Hwnd, to: number } | null;      // the notification a play asked for (MCI_NOTIFY), pending
}
let cd: CdDevice | null = null;

/**
 * mciSendCommandA — CCDAudio sends MCI_OPEN 0x803 / MCI_SET 0x80d / MCI_STATUS 0x814 / MCI_PLAY 0x806 /
 * MCI_STOP 0x808 / MCI_CLOSE 0x804; parameter blocks are raw Uint8Array, except MCI_OPEN's
 * { deviceId, deviceType }.
 *
 * Without media (H.media off) MCI_OPEN of "cdaudio" returns a nonzero MCIERR and writes nothing, and every other
 * command fails because no device id is ever valid. With media, the commands act on the CD device (cdCommand).
 */
export function mciSendCommandA(IDDevice: number, uMsg: number, fdwCommand: number, dwParam: MciOpenParms | Uint8Array | 0): number {
    if (uMsg === MCI_OPEN) {
        if ((fdwCommand & MCI_OPEN_TYPE) && !(fdwCommand & MCI_OPEN_TYPE_ID)) {
            const parms = dwParam as MciOpenParms;
            if (parms.deviceType.toLowerCase() === "cdaudio") {
                if (!H.media) return MCIERR_INVALID_DEVICE_NAME;
                // Assumption: the game opens the device once (CApp.initWindowAndDisplay; a failed play closes it, but
                // CCDAudio.isDeviceOpen stays 1, so it is never opened again).
                if (cd !== null) throw new Error("mciSendCommandA: a second MCI_OPEN of cdaudio has no game call site");
                cd = { timeFormat: MCI_FORMAT_MSF, playing: null, notify: null };
                parms.deviceId = CD_DEVICE_ID;
                return 0;
            }
        }
        // Assumption: the game opens no other MCI device.
        throw new Error("mciSendCommandA: MCI_OPEN form not used by the game (flags 0x" + (fdwCommand >>> 0).toString(16) + ")");
    }
    if (cd === null || IDDevice !== CD_DEVICE_ID) return MCIERR_INVALID_DEVICE_ID;
    return cdCommand(cd, uMsg, fdwCommand >>> 0, dwParam as Uint8Array | 0);
}

/**
 * A command to the open CD device: the forms CCDAudio sends.
 *
 * MCI_SET (MCI_SET_TIME_FORMAT): only TMSF. MCI_STATUS (MCI_STATUS_ITEM, MCI_STATUS_NUMBER_OF_TRACKS): 14.
 * MCI_PLAY (MCI_NOTIFY | MCI_FROM | MCI_TO, TMSF): cdPlay. MCI_STOP: stops (a pending notification is aborted); a
 * stopped device stops again without error. MCI_CLOSE: stops as MCI_STOP and closes; the id is then invalid.
 *
 * Helper (not an original function).
 */
function cdCommand(dev: CdDevice, uMsg: number, flags: number, parms: Uint8Array | 0): number {
    if (uMsg === MCI_SET && flags === MCI_SET_TIME_FORMAT) {
        const format = rd32(parms as Uint8Array, 4);              // MCI_SET_PARMS.dwTimeFormat
        if (format !== MCI_FORMAT_TMSF) throw new Error("mciSendCommandA: time format " + format + " not used by the game");
        dev.timeFormat = format;
        return 0;
    }
    if (uMsg === MCI_STATUS && flags === MCI_STATUS_ITEM && rd32(parms as Uint8Array, 8) === MCI_STATUS_NUMBER_OF_TRACKS) {
        wr32(parms as Uint8Array, 4, CD_TRACK_COUNT);           // MCI_STATUS_PARMS.dwReturn
        return 0;
    }
    if (uMsg === MCI_PLAY && flags === (MCI_NOTIFY | MCI_FROM | MCI_TO) && dev.timeFormat === MCI_FORMAT_TMSF) {
        return cdPlay(dev, parms as Uint8Array);
    }
    if (uMsg === MCI_STOP && flags === 0) {
        cdStop(dev);
        return 0;
    }
    if (uMsg === MCI_CLOSE && flags === 0) {
        // Assumption: closing stops the music, and a pending notification is aborted as by MCI_STOP (the game closes
        // only a stopped device: after a failed play, and at exit after WM_DESTROY stopped it).
        cdStop(dev);
        cd = null;
        return 0;
    }
    throw new Error("mciSendCommandA: command 0x" + uMsg.toString(16) + " flags 0x" + flags.toString(16) + " not used by the game");
}

/**
 * A TMSF position (track | minute << 8 | second << 16 | frame << 24) as a CD address, or -1 for a track not on the
 * CD. Helper (not an original function).
 */
function tmsfToAddress(tmsf: number): number {
    const track = tmsf & 0xff;
    if (track < 1 || track > CD_TRACK_COUNT) return -1;
    const m = (tmsf >>> 8) & 0xff, s = (tmsf >>> 16) & 0xff, f = (tmsf >>> 24) & 0xff;
    return CD_TRACK_START[track] + (m * 60 + s) * CD_FRAMES_PER_SECOND + f;
}

/**
 * MCI_PLAY from dwFrom to dwTo (TMSF) with MCI_NOTIFY: the end of the range is a host event that posts
 * MM_MCINOTIFY (MCI_NOTIFY_SUCCESSFUL, device id).
 *
 * CCDAudio.play passes track N to track N+1, which plays track N whole (a track plays from its TOC address to the next
 * track's). Errors, which start nothing and keep a play in progress going:
 *  * a position on no track (track 0 or past the last: the game's track 14 to "track 15"), or dwTo before dwFrom:
 *    MCIERR_OUTOFRANGE. Assumption: Wine's mcicda returns this for an end on no track (its TMSF conversion gives
 *    frame 0, before the start); what Windows returns is not recorded, and the game tests only for nonzero.
 *  * Divergence (the user's choice): a range starting on the data track 1 plays the next audio track, 2, whole.
 *    CCDAudio.pickNextTrack can pick track 1 (one clock value in 13). Assumption about the original: the drive
 *    refused to play audio from a data track and Windows' driver reported a nonzero error (MCIERR_HARDWARE is the
 *    likely value; nothing records it), after which CCDAudio.play closes the device and the music is off for the
 *    rest of the session. Wine's mcicda skips forward to the next audio track, as the port does now. The game code
 *    is unchanged: the play succeeds, so the device stays open and the track's end picks the next one.
 * A play in progress whose notification is pending is replaced; that notification is posted as MCI_NOTIFY_SUPERSEDED
 * when the new play ends at the same position, else MCI_NOTIFY_ABORTED (MM_MCINOTIFY documentation: a play that
 * keeps the end position does not abort the earlier notification, and a new command asking for notification
 * supersedes it; one that interrupts the command sends only ABORTED). The game's handler ignores both.
 *
 * Divergence: dwCallback (+0) should hold the main window's HWND, but CCDAudio.play writes the bytes of a host window
 * object, which are 0. The host posts the notification to the main window (H.hwnd), the only window the game ever
 * names there.
 *
 * Helper (not an original function).
 */
function cdPlay(dev: CdDevice, parms: Uint8Array): number {
    let from = tmsfToAddress(rd32(parms, 4));                 // MCI_PLAY_PARMS.dwFrom
    let to = tmsfToAddress(rd32(parms, 8));                   // MCI_PLAY_PARMS.dwTo
    if (from < 0 || to < 0 || to < from) return MCIERR_OUTOFRANGE;
    let track = rd32(parms, 4) & 0xff;
    if (!CD_TRACK_AUDIO[track]) {
        // Divergence: skip the data track (see above): play the next audio track whole.
        while (track <= CD_TRACK_COUNT && !CD_TRACK_AUDIO[track]) track++;
        if (track > CD_TRACK_COUNT) return MCIERR_HARDWARE;
        from = CD_TRACK_START[track];
        to = track < CD_TRACK_COUNT ? CD_TRACK_START[track + 1] : CD_LEADOUT;
    }
    const next = track < CD_TRACK_COUNT ? CD_TRACK_START[track + 1] : CD_LEADOUT;
    // Assumption: the game plays one whole track; a range ending in a later track has no game call site.
    if (to > next) throw new Error("mciSendCommandA: MCI_PLAY across tracks is not used by the game");
    if (dev.notify !== null) {
        const old = dev.notify;
        dev.notify = null;
        postCdNotify(old.hwnd, old.to === to ? MCI_NOTIFY_SUPERSEDED : MCI_NOTIFY_ABORTED);
    }
    cdStopPlaying(dev);
    const now = hostTickMs();
    // The range's length in host milliseconds, rounded up: the notification comes after the last CD frame was heard.
    const end = (now + Math.ceil((to - from) * 1000 / CD_FRAMES_PER_SECOND)) >>> 0;
    dev.notify = { hwnd: H.hwnd, to };
    dev.playing = {
        endEvent: hostScheduleAt(end, () => {
            dev.playing = null;
            musicStop();
            const n = dev.notify;
            dev.notify = null;
            if (n !== null) postCdNotify(n.hwnd, MCI_NOTIFY_SUCCESSFUL);
        }),
    };
    // The file holds the track from its TOC address; the play starts (from - track start) frames into it.
    musicPlay(cdTrackFile(track), (now - Math.round((from - CD_TRACK_START[track]) * 1000 / CD_FRAMES_PER_SECOND)) >>> 0);
    return 0;
}

/**
 * Sets the volume of the CD music and of the video windows' sound, in hundredths of a dB (0 = full, -10000 or less =
 * silence).
 *
 * Port-only host call (not a Win32 import), from the game's music level: CCDAudio.setMusicLevel and
 * CApp.initWindowAndDisplay call it (a Divergence: the original never applies its music level, see setMusicLevel).
 * The real CD's and video's volumes were the system mixer's. With H.media off there is no media element, so only the
 * stored volume changes.
 */
export function setMediaVolume(volume: number): void {
    mediaSetVolume(volume <= -10000 ? 0 : Math.min(1, dbToGain(volume)));
}

/** MCI_STOP: aborts a pending notification and stops the play in progress. Helper (not an original function). */
function cdStop(dev: CdDevice): void {
    if (dev.notify !== null) {
        const old = dev.notify;
        dev.notify = null;
        postCdNotify(old.hwnd, MCI_NOTIFY_ABORTED);
    }
    cdStopPlaying(dev);
}

/** Ends the play in progress, if any: cancels its end event and stops the music. Helper (not an original function). */
function cdStopPlaying(dev: CdDevice): void {
    if (dev.playing === null) return;
    hostCancel(dev.playing.endEvent);
    dev.playing = null;
    musicStop();
}

/** Posts MM_MCINOTIFY (wParam = reason, lParam = device id) to hwnd, unless it is gone. Helper. */
function postCdNotify(hwnd: Hwnd, reason: number): void {
    if (hwnd === 0 || hwnd.destroyed) return;
    PostMessageA(hwnd, MM_MCINOTIFY, reason, CD_DEVICE_ID);
}

// ---------------------------------------------------------------------------------------------
// MCIWnd video window (CVideoPlayer.openVideoWindow)
// ---------------------------------------------------------------------------------------------

/**
 * MCIWndCreateA (MSVFW32) — sole call site CVideoPlayer.openVideoWindow:
 * MCIWndCreateA(parent HWND, hInstance, 0x10a, szFile).
 *
 * The result is passed to GetWindowRect (0 → "Out of memory ..."), MoveWindow, SendMessageA(0x806) and later
 * DestroyWindow.
 *
 * With H.media on, szFile names a video of media_index.ts ("Welcome.avi" or "Final.avi": the registry has no video
 * directory, so the name comes alone): the window opens it, mode MCI_MODE_STOP, sized to the video, and shows it
 * (media.ts videoCreate). Style 0x10a sets no WS_ bits, so MCIWnd makes it a child window with WS_CHILD | WS_BORDER |
 * WS_VISIBLE (MCIWndCreate documentation: the default styles for a window with a parent; Wine's msvfw32 mciwnd.c
 * does the same), and sizes it so that its client area is the video's native size, without a play bar
 * (MCIWNDF_NOPLAYBAR): with the 1-pixel WS_BORDER on each side the window rectangle is 642x482, at (0, 0) of the
 * parent until the game moves it (the parent is the full-screen popup at (0, 0), so these are screen coordinates).
 *
 * Otherwise (H.media off, or another file) the child window is created anyway, mode MCI_MODE_NOT_READY; the MCI_PLAY
 * that follows posts MCIWNDM_NOTIFYMODE STOP (zero-length video, see mciWndSendMessage). Nothing is rendered for it.
 * Divergence: the real window shows its border and background and, because MCIWNDF_NOERRORDLG is not in 0x10a, an
 * MCI error box.
 */
export function MCIWndCreateA(hwndParent: MainWindow | 0, hInstance: HostModule | 0, dwStyle: number, szFile: CText): MciWindow {
    const file = cstrToJs(szFile);
    const video = H.media && Object.hasOwn(VIDEOS, file.toLowerCase()) ? VIDEOS[file.toLowerCase()] : null;
    const w = {
        kind: "MCIWnd" as const,
        parent: hwndParent,
        hInstance,
        style: dwStyle >>> 0,                 // 0x10a = NOPLAYBAR 2 | NOMENU 8 | NOTIFYMODE 0x100
        file,
        mode: video !== null ? MCI_MODE_STOP : MCI_MODE_NOT_READY,
        // Window rectangle in parent client (= screen, popup at (0,0)) coordinates: the native video size + 1 px
        // WS_BORDER each side, at (0,0) of the parent.
        // Assumption: with no media the native size is taken as 0x0, so the window is 2x2. Affects only the video
        // player's centring arithmetic.
        x: 0, y: 0, w: video !== null ? video.width + 2 : 2, h: video !== null ? video.height + 2 : 2,
        video,
        endEvent: null,
        destroyed: false,
        // Child-window contract of user32.ts (state.ts "hwnd"): SendMessageA / DispatchMessageA route here,
        // DestroyWindow calls hostDestroy (also when the main window is destroyed).
        hostWndProc: mciWndSendMessage,
        hostDestroy: mciWndDestroyWindow,
    };
    if (video !== null) videoCreate(video.file, w.x, w.y, w.w, w.h);
    // Registered as a child of the parent window
    // (hostId / parent / destroyed set by user32.ts; kind 'MCIWnd' is kept).
    return hostRegisterChildWindow(hwndParent, w) as MciWindow;
}

/**
 * Returns true if `hwnd` is an MCIWnd host object made by MCIWndCreateA.
 *
 * Helper (not an original function).
 */
function isMciWnd(hwnd: Hwnd): hwnd is MciWindow {
    return typeof hwnd === "object" && hwnd !== null && hwnd.kind === "MCIWnd";
}

/** Helper for USER32 GetWindowRect: screen rectangle; returns TRUE. */
function mciWndGetWindowRect(hwnd: MciWindow, lpRect: Rect): number {
    lpRect.left = hwnd.x | 0;
    lpRect.top = hwnd.y | 0;
    lpRect.right = (hwnd.x + hwnd.w) | 0;
    lpRect.bottom = (hwnd.y + hwnd.h) | 0;
    return 1;
}

/** Helper for USER32 MoveWindow (called as MoveWindow(mci, X, Y, nWidth, nHeight, FALSE)); returns TRUE. */
function mciWndMoveWindow(hwnd: MciWindow, X: number, Y: number, nWidth: number, nHeight: number, bRepaint: number): number {
    hwnd.x = X | 0;
    hwnd.y = Y | 0;
    hwnd.w = nWidth | 0;
    hwnd.h = nHeight | 0;
    if (hwnd.video !== null) videoMove(hwnd.x, hwnd.y, hwnd.w, hwnd.h);
    return 1;
}

/**
 * Helper for USER32 SendMessageA to an MCIWnd.
 *
 * Only call site: SendMessageA(mci, 0x806, 0, 0) (MCIWndPlay; result ignored).
 *
 * With a video open: plays it from the start (media.ts videoPlay), mode MCI_MODE_PLAY, and returns 0. The end of its
 * video stream (frames * scale / rate seconds, media_index.ts, rounded up to the host millisecond) is a host event
 * that sets MCI_MODE_STOP and posts MCIWNDM_NOTIFYMODE 0x4c8 to the parent with wParam = the MCIWnd HWND and lParam =
 * MCI_MODE_STOP 0x20d (style 0x10a has MCIWNDF_NOTIFYMODE 0x100; the game's handler tests only lParam == 0x20d).
 * Assumption: the real MCIWnd learns the mode from the device (Wine: from the MM_MCINOTIFY of its play, then it sends
 * the notification) and also reports MCI_MODE_PLAY when the play starts, which the game ignores; only the STOP is
 * posted here, as one message the game dispatches.
 *
 * Without one, returns an MCI error; the video is treated as zero-length and finished (STOP posted at once).
 */
function mciWndSendMessage(hwnd: MciWindow, Msg: number, wParam: WParam, lParam: LParam): number {
    if (Msg === MCI_PLAY) {
        if (hwnd.video !== null) {
            const video = hwnd.video;
            const now = hostTickMs();
            if (hwnd.endEvent !== null) hostCancel(hwnd.endEvent);
            hwnd.mode = MCI_MODE_PLAY;
            hwnd.endEvent = hostScheduleAt((now + Math.ceil(video.frames * video.scale * 1000 / video.rate)) >>> 0, () => {
                hwnd.endEvent = null;
                hwnd.mode = MCI_MODE_STOP;
                PostMessageA(hwnd.parent, MCIWNDM_NOTIFYMODE, hwnd, MCI_MODE_STOP);
            });
            videoPlay(now);
            return 0;
        }
        // Divergence: the absent .avi is treated as a video of zero length that has finished playing,
        // so the game takes the path it takes after Welcome.avi / Final.avi end: MCIWnd (style 0x10a has
        // MCIWNDF_NOTIFYMODE 0x100) posts MCIWNDM_NOTIFYMODE 0x4c8 to its parent with wParam = the MCIWnd HWND and
        // lParam = the new mode MCI_MODE_STOP 0x20d (the game's handler tests only lParam == 0x20d). On a real
        // system with the file missing no STOP notification arrives and the game waits for a key/click.
        hwnd.mode = MCI_MODE_STOP;
        PostMessageA(hwnd.parent, MCIWNDM_NOTIFYMODE, hwnd, MCI_MODE_STOP);
        // Assumption: the MCIERR value MCIWnd returns with no open device is not recorded; any nonzero is equivalent.
        return MCIERR_INVALID_DEVICE_ID;
    }
    throw new Error("mciWndSendMessage: message 0x" + (Msg >>> 0).toString(16) + " has no game call site");
}

/**
 * Helper for USER32 DestroyWindow (after the video ends or is skipped by a key or a click); returns TRUE.
 *
 * Stops and removes a video: its end event no longer comes.
 */
function mciWndDestroyWindow(hwnd: MciWindow): number {
    if (hwnd.endEvent !== null) {
        hostCancel(hwnd.endEvent);
        hwnd.endEvent = null;
    }
    if (hwnd.video !== null) videoDestroy();
    hwnd.destroyed = true;
    return 1;
}

/**
 * GetWindowRect (USER32) — sole call site CVideoPlayer.openVideoWindow passes the MCIWnd window; on 0 it returns 0.
 *
 * Returns the MCIWnd rect in screen coordinates and 1; an invalid HWND (0) returns 0.
 */
export function GetWindowRect(hWnd: Hwnd, lpRect: Rect): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndGetWindowRect(hWnd, lpRect);
    // Assumption: no game call site passes another window.
    throw new Error("GetWindowRect: only the MCIWnd window is queried by the game (CVideoPlayer.openVideoWindow)");
}

/**
 * MoveWindow (USER32) — sole call site CVideoPlayer.openVideoWindow:
 * MoveWindow(mci, 0x190 - w/2, 0x12c - h/2, w, h, FALSE).
 *
 * Sets the window rect (and moves the video shown for it); returns 1 (0 for an invalid HWND).
 */
export function MoveWindow(hWnd: Hwnd, X: number, Y: number, nWidth: number, nHeight: number, bRepaint: number): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndMoveWindow(hWnd, X, Y, nWidth, nHeight, bRepaint);
    // Assumption: no game call site moves another window.
    throw new Error("MoveWindow: only the MCIWnd window is moved by the game (CVideoPlayer.openVideoWindow)");
}
