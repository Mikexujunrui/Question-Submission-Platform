import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from api_server.main import app
from api_server.database.database import Base, get_db
from api_server.config import settings


# Setup test database
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
def client():
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as test_client:
        yield test_client
    Base.metadata.drop_all(bind=engine)


def test_read_main(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["app_name"] == settings.app_name


def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


def test_create_and_read_agent(client):
    # Test creating an agent
    agent_data = {
        "agent_id": "test_agent_001",
        "name": "Test Agent",
        "description": "A test agent for API validation",
        "framework": "LangChain",
        "llm_model": "gpt-4"
    }

    response = client.post("/api/v1/agents/", json=agent_data)
    assert response.status_code == 201

    created_agent = response.json()
    assert created_agent["agent_id"] == agent_data["agent_id"]
    assert created_agent["name"] == agent_data["name"]

    # Test reading the created agent
    agent_id = created_agent["id"]
    response = client.get(f"/api/v1/agents/{agent_id}")
    assert response.status_code == 200

    retrieved_agent = response.json()
    assert retrieved_agent["id"] == agent_id
    assert retrieved_agent["agent_id"] == agent_data["agent_id"]