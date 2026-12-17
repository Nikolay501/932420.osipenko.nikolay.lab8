const Database = require("better-sqlite3");
const path = require("path");
const dateUtils = require("./dateUtils");


// Открываем (а если файла нет то создаём) файл базы данных workouts.db
const db = new Database(path.join(__dirname, "workouts.db"));


db.exec(`
    CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workout_name TEXT NOT NULL,
        duration_min INTEGER NOT NULL CHECK (duration_min > 0),
        type TEXT NOT NULL CHECK (type IN ('cardio', 'strength', 'yoga'))
    )
`);


// ЛР8: таблица событий календаря
db.exec(`
    CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        date_time TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT '',
        reminder_minutes INTEGER NOT NULL CHECK (reminder_minutes > 0)
    )
`);

// Индекс по дате: выборки "сегодня / неделя / дата" и сортировка работают быстрее
db.exec("CREATE INDEX IF NOT EXISTS idx_events_date_time ON events (date_time)");


// Если таблица тренировок пустая (первый запуск) - добавим несколько тренировок для примера
let row = db.prepare("SELECT COUNT(*) AS cnt FROM workouts").get();

if (row.cnt === 0) {
    let insert = db.prepare(
        "INSERT INTO workouts (workout_name, duration_min, type) VALUES (?, ?, ?)"
    );
    insert.run("Утренняя пробежка", 30, "cardio");
    insert.run("Силовая на грудь и спину", 60, "strength");
    insert.run("Вечерняя йога", 45, "yoga");
}


// Если таблица событий пустая - добавим события, даты считаем от "сейчас"
let eventsRow = db.prepare("SELECT COUNT(*) AS cnt FROM events").get();

if (eventsRow.cnt === 0) {
    let now = new Date();

    let insertEvent = db.prepare(
        "INSERT INTO events (title, date_time, location, reminder_minutes) VALUES (?, ?, ?, ?)"
    );

    insertEvent.run(
        "Наблюдение Луны в телескоп",
        dateUtils.formatDateTime(dateUtils.addMinutes(now, 40)),
        "Двор",
        15
    );
    insertEvent.run(
        "Встреча астрокружка",
        dateUtils.formatDateTime(dateUtils.addMinutes(now, 180)),
        "Библиотека",
        30
    );
    insertEvent.run(
        "Метеорный поток",
        dateUtils.formatDateTime(dateUtils.addDays(now, 2)),
        "За городом",
        60
    );
    insertEvent.run(
        "Лекция по астрофотографии",
        dateUtils.formatDateTime(dateUtils.addDays(now, 5)),
        "Онлайн",
        15
    );
    insertEvent.run(
        "Съёмка Млечного Пути",
        dateUtils.formatDateTime(dateUtils.addDays(now, 20)),
        "Горы",
        120
    );
}


// Отдаём подключение другим файлам
module.exports = db;    