from __future__ import annotations

import csv
import io
import json
import os
import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Literal
from urllib import error as urlerror
from urllib import parse as urlparse
from urllib import request as urlrequest

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field


OpportunityType = Literal["grant", "internship", "hackathon", "competition", "research", "program"]
VerificationStatus = Literal["verified", "community_verified", "ai_extracted"]

APP_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = APP_ROOT / "data"
RUNTIME_DIR = DATA_DIR / "runtime"
EXPORT_DIR = APP_ROOT / "exports"
OPPORTUNITIES_FILE = DATA_DIR / "opportunities.json"
STATE_FILE = RUNTIME_DIR / "state.json"

DEFAULT_PROFILE = {
    "id": "student-demo",
    "full_name": "Aruzhan Sarsen",
    "university": "Satbayev University",
    "region": "Atyrau",
    "skills": ["python", "typescript", "research", "public speaking"],
    "interests": ["ai", "hackathons", "scholarships", "research"],
    "goals": ["global fellowship", "it career", "research lab"],
    "preferred_countries": ["Kazakhstan", "United Kingdom", "United States"],
    "preferred_types": ["hackathon", "research", "grant"],
    "gpa": 3.72,
}

DEFAULT_GROUPS = [
    {
        "id": "community-ai",
        "name": "AI & Research Circle",
        "focus": "LLM projects, papers, labs, and portfolio building",
        "members": 128,
    },
    {
        "id": "community-hackathons",
        "name": "Hackathon Team Finder",
        "focus": "Find teammates for design, code, pitch, and product strategy",
        "members": 204,
    },
    {
        "id": "community-abroad",
        "name": "Study Abroad Hunters",
        "focus": "Scholarships, fellowships, essays, and interviews",
        "members": 87,
    },
]


class StudentProfile(BaseModel):
    id: str = "student-demo"
    full_name: str
    university: str
    region: str
    skills: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    goals: list[str] = Field(default_factory=list)
    preferred_countries: list[str] = Field(default_factory=list)
    preferred_types: list[str] = Field(default_factory=list)
    gpa: float | None = None


class Opportunity(BaseModel):
    id: str
    title: str
    organizer: str
    type: OpportunityType
    deadline: str
    country: str
    region_scope: str
    level: str
    description: str
    requirements: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    verification_status: VerificationStatus = "ai_extracted"
    confidence: float = 0.55
    source_label: str = "AI extracted"
    source_url: str | None = None
    screenshot_name: str | None = None
    created_at: str
    ai_summary: str = ""


class CommunityGroup(BaseModel):
    id: str
    name: str
    focus: str
    members: int


class StudentEvent(BaseModel):
    id: str
    student_id: str
    opportunity_id: str
    status: Literal["saved", "applied", "accepted", "rejected", "verified"]
    created_at: str
    note: str = ""


class OpportunityIngestResult(BaseModel):
    opportunity: Opportunity
    extraction_text: str
    extraction_mode: str


class RecommendationItem(BaseModel):
    opportunity: Opportunity
    score: float
    fit_label: Literal["high", "good", "stretch"]
    explanation_points: list[str]


class BootstrapResponse(BaseModel):
    profile: StudentProfile
    recommendations: list[RecommendationItem]
    groups: list[CommunityGroup]
    timeline: list[StudentEvent]
    stats: dict[str, Any]
    architecture: list[dict[str, str]]
    storage_mode: str
    ai_mode: str


class ExplanationRequest(BaseModel):
    student_id: str
    opportunity_id: str


class ExplanationResponse(BaseModel):
    summary: str
    bullets: list[str]
    engine_notes: list[str]
    score: float
    fit_label: str


class AssistantRequest(BaseModel):
    question: str
    student_id: str


class AssistantResponse(BaseModel):
    answer: str
    suggested_actions: list[str]
    mode: str


class VerificationRequest(BaseModel):
    opportunity_id: str
    verified: bool = True
    note: str = ""


class EventCreateRequest(BaseModel):
    student_id: str
    opportunity_id: str
    status: Literal["saved", "applied", "accepted", "rejected", "verified"]
    note: str = ""


class State(BaseModel):
    profile: StudentProfile
    events: list[StudentEvent] = Field(default_factory=list)
    opportunities: list[Opportunity] = Field(default_factory=list)
    groups: list[CommunityGroup] = Field(default_factory=list)


