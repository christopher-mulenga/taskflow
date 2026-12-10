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
     * Safely reads a key from Local Storage and parses it as an array.
     * Returns an empty array on any failure (missing data, invalid JSON,
     * non-array content, or storage access errors).
     * No preliminary availability check is performed, so reading existing
     * data works even when storage is full.
     * @param {string} key - The Local Storage key to read.
     * @returns {Array} Parsed array, or [] on failure.
     */
    function readArray(key) {
        let raw;
        try {
            raw = window.localStorage.getItem(key);
        } catch (error) {
            console.error(
                `TaskFlowStorage: Failed to read key "${key}" from Local Storage.`,
                error
            );
            return [];
        }

        // Nothing stored yet — return an empty array without error.
        if (raw === null || raw === undefined) {
            return [];
        }

        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            console.error(
                `TaskFlowStorage: Stored value for key "${key}" is not valid JSON.`,
                error
            );
            return [];
        }

        if (!Array.isArray(parsed)) {
            console.error(
                `TaskFlowStorage: Stored value for key "${key}" is not an array.`
            );
            return [];
        }

        return parsed;
    }

    /**
     * Safely writes an array as JSON to a Local Storage key.
     * Validates input, serialises, and attempts to save directly.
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
            // Circular references, BigInt, etc.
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
            // QuotaExceededError, SecurityError, or storage unavailable.
            console.error(
                `TaskFlowStorage: Failed to save key "${key}" to Local Storage.`,
                error
            );
            return false;
        }
    }

    /* ---------- Public API ---------- */

    /**
     * Retrieves all saved projects.
     * @returns {Array} Array of project objects, or [] if unavailable/invalid.
     */
    function getProjects() {
        return readArray(PROJECTS_KEY);
    }

    /**
     * Persists the supplied projects array.
     * @param {Array} projects - The projects to save.
     * @returns {boolean} True on success, false on failure.
     */
    function saveProjects(projects) {
        return writeArray(PROJECTS_KEY, projects);
    }

    /**
     * Retrieves all saved tasks.
     * @returns {Array} Array of task objects, or [] if unavailable/invalid.
     */
    function getTasks() {
        return readArray(TASKS_KEY);
    }

    /**
     * Persists the supplied tasks array.
     * @param {Array} tasks - The tasks to save.
     * @returns {boolean} True on success, false on failure.
     */
    function saveTasks(tasks) {
        return writeArray(TASKS_KEY, tasks);
    }

    /**
     * Removes only the two TaskFlow Local Storage keys.
     * Unrelated browser storage is left untouched. Each removal is attempted
     * independently; the function returns true only if both succeed.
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

    /* ---------- Expose namespace ---------- */

    window.TaskFlowStorage = {
        getProjects: getProjects,
        saveProjects: saveProjects,
        getTasks: getTasks,
        saveTasks: saveTasks,
        clearAllData: clearAllData
    };

})(window);
