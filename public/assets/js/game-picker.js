const playNow = document.querySelector("#play-now");
const picker = document.querySelector("#game-picker");
const closeButton = picker.querySelector(".game-picker-close");
const search = document.querySelector("#game-picker-search");
const status = document.querySelector("#game-picker-status");
const list = document.querySelector("#game-picker-list");
const emptyMessage = document.querySelector("#game-picker-empty");

let games = [];

function matchesSearch(game, query) {
  const searchableText = `${game.label} ${game.file}`.toLowerCase();
  return searchableText.includes(query);
}

function createGameItem(game) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  const label = document.createElement("span");
  const typeLabel = document.createElement("small");

  link.href = `/GAMES/${encodeURIComponent(game.file)}`;
  label.textContent = game.label;
  typeLabel.textContent = game.type === "zip" ? "Download" : "Play";

  if (game.type === "zip") {
    link.download = game.file;
  }

  link.append(label, typeLabel);
  item.append(link);
  return item;
}

function renderGames(query = "") {
  const normalizedQuery = query.trim().toLowerCase();
  const matchingGames = games.filter(function (game) {
    return matchesSearch(game, normalizedQuery);
  });
  const fragment = document.createDocumentFragment();

  for (const game of matchingGames) {
    fragment.append(createGameItem(game));
  }

  list.replaceChildren(fragment);
  status.textContent = `${matchingGames.length} OF ${games.length} Clients`;
  emptyMessage.hidden = matchingGames.length > 0;
}

async function loadGames() {
  try {
    const response = await fetch("/games.json");
    if (!response.ok) {
      throw new Error(`Could not load the game list (${response.status}).`);
    }

    games = await response.json();
    renderGames(search.value);
  } catch (error) {
    status.textContent = "Games and clients could not be loaded.";
    console.error(error);
  }
}

playNow.addEventListener("click", async function (event) {
  event.preventDefault();
  picker.showModal();
  search.focus();

  if (games.length === 0) {
    await loadGames();
  }
});

search.addEventListener("input", function () {
  renderGames(search.value);
});

closeButton.addEventListener("click", function () {
  picker.close();
});

picker.addEventListener("click", function (event) {
  if (event.target === picker) {
    picker.close();
  }
});
