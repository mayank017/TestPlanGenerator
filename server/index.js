const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const storage = multer.memoryStorage();
const upload = multer({ storage: storage, limits: { fileSize: 50 * 1024 * 1024 } });

// Route 1: Test Connection logic
app.post('/api/test-connection', async (req, res) => {
  const { apiKey, model } = req.body;
  if (!apiKey || !model) return res.status(400).json({ error: 'API Key and Model are required.' });

  try {
    // Send a minimal prompt to verify model and key combo
    await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: model,
        messages: [{ role: 'user', content: 'Connection check.' }],
        max_tokens: 1
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    res.json({ success: true, message: 'Connection successful!' });
  } catch (error) {
    console.error("Connection Error:", error.response?.data || error.message);
    res.status(400).json({ error: error.response?.data?.error?.message || 'Connection failed. Verify API key and Model name.' });
  }
});

// Route 2: Generate Test Plan
app.post('/api/generate-plan', upload.single('pdfFile'), async (req, res) => {
  const { apiKey, model } = req.body;

  if (!apiKey || !model) {
    return res.status(400).json({ error: 'Groq API Key and Model are required.' });
  }
  
  if (!req.file) {
    return res.status(400).json({ error: 'PDF file is required.' });
  }

  try {
    const dataBuffer = req.file.buffer;
    const pdfData = await pdfParse(dataBuffer);
    const pdfText = pdfData.text;

    if (!pdfText || pdfText.trim().length === 0) {
      return res.status(400).json({ error: 'No text could be extracted from the PDF.' });
    }

    const systemPrompt = `You are an expert QA Engineer. Your goal is to review a given Product Requirements Document (PRD) and generate a comprehensive Test Plan. 
Output the Test Plan entirely in formatted Markdown. Include sections for:
- **Objectives:** What the feature aims to achieve.
- **Scope:** In-scope and out-of-scope testing.
- **Test Strategy:** How the testing will proceed.
- **Detailed Test Cases:** Provide a list of test cases in standard format (ID, Description, Steps, Expected Result). Use markdown tables.
Do not wrap your response in any other commentary, just return the Markdown document.`;

    const userPrompt = `Here is the extracted text from the PRD:\n\n---\n${pdfText}\n---\n\nPlease generate the standard Markdown Test Plan based on this requirement.`;

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const generatedMarkdown = response.data.choices[0].message.content;

    res.json({ testPlanMarkdown: generatedMarkdown });

  } catch (error) {
    console.error('Generation Error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to generate test plan via Groq.',
      details: error.response?.data?.error?.message || error.message 
    });
  }
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Test Planner Backend listening on port ${port}`);
  });
}

module.exports = app;
