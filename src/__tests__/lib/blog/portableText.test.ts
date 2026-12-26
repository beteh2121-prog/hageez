import { describe, expect, it } from 'vitest';
import { getPortableTextReadingTime } from '@/lib/blog/portableText';

describe('getPortableTextReadingTime', () => {
  it('counts words across Portable Text spans using all whitespace', () => {
    const text = Array.from({ length: 221 }, (_, index) => `word${index}`).join(' \n\t');
    expect(getPortableTextReadingTime([
      { _type: 'block', children: [{ _type: 'span', text }] },
    ])).toBe(2);
  });

  it('counts legacy body text blocks', () => {
    expect(getPortableTextReadingTime([{ _type: 'legacyText', body: 'one two three' }])).toBe(1);
  });

  it('returns at least one minute for an empty article', () => {
    expect(getPortableTextReadingTime([])).toBe(1);
    expect(getPortableTextReadingTime(null)).toBe(1);
  });
});
