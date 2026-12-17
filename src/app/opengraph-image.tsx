import { ImageResponse } from 'next/og';

export const alt = 'Modrinth Lens - analytics and discovery for the public Modrinth catalog';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const BAR_HEIGHTS = [92, 148, 124, 196, 168, 232, 208, 276];

// Same lens mark as icon.svg, with explicit dark-theme colors because satori
// does not resolve CSS custom properties or prefers-color-scheme.
const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#222227" />
      <stop offset="100%" stop-color="#121215" />
    </linearGradient>
    <linearGradient id="stroke" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5eead4" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>
    <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#14b8a6" stop-opacity="0.05" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="24" height="24" rx="5" fill="url(#bg)" />
  <rect x="0.5" y="0.5" width="23" height="23" rx="4.5" stroke="#46464e" stroke-width="1" />
  <g stroke-linecap="round" stroke-linejoin="round">
    <path d="M14.4 14.4 18 18" stroke="url(#stroke)" stroke-width="2.25" />
    <circle cx="10.75" cy="10.75" r="5" fill="url(#lens)" stroke="url(#stroke)" stroke-width="2.1" />
    <path d="M8.28 9.33A2.85 2.85 0 0 1 11.25 7.94" stroke="#5eead4" stroke-opacity="0.8" stroke-width="1.4" />
  </g>
</svg>`;

const LOGO_SRC = `data:image/svg+xml;base64,${Buffer.from(LOGO_SVG).toString('base64')}`;

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#0b0b0f',
        color: '#f4f4f5',
        padding: '64px 72px',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* satori renders plain img only; next/image is not available here */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_SRC} width={54} height={54} alt="" />
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 600 }}>Modrinth Lens</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 8 }}>
        <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          Analytics for the Modrinth Ecosystem
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#a1a1aa' }}>
          Projects · Loaders · Minecraft Versions · Downloads · Publication Timings
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', fontSize: 26, color: '#71717a' }}>
          github.com/Strange-Quark-007/modrinth-lens
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 280 }}>
          {BAR_HEIGHTS.map((height, index) => (
            <div
              key={index}
              style={{
                width: 26,
                height,
                borderRadius: 6,
                background: index === BAR_HEIGHTS.length - 1 ? '#00af5c' : '#27272a',
              }}
            />
          ))}
        </div>
      </div>
    </div>,
    size
  );
}
