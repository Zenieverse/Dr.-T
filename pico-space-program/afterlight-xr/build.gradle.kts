plugins {
    kotlin("jvm") version "2.1.20"
}

group = "com.zenieverse.afterlightxr"
version = "0.1.0"

repositories { mavenCentral() }

dependencies {
    testImplementation(kotlin("test-junit5"))
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

kotlin { jvmToolchain(21) }

tasks.test { useJUnitPlatform() }
