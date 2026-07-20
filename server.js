const http = require("http");

function startHeartbeatServer(client, port) {
  const server = http.createServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(
        JSON.stringify({
          status: "ok",
          botReady: Boolean(client?.isReady?.()),
          uptimeSeconds: Math.floor(process.uptime()),
          guilds: client?.guilds?.cache?.size ?? 0
        })
      );
    }

    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("EchoEye is alive.");
  });

  server.listen(port, () => {
    console.log(`Heartbeat server running on port ${port}`);
  });

  return server;
}

module.exports = { startHeartbeatServer };
