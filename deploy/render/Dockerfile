FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY java/os-api/.mvn .mvn
COPY java/os-api/mvnw java/os-api/pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY java/os-api/src src
RUN ./mvnw -q -B -DskipTests package && cp target/os-api-*.jar /src/app.jar

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 autonick && mkdir -p /tmp/autonick-arquivos && chown autonick /tmp/autonick-arquivos
COPY --from=build /src/app.jar /app/app.jar
COPY public /app/pwa
USER autonick
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k" \
    AUTONICK_PWA_PASTA=/app/pwa \
    AUTONICK_PWA_BACKEND=java-online \
    AUTONICK_AUTH_MODO=demo \
    AUTONICK_DEMO_PUBLICA=true \
    AUTONICK_DEMO_COOKIE_SEGURO=true \
    AUTONICK_BANCO_PERMITIR_REMOTO=true \
    AUTONICK_ARQUIVOS_PASTA=/tmp/autonick-arquivos \
    AUTONICK_LIMITE_ESCRITAS=60 \
    AUTONICK_LIMITE_LEITURAS=600 \
    AUTONICK_DB_POOL=3
EXPOSE 8081
CMD ["java", "-jar", "/app/app.jar"]
