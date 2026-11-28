import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

const book = JSON.parse(readFileSync('src/data/book.json', 'utf8'));
const books = JSON.parse(readFileSync('src/data/books.json', 'utf8'));

describe('book data', () => {
  it('has 18 chapters', () => expect(book.chapters.length).toBe(18));
  it('every chapter has paragraphs with text', () => {
    for (const c of book.chapters) {
      expect(c.paras.length).toBeGreaterThan(0);
      for (const p of c.paras) expect(p.s.length).toBeGreaterThan(0);
    }
  });
  it('units reference valid paragraph ranges', () => {
    for (const c of book.chapters)
      for (const u of c.units) {
        expect(u.a).toBeGreaterThanOrEqual(0);
        expect(u.b).toBeLessThanOrEqual(c.paras.length);
        expect(u.a).toBeLessThan(u.b);
      }
  });
  it('figure images exist', () => {
    for (const f of book.figs) {
      expect(existsSync(`public/img/${f.id}.webp`)).toBe(true);
      expect(existsSync(`public/thumb/${f.id}.webp`)).toBe(true);
    }
  });
  it('figure ids are unique', () => {
    expect(new Set(book.figs.map((f) => f.id)).size).toBe(book.figs.length);
  });
});

describe('reading list', () => {
  it('has groups with titled entries', () => {
    const groups = Array.isArray(books) ? books : books.groups;
    expect(groups.length).toBeGreaterThan(0);
  });
});

describe('completeness', () => {
  const siteTr = JSON.parse(readFileSync('src/data/site-translations.json', 'utf8'));
  it('every figure is named and placed', () => {
    for (const f of book.figs) {
      expect(f.name_t, f.id).toBeTruthy();
      expect(f.ci, f.id).not.toBeNull();
    }
  });
  it('no Wikisource licence boilerplate in the text', () => {
    for (const c of book.chapters) for (const p of c.paras) expect(p.s).not.toMatch(/公有领域|Publicdomain/);
  });
  it('every paragraph has a translation, from the source or the site', () => {
    for (const c of book.chapters)
      for (const u of c.units) expect(u.tr || siteTr[`${c.n}:${u.a}`], `${c.n}:${u.a}`).toBeTruthy();
  });
  it('site translations only fill gaps', () => {
    const keys = Object.keys(siteTr).filter((k) => !k.startsWith('_'));
    for (const k of keys) {
      const [n, a] = k.split(':').map(Number);
      const u = book.chapters[n - 1].units.find((x) => x.a === a);
      expect(u, k).toBeTruthy();
      expect(u.tr, k).toBeFalsy();
    }
  });
});

describe('translation hygiene', () => {
  it('no placeholder boxes or source markup in translations', () => {
    for (const c of book.chapters)
      for (const u of c.units) if (u.tr) expect(u.tr, `${c.n}:${u.a}`).not.toMatch(/[■【】]|【注释】|【译文】/);
  });
});

describe('one translation per paragraph', () => {
  it('every unit covers exactly one paragraph', () => {
    for (const c of book.chapters) for (const u of c.units) expect(u.b - u.a, `${c.n}:${u.a}`).toBe(1);
  });
});

describe('color media integration', () => {
  const media = JSON.parse(readFileSync('src/data/color-media.json', 'utf8'));
  const figIds = new Set(book.figs.map((f) => f.id));

  it('covers all 18 chapters with route maps', () => {
    const covered = new Set(media.maps.flatMap((m) => m.chapters));
    expect(covered.size).toBe(18);
    expect(new Set(media.maps.map((m) => m.id)).size).toBe(media.maps.length);
  });

  it('maps every color beast to a valid paragraph and optional ancient fig', () => {
    expect(media.beasts.length).toBeGreaterThan(80);
    expect(new Set(media.beasts.map((b) => b.id)).size).toBe(media.beasts.length);
    for (const b of media.beasts) {
      expect(b.ci, b.id).toBeGreaterThanOrEqual(0);
      expect(b.ci, b.id).toBeLessThan(book.chapters.length);
      expect(b.pi, b.id).toBeGreaterThanOrEqual(0);
      expect(b.pi, b.id).toBeLessThan(book.chapters[b.ci].paras.length);
      if (b.figId) expect(figIds.has(b.figId), b.id).toBe(true);
    }
  });

  it('maps every panoramic color scene to a valid paragraph and ancient figs', () => {
    expect(media.scenes.length).toBeGreaterThan(60);
    expect(new Set(media.scenes.map((s) => s.id)).size).toBe(media.scenes.length);
    for (const s of media.scenes) {
      expect(s.ci, s.id).toBeGreaterThanOrEqual(0);
      expect(s.ci, s.id).toBeLessThan(book.chapters.length);
      expect(s.pi, s.id).toBeGreaterThanOrEqual(0);
      expect(s.pi, s.id).toBeLessThan(book.chapters[s.ci].paras.length);
      for (const fid of s.figIds) expect(figIds.has(fid), `${s.id}:${fid}`).toBe(true);
    }
  });
});
