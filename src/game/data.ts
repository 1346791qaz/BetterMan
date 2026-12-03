import type { Group, Slot } from './types';

export const GROUPS: Record<Group, { name: string; role: string; color: string; light: string; dark: string; primaryA: string; primaryB: string }> = {
  hearth: { name: 'Hearth', role: 'Tank', color: '#4f7fe0', light: '#9cc0ff', dark: '#2346a6', primaryA: 'Vitality', primaryB: 'Resolve' },
  upkeep: { name: 'Upkeep', role: 'Healer', color: '#4a8a56', light: '#9be3a8', dark: '#1f5a2c', primaryA: 'Mind', primaryB: 'Spirit' },
  craft: { name: 'Craft', role: 'DPS', color: '#a3413a', light: '#f4b0a8', dark: '#6a1f1c', primaryA: 'Might', primaryB: 'Precision' },
};

export const EFFORTS = {
  quick: { name: 'Quick', hint: 'under 10 min', exp: 60, crate: 0.08 },
  standard: { name: 'Standard', hint: '10 to 45 min', exp: 120, crate: 0.18 },
  heavy: { name: 'Heavy', hint: '45 min +', exp: 250, crate: 0.35 },
} as const;

export type SlotBase = 'main' | 'off' | 'head' | 'body' | 'hands' | 'legs' | 'feet' | 'ears' | 'neck' | 'wrist' | 'ring';

export const SLOTS: { slot: Slot; base: SlotBase; label: string; unlock: number; weight: number }[] = [
  { slot: 'main', base: 'main', label: 'Main', unlock: 1, weight: 2.0 },
  { slot: 'off', base: 'off', label: 'Off-hand', unlock: 5, weight: 1.2 },
  { slot: 'head', base: 'head', label: 'Head', unlock: 3, weight: 1.0 },
  { slot: 'body', base: 'body', label: 'Body', unlock: 1, weight: 1.5 },
  { slot: 'hands', base: 'hands', label: 'Hands', unlock: 3, weight: 1.0 },
  { slot: 'legs', base: 'legs', label: 'Legs', unlock: 1, weight: 1.3 },
  { slot: 'feet', base: 'feet', label: 'Feet', unlock: 1, weight: 1.0 },
  { slot: 'ears', base: 'ears', label: 'Ears', unlock: 12, weight: 0.7 },
  { slot: 'neck', base: 'neck', label: 'Neck', unlock: 8, weight: 0.7 },
  { slot: 'wrist', base: 'wrist', label: 'Wrist', unlock: 15, weight: 0.7 },
  { slot: 'ring1', base: 'ring', label: 'Ring', unlock: 18, weight: 0.7 },
  { slot: 'ring2', base: 'ring', label: 'Ring', unlock: 20, weight: 0.7 },
];

export const TIER_LEVELS = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45];
export const tierForLevel = (lv: number) => TIER_LEVELS.filter((l) => l <= lv).length;

export interface Theme {
  key: string;
  name: string;
  blurb: string;
  sets: string[];
  nouns: Record<SlotBase, string>;
  relics: string[];
}

const n = (main: string, off: string, head: string, body: string, hands: string, legs: string, feet: string, ears: string, neck: string, wrist: string, ring: string): Record<SlotBase, string> =>
  ({ main, off, head, body, hands, legs, feet, ears, neck, wrist, ring });

