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
const cheerio = require("cheerio-without-node-native");
const CryptoJS = require("crypto-js");
const TMDB_API_KEY = "439c478a771f35c05022f9feabcca01c";
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const DEFAULT_API_BASE = "https://id-mapping-api-showbox-proxy.hf.space/api/media";
const WORKING_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Accept": "application/json",
  "Accept-Language": "en-US,en;q=0.9",
  "Content-Type": "application/json"
};

function fetchWithTimeout(url, options, timeoutMs) {
  const opts = options || {};
  const ms = timeoutMs || 12000;
  if (typeof AbortController === "undefined") {
    return fetch(url, opts);
  }
  const controller = new AbortController();
  const timer = setTimeout(function() {
    controller.abort();
  }, ms);
  return fetch(url, Object.assign({}, opts, { signal: controller.signal })).finally(function() {
    clearTimeout(timer);
  });
}

function getUiToken() {
  try {
    let rawToken = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpYXQiOjE3OTgwNjk4MzEsIm5iZiI6MTc5ODA2OTgzMSwiZXhwIjoxODI5MTczODUxLCJkYXRhIjp7InVpZCI6MjU3OTA3MiwidG9rZW4iOiJmMDU3NDFhYzU5ODA1ZmJkMGEwNWIzNjRmNGIyMWI4ZCJ9fQ.7ruhuN3eItxtblUZLfO6izacRWV1QJ2DtCtTxj8DQ-U";
    if (typeof global !== "undefined" && global.SCRAPER_SETTINGS && global.SCRAPER_SETTINGS.uiToken) {
      rawToken = String(global.SCRAPER_SETTINGS.uiToken).trim();
    } else if (typeof window !== "undefined" && window.SCRAPER_SETTINGS && window.SCRAPER_SETTINGS.uiToken) {
      rawToken = String(window.SCRAPER_SETTINGS.uiToken).trim();
    }
    if (!rawToken)
      return "";
    return rawToken;
  } catch (e) {
  }
  return "";
}
function getOssGroup() {
  try {
    if (typeof global !== "undefined" && global.SCRAPER_SETTINGS && global.SCRAPER_SETTINGS.ossGroup) {
      return String(global.SCRAPER_SETTINGS.ossGroup);
    }
    if (typeof window !== "undefined" && window.SCRAPER_SETTINGS && window.SCRAPER_SETTINGS.ossGroup) {
      return String(window.SCRAPER_SETTINGS.ossGroup);
    }
  } catch (e) {
  }
  return null;
}
function getApiBase() {
  try {
    if (typeof global !== "undefined" && global.SCRAPER_SETTINGS && global.SCRAPER_SETTINGS.apiBase) {
      return String(global.SCRAPER_SETTINGS.apiBase);
    }
    if (typeof window !== "undefined" && window.SCRAPER_SETTINGS && window.SCRAPER_SETTINGS.apiBase) {
      return String(window.SCRAPER_SETTINGS.apiBase);
    }
  } catch (e) {
  }
  return DEFAULT_API_BASE;
}
function getQualityFromName(qualityStr) {
  if (!qualityStr)
    return "Unknown";
  const quality = qualityStr.toUpperCase();
  if (quality === "ORG" || quality === "ORIGINAL")
    return "Original";
  if (quality === "4K" || quality === "2160P")
    return "4K";
  if (quality === "1440P" || quality === "2K")
    return "1440p";
  if (quality === "1080P" || quality === "FHD")
    return "1080p";
  if (quality === "720P" || quality === "HD")
    return "720p";
  if (quality === "480P" || quality === "SD")
    return "480p";
  if (quality === "360P")
    return "360p";
  if (quality === "240P")
    return "240p";
  const match = qualityStr.match(/(\d{3,4})[pP]?/);
  if (match) {
    const resolution = parseInt(match[1]);
    if (resolution >= 2160)
      return "4K";
    if (resolution >= 1440)
      return "1440p";
    if (resolution >= 1080)
      return "1080p";
    if (resolution >= 720)
      return "720p";
    if (resolution >= 480)
      return "480p";
    if (resolution >= 360)
      return "360p";
    return "240p";
  }
  return "Unknown";
}
function formatFileSize(sizeStr) {
  if (!sizeStr)
    return "Unknown";
  if (typeof sizeStr === "string" && (sizeStr.includes("GB") || sizeStr.includes("MB") || sizeStr.includes("KB"))) {
    return sizeStr;
  }
  if (typeof sizeStr === "number") {
    const gb = sizeStr / (1024 * 1024 * 1024);
    if (gb >= 1)
      return `${gb.toFixed(2)} GB`;
    const mb = sizeStr / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  }
  return sizeStr;
}
function getTMDBDetails(tmdbId, mediaType) {
  return __async(this, null, function* () {
    const endpoint = mediaType === "tv" ? "tv" : "movie";
    const url = `${TMDB_BASE_URL}/${endpoint}/${tmdbId}?api_key=${TMDB_API_KEY}`;
    try {
      const response = yield fetchWithTimeout(url, {}, 4000);
      if (!response.ok)
        throw new Error(`HTTP ${response.status}`);
      const data = yield response.json();
      const title = mediaType === "tv" ? data.name : data.title;
      const releaseDate = mediaType === "tv" ? data.first_air_date : data.release_date;
      const year = releaseDate ? parseInt(releaseDate.split("-")[0]) : null;
      return { title, year };
    } catch (e) {
      console.log(`[ShowBox] TMDB details query failed: ${e.message}`);
      return { title: `TMDB ID ${tmdbId}`, year: null };
    }
  });
}
function extractFebBoxShare(showboxId, mediaType, seasonNum, episodeNum, uiToken) {
  return __async(this, null, function* () {
    const streams = [];
    try {
      const boxType = mediaType === "tv" ? 2 : 1;
      const sharePageUrl = `https://www.febbox.com/mbp/to_share_page?box_type=${boxType}&mid=${showboxId}&json=1`;
      const shareRes = yield fetchWithTimeout(sharePageUrl, {}, 10000).then((res) => res.json()).catch(() => null);
      if (!shareRes || shareRes.code !== 1 || !shareRes.data)
        return [];
      const shareLink = shareRes.data.share_link || shareRes.data.shareLink;
      if (!shareLink)
        return [];
      const shareKey = shareLink.split("/").pop();
      const listUrl = `https://www.febbox.com/file/file_share_list?share_key=${shareKey}`;
      const listRes = yield fetchWithTimeout(listUrl, { headers: { "Accept-Language": "en" } }, 10000).then((res) => res.json()).catch(() => null);
      if (!listRes || listRes.code !== 1 || !listRes.data || !listRes.data.file_list)
        return [];
      let fids = [];
      if (mediaType === "movie") {
        fids = listRes.data.file_list;
      } else {
        const seasonName = `season ${seasonNum}`;
        const seasonFolder = listRes.data.file_list.find((f) => f.file_name && f.file_name.toLowerCase() === seasonName);
        if (!seasonFolder)
          return [];
        const seasonListUrl = `https://www.febbox.com/file/file_share_list?share_key=${shareKey}&parent_id=${seasonFolder.fid}&page=1`;
        const seasonRes = yield fetchWithTimeout(seasonListUrl, { headers: { "Accept-Language": "en" } }, 10000).then((res) => res.json()).catch(() => null);
        if (!seasonRes || seasonRes.code !== 1 || !seasonRes.data || !seasonRes.data.file_list)
          return [];
        const seasonSlug = String(seasonNum).padStart(2, "0");
        const episodeSlug = String(episodeNum).padStart(2, "0");
        fids = seasonRes.data.file_list.filter(
          (f) => f.file_name && (f.file_name.toLowerCase().includes(`s${seasonSlug}e${episodeSlug}`) || f.file_name.toLowerCase().includes(`s${seasonNum}e${episodeNum}`))
        );
      }
      const videoHeaders = {
        "Accept": "*/*",
        "Accept-Language": "en-US,en;q=0.8",
        "Connection": "keep-alive",
        "Range": "bytes=0-",
        "Referer": "https://www.febbox.com/",
        "User-Agent": WORKING_HEADERS["User-Agent"]
      };
      const formattedCookie = uiToken.startsWith("ui=") ? uiToken : `ui=${uiToken}`;
      const resultsPerFile = yield Promise.all(
        fids.map((file) =>
          __async(this, null, function* () {
            const qualityUrl = `https://www.febbox.com/console/video_quality_list?fid=${file.fid}&share_key=${shareKey}`;
            const qualityRes = yield fetchWithTimeout(qualityUrl, {
              headers: { "Cookie": formattedCookie }
            }, 10000).then((res) => res.json()).catch(() => null);
            if (!qualityRes || !qualityRes.html) return [];
            const $ = cheerio.load(qualityRes.html);
            const fileStreams = [];
            $("div.file_quality").each((i, el) => {
              const $quality = $(el);
              const streamUrl = $quality.attr("data-url");
              const qualityLabel = $quality.attr("data-quality");
              const sizeText = $quality.find(".size").text().trim();
              if (streamUrl) {
                const normalizedQuality = getQualityFromName(qualityLabel);
                fileStreams.push({
                  name: `ShowBox FebBox [${normalizedQuality}]`,
                  title: file.file_name,
                  url: streamUrl,
                  quality: normalizedQuality,
                  size: sizeText || file.file_size || "Unknown",
                  headers: videoHeaders,
                  provider: "showbox"
                });
              }
            });
            return fileStreams;
          })
        )
      );
      for (const fileStreams of resultsPerFile) {
        streams.push(...fileStreams);
      }
    } catch (e) {
      console.error(`[ShowBox] In-built share extraction error: ${e.message}`);
    }
    return streams;
  });
}
function processShowBoxResponse(data, mediaInfo, mediaType, seasonNum, episodeNum) {
  const streams = [];
  try {
    if (!data || !data.success)
      return streams;
    if (!data.versions || !Array.isArray(data.versions) || data.versions.length === 0)
      return streams;
    let streamTitle = mediaInfo.title || "Unknown Title";
    if (mediaInfo.year)
      streamTitle += ` (${mediaInfo.year})`;
    if (mediaType === "tv" && seasonNum && episodeNum) {
      streamTitle = `${mediaInfo.title || "Unknown"} S${String(seasonNum).padStart(2, "0")}E${String(episodeNum).padStart(2, "0")}`;
      if (mediaInfo.year)
        streamTitle += ` (${mediaInfo.year})`;
    }
    data.versions.forEach(function(version, versionIndex) {
      const versionSize = version.size || "Unknown";
      if (version.links && Array.isArray(version.links)) {
        version.links.forEach(function(link) {
          if (!link.url)
            return;
          const normalizedQuality = getQualityFromName(link.quality || "Unknown");
          if (!["Original", "1080p", "720p"].includes(normalizedQuality))
  return;
          const linkSize = link.size || versionSize;
          let streamName = "ShowBox";
          if (data.versions.length > 1) {
            streamName += ` V${versionIndex + 1}`;
          }
          streamName += ` ${normalizedQuality}`;
          streams.push({
            name: streamName,
            title: streamTitle,
            url: link.url,
            quality: normalizedQuality,
            size: formatFileSize(linkSize),
            provider: "showbox",
            speed: link.speed || null
          });
        });
      }
    });
  } catch (error) {
    console.error(`[ShowBox] Error processing response: ${error.message}`);
  }
  return streams;
}
function getStreams(tmdbId, mediaType = "movie", seasonNum = null, episodeNum = null) {
  return __async(this, null, function* () {
    const uiToken = getUiToken();
    const ossGroup = getOssGroup();
    const apiBase = getApiBase();
    if (!uiToken)
      return [];
    try {
      const proxyUrl = (mediaType === "tv" && seasonNum && episodeNum)
        ? (ossGroup
            ? `${apiBase}/tv/${tmdbId}/oss=${ossGroup}/${seasonNum}/${episodeNum}?cookie=${encodeURIComponent(uiToken)}`
            : `${apiBase}/tv/${tmdbId}/${seasonNum}/${episodeNum}?cookie=${encodeURIComponent(uiToken)}`)
        : `${apiBase}/movie/${tmdbId}?cookie=${encodeURIComponent(uiToken)}`;
      let showboxId = null;
      let streams = [];
      const [mediaInfo, response] = yield Promise.all([
        getTMDBDetails(tmdbId, mediaType),
        fetchWithTimeout(proxyUrl, { headers: WORKING_HEADERS }, 12000).catch(() => null)
      ]);
      if (response && response.ok) {
        const data = yield response.json().catch(() => null);
        if (data) {
          streams = processShowBoxResponse(data, mediaInfo, mediaType, seasonNum, episodeNum);
          showboxId = data.id || data.mid || (data.data && (data.data.id || data.data.mid)) || null;
        }
      }
      if (showboxId && streams.length === 0) {
        const directStreams = yield extractFebBoxShare(showboxId, mediaType, seasonNum, episodeNum, uiToken);
        if (directStreams.length > 0) {
          streams = streams.concat(directStreams);
        }
      }
      const qualityOrder = {
        "Original": 6, "4K": 5, "1440p": 4, "1080p": 3,
        "720p": 2, "480p": 1, "360p": 0, "240p": -1, "Unknown": -2
      };
      streams.sort(function(a, b) {
        return (qualityOrder[b.quality] || -2) - (qualityOrder[a.quality] || -2);
      });
      return streams;
    } catch (error) {
      console.error(`[ShowBox] Scraper execution failure: ${error.message}`);
      return [];
    }
  });
}
function onSettings() {
  return __async(this, null, function* () {
    return [
      { type: "header", label: "ShowBox Configuration" },
      {
        type: "text",
        isPassword: true,
        key: "uiToken",
        label: "FebBox UI Token (Cookie)",
        placeholder: "ui=...",
        description: "Go to febbox.com, login, and copy your 'ui' cookie value from your browser."
      },
      {
        type: "text",
        key: "ossGroup",
        label: "FebBox OSS Group (Optional)",
        placeholder: "",
        description: "Optional OSS group parameter."
      }
    ];
  });
}
module.exports = { getStreams, onSettings };
