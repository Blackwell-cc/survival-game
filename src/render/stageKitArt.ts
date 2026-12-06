import type { DecorKind } from '../data/maps';
import type { ForestPropKind } from './forestAssets';

/** The scenery kinds of the two stage kits: every kind that is neither one of the first map props nor map 2's first props. */
export type StageKitKind = Exclude<DecorKind, ForestPropKind | OldPropKind>;
type OldPropKind = 'pineA' | 'pineB' | 'treeRound' | 'bush' | 'rockBig' | 'rockSmall' | 'fence' | 'pond' | 'windmill' | 'flowers' | 'standingStone' | 'tent' | 'campfire' | 'grassTuft';

/**
 * Codex's stage kits (art tasks N42 meadow and N43 mushroom forest, docs/art-previews/n42-stage-kit.md and n43-stage-kit.md):
 * ground patches, small flat decals and standing scenery drawn at the same 1 px per world unit as the older props.
 * The map generator places them (src/data/maps.ts clusters, patches, scatter); this table tells the renderer which picture
 * each piece uses and where it stands. Every file is optional: BootScene loads what exists in public/assets/, and a piece
 * whose picture is missing is simply not drawn.
 *
 * Codex's placing rules this follows: real size (never scaled or rotated, only flipped), sorted by the foot row in each
 * kit's JSON, the drop shadow is already painted under every prop (no second shadow), patches under decals under props,
 * light shafts added on top at 30%.
 */

/** A standing piece: canvas size and the picture row that sits on the foot point (from the kit JSON). */
interface StandingArt {
  key: string;
  h: number;
  feet: number;
}

const STANDING: Partial<Record<DecorKind, StandingArt>> = {
  mdOak: { key: 'prop_md_tree_oak', h: 128, feet: 125 },
  mdBirch: { key: 'prop_md_tree_birch', h: 128, feet: 125 },
  mdBerryBush: { key: 'prop_md_bush_berry', h: 64, feet: 61 },
  mdFlowerBush: { key: 'prop_md_bush_flowering', h: 64, feet: 61 },
  mdTallGrass: { key: 'prop_md_tall_grass', h: 48, feet: 45 },
  mdReeds: { key: 'prop_md_reeds', h: 48, feet: 45 },
  mdLog: { key: 'prop_md_log', h: 48, feet: 45 },
  mdStump: { key: 'prop_md_stump', h: 48, feet: 45 },
  mdBoulders: { key: 'prop_md_boulders', h: 96, feet: 93 },
  mdCairn: { key: 'prop_md_cairn', h: 48, feet: 45 },
  mdSignpost: { key: 'prop_md_signpost', h: 64, feet: 61 },
  mdFenceBroken: { key: 'prop_md_fence_broken', h: 64, feet: 61 },
  mdHayBale: { key: 'prop_md_hay_bale', h: 48, feet: 45 },
  mfRootArch: { key: 'prop_mf_root_arch', h: 128, feet: 125 },
  mfShelfStump: { key: 'prop_mf_shelf_stump', h: 64, feet: 61 },
  mfBushDark: { key: 'prop_mf_bush_dark', h: 64, feet: 61 },
  mfGlowReeds: { key: 'prop_mf_glow_reeds', h: 48, feet: 45 },
  mfRocks: { key: 'prop_mf_rocks', h: 96, feet: 93 },
  mfRuinPillar: { key: 'prop_mf_ruin_pillar', h: 64, feet: 61 },
  mfRuinWall: { key: 'prop_mf_ruin_wall', h: 64, feet: 61 },
  mfSignpost: { key: 'prop_mf_signpost', h: 64, feet: 61 },
};

/** Flat pieces, centred on their point: 128 px ground patches and 32 px decals. */
const FLAT: Partial<Record<DecorKind, string>> = {
  mdPatchSun: 'tile_patch_md_sungrass_a',
  mdPatchSunB: 'tile_patch_md_sungrass_b',
  mdPatchLush: 'tile_patch_md_lushgrass_a',
  mdPatchClover: 'tile_patch_md_clover_a',
  mdPatchFlowers: 'tile_patch_md_flowers_a',
  mdPatchDirt: 'tile_patch_md_dirt_a',
  mdPatchDirtB: 'tile_patch_md_dirt_b',
  mdDaisies: 'tile_decal_md_daisies',
  mdTwigs: 'tile_decal_md_twigs',
  mdPebbles: 'tile_decal_md_pebbles_path',
  mdShrooms: 'tile_decal_md_shrooms_tiny',
  mfPatchMoss: 'tile_patch_mf_moss_a',
  mfPatchMossB: 'tile_patch_mf_moss_b',
  mfPatchLeaves: 'tile_patch_mf_leaves_a',
  mfPatchRoots: 'tile_patch_mf_roots_a',
  mfPatchGlowMoss: 'tile_patch_mf_glowmoss_a',
  mfPuddle: 'tile_patch_mf_puddle_a',
  mfTinyShrooms: 'tile_decal_mf_shrooms_tiny',
  mfSpores: 'tile_decal_mf_spores',
  mfTwigs: 'tile_decal_mf_twigs',
  mfMossPebbles: 'tile_decal_mf_pebbles_moss',
};

/** A sunbeam through the forest canopy (64 × 128, one pale colour): its foot is the bright end on the ground. */
export const LIGHT_SHAFT = { key: 'tile_fx_mf_lightshaft', originY: 0.92, alpha: 0.3 } as const;

/** The meadow's drifting cloud shadow (128 × 96, one dark colour): the game sets its see-through. */
export const CLOUD_SHADOW = { key: 'tile_fx_md_cloud_shadow', alpha: 0.09 } as const;

/** Escort road stamps (64 × 64), drawn in two passes so their grass edges never cover the dirt of the stamp before. */
export const ROAD_STAMPS = {
  meadow: {
    keys: ['tile_road_md_a', 'tile_road_md_b', 'tile_road_md_c'],
    /** Wheel ruts show on stretches of the wagon road (Codex: A 35%, B 25%, C 40%). */
    weights: [0.35, 0.25, 0.4],
    /** The grass colours of the stamps' edges (n42-stage-kit.json roadComposite.grassPalette). */
    fringe: ['#3e7d36', '#448439', '#4a8c3a', '#50913f', '#579744'],
  },
  mushroom: {
    keys: ['tile_road_mf_a', 'tile_road_mf_b', 'tile_road_mf_c'],
    weights: [0.6, 0.25, 0.15],
    fringe: ['#293f33', '#2c4436', '#2f4a3a', '#35503e', '#3b5742', '#435d48'],
  },
} as const;

/** Every texture key of the kits, for BootScene to load the files that exist. */
export const STAGE_KIT_KEYS: readonly string[] = [
  ...Object.values(STANDING).map((a) => a.key),
  ...Object.values(FLAT),
  LIGHT_SHAFT.key,
  CLOUD_SHADOW.key,
  ...ROAD_STAMPS.meadow.keys,
  ...ROAD_STAMPS.mushroom.keys,
];

/** Scenery look for DECOR_LOOK (src/render/assets.ts): texture key and the origin Y that stands the piece on its foot point. */
export const STAGE_KIT_DECOR_LOOK = {
  ...Object.fromEntries(Object.entries(STANDING).map(([kind, a]) => [kind, { key: a.key, originY: (a.feet + 1) / a.h }])),
  ...Object.fromEntries(Object.entries(FLAT).map(([kind, key]) => [kind, { key, originY: 0.5 }])),
  mfLightShaft: { key: LIGHT_SHAFT.key, originY: LIGHT_SHAFT.originY },
} as Record<StageKitKind, { key: string; originY: number }>;
