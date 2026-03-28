import sqlite3
from datetime import datetime
from typing import List, Dict, Any
import os

DATABASE_PATH = "tasks.db"

def table_has_column(conn, table_name, column_name):
    """Check if a table has a specific column."""
    cursor = conn.cursor()
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = [row[1] for row in cursor.fetchall()]
    return column_name in columns

def init_db():
    """Initialize the database with required tables and handle schema migrations."""
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    # Create tasks table if it doesn't exist
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task TEXT NOT NULL,
        owner TEXT NOT NULL,
        deadline TEXT NOT NULL,
        priority TEXT DEFAULT 'Medium',
        status TEXT DEFAULT 'Pending',
        reasoning TEXT,
        pattern TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    
    # Migrate: Add missing columns if they don't exist
    migration_columns = {
        'priority': "TEXT DEFAULT 'Medium'",
        'status': "TEXT DEFAULT 'Pending'",
        'reasoning': "TEXT",
        'pattern': "TEXT"
    }
    
    for col_name, col_def in migration_columns.items():
        if not table_has_column(conn, 'tasks', col_name):
            try:
                cursor.execute(f"ALTER TABLE tasks ADD COLUMN {col_name} {col_def}")
                print(f"✅ Added column '{col_name}' to tasks table")
            except sqlite3.OperationalError as e:
                print(f"⚠️ Column '{col_name}' migration: {e}")
    
    # Create audit_logs table if it doesn't exist
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        event_type TEXT,
        task_id INTEGER,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    # Migrate: Add missing columns to audit_logs if they don't exist
    audit_migration_columns = {
        'event_type': "TEXT",
        'task_id': "INTEGER"
    }
    
    for col_name, col_def in audit_migration_columns.items():
        if not table_has_column(conn, 'audit_logs', col_name):
            try:
                cursor.execute(f"ALTER TABLE audit_logs ADD COLUMN {col_name} {col_def}")
                print(f"✅ Added column '{col_name}' to audit_logs table")
            except sqlite3.OperationalError as e:
                print(f"⚠️ Column '{col_name}' migration: {e}")
    
    conn.commit()
    return conn

def get_db_connection():
    """Get database connection."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def insert_task(task: str, owner: str, deadline: str, priority: str = "Medium", status: str = "Pending", reasoning: str = None, pattern: str = None) -> int:
    """Insert a task into the database."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        "INSERT INTO tasks (task, owner, deadline, priority, status, reasoning, pattern) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (task, owner, deadline, priority, status, reasoning, pattern)
    )
    conn.commit()
    task_id = cursor.lastrowid
    conn.close()
    return task_id

def get_all_tasks() -> List[Dict[str, Any]]:
    """Fetch all tasks from the database."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, task, owner, deadline, priority, status, reasoning, pattern, created_at FROM tasks")
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "id": r[0],
            "task": r[1],
            "owner": r[2],
            "deadline": r[3],
            "priority": r[4],
            "status": r[5],
            "reasoning": r[6],
            "pattern": r[7],
            "created_at": r[8]
        }
        for r in rows
    ]

def insert_audit_log(action: str, event_type: str = None, task_id: int = None) -> int:
    """Insert an audit log entry with optional structured event data."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        "INSERT INTO audit_logs (action, event_type, task_id) VALUES (?, ?, ?)",
        (action, event_type, task_id)
    )
    conn.commit()
    log_id = cursor.lastrowid
    conn.close()
    return log_id

def get_audit_logs() -> List[Dict[str, Any]]:
    """Fetch all audit logs."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, action, event_type, task_id, timestamp FROM audit_logs ORDER BY timestamp DESC")
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "id": r[0],
            "action": r[1],
            "event_type": r[2],
            "task_id": r[3],
            "timestamp": r[4]
        }
        for r in rows
    ]

def clear_all_tasks():
    """Clear all tasks (for testing)."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM tasks")
    conn.commit()
    conn.close()

def clear_all_logs():
    """Clear all logs (for testing)."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM audit_logs")
    conn.commit()
    conn.close()

def reset_database():
    """Drop and recreate entire database (for testing/demo resets)."""
    try:
        if os.path.exists(DATABASE_PATH):
            os.remove(DATABASE_PATH)
            print(f"✅ Deleted existing database file: {DATABASE_PATH}")
    except Exception as e:
        print(f"⚠️ Error deleting database: {e}")
    
    # Reinitialize
    init_db()
    print("✅ Database reset and reinitialized")
