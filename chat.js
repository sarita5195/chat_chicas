// 1. Conexión instantánea vía WebSockets (funciona en Live Server y GitHub Pages)
const client = mqtt.connect("wss://broker.emqx.io:8084/mqtt");

// Canal único para el Club de Chicas Programadoras
const TOPIC = "chicas-programadoras/flexbox-chat-2026";

// Referencias del DOM
const form = document.getElementById("chat-form");
const input = document.getElementById("msg-input");
const messages = document.getElementById("messages");
const nameModal = document.getElementById("name-modal");
const nameForm = document.getElementById("name-form");
const usernameInput = document.getElementById("username-input");
const userBadge = document.getElementById("user-badge");
const changeNameBtn = document.getElementById("change-name-btn");
const statusIndicator = document.querySelector(".status");

let miNombre = localStorage.getItem("chicas_chat_nombre") || "";
const mensajesMostrados = new Set();

function actualizarUsuario(nombre) {
  miNombre = nombre.trim();
  localStorage.setItem("chicas_chat_nombre", miNombre);
  userBadge.textContent = `Conectada como: ${miNombre}`;
  nameModal.classList.add("hidden");
}

if (miNombre) actualizarUsuario(miNombre);

nameForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (usernameInput.value.trim()) {
    actualizarUsuario(usernameInput.value);
  }
});

changeNameBtn.addEventListener("click", () => {
  usernameInput.value = miNombre;
  nameModal.classList.remove("hidden");
});

// Función para dibujar cada burbuja en pantalla
function renderMessage(data) {
  if (!data || !data.id || mensajesMostrados.has(data.id)) return;
  mensajesMostrados.add(data.id);

  const esMio = data.user.toLowerCase() === miNombre.toLowerCase();
  const bubble = document.createElement("div");
  bubble.className = `message ${esMio ? "msg-sent" : "msg-received"}`;

  const meta = document.createElement("div");
  meta.className = "msg-meta";

  const authorSpan = document.createElement("span");
  authorSpan.textContent = esMio ? "Tú" : data.user;

  const timeSpan = document.createElement("span");
  timeSpan.textContent = data.time || "";

  meta.appendChild(authorSpan);
  meta.appendChild(timeSpan);

  const body = document.createElement("div");
  body.textContent = data.text;

  bubble.appendChild(meta);
  bubble.appendChild(body);
  messages.appendChild(bubble);

  messages.scrollTop = messages.scrollHeight;
}

// 2. Suscribirse al canal cuando se establezca la conexión
client.on("connect", () => {
  statusIndicator.textContent = "● En vivo";
  statusIndicator.style.color = "#000000";
  client.subscribe(TOPIC);
});

client.on("error", () => {
  statusIndicator.textContent = "● Reconectando...";
  statusIndicator.style.color = "#000000";
});

// 3. Recibir mensajes en tiempo real desde cualquier ventana o dispositivo
client.on("message", (topic, payload) => {
  if (topic === TOPIC) {
    try {
      const data = JSON.parse(payload.toString());
      renderMessage(data);
    } catch (err) {
      console.error("Error leyendo mensaje:", err);
    }
  }
});

// 4. Enviar mensaje al canal compartido
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const texto = input.value.trim();
  if (!texto) return;

  if (!miNombre) {
    nameModal.classList.remove("hidden");
    return;
  }

  const ahora = new Date();
  const horaFormateada = ahora.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const mensajeObj = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    user: miNombre,
    text: texto,
    time: horaFormateada
  };

  // Publicar para todas las conectadas
  client.publish(TOPIC, JSON.stringify(mensajeObj));
  input.value = "";
});