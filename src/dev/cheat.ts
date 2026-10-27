// Developer cheat console (a dev tool, not part of the game).
//
// README
// ======
// Attached as `window.cheat` by src/port_main.ts. Open the browser console during a mission and type e.g.
//     cheat.help()
//     cheat.addMoney(1000000)          // alias: cheat.money(1000000)
//     cheat.troopTypes()               // unit type index -> name
//     cheat.addTroop(9, 5)             // 5 hit men next to the selected own object, else next to the HQ
//     cheat.win()                      // eliminate every rival through the game's own HQ-destroyed path
//     cheat.influence()                // favour with army / FBI / politician (Mayor) / police
//     cheat.addInfluence('police', 50) // +50 favour points (and the matching bribe level); cheat.maxInfluence()
//
// Rules this module follows:
//   * It never edits src/port or src/host. It only calls game methods from src/port in the same order the original
//     code calls them, or writes a field exactly the way an original instruction does. Comments name the original
//     routine (sub_xxxxxx) each step mirrors.
//   * Console input runs between host pump tasks (src/host/winmain.ts), never inside a game message handler, so
//     calling game functions directly is safe. Nothing here draws or flips: the HUD/map refresh on the game's next
//     WM_TIMER as usual. The two "keep on" cheats (revealMap, instantBuild) re-apply from a setInterval, which
//     also runs between pump tasks.
//   * Arguments are validated; on bad input or a wrong game state a console error is printed and nothing changes.
//   * Single-player testing only: the cheats act locally and bypass the world's command stream, so a
//     network game would desync. The module is DOM-free at top level (only `console` is used).
//
// Stale offset keys (known bugs, kept as they are): several cheats still address fields by their old offset names
// (field_0xNN). Only some layouts keep field_0xNN accessors (CWorld, CScheduler, ...: FIELD_NAMES in
// src/runtime/layouts.ts). On CApp, CAppConfig and CPlayer these keys are not fields and read undefined:
//   CApp +0x4c = gameScreen, +0xd450 = config, +0xd878 = world, +0xd884 = infoWindow;
//   CAppConfig +0x3bc = highestEpisode; CPlayer +0x10 = cash, +0x90 = bribeShares, +0xa4 = bribeTotals,
//   +0xb8 = favourPoints.
// As a result addMoney adds to a new field_0x10 (its first call stores NaN | 0 = 0) and leaves the cash alone,
// addTroop always places troops at the HQ, win never sees an open dialog and always posts its SUCCESSTEXT
// fallback, revealMap / instantBuild / ownSelected / unlockEpisodes report that nothing is running, and the
// influence cheats throw a TypeError. The replay scenarios call addMoney, addTroop, win, ownSelected and
// unlockEpisodes.
// <imports>
import { playGameSound, postGameMessage } from '../port/app.ts';
import { CBusinessCountCondition, CBusinessesInAreaCondition, CCadillac, CCaptureInDistrictCondition, CCharacter, CHotelHQ, CLastPlayerStandingCondition, CLocalPlayerDeadCondition, CMapObject, CMarketShareCondition, CNetIncomeCondition, CPlayerEliminatedCondition, CPtr, CReachLocationCondition, CRecruitCommand, CRecruitUnitTypeCondition, CRepairCommand, CUnitTypeBelowCountCondition, CUnitTypeEliminatedCondition, CUpgradeBusinessCommand } from '../port/classes.ts';
import { readEpisodeSection } from '../port/episode.ts';
import { EPISODE_FILE_NAMES, FAVOUR_ACTIONS, FAVOUR_POINT_PRICE, POLICE_RELIEF_CURVE, RECRUIT_VOICE_JUMP_TABLE, UNIT_TYPES } from '../port/gameData.ts';
import { G } from '../runtime/globals.ts';
import { int16, pack16 } from '../runtime/mem.ts';
// </imports>

