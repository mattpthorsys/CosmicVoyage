import type { GameSave } from './save_game';

export const FLIGHT_LOG_LIMIT = 40;
const channels = ['MISSION', 'HAUL', 'SCIENCE', 'TRADE', 'SERVICE', 'CREW', 'CARGO'] as const;
export type ReceiptChannel = (typeof channels)[number];

/** Display-only history. A receipt never replays an effect or authorises a claim. */
export interface FlightReceipt {
  readonly at: number;
  readonly channel: ReceiptChannel;
  readonly place: string;
  readonly message: string;
}

/** Strip control characters before a saved or generated label reaches the terminal. */
function clean(value: unknown, limit: number): string {
  return typeof value === 'string'
    ? value
        .replace(/[\p{Cc}]/gu, ' ')
        .trim()
        .slice(0, limit)
    : '';
}

/** Non-essential or malformed history must not make a voyage unrecoverable. */
export function readFlightLog(value: unknown): FlightReceipt[] {
  if (!Array.isArray(value)) return [];
  const receipts: FlightReceipt[] = [];
  for (const entry of value.slice(0, FLIGHT_LOG_LIMIT)) {
    if (!entry || !channels.includes(entry.channel) || !Number.isFinite(entry.at) || entry.at < 0) continue;
    const message = clean(entry.message, 400);
    if (message)
      receipts.push({
        at: Math.floor(entry.at),
        channel: entry.channel,
        place: clean(entry.place, 100),
        message,
      });
  }
  return receipts;
}

/** Keep newest first, including separate transactions within the same paused second. */
export function appendReceipt(
  log: readonly FlightReceipt[] | undefined,
  at: number,
  channel: ReceiptChannel,
  place: string,
  message: string
): FlightReceipt[] {
  const [receipt] = readFlightLog([{ at, channel, place, message }]);
  return receipt ? [receipt, ...(log ?? []).slice(0, FLIGHT_LOG_LIMIT - 1)] : [...(log ?? [])];
}

/** Include the receipt in a prospective checkpoint, without changing live state on a failed write. */
export function withReceipt(
  save: GameSave,
  channel: ReceiptChannel,
  place: string,
  message: string
): GameSave {
  return {
    ...save,
    flightLog: appendReceipt(save.flightLog, save.gameClockElapsedSeconds, channel, place, message),
  };
}
