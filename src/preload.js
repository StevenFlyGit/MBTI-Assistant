const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mbtiAssistant', {
  openSelf: () => ipcRenderer.invoke('self-window:show'),
  openContacts: () => ipcRenderer.invoke('contacts-window:show'),
  readData: () => ipcRenderer.invoke('mbti-data:read'),
  saveData: (data) => ipcRenderer.invoke('mbti-data:save', data),
  refreshAssistant: () => ipcRenderer.invoke('assistant:refresh'),
  onDataUpdated: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('mbti-data:updated', listener);
    return () => ipcRenderer.removeListener('mbti-data:updated', listener);
  },
  readLlmConfig: () => ipcRenderer.invoke('llm-config:read'),
  testLlmConfig: () => ipcRenderer.invoke('llm-config:test'),
  assessSelf: (text) => ipcRenderer.invoke('llm:self-assess', text),
  analyzeObservation: (payload) => ipcRenderer.invoke('llm:observation-analyze', payload),
  aggregatePerson: (payload) => ipcRenderer.invoke('llm:person-aggregate', payload),
  createPlan: (payload) => ipcRenderer.invoke('llm:create-plan', payload),
});
