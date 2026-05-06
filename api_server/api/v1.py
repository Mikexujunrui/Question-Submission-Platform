from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database.database import get_db
from database.crud import (
    get_questions, get_question, create_question, update_question, delete_question,
    get_agents, get_agent, create_agent, update_agent, delete_agent,
    get_submissions, get_submission, create_submission, update_submission, delete_submission,
    get_scores, get_score, create_score, update_score, delete_score,
    get_questions_by_capability, get_questions_by_domain,
    get_submissions_by_agent, get_submissions_by_question,
    get_scores_by_agent, get_scores_by_question, get_agent_rankings
)
from schemas.base import (
    Question, QuestionCreate, QuestionUpdate,
    Agent, AgentCreate, AgentUpdate,
    Submission, SubmissionCreate, SubmissionUpdate,
    Score, ScoreCreate, ScoreUpdate,
    AgentRanking
)

router = APIRouter(prefix="/api/v1")


# Question endpoints
@router.get("/questions/", response_model=List[Question])
def read_questions(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    capability: Optional[str] = Query(None),
    domain: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Get a list of questions with optional filtering.
    """
    questions = get_questions(db, skip=skip, limit=limit, capability=capability, domain=domain)
    return questions


@router.get("/questions/{question_id}", response_model=Question)
def read_question(question_id: int, db: Session = Depends(get_db)):
    """
    Get a specific question by ID.
    """
    question = get_question(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


@router.post("/questions/", response_model=Question, status_code=status.HTTP_201_CREATED)
def create_new_question(question: QuestionCreate, db: Session = Depends(get_db)):
    """
    Create a new question.
    """
    # Check if question with this ID already exists
    existing_question = get_question_by_question_id(db, question.question_id)
    if existing_question:
        raise HTTPException(status_code=400, detail="Question with this ID already exists")

    return create_question(db=db, question=question)


@router.put("/questions/{question_id}", response_model=Question)
def update_existing_question(question_id: int, question_update: QuestionUpdate, db: Session = Depends(get_db)):
    """
    Update an existing question.
    """
    updated_question = update_question(db=db, question_id=question_id, question_update=question_update)
    if not updated_question:
        raise HTTPException(status_code=404, detail="Question not found")
    return updated_question


@router.delete("/questions/{question_id}")
def delete_existing_question(question_id: int, db: Session = Depends(get_db)):
    """
    Delete a question.
    """
    if not delete_question(db=db, question_id=question_id):
        raise HTTPException(status_code=404, detail="Question not found")
    return {"message": "Question deleted successfully"}


# Agent endpoints
@router.get("/agents/", response_model=List[Agent])
def read_agents(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Get a list of agents.
    """
    agents = get_agents(db, skip=skip, limit=limit)
    return agents


@router.get("/agents/{agent_id}", response_model=Agent)
def read_agent(agent_id: int, db: Session = Depends(get_db)):
    """
    Get a specific agent by ID.
    """
    agent = get_agent(db, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.post("/agents/", response_model=Agent, status_code=status.HTTP_201_CREATED)
def create_new_agent(agent: AgentCreate, db: Session = Depends(get_db)):
    """
    Create a new agent.
    """
    # Check if agent with this ID already exists
    existing_agent = get_agent_by_agent_id(db, agent.agent_id)
    if existing_agent:
        raise HTTPException(status_code=400, detail="Agent with this ID already exists")

    return create_agent(db=db, agent=agent)


@router.put("/agents/{agent_id}", response_model=Agent)
def update_existing_agent(agent_id: int, agent_update: AgentUpdate, db: Session = Depends(get_db)):
    """
    Update an existing agent.
    """
    updated_agent = update_agent(db=db, agent_id=agent_id, agent_update=agent_update)
    if not updated_agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return updated_agent


@router.delete("/agents/{agent_id}")
def delete_existing_agent(agent_id: int, db: Session = Depends(get_db)):
    """
    Delete an agent.
    """
    if not delete_agent(db=db, agent_id=agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"message": "Agent deleted successfully"}


# Submission endpoints
@router.get("/submissions/", response_model=List[Submission])
def read_submissions(
    agent_id: Optional[int] = Query(None),
    question_id: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Get a list of submissions with optional filtering.
    """
    submissions = get_submissions(
        db,
        agent_id=agent_id,
        question_id=question_id,
        skip=skip,
        limit=limit
    )
    return submissions


@router.get("/submissions/{submission_id}", response_model=Submission)
def read_submission(submission_id: int, db: Session = Depends(get_db)):
    """
    Get a specific submission by ID.
    """
    submission = get_submission(db, submission_id)
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission


@router.post("/submissions/", response_model=Submission, status_code=status.HTTP_201_CREATED)
def create_new_submission(submission: SubmissionCreate, db: Session = Depends(get_db)):
    """
    Create a new submission.
    """
    try:
        return create_submission(db=db, submission=submission)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/submissions/{submission_id}", response_model=Submission)
def update_existing_submission(submission_id: int, submission_update: SubmissionUpdate, db: Session = Depends(get_db)):
    """
    Update an existing submission.
    """
    updated_submission = update_submission(db=db, submission_id=submission_id, submission_update=submission_update)
    if not updated_submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return updated_submission


@router.delete("/submissions/{submission_id}")
def delete_existing_submission(submission_id: int, db: Session = Depends(get_db)):
    """
    Delete a submission.
    """
    if not delete_submission(db=db, submission_id=submission_id):
        raise HTTPException(status_code=404, detail="Submission not found")
    return {"message": "Submission deleted successfully"}


# Score endpoints
@router.get("/scores/", response_model=List[Score])
def read_scores(
    submission_id: Optional[int] = Query(None),
    evaluator: Optional[str] = Query(None),
    score_type: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Get a list of scores with optional filtering.
    """
    scores = get_scores(
        db,
        submission_id=submission_id,
        evaluator=evaluator,
        score_type=score_type,
        skip=skip,
        limit=limit
    )
    return scores


@router.get("/scores/{score_id}", response_model=Score)
def read_score(score_id: int, db: Session = Depends(get_db)):
    """
    Get a specific score by ID.
    """
    score = get_score(db, score_id)
    if not score:
        raise HTTPException(status_code=404, detail="Score not found")
    return score


@router.post("/scores/", response_model=Score, status_code=status.HTTP_201_CREATED)
def create_new_score(score: ScoreCreate, db: Session = Depends(get_db)):
    """
    Create a new score.
    """
    try:
        return create_score(db=db, score=score)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/scores/{score_id}", response_model=Score)
def update_existing_score(score_id: int, score_update: ScoreUpdate, db: Session = Depends(get_db)):
    """
    Update an existing score.
    """
    updated_score = update_score(db=db, score_id=score_id, score_update=score_update)
    if not updated_score:
        raise HTTPException(status_code=404, detail="Score not found")
    return updated_score


@router.delete("/scores/{score_id}")
def delete_existing_score(score_id: int, db: Session = Depends(get_db)):
    """
    Delete a score.
    """
    if not delete_score(db=db, score_id=score_id):
        raise HTTPException(status_code=404, detail="Score not found")
    return {"message": "Score deleted successfully"}


# Specialized endpoints
@router.get("/questions/by-capability/{capability}", response_model=List[Question])
def read_questions_by_capability(capability: str, db: Session = Depends(get_db)):
    """
    Get questions filtered by capability.
    """
    questions = get_questions_by_capability(db, capability)
    return questions


@router.get("/questions/by-domain/{domain}", response_model=List[Question])
def read_questions_by_domain(domain: str, db: Session = Depends(get_db)):
    """
    Get questions filtered by domain.
    """
    questions = get_questions_by_domain(db, domain)
    return questions


@router.get("/submissions/by-agent/{agent_id}", response_model=List[Submission])
def read_submissions_by_agent(agent_id: int, db: Session = Depends(get_db)):
    """
    Get submissions by a specific agent.
    """
    submissions = get_submissions_by_agent(db, agent_id)
    return submissions


@router.get("/submissions/by-question/{question_id}", response_model=List[Submission])
def read_submissions_by_question(question_id: int, db: Session = Depends(get_db)):
    """
    Get submissions for a specific question.
    """
    submissions = get_submissions_by_question(db, question_id)
    return submissions


@router.get("/scores/by-agent/{agent_id}", response_model=List[Score])
def read_scores_by_agent(agent_id: int, db: Session = Depends(get_db)):
    """
    Get scores for a specific agent.
    """
    scores = get_scores_by_agent(db, agent_id)
    return scores


@router.get("/scores/by-question/{question_id}", response_model=List[Score])
def read_scores_by_question(question_id: int, db: Session = Depends(get_db)):
    """
    Get scores for a specific question.
    """
    scores = get_scores_by_question(db, question_id)
    return scores


# Ranking endpoints
@router.get("/rankings/", response_model=List[AgentRanking])
def get_overall_rankings(
    capability: Optional[str] = Query(None),
    domain: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Get agent rankings based on scores.
    Optionally filter by capability or domain.
    """
    rankings = get_agent_rankings(db, capability=capability, domain=domain)
    return rankings


@router.get("/rankings/by-capability/{capability}", response_model=List[AgentRanking])
def get_rankings_by_capability(capability: str, db: Session = Depends(get_db)):
    """
    Get agent rankings for a specific capability.
    """
    rankings = get_agent_rankings(db, capability=capability, domain=None)
    return rankings


@router.get("/rankings/by-domain/{domain}", response_model=List[AgentRanking])
def get_rankings_by_domain(domain: str, db: Session = Depends(get_db)):
    """
    Get agent rankings for a specific domain.
    """
    rankings = get_agent_rankings(db, capability=None, domain=domain)
    return rankings