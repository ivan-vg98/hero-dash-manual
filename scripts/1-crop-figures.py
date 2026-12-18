import fitz, json, os
from PIL import Image, ImageDraw
d = fitz.open('/tmp/manual.pdf')
pages = [16,17,18,19,20,21,22,23,24,25,27,28,30,31,32,33,37,38,39,40,41,42,43,44,45,46,48,49,55,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77]
out = '/tmp/crops'; os.makedirs(out, exist_ok=True)
meta = {}
PAD = 4
for pn in pages:
    p = d[pn-1]
    rects = []
    for info in p.get_image_info():
        r = fitz.Rect(info['bbox']) & p.rect
        if r.width < 25 or r.height < 25: continue
        if r.width > p.rect.width*0.95 and r.height > p.rect.height*0.95: continue  # background
        rects.append(r)
    # merge overlapping
    merged = True
    while merged:
        merged = False
        for i in range(len(rects)):
            for j in range(i+1, len(rects)):
                if rects[i].intersects(rects[j]):
                    rects[i] |= rects[j]; rects.pop(j); merged = True; break
            if merged: break
    rects.sort(key=lambda r: (round(r.y0/40), r.x0))
    for k, r in enumerate(rects):
        r = (r + (-PAD,-PAD,PAD,PAD)) & p.rect
        pix = p.get_pixmap(clip=r, matrix=fitz.Matrix(3,3))
        name = f'p{pn}-{k+1}'
        pix.save(f'{out}/{name}.png')
        meta[name] = [round(x) for x in r]
json.dump(meta, open('/tmp/crops/meta.json','w'), indent=0)
print(len(meta))
# contact sheets
names = list(meta)
TH = 150
for s in range(0, len(names), 30):
    chunk = names[s:s+30]; cols = 6
    sheet = Image.new('RGB', (cols*TH, ((len(chunk)+cols-1)//cols)*(TH+14)), 'white')
    dr = ImageDraw.Draw(sheet)
    for i, n in enumerate(chunk):
        im = Image.open(f'{out}/{n}.png'); im.thumbnail((TH-6, TH-6))
        x, y = (i%cols)*TH, (i//cols)*(TH+14)
        sheet.paste(im, (x+3, y+14)); dr.text((x+3, y+1), n, fill='red')
    sheet.save(f'/tmp/sheet{s//30}.png')
    print(f'/tmp/sheet{s//30}.png')
