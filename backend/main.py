from fastapi import FastAPI, HTTPException, File, UploadFile
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import base64
import json
import re
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
from typing import List, Dict, Any
import tempfile
import subprocess
from pathlib import Path

# Import database and models
from db import (
    init_db,
    insert_task,
    get_all_tasks,
    insert_audit_log,
    get_audit_logs,
    clear_all_tasks,
    clear_all_logs,
    get_db_connection,
    reset_database
)
from models import (
    AssignTaskInput,
    LoginInput,
    LoginResponse,
    MeetingInput,
    TaskInput,
    ProcessingResponse,
    TaskList,
    AuditLogList
)

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="AutoPilot AI",
    description="Workflow orchestration system with a multi-agent AI pipeline",
    version="1.0.0"
)

# Add CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup():
    init_db()


def create_mock_token(email: str) -> str:
    """Create a lightweight demo token without adding JWT dependencies."""
    payload = f"{email}:{datetime.utcnow().isoformat()}"
    return base64.urlsafe_b64encode(payload.encode("utf-8")).decode("utf-8")


VALID_TASK_STATUSES = {"Pending", "Assigned", "In Progress", "Completed"}

# State machine: valid transitions
VALID_TRANSITIONS = {
    "Pending": {"Assigned"},
    "Assigned": {"In Progress", "Pending"},  # Can go back to Pending if unassigned
    "In Progress": {"Completed"},
    "Completed": set()  # No transitions from Completed
}


def success_response(message: str, data: Any = None, **extra: Any) -> Dict[str, Any]:
    """Return a consistent success response shape."""
    response = {
        "success": True,
        "message": message,
        "data": data,
    }
    response.update(extra)
    return response


def parse_task_reasoning(task: Dict[str, Any]) -> Dict[str, Any]:
    """Convert reasoning JSON into a list for API consumers."""
    parsed_task = dict(task)
    if parsed_task.get("reasoning") and isinstance(parsed_task["reasoning"], str):
        try:
            parsed_task["reasoning"] = json.loads(parsed_task["reasoning"])
        except Exception:
            parsed_task["reasoning"] = []
    elif not parsed_task.get("reasoning"):
        parsed_task["reasoning"] = []
    return parsed_task


def parse_deadline_value(deadline: str):
    """Best-effort deadline parsing for overdue detection."""
    if not deadline:
        return None

    value = deadline.strip().lower()
    now = datetime.now()

    if value in {"today"}:
        return now.replace(hour=23, minute=59, second=59, microsecond=0)
    if value in {"yesterday"}:
        return (now - timedelta(days=1)).replace(hour=23, minute=59, second=59, microsecond=0)
    if value in {"tomorrow"}:
        return (now + timedelta(days=1)).replace(hour=23, minute=59, second=59, microsecond=0)

    formats = [
        "%Y-%m-%d",
        "%Y-%m-%d %H:%M",
        "%Y/%m/%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
    ]

    for fmt in formats:
        try:
            return datetime.strptime(deadline.strip(), fmt)
        except ValueError:
            continue

    return None


def validate_transition(current_status: str, new_status: str) -> tuple[bool, str]:
    """Validate that a status transition is allowed."""
    if current_status not in VALID_TASK_STATUSES:
        return False, f"Current status '{current_status}' is invalid"
    
    if new_status not in VALID_TASK_STATUSES:
        return False, f"New status '{new_status}' is invalid"
    
    if new_status not in VALID_TRANSITIONS.get(current_status, set()):
        valid_next = VALID_TRANSITIONS.get(current_status, set())
        return False, f"Cannot transition from '{current_status}' to '{new_status}'. Valid transitions: {valid_next}"
    
    return True, ""


def get_unassigned_tasks() -> List[Dict[str, Any]]:
    """Get all unassigned tasks that block orchestration."""
    all_tasks = get_all_tasks()
    unassigned = []
    
    for task in all_tasks:
        owner = str(task.get("owner") or "").strip().lower()
        if owner in {"", "unassigned", "unknown"}:
            unassigned.append(enrich_task(task))
    
    return unassigned


def get_overdue_tasks() -> List[Dict[str, Any]]:
    """Get all overdue tasks that are not yet completed."""
    all_tasks = get_all_tasks()
    overdue = []
    
    for task in all_tasks:
        if task.get("status") == "Completed":
            continue
        
        deadline_str = str(task.get("deadline") or "").strip()
        deadline = parse_deadline_value(deadline_str)
        
        if deadline and deadline < datetime.now():
            overdue.append(enrich_task(task))
    
    return overdue


