from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from typing import List, Optional
from models.database import Question, Agent, Submission, Score
from schemas.base import (
    QuestionCreate, QuestionUpdate, AgentCreate, AgentUpdate,
    SubmissionCreate, SubmissionUpdate, ScoreCreate, ScoreUpdate
)


# Question CRUD operations
def get_question(db: Session, question_id: int) -> Optional[Question]:
    return db.query(Question).filter(Question.id == question_id).first()


def get_question_by_question_id(db: Session, question_id: str) -> Optional[Question]:
    return db.query(Question).filter(Question.question_id == question_id).first()


def get_questions(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    capability: Optional[str] = None,
    domain: Optional[str] = None
) -> List[Question]:
    query = db.query(Question)
    if capability:
        query = query.filter(Question.capability == capability)
    if domain:
        query = query.filter(Question.domain == domain)
    return query.offset(skip).limit(limit).all()


def create_question(db: Session, question: QuestionCreate) -> Question:
    db_question = Question(**question.model_dump())
    db.add(db_question)
    db.commit()
    db.refresh(db_question)
    return db_question


def update_question(db: Session, question_id: int, question_update: QuestionUpdate) -> Optional[Question]:
    db_question = get_question(db, question_id)
    if db_question:
        update_data = question_update.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_question, field, value)
        db.commit()
        db.refresh(db_question)
    return db_question


def delete_question(db: Session, question_id: int) -> bool:
    db_question = get_question(db, question_id)
    if db_question:
        db.delete(db_question)
        db.commit()
        return True
    return False


# Agent CRUD operations
def get_agent(db: Session, agent_id: int) -> Optional[Agent]:
    return db.query(Agent).filter(Agent.id == agent_id).first()


def get_agent_by_agent_id(db: Session, agent_id: str) -> Optional[Agent]:
    return db.query(Agent).filter(Agent.agent_id == agent_id).first()


def get_agents(db: Session, skip: int = 0, limit: int = 100) -> List[Agent]:
    return db.query(Agent).offset(skip).limit(limit).all()


def create_agent(db: Session, agent: AgentCreate) -> Agent:
    db_agent = Agent(**agent.model_dump())
    db.add(db_agent)
    db.commit()
    db.refresh(db_agent)
    return db_agent


def update_agent(db: Session, agent_id: int, agent_update: AgentUpdate) -> Optional[Agent]:
    db_agent = get_agent(db, agent_id)
    if db_agent:
        update_data = agent_update.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_agent, field, value)
        db.commit()
        db.refresh(db_agent)
    return db_agent


def delete_agent(db: Session, agent_id: int) -> bool:
    db_agent = get_agent(db, agent_id)
    if db_agent:
        db.delete(db_agent)
        db.commit()
        return True
    return False


# Submission CRUD operations
def get_submission(db: Session, submission_id: int) -> Optional[Submission]:
    return db.query(Submission).filter(Submission.id == submission_id).first()


def get_submissions(
    db: Session,
    agent_id: Optional[int] = None,
    question_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100
) -> List[Submission]:
    query = db.query(Submission)
    if agent_id:
        query = query.filter(Submission.agent_id == agent_id)
    if question_id:
        query = query.filter(Submission.question_id == question_id)
    return query.offset(skip).limit(limit).all()


def create_submission(db: Session, submission: SubmissionCreate) -> Submission:
    # Verify that the agent and question exist
    agent = get_agent(db, submission.agent_id)
    question = get_question(db, submission.question_id)

    if not agent or not question:
        raise ValueError("Agent or question not found")

    db_submission = Submission(**submission.model_dump())
    db.add(db_submission)
    db.commit()
    db.refresh(db_submission)
    return db_submission


def update_submission(db: Session, submission_id: int, submission_update: SubmissionUpdate) -> Optional[Submission]:
    db_submission = get_submission(db, submission_id)
    if db_submission:
        update_data = submission_update.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_submission, field, value)
        db.commit()
        db.refresh(db_submission)
    return db_submission


def delete_submission(db: Session, submission_id: int) -> bool:
    db_submission = get_submission(db, submission_id)
    if db_submission:
        # Delete associated scores first
        db.query(Score).filter(Score.submission_id == submission_id).delete()
        db.delete(db_submission)
        db.commit()
        return True
    return False


