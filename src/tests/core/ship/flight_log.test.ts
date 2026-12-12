import { describe, expect, it } from 'vitest';
import { appendReceipt, FLIGHT_LOG_LIMIT, readFlightLog, withReceipt } from '../../../core/flight_log';
import { parseGameSave } from '../../../core/save_game';
import { depotContractFixture, depotContractSave } from '../../fixtures/depot_contracts';

describe('flight receipts', () => {
  it('bounds storage without merging real trades made while the station clock is paused', () => {
    let log = readFlightLog(undefined);
    for (let index = 0; index < 100; index++) log = appendReceipt(log, 10, 'TRADE', 'Test Port', '3 units');
    log = appendReceipt(log, 10, 'MISSION', 'Test Port', 'Claimed 320 Cr.');
    expect(log).toHaveLength(FLIGHT_LOG_LIMIT);
    expect(log[0].message).toBe('Claimed 320 Cr.');
    expect(log[1].message).toBe('3 units');
  });

  it('round trips a detached prospective save and tolerates absent or malformed history', () => {
    const save = depotContractSave(depotContractFixture());
    expect(parseGameSave(save).flightLog).toBeUndefined();
    const written = withReceipt(save, 'HAUL', 'Sol', 'Commissioned.');
    expect(save.flightLog).toBeUndefined();
    const restored = parseGameSave(JSON.stringify(written));
    expect(restored.flightLog).toEqual(written.flightLog);
    expect(restored.flightLog).not.toBe(written.flightLog);
    expect(parseGameSave({ ...save, flightLog: [null, {}, { channel: 'unknown' }] }).flightLog).toEqual([]);
    expect(
      readFlightLog([{ channel: 'SERVICE', at: 1, message: 'Paid\n10 Cr.', place: 'Sol' }])[0].message
    ).toBe('Paid 10 Cr.');
  });
});
