package com.wayrest;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class WayRestApplication {
    public static void main(String[] args) {
        SpringApplication.run(WayRestApplication.class, args);
    }
}


