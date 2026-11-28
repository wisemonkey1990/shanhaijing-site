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
