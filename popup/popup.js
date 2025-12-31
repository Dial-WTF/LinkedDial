/**
 * Dial LinkedIn Outreach - Popup Controller
 * Handles UI interactions and communicates with background service worker
 */

// DOM Elements
const elements = {
  statusIndicator: document.getElementById('statusIndicator'),
  linkedinBadge: document.getElementById('linkedinBadge'),
  linkedinHelper: document.getElementById('linkedinHelper'),
  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),
  sentToday: document.getElementById('sentToday'),
  dailyLimit: document.getElementById('dailyLimit'),
  successRate: document.getElementById('successRate'),
  settingsToggle: document.getElementById('settingsToggle'),
  settingsContent: document.getElementById('settingsContent'),
  templatesToggle: document.getElementById('templatesToggle'),
  templatesContent: document.getElementById('templatesContent'),
  dailyLimitInput: document.getElementById('dailyLimitInput'),
  minDelay: document.getElementById('minDelay'),
  maxDelay: document.getElementById('maxDelay'),
  telemetryEndpoint: document.getElementById('telemetryEndpoint'),
  enableTelemetry: document.getElementById('enableTelemetry'),
  saveSettings: document.getElementById('saveSettings'),
  templateSelect: document.getElementById('templateSelect'),
  customTemplate: document.getElementById('customTemplate'),
  logContainer: document.getElementById('logContainer'),
  clearLogs: document.getElementById('clearLogs'),
  exportLogs: document.getElementById('exportLogs')
};

// State
let isRunning = false;
let currentTabId = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await checkLinkedInStatus();
  await loadStats();
  await loadLogs();
  setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
  // Collapsible sections
  elements.settingsToggle.addEventListener('click', () => {
    toggleSection(elements.settingsToggle, elements.settingsContent);
  });

  elements.templatesToggle.addEventListener('click', () => {
    toggleSection(elements.templatesToggle, elements.templatesContent);
  });

  // Automation controls
  elements.startBtn.addEventListener('click', startAutomation);
  elements.stopBtn.addEventListener('click', stopAutomation);

  // Settings
  elements.saveSettings.addEventListener('click', saveSettings);

  // Logs
  elements.clearLogs.addEventListener('click', clearLogs);
  elements.exportLogs.addEventListener('click', exportLogs);

  // Listen for messages from background
  chrome.runtime.onMessage.addListener(handleMessage);
}

function toggleSection(toggle, content) {
  const isHidden = content.classList.contains('hidden');
  content.classList.toggle('hidden');
  toggle.classList.toggle('active', isHidden);
}

// LinkedIn Status Check
async function checkLinkedInStatus() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tab && tab.url && tab.url.includes('linkedin.com')) {
      currentTabId = tab.id;
      elements.linkedinBadge.textContent = 'Connected';
      elements.linkedinBadge.classList.add('connected');
      elements.linkedinHelper.textContent = 'Ready for outreach';
      elements.startBtn.disabled = false;
      elements.statusIndicator.classList.add('active');
      elements.statusIndicator.querySelector('.status-text').textContent = 'Ready';
    } else {
      elements.linkedinBadge.textContent = 'Not Connected';
      elements.linkedinBadge.classList.remove('connected');
      elements.linkedinHelper.textContent = 'Navigate to LinkedIn to activate';
      elements.startBtn.disabled = true;
      elements.statusIndicator.classList.remove('active');
      elements.statusIndicator.querySelector('.status-text').textContent = 'Idle';
    }
  } catch (error) {
    console.error('Error checking LinkedIn status:', error);
  }
}

// Automation Controls
async function startAutomation() {
  try {
    const settings = await chrome.storage.local.get('settings');
    const template = elements.templateSelect.value;
    const customMessage = elements.customTemplate.value;

    const response = await chrome.runtime.sendMessage({
      action: 'START_AUTOMATION',
      tabId: currentTabId,
      template,
      customMessage,
      settings: settings.settings
    });

    if (response.success) {
      isRunning = true;
      updateRunningState(true);
      addLogEntry('Automation started', 'success');
    } else {
      addLogEntry(`Failed to start: ${response.error}`, 'error');
    }
  } catch (error) {
    console.error('Error starting automation:', error);
    addLogEntry(`Error: ${error.message}`, 'error');
  }
}

async function stopAutomation() {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'STOP_AUTOMATION'
    });

    if (response.success) {
      isRunning = false;
      updateRunningState(false);
      addLogEntry('Automation stopped', 'warning');
    }
  } catch (error) {
    console.error('Error stopping automation:', error);
  }
}

