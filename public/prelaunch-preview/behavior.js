/* Preview behavior for the captured Prelaunch page.
   No network calls: nothing here creates a customer, reservation, or payment. */
(function () {
  var BASE = "/prelaunch-preview";
  var EMAIL_KEY = "wd-prelaunch-preview-email";

  function labelOf(node) {
    return (node.textContent || "").replace(/\s+/g, " ").trim();
  }

  function rememberEmail(value) {
    var email = (value || "").trim();
    if (!email) return;
    try {
      sessionStorage.setItem(EMAIL_KEY, email);
    } catch (error) {
      /* Storage can be blocked. The address is not sent anywhere. */
    }
  }

  function storedEmail() {
    try {
      return sessionStorage.getItem(EMAIL_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  function go(path) {
    var params = new URLSearchParams(window.location.search);
    params.delete("userEmail");
    params.delete("email");
    var query = params.toString();
    window.location.assign(path + (query ? "?" + query : ""));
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
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var email = form.querySelector("input[type='email']");
        if (email && !email.checkValidity()) {
          email.reportValidity();
          return;
        }
        if (email) rememberEmail(email.value);
        go(BASE + "/reservation");
      });
    });
  }

  function setupReservation() {
    if (window.location.pathname.replace(/\/$/, "") !== BASE + "/reservation") return;
    var email = document.querySelector("input[type='email']");
    var saved = storedEmail();
    if (email && saved && !email.value) email.value = saved;
    document.querySelectorAll("button").forEach(function (button) {
      var text = labelOf(button);
      if (text === "Reserve Now") {
        button.addEventListener("click", function (event) {
          event.preventDefault();
          if (email && !email.checkValidity()) {
            email.reportValidity();
            return;
          }
          if (email) rememberEmail(email.value);
          go(BASE + "/thank-you");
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
        var note = document.querySelector("[data-wd-preview-note]");
        var password = form.querySelector("input[type='password']");
        var username = form.querySelector("input[type='text']");
        if ((username && !username.value.trim()) || (password && !password.value)) {
          if (note) {
            note.hidden = false;
            note.textContent = "Enter a username and password. This preview still does not send them.";
          }
          return;
        }
        if (password) password.value = "";
        if (note) {
          note.hidden = false;
          note.textContent = "This preview does not create an account or send what you type.";
        }
      });
    });
    document.querySelectorAll("[data-wd-no-account]").forEach(function (node) {
      node.addEventListener("click", function (event) {
        event.preventDefault();
        var note = document.querySelector("[data-wd-preview-note]");
        if (note) {
          note.hidden = false;
          note.focus();
        }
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
      '<img alt="Prelaunch" src="https://www.prelaunch.com/app-assets/logo.svg" style="height:32px;width:auto">' +
      '<div style="display:flex;align-items:center;gap:12px;font-size:14px">' +
      '<a href="' + BASE + '/sign-in" style="color:#3f3f46;text-decoration:none">Become a creator</a>' +
      '<a href="' + BASE + '/sign-in" style="border-radius:999px;background:#12b981;color:#fff;padding:6px 12px;text-decoration:none">Get Started for free</a>' +
      '<a href="' + BASE + '/sign-in" style="color:#18181b;text-decoration:none">Login</a>' +
      '<button type="button" data-wd-survey-close aria-label="Close" style="border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer">×</button>' +
      "</div></div>" +
      '<form data-wd-survey-form="true" style="margin:auto;width:min(640px,100%);padding:32px 20px 48px">' +
      '<h2 id="wd-survey-title" style="font-size:22px;font-weight:500">1&nbsp;&nbsp;Why did you reserve WatchDive?*</h2>' +
      '<textarea aria-label="Why did you reserve WatchDive?" style="display:block;width:100%;margin-top:28px;border:0;border-bottom:1px solid #18181b;resize:vertical;min-height:48px;font:inherit" placeholder="Type your answer here..."></textarea>' +
      '<p style="margin:8px 0 0;color:#71717a;font-size:13px">Shift ⇧ + Enter ↵ to make a line break</p>' +
      '<button type="button" data-wd-survey-ok style="margin-top:22px;border:0;border-radius:6px;background:#12b981;color:#fff;padding:8px 16px;font-weight:600;cursor:pointer">OK</button>' +
      '<p style="margin-top:16px;color:#52525b;font-size:13px">This preview does not save or send your answer.</p>' +
      "</form></div>";
    document.body.appendChild(wrap);
    function closeSurvey() {
      var field = wrap.querySelector("textarea");
      if (field) field.value = "";
      wrap.remove();
    }
    wrap.querySelector("[data-wd-survey-close]").addEventListener("click", closeSurvey);
    wrap.querySelector("[data-wd-survey-ok]").addEventListener("click", function (event) {
      event.preventDefault();
      closeSurvey();
    });
    wrap.querySelector("form").addEventListener("submit", function (event) {
      event.preventDefault();
      closeSurvey();
    });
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
          window.location.assign(text === "Reply" ? BASE + "/sign-in" : BASE + "/discussions");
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
