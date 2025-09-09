// Smooth Scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelector(this.getAttribute('href')).scrollIntoView({
            behavior: 'smooth'
        });
    });
});

// Header Scroll Effect
const header = document.getElementById('site-header');
if (header) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('bg-black/70', 'border-gray-900');
        } else {
            header.classList.remove('bg-black/70', 'border-gray-900');
        }
    });
}

// Mobile Navigation Toggle
const navToggle = document.getElementById('nav-toggle');
const mobilePanel = document.getElementById('mobile-panel');
if (navToggle && mobilePanel) {
    navToggle.addEventListener('click', () => {
        mobilePanel.classList.toggle('translate-x-full');
        navToggle.querySelector('.lucide-menu').classList.toggle('hidden');
        navToggle.querySelector('.lucide-x').classList.toggle('hidden');
    });

    mobilePanel.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            mobilePanel.classList.add('translate-x-full');
            navToggle.querySelector('.lucide-menu').classList.remove('hidden');
            navToggle.querySelector('.lucide-x').classList.add('hidden');
        });
    });
}

// Scroll Progress
window.addEventListener('scroll', () => {
    const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (scrollTop / scrollHeight) * 100;
    document.getElementById('scroll-progress').style.width = scrolled + '%';
});

// Chatbot Functionality
let currentBot = '';
let currentAvatar = '';
let recognition = null;
let synthesis = window.speechSynthesis;
let conversationContext = [];
let isPremium = false;
let challengeCount = 0; // Reset para pruebas
const maxFreeChallenges = 5;
let userSkills = { creatividad: 3, pensamiento: 'Medio', ia: 3, emprendimiento: 3 };
let userName = '';
let lastMessageTime = 0;

function openChatbot(bot) {
    const modal = document.getElementById('chatbot-modal');
    if (challengeCount >= maxFreeChallenges && !isPremium && bot !== 'soporte') {
        addMessage('system', '¡Límite de 5 retos gratis alcanzado! Suscríbete al <a href="#premium" class="text-teal-400 hover:underline">Plan Premium</a> o contacta a <a href="#mentors" onclick="openChatbot(\'soporte\')" class="text-teal-400 hover:underline">Soporte</a>.');
        setTimeout(() => window.location.href = '#premium', 2000);
        return;
    }
    currentBot = bot;
    currentAvatar = bot;
    conversationContext = [];
    document.getElementById('chatbot-title').textContent = bot === 'soporte' ? 'Soporte al Cliente 24/7' : `Mentor IA: ${bot.charAt(0).toUpperCase() + bot.slice(1)}`;
    document.getElementById('chatbot-avatar').src = `https://api.dicebear.com/9.x/bottts/svg?seed=${bot}`;
    modal.classList.remove('hidden');
    document.getElementById('avatar-selector').classList.toggle('hidden', !isPremium || bot === 'soporte');
    document.getElementById('chat-input').focus();
    initVoice();
    addMessage('bot', getWelcomeMessage(bot));
    if (bot !== 'soporte') challengeCount++;
}

function changeAvatar() {
    const selector = document.getElementById('avatar-selector');
    currentAvatar = selector.value || currentBot;
    document.getElementById('chatbot-avatar').src = `https://api.dicebear.com/9.x/personas/svg?seed=${currentAvatar}`;
    document.getElementById('chatbot-title').textContent = `Súper Mentor: ${currentAvatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}`;
    addMessage('bot', getAvatarWelcomeMessage(currentAvatar));
}

function closeChatbot() {
    document.getElementById('chatbot-modal').classList.add('hidden');
    document.getElementById('chatbot-messages').innerHTML = '';
    conversationContext = [];
    if (recognition) recognition.stop();
}

function initVoice() {
    const audioBtn = document.getElementById('audio-btn');
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.continuous = false;
        recognition.interimResults = false;
        audioBtn.addEventListener('click', () => {
            if (audioBtn.textContent === '🎤') {
                recognition.start();
                audioBtn.textContent = 'Escuchando...';
                audioBtn.disabled = true;
            }
        });
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('chat-input').value = transcript;
            sendMessage();
        };
        recognition.onend = () => {
            audioBtn.textContent = '🎤';
            audioBtn.disabled = false;
        };
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            audioBtn.textContent = '🎤';
            audioBtn.disabled = false;
            addMessage('bot', 'No te entendí bien. ¿Puedes escribir tu consulta o intentarlo de nuevo?');
        };
    } else {
        audioBtn.textContent = 'Voz no soportada';
        audioBtn.disabled = true;
        addMessage('system', 'El reconocimiento de voz no está soportado en este navegador. Usa el teclado para chatear.');
    }
}

