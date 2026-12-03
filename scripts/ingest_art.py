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
"""
import json, os, sys
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'public', 'art', 'v2')

HEROES = ['husband', 'father', 'janitor', 'hygienist', 'carpenter', 'gardener', 'hearth', 'upkeep', 'craft']
HERO_IDLE_H = 60  # pixels tall at 1x (shown at 2x)
MONSTERS = {  # key -> pixel height at 1x
    'mossback_toad': 46, 'bramble_cub': 40, 'briar_coyote': 46, 'thistle_wasp': 40, 'puffcap': 40,
    'thistle_sprite': 42, 'lantern_eater': 54, 'burrow_brute': 66, 'thornmaw_treant': 96,
    # Later zones (optional: until a file exists the game borrows a tinted sprite)
    'glasscrab': 40, 'brine_wisp': 40, 'tidecaller_gull': 42, 'kelp_strangler': 50, 'barnacle_golem': 68, 'drowned_bellringer': 96,
    'cinderling': 38, 'rockjaw_mole': 44, 'slagback_lizard': 44, 'ash_wraith': 50, 'foreman_golem': 70, 'magmaw': 96,
    'gloam_moth': 42, 'hollow_stag': 68, 'mirewood_spider': 42, 'wisp_lantern': 44, 'sleepless_knight': 70, 'night_gardener': 98,
    'voidglass_sentinel': 54, 'shardwing': 42, 'echo_of_regret': 50, 'prism_hound': 46, 'unmade_archivist': 70, 'fractured_sovereign': 100,
}
FLIP = {'hollow_stag'}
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


def save(img, *parts):
    p = os.path.join(OUT, *parts)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p, optimize=True)
    return {'w': img.width, 'h': img.height}


def main():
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
            poses['attack' if pose == 'cast' else pose] = save(fit(img, scale * POSE_FIX.get((key, pose), 1)), 'heroes', f'{key}_{"attack" if pose == "cast" else pose}.png')
        meta['heroes'][key] = poses
    for key, target in MONSTERS.items():
        if not os.path.exists(os.path.join(SRC, f'monster_{key}.png')):
            continue
        img = clean(Image.open(os.path.join(SRC, f'monster_{key}.png')), strict=True)
        if key in FLIP:
            img = img.transpose(Image.FLIP_LEFT_RIGHT)
        b = img.getchannel('A').getbbox()
        meta['monsters'][key] = save(fit(img, target / (b[3] - b[1])), 'monsters', f'{key}.png')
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
    # UI icons from the polish pack (optional): crates, job emblems, gear by slot, weapons by theme, materials.
    meta['icons'] = {}
    for f in sorted(os.listdir(SRC)):
        kind = f.split('_')[0]
        if kind not in ('crate', 'emblem', 'gear', 'weapon', 'mat') or not f.endswith('.png'):
            continue
        key = f[len(kind) + 1:-4]
        size = 128 if f == 'crate_open_burst.png' else 96 if kind == 'crate' else 64
        img = Image.open(os.path.join(SRC, f)).convert('RGBA')
        img = img.crop(img.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        side = max(img.size)
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
        out = sq.resize((size, size), Image.LANCZOS)
        if f != 'crate_open_burst.png':
            out.putalpha(out.getchannel('A').point(lambda v: 255 if v > 100 else 0))
        save(out, 'icons', kind, f'{key}.png')
        meta['icons'].setdefault(kind, []).append(key)
    json.dump(meta, open(os.path.join(ROOT, 'src', 'art', 'v2.json'), 'w'), indent=1)
    print(json.dumps({k: len(v) for k, v in meta.items()}))


main()
