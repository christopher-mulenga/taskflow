
/* ==========================================================================
   TaskFlow — Projects Module (js/projects.js)
   Responsibility: manage project data and project operations.
   Exposes: window.TaskFlowProjects
   Does not touch the DOM. Uses TaskFlowStorage for persistence only.

   DATA-INTEGRITY POLICY:
   - Read failures (invalid JSON, inaccessible storage) are never treated as
     empty collections. Mutation functions refuse to proceed.
   - Malformed individual records abort any mutation to avoid data loss.
   - Duplicate project IDs abort any mutation. Retrieval reports the problem.
   - Coordinated task cleanup after deleteProject() is the application
     layer's responsibility (see deleteProject JSDoc).

   RETRIEVAL API — READ THIS:
   Two families of retrieval functions are provided:
   1. Legacy convenience methods (kept for backward compatibility):
        getAllProjects()      → Array       ([] on failure OR on empty store)
        getProjectById(id)    → object|null (null on failure OR on missing)
      These cannot distinguish a storage failure from an empty/missing result.
      Do not use them where that distinction matters.
   2. Structured result methods (preferred for the UI layer):
        getAllProjectsResult()      → { success, projects, warnings, error }
        getProjectByIdResult(id)    → { success, status, found, project,
                                        warnings, error }
      These clearly separate successful-empty / successful-found /
      successful-not-found / invalid-input / failed-storage retrieval, and
      surface integrity warnings (malformed records, duplicate IDs) without
      masking them as failures.
   ========================================================================== */

