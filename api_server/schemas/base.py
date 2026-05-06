from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# Question schemas
class QuestionBase(BaseModel):
    question_id: str = Field(..., description="Unique identifier for the question")
    capability: str = Field(..., description="Capability category (e.g. input_generation)")
    domain: str = Field(..., description="Domain category (e.g. agnostic)")
    intent: str = Field(..., description="The intent of the question")
    tags: Optional[List[str]] = Field(default=[], description="Tags associated with the question")


class QuestionCreate(QuestionBase):
    content: str = Field(..., description="Full YAML content of the question")


class QuestionUpdate(BaseModel):
    content: Optional[str] = None
    intent: Optional[str] = None
    tags: Optional[List[str]] = None


class Question(QuestionBase):
    id: int
    content: str
    difficulty: Optional[str] = "medium"
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Agent schemas
class AgentBase(BaseModel):
    agent_id: str = Field(..., description="Unique identifier for the agent")
    name: str = Field(..., description="Display name of the agent")
    description: Optional[str] = Field(None, description="Description of the agent")
    framework: Optional[str] = Field(None, description="Framework used by the agent")
    llm_model: Optional[str] = Field(None, description="LLM model used by the agent")


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    framework: Optional[str] = None
    llm_model: Optional[str] = None


class Agent(AgentBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Submission schemas
class SubmissionBase(BaseModel):
    agent_id: int = Field(..., description="ID of the agent making the submission")
    question_id: int = Field(..., description="ID of the question being answered")
    answer: str = Field(..., description="The agent's answer to the question")


class SubmissionCreate(SubmissionBase):
    metadata_info: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata about the submission")


class SubmissionUpdate(BaseModel):
    answer: Optional[str] = None


class Submission(SubmissionBase):
    id: int
    submitted_at: datetime

    # Nested relationships
    agent: Optional[Agent] = None
    question: Optional[Question] = None
    scores: Optional[List['Score']] = []

    class Config:
        from_attributes = True


# Score schemas
class ScoreBase(BaseModel):
    submission_id: int = Field(..., description="ID of the submission being scored")
    evaluator: str = Field(..., description="Evaluator of the submission (human/LLM)")
    score_type: str = Field(..., description="Type of score (correctness, efficiency, etc.)")
    score_value: float = Field(..., ge=0.0, le=1.0, description="Score value (0.0 to 1.0)")
    max_score: float = Field(default=1.0, description="Maximum possible score")
    feedback: Optional[str] = Field(None, description="Feedback from evaluator")


class ScoreCreate(ScoreBase):
    pass


class ScoreUpdate(BaseModel):
    score_value: Optional[float] = Field(None, ge=0.0, le=1.0)
    feedback: Optional[str] = None


class Score(ScoreBase):
    id: int
    evaluated_at: datetime

    # Relationships
    submission: Optional[Submission] = None

    class Config:
        from_attributes = True


# Response schemas
class QuestionResponse(BaseModel):
    id: int
    question_id: str
    capability: str
    domain: str
    intent: str
    tags: List[str]
    content: str
    difficulty: Optional[str] = "medium"
    created_at: datetime

    class Config:
        from_attributes = True


class AgentRanking(BaseModel):
    agent_id: int
    agent_name: str
    agent_framework: Optional[str]
    agent_llm_model: Optional[str]
    total_score: float
    avg_score: float
    num_submissions: int
    num_questions_completed: int

    class Config:
        from_attributes = True