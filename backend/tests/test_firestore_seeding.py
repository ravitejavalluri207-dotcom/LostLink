"""Tests for FirestoreStore automatic default seeding and user report persistence."""

from __future__ import annotations

from datetime import datetime, timezone

from app.services.firestore_store import FirestoreStore


class _FakeSnapshot:
    def __init__(self, data):
        self._data = data
        self.exists = data is not None

    def to_dict(self):
        return dict(self._data) if self._data is not None else None


class _FakeDocRef:
    def __init__(self, store_dict, doc_id):
        self._store = store_dict
        self._id = doc_id

    def get(self):
        return _FakeSnapshot(self._store.get(self._id))

    def set(self, data, merge=False):
        if merge and self._id in self._store:
            self._store[self._id] = {**self._store[self._id], **data}
        else:
            self._store[self._id] = dict(data)

    def update(self, fields):
        self._store[self._id].update(fields)


class _FakeQuery:
    def __init__(self, docs):
        self._docs = docs

    def limit(self, n):
        return _FakeQuery(self._docs[:n])

    def stream(self):
        return [_FakeSnapshot(d) for d in self._docs]


class _FakeCollection:
    def __init__(self, store_dict):
        self._store = store_dict

    def document(self, doc_id):
        return _FakeDocRef(self._store, doc_id)

    def limit(self, n):
        return _FakeQuery(list(self._store.values())[:n])

    def where(self, field, op, value):
        assert op == "=="
        matched = [d for d in self._store.values() if d.get(field) == value]
        return _FakeQuery(matched)

    def stream(self):
        return [_FakeSnapshot(d) for d in self._store.values()]


class _FakeBatch:
    def __init__(self):
        self._ops = []

    def set(self, ref, data):
        self._ops.append((ref, data))

    def commit(self):
        for ref, data in self._ops:
            ref.set(data)


class _FakeFirestoreDB:
    def __init__(self):
        self.collections: dict[str, dict] = {}

    def collection(self, name):
        return _FakeCollection(self.collections.setdefault(name, {}))

    def batch(self):
        return _FakeBatch()


def test_firestore_seeds_defaults_once_and_preserves_new_user_reports():
    fake_db = _FakeFirestoreDB()
    store = FirestoreStore()
    store._db = fake_db

    # First read automatically seeds the 5 default example reports
    initial_reports = store.list_reports()
    assert len(initial_reports) == 5
    assert "seed_v1" in fake_db.collections["metadata"]
    assert len(fake_db.collections["organisations"]) == 2

    # User submits a new report — stored alongside the seeded defaults
    new_report = {
        "reportId": "rep-lost-custom-1",
        "reporterUid": "public-guest",
        "type": "lost",
        "category": "Keys / Access Card",
        "title": "Dorm Room Keychain",
        "publicDescription": "Lost brass dorm key on blue lanyard.",
        "privateDetails": "Room 304 tag attached.",
        "imageUrls": [],
        "imageAttributes": {},
        "locationType": "campus",
        "organisationId": "campus-main",
        "venueName": "North Hall",
        "coordinates": None,
        "occurredAt": datetime.now(timezone.utc).isoformat(),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "status": "active",
    }
    store.create_report(new_report)

    all_reports = store.list_reports()
    assert len(all_reports) == 6
    assert any(r["reportId"] == "rep-lost-custom-1" for r in all_reports)

    # Simulated cold start on a fresh FirestoreStore instance does not overwrite or duplicate
    cold_store = FirestoreStore()
    cold_store._db = fake_db
    reloaded = cold_store.list_reports()
    assert len(reloaded) == 6
