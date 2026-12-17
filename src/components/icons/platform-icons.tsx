'use client';

import { HardDriveIcon } from 'lucide-react';
import { type SVGProps, useId } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function ClientIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9.75 17 9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2"
      />
    </svg>
  );
}

export function FabricIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path fill="none" d="M0 0h24v24H0z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={23}
        d="m820 761-85.6-87.6c-4.6-4.7-10.4-9.6-25.9 1-19.9 13.6-8.4 21.9-5.2 25.4 8.2 9 84.1 89 97.2 104 2.5 2.8-20.3-22.5-6.5-39.7 5.4-7 18-12 26-3 6.5 7.3 10.7 18-3.4 29.7-24.7 20.4-102 82.4-127 103-12.5 10.3-28.5 2.3-35.8-6-7.5-8.9-30.6-34.6-51.3-58.2-5.5-6.3-4.1-19.6 2.3-25 35-30.3 91.9-73.8 111.9-90.8"
        transform="matrix(.08671 0 0 .0867 -49.8 -56)"
      />
    </svg>
  );
}

export function ForgeIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={1.5}
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path fill="none" d="M0 0h24v24H0z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        d="M2 7.5h8v-2h12v2s-7 3.4-7 6 3.1 3.1 3.1 3.1l.9 3.9H5l1-4.1s3.8.1 4-2.9c.2-2.7-6.5-.7-8-6"
      />
    </svg>
  );
}

export function NeoForgeIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={1.5}
      clipRule="evenodd"
      viewBox="0 0 100 100"
      aria-hidden="true"
      {...props}
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={8.33}
        d="M61.098 32.028V6.529L84.001 26.74v52.944L50.38 93.608 16.759 79.684V26.74L39.662 6.529v25.499m.143-6.601h21.15M34.23 54.498v7.815m31.54-7.815v7.815m-18.735 15.32h6.692M21.719 51.608 6.492 44.885m15.227 18.697L6.492 70.305m72.551-18.697 15.227-6.723M79.043 63.582l15.227 6.723"
      />
    </svg>
  );
}

export function BabricIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m12.35 5.89-.01.01c-1.75 1.47-6.67 5.23-9.7 7.86-.55.47-.67 1.62-.2 2.17 1.8 2.04 3.8 4.27 4.45 5.04.63.72 2.02 1.42 3.11.52 1.8-1.49 6.78-5.48 9.62-7.79"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19.59 13.66c-.25-.33-1.57-2.13-.54-3.41.47-.61 1.56-1.04 2.25-.26.57.63.93 1.56-.29 2.57-.35.29-.83.68-1.39 1.14-.01-.01-.02-.03-.03-.04"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m19.63 13.71-.01-.01c-.01-.01-.02-.03-.03-.04-.94-1.07-5.15-5.52-7.25-7.76-.58-.61-1.01-1.06-1.16-1.23-.27-.3-1.27-1.02.45-2.2 1.35-.92 1.85-.49 2.25-.09l7.42 7.6"
      />
      <path
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={0.25}
        d="M10.635 14.774c.164-.257.246-.555.246-.876C10.881 12 9.258 12 8.07 12a.81.81 0 0 0-.82.804v4.39c0 .443.369.805.82.805.085-.002 1.473.008 1.508-.008.811-.024 1.672-.338 1.672-2.002 0-.266-.074-.796-.615-1.215Zm-1.016-.876a.5.5 0 0 1-.213.394h-.008a.66.66 0 0 1-.394.129H8.48v-1.038h.524c.336 0 .615.233.615.515Zm-.32 2.895h-.82v-1.038h.82c.416-.003.756.385.558.732-.09.177-.312.306-.558.306Z"
      />
    </svg>
  );
}

