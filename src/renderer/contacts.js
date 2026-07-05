const state = {
  self: {
    name: '',
    mbti: '',
    note: '',
  },
  contacts: [],
  plans: [],
};

const elements = {
  status: document.querySelector('#saveStatus'),
  contactForm: document.querySelector('#contactForm'),
  contactId: document.querySelector('#contactId'),
  contactName: document.querySelector('#contactName'),
  contactRelation: document.querySelector('#contactRelation'),
  contactMbti: document.querySelector('#contactMbti'),
  contactMbtiSwitch: document.querySelector('#contactMbtiSwitch'),
  contactNote: document.querySelector('#contactNote'),
  contactSubmit: document.querySelector('#contactSubmit'),
  cancelEdit: document.querySelector('#cancelEdit'),
  contactList: document.querySelector('#contactList'),
  contactCount: document.querySelector('#contactCount'),
  observationPanel: document.querySelector('#observationPanel'),
  activePersonHint: document.querySelector('#activePersonHint'),
  activePersonName: document.querySelector('#activePersonName'),
  observationText: document.querySelector('#observationText'),
  observationContext: document.querySelector('#observationContext'),
  observationCategory: document.querySelector('#observationCategory'),
  addObservation: document.querySelector('#addObservation'),
  aggregatePerson: document.querySelector('#aggregatePerson'),
  observationList: document.querySelector('#observationList'),
  aspirationPanel: document.querySelector('#aspirationPanel'),
};

const contactMbtiControl = window.createMbtiSwitchControl(
  elements.contactMbtiSwitch,
  elements.contactMbti,
);

let activeContactId = '';

function setStatus(message) {
  elements.status.textContent = message;

  if (message) {
    window.setTimeout(() => {
      elements.status.textContent = '';
    }, 1800);
  }
}

async function persistData(message = '已保存') {
  const savedData = await window.mbtiAssistant.saveData(state);
  state.self = savedData.self;
  state.contacts = savedData.contacts;
  renderContacts();
  setStatus(message);
}

function renderContacts() {
  elements.contactCount.textContent = String(state.contacts.length);
  if (state.contacts.length === 0) {
    elements.contactList.innerHTML = '<div class="empty-state">还没有人。先落笔一位。</div>';
    renderObservationPanel();
    return;
  }

  elements.contactList.replaceChildren(
    ...state.contacts.map((contact) => {
      const card = document.createElement('article');
      card.className = 'contact-card';

      const content = document.createElement('div');
      const nameLine = document.createElement('div');
      nameLine.className = 'contact-name';
      nameLine.append(String(contact.name || '未命名'));

      const displayMbti = contact.estimatedMbti || contact.mbti;
      if (displayMbti) {
        const tag = document.createElement('span');
        tag.className = 'mbti-tag';
        tag.textContent = displayMbti;
        nameLine.append(tag);
      }

      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = `${contact.relation || '未填写关系'} · ${(contact.observations || []).length} 条观察`;

      content.append(nameLine, meta);

      if (contact.note) {
        const note = document.createElement('div');
        note.className = 'note';
        note.textContent = contact.note;
        content.append(note);
      }

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'ghost';
      editButton.textContent = '编辑 · edit';
      editButton.addEventListener('click', () => startEditContact(contact.id));

      const observeButton = document.createElement('button');
      observeButton.type = 'button';
      observeButton.className = 'ghost';
      observeButton.textContent = '观察 · observe';
      observeButton.addEventListener('click', () => selectContact(contact.id));

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = '删除 · delete';
      deleteButton.addEventListener('click', () => deleteContact(contact.id));

      actions.append(observeButton, editButton, deleteButton);
      card.append(content, actions);

      return card;
    }),
  );
  renderObservationPanel();
}

function resetContactForm() {
  elements.contactId.value = '';
  elements.contactName.value = '';
  elements.contactRelation.value = '';
  contactMbtiControl.selectValue('');
  elements.contactNote.value = '';
  elements.contactSubmit.textContent = '添加 · add';
  elements.cancelEdit.hidden = true;
}

