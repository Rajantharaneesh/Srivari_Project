const Joi = require('joi');

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const passwordMessage = 'Password must be at least 8 chars long and contain uppercase, lowercase, number, and special character';

const schemas = {
    signup: Joi.object({
        username: Joi.string().alphanum().min(3).max(30).required(),
        password: Joi.string().pattern(passwordRegex).required().messages({ 'string.pattern.base': passwordMessage }),
        role: Joi.string().valid('Admin', 'Automation', 'DevOps', 'Auditor').required()
    }),
    login: Joi.object({
        username: Joi.string().required(),
        password: Joi.string().required()
    }),
    createSecret: Joi.object({
        name: Joi.string().min(3).required(),
        type: Joi.string().valid('API_KEY', 'SSH_KEY', 'OTHER').required(),
        value: Joi.string().required(),
        description: Joi.string().allow('').optional(),
        expiresAt: Joi.date().greater('now').optional()
    }),
    hashCredential: Joi.object({
        name: Joi.string().required(),
        password: Joi.string().pattern(passwordRegex).required().messages({ 'string.pattern.base': passwordMessage }),
        description: Joi.string().allow('').optional()
    }),
    verifyCredential: Joi.object({
        id: Joi.number().integer().required(),
        password: Joi.string().required()
    }),
    unlockUser: Joi.object({
        username: Joi.string().required()
    })
};

module.exports = (schemaName) => {
    return (req, res, next) => {
        const schema = schemas[schemaName];
        if (!schema) {
            console.error(`Schema ${schemaName} not found`);
            return res.status(500).json({ error: 'Server validation error' });
        }

        const { error } = schema.validate(req.body);
        if (error) {
            return res.status(400).json({ error: error.details[0].message });
        }
        next();
    };
};
