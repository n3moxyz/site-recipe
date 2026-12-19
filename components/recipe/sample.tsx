import {
  Menu,
  LockKeyhole,
  Leaf,
  Shapes,
  ChartNoAxesCombined,
} from 'lucide-react';
import type { Recipe } from '@/lib/recipe/types';
import { recipeLabels } from './labels';

const actions = {
  shop: 'Shop collection',
  event: 'Reserve a spot',
  community: 'Join us',
  product: 'Try it out',
  portfolio: 'Get in touch',
  landing: 'Learn more',
};

export function Sample({
  recipe,
  mini = false,
  phone = false,
}: {
  recipe: Recipe;
  mini?: boolean;
  phone?: boolean;
}) {
  const labels = recipeLabels(recipe);
  const Icon =
    recipe.shape === 'event'
      ? Leaf
      : recipe.shape === 'product'
        ? ChartNoAxesCombined
        : Shapes;
  const hero = recipe.sections.includes('hero');
  const body = labels.sections.filter(
    (s) => s !== 'Hero' && s !== 'Final action',
  );
  return (
    <span
      aria-hidden="true"
      className={
        'sample ' +
        (mini ? 'mini ' : '') +
        (phone ? 'phone ' : '') +
        'look-' +
        (recipe.direction ?? 'open')
      }
    >
      <span
        className={'poster art-' + (recipe.shape ?? 'open')}
        key={recipe.motion}
        data-motion={recipe.motion}
      >
        <span className="sample-nav">
          <Icon size={19} />
          {recipe.shape ? labels.shape : 'Your site'}
          <span />
          {recipe.access && recipe.access !== 'public' && (
            <LockKeyhole size={15} />
          )}
          <Menu size={18} />
        </span>
        <span className="sample-main">
          <strong className={hero ? '' : 'compact'}>
            {recipe.name.trim() || 'Your site name'}
          </strong>
          {recipe.shape && (hero || recipe.sections.includes('cta')) && (
            <span className="sample-cta">{actions[recipe.shape]}</span>
          )}
        </span>
      </span>
      {!mini && (
        <span className="sample-body">
          <span className="sample-desc">
            {recipe.idea.trim() || 'Describe your idea to see it here.'}
          </span>
          {body.length > 0 && (
            <span className="sample-links">
              {body.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
