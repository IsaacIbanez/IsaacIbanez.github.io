/**
 * Progressive enhancement only.
 *
 * The page is complete and usable without this file. Everything here adds a
 * layer on top of real HTML:
 *
 *   1. Hero terminal   types the commands of the opening session
 *   2. Reveal          fades blocks in as they enter the viewport
 *   3. Status bar      marks the current window, mobile chooser, local clock
 *   4. Lightbox        opens gallery photos in a <dialog>
 *   5. Copy button     copies the email address
 *
 * No dependencies, no globals, no inline styles in markup (the CSP forbids
 * them; styles set through the CSSOM, as done here, are allowed).
 */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ------------------------------------------------------------------------
     1. Hero terminal
     Each [data-step] holds a command line and its output. The command is
     typed, then the output appears. The first interaction skips to the end.
     ---------------------------------------------------------------------- */

  function initTerminal() {
    const terminal = $("[data-terminal]");
    if (!terminal) return;

    const steps = $$("[data-step]", terminal);
    const idle = $("[data-idle]", terminal);
    const cursor = $("[data-cursor]", terminal);

    const finish = () => {
      for (const step of steps) {
        const cmd = $("[data-cmd]", step);
        if (cmd.dataset.text) cmd.textContent = cmd.dataset.text;
        step.classList.remove("is-active");
        step.classList.add("is-typed");
      }
      if (idle && cursor) idle.append(cursor);
      terminal.classList.add("is-done");
    };

    if (reduceMotion.matches || !steps.length || !cursor) {
      finish();
      return;
    }

    let skipped = false;
    const skip = () => {
      skipped = true;
      finish();
    };
    const skipEvents = ["pointerdown", "keydown", "wheel", "touchstart"];
    for (const type of skipEvents) window.addEventListener(type, skip, { once: true, passive: true });

    (async () => {
      terminal.classList.add("is-running");

      for (const [number, step] of steps.entries()) {
        if (skipped) return;
        const line = $(".cmdline", step);
        const cmd = $("[data-cmd]", step);
        const text = cmd.textContent;

        cmd.dataset.text = text;
        cmd.textContent = "";
        line.append(cursor);
        step.classList.add("is-active");
        // The prompt waits a beat before the first keystroke, as a person would.
        await wait(number === 0 ? 800 : 380);

        for (const char of text) {
          if (skipped) return;
          cmd.textContent += char;
          await wait(45 + Math.random() * 70);
        }

        await wait(260);
        if (skipped) return;
        step.classList.add("is-typed");
        step.classList.remove("is-active");
        await wait(420);
      }

      if (skipped) return;
      idle.append(cursor);
      idle.classList.add("is-active");
      terminal.classList.add("is-done");
      for (const type of skipEvents) window.removeEventListener(type, skip);
    })();
  }

  /* ------------------------------------------------------------------------
     2. Reveal on scroll
     Only elements that start below the fold are hidden, so nothing that is
     visible on load flashes. Siblings arriving together are staggered.
     ---------------------------------------------------------------------- */

  function initReveal() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

    const pending = $$("[data-reveal]").filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    for (const el of pending) el.classList.add("is-pending");

    const observer = new IntersectionObserver(
      (entries) => {
        const arriving = entries.filter((entry) => entry.isIntersecting);
        arriving.forEach((entry, index) => {
          const el = entry.target;
          el.style.transitionDelay = `${Math.min(index, 4) * 90}ms`;
          el.classList.remove("is-pending");
          el.classList.add("is-revealed");
          el.addEventListener("transitionend", () => el.style.removeProperty("transition-delay"), { once: true });
          observer.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    for (const el of pending) observer.observe(el);
  }

  /* ------------------------------------------------------------------------
     3. Status bar
     ---------------------------------------------------------------------- */

  function initStatusBar() {
    const bar = $("[data-tmux]");
    if (!bar) return;

    const toggle = $("[data-tmux-toggle]", bar);
    const current = $("[data-tmux-current]", bar);
    const links = $$("[data-window-link]", bar);
    const list = $(".tmux__windows", bar);

    /* --- Current window (scroll spy) --- */
    const setCurrent = (id) => {
      for (const link of links) {
        const active = link.dataset.windowLink === id;
        if (active) {
          link.setAttribute("aria-current", "location");
          if (current) current.textContent = link.textContent.trim();
          // Keep the active window in view when the bar scrolls sideways.
          if (list.scrollWidth > list.clientWidth) {
            const target = link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2;
            list.scrollTo({ left: target, behavior: reduceMotion.matches ? "auto" : "smooth" });
          }
        } else {
          link.removeAttribute("aria-current");
        }
      }
    };

    if ("IntersectionObserver" in window) {
      // A window becomes current when it crosses a line 40% down the viewport.
      const spy = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
        },
        { rootMargin: "-40% 0px -60% 0px" },
      );
      for (const section of $$("[data-window]")) spy.observe(section);
    }

    /* --- Window chooser on small screens --- */
    if (toggle) {
      toggle.hidden = false;
      const close = (returnFocus = false) => {
        delete bar.dataset.open;
        toggle.setAttribute("aria-expanded", "false");
        if (returnFocus) toggle.focus();
      };
      toggle.addEventListener("click", () => {
        const open = bar.dataset.open === undefined;
        if (open) bar.dataset.open = "";
        else delete bar.dataset.open;
        toggle.setAttribute("aria-expanded", String(open));
      });
      list.addEventListener("click", (event) => {
        if (event.target.closest("a")) close();
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && bar.dataset.open !== undefined) close(true);
      });
      document.addEventListener("click", (event) => {
        if (bar.dataset.open !== undefined && !bar.contains(event.target)) close();
      });
    }

    /* --- Local clock: what time it is where Isaac is --- */
    const clock = $("[data-clock]", bar);
    if (clock) {
      try {
        const format = new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: clock.dataset.tz,
        });
        const tick = () => {
          clock.textContent = `${clock.dataset.city} ${format.format(new Date())}`;
        };
        tick();
        setInterval(tick, 20_000);
      } catch {
        /* Unknown time zone: keep the city name that is already there. */
      }
    }
  }

  /* ------------------------------------------------------------------------
     4. Lightbox
     Uses the native <dialog>: focus is trapped, Escape closes it and focus
     returns to the thumbnail, all handled by the browser.
     ---------------------------------------------------------------------- */

  function initLightbox() {
    const dialog = $("[data-lightbox]");
    const photos = $$("[data-photo]");
    if (!dialog || !photos.length || typeof dialog.showModal !== "function") return;

    const image = $("[data-lb-image]", dialog);
    const caption = $("[data-lb-caption]", dialog);
    const location = $("[data-lb-location]", dialog);
    const counter = $("[data-lb-index]", dialog);
    let index = 0;

    const show = (next) => {
      index = (next + photos.length) % photos.length;
      const link = photos[index];
      const thumb = $("img", link);
      image.src = link.href;
      image.alt = thumb ? thumb.alt : "";
      caption.textContent = link.dataset.caption || "";
      location.textContent = link.dataset.location || "";
      counter.textContent = String(index + 1);
      // Warm the cache for the neighbours so stepping feels instant.
      for (const offset of [1, -1]) {
        const neighbour = photos[(index + offset + photos.length) % photos.length];
        new Image().src = neighbour.href;
      }
    };

    photos.forEach((link, i) => {
      link.addEventListener("click", (event) => {
        // Let modified clicks (new tab, download) behave as usual.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        show(i);
        dialog.showModal();
      });
    });

    $("[data-lb-close]", dialog).addEventListener("click", () => dialog.close());
    $("[data-lb-prev]", dialog).addEventListener("click", () => show(index - 1));
    $("[data-lb-next]", dialog).addEventListener("click", () => show(index + 1));

    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") show(index - 1);
      if (event.key === "ArrowRight") show(index + 1);
    });

    // A click on the empty area around the photo closes the viewer.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target.classList.contains("lightbox__figure")) dialog.close();
    });

    // Horizontal swipe on touch screens.
    let startX = null;
    dialog.addEventListener("touchstart", (event) => {
      startX = event.changedTouches[0].clientX;
    }, { passive: true });
    dialog.addEventListener("touchend", (event) => {
      if (startX === null) return;
      const delta = event.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 48) show(index + (delta < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });

    // When the viewer closes, return to the photo that was last on screen.
    dialog.addEventListener("close", () => {
      image.removeAttribute("src");
      photos[index].focus({ preventScroll: false });
    });
  }

  /* ------------------------------------------------------------------------
     5. Copy button
     ---------------------------------------------------------------------- */

  function initCopy() {
    if (!navigator.clipboard) return;
    const status = $("[data-copy-status]");
    for (const button of $$("[data-copy]")) {
      const label = button.textContent;
      button.hidden = false;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(button.dataset.copy);
          button.textContent = button.dataset.copied;
          button.dataset.state = "done";
          if (status) status.textContent = `${button.dataset.copy}: ${button.dataset.copied}`;
          setTimeout(() => {
            button.textContent = label;
            delete button.dataset.state;
            if (status) status.textContent = "";
          }, 1800);
        } catch {
          /* Clipboard permission denied: the address is still selectable. */
        }
      });
    }
  }

  initTerminal();
  initReveal();
  initStatusBar();
  initLightbox();
  initCopy();
})();
