/* ===== DATA STRUCTURES: variables, data types, arrays ===== */
const CATEGORIES = ["Food", "Commute", "School", "Health", "Rent", "Dress", "Load", "Other"]; // array of strings
let allowance = 0;        // number
let expenses = [];        // array of {id, name, amount, category, date}
let showAll = false;      // boolean
let picked = "Food";      // category chosen on the Add screen
let viewMonth = monthKey(new Date());   // month being viewed, "YYYY-MM"
const $ = id => document.getElementById(id);
const peso = n => "₱" + n.toLocaleString("en-PH", {minimumFractionDigits: 2, maximumFractionDigits: 2});

function save() { try { localStorage.setItem("student-tracker", JSON.stringify({allowance, expenses})); } catch (e) {} }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem("student-tracker") || "null");
    if (d) { allowance = Number(d.allowance) || 0; expenses = Array.isArray(d.expenses) ? d.expenses : []; }
    for (let i = 0; i < expenses.length; i++) { if (!expenses[i].date) expenses[i].date = dateKey(new Date()); }
  } catch (e) {}
}

/* ===== ITERATION: do...while (unique id) ===== */
function idTaken(id) {
  for (let i = 0; i < expenses.length; i++) { if (expenses[i].id === id) return true; }
  return false;
}
function newId() {
  let id;
  do { id = Math.floor(Math.random() * 100000); } while (idTaken(id));
  return id;
}

/* ===== ITERATION: while (running total) ===== */
function totalSpent(list = expenses) {
  let total = 0, i = 0;
  while (i < list.length) { total += list[i].amount; i++; }
  return Math.round(total * 100) / 100; // fix: avoid floating-point drift (0.1 + 0.2)
}

/* ===== ITERATION: nested for (total per category) ===== */
function categoryTotals(list = expenses) {
  const totals = [];
  for (let c = 0; c < CATEGORIES.length; c++) {
    let sum = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i].category === CATEGORIES[c]) sum += list[i].amount;
    }
    totals.push(Math.round(sum * 100) / 100);
  }
  return totals;
}

/* ===== SELECTION: switch/case ===== */
function colorFor(category) {
  switch (category) {
    case "Food": return "#4f9cf9";
    case "Commute": return "#f5a54a";
    case "School": return "#46c28a";
    case "Health": return "#f2d24b";
    case "Rent": return "#9b7be0";
    case "Dress": return "#ef7aa8";
    case "Load": return "#4cc9d6";
    default: return "#9aa7b4";
  }
}

/* ===== SELECTION: switch/case (decorative icon per category) ===== */
function iconFor(category) {
  switch (category) {
    case "Food": return "🍔";
    case "Commute": return "🚌";
    case "School": return "📚";
    case "Health": return "💊";
    case "Rent": return "🏠";
    case "Dress": return "👕";
    case "Load": return "📱";
    default: return "🧾";
  }
}

/* ===== SELECTION: if / else if / else (balance status) ===== */
function statusFor(balance) {
  if (allowance <= 0) return {level: "", text: "Set your budget to begin."};
  else if (balance < 0) return {level: "bad", text: "You overspent by " + peso(-balance) + ". Stop spending until your next allowance."};
  else if (balance < allowance * 0.2) return {level: "warn", text: "Low balance: less than 20% of your budget is left."};
  else return {level: "", text: "You’re on track."};
}

/* ===== SELECTION: input validation ===== */
function validate(name, amount) {
  if (name === "") return "Enter what the expense was for.";
  else if (isNaN(amount)) return "Enter the amount as a number.";
  else if (amount <= 0) return "The amount must be greater than zero.";
  else return "";
}

/* ===== MONTHLY VIEW: month helpers and filter ===== */
function monthKey(d) { return dateKey(d).slice(0, 7); }
function monthLabel(key) {
  return new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", {month: "long", year: "numeric"});
}
function shiftMonth(key, delta) {
  return monthKey(new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1 + delta, 1));
}
function monthExpenses() {
  const out = [];
  for (let i = 0; i < expenses.length; i++) { if (expenses[i].date.slice(0, 7) === viewMonth) out.push(expenses[i]); }
  return out;
}

function dateKey(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

/* ===== ITERATION: for (last 7 days, nested loop) ===== */
function weekTotals() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    let sum = 0;
    for (let j = 0; j < expenses.length; j++) { if (expenses[j].date === key) sum += expenses[j].amount; }
    days.push({label: i === 0 ? "Today" : String(d.getDate()), sum: Math.round(sum * 100) / 100});
  }
  return days;
}

