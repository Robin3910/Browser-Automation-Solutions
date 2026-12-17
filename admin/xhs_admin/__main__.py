"""入口：python -m xhs_admin [--port 3130]

也支持 uvicorn xhs_admin.app:create_app --factory
"""

from __future__ import annotations

import argparse

from .app import create_app
from .config import Settings


def main() -> None:
    parser = argparse.ArgumentParser(description="小红书互动数据管理后台")
    parser.add_argument("--host", default=None)
    parser.add_argument("--port", type=int, default=None)
    args = parser.parse_args()

    import uvicorn

    settings = Settings.from_env()
    uvicorn.run(
        create_app(settings),
        host=args.host or settings.host,
        port=args.port if args.port is not None else settings.port,
    )


if __name__ == "__main__":
    main()
