<div align="center">
  <img src="src/assets/img/icon-128.png" width="80"/>
  <h1>Shield Guard UI</h1>
  <p>A ML-powered Chrome Extension for real-time phishing and fraud detection.</p>
</div>

## 📖 Introduction

**Shield Guard UI** is a fully automated, real-time browsing security guard. As cyber threats increase, static blacklists are no longer enough to stop newly generated phishing links or intelligent spoofing attacks.

Shield Guard intercepts web navigation as you browse—analyzing the website's domain, structure, and features using a custom-trained **Machine Learning pipeline**. When a threat is detected, the extension natively injects a clean, non-intrusive warning UI into the webpage using Shadow DOM to preserve your layout. By integrating the **Groq AI**, the extension uniquely provides end-users with *instant, human-readable explanations*—effectively educating the user on exactly *why* a site triggered the alarm.

---

## 🏗 Architecture Overview

This project consists of three main decoupled components:

1. **Frontend (Chrome Extension)**: Built with React 18, Webpack 5, and Tailwind CSS. Features a premium dark-mode interface with a 3-tier classification banner and popup. 
2. **Backend Services (Node.js)**: An Express API that manages the primary extension traffic, stores detection logs into MongoDB, and proxies requests to the Groq API for AI-powered phishing explanations.
3. **ML API (Python/FastAPI)**: Evaluates URLs and transaction patterns. Uses a trained `RandomForest` model and a rule-based fallback system with whitelisting to accurately detect phishing links.

---

## 🚀 How to Run the Project Precisely

The backend APIs and the frontend extension are run separately. We highly recommend using **Docker** for the backend dependencies.

### Step 1: Start the Backend & ML Services (Using Docker)

You will need [Docker](https://www.docker.com/) installed to spin up the services easily.

1. **Set Environment Variables:** 
   Create a `.env` file in the root directory (alongside `docker-compose.yml`) and insert your Groq API Key for the AI explanations to work:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   ```

2. **Start Docker Compose:**
   Run the following command from the root directory:
   ```bash
   docker-compose up --build
   ```
   **This single command will spin up 3 containers:**
   - Mongo DB (`localhost:27017`)
   - Node.js Backend API (`localhost:3001`)
   - ML FastAPI Engine (`localhost:8000`)

> **Note on Manual Startup:** If you do not use Docker, you must set up MongoDB locally, navigate into `backend/`, and run `npm start`. Concurrently, you must navigate into `ml-api/`, run `pip install -r requirements.txt`, and start the uvicorn server with `uvicorn app:app --reload --port 8000`.

### Step 2: Start the Extension Frontend

Ensure you have [Node.js](https://nodejs.org/) v18+ installed.

1. **Open a new terminal session in the root** of the repository.
2. **Install Node dependencies**:
   ```bash
   npm install
   ```
3. **Start the Development Server**:
   ```bash
   npm run start
   ```
   *(This launches the Webpack Dev Server, processes your React/Tailwind code, and puts the extension bundle into a new `build/` folder).*

### Step 3: Load the Extension into Google Chrome

1. Open Google Chrome.
2. Navigate to `chrome://extensions/` in your address bar.
3. Enable **Developer mode** using the toggle switch located in the top right.
4. Click the **Load unpacked** button in the top left.
5. Select the **`build`** folder that was just generated in the project root.
6. **Done!** You can now pin the Shield Guard extension to your browser header. 

> 💡 **Hot Reloading:** Because we run `npm run start`, any time you modify and save a file inside `/src/`, the extension will automatically safely reload the changes without needing manual refresh.

---

## 📦 Building for Production Deployment

Once you are ready to compile the extension to permanently distribute it on the Chrome Web Store—without the attached developer hot-reloading toolsets:

```bash
npm run build
```
This produces a minified, production-ready `build/` folder that can be zipped and given to users or uploaded.

---

## 🛡 Key Features

- **3-Tier Phishing Classification**: Dynamically evaluates domains as `SAFE`, `SUSPICIOUS`, or `PHISHING`.
- **Groq AI Explanations**: Non-blocking asynchronous AI logic cleanly parses the threats and provides a human-readable explanation seamlessly injected into your UI.
- **Domain Whitelisting & Shortener Checks**: A rule-based safety-layer overrides AI logic if a site matches known trusted destinations or heavily penalized URL shorteners.
- **Shadow DOM Isolation**: Threat warning banners are injected with Shadow DOM elements ensuring website styles never conflict/bleed into your extension UI.
- **Reporting Triage**: Native button to report active phishing threats to external agencies natively.
