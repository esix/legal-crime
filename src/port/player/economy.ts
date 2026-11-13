// CPlayer's hourly economy statistics: net and gross income, salary expenses, the per-kind income, market share
// and kind multipliers. No money moves here: businesses accrue income in CBusinessBuilding's income slots,
// collectors bring it to CPlayer.addIncome, and CCharacter.paySalaryAndHeal pays the salaries.
// Income vocabulary ("income" names a rate, a money balance and a statistic):
//   computeIncome()            CBusinessBuilding: the business's income per game week as it stands now, a rate, not
//                              money (the formula is below).
//   computeIncomeForType(type) the same for a given business type, except that the owner's kind multiplier is the one
//                              of the current type's illegal kind (getIllegalKind); computeIncome is its only caller
//                              and passes the current type.
//   computeIncomeWithoutKindMultiplier()  computeIncome without the owner's kind multiplier.
//   accumulatedIncome          CBusinessBuilding: money earned and not yet collected. Each income slot
//                              (BUSINESS_EVENT.INCOME_SLOT, about 458 a week) of a type with a positive table income
//                              adds computeIncome() / 441, if collectorActive is set, no brownout runs in the block and
//                              the building runs no command (its own currentCommand slot: a repair, an upgrade or a
//                              recruitment); for a type with a negative table income the owner pays
//                              -computeIncome() / 441 per slot instead (spendMoney), with none of these tests.
//                              setOwner clears it when an unowned business gets an owner.
//   collectIncome()            returns accumulatedIncome and sets it to 0: the money collector picks it up
//                              (CCollectorCommand), a thief steals it (CStealCommand), and the weekly reset of an
//                              unowned business and rerollAndRelease (a sale, or the end of a police raid:
//                              CPoliceRaidCommand calls rerollBusinessType) throw it away; so does
//                              CResidentialBuilding.spendAtCheapestBusiness.
//   addIncome(amount)          CPlayer: money arriving in cash: a collector's or a thief's delivery, the carried money
//                              of a unit killed by one of the player's objects, a sale price, a CGiveMoneyCommand. With
//                              netIncome > 0 it computes a bribe pool of amount * netIncome / grossIncome; only the
//                              four bodies' shares of it leave (to bribeTotals and favourPoints), and the cash gets
//                              amount - pool + what is left of the pool.
//   netIncome                  CPlayer, set below every game hour (PLAYER_EVENT.ECONOMY): a weekly-rate statistic, the
//                              computeIncome() of the counted businesses minus the salaries of the player's units,
//                              and minus the debt while cash is negative. No money moves by it. Readers: addIncome,
//                              spendMoney, the AI, the rank window, the budget panel, the FBI reports,
//                              CAppStats.recordSamples (the game end screen's income graph) and CNetIncomeCondition.
//   grossIncome                CPlayer, set below: the computeIncome() of the counted businesses alone (upkeep
//                              included). Readers: addIncome and CAIPlayer.updatePlan.
//   kindIncome[kind]           CPlayer, set below: computeIncomeWithoutKindMultiplier() of the counted businesses, per
//                              illegal kind; a kind's market share is the player's kindIncome over all players' (a
//                              total of at least MIN_MARKET_TOTAL).
// A counted business is one of the player's with collectorActive set, no brownout in its block and no command in its
// own currentCommand slot (a repair, an upgrade or a recruitment). collectorActive is the block's collector record for
// the owner, copied by the business's hourly SCAN (getCollectorStatusFor): 0 only while the owner's collector is lost
// (from onCollectorLost until a collector starts again), and 1 when the block has no record for the owner.
// The income formula (CBusinessBuilding.computeIncome, each step truncated to an int):
//   a negative table income (upkeep): returned as it is, with no factors
//   otherwise: BUSINESS_TYPES income * incomePercent / 100 (always 100), * getConditionIncomeFactor (hit points),
//     * getDistrictIncomeFactor if legal (1, 1.25, 1.875), and for an owned business * the owner's kind multiplier
//     for its illegal kind
// The kind multiplier of an illegal kind (CPlayer.kindIncomeMultiplier, read by getKindMultiplier), set by
// recomputeEconomy:
//   LEGAL: always 1; rumours, investigations and market share never touch it
//   TROUBLESHOOTING: no market bonus, only the three factors below
//   the others: MARKET_SHARE_INCOME_STEPS[share percent] (BUILDING_COUNT_INCOME_STEPS is all 1, so the building count
//     has no effect), then the three factors
//   the factors: RUMOUR_INCOME_FACTOR and INVESTIGATION_INCOME_FACTOR while they run, and
//     LEGALIZATION_INCOME_FACTOR[legalization level]
//   share: kindIncome (the kind's income before the kind multiplier) / all players' total for the kind (at least
//     MIN_MARKET_TOTAL)
// What a business really accrues: accumulatedIncome above, and INCOME_WEEK_DIVISOR in CBusinessBuilding.ts.
// Not ported: the original's sub_430fc6 (police heat / relief lookups, CPlayer vtable slot 0xb0) is never called.
// <imports>
import { int16 } from "../../runtime/mem.ts";
import { div, fromDouble, fromInt32, mul, toFloat32 } from "../../runtime/x87.ts";
import { crtFtol, crtFtolOf } from "../crt.ts";
import { ILLEGAL_KIND, KIND, LIST_OP, MARKET_KIND_COUNT, PERCENT, WORLD_LIST } from "../ids.ts";
import { lookupStepTable } from "../math.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CPlayer } from "../classes.ts";

