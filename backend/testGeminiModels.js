require('dotenv').config();

async function listModels() {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );

    const data = await response.json();

    console.log("✅ MODEL LIST RESPONSE:\n");
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("❌ Model listing error:", error.message);
  }
}

listModels();