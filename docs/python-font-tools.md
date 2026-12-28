# Reading the Python font tools

Mandala Compass is written in JavaScript, except for three small Python programs in [`tools/`](../tools). This tutorial walks through them. It starts with just enough Python to read them, and ends with you running one yourself.

You don't need to know any Python. If you have seen a little JavaScript, the comparisons will help, but you can skip them.

1. [Why there is Python here](#1-why-there-is-python-here)
2. [What is inside a font file](#2-what-is-inside-a-font-file)
3. [Get ready](#3-get-ready)
4. [Enough Python to read the tools](#4-enough-python-to-read-the-tools)
5. [`coverage.py`: list the characters](#5-coveragepy-list-the-characters)
6. [`fonts.py`: make fonts smaller](#6-fontspy-make-fonts-smaller)
7. [`letterings.py`: rename and enlarge](#7-letteringspy-rename-and-enlarge)
8. [Make a font yourself](#8-make-a-font-yourself)
9. [When something goes wrong](#9-when-something-goes-wrong)
10. [Word list](#10-word-list)

## 1. Why there is Python here

The page needs its own font files, because a PDF has to carry the letters it uses. The original files from Google Fonts are larger than the page needs, so each one is prepared once and the result is kept in `site/fonts/`.

```
original font  →  tools/fonts.py or tools/letterings.py  →  site/fonts/*.ttf
site/fonts/*.ttf  →  tools/coverage.py  →  site/fonts/coverage.json
```

The tools are in Python because of [fontTools](https://fonttools.readthedocs.io), a well-known Python library for changing fonts.

**The page itself never runs Python.** Neither do people who visit it. The tools are only needed when a font is added or changed, so nothing you try here can affect the live page unless you commit the result and push it.

## 2. What is inside a font file

Four ideas explain almost everything the tools do.

- **Characters have numbers.** Every character in the world has a number, its *code point*, from a list called Unicode. `A` is 65 and `好` is 22909. Code points are often written in base 16: `A` is then `U+0041`, or `0x0041` in code.
- **A font is a set of tables.** One table holds the shapes, another the names, another the widths. The `cmap` table says which shape belongs to which code point, so it also tells you which characters the font has.
- **Some fonts are adjustable.** A *variable font* holds every weight from thin to bold in one file. Each thing you can adjust is an *axis* with a four-letter name: `wght` is weight, `wdth` is width, `opsz` is the size the letters are designed for. The axes are in the `fvar` table.
- **A smaller copy is a subset.** Making a *subset* means keeping only the characters and tables you need.

## 3. Get ready

You need the project on your computer, and Python 3.11 or newer. To see which version you have:

```
python3 --version
```

If it is missing or older, get a new one from [python.org](https://www.python.org/downloads/).

Next, go to the project folder and make a *virtual environment*. That is a private folder for the libraries of one project, much like `node_modules`. This one goes in your home folder, outside the project:

```
python3 -m venv ~/font-tools
source ~/font-tools/bin/activate
pip install fonttools
```

On Windows, in PowerShell, use these three lines instead:

```
py -m venv $HOME\font-tools
& $HOME\font-tools\Scripts\Activate.ps1
pip install fonttools
```

- `venv` makes the environment. You only do this once.
- `activate` switches it on for this terminal window. Do this each time you open a new one. Your prompt then starts with `(font-tools)`.
- `pip` installs Python libraries, as `npm` does for JavaScript.

While the environment is on, you can type `python` instead of `python3`.

## 4. Enough Python to read the tools

Python has a prompt where you can type a line and see its answer straight away. Start it from the `tools` folder:

```
cd tools
python
```

The prompt is `>>>`. Try the examples below as you read. To leave, type `exit()`.

### Spaces have meaning

JavaScript puts a block in `{ }`. Python uses a colon and an indent:

```python
def base36(number):
    text = ''
    ...
```

Everything that is indented under `def` belongs to the function. The first line that isn't indented is outside it.

### If you know some JavaScript

| Python | JavaScript | Meaning |
| --- | --- | --- |
| `def add(a, b):` | `function add(a, b) {` | make a function |
| `x = 5` | `let x = 5` | make a variable |
| `None`, `True`, `False` | `null`, `true`, `false` | nothing, yes, no |
| `and`, `or`, `not` | `&&`, `\|\|`, `!` | combine conditions |
| `elif` | `else if` | another condition |
| `# note` | `// note` | a comment |
| `f'{a} and {b}'` | `` `${a} and ${b}` `` | put values into text |
| `len(items)` | `items.length` | how many |
| `items[-1]` | `items.at(-1)` | the last item |
| `7 // 2` | `Math.floor(7 / 2)` | divide and drop the rest: 3 |
| `7 % 2` | `7 % 2` | only the rest: 1 |
| `for x in items:` | `for (const x of items) {` | repeat for each item |
| `import json` | `import ... from ...` | use code from elsewhere |

### Four ways to hold several things

```python
[5, 6, 7]                    # a list: in order, can change
(5, 7)                       # a tuple: a small fixed group, here a pair
{5, 6, 7}                    # a set: no order, each thing only once
{'wght': 400, 'wdth': 100}   # a dictionary: names with values, like a JavaScript object
```

Sets are handy for characters. `a & b` is what two sets share, which is exactly the question "which of these characters does this font have?"

### `range` stops before its end

```python
>>> list(range(3, 6))
[3, 4, 5]
```

So `range(0x20, 0x7F)` ends at `0x7E`.

### Building a list in one line

The tools often use a *comprehension*. Read it from the middle: "for each letter in the sample, if the font lacks it, keep it".

```python
missing = [letter for letter in SAMPLE if ord(letter) not in codes]
```

It is a short way to write this:

```python
missing = []
for letter in SAMPLE:
    if ord(letter) not in codes:
        missing.append(letter)
```

With `{ }` around it instead of `[ ]`, it makes a set or a dictionary.

`ord` gives a character's code point, and `chr` goes the other way:

```python
>>> ord('A')
65
>>> chr(66)
'B'
```

### Values with a default

```python
def shrink(font, characters=None, features=None):
```

You can call `shrink(font)` and leave the other two out. You can also name the one you mean: `shrink(font, features=ALL_FEATURES)`.

### The shape of each file

All three tools are built the same way, from top to bottom:

1. **A text in triple quotes** says what the file does and how to run it. This is a *docstring*. Functions have them too.
2. **`import` lines** bring in other code. `json`, `sys` and `pathlib` come with Python. `fontTools` is the library you installed.
3. **Names in CAPITALS** are fixed values, such as `FONTS`, the folder for the results.
4. **Functions**, each doing one small job.
5. **`main()`**, which puts the jobs in order. When you read a new file, this is a good place to begin.

The last two lines look odd at first:

```python
if __name__ == '__main__':
    main()
```

They mean: "if someone runs this file, start `main()`. If another file only borrows from it, don't." That lets `letterings.py` borrow functions from `fonts.py` without starting it.

## 5. `coverage.py`: list the characters

**The job.** When you type `好`, the page needs to know which of its fonts has that character. Opening every font to look would be slow, so [`coverage.py`](../tools/coverage.py) writes the answer down in `site/fonts/coverage.json`.

Start with `main()`:

```python
    coverage = {}
    for path in sorted(FONTS.glob('*.ttf')):
        codes = sorted(TTFont(path).getBestCmap())
        coverage[path.stem] = describe(find_ranges(codes))
```

Line by line:

1. Begin with an empty dictionary.
2. Go through every file that ends in `.ttf`, in alphabetical order.
3. Open the font and get its code points, sorted from low to high.
4. Write them in a short form, under the file's name without `.ttf`. That name is `path.stem`.

The short form matters because `NotoSansSC` alone has 30,890 characters. Two ideas keep it small.

**Ranges.** Characters often come in long rows, so `find_ranges` stores where each row begins and ends:

```python
        if ranges and code == ranges[-1][1] + 1:
            ranges[-1] = (ranges[-1][0], code)
        else:
            ranges.append((code, code))
```

`ranges[-1]` is the latest range, and `ranges[-1][1]` is its end. If the new code comes right after that end, the range grows. If not, a new range begins.

**Base 36.** We usually write numbers with ten digits. With 36 digits, 0 to 9 and then a to z, big numbers get shorter. `base36` finds the last digit with `% 36`, removes it with `// 36`, and repeats until nothing is left.

`describe` joins the two, and counts each range from the end of the one before.

### Try it

At the Python prompt, in the `tools` folder:

```python
>>> from coverage import base36, find_ranges, describe
>>> base36(2027)
'1kb'
>>> find_ranges([65, 66, 67, 97])
[(65, 67), (97, 97)]
>>> describe(find_ranges([65, 66, 67, 97]))
'1t.2,u'
```

Those are the letters A, B, C and a. Can you see where `u` comes from?

<details>
<summary>Answer</summary>

The letter a is 97, and the range before it ended at 67. The gap is 30, and 30 in base 36 is `u`.

</details>

Now leave the prompt with `exit()`, go back to the project folder with `cd ..`, and run the whole tool:

```
python tools/coverage.py
git status
```

Git shows no changes, because the fonts are the same and so is the list. The other half of this code is the function `ranges` in [`site/pdf.js`](../site/pdf.js), which turns the short form back into numbers in the browser.

## 6. `fonts.py`: make fonts smaller

**The job.** [`fonts.py`](../tools/fonts.py) makes the page's main font, DM Sans, and the Noto fonts, which cover other writing systems, symbols and emoji.

The heart of it is `make`, which reads like a recipe:

```python
    font = fix_axes(TTFont(source), axes)
    shrink(font, characters, features)
    font.save(FONTS / f'{name}.ttf')
```

Open the original and fix its look, shrink it, save it. The `/` between a folder and a file name joins them into one path. That comes from `pathlib`.

**`fix_axes`** turns an adjustable font into a fixed one.

```python
    if 'fvar' not in font:
        return font
```

A font without an `fvar` table has nothing to adjust, so it is returned as it is. Otherwise the function keeps only the axes this font really has, and asks fontTools for a copy with those values. `{'opsz': 14, 'wght': 600}` gives DM Sans at a semibold weight, drawn for small text.

**`shrink`** fills in a form of options for fontTools, then says which characters to keep:

```python
    keep = set(font.getBestCmap())
    if characters is not None:
        keep = keep & characters
```

If you ask for certain characters, it keeps the ones that are both in the font and in your set. If you don't, it keeps them all. Even then the file gets smaller, because the adjustable parts and unused tables are gone. The Japanese font goes from 9.6 MB to 5.1 MB.

**`common_chinese`** answers a practical question. The Traditional Chinese font is almost 7 MB, a long wait for someone who types two words. So the page first tries a 2 MB file with only the everyday characters.

But which ones are everyday characters? An older system called Big5 already sorted them: it stores each character as two bytes, and the common ones come first. The function tries every pair of bytes in that first part and keeps those that mean something:

```python
            try:
                characters.add(ord(bytes([first, second]).decode('big5')))
            except UnicodeDecodeError:
                pass  # no character has this pair
```

`try` and `except` work like `try` and `catch` in JavaScript. A pair without a character causes an error, and `pass` means "do nothing and carry on".

**`main`** reads what you typed after the file's name. For `python tools/fonts.py jp originals`, the list `sys.argv` is:

```python
['tools/fonts.py', 'jp', 'originals']
```

So `sys.argv[1]` is the group and `sys.argv[2]` is the folder. If something is missing, `sys.exit(__doc__)` stops and shows the text at the top of the file.

### Try it

From the project folder, run the tool with nothing after its name. It explains itself, and changes nothing:

```
python tools/fonts.py
```

Then go back to the `tools` folder, start the prompt, and look for two characters among the everyday ones:

```python
>>> from fonts import common_chinese
>>> everyday = common_chinese()
>>> len(everyday)
6389
>>> ord('好') in everyday
True
>>> ord('龘') in everyday
False
```

## 7. `letterings.py`: rename and enlarge

**The job.** [`letterings.py`](../tools/letterings.py) makes the other fonts in the Style menu. It borrows the first two steps from `fonts.py`:

```python
from fonts import ALL_FEATURES, FONTS, fix_axes, shrink
```

It then adds two steps of its own.

**`rename`** changes the names inside the file. The fonts have a licence that lets anyone change and share them, but the makers of Lora and Quicksand reserve those names for the originals. Our copies are changed, so they are called Mandala Serif and Mandala Round. A font stores its names by number, which is why the top of the file has this line:

```python
FAMILY, STYLE, UNIQUE, FULL, FILE = 1, 2, 3, 4, 6
```

It makes five variables at once, so the rest of the code can say `STYLE` instead of a mysterious `2`.

**`enlarge`** makes every letter bigger with one small change:

```python
    font['head'].unitsPerEm = round(font['head'].unitsPerEm / times)
```

A font draws its letters on a grid, and `unitsPerEm` says how many grid units fit in the text size. If a letter is 400 units high and the text size is 1000 units, the letter fills 40% of it. Call the text size 800 units instead, and the same letter fills 50%. Cormorant Garamond and Caveat have small letters, so they get this treatment to stay readable.

**`make_pair`** makes the regular and the semibold file together:

```python
    for style, weight in (('Regular', regular), ('SemiBold', semibold)):
```

Each turn of the loop takes one pair and puts its two parts into `style` and `weight`. The `**options` in the function's first line gathers any other named values, such as `larger=1.25`, and passes them on to `make`.

**`main`** is then almost a table: one line for each lettering, with its original, its name here, and its two weights.

## 8. Make a font yourself

This makes a practice file from Caveat, the handwriting font in the Journal lettering.

1. Make a folder called `originals` in your home folder.
2. Open the [Caveat folder on GitHub](https://github.com/google/fonts/tree/main/ofl/caveat), choose `Caveat[wght].ttf`, and press the download button. Move the file into `originals`, and keep its name as it is.
3. In the `tools` folder, start `python` and type:

   ```python
   >>> from pathlib import Path
   >>> from fonts import make
   >>> source = Path.home() / 'originals' / 'Caveat[wght].ttf'
   >>> make(source, 'Practice', {'wght': 700})
   Practice 753 characters
   ```

4. Look in `site/fonts/`. There is a new file, `Practice.ttf`. Open it to see your font.
5. Delete `Practice.ttf` when you're done. The page doesn't use it.

A few things to change, if you're curious:

- Use another weight, from 400 to 700.
- Keep only some letters: `make(source, 'Practice', {'wght': 700}, {ord(c) for c in 'Mandala'})`. How many characters does it report, and why isn't it 7?

  <details>
  <summary>Answer</summary>

  It says 5. "Mandala" has three a's, and a set keeps each thing only once.

  </details>

### Run a whole tool

The groups `sc`, `jp` and `kr` each need only one original, so they are the easiest to run. For Japanese, download `NotoSansJP[wght].ttf` from its [folder on GitHub](https://github.com/google/fonts/tree/main/ofl/notosansjp) into `originals`. Then, from the project folder:

```
python tools/fonts.py jp ~/originals
git status
```

(In PowerShell, write `$HOME\originals` instead of `~/originals`.)

Git says `NotoSansJP.ttf` changed, even if every letter is the same, because a font file remembers when it was saved. Put the earlier file back with:

```
git restore site/fonts
```

This undoes every change to files in `site/fonts/` that you haven't committed, so use it only when you don't want to keep any of them.

### Where the originals are

`small` and `letterings.py` need several originals at once. All of them are in the [Google Fonts repository](https://github.com/google/fonts), in the `ofl` folder. Each font has a folder there, named in small letters without spaces, such as `ofl/dmsans`. The exact file names are in `make_small` and in the `main` of `letterings.py`.

### After a real change

1. Run `python tools/coverage.py`, so the page knows what the new fonts hold.
2. Run the tests with `npm test`.
3. Follow [CONTRIBUTING.md](../CONTRIBUTING.md) to commit. Changes to `site/` go live once they are on `main`.

A new lettering also needs its licence in `site/fonts/` and an entry in [`site/letterings.js`](../site/letterings.js).

## 9. When something goes wrong

When a Python program fails, it prints a *traceback*. **Read the last line first.** It says what happened. The lines above it show the way there, with file names and line numbers, and the latest step is at the bottom.

| The last line says | What it usually means |
| --- | --- |
| `ModuleNotFoundError: No module named 'fontTools'` | The virtual environment isn't on. Run the `activate` line from [part 3](#3-get-ready) again. |
| `ModuleNotFoundError: No module named 'fonts'` | The Python prompt was started outside the `tools` folder. |
| `FileNotFoundError: ... 'NotoSansJP[wght].ttf'` | The original isn't in the folder you named, or its name is different. |
| `IndentationError` | A line has too many or too few spaces at its start. |

Here is a mistake these tools really had. `letterings.py` once stopped at its first font with this message:

```
UnboundLocalError: cannot access local variable 'os' where it is not associated with a value
```

The file had `import os` at the top, and by accident once more near the end of a function. Python treats a name that is set anywhere inside a function as the function's own, from its first line on. So when the function used `os` early, its own `os` didn't exist yet. The fix was to remove the second `import`.

## 10. Word list

| Word | Meaning |
| --- | --- |
| axis | one thing you can adjust in a variable font, such as its weight |
| base 36 | writing numbers with the digits 0 to 9 and a to z |
| `cmap` | the table in a font that says which characters it has |
| code point | the number of a character in Unicode |
| comprehension | a loop on one line that makes a list, set or dictionary |
| dictionary | names with values, like an object in JavaScript |
| docstring | text in triple quotes that explains a file or function |
| library | code by others that you can use, such as fontTools |
| `pip` | the program that installs Python libraries |
| set | a group in which each thing appears once |
| subset | a smaller copy of a font, with only what you need |
| traceback | what Python prints when a program fails |
| variable font | one font file that holds many weights or widths |
| virtual environment | a private folder for one project's libraries |

To go further, the [official Python tutorial](https://docs.python.org/3/tutorial/) is a calm, thorough next step.