// The CApp and the string table under the port's global names, or under the reference tree's address names, so the
// cheats run in both trees.
const appObj = (): any => G.app ?? (G as any).data_477994;
const strings = (): any => G.stringTable ?? (G as any).data_4a0cc0;

const TAG = '[cheat]';
const log = (...args: unknown[]): void => console.log(TAG, ...args);
// Prints an error and returns false (the cheats return it on bad input).
const err = (...args: unknown[]): false => { console.error(TAG, ...args); return false; };

// ---------------------------------------------------------------------------------------------------------------
// State access
// ---------------------------------------------------------------------------------------------------------------

// appObj() is the CApp. Returns { app, world, local } or null (after printing why) when no mission is
// running.
function game(needAliveLocal = true): { app: any, world: any, local: any } | null {
    const app = appObj();
    if (!app || typeof app !== 'object') { err('the game is not initialised yet'); return null; }
    const world = app.world;
    if (!world || typeof world !== 'object') { err('no mission is running (CApp +0xd878 world is NULL)'); return null; }
    const local = world.getLocalPlayer();
    if (!local) { err('no local player in this world (CWorld +0x162 is NULL)'); return null; }
    if (needAliveLocal && !local.isAlive()) { err('the local player has been eliminated'); return null; }
    return { app, world, local };
}

// Iterates CWorld list k exactly as the game does: seek(4, 0) = first, seek(5, 0) = next. Returns a JS array
// snapshot so callers may change the world.
function worldList(world: any, k: number): any[] {
    const list = world.getCategoryList(k);
    const out: any[] = [];
    for (let o = list.seek(4, 0); o; o = list.seek(5, 0)) out.push(o);
    return out;
}

function isInt(v: unknown): v is number { return typeof v === 'number' && Number.isInteger(v); }

// ---------------------------------------------------------------------------------------------------------------
// Unit types
// ---------------------------------------------------------------------------------------------------------------

// Unit stats: UNIT_TYPES (gameData.ts) has rows for unit types 0..12.
const UNIT_TYPE_MAX = 12;
// Recruit cost (read by the recruit command, sub_427505).
const unitCost = (t: number) => UNIT_TYPES[t].cost;

// Type -> display name: the unit info panel (CGameScreen) switches on the unit type through the jump table below
// (types 0..0xc, > 0xc -> 0x40b2ad) and prints string group 5 at this index for each case target:
const NAME_CASE_TO_INDEX: Record<number, number> = {
    0x40b138: 1, 0x40b15b: 2, 0x40b17e: 3, 0x40b1a1: 4, 0x40b1c4: 5, 0x40b1e7: 6, 0x40b20a: 7,
    0x40b22d: 8, 0x40b24d: 9, 0x40b26d: 0xa, 0x40b28d: 0x57, 0x40b2ad: 0xb,
};
// The info panel's jump table (at 0x476dc4), indexed by unit type 0..12.
const UNIT_NAME_JUMP_TABLE = [
    0x40b138, 0x40b15b, 0x40b17e, 0x40b1a1, 0x40b1c4, 0x40b20a, 0x40b2ad, 0x40b1e7, 0x40b22d, 0x40b24d, 0x40b2ad, 0x40b26d,
    0x40b28d,
];
function unitTypeName(t: number): string {
    const target = t > 0xc ? 0x40b2ad : UNIT_NAME_JUMP_TABLE[t];
    const idx = NAME_CASE_TO_INDEX[target];
    return strings().getString(5, idx);
}

function parseType(type: unknown): number {
    if (typeof type === 'string') {
        const want = type.trim().toLowerCase();
        for (let t = 0; t <= UNIT_TYPE_MAX; t++) if (unitTypeName(t).toLowerCase() === want) return t;
        return -1;
    }
    return isInt(type) && type >= 0 && type <= UNIT_TYPE_MAX ? type : -1;
}

// Recruit voice (local player only), as in sub_427505: RECRUIT_VOICE_JUMP_TABLE for type <= 9, else 0x42767d.
const RECRUIT_SOUND: Record<number, number> = {
    0x42767d: 0xc1, 0x4277c9: 0x38, 0x4277da: 0x7c, 0x4277eb: 0x91, 0x4277ff: 0x70, 0x427810: 0x9d, 0x427824: 0xb5,
    0x427838: 0x5c,
};

