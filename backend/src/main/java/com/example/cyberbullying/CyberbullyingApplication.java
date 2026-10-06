package com.example.cyberbullying;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients
public class CyberbullyingApplication {
	public static void main(String[] args) {
		SpringApplication.run(CyberbullyingApplication.class, args);
	}
}
