"use strict";
(() => {
  // src/browser/selectors.ts
  var SEL = {
    feedContainer: ["#feed", "[data-xhs-feed]"],
    card: ["section.note-item", "[data-xhs-card]"],
    cardTitle: [".footer .title span", ".footer .title", "[data-xhs-title]"],
    cardAuthor: [".footer .author .name", "[data-xhs-author]"],
    cardAuthorLink: [".footer .author a", "[data-xhs-author-link]"],
    cardExcerpt: [".footer .desc", "[data-xhs-excerpt]"],
    cardLink: ["a.cover", 'a[href*="/explore/"]', "[data-xhs-note-link]"],
    cardTags: [".footer .bottom .tag", "[data-xhs-tag]"],
    cardCover: ["a.cover img", ".cover img", 'img[src*="xhscdn"]', "[data-xhs-cover]"],
    // 详情页互动栏（按 example.html 真实结构）
    detailInteract: [".interact-container .buttons.engage-bar-style"],
    likeButton: [
      ".left .like-wrapper",
      ".interact-container .buttons .left .like-wrapper",
      "#note-page-like-wrapper",
      "[data-xhs-like]",
      // 兜底：信息流卡片内联点赞（桩页面/旧版 XHS）
      ".like-wrapper"
    ],
    favoriteButton: [
      ".left .collect-wrapper",
      ".interact-container .buttons .left .collect-wrapper",
      "#note-page-collect-board-guide",
      "[data-xhs-favorite]",
      // 兜底：信息流卡片内联收藏（桩页面/旧版 XHS）
      ".collect-wrapper"
    ],
    /** 详情页直接关注（无需进作者主页） */
    followButton: [
      ".note-detail-follow-btn button.follow-button",
      "button.reds-button-new.follow-button",
      "button.follow-button:not(.followed)",
      ".info .user-btns button.follow-button",
      "[data-xhs-follow]"
    ],
    unfollowIndicators: ["text=\u5DF2\u5173\u6CE8", '[data-xhs-following="true"]'],
    favoriteDialog: [".d-popover", ".collect-menu", ".favorite-folder-dialog", "[data-xhs-favorite-dialog]"],
    /** 相对弹窗内部的选择器 */
    favoriteFolderItem: [".item", ".folder-item", "[data-xhs-favorite-folder]", "li", 'div[role="menuitem"]'],
    // 详情页评论区（按 example.html 真实结构）
    commentTrigger: [".comment-container .inner", "text=\u8BF4\u70B9\u4EC0\u4E48"],
    commentInput: [
      "#content-textarea",
      '.engage-bar .input-box [contenteditable="true"]',
      '.engage-bar .content-edit [contenteditable="true"]',
      '.interact-container [contenteditable="true"]',
      ".interact-container .content-input",
      "[data-xhs-comment-input]"
    ],
    commentSendButton: [
      ".engage-bar .right-btn-area button.btn.submit",
      ".interact-container .right-btn-area button.btn.submit",
      "[data-xhs-comment-send]"
    ],
    // 详情页弹窗（信息流内打开，URL 可能不变）
    detailContainer: [".interact-container .buttons.engage-bar-style", ".note-detail-follow-btn"],
    detailCloseButton: [".close-circle .close", ".close-box", "[data-xhs-note-close]", ".close-circle"],
    commentList: [".comments-el .comments-container"],
    loginModal: [".login-container", "[data-xhs-login]"],
    captchaHint: ["text=\u8BF7\u5B8C\u6210\u5B89\u5168\u9A8C\u8BC1", "text=\u6ED1\u52A8\u9A8C\u8BC1", "[data-xhs-captcha]", 'iframe[src*="captcha"]'],
    restrictedHint: ["text=\u8BBF\u95EE\u9891\u7E41", "text=\u8BBF\u95EE\u53D7\u9650", "text=\u68C0\u6D4B\u5230\u5F02\u5E38"]
  };

  // extension/src/shared/utils-browser.ts
  function truncate(text, max = 80) {
    const oneLine = text.replace(/\s+/g, " ").trim();
    return oneLine.length > max ? `${oneLine.slice(0, max)}\u2026` : oneLine;
  }

  // extension/src/content/dom.ts
  function firstVisible(root, selectors) {
    for (const selector of selectors) {
      if (selector.startsWith("text=")) {
        const needle = selector.slice(5);
        const all = Array.from(root.querySelectorAll("*"));
        const hit = all.find((el) => el.children.length === 0 && (el.textContent ?? "").includes(needle) && isVisible(el));
        if (hit) return hit;
        continue;
      }
      try {
        const el = root.querySelector(selector);
        if (el && isVisible(el)) return el;
      } catch {
      }
    }
    return null;
  }
  function anyPresent(selectors) {
    return selectors.some((selector) => {
      if (selector.startsWith("text=") || selector.startsWith("a[href*=")) return false;
      try {
        return Boolean(document.querySelector(selector));
      } catch {
        return false;
      }
    });
  }
  function isVisible(el) {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
  }
  function textOf(el) {
    return el ? truncate((el.textContent ?? "").replace(/\s+/g, " ").trim(), 400) : "";
  }
  function detectState() {
    if (firstVisible(document, [...SEL.captchaHint, ...SEL.restrictedHint])) return "captcha";
    if (firstVisible(document, SEL.loginModal)) return "login";
    if (location.pathname.includes("/login")) return "login";
    const hasDetailBar = firstVisible(document, [".interact-container .buttons.engage-bar-style"]);
    const hasDetailClose = firstVisible(document, [".close-circle", ".close-box"]);
    if (hasDetailBar || hasDetailClose && anyPresent([".note-detail-follow-btn"])) return "detail";
    if (anyPresent(SEL.card)) return "feed";
    if (/^\/(explore|discovery\/item)\/[0-9a-zA-Z]+/.test(location.pathname)) return "detail";
    if (location.pathname.includes("/user/profile/")) return "author_page";
    return "unknown";
  }
  async function waitForDetailModal(timeoutMs) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (firstVisible(document, [".interact-container .buttons.engage-bar-style"])) return true;
      await new Promise((r) => setTimeout(r, 150));
    }
    return false;
  }
  function parseFeedCard(card, index) {
    const title = textOf(card.querySelector(SEL.cardTitle.join(", ")));
    const excerpt = textOf(card.querySelector(SEL.cardExcerpt.join(", ")));
    if (!title && !excerpt) return null;
    const authorName = textOf(card.querySelector(SEL.cardAuthor.join(", ")));
    const noteHref = card.querySelector(SEL.cardLink.join(", "))?.getAttribute("href") ?? null;
    const authorHref = card.querySelector(SEL.cardAuthorLink.join(", "))?.getAttribute("href") ?? null;
    const coverEl = firstVisible(card, SEL.cardCover);
    const coverUrl = (coverEl?.getAttribute("src") ?? coverEl?.getAttribute("data-src")) || null;
    const hashtags = [];
    for (const selector of SEL.cardTags) {
      const tags = Array.from(card.querySelectorAll(selector)).slice(0, 10);
      if (tags.length) {
        hashtags.push(...tags.map((t) => textOf(t).replace(/^#/, "")).filter(Boolean));
        break;
      }
    }
    return {
      index,
      noteHref,
      noteId: extractNoteId(noteHref ?? "") ?? card.getAttribute("data-note-id"),
      title: truncate(title, 120),
      excerpt: truncate(excerpt, 400),
      authorName: truncate(authorName, 40),
      authorHref,
      hashtags: hashtags.slice(0, 8),
      coverUrl
    };
  }
  function collectCards() {
    const pageState = detectState();
    const container = firstVisible(document, SEL.feedContainer) ?? document;
    const nodes = Array.from(container.querySelectorAll(SEL.card.join(", ")));
    const cards = [];
    let failedParses = 0;
    nodes.forEach((node, i) => {
      const card = parseFeedCard(node, i);
      if (card) cards.push(card);
      else failedParses += 1;
    });
    return { cards, failedParses, totalCards: nodes.length, pageState };
  }
  function scrollOnce(pauseMs) {
    window.scrollBy({ top: Math.min(window.innerHeight * 0.9, 900), behavior: "smooth" });
    return new Promise((resolve) => setTimeout(resolve, Math.max(300, pauseMs)));
  }
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function locateCard(title, authorName) {
    const cards = Array.from(document.querySelectorAll(SEL.card.join(", ")));
    return cards.find((card) => {
      const t = textOf(card.querySelector(SEL.cardTitle.join(", ")));
      const a = textOf(card.querySelector(SEL.cardAuthor.join(", ")));
      return t.includes(title.slice(0, 20)) && (!authorName || a.includes(authorName.slice(0, 10)));
    }) ?? null;
  }
  var feedLocation = null;
  async function openNote(title, href) {
    if (firstVisible(document, [".interact-container .buttons.engage-bar-style"])) {
      return { ok: true, opened: false };
    }
    if (location.pathname.startsWith("/explore") || location.pathname === "/") {
      feedLocation = { href: location.href, title };
    }
    const cards = Array.from(document.querySelectorAll(SEL.card.join(", ")));
    let card = null;
    if (href) {
      const noteId = extractNoteId(href);
      if (noteId) {
        card = cards.find((c) => c.getAttribute("data-note-id") === noteId) ?? null;
        if (!card) {
          card = cards.find((c) => c.querySelector(SEL.cardLink.join(", "))?.getAttribute("href")?.includes(noteId) ?? false) ?? null;
        }
      }
    }
    card = card ?? locateCard(title, "") ?? null;
    if (!card) {
      return { ok: false, reason: `\u4FE1\u606F\u6D41\u4E2D\u672A\u627E\u5230\u5361\u7247\uFF1A${title.slice(0, 20)}` };
    }
    const link = firstVisible(card, SEL.cardLink) ?? card.querySelector("a.cover");
    const target = link ?? card.querySelector('a[href*="/explore/"]');
    if (target) {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, button: 0 }));
    } else {
      card.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, button: 0 }));
    }
    const appeared = await waitForDetailModal(6e3);
    if (!appeared) {
      if (detectState() === "detail") return { ok: true };
      return { ok: false, reason: "\u70B9\u51FB\u5361\u7247\u540E\u672A\u51FA\u73B0\u8BE6\u60C5\u5F39\u7A97\uFF08\u53EF\u80FD\u88AB\u767B\u5F55\u6216\u9A8C\u8BC1\u62E6\u622A\uFF09" };
    }
    return { ok: true };
  }
  function extractNoteId(href) {
    const m = href.match(/\/explore\/([0-9a-zA-Z]+)/);
    return m?.[1] ?? null;
  }
  async function closeNote() {
    const current = detectState();
    if (current === "feed") return true;
    if (current !== "detail" && current !== "author_page") {
      location.replace(feedLocation?.href ?? "https://www.xiaohongshu.com/explore");
      return false;
    }
    const closeBtn = firstVisible(document, SEL.detailCloseButton);
    if (current === "detail" && closeBtn) {
      closeBtn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, button: 0 }));
    } else {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    }
    const start = Date.now();
    while (Date.now() - start < 3e3) {
      if (detectState() === "feed") return true;
      await new Promise((r) => setTimeout(r, 150));
    }
    location.replace(feedLocation?.href ?? "https://www.xiaohongshu.com/explore");
    return false;
  }
  function isActive(el, action) {
    const ariaPressed = el.getAttribute("aria-pressed");
    if (ariaPressed === "true") return true;
    if (el.getAttribute("data-active") === "true") return true;
    if (el.getAttribute("aria-checked") === "true") return true;
    if (el.getAttribute("data-state") === "active" || el.getAttribute("data-state") === "liked") return true;
    if (action === "like") {
      const use = el.querySelector?.("use");
      const ref = (use?.getAttribute("href") ?? use?.getAttribute("xlink:href") ?? "").toLowerCase();
      if (ref.includes("liked") || ref.includes("like_fill") || ref.includes("like-filled")) return true;
      if (ref.includes("like")) return false;
    }
    if (action === "favorite") {
      const use = el.querySelector?.("use");
      const ref = (use?.getAttribute("href") ?? use?.getAttribute("xlink:href") ?? "").toLowerCase();
      if (ref.includes("collected") || ref.includes("collect_fill") || ref.includes("collect-filled")) return true;
      if (ref.includes("collect")) return false;
    }
    const cls = el.className?.toString() ?? "";
    if (/(active|liked|collected|is-active|is-liked|selected|checked)/i.test(cls)) return true;
    const text = el.textContent ?? "";
    if (/已(点赞|收藏|关注)/.test(text)) return true;
    const parent = el.parentElement;
    if (parent) {
      const pcls = parent.className?.toString() ?? "";
      if (/(active|liked|collected|is-active|is-liked|selected|checked)/i.test(pcls)) return true;
      if (parent.getAttribute("aria-pressed") === "true" || parent.getAttribute("data-active") === "true") return true;
    }
    return false;
  }
  function describeEl(el) {
    if (!el) return "null";
    const cls = el.className?.toString().slice(0, 60) ?? "";
    return `${el.tagName.toLowerCase()}[class="${cls}" aria-pressed=${el.getAttribute("aria-pressed")} data-active=${el.getAttribute("data-active")}]`;
  }
  async function waitForState(el, timeoutMs) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (isActive(el)) return true;
      await new Promise((r) => setTimeout(r, 200));
    }
    return false;
  }
  async function executeAction(action, title, authorName) {
    const detailBar = firstVisible(document, [".interact-container .buttons.engage-bar-style"]);
    const root = detailBar ?? locateCard(title, authorName) ?? document;
    const isDetail = Boolean(detailBar);
    const selectors = action === "like" ? SEL.likeButton : SEL.favoriteButton;
    let button = null;
    let matchedSelector = "";
    for (const selector of selectors) {
      const candidate = root.querySelector(selector);
      if (candidate && isVisible(candidate)) {
        button = candidate;
        matchedSelector = selector;
        break;
      }
    }
    if (!button) return {
      outcome: "failed",
      stateBefore: null,
      stateAfter: null,
      failureReason: "\u672A\u627E\u5230\u76EE\u6807\u63A7\u4EF6\uFF0C\u9875\u9762\u7ED3\u6784\u53EF\u80FD\u5DF2\u53D8\u5316",
      diag: `\u6A21\u5F0F=${isDetail ? "\u8BE6\u60C5\u9875" : "\u4FE1\u606F\u6D41\u5361"} \u5C1D\u8BD5\u9009\u62E9\u5668=${selectors.join(" | ")}`
    };
    const before = isActive(button, action) ? "active" : "inactive";
    if (before === "active") return { outcome: "already", stateBefore: "active", stateAfter: "active", diag: `\u9009\u62E9\u5668=${matchedSelector} \u5143\u7D20=${describeEl(button)}` };
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    let confirmed = false;
    const start = Date.now();
    while (Date.now() - start < 5e3) {
      const fresh = root.querySelector(matchedSelector) ?? button;
      if (isActive(fresh, action)) {
        confirmed = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    const afterEl = root.querySelector(matchedSelector) ?? button;
    const diag = `\u9009\u62E9\u5668=${matchedSelector} \u70B9\u51FB\u524D=${describeEl(button)} \u70B9\u51FB\u540E=${describeEl(afterEl)} \u5361\u7247\u6807\u9898=${title.slice(0, 30)}`;
    if (confirmed) return { outcome: "confirmed", stateBefore: "inactive", stateAfter: "active", diag };
    return { outcome: "unknown", stateBefore: "inactive", stateAfter: "unchanged", failureReason: "\u70B9\u51FB\u540E\u672A\u89C2\u5BDF\u5230\u72B6\u6001\u53D8\u5316", diag };
  }
  async function executeFollow(expectedName) {
    const hasDetail = !!document.querySelector(".interact-container .buttons.engage-bar-style, .engage-bar .buttons.engage-bar-style");
    const isAuthorPage = location.pathname.includes("/user/profile/") || !hasDetail && !!firstVisible(document, [".user-info .user-name", "[data-xhs-profile-name]"]);
    if (isAuthorPage) {
      const nameEl = firstVisible(document, [".user-info .user-name", "[data-xhs-profile-name]"]);
      const name = textOf(nameEl);
      if (name && !name.includes(expectedName.slice(0, 12))) {
        return { outcome: "failed", stateBefore: null, stateAfter: null, failureReason: `\u6635\u79F0\u4E0D\u4E00\u81F4\uFF1A${name}` };
      }
      const btn = firstVisible(document, SEL.followButton);
      if (!btn) {
        return { outcome: "failed", stateBefore: null, stateAfter: null, failureReason: "\u672A\u627E\u5230\u5173\u6CE8\u6309\u94AE" };
      }
      if (isActive(btn) || /已关注/.test(btn.textContent ?? "")) {
        return { outcome: "already", stateBefore: "active", stateAfter: "active" };
      }
      btn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      const confirmed = await waitForState(btn, 5e3) || /已关注/.test(btn.textContent ?? "");
      if (confirmed) return { outcome: "confirmed", stateBefore: "inactive", stateAfter: "active" };
      return { outcome: "unknown", stateBefore: "inactive", stateAfter: "unchanged", failureReason: "\u5173\u6CE8\u72B6\u6001\u672A\u786E\u8BA4" };
    }
    const detailFollow = document.querySelector("button.reds-button-new.follow-button") ?? document.querySelector("button.follow-button");
    if (detailFollow) {
      const followed = () => /已关注/.test(detailFollow.textContent ?? "") || detailFollow.classList.contains("followed") || detailFollow.classList.contains("is-following") || /已关注/.test(detailFollow.querySelector(".reds-button-new-text")?.textContent ?? "");
      if (followed()) {
        return { outcome: "already", stateBefore: "active", stateAfter: "active", diag: `\u8BE6\u60C5\u9875\u5DF2\u5173\u6CE8 \xB7 ${detailFollow.className}` };
      }
      detailFollow.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      const confirmed = await waitForState(detailFollow, 5e3) || followed();
      if (confirmed) return { outcome: "confirmed", stateBefore: "inactive", stateAfter: "active", diag: `\u8BE6\u60C5\u9875\u76F4\u63A5\u5173\u6CE8\u6210\u529F \xB7 ${detailFollow.className}` };
      return { outcome: "unknown", stateBefore: "inactive", stateAfter: "unchanged", failureReason: "\u8BE6\u60C5\u9875\u5173\u6CE8\u72B6\u6001\u672A\u786E\u8BA4" };
    }
    return { outcome: "failed", stateBefore: null, stateAfter: null, failureReason: "\u672A\u627E\u5230\u5173\u6CE8\u6309\u94AE" };
  }
  function selectFavoriteFolder(folderName) {
    const dialog = firstVisible(document, SEL.favoriteDialog);
    if (!dialog) return false;
    let fallback = null;
    for (const selector of SEL.favoriteFolderItem) {
      const items = Array.from(dialog.querySelectorAll(selector));
      const exact = items.find((item) => textOf(item) === folderName);
      if (exact) {
        exact.click();
        return true;
      }
      fallback ??= items.find((item) => textOf(item).includes(folderName)) ?? null;
    }
    if (fallback) {
      fallback.click();
      return true;
    }
    return false;
  }
  async function publishComment(draft) {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const jitter = (min = 700, max = 1300) => sleep(min + Math.random() * (max - min));
    const realClick2 = (el) => {
      const opts = { bubbles: true, cancelable: true, view: window };
      el.dispatchEvent(new MouseEvent("mouseover", opts));
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.click();
    };
    const findTrigger = () => firstVisible(document, ["[data-xhs-comment-trigger]"]) ?? Array.from(document.querySelectorAll("span, div")).find(
      (el) => el.children.length === 0 && /^(说点什么|点击评论)/.test((el.textContent ?? "").trim()) && isVisible(el)
    ) ?? Array.from(document.querySelectorAll("span, div")).find(
      (el) => el.children.length === 0 && /^评论$/.test((el.textContent ?? "").trim()) && isVisible(el)
    ) ?? null;
    const trigger = findTrigger();
    if (!trigger) return { ok: false, reason: "\u672A\u627E\u5230\u300C\u8BF4\u70B9\u4EC0\u4E48...\u300D/\u300C\u8BC4\u8BBA\u300D\u8BC4\u8BBA\u5165\u53E3" };
    realClick2(trigger);
    await jitter();
    let inputEl = firstVisible(document, [
      "#content-textarea",
      '.content-input[contenteditable="true"]',
      '.input-box [contenteditable="true"]'
    ]);
    if (!inputEl) return { ok: false, reason: "\u672A\u627E\u5230\u8BC4\u8BBA\u8F93\u5165\u6846\uFF08\u9875\u9762\u7ED3\u6784\u53EF\u80FD\u53D8\u5316\uFF09" };
    realClick2(inputEl);
    await jitter(200, 500);
    const isEditable = (el) => !el.hasAttribute("readonly") && !el.hasAttribute("disabled") && (el.isContentEditable === true || el.tagName === "TEXTAREA" || el.tagName === "INPUT");
    if (!isEditable(inputEl)) return { ok: false, reason: "\u8BC4\u8BBA\u8F93\u5165\u6846\u4E0D\u53EF\u7F16\u8F91" };
    inputEl.focus();
    if (inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement) {
      const proto = inputEl instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      setter?.call(inputEl, draft);
    } else {
      inputEl.textContent = draft;
      const range = document.createRange();
      range.selectNodeContents(inputEl);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    inputEl.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: draft }));
    try {
      inputEl.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, inputType: "insertText", data: draft }));
    } catch {
    }
    await sleep(300);
    let sendBtn = null;
    const findSend = () => firstVisible(document, [
      "[data-xhs-comment-send]",
      ".right-btn-area button.btn.submit",
      "button.btn.submit"
    ]) ?? Array.from(document.querySelectorAll("button")).find(
      (b) => /^(发送|发布)$/.test((b.textContent ?? "").trim()) && isVisible(b)
    ) ?? null;
    for (let i = 0; i < 20; i++) {
      sendBtn = findSend();
      if (sendBtn && !sendBtn.hasAttribute("disabled") && !sendBtn.classList.contains("gray")) break;
      await sleep(100);
    }
    if (!sendBtn) return { ok: false, reason: "\u672A\u627E\u5230\u8BC4\u8BBA\u53D1\u5E03\u6309\u94AE" };
    if (sendBtn.hasAttribute("disabled") || sendBtn.classList.contains("gray")) {
      return { ok: false, reason: "\u53D1\u5E03\u6309\u94AE\u5904\u4E8E\u7981\u7528\u72B6\u6001\uFF08\u8BC4\u8BBA\u53EF\u80FD\u672A\u6B63\u786E\u8F93\u5165\uFF09" };
    }
    realClick2(sendBtn);
    const start = Date.now();
    while (Date.now() - start < 5e3) {
      const text = inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement ? inputEl.value : inputEl.textContent ?? "";
      if (text.trim() === "" || document.body.textContent?.includes(draft.slice(0, 12))) {
        return { ok: true };
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return { ok: false, reason: "\u53D1\u5E03\u540E\u672A\u89C2\u5BDF\u5230\u786E\u8BA4\uFF08\u8BC4\u8BBA\u53EF\u80FD\u5DF2\u53D1\u51FA\uFF0C\u8BF7\u4EBA\u5DE5\u68C0\u67E5\uFF09" };
  }
  async function executeBatch(actions, ctx = { title: "", authorName: "" }) {
    const results = [];
    const order = ["like", "favorite", "follow", "comment"];
    const sorted = [...actions].sort((a, b) => order.indexOf(a.action) - order.indexOf(b.action));
    const jitter = () => new Promise((r) => setTimeout(r, 2e3 + Math.random() * 2e3));
    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      if (i > 0) await jitter();
      let result;
      if (item.action === "comment") {
        const text = item.text?.trim();
        if (!ctx.enableComment || !text) {
          result = { ok: false, reason: "\u8BC4\u8BBA\u672A\u5F00\u542F\u6216\u8349\u7A3F\u4E3A\u7A7A" };
        } else {
          result = await publishComment(text);
        }
      } else if (item.action === "follow") {
        result = await executeFollow(ctx.authorName);
      } else {
        result = await executeAction(item.action, ctx.title, ctx.authorName);
      }
      results.push({ action: item.action, result });
    }
    return results;
  }
  async function handleExecuteBatch(msg) {
    const allowed = /* @__PURE__ */ new Set(["like", "favorite", "follow", "comment"]);
    const actions = (msg.actions ?? []).map((a) => ({ action: String(a?.action ?? ""), text: typeof a?.text === "string" ? a.text : void 0 })).filter((a) => allowed.has(a.action));
    return { results: await executeBatch(actions, { title: msg.title ?? "", authorName: msg.authorName ?? "", enableComment: !!msg.comment }) };
  }

  // extension/src/content/lead-dom.ts
  function isVisible2(el) {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
  }
  function textOf2(el, max = 400) {
    return el ? truncate((el.textContent ?? "").replace(/\s+/g, " ").trim(), max) : "";
  }
  function realClick(el) {
    const opts = { bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new MouseEvent("mouseover", opts));
    el.dispatchEvent(new MouseEvent("mousedown", opts));
    el.dispatchEvent(new MouseEvent("mouseup", opts));
    el.click();
  }
  function userIdFromHref(href) {
    if (!href) return null;
    const m = href.match(/\/user\/profile\/([0-9a-zA-Z]+)/);
    return m?.[1] ?? null;
  }
  function collectCommenters() {
    const items = Array.from(document.querySelectorAll(".comment-item"));
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const item of items) {
      const link = item.querySelector('a[href*="/user/profile/"]');
      const href = link?.getAttribute("href") ?? null;
      const userId = link?.getAttribute("data-user-id") ?? userIdFromHref(href);
      if (!userId || seen.has(userId)) continue;
      seen.add(userId);
      const nickname = textOf2(item.querySelector(".author .name, .author-wrapper .name"), 60);
      const avatar = item.querySelector(".avatar img.avatar-item, .avatar img");
      const content = textOf2(item.querySelector(".content"), 300);
      out.push({
        platformUserId: userId,
        nickname,
        profileHref: href ? new URL(href, location.href).href : `/user/profile/${userId}`,
        avatarUrl: avatar?.getAttribute("src") ?? null,
        commentSnippet: content
      });
    }
    return out;
  }
  async function scrollComments(pauseMs) {
    const list = document.querySelector(".comments-container, .comment-inner-container, .list-container");
    if (list) {
      list.scrollBy({ top: Math.min(list.clientHeight * 0.8, 700), behavior: "smooth" });
    } else {
      window.scrollBy({ top: Math.min(window.innerHeight * 0.8, 800), behavior: "smooth" });
    }
    await new Promise((r) => setTimeout(r, Math.max(300, pauseMs)));
  }
  function parseCount(text) {
    const t = text.trim().replace(/,/g, "");
    if (!t) return null;
    if (t.endsWith("\u4E07")) return Math.round(parseFloat(t) * 1e4);
    if (t.endsWith("\u4EBF")) return Math.round(parseFloat(t) * 1e8);
    const n = Number(t.replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  function countByLabel(label) {
    const nodes = Array.from(document.querySelectorAll(".user-interactions .clickable, .data-info .clickable"));
    for (const node of nodes) {
      const shows = node.querySelector(".shows")?.textContent ?? "";
      const count = node.querySelector(".count")?.textContent ?? "";
      if (shows.includes(label)) return parseCount(count);
    }
    return null;
  }
  function collectProfile(maxPosts) {
    const nickname = textOf2(document.querySelector(".user-name, .user-nickname .user-name"), 60);
    if (!nickname && !location.pathname.includes("/user/profile/")) return null;
    const avatar = document.querySelector(".avatar img.user-image, .avatar img");
    const bio = textOf2(document.querySelector(".user-desc, .desc, .user-content .user-desc"), 300);
    const ipLocation = textOf2(document.querySelector(".user-IP"), 60).replace(/^IP属地[:：]\s*/, "");
    const genderIcon = document.querySelector(".gender use")?.getAttribute("href") ?? "";
    const genderHint = genderIcon.includes("#female") ? "female" : genderIcon.includes("#male") ? "male" : "unknown";
    const posts = [];
    const notes = Array.from(document.querySelectorAll("section.note-item"));
    for (const note of notes.slice(0, maxPosts)) {
      const link = note.querySelector('a[href*="/explore/"], a.cover');
      const title = textOf2(note.querySelector(".footer .title span, .footer .title"), 120);
      const excerpt = textOf2(note.querySelector(".footer .desc"), 200);
      const hashtags = [];
      for (const tag of Array.from(note.querySelectorAll(".footer .bottom .tag, .tag"))) {
        const t = textOf2(tag, 30).replace(/^#/, "");
        if (t) hashtags.push(t);
      }
      if (!title && !excerpt) continue;
      posts.push({ noteHref: link?.getAttribute("href") ?? null, title, excerpt, hashtags: hashtags.slice(0, 8) });
    }
    const userId = userIdFromHref(location.pathname) ?? "";
    return {
      platformUserId: userId,
      nickname,
      profileHref: location.href,
      avatarUrl: avatar?.getAttribute("src") ?? null,
      bio,
      ipLocation,
      followers: countByLabel("\u7C89\u4E1D"),
      following: countByLabel("\u5173\u6CE8"),
      likesAndCollects: countByLabel("\u83B7\u8D5E"),
      genderHint,
      posts
    };
  }
  async function followOnProfile(expectedName) {
    const name = textOf2(document.querySelector(".user-name, .user-nickname .user-name"), 60);
    if (name && expectedName && !name.includes(expectedName.slice(0, 12)) && !expectedName.includes(name.slice(0, 12))) {
      return { outcome: "failed", failureReason: `\u6635\u79F0\u4E0D\u4E00\u81F4\uFF1A\u9875\u9762=${name} \u671F\u671B=${expectedName}` };
    }
    const btn = document.querySelector("button.follow-button, .xhs-user-follow-area button");
    if (!btn) return { outcome: "failed", failureReason: "\u672A\u627E\u5230\u5173\u6CE8\u6309\u94AE" };
    const followed = () => /已关注/.test(btn.textContent ?? "") || btn.classList.contains("followed");
    if (followed()) return { outcome: "already" };
    realClick(btn);
    const start = Date.now();
    while (Date.now() - start < 5e3) {
      if (followed()) return { outcome: "confirmed" };
      await new Promise((r) => setTimeout(r, 200));
    }
    return { outcome: "unknown", failureReason: "\u5173\u6CE8\u540E\u672A\u89C2\u5BDF\u5230\u300C\u5DF2\u5173\u6CE8\u300D\u72B6\u6001" };
  }
  async function likeProfilePost(index) {
    const wrappers = Array.from(document.querySelectorAll(".note-item .like-wrapper, .feeds-container .like-wrapper")).filter((el) => isVisible2(el));
    const wrapper = wrappers[index];
    if (!wrapper) return { outcome: "failed", failureReason: `\u4E3B\u9875\u4E0A\u627E\u4E0D\u5230\u7B2C ${index + 1} \u4E2A\u53EF\u70B9\u8D5E\u5E16\u5B50` };
    const isLiked = (el) => {
      const use = el.querySelector("use");
      const ref = (use?.getAttribute("href") ?? use?.getAttribute("xlink:href") ?? "").toLowerCase();
      if (ref.includes("liked") || ref.includes("like_fill")) return true;
      if (ref.includes("like_b") || ref === "#like") return false;
      return el.classList.contains("like-active") && ref.includes("liked");
    };
    if (isLiked(wrapper)) return { outcome: "already" };
    const before = wrapper.querySelector(".count")?.textContent ?? "";
    realClick(wrapper.querySelector("svg.like-icon") ?? wrapper);
    const start = Date.now();
    while (Date.now() - start < 4e3) {
      const fresh = document.querySelectorAll(".note-item .like-wrapper")[index] ?? wrapper;
      if (isLiked(fresh)) return { outcome: "confirmed" };
      await new Promise((r) => setTimeout(r, 200));
    }
    const after = wrapper.querySelector(".count")?.textContent ?? "";
    return { outcome: "unknown", failureReason: `\u70B9\u8D5E\u540E\u672A\u89C2\u5BDF\u5230\u72B6\u6001\u53D8\u5316\uFF08\u8BA1\u6570 ${before} \u2192 ${after}\uFF09` };
  }
  function openProfile(href) {
    if (!href) return { ok: false, reason: "\u4E3B\u9875\u94FE\u63A5\u4E3A\u7A7A" };
    location.href = new URL(href, location.href).href;
    return { ok: true };
  }
  function goBack() {
    history.back();
  }

  // src/vision.ts
  var MAX_EDGE = 768;
  var JPEG_QUALITY = 0.72;
  async function imageUrlToDataUrl(url) {
    try {
      const res = await fetch(url, { mode: "cors", credentials: "omit" });
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob.type.startsWith("image/")) return null;
      if (blob.size > 12 * 1024 * 1024) return null;
      const bitmap = await createImageBitmap(blob);
      try {
        const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
        const w = Math.max(1, Math.round(bitmap.width * scale));
        const h = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.drawImage(bitmap, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        return dataUrl.length > 2 * 1024 * 1024 ? null : dataUrl;
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  }

  // extension/src/content/index.ts
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    void (async () => {
      try {
        switch (msg.type) {
          case "PING":
            sendResponse({ ok: true, state: detectState(), url: location.href });
            break;
          case "COLLECT_CARDS":
            sendResponse(collectCards());
            break;
          case "DETECT_STATE":
            sendResponse({ state: detectState() });
            break;
          case "SCROLL_ONCE":
            await scrollOnce(msg.pauseMs);
            sendResponse({ ok: true });
            break;
          case "SCROLL_TO_TOP":
            scrollToTop();
            sendResponse({ ok: true });
            break;
          case "EXECUTE_ACTION": {
            if (msg.action === "follow") {
              sendResponse({ outcome: "failed", failureReason: "follow \u9700\u5355\u72EC\u8D70\u4F5C\u8005\u4E3B\u9875\u6D41\u7A0B" });
              break;
            }
            sendResponse(await executeAction(msg.action, msg.title, ""));
            break;
          }
          case "CONNECT_NOTE": {
            if (!msg.href) {
              sendResponse({ ok: false, error: "\u5361\u7247\u65E0\u4F5C\u8005\u4E3B\u9875\u94FE\u63A5" });
              break;
            }
            location.href = new URL(msg.href, location.href).href;
            sendResponse({ ok: true });
            break;
          }
          case "OPEN_NOTE": {
            sendResponse(await openNote(msg.title ?? "", msg.href));
            break;
          }
          case "NAVIGATE_BACK":
            sendResponse({ ok: await closeNote() });
            break;
          case "SELECT_FOLDER":
            sendResponse({ ok: selectFavoriteFolder(msg.folder) });
            break;
          case "EXECUTE_BATCH": {
            const actions = Array.isArray(msg.actions) ? msg.actions.map((a) => ({ action: a.action, text: a.text })) : [];
            sendResponse(await handleExecuteBatch({ actions, title: msg.title, authorName: msg.authorName, comment: msg.comment }));
            break;
          }
          case "EXECUTE_FOLLOW":
            sendResponse(await executeFollow(msg.name));
            break;
          case "FETCH_IMAGE": {
            const dataUrl = await imageUrlToDataUrl(msg.url);
            sendResponse({ dataUrl, bytes: dataUrl ? Math.round(dataUrl.length * 0.75) : 0 });
            break;
          }
          case "PUBLISH_COMMENT":
            sendResponse(await publishComment(msg.draft));
            break;
          // ---- 线索挖掘 ----
          case "LEAD_COLLECT_COMMENTERS":
            sendResponse({ commenters: collectCommenters() });
            break;
          case "LEAD_SCROLL_COMMENTS":
            await scrollComments(msg.pauseMs);
            sendResponse({ ok: true });
            break;
          case "LEAD_COLLECT_PROFILE":
            sendResponse({ profile: collectProfile(msg.maxPosts) });
            break;
          case "LEAD_OPEN_PROFILE":
            sendResponse(openProfile(msg.href));
            break;
          case "LEAD_FOLLOW":
            sendResponse(await followOnProfile(msg.nickname));
            break;
          case "LEAD_LIKE_POST":
            sendResponse(await likeProfilePost(msg.index));
            break;
          case "LEAD_GO_BACK":
            goBack();
            sendResponse({ ok: true });
            break;
          default:
            sendResponse({ ok: false, error: `\u672A\u77E5\u6D88\u606F: ${msg.type}` });
        }
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  });
})();
//# sourceMappingURL=content.js.map
