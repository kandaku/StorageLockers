-- Выполнять в уже созданной базе storage_lockers.
-- Файл создаёт схему и добавляет демонстрационные записи одной транзакцией.
BEGIN;

SELECT pg_advisory_xact_lock(821724, 1);

CREATE TABLE IF NOT EXISTS locker_types (
    type_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name varchar(100) NOT NULL UNIQUE,
    size integer NOT NULL CHECK (size > 0),
    price numeric(10, 2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS lockers (
    locker_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    number varchar(30) NOT NULL,
    floor integer NOT NULL,
    status varchar(15) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'occupied')),
    type_id integer NOT NULL REFERENCES locker_types(type_id),
    UNIQUE (floor, number)
);

CREATE TABLE IF NOT EXISTS customers (
    customer_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name varchar(200) NOT NULL,
    phone varchar(30) NOT NULL,
    email varchar(254) NOT NULL
);

CREATE TABLE IF NOT EXISTS rentals (
    rental_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
    total_cost numeric(18, 2) NOT NULL CHECK (total_cost >= 0),
    status varchar(15) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'completed', 'cancelled')),
    access_code varchar(6) NOT NULL CHECK (access_code ~ '^[0-9]{6}$'),
    customer_id integer NOT NULL REFERENCES customers(customer_id),
    locker_id integer NOT NULL REFERENCES lockers(locker_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS rentals_one_active_per_locker
    ON rentals (locker_id) WHERE status = 'active';

INSERT INTO locker_types (name, size, price)
VALUES ('Малый бокс', 30, 150.00),
       ('Средний бокс', 50, 250.00),
       ('Большой бокс', 80, 400.00)
ON CONFLICT (name) DO NOTHING;

INSERT INTO customers (full_name, phone, email)
SELECT demo.full_name, demo.phone, demo.email
FROM (VALUES
    ('Иванов Иван Иванович', '+70000000001', 'demo-lockers-1@example.com'),
    ('Смирнова Анна Олеговна', '+70000000002', 'demo-lockers-2@example.com'),
    ('Ким Алексей Сергеевич', '+70000000003', 'demo-lockers-3@example.com')
) AS demo(full_name, phone, email)
WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.email = demo.email);

WITH demo_lockers (number, floor, type_name) AS (
    VALUES ('DEMO-01', 1, 'Малый бокс'),
           ('DEMO-02', 1, 'Малый бокс'),
           ('DEMO-03', 1, 'Средний бокс'),
           ('DEMO-04', 2, 'Средний бокс'),
           ('DEMO-05', 2, 'Большой бокс'),
           ('DEMO-06', 2, 'Большой бокс')
), demo_rentals (number, email, status, started_ago, hours, access_code) AS (
    VALUES ('DEMO-02', 'demo-lockers-1@example.com', 'active',    INTERVAL '30 minutes', 2, '012345'),
           ('DEMO-03', 'demo-lockers-2@example.com', 'completed', INTERVAL '2 days',     3, '234567'),
           ('DEMO-05', 'demo-lockers-3@example.com', 'cancelled', INTERVAL '1 day',      1, '345678')
), added_lockers AS (
    INSERT INTO lockers (number, floor, status, type_id)
    SELECT l.number, l.floor,
           CASE WHEN r.status = 'active' THEN 'occupied' ELSE 'available' END,
           t.type_id
    FROM demo_lockers l
    JOIN locker_types t ON t.name = l.type_name
    LEFT JOIN demo_rentals r ON r.number = l.number
    ON CONFLICT (floor, number) DO NOTHING
    RETURNING locker_id, number, type_id
)
-- Аренды создаются только для ячеек, добавленных при этом запуске.
INSERT INTO rentals (starts_at, ends_at, total_cost, status, access_code, customer_id, locker_id)
SELECT CURRENT_TIMESTAMP - r.started_ago,
       CURRENT_TIMESTAMP - r.started_ago + make_interval(hours => r.hours),
       t.price * r.hours, r.status, r.access_code, c.customer_id, l.locker_id
FROM added_lockers l
JOIN demo_rentals r ON r.number = l.number
JOIN locker_types t USING (type_id)
JOIN LATERAL (
    SELECT customer_id FROM customers WHERE email = r.email ORDER BY customer_id LIMIT 1
) c ON true;

COMMIT;
