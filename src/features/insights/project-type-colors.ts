import { CHART_PALETTE } from '@/constants/constants';
import type { BaseProjectType } from '@/types/types';

/** Chart colors for each downloadable project type. */
export const PROJECT_TYPE_COLORS: Record<BaseProjectType, string> = {
  mod: CHART_PALETTE.emerald,
  resourcepack: CHART_PALETTE.sky,
  datapack: CHART_PALETTE.amber,
  modpack: CHART_PALETTE.violet,
  shader: CHART_PALETTE.rose,
  plugin: CHART_PALETTE.teal,
};
