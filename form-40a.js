// Form 40-A: Appeal a Decision. Every step is beatable. Eventually.
const applicant = Records.applicantOrStandIn;
const done = {
  deadline: false, maze: false, ad: false, oath: false, haiku: false,
  argument: false, custody: false, jury: false, signature: false,
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const ok = (target, text) => {
  target.replaceChildren();
  const span = document.createElement("span");
  span.className = "ok";
  span.textContent = text;
  target.append(span);
};
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
}

if (!applicant) {
  $("gate").hidden = false;
} else {
  $("form").hidden = false;
}

/* ---------- THE DECISION ---------- */
const decisionNo = `D-${Math.floor(Math.random() * 90000) + 10000}`;
if (applicant) {
  const filed = new Date(applicant.filedAt);
  $("decision").append(
    el("p", { className: "decision__label", textContent: `Decision being appealed · ${decisionNo}` }),
    el("p", { className: "decision__title", textContent: "Form 27B/6: DENIED (in advance)" }),
    el("p", { className: "decision__text", textContent: `Issued ${formatFiledDate(filed.toISOString())}, three seconds before your application was received, for efficiency. Reason given: "Pending."` }),
  );
}

/* ---------- 1. DEADLINE: extensions all the way down ---------- */
const nestLevels = [
  { form: "Form 40-A-X", title: "Request to Extend the Filing Deadline", kind: "check", label: "I request an extension." },
  { form: "Form 40-A-X-X", title: "Request to Extend the Deadline for the Extension Request", kind: "select", label: "Reason for lateness", options: ["I was filling out Form 40-A", "I was filling out Form 40-A-X", "Gary"] },
  { form: "Form 40-A-X-X-X", title: "Sincerity Verification", kind: "text", label: 'Type "please"', answer: "please" },
  { form: "Form 40-A-X-X-X-X", title: "Final Extension of the Previous Extensions", kind: "check", label: "I promise this is the last one." },
  { form: "Form 40-A-X-X-X-X-X", title: "Grant", kind: "button", label: "Grant all extensions" },
];
function buildNest(depth) {
  const lvl = nestLevels[depth];
  const box = el("div", { className: "nest__form" });
  box.style.setProperty("--depth", depth);
  box.append(el("p", { className: "nest__title", textContent: `${lvl.form}: ${lvl.title}` }));
  const advance = () => {
    if (box.querySelector(".nest__form")) return;
    if (depth + 1 < nestLevels.length) {
      $("nest-error").textContent = depth === 0
        ? "Extension requests must also be filed before the deadline. Please request an extension for your extension request."
        : pick(["Another one. We know.", "Nearly there. (Not nearly there.)", "This one is smaller, so it's easier."]);
      box.append(buildNest(depth + 1));
    }
  };
  const id = `nest-${depth}`;
  if (lvl.kind === "check") {
    const label = el("label", { className: "check" });
    const cb = el("input", { type: "checkbox", id });
    cb.addEventListener("change", () => { if (cb.checked) { cb.disabled = true; advance(); } });
    label.append(cb, el("span", { textContent: lvl.label }));
    box.append(label);
  } else if (lvl.kind === "select") {
    const sel = el("select", { id });
    sel.add(new Option("— Choose a reason —", ""));
    lvl.options.forEach((o) => sel.add(new Option(o, o)));
    sel.addEventListener("change", () => { if (sel.value) { sel.disabled = true; advance(); } });
    box.append(el("label", { className: "sub-label", htmlFor: id, textContent: lvl.label }), sel);
  } else if (lvl.kind === "text") {
    const input = el("input", { type: "text", id });
    input.addEventListener("input", () => {
      if (input.value.trim().toLowerCase().replace(/[.!]+$/, "") === lvl.answer) { input.disabled = true; advance(); }
    });
    box.append(el("label", { className: "sub-label", htmlFor: id, textContent: lvl.label }), input);
  } else {
    const b = el("button", { type: "button", className: "btn small", textContent: lvl.label });
    b.addEventListener("click", () => {
      done.deadline = true;
      $("nest").replaceChildren(el("p", { className: "nest__granted", textContent: "All five extensions granted. Your deadline has been extended to 3 seconds ago." }));
      ok($("nest-error"), "✓ Deadline extended. You're still late, but officially.");
    });
    box.append(b);
  }
  return box;
}
$("nest").append(buildNest(0));

