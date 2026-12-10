
    /**
     * Filters tasks by optional criteria.
     *
     * Supported filter keys (all optional):
     *   projectId - non-empty string project ID, or 'all'
     *   status    - 'Pending' | 'In Progress' | 'Completed', or 'all'
     *   priority  - 'Low' | 'Medium' | 'High', or 'all'
     *
     * Omitted properties (or explicitly undefined) mean "no filter".
     * The literal 'all' (case-insensitive, surrounding whitespace trimmed)
     * also disables that dimension. An explicitly supplied empty string is
     * a validation error — it is NOT treated as equivalent to 'all'.
     *
     * Invalid values, unsupported types, and unknown keys are rejected with
     * structured failure responses rather than being silently ignored.
     *
     * @param {object} [filters]
     * @returns {{success: boolean, tasks: Array|null, warnings: Array, error: string|null}}
     */
    function filterTasks(filters) {
        const loaded = loadTasks('read');
        if (!loaded.ok || loaded.tasks === null) {
            return {
                success: false,
                tasks: null,
                warnings: loaded.warnings || [],
                error: loaded.error || 'Could not read tasks from storage.'
            };
        }

        if (filters === undefined || filters === null) {
            return {
                success: true,
                tasks: loaded.tasks,
                warnings: loaded.warnings,
                error: null
            };
        }

        if (typeof filters !== 'object' || Array.isArray(filters)) {
            return {
                success: false,
                tasks: null,
                warnings: loaded.warnings,
                error: 'Filters must be an object.'
            };
        }

        const allowedKeys = ['projectId', 'status', 'priority'];
        const suppliedKeys = Object.keys(filters);
        const unknownKeys = suppliedKeys.filter(function (key) {
            return allowedKeys.indexOf(key) === -1;
        });
        if (unknownKeys.length > 0) {
            return {
                success: false,
                tasks: null,
                warnings: loaded.warnings,
                error:
                    `Unknown filter properties: ${unknownKeys.join(', ')}. ` +
                    'Supported filters are: projectId, status, priority.'
            };
        }

        // Validate status filter.
        let statusFilter = null;
        if (Object.prototype.hasOwnProperty.call(filters, 'status')) {
            const raw = filters.status;
            if (typeof raw !== 'string') {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error: 'Filter "status" must be a string.'
                };
            }
            const trimmed = raw.trim();
            if (trimmed === '') {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error:
                        'Filter "status" cannot be an empty string. ' +
                        'Omit it or use "all" to skip filtering by status.'
                };
            }
            if (trimmed.toLowerCase() === 'all') {
                statusFilter = null;
            } else if (!isValidStatus(trimmed)) {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error:
                        'Filter "status" must be one of: Pending, In Progress, Completed, or "all".'
                };
            } else {
                statusFilter = trimmed;
            }
        }

        // Validate priority filter.
        let priorityFilter = null;
        if (Object.prototype.hasOwnProperty.call(filters, 'priority')) {
            const raw = filters.priority;
            if (typeof raw !== 'string') {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error: 'Filter "priority" must be a string.'
                };
            }
            const trimmed = raw.trim();
            if (trimmed === '') {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error:
                        'Filter "priority" cannot be an empty string. ' +
                        'Omit it or use "all" to skip filtering by priority.'
                };
            }
            if (trimmed.toLowerCase() === 'all') {
                priorityFilter = null;
            } else if (!isValidPriority(trimmed)) {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error:
                        'Filter "priority" must be one of: Low, Medium, High, or "all".'
                };
            } else {
                priorityFilter = trimmed;
            }
        }

        // Validate projectId filter.
        let projectFilter = null;
        if (Object.prototype.hasOwnProperty.call(filters, 'projectId')) {
            const raw = filters.projectId;
            if (typeof raw !== 'string') {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error: 'Filter "projectId" must be a string.'
                };
            }
            const trimmed = raw.trim();
            if (trimmed === '') {
                return {
                    success: false,
                    tasks: null,
                    warnings: loaded.warnings,
                    error:
                        'Filter "projectId" cannot be an empty string. ' +
                        'Omit it or use "all" to skip filtering by project.'
                };
            }
            if (trimmed.toLowerCase() === 'all') {
                projectFilter = null;
            } else {
                projectFilter = trimmed;
            }
        }

        const matches = loaded.tasks.filter(function (task) {
            if (projectFilter !== null) {
                if (task.projectId === null) return false;
                if (task.projectId.trim() !== projectFilter) return false;
            }
            if (statusFilter !== null) {
                if (task.status !== statusFilter) return false;
            }
            if (priorityFilter !== null) {
                if (task.priority !== priorityFilter) return false;
            }
            return true;
        });

        return {
            success: true,
            tasks: matches,
            warnings: loaded.warnings,
            error: null
        };
    }