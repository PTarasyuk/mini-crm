import { handleCompanyMessage } from './events/company-consumer'
import { DealsRpc } from './rpc'

export { DealsRpc }

type DealQueueEnv = {
  DB: D1Database
  DEALS_ACTIVITIES_QUEUE: Queue
}

export default {
  fetch() {
    return new Response(null, { status: 404 })
  },
  async queue(batch: MessageBatch, env: DealQueueEnv) {
    for (const message of batch.messages) await handleCompanyMessage(env.DB, message)
  },
}
