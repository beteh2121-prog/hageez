import { describe, expect, it } from 'vitest';
import { classifyDigital } from '@/lib/catalog/classify';

describe('classifyDigital', () => {
  it('puts spreadsheets and trackers in downloads', () => {
    expect(classifyDigital({ name: 'NICU Tracker' })).toBe('download');
    expect(classifyDigital({ name: 'Anything', fileNames: ['budget.xlsx'] })).toBe('download');
  });

  it('puts PDF / EPUB files in ebooks', () => {
    expect(classifyDigital({ name: 'Metshafe Seatat', fileNames: ['book.epub'] })).toBe('ebook');
    expect(classifyDigital({ name: 'Prayer Book', fileNames: ['https://x/y.pdf?dl=1'] })).toBe('ebook');
  });

  it('lets an explicit tag or collection override everything else', () => {
    expect(classifyDigital({ name: 'Weekly Tracker', tags: ['ebooks'] })).toBe('ebook');
    expect(classifyDigital({ name: 'Book', fileNames: ['a.pdf'], tags: ['Downloads'] })).toBe('download');
  });

  it('uses the fallback when nothing matches', () => {
    expect(classifyDigital({ name: '2017 2nd Quarter Construction Works' })).toBe('download');
    expect(classifyDigital({ name: '2017 2nd Quarter Construction Works' }, 'ebook')).toBe('ebook');
  });
});
