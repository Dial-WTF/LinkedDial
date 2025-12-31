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
