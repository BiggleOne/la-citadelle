"""Compare deux dossiers de captures (PNG pixel à pixel, PDF page par page rendue).
python _tests/comparer-pixel.py <dossier A> <dossier B> [dossier des différences]
Sortie : liste des écrans qui diffèrent, avec la zone et le nombre de pixels changés. Code 1 s'il y a une différence."""
import sys
from pathlib import Path
from PIL import Image, ImageChops

a, b = Path(sys.argv[1]), Path(sys.argv[2])
diff_dir = Path(sys.argv[3]) if len(sys.argv) > 3 else None
if diff_dir:
    diff_dir.mkdir(parents=True, exist_ok=True)


def images(f):
    if f.suffix == '.png':
        return [Image.open(f).convert('RGB')]
    import fitz  # PyMuPDF
    d = fitz.open(f)
    out = []
    for pg in d:
        pm = pg.get_pixmap(dpi=60)
        out.append(Image.frombytes('RGB', (pm.width, pm.height), pm.samples))
    return out


ecarts = 0
for fa in sorted(a.iterdir()):
    if fa.suffix not in ('.png', '.pdf'):
        continue
    fb = b / fa.name
    if not fb.exists():
        print('ABSENT  ', fa.name)
        ecarts += 1
        continue
    ia, ib = images(fa), images(fb)
    if len(ia) != len(ib):
        print('PAGES   ', fa.name, len(ia), '->', len(ib))
        ecarts += 1
        continue
    for k, (x, y) in enumerate(zip(ia, ib)):
        if x.size != y.size:
            print('TAILLE  ', fa.name, x.size, '->', y.size)
            ecarts += 1
            continue
        d = ImageChops.difference(x, y)
        box = d.getbbox()
        if box:
            n = sum(1 for p in d.getdata() if max(p) > 24)
            if n == 0:
                continue  # différences d'anticrénelage seulement
            print(f'DIFFÈRE  {fa.name} p{k + 1} zone {box} : {n} pixels')
            ecarts += 1
            if diff_dir:
                Image.blend(x, Image.new('RGB', x.size, (255, 0, 0)), 0.0).save(diff_dir / f'{fa.stem}-avant.png')
                y.save(diff_dir / f'{fa.stem}-apres.png')
print(f'{ecarts} écart(s) sur {len([f for f in a.iterdir() if f.suffix in (".png", ".pdf")])} fichiers')
sys.exit(1 if ecarts else 0)
