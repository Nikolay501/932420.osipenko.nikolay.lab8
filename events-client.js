// ---------- Элементы страницы ----------
let tabListBtn = document.getElementById("tab-list");
let tabDayBtn = document.getElementById("tab-day");
let panelList = document.getElementById("panel-list");
let panelDay = document.getElementById("panel-day");

let eventsRangeSelect = document.getElementById("events-range");
let eventsDateInput = document.getElementById("events-date");
let eventsResetBtn = document.getElementById("events-reset-date");
let eventsCountText = document.getElementById("events-count");
let eventsListBox = document.getElementById("events-list");

let dayDateInput = document.getElementById("day-date");
let dayPrevBtn = document.getElementById("day-prev");
let dayNextBtn = document.getElementById("day-next");
let dayTodayBtn = document.getElementById("day-today");
let dayListBox = document.getElementById("day-list");

let openEventDialogBtn = document.getElementById("open-event-dialog");
let eventDialog = document.getElementById("event-dialog");
let eventDialogTitle = document.getElementById("event-dialog-title");
let eventForm = document.getElementById("event-form");
let eventTitleInput = document.getElementById("event-title");
let eventDateTimeInput = document.getElementById("event-date-time");
let eventLocationInput = document.getElementById("event-location");
let eventReminderInput = document.getElementById("event-reminder");
let eventErrorText = document.getElementById("event-error");
let eventCancelBtn = document.getElementById("event-cancel");

let eventsMessage = document.getElementById("events-message");
let remindersBox = document.getElementById("reminders-box");


// ---------- Состояние ----------
let currentEventsView = "list";   // "list" или "day"
let editingEventId = null;        // null = создаём, число = редактируем событие с этим id
let shownReminders = {};          // какие напоминания уже показали


// ---------- Вспомогательные функции ----------

// Запрос к серверу (так же, как в ЛР7)
function eventsApi(url, method, bodyObject) {
    let options = {
        method: method,
        headers: { "Content-Type": "application/json" }
    };

    if (bodyObject) {
        options.body = JSON.stringify(bodyObject);
    }

    return fetch(url, options).then(function (response) {
        return response.json();
    });
}

function showEventsMessage(text) {
    eventsMessage.textContent = text;
}

// Date -> "2026-05-10"
function toLocalDateString(date) {
    let month = date.getMonth() + 1;
    let day = date.getDate();

    if (month < 10) month = "0" + month;
    if (day < 10) day = "0" + day;

    return date.getFullYear() + "-" + month + "-" + day;
}

// "2026-05-10T14:30" -> "10.05.2026 14:30"
function formatEventDate(dateTime) {
    let parts = dateTime.split("T");
    let date = parts[0].split("-");
    return date[2] + "." + date[1] + "." + date[0] + " " + parts[1];
}


// ---------- Отрисовка ----------