function addMessage(sender, text) {
    const messages = document.getElementById('chatbot-messages');
    const alignment = sender === 'user' ? 'text-right' : 'text-left';
    const bgColor = sender === 'user' ? 'bg-teal-500' : sender === 'system' ? 'bg-red-500' : 'bg-gray-700';
    const avatar = sender === 'bot' ? `<img src="https://api.dicebear.com/9.x/${currentAvatar.includes('-') ? 'personas' : 'bottts'}/svg?seed=${currentAvatar}" alt="Avatar ${currentAvatar}" class="w-6 h-6 rounded-full mr-2 inline-block">` : '';
    messages.innerHTML += `
        <div class="${alignment} mb-3 flex items-start">
            ${avatar}
            <span class="chat-message inline-block ${bgColor} px-3 py-2 rounded-lg">${text}</span>
        </div>
    `;
    messages.scrollTop = messages.scrollHeight;
    if (sender === 'bot' && synthesis && !document.getElementById('audio-btn').disabled) {
        const utterance = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, '')); // Remove HTML tags
        utterance.lang = 'es-ES';
        utterance.rate = 0.9;
        synthesis.speak(utterance);
    }
    if (sender === 'user' || sender === 'bot') {
        conversationContext.push({ role: sender, content: text });
    }
}

function getWelcomeMessage(bot) {
    const greetings = [
        `¡Hola${userName ? ' ' + userName : ''}! Estoy aquí para ayudarte con ${bot === 'soporte' ? 'cualquier duda sobre Sazonai' : bot.charAt(0).toUpperCase() + bot.slice(1)}. ¿En qué puedo ayudarte hoy?`,
        `¡Qué tal${userName ? ' ' + userName : ''}! Soy tu ${bot === 'soporte' ? 'asistente de soporte' : 'mentor en ' + bot.charAt(0).toUpperCase() + bot.slice(1)}. ¿Qué tienes en mente?`,
        `¡Hey${userName ? ' ' + userName : ''}! Listo para guiarte en ${bot === 'soporte' ? 'Sazonai' : bot.charAt(0).toUpperCase() + bot.slice(1)}. ¿Por dónde empezamos?`
    ];
    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    switch (bot) {
        case 'creatividad':
            return `${randomGreeting} Por ejemplo, ¿qué tal diseñar una solución creativa para reducir el desperdicio de alimentos? ¿O tienes otra idea?`;
        case 'pensamiento':
            return `${randomGreeting} ¿Qué dilema te gustaría explorar? Por ejemplo, ¿cómo afecta la IA a la privacidad en LatAm?`;
        case 'ia-generativa':
            return `${randomGreeting} ¿Quieres crear contenido con IA, como un video educativo, o aprender sobre modelos como ChatGPT?`;
        case 'emprendimiento':
            return `${randomGreeting} ¿Tienes una idea de negocio o quieres simular un pitch para una startup sostenible?`;
        case 'soporte':
            return `${randomGreeting} Puedo ayudarte con suscripciones, problemas técnicos o dudas sobre la plataforma. ¿Cuál es tu consulta?`;
        default:
            return `${randomGreeting} ¿En qué área quieres enfocarte hoy?`;
    }
}

function getAvatarWelcomeMessage(avatar) {
    const greetings = [
        `¡Hola${userName ? ' ' + userName : ''}! Soy ${avatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}, tu Súper Mentor.`,
        `¡Hey${userName ? ' ' + userName : ''}! Aquí ${avatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}, listo para llevar tu aprendizaje al siguiente nivel.`,
        `¡Qué tal${userName ? ' ' + userName : ''}! Soy ${avatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}, tu guía educativa.`
    ];
    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    switch (avatar) {
        case 'luz-vargas':
            return `${randomGreeting} Puedo ayudarte a prototipar una campaña creativa o explorar analogías de la naturaleza. ¿Qué idea quieres darle vida?`;
        case 'mateo-ortiz':
            return `${randomGreeting} Estoy aquí para analizar dilemas éticos con un enfoque socrático. ¿Qué tema quieres desentrañar?`;
        case 'sofia-mendez':
            return `${randomGreeting} Puedo guiarte en IA generativa, desde optimizar código hasta crear contenido. ¿Qué proyecto te emociona?`;
        case 'juan-alvarado':
            return `${randomGreeting} Vamos a construir una startup con simulaciones predictivas. ¿Cuál es tu visión emprendedora?`;
        case 'clara-ibarra':
            return `${randomGreeting} Soy multidisciplinaria: puedo simular proyectos, analizar dilemas o diseñar soluciones. ¿Por dónde empezamos?`;
        default:
            return getWelcomeMessage(currentBot);
    }
}

