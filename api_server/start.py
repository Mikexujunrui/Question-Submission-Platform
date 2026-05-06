import uvicorn
from config import settings


def start_server(host: str = "0.0.0.0", port: int = 8000, reload: bool = True):
    """
    Start the FastAPI server with uvicorn
    """
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=reload,
        log_level="info"
    )


if __name__ == "__main__":
    start_server()