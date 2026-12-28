"""Lists which characters each font has, in site/fonts/coverage.json.

Run it after changing a font:  python tools/coverage.py

The page reads the list to choose a font for each character. To keep the file small, it
holds ranges instead of single characters: "w.2" means "skip 32 ahead, then take that
character and the 2 after it". The numbers are in base 36, and site/pdf.js reads them back.
"""
import json
from pathlib import Path

from fontTools.ttLib import TTFont

FONTS = Path(__file__).resolve().parent.parent / 'site' / 'fonts'
DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'


def base36(number):
    """Writes a whole number with the 36 digits 0-9 and a-z: 35 is 'z', 36 is '10'."""
    text = ''
    while True:
        text = DIGITS[number % 36] + text
        number = number // 36
        if number == 0:
            return text


def find_ranges(codes):
    """Turns sorted numbers into (first, last) pairs: [5, 6, 7, 9] is [(5, 7), (9, 9)]."""
    ranges = []
    for code in codes:
        if ranges and code == ranges[-1][1] + 1:
            ranges[-1] = (ranges[-1][0], code)
        else:
            ranges.append((code, code))
    return ranges


def describe(ranges):
    """Writes the ranges as short text, each one counted from the end of the one before."""
    parts = []
    previous = 0
    for first, last in ranges:
        part = base36(first - previous)
        if last > first:
            part += '.' + base36(last - first)
        parts.append(part)
        previous = last
    return ','.join(parts)


def main():
    coverage = {}
    for path in sorted(FONTS.glob('*.ttf')):
        codes = sorted(TTFont(path).getBestCmap())
        coverage[path.stem] = describe(find_ranges(codes))
        print(path.stem, len(codes), 'characters')
    with open(FONTS / 'coverage.json', 'w') as file:
        json.dump(coverage, file, indent=0)


if __name__ == '__main__':
    main()
