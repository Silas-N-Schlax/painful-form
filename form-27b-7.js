const applicant = Records.applicantOrStandIn;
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
// The document really is read, scanned and "faxed", all right here in the browser. It never leaves
// the applicant's computer: the Office can't afford the bandwidth.
const fileTypes = [
  { name: "PNG image", ext: ["png"], magic: [0x89, 0x50, 0x4e, 0x47], image: true },
  { name: "JPEG image", ext: ["jpg", "jpeg", "jfif"], magic: [0xff, 0xd8, 0xff], image: true },
  { name: "GIF", ext: ["gif"], magic: [0x47, 0x49, 0x46, 0x38], image: true },
  { name: "WebP image", ext: ["webp"], magic: [0x57, 0x45, 0x42, 0x50], at: 8, image: true },
  { name: "PDF", ext: ["pdf"], magic: [0x25, 0x50, 0x44, 0x46] },
  { name: "ZIP archive", ext: ["zip", "docx", "xlsx", "pptx", "odt", "pages", "key", "numbers"], magic: [0x50, 0x4b, 0x03, 0x04] },
];

const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;
function formatSize(bytes) {
  if (bytes < 1024) return plural(bytes, "byte");
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}
function formatAge(ms) {
  const minutes = Math.round(ms / 6e4);
  return minutes < 60 ? plural(Math.max(1, minutes), "minute") : plural(Math.round(minutes / 60), "hour");
}

// Mostly printable bytes and no nulls: probably text someone typed
function looksLikeText(bytes) {
  const sample = bytes.subarray(0, 4096);
  let odd = 0;
  for (const b of sample) {
    if (b === 0) return false;
    if (b < 9 || (b > 13 && b < 32 && b !== 27)) odd++;
  }
  return odd <= sample.length * 0.01;
}

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    return null; // A format this browser can't draw. The fax will improvise.
  } finally {
    URL.revokeObjectURL(url);
  }
}

// How colorful an image is, from 0 (fax) to 1 (not fax)
function colorfulness(img) {
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, 48, 48);
  const px = ctx.getImageData(0, 0, 48, 48).data;
  let total = 0;
  for (let i = 0; i < px.length; i += 4) {
    total += (Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])) / 255;
  }
  return total / (px.length / 4);
}

// Reads the file and writes up everything wrong with it, most specific complaint first
async function inspect(file) {
  const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  const bytes = new Uint8Array(await file.slice(0, 1024 ** 2).arrayBuffer());
  const type = fileTypes.find((t) => t.magic.every((b, i) => bytes[(t.at || 0) + i] === b));
  const doc = { name: file.name, ext, type, findings: [], summary: "" };
  const complain = (text) => doc.findings.push(text);

  if (!file.size) {
    doc.summary = "nothing. Absolutely nothing";
    complain("This document is empty, much like the Office's heart. Please attach a document with something in it.");
    return doc;
  }
  if (type && ext && !type.ext.includes(ext)) {
    complain(`This file calls itself a .${ext}, but it is actually a ${type.name}. Lying on a federal form is a federal offense. We'll let it slide. Once.`);
  }

  if (type?.image) {
    doc.image = await loadImage(file);
    if (doc.image) {
      const { naturalWidth: w, naturalHeight: h } = doc.image;
      const color = Math.round(colorfulness(doc.image) * 100);
      doc.summary = `a ${type.name}, ${w.toLocaleString()} × ${h.toLocaleString()} pixels, ${color}% color`;
      if (w > h) complain(`This document is sideways (${w.toLocaleString()} × ${h.toLocaleString()}). Faxes are portrait. Please rotate your monitor and try again.`);
      if (color > 12) complain(`We detected ${color}% color. Faxes come in one color: fax. Please remove the other colors and try again.`);
    }
  } else if (type?.name === "PDF") {
    const pages = (new TextDecoder("latin1").decode(bytes).match(/\/Type\s*\/Page(?!s)/g) || []).length;
    if (pages) {
      doc.summary = `a PDF, ${plural(pages, "page")}`;
      if (pages > 1) complain(`This PDF has ${pages} pages. Our fax machine takes one page at a time. Please upload ${pages} separate faxes, in order, without stapling them.`);
    }
  } else if (type) {
    doc.summary = ["docx", "xlsx", "pptx", "odt", "pages", "key", "numbers"].includes(ext)
      ? `an office document, which is a ZIP archive in a trench coat`
      : "a ZIP archive";
    complain("This document is a box of other documents. We asked for one document. Please unzip your feelings and try again.");
  } else if (looksLikeText(bytes)) {
    doc.text = new TextDecoder().decode(bytes);
    const words = (doc.text.match(/\S+/g) || []).length;
    const es = (doc.text.match(/e/gi) || []).length;
    const garys = (doc.text.match(/\bgary\b/gi) || []).length;
    const firstLine = doc.text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || "";
    doc.summary = `a text document, ${plural(words, "word")}`;
    if (es) complain(`This document contains ${plural(es, "letter E")}. You just wrote seven whole words without a single one. We expected better.`);
    if (garys) complain(`This document mentions Gary ${garys === 1 ? "once" : `${garys} times`}. Gary has asked not to be mentioned. Gary is blushing.`);
    if (applicant && doc.text.toLowerCase().includes(applicant.name.toLowerCase())) {
      complain(`This document mentions ${applicant.name}. ${applicant.name} is not a supporting document. ${applicant.name} is the applicant.`);
    }
    if (firstLine) {
      const quote = firstLine.length > 60 ? `${firstLine.slice(0, 57)}…` : firstLine;
      complain(`Your document begins: "${quote}" We have read enough.`);
    }
  }

  doc.summary ||= `a .${ext || "mystery"} file, ${formatSize(file.size)} of who knows what`;
  const age = Date.now() - file.lastModified;
  if (age >= 0 && age < 864e5) complain(`This document was last changed ${formatAge(age)} ago. Supporting documents must be aged at least 30 business days, like a good cheese.`);
  if (file.size > 512 * 1024) complain(`This document weighs ${formatSize(file.size)}. Our fax machine has 56 KB of memory, and it is already using all of it.`);
  return doc;
}

