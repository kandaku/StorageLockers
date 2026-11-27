BEGIN;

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

COMMIT;
