# TaskFlow – Application Structure

## 1. Architectural Approach

TaskFlow will use a modular client-side architecture built with HTML5, CSS3 and Vanilla JavaScript.

The source code will be organised into separate files according to their responsibilities.

## 2. Proposed Directory Structure

```text
taskflow/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── projects.js
│   ├── tasks.js
│   └── storage.js
├── assets/
│   └── images/
├── docs/
├── README.md
└── LICENSE
```

## 3. Component Responsibilities

- **index.html:** Provides the main application structure.
- **style.css:** Controls layout, typography, colours and responsiveness.
- **app.js:** Initialises the application and coordinates modules.
- **projects.js:** Handles project creation, editing and deletion.
- **tasks.js:** Handles task creation, editing, deletion, status and priority.
- **storage.js:** Handles Local Storage operations.
- **assets/images/:** Holds image resources.
- **docs/:** Stores project specifications and technical documentation.

## 4. Coding Organisation Principles

1. Each JavaScript module should have a clearly defined responsibility.
2. Repeated logic should be minimised.
3. Variable and function names should be meaningful.
4. User input should be validated.
5. Application data operations should be separated from interface presentation.
6. Code should remain readable and maintainable.

## 5. Approval

**Proposed application structure:** Approved for MVP development.
