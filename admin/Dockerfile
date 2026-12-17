FROM python:3.12-slim

WORKDIR /app
COPY pyproject.toml ./
COPY xhs_admin ./xhs_admin
RUN pip install --no-cache-dir .

ENV ADMIN_DB_PATH=/data/admin.db \
    ADMIN_HOST=0.0.0.0 \
    ADMIN_PORT=3130
VOLUME ["/data"]
EXPOSE 3130

CMD ["python", "-m", "xhs_admin"]
