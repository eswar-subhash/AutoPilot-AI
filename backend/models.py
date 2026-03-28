from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class TaskInput(BaseModel):
    """Task input model with validation."""
    task: str = Field(..., min_length=1, max_length=500, description="Task description")
    owner: str = Field(..., min_length=1, max_length=100, description="Task owner name")
    deadline: str = Field(..., min_length=1, max_length=100, description="Task deadline")
    priority: str = Field(default="Medium", pattern="^(Low|Medium|High)$", description="Task priority level")
    status: str = Field(default="Pending", pattern="^(Pending|Assigned|In Progress|Completed)$", description="Task status")


class Task(BaseModel):
    """Task response model."""
    id: int
    task: str
    owner: str
    deadline: str
    priority: str
    status: str
    created_at: str


class TaskList(BaseModel):
    """List of tasks."""
    tasks: List[Task]


class MeetingInput(BaseModel):
    """Meeting transcript input model."""
    text: str


class LoginInput(BaseModel):
    """Login request model."""
    email: str
    password: str


class AssignTaskInput(BaseModel):
    """Assign-task request model."""
    owner: str


class UserInfo(BaseModel):
    """Authenticated user model."""
    email: str
    name: str


class LoginResponse(BaseModel):
    """Login response model."""
    success: bool
    token: str
    user: UserInfo
    message: str


class TaskExtraction(BaseModel):
    """Task extraction response model."""
    tasks: List[TaskInput]


class AuditLog(BaseModel):
    """Audit log response model."""
    id: int
    action: str
    timestamp: str


class AuditLogList(BaseModel):
    """List of audit logs."""
    logs: List[AuditLog]


class ProcessingResponse(BaseModel):
    """Processing response model."""
    success: bool
    message: str
    task_count: int
    tasks: Optional[List[Task]] = None
    error: Optional[str] = None
