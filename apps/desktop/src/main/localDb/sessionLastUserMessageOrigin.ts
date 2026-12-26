import { REMOTE_EXEC_BACKGROUND_WAKEUP_CLIENT_ID_PREFIX } from '@cindy/maker-shared/synthetic-trigger';
import { sql } from 'drizzle-orm';

const OUTER_SESSION_ID_SQL = sql`${sql.identifier('sessions')}.${sql.identifier('id')}`;
const OUTER_LAST_ACTIVITY_AT_SQL = sql`${sql.identifier('sessions')}.${sql.identifier('last_activity_at')}`;
const OUTER_LAST_TURN_INBOX_POLICY_SQL = sql`${sql.identifier('sessions')}.${sql.identifier('last_turn_inbox_policy')}`;

export const lastUserMessageOriginSql = sql<string | null>`(
  SELECT CASE
    WHEN json_valid(tail.agent_meta)
      THEN COALESCE(json_extract(tail.agent_meta, '$.origin.kind'), '')
    ELSE ''
  END
  FROM messages tail
  WHERE tail.session_id = ${OUTER_SESSION_ID_SQL}
    AND tail.role IN ('user', 'ask_user', 'plan_review')
    AND tail.role = 'user'
    AND tail.rewind_at IS NULL
    AND substr(COALESCE(tail.client_id, ''), 1, ${REMOTE_EXEC_BACKGROUND_WAKEUP_CLIENT_ID_PREFIX.length}) <> ${REMOTE_EXEC_BACKGROUND_WAKEUP_CLIENT_ID_PREFIX}
    AND tail.created_at <= CASE
      WHEN ${OUTER_LAST_TURN_INBOX_POLICY_SQL} = 'silent'
        AND ${OUTER_LAST_ACTIVITY_AT_SQL} IS NOT NULL
        THEN ${OUTER_LAST_ACTIVITY_AT_SQL}
      ELSE 9223372036854775807
    END
    AND CASE WHEN json_valid(tail.agent_meta)
      THEN COALESCE(json_extract(tail.agent_meta, '$.autoResume'), 0)
      ELSE 0
    END <> 1
  ORDER BY tail.created_at DESC, tail.rowid DESC
  LIMIT 1
)`.as('last_user_message_origin');
