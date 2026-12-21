//<![CDATA[
/* jshint esversion: 9 */

// 1. Trophy Filtering System (#trophySearch) + Reset + Live Result Count
// What it does: Filters .trophy and .dlc-trophy items by trophy name, DLC group name, "paid"/"free" DLC status, or "missable"/"glitchy"/"buggy" keywords, resets via #resetTrophySearch, toggles .dlc-container and .media-container visibility, and updates #filter-count.
function updateFilterCount() {
  const filterCountEl = document.getElementById("filter-count");
  if (!filterCountEl) return;

  if (!filterCountEl.hasAttribute("aria-live")) {
    filterCountEl.setAttribute("aria-live", "polite");
  }

  const allTrophies = Array.from(document.querySelectorAll(".trophy, .dlc-trophy"));
  const visibleTrophies = allTrophies.filter((trophy) => !trophy.classList.contains("is-hidden"));

  filterCountEl.textContent = `Showing ${visibleTrophies.length} of ${allTrophies.length} trophies`;
}

function hasTrueDataAttr(el, attrName) {
  if (!el) return false;
  return (el.dataset[attrName] || "").toLowerCase().trim() === "true";
}

function isTrophyMissable(trophy) {
  return hasTrueDataAttr(trophy, "missable");
}

function isTrophyGlitchy(trophy) {
  return hasTrueDataAttr(trophy, "glitchy");
}

function filterTrophies() {
  const input = document.querySelector("#trophySearch");
  if (!input) return;

  const query = input.value.toLowerCase().trim();
  const isStatusSearch = query === "paid" || query === "free";
  const wantedStatus = query === "paid" ? "true" : "false";
  const isMissableSearch = query === "missable";
  const isGlitchySearch = query === "glitchy" || query === "buggy";
  const isSpecialKeyword = isStatusSearch || isMissableSearch || isGlitchySearch;

  const dlcContainers = document.querySelectorAll(".dlc-container");
  const matchingGroups = new Set();

  // 1. Evaluate DLC Containers (Group name or Paid/Free status)
  for (const container of dlcContainers) {
    const group = (container.dataset.group || "").toLowerCase().trim();
    const paidStatus = container.dataset.paid;

    const groupMatches = !isSpecialKeyword && query !== "" && group.includes(query);
    const containerMatches = !query || (isStatusSearch ? paidStatus === wantedStatus : groupMatches);

    if (containerMatches && group) matchingGroups.add(group);
  }

  // 2. Process ALL individual trophies across the page (Base game & inside DLC containers)
  for (const trophy of document.querySelectorAll(".trophy, .dlc-trophy")) {
    const name = (trophy.dataset.name || "").toLowerCase();
    const parentContainer = trophy.closest(".dlc-container");

    let matches;
    if (!query) {
      matches = true;
    } else if (isMissableSearch) {
      matches = isTrophyMissable(trophy);
    } else if (isGlitchySearch) {
      matches = isTrophyGlitchy(trophy);
    } else if (isStatusSearch) {
      matches = parentContainer ? parentContainer.dataset.paid === wantedStatus : false;
    } else {
      const nameMatches = name.includes(query);
      const groupMatches = parentContainer && matchingGroups.has((parentContainer.dataset.group || "").toLowerCase().trim());
      matches = nameMatches || groupMatches;
    }

    trophy.classList.toggle("is-hidden", !matches);
    trophy.style.setProperty("display", matches ? "flex" : "none", "important");
  }

  // 3. DLC Container & Overview visibility clean-up
  for (const container of dlcContainers) {
    const hasVisibleChild = container.querySelector(".trophy:not(.is-hidden), .dlc-trophy:not(.is-hidden)");
    const group = (container.dataset.group || "").toLowerCase().trim();
    const groupQueryMatch = !isSpecialKeyword && query && group.includes(query);
    const statusQueryMatch = isStatusSearch && container.dataset.paid === wantedStatus;

    const shouldShowContainer = !query || groupQueryMatch || statusQueryMatch || hasVisibleChild;

    container.classList.toggle("is-hidden", !shouldShowContainer);
    container.style.setProperty("display", shouldShowContainer ? "block" : "none", "important");

    // Hide .overview-node (and trailing <hr>) during specific trophy-name/keyword searches
    const overview = container.querySelector(".overview-node");
    const divider = container.querySelector(":scope > hr");
    const shouldShowOverview = !query || groupQueryMatch || statusQueryMatch;

    if (overview) {
      overview.classList.toggle("is-hidden", !shouldShowOverview);
      overview.style.setProperty("display", shouldShowOverview ? "block" : "none", "important");
    }
    if (divider) {
      divider.style.setProperty("display", shouldShowOverview ? "block" : "none", "important");
    }
  }

  // 4. Category Section (.media-container) containment check
  for (const section of document.querySelectorAll(".media-container")) {
    const hasVisibleContent = section.querySelector(".dlc-container:not(.is-hidden), .trophy:not(.is-hidden), .dlc-trophy:not(.is-hidden)");

    section.style.setProperty("display", !query || hasVisibleContent ? "block" : "none", "important");
  }

  updateFilterCount();
}

