const axios = require('axios');

// Languages offered in compiler mode.
// `id` is the Judge0 CE language id. If a language fails with "language not found",
// open  <JUDGE0_URL>/languages  in a browser and fix the id here.
const LANGUAGES = [
    { key: 'python',     label: 'Python 3',     id: 71, monaco: 'python',     template: 'print("Hello, CodeSpace!")\n' },
    { key: 'javascript', label: 'JavaScript',   id: 63, monaco: 'javascript', template: 'console.log("Hello, CodeSpace!");\n' },
    { key: 'typescript', label: 'TypeScript',   id: 74, monaco: 'typescript', template: 'console.log("Hello, CodeSpace!");\n' },
    {
        key: 'c', label: 'C', id: 50, monaco: 'c',
        template: ['#include <stdio.h>', '', 'int main(void) {', '    printf("Hello, CodeSpace!\\n");', '    return 0;', '}', ''].join('\n')
    },
    {
        key: 'cpp', label: 'C++', id: 54, monaco: 'cpp',
        template: ['#include <iostream>', 'using namespace std;', '', 'int main() {', '    cout << "Hello, CodeSpace!" << endl;', '    return 0;', '}', ''].join('\n')
    },
    {
        key: 'java', label: 'Java', id: 62, monaco: 'java',
        template: ['public class Main {', '    public static void main(String[] args) {', '        System.out.println("Hello, CodeSpace!");', '    }', '}', ''].join('\n')
    },
    {
        key: 'go', label: 'Go', id: 60, monaco: 'go',
        template: ['package main', '', 'import "fmt"', '', 'func main() {', '    fmt.Println("Hello, CodeSpace!")', '}', ''].join('\n')
    },
    {
        key: 'rust', label: 'Rust', id: 73, monaco: 'rust',
        template: ['fn main() {', '    println!("Hello, CodeSpace!");', '}', ''].join('\n')
    },
    { key: 'ruby', label: 'Ruby', id: 72, monaco: 'ruby', template: 'puts "Hello, CodeSpace!"\n' },
    { key: 'php',  label: 'PHP',  id: 68, monaco: 'php',  template: '<?php\necho "Hello, CodeSpace!\\n";\n' },
    {
        key: 'csharp', label: 'C#', id: 51, monaco: 'csharp',
        template: ['using System;', '', 'class Program {', '    static void Main() {', '        Console.WriteLine("Hello, CodeSpace!");', '    }', '}', ''].join('\n')
    },
    { key: 'kotlin', label: 'Kotlin', id: 78, monaco: 'kotlin', template: 'fun main() {\n    println("Hello, CodeSpace!")\n}\n' }
];

const findLanguage = (key) =>
    LANGUAGES.find((l) => l.key === String(key || '').toLowerCase());

// JUDGE0_URL  -> any Judge0 server, e.g. https://ce.judge0.com (free public, no key)
//                or http://localhost:2358 (self-hosted).
// Not set     -> falls back to RapidAPI, which needs JUDGE0_KEY.
const baseUrl = () => (process.env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com').replace(/\/+$/, '');

const buildHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (!process.env.JUDGE0_URL) {
        headers['x-rapidapi-key'] = process.env.JUDGE0_KEY;
        headers['x-rapidapi-host'] = 'judge0-ce.p.rapidapi.com';
    } else if (process.env.JUDGE0_KEY) {
        headers['X-Auth-Token'] = process.env.JUDGE0_KEY;
    }
    return headers;
};

const waiting = (timer) => new Promise((resolve) => setTimeout(resolve, timer));

// Runs ONE program (no test cases) and returns a clean result object.
const runOnJudge0 = async ({ languageId, code, stdin }) => {
    let token;
    try {
        const response = await axios.request({
            method: 'POST',
            url: `${baseUrl()}/submissions`,
            params: { base64_encoded: 'false' },
            headers: buildHeaders(),
            data: { language_id: languageId, source_code: code, stdin }
        });
        token = response.data.token;
    } catch (error) {
        console.error('Judge0 submit failed:', error.response?.status, error.response?.data || error.message);
        throw new Error('Code runner is unavailable right now');
    }

    const options = {
        method: 'GET',
        url: `${baseUrl()}/submissions/${token}`,
        params: {
            base64_encoded: 'false',
            fields: '*'
        },
        headers: buildHeaders()
    };

    for (let attempt = 0; attempt < 30; attempt++) {
        try {
            const response = await axios.request(options);
            const data = response.data;
            // status ids 1 (In Queue) and 2 (Processing) mean "still running"
            if (data.status && data.status.id > 2) {
                return {
                    ok: data.status.id === 3,
                    statusId: data.status.id,
                    status: data.status.description,
                    stdout: data.stdout || '',
                    stderr: data.stderr || '',
                    compileOutput: data.compile_output || '',
                    message: data.message || '',
                    time: data.time,        // seconds, as a string
                    memory: data.memory     // kilobytes
                };
            }
        } catch (error) {
            console.error('Judge0 poll failed:', error.response?.status, error.response?.data || error.message);
        }
        await waiting(1000);
    }
    throw new Error('Code runner timed out');
};

module.exports = { LANGUAGES, findLanguage, runOnJudge0 };