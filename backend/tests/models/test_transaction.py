import uuid
from decimal import Decimal
from typing import cast

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import (
    EnergyListing,
    PeerType,
    Transaction,
    TransactionCreate,
    TransactionStatus,
    TransactionType,
)
from tests.utils.user import create_random_user


def _create_listing(db: Session, seller_id: uuid.UUID) -> EnergyListing:
    listing = EnergyListing(
        seller_id=seller_id,
        amount_kwh=Decimal("10"),
        remaining_kwh=Decimal("10"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return listing


def test_create_peer_trade_transaction_valid(db: Session) -> None:
    buyer = create_random_user(db)
    seller = create_random_user(db)
    listing = _create_listing(db, seller.id)

    txn = Transaction(
        buyer_id=buyer.id,
        seller_id=seller.id,
        listing_id=listing.id,
        transaction_type=TransactionType.PEER_TRADE,
        amount_kwh=Decimal("2.000"),
        price_per_kwh=Decimal("0.1000"),
        energy_cost=Decimal("0.2000"),
        network_fee=Decimal("0.0100"),
        total=Decimal("0.2100"),
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)

    assert txn.id is not None
    assert txn.created_at is not None
    assert txn.status == TransactionStatus.COMPLETED
    assert txn.seller_id == seller.id
    assert txn.listing_id == listing.id


def test_create_grid_sale_transaction_valid(db: Session) -> None:
    seller = create_random_user(db)
    txn = Transaction(
        buyer_id=seller.id,
        transaction_type=TransactionType.GRID_SALE,
        amount_kwh=Decimal("3"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.30"),
        network_fee=Decimal("0"),
        total=Decimal("0.30"),
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)

    assert txn.transaction_type == TransactionType.GRID_SALE
    assert txn.seller_id is None
    assert txn.listing_id is None


def test_transaction_create_rejects_peer_trade_missing_seller() -> None:
    with pytest.raises(ValidationError):
        TransactionCreate(
            buyer_id=uuid.uuid4(),
            listing_id=uuid.uuid4(),
            transaction_type=TransactionType.PEER_TRADE,
            amount_kwh=Decimal("1"),
            price_per_kwh=Decimal("0.10"),
            energy_cost=Decimal("0.10"),
            network_fee=Decimal("0"),
            total=Decimal("0.10"),
        )


def test_transaction_create_rejects_peer_trade_missing_listing() -> None:
    with pytest.raises(ValidationError):
        TransactionCreate(
            buyer_id=uuid.uuid4(),
            seller_id=uuid.uuid4(),
            transaction_type=TransactionType.PEER_TRADE,
            amount_kwh=Decimal("1"),
            price_per_kwh=Decimal("0.10"),
            energy_cost=Decimal("0.10"),
            network_fee=Decimal("0"),
            total=Decimal("0.10"),
        )


def test_transaction_create_rejects_grid_sale_with_seller_set() -> None:
    with pytest.raises(ValidationError):
        TransactionCreate(
            buyer_id=uuid.uuid4(),
            seller_id=uuid.uuid4(),
            transaction_type=TransactionType.GRID_SALE,
            amount_kwh=Decimal("1"),
            price_per_kwh=Decimal("0.10"),
            energy_cost=Decimal("0.10"),
            network_fee=Decimal("0"),
            total=Decimal("0.10"),
        )


def test_transaction_create_rejects_invalid_transaction_type() -> None:
    with pytest.raises(ValidationError):
        TransactionCreate(
            buyer_id=uuid.uuid4(),
            transaction_type=cast(TransactionType, "BARTER"),
            amount_kwh=Decimal("1"),
            price_per_kwh=Decimal("0.10"),
            energy_cost=Decimal("0.10"),
            network_fee=Decimal("0"),
            total=Decimal("0.10"),
        )


def test_transaction_create_rejects_zero_amount() -> None:
    with pytest.raises(ValidationError):
        TransactionCreate(
            buyer_id=uuid.uuid4(),
            transaction_type=TransactionType.GRID_SALE,
            amount_kwh=Decimal("0"),
            price_per_kwh=Decimal("0.10"),
            energy_cost=Decimal("0"),
            network_fee=Decimal("0"),
            total=Decimal("0"),
        )


def test_transaction_rejects_negative_total_at_db_level(db: Session) -> None:
    seller = create_random_user(db)
    txn = Transaction(
        buyer_id=seller.id,
        transaction_type=TransactionType.GRID_SALE,
        amount_kwh=Decimal("1"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.10"),
        network_fee=Decimal("0"),
        total=Decimal("-0.10"),
    )
    db.add(txn)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_transaction_rejects_peer_trade_missing_seller_at_db_level(db: Session) -> None:
    buyer = create_random_user(db)
    txn = Transaction(
        buyer_id=buyer.id,
        transaction_type=TransactionType.PEER_TRADE,
        amount_kwh=Decimal("1"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.10"),
        network_fee=Decimal("0"),
        total=Decimal("0.10"),
    )
    db.add(txn)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_transaction_rejects_nonexistent_buyer_fk(db: Session) -> None:
    txn = Transaction(
        buyer_id=uuid.uuid4(),
        transaction_type=TransactionType.GRID_SALE,
        amount_kwh=Decimal("1"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.10"),
        network_fee=Decimal("0"),
        total=Decimal("0.10"),
    )
    db.add(txn)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_transaction_rejects_nonexistent_listing_fk(db: Session) -> None:
    buyer = create_random_user(db)
    seller = create_random_user(db)
    txn = Transaction(
        buyer_id=buyer.id,
        seller_id=seller.id,
        listing_id=uuid.uuid4(),
        transaction_type=TransactionType.PEER_TRADE,
        amount_kwh=Decimal("1"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.10"),
        network_fee=Decimal("0"),
        total=Decimal("0.10"),
    )
    db.add(txn)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_transaction_relationship_query_by_listing(db: Session) -> None:
    buyer = create_random_user(db)
    seller = create_random_user(db)
    listing = _create_listing(db, seller.id)
    txn = Transaction(
        buyer_id=buyer.id,
        seller_id=seller.id,
        listing_id=listing.id,
        transaction_type=TransactionType.PEER_TRADE,
        amount_kwh=Decimal("1"),
        price_per_kwh=Decimal("0.10"),
        energy_cost=Decimal("0.10"),
        network_fee=Decimal("0"),
        total=Decimal("0.10"),
    )
    db.add(txn)
    db.commit()

    fetched = db.exec(
        select(Transaction).where(Transaction.listing_id == listing.id)
    ).all()
    assert len(fetched) == 1
    assert fetched[0].id == txn.id


def test_transaction_monetary_precision_preserved(db: Session) -> None:
    seller = create_random_user(db)
    total = Decimal("123.4567")
    txn = Transaction(
        buyer_id=seller.id,
        transaction_type=TransactionType.GRID_SALE,
        amount_kwh=Decimal("50.000"),
        price_per_kwh=Decimal("2.4691"),
        energy_cost=Decimal("123.4550"),
        network_fee=Decimal("0.0017"),
        total=total,
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)

    assert txn.total == total
    assert isinstance(txn.total, Decimal)
