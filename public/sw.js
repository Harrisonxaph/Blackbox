const key = "blackbox-07-v2";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll([
          "./",
          "./index.html",
          "./style.css",
          "./app.js",
          "./alarm.js",
          "./rover.json",
          "./rover.svg",
          "./engine.js",
          "./lessons.js",
          "./data.json",
          "./orbit.webp",
          "./probe.svg",
        ]),
      ),
  );
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(key)
        .then(async (c) => (await c.match(e.request)) || fetch(e.request)),
    );
};
