const { LANGUAGES, findLanguage, runOnJudge0 } = require('../utils/compilerUtility');

// GET /compiler/languages
const getLanguages = (req, res) => {
    const languages = LANGUAGES.map(({ key, label, monaco, template }) => ({ key, label, monaco, template }));
    res.status(200).json(languages);
};

// POST /compiler/run   body: { language, code, stdin? }
const runCode = async (req, res) => {
    try {
        let { language, code, stdin = '' } = req.body;

        if (!code || !language)
            return res.status(400).json({ message: 'Some field missing' });

        const lang = findLanguage(language);
        if (!lang)
            return res.status(400).json({ message: 'Unsupported language' });

        const result = await runOnJudge0({ languageId: lang.id, code, stdin });

        res.status(201).json(result);
    }
    catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = { getLanguages, runCode };