/** Version history range options. */
export const VERSION_RANGES = ['5', '10', '25', 'all'] as const;

/** Valid version history range option. */
export type VersionRange = (typeof VERSION_RANGES)[number];
