const applicant = Records.applicantOrStandIn;
const done = {
  applicant: false, door: false, street: false, city: false,
  date: false, reason: false, fee: false, signature: false, witness: false,
};

if (!applicant) {
  $("gate").hidden = false;
} else {
  $("form").hidden = false;
}

/* ---------- 1. APPLICANT NUMBER: typed right to left ---------- */
const appInput = $("applicant");
const appDigits = () => appInput.value.replace(/\D/g, "");
const realNumber = applicant ? String(applicant.number) : "";
const wrongNumber = [
  "That applicant number belongs to someone else. They say hi.",
  "No record found. Have you tried being someone else?",
  "That number was retired in 1994 after a clerical incident.",
];
let wrongTries = 0;

appInput.addEventListener("beforeinput", (e) => {
  if (e.inputType === "insertText") {
    e.preventDefault();
    appInput.value = e.data + appInput.value;
  } else if (e.inputType === "deleteContentBackward") {
    e.preventDefault();
    appInput.value = appInput.value.slice(1);
  } else if (e.inputType === "insertFromPaste" || e.inputType === "insertFromDrop") {
    e.preventDefault();
    $("applicant-error").textContent = "Pasted numbers arrive left to right, which is the wrong way. Please type it in by hand.";
    shake(appInput);
    return;
  } else {
    return;
  }
  appInput.setSelectionRange(0, 0);
  done.applicant = false;
  $("applicant-error").textContent = "";
});

appInput.addEventListener("change", () => {
  const typed = appDigits();
  const err = $("applicant-error");
  if (!typed) return;
  if (typed === realNumber) {
    done.applicant = true;
    err.innerHTML = '<span class="ok">✓ Applicant verified. Welcome back.</span>';
    return;
  }
  if ([...typed].reverse().join("") === realNumber) {
    err.textContent = "That's your number backwards. Applicant numbers are entered right to left, so you'll need to type it backwards to get it forwards.";
  } else {
    err.textContent = wrongNumber[wrongTries++ % wrongNumber.length];
  }
  shake(appInput);
});

$("forgot").addEventListener("click", () => {
  $("recover").hidden = false;
  $("security").focus();
});

$("security-check").addEventListener("click", async () => {
  const answer = $("security").value.trim().toLowerCase();
  const out = $("security-result");
  if (answer !== applicant.name.toLowerCase()) {
    out.textContent = `Incorrect. Hint: it rhymes with "${applicant.name.toLowerCase() === "kevin" ? "heaven" : "your name"}".`;
    shake($("security"));
    return;
  }
  out.textContent = "Verifying identity…";
  await wait(1500);
  out.textContent = `For security, applicant numbers can only be shown in words: ${numberToWords(applicant.number)}.`;
});

/* ---------- 2. OLD ADDRESS: draw your front door ---------- */
if (applicant) {
  const a = applicant.address || {};
  const lines = [a.street, a.apt, [a.city, a.state].filter(Boolean).join(", "), a.country].filter(Boolean);
  $("on-file").textContent = lines.join("\n") || "No address on file";
  if (applicant.mailTo && a.city && applicant.mailTo !== a.city) {
    $("on-file").textContent += `\n(Mail currently routed to ${applicant.mailTo})`;
  }
}

const door = $("door");
const ctx = door.getContext("2d");
let drawing = false;
let inkPoints = 0;
let doorSubmissions = 0;

function doorPoint(e) {
  const r = door.getBoundingClientRect();
  return [(e.clientX - r.left) * (door.width / r.width), (e.clientY - r.top) * (door.height / r.height)];
}
door.addEventListener("pointerdown", (e) => {
  drawing = true;
  door.setPointerCapture(e.pointerId);
  ctx.beginPath();
  ctx.moveTo(...doorPoint(e));
});
door.addEventListener("pointermove", (e) => {
  if (!drawing) return;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#23201a";
  ctx.lineTo(...doorPoint(e));
  ctx.stroke();
  inkPoints++;
});
door.addEventListener("pointerup", () => { drawing = false; });
door.addEventListener("pointercancel", () => { drawing = false; });

$("door-clear").addEventListener("click", () => {
  ctx.clearRect(0, 0, door.width, door.height);
  inkPoints = 0;
  done.door = false;
  $("door-error").textContent = "";
});

