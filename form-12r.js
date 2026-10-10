// Form 12-R: Request a Copy of Your Records. The Office does not enjoy giving out records.
const applicant = Records.applicantOrStandIn;
const done = {
  archive: false, card: false, sketch: false, consent: false, reason: false,
  copies: false, copier: false, slot: false, credits: false, security: false,
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const ok = (el, text) => {
  el.replaceChildren();
  const span = document.createElement("span");
  span.className = "ok";
  span.textContent = text;
  el.append(span);
};

if (!applicant) {
  $("gate").hidden = false;
} else {
  $("form").hidden = false;
}
const myNumber = applicant ? String(applicant.number) : "1234567";
const myLabel = `#${myNumber}`;

// Numbers that look a lot like yours, for the archive and the catalog
function nearMisses(count) {
  const out = new Set();
  const d = [...myNumber];
  for (let i = 0; i < d.length - 1; i++) {
    const s = [...d];
    [s[i], s[i + 1]] = [s[i + 1], s[i]];
    out.add(`#${s.join("")}`);
  }
  for (const delta of [1, -1, 10, -10, 100, 9, -9]) out.add(`#${Number(myNumber) + delta}`);
  for (const suffix of ["-B", "-C", " (old)", "?"]) out.add(`${myLabel}${suffix}`);
  while (out.size < count + 4) {
    const s = [...d];
    s[Math.floor(Math.random() * s.length)] = String(Math.floor(Math.random() * 10));
    out.add(`#${s.join("")}`);
  }
  out.delete(myLabel);
  return shuffle([...out]).slice(0, count);
}

/* ---------- 1. ARCHIVE: find your box by flashlight ---------- */
const archive = $("archive");
const dark = $("archive-dark");
let battery = 100;
let lit = false;
let boxMisses = 0;
const boxLabels = shuffle([myLabel, ...nearMisses(47)]);
$("archive-boxes").replaceChildren(...boxLabels.map((label) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "box";
  b.textContent = label;
  b.addEventListener("click", () => openBox(label));
  return b;
}));

function setLight(x, y) {
  const r = battery <= 0 ? 0 : 18 + battery * 0.9;
  dark.style.setProperty("--x", `${x}px`);
  dark.style.setProperty("--y", `${y}px`);
  dark.style.setProperty("--r", `${r}px`);
}
setLight(-500, -500);

archive.addEventListener("pointermove", (e) => {
  if (lit) return;
  const r = archive.getBoundingClientRect();
  setLight(e.clientX - r.left, e.clientY - r.top);
});
archive.addEventListener("pointerleave", () => { if (!lit) setLight(-500, -500); });

function renderBattery() {
  $("battery-level").style.width = `${battery}%`;
  $("battery-level").classList.toggle("battery__level--low", battery < 25);
  $("battery-text").textContent = battery > 0 ? `Battery: ${Math.round(battery)}%` : "Battery: dead. It's very dark in here.";
}
setInterval(() => {
  if (lit || !archive.matches(":hover")) return;
  battery = Math.max(0, battery - 1.5);
  renderBattery();
  if (battery === 0) setLight(-500, -500);
}, 250);
$("wind-up").addEventListener("click", () => {
  battery = Math.min(100, battery + 7);
  renderBattery();
});
renderBattery();

const boxReplies = [
  (l) => `That's ${l}. Close. Different person. They've been notified that you looked.`,
  () => "That box belongs to an applicant who has been waiting since 1962. Please put it back gently.",
  (l) => `${l}? Nice try, ${l}.`,
  () => "That box is empty except for a sandwich. It's been here a while. Don't eat it.",
];
function openBox(label) {
  const err = $("archive-error");
  if (done.archive) return;
  if (battery <= 0) {
    err.textContent = "It's too dark to read the labels. Please wind up your flashlight.";
    return;
  }
  if (label !== myLabel) {
    err.textContent = boxReplies[boxMisses++ % boxReplies.length](label);
    shake(archive);
    return;
  }
  done.archive = true;
  lit = true;
  archive.classList.add("archive--lit");
  ok(err, "✓ Found your box. The lights have come on now that you don't need them.");
}

/* ---------- 2. CARD CATALOG: filed by a color we guessed ---------- */
const colors = ["Amber", "Beige", "Bisque", "Burnt sienna", "Celadon", "Chartreuse", "Eggshell", "Fawn", "Fuchsia",
  "Gamboge", "Greige", "Heliotrope", "Isabelline", "Mauve", "Mustard", "Off-white", "Periwinkle", "Puce",
  "Russet", "Sage", "Smalt", "Taupe", "Teal", "Wenge"];
