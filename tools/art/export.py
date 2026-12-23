"""python export.py <folder of rendered PNGs> <public folder>   Writes the web-sized images."""
import os, sys
from PIL import Image
src, pub = sys.argv[1:3]; os.makedirs(f'{pub}/art', exist_ok=True)
def put(name, widths, plain=False):
    im = Image.open(f'{src}/{name}.png').convert('RGB')
    for w in widths: im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(f'{pub}/art/{name}{"" if plain else f"-{w}"}.webp', quality=84, method=6)
for n in 'marks houses airguard health jarvis titanic mr360 gym pos'.split(): put(n, (560, 900))
for n in 'step1 step2 step3 step4 step5'.split(): put(n, (1200,), True)
put('desk', (1100,), True); put('table', (2000,), True)
