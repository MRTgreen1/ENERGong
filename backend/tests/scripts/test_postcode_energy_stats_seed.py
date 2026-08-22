from decimal import Decimal

from sqlmodel import Session, func, select

from app.initial_data import seed_postcode_energy_stats
from app.models import PostcodeEnergyStats


def test_seed_loads_all_postcodes_from_json(db: Session) -> None:
    seed_postcode_energy_stats(db)

    stats = db.exec(
        select(PostcodeEnergyStats).where(PostcodeEnergyStats.postcode == "2500")
    ).first()
    assert stats is not None
    assert stats.total_mwh == Decimal("436081.581")
    assert stats.total_customers == 23385


def test_seed_postcode_energy_stats_is_idempotent(db: Session) -> None:
    seed_postcode_energy_stats(db)
    count_after_first_run = db.exec(
        select(func.count())
        .select_from(PostcodeEnergyStats)
        .where(PostcodeEnergyStats.postcode == "2500")
    ).one()

    seed_postcode_energy_stats(db)
    count_after_second_run = db.exec(
        select(func.count())
        .select_from(PostcodeEnergyStats)
        .where(PostcodeEnergyStats.postcode == "2500")
    ).one()

    # Reseeding must update the existing row in place, never insert a
    # second one for the same postcode.
    assert count_after_first_run == 1
    assert count_after_second_run == 1