const critiques = [
  "Our art department rated your door 3/10. \"Derivative.\" Accepted.",
  "Our art department rated your door 6/10. \"Bold use of rectangle.\" Accepted.",
  "Our art department rated your door 2/10 but cried a little. Accepted.",
];
$("door-submit").addEventListener("click", async () => {
  const err = $("door-error");
  if (inkPoints < 25) {
    err.textContent = inkPoints ? "That's a doorknob at best. We need the whole door." : "That's a wall. Doors have more going on.";
    shake(door);
    return;
  }
  if (doorSubmissions++ === 0) {
    err.textContent = "Your door has been rejected for not having a mail slot. Please add a mail slot. This is a change of address form.";
    return;
  }
  err.textContent = "Sending to the art department…";
  await wait(1200);
  done.door = true;
  err.innerHTML = `<span class="ok">✓ ${critiques[Math.floor(Math.random() * critiques.length)]}</span>`;
});

/* ---------- 3. NEW STREET: phonetic alphabet only ---------- */
const nato = {
  alfa: "A", alpha: "A", bravo: "B", charlie: "C", delta: "D", echo: "E", foxtrot: "F", golf: "G",
  hotel: "H", india: "I", juliett: "J", juliet: "J", kilo: "K", lima: "L", mike: "M", november: "N",
  oscar: "O", papa: "P", quebec: "Q", romeo: "R", sierra: "S", tango: "T", uniform: "U", victor: "V",
  whiskey: "W", "x-ray": "X", xray: "X", yankee: "Y", zulu: "Z",
  zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8",
  niner: "9", space: " ", dash: "-", stop: ".",
};
const natoByLetter = Object.fromEntries(Object.entries(nato).reverse().map(([w, c]) => [c, w]));
let newStreet = "";

$("nato").addEventListener("input", (e) => {
  const words = e.target.value.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const err = $("nato-error");
  err.textContent = "";
  let out = "";
  for (const w of words) {
    if (w in nato) {
      out += nato[w];
    } else if (w === "nine") {
      out += "?";
      err.textContent = `"Nine" sounds like "nein" over the radio, and our clerk is sensitive to rejection. Say "niner".`;
    } else {
      out += "?";
      const guess = natoByLetter[w[0].toUpperCase()];
      err.textContent = `"${w}" is not a word our clerk knows.` + (guess ? ` Did you mean "${guess}"?` : "");
    }
  }
  newStreet = out.trim();
  $("nato-out").textContent = out || "nothing yet";
  done.street = !out.includes("?") && /\d/.test(out) && /[A-Z]{2,}/.test(out);
});

/* ---------- 4. NEW CITY: alphabetized for sorting ---------- */
let filedCity = "";
$("new-city").addEventListener("input", (e) => {
  const letters = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
  filedCity = [...letters].sort().join("");
  $("city-sorted").textContent = filedCity;
  $("city-filed").hidden = $("city-ok-row").hidden = !letters;
  $("city-ok").checked = false;
  done.city = false;
});
$("city-ok").addEventListener("change", (e) => {
  done.city = e.target.checked && filedCity.length > 1;
  if (e.target.checked) toast(`Your mail will now be addressed to ${filedCity}. It's the same place, just tidier.`);
});

/* ---------- 5. MOVE DATE: days since March 3, 1847 ---------- */
const founding = Date.UTC(1847, 2, 3);
let dayN = 0;
const steps = [10000, 1000, 100, 10, 1, -1];
for (const step of steps) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn small";
  b.textContent = (step > 0 ? "+" : "−") + Math.abs(step).toLocaleString();
  b.addEventListener("click", () => {
    dayN = Math.max(0, dayN + step);
    renderDay();
  });
  $("day-buttons").append(b);
}
function renderDay() {
  const d = new Date(founding + dayN * 864e5);
  $("day-n").textContent = dayN.toLocaleString();
  $("day-date").textContent = d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const daysFromToday = (d - Date.now()) / 864e5;
  const err = $("day-error");
  done.date = false;
  if (dayN === 0) err.textContent = "";
  else if (daysFromToday < -365) err.textContent = "Moves more than a year ago require Form 88-C-R (Retroactive), which is not available online, offline, or at all.";
  else if (daysFromToday > 60) err.textContent = "We can't process moves you haven't made yet. Please move first, then come back. We'll wait.";
  else {
    done.date = true;
    err.innerHTML = '<span class="ok">✓ Date accepted. Only took a few thousand days.</span>';
  }
}
renderDay();

