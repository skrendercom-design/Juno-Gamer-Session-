const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const express = require('express');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ['Juno Gamer', 'Chrome', '1.0.0']
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) {
                startBot();
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);

    app.get('/pair', async (req, res) => {
        const phone = req.query.phone;
        if (!phone) {
            return res.status(400).json({ error: 'Phone number is required' });
        }
        try {
            if (!sock.authState.creds.registered) {
                const code = await sock.requestPairingCode(phone);
                res.json({ pairingCode: code });
            } else {
                res.json({ message: 'Already paired' });
            }
        } catch (error) {
            res.status(500).json({ error: 'Failed to generate code', details: error.message });
        }
    });

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

startBot();