function getRandomResponse(responses) {
    return responses[Math.floor(Math.random() * responses.length)];
}

function analyzeEmotion(input) {
    const positiveWords = ['genial', 'emocionante', 'increíble', 'feliz', 'motivado'];
    const negativeWords = ['difícil', 'frustrado', 'confuso', 'preocupado', 'problema'];
    let tone = 'neutral';
    if (positiveWords.some(word => input.toLowerCase().includes(word))) tone = 'positive';
    if (negativeWords.some(word => input.toLowerCase().includes(word))) tone = 'negative';
    return tone;
}

async function sendMessage() {
    const input = document.getElementById('chat-input');
    if (!input.value.trim()) {
        addMessage('system', 'Por favor, escribe un mensaje.');
        return;
    }
    const now = Date.now();
    if (now - lastMessageTime < 500) {
        addMessage('system', 'Espera un momento antes de enviar otro mensaje.');
        return;
    }
    lastMessageTime = now;
    addMessage('user', input.value);
    input.disabled = true;
    addMessage('system', '<span id="loading">Cargando...</span>');
    
    let response = '';
    const userInput = input.value.toLowerCase();
    const isPremiumResponse = currentAvatar.includes('-') && isPremium;
    const lastUserMessages = conversationContext.filter(msg => msg.role === 'user').slice(-2).map(msg => msg.content.toLowerCase());
    const tone = analyzeEmotion(input.value);
    const context = lastUserMessages.join(' ');

    // Extract user name if provided
    if (userInput.includes('mi nombre es') || userInput.includes('soy')) {
        const nameMatch = userInput.match(/(mi nombre es|soy)\s+([a-zA-ZáéíóúÁÉÍÓÚñÑ]+)/);
        if (nameMatch) userName = nameMatch[2];
    }

    // Customer Support Responses
    if (currentBot === 'soporte') {
        if (userInput.includes('suscripción') || userInput.includes('premium') || userInput.includes('costo')) {
            response = getRandomResponse([
                `El Plan Premium cuesta $99 USD/mes e incluye Súper Mentores, simulaciones avanzadas y micro-credenciales blockchain. ¿Quieres suscribirte? Visita <a href="#premium" class="text-teal-400 hover:underline">nuestro plan</a>. ¿Algo más?`,
                `Nuestro Premium es $99/mes con acceso a todos los retos y módulos exclusivos. ¿Te ayudo con el proceso de suscripción o tienes otra duda?`
            ]);
        } else if (userInput.includes('problema') || userInput.includes('error') || userInput.includes('no funciona')) {
            response = getRandomResponse([
                `Lamento que tengas un problema. ¿Puedes describir qué no funciona? Por ejemplo, ¿es un error en el chat o al acceder a un reto? Esto me ayudará a guiarte.`,
                `¡Vamos a solucionar eso! Cuéntame más sobre el error (pantalla, mensaje, etc.), y lo resolveremos paso a paso.`
            ]);
        } else if (userInput.includes('contacto') || userInput.includes('ayuda')) {
            response = getRandomResponse([
                `Estoy aquí 24/7 para ayudarte. También puedes enviar un mensaje en nuestra <a href="#contact" class="text-teal-400 hover:underline">sección de contacto</a>. ¿Cuál es tu duda?`,
                `Para soporte adicional, usa el formulario en <a href="#contact" class="text-teal-400 hover:underline">Contacto</a> o describe tu consulta aquí. ¿En qué te ayudo?`
            ]);
        } else if (userInput.includes('curso') || userInput.includes('módulo') || userInput.includes('acceso')) {
            response = getRandomResponse([
                `¿Tienes dudas sobre un curso? Los primeros 5 retos son gratis, y con Premium accedes a todos los módulos, como blockchain y robótica. ¿Cuál curso te interesa?`,
                `Puedo ayudarte a navegar los módulos. ¿Buscas información sobre un curso específico o ayuda para acceder? Cuéntame más.`
            ]);
        } else {
            response = getRandomResponse([
                `No estoy seguro de entender tu consulta. ¿Es sobre la plataforma, suscripción, un curso o algo técnico? Cuéntame más y te ayudaré.`,
                `¡Quiero ayudarte! Por favor, detalla tu duda (suscripción, retos, acceso a cursos, etc.) y la resolveremos juntos.`
            ]);
        }
    } else {
        // Mentor Responses
        if (userInput.includes('chatgpt') || userInput.includes('chat gpt')) {
            const responses = {
                'creatividad': [
                    `¡ChatGPT es una herramienta potente de OpenAI! ¿Qué tal usarla para crear una campaña educativa en LatAm? ¿Qué proyecto te inspira?`,
                    `ChatGPT genera texto increíble. ¿Quieres diseñar una historia interactiva para educación? Cuéntame, ¿qué idea tienes?`
                ],
                'pensamiento': [
                    `ChatGPT (OpenAI) plantea dilemas éticos, como sesgos en datos. ¿Crees que su uso en educación es justo? Vamos a analizarlo, ¿qué opinas?`,
                    `ChatGPT es útil, pero ¿afecta la privacidad? Exploremos un caso ético en LatAm. ¿Qué piensas tú?`
                ],
                'ia-generativa': [
                    `ChatGPT usa transformers para generar texto. ¿Quieres aprender su arquitectura o crear un prompt para un proyecto educativo?`,
                    `¡Buen tema! ChatGPT es un modelo GPT. ¿Te interesa un ejemplo de código o un caso de uso en educación?`
                ],
                'emprendimiento': [
                    `ChatGPT puede automatizar planes de negocio. ¿Quieres simular un pitch para una startup educativa en LatAm?`,
                    `ChatGPT es genial para emprendedores. ¿Qué tal una estrategia de marketing con IA para tu idea?`
                ],
                'default': [
                    `ChatGPT es una herramienta de IA generativa. ¿Cómo crees que podría aplicarse en tu área de interés?`,
                    `Es un modelo de lenguaje avanzado. ¿Te gustaría explorar cómo se integra en proyectos educativos?`
                ]
            };
            response = getRandomResponse(responses[currentBot] || responses['default']);
        } else if (userInput.includes('hola') || userInput.includes('saludos')) {
            response = getRandomResponse([
                `¡Hola! ¿En qué te puedo ayudar hoy?`,
                `¡Saludos! ¿Qué te trae por aquí?`
            ]);
        } else if (userInput.includes('gracias') || userInput.includes('muchas gracias')) {
            response = getRandomResponse([
                `De nada. ¡Estoy aquí para ayudarte!`, `Un placer. ¿Hay algo más en lo que pueda asistirte?`
            ]);
        } else if (userInput.includes('adios') || userInput.includes('hasta luego')) {
            response = getRandomResponse([
                `¡Hasta pronto!`, `¡Que tengas un gran día!`
            ]);
        } else if (userInput.includes('creatividad') && currentBot === 'creatividad') {
            response = getRandomResponse([
                `La creatividad es clave. ¿Qué técnica te gustaría explorar hoy? ¿Brainstorming, mapas mentales, o algo más?`,
                `Para impulsar tu creatividad, ¿qué tal si intentamos un ejercicio de pensamiento lateral?`
            ]);
        } else if (userInput.includes('pensamiento crítico') && currentBot === 'pensamiento') {
            response = getRandomResponse([
                `El pensamiento crítico es fundamental. ¿Qué sesgo cognitivo te gustaría analizar hoy?`,
                `Para mejorar tu pensamiento crítico, ¿qué tal si evaluamos la validez de un argumento reciente?`
            ]);
        } else if (userInput.includes('ia generativa') && currentBot === 'ia-generativa') {
            response = getRandomResponse([
                `La IA generativa es fascinante. ¿Quieres generar texto, imágenes, o explorar modelos específicos?`,
                `Para dominar la IA generativa, ¿qué tipo de proyecto te gustaría crear hoy?`
            ]);
        } else if (userInput.includes('emprendimiento') && currentBot === 'emprendimiento') {
            response = getRandomResponse([
                `El emprendimiento es un viaje emocionante. ¿Qué etapa de tu startup te interesa más hoy: ideación, validación, o crecimiento?`,
                `Para tu emprendimiento, ¿qué tal si analizamos un caso de éxito o fracaso en LatAm?`
            ]);
        } else if (userInput.includes('premium') || userInput.includes('suscripción')) {
            response = getRandomResponse([
                `El Plan Premium desbloquea todas las funciones, incluyendo acceso ilimitado a todos los mentores y simulaciones. ¡Es una excelente inversión en tu futuro!`, `Con Premium, tu aprendizaje no tendrá límites. ¿Te gustaría saber más sobre sus beneficios?`
            ]);
        } else if (userInput.includes('mi nivel es') || userInput.includes('soy principiante') || userInput.includes('soy intermedio') || userInput.includes('soy avanzado')) {
            const levelMatch = userInput.match(/mi nivel es\s+(principiante|intermedio|avanzado)|soy\s+(principiante|intermedio|avanzado)/);
            if (levelMatch) {
                const level = levelMatch[1] || levelMatch[2];
                userSkills[currentBot] = level;
                response = `¡Excelente! Tomo nota de que tu nivel en ${currentBot} es ${level}. ¿En qué reto te gustaría enfocarte ahora?`;
            } else {
                response = `Entendido. ¿Cuál es tu nivel actual en ${currentBot}?`;
            }
        } else if (userInput.includes('mi nombre es') || userInput.includes('soy')) {
            const nameMatch = userInput.match(/(mi nombre es|soy)\s+([a-zA-ZáéíóúÁÉÍÓÚñÑ]+)/);
            if (nameMatch) {
                userName = nameMatch[2];
                response = `¡Hola, ${userName}! Es un placer conocerte. ¿En qué te puedo ayudar hoy, ${userName}?`;
            } else {
                response = `Claro, ¿cuál es tu nombre?`;
            }
        } else if (userInput.includes('reto') || userInput.includes('ejercicio')) {
            response = getRandomResponse([
                `¡Excelente! ¿Qué tipo de reto te gustaría abordar hoy?`,
                `Estoy listo para un nuevo ejercicio. ¿Cuál es el desafío?`
            ]);
        } else if (userInput.includes('simulación')) {
            response = getRandomResponse([
                `Las simulaciones son muy útiles. ¿Qué escenario te gustaría simular hoy?`,
                `Podemos simular cualquier cosa. ¿Tienes alguna idea en mente?`
            ]);
        } else if (userInput.includes('blockchain') && currentBot !== 'soporte') {
            response = getRandomResponse([
                `Blockchain es una tecnología revolucionaria. ¿Quieres entender sus fundamentos o cómo se aplica en micro-credenciales?`,
                `Podemos explorar casos de uso de blockchain en educación o finanzas. ¿Qué te interesa más?`
            ]);
        } else if (userInput.includes('robótica') && currentBot !== 'soporte') {
            response = getRandomResponse([
                `La robótica es el futuro. ¿Quieres aprender sobre diseño de robots, programación, o automatización?`,
                `Podemos construir un robot virtual o analizar los principios de la robótica. ¿Qué te gustaría hacer?`
            ]);
        } else if (userInput.includes('ia avanzada') && currentBot !== 'soporte') {
            response = getRandomResponse([
                `La IA avanzada tiene muchas ramas. ¿Te interesa el aprendizaje profundo, redes neuronales, o procesamiento de lenguaje natural?`,
                `Podemos sumergirnos en algoritmos de IA avanzada o sus aplicaciones en la vida real. ¿Qué te llama la atención?`
            ]);
        } else if (userInput.includes('bioingeniería') && currentBot !== 'soporte') {
            response = getRandomResponse([
                `La bioingeniería es un campo fascinante. ¿Quieres explorar la ingeniería genética, biomateriales, o interfaces cerebro-computadora?`,
                `Podemos analizar los avances en bioingeniería o sus implicaciones éticas. ¿Qué te gustaría discutir?`
            ]);
        } else if (tone === 'positive') {
            response = getRandomResponse([
                `¡Me alegra que estés motivado! ¿Qué te gustaría lograr hoy?`,
                `¡Excelente actitud! ¿En qué podemos avanzar?`
            ]);
        } else if (tone === 'negative') {
            response = getRandomResponse([
                `Entiendo que esto puede ser un desafío. Estoy aquí para ayudarte a superarlo. ¿Qué te está causando dificultad?`,
                `No te preocupes, es normal encontrar obstáculos. Cuéntame más sobre lo que te frustra y buscaremos una solución juntos.`
            ]);
        } else if (context.includes('creatividad') && currentBot === 'creatividad') {
            response = getRandomResponse([
                `Continuando con la creatividad, ¿qué tal si exploramos cómo la IA puede potenciar tus ideas?`,
                `Ya que hablamos de creatividad, ¿tienes algún proyecto en mente donde podamos aplicarla?`
            ]);
        } else if (context.includes('pensamiento crítico') && currentBot === 'pensamiento') {
            response = getRandomResponse([
                `Volviendo al pensamiento crítico, ¿hay algún tema actual que te gustaría analizar con una perspectiva crítica?`,
                `Dado nuestro enfoque en el pensamiento crítico, ¿qué argumentos te gustaría deconstruir hoy?`
            ]);
        } else if (context.includes('ia generativa') && currentBot === 'ia-generativa') {
            response = getRandomResponse([
                `Siguiendo con la IA generativa, ¿qué tipo de contenido te gustaría generar ahora?`,
                `Ya que estamos en IA generativa, ¿quieres probar a crear algo con un modelo específico?`
            ]);
        } else if (context.includes('emprendimiento') && currentBot === 'emprendimiento') {
            response = getRandomResponse([
                `Continuando con el emprendimiento, ¿qué paso clave te gustaría dar hoy en tu proyecto?`,
                `En el camino del emprendimiento, ¿qué obstáculo te gustaría superar con mi ayuda?`
            ]);
        } else {
            response = getRandomResponse([
                `Interesante. ¿Puedes darme más detalles sobre lo que quieres lograr?`,
                `No estoy seguro de entender. ¿Podrías reformular tu pregunta?`,
                `¿Hay algo más específico en lo que pueda ayudarte?`,
                `Cuéntame más sobre eso.`
            ]);
        }
    }

    // Simulate typing
    const loadingSpan = document.getElementById('loading');
    if (loadingSpan) loadingSpan.remove();
    addMessage('bot', response);
    input.value = '';
    input.disabled = false;
    input.focus();
}

