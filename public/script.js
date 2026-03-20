const userId = "student1";

// SEND MESSAGE
async function send() {
    const inputEl = document.getElementById("input");
    const message = inputEl.value.trim();

    if (!message) return;

    const chat = document.getElementById("chat");

    chat.innerHTML += `<div class="message user">${message}</div>`;
    inputEl.value = "";
    chat.scrollTop = chat.scrollHeight;

    const typingId = Date.now();
    chat.innerHTML += `<div class="message ai" id="${typingId}">Typing...</div>`;
    chat.scrollTop = chat.scrollHeight;

    try {
        const res = await fetch("/chat", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ message, userId })
        });

        const data = await res.json();
        document.getElementById(typingId).innerText = data.reply;

        chat.scrollTop = chat.scrollHeight;

    } catch {
        document.getElementById(typingId).innerText = "⚠️ Server error";
    }
}

// ENTER KEY
document.getElementById("input").addEventListener("keypress", function(e) {
    if (e.key === "Enter") send();
});

// SUMMARIZE
async function summarize() {
    const text = document.getElementById("meeting").value.trim();

    if (!text) {
        document.getElementById("summary").innerHTML = `<p>⚠️ Enter text</p>`;
        return;
    }

    document.getElementById("summary").innerHTML = `<p>⏳ Summarizing...</p>`;

    try {
        const res = await fetch("/summarize", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ text })
        });

        const data = await res.json();

        document.getElementById("summary").innerHTML = `<p>${data.summary}</p>`;

    } catch {
        document.getElementById("summary").innerHTML = `<p>⚠️ Error</p>`;
    }
}