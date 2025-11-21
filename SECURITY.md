# 🔐 Chat Widget - Guía de Seguridad

## 📋 Resumen de Mejoras Implementadas

### ✅ Mejoras de Seguridad Aplicadas

#### 1. **Autenticación por Sesión (Token-Based)**
- ❌ **Antes**: API Key expuesta en el HTML
- ✅ **Ahora**: Sistema de tokens de sesión temporales
  - Token generado dinámicamente por el servidor
  - Expira automáticamente después de 1 hora
  - Renovación automática cuando está por expirar

#### 2. **Rate Limiting**
Protección contra ataques de fuerza bruta y DDoS:
- **Inicialización**: Máximo 10 intentos por IP/hora
- **Mensajes**: Configurable por cliente (default: 100/hora)
- **Almacenamiento**: En memoria (para producción usar Redis)

#### 3. **Validación de Dominio (CORS)**
- Whitelist de dominios permitidos
- Bloqueo automático de orígenes no autorizados
- Logs de intentos de acceso no autorizado

#### 4. **Sanitización de Entrada**
- Límite de 500 caracteres por mensaje
- Eliminación de caracteres peligrosos (< > { })
- Prevención básica de XSS e injection

#### 5. **Verificación de IP**
- Vinculación de sesión a IP del cliente
- Detección de robo de tokens
- (Opcional) Invalidación automática

#### 6. **Headers de Seguridad**
```javascript
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
```

---

## 🚀 Cómo Usar

### Opción 1: Versión de Desarrollo (Sin Ofuscar)

**1. El proyecto ya incluye un `.env` configurado. Verifica la configuración:**
```env
NODE_ENV=development
PORT=3000
ALLOWED_DOMAINS=http://localhost,http://127.0.0.1,file://
API_KEY_DEMO=MI-API-KEY-SECRETA
RATE_LIMIT_INIT=10
RATE_LIMIT_MESSAGES=100
SESSION_DURATION=3600000
```

**2. Iniciar el servidor backend (puerto 3000):**
```bash
npm start
```

**3. Iniciar servidor frontend (puerto 3001):**
```bash
npm run serve
```

**4. Abrir en el navegador:**
```
http://localhost:3001/index.html
```

### Opción 2: Versión de Producción (Ofuscada)

**1. Instalar herramienta de ofuscación:**
```bash
npm install -g javascript-obfuscator
```

**2. Ofuscar el widget:**
```bash
javascript-obfuscator widget-secure.js --output widget-obfuscated.js --compact true --control-flow-flattening true --dead-code-injection true --string-array true
```

**3. Usar el widget ofuscado en producción**

---

## 🔧 Configuración para Producción

### 1. Variables de Entorno

El proyecto usa `.env` para toda la configuración. Para producción, edita el archivo `.env`:

```env
NODE_ENV=production
PORT=3000

# Dominios permitidos (separados por comas, sin espacios)
ALLOWED_DOMAINS=https://tu-dominio.com,https://www.tu-dominio.com

# API Key (cámbiala en producción)
API_KEY_DEMO=TU-NUEVA-API-KEY-SEGURA

# Rate limiting
RATE_LIMIT_INIT=10
RATE_LIMIT_MESSAGES=200

# Duración de sesión (1 hora = 3600000 ms)
SESSION_DURATION=3600000

# n8n (cuando integres)
N8N_WEBHOOK_URL=https://tu-instancia.n8n.io/webhook/chat
N8N_API_TOKEN=tu_token_secreto
```

**Variables disponibles:**

| Variable | Descripción | Default |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `3000` |
| `ALLOWED_DOMAINS` | Dominios permitidos | `http://localhost,http://127.0.0.1,file://` |
| `API_KEY_DEMO` | API Key para desarrollo | `MI-API-KEY-SECRETA` |
| `RATE_LIMIT_INIT` | Límite inicializaciones/hora | `10` |
| `RATE_LIMIT_MESSAGES` | Límite mensajes/hora | `100` |
| `SESSION_DURATION` | Duración sesión (ms) | `3600000` |

### 2. Integración con n8n

En `server-secure.js`, busca la sección "LÓGICA DE RESPUESTA" y reemplaza con:

```javascript
// Llamar a tu API de n8n
const n8nResponse = await fetch('https://tu-instancia-n8n.com/webhook/chat', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.N8N_API_TOKEN}`
    },
    body: JSON.stringify({
        message: sanitizedMessage,
        sessionId: sessionToken,
        metadata: {
            ip: ip,
            timestamp: Date.now()
        }
    })
});

const n8nData = await n8nResponse.json();
const reply = n8nData.response || "Lo siento, hubo un error.";
```

### 3. Usar Base de Datos para Sesiones

Para escalabilidad, reemplaza `Map()` con Redis:

```javascript
// Instalar: npm install redis
const redis = require('redis');
const client = redis.createClient();

// Guardar sesión
await client.setEx(`session:${sessionToken}`, 3600, JSON.stringify(session));

