# BetterMan: Game Design Document

Version 0.1 · 2026-12-01
UI mockups: https://claude.ai/artifact/R2eqQKUfJEedv9RrH9dDag (private canvas)

A habit tracker built as a fantasy MMO-style game. Completing real-world duties earns EXP for a set of self-defined jobs (Husband, Father, Janitor, ...), plus loot, gear, tokens and materials that feed an adventure, gathering, crafting and trading layer.

The look is an original high-fantasy MMO style (starfield blues, crystal light, gold trim, glass tiles), inspired by the genre and by MMO companion apps. No names, art, creatures or UI assets from any existing game are used.

---

## 1. Design pillars and guardrails

1. **Real life is the only source of growth.** Job EXP comes only from logged real-world duties. Nothing in the game layer (adventures, crafting, market) grants job EXP. The game spends what life earns.
2. **Logging is two taps.** Open app, tap check. Everything else is optional.
3. **Forgiving, not punishing.** Streaks (Chains) can be protected with Wards. Missed Traveller requests just leave. No guilt screens.
4. **Lottery on top, fairness underneath.** Random drops, rolled traits and market swings provide excitement. Caps, pity timers and bounded multipliers keep the numbers sane.
5. **Anti-farming.** Each scheduled duty counts once per occurrence. Token earnings have daily caps. A duty cannot be logged more often than its schedule allows.
6. **Local and private.** Runs offline on the phone. No account, no server.

---

## 2. Platform and tech

| Decision | Choice | Why |
|---|---|---|
| Target | Native Android app (Capacitor wrapper of the web app), APK from GitHub Releases. Web version stays on GitHub Pages. | Exact-time reminders, storage Chrome can't clear |
| Stack | Vite + TypeScript + React | Needed for the Motion animation library (section 16) |
| Storage | IndexedDB via Dexie | Structured, large capacity, survives restarts |
| Offline | Service worker (Workbox) precaches the app | Works with no signal |
| Backup | One-tap export/import of a JSON save file; optional weekly auto-export reminder | Protects against storage clears and phone changes |
| Randomness | Seeded PRNG per roll, seeds stored with results | Reproducible, debuggable, no reroll exploits |
| Time | "Day" resets at a configurable hour (default 4:00 AM local) | Late-night logging counts for the right day |
| Feel | Howler.js, ZzFX, Motion, canvas particles, Vibration API | See section 16 |

---

## 3. Build phases

| Phase | Scope | Exit criteria |
|---|---|---|
| **1. Core loop** | Onboarding, create jobs and duties, duty board, logging, EXP and levels, Chains, Wards, crates, loot, Boons, Relics, gear (drops, equip, compare), Hero sheet, backup | Used daily for 2 weeks without friction |
| **2. Adventure** | Adventure and Gathering tokens, turn-based combat, 5 zones, bestiary, gathering minigame, materials | A full zone playable with balanced difficulty |
| **3. Economy** | Crystal Exchange market, crafting, Bazaar, Travellers, Favors | Prices stable over 30 simulated days |

---

## 4. Core loop

```
Real duty done → tap Complete → EXP + Chain + Favor + token(s) + crate roll
     ↓                                              ↓
 Job levels up → gear tiers, slots, Relics     Crates → gear, materials, Crowns, buffs, Boons
                                                    ↓
                Tokens → Adventures / Gathering → materials, rare gear
                                                    ↓
                Materials → Crafting / Market / Travellers → gear, Relics, Crowns, Boons
```

---

## 5. Jobs

Created by the player from a clean slate.

| Field | Notes |
|---|---|
| Name | Free text ("Husband") |
| Group | **Hearth** (combat role: Tank), **Upkeep** (Healer), **Craft** (DPS). Sets color, stats and ability kit |
| Icon | Chosen from a built-in icon library (~60 stroke icons) |
| Gear theme | One of 15 themes (section 9.6). Drives gear and ability naming |
| Ability names | Auto-generated from theme, renamable |

Starting suggestion (offered during onboarding, editable):

| Job | Group | Theme |
|---|---|---|
| Husband | Hearth | Vowkeeper |
| Father | Hearth | Guardian |
| Janitor | Upkeep | Purifier |
| Hygienist | Upkeep | Wellspring |
| Carpenter | Craft | Woodwright |
| Gardener | Craft | Verdant |

### 5.1 Leveling curve

EXP to go from level L to L+1 is stepped: flat within each 5-level band (the same bands as gear tiers), rising between bands. Levels 1-5 cost 300 each; every later band costs the old smooth curve's first level of the band, rounded down to 50:

```
legacy(L)  = round(150 + 15 * L^1.6)
xpToNext(L) = L <= 5 ? 300 : floor50(legacy(first level of L's band))
```

| Levels | EXP per level | Cumulative | Approx. days at ~290 EXP/day |
|---|---|---|---|
| 1-5 | 300 | 1,500 by Lv 6 | 5 |
| 6-10 | 400 | 3,500 by Lv 11 | 12 |
| 11-15 | 800 | 7,500 by Lv 16 | 26 |
| 16-20 | 1,400 | 14,500 by Lv 21 | 50 |
| 21-25 | 2,100 | 25,000 by Lv 26 | 86 |
| 26-30 | 2,900 | 39,500 by Lv 31 | 136 |
| 31-35 | 3,800 | 58,500 by Lv 36 | 202 |
| 36-40 | 4,750 | 82,250 by Lv 41 | 284 |
| 41-45 | 5,850 | 111,500 by Lv 46 | 384 |
| 46-49 | 7,000 | 139,500 by Lv 50 | 481 |

Past the first band no level costs more than under the old curve. On moving to this curve, any job that would drop below the level it already had is topped up with just enough EXP to keep it (once, tracked by `levelCurve`). Saves remember the last level whose rewards were paid (`rewardedLevel`), so levels gained from the switch still pay their crates and Relics. About 139,500 EXP to Lv 50, ~10% less than before, and most of the saving comes early.

**Level gate.** Each level needs 3 duties for that job since its last level (bonus completions, Honey-Dos and late review check-offs count), as well as the EXP. Until then the job's EXP stops one short of the next level and the rest banks; the third duty releases it. The count resets at each level, so banked EXP can never carry a job more than one level per 3 duties. The gate starts from each job's current level (no retroactive requirement) and doesn't apply at Lv 50. Late in the game the EXP cost already needs 10+ duties a level, so the gate only binds early or with very big duties. The job page and reward screen show "EXP ready · 2 more duties to reach Lv 8 · 340 banked".

**Gear EXP.** The Job EXP trait scales with gear tier: tier 1 rolls 2-5%, tier 10 rolls 8-23%. Gear can add at most 10% + 5% per gear tier the job has reached (15% at Lv 1, 60% at Lv 45+); Relics and set bonuses add up to 20% more. Late levels, where the grind is longest, get the most help.

### 5.2 Hero level

Hero EXP = sum of all job EXP. Hero curve = `2 * xpToNext(L)`, cap 99. The Hero level is the headline number on Home and gates Hero titles and cosmetic crests only (no stats), so adding many small jobs never feels mandatory.