def validate_task_before_storage(task_data: Dict[str, Any]) -> tuple[bool, List[str]]:
    """Validate extracted task meets quality bar before storage."""
    issues = []
    
    task_desc = str(task_data.get("task", "")).strip()
    if not task_desc:
        issues.append("Task description is empty")
    
    owner = str(task_data.get("owner", "")).strip()
    if not owner or owner.lower() in {"unknown", ""}:
        issues.append("Owner is missing or marked 'Unknown'")
    
    deadline = str(task_data.get("deadline", "")).strip().lower()
    if deadline in {"", "tbd", "unknown", "none"}:
        issues.append("Deadline is vague (TBD/Unknown)")
    
    return len(issues) == 0, issues


def enrich_task(task: Dict[str, Any]) -> Dict[str, Any]:
    """Normalize task metadata for workflow monitoring."""
    parsed_task = parse_task_reasoning(task)
    owner = str(parsed_task.get("owner") or "").strip()
    normalized_owner = owner if owner else "Unassigned"
    deadline_value = str(parsed_task.get("deadline") or "").strip()
    parsed_deadline = parse_deadline_value(deadline_value)
    is_overdue = (
        parsed_deadline is not None
        and parsed_deadline < datetime.now()
        and parsed_task.get("status") != "Completed"
    )

    parsed_task["owner"] = normalized_owner
    parsed_task["is_unassigned"] = normalized_owner == "Unassigned"
    parsed_task["assignment_state"] = "Unassigned" if parsed_task["is_unassigned"] else "Assigned"
    parsed_task["is_overdue"] = is_overdue
    parsed_task["deadline_state"] = "Overdue" if is_overdue else "On Track"
    return parsed_task


def get_task_or_404(task_id: int) -> Dict[str, Any]:
    """Fetch a task or raise a 404 error."""
    all_tasks = get_all_tasks()
    task = next((item for item in all_tasks if item["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return enrich_task(task)


def update_task_record(task_id: int, task: str, owner: str, deadline: str, priority: str, status: str) -> Dict[str, Any]:
    """Persist a task update and return the updated record. Enforces state machine."""
    if status not in VALID_TASK_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status '{status}'")

    # Validate status transition
    existing = get_task_or_404(task_id)
    is_valid, reason = validate_transition(existing["status"], status)
    if not is_valid:
        raise HTTPException(status_code=400, detail=reason)

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "UPDATE tasks SET task=?, owner=?, deadline=?, priority=?, status=? WHERE id=?",
            (task, owner, deadline, priority, status, task_id)
        )
        conn.commit()
    finally:
        conn.close()

    return get_task_or_404(task_id)


def add_mock_dispatch_logs(task_id: int, owner: str) -> None:
    """Create mock integration logs for orchestration events."""
    insert_audit_log(f"Task {task_id} assigned to {owner}")
    insert_audit_log(f"Jira ticket created for task {task_id}")
    insert_audit_log(f"Slack notification sent for task {task_id}")
    insert_audit_log(f"Calendar event scheduled for task {task_id}")


@app.exception_handler(HTTPException)
async def http_exception_handler(_, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": str(exc.detail),
            "data": None,
        },
    )


@app.exception_handler(Exception)
async def generic_exception_handler(_, exc: Exception):
    insert_audit_log(f"Unexpected backend error: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal server error",
            "data": None,
        },
    )


def extract_with_gemini(text: str) -> List[Dict[str, Any]]:
    """Extract tasks using Gemini API. Returns empty list on failure or if API key not set."""
    try:
        import google.generativeai as genai
        
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            return []
        
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-pro')
        
        prompt = f"""Extract all actionable tasks from this meeting transcript. 
Return ONLY a valid JSON array with this exact structure (no markdown, no extra text):
[{{"task": "...", "owner": "...", "deadline": "..."}}]

If no clear tasks found, return empty array: []

Meeting text:
{text}"""
        
        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        try:
            tasks = json.loads(response_text)
            if isinstance(tasks, list) and all(isinstance(t, dict) for t in tasks):
                return tasks
        except json.JSONDecodeError:
            return []
        
        return []
    except Exception:
        return []


