#!/usr/bin/env python3
"""
Builds the game's pixel art into public/art/ (run by hand when art changes; output is committed).

Sources (both openly licensed; see public/art/CREDITS.md, generated here):
  - Heroes: Liberated Pixel Cup (LPC) layers via the Universal LPC Spritesheet Character Generator
    (CC-BY-SA 3.0 / GPL 3.0 and compatible). Layers are composited into one battle sheet per outfit.
  - Monsters, battle backgrounds and effects: "Main art from Monster RPG 2" by Nooskewl, re-licensed CC0
    on OpenGameArt.

Usage: python3 scripts/build_art.py <cache-dir> <monster-rpg-2-combat_media-dir> <monster-rpg-2-combat_bgs-dir>
"""
import csv, json, os, sys, urllib.request
from PIL import Image

CACHE, MON_DIR, BG_DIR = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
LPC_RAW = 'https://raw.githubusercontent.com/sanderfrenken/Universal-LPC-Spritesheet-Character-Generator/master'
F = 64  # LPC frame size
C = 192  # output cell: room for oversize weapon swings

# Rows of the LPC universal sheet we keep (left-facing: the party stands on the right and faces left).
# name -> (row in source sheet, frame count)
ANIMS = {
    'idle': (9, 1),  # first walk frame: every clothing layer has the base rows
    'walk': (9, 9),
    'slash': (13, 6),
    'cast': (1, 7),
    'thrust': (5, 8),
    'hurt': (20, 6),
}
ROW_ORDER = list(ANIMS)

# Outfits: layers bottom to top. Paths are relative to spritesheets/.
BASE = ['body/bodies/male/light.png']
HEAD = ['head/heads/human/male/light.png']
# A layer is either a universal-sheet path, or (anim, path, frame_size) for an oversize attack sheet.
SWORD_BG = ['weapon/sword/arming/universal/bg/steel.png', ('slash', 'weapon/sword/arming/attack_slash/bg/steel.png', 128)]
SWORD_FG = ['weapon/sword/arming/universal/fg/steel.png', ('slash', 'weapon/sword/arming/attack_slash/fg/steel.png', 128)]
def staff(kind, color):
    return ([f'weapon/magic/{kind}/universal/background/{color}.png', ('thrust', f'weapon/magic/{kind}/thrust/background/{color}.png', 192)],
            [f'weapon/magic/{kind}/universal/foreground/{color}.png', ('thrust', f'weapon/magic/{kind}/thrust/foreground/{color}.png', 192)])
GNARLED = staff('gnarled', 'brass')
CRYSTAL = staff('crystal', 'blue')
OUTFITS = {
    'vowkeeper': SWORD_BG + BASE + ['feet/shoes/male/black.png', 'legs/formal/male/black.png', 'torso/clothes/longsleeve/formal/male/white.png',
                  'torso/waist/belt_leather/male/charcoal.png'] + HEAD + ['hair/parted3/adult/dark_brown.png'] + SWORD_FG,
    'guardian': ['shield/heater/original/trim/bg/steel.png'] + SWORD_BG + BASE + ['feet/boots/male/brown.png', 'legs/armour/plate/male/steel.png',
                 'torso/armour/plate/male/steel.png', 'arms/armour/plate/male/steel.png'] + HEAD + ['hair/buzzcut/adult/dark_brown.png',
                 'hat/helmet/nasal/adult/steel.png'] + SWORD_FG + ['shield/heater/original/trim/fg/steel.png'],
    'purifier': GNARLED[0] + BASE + ['feet/shoes/male/brown.png', 'legs/pants/male/charcoal.png',
                 'torso/clothes/shortsleeve/shortsleeve/male/gray.png', 'torso/aprons/apron/male/blue.png'] + HEAD +
                ['hair/flat_top_fade/adult/black.png', 'hat/cloth/bandana2/adult/blue.png'] + GNARLED[1],
    'wellspring': CRYSTAL[0] + BASE + ['feet/sandals/male/brown.png', 'legs/pants/male/white.png',
                   'torso/clothes/longsleeve/laced/male/white.png', 'torso/waist/sash/male/blue.png'] + HEAD +
                  ['hair/swoop_side/adult/blonde.png'] + CRYSTAL[1],
    'woodwright': SWORD_BG + BASE + ['feet/boots/male/brown.png', 'legs/pants/male/brown.png', 'torso/clothes/sleeveless/sleeveless/male/white.png',
                   'torso/aprons/overalls/male/brown.png'] + HEAD + ['hair/curly_short/adult/chestnut.png', 'hat/cloth/bandana/adult/red.png'] + SWORD_FG,
    'verdant': SWORD_BG + BASE + ['feet/boots/male/brown.png', 'legs/pants/male/tan.png', 'torso/clothes/longsleeve/longsleeve/male/white.png',
                'torso/clothes/vest/male/forest.png'] + HEAD + ['hair/natural/adult/chestnut.png', 'hat/cloth/feather_cap/adult/forest.png'] + SWORD_FG,
}

