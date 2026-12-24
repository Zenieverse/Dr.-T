plugins {
    kotlin("jvm") version "2.1.20"
}

group = "com.zenieverse.afterlightxr"
version = "0.1.0"

repositories { mavenCentral() }

dependencies {
    testImplementation(kotlin("test-junit5"))
    testRuntimeOnly("org.junit.jupiter:junit-jupiter-engine:5.11.4")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher:1.11.4")
}

kotlin { jvmToolchain(21) }

tasks.test { useJUnitPlatform() }
