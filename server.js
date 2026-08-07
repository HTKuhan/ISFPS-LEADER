/* ==========================================================================
   ISFPS LEADER MADAGASCAR - BACKEND NATIVE NODE.JS (ZERO DEPENDENCY)
   Serveur HTTP REST API avec persistance JSON
   ========================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 5000;
const DB_FILE = path.join(__dirname, 'database.json');

// --- Helper Persistance de la Base de Données ---
function loadDatabase() {
    if (!fs.existsSync(DB_FILE)) {
        const initialData = {
            candidatures: [
                {
                    id: 1,
                    reference: "ISFPS-2026-89421",
                    fullName: "Miora Razafindrabe",
                    phone: "034 15 67 045",
                    email: "miora.razaf@gmail.com",
                    program: "Master en Droit Public",
                    campus: "Tanjombato (Antananarivo)",
                    message: "Dossier soumis pour le Master 1 Droit Public.",
                    status: "Admis",
                    createdAt: new Date().toISOString()
                },
                {
                    id: 2,
                    reference: "ISFPS-2026-74129",
                    fullName: "Haja Andriamahefa",
                    phone: "033 12 88 994",
                    email: "haja.andriam@yahoo.mg",
                    program: "Licence en Administration Publique",
                    campus: "67HA Sud (Antananarivo)",
                    message: "Souhaite rejoindre les cours du soir.",
                    status: "En traitement",
                    createdAt: new Date().toISOString()
                }
            ],
            contactMessages: []
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
        return initialData;
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
}

function saveDatabase(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// --- Configuration des Entêtes CORS ---
function setCorsHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// --- Parseur de Corps JSON ---
function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            if (!body) return resolve({});
            try {
                resolve(JSON.parse(body));
            } catch (err) {
                resolve({});
            }
        });
        req.on('error', err => reject(err));
    });
}

// --- Serveur HTTP ---
const server = http.createServer(async (req, res) => {
    setCorsHeaders(res);

    // Requêtes d'inspection CORS OPTIONS
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const query = parsedUrl.query;

    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${pathname}`);

    // Route: POST /api/candidatures
    if (req.method === 'POST' && pathname === '/api/candidatures') {
        const body = await parseBody(req);
        const { fullName, phone, email, program, campus, message } = body;

        if (!fullName || !phone || !program || !campus) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, message: 'Champs obligatoires manquants.' }));
            return;
        }

        const db = loadDatabase();
        const reference = `ISFPS-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

        const newCand = {
            id: Date.now(),
            reference,
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email ? email.trim() : 'Non renseigné',
            program,
            campus,
            message: message ? message.trim() : '',
            status: "En attente",
            createdAt: new Date().toISOString()
        };

        db.candidatures.unshift(newCand);
        saveDatabase(db);

        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Candidature enregistrée !', data: newCand }));
        return;
    }

    // Route: GET /api/candidatures
    if (req.method === 'GET' && pathname === '/api/candidatures') {
        const db = loadDatabase();
        let list = db.candidatures;

        if (query.search) {
            const q = query.search.toLowerCase();
            list = list.filter(c => c.fullName.toLowerCase().includes(q) || c.reference.toLowerCase().includes(q) || c.phone.includes(q));
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, count: list.length, data: list }));
        return;
    }

    // Route: GET /api/stats
    if (req.method === 'GET' && pathname === '/api/stats') {
        const db = loadDatabase();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            success: true,
            totalCandidatures: db.candidatures.length,
            enAttente: db.candidatures.filter(c => c.status === "En attente").length
        }));
        return;
    }

    // Route par défaut (404)
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, message: 'Endpoint API non trouvé.' }));
});

server.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 Serveur Backend ISFPS Leader actif sur http://localhost:${PORT}`);
    console.log(`📌 API REST 100% Fonctionnelle (Zero Dependency)`);
    console.log(`====================================================`);
});
