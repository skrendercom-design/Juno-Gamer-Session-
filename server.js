const { makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const express = require('express');
const app = express();

const PORT = process.env.PORT || 10000;

app.use(express.json());

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({
        logger: require('pino')({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ['Juno Gamer', 'Chrome', '1.0.0']
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode !== 403;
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
            res.status(500).json({ error: 'Failed to generate code' });
        }
    });

}
startBot();

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
