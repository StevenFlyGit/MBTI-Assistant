const elements = {
  form: document.querySelector('#selfForm'),
  name: document.querySelector('#selfName'),
  mbti: document.querySelector('#selfMbti'),
  mbtiSwitch: document.querySelector('#selfMbtiSwitch'),
  note: document.querySelector('#selfNote'),
  avatar: document.querySelector('#selfAvatar'),
  typeLabel: document.querySelector('#selfTypeLabel'),
  assessmentText: document.querySelector('#assessmentText'),
  assessSelf: document.querySelector('#assessSelf'),
  assessmentResult: document.querySelector('#assessmentResult'),
  status: document.querySelector('#saveStatus'),
};

const MIN_ASSESSMENT_TEXT_LENGTH = 12;

const mbtiControl = window.createMbtiSwitchControl(elements.mbtiSwitch, elements.mbti, {
  onChange: () => saveSelf('已保存'),
});

let currentData = {
  self: {
    name: '',
    mbti: '',
    note: '',
    assessmentText: '',
    assessmentResult: null,
  },
  contacts: [],
  plans: [],
};

function setStatus(message) {
  elements.status.textContent = message;

  if (message) {
    window.setTimeout(() => {
      elements.status.textContent = '';
    }, 1800);
  }
}

function renderSelf() {
  elements.name.value = currentData.self.name;
  mbtiControl.selectValue(currentData.self.mbti);
  elements.note.value = currentData.self.note;
  elements.assessmentText.value = currentData.self.assessmentText || '';
  window.MBTI_META.renderAvatar(elements.avatar, currentData.self.mbti, { compact: true });
  elements.typeLabel.textContent = currentData.self.mbti
    ? `${currentData.self.mbti} · your glyph`
    : '尚未落笔';
  renderAssessmentResult(currentData.self.assessmentResult);
}

function renderAssessmentResult(result) {
  elements.assessmentResult.replaceChildren();
  if (!result) {
    elements.assessmentResult.innerHTML = '<div class="empty-state small">分析结果会显示在这里。</div>';
    return;
  }

  const card = document.createElement('article');
  card.className = 'result-card';

  const title = document.createElement('div');
  title.className = 'result-title';
  title.textContent = result.mbti
    ? `建议 · ${result.mbti} · 置信 ${Math.round((result.confidence || 0) * 100)}%`
    : '未落定';

  const summary = document.createElement('p');
  summary.textContent = result.summary || '没有摘要。';

  const axisList = document.createElement('div');
  axisList.className = 'axis-evidence-list';
  Object.entries(result.axisEvidence || {}).forEach(([axis, evidence]) => {
    const item = document.createElement('span');
    item.textContent = `${axis}: ${evidence}`;
    axisList.append(item);
  });

  const caveat = document.createElement('small');
  caveat.className = 'caveat';
  caveat.textContent = result.caveat || 'MBTI 只是自我反思标签，不是诊断。';

  const acceptButton = document.createElement('button');
  acceptButton.type = 'button';
  acceptButton.textContent = '接受 · accept';
  acceptButton.disabled = !result.mbti;
  acceptButton.addEventListener('click', async () => {
    mbtiControl.selectValue(result.mbti);
    await saveSelf('已接受测评结果');
  });

  card.append(title, summary, axisList, caveat, acceptButton);
  elements.assessmentResult.append(card);
}

function renderAssessmentError(message) {
  const card = document.createElement('article');
  card.className = 'result-card is-error';

  const title = document.createElement('div');
  title.className = 'result-title';
  title.textContent = '分析失败';

  const detail = document.createElement('p');
  detail.textContent = message || '请检查 .env 中的 OpenAI 兼容配置后重试。';

  card.append(title, detail);
  elements.assessmentResult.replaceChildren(card);
}

async function saveSelf(message = '已保存') {
  currentData = await window.mbtiAssistant.saveData({
    ...currentData,
    self: {
      ...currentData.self,
      name: elements.name.value,
      mbti: mbtiControl.getValue(),
      note: elements.note.value,
      assessmentText: elements.assessmentText.value,
    },
  });

  renderSelf();
  setStatus(message);
  try {
    await window.mbtiAssistant.refreshAssistant?.();
  } catch (error) {
    console.warn('[self] refresh assistant failed:', error);
  }
}

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
});

function saveIfChanged(field) {
  return () => {
    const value = elements[field].value;
    if (value !== currentData.self[field]) {
      saveSelf('已保存');
    }
  };
}

elements.name.addEventListener('blur', saveIfChanged('name'));
elements.note.addEventListener('blur', saveIfChanged('note'));
elements.assessmentText.addEventListener('blur', saveIfChanged('assessmentText'));

elements.assessSelf.addEventListener('click', async () => {
  const assessmentText = elements.assessmentText.value.trim();
  if (assessmentText.length < MIN_ASSESSMENT_TEXT_LENGTH) {
    const message = '请至少输入一段较完整的生活、工作或待人处事描述。';
    renderAssessmentError(message);
    setStatus(message);
    elements.assessmentText.focus();
    return;
  }

  setStatus('分析中...');
  elements.assessSelf.disabled = true;

  try {
    const result = await window.mbtiAssistant.assessSelf(assessmentText);
    currentData = await window.mbtiAssistant.saveData({
      ...currentData,
      self: {
        ...currentData.self,
        assessmentText,
        assessmentResult: result,
      },
    });
    renderSelf();
    setStatus('分析完成');
  } catch (error) {
    renderAssessmentError(error.message);
    setStatus(error.message);
  } finally {
    elements.assessSelf.disabled = false;
  }
});


async function init() {
  currentData = await window.mbtiAssistant.readData();
  currentData = {
    ...currentData,
    self: {
      name: '',
      mbti: '',
      note: '',
      assessmentText: '',
      assessmentResult: null,
      ...currentData.self,
    },
  };
  renderSelf();
  window.mbtiAssistant.onDataUpdated((updatedData) => {
    currentData = {
      ...updatedData,
      self: {
        name: '',
        mbti: '',
        note: '',
        assessmentText: '',
        assessmentResult: null,
        ...updatedData.self,
      },
    };
    renderSelf();
  });
}

init();