/* ---------- 6. REASON: vowels only ---------- */
const reasonNotes = {
  job: "Congratulations on the job. Please do not tell your new employer about this form.",
  scenery: "We also needed a change of scenery once. We replaced the carpet in 1978.",
  "ghosts-nice": "Friendly ghosts are still ghosts. We understand.",
  "ghosts-mean": "The Office does not forward mail to or from ghosts. Please notify them separately.",
  drums: "Noted. The Office has flagged your old neighbor for a follow-up. (We won't follow up.)",
};
const explain = $("explain-text");
function checkReason() {
  const picked = document.querySelector('input[name="reason"]:checked');
  const count = explain.value.replace(/[^aeiou]/gi, "").length;
  $("explain-count").textContent = count;
  done.reason = !!picked && (picked.value !== "other" || count >= 20);
}
for (const radio of document.querySelectorAll('input[name="reason"]')) {
  radio.addEventListener("change", () => {
    $("explain").hidden = radio.value !== "other";
    $("reason-error").textContent = "";
    if (reasonNotes[radio.value]) toast(reasonNotes[radio.value], 3600);
    checkReason();
  });
}
explain.addEventListener("beforeinput", (e) => {
  if (e.data && /[^aeiou\s.,!?'-]/i.test(e.data)) {
    e.preventDefault();
    $("reason-error").textContent = `"${e.data}" is a consonant. Consonants are reserved for official use.`;
  }
});
explain.addEventListener("input", () => {
  $("reason-error").textContent = "";
  checkReason();
});

/* ---------- 7. FEE: exact change only ---------- */
let cents = 0;
const renderCoins = () => { $("coin-total").textContent = `$${(cents / 100).toFixed(2)}`; };
for (const [label, value] of [["1¢", 1], ["5¢", 5], ["10¢", 10], ["25¢", 25]]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "coin";
  b.textContent = label;
  b.setAttribute("aria-label", `Insert ${label}`);
  b.addEventListener("click", () => {
    cents += value;
    const err = $("coin-error");
    err.textContent = "";
    if (cents > 37) {
      err.textContent = `You inserted $${(cents / 100).toFixed(2)}. We don't make change, so we've kept all of it as a processing fee for the processing fee. Please start again.`;
      cents = 0;
      shake($("coins"));
    } else if (cents === 37) {
      err.innerHTML = '<span class="ok">✓ Exact change. The Office thanks you for your $0.37.</span>';
    }
    done.fee = cents === 37;
    renderCoins();
  });
  $("coins").append(b);
}
$("coin-return").addEventListener("click", () => {
  if (!cents) return;
  toast("The coin return is decorative.");
});
renderCoins();

/* ---------- 8. SIGNATURE: press and hold ---------- */
const hold = $("hold");
const HOLD_MS = 5000;
let holdStart = 0;
let holdFrame = 0;
let smudges = 0;

function holdTick() {
  const p = Math.min(1, (performance.now() - holdStart) / HOLD_MS);
  $("hold-fill").style.width = `${p * 100}%`;
  $("hold-label").textContent = p < 1 ? `Signing… ${Math.ceil((1 - p) * HOLD_MS / 1000)}` : "Signed";
  if (p < 1) {
    holdFrame = requestAnimationFrame(holdTick);
  } else {
    done.signature = true;
    holdStart = 0;
    hold.classList.add("hold--done");
    $("hold-error").innerHTML = '<span class="ok">✓ Signature received. It\'s beautiful. We\'ll never look at it.</span>';
  }
}
function startHold(e) {
  if (done.signature) return;
  e.preventDefault();
  holdStart = performance.now();
  $("hold-error").textContent = "";
  holdFrame = requestAnimationFrame(holdTick);
}
function stopHold() {
  if (!holdStart || done.signature) return;
  cancelAnimationFrame(holdFrame);
  holdStart = 0;
  $("hold-fill").style.width = "0%";
  $("hold-label").textContent = "Press and hold to sign";
  const smudge = ["Signature smudged. Please hold still.", "You let go. Commitment issues have been noted in your file.",
    "Smudged again. Try thinking about something calming, like paperwork."];
  $("hold-error").textContent = smudge[smudges++ % smudge.length];
}
hold.addEventListener("pointerdown", startHold);
hold.addEventListener("pointerup", stopHold);
hold.addEventListener("pointerleave", stopHold);
hold.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) startHold(e); });
hold.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stopHold(); });

