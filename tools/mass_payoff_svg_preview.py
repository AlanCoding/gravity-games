"""Render the actual runtime SVG variants locally. Requires ImageMagick and Pillow.
Run `npx vite-node tools/mass_payoff_assets.ts` first. No network/API calls.
"""
from pathlib import Path
import json
import subprocess
import tempfile
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
local = root / '.cache/mass-payoff-svg'
out = root / 'planning/mass-payoff/previews'
out.mkdir(parents=True, exist_ok=True)
gallery = json.loads((local / 'gallery.json').read_text())
font_path = subprocess.check_output(['fc-match', '-f', '%{file}', 'sans-serif'], text=True).strip()
font = lambda size: ImageFont.truetype(font_path, size)
lookup = {(row['entity'], row['id']): row for row in gallery}
examples = [('item', id) for id in ['starbarge','robot','broken-robot','internet-satellite','solar-array','nitrogen-gas','oxygen-gas','hydrogen-gas','liquid-oxygen','aluminum-slag','anorthite','electronics','refinery','plasma-arc-plant','mass-driver','scoop-diver','standard-habitat','person','hibernating-person','food','service-trash','earth-economy','landfill-trash','service-robot']]
examples += [('location', id) for id in ['earth','earth-atmosphere','moon-pole','mars','bennu','saturn-orbit']]
with tempfile.TemporaryDirectory(prefix='mass-payoff-svg-') as temp:
    rendered = {}
    for row in gallery:
        path = Path(temp) / (row['file'] + '.png')
        subprocess.run(['magick', '-background', 'none', str(local / row['file']), '-resize', '256x256', str(path)], check=True, capture_output=True)
        rendered[row['file']] = Image.open(path).convert('RGBA')
    def sheet(rows, stem, title):
        cols, w, h = 5, 228, 188
        height = 108 + ((len(rows)+cols-1)//cols)*h + 28
        canvas = Image.new('RGB', (1200,height), '#0b1822')
        draw = ImageDraw.Draw(canvas)
        draw.text((30,24), title, font=font(24), fill='#e4ecec')
        draw.text((30,62), 'Shared SVG sources + palette slots + state overlays. Actual game variants at 96 / 32 / 24 px.', font=font(16), fill='#acbfc7')
        for index,row in enumerate(rows):
            x,y=30+(index%cols)*w,100+(index//cols)*h
            draw.rounded_rectangle((x,y,x+w-12,y+h-12),radius=10,fill='#112330',outline='#304652')
            label=row['label'].split(' — ')[0]
            while draw.textlength(label,font=font(14))>195:
                label=label[:-2]+'…'
            draw.text((x+10,y+10),label,font=font(14),fill='#e4ecec')
            original=rendered[row['file']]
            for size,px,py in [(96,x+12,y+38),(32,x+124,y+63),(24,x+170,y+67)]:
                scaled=original.resize((size,size),Image.Resampling.LANCZOS)
                canvas.paste(scaled,(px,py),scaled)
            draw.text((x+12,y+148),row['entity']+' / '+row['id'][:22],font=font(11),fill='#acbfc7')
        canvas.save(out/f'{stem}.png',optimize=True)
        print(out/f'{stem}.png')
    sheet([lookup[key] for key in examples],'svg-catalog-demo','MASS PAYOFF / THE SHARED SVG CATALOG')
    sheet([row for row in gallery if row['entity']=='location'],'svg-locations','MASS PAYOFF / ALL LOCATIONS')
    # Paginated full inspection, every Item and concept, not only selected examples.
    inventory=[row for row in gallery if row['entity']!='location']
    for page,start in enumerate(range(0,len(inventory),40),1):
        sheet(inventory[start:start+40],f'svg-inventory-{page}','MASS PAYOFF / INVENTORY & CONCEPTS / '+str(page))
