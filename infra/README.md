# Deploying BuyIn

| File | What it is |
|---|---|
| `infra/template.yaml` | The backend: Lambda (C# API) + Function URL, three DynamoDB tables, log retention, a $1 budget alert |
| `infra/github-role.yaml` | One-off: lets GitHub Actions deploy to AWS without storing AWS keys |
| `.github/workflows/deploy-backend.yml` | Deploys `template.yaml`. Manual for now |
| `.github/workflows/build-app.yml` | Builds the Android APK (GitHub Release) and iPhone app (TestFlight) on a `v*` tag |
| `mobile/eas.json` | Expo build profiles used by `build-app.yml` |

## What the C# needs to match

The template gives the Lambda these environment variables. Read them instead of hard-coding table names:

| Variable | Value | Keys |
|---|---|---|
| `PLAYERS_TABLE` | `BuyIn-Players` | `PlayerId` |
| `SESSIONS_TABLE` | `BuyIn-Sessions` | `SessionId` |
| `SESSION_PLAYERS_TABLE` | `BuyIn-SessionPlayers` | `SessionId` + `SessionPlayerId` |
| `SESSION_PLAYERS_BY_PLAYER_INDEX` | `ByPlayer` | index on `PlayerId` |

- Lambda hosting: `builder.Services.AddAWSLambdaHosting(LambdaEventSource.HttpApi)`. Function URLs send the same shape of request as an HTTP API.
- The handler is the assembly name, `BuyIn`. If you rename the project, change `Handler` in the template.
- Logs: anything written to the console ends up in CloudWatch under `/aws/lambda/BuyIn-Api`.

## One-off setup: backend

1. Create an AWS account, turn on MFA for the root user, and pick a region (e.g. `eu-west-2`, London). Use the same region for everything below.
2. CloudFormation console > Create stack > Upload a template file > `infra/github-role.yaml`. Stack name `BuyIn-GitHubRole`. Tick the IAM acknowledgement box. When it's done, copy `RoleArn` from Outputs. If a deploy later fails with "Not authorized to perform sts:AssumeRoleWithWebIdentity", the role's `GitHubSubjectPrefix` doesn't match what GitHub sends: compare it with `gh api repos/Griffy321/BuyIn/actions/oidc/customization/sub`.
3. GitHub repo > Settings > Secrets and variables > Actions. The repo is public, so its Actions logs are public too: anything personal goes in **Secrets** (masked in logs), not Variables.
   - Secret `AWS_ROLE_ARN`: the ARN from step 2 (it contains your AWS account ID)
   - Secret `ALERT_EMAIL`: your email, for budget alerts
   - Variable `AWS_REGION`: e.g. `eu-west-2`
4. Actions tab > Deploy backend > Run workflow (from `main`). When it's done, get the API address from CloudFormation console > `BuyIn` stack > Outputs > `ApiUrl`. The workflow deliberately doesn't print it in the public logs.
5. The budget alert emails you directly, so there's nothing to confirm. Check it exists under Billing and Cost Management > Budgets (`BuyIn-monthly`).

The role only works for workflows running on `main`, so a branch or someone's fork can't deploy.

## Taking it down

Actions tab > **Take down backend** > Run workflow (from `main`), then pick:

- `pause`: the API stops answering straight away. Nothing is deleted. Undo with `resume`.
- `resume`: the API answers again.
- `delete` (type `DELETE` in the confirm box): deletes the Lambda, its address, its logs, the budget alert and all three tables with their data. Can't be undone. Deploying again starts from empty with a new API address, so the app needs rebuilding.

`delete` leaves two things behind: the `BuyIn-GitHubRole` stack (free, and needed to deploy again) and SAM's upload bucket `aws-sam-cli-managed-default-*` (a few MB, pennies at most). Delete them in the CloudFormation console if you're done for good.

The app on people's phones can't be taken back. Once the backend is paused or deleted it just shows errors.

## One-off setup: app builds

1. Create a free account at expo.dev.
2. On your PC, in `mobile/`:
   - `npx eas-cli login`
   - `npx eas-cli init`. This links the project and adds `extra.eas.projectId` to `app.json`. Commit that.
3. Expo dashboard > your project > Environment variables. Add `EXPO_PUBLIC_API_URL` to the **production** environment. Its value is the API address from the backend deploy, without the trailing `/`. Visibility: plain text is fine, since it ends up inside the app anyway.
4. Expo dashboard > Account settings > Access tokens. Create one and add it in GitHub as a **secret** named `EXPO_TOKEN`.
5. Do the first Android build from your PC so Expo creates the signing key: `npx eas-cli build -p android --profile android-apk`. Say yes when it offers to generate a keystore. Expo keeps it, and builds from GitHub use it from then on.

### iPhone (needs the Apple Developer Program, $99 a year)

1. Join the Apple Developer Program.
2. Do the first iOS build from your PC: `npx eas-cli build -p ios --profile ios-testflight`. Sign in to Apple when asked and let Expo create the certificates.
3. Run `npx eas-cli submit -p ios --profile ios-testflight` once. It creates the app in App Store Connect and asks to set up an App Store Connect API key. Let it, so later submits from GitHub don't need you.
4. In App Store Connect > TestFlight, add your friends as testers.
5. In GitHub, add the variable `BUILD_IOS` = `true`.

TestFlight builds expire after 90 days, so tag a new release before then.

## Releasing

```
git tag v1.0.0
git push origin v1.0.0
```

- Android: the APK appears on the GitHub Release for that tag. Friends open the link on their phone, download it and allow "install unknown apps".
- iPhone: Expo builds it and sends it to TestFlight. Friends get an update in the TestFlight app.

Bump `version` in `mobile/app.json` when you want the version friends see to change. Build numbers go up automatically.
