type IconName = 'first' | 'prev' | 'next' | 'last' | 'play' | 'pause';

const PATHS: Record<IconName, string> = {
  first: 'M6 5v14M18 6l-8 6 8 6V6z',
  prev: 'M15 6l-6 6 6 6',
  next: 'M9 6l6 6-6 6',
  last: 'M18 5v14M6 6l8 6-8 6V6z',
  play: 'M8 5.5v13l10-6.5-10-6.5z',
  pause: 'M8 5v14M16 5v14',
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
