"""Render the shareable SVG trees and package the offline examples.

Run after: npx vite-node tools/mass_payoff_build_trees.ts
Uses the same ImageMagick dependency as mass_payoff_svg_preview.py.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import subprocess

root = Path(__file__).resolve().parents[1]
folder = root / 'planning/mass-payoff/build-tree-examples'
for svg in sorted(folder.glob('[0-9][0-9]-*.svg')):
    png = svg.with_suffix('.png')
    subprocess.run(['magick', '-density', '144', str(svg), str(png)], check=True, capture_output=True)
    print(png)
archive = folder.parent / 'mass-payoff-build-trees.zip'
with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as bundle:
    for item in sorted(folder.iterdir()):
        if item.is_file() and item.suffix in {'.md', '.html', '.svg', '.png', '.json'}:
            bundle.write(item, arcname=f'build-tree-examples/{item.name}')
print(archive)