function startEditContact(contactId) {
  const contact = state.contacts.find((item) => item.id === contactId);

  if (!contact) {
    return;
  }

  elements.contactId.value = contact.id;
  elements.contactName.value = contact.name;
  elements.contactRelation.value = contact.relation;
  contactMbtiControl.selectValue(contact.mbti);
  elements.contactNote.value = contact.note;
  elements.contactSubmit.textContent = '保存 · save';
  elements.cancelEdit.hidden = false;
  elements.contactName.focus();
}

async function deleteContact(contactId) {
  if (!window.confirm('确定删除这个人和全部观察记录吗？')) {
    return;
  }
  state.contacts = state.contacts.filter((contact) => contact.id !== contactId);
  if (activeContactId === contactId) {
    activeContactId = '';
  }
  await persistData('已删除');
}

function selectContact(contactId) {
  activeContactId = contactId;
  renderContacts();
}

function getActiveContact() {
  return state.contacts.find((contact) => contact.id === activeContactId) || state.contacts[0];
}

function renderAnalysisSummary(container, analysis) {
  if (!analysis) {
    container.textContent = '尚未分析';
    return;
  }

  container.textContent = analysis.mbti
    ? `${analysis.mbti} · ${analysis.summary || ''}`
    : analysis.summary || (analysis.tags || []).join('、') || '已分析';
}

function renderTagList(tags) {
  const tagList = document.createElement('div');
  tagList.className = 'trait-chips';

  (tags || []).slice(0, 6).forEach((tag) => {
    const item = document.createElement('span');
    item.className = 'chip';
    item.textContent = tag;
    tagList.append(item);
  });

  return tagList;
}

function renderAspirationPanel(tags, context) {
  elements.aspirationPanel.replaceChildren();
  const safeTags = (tags || []).filter(Boolean).slice(0, 6);
  if (safeTags.length === 0) {
    elements.aspirationPanel.hidden = true;
    return;
  }

  const title = document.createElement('strong');
  title.textContent = '想向这些特质靠近吗？';
  const chips = document.createElement('div');
  chips.className = 'trait-chips';

  safeTags.forEach((tag) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ghost';
    button.textContent = tag;
    button.addEventListener('click', () => createPlanForTrait(tag, context));
    chips.append(button);
  });

  elements.aspirationPanel.append(title, chips);
  elements.aspirationPanel.hidden = false;
}

function renderObservationPanel() {
  const contact = getActiveContact();
  if (!contact) {
    elements.observationPanel.hidden = true;
    return;
  }

  activeContactId = contact.id;
  elements.observationPanel.hidden = false;
  elements.activePersonName.textContent = contact.name || '未命名';
  elements.activePersonHint.textContent = `记下一条，或做整体分析。已有 ${(contact.observations || []).length} 条。`;
  elements.observationList.replaceChildren(
    ...(contact.aggregateAnalysis
      ? [
          (() => {
            const card = document.createElement('article');
            card.className = 'observation-card aggregate-card';

            const title = document.createElement('strong');
            title.textContent = contact.aggregateAnalysis.mbti
              ? `整体 · ${contact.aggregateAnalysis.mbti}`
              : '整体分析';

            const summary = document.createElement('p');
            summary.textContent = contact.aggregateAnalysis.summary || '已完成整体分析。';

            card.append(title, summary, renderTagList(contact.aggregateAnalysis.tags));
            return card;
          })(),
        ]
      : []),
    ...(contact.observations || []).map((observation) => {
      const card = document.createElement('article');
      card.className = 'observation-card';

      const text = document.createElement('p');
      text.textContent = observation.text;

      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = `${observation.category || '观察'} · ${observation.context || '未填写场景'}`;

      const analysis = document.createElement('div');
      analysis.className = 'note';
      renderAnalysisSummary(analysis, observation.analysis);

      const analyzeButton = document.createElement('button');
      analyzeButton.type = 'button';
      analyzeButton.className = 'ghost';
      analyzeButton.textContent = '分析 · analyze';
      analyzeButton.addEventListener('click', () => analyzeObservation(observation.id));

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = '删除 · delete';
      deleteButton.addEventListener('click', () => deleteObservation(observation.id));

      const actions = document.createElement('div');
      actions.className = 'card-actions';
      actions.append(analyzeButton, deleteButton);

      card.append(text, meta, analysis, actions);
      return card;
    }),
  );

  if (contact.aggregateAnalysis?.tags) {
    renderAspirationPanel(contact.aggregateAnalysis.tags, contact.aggregateAnalysis.summary);
  } else {
    elements.aspirationPanel.hidden = true;
  }
}

