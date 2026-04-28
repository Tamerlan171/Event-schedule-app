<?php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');       // Твой MySQL пользователь
define('DB_PASS', '');           // Твой MySQL пароль
define('DB_NAME', 'event_schedule');

$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

if ($conn->connect_error) {
    die(json_encode(['error' => 'Ошибка подключения: ' . $conn->connect_error]));
}

$conn->set_charset('utf8mb4');
?>