// Factors on the illegal kinds' kind multipliers while a rumour / an investigation runs against the player (float32
// 0.7 / 0.85).
const RUMOUR_INCOME_FACTOR = 0.699999988079071;
const INVESTIGATION_INCOME_FACTOR = 0.8500000238418579;
// Factor on the kind multiplier per legalization level 0..3 (float32 table at 0x485b7c).
const LEGALIZATION_INCOME_FACTOR = [1, 0.75, 0.5, 0.25];
// The kind multiplier's factors by number of buildings of an illegal kind, and by market share percent: {key, value}
// step tables (keys ascending, terminated by key -1; tables at 0x4881cc and 0x4881f4).
const BUILDING_COUNT_INCOME_STEPS = [{ key: 0, value: 1 }, { key: 3, value: 1 }, { key: 10, value: 1 }, { key: 20, value: 1 }, { key: -1, value: -1 }];
const MARKET_SHARE_INCOME_STEPS = [{ key: 0, value: 1 }, { key: 10, value: 1.1100000143051147 }, { key: 20, value: 1.149999976158142 }, { key: 30, value: 1.3300000429153442 }, { key: 40, value: 1.3700000047683716 }, { key: 50, value: 1.559999942779541 }, { key: 60, value: 1.6100000143051147 }, { key: 70, value: 1.6399999856948853 }, { key: 80, value: 1.850000023841858 }, { key: 90, value: 1.909999966621399 }, { key: 100, value: 2.25 }, { key: -1, value: -1 }];

// Market shares are computed against a total per illegal kind of at least this much income.
const MIN_MARKET_TOTAL = 5000000;

// Original: sub_430c30 at 0x430c30
/**
 * Recomputes net and gross income, salary expenses, per-kind income, market share and kind multipliers.
 *
 * Only counted businesses count for net and gross income and the shares. What a counted business is, the income
 * formula these totals sum and the kind multiplier rules set here: the header of this file.
 */
export function recomputeEconomy(player: CPlayer) {
    let net = 0;
    for (let kind = 0; kind < MARKET_KIND_COUNT; kind++) {
        player.kindIncome[kind] = 0;
        player.kindBuildingCount[kind] = 0;
    }
    player.salaryExpenses = 0;
    player.grossIncome = 0;
    net = addSalaries(player, net);
    net = addBusinessIncome(player, net);
    const curCash = player.cash;
    if (curCash < 0) {
        // a negative cash balance counts once against netIncome and salaryExpenses in each recompute (both
        // start from 0)
        net = (net + curCash) | 0;
        player.salaryExpenses = crtFtolOf(player.salaryExpenses - curCash);
    }
    player.netIncome = net;
    computeMarketShares(player);
    applyIncomeFactors(player);
}

/**
 * Subtracts the salaries of the player's characters from net and adds them to salaryExpenses; returns net.
 *
 * Split from: recomputeEconomy (sub_430c30).
 */
function addSalaries(player: CPlayer, net: number) {
    const characters = player.world.getCategoryList(WORLD_LIST.CHARACTERS);
    for (let character = characters.seek(LIST_OP.FIRST, 0); character !== 0;
        character = characters.seek(LIST_OP.NEXT, 0)) {
        if (character.getOwner() === player) {
            net = (net - character.getSalary()) | 0;
            player.salaryExpenses = (player.salaryExpenses + character.getSalary()) | 0;
        }
    }
    return net;
}

/**
 * For each of the player's counted businesses, adds its income to net and grossIncome, and its income without the
 * owner's kind multiplier and 1 to kindIncome and kindBuildingCount of its illegal kind; totalPropertyValue becomes the
 * sum over all the player's businesses.
 *
 * Returns net.
 *
 * Split from: recomputeEconomy (sub_430c30).
 */
