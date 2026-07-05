const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

let assistantWindow;
let selfWindow;
let contactsWindow;
let tray;
let isQuitting = false;

const WINDOW_SIZE = {
  width: 200,
  height: 200,
};

const DEFAULT_DATA = {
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

const VALID_MBTI_PATTERN = /^[EI][SN][TF][JP]$/;

function getDataPath() {
  return path.join(app.getPath('userData'), 'mbti-data.json');
}

function getEnvPath() {
  return path.join(app.getAppPath(), '.env');
}

function normalizeMbti(value) {
  const normalized = String(value || '').trim().toUpperCase();
  return VALID_MBTI_PATTERN.test(normalized) ? normalized : '';
}

function normalizeConfidence(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(0, Math.min(1, number));
}

function sanitizeAnalysisResult(result) {
  if (!result || typeof result !== 'object') {
    return null;
  }

  return {
    mbti: normalizeMbti(result.mbti),
    confidence: normalizeConfidence(result.confidence),
    axisEvidence:
      result.axisEvidence && typeof result.axisEvidence === 'object' ? result.axisEvidence : {},
    summary: String(result.summary || '').trim(),
    caveat: String(result.caveat || '').trim(),
    tags: Array.isArray(result.tags) ? result.tags.map((tag) => String(tag).trim()).filter(Boolean) : [],
    axisSignals: Array.isArray(result.axisSignals) ? result.axisSignals : [],
    createdAt: String(result.createdAt || new Date().toISOString()),
  };
}

function sanitizeObservation(observation) {
  return {
    id: String(observation?.id || `${Date.now()}-${Math.random()}`),
    text: String(observation?.text || observation?.note || '').trim(),
    context: String(observation?.context || '').trim(),
    category: String(observation?.category || '').trim(),
    createdAt: String(observation?.createdAt || new Date().toISOString()),
    analysis: sanitizeAnalysisResult(observation?.analysis),
  };
}

function sanitizePlan(plan) {
  return {
    id: String(plan?.id || `${Date.now()}-${Math.random()}`),
    title: String(plan?.title || '今日微行动').trim(),
    trait: String(plan?.trait || '').trim(),
    todayTask: String(plan?.todayTask || '').trim(),
    steps: Array.isArray(plan?.steps) ? plan.steps.map((step) => String(step).trim()).filter(Boolean) : [],
    createdAt: String(plan?.createdAt || new Date().toISOString()),
    active: plan?.active !== false,
  };
}

function sanitizeData(data) {
  return {
    self: {
      name: String(data?.self?.name || '').trim(),
      mbti: normalizeMbti(data?.self?.mbti),
      note: String(data?.self?.note || '').trim(),
      assessmentText: String(data?.self?.assessmentText || '').trim(),
      assessmentResult: sanitizeAnalysisResult(data?.self?.assessmentResult),
    },
    contacts: Array.isArray(data?.contacts)
      ? data.contacts.map((contact) => ({
          id: String(contact.id || `${Date.now()}-${Math.random()}`),
          name: String(contact.name || '').trim(),
          relation: String(contact.relation || '').trim(),
          mbti: normalizeMbti(contact.mbti),
          note: String(contact.note || '').trim(),
          estimatedMbti: normalizeMbti(contact.estimatedMbti),
          aggregateAnalysis: sanitizeAnalysisResult(contact.aggregateAnalysis),
          observations: Array.isArray(contact.observations)
            ? contact.observations.map(sanitizeObservation)
            : contact.note
              ? [
                  sanitizeObservation({
                    text: contact.note,
                    context: '旧版备注迁移',
                    category: '备注',
                  }),
                ]
              : [],
        }))
      : [],
    plans: Array.isArray(data?.plans) ? data.plans.map(sanitizePlan) : [],
  };
}

async function readMbtiData() {
  try {
    const rawData = await fs.readFile(getDataPath(), 'utf8');
    return sanitizeData(JSON.parse(rawData));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Failed to read local MBTI data:', error);
    }

    return DEFAULT_DATA;
  }
}

async function writeMbtiData(data) {
  const sanitizedData = sanitizeData(data);
  await fs.mkdir(path.dirname(getDataPath()), { recursive: true });
  await fs.writeFile(getDataPath(), JSON.stringify(sanitizedData, null, 2), 'utf8');
  broadcastDataUpdated(sanitizedData);
  return sanitizedData;
}

function broadcastDataUpdated(data) {
  [assistantWindow, selfWindow, contactsWindow].forEach((window) => {
    if (window && !window.isDestroyed()) {
      window.webContents.send('mbti-data:updated', data);
    }
  });
}

function createTrayIcon() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill="#2f8f71"/>
      <path d="M8 10h4l4 5 4-5h4v12h-4v-6l-4 5-4-5v6H8z" fill="#ffffff"/>
    </svg>
  `;

  return nativeImage.createFromDataURL(
    `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
  );
}

function createAssistantWindow() {
  assistantWindow = new BrowserWindow({
    width: WINDOW_SIZE.width,
    height: WINDOW_SIZE.height,
    frame: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  assistantWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  assistantWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      assistantWindow.hide();
    }
  });
}

