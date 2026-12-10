/** The app's interface translations: complete, with matching placeholders. */
import ts from 'typescript';
import { LANGUAGES, setLanguage, TEXTS, tr } from '../src/i18n';

const fs = jest.requireActual('fs');
const path = jest.requireActual('path');

function sources(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e: any) =>
      e.isDirectory()
        ? sources(path.join(dir, e.name))
        : /\.tsx?$/.test(e.name)
        ? [path.join(dir, e.name)]
        : [],
    );
}

/** every literal text passed to tr() or withUrdu() */
function usedTexts() {
  const used = new Set<string>();
  for (const f of sources('src')) {
    const sf = ts.createSourceFile(
      f,
      fs.readFileSync(f, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const visit = (n: ts.Node) => {
      if (
        ts.isCallExpression(n) &&
        ['tr', 'withUrdu'].includes(n.expression.getText()) &&
        ts.isStringLiteralLike(n.arguments[0])
      ) {
        used.add(n.arguments[0].text);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return used;
}

afterEach(() => setLanguage('en'));
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe.each(Object.keys(TEXTS) as (keyof typeof TEXTS)[])('%s', lang => {
  test('has every text the app shows', () => {
    const missing = [...usedTexts()].filter(k => !TEXTS[lang][k]);
    expect(missing).toEqual([]);
    expect(Object.keys(TEXTS[lang]).sort()).toEqual(
      Object.keys(TEXTS.ur).sort(),
    );
  });
  test('keeps the placeholders', () => {
    for (const [k, v] of Object.entries(TEXTS[lang])) {
      expect([k, placeholders(v)]).toEqual([k, placeholders(k)]);
    }
  });
  test('is offered in Settings', () => {
    expect(LANGUAGES.some(l => l.code === lang)).toBe(true);
  });
});

test('English fallback and values', () => {
  expect(tr('{n} ayahs', { n: 7 })).toBe('7 ayahs');
  setLanguage('ms');
  expect(tr('Settings')).toBe('Tetapan');
  expect(tr('Lahore')).toBe('Lahore');
});
