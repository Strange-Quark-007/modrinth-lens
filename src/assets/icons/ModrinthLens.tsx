import { cn } from 'cn';
import { useId } from 'react';

type ModrinthLensProps = React.SVGProps<SVGSVGElement>;

const ModrinthLens = ({ className = 'size-6', ...props }: ModrinthLensProps) => {
  const id = useId();
  const bgId = `${id}-bg`;
  const glowId = `${id}-glow`;
  const strokeId = `${id}-stroke`;
  const lensId = `${id}-lens`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      className={cn(
        '[--lens-start:#0d9488] [--lens-end:#0f766e] [--lens-glow:#0d9488]',
        'dark:[--lens-start:#5eead4] dark:[--lens-end:#14b8a6] dark:[--lens-glow:#2dd4bf]',
        className
      )}
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--card)" />
          <stop offset="100%" stopColor="color-mix(in oklch, var(--background) 55%, var(--secondary))" />
        </linearGradient>

        <radialGradient id={glowId} cx="0.45" cy="0.45" r="0.55">
          <stop offset="0%" stopColor="var(--lens-glow)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--lens-glow)" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--lens-start)" />
          <stop offset="100%" stopColor="var(--lens-end)" />
        </linearGradient>

        <linearGradient id={lensId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--lens-glow)" stopOpacity="0.2" />
          <stop offset="100%" stopColor="var(--lens-end)" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="24" height="24" rx="6" fill={`url(#${bgId})`} />
      <rect x="0" y="0" width="24" height="24" rx="6" fill={`url(#${glowId})`} />
      <rect x="0.5" y="0.5" width="23" height="23" rx="5.5" stroke="var(--border)" strokeWidth="1" />

      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.4 14.4 18 18" stroke={`url(#${strokeId})`} strokeWidth="2.25" />
        <circle cx="10.75" cy="10.75" r="5" fill={`url(#${lensId})`} stroke={`url(#${strokeId})`} strokeWidth="2.1" />
        <path
          d="M8.28 9.33A2.85 2.85 0 0 1 11.25 7.94"
          stroke="var(--lens-start)"
          strokeOpacity="0.8"
          strokeWidth="1.4"
        />
      </g>
    </svg>
  );
};

export default ModrinthLens;
