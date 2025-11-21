require('dotenv').config();

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const app = express();
const port = process.env.PORT || 3000;

// ============================================
// 🔐 CONFIGURACIÓN DE SEGURIDAD
// ============================================

// Dominios permitidos (whitelist)
const ALLOWED_DOMAINS = process.env.ALLOWED_DOMAINS 
    ? process.env.ALLOWED_DOMAINS.split(',').map(d => d.trim())
    : [
        'http://localhost',
        'http://127.0.0.1',
        'file://'
    ];

// API Keys válidas (asociadas a clientes)
const VALID_API_KEYS = {
    [process.env.API_KEY_DEMO || 'MI-API-KEY-SECRETA']: {
        name: 'Cliente Demo',
        allowedDomains: ALLOWED_DOMAINS,
        rateLimit: parseInt(process.env.RATE_LIMIT_MESSAGES) || 100
    }
};

// Rate Limiting simple en memoria (para producción usar Redis)
const rateLimitStore = new Map();

// Almacén de sesiones temporales
const sessionStore = new Map();

// ============================================
// 🛡️ MIDDLEWARES DE SEGURIDAD
// ============================================

// CORS configurado con whitelist
app.use(cors({
    origin: function (origin, callback) {
        // Permitir peticiones sin origin (Postman, apps móviles)
        if (!origin) return callback(null, true);
        
        // Verificar si el origen está permitido
        const isAllowed = ALLOWED_DOMAINS.some(domain => {
            // Permitir localhost y 127.0.0.1 con cualquier puerto
            if (domain === 'http://localhost' || domain === 'http://127.0.0.1') {
                return origin.startsWith(domain);
            }
            // Para otros dominios, debe coincidir exactamente
            return origin === domain || origin.startsWith(domain);
        });
        
        if (isAllowed) {
            console.log(`✅ Origen permitido: ${origin}`);
            callback(null, true);
        } else {
            console.warn(`❌ Origen bloqueado: ${origin}`);
            callback(new Error('No permitido por CORS'));
        }
    },
    credentials: true
}));

app.use(express.json({ limit: '10kb' })); // Limitar tamaño de payload

// Headers de seguridad
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
});

// ============================================
// 🔐 FUNCIONES DE SEGURIDAD
// ============================================

// Rate Limiting
function checkRateLimit(identifier, limit = parseInt(process.env.RATE_LIMIT_MESSAGES) || 50) {
    const now = Date.now();
    const windowMs = 60 * 60 * 1000; // 1 hora
    
    if (!rateLimitStore.has(identifier)) {
        rateLimitStore.set(identifier, { count: 1, resetTime: now + windowMs });
        return true;
    }
    
    const record = rateLimitStore.get(identifier);
    
    if (now > record.resetTime) {
        rateLimitStore.set(identifier, { count: 1, resetTime: now + windowMs });
        return true;
    }
    
    if (record.count >= limit) {
        return false;
    }
    
    record.count++;
    return true;
}

// Limpiar rate limit store cada hora
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitStore.entries()) {
        if (now > value.resetTime) {
            rateLimitStore.delete(key);
        }
    }
}, 60 * 60 * 1000);

// Generar token de sesión
function generateSessionToken() {
    return crypto.randomBytes(32).toString('hex');
}

// Validar y sanitizar entrada de usuario
function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    
    // Eliminar caracteres peligrosos
    return input
        .trim()
        .slice(0, 500) // Máximo 500 caracteres
        .replace(/[<>]/g, '') // Prevenir XSS básico
        .replace(/[{}]/g, ''); // Prevenir injection
}

// ============================================
// 📡 ENDPOINTS
// ============================================

// Endpoint para inicializar sesión (obtener token temporal)
app.post('/api/init', (req, res) => {
    const apiKey = req.headers['x-api-key'];
    const origin = req.headers.origin || req.headers.referer || 'unknown';
    const ip = req.ip || req.connection.remoteAddress;
    
    console.log(`🔍 Intento de inicialización desde: ${origin} (IP: ${ip})`);
    
    // Validar API Key
    if (!apiKey || !VALID_API_KEYS[apiKey]) {
        console.warn(`❌ API Key inválida: ${apiKey}`);
        return res.status(401).json({ error: 'API Key no válida' });
    }
    
    const clientConfig = VALID_API_KEYS[apiKey];
    
    // Verificar dominio permitido para esta API Key
    const isDomainAllowed = clientConfig.allowedDomains.some(domain => {
        if (origin === 'unknown') return true;
        // Permitir localhost y 127.0.0.1 con cualquier puerto
        if (domain === 'http://localhost' || domain === 'http://127.0.0.1') {
            return origin.startsWith(domain);
        }
        return origin === domain || origin.startsWith(domain);
    });
    
    if (!isDomainAllowed) {
        console.warn(`❌ Dominio no autorizado: ${origin}`);
        return res.status(403).json({ error: 'Dominio no autorizado' });
    }
    
    // Rate limiting por IP
    const initRateLimit = parseInt(process.env.RATE_LIMIT_INIT) || 10;
    if (!checkRateLimit(`init-${ip}`, initRateLimit)) {
        console.warn(`⚠️ Rate limit excedido para IP: ${ip}`);
        return res.status(429).json({ error: 'Demasiadas peticiones' });
    }
    
    // Generar token de sesión temporal
    const sessionToken = generateSessionToken();
    const sessionDuration = parseInt(process.env.SESSION_DURATION) || (60 * 60 * 1000); // 1 hora por defecto
    const expiresAt = Date.now() + sessionDuration;
    
    sessionStore.set(sessionToken, {
        apiKey,
        ip,
        origin,
        createdAt: Date.now(),
        expiresAt,
        messageCount: 0
    });
    
    console.log(`✅ Sesión creada: ${sessionToken.substring(0, 8)}...`);
    
    res.json({
        sessionToken,
        expiresAt,
        config: {
            maxMessageLength: 500,
            rateLimit: clientConfig.rateLimit
        }
    });
});

