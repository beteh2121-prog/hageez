import { describe, expect, it } from 'vitest';
import {
  validateSearchContext,
  type SearchContext,
} from '@/lib/seo/search-context';

const context: SearchContext = {
  query: 'Ethiopian Orthodox study books',
  locale: 'en-US',
  language: 'English',
  market: 'United States',
  device: 'mobile',
  contentType: 'book',
};

describe('validateSearchContext', () => {
  it('accepts a complete context and keeps market separate from locale and language', () => {
    expect(validateSearchContext(context)).toEqual([]);
    expect(context.market).not.toBe(context.locale);
    expect(context.market).not.toBe(context.language);
  });

  it('requires a distinct target market rather than treating locale as market', () => {
    expect(validateSearchContext({ ...context, market: ' ' }))
      .toContain('Target market must contain 2–120 characters and is separate from locale.');
  });

  it('rejects malformed locale, unsupported device and content type', () => {
    const errors = validateSearchContext({
      ...context,
      locale: 'English_USA',
      device: 'smart-tv',
      contentType: 'service',
    });
    expect(errors).toContain('Locale must be a valid BCP-47 language tag.');
    expect(errors).toContain('Device must be all, desktop, mobile or tablet.');
    expect(errors).toContain('Content type is not supported by the HaGeez planning contract.');
  });

  it('accepts valid extended BCP-47 locale tags, including longer extensions', () => {
    expect(validateSearchContext({
      ...context,
      locale: 'en-US-u-ca-gregory-nu-latn-hc-h23-fw-mon',
    })).toEqual([]);
  });

  it('rejects duplicate BCP-47 variants', () => {
    expect(validateSearchContext({ ...context, locale: 'en-US-abcde-abcde' }))
      .toContain('Locale must be a valid BCP-47 language tag.');
  });

  it('rejects empty and overlong query, language and market values', () => {
    const errors = validateSearchContext({
      ...context,
      query: ' ',
      language: 'x',
      market: 'x'.repeat(121),
    });
    expect(errors).toContain('Query must contain 1–500 characters.');
    expect(errors).toContain('Language must contain 2–80 characters.');
    expect(errors).toContain('Target market must contain 2–120 characters and is separate from locale.');
  });

  it('handles non-object input without throwing', () => {
    expect(validateSearchContext(null)).toEqual(['Search context must be an object.']);
  });
});
