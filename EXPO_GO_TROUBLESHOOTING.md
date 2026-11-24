# Expo Go connection checks

The project uses Expo SDK 58, and all installed native packages match that SDK. Both Android and iOS development bundles were successfully requested from the local Metro server. A physical-device launch still needs verification.

## iPhone: request timed out

A timeout means Expo Go did not receive a response from the development server. It is not a React Native exception from inside the game.

1. Stop the current server and run `npm run start:lan`. This forces Expo Go mode and clears the Metro cache.
2. Scan the NEW QR code. The terminal must say **Using Expo Go**. Do not press `s` to switch into development-build mode.
3. Keep the Mac and iPhone on a network that permits device-to-device traffic. Shared/guest Wi-Fi can block it even when both devices use the same Wi-Fi name. A personal hotspot is an alternative.
4. On the iPhone, check Expo Go's Local Network permission in Settings.
5. In Safari on the phone, open `http://<address-from-Metro>:<port>/status`. The expected response is `packager-status:running`. If it also times out, the phone cannot reach Metro on that network.
6. Physical iPhone Expo Go also requires the CLI and phone to use the same Expo account. `npx expo whoami` checks the CLI; `npx expo login` changes it only when the owner chooses to sign in. Update Expo Go so it supports SDK 58.

## Tunnel option

`npm run start:tunnel` forces Expo Go mode over Expo's ngrok tunnel helper. This sends development-bundle traffic through ngrok and exposes a temporary development URL. Start it only when you intend to expose the development server through that external service. The owner approved a temporary tunnel during this troubleshooting session, and its iPhone Expo Go manifest was verified successfully.

Stop the tunnel when finished. If external tunneling is not approved, keep using LAN/hotspot mode.

## Browser animation warning

The app explicitly uses the JavaScript animation driver on web and the native animation driver on iOS/Android. A `Web WARN Animated` line is not evidence of an iPhone native module failure. Do not add RCTAnimation, run CocoaPods, or generate native folders to resolve the browser warning.

## Node version

The default shell uses Node 22, while the project/Firebase SDK specifies Node 24.12+. Use the checked-in `.nvmrc` with your Node version manager before reinstalling dependencies or launching development.
