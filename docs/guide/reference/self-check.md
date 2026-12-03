# Self-check by version {#self-check}

Write your own prediction first. Then compare it with the explanation and run the named check. Confirmation is an observable response, a data state, or a test result in a specific task.

## v0.0 · The first health check {#self-check-v0-0}

- **Prediction.** Before the route exists, `GET /api/health/live` returns `404`. After it exists, the same request returns `200` and `{"ok":true}`. `POST` on that path is expected to return `404`.
- **Reason.** Hono first finds no handler, and after the change it finds one for `GET`. Offline in the browser means the network request failed, while `404` is a response from the server.
- **Evidence.** In `T-0.0-02`, show that the test first fails because of the status and passes after the implementation. In `T-0.0-04`, reproduce the offline message and a successful check afterward.
