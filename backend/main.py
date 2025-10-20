from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import ConversionRequest, ConversionResponse
from llm_converter import convert_pipeline_ollama
import uvicorn

app = FastAPI(title="CI/CD Converter API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your extension's origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "message": "CI/CD Converter API",
        "version": "1.0.0",
        "docs": "http://localhost:5200/docs",
        "endpoints": {
            "POST /convert-cicd": "Convert CI/CD configurations"
        }
    }
    
@app.post("/convert-cicd", response_model=ConversionResponse)
async def convert_cicd(request: ConversionRequest):
    """Endpoint to convert CI/CD configurations"""
    
    try:
        print(f"Received conversion request for repository: {request.repository.owner}/{request.repository.name} on branch {request.repository.branch}")
        print(f"Detected services: {request.detectedServices}")
        # print(f"Existing configs: {request.existingConfigs}")
        
        has_github_actions = 'GitHub Actions' in request.detectedServices
        
        if has_github_actions:
            # If GitHub Actions is detected, convert to Travis CI
            src_platform = 'github-actions'
            target_platform = 'travis-ci'
            pipeline_content = request.existingConfigs.get('GitHub Actions', {}).get('content', '')
        
        else:
            # Default: convert to GitHub Actions
            src_platform = request.detectedServices[0]  # Assume first detected service as source
            target_platform = 'github-actions'
            pipeline_content = request.existingConfigs.get(src_platform, {}).get('content', '')
        
        converted = convert_pipeline_ollama(
            src_platform,
            target_platform,
            pipeline_content
        )
            
        return ConversionResponse(
            convertedConfig=converted,
            message=f"Received conversion request for repository: {request.repository.owner}/{request.repository.name} on branch {request.repository.branch}",
            status="success",
            originalServices=request.detectedServices,
            targetPlatform=target_platform
        )
        
    except Exception as e:
        print(f"Error during conversion: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to convert CI/CD configuration")
        

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=5200, reload=True) 