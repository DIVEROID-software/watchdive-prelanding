/* Preview behavior for the captured Prelaunch page.
   Email signup uses the WatchDive waitlist service once. Survey, comments, and
   login navigate to the official Prelaunch pages. This file does not call
   Stripe, the Prelaunch reservation API, Cognito, Notion, or an analytics pixel.
   The captured project has isConceptScreening false, so Prelaunch sends a
   successful email to /reservation?userEmail=... . This copy uses the same
   local screen and does not put the address in the URL. */
(function () {
  var BASE = "/prelaunch-preview";
  var SIGNUP_URL = "/api/prelaunch-preview/signup";
  var POLL_URL = "/api/prelaunch-preview/poll";
  var OFFICIAL_SIGN_IN = "https://www.prelaunch.com/dashboard/sign-in?redirectURL=%2Fprojects%2Fwatchdive-watchdive-turn-your-smartwatch-into-a-dive-computer";
  var OFFICIAL_DISCUSSION_SIGN_IN = "https://www.prelaunch.com/dashboard/sign-in?redirectURL=https%3A%2F%2Fwww.prelaunch.com%2Fprojects%2Fwatchdive-watchdive-turn-your-smartwatch-into-a-dive-computer%2Fdiscussions";
  var OFFICIAL_DISCUSSIONS = "https://www.prelaunch.com/projects/watchdive-watchdive-turn-your-smartwatch-into-a-dive-computer/discussions";
  var OFFICIAL_REGISTER = "https://www.prelaunch.com/auth/redirect?action=register&redirectURL=%2Fprojects%2Fwatchdive-watchdive-turn-your-smartwatch-into-a-dive-computer%2Fdiscussions&role=creator";
  var OFFICIAL_SURVEY = "https://form.typeform.com/to/e3bObCO3";
  var OFFICIAL_WORDMARK = "/brand/reservation/diveroid-wordmark-color-transparent.png";
  var ERROR_MESSAGE = "Something went wrong. Please try again.";
  var VERIFIED_MESSAGE = "You're signed up for WatchDive launch updates.";
  var EXPIRED_MESSAGE = "This confirmation check expired. Submit the email again.";
  var SAVING_MESSAGE = "Saving…";

  function labelOf(node) {
    return (node.textContent || "").replace(/\s+/g, " ").trim();
  }

  function go(path, offerEmail) {
    var params = new URLSearchParams(window.location.search);
    params.delete("userEmail");
    params.delete("email");
    var query = params.toString();
    var hash = /userEmail|email=/i.test(window.location.hash) ? "" : window.location.hash;
    var current = window.location.pathname + (query ? "?" + query : "") + hash;
    if (window.location.pathname + window.location.search + window.location.hash !== current) {
      history.replaceState(null, "", current);
    }
    var destination = path + (query ? "?" + query : "");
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
        body: JSON.stringify({ handle: handle }),
      })
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          if (!data || stopped) return;
          if (data.status === "verified") {
            showStatus(anchor, data.message || VERIFIED_MESSAGE);
            stop();
            return;
          }
          if (data.status === "expired") {
            showStatus(anchor, data.message || EXPIRED_MESSAGE);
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
    showStatus(anchor, SAVING_MESSAGE);
    var source = placement();
    var measurement = window.watchDivePreviewMeasurement;
    var payload = {
      email: email.trim(),
      placement: source,
      honeypot: honeypot || "",
      attribution: attribution(),
      measurementConsent: false,
    };
    try {
      if (measurement && typeof measurement.signupContext === "function") {
        var extra = measurement.signupContext();
        if (extra && typeof extra === "object") payload = { ...payload, ...extra };
      }
    } catch { /* Optional measurement must not interrupt registration. */ }
    fetch(SIGNUP_URL, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (response) {
        return response.json().then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        var data = result.data || {};
        if (result.ok && data.status === "pending" && measurement && typeof measurement.pending === "function" && !honeypot) {
          try { measurement.pending(data.handle, payload, source); } catch { /* Continue to the offer. */ }
        }
        if (result.ok && (data.status === "pending" || data.status === "already_verified")) {
          if (placement() === "hero") {
            var field = anchor.querySelector ? anchor.querySelector("input[type='email']") : null;
            if (field) field.value = "";
            go(BASE + "/reservation", email.trim());
            return;
          }
          showStatus(anchor, data.message || VERIFIED_MESSAGE);
          if (data.status === "pending" && data.handle) watchConfirmation(data.handle, anchor);
          return;
        }
        if (data.status === "invalid" || data.status === "closed") {
          showStatus(anchor, data.message || ERROR_MESSAGE);
          return;
        }
        showStatus(anchor, data.message || ERROR_MESSAGE);
      })
      .catch(function () {
        showStatus(anchor, ERROR_MESSAGE);
      })
      .then(function () {
        anchor.removeAttribute("data-wd-busy");
      });
  }

  function honeypotValue(form) {
    var field = form.querySelector("[data-wd-hp]");
    return field ? field.value : "";
  }

  function ensureHoneypot(form) {
    if (form.querySelector("[data-wd-hp]")) return;
    var input = document.createElement("input");
    input.type = "text";
    input.setAttribute("data-wd-hp", "");
    input.tabIndex = -1;
    input.autocomplete = "off";
    input.setAttribute("aria-hidden", "true");
    input.style.cssText = "position:absolute;left:-9999px;top:-9999px;height:0;width:0;opacity:0";
    form.appendChild(input);
  }

  function setupMenu() {
    var button = document.querySelector("header button[aria-label='Open menu'], header button[aria-label='Close menu']");
    if (!button) return;
    var header = button.closest("header");
    if (!header) return;
    var panel = document.createElement("div");
    panel.setAttribute("data-wd-menu", "");
    panel.hidden = true;
    panel.className = "md:hidden border-t bg-white px-6 py-4";
    var compact = !header.textContent.includes("Become a creator");
    if (compact) {
      panel.innerHTML =
        '<div class="space-y-2"><a href="' +
        BASE +
        '/sign-in" class="block rounded-md border border-zinc-300 px-3 py-2 text-center text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors">Login</a></div>';
    } else {
      panel.innerHTML =
        '<div class="space-y-2">' +
        '<a href="' +
        BASE +
        '/sign-in" class="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors">Become a creator</a>' +
        '<a href="' +
        BASE +
        '/sign-in" class="block rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-white hover:bg-primary/90 transition-colors">Get Started for free</a>' +
        '<a href="' +
        BASE +
        '/sign-in" class="block rounded-md border border-zinc-300 px-3 py-2 text-center text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors">Login</a>' +
        "</div>";
    }
    header.appendChild(panel);
    var bars = button.querySelectorAll("span.absolute");
    button.addEventListener("click", function () {
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", open ? "false" : "true");
      button.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      panel.hidden = open;
      if (bars.length >= 3) {
        bars[0].classList.toggle("top-1.5", !open);
        bars[0].classList.toggle("rotate-45", !open);
        bars[1].classList.toggle("opacity-0", !open);
        bars[2].classList.toggle("top-1.5", !open);
        bars[2].classList.toggle("-rotate-45", !open);
      }
    });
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
    var buttons = Array.prototype.slice.call(document.querySelectorAll("button[aria-label^='View image']"));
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
        var number = Number((button.getAttribute("aria-label") || "").replace(/\D/g, ""));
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
        var number = Number((button.getAttribute("aria-label") || "").replace(/\D/g, ""));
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
      if (form.getAttribute("data-wd-signin") === "true") return;
      if (form.getAttribute("data-wd-survey-form") === "true") return;
      var email = form.querySelector("input[type='email']");
      if (!email) return;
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

  function setupReservation() {
    if (window.location.pathname.replace(/\/$/, "") !== BASE + "/reservation") return;
    var email = document.querySelector("input[type='email']");
    document.querySelectorAll("button").forEach(function (button) {
      var text = labelOf(button);
      if (text === "Reserve Now") {
        button.addEventListener("click", function (event) {
          event.preventDefault();
          if (!email || !email.checkValidity() || !email.value.trim()) {
            if (email) email.reportValidity();
            showStatus(button, "Enter a valid email address.");
            return;
          }
          submitSignup(email.value, button, "");
        });
      }
      if (text.indexOf("No thanks") === 0) {
        button.addEventListener("click", function (event) {
          event.preventDefault();
          go(BASE + "/thank-you");
        });
      }
    });
  }

  function setupSignIn() {
    document.querySelectorAll("[data-wd-signin='true']").forEach(function (form) {
      form.noValidate = true;
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var password = form.querySelector("input[type='password']");
        if (password) password.value = "";
        window.location.assign(OFFICIAL_SIGN_IN);
      });
    });
    document.querySelectorAll("[data-wd-no-account]").forEach(function (node) {
      node.addEventListener("click", function (event) {
        event.preventDefault();
        window.location.assign(OFFICIAL_SIGN_IN);
      });
    });
  }

  function setupColors() {
    if (window.location.pathname.replace(/\/$/, "") !== BASE + "/reservation") return;
    var buttons = Array.prototype.filter.call(document.querySelectorAll("button"), function (button) {
      return button.querySelector("img[alt='Black'], img[alt='White']");
    });
    if (!buttons.length) return;
    var hero = document.querySelector("img[alt^='WatchDive']");
    var selected = ["border-primary", "bg-primary/5", "text-primary"];
    var idle = ["border-zinc-200", "text-zinc-700", "hover:border-zinc-400"];

    function imageId(img) {
      var blob = (img.getAttribute("src") || "") + " " + (img.getAttribute("srcset") || img.getAttribute("srcSet") || "");
      var match = blob.match(/image(?:%2F|\/)([0-9a-f-]{36})/i);
      return match ? match[1] : "";
    }

    function select(button) {
      var thumb = button.querySelector("img");
      var name = thumb ? thumb.getAttribute("alt") || "" : "";
      buttons.forEach(function (other) {
        var on = other === button;
        selected.forEach(function (token) {
          other.classList.toggle(token, on);
        });
        idle.forEach(function (token) {
          other.classList.toggle(token, !on);
        });
      });
      document.querySelectorAll("span.text-zinc-900").forEach(function (span) {
        if (span.textContent === "Black" || span.textContent === "White") span.textContent = name;
      });
      var id = thumb ? imageId(thumb) : "";
      if (!hero || !id) return;
      ["src", "srcset", "srcSet"].forEach(function (attr) {
        var value = hero.getAttribute(attr);
        if (!value) return;
        hero.setAttribute(attr, value.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, id));
      });
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        select(button);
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
    wrap.style.cssText = "position:fixed;inset:0;z-index:80;background:#4b5563;padding:16px;box-sizing:border-box;";
    wrap.innerHTML =
      '<div style="display:flex;height:100%;width:min(1180px,100%);margin:0 auto;flex-direction:column;overflow:auto;border-radius:8px;background:#fff;color:#18181b;font-family:Geist,ui-sans-serif,system-ui,sans-serif">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #e4e4e7;padding:12px 16px">' +
      '<img alt="DIVEROID" src="' + OFFICIAL_WORDMARK + '" width="217" height="32" style="height:32px;width:auto">' +
      '<div style="display:flex;align-items:center;gap:12px;font-size:14px">' +
      '<a href="' + OFFICIAL_REGISTER + '" style="color:#3f3f46;text-decoration:none">Become a creator</a>' +
      '<a href="' + OFFICIAL_REGISTER + '" style="border-radius:999px;background:#12b981;color:#fff;padding:6px 12px;text-decoration:none">Get Started for free</a>' +
      '<a href="' + OFFICIAL_SIGN_IN + '" style="color:#18181b;text-decoration:none">Login</a>' +
      '<button type="button" data-wd-survey-close aria-label="Close" style="border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer">×</button>' +
      "</div></div>" +
      '<div style="margin:auto;width:min(640px,100%);padding:32px 20px 48px">' +
      '<h2 id="wd-survey-title" style="font-size:22px;font-weight:500">1&nbsp;&nbsp;Why did you reserve WatchDive?*</h2>' +
      '<p style="margin-top:28px;color:#3f3f46;font-size:16px">The official survey opens on the next page. This page does not save your answer.</p>' +
      '<a data-wd-survey-ok href="' + OFFICIAL_SURVEY + '" style="display:inline-block;margin-top:22px;border-radius:6px;background:#12b981;color:#fff;padding:8px 16px;font-weight:600;text-decoration:none">OK</a>' +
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
    document.querySelectorAll("button").forEach(function (button) {
      var text = labelOf(button);
      if (text === "Reply" || text === "Let Us Know") {
        button.addEventListener("click", function (event) {
          event.preventDefault();
          window.location.assign(text === "Reply" ? OFFICIAL_DISCUSSION_SIGN_IN : OFFICIAL_DISCUSSIONS);
        });
      }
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

  setupMenu();
  setupAccordions();
  setupGallery();
  setupForms();
  setupReservation();
  setupSignIn();
  setupColors();
  setupSurvey();
  setupReplies();
  setupFrames();
})();
