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
