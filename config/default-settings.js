/**
 * Dial LinkedIn Outreach - Default Settings
 * Configuration for automation behavior
 */

const DEFAULT_SETTINGS = {
    // Daily limits
    dailyLimit: 15,             // Max messages/connections per day

    // Delays (in milliseconds)
    minDelay: 3000,             // Minimum delay between actions
    maxDelay: 8000,             // Maximum delay between actions

    // Session management
    sessionBreakInterval: 7,    // Take break every N actions
    sessionBreakDuration: [30000, 120000], // Break duration range (30s - 2min)

    // Typing simulation
    typingSpeed: {
        min: 50,                  // Minimum ms per character
        max: 150                  // Maximum ms per character
    },

    // Mouse simulation
    mouseMoveSteps: {
        min: 20,
        max: 40
    },

    // Telemetry
    telemetryEndpoint: '',      // Remote logging URL
    enableTelemetry: true,      // Enable remote logging
    telemetryBatchSize: 10,     // Logs per batch
    telemetryInterval: 300000,  // Batch interval (5 min)

    // Message settings
    defaultTemplate: 'intro',
    personalizeMessages: true,
    addMessageVariation: true,

    // Safety
    maxActionsPerSession: 20,   // Stop after N actions per session
    requireManualStart: true,   // Always require user to click start
    pauseOnError: true          // Pause automation on errors
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DEFAULT_SETTINGS;
}
