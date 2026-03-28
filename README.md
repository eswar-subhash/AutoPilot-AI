# Frontend Documentation

## 📂 File Structure

```
frontend/
├── public/               # Static assets
├── src/
│   ├── App.jsx          # Main React component
│   ├── App.css          # Component styles
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── package.json         # Dependencies
├── vite.config.js       # Vite configuration
└── index.html           # HTML template
```

## 🚀 Installation & Setup

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

Access at: `http://localhost:5173`

### 3. Build for Production

```bash
npm run build
```

Output in `dist/` folder

## 🎨 Component Structure

### App.jsx - Main Component

The entire application is a single React component with state management for:

```javascript
const [meetingText, setMeetingText] = useState('')      // Input text
const [tasks, setTasks] = useState([])                  // Extracted tasks
const [logs, setLogs] = useState([])                    // Audit logs
const [loading, setLoading] = useState(false)           // Loading state
const [error, setError] = useState('')                  // Error messages
const [success, setSuccess] = useState('')              // Success messages
const [activeTab, setActiveTab] = useState('tasks')     // Current tab
```

### Key Functions

#### `processMeeting()`
Sends meeting text to backend for processing

```javascript
const processMeeting = async () => {
  const response = await fetch('http://localhost:8000/process-meeting', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: meetingText })
  })
  const data = await response.json()
  // Update tasks and logs
}
```

#### `fetchTasks()`
Get all tasks from backend

```javascript
const fetchTasks = async () => {
  const response = await fetch('http://localhost:8000/tasks')
  const data = await response.json()
  setTasks(data.tasks)
}
```

#### `fetchLogs()`
Get audit logs from backend

```javascript
const fetchLogs = async () => {
  const response = await fetch('http://localhost:8000/logs')
  const data = await response.json()
  setLogs(data.logs)
}
```

#### `updateTaskStatus(taskId, newStatus)`
Mark task as Done or Pending

```javascript
const updateTaskStatus = async (taskId, newStatus) => {
  // PUT request to update status
  // Refresh tasks and logs
}
```

#### `deleteTask(taskId)`
Remove a task

```javascript
const deleteTask = async (taskId) => {
  // DELETE request
  // Refresh tasks and logs
}
```

#### `resetDatabase()`
Clear all data (admin function)

```javascript
const resetDatabase = async () => {
  // POST /reset endpoint
}
```

## 🎨 UI Sections

### Header
- Logo and title
- Reset database button

### Main Content Grid
- Left column: Input form
- Right column: Results with tabs

### Input Section
- Textarea for meeting transcript
- Hint text with supported format
- Extract button

### Results Section
- Tabs: Tasks | Audit Logs
- Task cards with management options
- Logs list with timestamps

### Task Card Components
```
┌─────────────────────────────────┐
│ Task Title        [High] [Pending]  │
├─────────────────────────────────┤
│ Owner: Name       │ Deadline: Date  │
│ Created: Timestamp              │
├─────────────────────────────────┤
│ [✅ Mark Done] [🗑️ Delete]       │
└─────────────────────────────────┘
```

### Log Entry Component
```
┌──────────────────────────────┐
│ 2024-03-26 10:30:00          │
│ Processed meeting and        │
│ extracted 2 task(s)          │
└──────────────────────────────┘
```

## 🎨 Styling Architecture

### CSS Variables (App.css)
```css
:root {
  --primary-color: #2563eb;       /* Blue */
  --primary-dark: #1e40af;        /* Darker Blue */
  --success-color: #10b981;       /* Green */
  --warning-color: #f59e0b;       /* Orange */
  --danger-color: #ef4444;        /* Red */
  --bg-color: #f8fafc;            /* Light Gray */
  --text-dark: #1e293b;           /* Dark Gray */
  --text-light: #64748b;          /* Medium Gray */
  --border-color: #e2e8f0;        /* Lighter Gray */
}
```

