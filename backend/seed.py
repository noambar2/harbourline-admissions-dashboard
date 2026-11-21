"""
Creates the tables and fills them with realistic example data, so the API (and the
dashboard on top of it) can be tried without a real database.

    python seed.py            # (re)creates harbourline.db

Safe to re-run: it drops and recreates every table.
"""
import random
from datetime import date, datetime, timedelta

from app.db import Base, SessionLocal, engine
from app.models import (
    Announcement, Candidate, Framework, FrameworkScore, Indicator, ProfessionalField,
    ApplicationChannel, Task, User,
)

random.seed(42)
TODAY = date.today()

PROFESSIONAL_FIELDS = [("domestic", "Domestic applications"), ("international", "International applications"),
                       ("pathways", "Pathways and equity"), ("scholarships", "Scholarships and deferrals")]
CHANNELS = [("channel-tac", "Via the tertiary admissions centre"), ("channel-direct", "Direct to Harbourline")]
FACULTIES = ["Arts", "Business", "Engineering", "Health", "Law", "Medicine", "Science", "Education"]
LEVELS = ["Undergrad", "Postgrad", "Research"]
GROUPS = ["Applications", "Document checks", "Assessments", "Interviews", "Offers", "Enrolments"]

FIRST = ["Olivia", "Liam", "Charlotte", "Noah", "Amelia", "Jack", "Isla", "Oliver", "Mia", "Leo", "Ava", "Harrison", "Grace", "Lucas", "Zara"]
LAST = ["Nguyen", "Smith", "Patel", "Wilson", "Chen", "Brown", "Kelly", "Taylor", "Murphy", "Singh", "Walker", "Martin"]
TRACKS = ["ATAR entry", "Alternative entry"]
CAMPUSES = ["City campus", "Riverside", "Northgate", "Harbourside", "Online", "Hillcrest"]
MAJORS = ["Bachelor of Engineering", "Bachelor of Science", "Bachelor of Computer Science", "Bachelor of Commerce", "Bachelor of Nursing"]
INTAKES = ["Semester 1, 2027", "Semester 2, 2027", "Trimester 1, 2027", "Summer term, 2027", "Semester 1, 2028"]
PAUSE_REASONS = ["Awaiting documents", "Health clearance", "Applicant overseas", "Appeal in progress"]


def build_frameworks(db):
    """A tree of any depth. Leaves get an indicator, an SLA and tasks."""
    order = iter(range(10_000))
    leaves = []

    def add(fid, name, parent=None, scope="faculties", leaf=False):
        fw = Framework(id=fid, name=name, parent_id=parent, scope=scope, sort_order=next(order))
        if leaf:
            ind = Indicator(
                id=f"ind-{fid}",
                name=name,
                description=f'Tracks open tasks for the "{name}" KPI',
                handling="Work through tasks in priority order and update their status",
                classification=random.choice(["processes", "processes", "routine"]),
                professional_field_id=random.choice(PROFESSIONAL_FIELDS)[0],
                channel_id=CHANNELS[0][0] if scope == "faculties" else CHANNELS[1][0],
                penalty=random.choice([0, 0, 5, 10]),
                note=random.choice([None, None, "Real-time data is not available from the student records system"]),
            )
            db.add(ind)
            fw.indicator_id = ind.id
            fw.sla_days = random.choice([14, 21, 30, 45])
            fw.weight_pct = random.choice([2, 3, 5, 8])
            leaves.append(fw)
        db.add(fw)
        return fid

    # Faculties → study levels → task groups
    for f, faculty in enumerate(FACULTIES):
        fid = add(f"f{f}", f"Faculty of {faculty}")
        for lv, level in enumerate(LEVELS):
            lid = add(f"f{f}-l{lv}", level, fid)
            for g, group in enumerate(GROUPS):
                add(f"f{f}-l{lv}-g{g}", group, lid, leaf=True)

    # Central office: a five-level branch — branch → section → office → team → KPI
    recruit = add("recruit", "Student Recruitment", scope="central")
    for s, section in enumerate(["Domestic Admissions", "Onboarding"]):
        sid = add(f"recruit-s{s}", section, recruit, "central")
        for o, office in enumerate(["Melbourne office", "Brisbane office"]):
            oid = add(f"recruit-s{s}-o{o}", office, sid, "central")
            for t, team in enumerate(["Assessment team", "Compliance team"]):
                tid = add(f"recruit-s{s}-o{o}-t{t}", team, oid, "central")
                for i, ind in enumerate(["Applicant interviews", "Identity checks"]):
                    add(f"recruit-s{s}-o{o}-t{t}-i{i}", ind, tid, "central", leaf=True)
    return leaves


