// Where the C# server is running. The phone can't use "localhost" (that means the phone itself),
// so this is the PC's address on the Wi-Fi.
//
// dev.ps1 (in the repo root) looks up the PC's current IP and passes it in as EXPO_PUBLIC_API_URL,
// so you normally don't need to touch this. If you start the app some other way (e.g. a plain
// `npx expo start`), put the address in mobile/.env.local, which git ignores:
//   EXPO_PUBLIC_API_URL=http://<your PC's IP>:5000
export const API_URL = process.env.EXPO_PUBLIC_API_URL;