export function BtaBabricIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m12.35 5.89-.01.01c-1.75 1.47-6.67 5.23-9.7 7.86-.55.47-.67 1.62-.2 2.17 1.8 2.04 3.8 4.27 4.45 5.04.63.72 2.02 1.42 3.11.52 1.8-1.49 6.78-5.48 9.62-7.79"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19.59 13.66c-.25-.33-1.57-2.13-.54-3.41.47-.61 1.56-1.04 2.25-.26.57.63.93 1.56-.29 2.57-.35.29-.83.68-1.39 1.14-.01-.01-.02-.03-.03-.04"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m19.63 13.71-.01-.01c-.01-.01-.02-.03-.03-.04-.94-1.07-5.15-5.52-7.25-7.76-.58-.61-1.01-1.06-1.16-1.23-.27-.3-1.27-1.02.45-2.2 1.35-.92 1.85-.49 2.25-.09l7.42 7.6"
      />
      <path
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={0.25}
        d="M10.635 14.774c.164-.257.246-.555.246-.876C10.881 12 9.258 12 8.07 12a.81.81 0 0 0-.82.804v4.39c0 .443.369.805.82.805.085-.002 1.473.008 1.508-.008.811-.024 1.672-.338 1.672-2.002 0-.266-.074-.796-.615-1.215Zm-1.016-.876a.5.5 0 0 1-.213.394h-.008a.66.66 0 0 1-.394.129H8.48v-1.038h.524c.336 0 .615.233.615.515Zm-.32 2.895h-.82v-1.038h.82c.416-.003.756.385.558.732-.09.177-.312.306-.558.306Z"
      />
      <path stroke="currentColor" strokeLinecap="round" d="M13.3 11v3M12 13.25l2.598-1.5M14.598 13.25 12 11.75" />
    </svg>
  );
}

export function JavaAgentIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m18 2 4 4M17 7l3-3M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6"
      />
    </svg>
  );
}

export function LegacyFabricIcon(props: IconProps) {
  const clipId = useId();

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" clipPath={`url(#${clipId})`}>
        <path
          strokeWidth={1.994}
          d="M21.302 9.979 13.88 2.384c-.4-.408-.902-.833-2.246.086-1.726 1.18-.728 1.9-.45 2.203.71.78 7.291 7.716 8.427 9.017.217.242-1.76-1.951-.563-3.442.468-.607 1.56-1.04 2.254-.26.564.632.928 1.56-.295 2.574-2.141 1.769-8.844 7.144-11.012 8.93-1.084.893-2.471.2-3.104-.52-.65-.771-2.653-3-4.448-5.046-.477-.546-.356-1.699.2-2.167 3.034-2.627 7.968-6.399 9.702-7.873"
        />
        <path strokeWidth={2} d="M8 13v4h2" />
      </g>
      <defs>
        <clipPath id={clipId}>
          <path fill="#fff" d="M0 0h24v24H0z" />
        </clipPath>
      </defs>
    </svg>
  );
}

export function LiteLoaderIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={1.5}
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path fill="none" d="M0 0h24v24H0z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        d="M3.924 21.537S7.485 20.426 12 15.172c2.544-2.959 2.311-1.986 4-4.172"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        d="M7.778 19s1.208-.48 4.222 0c2.283.364 6.037-4.602 6.825-6.702 1.939-5.165.894-10.431.894-10.431S15.442 6.803 12.864 9c-5.105 4.352-6.509 11-6.509 11"
      />
    </svg>
  );
}

export function ModLoaderIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M1.4 18V6h3.8v1.5h1.5V9h1.5V7.5h1.5V6h3.8v12H9.7v-5.3H9v1.5H6v-1.5h-.8V18zm12.1 0V6h3.8v9h5.3v3z"
      />
    </svg>
  );
}

export function NilLoaderIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <ellipse cx={12} cy={11} stroke="currentColor" strokeWidth={2} rx={5} ry={8} />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16.563 2.725 6.756 19.71l5.63 3.251"
      />
    </svg>
  );
}

export function OrnitheIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 7h-.01M20.6 18H12a8 8 0 0 1-8-8V7a4 4 0 0 1 7.28-2.3L22 20"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="m4 7-2 .5L4 8M14 18v3M10 17.75V21M17 18a5.999 5.999 0 0 1-3.84-10.61"
      />
    </svg>
  );
}

export function QuiltIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={2}
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path fill="none" d="M0 0h24v24H0z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={65.6}
        d="M442.5 233.9c0-6.4-5.2-11.6-11.6-11.6h-197c-6.4 0-11.6 5.2-11.6 11.6v197c0 6.4 5.2 11.6 11.6 11.6h197c6.4 0 11.6-5.2 11.6-11.7v-197z"
        transform="matrix(.03053 0 0 .03046 -3.2 -3.2)"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={65.6}
        d="M442.5 233.9c0-6.4-5.2-11.6-11.6-11.6h-197c-6.4 0-11.6 5.2-11.6 11.6v197c0 6.4 5.2 11.6 11.6 11.6h197c6.4 0 11.6-5.2 11.6-11.7v-197z"
        transform="matrix(.03053 0 0 .03046 -3.2 7)"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={65.6}
        d="M442.5 233.9c0-6.4-5.2-11.6-11.6-11.6h-197c-6.4 0-11.6 5.2-11.6 11.6v197c0 6.4 5.2 11.6 11.6 11.6h197c6.4 0 11.6-5.2 11.6-11.7v-197z"
        transform="matrix(.03053 0 0 .03046 6.9 -3.2)"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={70.4}
        d="M442.5 234.8c0-7-5.6-12.5-12.5-12.5H234.7c-6.8 0-12.4 5.6-12.4 12.5V430c0 6.9 5.6 12.5 12.4 12.5H430c6.9 0 12.5-5.6 12.5-12.5z"
        transform="rotate(45 3.5 24)scale(.02843 .02835)"
      />
    </svg>
  );
}

