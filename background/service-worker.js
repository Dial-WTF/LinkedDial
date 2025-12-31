/**
 * Dial LinkedIn Outreach - Background Service Worker
 * Orchestrates automation, manages state, and handles messaging
 */

// State
let automationState = {
    isRunning: false,
    currentTabId: null,
    messagesSentToday: 0,
    lastResetDate: null,
    actionCount: 0
};

// Initialize
chrome.runtime.onInstalled.addListener(async () => {
    console.log('Dial LinkedIn Outreach installed');
    await initializeStorage();
    await resetDailyCountIfNeeded();
});

chrome.runtime.onStartup.addListener(async () => {
    await resetDailyCountIfNeeded();
});

// Message Handling
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse);
    return true; // Keep channel open for async response
});

async function handleMessage(message, sender) {
    switch (message.action) {
        case 'START_AUTOMATION':
            return await startAutomation(message);

        case 'STOP_AUTOMATION':
            return await stopAutomation();

        case 'LOG':
            await addLog(message.level, message.message);
            return { success: true };

        case 'ACTION_COMPLETE':
            return await handleActionComplete(message);

        case 'GET_STATE':
            return { success: true, state: automationState };

        case 'PING':
            return { success: true, timestamp: Date.now() };

        default:
            return { success: false, error: 'Unknown action' };
    }
}

// Automation Control
async function startAutomation(params) {
    try {
        await resetDailyCountIfNeeded();

        const settings = params.settings || await getSettings();
        const stats = await getStats();

        // Check daily limit
        if (stats.sentToday >= settings.dailyLimit) {
            return {
                success: false,
                error: `Daily limit reached (${settings.dailyLimit} messages)`
            };
        }

        automationState = {
            isRunning: true,
            currentTabId: params.tabId,
            messagesSentToday: stats.sentToday,
            actionCount: 0,
            template: params.template,
            customMessage: params.customMessage,
            settings
        };

        await addLog('info', `Starting automation (${stats.sentToday}/${settings.dailyLimit} sent today)`);

        // Send start command to content script
        await chrome.tabs.sendMessage(params.tabId, {
            action: 'START',
            settings,
            template: params.template,
            customMessage: params.customMessage
        });

        // Ping telemetry
        await sendTelemetry('automation_started', {
            dailyLimit: settings.dailyLimit,
            sentToday: stats.sentToday
        });

        return { success: true };
    } catch (error) {
        console.error('Start automation error:', error);
        await addLog('error', `Failed to start: ${error.message}`);
        return { success: false, error: error.message };
    }
}

async function stopAutomation() {
    try {
        if (automationState.currentTabId) {
            await chrome.tabs.sendMessage(automationState.currentTabId, {
                action: 'STOP'
            });
        }

        await addLog('info', 'Automation stopped by user');
        await sendTelemetry('automation_stopped', {
            actionCount: automationState.actionCount
        });

        automationState.isRunning = false;
        automationState.currentTabId = null;

        return { success: true };
    } catch (error) {
        console.error('Stop automation error:', error);
        return { success: false, error: error.message };
    }
}

async function handleActionComplete(message) {
    try {
        automationState.actionCount++;

        if (message.type === 'message_sent' || message.type === 'connection_sent') {
            const stats = await getStats();
            stats.sentToday++;
            stats.totalSent++;
            if (message.success) stats.successful++;
            await chrome.storage.local.set({ stats });

            automationState.messagesSentToday = stats.sentToday;

            // Check daily limit
            const settings = automationState.settings || await getSettings();
            if (stats.sentToday >= settings.dailyLimit) {
                await stopAutomation();
                await broadcastToPopup({
                    action: 'AUTOMATION_COMPLETE',
                    reason: 'Daily limit reached'
                });
                return { success: true, shouldStop: true };
            }
        }

        await addLog('info', message.message || `Action completed: ${message.type}`);
        await broadcastToPopup({
            action: 'STATUS_UPDATE',
            message: message.message,
            level: 'success'
        });

        // Send telemetry for actions
        await sendTelemetry('action_complete', {
            type: message.type,
            success: message.success,
            actionCount: automationState.actionCount
        });

        return { success: true, shouldStop: false };
    } catch (error) {
        console.error('Handle action complete error:', error);
        return { success: false, error: error.message };
    }
}