// ---------------------------------------------------------------------------------------------------------------
// Cheats
// ---------------------------------------------------------------------------------------------------------------

function addMoney(amount: unknown) {
    if (!isInt(amount)) return err('addMoney(amount): amount must be an integer, e.g. cheat.addMoney(1000000)');
    const g = game(); if (!g) return false;
    const p = g.local;
    const next = p.field_0x10 + amount;   // CPlayer +0x10 = cash (int32); stale key, reads undefined (see the header)
    if (next > 0x7fffffff || next < -0x80000000) return err('addMoney: result would overflow the int32 cash field');
    // Same store as the cash update at the end of the player's income method (sub_430790). That method itself is
    // not used because it diverts part of the sum into the category budgets. The HUD picks the cash up on its next
    // redraw.
    p.field_0x10 = next | 0;
    log('cash is now $' + p.field_0x10);
    return p.field_0x10;
}

function troopTypes() {
    if (!strings()) return err('the string table is not loaded yet');
    const rows = [];
    for (let t = 0; t <= UNIT_TYPE_MAX; t++) {
        rows.push({ type: t, name: unitTypeName(t), cost: unitCost(t), hp: UNIT_TYPES[t].maxHitPoints });
    }
    console.table(rows);
    log('recruitable at the HQ: 0,1,2,3,4,8,9,5,11 (sub_4323f0 table 0x48881c); 7 = courier; 6/10 have no name in the game');
    return rows;
}

// Anchor for new troops: the first selected object owned by the local player (CGameScreen = CApp +0x4c, selection
// CObList at +0x8b8), else the player's HQ (as the HQ recruit panel finds it). CApp +0x4c is a stale key (see the
// header), so this always falls back to the HQ.
function troopAnchor(g: { app: any, world: any, local: any }): { obj: any, what: string } | null {
    const scr = g.app.field_0x4c;
    if (scr && scr.field_0x8b8) {
        const sel = scr.field_0x8b8;
        for (let o = sel.seek(4, 0); o; o = sel.seek(5, 0)) {
            if (o.getOwner() === g.local) return { obj: o, what: 'selected object' };
        }
    }
    const hq = g.local.findHeadquarters();
    return hq ? { obj: hq, what: 'HQ' } : null;
}

function addTroop(type: unknown, count: unknown = 1) {
    if (!isInt(count) || count < 1 || count > 100) return err('addTroop: count must be an integer 1..100');
    const g = game(); if (!g) return false;   // also guarantees the string table is loaded (for names)
    const t = parseType(type);
    if (t < 0) return err('addTroop(type, count): type must be 0..' + UNIT_TYPE_MAX + ' or a name from cheat.troopTypes()');
    const anchor = troopAnchor(g);
    if (!anchor) return err('addTroop: no own selected object and no HQ to place the troops next to');
    const { world, local } = g;
    // Creation = the completion branch of the HQ recruit command (CRecruitCommand Execute(0x3e8), sub_427505),
    // without its cost / requirement checks.
    for (let i = 0; i < count; i++) {
        let unit: any;
        if (t !== 5) {                                       // type 5 is the car
            unit = new CCharacter();
            const host = world.findFreeRoadCellNearObject(anchor.obj);      // free road cell near the anchor
            unit = unit.initCharacter(world, host, t, local);
        } else {
            unit = new CCadillac();
            const host = world.findFreeUnrestrictedRoadCellNearObject(anchor.obj);      // free road cell (car variant)
            unit = unit.initCadillac(world, host, local);
        }
        world.registerObject(unit);                             // insert into the world
    }
    // recruit voice for the local player (played once per call here).
    const target = t > 9 ? 0x42767d : RECRUIT_VOICE_JUMP_TABLE[t];
    playGameSound(RECRUIT_SOUND[target], 0);
    log('added ' + count + ' x ' + unitTypeName(t) + ' (type ' + t + ') next to the ' + anchor.what);
    return true;
}