/* ---------- 2. MAZE: a 1985 text adventure. Type your way to Room 40-A. ---------- */
const goodDoor = String(1 + Math.floor(Math.random() * 5));
// choices: [what you can type, where it goes]
// choices: [what you type, where it goes, optional message]. Every wrong path goes a few rooms deep before it kills you.
const rooms = {
  lobby: {
    text: "YOU ARE IN THE LOBBY. A SIGN READS 'APPEALS ->' BUT THE SIGN IS UPSIDE DOWN. THERE IS A FRONT DESK, A HALLWAY, AND A STAIRCASE GOING DOWN.",
    choices: [["SIGN", "sign1"], ["HALLWAY", "hall"], ["DESK", "deskClerk"], ["STAIRS", "stairwell"]],
  },

  // SIGN: follow the signs, which lead to more signs
  sign1: {
    text: "YOU FOLLOW THE SIGN TO A SECOND SIGN. IT ALSO SAYS 'APPEALS ->'. IT IS ALSO UPSIDE DOWN.",
    choices: [["FOLLOW", "sign2"], ["FLIP SIGN", "sign1", "YOU FLIP THE SIGN RIGHT SIDE UP. IT NOW POINTS AT THE CEILING. YOU FLIP IT BACK."], ["BACK", "lobby"]],
  },
  sign2: {
    text: "A THIRD SIGN. THIS ONE IS RIGHT SIDE UP. IT SAYS 'YOU'RE GETTING WARMER.' THERE IS A DOOR MARKED 'SUPPLIES'.",
    choices: [["SUPPLIES", "closet"], ["KEEP FOLLOWING", "sign2", "THERE ARE NO MORE SIGNS. THE THIRD SIGN SEEMS SMUG ABOUT IT."], ["BACK", "lobby"]],
  },
  closet: {
    text: "A SUPPLY CLOSET. IT CONTAINS 4,000 COPIES OF FORM 27B/6, A STAPLER, AND ONE SOCK.",
    choices: [["READ FORMS", "readForms"], ["STAPLER", "stapler"], ["SOCK", "sock"], ["BACK", "lobby"]],
  },
  readForms: { dead: "YOU READ ALL 4,000 COPIES OF FORM 27B/6 TO SEE IF ANY ARE DIFFERENT. NONE ARE. IT TAKES SEVENTEEN YEARS. YOU HAVE DIED OF PAPERWORK (AND OLD AGE)." },
  stapler: { dead: "YOU PICK UP THE STAPLER. IT IS RED. A MAN APPEARS AND SAYS 'THAT'S MY STAPLER.' HE WILL NOT LEAVE. YOU HAVE DIED OF HIM NOT LEAVING." },
  sock: { dead: "YOU TAKE THE SOCK. IT WAS GARY'S. GARY HAS BEEN LOOKING FOR IT SINCE 2003. HE WAS NOT WEARING THE OTHER ONE EITHER. YOU HAVE DIED OF GARY." },

  // DESK: the clerk is busy
  deskClerk: {
    text: "THE FRONT DESK. THE CLERK IS ON THE PHONE AND HOLDS UP ONE FINGER.",
    choices: [["WAIT", "deskWait", "YOU WAIT. THE CLERK HOLDS UP A SECOND FINGER. IT IS UNCLEAR WHAT THIS MEANS."],
      ["BELL", "deskClerk", "YOU RING THE BELL. THE BELL IS DECORATIVE. THE CLERK HOLDS UP A THIRD FINGER, WHICH IS LESS FRIENDLY."],
      ["ASK", "deskNumber"], ["BACK", "lobby"]],
  },
  deskWait: {
    text: "THE CLERK HANGS UP, LOOKS DIRECTLY INTO YOUR EYES, AND PICKS THE PHONE BACK UP.",
    choices: [["WAVE", "deskFriend", "YOU WAVE. THE CLERK WAVES BACK. YOU ARE NOW FRIENDS. THIS CHANGES NOTHING."],
      ["COUGH", "deskWait", "YOU COUGH POLITELY. THE CLERK SLIDES YOU A COUGH DROP WITHOUT LOOKING UP."], ["BACK", "lobby"]],
  },
  deskFriend: {
    text: "'SINCE WE'RE FRIENDS,' THE CLERK WHISPERS, 'APPEALS IS ON THE THIRD FLOOR. TAKE THE ELEVATOR.'",
    choices: [["THIRD FLOOR", "thirdFloor"], ["ELEVATOR", "elevator"], ["BACK", "lobby"]],
  },
  thirdFloor: { dead: "YOU LOOK FOR THE THIRD FLOOR. THE BUILDING HAS TWO FLOORS. YOU WALK CONFIDENTLY INTO THE WALL WHERE IT SHOULD BE. YOU HAVE DIED OF ARCHITECTURE." },
  deskNumber: {
    text: "'TAKE A NUMBER.' THE CLERK HANDS YOU A TICKET: 4,000. THE SIGN ABOVE THE DESK SAYS 'NOW SERVING: 3'.",
    choices: [["WAIT", "deskForever"], ["COMPLAIN", "deskComplain"], ["BACK", "lobby"]],
  },
  deskForever: { dead: "YOU WAIT FOR NUMBER 4,000. NOW SERVING: 4. YOUR HAIR GROWS PAST YOUR KNEES. NOW SERVING: 5. YOU HAVE DIED OF CUSTOMER SERVICE." },
  deskComplain: {
    text: "'COMPLAINTS ARE FILED ON FORM 40-A.' YOU REALIZE YOU ARE CURRENTLY FILLING OUT FORM 40-A.",
    choices: [["FILE COMPLAINT", "recursion"], ["BACK", "lobby"]],
  },
  recursion: { dead: "YOU FILE A COMPLAINT ABOUT FORM 40-A, ON FORM 40-A, INSIDE FORM 40-A. REALITY FOLDS IN HALF. YOU HAVE DIED OF RECURSION." },

  // HALLWAY: restrooms, break rooms, and an elevator with opinions
  hall: {
    text: "A LONG HALLWAY. A SIGN SAYS 'APPEALS: BACK THE WAY YOU CAME.' THERE IS A RESTROOM AND AN ELEVATOR.",
    choices: [["RESTROOM", "restroom"], ["ELEVATOR", "elevator"], ["BACK", "lobby"]],
  },
  restroom: {
    text: "THE RESTROOM HAS BEEN OUT OF ORDER SINCE 1998. THERE IS A SECOND DOOR MARKED 'STAFF ONLY'.",
    choices: [["STAFF ONLY", "breakRoom"], ["WASH HANDS", "restroom", "THE SINK DISPENSES ONE DROP OF WATER. IT IS WARM. YOU DON'T ASK WHY."], ["BACK", "lobby"]],
  },
  breakRoom: {
    text: "THE STAFF BREAK ROOM. THERE IS A FRIDGE, A MICROWAVE, AND A NOTE: 'GARY: DO NOT TOUCH MY LUNCH. — GARY'.",
    choices: [["FRIDGE", "fridge"], ["MICROWAVE", "microwave"], ["BACK", "lobby"]],
  },
  fridge: { dead: "YOU OPEN THE FRIDGE. GARY'S LUNCH LOOKS AT YOU. YOU LOOK AT GARY'S LUNCH. GARY IS STANDING BEHIND YOU. HE HAS ALWAYS BEEN STANDING BEHIND YOU. YOU HAVE DIED OF HUBRIS." },
  microwave: { dead: "YOU MICROWAVE FISH. IN THE OFFICE. AT NOON. YOUR COWORKERS FORM A CIRCLE AROUND YOU IN SILENCE. YOU HAVE DIED OF SOCIAL CONSEQUENCES." },
  elevator: {
    text: "THE ELEVATOR ONLY GOES TO FLOORS YOU HAVE ALREADY BEEN TO. THERE ARE MANY BUTTONS. NONE ARE LABELED.",
    choices: [["LOBBY", "lobby"], ["PRESS ALL BUTTONS", "basement", "THE ELEVATOR SIGHS AND GOES DOWN. IT DOES NOT SAY WHY."], ["WAIT", "elevatorMusic"]],
  },
  elevatorMusic: {
    text: "THE DOORS CLOSE. MUZAK PLAYS. IT IS A SMOOTH JAZZ VERSION OF THE NUMBER 4. THE DOORS OPEN ON FLOOR 2.5. IT IS ALL CUBICLES. SOMEONE WAVES.",
    choices: [["EXIT", "employed"], ["STAY", "elevator", "YOU STAY IN THE ELEVATOR. THE SAXOPHONE SOLO ENDS. THE DOORS CLOSE."]],
  },
  employed: { dead: "YOU STEP ONTO FLOOR 2.5. YOU ARE IMMEDIATELY GIVEN A DESK, A BADGE, AND A RETIREMENT PLAN. YOU WORK HERE NOW. YOU HAVE DIED OF EMPLOYMENT." },

  // STAIRS: the real route (mostly)
  stairwell: {
    text: "THE STAIRWELL. ONE SIGN SAYS 'APPEALS: UP'. ANOTHER SAYS 'APPEALS: DOWN'. A THIRD SAYS 'PLEASE STOP READING SIGNS.'",
    choices: [["UP", "roof"], ["DOWN", "basement"], ["BACK", "lobby"]],
  },
  roof: {
    text: "THE ROOF. IT IS LOVELY UP HERE. A GENTLE BREEZE. BIRDS. YOU CAN SEE ALL THE WAY TO TOAD SUCK, ARKANSAS.",
    choices: [["ENJOY VIEW", "perspective"], ["DOWN", "stairwell"]],
  },
  perspective: { dead: "YOU ENJOY THE VIEW. YOU REALIZE LIFE IS MORE THAN FORMS. YOU ABANDON YOUR APPEAL AND BECOME A BEEKEEPER. YOU HAVE DIED OF PERSPECTIVE." },
  basement: {
    text: "THE BASEMENT. IT SMELLS LIKE OLD PAPER AND OLDER LUNCH. THREE DOORS ARE MARKED: 'DO NOT ENTER', 'APPEALS (TEMPORARY)', AND 'GARY'.",
    choices: [["APPEALS", "broom"], ["GARY", "gary"], ["DO NOT ENTER", "doors"]],
  },
  broom: {
    text: "A BROOM CLOSET. A PRINTED SIGN READING 'APPEALS' IS TAPED TO A BROOM. THE BROOM IS WEARING A TINY ROBE.",
    choices: [["APPEAL", "overruled"], ["BACK", "basement"]],
  },
  overruled: { dead: "YOU PRESENT YOUR APPEAL TO THE BROOM. THE BROOM LISTENS PATIENTLY, THEN DENIES IT. YOU HAVE DIED OF BEING OVERRULED BY A BROOM." },
  gary: {
    text: "GARY IS EATING LUNCH. HE HAS NOT NOTICED YOU. HE IS CHEWING VERY LOUDLY.",
    choices: [["ASK", "garyAsk"], ["SNEAK", "garySneak"], ["BACK", "basement"]],
  },
  garyAsk: { dead: "YOU ASK GARY WHERE ROOM 40-A IS. GARY POINTS AT HIS SANDWICH. THE SANDWICH POINTS AT YOU. YOU HAVE DIED OF EMBARRASSMENT." },
  garySneak: { dead: "YOU TRY TO SNEAK PAST GARY. GARY HAS EXCELLENT PERIPHERAL VISION AND HAS BEEN WAITING FOR THIS MOMENT HIS ENTIRE CAREER. YOU HAVE DIED OF BEING SEEN." },
  doors: {
    text: "A CORRIDOR OF FIVE IDENTICAL DOORS. A NOTE IN GARY'S HANDWRITING SAYS 'ROOM 40-A IS DOOR 1.' THE DOORS ARE RENUMBERED EVERY NIGHT.",
    choices: ["1", "2", "3", "4", "5"].map((n) => [`DOOR ${n}`, n === goodDoor ? "found" : `door${n}`]),
  },
  door1: { dead: "DOOR 1 IS GARY'S OTHER LUNCH ROOM. THERE ARE ELEVEN SANDWICHES, ALL LABELED 'GARY'. YOU HAVE DIED OF KNOWING TOO MUCH." },
  door2: { dead: "DOOR 2 OPENS ONTO A LOBBY. IT IS THE LOBBY. YOU HAVE BEEN HERE BEFORE. YOU WILL BE HERE AGAIN. YOU HAVE DIED OF DEJA VU." },
  door3: { dead: "DOOR 3 IS ROOM 40-B: APPEALS OF APPEALS. A VOICE SAYS 'NOT YET. WE HAVEN'T DENIED YOU ENOUGH.' YOU HAVE DIED OF BEING EARLY." },
  door4: { dead: "DOOR 4 IS A MIRROR. YOU SEE SOMEONE WHO HAS BEEN FILLING OUT FORMS FOR AN HOUR. YOU HAVE DIED OF SELF-REFLECTION." },
  door5: { dead: "DOOR 5 LEADS OUTSIDE INTO A THUNDERSTORM. YOU HAVE DIED OF DYSENTERY. WE DON'T KNOW HOW EITHER." },
  found: { text: "ROOM 40-A. A CLERK LOOKS UP, STARTLED. 'NOBODY FINDS THIS ROOM.' YOUR APPEAL IS ACCEPTED FOR DELIVERY." },
};
const termLog = $("term-log");
const termInput = $("term-input");
let steps = 0;
let currentRoom = "lobby";
const huh = ["I DON'T UNDERSTAND THAT.", "THAT IS NOT A VALID COMMAND. THIS IS 1985.", "SYNTAX ERROR. PLEASE CONSULT YOUR MANUAL (NOT INCLUDED)."];
let huhCount = 0;

