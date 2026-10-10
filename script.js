// Everything lives in this closure so the console cannot reach state, validate() or runSubmission()
(() => {
  const state = { name: false, captcha: false, address: false, city: false, mailTo: "" };

  /* ---------- 1. NAME ---------- */
  const nameErrors = [
    () => "Name must be a name.",
    (v) => `"${v}" is not a name. It's a word.`,
    (v) => /^[A-Z]/.test(v)
      ? "Names cannot start with a capital letter. That's shouting."
      : "Names must start with a capital letter. Show some respect.",
    () => "That name is already taken. Try adding some numbers.",
    (v) => /\d/.test(v)
      ? "Names cannot contain numbers. Obviously."
      : "Name is either too long or too short. We can't tell which.",
    () => "Sorry, that name is not available in your region.",
  ];
  let nameAttempts = 0;

  $("name").addEventListener("change", (e) => {
    const input = e.target;
    const v = input.value.trim();
    const err = $("name-error");
    if (!v) {
      err.textContent = "Name is required. Everyone has one.";
      return;
    }
    if (nameAttempts < nameErrors.length) {
      err.textContent = nameErrors[nameAttempts++](v);
      shake(input);
      return;
    }
    input.value = "Kevin";
    input.disabled = true;
    err.textContent = "";
    err.innerHTML = '<span class="ok">✓ Fine. We\'ve assigned you the name "Kevin". Welcome, Kevin.</span>';
    state.name = true;
    updateRules();
  });

  /* ---------- 2. EMAIL ---------- */
  const email = $("email");
  email.addEventListener("beforeinput", (e) => {
    if (e.data && e.data.includes("@")) {
      e.preventDefault();
      $("email-error").textContent = "Unauthorized @ detected. Please use the @ Insertion Service™.";
      shake(email);
    }
  });

  $("at-btn").addEventListener("click", async () => {
    const btn = $("at-btn");
    const steps = ["Requesting @…", "Contacting @ server…", "Verifying @…", "Shipping @…"];
    btn.disabled = true;
    for (const s of steps) {
      btn.textContent = s;
      await new Promise((r) => setTimeout(r, 900));
    }
    email.value += "@";
    btn.textContent = "Insert @";
    btn.disabled = false;
    $("email-error").textContent = "";
    toast("@ delivered. Thank you for using the @ Insertion Service™.");
  });

  /* ---------- 3. AGE ---------- */
  const ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

  function words(n) {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? "-" + ones[n % 10] : "");
    return ones[Math.floor(n / 100)] + " hundred" + (n % 100 ? " and " + words(n % 100) : "");
  }

  const ages = Array.from({ length: 131 }, (_, i) => i)
    .map((n) => ({ n, w: words(n) }))
    .sort((a, b) => a.w.localeCompare(b.w));
  for (const { n, w } of ages) {
    const opt = document.createElement("option");
    opt.value = n;
    opt.textContent = w;
    $("age").append(opt);
  }

  $("age").addEventListener("change", (e) => {
    const n = Number(e.target.value);
    const err = $("age-error");
    if (e.target.value === "") err.textContent = "";
    else if (n < 13) err.textContent = "You must be at least 13. Go outside.";
    else if (n > 110) err.textContent = "Impressive. Please attach proof (a photo of you with a dinosaur).";
    else err.textContent = "";
  });

  /* ---------- 4. PHONE ---------- */
  function formatPhone(v) {
    const s = String(v).padStart(10, "0");
    return `(${s.slice(0, 3)}) ${s.slice(3, 6)}-${s.slice(6)}`;
  }
  $("phone").addEventListener("input", (e) => {
    $("phone-display").textContent = formatPhone(e.target.value);
    $("phone-error").textContent = "";
  });

  /* ---------- 5. ADDRESS ---------- */
  const unverify = () => {
    state.address = false;
    $("suggest").hidden = true;
  };

  // Street: no keyboard. Yahtzee rules: roll six character dice, keep one, everything rerolls.
  const diceChars = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-#";
  const diceBox = $("dice");
  let street = "";
  let rolls = 0;

  function renderStreet() {
    $("street").textContent = street.replace(/ /g, " ") || " ";
  }
  function rollDice() {
    rolls++;
    $("roll-count").textContent = `Roll #${rolls}`;
    diceBox.replaceChildren(...Array.from({ length: 6 }, () => {
      const c = diceChars[Math.floor(Math.random() * diceChars.length)];
      const die = document.createElement("button");
      die.type = "button";
      die.className = "die rolling";
      die.textContent = c === " " ? "␣" : c;
      die.setAttribute("aria-label", c === " " ? "space" : c);
      die.addEventListener("click", () => {
        street += c;
        $("street-error").textContent = "";
        renderStreet();
        unverify();
        rollDice();
      });
      return die;
    }));
  }
  $("dice-roll").addEventListener("click", () => {
    rollDice();
    if (rolls === 50) toast("50 rolls. The house always wins.");
  });
  $("dice-undo").addEventListener("click", () => {
    if (!street) return;
    // Undo removes a random character. It's more fair that way.
    const i = Math.floor(Math.random() * street.length);
    street = street.slice(0, i) + street.slice(i + 1);
    renderStreet();
    unverify();
    if (street.length) toast("Undo removed a character. Not necessarily the last one.");
  });
  renderStreet();
  rollDice();

  // Apartment: required, and "N/A" is not an apartment
  const noApt = "i do not have an apartment number and i am sorry";
  const aptOk = (v) => v.trim().toLowerCase().replace(/[.,!]/g, "") === noApt ||
    /^(apt|apartment|unit|suite|ste|#)\.?\s*\w+/i.test(v.trim());
  for (const type of ["paste", "drop"]) {
    $("apt").addEventListener(type, (e) => {
      e.preventDefault();
      $("apt-error").textContent = "Apologies must be typed by hand to be sincere. So must apartment numbers.";
      shake($("apt"));
    });
  }
  $("apt-error").addEventListener("copy", (e) => e.preventDefault());
  $("apt").addEventListener("change", (e) => {
    unverify();
    const v = e.target.value.trim();
    $("apt-error").textContent = aptOk(v) ? "" : /^(n\/?a|none|no|-+)?$/i.test(v)
      ? `"${v || "Nothing"}" is not an apartment. If you do not have one, type exactly: "I do not have an apartment number, and I am sorry."`
      : 'Apartment must start with "Apt", "Unit", "Suite" or "#". We don\'t make the rules. (We do.)';
  });

  // City: Smart Autocorrect™ "fixes" it three times before giving up
  const funnyTowns = ["Boring, OR", "Toad Suck", "Truth or Consequences", "Accident", "Walla Walla",
    "Nothing", "Why", "Kalamazoo", "Hell", "Embarrass", "Peculiar", "Satan's Kingdom"];
  let cityCorrections = 0;
  $("city").addEventListener("change", (e) => {
    unverify();
    const v = e.target.value.trim();
    const err = $("city-error");
    if (!v) return;
    if (state.city) return;
    if (funnyTowns.includes(v)) {
      err.textContent = `We can't accept our own suggestion. That would be a conflict of interest.`;
      return;
    }
    if (cityCorrections < 3) {
      const fix = funnyTowns[Math.floor(Math.random() * funnyTowns.length)];
      cityCorrections++;
      e.target.value = fix;
      err.textContent = `Autocorrected "${v}" → "${fix}". You're welcome.`;
      shake(e.target);
      return;
    }
    state.city = true;
    err.innerHTML = '<span class="ok">✓ Autocorrect has given up. We\'ve never heard of it, but fine.</span>';
  });
  $("city").addEventListener("input", () => { state.city = false; });

  // State: reshuffles every time you open it
  const states = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
    "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas",
    "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota",
    "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey",
    "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon",
    "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah",
    "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
    "District of Columbia", "Confusion", "Denial", "Mind", "Matter"];
  const region = $("region");
  function shuffleStates() {
    const picked = region.value;
    const list = [...states].sort(() => Math.random() - 0.5);
    region.length = 1;
    for (const s of list) region.add(new Option(s, s));
    region.value = picked;
  }
  shuffleStates();
  region.addEventListener("mousedown", shuffleStates);
  region.addEventListener("focus", shuffleStates);
  region.addEventListener("change", unverify);

  // ZIP: Roman numerals. 90210 is ninety M's. Good luck.
  function fromRoman(s) {
    if (!/^M*(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s) || !s) return null;
    const val = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
    let total = 0;
    for (let i = 0; i < s.length; i++) {
      const cur = val[s[i]], next = val[s[i + 1]] || 0;
      total += cur < next ? -cur : cur;
    }
    return total;
  }
  const zip = $("zip");
  function zipValue() {
    const n = fromRoman(zip.value.trim().toUpperCase());
    return n !== null && n >= 10000 && n <= 99999 ? n : null;
  }
  zip.addEventListener("paste", (e) => {
    e.preventDefault();
    $("zip-error").textContent = "Pasting Roman numerals is historically inaccurate. The Romans did not have clipboards.";
    shake(zip);
  });
  zip.addEventListener("input", () => {
    unverify();
    const raw = zip.value.trim().toUpperCase();
    const err = $("zip-error");
    const preview = $("zip-preview");
    const m = (raw.match(/M/g) || []).length;
    preview.textContent = `= ${fromRoman(raw) ?? "not a number"}` + (m >= 10 ? ` (that's ${m} M's, keep going)` : "");
    if (/\d/.test(raw)) err.textContent = "Arabic numerals are not accepted. This is a classical institution.";
    else if (raw && fromRoman(raw) === null) err.textContent = "That is not a valid Roman numeral. Julius would be disappointed.";
    else if (raw && fromRoman(raw) < 10000) err.textContent = "ZIP codes must be 5 digits. Roman numerals don't support leading zeros. Consider moving.";
    else err.textContent = "";
  });

  // Country: official filing order (surname first)
  const countries = ["Afghanistan", "Africa, South", "Arabia, Saudi", "Argentina", "Australia",
    "Brazil", "Canada", "China", "Egypt", "Faso, Burkina", "France", "Germany", "Guinea, Papua New",
    "India", "Ireland", "Italy", "Japan", "Kingdom, United", "Korea, South", "Leone, Sierra",
    "Mexico", "Netherlands, The", "Nigeria", "Norway", "Rica, Costa", "Salvador, El", "Spain",
    "States of America, United", "Sweden", "Zealand, New"];
  for (const c of countries) $("country").add(new Option(c, c));
  $("country").addEventListener("change", unverify);

  // Verification: suggests a worse address
  $("verify-address").addEventListener("click", async () => {
    const errs = [];
    if (!/\d/.test(street) || !/[A-Z]{2,}/.test(street)) errs.push("street needs a number and a street name");
    if (!aptOk($("apt").value)) errs.push("apartment is invalid");
    if (!state.city) errs.push("city has not survived autocorrect");
    if (!region.value) errs.push("no state selected");
    if (zipValue() === null) errs.push("ZIP is not a valid 5-digit Roman numeral");
    if (!$("country").value) errs.push("no country selected");
    const out = $("address-error");
    if (errs.length) {
      out.textContent = "Cannot verify: " + errs.join("; ") + ".";
      shake(out);
      return;
    }
    out.textContent = "";
    const btn = $("verify-address");
    btn.disabled = true;
    btn.textContent = "Contacting the postal service…";
    await new Promise((r) => setTimeout(r, 2000));
    btn.textContent = "Verify address";
    btn.disabled = false;

    const zipStr = String(zipValue()).split("").sort(() => Math.random() - 0.5).join("");
    const mangled = street.trim().replace(/\d+/, (d) => String(+d + 1)) + " (THE OTHER ONE)";
    const suggestion = `${mangled}, TOAD SUCK, ARKANSAS ${zipStr}`;
    const box = $("suggest");
    box.hidden = false;
    box.innerHTML = `<p class="suggest-title">We couldn't verify your address. Did you mean:</p>
      <p class="suggest-addr"></p>
      <div class="suggest-actions">
        <button type="button" class="btn primary" id="use-suggested">Use suggested address</button>
        <button type="button" class="btn tiny" id="keep-mine">keep my address</button>
      </div>`;
    box.querySelector(".suggest-addr").textContent = suggestion;
    $("use-suggested").addEventListener("click", () => {
      state.address = true;
      state.mailTo = "Toad Suck, Arkansas";
      box.innerHTML = '<p class="ok">✓ Address updated. Your mail will now go to Toad Suck, Arkansas.</p>';
    });
    $("keep-mine").addEventListener("click", (e) => {
      if (!e.target.dataset.sure) {
        e.target.dataset.sure = "1";
        e.target.textContent = "yes, really keep my unverified address (mail may be delivered to a parallel universe)";
        return;
      }
      state.address = true;
      state.mailTo = $("city").value;
      box.innerHTML = '<p class="ok">✓ Unverified address accepted. We take no responsibility for parallel universes.</p>';
    });
  });

  /* ---------- 6. PASSWORD ---------- */
  const months = ["january", "february", "march", "april", "may", "june", "july",
    "august", "september", "october", "november", "december"];
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const chars = (p) => [...p];
  const isPrime = (n) => {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  };
  // A real emoji: one that shows as an emoji on its own, or a symbol forced into emoji style.
  // Plain \p{Extended_Pictographic} also matched ™, ©, ® and ♥, which anyone can type on a keyboard.
  const emoji = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u;

  const rules = [
    { t: "Must be at least 8 characters.", f: (p) => chars(p).length >= 8 },
    { t: "Must contain an uppercase letter.", f: (p) => /[A-Z]/.test(p) },
    { t: "Must contain a number.", f: (p) => /\d/.test(p) },
    { t: "Must contain a special character.", f: (p) => /[^A-Za-z0-9\s]/.test(p) },
    { t: "The digits must add up to 25.", f: (p) => (p.match(/\d/g) || []).reduce((s, d) => s + +d, 0) === 25 },
    { t: "Must contain a month of the year.", f: (p) => months.some((m) => p.toLowerCase().includes(m)) },
    { t: "Must contain today's day of the week.", f: (p) => p.toLowerCase().includes(today.toLowerCase()) },
    { t: "Must contain an emoji. We're a fun company.", f: (p) => emoji.test(p) },
    { t: "Must contain your name (from field 1).", f: (p) => state.name && p.toLowerCase().includes($("name").value.toLowerCase()) },
    { t: "Total length must be a prime number.", f: (p) => isPrime(chars(p).length) },
  ];
  let revealed = 0;

  function passwordOk() {
    const p = $("password").value;
    return rules.every((r) => r.f(p));
  }

  function updateRules() {
    const p = $("password").value;
    $("pw-len").textContent = chars(p).length;
    const list = $("rules");
    list.innerHTML = "";
    if (!p) return;
    const firstFail = rules.findIndex((r) => !r.f(p));
    revealed = Math.max(revealed, firstFail === -1 ? rules.length - 1 : firstFail);
    rules.slice(0, revealed + 1).forEach((r, i) => {
      const li = document.createElement("li");
      li.textContent = `Rule ${i + 1}: ${r.t}`;
      li.className = r.f(p) ? "pass" : "fail";
      list.append(li);
    });
    if (firstFail === -1) {
      const li = document.createElement("li");
      li.className = "pass";
      li.textContent = "Great password! Please don't write it down. You'll need it in the next field.";
      list.append(li);
    }
  }
  $("password").addEventListener("input", updateRules);

  const pw2 = $("password2");
  pw2.addEventListener("paste", (e) => {
    // Password fields block the OS emoji picker, so emoji-only pastes get a pass
    const text = e.clipboardData.getData("text");
    if (emoji.test(text) && !/[\p{L}\p{N}]/u.test(text)) {
      toast("Emoji pasting is permitted under Clause 7(e). Everything else, retype.");
      return;
    }
    e.preventDefault();
    $("password2-error").textContent = "Pasting is a security risk. Please retype it. All of it. Including the emoji.";
    shake(pw2);
  });
  pw2.addEventListener("input", () => {
    $("password2-error").textContent = "";
  });

  /* ---------- 8. CAPTCHA ---------- */
  const emojis = ["🐸", "🧀", "🪑", "🌵", "🥔", "🦆", "🧦", "🍞", "🪨", "🦔", "🫖", "🪤", "🐌", "🥒", "🗿"];
  const prompts = [
    "a bicycle",
    "something that makes you feel something",
    "a potato in disguise",
    "anything that has seen things",
    "nothing. Select nothing.",
  ];
  let captchaAttempts = 0;

  function newCaptcha() {
    $("captcha-prompt").innerHTML = "Select all squares containing<strong></strong>";
    $("captcha-prompt").querySelector("strong").textContent = prompts[captchaAttempts % prompts.length];
    const grid = $("captcha-grid");
    grid.innerHTML = "";
    for (let i = 0; i < 9; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      b.addEventListener("click", () => b.classList.toggle("sel"));
      grid.append(b);
    }
  }

  function captchaFail(msg) {
    captchaAttempts++;
    if (captchaAttempts >= 5) {
      state.captcha = true;
      $("captcha-error").innerHTML = '<span class="ok">✓ Fine. You\'re probably human. Or a very determined robot. Either way, welcome.</span>';
      document.querySelector(".captcha").classList.add("passed");
      $("captcha-verify").disabled = $("captcha-skip").disabled = true;
      return;
    }
    $("captcha-error").textContent = msg;
    newCaptcha();
  }

  $("captcha-verify").addEventListener("click", () => {
    if (state.captcha) return;
    captchaFail(["Incorrect. Please try again.", "Still wrong. Are you a robot?",
      "That's what a robot would pick.", "Close! (Not close.)"][captchaAttempts % 4]);
  });
  $("captcha-skip").addEventListener("click", () => {
    if (state.captcha) return;
    captchaFail("Skipping is suspicious. Here's a harder one.");
  });
  newCaptcha();

  /* ---------- 9. TERMS ---------- */
  const clauses = [
    "By reading this sentence you agree to have read this sentence.",
    "The Office reserves the right to reserve rights, including but not limited to the right to reserve additional rights at a later date.",
    "Applicant agrees that all applications submitted are the property of the Office, as is the applicant's lunch, if left unattended.",
    "Any disputes arising from this Agreement shall be resolved by a single game of rock-paper-scissors, best of one, the Office goes second.",
    "The applicant acknowledges that 'business days' are defined solely at the discretion of the Office and may include leap days that do not exist.",
    "Section 4(b) has been intentionally left blank. Section 4(b) is binding.",
    "Applicant waives the right to be annoyed by this form.",
    "The Office is not liable for any loss of time, sanity, or will to live incurred while completing Form 27B/6.",
    "Clause 11 supersedes Clause 12. Clause 12 supersedes Clause 11. Please consult Clause 13.",
    "Clause 13: Good luck.",
  ];
  const moreClauses = [
    "ADDENDUM A: New terms have been added since you started scrolling. You agree to those as well.",
    "The applicant agrees to agree to future terms not yet written, conceived, or dreamed.",
    "Scrolling to the bottom of this box does not constitute reading it. The Office knows.",
    "ADDENDUM B: This addendum exists.",
    "Any resemblance to a reasonable form is purely coincidental.",
  ];
  const terms = $("terms");
  let clauseN = 0;
  const addClauses = (list) => list.forEach((c) => {
    const p = document.createElement("p");
    p.textContent = `${++clauseN}. ${c}`;
    terms.append(p);
  });
  addClauses(clauses);
  let termsLoads = 0;
  terms.addEventListener("scroll", () => {
    if (terms.scrollTop + terms.clientHeight < terms.scrollHeight - 4) return;
    if (termsLoads < 2) {
      termsLoads++;
      addClauses(termsLoads === 1 ? moreClauses.slice(0, 3) : moreClauses.slice(3));
      toast("New terms have been added. Please continue reading.");
    } else if ($("terms-check").disabled) {
      $("terms-check").disabled = false;
      toast("You may now agree. Congratulations on your literacy.");
    }
  });

  /* ---------- 10. NEWSLETTER ---------- */
  const newsletterLabels = [
    "Uncheck this box if you would not prefer to not stop receiving no emails.",
    "Check this box if you do not wish to not opt out of not unsubscribing.",
    "Leave this box unchecked unless you don't want it to not be checked.",
    "Don't not check this box if you'd rather not not hear from us never.",
  ];
  let nlIdx = 0;
  $("newsletter-label").textContent = newsletterLabels[0];
  $("newsletter").addEventListener("change", () => {
    nlIdx = (nlIdx + 1) % newsletterLabels.length;
    $("newsletter-label").textContent = newsletterLabels[nlIdx];
  });

  /* ---------- ACTIONS ---------- */
  $("continue").addEventListener("click", () => {
    toast("Form cleared successfully! 🎉 Thank you for continuing.");
    setTimeout(() => location.reload(), 1600);
  });

  const submit = $("submit");
  const zone = $("submit-zone");
  let dodges = 0;
  submit.addEventListener("pointerenter", () => {
    if (dodges >= 7) return;
    dodges++;
    const maxX = zone.clientWidth - submit.offsetWidth;
    const maxY = zone.clientHeight - submit.offsetHeight;
    submit.style.left = Math.random() * maxX + "px";
    submit.style.top = Math.random() * maxY + "px";
    if (dodges === 7) toast("Okay okay. The button will stay still now.");
  });

  function validate() {
    const errs = [];
    if (!state.name) errs.push("Name has not been accepted by the Office.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) errs.push("Email is not a valid email.");
    if ($("age").value === "") errs.push("Please select an age.");
    else if (+$("age").value < 13 || +$("age").value > 110) errs.push("Age is not acceptable.");
    if ($("phone").value === "0") errs.push("(000) 000-0000 is not a real phone number. Nice try.");
    if (!state.address) errs.push("Address has not been verified.");
    if (!passwordOk()) errs.push("Password does not meet requirements.");
    else if (pw2.value !== $("password").value) errs.push("Passwords do not match.");
    if (!state.captcha) errs.push("You have not proven you are human.");
    if (!$("terms-check").checked) errs.push("You must agree to the Terms.");
    return errs;
  }

  submit.addEventListener("click", () => {
    const errs = validate();
    const out = $("form-error");
    if (errs.length) {
      out.textContent = `Please fix ${errs.length} error${errs.length > 1 ? "s" : ""}: ` + errs[0] +
        (errs.length > 1 ? ` (and ${errs.length - 1} more we won't tell you about)` : "");
      shake(out);
      return;
    }
    out.textContent = "";
    runSubmission();
  });

  async function runSubmission() {
    const modal = $("modal"), fill = $("bar-fill"), title = $("modal-title"), text = $("modal-text");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    modal.hidden = false;
    modal.querySelector(".modal-card").focus();
    for (let p = 0; p <= 99; p += 3) {
      fill.style.width = Math.min(p, 99) + "%";
      await wait(60);
    }
    fill.style.width = "99%";
    const stalls = [
      ["Almost there…", "Contacting the Office."],
      ["Almost there…", "Faxing your application."],
      ["Almost there…", "Fax machine is out of paper. Refilling."],
      ["Almost there…", "Waiting for Gary to get back from lunch."],
      ["Session expired", "Your session has expired due to inactivity. All progress has been lost."],
    ];
    for (const [h, t] of stalls) {
      title.textContent = h;
      text.textContent = t;
      await wait(2200);
    }
    await wait(1200);
    fill.style.width = "100%";
    fill.style.background = "var(--green)";
    const number = Math.floor(Math.random() * 9e6) + 1e6;
    Records.applicant = {
      number,
      name: $("name").value,
      email: email.value,
      mailTo: state.mailTo,
      address: {
        street: street.trim(),
        apt: $("apt").value.trim(),
        city: $("city").value.trim(),
        state: region.value,
        zip: zipValue(),
        country: $("country").value,
      },
      filedAt: new Date().toISOString(),
    };
    title.textContent = "Just kidding 🎉";
    text.textContent = `Application received, ${$("name").value}. You are applicant #${number.toLocaleString()}. ` +
      "Write that down. You will need it for every other form, and we will not say it again. " +
      "Estimated processing time: 84–97 business years. " +
      `Your rejection letter will be mailed to ${state.mailTo}. Please do not contact us. ` +
      "You may now submit your actual application.";
    $("modal-home").hidden = false;
    $("modal-btn").hidden = false;
    $("modal-home").focus();
  }
  $("modal-btn").addEventListener("click", () => location.reload());
})();
