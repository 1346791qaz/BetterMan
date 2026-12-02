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
