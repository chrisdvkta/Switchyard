import { createServer } from "node:http";
import { createApp } from "./src/app";
import { env } from "./src/config/env";
import { prisma } from "./src/lib/prisma";
import { createSocketServer } from "./src/realtime/socketServer";

const server = createServer(createApp());
const io = createSocketServer(server);

server.listen(env.PORT, () => {
  console.log(`Listening on http://localhost:${env.PORT}`);
});

async function shutdown() {
  await io.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
