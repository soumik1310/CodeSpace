const redisClient = require('../config/redis');
const { LANGUAGES, findLanguage, runOnJudge0 } = require('../utils/compilerUtility');

const MAX_CODE_LENGTH = 64 * 1024; // 64 KB of source code
const MAX_STDIN_LENGTH = 16 * 1024;
const RATE_LIMIT = Number(process.env.COMPILER_RATE_LIMIT_PER_MIN) || 12; // runs per user per minute
const RATE_WINDOW_SECONDS = 60;
const checkRateLimit = async (userId) => {
    if (!redisClient.isOpen) return { allowed: true };
    try {
        const key = `compiler:rate:${userId}`;
        const count = await redisClient.incr(key);
        if (count === 1) await redisClient.expire(key, RATE_WINDOW_SECONDS);

        if (count > RATE_LIMIT) {
            let ttl = await redisClient.ttl(key);
            if (ttl < 0) {
                // safety net: never leave a counter without an expiry
                await redisClient.expire(key, RATE_WINDOW_SECONDS);
                ttl = RATE_WINDOW_SECONDS;
            }
            return { allowed: false, retryAfter: ttl };
        }
        return { allowed: true };
    } catch (error) {
        console.error('Compiler rate limit check failed:', error.message);
        return { allowed: true };
    }
};

// GET /compiler/languages
const getLanguages = (req, res) => {
    const languages = LANGUAGES.map(({ key, label, monaco, template }) => ({ key, label, monaco, template }));
    res.status(200).json(languages);
};

// POST /compiler/run   body: { language, code, stdin? }
const runCode = async (req, res) => {
    try {
        const { language, code, stdin = '' } = req.body || {};

        const lang = findLanguage(language);
        if (!lang) return res.status(400).json({ message: 'Unsupported language' });

        if (typeof code !== 'string' || !code.trim())
            return res.status(400).json({ message: 'Write some code before running' });
        if (code.length > MAX_CODE_LENGTH)
            return res.status(400).json({ message: 'Code is too long (64 KB max)' });
        if (typeof stdin !== 'string' || stdin.length > MAX_STDIN_LENGTH)
            return res.status(400).json({ message: 'Input is too long (16 KB max)' });

        const limit = await checkRateLimit(String(req.result._id));
        if (!limit.allowed) {
            res.set('Retry-After', String(limit.retryAfter));
            return res.status(429).json({
                message: `Too many runs. Try again in ${limit.retryAfter}s`,
                retryAfter: limit.retryAfter
            });
        }

        const result = await runOnJudge0({ languageId: lang.id, code, stdin });
        res.status(200).json(result);
    } catch (error) {
        console.error('Compiler run error:', error.message);
        const unavailable = /unavailable|timed out/i.test(error.message);
        res.status(unavailable ? 503 : 500).json({
            message: unavailable ? error.message : 'Something went wrong while running your code'
        });
    }
};

module.exports = { getLanguages, runCode };