const express = require('express');
const compilerRouter = express.Router();
const userMiddleware = require('../middleware/userMiddleware');
const { getLanguages, runCode } = require('../controllers/compiler');

// Both routes need a logged-in user (stops strangers from using your Judge0 quota)
compilerRouter.get('/languages', userMiddleware, getLanguages);
compilerRouter.post('/run', userMiddleware, runCode);

module.exports = compilerRouter;