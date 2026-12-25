const consoleMethods = [
  "assert",
  "count",
  "debug",
  "dir",
  "dirxml",
  "error",
  "exception",
  "group",
  "groupCollapsed",
  "groupEnd",
  "info",
  "log",
  "markTimeline",
  "profile",
  "profileEnd",
  "time",
  "timeEnd",
  "trace",
  "warn",
];

if (!window.console) {
  window.console = {};
}

for (const method of consoleMethods) {
  if (typeof window.console[method] !== "function") {
    window.console[method] = function () {};
  }
}

function log(...args) {
  window.console.log(...args);
}

window.log = log;

function urlEncode(value) {
  const text = String(value);
  let encoded = "";

  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);

    if (/[a-zA-Z0-9_.]/.test(character)) {
      encoded += character;
      continue;
    }

    if (character === " ") {
      encoded += "+";
      continue;
    }

    const hex = text.charCodeAt(index).toString(16).toUpperCase().padStart(2, "0");
    encoded += `%${hex}`;
  }

  return encoded;
}

function urlDecode(value) {
  let decoded = String(value);
  const encodedPattern = /%([^%]{2})/;
  let match = encodedPattern.exec(decoded);

  while (match) {
    const character = String.fromCharCode(Number.parseInt(match[1], 16));
    decoded = decoded.replace(match[0], character);
    match = encodedPattern.exec(decoded);
  }

  return decoded;
}

$.extend({
  URLEncode: urlEncode,
  URLDecode: urlDecode,
});

function setCookie(name, value, days) {
  let cookie = `${name}=${encodeURIComponent(value)}`;

  if (days !== null && days !== undefined) {
    const expires = new Date();
    expires.setDate(expires.getDate() + days);
    cookie += `; expires=${expires.toUTCString()}`;
  }

  document.cookie = cookie;
}

function getCookie(name) {
  for (const cookie of document.cookie.split(";")) {
    const separatorIndex = cookie.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = cookie.slice(0, separatorIndex).trim();
    if (key === name) {
      return decodeURIComponent(cookie.slice(separatorIndex + 1).trim());
    }
  }

  return null;
}
