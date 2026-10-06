package com.example.cyberbullying.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ReportResponse {
    private Long id;
    private Long submissionId;
    private String submissionText;
    private String reportedByEmail;
    private String reason;
    private String description;
    private String status;
    private String reviewedByEmail;
    private LocalDateTime createdAt;
}
