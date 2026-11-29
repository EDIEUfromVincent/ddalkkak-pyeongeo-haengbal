# Railway용: docs/ 한 파일 앱을 그대로 서빙 (서버 쪽 처리 없음)
FROM python:3.12-alpine
WORKDIR /app
COPY docs/ /app/docs/
ENV PORT=8080
EXPOSE 8080
CMD ["sh", "-c", "python -m http.server ${PORT} --bind 0.0.0.0 --directory /app/docs"]
