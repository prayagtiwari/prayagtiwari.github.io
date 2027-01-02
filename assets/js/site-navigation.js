(function () {
  "use strict";
  var header = document.querySelector(".masthead");
  var toggle = document.querySelector(".site-nav-toggle");
  var menu = document.getElementById("site-menu");
  if (header && toggle && menu) {
    header.classList.add("is-enhanced");
    toggle.hidden = false;
    function closeMenu(returnFocus) {
      header.classList.remove("menu-open");
      toggle.setAttribute("aria-expanded", "false");
      if (returnFocus) toggle.focus();
    }
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      header.classList.toggle("menu-open", open);
    });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu(false);
    });
    document.addEventListener("click", function (event) {
      if (!header.contains(event.target)) closeMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("menu-open")) closeMenu(true);
    });
    header.addEventListener("focusout", function () {
      window.setTimeout(function () {
        if (!header.contains(document.activeElement)) closeMenu(false);
      }, 0);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1200) closeMenu(false);
    });
  }
  var profileButton = document.querySelector(".author__urls-wrapper button");
  var profileLinks = document.getElementById("profile-links");
  if (profileButton && profileLinks) {
    function closeProfile(returnFocus) {
      profileButton.classList.remove("open");
      profileButton.setAttribute("aria-expanded", "false");
      profileLinks.style.display = "none";
      if (returnFocus) profileButton.focus();
    }
    profileButton.addEventListener("click", function (event) {
      event.stopImmediatePropagation();
      var open = profileButton.getAttribute("aria-expanded") !== "true";
      profileButton.classList.toggle("open", open);
      profileButton.setAttribute("aria-expanded", String(open));
      profileLinks.style.display = open ? "block" : "none";
    }, true);
    document.addEventListener("click", function (event) {
      if (!profileButton.parentElement.contains(event.target)) closeProfile(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && profileButton.classList.contains("open")) {
        closeProfile(true);
      }
    });
    profileButton.parentElement.addEventListener("focusout", function () {
      window.setTimeout(function () {
        if (!profileButton.parentElement.contains(document.activeElement)) closeProfile(false);
      }, 0);
    });
    profileLinks.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeProfile(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024) closeProfile(false);
    });
  }
}());

