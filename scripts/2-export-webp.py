import fitz, json, os, io
from PIL import Image
d = fitz.open('/tmp/manual.pdf')
meta = json.load(open('/tmp/crops/meta.json'))
keep = """p19-1 p22-1 p23-1 p23-2 p23-3 p23-4 p24-1 p24-2 p25-1 p25-2 p27-1 p30-1 p31-1 p31-2 p32-1 p32-2 p33-1
p38-2 p38-3 p39-1 p39-2 p39-3 p39-4 p40-1 p40-2 p40-3 p40-4 p40-5 p41-1 p41-2 p41-3 p42-1 p42-2 p42-3 p42-4
p43-1 p43-2 p43-3 p43-4 p43-6 p44-1 p44-2 p44-3 p45-1 p45-2 p46-1 p46-2 p46-3 p46-4 p48-1 p49-1 p55-1
p62-2 p62-3 p63-1 p63-2 p63-3 p64-1 p65-1 p65-2 p66-1 p67-1 p67-2 p67-3 p68-1 p69-2 p70-1 p70-2 p70-3
p72-1 p72-2 p72-3 p73-1 p74-1 p74-2 p74-3 p75-1 p75-2 p75-3 p75-4 p76-1 p76-2 p76-3 p77-1""".split()
out = '/Users/ivanvg/Dev/hero-manual/public/img'; os.makedirs(out, exist_ok=True)
def save(pix, name):
    im = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
    im.thumbnail((1000, 1000)); im.save(f'{out}/{name}.webp', 'WEBP', quality=72)
for n in keep:
    pn = int(n[1:].split('-')[0]); save(d[pn-1].get_pixmap(clip=fitz.Rect(meta[n]), matrix=fitz.Matrix(3,3)), n)
# spark plug: widen to include gap dimension
r = fitz.Rect(meta['p69-1']); r.x1 = min(r.x1 + 70, d[68].rect.x1)
save(d[68].get_pixmap(clip=r, matrix=fitz.Matrix(3,3)), 'p69-1')
for pn in (16, 17, 18, 20):
    save(d[pn-1].get_pixmap(matrix=fitz.Matrix(2.5,2.5)), f'page{pn}')
print(len(os.listdir(out)), sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out))//1024, 'KB')