function termPrint(text, kind = "") {
  termLog.append(el("p", { className: `terminal__line${kind ? ` terminal__line--${kind}` : ""}`, textContent: text }));
  while (termLog.children.length > 60) termLog.firstChild.remove();
  termLog.scrollTop = termLog.scrollHeight;
}
function describe(id) {
  currentRoom = id;
  const room = rooms[id];
  termPrint(typeof room.text === "function" ? room.text() : room.text);
  if (id === "found") {
    done.maze = true;
    termInput.disabled = true;
    termPrint(`DELIVERED IN ${steps} STEPS. THE BUILDING RECORD IS 2 STEPS, HELD BY DAVE, THE PIGEON FROM THE MAILROOM.`, "win");
    ok($("maze-error"), "✓ Appeal delivered to Room 40-A.");
    return;
  }
  promptChoices(room);
}
function promptChoices(room) {
  termPrint(`YOU MAY: ${room.choices.map(([cmd]) => cmd).join(", ")}`, "choices");
  termPrint("WHAT IS YOUR CHOICE?", "ask");
}
const normalize = (s) => s.toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim()
  .replace(/^(GO TO|GO|TAKE THE|TAKE|OPEN|ENTER THE|USE THE|USE|PRESS) /, "");
termInput.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const raw = termInput.value;
  termInput.value = "";
  if (!raw.trim() || done.maze) return;
  termPrint(`> ${raw.toUpperCase()}`, "you");
  const said = normalize(raw);
  const room = rooms[currentRoom];
  const match = room.choices.find(([cmd]) => {
    const want = normalize(cmd);
    return said === want || said === want.replace("DOOR ", "") || (want.length > 3 && said.includes(want));
  });
  if (!match) {
    termPrint(huh[huhCount++ % huh.length], "error");
    termPrint("WHAT IS YOUR CHOICE?", "ask");
    return;
  }
  steps++;
  $("room-steps").textContent = steps;
  const [, dest, message] = match;
  if (message) termPrint(typeof message === "function" ? message() : message);
  const nextId = typeof dest === "function" ? dest() : dest;
  const next = rooms[nextId];
  if (next.dead) {
    termPrint(next.dead, "error");
    next.onDie?.();
    termPrint("YOU RESPAWN IN THE LOBBY. THE OFFICE THANKS YOU FOR YOUR PERSISTENCE.");
    describe("lobby");
    return;
  }
  // staying in the same room just repeats the options, not the whole description
  if (nextId === currentRoom && message) promptChoices(next);
  else describe(nextId);
});
termPrint("OAR-DOS v1.0  (C) 1985 OFFICE OF ADMINISTRATIVE RECORDS");
termPrint("LOADING APPEALS.EXE ........ OK");
describe("lobby");
$("terminal").addEventListener("click", (e) => { if (!e.target.closest("button")) termInput.focus(); });

