// Service search: filters the cards as you type
const search = document.getElementById("service-search");
const cards = [...document.querySelectorAll("#cards .card")];
const count = document.getElementById("service-count");
const noResults = document.getElementById("no-results");

function filter() {
  const q = search.value.trim().toLowerCase();
  let shown = 0;
  for (const card of cards) {
    const match = !q || card.textContent.toLowerCase().includes(q);
    card.hidden = !match;
    if (match) shown++;
  }
  const online = cards.filter((c) => !c.hidden && c.classList.contains("card--available")).length;
  count.textContent = q
    ? `${shown} of ${cards.length} services match`
    : `${online} of ${cards.length} services available online`;
  noResults.hidden = shown > 0;
}

search.addEventListener("input", filter);
filter();

// Your records: what this browser has on file with the Office
const account = document.getElementById("account");
const list = document.getElementById("account-list");

function row(term, value, status) {
  const wrap = document.createElement("div");
  wrap.className = "account__row";
  const dt = document.createElement("dt");
  dt.textContent = term;
  const dd = document.createElement("dd");
  dd.textContent = value;
  if (status) {
    const s = document.createElement("div");
    s.className = "account__status";
    s.textContent = status;
    dd.append(s);
  }
  wrap.append(dt, dd);
  return wrap;
}

function renderAccount() {
  const applicant = Records.applicant;
  const change = Records.addressChange;
  const application = Records.application;
  account.hidden = !applicant;
  if (!applicant) return;
  const yearsIn = Math.floor((Date.now() - new Date(applicant.filedAt)) / (365.25 * 864e5)) + 1;
  list.replaceChildren(
    row("Applicant", `${applicant.name}, #${applicant.number.toLocaleString()}`),
    row("Form 27B/6", `Filed ${formatFiledDate(applicant.filedAt)}`, `Status: Pending (year ${yearsIn} of 84–97). Also denied in advance, for efficiency.`),
    ...(application ? [row("Form 27B/7", `Filed ${formatFiledDate(application.filedAt)}`, application.status)] : []),
    ...(Records.appeal ? [row("Form 40-A", `Filed ${formatFiledDate(Records.appeal.filedAt)}`, `Appeal of decision ${Records.appeal.decision}: ${Records.appeal.outcome}`)] : []),
    ...(Records.recordsRequest ? [row("Form 12-R", `Filed ${formatFiledDate(Records.recordsRequest.filedAt)}`, `Status: ${Records.recordsRequest.status}. Pickup ${Records.recordsRequest.pickup}`)] : []),
    ...(change ? [row("Form 88-C", `Mail forwarding to ${change.street}, ${change.city}`, `Old address honored "out of respect for tradition"`)] : []),
    row("Mailing address on file", change ? `${change.street}, ${change.city}` : applicant.mailTo || "Unknown"),
  );
  renderFinalReview();
}

// The final review appears once every form is filed. See boss.js.
function renderFinalReview() {
  const boss = Records.boss;
  const everything = Records.applicant && Records.application && Records.addressChange && Records.recordsRequest && Records.appeal;
  if (boss?.defeatedAt) {
    const mins = Math.floor((boss.elapsed || 0) / 60000);
    const cert = row("Certificate", "Certified Survivor of the Office of Administrative Records",
      `Defeated Gary on ${formatFiledDate(boss.defeatedAt)} after ${mins} minutes of final review. This certificate is not valid for anything.`);
    cert.classList.add("account__row--certificate");
    list.append(cert);
    return;
  }
  if (!everything) return;
  const wrap = row("Final review", "Required. Gary is waiting.");
  const go = document.createElement("button");
  go.type = "button";
  go.className = "account__boss";
  go.textContent = boss && boss.phase !== "intro" ? "Resume the final review" : "Face the final review";
  go.addEventListener("click", () => window.openBoss?.());
  wrap.querySelector("dd").append(go);
  list.append(wrap);
}

// Withdrawal: Form 99-W. Exit interview, several "are you sure"s, then drag every record into the shredder.
const dialog = document.getElementById("withdraw-dialog");
const el = (id) => document.getElementById(id);
const step = (n) => [1, 2, 3, 4].forEach((i) => { el(`withdraw-step-${i}`).hidden = i !== n; });