// Prints the document onto a page, then faxes it: black and white, fuzzy, crooked and streaky
function fax(doc) {
  const canvas = $("fax-page");
  const W = (canvas.width = 425), H = (canvas.height = 550);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#000";
  ctx.font = "9px ui-monospace, Menlo, monospace";
  ctx.fillText(`FEB 30 ${new Date().getFullYear()} 13:62  FROM: OAR FAX 2  TO: OAR FAX 2  P.01/01`, 20, 18);

  ctx.save();
  ctx.translate(W / 2, H / 2 + 10);
  ctx.rotate((Math.random() - 0.5) * 0.04);
  let boxW = W - 52, boxH = H - 80;
  if (doc.image) {
    let { naturalWidth: w, naturalHeight: h } = doc.image;
    if (w > h) {
      ctx.rotate(Math.PI / 2); // Faxes are portrait. We fixed it for you.
      [boxW, boxH] = [boxH, boxW];
    }
    const scale = Math.min(boxW / w, boxH / h);
    ctx.drawImage(doc.image, (-w * scale) / 2, (-h * scale) / 2, w * scale, h * scale);
  } else if (doc.text) {
    ctx.font = "10px ui-monospace, Menlo, monospace";
    const perLine = Math.floor(boxW / ctx.measureText("M").width);
    const lines = doc.text.split(/\r?\n/).flatMap((l) => l.match(new RegExp(`.{1,${perLine}}`, "g")) || [""]);
    lines.slice(0, Math.floor(boxH / 13)).forEach((line, i) => ctx.fillText(line, -boxW / 2, -boxH / 2 + 10 + i * 13));
  } else {
    ctx.textAlign = "center";
    ctx.font = "bold 22px ui-monospace, Menlo, monospace";
    ctx.fillText("SUPPORTING DOCUMENT", 0, -40);
    ctx.font = "13px ui-monospace, Menlo, monospace";
    const name = doc.name.length > 40 ? `${doc.name.slice(0, 39)}…` : doc.name;
    ctx.fillText(name, 0, -8);
    ctx.fillText(`(${doc.type?.name || `.${doc.ext || "mystery"} file`})`, 0, 14);
    ctx.font = "bold 15px ui-monospace, Menlo, monospace";
    ctx.fillText("CONTENTS: ILLEGIBLE", 0, 60);
  }
  ctx.restore();

  // Dither to black and white with a little noise, then add the streaks every fax machine adds
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const page = ctx.getImageData(0, 0, W, H);
  const px = page.data;
  for (let y = 0; y < H; y++) {
    const streak = Math.random() < 0.01;
    const faded = Math.random() < 0.03;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const gray = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2] + (Math.random() - 0.5) * 50 + (faded ? 60 : 0);
      const ink = streak ? Math.random() < 0.7 : gray < (bayer[(y % 4) * 4 + (x % 4)] + 0.5) * 16;
      px[i] = ink ? 38 : 246;
      px[i + 1] = ink ? 34 : 241;
      px[i + 2] = ink ? 30 : 226;
    }
  }
  ctx.putImageData(page, 0, 0);
  $("fax").hidden = false;
}

let docTries = 0;
let scanId = 0;
const usedComplaints = new Set();
const fallbackComplaints = [
  (doc) => `We received a .${(doc.ext || "file").toUpperCase()}. We require a fax. Please print it, fax it to yourself, then upload the fax.`,
  () => "This appears to be a photo of a fax. We need the fax itself. Please upload the fax, not a picture of it.",
];
$("doc").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  const err = $("doc-error");
  const id = ++scanId;
  done.doc = false;
  $("fax").hidden = true;
  if (!file) return;
  e.target.value = "";
  err.textContent = "Scanning document…";
  const [doc] = await Promise.all([inspect(file), wait(1200)]);
  if (id !== scanId) return; // They picked another file mid-scan
  err.textContent = `Scanning document… found ${doc.summary}.`;
  await wait(1400);
  if (id !== scanId) return;
  docTries++;
  if (docTries < 3) {
    const complaint = doc.findings.find((f) => !usedComplaints.has(f)) || fallbackComplaints[docTries - 1](doc);
    usedComplaints.add(complaint);
    err.textContent = complaint;
    return;
  }
  done.doc = true;
  fax(doc);
  err.innerHTML = '<span class="ok">✓ Close enough. We faxed it to ourselves. The fee has been waived, because there wasn\'t one.</span>';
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
