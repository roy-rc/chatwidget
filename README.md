# 🤖 Chat Widget Seguro

Un widget de chat embebible con características avanzadas de seguridad, perfecto para integrar chatbots en sitios web.

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![Node](https://img.shields.io/badge/node-%3E%3D14.0.0-green)
![License](https://img.shields.io/badge/license-ISC-orange)

---

## ✨ Características

### 🔒 Seguridad
- ✅ Autenticación por tokens de sesión (no API keys expuestas)
- ✅ Rate limiting configurable por cliente
- ✅ Validación de dominio (whitelist de orígenes)
- ✅ Sanitización de entrada (prevención de XSS/injection)
- ✅ Verificación de IP del cliente
- ✅ Headers de seguridad HTTP
- ✅ Tokens temporales con expiración automática
- ✅ Renovación automática de sesión

### 🎨 UI/UX
- 💬 Interfaz moderna y responsive
- ✨ Animaciones suaves
- 📱 Optimizado para móviles
- 🎯 Indicador de escritura
- 🔄 Manejo automático de reconexión

### ⚡ Performance
- 📦 Ligero (~15KB sin comprimir)
- 🚀 Carga asíncrona
- 💾 Sin dependencias externas en el cliente
- ⚙️ Fácil integración (1 línea de código)

---

## 🚀 Inicio Rápido

### 1. Instalación

```bash
# Clonar o copiar los archivos
cd chatwidget

# Instalar dependencias
npm install
```

### 2. Configurar Variables de Entorno

El proyecto ya incluye un archivo `.env` configurado para desarrollo local. Si necesitas personalizarlo:

```bash
# El archivo .env ya existe con esta configuración:
NODE_ENV=development
PORT=3000
ALLOWED_DOMAINS=http://localhost,http://127.0.0.1,file://
API_KEY_DEMO=MI-API-KEY-SECRETA
RATE_LIMIT_INIT=10
RATE_LIMIT_MESSAGES=100
SESSION_DURATION=3600000
```

**Para producción:** Edita `.env` y cambia los valores según tus necesidades.

### 3. Ejecutar el Proyecto Localmente

Abre **2 terminales** en la carpeta del proyecto:

**Terminal 1 - Servidor Backend (puerto 3000):**
```bash
npm start
```

**Terminal 2 - Servidor Frontend (puerto 3001):**
```bash
npm run serve
```

Luego abre en tu navegador: **http://localhost:3001/index.html**

### Comandos Disponibles

```bash
npm start              # Inicia el servidor backend (puerto 3000)
npm run serve          # Inicia servidor estático (puerto 3001)
npm test               # Ejecuta pruebas de seguridad
```

### 4. Integrar en tu Sitio Web

```html
<!DOCTYPE html>
<html>
<head>
    <title>Mi Sitio</title>
</head>
<body>
    <h1>Contenido de tu página</h1>
    
    <!-- Widget de Chat - Una sola línea -->
    <script 
        src="https://domain.com/widget-secure.js" 
        data-api-key="TU-API-KEY"
        data-api-url="https://web-api.com/api">
    </script>
</body>
</html>
```

---

## 📁 Estructura del Proyecto

```
chatwidget/
├── server-secure.js           # Servidor con seguridad ⭐
├── widget-secure.js           # Widget con seguridad ⭐
├── index.html          # Demo con seguridad ⭐
├── test-security.js           # Suite de pruebas de seguridad
├── SECURITY.md                # Guía completa de seguridad
├── .env.example               # Ejemplo de variables de entorno
├── .gitignore                 # Archivos a ignorar
├── package.json               # Dependencias
└── README.md                  # Este archivo
```

**⭐ = Archivos recomendados para producción**

---

## 🔧 Configuración Avanzada

### Variables de Entorno

El proyecto usa un archivo `.env` para gestionar la configuración. Todas las variables están documentadas:

| Variable | Descripción | Default |
|----------|-------------|---------|
| `NODE_ENV` | Entorno (development/production) | `development` |
| `PORT` | Puerto del servidor backend | `3000` |
| `ALLOWED_DOMAINS` | Dominios permitidos (separados por comas) | `http://localhost,http://127.0.0.1,file://` |
| `API_KEY_DEMO` | API Key para desarrollo | `MI-API-KEY-SECRETA` |
| `RATE_LIMIT_INIT` | Límite de inicializaciones por hora/IP | `10` |
| `RATE_LIMIT_MESSAGES` | Límite de mensajes por hora/sesión | `100` |
| `SESSION_DURATION` | Duración de sesión en ms (3600000 = 1 hora) | `3600000` |

**Ejemplo para producción:**

```env
NODE_ENV=production
PORT=3000
ALLOWED_DOMAINS=https://ejemplo.com,https://www.ejemplo.com
API_KEY_DEMO=TU-NUEVA-API-KEY-SEGURA
RATE_LIMIT_MESSAGES=200
N8N_WEBHOOK_URL=https://tu-n8n.com/webhook/chat
N8N_API_TOKEN=tu_token_secreto
```

### Agregar Múltiples API Keys

Para agregar más clientes, edita `server-secure.js`:

```javascript
const VALID_API_KEYS = {
    [process.env.API_KEY_DEMO]: {
        name: 'Cliente Demo',
        allowedDomains: ALLOWED_DOMAINS,
        rateLimit: parseInt(process.env.RATE_LIMIT_MESSAGES) || 100
    },
    'CLIENTE-PRODUCCION-KEY': {
        name: 'Cliente Empresa A',
        allowedDomains: ['https://empresa-a.com'],
        rateLimit: 200
    }
};
```

---

## 🧪 Pruebas de Seguridad

### Ejecutar Suite de Pruebas

```bash
# 1. Iniciar el servidor (en una terminal)
node server-secure.js

# 2. Ejecutar pruebas (en otra terminal)
node test-security.js
```

Verás resultados como:

```
🧪 Iniciando pruebas de seguridad...

📝 PRUEBA 1: Intentar inicializar con API Key inválida
✅ PASÓ: Servidor rechazó API Key inválida

📝 PRUEBA 2: Inicializar sesión correctamente
✅ PASÓ: Sesión inicializada correctamente

... etc
```

### Pruebas que se Ejecutan

1. ✅ Rechazo de API Key inválida
2. ✅ Inicialización correcta de sesión
3. ✅ Rechazo de tokens falsos
4. ✅ Envío de mensajes válidos
5. ✅ Sanitización de entrada maliciosa
6. ✅ Rate limiting funcional
7. ✅ Health check del servidor

---

## 🔗 Integración con n8n

### Paso 1: Crear Webhook en n8n

1. En n8n, crea un nuevo workflow
2. Añade un nodo "Webhook"
3. Configura:
   - **Method**: POST
   - **Path**: /chat
   - **Authentication**: Header Auth (Bearer Token)

### Paso 2: Configurar Servidor

En `server-secure.js`, reemplaza la sección "LÓGICA DE RESPUESTA" (línea ~195):

```javascript
// ============================================
// 🤖 INTEGRACIÓN CON N8N
// ============================================

try {
    const n8nResponse = await fetch(process.env.N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.N8N_API_TOKEN}`
        },
        body: JSON.stringify({
            message: sanitizedMessage,
            sessionId: sessionToken,
            userId: session.ip,
            metadata: {
                messageCount: session.messageCount,
                timestamp: Date.now()
            }
        })
    });

    if (!n8nResponse.ok) {
        throw new Error('Error en n8n');
    }

    const n8nData = await n8nResponse.json();
    reply = n8nData.response || n8nData.output || "Respuesta no disponible";

} catch (error) {
    console.error('Error llamando a n8n:', error);
    reply = "Lo siento, hay un problema temporal. Intenta de nuevo.";
}
```

### Paso 3: Configurar .env

```env
N8N_WEBHOOK_URL=https://tu-instancia.n8n.cloud/webhook/abc123
N8N_API_TOKEN=tu_token_secreto_de_n8n
```

---

## 🛡️ Ofuscación del Código

### ¿Por qué Ofuscar?

Aunque el código JavaScript siempre es visible en el navegador, la ofuscación:
- ✅ Dificulta la lectura y copia del código
- ✅ Hace más complejo el análisis de lógica
- ✅ Añade una capa extra de protección
- ⚠️ NO es encriptación ni seguridad total

### Método 1: NPM Script

```bash
npm run build
```

### Método 2: Manual

```bash
# Instalar ofuscador
npm install -g javascript-obfuscator

