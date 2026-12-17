const db = require("./db");
const dateUtils = require("./dateUtils");


const ALLOWED_RANGES = ["today", "week"];
const DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SOON_MINUTES = 60; // событие "скоро", если начнётся в ближайший час


// Проверка даты "ГГГГ-ММ-ДД" (в том числе что такой день существует)
function isValidDate(value) {
    if (typeof value !== "string" || !DATE_REGEX.test(value)) {
        return false;
    }
    let d = new Date(value + "T00:00");
    return !isNaN(d.getTime()) && dateUtils.formatDate(d) === value;
}


// Проверка данных события. Возвращает текст ошибки или null
function validateEvent(data) {
    if (typeof data.title !== "string" || data.title.trim() === "") {
        return "Название события (title) обязательно";
    }

    if (typeof data.date_time !== "string" || !DATE_TIME_REGEX.test(data.date_time)) {
        return "Дата и время (date_time) должны быть в формате ГГГГ-ММ-ДДTЧЧ:ММ";
    }

    let eventDate = new Date(data.date_time);

    // Если дата "съехала" (например, 31 февраля), значит такой даты нет
    if (isNaN(eventDate.getTime()) || dateUtils.formatDateTime(eventDate) !== data.date_time) {
        return "Такой даты не существует";
    }

    // Дата не должна быть в прошлом
    if (eventDate.getTime() <= Date.now()) {
        return "Дата события не может быть в прошлом";
    }

    let reminder = Number(data.reminder_minutes);
    if (!Number.isInteger(reminder) || reminder <= 0) {
        return "Напоминание (reminder_minutes) должно быть целым числом больше 0";
    }

    if (data.location !== undefined && data.location !== null && typeof data.location !== "string") {
        return "Место (location) должно быть строкой";
    }

    return null;
}


// Добавляем к событию вычисляемые поля: сколько минут осталось, "скоро", "прошло"
function addFlags(event) {
    let now = Date.now();
    let start = new Date(event.date_time).getTime();
    let minutesLeft = Math.round((start - now) / 60000);

    event.minutesLeft = minutesLeft;
    event.isPast = start < now;
    event.isSoon = minutesLeft >= 0 && minutesLeft <= SOON_MINUTES;

    return event;
}


// READ: список событий. range = today | week, date = "2026-05-10"
function getAllEvents(range, date) {
    let sql = "SELECT * FROM events";
    let params = [];

    let fromDate = null;
    let toDate = null;

    if (date) {
        fromDate = date;
        toDate = date;
    } else if (range === "today") {
        fromDate = dateUtils.formatDate(new Date());
        toDate = fromDate;
    } else if (range === "week") {
        fromDate = dateUtils.formatDate(new Date());
        toDate = dateUtils.formatDate(dateUtils.addDays(new Date(), 6));
    }

    if (fromDate) {
        sql = sql + " WHERE date_time >= ? AND date_time <= ?";
        params.push(fromDate + "T00:00", toDate + "T23:59");
    }

    sql = sql + " ORDER BY date_time ASC";

    let events = db.prepare(sql).all(params);

    for (let i = 0; i < events.length; i++) {
        addFlags(events[i]);
    }

    return {
        count: events.length,
        events: events
    };
}


// READ: одно событие по id (или undefined)
function getEventById(id) {
    let row = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
    if (!row) {
        return undefined;
    }
    return addFlags(row);
}


// CREATE
function createEvent(title, dateTime, location, reminder) {
    let info = db
        .prepare("INSERT INTO events (title, date_time, location, reminder_minutes) VALUES (?, ?, ?, ?)")
        .run(title, dateTime, location, reminder);

    return getEventById(info.lastInsertRowid);
}


// UPDATE: вернёт обновлённое событие или null, если id нет
function updateEvent(id, title, dateTime, location, reminder) {
    let info = db
        .prepare("UPDATE events SET title = ?, date_time = ?, location = ?, reminder_minutes = ? WHERE id = ?")
        .run(title, dateTime, location, reminder, id);

    if (info.changes === 0) {
        return null;
    }
    return getEventById(id);
}


// DELETE: true, если удалили
function deleteEvent(id) {
    let info = db.prepare("DELETE FROM events WHERE id = ?").run(id);
    return info.changes > 0;
}


// Напоминания (эмуляция): события, которые ещё не начались,
// но до начала осталось не больше, чем reminder_minutes
function getDueReminders() {
    let nowText = dateUtils.formatDateTime(new Date());

    let rows = db
        .prepare("SELECT * FROM events WHERE date_time >= ? ORDER BY date_time ASC")
        .all(nowText);

    let due = [];

    for (let i = 0; i < rows.length; i++) {
        addFlags(rows[i]);
        if (rows[i].minutesLeft >= 0 && rows[i].minutesLeft <= rows[i].reminder_minutes) {
            due.push(rows[i]);
        }
    }

    return {
        count: due.length,
        events: due
    };
}


module.exports = {
    ALLOWED_RANGES: ALLOWED_RANGES,
    isValidDate: isValidDate,
    validateEvent: validateEvent,
    getAllEvents: getAllEvents,
    getEventById: getEventById,
    createEvent: createEvent,
    updateEvent: updateEvent,
    deleteEvent: deleteEvent,
    getDueReminders: getDueReminders
};