const openSelfButton = document.querySelector('#openSelf');
const openContactsButton = document.querySelector('#openContacts');
const assistantAvatarButton = document.querySelector('#assistantAvatar');
const taskPanel = document.querySelector('#taskPanel');

let currentData = null;

function getLocalDateKey(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayTask(data) {
  const todayKey = getLocalDateKey();
  return (data.plans || []).find(
    (plan) => plan.active && plan.todayTask && getLocalDateKey(plan.createdAt) === todayKey,
  );
}

function renderTaskPanel(plan) {
  if (!plan) {
    taskPanel.hidden = true;
    taskPanel.replaceChildren();
    return;
  }

  const title = document.createElement('strong');
  title.textContent = plan.title || '今日微行动';
  const task = document.createElement('span');
  task.textContent = plan.todayTask;
  const trait = document.createElement('small');
  trait.textContent = plan.trait ? `靠近：${plan.trait}` : '轻量练习';
  taskPanel.replaceChildren(title, task, trait);
  taskPanel.hidden = false;
}

function renderAssistant(data) {
  currentData = data;
  const mbti = data.self?.mbti || '';
  console.log('[assistant] renderAssistant, mbti =', JSON.stringify(mbti));
  window.MBTI_META.renderAvatar(assistantAvatarButton, mbti);
  const display = window.MBTI_META.displayLetters(mbti);
  assistantAvatarButton.setAttribute('aria-label', `${display} 桌面助手，点击查看今日任务或打开我的 MBTI`);
  assistantAvatarButton.classList.toggle('has-task', Boolean(getTodayTask(data)));
  renderTaskPanel(null);
}

openSelfButton.addEventListener('click', () => {
  window.mbtiAssistant.openSelf();
});

openContactsButton.addEventListener('click', () => {
  window.mbtiAssistant.openContacts();
});

assistantAvatarButton.addEventListener('click', () => {
  const plan = getTodayTask(currentData || {});
  if (plan) {
    renderTaskPanel(taskPanel.hidden ? plan : null);
    return;
  }

  window.mbtiAssistant.openSelf();
});

async function refreshFromDisk(reason = 'unknown') {
  try {
    const data = await window.mbtiAssistant.readData();
    console.log('[assistant] refreshFromDisk from', reason, '→ mbti =', JSON.stringify(data.self?.mbti || ''));
    renderAssistant(data);
  } catch (error) {
    console.warn('[assistant] refresh failed:', error);
  }
}

async function init() {
  console.log('[assistant] init');
  await refreshFromDisk('init');
  window.mbtiAssistant.onDataUpdated((updatedData) => {
    console.log('[assistant] onDataUpdated event received');
    renderAssistant(updatedData);
  });
  window.addEventListener('focus', () => refreshFromDisk('focus'));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshFromDisk('visibilitychange');
    }
  });
}

init();