const cardNumbers = nearMisses(colors.length - 1);
const myCardAt = 13 + Math.floor(Math.random() * 7);
cardNumbers.splice(myCardAt, 0, myLabel);
const cards = colors.map((color, i) => ({ color, label: cardNumbers[i] }));
let cardIdx = 0;
let flips = 0;
let stuck = false;
let jiggles = 0;

function renderCard() {
  const c = cards[cardIdx];
  $("catalog-card").replaceChildren();
  const num = document.createElement("strong");
  num.textContent = `Applicant ${c.label}`;
  const meta = document.createElement("span");
  meta.textContent = `Favorite color (guessed): ${c.color}`;
  $("catalog-card").append(num, meta);
  $("card-pos").textContent = `Card ${cardIdx + 1} of ${cards.length}`;
}
function flip(step) {
  const err = $("catalog-error");
  if (!done.archive) {
    err.textContent = "The card catalog is inside your box. Please locate your box first.";
    return;
  }
  if (done.card) return;
  if (stuck) {
    err.textContent = "The drawer is stuck. Please jiggle it.";
    shake($("catalog"));
    return;
  }
  cardIdx = Math.min(cards.length - 1, Math.max(0, cardIdx + step));
  err.textContent = "";
  renderCard();
  if (++flips % 4 === 0) {
    stuck = true;
    jiggles = 0;
    $("drawer-jiggle").hidden = false;
    err.textContent = "The drawer has stuck. This drawer was installed in 1971 and has opinions.";
  }
}
$("card-prev").addEventListener("click", () => flip(-1));
$("card-next").addEventListener("click", () => flip(1));
$("drawer-jiggle").addEventListener("click", () => {
  shake($("catalog"));
  if (++jiggles < 2) {
    $("catalog-error").textContent = "Jiggled. The drawer is considering it.";
    return;
  }
  stuck = false;
  $("drawer-jiggle").hidden = true;
  $("catalog-error").textContent = "The drawer slides again. For now.";
});
$("card-pull").addEventListener("click", () => {
  const err = $("catalog-error");
  if (!done.archive) {
    err.textContent = "The card catalog is inside your box. Please locate your box first.";
    return;
  }
  if (done.card) return;
  if (cards[cardIdx].label !== myLabel) {
    err.textContent = `That's ${cards[cardIdx].label}'s card. It has been refiled in the wrong place, as is tradition.`;
    return;
  }
  done.card = true;
  ok(err, `✓ Card pulled. Your favorite color is apparently ${cards[cardIdx].color}. We've updated your file.`);
});
renderCard();

/* ---------- 3. IDENTITY: police sketch of yourself ---------- */
const faceParts = {
  Hair: { "Bald": "", "Side part": "////////", "Mullet": "≈≈≈≈≈≈≈≈≈", "Wizard hat": "▲" },
  Eyebrows: { "Flat": "‾‾    ‾‾", "Raised": "⌒      ⌒", "One raised": "‾‾    ⌒", "Unibrow": "‾‾‾‾‾‾‾‾", "None": " " },
  Eyes: { "Dots": "•      •", "Wide": "◉      ◉", "Sleepy": "‒      ‒", "Suspicious": "◔      ◔", "Closed": "^      ^" },
  Nose: { "Small": "·", "Button": "o", "Prominent": "▽", "Sideways": "<" },
  Mouth: { "Smile": "‿‿‿", "Flat": "───", "Surprised": "○", "Mustache": "〰〰〰" },
};
const face = {};
for (const [part, options] of Object.entries(faceParts)) {
  const id = `sketch-${part.toLowerCase()}`;
  const wrap = document.createElement("label");
  wrap.className = "sub-label";
  wrap.htmlFor = id;
  wrap.textContent = part;
  const sel = document.createElement("select");
  sel.id = id;
  for (const name of Object.keys(options)) sel.add(new Option(name, name));
  face[part] = sel.value;
  sel.addEventListener("change", () => { face[part] = sel.value; renderFace(); });
  $("sketch-parts").append(wrap, sel);
}
function renderFace() {
  $("sketch-face").replaceChildren(...["Hair", "Eyebrows", "Eyes", "Nose", "Mouth"].map((p) => {
    const line = document.createElement("div");
    line.textContent = faceParts[p][face[p]] || " ";
    return line;
  }));
}
renderFace();

$("camera-btn").addEventListener("click", async () => {
  const btn = $("camera-btn");
  btn.disabled = true;
  btn.textContent = "Searching for camera…";
  await wait(1400);
  $("camera").hidden = true;
  $("sketch").hidden = false;
});

