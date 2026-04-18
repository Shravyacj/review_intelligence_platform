@echo off
echo Starting TrustMarket E-Commerce DB-Backed API...
start cmd /k "venv\Scripts\uvicorn.exe app.main:app --port 8000"

echo Starting TrustMarket Frontend React App...
cd frontend
start cmd /k "npm run dev -- --open"
