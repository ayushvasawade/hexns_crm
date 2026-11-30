from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP
from typing import Iterable
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.crm import (
    Client, Invoice, InvoiceLineItem, Package, PackageItem, Quotation, QuotationLineItem, Service,
)
from app.modules.crm.schemas import LineItemInput

CENT = Decimal("0.01")


def money(value: Decimal) -> Decimal:
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


async def owned_client(db: AsyncSession, owner_id: UUID, client_id: UUID) -> Client:
    client = await db.scalar(select(Client).where(Client.id == client_id, Client.owner_id == owner_id))
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    return client


async def owned_service(db: AsyncSession, owner_id: UUID, service_id: UUID) -> Service:
    service = await db.scalar(select(Service).where(Service.id == service_id, Service.owner_id == owner_id))
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    return service


def validate_line_price(
    *,
    name: str,
    min_price: Decimal,
    default_price: Decimal,
    selected_tier: str,
    negotiated_price: Decimal,
) -> None:
    if negotiated_price <= Decimal("0"):
        raise HTTPException(status_code=422, detail=f"'{name}' requires manual rate entry greater than 0")
    if selected_tier == "MIN" and min_price <= Decimal("0"):
        raise HTTPException(status_code=422, detail=f"'{name}' has no minimum rate")
    if selected_tier == "DEFAULT" and default_price <= Decimal("0"):
        raise HTTPException(status_code=422, detail=f"'{name}' has no base rate")
    if selected_tier == "MAX" and default_price <= Decimal("0"):
        raise HTTPException(status_code=422, detail=f"'{name}' has no maximum rate")
    if selected_tier not in {"MIN", "DEFAULT", "CUSTOM", "MAX"}:
        raise HTTPException(status_code=422, detail="Invalid pricing selection")


async def build_lines(
    db: AsyncSession,
    owner_id: UUID,
    inputs: Iterable[LineItemInput],
    line_model: type[QuotationLineItem] | type[InvoiceLineItem],
    parent_field: str,
) -> tuple[list[object], dict[str, Decimal]]:
    input_list = list(inputs)
    service_ids = {item.service_id for item in input_list if item.service_id}
    package_ids = {item.package_id for item in input_list if item.package_id}

    services_by_id: dict[UUID, Service] = {}
    if service_ids:
        svc_rows = await db.scalars(
            select(Service).where(Service.owner_id == owner_id, Service.id.in_(service_ids))
        )
        services_by_id = {svc.id: svc for svc in svc_rows}

    packages_by_id: dict[UUID, Package] = {}
    package_items_set: set[tuple[UUID, UUID]] = set()
    if package_ids:
        pkg_rows = await db.scalars(
            select(Package).where(Package.owner_id == owner_id, Package.id.in_(package_ids))
        )
        packages_by_id = {pkg.id: pkg for pkg in pkg_rows}
        if any(item.package_id and item.service_id for item in input_list):
            pi_rows = await db.scalars(
                select(PackageItem).where(PackageItem.package_id.in_(package_ids))
            )
            package_items_set = {(pi.package_id, pi.service_id) for pi in pi_rows}

    lines: list[object] = []
    subtotal = Decimal("0")
    item_discount_total = Decimal("0")
    taxable_before_document_discount = Decimal("0")

    for item in input_list:
        if not item.service_id and not item.package_id and item.selected_tier != "CUSTOM":
            raise HTTPException(status_code=422, detail="Catalogue line items must reference a service or package")
        service = None
        if item.service_id:
            service = services_by_id.get(item.service_id)
            if service is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
        package = None
        if item.package_id:
            package = packages_by_id.get(item.package_id)
            if package is None:
                raise HTTPException(status_code=404, detail="Package not found")
            if item.service_id and (package.id, item.service_id) not in package_items_set:
                raise HTTPException(status_code=422, detail="Service is not part of the selected package")
        if service:
            service_name = service.service_name
            category = service.category
            description = service.description
            billing_unit = service.billing_unit
            sac_code = service.sac_code
            min_price = item.min_price if package else service.min_price
            default_price = item.default_price if package else service.default_price
            max_price = item.max_price if package else service.max_price
            gst_rate = service.gst_rate
        elif package:
            service_name = package.name
            category = "Package"
            description = package.description
            billing_unit = package.duration or "Package"
            sac_code = "998311"
            min_price = package.min_price or Decimal("0")
            default_price = package.final_price
            max_price = package.standard_price
            gst_rate = package.gst_rate
        else:
            service_name = item.service_name
            category = item.category
            description = item.description
            billing_unit = item.billing_unit
            sac_code = item.sac_code
            min_price = item.min_price
            default_price = item.default_price
            max_price = item.max_price
            gst_rate = item.gst_rate

        validate_line_price(
            name=service_name,
            min_price=min_price,
            default_price=default_price,
            selected_tier=item.selected_tier,
            negotiated_price=item.negotiated_unit_price,
        )

        line_subtotal = money(item.quantity * item.negotiated_unit_price)
        if item.item_discount_type == "percentage":
            if item.item_discount_value < Decimal("0"):
                raise HTTPException(status_code=422, detail="Item discount cannot be negative")
            if item.item_discount_value > Decimal("100"):
                raise HTTPException(status_code=422, detail="Item discount percentage cannot exceed 100")
            discount = money(line_subtotal * item.item_discount_value / Decimal("100"))
        elif item.item_discount_type == "fixed":
            if item.item_discount_value < Decimal("0"):
                raise HTTPException(status_code=422, detail="Item discount cannot be negative")
            discount = money(item.item_discount_value)
            if discount > line_subtotal:
                raise HTTPException(status_code=422, detail="Item discount cannot exceed line subtotal")
        else:
            raise HTTPException(status_code=422, detail="Invalid item discount type")

        taxable = money(line_subtotal - discount)
        subtotal += line_subtotal
        item_discount_total += discount
        taxable_before_document_discount += taxable
        lines.append(
            line_model(
                **{
                    parent_field: None,
                    "service_id": item.service_id,
                    "package_id": item.package_id,
                    "service_name": service_name,
                    "category": category,
                    "description": description,
                    "sac_code": sac_code,
                    "quantity": item.quantity,
                    "billing_unit": billing_unit,
                    "min_price": min_price,
                    "default_price": default_price,
                    "max_price": max_price,
                    "selected_tier": item.selected_tier,
                    "negotiated_unit_price": item.negotiated_unit_price,
                    "item_discount_type": item.item_discount_type,
                    "item_discount_value": item.item_discount_value,
                    "item_discount_amount": discount,
                    "line_subtotal": line_subtotal,
                    "taxable_amount": taxable,
                    "gst_rate": gst_rate,
                    "tax_amount": Decimal("0"),
                    "line_total": taxable,
                }
            )
        )

    return lines, {
        "subtotal": money(subtotal),
        "item_discount": money(item_discount_total),
        "taxable_before_document_discount": money(taxable_before_document_discount),
    }


