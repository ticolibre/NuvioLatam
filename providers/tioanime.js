var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};
var tioanime_exports = {};
__export(tioanime_exports, {
  getStreams: () => getStreams
});
function __export(target, all) {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
}
module.exports = __toCommonJS(tioanime_exports);
// Indica la fuente/servidor usado junto al nombre del provider:
// "Provider (Servidor)". Si el servidor no se conoce, deja solo el nombre.
function withSourceName(base, source) {
  return source ? `${base} (${source})` : base;
}

// TioAnime provider for Nuvio. Inspired by the CloudStream TioAnimeProvider
// (search API -> anime page episodes -> ver page videos[] embeds).
// Only YourUpload (direct mp4) is resolvable with plain fetch. The other
// current hosts (Mega, Voe/Altcha, StreamSB, Amus, Mepu, Netu, Maru, VidGuard)
// are dead or heavily protected, so they are skipped with logs.
// Hermes-safe: no require(), no URL/URLSearchParams, no allSettled/any/matchAll.
var TMDB_API_KEY = "439c478a771f35c05022f9feabcca01c";
var BASE_URL = "https://tioanime.com";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var HEADERS = {
  "User-Agent": UA,
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "es-MX,es;q=0.9",
  "Referer": BASE_URL + "/"
};
var LANG_LABELS = { "LAT": "Latino", "ESP": "Español", "SUB": "Subtitulado" };
function allSettled(promises) {
  return Promise.all(promises.map(function(p) {
    return Promise.resolve(p).then(
      function(v) { return { status: "fulfilled", value: v }; },
      function(e) { return { status: "rejected", reason: e }; }
    );
  }));
}
function decodeHtml(s) {
  return (s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function normalize(str) {
  return (str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function ordinal(n) {
  var s = ["th", "st", "nd", "rd"];
  var v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function scoreTitle(candidate, targets) {
  var nc = normalize(candidate);
  var best = -9999;
  for (var i = 0; i < targets.length; i++) {
    var nt = normalize(targets[i]);
    if (!nt)
      continue;
    var score = 0;
    if (nc === nt)
      score += 600;
    var ct = nt.split(" ").filter(Boolean);
    var cr = nc.split(" ").filter(Boolean);
    var common = 0;
    for (var t = 0; t < ct.length; t++) {
      if (cr.indexOf(ct[t]) !== -1)
        common++;
    }
    score += common * 50;
    if (ct.length > 0 && common === ct.length) {
      if (ct.length <= 2) {
        score += 250;
      } else {
        var ratio = ct.length / Math.max(cr.length, 1);
        score += ratio >= 0.6 ? 500 : ratio >= 0.4 ? 250 : 80;
      }
    }
    if (cr.length === 1 && ct.length === 1 && cr[0] !== ct[0])
      score -= 300;
    if (score > best)
      best = score;
  }
  return best;
}
function getTmdbTitles(tmdbId, mediaType) {
  return __async(this, null, function* () {
    var endpoint = mediaType === "movie" ? "movie" : "tv";
    var urls = [
      `https://api.themoviedb.org/3/${endpoint}/${tmdbId}?api_key=${TMDB_API_KEY}&language=es-MX`,
      `https://api.themoviedb.org/3/${endpoint}/${tmdbId}?api_key=${TMDB_API_KEY}&language=en-US`
    ];
    var results = yield Promise.all(urls.map(function(u) {
      return fetch(u, { headers: { "User-Agent": UA } }).then(function(r) { return r.json(); }).catch(function() { return null; });
    }));
    var titles = [];
    for (var i = 0; i < results.length; i++) {
      var data = results[i];
      if (!data)
        continue;
      var t = mediaType === "movie" ? data.title : data.name;
      var ot = mediaType === "movie" ? data.original_title : data.original_name;
      if (t && titles.indexOf(t) === -1)
        titles.push(t);
      if (ot && titles.indexOf(ot) === -1)
        titles.push(ot);
    }
    return titles;
  });
}
function searchAnime(query) {
  return __async(this, null, function* () {
    try {
      var body = "value=" + encodeURIComponent(query);
      var res = yield fetch(`${BASE_URL}/api/search`, {
        method: "POST",
        headers: {
          "User-Agent": UA,
          "Accept": "application/json",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          "Referer": BASE_URL + "/"
        },
        body: body,
        redirect: "follow"
      });
      if (!res.ok)
        return [];
      var data = yield res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  });
}
function entryLang(entryFlag, animeTitle) {
  if (entryFlag === 1)
    return "LAT";
  var t = (animeTitle || "").toLowerCase();
  if (t.indexOf("latino") !== -1 || t.indexOf("castellano") !== -1)
    return "LAT";
  return "SUB";
}
function resolveYourUpload(embedUrl, pageUrl) {
  return __async(this, null, function* () {
    try {
      embedUrl = embedUrl.replace("/watch/", "/embed/");
      var res = yield fetch(embedUrl, {
        headers: { "User-Agent": UA, "Accept": "text/html", "Referer": pageUrl || BASE_URL + "/" },
        redirect: "follow"
      });
      if (!res.ok)
        return null;
      var html = yield res.text();
      var m = html.match(/file:\s*'([^']+\.mp4[^']*)'/i) || html.match(/file:\s*"([^"]+\.mp4[^"]*)"/i) || html.match(/property=["']og:video["'][^>]+content=["']([^"']+)["']/i) || html.match(/content=["']([^"']+)["'][^>]+property=["']og:video["']/i);
      if (!m || m[1].indexOf("http") !== 0)
        return null;
      return {
        url: m[1],
        quality: "HD",
        headers: { "User-Agent": UA, "Referer": "https://www.yourupload.com/" }
      };
    } catch (e) {
      return null;
    }
  });
}
function processVideoEntry(entry, animeTitle, pageUrl) {
  return __async(this, null, function* () {
    try {
      var server = entry[0] || "";
      var url = entry[1] || "";
      if (!url || url.indexOf("http") !== 0)
        return null;
      var lang = entryLang(entry[3], animeTitle);
      var slow = server.toLowerCase();
      var result = null;
      var serverLabel = server;
      if (url.indexOf("yourupload.com") !== -1) {
        serverLabel = "YourUpload";
        result = yield resolveYourUpload(url, pageUrl);
      } else {
        console.log(`[TioAnime] Sin resolver (${server}): ${url.substring(0, 70)}`);
        return null;
      }
      if (!result || !result.url)
        return null;
      var langLabel = LANG_LABELS[lang] || lang;
      return {
        name: withSourceName("TioAnime", serverLabel),
        title: `${result.quality || "HD"} · ${langLabel} · ${serverLabel}`,
        url: result.url,
        quality: result.quality || "HD",
        lang: lang,
        headers: result.headers || {}
      };
    } catch (e) {
      return null;
    }
  });
}
function extractVideos(episodeHtml) {
  var m = episodeHtml.match(/var videos = (\[[\s\S]*?\]);/);
  if (!m)
    return [];
  try {
    var arr = JSON.parse(m[1].replace(/\\\//g, "/"));
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}
function extractEpisodes(animeHtml) {
  var m = animeHtml.match(/var episodes = \[([^\]]*)\]/);
  if (!m)
    return [];
  var out = [];
  var parts = m[1].split(",");
  for (var i = 0; i < parts.length; i++) {
    var n = parseInt(parts[i].trim());
    if (!isNaN(n))
      out.push(n);
  }
  return out;
}
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    if (!tmdbId || !mediaType)
      return [];
    var wantMovie = mediaType === "movie";
    var epNum = wantMovie ? 1 : episode;
    if (!wantMovie && (!season || !episode))
      return [];
    var startTime = Date.now();
    console.log(`[TioAnime] Buscando: TMDB ${tmdbId} (${mediaType})` + (wantMovie ? "" : ` S${season}E${episode}`));
    try {
      var titles = yield getTmdbTitles(tmdbId, mediaType);
      if (!titles.length) {
        console.log("[TioAnime] Sin títulos TMDB");
        return [];
      }
      var seasonNum = parseInt(season, 10);
      var seasonOrd = !wantMovie && seasonNum > 1 ? ordinal(seasonNum) : "";
      var matchTitles = titles.slice();
      if (seasonOrd) {
        for (var si = 0; si < titles.length; si++) {
          var seasonTitles = [
            titles[si] + " " + seasonOrd + " Season",
            titles[si] + " Season " + seasonNum
          ];
          for (var sj = 0; sj < seasonTitles.length; sj++) {
            if (matchTitles.indexOf(seasonTitles[sj]) === -1)
              matchTitles.push(seasonTitles[sj]);
          }
        }
      }
      var animeUrl = null;
      var animeTitle = "";
      var queries = [];
      var addQ = function(q) {
        q = (q || "").trim().replace(/\s+/g, " ");
        if (q && queries.indexOf(q) === -1 && queries.length < 12)
          queries.push(q);
      };
      for (var qi = 0; qi < titles.length; qi++) {
        addQ(titles[qi]);
        if (seasonOrd) {
          addQ(titles[qi] + " " + seasonOrd + " Season");
          addQ(titles[qi] + " Season " + seasonNum);
        }
        var words = normalize(titles[qi]).split(" ").filter(Boolean);
        var long = [];
        for (var wi = 0; wi < words.length; wi++) {
          if (words[wi].length > 3 && words[wi] !== "movie" && words[wi] !== "pelicula" && words[wi] !== "part" && words[wi] !== "parte")
            long.push(words[wi]);
        }
        if (long.length >= 2) {
          addQ(long.slice(0, 2).join(" "));
          addQ(long.slice(-2).join(" "));
        }
      }
      var searchBatches = yield Promise.all(queries.map(function(q) { return searchAnime(q); }));
      var pooled = [];
      for (var sbi = 0; sbi < searchBatches.length; sbi++) {
        var batch = searchBatches[sbi];
        for (var bj = 0; bj < batch.length; bj++) {
          var dup = false;
          for (var dj = 0; dj < pooled.length; dj++) {
            if (String(pooled[dj].id) === String(batch[bj].id)) {
              dup = true;
              break;
            }
          }
          if (!dup)
            pooled.push(batch[bj]);
        }
      }
      {
        var filtered = [];
        for (var fi = 0; fi < pooled.length; fi++) {
          var rtype = String(pooled[fi].type || "");
          var rIsMovie = rtype === "1";
          if (wantMovie && !rIsMovie)
            continue;
          if (!wantMovie && rIsMovie)
            continue;
          filtered.push(pooled[fi]);
        }
        var best = null;
        var bestScore = -9999;
        for (var bi = 0; bi < filtered.length; bi++) {
          var sc = scoreTitle(filtered[bi].title, matchTitles);
          if (sc > bestScore) {
            bestScore = sc;
            best = filtered[bi];
          }
        }
        if (best && bestScore >= 300) {
          animeTitle = best.title;
          animeUrl = `${BASE_URL}/anime/${best.slug}`;
          console.log(`[TioAnime] Seleccionado: "${animeTitle}" score=${bestScore}`);
        }
      }
      if (!animeUrl) {
        console.log("[TioAnime] Sin resultados en búsqueda");
        return [];
      }
      var aRes = yield fetch(animeUrl, { headers: HEADERS, redirect: "follow" });
      if (!aRes.ok)
        return [];
      var animeHtml = yield aRes.text();
      var episodes = extractEpisodes(animeHtml);
      var targetEp = wantMovie ? (episodes.length ? episodes[0] : 1) : parseInt(episode);
      if (!wantMovie && episodes.length && episodes.indexOf(targetEp) === -1) {
        console.log("[TioAnime] Episodio no listado");
        return [];
      }
      var epUrl = animeUrl.replace("/anime/", "/ver/") + "-" + targetEp;
      console.log(`[TioAnime] Episodio: ${epUrl}`);
      var eRes = yield fetch(epUrl, { headers: HEADERS, redirect: "follow" });
      if (!eRes.ok)
        return [];
      var videos = extractVideos(yield eRes.text());
      if (!videos.length) {
        console.log("[TioAnime] Sin videos en episodio");
        return [];
      }
      console.log(`[TioAnime] ${videos.length} videos`);
      var resolved = yield allSettled(videos.map(function(v) { return processVideoEntry(v, animeTitle, epUrl); }));
      var streams = [];
      for (var ri = 0; ri < resolved.length; ri++) {
        if (resolved[ri].status === "fulfilled" && resolved[ri].value)
          streams.push(resolved[ri].value);
      }
      var elapsed = ((Date.now() - startTime) / 1e3).toFixed(2);
      console.log(`[TioAnime] ✓ ${streams.length} streams en ${elapsed}s`);
      return streams;
    } catch (e) {
      console.log(`[TioAnime] Error: ${e.message}`);
      return [];
    }
  });
}
