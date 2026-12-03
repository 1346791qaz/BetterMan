import type { SlotBase } from './data';
import type { Group } from './types';

/**
 * Gear catalog: class-specific item types, like FF14's class gear. For every slot each role has 9 types
 * (heavy for Tanks, cloth for Healers, leather and tools for DPS) plus its theme's own signature piece,
 * so a slot holds about 30 kinds across the game. A type sets the item's name, how its stats lean, the
 * tier it starts appearing at, and sometimes a signature bonus. Names read "<theme set> <type>".
 */
export type Lean = 'balanced' | 'primary' | 'secondary' | 'swift' | 'lucky';
export interface Kind { id: string; name: string; lean: Lean; minTier: number; sig?: string }

const N: Record<Group, Record<SlotBase, string[]>> = {
  hearth: {
    main: ['Longsword', 'Warhammer', 'Mace', 'Flail', 'Halberd', 'Bastard Sword', 'Morning Star', 'War Axe', 'Greatsword'],
    off: ['Kite Shield', 'Buckler', 'Round Shield', 'Heater Shield', 'Tower Shield', 'Spiked Shield', 'Pavise', 'Lantern Shield', 'Aegis'],
    head: ['Nasal Helm', 'Sallet', 'Bascinet', 'Barbute', 'Visored Helm', 'Armet', 'Horned Helm', 'Great Helm', 'Crowned Helm'],
    body: ['Hauberk', 'Gambeson', 'Scale Mail', 'Brigandine', 'Lamellar', 'Splint Mail', 'Cuirass', 'Coat of Plates', 'Full Plate'],
    hands: ['Mailed Mitts', 'Plated Gloves', 'Gauntlets', 'Bracered Gloves', 'Iron Fists', 'Spiked Gauntlets', 'Hourglass Gauntlets', 'Lobster Gauntlets', 'Warden Gauntlets'],
    legs: ['Chausses', 'Mail Leggings', 'Greaves', 'Cuisses', 'Faulds', 'Splinted Greaves', 'Plated Tassets', 'Legplates', 'Warden Greaves'],
    feet: ['Mail Boots', 'Iron Boots', 'Riveted Boots', 'Spurred Boots', 'Plated Boots', 'Stompers', 'War Treads', 'Sabatons', 'Warden Sabatons'],
    ears: ['Iron Studs', 'Bronze Cuffs', 'Bell Earrings', 'Steel Earrings', 'Shield Hoops', 'Oath Studs', 'Crest Studs', 'Lion Earrings', 'Garnet Drops'],
    neck: ['Iron Choker', 'Torque', 'Shield Pendant', 'Gorget', 'Oath Medallion', 'Lion Amulet', 'Bastion Locket', 'Heraldic Chain', 'Chain of Office'],
    wrist: ['Iron Bangle', 'Riveted Band', 'Bracers', 'Chain Cuff', 'Shield Cuffs', 'Oath Bracelet', 'Vambraces', 'Lion Bracer', 'Bastion Band'],
    ring: ['Iron Band', 'Signet', 'Shield Ring', 'Crest Ring', 'Oath Ring', 'Garnet Ring', 'Lion Ring', 'Bastion Ring', "Warden's Band"],
  },
  upkeep: {
    main: ['Wand', 'Staff', 'Rod', 'Cane', 'Crook', 'Scepter', 'Orb Staff', 'Censer Staff', 'Aspergillum'],
    off: ['Prayer Book', 'Lantern', 'Herb Satchel', 'Basin', 'Censer', 'Tome', 'Chalice', 'Crystal Orb', 'Hymnal'],
    head: ['Hood', 'Coif', 'Cowl', 'Circlet', 'Veil', 'Turban', 'Wimple', 'Mitre', 'Diadem'],
    body: ['Robe', 'Habit', 'Tunic Dress', 'Cassock', 'Shawl Robe', 'Surplice', 'Dalmatic', 'Vestments', 'Cope'],
    hands: ['Wraps', 'Gloves', 'Mitts', 'Linen Wraps', 'Silk Gloves', 'Cuffed Gloves', "Healer's Mitts", 'Lace Gloves', 'Prayer Wraps'],
    legs: ['Trousers', 'Skirt', 'Slops', 'Linen Breeches', 'Wrap Skirt', 'Pantaloons', 'Kilt', 'Long Skirt', 'Robe Leggings'],
    feet: ['Sandals', 'Slippers', 'Clogs', 'Soft Shoes', 'Moccasins', 'Felt Shoes', 'Linen Boots', 'Pilgrim Sandals', 'Temple Slippers'],
    ears: ['Silver Hoops', 'Dew Studs', 'Pearl Drops', 'Feather Earrings', 'Moonstone Studs', 'Lotus Earrings', 'Bellflower Drops', 'Opal Studs', 'Crystal Drops'],
    neck: ['Prayer Beads', 'Amulet', 'Vial Pendant', 'Moon Pendant', 'Rosary', "Healer's Locket", 'Lotus Necklace', 'Crystal Pendant', 'Star Choker'],
    wrist: ['Bead Bracelet', 'Bangle', 'Ribbon Wrap', 'Silver Cuff', 'Prayer Bracelet', 'Charm Bracelet', 'Lotus Band', 'Moonstone Bangle', 'Crystal Cuff'],
    ring: ['Silver Band', 'Dewdrop Ring', 'Pearl Ring', 'Moonstone Ring', 'Lotus Ring', "Healer's Ring", 'Opal Ring', 'Crystal Ring', 'Star Ring'],
  },
  craft: {
    main: ['Dagger', 'Hand Axe', 'Hammer', 'Short Sword', 'Spear', 'Saber', 'Shortbow', 'Scimitar', 'Katar'],
    off: ['Toolbelt', 'Throwing Knives', 'Chisel Set', 'Quiver', 'Parrying Dagger', 'Spare Hammer', 'Grapple Hook', 'Bracer Blade', 'Main Gauche'],
    head: ['Cap', 'Bandana', 'Headband', 'Leather Hood', 'Skullcap', 'Goggles', 'Tricorn', 'Feathered Hat', 'Mask'],
    body: ['Jerkin', 'Work Coat', 'Leather Vest', 'Hide Armor', 'Doublet', 'Studded Leather', 'Duster', 'Brigand Coat', 'Longcoat'],
    hands: ['Work Gloves', 'Grips', 'Leather Gloves', 'Fingerless Gloves', 'Riding Gloves', 'Studded Gloves', "Archer's Gloves", 'Bracers', 'Gauntlets of Craft'],
    legs: ['Work Pants', 'Breeches', 'Leather Trousers', 'Cargo Trousers', 'Hide Leggings', 'Chaps', 'Riding Pants', 'Studded Breeches', 'Leg Wraps'],
    feet: ['Work Boots', 'Boots', 'Soft Boots', 'Trail Boots', 'Buckled Boots', 'Riding Boots', 'Steel-toe Boots', "Hunter's Boots", 'Treads'],
    ears: ['Copper Cuff', 'Steel Studs', 'Hoop', 'Bolt Studs', 'Fang Earring', 'Gear Earring', 'Feather Hoop', 'Flint Drops', 'Ruby Studs'],
    neck: ['Leather Cord', 'Whistle', 'Tooth Charm', 'Key Chain', 'Cog Pendant', 'Fang Necklace', 'Compass Pendant', 'Talisman', 'Ruby Pendant'],
    wrist: ['Tape Wrap', 'Cord Bracelet', 'Leather Bracer', 'Rope Bracelet', 'Copper Bangle', 'Studded Band', 'Wristguard', 'Gear Cuff', 'Ruby Cuff'],
    ring: ['Copper Band', 'Steel Ring', 'Knot Ring', 'Flint Ring', 'Gear Ring', 'Spur Ring', 'Fang Ring', "Hunter's Band", 'Ruby Ring'],
  },
};

