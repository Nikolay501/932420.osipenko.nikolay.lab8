const CACHE_NAME = "space-app-cache-v3";


const FILES_TO_CACHE = [
    "/",
    "/index.html",
    "/style.css",
    "/script.js",
    "/workouts-client.js",
    "/events-client.js",
    "/manifest.json",
    "/images/Nikolay_Osipenko.jpg",
    "/images/icon-192.png",
    "/images/icon-512.png"
];


//
self.addEventListener("install", function (event) {
    console.log("Установка и кэшировние статики...");
    self.skipWaiting(); 
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            return cache.addAll(FILES_TO_CACHE);
        })
    );
});


// 2. Активация и удаление старых версий кэша
self.addEventListener("activate", function (event) {
    console.log("Service Worker Активирован");
    event.waitUntil(
        caches.keys().then(function (keyList) {
            return Promise.all(
                keyList.map(function (key) {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        }).then(function () {
            return self.clients.claim(); 
        })
    );
});


// 3. Перехват запросов 
self.addEventListener("fetch", function (event) {


    if (event.request.url.includes("/api/")) {
        event.respondWith(
            fetch(event.request).catch(function () {
                // Сервер недоступен (офлайн) - возвращаем JSON-ответ
                return new Response(
                    JSON.stringify({
                        error: "Офлайн-режим: сервер недоступен"
                    }),
                    { headers: { "Content-Type": "application/json" } }
                );
            })
        );
        return;
    }


    event.respondWith(
        caches.match(event.request).then(function (response) {
            return response || fetch(event.request);
        })
    );
});