// Endpoint principal del chat
app.post('/api/chat', (req, res) => {
    const sessionToken = req.headers['x-session-token'];
    const userMessage = req.body.message;
    const ip = req.ip || req.connection.remoteAddress;
    
    console.log(`📩 Mensaje recibido de IP: ${ip}`);
    
    // Validar sesión
    if (!sessionToken || !sessionStore.has(sessionToken)) {
        console.warn(`❌ Token de sesión inválido o expirado`);
        return res.status(401).json({ error: 'Sesión inválida o expirada' });
    }
    
    const session = sessionStore.get(sessionToken);
    
    // Verificar expiración
    if (Date.now() > session.expiresAt) {
        sessionStore.delete(sessionToken);
        console.warn(`⏰ Sesión expirada`);
        return res.status(401).json({ error: 'Sesión expirada' });
    }
    
    // Verificar IP (prevenir robo de token)
    if (session.ip !== ip) {
        console.warn(`⚠️ IP no coincide. Esperada: ${session.ip}, Recibida: ${ip}`);
        // En producción podrías invalidar la sesión aquí
    }
    
    // Rate limiting por sesión
    const apiKeyConfig = VALID_API_KEYS[session.apiKey];
    if (!checkRateLimit(`session-${sessionToken}`, apiKeyConfig.rateLimit)) {
        console.warn(`⚠️ Rate limit excedido para sesión`);
        return res.status(429).json({ error: 'Demasiados mensajes. Intenta más tarde.' });
    }
    
    // Validar mensaje
    if (!userMessage) {
        return res.status(400).json({ error: 'Mensaje requerido' });
    }
    
    const sanitizedMessage = sanitizeInput(userMessage);
    
    if (sanitizedMessage.length === 0) {
        return res.status(400).json({ error: 'Mensaje inválido' });
    }
    
    // Incrementar contador de mensajes
    session.messageCount++;
    
    console.log(`💬 Mensaje: "${sanitizedMessage}"`);
    console.log(`📊 Mensajes en esta sesión: ${session.messageCount}`);
    
    // ============================================
    // 🤖 LÓGICA DE RESPUESTA (Simulada)
    // ============================================
    // AQUÍ conectarás con tu API de n8n
    
    let reply = "Gracias por tu mensaje. Esta es una respuesta del servidor seguro.";
    
    if (sanitizedMessage.toLowerCase().includes('hola')) {
        reply = "¡Hola! ¿En qué puedo ayudarte hoy?";
    } else if (sanitizedMessage.toLowerCase().includes('precio')) {
        reply = "Nuestros servicios tienen diferentes opciones de precio. ¿Qué te interesa?";
    } else if (sanitizedMessage.toLowerCase().includes('ayuda')) {
        reply = "Estoy aquí para ayudarte. Puedes preguntarme sobre nuestros servicios.";
    }
    
    // Simular delay de respuesta
    setTimeout(() => {
        res.json({ 
            response: reply,
            sessionInfo: {
                messageCount: session.messageCount,
                remainingTime: Math.floor((session.expiresAt - Date.now()) / 1000 / 60) // minutos
            }
        });
    }, 800);
});

// Endpoint para renovar sesión
app.post('/api/refresh', (req, res) => {
    const sessionToken = req.headers['x-session-token'];
    
    if (!sessionToken || !sessionStore.has(sessionToken)) {
        return res.status(401).json({ error: 'Sesión inválida' });
    }
    
    const session = sessionStore.get(sessionToken);
    
    // Extender sesión si está por expirar
    if ((session.expiresAt - Date.now()) < (10 * 60 * 1000)) { // Menos de 10 minutos
        session.expiresAt = Date.now() + (60 * 60 * 1000); // Extender 1 hora más
        console.log(`🔄 Sesión renovada: ${sessionToken.substring(0, 8)}...`);
    }
    
    res.json({ 
        expiresAt: session.expiresAt,
        renewed: true
    });
});

// Limpiar sesiones expiradas cada 10 minutos
setInterval(() => {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [token, session] of sessionStore.entries()) {
        if (now > session.expiresAt) {
            sessionStore.delete(token);
            cleaned++;
        }
    }
    
    if (cleaned > 0) {
        console.log(`🧹 ${cleaned} sesiones expiradas limpiadas`);
    }
}, 10 * 60 * 1000);

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok',
        activeSessions: sessionStore.size,
        timestamp: new Date().toISOString()
    });
});

// ============================================
// 🚀 SERVIDOR
// ============================================

app.listen(port, () => {
    console.log(`\n🔒 Servidor seguro iniciado`);
    console.log(`🚀 Escuchando en http://localhost:${port}`);
    console.log(`🌍 Entorno: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📋 Dominios permitidos:`, ALLOWED_DOMAINS);
    console.log(`\n✅ Características de seguridad activas:`);
    console.log(`   • Rate Limiting (Init: ${process.env.RATE_LIMIT_INIT || 10}/hora, Mensajes: ${process.env.RATE_LIMIT_MESSAGES || 100}/hora)`);
    console.log(`   • Autenticación por sesión (Duración: ${(parseInt(process.env.SESSION_DURATION) || 3600000) / 60000} minutos)`);
    console.log(`   • Validación de dominio`);
    console.log(`   • Sanitización de entrada`);
    console.log(`   • CORS configurado`);
    console.log(`   • Variables de entorno cargadas desde .env\n`);
});

// Manejo de errores global
app.use((err, req, res, next) => {
    console.error('❌ Error:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
});
