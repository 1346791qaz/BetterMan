#!/usr/bin/env python3
"""
Ingests the generated art pack (heroes, monsters, backgrounds) into public/art/v2/ for the battle screen.

For every sprite:
  1. Hard alpha (no soft halos) and removal of stray fragments: connected pieces that touch the image
     edge (slivers of neighbouring sprites) or are tiny specks.
  2. Crop to content and scale to a target pixel height on a true pixel grid. A hero's poses all share
     the scale of its idle pose so they line up.
  3. Palette capped (adaptive, 40 colours) so everything reads as one pixel-art set.
Backgrounds are scaled to 256 px and quantized the same way.

Usage: python3 scripts/ingest_art.py <art-pack-dir>
       python3 scripts/ingest_art.py <art-pack-dir> --icons-only   (icons only, merged into the existing manifest)
       python3 scripts/ingest_art.py <art-pack-dir> --looks        (hero tier looks hero_<key>_t<n>_<pose>.png, merged)
"""
import json, os, sys
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'public', 'art', 'v2')

HEROES = ['husband', 'father', 'janitor', 'hygienist', 'carpenter', 'gardener', 'hearth', 'upkeep', 'craft']
HERO_IDLE_H = 60  # display height in CSS pixels at 1x (shown at 2x)
# Sprites are stored at RES x their 1x size and drawn smoothly, so the painted detail survives on phone screens.
# The manifest keeps 1x sizes, so layout is unchanged.
RES = 3
MONSTERS = {  # key -> pixel height at 1x, by size class (optional: until a file exists the game borrows a tinted sprite)
    'thistle_wasp': 38,
    'mossback_toad': 56,
    'puffcap': 44,
    'acorn_imp': 38,
    'bramble_cub': 56,
    'dewdrop_slime': 44,
    'briar_coyote': 44,
    'bramble_crow': 44,
    'thistle_sprite': 44,
    'hedge_boar': 56,
    'root_snapper': 56,
    'lantern_eater': 56,
    'thistle_queen': 72,
    'old_mossback': 72,
    'briar_alpha': 72,
    'burrow_brute': 72,
    'thornmaw_treant': 98,
    'sand_skitter': 38,
    'glasscrab': 56,
    'brine_wisp': 44,
    'tidecaller_gull': 44,
    'urchin_roller': 56,
    'kelp_strangler': 44,
    'salt_sprite': 44,
    'tidepool_eel': 44,
    'pearl_oyster': 44,
    'hermit_knight': 56,
    'driftwood_mimic': 56,
    'reef_siren': 44,
    'saltshell_matriarch': 72,
    'stormbeak': 72,
    'barnacle_golem': 72,
    'anchor_wraith': 72,
    'drowned_bellringer': 98,
    'ember_beetle': 38,
    'pebble_golem': 38,
    'cinderling': 44,
    'soot_bat': 44,
    'rockjaw_mole': 56,
    'ash_wraith': 44,
    'clinker_turtle': 56,
    'slagback_lizard': 56,
    'magma_slug': 44,
    'pickaxe_ghoul': 44,
    'bellows_imp': 44,
    'runaway_minecart': 56,
    'crucible_hound': 72,
    'foreman_golem': 72,
    'slagmother': 72,
    'overseer': 72,
    'magmaw': 98,
    'dreamcap': 38,
    'gloam_moth': 38,
    'wisp_lantern': 44,
    'hush_owl': 44,
    'mirewood_spider': 44,
    'gloam_wolf': 44,
    'hollow_stag': 56,
    'mossguard': 56,
    'bog_lurker': 56,
    'widow_vine': 44,
    'candle_wraith': 44,
    'lullaby_shade': 44,
    'mother_of_moths': 72,
    'hollow_king': 72,
    'sleepless_knight': 72,
    'granny_bogwort': 72,
    'night_gardener': 98,
    'glass_mite': 38,
    'shardwing': 44,
    'crown_shard': 38,
    'echo_of_regret': 44,
    'prism_hound': 44,
    'null_wisp': 44,
    'voidglass_sentinel': 56,
    'doubt_shade': 44,
    'rift_stalker': 44,
    'mirror_knight': 56,
    'shard_seraph': 44,
    'star_eater': 56,
    'prism_colossus': 72,
    'gate_warden': 72,
    'unmade_archivist': 72,
    'last_herald': 72,
    'fractured_sovereign': 98,
}
FLIP = set()  # round 4 art all faces right
# Victory poses were drawn at slightly different sizes; nudge them to match the idle pose (judged by eye).
POSE_FIX = {('carpenter', 'victory'): 1.16, ('gardener', 'victory'): 1.16, ('hearth', 'victory'): 1.18,
            ('craft', 'victory'): 1.18, ('hygienist', 'victory'): 0.88, ('janitor', 'victory'): 1.04, ('upkeep', 'victory'): 1.08}  # drawn facing left; monsters must face right
