import subprocess
import sys
import os

if __name__ == "__main__":
    # Generate synthetic data first
    print("Generating synthetic data...")
    subprocess.run([sys.executable, "data/generate_synthetic.py"])
    
    # Start FastAPI in background
    print("Starting FastAPI server...")
    api_process = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"])
    
    # Start Streamlit
    print("Starting Streamlit dashboard...")
    subprocess.run([sys.executable, "-m", "streamlit", "run", "dashboard/app.py", "--server.port=8501"])