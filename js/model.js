// Summen auf ganze Cent: 0,1 + 0,2 ergibt sonst 0,30000000000000004 -- ein ausgeglichener
// Saldo stand als „-0,00 €“ da, ein genau erreichtes Budget als überschritten. „+ 0“ macht
// aus -0 eine 0.
function aufCent(betrag) {
  return Math.round(betrag * 100) / 100 + 0;
}

function getAccountBalance(accountId) {
  const account = getAccounts().find(a => a.id === accountId);
  if (!account) return 0;
  let balance = account.startBalance || 0;
  for (const t of getTransactions()) {
    if (t.type === 'income' && t.accountId === accountId) balance += t.amount;
    else if (t.type === 'expense' && t.accountId === accountId) balance -= t.amount;
    else if (t.type === 'transfer') {
      if (t.fromAccountId === accountId) balance -= t.amount;
      if (t.toAccountId === accountId) balance += t.amount;
    }
  }
  return aufCent(balance);
}

function getTotalBalance() {
  return aufCent(getAccounts().reduce((sum, a) => sum + getAccountBalance(a.id), 0));
}

function getMonthRange(year, month) {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return prefix;
}

function getMonthSummary(year, month) {
  const prefix = getMonthRange(year, month);
  const txns = getTransactions().filter(t => t.date.startsWith(prefix));
  const income = aufCent(txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0));
  const expense = aufCent(txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0));
  return { income, expense, diff: aufCent(income - expense) };
}

function getBudgetProgress(category, year, month) {
  const prefix = getMonthRange(year, month);
  const spent = aufCent(getTransactions()
    .filter(t => t.type === 'expense' && t.category === category && t.date.startsWith(prefix))
    .reduce((sum, t) => sum + t.amount, 0));
  const budget = getBudgets().find(b => b.category === category);
  const limit = budget ? budget.limit : 0;
  const percent = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
  return { spent, limit, percent, over: limit > 0 && spent > limit };
}

function sortedTransactionsDesc() {
  return getTransactions().slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}
