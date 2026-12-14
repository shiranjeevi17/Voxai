package com.voxai;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class VoxAiApplication {
    public static void main(String[] args) { SpringApplication.run(VoxAiApplication.class, args); }
}
