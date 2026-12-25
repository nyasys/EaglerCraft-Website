import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { siteDescription } from "@/lib/site-metadata";

type ForkMeBabyOptions = {
  position: string;
  link: string;
  sticky: boolean;
};

type ForkMeBabyWindow = Window & {
  forkMeBaby?: {
    (options: ForkMeBabyOptions): void;
  };
};

const homepageScripts = [
  "/assets/js/game-picker.js",
  "https://cdn.jsdelivr.net/gh/vivensio/fork-me-baby@master/dist/fork-me-baby.min.js",
];

function loadScript(src: string): Promise<void> {
  return new Promise(function (resolve) {
    const script = document.createElement("script");
    script.src = src;
    script.dataset["siteScript"] = "true";

    script.addEventListener(
      "load",
      function () {
        resolve();
      },
      { once: true },
    );

    script.addEventListener(
      "error",
      function () {
        console.error(`Could not load site script: ${src}`);
        resolve();
      },
      { once: true },
    );

    document.body.append(script);
  });
}

async function loadHomepageScripts(): Promise<void> {
  for (const src of homepageScripts) {
    await loadScript(src);
  }
}

function initForkMeBaby(): void {
  const forkMeBaby = (window as ForkMeBabyWindow).forkMeBaby;

  if (typeof forkMeBaby !== "function") {
    return;
  }

  forkMeBaby({
    position: "top-left",
    link: "https://github.com/nyasys/EaglerCraft-Website",
    sticky: true,
  });
}

function HomePage() {
  useEffect(function () {
    if (document.querySelector("script[data-site-script]")) {
      return;
    }

    loadHomepageScripts().then(initForkMeBaby);
  }, []);

  return (
    <>
      <div id="wrap">
        <header>
          <div id="header_container" className="clearfix">
            <a id="logo" href="/">
              EaglerCraft
            </a>
            <ul id="menu">
              <li>
                <a href="/">Home</a>
              </li>
              <li>
                <a href="/pages/game/index.html">Game</a>
                <ul>
                  <li>
                    <a href="/pages/game/index.html">What Is EaglerCraft?</a>
                  </li>
                  <li>
                    <a href="/pages/game/howtoplay.html">Getting Started</a>
                  </li>
                  <li>
                    <a href="/pages/info/community-credits.html">Community &amp; Credits</a>
                  </li>
                </ul>
              </li>
              <li>
                <a href="/pages/info/community-credits.html">Community</a>
              </li>
              <li>
                <a href="/pages/account/profile.html">Profile</a>
              </li>
            </ul>
            <div id="userbox">
              <span className="logged-out">
                <a href="/pages/account/login.html">Log In</a>
              </span>
            </div>
          </div>
        </header>

        <div id="main" role="main" className="clearfix controller-Site action-index">
          <section className="left">
            <h1>Play EaglerCraft</h1>
            <p>Build, explore, and play with friends right in your browser.</p>
            <div className="homepage-video">
              <iframe
                src="https://www.youtube.com/embed/YAhXcqnHuEg"
                title="EaglerCraft video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </section>
          <aside id="animals">
            <p>
              <a href="#game-picker" className="buy-now" id="play-now">
                Play Now!
              </a>
            </p>
            <p>
              <a href="/pages/game/howtoplay.html" className="how-to-play-link">
                How To Play?
              </a>
            </p>
          </aside>
          <div style={{ clear: "both", height: 0 }} />
          <section className="left three_col social" id="facebook">
            <h2>
              <a href="/pages/info/community-credits.html">Community</a>
            </h2>
            <p>Find community links, forums, and places to share what you build.</p>
            <p>
              <a href="/pages/info/community-credits.html">Visit the community</a>
            </p>
          </section>
          <section className="mid three_col social minecon-banner">
            <h2>
              <a href="/pages/game/index.html">About EaglerCraft</a>
            </h2>
            <p>Learn about the project, its history, and the people who contributed to it.</p>
            <p>
              <a href="/pages/game/index.html">Learn more</a>
            </p>
          </section>
          <section className="right three_col social" id="twitter">
            <h2>
              <a href="/pages/info/community-credits.html">Community &amp; Credits</a>
            </h2>
            <p>See the people and technologies that helped make the project.</p>
            <p>
              <a href="/pages/info/community-credits.html">View Community &amp; Credits</a>
            </p>
          </section>
        </div>
      </div>

      <dialog id="game-picker" aria-labelledby="game-picker-title">
        <div className="game-picker-header">
          <h2 id="game-picker-title">Choose A Game &amp; Client</h2>
        </div>
        <button className="game-picker-close" type="button" aria-label="Close game picker">
          &times;
        </button>
        <label className="game-picker-search-label" htmlFor="game-picker-search">
          Search For ANY Client!
        </label>
        <input id="game-picker-search" type="search" placeholder="Type Here" autoComplete="off" />
        <p id="game-picker-status" aria-live="polite">
          Loading games and clients...
        </p>
        <ul id="game-picker-list" aria-label="Games and clients" />
        <p id="game-picker-empty" hidden>
          No Matching Clients!
        </p>
      </dialog>

      <footer>
        EaglerCraft &copy; 2020-2026. Original project contributions are open source and free to
        use; third-party materials remain under their owners' terms. &mdash;
        <a href="/pages/info/terms.html">Terms of Use</a>
      </footer>
    </>
  );
}

export const Route = createFileRoute("/")({
  head: function () {
    return {
      meta: [
        { title: "EaglerCraft" },
        { name: "description", content: siteDescription },
        { property: "og:title", content: "EaglerCraft" },
        { property: "og:description", content: siteDescription },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "stylesheet", href: "/assets/css/style.css" }],
    };
  },
  component: HomePage,
});
