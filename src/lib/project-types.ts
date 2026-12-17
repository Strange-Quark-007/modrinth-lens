import { getPluginLoaderNames } from '@/lib/loader-tags';
import type { LoaderTag, Project } from '@/types/modrinth';

/**
 * List every project type a project belongs to.
 *
 * `Project.project_type` only exposes the primary type, so plugin and datapack
 * projects are reported as `mod`. Loader tags from the Modrinth tag API carry
 * the real platform information: add those types back, and drop the catch-all
 * `mod` when no mod loader backs it.
 *
 * @param project - Project fields used to infer type membership.
 * @param tags - Loader tags from the Modrinth tag API.
 * @returns All matching project type tags.
 */
export function getProjectTypeTags(project: Pick<Project, 'project_type' | 'loaders'>, tags?: LoaderTag[]): string[] {
  const types = new Set<string>([project.project_type]);
  const loaders = project.loaders.map((loader) => loader.toLowerCase());

  const pluginLoaders = new Set(getPluginLoaderNames(tags));
  const datapackLoaders = new Set(
    (tags ?? []).filter((tag) => tag.supported_project_types.includes('datapack')).map((tag) => tag.name)
  );
  const modLoaders = new Set(
    (tags ?? [])
      .filter((tag) => tag.supported_project_types.includes('mod'))
      .map((tag) => tag.name)
      .filter((name) => !pluginLoaders.has(name) && !datapackLoaders.has(name))
  );

  const hasPlugin = loaders.some((loader) => pluginLoaders.has(loader));
  const hasDatapack = loaders.some((loader) => datapackLoaders.has(loader));
  const hasModLoader = loaders.some((loader) => modLoaders.has(loader));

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
