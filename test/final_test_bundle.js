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
/**
 * Dial LinkedIn Outreach - Human Behavior Simulation
 * Implements natural, human-like interactions to avoid detection
 */

const HumanBehavior = {
    // Configuration (will be updated from settings)
    config: {
        minDelay: 3000,
        maxDelay: 8000,
        typingSpeed: { min: 50, max: 150 }, // ms per character
        mouseMoveSteps: { min: 20, max: 40 },
        scrollVariance: 0.3,
        sessionBreakInterval: 7,
        sessionBreakDuration: [30000, 120000]
    },

    actionCount: 0,

    /**
     * Random delay between actions
     * @param {number} min - Minimum delay in ms
     * @param {number} max - Maximum delay in ms
     * @returns {Promise}
     */
    async randomDelay(min = null, max = null) {
        min = min || this.config.minDelay;
        max = max || this.config.maxDelay;

        // Add some gaussian-like distribution for more natural delays
        const delay = this.gaussianRandom(min, max);
        console.log(`[HumanBehavior] Waiting ${Math.round(delay)}ms`);

        return new Promise(resolve => setTimeout(resolve, delay));
    },

    /**
     * Gaussian-like random number for more natural distribution
     */
    gaussianRandom(min, max) {
        let u = 0, v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();

        let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
        num = num / 10.0 + 0.5; // Translate to 0 -> 1

        if (num > 1 || num < 0) {
            return this.gaussianRandom(min, max);
        }

        return min + (max - min) * num;
    },

    /**
     * Type text with human-like speed and occasional pauses
     * @param {HTMLElement} element - Input/textarea element
     * @param {string} text - Text to type
     */
    async humanType(element, text) {
        if (!element || !text) return;

        element.focus();
        await this.randomDelay(200, 500);

        for (let i = 0; i < text.length; i++) {
            const char = text[i];

            // Simulate key events
            const keydownEvent = new KeyboardEvent('keydown', {
                key: char,
                code: `Key${char.toUpperCase()}`,
                bubbles: true
            });
            const inputEvent = new InputEvent('input', {
                inputType: 'insertText',
                data: char,
                bubbles: true
            });
            const keyupEvent = new KeyboardEvent('keyup', {
                key: char,
                code: `Key${char.toUpperCase()}`,
                bubbles: true
            });

            element.dispatchEvent(keydownEvent);

            // Actually insert the character
            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                element.value += char;
            } else if (element.isContentEditable) {
                document.execCommand('insertText', false, char);
            }

            element.dispatchEvent(inputEvent);
            element.dispatchEvent(keyupEvent);

            // Variable typing speed
            let delay = this.gaussianRandom(
                this.config.typingSpeed.min,
                this.config.typingSpeed.max
            );

            // Occasional longer pauses (thinking)
            if (Math.random() < 0.05) {
                delay += this.gaussianRandom(200, 600);
            }

            // Slight pause after punctuation
            if (['.', ',', '!', '?', ':'].includes(char)) {
                delay += this.gaussianRandom(100, 300);
            }

            // Slight pause after spaces (word boundaries)
            if (char === ' ') {
                delay += this.gaussianRandom(50, 150);
            }

            await new Promise(resolve => setTimeout(resolve, delay));
        }

        // Final input event to ensure any listeners are triggered
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
    },

    /**
     * Smooth mouse movement using Bezier curves
     * @param {HTMLElement} target - Target element
     */
    async naturalMouseMove(target) {
        if (!target) return;

        const rect = target.getBoundingClientRect();
        const targetX = rect.left + rect.width / 2 + (Math.random() - 0.5) * (rect.width * 0.3);
        const targetY = rect.top + rect.height / 2 + (Math.random() - 0.5) * (rect.height * 0.3);

        // Get current mouse position (or use random starting point)
        const startX = this.lastMouseX || window.innerWidth * Math.random();
        const startY = this.lastMouseY || window.innerHeight * Math.random();

        const steps = Math.floor(this.gaussianRandom(
            this.config.mouseMoveSteps.min,
            this.config.mouseMoveSteps.max
        ));

        // Generate control points for Bezier curve
        const controlX1 = startX + (targetX - startX) * 0.3 + (Math.random() - 0.5) * 100;
        const controlY1 = startY + (targetY - startY) * 0.3 + (Math.random() - 0.5) * 100;
        const controlX2 = startX + (targetX - startX) * 0.7 + (Math.random() - 0.5) * 100;
        const controlY2 = startY + (targetY - startY) * 0.7 + (Math.random() - 0.5) * 100;

        for (let i = 0; i <= steps; i++) {
            const t = i / steps;

            // Cubic Bezier calculation
            const x = Math.pow(1 - t, 3) * startX +
                3 * Math.pow(1 - t, 2) * t * controlX1 +
                3 * (1 - t) * Math.pow(t, 2) * controlX2 +
                Math.pow(t, 3) * targetX;

            const y = Math.pow(1 - t, 3) * startY +
                3 * Math.pow(1 - t, 2) * t * controlY1 +
                3 * (1 - t) * Math.pow(t, 2) * controlY2 +
                Math.pow(t, 3) * targetY;

            const moveEvent = new MouseEvent('mousemove', {
                clientX: x,
                clientY: y,
                bubbles: true
            });

            document.dispatchEvent(moveEvent);

            this.lastMouseX = x;
            this.lastMouseY = y;

            // Variable speed through the curve (slower at start/end)
            const speedFactor = 4 * t * (1 - t); // Parabolic speed curve
            const delay = 5 + (15 * (1 - speedFactor));
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    },

    /**
     * Human-like click with pre-movement and hover
     * @param {HTMLElement} target - Element to click
     */
    async humanClick(target) {
        if (!target) return false;

        try {
            // Move mouse to target
            await this.naturalMouseMove(target);

            // Brief hover before click
            await this.randomDelay(100, 300);

            // Mousedown
            const mousedownEvent = new MouseEvent('mousedown', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: this.lastMouseX,
                clientY: this.lastMouseY
            });
            target.dispatchEvent(mousedownEvent);

            // Brief press duration
            await this.randomDelay(50, 150);

            // Mouseup
            const mouseupEvent = new MouseEvent('mouseup', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: this.lastMouseX,
                clientY: this.lastMouseY
            });
            target.dispatchEvent(mouseupEvent);

            // Click
            const clickEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: this.lastMouseX,
                clientY: this.lastMouseY
            });
            target.dispatchEvent(clickEvent);

            // Also try native click as fallback
            target.click();

            console.log('[HumanBehavior] Clicked element:', target);
            return true;
        } catch (error) {
            console.error('[HumanBehavior] Click error:', error);
            return false;
        }
    },

    /**
     * Random scroll to simulate reading
     */
    async randomScroll() {
        const variance = this.config.scrollVariance;
        const scrollAmount = window.innerHeight * (0.2 + Math.random() * variance);
        const direction = Math.random() > 0.3 ? 1 : -1; // 70% chance to scroll down

        const steps = Math.floor(10 + Math.random() * 20);
        const stepAmount = scrollAmount / steps;

        for (let i = 0; i < steps; i++) {
            window.scrollBy({
                top: stepAmount * direction,
                behavior: 'auto'
            });
            await new Promise(resolve => setTimeout(resolve, 10 + Math.random() * 20));
        }

        await this.randomDelay(500, 1500);
    },

    /**
     * Scroll element into view naturally
     * @param {HTMLElement} element 
     */
    async scrollToElement(element) {
        if (!element) return;

        const rect = element.getBoundingClientRect();
        const isInView = rect.top >= 0 && rect.bottom <= window.innerHeight;

        if (!isInView) {
            // Scroll with some randomness
            const targetY = window.scrollY + rect.top - window.innerHeight / 3 + (Math.random() - 0.5) * 100;

            window.scrollTo({
                top: targetY,
                behavior: 'smooth'
            });

            await this.randomDelay(500, 1000);
        }
    },

    /**
     * Check if session break is needed
     * @returns {boolean}
     */
    async checkSessionBreak() {
        this.actionCount++;

        if (this.actionCount >= this.config.sessionBreakInterval) {
            this.actionCount = 0;

            const breakDuration = this.gaussianRandom(
                this.config.sessionBreakDuration[0],
                this.config.sessionBreakDuration[1]
            );

            console.log(`[HumanBehavior] Taking session break: ${Math.round(breakDuration / 1000)}s`);
            await new Promise(resolve => setTimeout(resolve, breakDuration));

            return true;
        }

        return false;
    },

    /**
     * Update configuration from settings
     * @param {Object} settings 
     */
    updateConfig(settings) {
        if (settings.minDelay) this.config.minDelay = settings.minDelay;
        if (settings.maxDelay) this.config.maxDelay = settings.maxDelay;
        if (settings.sessionBreakInterval) this.config.sessionBreakInterval = settings.sessionBreakInterval;
        if (settings.sessionBreakDuration) this.config.sessionBreakDuration = settings.sessionBreakDuration;
    },

    /**
     * Random small mouse jitter (idle behavior)
     */
    async idleJitter() {
        if (Math.random() < 0.3) {
            const jitterX = (Math.random() - 0.5) * 10;
            const jitterY = (Math.random() - 0.5) * 10;

            const moveEvent = new MouseEvent('mousemove', {
                clientX: (this.lastMouseX || 0) + jitterX,
                clientY: (this.lastMouseY || 0) + jitterY,
                bubbles: true
            });

            document.dispatchEvent(moveEvent);
        }
    }
};

