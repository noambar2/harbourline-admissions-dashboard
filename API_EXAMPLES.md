# API examples

For every endpoint: **what the frontend sends** and **the JSON it gets back**. The responses are real, from the example server in `backend/`.
Lists are cut to one item + `"..."` (except short fixed lists, which are shown in full). Every field is explained in [API_CONTRACT.md](API_CONTRACT.md).

## 1. Filter options

Loaded once when the page opens.

**Request**

```http
GET /api/filters/options
```

**Response**

```json
{
  "taskStatus": [
    {"id": "breach", "label": "Overdue tasks"},
    {"id": "nearBreach", "label": "Due soon"},
    {"id": "treatment", "label": "Tasks to action"},
    {"id": "paused", "label": "Tasks on hold"}
  ],
  "indicatorRating": [
    {"id": "high", "label": "High-scoring KPIs"},
    {"id": "medium", "label": "Mid-scoring KPIs"},
    {"id": "low", "label": "Low-scoring KPIs"}
  ],
  "orgUnits": [{"id": "f0", "label": "Faculty of Arts"}, "..."],
  "professionalFields": [
    {"id": "domestic", "label": "Domestic applications"},
    {"id": "international", "label": "International applications"},
    {"id": "pathways", "label": "Pathways and equity"},
    {"id": "scholarships", "label": "Scholarships and deferrals"}
  ],
  "applicationChannels": [
    {"id": "channel-tac", "label": "Via the tertiary admissions centre"},
    {"id": "channel-direct", "label": "Direct to Harbourline"}
  ],
  "indicatorClassifications": [{"id": "processes", "label": "Processes"}, {"id": "routine", "label": "Routine"}]
}
```

---

## 2. KPI cards

The four cards at the top. Every call to `/dashboard/*` sends the same filter parameters.

**Request**

```http
GET /api/dashboard/kpis?scope=all&date=2026-11-21&dateGranularity=day
```

**Response**

```json
{
  "score": {"value": 81, "changePct": 0},
  "taskStatus": {
    "total": 967,
    "changePct": 2,
    "segments": [
      {"key": "breach", "label": "Overdue", "count": 390},
      {"key": "nearBreach", "label": "Due soon", "count": 73},
      {"key": "treatment", "label": "To action", "count": 431},
      {"key": "paused", "label": "On hold", "count": 73}
    ]
  },
  "indicatorRating": {
    "total": 160,
    "segments": [
      {"key": "high", "label": "High", "count": 37},
      {"key": "medium", "label": "Medium", "count": 95},
      {"key": "low", "label": "Low", "count": 28}
    ]
  },
  "taskClassification": {
    "total": 967,
    "segments": [
      {"key": "processes", "label": "Processes", "count": 670},
      {"key": "routine", "label": "Routine", "count": 297}
    ]
  }
}
```

---

## 3. Faculties

The bar chart. No `parentId` = the top level; clicking a bar sends its `parentId`.

**Request**

```http
GET /api/dashboard/frameworks?scope=all&date=2026-11-21&dateGranularity=day&metric=scores
```

**Response**

```json
{
  "path": [{"id": null, "name": "Faculties"}],
  "items": [
    {
      "id": "f0",
      "name": "Faculty of Arts",
      "hasChildren": true,
      "total": 83,
      "breakdown": null,
      "score": 83
    },
    "..."
  ]
}
```

---

## 4. Trend over time

The chart opens on Scores. The frontend works out the Average line itself.

**Request**

```http
GET /api/dashboard/history?scope=all&date=2026-11-21&dateGranularity=day&metric=scores
```

**Response**

```json
{
  "series": [
    {
      "key": "score",
      "label": "Score",
      "points": [{"date": "2026-07-24", "value": 79.1}, "..."]
    },
    {
      "key": "parentScore",
      "label": "Parent score",
      "points": [{"date": "2026-07-24", "value": 79.2}, "..."]
    }
  ]
}
```

---

## 5. Tasks table

A tree of any depth — `children` only on rows that have them.

**Request**

```http
GET /api/dashboard/tasks?scope=all&date=2026-11-21&dateGranularity=day
```

**Response**

```json
{
  "rows": [
    {
      "id": "f0",
      "name": "Faculty of Arts",
      "indicatorId": null,
      "treatment": 61,
      "nearBreach": 9,
      "breach": 40,
      "paused": 9,
      "total": 119,
      "sla": null,
      "weightPct": 0,
      "score": 83,
      "trendPct": null,
      "hasReport": true,
      "children": [
        {
          "id": "f0-l0",
          "name": "Undergrad",
          "indicatorId": null,
          "treatment": 20,
          "nearBreach": 3,
          "breach": 14,
          "paused": 1,
          "total": 38,
          "sla": null,
          "weightPct": 0,
          "score": 90,
          "trendPct": null,
          "hasReport": true,
          "children": [
            {
              "id": "f0-l0-g0",
              "name": "Applications",
              "indicatorId": "ind-f0-l0-g0",
              "treatment": 3,
              "nearBreach": 0,
              "breach": 3,
              "paused": 0,
              "total": 6,
              "sla": 30,
              "weightPct": 3,
              "score": 85,
              "trendPct": null,
              "hasReport": true,
              "children": null
            },
            "..."
          ]
        },
        "..."
      ]
    },
    "..."
  ]
}
```

