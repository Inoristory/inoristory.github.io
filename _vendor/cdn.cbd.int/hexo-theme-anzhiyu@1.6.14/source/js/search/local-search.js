// Keep the search index off the critical path; load it when search is opened.
window.addEventListener("load", () => {
  const shell = document.getElementById("local-search");
  const mask = document.getElementById("search-mask");
  const dialog = shell?.querySelector(".search-dialog");
  const input = shell?.querySelector("input");
  const loading = document.getElementById("loading-database");
  const results = document.getElementById("local-search-results");
  const status = document.getElementById("loading-status");
  if (!mask || !dialog || !input || !loading || !results || !status) return;

  const wrap = loading.nextElementSibling;
  const message = loading.querySelector("span");
  const spinner = loading.querySelector("i");
  let indexPromise;
  let articles;
  let opened = false;
  let opener;
  let focusFrame;
  status.setAttribute("aria-live", "polite");
  loading.setAttribute("role", "status");
  input.setAttribute("aria-label", "搜索文章");

  function sameSiteUrl(raw) {
    if (!raw) return null;
    try {
      const url = new URL(raw, location.origin + "/");
      return url.origin === location.origin && /^https?:$/.test(url.protocol) ? url : null;
    } catch {
      return null;
    }
  }

  function article(title, html, href, tags) {
    const url = sameSiteUrl(href);
    if (!url) return null;
    const temp = document.createElement("template");
    temp.innerHTML = html || "";
    const cover = sameSiteUrl(temp.content.querySelector("img")?.getAttribute("src"));
    temp.content.querySelectorAll("script,style,template").forEach(e => e.remove());
    const content = temp.content.textContent.replace(/\s+/g, " ").trim();
    return { title, text: content, lowerTitle: title.toLowerCase(), lowerText: content.toLowerCase(), url, tags, cover };
  }

  async function load() {
    const path = GLOBAL_CONFIG.localSearch.path;
    const reply = await fetch(path);
    if (!reply.ok) throw new Error("Search index HTTP " + reply.status);
    if (/\.json(?:$|[?#])/.test(path)) {
      const rows = await reply.json();
      return rows.map(x => article(x.title || "", x.content, x.url, Array.isArray(x.tags) ? x.tags : [])).filter(Boolean);
    }
    const xml = new DOMParser().parseFromString(await reply.text(), "text/xml");
    if (xml.querySelector("parsererror")) throw new Error("Invalid search index");
    return [...xml.querySelectorAll("entry")].map(x => article(
      x.querySelector("title")?.textContent || "",
      x.querySelector("content")?.textContent,
      x.querySelector("url")?.textContent,
      [...x.querySelectorAll("tags tag")].map(tag => tag.textContent)
    )).filter(Boolean);
  }

  function addHighlights(target, value, terms) {
    const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const matcher = new RegExp(escaped.join("|"), "gi");
    let end = 0;
    for (const hit of value.matchAll(matcher)) {
      target.append(value.slice(end, hit.index));
      const mark = document.createElement("span");
      mark.className = "search-keyword";
      mark.textContent = hit[0];
      target.append(mark);
      end = hit.index + hit[0].length;
    }
    target.append(value.slice(end));
  }

  function render() {
    results.replaceChildren();
    const query = input.value.trim();
    if (!query || !articles) return;
    const terms = [...new Set(query.toLowerCase().split(/\s+/))].sort((a, b) => b.length - a.length);
    const list = document.createElement("div");
    list.className = "search-result-list";
    for (const item of articles) {
      if (!terms.every(t => item.lowerTitle.includes(t) || item.lowerText.includes(t))) continue;
      const row = document.createElement("div");
      row.className = "local-search__hit-item";
      const right = document.createElement("div");
      right.className = "search-right";
      if (item.cover) {
        const left = document.createElement("div");
        left.className = "search-left";
        const photo = document.createElement("img");
        photo.src = item.cover.pathname + item.cover.search;
        photo.alt = "";
        photo.loading = "lazy";
        photo.decoding = "async";
        left.append(photo);
        row.append(left);
      } else {
        right.style.width = "100%";
      }
      const title = document.createElement("a");
      title.className = "search-result-title";
      title.href = item.url.pathname + item.url.search + item.url.hash;
      addHighlights(title, item.title, terms);
      right.append(title);
      if (item.text) {
        const matches = terms.map(t => item.lowerText.indexOf(t)).filter(i => i >= 0);
        const start = matches.length ? Math.max(0, Math.min(...matches) - 30) : 0;
        const end = Math.min(item.text.length, start + 130);
        const summary = document.createElement("p");
        summary.className = "search-result";
        addHighlights(summary, (start ? "…" : "") + item.text.slice(start, end) + (end < item.text.length ? "…" : ""), terms);
        right.append(summary);
      }
      if (item.tags.length) {
        const tags = document.createElement("div");
        tags.className = "search-result-tags";
        for (const value of item.tags) {
          const name = String(value).trim();
          if (!name) continue;
          const tag = document.createElement("a");
          tag.className = "tag-list";
          tag.href = "/tags/" + encodeURIComponent(name) + "/";
          tag.textContent = "#" + name;
          tags.append(tag);
        }
        right.append(tags);
      }
      row.append(right);
      list.append(row);
    }
    if (!list.childElementCount) {
      const empty = document.createElement("div");
      empty.id = "local-search__hits-empty";
      empty.textContent = "找不到您查询的内容：" + query;
      list.append(empty);
    }
    results.append(list);
    window.pjax?.refresh(results);
  }

  function focusInput() {
    cancelAnimationFrame(focusFrame);
    focusFrame = requestAnimationFrame(() => { if (opened) input.focus(); });
  }

  function startRead() {
    if (indexPromise) return;
    loading.style.display = "";
    if (spinner) spinner.hidden = false;
    if (message) message.textContent = "正在加载文章索引…";
    loading.querySelector("button")?.remove();
    indexPromise = load().then(data => {
      articles = data;
      loading.style.display = "none";
      wrap.style.display = "block";
      render();
      focusInput();
    }).catch(() => {
      indexPromise = undefined;
      if (spinner) spinner.hidden = true;
      if (message) message.textContent = "文章索引未能加载。";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "重试";
      retry.addEventListener("click", startRead, { once: true });
      loading.append(" ", retry);
    });
  }

  function open(button) {
    if (opened) return;
    opened = true;
    opener = button;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    anzhiyu.animateIn(mask, "to_show 0.5s");
    anzhiyu.animateIn(dialog, "titleScale 0.5s");
    if (articles) focusInput();
    else startRead();
  }

  function close(restoreFocus = true) {
    if (!opened) return;
    opened = false;
    document.body.style.width = "";
    document.body.style.overflow = "";
    anzhiyu.animateOut(dialog, "search_close .5s");
    anzhiyu.animateOut(mask, "to_hide 0.5s");
    if (restoreFocus && opener?.isConnected) opener.focus();
  }

  document.addEventListener("click", event => {
    const button = event.target.closest?.("#search-button > .search, #menu-search");
    if (!button) return;
    event.preventDefault();
    open(button);
  });
  dialog.querySelector(".search-close-button")?.addEventListener("click", () => close());
  mask.addEventListener("click", () => close());
  document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
  document.addEventListener("pjax:complete", () => close(false));
  input.addEventListener("input", render);
});
