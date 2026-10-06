package com.example.cyberbullying.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class SubmissionRequest {
    @NotBlank
    @Size(max = 2000, message = "Text cannot exceed 2000 characters")
    private String text;
    private String language = "auto";
}
