import { handleAuditMessage } from './events/audit-consumer'
import { ActivitiesRpc } from './rpc'

export { ActivitiesRpc }

type ActivityQueueEnv = {
  DB: D1Database
}

export default {
  fetch() {
    return new Response(null, { status: 404 })
  },
  async queue(batch: MessageBatch, env: ActivityQueueEnv) {
    for (const message of batch.messages) await handleAuditMessage(env.DB, message)
  },
}
