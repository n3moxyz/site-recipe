import { useState } from 'react';
import { Monitor, Smartphone, Pencil } from 'lucide-react';
import type { Recipe } from '@/lib/recipe/types';
import { recipeLabels } from './labels';
import { Sample } from './sample';

export function liveBriefTitleId(prefix: string) {
  return prefix + '-preview';
}
export function LiveBrief({
  recipe,
  idPrefix,
  briefPulse,
  go,
}: {
  recipe: Recipe;
  idPrefix: string;
  briefPulse: boolean;
  go: (index: number) => void;
}) {
  const [phone, setPhone] = useState(false);
  const labels = recipeLabels(recipe);
  const rows = [
    ...(recipe.audience.trim()
      ? [['Audience', recipe.audience, 0] as const]
      : []),
    ['Style', labels.direction, 1],
    [
      'Layout',
      [recipe.shape ? labels.shape : '', ...labels.sections]
        .filter(Boolean)
        .join(' · '),
      2,
    ],
    ['Patterns', labels.patterns.join(' · '), 3],
    ['Motion', labels.motion, 4],
    ['Access', labels.access, 5],
  ] as const;
  return (
    <section className="recipe-ticket">
      <div className="ticket-topline">
        <h2 id={liveBriefTitleId(idPrefix)}>
          <i className={briefPulse ? 'updated' : ''} />
          Live preview
        </h2>
        <div className="devices">
          <button
            aria-label="Desktop preview"
            aria-pressed={!phone}
            onClick={() => setPhone(false)}
          >
            <Monitor size={18} />
          </button>
          <button
            aria-label="Phone preview"
            aria-pressed={phone}
            onClick={() => setPhone(true)}
          >
            <Smartphone size={18} />
          </button>
        </div>
      </div>
      <Sample recipe={recipe} phone={phone} />
      <div className="ticket-list">
        <h3 className="utility-label">Your recipe</h3>
        {rows.map(([key, value, index]) => (
          <button key={key} onClick={() => go(index)}>
            <span>{key}</span>
            <strong>{value && value !== 'Open' ? value : 'Choose'}</strong>
            <Pencil size={14} />
          </button>
        ))}
      </div>
    </section>
  );
}