// Handle Enter key in chat input
document.getElementById('chat-input').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

// Personalization Form Submission
document.getElementById('personalization-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const userNameInput = document.getElementById('user-name').value;
    const learningGoal = document.getElementById('learning-goal').value;
    const currentLevel = document.getElementById('current-level').value;
    const timeCommitment = document.getElementById('time-commitment').value;

    if (!userNameInput || !learningGoal || !currentLevel || !timeCommitment) {
        alert('Por favor, completa todos los campos para generar tu plan.');
        return;
    }

    const planOutput = document.getElementById('plan-output');
    const personalizationResult = document.getElementById('personalization-result');

    let planText = `¡Hola, ${userNameInput}! Tu plan de aprendizaje personalizado en Sazonai se enfoca en <strong>${learningGoal.charAt(0).toUpperCase() + learningGoal.slice(1)}</strong>.`;
    planText += `
    <br><br>Dado tu nivel <strong>${currentLevel}</strong> y tu compromiso de <strong>${timeCommitment} horas a la semana</strong>, te recomendamos la siguiente ruta:
    <br><strong>Fase 1: Fundamentos (${Math.ceil(timeCommitment * 0.5)} horas):</strong> Módulos introductorios y retos básicos para construir una base sólida.
    <br><strong>Fase 2: Aplicación Práctica (${Math.ceil(timeCommitment * 0.3)} horas):</strong> Proyectos y simulaciones para aplicar tus conocimientos en escenarios reales.
    <br><strong>Fase 3: Especialización y Retos Avanzados (${Math.ceil(timeCommitment * 0.2)} horas):</strong> Profundiza en áreas específicas y aborda desafíos complejos con tus Súper Mentores IA.
    <br><br>¡Estamos emocionados de acompañarte en este viaje de aprendizaje!`;

    planOutput.innerHTML = planText;
    personalizationResult.classList.remove('hidden');

    // Scroll to result
    personalizationResult.scrollIntoView({ behavior: 'smooth' });
});

// Contact Form Submission
document.getElementById('contact-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const contactName = document.getElementById('contact-name').value;
    const contactEmail = document.getElementById('contact-email').value;
    const contactMessage = document.getElementById('contact-message').value;

    // Here you would typically send this data to a backend server
    console.log('Contact Form Submitted:', { contactName, contactEmail, contactMessage });

    document.getElementById('contact-form').reset();
    document.getElementById('contact-result').classList.remove('hidden');

    // Scroll to result
    document.getElementById('contact-result').scrollIntoView({ behavior: 'smooth' });
});

// Initialize Lucide icons when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});

