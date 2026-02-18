// ===========================
//   CALCX — MODERN CALCULATOR
//   script.js
// ===========================

// ---------- STATE ----------
const state = {
  display: '0',
  expression: '',
  operand1: null,
  operand2: null,
  operator: null,
  waitingForOperand: false,
  justEvaluated: false,
  history: []
};

// ---------- DOM REFS ----------
const displayEl      = document.getElementById('display');
const expressionEl   = document.getElementById('expression');
const resultPreview  = document.getElementById('resultPreview');
const historyPanel   = document.getElementById('historyPanel');
const historyList    = document.getElementById('historyList');
const historyBtn     = document.getElementById('historyBtn');
const closeHistory   = document.getElementById('closeHistory');
const clearHistoryBtn= document.getElementById('clearHistory');
const copyBtn        = document.getElementById('copyBtn');
const signBtn        = document.getElementById('signBtn');
const percentBtn     = document.getElementById('percentBtn');
const modeToggle     = document.getElementById('modeToggle');
const modeIcon       = document.getElementById('modeIcon');
const toastEl        = document.getElementById('toast');

// ---------- UTILITY ----------
function formatNumber(num) {
  if (isNaN(num) || !isFinite(num)) return String(num);
  const str = parseFloat(num.toPrecision(12)).toString();
  const parts = str.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function unformat(str) {
  return str.replace(/,/g, '');
}

function showToast(msg = 'Copied!') {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2000);
}

function addRipple(btn) {
  btn.classList.remove('ripple');
  void btn.offsetWidth; // reflow
  btn.classList.add('ripple');
}

function popDisplay() {
  displayEl.classList.remove('pop');
  void displayEl.offsetWidth;
  displayEl.classList.add('pop');
}

function shakeDisplay() {
  displayEl.classList.add('shake');
  setTimeout(() => displayEl.classList.remove('shake'), 400);
}

function updateDisplay(value) {
  state.display = String(value);
  displayEl.textContent = formatNumber(parseFloat(unformat(state.display)));
  if (isNaN(parseFloat(unformat(state.display)))) {
    displayEl.textContent = state.display;
  }
  popDisplay();
}

function updateExpression(expr) {
  expressionEl.textContent = expr || '';
}

function updatePreview(val) {
  resultPreview.textContent = val ? '= ' + formatNumber(parseFloat(val)) : '';
}

// ---------- CALCULATE ----------
function calculate(a, op, b) {
  a = parseFloat(a);
  b = parseFloat(b);
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? 'Error' : a / b;
    default:  return b;
  }
}

// ---------- HISTORY ----------
function addHistory(expr, result) {
  const entry = { expr, result, time: new Date().toLocaleTimeString() };
  state.history.unshift(entry);
  renderHistory();
}

function renderHistory() {
  if (state.history.length === 0) {
    historyList.innerHTML = '<p class="no-history">No calculations yet.</p>';
    return;
  }
  historyList.innerHTML = state.history.map((h, i) => `
    <div class="history-item" data-index="${i}">
      <div class="h-expr">${h.expr}</div>
      <div class="h-result">= ${formatNumber(h.result)}</div>
    </div>
  `).join('');

  historyList.querySelectorAll('.history-item').forEach(item => {
    item.addEventListener('click', () => {
      const idx = parseInt(item.dataset.index);
      const entry = state.history[idx];
      state.display = String(entry.result);
      state.justEvaluated = true;
      state.waitingForOperand = false;
      state.operand1 = entry.result;
      state.operator = null;
      updateDisplay(entry.result);
      updateExpression(entry.expr);
      updatePreview('');
      historyPanel.classList.remove('open');
    });
  });
}

// ---------- OPERATOR HIGHLIGHT ----------
function highlightOperator(op) {
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active-op'));
  if (op) {
    document.querySelectorAll('.btn-op').forEach(b => {
      if (b.dataset.action === op) b.classList.add('active-op');
    });
  }
}

