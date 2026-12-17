let workoutForm = document.getElementById("workout-form");
let workoutNameInput = document.getElementById("workout-name");
let workoutDurationInput = document.getElementById("workout-duration");
let workoutTypeSelect = document.getElementById("workout-type");
let filterTypeSelect = document.getElementById("filter-type");
let sortOrderSelect = document.getElementById("sort-order");
let workoutsList = document.getElementById("workouts-list");
let workoutsTotal = document.getElementById("workouts-total");
let workoutsMessage = document.getElementById("workouts-message");

function showMessage(text) {
    workoutsMessage.textContent = text;
}

function sendRequest(url, method, bodyObject) {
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

function renderWorkouts(list) {
    workoutsList.innerHTML = "";

    if (list.length === 0) {
        let empty = document.createElement("p");
        empty.textContent = "Тренировок нет.";
        workoutsList.appendChild(empty);
        return;
    }

    for (let i = 0; i < list.length; i++) {
        let item = list[i];

        let card = document.createElement("article");
        card.classList.add("card");

        let title = document.createElement("h3");
        title.textContent = item.workout_name;

        let durationText = document.createElement("p");
        durationText.textContent = "Длительность: " + item.duration_min + " мин";

        let typeText = document.createElement("p");
        typeText.textContent = "Тип: " + item.type;

        // Кнопка "Изменить" (запрос PUT)
        let editBtn = document.createElement("button");
        editBtn.textContent = "Изменить";
        editBtn.setAttribute("type", "button");
        editBtn.classList.add("delete-btn");

        editBtn.onclick = function () {
            let newName = prompt("Название тренировки:", item.workout_name);
            if (newName === null) return;

            let newDuration = prompt("Длительность (мин):", item.duration_min);
            if (newDuration === null) return;

            let newType = prompt("Тип (cardio, strength, yoga):", item.type);
            if (newType === null) return;

            sendRequest("/api/workouts/" + item.id, "PUT", {
                workout_name: newName,
                duration_min: Number(newDuration),
                type: newType
            }).then(function (data) {
                if (data.error) {
                    showMessage("Ошибка: " + data.error);
                } else {
                    showMessage("Тренировка обновлена");
                    loadWorkouts();
                }
            });
        };

        //Кнопка "Удалить" (запрос DELETE)
        let deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Удалить";
        deleteBtn.setAttribute("type", "button");
        deleteBtn.classList.add("delete-btn");

        deleteBtn.onclick = function () {
            sendRequest("/api/workouts/" + item.id, "DELETE").then(function (data) {
                if (data.error) {
                    showMessage("Ошибка: " + data.error);
                } else {
                    showMessage("Тренировка удалена");
                    loadWorkouts();
                }
            });
        };

        card.appendChild(title);
        card.appendChild(durationText);
        card.appendChild(typeText);
        card.appendChild(editBtn);
        card.appendChild(deleteBtn);

        workoutsList.appendChild(card);
    }
}

// Загрузка списка с сервера (запрос GET) с учётом фильтра и сортировки
function loadWorkouts() {
    let url = "/api/workouts?sort=" + sortOrderSelect.value;

    if (filterTypeSelect.value) {
        url = url + "&type=" + filterTypeSelect.value;
    }

    sendRequest(url, "GET")
        .then(function (data) {
            if (data.error) {
                showMessage(data.error);
                return;
            }

            renderWorkouts(data.workouts);
            workoutsTotal.textContent =
                "Тренировок: " + data.count +
                ". Суммарная длительность: " + data.totalDuration + " мин.";
        })
        .catch(function (err) {
            console.error("Ошибка загрузки тренировок:", err);
            showMessage("Не удалось связаться с сервером.");
        });
}

// Добавление тренировки по отправке формы (запрос POST)
workoutForm.onsubmit = function (event) {
    event.preventDefault(); // чтобы страница не перезагружалась

    let newWorkout = {
        workout_name: workoutNameInput.value,
        duration_min: Number(workoutDurationInput.value),
        type: workoutTypeSelect.value
    };

    sendRequest("/api/workouts", "POST", newWorkout)
        .then(function (data) {
            if (data.error) {
                showMessage("Ошибка: " + data.error);
            } else {
                showMessage("Тренировка добавлена");
                workoutForm.reset();
                loadWorkouts();
            }
        })
        .catch(function (err) {
            console.error(err);
            showMessage("Не удалось связаться с сервером.");
        });
};

// Фильтр и сортировка: при смене значения заново загружаем список
filterTypeSelect.onchange = loadWorkouts;
sortOrderSelect.onchange = loadWorkouts;

// Первая загрузка при открытии страницы
loadWorkouts();