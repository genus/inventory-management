"""
Tests for restocking order API endpoints.
"""
from datetime import datetime, timedelta

import pytest

from mock_data import restock_orders


@pytest.fixture(autouse=True)
def reset_restock_orders():
    """Clear in-memory restock orders so POSTs don't leak between tests."""
    restock_orders.clear()
    yield
    restock_orders.clear()


class TestRestockOrderEndpoints:
    """Test suite for restocking order endpoints."""

    def test_demand_forecasts_include_cost_and_lead_time(self, client):
        """Test that forecasts expose unit_cost and lead_time_days for restocking."""
        response = client.get("/api/demand")
        assert response.status_code == 200

        for forecast in response.json():
            assert isinstance(forecast["unit_cost"], (int, float))
            assert forecast["unit_cost"] > 0
            assert isinstance(forecast["lead_time_days"], int)
            assert forecast["lead_time_days"] > 0

    def test_get_restock_orders_empty(self, client):
        """Test that no restock orders exist before any are submitted."""
        response = client.get("/api/restock-orders")
        assert response.status_code == 200
        assert response.json() == []

    def test_create_restock_order(self, client):
        """Test submitting a restock order computes totals and lead time server-side."""
        payload = {
            "budget": 2000,
            "items": [
                {"sku": "WDG-001", "quantity": 100},  # 12.50 each, 7 days
                {"sku": "CTL-330", "quantity": 2},    # 64.00 each, 21 days
            ],
        }
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 201

        order = response.json()
        assert order["order_number"] == "RST-0001"
        assert order["status"] == "Submitted"
        assert order["budget"] == 2000
        assert order["total_cost"] == pytest.approx(1378.00)
        assert len(order["items"]) == 2

        widget = next(i for i in order["items"] if i["sku"] == "WDG-001")
        assert widget["name"] == "Industrial Widget Type A"
        assert widget["unit_cost"] == pytest.approx(12.50)
        assert widget["line_total"] == pytest.approx(1250.00)

        # Order lead time is the slowest item's lead time
        assert order["lead_time_days"] == 21
        submitted = datetime.fromisoformat(order["submitted_date"])
        expected = datetime.fromisoformat(order["expected_delivery"])
        assert expected - submitted == timedelta(days=21)

    def test_get_restock_orders_newest_first(self, client):
        """Test that submitted orders are listed newest first."""
        client.post("/api/restock-orders", json={"budget": 100, "items": [{"sku": "GSK-203", "quantity": 1}]})
        client.post("/api/restock-orders", json={"budget": 100, "items": [{"sku": "FLT-405", "quantity": 1}]})

        response = client.get("/api/restock-orders")
        assert response.status_code == 200

        data = response.json()
        assert [o["order_number"] for o in data] == ["RST-0002", "RST-0001"]
        assert data[0]["items"][0]["sku"] == "FLT-405"

    def test_create_restock_order_unknown_sku(self, client):
        """Test that an SKU not in the demand forecast is rejected."""
        payload = {"budget": 1000, "items": [{"sku": "NOPE-999", "quantity": 1}]}
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 400
        assert "NOPE-999" in response.json()["detail"]
        assert client.get("/api/restock-orders").json() == []

    def test_create_restock_order_duplicate_sku(self, client):
        """Test that listing the same SKU twice is rejected."""
        payload = {"budget": 1000, "items": [
            {"sku": "WDG-001", "quantity": 1},
            {"sku": "WDG-001", "quantity": 2},
        ]}
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 400
        assert "WDG-001" in response.json()["detail"]
        assert client.get("/api/restock-orders").json() == []

    def test_create_restock_order_over_budget(self, client):
        """Test that an order costing more than the budget is rejected."""
        payload = {"budget": 100, "items": [{"sku": "MTR-304", "quantity": 1}]}  # 289.00
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 400
        assert "exceeds budget" in response.json()["detail"]
        assert client.get("/api/restock-orders").json() == []

    @pytest.mark.parametrize("payload", [
        {"budget": 1000, "items": []},
        {"budget": 1000, "items": [{"sku": "WDG-001", "quantity": 0}]},
        {"items": [{"sku": "WDG-001", "quantity": 1}]},
        {"budget": 0, "items": [{"sku": "WDG-001", "quantity": 1}]},
    ], ids=["empty-items", "zero-quantity", "missing-budget", "zero-budget"])
    def test_create_restock_order_validation(self, client, payload):
        """Test that malformed requests fail Pydantic validation."""
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 422