// ---------- ACTIONS ----------
function handleNumber(val) {
  if (state.waitingForOperand || state.justEvaluated) {
    state.display = val === '.' ? '0.' : val;
    state.waitingForOperand = false;
    state.justEvaluated = false;
  } else {
    if (val === '.' && state.display.includes('.')) return;
    if (state.display === '0' && val !== '.') {
      state.display = val;
    } else {
      if (unformat(state.display).replace('.', '').length >= 12) return;
      state.display = state.display + val;
    }
  }
  updateDisplay(state.display);

  // Live preview
  if (state.operator !== null && state.operand1 !== null) {
    const raw = parseFloat(unformat(state.display));
    const preview = calculate(state.operand1, state.operator, raw);
    if (!isNaN(preview) && isFinite(preview)) {
      updatePreview(preview);
    }
  }
}

function handleOperator(op) {
  const currentVal = parseFloat(unformat(state.display));

  if (state.operator !== null && !state.waitingForOperand) {
    // Chain calculation
    const result = calculate(state.operand1, state.operator, currentVal);
    if (result === 'Error') {
      updateDisplay('Error');
      updateExpression('Cannot divide by zero');
      shakeDisplay();
      state.operand1 = null;
      state.operator = null;
      state.waitingForOperand = true;
      highlightOperator(null);
      return;
    }
    state.operand1 = result;
    updateDisplay(result);
    updateExpression(formatNumber(result) + ' ' + op);
  } else {
    state.operand1 = currentVal;
    updateExpression(formatNumber(currentVal) + ' ' + op);
  }

  state.operator = op;
  state.waitingForOperand = true;
  state.justEvaluated = false;
  updatePreview('');
  highlightOperator(op);
}

function handleEquals() {
  if (state.operator === null || state.operand1 === null) return;

  const currentVal = parseFloat(unformat(state.display));
  const exprString = `${formatNumber(state.operand1)} ${state.operator} ${formatNumber(currentVal)}`;
  const result = calculate(state.operand1, state.operator, currentVal);

  if (result === 'Error') {
    updateDisplay('Error');
    updateExpression('Cannot divide by zero');
    shakeDisplay();
    state.operator = null;
    state.operand1 = null;
    state.waitingForOperand = true;
    highlightOperator(null);
    return;
  }

  addHistory(exprString, result);
  updateExpression(exprString + ' =');
  updateDisplay(result);
  updatePreview('');

  state.operand1 = result;
  state.operator = null;
  state.waitingForOperand = false;
  state.justEvaluated = true;
  highlightOperator(null);
}

function handleClear() {
  state.display = '0';
  state.expression = '';
  state.operand1 = null;
  state.operand2 = null;
  state.operator = null;
  state.waitingForOperand = false;
  state.justEvaluated = false;
  updateDisplay('0');
  updateExpression('');
  updatePreview('');
  highlightOperator(null);
}

function handleBackspace() {
  if (state.waitingForOperand || state.justEvaluated) return;
  if (state.display.length <= 1 || state.display === 'Error') {
    state.display = '0';
  } else {
    state.display = state.display.slice(0, -1);
  }
  updateDisplay(state.display);

  // Update live preview
  if (state.operator !== null && state.operand1 !== null) {
    const raw = parseFloat(unformat(state.display));
    if (!isNaN(raw)) {
      const preview = calculate(state.operand1, state.operator, raw);
      if (!isNaN(preview) && isFinite(preview)) updatePreview(preview);
      else updatePreview('');
    }
  }
}

function handleSqrt() {
  const val = parseFloat(unformat(state.display));
  if (val < 0) {
    updateDisplay('Error');
    updateExpression('√ of negative');
    shakeDisplay();
    return;
  }
  const result = Math.sqrt(val);
  updateExpression(`√(${formatNumber(val)})`);
  updateDisplay(result);
  state.operand1 = result;
  state.justEvaluated = true;
  state.waitingForOperand = false;
  updatePreview('');
  highlightOperator(null);
}