const verdicts = [
  "That's Gary. Please do not impersonate staff.",
  "That's a horse. We're nearly sure.",
  "That's you, but from a strange angle. Please try a more normal face.",
];
let sketchTries = 0;
let lastFace = "";
$("sketch-submit").addEventListener("click", async () => {
  const err = $("sketch-error");
  if (done.sketch) return;
  const key = JSON.stringify(face);
  if (key === lastFace) {
    err.textContent = "You submitted the same face twice. Identification is unconvinced. Change something.";
    return;
  }
  lastFace = key;
  err.textContent = "Comparing against our files…";
  await wait(1200);
  if (sketchTries < verdicts.length) {
    err.textContent = verdicts[sketchTries++];
    return;
  }
  done.sketch = true;
  ok(err, "✓ The resemblance is uncanny. Identity verified.");
});

/* ---------- 4. CONSENT: signed before you started, but not too before ---------- */
const startedAt = Date.now();
let sigOffset = 0;
let signed = false;
const clock = (ms) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });
$("started-at").textContent = clock(startedAt);
for (const [label, ms] of [["−1 hour", -36e5], ["−10 min", -6e5], ["−1 min", -6e4], ["−10 sec", -1e4], ["−1 sec", -1e3], ["+1 sec", 1e3], ["+10 sec", 1e4]]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn small";
  b.textContent = label;
  b.addEventListener("click", () => {
    if (signed) return;
    sigOffset += ms;
    renderSig();
  });
  $("backdate-buttons").append(b);
}
function renderSig() {
  const ago = Math.floor((Date.now() - startedAt) / 1000);
  $("started-ago").textContent = `(${Math.floor(ago / 60)} min ${ago % 60} sec ago)`;
  if (!signed) $("sig-time").textContent = clock(Date.now() + sigOffset);
}
setInterval(renderSig, 1000);
renderSig();
$("sign-retro").addEventListener("click", () => {
  const err = $("backdate-error");
  if (signed) return;
  const sig = Date.now() + sigOffset;
  if (sig >= startedAt) {
    err.textContent = "That signature is dated after you started this form. Your past self hasn't agreed to anything yet.";
  } else if (startedAt - sig > 60e3) {
    err.textContent = "That's more than a minute before you started. Your past self didn't know about this form yet and can't consent to it.";
  } else {
    signed = true;
    done.consent = true;
    ok(err, `✓ Consent signed ${Math.round((startedAt - sig) / 1000)} seconds before you knew you'd need it. Thank you, past you.`);
  }
});

/* ---------- 5. REASON: Mad Libs from the Pre-Approved Word List ---------- */
const words = ["spite", "vibes", "my horse", "Gary", "nostalgia", "a grudge", "laminate", "frame", "forgive", "cherish",
  "litigate", "sternly", "emotionally", "on Tuesdays", "in the bath", "with my lawyer"];
const blanks = [...document.querySelectorAll(".blank")];
const chosen = ["", "", ""];
let activeBlank = 0;
let reasonReviews = 0;

function renderBlanks() {
  blanks.forEach((b, i) => {
    b.textContent = chosen[i] || "______";
    b.classList.toggle("blank--active", i === activeBlank);
    b.setAttribute("aria-label", `Blank ${i + 1}: ${chosen[i] || "empty"}`);
  });
}
function renderBank() {
  $("word-bank").replaceChildren(...shuffle(words).map((w) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "word";
    b.textContent = w;
    b.addEventListener("click", () => useWord(w));
    return b;
  }));
}
blanks.forEach((b, i) => b.addEventListener("click", () => {
  if (done.reason) return;
  activeBlank = i;
  renderBlanks();
}));
function useWord(w) {
  if (done.reason) return;
  chosen[activeBlank] = w;
  const next = chosen.findIndex((c) => !c);
  activeBlank = next === -1 ? activeBlank : next;
  renderBlanks();
  renderBank();
  if (chosen.every(Boolean)) reviewReason();
}
async function reviewReason() {
  const err = $("madlib-error");
  const sentence = `I need my records because ${chosen[0]} and I promise to ${chosen[1]} them ${chosen[2]}.`;
  err.textContent = "Reason under review…";
  await wait(1000);
  if (reasonReviews++ === 0) {
    const reset = Math.floor(Math.random() * 3);
    chosen[reset] = "";
    activeBlank = reset;
    renderBlanks();
    err.textContent = "Our grammar reviewer found this reason \"too reasonable\". One word has been removed. Please make it less reasonable.";
    return;
  }
  done.reason = true;
  ok(err, `✓ Approved, barely: "${sentence}"`);
}
renderBlanks();
renderBank();

