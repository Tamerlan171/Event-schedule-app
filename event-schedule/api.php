<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ($method) {
    case 'GET':
        if ($action === 'get_all') {
            getEvents($conn);
        } elseif ($action === 'get_one') {
            getEvent($conn, $_GET['id'] ?? 0);
        } elseif ($action === 'get_reminders') {
            getReminders($conn);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        if ($action === 'add') {
            addEvent($conn, $data);
        } elseif ($action === 'edit') {
            editEvent($conn, $data);
        } elseif ($action === 'delete') {
            deleteEvent($conn, $data['id'] ?? 0);
        } elseif ($action === 'status') {
            updateStatus($conn, $data);
        }
        break;
}

function getEvents($conn) {
    $search    = $_GET['search']   ?? '';
    $priority  = $_GET['priority'] ?? '';
    $status    = $_GET['status']   ?? '';
    $date      = $_GET['date']     ?? '';

    $sql = "SELECT * FROM events WHERE 1=1";
    $params = [];
    $types = '';

    if ($search) {
        $sql .= " AND title LIKE ?";
        $params[] = "%$search%";
        $types .= 's';
    }
    if ($priority) {
        $sql .= " AND priority = ?";
        $params[] = $priority;
        $types .= 's';
    }
    if ($status) {
        $sql .= " AND status = ?";
        $params[] = $status;
        $types .= 's';
    }
    if ($date) {
        $sql .= " AND event_date = ?";
        $params[] = $date;
        $types .= 's';
    }

    $sql .= " ORDER BY event_date ASC, event_time ASC";

    $stmt = $conn->prepare($sql);
    if ($params) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $result = $stmt->get_result();

    $events = [];
    while ($row = $result->fetch_assoc()) {
        $events[] = $row;
    }

    echo json_encode(['success' => true, 'events' => $events]);
}

function getEvent($conn, $id) {
    $stmt = $conn->prepare("SELECT * FROM events WHERE id = ?");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $result = $stmt->get_result();
    $event = $result->fetch_assoc();

    if ($event) {
        echo json_encode(['success' => true, 'event' => $event]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Событие не найдено']);
    }
}

function getReminders($conn) {
    // Получаем события, до которых осталось reminder_time минут (±1 минута)
    $sql = "SELECT * FROM events 
            WHERE status = 'planned'
            AND TIMESTAMPDIFF(MINUTE, NOW(), CONCAT(event_date, ' ', event_time)) BETWEEN (reminder_time - 1) AND (reminder_time + 1)";
    
    $result = $conn->query($sql);
    $reminders = [];
    while ($row = $result->fetch_assoc()) {
        $reminders[] = $row;
    }

    echo json_encode(['success' => true, 'reminders' => $reminders]);
}

function addEvent($conn, $data) {
    $title         = trim($data['title'] ?? '');
    $description   = trim($data['description'] ?? '');
    $event_date    = $data['event_date'] ?? '';
    $event_time    = $data['event_time'] ?? '';
    $reminder_time = intval($data['reminder_time'] ?? 15);
    $location      = trim($data['location'] ?? '');
    $priority      = $data['priority'] ?? 'medium';
    $status        = $data['status'] ?? 'planned';

    if (!$title || !$event_date || !$event_time) {
        echo json_encode(['success' => false, 'message' => 'Заполните обязательные поля']);
        return;
    }

    $stmt = $conn->prepare("INSERT INTO events (title, description, event_date, event_time, reminder_time, location, priority, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param('ssssisss', $title, $description, $event_date, $event_time, $reminder_time, $location, $priority, $status);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Событие добавлено', 'id' => $conn->insert_id]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Ошибка при добавлении']);
    }
}

function editEvent($conn, $data) {
    $id            = intval($data['id'] ?? 0);
    $title         = trim($data['title'] ?? '');
    $description   = trim($data['description'] ?? '');
    $event_date    = $data['event_date'] ?? '';
    $event_time    = $data['event_time'] ?? '';
    $reminder_time = intval($data['reminder_time'] ?? 15);
    $location      = trim($data['location'] ?? '');
    $priority      = $data['priority'] ?? 'medium';
    $status        = $data['status'] ?? 'planned';

    if (!$id || !$title || !$event_date || !$event_time) {
        echo json_encode(['success' => false, 'message' => 'Заполните обязательные поля']);
        return;
    }

    $stmt = $conn->prepare("UPDATE events SET title=?, description=?, event_date=?, event_time=?, reminder_time=?, location=?, priority=?, status=? WHERE id=?");
    $stmt->bind_param('ssssisssi', $title, $description, $event_date, $event_time, $reminder_time, $location, $priority, $status, $id);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Событие обновлено']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Ошибка при обновлении']);
    }
}

function deleteEvent($conn, $id) {
    $id = intval($id);
    $stmt = $conn->prepare("DELETE FROM events WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Событие удалено']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Ошибка при удалении']);
    }
}

function updateStatus($conn, $data) {
    $id     = intval($data['id'] ?? 0);
    $status = $data['status'] ?? 'planned';

    $stmt = $conn->prepare("UPDATE events SET status = ? WHERE id = ?");
    $stmt->bind_param('si', $status, $id);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Статус обновлён']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Ошибка при обновлении статуса']);
    }
}
?>