function openWithdraw() {
  document.querySelectorAll('input[name="withdraw-reason"]').forEach((r) => { r.checked = false; });
  el("withdraw-reply").textContent = "";
  el("withdraw-next").disabled = true;
  step(1);
  dialog.hidden = false;
  dialog.querySelector(".withdraw__card").focus();
}
function closeWithdraw() {
  dialog.hidden = true;
  el("withdraw").focus();
}
el("withdraw").addEventListener("click", openWithdraw);
dialog.querySelectorAll("[data-withdraw-cancel]").forEach((b) => b.addEventListener("click", closeWithdraw));
dialog.addEventListener("keydown", (e) => { if (e.key === "Escape") closeWithdraw(); });

/* Step 1: exit interview */
const reasonReplies = {
  done: "Wonderful. Please note that getting what you needed is not a valid reason to withdraw. We'll allow it this once.",
  gary: "We've received several of these. Gary has been notified. Gary is at lunch.",
  trapped: "Correct. This is how. You're doing great.",
  reapply: "Bold. We respect it. Form 27B/6 will be waiting for you, exactly as you left it.",
};
document.querySelectorAll('input[name="withdraw-reason"]').forEach((r) => r.addEventListener("change", () => {
  el("withdraw-reply").textContent = reasonReplies[r.value];
  el("withdraw-next").disabled = false;
}));
el("withdraw-next").addEventListener("click", () => {
  confirmIndex = 0;
  el("confirm-reply").textContent = "";
  renderConfirm();
  step(2);
});

/* Step 2: are you sure? The "no" side starts the confirmations over, just to be sure. */
const confirms = [
  { q: "Are you sure?", yes: "Yes", no: "No" },
  { q: "Are you really sure?", yes: "Yes, really", no: "No, wait", swap: true },
  { q: "Are you sure you're sure?", yes: "I'm sure I'm sure", no: "I'm not sure I'm sure" },
  { q: "Final answer?", yes: "Final answer", no: "Phone a friend", friend: true },
  { q: "Would you like to not cancel your withdrawal?", yes: "Do not cancel", no: "Cancel", swap: true },
  { q: "This is the last confirmation. (It is not.)", yes: "Confirm", no: "Don't confirm" },
  { q: "Okay, that one was the last one. For real this time.", yes: "Thank goodness", no: "I miss the confirmations", swap: true },
];
const friendSays = [
  "Your friend says: \"Why are you on a government forms website?\" Your friend has been added to your file.",
  "Your friend didn't pick up. They've seen this website before.",
];
let confirmIndex = 0;
let friendCalls = 0;

function renderConfirm() {
  const c = confirms[confirmIndex];
  el("confirm-question").textContent = c.q;
  el("confirm-progress").textContent = `Confirmation ${confirmIndex + 1} of ${confirmIndex < 3 ? "1" : confirmIndex < 5 ? "several" : "we've lost count"}`;
  const make = (label, primary, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `withdraw__btn${primary ? " withdraw__btn--primary" : ""}`;
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  };
  const yes = make(c.yes, !c.swap, () => {
    el("confirm-reply").textContent = "";
    confirmIndex++;
    if (confirmIndex < confirms.length) renderConfirm();
    else startShredding();
  });
  const no = make(c.no, !!c.swap, () => {
    if (c.friend) {
      el("confirm-reply").textContent = friendSays[friendCalls++ % friendSays.length];
      return;
    }
    confirmIndex = 0;
    el("confirm-reply").textContent = "Okay! We'll start the confirmations over, just to be sure.";
    renderConfirm();
  });
  el("confirm-buttons").replaceChildren(...(c.swap ? [no, yes] : [yes, no]));
  el("confirm-buttons").firstChild.focus();
}

/* Step 3: drag every record into the shredder (the second one jams) */
const misses = [
  "That's not the shredder. That's the floor.",
  "Close! That's the recycling bin. Different department.",
  "The shredder is the dark rectangle. We believe in you.",
];
let slipsLeft = 0;
let fedCount = 0;
let jammed = false;
let wiggles = 0;
let missCount = 0;

function startShredding() {
  const applicant = Records.applicant;
  const slips = [
    applicant && `Form 27B/6: Application to Submit an Application (#${applicant.number.toLocaleString()})`,
    Records.application && `Form 27B/7: Application (General), case #${Records.application.caseNumber}`,
    Records.addressChange && `Form 88-C: Change of Address to ${Records.addressChange.street}, ${Records.addressChange.city}`,
    Records.recordsRequest && "Form 12-R: Copy of Your Records (fully redacted, so this is mostly ink)",
    Records.appeal && `Form 40-A: Appeal of decision ${Records.appeal.decision} (denied, appropriately)`,
    "Your lunch (left unattended, property of the Office per Form 27B/6, clause 3)",
  ].filter(Boolean);
  el("slips").replaceChildren(...slips.map(makeSlip));
  slipsLeft = slips.length;
  fedCount = 0;
  jammed = false;
  wiggles = 0;
  el("shred-status").textContent = "";
  el("wiggle").hidden = true;
  step(3);
}

