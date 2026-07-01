from fastapi import FastAPI

app = FastAPI(title="AI Worker Service")

@app.get("/")
def read_root():
    return {"message": "AI Code Reviewer - AI Worker Service"}