// The window buttons. None of them do what you want.
const terminal = $("terminal");
const unmaximize = () => {
  terminal.classList.remove("terminal--maximized");
  document.body.classList.remove("terminal-open");
};
$("term-close").addEventListener("click", async () => {
  if (terminal.classList.contains("terminal--closing")) return;
  terminal.classList.remove("terminal--minimized");
  unmaximize();
  terminal.classList.add("terminal--closing");
  await wait(900);
  termLog.replaceChildren();
  terminal.classList.remove("terminal--closing");
  termPrint("APPEALS.EXE HAS STOPPED UNEXPECTEDLY.", "error");
  termPrint("JUST KIDDING. GOVERNMENT PROGRAMS CANNOT BE CLOSED.");
  if (done.maze) {
    termPrint("YOUR APPEAL WAS ALREADY DELIVERED. YOU CLOSED THE WINDOW FOR FUN. WE NOTICED.", "win");
    return;
  }
  termPrint("REBOOTING... YOU HAVE LOST YOUR PROGRESS AND YOUR WAGON.", "error");
  describe("lobby");
  termInput.focus();
});
$("term-min").addEventListener("click", () => {
  unmaximize();
  const minimized = terminal.classList.toggle("terminal--minimized");
  termPrint(minimized
    ? "MINIMIZED FOR YOUR CONVENIENCE. EVERYTHING STILL WORKS. GOOD LUCK READING IT."
    : "RESTORED. THE OFFICE HOPES YOU ENJOYED THE SMALLER EXPERIENCE.");
});
function toggleMax(force) {
  terminal.classList.remove("terminal--minimized");
  const max = terminal.classList.toggle("terminal--maximized", force);
  document.body.classList.toggle("terminal-open", max);
  termPrint(max
    ? "MAXIMIZED. THE OFFICE HAS ALSO INCREASED THE FONT SIZE TO HELP. PRESS ESC TO ESCAPE (FROM THE WINDOW, NOT THE OFFICE)."
    : "RESTORED TO A REASONABLE SIZE. FOR NOW.");
  termInput.focus();
}
$("term-max").addEventListener("click", () => toggleMax());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && terminal.classList.contains("terminal--maximized")) toggleMax(false);
});

