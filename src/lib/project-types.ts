import type { Project } from '@/types/modrinth';

/** Loader tags that only server plugins use. */
const PLUGIN_PLATFORM_TAGS = new Set([
  'bukkit',
  'paper',
  'purpur',
  'spigot',
  'folia',
  'sponge',
  'bungeecord',
  'geyser',
  'velocity',
  'waterfall',
]);

/** Loader tags that indicate a regular mod loader. */
const MOD_LOADER_TAGS = new Set([
  'fabric',
  'forge',
  'neoforge',
  'quilt',
  'rift',
  'modloader',
  'liteloader',
  'babric',
  'bta-babric',
  'legacy-fabric',
  'ornithe',
  'nilloader',
  'java-agent',
]);

/**
 * List every project type a project belongs to.
 *
 * `Project.project_type` only exposes the primary type, so plugin and datapack
 * projects are reported as `mod`. Loaders carry the real platform information:
 * add those types back, and drop the catch-all `mod` when no mod loader backs it.
 */
export function getProjectTypeTags(project: Pick<Project, 'project_type' | 'loaders'>): string[] {
  const types = new Set<string>([project.project_type]);
  const loaders = project.loaders.map((loader) => loader.toLowerCase());
  const hasPlugin = loaders.some((loader) => PLUGIN_PLATFORM_TAGS.has(loader));
  const hasDatapack = loaders.includes('datapack');
  const hasModLoader = loaders.some((loader) => MOD_LOADER_TAGS.has(loader));

  if (hasPlugin) {
    types.add('plugin');
  }
  if (hasDatapack) {
    types.add('datapack');
  }
  if (project.project_type === 'mod' && !hasModLoader && (hasPlugin || hasDatapack)) {
    types.delete('mod');
  }

  return [...types];
}
