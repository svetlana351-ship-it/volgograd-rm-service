(function () {
  "use strict";

  /* ---------- линза «рентген»: следует за мышью ---------- */
  var media = document.querySelector("[data-media]");
  if (media) {
    var lensLabel = document.querySelector("[data-lens-label]");
    var faultZone = document.querySelector("[data-fault-zone]");
    var faultText = document.querySelector("[data-fault-text]");
    var hotspots = Array.prototype.slice.call(media.querySelectorAll("[data-hot]"));
    var zones = [
      { label: "Двигатель", short: "Двигатель", fault: "трещина ГБЦ, задиры в цилиндрах, пробитая прокладка", ix: 370, iy: 320 },
      { label: "Тормоза", short: "Тормоза", fault: "износ диска, глубокий буртик, трещины от перегрева", ix: 485, iy: 500 },
      { label: "Ходовая", short: "Ходовая", fault: "люфт ступицы, износ подшипника, разбитые сайлентблоки", ix: 880, iy: 470 }
    ];
    var IMG_W = 1162, IMG_H = 720, POS_X = 0.62, POS_Y = 0.45;
    var view = { s: 1, ox: 0, oy: 0, w: 1, h: 1 };
    var current = -1, timer = null, userTouched = false, raf = 0;
    var pos = { x: 20, y: 42 };
    var target = { x: 20, y: 42 };
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function measure() {
      var r = media.getBoundingClientRect();
      var s = Math.max(r.width / IMG_W, r.height / IMG_H);
      view = { s: s, ox: (r.width - IMG_W * s) * POS_X, oy: (r.height - IMG_H * s) * POS_Y, w: r.width, h: r.height };
    }
    function toPct(ix, iy) {
      return {
        x: clamp(((ix * view.s + view.ox) / view.w) * 100, 12, 80),
        y: clamp(((iy * view.s + view.oy) / view.h) * 100, 24, 66)
      };
    }

    function apply() {
      media.style.setProperty("--lx", pos.x.toFixed(2) + "%");
      media.style.setProperty("--ly", pos.y.toFixed(2) + "%");
    }
    function frame() {
      pos.x += (target.x - pos.x) * 0.2;
      pos.y += (target.y - pos.y) * 0.2;
      apply();
      if (Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.06) {
        raf = requestAnimationFrame(frame);
      } else {
        pos.x = target.x; pos.y = target.y; apply(); raf = 0;
      }
    }
    function go(x, y) {
      target.x = x; target.y = y;
      if (reduce) { pos.x = x; pos.y = y; apply(); return; }
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function paint(i) {
      var z = zones[i];
      if (!z || current === i) return;
      current = i;
      if (lensLabel) lensLabel.textContent = z.label;
      if (faultZone) faultZone.textContent = z.short;
      if (faultText) faultText.textContent = z.fault;
      hotspots.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); });
    }
    function show(i) {
      paint(i);
      var p = toPct(zones[i].ix, zones[i].iy);
      go(p.x, p.y);
    }
    function zoneAt(ix, iy) {
      if (iy < 360) return ix < 620 ? 0 : 2;
      return ix < 590 ? 1 : 2;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      if (reduce || userTouched) return;
      stop();
      timer = setInterval(function () { show((current + 1) % zones.length); }, 4600);
    }

    function moveTo(e) {
      var r = media.getBoundingClientRect();
      var x = clamp(((e.clientX - r.left) / r.width) * 100, 12, 80);
      var y = clamp(((e.clientY - r.top) / r.height) * 100, 24, 66);
      go(x, y);
      paint(zoneAt((e.clientX - r.left - view.ox) / view.s, (e.clientY - r.top - view.oy) / view.s));
    }

    media.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      if (e.target.closest && e.target.closest("[data-hot]")) return;
      userTouched = true;
      stop();
      moveTo(e);
    });
    media.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("[data-hot]")) return;
      userTouched = true;
      stop();
      moveTo(e);
    });
    media.addEventListener("focusin", function () { userTouched = true; stop(); });
    hotspots.forEach(function (b, k) {
      b.addEventListener("click", function () { userTouched = true; stop(); show(k); });
      b.addEventListener("pointerenter", function () { userTouched = true; stop(); show(k); });
    });

    measure();
    var first = toPct(zones[0].ix, zones[0].iy);
    pos.x = target.x = first.x;
    pos.y = target.y = first.y;
    apply();
    paint(0);
    start();

    window.addEventListener("resize", function () {
      measure();
      if (!userTouched) show(Math.max(current, 0));
    });
  }

  /* ---------- «сколько у вас времени» ---------- */
  var timerBox = document.querySelector("[data-timer]");
  if (timerBox) {
    var data = {
      "2": {
        big: "02:00",
        what: "Диагностика, масло, колодки, ступичный подшипник.",
        quote: "«Поднял, посмотрели, заказали, поменяли. Все в течение час».",
        cite: "Константин Гуценко, 16.06.2025"
      },
      day: {
        big: "08:00",
        what: "Радиатор, теплообменник, помпа, ШРУС, тормозные диски.",
        quote: "«Меньше чем через сутки забрали отремонтированную машину».",
        cite: "Wad, 15.09.2025"
      },
      "2d": {
        big: "48:00",
        what: "Замена двигателя, капитальный ремонт, ГБЦ.",
        quote: "«Сделали капитальный ремонт ДВС за два дня».",
        cite: "Георгий, 01.10.2023"
      }
    };
    var btns = Array.prototype.slice.call(timerBox.querySelectorAll("[data-time]"));
    var big = timerBox.querySelector("[data-time-big]");
    var what = timerBox.querySelector("[data-time-what]");
    var quote = timerBox.querySelector("[data-time-quote]");
    var cite = timerBox.querySelector("[data-time-cite]");

    function showTime(key) {
      var d = data[key];
      if (!d) return;
      big.textContent = d.big;
      what.textContent = d.what;
      quote.textContent = d.quote;
      cite.textContent = d.cite;
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-time") === key)); });
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () { showTime(b.getAttribute("data-time")); });
    });
    showTime("2");
  }

  /* ---------- кадры: колода (по мотивам VS-42) ---------- */
  var deck = document.querySelector("[data-deck]");
  if (deck) {
    var deckScene = deck.querySelector("[data-scene]");
    var deckWorks = [
      { num: "01", title: "ГБЦ: снимаем и показываем", src: "assets/engine.webp", alt: "Снятая головка блока цилиндров на верстаке" },
      { num: "02", title: "Бокс на Ленина, 59", src: "assets/box.webp", alt: "Бокс автосервиса с двумя подъёмниками и инструментом" },
      { num: "03", title: "Пока ждёте: чай, Wi-Fi", src: "assets/wait.webp", alt: "Зона ожидания с кулером, чайником и телевизором" },
      { num: "04", title: "Вход с Ленина, 59", src: "assets/facade.webp", alt: "Вывеска и вход автосервиса RM Service" }
    ];
    var deckCount = deckWorks.length;
    var deckNowNum = deck.querySelector("[data-now-num]");
    var deckNowTitle = deck.querySelector("[data-now-title]");
    var deckCountEl = deck.querySelector("[data-count]");
    var deckPrev = deck.querySelector('[data-step="-1"]');
    var deckNext = deck.querySelector('[data-step="1"]');
    var deckLive = deck.querySelector("[data-live]");
    var deckCards = [];
    var deckIndex = 0;

    deckWorks.forEach(function (w) {
      var el = document.createElement("div");
      el.className = "deck-card";
      var im = document.createElement("img");
      im.src = w.src; im.alt = w.alt; im.width = 1200; im.height = 800; im.draggable = false;
      var cap = document.createElement("p");
      cap.className = "deck-cap";
      cap.innerHTML = "<b>" + w.num + "</b><span>" + w.title + "</span>";
      el.appendChild(im); el.appendChild(cap);
      deckScene.appendChild(el);
      deckCards.push(el);
    });

    function deckRender() {
      deckCards.forEach(function (card, i) {
        var off = i - deckIndex;
        if (off < 0) {
          card.style.transform = "translate3d(0,420px,0) rotate(-7deg)";
          card.style.opacity = "0";
          card.style.zIndex = String(100 + i);
          card.style.pointerEvents = "none";
        } else if (off === 0) {
          card.style.transform = "translate3d(0,0,0) rotate(0deg)";
          card.style.opacity = "1";
          card.style.zIndex = "300";
          card.style.pointerEvents = "auto";
        } else if (off <= 3) {
          card.style.transform = "translate3d(0," + (-16 * off) + "px,0) scale(" + (1 - 0.04 * off) + ")";
          card.style.opacity = String(Math.max(0, 1 - 0.2 * off));
          card.style.zIndex = String(290 - off);
          card.style.pointerEvents = "none";
        } else {
          card.style.opacity = "0";
          card.style.pointerEvents = "none";
        }
      });
      deckNowNum.textContent = deckWorks[deckIndex].num;
      deckNowTitle.textContent = deckWorks[deckIndex].title;
      deckCountEl.textContent = String(deckIndex + 1);
      if (deckPrev) deckPrev.disabled = deckIndex === 0;
      if (deckNext) deckNext.disabled = deckIndex === deckCount - 1;
      if (deckLive) deckLive.textContent = deckWorks[deckIndex].num + ", " + deckWorks[deckIndex].title;
    }

    function deckGo(dir) {
      var next = Math.max(0, Math.min(deckCount - 1, deckIndex + dir));
      if (next === deckIndex) return;
      deckIndex = next;
      deckRender();
    }

    if (deckPrev) deckPrev.addEventListener("pointerdown", function (e) { e.preventDefault(); deckGo(-1); });
    if (deckNext) deckNext.addEventListener("pointerdown", function (e) { e.preventDefault(); deckGo(1); });
    deckScene.addEventListener("click", function () { deckGo(1); });
    deckScene.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "Enter") { e.preventDefault(); deckGo(1); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); deckGo(-1); }
      else if (e.key === "Home") { e.preventDefault(); deckIndex = 0; deckRender(); }
      else if (e.key === "End") { e.preventDefault(); deckIndex = deckCount - 1; deckRender(); }
    });

    deckRender();
  }

  /* ---------- отзывы-открытки (VS-41) ---------- */
  var ts = document.querySelector("[data-ts]");
  if (ts) {
    var tsCards = Array.prototype.slice.call(ts.querySelectorAll("[data-ts-card]"));

    tsCards.forEach(function (card) {
      var btn = card.querySelector("[data-ts-toggle]");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var open = card.classList.contains("is-open");
        tsCards.forEach(function (other) {
          if (other !== card && other.classList.contains("is-open")) {
            other.classList.remove("is-open");
            var ob = other.querySelector("[data-ts-toggle]");
            if (ob) ob.setAttribute("aria-expanded", "false");
          }
        });
        card.classList.toggle("is-open", !open);
        btn.setAttribute("aria-expanded", String(!open));
        btn.setAttribute("aria-label", (open ? "Показать отзыв " : "Свернуть отзыв ") + (card.querySelector(".ts-card__name") || { textContent: "" }).textContent.trim());
      });
    });

    if ("IntersectionObserver" in window) {
      var tsObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            tsObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.2 });
      tsCards.forEach(function (card) { tsObserver.observe(card); });
    } else {
      tsCards.forEach(function (card) { card.classList.add("is-in"); });
    }
  }
  /* ---------- запись по шагам (VS-24): услуга, день, время ---------- */
  var bkBooking = document.querySelector("[data-bk-booking]");
  if (bkBooking) {
    var bkDaysBox = bkBooking.querySelector("[data-bk-days]");
    var bkTimesBox = bkBooking.querySelector("[data-bk-times]");
    var bkBubble = bkBooking.querySelector("[data-bk-bubble]");
    var bkCopied = document.querySelector("[data-bk-copied]");
    var bkWhatsApp = bkBooking.querySelector('[data-bk-msg="whatsapp"]');
    var BK_WA = "79275450321";
    var BK_TG = "rmservice_vl";
    var bkMessage = bkBooking.dataset.message || "";

    var bkSetMessage = function (text) {
      bkMessage = text;
      if (bkBubble) bkBubble.textContent = text;
    };

    var bkRub = function (n) {
      return Math.round(n).toLocaleString("ru-RU").replace(/[\u00a0\u202f ]/g, " ") + " ₽";
    };

    var bkClosed = (bkBooking.dataset.closed || "").split(",").filter(Boolean).map(Number);
    var bkSlots = (bkBooking.dataset.slots || "").split(",").filter(Boolean);
    var bkWeekdays = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
    var bkMonths = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
    var bkToday = new Date();
    var bkMade = 0;
    var bkDaysTotal = Number(bkBooking.dataset.days) || 7;

    for (var i = 0; bkMade < bkDaysTotal && i < 21; i++) {
      var bkDate = new Date(bkToday);
      bkDate.setDate(bkToday.getDate() + i);
      if (bkClosed.indexOf(bkDate.getDay()) !== -1) continue;
      var bkLabel = i === 0 ? "Сегодня" : i === 1 ? "Завтра" : bkWeekdays[bkDate.getDay()] + ", " + bkDate.getDate() + " " + bkMonths[bkDate.getMonth()];
      var bkFull = (i < 2 ? bkLabel.toLowerCase() + ", " : "") + bkWeekdays[bkDate.getDay()] + " " + bkDate.getDate() + " " + bkMonths[bkDate.getMonth()];
      bkDaysBox.insertAdjacentHTML("beforeend",
        '<label class="bk-chip"><input type="radio" name="day" value="' + bkMade + '" data-full="' + bkFull + '"' + (bkMade === 0 ? " checked" : "") + "><span>" + bkLabel + "</span></label>");
      bkMade++;
    }

    var bkDrawTimes = function () {
      var bkFirstDay = bkDaysBox.querySelector("input:checked");
      var bkIsToday = bkFirstDay && bkFirstDay.value === "0";
      var bkNowHours = bkToday.getHours() + bkToday.getMinutes() / 60;
      var bkFirstFree = true;
      bkTimesBox.innerHTML = "";

      bkSlots.forEach(function (time) {
        var parts = time.split(":").map(Number);
        var bkPast = bkIsToday && parts[0] + parts[1] / 60 <= bkNowHours + 1;
        bkTimesBox.insertAdjacentHTML("beforeend",
          '<label class="bk-chip"' + (bkPast ? ' aria-disabled="true"' : "") + '><input type="radio" name="time" value="' + time + '"' +
          (bkPast ? " disabled" : bkFirstFree ? " checked" : "") + "><span>" + time + "</span></label>");
        if (!bkPast) bkFirstFree = false;
      });

      if (bkFirstFree) {
        bkTimesBox.insertAdjacentHTML("beforeend", '<p class="bk-empty">На сегодня окна закончились – выберите другой день.</p>');
      }
    };

    var bkUpdate = function () {
      var bkService = bkBooking.querySelector("input[name=svc]:checked");
      var bkDay = bkDaysBox.querySelector("input:checked");
      var bkTime = bkTimesBox.querySelector("input:checked");
      var bkPrice = bkService && bkService.dataset.price
        ? " (" + (bkService.dataset.from ? "от " : "") + bkRub(Number(bkService.dataset.price)) + ")"
        : "";
      bkSetMessage(bkBooking.dataset.message
        .replace("{услуга}", bkService ? bkService.dataset.name + bkPrice : "")
        .replace("{день}", bkDay ? bkDay.dataset.full : "")
        .replace("{время}", bkTime ? bkTime.value : "время уточню"));

      if (bkWhatsApp) {
        bkWhatsApp.href = "https://wa.me/" + BK_WA + "?text=" + encodeURIComponent(bkMessage);
        bkWhatsApp.setAttribute("target", "_blank");
        bkWhatsApp.setAttribute("rel", "noopener");
      }
    };

    bkDaysBox.addEventListener("change", function () { bkDrawTimes(); bkUpdate(); });
    bkBooking.addEventListener("change", bkUpdate);

    bkDrawTimes();
    if (!bkTimesBox.querySelector("input:not([disabled])")) {
      var bkNextDay = bkDaysBox.querySelectorAll("input")[1];
      if (bkNextDay) { bkNextDay.checked = true; bkDrawTimes(); }
    }
    bkUpdate();

    bkBooking.addEventListener("click", async function (e) {
      var bkLink = e.target.closest("[data-bk-msg]");
      if (!bkLink) return;
      e.preventDefault();

      if (bkLink.dataset.bkMsg === "whatsapp") {
        window.open("https://wa.me/" + BK_WA + "?text=" + encodeURIComponent(bkMessage), "_blank", "noopener");
        return;
      }

      try { await navigator.clipboard.writeText(bkMessage); } catch (err) {}
      if (bkCopied) {
        bkCopied.hidden = false;
        setTimeout(function () { bkCopied.hidden = true; }, 4000);
      }
      window.open("https://t.me/" + BK_TG, "_blank", "noopener");
    });
  }})();

