const applicant = Records.applicant;
const done = { number: false, type: false, about: false, stars: false, doc: false, print: false, gary: false, method: false };

if (!applicant) {
  $("gate").hidden = false;
} else {
  $("form").hidden = false;
}

/* ---------- 1. APPLICANT NUMBER: geared dials ---------- */
const target = applicant ? String(applicant.number) : "0000000";
const dials = Array.from(target, () => Math.floor(Math.random() * 10));

function renderDials() {
  const box = $("wheels");
  box.replaceChildren(...dials.map((d, i) => {
    const w = document.createElement("div");
    w.className = "wheel";
    const up = document.createElement("button");
    up.type = "button";
    up.textContent = "▲";
    up.setAttribute("aria-label", `Dial ${i + 1} up`);
    up.addEventListener("click", () => turn(i, 1));
    const n = document.createElement("span");
    n.className = "wheel__digit";
    n.textContent = d;
    const down = document.createElement("button");
    down.type = "button";
    down.textContent = "▼";
    down.setAttribute("aria-label", `Dial ${i + 1} down`);
    down.addEventListener("click", () => turn(i, -1));
    w.append(up, n, down);
    return w;
  }));
  done.number = dials.join("") === target;
  $("wheels-error").innerHTML = done.number ? '<span class="ok">✓ Applicant number verified. The gears are pleased.</span>' : "";
}
function turn(i, step) {
  dials[i] = (dials[i] + step + 10) % 10;
  if (i + 1 < dials.length) dials[i + 1] = (dials[i + 1] + step + 10) % 10;
  renderDials();
}
renderDials();

/* ---------- 2. TYPE: the most specific general category ---------- */
const typeTree = {
  "General": {
    "General (Specific)": ["Specifically general", "Generally specific"],
    "General (General)": ["General"],
  },
  "Specific": {
    "Specific (General)": ["See: General"],
    "Other Specific": ["Other (Specific)", "Specific (Other)"],
  },
  "Other": {
    "Other (Other)": ["Miscellaneous"],
    "None of the above": ["All of the above"],
  },
};
const typePath = [];
function renderTypes() {
  const box = $("types");
  box.replaceChildren();
  let level = typeTree;
  for (let depth = 0; depth < 3; depth++) {
    const options = Array.isArray(level) ? level : Object.keys(level);
    const sel = document.createElement("select");
    sel.id = `type-${depth + 1}`;
    sel.add(new Option(["— Category —", "— Subcategory —", "— Sub-subcategory —"][depth], ""));
    for (const o of options) sel.add(new Option(o, o));
    sel.value = typePath[depth] || "";
    sel.addEventListener("change", () => {
      typePath.length = depth;
      if (sel.value) typePath.push(sel.value);
      renderTypes();
    });
    box.append(sel);
    if (!typePath[depth]) break;
    level = Array.isArray(level) ? null : level[typePath[depth]];
    if (!level) break;
  }
  done.type = typePath.length === 3;
  $("type-error").innerHTML = done.type
    ? `<span class="ok">✓ Filed under: ${typePath.join(" › ")}. That narrows it down.</span>` : "";
}
renderTypes();

/* ---------- 3. SEVEN WORDS, NO E ---------- */
const about = $("about");
about.addEventListener("beforeinput", (e) => {
  if (e.data && /e/i.test(e.data)) {
    e.preventDefault();
    $("about-error").textContent = "The E key is out for repair. Estimated return: never.";
    shake(about);
  }
});
about.addEventListener("input", () => {
  const words = about.value.trim().split(/\s+/).filter(Boolean);
  $("about-count").textContent = words.length;
  const err = $("about-error");
  if (/e/i.test(about.value)) err.textContent = "Your description contains an E. We can tell.";
  else if (words.length > 7) err.textContent = `That's ${words.length} words. We asked for seven. Please be less interesting.`;
  else err.textContent = "";
  done.about = words.length === 7 && !/e/i.test(about.value);
  if (done.about) err.innerHTML = '<span class="ok">✓ Seven words, zero E\'s. A true poet.</span>';
});

