// Favours: the business value tiers, the favour ladders (the (district class, value tier) → favour if-chains of the
// permit, raid and demolish checks) and the text of a favour button.
// <imports>
import { G } from "../runtime/globals.ts";
import { crtFtolOf, format } from "./crt.ts";
import { BUSINESS_TYPES, FAVOUR_ACTIONS } from "./gameData.ts";
import { DISTRICT_CLASS, FAVOUR } from "./ids.ts";
// </imports>

// Price limits of the business value tiers, by district class (SLUM, MIDDLE_CLASS, CENTER): a price below limits[0]
// is tier 0, below limits[1] tier 1, else tier 2 (compared unsigned). Two limits happen to equal other constants of
// the game (200000 = CPlayer's CREDIT_LIMIT, 2000000 = CAIPlayer's RICH_NET_INCOME); they are unrelated.
const VALUE_TIER_PRICE_LIMITS = [
    [100000, 200000],
    [750000, 1000000],
    [1500000, 2000000],
];

// Original: sub_4212c2 at 0x4212c2
/**
 * Returns a 0/1/2 value tier for a business from its district class and price.
 *
 * Reads the business type's districtClass and price. A type of DISTRICT_CLASS.ANY is tier 2. (The original tests the
 * district classes in turn, some of them twice; the function is pure, so a table gives the same results.)
 */
export function getBusinessValueTier(businessIndex: number): number {
    const districtClass = BUSINESS_TYPES[businessIndex].districtClass;
    const price = BUSINESS_TYPES[businessIndex].price >>> 0;   // compared unsigned
    if (districtClass !== DISTRICT_CLASS.SLUM && districtClass !== DISTRICT_CLASS.MIDDLE_CLASS &&
        districtClass !== DISTRICT_CLASS.CENTER) {
        return 2;
    }
    const limits = VALUE_TIER_PRICE_LIMITS[districtClass];
    if (price < limits[0]) return 0;
    if (price < limits[1]) return 1;
    return 2;
}

/**
 * Returns the text of a favour button.
 *
 * A point cost (truncated to an int) above 1 picks pluralMsg, formatted with the cost, else singularMsg.
 *
 * Split from: drawBusinessInfoPanel (sub_421370) and CHotelHQ.drawInfoPanel (sub_4152f0), the info panels of
 * CBusinessBuilding and CHotelHQ, which build the text this way.
 */
export function favourButtonText(favour: number, group: number, pluralMsg: number, singularMsg: number): string {
    const favourCost = crtFtolOf(FAVOUR_ACTIONS[favour].points);
    if (favourCost > 1) {
        return format(G.stringTable.getString(group, pluralMsg), favourCost);
    }
    return format(G.stringTable.getString(group, singularMsg));
}

/** One rung of a favour ladder: the favour that a business of this district class and value tier needs. */
export interface FavourLadderStep {
    districtClass: number;
    tier: number;                    // getBusinessValueTier
    favour: number;
}

// The permit favours of opening or converting to a business type (CPlayer.canOpenBusiness and getPermitFavourCost,
// CUpgradeBusinessCommand), in the order the original tests them. Slum tier 0 needs no favour and is not a rung: the
// callers that allow it test it first. DISTRICT_CLASS.ANY has no rung either; those callers then let only
// ILLEGAL_KIND.SUPPORT through. PERMIT_CENTER_TIER2 is a politician favour, the others are police favours.
export const PERMIT_FAVOURS: FavourLadderStep[] = [
    { districtClass: DISTRICT_CLASS.SLUM, tier: 1, favour: FAVOUR.PERMIT_SLUM_TIER1 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 2, favour: FAVOUR.PERMIT_SLUM_TIER2 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 0, favour: FAVOUR.PERMIT_MIDDLE_TIER0 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 1, favour: FAVOUR.PERMIT_MIDDLE_TIER1 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 2, favour: FAVOUR.PERMIT_MIDDLE_TIER2 },
    { districtClass: DISTRICT_CLASS.CENTER, tier: 0, favour: FAVOUR.PERMIT_CENTER_TIER0 },
    { districtClass: DISTRICT_CLASS.CENTER, tier: 1, favour: FAVOUR.PERMIT_CENTER_TIER1 },
    { districtClass: DISTRICT_CLASS.CENTER, tier: 2, favour: FAVOUR.PERMIT_CENTER_TIER2 },
];

// The raid favours, in the order the original tests them. The raid button (fillRivalBuildingButtons) is offered only
// for a business whose district and value tier match a rung whose favour the local player has, and CPoliceRaidCommand
// spends that rung's favour. Middle-class tier 2 and the center have no rung, so the button is never offered there (a
// raid already ordered still runs, for free, if the business changes type to such a tier before it starts:
// CPoliceRaidCommand). To make them raidable, add a rung here (the button's price text in fillRivalBuildingButtons
// knows only the slum and middle-class favours).
export const RAID_FAVOURS: FavourLadderStep[] = [
    { districtClass: DISTRICT_CLASS.SLUM, tier: 0, favour: FAVOUR.RAID_SLUM_TIER0 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 1, favour: FAVOUR.RAID_SLUM_TIER1 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 2, favour: FAVOUR.RAID_SLUM_TIER2 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 0, favour: FAVOUR.RAID_MIDDLE_TIER0 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 1, favour: FAVOUR.RAID_MIDDLE_TIER1 },
];

// The demolish favours (CBusinessBuilding's demolish button and its DEMOLISH action). Only slum businesses can be
// demolished.
export const DEMOLISH_FAVOURS: FavourLadderStep[] = [
    { districtClass: DISTRICT_CLASS.SLUM, tier: 0, favour: FAVOUR.DEMOLISH_SLUM_TIER0 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 1, favour: FAVOUR.DEMOLISH_SLUM_TIER1 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 2, favour: FAVOUR.DEMOLISH_SLUM_TIER2 },
];

/**
 * Walks a favour ladder as the original's if-chains do.
 *
 * For each rung it calls districtClassOf() and compares the result with the rung's district class, then calls
 * getBusinessValueTier(businessType) and compares it with the rung's tier, then, if tryFavour is given, calls it
 * (hasFavoursFor or spendFavoursFor) with the rung's favour. Each test runs only when the ones before it matched.
 * Returns the first rung where all of them match, or null.
 *
 * Helper (not an original function).
 */
export function findFavourLadderStep(ladder: FavourLadderStep[], districtClassOf: () => number, businessType: number,
    tryFavour?: (favour: number) => number): FavourLadderStep | null {
    for (const step of ladder) {
        if (districtClassOf() === step.districtClass && getBusinessValueTier(businessType) === step.tier &&
            (tryFavour === undefined || tryFavour(step.favour) !== 0)) {
            return step;
        }
    }
    return null;
}
