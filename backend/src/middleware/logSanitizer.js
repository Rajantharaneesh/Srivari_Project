// Basic protection to ensure we don't accidentally log sensitive fields
// if someone adds body logging later.

const SENSITIVE_FIELDS = ['password', 'token', 'value', 'encryptedValue', 'iv', 'authTag'];

const sanitize = (obj) => {
    if (!obj) return obj;
    if (typeof obj !== 'object') return obj;

    const copy = Array.isArray(obj) ? [...obj] : { ...obj };

    for (const key in copy) {
        if (SENSITIVE_FIELDS.includes(key)) {
            copy[key] = '[REDACTED]';
        } else if (typeof copy[key] === 'object') {
            copy[key] = sanitize(copy[key]);
        }
    }
    return copy;
};

module.exports = (req, res, next) => {
    // We hook into the response finish to log (if we wanted to log body)
    // For now, we prefer NOT TO LOG BODY at all.
    // But if an error happens, we want to make sure the error log doesn't contain secrets.

    // We can attach a 'cleanBody' to req for loggers to use
    req.cleanBody = sanitize(req.body);

    // If using detailed logging (like winston), use req.cleanBody instead of req.body

    next();
};
