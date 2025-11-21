(function() {
    'use strict';
    
    // ============================================
    // 🔐 CONFIGURACIÓN SEGURA
    // ============================================
    
    const scriptTag = document.currentScript || document.querySelector('script[src*="widget"]');
    const API_KEY = scriptTag.getAttribute('data-api-key');
    const API_BASE_URL = scriptTag.getAttribute('data-api-url') || 'http://localhost:3000/api';
    
    if (!API_KEY) {
        console.error('[ChatWidget] API Key no encontrada');
        return;
    }
    
    // Estado de la sesión
    let sessionToken = null;
    let sessionExpiry = null;
    let messageQueue = [];
    let isInitialized = false;
    let isSending = false;
    
    // ============================================
    // 🎨 ESTILOS CSS
    // ============================================
    
    const styles = `
        .cw-hidden { display: none !important; }
        .cw-container {
            position: fixed; bottom: 20px; right: 20px; z-index: 9999;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }
        .cw-bubble {
            width: 60px; height: 60px; border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
            cursor: pointer; display: flex; justify-content: center; align-items: center;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
        }
        .cw-bubble:hover { 
            transform: scale(1.05); 
            box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6); 
        }
        .cw-bubble.cw-pulse::after {
            content: ''; position: absolute; width: 100%; height: 100%;
            border-radius: 50%; border: 2px solid #667eea;
            animation: cw-pulse 2s ease-out infinite;
        }
        @keyframes cw-pulse {
            0% { transform: scale(1); opacity: 1; }
            100% { transform: scale(1.4); opacity: 0; }
        }
        .cw-icon { width: 28px; height: 28px; fill: white; }
        
        .cw-window {
            width: 380px; height: 550px; max-height: 85vh;
            background: white; border-radius: 16px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            display: flex; flex-direction: column; overflow: hidden;
            position: absolute; bottom: 80px; right: 0;
            transform-origin: bottom right;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            opacity: 0; transform: scale(0.8) translateY(20px); pointer-events: none;
        }
        .cw-window.cw-active { 
            opacity: 1; transform: scale(1) translateY(0); pointer-events: all; 
        }
        
        .cw-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white; padding: 18px 20px; font-weight: 600; font-size: 16px;
            display: flex; justify-content: space-between; align-items: center;
            box-shadow: 0 2px 10px rgba(102, 126, 234, 0.3);
        }
        .cw-header-info { display: flex; align-items: center; gap: 10px; }
        .cw-status-dot {
            width: 8px; height: 8px; border-radius: 50%;
            background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.8);
        }
        .cw-close {
            cursor: pointer; width: 32px; height: 32px;
            display: flex; align-items: center; justify-content: center;
            border-radius: 50%; transition: background 0.2s;
            border: none; background: transparent; padding: 0;
        }
        .cw-close:hover { background: rgba(255, 255, 255, 0.2); }
        .cw-close-icon { width: 20px; height: 20px; fill: white; }
        
        .cw-messages {
            flex: 1; padding: 20px; overflow-y: auto; background: #f9fafb;
            display: flex; flex-direction: column; gap: 12px;
        }
        .cw-messages::-webkit-scrollbar { width: 6px; }
        .cw-messages::-webkit-scrollbar-track { background: transparent; }
        .cw-messages::-webkit-scrollbar-thumb { 
            background: #cbd5e1; border-radius: 3px; 
        }
        
        .cw-msg {
            max-width: 80%; padding: 10px 14px; border-radius: 12px;
            font-size: 14px; line-height: 1.5; word-wrap: break-word;
            animation: cw-fadeIn 0.3s ease-out;
        }
        @keyframes cw-fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .cw-msg-user {
            align-self: flex-end;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white; border-bottom-right-radius: 4px;
            box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
        }
        .cw-msg-bot {
            align-self: flex-start; background: white;
            color: #1f2937; border-bottom-left-radius: 4px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
            border: 1px solid #e5e7eb;
        }
        .cw-msg-error {
            align-self: center; background: #fee2e2; color: #991b1b;
            border: 1px solid #fecaca; font-size: 13px;
            text-align: center; max-width: 90%;
        }
        
        .cw-typing {
            align-self: flex-start; background: white;
            padding: 14px 18px; border-radius: 12px;
            border-bottom-left-radius: 4px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
            border: 1px solid #e5e7eb;
        }
        .cw-typing-dots { display: flex; gap: 4px; }
        .cw-typing-dot {
            width: 8px; height: 8px; border-radius: 50%;
            background: #9ca3af;
            animation: cw-bounce 1.4s infinite ease-in-out;
        }
        .cw-typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .cw-typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes cw-bounce {
            0%, 80%, 100% { transform: translateY(0); }
            40% { transform: translateY(-8px); }
        }
        
        .cw-input-area {
            padding: 16px; border-top: 1px solid #e5e7eb;
            display: flex; gap: 10px; background: white;
        }
        .cw-input {
            flex: 1; border: 2px solid #e5e7eb; border-radius: 24px;
            padding: 10px 16px; outline: none; font-size: 14px;
            transition: border-color 0.2s;
        }
        .cw-input:focus { border-color: #667eea; }
        .cw-input:disabled { background: #f3f4f6; cursor: not-allowed; }
        
        .cw-send-btn {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white; border: none; border-radius: 50%;
            width: 42px; height: 42px; min-width: 42px;
            cursor: pointer; display: flex; justify-content: center; align-items: center;
            transition: all 0.2s; box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
        }
        .cw-send-btn:hover:not(:disabled) {
            transform: scale(1.05);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.5);
        }
        .cw-send-btn:disabled {
            opacity: 0.5; cursor: not-allowed; transform: none;
        }
        
        .cw-powered {
            text-align: center; padding: 8px; font-size: 11px;
            color: #9ca3af; background: #f9fafb;
            border-top: 1px solid #f3f4f6;
        }
    `;
    
    const styleSheet = document.createElement('style');
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);
    
    // ============================================
    // 🏗️ ESTRUCTURA HTML
    // ============================================
    
    const container = document.createElement('div');
    container.className = 'cw-container';
    container.innerHTML = `
        <div class="cw-window" id="cw-window">
            <div class="cw-header">
                <div class="cw-header-info">
                    <div class="cw-status-dot"></div>
                    <span>Asistente Virtual</span>
                </div>
                <button class="cw-close" id="cw-close" title="Cerrar chat">
                    <svg class="cw-close-icon" viewBox="0 0 24 24">
                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                    </svg>
                </button>
            </div>
            <div class="cw-messages" id="cw-messages">
                <div class="cw-msg cw-msg-bot">👋 ¡Hola! ¿En qué puedo ayudarte hoy?</div>
            </div>
            <div class="cw-input-area">
                <input 
                    type="text" 
                    class="cw-input" 
                    id="cw-input" 
                    placeholder="Escribe tu mensaje..."
                    maxlength="500"
                    autocomplete="off"
                />
                <button class="cw-send-btn" id="cw-send" title="Enviar mensaje">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="white">
                        <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
                    </svg>
                </button>
            </div>
            <div class="cw-powered">🔒 Conexión segura</div>
        </div>
        <div class="cw-bubble cw-pulse" id="cw-bubble">
            <svg class="cw-icon" viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"></path>
            </svg>
        </div>
    `;
    document.body.appendChild(container);
    
    // ============================================
    // 📡 FUNCIONES DE API
    // ============================================
    
    // Inicializar sesión con el servidor
    async function initializeSession() {
        try {
            const response = await fetch(`${API_BASE_URL}/init`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Api-Key': API_KEY
                }
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Error de autenticación');
            }
            
            const data = await response.json();
            sessionToken = data.sessionToken;
            sessionExpiry = data.expiresAt;
            isInitialized = true;
            
            console.log('[ChatWidget] Sesión inicializada correctamente');
            
            // Procesar mensajes en cola si los hay
            while (messageQueue.length > 0) {
                const queuedMessage = messageQueue.shift();
                await sendMessageToServer(queuedMessage);
            }
            
            return true;
        } catch (error) {
            console.error('[ChatWidget] Error al inicializar sesión:', error);
            addMessage('❌ Error de conexión. Por favor, recarga la página.', 'error');
            return false;
        }
    }
    
    // Verificar si la sesión sigue válida
    function isSessionValid() {
        if (!sessionToken || !sessionExpiry) return false;
        return Date.now() < sessionExpiry;
    }
    
    // Renovar sesión si está por expirar
    async function renewSessionIfNeeded() {
        if (!sessionToken) return;
        
        const timeLeft = sessionExpiry - Date.now();
        const tenMinutes = 10 * 60 * 1000;
        
        if (timeLeft < tenMinutes && timeLeft > 0) {
            try {
                const response = await fetch(`${API_BASE_URL}/refresh`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Session-Token': sessionToken
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    sessionExpiry = data.expiresAt;
                    console.log('[ChatWidget] Sesión renovada');
                }
            } catch (error) {
                console.warn('[ChatWidget] Error al renovar sesión:', error);
            }
        }
    }
    
    // Enviar mensaje al servidor
    async function sendMessageToServer(text) {
        if (!isSessionValid()) {
            messageQueue.push(text);
            await initializeSession();
            return;
        }
        
        showTypingIndicator();
        
        try {
            const response = await fetch(`${API_BASE_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Session-Token': sessionToken
                },
                body: JSON.stringify({ message: text })
            });
            
            removeTypingIndicator();
            
            if (response.status === 401) {
                // Sesión expirada, reinicializar
                sessionToken = null;
                messageQueue.push(text);
                await initializeSession();
                return;
            }
            
            if (response.status === 429) {
                addMessage('⏱️ Has enviado demasiados mensajes. Por favor, espera un momento.', 'error');
                return;
            }
            
            if (!response.ok) {
                throw new Error('Error en la respuesta del servidor');
            }
            
            const data = await response.json();
            
            if (data.response) {
                addMessage(data.response, 'bot');
            }
            
            // Renovar sesión si es necesario
            await renewSessionIfNeeded();
            
        } catch (error) {
            removeTypingIndicator();
            console.error('[ChatWidget] Error:', error);
            addMessage('❌ No pude conectar con el servidor. Intenta de nuevo.', 'error');
        }
    }
    
    // ============================================
    // 🎯 FUNCIONES DE UI
    // ============================================
    
    const bubble = document.getElementById('cw-bubble');
    const windowEl = document.getElementById('cw-window');
    const input = document.getElementById('cw-input');
    const sendBtn = document.getElementById('cw-send');
    const messagesDiv = document.getElementById('cw-messages');
    const closeBtn = document.getElementById('cw-close');
    
    function toggleChat() {
        const isOpening = !windowEl.classList.contains('cw-active');
        windowEl.classList.toggle('cw-active');
        bubble.classList.remove('cw-pulse');
        
        if (isOpening) {
            input.focus();
            // Inicializar sesión si no está inicializada
            if (!isInitialized) {
                initializeSession();
            }
        }
    }
    
    function addMessage(text, sender) {
        const div = document.createElement('div');
        div.className = `cw-msg cw-msg-${sender}`;
        div.textContent = text;
        messagesDiv.appendChild(div);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
    
    function showTypingIndicator() {
        const existing = document.getElementById('cw-typing');
        if (existing) return;
        
        const typing = document.createElement('div');
        typing.id = 'cw-typing';
        typing.className = 'cw-typing';
        typing.innerHTML = `
            <div class="cw-typing-dots">
                <div class="cw-typing-dot"></div>
                <div class="cw-typing-dot"></div>
                <div class="cw-typing-dot"></div>
            </div>
        `;
        messagesDiv.appendChild(typing);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
    
    function removeTypingIndicator() {
        const typing = document.getElementById('cw-typing');
        if (typing) typing.remove();
    }
    
    async function handleSend() {
        const text = input.value.trim();
        if (!text || isSending) return;
        
        // Validación básica en el cliente
        if (text.length > 500) {
            addMessage('❌ El mensaje es demasiado largo (máximo 500 caracteres).', 'error');
            return;
        }
        
        isSending = true;
        input.disabled = true;
        sendBtn.disabled = true;
        
        addMessage(text, 'user');
        input.value = '';
        
        await sendMessageToServer(text);
        
        isSending = false;
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
    }
    
    // ============================================
    // 📌 EVENT LISTENERS
    // ============================================
    
    bubble.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);
    sendBtn.addEventListener('click', handleSend);
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });
    
    // Detectar cuando el usuario sale de la página
    window.addEventListener('beforeunload', () => {
        // Aquí podrías guardar el estado en localStorage si quieres
        console.log('[ChatWidget] Limpiando sesión...');
    });
    
    // Auto-renovar sesión cada 5 minutos si el chat está activo
    setInterval(() => {
        if (isInitialized && windowEl.classList.contains('cw-active')) {
            renewSessionIfNeeded();
        }
    }, 5 * 60 * 1000);
    
    console.log('[ChatWidget] Widget cargado correctamente ✅');
    
})();