def build_scores(db, leaves):
    """Monthly scores for the last 13 months. Parents get their children's average; Parent score = parent's score."""
    months = [TODAY.replace(day=1) - timedelta(days=30 * i) for i in reversed(range(13))]
    frameworks = {f.id: f for f in db.query(Framework).all()}
    children = {}
    for f in frameworks.values():
        children.setdefault(f.parent_id, []).append(f)

    for m in months:
        scores = {}
        for leaf in leaves:
            scores[leaf.id] = max(35, min(100, random.gauss(80, 12)))

        def score(fid):
            if fid not in scores:
                kids = [score(k.id) for k in children.get(fid, [])]
                scores[fid] = sum(kids) / len(kids)
            return scores[fid]

        for fid in frameworks:
            score(fid)
        for fid, f in frameworks.items():
            parent = scores.get(f.parent_id) if f.parent_id else sum(scores[r.id] for r in children[None]) / len(children[None])
            db.add(FrameworkScore(framework_id=fid, day=m, score=round(scores[fid], 1), parent_score=round(parent, 1)))


def build_people_and_tasks(db, leaves):
    candidates = []
    for i in range(1500):
        start = date(TODAY.year - random.randint(0, 2), random.choice([2, 7]), 24)
        c = Candidate(
            student_id=str(5_000_000 + i * 2617),
            id_number=str(300_000_000 + i * 104_729)[:9],
            full_name=f"{random.choice(FIRST)} {random.choice(LAST)}",
            track=random.choice(TRACKS),
            campus=random.choice(CAMPUSES),
            major=random.choice(MAJORS),
            intake=random.choice(INTAKES),
            study_start=start,
            study_end=date(start.year + random.choice([3, 4]), 11, 30),
        )
        candidates.append(c)
        db.add(c)
    db.flush()

    for n in range(9000):
        leaf = random.choice(leaves)
        start = TODAY - timedelta(days=random.randint(0, 400))
        handled = random.randint(1, 80)
        end = start + timedelta(days=handled)
        paused = random.random() < 0.06
        db.add(Task(
            framework_id=leaf.id,
            student_id=random.choice(candidates).student_id,
            start_date=start,
            end_date=end if end < TODAY or random.random() < 0.3 else None,
            sla_days=leaf.sla_days,
            pause_end_date=TODAY + timedelta(days=random.randint(2, 30)) if paused else None,
            pause_reason=random.choice(PAUSE_REASONS) if paused else None,
            is_parent=random.random() < 0.15,
        ))


def main():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        db.add_all([ProfessionalField(id=i, name=n) for i, n in PROFESSIONAL_FIELDS])
        db.add_all([ApplicationChannel(id=i, name=n) for i, n in CHANNELS])
        db.add_all([
            User(employee_id="1111111", full_name="System administrator", is_admin=True),
            User(employee_id="7654321", full_name="Alex Morgan", is_admin=False),
        ])
        leaves = build_frameworks(db)
        db.flush()
        build_scores(db, leaves)
        build_people_and_tasks(db, leaves)
        db.add(Announcement(
            id="welcome",
            title="System update",
            message="The system will be down for maintenance on Thursday between 6:00 pm and 8:00 pm and may be unavailable.",
            severity="warning",
            created_at=datetime.utcnow(),
            expires_at=datetime.utcnow() + timedelta(days=7),
            created_by_id="1111111",
        ))
        db.commit()
        print(f"Seeded: {db.query(Framework).count()} frameworks, {db.query(Task).count()} tasks, "
              f"{db.query(Candidate).count()} candidates.")


if __name__ == "__main__":
    main()
