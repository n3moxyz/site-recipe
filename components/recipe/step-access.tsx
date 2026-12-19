import { Check, KeyRound } from 'lucide-react';

import { accessOptions } from '@/lib/recipe/catalog';
import type { Hint } from '@/lib/recipe/defaults';
import type { AccessOption } from '@/lib/recipe/types';
import { ChoiceHints } from './choice-hints';
import { StepHeading } from './step-heading';

type Props = {
  access: AccessOption | null;
  hints: Hint[];
  onSelect: (id: AccessOption) => void;
  /** The finish panel, which lives at the end of this step. */
};

export function StepAccess({ access, hints, onSelect }: Props) {
  return (
    <section id="access" className="recipe-step" aria-labelledby="access-title">
      <StepHeading
        number="06"
        label="Access and trust"
        titleId="access-title"
        title="Who can visit?"
      >
        <p>
          This sets a requirement for your prompt. It won’t change who can see
          this recipe.
        </p>
      </StepHeading>

      <div className="access-grid">
        {accessOptions.map(({ id, label, description, Icon }) => {
          const selected = access === id;
          return (
            <button
              key={id}
              type="button"
              className="access-card"
              aria-pressed={selected}
              onClick={() => onSelect(id)}
            >
              <span className="access-icon" aria-hidden="true">
                <Icon />
              </span>
              <span>
                <strong>{label}</strong>
                <small>{description}</small>
              </span>
              <span className="select-indicator" aria-hidden="true">
                {selected ? <Check /> : null}
              </span>
            </button>
          );
        })}
      </div>

      <ChoiceHints hints={hints} prefix="access-" />

      <div className="trust-note">
        <KeyRound aria-hidden="true" />
        <p>
          <strong>Sign-in needs a working backend.</strong> Real sign-in needs
          secure server-side setup, protected data rules, and clear account
          recovery. This recipe records the requirement for the build.
        </p>
      </div>
    </section>
  );
}
