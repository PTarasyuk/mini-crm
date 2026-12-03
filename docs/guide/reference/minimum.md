# Before the first task {#minimum}

Use this note when a term shows up for the first time. Return at once to the version where that term has an observable result.

| Topic | What to understand for Mini-CRM | Where to check it |
| :---- | :---- | :---- |
| **Git and the terminal** | The working tree holds local changes, the index holds the selected contents of the next commit, and a commit is a recorded snapshot. Check the directory, the branch, and the staged diff before you commit. | [0.3](../setup.md#git-flow) and the first pull request. [Git and the staging area](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository) |
| **HTTP** | The method and path name the operation, the status describes its result, and the body carries data or an error description. The same path can have different rules for different methods. | [The first health check](../v0.0.md#t-0-0-02) and the Companies contract. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html) |
| **SQL** | `WHERE` selects the rows the statement applies to. An index helps lookup, and a unique constraint protects a write invariant. A transaction sets the atomicity boundary. | v0.1, a duplicate `taxId`. You can inspect the lookup plan with `EXPLAIN QUERY PLAN` on a local synthetic D1 database or in SQLite. [SQLite query plan](https://sqlite.org/eqp.html) |
| **TypeScript and JSON** | A type describes what the code expects. External JSON needs a check at run time. Narrow `unknown` by checking the structure before you read fields. | v0.1, an invalid request. [TypeScript narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) |
| **React** | A render reads the props and state snapshot for that moment. A state update schedules the next render. For a server response, decide which request and which Company it belongs to. | v0.2, switching Company while a request is in flight. [State as a snapshot in React](https://react.dev/learn/state-as-a-snapshot) |
| **The CRM domain** | A Company is the other party, a Contact is a person related to it, a Deal is a commercial opportunity, and an Activity is history or the next action. A stage shows how the deal is progressing. Archiving stops active work on a Company while keeping history and a defined cascade. | v0.3 and v0.7. Explain why archiving closes open deals while `WON` keeps its historical result. |
