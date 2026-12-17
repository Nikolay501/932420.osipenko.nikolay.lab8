// Добавляет ноль впереди, если число меньше 10 (5 -> "05")
function pad(number) {
    if (number < 10) {
        return "0" + number;
    }
    return String(number);
}

// Date -> "2026-05-10"
function formatDate(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

// Date -> "2026-05-10T14:30"
function formatDateTime(date) {
    return formatDate(date) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

// Новая дата = исходная + N минут
function addMinutes(date, minutes) {
    return new Date(date.getTime() + minutes * 60000);
}

// Новая дата = исходная + N дней
function addDays(date, days) {
    let result = new Date(date.getTime());
    result.setDate(result.getDate() + days);
    return result;
}

module.exports = {
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    addMinutes: addMinutes,
    addDays: addDays
};