// Message position "none" of the episode result message.
const NO_MESSAGE_POS = -1;

// Win: destroy every rival's HQ through the game's own damage path, which eliminates the owner; the last
// elimination makes the game post its own victory message.
function win() {
    const g = game(); if (!g) return false;
    const { app, world, local } = g;
    // CApp +0xd884 (the info window) is a stale key (see the header): this guard never fires.
    if (app.field_0xd884) return err('win: a game dialog is already open (CApp +0xd884); close it first');
    const rivals = worldList(world, 2).filter((p) => p !== local && p.isAlive());   // list 2 = players
    for (const p of rivals) {
        const hq = p.findHeadquarters();
        if (hq && Object.getPrototypeOf(hq) === CHotelHQ.prototype && hq.isAlive()) {
            // adjustHitPoints adds an int16 delta, clamped; at 0 HP the HQ is destroyed (messages, then the owner is
            // eliminated).
            let guard = 4;
            while (hq.isAlive() && guard--) {
                const hp = hq.getHitPoints();              // current HP (uint16)
                hq.adjustHitPoints(-Math.min(hp, 0x7fff), 0);   // the delta is read as a word
            }
        }
        if (p.isAlive()) {
            // No CHotelHQ (or it did not eliminate the owner): the elimination the game applies on bankruptcy.
            world.eliminatePlayerWithMessage(p);
        }
    }
    // Elimination posts the victory text 0x13/3 as message type 3 once fewer than two players remain alive; the
    // game then opens the game-over window (CApp +0xd884, victory flag +0xe890 = 1).
    if (!app.field_0xd884) {
        // Fallback (no rivals in this episode, or that path printed nothing): the SUCCESS branch of the episode
        // result check (sub_43c1b2).
        const fileName = EPISODE_FILE_NAMES[int16(world.field_0x50a)];
        postGameMessage(3, NO_MESSAGE_POS, readEpisodeSection("SUCCESSTEXT", fileName, 0x1000));
        world.field_0x16e = 0;
        world.field_0x17a = 0;
        log('win: no rival elimination produced a victory; posted the episode SUCCESSTEXT (sub_43c1b2 branch)');
    } else {
        log('win: eliminated ' + rivals.length + ' rival(s); the game posted its victory window');
    }
    return true;
}

// Characters/cars (list 1, getKind 5 = CCharacter/CCadillac) owned by a player.
function ownedUnits(world: any, pred: (owner: any) => any): any[] {
    return worldList(world, 1).filter((u) => u.getKind() === 5 && u.isAlive() && pred(u.getOwner()));
}

function killEnemyUnits() {
    const g = game(false); if (!g) return false;
    const victims = ownedUnits(g.world, (owner: any) => owner && owner !== g.local);
    for (const u of victims) {
        // The unit's own damage path; at 0 HP it dies (killer 0 is handled there).
        let guard = 4;
        while (u.isAlive() && guard--) u.adjustHitPoints(-Math.min(u.getHitPoints(), 0x7fff), 0);
    }
    log('killed ' + victims.length + ' enemy unit(s)');
    return victims.length;
}

function heal() {
    const g = game(); if (!g) return false;
    const units = ownedUnits(g.world, (owner: any) => owner === g.local);
    let n = 0;
    for (const u of units) {
        const max = u.getMaxHitPoints();
        if (u.getHitPoints() >= max) continue;
        // Same call as the unit's own regeneration: the base adjustHitPoints adds and clamps to the max HP.
        CMapObject.prototype.adjustHitPoints.call(u, Math.min(max, 0x7fff), 0);
        n++;
    }
    log('healed ' + n + ' of ' + units.length + ' own unit(s)');
    return n;
}

