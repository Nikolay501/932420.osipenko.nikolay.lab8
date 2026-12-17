const db = require("./db");

const ALLOWED_TYPES = ["cardio", "strength", "yoga"];

function validateWorkout(data) {
    if (typeof data.workout_name !== "string" || data.workout_name.trim() === "") {
        return "Название тренировки (workout_name) обязательно";
    }

    let duration = Number(data.duration_min);
    if (!Number.isInteger(duration) || duration <= 0) {
        return "Длительность (duration_min) должна быть целым числом больше 0";
    }

    if (!ALLOWED_TYPES.includes(data.type)) {
        return "Тип (type) должен быть одним из: cardio, strength, yoga";
    }

    return null;
}

//READ: получить список (с фильтром, сортировкой и суммой)
function getAllWorkouts(type, sort) {

    let order = "ASC";
    if (sort === "desc") {
        order = "DESC";
    }

    let workouts;
    let sumRow;

    if (type) {
        // Фильтр по типу: ?type=cardio
        workouts = db
            .prepare("SELECT * FROM workouts WHERE type = ? ORDER BY duration_min " + order)
            .all(type);
        sumRow = db
            .prepare("SELECT COALESCE(SUM(duration_min), 0) AS total FROM workouts WHERE type = ?")
            .get(type);
    } else {
        workouts = db
            .prepare("SELECT * FROM workouts ORDER BY duration_min " + order)
            .all();
        sumRow = db
            .prepare("SELECT COALESCE(SUM(duration_min), 0) AS total FROM workouts")
            .get();
    }

    return {
        totalDuration: sumRow.total,   
        count: workouts.length,
        workouts: workouts
    };
}

//READ: одна тренировка по id
function getWorkoutById(id) {
    return db.prepare("SELECT * FROM workouts WHERE id = ?").get(id);
}

//CREATE: добавить
function createWorkout(name, duration, type) {
    let info = db
        .prepare("INSERT INTO workouts (workout_name, duration_min, type) VALUES (?, ?, ?)")
        .run(name, duration, type);

    return getWorkoutById(info.lastInsertRowid);
}

//UPDATE: изменить
// Возвращает обновлённую запись или null, если такого id нет
function updateWorkout(id, name, duration, type) {
    let info = db
        .prepare("UPDATE workouts SET workout_name = ?, duration_min = ?, type = ? WHERE id = ?")
        .run(name, duration, type, id);

    if (info.changes === 0) {
        return null;
    }
    return getWorkoutById(id);
}

//DELETE: удалить
function deleteWorkout(id) {
    let info = db.prepare("DELETE FROM workouts WHERE id = ?").run(id);
    return info.changes > 0;
}

module.exports = {
    ALLOWED_TYPES: ALLOWED_TYPES,
    validateWorkout: validateWorkout,
    getAllWorkouts: getAllWorkouts,
    getWorkoutById: getWorkoutById,
    createWorkout: createWorkout,
    updateWorkout: updateWorkout,
    deleteWorkout: deleteWorkout
};