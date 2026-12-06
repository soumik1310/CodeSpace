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

// Same Judge0 configuration rules as problemUtility.js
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

const toB64 = (text) => Buffer.from(text || '', 'utf8').toString('base64');
const fromB64 = (text) => (text ? Buffer.from(text, 'base64').toString('utf8') : '');

const MAX_OUTPUT = 50000; // characters kept per output stream
const clip = (text) =>
    text.length > MAX_OUTPUT ? text.slice(0, MAX_OUTPUT) + '\n...output truncated...' : text;

const waiting = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs ONE program (no test cases) and returns a clean result object.
const runOnJudge0 = async ({ languageId, code, stdin }) => {
    let token;
    try {
        const created = await axios.post(
            `${baseUrl()}/submissions`,
            {
                language_id: languageId,
                source_code: toB64(code),
                stdin: toB64(stdin)
            },
            {
                params: { base64_encoded: 'true', wait: 'false' },
                headers: buildHeaders(),
                timeout: 15000
            }
        );
        token = created.data.token;
    } catch (error) {
        console.error('Compiler submit failed:', error.response?.status, error.response?.data || error.message);
        throw new Error('Code runner is unavailable right now');
    }

    for (let attempt = 0; attempt < 25; attempt++) {
        await waiting(attempt === 0 ? 600 : 1000);
        try {
            const response = await axios.get(`${baseUrl()}/submissions/${token}`, {
                params: {
                    base64_encoded: 'true',
                    fields: 'status,stdout,stderr,compile_output,message,time,memory'
                },
                headers: buildHeaders(),
                timeout: 15000
            });

            const data = response.data;
            // status ids 1 (In Queue) and 2 (Processing) mean "still running"
            if (data.status && data.status.id > 2) {
                return {
                    ok: data.status.id === 3,
                    statusId: data.status.id,
                    status: data.status.description,
                    stdout: clip(fromB64(data.stdout)),
                    stderr: clip(fromB64(data.stderr)),
                    compileOutput: clip(fromB64(data.compile_output)),
                    message: clip(fromB64(data.message)),
                    time: data.time,        // seconds, as a string
                    memory: data.memory     // kilobytes
                };
            }
        } catch (error) {
            console.error('Compiler poll failed:', error.response?.status, error.response?.data || error.message);
        }
    }
    throw new Error('Code runner timed out');
};

module.exports = { LANGUAGES, findLanguage, runOnJudge0 };