/* ---------- 4. REVIEW: any rating, as long as it's five ---------- */
const lowReplies = [
  "We've forwarded your review to the people who made Form 27B/6. They're very sensitive. Would you like to reconsider?",
  "Gary read your review and has gone home early. Please reconsider.",
  "Our records show you actually loved it. Please update your rating to match our records.",
];
let lowCount = 0;
for (let n = 1; n <= 5; n++) {
  const star = document.createElement("button");
  star.type = "button";
  star.className = "star";
  star.textContent = "★";
  star.setAttribute("role", "radio");
  star.setAttribute("aria-label", `${n} star${n > 1 ? "s" : ""}`);
  star.setAttribute("aria-checked", "false");
  star.addEventListener("click", () => {
    [...$("stars").children].forEach((s, i) => {
      s.classList.toggle("star--on", i < n);
      s.setAttribute("aria-checked", String(i === n - 1));
    });
    const err = $("stars-error");
    if (n < 5) {
      done.stars = false;
      err.textContent = lowReplies[lowCount++ % lowReplies.length];
    } else {
      done.stars = true;
      err.innerHTML = '<span class="ok">✓ Thank you for your honest review.</span>';
    }
  });
  $("stars").append(star);
}

/* ---------- 5. DOCUMENT: fax format required ---------- */
let docTries = 0;
$("doc").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  const err = $("doc-error");
  done.doc = false;
  if (!file) return;
  const ext = (file.name.split(".").pop() || "file").toUpperCase();
  err.textContent = "Scanning document…";
  await wait(1400);
  docTries++;
  if (docTries === 1) {
    err.textContent = `We received a .${ext}. We require a fax. Please print it, fax it to yourself, then upload the fax.`;
  } else if (docTries === 2) {
    err.textContent = "This appears to be a photo of a fax. We need the fax itself. Please upload the fax, not a picture of it.";
  } else {
    done.doc = true;
    err.innerHTML = '<span class="ok">✓ Close enough. We faxed it to ourselves. The fee has been waived, because there wasn\'t one.</span>';
  }
  e.target.value = "";
});

/* ---------- 6. FINGERPRINT: gentle rubbing only ---------- */
const pad = $("print-pad");
let progress = 0;
let last = null;
pad.addEventListener("pointermove", (e) => {
  if (done.print) return;
  if (e.pointerType !== "mouse" && e.buttons === 0) return;
  const now = performance.now();
  if (last) {
    const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
    const speed = dist / Math.max(1, now - last.t);
    if (speed > 2.2) {
      progress = Math.max(0, progress - 8);
      $("print-error").textContent = "Too fast. That's not a fingerprint, that's a finger smear. Gently.";
    } else {
      progress = Math.min(100, progress + dist / 25);
      if (progress > 5) $("print-error").textContent = "";
    }
  }
  last = { x: e.clientX, y: e.clientY, t: now };
  $("print-fill").style.width = `${progress}%`;
  if (progress >= 100) {
    done.print = true;
    pad.classList.add("print-pad--done");
    $("print-label").textContent = "Fingerprint captured";
    $("print-error").innerHTML = '<span class="ok">✓ Fingerprint on file. It matches someone, probably you.</span>';
  }
});
pad.addEventListener("pointerleave", () => { last = null; });

