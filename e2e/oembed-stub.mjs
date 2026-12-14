// A tiny local stand-in for YouTube's oEmbed endpoint, so tests never touch the network.
// GET /oembed?url=<watch url>&format=json  ->  { title, thumbnail_url, author_name }
// The id "notfound404" answers 404 to test the failure path.
import http from "node:http";

const port = Number(process.argv[2] ?? 4011);

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  if (url.pathname === "/oembed") {
    const target = url.searchParams.get("url") ?? "";
    const id = new URL(target).searchParams.get("v") ?? "";
    if (id === "notfound404") {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("Not Found");
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        title: `E2E fake title ${id}`,
        author_name: "E2E channel",
        thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      }),
    );
    return;
  }
  res.writeHead(404);
  res.end();
});

server.listen(port, "127.0.0.1", () => console.log(`oembed stub on ${port}`));
