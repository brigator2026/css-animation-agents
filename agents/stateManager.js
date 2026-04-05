export class StateManager {
  constructor(config) {
    this.config = config;
    this.agents = {};
    this.states = new Map();
    this.currentState = 'idle';
    this.stateRules = [];
    this.history = [];
  }

  registerAgents(agents) {
    this.agents = agents;
  }

  defineState(name, definition) {
    this.states.set(name, {
      name,
      enter: definition.enter || null,
      exit: definition.exit || null,
      data: definition.data || {},
    });
  }

  addRule(rule) {
    this.stateRules.push({
      fromState: rule.fromState || '*',
      toState: rule.toState,
      condition: rule.condition,
      priority: rule.priority || 0,
    });
    this.stateRules.sort((a, b) => b.priority - a.priority);
  }

  evaluate(frame, time) {
    for (const rule of this.stateRules) {
      if (rule.fromState !== '*' && rule.fromState !== this.currentState) continue;

      if (rule.condition(frame, time, this.currentState)) {
        if (rule.toState !== this.currentState) {
          this.transition(rule.toState, frame);
        }
        break;
      }
    }

    return {
      name: this.currentState,
      data: this.states.get(this.currentState)?.data || {},
      frame,
      time,
    };
  }

  transition(newState, frame) {
    const oldDef = this.states.get(this.currentState);
    const newDef = this.states.get(newState);

    if (oldDef?.exit) oldDef.exit(this.currentState, newState, frame);

    this.history.push({ from: this.currentState, to: newState, frame });
    this.currentState = newState;

    if (newDef?.enter) newDef.enter(newState, this.currentState, frame);
  }

  forceState(name) {
    if (this.states.has(name)) {
      this.currentState = name;
    }
  }

  getState() {
    return this.currentState;
  }

  getHistory() {
    return [...this.history];
  }

  listStates() {
    return [...this.states.keys()];
  }
}