/* ---------- 6. TRIPLICATE ---------- */
const copyFields = [["name", "Full name"], ["phone", "Daytime phone"], ["pet", "Mother's maiden pet name"]];
const copyOrders = { White: [0, 1, 2], Yellow: [2, 0, 1], Pink: [1, 2, 0] };
for (const [copy, order] of Object.entries(copyOrders)) {
  const sheet = document.createElement("div");
  sheet.className = `copy copy--${copy.toLowerCase()}`;
  const title = document.createElement("p");
  title.className = "copy__title";
  title.textContent = `${copy} copy`;
  sheet.append(title);
  for (const i of order) {
    const [key, label] = copyFields[i];
    const id = `copy-${copy.toLowerCase()}-${key}`;
    const l = document.createElement("label");
    l.className = "sub-label";
    l.htmlFor = id;
    l.textContent = label;
    const input = document.createElement("input");
    input.type = "text";
    input.id = id;
    input.dataset.copy = copy;
    input.dataset.key = key;
    input.addEventListener("input", checkCopies);
    sheet.append(l, input);
  }
  $("copies").append(sheet);
}
function checkCopies() {
  const err = $("copies-error");
  const val = (copy, key) => $(`copy-${copy.toLowerCase()}-${key}`).value;
  for (const [key, label] of copyFields) {
    if (!val("White", key)) { done.copies = false; err.textContent = ""; return; }
    for (const copy of ["Yellow", "Pink"]) {
      if (val(copy, key) !== val("White", key)) {
        done.copies = false;
        err.textContent = val(copy, key)
          ? `The ${copy.toLowerCase()} copy's "${label}" doesn't match the white copy. Carbon copies must be identical, including mistakes.`
          : "";
        return;
      }
    }
  }
  done.copies = true;
  ok(err, "✓ All three copies match. The yellow copy will be filed, the pink copy will be lost, and the white copy will be laminated.");
}

/* ---------- 7. COPIER: warm up Brenda ---------- */
let temp = 0;
let copierReady = false;
const tonerNotes = {
  "3%": "At 3% toner, your copies will be legible to dogs.",
  "Barely": "Barely. A bold choice.",
  "Smudge": "Smudge. A classic.",
  "Vibes only": "Your records will be printed as a feeling.",
};
function renderCopier() {
  $("gauge-fill").style.width = `${temp}%`;
  $("copier-status").textContent = copierReady ? "Ready. Brenda is ready. Do not touch Brenda."
    : temp < 30 ? "Cold. Brenda is not ready."
    : temp < 60 ? "Lukewarm. Brenda smells like toast."
    : temp < 90 ? "Warm. Brenda is humming something."
    : "Almost. Brenda is making a noise we don't like.";
  done.copier = copierReady && !!document.querySelector('input[name="toner"]:checked');
}
$("warm-up").addEventListener("click", () => {
  if (copierReady) return;
  temp = Math.min(100, temp + 6);
  if (temp === 100) {
    copierReady = true;
    $("warm-up").disabled = true;
    toast("Brenda is warm. Please don't make eye contact with Brenda.");
  }
  renderCopier();
});
setInterval(() => {
  if (copierReady || temp === 0) return;
  temp = Math.max(0, temp - 2);
  renderCopier();
}, 250);
for (const r of document.querySelectorAll('input[name="toner"]')) {
  r.addEventListener("change", () => {
    toast(tonerNotes[r.value]);
    renderCopier();
    if (!copierReady) $("copier-error").textContent = "Toner selected. Brenda still needs to warm up.";
    else ok($("copier-error"), "✓ Copier prepared.");
  });
}
renderCopier();

/* ---------- 8. APPOINTMENT: Tuesday, 3:47 a.m. ---------- */
const days = Array.from({ length: 14 }, (_, i) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + i + 1);
  return d;
});
const tuesday = days.find((d) => d.getDay() === 2);
let pickedSlot = "";
const bookedReplies = [
  "Fully booked. Would you like to join the waitlist? The waitlist is also full.",
  "Fully booked by an applicant named Kevin. Several Kevins, actually.",
  "That slot is reserved for Gary's lunch.",
];
let bookedClicks = 0;

