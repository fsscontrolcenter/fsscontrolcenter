from io import BytesIO
from types import SimpleNamespace
from unittest.mock import Mock

from launcher import main


def test_proxy_allows_empty_post_without_content_length(monkeypatch):
    response = SimpleNamespace(
        status=200,
        reason="OK",
        getheaders=lambda: [],
        read=lambda _size: b"",
    )
    connection = SimpleNamespace(
        request=Mock(),
        getresponse=lambda: response,
        close=Mock(),
    )
    monkeypatch.setattr(
        main.http.client,
        "HTTPConnection",
        lambda *_args, **_kwargs: connection,
    )
    errors = []
    handler = SimpleNamespace(
        headers={},
        command="POST",
        path="/api/test",
        send_error=lambda *args: errors.append(args),
        send_response=Mock(),
        send_header=Mock(),
        end_headers=Mock(),
        wfile=BytesIO(),
    )

    main.LocalAppHandler._proxy(handler)

    assert errors == []
    connection.request.assert_called_once_with(
        "POST",
        "/api/test",
        body=None,
        headers={},
    )
