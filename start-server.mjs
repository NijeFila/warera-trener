import { createTrainerServer } from "./server.mjs";

const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 4173);
const server = createTrainerServer();

server.listen(port, host, () => {
  const address = server.address();
  const activePort = typeof address === "object" && address ? address.port : port;
  console.log(`[trainer] listening on http://${host}:${activePort}`);
});
