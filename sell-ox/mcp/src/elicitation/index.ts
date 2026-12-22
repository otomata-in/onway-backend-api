/**
 * Optional MCP `elicitation/create` fast-path helper with clean fallback to the
 * `APPROVAL_REQUIRED` `AgentAction` inbox flow (`05 §6.2`).
 */

export type ElicitationAction = 'accept' | 'decline' | 'cancel';

export interface ElicitationCreateRequest {
  readonly message: string;
  readonly requestedSchema: Record<string, unknown>;
}

export interface ElicitationCreateResponse {
  readonly action: ElicitationAction;
  readonly content?: Record<string, unknown>;
}

export type ElicitationHandler = (
  request: ElicitationCreateRequest,
) => Promise<ElicitationCreateResponse>;

export interface ResolveHitlApprovalParams {
  readonly supportsElicitation: boolean;
  readonly message: string;
  readonly requestedSchema?: Record<string, unknown>;
  readonly elicitationHandler?: ElicitationHandler;
}

export type HitlConfirmationOutcome =
  | {
      readonly mode: 'elicitation';
      readonly action: ElicitationAction;
      readonly confirmed: boolean;
      readonly content?: Record<string, unknown>;
    }
  | {
      readonly mode: 'agent_action_inbox';
      readonly action: 'fallback';
      readonly confirmed: false;
      readonly reason: 'not_supported' | 'unavailable' | 'elicitation_error';
    };

const DEFAULT_CONFIRM_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    confirm: {
      type: 'boolean',
      title: 'Confirm marketplace action',
      description: 'Set to true to approve this action.',
    },
  },
  required: ['confirm'],
};

/**
 * Attempts an inline MCP `elicitation/create` confirmation when the client declared
 * `capabilities.elicitation` and a transport callback is wired. On unsupported clients,
 * missing callbacks, or errors/timeouts, falls back cleanly to the `AgentAction` inbox flow.
 */
export async function tryElicitationOrFallback(
  params: ResolveHitlApprovalParams,
): Promise<HitlConfirmationOutcome> {
  if (!params.supportsElicitation) {
    return {
      mode: 'agent_action_inbox',
      action: 'fallback',
      confirmed: false,
      reason: 'not_supported',
    };
  }

  if (!params.elicitationHandler) {
    return {
      mode: 'agent_action_inbox',
      action: 'fallback',
      confirmed: false,
      reason: 'unavailable',
    };
  }

  try {
    const response = await params.elicitationHandler({
      message: params.message,
      requestedSchema: params.requestedSchema ?? DEFAULT_CONFIRM_SCHEMA,
    });
    const confirmFlag = response.content?.confirm;
    const confirmed = response.action === 'accept' && confirmFlag !== false;
    return {
      mode: 'elicitation',
      action: response.action,
      confirmed,
      ...(response.content !== undefined ? { content: response.content } : {}),
    };
  } catch {
    return {
      mode: 'agent_action_inbox',
      action: 'fallback',
      confirmed: false,
      reason: 'elicitation_error',
    };
  }
}
