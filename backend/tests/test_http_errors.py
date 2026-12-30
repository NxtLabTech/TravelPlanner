import pytest


@pytest.mark.parametrize("path", [
    "/api/trips",
    "/api/trips/1",
    "/api/trips/1/activities",
    "/api/activities/1",
])
def test_method_not_allowed_preserves_allow_header(client, path):
    response = client.patch(path)

    assert response.status_code == 405
    assert response.get_json() == {"error": "Method Not Allowed"}
    assert "Allow" in response.headers
    assert set(response.allow) == set(client.options(path).allow)
