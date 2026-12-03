import type { ReactElement } from 'react';
/** Small hand-drawn SVG icons (24x24) so they centre exactly, unlike text glyphs whose position depends on the font. */
export type IconName = 'download' | 'dots' | 'undo' | 'redo' | 'plus' | 'minus' | 'save' | 'folder' | 'search' | 'select' | 'play' | 'book' | 'plug';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const BODY: Record<IconName, ReactElement> = {
  download: (
    <>
      <path d="M12 4v11" {...S} />
      <path d="M7 11l5 5 5-5" {...S} />
      <path d="M5 20h14" {...S} />
    </>
  ),
  dots: (
    <>
      <circle cx="5" cy="12" r="2.2" fill="currentColor" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <circle cx="19" cy="12" r="2.2" fill="currentColor" />
    </>
  ),
  undo: (
    <>
      <path d="M9 14L4 9l5-5" {...S} />
      <path d="M4 9h9a6.5 6.5 0 0 1 0 13h-3" {...S} />
    </>
  ),
  redo: (
    <>
      <path d="M15 14l5-5-5-5" {...S} />
      <path d="M20 9h-9a6.5 6.5 0 0 0 0 13h3" {...S} />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" {...S} />,
  minus: <path d="M5 12h14" {...S} />,
  save: (
    <>
      <path d="M5 3h11l3 3v15H5z" {...S} />
      <path d="M8 3v5h7V3" {...S} />
      <path d="M8 21v-7h8v7" {...S} />
    </>
  ),
  select: (
    <>
      <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" {...S} />
      <path d="M8 12.5l3 3 5-6.5" {...S} />
    </>
  ),
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" />,
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3 5v13.5c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z" {...S} />
      <path d="M12 6.5V20" {...S} />
    </>
  ),
  plug: (
    <>
      <path d="M9 3v5M15 3v5" {...S} />
      <path d="M6 8h12v3a6 6 0 0 1-12 0z" {...S} />
      <path d="M12 17v4" {...S} />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" {...S} />
      <path d="M16 16l5 5" {...S} />
    </>
  ),
  folder: <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H10l2 3h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" {...S} />,
};

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg className="svg-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {BODY[name]}
    </svg>
  );
}
