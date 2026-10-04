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
    row("Form 27B/6", `Filed ${formatFiledDate(applicant.filedAt)}`, `Status: Pending (year ${yearsIn} of 84–97)`),
    ...(application ? [row("Form 27B/7", `Filed ${formatFiledDate(application.filedAt)}`, application.status)] : []),
    ...(change ? [row("Form 88-C", `Mail forwarding to ${change.street}, ${change.city}`, `Old address honored "out of respect for tradition"`)] : []),
    row("Mailing address on file", change ? `${change.street}, ${change.city}` : applicant.mailTo || "Unknown"),
  );
}

let withdrawArmed = false;
document.getElementById("withdraw").addEventListener("click", (e) => {
  if (!withdrawArmed) {
    withdrawArmed = true;
    e.target.textContent = "Are you sure? Click again to withdraw everything. This cannot be undone, only redone.";
    return;
  }
  Records.clear();
  withdrawArmed = false;
  e.target.textContent = "Withdraw all applications";
  renderAccount();
});

renderAccount();
