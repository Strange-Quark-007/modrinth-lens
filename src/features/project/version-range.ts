export const VERSION_RANGES = ['5', '10', '25', '50', 'all'] as const;

export type VersionRange = (typeof VERSION_RANGES)[number];
