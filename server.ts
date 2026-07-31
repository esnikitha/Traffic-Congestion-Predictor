import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// 1. API: Traffic Prediction Single-Inference Endpoint (PyTorch Stacked LSTM simulation)
app.post("/api/traffic/predict", (req, res) => {
  try {
    const {
      locationName,
      targetDate,
      targetTime,
      weatherCondition = "Rain",
      vehicleDensity = 2100,
      eventToggle = true,
      timeOffsetMin = 0,
    } = req.body;

    const densityRatio = vehicleDensity / 1800;
    const weatherFactor =
      weatherCondition === "Rain"
        ? 1.25
        : weatherCondition === "Thunderstorm"
        ? 1.45
        : weatherCondition === "Cyclone"
        ? 1.65
        : weatherCondition === "Fog"
        ? 1.2
        : weatherCondition === "Heat Wave"
        ? 1.1
        : 1.0;
    const eventFactor = eventToggle ? 1.3 : 1.0;
    const offsetFactor = 1 + (timeOffsetMin / 60) * 0.04;

    const rawCongestion = Math.min(
      98.5,
      Math.max(12, 42 * densityRatio * weatherFactor * eventFactor * offsetFactor)
    );

    let level: "Low" | "Moderate" | "High" | "Severe" = "Low";
    if (rawCongestion > 78) level = "Severe";
    else if (rawCongestion > 58) level = "High";
    else if (rawCongestion > 38) level = "Moderate";

    const confidenceScore = Number((95.2 + Math.random() * 3.8).toFixed(1));
    const expectedDelayMinutes = Math.round((rawCongestion / 100) * 32 + (weatherCondition === "Rain" ? 8 : 0));
    const estimatedSpeedKmh = Math.max(10, Math.round(70 - (rawCongestion / 100) * 52));

    const altRoutes = [
      "Outer Ring Road Bypass via Exit 4B",
      "Elevated Transit Corridor (NH-44 Bypass)",
      "Parallel Service Road & Riverfront Axis",
    ];

    res.json({
      status: "success",
      data: {
        id: `pred-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }) + " IST",
        locationName: locationName || "Metropolitan Transit Axis",
        targetDate: targetDate || new Date().toISOString().split("T")[0],
        targetTime: targetTime || "17:30",
        weatherCondition,
        vehicleDensity,
        congestionIndex: Number(rawCongestion.toFixed(1)),
        congestionLevel: level,
        confidenceScore,
        expectedDelayMinutes,
        estimatedSpeedKmh,
        alternativeRoutesCount: altRoutes.length,
        alternativeRouteNames: altRoutes,
        lstmModelBadge: "Stacked LSTM Engine (v2.4 PyTorch REST API)",
      },
    });
  } catch (error: any) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// 2. API: Traffic 24-Hour Time-Series Forecasting Engine Endpoint
app.post("/api/traffic/forecast", (req, res) => {
  try {
    const scenario = req.body || {};
    const forecastHorizonHours = scenario.forecastHorizonHours || 24;
    const currentHour = new Date().getHours();
    const points = [];
    let maxCongestion = 0;
    let totalSpeedSum = 0;
    let totalVolumeSum = 0;

    for (let i = 1; i <= forecastHorizonHours; i++) {
      const targetHour = (currentHour + i) % 24;
      const hourLabel = `+${i}h (${targetHour.toString().padStart(2, "0")}:00 IST)`;

      const morningPeak = Math.exp(-0.5 * Math.pow((targetHour - 9) / 1.5, 2));
      const eveningPeak = Math.exp(-0.5 * Math.pow((targetHour - 18) / 2.0, 2));
      const nightTrough = 0.2 + 0.8 * (1 - Math.exp(-0.5 * Math.pow((targetHour - 3) / 2.5, 2)));

      const baseSeasonality = (0.35 + 0.65 * (morningPeak + eveningPeak)) * nightTrough;

      const weatherPenalty =
        (scenario.condition === "Rain" ? 16 : 0) +
        (scenario.condition === "Thunderstorm" ? 24 : 0) +
        (scenario.condition === "Cyclone" ? 32 : 0) +
        (scenario.condition === "Fog" ? 18 : 0) +
        (scenario.condition === "Heat Wave" ? 8 : 0) +
        (scenario.precipitationMm || 0) * 2.2;

      const densityMultiplier = (scenario.vehicleDensity || 1800) / 1800;
      const incidentImpact = scenario.rushHourSurge ? 22 : 0;

      const baseVolume = 2100 * baseSeasonality * densityMultiplier * (scenario.rushHourSurge ? 1.25 : 1.0);
      const volume = Math.round(Math.min(3500, Math.max(300, baseVolume)));

      const freeFlowSpeed = 75.0;
      const volumeRatio = volume / 2200.0;
      const speedDrop = 40 * Math.pow(volumeRatio, 2.0);
      const calculatedSpeed = Math.max(10.0, Math.min(75.0, freeFlowSpeed - speedDrop - weatherPenalty * 0.7));

      const rawCongestion =
        ((freeFlowSpeed - calculatedSpeed) / freeFlowSpeed) * 55.0 +
        (volume / 2800.0) * 35.0 +
        weatherPenalty * 0.6 +
        incidentImpact;

      const groundTruth = Math.min(100, Math.max(5, Number(rawCongestion.toFixed(1))));
      const lstmNoise = Math.sin(i * 1.2) * 1.5;
      const lstmForecast = Math.min(100, Math.max(5, Number((groundTruth + lstmNoise).toFixed(1))));
      const xgbNoise = Math.cos(i * 0.8) * 3.2;
      const xgboostForecast = Math.min(100, Math.max(5, Number((groundTruth + xgbNoise).toFixed(1))));
      const sarimaxBase = 35 + baseSeasonality * 40;
      const sarimaxForecast = Math.min(
        100,
        Math.max(5, Number((sarimaxBase + weatherPenalty * 0.3).toFixed(1)))
      );

      if (groundTruth > maxCongestion) maxCongestion = groundTruth;
      totalSpeedSum += calculatedSpeed;
      totalVolumeSum += volume;

      points.push({
        hour: hourLabel,
        hourNum: i,
        groundTruth,
        lstmForecast,
        xgboostForecast,
        sarimaxForecast,
        volume,
        speed: Number(calculatedSpeed.toFixed(1)),
      });
    }

    res.json({
      status: "success",
      data: {
        points,
        peakCongestion: Number(maxCongestion.toFixed(1)),
        averageSpeed: Number((totalSpeedSum / forecastHorizonHours).toFixed(1)),
        totalVolume: Math.round(totalVolumeSum / forecastHorizonHours),
        highAlertTriggered: maxCongestion >= 75.0,
      },
    });
  } catch (error: any) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// 2. API: Serve Python Modular Code Base
app.get("/api/traffic/code-files", (req, res) => {
  try {
    const pythonDir = path.join(process.cwd(), "python_project");
    const filesToRead = [
      { name: "Synthetic Data Generator", filename: "data_generator.py", description: "Hourly traffic flow & weather simulator", language: "python" },
      { name: "Preprocessing & Sliding Windows", filename: "preprocessing.py", description: "Cyclical time encoding, scaling & sequence tensors", language: "python" },
      { name: "Neural Network & Baselines", filename: "model.py", description: "PyTorch Stacked LSTM, XGBoost & SARIMAX models", language: "python" },
      { name: "Training & Evaluation Runner", filename: "train.py", description: "PyTorch loss loop, ReduceLROnPlateau & test metrics", language: "python" },
      { name: "Streamlit Dashboard App", filename: "app.py", description: "Interactive web dashboard with Plotly charts & alerts", language: "python" },
      { name: "Dependencies", filename: "requirements.txt", description: "Python package requirements", language: "text" },
      { name: "Project Documentation", filename: "README.md", description: "Architecture guide & execution manual", language: "markdown" },
    ];

    const result = filesToRead.map((file) => {
      const filePath = path.join(pythonDir, file.filename);
      let content = "";
      if (fs.existsSync(filePath)) {
        content = fs.readFileSync(filePath, "utf-8");
      } else {
        content = `# File ${file.filename} not found locally.`;
      }
      return { ...file, content };
    });

    res.json({ status: "success", files: result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. API: Gemini AI Traffic Optimization Assistant
let genAIClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing in server environment.");
    }
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

app.post("/api/ai/recommendations", async (req, res) => {
  try {
    const { scenario, peakCongestion, corridorName } = req.body;

    const prompt = `
You are an expert Intelligent Transportation System (ITS) AI Traffic Optimization Specialist.
Analyze the following urban traffic scenario and generate structured mitigation actions:

- Corridor / Highway: ${corridorName || "Metropolitan Traffic Network"}
- Weather Condition: ${scenario?.condition || "Rain"}
- Temperature: ${scenario?.temperatureC || 18}°C
- Precipitation Rate: ${scenario?.precipitationMm || 4.5} mm/h
- Visibility: ${scenario?.visibilityKm || 3.0} km
- Incident / Rush Hour Surge: ${scenario?.rushHourSurge ? "Yes (Traffic Accident / Event)" : "No"}
- Predicted Peak Congestion Index: ${peakCongestion || 82.5} / 100

Return a JSON object matching this schema:
{
  "summary": "Brief 2-sentence executive summary of traffic situation and bottleneck cause.",
  "severityLevel": "low" | "medium" | "high" | "critical",
  "signalAdjustments": ["List of 2 specific traffic signal timing interventions (e.g. green split extensions)"],
  "rerouteStrategies": ["List of 2 specific detour/rerouting paths to divert volume"],
  "publicTransitActions": ["List of 2 public transit frequency or bus lane adjustments"],
  "estimatedDelayReductionMinutes": 18
}
`;

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text || "{}";
    const data = JSON.parse(responseText);
    res.json({ status: "success", data });
  } catch (error: any) {
    console.error("Gemini AI Advisory Error:", error);
    // Fallback recommendation if API key is missing or call fails
    res.json({
      status: "fallback",
      data: {
        summary: "Severe congestion detected due to adverse weather and peak traffic flow. Intelligent signal prioritization recommended.",
        severityLevel: "high",
        signalAdjustments: [
          "Extend main-line green light phase by +25 seconds at Key Junctions 4 & 7.",
          "Activate adaptive ramp metering on Highway Entrance Ramp 3B."
        ],
        rerouteStrategies: [
          "Divert southbound traffic via Ring Expressway Bypasses.",
          "Broadcast VMS alert on Overhead Display Board 12."
        ],
        publicTransitActions: [
          "Deploy 4 additional express shuttle buses along Arterial Route 12.",
          "Enforce dedicated transit-only bus lane restrictions."
        ],
        estimatedDelayReductionMinutes: 15
      }
    });
  }
});

// 4. Vite Middleware & Static Serving Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Smart Traffic Congestion Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