(function (window) {
    'use strict';

    /* ---------- Storage API validation ---------- */

    /**
     * Validates that the storage API is present and complete, including the
     * structured read method this module depends on.
     * @returns {object|null}
     */
    function getValidatedStorage() {
        const storage = window.TaskFlowStorage;

        if (!storage) {
            console.error(
                'TaskFlowProjects: TaskFlowStorage is not available. Ensure storage.js loads first.'
            );
            return null;
        }

        if (typeof storage.readProjects !== 'function') {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.readProjects is missing. Update storage.js.'
            );
            return null;
        }

        if (typeof storage.saveProjects !== 'function') {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.saveProjects is missing or not a function.'
            );
            return null;
        }

        return storage;
    }

    /* ---------- Record-level validation ---------- */

    /**
     * Validates that a value is a valid ISO 8601 timestamp with real
     * calendar components and a permitted timezone offset.
     *
     * Accepted shape: YYYY-MM-DDTHH:MM:SS[.sss](Z|±HH:MM)
     *
     * Timezone rules (ISO 8601):
     *  - 'Z' is accepted (UTC).
     *  - Offset hours 00–13 accept any minutes 00–59.
     *  - Offset hour 14 is the maximum and requires minutes === 00.
     *  - Offsets greater than ±14:00 are rejected.
     *
     * @param {*} value
     * @returns {boolean}
     */
    function isValidIsoTimestamp(value) {
        if (typeof value !== 'string' || value.trim() === '') {
            return false;
        }

        const isoPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;
        const match = isoPattern.exec(value);
        if (!match) {
            return false;
        }

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const hour = Number(match[4]);
        const minute = Number(match[5]);
        const second = Number(match[6]);
        const zone = match[7];

        // Basic time component ranges.
        if (month < 1 || month > 12) return false;
        if (hour > 23 || minute > 59 || second > 59) return false;

        // Days in month (leap-year aware).
        const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        const daysInMonth = [
            31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31
        ][month - 1];
        if (day < 1 || day > daysInMonth) return false;

        // Timezone offset validation.
        if (zone !== 'Z') {
            const offHour = Number(zone.slice(1, 3));
            const offMin = Number(zone.slice(4, 6));

            if (offHour > 14) return false;
            if (offMin > 59) return false;
            // ±14 is the ISO 8601 maximum and must have 00 minutes.
            if (offHour === 14 && offMin !== 0) return false;
        }

        // Final cross-check with Date.parse() to catch anything unusual.
        if (Number.isNaN(Date.parse(value))) return false;

        return true;
    }

    /**
     * Structural validity of a single project record.
     * @param {*} project
     * @returns {boolean}
     */
    function isValidProject(project) {
        if (!project || typeof project !== 'object' || Array.isArray(project)) {
            return false;
        }
        if (typeof project.id !== 'string' || project.id.trim() === '') return false;
        if (typeof project.name !== 'string' || project.name.trim() === '') return false;
        if (typeof project.description !== 'string') return false;
        if (!isValidIsoTimestamp(project.createdAt)) return false;
        return true;
    }

    /* ---------- Collection-level load (shared) ---------- */

    /**
     * Reads projects via the structured storage API and classifies the result.
     * Returns { ok, projects, warnings, error }.
     *  - ok=true,  projects=array, warnings=array, error=null → safe to use
     *  - ok=false, projects=null,  warnings=array, error=msg  → caller must abort
     *
     * `mode`:
     *  - 'read':   malformed/duplicate records are logged and recorded as
     *              warnings; valid unique records are returned; ok stays true.
     *  - 'mutate': any malformed/duplicate record makes ok=false.
     *
     * Each warning is an object of the form:
     *   { code: 'MALFORMED_RECORD', index: number, message: string }
     *   { code: 'DUPLICATE_ID',     id: string,    message: string }
     *
     * @param {'read'|'mutate'} mode
     * @returns {{ok: boolean, projects: Array|null, warnings: Array, error: string|null}}
     */
    function loadProjects(mode) {
        const storage = getValidatedStorage();
        if (!storage) {
            return {
                ok: false,
                projects: null,
                warnings: [],
                error: 'Storage is unavailable.'
            };
        }

        let result;
        try {
            result = storage.readProjects();
        } catch (error) {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.readProjects() threw an error.',
                error
            );
            return {
                ok: false,
                projects: null,
                warnings: [],
                error: 'Could not read projects from storage.'
            };
        }

        if (!result || typeof result !== 'object') {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.readProjects() returned an invalid result.'
            );
            return {
                ok: false,
                projects: null,
                warnings: [],
                error: 'Storage returned an invalid result.'
            };
        }

        // Read failure — NEVER treat as an empty collection.
        if (result.success !== true) {
            const reason = result.error || 'Storage read failed.';
            console.error('TaskFlowProjects: Storage read failure — ' + reason);
            return {
                ok: false,
                projects: null,
                warnings: [],
                error: reason
            };
        }

        const records = result.data;
        if (!Array.isArray(records)) {
            console.error(
                'TaskFlowProjects: Storage read succeeded but returned a non-array.'
            );
            return {
                ok: false,
                projects: null,
                warnings: [],
                error: 'Stored project data is not an array.'
            };
        }

        // Structural validation — collect warnings rather than discard silently.
        const warnings = [];
        records.forEach(function (project, index) {
            if (!isValidProject(project)) {
                warnings.push({
                    code: 'MALFORMED_RECORD',
                    index: index,
                    message: `Malformed project record at index ${index}.`
                });
            }
        });

        // Duplicate ID detection (collection-level).
        const seen = new Map();
        const duplicateIds = new Set();
        records.forEach(function (project, index) {
            if (!isValidProject(project)) return; // already flagged as malformed
            const id = project.id.trim();
            if (seen.has(id)) {
                duplicateIds.add(id);
            } else {
                seen.set(id, index);
            }
        });
        duplicateIds.forEach(function (id) {
            warnings.push({
                code: 'DUPLICATE_ID',
                id: id,
                message: `Duplicate project ID detected: "${id}".`
            });
        });

        // Emit warnings to the console regardless of mode.
        warnings.forEach(function (warning) {
            if (warning.code === 'MALFORMED_RECORD') {
                console.error(
                    'TaskFlowProjects: ' + warning.message,
                    records[warning.index]
                );
            } else {
                console.error('TaskFlowProjects: ' + warning.message);
            }
        });

        const hasIntegrityProblem = warnings.length > 0;

        if (hasIntegrityProblem && mode === 'mutate') {
            return {
                ok: false,
                projects: null,
                warnings: warnings,
                error:
                    'Stored project data has integrity problems ' +
                    '(malformed records or duplicate IDs). Operation aborted to avoid data loss.'
            };
        }

        // Reads: return valid records only; drop later duplicates so the
        // returned array is well-formed. Warnings have already been recorded.
        const returnedSeen = new Set();
        const valid = [];
        records.forEach(function (project) {
            if (!isValidProject(project)) return;
            const id = project.id.trim();
            if (returnedSeen.has(id)) return;
            returnedSeen.add(id);
            valid.push(project);
        });

        return {
            ok: true,
            projects: valid,
            warnings: warnings,
            error: null
        };
    }

    /* ---------- Name / ID helpers ---------- */

    function normaliseName(value) {
        return typeof value === 'string' ? value.trim().toLowerCase() : '';
    }

    function trimString(value) {
        return typeof value === 'string' ? value.trim() : '';
    }

    /**
     * Normalises a project ID once: trim, or '' if not a string.
     * @param {*} id
     * @returns {string}
     */
    function normaliseId(id) {
        return typeof id === 'string' ? id.trim() : '';
    }

    function isDuplicateName(projects, name, excludeId) {
        const candidate = normaliseName(name);
        if (candidate === '') return false;
        const excluded = excludeId ? normaliseId(excludeId) : null;
        return projects.some(function (project) {
            if (excluded && project.id.trim() === excluded) return false;
            return normaliseName(project.name) === candidate;
        });
    }

    /* ---------- ID generation ---------- */

    function buildFallbackId(salt) {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).slice(2, 10);
        return `proj-${timestamp}-${random}-${salt.toString(36)}`;
    }

    function generateUniqueId(existingProjects) {
        const MAX_ATTEMPTS = 25;
        const takenIds = new Set(
            existingProjects.map(function (project) {
                return project.id.trim();
            })
        );

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
            let candidate = null;

            if (
                typeof window.crypto !== 'undefined' &&
                typeof window.crypto.randomUUID === 'function'
            ) {
                try {
                    candidate = window.crypto.randomUUID();
                } catch (error) {
                    console.error(
                        'TaskFlowProjects: crypto.randomUUID() failed, using fallback.',
                        error
                    );
                    candidate = buildFallbackId(attempt);
                }
            } else {
                candidate = buildFallbackId(attempt);
            }

            if (
                typeof candidate === 'string' &&
                candidate !== '' &&
                !takenIds.has(candidate)
            ) {
                return candidate;
            }

            if (candidate && takenIds.has(candidate)) {
                console.error(
                    'TaskFlowProjects: Generated ID collided; retrying.',
                    candidate
                );
            }
        }

        const finalCandidate = `proj-${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .slice(2, 12)}-${Math.random().toString(36).slice(2, 8)}`;

        if (!takenIds.has(finalCandidate)) {
            return finalCandidate;
        }

        console.error(
            'TaskFlowProjects: Exhausted ID generation attempts; could not produce a unique ID.'
        );
        return null;
    }

    /* ---------- Description validation ---------- */

    function validateDescription(description) {
        if (typeof description !== 'string') {
            return {
                ok: false,
                value: '',
                error: 'Project description must be a string.'
            };
        }
        return { ok: true, value: description.trim(), error: null };
    }

    /* ---------- Structured retrieval status codes ---------- */

    /**
     * Status codes returned by getProjectByIdResult().status.
     * Frozen so external code cannot mutate the constants used internally.
     * @enum {string}
     */
    const STATUS = Object.freeze({
        FOUND: 'FOUND',
        NOT_FOUND: 'NOT_FOUND',
        INVALID_ID: 'INVALID_ID',
        STORAGE_ERROR: 'STORAGE_ERROR'
    });

    /* ---------- Public API — structured retrieval ---------- */

    /**
     * Structured retrieval of all projects.
     *
     * Result shapes:
     *   Success (with records):
     *     { success: true,  projects: [...], warnings: [...], error: null }
     *   Success (genuinely empty store):
     *     { success: true,  projects: [],    warnings: [],     error: null }
     *   Success with integrity warnings (malformed/duplicate records omitted):
     *     { success: true,  projects: [...], warnings: [...], error: null }
     *   Failure (invalid JSON, inaccessible storage, non-array data):
     *     { success: false, projects: null,  warnings: [],     error: "..." }
     *
     * Each warning object has the shape:
     *   { code: 'MALFORMED_RECORD', index: number, message: string }
     *   { code: 'DUPLICATE_ID',     id: string,    message: string }
     *
     * Successful retrieval with warnings remains distinguishable from a
     * storage read failure: warnings live on a successful result
     * (success: true), while failures carry success: false and an error.
     *
     * @returns {{success: boolean, projects: Array|null, warnings: Array, error: string|null}}
     */
    function getAllProjectsResult() {
        const loaded = loadProjects('read');
        if (!loaded.ok || loaded.projects === null) {
            return {
                success: false,
                projects: null,
                warnings: loaded.warnings || [],
                error: loaded.error || 'Could not read projects from storage.'
            };
        }
        return {
            success: true,
            projects: loaded.projects,
            warnings: loaded.warnings,
            error: null
        };
    }

    /**
     * Structured retrieval of a single project by ID.
     *
     * Result shapes by status:
     *   status: 'FOUND'
     *     { success: true,  status: 'FOUND',        found: true,
     *       project: {...}, warnings: [...], error: null }
     *   status: 'NOT_FOUND'
     *     { success: true,  status: 'NOT_FOUND',    found: false,
     *       project: null,  warnings: [...], error: null }
     *   status: 'INVALID_ID'
     *     { success: false, status: 'INVALID_ID',   found: false,
     *       project: null,  warnings: [],    error: "A valid project ID is required." }
     *   status: 'STORAGE_ERROR'
     *     { success: false, status: 'STORAGE_ERROR', found: false,
     *       project: null,  warnings: [],    error: "..." }
     *
     * Note: `success` is true only for FOUND and NOT_FOUND, because both are
     * legitimate outcomes of a successful storage read. INVALID_ID is a
     * caller-input problem and STORAGE_ERROR is a read failure — both are
     * `success: false`, distinguished by `status`.
     *
     * warnings carries any integrity problems observed during the read that
     * produced the result (malformed records elsewhere, duplicate IDs, etc.)
     * so the caller has full context even when the requested project is fine.
     *
     * @param {string} id
     * @returns {{success: boolean, status: string, found: boolean,
     *            project: object|null, warnings: Array, error: string|null}}
     */
    function getProjectByIdResult(id) {
        const normalised = normaliseId(id);
        if (normalised === '') {
            // Invalid input is a caller error, not a storage failure.
            return {
                success: false,
                status: STATUS.INVALID_ID,
                found: false,
                project: null,
                warnings: [],
                error: 'A valid project ID is required.'
            };
        }

        const loaded = loadProjects('read');
        if (!loaded.ok || loaded.projects === null) {
            return {
                success: false,
                status: STATUS.STORAGE_ERROR,
                found: false,
                project: null,
                warnings: loaded.warnings || [],
                error: loaded.error || 'Could not read projects from storage.'
            };
        }

        const match =
            loaded.projects.find(function (project) {
                return project.id.trim() === normalised;
            }) || null;

        if (match === null) {
            return {
                success: true,
                status: STATUS.NOT_FOUND,
                found: false,
                project: null,
                warnings: loaded.warnings,
                error: null
            };
        }

        return {
            success: true,
            status: STATUS.FOUND,
            found: true,
            project: match,
            warnings: loaded.warnings,
            error: null
        };
    }

    /* ---------- Public API — legacy retrieval (documented limits) ---------- */

    /**
     * LEGACY — returns a plain array.
     *
     * LIMITATION: This function cannot distinguish a failed storage read from
     * a genuinely empty project collection; both return []. It also discards
     * integrity warnings. Use getAllProjectsResult() when either distinction
     * matters.
     *
     * @returns {Array}
     */
    function getAllProjects() {
        const loaded = loadProjects('read');
        if (!loaded.ok || loaded.projects === null) {
            console.error(
                'TaskFlowProjects: getAllProjects() could not read projects safely; returning []. ' +
                'Use getAllProjectsResult() to detect this failure.'
            );
            return [];
        }
        return loaded.projects;
    }

    /**
     * LEGACY — returns a project object or null.
     *
     * LIMITATION: A storage read failure, an invalid ID, and a genuinely
     * missing project all return null. Use getProjectByIdResult() when you
     * must tell them apart.
     *
     * @param {string} id
     * @returns {object|null}
     */
    function getProjectById(id) {
        const result = getProjectByIdResult(id);
        if (!result.success) {
            console.error(
                'TaskFlowProjects: getProjectById() could not read projects safely; returning null. ' +
                'Use getProjectByIdResult() to detect this failure.'
            );
            return null;
        }
        return result.found ? result.project : null;
    }

    /* ---------- Public API — mutations (unchanged) ---------- */

    /**
     * Creates a new project.
     * @param {string} name
     * @param {string} [description]
     * @returns {{success: boolean, message: string, project: object|null}}
     */
    function createProject(name, description) {
        let trimmedDescription = '';
        if (description !== undefined) {
            const descResult = validateDescription(description);
            if (!descResult.ok) {
                return { success: false, message: descResult.error, project: null };
            }
            trimmedDescription = descResult.value;
        }

        const trimmedName = trimString(name);
        if (trimmedName === '') {
            return {
                success: false,
                message: 'Project name is required.',
                project: null
            };
        }

        const storage = getValidatedStorage();
        if (!storage) {
            return {
                success: false,
                message: 'Storage is unavailable. Project could not be created.',
                project: null
            };
        }

        const loaded = loadProjects('mutate');
        if (!loaded.ok || loaded.projects === null) {
            return {
                success: false,
                message: loaded.error || 'Project could not be created.',
                project: null
            };
        }
        const projects = loaded.projects;

        if (isDuplicateName(projects, trimmedName)) {
            return {
                success: false,
                message: `A project named "${trimmedName}" already exists.`,
                project: null
            };
        }

        const id = generateUniqueId(projects);
        if (id === null) {
            return {
                success: false,
                message: 'Could not generate a unique project ID. Project not created.',
                project: null
            };
        }

        const project = {
            id: id,
            name: trimmedName,
            description: trimmedDescription,
            createdAt: new Date().toISOString()
        };

        const updated = projects.concat(project);

        let saved;
        try {
            saved = storage.saveProjects(updated);
        } catch (saveError) {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.saveProjects() threw an error.',
                saveError
            );
            return {
                success: false,
                message: 'Project could not be saved to storage.',
                project: null
            };
        }

        if (saved !== true) {
            return {
                success: false,
                message: 'Project could not be saved to storage.',
                project: null
            };
        }

        return {
            success: true,
            message: `Project "${project.name}" created.`,
            project: project
        };
    }

    /**
     * Updates an existing project's name and/or description.
     * Preserves ID and createdAt. Only name and description are updatable.
     * @param {string} id
     * @param {{name?: string, description?: string}} updatedDetails
     * @returns {{success: boolean, message: string, project: object|null}}
     */
    function updateProject(id, updatedDetails) {
        const normalised = normaliseId(id);
        if (normalised === '') {
            return {
                success: false,
                message: 'A valid project ID is required.',
                project: null
            };
        }

        if (
            updatedDetails === null ||
            typeof updatedDetails !== 'object' ||
            Array.isArray(updatedDetails)
        ) {
            return {
                success: false,
                message: 'Updated project details must be a non-null object.',
                project: null
            };
        }

        const allowedKeys = ['name', 'description'];
        const suppliedKeys = Object.keys(updatedDetails);

        if (suppliedKeys.length === 0) {
            return {
                success: false,
                message: 'No update details were supplied.',
                project: null
            };
        }

        const unsupported = suppliedKeys.filter(function (key) {
            return allowedKeys.indexOf(key) === -1;
        });
        if (unsupported.length > 0) {
            return {
                success: false,
                message: `Unsupported update properties: ${unsupported.join(', ')}. Only "name" and "description" may be updated.`,
                project: null
            };
        }

        const storage = getValidatedStorage();
        if (!storage) {
            return {
                success: false,
                message: 'Storage is unavailable. Project could not be updated.',
                project: null
            };
        }

        const loaded = loadProjects('mutate');
        if (!loaded.ok || loaded.projects === null) {
            return {
                success: false,
                message: loaded.error || 'Project could not be updated.',
                project: null
            };
        }
        const projects = loaded.projects;

        const index = projects.findIndex(function (project) {
            return project.id.trim() === normalised;
        });

        if (index === -1) {
            return { success: false, message: 'Project not found.', project: null };
        }

        const existing = projects[index];

        const hasName = Object.prototype.hasOwnProperty.call(updatedDetails, 'name');
        const hasDescription = Object.prototype.hasOwnProperty.call(
            updatedDetails,
            'description'
        );

        let newDescription = existing.description;
        if (hasDescription) {
            const descResult = validateDescription(updatedDetails.description);
            if (!descResult.ok) {
                return { success: false, message: descResult.error, project: null };
            }
            newDescription = descResult.value;
        }

        let newName = existing.name;
        if (hasName) {
            if (typeof updatedDetails.name !== 'string') {
                return {
                    success: false,
                    message: 'Project name must be a string.',
                    project: null
                };
            }
            newName = updatedDetails.name.trim();
            if (newName === '') {
                return {
                    success: false,
                    message: 'Project name cannot be empty.',
                    project: null
                };
            }
        }

        if (isDuplicateName(projects, newName, existing.id)) {
            return {
                success: false,
                message: `Another project named "${newName}" already exists.`,
                project: null
            };
        }

        const updatedProject = {
            id: existing.id,
            name: newName,
            description: newDescription,
            createdAt: existing.createdAt
        };

        const updatedList = projects.slice();
        updatedList[index] = updatedProject;

        let saved;
        try {
            saved = storage.saveProjects(updatedList);
        } catch (saveError) {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.saveProjects() threw an error.',
                saveError
            );
            return {
                success: false,
                message: 'Project could not be saved to storage.',
                project: null
            };
        }

        if (saved !== true) {
            return {
                success: false,
                message: 'Project could not be saved to storage.',
                project: null
            };
        }

        return {
            success: true,
            message: `Project "${updatedProject.name}" updated.`,
            project: updatedProject
        };
    }

    /**
     * Deletes a project by ID.
     *
     * IMPORTANT: This removes only the project record. Tasks referencing the
     * deleted project ID become orphaned. The application layer must perform
     * coordinated task cleanup after a successful deletion by calling the
     * tasks module to remove or reassign the affected tasks.
     *
     * @param {string} id
     * @returns {{success: boolean, message: string}}
     */
    function deleteProject(id) {
        const normalised = normaliseId(id);
        if (normalised === '') {
            return { success: false, message: 'A valid project ID is required.' };
        }

        const storage = getValidatedStorage();
        if (!storage) {
            return {
                success: false,
                message: 'Storage is unavailable. Project could not be deleted.'
            };
        }

        const loaded = loadProjects('mutate');
        if (!loaded.ok || loaded.projects === null) {
            return {
                success: false,
                message: loaded.error || 'Project could not be deleted.'
            };
        }
        const projects = loaded.projects;

        const index = projects.findIndex(function (project) {
            return project.id.trim() === normalised;
        });

        if (index === -1) {
            return { success: false, message: 'Project not found.' };
        }

        const removedName = projects[index].name;
        const remaining = projects.slice(0, index).concat(projects.slice(index + 1));

        let saved;
        try {
            saved = storage.saveProjects(remaining);
        } catch (saveError) {
            console.error(
                'TaskFlowProjects: TaskFlowStorage.saveProjects() threw an error.',
                saveError
            );
            return {
                success: false,
                message: 'Project could not be removed from storage.'
            };
        }

        if (saved !== true) {
            return {
                success: false,
                message: 'Project could not be removed from storage.'
            };
        }

        return {
            success: true,
            message: `Project "${removedName}" deleted.`
        };
    }

    /* ---------- Expose namespace ---------- */

    window.TaskFlowProjects = {
        // Structured retrieval — preferred for the UI layer.
        getAllProjectsResult: getAllProjectsResult,
        getProjectByIdResult: getProjectByIdResult,
        // Legacy retrieval — kept for backward compatibility (documented limits).
        getAllProjects: getAllProjects,
        getProjectById: getProjectById,
        // Mutations — unchanged.
        createProject: createProject,
        updateProject: updateProject,
        deleteProject: deleteProject,
        // Status codes for getProjectByIdResult().status (frozen, read-only).
        STATUS: STATUS
    };

})(window);