/* ---------- 7. SUPERVISOR: Gary ---------- */
const chat = $("chat");
function say(who, text) {
  const line = document.createElement("p");
  line.className = `chat__line chat__line--${who}`;
  line.textContent = text;
  chat.append(line);
  chat.scrollTop = chat.scrollHeight;
  return line;
}
async function garyTypes(text, ms = 1600) {
  const typing = say("status", "Gary is typing…");
  await wait(ms);
  typing.remove();
  say("gary", `Gary: ${text}`);
}
let garyRound = 0;
$("ask-gary").addEventListener("click", async () => {
  const ask = $("ask-gary");
  const still = $("still-here");
  ask.disabled = true;
  chat.replaceChildren();
  garyRound++;
  say("you", `You: Hi, can you approve application #${applicant.number.toLocaleString()}?`);
  await garyTypes("who is this", 1800);
  await garyTypes("oh the kevin one");
  await garyTypes("hang on let me find my stamp", 2200);
  say("status", "Gary: are you still there?");
  still.hidden = false;
  still.focus();
  const answered = await new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), 5000);
    still.onclick = () => { clearTimeout(t); resolve(true); };
  });
  still.hidden = true;
  if (!answered) {
    say("status", "Gary didn't hear back and has gone to lunch. Please request approval again when he returns (now).");
    ask.disabled = false;
    ask.textContent = "Request approval again";
    return;
  }
  say("you", "You: Yes, I'm still here.");
  if (garyRound === 1) {
    await garyTypes("ok found it");
    await garyTypes("wait this is the wrong stamp. this one says DENIED. one sec", 2000);
  }
  await garyTypes("ok. approved 👍");
  say("status", "✓ Supervisor approval received.");
  done.gary = true;
  ask.textContent = "Approved";
});

/* ---------- 8. SUBMISSION METHOD ---------- */
const methodReplies = {
  fax: () => ({ ok: false, text: "The fax line is busy. It has been busy since 2009. We think it's faxing itself." }),
  mail: () => Records.addressChange
    ? { ok: true, text: `✓ Mail accepted. Your rejection letter will be mailed to ${Records.addressChange.street}, ${Records.addressChange.city}.` }
    : { ok: false, text: "We can't accept mail until your address is up to date. Please file Form 88-C (Report a Change of Address) first. Yes, even if you didn't move." },
  person: () => ({ ok: false, text: "Please visit a regional office. All regional offices are currently closed for the regional office holiday." }),
  pigeon: () => ({ ok: true, text: "✓ Carrier pigeon selected. Your application will be carried by Dave. Dave is doing his best." }),
};
for (const radio of document.querySelectorAll('input[name="method"]')) {
  radio.addEventListener("change", () => {
    const { ok, text } = methodReplies[radio.value]();
    done.method = ok;
    const err = $("method-error");
    err.replaceChildren();
    const line = document.createElement("span");
    if (ok) line.className = "ok";
    line.textContent = text;
    err.append(line);
  });
}

/* ---------- SUBMIT: Submit / Don't submit ---------- */
const submit = $("submit-app");
let submitMode = true;
const flip = setInterval(() => {
  submitMode = !submitMode;
  submit.textContent = submitMode ? "Submit" : "Don't submit";
  submit.classList.toggle("primary", submitMode);
}, 1200);

const labels = {
  number: "Applicant number dials are not set correctly.",
  type: "Type of application is not specific enough.",
  about: "Description is not exactly seven E-free words.",
  stars: "Your review of Form 27B/6 was not honest (five stars).",
  doc: "Supporting document is not a fax.",
  print: "Fingerprint has not been captured.",
  gary: "Gary has not approved your application.",
  method: "No working submission method was chosen.",
};

submit.addEventListener("click", async () => {
  if (!submitMode) {
    toast("Understood. Not submitting. Have a nice day.");
    return;
  }
  const missing = Object.keys(done).filter((k) => !done[k]);
  const out = $("form-error");
  if (missing.length) {
    out.textContent = `Your application could not be submitted: ${missing.map((k) => labels[k]).join(" ")}`;
    shake(out);
    return;
  }
  clearInterval(flip);
  submit.disabled = true;
  submit.textContent = "Submitting…";
  out.textContent = "";
  const method = document.querySelector('input[name="method"]:checked').value;
  const caseNumber = `${new Date().getFullYear()}-${Math.floor(Math.random() * 90000) + 10000}`;
  const status = method === "pigeon" ? "Status: In transit (Dave)" : "Status: Under review by Gary";
  Records.application = { caseNumber, type: typePath.join(" › "), method, status, filedAt: new Date().toISOString() };
  await wait(1200);
  showModal(`Case #${caseNumber} has been opened for your ${typePath[2]} application. ${status.replace("Status: ", "Current status: ")}. ` +
    "Congratulations: you are now eligible to submit an Application to Submit an Application (Form 27B/6) for your next application.");
});
