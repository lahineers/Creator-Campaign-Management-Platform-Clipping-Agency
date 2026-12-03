from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from .database import Base, engine, get_db
from . import models, schemas

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Podcast Campaign Platform API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.get("/api/campaigns", response_model=list[schemas.CampaignOut])
def list_campaigns(db: Session = Depends(get_db)):
    return db.query(models.Campaign).order_by(models.Campaign.created_at.desc()).all()

@app.post("/api/campaigns", response_model=schemas.CampaignOut, status_code=201)
def create_campaign(payload: schemas.CampaignCreate, db: Session = Depends(get_db)):
    campaign = models.Campaign(**payload.model_dump())
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return campaign

@app.get("/api/submissions", response_model=list[schemas.SubmissionOut])
def list_submissions(clipper_name: str | None = None, db: Session = Depends(get_db)):
    query = db.query(models.Submission)
    if clipper_name:
        query = query.filter(func.lower(models.Submission.clipper_name) == clipper_name.lower())
    return query.order_by(models.Submission.submitted_at.desc()).all()

@app.post("/api/submissions", response_model=schemas.SubmissionOut, status_code=201)
def create_submission(payload: schemas.SubmissionCreate, db: Session = Depends(get_db)):
    campaign = db.get(models.Campaign, payload.campaign_id)
    if not campaign or campaign.status != "active":
        raise HTTPException(status_code=404, detail="Active campaign not found")
    item = models.Submission(
        campaign_id=payload.campaign_id,
        clipper_name=payload.clipper_name,
        platform=payload.platform,
        post_url=str(payload.post_url),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@app.patch("/api/submissions/{submission_id}/review", response_model=schemas.SubmissionOut)
def review_submission(submission_id: int, payload: schemas.SubmissionReview, db: Session = Depends(get_db)):
    if payload.status not in {"approved", "rejected", "pending"}:
        raise HTTPException(status_code=400, detail="Status must be approved, rejected, or pending")
    item = db.get(models.Submission, submission_id)
    if not item:
        raise HTTPException(status_code=404, detail="Submission not found")
    item.status = payload.status
    item.views = payload.views if payload.status == "approved" else 0
    item.admin_note = payload.admin_note
    item.reviewed_at = datetime.utcnow()
    db.commit()
    db.refresh(item)
    return item

@app.get("/api/dashboard", response_model=schemas.DashboardOut)
def dashboard(db: Session = Depends(get_db)):
    return schemas.DashboardOut(
        campaigns=db.query(models.Campaign).count(),
        submissions=db.query(models.Submission).count(),
        approved=db.query(models.Submission).filter_by(status="approved").count(),
        pending=db.query(models.Submission).filter_by(status="pending").count(),
        verified_views=db.query(func.coalesce(func.sum(models.Submission.views), 0))
            .filter(models.Submission.status == "approved").scalar() or 0,
    )

@app.get("/api/campaigns/{campaign_id}/stats")
def campaign_stats(campaign_id: int, db: Session = Depends(get_db)):
    campaign = db.get(models.Campaign, campaign_id)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    rows = db.query(models.Submission).filter_by(campaign_id=campaign_id).all()
    approved = [r for r in rows if r.status == "approved"]
    return {
        "campaign_id": campaign_id,
        "submitted": len(rows),
        "approved": len(approved),
        "pending": sum(r.status == "pending" for r in rows),
        "rejected": sum(r.status == "rejected" for r in rows),
        "verified_views": sum(r.views for r in approved),
        "clip_target": campaign.clip_target,
    }