---

## 6. Duties

| Field | Values |
|---|---|
| Name | Free text |
| Job | One job |
| Cadence | **Daily** (choose weekdays), **Weekly** (N times per week), **Every N days** (an N-day window, see 6.2a), **Honey-Do** (one-off with due date) |
| Effort | **Quick** (<10 min) 60 EXP · **Standard** (10-45 min) 120 EXP · **Heavy** (45+ min) 250 EXP |
| Notes | Optional |

### 6.1 EXP per completion

```
EXP = base(effort) * (1 + chainBonus) * (1 + buffBonus) * (1 + gearTraitBonus)
chainBonus  = min(0.10 * chain, 1.00)      # +10% per link, cap +100% at Chain 10
buffBonus   = from consumables (e.g. Elixir of Momentum = +100% for 3 duties)
gearTrait   = sum of "+x% <Job> EXP" traits on that job's equipped gear, cap +30%
```

Honey-Do quests: base = effort base × 2.5. Each has a **due date** (default: 7 days out, editable). Rewards favor acting early, never waiting:

| Completed | Reward modifier |
|---|---|
| 3+ days before due | +25% EXP, crate upgraded one tier |
| Before due | +10% EXP |
| On due day | base |
| Overdue | −10% per day, floor −50%. Card turns ember-orange and pulses |

They always award a crate (rarity by effort: Quick = Uncommon, Standard = Rare, Heavy = Epic).

### 6.2 Chains (streaks)

- Each duty has its own Chain. Completing a scheduled occurrence adds 1 link.
- Weekly duties chain by weeks met (N completions within the week).
- At day reset, any scheduled occurrence not completed **breaks** its Chain, unless a Ward is used.
- Chain milestones (7, 30, 100, 365) award a crate and a title.

### 6.2a Deadlines and Every-N windows

- Every duty's deadline is the end of its game day: the moment of the day reset (default 3:59 AM). The app always shows it, e.g. "Due by Fri 3:59 AM · 3 days left".
- **Every N days** is a window of N game days. A duty created today with N = 3 is due by the reset after day 2 (today, tomorrow or the day after).
- Done early: it rests until the window closes, then the next N-day window opens. Early completion never allows extra completions.
- Window missed: counts as one missed day for its Chain (Ward rules apply), then a new N-day window starts.

**Yesterday's review.** Misses from the day just ended don't break Chains at the reset. They wait in a review that opens on Home the first time the app is opened after the reset. Each missed duty has "I did it", which logs it for yesterday: the Chain grows as if it was on time, rewards count toward today's caps, and the daily-clear crate is not awarded retroactively. "Finish review" spends a Ward on each warded duty and breaks the rest. The review also closes on its own if a duty is checked off for today, or at the next reset. Only yesterday is reviewable; older missed days settle at once.

### 6.3 Wards (streak savers)

- Hold maximum **3**. Start with **1**.
- **Recharge:** +1 Ward per **7 completed duties** (any job). Also a rare crate drop and a craftable item.
- One Ward protects one missed duty's Chain, of any length (starting a Chain is the hard part, so ×1 is worth saving).
- In yesterday's review each missed duty with a Chain has a Ward slot. Auto-Ward pre-fills the longest Chains up to the Wards held; the player can move them before finishing. Days settled without a review (away more than a day, or the review never finished) use Auto-Ward the same way.

### 6.3a Skipping

- Daily and every-N duties can be **skipped** for today: no reward, Chain **held** (not broken, not grown), and the duty drops out of today's count and the daily-clear check.
- Limit: **2 skips per duty per rolling 7 days**. Past that, a Ward or a broken Chain applies as usual.
- Skipping an every-N duty moves its next due date forward by N days. A skip can be undone the same day.
- Weekly duties (any day) and Honey-Do quests (editable due date) don't need it.

### 6.4 Per-completion side rewards

| Reward | Rule |
|---|---|
| Favor | +1 Favor of the job's group (Hearth/Upkeep/Craft). Hold cap 30 each |
| Gathering Token | Quick: 30% chance · Standard: 1 · Heavy: 2. Earn cap 8/day |
| Adventure Token | +1 per 3 completed duties. Earn cap 5/day (plus 3 free daily) |
| Crate roll | Quick 8% · Standard 18% · Heavy 35%, +1% per Chain link (max +20%) |
| Daily clear | Completing every daily due today grants a bonus crate |

---

## 7. Crates and loot

### 7.1 Crate tiers and contents

| Crate | Rolls | Rarity odds per roll (C / U / R / E / L) |
|---|---|---|
| Common | 2 | 70 / 25 / 5 / 0 / 0 |
| Uncommon | 3 | 45 / 40 / 13 / 2 / 0 |
| Rare | 3 | 20 / 45 / 28 / 6 / 1 |
| Epic | 4 | 0 / 30 / 45 / 20 / 5 |
| Legendary | 5 | 0 / 0 / 40 / 45 / 15 |

Crate tier from a random duty roll: 60% Common, 28% Uncommon, 10% Rare, 2% Epic. Level-ups grant one crate a tier above the job's group average.

### 7.2 Loot categories (per roll)

| Category | Weight | Examples |
|---|---|---|
| Crowns | 28 | 20-400 by rarity |
| Materials | 24 | Zone materials up to the job's level band |
| Gear | 16 | A piece for the earning job, tier ≤ its level |
| Consumable buff | 12 | Elixir of Momentum, Crate Charm (+crate chance), Lucky Draught (+Fortune) |
| Tokens | 8 | Adventure or Gathering tokens |
| Cosmetic | 4 | Titles, crest colors, portrait frames |
| Ward | 2 | Only if below cap |

**Pity timer:** if 10 crates pass with no Epic+ roll, the next crate's best roll is upgraded to Epic.

### 7.3 Boons (real-world rewards)

Player-defined list, each with a rarity and an optional cooldown:

| Rarity | Example |
|---|---|
| Common | A fancy coffee |
| Uncommon | Guilt-free hour of gaming |
| Rare | New book or game under a price limit |
| Epic | Solo afternoon off |
| Legendary | Takeout night, your pick |

Boons are earned, not dropped. **The weekly reckoning:** every scheduled duty done on time counts for the week; every miss or Skip counts against it (Honey-Dos don't count). When the week closes (after Sunday's review), the on-time share picks the best Boon rarity on offer: 70% Common, 80% Uncommon, 90% Rare, 95% Epic, a perfect week of 10+ duties Legendary. Fewer than 3 due earns none. The player picks any of their Boons at or below that rarity (Crowns if none fit). Boons are held in inventory and redeemed with a tap (logged in the Journal). Crates never hold Boons.

**Slipping duties:** a duty skipped or missed 3+ times in 14 days gets a Home card: Adjust schedule opens the duty with its schedule section highlighted; "It's right" quiets it for 14 days. The point is to make fixing an over-ambitious schedule easier than skipping it.

