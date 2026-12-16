export interface RovoInvocationContext {
  principal?: { accountId?: string };
  accountId?: string;
}

/**
 * Resolve the authenticated actor only from Forge's second function argument.
 * Never use account identifiers extracted from the model-controlled action payload.
 */
export function extractRovoActorAccountId(context?: RovoInvocationContext): string {
  return (context?.principal?.accountId || context?.accountId || '').trim();
}
