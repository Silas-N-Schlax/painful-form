// FINAL REVIEW: Gary. Appears on the home page once every form has been filed.
// Every timer only runs while this page is visible. Gary only processes forms while you watch.
(() => {
  const FAST = new URLSearchParams(location.search).get("boss") === "fast"; // for testing: 30x faster timers
  const SCALE = FAST ? 1 / 30 : 1;
  const MAX_HP = 4000;
  const LUNCH_AT = 2000;
  const FORM1_AT = 400;
  const LUNCH_MS = 6 * 60e3 * SCALE;
  const PROCESS_MS = 18 * 60e3 * SCALE;
  const STILL_THERE_EVERY = 2 * 60e3 * SCALE;
  const STILL_THERE_WINDOW = 20e3;

  const allFiled = () => !!(Records.applicant && Records.application && Records.addressChange && Records.recordsRequest && Records.appeal);
  const fresh = () => ({
    phase: "intro", hp: MAX_HP, patience: 100, lunchLeft: LUNCH_MS, processLeft: PROCESS_MS, sinceStillThere: 0,
    runs: 0, elapsed: 0, stamps: 0, complaints: 0, holds: 0, citations: 0, defeatedAt: null,
  });
  let S = Records.boss ? { ...fresh(), ...Records.boss } : fresh();
  const save = () => { Records.boss = S; };

  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    Object.assign(e, props);
    e.append(...kids);
    return e;
  }
  const mmss = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  /* ---------- the battle screen ---------- */
  const overlay = el("div", { className: "boss", hidden: true });
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Final review");
  overlay.innerHTML = `
    <div class="boss__stage">
      <div class="boss__enemy">
        <div class="boss__sprite" aria-hidden="true"><span class="boss__face">🧔</span><span class="boss__tie">👔</span></div>
        <div class="boss__info">
          <p class="boss__name">GARY</p>
          <p class="boss__title">Deputy Assistant Director of Records (Acting)</p>
          <div class="boss__bar boss__bar--hp" aria-label="Gary's health"><span></span></div>
          <p class="boss__hp"></p>
          <p class="boss__status" aria-live="polite"></p>
        </div>
      </div>
      <div class="boss__log" aria-live="polite"></div>
      <div class="boss__panel"></div>
      <div class="boss__bottom">
        <div class="boss__you">
          <p class="boss__you-name">YOU</p>
          <div class="boss__bar boss__bar--patience" aria-label="Your patience"><span></span></div>
          <p class="boss__patience"></p>
        </div>
        <div class="boss__menu"></div>
      </div>
    </div>`;
  document.body.append(overlay);
  const $b = (sel) => overlay.querySelector(sel);
  const logBox = $b(".boss__log");
  const menu = $b(".boss__menu");
  const panel = $b(".boss__panel");

  function log(text, kind = "") {
    logBox.append(el("p", { className: `boss__line${kind ? ` boss__line--${kind}` : ""}`, textContent: text }));
    while (logBox.children.length > 7) logBox.firstChild.remove();
  }

  /* ---------- state helpers ---------- */
  let holdLeft = 0;      // visible ms of being on hold (commands disabled)
  let stunLeft = 0;      // visible ms of walking around the block
  let garyClock = 0;     // visible ms until Gary's next move
  const cooldowns = { stamp: 0, cite: 0, complaint: 0, breath: 0 };
  const COOLDOWN = Object.fromEntries(Object.entries({ stamp: 3000, cite: 30000, complaint: 120000, breath: 20000 }).map(([k, v]) => [k, FAST ? v / 20 : v]));
  let renamedLeft = 0;
  let menuOrder = ["stamp", "cite", "complaint", "breath"];
  let stillThereLeft = 0; // countdown while the "are you still there" prompt is up

  const labels = { stamp: "STAMP", cite: "CITE REGULATION", complaint: "FILE COMPLAINT", breath: "DEEP BREATH" };
  const corporate = ["SYNERGIZE", "CIRCLE BACK", "LEVERAGE", "TAKE OFFLINE", "BANDWIDTH", "DEEP DIVE", "PIVOT"];
  let renamed = {};

  function damage(n, text) {
    if (S.phase !== "fight1" && S.phase !== "fight2") return;
    const floor = S.phase === "fight1" ? LUNCH_AT : FORM1_AT;
    S.hp = Math.max(floor, S.hp - n);
    lastDamage = n;
    log(`${text} (−${n} HP)`, "hit");
    $b(".boss__sprite").classList.remove("boss__sprite--hit");
    void overlay.offsetWidth;
    $b(".boss__sprite").classList.add("boss__sprite--hit");
    if (S.phase === "fight1" && S.hp <= LUNCH_AT) startLunch();
    else if (S.phase === "fight2" && S.hp <= FORM1_AT) startProcessing();
    save();
    render();
  }
  let lastDamage = 0;

  function hurtYou(n) {
    S.patience = Math.max(0, S.patience - n);
    if (S.patience === 0) {
      const ceiling = S.phase === "fight1" ? MAX_HP : LUNCH_AT;
      S.hp = Math.min(ceiling, S.hp + 300);
      S.patience = 100;
      stunLeft = 10000;
      log("YOU HAVE LOST YOUR PATIENCE. You take a walk around the block. Gary uses the time to heal (+300 HP).", "bad");
    }
  }

  /* ---------- your commands ---------- */
  const regs = () => `§ ${rand(1, 99)}${pick(["A", "B", "C", "R", "X"])}-${rand(1, 9)}(${pick("abcdefgh".split(""))})(${pick(["i", "ii", "iii", "iv", "vi", "ix", "xii"])})`;
  const actions = {
    stamp() {
      S.stamps++;
      cooldowns.stamp = COOLDOWN.stamp;
      const crit = Math.random() < 0.1;
      const n = rand(18, 40) * (crit ? 3 : 1);
      damage(n, crit
        ? "CRITICAL STAMP! You stamp Gary's coffee mug 'DENIED'. It's super effective."
        : pick(["You stamp Gary's paperwork 'DENIED'.", "You stamp Gary's lunch order 'RETURN TO SENDER'.", "You stamp Gary's forehead 'PENDING'. He didn't see it coming."]));
    },
    cite() {
      cooldowns.cite = COOLDOWN.cite;
      const code = regs();
      let left = 20;
      const input = el("input", { type: "text", className: "boss__input", spellcheck: false, autocomplete: "off" });
      const timer = el("span", { className: "boss__timer", textContent: `${left}s` });
      const submit = el("button", { type: "button", className: "boss__btn", textContent: "CITE" });
      panel.replaceChildren(el("p", { textContent: `Type this regulation exactly: ` }, el("strong", { textContent: code })), input, submit, timer);
      input.focus();
      const tick = setInterval(() => {
        if (document.hidden) return;
        timer.textContent = `${--left}s`;
        if (left <= 0) finish(false, "Too slow. Gary cites a newer regulation. It supersedes yours.");
      }, 1000);
      const finish = (good, msg) => {
        clearInterval(tick);
        panel.replaceChildren();
        if (good) { S.citations++; damage(rand(200, 320), msg); } else { log(msg, "bad"); render(); }
      };
      const tryIt = () => {
        const norm = (s) => s.toLowerCase().replace(/\s+/g, "");
        if (norm(input.value) === norm(code)) finish(true, `You cite ${code}. Gary has never heard of it. Nobody has. It's devastating.`);
        else finish(false, `"${input.value || "..."}" is not a real regulation. Gary cites ${code} back at you, correctly.`);
      };
      submit.addEventListener("click", tryIt);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tryIt(); } });
    },
    complaint() {
      cooldowns.complaint = COOLDOWN.complaint;
      const about = el("select", { className: "boss__input" });
      ["— Complaint is about —", "Gary", "Gary's lunch", "The concept of Gary", "This complaint form"].forEach((o, i) => about.add(new Option(o, i ? o : "")));
      const severity = el("select", { className: "boss__input" });
      ["— Severity —", "Mild", "Moderate", "Gary"].forEach((o, i) => severity.add(new Option(o, i ? o : "")));
      const sincere = el("input", { type: "checkbox", id: "boss-sincere" });
      const sincereLabel = el("label", { htmlFor: "boss-sincere", className: "boss__check" }, sincere, " I swear this complaint is sincere");
      const submit = el("button", { type: "button", className: "boss__btn", textContent: "FILE IT" });
      const fields = [about, severity, sincereLabel];
      const order = S.phase === "fight2" ? fields.sort(() => Math.random() - 0.5) : fields; // Gary has reorganized the form
      panel.replaceChildren(el("p", { textContent: "Complaint form (Form 40-A, abbreviated):" }), ...order, submit);
      submit.addEventListener("click", () => {
        if (!about.value || !severity.value || !sincere.checked) {
          log("Your complaint is incomplete. Gary files it under 'Misc.' and smiles.", "bad");
          panel.replaceChildren();
          render();
          return;
        }
        S.complaints++;
        panel.replaceChildren();
        const level = severity.value === "Gary" ? "Gary-level" : severity.value.toLowerCase();
        const topic = about.value.replace(/^The /, "the ").replace(/^This /, "this ");
        damage(rand(350, 500), `You file a ${level} complaint about ${topic}. Gary has to fill out a response form.`);
      });
    },
    breath() {
      cooldowns.breath = COOLDOWN.breath;
      S.patience = Math.min(100, S.patience + 20);
      log(pick(["You take a deep breath. In through the nose, out through the forms. (+20 patience)",
        "You count to ten. Gary counts to eleven, just to be difficult. (+20 patience)"]), "good");
      save();
      render();
    },
  };

  /* ---------- Gary's moves ---------- */
  const garyMoves = [
    { w: 3, run() {
      holdLeft = 15000; S.holds++; hurtYou(8);
      log("Gary puts you on hold. ♪ Smooth jazz plays ♪ Your commands are disabled. (−8 patience)", "bad");
    } },
    { w: 2, run() {
      const undo = Math.min(lastDamage || 150, 300);
      const ceiling = S.phase === "fight1" ? MAX_HP : LUNCH_AT;
      S.hp = Math.min(ceiling, S.hp + undo); hurtYou(5);
      log(`Gary loses your file. Your last attack never happened. (+${undo} HP to Gary, −5 patience)`, "bad");
    } },
    { w: 3, run() { hurtYou(12); log(pick(["Gary hands you a form and you get a paper cut. (−12 patience)", "Gary slides a form across the desk. Paper cut. On the knuckle. (−12 patience)"]), "bad"); } },
    { w: 2, run() { hurtYou(6); log("Gary replies-all to a 400-person email chain: \"Thanks!\" (−6 patience)", "bad"); } },
  ];
  const garyMovesPhase2 = [
    { w: 2, run() {
      menuOrder = menuOrder.sort(() => Math.random() - 0.5);
      hurtYou(5);
      log("Gary announces a REORG. Your command menu has been restructured for efficiency. (−5 patience)", "bad");
    } },
    { w: 2, run() {
      renamedLeft = 15000;
      const names = [...corporate].sort(() => Math.random() - 0.5);
      renamed = Object.fromEntries(Object.keys(labels).map((k, i) => [k, names[i]]));
      hurtYou(4);
      log("POLICY UPDATE: all commands have been renamed to align with company values. (−4 patience)", "bad");
    } },
    { w: 1, run() {
      const heal = 250;
      S.hp = Math.min(LUNCH_AT, S.hp + heal);
      log(`Gary completes his self-evaluation. He rates himself "Exceeds Expectations". (+${heal} HP)`, "bad");
    } },
  ];
  function garyTurn() {
    const pool = S.phase === "fight2" ? [...garyMoves, ...garyMovesPhase2] : garyMoves;
    const total = pool.reduce((s, m) => s + m.w, 0);
    let r = Math.random() * total;
    const move = pool.find((m) => (r -= m.w) < 0) || pool[0];
    move.run();
    save();
  }

  /* ---------- phases ---------- */
  function startLunch() {
    S.phase = "lunch";
    S.hp = LUNCH_AT;
    log("Gary checks his watch. \"Oh, would you look at that.\" GARY HAS GONE TO LUNCH. He is invulnerable while at lunch.", "boss");
    panel.replaceChildren();
  }
  function endLunch() {
    S.phase = "fight2";
    log("Gary is back from lunch. He had the fish. He is stronger now, and so is the smell.", "boss");
    garyClock = 4000;
  }
  function startProcessing() {
    S.phase = "process";
    S.hp = FORM1_AT;
    S.sinceStillThere = 0;
    panel.replaceChildren();
    log("Gary submits FORM 1: THE ORIGINAL FORM. While it is being processed, Gary cannot be harmed. Processing takes 18 minutes. Gary only processes forms while you watch.", "boss");
  }
  const processingNotes = ["Form 1 is on page 3 of 4,000.", "Brenda the copier is warming up.", "Gary is reading Form 1 aloud. Slowly.",
    "A clerk has stapled Form 1 to another Form 1.", "Form 1 has been sent to Room 40-B for a second opinion.", "The pigeon is carrying Form 1 between floors.",
    "Gary has gone to refill his coffee. Processing continues out of habit.", "Form 1 is being laminated. Then un-laminated."];
  let noteClock = 30000 * SCALE;
  function askStillThere() {
    stillThereLeft = STILL_THERE_WINDOW;
    const yes = el("button", { type: "button", className: "boss__btn boss__btn--big", textContent: "Yes, I'm still here" });
    panel.replaceChildren(el("p", { className: "boss__prompt", textContent: "ARE YOU STILL THERE?" }), yes);
    yes.focus();
    yes.addEventListener("click", () => {
      stillThereLeft = 0;
      panel.replaceChildren();
      log("You confirm you are still there. Gary sighs. Processing continues.", "good");
    });
  }
  function finale() {
    S.phase = "finale";
    log("FORM 1 HAS BEEN PROCESSED. It reads: \"Gary may be defeated by anyone who completes every form.\" Gary looks at you. You look at your stamp.", "boss");
    const strike = el("button", { type: "button", className: "boss__btn boss__btn--big", textContent: "STAMP 'APPROVED'" });
    panel.replaceChildren(strike);
    strike.focus();
    strike.addEventListener("click", victory);
  }
  function victory() {
    S.phase = "won";
    S.hp = 0;
    S.defeatedAt = S.defeatedAt || new Date().toISOString();
    save();
    const minutes = Math.floor(S.elapsed / 60000);
    const seconds = Math.floor((S.elapsed % 60000) / 1000);
    overlay.querySelector(".boss__stage").classList.add("boss__stage--won");
    panel.replaceChildren(
      el("p", { className: "boss__victory", textContent: "GARY HAS BEEN DEFEATED." }),
      el("p", { textContent: "Gary loosens his tie. \"Fine. Approved. All of it.\" He picks up his sandwich and walks out the door. Gary has gone to lunch. Permanently." }),
      el("ul", { className: "boss__stats" },
        el("li", { textContent: `Time in final review: ${minutes} min ${seconds} sec` }),
        el("li", { textContent: `Stamps stamped: ${S.stamps}` }),
        el("li", { textContent: `Regulations cited: ${S.citations}` }),
        el("li", { textContent: `Complaints filed: ${S.complaints}` }),
        el("li", { textContent: `Times put on hold: ${S.holds}` })),
      el("button", { type: "button", className: "boss__btn boss__btn--big", textContent: "Collect your certificate", onclick: close }),
    );
    menu.replaceChildren();
    render();
  }

  /* ---------- intro ---------- */
  const introLines = [
    "Congratulations. You've filed every form the Office offers.",
    "Nobody has ever filed every form.",
    "The lunches. The sock. The eleven sandwiches. The coin that landed on its edge.",
    "The supervisor who approved your application. The judge at your hearing. The clerk on the 3:47 a.m. shift.",
    "It was me. It was always me. The Office is very understaffed.",
    "Before your records can be closed, there is one final review.",
    "I'll be conducting it personally.",
  ];
  async function intro() {
    menu.replaceChildren();
    for (const line of introLines) {
      log(`GARY: "${line}"`, "boss");
      await new Promise((r) => setTimeout(r, FAST ? 300 : 1800));
      if (overlay.hidden) return;
    }
    const fight = el("button", { type: "button", className: "boss__btn boss__btn--big", textContent: "FIGHT" });
    const run = el("button", { type: "button", className: "boss__btn", textContent: "RUN" });
    panel.replaceChildren(fight, run);
    fight.focus();
    fight.addEventListener("click", () => {
      S.phase = "fight1";
      garyClock = 6000;
      panel.replaceChildren();
      log("THE FINAL REVIEW BEGINS. Gary straightens his tie.", "boss");
      save();
      render();
    });
    run.addEventListener("click", () => {
      S.runs++;
      save();
      if (S.runs === 1) log("You can't run. This is a government building. All exits require Form 12-E.", "bad");
      else if (S.runs === 2) log("The exit is locked. The key is in Room 40-A. You were just there.", "bad");
      else {
        log("Fine. Gary will wait. Gary loves waiting.", "bad");
        setTimeout(close, FAST ? 300 : 1600);
      }
    });
  }

  /* ---------- rendering ---------- */
  function render() {
    const pct = (S.hp / MAX_HP) * 100;
    $b(".boss__bar--hp span").style.width = `${pct}%`;
    $b(".boss__hp").textContent = `HP ${S.hp.toLocaleString()} / ${MAX_HP.toLocaleString()}`;
    $b(".boss__bar--patience span").style.width = `${S.patience}%`;
    $b(".boss__patience").textContent = `PATIENCE ${S.patience} / 100`;
    const face = $b(".boss__face");
    face.textContent = S.phase === "lunch" ? "🥪" : S.phase === "won" ? "🍃" : "🧔";
    const status = $b(".boss__status");
    status.textContent =
      S.phase === "lunch" ? `AT LUNCH · back in ${mmss(S.lunchLeft)}` :
      S.phase === "process" ? `PROCESSING FORM 1 · ${mmss(S.processLeft)} remaining` :
      S.phase === "finale" ? "FORM 1 PROCESSED · VULNERABLE" :
      S.phase === "won" ? "AT LUNCH (PERMANENTLY)" :
      holdLeft > 0 ? `YOU ARE ON HOLD · ${Math.ceil(holdLeft / 1000)}s ♪` :
      stunLeft > 0 ? `YOU ARE WALKING AROUND THE BLOCK · ${Math.ceil(stunLeft / 1000)}s` :
      S.phase === "fight2" ? "ROUND 2 · HE HAD THE FISH" : S.phase === "fight1" ? "ROUND 1" : "";
    renderMenu();
  }
  function renderMenu() {
    if (S.phase === "intro" || S.phase === "won") return;
    if (S.phase === "lunch") {
      if (menu.querySelector("[data-lunch]")) return;
      const wait = el("button", { type: "button", className: "boss__btn", textContent: "WAIT" });
      wait.dataset.lunch = "1";
      const knock = el("button", { type: "button", className: "boss__btn", textContent: "KNOCK" });
      wait.addEventListener("click", () => log(pick(["You wait. Somewhere, a sandwich is being enjoyed.", "You wait. Gary's out-of-office reply arrives: \"At lunch.\"", "You wait. The clock ticks louder out of spite."])));
      knock.addEventListener("click", () => {
        S.lunchLeft += 30000 * SCALE;
        log("You knock. \"I'M ON LUNCH.\" Gary extends his lunch by 30 seconds out of principle.", "bad");
        save();
        render();
      });
      menu.replaceChildren(wait, knock);
      return;
    }
    if (S.phase === "process") {
      const nudge = el("button", { type: "button", className: "boss__btn", textContent: "CHECK STATUS" });
      nudge.addEventListener("click", () => log(`Status: "In progress." ${pick(processingNotes)}`));
      const stamp = el("button", { type: "button", className: "boss__btn", textContent: "STAMP" });
      stamp.addEventListener("click", () => log("Gary is protected by Form 1. Your stamp bounces off. It leaves a small 'DENIED' on the ceiling.", "bad"));
      if (!menu.querySelector("[data-process]")) {
        nudge.dataset.process = "1";
        menu.replaceChildren(stamp, nudge);
      }
      return;
    }
    if (S.phase === "finale") { menu.replaceChildren(); return; }
    const locked = holdLeft > 0 || stunLeft > 0;
    const existing = menu.querySelectorAll("[data-cmd]");
    const sameOrder = existing.length === 4 && [...existing].every((b, i) => b.dataset.cmd === menuOrder[i]);
    if (!sameOrder) {
      menu.replaceChildren(...menuOrder.map((k) => {
        const b = el("button", { type: "button", className: "boss__btn" });
        b.dataset.cmd = k;
        b.addEventListener("click", () => {
          if (holdLeft > 0 || stunLeft > 0 || cooldowns[k] > 0 || panel.childElementCount) return;
          actions[k]();
        });
        return b;
      }));
    }
    for (const b of menu.querySelectorAll("[data-cmd]")) {
      const k = b.dataset.cmd;
      const name = renamedLeft > 0 ? renamed[k] : labels[k];
      b.textContent = cooldowns[k] > 0 ? `${name} (${Math.ceil(cooldowns[k] / 1000)}s)` : name;
      b.disabled = locked || cooldowns[k] > 0 || panel.childElementCount > 0;
    }
  }

  /* ---------- the clock (visible time only) ---------- */
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min(1000, now - last);
    last = now;
    if (overlay.hidden || document.visibilityState !== "visible") return;
    if (S.phase === "intro" || S.phase === "won") return;
    S.elapsed += dt;
    for (const k of Object.keys(cooldowns)) cooldowns[k] = Math.max(0, cooldowns[k] - dt);
    holdLeft = Math.max(0, holdLeft - dt);
    stunLeft = Math.max(0, stunLeft - dt);
    renamedLeft = Math.max(0, renamedLeft - dt);

    if (S.phase === "fight1" || S.phase === "fight2") {
      garyClock -= dt;
      if (garyClock <= 0 && stunLeft <= 0) {
        garyTurn();
        garyClock = (S.phase === "fight2" ? 7000 : 9000);
      }
    } else if (S.phase === "lunch") {
      S.lunchLeft -= dt;
      if (S.lunchLeft <= 0) endLunch();
    } else if (S.phase === "process") {
      if (stillThereLeft > 0) {
        stillThereLeft -= dt;
        if (stillThereLeft <= 0) {
          S.processLeft = Math.min(PROCESS_MS, S.processLeft + 60e3 * SCALE);
          panel.replaceChildren();
          log("No answer. Form 1 has been returned to the bottom of the pile. (+1:00)", "bad");
        }
      } else {
        S.processLeft -= dt;
        S.sinceStillThere += dt;
        noteClock -= dt;
        if (noteClock <= 0) { log(pick(processingNotes)); noteClock = 30000 * SCALE; }
        if (S.sinceStillThere >= STILL_THERE_EVERY) { S.sinceStillThere = 0; askStillThere(); }
        if (S.processLeft <= 0) finale();
      }
    }
    if (Math.round(S.elapsed / 250) % 4 === 0) save();
    render();
  }, 250);

  /* ---------- open / close ---------- */
  function open() {
    overlay.hidden = false;
    document.body.classList.add("boss-open");
    logBox.replaceChildren();
    panel.replaceChildren();
    menu.replaceChildren();
    $b(".boss__stage").classList.toggle("boss__stage--won", S.phase === "won");
    if (S.phase === "intro") {
      intro();
    } else if (S.phase === "won") {
      victory();
    } else {
      log("THE FINAL REVIEW RESUMES. Gary has been waiting. Gary loves waiting.", "boss");
      if (S.phase === "fight1" || S.phase === "fight2") garyClock = 5000;
      if (S.phase === "finale") finale();
    }
    render();
    overlay.querySelector("button")?.focus();
  }
  function close() {
    overlay.hidden = true;
    document.body.classList.remove("boss-open");
    save();
    if (typeof renderAccount === "function") renderAccount();
  }

  window.openBoss = open;
  window.bossStatus = () => ({ allFiled: allFiled(), defeated: !!S.defeatedAt, phase: S.phase, elapsed: S.elapsed });
  window.resetBoss = () => { S = fresh(); };

  // Ambush on arrival once every form is filed (and on every visit until Gary is defeated, unless you ran away)
  if (allFiled() && !S.defeatedAt && S.runs < 3) setTimeout(open, FAST ? 200 : 1200);
})();
