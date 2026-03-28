# 🚀 AutoPilot AI

**AutoPilot AI** is a multi-agent workflow orchestration platform that transforms unstructured conversations into structured, assigned, and executable workflows.

It acts as an intelligent coordination layer between discussions and execution tools, ensuring that no task is missed, unassigned, or delayed.

---

## 🎯 Problem

In modern teams, meetings generate decisions — but execution fails due to:

* ❌ Unclear ownership of tasks
* ❌ Missed or forgotten action items
* ❌ Lack of visibility into progress
* ❌ Manual effort required to create tasks in tools like Jira or Slack

As a result, productivity drops and accountability is lost.

---

## 💡 Solution

AutoPilot AI solves this by:

👉 Converting conversations into structured workflows
👉 Assigning ownership intelligently
👉 Prioritizing tasks based on context
👉 Orchestrating execution across tools

Instead of executing tasks itself, AutoPilot AI **coordinates execution across teams and systems**.

---

## 🧠 System Architecture

### 🔹 Multi-Agent Pipeline

The backend is designed as a modular multi-agent system:

1. **Extraction Agent**

   * Parses meeting text
   * Identifies tasks, owners, and deadlines

2. **Reasoning Agent**

   * Interprets context
   * Refines extracted tasks

3. **Priority Agent**

   * Assigns priority (Low / Medium / High)

4. **Workflow Agent**

   * Structures tasks
   * Controls lifecycle and orchestration

---

### 🔹 Backend (FastAPI)

* Task lifecycle management:
  **Pending → Assigned → In Progress → Completed**

* Orchestration engine with:

  * State validation (state machine)
  * Dispatch logic
  * Failure detection (unassigned / overdue tasks)

* Audit system:

  * Structured logs (event_type, task_id)
  * Full traceability of decisions

* Health monitoring:

  * `/health/orchestration-readiness`
  * Detects blockers before execution

* Key APIs:

  * `POST /process-meeting`
  * `POST /assign-task/{id}`
  * `POST /dispatch-tasks`
  * `POST /mark-completed/{id}`
  * `GET /health/orchestration-readiness`

---

### 🔹 Frontend (React + Vite)

* Modern SaaS-style dashboard
* Task management interface
* Multi-agent visualization
* Audit trail panel
* Workflow health insights
* Integration simulation:

  * Jira (ticket creation)
  * Slack (notifications)
  * Calendar (scheduling)

---

## ✨ Key Features

* 🤖 Multi-agent AI workflow system
* 🧾 Automatic task extraction from conversations
* 👥 Smart assignment & delegation model
* 🔄 Workflow orchestration (not execution)
* 📊 Workflow health monitoring
* 🧠 Failure detection & recommendations
* 📜 Complete audit trail of all actions
* 🔗 Integration-ready architecture (Jira, Slack, Calendar)

---

## 🔄 Workflow Lifecycle

```text
Conversation Input
        ↓
Task Extraction (AI)
        ↓
Task Structuring & Prioritization
        ↓
Assignment to Owners
        ↓
Dispatch to Tools
        ↓
Execution Tracking
        ↓
Audit Logging & Monitoring
```

---

## 🛠 Tech Stack

| Layer     | Technology               |
| --------- | ------------------------ |
| Backend   | FastAPI (Python)         |
| Frontend  | React + Vite             |
| Database  | SQLite                   |
| AI Design | Multi-Agent Architecture |

---

## ⚙️ Setup Instructions

### 🔹 Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
python main.py
```

---

### 🔹 Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 🚀 Demo Flow

1. Paste meeting transcript
2. Click **Extract Tasks**
3. Review AI-generated tasks
4. Assign owners
5. Dispatch tasks
6. Monitor execution & audit logs

---

## 📊 Example Use Case

Input:

> "Rahul will prepare the report by Friday. Anita will update the documentation."

Output:

* Task 1: Prepare report → Rahul → Friday
* Task 2: Update documentation → Anita → Deadline assigned

---

## 📌 Future Scope

* Real integrations with:

  * Jira API
  * Slack API
  * Google Calendar

* AI-based:

  * Smart task assignment
  * Predictive prioritization
  * Workflow optimization

* Enterprise features:

  * Multi-team collaboration
  * Role-based access
  * Analytics dashboard

---

## 🧠 Design Philosophy

AutoPilot AI is built on one key idea:

> **“AI should not just generate — it should orchestrate.”**

---

## 👨‍💻 Project Vision

To build an intelligent system that bridges the gap between conversations and execution, enabling teams to operate with clarity, accountability, and speed.

---

## 🏁 Conclusion

AutoPilot AI is not just a task manager —
it is a **workflow orchestration engine designed for real-world team execution**.