function updateRunningState(running) {
  elements.startBtn.classList.toggle('hidden', running);
  elements.stopBtn.classList.toggle('hidden', !running);
  elements.statusIndicator.classList.toggle('running', running);
  elements.statusIndicator.querySelector('.status-text').textContent = running ? 'Running' : 'Ready';
}

// Settings
async function loadSettings() {
  try {
    const result = await chrome.storage.local.get('settings');
    const settings = result.settings || getDefaultSettings();

    elements.dailyLimitInput.value = settings.dailyLimit;
    elements.minDelay.value = settings.minDelay / 1000;
    elements.maxDelay.value = settings.maxDelay / 1000;
    elements.telemetryEndpoint.value = settings.telemetryEndpoint || '';
    elements.enableTelemetry.checked = settings.enableTelemetry;
    elements.dailyLimit.textContent = settings.dailyLimit;
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

async function saveSettings() {
  try {
    const settings = {
      dailyLimit: parseInt(elements.dailyLimitInput.value) || 15,
      minDelay: (parseInt(elements.minDelay.value) || 3) * 1000,
      maxDelay: (parseInt(elements.maxDelay.value) || 8) * 1000,
      telemetryEndpoint: elements.telemetryEndpoint.value,
      enableTelemetry: elements.enableTelemetry.checked,
      sessionBreakInterval: 7,
      sessionBreakDuration: [30000, 120000]
    };

    await chrome.storage.local.set({ settings });
    elements.dailyLimit.textContent = settings.dailyLimit;
    addLogEntry('Settings saved', 'success');
  } catch (error) {
    console.error('Error saving settings:', error);
    addLogEntry('Failed to save settings', 'error');
  }
}

function getDefaultSettings() {
  return {
    dailyLimit: 15,
    minDelay: 3000,
    maxDelay: 8000,
    sessionBreakInterval: 7,
    sessionBreakDuration: [30000, 120000],
    telemetryEndpoint: '',
    enableTelemetry: true
  };
}

// Stats
async function loadStats() {
  try {
    const result = await chrome.storage.local.get(['stats', 'settings']);
    const stats = result.stats || { sentToday: 0, totalSent: 0, successful: 0 };
    const settings = result.settings || getDefaultSettings();

    elements.sentToday.textContent = stats.sentToday;
    elements.dailyLimit.textContent = settings.dailyLimit;
    
    if (stats.totalSent > 0) {
      const rate = Math.round((stats.successful / stats.totalSent) * 100);
      elements.successRate.textContent = `${rate}%`;
    }
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Logs
async function loadLogs() {
  try {
    const result = await chrome.storage.local.get('logs');
    const logs = result.logs || [];
    
    if (logs.length === 0) {
      elements.logContainer.innerHTML = '<div class="log-empty">No activity yet</div>';
      return;
    }

    elements.logContainer.innerHTML = logs.slice(-20).reverse().map(log => `
      <div class="log-entry ${log.level}">
        <span class="log-time">${formatTime(log.timestamp)}</span>
        <span class="log-message">${log.message}</span>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading logs:', error);
  }
}

function addLogEntry(message, level = 'info') {
  const logEntry = document.createElement('div');
  logEntry.className = `log-entry ${level}`;
  logEntry.innerHTML = `
    <span class="log-time">${formatTime(Date.now())}</span>
    <span class="log-message">${message}</span>
  `;

  const emptyMsg = elements.logContainer.querySelector('.log-empty');
  if (emptyMsg) emptyMsg.remove();

  elements.logContainer.insertBefore(logEntry, elements.logContainer.firstChild);

  // Also save to storage
  chrome.runtime.sendMessage({
    action: 'LOG',
    level,
    message
  });
}

async function clearLogs() {
  await chrome.storage.local.set({ logs: [] });
  elements.logContainer.innerHTML = '<div class="log-empty">No activity yet</div>';
}

async function exportLogs() {
  try {
    const result = await chrome.storage.local.get('logs');
    const logs = result.logs || [];
    
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `dial-outreach-logs-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    addLogEntry('Logs exported', 'success');
  } catch (error) {
    console.error('Error exporting logs:', error);
    addLogEntry('Failed to export logs', 'error');
  }
}

// Message Handler
function handleMessage(message, sender, sendResponse) {
  switch (message.action) {
    case 'STATUS_UPDATE':
      loadStats();
      addLogEntry(message.message, message.level);
      break;
    case 'AUTOMATION_COMPLETE':
      isRunning = false;
      updateRunningState(false);
      addLogEntry('Automation complete', 'success');
      break;
    case 'AUTOMATION_ERROR':
      isRunning = false;
      updateRunningState(false);
      addLogEntry(`Error: ${message.error}`, 'error');
      break;
  }
}

// Utilities
function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false 
  });
}