function resetTrophySearch() {
  const input = document.querySelector("#trophySearch");
  if (!input) return;

  input.value = "";
  filterTrophies();
  input.focus();
}

function updateSearchLabelAndPlaceholder(input) {
  input.placeholder = "Search trophies...";
}

function initializeTrophySearch() {
  const input = document.querySelector("#trophySearch");

  if (input) {
    updateSearchLabelAndPlaceholder(input);
    filterTrophies();
  } else {
    updateFilterCount();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeTrophySearch);
} else {
  initializeTrophySearch();
}

document.addEventListener("input", function (event) {
  if (event.target && event.target.id === "trophySearch") {
    filterTrophies();
  }
});

document.addEventListener("click", function (event) {
  const resetBtn = event.target.closest("#resetTrophySearch");
  if (resetBtn) {
    resetTrophySearch();
  }
});

// 2. SEO Post Title Heading Fix (h3.post-title -> h1.post-title)
// What it does: Instantly transforms Blogger's default h3 post headlines into semantic h1 tags on page load while preserving existing CSS classes and styling.
document.addEventListener("DOMContentLoaded", function () {
  var postTitles = document.querySelectorAll("h3.post-title");
  postTitles.forEach(function (oldH3) {
    var h1 = document.createElement("h1");
    h1.className = oldH3.className;
    h1.innerHTML = oldH3.innerHTML;
    oldH3.parentNode.replaceChild(h1, oldH3);
  });
});

// 3. Mobile Desktop Viewport Override (1360px @ 0.28 Scale)
// What it does: Removes Blogger's hardcoded width=1100 mobile viewport tag and forces mobile browsers to render the full 1360px desktop layout zoomed out to 28% by default while keeping pinch-to-zoom enabled.
document.querySelectorAll('meta[name="viewport"]').forEach(function (tag) {
  tag.remove();
});
var meta = document.createElement("meta");
meta.name = "viewport";
meta.content = "width=1360, initial-scale=0.28, maximum-scale=5.0, user-scalable=yes";
document.head.appendChild(meta);

// 4. Canonical URL Hygiene (?m=1 Parameter Stripper)
// What it does: Silently strips Blogger's ?m=1 / &m=1 mobile redirect parameter from the browser address bar via history.replaceState without reloading the page.
if (window.location.search.indexOf("m=1") > -1) {
  let cleanUrl = window.location.href.replace("?m=1", "").replace("&m=1", "");
  window.history.replaceState(null, null, cleanUrl);
}