export function RiftIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M2.7 6.6v10.8l9.3 5.3 9.3-5.3V6.6L12 1.3zm0 0L12 12m9.3-5.4L12 12m0 10.7V12"
      />
    </svg>
  );
}

export function PaperIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={1.5}
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path fill="none" d="M0 0h24v24H0z" />
      <path fill="none" stroke="currentColor" strokeWidth={2} d="m12 18 6 2 3-17L2 14l6 2" />
      <path stroke="currentColor" strokeWidth={2} d="m9 21-1-5 4 2z" />
      <path fill="currentColor" d="m12 18-4-2 10-9z" />
    </svg>
  );
}

export function SpigotIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      fillRule="nonzero"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth={24}
      clipRule="evenodd"
      viewBox="0 0 332 284"
      aria-hidden="true"
      {...props}
    >
      <path d="m147.5 27 27-15L202 27h66.5v33.5l-73-.912v45.5l26-.088v31.5H209V152l16 21.5h35V152h35.5v21.5H320V229h-24.5v17H260v-27h-35l-55.5 14.5L102 219l-15 14.5 18 12.5-3 24.5-41.5 1.5L12 252.5l6-19 24.5-4.5 16-41 79-36-7-15.5V105H154V59.5H80.5V27z" />
    </svg>
  );
}

export function BukkitIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      fillRule="evenodd"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      clipRule="evenodd"
      viewBox="0 0 292 319"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="nonzero"
        strokeWidth={24}
        d="M12 109.5V155l22.5 69h23v47L81 294h79V172h99.087L265 155v-45.5m-253 0V64h22.5V41L81 17h114.5L241 41v23h24v45.5m-253 0h69V132h114.5v-22.5H265m-.913 94.5v40M207.5 272v40m42.5-40v40h30v-40zm-57.5-68v40h30v-40z"
        transform="translate(0 -5)"
      />
    </svg>
  );
}

export function FoliaIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

export function PurpurIcon(props: IconProps) {
  const pathId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={1.5}
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <path id={pathId} fill="none" stroke="currentColor" strokeWidth={1.68} d="m264 41.95 8-4v8l-8 4z" />
      </defs>
      <path fill="none" d="M0 0h24v24H0z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.77}
        d="m264 29.95-8 4 8 4.42 8-4.42z"
        transform="matrix(1.125 0 0 1.1372 -285 -31.69)"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.77}
        d="m272 38.37-8 4.42-8-4.42"
        transform="matrix(1.125 0 0 1.1372 -285 -31.69)"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.77}
        d="m260 31.95 8 4.21V45"
        transform="matrix(1.125 0 0 1.1372 -285 -31.69)"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth={1.77}
        d="M260 45v-8.84l8-4.21"
        transform="matrix(1.125 0 0 1.1372 -285 -31.69)"
      />
      <use href={`#${pathId}`} strokeWidth={1.68} transform="matrix(1.125 0 0 1.2569 -285 -40.78)" />
      <use href={`#${pathId}`} strokeWidth={1.68} transform="matrix(-1.125 0 0 1.2569 309 -40.78)" />
    </svg>
  );
}

export function SpongeIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      fillRule="nonzero"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={24}
      clipRule="evenodd"
      viewBox="0 0 268 313"
      aria-hidden="true"
      {...props}
    >
      <path d="M84.299 35.5C78.752 21.724 65.262 12 49.5 12 28.789 12 12 28.789 12 49.5S28.789 87 49.5 87 87 70.211 87 49.5c0-4.949-.959-9.674-2.701-14m0 0L129 27l28 65m0 0-99 20-18 47.5 15.5 37-25 32.5v72H253l2.5-72L222 112zm-60 65v15m94-13.5V172m-67.5 45h46L157 267.5h-14.5z" />
    </svg>
  );
}

