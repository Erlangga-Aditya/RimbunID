/** Ikon inline SVG ringan — tanpa dependensi ikon eksternal. */
interface IconProps {
  size?: number;
}

function svgProps(size: number) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
}

export function CameraIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M4 8h3l2-3h6l2 3h3v12H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

export function GalleryIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M4 18l5-5 4 4 3-3 4 4" />
    </svg>
  );
}

export function HistoryIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5" />
      <path d="M4 4v4h4" />
      <path d="M12 8v4l3 2" />
    </svg>
  );
}

export function BackIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function SaveIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M5 4h11l4 4v12H5z" />
      <path d="M8 4v5h8V4" />
      <rect x="8" y="13" width="8" height="5" />
    </svg>
  );
}

export function TrashIcon({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export function LeafIcon({ size = 64 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M12 3C18 3 19.5 9.5 17.5 15 15.5 20.5 12.5 21 12 21c-.5 0-3.5-.5-5.5-6C4.5 9.5 6 3 12 3z" />
      <path d="M12 6v12M12 10L8.5 7.5M12 14l4-3" />
    </svg>
  );
}

export function InfoIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

export function WarningIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M12 4L3 20h18L12 4z" />
      <path d="M12 10v4M12 17h.01" />
    </svg>
  );
}

export function SearchIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

export function BuildIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

export function ThumbUpIcon({ size = 20 }: IconProps) {
  return (
    <svg {...svgProps(size)} aria-hidden="true">
      <path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3zm0 11h9.5a2 2 0 0 0 1.95-1.56l1.38-6.2A2 2 0 0 0 17.88 11H14V6.5a2.5 2.5 0 0 0-2.5-2.5L7 10" />
    </svg>
  );
}
