const MAX_CODE_CHARACTERS = 12;
const CODE_GROUP_SIZE = 4;

function formatCode(input) {
  let formatted = "";
  let characterCount = 0;

  for (const character of input.val()) {
    if (characterCount >= MAX_CODE_CHARACTERS) {
      break;
    }

    if (/[\s-]/.test(character)) {
      continue;
    }

    if (characterCount > 0 && characterCount % CODE_GROUP_SIZE === 0) {
      formatted += "-";
    }

    formatted += character;
    characterCount += 1;
  }

  input.val(formatted);
  return formatted;
}

function addThousandSeparator(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function canUpdateStats() {
  if (
    typeof totalUsers === "undefined" ||
    typeof paidUsers === "undefined" ||
    typeof totalUsersRate === "undefined" ||
    typeof paidUsersRate === "undefined"
  ) {
    return false;
  }

  return (
    !Number.isNaN(totalUsersRate) &&
    !Number.isNaN(paidUsersRate) &&
    totalUsersRate > 0 &&
    paidUsersRate > 0
  );
}

function updateStats() {
  if (!canUpdateStats()) {
    return;
  }

  totalUsers += totalUsersRate;
  paidUsers += paidUsersRate;

  $(".total_users").text(addThousandSeparator(Math.trunc(totalUsers)));
  $(".paid_users").text(addThousandSeparator(Math.trunc(paidUsers)));
}

function createTweetItem(tweet) {
  const item = $("<li></li>").addClass("tweet");
  $("<div></div>").addClass("message").text(tweet.text).appendTo(item);
  $("<span></span>").addClass("timestamp").text($.timeago(tweet.created_at)).appendTo(item);
  return item;
}

function loadTwitter() {
  $.get("/feeds/twitter", function (data) {
    const tweets = JSON.parse(data)
      .results.filter(function (tweet) {
        return !tweet.text.startsWith("@");
      })
      .slice(0, 4);
    const list = $("<ul></ul>");

    for (const tweet of tweets) {
      createTweetItem(tweet).appendTo(list);
    }

    $("#twitter div").empty().append(list);
  });
}

function createTumblrItem(post) {
  const item = $("<li></li>").addClass("tumblr");
  $("<span></span>").addClass("title").text(post["regular-title"]).appendTo(item);
  $("<div></div>").addClass("timestamp").text($.timeago(post.date)).appendTo(item);
  return item;
}

function loadTumblr() {
  $.get("/feeds/tumblr", function (data) {
    const posts = JSON.parse(data)
      .posts.filter(function (post) {
        return Boolean(post["regular-title"]);
      })
      .slice(0, 5);
    const list = $("<ul></ul>");

    for (const post of posts) {
      createTumblrItem(post).appendTo(list);
    }

    $("#tumblr div").empty().append(list);
  });
}

$(document).ready(function () {
  if (window.location.pathname !== "/") {
    return;
  }

  loadTwitter();
  loadTumblr();

  if (typeof totalUsersRate !== "undefined" && typeof paidUsersRate !== "undefined") {
    window.setInterval(updateStats, 1000);
  }
});
