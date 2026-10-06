package com.example.cyberbullying.client;

import lombok.Data;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "ml-service", url = "${ml.service.url}")
public interface MlServiceClient {

    @PostMapping("/predict")
    MlResponse predict(@RequestBody MlRequest request);

    @Data
    class MlRequest {
        private String text;
        private String language;
    }

    @Data
    class MlResponse {
        private String language;
        private String label;
        private Double confidence;
        private Map<String, Double> scores;
        private String modelVersion;
    }
}