export const THEMES: Theme[] = [
  { key: 'vowkeeper', name: 'Vowkeeper', blurb: 'Partnership, romance, devotion',
    sets: ['Promise', 'Steadfast', "Vowkeeper's", 'Hearthbound', 'Twinflame', 'Lodestar', 'Devoted', 'Oathsworn', 'Heartforged', 'Eternal Vow'],
    nouns: n('Oathblade', 'Rose Buckler', 'Circlet', 'Doublet', 'Gauntlets', 'Breeches', 'Boots', 'Earrings', 'Locket', 'Bracer', 'Band'),
    relics: ['Vow Ring', 'Twinflame Candle', 'Pressed Rose', 'Lodestar Compass', 'Heart of Hearth'] },
  { key: 'guardian', name: 'Guardian', blurb: 'Parenting, protecting, teaching',
    sets: ['Cradle', 'Lullaby', "Lantern-bearer's", "Hearthguard's", "Dawnwarden's", 'Bulwark', 'Elderoak', 'Highshield', 'Lionheart', 'Sire of Dawn'],
    nouns: n("Warden's Mace", 'Lullaby Shield', 'Helm', 'Hauberk', 'Gauntlets', 'Greaves', 'Sabatons', 'Earring', 'Gorget Charm', 'Vambrace', 'Signet'),
    relics: ['Story Lantern', 'First Tooth Locket', 'Tiny Handprint', "Watchman's Horn", 'Crest of the Hearth'] },
  { key: 'shepherd', name: 'Shepherd', blurb: 'Pets, caretaking, looking after others',
    sets: ['Lambkin', "Fieldwalker's", 'Crookhand', 'Flockward', "Hillshepherd's", 'Meadowguard', "Starherd's", 'Highpasture', 'Gentlehand', "Good Shepherd's"],
    nouns: n('Crook', 'Lantern', 'Wool Cap', 'Fleece Coat', 'Mitts', 'Leggings', 'Walking Boots', 'Bell Earring', 'Whistle Pendant', 'Cord Bracelet', 'Ring'),
    relics: ['Silver Bell', 'Lucky Collar', 'Herding Whistle', 'Fleece of Plenty', "Starherd's Crook"] },
  { key: 'scholar', name: 'Scholar', blurb: 'Study, reading, skills',
    sets: ['Inkstained', "Novice's", 'Lamplit', "Annotator's", "Lorekeeper's", "Archivist's", 'Starchart', "Loremaster's", 'Sagelight', "Grand Librarian's"],
    nouns: n('Quill-staff', 'Tome', 'Reading Cap', 'Robe', 'Ink Gloves', 'Trousers', 'Soft Shoes', 'Earring', 'Spectacle Chain', 'Inkwell Bracer', 'Signet'),
    relics: ['Bottomless Inkwell', 'Dog-eared Primer', 'Brass Astrolabe', 'Lamp of Late Nights', 'Codex of Everything'] },
  { key: 'purifier', name: 'Purifier', blurb: 'Cleaning, tidying, chores',
    sets: ["Scrubber's", "Sweeper's", 'Dustward', 'Gleaming', 'Spotless', "Purifier's", 'Lustrous', 'Pristine', 'Radiant', 'Immaculate'],
    nouns: n('Grand Broom', 'Pail of Holding', 'Dust Cowl', 'Apron', 'Scrubbing Gloves', 'Trousers', 'Clogs', 'Ear Cuff', 'Pendant', 'Wristwrap', 'Ring'),
    relics: ['Everclean Rag', 'Dustbane Feather', 'Shining Pail', 'Mop of Ages', 'Crystal Broom'] },
  { key: 'wellspring', name: 'Wellspring', blurb: 'Hygiene, health, self-care',
    sets: ['Rinsing', 'Minted', 'Dewdrop', 'Brightward', 'Crystalspring', 'Clearwater', 'Pearlescent', 'Silverspring', 'Moonwell', 'Font of Purity'],
    nouns: n('Crystal Rod', 'Basin', 'Hood', 'Robe', 'Gloves', 'Skirt', 'Slippers', 'Pearl Earrings', 'Amulet', 'Bangle', 'Ring'),
    relics: ['Mint Sprig', 'Moonwater Vial', 'Pearl Comb', 'Silver Basin', 'Font Shard'] },
  { key: 'woodwright', name: 'Woodwright', blurb: 'Building, fixing, DIY',
    sets: ["Apprentice's", "Joiner's", 'Oakhewn', 'Dovetail', 'Plumbline', "Timberlord's", 'Ironwood', "Master Joiner's", "Architect's", 'Worldframe'],
    nouns: n('Framing Hammer', 'Chisel Set', 'Cap', 'Work Vest', 'Grips', 'Trousers', 'Boots', 'Earring', 'Plumb Pendant', 'Tape Bracer', 'Ring'),
    relics: ['True Square', 'Golden Level', 'Heartwood Mallet', "Architect's Compass", 'Worldframe Nail'] },
  { key: 'verdant', name: 'Verdant', blurb: 'Gardening, plants, outdoors',
    sets: ['Seedling', 'Sprout', 'Dewkissed', "Thornwarden's", "Bloomtender's", 'Rootbound', "Grovekeeper's", 'Wildcrown', 'Elderbloom', 'Worldroot'],
    nouns: n('Pruning Sickle', 'Trowel', 'Sunhat', 'Smock', 'Gloves', 'Breeches', 'Boots', 'Seed Earrings', 'Acorn Pendant', 'Vinebraid', 'Ring'),
    relics: ['Silver Trowel', 'Heartseed Locket', "Thornwarden's Shears", 'Evergreen Crown', 'Worldroot Sprig'] },
  { key: 'tinker', name: 'Tinker', blurb: 'Repairs, tech, cars',
    sets: ["Cog-turner's", "Tinkerer's", 'Brassbound', "Gearwright's", 'Sparkforged', 'Clockwork', "Artificer's", 'Aetherwired', "Mastermind's", "Grand Artificer's"],
    nouns: n('Wrench', 'Toolbelt', 'Goggles', 'Work Coat', 'Thick Gloves', 'Overalls', 'Steel-toe Boots', 'Gear Earring', 'Cog Pendant', 'Coil Bracer', 'Ring'),
    relics: ["Tinker's Loupe", 'Perpetual Spring', 'Brass Heart', 'Aether Coil', 'Clockwork Crown'] },
  { key: 'ember', name: 'Ember', blurb: 'Cooking, meals, kitchen',
    sets: ['Kindling', "Hearthcook's", 'Simmering', "Saucier's", 'Flambé', "Spicewarden's", "Emberchef's", 'Firesworn', "Banquet Lord's", 'Eternal Hearth'],
    nouns: n("Chef's Knife", 'Skillet', 'Toque', "Chef's Jacket", 'Oven Mitts', 'Kitchen Trousers', 'Kitchen Clogs', 'Pepper Earring', 'Spice Pendant', 'Kitchen Wrap', 'Ring'),
    relics: ["Grandmother's Spoon", 'Everwarm Pot', 'Phoenix Pepper', 'Golden Ladle', 'Ember of the First Hearth'] },
  { key: 'tidewarden', name: 'Tidewarden', blurb: 'Laundry, water, pools, boats',
    sets: ['Driftwood', 'Shoreline', "Tidecaller's", 'Saltwind', "Wavebreaker's", 'Coralguard', 'Deepcurrent', 'Stormtide', "Leviathan's", "Tidesovereign's"],
    nouns: n('Trident', 'Net', 'Sea Cap', 'Oilskin', 'Grips', 'Wader Breeches', 'Sea Boots', 'Shell Earring', 'Pearl Pendant', 'Rope Bracelet', 'Ring'),
    relics: ['Conch of Calm', 'Saltglass Pearl', 'Stormglass', "Leviathan's Scale", 'Tidecrown'] },
  { key: 'steward', name: 'Steward', blurb: 'Money, bills, admin',
    sets: ['Ledger', "Clerk's", "Accountant's", "Coinwarden's", "Treasurer's", "Seneschal's", "Chancellor's", 'Exchequer', "High Steward's", 'Golden Ledger'],
    nouns: n('Gilded Pen', 'Ledger', 'Cap', 'Waistcoat', 'Gloves', 'Trousers', 'Buckled Shoes', 'Earring', 'Key Pendant', 'Abacus Bracer', 'Signet'),
    relics: ['Lucky Coin', 'Balanced Scales', 'Master Key', 'Seal of Office', 'Golden Ledger'] },
  { key: 'bard', name: 'Bard', blurb: 'Music, art, creativity',
    sets: ["Busker's", "Minstrel's", "Troubadour's", "Lyrist's", "Balladeer's", "Songweaver's", "Virtuoso's", 'Muse-touched', "Maestro's", 'Eternal Song'],
    nouns: n('Lute', 'Songbook', 'Feathered Cap', "Performer's Coat", 'Gloves', 'Trousers', 'Dancing Shoes', 'Note Earring', 'Tuning Pendant', 'Ribboned Bracelet', 'Ring'),
    relics: ['Silver Pick', 'Muse Feather', 'Echoing Shell', "Maestro's Baton", 'First Note'] },
  { key: 'pilgrim', name: 'Pilgrim', blurb: 'Fitness, walking, travel',
    sets: ["Wanderer's", "Trailblazer's", 'Roadworn', "Stridewarden's", 'Summit', "Farstrider's", "Stormrunner's", 'Ironlung', "Peakmaster's", "World-walker's"],
    nouns: n('Walking Staff', 'Waterskin', 'Headband', 'Travel Tunic', 'Grips', 'Trail Breeches', 'Trail Boots', 'Earring', 'Compass Pendant', 'Wristwrap', 'Ring'),
    relics: ["Pilgrim's Compass", 'Summit Stone', 'Second Wind', 'Boots of the Long Road', 'Map of Everywhere'] },
  { key: 'sage', name: 'Sage', blurb: 'Mindfulness, faith, reflection',
    sets: ["Acolyte's", "Seeker's", 'Quietmind', "Lightbearer's", 'Contemplative', 'Serene', "Starseer's", 'Enlightened', "Archsage's", 'Stillheart'],
    nouns: n('Prayer Staff', 'Censer', 'Circlet', 'Vestments', 'Wraps', 'Robes', 'Sandals', 'Earring', 'Prayer Beads', 'Bangle', 'Ring'),
    relics: ['Smooth Stone', 'Candle of Patience', 'Starseer Lens', 'Bell of Stillness', 'Stillheart'] },
];