export function BungeeCordIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fillRule="evenodd"
      strokeLinecap="round"
      strokeLinejoin="round"
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path fill="none" d="M0 0h24v24H0z" />
      <path
        fill="none"
        fillRule="nonzero"
        stroke="currentColor"
        strokeWidth={2}
        d="M3.778 19.778C3.778 21.004 4.774 22 6 22a2.224 2.224 0 0 0 2.222-2.222v-3.334A2.224 2.224 0 0 0 6 14.222V7.556c0-1.829 1.171-3.334 3-3.334s3 1.505 3 3.334v8.888"
      />
      <path fill="none" stroke="currentColor" strokeMiterlimit={1.5} strokeWidth={2} d="m7 15-1-2-1 2z" />
      <path
        fill="none"
        fillRule="nonzero"
        stroke="currentColor"
        strokeWidth={2}
        d="M20.222 4.444A2.224 2.224 0 0 0 18 2.222a2.224 2.224 0 0 0-2.222 2.222v3.334C15.778 9.004 16.774 10 18 10v6.667C18 18.495 16.829 20 15 20s-3-1.505-3-3.333V7.778"
      />
      <path fill="none" stroke="currentColor" strokeMiterlimit={1.5} strokeWidth={2} d="m17 9.222 1 2 1-2z" />
    </svg>
  );
}

export function GeyserIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      fillRule="evenodd"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={1.5}
      strokeWidth={1.81}
      clipRule="evenodd"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M-29.359 21.58s.347-4.964-2.603-9.503l3.419 1.511 2.032-4.165s.407 5.006.717 6.82l4.201-2.269s-3.582 5.066-3.339 7.726"
        transform="matrix(1.04036 0 0 1.1631 40.307 -2.368)"
      />
      <path
        d="M-28.662 13.511s-.605-4.431-3.127-5.772c-.957-.256-1.802 1.129-2.839.953-.783-.134-.92-1.322.118-2.625 1.253-1.572 3.754-3.239 7.51-3.133s7.899 2.025 8.029 4.378c-.139 1.765-2.05.754-2.05.754s-2.885-1.535-4.801 7.697"
        transform="matrix(1.04036 0 0 1.1631 40.432 -2.278)"
      />
      <path d="M-33.825 10.737s-1.006.602-1.867 2.089" transform="matrix(1.0317 -.13393 .14973 1.15343 36.882 -5.8)" />
      <path d="M-21.195 10.385s1.378.38 1.947 1.615" transform="matrix(1.04036 0 0 1.1631 41.36 -1.513)" />
    </svg>
  );
}

export function VelocityIcon(props: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 500 500" aria-hidden="true" {...props}>
      <path d="m236.25 232.55-54.08-73.79a11.86 11.86 0 0 0-11.91-4.62L84 171.57a11.88 11.88 0 0 0-8 5.88l-42.64 77.07a11.84 11.84 0 0 0 .81 12.75l54.21 74a11.86 11.86 0 0 0 11.91 4.62l86-17.37a11.85 11.85 0 0 0 8-5.89l42.78-77.3a11.86 11.86 0 0 0-.82-12.78m-59.45 74.21a9.57 9.57 0 0 1-13.39-2.06l-31-42.24a16 16 0 0 0-16-6.21l-52.58 10.63a9.58 9.58 0 0 1-11.29-7.49A9.58 9.58 0 0 1 60 248.1l57-11.52a16 16 0 0 0 10.81-7.92L156.42 177a9.58 9.58 0 0 1 13-3.75 9.58 9.58 0 0 1 3.75 13L146.81 234a16 16 0 0 0 1.09 17.16l31 42.23a9.58 9.58 0 0 1-2.1 13.37" />
      <circle cx={416.44} cy={236.11} r={9.83} />
      <path d="M458.29 265.6H280.52a9.83 9.83 0 1 1 0-19.66h106.22a9.84 9.84 0 0 0 0-19.67h-70.2a9.83 9.83 0 1 1 0-19.66H422.9a9.84 9.84 0 0 0 0-19.67H202.83l33.42 45.61a11.86 11.86 0 0 1 .81 12.75l-42.78 77.3a11.8 11.8 0 0 1-1.4 2h212.29a9.83 9.83 0 1 0 0-19.66h-53.53a9.84 9.84 0 1 1 0-19.67h106.65a9.84 9.84 0 1 0 0-19.67" />
    </svg>
  );
}

export function WaterfallIcon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <path d="m12 2.69 5.66 5.66a8 8 0 1 1-11.31 0z" />
    </svg>
  );
}