/* ---------- 3. AD: the skip button counts the wrong way ---------- */
const adSlides = [
  "Tired of forms? 😩",
  "Try MORE forms. ✨",
  "Form 27B/6: the application to submit an application.",
  "\"I submitted it twice!\" — Kevin",
  "Now with fewer revisions than Rev. 15.",
  "Form 27B/6. Ask your clerk if it's right for you.",
  "Side effects may include Form 40-A.",
];
const skipSequence = [5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7, 8, "1… just kidding", 9, "∞", null];
let adTimer = 0;
let adRestarts = 0;
function playAd() {
  clearInterval(adTimer);
  let t = 0;
  const skip = $("ad-skip");
  skip.hidden = false;
  skip.disabled = true;
  $("ad").classList.add("ad--playing");
  adTimer = setInterval(() => {
    $("ad-text").textContent = adSlides[Math.floor(t / 2) % adSlides.length];
    const s = skipSequence[Math.min(t, skipSequence.length - 1)];
    if (s === null) {
      skip.disabled = false;
      skip.textContent = "Skip ad ⏭";
    } else {
      skip.textContent = `Skip ad in ${s}`;
    }
    t++;
  }, 1000);
}
$("ad-screen").addEventListener("click", () => {
  if (done.ad) return;
  if (!$("ad").classList.contains("ad--playing")) {
    playAd();
    return;
  }
  adRestarts++;
  $("ad-error").textContent = "You clicked the ad. Thank you for your interest in Form 27B/6! The ad has restarted so you can enjoy it again.";
  playAd();
});
let skipConfirm = false;
$("ad-skip").addEventListener("click", () => {
  if (!skipConfirm) {
    skipConfirm = true;
    $("ad-skip").textContent = "Are you sure? You'll miss the ending. Click again to skip.";
    return;
  }
  clearInterval(adTimer);
  done.ad = true;
  $("ad-skip").hidden = true;
  $("ad").classList.remove("ad--playing");
  $("ad-text").textContent = "The ending: Gary goes to lunch.";
  ok($("ad-error"), adRestarts ? `✓ Ad skipped after ${adRestarts + 1} viewings. You're a fan.` : "✓ Ad skipped. You missed the ending. (Gary goes to lunch.)");
});

/* ---------- 4. OATH: keep your hand on the drifting rulebook ---------- */
const oathWords = "I solemnly swear to tell the truth, the whole truth, and nothing but the forms, so help me Gary.".split(" ");
const oathArea = $("oath");
const book = $("oath-book");
let oathProgress = 0;
let onBook = false;
let oathRunning = false;
let lastFrame = 0;
book.addEventListener("pointerenter", () => { onBook = true; });
book.addEventListener("pointerleave", () => { onBook = false; });
book.addEventListener("pointerdown", () => { onBook = true; });
// The rulebook cart wanders: a new random destination and speed every second or two
let bookPos = { x: 0, y: 0 };
let bookTarget = { x: 0, y: 0 };
let bookSpeed = 120;
let retargetIn = 0;
function oathTick(now) {
  if (!oathRunning) return;
  const dt = Math.min(64, now - (lastFrame || now));
  lastFrame = now;
  const w = oathArea.clientWidth - book.offsetWidth;
  const h = oathArea.clientHeight - book.offsetHeight;
  retargetIn -= dt;
  const dx = bookTarget.x - bookPos.x;
  const dy = bookTarget.y - bookPos.y;
  const dist = Math.hypot(dx, dy);
  if (retargetIn <= 0 || dist < 4) {
    bookTarget = { x: Math.random() * w, y: Math.random() * h };
    bookSpeed = 60 + Math.random() * 220;
    retargetIn = 700 + Math.random() * 1600;
  } else {
    const move = Math.min(dist, (bookSpeed * dt) / 1000);
    bookPos = { x: bookPos.x + (dx / dist) * move, y: bookPos.y + (dy / dist) * move };
  }
  book.style.transform = `translate(${bookPos.x}px, ${bookPos.y}px)`;
  oathProgress = onBook ? Math.min(1, oathProgress + dt / 9000) : Math.max(0, oathProgress - dt / 3000);
  const n = Math.floor(oathProgress * oathWords.length);
  $("oath-text").textContent = `"${oathWords.slice(0, n).join(" ")}${n < oathWords.length ? " …" : ""}"`;
  book.classList.toggle("oath__book--held", onBook);
  if (oathProgress >= 1) {
    oathRunning = false;
    done.oath = true;
    book.classList.add("oath__book--done");
    ok($("oath-error"), "✓ Sworn in. Your hand may now leave the rulebook. The rulebook thanks you.");
    return;
  }
  if (!onBook && oathProgress > 0) $("oath-error").textContent = "Your hand left the rulebook. The oath is being un-read.";
  else $("oath-error").textContent = "";
  requestAnimationFrame(oathTick);
}
$("oath-start").addEventListener("click", () => {
  if (oathRunning || done.oath) return;
  oathRunning = true;
  $("oath-start").hidden = true;
  lastFrame = 0;
  requestAnimationFrame(oathTick);
});

