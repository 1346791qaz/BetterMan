# ChatGPT image prompts for BetterMan art

Goal: one consistent art set for side-view battles (heroes, monsters, backgrounds). ChatGPT produces single poses; the game handles pixel-grid cleanup, sizing, palette matching and animation (`scripts/build_art.py` will be extended to ingest these).

## Workflow

1. New ChatGPT chat. Send **Prompt 1**. Regenerate until the look is right. This image is the style reference.
2. For every later image: attach the approved Prompt 1 image and send the next prompt. One image per message.
3. Save each image under the listed file name and upload it.

Fixes if it drifts: "Make the background fully transparent." / "Mirror it horizontally." / "Make it crisper 16-bit pixel art with fewer colors."

## Prompt 1: style test

```
Create a style reference lineup for a retro 16-bit console RPG with side-view battles. Show 3 heroes standing in a row on the right, facing left, and 2 monsters on the left, facing right, on a plain light gray background.

Heroes: a knight in steel plate with a nasal helmet, kite shield and sword; a healer in white and sky-blue robes holding a crystal staff; a fighter in brown overalls and a red bandana holding a large hammer.
Monsters: a giant warty toad with moss growing on its back; a hulking white-furred beast with claws.

STYLE: crisp pixel art like a mid-1990s 16-bit console RPG battle screen. Limited palette, about 24 colors per character. Clean dark 1-pixel outline. Cel shading lit from the upper left. Chunky readable silhouettes, heroes about 4 heads tall. No blur, no smooth gradients, no text, no watermark, no border.
```

## Style block (end every later sprite prompt with this)

```
STYLE: match the attached reference image exactly. Crisp 16-bit console RPG battle sprite pixel art, limited palette of about 24 colors, clean dark 1-pixel outline, cel shading lit from the upper left, about 4 heads tall for people. No blur, no smooth gradients, no shadow on the ground, no text, no watermark, no border. Fully transparent background. Single character centered with empty margin around it, entire body visible including feet. Square image.
```

## Heroes (facing LEFT): description + one pose line + style block

Pose lines:

- `POSE: idle battle stance, facing left, weapon held ready, weight on back foot.` → `_idle`
- `POSE: attacking, lunging to the left mid-swing, dynamic action.` → `_attack`
- Healers instead: `POSE: casting, facing left, staff raised high, a small soft glow at the staff tip.` → `_cast`
- `POSE: knocked out, kneeling on one knee with head bowed, weapon resting on the ground, facing left.` → `_down`

| File prefix | Description |
|---|---|
| `hero_husband` | HERO: a devoted young husband turned swordsman. Crisp white long-sleeve shirt with rolled cuffs, charcoal trousers, dark leather belt, polished black boots, a small red rose pin on the chest. Short dark brown hair. Wields a slim steel arming sword. |
| `hero_father` | HERO: a protective father as a guardian knight. Steel plate armor, rounded nasal helmet, kite shield painted with a small golden house crest, sturdy steel sword. Short brown beard, warm determined face. |
| `hero_janitor` | HERO: a cheerful janitor turned cleric. Blue work apron over a gray short-sleeve tunic, blue bandana, charcoal work pants, brown shoes. Holds a tall broom-staff with a glowing pale blue crystal bound to its top. |
| `hero_hygienist` | HERO: a calm healer of clean water. Flowing white robe with sky-blue trim and a blue sash, sandals, swept blonde hair. Holds a slender staff topped with a floating blue water crystal trailing droplets. |
| `hero_carpenter` | HERO: a sturdy carpenter warrior. Brown canvas overalls over a white sleeveless shirt, red bandana, curly chestnut hair, leather tool belt with chisels and a folding ruler, work boots. Wields a large iron framing hammer. |
| `hero_gardener` | HERO: a nimble gardener ranger. Forest-green vest over a cream shirt with rolled sleeves, tan breeches, brown boots, a green feathered cap with a leaf tucked in it. Wields a curved steel pruning sickle. |
| `hero_hearth` | HERO: a stalwart defender in leather and chainmail with a round wooden shield and a short sword. |
| `hero_upkeep` | HERO: a gentle robed cleric in moss-green robes with a wooden staff topped by a small glowing leaf. |
| `hero_craft` | HERO: a rugged adventurer in a patched travel coat with a hand axe. |

## Monsters (facing RIGHT): `MONSTER, facing right:` + line + style block

| File | Description |
|---|---|
| `monster_mossback_toad.png` | a giant warty toad, orange-brown skin, pale green belly, thick moss and tiny ferns growing on its back. |
| `monster_bramble_cub.png` | a young brown bear cub with thorny bramble vines tangled through its fur, small and scrappy. |
| `monster_briar_coyote.png` | a lean tan coyote with thorny burrs in its coat, snarling, tail raised. |
| `monster_thistle_wasp.png` | a giant wasp, black body with purple thistle-flower stripes, translucent wings, long stinger. |
| `monster_puffcap.png` | a plump mushroom creature with a spotted red-orange cap, stubby legs and little puffs of spores. |
| `monster_thistle_sprite.png` | a small mischievous plant spirit, a leafy green bulb with a grumpy orange face and thorny vine arms. |
| `monster_lantern_eater.png` | a round green carnivorous plant beast with a huge toothy maw and one glowing yellow lantern-like eye. |
| `monster_burrow_brute.png` | an elite hulking white-furred badger-like beast standing hunched, heavy claws, bigger than the others. |
| `monster_thornmaw_treant.png` | the boss, a towering furious tree creature with a gaping mouth in its trunk, thorny branch arms raised, glowing amber eyes. Make it fill most of the image. |

### Later zones (24 more)

Same format: `MONSTER, facing right:` + line + style block. Until a file arrives, the game borrows a recolored Briarhollow sprite, so these can come in any order. Elites (golem, knight, archivist) should read as bigger than the others; bosses should fill most of the image.

| File | Description |
|---|---|
| `monster_glasscrab.png` | a sturdy crab with a shell of rough translucent sea-glass in teal and pale green, one oversized claw raised. |
| `monster_brine_wisp.png` | a small floating spirit of seawater, a glowing aqua droplet body with a foamy crest and tiny calm eyes, little drops orbiting it. |
| `monster_tidecaller_gull.png` | a large fierce white-and-gray seagull with a storm-blue crest, wings spread mid-swoop, beak open. |
| `monster_kelp_strangler.png` | a tangled mass of dark green kelp shaped like a lurching figure, long whip-like kelp arms, two glowing yellow eyes in the weeds. |
| `monster_barnacle_golem.png` | an elite hulking golem of wet gray stone crusted with barnacles, shells and starfish, seaweed hanging from its arms. |
| `monster_drowned_bellringer.png` | the boss, a towering drowned giant in a tattered sea-green robe, carrying a huge rusted bronze bell on a chain, water pouring from its hood, glowing pale eyes. |
| `monster_cinderling.png` | a small imp made of glowing coal and ember, cracked black body with orange light inside, flame tuft on its head. |
| `monster_rockjaw_mole.png` | a stocky mole with a jaw of gray stone and big digging claws, dusty brown fur, squinting eyes. |
| `monster_slagback_lizard.png` | a low heavy lizard with a back of cooled black slag plates cracked with glowing orange lava, long tail. |
| `monster_ash_wraith.png` | a ghostly figure of swirling gray ash and smoke with hollow glowing ember eyes and wispy clawed hands. |
| `monster_foreman_golem.png` | an elite massive iron-and-stone quarry golem with a riveted chest plate, a sledgehammer fist, soot and embers on its shoulders. |
| `monster_magmaw.png` | the boss, Magmaw the Hollow Furnace, a huge round furnace beast of black iron with a gaping molten maw, lava dripping from its teeth, chimney horns venting fire. |
| `monster_gloam_moth.png` | a large moth with dusky violet wings marked with glowing pale-green eye spots, fuzzy body, trailing glittering dust. |
| `monster_hollow_stag.png` | a gaunt shadowy stag with dark gray hide, hollow glowing blue eyes, and huge branching antlers hung with moss. |
| `monster_mirewood_spider.png` | a big dark spider with a mossy bark-like body, long thin legs, and a cluster of glowing purple eyes. |
| `monster_wisp_lantern.png` | a floating old iron lantern with a gentle blue spirit flame inside forming a small face, short chain dangling. |
| `monster_sleepless_knight.png` | an elite tall knight in black, battered, moss-streaked plate armor, a tattered cloak, a blackened greatsword, faint blue light in the visor. |
| `monster_night_gardener.png` | the boss, a towering gaunt figure made of dark twisted vines and thorns wearing a wide-brimmed hat, holding giant garden shears, pale moonflowers blooming on it. |
| `monster_voidglass_sentinel.png` | a crystal guardian of dark violet glass with a bright core of light in its chest, angular shard shoulders, standing like a statue. |
| `monster_shardwing.png` | a sleek bird made of sharp pale-blue crystal shards, prismatic wings spread, glinting edges. |
| `monster_echo_of_regret.png` | a sorrowful translucent gray-violet phantom with a blank face, wrapped in fading ribbons, hands reaching forward. |
| `monster_prism_hound.png` | a lean hound made of faceted crystal that refracts rainbow light, glowing white eyes, bared crystal fangs. |
| `monster_unmade_archivist.png` | an elite tall robed figure with an empty hood, floating open blank books orbiting it, ink dripping from its sleeves. |
| `monster_fractured_sovereign.png` | the final boss, a regal colossus of cracked violet and white crystal wearing a broken crown, holding a crystal scepter, light spilling from its fractures, robes of starry void. |

## Backgrounds (no style block)

`bg_briarhollow.png`:

```
Square battle background for a retro 16-bit console RPG with side-view battles. A clearing in a bramble forest by day. Top 30 percent: blue sky with soft pixel clouds. Middle: a distant tree line and rolling hills. Bottom 60 percent: a mostly flat, open grassy clearing so characters can stand on it, with brambles, ferns and wildflowers only along the edges. Same pixel art style as the attached reference: crisp pixels, limited palette, no blur. No characters, no text, no border.
```

