// Chart instances
let barChart, lineChart;
let currentBudget = 0;
let lastTotalExpense = 0;

/**
 * Initialize Chart.js Instances
 */
function initCharts() {
  const canvasBar = document.getElementById('expenseChart');
  const canvasLine = document.getElementById('spendingTrendChart');

  if (!canvasBar || !canvasLine) return;

  const ctxBar = canvasBar.getContext('2d');
  barChart = new Chart(ctxBar, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Amount (KES)',
        data: [],
        backgroundColor: 'rgba(79, 70, 229, 0.7)',
        borderColor: 'rgba(79, 70, 229, 1)',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true } }
    }
  });

  const ctxLine = canvasLine.getContext('2d');
  lineChart = new Chart(ctxLine, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Cumulative Expenditure',
        data: [],
        borderColor: 'rgba(16, 185, 129, 1)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true } }
    }
  });
}

/**
 * Helper to safely update DOM text
 */
function setInnerText(id, text) {
  const el = document.getElementById(id);
  if (el) el.innerText = text;
}

/**
 * Main Reactive Dashboard Update (called by page.js when Firebase data changes)
 */
export function updateUI(transactionsMap) {
  const tableBody = document.getElementById('transaction-table-body');
  
  if (!transactionsMap) {
    if (tableBody) {
      tableBody.innerHTML = `<tr><td colspan="4" class="px-6 py-4 text-center text-gray-400">No transaction records found.</td></tr>`;
    }
    lastTotalExpense = 0;
    setInnerText('total-expense', 'KES 0.00');
    setInnerText('total-expenses', '0.00');
    setInnerText('total-income', 'KES 0.00');
    setInnerText('total-count', '0');
    setInnerText('latest-transaction', 'None');
    setInnerText('balance', 'KES 0.00');
    return;
  }

  const transactions = Object.keys(transactionsMap).map(key => ({
    id: key,
    ...transactionsMap[key]
  }));

  let totalExpense = 0;
  let totalIncome = 0;
  const labels = [];
  const amounts = [];
  const cumulativeAmounts = [];

  if (tableBody) tableBody.innerHTML = '';

  transactions.forEach((tx) => {
    const amount = parseFloat(tx.amount) || 0;
    const type = tx.type || 'expense';

    if (type === 'income') {
      totalIncome += amount;
    } else {
      totalExpense += amount;
    }

    const recipient = tx.recipient || tx.vendor || tx.name || 'Transaction';
    const txCode = tx.txCode || tx.transactionCode || tx.code || 'N/A';
    const txDate = tx.date || tx.timestamp || 'N/A';

    labels.push(recipient);
    amounts.push(amount);
    cumulativeAmounts.push(totalExpense);

    if (tableBody) {
      const row = document.createElement('tr');
      row.className = "hover:bg-gray-50";
      row.innerHTML = `
        <td class="px-6 py-4 font-mono text-xs ${type === 'income' ? 'text-green-600' : 'text-indigo-600'} font-bold">${txCode}</td>
        <td class="px-6 py-4 font-medium text-gray-900">${recipient}</td>
        <td class="px-6 py-4 font-semibold text-gray-800">KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
        <td class="px-6 py-4 text-gray-500 text-xs">${txDate}</td>
      `;
      tableBody.appendChild(row);
    }
  });

  const remainingBalance = totalIncome - totalExpense;

  // Render Display Cards & Financial Summary
  setInnerText('total-expense', `KES ${totalExpense.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
  setInnerText('total-expenses', totalExpense.toFixed(2));
  setInnerText('total-income', `KES ${totalIncome.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
  setInnerText('total-count', transactions.length);
  setInnerText('balance', `KES ${remainingBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);

  // Latest Transaction Display
  const latest = transactions[transactions.length - 1];
  if (latest) {
    const latestRecipient = latest.recipient || latest.vendor || 'Transaction';
    const latestAmount = parseFloat(latest.amount) || 0;
    setInnerText('latest-transaction', `${latestRecipient} - KES ${latestAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`);
  }

  // Update Budget Status Alert
  lastTotalExpense = totalExpense;
  updateBudgetAlert(totalExpense);

  // Update Chart Visualizations
  if (barChart) {
    barChart.data.labels = labels;
    barChart.data.datasets[0].data = amounts;
    barChart.update();
  }

  if (lineChart) {
    lineChart.data.labels = labels;
    lineChart.data.datasets[0].data = cumulativeAmounts;
    lineChart.update();
  }
}

/**
 * Apply a budget value from Firebase (called by page.js) and refresh the alert
 */
export function applyBudget(value) {
  currentBudget = parseFloat(value) || 0;
  const formattedBudget = `KES ${currentBudget.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;

  setInnerText('display-budget', currentBudget.toFixed(2));
  setInnerText('budget-display', formattedBudget);
  updateBudgetAlert(lastTotalExpense);
}

/**
 * Updates Budget Alert Banner
 */
function updateBudgetAlert(totalExpense) {
  const statusEl = document.getElementById('budget-status');
  if (!statusEl) return;

  if (currentBudget > 0) {
    if (totalExpense > currentBudget) {
      const overAmount = totalExpense - currentBudget;
      statusEl.innerText = `⚠️ Over budget by KES ${overAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}!`;
      statusEl.className = 'status-alert danger p-3 rounded-lg text-sm font-medium bg-red-100 text-red-700';
    } else {
      const remaining = currentBudget - totalExpense;
      statusEl.innerText = `✅ Within budget. Remaining: KES ${remaining.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
      statusEl.className = 'status-alert success p-3 rounded-lg text-sm font-medium bg-green-100 text-green-700';
    }
  } else {
    statusEl.innerText = 'No monthly budget set.';
    statusEl.className = 'status-alert neutral p-3 rounded-lg text-sm font-medium bg-gray-100 text-gray-700';
  }
}

// DOM Event Handlers
document.addEventListener('DOMContentLoaded', () => {
  initCharts();

  // Handle Budget Setup Submit (window.setBudget is defined in page.js)
  const budgetForm = document.getElementById('budget-form');
  if (budgetForm) {
    budgetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('budget-input').value;
      window.setBudget(val);
      document.getElementById('budget-input').value = '';
    });
  }

  // Handle Quick Set Budget Button
  const quickBtn = document.getElementById('quick-set-budget-btn');
  if (quickBtn) {
    quickBtn.addEventListener('click', () => {
      const val = document.getElementById('budget-input-quick').value;
      window.setBudget(val);
      document.getElementById('budget-input-quick').value = '';
    });
  }

  // Handle Manual Transaction Entry (window.addTransaction is defined in page.js)
  const txForm = document.getElementById('transaction-form');
  if (txForm) {
    txForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const desc = document.getElementById('desc').value.trim();
      const amount = parseFloat(document.getElementById('amount').value);
      const type = document.getElementById('type').value;

      if (!desc || !(amount > 0)) return;

      window.addTransaction({ recipient: desc, amount, type });
      document.getElementById('desc').value = '';
      document.getElementById('amount').value = '';
    });
  }
});