function renderCalendar(openDay) {
  $("calendar").replaceChildren(...days.map((d) => {
    const day = document.createElement("div");
    day.className = "calendar__day";
    const head = document.createElement("button");
    head.type = "button";
    head.className = "calendar__head";
    head.textContent = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    head.setAttribute("aria-expanded", String(openDay === d));
    head.addEventListener("click", () => renderCalendar(openDay === d ? null : d));
    day.append(head);
    if (openDay === d) {
      const slots = document.createElement("div");
      slots.className = "calendar__slots";
      const times = ["9:00 a.m.", "9:30 a.m.", "10:00 a.m.", "10:30 a.m.", "11:00 a.m.", "1:30 p.m.", "2:00 p.m.", "3:00 p.m.", "4:00 p.m."];
      if (d === tuesday) times.unshift("3:47 a.m.");
      for (const t of times) {
        const s = document.createElement("button");
        s.type = "button";
        const open = d === tuesday && t === "3:47 a.m.";
        s.className = `slot${open ? " slot--open" : ""}`;
        s.textContent = open ? `${t} · Available` : `${t} · Booked`;
        s.addEventListener("click", () => {
          if (!open) {
            $("calendar-error").textContent = bookedReplies[bookedClicks++ % bookedReplies.length];
            return;
          }
          pickedSlot = `${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} at 3:47 a.m.`;
          $("slot-picked").textContent = `Pickup: ${pickedSlot}`;
          $("slot-confirm").hidden = false;
          $("calendar-error").textContent = "";
          checkSlot();
        });
        slots.append(s);
      }
      day.append(slots);
    } else {
      const status = document.createElement("span");
      status.className = "calendar__status";
      status.textContent = d === tuesday ? "1 slot left" : "Fully booked";
      day.append(status);
    }
    return day;
  }));
}
function checkSlot() {
  const checks = [...document.querySelectorAll(".slot-check")];
  done.slot = !!pickedSlot && checks.every((c) => c.checked);
  if (done.slot) ok($("calendar-error"), "✓ Appointment confirmed. Please knock quietly. Gary will be asleep.");
  else if (pickedSlot) $("calendar-error").textContent = "";
}
document.querySelectorAll(".slot-check").forEach((c) => c.addEventListener("change", checkSlot));
renderCalendar(null);

/* ---------- 9. DISCLAIMER: type it as the credits roll ---------- */
const disclaimer = "I understand that my records are mine, and also the Office's, and that I will not read them in a tone.";
const roll = $("credits-roll");
const creditsInput = $("credits-input");
roll.textContent = disclaimer;
const normalize = (s) => s.trim().replace(/\s+/g, " ").toLowerCase();
function startCredits() {
  roll.textContent = disclaimer;
  roll.classList.remove("credits__roll--rolling", "credits__roll--post");
  void roll.offsetWidth;
  roll.classList.add("credits__roll--rolling");
}
roll.addEventListener("animationend", async () => {
  if (done.credits) return;
  if (creditsInput.value) {
    $("credits-error").textContent = "The credits ended before you finished. Your progress has been cleared. The credits will roll again after the post-credits scene.";
    creditsInput.value = "";
    $("credits-match").textContent = "";
  }
  roll.classList.remove("credits__roll--rolling");
  roll.classList.add("credits__roll--post");
  roll.textContent = "🦆 Post-credits scene: a duck files Form 12-R. It is approved immediately.";
  await wait(3500);
  if (!done.credits) startCredits();
});
creditsInput.addEventListener("input", () => {
  if (done.credits) return;
  const typed = normalize(creditsInput.value);
  const target = normalize(disclaimer);
  let n = 0;
  while (n < typed.length && typed[n] === target[n]) n++;
  $("credits-match").textContent = `${n} of ${target.length} characters correct`;
  $("credits-error").textContent = "";
  if (typed === target || typed === target.replace(/\.$/, "")) {
    done.credits = true;
    roll.classList.remove("credits__roll--rolling");
    roll.classList.add("credits__roll--done");
    creditsInput.disabled = true;
    ok($("credits-error"), "✓ Disclaimer acknowledged. Please read your records in a neutral tone.");
  }
});
startCredits();

/* ---------- 10. SECURITY: six levels ---------- */
const levelNames = ["Do nothing", "I'm not a robot (classic)", "Find Gary", "Rotate the image upright", "Fail convincingly", "I'm not a robot (deluxe)"];
let level = 0;
const stage = $("level-stage");

function renderLevels() {
  $("levels").replaceChildren(...levelNames.map((name, i) => {
    const li = document.createElement("li");
    li.className = `level${i < level ? " level--done" : i === level ? " level--current" : ""}`;
    li.textContent = `${i < level ? "✓ " : ""}Level ${i + 1}: ${name}`;
    return li;
  }));
}
function passLevel(message) {
  level++;
  renderLevels();
  if (level === levelNames.length) {
    done.security = true;
    stage.replaceChildren();
    const p = document.createElement("p");
    p.className = "error";
    ok(p, `✓ ${message} All six levels passed. You are human, legally speaking.`);
    stage.append(p);
    return;
  }
  toast(message, 3200);
  renderLevel();
}
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
}
const levelBuilders = [buildIdle, buildWiggle, buildGary, buildRotate, buildFail, buildArgue];
function renderLevel() {
  cleanupLevel();
  stage.replaceChildren(levelBuilders[level]());
}
let cleanupLevel = () => {};