The other four zone backgrounds are already in the game. If you want to redo one, use the same template with: a glittering beach with dunes, tidepools and crystal formations (Saltglass Shore); a volcanic quarry with lava cracks and slag heaps (Ashen Quarry); a dark night forest with glowing fungi and old lanterns (Gloamwood); floating crystal shards over a starry void around a broken crystal tower (Shattered Spire).

## Traveller portraits (12)

Attach the approved style reference. One image per message, then this block:

```
STYLE: match the attached reference image exactly. Crisp 16-bit console RPG pixel art, limited palette of about 24 colors, clean dark 1-pixel outline, cel shading lit from the upper left. Head-and-shoulders portrait, facing slightly to the right, centered, friendly readable face. Fully transparent background, no frame, no text. Square image.
```

| File | Portrait |
|---|---|
| `traveller_odile.png` | PORTRAIT: Odile the Cartographer, a sharp-eyed woman in her forties with a feathered travel hat, ink-stained fingers, a rolled map tucked under her arm, warm amber coat. |
| `traveller_fennick.png` | PORTRAIT: Brother Fennick, a gentle bald monk with a short gray beard, lavender robes and wooden prayer beads, serene smile. |
| `traveller_mags.png` | PORTRAIT: Mags Tallow the candlemaker, a round-cheeked older woman with a soot-smudged apron and a lit candle in hand, orange glow on her face. |
| `traveller_knight.png` | PORTRAIT: the Quiet Knight, a figure in a closed pale-steel helm with a narrow visor slit and a weathered blue cloak, mysterious. |
| `traveller_pimpell.png` | PORTRAIT: Pim and Pell, cheeky twin peddlers side by side, green caps, freckles, one grinning and one winking, a big pack behind them. |
| `traveller_auren.png` | PORTRAIT: Sister Auren the crystal pilgrim, a calm young woman in white and pale-blue robes, a small glowing crystal pendant, silver hair. |
| `traveller_haskel.png` | PORTRAIT: Haskel Brine the fisherman, weathered old sailor with a thick white beard, knit cap, rope over the shoulder, sea-blue coat. |
| `traveller_wynn.png` | PORTRAIT: Old Wynn the storyteller, a twinkle-eyed elderly man with a long cream beard, a battered book, patched brown cloak. |
| `traveller_corvin.png` | PORTRAIT: Corvin the collector, a thin elegant man with a monocle, slicked black hair, violet waistcoat, holding a small gem. |
| `traveller_isolde.png` | PORTRAIT: Lady Isolde Vane, a poised noblewoman with pale pink gown, pearl circlet and a cool appraising look. |
| `traveller_tamsin.png` | PORTRAIT: Tamsin Reed the bard, a cheerful young woman with a rose-colored feathered cap, a lute neck over her shoulder. |
| `traveller_gorm.png` | PORTRAIT: Gorm the wandering smith, a broad bearded dwarf-like man with a leather apron, soot, and a heavy hammer on his shoulder. |

---

# Polish pack (round 3)

Same workflow as before: a new ChatGPT chat, attach one of your existing hero or monster images as the style reference, then send each batch prompt. Ask for **individual PNGs with transparent backgrounds, zipped, using exactly these file names** (the line at the end of each batch does this). Do the batches in order; each one is usable on its own.

## Icon style block (end batches B, C and D with this)

```
STYLE: match the attached reference image. Crisp 16-bit console RPG pixel art ICON, limited palette of about 16 colors, clean dark 1-pixel outline, cel shading lit from the upper left. The object is centered, seen at a slight three-quarter angle, filling about 80 percent of the square. Fully transparent background, no frame, no border, no text, no shadow. Each icon a separate square image.

Export every icon as its own PNG with a transparent background, using exactly the file names listed, and give me all of them in one zip file. Do not combine them into one sheet.
```

## Batch A: identity (4 images, no style block)

`app_icon.png`:
```
App icon for a retro 16-bit fantasy RPG habit tracker called BetterMan, "the habit RPG for dads and dudes". A glowing pale-blue crystal floating above a sturdy steel shield with a small golden hammer and sword crossed behind it. Deep royal-blue background with a soft radial glow. Crisp pixel art like the attached reference, bold readable silhouette that still reads at 48 pixels. Square, edge to edge, no text, no rounded corners, no border.
```

`logo.png`:
```
Logo wordmark "BETTERMAN" for a retro 16-bit fantasy RPG, in the style of classic 1990s console RPG title logos: chunky beveled gold metal letters with a dark outline, a small pale-blue crystal set between "BETTER" and "MAN", a short sword underlining the word. Pixel art like the attached reference. Fully transparent background, wide horizontal image, no other text.
```

`title_art.png`:
```
Tall portrait title-screen illustration for a retro 16-bit fantasy RPG. Seen from behind, a regular modern dad in a hoodie and jeans stands on a hill at dusk, a small toolbox in one hand, looking toward a cozy house with warm lit windows. Above the house a huge glowing pale-blue crystal floats in a starry royal-blue sky. Crisp pixel art like the attached reference, limited palette, no blur. Leave the top 25 percent mostly sky so a logo can sit there. No text, no border. Portrait 2:3.
```

`crate_open_burst.png`:
```
A burst of golden light and sparkles radiating outward from the center, used behind treasure opening in a retro 16-bit RPG. Crisp pixel art, transparent background, square, no objects, no text.
```

## Batch B: crates (10 icons, then the icon style block)

One message: "Make these 10 icons:" then the list, then the icon style block.

| File | Icon |
|---|---|
| `crate_common_closed.png` | a plain wooden treasure crate with iron bands, closed |
| `crate_common_open.png` | the same plain wooden crate, lid open, a soft white glow inside |
| `crate_uncommon_closed.png` | a sturdy green-painted chest with brass corners, closed |
| `crate_uncommon_open.png` | the same green chest open, green glow inside |
| `crate_rare_closed.png` | a blue lacquered chest with silver trim and a crystal clasp, closed |
| `crate_rare_open.png` | the same blue chest open, blue glow inside |
| `crate_epic_closed.png` | a purple ornate chest with gold filigree and a glowing gem lock, closed |
| `crate_epic_open.png` | the same purple chest open, violet light pouring out |
| `crate_legendary_closed.png` | a gleaming golden chest with engraved crystal inlays, faint radiance, closed |
| `crate_legendary_open.png` | the same golden chest open, brilliant gold light and sparkles pouring out |

## Batch C: gear icons (25 icons, then the icon style block)

Send in two messages (10 armor, 15 weapons). The game tints the frame by rarity, so draw each item in plain good-quality steel, leather and cloth.

Armor and accessories:

| File | Icon |
|---|---|
| `gear_head.png` | a steel helmet with a short nasal guard |
| `gear_body.png` | a steel breastplate over a blue tunic |
| `gear_hands.png` | a pair of leather-and-steel gauntlets |
| `gear_legs.png` | steel-plated leg greaves |
| `gear_feet.png` | a pair of sturdy leather boots with steel toe caps |
| `gear_off.png` | a round kite shield with a pale-blue crystal emblem |
| `gear_ears.png` | a pair of small silver earrings with blue gems |
| `gear_neck.png` | a silver pendant necklace with a pale-blue crystal |
| `gear_wrist.png` | a leather bracer with a silver plate |
| `gear_ring.png` | a gold ring with a blue gem |

Main-hand weapons (one per gear theme):

| File | Icon |
|---|---|
| `weapon_vowkeeper.png` | a slim elegant sword with a rose-shaped guard |
| `weapon_guardian.png` | a heavy flanged mace with a small house crest on the head |
| `weapon_shepherd.png` | a wooden shepherd's crook with a little brass bell |
| `weapon_scholar.png` | a staff topped with a large feather quill |
| `weapon_purifier.png` | a long broom with a glowing blue crystal bound to the handle |
| `weapon_wellspring.png` | a slender rod topped with a floating water-blue crystal |
| `weapon_woodwright.png` | a big iron framing hammer with a wooden handle |
| `weapon_verdant.png` | a curved steel pruning sickle with a green-wrapped grip |
| `weapon_tinker.png` | an oversized steel wrench with brass fittings |
| `weapon_ember.png` | a broad chef's knife with a faint orange heat glow on the edge |
| `weapon_tidewarden.png` | a three-pronged sea trident with a coral-wrapped shaft |
| `weapon_steward.png` | a large gilded fountain pen used like a sword |
| `weapon_bard.png` | a lute with a carved neck and a small gold star |
| `weapon_pilgrim.png` | a knotted wooden walking staff with a leather strap |
| `weapon_sage.png` | a tall prayer staff with a ring of hanging beads at the top |

## Batch D: job emblems (15 icons, then the icon style block)

Small heraldic badges shown on every job. Each one: a rounded shield-shaped badge with a dark outline, colored background, and a simple white-and-gold symbol in the middle.

| File | Badge |
|---|---|
| `emblem_vowkeeper.png` | rose-red badge, two interlocked gold rings |
| `emblem_guardian.png` | royal-blue badge, a shield sheltering a small figure |
| `emblem_shepherd.png` | warm brown badge, a paw print |
| `emblem_scholar.png` | indigo badge, an open book |
| `emblem_purifier.png` | teal badge, a broom with sparkles |
| `emblem_wellspring.png` | sky-blue badge, a water droplet |
| `emblem_woodwright.png` | oak-brown badge, a hammer and a saw crossed |
| `emblem_verdant.png` | leaf-green badge, a sprouting seedling |
| `emblem_tinker.png` | steel-gray badge, a gear and a wrench |
| `emblem_ember.png` | orange badge, a frying pan with a flame |
| `emblem_tidewarden.png` | sea-blue badge, a wave |
| `emblem_steward.png` | gold badge, a coin stack and a key |
| `emblem_bard.png` | violet badge, a music note |
| `emblem_pilgrim.png` | forest-green badge, a boot print and a compass star |
| `emblem_sage.png` | lavender badge, a crescent moon over a candle |

