# Tests and checks: naming standard

Every check has a **kind** and a **subject**, written `<Kind>: <subject>`. The kind says how it tests; the subject says what it tests.

## Kinds

| Kind | What it means | Example in BuyIn |
|---|---|---|
| **Build** | It compiles or bundles. No behaviour checked | `Build: C# server` |
| **Lint** | Static checks on files, nothing runs | `Lint: AWS templates` |
| **Unit tests** | One function or class on its own. No server, database or network | `Unit tests: App (JavaScript)` |
| **Integration tests** | A few real pieces together, e.g. a repository against a real database | `Integration tests: C# repositories` (none yet) |
| **End-to-end tests** | The whole system from the outside, the way a user or the app uses it | `End-to-end tests: API` |

## Where they live and what they're called

| Kind | Folder | File / project name |
|---|---|---|
| Unit tests: App (JavaScript) | `mobile/src/__tests__/` | `<subject>.unit.test.js`, e.g. `invite.unit.test.js` |
| Unit tests: C# server | `tests/unit/BuyIn.UnitTests/` | project `BuyIn.UnitTests`, class `<ClassUnderTest>Tests`, e.g. `SessionTests` |
| Integration tests: C# repositories | `tests/integration/BuyIn.IntegrationTests/` | project `BuyIn.IntegrationTests`, class `<ClassUnderTest>Tests`, e.g. `SessionDataTests` |
| End-to-end tests: API | `tests/e2e/api/` | `<flow>.e2e.test.mjs`, e.g. `session-flow.e2e.test.mjs` |

Add C# test projects to the `/tests/` folder in `BuyIn.slnx` and CI runs them automatically.

## Naming test cases

**JavaScript** (Jest and `node:test`): `describe` names the thing under test, and each test reads as a sentence about it.

```js
describe('readInvite', () => {
  it('ignores QR codes that are not BuyIn invites', ...);
});

describe('Sessions API', () => {
  test('returns 404 for an unknown session', ...);
});
```

**C#** (xUnit): `MethodName_Situation_ExpectedResult`.

```csharp
public class SessionTests
{
    [Fact]
    public void SettleSession_CashOutsDontAddUp_Throws() { ... }

    [Fact]
    public void AddPlayer_PlayerAlreadyInSession_ReturnsFalse() { ... }
}
```

## Running them

| Check | Command |
|---|---|
| Unit tests: App (JavaScript) | `cd mobile; npm test` |
| Unit and integration tests: C# | `dotnet test BuyIn.slnx` |
| End-to-end tests: API | start the server, then `node --test "tests/e2e/**/*.e2e.test.mjs"` (it adds rows, so use a test database) |

CI (`.github/workflows/ci.yml`) runs every check on each pull request, with the job names above.
