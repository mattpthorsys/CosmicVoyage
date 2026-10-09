import { describe, expect, it } from 'vitest';
import { GLYPHS } from '../../../constants/visual';
import { SETTLEMENT_MOTIFS } from '../../../constants/settlement_symbols';
import { createSurfaceLegendEntries, createSurfaceLegendScreen } from '../../../core/surface_legend';

/** Reads the complete visible page as text, preserving line boundaries used by the real modal renderer. */
function pageText(model: ReturnType<typeof createSurfaceLegendScreen>): string {
  return model
    .dashboard!.slice(model.viewOffset, model.viewOffset + model.visibleRowCount)
    .map((line) => line.segments.map((segment) => segment.text).join(''))
    .join('\n');
}

describe('surface symbol atlas', () => {
  it('includes cities and all additional field markers without claiming variable organisms have a fixed glyph', () => {
    const entries = createSurfaceLegendEntries('@');
    expect(entries.map((entry) => entry.id)).toEqual(
      expect.arrayContaining([
        'city-urban',
        'city-sealed',
        'city-industrial',
        'liquid',
        'vegetation',
        'rover',
        'organism',
        'stunned',
        'remains',
        'field-target',
        'contract-target',
        'field-entry',
        'outcrop',
      ])
    );
    expect(entries.find((entry) => entry.id === 'player')?.cells[0]).toBe('@');
    expect(entries.find((entry) => entry.id === 'organism')?.cells[0]).toBe('varies');
    expect(entries.find((entry) => entry.id === 'stunned')?.cells[0]).toBe('zZ');
  });

  it.each([
    [24, 24],
    [40, 45],
    [80, 32],
    [120, 64],
  ])('keeps every selected symbol and its full meaning readable at %sx%s', (cols, rows) => {
    const entries = createSurfaceLegendEntries('@');
    entries.forEach((entry, index) => {
      const model = createSurfaceLegendScreen(entries, index, cols, rows);
      const text = pageText(model).replace(/\s+/g, ' ');
      expect(text).toContain(`> ${entry.cells[1]}`);
      expect(text).toContain(entry.cells[2]);
      const width = cols - (cols < 36 ? 8 : 12);
      expect(model.title.length).toBeLessThanOrEqual(width);
      expect(model.subtitle!.length).toBeLessThanOrEqual(width);
      for (const line of model.dashboard!) {
        expect(
          line.segments.reduce((length, segment) => length + segment.text.length, 0)
        ).toBeLessThanOrEqual(width);
      }
    });
  });

  it.each(['urban', 'sealed', 'industrial'] as const)(
    'enlarges the same %s motif used on the surface',
    (archetype) => {
      const entries = createSurfaceLegendEntries('@');
      const index = entries.findIndex((entry) => entry.archetype === archetype);
      const model = createSurfaceLegendScreen(entries, index, 80, 45);
      const lines = model.dashboard!.slice(model.viewOffset + 1, model.viewOffset + 5);
      expect(lines.map((line) => line.segments.map((segment) => segment.text).join(''))).toEqual(
        SETTLEMENT_MOTIFS[archetype].medium.map(
          (pixels) => `  ${[...pixels].map((pixel) => (pixel === '.' ? ' ' : GLYPHS.BLOCK)).join('')}`
        )
      );
      expect(
        lines.some((line) =>
          line.segments.some((segment) => segment.tone === (archetype === 'sealed' ? 'green' : 'amber'))
        )
      ).toBe(true);
    }
  );

  it('clamps out-of-range selection to the final entry with its entire description visible', () => {
    const entries = createSurfaceLegendEntries('@');
    const model = createSurfaceLegendScreen(entries, 1000, 40, 45);
    expect(model.selectedIndex).toBe(entries.length - 1);
    expect(pageText(model)).toContain('Field outcrop');
    expect(pageText(model)).toContain('Pale rocky obstacle');
  });
});