## Batch E: materials (30 icons, then the icon style block, optional)

Small, simple, readable at 32 pixels. Two messages of 15.

| File | Icon | File | Icon |
|---|---|---|---|
| `mat_dewcap.png` | a green herb sprig with dew drops | `mat_briar.png` | a thorny brown twig |
| `mat_honeyamber.png` | a golden amber chunk | `mat_bristle.png` | a tuft of coarse brown fur |
| `mat_thornhide.png` | a scrap of leathery hide with thorns | `mat_heartseed.png` | a glowing red heart-shaped seed |
| `mat_seasalt.png` | a pile of white salt crystals | `mat_driftwood.png` | a bleached driftwood piece |
| `mat_pearl.png` | a shimmering pearl | `mat_crabshell.png` | a teal glassy crab shell fragment |
| `mat_brine.png` | a small vial of blue sea water | `mat_bellmetal.png` | a cracked bronze bell shard |
| `mat_glimmer.png` | a rough ore chunk with gold flecks | `mat_quarrystone.png` | a gray cut stone block |
| `mat_emberstone.png` | an orange glowing stone | `mat_cinder.png` | a pile of black ash with embers |
| `mat_slagscale.png` | a black scale with lava cracks | `mat_furnacecore.png` | a glowing molten orb in an iron cage |
| `mat_gloamcap.png` | a purple glowing mushroom | `mat_ironwood.png` | a dark heavy log |
| `mat_moonsilk.png` | a spool of pale shimmering thread | `mat_mothdust.png` | a small pouch of glittering violet dust |
| `mat_antler.png` | a mossy antler tine | `mat_lanternheart.png` | a blue flame in a tiny iron cage |
| `mat_skyglass.png` | a pale-blue crystal shard | `mat_prismsand.png` | a small pile of rainbow sand |
| `mat_voidglass.png` | a dark violet glass shard | `mat_starcrystal.png` | a bright star-shaped crystal |
| `mat_echo.png` | a ghostly translucent ribbon fragment | `mat_sovtear.png` | a glowing violet teardrop gem |

## Batch F: victory poses (9 images, hero style block from the top of this file, optional)

Same descriptions as the heroes table, with: `POSE: victory, facing left, weapon raised high in triumph, big grin.` Files: `hero_husband_victory.png`, `hero_father_victory.png`, `hero_janitor_victory.png`, `hero_hygienist_victory.png`, `hero_carpenter_victory.png`, `hero_gardener_victory.png`, `hero_hearth_victory.png`, `hero_upkeep_victory.png`, `hero_craft_victory.png`.

## Music

No need to generate. I'll source free-licensed (CC0) chiptune tracks for the title, Home and battle unless you'd rather pick your own.

# Bestiary pack (round 4): 85 creatures

All 85 creatures in the game, drawn to match the new hero set. The first 33 already have art; redrawing them keeps one consistent style. Until a file arrives, the game shows a recolored stand-in, so batches can come in any order.

## How to send

1. Attach one of the matched hero sprites (for example `hero_father_idle.png`) as the style and scale reference.
2. Send the creature style block once, then one world at a time (17 creatures each).
3. Ask for a zip of individual transparent PNGs, one per creature, named exactly as listed.

## Creature style block

```
STYLE: match the attached hero sprite exactly: same crisp 16-bit console RPG pixel art, same outline weight, same cel shading lit from the upper left, same palette richness. Each creature is a single battle sprite FACING RIGHT, full body visible, fully transparent background, no ground shadow, no text, no border.
CANVAS: each creature on its own 336x336 transparent PNG, feet (or lowest point) touching a shared baseline 18 px above the bottom edge, centered horizontally.
SIZE CLASS (height of the creature on the 336 canvas; the hero reference is about 220 px tall): SMALL about 130 px, MEDIUM about 160 px, LARGE about 200 px, BIG about 260 px, HUGE fills the canvas (about 310 px). Keep the classes consistent so creatures read at the right size next to each other.
Deliver a zip of individual PNG files named exactly as listed. Do not combine them into a sheet.
```

## World 1: Briarhollow Thicket (bright forest)

Send: `Draw these 17 creatures (style block above, attached reference):` then the list.

```
monster_thistle_wasp.png [SMALL]: Thistle Wasp, a giant wasp, black body with purple thistle-flower stripes, translucent wings, long stinger.
monster_mossback_toad.png [LARGE]: Mossback Toad, a giant warty toad, orange-brown skin, pale green belly, thick moss and tiny ferns growing on its back.
monster_puffcap.png [MEDIUM]: Puffcap, a plump mushroom creature with a spotted red-orange cap, stubby legs and little puffs of spores.
monster_acorn_imp.png [SMALL]: Acorn Imp, a tiny mischievous imp with an acorn-cap helmet and a nut-brown body, arm cocked back to throw an acorn, cheeky grin.
monster_bramble_cub.png [LARGE]: Bramble Cub, a young brown bear cub with thorny bramble vines tangled through its fur, small and scrappy.
monster_dewdrop_slime.png [MEDIUM]: Dewdrop Slime, a small round clear-blue slime shaped like a dewdrop, a leaf stuck on top, sparkling highlights, gentle smiling face.
monster_briar_coyote.png [MEDIUM]: Briar Coyote, a lean tan coyote with thorny burrs in its coat, snarling, tail raised.
monster_bramble_crow.png [MEDIUM]: Bramble Crow, a scruffy black crow with thorny bramble twigs woven into its feathers, beady red eye, beak open mid-caw.
monster_thistle_sprite.png [MEDIUM]: Thistle Sprite, a small mischievous plant spirit, a leafy green bulb with a grumpy orange face and thorny vine arms.
monster_hedge_boar.png [LARGE]: Hedge Boar, a stocky wild boar with a coat like a trimmed green hedge, curved tusks, head lowered to charge.
monster_root_snapper.png [LARGE]: Root Snapper, a snapping turtle whose shell is a knot of gnarled tree roots and bark, mossy, with a hooked beak.
monster_lantern_eater.png [LARGE]: Lantern Eater, a round green carnivorous plant beast with a huge toothy maw and one glowing yellow lantern-like eye.
monster_thistle_queen.png [BIG] (area boss): The Thistle Queen, a large regal wasp queen with a purple thistle-flower crown, golden-striped abdomen, four shimmering wings, a long gleaming stinger.
monster_old_mossback.png [BIG] (area boss): Old Mossback, an enormous ancient toad, mossy back covered in ferns and a tiny tree, sagging wise eyes, wide mouth, clearly bigger than the normal toad.
monster_briar_alpha.png [BIG] (area boss): The Briar Alpha, a huge scarred alpha coyote with a mane of thorny briars, one torn ear, snarling with bared fangs, hackles raised.
monster_burrow_brute.png [BIG] (area boss): Burrow Brute, a hulking white-furred badger-like beast standing hunched, heavy claws, bigger than the others.
monster_thornmaw_treant.png [HUGE] (world boss): Thornmaw Treant, a towering furious tree creature with a gaping mouth in its trunk, thorny branch arms raised, glowing amber eyes. Make it fill most of the image.
```

## World 2: Saltglass Shore (beach and tidepools)

Send: `Draw these 17 creatures (style block above, attached reference):` then the list.

```
monster_sand_skitter.png [SMALL]: Sand Skitter, a tiny pale sand crab with long spindly legs and eyestalks, scuttling sideways.
monster_glasscrab.png [LARGE]: Glasscrab, a sturdy crab with a shell of rough translucent sea-glass in teal and pale green, one oversized claw raised.
monster_brine_wisp.png [MEDIUM]: Brine Wisp, a small floating spirit of seawater, a glowing aqua droplet body with a foamy crest and tiny calm eyes, little drops orbiting it.
monster_tidecaller_gull.png [MEDIUM]: Tidecaller Gull, a large fierce white-and-gray seagull with a storm-blue crest, wings spread mid-swoop, beak open.
monster_urchin_roller.png [LARGE]: Urchin Roller, a round purple sea urchin creature covered in long black spines, two small angry eyes peeking out.
monster_kelp_strangler.png [MEDIUM]: Kelp Strangler, a tangled mass of dark green kelp shaped like a lurching figure, long whip-like kelp arms, two glowing yellow eyes in the weeds.
monster_salt_sprite.png [MEDIUM]: Salt Sprite, a small floating sprite made of white salt crystals, glittering, with a sly smile and crystal sparks around it.
monster_tidepool_eel.png [MEDIUM]: Tidepool Eel, a coiled electric eel with teal and yellow stripes, crackling with small sparks, mouth open.
monster_pearl_oyster.png [MEDIUM]: Pearl Oyster, a large oyster with a ridged pearly shell open to show a glowing pearl inside, small eyes on stalks.
monster_hermit_knight.png [LARGE]: Hermit Knight, a hermit crab wearing an old knight helmet as its shell, holding a broken lance in one claw.
monster_driftwood_mimic.png [LARGE]: Driftwood Mimic, a treasure chest made of salt-bleached driftwood with a toothy jaw and a long tongue, barnacles on its lid.
monster_reef_siren.png [MEDIUM]: Reef Siren, a small sea-fairy siren with coral-pink fins for hair and a shell top, singing with musical notes of sea foam.
monster_saltshell_matriarch.png [BIG] (area boss): The Saltshell Matriarch, a giant mother crab with a towering shell of crusted salt crystals, huge claws, baby crabs clinging to her legs.
monster_stormbeak.png [BIG] (area boss): Stormbeak, a huge storm-gray seabird with a lightning-yellow crest and crackling wingtips, talons spread, screeching.
monster_barnacle_golem.png [BIG] (area boss): Barnacle Golem, a hulking golem of wet gray stone crusted with barnacles, shells and starfish, seaweed hanging from its arms.
monster_anchor_wraith.png [BIG] (area boss): The Anchor Wraith, a ghostly drowned sailor wrapped in heavy chains, dragging a rusted ship anchor, glowing sea-green eyes under a tattered hat.
monster_drowned_bellringer.png [HUGE] (world boss): The Drowned Bellringer, a towering drowned giant in a tattered sea-green robe, carrying a huge rusted bronze bell on a chain, water pouring from its hood, glowing pale eyes.
```

