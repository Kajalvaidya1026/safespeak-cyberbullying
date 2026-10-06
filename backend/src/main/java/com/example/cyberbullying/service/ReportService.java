package com.example.cyberbullying.service;

import com.example.cyberbullying.dto.ReportRequest;
import com.example.cyberbullying.dto.ReportResponse;
import com.example.cyberbullying.entity.AuditLog;
import com.example.cyberbullying.entity.Report;
import com.example.cyberbullying.entity.Submission;
import com.example.cyberbullying.entity.User;
import com.example.cyberbullying.enums.ReportStatus;
import com.example.cyberbullying.repository.AuditLogRepository;
import com.example.cyberbullying.repository.ReportRepository;
import com.example.cyberbullying.repository.SubmissionRepository;
import com.example.cyberbullying.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;

    public ReportResponse createReport(ReportRequest request, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
                
        Submission submission = submissionRepository.findById(request.getSubmissionId())
                .orElseThrow(() -> new RuntimeException("Submission not found"));

        Report report = new Report();
        report.setSubmission(submission);
        report.setReportedBy(user);
        report.setReason(request.getReason());
        report.setDescription(request.getDescription());
        
        report = reportRepository.save(report);
        return mapToResponse(report);
    }

    public List<ReportResponse> getAllReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public ReportResponse updateReportStatus(Long reportId, String statusStr, String reviewerEmail) {
        User reviewer = userRepository.findByEmail(reviewerEmail)
                .orElseThrow(() -> new RuntimeException("Reviewer not found"));
                
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Report not found"));
                
        ReportStatus status = ReportStatus.valueOf(statusStr.toUpperCase());
        
        report.setStatus(status);
        report.setReviewedBy(reviewer);
        report.setReviewedAt(LocalDateTime.now());
        
        report = reportRepository.save(report);
        
        // Log Audit Event
        AuditLog auditLog = new AuditLog();
        auditLog.setUser(reviewer);
        auditLog.setAction("UPDATE_REPORT_STATUS");
        auditLog.setEntityType("REPORT");
        auditLog.setEntityId(report.getId());
        auditLog.setDetails("Status changed to " + statusStr);
        auditLogRepository.save(auditLog);
        
        return mapToResponse(report);
    }

    private ReportResponse mapToResponse(Report report) {
        ReportResponse response = new ReportResponse();
        response.setId(report.getId());
        response.setSubmissionId(report.getSubmission().getId());
        response.setSubmissionText(report.getSubmission().getOriginalText());
        response.setReportedByEmail(report.getReportedBy().getEmail());
        response.setReason(report.getReason());
        response.setDescription(report.getDescription());
        response.setStatus(report.getStatus().name());
        response.setCreatedAt(report.getCreatedAt());
        
        if (report.getReviewedBy() != null) {
            response.setReviewedByEmail(report.getReviewedBy().getEmail());
        }
        
        return response;
    }
}
