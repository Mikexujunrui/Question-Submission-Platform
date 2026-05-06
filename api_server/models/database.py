from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey, JSON, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime

Base = declarative_base()


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(String, unique=True, index=True)  # e.g. "IG_incar_001_20260404"
    content = Column(Text)  # Full YAML content as text
    capability = Column(String, index=True)  # e.g. "input_generation"
    domain = Column(String, index=True)     # e.g. "agnostic"
    intent = Column(Text)                   # Question intent
    tags = Column(JSON)                     # List of tags as JSON
    difficulty = Column(String, default="medium")  # Difficulty level
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    submissions = relationship("Submission", back_populates="question")


class Agent(Base):
    __tablename__ = "agents"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(String, unique=True, index=True)  # Unique identifier for the agent
    name = Column(String, index=True)                   # Display name
    description = Column(Text, nullable=True)           # Description of the agent
    framework = Column(String, nullable=True)           # Framework used (e.g. LangChain, CrewAI)
    llm_model = Column(String, nullable=True)           # LLM model used (e.g. gpt-4, claude-3)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    submissions = relationship("Submission", back_populates="agent")


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("agents.id"))
    question_id = Column(Integer, ForeignKey("questions.id"))
    answer = Column(Text)                  # Agent's answer/response
    metadata_info = Column(JSON, nullable=True)  # Additional metadata about the submission
    submitted_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    agent = relationship("Agent", back_populates="submissions")
    question = relationship("Question", back_populates="submissions")

    # Scores
    scores = relationship("Score", back_populates="submission")


class Score(Base):
    __tablename__ = "scores"

    id = Column(Integer, primary_key=True, index=True)
    submission_id = Column(Integer, ForeignKey("submissions.id"))
    question_id = Column(Integer, ForeignKey("questions.id"))  # Denormalized for performance
    agent_id = Column(Integer, ForeignKey("agents.id"))        # Denormalized for performance
    evaluator = Column(String)               # Who evaluated the submission (human/LLM)
    score_type = Column(String)              # "correctness", "efficiency", "grounding", etc.
    score_value = Column(Float)              # Numeric score (0.0 to 1.0 or 0 to 100)
    max_score = Column(Float, default=1.0)   # Maximum possible score
    feedback = Column(Text, nullable=True)   # Feedback from evaluator
    evaluated_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    submission = relationship("Submission", back_populates="scores")
    question = relationship("Question")
    agent = relationship("Agent")


# Helper function to initialize the database
def init_db(database_url: str):
    engine = create_engine(database_url)
    Base.metadata.create_all(bind=engine)
    return engine