export const themeOf = (key: string) => THEMES.find((t) => t.key === key) ?? THEMES[0];

// Milestone relics: level -> effect
export const RELIC_MILESTONES = [
  { level: 10, effect: 'jobExp', value: 5, text: (job: string) => `+5% ${job} EXP` },
  { level: 20, effect: 'wardCap', value: 1, text: () => '+1 Ward capacity (max 4)' },
  { level: 30, effect: 'crateChance', value: 5, text: (job: string) => `+5% crate chance on ${job} duties` },
  { level: 40, effect: 'crowns', value: 10, text: () => '+10% Crowns from crates' },
  { level: 50, effect: 'jobExp', value: 10, text: (job: string) => `+10% ${job} EXP` },
];

export interface TraitDef {
  key: string;
  min: number;
  max: number;
  legendary?: boolean;
  phase2?: boolean;
  text: (v: number, job: string) => string;
}

export const TRAITS: TraitDef[] = [
  { key: 'jobExp', min: 2, max: 8, text: (v, j) => `+${v}% ${j} EXP` },
  { key: 'crateChance', min: 1, max: 4, text: (v, j) => `+${v}% crate chance on ${j} duties` },
  { key: 'crowns', min: 3, max: 10, text: (v) => `+${v}% Crowns from crates` },
  { key: 'fortune', min: 5, max: 25, text: (v) => `+${v} Fortune` },
  { key: 'chainCap', min: 5, max: 15, text: (v) => `Chain bonus cap +${v}%` },
  { key: 'honeyFavor', min: 1, max: 1, text: () => '+1 Favor on Honey-Do completion' },
  { key: 'beastDmg', min: 5, max: 15, phase2: true, text: (v) => `+${v}% damage to beasts` },
  { key: 'shield', min: 5, max: 12, phase2: true, text: (v) => `Start adventures with a ${v}% shield` },
  { key: 'doubleChain', min: 10, max: 10, legendary: true, text: () => '10% chance a completion adds 2 Chain links' },
  { key: 'firstDutyToken', min: 1, max: 1, legendary: true, text: () => 'First duty each day grants +1 Adventure Token' },
  { key: 'wardFast', min: 1, max: 1, legendary: true, text: () => 'Wards recharge every 6 duties instead of 7' },
];
export const traitDef = (k: string) => TRAITS.find((t) => t.key === k)!;