function row(parent, color, label, right, onDelete) {
  const r = document.createElement("div"); r.className = "row";
  const d = document.createElement("span"); d.className = "dot"; d.style.background = color;
  const l = document.createElement("span"); l.className = "grow"; l.textContent = label;
  const v = document.createElement("b"); v.textContent = right;
  r.append(d, l, v);
  if (onDelete) {
    const x = document.createElement("button"); x.className = "x"; x.textContent = "×";
    x.setAttribute("aria-label", "Remove " + label); x.onclick = onDelete; r.append(x);
  }
  parent.append(r);
}

function render() {
  const list = monthExpenses();                     // only the viewed month
  const spent = totalSpent(list);                   // SEQUENCE: compute, then display
  $("mlabel").textContent = monthLabel(viewMonth);
  $("nextM").disabled = viewMonth >= monthKey(new Date());
  const balance = allowance - spent;
  $("spent").textContent = peso(spent);
  const pct = allowance > 0 ? Math.min(100, Math.round(spent / allowance * 100)) : 0;
  $("fill").style.width = pct + "%";
  $("pct").textContent = pct + "% of " + peso(allowance);
  $("left").textContent = peso(balance) + " left";
  const s = statusFor(balance);
  $("status").textContent = s.text;
  $("status").className = "note " + s.level;
  $("fill").style.background = s.level === "bad" ? "var(--bad)" : s.level === "warn" ? "var(--warn)" : "var(--blue)";
  $("clear").hidden = list.length === 0;

  const week = weekTotals();
  let max = 1, wsum = 0;
  for (let i = 0; i < week.length; i++) { if (week[i].sum > max) max = week[i].sum; wsum += week[i].sum; }
  $("week").replaceChildren();
  for (let i = 0; i < week.length; i++) {
    const col = document.createElement("div"); col.className = "col";
    const b = document.createElement("div"); b.className = "b" + (i === 6 ? " today" : "");
    b.style.height = Math.round(week[i].sum / max * 100) + "%";
    const l = document.createElement("span"); l.textContent = week[i].label;
    col.append(b, l); $("week").append(col);
  }
  $("avg").textContent = peso(wsum / 7) + " avg/day";
  $("weeksum").textContent = peso(wsum);

  const totals = categoryTotals(list);
  let top = 0;
  for (let c = 1; c < totals.length; c++) { if (totals[c] > totals[top]) top = c; }
  const share = spent > 0 ? Math.round(totals[top] / spent * 100) : 0;
  $("topc").textContent = spent > 0 ? iconFor(CATEGORIES[top]) + " " + CATEGORIES[top] : "None yet";
  $("topv").textContent = spent > 0 ? peso(totals[top]) + " · " + share + "%" : "";

  const parts = [];
  let start = 0;
  $("cats").replaceChildren();
  for (let c = 0; c < CATEGORIES.length; c++) {
    if (totals[c] > 0) {
      const end = start + totals[c] / spent * 100;
      parts.push(colorFor(CATEGORIES[c]) + " " + start + "% " + end + "%");
      start = end;
    }
    row($("cats"), colorFor(CATEGORIES[c]), iconFor(CATEGORIES[c]) + " " + CATEGORIES[c], peso(totals[c]));
  }
  $("donut").style.background = parts.length > 0 ? "conic-gradient(" + parts.join(",") + ")" : "var(--ln)";
  $("dtot").textContent = peso(spent);
  if (spent === 0) $("problem").textContent = "Nothing to analyze yet. Add an expense.";
  else if (share >= 40) $("problem").textContent = CATEGORIES[top] + " is " + share + "% of your spending, which is too high.";
  else $("problem").textContent = "Your spending is spread out. Keep it up.";

  // ARRAY SLICING: last 5 expenses, newest first
  const shown = showAll ? list.slice().reverse() : list.slice(-5).reverse();
  $("list").replaceChildren();
  if (shown.length === 0) {
    const p = document.createElement("p"); p.className = "mut"; p.textContent = "No expenses yet. Tap + to add one."; $("list").append(p);
  }
  for (let i = 0; i < shown.length; i++) {
    const e = shown[i];
    row($("list"), colorFor(e.category), iconFor(e.category) + " " + e.name + " · " + e.category + (e.date ? " · " + e.date.slice(5) : ""), peso(e.amount), () => removeExpense(e.id));
  }
  $("more").hidden = list.length <= 5;
  $("more").textContent = showAll ? "Show recent" : "View all";
  save();
}

