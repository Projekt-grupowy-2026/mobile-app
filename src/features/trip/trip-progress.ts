import type { ExecutionStatus, TripStep } from '../../lib/api/driver-api';

/** W trakcie przejazdu dokładnie jeden krok jest bieżący. Poza nim nie ma żadnego. */
export type TripProgress = { status: ExecutionStatus; currentStepId: string | null };

export type TripAction = 'START_TRIP' | 'START_STOP' | 'FINISH_STOP' | 'NEXT_SEGMENT' | 'FINISH_TRIP';

export type StepState = 'DONE' | 'CURRENT' | 'PENDING';

const ordered = (steps: TripStep[]) => [...steps].sort((a, b) => a.sequence - b.sequence);

/** Jedyna akcja dozwolona w tym stanie albo `null`, gdy nie ma żadnej. */
export function nextAction(progress: TripProgress, steps: TripStep[]): TripAction | null {
  if (steps.length === 0 || progress.status === 'COMPLETED') return null;
  if (progress.status === 'PLANNED') return 'START_TRIP';

  const list = ordered(steps);
  const index = list.findIndex((step) => step.id === progress.currentStepId);
  // Przejazd trwa, ale nie wiadomo, na którym jest kroku (luka 2 w API).
  if (index === -1) return null;

  const next = list[index + 1];
  if (!next) return 'FINISH_TRIP';
  if (next.stepType === 'STOP') return 'START_STOP';
  return list[index].stepType === 'STOP' ? 'FINISH_STOP' : 'NEXT_SEGMENT';
}

export function applyAction(
  progress: TripProgress,
  steps: TripStep[],
  action: TripAction,
): TripProgress {
  if (nextAction(progress, steps) !== action) {
    throw new Error(`Niedozwolona akcja: ${action}`);
  }
  if (action === 'FINISH_TRIP') return { status: 'COMPLETED', currentStepId: null };

  const list = ordered(steps);
  const index = list.findIndex((step) => step.id === progress.currentStepId);
  // Przy starcie trasy `index` to -1, więc bieżący staje się pierwszy krok.
  return { status: 'IN_PROGRESS', currentStepId: list[index + 1].id };
}

export function stepState(progress: TripProgress, steps: TripStep[], stepId: string): StepState {
  if (progress.status === 'COMPLETED') return 'DONE';
  const list = ordered(steps);
  const current = list.findIndex((step) => step.id === progress.currentStepId);
  const index = list.findIndex((step) => step.id === stepId);
  if (index === current && current !== -1) return 'CURRENT';
  return index < current ? 'DONE' : 'PENDING';
}