// Obtener sesión
const sessionData = await client.get(`session:${sessionToken}`);
const session = JSON.parse(sessionData);
```

---

## 🛡️ Medidas de Seguridad Adicionales

### 1. **Ofuscación de Código**

#### Nivel Básico:
```bash
javascript-obfuscator widget-secure.js --output widget.min.js
```

#### Nivel Avanzado:
```bash
javascript-obfuscator widget-secure.js \
  --output widget.min.js \
  --compact true \
  --control-flow-flattening true \
  --control-flow-flattening-threshold 0.75 \
  --dead-code-injection true \
  --dead-code-injection-threshold 0.4 \
  --string-array true \
  --string-array-encoding 'base64' \
  --string-array-threshold 0.75 \
  --unicode-escape-sequence true
```

**⚠️ Nota**: La ofuscación NO es encriptación. Solo dificulta (no impide) la lectura.

### 2. **Protección contra Bots**

#### Implementar CAPTCHA (opcional):
```javascript
// En widget-secure.js, antes de enviar primer mensaje
if (!hasCaptchaPassed) {
    showCaptcha(); // Usar Google reCAPTCHA o hCaptcha
}
```

#### Implementar Honeypot:
```javascript
// En el HTML, campo invisible para bots
<input type="text" name="website" style="display:none" />

// En el servidor, rechazar si está lleno
if (req.body.website) {
    return res.status(400).json({ error: 'Bot detectado' });
}
```

### 3. **Fingerprinting del Cliente**

```javascript
// Generar huella única del navegador
async function getFingerprint() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('fingerprint', 2, 2);
    
    return canvas.toDataURL().slice(-50);
}

// Enviar en cada petición
headers: {
    'X-Fingerprint': await getFingerprint()
}
```

### 4. **Logging y Monitoreo**

```javascript
// Usar Winston para logs profesionales
npm install winston

const winston = require('winston');
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.json(),
    transports: [
        new winston.transports.File({ filename: 'error.log', level: 'error' }),
        new winston.transports.File({ filename: 'combined.log' })
    ]
});

// Loguear eventos sospechosos
logger.warn('Intento de acceso desde dominio no autorizado', {
    ip: req.ip,
    origin: req.headers.origin,
    timestamp: new Date()
});
```

---

## 📊 Comparación: Antes vs Después

| Característica | Versión Original | Versión Segura |
|----------------|------------------|----------------|
| API Key | Expuesta en HTML | Oculta, solo en servidor |
| Autenticación | Estática | Tokens dinámicos temporales |
| Rate Limiting | ❌ No | ✅ Sí (configurable) |
| Validación Dominio | ❌ No | ✅ Whitelist |
| Sanitización | ❌ No | ✅ Sí |
| Verificación IP | ❌ No | ✅ Sí |
| Sesiones | ❌ No | ✅ Con expiración |
| Headers Seguridad | ❌ No | ✅ Sí |
| Logs | Básicos | Detallados con niveles |

---

## 🚨 Limitaciones y Advertencias

### ⚠️ La Ofuscación NO es Seguridad Total

1. **El código puede ser desofuscado**: Herramientas como [de4js](https://lelinhtinh.github.io/de4js/) pueden revertir parcialmente la ofuscación.

2. **La API Key sigue siendo necesaria**: Aunque oculta en el servidor, un atacante puede:
   - Abrir DevTools y ver las peticiones
   - Copiar el sessionToken activo
   - Hacer peticiones manuales

3. **Protección Real**: 
   - ✅ Rate limiting (evita abuso masivo)
   - ✅ Validación de dominio (limita de dónde se puede usar)
   - ✅ Tokens temporales (limita el tiempo de uso)
   - ❌ NO puedes evitar que alguien use manualmente tu API

### 💡 Recomendaciones Finales

**Para máxima seguridad:**

1. **Implementa autenticación de usuarios**: Que cada usuario del sitio tenga su propia sesión
2. **Usa HTTPS siempre**: Para evitar interceptación de tokens
3. **Monitorea patrones anómalos**: Detecta comportamiento automatizado
4. **Limita funcionalidad en widget público**: Las acciones sensibles requieren login
5. **Considera un WAF**: (Web Application Firewall) como Cloudflare

**Recuerda**: 
> Si algo se ejecuta en el navegador del cliente, puede ser inspeccionado. 
> La verdadera seguridad está en el servidor.

---

## 📚 Próximos Pasos

1. ✅ Probar localmente con `server-secure.js`
2. ✅ Configurar dominios permitidos
3. ✅ Integrar con tu API de n8n
4. ✅ Implementar Redis para sesiones (producción)
5. ✅ Configurar HTTPS con certificado SSL
6. ✅ Añadir monitoreo y alertas
7. ✅ Ofuscar código antes de deploy
8. ✅ Configurar backup de logs

---

## 🆘 Soporte

Si encuentras problemas o tienes preguntas:

1. Revisa los logs del servidor (`console.log`)
2. Verifica la consola del navegador (F12)
3. Comprueba que los dominios estén en la whitelist
4. Verifica que el puerto 3000 esté disponible

---

**¡Tu widget ahora está mucho más seguro! 🎉**
