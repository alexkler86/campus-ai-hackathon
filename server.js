import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// ✅ LOAD KEYS
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const HINDSIGHT_API_KEY = process.env.HINDSIGHT_API_KEY;

console.log("GROQ KEY:", GROQ_API_KEY ? "Loaded ✅" : "Missing ❌");
console.log("HINDSIGHT KEY:", HINDSIGHT_API_KEY ? "Loaded ✅" : "Missing ❌");

const HINDSIGHT_URL = "https://api.hindsight.vectorize.io/memory";

// =========================
// 🧠 STORE MEMORY
// =========================
async function storeMemory(userId, message) {
    try {
        await fetch(HINDSIGHT_URL, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${HINDSIGHT_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                user_id: userId,
                content: message
            })
        });
    } catch (err) {
        console.log("Hindsight store error:", err.message);
    }
}

// =========================
// 🧠 GET MEMORY
// =========================
async function getMemory(userId) {
    try {
        const res = await fetch(`${HINDSIGHT_URL}?user_id=${userId}`, {
            headers: {
                "Authorization": `Bearer ${HINDSIGHT_API_KEY}`
            }
        });

        const data = await res.json();

        if (!Array.isArray(data)) return "";
        return data.map(m => m.content).join("\n");

    } catch (err) {
        console.log("Hindsight fetch error:", err.message);
        return "";
    }
}

// =========================
// 💬 CHAT API
// =========================
app.post("/chat", async (req, res) => {
    const { message, userId } = req.body;

    try {
        // Store memory
        await storeMemory(userId, message);

        // Get memory
        const pastMemory = await getMemory(userId);

        const prompt = `
You are a Smart Campus AI Assistant.

You MUST:
- Recommend REAL campus events or realistic examples
- Suggest clubs based on interests
- Help with campus navigation
- Give useful reminders

Keep answers SHORT, structured, and useful.

Past memory:
${pastMemory}

User: ${message}
`;

        // 🔥 GROQ CALL
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${GROQ_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: "You are a smart campus assistant." },
                    { role: "user", content: prompt }
                ]
            })
        });

        // ❌ HTTP ERROR
        if (!response.ok) {
            console.log("Groq HTTP Error:", response.status);
            return res.json({ reply: "⚠️ API request failed" });
        }

        const data = await response.json();

        // 🔍 DEBUG LOG
        console.log("Groq response:", JSON.stringify(data, null, 2));

        // ❌ API ERROR
        if (data.error) {
            return res.json({
                reply: "⚠️ Groq Error: " + data.error.message
            });
        }

        // ❌ EMPTY RESPONSE
        if (!data.choices || !data.choices[0]?.message?.content) {
            return res.json({
                reply: "⚠️ AI returned empty response"
            });
        }

        // ✅ SUCCESS
        res.json({
            reply: data.choices[0].message.content
        });

    } catch (err) {
        console.log("Server error:", err.message);
        res.json({ reply: "⚠️ Server error" });
    }
});

// =========================
// 📝 SUMMARIZER
// =========================
app.post("/summarize", async (req, res) => {
    const { text } = req.body;

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${GROQ_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    {
                        role: "user",
                        content: `Summarize this meeting into clear bullet points:\n${text}`
                    }
                ]
            })
        });

        if (!response.ok) {
            return res.json({ summary: "⚠️ API request failed" });
        }

        const data = await response.json();

        console.log("Summary response:", JSON.stringify(data, null, 2));

        if (!data.choices || !data.choices[0]?.message?.content) {
            return res.json({ summary: "⚠️ Error summarizing" });
        }

        res.json({
            summary: data.choices[0].message.content
        });

    } catch (err) {
        console.log("Summary error:", err.message);
        res.json({ summary: "⚠️ Server error" });
    }
});

// =========================
// 🚀 START SERVER
// =========================
const PORT = 5001;

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});