### Color Scheme
- **Primary**: Blue (#2563eb) - Main actions, headers
- **Success**: Green (#10b981) - Done status, confirmation
- **Warning**: Orange (#f59e0b) - Pending status, cautions
- **Danger**: Red (#ef4444) - Delete, high priority
- **Background**: Light Gray (#f8fafc) - Main background
- **Text**: Dark Gray (#1e293b) - Main text

### Responsive Design

**Breakpoints:**
```css
/* Mobile first */
@media (max-width: 768px) {
  /* Single column layout */
  /* Stack buttons vertically */
  /* Adjust font sizes */
}
```

**Layout Changes:**
- **Desktop**: 2-column grid (input + results)
- **Tablet**: Single column, full width
- **Mobile**: Single column, larger touch targets

## 📊 State Management

### Data Flow

```
User Input
    ↓
processMeeting()
    ↓
POST /process-meeting
    ↓
Backend extracts tasks
    ↓
Response with tasks
    ↓
Update state: setTasks()
    ↓
Render task cards
```

### State Updates

```javascript
// On successful extraction
setSuccess('✅ Successfully extracted 2 task(s)!')
setMeetingText('')              // Clear input
setActiveTab('tasks')           // Show results
fetchTasks()                     // Refresh list
fetchLogs()                      // Refresh logs
```

## 🔌 API Integration

### Base URL
```javascript
const API_URL = 'http://localhost:8000'
```

### Endpoints Used

1. **POST /process-meeting** - Extract tasks
2. **GET /tasks** - Fetch all tasks
3. **GET /logs** - Fetch audit logs
4. **PUT /tasks/{id}** - Update task status
5. **DELETE /tasks/{id}** - Delete task
6. **POST /reset** - Clear database

### Error Handling

```javascript
try {
  const response = await fetch(...)
  if (!response.ok) throw new Error('Network error')
  const data = await response.json()
  
  if (data.success) {
    // Handle success
  } else {
    setError(data.message)
  }
} catch (err) {
  setError(`❌ Error: ${err.message}`)
}
```

## 📱 Responsive Features

### Mobile Optimizations
- Touch-friendly buttons (large hit targets)
- Single column layout
- Readable font sizes
- Full-width inputs
- Vertical button stacking

### Accessibility
- Semantic HTML (`<button>`, `<textarea>`)
- ARIA-friendly color contrasts
- Keyboard navigation support
- Clear focus states

## 🎬 Animation & Transitions

### Keyframe Animations
```css
@keyframes slideIn {    /* Alert messages */
@keyframes fadeIn {     /* Task cards */
```

### CSS Transitions
- Button hover effects
- Color transitions
- Transform on hover (lift effect)

## 📈 Performance

### Optimization Strategies
1. **React 19**: Latest features, better performance
2. **Vite**: Pre-configured bundler
3. **useState**: Simple, effective state management
4. **useEffect**: Data fetching on mount
5. **Conditional rendering**: Only render what's needed

### Bundle Size
- React 19: ~35kb (gzip)
- App.jsx: ~5kb
- App.css: ~8kb
- **Total**: ~50kb (estimated)

## 🧪 Testing

### Test Cases

**Test 1: Basic Extraction**
```
1. Type: "Rahul will prepare report by Friday"
2. Click "Extract Tasks"
3. Verify: Task appears with correct details
4. Expected output shown in right panel
```

**Test 2: Multiple Tasks**
```
1. Paste: Multiple sentences with different owners/deadlines
2. Click "Extract Tasks"
3. Verify: All tasks extracted
4. Check: Each task has correct owner and deadline
```

**Test 3: Task Management**
```
1. Extract a task
2. Click "Mark Done" → Status changes to green
3. Click "Reopen" → Status changes back to orange
4. Click "Delete" → Task removed
5. Check audit logs show all actions
```

**Test 4: Error Handling**
```
1. Leave textarea empty
2. Click "Extract Tasks"
3. Verify: Error message shown
4. Try with unsupported format
5. Verify: Helpful error message
```

**Test 5: Mobile Responsiveness**
```
1. Open dev tools (F12)
2. Toggle device toolbar (mobile view)
3. Verify: Layout stacks single column
4. Check: Buttons are touch-friendly
5. Test: Interactions work on mobile
```

## 🚀 Deployment

### Build Production Bundle
```bash
npm run build
```

### Deploy to Vercel
```bash
npm install -g vercel
vercel
```

### Deploy to Netlify
```bash
npm run build
# Drag & drop dist/ folder to Netlify
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 5173
CMD ["npm", "run", "preview"]
```

## 🔧 Configuration

### Vite Config (vite.config.js)
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  }
})
```

### ESLint Config
Configure in `.eslintrc.js` for code quality

## 💡 Customization

### Change Colors
Edit CSS variables in `App.css`:
```css
:root {
  --primary-color: #your-color;
}
```

### Change API URL
Update in `App.jsx`:
```javascript
const API_URL = 'https://your-api.com'
```

### Add New Features
1. Add state variable with `useState()`
2. Add function to handle the feature
3. Add UI elements to render
4. Style with CSS classes

## 🆘 Troubleshooting

### Issue: "Cannot GET /localhost:8000"
**Solution**: Make sure backend is running
```bash
# In backend folder
uvicorn main:app --reload --port 8000
```

### Issue: "CORS error"
**Solution**: Backend already has CORS enabled (see main.py)
- Ensure frontend runs on port 5173
- Ensure backend runs on port 8000

### Issue: "Data not loading"
**Solution**:
1. Check browser console for errors
2. Verify backend is running
3. Check network tab in dev tools
4. Try clearing browser cache

### Issue: "Styling not applied"
**Solution**:
1. Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
2. Clear browser cache
3. Check CSS syntax in App.css

## 📚 Dependencies

### Main Dependencies
- **react**: 19.2.4 - UI framework
- **react-dom**: 19.2.4 - DOM rendering

### Dev Dependencies
- **vite**: 8.0.1 - Build tool
- **@vitejs/plugin-react**: React support for Vite
- **eslint**: Code linting
- **@eslint/js**: ESLint rules

No heavy dependencies - lightweight and fast!

---

**Need help?** Check [Backend docs](../backend/README.md) and [Main README](../README.md)