// Make available globally
window.HumanBehavior = HumanBehavior;
/**
 * Dial LinkedIn Outreach - Message Templates
 * Personalized outreach messages for the Dial crypto platform
 */

const MessageTemplates = {
    /**
     * Available tokens for personalization:
     * {firstName} - Recipient's first name
     * {lastName} - Recipient's last name
     * {fullName} - Full name
     * {company} - Current company
     * {role} - Current role/title
     * {headline} - LinkedIn headline
     */

    templates: {
        // Introduction template (general outreach)
        intro: {
            connectionNote: `Hi {firstName}, I'm working on Dial - a new crypto platform reimagining how people interact with digital assets. Would love to connect and share insights on the space!`,

            followUp: `Thanks for connecting, {firstName}! 

I wanted to share what we're building at Dial - it's a crypto platform focused on making digital asset interaction seamless and intuitive.

Would love to hear your thoughts or explore potential synergies. Open to a quick chat?`
        },

        // Investor pitch
        investor: {
            connectionNote: `Hi {firstName}, I'm building Dial - an innovative crypto platform. Given your experience at {company}, I'd value your perspective on the space.`,

            followUp: `{firstName}, thanks for connecting!

At Dial, we're solving key friction points in the crypto experience - from onboarding to daily transactions.

I'd love to share our vision and traction. Would you have 15 minutes for a brief call?

Best,`
        },

        // Partnership outreach
        partner: {
            connectionNote: `Hi {firstName}, love what {company} is doing in the space. Working on Dial - a crypto platform that could complement your work. Would enjoy connecting!`,

            followUp: `Thanks for connecting, {firstName}!

I've been following {company}'s work and think there could be interesting synergies with what we're building at Dial.

Our platform focuses on [key feature] and I believe our users would benefit from collaboration.

Would you be open to exploring this?`
        },

        // Developer outreach
        developer: {
            connectionNote: `Hey {firstName}! Building Dial in the crypto space and always looking to connect with talented devs. Would be great to exchange ideas!`,

            followUp: `{firstName}, thanks for connecting!

We're building some exciting tech at Dial - [brief tech description]. Always looking for sharp engineers who are passionate about crypto.

If you're curious about what we're working on or exploring new opportunities, let's chat!`
        },

        // Custom template (user-defined)
        custom: {
            connectionNote: '',
            followUp: ''
        }
    },

    /**
     * Get a connection note (max 300 chars for LinkedIn)
     * @param {string} templateName 
     * @param {Object} profileData 
     * @returns {string}
     */
    getConnectionNote(templateName, profileData) {
        const template = this.templates[templateName]?.connectionNote || this.templates.intro.connectionNote;
        const personalized = this.personalize(template, profileData);

        // LinkedIn connection notes are limited to 300 characters
        if (personalized.length > 300) {
            return personalized.substring(0, 297) + '...';
        }

        return personalized;
    },

    /**
     * Get a follow-up message
     * @param {string} templateName 
     * @param {Object} profileData 
     * @returns {string}
     */
    getFollowUpMessage(templateName, profileData) {
        const template = this.templates[templateName]?.followUp || this.templates.intro.followUp;
        return this.personalize(template, profileData);
    },

    /**
     * Replace tokens with actual profile data
     * @param {string} template 
     * @param {Object} profileData 
     * @returns {string}
     */
    personalize(template, profileData) {
        if (!template) return '';

        const data = {
            firstName: profileData.firstName || 'there',
            lastName: profileData.lastName || '',
            fullName: profileData.fullName || profileData.firstName || 'there',
            company: profileData.company || 'your company',
            role: profileData.role || 'your role',
            headline: profileData.headline || ''
        };

        let result = template;

        for (const [key, value] of Object.entries(data)) {
            result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
        }

        return result;
    },

    /**
     * Set custom template
     * @param {string} connectionNote 
     * @param {string} followUp 
     */
    setCustomTemplate(connectionNote, followUp) {
        this.templates.custom.connectionNote = connectionNote;
        this.templates.custom.followUp = followUp;
    },

    /**
     * Get all available template names
     * @returns {string[]}
     */
    getTemplateNames() {
        return Object.keys(this.templates);
    },

    /**
     * Add variation to messages to avoid detection
     * @param {string} message 
     * @returns {string}
     */
    addVariation(message) {
        // Add slight variations to make messages less robotic
        const variations = {
            greetings: ['Hi', 'Hey', 'Hello'],
            thanks: ['Thanks', 'Thank you', 'Appreciate it'],
            closing: ['Best,', 'Cheers,', 'Thanks!', 'Looking forward,']
        };

        // Randomly vary greetings
        if (message.startsWith('Hi ')) {
            const greeting = variations.greetings[Math.floor(Math.random() * variations.greetings.length)];
            message = message.replace(/^Hi /, `${greeting} `);
        }

        // Randomly vary thanks
        if (message.includes('Thanks for connecting')) {
            const thanks = variations.thanks[Math.floor(Math.random() * variations.thanks.length)];
            message = message.replace('Thanks for connecting', `${thanks} for connecting`);
        }

        return message;
    }
};

