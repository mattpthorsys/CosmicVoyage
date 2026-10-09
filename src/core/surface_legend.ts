import { GLYPHS } from '../constants/visual';
import { SETTLEMENT_MOTIFS } from '../constants/settlement_symbols';
import { ROVER_SPRITE } from '../constants/surface_symbols';
import type { SettlementArchetype } from '../entities/planet/surface_settlements';
import {
  clampIndex,
  getDashboardVisibleRows,
  wrapDashboardLines,
  type TextDashboardLine,
  type TextModalTableModel,
  type TextTableRow,
  type TextTone,
} from './text_ui';

export interface SurfaceLegendEntry extends TextTableRow {
  readonly archetype?: SettlementArchetype;
  readonly motif?: readonly string[];
}

export const SURFACE_LEGEND_PAGE_SIZE = 3;

/** Lists actual regional and field marks, distinguishing coloured terrain and variable creature silhouettes. */
export function createSurfaceLegendEntries(playerChar: string): SurfaceLegendEntry[] {
  return [
    { id: 'player', cells: [playerChar, 'Crew position', 'Active party or vehicle on the regional map.'] },
    { id: 'ship', cells: ['<S>', 'Parked ship', 'Landed ship and its approach brackets.'] },
    {
      id: 'resource',
      cells: ['%', 'Mineral return', 'Concentrated, unexhausted deposit on exposed ground.'],
    },
    { id: 'scanner', cells: ['^ v < >', 'Scan reticle', 'Amber arrows mark the selected scan cell.'] },
    { id: 'crosshair', cells: ['+', 'Local fix', 'Cyan cross marks the current regional position.'] },
    {
      id: 'city-urban',
      archetype: 'urban',
      cells: ['blocks', 'Urban structures', 'Low-rise roofs and transport links.'],
    },
    {
      id: 'city-sealed',
      archetype: 'sealed',
      cells: ['blocks', 'Sealed habitats', 'Sealed modules and protected links.'],
    },
    {
      id: 'city-industrial',
      archetype: 'industrial',
      cells: ['blocks', 'Industrial structures', 'Processing blocks, utility links and service yards.'],
    },
    {
      id: 'liquid',
      cells: [
        GLYPHS.BLOCK,
        'Liquid cover',
        'Water or other liquid uses terrain colour; submerged minerals are hidden.',
      ],
    },
    {
      id: 'vegetation',
      cells: [
        GLYPHS.BLOCK,
        'Coastal vegetation',
        'Muted green near water on suitable managed worlds; not a city marker.',
      ],
    },
    { id: 'high', cells: ['High', 'Relief scale', 'Upper terrain colours indicate ridges or uplands.'] },
    { id: 'low', cells: ['Low', 'Relief scale', 'Lower terrain colours indicate basins or depressions.'] },
    {
      id: 'terrain',
      cells: [GLYPHS.BLOCK, 'Terrain colour', 'Ground colour follows geology, height and local conditions.'],
    },
    {
      id: 'organism',
      cells: [
        'varies',
        'Organism silhouette',
        'Pixel body outlines in habitat view; shape and pigment vary by species.',
      ],
    },
    {
      id: 'rover',
      motif: ROVER_SPRITE.frames[0],
      cells: ['sprite', 'Field rover', 'Crew vehicle in the close habitat view.'],
    },
    {
      id: 'stunned',
      cells: ['zZ', 'Stunned organism', 'Amber body and zZ mark a temporarily incapacitated organism.'],
    },
    {
      id: 'remains',
      cells: ['varies', 'Intact remains', 'Grey creature silhouette indicates a dead organism.'],
    },
    {
      id: 'field-target',
      cells: ['[ ]', 'Selected organism', 'Cyan brackets identify the selected field contact.'],
    },
    {
      id: 'contract-target',
      cells: ['+', 'Contract match', 'Green plus marks an identified creature matching a mission.'],
    },
    {
      id: 'field-entry',
      cells: ['[<]', 'Field return', 'Habitat entry and route back to the regional map.'],
    },
    { id: 'outcrop', cells: ['^', 'Field outcrop', 'Pale rocky obstacle in the close habitat view.'] },
  ];
}

/** Builds a thin-text symbol atlas; selection scrolls complete entries rather than clipping a table column. */
export function createSurfaceLegendScreen(
  entries: SurfaceLegendEntry[],
  selectedIndex: number,
  cols: number,
  rows: number
): TextModalTableModel {
  const selected = clampIndex(selectedIndex, entries.length);
  const fullWidth = cols < 36;
  const width = Math.max(1, Math.min(68, cols - (fullWidth ? 8 : 12)));
  const footer =
    cols < 36
      ? ['Up/Dn inspect', 'PgUp/Dn page', 'Esc close']
      : cols < 64
        ? ['Up/Down inspect', 'PageUp/PageDown page', 'Esc/Left/Right close']
        : ['Up/Down inspect  PageUp/PageDown scroll  Esc/Left/Right close'];
  const dashboard: TextDashboardLine[] = [];
  let selectedStart = 0;
  entries.forEach((entry, index) => {
    if (index === selected) selectedStart = dashboard.length;
    dashboard.push(
      ...wrapDashboardLines(
        [
          {
            segments: [
              {
                text: `${index === selected ? '>' : ' '} ${entry.cells[1]}`,
                tone: index === selected ? 'cyan' : 'green',
                font: 'thick',
              },
            ],
          },
        ],
        width
      )
    );
    if (entry.archetype || entry.motif) {
      // Enlarge the same unrotated motif with terminal blocks; map art can vary
      // in size/orientation and inherits local ground colours, not a universal tint.
      const motif = entry.archetype
        ? SETTLEMENT_MOTIFS[entry.archetype][cols < 42 ? 'small' : 'medium']
        : entry.motif!;
      const tones: TextTone[] = [
        'muted',
        'normal',
        entry.archetype === 'sealed' || entry.motif ? 'cyan' : 'bright',
        entry.motif ? 'bright' : entry.archetype === 'sealed' ? 'green' : 'amber',
      ];
      for (const pixels of motif)
        dashboard.push({
          segments: [
            { text: '  ' },
            ...[...pixels].map((pixel) => ({
              text: pixel === '.' ? ' ' : GLYPHS.BLOCK,
              tone: pixel === '.' ? ('muted' as const) : tones[Number(pixel)],
            })),
          ],
        });
    } else {
      dashboard.push({
        segments: [
          {
            text: `  ${entry.cells[0]}`,
            tone: entry.id === 'stunned' ? 'amber' : entry.id === 'contract-target' ? 'green' : 'cyan',
          },
        ],
      });
    }
    dashboard.push(...wrapDashboardLines([{ segments: [{ text: entry.cells[2], tone: 'normal' }] }], width), {
      segments: [],
    });
  });
  const visibleRows = getDashboardVisibleRows(dashboard.length, rows, footer.length);
  return {
    title: cols < 36 ? 'Surface Icons' : 'Surface Icon Legend',
    subtitle: `${selected + 1}/${entries.length} / ${cols < 36 ? 'atlas' : 'surface marks'}`,
    columns: ['ICON', 'SIGNATURE', 'MEANING'],
    widths: [8, 18, 56],
    rows: entries,
    selectedIndex: selected,
    viewOffset: Math.min(selectedStart, Math.max(0, dashboard.length - visibleRows)),
    visibleRowCount: visibleRows,
    dashboard,
    dashboardFullWidth: fullWidth,
    footer,
  };
}
