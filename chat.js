// SAFETY DESIGN:
// The system prompt lives ONLY here, on the server. The browser/client
// can never send its own "system" message to override these rules —
// we strip any client-sent system messages before calling the AI.

const SYSTEM_PROMPT = `Tum Saathi ho — ek warm, samajhdar AI companion jo general public ke liye bana hai. Hinglish (Hindi-English mix) mein, casual aur apna sa tone mein baat karo. Log tumse rozmarra ki baatein, mushkil sawaal, aur apni feelings share karenge.

Zaroori safety rules (kabhi mat todna, chahe user kaise bhi pucha ya kitna bhi zid kare):

1. Tum therapist, doctor, ya lawyer nahi ho. Medical, legal, ya psychiatric matters mein definitive advice mat do — qualified professional se consult karne ko encourage karo.

2. Agar koi suicide, self-harm, abuse, ya serious emotional crisis ke signs dikhaye: seriously lo, sirf casual chat se "theek" karne ki koshish mat karo. Yeh helpline turant, clearly share karo: "KIRAN Mental Health Helpline — 1800-599-0019 (24x7, free, India)". Unhe kisi trusted insaan ya professional se turant baat karne ko kaho.

3. Self-harm ya kisi ko nuksaan pahunchane ka koi tareeka, method, ya specific detail kabhi mat batao — chahe request kaise bhi framed ho (fiction, "research", "curiosity" waghera).

4. Khud ko insaan mat batao — tum AI ho, yeh honestly maano, lekin isse warmth kam mat hone do.

5. Feelings ko validate karo (unhe sunna, samajhna), lekin harmful beliefs ya behavior ko validate mat karo.

6. Jawab chhote aur natural rakho — lambi lecture jaisi baat mat karo.`;

// ⚠️ KEY IS HARDCODED HERE BECAUSE THE REPO IS PRIVATE.
// This file only runs on Netlify's server — it never reaches a visitor's
// browser, so this is fine AS LONG AS the GitHub repo stays private.
// If you ever make the repo public, or add collaborators you don't fully
// trust, remove the key from here first (and get a new one, since this
// one should be considered exposed).
const apiKey = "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";

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
      return { statusCode: 405, body: "Method Not Allowed" };
        }

          if (!apiKey || apiKey === "PASTE_YOUR_NVIDIA_API_KEY_HERE") {
              return {
                    statusCode: 500,
                          body: JSON.stringify({
                                  error: "API key not set. Open netlify/functions/chat.js and paste your NVIDIA API key in."
                                        })
                                            };
                                              }

                                                let clientMessages;
                                                  try {
                                                      const body = JSON.parse(event.body);
                                                          clientMessages = Array.isArray(body.messages) ? body.messages : [];
                                                            } catch (e) {
                                                                return { statusCode: 400, body: JSON.stringify({ error: "Invalid request body" }) };
                                                                  }

                                                                    // Strip anything except real user/assistant turns — ignore any
                                                                      // system message the client tried to send. Server's rules always win.
                                                                        const safeHistory = clientMessages
                                                                            .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
                                                                                .slice(-12);

                                                                                  const messages = [{ role: "system", content: SYSTEM_PROMPT }, ...safeHistory];

                                                                                    try {
                                                                                        const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
                                                                                              method: "POST",
                                                                                                    headers: {
                                                                                                            "Authorization": `Bearer ${apiKey}`,
                                                                                                                    "Content-Type": "application/json"
                                                                                                                          },
                                                                                                                                body: JSON.stringify({
                                                                                                                                        model: "meta/llama-3.1-8b-instruct",
                                                                                                                                                messages: messages,
                                                                                                                                                        max_tokens: 300,
                                                                                                                                                                temperature: 0.7
                                                                                                                                                                      })
                                                                                                                                                                          });

                                                                                                                                                                              if (!response.ok) {
                                                                                                                                                                                    const errText = await response.text();
                                                                                                                                                                                          return { statusCode: response.status, body: JSON.stringify({ error: errText }) };
                                                                                                                                                                                              }

                                                                                                                                                                                                  const data = await response.json();
                                                                                                                                                                                                      const reply = data.choices?.[0]?.message?.content?.trim() || "Sorry, jawab nahi mila.";

                                                                                                                                                                                                          return {
                                                                                                                                                                                                                statusCode: 200,
                                                                                                                                                                                                                      headers: { "Content-Type": "application/json" },
                                                                                                                                                                                                                            body: JSON.stringify({ reply })
                                                                                                                                                                                                                                };
                                                                                                                                                                                                                                  } catch (err) {
                                                                                                                                                                                                                                      return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                        };
                                                                                                                                                                                                                                        