# Monsters: our name -> (source file, flip so it faces right toward the party)
MONSTERS = {
    'mossback_toad': ('Toad', True), 'bramble_cub': ('Cub', True), 'briar_coyote': ('Coyote', True),
    'thistle_wasp': ('Wasp', True), 'puffcap': ('Fungus', True), 'thistle_sprite': ('Bud', True),
    'burrow_brute': ('Beast', True), 'thornmaw_treant': ('Treant', True), 'lantern_eater': ('Chomper', True),
}
BACKGROUNDS = ['grass', 'jungle', 'sand', 'water', 'volcano', 'underground', 'moon', 'mountains']
EFFECTS = ['swoosh1', 'Cure2', 'fire1', 'puff', 'Ice3', 'bolt1_6']


def fetch(path):
    local = os.path.join(CACHE, path)
    if not os.path.exists(local):
        os.makedirs(os.path.dirname(local), exist_ok=True)
        url = f'{LPC_RAW}/spritesheets/{path}'
        with urllib.request.urlopen(url, timeout=60) as r, open(local, 'wb') as f:
            f.write(r.read())
    return Image.open(local).convert('RGBA')


def build_hero(key, layers):
    cols = max(n for _, n in ANIMS.values())
    out = Image.new('RGBA', (cols * C, len(ANIMS) * C), (0, 0, 0, 0))
    for layer in layers:
        if isinstance(layer, tuple):  # oversize attack sheet: rows are up, left, down, right
            anim, path, size = layer
            img = fetch(path)
            i = ROW_ORDER.index(anim)
            n = ANIMS[anim][1]
            off = (C - size) // 2
            for c in range(n):
                fr = img.crop((c * size, size, (c + 1) * size, 2 * size))
                out.alpha_composite(fr, (c * C + off, i * C + off))
            continue
        img = fetch(layer)
        for i, name in enumerate(ROW_ORDER):
            row, n = ANIMS[name]
            if (row + 1) * F > img.height:
                continue  # this layer has no frames for this animation
            for c in range(n):
                fr = img.crop((c * F, row * F, (c + 1) * F, (row + 1) * F))
                out.alpha_composite(fr, (c * C + (C - F) // 2, i * C + (C - F) // 2))
    out.save(os.path.join(OUT, 'heroes', f'{key}.png'), optimize=True)


def read_xml_rects(path):
    """Tiny parser for Monster RPG 2 animation XML: returns {anim: (x, y, w, h, frames)}."""
    import re
    rects = {}
    if not os.path.exists(path):
        return rects
    s = open(path).read()
    for m in re.finditer(r'<(\w+)>\s*<x>(\d+)</x>\s*<y>(\d+)</y>\s*<width>(\d+)</width>\s*<height>(\d+)</height>\s*<frames>(\d+)</frames>', s):
        rects[m.group(1)] = tuple(int(m.group(i)) for i in range(2, 7))
    return rects


def build_monster(key, src, flip):
    img = Image.open(os.path.join(MON_DIR, f'{src}.png')).convert('RGBA')
    rects = read_xml_rects(os.path.join(MON_DIR, f'{src}.png.xml'))
    stand = rects.get('stand') or rects.get('normal') or (0, 0, img.width, img.height, 1)
    attack = rects.get('attack')
    x, y, w, h, _ = stand
    frames = [img.crop((x, y, x + w, y + h))]
    if attack:
        ax, ay, aw, ah, _ = attack
        frames.append(img.crop((ax, ay, ax + aw, ay + ah)))
    fw, fh = max(f.width for f in frames), max(f.height for f in frames)
    sheet = Image.new('RGBA', (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        if flip:
            f = f.transpose(Image.FLIP_LEFT_RIGHT)
        sheet.alpha_composite(f, (i * fw + (fw - f.width) // 2, fh - f.height))
    sheet.save(os.path.join(OUT, 'monsters', f'{key}.png'), optimize=True)
    return {'w': fw, 'h': fh, 'frames': len(frames), 'source': src}


def lpc_credits(used):
    rows = list(csv.reader(open(os.path.join(CACHE, 'CREDITS.csv'), encoding='utf-8', errors='ignore')))
    head, rows = rows[0], rows[1:]
    out = []
    for layer in sorted(used):
        best = None
        for r in rows:
            if r and r[0] and layer.startswith(r[0].rstrip('/') + '/') and (best is None or len(r[0]) > len(best[0])):
                best = r
        if best:
            urls = [u for u in best[4:19] if u]
            out.append(f'- `{layer}`: {best[2]}. License: {best[3]}. {" ".join(urls[:3])}')
        else:
            out.append(f'- `{layer}`: see the LPC generator CREDITS.csv')
    return out


def main():
    for d in ('heroes', 'monsters', 'bg', 'fx'):
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
    used = set()
    for key, layers in OUTFITS.items():
        build_hero(key, layers)
        used.update(l if isinstance(l, str) else l[1] for l in layers)
    meta = {'frame': C, 'body': F, 'anims': {k: {'row': i, 'frames': ANIMS[k][1]} for i, k in enumerate(ROW_ORDER)}, 'heroes': list(OUTFITS), 'monsters': {}}
    for key, (src, flip) in MONSTERS.items():
        meta['monsters'][key] = build_monster(key, src, flip)
    for b in BACKGROUNDS:
        Image.open(os.path.join(BG_DIR, f'{b}.png')).convert('RGBA').save(os.path.join(OUT, 'bg', f'{b}.png'), optimize=True)
    meta['fx'] = {}
    for e in EFFECTS:
        img = Image.open(os.path.join(MON_DIR, f'{e}.png')).convert('RGBA')
        img.save(os.path.join(OUT, 'fx', f'{e}.png'), optimize=True)
        rects = read_xml_rects(os.path.join(MON_DIR, f'{e}.png.xml'))
        r = next(iter(rects.values()), None)
        meta['fx'][e] = {'w': r[2] if r else img.width, 'h': r[3] if r else img.height, 'frames': r[4] if r else 1}
    json.dump(meta, open(os.path.join(os.path.dirname(__file__), '..', 'src', 'art', 'meta.json'), 'w'), indent=1)

    lines = ['# Art credits', '',
             'BetterMan uses openly licensed pixel art. Thank you to these artists.', '',
             '## Heroes: Liberated Pixel Cup (LPC)', '',
             'Composited from layers of the [Universal LPC Spritesheet Character Generator](https://github.com/sanderfrenken/Universal-LPC-Spritesheet-Character-Generator).',
             'Licensed CC-BY-SA 3.0 and GPL 3.0 (some layers also OGA-BY / CC-BY). The composited hero sheets in `heroes/` are shared under the same terms.', '']
    lines += lpc_credits(used)
    lines += ['', '## Monsters, battle backgrounds and effects: Monster RPG 2', '',
              'From [Main art from Monster RPG 2](https://opengameart.org/content/main-art-from-monster-rpg-2) by Nooskewl Games, submitted by troutsneeze and re-licensed CC0.',
              'Monster sprites were cropped and mirrored. Thank you, Nooskewl.', '']
    for key, m in meta['monsters'].items():
        lines.append(f'- `monsters/{key}.png` from `{m["source"]}`')
    open(os.path.join(OUT, 'CREDITS.md'), 'w').write('\n'.join(lines) + '\n')
    print('heroes', len(OUTFITS), 'monsters', len(MONSTERS), 'bg', len(BACKGROUNDS), 'fx', len(EFFECTS))


main()