// Level 1: do nothing for 15 seconds. Moving resets it. So does answering "are you still there?"
function buildIdle() {
  const box = el("div", { className: "captcha-box" });
  const timer = el("p", { className: "captcha-box__big", textContent: "15" });
  const msg = el("p", { className: "hint", textContent: "Prove you're human by doing absolutely nothing for 15 seconds. Humans are great at this." });
  const start = el("button", { type: "button", className: "btn small primary", textContent: "Start doing nothing" });
  const still = el("button", { type: "button", className: "btn small", textContent: "Yes, I'm still here", hidden: true });
  let idleSince = 0;
  let tick = 0;
  const reset = (why) => {
    if (!idleSince) return;
    idleSince = Date.now();
    still.hidden = true;
    if (why) msg.textContent = why;
  };
  const onActivity = () => reset("You moved. The timer has been reset. Stillness is a skill.");
  start.addEventListener("click", () => {
    start.hidden = true;
    msg.textContent = "Doing nothing… Do not move your mouse, touch a key, or scroll.";
    setTimeout(() => {
      idleSince = Date.now();
      tick = setInterval(() => {
        const left = 15 - Math.floor((Date.now() - idleSince) / 1000);
        timer.textContent = Math.max(0, left);
        if (left <= 1) still.hidden = false;
        if (left <= 0) {
          cleanupLevel();
          passLevel("You ignored us completely. Very human.");
        }
      }, 200);
      document.addEventListener("pointermove", onActivity);
      document.addEventListener("keydown", onActivity);
      window.addEventListener("scroll", onActivity);
    }, 400);
  });
  still.addEventListener("click", () => reset("Moving to click that reset the timer. A classic human mistake, but still a mistake."));
  cleanupLevel = () => {
    clearInterval(tick);
    document.removeEventListener("pointermove", onActivity);
    document.removeEventListener("keydown", onActivity);
    window.removeEventListener("scroll", onActivity);
  };
  box.append(timer, msg, start, still);
  return box;
}

// Level 2: the checkbox only trusts wobbly, human mouse paths
function buildWiggle() {
  const box = el("div", { className: "captcha-box" });
  const msg = el("p", { className: "hint", textContent: "Check the box like a human would." });
  const label = el("label", { className: "robot-check" });
  const cb = el("input", { type: "checkbox" });
  label.append(cb, el("span", { textContent: "I'm not a robot" }));
  const path = [];
  const track = (e) => {
    path.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    while (path.length && performance.now() - path[0].t > 700) path.shift();
  };
  document.addEventListener("pointermove", track);
  let keyTries = 0;
  let pointerType = "mouse";
  let lastInput = "pointer";
  label.addEventListener("pointerdown", (e) => { pointerType = e.pointerType; lastInput = "pointer"; });
  cb.addEventListener("keydown", () => { lastInput = "key"; });
  cb.addEventListener("click", (e) => {
    e.preventDefault();
    const fromKeyboard = lastInput === "key";
    if (fromKeyboard) {
      if (keyTries++ === 0) { msg.textContent = "Keyboards are a robot's favorite input device. Try once more if you're sure."; return; }
      return passLevel("Persistent keyboarding detected. Begrudgingly human.");
    }
    if (pointerType === "touch") return passLevel("Touch detected. Fingers are very human.");
    if (path.length < 4) { msg.textContent = "We didn't see you move at all. Robots teleport. Please approach the box like a person."; return; }
    let length = 0;
    for (let i = 1; i < path.length; i++) length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    const direct = Math.hypot(path.at(-1).x - path[0].x, path.at(-1).y - path[0].y);
    if (length < 40 || direct / length > 0.94) {
      msg.textContent = "That was a very straight line. Robots love straight lines. Approach with a little wiggle.";
      return;
    }
    passLevel("Wobbly. Human. Welcome.");
  });
  cleanupLevel = () => document.removeEventListener("pointermove", track);
  box.append(label, msg);
  return box;
}

