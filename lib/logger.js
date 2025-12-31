/**
 * Dial LinkedIn Outreach - Logger Module
 * Handles local and remote logging with system info collection
 */

const Logger = {
    LOG_LEVELS: {
        DEBUG: 0,
        INFO: 1,
        WARN: 2,
        ERROR: 3
    },

    currentLevel: 1, // INFO by default

    /**
     * Log with level
     * @param {string} level 
     * @param {string} message 
     * @param {Object} data 
     */
    async log(level, message, data = {}) {
        const levelNum = this.LOG_LEVELS[level.toUpperCase()] || 1;

        if (levelNum < this.currentLevel) return;

        const logEntry = {
            timestamp: Date.now(),
            isoTime: new Date().toISOString(),
            level: level.toUpperCase(),
            message,
            data,
            systemInfo: this.getSystemInfo(),
            context: this.getContext()
        };

        // Console log
        const consoleMethod = level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log';
        console[consoleMethod](`[Dial ${level.toUpperCase()}]`, message, data);

        // Send to background for storage
        try {
            await chrome.runtime.sendMessage({
                action: 'LOG',
                level,
                message,
                data,
                logEntry
            });
        } catch (error) {
            // Extension might be reloading
            console.warn('Failed to send log to background:', error);
        }

        return logEntry;
    },

    debug(message, data) {
        return this.log('debug', message, data);
    },

    info(message, data) {
        return this.log('info', message, data);
    },

    warn(message, data) {
        return this.log('warn', message, data);
    },

    error(message, data) {
        // Capture stack trace for errors
        if (data instanceof Error) {
            data = {
                message: data.message,
                stack: data.stack,
                name: data.name
            };
        }
        return this.log('error', message, data);
    },

    /**
     * Get current system information
     */
    getSystemInfo() {
        return {
            url: window.location.href,
            title: document.title,
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            screenWidth: window.screen.width,
            screenHeight: window.screen.height,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            devicePixelRatio: window.devicePixelRatio,
            online: navigator.onLine,
            memory: navigator.deviceMemory || 'unknown',
            cores: navigator.hardwareConcurrency || 'unknown',
            timestamp: new Date().toISOString()
        };
    },

    /**
     * Get current context (page state)
     */
    getContext() {
        try {
            return {
                isLinkedIn: window.location.hostname.includes('linkedin.com'),
                pageType: this.detectLinkedInPageType(),
                hasProfile: !!document.querySelector('.pv-top-card'),
                hasMessaging: !!document.querySelector('.msg-overlay-conversation-bubble'),
                isLoggedIn: !document.querySelector('.join-form, .login-form')
            };
        } catch (error) {
            return { error: error.message };
        }
    },

    /**
     * Detect current LinkedIn page type
     */
    detectLinkedInPageType() {
        const url = window.location.href;

        if (url.includes('/in/')) return 'profile';
        if (url.includes('/messaging/')) return 'messaging';
        if (url.includes('/search/')) return 'search';
        if (url.includes('/mynetwork/')) return 'network';
        if (url.includes('/feed/')) return 'feed';
        if (url.includes('/jobs/')) return 'jobs';
        if (url.includes('/company/')) return 'company';

        return 'unknown';
    },

    /**
     * Log an action with timing
     * @param {string} actionName 
     * @param {Function} action 
     */
    async logAction(actionName, action) {
        const startTime = performance.now();

        this.debug(`Starting action: ${actionName}`);

        try {
            const result = await action();
            const duration = performance.now() - startTime;

            this.info(`Action completed: ${actionName}`, {
                duration: `${duration.toFixed(2)}ms`,
                success: true
            });

            return result;
        } catch (error) {
            const duration = performance.now() - startTime;

            this.error(`Action failed: ${actionName}`, {
                duration: `${duration.toFixed(2)}ms`,
                error: error.message,
                stack: error.stack
            });

            throw error;
        }
    },

    /**
     * Set minimum log level
     * @param {string} level 
     */
    setLevel(level) {
        this.currentLevel = this.LOG_LEVELS[level.toUpperCase()] || 1;
    },

    /**
     * Create a performance marker
     * @param {string} name 
     */
    mark(name) {
        const markerName = `dial_${name}`;
        performance.mark(markerName);
        return markerName;
    },

    /**
     * Measure between two marks
     * @param {string} name 
     * @param {string} startMark 
     * @param {string} endMark 
     */
    measure(name, startMark, endMark) {
        try {
            performance.measure(`dial_${name}`, `dial_${startMark}`, `dial_${endMark}`);
            const entries = performance.getEntriesByName(`dial_${name}`);
            if (entries.length > 0) {
                return entries[entries.length - 1].duration;
            }
        } catch (error) {
            this.warn('Performance measure failed', { error: error.message });
        }
        return null;
    }
};

// Make available globally
window.Logger = Logger;
