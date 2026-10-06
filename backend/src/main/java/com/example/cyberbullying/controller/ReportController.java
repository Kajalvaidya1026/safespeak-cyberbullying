package com.example.cyberbullying.controller;

import com.example.cyberbullying.dto.ReportRequest;
import com.example.cyberbullying.dto.ReportResponse;
import com.example.cyberbullying.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ResponseEntity<ReportResponse> createReport(
            @Valid @RequestBody ReportRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(reportService.createReport(request, userDetails.getUsername()));
    }

    @GetMapping
    public ResponseEntity<List<ReportResponse>> getAllReports() {
        // Typically protected for ADMIN/MODERATOR via SecurityConfig
        return ResponseEntity.ok(reportService.getAllReports());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ReportResponse> updateStatus(
            @PathVariable Long id,
            @RequestParam String status,
            @AuthenticationPrincipal UserDetails userDetails) {
        // Typically protected for ADMIN/MODERATOR via SecurityConfig
        return ResponseEntity.ok(reportService.updateReportStatus(id, status, userDetails.getUsername()));
    }
}
