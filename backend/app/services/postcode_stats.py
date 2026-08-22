from decimal import Decimal

from app.models import PostcodeEnergyContext, PostcodeEnergyStats

_ZERO = Decimal("0")


def compute_context(stats: PostcodeEnergyStats) -> PostcodeEnergyContext:
    """Simple, transparent derived metrics — no weighting or scoring.

    Guarded against zero: three postcodes in the source data have no
    2021/22 figures at all (customers and MWh both 0), so every division
    here must fall back to 0 rather than raising.
    """
    mwh_per_customer = (
        stats.total_mwh / stats.total_customers if stats.total_customers else _ZERO
    )
    domestic_share = stats.domestic_mwh / stats.total_mwh if stats.total_mwh else _ZERO
    commercial_share = (
        stats.commercial_mwh / stats.total_mwh if stats.total_mwh else _ZERO
    )
    industrial_share = (
        stats.industrial_mwh / stats.total_mwh if stats.total_mwh else _ZERO
    )

    return PostcodeEnergyContext(
        **stats.model_dump(),
        mwh_per_customer=mwh_per_customer,
        domestic_share=domestic_share,
        commercial_share=commercial_share,
        industrial_share=industrial_share,
    )
