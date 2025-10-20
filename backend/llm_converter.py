import requests

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "gemma3:12b"  # or any model you have pulled

def convert_pipeline_ollama(source_ci: str, target_ci: str, content: str) -> str:
    prompt = f"""
    You are a CI/CD expert.
    Convert the following {source_ci} pipeline into an equivalent {target_ci} configuration.
    Preserve all build, test, and deploy logic.

    Source pipeline:
    ---
    {content}
    ---
    """
    resp = requests.post(
        OLLAMA_URL,
        json={"model": MODEL, "prompt": prompt, "stream": False},
        timeout=300
    )
    resp.raise_for_status()
    return resp.json().get("response", "").strip()