def apply_document_totals(
    lines: list[object],
    values: dict[str, Decimal],
    discount_type: str,
    discount_value: Decimal,
    inter_state: bool,
    apply_gst: bool = True,
) -> dict[str, Decimal]:
    base = values["taxable_before_document_discount"]
    if discount_value < Decimal("0"):
        raise HTTPException(status_code=422, detail="Discount value cannot be negative")
    if discount_value == Decimal("0") or discount_type in (None, "", "none"):
        document_discount = Decimal("0")
    elif discount_type == "percentage":
        if discount_value > Decimal("100"):
            raise HTTPException(status_code=422, detail="Document discount percentage cannot exceed 100")
        document_discount = money(base * discount_value / Decimal("100"))
    elif discount_type == "fixed":
        document_discount = money(discount_value)
        if document_discount > base:
            raise HTTPException(status_code=422, detail="Document discount cannot exceed taxable subtotal")
    else:
        raise HTTPException(status_code=422, detail="Invalid document discount type")

    taxable_total = money(base - document_discount)
    cgst = Decimal("0")
    sgst = Decimal("0")
    igst = Decimal("0")
    for line in lines:
        original_taxable = line.taxable_amount
        allocated_discount = (
            money(document_discount * original_taxable / base) if base else Decimal("0")
        )
        adjusted_taxable = money(original_taxable - allocated_discount)
        if apply_gst:
            tax = money(adjusted_taxable * line.gst_rate / Decimal("100"))
        else:
            tax = Decimal("0")
        line.taxable_amount = adjusted_taxable
        line.tax_amount = tax
        line.line_total = money(adjusted_taxable + tax)
        if apply_gst:
            if inter_state:
                igst += tax
            else:
                cgst += money(tax / Decimal("2"))
                sgst += tax - money(tax / Decimal("2"))

    total_tax = cgst + sgst + igst
    return {
        "total_line_subtotal": values["subtotal"],
        "total_item_discount": values["item_discount"],
        "document_discount_amount": document_discount,
        "total_taxable_amount": taxable_total,
        "cgst_amount": money(cgst),
        "sgst_amount": money(sgst),
        "igst_amount": money(igst),
        "grand_total": money(taxable_total + total_tax),
    }
