import type { AssignedTrip, TripStep } from '../../lib/api/driver-api';
import { fakeDriverApi } from '../../lib/api/fake-driver-api';
import { applyAction, nextAction, stepState, type TripAction, type TripProgress } from './trip-progress';

const ACTIONS: TripAction[] = ['START_TRIP', 'START_STOP', 'FINISH_STOP', 'NEXT_SEGMENT', 'FINISH_TRIP'];
const PLANNED: TripProgress = { status: 'PLANNED', currentStepId: null };

let trip: AssignedTrip;
let steps: TripStep[];

beforeAll(async () => {
  [trip] = await fakeDriverApi.listAssignedTrips();
  steps = trip.steps;
});

/** Wszystkie stany od zaplanowanego do zakończonego. */
function walk(list: TripStep[]) {
  const states = [PLANNED];
  const actions: TripAction[] = [];
  for (let action = nextAction(PLANNED, list); action; ) {
    const state = applyAction(states[states.length - 1], list, action);
    actions.push(action);
    states.push(state);
    action = nextAction(state, list);
  }
  return { states, actions };
}

it('prowadzi przez scenariusz A od startu do końca', () => {
  const { states, actions } = walk(steps);
  expect(actions).toEqual([
    'START_TRIP',
    'START_STOP',
    'FINISH_STOP',
    'START_STOP',
    'FINISH_STOP',
    'FINISH_TRIP',
  ]);
  expect(states.map((state) => state.currentStepId)).toEqual([
    null,
    ...steps.map((step) => step.id),
    null,
  ]);
  expect(states[states.length - 1].status).toBe('COMPLETED');
});

it('nie zależy od kolejności kroków na liście', () => {
  expect(walk([...steps].reverse())).toEqual(walk(steps));
});

it('odrzuca w każdym stanie wszystkie akcje poza jedną dozwoloną', () => {
  for (const state of walk(steps).states) {
    for (const action of ACTIONS.filter((item) => item !== nextAction(state, steps))) {
      expect(() => applyAction(state, steps, action)).toThrow('Niedozwolona akcja');
    }
  }
});

it('przechodzi między dwoma odcinkami bez postoju', () => {
  const segments = steps.filter((step) => step.stepType === 'SEGMENT');
  expect(walk(segments).actions).toEqual(['START_TRIP', 'NEXT_SEGMENT', 'NEXT_SEGMENT', 'FINISH_TRIP']);
});

it('nie daje akcji bez kroków ani przy nieznanym bieżącym kroku', () => {
  expect(nextAction(PLANNED, [])).toBeNull();
  expect(nextAction({ status: 'IN_PROGRESS', currentStepId: null }, steps)).toBeNull();
});

it('oznacza kroki jako wykonane, bieżący i oczekujące', () => {
  const progress: TripProgress = { status: 'IN_PROGRESS', currentStepId: steps[1].id };
  expect(steps.map((step) => stepState(progress, steps, step.id))).toEqual([
    'DONE',
    'CURRENT',
    'PENDING',
    'PENDING',
    'PENDING',
  ]);
});