function removeExpense(id) {
  const kept = [];
  for (let i = 0; i < expenses.length; i++) { if (expenses[i].id !== id) kept.push(expenses[i]); }
  expenses = kept;
  render();
}

/* ===== SELECTION: how far a new expense would exceed the budget ===== */
function overBy(amount) {
  const left = allowance - totalSpent(monthExpenses());
  if (allowance > 0 && amount > left) return Math.round((amount - left) * 100) / 100;
  else return 0;
}

function clearAll() {   // clears only the month being viewed
  const kept = [];
  for (let i = 0; i < expenses.length; i++) { if (expenses[i].date.slice(0, 7) !== viewMonth) kept.push(expenses[i]); }
  expenses = kept;
  render();
}

function show(name) {
  const ids = ["home", "stats", "addScreen"];
  for (let i = 0; i < ids.length; i++) $(ids[i]).hidden = ids[i] !== name;
  $("t-home").className = name === "home" ? "on" : "";
  $("t-stats").className = name === "stats" ? "on" : "";
  $("fab").hidden = name === "addScreen";
  $("nav").hidden = name === "addScreen";
  window.scrollTo(0, 0);
}

function drawChips() {
  $("chips").replaceChildren();
  for (let c = 0; c < CATEGORIES.length; c++) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (CATEGORIES[c] === picked ? " on" : ""); b.textContent = iconFor(CATEGORIES[c]) + " " + CATEGORIES[c];
    b.onclick = () => { picked = CATEGORIES[c]; drawChips(); };
    $("chips").append(b);
  }
}

$("setAllow").onclick = () => {
  const v = parseFloat($("allow").value);
  if (isNaN(v) || v < 0) { $("e1").textContent = "Enter a budget of zero or more."; return; }
  $("e1").textContent = ""; allowance = v; $("allow").value = ""; render();
};

$("addBtn").onclick = () => {
  const name = $("nm").value.trim();
  const amount = parseFloat($("am").value);
  const problem = validate(name, amount);
  if (problem !== "") { $("e2").textContent = problem; return; }
  $("e2").textContent = "";
  const when = $("dt").value || dateKey(new Date());
  expenses.push({id: newId(), name: name, amount: Math.round(amount * 100) / 100, category: picked, date: when});
  viewMonth = when.slice(0, 7);   // jump to the month that was just added to
  $("nm").value = ""; $("am").value = ""; $("hint").textContent = "";
  render(); show("home");
};

$("prevM").onclick = () => { viewMonth = shiftMonth(viewMonth, -1); showAll = false; render(); };
$("nextM").onclick = () => { viewMonth = shiftMonth(viewMonth, 1); showAll = false; render(); };
$("am").oninput = () => {
  const over = overBy(parseFloat($("am").value) || 0);
  $("hint").textContent = over > 0 ? "Heads up: this puts you over budget by " + peso(over) + "." : "";
};
$("nm").onkeydown = $("am").onkeydown = e => { if (e.key === "Enter") $("addBtn").click(); };

let confirming = false;   // clear-all needs a second tap
$("clear").onclick = () => {
  if (!confirming) { confirming = true; $("clear").textContent = "Tap again to confirm"; }
  else { confirming = false; $("clear").textContent = "Clear month"; clearAll(); }
};

$("more").onclick = () => { showAll = !showAll; render(); };
$("fab").onclick = () => { $("dt").value = dateKey(new Date()); show("addScreen"); $("am").focus(); };
$("back").onclick = () => show("home");
$("t-home").onclick = () => show("home");
$("t-stats").onclick = () => show("stats");

/* ===== THEME: dark mode toggle (remembered in localStorage) ===== */
function applyTheme(mode) {
  document.documentElement.setAttribute("data-theme", mode);
  $("theme").textContent = mode === "dark" ? "☀️" : "🌙";
  try { localStorage.setItem("baon-theme", mode); } catch (e) {}
}
function initTheme() {
  let mode = null;
  try { mode = localStorage.getItem("baon-theme"); } catch (e) {}
  if (mode !== "dark" && mode !== "light") {
    mode = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  applyTheme(mode);
}
$("theme").onclick = () => applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");

initTheme();
load();
drawChips();
$("dt").value = dateKey(new Date());
show("home");
render();
