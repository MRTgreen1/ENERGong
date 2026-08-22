import uuid
from decimal import Decimal
from typing import cast

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import (
    EnergyCredit,
    EnergyCreditCreate,
    EnergyCreditStatus,
    Transaction,
    TransactionType,
)
from tests.utils.user import create_random_user


def _create_grid_sale_transaction(db: Session, user_id: uuid.UUID) -> Transaction:
    txn = Transaction(
        buyer_id=user_id,
        transaction_type=TransactionType.GRID_SALE,
        amount_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.50"),
        network_fee=Decimal("0"),
        total=Decimal("0.50"),
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


def test_create_energy_credit_valid(db: Session) -> None:
    owner = create_random_user(db)
    txn = _create_grid_sale_transaction(db, owner.id)

    credit = EnergyCredit(
        transaction_id=txn.id,
        owner_id=owner.id,
        amount_kwh=Decimal("5.000"),
    )
    db.add(credit)
    db.commit()
    db.refresh(credit)

    assert credit.id is not None
    assert credit.created_at is not None
    assert credit.status == EnergyCreditStatus.ACTIVE


@pytest.mark.parametrize(
    "status",
    [
        EnergyCreditStatus.ACTIVE,
        EnergyCreditStatus.REDEEMED,
        EnergyCreditStatus.EXPIRED,
    ],
)
def test_energy_credit_accepts_all_statuses(
    db: Session, status: EnergyCreditStatus
) -> None:
    owner = create_random_user(db)
    txn = _create_grid_sale_transaction(db, owner.id)

    credit = EnergyCredit(
        transaction_id=txn.id,
        owner_id=owner.id,
        amount_kwh=Decimal("1"),
        status=status,
    )
    db.add(credit)
    db.commit()
    db.refresh(credit)
    assert credit.status == status


def test_energy_credit_create_rejects_zero_amount() -> None:
    with pytest.raises(ValidationError):
        EnergyCreditCreate(
            transaction_id=uuid.uuid4(),
            owner_id=uuid.uuid4(),
            amount_kwh=Decimal("0"),
        )


def test_energy_credit_create_rejects_invalid_status() -> None:
    with pytest.raises(ValidationError):
        EnergyCreditCreate(
            transaction_id=uuid.uuid4(),
            owner_id=uuid.uuid4(),
            amount_kwh=Decimal("1"),
            status=cast(EnergyCreditStatus, "LOST"),
        )


def test_energy_credit_rejects_negative_amount_at_db_level(db: Session) -> None:
    owner = create_random_user(db)
    txn = _create_grid_sale_transaction(db, owner.id)

    credit = EnergyCredit(
        transaction_id=txn.id,
        owner_id=owner.id,
        amount_kwh=Decimal("-1"),
    )
    db.add(credit)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_credit_rejects_nonexistent_transaction_fk(db: Session) -> None:
    owner = create_random_user(db)
    credit = EnergyCredit(
        transaction_id=uuid.uuid4(),
        owner_id=owner.id,
        amount_kwh=Decimal("1"),
    )
    db.add(credit)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_credit_rejects_nonexistent_owner_fk(db: Session) -> None:
    owner = create_random_user(db)
    txn = _create_grid_sale_transaction(db, owner.id)

    credit = EnergyCredit(
        transaction_id=txn.id,
        owner_id=uuid.uuid4(),
        amount_kwh=Decimal("1"),
    )
    db.add(credit)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_credit_relationship_query_by_transaction(db: Session) -> None:
    owner = create_random_user(db)
    txn = _create_grid_sale_transaction(db, owner.id)
    credit = EnergyCredit(
        transaction_id=txn.id,
        owner_id=owner.id,
        amount_kwh=Decimal("5"),
    )
    db.add(credit)
    db.commit()

    fetched = db.exec(
        select(EnergyCredit).where(EnergyCredit.transaction_id == txn.id)
    ).all()
    assert len(fetched) == 1
    assert fetched[0].owner_id == owner.id


def test_energy_credit_monetary_precision_preserved(db: Session) -> None:
    owner = create_random_user(db)
    txn = _create_grid_sale_transaction(db, owner.id)
    amount = Decimal("5.125")
    credit = EnergyCredit(
        transaction_id=txn.id,
        owner_id=owner.id,
        amount_kwh=amount,
    )
    db.add(credit)
    db.commit()
    db.refresh(credit)

    assert credit.amount_kwh == amount
    assert isinstance(credit.amount_kwh, Decimal)
