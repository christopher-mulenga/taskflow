# TaskFlow – Software Requirements Specification

**Project:** TaskFlow  
**Version:** 1.0  
**Document status:** Approved for MVP development  
**Project repository:** christopher-mulenga/taskflow

## 1. Introduction

### 1.1 Purpose

TaskFlow is a web-based personal task and project management application intended to help individuals organise projects, manage tasks, monitor progress and track deadlines.

This document defines the functional and non-functional requirements for the Minimum Viable Product (MVP). It will serve as the foundation for system design, implementation and testing.

### 1.2 Target Users

The initial application targets:

- Students managing academic assignments and research.
- ICT professionals organising technical activities.
- Freelancers coordinating client assignments.
- Individuals managing personal responsibilities.

### 1.3 Project Scope

The first release will be a single-user application operating through a modern web browser.

It will provide project management, task management, priorities, deadlines, status tracking, search, filtering and local data persistence.

Online accounts, cloud synchronisation and multi-user collaboration are outside the initial MVP scope.

## 2. Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | Display an overview of projects and tasks on a dashboard. |
| FR-02 | Allow users to create projects with names and descriptions. |
| FR-03 | Display all existing projects. |
| FR-04 | Allow users to edit project information. |
| FR-05 | Allow users to delete projects after confirmation. |
| FR-06 | Allow users to create tasks with titles and descriptions. |
| FR-07 | Allow users to associate tasks with projects. |
| FR-08 | Support Low, Medium and High task priorities. |
| FR-09 | Allow users to assign deadlines to tasks. |
| FR-10 | Support Pending, In Progress and Completed task statuses. |
| FR-11 | Allow users to edit existing tasks. |
| FR-12 | Allow users to delete tasks after confirmation. |
| FR-13 | Allow users to search tasks using title keywords. |
| FR-14 | Allow filtering by project, status and priority. |
| FR-15 | Save and retrieve application information using browser Local Storage. |

## 3. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | The interface must be straightforward and easy to navigate. |
| NFR-02 | The application must adapt to desktop, tablet and mobile screens. |
| NFR-03 | Common operations must respond without noticeable delay under normal conditions. |
| NFR-04 | The application must support modern versions of Chrome, Firefox and Edge. |
| NFR-05 | Invalid input must be handled without causing application failure. |
| NFR-06 | Saved information must remain available after browser refreshes, provided browser storage is retained. |
| NFR-07 | Interfaces must use readable text, clear labels and keyboard-accessible controls. |
| NFR-08 | Source code must be organised for readability and maintainability. |

## 4. Data Storage Requirements

The MVP will use browser Local Storage for persistent data.

The application must:

- Save project and task information locally.
- Retrieve saved information when the application is reopened.
- Update stored information when records are modified or deleted.
- Handle missing or invalid stored data appropriately.

Local Storage is device- and browser-specific. It does not provide automatic cloud backup or synchronisation.

## 5. System Constraints

1. The initial release supports one user.
2. The application requires a modern web browser.
3. Application data is stored locally in the browser.
4. Internet connectivity is not required for ordinary local application operations once the application files are available.
5. Cloud synchronisation and user authentication are excluded from the MVP.

## 6. Acceptance Criteria

The MVP requirements will be considered satisfied when:

- All 15 functional requirements have been addressed.
- All 8 non-functional requirements have been considered during implementation and testing.
- The selected technology stack and architecture are documented.
- The application can retain project and task data using Local Storage.
- The application works across the targeted screen sizes and browsers.

## 7. Future Enhancements

Potential features beyond the initial MVP include:

- User authentication.
- Cloud-based data storage.
- Multi-device synchronisation.
- Project collaboration.
- Notifications and reminders.
- Data export and backup.

These enhancements are not part of the initial implementation scope.

## 8. Approval

This specification represents the agreed initial requirements for TaskFlow MVP development.

**Requirements decision:** Approved  
**Version:** 1.0
