/* WatchDive waitlist and preview navigation. */
(function () {
  var BASE = "/prelaunch-preview";
  var SIGNUP_URL = "/api/prelaunch-preview/signup";
  var POLL_URL = "/api/prelaunch-preview/poll";
  var OFFICIAL_SURVEY = "https://form.typeform.com/to/e3bObCO3";
  var OFFICIAL_WORDMARK = "/brand/reservation/diveroid-wordmark-color-transparent.png";
  var ERROR_MESSAGE = "Something went wrong. Please try again.";
  var VERIFIED_MESSAGE = "Your email is confirmed.";
  var EXPIRED_MESSAGE = "This confirmation check expired. Submit the email again.";
  var SAVING_MESSAGE = "Saving…";
  var COPY = {
    en: {
      error: ERROR_MESSAGE,
      verified: VERIFIED_MESSAGE,
      expired: EXPIRED_MESSAGE,
      saving: SAVING_MESSAGE,
      emailLabel: "Email address",
      surveyTitle: "1\u00a0\u00a0Why did you reserve WatchDive?*",
      surveyBody: "The official survey opens on the next page. This page does not save your answer.",
      closeLabel: "Close",
    },
    fr: {
      error: "Un problème est survenu. Veuillez réessayer.",
      verified: "Votre adresse e-mail est confirmée.",
      expired: "Cette vérification a expiré. Envoyez à nouveau l’e-mail.",
      saving: "Enregistrement…",
      emailLabel: "Adresse e-mail",
      surveyTitle: "1\u00a0\u00a0Pourquoi avez-vous réservé WatchDive\u00a0?*",
      surveyBody: "Le questionnaire officiel s’ouvre sur la page suivante. Cette page n’enregistre pas votre réponse.",
      closeLabel: "Fermer",
    },
    it: {
      error: "Qualcosa è andato storto. Riprova.",
      verified: "Il tuo indirizzo email è confermato.",
      expired: "Questo controllo di conferma è scaduto. Invia di nuovo l’email.",
      saving: "Salvataggio…",
      emailLabel: "Indirizzo email",
      surveyTitle: "1\u00a0\u00a0Perché hai prenotato WatchDive?*",
      surveyBody: "Il questionario ufficiale si apre nella pagina successiva. Questa pagina non salva la tua risposta.",
      closeLabel: "Chiudi",
    },
    es: {
      error: "Algo ha fallado. Inténtalo de nuevo.",
      verified: "Tu correo está confirmado.",
      expired: "Esta comprobación ha caducado. Envía el correo otra vez.",
      saving: "Guardando…",
      emailLabel: "Correo electrónico",
      surveyTitle: "1\u00a0\u00a0¿Por qué reservaste WatchDive?*",
      surveyBody: "La encuesta oficial se abre en la página siguiente. Esta página no guarda tu respuesta.",
      closeLabel: "Cerrar",
    },
  };

  var documentLang = document.documentElement.getAttribute("data-wd-lang") || document.documentElement.lang || "en";
  var documentCopy = document.documentElement.getAttribute("data-wd-ui");
  if (documentCopy) COPY[documentLang] = JSON.parse(documentCopy);

  function pageLocale() {
    return Object.prototype.hasOwnProperty.call(COPY, documentLang) ? documentLang : "en";
  }

  function ui() {
    return COPY[pageLocale()];
  }

  function go(path, offerEmail, emailMarketingConsent) {
    var pathHash = "";
    var hashAt = path.indexOf("#");
    if (hashAt >= 0) {
      pathHash = path.slice(hashAt);
      path = path.slice(0, hashAt);
    }
    var params = new URLSearchParams(window.location.search);
    params.delete("userEmail");
    params.delete("email");
    var lang = pageLocale();
    if (lang !== "en" || params.has("lang")) params.set("lang", lang);
    var query = params.toString();
    var currentHash = /userEmail|email=/i.test(window.location.hash) ? "" : window.location.hash;
    var current = window.location.pathname + (query ? "?" + query : "") + currentHash;
    if (window.location.pathname + window.location.search + window.location.hash !== current) {
      history.replaceState(null, "", current);
    }
    var destination = path + (query ? "?" + query : "") + pathHash;
    if (!offerEmail) {
      window.location.assign(destination);
      return;
    }
    // Same-origin navigation pre-fills the offer without an email in the URL or web storage.
    var transfer = document.createElement("form");
    transfer.method = "post";
    transfer.action = destination;
    transfer.hidden = true;
    var field = document.createElement("input");
    field.type = "hidden";
    field.name = "email";
    field.value = offerEmail;
    transfer.append(field);
    if (emailMarketingConsent) {
      var consent = document.createElement("input");
      consent.type = "hidden";
      consent.name = "emailMarketingConsent";
      consent.value = "true";
      transfer.append(consent);
    }
    document.body.append(transfer);
    transfer.submit();
  }

  function placement() {
    return window.location.pathname.replace(/\/$/, "") === BASE + "/reservation" ? "offer" : "hero";
  }

  function attribution() {
    var params = new URLSearchParams(window.location.search);
    var fields = {
      utm_source: "utmSource",
      utm_medium: "utmMedium",
      utm_campaign: "utmCampaign",
      utm_content: "utmContent",
      utm_term: "utmTerm",
      fbclid: "fbclid",
      gclid: "gclid",
      gbraid: "gbraid",
      wbraid: "wbraid",
      ttclid: "ttclid",
    };
    var result = {};
    Object.keys(fields).forEach(function (name) {
      var value = params.get(name);
      if (!value) return;
      var max = name.indexOf("utm_") === 0 ? 200 : 255;
      result[fields[name]] = value.slice(0, max);
    });
    return result;
  }

  function statusBox(anchor) {
    var next = anchor.nextElementSibling;
    if (next && next.getAttribute("data-wd-signup-status") !== null) return next;
    var box = document.createElement("div");
    box.setAttribute("data-wd-signup-status", "");
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    box.style.cssText = "margin-top:12px;padding:12px 14px;border-radius:12px;background:#f4f4f5;color:#18181b;font-size:14px;line-height:1.45";
    anchor.insertAdjacentElement("afterend", box);
    return box;
  }

  function showStatus(anchor, text) {
    statusBox(anchor).textContent = text;
  }

  function nextPollDelayMs(attempt) {
    var step = Math.max(1, attempt);
    var base = Math.min(8000 * Math.pow(1.6, step - 1), 30000);
    return Math.max(500, Math.round(base * (1 + (Math.random() - 0.5) * 0.5)));
  }

  function watchConfirmation(handle, anchor) {
    var attempts = 0;
    var timer = 0;
    var stopped = false;
    function stop() {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      timer = 0;
    }
    function schedule() {
      if (stopped || timer || attempts >= 12 || document.visibilityState === "hidden") return;
      timer = window.setTimeout(poll, nextPollDelayMs(attempts + 1));
    }
    function poll() {
      timer = 0;
      if (stopped || document.visibilityState === "hidden" || attempts >= 12) return;
      attempts += 1;
      fetch(POLL_URL, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ handle: handle, locale: pageLocale() }),
      })
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          if (!data || stopped) return;
          if (data.status === "verified") {
            showStatus(anchor, ui().verified);
            stop();
            return;
          }
          if (data.status === "expired") {
            showStatus(anchor, data.message || ui().expired);
            stop();
            return;
          }
          schedule();
        })
        .catch(function () {
          schedule();
        });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") schedule();
    });
    schedule();
  }

  function submitSignup(email, anchor, honeypot) {
    if (anchor.getAttribute("data-wd-busy") === "true") return;
    anchor.setAttribute("data-wd-busy", "true");
    showStatus(anchor, ui().saving);
    var source = placement();
    var emailMarketingConsent = anchor.querySelector('input[name="emailMarketingConsent"]')?.checked === true;
    var measurement = window.watchDivePreviewMeasurement;
    var context = { measurementConsent: false, attribution: attribution() };
    try {
      if (measurement) context = measurement.signupContext();
    } catch { /* Optional measurement must not interrupt registration. */ }
    fetch(SIGNUP_URL, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ ...context, email: email.trim(), emailMarketingConsent, locale: pageLocale(), placement: source, honeypot: honeypot || "" }),
    })
      .then(function (response) {
        return response.json().then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        var data = result.data || {};
        if (result.ok && data.status === "pending" && measurement && !honeypot) {
          try { measurement.pending(data.handle, context, source); } catch { /* Continue to the offer. */ }
        }
        if (result.ok && (data.status === "pending" || data.status === "already_verified")) {
          if (placement() === "hero") {
            var field = anchor.querySelector ? anchor.querySelector("input[type='email']") : null;
            if (field) field.value = "";
            go(BASE + "/reservation", email.trim(), emailMarketingConsent);
            return;
          }
          showStatus(anchor, data.message || ui().verified);
          // Submitting again is this page's resend: it goes out clean.
          var trap = anchor.querySelector("[data-wd-hp]");
          if (trap) trap.value = "";
          if (data.status === "pending" && data.handle) watchConfirmation(data.handle, anchor);
          return;
        }
        if (data.status === "invalid" || data.status === "closed") {
          showStatus(anchor, data.message || ui().error);
          return;
        }
        showStatus(anchor, data.message || ui().error);
      })
      .catch(function () {
        showStatus(anchor, ui().error);
      })
      .then(function () {
        anchor.removeAttribute("data-wd-busy");
      });
  }

  function honeypotValue(form) {
    var field = form.querySelector("[data-wd-hp]");
    // A field the browser's own autofill completed counts as empty. Same rule
    // as src/lib/honeypotField.ts, which this standalone script cannot import.
    return field && !browserAutofilled(field) ? field.value : "";
  }

  function browserAutofilled(field) {
    return [":autofill", ":-webkit-autofill"].some(function (selector) {
      try {
        return field.matches(selector);
      } catch {
        return false;
      }
    });
  }

  function ensureHoneypot(form) {
    if (form.querySelector("[data-wd-hp]")) return;
    var input = document.createElement("input");
    input.type = "text";
    input.setAttribute("data-wd-hp", "");
    input.tabIndex = -1;
    input.autocomplete = "off";
    input.setAttribute("aria-hidden", "true");
    ["data-1p-ignore", "data-lpignore", "data-bwignore"].forEach(function (name) {
      input.setAttribute(name, "true");
    });
    input.style.cssText = "position:absolute;left:-9999px;top:-9999px;height:0;width:0;opacity:0";
    form.appendChild(input);
  }

  function closeAccordion(button) {
    button.setAttribute("aria-expanded", "false");
    var item = button.closest("[data-slot='accordion-item']");
    if (!item) return;
    item.setAttribute("data-closed", "");
    item.removeAttribute("data-open");
    var panel = item.querySelector("[data-slot='accordion-content']");
    if (panel) panel.hidden = true;
  }

  function openAccordion(button) {
    var root = button.closest("[data-slot='accordion']");
    if (root) {
      root.querySelectorAll("[data-slot='accordion-trigger']").forEach(function (other) {
        if (other !== button) closeAccordion(other);
      });
    }
    button.setAttribute("aria-expanded", "true");
    var item = button.closest("[data-slot='accordion-item']");
    if (!item) return;
    item.setAttribute("data-open", "");
    item.removeAttribute("data-closed");
    var panel = item.querySelector("[data-slot='accordion-content']");
    if (panel) panel.hidden = false;
  }

  function setupAccordions() {
    document.querySelectorAll("[data-slot='accordion-trigger']").forEach(function (button) {
      button.addEventListener("click", function () {
        if (button.getAttribute("aria-expanded") === "true") closeAccordion(button);
        else openAccordion(button);
      });
    });
    document.querySelectorAll("button .transition-transform").forEach(function (chevron) {
      var button = chevron.closest("button");
      var answer = button && button.parentElement && button.parentElement.querySelector("[data-wd-faq-answer]");
      if (!button || !answer) return;
      button.addEventListener("click", function () {
        var open = !answer.hidden;
        answer.hidden = open;
        chevron.classList.toggle("rotate-180", !open);
      });
    });
  }

  function fullImageUrl(img) {
    var blob = (img.getAttribute("src") || "") + " " + (img.getAttribute("srcset") || img.getAttribute("srcSet") || "");
    var encoded = blob.match(/https%3A%2F%2Fd38ci6i1zrd77t[^&\s"']+/i);
    if (encoded) {
      try {
        return decodeURIComponent(encoded[0]);
      } catch (error) {
        return encoded[0];
      }
    }
    var plain = blob.match(/https:\/\/d38ci6i1zrd77t[^"'\s]+/);
    return plain ? plain[0] : img.getAttribute("src") || "";
  }

  function setupGallery() {
    var viewport = document.querySelector("[style*='touch-action:pan-y'], [style*='touch-action: pan-y']");
    if (!viewport) return;
    var track = viewport.querySelector(":scope > div");
    if (!track) return;
    var slides = Array.prototype.slice.call(track.children);
    if (slides.length < 3) return;
    var buttons = Array.prototype.slice.call(document.querySelectorAll("button[data-wd-image]"));
    var thumbs = buttons.filter(function (button) {
      return button.className.indexOf("h-14") !== -1;
    });
    var dots = buttons.filter(function (button) {
      return button.className.indexOf("rounded-full") !== -1;
    });
    var sources = thumbs.map(function (button) {
      var img = button.querySelector("img");
      return img ? fullImageUrl(img) : "";
    }).filter(Boolean);
    if (sources.length < 2) return;
    var index = 0;

    function sourceAt(offset) {
      return sources[(offset + sources.length) % sources.length];
    }

    function show(next) {
      index = (next + sources.length) % sources.length;
      var order = [sourceAt(index - 1), sourceAt(index), sourceAt(index + 1)];
      slides.forEach(function (slide, slideIndex) {
        var img = slide.querySelector("img");
        if (!img || !order[slideIndex]) return;
        img.removeAttribute("srcset");
        img.removeAttribute("srcSet");
        img.setAttribute("src", order[slideIndex]);
      });
      track.style.transform = "translateX(calc(-33.333333% + 0px))";
      buttons.forEach(function (button) {
        var number = Number(button.dataset.wdImage);
        var active = number === index + 1;
        button.setAttribute("aria-current", active ? "true" : "false");
        if (button.className.indexOf("rounded-full") !== -1) {
          button.classList.toggle("bg-slate-300", active);
          button.classList.toggle("bg-slate-500/70", !active);
        } else {
          button.classList.toggle("border-teal-600", active);
          button.classList.toggle("border-transparent", !active);
        }
      });
    }

    dots.concat(thumbs).forEach(function (button) {
      button.addEventListener("click", function () {
        var number = Number(button.dataset.wdImage);
        if (number) show(number - 1);
      });
    });

    var startX = 0;
    var tracking = false;
    viewport.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      tracking = true;
      startX = event.clientX;
    });
    viewport.addEventListener("pointerup", function (event) {
      if (!tracking) return;
      tracking = false;
      var delta = event.clientX - startX;
      if (Math.abs(delta) > 40) show(index + (delta < 0 ? 1 : -1));
    });
    viewport.addEventListener("pointercancel", function () {
      tracking = false;
    });
  }

  function setupForms() {
    document.querySelectorAll("form").forEach(function (form) {
      if (form.getAttribute("data-wd-survey-form") === "true") return;
      var email = form.querySelector("input[type='email']");
      if (!email) return;
      if (!email.getAttribute("aria-label") && !(email.id && form.querySelector('label[for="' + email.id + '"]'))) {
        email.setAttribute("aria-label", ui().emailLabel);
      }
      var prefilledChoice = form.querySelector("[data-wd-prefilled-choice]");
      if (prefilledChoice) email.addEventListener("input", function resetPrefilledChoice() {
        if (email.value.trim().toLowerCase() === email.defaultValue.trim().toLowerCase()) return;
        prefilledChoice.checked = false;
        email.removeEventListener("input", resetPrefilledChoice);
      });
      ensureHoneypot(form);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!email.checkValidity()) {
          email.reportValidity();
          return;
        }
        submitSignup(email.value, form, honeypotValue(form));
      });
    });
  }

  function setupSurvey() {
    if (window.location.pathname.replace(/\/$/, "") !== BASE + "/thank-you") return;
    if (document.querySelector("[data-wd-survey]")) return;
    var wrap = document.createElement("div");
    wrap.setAttribute("data-wd-survey", "");
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "wd-survey-title");
    wrap.lang = pageLocale();
    wrap.style.cssText = "position:fixed;inset:0;z-index:80;background:#4b5563;padding:16px;box-sizing:border-box;";
    var survey = ui();
    wrap.innerHTML =
      '<div style="display:flex;height:100%;width:min(1180px,100%);margin:0 auto;flex-direction:column;overflow:auto;border-radius:8px;background:#fff;color:#18181b;font-family:Geist,ui-sans-serif,system-ui,sans-serif">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #e4e4e7;padding:12px 16px">' +
      '<img alt="DIVEROID" src="' + OFFICIAL_WORDMARK + '" width="190" height="28" style="height:28px;width:auto">' +
      '<div style="display:flex;align-items:center;gap:12px;font-size:14px">' +
      '<button type="button" data-wd-survey-close aria-label="' + survey.closeLabel + '" style="border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer">×</button>' +
      "</div></div>" +
      '<div style="margin:auto;width:min(640px,100%);padding:32px 20px 48px">' +
      '<h2 id="wd-survey-title" style="font-size:22px;font-weight:500">' + survey.surveyTitle + '</h2>' +
      '<p style="margin-top:28px;color:#3f3f46;font-size:16px">' + survey.surveyBody + '</p>' +
      '<a data-wd-survey-ok href="' + OFFICIAL_SURVEY + '" style="display:inline-block;margin-top:22px;border-radius:6px;background:#12b981;color:#fff;padding:8px 16px;font-weight:600;text-decoration:none">' + (survey.surveyLink || "OK") + '</a>' +
      "</div></div>";
    document.body.appendChild(wrap);
    function closeSurvey() {
      var field = wrap.querySelector("textarea");
      if (field) field.value = "";
      wrap.remove();
    }
    wrap.querySelector("[data-wd-survey-close]").addEventListener("click", closeSurvey);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && document.body.contains(wrap)) closeSurvey();
    });
  }

  function setupReplies() {
    document.querySelectorAll("[data-wd-discussion-cta]").forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        go(BASE + "/discussions#ask");
      });
    });
  }

  function setupFrames() {
    window.addEventListener("message", function (event) {
      var data = event.data;
      if (!data || typeof data !== "object") return;
      var frame = null;
      var frames = document.querySelectorAll("iframe.custom-code-frame");
      for (var i = 0; i < frames.length; i += 1) {
        if (frames[i].contentWindow === event.source) {
          frame = frames[i];
          break;
        }
      }
      if (!frame) return;
      if (data.type === "prelaunch-custom-code-height") {
        var height = Number(data.height);
        if (!Number.isFinite(height)) return;
        var clamped = Math.min(5000, Math.max(1, height));
        var width = Number(data.width) || frame.clientWidth;
        var variable = "--custom-code-mobile-height";
        if (width >= 1024) variable = "--custom-code-desktop-height";
        else if (width >= 640) variable = "--custom-code-tablet-height";
        frame.style.setProperty(variable, clamped + "px");
        frame.style.height = clamped + "px";
      }
      if (data.type === "prelaunch-custom-code-anchor") {
        var top = Number(data.top);
        if (!Number.isFinite(top)) return;
        var rect = frame.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + rect.top + top, left: 0, behavior: "instant" });
      }
    });
  }

  setupAccordions();
  setupGallery();
  setupForms();
  setupSurvey();
  setupReplies();
  setupFrames();
})();
