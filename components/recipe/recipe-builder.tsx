'use client';

import { useState } from 'react';
import { FinishPanel } from './finish-panel';
import { LiveBrief } from './live-brief';
import { MobileBriefBar } from './mobile-brief-bar';
import { ResourceFooter } from './resource-footer';
import { SiteHeader, stages } from './site-header';
import { StepAccess } from './step-access';
import { StepDirection } from './step-direction';
import { StepIdea } from './step-idea';
import { StepMotion } from './step-motion';
import { StepPatterns } from './step-patterns';
import { StepShape } from './step-shape';
import { useRecipe } from './use-recipe';
import { starters } from '@/lib/recipe/starters';
import { encodeRecipe } from '@/lib/recipe/url-state';

export function RecipeBuilder() {
  const app = useRecipe();
  const { recipe } = app;
  const [stage, setStage] = useState(0);
  const [version, setVersion] = useState(0);
  const [edited, setEdited] = useState(false);
  const missing = app.stepStatus.findIndex((done) => !done);
  function go(index: number) {
    setStage(index);
    requestAnimationFrame(() => {
      document.getElementById('workspace')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }
  function start(index: number) {
    const data = encodeRecipe(recipe);
    const custom =
      data && !starters.some((item) => encodeRecipe(item.recipe) === data);
    if (
      (custom || edited) &&
      !window.confirm('Replace your current choices and any prompt edits?')
    )
      return;
    setVersion((v) => v + 1);
    setEdited(false);
    if (index < 0) {
      setStage(0);
      app.reset();
      requestAnimationFrame(() =>
        document.getElementById('project-name')?.focus(),
      );
    } else app.applyStarter(index);
  }
  const steps = [
    <StepIdea
      key="idea"
      recipe={recipe}
      onName={app.setName}
      onIdea={app.setIdea}
      onAudience={app.setAudience}
      onStarter={start}
    />,
    <StepDirection key="style" recipe={recipe} onSelect={app.setDirection} />,
    <StepShape
      key="layout"
      recipe={recipe}
      hints={app.hints}
      onShape={app.setShape}
      onToggleSection={app.toggleSection}
      onStarterSet={app.useStarterSet}
    />,
    <StepPatterns
      key="patterns"
      patterns={recipe.patterns}
      hints={app.hints}
      onToggle={app.togglePattern}
    />,
    <StepMotion
      key="motion"
      motion={recipe.motion}
      hints={app.hints}
      onSelect={app.setMotion}
    />,
    <StepAccess
      key="access"
      access={recipe.access}
      hints={app.hints}
      onSelect={app.setAccess}
    />,
  ];
  return (
    <>
      <output className="sr-only" aria-live="polite">
        {app.completed} of 6 choices complete. {stages[stage] ?? 'Build prompt'}
      </output>
      <SiteHeader stage={stage} go={go} answered={app.stepStatus} />
      <main className="page-shell">
        <section
          className="builder-column"
          tabIndex={-1}
          id="workspace"
          aria-label={stages[stage] ?? 'Prompt'}
        >
          {steps[stage]}
          <div hidden={stage !== 6}>
            {missing >= 0 && (
              <button className="missing" onClick={() => go(missing)}>
                Complete step {missing + 1} · {stages[missing]}
              </button>
            )}
            <FinishPanel
              key={version}
              prompt={app.prompt}
              ready={app.ready}
              onReset={() => start(-1)}
              onFlushHash={app.flushHash}
              onEdited={setEdited}
            />
          </div>
          <div className="step-actions">
            {stage > 0 ? (
              <button className="back" onClick={() => go(stage - 1)}>
                Back
              </button>
            ) : (
              <span>Step 1 of 6</span>
            )}
            {stage < 6 && (
              <button className="continue-button" onClick={() => go(stage + 1)}>
                {
                  [
                    'Choose a style',
                    'Plan the layout',
                    'Pick patterns',
                    'Choose motion',
                    'Set access',
                    'Review prompt',
                  ][stage]
                }
              </button>
            )}
          </div>
          {stage === 6 && <ResourceFooter />}
        </section>
        <aside className="recipe-rail" aria-label="Live site recipe">
          <LiveBrief
            recipe={recipe}
            briefPulse={app.briefPulse}
            idPrefix="desktop"
            go={go}
          />
        </aside>
        <MobileBriefBar recipe={recipe} briefPulse={app.briefPulse} go={go} />
      </main>
    </>
  );
}
