"""Makes the other lettering files in site/fonts/ from the Google Fonts originals.

    python tools/letterings.py <folder>

<folder> holds the originals, with the names they have at https://github.com/google/fonts.
Run tools/coverage.py afterwards.
"""
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

from fonts import ALL_FEATURES, FONTS, fix_axes, shrink

# Letters that are nice to have. The report at the end says which ones a font lacks.
SAMPLE = 'éèœçŁźžőşİẹ…’“”–—•→✓½€'

# The numbers that a font file uses for its names.
FAMILY, STYLE, UNIQUE, FULL, FILE = 1, 2, 3, 4, 6
OTHER_NAMES = [16, 17, 21, 22, 25]  # further family names, which would still say the old one


def set_names(font, family, style):
    """Changes only the names that say which weight this is."""
    new = {STYLE: style, FULL: f'{family} {style}', FILE: f'{family}-{style}'}
    write_names(font, new)


def rename(font, family, style):
    """Changes every name. Lora and Quicksand reserve theirs, so changed copies need another."""
    file_name = f'{family.replace(" ", "")}-{style}'
    names = font['name']
    names.names = [record for record in names.names if record.nameID not in OTHER_NAMES]
    new = {FAMILY: family, STYLE: style, UNIQUE: file_name, FULL: f'{family} {style}', FILE: file_name}
    write_names(font, new)


def write_names(font, new):
    for record in font['name'].names:
        if record.nameID in new:
            record.string = new[record.nameID]


def enlarge(font, times):
    """Makes every letter bigger. A letter's size is its units divided by the units per em."""
    font['head'].unitsPerEm = round(font['head'].unitsPerEm / times)


def not_devanagari(code):
    """True unless the character is for writing Hindi and its relatives, which Kalam also has."""
    return not (
        0x0900 <= code <= 0x097F
        or 0x1CD0 <= code <= 0x1CFF
        or 0xA8E0 <= code <= 0xA8FF
        or code in (0x200C, 0x200D, 0x25CC)  # joiners and the dotted circle
    )


def save(font, name):
    font.save(FONTS / f'{name}.ttf')
    codes = font.getBestCmap()
    height = font['OS/2'].sxHeight / font['head'].unitsPerEm
    missing = [letter for letter in SAMPLE if ord(letter) not in codes]
    print(f'{name}: {len(codes)} characters, small letters {height:.2f} high, missing {missing}')


def make(source, family, style, axes, characters=None, features=None, new_name=True, larger=1):
    """Reads one original, fixes its look, shrinks it, names it and saves it."""
    font = fix_axes(TTFont(source), axes)
    shrink(font, characters, features)
    if new_name:
        rename(font, family, style)
    else:
        set_names(font, family, style)
    if larger != 1:
        enlarge(font, larger)
    save(font, f'{family.replace(" ", "")}-{style}')


def make_pair(source, family, regular, semibold, other_axes=None, **options):
    """Makes the two weights of one lettering. The options are passed on to make()."""
    for style, weight in (('Regular', regular), ('SemiBold', semibold)):
        axes = {'wght': weight}
        axes.update(other_axes or {})
        make(source, family, style, axes, **options)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])

    make_pair(folder / 'Nunito[wght].ttf', 'Nunito', 400, 600, features=ALL_FEATURES, new_name=False)
    make_pair(folder / 'Lora[wght].ttf', 'Mandala Serif', 400, 600, features=ALL_FEATURES)
    make_pair(folder / 'Quicksand[wght].ttf', 'Mandala Round', 500, 700)
    make_pair(folder / 'Fraunces[SOFT,WONK,opsz,wght].ttf', 'Fraunces', 400, 600, {'opsz': 14, 'SOFT': 100, 'WONK': 0})
    make_pair(folder / 'CormorantGaramond[wght].ttf', 'Cormorant Garamond', 500, 700, larger=1.25)
    make_pair(folder / 'Caveat[wght].ttf', 'Caveat', 400, 700, larger=1.35)

    # Kalam comes as two files with fixed weights, and also writes Hindi, which would double its size.
    latin = {code for code in range(0x110000) if not_devanagari(code)}
    for style in ('Regular', 'Bold'):
        make(folder / f'Kalam-{style}.ttf', 'Kalam', style, {}, latin, ALL_FEATURES, new_name=False)


if __name__ == '__main__':
    main()
