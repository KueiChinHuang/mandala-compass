"""Makes the DM Sans and Noto files in site/fonts/ from the Google Fonts originals.

    python tools/fonts.py <group> <folder>

<group> is small, tc, sc, jp or kr. <folder> holds the originals, with the names they have
at https://github.com/google/fonts. Run tools/coverage.py afterwards.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path(__file__).resolve().parent.parent / 'site' / 'fonts'

NORMAL = {'wght': 400, 'wdth': 100}

# Optional behaviours a font can have, such as joining letters or spacing pairs of them.
ALL_FEATURES = ['*']
EAST_ASIAN_FEATURES = ['ccmp', 'locl', 'liga', 'ljmo', 'vjmo', 'tjmo', 'kern']

# Parts of a font file that the page and the PDF never use.
UNUSED_TABLES = ['STAT', 'DSIG', 'vhea', 'vmtx', 'VORG', 'BASE', 'MATH', 'gasp', 'meta']


def fix_axes(font, axes):
    """Turns a font with adjustable weight or width into one with a fixed look."""
    if 'fvar' not in font:
        return font
    adjustable = {axis.axisTag for axis in font['fvar'].axes}
    wanted = {tag: value for tag, value in axes.items() if tag in adjustable}
    return instantiateVariableFont(font, wanted)


def shrink(font, characters=None, features=None):
    """Keeps only these characters (or all of them) and drops the parts nobody needs."""
    options = subset.Options()
    options.hinting = False
    options.glyph_names = False
    options.notdef_outline = True
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # names, version and licence
    options.drop_tables += UNUSED_TABLES
    if features:
        options.layout_features = features

    keep = set(font.getBestCmap())
    if characters is not None:
        keep = keep & characters
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=keep)
    subsetter.subset(font)


def make(source, name, axes=NORMAL, characters=None, features=ALL_FEATURES):
    """Reads one original, fixes its look, shrinks it and saves it in site/fonts/."""
    font = fix_axes(TTFont(source), axes)
    shrink(font, characters, features)
    font.save(FONTS / f'{name}.ttf')
    print(name, len(font.getBestCmap()), 'characters', flush=True)


def common_chinese():
    """The everyday characters of Traditional Chinese, with punctuation and wide letters.

    Big5 is an older way to store Traditional Chinese, two bytes for each character. It
    puts the everyday characters first, so a first byte below 0xC9 finds them.
    """
    characters = set()
    for first in range(0x81, 0xC9):
        for second in range(0x40, 0xFF):
            try:
                characters.add(ord(bytes([first, second]).decode('big5')))
            except UnicodeDecodeError:
                pass  # no character has this pair
    characters.update(range(0x0020, 0x007F))  # English letters, digits and signs
    characters.update(range(0x2010, 0x2030))  # dashes, quotes and dots
    characters.update(range(0x3000, 0x3130))  # East Asian punctuation, kana and bopomofo
    characters.update(range(0xFF00, 0xFFF0))  # wide letters and punctuation
    return characters


def make_small(folder):
    dm_sans = folder / 'DMSans[opsz,wght].ttf'
    make(dm_sans, 'DMSans-Regular', {'opsz': 14, 'wght': 400})
    make(dm_sans, 'DMSans-SemiBold', {'opsz': 14, 'wght': 600})
    make(folder / 'NotoSans[wdth,wght].ttf', 'NotoSans')
    make(folder / 'NotoSansArabic[wdth,wght].ttf', 'NotoSansArabic')
    make(folder / 'NotoSansHebrew[wdth,wght].ttf', 'NotoSansHebrew')
    make(folder / 'NotoSansThai[wdth,wght].ttf', 'NotoSansThai')
    make(folder / 'NotoSansSymbols[wght].ttf', 'NotoSansSymbols')
    make(folder / 'NotoSansSymbols2-Regular.ttf', 'NotoSansSymbols2')
    make(folder / 'NotoSansMath-Regular.ttf', 'NotoSansMath')
    make(folder / 'NotoEmoji[wght].ttf', 'NotoEmoji')


def make_east_asian(folder, name, characters=None, suffix=''):
    source = folder / f'{name}[wght].ttf'
    make(source, name + suffix, characters=characters, features=EAST_ASIAN_FEATURES)


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    group = sys.argv[1]
    folder = Path(sys.argv[2])

    if group == 'small':
        make_small(folder)
    elif group == 'tc':  # the common characters are a file of their own, quick to download
        make_east_asian(folder, 'NotoSansTC', common_chinese(), '-common')
        make_east_asian(folder, 'NotoSansTC')
    elif group in ('sc', 'jp', 'kr'):
        make_east_asian(folder, 'NotoSans' + group.upper())
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
