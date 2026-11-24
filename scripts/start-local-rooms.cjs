const { spawn } = require("node:child_process");
console.log(
  "Start npm run rooms:server in another terminal. Local rooms use your configured Firebase authentication.",
);
const child = spawn(
  process.execPath,
  [require.resolve("expo/bin/cli"), "start", "--web", "--port", "8085"],
  {
    stdio: "inherit",
    env: { ...process.env, EXPO_PUBLIC_ROOM_SERVER_URL: "http://localhost:8787" },
  },
);
child.on("exit", (code) => process.exit(code ?? 0));
