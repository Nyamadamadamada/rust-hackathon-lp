// Rust ハッカソン 2026 — LP interactions
// 1) ハンバーガーメニュー開閉 2) heroイラストのカニ紙吹雪 3) スクロールでフェードイン

(function () {
  "use strict";

  /* ---- 0. 初回イントロ: ハッシュタグ → フェードアウト → ヒーロー ---- */
  var intro = document.getElementById("intro");
  // 再生スコープ: Cookie（有効期限つき）。期間内の再訪では再生せず、過ぎたら再び表示。
  //   ・期間を変える → INTRO_DAYS を変更（例: 7=1週間, 365=1年）
  //   ・毎回再生する → 下の seen 判定を外す
  var INTRO_DAYS = 30;
  function introSeen() {
    try { return /(?:^|;\s*)introSeen=1(?:;|$)/.test(document.cookie); } catch (e) { return false; }
  }
  function markIntroSeen() {
    try {
      document.cookie =
        "introSeen=1; max-age=" + INTRO_DAYS * 86400 + "; path=/; SameSite=Lax";
    } catch (e) {}
  }

  if (intro && !introSeen()) {
    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.body.classList.add("is-intro"); // スクロールロック

    var finished = false;
    function endIntro() {
      if (finished) return;
      finished = true;
      document.body.classList.remove("is-intro");
      if (intro.parentNode) intro.parentNode.removeChild(intro);
      markIntroSeen();
    }

    var hold = reduceMotion ? 600 : 2000; // ホールド時間
    window.setTimeout(function () {
      intro.classList.add("is-hiding"); // フェードアウト開始
      var fallback = window.setTimeout(endIntro, 800); // transitionend 保険
      intro.addEventListener("transitionend", function onEnd(e) {
        if (e.propertyName !== "opacity") return;
        window.clearTimeout(fallback);
        intro.removeEventListener("transitionend", onEnd);
        endIntro();
      });
    }, hold);
  } else if (intro) {
    // 再生済み（万一 CSS で消えていない場合の保険）
    if (intro.parentNode) intro.parentNode.removeChild(intro);
  }

  /* ---- 1. menu toggle ---- */
  var toggle = document.getElementById("navToggle");
  var menu = document.querySelector(".nav__menu");

  function setMenu(open) {
    if (!toggle || !menu) return;
    menu.classList.toggle("is-open", open);
    toggle.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open); // オーバーレイ表示中は背面スクロールをロック
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(!menu.classList.contains("is-open"));
    });

    // タップでセクション遷移したらメニューを閉じる
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });

    // Esc で閉じる
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
    });
  }

  /* ---- 2. hero イラスト: クリックでカニ紙吹雪 ---- */
  var illust = document.getElementById("heroIllust");
  if (illust) {
    var burstReduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var CRABS = ["color", "orange", "yellow", "wink"]; // img/kani/*.png
    var MAX_PIECES = 80; // 同時に存在する粒の上限（連打対策）
    var burstLayer = null;
    var liveCount = 0;

    function getBurstLayer() {
      if (burstLayer) return burstLayer;
      burstLayer = document.createElement("div");
      burstLayer.className = "crab-burst";
      burstLayer.setAttribute("aria-hidden", "true");
      document.body.appendChild(burstLayer);
      return burstLayer;
    }

    function makePiece(x, y) {
      var piece;
      // 8割カニ、2割オレンジの丸
      if (Math.random() < 0.8) {
        piece = document.createElement("img");
        piece.src =
          "img/kani/" + CRABS[(Math.random() * CRABS.length) | 0] + ".png";
        piece.alt = "";
        piece.className = "crab-burst__piece";
      } else {
        piece = document.createElement("span");
        piece.className = "crab-burst__piece crab-burst__piece--dot";
      }

      var angle = Math.random() * Math.PI * 2; // 全方位
      var dist = 70 + Math.random() * 120; // 飛距離（控えめに）
      var tx = Math.cos(angle) * dist;
      var ty = Math.sin(angle) * dist - 50; // やや上向きに飛び出す
      var fall = 200 + Math.random() * 240; // 落下量（ふんわり）
      var rot = (Math.random() * 540 - 270) | 0; // 回転（控えめ）
      var dur = 2600 + Math.random() * 1400; // 約2.6〜4秒

      piece.style.left = x + "px";
      piece.style.top = y + "px";
      piece.style.setProperty("--tx", tx.toFixed(1) + "px");
      piece.style.setProperty("--ty", ty.toFixed(1) + "px");
      piece.style.setProperty("--fall", fall.toFixed(1) + "px");
      piece.style.setProperty("--rot", rot + "deg");
      piece.style.setProperty("--dur", dur.toFixed(0) + "ms");

      piece.addEventListener("animationend", function () {
        if (piece.parentNode) piece.parentNode.removeChild(piece);
        liveCount--;
      });
      return piece;
    }

    function spawnBurst(x, y) {
      console.log("カニ吹雪🦀");
      var layer = getBurstLayer();
      var pieces = burstReduceMotion ? 6 : 16;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < pieces; i++) {
        if (liveCount >= MAX_PIECES) break;
        frag.appendChild(makePiece(x, y));
        liveCount++;
      }
      layer.appendChild(frag);

      // イラストの弾み（連続クリックでも再発火できるよう一旦外して再付与）
      illust.classList.remove("is-pop");
      // reflow を挟んで animation を確実に再生
      void illust.offsetWidth;
      illust.classList.add("is-pop");
    }

    illust.addEventListener("animationend", function (e) {
      if (e.animationName === "heroIllustPop") illust.classList.remove("is-pop");
    });

    illust.addEventListener("click", function (e) {
      spawnBurst(e.clientX, e.clientY);
    });

    illust.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault(); // Space でのページスクロールを防止
        var r = illust.getBoundingClientRect();
        spawnBurst(r.left + r.width / 2, r.top + r.height / 2);
      }
    });
  }

  /* ---- 3. reveal on scroll ---- */
  var reveals = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window) || reveals.length === 0) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

  reveals.forEach(function (el) { io.observe(el); });
})();