// Одна карточка события
function createEventCard(item) {
    let card = document.createElement("article");
    card.classList.add("card");

    if (item.isPast) {
        card.classList.add("event-past");
    }

    let title = document.createElement("h3");
    title.textContent = item.title;
    card.appendChild(title);

    // Индикатор "скоро"
    if (item.isSoon) {
        let soonText = document.createElement("p");
        let badge = document.createElement("span");
        badge.classList.add("soon-badge");
        badge.textContent = "Скоро: через " + item.minutesLeft + " мин";
        soonText.appendChild(badge);
        card.appendChild(soonText);
    }

    if (item.isPast) {
        let pastText = document.createElement("p");
        pastText.textContent = "Событие уже прошло";
        card.appendChild(pastText);
    }

    // Время в семантическом теге <time>
    let timeLine = document.createElement("p");
    let timeTag = document.createElement("time");
    timeTag.setAttribute("datetime", item.date_time);
    timeTag.textContent = formatEventDate(item.date_time);
    timeLine.appendChild(document.createTextNode("Когда: "));
    timeLine.appendChild(timeTag);
    card.appendChild(timeLine);

    if (item.location) {
        let placeText = document.createElement("p");
        placeText.textContent = "Место: " + item.location;
        card.appendChild(placeText);
    }

    let reminderText = document.createElement("p");
    reminderText.textContent = "Напоминание: за " + item.reminder_minutes + " мин";
    card.appendChild(reminderText);

    // Кнопка "Изменить"
    let editBtn = document.createElement("button");
    editBtn.textContent = "Изменить";
    editBtn.setAttribute("type", "button");
    editBtn.setAttribute("aria-label", "Изменить событие «" + item.title + "»");
    editBtn.classList.add("delete-btn");
    editBtn.onclick = function () {
        openEventDialog(item);
    };

    // Кнопка "Удалить"
    let deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Удалить";
    deleteBtn.setAttribute("type", "button");
    deleteBtn.setAttribute("aria-label", "Удалить событие «" + item.title + "»");
    deleteBtn.classList.add("delete-btn");
    deleteBtn.onclick = function () {
        if (!confirm("Удалить событие «" + item.title + "»?")) return;

        eventsApi("/api/events/" + item.id, "DELETE").then(function (data) {
            if (data.error) {
                showEventsMessage("Ошибка: " + data.error);
            } else {
                showEventsMessage("Событие удалено");
                loadEvents();
            }
        });
    };

    card.appendChild(editBtn);
    card.appendChild(deleteBtn);

    return card;
}

// Рисуем список карточек в нужный контейнер
function renderEvents(list, box) {
    box.innerHTML = "";

    if (list.length === 0) {
        let empty = document.createElement("p");
        empty.textContent = "Событий нет.";
        box.appendChild(empty);
        return;
    }

    for (let i = 0; i < list.length; i++) {
        box.appendChild(createEventCard(list[i]));
    }
}


// ---------- Загрузка (READ) ----------

function loadEvents() {
    let url = "/api/events";

    if (currentEventsView === "list") {
        let params = [];

        if (eventsRangeSelect.value) {
            params.push("range=" + eventsRangeSelect.value);
        }
        if (eventsDateInput.value) {
            params.push("date=" + eventsDateInput.value);
        }
        if (params.length > 0) {
            url = url + "?" + params.join("&");
        }
    } else {
        if (!dayDateInput.value) {
            dayDateInput.value = toLocalDateString(new Date());
        }
        url = url + "?date=" + dayDateInput.value;
    }

    eventsApi(url, "GET")
        .then(function (data) {
            if (data.error) {
                showEventsMessage(data.error);
                return;
            }

            if (currentEventsView === "list") {
                renderEvents(data.events, eventsListBox);
                eventsCountText.textContent = "Событий: " + data.count;
            } else {
                renderEvents(data.events, dayListBox);
            }
        })
        .catch(function (err) {
            console.error("Ошибка загрузки событий:", err);
            showEventsMessage("Не удалось связаться с сервером.");
        });
}


// ---------- Напоминания (эмуляция) ----------

function addReminder(item) {
    let box = document.createElement("div");
    box.classList.add("reminder-item");

    let text = document.createElement("p");
    if (item.minutesLeft <= 0) {
        text.textContent = "Напоминание: «" + item.title + "» начинается сейчас!";
    } else {
        text.textContent = "Напоминание: «" + item.title + "» начнётся через " + item.minutesLeft + " мин.";
    }

    let closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "Закрыть";
    closeBtn.classList.add("action-btn");
    closeBtn.onclick = function () {
        box.remove();
    };

    box.appendChild(text);
    box.appendChild(closeBtn);
    remindersBox.appendChild(box);
}

function checkReminders() {
    eventsApi("/api/events/reminders", "GET")
        .then(function (data) {
            if (data.error) return;

            for (let i = 0; i < data.events.length; i++) {
                let item = data.events[i];
                let key = item.id + "-" + item.date_time;

                // Одно и то же напоминание показываем только один раз
                if (shownReminders[key]) continue;

                shownReminders[key] = true;
                addReminder(item);
            }
        })
        .catch(function (err) {
            console.error("Ошибка проверки напоминаний:", err);
        });
}