// --- revealMap -------------------------------------------------------------------------------------------------
// Fog of war in this game is per object, not a grid: markSeen stamps "last seen" = now, and the object reports
// visible while now < last seen + 0x3d (or the local player owns it); updateRelation refreshes the remembered owner
// relation / business data. A unit's vision pass does, for every in-range cell: obj = the cell's object;
// obj.markSeen(); obj.updateRelation(); and the same for its first occupant. revealMap does that for every in-bounds
// cell. The stamp expires after 0x3d game minutes, so while on it is re-applied every 500 ms.
let revealTimer: ReturnType<typeof setInterval> | 0 = 0;
function revealPass(quiet: boolean): boolean {
    const app = appObj();
    const world = app && app.field_0xd878;   // CApp +0xd878 = world; stale key (see the header)
    if (!world || !world.getLocalPlayer()) { if (!quiet) err('revealMap: no mission is running'); return false; }
    const seen = new Set();   // multi-cell buildings: the vision loop would call them once per cell; once is enough
    const touch = (o: any) => { if (!o || seen.has(o)) return; seen.add(o); o.markSeen(); o.updateRelation(); };
    const W = int16(world.field_0x6), H = int16(world.field_0x8);   // map bounds used by isCellInMapBounds
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const pos = pack16(x, y);
            if (!world.isCellInMapBounds(pos)) continue;
            const obj = world.getObjectById(world.getCellObjectId(pos));
            if (!obj) continue;
            touch(obj);
            touch(obj.getFirstOccupant());
        }
    }
    return true;
}
function revealMap(on = true) {
    if (revealTimer) { clearInterval(revealTimer); revealTimer = 0; }
    if (!on) { log('revealMap off (objects fade back to fog 0x3d game minutes after their last stamp)'); return false; }
    if (!revealPass(false)) return false;
    revealTimer = setInterval(() => { try { revealPass(true); } catch (e) { console.error(TAG, 'revealMap stopped:', e); clearInterval(revealTimer); revealTimer = 0; } }, 500);
    log('revealMap on (re-applied every 500 ms; cheat.revealMap(false) to stop)');
    return true;
}

// --- instantBuild ----------------------------------------------------------------------------------------------
// The game's timed actions are three commands that a building holds while they run (getCurrentCommand):
//   CRecruitCommand          HQ recruit: completion event 0x3e8, end time at +0x34
//   CUpgradeBusinessCommand  business conversion: completion event 0x3e8, end time at +0x34
//   CRepairCommand           building repair: repeating step event 0x3eb (+5 HP per step)
// There is no other construction timer. instantBuild moves the pending event of every such command on a building
// owned by the local player to the time of the scheduler's next due event, so the game's own handler runs on the
// next world tick: removeEventsFor, then scheduleEvent (as the commands themselves do). "Next due time" = the time
// of the current bucket's first record, read exactly like the world tick does. The completion handlers still run
// their own checks (e.g. recruit cost), so nothing is free.
let buildTimer: ReturnType<typeof setInterval> | 0 = 0;
const rushed = new WeakMap<object, number>();   // command -> time it was moved to
const TIMED = new Map<object, number>([[CRecruitCommand.prototype, 0x3e8], [CUpgradeBusinessCommand.prototype, 0x3e8], [CRepairCommand.prototype, 0x3eb]]);
function buildPass(quiet: boolean): number {
    const app = appObj();
    const world = app && app.field_0xd878;   // CApp +0xd878 = world; stale key (see the header)
    const local = world && world.getLocalPlayer();
    if (!local) { if (!quiet) err('instantBuild: no mission is running'); return -1; }
    const sched = world.field_0x15a;                                            // CScheduler
    let n = 0;
    for (const obj of worldList(world, 0)) {
        if (obj.getOwner() !== local) continue;
        const cmd = obj.getCurrentCommand();                                      // running command or 0
        if (!cmd || !TIMED.has(Object.getPrototypeOf(cmd))) continue;
        const now = world.getGameTimeValue();
        if (rushed.has(cmd) && now < (rushed.get(cmd) as number)) continue;                 // already moved, not yet due
        sched.removeEventsFor(cmd);                                         // drop its pending event(s)
        const head = sched.getCurrentEvent();                                  // first record of the due bucket
        if (!head) { if (!quiet) err('instantBuild: the scheduler is empty'); return n; }
        const time = head.getEventTime(new CPtr());                         // a number here; a CPtr in the reference tree
        const when = (typeof time === 'number' ? time : time.field_0x0) >>> 0;  // its time
        if (Object.getPrototypeOf(cmd) !== CRepairCommand.prototype) cmd.field_0x34.setValue(when);   // end stamp
        world.scheduleEvent(cmd, TIMED.get(Object.getPrototypeOf(cmd)), when);
        rushed.set(cmd, when);
        n++;
    }
    return n;
}
function instantBuild(on = true) {
    if (buildTimer) { clearInterval(buildTimer); buildTimer = 0; }
    if (!on) { log('instantBuild off'); return false; }
    const n = buildPass(false);
    if (n < 0) return false;
    buildTimer = setInterval(() => { try { buildPass(true); } catch (e) { console.error(TAG, 'instantBuild stopped:', e); clearInterval(buildTimer); buildTimer = 0; } }, 250);
    log('instantBuild on (' + n + ' action(s) rushed now; re-applied every 250 ms; cheat.instantBuild(false) to stop)');
    return true;
}

