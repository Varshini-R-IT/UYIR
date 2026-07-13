# UYIR - AI Patient Risk Assessment System

UYIR (meaning "Life" in Tamil) is a lightweight, high-performance web application designed for primary health centers in rural areas. It enables clinical officers to register patients, perform instant risk assessments for cardiovascular/diabetic complications using Gemini AI, and save the patient records to a centralized database with follow-up tracking.

---

## 📂 Project Structure

This project is set up as a clean monorepo, separating frontend and backend:

```
uyir/
├── client/          # React.js + Vite + Tailwind CSS frontend
└── server/          # Node.js + Express + MongoDB Atlas + Gemini API backend
```

---

## 🛠️ Local Development Setup

### 1. Backend Server Setup
Go to the `server/` directory and set up the environmental variables:

```bash
cd server
cp .env.example .env
```

Open `.env` and fill in your credentials:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/uyir?retryWrites=true&w=majority
GEMINI_API_KEY=your_gemini_api_key_here
CLIENT_URL=http://localhost:5173
```

Install dependencies and start the backend development server:
```bash
npm install
npm run dev
```
The server will run on `http://localhost:5000`. If no Gemini key is provided, it will automatically fall back to a rule-based clinical risk calculator.

### 2. Frontend React Client Setup
In a new terminal window, go to the `client/` directory:

```bash
cd client
npm install
npm run dev
```
The frontend will start on `http://localhost:5173`. It is configured to automatically communicate with the backend at `http://localhost:5000` by default.

---

## 🚀 Easy Deployment via GitHub

Because the project is structured with separate `client` and `server` folders, you can deploy both applications directly from a single Git repository.

### 1. Deploy the Backend to Render
1. Go to [Render](https://render.com) and log in.
2. Click **New +** and select **Web Service**.
3. Connect your GitHub repository.
4. Configure the service settings:
   - **Name**: `uyir-backend`
   - **Region**: Select your closest region
   - **Branch**: `main` (or your default branch)
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node index.js`
5. Click **Advanced** and add the following Environment Variables:
   - `MONGODB_URI`: Your MongoDB Atlas URI.
   - `GEMINI_API_KEY`: Your Google Gemini API Key.
   - `CLIENT_URL`: The URL of your frontend (e.g. `https://uyir-frontend.vercel.app` - you can update this after deploying to Vercel).
6. Click **Create Web Service**.

---

### 2. Deploy the Frontend to Vercel
1. Go to [Vercel](https://vercel.com) and log in.
2. Click **Add New** and select **Project**.
3. Import your GitHub repository.
4. In the configuration settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click *Edit* and select the `client` folder.
5. Expand **Build and Development Settings**:
   - Verify the **Build Command** is `npm run build` and **Output Directory** is `dist`.
6. Expand **Environment Variables** and add:
   - `VITE_API_URL`: Set this to your Render service URL (e.g., `https://uyir-backend.onrender.com`).
7. Click **Deploy**.

*Note: Once Vercel finishes deploying, copy your frontend production URL and paste it back into your Render Web Service as the `CLIENT_URL` environment variable to enable secure CORS requests.*