## World 3: Ashen Quarry (fire, slag and machines)

Send: `Draw these 17 creatures (style block above, attached reference):` then the list.

```
monster_ember_beetle.png [SMALL]: Ember Beetle, a small black beetle with a glowing orange ember-cracked shell, tiny flames from its back.
monster_pebble_golem.png [SMALL]: Pebble Golem, a tiny round golem of stacked gray pebbles with two glowing dots for eyes and pebble fists.
monster_cinderling.png [MEDIUM]: Cinderling, a small imp made of glowing coal and ember, cracked black body with orange light inside, flame tuft on its head.
monster_soot_bat.png [MEDIUM]: Soot Bat, a small bat covered in black soot, smoky wisps trailing from its wings, glowing orange eyes.
monster_rockjaw_mole.png [LARGE]: Rockjaw Mole, a stocky mole with a jaw of gray stone and big digging claws, dusty brown fur, squinting eyes.
monster_ash_wraith.png [MEDIUM]: Ash Wraith, a ghostly figure of swirling gray ash and smoke with hollow glowing ember eyes and wispy clawed hands.
monster_clinker_turtle.png [LARGE]: Clinker Turtle, a heavy tortoise whose shell is a mound of fused black clinker and slag with glowing seams.
monster_slagback_lizard.png [LARGE]: Slagback Lizard, a low heavy lizard with a back of cooled black slag plates cracked with glowing orange lava, long tail.
monster_magma_slug.png [MEDIUM]: Magma Slug, a fat slug of glowing orange magma with a cooled black crust on top, eyestalks, dripping lava.
monster_pickaxe_ghoul.png [MEDIUM]: Pickaxe Ghoul, a gaunt undead miner with a dented helmet and headlamp, gray skin, swinging a rusty pickaxe.
monster_bellows_imp.png [MEDIUM]: Bellows Imp, a pot-bellied red imp squeezing a leather bellows that blows sparks, wearing a soot-stained apron.
monster_runaway_minecart.png [LARGE]: Runaway Minecart, a rusty iron minecart come to life, rows of jagged teeth on its front, glowing headlamp eyes, sparking wheels.
monster_crucible_hound.png [BIG] (area boss): The Crucible Hound, a big hound made of black iron plates with molten orange glowing through the joints, flaming mane, crucible-shaped head.
monster_foreman_golem.png [BIG] (area boss): Foreman Golem, a massive iron-and-stone quarry golem with a riveted chest plate, a sledgehammer fist, soot and embers on its shoulders.
monster_slagmother.png [BIG] (area boss): The Slagmother, a huge bloated lizard queen of cooled slag and lava, glowing egg sacs on her back, molten drool.
monster_overseer.png [BIG] (area boss): The Overseer, a tall stern construct in a bronze foreman helmet and long coat, a whip of chain in one hand and a shift bell in the other, steam venting from its back.
monster_magmaw.png [HUGE] (world boss): Magmaw, the Hollow Furnace, Magmaw the Hollow Furnace, a huge round furnace beast of black iron with a gaping molten maw, lava dripping from its teeth, chimney horns venting fire.
```

## World 4: Gloamwood (moonlit haunted forest)

Send: `Draw these 17 creatures (style block above, attached reference):` then the list.

```
monster_dreamcap.png [SMALL]: Dreamcap, a small sleepy purple mushroom with drooping eyelids and a nightcap-shaped top, puffs of sparkly spores.
monster_gloam_moth.png [SMALL]: Gloam Moth, a large moth with dusky violet wings marked with glowing pale-green eye spots, fuzzy body, trailing glittering dust.
monster_wisp_lantern.png [MEDIUM]: Wisp Lantern, a floating old iron lantern with a gentle blue spirit flame inside forming a small face, short chain dangling.
monster_hush_owl.png [MEDIUM]: Hush Owl, a large dark-blue owl with huge pale moon eyes and silent feathery wings, talons outstretched.
monster_mirewood_spider.png [MEDIUM]: Mirewood Spider, a big dark spider with a mossy bark-like body, long thin legs, and a cluster of glowing purple eyes.
monster_gloam_wolf.png [MEDIUM]: Gloam Wolf, a lean wolf of dark smoky fur with a faint glow of moonlight along its back, glowing teal eyes.
monster_hollow_stag.png [LARGE]: Hollow Stag, a gaunt shadowy stag with dark gray hide, hollow glowing blue eyes, and huge branching antlers hung with moss.
monster_mossguard.png [LARGE]: Mossguard, a hulking guardian made of mossy stone and roots, a shield of bark on one arm, small flowers growing on it.
monster_bog_lurker.png [LARGE]: Bog Lurker, a swampy toad-like brute half sunk in mud, long dripping arms, wide mouth, lily pads on its head.
monster_widow_vine.png [MEDIUM]: Widow Vine, a creeping black flowering vine with dark violet petals and thorny tendrils curled to strike.
monster_candle_wraith.png [MEDIUM]: Candle Wraith, a ghost made of melted candle wax with a flickering wick flame on its head, dripping hands.
monster_lullaby_shade.png [MEDIUM]: Lullaby Shade, a soft shadowy figure in a starry nightgown holding a small music box, a gentle sleepy face.
monster_mother_of_moths.png [BIG] (area boss): The Mother of Moths, a giant moth matriarch with vast dusky wings covered in eye patterns, furry crown, small moths swirling around her.
monster_hollow_king.png [BIG] (area boss): The Hollow King, a towering shadow stag wearing a crown of tangled antlers and moss, glowing blue eyes, tattered royal cape over its back.
monster_sleepless_knight.png [BIG] (area boss): The Sleepless Knight, a tall knight in black, battered, moss-streaked plate armor, a tattered cloak, a blackened greatsword, faint blue light in the visor.
monster_granny_bogwort.png [BIG] (area boss): Granny Bogwort, a hunched swamp witch with green skin, a patched shawl and a big wooden ladle, a cauldron bubbling on her back.
monster_night_gardener.png [HUGE] (world boss): The Night Gardener, a towering gaunt figure made of dark twisted vines and thorns wearing a wide-brimmed hat, holding giant garden shears, pale moonflowers blooming on it.
```

## World 5: Shattered Spire (crystal and starry void)

Send: `Draw these 17 creatures (style block above, attached reference):` then the list.

```
monster_glass_mite.png [SMALL]: Glass Mite, a tiny insect of clear crystal with sharp glass mandibles, glinting.
monster_shardwing.png [MEDIUM]: Shardwing, a sleek bird made of sharp pale-blue crystal shards, prismatic wings spread, glinting edges.
monster_crown_shard.png [SMALL]: Crown Shard, a floating broken shard of a golden crown with a single glowing eye in its jewel, crackling with light.
monster_echo_of_regret.png [MEDIUM]: Echo of Regret, a sorrowful translucent gray-violet phantom with a blank face, wrapped in fading ribbons, hands reaching forward.
monster_prism_hound.png [MEDIUM]: Prism Hound, a lean hound made of faceted crystal that refracts rainbow light, glowing white eyes, bared crystal fangs.
monster_null_wisp.png [MEDIUM]: Null Wisp, a floating sphere of black void with a thin white ring of light around it and a calm hollow face.
monster_voidglass_sentinel.png [LARGE]: Voidglass Sentinel, a crystal guardian of dark violet glass with a bright core of light in its chest, angular shard shoulders, standing like a statue.
monster_doubt_shade.png [MEDIUM]: Doubt Shade, a hunched gray phantom with a question-mark curl of smoke for a head and long grasping fingers.
monster_rift_stalker.png [MEDIUM]: Rift Stalker, a lean feline stalker with a body like a torn window into starry space, sharp claws, glowing white eyes.
monster_mirror_knight.png [LARGE]: Mirror Knight, a knight in polished mirror-silver armor reflecting the sky, a mirror shield, a thin rapier.
monster_shard_seraph.png [MEDIUM]: Shard Seraph, an angelic figure of pale crystal with wings of glass shards and a cracked halo, serene blank face.
monster_star_eater.png [LARGE]: Star Eater, a huge round devourer of deep violet space with a gaping maw full of swallowed stars, small glowing eyes.
monster_prism_colossus.png [BIG] (area boss): The Prism Colossus, a giant humanoid of rainbow-refracting crystal blocks, light beams shining from its fists and chest.
monster_gate_warden.png [BIG] (area boss): The Gate Warden, a towering armored warden of gold and violet crystal holding an enormous key-shaped blade, a gate-shaped shield on its back.
monster_unmade_archivist.png [BIG] (area boss): The Unmade Archivist, a tall robed figure with an empty hood, floating open blank books orbiting it, ink dripping from its sleeves.
monster_last_herald.png [BIG] (area boss): The Last Herald, a tall gaunt herald in tattered royal robes of starry void, blowing a long cracked crystal horn, a broken halo floating behind it.
monster_fractured_sovereign.png [HUGE] (world boss): The Fractured Sovereign, a regal colossus of cracked violet and white crystal wearing a broken crown, holding a crystal scepter, light spilling from its fractures, robes of starry void.
```

# Gear and gathering pack (round 5)

Same workflow as the bestiary: one ChatGPT chat, attach an existing gear icon (for example `gear_body.png` from round 3) as the style reference, send the icon style block once, then one batch per message. Zip of individual transparent PNGs, named exactly as listed.

## A. Gear type icons (297 icons, 9 batches)