// --- goals (read-only) -----------------------------------------------------------------------------------------
// Episode goal objects live in CWorld list 0xe (filled by the episode loader). The episode result check ends the
// episode at the first goal whose isEpisodeEndMet(world) is non-zero; its isVictoryFor(local player) then picks
// SUCCESSTEXT (1) or FAILURETEXT (0).
const GOAL_DESC = new Map<object, string>([
    [CNetIncomeCondition.prototype, 'first player (list 2) vt+0x64 > value'], [CBusinessCountCondition.prototype, 'VCOND 2: player owns >= N businesses of a kind'],
    [CUnitTypeEliminatedCondition.prototype, 'VCOND 3: no living unit of a type'], [CRecruitUnitTypeCondition.prototype, 'VCOND 4: a unit of a type exists'],
    [CMarketShareCondition.prototype, 'VCOND 5: first player category value > f'], [CCaptureInDistrictCondition.prototype, 'VCOND 6: player owns a business of a kind'],
    [CReachLocationCondition.prototype, 'VCOND 7: player unit near a map position'], [CBusinessesInAreaCondition.prototype, 'player businesses inside a map box >= N'],
    [CPlayerEliminatedCondition.prototype, 'player has no units left'], [CLastPlayerStandingCondition.prototype, 'last player standing'],
    [CUnitTypeBelowCountCondition.prototype, 'fewer than N living units of a type'], [CLocalPlayerDeadCondition.prototype, 'local player eliminated'],
]);
function goals() {
    const g = game(false); if (!g) return false;
    const rows = worldList(g.world, 0xe).map((c: any) => ({
        class: Object.getPrototypeOf(c).constructor.name,
        goal: GOAL_DESC.get(Object.getPrototypeOf(c)) || '?',
        reachedNow: c.isEpisodeEndMet(g.world),
        localWins: c.isVictoryFor(g.local),
    }));
    console.table(rows);
    return rows;
}

