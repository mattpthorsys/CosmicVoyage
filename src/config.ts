// Change this one value to alter the physical size of the interstellar grid. Derived
// ranges, noise scales, densities, and movement costs below preserve their light-year scale.
const HYPERSPACE_CELL_LIGHT_YEARS = 1;
const REFERENCE_HYPERSPACE_CELL_LIGHT_YEARS = 3.26;
const HYPERSPACE_CELL_LINEAR_SCALE = REFERENCE_HYPERSPACE_CELL_LIGHT_YEARS / HYPERSPACE_CELL_LIGHT_YEARS;
const HYPERSPACE_CELL_AREA_RATIO = 1 / HYPERSPACE_CELL_LINEAR_SCALE ** 2;
const GALACTIC_LOCAL_SYSTEM_DENSITY_PC3 = 0.08;
const GALACTIC_PROJECTION_HALF_DEPTH_PC = 50;
const GALACTIC_NAVIGABLE_SAMPLE_FRACTION = 0.013;

// Basic types for configuration values - can be expanded later if needed
// We are letting TypeScript infer most types here for simplicity during the initial port.
export const CONFIG = {
  // --- Core Settings ---
  SEED: 'haunting beauty',
  LOG_LEVEL: 'INFO', // Set to DEBUG to capture more detail during testing, INFO for release
  TARGET_RESOLUTION_WIDTH: 1920, // Target reference width (scaling not fully implemented based on this yet)

  // --- Font & Display ---
  CHAR_ASPECT_RATIO: 1.0, // Explicitly 1.0 for square characters assumed by logic
  CHAR_SCALE: 2, // Scales the base font size
  FONT_SIZE_PX: 8, // Base size in pixels
  FONT_FAMILY: '"PxPlus_IBM_CGA", "Courier New", Courier, monospace',
  THIN_FONT_FAMILY: '"PxPlus_IBM_CGAthin", "Courier New", Courier, monospace',

  // --- Player / Start ---
  PLAYER_START_X: 0, // Initial world X
  PLAYER_START_Y: 0, // Initial world Y
  STARTING_HUB_OFFSET_X: 1,
  STARTING_HUB_OFFSET_Y: 0,
  PLAYER_CHAR: '@',
  PLAYER_COLOUR: '#00A0A0',
  INITIAL_FUEL: 500,
  MAX_FUEL: 500,
  INITIAL_CARGO_CAPACITY: 100,
  INITIAL_CREDITS: 5000, // Temporary observatory playtest allowance; normal starting balance is 1000.
  TEST_CREDIT_GRANT: 10000, // Hold Shift and press K, Y, R for repeatable playtest funds.
  DEFAULT_VIEW_SCALE: 1.0,

  // --- Movement / Physics ---
  HYPERSPACE_MOVE_INTERVAL_MS: 145 / HYPERSPACE_CELL_LINEAR_SCALE,
  HYPERSPACE_FINE_MOVE_INTERVAL_MS: 260 / HYPERSPACE_CELL_LINEAR_SCALE,
  HYPERSPACE_BOOST_MOVE_INTERVAL_MS: 70 / HYPERSPACE_CELL_LINEAR_SCALE,
  SYSTEM_MOVE_INCREMENT: 3e10, // World units per input step in system view (adjust for speed)
  SYSTEM_ORBIT_SPEED_FACTOR: 0.01, // How fast planets orbit (higher is faster)
  LANDING_DISTANCE: 8.3e10, // Max distance from planet/starbase center to allow landing action prompt //
  FINE_CONTROL_FACTOR: 0.1, // Speed reduction factor for fine movement (e.g., holding Shift)
  BOOST_FACTOR: 5.0, // Multiplier for speed when boosting

  // --- Fuel & Economy ---
  HYPERSPACE_FUEL_COST: 10, // Fuel cost to jump between systems (Currently applies on entry)
  HYPERSPACE_MOVE_FUEL_COST: 0.35 / HYPERSPACE_CELL_LINEAR_SCALE,
  SYSTEM_MOVE_FUEL_COST: 0.0, // Fuel cost per move update within a system (Set > 0 to enable)
  FUEL_PER_CREDIT: 10, // Units of fuel bought per credit at starbase
  MINERAL_SELL_PRICE: 5, // Credits received per unit of mineral sold
  TRADE_BUY_MARKUP: 1.35,
  TRADE_SELL_MARKDOWN: 0.85,
  TRADE_DEPOT_STOCK_UNITS: 12,

  // --- Input Keys --- (Using KeyboardEvent.key values - Case sensitive!)
  KEY_BINDINGS: {
    MOVE_UP: 'ArrowUp',
    MOVE_DOWN: 'ArrowDown',
    MOVE_LEFT: 'ArrowLeft',
    MOVE_RIGHT: 'ArrowRight',
    MOVE_UP_LEFT: 'Numpad7',
    MOVE_UP_RIGHT: 'Numpad9',
    MOVE_DOWN_LEFT: 'Numpad1',
    MOVE_DOWN_RIGHT: 'Numpad3',
    FINE_CONTROL: 'Shift',
    BOOST: 'Control',
    PAGE_UP: 'PageUp',
    PAGE_DOWN: 'PageDown',
    ENTER_SYSTEM: 'Enter',
    PRIMARY_ACTION: ' ',
    CYCLE_TARGET: 'Tab',
    MORE_COMMANDS: '.',
    TARGET_MENU: 'n',
    SHIP_MENU: 'o',
    ROVER_CARGO: 'i',
    MISSION_JOURNAL: 'j',
    SCIENCE_LOG: 'x',
    OBSERVATORY: 'f',
    COMMUNICATIONS: 'h',
    ORBIT_DOSSIER: 'd',
    ORBIT_SETTLEMENTS: 'u',
    BIOLOGY_SITE: 'b',
    BIOLOGY_COLLECT: 'c',
    BIOLOGY_SHOOT: 'k',
    BIOLOGY_WAIT: 'w',
    HELP: '?',
    TOGGLE_PROFILER: 'F3',
    GAME_MENU: 'F10',
    GALAXY_MAP: 'g',
    GALAXY_RECENTER: 'Home',
    APPROACH_TARGET: 'a',
    LEAVE_SYSTEM: 'Backspace',
    // Assign 'l' to a single, representative action name
    ACTIVATE_LAND_LIFTOFF: 'l',
    SCAN: 'v',
    MINE: 'm',
    TRADE: 't',
    REFUEL: 'r',
    PEEK_SYSTEM: 's', // Compatibility alias for the shared local survey key.
    SCAN_SYSTEM_OBJECT: 's', // Changed from PEEK_SYSTEM
    DOWNLOAD_LOG: 'p',
    INFO_TEST: 'F4',
    QUIT: 'Escape',
    ZOOM_IN: '=', // Using '=' for the key next to backspace (often shares with '+')
    ZOOM_OUT: '-', // Using '-' for the key next to '0'
    ZOOM_IN_NUMPAD: 'NumpadAdd', // '+' on Numpad
    ZOOM_OUT_NUMPAD: 'NumpadSubtract', // '-' on Numpad
  },

  // --- Planet Surface ---
  PLANET_MAP_BASE_SIZE: 512, // Target size for heightmap generation (actual will be power of 2 + 1)
  PLANET_SURFACE_ROUGHNESS: 0.7, // Diamond-Square roughness factor
  PLANET_HEIGHT_LEVELS: 256, // Number of distinct altitude levels/colours
  PLANET_SURFACE_VIEW_WIDTH: 92,
  PLANET_SURFACE_VIEW_HEIGHT: 68,
  PLANET_SURFACE_CELL_VIEW_SCALE: 3,
  MINING_RATE_FACTOR: 5, // Base number of minerals mined per action (scales with richness)
  TERRAIN_VEHICLE_CARGO_CAPACITY: 50,
  TERRAIN_VEHICLE_MAX_FUEL: 120,
  TERRAIN_VEHICLE_MOVE_FUEL_BASE: 0.18,
  TERRAIN_VEHICLE_ALTITUDE_FUEL_FACTOR: 0.42,
  TERRAIN_VEHICLE_REPLACEMENT_COST: 4200,
  FOOT_TRAVEL_DAMAGE_CHANCE: 0.18,

  // --- Hyperspace Generation ---
  // A sparse, unbiased catalogue sampled from a physical slab through the Galactic plane.
  STAR_DENSITY:
    GALACTIC_LOCAL_SYSTEM_DENSITY_PC3 *
    2 *
    GALACTIC_PROJECTION_HALF_DEPTH_PC *
    GALACTIC_NAVIGABLE_SAMPLE_FRACTION *
    (HYPERSPACE_CELL_LIGHT_YEARS / 3.26156) ** 2,
  GALACTIC_LOCAL_SYSTEM_DENSITY_PC3,
  GALACTIC_PROJECTION_HALF_DEPTH_PC,
  GALACTIC_NAVIGABLE_SAMPLE_FRACTION,
  BROWN_DWARF_DENSITY: 0.035 * HYPERSPACE_CELL_AREA_RATIO,
  STAR_CHECK_HASH_SCALE: 10000, // Divisor for hash check
  DEEP_SPACE_PHENOMENA_SCALE: 1000000,
  HYPERSPACE_CELL_LIGHT_YEARS,
  REFERENCE_HYPERSPACE_CELL_LIGHT_YEARS,
  HYPERSPACE_CELL_LINEAR_SCALE,
  HYPERSPACE_CELL_AREA_RATIO,
  GALAXY_MODEL_VERSION: 8,
  GALACTIC_SOLAR_RADIUS_PC: 8150,
  GALACTIC_DISK_RADIUS_PC: 16000,
  GALACTIC_BAR_ANGLE_DEG: 30.5,
  GALACTIC_BAR_HALF_LENGTH_PC: 5000,
  GALACTIC_MAX_RESOLVED_SYSTEMS_PER_CELL: 3,
  // Human space was deliberately expanded to three times the original design radius.
  HUMAN_CORE_RADIUS_LY: 1500,
  HUMAN_SETTLED_RADIUS_LY: 3000,
  HUMAN_FRONTIER_RADIUS_LY: 4500,
  CORE_SETTLEMENT_DENSITY_MULTIPLIER: 5,
  AUTOMATED_DEPOT_INNER_RADIUS_LY: 3300,
  AUTOMATED_DEPOT_OUTER_RADIUS_LY: 12000,
  DEPOT_COMMUNICATIONS_RADIUS_LY: 60,
  NORMAL_STAR_DETECTION_RADIUS_CELLS: 2 * Math.round(18 * HYPERSPACE_CELL_LINEAR_SCALE),
  NORMAL_STAR_OVERLAY_RADIUS_CELLS: Math.round(9 * HYPERSPACE_CELL_LINEAR_SCALE),
  MAX_STAR_DETECTION_RADIUS_CELLS: 2 * Math.round(180 / HYPERSPACE_CELL_LIGHT_YEARS),
  MIN_STAR_DETECTION_RADIUS_CELLS: 2 * Math.round(8 / HYPERSPACE_CELL_LIGHT_YEARS),
  MAX_STAR_OVERLAY_RADIUS_CELLS: Math.round(60 / HYPERSPACE_CELL_LIGHT_YEARS),
  BROWN_DWARF_DETECTION_RADIUS_CELLS: 2 * Math.round(36 / HYPERSPACE_CELL_LIGHT_YEARS),
  DEEP_SPACE_PHENOMENA_DETECTION_RADIUS_CELLS: Math.round(30 * HYPERSPACE_CELL_LINEAR_SCALE),
  ROGUE_PLANET_VISIBILITY_RADIUS_CELLS: 2 * Math.round(60 * HYPERSPACE_CELL_LINEAR_SCALE),
  STARBASE_MARKER_NEAR_RADIUS_CELLS: Math.round(20 * HYPERSPACE_CELL_LINEAR_SCALE),
  STARBASE_MARKER_FADE_RADIUS_CELLS: Math.round(42 * HYPERSPACE_CELL_LINEAR_SCALE),
  COMPACT_REMNANT_INFLUENCE_RADIUS_CELLS: Math.round(8 * HYPERSPACE_CELL_LINEAR_SCALE),
  INTERSTELLAR_MEDIUM_SCALE: 0.018 / HYPERSPACE_CELL_LINEAR_SCALE,
  NEBULA_SCALE: 0.05 / HYPERSPACE_CELL_LINEAR_SCALE,
  NEBULA_INTENSITY: 1, // How much nebula colour affects background (0-1)
  NEBULA_SPARSITY: 0.52, // Higher values make nebulae rarer and more region-based.
  NEBULA_COLOURS: [
    { r: 42, g: 7, b: 13 },
    { r: 16, g: 42, b: 58 },
    { r: 8, g: 5, b: 4 },
  ],
  NEBULA_CACHE_PRECISION: 2, // Decimal places for Perlin noise cache keys
  CELL_BLOCK_SIZE: 1,

  // --- System View ---
  SYSTEM_VIEW_SCALE: 4.987e9, // Approx. (1 AU in meters / 30 cells)
  SYSTEM_EDGE_RADIUS_FACTOR: 1.5,
  MAX_PLANETS_PER_SYSTEM: 9,
  PLANET_MAIN_VIEW_RADIUS: 3,
  MINIMAP_SIZE_FACTOR: 0.15,
  STARBASE_ORBIT_DISTANCE: 1.496e11,

  // --- System View Star Background ---
  STAR_BACKGROUND_COLORS: ['#6A8DFF40', '#FF9A5A40', '#80808040'],
  STAR_BACKGROUND_CHARS: ['.', ',', '`'],
  STAR_BACKGROUND_LAYERS: [
    { factor: 1e-8, density: 0.006, scale: 1000 },
    { factor: 5e-8, density: 0.004, scale: 800 },
  ],

  // --- Colours ---
  DEFAULT_BG_COLOUR: '#000000',
  DEFAULT_FG_COLOUR: '#FFFFFF',
  STATUS_BAR_BG_COLOUR: '#000000',
  ORBIT_COLOUR_MAIN: '#777777',
  ORBIT_COLOUR_MINIMAP: '#444444',
  STARBASE_COLOUR: '#00FFFF',
  TRANSPARENT_COLOUR: 'transparent',

  // --- Status Bar Themes ---
  // -- Default Theme (Amber based) --
  SB_FG_COLOUR_DEFAULT: '#FFA500', // Amber
  SB_COLOR_HEADING_DEFAULT: '#FFC864', // Lighter Amber/Yellow
  SB_COLOR_HIGHLIGHT_DEFAULT: '#FFD700', // Gold/Bright Yellow
  SB_COLOR_WARNING_DEFAULT: '#DAA520', // Goldenrod/Dark Yellow
  SB_COLOR_EMERGENCY_DEFAULT: '#DC143C', // Crimson Red
  // -- Tan/Orangish Theme --
  SB_FG_COLOUR_TAN: '#D2B48C', // Tan
  SB_COLOR_HEADING_TAN: '#FFDEAD', // Navajo White
  SB_COLOR_HIGHLIGHT_TAN: '#FFA07A', // Light Salmon
  SB_COLOR_WARNING_TAN: '#CD853F', // Peru (Brownish-Orange)
  SB_COLOR_EMERGENCY_TAN: '#B22222', // Firebrick Red

  // --- Popup ---
  POPUP_BG_COLOUR: '#ADD8E6',
  POPUP_FG_COLOUR: '#000000',
  POPUP_BORDER_COLOUR: '#000000',
  POPUP_MAX_WIDTH_FRACTION: 0.6,
  POPUP_MAX_HEIGHT_FRACTION: 0.7,
  POPUP_PADDING_X: 2,
  POPUP_PADDING_Y: 1,

  // --- Terminal Overlay Themes ---
  // -- Dark Theme (Default) --
  TRM_FG_COLOUR_DARK: '#00AA66',
  TRM_COLOR_HEADING_DARK: '#00CCAA',
  TRM_COLOR_HIGHLIGHT_DARK: '#00FF66',
  TRM_COLOR_WARNING_DARK: '#A5A533',
  TRM_COLOR_EMERGENCY_DARK: '#FF0033',
  // -- Light Theme --
  TRM_FG_COLOUR_LIGHT: '#005522',
  TRM_COLOR_HEADING_LIGHT: '#007755',
  TRM_COLOR_HIGHLIGHT_LIGHT: '#00AA00',
  TRM_COLOR_WARNING_LIGHT: '#886600',
  TRM_COLOR_EMERGENCY_LIGHT: '#CC0000',
  // -- Common Terminal Settings --
  TRM_TYPE_SPEED_SEC: 60,
  TRM_MSG_DURATION: 15000,
  TRM_FADE_DURATION: 1500,
  TRM_MAX_MESSAGES: 25,
  TRM_CURSOR_CHAR: '█',
  TRM_CURSOR_RATE_MS: 200,

  // --- Astrometric Overlay ---
  ASTROMETRIC_OVERLAY_EMIT_MS: 4600,
  ASTROMETRIC_OVERLAY_DURATION_MS: 4600,
  ASTROMETRIC_OVERLAY_FADE_MS: 1400,
  ASTROMETRIC_OVERLAY_LINE_DRAW_MS: 320,
  ASTROMETRIC_OVERLAY_TYPE_SPEED: 95,
  ASTROMETRIC_OVERLAY_MAX_ITEMS: 3,

  // --- Other Gameplay/UI ---
  SYSTEM_EDGE_LEAVE_FACTOR: 0.8,
  STAR_SCAN_DISTANCE_MULTIPLIER: 2.0,
  LIFTOFF_DISTANCE_FACTOR: 0.1,
  ORBIT_TIME_SCALE_FACTOR: 10000,

  // --- UI Text ---
  POPUP_CLOSE_TEXT: '← Close →',
};
