import { Check } from 'lucide-react';

import { visualDirections } from '@/lib/recipe/catalog';
import { Sample } from './sample';
import type { Recipe, VisualDirection } from '@/lib/recipe/types';
import { StepHeading } from './step-heading';

type Props = {
  recipe: Recipe;
  onSelect: (id: VisualDirection) => void;
};

export function StepDirection({ recipe, onSelect }: Props) {
  return (
    <section
      id="visual-direction"
      className="recipe-step"
      aria-labelledby="direction-title"
    >
      <StepHeading
        number="02"
        label="The feeling"
        titleId="direction-title"
        title="What should it feel like?"
      >
        <p>
          Compare your site in four styles. Pick the one that fits your
          audience.
        </p>
      </StepHeading>

      <div className="direction-grid">
        {visualDirections.map((item) => {
          const selected = recipe.direction === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className="direction-card"
              aria-pressed={selected}
              aria-label={`Select ${item.label} visual direction`}
              onClick={() => onSelect(item.id)}
            >
              <Sample recipe={{ ...recipe, direction: item.id }} mini />
              <span className="direction-card__copy">
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </span>
                <span className="select-indicator" aria-hidden="true">
                  {selected ? <Check /> : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
