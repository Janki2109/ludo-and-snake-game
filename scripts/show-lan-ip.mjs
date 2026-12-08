import { networkInterfaces } from "os";

// Prints this machine's LAN IPv4 addresses, and the exact .env lines to use
// for LAN multiplayer, so updating client/.env after the PC's IP changes
// (new network, DHCP renewal, etc.) is a copy-paste instead of guesswork.
const nets = networkInterfaces();
const candidates = [];

for (const [name, addrs] of Object.entries(nets)) {
  for (const addr of addrs ?? []) {
    if (addr.family === "IPv4" && !addr.internal) {
      candidates.push({ name, address: addr.address });
    }
  }
}

if (candidates.length === 0) {
  console.log("No non-internal IPv4 network interfaces found.");
  process.exit(1);
}

console.log("LAN IPv4 addresses found on this machine:\n");
for (const { name, address } of candidates) {
  console.log(`  ${name}: ${address}`);
}

const best = candidates.find((c) => /wi-?fi/i.test(c.name)) ?? candidates[0];

console.log(`\nMost likely the right one: ${best.address} (${best.name})`);
console.log("\nSet these in client/.env:");
console.log(`  VITE_API_URL=http://${best.address}:4000`);
console.log(`  VITE_APP_URL=http://${best.address}:5173`);
console.log("\nSet this in server/.env (keep localhost too, comma-separated):");
console.log(`  CLIENT_ORIGIN=http://localhost:5173,http://${best.address}:5173`);
console.log(`\nShare this link with friends on the same Wi-Fi: http://${best.address}:5173`);
