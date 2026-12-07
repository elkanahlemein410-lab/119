import express from "express";
import cors from "cors";

const app = express();

app.use(cors({
  origin: process.env.ALLOWED_ORIGIN
}));

app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.send("Demo website and Telegram backend running.");
});

app.post("/submit-survey", async (req, res) => {
  try {
    const { answers } = req.body;

    if (!answers || typeof answers !== "object") {
      return res.status(400).json({
        success: false,
        message: "Invalid submission"
      });
    }

    // Only allow non-sensitive demo application fields.
    const allowed = [
      "loanType",
      "loanAmount",
      "loanTerm",
      "purpose",
      "firstName",
      "lastName",
      "email",
      "phone",
      "employment",
      "income"
    ];

    const safeAnswers = {};

    for (const key of allowed) {
      if (typeof answers[key] === "string" ||
          typeof answers[key] === "number") {
        safeAnswers[key] = String(answers[key]).slice(0, 300);
      }
    }

    const message = [
      "New demo application",
      ...Object.entries(safeAnswers).map(
        ([key, value]) => `${key}: ${value}`
      )
    ].join("\n");

    const response = await fetch(
      `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: process.env.CHAT_ID,
          text: message
        })
      }
    );

    if (!response.ok) {
      throw new Error("Telegram delivery failed");
    }

    res.json({
      success: true,
      message: "Demo application notification sent"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Submission failed"
    });
  }
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