// Make available globally
window.MessageTemplates = MessageTemplates;
/**
 * Dial LinkedIn Outreach - Main Automation Controller
 * Handles LinkedIn DOM interaction and automation flow
 */

const LinkedInAutomation = {
    isRunning: false,
    settings: null,
    template: 'intro',
    customMessage: '',

    // LinkedIn DOM Selectors (may need updates as LinkedIn changes)
    selectors: {
        // Profile page
        profileName: '.text-heading-xlarge, .pv-top-card--list li:first-child, h1.inline',
        profileHeadline: '.text-body-medium, .pv-top-card--list-bullet li',
        profileCompany: '.pv-top-card--experience-list-item, .experience-item .pv-entity__secondary-title',

        // Connect button variations
        connectButton: [
            'button[aria-label*="Invite"][aria-label*="connect"]',
            'button[aria-label*="Connect with"]',
            '.pv-top-card-v2-ctas button.artdeco-button--secondary',
            'button.pvs-profile-actions__action[aria-label*="connect" i]',
            '.artdeco-button--secondary:has-text("Connect")',
            'button:contains("Connect")'
        ].join(', '),

        // Message button
        messageButton: [
            'button[aria-label*="Message"]',
            '.message-anywhere-button',
            'button.artdeco-button--primary:has-text("Message")'
        ].join(', '),

        // Connection modal
        connectModal: '.artdeco-modal, .send-invite, [role="dialog"]',
        addNoteButton: 'button[aria-label*="Add a note"], button:contains("Add a note")',
        noteTextarea: 'textarea[name="message"], textarea#custom-message, .artdeco-modal textarea',
        sendButton: 'button[aria-label*="Send"], button.artdeco-button--primary:contains("Send")',
        closeModalButton: 'button[aria-label="Dismiss"], button.artdeco-modal__dismiss',

        // Messaging
        messageOverlay: '.msg-overlay-conversation-bubble',
        messageInput: '.msg-form__contenteditable, [contenteditable="true"]',
        sendMessageButton: '.msg-form__send-button, button[type="submit"]',

        // Search results
        searchResultCard: '.entity-result__item, .search-result__wrapper',
        searchResultName: '.entity-result__title-text a, .search-result__title a',
        searchResultConnect: '.entity-result__actions button:contains("Connect")'
    },

    /**
     * Initialize and start automation
     */
    async start(settings, template, customMessage) {
        if (this.isRunning) {
            Logger.warn('Automation already running');
            return;
        }

        this.isRunning = true;
        this.settings = settings;
        this.template = template || 'intro';
        this.customMessage = customMessage;

        HumanBehavior.updateConfig(settings);

        if (customMessage) {
            MessageTemplates.setCustomTemplate(customMessage, customMessage);
        }

        Logger.info('LinkedIn automation started', { template, settings });

        try {
            // Detect page type and run appropriate automation
            const pageType = this.detectPageType();

            switch (pageType) {
                case 'profile':
                    await this.handleProfilePage();
                    break;
                case 'search':
                    await this.handleSearchPage();
                    break;
                case 'mynetwork':
                    await this.handleNetworkPage();
                    break;
                default:
                    Logger.warn('Unsupported page type', { pageType });
                    this.notifyError('Please navigate to a LinkedIn profile or search results page');
            }
        } catch (error) {
            Logger.error('Automation error', error);
            this.notifyError(error.message);
        }

        this.isRunning = false;
    },

    /**
     * Stop automation
     */
    stop() {
        this.isRunning = false;
        Logger.info('Automation stopped');
    },

    /**
     * Detect current LinkedIn page type
     */
    detectPageType() {
        const url = window.location.href;

        if (url.includes('/in/')) return 'profile';
        if (url.includes('/search/')) return 'search';
        if (url.includes('/mynetwork/')) return 'mynetwork';
        if (url.includes('/messaging/')) return 'messaging';

        return 'unknown';
    },

    /**
     * Handle automation on a profile page
     */
    async handleProfilePage() {
        Logger.info('Processing profile page');

        // Extract profile data
        const profileData = await this.extractProfileData();
        Logger.info('Extracted profile data', profileData);

        if (!profileData.firstName) {
            Logger.warn('Could not extract profile name');
            return;
        }

        // Check session break
        await HumanBehavior.checkSessionBreak();

        // Random initial delay to seem more natural
        await HumanBehavior.randomDelay();

        // Scroll profile a bit to simulate reading
        await HumanBehavior.randomScroll();
        await HumanBehavior.randomDelay(1000, 2000);

        // Try to connect
        const connected = await this.sendConnectionRequest(profileData);

        if (connected) {
            await this.notifyActionComplete('connection_sent', true,
                `Connection request sent to ${profileData.firstName}`);
        } else {
            // Maybe already connected, try messaging
            const messaged = await this.sendMessage(profileData);

            if (messaged) {
                await this.notifyActionComplete('message_sent', true,
                    `Message sent to ${profileData.firstName}`);
            } else {
                Logger.warn('Could not connect or message this profile');
            }
        }
    },

    /**
     * Extract profile data from the page
     */
    async extractProfileData() {
        const data = {
            firstName: '',
            lastName: '',
            fullName: '',
            headline: '',
            company: '',
            role: ''
        };

        try {
            // Get name
            const nameEl = document.querySelector(this.selectors.profileName);
            if (nameEl) {
                data.fullName = nameEl.textContent.trim();
                const nameParts = data.fullName.split(' ');
                data.firstName = nameParts[0];
                data.lastName = nameParts.slice(1).join(' ');
            }

            // Get headline
            const headlineEl = document.querySelector(this.selectors.profileHeadline);
            if (headlineEl) {
                data.headline = headlineEl.textContent.trim();

                // Try to extract company and role from headline
                if (data.headline.includes(' at ')) {
                    const parts = data.headline.split(' at ');
                    data.role = parts[0].trim();
                    data.company = parts[1].trim();
                } else if (data.headline.includes(' @ ')) {
                    const parts = data.headline.split(' @ ');
                    data.role = parts[0].trim();
                    data.company = parts[1].trim();
                }
            }

            // Try to get company from experience section
            if (!data.company) {
                const companyEl = document.querySelector(this.selectors.profileCompany);
                if (companyEl) {
                    data.company = companyEl.textContent.trim();
                }
            }
        } catch (error) {
            Logger.error('Error extracting profile data', error);
        }

        return data;
    },

    /**
     * Send a connection request with personalized note
     */
    async sendConnectionRequest(profileData) {
        try {
            // Find connect button
            const connectButton = this.findElement(this.selectors.connectButton);

            if (!connectButton) {
                Logger.info('Connect button not found - may be already connected');
                return false;
            }

            // Click connect
            await HumanBehavior.scrollToElement(connectButton);
            await HumanBehavior.randomDelay(500, 1000);
            await HumanBehavior.humanClick(connectButton);

            // Wait for modal
            await HumanBehavior.randomDelay(1000, 2000);

            // Look for "Add a note" button
            const addNoteBtn = await this.waitForElement('button[aria-label*="Add a note"], button.artdeco-button--secondary');

            if (addNoteBtn && addNoteBtn.textContent.toLowerCase().includes('add a note')) {
                await HumanBehavior.humanClick(addNoteBtn);
                await HumanBehavior.randomDelay(500, 1000);

                // Find textarea and type message
                const textarea = await this.waitForElement('textarea');

                if (textarea) {
                    // Get personalized message
                    const message = MessageTemplates.getConnectionNote(this.template, profileData);
                    const variedMessage = MessageTemplates.addVariation(message);

                    await HumanBehavior.humanType(textarea, variedMessage);
                    await HumanBehavior.randomDelay(500, 1000);
                }
            }

            // Click send
            await HumanBehavior.randomDelay(500, 1000);
            const sendBtn = this.findElement('button[aria-label*="Send"], button.artdeco-button--primary');

            if (sendBtn) {
                await HumanBehavior.humanClick(sendBtn);
                Logger.info('Connection request sent', { to: profileData.fullName });
                return true;
            }

            // Close modal if send failed
            const closeBtn = this.findElement(this.selectors.closeModalButton);
            if (closeBtn) {
                await HumanBehavior.humanClick(closeBtn);
            }

            return false;
        } catch (error) {
            Logger.error('Error sending connection request', error);
            return false;
        }
    },

    /**
     * Send a direct message
     */
    async sendMessage(profileData) {
        try {
            const messageButton = this.findElement(this.selectors.messageButton);

            if (!messageButton) {
                Logger.info('Message button not found');
                return false;
            }

            await HumanBehavior.scrollToElement(messageButton);
            await HumanBehavior.randomDelay(500, 1000);
            await HumanBehavior.humanClick(messageButton);

            // Wait for message overlay
            await HumanBehavior.randomDelay(1500, 2500);

            // Find message input
            const messageInput = await this.waitForElement('.msg-form__contenteditable, [contenteditable="true"]');

            if (!messageInput) {
                Logger.warn('Message input not found');
                return false;
            }

            // Get personalized message
            const message = MessageTemplates.getFollowUpMessage(this.template, profileData);
            const variedMessage = MessageTemplates.addVariation(message);

            await HumanBehavior.humanType(messageInput, variedMessage);
            await HumanBehavior.randomDelay(500, 1000);

            // Click send
            const sendBtn = this.findElement(this.selectors.sendMessageButton);

            if (sendBtn) {
                await HumanBehavior.humanClick(sendBtn);
                Logger.info('Message sent', { to: profileData.fullName });
                return true;
            }

            return false;
        } catch (error) {
            Logger.error('Error sending message', error);
            return false;
        }
    },

    /**
     * Handle search results page (bulk mode)
     */
    async handleSearchPage() {
        Logger.info('Processing search results page');

        const resultCards = document.querySelectorAll(this.selectors.searchResultCard);
        Logger.info(`Found ${resultCards.length} search results`);

        let processed = 0;
        const maxPerSession = 5; // Process max 5 per run to be safe

        for (const card of resultCards) {
            if (!this.isRunning) break;
            if (processed >= maxPerSession) {
                Logger.info('Max per session reached, stopping');
                break;
            }

            try {
                // Find name link
                const nameLink = card.querySelector(this.selectors.searchResultName);
                if (!nameLink) continue;

                const name = nameLink.textContent.trim();

                // Find connect button in card
                const connectBtn = card.querySelector('button');
                if (!connectBtn || !connectBtn.textContent.toLowerCase().includes('connect')) {
                    continue;
                }

                Logger.info(`Processing: ${name}`);

                // Check session break
                await HumanBehavior.checkSessionBreak();

                // Scroll to card
                await HumanBehavior.scrollToElement(card);
                await HumanBehavior.randomDelay();

                // Click profile to get more data, or just click connect
                await HumanBehavior.humanClick(connectBtn);
                await HumanBehavior.randomDelay(1000, 2000);

                // Handle modal (similar to profile page)
                const addNoteBtn = this.findElement('button[aria-label*="Add a note"]');

                if (addNoteBtn) {
                    await HumanBehavior.humanClick(addNoteBtn);
                    await HumanBehavior.randomDelay(500, 1000);

                    const textarea = this.findElement('textarea');
                    if (textarea) {
                        const profileData = { firstName: name.split(' ')[0], fullName: name };
                        const message = MessageTemplates.getConnectionNote(this.template, profileData);
                        await HumanBehavior.humanType(textarea, message);
                    }
                }

                // Send
                const sendBtn = this.findElement('button[aria-label*="Send"], button.artdeco-button--primary');
                if (sendBtn) {
                    await HumanBehavior.humanClick(sendBtn);
                    await this.notifyActionComplete('connection_sent', true, `Sent request to ${name}`);
                    processed++;
                }

                // Close modal
                const closeBtn = this.findElement(this.selectors.closeModalButton);
                if (closeBtn) {
                    await HumanBehavior.humanClick(closeBtn);
                }

                await HumanBehavior.randomDelay(2000, 4000);
            } catch (error) {
                Logger.error('Error processing search result', error);
            }
        }

        Logger.info(`Processed ${processed} connections from search`);
    },

    /**
     * Handle My Network page
     */
    async handleNetworkPage() {
        Logger.info('My Network page - use search results for bulk outreach');
        this.notifyError('Navigate to search results or a profile page for outreach');
    },

    /**
     * Find element with multiple selectors
     */
    findElement(selectors) {
        if (typeof selectors === 'string') {
            // Try each selector separated by comma
            const selectorList = selectors.split(',').map(s => s.trim());

            for (const selector of selectorList) {
                try {
                    // Handle :has-text pseudo selector (not native)
                    if (selector.includes(':has-text(')) {
                        const match = selector.match(/(.*):has-text\("(.*)"\)/);
                        if (match) {
                            const baseSelector = match[1];
                            const text = match[2];
                            const elements = document.querySelectorAll(baseSelector);
                            for (const el of elements) {
                                if (el.textContent.includes(text)) {
                                    return el;
                                }
                            }
                        }
                        continue;
                    }

                    // Handle :contains pseudo selector
                    if (selector.includes(':contains(')) {
                        const match = selector.match(/(.*):contains\("(.*)"\)/);
                        if (match) {
                            const baseSelector = match[1];
                            const text = match[2];
                            const elements = document.querySelectorAll(baseSelector);
                            for (const el of elements) {
                                if (el.textContent.toLowerCase().includes(text.toLowerCase())) {
                                    return el;
                                }
                            }
                        }
                        continue;
                    }

                    const el = document.querySelector(selector);
                    if (el) return el;
                } catch (e) {
                    // Invalid selector, skip
                }
            }
            return null;
        }
        return document.querySelector(selectors);
    },

    /**
     * Wait for element to appear
     */
    async waitForElement(selector, timeout = 5000) {
        const startTime = Date.now();

        while (Date.now() - startTime < timeout) {
            const el = this.findElement(selector);
            if (el) return el;
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        return null;
    },

    /**
     * Notify background of action completion
     */
    async notifyActionComplete(type, success, message) {
        try {
            await chrome.runtime.sendMessage({
                action: 'ACTION_COMPLETE',
                type,
                success,
                message
            });
        } catch (error) {
            Logger.error('Failed to notify background', error);
        }
    },

    /**
     * Notify error to popup
     */
    notifyError(error) {
        chrome.runtime.sendMessage({
            action: 'AUTOMATION_ERROR',
            error: typeof error === 'string' ? error : error.message
        });
    }
};

// Listen for commands from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
        case 'START':
            LinkedInAutomation.start(message.settings, message.template, message.customMessage);
            sendResponse({ success: true });
            break;

        case 'STOP':
            LinkedInAutomation.stop();
            sendResponse({ success: true });
            break;

        case 'PING':
            sendResponse({ success: true, pageType: LinkedInAutomation.detectPageType() });
            break;
    }
    return true;
});

// Initialize
Logger.info('Dial LinkedIn Automation content script loaded');
