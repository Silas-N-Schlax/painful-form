// The Office does not appreciate people looking behind the counter.
// Opening the developer tools reloads the page, throwing away the form in progress, and leaves a note about it.
// Filed forms are kept: only the current one is lost.
(() => {
  const FLAG = "oar-snooped";

  let popup = null;

  // The permanent record of snooping. Kept apart from the filing cabinet, so withdrawing every
  // application does not wipe it: the Office never forgets.
  const RAP_SHEET = "oar-snoops";
  function loadRapSheet() {
    try {
      return { opened: 0, owed: 0, strikes: 0, cheater: false, ...JSON.parse(localStorage.getItem(RAP_SHEET)) };
    } catch {
      return { opened: 0, owed: 0, strikes: 0, cheater: false };
    }
  }
  function saveRapSheet(sheet) {
    try { localStorage.setItem(RAP_SHEET, JSON.stringify(sheet)); } catch { /* the napkin is full */ }
  }
  const formsFiled = () => ["applicant", "application", "addressChange", "recordsRequest", "appeal"]
    .filter((key) => Records[key]).length;

  function caught() {
    // Second offense onward: clicks owed = times caught × 4 × forms filed (at least 1), squared for
    // known cheaters. Players only learn the formula from the release notes.
    const sheet = loadRapSheet();
    sheet.opened++;
    if (sheet.opened > 1) sheet.owed += (sheet.opened * 4 * Math.max(1, formsFiled())) ** (sheet.cheater ? 2 : 1);
    saveRapSheet(sheet);
    // Caught again mid-scolding: the form is already gone, so just hand over the bigger bill
    if (popup) {
      popup.remove();
      popup = null;
      scold(true);
      return;
    }
    try { sessionStorage.setItem(FLAG, "1"); } catch { /* reload anyway, just without the note */ }
    location.reload();
  }

  // The usual ways in: F12, Ctrl+Shift+I/J/C/K, and Cmd+Option+I/J/C/K
  document.addEventListener("keydown", (e) => {
    const devKey = ["KeyI", "KeyJ", "KeyC", "KeyK"].includes(e.code);
    const mac = e.metaKey && e.altKey && devKey;
    const pc = e.ctrlKey && e.shiftKey && devKey;
    if (e.key !== "F12" && !mac && !pc) return;
    e.preventDefault();
    caught();
  }, true);

  // Tools docked to the window squeeze the page while the window itself stays the same size.
  // Only on desktop, since phone keyboards squeeze the page too. Zooming changes devicePixelRatio,
  // and resizing the window changes its outer size, so both just start a new baseline.
  const desktop = matchMedia("(pointer: fine)").matches;
  const measure = () => ({
    outerW: outerWidth, outerH: outerHeight, dpr: devicePixelRatio,
    gapW: outerWidth - innerWidth, gapH: outerHeight - innerHeight,
  });
  let base = measure();
  function checkSize() {
    if (!desktop) return;
    const now = measure();
    const sameWindow = now.outerW === base.outerW && now.outerH === base.outerH && now.dpr === base.dpr;
    if (sameWindow && (now.gapW - base.gapW > 160 || now.gapH - base.gapH > 160)) return caught();
    if (!sameWindow || now.gapW < base.gapW || now.gapH < base.gapH) base = now;
  }
  addEventListener("resize", checkSize);

  // Tools in their own window don't squeeze anything, so they get stopped at this debugger
  // statement instead. With the tools closed it does nothing and takes no time at all.
  // The tools stay open across pauses, so only a fresh opening counts. Right after being caught,
  // the tools are assumed to still be open from that incident.
  let toolsOpen = false;
  setInterval(() => {
    checkSize();
    const start = performance.now();
    debugger;
    const paused = performance.now() - start > 200;
    if (paused && !toolsOpen) caught();
    toolsOpen = paused;
  }, 1000);

  // Insults come from snoop-insults.js, shuffled, so none repeats until every one has been used
  let insults = [];
  function nextInsult(sheet) {
    if (!insults.length) {
      insults = typeof SNOOP_INSULTS === "undefined" ? ["Keep clicking."] : [...SNOOP_INSULTS];
      for (let i = insults.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [insults[i], insults[j]] = [insults[j], insults[i]];
      }
    }
    return insults.pop()
      .replaceAll("{left}", sheet.owed.toLocaleString())
      .replaceAll("{opened}", sheet.opened.toLocaleString())
      .replaceAll("{forms}", formsFiled().toLocaleString());
  }

  function scold(freshIncident) {
    const sheet = loadRapSheet();
    const repeat = sheet.opened > 1;
    popup = document.createElement("div");
    popup.className = "snoop";
    popup.innerHTML = `
      <div class="snoop__card" role="alertdialog" aria-modal="true" aria-labelledby="snoop-title" aria-describedby="snoop-text" tabindex="-1">
        <p class="snoop__stamp">Incident Report · Form 00-X</p>
        <h2 id="snoop-title"></h2>
        <p id="snoop-text"></p>
        <p class="snoop__penalty">As a penalty, the form you were working on has been shredded. Every field. Gary has been
          informed. Gary is laughing. Gary does not laugh.</p>
        <div class="snoop__penance" hidden>
          <p class="snoop__rule"></p>
          <button type="button" class="snoop__click"></button>
          <p class="snoop__mock" aria-live="polite"></p>
        </div>
        <button type="button" class="snoop__btn">I will not look behind the counter again</button>
      </div>`;
    const $$ = (sel) => popup.querySelector(sel);
    const title = () => {
      $$("#snoop-title").textContent = (repeat ? `We saw that. Again. (Incident #${sheet.opened})` : "We saw that.") +
        (sheet.cheater ? " Cheater." : "");
    };
    title();
    $$("#snoop-text").textContent = freshIncident
      ? "You opened the developer tools. Looking behind the counter is a violation of Section 4(b), which was intentionally left blank and is binding."
      : "Leaving the page does not cancel your penance. Nothing cancels your penance. The Office has been waiting for you.";
    $$(".snoop__penalty").hidden = !freshIncident;

    const btn = $$(".snoop__btn");
    if (sheet.owed > 0) {
      const click = $$(".snoop__click");
      const mock = $$(".snoop__mock");
      const label = () => { click.textContent = `Click to repent (${sheet.owed.toLocaleString()} left)`; };
      $$(".snoop__penance").hidden = false;
      const rule = () => {
        $$(".snoop__rule").textContent = (sheet.cheater ? "Known cheaters must repent harder. " : "Repeat offenders must repent. ") +
          `The Office has calculated your penance at ${sheet.owed.toLocaleString()} clicks. ` +
          "How it was calculated is none of your business. Leaving the page will not help, and snooping again only makes it worse.";
      };
      rule();
      label();
      btn.disabled = true;

      // Clicks count at a dignified pace: 8 a second at most, which takes real effort by hand.
      // Faster ones are ignored. Auto clickers get one warning, then the cheater's penance.
      const MIN_GAP = 125;
      const recent = [];
      let lastCounted = -Infinity;
      let lockedUntil = 0;
      const update = (change) => {
        const fresh = loadRapSheet(); // re-read, in case another tab changed it
        change(fresh);
        saveRapSheet(fresh);
        Object.assign(sheet, fresh);
      };
      // What gave them away, in the Office's words, or nothing if the click looks human
      function robotic(e, now) {
        if (!e.isTrusted) return "SCRIPTED CLICKS DETECTED. That click came from code, not a finger.";
        if (recent.filter((t) => now - t < 1000).length >= 12) {
          return "BUTTON SPAMMING DETECTED. Nobody clicks that fast with good intentions.";
        }
        const gaps = recent.slice(-10).slice(1).map((t, i) => t - recent.slice(-10)[i]);
        // Ten clicks spaced almost perfectly evenly: hands wobble, machines don't
        if (gaps.length === 9 && Math.max(...gaps) - Math.min(...gaps) < 6 && Math.max(...gaps) < 500) {
          return "AUTO CLICKER DETECTED. Your clicks were spaced perfectly evenly. Hands wobble. Machines don't.";
        }
        return "";
      }
      function strike(now, reason) {
        recent.length = 0;
        lockedUntil = now + 3000;
        click.disabled = true;
        click.textContent = "Locked for review…";
        setTimeout(() => {
          if (!sheet.owed) return;
          click.disabled = false;
          label();
        }, 3000);
        update((s) => {
          s.strikes++;
          if (s.strikes >= 2 && !s.cheater) {
            s.cheater = true;
            s.owed = s.owed ** 2;
          }
        });
        if (sheet.strikes === 1) {
          mock.textContent = `${reason} The Office is giving you one warning. One. Do it again and your penance gets much, much worse.`;
        } else if (sheet.strikes === 2) {
          mock.textContent = `${reason} CHEATER. You were warned. Your penance has been recalculated: ${sheet.owed.toLocaleString()} clicks. ` +
            "Every future penance will be recalculated the same way. Forever.";
          verdict(reason);
        } else {
          mock.textContent = `${reason} Still cheating. The Office is still watching. The Office is very patient.`;
        }
        title();
        rule();
      }

      // The verdict covers the whole report until they agree it was fair
      function verdict(reason) {
        const sheetEl = document.createElement("div");
        sheetEl.className = "snoop__verdict";
        sheetEl.setAttribute("role", "alertdialog");
        sheetEl.setAttribute("aria-labelledby", "snoop-verdict-title");
        sheetEl.innerHTML = `
          <div class="snoop__verdict-card" tabindex="-1">
            <p class="snoop__verdict-stamp">Cheater</p>
            <h3 id="snoop-verdict-title">You shouldn't have cheated.</h3>
            <p class="snoop__verdict-reason"></p>
            <p>The Office punishes fairly. Firmly, permanently, and with great enthusiasm, but fairly.</p>
            <p class="snoop__verdict-bill"></p>
            <p>This has been noted on your permanent record, in pen. The Office does not own an eraser.</p>
            <button type="button" class="snoop__btn">That's fair</button>
          </div>`;
        sheetEl.querySelector(".snoop__verdict-reason").textContent = `Reason: ${reason}`;
        sheetEl.querySelector(".snoop__verdict-bill").textContent =
          `Your penance is now ${sheet.owed.toLocaleString()} clicks. Every penance from now on gets the same treatment.`;
        const ok = sheetEl.querySelector("button");
        ok.addEventListener("click", () => {
          sheetEl.remove();
          click.focus();
        });
        popup.append(sheetEl);
        ok.focus();
      }

      // Holding Enter would repeat clicks like a cheap auto clicker. One press, one click.
      click.addEventListener("keydown", (e) => { if (e.repeat) e.preventDefault(); });
      click.addEventListener("click", (e) => {
        const now = performance.now();
        if (now < lockedUntil) return;
        recent.push(now);
        if (recent.length > 30) recent.shift();
        const reason = robotic(e, now);
        if (reason) return strike(now, reason);
        if (now - lastCounted < MIN_GAP) {
          mock.textContent = "Too fast. That one didn't count. The Office processes clicks at a dignified pace.";
          return;
        }
        lastCounted = now;
        update((s) => { s.owed = Math.max(0, s.owed - 1); });
        if (sheet.owed > 0) {
          label();
          mock.textContent = nextInsult(sheet);
          return;
        }
        click.disabled = true;
        click.textContent = "Penance complete";
        mock.textContent = "Penance complete. The Office forgives you. The Office is lying, but you may go.";
        btn.disabled = false;
        btn.focus();
      });
    }

    const excuses = [
      "Sorry, I didn't hear you. Louder.",
      "That apology was not notarized.",
      "Fine. Apology accepted. Not forgiven.",
    ];
    let tries = 0;
    btn.addEventListener("click", () => {
      if (tries < excuses.length) {
        btn.textContent = excuses[tries++];
        return;
      }
      popup.remove();
      popup = null;
    });
    document.body.append(popup);
    $$(".snoop__card").focus();
  }

  let snooped = false;
  try {
    snooped = !!sessionStorage.getItem(FLAG);
    sessionStorage.removeItem(FLAG);
  } catch { /* no flag, no scolding */ }
  // Scold after a fresh incident, and again on every page for as long as penance is owed
  toolsOpen = snooped;
  if (snooped || loadRapSheet().owed > 0) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => scold(snooped));
    else scold(snooped);
  }
})();
