// Icon markup keyed by the platform name saved in the database
const icons = {
    facebook:  '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
    x:         '<path d="M4 4l16 16M20 4L4 20"/>',
    tiktok:    '<path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>',
    youtube:   '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/>',
    linkedin:  '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    telegram:  '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    snapchat:  '<path d="M12 3c-3 0-5 2.2-5 5v2.5c-.8.3-1.5.5-2.5.6.6.9 1.5 1.3 2.5 1.5-.3 1-1 1.8-2.2 2.2 1 .8 2.3.9 3.2 1 .3.6.8 1 1.6 1 .8 0 1.1-.5 2.4-.5s1.6.5 2.4.5c.8 0 1.3-.4 1.6-1 .9-.1 2.2-.2 3.2-1-1.2-.4-1.9-1.2-2.2-2.2 1-.2 1.9-.6 2.5-1.5-1-.1-1.7-.3-2.5-.6V8c0-2.8-2-5-5-5z"/>'
};

// Used when a platform has no icon above
const fallback =
    '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>' +
    '<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>';

const labels = { x: "X" };

const decorate = (social) => ({
    ...social,
    label: labels[social.platform] ||
        social.platform.charAt(0).toUpperCase() + social.platform.slice(1),
    icon: icons[social.platform] || fallback
});

module.exports = { decorate };