function createDataWindow({ title, fileName }) {
  const window = new BrowserWindow({
    width: 920,
    height: 680,
    minWidth: 720,
    minHeight: 560,
    title,
    show: false,
    backgroundColor: '#f6fbf8',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.loadFile(path.join(__dirname, 'renderer', fileName));

  window.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      window.hide();
    }
  });

  return window;
}

function createSelfWindow() {
  selfWindow = createDataWindow({
    title: '我的 MBTI',
    fileName: 'self.html',
  });
}

function createContactsWindow() {
  contactsWindow = createDataWindow({
    title: '观察记录',
    fileName: 'contacts.html',
  });
}

function showSelfWindow() {
  if (!selfWindow) {
    createSelfWindow();
  }

  selfWindow.show();
  selfWindow.focus();
}

function showContactsWindow() {
  if (!contactsWindow) {
    createContactsWindow();
  }

  contactsWindow.show();
  contactsWindow.focus();
}

function showAssistantWindow() {
  if (!assistantWindow) {
    createAssistantWindow();
  }

  assistantWindow.show();
  assistantWindow.focus();
  pushAssistantData();
}

async function pushAssistantData() {
  if (!assistantWindow || assistantWindow.isDestroyed()) {
    return;
  }
  try {
    const data = await readMbtiData();
    if (assistantWindow && !assistantWindow.isDestroyed()) {
      assistantWindow.webContents.send('mbti-data:updated', data);
    }
  } catch (error) {
    console.warn('Failed to push assistant data:', error);
  }
}

function toggleAssistantWindow() {
  if (!assistantWindow) {
    createAssistantWindow();
  }

  if (assistantWindow.isVisible()) {
    assistantWindow.hide();
    return;
  }

  showAssistantWindow();
}

function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('MBTI Assistant');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '我的 MBTI',
        click: showSelfWindow,
      },
      {
        label: '观察记录',
        click: showContactsWindow,
      },
      {
        label: '测试 LLM 配置',
        click: async () => {
          const result = await testLlmConfig();
          dialog.showMessageBox({
            type: result.ok ? 'info' : 'warning',
            title: result.ok ? 'LLM 配置可用' : 'LLM 配置不可用',
            message: result.message,
            detail: result.detail || '',
          });
        },
      },
      { type: 'separator' },
      {
        label: '显示/隐藏',
        click: toggleAssistantWindow,
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );

  tray.on('double-click', toggleAssistantWindow);
}

function parseEnvValue(rawValue) {
  const trimmed = String(rawValue || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

async function readLlmConfig() {
  let rawEnv = '';
  try {
    rawEnv = await fs.readFile(getEnvPath(), 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  const fileEnv = {};
  rawEnv.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
      return;
    }

    const separatorIndex = trimmed.indexOf('=');
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1);
    fileEnv[key] = parseEnvValue(value);
  });

  const baseUrl =
    fileEnv.OPENAI_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    apiKey: fileEnv.OPENAI_API_KEY || process.env.OPENAI_API_KEY || '',
    model: fileEnv.OPENAI_MODEL || process.env.OPENAI_MODEL || '',
    transcribeModel:
      fileEnv.OPENAI_TRANSCRIBE_MODEL || process.env.OPENAI_TRANSCRIBE_MODEL || 'whisper-1',
    envPath: getEnvPath(),
  };
}

async function readPublicLlmConfig() {
  const config = await readLlmConfig();
  return {
    baseUrl: config.baseUrl,
    model: config.model,
    transcribeModel: config.transcribeModel,
    envPath: config.envPath,
    apiKeyConfigured: Boolean(config.apiKey),
    configured: Boolean(config.apiKey && config.model),
  };
}

function assertLlmConfig(config) {
  if (!config.apiKey || !config.model) {
    throw new Error('请先在 .env 中配置 OPENAI_API_KEY 和 OPENAI_MODEL。');
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function redactSensitiveText(value, config = {}) {
  let text = String(value || '');

  if (config.apiKey) {
    text = text.replace(new RegExp(escapeRegExp(config.apiKey), 'g'), '[已隐藏密钥]');
  }

  return text
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [已隐藏密钥]')
    .replace(/(Authorization\s*[:=]\s*)([^\s,;}]+)/gi, '$1[已隐藏密钥]')
    .replace(/((?:api[_-]?key|OPENAI_API_KEY)\s*[:=]\s*)([^\s,;}]+)/gi, '$1[已隐藏密钥]');
}

function createProviderStatusError(status) {
  return new Error(`LLM 请求失败 (${status})。请检查服务地址、模型、额度或密钥权限。`);
}

function createSafeLlmError(error, config = {}) {
  const message = redactSensitiveText(error?.message || 'LLM 请求失败，请稍后重试。', config);
  return new Error(message);
}

function extractJson(text) {
  const trimmed = String(text || '').trim();
  try {
    return JSON.parse(trimmed);
  } catch (_error) {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error('LLM 未返回可解析的 JSON。');
    }
    return JSON.parse(match[0]);
  }
}

