import { describe, expect, it } from 'vitest';
import { speechTargetFor, translate } from '@/lib/copy';

describe('stress-path copy', () => {
  it('translates SOS strings into Kannada and Hindi', () => {
    expect(translate('kn', 'cancel')).toBe('ರದ್ದುಮಾಡಿ');
    expect(translate('hi', 'activeTitle')).toBe('मदद आ रही है');
  });

  it('falls back to English for strings not yet translated', () => {
    expect(translate('ta', 'calm')).toBe('Breathe with me');
  });

  it('maps languages to supported speech voices', () => {
    expect(speechTargetFor('kn')).toBe('kn-IN');
    expect(speechTargetFor('mr')).toBe('hi-IN');
    expect(speechTargetFor('bn')).toBe('en-IN');
  });
});
