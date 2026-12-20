/* Private-preview feedback. Saves a note in this browser only. Never sends data. */
(function () {
  "use strict";

  var openBtn = document.getElementById("feedback-open");
  var modal = document.getElementById("feedback-modal");
  if (!openBtn || !modal) return;

  var gameId = modal.getAttribute("data-game-id") || "preview";
  var gameLabel = modal.getAttribute("data-game-label") || gameId;
  var STORE_KEY = "bochekPreviewFeedback_" + gameId + "_v1";
  var textEl = document.getElementById("feedback-text");
  var saveBtn = document.getElementById("feedback-save");
  var statusEl = document.getElementById("feedback-status");
  var listEl = document.getElementById("feedback-list");
  var closeBtns = modal.querySelectorAll("[data-feedback-close]");
  var lastFocus = null;

  function readNotes() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeNotes(notes) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(notes.slice(-20)));
    } catch (e) { /* private mode or full storage: nothing is sent either way */ }
  }

  function formatTime(ms) {
    try { return new Date(ms).toLocaleString(); } catch (e) { return ""; }
  }

  function renderNotes() {
    if (!listEl) return;
    listEl.textContent = "";
    var notes = readNotes();
    if (!notes.length) {
      listEl.hidden = true;
      return;
    }
    listEl.hidden = false;
    notes.slice().reverse().slice(0, 5).forEach(function (entry) {
      var li = document.createElement("li");
      li.textContent = entry.note + " — " + formatTime(entry.createdAt);
      listEl.appendChild(li);
    });
  }

  function setStatus(message, good) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.classList.toggle("is-good", !!good);
  }

  function openModal() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add("is-open"); });
    renderNotes();
    setStatus("Ready. Nothing is sent.", false);
    if (textEl) setTimeout(function () { textEl.focus(); }, 40);
  }

  function closeModal() {
    modal.classList.remove("is-open");
    setTimeout(function () {
      modal.hidden = true;
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }, 170);
  }

  openBtn.addEventListener("click", openModal);
  for (var i = 0; i < closeBtns.length; i++) closeBtns[i].addEventListener("click", closeModal);

  if (saveBtn) {
    saveBtn.addEventListener("click", function () {
      var note = textEl ? String(textEl.value || "").trim() : "";
      if (!note) {
        setStatus("Write a short note first. Nothing was sent.", false);
        if (textEl) textEl.focus();
        return;
      }
      var notes = readNotes();
      notes.push({
        game: gameLabel,
        gameId: gameId,
        version: "private-preview-2026-12-19",
        note: note.slice(0, 1000),
        createdAt: Date.now()
      });
      writeNotes(notes);
      if (textEl) textEl.value = "";
      setStatus("Saved in this browser only. Not sent to anyone.", true);
      renderNotes();
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  renderNotes();
})();
