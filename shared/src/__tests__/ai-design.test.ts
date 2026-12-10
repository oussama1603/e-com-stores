import { describe, expect, it } from 'vitest';
import { aiDesignSchema, applyAiDesign } from '../schemas/design.js';
import { createDefaultTheme, parseStoreTheme } from '../schemas/theme.js';

const answer = (extra: Record<string, unknown>) =>
  aiDesignSchema.parse({ sections: [{ type: 'hero', variant: 'fullBleed' }], ...extra });

describe('applyAiDesign', () => {
  it('uses a dark header and a light hero when the AI picks them', () => {
    const theme = applyAiDesign(
      answer({ header: { layout: 'classic', style: 'dark' }, heroBackground: 'light' }),
      createDefaultTheme(),
    );
    expect(theme.header.style).toBe('dark');
    const hero = theme.sections.find((s) => s.type === 'hero');
    expect(hero).toMatchObject({ layout: 'fullBleed', background: 'light' });
  });

  it('keeps the current hero background when the AI gives none', () => {
    const theme = applyAiDesign(answer({ heroBackground: 'grey' }), createDefaultTheme());
    expect(theme.sections.find((s) => s.type === 'hero')).toMatchObject({ background: 'tinted' });
  });

  it('gives themes saved before the option the tinted hero', () => {
    const stored = JSON.parse(JSON.stringify(createDefaultTheme())) as {
      sections: Record<string, unknown>[];
    };
    for (const section of stored.sections) delete section.background;
    const hero = parseStoreTheme(stored).sections.find((s) => s.type === 'hero');
    expect(hero).toMatchObject({ background: 'tinted' });
  });

  it('applies button shape, title weight and alignment and the slim bar', () => {
    const theme = applyAiDesign(
      answer({
        buttonShape: 'pill',
        headingWeight: 'semibold',
        headingAlign: 'center',
        header: { layout: 'bar', style: 'dark' },
      }),
      createDefaultTheme(),
    );
    expect(theme).toMatchObject({
      buttonShape: 'pill',
      headingWeight: 'semibold',
      headingAlign: 'center',
      header: { layout: 'bar', style: 'dark' },
    });
  });
});