// --- influence (favour with the authorities) -------------------------------------------------------------------
// (The CPlayer +0x90 / +0xa4 / +0xb8 keys used below are stale, see the header.)
// CPlayer keeps five spending categories (the HUD spending panel labels them): 0 = savings, 1 = army, 2 = FBI,
// 3 = politician (the Mayor), 4 = police. Per faction i=1..4:
//   +0xa4[i] int32  total money paid to that faction ("bribe level"). Each favour action (row of the 0xc-byte table
//                   at 0x488268: int16 category, int32 minimum level @+4, f32 point cost @+8) needs +0xa4[cat] >= the
//                   minimum. The police level also feeds the police curve 0x48817c (0 -> -10 -> -20 -> -30 at
//                   1 000 000 / 6 500 000 / 19 500 000). Asking the Mayor for bribing investigations multiplies every
//                   alive player's levels except the politician's by 0.75.
//   +0xb8[i] float  favour points: the action cost is subtracted after the minimum-level check.
//                   The HUD shows floor(points) with "<Faction> own %1.0f points worth of favour".
// Income is split by the slider weights +0x90[i] (%) in the player's income method: +0xa4[i] += share and
// +0xb8[i] += share / FAVOUR_POINT_PRICE[i] (= 5000 $ per point). The game applies NO cap to either value.
const FACTIONS = [
    { cat: 1, keys: ['army'], many: 0x41, one: 0x42 },
    { cat: 2, keys: ['fbi'], many: 0x44, one: 0x45 },
    { cat: 3, keys: ['politician', 'mayor', 'politics', 'cityhall'], many: 0x47, one: 0x48 },
    { cat: 4, keys: ['police', 'cops'], many: 0x4a, one: 0x4b },
];
function favourRows(cat: number): { minLevel: number, points: number }[] {
    const out: { minLevel: number, points: number }[] = [];
    for (const row of FAVOUR_ACTIONS) {                                 // rows 0..0x35 hold categories 1..4
        if (row.category === cat) out.push({ minLevel: row.minTotal, points: row.points });
    }
    return out;
}
function parseFaction(f: unknown): (typeof FACTIONS)[number] | null {
    if (isInt(f)) return FACTIONS.find((x) => x.cat === f) || null;
    if (typeof f === 'string') { const k = f.trim().toLowerCase(); return FACTIONS.find((x) => x.keys.includes(k)) || null; }
    return null;
}
function favourLine(fac: (typeof FACTIONS)[number], points: number): string {
    const shown = Math.floor(points);
    const id = shown > 1.5 ? fac.many : fac.one;                         // compared with the double 1.5 at 0x476e70
    return strings().getString(5, id).replace('%1.0f', String(shown)).replace('%%', '%');
}

function influence() {
    const g = game(false); if (!g) return false;
    const p = g.local;
    const rows = FACTIONS.map((fac) => ({
        faction: fac.keys[0], index: fac.cat,
        favourPoints: p.field_0xb8[fac.cat],
        bribeLevel: p.field_0xa4[fac.cat],
        incomeSharePct: p.field_0x90[fac.cat],                           // slider weight
        hud: favourLine(fac, p.field_0xb8[fac.cat]),
        maxActionLevel: Math.max(...favourRows(fac.cat).map((r) => r.minLevel)),
    }));
    console.table(rows);
    return rows;
}

// Adds `amount` favour points to a faction exactly as if that much had been bribed through the income split:
// points += amount (float store) and level += amount * FAVOUR_POINT_PRICE[cat] (int32 store).
// Results are kept >= 0 and within int32: the game itself never produces negative values (spend only after the
// minimum-level check, decay is x0.75).
function addInfluence(faction: unknown, amount: unknown) {
    const fac = parseFaction(faction);
    if (!fac) return err("addInfluence(faction, amount): faction is 'army' | 'fbi' | 'politician' (mayor) | 'police' or 1..4");
    if (typeof amount !== 'number' || !Number.isFinite(amount)) return err('addInfluence: amount (favour points) must be a number');
    const g = game(); if (!g) return false;
    const p = g.local;
    const perPoint = FAVOUR_POINT_PRICE[fac.cat];                    // 5000 $ per point for categories 1..4
    const level = Math.max(0, Math.min(0x7fffffff, Math.trunc(p.field_0xa4[fac.cat] + amount * perPoint)));
    const points = Math.max(0, p.field_0xb8[fac.cat] + amount);
    p.field_0xa4[fac.cat] = level | 0;
    p.field_0xb8[fac.cat] = Math.fround(points);
    log(favourLine(fac, p.field_0xb8[fac.cat]) + ' (bribe level ' + p.field_0xa4[fac.cat] + ')');
    return p.field_0xb8[fac.cat];
}

