
from apscheduler.schedulers.blocking import BlockingScheduler

from app.services.pipeline import run_weather_pipeline


# Create scheduler
scheduler = BlockingScheduler(
    timezone="Asia/Kolkata"
)


# Schedule weather collection every hour
scheduler.add_job(
    run_weather_pipeline,
    trigger="interval",
    hours=1,
    id="atmosync_weather_collection",
    max_instances=1,
    coalesce=True,
    misfire_grace_time=300
)


if __name__ == "__main__":

    print("\nAtmoSync automatic scheduler started!")

    # Run once immediately when the scheduler starts
    run_weather_pipeline()

    print("\nNext collection will run after one hour.")

    # Keep scheduler running
    scheduler.start()