// 5. Auto-Generated Trophy & DLC Reference Index + Click-to-Filter
// What it does: Populates #auto-reference-list dynamically with italic Missable/Glitchy tags and sets #trophySearch when a trophy item is clicked.
document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("auto-reference-list");
  if (!container) return;

  function hasTrueFlag(el, attrName) {
    if (!el) return false;
    return (el.dataset[attrName] || "").toLowerCase().trim() === "true";
  }

  function createTrophyItem(h3) {
    const trophyTitle = h3.textContent.trim();
    const trophyCard = h3.closest(".trophy, .dlc-trophy");
    const isMissable = hasTrueFlag(trophyCard, "missable");
    const isGlitchy = hasTrueFlag(trophyCard, "glitchy");

    const li = document.createElement("li");
    li.dataset.trophyName = trophyTitle;
    li.setAttribute("tabindex", "0");
    li.setAttribute("role", "button");

    const title = document.createElement("strong");
    title.textContent = trophyTitle;
    li.appendChild(title);

    if (isMissable) {
      const emMissable = document.createElement("em");
      emMissable.className = "ref-tag ref-missable";
      emMissable.textContent = " (Missable)";
      li.appendChild(emMissable);
    }

    if (isGlitchy) {
      const emGlitchy = document.createElement("em");
      emGlitchy.className = "ref-tag ref-glitchy";
      emGlitchy.textContent = " (Glitchy)";
      li.appendChild(emGlitchy);
    }

    const nextEl = h3.nextElementSibling;
    if (nextEl && nextEl.classList.contains("official-desc")) {
      const desc = document.createElement("span");
      desc.className = "ref-desc";
      desc.textContent = ` — ${nextEl.textContent.trim()}`;
      li.appendChild(desc);
    }

    return li;
  }

  function appendGroup(headingText, headings) {
    if (!headings.length) return;

    const groupTitle = document.createElement("div");
    groupTitle.className = "ref-group-heading";
    const strong = document.createElement("strong");
    strong.textContent = headingText;
    groupTitle.appendChild(strong);
    container.appendChild(groupTitle);

    const ul = document.createElement("ul");
    ul.className = "ref-trophy-list";
    headings.forEach((h3) => ul.appendChild(createTrophyItem(h3)));
    container.appendChild(ul);
  }

  function getSubHeadingFromElement(el) {
    if (!el) return null;
    if (el.matches("h2.dlc-heading")) return el;
    if (el.matches(".media-container")) {
      return el.querySelector("h2.dlc-heading");
    }
    return null;
  }

  const groupedHeadings = new Set();
  const subSectionGroups = [];

  // Walk <section> blocks outside .dlc-container and split by each sub-heading (e.g., Survivor Trophies, Survivor Adepts)
  Array.from(document.querySelectorAll("section")).forEach((section) => {
    if (section.closest(".dlc-container")) return;

    let currentGroup = null;

    Array.from(section.children).forEach((child) => {
      if (child.matches(".dlc-container") || child.querySelector(".dlc-container")) return;

      const headingEl = getSubHeadingFromElement(child);
      if (headingEl) {
        const title = headingEl.textContent.trim();
        if (title) {
          currentGroup = { title, trophies: [] };
          subSectionGroups.push(currentGroup);
        }
        return;
      }

      const foundTrophies = child.matches("h3[id]") ? [child] : Array.from(child.querySelectorAll("h3[id]")).filter((h3) => !h3.closest(".dlc-container"));

      if (foundTrophies.length && currentGroup) {
        foundTrophies.forEach((h3) => {
          currentGroup.trophies.push(h3);
          groupedHeadings.add(h3);
        });
      }
    });
  });

  // 1. Base-game trophies outside sub-header sections and outside .dlc-container
  const ungroupedBaseTrophies = Array.from(document.querySelectorAll("h3[id]")).filter((h3) => !h3.closest(".dlc-container") && !groupedHeadings.has(h3));
  appendGroup("Platinum / Base Game", ungroupedBaseTrophies);

  // 2. Sub-sections (e.g., Survivor Trophies, Survivor Adepts, Killer Trophies, Killer Adepts, Misc. Trophies)
  subSectionGroups.forEach(({ title, trophies }) => {
    appendGroup(title, trophies);
  });

  // 3. DLC containers
  const dlcSections = document.querySelectorAll(".dlc-container");
  dlcSections.forEach((section) => {
    const dlcHeadingEl = section.querySelector(".dlc-heading");
    const dlcName = dlcHeadingEl ? dlcHeadingEl.textContent.trim() : section.dataset.group || "DLC";

    const dlcTrophies = Array.from(section.querySelectorAll("h3[id]"));
    appendGroup(dlcName, dlcTrophies);
  });

  // 4. Click-to-Filter & Keyboard-to-Filter from the reference index
  const searchInput = document.getElementById("trophySearch");
  if (!searchInput) return;

  function selectTrophyItem(trophyItem) {
    if (!trophyItem || !container.contains(trophyItem)) return;

    const trophyName = trophyItem.dataset.trophyName;
    if (!trophyName) return;

    searchInput.value = trophyName;
    searchInput.dispatchEvent(new Event("input", { bubbles: true }));

    const targetHeading = Array.from(document.querySelectorAll("h3[id]")).find((h3) => h3.textContent.trim() === trophyName);

    if (targetHeading) {
      targetHeading.scrollIntoView({ behavior: "smooth", block: "center" });
      targetHeading.setAttribute("tabindex", "-1");
      targetHeading.focus({ preventScroll: true });
    } else {
      searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  container.addEventListener("click", (event) => {
    const trophyItem = event.target.closest("li[data-trophy-name]");
    selectTrophyItem(trophyItem);
  });

  container.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;

    const trophyItem = event.target.closest("li[data-trophy-name]");
    if (!trophyItem || !container.contains(trophyItem)) return;

    if (event.key === " ") {
      event.preventDefault();
    }

    selectTrophyItem(trophyItem);
  });
});

// 6. Mobile Device Class Detection (.is-mobile-view)
// What it does: Detects mobile devices via User-Agent or touch/screen width when desktop mode is active and adds .is-mobile-view to <html> for scoped mobile CSS overrides.
(function () {
  var isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 1 && window.screen.width <= 1024);

  if (isMobileDevice) {
    document.documentElement.classList.add("is-mobile-view");
  }
})();
//]]>
