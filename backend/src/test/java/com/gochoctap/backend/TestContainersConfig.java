package com.gochoctap.backend;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.context.ImportTestcontainers;

@TestConfiguration(proxyBeanMethods = false)
@ConditionalOnProperty(
    name = "test.external-database",
    havingValue = "false",
    matchIfMissing = true)
@ImportTestcontainers(TestContainers.class)
public class TestContainersConfig {}
