/* Bochek Games feedback component.
 * Deliberate, same-origin feedback form. No cookies, no trackers, no personal
 * identifiers. A note is sent only when the player presses "Send feedback".
 * A draft and a pending retry UUID stay in this browser's localStorage so a
 * failed send does not lose the note. Only a confirmed 202 receipt says sent.
 */
(function () {
  "use strict";

  var script = document.currentScript;
  if (!script) return;

  var GAME = String(script.getAttribute("data-game") || "").trim();
  var VERSION = String(script.getAttribute("data-version") || "").trim();
  var ENDPOINT = String(script.getAttribute("data-endpoint") || "/feedback/submit.php").trim();
  var LEVEL_SOURCE = String(script.getAttribute("data-level-source") || "").trim();
  var LEVEL_PATTERN = String(script.getAttribute("data-level-pattern") || "CHAMBER\\s+(\\d+)").trim();
  if (!GAME || !VERSION) return;

  var CATEGORIES = [
    { value: "bug", label: "Something is broken" },
    { value: "idea", label: "An idea to improve it" },
    { value: "praise", label: "Something I like" },
    { value: "other", label: "Other" }
  ];
  var MAX_LENGTH = 1000;
  var MIN_LENGTH = 3;
  var STORE_KEY = "bochekFeedback:v1:" + GAME;
  var SEND_TIMEOUT_MS = 15000;
  var ERROR_MESSAGES = {
    invalid_message: "Please write a note first. Nothing was sent.",
    invalid_message_length: "Write a note between 3 and 1000 characters. Nothing was sent.",
    invalid_category: "Choose a topic for your note. Nothing was sent.",
    invalid_level: "The level could not be read. Nothing was sent.",
    invalid_note_uuid: "This note could not be prepared. Reload the page and try again.",
    duplicate_conflict: "This note changed while it was being retried. Close the form and write a new note.",
    too_many_requests: "Too many notes for now. Please wait and try again. Your note is still here.",
    rate_limited: "Too many notes for now. Please wait and try again. Your note is still here.",
    upstream_rate_limited: "Too many notes for now. Please wait and try again. Your note is still here.",
    submission_rejected: "The note could not be accepted. Check it and try again. It is still saved here.",
    feedback_not_configured: "Feedback is not available right now. Your note is still saved here.",
    feedback_unavailable: "Feedback is not available right now. Your note is still saved here.",
    https_required: "Feedback needs a secure connection. Your note is still saved here.",
    origin_not_allowed: "This page could not verify the request. Reload the page and try again. Your note is still here.",
    csrf_header_missing: "This page could not verify the request. Reload the page and try again. Your note is still here."
  };

  var state = { draft: "", category: "", pending: null };
  var memoryState = { draft: "", category: "", pending: null };
  var dialog = null;
  var opener = null;
  var lastFocus = null;
  var sending = false;
  var els = {};

  function readStore() {
    try {
      var raw = null;
      if (window.localStorage) raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return memoryState;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return memoryState;
      var pending = null;
      if (parsed.pending && typeof parsed.pending === "object" && typeof parsed.pending.uuid === "string" && typeof parsed.pending.hash === "string") {
        pending = { uuid: parsed.pending.uuid, hash: parsed.pending.hash };
      }
      memoryState = {
        draft: typeof parsed.draft === "string" ? parsed.draft : "",
        category: typeof parsed.category === "string" ? parsed.category : "",
        pending: pending
      };
      return memoryState;
    } catch (e) {
      return memoryState;
    }
  }

  function writeStore() {
    memoryState = { draft: state.draft, category: state.category, pending: state.pending };
    try {
      if (window.localStorage) window.localStorage.setItem(STORE_KEY, JSON.stringify(memoryState));
    } catch (e) { /* private mode or full storage: the form keeps the draft in memory */ }
  }

  function clearStore() {
    state = { draft: "", category: "", pending: null };
    memoryState = { draft: "", category: "", pending: null };
    try {
      if (window.localStorage) window.localStorage.removeItem(STORE_KEY);
    } catch (e) {}
  }

  function makeEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function setStatus(message, kind) {
    if (!els.status) return;
    els.status.textContent = message;
    els.status.className = "bochek-feedback-status" + (kind === "good" ? " is-good" : kind === "error" ? " is-error" : "");
  }

  function defaultStatus() {
    if (state.pending) {
      setStatus("Your last note was not sent. It is still saved on this device. Press Send feedback to try again.", "error");
    } else {
      setStatus("Nothing is sent until you press Send feedback.", "");
    }
  }

  function categoryValues() {
    return CATEGORIES.map(function (item) { return item.value; });
  }

  function makeUuid() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        var bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        var hex = [];
        for (var i = 0; i < bytes.length; i++) hex.push((bytes[i] + 256).toString(16).slice(1));
        return hex.slice(0, 4).join("") + "-" + hex.slice(4, 6).join("") + "-" + hex.slice(6, 8).join("") + "-" + hex.slice(8, 10).join("") + "-" + hex.slice(10, 16).join("");
      }
    } catch (e) {}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      var v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function readLevel() {
    if (!LEVEL_SOURCE) return null;
    try {
      var source = document.querySelector(LEVEL_SOURCE);
      if (!source) return null;
      var text = String(source.textContent || "");
      var pattern = new RegExp(LEVEL_PATTERN, "i");
      var match = pattern.exec(text);
      if (!match) return null;
      var level = parseInt(match[1], 10);
      return level >= 1 && level <= 99 ? level : null;
    } catch (e) {
      return null;
    }
  }

  function readLevelLabel() {
    var level = readLevel();
    return level ? "Chamber " + level + " will be included with your note." : "";
  }

  function buildDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.className = "bochek-feedback-dialog";
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "bochek-feedback-title");
    dialog.setAttribute("aria-describedby", "bochek-feedback-privacy");

    var inner = makeEl("div", "bochek-feedback-inner");
    var head = makeEl("div", "bochek-feedback-head");
    var titles = makeEl("div", "bochek-feedback-titles");
    titles.append(makeEl("p", "bochek-feedback-eyebrow", "Bochek Games feedback"));
    var title = makeEl("h2", "bochek-feedback-title", "Send feedback");
    title.id = "bochek-feedback-title";
    titles.append(title);
    head.append(titles);
    var close = makeEl("button", "bochek-feedback-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close feedback");
    close.addEventListener("click", function () { dialog.close(); });
    head.append(close);
    inner.append(head);

    var privacy = makeEl("p", "bochek-feedback-privacy", "Your note goes to Bochek Games for review. It is not public. Do not include personal or sensitive information, such as your name, email, address, passwords, or payment details. This form does not ask for your name or email and sets no tracking cookies.");
    privacy.id = "bochek-feedback-privacy";
    inner.append(privacy);

    var form = makeEl("form", "bochek-feedback-form");
    form.noValidate = true;
    form.addEventListener("submit", onSubmit);

    var catLabel = makeEl("label", "bochek-feedback-label", "Topic");
    catLabel.htmlFor = "bochek-feedback-category";
    form.append(catLabel);
    var select = document.createElement("select");
    select.className = "bochek-feedback-select";
    select.id = "bochek-feedback-category";
    select.name = "category";
    select.required = true;
    var placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a topic";
    select.append(placeholder);
    CATEGORIES.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;
      select.append(option);
    });
    select.addEventListener("change", function () {
      state.category = select.value;
      state.draft = els.textarea.value;
      writeStore();
      if (els.status.classList.contains("is-good")) defaultStatus();
    });
    els.select = select;
    form.append(select);

    var msgLabel = makeEl("label", "bochek-feedback-label", "Your note");
    msgLabel.htmlFor = "bochek-feedback-message";
    form.append(msgLabel);
    var textarea = document.createElement("textarea");
    textarea.className = "bochek-feedback-textarea";
    textarea.id = "bochek-feedback-message";
    textarea.name = "message";
    textarea.rows = 5;
    textarea.maxLength = MAX_LENGTH;
    textarea.required = true;
    textarea.placeholder = "What did you try? What went wrong or worked well?";
    textarea.addEventListener("input", function () {
      state.draft = textarea.value;
      writeStore();
      els.counter.textContent = textarea.value.length + " / " + MAX_LENGTH;
      if (els.status.classList.contains("is-good")) defaultStatus();
    });
    els.textarea = textarea;
    form.append(textarea);

    var meta = makeEl("div", "bochek-feedback-meta");
    els.counter = makeEl("span", "bochek-feedback-counter", "0 / " + MAX_LENGTH);
    els.level = makeEl("span", "bochek-feedback-level", "");
    meta.append(els.counter, els.level);
    form.append(meta);

    els.status = makeEl("p", "bochek-feedback-status", "Nothing is sent until you press Send feedback.");
    els.status.setAttribute("role", "status");
    els.status.setAttribute("aria-live", "polite");
    form.append(els.status);

    var actions = makeEl("div", "bochek-feedback-actions");
    els.submit = makeEl("button", "bochek-feedback-send", "Send feedback");
    els.submit.type = "submit";
    var cancel = makeEl("button", "bochek-feedback-cancel", "Close");
    cancel.type = "button";
    cancel.addEventListener("click", function () { dialog.close(); });
    actions.append(els.submit, cancel);
    form.append(actions);
    inner.append(form);
    dialog.append(inner);
    document.body.append(dialog);

    dialog.addEventListener("close", function () {
      var restore = lastFocus && document.contains(lastFocus) ? lastFocus : opener;
      if (restore && typeof restore.focus === "function") restore.focus();
    });
    return dialog;
  }

  function hydrate() {
    var stored = readStore();
    state = { draft: stored.draft, category: stored.category, pending: stored.pending };
    if (els.textarea.value !== state.draft) els.textarea.value = state.draft;
    if (state.category && categoryValues().indexOf(state.category) !== -1) {
      els.select.value = state.category;
    } else {
      els.select.value = "";
      state.category = "";
    }
    els.counter.textContent = els.textarea.value.length + " / " + MAX_LENGTH;
    els.level.textContent = readLevelLabel();
  }

  function openDialog(event) {
    buildDialog();
    opener = event && event.currentTarget ? event.currentTarget : null;
    lastFocus = document.activeElement;
    hydrate();
    defaultStatus();
    setBusy(false);
    if (typeof dialog.showModal === "function") {
      try { dialog.showModal(); } catch (e) { dialog.setAttribute("open", ""); }
    } else {
      dialog.setAttribute("open", "");
    }
    setTimeout(function () {
      if (els.select) els.select.focus();
    }, 30);
  }

  function setBusy(flag) {
    sending = flag;
    if (!els.submit) return;
    els.submit.disabled = flag;
    els.submit.textContent = flag ? "Sending…" : "Send feedback";
  }

  function errorMessage(data, status) {
    if (data && typeof data.error === "string" && ERROR_MESSAGES[data.error]) return ERROR_MESSAGES[data.error];
    if (status === 429) return ERROR_MESSAGES.too_many_requests;
    if (status === 403) return ERROR_MESSAGES.origin_not_allowed;
    if (status === 413) return "Your note is too long. Nothing was sent.";
    if (status === 415) return "The note could not be sent from this page. Reload and try again. It is still saved here.";
    if (status === 409) return ERROR_MESSAGES.duplicate_conflict;
    if (status === 503) return ERROR_MESSAGES.feedback_unavailable;
    return "Not sent. Your note is still saved on this device. Please try again.";
  }

  function onSubmit(event) {
    event.preventDefault();
    if (sending) return;
    var message = String(els.textarea.value || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    var category = String(els.select.value || "");
    if (message.length < MIN_LENGTH || message.length > MAX_LENGTH) {
      setStatus("Write a note between 3 and 1000 characters. Nothing was sent.", "error");
      els.textarea.focus();
      return;
    }
    if (categoryValues().indexOf(category) === -1) {
      setStatus("Choose a topic for your note. Nothing was sent.", "error");
      els.select.focus();
      return;
    }
    var level = readLevel();
    var hash = JSON.stringify([GAME, VERSION, category, level, message]);
    var pending = state.pending;
    if (!pending || pending.hash !== hash) {
      pending = { uuid: makeUuid(), hash: hash };
    }
    state.pending = pending;
    state.draft = els.textarea.value;
    state.category = category;
    writeStore();
    els.level.textContent = readLevelLabel();

    var payload = {
      schemaVersion: 1,
      noteUuid: pending.uuid,
      game: GAME,
      version: VERSION,
      category: category,
      message: message
    };
    if (level !== null) payload.level = level;

    var controller = null;
    var timer = null;
    try {
      controller = new AbortController();
      timer = setTimeout(function () { controller.abort(); }, SEND_TIMEOUT_MS);
    } catch (e) { controller = null; }

    setBusy(true);
    setStatus("Sending…", "");

    var options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-Bochek-Feedback": "1"
      },
      body: JSON.stringify(payload),
      credentials: "omit",
      cache: "no-store",
      redirect: "error"
    };
    if (controller) options.signal = controller.signal;

    fetch(ENDPOINT, options).then(function (response) {
      return response.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        return { status: response.status, data: data };
      });
    }).then(function (result) {
      if (timer) clearTimeout(timer);
      if (result.status === 202 && result.data && result.data.ok === true && result.data.sent === true) {
        clearStore();
        els.textarea.value = "";
        els.select.value = "";
        els.counter.textContent = "0 / " + MAX_LENGTH;
        els.level.textContent = "";
        setBusy(false);
        setStatus(result.data.duplicate ? "Feedback already received. Thank you." : "Feedback sent. Thank you.", "good");
        return;
      }
      setBusy(false);
      setStatus(errorMessage(result.data, result.status), "error");
    }).catch(function () {
      if (timer) clearTimeout(timer);
      setBusy(false);
      setStatus("Not sent. Your note is still saved on this device. Please try again.", "error");
    });
  }

  function init() {
    var buttons = document.querySelectorAll("[data-bochek-feedback-open]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", openDialog);
    }
    if (!buttons.length) return;
    buildDialog();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

