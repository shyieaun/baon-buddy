/* tests.js: open index.html#tests, then read the results on the page and in the console. */
function runTests() {
  const saved = {allowance: allowance, expenses: expenses.slice()};
  const results = [];

  function check(id, name, actual, expected) {
    results.push({id: id, test: name, expected: String(expected), actual: String(actual), result: actual === expected ? "PASS" : "FAIL"});
  }
  function setup(a, rows) {
    allowance = a;
    expenses = [];
    for (let i = 0; i < rows.length; i++) expenses.push({id: i + 1, name: rows[i][0], amount: rows[i][1], category: rows[i][2], date: dateKey(new Date())});
  }

  check("T1", "Empty name is rejected", validate("", 50), "Enter what the expense was for.");
  check("T2a", "Zero amount is rejected", validate("Snack", 0), "The amount must be greater than zero.");
  check("T2b", "Negative amount is rejected", validate("Snack", -20), "The amount must be greater than zero.");
  check("T2c", "Non-numeric amount is rejected", validate("Snack", NaN), "Enter the amount as a number.");
  check("T2d", "Valid input passes", validate("Snack", 25), "");

  setup(1000, [["Big buy", 1200, "Other"]]);
  check("T3", "Overspending level", statusFor(allowance - totalSpent()).level, "bad");

  setup(1000, [["Books", 850, "School"]]);
  check("T4", "Low balance level", statusFor(allowance - totalSpent()).level, "warn");

  setup(1000, [["Lunch", 100, "Food"]]);
  check("T5", "On track message", statusFor(allowance - totalSpent()).text, "You’re on track.");

  setup(1000, [["Rice", 50, "Food"], ["Egg", 30, "Food"], ["Jeep", 20, "Commute"]]);
  check("T6", "Category totals (8 categories)", categoryTotals().join(","), "80,20,0,0,0,0,0,0");

  setup(1000, [["a", 1, "Food"], ["b", 2, "Food"], ["c", 3, "Food"], ["d", 4, "Food"], ["e", 5, "Food"], ["f", 6, "Food"], ["g", 7, "Food"]]);
  check("T7", "Slice keeps the latest 5 of 7", expenses.slice(-5).map(function (e) { return e.name; }).join(""), "cdefg");

  setup(1000, [["a", 10, "Food"], ["b", 20, "Food"], ["c", 30, "Food"]]);
  removeExpense(2);
  check("T8", "Remove deletes only the chosen expense", expenses.map(function (e) { return e.id; }).join(","), "1,3");

  setup(0.3, [["a", 0.1, "Food"], ["b", 0.2, "Food"]]);
  check("T10", "0.1 + 0.2 is not Overspent", statusFor(allowance - totalSpent()).level, "warn");

  setup(1000, []);
  let unique = true;
  for (let i = 0; i < 300; i++) {
    const id = newId();
    if (idTaken(id)) unique = false;
    expenses.push({id: id, name: "x", amount: 1, category: "Food"});
  }
  check("T11", "newId never repeats an id (300 tries)", unique, true);

  check("T12", "Switch/case colors", colorFor("Food") + "|" + colorFor("Other"), "#4f9cf9|#9aa7b4");

  setup(1000, [["Big", 900, "Food"]]);
  check("T13a", "Over-budget hint: 150 with 100 left", overBy(150), 50);
  check("T13b", "No hint when within budget", overBy(50), 0);
  setup(1000, [["a", 10, "Food"], ["b", 20, "Food"]]);
  clearAll();
  check("T14", "Clear all empties the list", expenses.length, 0);

  setup(1000, [["a", 10, "Food"], ["b", 20, "Food"]]);
  expenses.push({id: 99, name: "Old", amount: 5, category: "Food", date: "2020-01-15"});
  check("T16a", "Monthly view hides other months", monthExpenses().length, 2);
  check("T16b", "Month total ignores other months", totalSpent(monthExpenses()), 30);
  check("T16c", "Previous month across a year boundary", shiftMonth("2026-01", -1), "2025-12");

  const prevTheme = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme("dark");
  check("T15", "Dark mode sets the theme", document.documentElement.getAttribute("data-theme"), "dark");
  applyTheme(prevTheme);

  allowance = saved.allowance;
  expenses = saved.expenses;
  render();

  const failed = results.filter(function (r) { return r.result === "FAIL"; }).length;
  console.table(results);
  const box = document.createElement("section");
  box.className = "card";
  box.style.margin = "14px auto";
  box.style.maxWidth = "920px";
  const h = document.createElement("h2");
  h.textContent = "Test results: " + (results.length - failed) + " of " + results.length + " passed";
  box.append(h);
  for (let i = 0; i < results.length; i++) {
    const p = document.createElement("div");
    p.className = "row";
    p.textContent = results[i].result + "  " + results[i].id + "  " + results[i].test;
    box.append(p);
  }
  document.body.append(box);
  return results;
}

if (location.hash === "#tests") window.addEventListener("load", runTests);