// Same shape for every slot: early basics, then specialists, then late showpieces with signature bonuses.
const SHAPE: { lean: Lean; minTier: number; sig?: string }[] = [
  { lean: 'balanced', minTier: 1 },
  { lean: 'primary', minTier: 1 },
  { lean: 'secondary', minTier: 2 },
  { lean: 'swift', minTier: 3 },
  { lean: 'lucky', minTier: 4 },
  { lean: 'balanced', minTier: 5, sig: 'jobExp' },
  { lean: 'primary', minTier: 6, sig: 'crateChance' },
  { lean: 'secondary', minTier: 7, sig: 'fortune' },
  { lean: 'balanced', minTier: 9, sig: 'crowns' },
];

export const KINDS: Record<Group, Record<SlotBase, Kind[]>> = Object.fromEntries(
  (Object.keys(N) as Group[]).map((g) => [g, Object.fromEntries(
    (Object.keys(N[g]) as SlotBase[]).map((b) => [b, N[g][b].map((name, i) => ({ id: `${g}_${b}_${i + 1}`, name, ...SHAPE[i] }))]),
  )]),
) as Record<Group, Record<SlotBase, Kind[]>>;

/** The theme's own piece for a slot (e.g. a Vowkeeper's Oathblade): balanced, any tier. */
export const SIGNATURE_KIND = (g: Group, b: SlotBase): Kind => ({ id: `sig_${g}_${b}`, name: '', lean: 'balanced', minTier: 1 });

export const kindById = (id?: string): Kind | undefined => {
  if (!id) return undefined;
  const [g, b] = id.split('_') as [Group, SlotBase];
  return KINDS[g]?.[b]?.find((k) => k.id === id);
};

/** Stat split (primary A, primary B, secondary) for a lean. */
export const LEAN_SPLIT: Record<Lean, [number, number, number]> = {
  balanced: [0.6, 0.3, 0.1],
  primary: [0.78, 0.14, 0.08],
  secondary: [0.36, 0.56, 0.08],
  swift: [0.5, 0.2, 0.3],
  lucky: [0.5, 0.2, 0.3],
};
export const LEAN_TEXT: Record<Lean, string> = {
  balanced: 'Balanced', primary: 'Heavy on the main stat', secondary: 'Heavy on the second stat', swift: 'Extra Haste', lucky: 'Extra Fortune',
};
export const kindCount = () => Object.values(KINDS).reduce((a, g) => a + Object.values(g).reduce((x, l) => x + l.length, 0), 0);
