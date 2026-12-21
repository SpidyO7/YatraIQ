-- Smart Travel Intelligence Platform (YatraIQ)
-- PostgreSQL + PostGIS Relational Schema
-- Designed for multi-modal Indian travel intelligence, 7-day historical analytics,
-- disruption monitoring, and emergency interchange routing.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    full_name       TEXT NOT NULL,
    preferred_mode  TEXT NOT NULL DEFAULT 'road' CHECK (preferred_mode IN ('road', 'train', 'both')),
    theme           TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
    alerts_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Road Routes
CREATE TABLE road_routes (
    id                  TEXT PRIMARY KEY,
    name                TEXT NOT NULL,
    origin_name         TEXT NOT NULL,
    destination_name    TEXT NOT NULL,
    origin_point        GEOGRAPHY(POINT, 4326) NOT NULL,
    destination_point   GEOGRAPHY(POINT, 4326) NOT NULL,
    geometry            GEOGRAPHY(LINESTRING, 4326),
    distance_km         NUMERIC(7, 2) NOT NULL,
    base_duration_min   INTEGER NOT NULL,
    highway_code        TEXT,
    region              TEXT,
    route_variant       TEXT NOT NULL DEFAULT 'primary' CHECK (route_variant IN ('primary', 'least_congested', 'alternative')),
    parent_route_id     TEXT REFERENCES road_routes(id) ON DELETE SET NULL,
    data_source         TEXT NOT NULL DEFAULT 'demo_dataset',
    is_demo             BOOLEAN NOT NULL DEFAULT TRUE,
    last_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_road_routes_origin_dest ON road_routes (origin_name, destination_name);
CREATE INDEX idx_road_routes_geom ON road_routes USING GIST (geometry);

-- 3. Road Traffic History (7-day+ rolling observations)
CREATE TABLE road_traffic_history (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id            TEXT NOT NULL REFERENCES road_routes(id) ON DELETE CASCADE,
    observed_date       DATE NOT NULL,
    day_of_week         SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sun, 6=Sat
    is_weekend          BOOLEAN NOT NULL,
    time_slot           TIME NOT NULL, -- e.g. 18:30:00
    avg_speed_kmh       NUMERIC(5, 2) NOT NULL,
    duration_min        INTEGER NOT NULL,
    congestion_level    TEXT NOT NULL CHECK (congestion_level IN ('low', 'moderate', 'high', 'severe')),
    delay_min           INTEGER NOT NULL DEFAULT 0,
    weather_condition   TEXT,
    data_source         TEXT NOT NULL DEFAULT 'demo_dataset',
    is_demo             BOOLEAN NOT NULL DEFAULT TRUE,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (route_id, observed_date, time_slot)
);
CREATE INDEX idx_traffic_hist_lookup ON road_traffic_history (route_id, day_of_week, time_slot, observed_date DESC);

-- 4. Traffic Predictions (departure-time forecasts)
CREATE TABLE traffic_predictions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id                TEXT NOT NULL REFERENCES road_routes(id) ON DELETE CASCADE,
    target_departure_at     TIMESTAMPTZ NOT NULL,
    predicted_duration_min  INTEGER NOT NULL,
    predicted_delay_min     INTEGER NOT NULL,
    congestion_level        TEXT NOT NULL CHECK (congestion_level IN ('low', 'moderate', 'high', 'severe')),
    confidence_pct          SMALLINT NOT NULL CHECK (confidence_pct BETWEEN 0 AND 100),
    model_version           TEXT NOT NULL,
    sample_count            INTEGER NOT NULL DEFAULT 0,
    data_source             TEXT NOT NULL DEFAULT 'statistical_weekday_baseline',
    generated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_traffic_pred_route_time ON traffic_predictions (route_id, target_departure_at DESC);

-- 5. Stations
CREATE TABLE stations (
    code            TEXT PRIMARY KEY, -- Indian Railways station code (e.g., GHY, NJP, HWH, NDLS)
    name            TEXT NOT NULL,
    city            TEXT NOT NULL,
    state           TEXT NOT NULL,
    zone            TEXT,
    location        GEOGRAPHY(POINT, 4326) NOT NULL,
    is_junction     BOOLEAN NOT NULL DEFAULT FALSE,
    platforms       SMALLINT,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_stations_name ON stations (LOWER(name));
CREATE INDEX idx_stations_location ON stations USING GIST (location);

-- 6. Trains
CREATE TABLE trains (
    train_number        TEXT PRIMARY KEY,
    train_name          TEXT NOT NULL,
    train_type          TEXT NOT NULL, -- Rajdhani, Shatabdi, Vande Bharat, Superfast, Mail/Express
    origin_code         TEXT NOT NULL REFERENCES stations(code),
    destination_code    TEXT NOT NULL REFERENCES stations(code),
    running_days        SMALLINT[] NOT NULL, -- 0=Sun..6=Sat
    classes_available   TEXT[] NOT NULL DEFAULT ARRAY['SL','3A','2A','1A'],
    total_distance_km   INTEGER,
    avg_speed_kmh       NUMERIC(5, 1),
    data_source         TEXT NOT NULL DEFAULT 'demo_dataset',
    is_demo             BOOLEAN NOT NULL DEFAULT TRUE,
    last_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Train Schedules (ordered stops)
CREATE TABLE train_schedules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    train_number    TEXT NOT NULL REFERENCES trains(train_number) ON DELETE CASCADE,
    stop_sequence   SMALLINT NOT NULL,
    station_code    TEXT NOT NULL REFERENCES stations(code),
    arrival_time    TEXT, -- HH:MM (+day offset via day_number)
    departure_time  TEXT,
    halt_min        SMALLINT DEFAULT 0,
    day_number      SMALLINT NOT NULL DEFAULT 1,
    distance_km     INTEGER NOT NULL DEFAULT 0,
    UNIQUE (train_number, stop_sequence),
    UNIQUE (train_number, station_code)
);
CREATE INDEX idx_schedules_station ON train_schedules (station_code, train_number);

-- 8. Train Running History (7-day+ observations)
CREATE TABLE train_running_history (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    train_number        TEXT NOT NULL REFERENCES trains(train_number) ON DELETE CASCADE,
    journey_date        DATE NOT NULL,
    scheduled_departure TEXT,
    actual_departure    TEXT,
    scheduled_arrival   TEXT,
    actual_arrival      TEXT,
    delay_min           INTEGER NOT NULL DEFAULT 0,
    cancellation_status BOOLEAN NOT NULL DEFAULT FALSE,
    diversion_status    BOOLEAN NOT NULL DEFAULT FALSE,
    notes               TEXT,
    data_source         TEXT NOT NULL DEFAULT 'demo_dataset',
    is_demo             BOOLEAN NOT NULL DEFAULT TRUE,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (train_number, journey_date)
);
CREATE INDEX idx_train_hist_lookup ON train_running_history (train_number, journey_date DESC);

-- 9. Railway Disruptions
CREATE TABLE railway_disruptions (
    id                  TEXT PRIMARY KEY,
    category            TEXT NOT NULL CHECK (category IN (
        'track_maintenance', 'engineering_block', 'single_line_working',
        'route_diversion', 'cancelled_train', 'short_terminated',
        'short_originating', 'station_operational'
    )),
    severity            TEXT NOT NULL CHECK (severity IN ('low', 'moderate', 'high', 'critical')),
    title               TEXT NOT NULL,
    affected_section    TEXT NOT NULL,
    affected_stations   TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    affected_trains     TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    valid_from          TIMESTAMPTZ NOT NULL,
    valid_until         TIMESTAMPTZ NOT NULL,
    passenger_impact    TEXT NOT NULL,
    source_name         TEXT NOT NULL,
    source_url          TEXT,
    is_demo             BOOLEAN NOT NULL DEFAULT TRUE,
    last_updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_disruptions_active ON railway_disruptions (valid_from, valid_until);
CREATE INDEX idx_disruptions_trains ON railway_disruptions USING GIN (affected_trains);

-- 10. Journeys (planned queries)
CREATE TABLE journeys (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
    mode                TEXT NOT NULL CHECK (mode IN ('road', 'train')),
    origin_label        TEXT NOT NULL,
    destination_label   TEXT NOT NULL,
    planned_departure   TIMESTAMPTZ NOT NULL,
    estimated_duration  INTEGER NOT NULL,
    reliability_score   SMALLINT,
    preferences_json    JSONB DEFAULT '{}'::JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Journey Stops
CREATE TABLE journey_stops (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journey_id      UUID NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
    sequence_no     SMALLINT NOT NULL,
    label           TEXT NOT NULL,
    station_code    TEXT REFERENCES stations(code),
    eta_at          TIMESTAMPTZ,
    is_interchange  BOOLEAN NOT NULL DEFAULT FALSE
);

-- 12. Alternative Routes (cached emergency recommendations)
CREATE TABLE alternative_routes (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_train_number   TEXT REFERENCES trains(train_number),
    origin_code             TEXT NOT NULL REFERENCES stations(code),
    destination_code        TEXT NOT NULL REFERENCES stations(code),
    interchange_code        TEXT REFERENCES stations(code),
    first_leg_train         TEXT NOT NULL REFERENCES trains(train_number),
    second_leg_train        TEXT REFERENCES trains(train_number),
    transfer_wait_min       INTEGER NOT NULL,
    total_duration_min      INTEGER NOT NULL,
    extra_time_min          INTEGER NOT NULL,
    feasibility_score       SMALLINT NOT NULL CHECK (feasibility_score BETWEEN 0 AND 100),
    eligibility_note        TEXT NOT NULL,
    disruption_id           TEXT REFERENCES railway_disruptions(id) ON DELETE SET NULL,
    generated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Saved Trips (My Trips)
CREATE TABLE saved_trips (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES users(id) ON DELETE CASCADE,
    trip_type           TEXT NOT NULL CHECK (trip_type IN ('road', 'train', 'saved_train')),
    title               TEXT NOT NULL,
    origin_label        TEXT NOT NULL,
    destination_label   TEXT NOT NULL,
    reference_id        TEXT NOT NULL, -- route_id or train_number
    departure_at        TIMESTAMPTZ,
    status              TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'monitoring', 'completed', 'disrupted')),
    monitoring_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    metadata_json       JSONB DEFAULT '{}'::JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_saved_trips_user ON saved_trips (user_id, created_at DESC);

-- 14. Notifications / Travel Alerts
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    saved_trip_id   UUID REFERENCES saved_trips(id) ON DELETE SET NULL,
    severity        TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
    title           TEXT NOT NULL,
    message         TEXT NOT NULL,
    source_label    TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    action_route    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notifications_user_unread ON notifications (user_id, is_read, created_at DESC);
