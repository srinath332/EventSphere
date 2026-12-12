const crypto = require('node:crypto');
const http = require('node:http');
const readline = require('node:readline/promises');

const REDIRECT_URI = 'http://localhost:3000/oauth2callback';
const AUTHORIZATION_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

const promptForClientId = async () => {
    const interface_ = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    try {
        return (await interface_.question('OAuth Client ID: ')).trim();
    } finally {
        interface_.close();
    }
};

const promptForClientSecret = () => new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
        reject(new Error('Run this script in an interactive terminal so the client secret can be entered privately.'));
        return;
    }

    let clientSecret = '';
    process.stdout.write('OAuth Client secret (input hidden): ');
    process.stdin.setEncoding('utf8');
    process.stdin.setRawMode(true);
    process.stdin.resume();

    const cleanup = () => {
        process.stdin.removeListener('data', onData);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write('\n');
    };

    const onData = (input) => {
        for (const character of input) {
            if (character === '\u0003') {
                cleanup();
                reject(new Error('Cancelled.'));
                return;
            }
            if (character === '\r' || character === '\n') {
                cleanup();
                resolve(clientSecret);
                return;
            }
            if (character === '\u007f' || character === '\b') {
                clientSecret = clientSecret.slice(0, -1);
                continue;
            }
            clientSecret += character;
        }
    };

    process.stdin.on('data', onData);
});

const waitForAuthorizationCode = async (clientId) => {
    const state = crypto.randomBytes(32).toString('hex');
    const authorizationUrl = new URL(AUTHORIZATION_URL);
    authorizationUrl.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        scope: GMAIL_SEND_SCOPE,
        access_type: 'offline',
        prompt: 'consent',
        state
    }).toString();

    const server = http.createServer();
    const callback = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('Authorization timed out. Run the script again to retry.'));
        }, 5 * 60 * 1000);

        server.on('request', (request, response) => {
            const callbackUrl = new URL(request.url, REDIRECT_URI);
            if (callbackUrl.pathname !== '/oauth2callback') {
                response.writeHead(404).end('Not found');
                return;
            }

            if (callbackUrl.searchParams.get('state') !== state) {
                response.writeHead(400).end('State mismatch. Return to the terminal.');
                return;
            }

            const oauthError = callbackUrl.searchParams.get('error');
            if (oauthError) {
                response.writeHead(400).end('Authorization was not completed. Return to the terminal.');
                clearTimeout(timeout);
                reject(new Error(`Google authorization failed: ${oauthError}.`));
                return;
            }

            const code = callbackUrl.searchParams.get('code');
            if (!code) {
                response.writeHead(400).end('No authorization code was returned. Return to the terminal.');
                clearTimeout(timeout);
                reject(new Error('Google did not return an authorization code.'));
                return;
            }

            response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
            response.end('Authorization complete. You can close this tab and return to the terminal.');
            clearTimeout(timeout);
            resolve(code);
        });
    });

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(3000, 'localhost', resolve);
    });

    process.stdout.write('\nOpen this Google authorization URL in your browser:\n');
    process.stdout.write(`${authorizationUrl.href}\n\n`);

    try {
        return await callback;
    } finally {
        server.close();
    }
};

const exchangeAuthorizationCode = async (code, clientId, clientSecret) => {
    const response = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: REDIRECT_URI,
            grant_type: 'authorization_code'
        }),
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        throw new Error(`Google token exchange failed with status ${response.status}. Check the client credentials and redirect URI.`);
    }

    const tokens = await response.json();
    if (typeof tokens.refresh_token !== 'string' || !tokens.refresh_token) {
        throw new Error('Google did not return a refresh token. Run the flow again and approve the requested permission.');
    }

    return tokens.refresh_token;
};

const main = async () => {
    const clientId = await promptForClientId();
    if (!clientId.endsWith('.apps.googleusercontent.com')) {
        throw new Error('That does not look like a Google OAuth Client ID.');
    }

    const clientSecret = await promptForClientSecret();
    if (!clientSecret) {
        throw new Error('OAuth Client secret cannot be empty.');
    }

    const code = await waitForAuthorizationCode(clientId);
    const refreshToken = await exchangeAuthorizationCode(code, clientId, clientSecret);

    process.stdout.write('\nRefresh token (keep private; add it to Render as GMAIL_REFRESH_TOKEN):\n');
    process.stdout.write(`${refreshToken}\n`);
};

main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
});
