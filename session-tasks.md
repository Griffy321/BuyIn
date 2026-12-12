# Tasks

## Objective: Read up on what good code looks like before the rewrite

In rough order: each topic builds on the ones before it. "In BuyIn" is something in this project to look at with that topic in mind.

### 4. Design patterns
- [ ] [Design patterns catalogue](https://refactoring.guru/design-patterns) (Refactoring.Guru, with C# examples; skim the list, read the ones that sound familiar)
- [ ] [Code smells](https://refactoring.guru/refactoring/smells) (signs code needs restructuring)
- [ ] [Repository pattern](https://martinfowler.com/eaaCatalog/repository.html) (Martin Fowler; what `PlayerData` and `SessionData` are)
- [ ] [Dependency injection in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/dependency-injection) (how ASP.NET hands classes the things they need)
- In BuyIn: `Setup`, `Insert`, `PlayerData` and `SessionData` are all `static`. After reading about dependency injection, decide whether they should stay static or become normal classes behind interfaces. It affects how easily you can test them (section 6).

### 5. Layering an app
- [ ] [Presentation, domain, data layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html) (Martin Fowler, short)
- [ ] [Common web application architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures) (Microsoft: layered vs clean architecture in ASP.NET Core)
- [ ] [Minimal APIs overview](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/minimal-apis/overview) and [route handlers and MapGroup](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/minimal-apis/route-handlers)
- In BuyIn: `BuyIn.Api` (presentation), `BuyIn.Features` (domain) and `BuyIn.Data` (data) are already three layers. Which layer is allowed to use which? Should endpoints talk to the database code directly?

### 6. Testing
- [ ] [The practical test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) (Martin Fowler: unit vs integration vs end-to-end, and how many of each)
- [ ] [Unit testing C# with xUnit](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-csharp-with-xunit) (Microsoft walkthrough: setting up a test project)
- [ ] [Unit testing best practices](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-best-practices) (naming, arrange / act / assert, what not to test)
- [ ] [Integration tests in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests) (calling your real endpoints from a test)
- In BuyIn: `Session` and `SessionPlayer` need no database, so they're the easiest first unit tests (e.g. `SettleSession` when cash-outs don't add up). `BuyIn.slnx` already has an empty `/tests/` folder waiting for a test project.

## Objective: Rewrite the backend in C# (minimal API)

Directions are in each file; search for `#~#~`.

- [ ] Write `Setup` in `server/BuyIn.Data/Config.cs`: database files, connections, `CreateTable`, running `sessions.sql`
- [ ] Write `Insert` in `server/BuyIn.Data/Write.cs`: saving any object as a row
- [ ] Write `PlayerData` in `server/BuyIn.Features/Players/PlayerRepository.cs`: `GetPlayerInfo`, `PlayerExists`
- [ ] Move the records out of `Program.cs` into `server/BuyIn.Api/Requests.cs` and add the session ones
- [ ] Move the player endpoints into `server/BuyIn.Api/PlayerEndpoints.cs` as minimal API endpoints and add the blank name check
- [ ] Update `Program.cs`: run `sessions.sql` on startup, set up problem details, map the player endpoints
- [ ] Build, run `.\dev.ps1` and test the player requests in `server/Requests.http`
- [ ] Write `SessionData` in `server/BuyIn.Features/Sessions/SessionRepository.cs`: the 9 session queries
- [ ] Write the session endpoints in `server/BuyIn.Api/SessionEndpoints.cs` as minimal API endpoints and map them in `Program.cs`
- [ ] Add session requests to `server/Requests.http` and test them

## Objective: Working prototype for player session functionality

- [ ] Create the leave session endpoint, which cashes the player out in the same call
- [ ] Add the ability for a single player to be cashed out of a session
- [ ] Add the ability to cash out a full session in one go
