# TaskFlow

TaskFlow is a web-based personal task and project management application designed to help individuals organise projects, manage tasks, monitor progress and stay productive.

Built with HTML5, CSS3 and vanilla JavaScript, TaskFlow uses a modular client-side architecture and browser Local Storage to retain project and task information.

## Features

### Dashboard
- View an overview of total projects and tasks.
- Monitor pending and completed tasks.
- Access the main application sections.

### Project Management
- Create projects with names and descriptions.
- View existing projects.
- Edit project information.
- Delete projects with confirmation.

### Task Management
- Create, edit and delete tasks.
- Associate tasks with projects.
- Set task priorities: Low, Medium and High.
- Assign task deadlines.
- Track task statuses: Pending, In Progress and Completed.

### Search and Filtering
- Search tasks by title.
- Filter tasks by project.
- Filter tasks by status.
- Filter tasks by priority.

### Data Storage
- Save projects and tasks using browser Local Storage.
- Retain information between browser sessions.
- Validate stored data and handle storage errors.

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| JavaScript | Application logic and interactions |
| Browser Local Storage | Local data persistence |
| Git and GitHub | Version control and source hosting |

## Getting Started

### Requirements
- A modern web browser such as Google Chrome, Mozilla Firefox or Microsoft Edge.
- A local copy of the project files.

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/christopher-mulenga/taskflow.git
   ```

2. Open the project folder:

   ```bash
   cd taskflow
   ```

3. Open `index.html` in your browser.

You can also open the project using Visual Studio Code and run it with a local development server, such as the Live Server extension.

No package installation or build process is currently required.

## Project Structure

```text
taskflow/
├── assets/
│   └── images/
├── css/
│   └── style.css
├── docs/
│   ├── application-structure.md
│   ├── requirements.md
│   └── technology-stack.md
├── js/
│   ├── app.js
│   ├── projects.js
│   ├── storage.js
│   └── tasks.js
├── index.html
├── LICENSE
└── README.md
```

## Data and Privacy

TaskFlow stores project and task information in the browser's Local Storage.

This means:
- Data remains available after refreshing or reopening the application, provided browser storage is retained.
- Information is specific to the browser and device being used.
- Data is not automatically backed up or synchronised across devices.
- Clearing the browser's site data may remove saved information.

The current version is a single-user application. Cloud synchronisation, user authentication and collaborative project management are not included.

## Documentation

Technical documentation is available in the `docs/` directory:

- [Application Requirements](docs/requirements.md)
- [Technology Stack](docs/technology-stack.md)
- [Application Structure](docs/application-structure.md)

## Future Improvements

Potential future enhancements include:
- User authentication.
- Cloud-based storage and synchronisation.
- Data export and backup.
- Task reminders and notifications.
- Collaborative project management.

These features are not part of the current application scope.

## Contributing

Contributions, suggestions and bug reports are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Make and test your changes.
4. Submit a pull request describing your contribution.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

Developed as a practical software engineering project.