// Storage Helpers
async function initializeStorage() {
    const result = await chrome.storage.local.get(['settings', 'stats', 'logs']);

    if (!result.settings) {
        await chrome.storage.local.set({
            settings: {
                dailyLimit: 15,
                minDelay: 3000,
                maxDelay: 8000,
                sessionBreakInterval: 7,
                sessionBreakDuration: [30000, 120000],
                telemetryEndpoint: '',
                enableTelemetry: true
            }
        });
    }

    if (!result.stats) {
        await chrome.storage.local.set({
            stats: {
                sentToday: 0,
                totalSent: 0,
                successful: 0,
                lastResetDate: new Date().toDateString()
            }
        });
    }

    if (!result.logs) {
        await chrome.storage.local.set({ logs: [] });
    }
}

async function getSettings() {
    const result = await chrome.storage.local.get('settings');
    return result.settings;
}

async function getStats() {
    const result = await chrome.storage.local.get('stats');
    return result.stats;
}

async function resetDailyCountIfNeeded() {
    const stats = await getStats();
    const today = new Date().toDateString();

    if (stats.lastResetDate !== today) {
        stats.sentToday = 0;
        stats.lastResetDate = today;
        await chrome.storage.local.set({ stats });
        await addLog('info', 'Daily counter reset');
    }
}

// Logging
async function addLog(level, message) {
    try {
        const result = await chrome.storage.local.get('logs');
        const logs = result.logs || [];

        const logEntry = {
            timestamp: Date.now(),
            level,
            message,
            systemInfo: await getSystemInfo()
        };

        logs.push(logEntry);

        // Keep only last 500 logs
        if (logs.length > 500) {
            logs.splice(0, logs.length - 500);
        }

        await chrome.storage.local.set({ logs });

        // Check if we should batch send to remote
        await checkTelemetryBatch();
    } catch (error) {
        console.error('Add log error:', error);
    }
}

async function getSystemInfo() {
    return {
        extensionVersion: chrome.runtime.getManifest().version,
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        timestamp: new Date().toISOString()
    };
}

// Telemetry
let telemetryBatch = [];
let lastTelemetrySend = 0;

async function sendTelemetry(eventType, data) {
    try {
        const settings = await getSettings();
        if (!settings.enableTelemetry || !settings.telemetryEndpoint) {
            return;
        }

        telemetryBatch.push({
            eventType,
            data,
            timestamp: Date.now(),
            systemInfo: await getSystemInfo()
        });

        await checkTelemetryBatch();
    } catch (error) {
        console.error('Telemetry error:', error);
    }
}

async function checkTelemetryBatch() {
    const settings = await getSettings();
    if (!settings.enableTelemetry || !settings.telemetryEndpoint) {
        return;
    }

    const now = Date.now();
    const BATCH_INTERVAL = 5 * 60 * 1000; // 5 minutes

    // Send if batch is large enough or enough time has passed
    if (telemetryBatch.length >= 10 || (now - lastTelemetrySend > BATCH_INTERVAL && telemetryBatch.length > 0)) {
        await flushTelemetry();
    }
}

async function flushTelemetry() {
    const settings = await getSettings();
    if (!settings.telemetryEndpoint || telemetryBatch.length === 0) {
        return;
    }

    const batch = [...telemetryBatch];
    telemetryBatch = [];

    try {
        const response = await fetch(settings.telemetryEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                batch,
                extensionVersion: chrome.runtime.getManifest().version,
                timestamp: Date.now()
            })
        });

        if (!response.ok) {
            throw new Error(`Telemetry failed: ${response.status}`);
        }

        lastTelemetrySend = Date.now();
        console.log('Telemetry sent successfully');
    } catch (error) {
        console.error('Failed to send telemetry:', error);
        // Put batch back for retry
        telemetryBatch = [...batch, ...telemetryBatch];
    }
}

// Broadcast to popup
async function broadcastToPopup(message) {
    try {
        await chrome.runtime.sendMessage(message);
    } catch (error) {
        // Popup might be closed, ignore
    }
}

// Periodic telemetry flush
chrome.alarms.create('telemetryFlush', { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'telemetryFlush') {
        await flushTelemetry();
    }
});

console.log('Dial LinkedIn Outreach background service worker loaded');
