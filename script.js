const TOTAL_PCS = 15;
const LOW_TIME_THRESHOLD_SECONDS = 5 * 60; // last 5 min pulses red

// pcState[n] = {
//   status: 'vacant' | 'in-use',
//   remainingSeconds: number,
//   timerEl: <element> | null   // reference for direct countdown updates
// }
const pcState = {};
for(let i = 1; i <= TOTAL_PCS; i++){
  pcState[i] = { status: 'vacant', remainingSeconds: 0, timerEl: null };
}

let customers = 0;
let rowNum = 0;
let pendingPcNumber = null; // which PC the start-modal is currently for

const pcGrid = document.getElementById('pc-grid');
const logBody = document.getElementById('log-body');

const startModal = document.getElementById('start-modal');
const modalTitle = document.getElementById('modal-title');
const modalError = document.getElementById('modal-error');
const presetGrid = document.getElementById('preset-grid');
const durationValue = document.getElementById('duration-value');
const durationUnit = document.getElementById('duration-unit');

// ----- Helpers -----
function activeCount(){
  return Object.values(pcState).filter(p => p.status === 'in-use').length;
}
function vacantCount(){
  return TOTAL_PCS - activeCount();
}
function formatTime(totalSeconds){
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function updateStats(){
  document.getElementById('stat-customers').textContent = customers;
  document.getElementById('stat-active').textContent = activeCount();
  document.getElementById('stat-units').textContent = vacantCount() + ' / ' + TOTAL_PCS;
}

function addLogRow(pcNumber, status, note){
  rowNum++;
  if(rowNum === 1){ logBody.innerHTML = ''; }
  const tr = document.createElement('tr');
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const statusClass = status === 'in-use' ? 'status-inuse' : 'status-vacant';
  const statusLabel = status === 'in-use' ? 'In Use' : 'Vacant';
  tr.innerHTML = `
    <td>${rowNum}</td>
    <td>PC ${String(pcNumber).padStart(2, '0')}</td>
    <td class="${statusClass}">${statusLabel}</td>
    <td>${time}</td>
    <td>${note}</td>
  `;
  logBody.appendChild(tr);
}

// ----- Duration presets + custom value/unit -----
function clearPresetSelection(){
  presetGrid.querySelectorAll('.preset-btn').forEach(btn => btn.classList.remove('active'));
}

presetGrid.querySelectorAll('.preset-btn').forEach(function(btn){
  btn.addEventListener('click', function(){
    const totalMinutes = Number(btn.dataset.minutes);
    if(totalMinutes % 60 === 0){
      durationValue.value = totalMinutes / 60;
      durationUnit.value = 'hours';
    } else {
      durationValue.value = totalMinutes;
      durationUnit.value = 'minutes';
    }
    clearPresetSelection();
    btn.classList.add('active');
    modalError.textContent = '';
  });
});

// Editing the custom fields manually deselects any active preset
durationValue.addEventListener('input', clearPresetSelection);
durationUnit.addEventListener('change', clearPresetSelection);

function getSelectedTotalMinutes(){
  const value = Number(durationValue.value);
  if(!value || value <= 0) return 0;
  return durationUnit.value === 'hours' ? value * 60 : value;
}

// ----- Start Rental modal -----
function openStartModal(pcNumber){
  pendingPcNumber = pcNumber;
  modalTitle.textContent = 'Start Rental — PC ' + String(pcNumber).padStart(2, '0');
  durationValue.value = 1;
  durationUnit.value = 'hours';
  clearPresetSelection();
  presetGrid.querySelector('[data-minutes="60"]').classList.add('active');
  modalError.textContent = '';
  startModal.classList.add('open');
}
function closeStartModal(){
  startModal.classList.remove('open');
  pendingPcNumber = null;
}

document.getElementById('start-cancel-btn').addEventListener('click', closeStartModal);
startModal.addEventListener('click', function(e){
  if(e.target === startModal){ closeStartModal(); }
});

document.getElementById('start-confirm-btn').addEventListener('click', function(){
  const totalMinutes = getSelectedTotalMinutes();
  if(!totalMinutes){
    modalError.textContent = 'Enter a valid duration.';
    return;
  }
  startRental(pendingPcNumber, totalMinutes);
  closeStartModal();
});

// ----- Start / stop rentals -----
function startRental(pcNumber, minutes){
  const state = pcState[pcNumber];
  state.status = 'in-use';
  state.remainingSeconds = minutes * 60;

  customers++;
  addLogRow(pcNumber, 'in-use', minutes + ' min set');

  renderPcGrid();
  updateStats();
}

function stopRental(pcNumber, note){
  const state = pcState[pcNumber];
  state.status = 'vacant';
  state.remainingSeconds = 0;
  state.timerEl = null;

  addLogRow(pcNumber, 'vacant', note);

  renderPcGrid();
  updateStats();
}

function handlePcClick(pcNumber){
  const state = pcState[pcNumber];
  if(state.status === 'vacant'){
    openStartModal(pcNumber);
  } else {
    stopRental(pcNumber, 'Stopped manually');
  }
}

// ----- Rendering -----
function renderPcGrid(){
  pcGrid.innerHTML = '';
  for(let i = 1; i <= TOTAL_PCS; i++){
    const state = pcState[i];
    const card = document.createElement('div');
    card.className = 'pc-card' + (state.status === 'in-use' ? ' in-use' : '');
    card.addEventListener('click', () => handlePcClick(i));

    const name = document.createElement('div');
    name.className = 'pc-name';
    name.textContent = 'PC ' + String(i).padStart(2, '0');
    card.appendChild(name);

    const badge = document.createElement('div');
    badge.className = 'pc-badge';
    badge.textContent = state.status === 'in-use' ? 'In Use' : 'Vacant';
    card.appendChild(badge);

    if(state.status === 'in-use'){
      const timer = document.createElement('div');
      timer.className = 'pc-timer';
      timer.textContent = formatTime(state.remainingSeconds);
      card.appendChild(timer);
      state.timerEl = timer; // keep a live reference for the ticking clock
      if(state.remainingSeconds <= LOW_TIME_THRESHOLD_SECONDS){
        card.classList.add('time-low');
      }
    } else {
      state.timerEl = null;
    }

    pcGrid.appendChild(card);
  }
}

// ----- Countdown clock (single interval driving every active PC) -----
setInterval(function(){
  let needsRender = false;
  for(let i = 1; i <= TOTAL_PCS; i++){
    const state = pcState[i];
    if(state.status !== 'in-use') continue;

    state.remainingSeconds--;

    if(state.remainingSeconds <= 0){
      stopRental(i, "Time's up — auto-stopped");
      needsRender = true; // stopRental already re-renders, skip double work below
      continue;
    }

    if(state.timerEl){
      state.timerEl.textContent = formatTime(state.remainingSeconds);
      const card = state.timerEl.closest('.pc-card');
      if(card){
        card.classList.toggle('time-low', state.remainingSeconds <= LOW_TIME_THRESHOLD_SECONDS);
      }
    }
  }
}, 1000);

// Initial render
renderPcGrid();
updateStats();