import { ClipboardList, Check } from 'lucide-react';

export const stages = [
  'Idea',
  'Style',
  'Layout',
  'Patterns',
  'Motion',
  'Access',
];

export function SiteHeader({
  stage,
  go,
  answered,
}: {
  stage: number;
  go: (index: number) => void;
  answered: boolean[];
}) {
  return (
    <header className="site-header">
      <button className="brand" onClick={() => go(0)}>
        <span aria-hidden="true" className="brand-icon" />
        Site Recipe
      </button>
      <nav aria-label="Recipe steps">
        {stages.map((name, i) => (
          <button
            key={name}
            aria-current={stage === i ? 'step' : undefined}
            onClick={() => go(i)}
          >
            <span aria-hidden="true">
              {answered[i] && i < stage ? <Check size={14} /> : i + 1}
            </span>
            {name}
          </button>
        ))}
      </nav>
      <button className="review" onClick={() => go(6)}>
        <ClipboardList size={17} />
        View prompt
      </button>
    </header>
  );
}
