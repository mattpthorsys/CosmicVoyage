import type { SettlementArchetype } from '../entities/planet/surface_settlements';

export type SettlementMotif = readonly string[];

// Regional symbols, not streets measured in metres. Dots preserve the ground;
// indices 0..3 identify links, shadows, roofs and small instrument-visible lights.
export const SETTLEMENT_MOTIFS: Record<
  SettlementArchetype,
  { small: SettlementMotif; medium: SettlementMotif; large: SettlementMotif }
> = {
  urban: {
    small: ['12.', '11.', '.03'],
    medium: ['12.1', '11.3', '..00', '221.'],
    large: ['.1122.', '.1222.', '00..00', '..00..', '221.1.', '211.3.'],
  },
  sealed: {
    small: ['121', '1.1', '131'],
    medium: ['.11.', '1221', '1231', '.11.'],
    large: ['.1111.', '122221', '12..21', '12..21', '122231', '.1111.'],
  },
  industrial: {
    small: ['11.', '22.', '.03'],
    medium: ['..33', '1122', '1122', '..00'],
    large: ['1122..', '1122.3', '..00..', '221100', '2211..', '...33.'],
  },
};
