/* ==========================================================================
   TaskFlow — Storage Module (js/storage.js)
   Responsibility: persist projects and tasks in browser Local Storage.
   Exposes: window.TaskFlowStorage
   ========================================================================== */

(function (window) {
    'use strict';

    /* ---------- Storage keys ---------- */
    const PROJECTS_KEY = 'taskflow_projects';
    const TASKS_KEY = 'taskflow_tasks';

    /* ---------- Internal helpers ---------- */

    /**
     * Reads a key and returns a structured result.
     * Result shape:
     *   { success: true,  data: Array, error: null }   → read succeeded
     *   { success: false, data: null,  error: string } → read failed
     * A missing key is a successful empty read, NOT a failure.
     * Invalid JSON, non-array values and storage access errors are failures.
     * A failed read is never converted into a successful empty array.
     * @param {string} key - The Local Storage key to read.
     * @returns {{success: boolean, data: Array|null, error: string|null}}
     */
    function readArrayResult(key) {
        let raw;
        try {
            raw = window.localStorage.getItem(key);
        } catch (error) {
            console.error(
                `TaskFlowStorage: Failed to read key "${key}" from Local Storage.`,
                error
            );
            return {
                success: false,
                data: null,
                error: 'Local Storage could not be read.'
            };
        }

        // Missing key = genuinely empty collection (success, not failure).
        if (raw === null || raw === undefined) {
            return { success: true, data: [], error: null };
        }

        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            console.error(
                `TaskFlowStorage: Stored value for key "${key}" is not valid JSON.`,
                error
            );
            return {
                success: false,
                data: null,
                error: 'Stored value is not valid JSON.'
            };
        }

        if (!Array.isArray(parsed)) {
            console.error(
                `TaskFlowStorage: Stored value for key "${key}" is not an array.`
            );
            return {
                success: false,
                data: null,
                error: 'Stored value is not an array.'
            };
        }

        return { success: true, data: parsed, error: null };
    }

    /**
     * Safely writes an array as JSON to a Local Storage key.
     * @param {string} key - The Local Storage key to write.
     * @param {Array} value - The array to persist.
     * @returns {boolean} True on success, false on any failure.
     */
    function writeArray(key, value) {
        if (!Array.isArray(value)) {
            console.error(
                `TaskFlowStorage: Refusing to save key "${key}" — value is not an array.`
            );
            return false;
        }

        let serialised;
        try {
            serialised = JSON.stringify(value);
        } catch (error) {
            console.error(
                `TaskFlowStorage: Failed to serialise value for key "${key}".`,
                error
            );
            return false;
        }

        try {
            window.localStorage.setItem(key, serialised);
            return true;
        } catch (error) {
            console.error(
                `TaskFlowStorage: Failed to save key "${key}" to Local Storage.`,
                error
            );
            return false;
        }
    }

    /* ---------- Public API (existing, backward-compatible) ---------- */

    /**
     * Retrieves all saved projects as a plain array.
     * Returns [] on any failure. Prefer readProjects() when a caller must
     * distinguish a failed read from a genuinely empty collection.
     * @returns {Array}
     */
    function getProjects() {
        const result = readArrayResult(PROJECTS_KEY);
        return result.success ? result.data : [];
    }

    /**
     * Persists the supplied projects array.
     * @param {Array} projects
     * @returns {boolean}
     */
    function saveProjects(projects) {
        return writeArray(PROJECTS_KEY, projects);
    }

    /**
     * Retrieves all saved tasks as a plain array.
     * Returns [] on any failure. Prefer readTasks() for structured results.
     * @returns {Array}
     */
    function getTasks() {
        const result = readArrayResult(TASKS_KEY);
        return result.success ? result.data : [];
    }

    /**
     * Persists the supplied tasks array.
     * @param {Array} tasks
     * @returns {boolean}
     */
    function saveTasks(tasks) {
        return writeArray(TASKS_KEY, tasks);
    }

    /**
     * Removes only the two TaskFlow Local Storage keys.
     * Unrelated browser storage is untouched.
     * @returns {boolean} True if all removals succeeded, false otherwise.
     */
    function clearAllData() {
        let success = true;

        [PROJECTS_KEY, TASKS_KEY].forEach(function (key) {
            try {
                window.localStorage.removeItem(key);
            } catch (error) {
                success = false;
                console.error(
                    `TaskFlowStorage: Failed to remove key "${key}" from Local Storage.`,
                    error
                );
            }
        });

        return success;
    }

    /* ---------- Public API (structured reads) ---------- */

    /**
     * Structured read for projects.
     * @returns {{success: boolean, data: Array|null, error: string|null}}
     */
    function readProjects() {
        return readArrayResult(PROJECTS_KEY);
    }

    /**
     * Structured read for tasks.
     * @returns {{success: boolean, data: Array|null, error: string|null}}
     */
    function readTasks() {
        return readArrayResult(TASKS_KEY);
    }

    /* ---------- Expose namespace ---------- */

    window.TaskFlowStorage = {
        // Existing API — unchanged signatures and return types.
        getProjects: getProjects,
        saveProjects: saveProjects,
        getTasks: getTasks,
        saveTasks: saveTasks,
        clearAllData: clearAllData,
        // Structured reads — surface read failures to callers.
        readProjects: readProjects,
        readTasks: readTasks
    };

})(window);