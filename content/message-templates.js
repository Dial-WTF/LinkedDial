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