function addBusinessIncome(player: CPlayer, net: number) {
    player.totalPropertyValue = 0;
    const buildings = player.world.getCategoryList(WORLD_LIST.BUILDINGS);
    for (let building = buildings.seek(LIST_OP.FIRST, 0); building !== 0; building = buildings.seek(LIST_OP.NEXT, 0)) {
        if (building.getOwner() === player && building.getKind() === KIND.BUSINESS) {
            const business = building as CBusinessBuilding;
            if (business.getCollectorStatus() !== 0) {
                const block = business.getParentBlock() as CCityBlock;
                if (block.isBrownoutOver() && business.getCurrentCommand() === 0) {
                    net = (net + business.computeIncome()) | 0;
                    player.grossIncome = (player.grossIncome + business.computeIncome()) | 0;
                    const baseIncome = business.computeIncomeWithoutKindMultiplier();
                    const kind = business.getIllegalKind();
                    // Original bug: the index is getIllegalKind(), with no range check, and it can be 5
                    // (ILLEGAL_KIND.SUPPORT): an owned, finished training centre, collection centre or fortification
                    // with collectorActive set in a block without a brownout passes every test above. The original
                    // (sub_430c30) then writes past the 5-element arrays: kindIncome[5] is kindBuildingCount[0] (+= the
                    // negative upkeep) and kindBuildingCount[5] is kindMarketShare[0] (+1 on its float bits). The typed
                    // arrays here drop both writes. Nothing observes the difference: kindMarketShare[0] is rewritten by
                    // computeMarketShares before any read (the total is at least MIN_MARKET_TOTAL, never 0), and
                    // kindBuildingCount[0] is read only for the LEGAL kind multiplier, whose step table is all 1.0 and
                    // which is then set to 1. Only the constructor, recomputeEconomy (which zeroes it first) and this
                    // function write kindBuildingCount (+0xe4); computeMarketShares reads it. Only the value left in
                    // kindBuildingCount[0] between recomputes differs (legal count + upkeep there, legal count here).
                    player.kindIncome[kind] = (player.kindIncome[kind] + baseIncome) | 0;
                    const sameKind = business.getIllegalKind();
                    player.kindBuildingCount[sameKind] = (player.kindBuildingCount[sameKind] + 1) | 0;
                }
            }
            player.totalPropertyValue = (player.totalPropertyValue + business.getPropertyValue()) | 0;
        }
    }
    return net;
}

/**
 * Computes each kind's market share (kindMarketShare, against all players' kindIncome) and its kind multiplier
 * (kindIncomeMultiplier) from the market share and building count.
 *
 * Split from: recomputeEconomy (sub_430c30).
 */
function computeMarketShares(player: CPlayer) {
    const totals = new Int32Array(MARKET_KIND_COUNT);   // local int32[5], zeroed (the original zeroes it in a loop)
    const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
    for (let listedPlayer = players.seek(LIST_OP.FIRST, 0); listedPlayer !== 0;
        listedPlayer = players.seek(LIST_OP.NEXT, 0)) {
        for (let kind = 0; kind < MARKET_KIND_COUNT; kind++) {
            totals[kind] = (totals[kind] + listedPlayer.getKindIncome(kind)) | 0;
        }
    }
    for (let i = 0; i < MARKET_KIND_COUNT; i++) {
        if (totals[i] < MIN_MARKET_TOTAL) {
            totals[i] = MIN_MARKET_TOTAL;
        }
        const total = totals[i];
        if (total !== 0) {                 // always true after the clamp above
            player.kindMarketShare[i] = toFloat32(div(fromInt32(player.kindIncome[i]), fromInt32(total)));
        } else {
            player.kindMarketShare[i] = 0;
        }
        const countFactor = lookupStepTable(BUILDING_COUNT_INCOME_STEPS, player.kindBuildingCount[i]);
        const sharePct = crtFtol(mul(fromDouble(player.kindMarketShare[i]), fromDouble(PERCENT)));
        // countFactor is kept at full x87 precision
        const shareFactor = lookupStepTable(MARKET_SHARE_INCOME_STEPS, sharePct);
        player.kindIncomeMultiplier[i] = toFloat32(mul(shareFactor, countFactor));
    }
}

/**
 * Sets the kind multipliers to 1 for LEGAL and TROUBLESHOOTING, then applies for every kind but LEGAL the rumour,
 * investigation and legalization factors.
 *
 * Split from: recomputeEconomy (sub_430c30).
 */
function applyIncomeFactors(player: CPlayer) {
    player.kindIncomeMultiplier[ILLEGAL_KIND.LEGAL] = 1;
    player.kindIncomeMultiplier[ILLEGAL_KIND.TROUBLESHOOTING] = 1;
    for (let kind = 1; kind < MARKET_KIND_COUNT; kind++) {
        if (player.isRumourActive()) {
            player.kindIncomeMultiplier[kind] = toFloat32(mul(fromDouble(RUMOUR_INCOME_FACTOR), fromDouble(player.kindIncomeMultiplier[kind])));
        }
        if (player.isInvestigationActive()) {
            player.kindIncomeMultiplier[kind] = toFloat32(mul(fromDouble(INVESTIGATION_INCOME_FACTOR), fromDouble(player.kindIncomeMultiplier[kind])));
        }
        const level = int16(player.world.getLegalizationLevel(kind));
        player.kindIncomeMultiplier[kind] = toFloat32(mul(fromDouble(LEGALIZATION_INCOME_FACTOR[level]), fromDouble(player.kindIncomeMultiplier[kind])));
    }
}
