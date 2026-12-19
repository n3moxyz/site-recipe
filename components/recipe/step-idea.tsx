import { Check, Plus } from 'lucide-react';
import { starters } from '@/lib/recipe/starters';
import type { Recipe } from '@/lib/recipe/types';
import { IDEA_MAX, NAME_MAX, encodeRecipe } from '@/lib/recipe/url-state';

type Props = {
  recipe: Recipe;
  onName: (value: string) => void;
  onIdea: (value: string) => void;
  onAudience: (value: string) => void;
  onStarter: (index: number) => void;
};

export function StepIdea({
  recipe,
  onName,
  onIdea,
  onAudience,
  onStarter,
}: Props) {
  return (
    <section aria-labelledby="idea-title">
      <p className="eyebrow">
        ChatGPT Sites <span /> 2-minute prompt builder
      </p>
      <h1 id="idea-title">
        What are you <em>building?</em>
      </h1>
      <p className="intro">
        Start with an example or your own idea. We’ll turn six choices into a
        prompt you can paste into ChatGPT Sites.
      </p>
      <div className="examples-title">
        <strong>Try an example</strong>
        <button onClick={() => onStarter(-1)}>
          <Plus size={16} />
          Start blank
        </button>
      </div>
      <div className="starter-row">
        {starters.map(({ name, recipe: sample }, i) => {
          const selected = encodeRecipe(recipe) === encodeRecipe(sample);
          return (
            <button
              key={name}
              className="starter"
              aria-pressed={selected}
              onClick={() => onStarter(i)}
            >
              <span className={'swatch art-' + sample.shape}>
                {selected && (
                  <span>
                    <Check size={15} strokeWidth={3} />
                  </span>
                )}
              </span>
              <strong>{name}</strong>
            </button>
          );
        })}
      </div>
      <div className="idea-fields">
        <label>
          Site name
          <input
            id="project-name"
            className="recipe-input"
            maxLength={NAME_MAX}
            value={recipe.name}
            placeholder="e.g. East Side Supper Club"
            onChange={(e) => onName(e.target.value)}
          />
        </label>
        <label>
          What should visitors be able to do?
          <textarea
            id="project-idea"
            className="recipe-textarea"
            rows={2}
            maxLength={IDEA_MAX}
            value={recipe.idea}
            placeholder="See the next dinner menu, meet the hosts and reserve a seat."
            onChange={(e) => onIdea(e.target.value)}
          />
        </label>
        <label>
          Who is it for? <span>(optional)</span>
          <textarea
            rows={1}
            id="project-audience"
            className="recipe-input"
            maxLength={NAME_MAX}
            value={recipe.audience}
            placeholder="e.g. Neighbors who love cooking"
            onChange={(e) => onAudience(e.target.value)}
          />
        </label>
      </div>
    </section>
  );
}
