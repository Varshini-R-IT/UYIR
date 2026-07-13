require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes("*")) {
      return callback(null, true);
    }
    // Fallback: allow in development, but be strict in production if CLIENT_URL is defined
    if (process.env.NODE_ENV !== "production") {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"), false);
  },
  credentials: true
}));

app.use(express.json());

// MongoDB Database Connection
const mongoURI = process.env.MONGODB_URI;
if (!mongoURI) {
  console.error("WARNING: MONGODB_URI is not defined in environment variables. Database operations will fail.");
} else {
  mongoose.connect(mongoURI)
    .then(() => console.log("Connected to MongoDB successfully"))
    .catch((err) => console.error("MongoDB connection error:", err));
}

// Patient Schema (Single Collection)
const PatientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, required: true },
  village: { type: String, required: true },
  bp: { type: String, required: true },
  sugar: { type: Number, required: true },
  symptoms: { type: String, required: true },
  riskScore: { type: Number, required: true },
  riskLevel: { type: String, required: true }, // "High" | "Medium" | "Low"
  reasons: { type: [String], required: true },
  recommendation: { type: String, required: true },
  status: { type: String, default: "Pending" }, // "Pending" | "Follow-up" | "Healthy"
  createdAt: { type: Date, default: Date.now }
});

const Patient = mongoose.model("Patient", PatientSchema);

// Gemini API Setup
const geminiApiKey = process.env.GEMINI_API_KEY;
let genAI = null;
if (!geminiApiKey) {
  console.warn("WARNING: GEMINI_API_KEY is not defined. AI Analysis will fall back to mock assessment.");
} else {
  genAI = new GoogleGenerativeAI(geminiApiKey);
}

// Helper: Run clinical AI analysis using Gemini API
async function performAIAnalysis(patientData) {
  const { name, age, gender, village, bp, sugar, symptoms } = patientData;

  if (!genAI) {
    console.log("No Gemini API key. Falling back to local clinical rule-based calculation.");
    return calculateMockRisk(patientData);
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `
      You are an advanced rural healthcare clinical assistant.
      Assess the cardiovascular and diabetes-related health risk of the following patient:
      Name: ${name}
      Age: ${age}
      Gender: ${gender}
      Village: ${village}
      Blood Pressure (BP): ${bp} (Normal is around 120/80. Systolic > 140 or Diastolic > 90 is high. Systolic > 180 or Diastolic > 120 is critical crisis)
      Blood Sugar: ${sugar} mg/dL (Fasting: normal < 100, diabetic >= 126. Random: normal < 140, diabetic >= 200)
      Symptoms: ${symptoms}

      Provide a structured JSON output with the following fields:
      1. "riskLevel": Must be exactly one of "High", "Medium", or "Low".
      2. "riskScore": An integer percentage from 0 to 100 representing the risk.
      3. "reasons": An array of strings explaining the clinical factors contributing to the risk score.
      4. "recommendation": A clear medical recommendation (e.g. "Refer to District Hospital within 24 hours.", "Schedule a follow-up with the primary health center in 3 days.", or "Routine diet control and regular monitoring.").

      Strictly return only valid JSON matching the format:
      {
        "riskLevel": "High" | "Medium" | "Low",
        "riskScore": number,
        "reasons": string[],
        "recommendation": string
      }
    `;

    const response = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const responseText = response.response.text();
    return JSON.parse(responseText);
  } catch (error) {
    console.error("Gemini API call failed, falling back to mock assessment:", error);
    return calculateMockRisk(patientData);
  }
}