BACKGROUNDS = ['briarhollow', 'saltglass_shore', 'ashen_quarry', 'gloamwood', 'shattered_spire']


def clean(img, strict=False):
    """Hard alpha + keep only components that don't touch the border and aren't specks."""
    img = img.convert('RGBA')
    w, h = img.size
    a = img.getchannel('A').point(lambda v: 255 if v > 96 else 0)
    px = a.load()
    seen = bytearray(w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y] and not seen[y * w + x]:
                stack = [(x, y)]
                seen[y * w + x] = 1
                pts, edge = [], False
                m = max(14, round(min(w, h) * 0.062))  # sprites were cut from sheets with a small margin
                while stack:
                    cx, cy = stack.pop()
                    pts.append((cx, cy))
                    if cx < m or cy < m or cx >= w - m or cy >= h - m:
                        edge = True
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and not seen[ny * w + nx]:
                            seen[ny * w + nx] = 1
                            stack.append((nx, ny))
                comps.append((pts, edge))
    if not comps:
        return img
    main = max(comps, key=lambda c: len(c[0]))[0]
    biggest = len(main)
    mx0, mx1 = min(x for x, _ in main), max(x for x, _ in main)
    my0, my1 = min(y for _, y in main), max(y for _, y in main)
    padx, pady = (mx1 - mx0) * 0.15, (my1 - my0) * 0.15
    keep = Image.new('L', (w, h), 0)
    kp = keep.load()
    for pts, edge in comps:
        cx = sum(x for x, _ in pts) / len(pts)
        cy = sum(y for _, y in pts) / len(pts)
        near = mx0 - padx <= cx <= mx1 + padx and my0 - pady <= cy <= my1 + pady
        # keep the body, plus attached-looking pieces (weapon arcs, wings) near it; drop slivers and specks
        if len(pts) == biggest or (not edge and near and len(pts) >= max(40, biggest * (0.05 if strict else 0.012))):
            for x, y in pts:
                kp[x, y] = 255
    img.putalpha(keep)
    return img


def fit(img, scale):
    """Crop and scale to RES x the 1x size. Smooth (Lanczos) with full colour and soft edges; no palette crush."""
    bbox = img.getchannel('A').getbbox()
    img = img.crop(bbox)
    w, h = max(1, round(img.width * scale * RES)), max(1, round(img.height * scale * RES))
    if (w, h) != img.size:
        img = img.resize((w, h), Image.LANCZOS)
    a = img.getchannel('A').point(lambda v: 0 if v < 24 else v)
    img.putalpha(a)
    return img


