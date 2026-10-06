package com.example.cyberbullying.dto;

import com.example.cyberbullying.enums.ProcessingStatus;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SubmissionResponse {
    private Long id;
    private String originalText;
    private String detectedLanguage;
    private ProcessingStatus processingStatus;
    private LocalDateTime submittedAt;
    
    // Prediction data
    private String label;
    private Double confidenceScore;
    private String severity;
    private Boolean requiresReview;
}