// Rule-based fallback risk calculator
function calculateMockRisk(data) {
  const { age, bp, sugar, symptoms } = data;
  let score = 20; // base risk
  const reasons = [];

  // Parse BP (e.g. "140/90")
  let systolic = 120;
  let diastolic = 80;
  if (bp && bp.includes("/")) {
    const parts = bp.split("/");
    systolic = parseInt(parts[0]) || 120;
    diastolic = parseInt(parts[1]) || 80;
  }

  if (systolic >= 180 || diastolic >= 110) {
    score += 40;
    reasons.push("Critical High Blood Pressure");
  } else if (systolic >= 140 || diastolic >= 90) {
    score += 20;
    reasons.push("High Blood Pressure");
  }

  // Check blood sugar
  const sugarNum = Number(sugar);
  if (sugarNum >= 250) {
    score += 35;
    reasons.push("Severe Hyperglycemia / Diabetes");
  } else if (sugarNum >= 140) {
    score += 15;
    reasons.push("Elevated Blood Sugar");
  }

  // Check symptoms (chest pain, shortness of breath, etc.)
  const lowerSymptoms = (symptoms || "").toLowerCase();
  if (lowerSymptoms.includes("chest pain") || lowerSymptoms.includes("breath") || lowerSymptoms.includes("dizzy")) {
    score += 25;
    reasons.push("High-risk cardiovascular symptoms (e.g. Chest Pain/Dyspnea)");
  }

  if (Number(age) > 60) {
    score += 10;
    reasons.push("Advanced age (> 60 years)");
  }

  // Bound score
  score = Math.min(score, 99);

  let level = "Low";
  let recommendation = "Routine check-up and basic lifestyle advice.";

  if (score >= 70) {
    level = "High";
    recommendation = "Immediate referral to District Hospital within 24 hours.";
  } else if (score >= 40) {
    level = "Medium";
    recommendation = "Referral to Primary Health Center for investigation within 3 days.";
  }

  return {
    riskLevel: level,
    riskScore: score,
    reasons: reasons.length > 0 ? reasons : ["General health review recommended"],
    recommendation
  };
}

// API Routes

// 1. POST /analyze - Analyze patient risk (returns AI details, does not save yet)
const analyzeHandler = async (req, res) => {
  const { name, age, gender, village, bp, sugar, symptoms } = req.body;

  if (!name || !age || !gender || !village || !bp || !sugar) {
    return res.status(400).json({ error: "Missing required patient fields" });
  }

  try {
    const analysis = await performAIAnalysis({ name, age, gender, village, bp, sugar, symptoms });
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: "Risk analysis calculation failed" });
  }
};

app.post("/analyze", analyzeHandler);
app.post("/api/analyze", analyzeHandler);

// 2. POST /patients - Save analyzed patient data to the database
const savePatientHandler = async (req, res) => {
  const { name, age, gender, village, bp, sugar, symptoms, riskScore, riskLevel, reasons, recommendation, status } = req.body;

  if (!name || !age || !gender || !village || !bp || !sugar || riskScore === undefined || !riskLevel) {
    return res.status(400).json({ error: "Missing patient details or risk analysis data" });
  }

  try {
    // Determine initial status based on risk level if not explicitly provided
    let initialStatus = status;
    if (!initialStatus) {
      if (riskLevel === "High") initialStatus = "Pending";
      else if (riskLevel === "Medium") initialStatus = "Follow-up";
      else initialStatus = "Healthy";
    }

    const newPatient = new Patient({
      name,
      age: Number(age),
      gender,
      village,
      bp,
      sugar: Number(sugar),
      symptoms: symptoms || "None",
      riskScore: Number(riskScore),
      riskLevel,
      reasons: reasons || [],
      recommendation,
      status: initialStatus
    });

    const savedPatient = await newPatient.save();
    res.status(201).json(savedPatient);
  } catch (error) {
    console.error("Error saving patient:", error);
    res.status(500).json({ error: "Failed to save patient record to database" });
  }
};

app.post("/patients", savePatientHandler);
app.post("/api/patients", savePatientHandler);

// 3. GET /patients - Retrieve all patient records, sorted by recent first
const getPatientsHandler = async (req, res) => {
  try {
    const patients = await Patient.find().sort({ createdAt: -1 });
    res.json(patients);
  } catch (error) {
    console.error("Error fetching patients:", error);
    res.status(500).json({ error: "Failed to retrieve patients from database" });
  }
};

app.get("/patients", getPatientsHandler);
app.get("/api/patients", getPatientsHandler);

// 4. PUT /api/patients/:id - Optional helper to update patient status (Pending -> Follow-up -> Healthy)
app.put("/api/patients/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: "Status field is required" });
  }

  try {
    const updatedPatient = await Patient.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );
    if (!updatedPatient) {
      return res.status(404).json({ error: "Patient record not found" });
    }
    res.json(updatedPatient);
  } catch (error) {
    console.error("Error updating patient status:", error);
    res.status(500).json({ error: "Failed to update patient status" });
  }
});

// Root check endpoint
app.get("/", (req, res) => {
  res.json({ message: "Uyir Patient Risk Assessment API is active" });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
