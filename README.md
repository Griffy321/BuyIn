<p align="center">
  <img src=".github/readme/banner.png" alt="BuyIn: poker night buy-ins and cash-outs, sorted for you and your mates" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Griffy321/BuyIn/releases/latest/download/BuyIn.apk"><img src=".github/readme/download-android.svg" alt="Download BuyIn for Android" height="64"></a>
  &nbsp;
  <img src=".github/readme/iphone-soon.svg" alt="iPhone: coming soon" height="64">
</p>

<p align="center">
  <a href="https://github.com/Griffy321/BuyIn/releases/latest">Release notes</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Griffy321/BuyIn/releases">All versions</a>
</p>

<img src=".github/readme/divider.svg" alt="" width="100%">

## What it does

BuyIn keeps track of the money at a home poker game, so nobody has to remember who put in what.

- **Host a game.** Pick your chip colours and what each one is worth, then show the QR code.
- **Join by scanning.** Friends scan the host's code and set their stack by dragging in real-looking chips.
- **Take a seat.** Every game happens at a 3D table: The Red Lion pub, The Gilded Room casino or Last Chance Alley.
- **Cash everyone out.** At the end the host enters what each player leaves with, and BuyIn checks it adds up.
- **See who won.** Results for the night, plus your profit and loss over every game you've played.

<img src=".github/readme/divider.svg" alt="" width="100%">

## Install on Android

<table>
  <tr>
    <td width="72" align="center"><img src=".github/readme/step-1.svg" alt="1" width="48"></td>
    <td><b>Download the app.</b> On your phone, tap <a href="https://github.com/Griffy321/BuyIn/releases/latest/download/BuyIn.apk"><b>Download for Android</b></a>. It's about 110 MB, so Wi-Fi helps. If your browser warns that the file might be harmful, tap <b>Download anyway</b>: it says that about every app that isn't from the Play Store.</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/step-2.svg" alt="2" width="48"></td>
    <td><b>Allow the install.</b> Open the downloaded <code>BuyIn.apk</code>. Android asks whether your browser may <b>install unknown apps</b>: turn that on, then go back.</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/step-3.svg" alt="3" width="48"></td>
    <td><b>Install.</b> Tap <b>Install</b>. If Play Protect says it doesn't recognise the app, tap <b>Install anyway</b>.</td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/step-4.svg" alt="4" width="48"></td>
    <td><b>Make your player.</b> Open BuyIn, enter your name, and you're ready to host or join a game.</td>
  </tr>
</table>

**Updating:** tap the same download link and install over the top. Your player and any game in progress are kept.

**iPhone:** not yet. It needs an Apple developer account, and then it'll come through TestFlight.

<img src=".github/readme/divider.svg" alt="" width="100%">

## For developers

| Folder | What's in it |
| --- | --- |
| [`mobile/`](mobile) | The app: Expo (React Native), with the 3D venues drawn in three.js |
| [`server/`](server) | The API: C# minimal API on AWS Lambda, storing data in DynamoDB |
| [`infra/`](infra) | AWS setup and how to deploy, release and take it all down ([`infra/README.md`](infra/README.md)) |
| [`tests/`](tests) | Unit and end-to-end tests, and how checks are named ([`tests/README.md`](tests/README.md)) |

New versions of the app are released by pushing a tag such as `v1.1.0`. The **Build app** workflow builds the APK and attaches it to a GitHub Release, which is what the download button above points at.