// Level 3: Gary only moves when you're not looking at the grid
function buildGary() {
  const box = el("div", { className: "captcha" });
  const head = el("div", { className: "captcha-head" });
  head.append("Select all squares containing", el("strong", { textContent: "Gary" }));
  const grid = el("div", { className: "captcha-grid" });
  const foot = el("div", { className: "captcha-foot" });
  const verify = el("button", { type: "button", className: "btn small", textContent: "Verify" });
  const msg = el("p", { className: "hint captcha-note", textContent: "Gary is the one with the beard. Gary moves when you look away." });
  foot.append(msg, verify);
  const hats = ["🎩", "🧢", "👒", "🎓", "⛑️", "👑", "🪖"];
  const others = ["👨", "👩", "🧑‍🦲", "👴", "👵", "🧒"];
  let garys = new Set();
  function deal() {
    const count = 3 + Math.floor(Math.random() * 3);
    garys = new Set(shuffle([...Array(9).keys()]).slice(0, count));
    grid.replaceChildren(...Array.from({ length: 9 }, (_, i) => {
      const b = el("button", { type: "button" });
      if (garys.has(i)) {
        b.append(el("span", { className: "gary-hat", textContent: pick(hats) }), "🧔");
        b.setAttribute("aria-label", "A bearded man in a hat");
      } else {
        b.textContent = pick(others);
        b.setAttribute("aria-label", "Someone who is not Gary");
      }
      b.addEventListener("click", () => b.classList.toggle("sel"));
      return b;
    }));
  }
  deal();
  const mover = setInterval(() => { if (!grid.matches(":hover") && !grid.contains(document.activeElement)) deal(); }, 1600);
  verify.addEventListener("click", () => {
    const picked = new Set([...grid.children].map((b, i) => (b.classList.contains("sel") ? i : -1)).filter((i) => i >= 0));
    const right = picked.size === garys.size && [...picked].every((i) => garys.has(i));
    if (right) {
      clearInterval(mover);
      return passLevel("Gary located. He's been told.");
    }
    msg.textContent = "Not quite. Gary moved. He does that when you look at the Verify button.";
    deal();
  });
  cleanupLevel = () => clearInterval(mover);
  box.append(head, grid, foot);
  return box;
}

// Level 4: rotate a perfect circle until it's upright
function buildRotate() {
  const box = el("div", { className: "captcha-box" });
  const circle = el("div", { className: "rotate-circle", role: "img" });
  circle.setAttribute("aria-label", "A perfect circle");
  const angle = el("p", { className: "hint", textContent: "Rotation: 0°" });
  const msg = el("p", { className: "hint", textContent: "Rotate the image until it is upright." });
  let deg = 0;
  let total = 0;
  const rotate = (step) => {
    deg += step;
    total += Math.abs(step);
    circle.style.transform = `rotate(${deg}deg)`;
    angle.textContent = `Rotation: ${((deg % 360) + 360) % 360}°`;
  };
  const row = el("div", { className: "row-buttons" });
  row.append(
    el("button", { type: "button", className: "btn small", textContent: "↺ Rotate left", onclick: () => rotate(-30) }),
    el("button", { type: "button", className: "btn small", textContent: "↻ Rotate right", onclick: () => rotate(30) }),
  );
  const tries = ["Still not upright.", "Closer? It's hard to tell with circles.", "Our upright-detection system says no.", "Try rotating it with more conviction."];
  let n = 0;
  const verify = el("button", { type: "button", className: "btn small primary", textContent: "It's upright" });
  verify.addEventListener("click", () => {
    if (total >= 360) return passLevel("Upright. You rotated it with real conviction.");
    msg.textContent = tries[n++ % tries.length];
  });
  box.append(circle, angle, row, verify, msg);
  return box;
}

// Level 5: robots never fail, so fail three different ways
function buildFail() {
  const box = el("div", { className: "captcha-box" });
  const q = el("p", { className: "captcha-box__question", textContent: "What is 2 + 2?" });
  const note = el("p", { className: "hint", textContent: "Robots never get things wrong. Please answer incorrectly three times, in three different ways." });
  const input = el("input", { type: "text", id: "fail-answer" });
  const label = el("label", { className: "sub-label", htmlFor: "fail-answer", textContent: "Your answer" });
  const submit = el("button", { type: "button", className: "btn small", textContent: "Submit answer" });
  const msg = el("p", { className: "hint", textContent: "Failures: 0 of 3" });
  const wrongs = new Set();
  submit.addEventListener("click", () => {
    const a = input.value.trim().toLowerCase();
    if (!a) return;
    if (a === "4" || a === "four") {
      msg.textContent = `Correct. Suspiciously correct. Failures: ${wrongs.size} of 3`;
    } else if (wrongs.has(a)) {
      msg.textContent = `You've already failed that way. Robots repeat themselves. Failures: ${wrongs.size} of 3`;
    } else {
      wrongs.add(a);
      msg.textContent = `Wrong! Wonderful. Failures: ${wrongs.size} of 3`;
      if (wrongs.size === 3) return passLevel("Three unique failures. Unmistakably human.");
    }
    input.value = "";
    input.focus();
  });
  box.append(q, note, label, input, submit, msg);
  return box;
}