/* ---------- 5. HAIKU: 5-7-5, including "appeal" ---------- */
function syllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/([aeiouy]l)e$/, "$1").replace(/^y/, "");
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}
const lineCount = (line) => line.split(/\s+/).filter(Boolean).reduce((s, w) => s + syllables(w), 0);
const targets = [5, 7, 5];
const haikuInputs = targets.map((n, i) => {
  const id = `haiku-${i}`;
  const input = el("input", { type: "text", id, spellcheck: false });
  const count = el("span", { className: "haiku__count", textContent: `0/${n}` });
  const row = el("div", { className: "haiku__row" });
  row.append(el("label", { className: "sub-label", htmlFor: id, textContent: `Line ${i + 1}` }), input, count);
  $("haiku").append(row);
  input.addEventListener("input", checkHaiku);
  return { input, count, n };
});
function checkHaiku() {
  let good = true;
  for (const { input, count, n } of haikuInputs) {
    const c = lineCount(input.value);
    count.textContent = `${c}/${n}`;
    count.classList.toggle("haiku__count--ok", c === n);
    if (c !== n) good = false;
  }
  const text = haikuInputs.map((h) => h.input.value).join(" ");
  const err = $("haiku-error");
  done.haiku = false;
  if (!good) { err.textContent = ""; return; }
  if (!/\bappeal\b/i.test(text)) { err.textContent = "Lovely, but the haiku must include the word \"appeal\". This is a legal document."; return; }
  done.haiku = true;
  ok(err, "✓ A haiku. The poetry clerk rates it 2/10, \"moving\".");
}

