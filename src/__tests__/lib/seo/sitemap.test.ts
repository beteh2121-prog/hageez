import { describe, expect, it } from 'vitest';
import { parseSitemapLastModified } from '@/lib/seo/sitemap';

describe('parseSitemapLastModified', () => {
  it('parses valid database timestamps as Date values', () => {
    const result = parseSitemapLastModified('2026-12-28T12:30:00.000Z');
    expect(result).toBeInstanceOf(Date);
    expect(result?.toISOString()).toBe('2026-12-28T12:30:00.000Z');
  });

  it('omits missing or invalid timestamps instead of emitting invalid sitemap dates', () => {
    expect(parseSitemapLastModified(null)).toBeUndefined();
    expect(parseSitemapLastModified('')).toBeUndefined();
    expect(parseSitemapLastModified('not-a-date')).toBeUndefined();
  });
});
