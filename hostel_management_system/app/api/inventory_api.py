"""
GET    /api/inventory           — list all assets (warden/admin)
POST   /api/inventory           — add new asset (warden/admin)
PUT    /api/inventory/<id>      — update qty/maintenance
PATCH  /api/inventory/<id>/status — update status enum
GET    /api/inventory/alerts    — low-stock items
DELETE /api/inventory/<id>      — delete asset (admin)
"""
from flask import Blueprint, request, g
from app.api.middleware import require_jwt, require_roles, api_response
from app.models.inventory_model import InventoryModel

inventory_api_bp = Blueprint("inventory_api", __name__)

VALID_STATUSES = ("available", "in_use", "under_repair", "damaged")


@inventory_api_bp.route("", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def get_inventory():
    return api_response(data=InventoryModel.get_all())


@inventory_api_bp.route("/alerts", methods=["GET"])
@require_jwt
@require_roles("admin", "warden")
def low_stock_alerts():
    items = InventoryModel.get_low_stock()
    return api_response(data=items, total=len(items))


@inventory_api_bp.route("", methods=["POST"])
@require_jwt
@require_roles("admin", "warden")
def create_asset():
    d = request.get_json(silent=True) or {}
    name     = d.get("name", "").strip()
    category = d.get("category", "General")
    quantity = d.get("quantity", 0)
    status   = d.get("status", "available")
    threshold = d.get("low_stock_threshold", 10)

    if not name:
        return api_response(message="name is required", status=400)
    if status not in VALID_STATUSES:
        return api_response(message=f"status must be one of {VALID_STATUSES}", status=400)

    aid = InventoryModel.create(name, category, int(quantity), status, int(threshold))
    return api_response(data={"asset_id": aid}, message="Asset added", status=201)


@inventory_api_bp.route("/<int:asset_id>", methods=["PUT"])
@require_jwt
@require_roles("admin", "warden")
def update_inventory(asset_id):
    d = request.get_json(silent=True) or {}
    InventoryModel.update_asset(asset_id, d.get("total", 0), d.get("maintenance", 0))
    return api_response(message="Inventory updated")


@inventory_api_bp.route("/<int:asset_id>/status", methods=["PATCH"])
@require_jwt
@require_roles("admin", "warden")
def update_asset_status(asset_id):
    d = request.get_json(silent=True) or {}
    status = d.get("status")
    if not status or status not in VALID_STATUSES:
        return api_response(message=f"status must be one of {VALID_STATUSES}", status=400)
    InventoryModel.update_status(asset_id, status)
    return api_response(message=f"Asset status updated to '{status}'")


@inventory_api_bp.route("/<int:asset_id>", methods=["DELETE"])
@require_jwt
@require_roles("admin")
def delete_asset(asset_id):
    asset = InventoryModel.get_by_id(asset_id)
    if not asset:
        return api_response(message="Asset not found", status=404)
    InventoryModel.delete(asset_id)
    return api_response(message="Asset deleted")