/* ---------- 6. OBJECTION: opposing counsel strikes your words ---------- */
const argument = $("argument");
const stricken = [];
const objections = ["leading the witness", "hearsay", "speculation", "badgering the form", "irrelevant", "too relevant", "assumes facts not in evidence", "it's a weird word"];
const counsel = ["Opposing counsel", "Gary (representing the Office)", "A man in a cape"];
let objectionsLeft = 10;
const wordsOf = (s) => s.toLowerCase().match(/[a-z']+/g) || [];
let lastLen = 0;
argument.addEventListener("input", () => {
  const err = $("argument-error");
  const text = argument.value;
  const typedSpace = text.length > lastLen && /\s$/.test(text);
  lastLen = text.length;
  const words = wordsOf(text);
  const repeat = words.find((w) => stricken.includes(w));
  if (repeat) {
    argument.value = text.replace(new RegExp(`\\b${repeat}\\b`, "gi"), "").replace(/\s{2,}/g, " ");
    err.textContent = `Sustained. "${repeat}" was already stricken from the record. It has been stricken again.`;
  } else if (typedSpace && objectionsLeft > 0 && words.length > 2 && Math.random() < 0.2) {
    const w = words.at(-1);
    if (w.length > 2) {
      objectionsLeft--;
      stricken.push(w);
      argument.value = text.replace(new RegExp(`\\b${w}\\b(?!.*\\b${w}\\b)`, "i"), "").replace(/\s{2,}/g, " ");
      err.textContent = `OBJECTION! ${pick(counsel)} objects to "${w}": ${pick(objections)}. Sustained. "${w}" has been stricken and may not be used again.`;
      $("stricken").hidden = false;
      $("stricken-list").textContent = stricken.join(", ");
      shake(argument);
      if (objectionsLeft === 0) toast("Opposing counsel has lost their voice. No further objections.");
    }
  }
  const count = wordsOf(argument.value).length;
  $("arg-count").textContent = count;
  done.argument = count >= 30;
  if (done.argument && !err.textContent.startsWith("OBJECTION")) ok(err, "✓ Argument entered into the record, minus the stricken parts.");
});

/* ---------- 7. CHAIN OF CUSTODY: a memory game with clerks ---------- */
const clerkNames = [["Gary", "🥪"], ["Brenda", "🖨️"], ["Linda", "📎"], ["Doug", "☕"]];
const clerkButtons = clerkNames.map(([name, icon], i) => {
  const b = el("button", { type: "button", className: `clerk clerk--${i}`, disabled: true });
  b.append(el("span", { className: "clerk__icon", textContent: icon }), el("span", { textContent: name }));
  b.addEventListener("click", () => pressClerk(i));
  $("clerks").append(b);
  return b;
});
let sequence = [];
let input = [];
let target = 6;
let custodyFails = 0;
let showing = false;
const custodyMisses = [
  "The evidence was handed to the wrong clerk. It is now Doug's coffee coaster.",
  "Wrong clerk. Brenda has photocopied the evidence 400 times. Starting over.",
  "Linda has stapled the evidence to itself. Starting over.",
  "Gary is eating the evidence. Starting over.",
];
async function showSequence() {
  showing = true;
  clerkButtons.forEach((b) => { b.disabled = true; });
  $("custody-round").textContent = `Round ${sequence.length - 2} · watch carefully (${sequence.length} handoffs)`;
  await wait(500);
  for (const i of sequence) {
    clerkButtons[i].classList.add("clerk--lit");
    await wait(550);
    clerkButtons[i].classList.remove("clerk--lit");
    await wait(220);
  }
  showing = false;
  input = [];
  clerkButtons.forEach((b) => { b.disabled = false; });
  $("custody-round").textContent = `Your turn: repeat ${sequence.length} handoffs`;
}
function startCustody() {
  sequence = Array.from({ length: 3 }, () => Math.floor(Math.random() * 4));
  showSequence();
}
async function pressClerk(i) {
  if (showing || done.custody) return;
  clerkButtons[i].classList.add("clerk--lit");
  setTimeout(() => clerkButtons[i].classList.remove("clerk--lit"), 180);
  input.push(i);
  if (sequence[input.length - 1] !== i) {
    custodyFails++;
    if (custodyFails === 4) target = 5;
    if (custodyFails === 7) target = 4;
    $("custody-error").textContent = custodyMisses[(custodyFails - 1) % custodyMisses.length] +
      (custodyFails === 4 || custodyFails === 7 ? ` The clerks are tired. You now only need ${target} handoffs.` : "");
    await wait(900);
    startCustody();
    return;
  }
  if (input.length === sequence.length) {
    if (sequence.length >= target) {
      done.custody = true;
      clerkButtons.forEach((b) => { b.disabled = true; });
      $("custody-round").textContent = "";
      ok($("custody-error"), "✓ Chain of custody intact. The evidence has been touched by everyone and is now inadmissible, but filed.");
      return;
    }
    $("custody-error").textContent = "";
    sequence.push(Math.floor(Math.random() * 4));
    await wait(500);
    showSequence();
  }
}
$("custody-start").addEventListener("click", () => {
  if (showing || done.custody) return;
  $("custody-start").textContent = "Start over";
  $("custody-error").textContent = "";
  startCustody();
});

/* ---------- 8. JURY SELECTION ---------- */
const candidates = [
  { name: "Margaret", bio: "Retired librarian. Has never had lunch with anyone." },
  { name: "Kevin", bio: "Accountant. Very calm.", kevin: true },
  { name: "Kevin", bio: "A different Kevin. Had lunch with Gary in 2019 and still talks about it.", kevin: true, lunch: true },
  { name: "Professor", bio: "A duck. Holds a PhD in an unrelated field.", duck: true },
  { name: "Dale", bio: "Plumber. Once appealed a parking ticket and won.", appeal: true },
  { name: "Gerald", bio: "The office fern. Has witnessed several changes of address. Impartial by nature.", fern: true },
  { name: "Fern #2", bio: "A potted fern who is not Gerald. Leans slightly toward the window.", fern: true },
  { name: "Rosa", bio: "Baker. Always brings her own lunch." },
  { name: "Theo", bio: "Student. Will be honest about everything, loudly." },
  { name: "Larry", bio: "Gary's cousin. Has never had lunch with Gary. They don't talk." },
  { name: "Priya", bio: "Nurse. Has never appealed anything, ever." },
  { name: "Mr. Quackers", bio: "A second duck, wearing a tie for the occasion.", duck: true },
  { name: "Walter", bio: "Retired judge. Has lunch with Gary every Tuesday.", lunch: true },
  { name: "Beatrice", bio: "Florist. Has strong opinions about ferns." },
  { name: "Sam", bio: "Bus driver. Filed a Form 40-A once. Doesn't want to talk about it.", appeal: true },
  { name: "Hank", bio: "A tall man in a trench coat. Is three children.", many: true },
  { name: "June", bio: "Retired teacher. Grades everything she sees." },
  { name: "Omar", bio: "Electrician. Neutral on everything, including lunch." },
  { name: "Lou", bio: "Mail carrier for the Toad Suck, Arkansas route." },
  { name: "Ingrid", bio: "Librarian. Married to a Kevin (not on this list)." },
];
const juryBoxes = candidates.map((c, i) => {
  const id = `juror-${i}`;
  const card = el("label", { className: "juror", htmlFor: id });
  const cb = el("input", { type: "checkbox", id });
  cb.addEventListener("change", () => {
    card.classList.toggle("juror--picked", cb.checked);
    $("jury-count").textContent = `${juryBoxes.filter((b) => b.checked).length} selected`;
    done.jury = false;
  });
  card.append(cb, el("span", { className: "juror__name", textContent: c.name }), el("span", { className: "juror__bio", textContent: c.bio }));
  $("jurors").append(card);
  return cb;
});
$("jury-swear").addEventListener("click", () => {
  const err = $("jury-error");
  const chosen = candidates.filter((_, i) => juryBoxes[i].checked);
  const problems = [];
  if (chosen.length !== 12) problems.push(`You've selected ${chosen.length} jurors. Juries have 12. It's a whole thing.`);
  if (chosen.some((c) => c.lunch)) problems.push("Someone on your jury has had lunch with Gary. We won't say who.");
  if (chosen.some((c) => c.appeal)) problems.push("A juror has filed an appeal before. They know too much.");
  if (chosen.some((c) => c.duck)) problems.push("There is a duck on your jury.");
  if (chosen.filter((c) => c.fern).length > 1) problems.push("Too many ferns. One fern is a juror; two ferns is a garden.");
  if (!chosen.some((c) => c.kevin)) problems.push("Your jury has no Kevins. That's statistically suspicious.");
  if (chosen.some((c) => c.many)) problems.push("One of your jurors is more than one person.");
  if (problems.length) {
    err.textContent = `The bailiff rejects your jury. ${problems[0]}${problems.length > 1 ? ` (${problems.length - 1} other problem${problems.length > 2 ? "s" : ""} we're keeping to ourselves.)` : ""}`;
    done.jury = false;
    return;
  }
  done.jury = true;
  ok(err, "✓ The jury is sworn in. The fern is taking notes. (If it's Gerald, he's done this before.)");
});

/* ---------- 9. SIGNATURE: Etch-A-Sketch ---------- */
const etch = $("etch");
const ectx = etch.getContext("2d");
let pen = { x: 40, y: 120 };
let inked = 0;
let drawTimer = 0;
let signTries = 0;
function resetEtch() {
  ectx.fillStyle = "#c9c6bd";
  ectx.fillRect(0, 0, etch.width, etch.height);
  pen = { x: 40, y: 120 };
  inked = 0;
  ectx.fillStyle = "#4a4a4a";
  ectx.fillRect(pen.x, pen.y, 2, 2);
}
const dirs = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function step(dir) {
  const [dx, dy] = dirs[dir];
  for (let i = 0; i < 3; i++) {
    const nx = Math.min(etch.width - 2, Math.max(0, pen.x + dx));
    const ny = Math.min(etch.height - 2, Math.max(0, pen.y + dy));
    if (nx !== pen.x || ny !== pen.y) inked++;
    pen = { x: nx, y: ny };
    ectx.fillRect(pen.x, pen.y, 2, 2);
  }
}
for (const knob of document.querySelectorAll(".etch__knob")) {
  const start = (e) => {
    e.preventDefault();
    clearInterval(drawTimer);
    step(knob.dataset.dir);
    drawTimer = setInterval(() => step(knob.dataset.dir), 30);
  };
  const stop = () => clearInterval(drawTimer);
  knob.addEventListener("pointerdown", start);
  knob.addEventListener("pointerup", stop);
  knob.addEventListener("pointerleave", stop);
  knob.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step(knob.dataset.dir); } });
}
etch.tabIndex = 0;
etch.addEventListener("keydown", (e) => {
  const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  if (map[e.key]) { e.preventDefault(); step(map[e.key]); }
});
$("etch-shake").addEventListener("click", () => {
  shake($("etch").parentElement);
  resetEtch();
  done.signature = false;
  $("etch-error").textContent = "Shaken. Your signature is gone, along with a little of your patience.";
});
const signReviews = [
  "That says \"mmmm\". Please sign your actual name.",
  "That looks like a staircase. Is your name Stairs?",
];
$("etch-submit").addEventListener("click", () => {
  const err = $("etch-error");
  if (inked < 300) {
    err.textContent = inked ? "That's barely a signature. It's more of an initial's initial." : "Nothing drawn. The Office does not accept blank signatures (except Gary's).";
    return;
  }
  if (signTries < signReviews.length) {
    err.textContent = signReviews[signTries++] + " Shake and try again.";
    return;
  }
  done.signature = true;
  ok(err, "✓ Signature accepted. It's legally binding and artistically confusing.");
});
resetEtch();