async function callChatJson({ system, user }) {
  const config = await readLlmConfig();
  assertLlmConfig(config);

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });

    const responseText = await response.text();
    if (!response.ok) {
      throw createProviderStatusError(response.status);
    }

    const payload = JSON.parse(responseText);
    const content = payload?.choices?.[0]?.message?.content || '';
    return extractJson(content);
  } catch (error) {
    throw createSafeLlmError(error, config);
  }
}

async function testLlmConfig() {
  try {
    const result = await callChatJson({
      system: 'You are a configuration checker. Return only JSON.',
      user: 'Return {"ok":true,"message":"pong"}',
    });

    return {
      ok: Boolean(result.ok),
      message: result.ok ? 'LLM 配置测试成功。' : 'LLM 有响应，但返回内容不符合预期。',
      detail: result.message || '',
    };
  } catch (error) {
    return {
      ok: false,
      message: 'LLM 配置测试失败。',
      detail: error.message,
    };
  }
}

async function analyzeSelfDescription(_event, text) {
  const description = String(text || '').trim();
  if (description.length < 12) {
    throw new Error('请至少输入一段较完整的生活、工作或待人处事描述。');
  }

  const result = await callChatJson({
    system:
      '你是一个谨慎的 MBTI 自我反思助手。MBTI 不是诊断。只返回 JSON，不要 Markdown。',
    user: `根据以下中文自我描述，估计 MBTI。返回字段：mbti, confidence(0-1), axisEvidence对象(E/I,S/N,T/F,J/P), summary, caveat。\n\n描述：${description}`,
  });

  return sanitizeAnalysisResult({ ...result, createdAt: new Date().toISOString() });
}

async function analyzeObservation(_event, payload) {
  const observationText = String(payload?.text || '').trim();
  const personName = String(payload?.personName || '这个人').trim();
  if (observationText.length < 4) {
    throw new Error('请先输入一条可分析的观察记录。');
  }

  const result = await callChatJson({
    system:
      '你是一个谨慎的行为观察分析助手。只做非诊断性 MBTI 倾向标签分析。只返回 JSON，不要 Markdown。',
    user: `人物：${personName}\n观察：${observationText}\n\n返回字段：tags数组, axisSignals数组(每项含axis, lean, confidence, evidence), summary。`,
  });

  return sanitizeAnalysisResult({ ...result, createdAt: new Date().toISOString() });
}

async function aggregatePersonMbti(_event, payload) {
  const personName = String(payload?.personName || '这个人').trim();
  const observations = Array.isArray(payload?.observations) ? payload.observations : [];
  const observationText = observations
    .map((item, index) => `${index + 1}. ${String(item.text || '').trim()}`)
    .filter((item) => item.length > 3)
    .join('\n');

  if (!observationText) {
    throw new Error('需要至少一条观察记录才能做整体分析。');
  }

  const result = await callChatJson({
    system:
      '你是一个谨慎的 MBTI 整体倾向分析助手。MBTI 不是诊断。只返回 JSON，不要 Markdown。',
    user: `人物：${personName}\n观察记录：\n${observationText}\n\n综合估计此人的 MBTI。返回字段：mbti, confidence, axisEvidence对象(E/I,S/N,T/F,J/P), tags数组, summary, caveat。`,
  });

  return sanitizeAnalysisResult({ ...result, createdAt: new Date().toISOString() });
}

async function createPlan(_event, payload) {
  const trait = String(payload?.trait || '').trim();
  const context = String(payload?.context || '').trim();
  if (!trait) {
    throw new Error('请先选择一个想靠近的特质。');
  }

  const result = await callChatJson({
    system: '你是一个温和的个人成长计划助手。只返回 JSON，不要 Markdown。',
    user: `用户想靠近的特质：${trait}\n上下文：${context}\n\n生成一个温和可执行的小计划。返回字段：title, trait, todayTask, steps数组。`,
  });

  return sanitizePlan({
    title: result.title,
    trait: result.trait || trait,
    todayTask: result.todayTask,
    steps: result.steps,
    createdAt: new Date().toISOString(),
    active: true,
  });
}

function registerIpcHandlers() {
  ipcMain.handle('mbti-data:read', readMbtiData);
  ipcMain.handle('mbti-data:save', (_event, data) => writeMbtiData(data));
  ipcMain.handle('assistant:refresh', pushAssistantData);
  ipcMain.handle('self-window:show', showSelfWindow);
  ipcMain.handle('contacts-window:show', showContactsWindow);
  ipcMain.handle('llm-config:read', readPublicLlmConfig);
  ipcMain.handle('llm-config:test', testLlmConfig);
  ipcMain.handle('llm:self-assess', analyzeSelfDescription);
  ipcMain.handle('llm:observation-analyze', analyzeObservation);
  ipcMain.handle('llm:person-aggregate', aggregatePersonMbti);
  ipcMain.handle('llm:create-plan', createPlan);
}

const singleInstanceLock = app.requestSingleInstanceLock();

if (!singleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', showAssistantWindow);

  app.whenReady().then(() => {
    registerIpcHandlers();
    createAssistantWindow();
    createSelfWindow();
    createContactsWindow();
    createTray();
    showAssistantWindow();
  });

  app.on('activate', showAssistantWindow);
}
