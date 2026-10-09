import { describe, expect, it, vi } from 'vitest';
import { createSurfaceScreenLayout, type SurfaceVehicleOverlayModel } from '../../core/surface_ui';
import { DrawingContext } from '../../rendering/drawing_context';
import { ScreenBuffer } from '../../rendering/screen_buffer';
import { SurfaceTelemetryRenderer } from '../../rendering/scenes/surface_telemetry_renderer';

/** Uses the production terminal buffer to record exact telemetry text bounds. */
function display(cols: number, rows: number) {
  const canvas = { width: cols * 8, height: rows * 8 } as HTMLCanvasElement;
  const context = {
    font: '',
    textBaseline: '',
    fillStyle: '',
    fillText: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
  };
  const buffer = new ScreenBuffer(canvas, context as unknown as CanvasRenderingContext2D);
  buffer.updateDimensions(cols, rows, 8, 8);
  const renderer = new SurfaceTelemetryRenderer(buffer, new DrawingContext(buffer));
  return { renderer, text: vi.spyOn(buffer, 'drawString') };
}

/** Supplies surface readings, including a casualty, without any canvas menu state. */
function readings(): SurfaceVehicleOverlayModel {
  return {
    dateTime: '01 Jan 2200 AD 00:00',
    notifications: ['A weak biological signal was detected nearby.'],
    deployed: true,
    moving: false,
    available: true,
    onFoot: false,
    fuel: 75,
    maxFuel: 100,
    cargo: 5,
    cargoCapacity: 20,
    crew: [
      { name: 'Alex Chen', hitPoints: 100, maxHitPoints: 100 },
      { name: 'Maya Singh', hitPoints: 0, maxHitPoints: 100 },
    ],
    shipDistance: { distanceKm: 12.8, direction: 'NW' },
    settlement: 'Meridian Habitat 01',
  };
}

describe('responsive surface telemetry', () => {
  it.each([
    [24, 24],
    [40, 45],
    [80, 45],
    [120, 64],
  ])('keeps telemetry on screen without a duplicate command menu at %sx%s', (cols, rows) => {
    const model = readings();
    const layout = createSurfaceScreenLayout(cols, rows, model.crew);
    const { renderer, text } = display(cols, rows);
    renderer.draw(model, layout);
    for (const [value, x, y] of text.mock.calls) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + value.length).toBeLessThanOrEqual(cols);
      expect(y).toBeLessThan(rows);
      const terrain = layout.viewport;
      expect(y < terrain.y || y >= terrain.y + terrain.height || x >= terrain.x + terrain.width).toBe(true);
    }
    const rendered = text.mock.calls.map(([value]) => value).join(' ');
    expect(rendered).toContain('DEAD');
    expect(rendered).toContain('25%');
    expect(rendered).toContain('5.0/20 m^3');
    expect(rendered).toContain('SECTOR');
    expect(rendered).not.toMatch(/SCIENCE LOG|SCAN|MISSIONS|Enter act|select/);
    expect(layout.notificationsY + 1).toBeLessThan(rows);
  });

  it('gives freed command rows to terrain without changing scanner and telemetry geometry', () => {
    const layout = createSurfaceScreenLayout(80, 45, readings().crew);
    expect(layout.viewport.height).toBe(32);
    expect(layout.resourcesY).toBe(layout.viewport.y + layout.viewport.height + 1);
    expect(layout.notificationsY + 2).toBe(45);
  });

  it('preserves a casualty warning in a small footer with an unusually large crew', () => {
    const model = readings();
    model.crew = Array.from({ length: 12 }, (_, index) => ({
      name: `Crew ${index}`,
      hitPoints: index === 11 ? 0 : 100,
      maxHitPoints: 100,
    }));
    const layout = createSurfaceScreenLayout(40, 45, model.crew);
    const { renderer, text } = display(40, 45);
    renderer.draw(model, layout);
    expect(text.mock.calls.map(([value]) => value).join(' ')).toContain('DEAD');
    expect(layout.notificationsY + 1).toBeLessThan(45);
    expect(layout.viewport.height).toBeGreaterThan(0);
  });
});
