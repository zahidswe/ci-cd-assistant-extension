from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class Repository(BaseModel):
    owner: str
    name: str
    branch: str = "main"

class ConversionRequest(BaseModel):
    repository: Repository
    detectedServices: List[str]
    existingConfigs: Optional[Dict[str, Any]] = {}
    
class ConversionResponse(BaseModel):
    status: str
    message: str
    convertedConfig: str
    originalServices: List[str]
    targetPlatform: str