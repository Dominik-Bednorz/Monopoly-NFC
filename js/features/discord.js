async function generatePKCE() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);

    const verifier = btoa(String.fromCharCode(...array))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);

    const digest = await crypto.subtle.digest('SHA-256', data);

    const challenge = btoa(
        String.fromCharCode(...new Uint8Array(digest))
    )
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

    return { verifier, challenge };
}

function generateState() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);

    return btoa(String.fromCharCode(...array))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

async function discord_start_login() {

    const { verifier, challenge } = await generatePKCE();
    const state = generateState();

    sessionStorage.setItem('pkce_verifier', verifier);
    sessionStorage.setItem('oauth_state', state);

    client_url = window.location.href;
    sessionStorage.setItem('client_url', client_url);

    const params = new URLSearchParams({
        client_id: '1588211106713702462',
        redirect_uri: client_url,
        response_type: 'code',
        scope: 'identify',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state: state
    });

    const url = 'https://discord.com/oauth2/authorize?' + params.toString();

    window.location.href = url;
}

async function discord_Callback() {
    const code = new URLSearchParams(window.location.search).get('code');
    const state = new URLSearchParams(window.location.search).get('state');
    const client_url = sessionStorage.getItem('client_url');
    const verifier = sessionStorage.getItem('pkce_verifier');

    if (!code || !verifier || sessionStorage.getItem("oauth_state") !== state)
        return;

    const response = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: '1588211106713702462',
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: client_url,
            code_verifier: verifier
        })
    });

    const tokens = await response.json();
    console.log('Access Token:', tokens.access_token);
    discord_get_user_info(tokens.access_token);
}

discord_Callback();

async function discord_get_user_info(access_token) {
    const userResponse = await fetch(
        'https://discord.com/api/users/@me',
        {
            headers: {
                Authorization: `Bearer ${data.access_token}`
            }
        }
    );

    const user = await userResponse.json();

    console.log(user.username);
    console.log(user.id);
}