Every item type in the game gets its own icon. The game falls back to the old slot icon for any type without one, so batches can arrive in any order. Draw each as a plain, generic version of the type (no set colors; the game names sets separately). Keep each role's look consistent across its batches.

### Tank (Hearth) 1/3 (36 icons)

Send: `Make these 36 icons. Materials and colors: heavy steel and iron, sturdy, blue cloth and brass accents.` then the list, then the icon style block.

```
gear_hearth_main_1.png: Longsword (weapon)
gear_hearth_main_2.png: Warhammer (weapon)
gear_hearth_main_3.png: Mace (weapon)
gear_hearth_main_4.png: Flail (weapon)
gear_hearth_main_5.png: Halberd (weapon)
gear_hearth_main_6.png: Bastard Sword (weapon)
gear_hearth_main_7.png: Morning Star (weapon)
gear_hearth_main_8.png: War Axe (weapon)
gear_hearth_main_9.png: Greatsword (weapon)
gear_hearth_off_1.png: Kite Shield (off-hand)
gear_hearth_off_2.png: Buckler (off-hand)
gear_hearth_off_3.png: Round Shield (off-hand)
gear_hearth_off_4.png: Heater Shield (off-hand)
gear_hearth_off_5.png: Tower Shield (off-hand)
gear_hearth_off_6.png: Spiked Shield (off-hand)
gear_hearth_off_7.png: Pavise (off-hand)
gear_hearth_off_8.png: Lantern Shield (off-hand)
gear_hearth_off_9.png: Aegis (off-hand)
gear_hearth_head_1.png: Nasal Helm (headgear)
gear_hearth_head_2.png: Sallet (headgear)
gear_hearth_head_3.png: Bascinet (headgear)
gear_hearth_head_4.png: Barbute (headgear)
gear_hearth_head_5.png: Visored Helm (headgear)
gear_hearth_head_6.png: Armet (headgear)
gear_hearth_head_7.png: Horned Helm (headgear)
gear_hearth_head_8.png: Great Helm (headgear)
gear_hearth_head_9.png: Crowned Helm (headgear)
gear_hearth_body_1.png: Hauberk (body armor)
gear_hearth_body_2.png: Gambeson (body armor)
gear_hearth_body_3.png: Scale Mail (body armor)
gear_hearth_body_4.png: Brigandine (body armor)
gear_hearth_body_5.png: Lamellar (body armor)
gear_hearth_body_6.png: Splint Mail (body armor)
gear_hearth_body_7.png: Cuirass (body armor)
gear_hearth_body_8.png: Coat of Plates (body armor)
gear_hearth_body_9.png: Full Plate (body armor)
```

### Tank (Hearth) 2/3 (27 icons)

Send: `Make these 27 icons. Materials and colors: heavy steel and iron, sturdy, blue cloth and brass accents.` then the list, then the icon style block.

```
gear_hearth_hands_1.png: Mailed Mitts (gloves)
gear_hearth_hands_2.png: Plated Gloves (gloves)
gear_hearth_hands_3.png: Gauntlets (gloves)
gear_hearth_hands_4.png: Bracered Gloves (gloves)
gear_hearth_hands_5.png: Iron Fists (gloves)
gear_hearth_hands_6.png: Spiked Gauntlets (gloves)
gear_hearth_hands_7.png: Hourglass Gauntlets (gloves)
gear_hearth_hands_8.png: Lobster Gauntlets (gloves)
gear_hearth_hands_9.png: Warden Gauntlets (gloves)
gear_hearth_legs_1.png: Chausses (leg armor)
gear_hearth_legs_2.png: Mail Leggings (leg armor)
gear_hearth_legs_3.png: Greaves (leg armor)
gear_hearth_legs_4.png: Cuisses (leg armor)
gear_hearth_legs_5.png: Faulds (leg armor)
gear_hearth_legs_6.png: Splinted Greaves (leg armor)
gear_hearth_legs_7.png: Plated Tassets (leg armor)
gear_hearth_legs_8.png: Legplates (leg armor)
gear_hearth_legs_9.png: Warden Greaves (leg armor)
gear_hearth_feet_1.png: Mail Boots (footwear)
gear_hearth_feet_2.png: Iron Boots (footwear)
gear_hearth_feet_3.png: Riveted Boots (footwear)
gear_hearth_feet_4.png: Spurred Boots (footwear)
gear_hearth_feet_5.png: Plated Boots (footwear)
gear_hearth_feet_6.png: Stompers (footwear)
gear_hearth_feet_7.png: War Treads (footwear)
gear_hearth_feet_8.png: Sabatons (footwear)
gear_hearth_feet_9.png: Warden Sabatons (footwear)
```

### Tank (Hearth) 3/3 (36 icons)

Send: `Make these 36 icons. Materials and colors: heavy steel and iron, sturdy, blue cloth and brass accents.` then the list, then the icon style block.

```
gear_hearth_ears_1.png: Iron Studs (earrings)
gear_hearth_ears_2.png: Bronze Cuffs (earrings)
gear_hearth_ears_3.png: Bell Earrings (earrings)
gear_hearth_ears_4.png: Steel Earrings (earrings)
gear_hearth_ears_5.png: Shield Hoops (earrings)
gear_hearth_ears_6.png: Oath Studs (earrings)
gear_hearth_ears_7.png: Crest Studs (earrings)
gear_hearth_ears_8.png: Lion Earrings (earrings)
gear_hearth_ears_9.png: Garnet Drops (earrings)
gear_hearth_neck_1.png: Iron Choker (necklace)
gear_hearth_neck_2.png: Torque (necklace)
gear_hearth_neck_3.png: Shield Pendant (necklace)
gear_hearth_neck_4.png: Gorget (necklace)
gear_hearth_neck_5.png: Oath Medallion (necklace)
gear_hearth_neck_6.png: Lion Amulet (necklace)
gear_hearth_neck_7.png: Bastion Locket (necklace)
gear_hearth_neck_8.png: Heraldic Chain (necklace)
gear_hearth_neck_9.png: Chain of Office (necklace)
gear_hearth_wrist_1.png: Iron Bangle (bracelet)
gear_hearth_wrist_2.png: Riveted Band (bracelet)
gear_hearth_wrist_3.png: Bracers (bracelet)
gear_hearth_wrist_4.png: Chain Cuff (bracelet)
gear_hearth_wrist_5.png: Shield Cuffs (bracelet)
gear_hearth_wrist_6.png: Oath Bracelet (bracelet)
gear_hearth_wrist_7.png: Vambraces (bracelet)
gear_hearth_wrist_8.png: Lion Bracer (bracelet)
gear_hearth_wrist_9.png: Bastion Band (bracelet)
gear_hearth_ring_1.png: Iron Band (ring)
gear_hearth_ring_2.png: Signet (ring)
gear_hearth_ring_3.png: Shield Ring (ring)
gear_hearth_ring_4.png: Crest Ring (ring)
gear_hearth_ring_5.png: Oath Ring (ring)
gear_hearth_ring_6.png: Garnet Ring (ring)
gear_hearth_ring_7.png: Lion Ring (ring)
gear_hearth_ring_8.png: Bastion Ring (ring)
gear_hearth_ring_9.png: Warden's Band (ring)
```

### Healer (Upkeep) 1/3 (36 icons)

Send: `Make these 36 icons. Materials and colors: cloth, linen, wood and silver, soft white and green accents.` then the list, then the icon style block.

```
gear_upkeep_main_1.png: Wand (weapon)
gear_upkeep_main_2.png: Staff (weapon)
gear_upkeep_main_3.png: Rod (weapon)
gear_upkeep_main_4.png: Cane (weapon)
gear_upkeep_main_5.png: Crook (weapon)
gear_upkeep_main_6.png: Scepter (weapon)
gear_upkeep_main_7.png: Orb Staff (weapon)
gear_upkeep_main_8.png: Censer Staff (weapon)
gear_upkeep_main_9.png: Aspergillum (weapon)
gear_upkeep_off_1.png: Prayer Book (off-hand)
gear_upkeep_off_2.png: Lantern (off-hand)
gear_upkeep_off_3.png: Herb Satchel (off-hand)
gear_upkeep_off_4.png: Basin (off-hand)
gear_upkeep_off_5.png: Censer (off-hand)
gear_upkeep_off_6.png: Tome (off-hand)
gear_upkeep_off_7.png: Chalice (off-hand)
gear_upkeep_off_8.png: Crystal Orb (off-hand)
gear_upkeep_off_9.png: Hymnal (off-hand)
gear_upkeep_head_1.png: Hood (headgear)
gear_upkeep_head_2.png: Coif (headgear)
gear_upkeep_head_3.png: Cowl (headgear)
gear_upkeep_head_4.png: Circlet (headgear)
gear_upkeep_head_5.png: Veil (headgear)
gear_upkeep_head_6.png: Turban (headgear)
gear_upkeep_head_7.png: Wimple (headgear)
gear_upkeep_head_8.png: Mitre (headgear)
gear_upkeep_head_9.png: Diadem (headgear)
gear_upkeep_body_1.png: Robe (body armor)
gear_upkeep_body_2.png: Habit (body armor)
gear_upkeep_body_3.png: Tunic Dress (body armor)
gear_upkeep_body_4.png: Cassock (body armor)
gear_upkeep_body_5.png: Shawl Robe (body armor)
gear_upkeep_body_6.png: Surplice (body armor)
gear_upkeep_body_7.png: Dalmatic (body armor)
gear_upkeep_body_8.png: Vestments (body armor)
gear_upkeep_body_9.png: Cope (body armor)
```

### Healer (Upkeep) 2/3 (27 icons)

Send: `Make these 27 icons. Materials and colors: cloth, linen, wood and silver, soft white and green accents.` then the list, then the icon style block.

