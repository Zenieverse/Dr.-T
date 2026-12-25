/**
 * Dr. T — privacy-preserving Sentry Agent Tracing helpers.
 *
 * These wrappers record operation names and low-cardinality operational metadata only.
 * Never pass prompts, responses, patient data, camera buffers, biometric values,
 * clinical notes, user identifiers, secrets, or tool payloads as attributes.
 */
import * as Sentry from '@sentry/node';

export type SafeSpanAttributes = Record<string, string | number | boolean>;

function sentryConfigured(): boolean {
  return Boolean((process.env.SENTRY_DSN || '').trim() && Sentry.getClient());
}

function safeErrorType(error: unknown): string {
  if (error instanceof Error && error.name) {
    return error.name.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 64) || 'Error';
  }
  return 'UnknownError';
}

export function withAgentSpan<T>(
  agentName: string,
  operation: () => T,
  attributes: SafeSpanAttributes = {},
): T {
  if (!sentryConfigured()) return operation();

  return Sentry.startSpan(
    {
      op: 'gen_ai.invoke_agent',
      name: `invoke_agent ${agentName}`,
      attributes: {
        'gen_ai.operation.name': 'invoke_agent',
        'gen_ai.agent.name': agentName,
        'dr_t.observability': 'agent-tracing',
        ...attributes,
      },
    },
    (span) => {
      try {
        const result = operation();
        if (result && typeof (result as any).then === 'function') {
          return (result as Promise<unknown>).then(
            (value) => {
              span.setAttribute('dr_t.outcome', 'success');
              return value;
            },
            (error) => {
              span.setAttributes({
                'dr_t.outcome': 'error',
                'error.type': safeErrorType(error),
              });
              throw error;
            },
          ) as T;
        }
        span.setAttribute('dr_t.outcome', 'success');
        return result;
      } catch (error) {
        span.setAttributes({
          'dr_t.outcome': 'error',
          'error.type': safeErrorType(error),
        });
        throw error;
      }
    },
  ) as T;
}

export function withToolSpan<T>(
  toolName: string,
  operation: () => T,
  attributes: SafeSpanAttributes = {},
): T {
  if (!sentryConfigured()) return operation();

  return Sentry.startSpan(
    {
      op: 'gen_ai.execute_tool',
      name: `execute_tool ${toolName}`,
      attributes: {
        'gen_ai.operation.name': 'execute_tool',
        'gen_ai.tool.name': toolName,
        'dr_t.observability': 'agent-tracing',
        ...attributes,
      },
    },
    (span) => {
      try {
        const result = operation();
        if (result && typeof (result as any).then === 'function') {
          return (result as Promise<unknown>).then(
            (value) => {
              span.setAttribute('dr_t.outcome', 'success');
              return value;
            },
            (error) => {
              span.setAttributes({
                'dr_t.outcome': 'error',
                'error.type': safeErrorType(error),
              });
              throw error;
            },
          ) as T;
        }
        span.setAttribute('dr_t.outcome', 'success');
        return result;
      } catch (error) {
        span.setAttributes({
          'dr_t.outcome': 'error',
          'error.type': safeErrorType(error),
        });
        throw error;
      }
    },
  ) as T;
}
