/* Velvet & Bitter — Multi-Page Theme Persistence, Cocktail Flight Builder & Salon Reservation */
(function () {
  "use strict";

  var THEME_KEY = "vb_theme_v1";
  var FLIGHT_KEY = "vb_flight_v1";
  var VALID_THEMES = ["mahogany-noir", "champagne-parlor", "absinthe-salon"];
  var isStandalone = document.body.getAttribute("data-standalone") === "true";

  function getTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (VALID_THEMES.indexOf(saved) !== -1) return saved;
    } catch (e) {}
    return "mahogany-noir";
  }

  function applyTheme(theme) {
    if (VALID_THEMES.indexOf(theme) === -1) theme = "mahogany-noir";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-theme-choice") === theme ? "true" : "false");
    });
  }

  function switchStandaloneView(viewName) {
    if (!isStandalone) return;
    document.querySelectorAll(".standalone-view").forEach(function (v) {
      v.hidden = v.getAttribute("data-view-panel") !== viewName;
    });
    document.querySelectorAll("[data-standalone-view]").forEach(function (el) {
      var active = el.getAttribute("data-standalone-view") === viewName;
      if (active) {
        el.setAttribute("aria-current", "page");
        el.classList.add("is-active");
      } else {
        el.removeAttribute("aria-current");
        el.classList.remove("is-active");
      }
    });
    if (viewName === "reserve") hydrateReserveFromStorage();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function initDrawer() {
    var openBtn = document.getElementById("menu-open-btn");
    var closeBtn = document.getElementById("menu-close-btn");
    var drawer = document.getElementById("mobile-drawer");
    if (!openBtn || !drawer) return;

    function close() {
      drawer.hidden = true;
      openBtn.setAttribute("aria-expanded", "false");
    }

    openBtn.addEventListener("click", function () {
      drawer.hidden = false;
      openBtn.setAttribute("aria-expanded", "true");
      if (closeBtn) closeBtn.focus();
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        close();
        openBtn.focus();
      });
    }
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", close);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) {
        close();
        openBtn.focus();
      }
    });
  }

  /* ---------- Menu: Pour Catalog & Interactive Tasting Flight Builder ---------- */
  var POURS = {
    ember: { name: "Smoked Fig Old Fashioned", abv: 31, price: 19, cat: "spirit" },
    vesper: { name: "Cedar & Bergamot Martini", abv: 28, price: 18, cat: "spirit" },
    chartreuse: { name: "Thyme & Green Chartreuse Coupe", abv: 21, price: 18, cat: "botanical" },
    verbena: { name: "Lemon Verbena Highball", abv: 13, price: 16, cat: "botanical" },
    gentian: { name: "Gentian & Blood Orange Spritz (0.0%)", abv: 0, price: 13, cat: "zero" },
    hinoki: { name: "Hinoki & Smoked Tea Tonic (0.0%)", abv: 0, price: 13, cat: "zero" }
  };

  var SNACKS = {
    olives: { name: "Castelvetrano Olives & Smoked Almonds", price: 12 },
    ricotta: { name: "Whipped Ricotta & Sourdough Crostini", price: 16 },
    anchovies: { name: "Cantabrian Anchovies & Cultured Butter", price: 21 },
    truffles: { name: "Dark Chocolate & Amaro Truffles", price: 14 }
  };

  var flightState = {
    selected: ["verbena", "chartreuse"],
    guests: 2,
    snacks: []
  };

  function fmtUSD(n) {
    return "$" + n.toFixed(2);
  }

  function computeFlight() {
    // Sort pours lightest -> deepest ABV for genuine bartender tasting progression
    var ordered = flightState.selected
      .filter(function (k) { return !!POURS[k]; })
      .map(function (k) { return { key: k, data: POURS[k] }; })
      .sort(function (a, b) { return a.data.abv - b.data.abv; });

    var pourSub = 0;
    var abvSum = 0;
    ordered.forEach(function (item) {
      pourSub += item.data.price;
      abvSum += item.data.abv;
    });

    var avgAbv = ordered.length ? (abvSum / ordered.length).toFixed(1) : "0.0";
    var flightDisc = ordered.length >= 3 ? +(pourSub * 0.12).toFixed(2) : 0;

    var snackSub = 0;
    var snackNames = [];
    flightState.snacks.forEach(function (k) {
      if (SNACKS[k]) {
        snackSub += SNACKS[k].price;
        snackNames.push(SNACKS[k].name);
      }
    });

    var total = +(pourSub - flightDisc + snackSub).toFixed(2);
    var perGuest = flightState.guests > 0 ? +(total / flightState.guests).toFixed(2) : total;

    return {
      ordered: ordered,
      avgAbv: avgAbv,
      pourSub: pourSub,
      flightDisc: flightDisc,
      snackSub: snackSub,
      snackNames: snackNames,
      guests: flightState.guests,
      total: total,
      perGuest: perGuest
    };
  }

  function renderFlight() {
    var totalEl = document.getElementById("flight-total-val");
    if (!totalEl) return;
    var res = computeFlight();

    document.querySelectorAll("[data-toggle-pour]").forEach(function (btn) {
      var key = btn.getAttribute("data-toggle-pour");
      var inFlight = flightState.selected.indexOf(key) !== -1;
      btn.setAttribute("aria-pressed", inFlight ? "true" : "false");
      btn.textContent = inFlight ? "Selected in Flight ✓" : "+ Add to Tasting Flight";
      var card = btn.closest(".pour-card");
      if (card) card.classList.toggle("is-selected", inFlight);
    });

    document.getElementById("flight-guests-val").textContent =
      res.guests + (res.guests === 1 ? " Guest" : " Guests");

    var list = document.getElementById("flight-progression-list");
    list.innerHTML = "";
    if (res.ordered.length === 0) {
      var empty = document.createElement("li");
      empty.textContent = "Select pours above to build tasting order";
      list.appendChild(empty);
    } else {
      res.ordered.forEach(function (item, idx) {
        var li = document.createElement("li");
        var s1 = document.createElement("span");
        s1.textContent = (idx + 1) + ". " + item.data.name + " (" + item.data.abv + "% ABV)";
        var s2 = document.createElement("strong");
        s2.textContent = fmtUSD(item.data.price);
        li.appendChild(s1);
        li.appendChild(s2);
        list.appendChild(li);
      });
    }

    res.snackNames.forEach(function (sn, i) {
      var key = flightState.snacks[i];
      var li = document.createElement("li");
      li.innerHTML = "<span>Snack: " + sn + "</span><strong>+" + fmtUSD(SNACKS[key].price) + "</strong>";
      list.appendChild(li);
    });

    if (res.flightDisc > 0) {
      var dLi = document.createElement("li");
      dLi.innerHTML = "<span>3+ Pour Flight Savings (-12%)</span><strong>-" + fmtUSD(res.flightDisc) + "</strong>";
      list.appendChild(dLi);
    }

    var noteEl = document.getElementById("flight-discount-note");
    noteEl.textContent = res.flightDisc > 0
      ? "Tasting Flight Bundle Active: 12% off pours (Save " + fmtUSD(res.flightDisc) + ")"
      : "Select 3+ pours to unlock 12% Tasting Flight savings";

    totalEl.textContent = fmtUSD(res.total);
    document.getElementById("flight-abv-chip").textContent = "Avg ABV: " + res.avgAbv + "%";
    document.getElementById("flight-perguest-chip").textContent = "Est. " + fmtUSD(res.perGuest) + " / guest";
    document.getElementById("flight-count-chip").textContent = res.ordered.length + " Pours Ordered";
  }

  function initMenuAndFlight() {
    if (!document.getElementById("flight-total-val")) return;

    document.querySelectorAll("[data-pour-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-pour-filter");
        document.querySelectorAll("[data-pour-filter]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        document.querySelectorAll("[data-pour-cat]").forEach(function (card) {
          card.hidden = cat !== "all" && card.getAttribute("data-pour-cat") !== cat;
        });
      });
    });

    document.querySelectorAll("[data-toggle-pour]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-toggle-pour");
        var idx = flightState.selected.indexOf(key);
        if (idx !== -1) {
          flightState.selected.splice(idx, 1);
        } else {
          flightState.selected.push(key);
        }
        renderFlight();
      });
    });

    document.querySelectorAll("[data-flight-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var preset = btn.getAttribute("data-flight-preset");
        if (preset === "spirit") flightState.selected = ["verbena", "vesper", "ember"];
        if (preset === "botanical") flightState.selected = ["gentian", "verbena", "chartreuse"];
        if (preset === "zero") flightState.selected = ["gentian", "hinoki"];
        renderFlight();
      });
    });

    document.getElementById("flight-guests-minus").addEventListener("click", function () {
      if (flightState.guests > 1) {
        flightState.guests -= 1;
        renderFlight();
      }
    });
    document.getElementById("flight-guests-plus").addEventListener("click", function () {
      if (flightState.guests < 8) {
        flightState.guests += 1;
        renderFlight();
      }
    });

    document.querySelectorAll("[data-snack-chk]").forEach(function (chk) {
      chk.addEventListener("change", function () {
        var list = [];
        document.querySelectorAll("[data-snack-chk]:checked").forEach(function (c) {
          list.push(c.getAttribute("data-snack-chk"));
        });
        flightState.snacks = list;
        renderFlight();
      });
    });

    document.getElementById("carry-flight-btn").addEventListener("click", function () {
      var res = computeFlight();
      var payload = {
        pours: res.ordered.map(function (o) { return o.data.name; }),
        avgAbv: res.avgAbv,
        guests: res.guests,
        snacks: res.snackNames,
        total: res.total
      };
      try {
        localStorage.setItem(FLIGHT_KEY, JSON.stringify(payload));
      } catch (e) {}
      if (isStandalone) {
        switchStandaloneView("reserve");
      } else {
        window.location.href = "reserve.html";
      }
    });

    renderFlight();
  }

  /* ---------- Reserve: Hydrate Flight & Seating Form ---------- */
  var selectedZone = "Velvet Listening Booth (2-6 Guests)";

  function hydrateReserveFromStorage() {
    var banner = document.getElementById("carried-flight-banner");
    var textEl = document.getElementById("carried-flight-text");
    var partyEl = document.getElementById("res-party");
    var notesEl = document.getElementById("res-notes");
    if (!banner || !textEl) return;

    var raw = null;
    try {
      raw = localStorage.getItem(FLIGHT_KEY);
    } catch (e) {}
    if (!raw) {
      banner.hidden = true;
      return;
    }

    try {
      var data = JSON.parse(raw);
      var pourStr = data.pours && data.pours.length ? data.pours.join(" → ") : "Custom Pours";
      var snackStr = data.snacks && data.snacks.length ? " · Snacks: " + data.snacks.join(", ") : "";
      textEl.textContent =
        "Tasting Progression (" + data.guests + " guests, avg " + data.avgAbv + "% ABV): " +
        pourStr + snackStr + " — Est. Tab " + fmtUSD(data.total);
      banner.hidden = false;
      if (partyEl && data.guests) partyEl.value = String(data.guests);
      if (notesEl && !notesEl.value.trim()) {
        notesEl.value = "Carried Flight: " + pourStr + snackStr + " (Est. Tab " + fmtUSD(data.total) + ").";
      }
    } catch (e) {
      banner.hidden = true;
    }
  }

  function initReserve() {
    var form = document.getElementById("lounge-reserve-form");
    if (!form) return;

    hydrateReserveFromStorage();

    document.querySelectorAll("[data-zone-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedZone = btn.getAttribute("data-zone-choice");
        document.querySelectorAll("[data-zone-choice]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
      });
    });

    var clearBtn = document.getElementById("clear-flight-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        try {
          localStorage.removeItem(FLIGHT_KEY);
        } catch (e) {}
        var banner = document.getElementById("carried-flight-banner");
        if (banner) banner.hidden = true;
      });
    }

    var status = document.getElementById("reserve-status");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = document.getElementById("res-name").value.trim();
      var email = document.getElementById("res-email").value.trim();
      var date = document.getElementById("res-date").value.trim();
      var slot = document.getElementById("res-slot").value;
      var party = document.getElementById("res-party").value;

      if (!name || !email || email.indexOf("@") === -1 || !date) {
        status.hidden = false;
        status.className = "form-status is-error";
        status.textContent = "Please complete your name, a valid email address, and evening date to hold your table.";
        return;
      }

      var code = "VB-" + (3000 + ((name.length * 149 + email.length * 67 + date.length * 83) % 6000));
      status.hidden = false;
      status.className = "form-status is-success";
      status.textContent =
        "Reservation " + code + " confirmed for " + name + " (" + party + " guests · " +
        selectedZone + " on " + date + " at " + slot + "). Confirmation sent to " + email + ".";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(getTheme());
    document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-theme-choice"));
      });
    });

    if (isStandalone) {
      document.querySelectorAll("[data-standalone-view]").forEach(function (el) {
        el.addEventListener("click", function (ev) {
          ev.preventDefault();
          switchStandaloneView(el.getAttribute("data-standalone-view"));
        });
      });
    }

    initDrawer();
    initMenuAndFlight();
    initReserve();
  });
})();