```
gear_upkeep_hands_1.png: Wraps (gloves)
gear_upkeep_hands_2.png: Gloves (gloves)
gear_upkeep_hands_3.png: Mitts (gloves)
gear_upkeep_hands_4.png: Linen Wraps (gloves)
gear_upkeep_hands_5.png: Silk Gloves (gloves)
gear_upkeep_hands_6.png: Cuffed Gloves (gloves)
gear_upkeep_hands_7.png: Healer's Mitts (gloves)
gear_upkeep_hands_8.png: Lace Gloves (gloves)
gear_upkeep_hands_9.png: Prayer Wraps (gloves)
gear_upkeep_legs_1.png: Trousers (leg armor)
gear_upkeep_legs_2.png: Skirt (leg armor)
gear_upkeep_legs_3.png: Slops (leg armor)
gear_upkeep_legs_4.png: Linen Breeches (leg armor)
gear_upkeep_legs_5.png: Wrap Skirt (leg armor)
gear_upkeep_legs_6.png: Pantaloons (leg armor)
gear_upkeep_legs_7.png: Kilt (leg armor)
gear_upkeep_legs_8.png: Long Skirt (leg armor)
gear_upkeep_legs_9.png: Robe Leggings (leg armor)
gear_upkeep_feet_1.png: Sandals (footwear)
gear_upkeep_feet_2.png: Slippers (footwear)
gear_upkeep_feet_3.png: Clogs (footwear)
gear_upkeep_feet_4.png: Soft Shoes (footwear)
gear_upkeep_feet_5.png: Moccasins (footwear)
gear_upkeep_feet_6.png: Felt Shoes (footwear)
gear_upkeep_feet_7.png: Linen Boots (footwear)
gear_upkeep_feet_8.png: Pilgrim Sandals (footwear)
gear_upkeep_feet_9.png: Temple Slippers (footwear)
```

### Healer (Upkeep) 3/3 (36 icons)

Send: `Make these 36 icons. Materials and colors: cloth, linen, wood and silver, soft white and green accents.` then the list, then the icon style block.

```
gear_upkeep_ears_1.png: Silver Hoops (earrings)
gear_upkeep_ears_2.png: Dew Studs (earrings)
gear_upkeep_ears_3.png: Pearl Drops (earrings)
gear_upkeep_ears_4.png: Feather Earrings (earrings)
gear_upkeep_ears_5.png: Moonstone Studs (earrings)
gear_upkeep_ears_6.png: Lotus Earrings (earrings)
gear_upkeep_ears_7.png: Bellflower Drops (earrings)
gear_upkeep_ears_8.png: Opal Studs (earrings)
gear_upkeep_ears_9.png: Crystal Drops (earrings)
gear_upkeep_neck_1.png: Prayer Beads (necklace)
gear_upkeep_neck_2.png: Amulet (necklace)
gear_upkeep_neck_3.png: Vial Pendant (necklace)
gear_upkeep_neck_4.png: Moon Pendant (necklace)
gear_upkeep_neck_5.png: Rosary (necklace)
gear_upkeep_neck_6.png: Healer's Locket (necklace)
gear_upkeep_neck_7.png: Lotus Necklace (necklace)
gear_upkeep_neck_8.png: Crystal Pendant (necklace)
gear_upkeep_neck_9.png: Star Choker (necklace)
gear_upkeep_wrist_1.png: Bead Bracelet (bracelet)
gear_upkeep_wrist_2.png: Bangle (bracelet)
gear_upkeep_wrist_3.png: Ribbon Wrap (bracelet)
gear_upkeep_wrist_4.png: Silver Cuff (bracelet)
gear_upkeep_wrist_5.png: Prayer Bracelet (bracelet)
gear_upkeep_wrist_6.png: Charm Bracelet (bracelet)
gear_upkeep_wrist_7.png: Lotus Band (bracelet)
gear_upkeep_wrist_8.png: Moonstone Bangle (bracelet)
gear_upkeep_wrist_9.png: Crystal Cuff (bracelet)
gear_upkeep_ring_1.png: Silver Band (ring)
gear_upkeep_ring_2.png: Dewdrop Ring (ring)
gear_upkeep_ring_3.png: Pearl Ring (ring)
gear_upkeep_ring_4.png: Moonstone Ring (ring)
gear_upkeep_ring_5.png: Lotus Ring (ring)
gear_upkeep_ring_6.png: Healer's Ring (ring)
gear_upkeep_ring_7.png: Opal Ring (ring)
gear_upkeep_ring_8.png: Crystal Ring (ring)
gear_upkeep_ring_9.png: Star Ring (ring)
```

### DPS (Craft) 1/3 (36 icons)

Send: `Make these 36 icons. Materials and colors: leather, brass, steel and tools, warm brown and red accents.` then the list, then the icon style block.

```
gear_craft_main_1.png: Dagger (weapon)
gear_craft_main_2.png: Hand Axe (weapon)
gear_craft_main_3.png: Hammer (weapon)
gear_craft_main_4.png: Short Sword (weapon)
gear_craft_main_5.png: Spear (weapon)
gear_craft_main_6.png: Saber (weapon)
gear_craft_main_7.png: Shortbow (weapon)
gear_craft_main_8.png: Scimitar (weapon)
gear_craft_main_9.png: Katar (weapon)
gear_craft_off_1.png: Toolbelt (off-hand)
gear_craft_off_2.png: Throwing Knives (off-hand)
gear_craft_off_3.png: Chisel Set (off-hand)
gear_craft_off_4.png: Quiver (off-hand)
gear_craft_off_5.png: Parrying Dagger (off-hand)
gear_craft_off_6.png: Spare Hammer (off-hand)
gear_craft_off_7.png: Grapple Hook (off-hand)
gear_craft_off_8.png: Bracer Blade (off-hand)
gear_craft_off_9.png: Main Gauche (off-hand)
gear_craft_head_1.png: Cap (headgear)
gear_craft_head_2.png: Bandana (headgear)
gear_craft_head_3.png: Headband (headgear)
gear_craft_head_4.png: Leather Hood (headgear)
gear_craft_head_5.png: Skullcap (headgear)
gear_craft_head_6.png: Goggles (headgear)
gear_craft_head_7.png: Tricorn (headgear)
gear_craft_head_8.png: Feathered Hat (headgear)
gear_craft_head_9.png: Mask (headgear)
gear_craft_body_1.png: Jerkin (body armor)
gear_craft_body_2.png: Work Coat (body armor)
gear_craft_body_3.png: Leather Vest (body armor)
gear_craft_body_4.png: Hide Armor (body armor)
gear_craft_body_5.png: Doublet (body armor)
gear_craft_body_6.png: Studded Leather (body armor)
gear_craft_body_7.png: Duster (body armor)
gear_craft_body_8.png: Brigand Coat (body armor)
gear_craft_body_9.png: Longcoat (body armor)
```

### DPS (Craft) 2/3 (27 icons)

Send: `Make these 27 icons. Materials and colors: leather, brass, steel and tools, warm brown and red accents.` then the list, then the icon style block.

```
gear_craft_hands_1.png: Work Gloves (gloves)
gear_craft_hands_2.png: Grips (gloves)
gear_craft_hands_3.png: Leather Gloves (gloves)
gear_craft_hands_4.png: Fingerless Gloves (gloves)
gear_craft_hands_5.png: Riding Gloves (gloves)
gear_craft_hands_6.png: Studded Gloves (gloves)
gear_craft_hands_7.png: Archer's Gloves (gloves)
gear_craft_hands_8.png: Bracers (gloves)
gear_craft_hands_9.png: Gauntlets of Craft (gloves)
gear_craft_legs_1.png: Work Pants (leg armor)
gear_craft_legs_2.png: Breeches (leg armor)
gear_craft_legs_3.png: Leather Trousers (leg armor)
gear_craft_legs_4.png: Cargo Trousers (leg armor)
gear_craft_legs_5.png: Hide Leggings (leg armor)
gear_craft_legs_6.png: Chaps (leg armor)
gear_craft_legs_7.png: Riding Pants (leg armor)
gear_craft_legs_8.png: Studded Breeches (leg armor)
gear_craft_legs_9.png: Leg Wraps (leg armor)
gear_craft_feet_1.png: Work Boots (footwear)
gear_craft_feet_2.png: Boots (footwear)
gear_craft_feet_3.png: Soft Boots (footwear)
gear_craft_feet_4.png: Trail Boots (footwear)
gear_craft_feet_5.png: Buckled Boots (footwear)
gear_craft_feet_6.png: Riding Boots (footwear)
gear_craft_feet_7.png: Steel-toe Boots (footwear)
gear_craft_feet_8.png: Hunter's Boots (footwear)
gear_craft_feet_9.png: Treads (footwear)
```

### DPS (Craft) 3/3 (36 icons)

Send: `Make these 36 icons. Materials and colors: leather, brass, steel and tools, warm brown and red accents.` then the list, then the icon style block.