function makeSlip(text) {
  const li = document.createElement("li");
  li.className = "slip";
  const label = document.createElement("span");
  label.className = "slip__text";
  label.textContent = text;
  const fallback = document.createElement("button");
  fallback.type = "button";
  fallback.className = "slip__fallback";
  fallback.textContent = "Can't drag?";
  fallback.addEventListener("click", () => {
    if (!fallback.dataset.asked) {
      fallback.dataset.asked = "1";
      fallback.textContent = "Are you sure? Dragging is more satisfying. Click again to feed it.";
      return;
    }
    feed(li);
  });
  li.append(label, fallback);
  enableDrag(li);
  return li;
}

function enableDrag(li) {
  let start = null;
  li.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || li.classList.contains("slip--shredding")) return;
    start = { x: e.clientX, y: e.clientY };
    try { li.setPointerCapture(e.pointerId); } catch { /* capture is a nicety, not a requirement */ }
    li.classList.add("slip--dragging");
  });
  li.addEventListener("pointermove", (e) => {
    if (!start) return;
    li.style.transform = `translate(${e.clientX - start.x}px, ${e.clientY - start.y}px) rotate(${(e.clientX - start.x) / 40}deg)`;
    el("shredder").classList.toggle("shredder--hungry", overShredder(e));
  });
  const drop = (e) => {
    if (!start) return;
    start = null;
    li.classList.remove("slip--dragging");
    el("shredder").classList.remove("shredder--hungry");
    if (overShredder(e)) {
      li.style.transform = "";
      feed(li);
    } else {
      li.style.transform = "";
      el("shred-status").textContent = misses[missCount++ % misses.length];
    }
  };
  li.addEventListener("pointerup", drop);
  li.addEventListener("pointercancel", drop);
}

function overShredder(e) {
  const r = el("shredder").getBoundingClientRect();
  return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 20 && e.clientY <= r.bottom;
}

function feed(li) {
  const status = el("shred-status");
  if (jammed) {
    status.textContent = "The shredder is jammed. It won't take anything else until it's been wiggled.";
    return;
  }
  fedCount++;
  if (fedCount === 2) {
    jammed = true;
    li.classList.add("slip--stuck");
    li.dataset.pending = "1";
    status.textContent = "Shredder jammed. Please wiggle it. Three times. Firmly, but with respect.";
    el("wiggle").hidden = false;
    el("wiggle").focus();
    return;
  }
  shredSlip(li);
}

function shredSlip(li) {
  li.classList.remove("slip--stuck");
  li.classList.add("slip--shredding");
  setTimeout(() => {
    li.remove();
    slipsLeft--;
    if (slipsLeft === 0) withdrawAll();
    else el("shred-status").textContent = `${slipsLeft} record${slipsLeft > 1 ? "s" : ""} left. Keep going.`;
  }, 700);
}

el("wiggle").addEventListener("click", () => {
  const shredder = el("shredder");
  shredder.classList.remove("shredder--wiggle");
  void shredder.offsetWidth;
  shredder.classList.add("shredder--wiggle");
  wiggles++;
  if (wiggles < 3) {
    el("shred-status").textContent = ["Wiggled. Nothing happened. Again.", "Wiggled harder. Something moved. Once more."][wiggles - 1];
    return;
  }
  jammed = false;
  wiggles = 0;
  el("wiggle").hidden = true;
  el("shred-status").textContent = "Unjammed. The shredder thanks you.";
  const stuck = document.querySelector(".slip[data-pending]");
  if (stuck) shredSlip(stuck);
});

/* Step 4: everything is gone */
function withdrawAll() {
  const applicant = Records.applicant;
  Records.clear();
  window.resetBoss?.();
  el("withdraw-done").textContent = applicant
    ? `All records have been shredded. Applicant #${applicant.number.toLocaleString()} no longer exists. ${applicant.name} has been released. You are free to go, or to apply again.`
    : "All records have been shredded. You are free to go, or to apply again.";
  step(4);
  el("withdraw-close").focus();
  renderAccount();
}
el("withdraw-close").addEventListener("click", () => { dialog.hidden = true; });

renderAccount();
