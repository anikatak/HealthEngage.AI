import express from "express";
import cors from "cors";
import prisma from "./db";
import { openai } from "./openai";
import { systemPrompt } from "./services/llm";
import "dotenv/config";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (_: express.Request, res: express.Response) => res.send("Comet Intake API running"));

app.post("/chat", async (req: express.Request, res: express.Response) => {
  try {
    const { sessionId, content } = req.body;

    console.log("=== REQUEST INFO ===");
    console.log("SessionId:", sessionId);
    console.log("Content:", content);

    await prisma.session.upsert({
      where: { id: sessionId },
      create: { id: sessionId },
      update: {},
    });

    await prisma.message.create({
      data: { sessionId, role: "user", content },
    });

    const messages = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
      select: { role: true, content: true },
    });

    console.log("=== CONVERSATION HISTORY ===");
    console.log("Total messages:", messages.length);

    const completion = await openai.chat.completions.create({
      model: process.env.AZURE_OPENAI_CHAT_DEPLOYMENT!,
      messages: [
        { 
          role: "system",
          content: systemPrompt
        },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 150,
    });

    const reply = completion.choices[0].message?.content ?? "";
    console.log("AI Reply:", reply);

    // Check if intake is complete
    const isComplete = reply.includes("[INTAKE_COMPLETE]");
    
    // Remove the marker from the message shown to user
    const cleanReply = reply.replace("[INTAKE_COMPLETE]", "").trim();

    await prisma.message.create({
      data: { sessionId, role: "assistant", content: cleanReply },
    });

    // If complete, generate summary
    let summary = null;
    if (isComplete) {
      console.log("=== INTAKE COMPLETE - Generating Summary ===");
      
      const allMessages = await prisma.message.findMany({
        where: { sessionId },
        orderBy: { createdAt: "asc" },
        select: { role: true, content: true },
      });

      const summaryPrompt = `Based on the following patient intake conversation, write a professional clinical narrative summary in paragraph form.

Write a comprehensive History of Present Illness (HPI) that flows naturally and includes all relevant details. Structure it as follows:

1. Opening sentence: Patient name, age, and chief complaint
2. Detail paragraph: Location, onset, character, severity, pattern, aggravating/relieving factors, and associated symptoms
3. Additional context: Current medications, allergies, and relevant past medical history
4. Closing: Any other pertinent information

Write in third person past tense (e.g., "The patient reported..."). Be concise but thorough. Use proper medical terminology. Make it read like a professional clinical note.

Conversation:
${allMessages.map((m: { role: string; content: string }) => `${m.role.toUpperCase()}: ${m.content}`).join('\n')}

Return ONLY the narrative paragraph, no formatting, no title, no JSON.`;

      const summaryCompletion = await openai.chat.completions.create({
        model: process.env.AZURE_OPENAI_CHAT_DEPLOYMENT!,
        messages: [
          { role: "system", content: "You are a medical documentation assistant. Write clear, professional clinical narratives." },
          { role: "user", content: summaryPrompt }
        ],
        temperature: 0.3,
        max_tokens: 1000,
      });

      summary = summaryCompletion.choices[0].message?.content?.trim() ?? "Summary generation failed.";

      // Store summary in session
      await prisma.session.update({
        where: { id: sessionId },
        data: { 
          clinicalSummary: { narrative: summary },
          patientName: allMessages.find(m => m.role === 'user')?.content.split(' ')[0] || 'Patient',
        },
      });

      console.log("=== Summary Generated ===");
    }

    res.json({ 
      role: "assistant", 
      content: cleanReply,
      isComplete,
      summary 
    });
  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).json({ error: "Error processing message" });
  }
});

app.get("/chat/:sessionId", async (req: express.Request, res: express.Response) => {
  try {
    const { sessionId } = req.params;
    const messages = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
      select: { role: true, content: true },
    });
    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error fetching messages" });
  }
});

// Get summary for a session
app.get("/chat/:sessionId/summary", async (req: express.Request, res: express.Response) => {
  try {
    const { sessionId } = req.params;
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { clinicalSummary: true },
    });
    
    if (!session?.clinicalSummary) {
      return res.status(404).json({ error: "Summary not found" });
    }
    
    res.json({ summary: session.clinicalSummary });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error fetching summary" });
  }
});

app.listen(process.env.PORT || 8080, () => {
  console.log(`Server running on port ${process.env.PORT || 8080}`);
});