```
gear_craft_ears_1.png: Copper Cuff (earrings)
gear_craft_ears_2.png: Steel Studs (earrings)
gear_craft_ears_3.png: Hoop (earrings)
gear_craft_ears_4.png: Bolt Studs (earrings)
gear_craft_ears_5.png: Fang Earring (earrings)
gear_craft_ears_6.png: Gear Earring (earrings)
gear_craft_ears_7.png: Feather Hoop (earrings)
gear_craft_ears_8.png: Flint Drops (earrings)
gear_craft_ears_9.png: Ruby Studs (earrings)
gear_craft_neck_1.png: Leather Cord (necklace)
gear_craft_neck_2.png: Whistle (necklace)
gear_craft_neck_3.png: Tooth Charm (necklace)
gear_craft_neck_4.png: Key Chain (necklace)
gear_craft_neck_5.png: Cog Pendant (necklace)
gear_craft_neck_6.png: Fang Necklace (necklace)
gear_craft_neck_7.png: Compass Pendant (necklace)
gear_craft_neck_8.png: Talisman (necklace)
gear_craft_neck_9.png: Ruby Pendant (necklace)
gear_craft_wrist_1.png: Tape Wrap (bracelet)
gear_craft_wrist_2.png: Cord Bracelet (bracelet)
gear_craft_wrist_3.png: Leather Bracer (bracelet)
gear_craft_wrist_4.png: Rope Bracelet (bracelet)
gear_craft_wrist_5.png: Copper Bangle (bracelet)
gear_craft_wrist_6.png: Studded Band (bracelet)
gear_craft_wrist_7.png: Wristguard (bracelet)
gear_craft_wrist_8.png: Gear Cuff (bracelet)
gear_craft_wrist_9.png: Ruby Cuff (bracelet)
gear_craft_ring_1.png: Copper Band (ring)
gear_craft_ring_2.png: Steel Ring (ring)
gear_craft_ring_3.png: Knot Ring (ring)
gear_craft_ring_4.png: Flint Ring (ring)
gear_craft_ring_5.png: Gear Ring (ring)
gear_craft_ring_6.png: Spur Ring (ring)
gear_craft_ring_7.png: Fang Ring (ring)
gear_craft_ring_8.png: Hunter's Band (ring)
gear_craft_ring_9.png: Ruby Ring (ring)
```

## B. Gathering nodes (30 sprites, 1 batch per 2 worlds or all at once)

Three looks per discipline per world. The looks are only for variety: they never hint at quality, so draw all three at the same size and level of richness.

Send: `Make these gathering-node sprites, each a single object on a transparent background, three-quarter view, sitting on the ground:` then the list, then the icon style block.

```
node_1_mine_1.png: Briarhollow Thicket (bright forest) mining node, a rock outcrop with a visible vein of copper ore and mossy stone, pale quartz
node_1_mine_2.png: Briarhollow Thicket (bright forest) mining node, a cluster of crystals of copper ore and mossy stone, pale quartz growing from stone
node_1_mine_3.png: Briarhollow Thicket (bright forest) mining node, a cracked boulder with copper ore and mossy stone, pale quartz glinting in the cracks
node_1_harvest_1.png: Briarhollow Thicket (bright forest) harvesting node, a round bush heavy with dewcap herbs, briar twigs, honey-amber
node_1_harvest_2.png: Briarhollow Thicket (bright forest) harvesting node, a patch of tall plants and flowers: dewcap herbs, briar twigs, honey-amber
node_1_harvest_3.png: Briarhollow Thicket (bright forest) harvesting node, a fallen mossy log with dewcap herbs, briar twigs, honey-amber growing on it
node_2_mine_1.png: Saltglass Shore (beach and tidepools) mining node, a rock outcrop with a visible vein of sea salt crust, sea-green tideglass, brine
node_2_mine_2.png: Saltglass Shore (beach and tidepools) mining node, a cluster of crystals of sea salt crust, sea-green tideglass, brine growing from stone
node_2_mine_3.png: Saltglass Shore (beach and tidepools) mining node, a cracked boulder with sea salt crust, sea-green tideglass, brine glinting in the cracks
node_2_harvest_1.png: Saltglass Shore (beach and tidepools) harvesting node, a round bush heavy with driftwood, sea kelp, pearls
node_2_harvest_2.png: Saltglass Shore (beach and tidepools) harvesting node, a patch of tall plants and flowers: driftwood, sea kelp, pearls
node_2_harvest_3.png: Saltglass Shore (beach and tidepools) harvesting node, a fallen mossy log with driftwood, sea kelp, pearls growing on it
node_3_mine_1.png: Ashen Quarry (fire, slag and machines) mining node, a rock outcrop with a visible vein of glimmer ore, gray quarrystone, glowing emberstone
node_3_mine_2.png: Ashen Quarry (fire, slag and machines) mining node, a cluster of crystals of glimmer ore, gray quarrystone, glowing emberstone growing from stone
node_3_mine_3.png: Ashen Quarry (fire, slag and machines) mining node, a cracked boulder with glimmer ore, gray quarrystone, glowing emberstone glinting in the cracks
node_3_harvest_1.png: Ashen Quarry (fire, slag and machines) harvesting node, a round bush heavy with ash-gray blooms, cinders, glowing emberroot
node_3_harvest_2.png: Ashen Quarry (fire, slag and machines) harvesting node, a patch of tall plants and flowers: ash-gray blooms, cinders, glowing emberroot
node_3_harvest_3.png: Ashen Quarry (fire, slag and machines) harvesting node, a fallen mossy log with ash-gray blooms, cinders, glowing emberroot growing on it
node_4_mine_1.png: Gloamwood (moonlit haunted forest) mining node, a rock outcrop with a visible vein of dark bog iron, violet duskstone, pale moonquartz
node_4_mine_2.png: Gloamwood (moonlit haunted forest) mining node, a cluster of crystals of dark bog iron, violet duskstone, pale moonquartz growing from stone
node_4_mine_3.png: Gloamwood (moonlit haunted forest) mining node, a cracked boulder with dark bog iron, violet duskstone, pale moonquartz glinting in the cracks
node_4_harvest_1.png: Gloamwood (moonlit haunted forest) harvesting node, a round bush heavy with purple gloamcap mushrooms, ironwood, moonsilk
node_4_harvest_2.png: Gloamwood (moonlit haunted forest) harvesting node, a patch of tall plants and flowers: purple gloamcap mushrooms, ironwood, moonsilk
node_4_harvest_3.png: Gloamwood (moonlit haunted forest) harvesting node, a fallen mossy log with purple gloamcap mushrooms, ironwood, moonsilk growing on it
node_5_mine_1.png: Shattered Spire (crystal and starry void) mining node, a rock outcrop with a visible vein of sky-blue glass, prism sand, starcrystal
node_5_mine_2.png: Shattered Spire (crystal and starry void) mining node, a cluster of crystals of sky-blue glass, prism sand, starcrystal growing from stone
node_5_mine_3.png: Shattered Spire (crystal and starry void) mining node, a cracked boulder with sky-blue glass, prism sand, starcrystal glinting in the cracks
node_5_harvest_1.png: Shattered Spire (crystal and starry void) harvesting node, a round bush heavy with pale starbloom flowers, dark voidmoss, violet rift petals
node_5_harvest_2.png: Shattered Spire (crystal and starry void) harvesting node, a patch of tall plants and flowers: pale starbloom flowers, dark voidmoss, violet rift petals
node_5_harvest_3.png: Shattered Spire (crystal and starry void) harvesting node, a fallen mossy log with pale starbloom flowers, dark voidmoss, violet rift petals growing on it
```

## C. Heroes who wear their gear (pilot, retired)

The layered pilot (separate helm, weapon and shield placed on a bare hero) didn't hold up: the pieces have one fixed angle, the hands are fists, and helms don't match the head between poses. Replaced by tier looks below.

## D. Tier looks: the hero upgrades as their gear does (pilot: Father)

Each hero gets 5 whole-body looks. The look follows the average tier of the armor they have equipped (head, body, hands, legs, feet): gear tiers 1-2 show look 1, 3-4 look 2, 5-6 look 3, 7-8 look 4, 9-10 look 5. The current Father sprite becomes look 3, so this pilot needs looks 1, 2, 4 and 5.

**Stage 1 (4 images): idle only.** This tests whether ChatGPT keeps his face, build and size the same across looks. Stop and send these before doing stage 2.

**Stage 2 (12 images): attack, down and victory** for the same 4 looks, once stage 1 looks right.

Workflow: in one chat, attach `hero_father_idle.png` as the reference for the stage 1 idles. For stage 2, attach the idle of the same look plus the matching current-look pose (`hero_father_attack.png` etc.) so the pose matches. One image per message. End every message with the identity line and the hero style block from the top of this file.

Identity line (paste in every message):

```
SAME HERO as the attached reference: the same face, short brown beard, warm determined expression, same body proportions, same height and pixel scale. Only the outfit and equipment change. His face must stay visible (helmet open or visor raised).
```

Looks:

```
LOOK 1 (Cradle): a humble beginner. Quilted blue-gray padded gambeson with a leather belt, simple leather cap, plain wooden round shield with a small painted golden house, short plain iron sword. Patched, practical, homespun.
LOOK 2 (Lantern-bearer): a sworn guardsman. Chainmail hauberk under a blue tabard with a golden house crest, open-faced steel cap, a small brass lantern hanging at his belt, steel heater shield with the house crest, steel arming sword.
LOOK 4 (Elderoak): a veteran champion. Full steel plate with gold trim and engraved oak leaves, a short deep-blue cape, visored helm with the visor raised and a small blue plume, large steel kite shield with a raised gold house crest, broad longsword with a gold crossguard.
LOOK 5 (Sire of Dawn): a legendary protector. Gleaming gilded plate with lion-head pauldrons, a long flowing blue-and-crimson cape, crowned helm with the visor raised, a radiant sword glowing softly gold, a tall shield bearing a rising sun behind the golden house crest. Majestic but still the same warm dad.
```

Stage 1 file names (pose line: `POSE: idle battle stance, facing left, weapon held ready, weight on back foot.`):

```
hero_father_t1_idle.png   LOOK 1
hero_father_t2_idle.png   LOOK 2
hero_father_t4_idle.png   LOOK 4
hero_father_t5_idle.png   LOOK 5
```

Stage 2 file names, pose lines from the heroes section above (attack, down) and the victory pose line from Batch F:

```
hero_father_t1_attack.png  hero_father_t1_down.png  hero_father_t1_victory.png
hero_father_t2_attack.png  hero_father_t2_down.png  hero_father_t2_victory.png
hero_father_t4_attack.png  hero_father_t4_down.png  hero_father_t4_victory.png
hero_father_t5_attack.png  hero_father_t5_down.png  hero_father_t5_victory.png
```

Fixes if it drifts: "Keep his face exactly like the reference." / "Same height as the reference, feet at the same level." / "Raise the visor so his face shows."

## E. Tier looks for the other 8 heroes