export const CONSUMABLES: Record<string, { name: string; text: string; icon: string; rarity: number }> = {
  momentum: { name: 'Elixir of Momentum', text: 'Your next 3 duties grant double EXP.', icon: 'flask', rarity: 3 },
  crateCharm: { name: 'Crate Charm', text: 'Your next 5 duties get +10% crate chance.', icon: 'charm', rarity: 1 },
  luckyDraught: { name: 'Lucky Draught', text: 'The next crate you open gets +1 rarity on its best roll.', icon: 'flask', rarity: 2 },
  prospectorCharm: { name: "Prospector's Charm", text: 'Use when you start gathering: each round, the worst of the three nodes is marked.', icon: 'charm', rarity: 1 },
  divinerCharm: { name: "Diviner's Charm", text: 'Use when you start gathering: each round, the best node glows.', icon: 'charm', rarity: 2 },
};

export const TITLES = [
  'Keeper of the Hearth', 'Dustbane', 'Tender of Green Things', 'The Unflinching', 'Friend of Small Creatures',
  'Bearer of Lanterns', 'The Well-Rested', 'Breaker of Clutter', 'Warden of the Pantry', 'The Punctual',
  'Mender of Doors', 'Knight of the Dishes', 'The Steadfast', 'Seeker of Order', 'Champion of Tuesdays',
  'Sworn of the Hearthstone', 'The Gleaming', 'Lord of Lists', 'Wanderer Returned', 'Crystal-touched',
];

