(() => {
    "use strict";
  
    const form = document.getElementById("contact-form");
    if (!form) return;
  
    const endpoint = form.dataset.endpoint;
    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const editor = document.getElementById("message");
    const toolbar = form.querySelector(".editor-toolbar");
    const counter = document.getElementById("message-count");
    const status = document.getElementById("form-status");
    const submitBtn = form.querySelector(".submit");
  
    const MAX_MESSAGE = 5000;
    const EMAIL_RE = /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/;
  
    const escapeHtml = (s) =>
      s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  
    /* ---------------------------------------------------------------- editor */
  
    // Remember where the caret was, so toolbar clicks and the link prompt don't lose it.
    let savedRange = null;
  
    function selectionInEditor() {
      const sel = window.getSelection();
      return sel.rangeCount > 0 && editor.contains(sel.anchorNode);
    }
  
    function restoreSelection() {
      editor.focus();
      if (savedRange && !selectionInEditor()) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedRange);
      }
    }
  
    const toggleCommands = {
      bold: "bold",
      italic: "italic",
      underline: "underline",
      list: "insertUnorderedList",
    };
  
    function refreshToolbar() {
      const inside = selectionInEditor();
      toolbar.querySelectorAll("button[data-cmd]").forEach((btn) => {
        const command = toggleCommands[btn.dataset.cmd];
        if (command) {
          btn.setAttribute("aria-pressed", String(inside && document.queryCommandState(command)));
        }
      });
    }
  
    document.addEventListener("selectionchange", () => {
      if (selectionInEditor()) savedRange = window.getSelection().getRangeAt(0).cloneRange();
      refreshToolbar();
    });
  
    function normaliseUrl(raw) {
      raw = raw.trim();
      if (!raw) return null;
      if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = "https://" + raw;
      try {
        const url = new URL(raw);
        return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
      } catch {
        return null;
      }
    }
  
    function addLink() {
      const input = window.prompt("Link address", "https://");
      restoreSelection();
      if (input === null) return;
  
      const url = normaliseUrl(input);
      if (!url) {
        setStatus("That link doesn't look right. Use a web or mailto address.", "error");
        return;
      }
      if (window.getSelection().isCollapsed) {
        // nothing selected: insert the address itself as the link text
        document.execCommand("insertHTML", false, `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
      } else {
        document.execCommand("createLink", false, url);
      }
    }
  
    const commands = {
      bold: () => document.execCommand("bold"),
      italic: () => document.execCommand("italic"),
      underline: () => document.execCommand("underline"),
      list: () => document.execCommand("insertUnorderedList"),
      undo: () => document.execCommand("undo"),
      redo: () => document.execCommand("redo"),
      link: addLink,
    };
  
    // Keep focus and selection inside the editor when a toolbar button is pressed.
    toolbar.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) e.preventDefault();
    });
  
    toolbar.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-cmd]");
      if (!btn) return;
      if (btn.dataset.cmd !== "link") restoreSelection();
      commands[btn.dataset.cmd]();
      afterEdit();
    });
  
    function updateCount() {
      const length = editor.innerText.trim().length;
      counter.textContent = `${length} / ${MAX_MESSAGE}`;
      counter.classList.toggle("is-over", length > MAX_MESSAGE);
    }
  
    function afterEdit() {
      // browsers leave a stray <br> behind when you delete everything, which hides the placeholder
      if (!editor.textContent.trim() && !editor.querySelector("li")) editor.innerHTML = "";
      updateCount();
      clearError("message");
      refreshToolbar();
    }
  
    editor.addEventListener("input", afterEdit);
  
    // Paste as plain text so formatting from other sites doesn't sneak in.
    editor.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData("text/plain");
      document.execCommand("insertText", false, text);
    });
  
    editor.addEventListener("drop", (e) => e.preventDefault());
  
    // A <label for> can't target a contenteditable, so focus it by hand.
    document.getElementById("message-label").addEventListener("click", () => editor.focus());
  
    /* ---------------------------------------------------------------- draft */

    // What they've typed is kept for the tab until it's sent, so a refresh or a look at another
    // page doesn't lose it. contact-chat.js remembers which questions were already answered
    const DRAFT_KEY = "contact-draft";

    function saveDraft() {
      const draft = { name: nameInput.value, email: emailInput.value, message: editor.innerHTML };
      try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch {}
    }

    function clearDraft() {
      try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
    }

    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
      if (draft) {
        nameInput.value = draft.name;
        emailInput.value = draft.email;
        editor.innerHTML = draft.message;
        updateCount();
      }
    } catch {}

    form.addEventListener("input", saveDraft);   // the toolbar's changes count as input too

    /* ---------------------------------------------------------- errors/status */
  
    function setError(field, message) {
      const error = document.getElementById(`${field}-error`);
      const control = document.getElementById(field);
      error.textContent = message;
      control.setAttribute("aria-invalid", "true");
      control.setAttribute("aria-describedby", error.id);
    }
  
    function clearError(field) {
      document.getElementById(`${field}-error`).textContent = "";
      document.getElementById(field).removeAttribute("aria-invalid");
    }
  
    function setStatus(text, kind) {
      status.textContent = text;
      status.className = "form-status" + (kind ? ` is-${kind}` : "");
    }
  
    nameInput.addEventListener("input", () => clearError("name"));
    emailInput.addEventListener("input", () => clearError("email"));
  
    /* ----------------------------------------------------------------- submit */
  
    function validate() {
      const errors = {};
      const text = editor.innerText.trim();
      if (!nameInput.value.trim()) errors.name = "Please enter your name.";
      if (!EMAIL_RE.test(emailInput.value.trim())) errors.email = "Please enter a valid email address.";
      if (!text) errors.message = "Please write a message.";
      else if (text.length > MAX_MESSAGE) errors.message = `Keep your message under ${MAX_MESSAGE} characters.`;
      return errors;
    }
  
    function showErrors(errors) {
      ["name", "email", "message"].forEach(clearError);
      const fields = ["name", "email", "message"].filter((f) => errors[f]);
      fields.forEach((f) => setError(f, errors[f]));
      // contact-chat.js listens for this, to reopen the answer that needs fixing
      if (fields.length) form.dispatchEvent(new CustomEvent("contact:errors", { detail: { fields } }));
      if (fields.length) document.getElementById(fields[0]).focus();
      return fields.length > 0;
    }
  
    function setSending(sending) {
      submitBtn.disabled = sending;
      submitBtn.textContent = sending ? "Sending…" : "Send message";
    }
  
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setStatus("");
  
      if (showErrors(validate())) return;
  
      setSending(true);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            message_html: editor.innerHTML,
            website: form.elements.website.value, // honeypot
          }),
        });
        const data = await response.json().catch(() => ({}));
  
        if (response.ok && data.ok) {
          // contact-chat.js listens for this, to play the "sent" animation
          form.dispatchEvent(new CustomEvent("contact:sent", {
            detail: { name: nameInput.value.trim(), email: emailInput.value.trim() },
          }));
          form.reset();
          editor.innerHTML = "";
          clearDraft();
          updateCount();
          setStatus("Thanks! Your message is on its way.", "success");
        } else if (data.errors) {
          showErrors(data.errors);
        } else {
          setStatus(data.message || "Something went wrong. Please try again.", "error");
        }
      } catch {
        setStatus("Couldn't reach the server. Check your connection and try again.", "error");
      } finally {
        setSending(false);
      }
    });
  })();