---

## 6. KPI details (ⓘ)

Loaded the first time the ⓘ is hovered.

**Request**

```http
GET /api/indicators/ind-f0-l0-g0
```

**Response**

```json
{
  "id": "ind-f0-l0-g0",
  "name": "Applications",
  "description": "Tracks open tasks for the \"Applications\" KPI",
  "handling": "Work through tasks in priority order and update their status",
  "classification": "Routine",
  "professionalField": "Domestic applications",
  "penalty": 0,
  "note": "Real-time data is not available from the student records system"
}
```

---

## 7. Data for Excel

Every task of a row. The browser builds the Excel file.

**Request**

```http
GET /api/reports/tasks?scope=all&date=2026-11-21&dateGranularity=day&rowId=f0-l0-g0
```

**Response**

```json
{
  "columns": [{"key": "startDate", "label": "Start date", "type": "date", "width": null}, "..."],
  "rows": [
    {
      "rowId": "f0-l0-g0",
      "tasks": [
        {
          "startDate": "2026-09-29",
          "runDate": "2026-11-21",
          "handlingDays": 53,
          "daysToBreach": -23,
          "pauseEndDate": null,
          "pauseReason": null,
          "studentId": "7685042",
          "track": "Alternative entry",
          "campus": "Northgate",
          "major": "Bachelor of Engineering",
          "intake": "Semester 1, 2027",
          "studyStartDate": "2024-07-24",
          "studyEndDate": "2028-11-30"
        },
        "..."
      ]
    }
  ]
}
```

---

## 8. Report inside the system

One page of the report, filtered and sorted on the server (here: Overdue, sorted by days until overdue).

**Request**

```http
GET /api/reports/tasks/page?scope=all&date=2026-11-21&dateGranularity=day&rowId=f0&page=1&pageSize=50&taskType=breach&sortKey=daysToBreach&sortDir=asc
```

**Response**

```json
{
  "columns": [{"key": "startDate", "label": "Start date", "type": "date", "width": null}, "..."],
  "total": 40,
  "typeCounts": {"breach": 40, "nearBreach": 9, "treatment": 61, "paused": 9},
  "facets": {
    "pauseReason": ["Appeal in progress", "Applicant overseas", "Awaiting documents"],
    "track": ["ATAR entry", "Alternative entry"],
    "campus": ["City campus", "..."],
    "major": ["Bachelor of Commerce", "..."],
    "intake": ["Semester 1, 2027", "..."]
  },
  "tasks": [
    {
      "startDate": "2026-09-03",
      "runDate": "2026-11-21",
      "handlingDays": 79,
      "daysToBreach": -58,
      "pauseEndDate": null,
      "pauseReason": null,
      "studentId": "6389627",
      "track": "Alternative entry",
      "campus": "Northgate",
      "major": "Bachelor of Engineering",
      "intake": "Semester 2, 2027",
      "studyStartDate": "2024-07-24",
      "studyEndDate": "2027-11-30",
      "rowId": "f0-l2-g3"
    },
    "..."
  ]
}
```

---

## 9. Search applicants

While typing in the search box.

**Request**

```http
GET /api/candidates/search?q=Nguyen
```

**Response**

```json
[{"id": "5981375", "fullName": "Amelia Nguyen", "idNumber": "339273375"}, "..."]
```

---

## 10. Current user

Decides whether to show the admin tools.

**Request**

```http
GET /api/me
```

**Response**

```json
{"employeeId": "1111111", "fullName": "System administrator", "isAdmin": true}
```

---

## 11. Announcements

Only announcements that haven't expired yet.

**Request**

```http
GET /api/announcements
```

**Response**

```json
[
  {
    "id": "welcome",
    "title": "System update",
    "message": "The system will be down for maintenance on Thursday between 6:00 pm and 8:00 pm and may be unavailable.",
    "severity": "warning",
    "createdAt": "2026-11-21T11:27:51.092819Z",
    "expiresAt": "2026-11-28T11:27:51.092822Z",
    "createdBy": {"employeeId": "1111111", "fullName": "System administrator"}
  }
]
```

---

## 12. Create an announcement (admin)

Editing is the same: `PUT /api/announcements/{id}` with the same body. Non-admins get 403.

**Request**

```http
POST /api/announcements

{
  "title": "Update",
  "message": "New KPIs have been added for health courses.",
  "severity": "info",
  "expiresAt": "2026-11-28T21:59:59Z"
}
```

**Response**

```json
{
  "id": "7e3f24a18ff94171b24bb00ab0307321",
  "title": "Update",
  "message": "New KPIs have been added for health courses.",
  "severity": "info",
  "createdAt": "2026-11-21T11:27:53.637514Z",
  "expiresAt": "2026-11-28T21:59:59Z",
  "createdBy": {"employeeId": "1111111", "fullName": "System administrator"}
}
```

---

## 13. Delete an announcement (admin)

Deletes an announcement. Non-admins get 403.

**Request**

```http
DELETE /api/announcements/7e3f24a18ff94171b24bb00ab0307321
```

**Response**

*(no response body — status 204)*