/* ---------- 9. WITNESS: two people, one second ---------- */
let youAt = 0;
let witnessFails = 0;
let gerald = false;
$("witness-you").addEventListener("click", () => {
  if (done.witness) return;
  youAt = performance.now();
  if (gerald) {
    done.witness = true;
    $("witness-them").textContent = "Witnessed by Gerald 🌿";
    $("witness-error").innerHTML = '<span class="ok">✓ Gerald has witnessed your change of address. He has done this before.</span>';
    return;
  }
  $("witness-error").textContent = "Waiting for your witness…";
  setTimeout(() => {
    if (done.witness || !youAt || performance.now() - youAt < 1000) return;
    youAt = 0;
    witnessFails++;
    if (witnessFails >= 3) {
      gerald = true;
      $("witness-error").textContent = "No witness? The office fern, Gerald 🌿, has agreed to witness for you. Click your button once more.";
    } else {
      $("witness-error").textContent = "Your witness didn't show up in time. Witnesses have one second. It's in the handbook.";
    }
  }, 1050);
});
$("witness-them").addEventListener("click", () => {
  if (done.witness) return;
  if (youAt && performance.now() - youAt <= 1000) {
    done.witness = true;
    $("witness-error").innerHTML = '<span class="ok">✓ Witnessed. Please thank your witness, or yourself, depending.</span>';
  } else {
    $("witness-error").textContent = "The witness can't go first. That's not witnessing, that's predicting.";
  }
});

/* ---------- SUBMIT: take a number ---------- */
const labels = {
  applicant: "Applicant number has not been verified.",
  door: "Your front door drawing has not been accepted.",
  street: "The clerk didn't catch your new street (it needs a number and a street name).",
  city: "You haven't confirmed your alphabetized city.",
  date: "Move date has not been accepted.",
  reason: "Reason for moving is missing or not explained in enough vowels.",
  fee: "The $0.37 fee has not been paid in exact change.",
  signature: "The form has not been signed.",
  witness: "The form has not been witnessed.",
};

$("take-number").addEventListener("click", async () => {
  const btn = $("take-number");
  const mine = Math.floor(Math.random() * 20) + 40;
  let now = mine - Math.floor(Math.random() * 6) - 9;
  btn.disabled = true;
  btn.textContent = "Please wait to be called";
  $("form-error").textContent = "";
  $("queue").hidden = false;
  $("queue-mine").textContent = mine;
  $("queue-now").textContent = now;
  let hiccup = false;
  while (now < mine) {
    await wait(700 + Math.random() * 900);
    if (!hiccup && now === mine - 3) {
      hiccup = true;
      now -= 1;
      toast(`Now serving ${now}. Sorry, ${now} came back. They forgot a pen.`);
    } else {
      now++;
    }
    $("queue-now").textContent = now;
  }
  toast(`Now serving ${mine}. Please proceed to window 4.`);
  await wait(1200);

  const missing = Object.keys(done).filter((k) => !done[k]);
  if (missing.length) {
    $("form-error").textContent = `Window 4 has reviewed your form and found ${missing.length} problem${missing.length > 1 ? "s" : ""}: ` +
      missing.map((k) => labels[k]).join(" ") + " Please fix everything and take a new number.";
    btn.disabled = false;
    btn.textContent = "Take a new number";
    $("queue").hidden = true;
    shake($("form-error"));
    return;
  }

  const moveDate = new Date(founding + dayN * 864e5).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
  Records.addressChange = { street: newStreet, city: filedCity, moveDay: dayN, filedAt: new Date().toISOString() };
  btn.textContent = "Called";
  showModal(`Your mail will be forwarded to ${newStreet}, ${filedCity} starting ${moveDate} (day ${dayN.toLocaleString()}). ` +
    `Mail sent to your old address will continue to be delivered there, out of respect for tradition. ` +
    `Please allow 6–8 weeks for us to lose this form.`);
});
