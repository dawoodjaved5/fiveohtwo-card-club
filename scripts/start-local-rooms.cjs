const { spawn } = require("node:child_process");
console.log(
  "Local rooms use demo-fiveohtwo emulators only. Start npm run rooms:emulators in another terminal.",
);
const child = spawn(
  process.execPath,
  [require.resolve("expo/bin/cli"), "start", "--web", "--port", "8085"],
  {
    stdio: "inherit",
    env: { ...process.env, EXPO_PUBLIC_USE_FIREBASE_EMULATORS: "true" },
  },
);
child.on("exit", (code) => process.exit(code ?? 0));
