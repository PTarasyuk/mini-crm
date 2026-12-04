import { DirectoryRpc } from './rpc'

export { DirectoryRpc }

export default {
  fetch() {
    return new Response(null, { status: 404 })
  },
}
