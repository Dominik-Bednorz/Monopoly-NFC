async function generatePKCE() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    const verifier = btoa(String.fromCharCode(...array)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    return { verifier, challenge };
}

async function discord_start_login() {
    const { verifier, challenge } = await generatePKCE();
    sessionStorage.setItem('pkce_verifier', verifier);

    const params = new URLSearchParams({
        client_id: '1588211106713702462',
        redirect_uri: 'https://monopoly-nfc.vercel.app/',
        response_type: 'code',
        scope: 'identify',
        code_challenge: challenge,
        code_challenge_method: 'S256'
    });

    const url = "https://discord.com?" + params.toString();
    window.location.href = url;

};