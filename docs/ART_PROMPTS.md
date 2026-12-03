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
