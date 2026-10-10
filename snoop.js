// The Office does not appreciate people looking behind the counter.
// Opening the developer tools reloads the page, throwing away the form in progress, and leaves a note about it.
// Filed forms are kept: only the current one is lost.
(() => {
  const FLAG = "oar-snooped";
  const TEST = "oar-snoop-test";

  // Leave the tools alone while working on the site locally. Open any page with ?snoop to test the
  // trap; it then stays on for the rest of the tab, even after clicking through to other pages.
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  let testing = false;
  try {
    if (new URLSearchParams(location.search).has("snoop")) sessionStorage.setItem(TEST, "1");
    testing = !!sessionStorage.getItem(TEST);
  } catch { /* no testing without session storage */ }
  if (local && !testing) return;

  let popup = null;

  function caught() {
    if (popup) return; // Already being scolded on a freshly reloaded page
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
  setInterval(() => {
    checkSize();
    const start = performance.now();
    debugger;
    if (performance.now() - start > 200) caught();
  }, 1000);

  function scold() {
    popup = document.createElement("div");
    popup.className = "snoop";
    popup.innerHTML = `
      <div class="snoop__card" role="alertdialog" aria-modal="true" aria-labelledby="snoop-title" aria-describedby="snoop-text" tabindex="-1">
        <p class="snoop__stamp">Incident Report · Form 00-X</p>
        <h2 id="snoop-title">We saw that.</h2>
        <p id="snoop-text">You opened the developer tools. Looking behind the counter is a violation of Section 4(b),
          which was intentionally left blank and is binding.</p>
        <p>As a penalty, the form you were working on has been shredded. Every field. Gary has been
          informed. Gary is laughing. Gary does not laugh.</p>
        <p>Please start this page over, like everyone else did, honestly, with their hands.</p>
        <button type="button" class="snoop__btn">I will not look behind the counter again</button>
      </div>`;
    const btn = popup.querySelector(".snoop__btn");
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
    popup.querySelector(".snoop__card").focus();
  }

  let snooped = false;
  try {
    snooped = !!sessionStorage.getItem(FLAG);
    sessionStorage.removeItem(FLAG);
  } catch { /* no flag, no scolding */ }
  if (snooped) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scold);
    else scold();
  }
})();
