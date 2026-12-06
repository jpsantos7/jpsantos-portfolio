// A stand-in for Resend's HTTP API, so e2e never calls the real service or needs a key.
// POST /emails records the JSON body and answers 200; a message containing FORCE_FAIL gets
// 500 and FORCE_CAP gets 429 (Resend's daily cap). GET /sent returns what was recorded.
import { createServer } from "node:http";

const port = Number(process.argv[2]);
/** @type {unknown[]} */
const sent = [];

createServer((req, res) => {
  if (req.method === "GET" && req.url === "/sent") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(sent));
    return;
  }
  if (req.method === "POST" && req.url === "/emails") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const message = JSON.parse(body);
      const text = String(message.text);
      if (text.includes("FORCE_FAIL")) return res.writeHead(500).end("{}");
      if (text.includes("FORCE_CAP")) return res.writeHead(429).end("{}");
      sent.push({ ...message, authorization: req.headers.authorization });
      res.setHeader("Content-Type", "application/json");
      res.end('{"id":"stub"}');
    });
    return;
  }
  res.writeHead(404).end();
}).listen(port, () => console.log(`resend stub on localhost:${port}`));
