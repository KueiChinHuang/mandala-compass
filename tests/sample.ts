const it = (s: string) => {
  const a = s.split('|');
  while (a.length < 8) a.push('');
  return a;
};
export default {
  app: 'mandala-worksheet',
  version: 6,
  theme: 'earthy',
  lettering: 'clean',
  title: '',
  centre: '2027',
  prompts: [
    'Take a course or training?',
    'Do one thing that’s fun and playful',
    'Read a book',
    'Watch a film, movie or TV series',
    'Listen to one podcast',
    'Connect with someone new?',
    'A book club or study group with friends?',
    '',
  ],
  areas: [
    {
      name: 'Take a course or training?',
      items: it(
        "Read a book|Do one thing that's fun and playful|Office hours: affinity AVAWAY|Pâtisserie à Noël, œufs|Łódź, Dvořák, İstanbul|Ελληνικά και Русский|Tiếng Việt đẹp quá",
      ),
    },
    {
      name: '學習與成長',
      items: it(
        '每天閱讀三十分鐘，寫下心得。|學法文「Bonjour」|去台灣環島旅行|龘靐齉 鬱|日本語を勉強する、カタカナ|한국어 배우기 시작|简体字：读书学习|混合 mixed 文字 text',
      ),
    },
    { name: 'Emoji 🎉', items: it('🌱 Grow herbs|👩‍👩‍👧 family|👍🏽 ok ❤️ ☕|🇹🇼 trip|1️⃣ first → next ✓ ★|½ × ∞ ≤ π €') },
    {
      name: 'العربية',
      items: it('قراءة كتاب كل شهر|تعلم HTML (5) ساعات|שלום עולם|שלום (2027) hello|हिन्दी सीखना क्षत्रिय|ภาษาไทยเรียนรู้ทุกวันอย่างมีความสุข|தமிழ் கற்க|ქართული ენა'),
    },
    {
      name: 'Free writing',
      free: true,
      freeText:
        'A whole open space.\n\nLines are kept, and long sentences wrap softly without cutting words, however long the thought turns out to be. '.repeat(3),
      items: it('kept item|<img src=x onerror=window.HACK=1>'),
    },
    { name: 'Left open', free: true, items: it('') },
    {
      name: 'Very long',
      items: it(
        'This is a very long item that goes on and on, because sometimes there is a lot to say about a small thing, and it should shrink to fit. |' +
          'So much text that it cannot fit at a readable size. '.repeat(14) +
          'THE END|Donaudampfschifffahrtsgesellschaftskapitän|https://example.com/a/very/long/path/that/never/ends/at/all',
      ),
    },
    { name: '', items: it('') },
  ].map(a => ({ name: a.name, free: !!a.free, freeText: a.freeText || '', items: a.items })),
};