Two prompts per hero, in order. Each is one image.

1. **Lineup:** attach that hero's current idle sprite (sent with this file, e.g. `hero_husband_idle.png`).
2. **Grid:** attach the lineup image ChatGPT just made.

Use a new ChatGPT chat per hero. Send me each hero's two images when done (any order, any time). If anything overlaps, reply: "more space between the sprites, nothing touching."

Last, one small fix-up for the Father so his attacks get the combat flash too.

## Husband

**Prompt 1 (attach `hero_husband_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a devoted young husband turned swordsman. Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Promise: an untucked plain linen shirt, patched brown trousers, worn shoes, a simple iron short sword.
Look 2, Steadfast: a linen shirt under a brown leather vest, leather bracers, gray trousers, sturdy boots, a steel short sword, a small red rose pin.
Look 3, current outfit: crisp white shirt with rolled cuffs, charcoal trousers, polished black boots, red rose pin, slim steel arming sword (keep exactly as the attached reference)
Look 4, Devoted: a tailored crimson long coat with gold buttons over the white shirt, rose embroidery on the lapels, a short black cape, an engraved arming sword with a rose-gold guard.
Look 5, Eternal Vow: a white-and-gold dress uniform with a red sash, a rose-gold shoulder guard, a long crimson cape patterned with roses, a radiant sword with a rose-gold guard glowing softly, the rose pin now glowing.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK: lunging to the left mid-swing, sword slashing forward toward an enemy on the left, with a bold combat flash: a big solid white-and-pale-blue slash arc sweeping in front of the sword, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Janitor

**Prompt 1 (attach `hero_janitor_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a cheerful janitor turned cleric. Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Scrubber's: a plain gray tunic, a cleaning rag tucked in a rope belt, rolled pants, an old wooden broom with a tiny dim crystal chip tied on.
Look 2, Sweeper's: a blue apron with pockets over a gray tunic, yellow rubber gloves, blue bandana, a broom-staff with a small pale blue crystal.
Look 3, current outfit: blue work apron over gray tunic, blue bandana, charcoal pants, tall broom-staff with a glowing pale blue crystal (keep exactly as the attached reference)
Look 4, Lustrous: a polished white-and-blue cleric coat with silver trim, the apron now a tabard with a sparkle crest, a silver-bound broom-staff with a larger glowing crystal.
Look 5, Immaculate: radiant white-and-gold robes, a gleaming circlet over the bandana, tiny sparkles around him, the broom-staff now a gleaming crystal scepter with a large radiant crystal.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK (casting): stepping toward the left, staff thrust forward at an enemy on the left, with a bold combat flash: a big solid burst of pale light and sparkles bursting from the staff tip toward the enemy, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Hygienist

**Prompt 1 (attach `hero_hygienist_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a calm healer of clean water. Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Rinsing: a plain undyed linen robe, a towel over one shoulder, simple sandals, a wooden staff with a small water-drop crystal.
Look 2, Minted: a white robe with mint-green trim and a green sash, a slender staff with a small blue crystal.
Look 3, current outfit: flowing white robe with sky-blue trim and a blue sash, sandals, slender staff topped with a floating blue water crystal trailing droplets (keep exactly as the attached reference)
Look 4, Pearlescent: layered white-and-blue robes strung with pearls, a silver circlet, a taller staff with a larger crystal and a ribbon of flowing water around it.
Look 5, Font of Purity: shimmering blue-and-silver robes with flowing water patterns, a moonstone diadem, a staff topped with a glowing crystal orb inside a swirling ring of water.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK (casting): stepping toward the left, staff thrust forward at an enemy on the left, with a bold combat flash: a big solid burst of pale light and sparkles bursting from the staff tip toward the enemy, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Carpenter

**Prompt 1 (attach `hero_carpenter_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a sturdy carpenter warrior. Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Apprentice's: a plain work shirt under a stained canvas apron, a cloth cap, a small wooden mallet.
Look 2, Joiner's: a canvas apron over a white shirt, leather work gloves, a tool pouch, a steel claw hammer.
Look 3, current outfit: brown canvas overalls over a white sleeveless shirt, red bandana, leather tool belt with chisels and a folding ruler, work boots, large iron framing hammer (keep exactly as the attached reference)
Look 4, Ironwood: reinforced leather work armor with riveted iron plates, an oak-plank shoulder guard, heavy gloves, a big iron-banded hammer.
Look 5, Worldframe: masterwork armor of carved oak and bronze, a short work cape, a huge ornate war hammer with gold inlay and softly glowing runes.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK: lunging to the left mid-swing, hammer slashing forward toward an enemy on the left, with a bold combat flash: a big solid white-and-pale-blue slash arc sweeping in front of the hammer, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Gardener

**Prompt 1 (attach `hero_gardener_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a nimble gardener ranger. Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Seedling: a plain cream shirt, rolled trousers, a wide straw hat, a small hand trowel used like a dagger.
Look 2, Sprout: a light green vest over a cream shirt, a soft cap with a sprout tucked in, a small curved pruning knife.
Look 3, current outfit: forest-green vest over cream shirt with rolled sleeves, tan breeches, brown boots, green feathered cap with a leaf, curved steel pruning sickle (keep exactly as the attached reference)
Look 4, Grovekeeper's: leaf-pattern leather armor, a hooded green cloak, vine bracers, a sickle with a carved wooden handle.
Look 5, Worldroot: armor of bark and leaves with small blooming flowers, a crown of branches and blossoms, a long flowing leaf cloak, a crescent sickle glowing soft green.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK: lunging to the left mid-swing, sickle slashing forward toward an enemy on the left, with a bold combat flash: a big solid white-and-pale-blue slash arc sweeping in front of the sickle, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Defender

**Prompt 1 (attach `hero_hearth_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a stalwart defender (the all-round Tank hero). Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Recruit: a quilted cloth tunic, a plank shield, a dull short sword.
Look 2, Watchman: studded leather armor, a round wooden shield with an iron rim, a short sword.
Look 3, current outfit: leather and chainmail, round wooden shield, short sword (keep exactly as the attached reference)
Look 4, Knight: steel half-plate over chainmail with a red tabard, a steel heater shield, an arming sword.
Look 5, Champion: ornate silver full plate with crimson trim and a crimson cape, a tall shield with a golden lion, a softly glowing broadsword.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK: lunging to the left mid-swing, sword and shield slashing forward toward an enemy on the left, with a bold combat flash: a big solid white-and-pale-blue slash arc sweeping in front of the sword, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Cleric

**Prompt 1 (attach `hero_upkeep_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a gentle robed cleric (the all-round Healer hero). Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Novice: a plain undyed robe with a rope belt, a walking stick with a fresh green sprig.
Look 2, Acolyte: simple moss-green robes with a hood down, a wooden staff with a small leaf.
Look 3, current outfit: moss-green robes, wooden staff topped by a small glowing leaf (keep exactly as the attached reference)
Look 4, Elder: layered green-and-white robes with gold leaf embroidery and a mantle, a staff topped with a glowing crystal flower.
Look 5, Saint: radiant white-and-gold vestments with leaf patterns, a laurel crown, a staff topped with a small glowing golden tree.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK (casting): stepping toward the left, staff thrust forward at an enemy on the left, with a bold combat flash: a big solid burst of pale light and sparkles bursting from the staff tip toward the enemy, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Adventurer

**Prompt 1 (attach `hero_craft_idle.png`):**

```
Make ONE wide image: the attached hero shown 5 times in a row, left to right, as 5 outfit upgrades of the same person. The hero is a rugged adventurer (the all-round DPS hero). Same face, hair, body proportions, height and pixel scale in all 5; only the outfit and gear change, and the face always stays visible.

Look 1, Drifter: a ragged shirt, a rope belt, patched trousers, a small hatchet.
Look 2, Traveler: a worn leather jerkin over a shirt, a satchel, a hand axe.
Look 3, current outfit: patched travel coat, hand axe (keep exactly as the attached reference)
Look 4, Ranger: fitted leather armor with a fur collar and bracers, a hooded half-cloak, a steel bearded axe.
Look 5, Warlord: ornate dark leather and gold armor, a flowing hooded cloak, a gleaming double-bladed axe engraved with runes.

Pose for all 5: idle battle stance facing left, weapon held ready, weight on back foot, exactly like the attached reference.

Layout: plain flat light gray background, one thin ground line, all feet on it, generous space between the 5 so nothing overlaps. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

**Prompt 2 (attach the lineup from prompt 1):**

```
Using the attached lineup, make ONE wide image: a grid of 12 sprites in 3 rows and 4 columns.

Columns, left to right: looks 1, 2, 4 and 5 from the lineup (skip the middle one, look 3). Same outfits, same face, same pixel scale.

Row 1, ATTACK: lunging to the left mid-swing, axe slashing forward toward an enemy on the left, with a bold combat flash: a big solid white-and-pale-blue slash arc sweeping in front of the axe, fully opaque, no soft glow haze.
Row 2, KNOCKED OUT: kneeling on one knee with head bowed, weapon resting on the ground, facing left.
Row 3, VICTORY: facing left, weapon raised high in triumph, big grin.
Every sprite in a row does the exact same pose.

Layout: plain flat light gray background, a thin ground line under each row, all feet in a row on that line. Generous space between all sprites so nothing overlaps a neighbor or crosses into another row. No labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```

## Father fix-up (attack flash)

**Attach the Father grid image you made last time:**

```
Redraw ONLY the top row of the attached grid (the 4 attack poses), same 4 outfits, same pose, same pixel scale and spacing, now with a bold combat flash: a big solid white-and-pale-blue slash arc sweeping in front of the sword, fully opaque, no soft glow haze. Plain flat light gray background, one thin ground line, no labels.

STYLE: crisp 16-bit console RPG battle sprite pixel art matching the attached reference, limited palette, dark outline, cel shading lit from the upper left. No blur, no shadows on the ground.
```