// ---------- Табы ----------

function selectTab(view) {
    currentEventsView = view;

    if (view === "list") {
        panelList.classList.remove("hidden");
        panelDay.classList.add("hidden");
        tabListBtn.setAttribute("aria-selected", "true");
        tabDayBtn.setAttribute("aria-selected", "false");
    } else {
        panelList.classList.add("hidden");
        panelDay.classList.remove("hidden");
        tabListBtn.setAttribute("aria-selected", "false");
        tabDayBtn.setAttribute("aria-selected", "true");
    }

    loadEvents();
}

tabListBtn.onclick = function () {
    selectTab("list");
};
tabDayBtn.onclick = function () {
    selectTab("day");
};


// ---------- Фильтры вида "Список" ----------

eventsRangeSelect.onchange = function () {
    eventsDateInput.value = "";
    loadEvents();
};

eventsDateInput.onchange = function () {
    eventsRangeSelect.value = "";
    loadEvents();
};

eventsResetBtn.onclick = function () {
    eventsRangeSelect.value = "";
    eventsDateInput.value = "";
    loadEvents();
};


// ---------- Вид "День" ----------

function changeDay(delta) {
    let base = new Date();

    if (dayDateInput.value) {
        base = new Date(dayDateInput.value + "T00:00");
    }

    base.setDate(base.getDate() + delta);
    dayDateInput.value = toLocalDateString(base);
    loadEvents();
}

dayPrevBtn.onclick = function () {
    changeDay(-1);
};
dayNextBtn.onclick = function () {
    changeDay(1);
};
dayTodayBtn.onclick = function () {
    dayDateInput.value = toLocalDateString(new Date());
    loadEvents();
};
dayDateInput.onchange = loadEvents;


// ---------- Модальное окно (CREATE и UPDATE) ----------

function openEventDialog(item) {
    eventErrorText.textContent = "";

    if (item) {
        // Режим редактирования
        editingEventId = item.id;
        eventDialogTitle.textContent = "Изменить событие";
        eventTitleInput.value = item.title;
        eventDateTimeInput.value = item.date_time;
        eventLocationInput.value = item.location;
        eventReminderInput.value = item.reminder_minutes;
    } else {
        // Режим создания
        editingEventId = null;
        eventDialogTitle.textContent = "Новое событие";
        eventForm.reset();
    }

    eventDialog.showModal(); // открывает окно поверх страницы
}

openEventDialogBtn.onclick = function () {
    openEventDialog(null);
};

eventCancelBtn.onclick = function () {
    eventDialog.close();
};

eventForm.onsubmit = function (e) {
    e.preventDefault(); // страница не перезагружается

    let eventData = {
        title: eventTitleInput.value,
        date_time: eventDateTimeInput.value,
        location: eventLocationInput.value,
        reminder_minutes: Number(eventReminderInput.value)
    };

    let url = "/api/events";
    let method = "POST";
    let successText = "Событие добавлено";

    if (editingEventId !== null) {
        url = url + "/" + editingEventId;
        method = "PUT";
        successText = "Событие обновлено";
    }

    eventsApi(url, method, eventData)
        .then(function (data) {
            if (data.error) {
                // Ошибку показываем внутри окна, окно остаётся открытым
                eventErrorText.textContent = "Ошибка: " + data.error;
                return;
            }

            eventDialog.close();
            showEventsMessage(successText);
            loadEvents();
            checkReminders();
        })
        .catch(function (err) {
            console.error(err);
            eventErrorText.textContent = "Не удалось связаться с сервером.";
        });
};


// ---------- Запуск ----------

dayDateInput.value = toLocalDateString(new Date());
loadEvents();
checkReminders();

// Раз в 30 секунд обновляем список (индикатор "скоро") и проверяем напоминания
setInterval(function () {
    loadEvents();
    checkReminders();
}, 30000);