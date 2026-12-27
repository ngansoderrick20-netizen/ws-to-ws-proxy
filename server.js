import http from "http";
import { WebSocketServer, WebSocket } from "ws";

const PORT = process.env.PORT || 8080;
const TARGET_WS = "wss://wrrr.spectrevenom.cc.cd/vless";
const ALLOWED_PATH = "/vless";

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Optimized Dynamic WS-to-WS Proxy is running.\n");
});

const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const url = req.url || "";
  if (!url.startsWith(ALLOWED_PATH)) {
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (clientWs) => {
    const upstreamWs = new WebSocket(TARGET_WS, {
      servername: "wrrr.spectrevenom.cc.cd",
      headers: {
        Host: "wrrr.spectrevenom.cc.cd",
      },
    });

    const queue = [];
    upstreamWs.on("open", () => {
      while (queue.length) {
        const item = queue.shift();
        upstreamWs.send(item.data, { binary: item.isBinary });
      }
    });

    clientWs.on("message", (data, isBinary) => {
      if (upstreamWs.readyState === WebSocket.OPEN) {
        upstreamWs.send(data, { binary: isBinary });
      } else {
        queue.push({ data, isBinary });
      }
    });

    upstreamWs.on("message", (data, isBinary) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(data, { binary: isBinary });
      }
    });

    const closeBoth = () => {
      if (clientWs.readyState === WebSocket.OPEN) clientWs.close();
      if (upstreamWs.readyState === WebSocket.OPEN) upstreamWs.close();
    };
    clientWs.on("close", closeBoth);
    upstreamWs.on("close", closeBoth);
    clientWs.on("error", closeBoth);
    upstreamWs.on("error", closeBoth);
  });
});

server.listen(PORT, () => {
  console.log(`Listening on ${PORT}`);
});
