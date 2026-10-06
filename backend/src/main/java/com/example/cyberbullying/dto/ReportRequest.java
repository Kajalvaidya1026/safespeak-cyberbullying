package com.example.cyberbullying.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ReportRequest {
    private Long submissionId;
    
    @NotBlank
    private String reason;
    
    private String description;
}