# Ofuscación básica
javascript-obfuscator widget-secure.js --output widget.min.js

# Ofuscación avanzada
javascript-obfuscator widget-secure.js \
  --output widget.min.js \
  --compact true \
  --control-flow-flattening true \
  --dead-code-injection true \
  --string-array true \
  --string-array-encoding 'base64'
```

### Comparación de Tamaños

| Archivo | Tamaño | Legible |
|---------|--------|---------|
| widget-secure.js | ~15 KB | ✅ Sí |
| widget.min.js (básico) | ~12 KB | ⚠️ Difícil |
| widget.min.js (avanzado) | ~18 KB | ❌ Muy difícil |

---

## 🚨 Limitaciones y Consideraciones

### ⚠️ Lo que la Seguridad NO Puede Prevenir

1. **Inspección de código**: Cualquiera puede ver el código JavaScript
2. **Copia de tokens activos**: Durante una sesión, el token es visible en DevTools
3. **Uso manual de API**: Un usuario técnico puede hacer peticiones directas

### ✅ Lo que SÍ Previene

1. **Uso masivo no autorizado**: Rate limiting detiene bots
2. **Acceso desde dominios no permitidos**: Whitelist de CORS
3. **Abuso de API key**: Tokens temporales limitan tiempo de uso
4. **Injection attacks**: Sanitización de entrada
5. **Robo de tokens**: Verificación de IP

### 💡 Mejores Prácticas

- ✅ Usa HTTPS siempre en producción
- ✅ Monitorea logs regularmente
- ✅ Implementa autenticación de usuarios para funciones sensibles
- ✅ Considera un WAF (Web Application Firewall)
- ✅ Mantén actualizadas las dependencias

---

## 📊 Monitoreo y Logs

### Logs Generados

El servidor genera logs detallados:

```
🔍 Intento de inicialización desde: https://ejemplo.com (IP: 192.168.1.1)
✅ Sesión creada: a3b5c7d9...
📩 Mensaje recibido de IP: 192.168.1.1
💬 Mensaje: "Hola, necesito ayuda"
📊 Mensajes en esta sesión: 3
⚠️ Rate limit excedido para IP: 192.168.1.50
❌ Origen bloqueado: https://sitio-malicioso.com
```

### Implementar Logging Profesional

```bash
npm install winston
```

```javascript
const winston = require('winston');

