import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("D:/code/go/xp/apps/frontend/src");
const port = Number(process.env.PORT ?? "4310");

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

const server = http.createServer((request, response) => {
  const pathname = request.url === "/" ? "/index.html" : request.url;
  const filePath = path.join(root, pathname);

  if (!filePath.startsWith(root) || !fs.existsSync(filePath)) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  const ext = path.extname(filePath);
  response.writeHead(200, { "Content-Type": types[ext] ?? "text/plain; charset=utf-8" });
  response.end(fs.readFileSync(filePath));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Frontend running at http://127.0.0.1:${port}`);
});
