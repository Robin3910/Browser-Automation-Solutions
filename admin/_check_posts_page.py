import os
import tempfile

from fastapi.testclient import TestClient

from xhs_admin.app import create_app
from xhs_admin.config import Settings

d = tempfile.mkdtemp()
app = create_app(Settings(db_path=os.path.join(d, "a.db"), bootstrap_admin_token="t", accounts={"acc-01": "账号A"}))
with TestClient(app) as c:
    login = c.post("/login", data={"token": "t"})
    print("login ->", login.status_code)
    page = c.get("/")
    checks = {
        "tab button": 'data-tab="posts"' in page.text,
        "section": 'id="tab-posts"' in page.text,
        "loader": "loadPosts" in page.text,
        "delete call": "/api/v1/posts/" in page.text,
    }
    print("page ->", page.status_code, checks)
    posts = c.get("/api/v1/posts").json()
    print("api ->", posts["total"], posts["pageSize"])