class LocalStore:
    def __init__(self) -> None:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        RUNTIME_DIR.mkdir(parents=True, exist_ok=True)
        EXPORT_DIR.mkdir(parents=True, exist_ok=True)
        self.state = self._load_state()

    def _load_seed_opportunities(self) -> list[Opportunity]:
        raw = json.loads(OPPORTUNITIES_FILE.read_text(encoding="utf-8"))
        return [Opportunity(**item) for item in raw]

    def _load_state(self) -> State:
        if STATE_FILE.exists():
            raw = json.loads(STATE_FILE.read_text(encoding="utf-8"))
            return State(
                profile=StudentProfile(**raw.get("profile", DEFAULT_PROFILE)),
                events=[StudentEvent(**item) for item in raw.get("events", [])],
                opportunities=[Opportunity(**item) for item in raw.get("opportunities", [])],
                groups=[CommunityGroup(**item) for item in raw.get("groups", DEFAULT_GROUPS)],
            )

        state = State(
            profile=StudentProfile(**DEFAULT_PROFILE),
            events=[],
            opportunities=self._load_seed_opportunities(),
            groups=[CommunityGroup(**item) for item in DEFAULT_GROUPS],
        )
        self._persist(state)
        return state

    def _persist(self, state: State) -> None:
        payload = state.model_dump(mode="json")
        STATE_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    def save_profile(self, profile: StudentProfile) -> StudentProfile:
        self.state.profile = profile
        self._persist(self.state)
        self._sync_supabase("student_profiles", profile.model_dump(mode="json"))
        return profile

    def list_opportunities(self) -> list[Opportunity]:
        return list(self.state.opportunities)

    def get_opportunity(self, opportunity_id: str) -> Opportunity:
        for item in self.state.opportunities:
            if item.id == opportunity_id:
                return item
        raise HTTPException(status_code=404, detail="Opportunity not found")

    def save_opportunity(self, opportunity: Opportunity) -> Opportunity:
        updated = False
        new_list: list[Opportunity] = []
        for current in self.state.opportunities:
            if current.id == opportunity.id:
                new_list.append(opportunity)
                updated = True
            else:
                new_list.append(current)
        if not updated:
            new_list.insert(0, opportunity)
        self.state.opportunities = new_list
        self._persist(self.state)
        self._sync_supabase("opportunities", opportunity.model_dump(mode="json"))
        return opportunity

    def save_event(self, event: StudentEvent) -> StudentEvent:
        self.state.events.insert(0, event)
        self._persist(self.state)
        self._sync_supabase("student_events", event.model_dump(mode="json"))
        return event

    def list_events(self, student_id: str) -> list[StudentEvent]:
        return [event for event in self.state.events if event.student_id == student_id]

    def export_excel_ready_csv(self) -> Path:
        export_path = EXPORT_DIR / "opportunities-export.csv"
        with export_path.open("w", encoding="utf-8-sig", newline="") as handle:
            writer = csv.writer(handle)
            writer.writerow(
                [
                    "title",
                    "organizer",
                    "type",
                    "deadline",
                    "country",
                    "verification_status",
                    "confidence",
                    "source_label",
                    "description",
                ]
            )
            for item in self.state.opportunities:
                writer.writerow(
                    [
                        item.title,
                        item.organizer,
                        item.type,
                        item.deadline,
                        item.country,
                        item.verification_status,
                        item.confidence,
                        item.source_label,
                        item.description,
                    ]
                )
        return export_path

    def _sync_supabase(self, table: str, payload: dict[str, Any]) -> None:
        supabase_url = os.getenv("SUPABASE_URL", "").strip()
        supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        if not supabase_url or not supabase_key:
            return

        url = f"{supabase_url.rstrip('/')}/rest/v1/{table}"
        query = urlparse.urlencode({"on_conflict": "id"})
        data = json.dumps(payload).encode("utf-8")
        request = urlrequest.Request(
            f"{url}?{query}",
            data=data,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Prefer": "resolution=merge-duplicates,return=minimal",
                "apikey": supabase_key,
                "Authorization": f"Bearer {supabase_key}",
            },
        )
        try:
            with urlrequest.urlopen(request, timeout=5):
                return
        except Exception:
            return