export const MATERIALS: { key: string; name: string; band: number; rarity: number; color: string }[] = [
  { key: 'dewcap', name: 'Dewcap Herb', band: 1, rarity: 0, color: '#9ad07a' },
  { key: 'briar', name: 'Briar Twig', band: 1, rarity: 0, color: '#a07a50' },
  { key: 'honeyamber', name: 'Honeyamber', band: 1, rarity: 1, color: '#f0b64a' },
  { key: 'bristle', name: 'Bramble Bristle', band: 1, rarity: 0, color: '#7a6040' },
  { key: 'thornhide', name: 'Thornmaw Hide', band: 1, rarity: 1, color: '#6fa86a' },
  { key: 'heartseed', name: 'Heartseed', band: 1, rarity: 2, color: '#f07a9a' },
  { key: 'seasalt', name: 'Sea Salt', band: 2, rarity: 0, color: '#e6eef6' },
  { key: 'driftwood', name: 'Driftwood', band: 2, rarity: 0, color: '#b8a080' },
  { key: 'pearl', name: 'Saltglass Pearl', band: 2, rarity: 1, color: '#dff1ff' },
  { key: 'crabshell', name: 'Glasscrab Shell', band: 2, rarity: 0, color: '#8fd0e0' },
  { key: 'brine', name: 'Brine Essence', band: 2, rarity: 1, color: '#4ab0c0' },
  { key: 'bellmetal', name: 'Bellmetal Shard', band: 2, rarity: 2, color: '#d0b070' },
  { key: 'glimmer', name: 'Glimmer Ore', band: 3, rarity: 0, color: '#d6e2f0' },
  { key: 'quarrystone', name: 'Quarrystone', band: 3, rarity: 0, color: '#9a9aa8' },
  { key: 'emberstone', name: 'Emberstone', band: 3, rarity: 1, color: '#f07040' },
  { key: 'cinder', name: 'Cinder Ash', band: 3, rarity: 0, color: '#707080' },
  { key: 'slagscale', name: 'Slag Scale', band: 3, rarity: 1, color: '#806050' },
  { key: 'furnacecore', name: 'Furnace Core', band: 3, rarity: 2, color: '#ff9040' },
  { key: 'gloamcap', name: 'Gloamcap Mushroom', band: 4, rarity: 0, color: '#9a80d0' },
  { key: 'ironwood', name: 'Ironwood Log', band: 4, rarity: 0, color: '#6a5040' },
  { key: 'moonsilk', name: 'Moonsilk', band: 4, rarity: 1, color: '#e0e0ff' },
  { key: 'mothdust', name: 'Moth Dust', band: 4, rarity: 0, color: '#c0b0e0' },
  { key: 'antler', name: 'Antler of Hollow', band: 4, rarity: 1, color: '#e0d0b0' },
  { key: 'lanternheart', name: 'Lantern Heart', band: 4, rarity: 2, color: '#ffe27a' },
  { key: 'skyglass', name: 'Skyglass Shard', band: 5, rarity: 0, color: '#9fd8ff' },
  { key: 'prismsand', name: 'Prism Sand', band: 5, rarity: 0, color: '#f0d0ff' },
  { key: 'starcrystal', name: 'Starcrystal', band: 5, rarity: 1, color: '#bfe8ff' },
  { key: 'voidglass', name: 'Voidglass', band: 5, rarity: 0, color: '#6050a0' },
  { key: 'echo', name: 'Echo Fragment', band: 5, rarity: 1, color: '#a0a0d0' },
  { key: 'sovtear', name: "Sovereign's Tear", band: 5, rarity: 2, color: '#7fd3ff' },
  // Elemental shards (band 0: no world of their own). Dropped by creatures of that element; used to imbue gear.
  { key: 'shard_fire', name: 'Ember Shard', band: 0, rarity: 1, color: '#ff8a4c' },
  { key: 'shard_water', name: 'Tide Shard', band: 0, rarity: 1, color: '#5ab8ff' },
  { key: 'shard_earth', name: 'Stone Shard', band: 0, rarity: 1, color: '#c9a36a' },
  { key: 'shard_storm', name: 'Gale Shard', band: 0, rarity: 1, color: '#e6e15a' },
  { key: 'shard_light', name: 'Dawn Shard', band: 0, rarity: 1, color: '#fff2b0' },
  { key: 'shard_arcane', name: 'Rune Shard', band: 0, rarity: 1, color: '#b78cff' },
  // Gathering-only finds (kept after the crafting materials so bench recipes keep their order).
  { key: 'copperore', name: 'Copper Ore', band: 1, rarity: 0, color: '#d08a52' },
  { key: 'mossstone', name: 'Mossy Stone', band: 1, rarity: 0, color: '#7f9a6a' },
  { key: 'quartz', name: 'Hollow Quartz', band: 1, rarity: 1, color: '#e8e0f8' },
  { key: 'kelp', name: 'Sea Kelp', band: 2, rarity: 0, color: '#4f8a5a' },
  { key: 'tideglass', name: 'Tideglass', band: 2, rarity: 0, color: '#8fd8e8' },
  { key: 'ashbloom', name: 'Ashbloom', band: 3, rarity: 0, color: '#c86a5a' },
  { key: 'emberroot', name: 'Emberroot', band: 3, rarity: 1, color: '#ff7a3a' },
  { key: 'bogiron', name: 'Bog Iron', band: 4, rarity: 0, color: '#6a6a7a' },
  { key: 'duskstone', name: 'Duskstone', band: 4, rarity: 0, color: '#5a4a8a' },
  { key: 'moonquartz', name: 'Moonquartz', band: 4, rarity: 1, color: '#d8e0ff' },
  { key: 'starbloom', name: 'Starbloom', band: 5, rarity: 0, color: '#f0e0ff' },
  { key: 'voidmoss', name: 'Voidmoss', band: 5, rarity: 0, color: '#4a3a7a' },
  { key: 'riftpetal', name: 'Rift Petal', band: 5, rarity: 1, color: '#c890ff' },
];
export const materialOf = (k: string) => MATERIALS.find((m) => m.key === k);

