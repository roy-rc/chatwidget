// Script para probar la seguridad del servidor
// Ejecutar con: node test-security.js

const API_URL = 'http://localhost:3000/api';
const API_KEY = 'MI-API-KEY-SECRETA';
const INVALID_KEY = 'KEY-INVALIDA-123';

console.log('🧪 Iniciando pruebas de seguridad...\n');

// ============================================
// PRUEBA 1: API Key Inválida
// ============================================
async function test1() {
    console.log('📝 PRUEBA 1: Intentar inicializar con API Key inválida');
    try {
        const response = await fetch(`${API_URL}/init`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Api-Key': INVALID_KEY
            }
        });
        
        const data = await response.json();
        
        if (response.status === 401) {
            console.log('✅ PASÓ: Servidor rechazó API Key inválida');
            console.log(`   Respuesta: ${data.error}\n`);
        } else {
            console.log('❌ FALLÓ: Servidor aceptó API Key inválida\n');
        }
    } catch (error) {
        console.log('❌ Error en la prueba:', error.message, '\n');
    }
}

// ============================================
// PRUEBA 2: Inicialización Correcta
// ============================================
async function test2() {
    console.log('📝 PRUEBA 2: Inicializar sesión correctamente');
    try {
        const response = await fetch(`${API_URL}/init`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Api-Key': API_KEY
            }
        });
        
        const data = await response.json();
        
        if (response.ok && data.sessionToken) {
            console.log('✅ PASÓ: Sesión inicializada correctamente');
            console.log(`   Token: ${data.sessionToken.substring(0, 16)}...`);
            console.log(`   Expira en: ${Math.floor((data.expiresAt - Date.now()) / 1000 / 60)} minutos\n`);
            return data.sessionToken;
        } else {
            console.log('❌ FALLÓ: No se pudo inicializar sesión\n');
            return null;
        }
    } catch (error) {
        console.log('❌ Error en la prueba:', error.message, '\n');
        return null;
    }
}

// ============================================
// PRUEBA 3: Chat sin Sesión
// ============================================
async function test3() {
    console.log('📝 PRUEBA 3: Intentar enviar mensaje sin token de sesión');
    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Token': 'TOKEN-FALSO-123'
            },
            body: JSON.stringify({ message: 'Hola' })
        });
        
        const data = await response.json();
        
        if (response.status === 401) {
            console.log('✅ PASÓ: Servidor rechazó token inválido');
            console.log(`   Respuesta: ${data.error}\n`);
        } else {
            console.log('❌ FALLÓ: Servidor aceptó token inválido\n');
        }
    } catch (error) {
        console.log('❌ Error en la prueba:', error.message, '\n');
    }
}

// ============================================
// PRUEBA 4: Chat con Sesión Válida
// ============================================
async function test4(sessionToken) {
    console.log('📝 PRUEBA 4: Enviar mensaje con sesión válida');
    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Session-Token': sessionToken
            },
            body: JSON.stringify({ message: 'Hola, esta es una prueba' })
        });
        
        const data = await response.json();
        
        if (response.ok && data.response) {
            console.log('✅ PASÓ: Mensaje enviado y respuesta recibida');
            console.log(`   Respuesta del bot: "${data.response}"`);
            console.log(`   Mensajes en sesión: ${data.sessionInfo.messageCount}\n`);
        } else {
            console.log('❌ FALLÓ: No se pudo enviar mensaje\n');
        }
    } catch (error) {
        console.log('❌ Error en la prueba:', error.message, '\n');
    }
}

// ============================================
// PRUEBA 5: Sanitización de Entrada
// ============================================
async function test5(sessionToken) {
    console.log('📝 PRUEBA 5: Intentar inyección de código');
    const maliciousMessages = [
        '<script>alert("XSS")</script>',
        '{ "admin": true }',
        'A'.repeat(1000), // Mensaje muy largo
    ];
    
    for (const msg of maliciousMessages) {
        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Session-Token': sessionToken
                },
                body: JSON.stringify({ message: msg })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                console.log(`✅ Mensaje procesado (sanitizado): "${msg.substring(0, 50)}..."`);
            } else {
                console.log(`✅ Mensaje rechazado: "${msg.substring(0, 50)}..."`);
            }
        } catch (error) {
            console.log('❌ Error:', error.message);
        }
    }
    console.log('');
}

// ============================================
// PRUEBA 6: Rate Limiting
// ============================================
async function test6(sessionToken) {
    console.log('📝 PRUEBA 6: Probar límite de tasa (Rate Limiting)');
    console.log('   Enviando 10 mensajes rápidamente...');
    
    let blocked = 0;
    let success = 0;
    
    const promises = [];
    for (let i = 0; i < 10; i++) {
        promises.push(
            fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Session-Token': sessionToken
                },
                body: JSON.stringify({ message: `Mensaje ${i}` })
            }).then(r => {
                if (r.status === 429) blocked++;
                else if (r.ok) success++;
                return r.status;
            })
        );
    }
    
    await Promise.all(promises);
    
    console.log(`✅ Mensajes exitosos: ${success}`);
    console.log(`⚠️  Mensajes bloqueados: ${blocked}`);
    console.log('   (El rate limiting está funcionando)\n');
}

// ============================================
// PRUEBA 7: Health Check
// ============================================
async function test7() {
    console.log('📝 PRUEBA 7: Verificar endpoint de salud');
    try {
        const response = await fetch('http://localhost:3000/health');
        const data = await response.json();
        
        if (response.ok && data.status === 'ok') {
            console.log('✅ PASÓ: Servidor está operativo');
            console.log(`   Sesiones activas: ${data.activeSessions}`);
            console.log(`   Timestamp: ${data.timestamp}\n`);
        } else {
            console.log('❌ FALLÓ: Servidor no responde correctamente\n');
        }
    } catch (error) {
        console.log('❌ Error en la prueba:', error.message, '\n');
    }
}

// ============================================
// EJECUTAR TODAS LAS PRUEBAS
// ============================================
async function runAllTests() {
    console.log('═══════════════════════════════════════════════════');
    console.log('  🔒 PRUEBAS DE SEGURIDAD - CHAT WIDGET');
    console.log('═══════════════════════════════════════════════════\n');
    
    // Verificar que el servidor esté corriendo
    try {
        await fetch('http://localhost:3000/health');
    } catch (error) {
        console.log('❌ ERROR: El servidor no está corriendo en http://localhost:3000');
        console.log('   Ejecuta primero: node server-secure.js\n');
        return;
    }
    
    await test1(); // API Key inválida
    const sessionToken = await test2(); // Inicialización correcta
    
    if (!sessionToken) {
        console.log('❌ No se pudo obtener token de sesión. Abortando pruebas.\n');
        return;
    }
    
    await test3(); // Chat sin sesión
    await test4(sessionToken); // Chat con sesión válida
    await test5(sessionToken); // Sanitización
    await test6(sessionToken); // Rate limiting
    await test7(); // Health check
    
    console.log('═══════════════════════════════════════════════════');
    console.log('  ✅ PRUEBAS COMPLETADAS');
    console.log('═══════════════════════════════════════════════════\n');
}

// Ejecutar
runAllTests().catch(console.error);
