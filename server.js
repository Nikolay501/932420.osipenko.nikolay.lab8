const express = require("express");
const path = require("path");
const workoutsModel = require("./workoutsModel"); //модуль с CRUD-функциями
const eventsModel = require("./eventsModel"); // модуль с CRUD-функциями событий (ЛР8)
const app = express();
const PORT = 3000;


app.use(express.json());

// 1 Раздача статических файлов (HTML, CSS, JS, картинки) из текущей папки
app.use(express.static(__dirname));

let totalRequests = 0;

// 2 Главная страница
app.get("/", function (req, res) {
    res.sendFile(path.join(__dirname, "index.html"));
});

// 3 О себе
app.get("/about", function (req, res) {
    let topic = req.query.topic;

    if (topic) {
        res.send(
            "<h1>Страница «О себе»: Николай Осипенко</h1>" +
            "<p>Вы запросили дополнительную тему через query-параметр: <b>" + topic + "</b></p>" +
            "<a href='/'>Вернуться на главную</a>"
        );
    } else {
        res.send(
            "<h1>Страница «О себе»: Николай Осипенко</h1>" +
            "<p>Космический энтузиаст и астроном-любитель.</p>" +
            "<p><i>Подсказка: добавьте в адресную строку ?topic=telescopes для проверки query-параметров.</i></p>" +
            "<a href='/'>Вернуться на главную</a>"
        );
    }
});

// 4 Маршрут из общего задания: GET /api/status (JSON ответ)
app.get("/api/status", function (req, res) {
    res.json({
        status: "OK",
        server: "Express Node.js",
        author: "Николай Осипенко"
    });
});

// Каждый запрос увеличивает счётчик в памяти и возвращает JSON
app.get("/api/stats", function (req, res) {
    totalRequests = totalRequests + 1;

    let currentIsoTime = new Date().toISOString();

    res.json({
        totalRequests: totalRequests,
        lastRequest: currentIsoTime,
        endpoint: "/api/stats"
    });
});

app.get("/api/object/:name", function (req, res) {
    let objectName = req.params.name;
    let unit = req.query.unit || "а.е.";

    res.json({
        object: objectName,
        measurementUnit: unit,
        message: "Информация об объекте «" + objectName + "» успешно получена"
    });
});



// READ: GET /api/workouts?type=cardio&sort=desc
app.get("/api/workouts", function (req, res) {
    let type = req.query.type;
    let sort = req.query.sort;

    // Если передали фильтр, он должен быть одним из допустимых типов
    if (type && !workoutsModel.ALLOWED_TYPES.includes(type)) {
        return res.status(400).json({
            error: "Неизвестный тип. Допустимо: cardio, strength, yoga"
        });
    }

    res.json(workoutsModel.getAllWorkouts(type, sort));
});

// CREATE: POST /api/workouts
app.post("/api/workouts", function (req, res) {
    let body = req.body || {};

    let error = workoutsModel.validateWorkout(body);
    if (error) {
        return res.status(400).json({ error: error });
    }

    let created = workoutsModel.createWorkout(
        body.workout_name.trim(),
        Number(body.duration_min),
        body.type
    );

    res.status(201).json(created); // 201 = "создано"
});

// UPDATE: PUT /api/workouts/5
app.put("/api/workouts/:id", function (req, res) {
    let id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: "id должен быть числом" });
    }

    let body = req.body || {};

    let error = workoutsModel.validateWorkout(body);
    if (error) {
        return res.status(400).json({ error: error });
    }

    let updated = workoutsModel.updateWorkout(
        id,
        body.workout_name.trim(),
        Number(body.duration_min),
        body.type
    );

    if (!updated) {
        return res.status(404).json({ error: "Тренировка с id " + id + " не найдена" });
    }

    res.json(updated);
});

// DELETE: DELETE /api/workouts/5
app.delete("/api/workouts/:id", function (req, res) {
    let id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: "id должен быть числом" });
    }

    let deleted = workoutsModel.deleteWorkout(id);

    if (!deleted) {
        return res.status(404).json({ error: "Тренировка с id " + id + " не найдена" });
    }

    res.json({ message: "Тренировка удалена", id: id });
});

// ===================== ЛР8: API событий календаря =====================

// GET /api/events?range=today|week&date=2026-05-10
app.get("/api/events", function (req, res) {
    let range = req.query.range;
    let date = req.query.date;

    if (range && !eventsModel.ALLOWED_RANGES.includes(range)) {
        return res.status(400).json({ error: "Неизвестный range. Допустимо: today, week" });
    }

    if (date && !eventsModel.isValidDate(date)) {
        return res.status(400).json({ error: "date должна быть в формате ГГГГ-ММ-ДД" });
    }

    res.json(eventsModel.getAllEvents(range, date));
});


// GET /api/events/reminders: события, о которых пора напомнить (эмуляция напоминаний)
app.get("/api/events/reminders", function (req, res) {
    res.json(eventsModel.getDueReminders());
});


// GET /api/events/5: одно событие
app.get("/api/events/:id", function (req, res) {
    let id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: "id должен быть числом" });
    }

    let found = eventsModel.getEventById(id);

    if (!found) {
        return res.status(404).json({ error: "Событие с id " + id + " не найдено" });
    }

    res.json(found);
});


// POST /api/events: создать
app.post("/api/events", function (req, res) {
    let body = req.body || {};

    let error = eventsModel.validateEvent(body);
    if (error) {
        return res.status(400).json({ error: error });
    }

    let created = eventsModel.createEvent(
        body.title.trim(),
        body.date_time,
        (body.location || "").trim(),
        Number(body.reminder_minutes)
    );

    res.status(201).json(created);
});


// PUT /api/events/5: изменить
app.put("/api/events/:id", function (req, res) {
    let id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: "id должен быть числом" });
    }

    let body = req.body || {};

    let error = eventsModel.validateEvent(body);
    if (error) {
        return res.status(400).json({ error: error });
    }

    let updated = eventsModel.updateEvent(
        id,
        body.title.trim(),
        body.date_time,
        (body.location || "").trim(),
        Number(body.reminder_minutes)
    );

    if (!updated) {
        return res.status(404).json({ error: "Событие с id " + id + " не найдено" });
    }

    res.json(updated);
});


// DELETE /api/events/5: удалить
app.delete("/api/events/:id", function (req, res) {
    let id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: "id должен быть числом" });
    }

    let deleted = eventsModel.deleteEvent(id);

    if (!deleted) {
        return res.status(404).json({ error: "Событие с id " + id + " не найдено" });
    }

    res.json({ message: "Событие удалено", id: id });
});

// Запуск сервера
app.listen(PORT, function () {
    console.log("Сервер успешно запущен! Откройте в браузере: http://localhost:" + PORT);
});