class AiEngine:
    type_keywords: dict[str, OpportunityType] = {
        "grant": "grant",
        "scholarship": "grant",
        "internship": "internship",
        "hackathon": "hackathon",
        "competition": "competition",
        "contest": "competition",
        "research": "research",
        "program": "program",
        "programme": "program",
    }

    skill_keywords = [
        "python",
        "typescript",
        "react",
        "research",
        "machine learning",
        "public speaking",
        "leadership",
        "data analysis",
        "design",
        "product",
        "frontend",
        "backend",
        "pitching",
        "english",
        "ielts",
    ]

    def __init__(self) -> None:
        self.ollama_url = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434/api/generate")
        self.ollama_model = os.getenv("OLLAMA_MODEL", "llama3.1:8b")

    async def extract(self, raw_text: str, screenshot_name: str | None, upload: UploadFile | None) -> OpportunityIngestResult:
        combined_text = raw_text.strip()
        ocr_text = ""
        if upload is not None:
            ocr_text = await self._attempt_ocr(upload)
            combined_text = "\n".join(part for part in [combined_text, ocr_text] if part).strip()
            screenshot_name = screenshot_name or upload.filename

        if not combined_text:
            raise HTTPException(status_code=400, detail="Provide raw_text or an OCR-readable image")

        regex_payload = self._extract_by_rules(combined_text, screenshot_name)
        llm_payload = self._extract_by_ollama(combined_text)
        merged = {**regex_payload, **{key: value for key, value in llm_payload.items() if value not in (None, "", [], {})}}
        opportunity = Opportunity(**merged)
        mode = "ollama+rules" if llm_payload else "rules"
        return OpportunityIngestResult(opportunity=opportunity, extraction_text=combined_text, extraction_mode=mode)

    async def _attempt_ocr(self, upload: UploadFile) -> str:
        try:
            from PIL import Image  # type: ignore
            import pytesseract  # type: ignore
        except Exception:
            return ""

        payload = await upload.read()
        await upload.seek(0)
        if not payload:
            return ""
        try:
            image = Image.open(io.BytesIO(payload))
            text = pytesseract.image_to_string(image)
            return text.strip()
        except Exception:
            return ""

    def _extract_by_rules(self, raw_text: str, screenshot_name: str | None) -> dict[str, Any]:
        cleaned = " ".join(raw_text.split())
        lowered = cleaned.lower()
        opportunity_type: OpportunityType = "program"
        for keyword, candidate in self.type_keywords.items():
            if keyword in lowered:
                opportunity_type = candidate
                break

        title = self._find_title(cleaned, screenshot_name)
        organizer = self._find_organizer(cleaned)
        deadline = self._find_deadline(cleaned)
        skills = [skill for skill in self.skill_keywords if skill in lowered]
        tags = self._build_tags(opportunity_type, lowered, skills)
        requirements = self._extract_requirements(raw_text)
        country = self._find_country(cleaned)
        level = self._find_level(lowered)
        confidence = round(min(0.98, 0.56 + 0.06 * len(skills) + (0.12 if deadline else 0) + (0.08 if title else 0)), 2)
        summary = f"{title} parsed by the local extraction pipeline and prepared for ranking."

        return {
            "id": f"opp-{uuid.uuid4().hex[:10]}",
            "title": title,
            "organizer": organizer,
            "type": opportunity_type,
            "deadline": deadline,
            "country": country,
            "region_scope": "International" if country != "Kazakhstan" else "Kazakhstan",
            "level": level,
            "description": cleaned[:280],
            "requirements": requirements,
            "skills": skills or ["communication"],
            "tags": tags,
            "verification_status": "ai_extracted",
            "confidence": confidence,
            "source_label": "AI extracted from screenshot/text",
            "source_url": None,
            "screenshot_name": screenshot_name,
            "created_at": datetime.utcnow().isoformat(timespec="seconds"),
            "ai_summary": summary,
        }

    def _extract_by_ollama(self, raw_text: str) -> dict[str, Any]:
        content = self._generate_text(
            "You convert opportunity announcements into compact JSON. "
            "Return only JSON with fields title, organizer, type, deadline, country, level, description, "
            "requirements, skills, tags, ai_summary. If uncertain, omit the field.\n\n"
            f"TEXT:\n{raw_text}",
            expect_json=True,
        )
        if not content:
            return {}
        try:
            parsed = json.loads(content)
            allowed = {"title", "organizer", "type", "deadline", "country", "level", "description", "requirements", "skills", "tags", "ai_summary"}
            return {key: value for key, value in parsed.items() if key in allowed}
        except (json.JSONDecodeError, ValueError):
            return {}

    def explain(self, profile: StudentProfile, recommendation: RecommendationItem) -> ExplanationResponse:
        bullets = recommendation.explanation_points + [
            f"Verification status is {recommendation.opportunity.verification_status}, which changes trust weighting.",
            f"Deadline awareness is active for {recommendation.opportunity.deadline}.",
        ]
        engine_notes = [
            "Extraction AI converts raw screenshot text into structured JSON fields.",
            "Recommendation AI scores skill overlap, goals, geography, trust, and urgency.",
            "Explanation layer surfaces the reasons instead of hiding model behavior.",
        ]
        summary = (
            f"{recommendation.opportunity.title} is a {recommendation.fit_label} fit because the opportunity's "
            f"skills and focus align with {profile.full_name}'s profile and goals."
        )
        return ExplanationResponse(
            summary=summary,
            bullets=bullets,
            engine_notes=engine_notes,
            score=recommendation.score,
            fit_label=recommendation.fit_label,
        )

    def assistant_reply(self, question: str, profile: StudentProfile, recommendations: list[RecommendationItem]) -> AssistantResponse:
        top = recommendations[:3]
        prompt = (
            "You are Gold Student Club Copilot, an AI career assistant for ambitious students in Kazakhstan. "
            "Reply in concise practical English. Use the student's profile and recommendations, mention verification "
            "status when relevant, and give concrete next steps.\n\n"
            f"Student profile: {profile.model_dump_json()}\n"
            f"Top recommendations: {json.dumps([item.model_dump(mode='json') for item in top], ensure_ascii=False)}\n"
            f"Question: {question}"
        )
        answer = self._generate_text(prompt)
        if answer:
            return AssistantResponse(
                answer=answer,
                suggested_actions=[
                    "Prioritize high-fit verified opportunities first.",
                    "Verify AI-extracted deadlines before submitting documents.",
                    "Log every application outcome to improve the success graph.",
                ],
                mode="ollama",
            )

        top_titles = ", ".join(item.opportunity.title for item in top) or "no ranked opportunities yet"
        fallback = (
            f"Your strongest next move is to start with {top_titles}. "
            f"Because your profile emphasizes {', '.join(profile.skills[:3]) or 'your declared strengths'}, "
            f"you should prioritize verified or community-verified opportunities in research, grants, and hackathons. "
            f"If a card is only AI extracted, confirm the deadline before applying."
        )
        return AssistantResponse(
            answer=fallback,
            suggested_actions=[
                "Apply to one high-fit opportunity this week.",
                "Improve your profile tags to sharpen future ranking.",
                "Use the verification flow before trusting unverified records.",
            ],
            mode="fallback",
        )

    def _generate_text(self, prompt: str, expect_json: bool = False) -> str | None:
        payload: dict[str, Any] = {
            "model": self.ollama_model,
            "prompt": prompt,
            "stream": False,
        }
        if expect_json:
            payload["format"] = "json"
        body = json.dumps(payload).encode("utf-8")
        request = urlrequest.Request(
            self.ollama_url,
            method="POST",
            data=body,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urlrequest.urlopen(request, timeout=8) as response:
                response_payload = json.loads(response.read().decode("utf-8"))
                return response_payload.get("response", "").strip() or None
        except (urlerror.URLError, TimeoutError, json.JSONDecodeError, ValueError):
            return None

    def _find_title(self, cleaned: str, screenshot_name: str | None) -> str:
        headline_match = re.search(r"([A-Z][A-Za-z0-9&'()\\-/ ]{8,80})", cleaned)
        if headline_match:
            return headline_match.group(1).strip(" .:-")
        if screenshot_name:
            return screenshot_name.replace("-", " ").replace("_", " ").rsplit(".", 1)[0].title()
        return "New Opportunity"

    def _find_organizer(self, cleaned: str) -> str:
        for pattern in [r"(?:by|from|organizer)[: ]+([A-Z][A-Za-z0-9&'()\\-/ ]+)", r"([A-Z][A-Za-z0-9&'()\\-/ ]+ University)"]:
            match = re.search(pattern, cleaned)
            if match:
                return match.group(1).strip(" .:-")
        return "Organizer TBD"

    def _find_deadline(self, cleaned: str) -> str:
        iso_match = re.search(r"(20\d{2}-\d{2}-\d{2})", cleaned)
        if iso_match:
            return iso_match.group(1)

        human_match = re.search(
            r"(deadline|apply by|applications close|until)[: ]+(\d{1,2}[ ./-](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[A-Za-z]+)[ ./-]\d{2,4})",
            cleaned,
            re.IGNORECASE,
        )
        if human_match:
            return human_match.group(2)
        return datetime.utcnow().strftime("%Y-%m-%d")

    def _find_country(self, cleaned: str) -> str:
        countries = ["Kazakhstan", "United States", "United Kingdom", "Germany", "Singapore", "Turkey", "South Korea"]
        for country in countries:
            if country.lower() in cleaned.lower():
                return country
        return "Kazakhstan"

    def _find_level(self, lowered: str) -> str:
        if any(word in lowered for word in ["advanced", "senior", "fellows", "research"]):
            return "Advanced"
        if any(word in lowered for word in ["beginner", "freshman", "starter"]):
            return "Beginner"
        return "Intermediate"

    def _extract_requirements(self, raw_text: str) -> list[str]:
        parts = [item.strip("-• \t") for item in raw_text.splitlines()]
        selected = [part for part in parts if len(part) > 10 and any(token in part.lower() for token in ["require", "need", "must", "portfolio", "gpa", "english", "experience"])]
        return selected[:4] or ["Requirements need human verification"]

    def _build_tags(self, opportunity_type: str, lowered: str, skills: list[str]) -> list[str]:
        tags = {opportunity_type, *skills}
        for word in ["ai", "research", "startup", "climate", "leadership", "education", "community", "global"]:
            if word in lowered:
                tags.add(word)
        return sorted(tags)


store = LocalStore()
ai_engine = AiEngine()
app = FastAPI(title=os.getenv("APP_NAME", "Gold Student Club API"), version="1.0.0")

allow_origins = [item.strip() for item in os.getenv("ALLOW_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def compute_recommendations(profile: StudentProfile, opportunities: list[Opportunity]) -> list[RecommendationItem]:
    ranked: list[RecommendationItem] = []
    for opportunity in opportunities:
        skill_overlap = len(set(map(str.lower, profile.skills)) & set(map(str.lower, opportunity.skills)))
        interest_overlap = len(set(map(str.lower, profile.interests)) & set(map(str.lower, opportunity.tags + [opportunity.type])))
        goal_overlap = sum(1 for goal in profile.goals if any(word in opportunity.title.lower() or word in opportunity.description.lower() for word in goal.lower().split()))
        country_bonus = 1 if opportunity.country in profile.preferred_countries else 0
        type_bonus = 1 if opportunity.type in profile.preferred_types else 0
        region_bonus = 1 if profile.region.lower() in opportunity.description.lower() or opportunity.country == "Kazakhstan" else 0
        trust_bonus = {"verified": 1.0, "community_verified": 0.6, "ai_extracted": 0.3}[opportunity.verification_status]
        gpa_bonus = 0.2 if profile.gpa and profile.gpa >= 3.5 else 0.0
        raw_score = (
            0.26 * min(skill_overlap, 4)
            + 0.2 * min(interest_overlap, 4)
            + 0.14 * goal_overlap
            + 0.12 * country_bonus
            + 0.1 * type_bonus
            + 0.08 * region_bonus
            + 0.08 * trust_bonus
            + gpa_bonus
            + 0.12 * opportunity.confidence
        )
        score = round(min(0.99, raw_score / 1.8), 2)
        if score >= 0.74:
            fit_label = "high"
        elif score >= 0.52:
            fit_label = "good"
        else:
            fit_label = "stretch"
        explanation_points = [
            f"Skill overlap: {skill_overlap} matching signals with your profile.",
            f"Interest overlap: {interest_overlap} based on tags and opportunity type.",
            f"Trust score benefits from {opportunity.verification_status} status.",
        ]
        if country_bonus:
            explanation_points.append(f"Country match: {opportunity.country} is in your preferred list.")
        if type_bonus:
            explanation_points.append(f"Type match: {opportunity.type} is one of your preferred tracks.")
        ranked.append(
            RecommendationItem(
                opportunity=opportunity,
                score=score,
                fit_label=fit_label,
                explanation_points=explanation_points,
            )
        )
    ranked.sort(key=lambda item: item.score, reverse=True)
    return ranked


def storage_mode() -> str:
    return "supabase-sync + local-cache" if os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_SERVICE_ROLE_KEY") else "local-json + excel-export"


def ai_mode() -> str:
    return f"ollama-ready:{ai_engine.ollama_model} + fallback" if ai_engine.ollama_url else "rule-based fallback"


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "gold-student-club-api"}


@app.get("/api/bootstrap", response_model=BootstrapResponse)
def bootstrap() -> BootstrapResponse:
    profile = store.state.profile
    recommendations = compute_recommendations(profile, store.list_opportunities())
    stats = {
        "opportunities": len(store.state.opportunities),
        "verified": len([item for item in store.state.opportunities if item.verification_status == "verified"]),
        "community": len(store.state.groups),
        "applications": len(store.list_events(profile.id)),
    }
    architecture = [
        {"layer": "Frontend", "description": "Next.js dashboard with personalized feed and AI assistant."},
        {"layer": "API", "description": "FastAPI handles profile, ingestion, ranking, and explanation endpoints."},
        {"layer": "Extraction AI", "description": "OCR + Ollama-ready parser converts screenshot text into JSON."},
        {"layer": "Trust Layer", "description": "Verification state distinguishes verified, community, and AI-only records."},
        {"layer": "Recommendation Engine", "description": "Ranks opportunities by fit, urgency, geography, and confidence."},
    ]
    return BootstrapResponse(
        profile=profile,
        recommendations=recommendations,
        groups=store.state.groups,
        timeline=store.list_events(profile.id),
        stats=stats,
        architecture=architecture,
        storage_mode=storage_mode(),
        ai_mode=ai_mode(),
    )


@app.post("/api/profile", response_model=StudentProfile)
def save_profile(profile: StudentProfile) -> StudentProfile:
    return store.save_profile(profile)


@app.post("/api/ingest", response_model=OpportunityIngestResult)
async def ingest_opportunity(
    raw_text: str = Form(default=""),
    screenshot_name: str = Form(default=""),
    uploaded_file: UploadFile | None = File(default=None),
) -> OpportunityIngestResult:
    result = await ai_engine.extract(raw_text=raw_text, screenshot_name=screenshot_name or None, upload=uploaded_file)
    store.save_opportunity(result.opportunity)
    return result


@app.post("/api/verify", response_model=Opportunity)
def verify_opportunity(payload: VerificationRequest) -> Opportunity:
    opportunity = store.get_opportunity(payload.opportunity_id)
    updated = opportunity.model_copy(
        update={
            "verification_status": "community_verified" if payload.verified else "ai_extracted",
            "confidence": min(0.99, opportunity.confidence + (0.09 if payload.verified else -0.05)),
            "source_label": "Community verified" if payload.verified else opportunity.source_label,
        }
    )
    store.save_opportunity(updated)
    event = StudentEvent(
        id=f"event-{uuid.uuid4().hex[:10]}",
        student_id=store.state.profile.id,
        opportunity_id=updated.id,
        status="verified",
        note=payload.note or "Community verification update",
        created_at=datetime.utcnow().isoformat(timespec="seconds"),
    )
    store.save_event(event)
    return updated


@app.post("/api/explain", response_model=ExplanationResponse)
def explain_recommendation(payload: ExplanationRequest) -> ExplanationResponse:
    profile = store.state.profile
    recommendations = compute_recommendations(profile, store.list_opportunities())
    recommendation = next((item for item in recommendations if item.opportunity.id == payload.opportunity_id), None)
    if recommendation is None:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    return ai_engine.explain(profile, recommendation)


@app.post("/api/assistant", response_model=AssistantResponse)
def assistant(payload: AssistantRequest) -> AssistantResponse:
    profile = store.state.profile
    recommendations = compute_recommendations(profile, store.list_opportunities())
    return ai_engine.assistant_reply(payload.question, profile, recommendations)


@app.post("/api/events", response_model=StudentEvent)
def create_event(payload: EventCreateRequest) -> StudentEvent:
    event = StudentEvent(
        id=f"event-{uuid.uuid4().hex[:10]}",
        student_id=payload.student_id,
        opportunity_id=payload.opportunity_id,
        status=payload.status,
        note=payload.note,
        created_at=datetime.utcnow().isoformat(timespec="seconds"),
    )
    return store.save_event(event)


@app.get("/api/export/excel")
def export_excel() -> FileResponse:
    export_path = store.export_excel_ready_csv()
    return FileResponse(export_path, filename=export_path.name, media_type="text/csv")
