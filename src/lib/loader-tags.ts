import type { LoaderTag } from '@/types/modrinth';
import type { BaseProjectType } from '@/types/types';

/**
 * Loader names the tag API reports as plugin-capable.
 *
 * @param tags - Loader tags from the Modrinth tag API.
 */
export function getPluginLoaderNames(tags: LoaderTag[] | undefined): string[] {
  return (tags ?? []).filter((tag) => tag.supported_project_types.includes('plugin')).map((tag) => tag.name);
}

/**
 * Loader names the tag API reports for a project type.
 *
 * The API lists plugin platforms (Paper, Spigot, ...) as `mod` loaders too, so
 * they are only shown under `plugin`.
 *
 * @param tags - Loader tags from the Modrinth tag API.
 * @param projectType - Project type whose loaders are requested.
 */
export function getLoaderNamesForType(tags: LoaderTag[] | undefined, projectType: BaseProjectType): string[] {
  const pluginLoaders = new Set(getPluginLoaderNames(tags));
  return (tags ?? [])
    .filter((tag) => tag.supported_project_types.includes(projectType))
    .map((tag) => tag.name)
    .filter((name) => projectType === 'plugin' || !pluginLoaders.has(name));
}