# Score CRUD operations
def get_score(db: Session, score_id: int) -> Optional[Score]:
    return db.query(Score).filter(Score.id == score_id).first()


def get_scores(
    db: Session,
    submission_id: Optional[int] = None,
    evaluator: Optional[str] = None,
    score_type: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
) -> List[Score]:
    query = db.query(Score)
    if submission_id:
        query = query.filter(Score.submission_id == submission_id)
    if evaluator:
        query = query.filter(Score.evaluator == evaluator)
    if score_type:
        query = query.filter(Score.score_type == score_type)
    return query.offset(skip).limit(limit).all()


def create_score(db: Session, score: ScoreCreate) -> Score:
    # Verify that the submission exists
    submission = get_submission(db, score.submission_id)
    if not submission:
        raise ValueError("Submission not found")

    # Get question and agent IDs from submission for denormalization
    question_id = submission.question_id
    agent_id = submission.agent_id

    db_score = Score(
        **score.model_dump(),
        question_id=question_id,
        agent_id=agent_id
    )
    db.add(db_score)
    db.commit()
    db.refresh(db_score)
    return db_score


def update_score(db: Session, score_id: int, score_update: ScoreUpdate) -> Optional[Score]:
    db_score = get_score(db, score_id)
    if db_score:
        update_data = score_update.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_score, field, value)
        db.commit()
        db.refresh(db_score)
    return db_score


def delete_score(db: Session, score_id: int) -> bool:
    db_score = get_score(db, score_id)
    if db_score:
        db.delete(db_score)
        db.commit()
        return True
    return False


# Additional utility functions
def get_questions_by_capability(db: Session, capability: str) -> List[Question]:
    return db.query(Question).filter(Question.capability == capability).all()


def get_questions_by_domain(db: Session, domain: str) -> List[Question]:
    return db.query(Question).filter(Question.domain == domain).all()


def get_submissions_by_agent(db: Session, agent_id: int) -> List[Submission]:
    return db.query(Submission).filter(Submission.agent_id == agent_id).all()


def get_submissions_by_question(db: Session, question_id: int) -> List[Submission]:
    return db.query(Submission).filter(Submission.question_id == question_id).all()


def get_scores_by_submission(db: Session, submission_id: int) -> List[Score]:
    return db.query(Score).filter(Score.submission_id == submission_id).all()


def get_scores_by_agent(db: Session, agent_id: int) -> List[Score]:
    return db.query(Score).filter(Score.agent_id == agent_id).all()


def get_scores_by_question(db: Session, question_id: int) -> List[Score]:
    return db.query(Score).filter(Score.question_id == question_id).all()


def get_agent_rankings(
    db: Session,
    capability: Optional[str] = None,
    domain: Optional[str] = None
):
    """
    Get agent rankings based on scores.
    Optionally filter by capability or domain.
    """
    query = db.query(
        Agent.id.label('agent_id'),
        Agent.name.label('agent_name'),
        Agent.framework.label('agent_framework'),
        Agent.llm_model.label('agent_llm_model'),
        func.sum(Score.score_value * Score.max_score).label('total_score'),
        func.avg(Score.score_value).label('avg_score'),
        func.count(Submission.id).label('num_submissions'),
        func.count(func.distinct(Submission.question_id)).label('num_questions_completed')
    ).select_from(Agent)\
     .join(Submission, Agent.id == Submission.agent_id)\
     .join(Score, Submission.id == Score.submission_id)\
     .group_by(Agent.id, Agent.name, Agent.framework, Agent.llm_model)

    # Apply filters if provided
    if capability or domain:
        query = query.join(Question, Submission.question_id == Question.id)
        if capability:
            query = query.filter(Question.capability == capability)
        if domain:
            query = query.filter(Question.domain == domain)

    results = query.all()

    # Convert to dict format
    rankings = []
    for row in results:
        rankings.append({
            'agent_id': row.agent_id,
            'agent_name': row.agent_name,
            'agent_framework': row.agent_framework,
            'agent_llm_model': row.agent_llm_model,
            'total_score': float(row.total_score or 0),
            'avg_score': float(row.avg_score or 0),
            'num_submissions': row.num_submissions,
            'num_questions_completed': row.num_questions_completed
        })

    # Sort by average score and then by number of completed questions
    rankings.sort(key=lambda x: (x['avg_score'], x['num_questions_completed']), reverse=True)

    return rankings