const PLATFORM_ICON_MAP = {
  client: ClientIcon,
  server: HardDriveIcon,
  fabric: FabricIcon,
  forge: ForgeIcon,
  neoforge: NeoForgeIcon,
  babric: BabricIcon,
  'bta-babric': BtaBabricIcon,
  'java-agent': JavaAgentIcon,
  'legacy-fabric': LegacyFabricIcon,
  liteloader: LiteLoaderIcon,
  modloader: ModLoaderIcon,
  nilloader: NilLoaderIcon,
  ornithe: OrnitheIcon,
  quilt: QuiltIcon,
  rift: RiftIcon,
  paper: PaperIcon,
  spigot: SpigotIcon,
  bukkit: BukkitIcon,
  folia: FoliaIcon,
  purpur: PurpurIcon,
  sponge: SpongeIcon,
  bungeecord: BungeeCordIcon,
  geyser: GeyserIcon,
  velocity: VelocityIcon,
  waterfall: WaterfallIcon,
} as const;

const PLATFORM_COLOR_MAP: Record<string, string> = {
  fabric: 'var(--color-platform-fabric)',
  quilt: 'var(--color-platform-quilt)',
  forge: 'var(--color-platform-forge)',
  neoforge: 'var(--color-platform-neoforge)',
  liteloader: 'var(--color-platform-liteloader)',
  bukkit: 'var(--color-platform-bukkit)',
  bungeecord: 'var(--color-platform-bungeecord)',
  folia: 'var(--color-platform-folia)',
  paper: 'var(--color-platform-paper)',
  purpur: 'var(--color-platform-purpur)',
  spigot: 'var(--color-platform-spigot)',
  velocity: 'var(--color-platform-velocity)',
  waterfall: 'var(--color-platform-waterfall)',
  sponge: 'var(--color-platform-sponge)',
  ornithe: 'var(--color-platform-ornithe)',
  'bta-babric': 'var(--color-platform-bta-babric)',
  nilloader: 'var(--color-platform-nilloader)',
};

const PLATFORM_LABEL_MAP: Record<string, string> = {
  fabric: 'Fabric',
  quilt: 'Quilt',
  forge: 'Forge',
  neoforge: 'NeoForge',
  babric: 'Babric',
  'bta-babric': 'BTA (Babric)',
  'java-agent': 'Java Agent',
  'legacy-fabric': 'Legacy Fabric',
  liteloader: 'LiteLoader',
  modloader: "Risugami's ModLoader",
  nilloader: 'NilLoader',
  ornithe: 'Ornithe',
  rift: 'Rift',
  paper: 'Paper',
  spigot: 'Spigot',
  bukkit: 'Bukkit',
  folia: 'Folia',
  purpur: 'Purpur',
  sponge: 'Sponge',
  bungeecord: 'BungeeCord',
  geyser: 'Geyser',
  velocity: 'Velocity',
  waterfall: 'Waterfall',
  iris: 'Iris',
  optifine: 'OptiFine',
  vanilla: 'Vanilla',
  canvas: 'Canvas',
  minecraft: 'Minecraft',
  mod: 'Mod',
  modpack: 'Modpack',
  resourcepack: 'Resource Pack',
  shader: 'Shader',
  plugin: 'Plugin',
  datapack: 'Data Pack',
};

/**
 * Resolve a human-readable label for a loader or project-type tag.
 *
 * @param tag - Raw Modrinth tag.
 * @returns Known display label, or a title-cased fallback.
 */
export function getPlatformLabel(tag: string): string {
  const mapped = PLATFORM_LABEL_MAP[tag.toLowerCase()];
  if (mapped) {
    return mapped;
  }
  return tag.replace(/(^|[-_ ])([a-z])/g, (_, sep: string, ch: string) => `${sep ? ' ' : ''}${ch.toUpperCase()}`);
}

/**
 * Check whether a platform tag has a curated label.
 *
 * @param tag - Raw Modrinth tag.
 */
export function isKnownPlatformTag(tag: string): boolean {
  return tag.toLowerCase() in PLATFORM_LABEL_MAP;
}

/**
 * Look up the CSS color token for a platform tag.
 *
 * @param tag - Raw Modrinth tag.
 */
export function getPlatformColor(tag: string): string | undefined {
  return PLATFORM_COLOR_MAP[tag.toLowerCase()];
}

interface PlatformIconProps {
  tag: string;
  className?: string;
}

/**
 * Render the icon for a platform tag, or null when no icon is defined.
 *
 * @param props - Platform tag and optional SVG class name.
 */
export function PlatformIcon({ tag, className }: PlatformIconProps) {
  const Icon = PLATFORM_ICON_MAP[tag.toLowerCase() as keyof typeof PLATFORM_ICON_MAP];
  if (!Icon) {
    return null;
  }
  return <Icon className={className} />;
}