def extract_with_openai(text: str) -> List[Dict[str, Any]]:
    """Extract tasks using OpenAI API. Returns empty list on failure or if API key not set."""
    try:
        from openai import OpenAI
        
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            return []
        
        client = OpenAI(api_key=api_key)
        
        prompt = f"""Extract all actionable tasks from this meeting transcript. 
Return ONLY a valid JSON array with this exact structure (no markdown, no extra text):
[{{"task": "...", "owner": "...", "deadline": "..."}}]

If no clear tasks found, return empty array: []

Meeting text:
{text}"""
        
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=1000
        )
        
        response_text = response.choices[0].message.content.strip()
        
        try:
            tasks = json.loads(response_text)
            if isinstance(tasks, list) and all(isinstance(t, dict) for t in tasks):
                return tasks
        except json.JSONDecodeError:
            return []
        
        return []
    except Exception:
        return []


def try_llm_extraction(text: str) -> List[Dict[str, Any]]:
    """Try LLM-based extraction (Gemini → OpenAI). Returns empty list if both fail."""
    tasks = extract_with_gemini(text)
    if tasks:
        return tasks
    
    tasks = extract_with_openai(text)
    return tasks if tasks else []




def extraction_agent(text: str) -> List[Dict[str, Any]]:
    """Extract tasks from meeting text. Uses LLM if available, falls back to rule-based extraction."""
    tasks = []
    text = text.strip()
    
    # Try LLM extraction first
    llm_tasks = try_llm_extraction(text)
    if llm_tasks:
        for task_data in llm_tasks:
            if isinstance(task_data, dict) and "task" in task_data and "owner" in task_data:
                task_title = task_data.get("task", "").strip()
                tasks.append({
                    "task": task_title.title() if task_title else "",
                    "owner": task_data.get("owner", "Unknown").title(),
                    "deadline": task_data.get("deadline", "TBD"),
                    "pattern": "LLM Extraction",
                    "matched_sentence": task_title
                })
        if tasks:
            return tasks
    
    # Fall back to rule-based extraction
    sentences = re.split(r'[.!?]\s+', text)
    patterns = [
        (r'(\w+)\s+(?:will|needs to|is responsible for)\s+(.+?)\s+(?:by|before|on)\s+(\w+(?:\s+\w+)?)', "Action Pattern"),
        (r'(\w+)\s+to\s+(.+?)\s+(?:by|before|on)\s+(\w+(?:\s+\w+)?)', "Task Assignment Pattern"),
        (r'(\w+)\s*[-–]\s*(.+?)\s*[-–]\s*(\w+(?:\s+\w+)?)', "Structured Format"),
    ]
    
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
            
        for pattern, pattern_name in patterns:
            match = re.search(pattern, sentence, re.IGNORECASE)
            if match:
                owner = match.group(1).strip().title()
                action = match.group(2).strip().title()
                deadline = match.group(3).strip()
                
                tasks.append({
                    "task": action,
                    "owner": owner,
                    "deadline": deadline,
                    "pattern": pattern_name,
                    "matched_sentence": sentence
                })
                break
    
    # Final fallback: simple pattern extraction
    if not tasks:
        simple_pattern = r'(\w+)\s+(.+?)\s+(\w+)'
        for sentence in sentences:
            sentence = sentence.strip()
            if sentence and len(sentence.split()) >= 3:
                matches = re.findall(simple_pattern, sentence)
                for match in matches:
                    if match:
                        tasks.append({
                            "task": match[1].strip().title(),
                            "owner": match[0].strip().title(),
                            "deadline": match[2].strip(),
                            "pattern": "Fallback Pattern",
                            "matched_sentence": sentence
                        })
    
    return tasks


def reasoning_agent(tasks: List[Dict[str, Any]], original_text: str = "") -> List[Dict[str, Any]]:
    """Add reasoning/explanation to extracted tasks."""
    for task in tasks:
        reasoning = [
            f"Matched '{task.get('pattern', 'Unknown')}' pattern",
            f"Owner: '{task['owner']}'",
            f"Action: '{task['task']}'",
            f"Deadline: '{task['deadline']}'"
        ]
        task["reasoning"] = reasoning
    return tasks