/* Enhance the existing lists without changing their source or publication data. */
(function () {
  "use strict";
  var content = document.querySelector(".page-publications .archive__content > div");
  if (!content) return;
  var highlights = content.querySelector("details#research-highlights");
  if (highlights) {
    function openLinkedHighlights() {
      // Older links point to the original 2025–2026 summary inside the panel.
      if (window.location.hash === "#" + highlights.id || window.location.hash === "#research-highlights-2025-2026") {
        highlights.open = true;
      }
    }
    window.addEventListener("hashchange", openLinkedHighlights);
    openLinkedHighlights();
  }

  var definitions = [
    { title: "Conference Proceedings", label: "Conferences", emptyLabel: "conference papers", id: "conference-proceedings" },
    { title: "Journal Articles", label: "Journals", emptyLabel: "journal articles", id: "journal-articles" },
    { title: "Workshop Papers", label: "Workshops", emptyLabel: "workshop papers", id: "workshop-papers" },
    { title: "Preprints", label: "Preprints", emptyLabel: "preprints", id: "preprints" }
  ];
  var headings = Array.from(content.querySelectorAll("h2"));
  var groups = definitions.map(function (definition) {
    var heading = headings.find(function (item) { return item.textContent.trim() === definition.title; });
    var list = heading && heading.nextElementSibling;
    if (!list || list.tagName !== "UL") return null;
    return { definition: definition, heading: heading, list: list, items: Array.from(list.children) };
  }).filter(function (group) { return group !== null; });
  if (groups.length === 0) return;

  function normalize(text) {
    return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }
  // Keep the original tags searchable. Group both paper tags and incoming links.
  var topicGroups = new Map([
    ["nlp", "llms"],
    ["graph-neural-networks", "graph-learning"],
    ["multimodal-reasoning", "multimodal-ai"]
  ]);
  function filterTopic(id) {
    return topicGroups.get(id) || id;
  }

  // The source stays a single list per section for the weekly Scholar refresh.
  // Read only the venue year, since paper titles can refer to other years.
  function groupByYear(group) {
    var buckets = new Map();
    group.items.forEach(function (item) {
      var venue = item.querySelector(".paper-venue");
      var year = (venue ? venue.textContent : item.textContent).match(/\b(?:19|20)\d{2}\b/);
      var key = year ? year[0] : "Undated";
      if (!buckets.has(key)) buckets.set(key, []);
      var tags = (item.dataset.topics || "").split(/\s+/);
      var words = tags.join(" ");
      if (tags.includes("explainability")) words += " interpretability";
      if (tags.includes("graph-neural-networks")) words += " GNN GNNs";
      if (tags.includes("unsupervised-learning")) words += " clustering";
      buckets.get(key).push({
        element: item,
        topics: tags.map(filterTopic),
        text: normalize(item.textContent + " " + (item.dataset.search || "")),
        topicWords: normalize(words).split(" ")
      });
    });
    var fragment = document.createDocumentFragment();
    group.years = Array.from(buckets.keys()).sort(function (a, b) {
      return (Number(b) || 0) - (Number(a) || 0);
    }).map(function (key) {
      var heading = document.createElement("h3");
      heading.className = "publication-year";
      heading.id = group.heading.id + "-" + key.toLowerCase();
      heading.textContent = key;
      var count = document.createElement("span");
      heading.appendChild(count);
      var list = document.createElement("ul");
      list.setAttribute("aria-labelledby", heading.id);
      var papers = buckets.get(key);
      papers.forEach(function (paper) { list.appendChild(paper.element); });
      fragment.appendChild(heading);
      fragment.appendChild(list);
      return { heading: heading, list: list, count: count, papers: papers };
    });
    group.list.replaceWith(fragment);
  }

  var topics = [
    ["", "All topics"], ["machine-learning", "Machine Learning"],
    ["deep-learning", "Deep Learning"], ["llms", "LLMs & NLP"],
    ["agentic-systems", "Agentic Systems"], ["multimodal-ai", "Multimodal AI"],
    ["computer-vision", "Computer Vision"], ["federated-learning", "Federated Learning"],
    ["robustness", "Robustness"], ["trustworthy-ai", "Trustworthy AI"],
    ["graph-learning", "Graph Learning"], ["time-series", "Time Series"],
    ["quantum", "Quantum"], ["healthcare", "Healthcare & Bioinformatics"], ["systems", "Systems & IoT"]
  ];
  // Specific research-card destinations are independent of text search.
  // Keep the main topic buttons compact and offer all topics in the mobile menu.
  var moreTopics = [
    ["audio-visual-generation", "Audio-visual Generation"],
    ["causal-modeling", "Causal Modeling"],
    ["explainability", "Explainability"],
    ["finance", "Finance"],
    ["industrial-autonomous-systems", "Industry & Autonomy"],
    ["large-language-models", "Large Language Models"],
    ["model-evaluation", "Model Evaluation"],
    ["quantum-machine-learning", "Quantum Machine Learning"],
    ["reinforcement-learning", "Reinforcement Learning"],
    ["safety", "Safety"],
    ["unsupervised-learning", "Unsupervised Learning"]
  ];
  var tools = document.createElement("section");
  tools.className = "publication-tools";
  tools.id = "publication-filters";
  tools.setAttribute("aria-label", "Find publications");
  var jumps = document.createElement("nav");
  jumps.className = "publication-jumps";
  jumps.setAttribute("aria-label", "Publication sections");
  tools.appendChild(jumps);
  groups.forEach(function (group) {
    if (!group.heading.id) group.heading.id = group.definition.id;
    group.heading.setAttribute("tabindex", "-1");
    var link = document.createElement("a");
    link.href = "#" + group.heading.id;
    var label = document.createElement("span");
    label.textContent = group.definition.label;
    group.count = document.createElement("span");
    group.count.className = "publication-count";
    link.appendChild(label);
    link.appendChild(group.count);
    jumps.appendChild(link);
    group.empty = document.createElement("p");
    group.empty.className = "publication-empty";
    group.empty.textContent = "No " + group.definition.emptyLabel + " match these filters.";
    group.empty.hidden = true;
    group.list.after(group.empty);
    groupByYear(group);
  });
  var form = document.createElement("form");
  form.setAttribute("role", "search");
  var label = document.createElement("label");
  label.htmlFor = "publication-query";
  label.textContent = "Search publications";
  var row = document.createElement("div");
  row.className = "publication-search-row";
  var query = document.createElement("input");
  query.type = "search";
  query.id = "publication-query";
  query.placeholder = "e.g. ICML 2026";
  query.setAttribute("aria-describedby", "publication-search-help");
  var reset = document.createElement("button");
  reset.type = "button";
  reset.textContent = "Clear";
  reset.setAttribute("aria-label", "Clear search");
  row.appendChild(query);
  row.appendChild(reset);
  form.appendChild(label);
  form.appendChild(row);
  tools.appendChild(form);
  var help = document.createElement("p");
  help.id = "publication-search-help";
  help.className = "publication-help";
  help.textContent = "Search by title, author, venue, year or topic.";
  tools.appendChild(help);
  var topicLabel = document.createElement("label");
  topicLabel.htmlFor = "publication-topic";
  topicLabel.id = "publication-topic-label";
  topicLabel.textContent = "Filter by topic";
  tools.appendChild(topicLabel);
  var topicSelect = document.createElement("select");
  topicSelect.id = "publication-topic";
  var topicButtons = document.createElement("div");
  topicButtons.className = "publication-topics";
  topicButtons.setAttribute("role", "group");
  topicButtons.setAttribute("aria-labelledby", topicLabel.id);
  topics.forEach(function (topic) {
    topicSelect.add(new Option(topic[1], topic[0]));
    var button = document.createElement("button");
    button.type = "button";
    button.value = topic[0];
    button.textContent = topic[1];
    button.addEventListener("click", function () {
      topicSelect.value = button.value;
      updateSearch();
    });
    topicButtons.appendChild(button);
  });
  var extra = document.createElement("select");
  extra.setAttribute("aria-label", "More topics");
  extra.add(new Option("More topics", ""));
  moreTopics.forEach(function (topic) {
    topicSelect.add(new Option(topic[1], topic[0]));
    extra.add(new Option(topic[1], topic[0]));
  });
  extra.addEventListener("change", function () {
    topicSelect.value = extra.value;
    updateSearch();
  });
  topicButtons.appendChild(extra);
  tools.appendChild(topicButtons);
  tools.appendChild(topicSelect);
  var status = document.createElement("p");
  status.className = "publication-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  tools.appendChild(status);
  content.insertBefore(tools, groups[0].heading);
  var total = groups.reduce(function (sum, group) { return sum + group.items.length; }, 0);
  function filter() {
    // The full topic name also matches papers without "and" in their metadata.
    var words = normalize(query.value)
      .replace(/\bexplainability and interpretability\b/g, "explainability interpretability")
      .split(" ").filter(Boolean);
    var topic = topicSelect.value;
    extra.value = moreTopics.some(function (pair) { return pair[0] === topic; }) ? topic : "";
    extra.classList.toggle("is-active", !!extra.value);
    topicButtons.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", String(topic === button.value));
    });
    var visible = 0;
    groups.forEach(function (group) {
      var count = 0;
      group.years.forEach(function (year) {
        var matches = 0;
        year.papers.forEach(function (paper) {
          var inTopic = !topic || paper.topics.includes(topic);
          var show = inTopic &&
            words.every(function (word) { return paper.text.includes(word) || paper.topicWords.includes(word); });
          paper.element.hidden = !show;
          if (show) matches += 1;
        });
        year.heading.hidden = year.list.hidden = matches === 0;
        year.count.textContent = matches === 1 ? "1 paper" : matches + " papers";
        count += matches;
      });
      group.count.textContent = String(count);
      group.empty.hidden = count !== 0;
      visible += count;
    });
    status.textContent = "Showing " + visible + " of " + total + " publications." +
      (topic === "llms" ? " Includes NLP papers." : "") +
      (topic === "unsupervised-learning" ? " Includes clustering methods and related feature selection." : "");
    reset.disabled = !query.value && !topic;
  }
  function readSearch() {
    var params = new URLSearchParams(window.location.search);
    query.value = params.get("q") || "";
    topicSelect.value = filterTopic(params.get("topic") || "");
    if (topicSelect.selectedIndex < 0) topicSelect.value = "";
    filter();
  }
  function updateSearch() {
    var url = new URL(window.location.href);
    var value = query.value.trim();
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    if (topicSelect.value) url.searchParams.set("topic", topicSelect.value);
    else url.searchParams.delete("topic");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
    filter();
  }
  query.addEventListener("input", updateSearch);
  topicSelect.addEventListener("change", updateSearch);
  function clear() {
    query.value = "";
    topicSelect.value = "";
    updateSearch();
    query.focus();
  }
  reset.addEventListener("click", clear);
  query.addEventListener("keydown", function (event) {
    if (event.key === "Escape") clear();
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    updateSearch();
  });
  window.addEventListener("pageshow", readSearch);
  window.addEventListener("popstate", readSearch);
  readSearch();
}());