export const STARTER_JOBS: { name: string; group: Group; icon: string; theme: string }[] = [
  { name: 'Husband', group: 'hearth', icon: 'rings', theme: 'vowkeeper' },
  { name: 'Father', group: 'hearth', icon: 'shieldChild', theme: 'guardian' },
  { name: 'Janitor', group: 'upkeep', icon: 'broom', theme: 'purifier' },
  { name: 'Hygienist', group: 'upkeep', icon: 'drop', theme: 'wellspring' },
  { name: 'Carpenter', group: 'craft', icon: 'hammer', theme: 'woodwright' },
  { name: 'Gardener', group: 'craft', icon: 'sprout', theme: 'verdant' },
];

export const STARTER_BOONS: { name: string; rarity: number; cooldownDays: number }[] = [
  { name: 'A fancy coffee', rarity: 0, cooldownDays: 2 },
  { name: 'A favorite snack', rarity: 0, cooldownDays: 2 },
  { name: 'Guilt-free hour of gaming', rarity: 1, cooldownDays: 3 },
  { name: 'New book or game (set a price limit)', rarity: 2, cooldownDays: 14 },
  { name: 'Solo afternoon off', rarity: 3, cooldownDays: 21 },
  { name: 'Takeout night, your pick', rarity: 4, cooldownDays: 30 },
];