**Daily Orders:** three app-wide goals each day. Report in (open the app), Hold the line (finish at least half, rounded up, of what is due today; a day with nothing due counts), Venture out (finish an Adventure or a Gathering trip). Each pays Crowns that grow with the streak for 10 days; Hold the line adds a Ward charge, Venture out a Gathering Token; all three add a crate (better at 7 and 14 days). Report in plus Hold the line each day builds the streak; 7/14/30/60/100 days drop milestone crates. A missed day costs the streak unless Auto-Ward covers it (streak 2+), and the streak gets Wards before Chains do. Unclaimed rewards pay out at rollover. The goal is a floor: on a bad day there is still something worth showing up for.

### 7.4 Relics

Permanent passive bonuses, one per job milestone (Lv 10, 20, 30, 40, 50), equipped in 5 Relic slots on the Hero sheet. Also obtainable from Travellers and Relic forging (crafting).

Examples: Silver Trowel (+5% Gardener EXP), Vow Ring (+1 Ward capacity, max 4), Story Lantern (+10% Hearth Favors), Tinker's Loupe (+5% crafting quality), Pilgrim's Compass (+1 free Adventure Token per day).

---

## 8. Hero sheet and inventory

- Header: Hero level, title, name, Crowns.
- Active job: level, EXP bar.
- Portrait: player-chosen image (stored locally) or default crystal silhouette.
- Left column: 5 Relic slots. Right column: 3 Ward slots, active buff, held Boon.
- Job grid grouped by Hearth / Upkeep / Craft with levels.
- Inventory tabs: Gear, Materials, Consumables, Boons, Cosmetics.

---

## 9. Gear

### 9.1 Slots and unlock levels (per job)

| Slot | Unlocks at | Slot weight (stat budget) |
|---|---|---|
| Main hand | 1 | 2.0 |
| Body | 1 | 1.5 |
| Legs | 1 | 1.3 |
| Feet | 1 | 1.0 |
| Head | 3 | 1.0 |
| Hands | 3 | 1.0 |
| Off-hand / Tool | 5 | 1.2 |
| Neck | 8 | 0.7 |
| Ears | 12 | 0.7 |
| Wrist | 15 | 0.7 |
| Ring 1 | 18 | 0.7 |
| Ring 2 | 20 | 0.7 |

### 9.2 Tiers

10 tiers per job, every 5 levels: T1 Lv 1, T2 Lv 5, T3 Lv 10 ... T10 Lv 45. Each tier is a named **set** of 12 pieces.
That is **120 base items per job**, unique per job via theme vocabulary (9.6).

**Item level** = tier required level + rarity bonus (Common +0, Uncommon +2, Rare +4, Epic +6, Legendary +8).

### 9.3 Stats

| Group | Primary A | Primary B |
|---|---|---|
| Hearth (Tank) | Vitality (HP) | Resolve (defense, threat) |
| Upkeep (Healer) | Mind (healing power) | Spirit (MP, MP regen) |
| Craft (DPS) | Might (damage) | Precision (crit chance) |

Shared secondaries: **Haste** (turn order), **Fortune** (loot luck: crate rarity and gathering yield, capped).

```
statBudget = round((4 + 1.2 * itemLevel) * slotWeight)
split: 60% Primary A, 30% Primary B, 10% one random secondary
```

### 9.4 Rolled traits (the lottery layer)

Trait count by rarity: Common 0 · Uncommon 1 · Rare 2 · Epic 3 · Legendary 4 (one from the Legendary-only pool). Trait values scale with item level.

Trait pool (initial ~30; sample):

| Trait | Range |
|---|---|
| +x% \<Job\> EXP | 2-8% |
| +x% crate chance on \<Job\> duties | 1-4% |
| +x% Crowns from all sources | 3-10% |
| +x% gathering yield | 3-10% |
| Chain bonus cap +x% | 5-15% |
| +x Fortune | scaled |
| Ability X costs 1 less MP | n/a |
| +x% damage to \<creature family\> | 5-15% |
| Start adventures with +x% HP shield | 5-12% |
| +1 Favor on Honey-Do completion | n/a |
| **Legendary only:** 10% chance a completion counts double for Chain | n/a |
| **Legendary only:** First duty each day grants +1 Adventure Token | n/a |
| **Legendary only:** Wards recharge every 6 duties instead of 7 | n/a |

Traits from the same family don't stack beyond the global caps listed in 6.1 and 6.4.

### 9.5 Set bonuses

Wearing 2 / 4 / 6 pieces of the same tier set: +3% primary stats / +5% job EXP (counts toward the 30% cap) / a set-specific adventure effect (e.g. Hearthguard 6: taunts also grant a 5% shield).

### 9.6 Themes and naming

Item name = `{Tier set name} {Slot noun}`, e.g. "Hearthguard's Lullaby Shield".
Each of the 15 themes defines 10 tier set names and 12 slot nouns. New jobs pick a theme; the 6 starting jobs have hand-written sets:

| Tier (Lv) | Husband · Vowkeeper | Father · Guardian | Janitor · Purifier | Hygienist · Wellspring | Carpenter · Woodwright | Gardener · Verdant |
|---|---|---|---|---|---|---|
| T1 (1) | Promise | Cradle | Scrubber's | Rinsing | Apprentice's | Seedling |
| T2 (5) | Steadfast | Lullaby | Sweeper's | Minted | Joiner's | Sprout |
| T3 (10) | Vowkeeper's | Lantern-bearer's | Dustward | Dewdrop | Oakhewn | Dewkissed |
| T4 (15) | Hearthbound | Hearthguard's | Gleaming | Brightward | Dovetail | Thornwarden's |
| T5 (20) | Twinflame | Dawnwarden's | Spotless | Crystalspring | Plumbline | Bloomtender's |
| T6 (25) | Lodestar | Bulwark | Purifier's | Clearwater | Timberlord's | Rootbound |
| T7 (30) | Devoted | Elderoak | Lustrous | Pearlescent | Ironwood | Grovekeeper's |
| T8 (35) | Oathsworn | Highshield | Pristine | Silverspring | Master Joiner's | Wildcrown |
| T9 (40) | Heartforged | Lionheart | Radiant | Moonwell | Architect's | Elderbloom |
| T10 (45) | Eternal Vow | Sire of Dawn | Immaculate | Font of Purity | Worldframe | Worldroot |

Slot nouns:

| Slot | Husband | Father | Janitor | Hygienist | Carpenter | Gardener |
|---|---|---|---|---|---|---|
| Main | Oathblade | Warden's Mace | Grand Broom | Crystal Rod | Framing Hammer | Pruning Sickle |
| Off | Rose Buckler | Lullaby Shield | Pail of Holding | Basin | Chisel Set | Trowel |
| Head | Circlet | Helm | Dust Cowl | Hood | Cap | Sunhat |
| Body | Doublet | Hauberk | Apron | Robe | Work Vest | Smock |
| Hands | Gauntlets | Gauntlets | Scrubbing Gloves | Gloves | Grips | Gloves |
| Legs | Breeches | Greaves | Trousers | Skirt | Trousers | Breeches |
| Feet | Boots | Sabatons | Clogs | Slippers | Boots | Boots |
| Ears | Earrings | Earring | Ear Cuff | Pearl Earrings | Earring | Seed Earrings |
| Neck | Locket | Gorget Charm | Pendant | Amulet | Plumb Pendant | Acorn Pendant |
| Wrist | Bracer | Vambrace | Wristwrap | Bangle | Tape Bracer | Vinebraid |
| Ring | Band | Signet | Ring | Ring | Ring | Ring |