def fit_pixel(img, scale):
    bbox = img.getchannel('A').getbbox()
    img = img.crop(bbox)
    w, h = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    # Premultiplied box downscale, then hard alpha.
    small = img.resize((w, h), Image.BOX)
    a = small.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    rgb = small.convert('RGB')
    q = rgb.quantize(colors=40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    out = q.convert('RGBA')
    out.putalpha(a)
    return out


def save(img, *parts, res=1):
    p = os.path.join(OUT, *parts)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    w, h = img.size
    if img.mode == 'RGBA':  # 256-colour palette with alpha: near-lossless, a fraction of the size
        img = img.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    img.save(p, optimize=True)
    return {'w': round(w / res), 'h': round(h / res)}


def icons(meta):
    # UI icons (optional): crates, job emblems, gear (by slot or by catalog kind), weapons by theme, materials, gathering nodes.
    for f in sorted(os.listdir(SRC)):
        kind = f.split('_')[0]
        if kind not in ('crate', 'emblem', 'gear', 'weapon', 'mat', 'node') or not f.endswith('.png'):
            continue
        key = f[len(kind) + 1:-4]
        size = 2 * (128 if f == 'crate_open_burst.png' else 96 if kind in ('crate', 'node') else 64)  # 2x for sharp phone screens
        img = Image.open(os.path.join(SRC, f)).convert('RGBA')
        img = img.crop(img.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        side = max(img.size)
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
        out = sq.resize((size, size), Image.LANCZOS)
        out.putalpha(out.getchannel('A').point(lambda v: 0 if v < 24 else v))
        save(out, 'icons', kind, f'{key}.png')
        keys = meta['icons'].setdefault(kind, [])
        if key not in keys:
            keys.append(key)


MANIFEST = os.path.join(ROOT, 'src', 'art', 'v2.json')


def padded(path, pad=48):
    img = Image.open(path).convert('RGBA')
    out = Image.new('RGBA', (img.width + 2 * pad, img.height + 2 * pad), (0, 0, 0, 0))
    out.paste(img, (pad, pad))
    return out


def looks(meta):
    """Tier looks. Every look of a hero shares one scale, taken from its look-3 idle (the original outfit) when the
    pack has it, so a crown or plume adds height instead of shrinking the hero. Look 3 itself is not saved: the
    original sprite is look 3."""
    import re
    files = [f for f in sorted(os.listdir(SRC)) if re.fullmatch(r'hero_[a-z]+_t[1-5]_(idle|attack|cast|down|victory)\.png', f)]
    for key in sorted({f.split('_')[1] for f in files}):
        ref = os.path.join(SRC, f'hero_{key}_t3_idle.png')
        if not os.path.exists(ref):
            ref = next(os.path.join(SRC, f) for f in files if f.startswith(f'hero_{key}_') and f.endswith('_idle.png'))
        rb = clean(padded(ref)).getchannel('A').getbbox()
        scale = HERO_IDLE_H / (rb[3] - rb[1])
        # Poses drawn in a different image may be at another size: scale.json maps a file to how much larger it is.
        sizes = json.load(open(os.path.join(SRC, 'scale.json'))) if os.path.exists(os.path.join(SRC, 'scale.json')) else {}
        for f in files:
            _, k, t, pose = f[:-4].split('_')
            if k != key or t == 't3':
                continue
            pose = 'attack' if pose == 'cast' else pose
            meta['heroes'].setdefault(f'{key}_{t}', {})[pose] = save(fit(clean(padded(os.path.join(SRC, f))), scale / sizes.get(f, 1)), 'heroes', f'{key}_{t}_{pose}.png', res=RES)


def main():
    if '--looks' in sys.argv:
        meta = json.load(open(MANIFEST))
        looks(meta)
        json.dump(meta, open(MANIFEST, 'w'), indent=1)
        print({k: list(v) for k, v in meta['heroes'].items() if '_t' in k})
        return
    if '--icons-only' in sys.argv:
        meta = json.load(open(MANIFEST))
        meta.setdefault('icons', {})
        icons(meta)
        json.dump(meta, open(MANIFEST, 'w'), indent=1)
        print(json.dumps({k: len(v) for k, v in meta['icons'].items()}))
        return
    meta = {'heroes': {}, 'monsters': {}, 'bg': {}, 'travellers': {}}
    for key in HEROES:
        idle = clean(Image.open(os.path.join(SRC, f'hero_{key}_idle.png')))
        ib = idle.getchannel('A').getbbox()
        scale = HERO_IDLE_H / (ib[3] - ib[1])
        poses = {}
        for pose in ('idle', 'attack', 'cast', 'down', 'victory'):
            f = os.path.join(SRC, f'hero_{key}_{pose}.png')
            if not os.path.exists(f):
                continue
            img = idle if pose == 'idle' else clean(Image.open(f))
            # Big originals (e.g. 1254 px) are drawn at a different size: normalise via their own content height.
            if pose != 'idle' and img.size != Image.open(os.path.join(SRC, f'hero_{key}_idle.png')).size:
                s = img.size[0] / Image.open(os.path.join(SRC, f'hero_{key}_idle.png')).size[0]
                img = img.resize((round(img.width / s), round(img.height / s)), Image.LANCZOS)
            poses['attack' if pose == 'cast' else pose] = save(fit(img, scale * POSE_FIX.get((key, pose), 1)), 'heroes', f'{key}_{"attack" if pose == "cast" else pose}.png', res=RES)
        meta['heroes'][key] = poses
    for key, target in MONSTERS.items():
        if not os.path.exists(os.path.join(SRC, f'monster_{key}.png')):
            continue
        img = clean(Image.open(os.path.join(SRC, f'monster_{key}.png')), strict=True)
        if key in FLIP:
            img = img.transpose(Image.FLIP_LEFT_RIGHT)
        b = img.getchannel('A').getbbox()
        meta['monsters'][key] = save(fit(img, target / (b[3] - b[1])), 'monsters', f'{key}.png', res=RES)
    for key in BACKGROUNDS:
        img = Image.open(os.path.join(SRC, f'bg_{key}.png')).convert('RGB').resize((256, 256), Image.BOX)
        img = img.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
        meta['bg'][key] = save(img, 'bg', f'{key}.png')
    for f in sorted(os.listdir(SRC)):
        if not (f.startswith('traveller_') and f.endswith('.png')):
            continue
        # Portraits come framed: crop to content and shave the frame line on the edges.
        img = Image.open(os.path.join(SRC, f)).convert('RGBA')
        x0, y0, x1, y1 = img.getchannel('A').point(lambda v: 255 if v > 96 else 0).getbbox()
        img = img.crop((x0 + 1, y0, x1 - 2, y1))
        meta['travellers'][f[len('traveller_'):-4]] = save(img, 'travellers', f[len('traveller_'):])
    meta['icons'] = {}
    icons(meta)
    json.dump(meta, open(os.path.join(ROOT, 'src', 'art', 'v2.json'), 'w'), indent=1)
    print(json.dumps({k: len(v) for k, v in meta.items()}))


main()
