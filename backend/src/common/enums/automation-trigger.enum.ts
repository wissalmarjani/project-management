/** Déclencheurs du moteur d’automatisation (événements métier). */
export enum AutomationTrigger {
  TaskTransitionTo = 'TaskTransitionTo',
  TaskPlanningDelayExceeded = 'TaskPlanningDelayExceeded',
  TaskMarkedDone = 'TaskMarkedDone',
  SprintEnded = 'SprintEnded',
}
