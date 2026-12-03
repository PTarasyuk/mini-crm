# Mini-CRM Product Specification

## v0.0 Local startup

- The application opens at http://localhost:8787/.
- GET /api/health/live returns HTTP 200 and {"ok":true}.
- POST /api/health/live returns HTTP 404.
- Check connection works with a keyboard.
- The screen shows loading, success, and error states.
- The user can retry after a failed request.

## Next version v0.1

- The user can create, list, and edit companies.
- Company data persists after the Worker restarts.
- A duplicate normalized tax ID returns HTTP 409.
