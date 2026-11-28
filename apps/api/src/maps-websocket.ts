import { createHash } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { verifyToken } from "./auth.js";
import { mapsJobs } from "./store.js";

function frame(message: string): Buffer {
  const payload = Buffer.from(message);
  return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
}
function getCookie(req: IncomingMessage): string | null {
  for (const item of (req.headers.cookie ?? "").split(";")) {
    const [key, ...value] = item.trim().split("=");
    if (key === "gmaps_session") return decodeURIComponent(value.join("="));
  }
  return null;
}
function state(job: NonNullable<ReturnType<typeof mapsJobs.get>>) {
  return JSON.stringify({id:job.id,status:job.status,stage:job.stage,progress:job.progress,total:job.total,
    processed:job.processed,saveTotal:job.saveTotal,saved:job.saved,error:job.error});
}
export function attachMapsProgressWebSocket(server: import("node:http").Server) {
  server.on("upgrade", (req, socket) => {
    let url: URL;
    try { url = new URL(req.url ?? "/", "http://localhost"); } catch { socket.destroy(); return; }
    const match = /^\/api\/jobs\/maps\/([^/]+)\/ws$/.exec(url.pathname);
    if (!match) return;
    const job = mapsJobs.get(decodeURIComponent(match[1]));
    const token = getCookie(req);
    const session = token ? verifyToken(token) : null;
    let sameOrigin = true;
    try { if (req.headers.origin) sameOrigin = new URL(req.headers.origin).host === req.headers.host; }
    catch { sameOrigin = false; }
    if (!job || !session || (job.userId !== session.sub && !session.roles.some(r => ["admin","super_admin"].includes(r))) ||
      !sameOrigin || req.headers.upgrade?.toLowerCase() !== "websocket" || !req.headers["sec-websocket-key"]) {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    const accept = createHash("sha1").update(req.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
    socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
    let closed = false;
    socket.on("close", () => { closed = true; });
    socket.on("data", data => { if (data[0] === 0x88) { closed = true; socket.end(); } });
    const send = () => {
      if (closed || socket.destroyed) { clearInterval(timer); return; }
      socket.write(frame(state(job)));
      if (["completed","failed","blocked"].includes(job.status)) { clearInterval(timer); socket.end(); }
    };
    const timer = setInterval(send, 500);
    send();
  });
}
