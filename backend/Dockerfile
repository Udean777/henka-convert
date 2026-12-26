FROM python:3.12-slim-bookworm AS runtime

ARG LIBREOFFICE_VERSION=4:7.4.7-1+deb12u14

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

WORKDIR /app
RUN apt-get update \
    && apt-get install --no-install-recommends -y \
        ghostscript qpdf \
        ffmpeg \
        libreoffice-writer-nogui=${LIBREOFFICE_VERSION} \
        libreoffice-calc-nogui=${LIBREOFFICE_VERSION} \
        libreoffice-impress-nogui=${LIBREOFFICE_VERSION} \
        fonts-liberation2 fonts-noto-core fonts-noto-cjk \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements.txt
COPY compress_pdf.py ./compress_pdf.py
COPY protect_pdf.py ./protect_pdf.py
COPY office_to_pdf.py ./office_to_pdf.py
COPY media_ffmpeg.py ./media_ffmpeg.py
COPY main.py ./main.py

RUN useradd --system --uid 10001 --no-create-home appuser
USER 10001:10001

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080", "--no-access-log"]

FROM runtime AS office-test
USER root
COPY requirements-test.txt ./requirements-test.txt
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements-test.txt
COPY tests/ ./tests/
USER 10001:10001
RUN python -m pytest -p no:cacheprovider -q tests/

FROM runtime AS final
