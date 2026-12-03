from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, HttpUrl

class CampaignCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    podcast_name: str = Field(min_length=2, max_length=160)
    description: str = ""
    clip_target: int = Field(default=10, ge=1, le=10000)
    reward_per_1000_views: float = Field(default=1.0, ge=0)

class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    podcast_name: str
    description: str
    clip_target: int
    reward_per_1000_views: float
    status: str
    created_at: datetime

class SubmissionCreate(BaseModel):
    campaign_id: int
    clipper_name: str = Field(min_length=2, max_length=120)
    platform: str
    post_url: HttpUrl

class SubmissionReview(BaseModel):
    status: str
    views: int = Field(default=0, ge=0)
    admin_note: str = ""

class SubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    campaign_id: int
    clipper_name: str
    platform: str
    post_url: str
    status: str
    views: int
    admin_note: str
    submitted_at: datetime
    reviewed_at: datetime | None

class DashboardOut(BaseModel):
    campaigns: int
    submissions: int
    approved: int
    pending: int
    verified_views: int
