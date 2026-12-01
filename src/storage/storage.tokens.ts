/**
 * Custom dependency-injection token for the storage provider.
 * Services depend on this token (via @Inject(FIXFLOW_STORE)) and the typed
 * FixFlowStore contract, never on a concrete class. Tests/seed can rebind it.
 */
export const FIXFLOW_STORE = 'FIXFLOW_STORE';