function handleSign() {
  if (state.display === '0' || state.display === 'Error') return;
  const val = parseFloat(unformat(state.display)) * -1;
  state.display = String(val);
  updateDisplay(val);
  if (state.operator !== null && state.operand1 !== null) {
    const preview = calculate(state.operand1, state.operator, val);
    if (!isNaN(preview) && isFinite(preview)) updatePreview(preview);
  }
}

function handlePercent() {
  const val = parseFloat(unformat(state.display));
  let result;
  if (state.operator !== null && state.operand1 !== null) {
    result = state.operand1 * (val / 100);
  } else {
    result = val / 100;
  }
  state.display = String(result);
  updateDisplay(result);
  if (state.operator !== null && state.operand1 !== null) {
    const preview = calculate(state.operand1, state.operator, result);
    if (!isNaN(preview) && isFinite(preview)) updatePreview(preview);
  }
}

// ---------- EVENT LISTENERS — BUTTONS ----------
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    addRipple(btn);

    const action = btn.dataset.action;
    const value  = btn.dataset.value;

    if (value !== undefined) {
      handleNumber(value);
    } else if (action === 'clear') {
      handleClear();
    } else if (action === 'backspace') {
      handleBackspace();
    } else if (action === 'sqrt') {
      handleSqrt();
    } else if (action === '=') {
      handleEquals();
    } else if (['+', '−', '×', '÷'].includes(action)) {
      handleOperator(action);
    }
  });
});

// Quick row buttons
signBtn.addEventListener('click', () => { addRipple(signBtn); handleSign(); });
percentBtn.addEventListener('click', () => { addRipple(percentBtn); handlePercent(); });

copyBtn.addEventListener('click', () => {
  const val = unformat(displayEl.textContent);
  navigator.clipboard.writeText(val).then(() => showToast('Copied!')).catch(() => {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = val;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Copied!');
  });
});

// ---------- HISTORY PANEL ----------
historyBtn.addEventListener('click', () => {
  historyPanel.classList.toggle('open');
});
closeHistory.addEventListener('click', () => {
  historyPanel.classList.remove('open');
});
clearHistoryBtn.addEventListener('click', () => {
  state.history = [];
  renderHistory();
});

// Click outside to close history panel
document.addEventListener('click', (e) => {
  if (historyPanel.classList.contains('open') &&
      !historyPanel.contains(e.target) &&
      e.target !== historyBtn) {
    historyPanel.classList.remove('open');
  }
});

// ---------- THEME TOGGLE ----------
modeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light-theme');
  const isLight = document.body.classList.contains('light-theme');
  modeIcon.className = isLight ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
});

// ---------- KEYBOARD SUPPORT ----------
document.addEventListener('keydown', (e) => {
  const key = e.key;

  if (key >= '0' && key <= '9') {
    handleNumber(key);
    highlightKey(key);
  } else if (key === '.') {
    handleNumber('.');
  } else if (key === '+') {
    handleOperator('+');
  } else if (key === '-') {
    handleOperator('−');
  } else if (key === '*') {
    handleOperator('×');
  } else if (key === '/') {
    e.preventDefault();
    handleOperator('÷');
  } else if (key === 'Enter' || key === '=') {
    handleEquals();
    flashEqBtn();
  } else if (key === 'Backspace') {
    handleBackspace();
  } else if (key === 'Escape') {
    handleClear();
  } else if (key === '%') {
    handlePercent();
  }
});

function flashEqBtn() {
  const eqBtn = document.querySelector('.btn-eq');
  if (eqBtn) {
    eqBtn.classList.add('ripple');
    setTimeout(() => eqBtn.classList.remove('ripple'), 400);
  }
}

function highlightKey(key) {
  document.querySelectorAll('.btn-num').forEach(b => {
    if (b.dataset.value === key) {
      b.classList.add('ripple');
      setTimeout(() => b.classList.remove('ripple'), 400);
    }
  });
}

// ---------- INIT ----------
updateDisplay('0');
updateExpression('');
renderHistory();