The 15 themes for player-created jobs: Vowkeeper, Guardian, Shepherd, Scholar, Purifier, Wellspring, Woodwright, Verdant, Tinker, Ember (cooking), Tidewarden, Steward (finances, admin), Bard (arts, music), Pilgrim (fitness, travel), Sage (learning, faith). The full vocabulary tables live in `data/themes.ts`.

### 9.7 Acquisition

| Source | What |
|---|---|
| Crates | Random piece for the earning job, any unlocked tier |
| Bazaar | Common and Uncommon pieces of current tier for Crowns |
| Adventures | Rare+ pieces, zone-specific traits |
| Crafting | Guaranteed Uncommon+, choose slot |
| Travellers | Unique named pieces |
| Salvage | Breaks gear into materials and Crowns |

---

## 10. Adventures (Phase 2)

### 10.1 Tokens

- **3 free Adventure Tokens daily**, reset at day reset (unused free ones don't carry over).
- Earned tokens (6.4) carry over, hold cap 10.
- One token = one run.

### 10.2 Party and combat

- Party of up to 4 jobs, in an order the player sets (the leader stands in front and takes home the area crate). Any combination is allowed. A balanced party (one of each group) gets +10% all stats. Enemies scale with party size (calibrated so 1-3 heroes clear about as often as 4), and loot scales with size: a full party earns a third more than three heroes.
- Turn-based. Turn order by Haste. Speed controls: ×1, ×3, Auto (AI uses a simple priority list). Between fights heroes recover 25% HP and 30% MP; the fallen get back up at 20%.
- Auto-resolve: once a sub-area is cleared, a run there can be settled instantly for a token, played out by the same AI.
- Each job has 4 abilities: **Basic** (free), **Signature** (MP), **Utility** (cooldown), **Limit** (charges from damage dealt/taken/healed).

| Group | Basic | Signature | Utility | Limit |
|---|---|---|---|---|
| Hearth | Strike | Taunt (forces enemy target, 2 turns) | Guard (−50% damage, 1 turn) | Last Stand (party can't drop below 1 HP for 2 turns) |
| Upkeep | Smite | Heal (single target) | Regen / Cleanse | Restoration (full party heal + cleanse) |
| Craft | Strike | Damage-over-time | Burst (big hit, 2-turn cooldown) | Finisher (huge hit) |

Ability names come from the job's theme (Father's Taunt = "Dad Voice", Gardener's DoT = "Overgrowth"), renamable.

```
HP     = 400 + 80*L + 10*Vitality
MP     = 100 + 4*Spirit
Attack = 20 + 6*L + 2*(Might or Mind or Resolve, by group)
Damage = Attack * abilityPower * 100/(100 + enemyDefense) * rand(0.9..1.1) * (crit ? 1.5 : 1)
Crit   = 5% + Precision/20 %
```

- Enemies follow patterns with **telegraphs**: a big attack is announced one turn ahead ("The Matriarch coils its thorns..."), so Taunt and Guard are real decisions.
- **Wipe:** run ends, keep 50% of materials found, token spent. No other penalty.
- Runs: 3-5 encounters, last is an Elite or Boss. Target 2-4 minutes at ×1.

### 10.3 Zones and bestiary (original creatures)

| Zone (levels) | Regulars | Elite | Boss |
|---|---|---|---|
| **Briarhollow Thicket** (1-10) | Bramblehog, Mossback Toad, Thistle Sprite, Dustmote Swarm | Burrow Rat-King | Thornmaw Matriarch |
| **Saltglass Shore** (10-20) | Glasscrab, Brine Wisp, Tidecaller Gull, Kelp Strangler | Barnacle Golem | The Drowned Bellringer |
| **Ashen Quarry** (20-30) | Cinderling, Rockjaw Mole, Slagback Lizard, Ash Wraith | Foreman Golem | Magmaw, the Hollow Furnace |
| **Gloamwood** (30-40) | Gloam Moth, Hollow Stag, Wisp Lantern, Mirewood Spider | The Sleepless Knight | The Night Gardener |
| **Shattered Spire** (40-50) | Voidglass Sentinel, Shardwing, Echo of Regret, Prism Hound | The Unmade Archivist | The Fractured Sovereign |

Built (creatures live in `src/adventure/data.ts`): each zone is 5 fights plus a boss. A zone opens when any job reaches the zone's starting level; enemies match the party's average level, clamped to the band.

Zone mechanics:
- **Saltglass Shore:** Brine Wisps heal the most wounded monster every other turn (kill them first). The Bellringer's knell hits everyone and poisons.
- **Ashen Quarry:** Burns (damage over time, like poison) from Cinderlings, Slagback Lizards and Magmaw's Furnace Breath. Ash Wraiths drain HP.
- **Gloamwood:** Fast poisoners; Mirewood Spiders poison and drain at once; Wisp Lanterns heal. The Night Gardener's Night Bloom poisons the party.
- **Shattered Spire:** Hard hitters. Voidglass Sentinels telegraph a single-target Prism Beam at over double power (Taunt or Guard it).

Difficulty: past Lv 4 enemies gain +2% HP and +3% attack per level on top of the base curve, tuned by simulation so a party wearing about half a full gear set clears every zone on auto ~90% of the time, while an ungeared party struggles from Gloamwood on. Gear is what carries you late.

Art: all 33 creatures and the 12 traveller portraits have their own sprites. A creature without its own file falls back to a recolored sprite (`art` + `tint` in its entry), so new creatures can ship before their art. Prompts are in `docs/ART_PROMPTS.md`; drop files in and rerun `scripts/ingest_art.py <folder>`.

---

## 11. Gathering (Phase 2)

- Spend 1 Gathering Token at a zone's gathering spot (unlocked at the zone's level band by any job).
- Minigame: 3 swings. A ring closes on a crystal; tap at the right moment. **Perfect** ×2 yield + rare chance, **Good** ×1, **Miss** ×0.5. About 10 seconds.
- Fortune adds to rare chance (capped at +15%).

---

## 12. Materials

Per zone: 2 common gathered, 1 uncommon gathered, 2 creature drops, 1 rare.

| Zone | Gathered | Uncommon | Creature drops | Rare |
|---|---|---|---|---|
| Briarhollow | Dewcap Herb, Briar Twig | Honeyamber | Bramble Bristle, Thornmaw Hide | Heartseed |
| Saltglass | Sea Salt, Driftwood | Saltglass Pearl | Glasscrab Shell, Brine Essence | Bellmetal Shard |
| Ashen Quarry | Glimmer Ore, Quarrystone | Emberstone | Cinder Ash, Slag Scale | Furnace Core |
| Gloamwood | Gloamcap Mushroom, Ironwood Log | Moonsilk | Moth Dust, Antler of Hollow | Lantern Heart |
| Shattered Spire | Skyglass Shard, Prism Sand | Starcrystal | Voidglass, Echo Fragment | Sovereign's Tear |

Uses: crafting, Traveller requests, market, Relic forging.

---

## 13. Crafting (Phase 3)

- Done at the Workbench. Recipe level is gated by your **highest Craft-group job level** (crafting gives the Craft group its purpose). Crafting never grants job EXP (pillar 1).
- Recipes:
  - **Gear:** choose job, tier and slot. Guaranteed Uncommon+, traits rolled. Cost: tier materials + Crowns.
  - **Upgrade:** raise one item's rarity by one step (rerolls traits, keeps one you lock). Cost scales steeply.
  - **Consumables:** Elixirs, Crate Charms, Lucky Draughts.
  - **Ward:** expensive, 1 per week.
  - **Relic forging:** combine a rare material set into a Relic.
- **Quality roll:** Precision on the crafting job's gear adds a chance for +1 rarity.

---

## 14. Economy (Phase 3)

### 14.1 Currencies (final list; no more will be added)

| Currency | Earned by | Spent on | Cap |
|---|---|---|---|
| EXP | Real duties only | Levels | n/a |
| Crowns | Crates, selling, Travellers, adventures | Bazaar, crafting fees, buying materials | none |
| Adventure Tokens | 3 daily + duties | Adventure runs | 10 held |
| Gathering Tokens | Duties | Gathering | 15 held |
| Favors (Hearth/Upkeep/Craft) | Duties of that group | Traveller requests | 30 each |
| Wards | Every 7 duties, rare drops, crafting | Saving Chains | 3 (4 with Relic) |
| Materials | Gathering, adventures, crates | Crafting, Travellers, selling | none |

### 14.2 Crystal Exchange (simulated adaptive market)

Solo game, so the market is simulated, not player-to-player. Each material has a base price.

```
price = base * demand * supply * drift
supply: −1.5% per unit you sell (floor 0.40), recovers 10% of the gap per day
demand: events and Traveller wants, ×1.2 to ×1.5 for 2-4 days (1-2 events per week)
drift:  mean-reverting random walk, ±5% per day, bounded 0.7..1.4
buy price = sell price * 1.25, limited daily stock
```

- 7-day sparkline per material.
- **Barter** tab: Travellers and merchants offer fixed-rate swaps.
- **Bazaar** (fixed-price shop): current-tier Common/Uncommon gear, consumables, and the player's own Boons priced by rarity.

### 14.3 Travellers

- A Traveller arrives every 3-6 days. Max 2 in town. Each stays 2-5 days (shown on their card).
- Each brings 1-3 requests mixing Favors, materials and specific adventure drops: e.g. "6 Hearth Favors and 2 Glasscrab Shells."
- Rewards: unique Relic, unique named gear, title, Legendary crate, or a recipe.
- While in town, they raise market demand for what they want.
- If they leave unfulfilled, nothing is lost. Some return later with the same request.

Initial roster (original characters): Odile the Cartographer, Brother Fennick, Mags Tallow the candlemaker, The Quiet Knight, Pim and Pell (twin peddlers), Sister Auren the crystal pilgrim, Haskel Brine the fisherman, Old Wynn the storyteller, Corvin the collector, Lady Isolde Vane, Tamsin Reed the bard, Gorm the wandering smith.

---

## 15. Data model (sketch)

```ts
Job        { id, name, group: 'hearth'|'upkeep'|'craft', icon, theme, exp, abilityNames[4], createdAt }
Duty       { id, jobId, name, cadence: {type, weekdays?, perWeek?, everyNDays?}, effort, chain, bestChain, active, honeyDo?: {openedAt} }
Completion { id, dutyId, jobId, at, dayKey, exp, rolls: RollResult[], seed }
Hero       { name, title, portraitBlobId?, crowns, wards, wardProgress, tokens: {adv, advFree, gather}, favors: {hearth, upkeep, craft} }
Item       { id, jobId, slot, tier, rarity, itemLevel, stats, traits[], setId, name, equipped }
Relic      { id, key, slotIndex? }
Boon       { id, name, rarity, cooldownDays, lastDroppedAt? }
InvStack   { key, kind: 'material'|'consumable'|'boon'|'cosmetic', qty }
Market     { materialKey, supply, demand, drift, history[7] }
Traveller  { key, arrivedAt, leavesAt, requests[], fulfilled }
Settings   { dayResetHour, autoWard, sound, haptics }
```

Static data (`src/data/`): `themes.ts`, `traits.ts`, `bestiary.ts`, `zones.ts`, `materials.ts`, `recipes.ts`, `travellers.ts`, `relics.ts`, `icons.ts`.

---

## 16. Feel: sound, haptics and motion

Every game event goes through one **FX bus**: `fx.emit('levelUp', {job})`. The bus plays the matching sound, haptic and visual together, so reward moments stay consistent and can be tuned in one table. Settings: sound volume, music on/off, haptics on/off, and reduced motion (also honors the phone's system setting).

### 16.1 Libraries (all free, open source)

| Need | Library | License | Role |
|---|---|---|---|
| Audio playback | Howler.js | MIT | Mixing, sprites, Android audio unlock, music loops |
| Generated SFX | ZzFX | MIT | Tiny code-generated chimes, ticks and blips, no files |
| Recorded SFX | Kenney audio packs (UI, RPG, Impact, Interface) | CC0 | Coins, chest creaks, hits, page turns |
| Music | CC0 ambient tracks from OpenGameArt | CC0 | Home and adventure ambience; credits screen anyway |
| UI motion | Motion (formerly Framer Motion) | MIT | Screen transitions, springs, count-ups, card flips |
| Particles | Custom canvas layer, plus canvas-confetti for bursts | own / ISC | Crystal shards, sparkles, light motes |
| Combat effects (Phase 2) | PixiJS + pixi-filters | MIT | Glow, bloom, hit flashes, screen shake |
| Haptics | Vibration API | built in | Patterned pulses on Android Chrome |

Audio only starts after the first tap (browser rule), so the app opens on a "tap to begin" title screen.

### 16.2 Event feedback table

| Event | Sound | Haptic | Visual |
|---|---|---|---|
| Tap / navigate | soft crystal tick | none | tile press-in, glass shine sweep |
| Screen change | airy whoosh | none | crystal-light wipe, content rises in |
| Duty complete | bright chime | short pulse | check bursts into shards that fly to the EXP bar |
| EXP gain | rising ticks while counting | light ticks | number counts up, bar fills with a leading glow |
| Chain +1 | link clink, pitch rises with chain length | pulse | chain counter pops, gold ring flash |
| Chain milestone (7/30/100/365) | fanfare | double pulse | banner unfurls, title card |
| Level up | choir swell + bell | long pulse | screen flash, light pillar through job icon, LEVEL UP banner |
| Crate earned | heavy thunk | pulse | crate drops in, bounces, glows by tier |
| Crate opening | building rumble | rising buzz | crate shakes harder by rarity, then bursts open |
| Item reveal | chime pitched by rarity | rarity-scaled pulse | card flips; beam of rarity color; Legendary adds screen shake + gold rain |
| Ward used | glass ring | double pulse | crystal shatters and reforms around the chain |
| Overdue Honey-Do | low ember hum (once/day) | none | card pulses ember-orange |
| Adventure hit / crit / heal | impact / crunch / sparkle | pulse on crit | hit flash, floating numbers, shake on crit |
| Boss defeated | victory sting | long pulse | slow-mo freeze, flash, loot fountain |

### 16.3 Performance rules

Animate only transform and opacity. Particle budget about 150 on screen. Pause ambient effects when the app is in the background. Reduced motion swaps bursts and shakes for simple fades.

---

## 17. Screens

| # | Screen | Phase | Mockup |
|---|---|---|---|
| 1 | Home (crystal, daily count, tile grid) | 1 | ✔ |
| 2 | Hero sheet (relics, wards, job grid) | 1 | ✔ |
| 3 | Duty Board (dailies, Honey-Do) | 1 | ✔ (needs restyle) |
| 4 | Duty Complete (EXP breakdown, level up) | 1 | ✔ (needs restyle) |
| 5 | Crate Opened | 1 | ✔ (needs restyle) |
| 6 | New Duty | 1 | ✔ |
| 7 | Gear | 1 | ✔ |
| 8 | Adventure combat | 2 | ✔ |
| 9 | Crystal Exchange | 3 | ✔ |
| | Onboarding (title screen, hero name, portrait), New Job, Inventory, Journal, Settings/Backup | 1 | to do |
| | Zone select, Gathering minigame | 2 | to do |
| | Workbench, Bazaar, Traveller board | 3 | to do |

---

## 17a. Profiles (several heroes on one phone)

- A "Who's playing?" picker lists every hero on the phone (max 8), with portrait, name, level and a lock if PIN-protected.
- Optional 4 to 6 digit PIN per hero, hashed with PBKDF2. It is a gate, not encryption: saves stay readable on the device.
- A PIN-protected hero locks again after 5 minutes in the background.
- Each hero has its own save, settings, reminders and backups. Reminders from every hero are scheduled; with more than one hero, each notification is titled with the hero's name.
- Existing single-hero saves migrate automatically into the first profile.

## 17b. Adventures: first playable slice (built)

- Classic side-view battles: enemies on the left, party of up to 4 jobs on the right, blue command windows.
- Art: heroes composited from Liberated Pixel Cup layers (one outfit per gear theme; other themes use their group's outfit). Monsters, battle backgrounds and effects from Monster RPG 2 (CC0). Pipeline: `scripts/build_art.py`; credits in `public/art/CREDITS.md`, linked from Settings.
- Turn order by speed each round. Tap each hero's turn, or Auto, at ×1/×3. Enemies telegraph specials a turn ahead.
- Abilities per group (basic / signature / utility / limit), named per theme (Father: Dad Swing, Dad Voice, Protective Stance, Last Stand).
- Briarhollow Thicket: 5 fights and a boss, enemies scale to the party's average level within Lv 1-10. Tuned by simulation: on full auto a balanced party clears ~83% at Lv 2, ~95% at Lv 5; most losses at the boss.
- Between fights: +25% HP, +30% MP, fallen allies get up. Loss or retreat keeps half of Crowns and materials. Clear grants a crate (Rare the first time).
- Tokens: 3 free a day (do not carry over) plus earned Adventure Tokens.
- Not yet: gear-based visuals, zones 2-5, gathering, crafting with materials.

## 17b2. Gathering and crafting (built)

Gathering (Adventure screen, Gather tab):
- 1 Gathering Token = 3 swings at a zone's node. Tap when the shrinking ring meets the gold ring.
- Perfect (within ~10% of the ring size): 2 commons, 30% uncommon, 4% rare. Good (~25%): 1 common, 12% uncommon, 1% rare. Miss: 50% one common. Gear Fortune adds to the uncommon/rare odds.
- Zones open for gathering when the best job reaches the zone's starting level. Materials bank per swing; a session resumes after a restart.

Crafting (Workbench):
- Hearth bench: armor (head, body, hands, legs, feet, off-hand). Craft bench: weapons and jewelry (main, ears, neck, wrist, rings) and upgrades. Upkeep bench: brewing.
- Max tier = tier of the group's best job level. Gear can be made for any job; it equips at the tier's level.
- Materials by tier: tiers 1-2 Briarhollow, 3-4 Saltglass, 5-6 Ashen, 7-8 Gloamwood, 9-10 Spire. Recipes mix gathered materials and creature drops.
- Crafted gear rolls Uncommon 60 / Rare 30 / Epic 9 / Legendary 1 (Fortune can bump it).
- Upgrade: +1 rarity, traits rerolled except one kept. Brewing: Crate Charm (Upkeep Lv 1), Lucky Draught (Lv 5), Elixir of Momentum (Lv 10). No crafted Wards.

## 17c0. Bazaar (built)

- Today's Stall: 6 one-off items rolled at the day's start (2 gear pieces for your jobs, Uncommon 55 / Rare 33 / Epic 11 / Legendary 1; 2 consumables at 25% off; a material bundle at 20% off; a title at 20% off).
- Catalog: Common/Uncommon gear at a job's current tier for any unlocked slot; consumables (Crate Charm 120, Lucky Draught 300, Elixir 900); common materials of unlocked bands (5 at a time, 3x sell price); titles (400-1,200).
- Gear prices by rarity: 80 / 200 / 600 / 1,600 / 4,500, +35% per tier above 1.
- Sell: materials at fixed prices (4 / 12 / 40 Crowns x band by rarity). A stand-in for the adaptive Crystal Exchange.
- Purchases of 500+ Crowns ask to confirm. Never sells Boons, tokens, Wards or EXP.

## 17c1. Travellers (built)

- A visitor arrives every 3-6 days (first one immediately), max 2 in town, each staying 2-5 days. Deterministic per hero and day.
- Request: Favors from 1-2 of your job groups (4-10 each) plus 1-2 materials from your highest unlocked zone band. Delivered all at once.
- Reward chosen at arrival and shown up front, from the traveller's pool: unique Relic (once each: +1 free adventure a day; +2-3% EXP for every job; +2-3% crate chance on all duties; +10% Crowns), Epic gear (15% Legendary) for a job you choose, a unique title, or a Legendary crate; plus 80 Crowns x band.
- 12 travellers; portraits currently emblems (prompts in docs/ART_PROMPTS.md). Visitors tab in the Bazaar, Home banner on arrival, badge on the Bazaar tile. Leaving unfulfilled costs nothing.

## 17c2. Gear wear and bonus completions (built)

Gear wear:
- Every equipped piece has durability (150). Each duty its job completes costs 1; each adventure run costs 1 per two fights fought, for every job in the party.
- At 0 a piece is **Broken**: no stats, no trait bonuses (duties or battles) until repaired. Below 20% it shows as Worn.
- Repair at the Workbench (any job, no level gate): crowns plus the tier's zone materials, getting pricier with each repair.
- Each repair can crack the piece: 5% on the first, +10% per earlier repair, capped at 60%. A crack still repairs it but cuts max durability by a third; the third crack shatters it (a few materials salvaged). The odds are shown before you commit. A piece typically survives about 6 repairs.
- Rough pace: a job doing 2 duties a day breaks gear in about 2.5 months; heavy adventuring roughly every 2 weeks.

Bonus completions (Upkeep jobs only):
- An Upkeep duty that is resting (off weekday, weekly target already met, every-N already done for its window) can be done anyway, once per duty per day.
- Full rewards: base EXP plus the current Chain bonus, crates, favors, tokens, ward progress.
- It never extends the Chain, never moves due dates or weekly counts, and doesn't count in the Home "due today" total.

**No undo.** Marking a duty done (including bonus completions and yesterday's "I did it") asks Yes/No first and can't be undone afterward. Undo used to take back EXP and Chain but not the crate, Crowns or tokens, so complete-undo-complete rerolled rewards. A skip can still be taken back the same day (it pays nothing).

## 17c3. Onboarding templates and tutorial (built)

Positioning: **BetterMan, the habit RPG for dads and dudes.**

Onboarding: name and optional PIN, then "What's on your plate?" with six life templates (Family Man, New Dad, Homeowner, Iron Body, Own Place, Sharp Mind). Each brings jobs plus 2 to 5 ready-made duties; picking several merges them. A review screen lets you untick any job or duty and add the classic starter jobs. Then Boons. Skipping templates gives the classic six jobs with no duties.

Tutorial:
- **First Steps** card on Home, one step at a time: finish a real duty, open the welcome crate, check a job's gear, go on an adventure, visit the Workbench, meet a traveller. +50 Crowns per step; all six give a Rare crate and the title "Squire of the House".
- **Screen tips:** a one-time explainer card the first time each major screen opens (Duty Board, Honey-Do, Crates, Hero, Job, Boons, Inventory, Adventure, Gathering, Workbench, Bazaar).
- **Glossary** in Settings, plus "Show screen tips again".
- Saves from before this existed skip it all (treated as finished).

## 17c4. Areas, bestiary, skills and balance (built)

**Areas.** Each world has 5 areas of 2 levels each (World 1: 1-2, 3-4, 5-6, 7-8, 9-10; World 2: 11-12 and so on). Explore opens a picker; a run costs 1 token and is 5 random fights plus the area boss (the last area holds the world boss). Areas open in order, or skip ahead when your best job is past the area's level. First clear gives an Uncommon crate (Rare for a world boss), repeats a Common.

**Encounters.** Each area draws from a pool of 4 creatures, with a 20% chance per pick of a creature from the previous area. Fights are built on a budget (swarm 1, skirmisher 2, support 2, tank 3, brute 3; budget 4, +1 late in the run and in the harder areas), up to 4 enemies, at most 1 support, never the same line-up twice in a run. From fight 2 on, 15% of fights hold a glowing elite (1.7x stats, double Crowns, guaranteed material).

**Bestiary.** 85 creatures: per world, 12 regulars, 4 area bosses and 1 world boss. Roles: swarm, skirmisher, support, tank, brute. Moves can stun, weaken, harden, rally or hit several times. New creatures borrow a recolored original sprite until their own art arrives (prompts in ART_PROMPTS.md, "Bestiary pack").

**Skills.** Each job group has 19 skills: a basic attack, a limit break, about 10 actives and 7 passives, unlocking automatically at levels 1, 4, 7 and so on up to 48. The player picks 4 actives for the loadout on the job page; passives are always on. Battle kit: basic + 4 actives + limit.

**Balance target.** About 75% clear rate at the area's top level with average gear, bosses doing most of the killing. Each area has a difficulty multiplier (src/adventure/difficulty.ts) calibrated by simulation over a mix of party shapes. Measured: Tank/Healer/DPS about 90%, Tank/DPS/DPS about 75%, DPS/DPS/Healer about 57%; two levels under is a real fight (35-60%), three over is easy. Rerun with `CAL=1 npx vitest run balance.calibrate` after changing numbers.

## 17c5. Elements, level rules, gear catalog, crates and gathering (built)

**Elements.** Fire, Water, Earth, Storm, Light, Arcane. Each job theme has one (Ember and Tinker fire; Tidewarden and Wellspring water; Guardian, Woodwright and Verdant earth; Pilgrim, Bard and Shepherd storm; Vowkeeper, Purifier and Sage light; Scholar and Steward arcane). Every creature attacks with an element, is weak to one and usually resists one; worlds lean one way (World 1 weak to fire and resists nothing, World 3 weak to water, World 4 mostly fire with ghosts weak to light, World 5 split between earth and light). Weak hits deal 1.75x, resisted 0.5x. Elemental skills carry a rider (fire burns, water weakens, earth may stun, storm exposes, light heals the user, arcane poisons).

**Skills.** Each job learns 23: the role's 19 plus 4 from its theme (an elemental attack at Lv 1, a utility skill at Lv 3, an elemental passive at Lv 8, a signature move at Lv 20). Role skills unlock sooner (Lv 2, 5, 6, 9, 11, then every 3-5 levels to 45), so the loadout is a real choice from Lv 3. The default loadout brings the role's two starters plus the theme's elemental skills.

**Level rules.** A job may enter an area only if it is at most 2 levels under the area's top level. Jobs more than 2 over are synced down: level, skills, passives, and gear above the synced item level all scale to match.

**Elemental gear.** Weapons with an element turn plain attacks into it; other pieces resist their element (6-15% per piece by rarity, capped at 50%). Creatures drop shards of their element. Elements roll on loot (10-40% by rarity), can be chosen when forging (costs shards) or imbued later at the Workbench's Imbue bench.

**Gear catalog.** 297 item types: for each of 11 slots, 9 per role (heavy for Tanks, cloth for Healers, leather and tools for DPS) plus each theme's signature piece, so about 30 per slot. Types open up by tier, lean their stats differently (balanced, main stat, second stat, extra Haste, extra Fortune) and late ones carry a signature bonus. Names read "<theme set> <type>".

**Crates.** Opening takes 3 fast taps per crate level (Common 3, Legendary 15); the bar drains if you pause.

**Gathering.** Pick Mining or Harvesting in a world; each world has two tables. Three rounds; each deals three nodes that look different but hide their quality (poor 35%, fair 40%, rich 20%, bountiful 5%). Pick one, then time the swing. Prospector's Charm marks the worst node each round, Diviner's Charm the best. Armor and weapon recipes use mined ore.

**Hero looks (planned).** Layered sprites: a bare hero per pose plus weapon, headgear and shield layers placed at measured hand and head anchors, with body outfits by type. Pilot prompts in ART_PROMPTS.md round 5C.

## 17c6. Partner mode (built)

A partner gets a PIN-locked view on the player's phone (Settings > Partner, or the heart on the Honey-Do board). PIN only: Android biometrics accept any fingerprint enrolled on the phone, so they can't tell the partner from the player. Leaving the screen locks it.

- The partner sets Honey-Dos: name, which of the hero's jobs, due date, effort, the crate tier (Common to Legendary), and an optional real-world reward that becomes a Boon ("From Sam: pick the movie Friday").
- The hero can't edit or delete partner Honey-Dos, and can't pay one out directly.
- Marking one done (Yes/No, final) locks in the day. It counts as done for the board, Hold the line and the daily clear; EXP, crate and Boon wait.
- The partner sees what is waiting and taps Approve all. EXP is priced as of the day it was marked done (early bonus kept, no overdue loss for slow approval) and counts toward the level gate. Send back reopens one with no rewards.
- Home shows a card for the last approved batch.
- Removing the partner (or Forgot PIN) turns their Honey-Dos into the player's own and reopens anything pending without paying it, so removing the partner is never a way to self-approve.

## 17c7. Duty board order (built)

Each duty can have a When: Morning (until 11), Midday (11 to 5), Evening (5 on, and after midnight until the day resets) or Anytime. Due today splits by it: the current part first, then earlier parts still undone ("running behind"), then Anytime, then later parts. With no When set anywhere, it stays one Due today list.

Arrange (the handle icon on the Duty Board) shows drag handles and a When tag on each row of Due today and Open. Each duty has one manual rank shared by every section, so the order holds as duties move between Due today and Open; rearranging one section keeps its place relative to the rest. Duties never arranged go last, and Open falls back to the soonest due date for them.

## 17c8. Leave (built)

For days the hero can't keep up: a conference, a camping trip. Taken from the strip on the Duty Board (today, tomorrow, or a date range up to 90 days ahead), or for yesterday from the review while it is still open. 3 leave days a month, unused days roll over up to 10. Days today or later can be given back.

On a leave day:
- No duty counts as missed: no Chain breaks, no Ward is spent, no slip for the nudge.
- Leave days are left out of the weekly reckoning entirely: neither misses nor completions count toward the Boon. (Weekly duties are still judged on Sunday against their reduced target.)
- Anything done still pays and grows its Chain.
- Every-N duties due on leave move to the first day back.
- Weekly duties need fewer that week: target × (7 − leave days) / 7, rounded up (3 a week with 3 days off: 2).
- The Daily Orders streak is held: a leave day without Hold the line is bridged without Wards, and holding the line on leave still counts and grows it. If yesterday becomes leave after the streak already ended over it, the streak comes back.
- Honey-Do overdue loss doesn't count leave days.
- Home shows "On leave today".

The cap keeps leave for real absences rather than lazy days; marking further back than yesterday isn't allowed for the same reason.

## 17d. Mentorship and Retirement (planned, not built)

Problem: a busy job reaches Lv 50 in about 5 months while thin jobs barely move, and EXP earned at the cap does nothing.

**Mentorship pool.** EXP from strong jobs goes into a shared pool for the weakest jobs. Only jobs with at least one active duty count (otherwise the pool would sit on jobs that never act). By that count of jobs:
- 1 job: no pool.
- 2-3 jobs: the top 1 feeds the bottom 1.
- 4-5 jobs: the top 2 feed the bottom 2.
- 6+ jobs: the top 3 feed the bottom 3.
Feeders give 20% of the EXP they earn (on top of their own EXP, not taken from it). A retired job gives 100% of what it earns, whether or not it is a top job. Only the bottom jobs receive. The pool pays out only when one of those jobs completes a duty (for example, double EXP until the pool runs dry). Helping a weak area of life still requires showing up for it; the pool never levels a job by itself. Prior art: FFXIV's Armoury bonus, Final Fantasy Tactics' JP spillover.

**Retirement at Lv 50.** Optional, per job:
- The job keeps its duties (real life doesn't stop) and still fights in adventures.
- All EXP it earns afterward feeds the Mentorship pool.
- Unlocks that class's hidden adventures and journey chapter, plus a mark of mastery (title or legendary look).
- Can be undone (for example, if a future release raises the level cap). Unlocks stay earned.

Open: the payout rate (start at double EXP on bottom-job duties while the pool lasts) and how the bottom jobs are shown so the player knows where the bonus is.

## 17c. Bazaar and Travellers (decided)

- Boons stay crate-only (not sold).
- Bazaar has both a fixed catalog and a daily rotating stall of 6 items: gear for your jobs, consumables, adventure supplies, cosmetics (titles, frames, outfit dyes). Never sells tokens, Wards or EXP.
- Reference prices: Common 150, Uncommon 400, Rare 1,000, Epic 2,500, Legendary 6,000 Crowns.
- Travellers ship with crafting and the Bazaar, after adventures and gathering.

## 18. Decisions log

- Hero name and portrait are set during onboarding.
- Sound and haptics both on, each toggleable.
- Honey-Do quests have due dates; rewards favor early completion (no growing bounty).
- No cap on Boons. Boons are crate-only.
- No crafted Wards.
- Adventures: tap turns with Auto at ×1/×3; 20-30 minutes of game a day.
- Skip without penalty: Chain held, 2 skips per duty per 7 days.
- Multiple local profiles with optional PIN (no accounts, no encryption).
- Every-N duties: shown as "Due by <date>". Completed on time or early: next due = old due date + N. Completed late: next due = completion date + N. A missed due date costs the Chain once (Ward rules apply); the duty stays overdue until done. One completion per cycle.
- Home counter counts only what is due today or overdue (dailies scheduled today, every-N and Honey-Dos due today or past). Weekly duties and early completions don't count.
- The app always opens at the hero picker.
- Android over-the-air updates: web code is published to GitHub Pages with bundle.json; the app downloads newer versions into private storage and switches its WebView to them. A version is made permanent only after it boots; a version that fails to boot is dropped and never retried. Before anyone signs in, the app checks for updates and installs them (offline: lets you in). Changes to the Android shell (android/ or capacitor.config.json) raise the minimum native build and require a new APK, which the app links to.
- Reminders: player-editable list (default 7:00, 12:00, 17:00, 22:00), each with on/off; optional quiet mode when nothing is due. Body is a compact due list, soonest first. Delivered by the native Android app (Capacitor + local notifications): the next 7 days of reminders are re-planned after every change, each listing what will still be due at its moment.

### 17c4. Polish pack art (round 3)
- Heroes re-drawn at 336 px with a shared baseline; the Hygienist is now male. Each hero has a victory pose, shown on the battle screen after a win.
- Painted icons in `public/art/v2/icons/` (crate, emblem, gear, weapon, mat), loaded through `src/ui/ArtIcon.tsx`. Missing files fall back to the old line icons or color swatches.
- Job badges show the theme's emblem; the job form's icon picker is replaced by emblems on the theme list. Main-hand gear shows the theme's weapon; other slots show the slot's picture.
- Brand: app icon (Android mipmaps, adaptive foreground on #00029A, PWA icons), splash from the title art, logo on the title, onboarding and profile screens.
- Onboarding warns when the chosen jobs leave the party without a Tank, Healer or DPS, with a one-tap fix.
