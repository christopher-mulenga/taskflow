
/* ==========================================================================
   TaskFlow — Application Controller (js/app.js)
   Responsibility: DOM interaction, navigation, rendering, and orchestration
   of the storage, projects, and tasks modules.

   Exposes: window.TaskFlowApp (public application API)

   Does not modify the other modules. Uses only their documented public APIs.
   ========================================================================== */

(function (window, document) {
    'use strict';

    /* ---------- Module references (validated on init) ---------- */
    let Projects = null;
    let Tasks = null;

    /* ---------- DOM reference cache ---------- */
    const dom = {};

    /* ---------- Application state ---------- */
    let currentView = 'dashboard';
    let activeModal = null;

    /* ---------- Required module methods (only those app.js actually calls) ---------- */

    const REQUIRED_PROJECTS_METHODS = [
        'getAllProjectsResult',
        'createProject',
        'updateProject',
        'deleteProject'
    ];

    const REQUIRED_TASKS_METHODS = [
        'getAllTasksResult',
        'createTask',
        'updateTask',
        'deleteTask',
        'deleteTasksByProjectId',
        'searchTasks',
        'filterTasks'
    ];

    /* ---------- Small utilities ---------- */

    function byId(id) {
        return document.getElementById(id);
    }

    function createElement(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined && text !== null) el.textContent = String(text);
        return el;
    }

    function clearElement(el) {
        if (!el) return;
        while (el.firstChild) {
            el.removeChild(el.firstChild);
        }
    }

    function showElement(el) {
        if (!el) return;
        el.removeAttribute('hidden');
    }

    function hideElement(el) {
        if (!el) return;
        el.setAttribute('hidden', '');
    }

    function reportError(context, error) {
        console.error('TaskFlowApp [' + context + ']:', error);
    }

    /* ---------- Module availability & API completeness ---------- */

    function findMissingMethods(target, methods) {
        if (!target || typeof target !== 'object') {
            return methods.slice();
        }
        return methods.filter(function (name) {
            return typeof target[name] !== 'function';
        });
    }

    function validateModules() {
        const problems = [];

        if (!window.TaskFlowProjects) {
            problems.push('TaskFlowProjects (projects.js) is missing.');
        }
        if (!window.TaskFlowTasks) {
            problems.push('TaskFlowTasks (tasks.js) is missing.');
        }

        if (problems.length > 0) {
            reportError('init', 'Initialization aborted.\n' + problems.join('\n'));
            return false;
        }

        const missingProjects = findMissingMethods(
            window.TaskFlowProjects,
            REQUIRED_PROJECTS_METHODS
        );
        const missingTasks = findMissingMethods(
            window.TaskFlowTasks,
            REQUIRED_TASKS_METHODS
        );

        if (missingProjects.length > 0) {
            problems.push(
                'TaskFlowProjects is missing required methods: ' +
                missingProjects.join(', ')
            );
        }
        if (missingTasks.length > 0) {
            problems.push(
                'TaskFlowTasks is missing required methods: ' +
                missingTasks.join(', ')
            );
        }

        if (problems.length > 0) {
            reportError(
                'init',
                'Initialization aborted due to incomplete module APIs.\n' +
                problems.join('\n')
            );
            return false;
        }

        Projects = window.TaskFlowProjects;
        Tasks = window.TaskFlowTasks;
        return true;
    }

    /* ---------- DOM reference collection ---------- */

    function cacheDom() {
        dom.sidebar = byId('sidebar');
        dom.navDashboard = byId('navDashboard');
        dom.navProjects = byId('navProjects');
        dom.navMyTasks = byId('navMyTasks');
        dom.mainContent = byId('mainContent');

        dom.dashboard = byId('dashboard');
        dom.dashboardHeading = byId('dashboardHeading');
        dom.addTaskBtn = byId('addTaskBtn');
        dom.totalProjectsCount = byId('totalProjectsCount');
        dom.totalTasksCount = byId('totalTasksCount');
        dom.pendingTasksCount = byId('pendingTasksCount');
        dom.completedTasksCount = byId('completedTasksCount');

        dom.projects = byId('projects');
        dom.projectsHeading = byId('projectsHeading');
        dom.addProjectBtn = byId('addProjectBtn');
        dom.projectsContainer = byId('projectsContainer');
        dom.projectsEmptyState = byId('projectsEmptyState');

        dom.tasks = byId('tasks');
        dom.tasksHeading = byId('tasksHeading');
        dom.taskSearchInput = byId('taskSearchInput');
        dom.projectFilterSelect = byId('projectFilterSelect');
        dom.statusFilterSelect = byId('statusFilterSelect');
        dom.priorityFilterSelect = byId('priorityFilterSelect');
        dom.tasksContainer = byId('tasksContainer');
        dom.tasksEmptyState = byId('tasksEmptyState');

        const required = [
            'dashboard', 'projects', 'tasks',
            'projectsContainer', 'tasksContainer',
            'totalProjectsCount', 'totalTasksCount',
            'pendingTasksCount', 'completedTasksCount'
        ];
        const missing = required.filter(function (key) {
            return !dom[key];
        });
        if (missing.length > 0) {
            reportError(
                'cacheDom',
                'Missing required DOM elements: ' + missing.join(', ')
            );
            return false;
        }
        return true;
    }

    /* =====================================================================
       NAVIGATION
       ===================================================================== */

    function setActiveNav(view) {
        [dom.navDashboard, dom.navProjects, dom.navMyTasks].forEach(function (link) {
            if (!link) return;
            if (link.dataset.view === view) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function showSection(view) {
        currentView = view;

        [dom.dashboard, dom.projects, dom.tasks].forEach(function (section) {
            if (!section) return;
            if (section.id === view) {
                showElement(section);
            } else {
                hideElement(section);
            }
        });

        setActiveNav(view);

        if (view === 'dashboard') {
            refreshDashboard();
        } else if (view === 'projects') {
            refreshProjects();
        } else if (view === 'tasks') {
            refreshTasks();
        }
    }

    function initNavigation() {
        if (dom.navDashboard) {
            dom.navDashboard.dataset.view = 'dashboard';
            dom.navDashboard.addEventListener('click', function (e) {
                e.preventDefault();
                showSection('dashboard');
            });
        }
        if (dom.navProjects) {
            dom.navProjects.dataset.view = 'projects';
            dom.navProjects.addEventListener('click', function (e) {
                e.preventDefault();
                showSection('projects');
            });
        }
        if (dom.navMyTasks) {
            dom.navMyTasks.dataset.view = 'tasks';
            dom.navMyTasks.addEventListener('click', function (e) {
                e.preventDefault();
                showSection('tasks');
            });
        }
    }

    /* =====================================================================
       DASHBOARD
       ===================================================================== */

    function refreshDashboard() {
        const projectsResult = Projects.getAllProjectsResult();
        let projectCount = 0;
        if (projectsResult.success) {
            projectCount = projectsResult.projects.length;
        } else {
            reportError('refreshDashboard', projectsResult.error);
        }

        const tasksResult = Tasks.getAllTasksResult();
        let totalTasks = 0;
        let pending = 0;
        let completed = 0;

        if (tasksResult.success) {
            totalTasks = tasksResult.tasks.length;
            tasksResult.tasks.forEach(function (task) {
                if (task.status === 'Pending') pending += 1;
                if (task.status === 'Completed') completed += 1;
            });
        } else {
            reportError('refreshDashboard', tasksResult.error);
        }

        if (dom.totalProjectsCount) dom.totalProjectsCount.textContent = String(projectCount);
        if (dom.totalTasksCount) dom.totalTasksCount.textContent = String(totalTasks);
        if (dom.pendingTasksCount) dom.pendingTasksCount.textContent = String(pending);
        if (dom.completedTasksCount) dom.completedTasksCount.textContent = String(completed);
    }

    /* =====================================================================
       PROJECTS RENDERING
       ===================================================================== */

    function buildProjectCard(project) {
        const card = createElement('div', 'project-card');
        card.setAttribute('role', 'listitem');
        card.dataset.projectId = project.id;

        card.appendChild(createElement('h3', 'project-card__title', project.name));
        card.appendChild(
            createElement(
                'p',
                'project-card__description',
                project.description || 'No description.'
            )
        );

        const actions = createElement('div', 'project-card__actions');

        const editBtn = createElement('button', 'btn btn--secondary', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', function () {
            openProjectForm(project);
        });
        actions.appendChild(editBtn);

        const deleteBtn = createElement('button', 'btn btn--secondary', 'Delete');
        deleteBtn.type = 'button';
        deleteBtn.addEventListener('click', function () {
            handleDeleteProject(project);
        });
        actions.appendChild(deleteBtn);

        card.appendChild(actions);
        return card;
    }

    function refreshProjects() {
        const result = Projects.getAllProjectsResult();
        clearElement(dom.projectsContainer);

        if (!result.success) {
            reportError('refreshProjects', result.error);
            showElement(dom.projectsEmptyState);
            if (dom.projectsEmptyState) {
                const msg = dom.projectsEmptyState.querySelector('.empty-state__message');
                if (msg) {
                    msg.textContent =
                        'Projects could not be loaded. Please refresh the page.';
                }
            }
            return;
        }

        if (result.projects.length === 0) {
            showElement(dom.projectsEmptyState);
            if (dom.projectsEmptyState) {
                const msg = dom.projectsEmptyState.querySelector('.empty-state__message');
                if (msg) {
                    msg.textContent =
                        'No projects yet. Click "Add Project" to create your first project.';
                }
            }
            return;
        }

        hideElement(dom.projectsEmptyState);
        result.projects.forEach(function (project) {
            dom.projectsContainer.appendChild(buildProjectCard(project));
        });
    }

    /* =====================================================================
       TASKS RENDERING
       ===================================================================== */

    function buildTaskCard(task, projectNameById) {
        const card = createElement('div', 'task-card');
        card.setAttribute('role', 'listitem');
        card.dataset.taskId = task.id;

        card.appendChild(
            createElement('h3', 'task-card__title', task.title)
        );

        if (task.description) {
            card.appendChild(
                createElement('p', 'task-card__description', task.description)
            );
        }

        const meta = createElement('div', 'task-card__meta');

        meta.appendChild(
            createElement(
                'span',
                'task-card__badge task-card__badge--status',
                'Status: ' + task.status
            )
        );
        meta.appendChild(
            createElement(
                'span',
                'task-card__badge task-card__badge--priority',
                'Priority: ' + task.priority
            )
        );

        if (task.projectId) {
            const projectName = projectNameById[task.projectId] || 'Unknown project';
            meta.appendChild(
                createElement(
                    'span',
                    'task-card__badge task-card__badge--project',
                    'Project: ' + projectName
                )
            );
        }

        if (task.dueDate) {
            meta.appendChild(
                createElement(
                    'span',
                    'task-card__badge task-card__badge--due',
                    'Due: ' + task.dueDate
                )
            );
        }

        card.appendChild(meta);

        const actions = createElement('div', 'task-card__actions');

        const editBtn = createElement('button', 'btn btn--secondary', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', function () {
            openTaskForm(task);
        });
        actions.appendChild(editBtn);

        const deleteBtn = createElement('button', 'btn btn--secondary', 'Delete');
        deleteBtn.type = 'button';
        deleteBtn.addEventListener('click', function () {
            handleDeleteTask(task);
        });
        actions.appendChild(deleteBtn);

        card.appendChild(actions);
        return card;
    }

    function buildProjectNameMap() {
        const map = Object.create(null);
        const result = Projects.getAllProjectsResult();
        if (result.success) {
            result.projects.forEach(function (project) {
                map[project.id] = project.name;
            });
        } else {
            reportError('buildProjectNameMap', result.error);
        }
        return map;
    }

    function getCurrentFilters() {
        return {
            keyword: dom.taskSearchInput ? dom.taskSearchInput.value : '',
            projectId: dom.projectFilterSelect ? dom.projectFilterSelect.value : 'all',
            status: dom.statusFilterSelect ? dom.statusFilterSelect.value : 'all',
            priority: dom.priorityFilterSelect ? dom.priorityFilterSelect.value : 'all'
        };
    }

    function refreshTasks() {
        const filters = getCurrentFilters();

        const searchResult = Tasks.searchTasks(filters.keyword);
        if (!searchResult.success) {
            reportError('refreshTasks[search]', searchResult.error);
            clearElement(dom.tasksContainer);
            showElement(dom.tasksEmptyState);
            if (dom.tasksEmptyState) {
                const msg = dom.tasksEmptyState.querySelector('.empty-state__message');
                if (msg) {
                    msg.textContent =
                        'Tasks could not be loaded. Please refresh the page.';
                }
            }
            return;
        }

        const filterResult = Tasks.filterTasks({
            projectId: filters.projectId,
            status: filters.status,
            priority: filters.priority
        });
        if (!filterResult.success) {
            reportError('refreshTasks[filter]', filterResult.error);
            clearElement(dom.tasksContainer);
            showElement(dom.tasksEmptyState);
            if (dom.tasksEmptyState) {
                const msg = dom.tasksEmptyState.querySelector('.empty-state__message');
                if (msg) {
                    msg.textContent =
                        'Tasks could not be loaded. Please refresh the page.';
                }
            }
            return;
        }

        const filteredIds = Object.create(null);
        filterResult.tasks.forEach(function (task) {
            filteredIds[task.id] = true;
        });
        const finalTasks = searchResult.tasks.filter(function (task) {
            return filteredIds[task.id];
        });

        clearElement(dom.tasksContainer);

        if (finalTasks.length === 0) {
            showElement(dom.tasksEmptyState);
            if (dom.tasksEmptyState) {
                const msg = dom.tasksEmptyState.querySelector('.empty-state__message');
                if (msg) {
                    msg.textContent =
                        'No tasks found. Add a task or adjust your filters.';
                }
            }
            return;
        }

        hideElement(dom.tasksEmptyState);
        const projectNameById = buildProjectNameMap();
        finalTasks.forEach(function (task) {
            dom.tasksContainer.appendChild(buildTaskCard(task, projectNameById));
        });
    }

    /* =====================================================================
       PROJECT FILTER DROPDOWN
       ===================================================================== */

    function refreshProjectFilterOptions() {
        const select = dom.projectFilterSelect;
        if (!select) return;

        const currentValue = select.value || 'all';
        clearElement(select);

        const allOption = createElement('option', null, 'All Projects');
        allOption.value = 'all';
        select.appendChild(allOption);

        const result = Projects.getAllProjectsResult();
        if (!result.success) {
            reportError('refreshProjectFilterOptions', result.error);
            select.value = 'all';
            return;
        }

        result.projects.forEach(function (project) {
            const option = createElement('option', null, project.name);
            option.value = project.id;
            select.appendChild(option);
        });

        let found = false;
        for (let i = 0; i < select.options.length; i += 1) {
            if (select.options[i].value === currentValue) {
                found = true;
                break;
            }
        }
        select.value = found ? currentValue : 'all';
    }

    /* =====================================================================
       MODAL INFRASTRUCTURE
       ===================================================================== */

    const FOCUSABLE_SELECTOR = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled]):not([type="hidden"])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
    ].join(',');

    function getFocusableElements(container) {
        const nodes = container.querySelectorAll(FOCUSABLE_SELECTOR);
        const list = [];
        for (let i = 0; i < nodes.length; i += 1) {
            const el = nodes[i];
            if (el.offsetParent !== null || el === document.activeElement) {
                list.push(el);
            }
        }
        return list;
    }

    function modalKeydownHandler(e) {
        if (!activeModal) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            closeModal();
            return;
        }

        if (e.key === 'Tab') {
            const focusable = getFocusableElements(activeModal.modal);
            if (focusable.length === 0) {
                e.preventDefault();
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;

            if (e.shiftKey) {
                if (active === first || !activeModal.modal.contains(active)) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (active === last || !activeModal.modal.contains(active)) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }
    }

    function createModalStructure(titleText) {
        if (activeModal) {
            reportError(
                'createModalStructure',
                'A modal is already open. Closing it before opening a new one.'
            );
            closeModal();
        }

        const overlay = createElement('div', 'modal-overlay');
        overlay.setAttribute('role', 'presentation');

        const modal = createElement('div', 'modal');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'modalTitle');

        const header = createElement('div', 'modal__header');
        const title = createElement('h2', 'modal__title', titleText);
        title.id = 'modalTitle';
        header.appendChild(title);

        const closeBtn = createElement('button', 'modal__close', '\u00D7');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Close dialog');
        closeBtn.addEventListener('click', closeModal);
        header.appendChild(closeBtn);

        modal.appendChild(header);

        const body = createElement('div', 'modal__body');
        modal.appendChild(body);

        overlay.appendChild(modal);

        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) {
                closeModal();
            }
        });

        const previousActive = document.activeElement;
        activeModal = {
            overlay: overlay,
            modal: modal,
            body: body,
            returnFocusTo: previousActive
        };

        document.addEventListener('keydown', modalKeydownHandler);

        document.body.appendChild(overlay);
        return activeModal;
    }

    function closeModal() {
        if (!activeModal) return;

        document.removeEventListener('keydown', modalKeydownHandler);

        if (activeModal.overlay && activeModal.overlay.parentNode) {
            activeModal.overlay.parentNode.removeChild(activeModal.overlay);
        }

        const returnTo = activeModal.returnFocusTo;
        activeModal = null;

        if (returnTo && typeof returnTo.focus === 'function') {
            try {
                returnTo.focus();
            } catch (err) {
                // Ignore focus restoration failures.
            }
        }
    }

    function createFormField(labelText, inputElement, required) {
        const wrapper = createElement('div', 'form-field');
        const label = createElement('label', 'form-label', labelText);
        const inputId =
            inputElement.id ||
            'field-' + Math.random().toString(36).slice(2, 8);
        inputElement.id = inputId;
        label.setAttribute('for', inputId);
        if (required) {
            const req = createElement('span', 'form-required', ' *');
            req.setAttribute('aria-hidden', 'true');
            label.appendChild(req);
        }
        wrapper.appendChild(label);
        wrapper.appendChild(inputElement);
        return wrapper;
    }

    function showFormError(container, message) {
        const existing = container.querySelector('.form-error');
        if (existing && existing.parentNode) {
            existing.parentNode.removeChild(existing);
        }
        if (!message) return;
        const err = createElement('p', 'form-error', message);
        err.setAttribute('role', 'alert');
        container.insertBefore(err, container.firstChild);
    }

    function clearFormError(container) {
        const existing = container.querySelector('.form-error');
        if (existing && existing.parentNode) {
            existing.parentNode.removeChild(existing);
        }
    }

    /* =====================================================================
       PROJECT FORM
       ===================================================================== */

    function openProjectForm(project) {
        const isEdit = Boolean(project);
        const modal = createModalStructure(isEdit ? 'Edit Project' : 'New Project');

        const form = createElement('form', 'modal__form');
        form.setAttribute('novalidate', 'novalidate');

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'filter-input';
        nameInput.required = true;
        nameInput.maxLength = 120;
        if (isEdit) nameInput.value = project.name;
        form.appendChild(createFormField('Project name', nameInput, true));

        const descInput = document.createElement('textarea');
        descInput.className = 'filter-input';
        descInput.rows = 3;
        descInput.maxLength = 1000;
        if (isEdit) descInput.value = project.description || '';
        form.appendChild(createFormField('Description', descInput, false));

        const actions = createElement('div', 'modal__actions');

        const cancelBtn = createElement('button', 'btn btn--secondary', 'Cancel');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', closeModal);
        actions.appendChild(cancelBtn);

        const submitBtn = createElement(
            'button',
            'btn btn--primary',
            isEdit ? 'Save Changes' : 'Create Project'
        );
        submitBtn.type = 'submit';
        actions.appendChild(submitBtn);

        form.appendChild(actions);
        modal.body.appendChild(form);

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            clearFormError(modal.body);

            const name = nameInput.value.trim();
            const description = descInput.value.trim();

            if (name === '') {
                showFormError(modal.body, 'Project name is required.');
                nameInput.focus();
                return;
            }

            let result;
            if (isEdit) {
                result = Projects.updateProject(project.id, {
                    name: name,
                    description: description
                });
            } else {
                result = Projects.createProject(name, description);
            }

            if (!result.success) {
                showFormError(
                    modal.body,
                    result.message || 'The project could not be saved.'
                );
                return;
            }

            closeModal();
            refreshDashboard();
            refreshProjects();
            refreshProjectFilterOptions();
            if (currentView === 'tasks') refreshTasks();
        });

        nameInput.focus();
    }

    /* =====================================================================
       TASK FORM
       ===================================================================== */

    function buildSelect(options, selectedValue) {
        const select = document.createElement('select');
        select.className = 'filter-select';
        options.forEach(function (opt) {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.label;
            if (opt.value === selectedValue) {
                option.selected = true;
            }
            select.appendChild(option);
        });
        return select;
    }

    function openTaskForm(task) {
        const isEdit = Boolean(task);
        const modal = createModalStructure(isEdit ? 'Edit Task' : 'New Task');

        const projectsResult = Projects.getAllProjectsResult();
        if (!projectsResult.success) {
            reportError('openTaskForm[projects]', projectsResult.error);
            showFormError(
                modal.body,
                'Projects could not be loaded: ' +
                (projectsResult.error || 'unknown error') +
                '. The project assignment list may be incomplete. ' +
                'You can still save the task without assigning it to a project.'
            );
        }

        const form = createElement('form', 'modal__form');
        form.setAttribute('novalidate', 'novalidate');

        const titleInput = document.createElement('input');
        titleInput.type = 'text';
        titleInput.className = 'filter-input';
        titleInput.required = true;
        titleInput.maxLength = 150;
        if (isEdit) titleInput.value = task.title;
        form.appendChild(createFormField('Task title', titleInput, true));

        const descInput = document.createElement('textarea');
        descInput.className = 'filter-input';
        descInput.rows = 3;
        descInput.maxLength = 1000;
        if (isEdit) descInput.value = task.description || '';
        form.appendChild(createFormField('Description', descInput, false));

        const projectOptions = [{ value: '', label: 'No project' }];
        if (projectsResult.success) {
            projectsResult.projects.forEach(function (p) {
                projectOptions.push({ value: p.id, label: p.name });
            });
        }
        const projectSelect = buildSelect(
            projectOptions,
            isEdit && task.projectId ? task.projectId : ''
        );
        projectSelect.disabled = !projectsResult.success && !isEdit;
        form.appendChild(
            createFormField('Project (optional)', projectSelect, false)
        );

        if (
            isEdit &&
            task.projectId &&
            !projectsResult.success &&
            !projectOptions.some(function (o) { return o.value === task.projectId; })
        ) {
            const orphanOption = document.createElement('option');
            orphanOption.value = task.projectId;
            orphanOption.textContent =
                'Current project (' + task.projectId + ')';
            orphanOption.selected = true;
            projectSelect.appendChild(orphanOption);
            projectSelect.disabled = false;
        }

        const prioritySelect = buildSelect(
            [
                { value: 'Low', label: 'Low' },
                { value: 'Medium', label: 'Medium' },
                { value: 'High', label: 'High' }
            ],
            isEdit ? task.priority : 'Medium'
        );
        form.appendChild(createFormField('Priority', prioritySelect, true));

        // Status is only meaningful when editing. Tasks.createTask() does not
        // accept a status argument and defaults new tasks to 'Pending', so the
        // field is hidden on creation to keep the form consistent with the API.
        let statusSelect = null;
        if (isEdit) {
            statusSelect = buildSelect(
                [
                    { value: 'Pending', label: 'Pending' },
                    { value: 'In Progress', label: 'In Progress' },
                    { value: 'Completed', label: 'Completed' }
                ],
                task.status
            );
            form.appendChild(createFormField('Status', statusSelect, true));
        }

        const dueDateInput = document.createElement('input');
        dueDateInput.type = 'date';
        dueDateInput.className = 'filter-input';
        if (isEdit && task.dueDate) dueDateInput.value = task.dueDate;
        form.appendChild(createFormField('Due date (optional)', dueDateInput, false));

        const actions = createElement('div', 'modal__actions');
        const cancelBtn = createElement('button', 'btn btn--secondary', 'Cancel');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', closeModal);
        actions.appendChild(cancelBtn);

        const submitBtn = createElement(
            'button',
            'btn btn--primary',
            isEdit ? 'Save Changes' : 'Create Task'
        );
        submitBtn.type = 'submit';
        actions.appendChild(submitBtn);

        form.appendChild(actions);
        modal.body.appendChild(form);

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            clearFormError(modal.body);

            const title = titleInput.value.trim();
            if (title === '') {
                showFormError(modal.body, 'Task title is required.');
                titleInput.focus();
                return;
            }

            const description = descInput.value.trim();
            const projectIdValue = projectSelect.value || null;
            const priority = prioritySelect.value;
            const dueDateValue = dueDateInput.value
                ? dueDateInput.value.trim()
                : null;

            let result;
            if (isEdit) {
                result = Tasks.updateTask(task.id, {
                    title: title,
                    description: description,
                    projectId: projectIdValue,
                    priority: priority,
                    status: statusSelect.value,
                    dueDate: dueDateValue
                });
            } else {
                result = Tasks.createTask(
                    title,
                    description,
                    projectIdValue,
                    priority,
                    dueDateValue
                );
            }

            if (!result.success) {
                showFormError(
                    modal.body,
                    result.message || 'The task could not be saved.'
                );
                return;
            }

            closeModal();
            refreshDashboard();
            if (currentView === 'tasks') refreshTasks();
        });

        titleInput.focus();
    }

    /* =====================================================================
       DELETE OPERATIONS
       ===================================================================== */

    /**
     * Deletes a project AND its associated tasks.
     *
     * NON-ATOMIC: projects and tasks live in two independent Local Storage
     * keys managed by two separate modules. There is no cross-module
     * transaction. The order chosen (tasks first, then project) avoids the
     * worse failure mode of leaving orphaned tasks pointing at a missing
     * project, but if task cleanup succeeds and project deletion then fails,
     * the tasks are already gone and cannot be rolled back here.
     *
     * CONTRACT NOTE: This handler does NOT assume any particular return shape
     * beyond { success, message } for Tasks.deleteTasksByProjectId(). If the
     * Tasks module also reports a removal count, it is read defensively (only
     * if it is a non-negative number) and used only to make the failure
     * warning more precise. The handler never claims atomicity and never
     * reports success unless both operations succeed.
     */
    function handleDeleteProject(project) {
        const confirmed = window.confirm(
            'Delete the project "' + project.name + '"?\n\n' +
            'Any tasks assigned to this project will also be deleted. ' +
            'This action cannot be undone.'
        );
        if (!confirmed) return;

        // Step 1 — remove tasks referencing this project.
        const cleanup = Tasks.deleteTasksByProjectId(project.id);
        if (!cleanup.success) {
            reportError('handleDeleteProject[cleanup]', cleanup.message);
            window.alert(
                'The project could not be deleted because its tasks could ' +
                'not be removed:\n\n' +
                (cleanup.message || 'Unknown error.') +
                '\n\nThe project has not been deleted. ' +
                'No task data was removed.'
            );
            return;
        }

        // The Tasks module may or may not report how many tasks were removed.
        // Accept a non-negative number if present; otherwise treat the count
        // as unavailable and say so in any subsequent warning.
        const removedCount =
            typeof cleanup.removedCount === 'number' && cleanup.removedCount >= 0
                ? cleanup.removedCount
                : null;

        // Step 2 — delete the project.
        const result = Projects.deleteProject(project.id);
        if (!result.success) {
            reportError('handleDeleteProject[project]', result.message);

            let message =
                'The project could not be deleted:\n\n' +
                (result.message || 'Unknown error.');

            if (removedCount === null) {
                message +=
                    '\n\nWARNING: The task cleanup step reported success, ' +
                    'but the number of affected tasks could not be determined. ' +
                    'Some task data may have been removed and cannot be ' +
                    'restored automatically. The project record still exists.';
            } else if (removedCount > 0) {
                message +=
                    '\n\nWARNING: ' +
                    removedCount +
                    ' task(s) belonging to this project were already removed ' +
                    'during this operation. Those tasks cannot be restored ' +
                    'automatically. The project record still exists.';
            } else {
                message +=
                    '\n\nNo tasks were associated with this project, so no ' +
                    'task data was lost.';
            }
            window.alert(message);

            refreshDashboard();
            refreshProjects();
            refreshProjectFilterOptions();
            if (currentView === 'tasks') refreshTasks();
            return;
        }

        // Both operations succeeded.
        refreshDashboard();
        refreshProjects();
        refreshProjectFilterOptions();
        if (currentView === 'tasks') refreshTasks();
    }

    function handleDeleteTask(task) {
        const confirmed = window.confirm(
            'Delete the task "' + task.title + '"?\n\n' +
            'This action cannot be undone.'
        );
        if (!confirmed) return;

        const result = Tasks.deleteTask(task.id);
        if (!result.success) {
            reportError('handleDeleteTask', result.message);
            window.alert(
                'The task could not be deleted:\n\n' +
                (result.message || 'Unknown error.')
            );
            return;
        }

        refreshDashboard();
        if (currentView === 'tasks') refreshTasks();
    }

    /* =====================================================================
       EVENT WIRING
       ===================================================================== */

    function initDashboardEvents() {
        if (dom.addTaskBtn) {
            dom.addTaskBtn.addEventListener('click', function () {
                openTaskForm(null);
            });
        }
    }

    function initProjectEvents() {
        if (dom.addProjectBtn) {
            dom.addProjectBtn.addEventListener('click', function () {
                openProjectForm(null);
            });
        }
    }

    function initTaskEvents() {
        if (dom.taskSearchInput) {
            dom.taskSearchInput.addEventListener('input', refreshTasks);
        }
        if (dom.projectFilterSelect) {
            dom.projectFilterSelect.addEventListener('change', refreshTasks);
        }
        if (dom.statusFilterSelect) {
            dom.statusFilterSelect.addEventListener('change', refreshTasks);
        }
        if (dom.priorityFilterSelect) {
            dom.priorityFilterSelect.addEventListener('change', refreshTasks);
        }
    }

    /* =====================================================================
       INITIALIZATION
       ===================================================================== */

    function initialize() {
        if (!validateModules()) return;
        if (!cacheDom()) return;

        initNavigation();
        initDashboardEvents();
        initProjectEvents();
        initTaskEvents();

        refreshProjectFilterOptions();
        showSection('dashboard');

        console.log('TaskFlowApp: initialized.');
    }

    /* =====================================================================
       PUBLIC API
       ===================================================================== */

    window.TaskFlowApp = {
        showSection: showSection,
        refreshAll: function () {
            refreshDashboard();
            refreshProjects();
            refreshProjectFilterOptions();
            if (currentView === 'tasks') refreshTasks();
        },
        getCurrentView: function () {
            return currentView;
        }
    };

    /* ---------- Bootstrap ---------- */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

})(window, document);