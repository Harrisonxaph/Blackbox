const key = "blackbox-07-v15";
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
          "./matrix.js",
          "./minority.js",
          "./memoriser.js",
          "./genius.js",
          "./pipeline.js",
          "./clue.js",
          "./flare.js",
          "./drift.js",
          "./brain.js",
          "./attribution.js",
          "./regression.js",
          "./investigator.js",
          "./qualification.js",
          "./qualification.json",
          "./signal.svg",
          "./investigator.json",
          "./snow.svg",
          "./game.svg",
          "./regression.json",
          "./dish.svg",
          "./attribution.json",
          "./polar.svg",
          "./brain.json",
          "./arm.svg",
          "./drift.json",
          "./coast.svg",
          "./playback.js",
          "./flare.json",
          "./sun.svg",
          "./clue.json",
          "./kart.svg",
          "./pipeline.json",
          "./lunar.svg",
          "./genius.json",
          "./warehouse.svg",
          "./memoriser.json",
          "./stadium.svg",
          "./minority.json",
          "./rescue.svg",
          "./matrix.json",
          "./relay.svg",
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