def priority_agent(tasks: List[Dict[str, Any]], original_text: str = "") -> List[Dict[str, Any]]:
    """Assign priority levels based on urgency keywords."""
    high_priority_keywords = ["today", "urgent", "asap", "immediately", "critical", "high.?priority", "emergency"]
    low_priority_keywords = ["when you have time", "low priority", "eventually"]
    
    for task in tasks:
        priority = "Medium"
        text_to_check = original_text.lower() if original_text else task.get('matched_sentence', '').lower()
        
        for keyword in high_priority_keywords:
            if re.search(keyword, text_to_check, re.IGNORECASE):
                priority = "High"
                break
        
        if priority == "Medium":
            for keyword in low_priority_keywords:
                if re.search(keyword, text_to_check, re.IGNORECASE):
                    priority = "Low"
                    break
        
        task["priority"] = priority
        task["status"] = "Pending"
    
    return tasks


def workflow_agent(tasks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Save tasks to database in a Pending state. Validates quality before storage."""
    stored_tasks = []
    warnings = []
    
    for task_data in tasks:
        # Validate task quality
        is_valid, issues = validate_task_before_storage(task_data)
        
        if not is_valid:
            warnings.append({
                "task": task_data.get("task", "Unknown"),
                "issues": issues
            })
        
        reasoning_json = json.dumps(task_data.get("reasoning", []))
        
        task_id = insert_task(
            task=task_data["task"],
            owner=task_data.get("owner", "Unassigned"),
            deadline=task_data.get("deadline", "TBD"),
            priority=task_data.get("priority", "Medium"),
            status="Pending",
            reasoning=reasoning_json,
            pattern=task_data.get("pattern", "Unknown")
        )
        
        all_tasks = get_all_tasks()
        stored_task = next((t for t in all_tasks if t["id"] == task_id), None)
        
        if stored_task:
            stored_tasks.append(enrich_task(stored_task))
    
    if warnings:
        insert_audit_log(
            f"Extracted {len(stored_tasks)} task(s) with {len(warnings)} quality warning(s)",
            event_type="EXTRACTION_WITH_WARNINGS"
        )
    else:
        insert_audit_log(
            f"Extracted and validated {len(stored_tasks)} task(s)",
            event_type="EXTRACTION_SUCCESS"
        )
    
    return stored_tasks


def orchestrate_pipeline(text: str) -> List[Dict[str, Any]]:
    """Run multi-agent pipeline: extract → reason → prioritize → store."""
    tasks = extraction_agent(text)
    insert_audit_log(
        f"Extraction Agent found {len(tasks)} task candidate(s)",
        event_type="EXTRACTION_AGENT"
    )
    
    if not tasks:
        return []
    
    tasks = reasoning_agent(tasks, text)
    insert_audit_log(
        "Reasoning Agent explained task intent",
        event_type="REASONING_AGENT"
    )
    
    tasks = priority_agent(tasks, text)
    insert_audit_log(
        "Priority Agent assigned urgency levels",
        event_type="PRIORITY_AGENT"
    )
    
    tasks = workflow_agent(tasks)
    insert_audit_log(
        "Workflow Agent prepared tasks for orchestration",
        event_type="WORKFLOW_AGENT"
    )
    
    return tasks


@app.post("/login")
def login(data: LoginInput):
    """Simple demo-safe login route."""
    allowed_demo_users = {
        "demo@autopilot.ai": {
            "password": "demo123",
            "name": "Demo Operator",
        }
    }

    submitted_email = data.email.strip().lower()
    submitted_password = data.password.strip()
    user = allowed_demo_users.get(submitted_email)

    if not user or user["password"] != submitted_password:
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials. Use demo@autopilot.ai / demo123",
        )

    token = create_mock_token(submitted_email)
    insert_audit_log(f"User login: {submitted_email}", event_type="USER_LOGIN")

    return success_response(
        message="Login successful",
        data={"token": token, "user": {"email": submitted_email, "name": user["name"]}},
        token=token,
        user={"email": submitted_email, "name": user["name"]},
    )

@app.post("/process-meeting")
def process_meeting(data: MeetingInput):
    """Process a meeting transcript through the multi-agent pipeline."""
    if not data.text or not data.text.strip():
        raise HTTPException(status_code=400, detail="Meeting text cannot be empty")

    stored_tasks = orchestrate_pipeline(data.text)
    if not stored_tasks:
        return {
            "success": False,
            "message": "No tasks could be orchestrated from the meeting text",
            "data": {"tasks": [], "task_count": 0},
            "task_count": 0,
            "tasks": [],
            "error": "Pattern matching failed - please use format: 'Name will do X by Date'",
        }

    insert_audit_log("Tasks extracted from meeting", event_type="MEETING_EXTRACTED")
    insert_audit_log(
        f"Successfully orchestrated {len(stored_tasks)} task(s) from meeting input",
        event_type="MEETING_PROCESSED"
    )
    return success_response(
        message=f"Successfully orchestrated {len(stored_tasks)} task(s)",
        data={"tasks": stored_tasks, "task_count": len(stored_tasks)},
        task_count=len(stored_tasks),
        tasks=stored_tasks,
    )


@app.post("/extract-tasks")
def extract_tasks(data: MeetingInput):
    """Alias route for task extraction."""
    return process_meeting(data)


@app.get("/tasks")
def get_tasks():
    """Get all tasks."""
    tasks = [enrich_task(task) for task in get_all_tasks()]
    return success_response(
        message="Tasks retrieved successfully",
        data={"tasks": tasks, "count": len(tasks)},
        count=len(tasks),
        tasks=tasks,
    )


@app.get("/logs")
def get_logs():
    """Get audit logs."""
    logs = get_audit_logs()
    return success_response(
        message="Audit logs retrieved successfully",
        data={"logs": logs, "count": len(logs)},
        count=len(logs),
        logs=logs,
    )


@app.put("/tasks/{task_id}")
def update_task(task_id: int, task_input: TaskInput):
    """Update a task."""
    existing_task = get_task_or_404(task_id)
    updated_task = update_task_record(
        task_id=task_id,
        task=task_input.task or existing_task["task"],
        owner=task_input.owner or existing_task["owner"],
        deadline=task_input.deadline or existing_task["deadline"],
        priority=task_input.priority or existing_task["priority"],
        status=task_input.status or existing_task["status"],
    )
    insert_audit_log(f"Updated task {task_id}", event_type="TASK_UPDATED", task_id=task_id)
    return success_response(
        message="Task updated successfully",
        data=updated_task,
        task=updated_task,
    )


@app.delete("/tasks/{task_id}")
def delete_task(task_id: int):
    """Delete a task."""
    get_task_or_404(task_id)
    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("DELETE FROM tasks WHERE id=?", (task_id,))
        conn.commit()
    finally:
        conn.close()

    insert_audit_log(f"Deleted task {task_id}", event_type="TASK_DELETED", task_id=task_id)
    return success_response(message="Task deleted successfully", data={"task_id": task_id})


@app.post("/reset", description="Clear all data (testing only)")
def reset_all():
    """Reset the database."""
    reset_database()
    insert_audit_log("Database reset", event_type="DATABASE_RESET")
    return success_response(message="Database reset successfully", data={})


@app.post("/assign-task/{task_id}")
def assign_task(task_id: int, payload: AssignTaskInput):
    """Assign a task to an owner and update status to Assigned."""
    existing_task = get_task_or_404(task_id)
    owner = payload.owner.strip()
    
    if not owner:
        raise HTTPException(status_code=400, detail="Owner is required")
    
    # Cannot reassign completed or in-progress tasks
    if existing_task["status"] in {"Completed", "In Progress"}:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot assign task with status '{existing_task['status']}'"
        )

    updated_task = update_task_record(
        task_id=task_id,
        task=existing_task["task"],
        owner=owner,
        deadline=existing_task["deadline"],
        priority=existing_task["priority"],
        status="Assigned",
    )
    
    insert_audit_log(
        f"Task {task_id} assigned to {owner}",
        event_type="TASK_ASSIGNED",
        task_id=task_id
    )
    
    return success_response(
        message="Task assigned successfully",
        data=updated_task,
        task=updated_task,
    )


@app.post("/dispatch-tasks")
def dispatch_tasks():
    """Dispatch all assigned tasks to their respective owners and move to In Progress."""
    tasks = get_all_tasks()
    if not tasks:
        return success_response(
            message="No tasks available to dispatch",
            data={"count": 0, "dispatched": []},
        )

    dispatched_tasks = []
    unassigned_count = 0
    
    for task in tasks:
        # Only dispatch tasks that are in "Assigned" state
        if task["status"] != "Assigned":
            continue
        
        owner = task["owner"] if task["owner"] and str(task["owner"]).strip() else "Unassigned"
        
        # Check for unassigned tasks
        if owner == "Unassigned":
            unassigned_count += 1
            insert_audit_log(
                f"Skipped dispatch: Task {task['id']} is unassigned",
                event_type="DISPATCH_SKIPPED",
                task_id=task["id"]
            )
            continue
        
        # Move to "In Progress" to indicate dispatch confirmation
        updated_task = update_task_record(
            task_id=task["id"],
            task=task["task"],
            owner=owner,
            deadline=task["deadline"],
            priority=task["priority"],
            status="In Progress",  # ← Changed from "Assigned"
        )
        dispatched_tasks.append(updated_task)
        
        # Log mock integration events
        add_mock_dispatch_logs(task["id"], owner)
        insert_audit_log(
            f"Task {task['id']} dispatched to {owner} and moved to In Progress",
            event_type="TASK_DISPATCHED",
            task_id=task["id"]
        )

    if unassigned_count > 0:
        insert_audit_log(
            f"Dispatch complete: {len(dispatched_tasks)} dispatched, {unassigned_count} skipped (unassigned)",
            event_type="DISPATCH_SUMMARY"
        )
    else:
        insert_audit_log(
            f"All {len(dispatched_tasks)} assigned tasks dispatched successfully",
            event_type="DISPATCH_SUMMARY"
        )
    
    return success_response(
        message=f"Dispatched {len(dispatched_tasks)} task(s) to In Progress state" + 
                (f" ({unassigned_count} unassigned task(s) skipped)" if unassigned_count > 0 else ""),
        data={"tasks": dispatched_tasks, "count": len(dispatched_tasks), "skipped": unassigned_count},
        count=len(dispatched_tasks),
        tasks=dispatched_tasks,
    )


@app.post("/mark-completed/{task_id}")
def mark_task_completed(task_id: int):
    """Mark a task as completed. Only allowed from In Progress or Assigned states."""
    existing_task = get_task_or_404(task_id)
    
    # Only allow completion from In Progress or Assigned states
    if existing_task["status"] not in {"In Progress", "Assigned"}:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot complete task with status '{existing_task['status']}'. "
                   f"Task must be 'In Progress' or 'Assigned'."
        )
    
    completed_task = update_task_record(
        task_id=task_id,
        task=existing_task["task"],
        owner=existing_task["owner"],
        deadline=existing_task["deadline"],
        priority=existing_task["priority"],
        status="Completed",
    )
    
    insert_audit_log(
        f"Task {task_id} marked as Completed by {existing_task['owner']}",
        event_type="TASK_COMPLETED",
        task_id=task_id
    )
    
    return success_response(
        message="Task marked as completed",
        data=completed_task,
        task=completed_task,
    )


@app.get("/health/orchestration-readiness")
def orchestration_readiness():
    """Check if system is ready to dispatch all tasks."""
    all_tasks = [enrich_task(t) for t in get_all_tasks()]
    
    unassigned = get_unassigned_tasks()
    overdue = get_overdue_tasks()
    pending = [t for t in all_tasks if t["status"] == "Pending"]
    assigned = [t for t in all_tasks if t["status"] == "Assigned"]
    in_progress = [t for t in all_tasks if t["status"] == "In Progress"]
    completed = [t for t in all_tasks if t["status"] == "Completed"]
    
    ready_to_dispatch = len(unassigned) == 0 and len(overdue) == 0 and len(assigned) > 0
    
    blockers = []
    if len(unassigned) > 0:
        blockers.append({
            "type": "unassigned_tasks",
            "severity": "high",
            "count": len(unassigned),
            "message": f"{len(unassigned)} task(s) have no owner assigned",
            "tasks": [{"id": t["id"], "task": t["task"]} for t in unassigned]
        })
    
    if len(overdue) > 0:
        blockers.append({
            "type": "overdue_tasks",
            "severity": "high",
            "count": len(overdue),
            "message": f"{len(overdue)} task(s) are past their deadline",
            "tasks": [{"id": t["id"], "task": t["task"], "deadline": t["deadline"]} for t in overdue]
        })
    
    return success_response(
        message="Orchestration readiness report",
        data={
            "ready_to_dispatch": ready_to_dispatch,
            "total_tasks": len(all_tasks),
            "pending": len(pending),
            "assigned": len(assigned),
            "in_progress": len(in_progress),
            "completed": len(completed),
            "unassigned_count": len(unassigned),
            "overdue_count": len(overdue),
            "blocker_count": len(blockers),
            "blockers": blockers,
            "recommendation": (
                "All systems ready for dispatch!" if ready_to_dispatch
                else "Resolve blockers before dispatching tasks"
            )
        }
    )


@app.get("/health")
def health_check():
    """Health check."""
    return success_response(
        message="Service is healthy",
        data={"status": "healthy", "timestamp": datetime.now().isoformat()},
        status="healthy",
    )

def extract_audio_to_text(video_path: str) -> str:
    """Extract audio from video and convert to text using Whisper."""
    try:
        from faster_whisper import WhisperModel
        
        video_path_lower = video_path.lower()
        is_audio_only = video_path_lower.endswith(('.wav', '.mp3', '.m4a', '.aac', '.flac'))
        
        audio_temp_path = None
        
        if not is_audio_only:
            try:
                from moviepy.editor import VideoFileClip
                
                video = VideoFileClip(video_path)
                if video.audio is None:
                    return ""
                
                audio_temp_path = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
                video.audio.write_audiofile(audio_temp_path, verbose=False, logger=None)
                video.close()
                
                audio_to_transcribe = audio_temp_path
            except Exception:
                audio_temp_path = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
                try:
                    subprocess.run(
                        ['ffmpeg', '-i', video_path, '-q:a', '9', '-n', audio_temp_path],
                        capture_output=True,
                        timeout=300
                    )
                    audio_to_transcribe = audio_temp_path
                except Exception:
                    return ""
        else:
            audio_to_transcribe = video_path
        
        try:
            model = WhisperModel("base", device="cpu")
            segments, info = model.transcribe(audio_to_transcribe, beam_size=5)
            
            transcript = " ".join(segment.text for segment in segments).strip()
            
            if audio_temp_path and os.path.exists(audio_temp_path):
                os.remove(audio_temp_path)
            
            return transcript
        except Exception:
            if audio_temp_path and os.path.exists(audio_temp_path):
                os.remove(audio_temp_path)
            return ""
    
    except Exception:
        return ""


@app.post("/upload-video")
async def upload_video(file: UploadFile = File(...)):
    """Upload meeting video and extract tasks."""
    allowed_extensions = {
        'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv', 'm4v',
        'wav', 'mp3', 'm4a', 'aac', 'flac', 'ogg'
    }

    file_ext = Path(file.filename).suffix.lstrip('.').lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file_ext}"
        )

    temp_file = tempfile.NamedTemporaryFile(suffix=f".{file_ext}", delete=False)
    try:
        contents = await file.read()
        temp_file.write(contents)
        temp_file.close()

        insert_audit_log(f"Video upload received: {file.filename}", event_type="VIDEO_UPLOADED")

        transcript = extract_audio_to_text(temp_file.name)
        if not transcript:
            insert_audit_log(
                f"Video processing failed: {file.filename} - No transcript",
                event_type="VIDEO_TRANSCRIPTION_FAILED"
            )
            raise HTTPException(
                status_code=400,
                detail="Could not extract transcript. Ensure video has clear audio."
            )

        stored_tasks = orchestrate_pipeline(transcript)
        insert_audit_log(
            f"Video processed and orchestrated: {file.filename} - {len(stored_tasks)} task(s)",
            event_type="VIDEO_PROCESSED"
        )

        return success_response(
            message=f"Successfully orchestrated {len(stored_tasks)} task(s) from uploaded media",
            data={
                "filename": file.filename,
                "transcript_length": len(transcript),
                "transcript": transcript,
                "task_count": len(stored_tasks),
                "tasks": stored_tasks,
            },
            filename=file.filename,
            transcript_length=len(transcript),
            transcript=transcript,
            task_count=len(stored_tasks),
            tasks=stored_tasks,
        )
    finally:
        if os.path.exists(temp_file.name):
            os.remove(temp_file.name)


@app.get("/")
def root():
    """API info."""
    return success_response(
        message="AutoPilot AI workflow orchestration API",
        data={"name": "AutoPilot AI", "version": "1.0.0"},
        name="AutoPilot AI",
        version="1.0.0",
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
