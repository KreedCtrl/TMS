FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY pyproject.toml ./
RUN pip install --no-cache-dir .

COPY app ./app
COPY main.py seed.py ./

RUN mkdir -p /app/data /app/storage/documents

EXPOSE 8000

CMD ["sh", "-c", "if [ ! -f /app/data/tms.db ]; then echo 'Initializing seeded SQLite database...' && python seed.py; fi && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
