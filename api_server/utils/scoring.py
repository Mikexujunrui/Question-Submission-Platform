"""
Scoring and ranking algorithms for the MATVER question bank system.
"""

from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from ..database.crud import get_scores_by_agent, get_scores_by_question
from ..models.database import Score


def calculate_composite_score(scores: List[Score]) -> Dict[str, float]:
    """
    Calculate composite scores from individual scores.

    Args:
        scores: List of Score objects

    Returns:
        Dictionary with composite scores by category
    """
    if not scores:
        return {}

    # Group scores by type
    scores_by_type: Dict[str, List[Score]] = {}
    for score in scores:
        score_type = score.score_type
        if score_type not in scores_by_type:
            scores_by_type[score_type] = []
        scores_by_type[score_type].append(score)

    # Calculate average for each type
    composite_scores = {}
    for score_type, score_list in scores_by_type.items():
        total_weighted_score = sum(s.score_value * s.max_score for s in score_list)
        total_max_score = sum(s.max_score for s in score_list)

        if total_max_score > 0:
            avg_score = total_weighted_score / total_max_score
            composite_scores[f"{score_type}_avg"] = avg_score
            composite_scores[f"{score_type}_total"] = total_weighted_score
            composite_scores[f"{score_type}_max_possible"] = total_max_score

    # Calculate overall score
    total_weighted_score = sum(s.score_value * s.max_score for s in scores)
    total_max_score = sum(s.max_score for s in scores)

    if total_max_score > 0:
        overall_avg = total_weighted_score / total_max_score
        composite_scores["overall_avg"] = overall_avg
        composite_scores["overall_total"] = total_weighted_score

    return composite_scores


def calculate_efficiency_score(submission_metadata: Dict[str, Any]) -> float:
    """
    Calculate efficiency score based on submission metadata.

    Args:
        submission_metadata: Metadata about the submission

    Returns:
        Efficiency score between 0 and 1
    """
    # Default to neutral score if no metadata
    if not submission_metadata:
        return 0.5

    # Extract timing and resource usage data
    duration_ms = submission_metadata.get("duration_ms", 0)
    token_usage = submission_metadata.get("token_usage", 0)
    turn_count = submission_metadata.get("turn_count", 0)

    # Define maximum acceptable values
    max_duration_ms = 300000  # 5 minutes
    max_tokens = 100000  # 100k tokens
    max_turns = 50  # 50 turns

    # Calculate efficiency score based on normalized values (lower is better)
    duration_efficiency = max(0, 1 - (duration_ms / max_duration_ms))
    token_efficiency = max(0, 1 - (token_usage / max_tokens))
    turn_efficiency = max(0, 1 - (turn_count / max_turns))

    # Weight the different efficiency metrics
    overall_efficiency = (
        0.4 * duration_efficiency +
        0.3 * token_efficiency +
        0.3 * turn_efficiency
    )

    return max(0.0, min(1.0, overall_efficiency))


def evaluate_submission_accuracy(
    submission_answer: str,
    reference_answers: List[Dict[str, Any]],
    scoring_checklist: List[Dict[str, Any]]
) -> Tuple[float, List[Dict[str, Any]]]:
    """
    Evaluate the accuracy of a submission against reference answers and scoring checklist.

    Args:
        submission_answer: The agent's answer
        reference_answers: List of reference answers with criteria
        scoring_checklist: List of scoring checklist items

    Returns:
        Tuple of (accuracy_score, list_of_evaluation_details)
    """
    # For now, we'll return a dummy implementation that would be replaced
    # with actual LLM-based evaluation in a real system
    evaluation_details = []

    # Count how many items in the scoring checklist were satisfied
    satisfied_items = 0
    total_items = len(scoring_checklist) if scoring_checklist else 1

    # In a real implementation, we would use an LLM to evaluate each checklist item
    # against the submission answer. For now, we'll simulate this.
    for item in (scoring_checklist or [{"id": "default", "criterion": "Valid response", "axis": "correctness"}]):
        # Simulate evaluation - in reality this would use an LLM
        evaluation_detail = {
            "id": item.get("id", "unknown"),
            "criterion": item.get("criterion", ""),
            "axis": item.get("axis", "correctness"),
            "passed": True,  # Placeholder - would be determined by LLM eval
            "feedback": f"Evaluation of '{item.get('criterion', '')}' passed"
        }
        evaluation_details.append(evaluation_detail)
        satisfied_items += 1

    accuracy_score = satisfied_items / total_items if total_items > 0 else 0.0
    return min(1.0, accuracy_score), evaluation_details


def rank_agents_by_performance(agent_scores: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Rank agents based on their performance scores.

    Args:
        agent_scores: List of agent performance data

    Returns:
        Ranked list of agents
    """
    # Sort agents by overall average score (descending), then by number of questions completed (descending)
    ranked_agents = sorted(
        agent_scores,
        key=lambda x: (x.get('avg_score', 0), x.get('num_questions_completed', 0)),
        reverse=True
    )

    # Add rank positions
    for i, agent in enumerate(ranked_agents):
        agent['rank'] = i + 1

    return ranked_agents


def compute_challenge_level_adjustment(difficulty: str, score: float) -> float:
    """
    Adjust score based on question difficulty.

    Args:
        difficulty: Level of difficulty ('easy', 'medium', 'hard', 'expert')
        score: Original score

    Returns:
        Adjusted score
    """
    difficulty_multipliers = {
        'easy': 0.8,
        'medium': 1.0,
        'hard': 1.2,
        'expert': 1.5
    }

    multiplier = difficulty_multipliers.get(difficulty.lower(), 1.0)
    adjusted_score = score * multiplier

    # Cap adjusted score at 1.0
    return min(1.0, adjusted_score)