// Level 6: the checkbox argues back
function buildArgue() {
  const box = el("div", { className: "captcha-box" });
  const label = el("label", { className: "robot-check" });
  const cb = el("input", { type: "checkbox" });
  label.append(cb, el("span", { textContent: "I'm not a robot" }));
  const talk = el("div", { className: "argue" });
  box.append(label, talk);
  cb.addEventListener("change", () => {
    if (!cb.checked) return;
    cb.disabled = true;
    askSure();
  });
  function say(text) {
    talk.replaceChildren(el("p", { className: "argue__line", textContent: text }));
  }
  function askSure() {
    say("Are you sure? That's exactly what a robot would say.");
    const yes = el("button", { type: "button", className: "btn small", textContent: "I'm sure" });
    const beep = el("button", { type: "button", className: "btn small", textContent: "Beep boop" });
    beep.addEventListener("click", () => {
      say("We knew it. Please uncheck yourself and think about what you've done.");
      cb.disabled = false;
      cb.checked = false;
    });
    yes.addEventListener("click", askSmell);
    talk.append(el("div", { className: "row-buttons" }, yes, beep));
  }
  function askSmell() {
    say("Then describe the smell of a Tuesday.");
    const t = el("textarea", { rows: 2, id: "tuesday-smell" });
    const go = el("button", { type: "button", className: "btn small", textContent: "Answer" });
    const err = el("p", { className: "hint" });
    go.addEventListener("click", () => {
      if (t.value.trim().split(/\s+/).filter(Boolean).length < 3) {
        err.textContent = "At least three words. Tuesdays are complex.";
        return;
      }
      askFeel();
    });
    talk.append(el("label", { className: "sub-label", htmlFor: "tuesday-smell", textContent: "Smell of a Tuesday" }), t, go, err);
  }
  function askFeel() {
    say("Humans usually say \"damp.\" Close enough. Last question: how do you feel about this captcha?");
    const fine = el("button", { type: "button", className: "btn small", textContent: "Fine" });
    const furious = el("button", { type: "button", className: "btn small", textContent: "Furious" });
    const err = el("p", { className: "hint" });
    fine.addEventListener("click", () => { err.textContent = "Humans are never \"fine.\" Please answer honestly."; });
    furious.addEventListener("click", () => passLevel("Furious. Very human. Welcome, human."));
    talk.append(el("div", { className: "row-buttons" }, fine, furious), err);
  }
  return box;
}
renderLevels();
renderLevel();

/* ---------- SUBMIT ---------- */
const labels = {
  archive: "Your box hasn't been found in the archive.",
  card: "Your index card hasn't been pulled.",
  sketch: "Your identity hasn't been verified by police sketch.",
  consent: "Your backdated consent hasn't been signed.",
  reason: "Your reason hasn't been approved.",
  copies: "Your three copies don't match.",
  copier: "The copier isn't warm or no toner was chosen.",
  slot: "No pickup appointment has been confirmed.",
  credits: "The disclaimer hasn't been acknowledged.",
  security: "Not all six security levels are complete.",
};
$("submit-request").addEventListener("click", async () => {
  const missing = Object.keys(done).filter((k) => !done[k]);
  const out = $("form-error");
  if (missing.length) {
    out.textContent = `Request denied. ${missing.length} reason${missing.length > 1 ? "s" : ""}: ${missing.map((k) => labels[k]).join(" ")} We'd say we're sorry, but this is going exactly how we hoped.`;
    shake(out);
    return;
  }
  const btn = $("submit-request");
  btn.disabled = true;
  btn.textContent = "Copying… (Brenda is slow)";
  out.textContent = "";
  await wait(2500);
  Records.recordsRequest = { pickup: pickedSlot, filedAt: new Date().toISOString(), status: "Ready for pickup (fully redacted)" };
  renderRedacted();
  showModal(`Your records are ready for pickup ${pickedSlot}, which is very soon or very late, depending on how you look at it. As a courtesy, here's a preview, prepared in accordance with our transparency policy.`);
  btn.textContent = "Submitted";
});

function renderRedacted() {
  const visible = ["the", "and", "Kevin", "lunch", "of", "regrettably", "Gary", "a"];
  $("redacted").replaceChildren(...Array.from({ length: 9 }, () => {
    const line = el("p", { className: "redacted__line" });
    const n = 4 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.18) line.append(el("span", { textContent: pick(visible) }), " ");
      else line.append(el("span", { className: "redacted__bar", style: `width: ${3 + Math.random() * 6}em` }), " ");
    }
    return line;
  }));
}
$("unredact").addEventListener("click", () => {
  toast("Form 12-R-U (Request for Unredaction) is not available online, offline, or emotionally.", 3600);
});