// The game has no maximum, so "max" = everything the game ever checks is satisfied: level >= the highest minimum of
// that faction's actions in FAVOUR_ACTIONS (police: also >= 19 500 000, the last breakpoint of POLICE_RELIEF_CURVE), and
// points >= the sum of all its action costs (every favour affordable once). Values already higher are kept.
function maxInfluence() {
    const g = game(); if (!g) return false;
    const p = g.local;
    for (const fac of FACTIONS) {
        const rows = favourRows(fac.cat);
        let level = Math.max(...rows.map((r) => r.minLevel));
        if (fac.cat === 4) level = Math.max(level, POLICE_RELIEF_CURVE[3].key);   // 19 500 000
        const points = rows.reduce((s, r) => s + r.points, 0);
        if (p.field_0xa4[fac.cat] < level) p.field_0xa4[fac.cat] = level | 0;
        if (p.field_0xb8[fac.cat] < points) p.field_0xb8[fac.cat] = Math.fround(points);
    }
    return influence();
}

function help() {
    console.log([
        'Capone dev cheats (single-player testing only):',
        '  cheat.addMoney(amount)        add cash to the local player (negative subtracts); alias cheat.money(amount)',
        '  cheat.troopTypes()            list unit type index -> name, cost, hp',
        '  cheat.addTroop(type, count=1) create units (type index or name) next to the selected own object, else the HQ',
        '  cheat.win()                   destroy every rival HQ / eliminate rivals -> the game\'s own victory window',
        '  cheat.killEnemyUnits()        kill every unit owned by another player',
        '  cheat.heal()                  restore full HP to your own units',
        '  cheat.revealMap(on=true)      keep the whole map revealed; cheat.revealMap(false) stops',
        '  cheat.instantBuild(on=true)   finish recruits / business conversions / repairs on the next tick; (false) stops',
        '  cheat.goals()                 show this episode\'s goal objects and whether they are met',
        '  cheat.influence()             favour points / bribe level with army, FBI, politician (Mayor), police',
        '  cheat.addInfluence(f, pts)    add favour points to a faction (\'army\'|\'fbi\'|\'politician\'|\'police\' or 1..4)',
        '  cheat.maxInfluence()          raise every faction to the highest level/points the game ever checks',
        '  cheat.help()                  this list',
    ].join('\n'));
}

// Gives the local player every selected object (owner field +0x14), to test the panels of owned buildings.
// Fields only: each selection list item is a wrapper whose field_0x8 is the object; world.field_0x162 is the local
// player. CApp +0xd878 is a stale key (see the header), so this always reports that no mission is running.
function ownSelected() {
    const app = appObj(), world = app && app.field_0xd878, local = world && world.field_0x162;
    if (!local || !app.field_0x4c) return err('no mission is running');
    let n = 0;
    for (let node = app.field_0x4c.field_0x8b8.field_0x4.field_0x0; node; node = node.field_0x8) { node.field_0x10.field_0x8.field_0x14 = local; n++; }
    log('the local player now owns ' + n + ' selected object(s)');
    return true;
}

// Raw field keys (field_0xNN) so the same cheat also runs in the reference tree: app.field_0xd450 is the config,
// config.field_0x3bc the highest episode reached (0-based), which caps the campaign screen's episode selection.
// In this tree CApp +0xd450 is a stale key (see the header), so this always reports "no app config".
function unlockEpisodes(highest: number = 20) {
    const app = appObj(), config = app && app.field_0xd450;
    if (!config) return err('no app config');
    config.field_0x3bc = highest | 0;
    log('episodes up to ' + ((highest | 0) + 1) + ' can be selected');
    return true;
}

export const cheat = Object.freeze({
    ownSelected, unlockEpisodes,
    help, addMoney, money: addMoney, troopTypes, addTroop, win, killEnemyUnits, heal, revealMap, instantBuild, goals,
    influence, addInfluence, maxInfluence,
});
