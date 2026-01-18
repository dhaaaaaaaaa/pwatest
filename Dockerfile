# --- Stage 1: Build ---
FROM eclipse-temurin:22-jdk-alpine AS build
WORKDIR /app

# Kopiere den gesamten Projektinhalt in den Container
COPY . .

# WICHTIG für Windows-Nutzer:
# Setze Ausführungsrechte für den Gradle Wrapper, sonst schlägt der Build fehl
RUN chmod +x gradlew

# Baue die JAR-Datei (ohne Tests, um Zeit zu sparen)
RUN ./gradlew bootJar --no-daemon -x test

# --- Stage 2: Run ---
# Wir nutzen hier ein schlankes JRE Image für die Ausführung
FROM eclipse-temurin:22-jre-alpine
WORKDIR /app

# Kopiere das erstellte JAR aus dem Build-Stage
# Gradle legt Artefakte standardmäßig unter build/libs/ ab
COPY --from=build /app/build/libs/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]