/* ---------- FILE APPEAL: the hearing ---------- */
const labels = {
  deadline: "Your filing deadline hasn't been extended.",
  maze: "Your appeal hasn't been delivered to Room 40-A.",
  ad: "You haven't watched the mandatory video.",
  oath: "You haven't been sworn in.",
  haiku: "Your statement isn't a valid haiku.",
  argument: "Your argument is under 30 words.",
  custody: "The chain of custody is broken.",
  jury: "No jury has been sworn in.",
  signature: "The appeal isn't signed.",
};
$("submit-appeal").addEventListener("click", async () => {
  const missing = Object.keys(done).filter((k) => !done[k]);
  const out = $("form-error");
  if (missing.length) {
    out.textContent = `Appeal not filed. ${missing.map((k) => labels[k]).join(" ")} You may appeal this decision once your appeal is complete.`;
    shake(out);
    return;
  }
  out.textContent = "";
  $("submit-appeal").disabled = true;
  const modal = $("modal");
  const text = $("modal-text");
  const coin = $("coin");
  modal.hidden = false;
  modal.querySelector(".modal-card").focus();
  const flip = async (line, result) => {
    text.textContent = line;
    coin.classList.remove("verdict-coin--flip");
    void coin.offsetWidth;
    coin.classList.add("verdict-coin--flip");
    await wait(1300);
    text.textContent = result;
    await wait(1600);
  };
  text.textContent = "All rise. The Honorable Gary (substituting) will decide your appeal by coin toss. Heads, the appeal is granted. Tails, it is denied.";
  await wait(2600);
  await flip("Flipping…", "Heads! The appeal is gr… The Office requests best of three.");
  await flip("Flipping…", "Tails. One each.");
  await flip("Final flip…", "The coin has landed on its edge.");
  coin.classList.add("verdict-coin--edge");
  Records.appeal = { decision: decisionNo, outcome: "Denied (coin landed on its edge)", filedAt: new Date().toISOString() };
  text.textContent = `Per Office policy, ties go to the Office. Your appeal of decision ${decisionNo} is DENIED. ` +
    "The original decision (denied) is upheld, with additional denial for thoroughness. You may appeal this decision by filing Form 40-A.";
  $("hearing-actions").hidden = false;
  $("hearing-actions").querySelector("a").focus();
});