elements.contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const existingContact = state.contacts.find((item) => item.id === elements.contactId.value);
  const contact = {
    ...(existingContact || {}),
    id: elements.contactId.value || `${Date.now()}`,
    name: elements.contactName.value,
    relation: elements.contactRelation.value,
    mbti: contactMbtiControl.getValue(),
    note: elements.contactNote.value,
    observations: elements.contactId.value
      ? existingContact?.observations || []
      : [],
  };

  if (elements.contactId.value) {
    state.contacts = state.contacts.map((item) => (item.id === contact.id ? contact : item));
  } else {
    state.contacts = [contact, ...state.contacts];
  }

  resetContactForm();
  await persistData();
});

elements.cancelEdit.addEventListener('click', resetContactForm);

elements.addObservation.addEventListener('click', async () => {
  const contact = getActiveContact();
  if (!contact || !elements.observationText.value.trim()) {
    setStatus('请先选择对象并输入观察');
    return;
  }

  const observation = {
    id: `${Date.now()}`,
    text: elements.observationText.value,
    context: elements.observationContext.value,
    category: elements.observationCategory.value,
    createdAt: new Date().toISOString(),
    analysis: null,
  };

  contact.observations = [observation, ...(contact.observations || [])];
  elements.observationText.value = '';
  elements.observationContext.value = '';
  elements.observationCategory.value = '行为';
  await persistData('观察已添加');
});

async function deleteObservation(observationId) {
  const contact = getActiveContact();
  if (!contact?.observations?.some((item) => item.id === observationId)) {
    return;
  }

  if (!window.confirm('确定删除这条观察记录吗？')) {
    return;
  }

  contact.observations = contact.observations.filter((item) => item.id !== observationId);
  contact.aggregateAnalysis = null;
  contact.estimatedMbti = '';
  await persistData('观察已删除');
}

async function analyzeObservation(observationId) {
  const contact = getActiveContact();
  const observation = contact?.observations?.find((item) => item.id === observationId);
  if (!contact || !observation) {
    return;
  }

  setStatus('分析中...');
  try {
    observation.analysis = await window.mbtiAssistant.analyzeObservation({
      personName: contact.name,
      text: observation.text,
    });
    await persistData('分析完成');
    renderAspirationPanel(observation.analysis.tags, observation.analysis.summary);
  } catch (error) {
    setStatus(error.message);
  }
}

elements.aggregatePerson.addEventListener('click', async () => {
  const contact = getActiveContact();
  if (!contact) {
    return;
  }

  setStatus('整体分析中...');
  try {
    contact.aggregateAnalysis = await window.mbtiAssistant.aggregatePerson({
      personName: contact.name,
      observations: contact.observations || [],
    });
    contact.estimatedMbti = contact.aggregateAnalysis.mbti || contact.estimatedMbti || '';
    await persistData('整体分析完成');
    renderAspirationPanel(contact.aggregateAnalysis.tags, contact.aggregateAnalysis.summary);
  } catch (error) {
    setStatus(error.message);
  }
});

async function createPlanForTrait(trait, context) {
  setStatus('生成计划中...');
  try {
    const plan = await window.mbtiAssistant.createPlan({ trait, context });
    state.plans = [plan, ...(state.plans || []).map((item) => ({ ...item, active: false }))];
    await persistData('今日任务已生成');
    renderAspirationPanel([trait], plan.todayTask || context);
  } catch (error) {
    setStatus(error.message);
  }
}

async function init() {
  const loadedData = await window.mbtiAssistant.readData();
  state.self = loadedData.self;
  state.contacts = loadedData.contacts;
  state.plans = loadedData.plans || [];
  activeContactId = state.contacts[0]?.id || '';
  renderContacts();
  window.mbtiAssistant.onDataUpdated((updatedData) => {
    state.self = updatedData.self;
    state.contacts = updatedData.contacts;
    state.plans = updatedData.plans || [];
    if (!state.contacts.some((contact) => contact.id === activeContactId)) {
      activeContactId = state.contacts[0]?.id || '';
    }
    renderContacts();
  });
}

init();