const logger = winston.createLogger({
    level: 'info',
    format: winston.format.json(),
    transports: [
        new winston.transports.File({ filename: 'error.log', level: 'error' }),
        new winston.transports.File({ filename: 'combined.log' })
    ]
});
```

---

## 🔄 Actualizar a Producción

### Checklist de Deploy

- [ ] Cambiar `NODE_ENV=production` en `.env`
- [ ] Actualizar `ALLOWED_DOMAINS` con dominios reales
- [ ] Generar API keys únicas por cliente
- [ ] Ofuscar widget: `npm run build`
- [ ] Configurar HTTPS
- [ ] Implementar Redis para sesiones (opcional)
- [ ] Configurar monitoreo de logs
- [ ] Probar desde dominios permitidos
- [ ] Configurar backup de datos

### Usar Redis para Sesiones (Escalabilidad)

```bash
npm install redis
```

```javascript
const redis = require('redis');
const client = redis.createClient({
    url: process.env.REDIS_URL
});

await client.connect();

// Guardar sesión
await client.setEx(
    `session:${sessionToken}`, 
    3600, 
    JSON.stringify(session)
);

// Obtener sesión
const sessionData = await client.get(`session:${sessionToken}`);
```

---

## 🆘 Solución de Problemas

### El widget no aparece

1. ✅ Verifica que el servidor esté corriendo
2. ✅ Abre DevTools Console (F12) y busca errores
3. ✅ Confirma que la ruta del script sea correcta
4. ✅ Revisa que el dominio esté en `ALLOWED_DOMAINS`

### Error de CORS

```
❌ Origen bloqueado por CORS
```

**Solución**: Añade tu dominio a `ALLOWED_DOMAINS` en `server-secure.js`

### Sesión expirada constantemente

```
❌ Sesión inválida o expirada
```

**Solución**: 
- El token expira en 1 hora por defecto
- Se renueva automáticamente
- Si persiste, revisa la consola del navegador

### Rate limit alcanzado

```
⏱️ Demasiadas peticiones
```

**Solución**: Espera unos minutos o ajusta `rateLimit` en la configuración de API key

---

## 📚 Recursos Adicionales

- 📖 [SECURITY.md](./SECURITY.md) - Guía completa de seguridad
- 🧪 [test-security.js](./test-security.js) - Suite de pruebas
- ⚙️ [.env.example](./.env.example) - Configuración de ejemplo

---

## 🤝 Contribuir

¿Encontraste un bug o tienes una mejora? ¡Contribuye!

1. Fork el proyecto
2. Crea una rama: `git checkout -b feature/mejora`
3. Commit: `git commit -m 'Añade mejora X'`
4. Push: `git push origin feature/mejora`
5. Abre un Pull Request

---

## 📄 Licencia

ISC License - Libre para uso personal y comercial

---

## 💼 Soporte

Para preguntas o problemas:

1. Revisa la [Guía de Seguridad](./SECURITY.md)
2. Ejecuta las [Pruebas de Seguridad](./test-security.js)
3. Revisa los logs del servidor
4. Inspecciona la consola del navegador (F12)

---

**🎉 ¡Listo! Tu chat widget está protegido y listo para producción.**

---

<div align="center">
  
**Hecho con ❤️ para desarrolladores que valoran la seguridad**

[⬆️ Volver arriba](#-chat-widget-seguro)

</div>
